<template>
  <Transition name="fade">
    <div v-if="visible" class="gallery-overlay" @click.self="$emit('close')">
      <div class="gallery-modal">
        <div class="gallery-header">
          <div class="header-title">
            <i class="fas fa-images"></i>
            <span>图片画廊</span>
            <span class="image-count" v-if="allTasks.length > 0">{{ allTasks.length }} 张</span>
          </div>
          <div class="header-actions">
            <button
              class="header-btn"
              @click="openCreatePortraitModal"
              title="新增人物形象"
              v-if="activeCategory === 'all' || activeCategory === 'character'"
            >
              <i class="fas fa-plus"></i>
            </button>
            <button class="header-btn export-btn" @click="handleExport" title="导出当前分类图片" v-if="filteredTasks.length > 0">
              <i class="fas fa-file-export"></i>
            </button>
            <button class="header-btn import-btn" @click="triggerImport" title="导入图片">
              <i class="fas fa-file-import"></i>
            </button>
            <button class="header-btn" @click="clearAllImages" title="清空全部" v-if="filteredTasks.length > 0">
              <i class="fas fa-trash-alt"></i>
            </button>
            <button class="close-btn" @click="$emit('close')">
              <i class="fas fa-times"></i>
            </button>
          </div>
          <input
            ref="importFileInput"
            type="file"
            accept=".zip"
            style="display: none"
            @change="handleImportFile"
          />
          <input
            ref="createPortraitFileInput"
            type="file"
            accept="image/*"
            style="display: none"
            @change="handleCreatePortraitFile"
          />
        </div>

        <!-- 导入状态提示 -->
        <div v-if="importStatus" class="import-status" :class="importStatus.type">
          <i :class="importStatus.icon"></i>
          <span>{{ importStatus.message }}</span>
          <button v-if="importStatus.type !== 'loading'" class="dismiss-btn" @click="importStatus = null">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <!-- 人物匹配确认弹窗 -->
        <Transition name="fade">
          <div v-if="showMatchConfirm" class="match-confirm-overlay" @click.self="showMatchConfirm = false">
            <div class="match-confirm-modal">
              <div class="match-confirm-header">
                <i class="fas fa-user-check"></i>
                <span>检测到人物形象匹配</span>
              </div>
              <div class="match-confirm-body">
                <p class="match-desc">以下导入的人物形象可匹配到游戏中的角色，是否设为默认形象？</p>
                <div class="match-list">
                  <div v-for="item in matchConfirmItems" :key="item.characterName" class="match-item">
                    <div class="match-thumb">
                      <img v-if="item.thumbUrl" :src="item.thumbUrl" alt="" />
                      <i v-else class="fas fa-user"></i>
                    </div>
                    <div class="match-info">
                      <span class="match-name">{{ item.characterName }}</span>
                      <span class="match-status" :class="{ 'has-portrait': item.hasExisting }">
                        {{ item.hasExisting ? '已有形象（将被覆盖）' : '暂无形象' }}
                      </span>
                    </div>
                    <label class="match-checkbox">
                      <input type="checkbox" v-model="item.selected" />
                      <span class="checkmark"></span>
                    </label>
                  </div>
                </div>
              </div>
              <div class="match-confirm-footer">
                <button class="match-btn cancel" @click="showMatchConfirm = false">跳过</button>
                <button class="match-btn confirm" @click="applyCharacterMatches">
                  <i class="fas fa-check"></i> 应用选中
                </button>
              </div>
            </div>
          </div>
        </Transition>

        <Transition name="fade">
          <div v-if="showCreatePortraitModal" class="match-confirm-overlay" @click.self="closeCreatePortraitModal">
            <div class="match-confirm-modal" style="max-width: 760px;">
              <div class="match-confirm-header">
                <i :class="isEditingPortrait ? 'fas fa-user-pen' : 'fas fa-user-plus'"></i>
                <span>{{ portraitModalTitle }}</span>
              </div>
              <div class="match-confirm-body" style="max-height: 70vh;">
                <p class="match-desc">{{ portraitModalDescription }}</p>

                <div style="display:grid;grid-template-columns:220px 1fr;gap:16px;align-items:start;">
                  <div>
                    <div
                      @click="triggerCreatePortraitFile"
                      style="aspect-ratio:3/4;border:1px dashed rgba(212,168,83,.35);border-radius:10px;background:rgba(0,0,0,.18);display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer;"
                    >
                      <img v-if="createPortraitPreviewUrl" :src="createPortraitPreviewUrl" alt="preview" style="width:100%;height:100%;object-fit:cover;" />
                      <div v-else style="display:flex;flex-direction:column;align-items:center;gap:8px;color:rgba(255,255,255,.45);font-size:13px;">
                        <i class="fas fa-image" style="font-size:28px;color:#d4a853;"></i>
                        <span>点击选择图片</span>
                      </div>
                    </div>
                    <button class="match-btn confirm" style="width:100%;margin-top:10px;" @click="triggerCreatePortraitFile">
                      <i class="fas fa-upload"></i> 选择图片
                    </button>
                  </div>

                  <div style="display:flex;flex-direction:column;gap:12px;">
                    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
                      <label style="display:flex;flex-direction:column;gap:6px;">
                        <span style="font-size:12px;color:rgba(255,255,255,.65);">匹配名字</span>
                        <input v-model.trim="createPortraitForm.name" type="text" placeholder="如：艾拉" class="text-input-like" />
                      </label>
                      <label style="display:flex;flex-direction:column;gap:6px;">
                        <span style="font-size:12px;color:rgba(255,255,255,.65);">匹配种族</span>
                        <input v-model.trim="createPortraitForm.race" type="text" placeholder="如：精灵" class="text-input-like" />
                      </label>
                      <label style="display:flex;flex-direction:column;gap:6px;">
                        <span style="font-size:12px;color:rgba(255,255,255,.65);">匹配性别</span>
                        <select v-model="createPortraitForm.gender" class="text-input-like">
                          <option value="">不限制</option>
                          <option value="男">男</option>
                          <option value="女">女</option>
                          <option value="其他">其他</option>
                          <option value="未知">未知</option>
                        </select>
                      </label>
                    </div>

                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                      <label style="display:flex;flex-direction:column;gap:6px;">
                        <span style="font-size:12px;color:rgba(255,255,255,.65);">好感度最小值</span>
                        <input v-model.trim="createPortraitForm.favorMin" type="number" placeholder="如：0" class="text-input-like" />
                      </label>
                      <label style="display:flex;flex-direction:column;gap:6px;">
                        <span style="font-size:12px;color:rgba(255,255,255,.65);">好感度最大值</span>
                        <input v-model.trim="createPortraitForm.favorMax" type="number" placeholder="如：20" class="text-input-like" />
                      </label>
                    </div>

                    <div style="border:1px solid rgba(255,255,255,.06);border-radius:10px;padding:12px;background:rgba(0,0,0,.12);">
                      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
                        <span style="font-size:13px;font-weight:600;color:#d4a853;">
                          <i class="fas fa-sliders-h" style="margin-right:6px;"></i> DLC 自定义变量匹配
                        </span>
                        <button class="match-btn cancel" @click="addCustomRuleRow">新增规则</button>
                      </div>

                      <div v-if="createPortraitForm.customRules.length === 0" style="font-size:12px;color:rgba(255,255,255,.4);">
                        当前未添加自定义变量规则
                      </div>

                      <div v-for="(rule, index) in createPortraitForm.customRules" :key="index" style="display:grid;grid-template-columns:1.4fr 1fr auto;gap:8px;align-items:end;margin-bottom:8px;">
                        <label style="display:flex;flex-direction:column;gap:6px;">
                          <span style="font-size:12px;color:rgba(255,255,255,.55);">变量字段</span>
                          <select
                            v-if="customVariableOptions.length > 0"
                            v-model="rule.canonicalPath"
                            class="text-input-like"
                            @change="syncCustomRuleDisplayName(rule)"
                          >
                            <option value="">请选择字段</option>
                            <option v-for="option in customVariableOptions" :key="option.canonicalPath" :value="option.canonicalPath">
                              {{ option.label }}
                            </option>
                          </select>
                          <input
                            v-else
                            v-model.trim="rule.canonicalPath"
                            type="text"
                            placeholder="/npcs/[NPC_ID]/你的字段"
                            class="text-input-like"
                          />
                        </label>

                        <label style="display:flex;flex-direction:column;gap:6px;">
                          <span style="font-size:12px;color:rgba(255,255,255,.55);">期望值</span>
                          <input v-model.trim="rule.expectedValue" type="text" placeholder="精确匹配值" class="text-input-like" />
                        </label>

                        <button class="match-btn cancel" style="height:40px;" @click="removeCustomRuleRow(index)">
                          <i class="fas fa-trash"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div class="match-confirm-footer">
                <button class="match-btn cancel" @click="closeCreatePortraitModal">取消</button>
                <button class="match-btn confirm" @click="submitCreatePortrait">
                  <i class="fas fa-check"></i> {{ portraitModalSubmitLabel }}
                </button>
              </div>
            </div>
          </div>
        </Transition>

        <!-- 分类标签栏 -->
        <div class="gallery-tabs">
          <button 
            v-for="tab in categoryTabs" 
            :key="tab.id"
            class="tab-btn"
            :class="{ active: activeCategory === tab.id }"
            @click="activeCategory = tab.id"
          >
            <i :class="tab.icon"></i>
            <span>{{ tab.label }}</span>
            <span class="tab-count" v-if="getCategoryCount(tab.id) > 0">{{ getCategoryCount(tab.id) }}</span>
          </button>
        </div>

        <div class="gallery-body">
          <div v-if="filteredTasks.length === 0" class="empty-hint">
            <i class="fas fa-image empty-icon"></i>
            <p>{{ emptyHintText }}</p>
            <p class="empty-sub">{{ emptySubText }}</p>
          </div>
          <div v-else class="image-grid">
            <div
              v-for="task in sortedFilteredTasks"
              :key="task.id"
              class="image-card"
              :class="{ failed: task.status === 'failed', generating: task.status === 'generating' }"
              :title="canEditPortraitTask(task) ? '点击预览，长按或右键编辑匹配规则' : '点击预览'"
              @click="handleCardClick(task)"
              @pointerdown="handleCardPointerDown(task, $event)"
              @pointerup="handleCardPointerUp"
              @pointerleave="handleCardPointerCancel"
              @pointercancel="handleCardPointerCancel"
              @contextmenu.prevent="handleCardContextMenu(task)"
            >
              <!-- 缩略图 -->
              <div class="card-thumbnail">
                <img 
                  v-if="thumbnails[task.id]" 
                  :src="thumbnails[task.id]" 
                  alt="Generated Image"
                  loading="lazy"
                />
                <div v-else-if="task.status === 'generating'" class="generating-overlay">
                  <i class="fas fa-spinner fa-spin"></i>
                  <span>生成中...</span>
                </div>
                <div v-else-if="task.status === 'failed'" class="failed-overlay">
                  <i class="fas fa-exclamation-triangle"></i>
                </div>
                <div v-else class="loading-overlay">
                  <i class="fas fa-image"></i>
                </div>
              </div>
              
              <!-- 人物名字标签（仅人物形象和玩家形象） -->
              <div class="char-name-tag" v-if="task.characterName && (task.category === 'character' || task.category === 'player')">
                <i class="fas fa-user-circle"></i>
                <span class="char-name-text">{{ task.characterName }}</span>
                <button
                  v-if="hasPromptDetail(task)"
                  class="prompt-detail-btn"
                  @click.stop="showPromptDetail(task)"
                  @pointerdown.stop
                  @pointerup.stop
                  @pointercancel.stop
                  @contextmenu.stop.prevent
                  title="查看生成提示词"
                >
                  <i class="fas fa-circle-info"></i>
                </button>
              </div>

              <!-- 信息条 -->
              <div class="card-info">
                <div class="info-prompt">{{ getDisplayPrompt(task) }}</div>
                <div class="info-meta">
                  <span class="category-tag" :class="'cat-' + (task.category || 'story')">{{ getCategoryLabel(task.category) }}</span>
                  <span v-if="task.matchRules" class="seed-tag">{{ getMatchRuleSummary(task) }}</span>
                  <span v-if="task.params?.width">{{ task.params.width }}×{{ task.params.height }}</span>
                  <span v-if="task.params?.seed" class="seed-tag">Seed: {{ task.params.seed }}</span>
                </div>
              </div>

              <!-- 操作按钮 -->
              <div class="card-actions" @click.stop @pointerdown.stop @pointerup.stop @pointercancel.stop @contextmenu.stop.prevent>
                <button
                  v-if="canEditPortraitTask(task)"
                  class="action-btn edit"
                  @click="openEditPortraitModal(task)"
                  title="编辑匹配规则"
                >
                  <i class="fas fa-pen"></i>
                </button>
                <button
                  v-if="task.status === 'completed'"
                  class="action-btn download"
                  @click="handleDownload(task)"
                  title="下载"
                >
                  <i class="fas fa-download"></i>
                </button>
                <button
                  class="action-btn delete"
                  @click="handleDelete(task)"
                  title="删除"
                >
                  <i class="fas fa-trash"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 图片预览弹窗 -->
      <Transition name="fade">
        <div v-if="previewUrl" class="preview-overlay" @click="closePreview">
          <div class="preview-container" @click.stop>
            <img :src="previewUrl" alt="Preview" class="preview-image" />
            <div class="preview-info">
              <div class="preview-char-name" v-if="previewTask?.characterName">
                <i class="fas fa-user-circle"></i>
                {{ previewTask.characterName }}
              </div>
              <div class="preview-prompt">{{ previewTask?.prompt }}</div>
              <div class="preview-params" v-if="previewTask?.params">
                <span v-if="previewTask.params.model">{{ previewTask.params.model }}</span>
                <span v-if="previewTask.params.width">{{ previewTask.params.width }}×{{ previewTask.params.height }}</span>
                <span v-if="previewTask.params.steps">Steps: {{ previewTask.params.steps }}</span>
                <span v-if="previewTask.params.scale">Scale: {{ previewTask.params.scale }}</span>
                <span v-if="previewTask.params.seed">Seed: {{ previewTask.params.seed }}</span>
              </div>
            </div>
            <button class="preview-close" @click="closePreview">
              <i class="fas fa-times"></i>
            </button>
            <button class="preview-download" @click="handleDownload(previewTask)" title="下载">
              <i class="fas fa-download"></i>
            </button>
          </div>
        </div>
      </Transition>
    </div>
  </Transition>
</template>

<script setup>
import { ref, reactive, computed, watch, onBeforeUnmount } from 'vue'
import { useStoryImage } from '../composables/useStoryImage'
import { useAppStore } from '../stores/appStore'
import { useDialog } from '../composables/useDialog'
import { useVariableSystem } from '../composables/useVariableSystem'
import { getDlcVariableDesignEntries, getDlcVariableDisplayName } from '../utils/dlc-variable-design'

const props = defineProps({
  visible: Boolean
})

const emit = defineEmits(['close'])
const store = useAppStore()
const {
  imageTasks,
  getImageUrl,
  deleteImageTask,
  downloadImage,
  exportGalleryImages,
  importGalleryImages,
  createCharacterPortraitWithRules,
  updateCharacterPortraitWithRules
} = useStoryImage()
const dialog = useDialog()
const variableSystem = useVariableSystem()

const thumbnails = ref({})
const previewUrl = ref(null)
const previewTask = ref(null)
const activeCategory = ref('all')
const importFileInput = ref(null)
const createPortraitFileInput = ref(null)
const importStatus = ref(null)
const showMatchConfirm = ref(false)
const matchConfirmItems = ref([])
const showCreatePortraitModal = ref(false)
const createPortraitPreviewUrl = ref('')
const editingPortraitTaskId = ref('')
const createPortraitImageChanged = ref(false)
const longPressTriggeredTaskId = ref('')
let portraitLongPressTimer = null

const createPortraitForm = reactive({
  name: '',
  race: '',
  gender: '',
  favorMin: '',
  favorMax: '',
  customRules: []
})

const isEditingPortrait = computed(() => !!editingPortraitTaskId.value)
const portraitModalTitle = computed(() => isEditingPortrait.value ? '编辑人物形象' : '新增人物形象')
const portraitModalDescription = computed(() => (
  isEditingPortrait.value
    ? '可替换当前人物形象图片，并修改自动匹配规则。名字 / 种族 / 性别至少填写一项；若填写多项，则必须全部匹配。好感度按范围匹配，自定义变量按 DLC canonical 字段精确匹配。'
    : '上传一张人物形象，并设置自动匹配规则。名字 / 种族 / 性别至少填写一项；若填写多项，则必须全部匹配。好感度按范围匹配，自定义变量按 DLC canonical 字段精确匹配。'
))
const portraitModalSubmitLabel = computed(() => isEditingPortrait.value ? '保存人物形象' : '创建人物形象')

// 分类标签定义
const categoryTabs = [
  { id: 'all', label: '全部', icon: 'fas fa-th' },
  { id: 'story', label: '正文图片', icon: 'fas fa-book-open' },
  { id: 'character', label: '人物形象', icon: 'fas fa-users' },
  { id: 'player', label: '玩家形象', icon: 'fas fa-user-shield' }
]

// 所有任务
const allTasks = computed(() => imageTasks.value || [])

// 获取分类数量
function getCategoryCount(catId) {
  if (catId === 'all') return allTasks.value.length
  return allTasks.value.filter(t => (t.category || 'story') === catId).length
}

// 获取分类标签文字
function getCategoryLabel(category) {
  switch (category) {
    case 'character': return '人物'
    case 'player': return '玩家'
    default: return '正文'
  }
}

// DLC 变量设计（用于自定义匹配字段）
const dlcVariableDesign = computed(() => {
  const configDesign = store.config?.variableSystem?.dlcVariableDesign
  if (configDesign) return configDesign

  const creationDlcSnapshot = Array.isArray(store.gameGlobalVars)
    ? store.gameGlobalVars.find(item => item?.name === 'creationDlcSnapshot')?.value
    : null

  return creationDlcSnapshot?.data?.variableDesign || null
})

const customVariableOptions = computed(() => {
  const excludedPaths = new Set([
    '/npcs/[NPC_ID]/姓名',
    '/npcs/[NPC_ID]/种族',
    '/npcs/[NPC_ID]/性别',
    '/npcs/[NPC_ID]/属性/好感度'
  ])

  return getDlcVariableDesignEntries(dlcVariableDesign.value)
    .filter((entry) => entry?.enabled !== false && entry?.entryType !== 'ui_label')
    .filter((entry) => String(entry?.canonicalPath || '').startsWith('/npcs/[NPC_ID]/'))
    .filter((entry) => !excludedPaths.has(String(entry?.canonicalPath || '')))
    .map((entry) => ({
      canonicalPath: entry.canonicalPath,
      label: getDlcVariableDisplayName(
        dlcVariableDesign.value,
        entry.canonicalPath,
        entry.displayName || entry.canonicalPath
      )
    }))
    .sort((a, b) => String(a.label).localeCompare(String(b.label), 'zh-CN'))
})

// 获取显示用的提示词
function getDisplayPrompt(task) {
  if (task.matchRules) {
    return getMatchRuleSummary(task)
  }
  if (task.characterName) {
    return task.characterName
  }
  return (task.prompt || '').substring(0, 40) + ((task.prompt || '').length > 40 ? '...' : '')
}

function getMatchRuleSummary(task) {
  const rules = task?.matchRules
  if (!rules) return '规则形象'

  const parts = []
  if (rules.name) parts.push(`名:${rules.name}`)
  if (rules.race) parts.push(`族:${rules.race}`)
  if (rules.gender) parts.push(`性:${rules.gender}`)
  if (rules.favorMin != null || rules.favorMax != null) {
    parts.push(`感:${rules.favorMin ?? '*'}~${rules.favorMax ?? '*'}`)
  }
  if (Array.isArray(rules.customRules) && rules.customRules.length > 0) {
    parts.push(`自定义:${rules.customRules.length}`)
  }

  return parts.join(' · ') || '规则形象'
}

function hasPromptDetail(task) {
  const hasStoredPrompt = Boolean(String(task?.prompt || '').trim() || String(task?.negativePrompt || '').trim())
  const isPortraitLike = task?.category === 'character' || task?.category === 'player'
  return hasStoredPrompt || isPortraitLike
}

function isLegacyPortraitPlaceholderPrompt(task, promptText) {
  const normalizedPrompt = String(promptText || '').replace(/\s+/g, ' ').trim()
  const characterName = String(task?.characterName || '').trim()
  const candidates = [
    `${characterName} (AI生成)`,
    `${characterName}(AI生成)`,
    `${characterName} (本地上传)`,
    `${characterName}(本地上传)`,
    `${characterName} (网络链接)`,
    `${characterName}(网络链接)`,
    `形象 (AI生成)`,
    `形象(AI生成)`,
    `形象 (本地上传)`,
    `形象(本地上传)`,
    `形象 (网络链接)`,
    `形象(网络链接)`
  ].filter(Boolean)

  return candidates.includes(normalizedPrompt)
}

async function showPromptDetail(task) {
  const positivePrompt = String(task?.prompt || '').trim()
  const negativePrompt = String(task?.negativePrompt || '').trim()
  const isLegacyPlaceholder = isLegacyPortraitPlaceholderPrompt(task, positivePrompt)

  const resolvedPositivePrompt = isLegacyPlaceholder
    ? '该旧图片记录创建时未保存真实的 tag 提示词。请重新生成人物画像后查看。'
    : (positivePrompt || '（无）')

  const resolvedNegativePrompt = isLegacyPlaceholder
    ? (negativePrompt || '（未保存）')
    : (negativePrompt || '（无）')

  const message = [
    '正面提示词：',
    resolvedPositivePrompt,
    '',
    '负面提示词：',
    resolvedNegativePrompt
  ].join('\n')

  await dialog.alert(message, {
    title: `${task?.characterName || '当前图片'} · 生成提示词`
  })
}

// 根据分类过滤任务
const filteredTasks = computed(() => {
  if (activeCategory.value === 'all') return allTasks.value
  return allTasks.value.filter(t => (t.category || 'story') === activeCategory.value)
})

// 按时间排序
const sortedFilteredTasks = computed(() => {
  return [...filteredTasks.value].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
})

// 空状态提示文字
const emptyHintText = computed(() => {
  switch (activeCategory.value) {
    case 'story': return '暂无正文图片'
    case 'character': return '暂无人物形象'
    case 'player': return '暂无玩家形象'
    default: return '暂无图片记录'
  }
})

const emptySubText = computed(() => {
  switch (activeCategory.value) {
    case 'story': return '在文生图设置中生成图片后将显示在此处'
    case 'character': return 'NPC上传或AI生成的形象将显示在此处'
    case 'player': return '玩家上传的形象将显示在此处'
    default: return '在文生图设置中生成图片后将显示在此处'
  }
})

// 加载缩略图
watch(() => props.visible, async (visible) => {
  if (visible) {
    await loadThumbnails()
  } else {
    closePreview()
    closeCreatePortraitModal()
    thumbnails.value = {}
  }
})

async function loadThumbnails() {
  for (const task of allTasks.value) {
    if (task.status === 'completed' && !thumbnails.value[task.id]) {
      try {
        const url = await getImageUrl(task)
        if (url) {
          thumbnails.value[task.id] = url
        }
      } catch (e) {
        console.warn('[ImageGallery] 加载缩略图失败:', e)
      }
    }
  }
}

async function previewImage(task) {
  if (task.status !== 'completed') return
  try {
    const url = await getImageUrl(task)
    if (url) {
      previewUrl.value = url
      previewTask.value = task
    }
  } catch (e) {
    console.warn('[ImageGallery] 预览失败:', e)
  }
}

function closePreview() {
  previewUrl.value = null
  previewTask.value = null
}

async function handleDelete(task) {
  const confirmed = await dialog.confirm('确定要删除此图片吗？')
  if (!confirmed) return

  if (previewTask.value?.id === task.id) {
    closePreview()
  }
  delete thumbnails.value[task.id]

  await deleteImageTask(task.id)
}

async function handleDownload(task) {
  await downloadImage(task)
}

// === 导出功能 ===
async function handleExport() {
  try {
    await exportGalleryImages(activeCategory.value)
  } catch (e) {
    await dialog.alert(e.message || '导出失败')
  }
}

// === 导入功能 ===
function triggerImport() {
  importFileInput.value?.click()
}

async function handleImportFile(event) {
  const file = event.target.files?.[0]
  if (!file) return
  event.target.value = ''

  importStatus.value = { type: 'loading', icon: 'fas fa-spinner fa-spin', message: '正在导入...' }

  try {
    const result = await importGalleryImages(file)

    if (result.imported === 0 && result.skipped > 0) {
      importStatus.value = { type: 'warning', icon: 'fas fa-exclamation-circle', message: `全部 ${result.skipped} 张图片已存在，跳过导入` }
    } else {
      importStatus.value = { type: 'success', icon: 'fas fa-check-circle', message: `成功导入 ${result.imported} 张图片${result.skipped > 0 ? `，跳过 ${result.skipped} 张已存在` : ''}` }
    }

    // 刷新缩略图
    await loadThumbnails()

    // 处理人物形象匹配
    if (result.matched && result.matched.length > 0) {
      await showCharacterMatchConfirmDialog(result.matched)
    }

    // 5秒后自动隐藏成功/警告提示
    setTimeout(() => {
      if (importStatus.value?.type === 'success' || importStatus.value?.type === 'warning') {
        importStatus.value = null
      }
    }, 5000)
  } catch (e) {
    console.error('[ImageGallery] 导入失败:', e)
    importStatus.value = { type: 'error', icon: 'fas fa-times-circle', message: e.message || '导入失败' }
  }
}

async function showCharacterMatchConfirmDialog(matchedItems) {
  const state = variableSystem.getSystemState?.() || {}
  const npcs = state.npcs || {}
  const player = state.player || {}

  // 按 characterName 分组，取最新的
  const nameMap = new Map()
  for (const item of matchedItems) {
    const existing = nameMap.get(item.characterName)
    if (!existing || (item.createdAt || 0) > (existing.createdAt || 0)) {
      nameMap.set(item.characterName, item)
    }
  }

  const items = []
  for (const [charName, matchData] of nameMap) {
    let foundCharId = null
    let hasExisting = false

    // 检查玩家
    const playerName = player.姓名 || player.name || ''
    if (playerName && playerName === charName) {
      foundCharId = 'Player'
      hasExisting = !!player.portraitUrl
    }

    // 检查 NPC
    if (!foundCharId) {
      for (const [npcId, npc] of Object.entries(npcs)) {
        const npcName = npc.姓名 || npc.name || npcId
        if (npcName === charName) {
          foundCharId = npcId
          hasExisting = !!npc.portraitUrl
          break
        }
      }
    }

    if (foundCharId) {
      let thumbUrl = null
      try {
        thumbUrl = URL.createObjectURL(matchData.blob)
      } catch {}

      items.push({
        characterName: charName,
        charId: foundCharId,
        taskId: matchData.taskId,
        blob: matchData.blob,
        thumbUrl,
        hasExisting,
        selected: !hasExisting
      })
    }
  }

  if (items.length > 0) {
    matchConfirmItems.value = items
    showMatchConfirm.value = true
  }
}

async function applyCharacterMatches() {
  const selectedItems = matchConfirmItems.value.filter(item => item.selected)

  for (const item of selectedItems) {
    try {
      const dataUrl = await blobToDataUrl(item.blob)
      if (dataUrl) {
        variableSystem.updateCharacterData(item.charId, { portraitUrl: dataUrl })
      }
    } catch (e) {
      console.warn('[ImageGallery] 设置角色形象失败:', item.characterName, e)
    }
  }

  // 清理缩略图 URL
  for (const item of matchConfirmItems.value) {
    if (item.thumbUrl) {
      try { URL.revokeObjectURL(item.thumbUrl) } catch {}
    }
  }

  showMatchConfirm.value = false
  matchConfirmItems.value = []

  if (selectedItems.length > 0 && store.currentSaveId) {
    await store.saveGame()
  }
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

// === 人物形象新增 / 编辑 ===
const PORTRAIT_LONG_PRESS_DURATION = 520

function canEditPortraitTask(task) {
  return task?.status === 'completed' && task?.category === 'character'
}

function clearPortraitLongPressTimer() {
  if (portraitLongPressTimer) {
    clearTimeout(portraitLongPressTimer)
    portraitLongPressTimer = null
  }
}

function resetCreatePortraitForm() {
  editingPortraitTaskId.value = ''
  createPortraitImageChanged.value = false
  createPortraitPreviewUrl.value = ''
  createPortraitForm.name = ''
  createPortraitForm.race = ''
  createPortraitForm.gender = ''
  createPortraitForm.favorMin = ''
  createPortraitForm.favorMax = ''
  createPortraitForm.customRules = []
}

function fillCreatePortraitFormFromTask(task) {
  const rules = task?.matchRules || {}
  createPortraitImageChanged.value = false
  createPortraitForm.name = String(rules.name || task?.characterName || '').trim()
  createPortraitForm.race = String(rules.race || '').trim()
  createPortraitForm.gender = String(rules.gender || '').trim()
  createPortraitForm.favorMin = rules.favorMin == null ? '' : String(rules.favorMin)
  createPortraitForm.favorMax = rules.favorMax == null ? '' : String(rules.favorMax)
  createPortraitForm.customRules = Array.isArray(rules.customRules)
    ? rules.customRules.map((rule) => ({
        canonicalPath: String(rule?.canonicalPath || '').trim(),
        displayName: String(rule?.displayName || '').trim(),
        expectedValue: String(rule?.expectedValue ?? rule?.value ?? '').trim()
      }))
    : []
}

function openCreatePortraitModal() {
  resetCreatePortraitForm()
  showCreatePortraitModal.value = true
}

async function openEditPortraitModal(task) {
  if (!canEditPortraitTask(task)) return

  resetCreatePortraitForm()
  editingPortraitTaskId.value = task.id
  fillCreatePortraitFormFromTask(task)

  try {
    createPortraitPreviewUrl.value = thumbnails.value[task.id] || await getImageUrl(task) || ''
  } catch (e) {
    console.warn('[ImageGallery] 加载待编辑人物形象失败:', e)
    createPortraitPreviewUrl.value = ''
  }

  showCreatePortraitModal.value = true
}

function closeCreatePortraitModal() {
  clearPortraitLongPressTimer()
  longPressTriggeredTaskId.value = ''
  showCreatePortraitModal.value = false
  resetCreatePortraitForm()
}

function triggerCreatePortraitFile() {
  createPortraitFileInput.value?.click()
}

function handleCreatePortraitFile(event) {
  const file = event.target.files?.[0]
  if (!file) return
  event.target.value = ''

  const reader = new FileReader()
  reader.onload = (e) => {
    createPortraitPreviewUrl.value = String(e.target?.result || '')
    createPortraitImageChanged.value = true
  }
  reader.readAsDataURL(file)
}

function handleCardPointerDown(task, event) {
  if (!canEditPortraitTask(task)) return
  if (event.pointerType === 'mouse' && event.button !== 0) return

  clearPortraitLongPressTimer()
  longPressTriggeredTaskId.value = ''

  portraitLongPressTimer = window.setTimeout(() => {
    longPressTriggeredTaskId.value = String(task.id || '')
    openEditPortraitModal(task)
  }, PORTRAIT_LONG_PRESS_DURATION)
}

function handleCardPointerUp() {
  clearPortraitLongPressTimer()
}

function handleCardPointerCancel() {
  clearPortraitLongPressTimer()
}

async function handleCardClick(task) {
  const blockedTaskId = longPressTriggeredTaskId.value
  if (blockedTaskId) {
    longPressTriggeredTaskId.value = ''
    if (blockedTaskId === String(task?.id || '')) {
      return
    }
  }

  await previewImage(task)
}

async function handleCardContextMenu(task) {
  if (!canEditPortraitTask(task)) return
  clearPortraitLongPressTimer()
  longPressTriggeredTaskId.value = String(task.id || '')
  await openEditPortraitModal(task)
}

function addCustomRuleRow() {
  createPortraitForm.customRules.push({
    canonicalPath: '',
    displayName: '',
    expectedValue: ''
  })
}

function removeCustomRuleRow(index) {
  createPortraitForm.customRules.splice(index, 1)
}

function syncCustomRuleDisplayName(rule) {
  const option = customVariableOptions.value.find(item => item.canonicalPath === rule.canonicalPath)
  rule.displayName = option?.label || rule.canonicalPath || ''
}

async function submitCreatePortrait() {
  const isEditing = isEditingPortrait.value
  const targetTaskId = editingPortraitTaskId.value

  if (!isEditing && !createPortraitPreviewUrl.value) {
    await dialog.alert('请先选择一张图片')
    return
  }

  if (!createPortraitForm.name && !createPortraitForm.race && !createPortraitForm.gender) {
    await dialog.alert('名字、种族、性别至少填写一项')
    return
  }

  const favorMin = createPortraitForm.favorMin === '' ? null : Number(createPortraitForm.favorMin)
  const favorMax = createPortraitForm.favorMax === '' ? null : Number(createPortraitForm.favorMax)

  if ((favorMin != null && Number.isNaN(favorMin)) || (favorMax != null && Number.isNaN(favorMax))) {
    await dialog.alert('好感度范围必须是数字')
    return
  }

  if (favorMin != null && favorMax != null && favorMin > favorMax) {
    await dialog.alert('好感度最小值不能大于最大值')
    return
  }

  const customRules = []
  for (const rule of createPortraitForm.customRules) {
    const canonicalPath = String(rule.canonicalPath || '').trim()
    const expectedValue = String(rule.expectedValue || '').trim()

    if (!canonicalPath && !expectedValue) continue

    if (!canonicalPath || !expectedValue) {
      await dialog.alert('每条自定义变量规则都需要同时填写字段和值')
      return
    }

    customRules.push({
      canonicalPath,
      displayName: rule.displayName || canonicalPath,
      expectedValue
    })
  }

  const matchRules = {
    name: createPortraitForm.name,
    race: createPortraitForm.race,
    gender: createPortraitForm.gender,
    favorMin,
    favorMax,
    customRules
  }

  const result = isEditing
    ? await updateCharacterPortraitWithRules(targetTaskId, {
        imageSource: createPortraitImageChanged.value ? createPortraitPreviewUrl.value : '',
        matchRules
      })
    : await createCharacterPortraitWithRules(createPortraitPreviewUrl.value, matchRules)

  if (!result) {
    await dialog.alert(isEditing ? '人物形象更新失败' : '人物形象创建失败')
    return
  }

  if (isEditing && targetTaskId) {
    delete thumbnails.value[targetTaskId]
  }

  closeCreatePortraitModal()
  activeCategory.value = 'character'
  await loadThumbnails()

  const successMessage = isEditing ? '人物形象已更新' : '人物形象已创建'
  importStatus.value = { type: 'success', icon: 'fas fa-check-circle', message: successMessage }

  setTimeout(() => {
    if (importStatus.value?.message === successMessage) {
      importStatus.value = null
    }
  }, 4000)
}

async function clearAllImages() {
  const categoryLabel = activeCategory.value === 'all' ? '所有' : getCategoryLabel(activeCategory.value)
  const confirmed = await dialog.confirm(`确定要清空${categoryLabel}图片吗？此操作不可撤销。`)
  if (!confirmed) return

  const tasksToDelete = activeCategory.value === 'all'
    ? [...(store.storyImageTasks || [])]
    : [...(store.storyImageTasks || [])].filter(t => (t.category || 'story') === activeCategory.value)
  
  for (const task of tasksToDelete) {
    if (previewTask.value?.id === task.id) {
      closePreview()
    }
    delete thumbnails.value[task.id]
    await deleteImageTask(task.id)
  }
}

onBeforeUnmount(() => {
  clearPortraitLongPressTimer()
  closePreview()
  // 清理人物匹配缩略图
  for (const item of matchConfirmItems.value) {
    if (item.thumbUrl) {
      try { URL.revokeObjectURL(item.thumbUrl) } catch {}
    }
  }
})
</script>

<style scoped>
.gallery-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1500;
  backdrop-filter: blur(5px);
}

.gallery-modal {
  width: 90%;
  max-width: 1000px;
  height: 80vh;
  background: linear-gradient(135deg, rgba(20, 18, 15, 0.95), rgba(30, 25, 20, 0.95));
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 10px 40px rgba(0,0,0,0.6), inset 0 1px 0 rgba(212, 168, 83, 0.1);
}

.gallery-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background: rgba(0, 0, 0, 0.3);
  border-bottom: 1px solid rgba(212, 168, 83, 0.15);
}

.header-title {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #d4a853;
  font-weight: bold;
  font-size: 18px;
}

.image-count {
  font-size: 12px;
  background: rgba(212, 168, 83, 0.15);
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: normal;
  color: rgba(212, 168, 83, 0.8);
}

.header-actions {
  display: flex;
  gap: 8px;
}

.header-btn {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.5);
  width: 32px;
  height: 32px;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}
.header-btn:hover { 
  color: #f87171; 
  border-color: rgba(248, 113, 113, 0.3);
  background: rgba(248, 113, 113, 0.1);
}

.close-btn {
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  font-size: 18px;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  transition: all 0.2s;
}
.close-btn:hover { 
  color: #fff; 
  background: rgba(255, 255, 255, 0.1);
}

/* 分类标签栏 */
.gallery-tabs {
  display: flex;
  gap: 4px;
  padding: 10px 20px;
  background: rgba(0, 0, 0, 0.15);
  border-bottom: 1px solid rgba(212, 168, 83, 0.1);
}

.tab-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  color: rgba(255, 255, 255, 0.45);
  cursor: pointer;
  font-size: 12px;
  font-family: inherit;
  transition: all 0.25s ease;
  white-space: nowrap;
}

.tab-btn:hover {
  color: rgba(255, 255, 255, 0.7);
  border-color: rgba(212, 168, 83, 0.25);
  background: rgba(212, 168, 83, 0.05);
}

.tab-btn.active {
  color: #d4a853;
  border-color: rgba(212, 168, 83, 0.5);
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.12), rgba(212, 168, 83, 0.05));
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.1);
}

.tab-btn i {
  font-size: 11px;
}

.tab-count {
  font-size: 10px;
  background: rgba(212, 168, 83, 0.15);
  padding: 1px 6px;
  border-radius: 8px;
  min-width: 18px;
  text-align: center;
}

.tab-btn.active .tab-count {
  background: rgba(212, 168, 83, 0.25);
  color: #d4a853;
}

.gallery-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.empty-hint {
  text-align: center;
  color: rgba(255, 255, 255, 0.3);
  margin-top: 80px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.empty-icon {
  font-size: 48px;
  opacity: 0.3;
}

.empty-hint p {
  margin: 0;
  font-size: 16px;
}

.empty-sub {
  font-size: 13px !important;
  opacity: 0.6;
}

.image-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
}

.image-card {
  position: relative;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s ease;
}

.image-card:hover {
  border-color: rgba(212, 168, 83, 0.4);
  transform: translateY(-3px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.4);
}

.image-card.failed {
  border-color: rgba(248, 113, 113, 0.3);
}

.image-card.generating {
  border-color: rgba(96, 165, 250, 0.3);
}

.card-thumbnail {
  width: 100%;
  aspect-ratio: 3/4;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
}

.card-thumbnail img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  image-rendering: auto;
  -ms-interpolation-mode: bicubic;
  backface-visibility: hidden;
  transform: translateZ(0);
  transition: transform 0.3s;
}

.image-card:hover .card-thumbnail img {
  transform: translateZ(0) scale(1.015);
}

.generating-overlay, .failed-overlay, .loading-overlay {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.4);
  font-size: 14px;
}

.generating-overlay {
  color: #60a5fa;
}

.generating-overlay i {
  font-size: 24px;
}

.failed-overlay {
  color: #f87171;
}

.failed-overlay i {
  font-size: 24px;
}

.loading-overlay i {
  font-size: 32px;
  opacity: 0.3;
}

/* 人物名字标签 */
.char-name-tag {
  position: absolute;
  top: 8px;
  left: 8px;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  background: rgba(0, 0, 0, 0.7);
  border: 1px solid rgba(212, 168, 83, 0.4);
  border-radius: 12px;
  color: #d4a853;
  font-size: 11px;
  backdrop-filter: blur(4px);
  z-index: 5;
  max-width: calc(100% - 60px);
  min-width: 0;
}

.char-name-tag i {
  font-size: 10px;
  flex-shrink: 0;
}

.char-name-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.prompt-detail-btn {
  width: 18px;
  height: 18px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: rgba(212, 168, 83, 0.16);
  color: rgba(212, 168, 83, 0.95);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.2s ease;
}

.prompt-detail-btn:hover {
  background: rgba(212, 168, 83, 0.28);
  color: #fff3d1;
  box-shadow: 0 0 8px rgba(212, 168, 83, 0.22);
}

.prompt-detail-btn i {
  font-size: 10px;
}

.card-info {
  padding: 10px 12px;
}

.info-prompt {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  line-height: 1.4;
  height: 34px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.info-meta {
  display: flex;
  gap: 8px;
  margin-top: 6px;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.3);
  flex-wrap: wrap;
}

/* 分类标签颜色 */
.category-tag {
  padding: 1px 5px;
  border-radius: 3px;
  font-size: 9px;
  font-weight: bold;
  letter-spacing: 0.5px;
}

.category-tag.cat-story {
  color: rgba(96, 165, 250, 0.8);
  background: rgba(96, 165, 250, 0.1);
}

.category-tag.cat-character {
  color: rgba(192, 132, 252, 0.8);
  background: rgba(192, 132, 252, 0.1);
}

.category-tag.cat-player {
  color: rgba(74, 222, 128, 0.8);
  background: rgba(74, 222, 128, 0.1);
}

.seed-tag {
  background: rgba(212, 168, 83, 0.1);
  padding: 1px 4px;
  border-radius: 3px;
  color: rgba(212, 168, 83, 0.6);
}

.card-actions {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s;
}

.image-card:hover .card-actions {
  opacity: 1;
}

.action-btn {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: none;
  background: rgba(0, 0, 0, 0.6);
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  backdrop-filter: blur(5px);
  transition: all 0.2s;
}

.action-btn:hover {
  background: rgba(0, 0, 0, 0.8);
  color: #fff;
}

.action-btn.download:hover { color: #4ade80; }
.action-btn.delete:hover { color: #f87171; }

/* 预览弹窗 */
.preview-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  cursor: pointer;
}

.preview-container {
  position: relative;
  max-width: 90vw;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: default;
}

.preview-image {
  max-width: 90vw;
  max-height: 75vh;
  object-fit: contain;
  image-rendering: auto;
  -ms-interpolation-mode: bicubic;
  border-radius: 8px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
}

.preview-info {
  margin-top: 16px;
  text-align: center;
  max-width: 600px;
}

.preview-char-name {
  color: #d4a853;
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.preview-char-name i {
  font-size: 14px;
}

.preview-prompt {
  color: rgba(255, 255, 255, 0.7);
  font-size: 13px;
  line-height: 1.5;
  word-break: break-all;
}

.preview-params {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
  justify-content: center;
}

.preview-params span {
  font-size: 11px;
  color: rgba(212, 168, 83, 0.7);
  background: rgba(212, 168, 83, 0.1);
  padding: 2px 8px;
  border-radius: 4px;
}

.preview-close {
  position: absolute;
  top: -40px;
  right: -10px;
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  font-size: 24px;
  cursor: pointer;
  transition: color 0.2s;
}
.preview-close:hover { color: #fff; }

.preview-download {
  position: absolute;
  top: -40px;
  right: 30px;
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  font-size: 20px;
  cursor: pointer;
  transition: color 0.2s;
}
.preview-download:hover { color: #4ade80; }

/* 导入导出按钮 */
.export-btn:hover {
  color: #4ade80 !important;
  border-color: rgba(74, 222, 128, 0.3) !important;
  background: rgba(74, 222, 128, 0.1) !important;
}

.import-btn:hover {
  color: #60a5fa !important;
  border-color: rgba(96, 165, 250, 0.3) !important;
  background: rgba(96, 165, 250, 0.1) !important;
}

/* 导入状态提示 */
.import-status {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  font-size: 13px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.import-status.loading {
  color: #60a5fa;
  background: rgba(96, 165, 250, 0.08);
}

.import-status.success {
  color: #4ade80;
  background: rgba(74, 222, 128, 0.08);
}

.import-status.warning {
  color: #fbbf24;
  background: rgba(251, 191, 36, 0.08);
}

.import-status.error {
  color: #f87171;
  background: rgba(248, 113, 113, 0.08);
}

.dismiss-btn {
  margin-left: auto;
  background: transparent;
  border: none;
  color: inherit;
  opacity: 0.5;
  cursor: pointer;
  font-size: 12px;
  padding: 2px;
}
.dismiss-btn:hover { opacity: 1; }

.text-input-like {
  width: 100%;
  height: 40px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid rgba(212, 168, 83, 0.22);
  background: rgba(0, 0, 0, 0.24);
  color: rgba(255, 255, 255, 0.88);
  outline: none;
  transition: all 0.2s ease;
  box-sizing: border-box;
}

.text-input-like:focus {
  border-color: rgba(212, 168, 83, 0.5);
  box-shadow: 0 0 0 2px rgba(212, 168, 83, 0.12);
}

.text-input-like::placeholder {
  color: rgba(255, 255, 255, 0.35);
}

/* 人物匹配确认弹窗 */
.match-confirm-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2100;
}

.match-confirm-modal {
  width: 90%;
  max-width: 420px;
  background: linear-gradient(135deg, rgba(25, 22, 18, 0.98), rgba(35, 30, 25, 0.98));
  border: 1px solid rgba(212, 168, 83, 0.35);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);
}

.match-confirm-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 18px;
  background: rgba(0, 0, 0, 0.3);
  color: #d4a853;
  font-weight: bold;
  font-size: 15px;
  border-bottom: 1px solid rgba(212, 168, 83, 0.15);
}

.match-confirm-body {
  padding: 14px 18px;
  max-height: 300px;
  overflow-y: auto;
}

.match-desc {
  margin: 0 0 12px 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
  line-height: 1.5;
}

.match-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.match-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 8px;
  transition: border-color 0.2s;
}

.match-item:hover {
  border-color: rgba(212, 168, 83, 0.25);
}

.match-thumb {
  width: 40px;
  height: 40px;
  border-radius: 6px;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border: 1px solid rgba(212, 168, 83, 0.2);
}

.match-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.match-thumb i {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.2);
}

.match-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.match-name {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.85);
  font-weight: 500;
}

.match-status {
  font-size: 11px;
  color: rgba(74, 222, 128, 0.7);
}

.match-status.has-portrait {
  color: rgba(251, 191, 36, 0.7);
}

.match-checkbox {
  position: relative;
  display: flex;
  align-items: center;
  cursor: pointer;
  flex-shrink: 0;
}

.match-checkbox input {
  width: 18px;
  height: 18px;
  accent-color: #d4a853;
  cursor: pointer;
}

.match-confirm-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(0, 0, 0, 0.15);
}

.match-btn {
  padding: 7px 16px;
  border-radius: 6px;
  border: none;
  font-size: 13px;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.2s;
}

.match-btn.cancel {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.5);
}
.match-btn.cancel:hover {
  color: rgba(255, 255, 255, 0.8);
  border-color: rgba(255, 255, 255, 0.2);
}

.match-btn.confirm {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.25), rgba(212, 168, 83, 0.15));
  border: 1px solid rgba(212, 168, 83, 0.4);
  color: #d4a853;
}
.match-btn.confirm:hover {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.35), rgba(212, 168, 83, 0.25));
  box-shadow: 0 0 12px rgba(212, 168, 83, 0.15);
}

.match-btn.confirm i {
  margin-right: 4px;
}

/* 动画 */
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

/* 响应式 */
@media (max-width: 768px) {
  .image-grid {
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 10px;
  }
  
  .card-actions {
    opacity: 1;
  }
  
  .gallery-modal {
    width: 95%;
    height: 85vh;
  }

  .gallery-tabs {
    padding: 8px 12px;
    gap: 3px;
    overflow-x: auto;
    scrollbar-width: none;
    -ms-overflow-style: none;
  }

  .gallery-tabs::-webkit-scrollbar {
    display: none;
  }

  .tab-btn {
    padding: 5px 10px;
    font-size: 11px;
  }

  .tab-btn i {
    font-size: 10px;
  }

  .char-name-tag {
    font-size: 10px;
    padding: 2px 6px;
  }

  .match-confirm-modal {
    width: 95%;
  }
}
</style>
