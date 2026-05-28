<template>
  <div class="generated-life-screen">
    <div class="background-layer">
      <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
      <div class="bg-gradient"></div>
      <div class="bg-overlay"></div>
      <div class="floating-lights">
        <span
          v-for="i in 16"
          :key="i"
          class="light-dot"
          :style="getLightStyle(i)"
        ></span>
      </div>
    </div>

    <div class="main-content">
      <div class="header-section">
        <div class="header-sign">人生长卷</div>
        <h2 class="page-title">生成经历</h2>
        <div class="title-decoration"></div>
        <p class="page-subtitle">THE EARLY CHAPTERS OF YOUR LIFE SHALL BE WRITTEN HERE</p>
      </div>

      <div class="overview-ribbon">
        <div class="overview-item">
          <span class="overview-label">姓名</span>
          <span class="overview-value">{{ characterName }}</span>
        </div>
        <div class="overview-item">
          <span class="overview-label">种族</span>
          <span class="overview-value">{{ raceName }}</span>
        </div>
        <div class="overview-item">
          <span class="overview-label">时代</span>
          <span class="overview-value">{{ eraName }}</span>
        </div>
        <div class="overview-item">
          <span class="overview-label">出生地</span>
          <span class="overview-value">{{ birthplaceName }}</span>
        </div>
        <div class="overview-item wide">
          <span class="overview-label">天赋</span>
          <span class="overview-value">{{ talentNames }}</span>
        </div>
      </div>

      <div class="workspace">
        <section class="timeline-panel">
          <div class="panel-header">
            <div>
              <div class="panel-kicker">成长节点</div>
              <h3 class="panel-title">从幼年到成年的人生经历</h3>
            </div>

            <button
              type="button"
              class="refresh-btn"
              @click="generateExperience(true)"
              @mouseenter="soundManager.playHover()"
              :disabled="isGenerating"
            >
              <i class="fas" :class="isGenerating ? 'fa-spinner fa-spin' : 'fa-sparkles'"></i>
              <span>{{ isGenerating ? '编织中...' : '重新生成' }}</span>
            </button>
          </div>

          <div v-if="generationNotice" class="generation-notice">
            <i class="fas fa-feather-alt"></i>
            <span>{{ generationNotice }}</span>
          </div>

          <div v-if="errorMessage" class="error-banner">
            <i class="fas fa-exclamation-triangle"></i>
            <span>{{ errorMessage }}</span>
          </div>

          <div v-if="isGenerating" class="loading-panel">
            <div class="loading-orbit">
              <div class="orbit-ring"></div>
              <div class="orbit-core">
                <i class="fas fa-scroll"></i>
              </div>
            </div>
            <div class="loading-title">正在根据你的出身编织成长轨迹</div>
            <div class="loading-subtitle">种族、时代、天赋与出生地正在汇聚成一段完整的人生序章</div>
          </div>

          <div v-else class="timeline-list">
            <article
              v-for="(story, index) in stories"
              :key="story.key || index"
              class="timeline-card"
            >
              <div class="timeline-rail">
                <div class="rail-node"></div>
                <div v-if="index !== stories.length - 1" class="rail-line"></div>
              </div>

              <div class="timeline-body">
                <div class="timeline-meta">
                  <input
                    v-model="story.age"
                    type="text"
                    class="meta-age"
                    maxlength="8"
                  />
                  <input
                    v-model="story.stage"
                    type="text"
                    class="meta-stage"
                    maxlength="16"
                  />
                  <button
                    type="button"
                    class="stage-reroll-btn"
                    :disabled="isGenerating || isStageRegenerating(story, index)"
                    :title="isStageRegenerating(story, index) ? '正在重写该阶段' : '单独重写该阶段经历'"
                    @click="regenerateSingleStage(index)"
                    @mouseenter="!isGenerating && !isStageRegenerating(story, index) && soundManager.playHover()"
                  >
                    <i class="fas" :class="isStageRegenerating(story, index) ? 'fa-spinner fa-spin' : 'fa-rotate-right'"></i>
                  </button>
                </div>

                <div class="timeline-editor-frame">
                  <textarea
                    v-model="story.narrative"
                    class="timeline-editor"
                    rows="5"
                    placeholder="这里会出现该阶段的人生经历，你可以直接修改润色。"
                  ></textarea>
                </div>

                <div class="effects-row">
                  <span class="effects-label">属性倾向</span>
                  <div class="effects-badges">
                    <span
                      v-if="story.effects.length === 0"
                      class="effect-badge neutral"
                    >
                      无明显变化
                    </span>
                    <span
                      v-for="(effect, effectIndex) in story.effects"
                      :key="`${story.key}-${effectIndex}`"
                      class="effect-badge"
                      :class="effect.value >= 0 ? 'positive' : 'negative'"
                    >
                      {{ getAttributeDisplayLabel(effect.attr) }} {{ effect.value > 0 ? '+' : '' }}{{ effect.value }}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </section>

        <aside class="summary-panel">
          <div class="summary-card">
            <div class="card-header">
              <div>
                <div class="panel-kicker">序章概述</div>
                <h3 class="panel-title small">人生序章</h3>
              </div>
            </div>

            <div class="summary-editor-frame">
              <textarea
                v-model="summaryText"
                class="summary-editor"
                rows="8"
                placeholder="生成后的总结会显示在这里，也可以自行修改。"
              ></textarea>
            </div>
          </div>

          <div class="summary-card">
            <div class="card-header">
              <div>
                <div class="panel-kicker">最终成长</div>
                <h3 class="panel-title small">{{ attributeOverviewTitle }}</h3>
              </div>
            </div>

            <div class="radar-wrap">
              <AttributeRadar :modelValue="finalAttributeValues" :size="190" :maxValue="100" :dlc-variable-design="dlcVariableDesign" />
            </div>

            <div class="attribute-list">
              <div
                v-for="(attr, key) in displayAttributes"
                :key="key"
                class="attribute-item"
                :class="{ changed: attr.totalChange !== 0 }"
              >
                <div class="attribute-main">
                  <i :class="attr.icon" :style="{ color: attr.color }"></i>
                  <span class="attribute-name">{{ attr.name }}</span>
                </div>
                <div class="attribute-values">
                  <span class="attribute-final">{{ attr.value }}</span>
                  <span
                    v-if="attr.totalChange !== 0"
                    class="attribute-delta"
                    :class="{ positive: attr.totalChange > 0, negative: attr.totalChange < 0 }"
                  >
                    {{ attr.totalChange > 0 ? '+' : '' }}{{ attr.totalChange }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div class="summary-card note-card">
            <div class="card-header">
              <div>
                <div class="panel-kicker">编辑说明</div>
                <h3 class="panel-title small">可手动修改</h3>
              </div>
            </div>
            <ul class="note-list">
              <li>你可以直接修改每个阶段的年龄、标题与经历文本。</li>
              <li>属性倾向会保留当前生成结果，用于计算开局最终属性。</li>
              <li>不满意时可重新生成整段经历，也可以对单独阶段进行重 roll，再手动微调成你想要的样子。</li>
            </ul>
          </div>
        </aside>
      </div>

      <div class="action-bar">
        <button
          type="button"
          class="action-btn back-btn"
          @click="handleBack"
          @mouseenter="soundManager.playHover()"
        >
          <i class="fas fa-arrow-left"></i>
          <span>返回方式选择</span>
        </button>

        <button
          type="button"
          class="action-btn regenerate-btn"
          @click="generateExperience(true)"
          @mouseenter="soundManager.playHover()"
          :disabled="isGenerating"
        >
          <i class="fas" :class="isGenerating ? 'fa-spinner fa-spin' : 'fa-arrows-rotate'"></i>
          <span>{{ isGenerating ? '生成中' : '重写经历' }}</span>
        </button>

        <button
          type="button"
          class="action-btn start-btn"
          @click="startLife"
          @mouseenter="soundManager.playHover()"
          :disabled="isGenerating || !stories.length"
        >
          <span>确认并开始人生</span>
          <i class="fas fa-play"></i>
        </button>
      </div>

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
            <p class="modal-desc">请输入存档名称，以便保存这卷已经生成的人生序章。</p>

            <div class="input-container">
              <input
                v-model="saveName"
                type="text"
                class="save-name-input"
                placeholder="输入存档名称..."
                maxlength="20"
                @keyup.enter="confirmStartLife"
              />
              <div class="input-counter">{{ saveName.length }}/20</div>
            </div>

            <p class="error-msg" v-if="saveNameError">
              <i class="fas fa-exclamation-circle"></i>
              {{ saveNameError }}
            </p>
          </div>

          <div class="modal-actions">
            <button class="modal-btn cancel" @click="showSaveNameModal = false">取消</button>
            <button class="modal-btn confirm" @click="confirmStartLife">开始冒险</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useAppStore } from '../stores/appStore'
import { useApi } from '../composables/useApi'
import { soundManager } from '../utils/sound'
import startBg from '../assets/start_bg.jpg'
import {
  DLC_UI_LABEL_PATHS,
  getDlcUiLabel,
  getDlcVariableDisplayName,
  getPlayerAttributeDisplayName,
  PLAYER_ATTRIBUTE_KEYS,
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
  initialData: {
    type: Object,
    default: null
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
const attributeOverviewTitle = computed(() => getDlcUiLabel(
  dlcVariableDesign.value,
  DLC_UI_LABEL_PATHS.ATTRIBUTE_OVERVIEW,
  '属性总览'
))

const isGenerating = ref(false)
const regeneratingStageKey = ref('')
const summaryText = ref('')
const stories = ref([])
const errorMessage = ref('')
const generationNotice = ref('')

const showSaveNameModal = ref(false)
const saveName = ref('')
const saveNameError = ref('')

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

const characterName = computed(() => props.characterData?.name || '无名者')
const raceName = computed(() => props.characterData?.race?.name || props.characterData?.race || '未知种族')
const eraName = computed(() => props.characterData?.era?.name || '未知时代')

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

const talentList = computed(() => {
  return Array.isArray(props.characterData?.talents) ? props.characterData.talents : []
})

const talentNames = computed(() => {
  if (!talentList.value.length) return '暂无特殊天赋'
  return talentList.value.map(item => item?.name || '未知天赋').join('、')
})

const significantOtherList = computed(() => {
  if (!props.characterData?.significantOther) return []

  const rawList = Array.isArray(props.characterData.significantOther.list)
    ? props.characterData.significantOther.list
    : (typeof props.characterData.significantOther === 'object' ? [props.characterData.significantOther] : [])

  return rawList
    .map(item => ({
      name: String(item?.name || '').trim(),
      gender: String(item?.gender || '').trim(),
      age: String(item?.age ?? '').trim(),
      relationship: String(item?.relationship || '').trim(),
      race: String(item?.race || '').trim(),
      job: String(item?.job || '').trim(),
      level: String(item?.level || '').trim(),
      adventureRank: String(item?.adventureRank || '').trim(),
      personality: String(item?.personality || '').trim(),
      appearance: String(item?.appearance || '').trim(),
      clothing: String(item?.clothing || '').trim(),
      currentAction: String(item?.currentAction || '').trim(),
      shortTermGoal: String(item?.shortTermGoal || '').trim(),
      longTermGoal: String(item?.longTermGoal || '').trim(),
      thoughts: String(item?.thoughts || '').trim(),
      sexualExperience: String(item?.sexualExperience || '').trim(),
      background: String(item?.background || '').trim()
    }))
    .filter(item => item.name)
})

const primarySignificantOther = computed(() => significantOtherList.value[0] || null)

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

const promptFieldLabels = computed(() => ({
  playerName: getPromptPlayerFieldLabel('姓名', '姓名'),
  playerGender: getPromptPlayerFieldLabel('性别', '性别'),
  playerAge: getPromptPlayerFieldLabel('年龄', '年龄'),
  playerRace: getPromptPlayerFieldLabel('种族', '种族'),
  playerBackground: getPromptPlayerFieldLabel('背景', '背景'),
  npcName: getPromptNpcFieldLabel('姓名', '姓名'),
  npcGender: getPromptNpcFieldLabel('性别', '性别'),
  npcAge: getPromptNpcFieldLabel('年龄', '年龄'),
  npcRace: getPromptNpcFieldLabel('种族', '种族'),
  npcJob: getPromptNpcFieldLabel('职业', '职业'),
  npcLevel: getPromptNpcFieldLabel('等级', '等级'),
  npcRank: getPromptNpcFieldLabel('冒险等级', '冒险等级'),
  npcPersonality: getPromptNpcFieldLabel('性格', '性格'),
  npcAppearance: getPromptNpcFieldLabel('外貌', '外貌'),
  npcClothing: getPromptNpcFieldLabel('穿着', '穿着'),
  npcCurrentAction: getPromptNpcFieldLabel('当前行动', '当前行动'),
  npcShortTermGoal: getPromptNpcFieldLabel('短期目标', '短期目标'),
  npcLongTermGoal: getPromptNpcFieldLabel('长期目标', '长期目标'),
  npcThoughts: getPromptNpcFieldLabel('内心想法', '内心想法'),
  npcSexualExperience: getPromptNpcFieldLabel('性经验', '性经验'),
  npcBackground: getPromptNpcFieldLabel('背景', '设定')
}))

function formatSignificantOtherAge(age = '') {
  const text = String(age ?? '').trim()
  if (!text) return '未知'
  return /岁$/.test(text) ? text : `${text}岁`
}

function formatSignificantOtherPromptBlock() {
  if (!significantOtherList.value.length) return ''

  return `【重要之人】\n${significantOtherList.value.map(so => [
    `- ${promptFieldLabels.value.npcName}：${so.name}`,
    `  ${promptFieldLabels.value.npcGender}：${so.gender === 'male' ? '男' : so.gender === 'female' ? '女' : so.gender ? '其他' : '未知'}`,
    `  ${promptFieldLabels.value.npcAge}：${formatSignificantOtherAge(so.age)}`,
    `  关系：${so.relationship || '重要之人'}`,
    so.race ? `  ${promptFieldLabels.value.npcRace}：${so.race}` : '',
    so.job ? `  ${promptFieldLabels.value.npcJob}：${so.job}` : '',
    so.level ? `  ${promptFieldLabels.value.npcLevel}：${so.level}` : '',
    so.adventureRank ? `  ${promptFieldLabels.value.npcRank}：${so.adventureRank}` : '',
    so.personality ? `  ${promptFieldLabels.value.npcPersonality}：${so.personality}` : '',
    so.appearance ? `  ${promptFieldLabels.value.npcAppearance}：${so.appearance}` : '',
    so.clothing ? `  ${promptFieldLabels.value.npcClothing}：${so.clothing}` : '',
    so.currentAction ? `  ${promptFieldLabels.value.npcCurrentAction}：${so.currentAction}` : '',
    so.shortTermGoal ? `  ${promptFieldLabels.value.npcShortTermGoal}：${so.shortTermGoal}` : '',
    so.longTermGoal ? `  ${promptFieldLabels.value.npcLongTermGoal}：${so.longTermGoal}` : '',
    so.thoughts ? `  ${promptFieldLabels.value.npcThoughts}：${so.thoughts}` : '',
    so.sexualExperience ? `  ${promptFieldLabels.value.npcSexualExperience}：${so.sexualExperience}` : '',
    `  ${promptFieldLabels.value.npcBackground}：${so.background || '暂无设定'}`
  ].filter(Boolean).join('\n')).join('\n')}`
}

function narrativeMentionsSignificantOther(text = '') {
  const safeText = String(text || '').trim()
  if (!safeText) return false
  return significantOtherList.value.some(so => so.name && safeText.includes(so.name))
}

const preferredEncounterStageKey = computed(() => {
  const stageKeys = dynamicLifeStages.value.map(stage => stage.key)
  return stageKeys.find(key => ['childhood', 'youth', 'growth', 'arrival'].includes(key)) || 'birth'
})

function buildSignificantOtherEncounterSentence(stageKey = 'arrival') {
  const target = primarySignificantOther.value
  if (!target?.name) return ''

  const relationText = target.relationship || '重要之人'
  const detailSource = String(target.background || '').replace(/\s+/g, ' ').trim()
  const detailText = detailSource
    ? `对方${detailSource.slice(0, 36)}${detailSource.length > 36 ? '…' : ''}`
    : '对方很快在你心中留下了难以忽视的印记'

  if (stageKey === 'birth') {
    return `冥冥之中，你与${target.name}相关的命运线也在此时悄然埋下伏笔。`
  }
  if (stageKey === 'childhood') {
    return `也是在这段时期，你第一次与${target.name}相遇。作为你的${relationText}，${detailText}。`
  }
  if (stageKey === 'youth') {
    return `在这段经历里，你与${target.name}发生了真正改变彼此命运的交集。作为你的${relationText}，${detailText}。`
  }
  if (stageKey === 'growth') {
    return `随着视野与心性成熟，你与${target.name}之间的联系也迎来关键转折。作为你的${relationText}，${detailText}。`
  }
  return `临近踏上新人生前，你已无法忽视${target.name}在自己生命中的分量。作为你的${relationText}，${detailText}。`
}

function ensureSignificantOtherPresenceInStories(storyList = []) {
  if (!significantOtherList.value.length) return storyList
  if (!Array.isArray(storyList) || storyList.length === 0) return storyList
  if (storyList.some(story => narrativeMentionsSignificantOther(story?.narrative))) return storyList

  const safeStories = storyList.map(story => ({
    ...story,
    effects: Array.isArray(story?.effects) ? story.effects.map(effect => ({ ...effect })) : []
  }))

  const preferredIndex = safeStories.findIndex(story => story?.key === preferredEncounterStageKey.value)
  const targetIndex = preferredIndex >= 0 ? preferredIndex : Math.max(0, safeStories.length - 1)
  const targetStory = safeStories[targetIndex]
  if (!targetStory) return safeStories

  const extraSentence = buildSignificantOtherEncounterSentence(targetStory.key)
  if (!extraSentence) return safeStories

  const baseNarrative = String(targetStory.narrative || '').trim()
  const joiner = baseNarrative && /[。！？!?]$/.test(baseNarrative) ? '' : '。'

  safeStories[targetIndex] = {
    ...targetStory,
    narrative: `${baseNarrative}${baseNarrative ? joiner : ''}${extraSentence}`.trim()
  }

  return safeStories
}

function getStoryRegenerationKey(story = {}, index = -1) {
  return String(story?.key || `stage-${index}`)
}

function isStageRegenerating(story = {}, index = -1) {
  return regeneratingStageKey.value === getStoryRegenerationKey(story, index)
}

const dynamicLifeStages = computed(() => {
  const targetAge = parseInt(props.characterData?.age, 10) || 18
  if (targetAge <= 0) return [{ label: '出生', age: '0岁', key: 'birth' }]

  const stages = [{ label: '出生', age: '0岁', key: 'birth' }]

  if (targetAge <= 20) {
    if (targetAge > 5) stages.push({ label: '童年', age: '5岁', key: 'childhood' })
    if (targetAge > 10) stages.push({ label: '少年', age: '10岁', key: 'youth' })
    if (targetAge > 15) stages.push({ label: '成长', age: '15岁', key: 'growth' })
  } else {
    stages.push({ label: '童年', age: `${Math.floor(targetAge * 0.25)}岁`, key: 'childhood' })
    stages.push({ label: '少年', age: `${Math.floor(targetAge * 0.5)}岁`, key: 'youth' })
    stages.push({ label: '成长', age: `${Math.floor(targetAge * 0.75)}岁`, key: 'growth' })
  }

  stages.push({ label: '降临', age: `${targetAge}岁`, key: 'arrival' })

  return stages
    .sort((a, b) => parseInt(a.age, 10) - parseInt(b.age, 10))
    .filter((item, index, self) => index === self.findIndex(t => t.age === item.age))
})

const totalAttributeChanges = computed(() => {
  const totals = {
    '力量': 0,
    '敏捷': 0,
    '体质': 0,
    '智力': 0,
    '魅力': 0,
    '法力': 0
  }

  stories.value.forEach(story => {
    const effects = Array.isArray(story?.effects) ? story.effects : []
    effects.forEach(effect => {
      const key = getAttributeKey(effect?.attr)
      const value = Number(effect?.value) || 0
      if (key && totals[key] !== undefined) {
        totals[key] += value
      }
    })
  })

  return totals
})

const displayAttributes = computed(() => {
  const baseAttrs = props.characterData?.attributes || {}
  const raceBonus = props.characterData?.race?.statBonuses || {}
  const talentBonus = {}

  talentList.value.forEach(talent => {
    if (!talent?.statBonuses) return
    Object.entries(talent.statBonuses).forEach(([key, value]) => {
      talentBonus[key] = (talentBonus[key] || 0) + (Number(value) || 0)
    })
  })

  const result = {}
  Object.entries(attributeConfig.value).forEach(([key, config]) => {
    const base = Number(baseAttrs[key]) || 0
    const race = Number(raceBonus[key]) || 0
    const talent = Number(talentBonus[key]) || 0
    const change = Number(totalAttributeChanges.value[key]) || 0

    result[key] = {
      ...config,
      value: base + race + talent + change,
      totalChange: change
    }
  })

  return result
})

const finalAttributeValues = computed(() => {
  const result = {}
  Object.entries(displayAttributes.value).forEach(([key, item]) => {
    result[key] = item.value
  })
  return result
})

function getLightStyle(index) {
  const size = 4 + (index % 4)
  const left = (index * 13 + 11) % 100
  const top = (index * 19 + 7) % 100
  const delay = (index % 6) * 0.7
  const duration = 3.8 + (index % 5) * 0.55

  return {
    left: `${left}%`,
    top: `${top}%`,
    width: `${size}px`,
    height: `${size}px`,
    animationDelay: `${delay}s`,
    animationDuration: `${duration}s`
  }
}

function getAttributeDisplayLabel(attrName) {
  const attrKey = resolvePlayerAttributeKey(dlcVariableDesign.value, attrName)
  if (!attrKey) return String(attrName || '').trim() || '未知属性'
  return getPlayerAttributeDisplayName(dlcVariableDesign.value, attrKey, attrKey)
}

function getAttributeKey(attrName) {
  return resolvePlayerAttributeKey(dlcVariableDesign.value, attrName)
}

function buildPrompt() {
  const stagesText = dynamicLifeStages.value
    .map(stage => `- ${stage.label}（${stage.age}）`)
    .join('\n')

  const raceDescription = props.characterData?.race?.description || ''
  const eraDescription = props.characterData?.era?.description || ''
  const background = props.characterData?.background || '暂无额外背景'
  const talents = talentList.value
    .map(item => `${item?.name || '未知天赋'}：${item?.description || '暂无描述'}`)
    .join('\n')
  const significantOtherSection = formatSignificantOtherPromptBlock()

  return `请根据角色资料，生成从出生到成年的完整成长经历。
必须返回纯 JSON，绝对不要使用 Markdown 代码块，不要写解释文字。

【角色资料】
- ${promptFieldLabels.value.playerName}：${characterName.value}
- ${promptFieldLabels.value.playerGender}：${props.characterData?.gender === 'male' ? '男' : props.characterData?.gender === 'female' ? '女' : '其他'}
- ${promptFieldLabels.value.playerAge}：${props.characterData?.age || 18}岁
- ${promptFieldLabels.value.playerRace}：${raceName.value}${raceDescription ? `（${raceDescription}）` : ''}
- 时代：${eraName.value}${eraDescription ? `（${eraDescription}）` : ''}
- 出生地：${birthplaceName.value}
- 天赋：${talents}
- ${promptFieldLabels.value.playerBackground}：${background}

${significantOtherSection ? `${significantOtherSection}\n` : ''}【成长节点】
${stagesText}

【额外要求】
1. 每个节点都要写一段 60-120 字的经历。
2. 经历必须体现种族、时代、出生地、天赋对成长的影响。
3. 文风要像“回顾人生早年经历”的异世界编年史。
4. 每个节点额外给出 1-2 个属性变化，属性名只能是：${allowedAttributeText.value}。
5. 单个属性变化范围建议在 -1 到 +3 之间。
6. 总结 summary 需为 120-180 字，概括整段人生序章。
7. 返回 stories 数量必须与成长节点数量一致，顺序保持一致。
${significantOtherList.value.length ? '8. 【重要】如果角色存在重要之人，stories 中至少一个阶段必须明确写出与其中某位重要之人的遭遇、相识、重逢、同行或关系推进，并直接写出对方姓名；如果完全没有出现重要之人，视为输出不合格。' : ''}

严格输出：
{
  "summary": "总结文本",
  "stories": [
    {
      "age": "0岁",
      "stage": "出生",
      "narrative": "该阶段经历",
      "effects": [
        { "attr": "${getPlayerAttributeDisplayName(dlcVariableDesign.value, '魅力', '魅力')}", "value": 1 },
        { "attr": "${getPlayerAttributeDisplayName(dlcVariableDesign.value, '智力', '智力')}", "value": 1 }
      ]
    }
  ]
}`
}

async function callGenerationApi(prompt) {
  try {
    const apiConfig = store.currentApiConfig
    if (!apiConfig?.key || !apiConfig?.url || !apiConfig?.model) {
      return null
    }

    const response = await callAI(
      {
        ...apiConfig,
        skipPromptBuild: true,
        stream: false,
        temperature: apiConfig.temperature !== undefined ? apiConfig.temperature : 0.8
      },
      [{ role: 'user', content: prompt }],
      null,
      null
    )

    const content = typeof response?.content === 'string' ? response.content.trim() : ''
    return content || null
  } catch (error) {
    console.warn('[GeneratedExperience] API 调用失败:', error)
    return null
  }
}

function parseApiResponse(response) {
  if (!response) return null

  let cleanText = String(response).trim()
  cleanText = cleanText.replace(/```json\s*|\s*```/gi, '').trim()

  const firstBrace = cleanText.indexOf('{')
  const lastBrace = cleanText.lastIndexOf('}')
  if (firstBrace !== -1 && lastBrace !== -1) {
    cleanText = cleanText.slice(firstBrace, lastBrace + 1)
  }

  return JSON.parse(cleanText)
}

function inferFocusAttributes() {
  const weights = {
    '力量': 0,
    '敏捷': 0,
    '体质': 0,
    '智力': 0,
    '魅力': 0,
    '法力': 0
  }

  const raceBonuses = props.characterData?.race?.statBonuses || {}
  Object.entries(raceBonuses).forEach(([key, value]) => {
    const attrKey = getAttributeKey(key)
    if (attrKey) weights[attrKey] += Number(value) || 0
  })

  talentList.value.forEach(talent => {
    if (talent?.statBonuses) {
      Object.entries(talent.statBonuses).forEach(([key, value]) => {
        const attrKey = getAttributeKey(key)
        if (attrKey) weights[attrKey] += (Number(value) || 0) * 1.2
      })
    }

    const text = `${talent?.name || ''}${talent?.description || ''}`
    if (/魔|法|咒|术|mana|奥术/i.test(text)) weights['法力'] += 2
    if (/智|学识|贤|谋/i.test(text)) weights['智力'] += 1
    if (/剑|战|斗|体|力|武/i.test(text)) weights['力量'] += 2
    if (/敏|迅|影|风|闪/i.test(text)) weights['敏捷'] += 2
    if (/魅|王|领|圣|歌|交涉/i.test(text)) weights['魅力'] += 2
    if (/血|命|韧|坚|护/i.test(text)) weights['体质'] += 2
  })

  const raceText = `${raceName.value}${props.characterData?.race?.description || ''}`
  if (/精灵|妖精|月|星|法/i.test(raceText)) {
    weights['法力'] += 2
    weights['智力'] += 1
  }
  if (/兽|龙|战|矮人|骑/i.test(raceText)) {
    weights['力量'] += 2
    weights['体质'] += 1
  }
  if (/魅|妖|百合|圣/i.test(raceText)) {
    weights['魅力'] += 2
  }

  const sorted = Object.entries(weights)
    .sort((a, b) => b[1] - a[1])
    .map(item => item[0])

  return [sorted[0] || '智力', sorted[1] || '魅力']
}

function getFallbackEffects(stageKey, index) {
  const [primaryAttr, secondaryAttr] = inferFocusAttributes()

  const templates = {
    birth: [
      { attr: secondaryAttr, value: 1 }
    ],
    childhood: [
      { attr: primaryAttr, value: 1 },
      { attr: '体质', value: primaryAttr === '体质' ? 0 : 1 }
    ],
    youth: [
      { attr: primaryAttr, value: 1 },
      { attr: secondaryAttr, value: 1 }
    ],
    growth: [
      { attr: primaryAttr, value: 2 }
    ],
    arrival: [
      { attr: secondaryAttr, value: 1 },
      { attr: primaryAttr, value: 1 }
    ]
  }

  const effects = templates[stageKey] || [{ attr: primaryAttr, value: 1 }]
  return effects
    .filter(effect => (Number(effect.value) || 0) !== 0)
    .map(effect => ({
      attr: getAttributeKey(effect.attr) || effect.attr,
      value: Number(effect.value) || 0
    }))
    .filter(effect => effect.attr)
}

function buildFallbackNarrative(stage, index) {
  const talentHint = talentList.value[0]?.name || '命运的微光'
  const encounterClause = stage?.key === preferredEncounterStageKey.value
    ? buildSignificantOtherEncounterSentence(stage.key)
    : ''
  const narratives = {
    birth: `${characterName.value}诞生在${birthplaceName.value}，从最初的啼哭开始便显露出与${raceName.value}身份相符的气息。家人与周围的人很快察觉，你并不是一个平凡的孩子，${talentHint}的苗头在襁褓时期就已若隐若现。`,
    childhood: `在${stage.age}前后的岁月里，你在${birthplaceName.value}逐渐熟悉了这片土地的气候、风俗与规则。${eraName.value}的环境塑造了你的眼界，而${talentHint}让你在同龄人之间总能表现出一丝不同寻常的敏锐与倾向。`,
    youth: `进入${stage.label || stage.stage}时期后，你不再只是被照料的孩子，而是开始主动接触更广阔的世界。你对${raceName.value}的身份有了更清晰的理解，也在一次次尝试中把${talentHint}转化成了真正属于自己的成长痕迹。`,
    growth: `随着年龄增长，你逐渐明白自己将要面对的并不只是日常生活，而是更复杂的社会、力量与责任。来自${eraName.value}的现实压力，让你在磨砺中学会了取舍，也让${talentHint}从天赋变成了可被掌握的本领。`,
    arrival: `当人生来到${stage.age}这个节点时，你已经不再只是${birthplaceName.value}的孩子，而是一个真正准备迈向外界的冒险者。过去的经历为你沉淀了性格与能力，也让你有资格带着${raceName.value}的印记与自己的意志踏向新的人生。`
  }

  const baseText = narratives[stage.key] || `${characterName.value}在${stage.label || stage.stage || '该阶段'}阶段继续成长，逐渐形成独属于自己的性格、能力与命运轨迹。`
  return `${baseText}${encounterClause ? encounterClause : ''}`
}

function buildFallbackStories() {
  return dynamicLifeStages.value.map((stage, index) => ({
    key: stage.key,
    age: stage.age,
    stage: stage.label,
    narrative: buildFallbackNarrative(stage, index),
    effects: getFallbackEffects(stage.key, index)
  }))
}

function buildFallbackSummary(fallbackStories) {
  const stageNames = fallbackStories.map(item => item.stage).join('、')
  const significantOtherSummary = primarySignificantOther.value?.name
    ? `，并在成长路上与${primarySignificantOther.value.name}产生了难以忽视的命运交集`
    : ''
  return `${characterName.value}在${birthplaceName.value}度过了从${stageNames}一路走来的早年岁月。${raceName.value}的身份、${eraName.value}的时代氛围以及${talentNames.value}所带来的影响，共同塑造了这段人生序章${significantOtherSummary}。如今，你已从被命运推着前行的孩子，成长为能够主动迎向未知的冒险者。`
}

function buildFallbackStoryAt(index) {
  const existingStory = stories.value[index] || {}
  const baseStage = dynamicLifeStages.value[index] || {
    key: existingStory.key || `stage-${index}`,
    age: existingStory.age || '',
    label: existingStory.stage || `阶段${index + 1}`
  }

  return {
    key: existingStory.key || baseStage.key || `stage-${index}`,
    age: existingStory.age || baseStage.age || '',
    stage: existingStory.stage || baseStage.label || '',
    narrative: buildFallbackNarrative(baseStage, index),
    effects: getFallbackEffects(baseStage.key || existingStory.key, index)
  }
}

function formatStoryContextLine(story = {}) {
  const effectsText = Array.isArray(story?.effects) && story.effects.length
    ? story.effects.map(effect => `${getAttributeDisplayLabel(effect.attr)}${effect.value > 0 ? '+' : ''}${effect.value}`).join('、')
    : '无明显变化'

  return `【${story.stage || '未命名阶段'}（${story.age || '未知年龄'}）】${String(story.narrative || '').trim() || '暂无内容'}\n属性倾向：${effectsText}`
}

function buildSingleStagePrompt(index) {
  const stageModel = dynamicLifeStages.value[index]
  const currentStory = stories.value[index] || buildFallbackStoryAt(index)
  const raceDescription = props.characterData?.race?.description || ''
  const eraDescription = props.characterData?.era?.description || ''
  const background = props.characterData?.background || '暂无额外背景'
  const talents = talentList.value
    .map(item => `${item?.name || '未知天赋'}：${item?.description || '暂无描述'}`)
    .join('\n')
  const significantOtherSection = formatSignificantOtherPromptBlock()
  const previousText = stories.value.slice(0, index).map(formatStoryContextLine).join('\n\n')
  const nextText = stories.value.slice(index + 1).map(formatStoryContextLine).join('\n\n')
  const hasEncounterInOtherStages = stories.value.some((story, storyIndex) => storyIndex !== index && narrativeMentionsSignificantOther(story?.narrative))

  return `请只重写角色人生经历中的单个阶段，保持与其他阶段连贯。
必须返回纯 JSON，绝对不要使用 Markdown 代码块，不要写解释文字。

【角色资料】
- ${promptFieldLabels.value.playerName}：${characterName.value}
- ${promptFieldLabels.value.playerGender}：${props.characterData?.gender === 'male' ? '男' : props.characterData?.gender === 'female' ? '女' : '其他'}
- ${promptFieldLabels.value.playerAge}：${props.characterData?.age || 18}岁
- ${promptFieldLabels.value.playerRace}：${raceName.value}${raceDescription ? `（${raceDescription}）` : ''}
- 时代：${eraName.value}${eraDescription ? `（${eraDescription}）` : ''}
- 出生地：${birthplaceName.value}
- 天赋：${talents}
- ${promptFieldLabels.value.playerBackground}：${background}

${significantOtherSection ? `${significantOtherSection}\n` : ''}【需要重写的阶段】
- 阶段：${currentStory.stage || stageModel?.label || `阶段${index + 1}`}
- 年龄：${currentStory.age || stageModel?.age || '未知年龄'}
- 当前草稿：${currentStory.narrative || '暂无内容'}

【之前已确定的阶段】
${previousText || '无，这是最早阶段。'}

【之后已确定的阶段】
${nextText || '无，这是最后阶段。'}

【重写要求】
- 只重写当前阶段，不要改动其他阶段设定。
- 内容长度控制在 60-120 字。
- 经历必须体现种族、时代、出生地、天赋对成长的影响。
- 叙事必须承接前文，并避免与后续阶段冲突。
- effects 只允许使用这些属性名：${allowedAttributeText.value}。
${significantOtherList.value.length ? `- 【重要】${hasEncounterInOtherStages ? '重要之人已经在其他阶段登场，本阶段应优先表现与重要之人的再次遭遇、互动、关系推进或命运影响，并直接写出其姓名。' : '其他阶段尚未出现重要之人，本阶段应优先安排与至少一位重要之人的首次遭遇、结识或重逢，并直接写出其姓名。'}` : ''}
- 只返回当前阶段对应的单个 JSON 对象，不要返回完整 stories 数组。

严格输出：
{
  "age": "${currentStory.age || stageModel?.age || '0岁'}",
  "stage": "${currentStory.stage || stageModel?.label || '阶段'}",
  "narrative": "该阶段经历",
  "effects": [
    { "attr": "${getPlayerAttributeDisplayName(dlcVariableDesign.value, '魅力', '魅力')}", "value": 1 },
    { "attr": "${getPlayerAttributeDisplayName(dlcVariableDesign.value, '智力', '智力')}", "value": 1 }
  ]
}`
}

function normalizeSingleStageStory(rawStory, index) {
  const stageModel = dynamicLifeStages.value[index]
  const existingStory = stories.value[index] || {}
  const stageKey = existingStory.key || stageModel?.key || `stage-${index}`

  return {
    key: stageKey,
    age: String(rawStory?.age || existingStory.age || stageModel?.age || '').trim() || stageModel?.age || '',
    stage: String(rawStory?.stage || rawStory?.title || existingStory.stage || stageModel?.label || '').trim() || stageModel?.label || '',
    narrative: String(
      rawStory?.narrative ||
      rawStory?.story ||
      rawStory?.text ||
      buildFallbackNarrative(stageModel || {
        key: stageKey,
        age: existingStory.age || '',
        label: existingStory.stage || `阶段${index + 1}`
      }, index)
    ).trim(),
    effects: normalizeEffects(rawStory?.effects || rawStory?.attributeChanges, stageKey, index)
  }
}

function normalizeEffects(rawEffects, stageKey, index) {
  let list = []

  if (Array.isArray(rawEffects)) {
    list = rawEffects
  } else if (rawEffects && typeof rawEffects === 'object') {
    list = Object.entries(rawEffects).map(([attr, value]) => ({ attr, value }))
  }

  const normalized = list
    .map(effect => {
      const attr = getAttributeKey(effect?.attr)
      const value = Math.max(-5, Math.min(5, Math.round(Number(effect?.value) || 0)))
      if (!attr || value === 0) return null
      return { attr, value }
    })
    .filter(Boolean)

  if (normalized.length > 0) return normalized
  return getFallbackEffects(stageKey, index)
}

function normalizeStories(payload) {
  const rawStories = Array.isArray(payload?.stories) ? payload.stories : []
  return dynamicLifeStages.value.map((stage, index) => {
    const rawStory = rawStories[index] || {}
    return {
      key: stage.key,
      age: String(rawStory.age || stage.age).trim() || stage.age,
      stage: String(rawStory.stage || rawStory.title || stage.label).trim() || stage.label,
      narrative: String(rawStory.narrative || rawStory.story || rawStory.text || buildFallbackNarrative(stage, index)).trim(),
      effects: normalizeEffects(rawStory.effects || rawStory.attributeChanges, stage.key, index)
    }
  })
}

function applyDraft(draft) {
  const nextStories = Array.isArray(draft?.stories) && draft.stories.length
    ? draft.stories.map((story, index) => ({
        key: story?.key || dynamicLifeStages.value[index]?.key || `stage-${index}`,
        age: String(story?.age || dynamicLifeStages.value[index]?.age || '').trim(),
        stage: String(story?.stage || dynamicLifeStages.value[index]?.label || '').trim(),
        narrative: String(story?.narrative || story?.text || '').trim(),
        effects: normalizeEffects(story?.effects, dynamicLifeStages.value[index]?.key, index)
      }))
    : buildFallbackStories()

  stories.value = nextStories
  summaryText.value = String(draft?.summaryText || draft?.summary || buildFallbackSummary(nextStories)).trim()
}

function exportDraft() {
  return {
    summaryText: summaryText.value,
    stories: stories.value.map(story => ({
      key: story.key,
      age: story.age,
      stage: story.stage,
      narrative: story.narrative,
      effects: Array.isArray(story.effects) ? story.effects.map(effect => ({ ...effect })) : []
    }))
  }
}

async function generateExperience(playSound = false) {
  if (isGenerating.value) return

  if (playSound) soundManager.playClick()

  isGenerating.value = true
  errorMessage.value = ''
  generationNotice.value = '正在读取你的角色信息并编织成长长卷...'

  try {
    const prompt = buildPrompt()
    const response = await callGenerationApi(prompt)

    if (response) {
      const parsed = parseApiResponse(response)
      const normalizedStories = ensureSignificantOtherPresenceInStories(normalizeStories(parsed))
      stories.value = normalizedStories
      summaryText.value = String(parsed?.summary || buildFallbackSummary(normalizedStories)).trim()
      generationNotice.value = '已根据当前种族、时代、出生地、天赋与重要之人生成一段可手动修改的人生经历。'
    } else {
      const fallbackStories = ensureSignificantOtherPresenceInStories(buildFallbackStories())
      stories.value = fallbackStories
      summaryText.value = buildFallbackSummary(fallbackStories)
      generationNotice.value = '未检测到可用 API，已使用本地规则生成默认经历模板，你仍可直接手动修改。'
    }

    if (playSound) soundManager.playSuccess()
  } catch (error) {
    console.error('[GeneratedExperience] 生成失败:', error)
    const fallbackStories = ensureSignificantOtherPresenceInStories(buildFallbackStories())
    stories.value = fallbackStories
    summaryText.value = buildFallbackSummary(fallbackStories)
    errorMessage.value = '自动生成失败，已回退到本地经历模板。你可以继续编辑后开始游戏。'
    generationNotice.value = ''
    if (playSound) soundManager.playError()
  } finally {
    isGenerating.value = false
    await nextTick()
  }
}

async function regenerateSingleStage(index) {
  if (isGenerating.value || regeneratingStageKey.value) return

  const currentStory = stories.value[index]
  if (!currentStory) return

  const initialStageTitle = currentStory.stage || dynamicLifeStages.value[index]?.label || `阶段${index + 1}`

  soundManager.playClick()
  errorMessage.value = ''
  generationNotice.value = `正在单独重写「${initialStageTitle}」的人生片段...`
  regeneratingStageKey.value = getStoryRegenerationKey(currentStory, index)

  try {
    const prompt = buildSingleStagePrompt(index)
    const response = await callGenerationApi(prompt)
    const nextStory = response
      ? normalizeSingleStageStory(parseApiResponse(response), index)
      : buildFallbackStoryAt(index)

    const nextStories = stories.value.map((story, storyIndex) => (
      storyIndex === index
        ? nextStory
        : {
            ...story,
            effects: Array.isArray(story?.effects) ? story.effects.map(effect => ({ ...effect })) : []
          }
    ))

    stories.value = ensureSignificantOtherPresenceInStories(nextStories)

    const nextStageTitle = stories.value[index]?.stage || initialStageTitle
    generationNotice.value = `已单独重写「${nextStageTitle}」的人生片段。`
    soundManager.playSuccess()
  } catch (error) {
    console.error('[GeneratedExperience] 单阶段重写失败:', error)

    const fallbackStory = buildFallbackStoryAt(index)
    const fallbackStories = stories.value.map((story, storyIndex) => (
      storyIndex === index
        ? fallbackStory
        : {
            ...story,
            effects: Array.isArray(story?.effects) ? story.effects.map(effect => ({ ...effect })) : []
          }
    ))

    stories.value = ensureSignificantOtherPresenceInStories(fallbackStories)
    generationNotice.value = `「${initialStageTitle}」重写失败，已改用本地模板重组该阶段。`
    soundManager.playError()
  } finally {
    regeneratingStageKey.value = ''
  }
}

function handleBack() {
  soundManager.playClick()
  emit('back', exportDraft())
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
  saveName.value = props.characterData?.name ? `${props.characterData.name}的冒险` : '新的冒险'
  saveNameError.value = ''
  showSaveNameModal.value = true
}

function buildFinalAttributes() {
  const finalAttributes = {}
  Object.entries(displayAttributes.value).forEach(([key, attr]) => {
    finalAttributes[key] = attr.value
  })

  const expMultiplier = props.characterData?.race?.expMultiplier || 100
  const strength = finalAttributes['力量'] || 0
  const agility = finalAttributes['敏捷'] || 0
  const vitality = finalAttributes['体质'] || 0
  const intelligence = finalAttributes['智力'] || 0
  const charisma = finalAttributes['魅力'] || 0
  const mana = finalAttributes['法力'] || 0

  const raceBaseHp = props.characterData?.race?.baseHp
  const raceBaseMp = props.characterData?.race?.baseMp

  const hp = raceBaseHp !== undefined
    ? Math.max(1, Math.round(raceBaseHp + vitality * 2))
    : Math.max(1, Math.round(50 + vitality * (expMultiplier / 10 + strength / 100)))

  const mp = raceBaseMp !== undefined
    ? Math.max(0, Math.round(raceBaseMp + mana + intelligence * 0.5))
    : Math.max(1, Math.round(intelligence * 1.2 + mana * 0.5))

  finalAttributes['血量'] = hp
  finalAttributes['血量最大值'] = hp
  finalAttributes['魔力'] = mp
  finalAttributes['魔力最大值'] = mp

  return finalAttributes
}

function confirmStartLife() {
  if (!saveName.value.trim()) {
    saveNameError.value = '存档名称不能为空'
    soundManager.playError()
    return
  }

  if (store.saves.some(item => item.name === saveName.value.trim())) {
    saveNameError.value = '存档名称已存在，请换一个名字'
    soundManager.playError()
    return
  }

  soundManager.playSuccess()
  showSaveNameModal.value = false

  const finalAttributes = buildFinalAttributes()
  emit('complete', {
    lifeStory: stories.value.map(story => ({
      age: story.age,
      stage: story.stage,
      narrative: story.narrative,
      effects: Array.isArray(story.effects) ? story.effects.map(effect => ({ ...effect })) : []
    })),
    summary: summaryText.value.trim(),
    finalAttributes,
    attributeChanges: { ...totalAttributeChanges.value },
    saveName: saveName.value.trim()
  })
}

function getAgentState() {
  return {
    isGenerating: isGenerating.value,
    storyCount: stories.value.length,
    summaryText: summaryText.value,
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

async function generateExperienceForAgent(playSound = false) {
  await generateExperience(playSound)
  return { success: stories.value.length > 0, state: getAgentState() }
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
  generateExperienceForAgent,
  confirmStartLifeForAgent,
  buildUniqueSaveNameForAgent
})

onMounted(async () => {
  if (props.initialData?.stories?.length || props.initialData?.summaryText || props.initialData?.summary) {
    applyDraft(props.initialData)
    generationNotice.value = '已恢复你之前编辑过的生成经历草稿。'
    return
  }

  await generateExperience(false)
})
</script>

<style scoped>
.generated-life-screen {
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-dark: #9a7a3a;
  --gold-glow: rgba(212, 168, 83, 0.4);
  --violet-primary: #9366da;
  --bg-dark: #0f0f1a;
  --bg-secondary: #16162a;
  --text-primary: #ffffff;
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-dim: rgba(255, 255, 255, 0.4);
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);
  --positive: #5adf94;
  --negative: #ef6b6b;

  position: fixed;
  inset: 0;
  background: var(--bg-dark);
  overflow: hidden;
  z-index: 100;
  color: var(--text-primary);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', sans-serif;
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
  width: min(1380px, 100%);
  height: 100%;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  padding: 20px 20px 10px;
}

.header-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 12px;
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
  margin-bottom: 12px;
}

.page-title {
  font-size: 32px;
  color: var(--text-primary);
  margin: 0;
  letter-spacing: 6px;
  font-weight: 300;
  text-shadow: 0 2px 10px rgba(0,0,0,0.5);
}

.title-decoration {
  width: 60px;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--gold-primary), transparent);
  margin: 12px 0;
}

.page-subtitle {
  font-size: 12px;
  color: var(--gold-primary);
  letter-spacing: 4px;
  margin: 0;
  opacity: 0.8;
}

.overview-ribbon {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 24px;
  flex-shrink: 0;
}

.overview-item {
  padding: 14px 16px;
  border-radius: 12px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.01));
  border: 1px solid var(--glass-border);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  transition: transform 0.3s ease, border-color 0.3s ease, background 0.3s ease;
}

.overview-item:hover {
  transform: translateY(-2px);
  border-color: rgba(212, 168, 83, 0.3);
  background: linear-gradient(145deg, rgba(212, 168, 83, 0.08), rgba(255, 255, 255, 0.02));
}

.overview-item.wide {
  grid-column: span 4;
}

.overview-label {
  display: block;
  margin-bottom: 8px;
  font-size: 11px;
  letter-spacing: 2px;
  color: var(--text-dim);
}

.overview-value {
  display: block;
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.5;
}

.workspace {
flex: 1;
min-height: 0;
display: flex;
flex-direction: row;
gap: 18px;
}

.timeline-panel {
flex: 1.5;
min-width: 0;
border-radius: 16px;
background: var(--glass-bg);
border: 1px solid var(--glass-border);
backdrop-filter: blur(10px);
-webkit-backdrop-filter: blur(10px);
display: flex;
flex-direction: column;
padding: 22px 20px 18px;
position: relative;
}

.summary-panel {
flex: 0.9;
min-width: 320px;
min-height: 0;
display: flex;
flex-direction: column;
gap: 14px;
overflow-y: auto;
padding-right: 4px;
}

.summary-card {
border-radius: 16px;
background: var(--glass-bg);
border: 1px solid var(--glass-border);
backdrop-filter: blur(10px);
-webkit-backdrop-filter: blur(10px);
}

.timeline-panel,
.summary-card {
  border-radius: 16px;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.timeline-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 22px 20px 18px;
  position: relative;
}

.timeline-panel::before {
  content: '';
  position: absolute;
  inset: 0;
  border: 1px solid var(--glass-border);
  border-radius: 16px;
  pointer-events: none;
}

.panel-header,
.card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
}

.panel-kicker {
  font-size: 11px;
  color: var(--gold-light);
  letter-spacing: 2px;
  margin-bottom: 6px;
}

.panel-title {
  margin: 0;
  font-size: 24px;
  font-weight: 500;
  letter-spacing: 1px;
}

.panel-title.small {
  font-size: 20px;
}

.refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 999px;
  border: 1px solid rgba(212, 168, 83, 0.35);
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.14), rgba(255, 255, 255, 0.03));
  color: var(--gold-light);
  cursor: pointer;
  transition: transform 0.24s ease, box-shadow 0.24s ease;
}

.refresh-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 10px 18px rgba(212, 168, 83, 0.14);
}

.refresh-btn:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.generation-notice,
.error-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  margin-bottom: 12px;
  border-radius: 14px;
  font-size: 13px;
  line-height: 1.6;
}

.generation-notice {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.1), rgba(255, 255, 255, 0.02));
  border: 1px solid rgba(212, 168, 83, 0.2);
  color: var(--text-secondary);
}

.error-banner {
  background: linear-gradient(135deg, rgba(239, 107, 107, 0.14), rgba(255, 255, 255, 0.02));
  border: 1px solid rgba(239, 107, 107, 0.24);
  color: #ffdede;
}

.loading-panel {
  flex: 1;
  min-height: 320px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 24px;
}

.loading-orbit {
  position: relative;
  width: 92px;
  height: 92px;
  margin-bottom: 20px;
}

.orbit-ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid rgba(212, 168, 83, 0.2);
  border-top-color: var(--gold-primary);
  animation: orbitSpin 1.2s linear infinite;
}

@keyframes orbitSpin {
  to {
    transform: rotate(360deg);
  }
}

.orbit-core {
  position: absolute;
  inset: 14px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gold-light);
  font-size: 26px;
  background: radial-gradient(circle, rgba(212, 168, 83, 0.24), rgba(255, 255, 255, 0.02));
  box-shadow: inset 0 0 18px rgba(212, 168, 83, 0.08);
}

.loading-title {
  font-size: 20px;
  color: var(--text-primary);
  margin-bottom: 10px;
}

.loading-subtitle {
  max-width: 520px;
  font-size: 14px;
  color: var(--text-dim);
  line-height: 1.8;
}

.timeline-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-right: 6px;
}

.timeline-list::-webkit-scrollbar {
  display: none;
}

.timeline-list {
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.timeline-card {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  gap: 16px;
  padding: 16px 4px 18px 0;
}

.timeline-card + .timeline-card {
  border-top: 1px solid rgba(212, 168, 83, 0.14);
}

.timeline-rail {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.rail-node {
  width: 18px;
  height: 18px;
  margin-top: 4px;
  border-radius: 50%;
  border: 2px solid rgba(212, 168, 83, 0.6);
  background: radial-gradient(circle, rgba(244, 221, 176, 0.72) 0%, rgba(212, 168, 83, 0.18) 65%);
  box-shadow: 0 0 14px rgba(212, 168, 83, 0.18);
}

.rail-line {
  flex: 1;
  width: 2px;
  margin-top: 8px;
  background: linear-gradient(180deg, rgba(212, 168, 83, 0.38), rgba(212, 168, 83, 0.06));
}

.timeline-body {
  padding: 16px 16px 14px;
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid var(--glass-border);
}

.timeline-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.meta-age,
.meta-stage {
  border: 1px solid rgba(212, 168, 83, 0.22);
  background: rgba(10, 8, 14, 0.22);
  color: var(--text-primary);
  outline: none;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.meta-age:focus,
.meta-stage:focus,
.timeline-editor:focus,
.summary-editor:focus,
.save-name-input:focus {
  border-color: rgba(212, 168, 83, 0.62);
  box-shadow: 0 0 0 2px rgba(212, 168, 83, 0.12);
}

.meta-age {
  width: 82px;
  padding: 8px 10px;
  border-radius: 999px;
  text-align: center;
  font-size: 13px;
  color: var(--gold-light);
}

.meta-stage {
  flex: 1;
  min-width: 0;
  padding: 8px 12px;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
}

.stage-reroll-btn {
  width: 38px;
  height: 38px;
  border: 1px solid rgba(212, 168, 83, 0.28);
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.14), rgba(255, 255, 255, 0.04));
  color: var(--gold-light);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  cursor: pointer;
  transition: transform 0.24s ease, box-shadow 0.24s ease, border-color 0.24s ease, opacity 0.24s ease;
}

.stage-reroll-btn:hover:not(:disabled) {
  transform: translateY(-1px) rotate(6deg);
  border-color: rgba(212, 168, 83, 0.52);
  box-shadow: 0 8px 16px rgba(212, 168, 83, 0.14);
}

.stage-reroll-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.timeline-editor-frame,
.summary-editor-frame {
  position: relative;
  border-radius: 8px;
}

.timeline-editor,
.summary-editor {
  width: 100%;
  border: 1px solid var(--glass-border);
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.3);
  color: var(--text-primary);
  resize: vertical;
  outline: none;
  font-family: inherit;
  line-height: 1.85;
  transition: all 0.3s ease;
}

.timeline-editor:focus,
.summary-editor:focus {
  border-color: var(--gold-primary);
  box-shadow: 0 0 20px rgba(212, 168, 83, 0.15);
}

.timeline-editor {
  min-height: 118px;
  padding: 14px 14px 12px;
  font-size: 14px;
}

.summary-editor {
  min-height: 180px;
  padding: 14px;
  font-size: 14px;
}

.effects-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-top: 12px;
  flex-wrap: wrap;
}

.effects-label {
  font-size: 12px;
  color: var(--text-dim);
  letter-spacing: 1px;
  padding-top: 3px;
}

.effects-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.effect-badge {
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 12px;
  letter-spacing: 1px;
  border: 1px solid transparent;
}

.effect-badge.positive {
  color: var(--positive);
  background: rgba(90, 223, 148, 0.12);
  border-color: rgba(90, 223, 148, 0.18);
}

.effect-badge.negative {
  color: var(--negative);
  background: rgba(239, 107, 107, 0.12);
  border-color: rgba(239, 107, 107, 0.18);
}

.effect-badge.neutral {
  color: var(--text-dim);
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.08);
}

.summary-panel {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow-y: auto;
  padding-right: 4px;
}

.summary-panel::-webkit-scrollbar {
  display: none;
}

.summary-card {
  padding: 18px 18px 16px;
  position: relative;
  flex-shrink: 0;
}

.summary-card::before {
  content: '';
  position: absolute;
  inset: 0;
  border: 1px solid var(--glass-border);
  border-radius: 16px;
  pointer-events: none;
}

.radar-wrap {
  display: flex;
  justify-content: center;
  margin: 10px 0 14px;
}

.attribute-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.attribute-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(212, 168, 83, 0.08);
}

.attribute-item.changed {
  border-color: rgba(212, 168, 83, 0.18);
}

.attribute-main {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.attribute-name {
  font-size: 13px;
  color: var(--text-secondary);
}

.attribute-values {
  display: flex;
  align-items: center;
  gap: 8px;
}

.attribute-final {
  font-size: 16px;
  font-weight: 700;
  color: var(--gold-light);
}

.attribute-delta {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 999px;
}

.attribute-delta.positive {
  color: var(--positive);
  background: rgba(90, 223, 148, 0.12);
}

.attribute-delta.negative {
  color: var(--negative);
  background: rgba(239, 107, 107, 0.12);
}

.note-card {
  background:
    linear-gradient(160deg, rgba(146, 108, 43, 0.08) 0%, rgba(49, 34, 26, 0.24) 55%, rgba(25, 18, 24, 0.62) 100%);
}

.note-list {
  margin: 0;
  padding-left: 18px;
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.8;
}

.note-list li + li {
  margin-top: 8px;
}

.action-bar {
  display: flex;
  justify-content: center;
  gap: 40px;
  margin-top: 14px;
  flex-shrink: 0;
}

.action-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 14px 36px;
  background: transparent;
  border: none;
  font-size: 16px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.3s ease;
  border-radius: 4px;
}

.back-btn:hover {
  color: var(--text-primary);
  transform: translateX(-4px);
}

.regenerate-btn:hover:not(:disabled) {
  color: var(--text-primary);
  transform: translateY(-2px);
}

.start-btn {
  font-size: 18px;
  font-weight: 600;
  color: var(--gold-primary);
  letter-spacing: 2px;
}

.start-btn::after {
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

.start-btn:not(:disabled):hover::after {
  transform: scaleX(1);
  transform-origin: left;
}

.start-btn:not(:disabled):hover {
  text-shadow: 0 0 10px var(--gold-glow);
  transform: translateX(4px);
}

.action-btn:disabled {
  cursor: not-allowed;
  opacity: 0.5;
  filter: grayscale(0.2);
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(8, 6, 10, 0.7);
  backdrop-filter: blur(4px);
  z-index: 120;
  display: flex;
  align-items: center;
  justify-content: center;
}

.save-name-modal {
  position: relative;
  width: min(460px, calc(100vw - 32px));
  padding: 28px 24px 22px;
  border-radius: 22px;
  background:
    linear-gradient(160deg, rgba(248, 233, 205, 0.1) 0%, rgba(56, 38, 28, 0.28) 50%, rgba(24, 18, 24, 0.82) 100%);
  border: 1px solid rgba(212, 168, 83, 0.26);
  box-shadow: 0 20px 44px rgba(0, 0, 0, 0.28);
}

.modal-frame {
  position: absolute;
  inset: 10px;
  pointer-events: none;
}

.modal-title {
  margin: 0 0 18px;
  text-align: center;
  font-size: 22px;
  color: var(--gold-light);
  letter-spacing: 2px;
}

.modal-desc {
  margin: 0 0 14px;
  text-align: center;
  color: var(--text-secondary);
  font-size: 14px;
  line-height: 1.7;
}

.input-container {
  position: relative;
}

.save-name-input {
  width: 100%;
  padding: 12px 16px;
  border-radius: 14px;
  border: 1px solid rgba(212, 168, 83, 0.2);
  background: rgba(0, 0, 0, 0.24);
  color: var(--text-primary);
  outline: none;
  font-size: 15px;
}

.input-counter {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 12px;
  color: var(--text-dim);
}

.error-msg {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 10px 0 0;
  color: #ffd1d1;
  font-size: 12px;
}

.modal-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 22px;
}

.modal-btn {
  min-width: 112px;
  padding: 11px 18px;
  border-radius: 999px;
  font-size: 14px;
  cursor: pointer;
}

.modal-btn.cancel {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: var(--text-secondary);
}

.modal-btn.confirm {
  background: linear-gradient(135deg, #f1d18a 0%, #d4a853 52%, #bf8d39 100%);
  border: 1px solid rgba(212, 168, 83, 0.5);
  color: #27170b;
  font-weight: 700;
}

@media (max-width: 1180px) {
  .workspace {
    flex-direction: column;
    overflow-y: visible;
    padding-right: 0;
    height: auto;
  }
  
  .timeline-panel {
    flex: none;
    height: auto;
    max-height: none;
  }
  
  .timeline-list {
    overflow-y: visible;
  }

  .summary-panel {
    flex: none;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    overflow-y: visible;
  }

  .summary-panel > .summary-card:last-child {
    grid-column: span 2;
  }
}

@media (max-width: 768px) {
  .generated-life-screen {
    overflow-y: auto;
    overflow-x: hidden;
  }

  .background-layer {
    position: fixed;
  }

  .main-content {
    padding: 40px 16px 30px;
    height: auto;
    min-height: 100%;
    justify-content: flex-start;
    overflow-x: hidden;
  }

  .workspace {
    display: flex;
    flex-direction: column;
    height: auto;
    flex: none;
    gap: 20px;
    overflow: visible;
    width: 100%;
  }

  .page-title {
    font-size: 28px;
    letter-spacing: 3px;
  }

  .page-subtitle {
    font-size: 11px;
    letter-spacing: 2px;
  }

  .overview-ribbon {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .overview-item.wide {
    grid-column: span 2;
  }

  .timeline-panel,
  .summary-card,
  .save-name-modal {
    border-radius: 18px;
    width: 100%;
    box-sizing: border-box;
  }

  .timeline-panel {
    padding: 18px 14px 14px;
    flex: none;
    height: auto;
    width: 100%;
    box-sizing: border-box;
  }

  .timeline-list {
    overflow-y: visible;
  }

  .panel-header,
  .card-header {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }

  .refresh-btn {
    justify-content: center;
  }

  .panel-title {
    font-size: 20px;
  }

  .timeline-card {
    grid-template-columns: 24px minmax(0, 1fr);
    gap: 10px;
    padding-right: 0;
  }

  .timeline-body {
    padding: 14px 12px 12px;
    border-radius: 14px;
  }

  .timeline-meta {
    flex-direction: column;
    align-items: stretch;
  }

  .meta-age {
    width: 100%;
  }

  .summary-panel {
    display: flex;
    flex-direction: column;
    overflow-y: visible;
    padding-right: 0;
    gap: 14px;
    height: auto;
  }

  .summary-panel > .summary-card {
    width: 100%;
    box-sizing: border-box;
  }

  .summary-panel > .summary-card:last-child {
    grid-column: span 1;
  }

  .attribute-list {
    grid-template-columns: 1fr 1fr;
  }

  .action-bar {
    flex-wrap: wrap;
    margin-top: 24px;
  }

  .action-btn {
    min-width: 0;
    flex: 1 1 calc(50% - 8px);
  }
}

@media (max-width: 480px) {
  .overview-ribbon {
    grid-template-columns: 1fr;
  }

  .overview-item.wide {
    grid-column: span 1;
  }

  .page-title {
    font-size: 22px;
    letter-spacing: 2px;
  }

  .attribute-list {
    grid-template-columns: 1fr;
  }

  .action-bar {
    flex-direction: column;
  }

  .action-btn {
    width: 100%;
    flex: none;
  }
}
</style>