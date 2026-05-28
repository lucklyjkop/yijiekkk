<template>
  <div class="birth-init-screen">
    <!-- 背景层 (复用 DifficultySelection 风格) -->
    <div class="background-layer">
      <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
      <div class="bg-gradient"></div>
      <div class="bg-overlay"></div>
    </div>

    <div class="main-content">
      <!-- 标题区域带左右信息标签 -->
      <div class="header-with-tabs" v-if="!isSummary">
        <!-- 左侧时代标签 -->
        <div
          v-if="props.characterData?.era"
          class="header-tab left-header-tab"
          :class="{ 'expanded': leftTabExpanded }"
          @click.stop="toggleLeftTab"
        >
          <div class="tab-badge">
            <i class="fas fa-hourglass-half"></i>
            <span class="badge-text">时代</span>
            <i class="fas fa-chevron-down expand-icon"></i>
          </div>
          
          <!-- 展开内容 -->
          <div class="tab-dropdown" @click.stop>
            <div class="dropdown-header">
              <span class="dropdown-title">{{ props.characterData.era.name }}</span>
              <button class="close-dropdown" @click.stop="leftTabExpanded = false">
                <i class="fas fa-times"></i>
              </button>
            </div>
            <div class="dropdown-body">
              <p class="era-desc" v-if="props.characterData.era.description">
                {{ props.characterData.era.description }}
              </p>
              <div class="era-tags" v-if="props.characterData.era.features?.length">
                <span
                  v-for="(feature, idx) in props.characterData.era.features.slice(0, 3)"
                  :key="idx"
                  class="era-tag"
                >
                  {{ feature }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- 中间标题 -->
        <div class="header-center">
          <h2 class="page-title">{{ pageTitle }}</h2>
          <div class="title-decoration"></div>
          <p class="page-subtitle">{{ pageSubtitle }}</p>
        </div>

        <!-- 右侧天赋标签 -->
        <div
          v-if="props.characterData?.talents?.length"
          class="header-tab right-header-tab"
          :class="{ 'expanded': rightTabExpanded }"
          @click.stop="toggleRightTab"
        >
          <div class="tab-badge">
            <i class="fas fa-chevron-down expand-icon"></i>
            <span class="badge-text">天赋</span>
            <i class="fas fa-gem"></i>
          </div>
          
          <!-- 展开内容 -->
          <div class="tab-dropdown" @click.stop>
            <div class="dropdown-header">
              <button class="close-dropdown" @click.stop="rightTabExpanded = false">
                <i class="fas fa-times"></i>
              </button>
              <span class="dropdown-title">天赋能力</span>
              <div class="talent-nav" v-if="props.characterData.talents.length > 1">
                <button
                  class="nav-btn"
                  @click.stop="prevTalent"
                  :disabled="currentTalentIndex === 0"
                >
                  <i class="fas fa-chevron-left"></i>
                </button>
                <span class="nav-indicator">{{ currentTalentIndex + 1 }}/{{ props.characterData.talents.length }}</span>
                <button
                  class="nav-btn"
                  @click.stop="nextTalent"
                  :disabled="currentTalentIndex >= props.characterData.talents.length - 1"
                >
                  <i class="fas fa-chevron-right"></i>
                </button>
              </div>
            </div>
            <div class="dropdown-body talent-carousel">
              <div
                class="talent-slide"
                :class="getTalentRarityClass(currentTalent)"
              >
                <div class="talent-icon-large">
                  <i :class="getTalentIcon(currentTalent)"></i>
                </div>
                <div class="talent-details">
                  <div class="talent-name-large">{{ currentTalent?.name }}</div>
                  <div class="talent-desc-full">{{ currentTalent?.description }}</div>
                </div>
              </div>
              <!-- 滑动指示器 -->
              <div class="carousel-dots" v-if="props.characterData.talents.length > 1">
                <span
                  v-for="(_, idx) in props.characterData.talents"
                  :key="idx"
                  class="dot"
                  :class="{ 'active': idx === currentTalentIndex }"
                  @click.stop="currentTalentIndex = idx"
                ></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 总结页面的简化标题 -->
      <div class="header-section" v-else>
        <h2 class="page-title">{{ pageTitle }}</h2>
        <div class="title-decoration"></div>
        <p class="page-subtitle">{{ pageSubtitle }}</p>
      </div>

      <!-- 进度指示器 -->
      <div v-if="!isSummary" class="progress-indicator">
        <div
          v-for="(stage, index) in displayLifeStages"
          :key="index"
          class="progress-dot"
          :class="{
            'completed': index < currentStageIndex,
            'current': index === currentStageIndex,
            'future': index > currentStageIndex
          }"
        >
          <span class="dot-inner"></span>
          <span class="dot-label">{{ stage.label }}</span>
        </div>
        <div class="progress-line">
          <div class="progress-fill" :style="{ width: progressWidth }"></div>
        </div>
      </div>

      <!-- 故事面板 -->
      <div class="story-panel" v-if="!isSummary">
        <!-- 故事卡片 -->
        <div class="story-card" v-if="currentStory && !isLoading">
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
            <div class="story-header">
              <button
                v-if="!isAgeEditing"
                class="story-age"
                type="button"
                @click="startAgeEdit"
                title="点击修改当前阶段年龄"
              >
                {{ currentStory.age }}
              </button>
              <div v-else class="story-age-editor">
                <input
                  v-model="ageInputValue"
                  class="story-age-input"
                  type="number"
                  min="0"
                  max="999"
                  @keyup.enter="applyAgeEdit"
                  @keyup.esc="cancelAgeEdit"
                  @blur="applyAgeEdit"
                />
                <span class="age-unit">岁</span>
              </div>
              <button
                v-if="!isStageEditing"
                class="story-stage"
                type="button"
                @click="startStageEdit"
                title="点击修改当前阶段标题"
              >
                {{ currentStory.stage }}
              </button>
              <input
                v-else
                v-model="stageInputValue"
                class="story-stage-input"
                type="text"
                maxlength="12"
                @keyup.enter="applyStageEdit"
                @keyup.esc="cancelStageEdit"
                @blur="applyStageEdit"
              />
              <!-- 重新生成按钮 -->
              <button
                class="regenerate-btn"
                @click="toggleRegeneratePanel"
                @mouseenter="soundManager.playHover()"
                title="重新生成此阶段经历"
              >
                <i class="fas fa-sync-alt"></i>
              </button>
            </div>
            <div class="story-text">{{ displayedStoryText }}</div>
            
            <!-- 重新生成面板 - 精美卷轴样式 -->
            <div class="regenerate-panel" v-if="showRegeneratePanel">
              <!-- 装饰边框 -->
              <div class="panel-frame">
                <div class="frame-corner corner-tl"></div>
                <div class="frame-corner corner-tr"></div>
                <div class="frame-corner corner-bl"></div>
                <div class="frame-corner corner-br"></div>
              </div>
              
              <!-- 顶部装饰 -->
              <div class="panel-top-decor">
                <div class="decor-line left"></div>
                <div class="decor-icon">
                  <i class="fas fa-feather-alt"></i>
                </div>
                <div class="decor-line right"></div>
              </div>
              
              <div class="panel-title">
                <span class="title-text">命运指引</span>
                <span class="title-sub">FATE GUIDANCE</span>
              </div>
              
              <div class="panel-body">
                <div class="input-wrapper">
                  <div class="input-decor top-left"></div>
                  <div class="input-decor top-right"></div>
                  <div class="input-decor bottom-left"></div>
                  <div class="input-decor bottom-right"></div>
                  <textarea
                    v-model="regeneratePrompt"
                    class="regenerate-input"
                    placeholder="输入指令生成你想要的出生经历"
                    rows="3"
                  ></textarea>
                </div>
                
                <div class="hint-text">
                  <i class="fas fa-lightbulb"></i>
                  <span>例如：希望遇到一位神秘的魔法师 / 经历一场意外的冒险</span>
                </div>
              </div>
              
              <div class="panel-footer">
                <button
                  class="panel-btn cancel-btn"
                  @click="showRegeneratePanel = false"
                  @mouseenter="soundManager.playHover()"
                >
                  <i class="fas fa-times"></i>
                  <span>取消</span>
                </button>
                <button
                  class="panel-btn confirm-btn"
                  @click="regenerateStory"
                  @mouseenter="soundManager.playHover()"
                  :disabled="isRegenerating"
                >
                  <div class="btn-glow"></div>
                  <i v-if="isRegenerating" class="fas fa-spinner fa-spin"></i>
                  <i v-else class="fas fa-sync-alt"></i>
                  <span>{{ isRegenerating ? '生成中...' : '重新生成' }}</span>
                </button>
              </div>
              
              <!-- 底部装饰 -->
              <div class="panel-bottom-decor">
                <div class="decor-line"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 加载状态 -->
        <div class="loading-card" v-if="isLoading">
          <div class="card-glow"></div>
          <div class="card-border"></div>
          <div class="card-frame">
            <div class="frame-corner corner-tl"></div>
            <div class="frame-corner corner-tr"></div>
            <div class="frame-corner corner-bl"></div>
            <div class="frame-corner corner-br"></div>
          </div>
          <div class="loading-content">
            <div class="loading-spinner">
              <div class="spinner-ring"></div>
              <i class="fas fa-hourglass-half"></i>
            </div>
            <p class="loading-text">命运正在编织中...</p>
          </div>
        </div>
      </div>

      <!-- 选项卡片容器 -->
      <div class="choices-container" v-if="showChoices && currentStory?.choices && !isLoading && !isSummary">
        <div
          v-for="(choice, index) in currentStory.choices"
          :key="index"
          class="choice-card"
          :class="{ 'selected': selectedChoice === index }"
          @click="selectChoice(index)"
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
          </div>
          
          <div class="card-content">
            <div class="choice-icon">
              <i :class="getChoiceIcon(index)"></i>
            </div>
            <div class="choice-text">{{ choice.text }}</div>
            <div class="choice-hint">命运未知</div>
          </div>
        </div>
      </div>

      <!-- 总结页面 -->
      <div class="summary-panel" v-if="isSummary">
        <div class="summary-card">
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
            <div class="summary-header">
              <i class="fas fa-book-open"></i>
              <div class="title-row">
                <h3>人生序章</h3>
                <button
                  class="regenerate-summary-btn"
                  @click="regenerateSummary"
                  :disabled="isRegeneratingSummary"
                  title="重新生成总结"
                >
                  <i class="fas fa-sync-alt" :class="{ 'fa-spin': isRegeneratingSummary }"></i>
                </button>
              </div>
            </div>
            <div class="summary-decoration"></div>
            <div class="summary-text">{{ summaryText }}</div>
            
            <!-- 人生历程回顾 -->
            <div class="life-review">
              <div class="review-title">
                <i class="fas fa-road"></i>
                <span>人生历程</span>
              </div>
              <div class="review-list">
                <div
                  v-for="(story, index) in completedStories"
                  :key="index"
                  class="review-item"
                >
                  <span class="review-age">{{ story.age }}</span>
                  <span class="review-choice">{{ story.choice }}</span>
                </div>
              </div>
            </div>
            
            <!-- 最终属性 - 使用雷达图 -->
            <div class="final-attributes">
              <div class="radar-wrapper">
                <AttributeRadar :modelValue="finalAttributeValues" :size="180" :maxValue="100" :dlc-variable-design="dlcVariableDesign" />
              </div>
              <!-- 属性数值列表 -->
              <div class="attr-changes-list">
                <div
                  v-for="(attr, key) in displayAttributes"
                  :key="key"
                  class="attr-change-item"
                  :class="{ 'has-change': attr.totalChange !== 0 }"
                >
                  <i :class="attr.icon" :style="{ color: attr.color }"></i>
                  <span class="attr-name">{{ attr.name }}</span>
                  <span class="attr-total-value">{{ attr.value }}</span>
                  <span
                    v-if="attr.totalChange !== 0"
                    class="attr-change-badge"
                    :class="{ 'positive': attr.totalChange > 0, 'negative': attr.totalChange < 0 }"
                  >
                    {{ attr.totalChange > 0 ? '+' : '' }}{{ attr.totalChange }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部操作栏 -->
      <div class="action-bar">
        <button
          v-if="!isSummary && !isLoading && currentStageIndex === 0"
          class="action-btn back-btn"
          @click="handleBack"
          @mouseenter="soundManager.playHover()"
        >
          <i class="fas fa-arrow-left"></i>
          <span>返回</span>
        </button>

        <button
          v-if="showChoices && selectedChoice !== null && !isLoading && !isSummary"
          class="action-btn next-btn"
          @click="confirmChoice"
          @mouseenter="soundManager.playHover()"
        >
          <span>确认选择</span>
          <i class="fas fa-arrow-right"></i>
        </button>

        <button
          v-if="isSummary"
          class="action-btn next-btn start-life-btn"
          @click="startLife"
          @mouseenter="soundManager.playHover()"
        >
          <span>开始人生</span>
          <i class="fas fa-play"></i>
        </button>
      </div>

      <!-- 存档命名弹窗 -->
      <div class="modal-overlay" v-if="showSaveNameModal" @click="showSaveNameModal = false">
        <div class="save-name-modal" @click.stop>
          <div class="modal-frame">
            <div class="frame-corner corner-tl"></div>
            <div class="frame-corner corner-tr"></div>
            <div class="frame-corner corner-bl"></div>
            <div class="frame-corner corner-br"></div>
          </div>
          
          <h3 class="modal-title">为这段旅程命名</h3>
          
          <div class="modal-content">
            <p class="modal-desc">请输入存档名称，以便日后回忆这段冒险。</p>
            
            <div class="input-container">
              <input 
                v-model="saveName" 
                type="text" 
                class="save-name-input" 
                placeholder="输入存档名称..."
                @keyup.enter="confirmStartLife"
                maxlength="20"
                autoFocus
              />
              <div class="input-counter">{{ saveName.length }}/20</div>
            </div>
            
            <p class="error-msg" v-if="saveNameError">
              <i class="fas fa-exclamation-circle"></i>
              {{ saveNameError }}
            </p>
          </div>
          
          <div class="modal-actions">
            <button class="modal-btn cancel" @click="showSaveNameModal = false">
              取消
            </button>
            <button class="modal-btn confirm" @click="confirmStartLife">
              开始冒险
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { useAppStore } from '../stores/appStore'
import { useApi } from '../composables/useApi'
import { soundManager } from '../utils/sound'
import startBg from '../assets/start_bg.jpg'
import {
  getPlayerAttributeDisplayName,
  PLAYER_ATTRIBUTE_KEYS,
  getDlcVariableDisplayName,
  resolvePlayerAttributeKey
} from '../utils/dlc-variable-design'
import AttributeRadar from './AttributeRadar.vue'

const props = defineProps({
  totalPoints: {
    type: Number,
    required: true
  },
  characterData: {
    type: Object,
    required: true
  },
  birthplaceData: {
    type: Object,
    required: true
  },
  dlcVariableDesign: {
    type: [Object, Array],
    default: undefined
  }
})

const emit = defineEmits(['back', 'complete'])

const store = useAppStore()
const { callAI } = useApi()
const dlcVariableDesign = computed(() => (
  props.dlcVariableDesign !== undefined
    ? props.dlcVariableDesign
    : (store.config?.variableSystem?.dlcVariableDesign || null)
))

function getPromptPlayerFieldLabel(relativePath = '', fallback = '') {
  return getDlcVariableDisplayName(
    dlcVariableDesign.value,
    `/player/${relativePath}`,
    fallback
  ) || fallback
}

function getPromptNpcFieldLabel(relativePath = '', fallback = '') {
  return getDlcVariableDisplayName(
    dlcVariableDesign.value,
    `/npcs/[NPC_ID]/${relativePath}`,
    fallback
  ) || fallback
}

// Refs
const storyContentRef = ref(null)

// 状态
const currentStageIndex = ref(0)
const isLoading = ref(false)
const isSummary = ref(false)
const currentStory = ref(null)
const completedStories = ref([])
const selectedChoice = ref(null)
const showChoices = ref(false)
const displayedStoryText = ref('')
const summaryText = ref('')

// 重新生成相关状态
const showRegeneratePanel = ref(false)
const regeneratePrompt = ref('')
const isRegenerating = ref(false)
const isRegeneratingSummary = ref(false)

// 年龄/阶段标题编辑相关状态
const isAgeEditing = ref(false)
const ageInputValue = ref('')
const isStageEditing = ref(false)
const stageInputValue = ref('')
const stageAgeOverrides = ref({})
const stageLabelOverrides = ref({})

// 存档命名弹窗
const showSaveNameModal = ref(false)
const saveName = ref('')
const saveNameError = ref('')

// 侧边标签展开状态
const leftTabExpanded = ref(false)
const rightTabExpanded = ref(false)
const currentTalentIndex = ref(0)

// 当前天赋
const currentTalent = computed(() => {
  if (!props.characterData?.talents?.length) return null
  return props.characterData.talents[currentTalentIndex.value]
})

// 属性变化追踪
const attributeChanges = ref({
  '力量': 0,
  '敏捷': 0,
  '体质': 0,
  '智力': 0,
  '魅力': 0,
  '法力': 0
})

const totalAttributeChanges = ref({
  '力量': 0,
  '敏捷': 0,
  '体质': 0,
  '智力': 0,
  '魅力': 0,
  '法力': 0
})

// 人生阶段
const lifeStages = [
  { label: '出生', age: '0岁', key: 'birth' },
  { label: '童年', age: '5岁', key: 'childhood' },
  { label: '少年', age: '10岁', key: 'youth' },
  { label: '成长', age: '15岁', key: 'growth' },
  { label: '降临', age: '18岁', key: 'arrival' }
]

// 根据初始年龄动态生成人生阶段
const dynamicLifeStages = computed(() => {
  const targetAge = parseInt(props.characterData?.age) || 18
  
  // 如果目标年龄很小，至少保留出生
  if (targetAge <= 0) return [{ label: '出生', age: '0岁', key: 'birth' }]
  
  const stages = [
    { label: '出生', age: '0岁', key: 'birth' }
  ]
  
  // 动态计算中间阶段
  if (targetAge <= 20) {
    // 短寿命/年轻角色：使用固定间隔
    if (targetAge > 5) stages.push({ label: '童年', age: '5岁', key: 'childhood' })
    if (targetAge > 10) stages.push({ label: '少年', age: '10岁', key: 'youth' })
    if (targetAge > 15) stages.push({ label: '成长', age: '15岁', key: 'growth' })
  } else {
    // 长寿命/年长角色：按比例分布
    stages.push({ label: '童年', age: `${Math.floor(targetAge * 0.25)}岁`, key: 'childhood' })
    stages.push({ label: '少年', age: `${Math.floor(targetAge * 0.5)}岁`, key: 'youth' })
    stages.push({ label: '成长', age: `${Math.floor(targetAge * 0.75)}岁`, key: 'growth' })
  }
  
  // 如果目标年龄比较大，可以增加更多阶段，或者拉长间隔
  // 这里简单处理，最后阶段为目标年龄
  stages.push({ 
    label: '降临', 
    age: `${targetAge}岁`, 
    key: 'arrival' 
  })
  
  // 排序并去重（防止目标年龄刚好撞上固定点）
  return stages.sort((a, b) => parseInt(a.age) - parseInt(b.age))
    .filter((item, index, self) => 
      index === self.findIndex((t) => t.age === item.age)
    )
})

const displayLifeStages = computed(() => dynamicLifeStages.value.map((stage, index) => {
  const overrideKey = getStageOverrideKey(stage, index)
  return {
    ...stage,
    label: stageLabelOverrides.value[overrideKey] || stage.label,
    age: stageAgeOverrides.value[overrideKey] || stage.age
  }
}))

// 属性配置
const attributeVisualConfig = {
  '力量': { icon: 'fas fa-fist-raised', color: '#ef4444' },
  '敏捷': { icon: 'fas fa-wind', color: '#22c55e' },
  '体质': { icon: 'fas fa-heart', color: '#ec4899' },
  '智力': { icon: 'fas fa-brain', color: '#3b82f6' },
  '魅力': { icon: 'fas fa-star', color: '#f97316' },
  '法力': { icon: 'fas fa-hat-wizard', color: '#a855f7' }
}

const attributeConfig = computed(() => Object.fromEntries(
  PLAYER_ATTRIBUTE_KEYS.map(key => [key, {
    ...attributeVisualConfig[key],
    name: getPlayerAttributeDisplayName(dlcVariableDesign.value, key, key)
  }])
))

const allowedAttributeText = computed(() => PLAYER_ATTRIBUTE_KEYS
  .map(key => getPlayerAttributeDisplayName(dlcVariableDesign.value, key, key))
  .join('、'))

// 计算属性
const pageTitle = computed(() => {
  if (isSummary.value) return '命运已定'
  return '命运之轮'
})

const pageSubtitle = computed(() => {
  if (isSummary.value) return 'YOUR DESTINY HAS BEEN WRITTEN'
  return 'THE WHEEL OF FATE IS TURNING'
})

const birthplaceText = computed(() => {
  const bp = props.birthplaceData?.birthplace
  if (!bp) return '未知'
  
  const regionInfo = bp.regionInfo
  if (regionInfo?.mainRegion?.name) {
    if (regionInfo.poi?.name) {
      return `${regionInfo.poi.name}`
    }
    if (regionInfo.subRegion?.name) {
      return `${regionInfo.subRegion.name}`
    }
    return regionInfo.mainRegion.name
  }
  return '未知之地'
})

const progressWidth = computed(() => {
  const progress = (currentStageIndex.value / (dynamicLifeStages.value.length - 1)) * 100
  return `${Math.min(progress, 100)}%`
})

// 天赋名称
const talentNames = computed(() => {
  if (!props.characterData?.talents || props.characterData.talents.length === 0) {
    return ''
  }
  return props.characterData.talents.map(t => t.name).join('、')
})

// 天赋描述（用于AI提示词）
const talentDescriptions = computed(() => {
  if (!props.characterData?.talents || props.characterData.talents.length === 0) {
    return ''
  }
  return props.characterData.talents.map(t => `${t.name}：${t.description || ''}`).join('；')
})

const displayAttributes = computed(() => {
  const baseAttrs = props.characterData?.attributes || {}
  const raceBonus = props.characterData?.race?.statBonuses || {}
  const talentBonus = {}
  
  // 计算天赋加成
  if (props.characterData?.talents) {
    props.characterData.talents.forEach(talent => {
      if (talent.statBonuses) {
        Object.entries(talent.statBonuses).forEach(([key, value]) => {
          talentBonus[key] = (talentBonus[key] || 0) + value
        })
      }
    })
  }
  
  const result = {}
  Object.entries(attributeConfig.value).forEach(([key, config]) => {
    const base = baseAttrs[key] || 0
    const race = raceBonus[key] || 0
    const talent = talentBonus[key] || 0
    const lifeChange = attributeChanges.value[key] || 0
    const totalChange = totalAttributeChanges.value[key] || 0
    
    result[key] = {
      ...config,
      value: base + race + talent + lifeChange,
      change: lifeChange,
      totalChange: totalChange
    }
  })
  return result
})

// 用于雷达图的属性值对象
const finalAttributeValues = computed(() => {
  const result = {}
  Object.entries(displayAttributes.value).forEach(([key, attr]) => {
    result[key] = attr.value
  })
  return result
})

// 方法
function toggleLeftTab() {
  soundManager.playClick()
  leftTabExpanded.value = !leftTabExpanded.value
  // 展开左边时收起右边
  if (leftTabExpanded.value) {
    rightTabExpanded.value = false
  }
}

function toggleRightTab() {
  soundManager.playClick()
  rightTabExpanded.value = !rightTabExpanded.value
  // 展开右边时收起左边
  if (rightTabExpanded.value) {
    leftTabExpanded.value = false
  }
}

function prevTalent() {
  if (currentTalentIndex.value > 0) {
    soundManager.playClick()
    currentTalentIndex.value--
  }
}

function nextTalent() {
  if (props.characterData?.talents && currentTalentIndex.value < props.characterData.talents.length - 1) {
    soundManager.playClick()
    currentTalentIndex.value++
  }
}

function getTalentRarityClass(talent) {
  const rarity = talent.rarity || 'common'
  return `rarity-${rarity}`
}

function getTalentIcon(talent) {
  // 根据天赋类型返回不同图标
  const category = talent.category || 'general'
  const iconMap = {
    combat: 'fas fa-sword',
    magic: 'fas fa-wand-magic-sparkles',
    social: 'fas fa-comments',
    survival: 'fas fa-shield-alt',
    crafting: 'fas fa-hammer',
    knowledge: 'fas fa-book',
    physical: 'fas fa-dumbbell',
    special: 'fas fa-star',
    general: 'fas fa-gem'
  }
  return iconMap[category] || 'fas fa-gem'
}

function truncateText(text, maxLength) {
  if (!text) return ''
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

function getChoiceIcon(index) {
  const icons = [
    'fas fa-sun',
    'fas fa-moon',
    'fas fa-star',
    'fas fa-bolt'
  ]
  return icons[index] || 'fas fa-circle'
}

function getStageOverrideKey(stage, index) {
  return stage?.key || `stage-${index}`
}

function getStageAt(index) {
  const stage = dynamicLifeStages.value[index]
  if (!stage) return null

  const overrideKey = getStageOverrideKey(stage, index)
  const overrideAge = stageAgeOverrides.value[overrideKey]
  const overrideLabel = stageLabelOverrides.value[overrideKey]

  return {
    ...stage,
    age: overrideAge || stage.age,
    label: overrideLabel || stage.label
  }
}

function startAgeEdit() {
  if (!currentStory.value) return

  soundManager.playClick()
  isStageEditing.value = false
  isAgeEditing.value = true
  ageInputValue.value = String(parseInt(currentStory.value.age, 10) || 0)
}

function applyAgeEdit() {
  if (!isAgeEditing.value || !currentStory.value) return

  const fallbackAge = parseInt(currentStory.value.age, 10) || 0
  const parsedAge = parseInt(ageInputValue.value, 10)
  const safeAge = Number.isNaN(parsedAge)
    ? fallbackAge
    : Math.min(Math.max(parsedAge, 0), 999)

  const nextAgeText = `${safeAge}岁`
  const stage = dynamicLifeStages.value[currentStageIndex.value]
  if (stage) {
    const overrideKey = getStageOverrideKey(stage, currentStageIndex.value)
    stageAgeOverrides.value[overrideKey] = nextAgeText
  }

  currentStory.value.age = nextAgeText
  isAgeEditing.value = false
}

function cancelAgeEdit() {
  isAgeEditing.value = false
}

function startStageEdit() {
  if (!currentStory.value) return

  soundManager.playClick()
  isAgeEditing.value = false
  isStageEditing.value = true
  stageInputValue.value = currentStory.value.stage || ''
}

function applyStageEdit() {
  if (!isStageEditing.value || !currentStory.value) return

  const fallbackStage = currentStory.value.stage || ''
  const nextStageText = stageInputValue.value.trim().slice(0, 12) || fallbackStage
  const stage = dynamicLifeStages.value[currentStageIndex.value]

  if (stage) {
    const overrideKey = getStageOverrideKey(stage, currentStageIndex.value)
    stageLabelOverrides.value[overrideKey] = nextStageText
  }

  currentStory.value.stage = nextStageText
  isStageEditing.value = false
}

function cancelStageEdit() {
  isStageEditing.value = false
}

function toggleRegeneratePanel() {
  soundManager.playClick()
  showRegeneratePanel.value = !showRegeneratePanel.value
  if (showRegeneratePanel.value) {
    regeneratePrompt.value = ''
  }
}

async function regenerateStory() {
  if (isRegenerating.value) return
  
  soundManager.playClick()
  isRegenerating.value = true
  showRegeneratePanel.value = false
  showChoices.value = false
  
  try {
    const stage = getStageAt(currentStageIndex.value)
    if (!stage) return

    const apiConfig = store.currentApiConfig
    
    if (!apiConfig.key) {
      // 使用默认故事
      await generateDefaultStory(stage)
    } else {
      // 构建带附加指令的提示词
      const prompt = buildStoryPrompt(stage, regeneratePrompt.value)
      
      // 调用API
      const response = await callApi(prompt, apiConfig)
      
      if (response) {
        try {
          const storyData = parseApiResponse(response)
          currentStory.value = {
            age: stage.age,
            stage: stage.label,
            text: storyData.story,
            choices: storyData.choices
          }
        } catch (e) {
          console.error('解析故事失败:', e)
          await generateDefaultStory(stage)
        }
      } else {
        await generateDefaultStory(stage)
      }
    }
    
    // 重置选择状态
    selectedChoice.value = null
    showChoices.value = true
    await typewriterEffect()
    
    soundManager.playSuccess()
  } catch (error) {
    console.error('重新生成故事失败:', error)
    const fallbackStage = getStageAt(currentStageIndex.value)
    if (fallbackStage) {
      await generateDefaultStory(fallbackStage)
    }
    showChoices.value = true
    await typewriterEffect()
  } finally {
    isRegenerating.value = false
    regeneratePrompt.value = ''
  }
}

function selectChoice(index) {
  soundManager.playClick()
  selectedChoice.value = index
}

async function confirmChoice() {
  if (selectedChoice.value === null || !currentStory.value?.choices) return
  
  soundManager.playConfirm()
  
  const choice = currentStory.value.choices[selectedChoice.value]
  
  const normalizedEffects = Array.isArray(choice.effects)
    ? choice.effects
        .map(effect => ({
          ...effect,
          attr: getAttributeKey(effect?.attr) || effect?.attr,
          value: Number(effect?.value) || 0
        }))
        .filter(effect => effect.attr)
    : []

  // 应用属性变化
  normalizedEffects.forEach(effect => {
    const attrKey = getAttributeKey(effect.attr)
    if (attrKey) {
      attributeChanges.value[attrKey] += effect.value
      totalAttributeChanges.value[attrKey] += effect.value
    }
  })
  
  // 保存已完成的故事
  completedStories.value.push({
    ...currentStory.value,
    choice: choice.text,
    effects: normalizedEffects
  })
  
  // 重置状态
  showChoices.value = false
  selectedChoice.value = null
  currentStory.value = null
  
  // 重置当前阶段的属性变化显示
  Object.keys(attributeChanges.value).forEach(key => {
    attributeChanges.value[key] = 0
  })
  
  // 进入下一阶段
  currentStageIndex.value++
  
  // 滚动到底部
  await nextTick()
  scrollToBottom()
  
  // 检查是否结束
  if (currentStageIndex.value >= dynamicLifeStages.value.length) {
    await generateSummary()
  } else {
    await generateStory()
  }
}

function getAttributeKey(attrName) {
  return resolvePlayerAttributeKey(dlcVariableDesign.value, attrName)
}

function parseApiResponse(response) {
  if (!response) return null
  try {
    // 移除可能的 Markdown 代码块标记
    let cleanJson = response.replace(/```json\s*|\s*```/g, '').trim()
    
    // 尝试提取 JSON 部分（如果包含在其他文本中）
    const firstBrace = cleanJson.indexOf('{')
    const lastBrace = cleanJson.lastIndexOf('}')
    if (firstBrace !== -1 && lastBrace !== -1) {
      cleanJson = cleanJson.substring(firstBrace, lastBrace + 1)
    }
    
    return JSON.parse(cleanJson)
  } catch (e) {
    console.error('JSON解析失败:', e)
    console.log('原始响应:', response)
    throw e
  }
}

async function generateStory() {
  isLoading.value = true
  
  try {
    const stage = getStageAt(currentStageIndex.value)
    if (!stage) return

    const apiConfig = store.currentApiConfig
    
    if (!apiConfig.key) {
      // 使用默认故事
      await generateDefaultStory(stage)
      return
    }
    
    // 构建提示词
    const prompt = buildStoryPrompt(stage)
    
    // 调用API
    const response = await callApi(prompt, apiConfig)
    
    if (response) {
      try {
        const storyData = parseApiResponse(response)
        currentStory.value = {
          age: stage.age,
          stage: stage.label,
          text: storyData.story,
          choices: storyData.choices
        }
      } catch (e) {
        console.error('解析故事失败:', e)
        await generateDefaultStory(stage)
      }
    } else {
      await generateDefaultStory(stage)
    }
  } catch (error) {
    console.error('生成故事失败:', error)
    const fallbackStage = getStageAt(currentStageIndex.value)
    if (fallbackStage) {
      await generateDefaultStory(fallbackStage)
    }
  } finally {
    isLoading.value = false
    showChoices.value = true
    await typewriterEffect()
  }
}

async function generateDefaultStory(stage) {
  const defaultStories = getDefaultStories()
  const storyTemplate = defaultStories[stage.key]
  
  if (storyTemplate) {
    currentStory.value = {
      age: stage.age,
      stage: stage.label,
      text: storyTemplate.text
        .replace('{name}', props.characterData?.name || '你')
        .replace('{race}', props.characterData?.race?.name || '未知种族')
        .replace(/{age}/g, stage.age)
        .replace('{birthplace}', birthplaceText.value)
        .replace('{era}', props.characterData?.era?.name || '未知时代'),
      choices: storyTemplate.choices
    }
  }
}

function getDefaultStories() {
  return {
    birth: {
      text: `在${props.characterData?.era?.name || '这个时代'}的{birthplace}，一个新生命诞生了。{name}，作为一个{race}，你的第一声啼哭划破了宁静的空气。你的父母看着你，眼中满是期待与爱意。命运的齿轮开始转动...`,
      choices: [
        { text: '安静地观察周围的世界', effects: [{ attr: '智力', value: 2 }, { attr: '敏捷', value: 1 }] },
        { text: '大声哭闹，展现强健的肺活量', effects: [{ attr: '体质', value: 2 }, { attr: '力量', value: 1 }] },
        { text: '对着母亲露出微笑', effects: [{ attr: '魅力', value: 3 }] },
        { text: '似乎能感受到周围的魔力波动', effects: [{ attr: '法力', value: 2 }, { attr: '智力', value: 1 }] }
      ]
    },
    childhood: {
      text: `{age}的时候，{name}已经开始探索这个神奇的世界。在{birthplace}的日子里，你展现出了独特的性格和天赋。一天，你发现了一件有趣的事物...`,
      choices: [
        { text: '发现一本古老的魔法书籍', effects: [{ attr: '法力', value: 2 }, { attr: '智力', value: 2 }] },
        { text: '与村里的孩子们打成一片', effects: [{ attr: '魅力', value: 2 }, { attr: '敏捷', value: 1 }] },
        { text: '帮助父母做一些力所能及的事', effects: [{ attr: '力量', value: 2 }, { attr: '体质', value: 1 }] },
        { text: '独自在森林边缘探险', effects: [{ attr: '敏捷', value: 2 }, { attr: '智力', value: 1 }] }
      ]
    },
    youth: {
      text: `{age}的{name}已经开始展露锋芒。作为一个{race}，你的成长速度令人惊讶。这一年，一位神秘的旅人来到了{birthplace}，他注意到了你身上的特质...`,
      choices: [
        { text: '向旅人请教剑术', effects: [{ attr: '力量', value: 3 }, { attr: '敏捷', value: 2 }] },
        { text: '与旅人探讨魔法奥秘', effects: [{ attr: '法力', value: 3 }, { attr: '智力', value: 2 }] },
        { text: '听旅人讲述外面世界的故事', effects: [{ attr: '智力', value: 2 }, { attr: '魅力', value: 2 }] },
        { text: '陪旅人采集草药', effects: [{ attr: '体质', value: 3 }, { attr: '敏捷', value: 1 }] }
      ]
    },
    growth: {
      text: `{age}，{name}已经成长为一个令人瞩目的存在。{birthplace}的人们都在谈论你的未来。这一年，一场意外的事件改变了你的人生轨迹...`,
      choices: [
        { text: '在危机中保护了他人', effects: [{ attr: '力量', value: 2 }, { attr: '魅力', value: 3 }] },
        { text: '发现了自己隐藏的魔法天赋', effects: [{ attr: '法力', value: 4 }, { attr: '智力', value: 1 }] },
        { text: '在困境中展现出过人的智慧', effects: [{ attr: '智力', value: 3 }, { attr: '敏捷', value: 2 }] },
        { text: '经历了一次生死考验', effects: [{ attr: '体质', value: 4 }, { attr: '力量', value: 1 }] }
      ]
    },
    arrival: {
      text: `{age}，{name}已经准备好踏上自己的冒险之旅。站在{birthplace}的边界，你回望这片养育你的土地，心中涌起无限感慨。未来的道路充满未知，但你知道，这就是你命运的起点...`,
      choices: [
        { text: '怀着对力量的渴望踏上旅途', effects: [{ attr: '力量', value: 3 }, { attr: '体质', value: 2 }] },
        { text: '带着对魔法的追求出发', effects: [{ attr: '法力', value: 3 }, { attr: '智力', value: 2 }] },
        { text: '以冒险者的身份开始新生活', effects: [{ attr: '敏捷', value: 3 }, { attr: '魅力', value: 2 }] },
        { text: '立志成为一名受人尊敬的人', effects: [{ attr: '魅力', value: 4 }, { attr: '智力', value: 1 }] }
      ]
    }
  }
}

function buildStoryPrompt(stage, additionalPrompt = '') {
  // 收集完整的角色信息
  const name = props.characterData?.name || '主角'
  const race = props.characterData?.race?.name || '人类'
  const raceDesc = props.characterData?.race?.description || ''
  const era = props.characterData?.era?.name || '中世纪'
  const eraDesc = props.characterData?.era?.description || ''
  const difficulty = props.characterData?.difficulty?.name || '普通'
  const difficultyDesc = props.characterData?.difficulty?.description || ''
  const finalStageIndex = dynamicLifeStages.value.length - 1
  const finalStage = getStageAt(finalStageIndex)
  const age = parseInt(finalStage?.age, 10) || props.characterData?.age || 18
  
  // 出生地信息
  const birthplace = birthplaceText.value
  const birthplaceRegion = props.birthplaceData?.birthplace?.regionInfo?.mainRegion
  const birthplaceDesc = birthplaceRegion?.description || ''
  const birthplaceFeatures = birthplaceRegion?.features?.join('、') || ''
  
  // 天赋信息
  const talents = talentNames.value || '无'
  const talentDetails = talentDescriptions.value || ''
  
  // 背景信息
  const background = props.characterData?.background || ''
  
  // 之前的经历
  const previousEvents = completedStories.value.map(s =>
    `【${s.stage}(${s.age})】${s.text}\n→ 做出选择：${s.choice}\n→ 结果：${s.effects ? s.effects.map(e => `${e.attr}${e.value > 0 ? '+' : ''}${e.value}`).join('，') : '无属性变化'}`
  ).join('\n\n')
  
  // 当前属性
  const currentAttributes = Object.entries(displayAttributes.value)
    .map(([key, attr]) => `${attr.name}:${attr.value}`)
    .join(', ')
  
  // 附加指令部分
  const additionalSection = additionalPrompt?.trim()
    ? `\n【用户附加指令】\n请在故事中融入以下元素或方向：\n${additionalPrompt.trim()}\n`
    : ''
  
  return `请为角色生成一段符合其背景设定的人生经历故事。
请特别注意：必须返回纯净的JSON格式，不要包含Markdown代码块标记（如\`\`\`json）。

【角色基本信息】
- ${getPromptPlayerFieldLabel('姓名', '姓名')}：${name}
- ${getPromptPlayerFieldLabel('种族', '种族')}：${race}${raceDesc ? `（${raceDesc}）` : ''}
- 难度：${difficulty}${difficultyDesc ? `（${difficultyDesc}）` : ''}
- ${getPromptPlayerFieldLabel('年龄', '年龄')}：${age}岁

【时代背景】
- 时代：${era}
- 时代描述：${eraDesc || '一个充满魔法与冒险的时代'}

【出生地】
- 地点：${birthplace}
- 地区特点：${birthplaceDesc || '一片神秘的土地'}
${birthplaceFeatures ? `- 地区特色：${birthplaceFeatures}` : ''}

【天赋能力】
- 天赋：${talents}
${talentDetails ? `- 天赋详情：${talentDetails}` : ''}

【背景故事】
${background || '一个普通的异世界居民'}
${(() => {
  if (props.characterData?.significantOther) {
    let soList = []
    if (Array.isArray(props.characterData.significantOther.list)) {
      soList = props.characterData.significantOther.list
    } else if (typeof props.characterData.significantOther === 'object') {
      soList = [props.characterData.significantOther]
    }
    if (soList.length > 0) {
      const npcNameLabel = getPromptNpcFieldLabel('姓名', '姓名')
      const npcGenderLabel = getPromptNpcFieldLabel('性别', '性别')
      const npcAgeLabel = getPromptNpcFieldLabel('年龄', '年龄')
      const npcRaceLabel = getPromptNpcFieldLabel('种族', '种族')
      const npcJobLabel = getPromptNpcFieldLabel('职业', '职业')
      const npcLevelLabel = getPromptNpcFieldLabel('等级', '等级')
      const npcRankLabel = getPromptNpcFieldLabel('冒险等级', '冒险等级')
      const npcBackgroundLabel = getPromptNpcFieldLabel('背景', '设定')
      const npcPersonalityLabel = getPromptNpcFieldLabel('性格', '性格')
      const npcAppearanceLabel = getPromptNpcFieldLabel('外貌', '外貌')
      const npcClothingLabel = getPromptNpcFieldLabel('穿着', '穿着')
      const npcCurrentActionLabel = getPromptNpcFieldLabel('当前行动', '当前行动')
      const npcShortTermGoalLabel = getPromptNpcFieldLabel('短期目标', '短期目标')
      const npcLongTermGoalLabel = getPromptNpcFieldLabel('长期目标', '长期目标')
      const npcThoughtsLabel = getPromptNpcFieldLabel('内心想法', '内心想法')
      const npcSexualExperienceLabel = getPromptNpcFieldLabel('性经验', '性经验')
      return `\n【重要之人】\n` + soList.map(so => [
        `- ${npcNameLabel}：${so.name}`,
        `  ${npcGenderLabel}：${so.gender === 'male' ? '男' : so.gender === 'female' ? '女' : so.gender ? '其他' : '未知'}`,
        `  ${npcAgeLabel}：${so.age ?? '未知'}`,
        `  关系：${so.relationship || '重要之人'}`,
        so.race ? `  ${npcRaceLabel}：${so.race}` : '',
        so.job ? `  ${npcJobLabel}：${so.job}` : '',
        so.level ? `  ${npcLevelLabel}：${so.level}` : '',
        so.adventureRank ? `  ${npcRankLabel}：${so.adventureRank}` : '',
        so.personality ? `  ${npcPersonalityLabel}：${so.personality}` : '',
        so.appearance ? `  ${npcAppearanceLabel}：${so.appearance}` : '',
        so.clothing ? `  ${npcClothingLabel}：${so.clothing}` : '',
        so.currentAction ? `  ${npcCurrentActionLabel}：${so.currentAction}` : '',
        so.shortTermGoal ? `  ${npcShortTermGoalLabel}：${so.shortTermGoal}` : '',
        so.longTermGoal ? `  ${npcLongTermGoalLabel}：${so.longTermGoal}` : '',
        so.thoughts ? `  ${npcThoughtsLabel}：${so.thoughts}` : '',
        so.sexualExperience ? `  ${npcSexualExperienceLabel}：${so.sexualExperience}` : '',
        `  ${npcBackgroundLabel}：${so.background || '暂无设定'}`
      ].filter(Boolean).join('\n')).join('\n')
    }
  }
  return ''
})()}

【当前属性】
${currentAttributes}

【当前阶段】
${stage.label}（${stage.age}）

【之前的人生经历】
${previousEvents || '这是故事的开始，命运的齿轮刚刚转动...'}

【创作要求】
1. 故事必须体现角色所处的时代特征（${era}）
2. 故事应反映角色的天赋能力（${talents}）对成长的影响
3. 故事场景应与出生地（${birthplace}）的环境特色相符
4. 故事应与角色的种族（${race}）特性相关
5. 【重要】故事必须与【之前的人生经历】保持高度连贯，承接上文的发展
6. 每个选项应该有不同的发展方向，影响不同的属性
7. 故事长度：100-150字
8. 选项数量：4个
${additionalSection}

严格按照以下JSON格式返回（绝对不要使用Markdown代码块，不要包含 \`\`\`json 等标记，直接返回JSON字符串）：
{
  "story": "故事叙述内容...",
  "choices": [
    { "text": "选项描述", "effects": [{ "attr": "属性名", "value": 数值 }] },
    { "text": "选项描述", "effects": [{ "attr": "属性名", "value": 数值 }] },
    { "text": "选项描述", "effects": [{ "attr": "属性名", "value": 数值 }] },
    { "text": "选项描述", "effects": [{ "attr": "属性名", "value": 数值 }] }
  ]
}

属性名只能是：${allowedAttributeText.value}
数值范围：-3到+5（正面选择通常+2到+4，风险选择可能有负面效果）`
}

async function callApi(prompt, config) {
  try {
    const provider = config?.provider || 'openai'
    const baseUrl = config?.useProxy ? config?.proxyUrl : config?.url
    const apiKey = (config?.useProxy && config?.proxyPassword) ? config?.proxyPassword : config?.key

    if (!baseUrl) {
      console.error('[BirthInit] API URL 未配置')
      return null
    }
    if (!apiKey) {
      console.error('[BirthInit] API Key 未配置')
      return null
    }
    if (!config?.model) {
      console.error('[BirthInit] 模型未配置')
      return null
    }

    console.log(`[BirthInit] 调用API: ${provider}, URL: ${baseUrl}, Model: ${config.model}, Stream: ${Boolean(config.stream)}`)

    const response = await callAI(
      {
        ...config,
        skipPromptBuild: true,
        temperature: config.temperature !== undefined ? config.temperature : 0.7
      },
      [{ role: 'user', content: prompt }],
      null,
      null
    )

    const text = typeof response?.content === 'string' ? response.content.trim() : ''
    if (!text) return null

    console.log('[BirthInit] API响应:', text.substring(0, 100) + (text.length > 100 ? '...' : ''))
    return text
  } catch (error) {
    console.error('[BirthInit] API调用失败:', error)
    return null
  }
}

async function typewriterEffect() {
  if (!currentStory.value?.text) return
  
  const text = currentStory.value.text
  displayedStoryText.value = ''
  
  for (let i = 0; i < text.length; i++) {
    displayedStoryText.value += text[i]
    if (i % 5 === 0) {
      soundManager.playIntroChar()
    }
    await new Promise(resolve => setTimeout(resolve, 30))
  }
}

async function generateSummary() {
  isLoading.value = true
  isSummary.value = true
  
  try {
    const apiConfig = store.currentApiConfig
    
    if (!apiConfig.key) {
      // 使用默认总结
      summaryText.value = generateDefaultSummary()
    } else {
      const prompt = buildSummaryPrompt()
      const response = await callApi(prompt, apiConfig)
      
      if (response) {
        summaryText.value = response
      } else {
        summaryText.value = generateDefaultSummary()
      }
    }
  } catch (error) {
    console.error('生成总结失败:', error)
    summaryText.value = generateDefaultSummary()
  } finally {
    isLoading.value = false
    await nextTick()
    scrollToBottom()
  }
}

async function regenerateSummary() {
  if (isRegeneratingSummary.value) return
  
  soundManager.playClick()
  isRegeneratingSummary.value = true
  
  try {
    const apiConfig = store.currentApiConfig
    
    if (!apiConfig.key) {
      summaryText.value = generateDefaultSummary()
    } else {
      const prompt = buildSummaryPrompt()
      const response = await callApi(prompt, apiConfig)
      
      if (response) {
        summaryText.value = response.replace(/```\w*\s*|\s*```/g, '').trim()
      } else {
        summaryText.value = generateDefaultSummary()
      }
    }
    soundManager.playSuccess()
  } catch (error) {
    console.error('重新生成总结失败:', error)
  } finally {
    isRegeneratingSummary.value = false
  }
}

function buildSummaryPrompt() {
  const events = completedStories.value.map(s => `${s.stage}(${s.age})：${s.text} 选择：${s.choice}`).join('\n\n')
  
  return `请为这个角色的人生序章写一段优美的总结（150-200字）：

角色：${props.characterData?.name || '主角'}
种族：${props.characterData?.race?.name || '人类'}
时代：${props.characterData?.era?.name || '未知'}
出生地：${birthplaceText.value}

人生经历：
${events}

请写出一段富有诗意的总结，描述这个角色从出生到成年的成长历程，以及他/她即将踏上的冒险之旅。不要使用任何格式标记，直接返回纯文本。`
}

function generateDefaultSummary() {
  const name = props.characterData?.name || '你'
  const race = props.characterData?.race?.name || '一个普通人'
  const era = props.characterData?.era?.name || '这个时代'
  const birthplace = birthplaceText.value
  
  return `在${era}的${birthplace}，${name}——一个${race}——开始了自己的人生旅程。

从呱呱坠地的那一刻起，命运就已经为你编织了独特的篇章。童年的探索让你初识这个世界的奥秘，少年时期的际遇塑造了你的性格与志向，而成长中的每一次抉择，都让你离真正的自我更近一步。

如今，站在成年的门槛上，你已经准备好迎接命运的挑战。你的故事才刚刚开始，无数的冒险与机遇正在前方等待着你。

愿星辰指引你的道路，愿命运眷顾你的征程。`
}

function scrollToBottom() {
  if (storyContentRef.value) {
    storyContentRef.value.scrollTop = storyContentRef.value.scrollHeight
  }
}

function handleBack() {
  soundManager.playClick()
  emit('back', {
    // 返回时可以保存当前状态
  })
}

function buildUniqueSaveNameForAgent(preferredName = '') {
  const baseName = String(preferredName ?? '').trim() || (props.characterData?.name ? `${props.characterData.name}的冒险` : '新的冒险')
  const existing = new Set((store.saves || []).map(item => String(item?.name ?? '').trim()).filter(Boolean))

  if (!existing.has(baseName)) {
    return baseName
  }

  let index = 2
  let candidate = `${baseName} ${index}`
  while (existing.has(candidate)) {
    index += 1
    candidate = `${baseName} ${index}`
  }

  return candidate
}

function startLife() {
  soundManager.playClick()
  // 打开存档命名弹窗
  saveName.value = props.characterData?.name ? `${props.characterData.name}的冒险` : '新的冒险'
  saveNameError.value = ''
  showSaveNameModal.value = true
}

function confirmStartLife() {
  // 验证存档名称
  if (!saveName.value.trim()) {
    saveNameError.value = '存档名称不能为空'
    soundManager.playError()
    return
  }
  
  // 检查名称是否重复
  if (store.saves.some(s => s.name === saveName.value.trim())) {
    saveNameError.value = '存档名称已存在，请换一个名字'
    soundManager.playError()
    return
  }
  
  soundManager.playSuccess()
  showSaveNameModal.value = false
  
  // 计算最终属性
  const finalAttributes = {}
  Object.entries(displayAttributes.value).forEach(([key, attr]) => {
    finalAttributes[key] = attr.value
  })
  
  // 计算战斗属性 (参考 useVariableSystem.js logic)
  const expMultiplier = props.characterData?.race?.expMultiplier || 100
  const strength = finalAttributes['力量'] || 0
  const agility = finalAttributes['敏捷'] || 0
  const vitality = finalAttributes['体质'] || 0
  const intelligence = finalAttributes['智力'] || 0
  const charisma = finalAttributes['魅力'] || 0
  const mana = finalAttributes['法力'] || 0

  // 获取种族基础数值 (如果没有则使用默认值)
  const raceBaseHp = props.characterData?.race?.baseHp
  const raceBaseMp = props.characterData?.race?.baseMp

  // 计算血量和魔力：基础值 + 属性修正
  // 如果没有种族基础值(旧存档/数据)，则使用默认公式
  const hp = raceBaseHp !== undefined 
    ? Math.max(1, Math.round(raceBaseHp + vitality * 2))
    : Math.max(1, Math.round(50 + vitality * (expMultiplier / 10 + strength / 100)))
    
  const mp = raceBaseMp !== undefined
    ? Math.max(0, Math.round(raceBaseMp + mana + intelligence * 0.5))
    : Math.max(1, Math.round(intelligence * 1.2 + mana * 0.5))

  const phy = Math.max(1, Math.round(strength * 1.2 + agility * 0.5))
  const vit = Math.max(1, Math.round(vitality * 1.2 + strength * 0.4))
  const mnd = Math.max(1, Math.round(mana * 1.2 + charisma * 0.5))

  finalAttributes['血量'] = hp
  finalAttributes['血量最大值'] = hp
  finalAttributes['魔力'] = mp
  finalAttributes['魔力最大值'] = mp

  emit('complete', {
    lifeStory: completedStories.value,
    summary: summaryText.value,
    finalAttributes,
    attributeChanges: totalAttributeChanges.value,
    saveName: saveName.value.trim()
  })
}

function getAgentState() {
  return {
    isSummary: isSummary.value,
    isLoading: isLoading.value,
    currentStageIndex: currentStageIndex.value,
    completedStoryCount: completedStories.value.length,
    showSaveNameModal: showSaveNameModal.value,
    saveName: saveName.value,
    saveNameError: saveNameError.value
  }
}

function openSaveNameModalForAgent(preferredName = '') {
  saveName.value = buildUniqueSaveNameForAgent(preferredName)
  saveNameError.value = ''
  showSaveNameModal.value = true
  return { success: true, saveName: saveName.value, state: getAgentState() }
}

function setSaveNameForAgent(name, options = {}) {
  const unique = options.unique !== false
  const preferred = String(name ?? '').trim()
  saveName.value = unique ? buildUniqueSaveNameForAgent(preferred) : preferred
  saveNameError.value = ''
  showSaveNameModal.value = true
  return { success: Boolean(saveName.value.trim()), saveName: saveName.value, state: getAgentState() }
}

function confirmStartLifeForAgent(preferredName = '') {
  if (preferredName || !showSaveNameModal.value) {
    openSaveNameModalForAgent(preferredName || saveName.value)
  }

  confirmStartLife()
  return {
    success: !showSaveNameModal.value && !saveNameError.value,
    saveName: saveName.value.trim(),
    error: saveNameError.value,
    state: getAgentState()
  }
}

defineExpose({
  getAgentState,
  openSaveNameModalForAgent,
  setSaveNameForAgent,
  confirmStartLifeForAgent,
  buildUniqueSaveNameForAgent
})

watch(currentStageIndex, () => {
  isAgeEditing.value = false
  isStageEditing.value = false
})

// 生命周期
onMounted(async () => {
  // 开始生成第一个故事
  await generateStory()
})
</script>

<style scoped>
.birth-init-screen {
  /* 复用 DifficultySelection 的变量 */
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-glow: rgba(212, 168, 83, 0.4);
  --bg-dark: #0f0f1a;
  --text-primary: #ffffff;
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-dim: rgba(255, 255, 255, 0.4);
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);
  --positive: #4ade80;
  --negative: #f87171;
  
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
  padding: 40px;
  overflow-y: auto;
}

/* 隐藏滚动条但保留滚动功能 */
.main-content::-webkit-scrollbar {
  width: 0;
  display: none;
}

.main-content {
  -ms-overflow-style: none;  /* IE and Edge */
  scrollbar-width: none;  /* Firefox */
}

/* 标题区域 */
.header-section {
  text-align: center;
  margin-bottom: 30px;
  flex-shrink: 0;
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
  margin: 0 auto 12px;
  box-shadow: 0 0 10px var(--gold-glow);
}

.page-subtitle {
  font-size: 12px;
  color: var(--text-dim);
  letter-spacing: 3px;
  margin: 0;
  text-transform: uppercase;
}

/* 标题区域带左右标签 */
.header-with-tabs {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 20px;
  margin-bottom: 20px;
  flex-shrink: 0;
  width: 100%;
  position: relative;
}

.header-center {
  text-align: center;
  flex-shrink: 0;
}

/* 头部标签样式 */
.header-tab {
  position: relative;
  cursor: pointer;
  flex-shrink: 0;
}

.tab-badge {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: linear-gradient(135deg, rgba(20, 20, 35, 0.95) 0%, rgba(30, 30, 50, 0.9) 100%);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 25px;
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;
}

.header-tab:hover .tab-badge {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.15) 0%, rgba(30, 30, 50, 0.95) 100%);
  border-color: rgba(212, 168, 83, 0.5);
  transform: translateY(-2px);
}

.header-tab.expanded .tab-badge {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.2) 0%, rgba(30, 30, 50, 0.95) 100%);
  border-color: var(--gold-primary);
}

.tab-badge i {
  font-size: 14px;
  color: var(--gold-primary);
}

.badge-text {
  font-size: 13px;
  color: var(--gold-light);
  font-weight: 500;
  letter-spacing: 1px;
}

.expand-icon {
  font-size: 10px !important;
  color: var(--text-dim) !important;
  transition: transform 0.3s ease;
}

.header-tab.expanded .expand-icon {
  transform: rotate(180deg);
  color: var(--gold-primary) !important;
}

/* 下拉内容 */
.tab-dropdown {
  position: absolute;
  top: calc(100% + 10px);
  width: 280px;
  background: linear-gradient(135deg, rgba(20, 20, 35, 0.98) 0%, rgba(30, 30, 50, 0.95) 100%);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 12px;
  backdrop-filter: blur(15px);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
  opacity: 0;
  visibility: hidden;
  transform: translateY(-10px);
  transition: all 0.3s ease;
  z-index: 100;
}

.left-header-tab .tab-dropdown {
  left: 0;
}

.right-header-tab .tab-dropdown {
  right: 0;
}

.header-tab.expanded .tab-dropdown {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}

.dropdown-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid rgba(212, 168, 83, 0.2);
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.1) 0%, transparent 100%);
  border-radius: 12px 12px 0 0;
}

.dropdown-title {
  flex: 1;
  font-size: 15px;
  color: var(--gold-light);
  font-weight: 600;
  letter-spacing: 1px;
}

.close-dropdown {
  width: 26px;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.05);
  cursor: pointer;
  transition: all 0.3s ease;
}

.close-dropdown:hover {
  background: rgba(212, 168, 83, 0.2);
}

.close-dropdown i {
  font-size: 11px;
  color: var(--text-dim);
}

.close-dropdown:hover i {
  color: var(--gold-primary);
}

.dropdown-body {
  padding: 16px;
}

/* 时代下拉样式 */
.era-desc {
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.6;
  margin: 0 0 12px;
}

.era-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.era-tag {
  padding: 5px 12px;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.15) 0%, rgba(212, 168, 83, 0.05) 100%);
  border: 1px solid rgba(212, 168, 83, 0.25);
  border-radius: 15px;
  font-size: 11px;
  color: var(--gold-light);
}

/* 天赋导航 */
.talent-nav {
  display: flex;
  align-items: center;
  gap: 8px;
}

.nav-btn {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 6px;
  background: rgba(212, 168, 83, 0.1);
  cursor: pointer;
  transition: all 0.3s ease;
}

.nav-btn:hover:not(:disabled) {
  background: rgba(212, 168, 83, 0.2);
  border-color: rgba(212, 168, 83, 0.5);
}

.nav-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.nav-btn i {
  font-size: 10px;
  color: var(--gold-primary);
}

.nav-indicator {
  font-size: 11px;
  color: var(--text-dim);
  min-width: 30px;
  text-align: center;
}

/* 天赋轮播 */
.talent-carousel {
  padding: 16px;
}

.talent-slide {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 16px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.talent-icon-large {
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.2) 0%, rgba(212, 168, 83, 0.1) 100%);
  border: 1px solid rgba(212, 168, 83, 0.3);
  margin-bottom: 12px;
}

.talent-icon-large i {
  font-size: 24px;
  color: var(--gold-primary);
}

.talent-name-large {
  font-size: 16px;
  color: var(--text-primary);
  font-weight: 600;
  margin-bottom: 8px;
}

.talent-desc-full {
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.6;
}

/* 轮播指示器 */
.carousel-dots {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-top: 14px;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  cursor: pointer;
  transition: all 0.3s ease;
}

.dot:hover {
  background: rgba(212, 168, 83, 0.4);
}

.dot.active {
  background: var(--gold-primary);
  box-shadow: 0 0 8px var(--gold-glow);
}

/* 天赋稀有度样式 */
.talent-slide.rarity-legendary {
  border-color: rgba(255, 215, 0, 0.2);
  background: linear-gradient(135deg, rgba(255, 215, 0, 0.08) 0%, rgba(0, 0, 0, 0.2) 100%);
}

.talent-slide.rarity-legendary .talent-icon-large {
  background: linear-gradient(135deg, rgba(255, 215, 0, 0.3) 0%, rgba(255, 140, 0, 0.2) 100%);
  border-color: rgba(255, 215, 0, 0.4);
  box-shadow: 0 0 20px rgba(255, 215, 0, 0.2);
}

.talent-slide.rarity-legendary .talent-icon-large i {
  color: #ffd700;
  text-shadow: 0 0 10px rgba(255, 215, 0, 0.6);
}

.talent-slide.rarity-legendary .talent-name-large {
  color: #ffd700;
}

.talent-slide.rarity-epic {
  border-color: rgba(168, 85, 247, 0.2);
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.08) 0%, rgba(0, 0, 0, 0.2) 100%);
}

.talent-slide.rarity-epic .talent-icon-large {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.3) 0%, rgba(139, 92, 246, 0.2) 100%);
  border-color: rgba(168, 85, 247, 0.4);
}

.talent-slide.rarity-epic .talent-icon-large i {
  color: #a855f7;
}

.talent-slide.rarity-epic .talent-name-large {
  color: #c084fc;
}

.talent-slide.rarity-rare {
  border-color: rgba(59, 130, 246, 0.2);
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.08) 0%, rgba(0, 0, 0, 0.2) 100%);
}

.talent-slide.rarity-rare .talent-icon-large {
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.3) 0%, rgba(96, 165, 250, 0.2) 100%);
  border-color: rgba(59, 130, 246, 0.4);
}

.talent-slide.rarity-rare .talent-icon-large i {
  color: #3b82f6;
}

.talent-slide.rarity-rare .talent-name-large {
  color: #60a5fa;
}


/* 进度指示器 */
.progress-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 60px;
  margin-bottom: 40px;
  position: relative;
  flex-shrink: 0;
}

.progress-dot {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  z-index: 1;
}

.dot-inner {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--bg-dark);
  border: 2px solid rgba(255, 255, 255, 0.2);
  transition: all 0.3s ease;
}

.progress-dot.completed .dot-inner {
  background: var(--gold-primary);
  border-color: var(--gold-primary);
  box-shadow: 0 0 15px var(--gold-glow);
}

.progress-dot.current .dot-inner {
  background: var(--gold-primary);
  border-color: var(--gold-light);
  box-shadow: 0 0 20px var(--gold-glow);
  animation: current-pulse 1.5s ease-in-out infinite;
}

@keyframes current-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.3); }
}

.dot-label {
  font-size: 13px;
  color: var(--text-dim);
  transition: color 0.3s ease;
  font-weight: 500;
}

.progress-dot.completed .dot-label,
.progress-dot.current .dot-label {
  color: var(--gold-light);
}

.progress-line {
  position: absolute;
  top: 10px;
  left: 80px;
  right: 80px;
  height: 2px;
  background: rgba(255, 255, 255, 0.1);
  z-index: 0;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--gold-primary), var(--gold-light));
  transition: width 0.5s ease;
  box-shadow: 0 0 10px var(--gold-glow);
}

/* 故事面板 */
.story-panel {
  width: 100%;
  max-width: 800px;
  margin-bottom: 30px;
}

/* 通用卡片样式 */
.story-card,
.loading-card,
.choice-card,
.summary-card {
  position: relative;
  background: var(--glass-bg);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  overflow: hidden;
  backdrop-filter: blur(10px);
}

.story-card {
  cursor: default;
}

.card-border {
  position: absolute;
  inset: 0;
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  transition: all 0.3s ease;
}

.story-card .card-border,
.loading-card .card-border {
  border-color: rgba(212, 168, 83, 0.3);
}

/* 装饰边框 */
.card-frame {
  position: absolute;
  inset: 8px;
  pointer-events: none;
  z-index: 1;
}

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

.corner-tl { top: 0; left: 0; }
.corner-tl::before { top: 0; left: 0; width: 16px; height: 1px; }
.corner-tl::after { top: 0; left: 0; width: 1px; height: 16px; }

.corner-tr { top: 0; right: 0; }
.corner-tr::before { top: 0; right: 0; width: 16px; height: 1px; }
.corner-tr::after { top: 0; right: 0; width: 1px; height: 16px; }

.corner-bl { bottom: 0; left: 0; }
.corner-bl::before { bottom: 0; left: 0; width: 16px; height: 1px; }
.corner-bl::after { bottom: 0; left: 0; width: 1px; height: 16px; }

.corner-br { bottom: 0; right: 0; }
.corner-br::before { bottom: 0; right: 0; width: 16px; height: 1px; }
.corner-br::after { bottom: 0; right: 0; width: 1px; height: 16px; }

.frame-line {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: 40%;
  height: 1px;
  background: linear-gradient(90deg, transparent 0%, var(--gold-primary) 50%, transparent 100%);
  opacity: 0.3;
  transition: all 0.4s ease;
}

.frame-line-top { top: 0; }
.frame-line-bottom { bottom: 0; }

/* 故事卡片内容 */
.story-card .card-content,
.loading-card .card-content {
  position: relative;
  z-index: 2;
  padding: 30px;
}

.story-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.story-age {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 68px;
  padding: 6px 16px;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.2) 0%, rgba(212, 168, 83, 0.1) 100%);
  border: 1px solid rgba(212, 168, 83, 0.4);
  border-radius: 20px;
  font-size: 14px;
  color: var(--gold-light);
  font-weight: 600;
  line-height: 1;
}

button.story-age {
  cursor: pointer;
  transition: all 0.2s ease;
}

button.story-age:hover {
  border-color: rgba(212, 168, 83, 0.7);
  box-shadow: 0 0 12px rgba(212, 168, 83, 0.2);
}

button.story-age:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px rgba(212, 168, 83, 0.35);
}

.story-age-editor {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 68px;
  padding: 6px 10px;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.2) 0%, rgba(212, 168, 83, 0.1) 100%);
  border: 1px solid rgba(212, 168, 83, 0.6);
  border-radius: 20px;
}

.story-age-input {
  width: 44px;
  border: none;
  outline: none;
  background: transparent;
  color: var(--gold-light);
  font-size: 14px;
  font-weight: 600;
  text-align: right;
  line-height: 1;
}

.story-age-input::-webkit-outer-spin-button,
.story-age-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.story-age-input[type='number'] {
  appearance: textfield;
}

.age-unit {
  font-size: 14px;
  color: var(--gold-light);
  font-weight: 600;
  line-height: 1;
}

.story-stage {
  font-size: 18px;
  color: var(--gold-primary);
  font-weight: 600;
  letter-spacing: 2px;
  flex: 1;
}

button.story-stage {
  background: transparent;
  border: none;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s ease;
}

button.story-stage:hover {
  color: var(--gold-light);
  text-shadow: 0 0 8px rgba(212, 168, 83, 0.25);
}

button.story-stage:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px rgba(212, 168, 83, 0.35);
  border-radius: 4px;
}

.story-stage-input {
  flex: 1;
  min-width: 80px;
  max-width: 220px;
  border: 1px solid rgba(212, 168, 83, 0.6);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.25);
  color: var(--gold-light);
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 2px;
  padding: 4px 10px;
  outline: none;
}

.story-stage-input:focus {
  border-color: var(--gold-primary);
  box-shadow: 0 0 0 2px rgba(212, 168, 83, 0.2);
}

/* 重新生成按钮 - 简洁图标样式 */
.regenerate-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  transition: all 0.3s ease;
  border-radius: 50%;
}

.regenerate-btn:hover {
  color: var(--gold-primary);
  transform: rotate(180deg);
}

.regenerate-btn i {
  font-size: 14px;
}

.story-text {
  font-size: 16px;
  line-height: 2;
  color: var(--text-secondary);
}

/* 重新生成面板 - 精美卷轴样式 */
.regenerate-panel {
  position: relative;
  margin-top: 24px;
  padding: 28px 24px;
  background: linear-gradient(180deg,
    rgba(45, 35, 25, 0.95) 0%,
    rgba(35, 28, 20, 0.98) 50%,
    rgba(45, 35, 25, 0.95) 100%
  );
  border: 2px solid transparent;
  border-image: linear-gradient(180deg,
    rgba(212, 168, 83, 0.6) 0%,
    rgba(180, 140, 60, 0.4) 50%,
    rgba(212, 168, 83, 0.6) 100%
  ) 1;
  animation: panelReveal 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes panelReveal {
  from {
    opacity: 0;
    transform: scaleY(0.9);
    transform-origin: top;
  }
  to {
    opacity: 1;
    transform: scaleY(1);
  }
}

/* 面板装饰边框 */
.regenerate-panel .panel-frame {
  position: absolute;
  inset: 6px;
  pointer-events: none;
}

.regenerate-panel .frame-corner {
  position: absolute;
  width: 20px;
  height: 20px;
}

.regenerate-panel .frame-corner::before,
.regenerate-panel .frame-corner::after {
  content: '';
  position: absolute;
  background: var(--gold-primary);
}

.regenerate-panel .corner-tl { top: 0; left: 0; }
.regenerate-panel .corner-tl::before { top: 0; left: 0; width: 20px; height: 2px; }
.regenerate-panel .corner-tl::after { top: 0; left: 0; width: 2px; height: 20px; }

.regenerate-panel .corner-tr { top: 0; right: 0; }
.regenerate-panel .corner-tr::before { top: 0; right: 0; width: 20px; height: 2px; }
.regenerate-panel .corner-tr::after { top: 0; right: 0; width: 2px; height: 20px; }

.regenerate-panel .corner-bl { bottom: 0; left: 0; }
.regenerate-panel .corner-bl::before { bottom: 0; left: 0; width: 20px; height: 2px; }
.regenerate-panel .corner-bl::after { bottom: 0; left: 0; width: 2px; height: 20px; }

.regenerate-panel .corner-br { bottom: 0; right: 0; }
.regenerate-panel .corner-br::before { bottom: 0; right: 0; width: 20px; height: 2px; }
.regenerate-panel .corner-br::after { bottom: 0; right: 0; width: 2px; height: 20px; }

/* 顶部装饰 */
.panel-top-decor {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-bottom: 16px;
}

.panel-top-decor .decor-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--gold-primary), transparent);
  max-width: 100px;
}

.panel-top-decor .decor-icon {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle, rgba(212, 168, 83, 0.2) 0%, transparent 70%);
  border-radius: 50%;
}

.panel-top-decor .decor-icon i {
  font-size: 16px;
  color: var(--gold-primary);
  animation: featherFloat 3s ease-in-out infinite;
}

@keyframes featherFloat {
  0%, 100% { transform: translateY(0) rotate(-5deg); }
  50% { transform: translateY(-3px) rotate(5deg); }
}

/* 面板标题 */
.panel-title {
  text-align: center;
  margin-bottom: 20px;
}

.panel-title .title-text {
  display: block;
  font-size: 18px;
  color: var(--gold-light);
  font-weight: 600;
  letter-spacing: 4px;
  margin-bottom: 4px;
}

.panel-title .title-sub {
  display: block;
  font-size: 10px;
  color: var(--text-dim);
  letter-spacing: 3px;
}

/* 面板主体 */
.panel-body {
  margin-bottom: 20px;
}

/* 输入框包装器 */
.input-wrapper {
  position: relative;
  padding: 4px;
}

.input-decor {
  position: absolute;
  width: 8px;
  height: 8px;
  border: 1px solid var(--gold-primary);
  opacity: 0.6;
}

.input-decor.top-left { top: 0; left: 0; border-right: none; border-bottom: none; }
.input-decor.top-right { top: 0; right: 0; border-left: none; border-bottom: none; }
.input-decor.bottom-left { bottom: 0; left: 0; border-right: none; border-top: none; }
.input-decor.bottom-right { bottom: 0; right: 0; border-left: none; border-top: none; }

.regenerate-input {
  width: 100%;
  padding: 16px 18px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(212, 168, 83, 0.25);
  border-radius: 0;
  font-size: 14px;
  color: var(--text-primary);
  font-family: inherit;
  resize: none;
  min-height: 90px;
  transition: all 0.3s ease;
  line-height: 1.8;
}

.regenerate-input::placeholder {
  color: rgba(212, 168, 83, 0.5);
  font-size: 13px;
  font-style: italic;
}

.regenerate-input:focus {
  outline: none;
  border-color: var(--gold-primary);
  background: rgba(0, 0, 0, 0.4);
  box-shadow:
    inset 0 0 20px rgba(212, 168, 83, 0.05),
    0 0 0 1px rgba(212, 168, 83, 0.3);
}

/* 提示文字 */
.hint-text {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  padding: 0 4px;
}

.hint-text i {
  font-size: 12px;
  color: var(--gold-primary);
  opacity: 0.7;
}

.hint-text span {
  font-size: 11px;
  color: var(--text-dim);
  font-style: italic;
}

/* 面板底部按钮 */
.panel-footer {
  display: flex;
  justify-content: center;
  gap: 20px;
}

.panel-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 28px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  font-family: inherit;
  letter-spacing: 1px;
  overflow: hidden;
}

.panel-btn.cancel-btn {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: var(--text-secondary);
}

.panel-btn.cancel-btn:hover {
  border-color: rgba(255, 255, 255, 0.3);
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.03);
}

.panel-btn.confirm-btn {
  background: linear-gradient(180deg,
    rgba(212, 168, 83, 0.25) 0%,
    rgba(180, 140, 60, 0.15) 100%
  );
  border: 1px solid var(--gold-primary);
  color: var(--gold-light);
}

.panel-btn.confirm-btn .btn-glow {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg,
    rgba(212, 168, 83, 0.3) 0%,
    transparent 50%
  );
  opacity: 0;
  transition: opacity 0.3s ease;
}

.panel-btn.confirm-btn:hover:not(:disabled) .btn-glow {
  opacity: 1;
}

.panel-btn.confirm-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow:
    0 4px 20px rgba(212, 168, 83, 0.3),
    0 0 40px rgba(212, 168, 83, 0.1);
}

.panel-btn.confirm-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.panel-btn i {
  font-size: 13px;
  position: relative;
  z-index: 1;
}

.panel-btn span {
  position: relative;
  z-index: 1;
}

/* 底部装饰 */
.panel-bottom-decor {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  width: 60%;
}

.panel-bottom-decor .decor-line {
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(212, 168, 83, 0.4), transparent);
}

/* 加载卡片 */
.loading-card {
  cursor: default;
}

.loading-content {
  position: relative;
  z-index: 2;
  padding: 60px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.loading-spinner {
  position: relative;
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.spinner-ring {
  position: absolute;
  inset: 0;
  border: 2px solid rgba(212, 168, 83, 0.2);
  border-top-color: var(--gold-primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading-spinner i {
  color: var(--gold-primary);
  font-size: 20px;
  animation: hourglass 2s ease-in-out infinite;
}

@keyframes hourglass {
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(180deg); }
}

.loading-text {
  margin-top: 24px;
  font-size: 15px;
  color: var(--text-secondary);
  letter-spacing: 3px;
}

/* 选项卡片容器 */
.choices-container {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  width: 100%;
  max-width: 900px;
  margin-bottom: 30px;
}

.choice-card {
  height: 160px;
}

.choice-card:hover {
  transform: translateY(-8px);
  background: rgba(255, 255, 255, 0.08);
}

.choice-card:hover .card-border {
  border-color: rgba(212, 168, 83, 0.4);
}

.choice-card.selected {
  transform: translateY(-8px) scale(1.02);
  background: linear-gradient(180deg, rgba(212, 168, 83, 0.15) 0%, rgba(212, 168, 83, 0.05) 100%);
  box-shadow: 0 15px 40px rgba(0,0,0,0.3);
}

.choice-card.selected .card-border {
  border-color: var(--gold-primary);
  box-shadow: inset 0 0 20px rgba(212, 168, 83, 0.1);
}

.choice-card.selected .frame-corner {
  opacity: 1;
}

.choice-card.selected .frame-corner::before,
.choice-card.selected .frame-corner::after {
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.6);
}

.choice-card .card-content {
  position: relative;
  z-index: 2;
  height: 100%;
  padding: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.choice-icon {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  color: var(--text-dim);
  margin-bottom: 16px;
  transition: all 0.3s ease;
}

.choice-card:hover .choice-icon,
.choice-card.selected .choice-icon {
  color: var(--gold-primary);
  transform: scale(1.1);
  text-shadow: 0 0 15px var(--gold-glow);
}

.choice-text {
  font-size: 15px;
  color: var(--text-secondary);
  line-height: 1.6;
  margin-bottom: 12px;
  transition: color 0.3s ease;
}

.choice-card.selected .choice-text {
  color: var(--text-primary);
}

.choice-hint {
  font-size: 11px;
  color: var(--text-dim);
  letter-spacing: 2px;
  opacity: 0;
  transform: translateY(5px);
  transition: all 0.3s ease;
}

.choice-card:hover .choice-hint,
.choice-card.selected .choice-hint {
  opacity: 1;
  transform: translateY(0);
}

/* 总结面板 */
.summary-panel {
  width: 100%;
  max-width: 900px;
  margin-bottom: 30px;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.summary-card {
  cursor: default;
  flex: 1;
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 250px);
  overflow: hidden;
}

.summary-card .card-content {
  position: relative;
  z-index: 2;
  padding: 30px;
  overflow-y: auto;
  flex: 1;
}

/* 隐藏滚动条但保留滚动功能 */
.summary-card .card-content::-webkit-scrollbar {
  width: 0;
  display: none;
}

.summary-card .card-content {
  -ms-overflow-style: none;  /* IE and Edge */
  scrollbar-width: none;  /* Firefox */
}

.summary-header {
  text-align: center;
  margin-bottom: 16px;
  flex-shrink: 0;
}

.summary-header i {
  font-size: 28px;
  color: var(--gold-primary);
  margin-bottom: 12px;
  display: block;
}

.summary-header h3 {
  font-size: 24px;
  color: var(--text-primary);
  margin: 0;
  font-weight: 300;
  letter-spacing: 4px;
}

.title-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.regenerate-summary-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  transition: all 0.3s ease;
  opacity: 0.5;
  font-size: 12px;
}

.regenerate-summary-btn:hover:not(:disabled) {
  background: transparent;
  color: var(--gold-primary);
  transform: rotate(180deg);
  opacity: 1;
}

.summary-decoration {
  width: 60px;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--gold-primary), transparent);
  margin: 16px auto;
  flex-shrink: 0;
}

.summary-text {
  font-size: 14px;
  line-height: 1.8;
  color: var(--text-secondary);
  padding: 16px 20px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 10px;
  border: 1px solid rgba(212, 168, 83, 0.15);
  margin-bottom: 20px;
  white-space: pre-wrap;
  flex-shrink: 0;
}

/* 人生历程回顾 */
.life-review {
  margin-bottom: 20px;
  padding: 16px 20px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 10px;
  border: 1px solid rgba(212, 168, 83, 0.15);
  flex-shrink: 0;
}

.review-title {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 12px;
}

.review-title i {
  color: var(--gold-primary);
  font-size: 14px;
}

.review-title span {
  font-size: 14px;
  font-weight: 600;
  color: var(--gold-light);
  letter-spacing: 2px;
}

.review-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.review-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 6px;
  border-left: 3px solid var(--gold-primary);
}

.review-age {
  font-size: 12px;
  color: var(--gold-light);
  font-weight: 600;
  min-width: 35px;
}

.review-choice {
  font-size: 13px;
  color: var(--text-secondary);
}

/* 最终属性 - 雷达图布局 */
.final-attributes {
  padding: 20px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 10px;
  border: 1px solid rgba(212, 168, 83, 0.15);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 24px;
}

.radar-wrapper {
  flex-shrink: 0;
}

/* 属性变化列表 */
.attr-changes-list {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.attr-change-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  transition: all 0.3s ease;
}

.attr-change-item.has-change {
  border-color: rgba(212, 168, 83, 0.2);
}

.attr-change-item i {
  font-size: 14px;
  width: 20px;
  text-align: center;
}

.attr-change-item .attr-name {
  flex: 1;
  font-size: 13px;
  color: var(--text-secondary);
}

.attr-change-item .attr-total-value {
  font-size: 16px;
  font-weight: 700;
  color: var(--gold-light);
  min-width: 30px;
  text-align: center;
}

.attr-change-item .attr-change-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 4px;
  margin-left: 4px;
}

.attr-change-item .attr-change-badge.positive {
  color: var(--positive);
  background: rgba(74, 222, 128, 0.15);
}

.attr-change-item .attr-change-badge.negative {
  color: var(--negative);
  background: rgba(248, 113, 113, 0.15);
}

/* 底部操作栏 */
.action-bar {
  margin-top: 20px;
  display: flex;
  gap: 40px;
  align-items: center;
  flex-shrink: 0;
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

.next-btn:hover::after {
  transform: scaleX(1);
  transform-origin: left;
}

.next-btn:hover {
  text-shadow: 0 0 10px var(--gold-glow);
  transform: translateX(4px);
}

.start-life-btn {
  padding: 14px 40px;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.2) 0%, rgba(212, 168, 83, 0.1) 100%);
  border: 1px solid var(--gold-primary);
  border-radius: 8px;
}

.start-life-btn:hover {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.3) 0%, rgba(212, 168, 83, 0.15) 100%);
  box-shadow: 0 0 20px rgba(212, 168, 83, 0.3);
}

/* 响应式适配 */
@media (max-width: 900px) {
  .header-with-tabs {
    flex-wrap: wrap;
    gap: 12px;
  }
  
  .header-center {
    order: -1;
    width: 100%;
  }
  
  .header-tab {
    flex: 1;
    max-width: 160px;
  }
  
  .tab-badge {
    padding: 8px 12px;
    justify-content: center;
  }
  
  .badge-text {
    font-size: 12px;
  }
  
  .tab-dropdown {
    width: 260px;
  }
  
  .left-header-tab .tab-dropdown {
    left: 50%;
    transform: translateX(-50%) translateY(-10px);
  }
  
  .right-header-tab .tab-dropdown {
    right: 50%;
    transform: translateX(50%) translateY(-10px);
  }
  
  .header-tab.expanded .tab-dropdown {
    transform: translateX(-50%) translateY(0);
  }
  
  .right-header-tab.expanded .tab-dropdown {
    transform: translateX(50%) translateY(0);
  }
}

@media (max-width: 768px) {
  .header-with-tabs {
    gap: 10px;
  }
  
  .header-tab {
    max-width: 140px;
  }
  
  .tab-badge {
    padding: 6px 10px;
    gap: 6px;
  }
  
  .tab-badge > i:first-child,
  .tab-badge > i:last-child {
    font-size: 12px;
  }
  
  .badge-text {
    font-size: 11px;
  }
  
  .expand-icon {
    font-size: 8px !important;
  }
  
  .tab-dropdown {
    width: 240px;
  }
  
  .dropdown-header {
    padding: 12px 14px;
  }
  
  .dropdown-title {
    font-size: 14px;
  }
  
  .dropdown-body {
    padding: 14px;
  }
  
  .talent-icon-large {
    width: 48px;
    height: 48px;
  }
  
  .talent-icon-large i {
    font-size: 20px;
  }
  
  .talent-name-large {
    font-size: 14px;
  }
  
  .talent-desc-full {
    font-size: 11px;
  }
}

@media (max-width: 480px) {
  .header-with-tabs {
    padding: 0 10px;
  }
  
  .header-tab {
    max-width: 120px;
  }
  
  .tab-badge {
    padding: 5px 8px;
    gap: 4px;
    border-radius: 20px;
  }
  
  .badge-text {
    font-size: 10px;
    letter-spacing: 0;
  }
  
  .tab-dropdown {
    width: 220px;
    left: 50% !important;
    right: auto !important;
    transform: translateX(-50%) translateY(-10px) !important;
  }
  
  .header-tab.expanded .tab-dropdown {
    transform: translateX(-50%) translateY(0) !important;
  }
}

@media (max-width: 768px) {
  .choices-container {
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
  
  .choice-card {
    height: 140px;
  }
  
  .progress-indicator {
    gap: 30px;
  }
  
  .final-attributes {
    flex-direction: column;
    gap: 20px;
  }
  
  .attr-changes-list {
    width: 100%;
  }
  
  .regenerate-btn {
    width: 28px;
    height: 28px;
  }
  
  .regenerate-btn i {
    font-size: 12px;
  }
  
  .regenerate-panel {
    padding: 20px 16px;
  }
  
  .panel-title .title-text {
    font-size: 16px;
    letter-spacing: 2px;
  }
  
  .panel-footer {
    flex-direction: column;
    gap: 12px;
  }
  
  .panel-btn {
    width: 100%;
  }
}

@media (max-width: 768px) {
  .main-content {
    padding: 20px 16px;
  }

  .page-title {
    font-size: 24px;
  }
  
  .progress-indicator {
    gap: 20px;
    margin-bottom: 24px;
  }
  
  .dot-label {
    display: none;
  }
  
  .choices-container {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .choice-card {
    height: auto;
    min-height: 100px;
  }
  
  .choice-card .card-content {
    padding: 20px;
  }
  
  .choice-icon {
    width: 36px;
    height: 36px;
    font-size: 18px;
    margin-bottom: 12px;
  }
  
  .story-card .card-content {
    padding: 20px;
  }
  
  .summary-card .card-content {
    padding: 20px 16px;
  }
  
  .summary-card {
    max-height: calc(100vh - 200px);
  }
  
  .final-attributes {
    flex-direction: column;
    padding: 16px;
  }
  
  .attr-changes-list {
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  
  .attr-change-item {
    flex-direction: column;
    gap: 6px;
    padding: 10px 8px;
    text-align: center;
  }
  
  .attr-change-item .attr-name {
    font-size: 11px;
  }
}

/* 存档命名弹窗样式 */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(5px);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: fadeIn 0.3s ease;
}

.save-name-modal {
  width: 90%;
  max-width: 450px;
  background: linear-gradient(135deg, rgba(20, 20, 35, 0.98) 0%, rgba(30, 30, 50, 0.95) 100%);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 12px;
  padding: 30px;
  position: relative;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
  animation: slideUp 0.3s ease;
}

.save-name-modal .modal-frame {
  position: absolute;
  inset: 6px;
  pointer-events: none;
}

.save-name-modal .frame-corner {
  position: absolute;
  width: 16px;
  height: 16px;
  border-color: var(--gold-primary);
}

.save-name-modal .modal-title {
  font-size: 20px;
  color: var(--gold-light);
  text-align: center;
  margin: 0 0 20px;
  font-weight: 600;
  letter-spacing: 2px;
  text-shadow: 0 2px 4px rgba(0,0,0,0.5);
}

.save-name-modal .modal-desc {
  color: var(--text-secondary);
  font-size: 14px;
  text-align: center;
  margin-bottom: 20px;
}

.input-container {
  position: relative;
  margin-bottom: 10px;
}

.save-name-input {
  width: 100%;
  padding: 12px 16px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 4px;
  color: var(--text-primary);
  font-size: 16px;
  outline: none;
  transition: all 0.3s ease;
  font-family: inherit;
}

.save-name-input:focus {
  border-color: var(--gold-primary);
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.2);
  background: rgba(0, 0, 0, 0.5);
}

.input-counter {
  position: absolute;
  right: 10px;
  bottom: 50%;
  transform: translateY(50%);
  font-size: 12px;
  color: var(--text-dim);
  pointer-events: none;
}

.error-msg {
  color: var(--negative);
  font-size: 12px;
  margin: 5px 0 0;
  display: flex;
  align-items: center;
  gap: 6px;
  animation: shake 0.4s ease;
}

.modal-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 30px;
}

.modal-btn {
  padding: 10px 24px;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-family: inherit;
}

.modal-btn.cancel {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: var(--text-secondary);
}

.modal-btn.cancel:hover {
  background: rgba(255, 255, 255, 0.05);
  border-color: rgba(255, 255, 255, 0.4);
  color: var(--text-primary);
}

.modal-btn.confirm {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.8) 0%, rgba(180, 140, 60, 0.8) 100%);
  border: 1px solid var(--gold-primary);
  color: #fff;
  font-weight: 600;
}

.modal-btn.confirm:hover {
  background: linear-gradient(135deg, var(--gold-primary) 0%, #b48c3c 100%);
  box-shadow: 0 0 15px rgba(212, 168, 83, 0.4);
  transform: translateY(-1px);
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  75% { transform: translateX(5px); }
}

@media (max-width: 480px) {
  .main-content {
    padding: 16px 12px;
  }
  
  .header-section {
    margin-bottom: 16px;
  }
  
  .page-title {
    font-size: 20px;
  }
  
  .progress-indicator {
    gap: 12px;
  }
  
  .dot-inner {
    width: 14px;
    height: 14px;
  }
  
  .story-text {
    font-size: 13px;
  }
  
  .story-header {
    flex-wrap: wrap;
    gap: 10px;
  }
  
  .regenerate-btn {
    width: 28px;
    height: 28px;
    order: 3;
  }
  
  .regenerate-panel {
    padding: 18px 14px;
    margin-top: 16px;
  }
  
  .panel-top-decor {
    margin-bottom: 12px;
  }
  
  .panel-title {
    margin-bottom: 16px;
  }
  
  .panel-title .title-text {
    font-size: 15px;
  }
  
  .regenerate-input {
    font-size: 13px;
    padding: 14px;
    min-height: 80px;
  }
  
  .hint-text {
    display: none;
  }
  
  .choice-text {
    font-size: 13px;
  }
  
  .summary-card {
    max-height: calc(100vh - 160px);
  }
  
  .summary-card .card-content {
    padding: 16px 12px;
  }
  
  .summary-header h3 {
    font-size: 18px;
    letter-spacing: 2px;
  }
  
  .summary-header i {
    font-size: 22px;
  }
  
  .summary-text {
    font-size: 13px;
    padding: 12px;
  }
  
  .life-review {
    padding: 12px;
  }
  
  .final-attributes {
    padding: 12px;
  }
  
  .radar-wrapper {
    transform: scale(0.85);
    margin: -10px;
  }
  
  .attr-changes-list {
    grid-template-columns: repeat(2, 1fr);
    gap: 6px;
  }
  
  .attr-change-item {
    padding: 8px 6px;
  }
  
  .attr-change-item i {
    font-size: 12px;
  }
  
  .attr-change-item .attr-name {
    font-size: 10px;
  }
  
  .attr-change-item .attr-total-value {
    font-size: 14px;
  }
  
  .attr-change-item .attr-change-badge {
    font-size: 10px;
    padding: 1px 4px;
  }
}
</style>