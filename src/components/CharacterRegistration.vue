<template>
  <div class="registration-screen">
    <!-- 背景层 -->
    <div class="background-layer">
      <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
      <div class="bg-gradient"></div>
      <div class="bg-overlay"></div>
    </div>

    <div class="main-content">
      <!-- 标题区域 -->
      <div class="header-section">
        <div class="header-deco-left"></div>
        <h2 class="page-title">冒险者登记表</h2>
        <div class="header-deco-right"></div>
      </div>
      <p class="page-subtitle">ADVENTURER REGISTRATION FORM</p>

      <!-- 登记表主体 -->
      <div class="registration-form">
        <!-- 装饰边框 -->
        <div class="form-border">
          <div class="corner corner-tl"></div>
          <div class="corner corner-tr"></div>
          <div class="corner corner-bl"></div>
          <div class="corner corner-br"></div>
        </div>

        <!-- 可滚动的表单内容区域 -->
        <div class="form-scroll-container">
          <!-- 表单内容 -->
          <div class="form-content">
            <!-- 左侧：头像和雷达图 -->
            <div class="avatar-section">
              <PortraitUpload
                v-model="formData.portraitData"
                v-model:portraitId="formData.portraitId"
                label="冒险者肖像"
                @change="handlePortraitChange"
              />
              
              <!-- 雷达图显示属性 -->
              <div class="radar-section">
                <AttributeRadar
                  :model-value="formData.attributes"
                  :size="140"
                  :max-value="100"
                  :dlc-variable-design="dlcVariableDesign"
                />
              </div>
            </div>

            <!-- 表单字段 -->
            <div class="form-fields">
              <!-- 姓名 -->
              <div class="form-group">
                <label class="form-label">
                  <span class="label-icon"><i class="fas fa-signature"></i></span>
                  <span class="label-text">姓名</span>
                  <span class="label-en">NAME</span>
                </label>
                <div class="input-wrapper">
                  <input
                    ref="nameInputRef"
                    type="text"
                    :value="formData.name"
                    @input="onNameInput"
                    @compositionstart="onNameCompositionStart"
                    @compositionend="onNameCompositionEnd"
                    @blur="onNameBlur"
                    placeholder="请输入冒险者名称..."
                    class="form-input"
                    maxlength="20"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                  />
                  <div class="input-line"></div>
                </div>
              </div>

              <!-- 年龄 -->
              <div class="form-group">
                <label class="form-label">
                  <span class="label-icon"><i class="fas fa-hourglass-half"></i></span>
                  <span class="label-text">年龄</span>
                  <span class="label-en">AGE</span>
                </label>
                <div class="input-wrapper">
                  <input
                    ref="ageInputRef"
                    type="number"
                    :value="formData.age"
                    placeholder="请输入年龄 (10-999)..."
                    class="form-input"
                    min="10"
                    max="999"
                    inputmode="numeric"
                    @input="onAgeInput"
                    @blur="validateAge"
                  />
                  <div class="input-line"></div>
                </div>
              </div>

              <!-- 性别 -->
              <div class="form-group">
                <label class="form-label">
                  <span class="label-icon"><i class="fas fa-venus-mars"></i></span>
                  <span class="label-text">性别</span>
                  <span class="label-en">GENDER</span>
                </label>
                <div class="gender-options">
                  <button
                    v-for="option in genderOptions"
                    :key="option.value"
                    class="gender-btn"
                    :class="{ 'selected': formData.gender === option.value }"
                    @click="selectGender(option.value)"
                    @mouseenter="soundManager.playHover()"
                  >
                    <i :class="option.icon"></i>
                    <span>{{ option.label }}</span>
                  </button>
                </div>
              </div>

              <!-- 人设/背景 -->
              <div class="form-group form-group-large">
                <label class="form-label">
                  <span class="label-icon"><i class="fas fa-scroll"></i></span>
                  <span class="label-text">人设</span>
                  <span class="label-en">BACKGROUND</span>
                </label>
                <div class="textarea-wrapper">
                  <!-- AI生成按钮 -->
                  <button
                    class="ai-generate-btn"
                    :class="{ 'generating': isGenerating }"
                    @click="generateBackground"
                    @mouseenter="soundManager.playHover()"
                    :disabled="isGenerating"
                    title="AI生成人设"
                  >
                    <i v-if="isGenerating" class="fas fa-spinner fa-spin"></i>
                    <i v-else class="fas fa-magic"></i>
                  </button>
                  <textarea
                    ref="backgroundTextareaRef"
                    :value="formData.background"
                    @input="onBackgroundInput"
                    @compositionstart="onBackgroundCompositionStart"
                    @compositionend="onBackgroundCompositionEnd"
                    @blur="onBackgroundBlur"
                    placeholder="描述你的冒险者背景、性格、特长..."
                    class="form-textarea"
                    :style="{ height: backgroundHeight + 'px' }"
                    maxlength="500"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                  ></textarea>
                  <div class="textarea-border"></div>
                  
                  <!-- 调整大小手柄 -->
                  <div
                    class="resize-handle"
                    @mousedown.prevent="startResize"
                    @touchstart.prevent="startResize"
                  >
                    <i class="fas fa-chevron-down"></i>
                  </div>
                  
                  <span class="char-count">{{ formData.background.length }}/500</span>
                </div>
              </div>

              <!-- 属性分配 -->
              <div class="form-group">
                <label class="form-label">
                  <span class="label-icon"><i class="fas fa-chart-bar"></i></span>
                  <span class="label-text">{{ attributeAllocationTitle }}</span>
                  <span class="label-en">ATTRIBUTES</span>
                  <span class="points-remaining">{{ remainingPointsTitle }}: <span class="points-value">{{ remainingPoints }}</span></span>
                </label>
                <div class="attributes-grid">
                  <div
                    v-for="attr in attributeList"
                    :key="attr.key"
                    class="attribute-row"
                    :class="attr.key"
                  >
                    <div class="attr-info">
                      <i :class="attr.icon"></i>
                      <span class="attr-name">{{ attr.name }}</span>
                    </div>
                    <div class="attr-controls">
                      <button
                        class="attr-btn decrease"
                        :disabled="formData.attributes[attr.key] <= 0"
                        @click="decreaseAttribute(attr.key)"
                        @mouseenter="soundManager.playHover()"
                      >
                        <i class="fas fa-minus"></i>
                      </button>
                      <input
                        type="number"
                        class="attr-value-input"
                        :value="formData.attributes[attr.key]"
                        @input="handleAttributeInput(attr.key, $event)"
                        @blur="validateAttributeInput(attr.key)"
                        min="0"
                      />
                      <button
                        class="attr-btn increase"
                        :disabled="remainingPoints <= 0"
                        @click="increaseAttribute(attr.key)"
                        @mouseenter="soundManager.playHover()"
                      >
                        <i class="fas fa-plus"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 难度显示 -->
        <div class="difficulty-badge">
          <span class="badge-label">选择的难度</span>
          <span class="badge-value">{{ difficultyName }}</span>
        </div>
      </div>

      <!-- 底部操作栏 -->
      <div class="action-bar">
        <button class="action-btn back-btn" @click="handleBack" @mouseenter="soundManager.playHover()">
          <i class="fas fa-arrow-left"></i>
          <span>返回</span>
        </button>

        <button
          class="action-btn confirm-btn"
          :class="{ 'disabled': !isFormValid }"
          @click="handleConfirm"
          @mouseenter="isFormValid && soundManager.playHover()"
        >
          <span>下一步</span>
          <i class="fas fa-arrow-right"></i>
          <div class="btn-glow"></div>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { soundManager } from '../utils/sound'
import { useAppStore } from '../stores/appStore'
import { useDialog } from '../composables/useDialog'
import { useStoryImage } from '../composables/useStoryImage'
import { useApi } from '../composables/useApi'
import { db } from '../utils/db'
import startBg from '../assets/start_bg.jpg'
import {
  DLC_UI_LABEL_PATHS,
  getDlcUiLabel,
  getPlayerAttributeDisplayName,
  PLAYER_ATTRIBUTE_KEYS
} from '../utils/dlc-variable-design'
import PortraitUpload from './PortraitUpload.vue'
import AttributeRadar from './AttributeRadar.vue'

const store = useAppStore()
const dialog = useDialog()
const { saveExternalImageToGallery } = useStoryImage()
const { callAI } = useApi()

// 输入框引用（用于在提交前强制 blur，确保 IME/输入法的合成内容被提交）
const nameInputRef = ref(null)
const ageInputRef = ref(null)
const backgroundTextareaRef = ref(null)

// IME 合成状态：避免在中文输入法拼音未确认时丢失输入
const isNameComposing = ref(false)
const isBackgroundComposing = ref(false)

function onNameInput(e) {
  // 合成中不更新模型，等 compositionend 再统一更新
  if (isNameComposing.value) return
  formData.value.name = e.target.value
}
function onNameCompositionStart() {
  isNameComposing.value = true
}
function onNameCompositionEnd(e) {
  isNameComposing.value = false
  formData.value.name = e.target.value
}
function onNameBlur(e) {
  // 失焦时强制以 DOM 当前值为准，防止 Android WebView IME 残留
  isNameComposing.value = false
  formData.value.name = e.target.value
}

function onBackgroundInput(e) {
  if (isBackgroundComposing.value) return
  formData.value.background = e.target.value
}
function onBackgroundCompositionStart() {
  isBackgroundComposing.value = true
}
function onBackgroundCompositionEnd(e) {
  isBackgroundComposing.value = false
  formData.value.background = e.target.value
}
function onBackgroundBlur(e) {
  isBackgroundComposing.value = false
  formData.value.background = e.target.value
}

function onAgeInput(e) {
  formData.value.age = e.target.value
}

// 在任何"会触发跳转/状态变化"的按钮点击前，强制把输入框失焦，
// 让 Android/iOS WebView 把 IME 还在合成中的内容提交到 DOM，
// 然后从 DOM 读取最新值同步到 formData，避免点击瞬间的输入丢失。
function commitPendingInputs() {
  try {
    if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur()
    }
  } catch {}
  if (nameInputRef.value && typeof nameInputRef.value.value === 'string') {
    formData.value.name = nameInputRef.value.value
  }
  if (ageInputRef.value && typeof ageInputRef.value.value !== 'undefined') {
    const v = ageInputRef.value.value
    formData.value.age = v === '' ? '' : Number(v) || formData.value.age
  }
  if (backgroundTextareaRef.value && typeof backgroundTextareaRef.value.value === 'string') {
    formData.value.background = backgroundTextareaRef.value.value
  }
}

const props = defineProps({
  difficulty: {
    type: String,
    required: true
  },
  totalPoints: {
    type: Number,
    default: 0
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

const emit = defineEmits(['back', 'confirm'])

const dlcVariableDesign = computed(() => (
  props.dlcVariableDesign !== undefined
    ? props.dlcVariableDesign
    : (store.config?.variableSystem?.dlcVariableDesign || null)
))
const attributeAllocationTitle = computed(() => getDlcUiLabel(
  dlcVariableDesign.value,
  DLC_UI_LABEL_PATHS.ATTRIBUTE_ALLOCATION,
  '属性分配'
))
const remainingPointsTitle = computed(() => getDlcUiLabel(
  dlcVariableDesign.value,
  DLC_UI_LABEL_PATHS.REMAINING_POINTS,
  '剩余点数'
))

// 六大属性列表
const attributeMetaMap = {
  '力量': { icon: 'fas fa-fist-raised' },
  '敏捷': { icon: 'fas fa-wind' },
  '体质': { icon: 'fas fa-heart' },
  '智力': { icon: 'fas fa-brain' },
  '魅力': { icon: 'fas fa-star' },
  '法力': { icon: 'fas fa-hat-wizard' }
}

const attributeList = computed(() => PLAYER_ATTRIBUTE_KEYS.map(key => ({
  key,
  name: getPlayerAttributeDisplayName(dlcVariableDesign.value, key, key),
  icon: attributeMetaMap[key]?.icon || 'fas fa-star'
})))

// 初始属性值（全部为0）
const defaultAttributes = {
  '力量': 0,
  '敏捷': 0,
  '体质': 0,
  '智力': 0,
  '魅力': 0,
  '法力': 0
}

// 使用初始值恢复之前的输入，如果没有则使用默认值
const formData = ref({
  name: props.initialData?.name || '',
  gender: props.initialData?.gender || '',
  age: props.initialData?.age || 18,
  background: props.initialData?.background || '',
  portraitId: props.initialData?.portraitId || '',
  portraitData: props.initialData?.portraitData || '',
  attributes: props.initialData?.attributes || { ...defaultAttributes }
})

// 组件挂载时，尝试读取用户账户的默认档案
onMounted(async () => {
  if (props.initialData?.name || props.initialData?.background) return; // 如果已有缓存输入则不覆盖
  
  const userStr = localStorage.getItem('yishijie_user')
  if (userStr) {
    try {
      const user = JSON.parse(userStr)
      if (user && user.id) {
        const userProfile = await db.getGlobal(`user_profile_${user.id}`)
        if (userProfile) {
          if (userProfile.username && !formData.value.name) {
            formData.value.name = userProfile.username
          }
          if (userProfile.persona && !formData.value.background) {
            formData.value.background = userProfile.persona
          }
          if (userProfile.portraitUrl && !formData.value.portraitData) {
            formData.value.portraitData = userProfile.portraitUrl
            formData.value.portraitId = 'account_avatar' // 给个虚拟ID，防止被当成空处理
          }
        }
      }
    } catch (e) {
      console.error('自动填充账户档案失败:', e)
    }
  }
})

// 计算已使用的属性点数
const usedPoints = computed(() => {
  return Object.values(formData.value.attributes).reduce((sum, val) => sum + val, 0)
})

// 计算剩余属性点数
const remainingPoints = computed(() => {
  return props.totalPoints - usedPoints.value
})

// 增加属性值
function increaseAttribute(key) {
  if (remainingPoints.value > 0) {
    formData.value.attributes[key]++
    soundManager.playClick()
  }
}

// 减少属性值
function decreaseAttribute(key) {
  if (formData.value.attributes[key] > 0) {
    formData.value.attributes[key]--
    soundManager.playClick()
  }
}

// 处理属性输入
function handleAttributeInput(key, event) {
  const inputValue = event.target.value
  // 允许空值以便用户清空后重新输入
  if (inputValue === '') {
    return
  }
  
  const newValue = parseInt(inputValue, 10)
  if (isNaN(newValue) || newValue < 0) {
    event.target.value = formData.value.attributes[key]
    return
  }
  
  const currentValue = formData.value.attributes[key]
  const pointsChange = newValue - currentValue
  
  // 检查是否有足够的点数
  if (pointsChange > 0 && pointsChange > remainingPoints.value) {
    // 如果增加的点数超过剩余点数，设置为最大可能值
    const maxValue = currentValue + remainingPoints.value
    formData.value.attributes[key] = maxValue
    event.target.value = maxValue
    soundManager.playClick()
    return
  }
  
  formData.value.attributes[key] = newValue
  soundManager.playClick()
}

// 验证属性输入（失焦时）
function validateAttributeInput(key) {
  const value = formData.value.attributes[key]
  if (value === '' || value === null || value === undefined || isNaN(value)) {
    formData.value.attributes[key] = 0
  } else if (value < 0) {
    formData.value.attributes[key] = 0
  }
}

// AI生成状态
const isGenerating = ref(false)

// 文本域调整大小逻辑
const backgroundHeight = ref(120) // 初始高度
const isResizing = ref(false)
const startY = ref(0)
const startHeight = ref(0)

function startResize(e) {
  isResizing.value = true
  startY.value = e.type.includes('touch') ? e.touches[0].clientY : e.clientY
  startHeight.value = backgroundHeight.value
  
  // 添加全局事件监听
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
  // 限制最小80px，最大400px
  const newHeight = Math.max(80, Math.min(400, startHeight.value + deltaY))
  
  backgroundHeight.value = newHeight
}

function stopResize() {
  if (isResizing.value) {
    isResizing.value = false
    soundManager.playDragEnd()
    
    // 移除全局事件监听
    window.removeEventListener('mousemove', onResize)
    window.removeEventListener('mouseup', stopResize)
    window.removeEventListener('touchmove', onResize)
    window.removeEventListener('touchend', stopResize)
  }
}

const genderOptions = [
  { value: 'male', label: '男', icon: 'fas fa-mars' },
  { value: 'female', label: '女', icon: 'fas fa-venus' },
  { value: 'other', label: '其他', icon: 'fas fa-genderless' }
]

const difficultyMap = {
  easy: '简单',
  normal: '普通',
  hard: '困难',
  master: '大师',
  honor: '荣誉'
}

const difficultyName = computed(() => difficultyMap[props.difficulty] || props.difficulty)

const isFormValid = computed(() => {
  return formData.value.name.trim().length > 0 && formData.value.gender
})

function validateAge() {
  let val = parseInt(formData.value.age)
  if (isNaN(val)) val = 18
  
  // 限制范围
  if (val < 0) val = 1
  if (val > 9999) val = 9999
  
  formData.value.age = val
}

function selectGender(value) {
  // 选性别前也提交一下输入，避免点击性别按钮时丢失正在输入的姓名
  commitPendingInputs()
  if (formData.value.gender !== value) {
    formData.value.gender = value
    soundManager.playClick()
  }
}

async function handlePortraitChange(data) {
  if (data) {
    console.log('肖像已更新:', data.id)
    // 保存玩家形象到画廊
    const portraitDataUrl = data.data || formData.value.portraitData
    if (portraitDataUrl) {
      const charName = formData.value.name || '玩家'
      try {
        await saveExternalImageToGallery(portraitDataUrl, {
          category: 'player',
          characterName: charName,
          source: 'upload'
        })
      } catch (err) {
        console.warn('[CharacterRegistration] 保存玩家形象到画廊失败:', err)
      }
    }
  } else {
    console.log('肖像已移除')
  }
}

// AI生成人设
async function generateBackground() {
  // 使用新的currentApiConfig计算属性获取当前API配置
  const apiConfig = store.currentApiConfig
  
  // 检查API配置
  if (!apiConfig.key) {
    soundManager.playError()
    dialog.alert('请先在设置中配置API密钥')
    return
  }
  
  if (!apiConfig.model) {
    soundManager.playError()
    dialog.alert('请先在设置中配置模型')
    return
  }
  
  soundManager.playClick()
  isGenerating.value = true
  
  try {
    // 构建提示词
    const genderText = formData.value.gender === 'male' ? '男性' :
                       formData.value.gender === 'female' ? '女性' :
                       formData.value.gender === 'other' ? '其他性别' : '未知性别'
    const ageText = formData.value.age ? `${formData.value.age}岁` : '未知年龄'
    const nameText = formData.value.name || '未命名'
    const existingBackground = formData.value.background.trim()
    
    let prompt = ''
    if (existingBackground) {
      prompt = `请根据以下信息，扩展和丰富这个冒险者的人设描述：

角色名称：${nameText}
角色年龄：${ageText}
角色性别：${genderText}
现有描述：${existingBackground}

请基于现有描述进行扩展，保持原有风格和设定，添加更多细节如性格特点、背景故事、特长技能等。
输出要求：直接输出人设描述，不要有任何前缀或解释，控制在200字以内。`
    } else {
      prompt = `请为一个异世界冒险者生成一段人设描述：

角色名称：${nameText}
角色年龄：${ageText}
角色性别：${genderText}

请创作一个有趣且独特的冒险者背景故事，包含：
1. 性格特点
2. 简短的背景故事
3. 特长或技能

输出要求：直接输出人设描述，不要有任何前缀或解释，控制在200字以内，风格可以轻松有趣。`
    }
    
    const callConfig = {
      ...apiConfig,
      skipPromptBuild: true,
      temperature: apiConfig.temperature !== undefined ? apiConfig.temperature : 0.7
    }
    
    const response = await callAI(callConfig, prompt)
    const generatedText = response.content || ''
    formData.value.background = generatedText.trim().slice(0, 500)
    soundManager.playSuccess()
  } catch (error) {
    console.error('AI生成人设失败:', error)
    soundManager.playError()
    dialog.alert(`生成失败: ${error.message}`)
  } finally {
    isGenerating.value = false
  }
}

function handleBack() {
  // 关键：先把还在 IME 合成中的输入提交到 DOM，再读取最新值
  commitPendingInputs()
  soundManager.playClick()
  // 返回时传递当前表单数据，以便父组件保存
  emit('back', {
    name: formData.value.name,
    age: formData.value.age,
    gender: formData.value.gender,
    background: formData.value.background,
    portraitId: formData.value.portraitId,
    portraitData: formData.value.portraitData,
    attributes: { ...formData.value.attributes }
  })
}

function handleConfirm() {
  // 关键：先把还在 IME 合成中的输入提交到 DOM，再读取最新值
  commitPendingInputs()
  if (isFormValid.value) {
    soundManager.playClick()
    emit('confirm', {
      name: formData.value.name,
      age: formData.value.age,
      gender: formData.value.gender,
      background: formData.value.background,
      portraitId: formData.value.portraitId,
      portraitData: formData.value.portraitData,
      attributes: { ...formData.value.attributes },
      difficulty: props.difficulty
    })
  }
}

function clampAgentAge(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return formData.value.age
  return Math.max(10, Math.min(999, Math.round(numeric)))
}

function applyAgentAttributes(attributes = null) {
  const next = { ...defaultAttributes }
  let remaining = Math.max(0, Number(props.totalPoints) || 0)

  if (attributes && typeof attributes === 'object') {
    attributeList.forEach((attr) => {
      const raw = Number(attributes[attr.key])
      if (!Number.isFinite(raw) || raw <= 0) return
      const value = Math.max(0, Math.min(Math.round(raw), remaining))
      next[attr.key] = value
      remaining -= value
    })
  }

  formData.value.attributes = next
  return { ...next }
}

function setFormDataForAgent(payload = {}) {
  if (payload.name !== undefined) {
    formData.value.name = String(payload.name ?? '').trim().slice(0, 20)
  }
  if (payload.gender !== undefined) {
    const nextGender = String(payload.gender ?? '').trim()
    if (genderOptions.some(option => option.value === nextGender)) {
      formData.value.gender = nextGender
    }
  }
  if (payload.age !== undefined) {
    formData.value.age = clampAgentAge(payload.age)
  }
  if (payload.background !== undefined) {
    formData.value.background = String(payload.background ?? '').slice(0, 500)
  }
  if (payload.portraitId !== undefined) {
    formData.value.portraitId = String(payload.portraitId ?? '')
  }
  if (payload.portraitData !== undefined) {
    formData.value.portraitData = String(payload.portraitData ?? '')
  }
  if (payload.attributes !== undefined) {
    applyAgentAttributes(payload.attributes)
  }

  return getAgentState()
}

function getAgentState() {
  return {
    name: formData.value.name,
    gender: formData.value.gender,
    age: formData.value.age,
    background: formData.value.background,
    portraitId: formData.value.portraitId,
    portraitData: formData.value.portraitData,
    attributes: { ...formData.value.attributes },
    usedPoints: usedPoints.value,
    remainingPoints: remainingPoints.value,
    isFormValid: isFormValid.value
  }
}

function submitForAgent() {
  if (!isFormValid.value) {
    return { success: false, message: '角色登记表尚未填写完整。', state: getAgentState() }
  }

  handleConfirm()
  return { success: true, state: getAgentState() }
}

defineExpose({
  getAgentState,
  setFormDataForAgent,
  applyAgentAttributes,
  generateBackground,
  submitForAgent
})
</script>

<style scoped>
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

/* 背景层 */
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

/* 主内容 */
.main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 700px;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
}

/* 标题区域 */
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

/* 登记表主体 */
.registration-form {
  position: relative;
  width: 100%;
  max-height: 65vh;
  background: var(--glass-bg);
  border-radius: 16px;
  padding: 40px;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  display: flex;
  flex-direction: column;
}

/* 可滚动容器 */
.form-scroll-container {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 8px;
  margin-right: -8px;
  
  /* 隐藏滚动条 - 适用于所有浏览器 */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE and Edge */
}

.form-scroll-container::-webkit-scrollbar {
  display: none; /* Chrome, Safari, Opera */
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
  gap: 40px;
}

/* 头像区域 */
.avatar-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  flex-shrink: 0;
}

/* 雷达图区域 */
.radar-section {
  margin-top: 8px;
}

/* 表单字段 */
.form-fields {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 24px;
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

/* 输入框 */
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

/* 性别选择 */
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

.gender-btn i {
  font-size: 16px;
}

/* 文本域 */
.textarea-wrapper {
  position: relative;
}

/* AI生成按钮 */
.ai-generate-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 10;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.2) 0%, rgba(212, 168, 83, 0.1) 100%);
  border: 1px solid rgba(212, 168, 83, 0.4);
  border-radius: 8px;
  color: var(--gold-primary);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
}

.ai-generate-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.4) 0%, rgba(212, 168, 83, 0.2) 100%);
  border-color: var(--gold-primary);
  color: var(--gold-light);
  transform: scale(1.1);
  box-shadow: 0 0 16px rgba(212, 168, 83, 0.4);
}

.ai-generate-btn:active:not(:disabled) {
  transform: scale(0.95);
}

.ai-generate-btn:disabled {
  cursor: not-allowed;
  opacity: 0.7;
}

.ai-generate-btn.generating {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.3) 0%, rgba(212, 168, 83, 0.15) 100%);
  animation: pulse-glow 1.5s ease-in-out infinite;
}

@keyframes pulse-glow {
  0%, 100% {
    box-shadow: 0 0 8px rgba(212, 168, 83, 0.3);
  }
  50% {
    box-shadow: 0 0 20px rgba(212, 168, 83, 0.6);
  }
}

.form-textarea {
  width: 100%;
  padding: 12px 16px;
  padding-right: 48px;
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
  border-radius: 0 0 8px 0;
}

.resize-handle:hover {
  opacity: 1;
  background: rgba(212, 168, 83, 0.1);
}

.resize-handle i {
  font-size: 10px;
  transform: rotate(-45deg);
}

/* 属性分配 */
.points-remaining {
  margin-left: auto;
  font-size: 12px;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  background: rgba(212, 168, 83, 0.1);
  border-radius: 12px;
  border: 1px solid rgba(212, 168, 83, 0.2);
}

.points-value {
  color: var(--gold-light);
  font-weight: 700;
  font-size: 14px;
  text-shadow: 0 0 8px rgba(212, 168, 83, 0.5);
}

.attributes-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.attribute-row {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 8px;
  background: linear-gradient(135deg, rgba(0, 0, 0, 0.4) 0%, rgba(0, 0, 0, 0.2) 100%);
  border: 1px solid var(--glass-border);
  border-radius: 10px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.attribute-row::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, currentColor, transparent);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.attribute-row:hover::before {
  opacity: 0.5;
}

.attribute-row:hover {
  border-color: rgba(212, 168, 83, 0.4);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.attribute-row.力量 { color: #ef4444; }
.attribute-row.敏捷 { color: #22c55e; }
.attribute-row.体质 { color: #ec4899; }
.attribute-row.智力 { color: #3b82f6; }
.attribute-row.魅力 { color: #f97316; }
.attribute-row.法力 { color: #a855f7; }

.attr-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  margin-bottom: 8px;
}

.attr-info i {
  font-size: 18px;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
}

.attribute-row.力量 .attr-info i { color: #ef4444; }
.attribute-row.敏捷 .attr-info i { color: #22c55e; }
.attribute-row.体质 .attr-info i { color: #ec4899; }
.attribute-row.智力 .attr-info i { color: #3b82f6; }
.attribute-row.魅力 .attr-info i { color: #f97316; }
.attribute-row.法力 .attr-info i { color: #a855f7; }

.attr-name {
  font-size: 11px;
  color: var(--text-secondary);
  letter-spacing: 1px;
}

.attr-controls {
  display: flex;
  align-items: center;
  gap: 6px;
}

.attr-btn {
  width: 22px;
  height: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 6px;
  color: var(--text-secondary);
  font-size: 10px;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}

.attr-btn:hover:not(:disabled) {
  background: rgba(212, 168, 83, 0.25);
  border-color: var(--gold-primary);
  color: var(--gold-light);
  transform: scale(1.1);
}

.attr-btn:active:not(:disabled) {
  transform: scale(0.95);
}

.attr-btn:disabled {
  opacity: 0.25;
  cursor: not-allowed;
}

.attr-btn.increase:hover:not(:disabled) {
  background: rgba(34, 197, 94, 0.25);
  border-color: #22c55e;
  color: #22c55e;
}

.attr-btn.decrease:hover:not(:disabled) {
  background: rgba(239, 68, 68, 0.25);
  border-color: #ef4444;
  color: #ef4444;
}

.attr-value-input {
  width: 40px;
  min-width: 32px;
  text-align: center;
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
  background: transparent;
  border: none;
  outline: none;
  padding: 2px 0;
  font-family: inherit;
  -moz-appearance: textfield;
  appearance: textfield;
}

.attr-value-input::-webkit-outer-spin-button,
.attr-value-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.attr-value-input:focus {
  background: rgba(212, 168, 83, 0.1);
  border-radius: 4px;
  box-shadow: 0 0 0 1px rgba(212, 168, 83, 0.3);
}

.attr-value-input::selection {
  background: rgba(212, 168, 83, 0.3);
}

/* 难度徽章 */
.difficulty-badge {
  position: absolute;
  top: -12px;
  right: 30px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: var(--bg-secondary);
  border: 1px solid var(--gold-primary);
  border-radius: 20px;
}

.badge-label {
  font-size: 11px;
  color: var(--text-dim);
}

.badge-value {
  font-size: 14px;
  color: var(--gold-light);
  font-weight: 600;
}

/* 底部操作栏 */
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

/* 移动端适配 */
@media (max-width: 768px) {
  .registration-screen {
    overflow-y: auto;
    overflow-x: hidden;
  }

  .background-layer {
    position: fixed;
  }

  .main-content {
    padding: 20px 16px;
    justify-content: flex-start;
    padding-top: 40px;
    padding-bottom: 40px;
    min-height: 100%;
    height: auto;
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
    margin-bottom: 16px;
    flex-shrink: 0;
  }

  .registration-form {
    padding: 20px 16px;
    max-height: none;
    flex-shrink: 0;
  }

  .form-scroll-container {
    max-height: none;
    overflow: visible;
  }

  .form-content {
    flex-direction: column;
    gap: 20px;
  }

  .avatar-section {
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }

  .radar-section {
    margin-top: 4px;
  }

  .attributes-grid {
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
  }

  .attribute-row {
    padding: 8px 4px;
  }

  .attr-info {
    margin-bottom: 6px;
  }

  .attr-info i {
    font-size: 14px;
  }

  .attr-name {
    font-size: 9px;
  }

  .attr-value-input {
    font-size: 13px;
    min-width: 24px;
    width: 32px;
  }

  .attr-btn {
    width: 18px;
    height: 18px;
    font-size: 9px;
  }

  .attr-controls {
    gap: 4px;
  }

  .form-fields {
    gap: 16px;
  }

  .form-group {
    gap: 8px;
  }

  .form-label {
    gap: 8px;
  }

  .label-text {
    font-size: 14px;
  }

  .label-icon {
    width: 20px;
    height: 20px;
    font-size: 12px;
  }

  .form-input {
    padding: 10px 12px;
    font-size: 14px;
  }

  .gender-options {
    gap: 6px;
  }

  .gender-btn {
    padding: 8px 10px;
    font-size: 12px;
    gap: 6px;
  }

  .gender-btn i {
    font-size: 14px;
  }

  .form-textarea {
    font-size: 13px;
    padding: 10px 12px;
  }

  .points-remaining {
    font-size: 10px;
    padding: 3px 8px;
  }

  .points-value {
    font-size: 12px;
  }

  .difficulty-badge {
    top: -10px;
    right: 12px;
    padding: 5px 10px;
  }

  .badge-label {
    font-size: 9px;
  }

  .badge-value {
    font-size: 11px;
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

@media (max-width: 375px) {
  .page-title {
    font-size: 18px;
    letter-spacing: 2px;
  }

  .registration-form {
    padding: 16px 12px;
  }

  .attributes-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 5px;
  }

  .attribute-row {
    padding: 6px 4px;
  }

  .attr-info i {
    font-size: 12px;
  }

  .attr-name {
    font-size: 8px;
  }

  .attr-value-input {
    font-size: 12px;
    width: 28px;
  }

  .attr-btn {
    width: 16px;
    height: 16px;
    font-size: 8px;
  }
}
</style>