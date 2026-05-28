<template>
  <div class="registration-screen">
    <div class="background-layer">
      <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
      <div class="bg-gradient"></div>
      <div class="bg-overlay"></div>
    </div>

    <div class="main-content">
      <div class="header-section">
        <div class="header-deco-left"></div>
        <h2 class="page-title">重要之人登记</h2>
        <div class="header-deco-right"></div>
      </div>
      <p class="page-subtitle">SIGNIFICANT OTHER REGISTRATION</p>

      <div class="registration-form">
        <div class="form-border">
          <div class="corner corner-tl"></div>
          <div class="corner corner-tr"></div>
          <div class="corner corner-bl"></div>
          <div class="corner corner-br"></div>
        </div>

        <div class="form-scroll-container">
          <div class="form-content">
            <div class="person-list-section">
              <div class="list-title-box">
                <h3 class="list-title">人物列表</h3>
                <span class="person-count">{{ personList.length }}/5</span>
              </div>

              <div class="person-list">
                <button
                  v-for="(person, index) in personList"
                  :key="index"
                  type="button"
                  class="person-item"
                  :class="{ active: currentPersonIndex === index }"
                  @click="selectPerson(index)"
                  @mouseenter="soundManager.playHover()"
                >
                  <div class="person-avatar-mini">
                    <i class="fas fa-user"></i>
                  </div>

                  <div class="person-info-mini">
                    <div class="person-name-mini">{{ person.name || '未命名' }}</div>
                    <div class="person-relation-mini">{{ person.relationship || '未设关系' }}</div>
                  </div>

                  <span
                    v-if="personList.length > 1"
                    class="delete-btn"
                    @click.stop="deletePerson(index)"
                  >
                    <i class="fas fa-times"></i>
                  </span>
                </button>

                <button
                  type="button"
                  class="add-person-btn"
                  :disabled="personList.length >= 5"
                  @click="addNewPerson"
                  @mouseenter="personList.length < 5 && soundManager.playHover()"
                >
                  <i class="fas fa-plus"></i>
                  <span>新增重要之人</span>
                </button>
              </div>
            </div>

            <div class="form-fields">
              <div class="import-options">
                <button
                  type="button"
                  class="import-btn"
                  @click="importFromSave"
                  @mouseenter="soundManager.playHover()"
                >
                  从存档中选择
                </button>
                <button
                  type="button"
                  class="import-btn"
                  @click="importFromWorldBook"
                  @mouseenter="soundManager.playHover()"
                >
                  从世界书选择
                </button>
              </div>

              <div class="form-group">
                <label class="form-label">
                  <span class="label-icon"><i class="fas fa-signature"></i></span>
                  <span class="label-text">{{ npcFieldLabels.name }}</span>
                  <div class="label-tools">
                    <span class="label-en">NAME</span>
                    <button
                      type="button"
                      class="field-ai-btn"
                      :class="{ generating: isGenerating }"
                      :disabled="isGenerating"
                      title="AI 生成全部字段"
                      @click="generateAllFields"
                      @mouseenter="!isGenerating && soundManager.playHover()"
                    >
                      <i v-if="isGenerating" class="fas fa-spinner fa-spin"></i>
                      <i v-else class="fas fa-magic"></i>
                      <span>{{ isGenerating ? '生成中' : 'AI生成全部' }}</span>
                    </button>
                    <button
                      type="button"
                      class="field-edit-btn"
                      :disabled="isGenerating"
                      title="编辑 AI 生成提示词"
                      @click="editGeneratePromptTemplate"
                      @mouseenter="!isGenerating && soundManager.playHover()"
                    >
                      <i class="fas fa-pen"></i>
                    </button>
                  </div>
                </label>
                <div class="input-wrapper">
                  <input
                    type="text"
                    v-model="currentPerson.name"
                    placeholder="请输入重要之人名称..."
                    class="form-input"
                    maxlength="20"
                  />
                  <div class="input-line"></div>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">
                  <span class="label-icon"><i class="fas fa-hourglass-half"></i></span>
                  <span class="label-text">{{ npcFieldLabels.age }}</span>
                  <span class="label-en">AGE</span>
                </label>
                <div class="input-wrapper">
                  <input
                    type="number"
                    v-model="currentPerson.age"
                    placeholder="请输入年龄 (1-9999)..."
                    class="form-input"
                    min="1"
                    max="9999"
                    @input="validateAge"
                  />
                  <div class="input-line"></div>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">
                  <span class="label-icon"><i class="fas fa-venus-mars"></i></span>
                  <span class="label-text">{{ npcFieldLabels.gender }}</span>
                  <span class="label-en">GENDER</span>
                </label>
                <div class="gender-options">
                  <button
                    v-for="option in genderOptions"
                    :key="option.value"
                    type="button"
                    class="gender-btn"
                    :class="{ selected: currentPerson.gender === option.value }"
                    @click="selectGender(option.value)"
                    @mouseenter="soundManager.playHover()"
                  >
                    <i :class="option.icon"></i>
                    <span>{{ option.label }}</span>
                  </button>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">
                  <span class="label-icon"><i class="fas fa-link"></i></span>
                  <span class="label-text">与你的关系</span>
                  <span class="label-en">RELATIONSHIP</span>
                </label>
                <div class="input-wrapper">
                  <input
                    type="text"
                    v-model="currentPerson.relationship"
                    placeholder="例如：青梅竹马、宿敌、恩人..."
                    class="form-input"
                    maxlength="50"
                  />
                  <div class="input-line"></div>
                </div>
              </div>

              <div class="extended-fields-grid">
                <div class="form-group">
                  <label class="form-label">
                    <span class="label-icon"><i class="fas fa-dna"></i></span>
                    <span class="label-text">{{ npcFieldLabels.race }}</span>
                    <span class="label-en">RACE</span>
                  </label>
                  <div class="input-wrapper">
                    <input
                      type="text"
                      v-model="currentPerson.race"
                      placeholder="例如：人类、龙裔、狐妖..."
                      class="form-input"
                    />
                    <div class="input-line"></div>
                  </div>
                </div>

                <div class="form-group">
                  <label class="form-label">
                    <span class="label-icon"><i class="fas fa-id-badge"></i></span>
                    <span class="label-text">{{ npcFieldLabels.job }}</span>
                    <span class="label-en">IDENTITY</span>
                  </label>
                  <div class="input-wrapper">
                    <input
                      type="text"
                      v-model="currentPerson.job"
                      placeholder="例如：猎户、祭司、流浪剑士..."
                      class="form-input"
                    />
                    <div class="input-line"></div>
                  </div>
                </div>

                <div class="form-group">
                  <label class="form-label">
                    <span class="label-icon"><i class="fas fa-layer-group"></i></span>
                    <span class="label-text">{{ npcFieldLabels.level }}</span>
                    <span class="label-en">LEVEL</span>
                  </label>
                  <div class="input-wrapper">
                    <input
                      type="text"
                      v-model="currentPerson.level"
                      placeholder="例如：3、炼气一层..."
                      class="form-input"
                    />
                    <div class="input-line"></div>
                  </div>
                </div>

                <div class="form-group">
                  <label class="form-label">
                    <span class="label-icon"><i class="fas fa-medal"></i></span>
                    <span class="label-text">{{ npcFieldLabels.adventureRank }}</span>
                    <span class="label-en">RANK</span>
                  </label>
                  <div class="input-wrapper">
                    <input
                      type="text"
                      v-model="currentPerson.adventureRank"
                      placeholder="例如：青铜、筑基期..."
                      class="form-input"
                    />
                    <div class="input-line"></div>
                  </div>
                </div>

                <div class="form-group">
                  <label class="form-label">
                    <span class="label-icon"><i class="fas fa-theater-masks"></i></span>
                    <span class="label-text">{{ npcFieldLabels.personality }}</span>
                    <span class="label-en">PERSONALITY</span>
                  </label>
                  <div class="textarea-wrapper compact-textarea-wrapper">
                    <textarea
                      v-model="currentPerson.personality"
                      placeholder="例如：精明、多疑、护短..."
                      class="form-textarea compact-textarea"
                    ></textarea>
                  </div>
                </div>

                <div class="form-group">
                  <label class="form-label">
                    <span class="label-icon"><i class="fas fa-eye"></i></span>
                    <span class="label-text">{{ npcFieldLabels.appearance }}</span>
                    <span class="label-en">APPEARANCE</span>
                  </label>
                  <div class="textarea-wrapper compact-textarea-wrapper">
                    <textarea
                      v-model="currentPerson.appearance"
                      placeholder="描述稳定外貌特征..."
                      class="form-textarea compact-textarea"
                    ></textarea>
                  </div>
                </div>

                <div class="form-group form-group-full">
                  <label class="form-label">
                    <span class="label-icon"><i class="fas fa-tshirt"></i></span>
                    <span class="label-text">{{ npcFieldLabels.clothing }}</span>
                    <span class="label-en">CLOTHING</span>
                  </label>
                  <div class="textarea-wrapper compact-textarea-wrapper">
                    <textarea
                      v-model="currentPerson.clothing"
                      placeholder="描述当前穿着打扮..."
                      class="form-textarea compact-textarea"
                    ></textarea>
                  </div>
                </div>

                <div class="form-group form-group-full">
                  <label class="form-label">
                    <span class="label-icon"><i class="fas fa-running"></i></span>
                    <span class="label-text">{{ npcFieldLabels.currentAction }}</span>
                    <span class="label-en">ACTION</span>
                  </label>
                  <div class="textarea-wrapper compact-textarea-wrapper">
                    <textarea
                      v-model="currentPerson.currentAction"
                      placeholder="例如：巡逻、养伤、潜伏..."
                      class="form-textarea compact-textarea"
                    ></textarea>
                  </div>
                </div>

                <div class="form-group form-group-full">
                  <label class="form-label">
                    <span class="label-icon"><i class="fas fa-flag"></i></span>
                    <span class="label-text">{{ npcFieldLabels.shortTermGoal }}</span>
                    <span class="label-en">SHORT GOAL</span>
                  </label>
                  <div class="textarea-wrapper compact-textarea-wrapper">
                    <textarea
                      v-model="currentPerson.shortTermGoal"
                      placeholder="例如：追回失物、寻找线索..."
                      class="form-textarea compact-textarea"
                    ></textarea>
                  </div>
                </div>

                <div class="form-group form-group-full">
                  <label class="form-label">
                    <span class="label-icon"><i class="fas fa-crown"></i></span>
                    <span class="label-text">{{ npcFieldLabels.longTermGoal }}</span>
                    <span class="label-en">LONG GOAL</span>
                  </label>
                  <div class="textarea-wrapper compact-textarea-wrapper">
                    <textarea
                      v-model="currentPerson.longTermGoal"
                      placeholder="例如：复兴家族、成为教团执事..."
                      class="form-textarea compact-textarea"
                    ></textarea>
                  </div>
                </div>

                <div class="form-group form-group-full">
                  <label class="form-label">
                    <span class="label-icon"><i class="fas fa-brain"></i></span>
                    <span class="label-text">{{ npcFieldLabels.thoughts }}</span>
                    <span class="label-en">THOUGHTS</span>
                  </label>
                  <div class="textarea-wrapper compact-textarea-wrapper">
                    <textarea
                      v-model="currentPerson.thoughts"
                      placeholder="描述TA当前最真实的心理活动..."
                      class="form-textarea compact-textarea"
                    ></textarea>
                  </div>
                </div>

                <div class="form-group form-group-full">
                  <label class="form-label">
                    <span class="label-icon"><i class="fas fa-heart"></i></span>
                    <span class="label-text">{{ npcFieldLabels.sexualExperience }}</span>
                    <span class="label-en">SECRET</span>
                  </label>
                  <div class="textarea-wrapper compact-textarea-wrapper">
                    <textarea
                      v-model="currentPerson.sexualExperience"
                      placeholder="可选填写；如无需要可留空。"
                      class="form-textarea compact-textarea"
                    ></textarea>
                  </div>
                </div>
              </div>

              <div class="form-group form-group-large">
                <label class="form-label">
                  <span class="label-icon"><i class="fas fa-scroll"></i></span>
                  <span class="label-text">{{ npcFieldLabels.background }}</span>
                  <span class="label-en">BACKGROUND</span>
                </label>

                <div class="textarea-wrapper">
                  <textarea
                    v-model="currentPerson.background"
                    placeholder="描述他们的背景、性格、特长，以及你们之间发生的深刻故事..."
                    class="form-textarea"
                    :style="{ height: backgroundHeight + 'px' }"
                  ></textarea>

                  <div class="resize-handle" @mousedown.prevent="startResize" @touchstart.prevent="startResize">
                    <i class="fas fa-chevron-down"></i>
                  </div>

                  <span class="char-count">{{ currentPerson.background.length }}</span>
                </div>
              </div>
            </div>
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
          <span>返回</span>
        </button>

        <button
          type="button"
          class="action-btn skip-btn"
          @click="handleSkip"
          @mouseenter="soundManager.playHover()"
        >
          <span>跳过</span>
        </button>

        <button
          type="button"
          class="action-btn confirm-btn"
          :class="{ disabled: !isFormValid }"
          @click="handleConfirm"
          @mouseenter="isFormValid && soundManager.playHover()"
        >
          <span>下一步</span>
          <i class="fas fa-arrow-right"></i>
        </button>
      </div>
    </div>

    <!-- Selection Modal -->
    <Transition name="fade">
      <div v-if="selectionModal.visible" class="selection-modal-overlay" @click="closeSelectionModal">
        <div class="selection-modal" @click.stop>
          <div class="modal-border">
            <div class="corner corner-tl"></div>
            <div class="corner corner-tr"></div>
            <div class="corner corner-bl"></div>
            <div class="corner corner-br"></div>
          </div>
          <div class="modal-header">
            <h3>{{ selectionModal.title }}</h3>
            <button class="close-btn" @click="closeSelectionModal" @mouseenter="soundManager.playHover()">
              <i class="fas fa-times"></i>
            </button>
          </div>
          <div class="modal-body custom-scroll">
            <button
              v-for="(item, index) in selectionModal.items"
              :key="index"
              class="selection-item"
              @click="selectItem(index)"
              @mouseenter="soundManager.playHover()"
            >
              <span class="item-index">{{ index + 1 }}.</span>
              <span class="item-content">{{ selectionModal.formatter(item, index) }}</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { soundManager } from '../utils/sound'
import { useAppStore } from '../stores/appStore'
import { useDialog } from '../composables/useDialog'
import { useApi } from '../composables/useApi'
import { db } from '../utils/db'
import { getDlcVariableDisplayName } from '../utils/dlc-variable-design'
import startBg from '../assets/start_bg.jpg'

const store = useAppStore()
const dialog = useDialog()
const { callAI } = useApi()

const selectionModal = ref({
  visible: false,
  title: '',
  items: [],
  formatter: null,
  resolve: null
})

function resetSelectionModalState() {
  selectionModal.value = {
    visible: false,
    title: '',
    items: [],
    formatter: null,
    resolve: null
  }
}

function closeSelectionModal() {
  const resolve = selectionModal.value.resolve
  resetSelectionModalState()
  resolve?.(null)
}

function selectItem(index) {
  const item = selectionModal.value.items[index]
  const resolve = selectionModal.value.resolve
  soundManager.playClick()
  resetSelectionModalState()
  resolve?.(item)
}

const props = defineProps({
  initialData: {
    type: Object,
    default: null
  },
  dlcVariableDesign: {
    type: [Object, Array],
    default: undefined
  }
})

const resolvedDlcVariableDesign = computed(() => (
  props.dlcVariableDesign !== undefined
    ? props.dlcVariableDesign
    : (store.config?.variableSystem?.dlcVariableDesign || null)
))

function getNpcFieldLabel(relativePath = '', fallback = '') {
  return getDlcVariableDisplayName(
    resolvedDlcVariableDesign.value,
    `/npcs/[NPC_ID]/${relativePath}`,
    fallback
  ) || fallback
}

const npcFieldLabels = computed(() => ({
  name: getNpcFieldLabel('姓名', '姓名'),
  age: getNpcFieldLabel('年龄', '年龄'),
  gender: getNpcFieldLabel('性别', '性别'),
  race: getNpcFieldLabel('种族', '种族 / 血脉'),
  job: getNpcFieldLabel('职业', '身份 / 职业'),
  level: getNpcFieldLabel('等级', '等级 / 层数'),
  adventureRank: getNpcFieldLabel('冒险等级', '当前境界 / 冒险等级'),
  personality: getNpcFieldLabel('性格', '性格'),
  appearance: getNpcFieldLabel('外貌', '外貌'),
  clothing: getNpcFieldLabel('穿着', '穿着'),
  currentAction: getNpcFieldLabel('当前行动', '当前行动'),
  shortTermGoal: getNpcFieldLabel('短期目标', '短期目标'),
  longTermGoal: getNpcFieldLabel('长期目标', '长期目标'),
  thoughts: getNpcFieldLabel('内心想法', '内心想法'),
  sexualExperience: getNpcFieldLabel('性经验', '性经验'),
  background: getNpcFieldLabel('背景', '详细设定')
}))

const emit = defineEmits(['back', 'confirm', 'skip'])

function createEmptyPerson() {
  return {
    name: '',
    gender: '',
    age: 18,
    relationship: '',
    race: '',
    job: '',
    level: '',
    adventureRank: '',
    personality: '',
    appearance: '',
    clothing: '',
    currentAction: '',
    shortTermGoal: '',
    longTermGoal: '',
    thoughts: '',
    sexualExperience: '',
    background: '',
    category: '重点',
    portraitId: '',
    portraitData: '',
    HP: '100/100',
    MP: '100/100'
  }
}

function normalizePerson(input = null) {
  return {
    ...createEmptyPerson(),
    ...(input && typeof input === 'object' ? JSON.parse(JSON.stringify(input)) : {})
  }
}

function buildInitialList(initialData = null) {
  if (Array.isArray(initialData?.list) && initialData.list.length > 0) {
    return initialData.list.map(item => normalizePerson(item))
  }
  if (initialData && typeof initialData === 'object' && (
    initialData.name ||
    initialData.gender ||
    initialData.relationship ||
    initialData.background
  )) {
    return [normalizePerson(initialData)]
  }
  return [createEmptyPerson()]
}

const personList = ref(buildInitialList(props.initialData))
const currentPersonIndex = ref(0)

const currentPerson = computed(() => {
  if (!personList.value.length) {
    personList.value.push(createEmptyPerson())
    currentPersonIndex.value = 0
  }
  return personList.value[currentPersonIndex.value] || personList.value[0]
})

const isGenerating = ref(false)
const backgroundHeight = ref(120)
const isResizing = ref(false)
const startY = ref(0)
const startHeight = ref(0)

const genderOptions = [
  { value: 'male', label: '男', icon: 'fas fa-mars' },
  { value: 'female', label: '女', icon: 'fas fa-venus' },
  { value: 'other', label: '其他', icon: 'fas fa-genderless' }
]

const isFormValid = computed(() => {
  return personList.value.some(person =>
    String(person.name || '').trim().length > 0 &&
    String(person.gender || '').trim().length > 0 &&
    String(person.relationship || '').trim().length > 0
  )
})

function selectPerson(index) {
  currentPersonIndex.value = index
  soundManager.playClick()
}

function addNewPerson() {
  if (personList.value.length >= 5) {
    dialog.alert('最多只能登记 5 位重要之人哦。')
    return
  }
  personList.value.push(createEmptyPerson())
  currentPersonIndex.value = personList.value.length - 1
  soundManager.playClick()
}

async function deletePerson(index) {
  if (personList.value.length <= 1) return
  const confirmed = await dialog.confirm('确定要删除这位重要之人吗？')
  if (!confirmed) return

  personList.value.splice(index, 1)
  if (!personList.value.length) {
    personList.value.push(createEmptyPerson())
    currentPersonIndex.value = 0
  } else if (currentPersonIndex.value >= personList.value.length) {
    currentPersonIndex.value = personList.value.length - 1
  }
  soundManager.playClick()
}

function startResize(e) {
  isResizing.value = true
  startY.value = e.type.includes('touch') ? e.touches[0].clientY : e.clientY
  startHeight.value = backgroundHeight.value

  window.addEventListener('mousemove', onResize)
  window.addEventListener('mouseup', stopResize)
  window.addEventListener('touchmove', onResize)
  window.addEventListener('touchend', stopResize)

  soundManager.playDragStart()
}

function onResize(e) {
  if (!isResizing.value) return

  const clientY = e.type.includes('touch') ? e.touches[0].clientY : e.clientY
  const deltaY = clientY - startY.value
  backgroundHeight.value = Math.max(80, Math.min(400, startHeight.value + deltaY))
}

function stopResize() {
  if (!isResizing.value) return
  isResizing.value = false
  soundManager.playDragEnd()
  window.removeEventListener('mousemove', onResize)
  window.removeEventListener('mouseup', stopResize)
  window.removeEventListener('touchmove', onResize)
  window.removeEventListener('touchend', stopResize)
}

onBeforeUnmount(() => {
  window.removeEventListener('mousemove', onResize)
  window.removeEventListener('mouseup', stopResize)
  window.removeEventListener('touchmove', onResize)
  window.removeEventListener('touchend', stopResize)
})

function validateAge() {
  let val = parseInt(currentPerson.value.age, 10)
  if (Number.isNaN(val)) val = 18
  if (val < 1) val = 1
  if (val > 9999) val = 9999
  currentPerson.value.age = val
}

function selectGender(value) {
  if (currentPerson.value.gender === value) return
  currentPerson.value.gender = value
  soundManager.playClick()
}

function mapGenderToForm(value = '') {
  const raw = String(value ?? '').trim().toLowerCase()
  if (['male', '男', '男性', 'm'].includes(raw)) return 'male'
  if (['female', '女', '女性', 'f'].includes(raw)) return 'female'
  if (['other', '其他', '未知', 'unknown'].includes(raw)) return 'other'
  return ''
}

function clampImportedAge(value, fallback = 18) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return fallback
  return Math.max(1, Math.min(9999, Math.round(numeric)))
}

function getFirstFilledValue(source = {}, keys = []) {
  for (const key of keys) {
    const value = source?.[key]
    if (value === undefined || value === null) continue
    const text = String(value).trim()
    if (text) return text
  }
  return ''
}

function buildNpcBackground(source = {}) {
  const chronicles = Array.isArray(source?.人物事迹)
    ? source.人物事迹.map(item => String(item ?? '').trim()).filter(Boolean).join('；')
    : ''

  return [
    getFirstFilledValue(source, ['身份背景', '背景', 'background']),
    getFirstFilledValue(source, ['性格', 'personality']),
    getFirstFilledValue(source, ['外貌', 'appearance']),
    chronicles ? `人物事迹：${chronicles}` : ''
  ].filter(Boolean).join('\n')
}

function extractFieldFromText(text = '', patterns = []) {
  const safeText = String(text ?? '')
  for (const pattern of patterns) {
    const match = safeText.match(pattern)
    if (match?.[1]) return String(match[1]).trim()
  }
  return ''
}

async function resolveImportedPortrait(portraitId = '', fallbackData = '') {
  const safeId = String(portraitId ?? '').trim()
  const safeData = String(fallbackData ?? '').trim()

  if (safeData) {
    return {
      portraitId: safeId,
      portraitData: safeData
    }
  }

  if (!safeId) {
    return {
      portraitId: '',
      portraitData: ''
    }
  }

  try {
    const imageRecord = await db.getImage(safeId)
    return {
      portraitId: safeId,
      portraitData: typeof imageRecord?.data === 'string' ? imageRecord.data : ''
    }
  } catch (error) {
    console.warn('[SignificantOtherRegistration] 读取导入肖像失败:', error)
    return {
      portraitId: safeId,
      portraitData: ''
    }
  }
}

function promptSelectIndex(title = '', items = [], formatter = null) {
  if (!Array.isArray(items) || !items.length) return Promise.resolve(null)

  const normalizedFormatter = typeof formatter === 'function'
    ? formatter
    : (item) => String(item ?? '')

  return new Promise((resolve) => {
    if (selectionModal.value.visible && typeof selectionModal.value.resolve === 'function') {
      selectionModal.value.resolve(null)
    }

    selectionModal.value = {
      visible: true,
      title,
      items,
      formatter: normalizedFormatter,
      resolve
    }
  })
}

async function applyImportedPerson(person = {}, sourceLabel = '') {
  const portrait = await resolveImportedPortrait(person.portraitId, person.portraitData)
  const targetPerson = currentPerson.value

  targetPerson.name = String(person.name ?? targetPerson.name ?? '').trim().slice(0, 20)
  targetPerson.gender = person.gender || targetPerson.gender || ''
  targetPerson.age = clampImportedAge(person.age, targetPerson.age || 18)
  targetPerson.relationship = String(person.relationship ?? targetPerson.relationship ?? '重要之人').trim().slice(0, 50)
  targetPerson.race = String(person.race ?? targetPerson.race ?? '').trim()
  targetPerson.job = String(person.job ?? targetPerson.job ?? '').trim()
  targetPerson.level = String(person.level ?? targetPerson.level ?? '').trim()
  targetPerson.adventureRank = String(person.adventureRank ?? targetPerson.adventureRank ?? '').trim()
  targetPerson.personality = String(person.personality ?? targetPerson.personality ?? '').trim()
  targetPerson.appearance = String(person.appearance ?? targetPerson.appearance ?? '').trim()
  targetPerson.clothing = String(person.clothing ?? targetPerson.clothing ?? '').trim()
  targetPerson.currentAction = String(person.currentAction ?? targetPerson.currentAction ?? '').trim()
  targetPerson.shortTermGoal = String(person.shortTermGoal ?? targetPerson.shortTermGoal ?? '').trim()
  targetPerson.longTermGoal = String(person.longTermGoal ?? targetPerson.longTermGoal ?? '').trim()
  targetPerson.thoughts = String(person.thoughts ?? targetPerson.thoughts ?? '').trim()
  targetPerson.sexualExperience = String(person.sexualExperience ?? targetPerson.sexualExperience ?? '').trim()
  targetPerson.background = String(person.background ?? targetPerson.background ?? '').trim()
  targetPerson.category = String(person.category ?? targetPerson.category ?? '重点').trim() || '重点'
  targetPerson.portraitId = portrait.portraitId || targetPerson.portraitId
  targetPerson.portraitData = portrait.portraitData || targetPerson.portraitData

  soundManager.playSuccess()
  await dialog.alert(`已从${sourceLabel}导入「${targetPerson.name || '重要之人'}」`)
}

function buildSaveNpcCandidates(saveData = null) {
  const globalVars = Array.isArray(saveData?.gameGlobalVars) ? saveData.gameGlobalVars : []
  const stateSnapshot =
    globalVars.find(item => item?.name === 'variableSystemState')?.value ||
    globalVars.find(item => item?.name === 'initialSnapshot')?.value ||
    null

  const npcMap = stateSnapshot?.npcs && typeof stateSnapshot.npcs === 'object'
    ? stateSnapshot.npcs
    : {}

  return Object.entries(npcMap)
    .map(([id, npc], index) => ({
      id,
      name: getFirstFilledValue(npc, ['姓名', 'name']) || `未命名人物${index + 1}`,
      gender: mapGenderToForm(getFirstFilledValue(npc, ['性别', 'gender'])),
      age: clampImportedAge(npc?.年龄 ?? npc?.age, 18),
      relationship: getFirstFilledValue(npc, ['关系', 'relationship', '与主角关系']),
      race: getFirstFilledValue(npc, ['种族', 'race']),
      job: getFirstFilledValue(npc, ['职业', 'job']),
      level: getFirstFilledValue(npc, ['等级', 'level']),
      adventureRank: getFirstFilledValue(npc, ['冒险等级', 'adventureRank']),
      personality: getFirstFilledValue(npc, ['性格', 'personality']),
      appearance: getFirstFilledValue(npc, ['外貌', 'appearance']),
      clothing: getFirstFilledValue(npc, ['穿着', 'clothing', 'outfit']),
      currentAction: getFirstFilledValue(npc, ['当前行动', 'currentAction']),
      shortTermGoal: getFirstFilledValue(npc, ['短期目标', 'shortTermGoal']),
      longTermGoal: getFirstFilledValue(npc, ['长期目标', 'longTermGoal']),
      thoughts: getFirstFilledValue(npc, ['内心想法', 'thoughts', 'innerThoughts']),
      sexualExperience: getFirstFilledValue(npc, ['性经验', 'sexualExperience']),
      background: buildNpcBackground(npc) || '暂无详细设定',
      portraitId: getFirstFilledValue(npc, ['头像ID', 'portraitId']),
      portraitData: getFirstFilledValue(npc, ['portraitUrl', 'portraitData', '头像URL']),
      category: getFirstFilledValue(npc, ['人物分类', 'category']) || '重点',
      HP: '100/100',
      MP: '100/100'
    }))
    .filter(item => String(item.name || '').trim())
}

function normalizeWorldBookKeyList(value) {
  if (Array.isArray(value)) {
    return value.map(item => String(item ?? '').trim()).filter(Boolean)
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n|[,，|｜]/)
      .map(item => item.trim())
      .filter(Boolean)
  }
  return []
}

function getWorldBookEntryPositionLabel(position) {
  const numericPosition = Number(position)
  if (numericPosition === 0) return '角色卡前'
  if (numericPosition === 1) return '角色卡后'
  if (numericPosition === 4) return '@Depth'
  return `未知位置(${position ?? '-'})`
}

function buildWorldBookEntryBackground(entry = {}) {
  const content = String(entry?.content ?? '').trim()
  const comment = String(entry?.comment || '').trim()
  return content || comment || '暂无详细设定'
}

function buildWorldBookCandidates(pack = null) {
  const entries = Array.isArray(pack?.entries) ? pack.entries : []

  return entries
    .map((entry, index) => {
      const content = String(entry?.content ?? '').trim()
      const comment = String(entry?.comment ?? '').trim()
      const primaryKeys = normalizeWorldBookKeyList(entry?.keys ?? entry?.key)

      return {
        uid: String(entry?.uid || `entry_${index}`),
        name: extractFieldFromText(content, [
          /姓名[：:]\s*([^\n，,]+)/,
          /名字[：:]\s*([^\n，,]+)/
        ]) || comment || `世界书条目${index + 1}`,
        gender: mapGenderToForm(extractFieldFromText(content, [
          /性别[：:]\s*([^\n，,]+)/,
          /性別[：:]\s*([^\n，,]+)/
        ])),
        age: clampImportedAge(extractFieldFromText(content, [
          /年龄[：:]\s*(\d{1,4})/,
          /年齢[：:]\s*(\d{1,4})/
        ]), 18),
        relationship: extractFieldFromText(content, [
          /与主角(?:的)?关系[：:]\s*([^\n]+)/,
          /关系[：:]\s*([^\n]+)/
        ]),
        race: extractFieldFromText(content, [
          /种族[：:]\s*([^\n]+)/,
          /血脉[：:]\s*([^\n]+)/
        ]),
        job: extractFieldFromText(content, [
          /职业[：:]\s*([^\n]+)/,
          /身份[：:]\s*([^\n]+)/
        ]),
        level: extractFieldFromText(content, [
          /等级[：:]\s*([^\n]+)/,
          /境界层数[：:]\s*([^\n]+)/
        ]),
        adventureRank: extractFieldFromText(content, [
          /冒险等级[：:]\s*([^\n]+)/,
          /当前境界[：:]\s*([^\n]+)/
        ]),
        personality: extractFieldFromText(content, [/性格[：:]\s*([^\n]+)/]),
        appearance: extractFieldFromText(content, [/外貌[：:]\s*([^\n]+)/]),
        clothing: extractFieldFromText(content, [/穿着[：:]\s*([^\n]+)/, /衣着[：:]\s*([^\n]+)/, /服饰[：:]\s*([^\n]+)/]),
        currentAction: extractFieldFromText(content, [/当前行动[：:]\s*([^\n]+)/]),
        shortTermGoal: extractFieldFromText(content, [/短期目标[：:]\s*([^\n]+)/]),
        longTermGoal: extractFieldFromText(content, [/长期目标[：:]\s*([^\n]+)/]),
        thoughts: extractFieldFromText(content, [/内心想法[：:]\s*([^\n]+)/]),
        sexualExperience: extractFieldFromText(content, [/性经验[：:]\s*([^\n]+)/]),
        background: buildWorldBookEntryBackground(entry),
        portraitId: '',
        portraitData: '',
        category: '重点',
        keysText: primaryKeys.join('、'),
        HP: '100/100',
        MP: '100/100'
      }
    })
    .filter(item => String(item.name || '').trim())
}

function parseGeneratedPersonJson(text = '') {
  let cleanText = String(text ?? '').trim()
  cleanText = cleanText.replace(/```json\s*|\s*```/gi, '').trim()

  const firstBrace = cleanText.indexOf('{')
  const lastBrace = cleanText.lastIndexOf('}')
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleanText = cleanText.slice(firstBrace, lastBrace + 1)
  }

  return JSON.parse(cleanText)
}

function getDefaultGenerateAllFieldsPromptTemplate() {
  return `请为重要之人补全并整理全部结构化字段。
必须返回纯 JSON，不要使用 Markdown 代码块，不要写解释文字。

【当前已知信息】
- {{nameLabel}}：{{name}}
- {{ageLabel}}：{{age}}
- {{genderLabel}}：{{gender}}
- {{relationshipLabel}}：{{relationship}}
- {{raceLabel}}：{{race}}
- {{jobLabel}}：{{job}}
- {{levelLabel}}：{{level}}
- {{rankLabel}}：{{adventureRank}}
- {{personalityLabel}}：{{personality}}
- {{appearanceLabel}}：{{appearance}}
- {{clothingLabel}}：{{clothing}}
- {{currentActionLabel}}：{{currentAction}}
- {{shortTermGoalLabel}}：{{shortTermGoal}}
- {{longTermGoalLabel}}：{{longTermGoal}}
- {{thoughtsLabel}}：{{thoughts}}
- {{sexualExperienceLabel}}：{{sexualExperience}}
- {{backgroundLabel}}：{{background}}

【生成要求】
1. 尽量补全全部字段，除非确实不适合，否则不要输出“未知 / 无 / 待定 / 普通 / 随便”之类的空泛占位词。
2. 优先补全：{{raceLabel}}、{{jobLabel}}、{{levelLabel}}、{{rankLabel}}。
3. {{personalityLabel}}、{{appearanceLabel}}、{{clothingLabel}}、{{currentActionLabel}}、{{shortTermGoalLabel}}、{{longTermGoalLabel}}、{{thoughtsLabel}} 必须互相一致，并与 {{backgroundLabel}} 匹配。
4. {{backgroundLabel}} 要整合前面所有字段，形成完整人物设定。
5. gender 只能返回 male / female / other。
6. age 返回 1-9999 的整数。
7. name 尽量控制在 20 字以内，relationship 控制在 50 字以内。
8. {{sexualExperienceLabel}} 字段如无明确必要可返回空字符串，不要写露骨描写。

严格输出：
{
  "{{nameKey}}": "",
  "{{ageKey}}": 18,
  "{{genderKey}}": "male",
  "{{relationshipKey}}": "",
  "{{raceKey}}": "",
  "{{jobKey}}": "",
  "{{levelKey}}": "",
  "{{rankKey}}": "",
  "{{personalityKey}}": "",
  "{{appearanceKey}}": "",
  "{{clothingKey}}": "",
  "{{currentActionKey}}": "",
  "{{shortTermGoalKey}}": "",
  "{{longTermGoalKey}}": "",
  "{{thoughtsKey}}": "",
  "{{sexualExperienceKey}}": "",
  "{{backgroundKey}}": ""
}`
}

const generatePromptTemplate = ref(getDefaultGenerateAllFieldsPromptTemplate())

function buildGeneratePromptVariables() {
  const person = currentPerson.value
  const labels = npcFieldLabels.value
  const genderText =
    person.gender === 'male'
      ? '男'
      : person.gender === 'female'
        ? '女'
        : person.gender === 'other'
          ? '其他'
          : '未知'

  return {
    nameKey: labels.name,
    ageKey: labels.age,
    genderKey: labels.gender,
    relationshipKey: '关系',
    raceKey: labels.race,
    jobKey: labels.job,
    levelKey: labels.level,
    rankKey: labels.adventureRank,
    personalityKey: labels.personality,
    appearanceKey: labels.appearance,
    clothingKey: labels.clothing,
    currentActionKey: labels.currentAction,
    shortTermGoalKey: labels.shortTermGoal,
    longTermGoalKey: labels.longTermGoal,
    thoughtsKey: labels.thoughts,
    sexualExperienceKey: labels.sexualExperience,
    backgroundKey: labels.background,
    nameLabel: labels.name,
    ageLabel: labels.age,
    genderLabel: labels.gender,
    relationshipLabel: '关系',
    raceLabel: labels.race,
    jobLabel: labels.job,
    levelLabel: labels.level,
    rankLabel: labels.adventureRank,
    personalityLabel: labels.personality,
    appearanceLabel: labels.appearance,
    clothingLabel: labels.clothing,
    currentActionLabel: labels.currentAction,
    shortTermGoalLabel: labels.shortTermGoal,
    longTermGoalLabel: labels.longTermGoal,
    thoughtsLabel: labels.thoughts,
    sexualExperienceLabel: labels.sexualExperience,
    backgroundLabel: labels.background,
    name: person.name || '（可由你补全）',
    age: String(person.age || 18),
    gender: genderText,
    relationship: person.relationship || '重要之人',
    race: person.race || '（待补全）',
    job: person.job || '（待补全）',
    level: person.level || '（待补全）',
    adventureRank: person.adventureRank || '（待补全）',
    personality: person.personality || '（待补全）',
    appearance: person.appearance || '（待补全）',
    clothing: person.clothing || '（待补全）',
    currentAction: person.currentAction || '（待补全）',
    shortTermGoal: person.shortTermGoal || '（待补全）',
    longTermGoal: person.longTermGoal || '（待补全）',
    thoughts: person.thoughts || '（待补全）',
    sexualExperience: person.sexualExperience || '（可留空）',
    background: person.background || '（待补全）'
  }
}

function renderGeneratePromptTemplate(template = '', variables = {}) {
  let result = String(template || '')
  Object.entries(variables).forEach(([key, value]) => {
    result = result.replaceAll(`{{${key}}}`, String(value ?? ''))
  })
  return result
}

function getGeneratedPromptValue(parsed = {}, dynamicKey = '', fallbackKeys = []) {
  const source = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  const candidates = [dynamicKey, ...fallbackKeys]
    .map(key => String(key ?? '').trim())
    .filter(Boolean)

  for (const key of candidates) {
    if (!Object.prototype.hasOwnProperty.call(source, key)) continue
    const value = source[key]
    if (value === undefined || value === null) continue
    if (typeof value === 'string' && !value.trim()) continue
    return value
  }

  return undefined
}

function buildForcedKnownPersonContext(variables = buildGeneratePromptVariables()) {
  const fieldEntries = [
    [variables.nameLabel, variables.name],
    [variables.ageLabel, variables.age],
    [variables.genderLabel, variables.gender],
    [variables.relationshipLabel, variables.relationship],
    [variables.raceLabel, variables.race],
    [variables.jobLabel, variables.job],
    [variables.levelLabel, variables.level],
    [variables.rankLabel, variables.adventureRank],
    [variables.personalityLabel, variables.personality],
    [variables.appearanceLabel, variables.appearance],
    [variables.clothingLabel, variables.clothing],
    [variables.currentActionLabel, variables.currentAction],
    [variables.shortTermGoalLabel, variables.shortTermGoal],
    [variables.longTermGoalLabel, variables.longTermGoal],
    [variables.thoughtsLabel, variables.thoughts],
    [variables.sexualExperienceLabel, variables.sexualExperience],
    [variables.backgroundLabel, variables.background]
  ].filter(([, value]) => {
    const text = String(value ?? '').trim()
    return text && !['（待补全）', '（可留空）'].includes(text)
  })

  if (!fieldEntries.length) return ''

  return [
    '【系统强制补充上下文】',
    '以下字段是用户已经手动填写或已从存档/世界书导入的信息。你必须优先保留这些已知事实，只补充缺失内容；除非存在明显冲突，否则不要改写这些字段的核心含义：',
    ...fieldEntries.map(([label, value]) => `- ${label}：${value}`)
  ].join('\n')
}

function buildForcedOutputSchemaBlock(variables = buildGeneratePromptVariables()) {
  return [
    '【系统强制返回键名】',
    '你返回的 JSON 必须严格使用以下键名，不允许换成其它默认英文字段或自定义别名，并且只返回一个 JSON 对象：',
    '{',
    `  "${variables.nameKey}": "",`,
    `  "${variables.ageKey}": 18,`,
    `  "${variables.genderKey}": "male",`,
    `  "${variables.relationshipKey}": "",`,
    `  "${variables.raceKey}": "",`,
    `  "${variables.jobKey}": "",`,
    `  "${variables.levelKey}": "",`,
    `  "${variables.rankKey}": "",`,
    `  "${variables.personalityKey}": "",`,
    `  "${variables.appearanceKey}": "",`,
    `  "${variables.clothingKey}": "",`,
    `  "${variables.currentActionKey}": "",`,
    `  "${variables.shortTermGoalKey}": "",`,
    `  "${variables.longTermGoalKey}": "",`,
    `  "${variables.thoughtsKey}": "",`,
    `  "${variables.sexualExperienceKey}": "",`,
    `  "${variables.backgroundKey}": ""`,
    '}'
  ].join('\n')
}

async function editGeneratePromptTemplate() {
  soundManager.playClick()
  const nextTemplate = await dialog.prompt(
    '请编辑「AI生成全部」使用的提示词模板。\n\n可用占位符示例：{{nameLabel}}、{{name}}、{{raceLabel}}、{{race}}、{{backgroundLabel}}、{{background}}、{{nameKey}}、{{raceKey}}。\n注意：系统仍会在发送前自动附加“已填写信息”和“返回键名约束”，这里主要用于调整生成风格与补充要求。\n清空内容后将恢复默认模板。',
    generatePromptTemplate.value
  )

  if (nextTemplate === null) return

  const trimmed = String(nextTemplate).trim()
  generatePromptTemplate.value = trimmed || getDefaultGenerateAllFieldsPromptTemplate()
  soundManager.playSuccess()
}

function buildGenerateAllFieldsPrompt() {
  const variables = buildGeneratePromptVariables()
  const templatePrompt = renderGeneratePromptTemplate(generatePromptTemplate.value, variables)
  const forcedKnownContext = buildForcedKnownPersonContext(variables)
  const forcedOutputSchema = buildForcedOutputSchemaBlock(variables)

  return [
    templatePrompt,
    forcedKnownContext,
    forcedOutputSchema
  ].filter(Boolean).join('\n\n')
}

async function generateAllFields() {
  const apiConfig = store.currentApiConfig

  if (!apiConfig.key) {
    soundManager.playError()
    await dialog.alert('请先在设置中配置API密钥')
    return
  }

  if (!apiConfig.model) {
    soundManager.playError()
    await dialog.alert('请先在设置中配置模型')
    return
  }

  soundManager.playClick()
  isGenerating.value = true

  try {
    const prompt = buildGenerateAllFieldsPrompt()
    const callConfig = {
      ...apiConfig,
      skipPromptBuild: true,
      temperature: apiConfig.temperature !== undefined ? apiConfig.temperature : 0.7
    }

    const response = await callAI(callConfig, prompt)
    const parsed = parseGeneratedPersonJson(response?.content || response || '')
    const targetPerson = currentPerson.value
    const vars = buildGeneratePromptVariables()

    targetPerson.name = String(getGeneratedPromptValue(parsed, vars.nameKey, ['name']) ?? targetPerson.name ?? '').trim().slice(0, 20)
    targetPerson.gender = mapGenderToForm(getGeneratedPromptValue(parsed, vars.genderKey, ['gender']) ?? targetPerson.gender ?? '')
    targetPerson.age = clampImportedAge(getGeneratedPromptValue(parsed, vars.ageKey, ['age']), targetPerson.age || 18)
    targetPerson.relationship = String(getGeneratedPromptValue(parsed, vars.relationshipKey, ['relationship']) ?? targetPerson.relationship ?? '重要之人').trim().slice(0, 50)
    targetPerson.race = String(getGeneratedPromptValue(parsed, vars.raceKey, ['race']) ?? targetPerson.race ?? '').trim()
    targetPerson.job = String(getGeneratedPromptValue(parsed, vars.jobKey, ['job']) ?? targetPerson.job ?? '').trim()
    targetPerson.level = String(getGeneratedPromptValue(parsed, vars.levelKey, ['level']) ?? targetPerson.level ?? '').trim()
    targetPerson.adventureRank = String(getGeneratedPromptValue(parsed, vars.rankKey, ['adventureRank']) ?? targetPerson.adventureRank ?? '').trim()
    targetPerson.personality = String(getGeneratedPromptValue(parsed, vars.personalityKey, ['personality']) ?? targetPerson.personality ?? '').trim()
    targetPerson.appearance = String(getGeneratedPromptValue(parsed, vars.appearanceKey, ['appearance']) ?? targetPerson.appearance ?? '').trim()
    targetPerson.clothing = String(getGeneratedPromptValue(parsed, vars.clothingKey, ['clothing']) ?? targetPerson.clothing ?? '').trim()
    targetPerson.currentAction = String(getGeneratedPromptValue(parsed, vars.currentActionKey, ['currentAction']) ?? targetPerson.currentAction ?? '').trim()
    targetPerson.shortTermGoal = String(getGeneratedPromptValue(parsed, vars.shortTermGoalKey, ['shortTermGoal']) ?? targetPerson.shortTermGoal ?? '').trim()
    targetPerson.longTermGoal = String(getGeneratedPromptValue(parsed, vars.longTermGoalKey, ['longTermGoal']) ?? targetPerson.longTermGoal ?? '').trim()
    targetPerson.thoughts = String(getGeneratedPromptValue(parsed, vars.thoughtsKey, ['thoughts']) ?? targetPerson.thoughts ?? '').trim()
    targetPerson.sexualExperience = String(getGeneratedPromptValue(parsed, vars.sexualExperienceKey, ['sexualExperience']) ?? targetPerson.sexualExperience ?? '').trim()
    targetPerson.background = String(getGeneratedPromptValue(parsed, vars.backgroundKey, ['background']) ?? targetPerson.background ?? '').trim()

    soundManager.playSuccess()
  } catch (error) {
    console.error('AI生成重要之人全字段失败:', error)
    soundManager.playError()
    await dialog.alert(`生成失败: ${error.message || '返回格式无效'}`)
  } finally {
    isGenerating.value = false
  }
}

async function generateBackground() {
  await generateAllFields()
}

async function importFromSave() {
  soundManager.playClick()

  const saveList = Array.isArray(store.saves) ? store.saves : []
  if (!saveList.length) {
    await dialog.alert('暂无可用存档。')
    return
  }

  const selectedSave = await promptSelectIndex(
    '请选择要读取的存档',
    saveList,
    (item, index) => {
      const preview = String(item?.preview || '').trim()
      const previewText = preview ? ` | ${preview.slice(0, 28)}` : ''
      return `${item?.name || `存档${index + 1}`}${previewText}`
    }
  )
  if (!selectedSave) return

  try {
    const saveData = await db.getSave(selectedSave.id)
    const npcCandidates = buildSaveNpcCandidates(saveData)

    if (!npcCandidates.length) {
      await dialog.alert(`存档「${selectedSave.name || '未命名'}」中没有可导入的人物。`)
      return
    }

    const selectedNpc = await promptSelectIndex(
      `请选择要导入的人物（来源存档：${selectedSave.name || '未命名'}）`,
      npcCandidates,
      item => `${item.name}${item.category ? ` | 分类：${item.category}` : ''}${item.relationship ? ` | 关系：${item.relationship}` : ''}`
    )
    if (!selectedNpc) return

    await applyImportedPerson({
      ...selectedNpc,
      relationship: selectedNpc.relationship || currentPerson.value.relationship || '重要之人'
    }, `存档「${selectedSave.name || '未命名'}」`)
  } catch (error) {
    console.error('[SignificantOtherRegistration] 从存档导入失败:', error)
    soundManager.playError()
    await dialog.alert(`从存档导入失败：${error.message || '未知错误'}`)
  }
}

async function importFromWorldBook() {
  soundManager.playClick()

  try {
    const packs = await store.getWorldInfoPacks()
    if (!Array.isArray(packs) || !packs.length) {
      await dialog.alert('暂无可用世界书。')
      return
    }

    const activePackIds = typeof store.getCurrentWorldInfoPackIds === 'function'
      ? await store.getCurrentWorldInfoPackIds()
      : []

    const selectedPack = await promptSelectIndex(
      '请选择世界书包',
      packs,
      (item, index) => `${activePackIds.includes(item?.id) ? '[已启用] ' : ''}${item?.name || `世界书${index + 1}`} | ${Array.isArray(item?.entries) ? item.entries.length : 0} 条`
    )
    if (!selectedPack) return

    const entryCandidates = buildWorldBookCandidates(selectedPack)
    if (!entryCandidates.length) {
      await dialog.alert(`世界书「${selectedPack.name || '未命名'}」中没有可导入的条目。`)
      return
    }

    const selectedEntry = await promptSelectIndex(
      `请选择要导入的条目（来源世界书：${selectedPack.name || '未命名'}）`,
      entryCandidates,
      item => `${item.name}${item.keysText ? ` | 关键词：${item.keysText.slice(0, 24)}` : ''}`
    )
    if (!selectedEntry) return

    await applyImportedPerson({
      ...selectedEntry,
      relationship: selectedEntry.relationship || currentPerson.value.relationship || '重要之人'
    }, `世界书「${selectedPack.name || '未命名'}」`)
  } catch (error) {
    console.error('[SignificantOtherRegistration] 从世界书导入失败:', error)
    soundManager.playError()
    await dialog.alert(`从世界书导入失败：${error.message || '未知错误'}`)
  }
}

function getValidList() {
  return personList.value.filter(person =>
    String(person.name || '').trim().length > 0 &&
    String(person.gender || '').trim().length > 0 &&
    String(person.relationship || '').trim().length > 0
  )
}

function handleBack() {
  soundManager.playClick()
  const validList = getValidList()
  const first = validList[0] || createEmptyPerson()
  emit('back', {
    ...first,
    list: validList
  })
}

function handleSkip() {
  soundManager.playClick()
  emit('skip')
}

function handleConfirm() {
  if (!isFormValid.value) return
  soundManager.playClick()
  const validList = getValidList()
  const first = validList[0] || createEmptyPerson()
  emit('confirm', {
    ...first,
    list: validList
  })
}
</script>

<style scoped>
.selection-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 15, 26, 0.85);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 200;
}

.selection-modal {
  position: relative;
  width: 90%;
  max-width: 600px;
  max-height: 80vh;
  background: var(--bg-secondary);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  padding: 24px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
}

.modal-border {
  position: absolute;
  inset: 0;
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  pointer-events: none;
}

.selection-modal .modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--glass-border);
}

.selection-modal .modal-header h3 {
  margin: 0;
  color: var(--gold-primary);
  font-size: 18px;
  font-weight: 500;
}

.selection-modal .close-btn {
  background: none;
  border: none;
  color: var(--text-dim);
  font-size: 20px;
  cursor: pointer;
  padding: 4px;
  transition: all 0.3s;
}

.selection-modal .close-btn:hover {
  color: var(--gold-primary);
  transform: rotate(90deg);
}

.selection-modal .modal-body {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-right: 8px;
}

.selection-modal .modal-body::-webkit-scrollbar {
  width: 6px;
}

.selection-modal .modal-body::-webkit-scrollbar-thumb {
  background: var(--gold-glow);
  border-radius: 3px;
}

.selection-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  text-align: left;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 8px;
  padding: 16px;
  color: var(--text-primary);
  font-size: 15px;
  line-height: 1.5;
  cursor: pointer;
  transition: all 0.3s;
}

.selection-item:hover {
  background: rgba(212, 168, 83, 0.1);
  border-color: var(--gold-primary);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.selection-item .item-index {
  color: var(--gold-primary);
  font-weight: bold;
  font-family: monospace;
  font-size: 16px;
  flex-shrink: 0;
}

.selection-item .item-content {
  flex: 1;
  word-break: break-all;
}

.registration-screen {
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-dark: #9a7a3a;
  --gold-glow: rgba(212, 168, 83, 0.4);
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
  align-items: center;
  z-index: 100;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', sans-serif;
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
  max-width: 980px;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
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
  margin: 0 0 40px;
  opacity: 0.8;
}

.registration-form {
  position: relative;
  width: 100%;
  max-height: 70vh;
  background: var(--glass-bg);
  border-radius: 16px;
  padding: 32px;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  display: flex;
  flex-direction: column;
}

.form-scroll-container {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 8px;
  margin-right: -8px;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.form-scroll-container::-webkit-scrollbar {
  display: none;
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

.form-content {
  display: flex;
  gap: 28px;
}

.person-list-section {
  width: 210px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  flex-shrink: 0;
  border-right: 1px solid var(--glass-border);
  padding-right: 20px;
}

.list-title-box {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.list-title {
  font-size: 15px;
  color: var(--gold-primary);
  margin: 0;
  font-weight: 500;
  letter-spacing: 1px;
}

.person-count {
  font-size: 12px;
  color: var(--text-dim);
}

.person-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 460px;
  overflow-y: auto;
  padding-right: 4px;
}

.person-list::-webkit-scrollbar {
  width: 4px;
}

.person-list::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.4);
  border-radius: 4px;
}

.person-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: rgba(0, 0, 0, 0.24);
  border: 1px solid var(--glass-border);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.25s ease;
  text-align: left;
  color: inherit;
}

.person-item:hover {
  background: rgba(255, 255, 255, 0.05);
  border-color: rgba(212, 168, 83, 0.35);
}

.person-item.active {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.18) 0%, rgba(212, 168, 83, 0.06) 100%);
  border-color: var(--gold-primary);
  box-shadow: 0 0 0 1px rgba(212, 168, 83, 0.2);
}

.person-avatar-mini {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gold-light);
  flex-shrink: 0;
}

.person-info-mini {
  min-width: 0;
  flex: 1;
}

.person-name-mini {
  font-size: 13px;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.person-relation-mini {
  margin-top: 2px;
  font-size: 11px;
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.delete-btn {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: rgba(255, 0, 0, 0.18);
  color: #ff8d8d;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: all 0.2s ease;
}

.person-item:hover .delete-btn {
  opacity: 1;
}

.add-person-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px;
  background: transparent;
  border: 1px dashed rgba(212, 168, 83, 0.45);
  border-radius: 10px;
  color: var(--gold-light);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.25s ease;
}

.add-person-btn:hover:not(:disabled) {
  background: rgba(212, 168, 83, 0.08);
  border-style: solid;
}

.add-person-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.form-fields {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.import-options {
  display: flex;
  gap: 10px;
}

.import-btn {
  flex: 1;
  padding: 10px 12px;
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 8px;
  color: var(--gold-light);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.import-btn:hover {
  background: rgba(212, 168, 83, 0.2);
  border-color: var(--gold-primary);
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.form-label {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  flex-wrap: wrap;
}

.label-tools {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.label-tools .label-en {
  margin-left: 0;
}

.field-ai-btn {
  appearance: none;
  -webkit-appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 14px;
  min-height: 34px;
  white-space: nowrap;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.22) 0%, rgba(212, 168, 83, 0.08) 100%);
  border: 1px solid rgba(212, 168, 83, 0.4);
  border-radius: 999px;
  color: var(--gold-light);
  font-size: 12px;
  cursor: pointer;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);
  transition: all 0.25s ease;
}

.field-ai-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.35) 0%, rgba(212, 168, 83, 0.16) 100%);
  border-color: var(--gold-primary);
}

.field-ai-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.field-edit-btn {
  appearance: none;
  -webkit-appearance: none;
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: rgba(212, 168, 83, 0.14);
  border: 1px solid rgba(212, 168, 83, 0.4);
  border-radius: 50%;
  color: var(--gold-light);
  cursor: pointer;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.16);
  transition: all 0.25s ease;
}

.field-edit-btn:hover:not(:disabled) {
  background: rgba(212, 168, 83, 0.24);
  border-color: var(--gold-primary);
  transform: translateY(-1px);
}

.field-edit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.extended-fields-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 14px;
}

.extended-fields-grid .form-group-full {
  grid-column: 1 / -1;
}

.label-tools {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.label-tools .label-en {
  margin-left: 0;
}

.field-ai-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.22) 0%, rgba(212, 168, 83, 0.08) 100%);
  border: 1px solid rgba(212, 168, 83, 0.4);
  border-radius: 999px;
  color: var(--gold-light);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.25s ease;
}

.field-ai-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.35) 0%, rgba(212, 168, 83, 0.16) 100%);
  border-color: var(--gold-primary);
}

.field-ai-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.extended-fields-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 14px;
}

.extended-fields-grid .form-group-full {
  grid-column: 1 / -1;
}

.label-icon {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gold-primary);
  font-size: 14px;
}

.label-text {
  font-size: 16px;
  color: var(--text-primary);
  font-weight: 500;
}

.label-en {
  font-size: 10px;
  color: var(--text-dim);
  letter-spacing: 1px;
  margin-left: auto;
}

.input-wrapper {
  position: relative;
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid var(--glass-border);
  border-radius: 8px;
  color: var(--text-primary);
  font-size: 15px;
  outline: none;
  transition: all 0.3s ease;
}

.form-input::placeholder {
  color: var(--text-dim);
}

.form-input:focus {
  border-color: var(--gold-primary);
  box-shadow: 0 0 20px rgba(212, 168, 83, 0.15);
}

.input-line {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: 0;
  height: 2px;
  background: var(--gold-primary);
  transition: all 0.3s ease;
  transform: translateX(-50%);
}

.form-input:focus + .input-line {
  width: 100%;
}

.gender-options {
  display: flex;
  gap: 12px;
}

.gender-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 16px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid var(--glass-border);
  border-radius: 8px;
  color: var(--text-secondary);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.gender-btn:hover {
  background: rgba(255, 255, 255, 0.05);
  border-color: rgba(212, 168, 83, 0.3);
}

.gender-btn.selected {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.2) 0%, rgba(212, 168, 83, 0.1) 100%);
  border-color: var(--gold-primary);
  color: var(--gold-light);
}

.textarea-wrapper {
  position: relative;
}

.compact-textarea-wrapper {
  min-height: 96px;
}

.form-textarea {
  width: 100%;
  padding: 12px 16px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid var(--glass-border);
  border-radius: 8px;
  color: var(--text-primary);
  font-size: 14px;
  line-height: 1.6;
  resize: none;
  outline: none;
  transition: all 0.3s ease;
  font-family: inherit;
}

.form-textarea.compact-textarea {
  min-height: 96px;
  resize: vertical;
}

.form-textarea::placeholder {
  color: var(--text-dim);
}

.form-textarea:focus {
  border-color: var(--gold-primary);
  box-shadow: 0 0 20px rgba(212, 168, 83, 0.15);
}

.char-count {
  position: absolute;
  bottom: 8px;
  right: 32px;
  font-size: 11px;
  color: var(--text-dim);
  pointer-events: none;
}

.resize-handle {
  position: absolute;
  bottom: 2px;
  right: 2px;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gold-primary);
  opacity: 0.5;
  cursor: ns-resize;
  z-index: 5;
  transition: all 0.3s ease;
}

.resize-handle:hover {
  opacity: 1;
  background: rgba(212, 168, 83, 0.1);
}

.resize-handle i {
  font-size: 10px;
  transform: rotate(-45deg);
}

.action-bar {
  margin-top: 32px;
  display: flex;
  gap: 32px;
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

.skip-btn:hover {
  color: var(--text-primary);
}

.confirm-btn {
  font-size: 18px;
  font-weight: 600;
  color: var(--gold-primary);
  letter-spacing: 2px;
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

@media (max-width: 900px) {
  .main-content {
    max-width: 760px;
  }

  .form-content {
    flex-direction: column;
    gap: 20px;
  }

  .person-list-section {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid var(--glass-border);
    padding-right: 0;
    padding-bottom: 16px;
  }

  .person-list {
    max-height: none;
  }
}

@media (max-width: 768px) {
  .registration-screen {
    overflow-y: auto;
    overflow-x: hidden;
    display: block;
  }

  .background-layer {
    position: fixed;
  }

  .main-content {
    padding: 20px 16px;
    justify-content: flex-start;
    padding-top: 40px;
    padding-bottom: 40px;
    min-height: 100vh;
    height: auto;
    display: flex;
  }

  .page-title {
    font-size: 22px;
    letter-spacing: 3px;
  }

  .page-subtitle {
    font-size: 10px;
    margin-bottom: 16px;
  }

  .registration-form {
    padding: 20px 16px;
    max-height: none;
  }

  .form-scroll-container {
    max-height: none;
    overflow: visible;
  }

  .import-options,
  .gender-options {
    flex-direction: row;
    gap: 8px;
  }

  .gender-btn {
    padding: 10px 4px;
    font-size: 13px;
    gap: 4px;
  }

  .action-bar {
    margin-top: 24px;
    width: 100%;
    justify-content: space-between;
    gap: 16px;
  }

  .action-btn {
    padding: 10px 16px;
    font-size: 14px;
  }
}
</style>