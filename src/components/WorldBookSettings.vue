<template>
  <Transition name="settings">
    <div v-if="visible" class="world-book-settings-screen">
      <!-- 背景层 -->
      <div class="background-layer">
        <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
        <div class="bg-gradient"></div>
        <div class="bg-overlay"></div>
      </div>

      <div class="main-content">
        <!-- 标题区域 -->
        <div class="header-section">
          <div class="header-icon">
            <i class="fas fa-book-atlas"></i>
          </div>
          <h2 class="page-title">{{ currentModeTitle }}</h2>
          <p class="page-subtitle">{{ currentModeSubtitle }}</p>
          <div class="title-decoration">
            <span class="deco-line"></span>
            <span class="deco-diamond"></span>
            <span class="deco-line"></span>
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
            <Transition name="fade-slide" mode="out-in">
              <!-- 详情视图 (编辑模式) -->
              <div v-if="selectedPack" class="detail-view" key="detail">
                <template v-if="isStoryBook(selectedPack)">
                  <div class="detail-header detail-header-compact">
                    <button
                      class="icon-btn back-icon-btn"
                      @click="saveAndBack"
                      @mouseenter="soundManager.playHover()"
                      title="保存并返回"
                    >
                      <i class="fas fa-arrow-left"></i>
                    </button>
                    <button
                      v-if="isBuiltinPack(selectedPack)"
                      class="builtin-badge detail-builtin-badge"
                      @click="restoreBuiltinPack(selectedPack)"
                      @mouseenter="soundManager.playHover()"
                      title="恢复默认"
                    >
                      内置
                    </button>
                    <div class="detail-title-group">
                      <div class="detail-meta">
                        <span>{{ selectedPack.storyGraph?.nodes?.length || 0 }} 个节点</span>
                        <span class="divider">•</span>
                        <span>{{ selectedPack.storyGraph?.edges?.length || 0 }} 条连线</span>
                        <span class="divider">•</span>
                        <button class="text-btn" @click="savePackData">保存修改</button>
                      </div>
                    </div>
                  </div>

                  <div class="storybook-detail-shell">
                    <StoryBookGraphEditor
                      :pack-name="selectedPack.name"
                      :story-graph="selectedPack.storyGraph"
                      :api-presets="storyApiPresets"
                      :ai-loading="storyAiLoading"
                      @update:pack-name="updateStoryBookName"
                      @update:story-graph="updateStoryGraph"
                      @generate-storyline="generateStorylineByAi"
                      @manual-judge="manualJudgeCurrentNode"
                      @clear-storyline="clearStorylineGraph"
                    />
                  </div>
                </template>

                <template v-else>
                  <div class="detail-header">
                    <button
                      class="icon-btn back-icon-btn"
                      @click="saveAndBack"
                      @mouseenter="soundManager.playHover()"
                      title="保存并返回"
                    >
                      <i class="fas fa-arrow-left"></i>
                    </button>
                    <button
                      v-if="isBuiltinPack(selectedPack)"
                      class="builtin-badge detail-builtin-badge"
                      @click="restoreBuiltinPack(selectedPack)"
                      @mouseenter="soundManager.playHover()"
                      title="恢复默认"
                    >
                      内置
                    </button>
                    <div class="detail-title-group">
                      <input
                        v-model="selectedPack.name"
                        class="pack-title-input"
                        placeholder="世界书名称"
                        @change="markDirty"
                      />
                      <div class="detail-meta">
                        <span>{{ selectedPack.entries.length }} 个条目</span>
                        <span class="divider">•</span>
                        <button class="text-btn" @click="savePackData">保存修改</button>
                      </div>
                    </div>
                    <div class="detail-actions">
                      <button
                        class="btn primary small"
                        @click="addEntry"
                        @mouseenter="soundManager.playHover()"
                      >
                        <i class="fas fa-plus"></i> 新建条目
                      </button>
                    </div>
                  </div>

                  <div class="detail-scroll-area">
                    <div class="entries-list">
                      <div
                        v-for="entry in selectedPackEntriesInSendOrder"
                        :key="entry.uid || entry.id || entry.comment"
                        class="entry-item"
                        :class="{ expanded: entry.expanded, disabled: !entry.enabled }"
                      >
                        <div class="entry-header" @click="toggleEntry(entry)" @mouseenter="soundManager.playHover()">
                          <div class="header-left">
                            <div
                              class="status-indicator"
                              :class="{ active: entry.enabled }"
                              :title="entry.enabled ? '点击禁用条目' : '点击启用条目'"
                              @click.stop="toggleEnabled(entry)"
                            >
                              <div class="status-dot"></div>
                            </div>
                            <input
                              v-model="entry.comment"
                              class="entry-name-input"
                              placeholder="未命名条目"
                              @click.stop
                              @change="markDirty"
                            />
                            <div class="tag-preview" v-if="!entry.expanded">
                              <!-- 触发模式标签：无主关键词即视为常驻模式；
                                   有主关键词时显示关键词模式。 -->
                              <span class="mini-tag blue" v-if="entry.constant || !entry.keysStr || !entry.keysStr.trim()">常驻</span>
                              <span class="mini-tag green" v-else>关键词</span>
                              <span class="mini-tag purple" v-if="entry.selective && entry.secondaryKeysStr && entry.secondaryKeysStr.trim()">选择性</span>
                              <span class="mini-tag orange" v-if="entry.excludeRecursion">不可递归</span>
                              <span class="mini-tag red" v-if="entry.preventRecursion">防递归</span>
                            </div>
                          </div>
                          <div class="header-right">
                            <button class="icon-btn delete-entry" @click.stop="deleteEntry(entry)" title="删除条目">
                              <i class="fas fa-trash-alt"></i>
                            </button>
                            <i class="fas fa-chevron-down expand-icon"></i>
                          </div>
                        </div>

                        <Transition name="expand">
                          <div class="entry-body" v-show="entry.expanded">
                            <div class="form-group">
                              <div class="group-label">主要关键字 (Key)</div>
                              <textarea
                                v-model="entry.keysStr"
                                class="dark-input keys-input"
                                placeholder="输入触发词，用逗号分隔 (留空则为常驻)"
                                rows="1"
                                @change="markDirty"
                              ></textarea>
                            </div>

                            <div class="logic-section">
                              <div class="logic-header" @click="entry.showLogic = !entry.showLogic">
                                <span>逻辑与高级设置</span>
                                <i class="fas" :class="entry.showLogic ? 'fa-chevron-down' : 'fa-chevron-right'"></i>
                              </div>
                              <div class="logic-content" v-show="entry.showLogic">
                                <div class="form-row">
                                  <div class="form-group half">
                                    <div class="group-label">逻辑关键字 (且/And)</div>
                                    <textarea
                                      v-model="entry.secondaryKeysStr"
                                      class="dark-input"
                                      placeholder="需同时满足这些词"
                                      rows="1"
                                      @change="markDirty"
                                    ></textarea>
                                  </div>
                                  <div class="form-group half">
                                    <div class="group-label">排除关键字 (非/Not)</div>
                                    <textarea
                                      v-model="entry.excludeKeysStr"
                                      class="dark-input"
                                      placeholder="出现这些词时不触发"
                                      rows="1"
                                      @change="markDirty"
                                    ></textarea>
                                  </div>
                                </div>

                                <div class="properties-row">
                                  <div class="prop-item">
                                    <label>插入顺序 (Order)</label>
                                    <input type="number" v-model.number="entry.order" class="dark-input number" @input="markDirtyAndSortEntries" @change="markDirtyAndSortEntries">
                                  </div>
                                  <div class="prop-item">
                                    <label>位置 (Position)</label>
                                    <select v-model.number="entry.position" class="dark-input" style="width: 120px" @change="markDirtyAndSortEntries">
                                      <option :value="0">Before Char</option>
                                      <option :value="1">After Char</option>
                                      <option :value="4">@Depth</option>
                                    </select>
                                  </div>
                                  <div class="prop-item" v-if="entry.position === 4">
                                    <label>深度 (Depth)</label>
                                    <input type="number" v-model.number="entry.depth" class="dark-input number" @input="markDirtyAndSortEntries" @change="markDirtyAndSortEntries">
                                  </div>
                                  <div class="prop-item">
                                    <label>概率 (%)</label>
                                    <input type="number" v-model.number="entry.probability" class="dark-input number" min="0" max="100" @change="markDirty">
                                  </div>
                                  <div class="prop-item checkbox">
                                    <label>
                                      <input type="checkbox" v-model="entry.constant" @change="markDirty">
                                      <span>强制常驻 (Constant)</span>
                                    </label>
                                  </div>
                                  <div class="prop-item checkbox">
                                    <label>
                                      <input type="checkbox" v-model="entry.selective" @change="markDirty">
                                      <span>选择性 (Selective)</span>
                                    </label>
                                  </div>
                                </div>

                                <div class="properties-row recursion-row">
                                  <div class="prop-item checkbox">
                                    <label>
                                      <input type="checkbox" v-model="entry.excludeRecursion" @change="markDirty">
                                      <span>不可递归 (Non-Recursable)</span>
                                    </label>
                                    <div class="prop-hint">此条目的内容不会被其他条目的关键词扫描到</div>
                                  </div>
                                  <div class="prop-item checkbox">
                                    <label>
                                      <input type="checkbox" v-model="entry.preventRecursion" @change="markDirty">
                                      <span>防止进一步递归 (Prevent Recursion)</span>
                                    </label>
                                    <div class="prop-hint">此条目被激活后，不再触发更多的递归扫描</div>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div class="form-group content-group">
                              <div class="group-label">内容 (Content)</div>
                              <textarea
                                v-model="entry.content"
                                class="dark-input content-textarea"
                                placeholder="输入条目内容..."
                                @change="markDirty"
                              ></textarea>
                            </div>
                          </div>
                        </Transition>
                      </div>
                    </div>
                  </div>
                </template>
              </div>

              <!-- 列表视图 -->
              <div v-else class="list-view" key="list">
                <!-- 顶部操作栏 -->
                <div class="top-actions">
                  <div class="action-group">
                    <div class="file-input-wrapper">
                      <button
                        class="btn primary icon-only"
                        @click="triggerFileInput"
                        @mouseenter="soundManager.playHover()"
                        :title="importButtonLabel"
                      >
                        <i class="fas fa-file-import"></i>
                      </button>
                      <input
                        type="file"
                        ref="fileInput"
                        accept=".json"
                        style="display: none"
                        @change="handleFileImport"
                      />
                    </div>
                    <button
                      class="btn light icon-only"
                      @click="createNewPack"
                      @mouseenter="soundManager.playHover()"
                      :title="createButtonLabel"
                    >
                      <i class="fas fa-plus"></i>
                    </button>
                  </div>
                  <div class="mode-select-group">
                    <button
                      class="mode-btn"
                      :class="{ active: activeMode === 'worldbook' }"
                      @click="activeMode = 'worldbook'"
                      @mouseenter="soundManager.playHover()"
                      title="世界书设置"
                    >
                      <i class="fas fa-book"></i>
                    </button>
                    <button
                      class="mode-btn"
                      :class="{ active: activeMode === 'storybook' }"
                      @click="activeMode = 'storybook'"
                      @mouseenter="soundManager.playHover()"
                      title="剧情书设置"
                    >
                      <i class="fas fa-diagram-project"></i>
                    </button>
                  </div>
                </div>

                <!-- 世界书列表 -->
                <div class="pack-list-container">
                  <div class="pack-list">
                    <div
                      v-for="pack in filteredPacks"
                      :key="pack.id"
                      class="pack-item"
                      :class="{ active: isPackActive(pack) }"
                      @click="viewDetails(pack)"
                      @mouseenter="soundManager.playHover()"
                    >
                      <div class="item-glow"></div>
                      <button
                        v-if="isBuiltinPack(pack)"
                        class="builtin-badge"
                        @click.stop="restoreBuiltinPack(pack)"
                        @mouseenter="soundManager.playHover()"
                        title="恢复默认"
                      >
                        内置
                      </button>
                      <div class="pack-icon" :class="{ story: isStoryBook(pack) }">
                        <i :class="isStoryBook(pack) ? 'fas fa-diagram-project' : 'fas fa-book'"></i>
                      </div>
                      <div class="pack-info">
                        <div class="pack-name">{{ pack.name }}</div>
                        <div class="pack-meta">
                          <span class="meta-tag">
                            <i :class="isStoryBook(pack) ? 'fas fa-diagram-project' : 'fas fa-list-ul'"></i>
                            {{ isStoryBook(pack) ? `${pack.storyGraph?.nodes?.length || 0} 节点` : `${pack.entries ? pack.entries.length : 0} 条目` }}
                          </span>
                          <span v-if="isStoryBook(pack)" class="meta-tag">
                            <i class="fas fa-share-nodes"></i> {{ pack.storyGraph?.edges?.length || 0 }} 连线
                          </span>
                          <span class="meta-tag">
                            <i class="far fa-clock"></i> {{ formatDate(pack.updatedAt) }}
                          </span>
                        </div>
                      </div>
                      <div class="pack-actions" @click.stop>
                        <!-- 开关按钮 -->
                        <div class="usage-switch">
                          <span class="switch-label" v-if="isPackActive(pack)">{{ isStoryBook(pack) ? '剧情启用中' : '使用中' }}</span>
                          <button
                            class="toggle-btn"
                            :class="{ active: isPackActive(pack), single: isStoryBook(pack) }"
                            @click="togglePack(pack)"
                            @mouseenter="soundManager.playHover()"
                          >
                            <span class="toggle-thumb"></span>
                          </button>
                        </div>

                        <button
                          class="icon-btn export"
                          @click="exportPack(pack)"
                          @mouseenter="soundManager.playHover()"
                          title="导出"
                        >
                          <i class="fas fa-file-export"></i>
                        </button>
                        
                        <button
                          class="icon-btn delete"
                          :class="{ disabled: isBuiltinPack(pack) }"
                          :disabled="isBuiltinPack(pack)"
                          @click="deletePack(pack.id)"
                          @mouseenter="soundManager.playHover()"
                          title="删除"
                        >
                          <i class="fas fa-trash-alt"></i>
                        </button>
                      </div>
                    </div>

                    <!-- 空状态 -->
                    <div v-if="filteredPacks.length === 0" class="empty-state">
                      <div class="empty-icon">
                        <i :class="activeMode === 'storybook' ? 'fas fa-diagram-project' : 'fas fa-book-open'"></i>
                      </div>
                      <p>{{ activeMode === 'storybook' ? '暂无剧情书' : '暂无世界书' }}</p>
                      <span class="sub-text">{{ activeMode === 'storybook' ? '请导入或新建剧情书，设计主线与分支剧情。' : '请导入 JSON 文件以扩展游戏背景。' }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </Transition>
          </div>

          <!-- 面板底部装饰 -->
          <div class="panel-footer">
            <span class="footer-hint">
              <i class="fas fa-mouse-pointer"></i>
              {{ selectedPack ? '修改内容会自动暂存，点击返回以保存' : activeMode === 'storybook' ? '点击剧情书进入编辑页面，剧情书当前存档仅可启用一个' : '点击列表项查看详情，点击开关启用' }}
            </span>
          </div>
        </div>

        <!-- 底部操作栏 -->
        <div class="bottom-action-bar">
          <button class="action-btn back-btn" @click="handleClose" @mouseenter="soundManager.playHover()">
            <i class="fas fa-arrow-left"></i>
            <span>返回</span>
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted, watch } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import { useDialog } from '../composables/useDialog'
import { useNotification } from '../composables/useNotification'
import { useApi } from '../composables/useApi'
import { ensureStoryGraph, getDefaultStorylineExpandPromptTemplate, getDefaultStorylinePromptTemplate, normalizeExpandedStoryGraph } from '../utils/storybook-utils'
import { compareWorldInfoEntriesBySendOrder } from '../utils/world-info-engine'
import StoryBookGraphEditor from './StoryBookGraphEditor.vue'
import startBg from '../assets/start_bg.jpg'
import { createJsonExportBlob, exportFile } from '../utils/export-file'
import { BUILTIN_WORLD_BOOK_ID, BUILTIN_WORLD_BOOK_VERSION, createBuiltinWorldBookPack, isBuiltinPack, sortBuiltinFirst } from '../utils/builtin-packs'

const props = defineProps({
  visible: Boolean
})

const emit = defineEmits(['close'])

const store = useAppStore()
const dialog = useDialog()
const notification = useNotification()
const { callAI } = useApi()
const fileInput = ref(null)
const packs = ref([])
const currentPackIds = ref([])
const currentStoryBookPackId = ref('')
const selectedPack = ref(null)
const isDirty = ref(false)
const activeMode = ref('worldbook')
const storyAiLoading = ref('')

function pushStoryPromptDebug(type, promptText = '', responseText = '') {
  if (typeof window === 'undefined') return
  const bridge = window.__yishijiePushExternalPromptDebug
  if (typeof bridge !== 'function') return
  bridge({
    type,
    prompt: promptText,
    response: responseText
  })
}

function setStoryBackgroundTasks(tasks = []) {
  if (typeof window === 'undefined') return
  const bridge = window.__yishijieSetExternalBackgroundTasks
  if (typeof bridge !== 'function') return
  bridge(tasks)
}

const filteredPacks = computed(() => {
  return packs.value.filter(pack => (pack?.type || 'worldbook') === activeMode.value)
})

const currentModeTitle = computed(() => activeMode.value === 'storybook' ? '剧情书设置' : '世界书设置')
const currentModeSubtitle = computed(() => activeMode.value === 'storybook' ? 'STORY BOOK SETTINGS' : 'LORE BOOK SETTINGS')
const importButtonLabel = computed(() => activeMode.value === 'storybook' ? '导入剧情书' : '导入酒馆世界书')
const createButtonLabel = computed(() => activeMode.value === 'storybook' ? '新建剧情书' : '新建世界书')
const storyApiPresets = computed(() => Array.isArray(store.globalConfig?.apiPresets) ? store.globalConfig.apiPresets : [])
const selectedPackEntriesInSendOrder = computed(() => {
  if (!selectedPack.value || isStoryBook(selectedPack.value)) return []
  const entries = Array.isArray(selectedPack.value.entries) ? selectedPack.value.entries : []
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => compareWorldInfoEntriesBySendOrder(a.entry, b.entry) || a.index - b.index)
    .map(item => item.entry)
})

// 监听可见性变化，刷新列表
watch(() => props.visible, async (newVal) => {
  if (newVal) {
    await loadPacks()
    selectedPack.value = null // 重置详情视图
    isDirty.value = false
  }
})

function getAgentState() {
  const packList = (Array.isArray(filteredPacks.value) ? filteredPacks.value : []).map((pack) => ({
    id: pack.id,
    type: pack.type || 'worldbook',
    name: pack.name,
    entryCount: Array.isArray(pack.entries) ? pack.entries.length : 0,
    nodeCount: Array.isArray(pack.storyGraph?.nodes) ? pack.storyGraph.nodes.length : 0,
    isActive: isPackActive(pack)
  }))

  if (!selectedPack.value) {
    return {
      mode: 'list',
      modeLabel: activeMode.value === 'storybook' ? '剧情书列表' : '世界书列表',
      packCount: packList.length,
      packs: packList
    }
  }

  if (isStoryBook(selectedPack.value)) {
    return {
      mode: 'detail',
      modeLabel: `正在编辑剧情书「${selectedPack.value.name || '未命名'}」`,
      currentPackId: selectedPack.value.id,
      currentPackName: selectedPack.value.name,
      nodeCount: Array.isArray(selectedPack.value.storyGraph?.nodes) ? selectedPack.value.storyGraph.nodes.length : 0,
      edgeCount: Array.isArray(selectedPack.value.storyGraph?.edges) ? selectedPack.value.storyGraph.edges.length : 0
    }
  }

  const entries = Array.isArray(selectedPack.value.entries) ? selectedPack.value.entries : []
  return {
    mode: 'detail',
    modeLabel: `正在编辑世界书「${selectedPack.value.name || '未命名'}」`,
    currentPackId: selectedPack.value.id,
    currentPackName: selectedPack.value.name,
    entryCount: entries.length,
    entries: entries.map((entry, idx) => ({
      index: idx,
      uid: entry.uid || '',
      comment: entry.comment || `未命名条目${idx + 1}`,
      enabled: entry.enabled !== false,
      keys: entry.keysStr || entry.keys || entry.key || '',
      secondaryKeys: entry.secondaryKeysStr || entry.secondary_keys || entry.keysecondary || '',
      excludeKeys: entry.excludeKeysStr || entry.exclude_key || entry.excludeKeys || '',
      constant: entry.constant === true,
      selective: entry.selective === true,
      order: entry.order ?? 100,
      position: entry.position ?? 0,
      depth: entry.depth ?? 4,
      probability: entry.probability ?? 100,
      excludeRecursion: entry.excludeRecursion === true,
      preventRecursion: entry.preventRecursion === true,
      contentPreview: (entry.content || '').slice(0, 80) + ((entry.content || '').length > 80 ? '…' : '')
    }))
  }
}

defineExpose({ getAgentState })

onMounted(() => {
  window.__yishijieWorldBookGetAgentState = getAgentState
})

onUnmounted(() => {
  if (window.__yishijieWorldBookGetAgentState === getAgentState) {
    delete window.__yishijieWorldBookGetAgentState
  }
})

async function loadPacks() {
  const loadedPacks = await store.getWorldInfoPacks()
  const builtinPack = loadedPacks.find(pack => String(pack?.id || '') === BUILTIN_WORLD_BOOK_ID)
  if (!builtinPack) {
    await store.saveWorldInfoPack(createBuiltinWorldBookPack())
    packs.value = sortBuiltinFirst(await store.getWorldInfoPacks())
  } else {
    const needsBuiltinRefresh = !isBuiltinPack(builtinPack) ||
      (
        builtinPack?.builtinUserModified !== true &&
        String(builtinPack?.builtinVersion || '') !== BUILTIN_WORLD_BOOK_VERSION
      )
    if (needsBuiltinRefresh) {
      await store.saveWorldInfoPack(createBuiltinWorldBookPack())
      packs.value = sortBuiltinFirst(await store.getWorldInfoPacks())
    } else {
      packs.value = sortBuiltinFirst(loadedPacks)
    }
  }
  currentPackIds.value = await store.getCurrentWorldInfoPackIds()
  currentStoryBookPackId.value = await store.getCurrentStoryBookPackId()
}

function handleClose() {
  soundManager.playClick()
  if (isDirty.value && selectedPack.value) {
    savePackData() // 关闭前尝试保存
  }
  emit('close')
}

function triggerFileInput() {
  soundManager.playClick()
  fileInput.value.click()
}

function createNewPack() {
  soundManager.playClick()
  selectedPack.value = activeMode.value === 'storybook'
    ? createEmptyStoryBookPack()
    : {
        id: store.generateId(),
        type: 'worldbook',
        name: '新世界书',
        description: '',
        entries: [],
        createdAt: Date.now()
      }
  isDirty.value = true
}

async function handleFileImport(event) {
  const file = event.target.files[0]
  if (!file) return

  try {
    const text = await file.text()
    const json = JSON.parse(text)
    const pack = parseTavernFormat(json, file.name.replace('.json', ''), activeMode.value)

    if (pack) {
      await store.saveWorldInfoPack(pack)
      await loadPacks()
      soundManager.playSuccess()
      const itemCount = isStoryBook(pack) ? (pack.storyGraph?.nodes?.length || 0) : (pack.entries?.length || 0)
      await dialog.alert(`成功导入${isStoryBook(pack) ? '剧情书' : '世界书'}：${pack.name} (${itemCount}${isStoryBook(pack) ? ' 个节点' : ' 个条目'})`)
    } else {
      throw new Error('无法识别的文件格式')
    }
  } catch (err) {
    console.error(err)
    soundManager.playError()
    await dialog.alert('导入失败：' + err.message)
  } finally {
    event.target.value = ''
  }
}

function parseTavernFormat(json, defaultName, type = 'worldbook') {
  let entries = []
  let name = defaultName

  const entryMapper = (entry) => {
    // 数组转字符串，方便编辑；兼容 ST 与项目内多套字段别名，禁止把 keysecondary 误映射为主关键词
    // 注意：部分导入源会同时给出空 key 与非空 keywords/keysStr，不能用 ?? 提前截断 fallback。
    const keys = resolveWorldBookKeyAliases(entry.key, entry.keys, entry.keywords, entry.keysStr)
    const secKeys = resolveWorldBookKeyAliases(entry.keysecondary, entry.secondary_keys, entry.secondaryKeys, entry.secondaryKeysStr)
    const excKeys = resolveWorldBookKeyAliases(entry.exclude_key, entry.excludeKeys, entry.exclude_keys, entry.excludeKeysStr)

    return {
      // 保留原始 uid 或生成新 uid，确保扫描引擎可以正确追踪
      uid: entry.uid || ('entry_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6)),
      // 编辑用字符串
      keysStr: keys.join(', '),
      secondaryKeysStr: secKeys.join(', '),
      excludeKeysStr: excKeys.join(', '),
      
      content: entry.content || '',
      comment: entry.comment || entry.name || '',
      enabled: entry.disable === true ? false : (entry.enabled !== false),
      constant: entry.constant || false,
      selective: entry.selective || false,
      order: entry.order || 100,
      position: entry.position !== undefined ? entry.position : (entry.insertion_position || 0),
      depth: entry.depth || 4,
      probability: entry.probability || 100,
      excludeRecursion: entry.excludeRecursion || false,
      preventRecursion: entry.preventRecursion || false,
      expanded: false,
      showLogic: false // 逻辑折叠状态
    }
  }

  if (json.entries && !Array.isArray(json.entries)) {
    entries = Object.values(json.entries).map(entryMapper)
  } else if (Array.isArray(json.entries)) {
    entries = json.entries.map(entryMapper)
  }
  
  if (entries.length === 0 && !json.entries) {
    return null
  }

  if (type === 'storybook') {
    const storyNodes = entries.map((entry, index) => ({
      id: entry.uid || generateEntryUid(),
      title: entry.comment || `剧情节点 ${index + 1}`,
      content: entry.content || '',
      nodeRole: index === 0 ? 'start' : 'main',
      spoilerLevel: 0,
      choiceLabel: '',
      tags: normalizeWorldBookKeys(entry.keysStr || entry.keys),
      x: 0,
      y: index * 80,
      enabled: entry.enabled !== false
    }))

    const storyEdges = storyNodes.slice(1).map((node, index) => ({
      id: `story_edge_${index}_${node.id}`,
      from: storyNodes[index].id,
      to: node.id,
      edgeRole: 'main',
      conditionText: '',
      choiceText: index === 0 ? '进入主线' : `推进至 ${node.title}`,
      priority: index
    }))

    return {
      id: store.generateId(),
      type: 'storybook',
      name,
      entries: [],
      description: json.description || '',
      storyGraph: {
        nodes: storyNodes,
        edges: storyEdges,
        rootNodeId: storyNodes[0]?.id || '',
        settings: {
          apiPresetId: null,
          sendSourceCount: 6,
          judgeInterval: 2,
          spoilerGuardEnabled: true,
          generationPromptTemplate: ''
        },
        runtime: {
          currentNodeId: storyNodes[0]?.id || '',
          visitedNodeIds: [],
          lastEvaluatedAt: 0,
          evaluationTurnCounter: 0,
          lastInjectedNodeIds: []
        }
      },
      originalData: json
    }
  }

  return {
    id: store.generateId(),
    type: 'worldbook',
    name,
    entries,
    description: json.description || '',
    originalData: json
  }
}

function viewDetails(pack) {
  soundManager.playClick()
  const cloned = JSON.parse(JSON.stringify(pack))
  if (!isStoryBook(cloned) && cloned.entries && Array.isArray(cloned.entries)) {
    cloned.entries = cloned.entries.map(entry => {
      // 加载时把权威字段映射成 UI 用字符串。保存时只看 keysStr 字符串，
      // 因此用户清空 keysStr 一定保存为空数组（修复"关键词删不掉"）。
      const keys = resolveWorldBookKeyAliases(entry.key, entry.keys, entry.keywords, entry.keysStr)
      const secKeys = resolveWorldBookKeyAliases(entry.keysecondary, entry.secondary_keys, entry.secondaryKeys, entry.secondaryKeysStr)
      const excKeys = resolveWorldBookKeyAliases(entry.exclude_key, entry.excludeKeys, entry.exclude_keys, entry.excludeKeysStr)

      // 历史 bug 一次性迁移：旧版会把 "无关键词 + 有内容" 的关键词模式
      // 条目错误地标记为 constant=true，导致界面显示"常驻"且实际扫描
      // 时把这类条目当成常驻全部注入。即使用户后来补填了关键词，
      // 由于扫描引擎对 constant=true 直接跳过关键词检查，这些条目仍会
      // 被无差别注入。这里在 UI 加载时同步纠正，让用户看到真实状态。
      //
      // 安全判定：只要条目里残留有「旧别名字段」(keys/keywords/keysStr)
      // 且 `constant=true`，就认为它来自旧版数据、非用户在新 UI 下主动
      // 勾选的常驻。新版保存只写权威字段 `key`，不再写 keys/keywords/
      // keysStr 等别名，因此用户主动勾选的常驻条目不会被误伤。
      let migratedConstant = entry.constant === true
      if (migratedConstant && !entry.__wb_constant_migrated_v2) {
        const hadLegacyKeywordAlias = (
          entry.keys !== undefined ||
          entry.keywords !== undefined ||
          entry.keysStr !== undefined
        )
        if (hadLegacyKeywordAlias) {
          migratedConstant = false
        }
      }

      return {
        ...entry,
        uid: entry.uid || generateEntryUid(),
        keysStr: entry.keysStr !== undefined ? entry.keysStr : keys.join(', '),
        secondaryKeysStr: entry.secondaryKeysStr !== undefined ? entry.secondaryKeysStr : secKeys.join(', '),
        excludeKeysStr: entry.excludeKeysStr !== undefined ? entry.excludeKeysStr : excKeys.join(', '),
        enabled: entry.enabled !== false,
        // 触发模式与匹配规则：兜底缺省值，不再被 normalize 强制转 constant
        constant: migratedConstant,
        selective: entry.selective === true,
        selectiveLogic: Number.isFinite(Number(entry.selectiveLogic)) ? Number(entry.selectiveLogic) : 0,
        matchWholeWords: entry.matchWholeWords === true,
        caseSensitive: entry.caseSensitive === true,
        useProbability: entry.useProbability !== false,
        probability: Number.isFinite(Number(entry.probability)) ? Number(entry.probability) : 100,
        order: Number.isFinite(Number(entry.order)) ? Number(entry.order) : 100,
        position: Number.isFinite(Number(entry.position)) ? Number(entry.position) : 0,
        depth: Number.isFinite(Number(entry.depth)) ? Number(entry.depth) : 4,
        scanDepth: (entry.scanDepth === null || entry.scanDepth === '' || entry.scanDepth === undefined)
          ? null
          : (Number.isFinite(Number(entry.scanDepth)) ? Number(entry.scanDepth) : null),
        group: String(entry.group || '').trim(),
        groupWeight: Number.isFinite(Number(entry.groupWeight)) ? Number(entry.groupWeight) : 100,
        useGroupScoring: entry.useGroupScoring === true,
        sticky: Math.max(0, Number(entry.sticky) || 0),
        cooldown: Math.max(0, Number(entry.cooldown) || 0),
        delay: Math.max(0, Number(entry.delay) || 0),
        excludeRecursion: entry.excludeRecursion === true,
        preventRecursion: entry.preventRecursion === true,
        expanded: false,
        showLogic: false
      }
    })
  }
  if (isStoryBook(cloned)) {
    cloned.storyGraph = ensureStoryGraph(cloned.storyGraph)
  } else {
    sortWorldBookEntriesBySendOrder(cloned)
  }
  selectedPack.value = cloned
  isDirty.value = false
}

async function saveAndBack() {
  soundManager.playClick()
  await savePackData()
  selectedPack.value = null
  await loadPacks()
}

function backToList() {
  if (isDirty.value) {
    savePackData()
  }
  soundManager.playClick()
  selectedPack.value = null
}

async function savePackData() {
  if (!selectedPack.value) return

  const packToSave = JSON.parse(JSON.stringify(selectedPack.value))
  if (isBuiltinPack(packToSave)) {
    packToSave.builtin = true
    packToSave.builtinLabel = '内置'
    packToSave.builtinKind = 'worldbook'
    packToSave.builtinVersion = BUILTIN_WORLD_BOOK_VERSION
    packToSave.builtinUserModified = true
  }
  if (isStoryBook(packToSave)) {
    packToSave.storyGraph = ensureStoryGraph(packToSave.storyGraph)
  } else {
    sortWorldBookEntriesBySendOrder(packToSave)
    packToSave.entries = packToSave.entries.map(entry => {
      // 关键修复：保存时仅以 UI 编辑用的 keysStr/secondaryKeysStr/excludeKeysStr
      // 为权威来源解析关键词。即使为空字符串也保存为空数组，不再 fallback
      // 到旧的 entry.key/keys 等历史值。这样修复了"清空关键词后再保存
      // 仍恢复旧值"的 bug——也就是用户感知到的"关键词删不掉"。
      const key = normalizeWorldBookKeys(entry.keysStr ?? '')
      const keysecondary = normalizeWorldBookKeys(entry.secondaryKeysStr ?? '')
      const excludeKey = normalizeWorldBookKeys(entry.excludeKeysStr ?? '')
      const probability = Math.max(0, Math.min(100,
        Number.isFinite(Number(entry.probability)) ? Number(entry.probability) : 100
      ))
      const enabled = entry.enabled !== false
      return {
        ...entry,
        uid: entry.uid || generateEntryUid(),
        key,
        keysecondary,
        exclude_key: excludeKey,
        // 启用状态以 UI 的 enabled 为准，并同步回兼容字段 disable。
        // 修复：条目曾关闭后再打开时，旧的 disable=true 不能残留，
        // 否则后续 normalize 会继续把它识别成禁用状态。
        enabled,
        disable: !enabled,
        // 触发模式严格按用户勾选保存
        constant: entry.constant === true,
        selective: entry.selective === true,
        selectiveLogic: Number.isFinite(Number(entry.selectiveLogic))
          ? Number(entry.selectiveLogic) : 0,
        matchWholeWords: entry.matchWholeWords === true,
        caseSensitive: entry.caseSensitive === true,
        useProbability: entry.useProbability !== false,
        probability,
        order: Number.isFinite(Number(entry.order)) ? Number(entry.order) : 100,
        position: Number.isFinite(Number(entry.position)) ? Number(entry.position) : 0,
        depth: Number.isFinite(Number(entry.depth)) ? Number(entry.depth) : 4,
        scanDepth: (entry.scanDepth === null || entry.scanDepth === '' || entry.scanDepth === undefined)
          ? null
          : Math.max(0, Number(entry.scanDepth) || 0),
        group: String(entry.group || '').trim(),
        groupWeight: Number.isFinite(Number(entry.groupWeight)) ? Number(entry.groupWeight) : 100,
        useGroupScoring: entry.useGroupScoring === true,
        sticky: Math.max(0, Number(entry.sticky) || 0),
        cooldown: Math.max(0, Number(entry.cooldown) || 0),
        delay: Math.max(0, Number(entry.delay) || 0),
        // 清理别名旧字段
        keys: undefined,
        secondary_keys: undefined,
        secondaryKeys: undefined,
        keywords: undefined,
        excludeKeys: undefined,
        exclude_keys: undefined,
        excludeRecursion: entry.excludeRecursion === true,
        preventRecursion: entry.preventRecursion === true,
        // 清理 UI 临时字段
        keysStr: undefined,
        secondaryKeysStr: undefined,
        excludeKeysStr: undefined,
        expanded: undefined,
        showLogic: undefined
      }
    })
  }

  await store.saveWorldInfoPack(packToSave)
  isDirty.value = false
  soundManager.playConfirm()
}

async function restoreBuiltinPack(pack) {
  if (!isBuiltinPack(pack)) return
  soundManager.playClick()
  const confirmed = await dialog.confirm('确定要将这个内置世界书恢复为默认内容吗？当前修改会被覆盖。')
  if (!confirmed) return

  const restoredPack = createBuiltinWorldBookPack()
  await store.saveWorldInfoPack(restoredPack)
  if (selectedPack.value && String(selectedPack.value.id || '') === BUILTIN_WORLD_BOOK_ID) {
    selectedPack.value = JSON.parse(JSON.stringify(restoredPack))
    if (Array.isArray(selectedPack.value.entries)) {
      selectedPack.value.entries = selectedPack.value.entries.map(entry => ({
        ...entry,
        keysStr: normalizeWorldBookKeys(entry.key).join(', '),
        secondaryKeysStr: normalizeWorldBookKeys(entry.keysecondary).join(', '),
        excludeKeysStr: normalizeWorldBookKeys(entry.exclude_key).join(', '),
        enabled: entry.disable === true ? false : (entry.enabled !== false),
        expanded: false,
        showLogic: false
      }))
    }
    isDirty.value = false
  }
  await loadPacks()
  soundManager.playSuccess()
}

function toggleEntry(entry) {
  soundManager.playClick()
  entry.expanded = !entry.expanded
}

function markDirty() {
  isDirty.value = true
}

function sortWorldBookEntriesBySendOrder(pack = selectedPack.value) {
  if (!pack || isStoryBook(pack) || !Array.isArray(pack.entries)) return
  pack.entries = pack.entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => compareWorldInfoEntriesBySendOrder(a.entry, b.entry) || a.index - b.index)
    .map(item => item.entry)
}

function markDirtyAndSortEntries() {
  markDirty()
  sortWorldBookEntriesBySendOrder()
}

function toggleEnabled(entry) {
  soundManager.playClick()
  entry.enabled = !entry.enabled
  entry.disable = !entry.enabled
  markDirty()
}

function addEntry() {
  if (!selectedPack.value || isStoryBook(selectedPack.value)) return
  soundManager.playClick()
  selectedPack.value.entries.push({
    uid: generateEntryUid(),
    keysStr: '',
    secondaryKeysStr: '',
    excludeKeysStr: '',
    content: '',
    comment: '新条目',
    enabled: true,
    // 默认关键词模式：constant=false 且关键词为空 → 不会被发送，
    // 直到用户填上关键词。这样避免"新建条目立刻被注入"的 bug。
    constant: false,
    selective: false,
    selectiveLogic: 0,
    matchWholeWords: false,
    caseSensitive: false,
    useProbability: true,
    probability: 100,
    order: 100,
    position: 0,
    depth: 4,
    role: 0,
    scanDepth: null,
    group: '',
    groupWeight: 100,
    useGroupScoring: false,
    sticky: 0,
    cooldown: 0,
    delay: 0,
    excludeRecursion: false,
    preventRecursion: false,
    expanded: true,
    showLogic: false
  })
  markDirtyAndSortEntries()
}

function generateEntryUid() {
  return 'entry_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6)
}

async function deleteEntry(target) {
  soundManager.playClick()
  const confirmed = await dialog.confirm('确定要删除这个条目吗？')
  if (confirmed) {
    const entries = Array.isArray(selectedPack.value?.entries) ? selectedPack.value.entries : []
    const index = typeof target === 'number'
      ? target
      : entries.findIndex(entry => entry === target || (entry?.uid && entry.uid === target?.uid))
    if (index < 0) return
    entries.splice(index, 1)
    markDirty()
  }
}

function isStoryBook(pack) {
  return String(pack?.type || 'worldbook').trim().toLowerCase() === 'storybook'
}

function isPackActive(pack) {
  return isStoryBook(pack)
    ? currentStoryBookPackId.value === pack?.id
    : currentPackIds.value.includes(pack?.id)
}

function createEmptyStoryBookPack() {
  const rootId = `story_node_${Date.now().toString(36)}`
  return {
    id: store.generateId(),
    type: 'storybook',
    name: '新剧情书',
    description: '',
    entries: [],
    storyGraph: {
      nodes: [
        {
          id: rootId,
          title: '序章',
          content: '',
          nodeRole: 'start',
          spoilerLevel: 0,
          choiceLabel: '',
          tags: [],
          x: 0,
          y: 0,
          enabled: true
        }
      ],
      edges: [],
      rootNodeId: rootId,
      settings: {
        apiPresetId: null,
        sendSourceCount: 6,
        judgeInterval: 2,
        spoilerGuardEnabled: true
      },
      runtime: {
        currentNodeId: rootId,
        visitedNodeIds: [],
        lastEvaluatedAt: 0,
        evaluationTurnCounter: 0,
        lastInjectedNodeIds: []
      }
    },
    createdAt: Date.now()
  }
}

function updateStoryBookName(value) {
  if (!selectedPack.value) return
  selectedPack.value.name = value
  markDirty()
}

function updateStoryGraph(nextGraph) {
  if (!selectedPack.value) return
  selectedPack.value.storyGraph = ensureStoryGraph(nextGraph)
  markDirty()
}

function getApiConfig(presetId) {
  let apiConfig = { ...store.currentApiConfig }
  if (!presetId) return apiConfig

  const preset = store.globalConfig.apiPresets?.find(p => p.id === presetId)
  if (!preset) return apiConfig

  if (preset.parameters && typeof preset.parameters === 'object') {
    apiConfig = { ...apiConfig, ...preset.parameters }
  }

  if (!preset.data || typeof preset.data !== 'object') return apiConfig

  const data = preset.data
  const provider = data.provider || apiConfig.provider || 'openai'
  const providerConfig = data.providers?.[provider] || {}

  return {
    ...apiConfig,
    ...data,
    provider,
    url: providerConfig.url || data.url || apiConfig.url || '',
    useProxy: providerConfig.useProxy ?? data.useProxy ?? apiConfig.useProxy ?? false,
    proxyUrl: providerConfig.proxyUrl || data.proxyUrl || apiConfig.proxyUrl || '',
    proxyPassword: providerConfig.proxyPassword || data.proxyPassword || apiConfig.proxyPassword || '',
    key: providerConfig.key || data.key || apiConfig.key || '',
    model: providerConfig.model || data.model || apiConfig.model || '',
    stream: false,
    context_size: data.context_size !== undefined ? Number(data.context_size) : (apiConfig.context_size ?? 8192),
    max_tokens: data.max_tokens !== undefined ? Number(data.max_tokens) : (apiConfig.max_tokens ?? 1400),
    temperature: data.temperature !== undefined ? Number(data.temperature) : (apiConfig.temperature !== undefined ? Number(apiConfig.temperature) : 0.9),
    top_p: data.top_p !== undefined ? Number(data.top_p) : (apiConfig.top_p !== undefined ? Number(apiConfig.top_p) : 1.0),
    frequency_penalty: data.frequency_penalty !== undefined ? Number(data.frequency_penalty) : (apiConfig.frequency_penalty ?? 0),
    presence_penalty: data.presence_penalty !== undefined ? Number(data.presence_penalty) : (apiConfig.presence_penalty ?? 0),
    top_k: data.top_k !== undefined ? Number(data.top_k) : (apiConfig.top_k ?? 0)
  }
}

function buildWorldBookEntryPrompt(entry, index) {
  const safeEntry = entry && typeof entry === 'object' ? entry : {}
  const title = String(safeEntry.comment || `世界书条目 ${index + 1}`).trim()
  const keywords = [
    safeEntry.keysStr,
    safeEntry.secondaryKeysStr
  ]
    .map(item => String(item || '').trim())
    .filter(Boolean)
    .join('；')
  const content = String(safeEntry.content || '').trim()

  return `- ${title}${keywords ? `（关键词：${keywords}）` : ''}\n${content || '暂无内容'}`
}

function buildActiveWorldBooksPromptContext() {
  const activeIdSet = new Set(Array.isArray(currentPackIds.value) ? currentPackIds.value : [])
  const activeWorldBooks = (Array.isArray(packs.value) ? packs.value : []).filter(pack => {
    const type = String(pack?.type || 'worldbook').trim().toLowerCase()
    return type === 'worldbook' && activeIdSet.has(pack.id)
  })

  if (!activeWorldBooks.length) {
    return '当前没有启用的世界书。'
  }

  return activeWorldBooks.map((pack) => {
    const enabledEntries = Array.isArray(pack.entries)
      ? pack.entries.filter(entry => entry?.enabled !== false)
      : []
    const entryText = enabledEntries.length
      ? enabledEntries.map((entry, index) => buildWorldBookEntryPrompt(entry, index)).join('\n\n')
      : '（该世界书暂无启用条目）'

    return `【世界书】${pack.name || '未命名世界书'}\n${entryText}`
  }).join('\n\n')
}

function renderStorylinePromptTemplate(template, variables = {}) {
  return Object.entries(variables).reduce((text, [key, value]) => {
    return String(text).split(`{{${key}}}`).join(String(value ?? ''))
  }, String(template || ''))
}

function getStorySourceContext(graph) {
  const manualText = String(graph?.settings?.storySourceText || '').trim()
  if (manualText) return manualText

  const sendCount = Number(graph?.settings?.sendSourceCount) || 6
  if (sendCount <= 0) return '未提供剧情原文。'

  try {
    // 从 gameGlobalVars 中获取 runtimeState 里的 storyHistory
    const runtimeStateVar = Array.isArray(store.gameGlobalVars)
      ? store.gameGlobalVars.find(v => v?.name === 'runtimeState')
      : null
    const storyHistory = runtimeStateVar?.value?.storyHistory
    if (!Array.isArray(storyHistory) || !storyHistory.length) return '当前没有可用的剧情存档记录。'

    let count = 0
    let contextBlocks = []
    
    // 从后往前找 assistant 消息
    for (let i = storyHistory.length - 1; i >= 0 && count < sendCount; i--) {
      const msg = storyHistory[i]
      if (msg?.role === 'assistant') {
        const userMsg = (i > 0 && storyHistory[i - 1]?.role === 'user') ? storyHistory[i - 1] : null
        let block = `【正文片段 ${sendCount - count}】\n${String(msg.content || '').trim()}`
        if (userMsg && userMsg.content) {
          block = `【玩家输入 ${sendCount - count}】\n${String(userMsg.content || '').trim()}\n${block}`
        }
        contextBlocks.unshift(block)
        count++
      }
    }
    
    if (contextBlocks.length) {
      return contextBlocks.join('\n\n')
    }
  } catch (error) {
    console.warn('获取存档记录作为剧情原文失败', error)
  }

  return '未提供剧情原文。请在上方"剧情原文"文本框中填写剧情梗概或原文。'
}

function buildStoryExpandGraphContext(graph = {}) {
  const safeGraph = ensureStoryGraph(graph || {})
  const nodes = Array.isArray(safeGraph.nodes) ? safeGraph.nodes : []
  const edges = Array.isArray(safeGraph.edges) ? safeGraph.edges : []
  const currentNodeId = String(safeGraph.runtime?.currentNodeId || '').trim()
  const outgoingEdgeMap = new Map()

  edges.forEach((edge) => {
    const from = String(edge?.from || '').trim()
    if (!from) return
    if (!outgoingEdgeMap.has(from)) outgoingEdgeMap.set(from, [])
    outgoingEdgeMap.get(from).push(edge)
  })

  const terminalNodes = nodes.filter((node) => {
    const nodeId = String(node?.id || '').trim()
    if (!nodeId) return false
    const outgoing = outgoingEdgeMap.get(nodeId) || []
    return outgoing.length === 0 && String(node?.nodeRole || '').trim() !== 'ending'
  })
  const terminalNodeIdSet = new Set(terminalNodes.map(node => String(node?.id || '').trim()).filter(Boolean))
  const currentNode = nodes.find(node => String(node?.id || '').trim() === currentNodeId) || null

  const focusBlocks = []
  if (currentNode) {
    focusBlocks.push(`【当前运行节点】\n- [${currentNode.id}] ${currentNode.title || '未命名节点'} (${currentNode.nodeRole || 'main'})`)
  } else {
    focusBlocks.push('【当前运行节点】\n- 当前没有已记录的运行节点')
  }

  if (terminalNodes.length) {
    focusBlocks.push(`【优先扩展节点（末端/待续节点）】\n${terminalNodes.slice(0, 8).map(node => `- [${node.id}] ${node.title || '未命名节点'} (${node.nodeRole || 'main'})`).join('\n')}`)
  } else {
    focusBlocks.push('【优先扩展节点（末端/待续节点）】\n- 当前没有明显末端节点，请根据现有连线选择最合适的后续承接点')
  }

  const nodeBlocks = nodes.map((node) => {
    const nodeId = String(node?.id || '').trim()
    const flags = []
    if (nodeId && nodeId === currentNodeId) flags.push('当前')
    if (nodeId && terminalNodeIdSet.has(nodeId)) flags.push('末端')

    const outgoing = (outgoingEdgeMap.get(nodeId) || []).map((edge) => {
      const choice = String(edge?.choiceText || edge?.edgeRole || '推进').trim()
      const to = String(edge?.to || '').trim()
      return `${choice} -> ${to}`
    })

    return `- [${nodeId || '无ID'}] ${node?.title || '未命名节点'} (${node?.nodeRole || 'main'})${flags.length ? ` [${flags.join(' / ')}]` : ''}\n  内容摘要：${String(node?.content || '').trim().slice(0, 160) || '暂无内容'}\n  后续连线：${outgoing.length ? outgoing.join('；') : '无'}`
  })

  return [
    ...focusBlocks,
    '【节点与连线摘要】',
    nodeBlocks.length ? nodeBlocks.join('\n\n') : '暂无节点'
  ].join('\n\n')
}

async function buildStorylineGeneratePrompt(pack, isExpand = false) {
  const graph = ensureStoryGraph(pack?.storyGraph || {})
  const existingGraphContext = isExpand
    ? buildStoryExpandGraphContext(graph)
    : (Array.isArray(graph.nodes)
      ? graph.nodes.map(node => `- ${node.title || '未命名节点'}：${String(node.content || '').slice(0, 300) || '暂无内容'}`).join('\n')
      : '')
  const storySourceText = getStorySourceContext(graph)
  const activeWorldBooksPrompt = buildActiveWorldBooksPromptContext()
  const promptTemplate = isExpand
    ? (String(graph?.settings?.expandPromptTemplate || '').trim() || getDefaultStorylineExpandPromptTemplate())
    : (String(graph?.settings?.generationPromptTemplate || '').trim() || getDefaultStorylinePromptTemplate())
  const renderedTemplate = renderStorylinePromptTemplate(promptTemplate, {
    剧情原文: storySourceText || '未填写剧情原文。',
    启用世界书: activeWorldBooksPrompt,
    现有剧情节点: existingGraphContext || '暂无'
  })

  const actionGoal = isExpand
    ? '你需要在当前已有的剧情大纲基础上，为其进行逻辑延展与支线扩写。请采用“增量输出”模式，只输出本次新增的节点、新增的连线，以及少量用于挂接新连线的旧节点锚点；旧节点锚点只允许保留 id 和 title，绝对不要完整重发整张旧图谱。请优先参考【当前运行节点】与【优先扩展节点（末端/待续节点）】继续向后扩展，除非明确要回补旧伏笔或补开旧支线，否则不要默认重新从序章后面接出一条新主线。'
    : '如果已有节点，请尽量吸收其设定并扩写为更完整的剧情大纲；如现有结构过短或过旧，可以保留核心设定后整体重构。'

  const creationRules = isExpand
    ? `2. 扩充结果必须偏向"详细剧情大纲"，不是一句话梗概。每个真正新增的节点都要说明：当前阶段的场景背景、主要人物、冲突或目标、关键事件、情绪推进、可延展的信息或后果。
3. 扩充模式下，不需要重新生成完整剧情书；只需补充局部增量。
4. 本次请新增 2-6 个真正的新节点，并允许额外携带 1-2 个旧节点锚点用于连线。
5. 旧节点锚点只需要保留 id 和 title；禁止改写、覆盖或重发旧节点原有 content。
6. 新增节点必须与旧图谱或其他新节点形成有效连线，不能生成孤立节点。
7. edge.choiceText 应写成"可能的推进方向 / 支线契机 / 触发事件"，不要写成僵硬命令句。
8. 除作为锚点的旧节点外，尽量让每个新增节点至少有 1 个连线关系。
9. 严禁在剧情节点内容中使用「你」「我」「我们」等第一/第二人称代词。所有描述必须使用角色名、称号或第三人称。
10. 每个真正新增的剧情节点内容设计必须至少 100 字。
11. 在涉及新人物的节点中，必须包含该人物的详情信息（例如：外貌特征、性格特点、核心动机与阵营立场）。
12. 新增节点的 spoilerLevel 要与剧情推进阶段匹配；旧锚点节点可省略 spoilerLevel / x / y / enabled 等字段。
13. 如果当前剧情刚经历高压事件，优先补充休整、调查、情报整理、角色互动等缓冲节点，避免连续高压推进。
14. 优先沿【当前运行节点】或【优先扩展节点（末端/待续节点）】继续展开；除非明确是在回补旧伏笔或补开旧支线，否则不要默认再次从序章后面接出新主线。`
    : `2. 生成结果必须偏向"详细剧情大纲"，不是一句话梗概。每个节点都要说明：当前阶段的场景背景、主要人物、冲突或目标、关键事件、情绪推进、可延展的信息或后果。
3. 默认从"序章"开始。必须存在标题为"序章"的起始节点，nodeRole 必须为 "start"，并且 rootNodeId 必须指向该节点。
4. 尽量生成 8-16 个节点，至少 5 个节点。
5. 必须包含：
   - 1 个"序章"起始节点
   - 至少 2 个主线节点（nodeRole = "main"）
   - 至少 1 个支线剧情节点（nodeRole = "branch_side"）
   - 至少 1 个阶段收束或结局节点（nodeRole = "ending"）
6. 剧情分支要采用"支线扩展"思路，而不是强制锁死的二选一。
7. edge.choiceText 应写成"可能的推进方向 / 支线契机 / 触发事件"，不要写成僵硬命令句。
8. 除终点节点外，尽量让每个节点至少有 1 个后续节点。
9. 严禁在剧情节点内容中使用「你」「我」「我们」等第一/第二人称代词。所有描述必须使用角色名、称号或第三人称。
10. 每个剧情节点的内容设计必须至少 100 字。
11. 在涉及新人物的节点中，必须包含该人物的详情信息（例如：外貌特征、性格特点、核心动机与阵营立场）。
12. spoilerLevel 要随剧情推进逐步提高；"序章"必须是 0。
13. x / y 需要给出大致分布坐标，便于 Mermaid 图谱阅读，避免所有节点堆在一起。`

  const structureRequirement = isExpand
    ? `输出结构必须为：
{
  "name": "剧情书名称",
  "description": "一句话描述",
  "storyGraph": {
    "nodes": [
      {
        "id": "已有锚点ID或新节点ID",
        "title": "节点标题",
        "content": "若是新节点则填写详细剧情节点内容；若是旧锚点节点可省略",
        "nodeRole": "start | main | branch_side | branch_main | ending",
        "choiceLabel": "该节点的阶段标记，可选",
        "tags": ["标签1", "标签2"],
        "spoilerLevel": 0,
        "x": 0,
        "y": 0,
        "enabled": true
      }
    ],
    "edges": [
      {
        "id": "edge_1",
        "from": "旧节点ID或新节点ID",
        "to": "新节点ID或旧节点ID",
        "edgeRole": "main | side | branch_main | hidden",
        "conditionText": "触发条件，可留空",
        "choiceText": "可能的推进方向或支线契机",
        "priority": 0
      }
    ]
  }
}

扩充模式额外要求：
- 只输出本次新增的局部增量，不要重发完整旧图谱。
- 如果需要从旧图谱接出新分支，可以在 storyGraph.nodes 中附带少量旧节点锚点；锚点节点最少只需包含 id 和 title。
- storyGraph.nodes 中至少包含 2 个真正新增的节点。
- 严禁输出 Markdown 代码块、解释文字、注释或省略号占位。`
    : `输出结构必须为：
{
  "name": "剧情书名称",
  "description": "一句话描述",
  "storyGraph": {
    "nodes": [
      {
        "id": "node_prologue",
        "title": "序章",
        "content": "详细剧情节点内容",
        "nodeRole": "start | main | branch_side | branch_main | ending",
        "choiceLabel": "该节点的阶段标记，可选",
        "tags": ["标签1", "标签2"],
        "spoilerLevel": 0,
        "x": 0,
        "y": 0,
        "enabled": true
      }
    ],
    "edges": [
      {
        "id": "edge_1",
        "from": "node_prologue",
        "to": "node_main_1",
        "edgeRole": "main | side | branch_main | hidden",
        "conditionText": "触发条件，可留空",
        "choiceText": "可能的推进方向或支线契机",
        "priority": 0
      }
    ],
    "rootNodeId": "node_prologue"
  }
}`

  return `你是一个中文长篇互动叙事总策划，需要为"剧情书"生成一份适合 Mermaid 可视化编辑的剧情大纲。
请严格输出 JSON，不要输出代码块，不要输出额外解释。

创作目标：
1. ${actionGoal}
${creationRules}

【${isExpand ? '剧情扩充' : '剧情生成'}提示词（变量已展开）】
${renderedTemplate}

【剧情原文（强制附加上下文）】
${storySourceText || '未填写剧情原文。'}

【启用的世界书（强制附加上下文）】
${activeWorldBooksPrompt}

${structureRequirement}

请直接输出合法 JSON。`
}

function normalizeGeneratedStoryGraph(payload, fallbackName = 'AI 生成剧情书') {
  const safePayload = payload && typeof payload === 'object' ? payload : {}
  const safeGraph = safePayload.storyGraph && typeof safePayload.storyGraph === 'object' ? safePayload.storyGraph : {}
  const safeNodes = Array.isArray(safeGraph.nodes) ? safeGraph.nodes : []
  const safeEdges = Array.isArray(safeGraph.edges) ? safeGraph.edges : []

  const normalizedNodes = safeNodes.map((node, index) => {
    const rawTitle = String(node?.title || '').trim()
    const normalizedTitle = rawTitle || `剧情节点 ${index + 1}`
    const rawRole = String(node?.nodeRole || '').trim()
    const normalizedRole = rawRole || (index === 0 ? 'start' : 'main')

    return {
      id: String(node?.id || `ai_story_node_${index}`).trim() || `ai_story_node_${index}`,
      title: normalizedTitle,
      content: String(node?.content || '').trim(),
      nodeRole: normalizedTitle === '序章' ? 'start' : normalizedRole,
      choiceLabel: String(node?.choiceLabel || '').trim(),
      tags: Array.isArray(node?.tags) ? node.tags.map(tag => String(tag || '').trim()).filter(Boolean) : [],
      spoilerLevel: Number(node?.spoilerLevel || 0) || 0,
      x: Number(node?.x || 0) || 0,
      y: Number(node?.y || index * 120) || (index * 120),
      enabled: node?.enabled !== false
    }
  })

  let prologueNode = normalizedNodes.find(node => node.title === '序章')
  if (!prologueNode) {
    const existingStartNode = normalizedNodes.find(node => node.nodeRole === 'start') || normalizedNodes[0] || null
    if (existingStartNode) {
      existingStartNode.title = '序章'
      existingStartNode.nodeRole = 'start'
      existingStartNode.spoilerLevel = 0
      if (!existingStartNode.content) {
        existingStartNode.content = '故事从序章阶段展开：先交代当前世界、核心冲突、主要人物与即将触发的剧情引线。'
      }
      prologueNode = existingStartNode
    } else {
      prologueNode = {
        id: 'ai_story_node_prologue',
        title: '序章',
        content: '故事从序章阶段展开：先交代当前世界、核心冲突、主要人物与即将触发的剧情引线。',
        nodeRole: 'start',
        choiceLabel: '序章',
        tags: ['序章', '开端'],
        spoilerLevel: 0,
        x: 0,
        y: 0,
        enabled: true
      }
      normalizedNodes.unshift(prologueNode)
    }
  }

  const normalizedEdges = safeEdges.map((edge, index) => ({
    id: String(edge?.id || `ai_story_edge_${index}`).trim() || `ai_story_edge_${index}`,
    from: String(edge?.from || '').trim(),
    to: String(edge?.to || '').trim(),
    edgeRole: String(edge?.edgeRole || 'main').trim() || 'main',
    conditionText: String(edge?.conditionText || '').trim(),
    choiceText: String(edge?.choiceText || '').trim() || '推进当前剧情阶段',
    priority: Number(edge?.priority || index) || index
  })).filter(edge => edge.from && edge.to)

  if (!normalizedEdges.length && normalizedNodes.length > 1) {
    normalizedNodes.slice(0, -1).forEach((node, index) => {
      const nextNode = normalizedNodes[index + 1]
      normalizedEdges.push({
        id: `ai_story_edge_fallback_${index}`,
        from: node.id,
        to: nextNode.id,
        edgeRole: nextNode.nodeRole === 'branch_side'
          ? 'side'
          : (nextNode.nodeRole === 'branch_main' ? 'branch_main' : 'main'),
        conditionText: '',
        choiceText: nextNode.nodeRole === 'branch_side' ? '扩展相关支线剧情' : '推进下一阶段剧情',
        priority: index
      })
    })
  }

  const rootNodeId = String(safeGraph.rootNodeId || prologueNode?.id || normalizedNodes[0]?.id || '').trim()
  return {
    name: String(safePayload.name || fallbackName).trim() || fallbackName,
    description: String(safePayload.description || '').trim(),
    storyGraph: ensureStoryGraph({
      nodes: normalizedNodes,
      edges: normalizedEdges,
      rootNodeId,
      settings: selectedPack.value?.storyGraph?.settings || {},
      runtime: {
        currentNodeId: prologueNode?.id || rootNodeId || normalizedNodes[0]?.id || '',
        visitedNodeIds: [],
        lastEvaluatedAt: 0,
        evaluationTurnCounter: 0,
        lastInjectedNodeIds: []
      }
    })
  }
}

function mergeExpandedStoryGraph(existingGraph = {}, incomingGraph = {}) {
  const baseGraph = ensureStoryGraph(existingGraph || {})
  const nextGraph = ensureStoryGraph(incomingGraph || {})

  const mergedNodes = []
  const mergedEdges = []

  const nodeById = new Map()
  const nodeIdByTitle = new Map()
  const incomingIdMap = new Map()

  const registerNode = (node) => {
    const safeNode = {
      ...node,
      id: String(node?.id || '').trim(),
      title: String(node?.title || '').trim(),
      content: String(node?.content || '').trim(),
      choiceLabel: String(node?.choiceLabel || '').trim(),
      tags: Array.isArray(node?.tags) ? [...new Set(node.tags.map(tag => String(tag || '').trim()).filter(Boolean))] : [],
      spoilerLevel: Number(node?.spoilerLevel || 0) || 0,
      x: Number(node?.x || 0) || 0,
      y: Number(node?.y || 0) || 0,
      enabled: node?.enabled !== false
    }
    if (!safeNode.id) return null
    mergedNodes.push(safeNode)
    nodeById.set(safeNode.id, safeNode)
    if (safeNode.title) nodeIdByTitle.set(safeNode.title, safeNode.id)
    return safeNode
  }

  baseGraph.nodes.forEach(node => {
    registerNode(node)
  })

  nextGraph.nodes.forEach((node, index) => {
    const incomingId = String(node?.id || '').trim() || `expanded_story_node_${index}`
    const incomingTitle = String(node?.title || '').trim()
    const matchedId = nodeById.has(incomingId)
      ? incomingId
      : (incomingTitle && nodeIdByTitle.has(incomingTitle) ? nodeIdByTitle.get(incomingTitle) : '')

    if (matchedId) {
      incomingIdMap.set(incomingId, matchedId)
      const target = nodeById.get(matchedId)
      if (target) {
        if (!target.content && node?.content) target.content = String(node.content).trim()
        target.tags = [...new Set([...(Array.isArray(target.tags) ? target.tags : []), ...(Array.isArray(node?.tags) ? node.tags.map(tag => String(tag || '').trim()).filter(Boolean) : [])])]
        if (!target.choiceLabel && node?.choiceLabel) target.choiceLabel = String(node.choiceLabel).trim()
        target.spoilerLevel = Math.max(Number(target.spoilerLevel || 0) || 0, Number(node?.spoilerLevel || 0) || 0)
        if (node?.enabled === false) target.enabled = false
      }
      return
    }

    let finalId = incomingId
    while (nodeById.has(finalId)) {
      finalId = `${incomingId}_${Math.random().toString(36).slice(2, 6)}`
    }

    const created = registerNode({
      ...node,
      id: finalId
    })
    if (created) {
      incomingIdMap.set(incomingId, created.id)
      if (incomingTitle) nodeIdByTitle.set(incomingTitle, created.id)
    }
  })

  const edgeKeySet = new Set()

  const buildEdgeKey = (edge) => [
    String(edge?.from || '').trim(),
    String(edge?.to || '').trim(),
    String(edge?.edgeRole || '').trim(),
    String(edge?.choiceText || '').trim(),
    String(edge?.conditionText || '').trim()
  ].join('::')

  const registerEdge = (edge, fallbackIndex = 0) => {
    const safeFrom = String(edge?.from || '').trim()
    const safeTo = String(edge?.to || '').trim()
    if (!safeFrom || !safeTo || !nodeById.has(safeFrom) || !nodeById.has(safeTo)) return

    const normalizedEdge = {
      id: String(edge?.id || `merged_story_edge_${fallbackIndex}`).trim() || `merged_story_edge_${fallbackIndex}`,
      from: safeFrom,
      to: safeTo,
      edgeRole: String(edge?.edgeRole || 'main').trim() || 'main',
      conditionText: String(edge?.conditionText || '').trim(),
      choiceText: String(edge?.choiceText || '').trim() || '推进当前剧情阶段',
      priority: Number(edge?.priority || fallbackIndex) || fallbackIndex
    }

    const edgeKey = buildEdgeKey(normalizedEdge)
    if (edgeKeySet.has(edgeKey)) return

    while (mergedEdges.some(item => item.id === normalizedEdge.id)) {
      normalizedEdge.id = `${normalizedEdge.id}_${Math.random().toString(36).slice(2, 6)}`
    }

    edgeKeySet.add(edgeKey)
    mergedEdges.push(normalizedEdge)
  }

  baseGraph.edges.forEach((edge, index) => {
    registerEdge(edge, index)
  })

  nextGraph.edges.forEach((edge, index) => {
    registerEdge({
      ...edge,
      from: incomingIdMap.get(String(edge?.from || '').trim()) || String(edge?.from || '').trim(),
      to: incomingIdMap.get(String(edge?.to || '').trim()) || String(edge?.to || '').trim()
    }, baseGraph.edges.length + index)
  })

  return ensureStoryGraph({
    ...baseGraph,
    nodes: mergedNodes,
    edges: mergedEdges,
    rootNodeId: baseGraph.rootNodeId || nextGraph.rootNodeId || mergedNodes[0]?.id || '',
    settings: {
      ...baseGraph.settings
    },
    runtime: {
      ...baseGraph.runtime
    }
  })
}

function tryParseJsonContent(text = '') {
  const safeText = String(text || '').trim()
  if (!safeText) return null
  try {
    return JSON.parse(safeText)
  } catch (error) {
    const match = safeText.match(/\{[\s\S]*\}$/)
    if (!match) return null
    try {
      return JSON.parse(match[0])
    } catch {
      return null
    }
  }
}

async function generateStorylineByAi(isExpand = false) {
  soundManager.playClick()
  if (!selectedPack.value || !isStoryBook(selectedPack.value)) {
    notification.warning('当前未选中有效的剧情书。', 2200)
    return
  }
  if (storyAiLoading.value) {
    notification.info('已有剧情请求正在处理中，请稍候…', 1800)
    return
  }

  storyAiLoading.value = isExpand ? 'expand' : 'generate'
  notification.info(isExpand ? '已开始请求 AI 扩充剧情线，请稍候…' : '已开始请求 AI 创建剧情线，请稍候…', 2200)
  if (isExpand) {
    setStoryBackgroundTasks(['story_expansion'])
  } else {
    setStoryBackgroundTasks([])
  }

  const settings = selectedPack.value?.storyGraph?.settings || {}
  const apiPresetId = isExpand
    ? (settings.expandApiPresetId || settings.apiPresetId || null)
    : (settings.apiPresetId || null)
  const apiConfig = getApiConfig(apiPresetId)

  try {
    const prompt = await buildStorylineGeneratePrompt(selectedPack.value, isExpand)
    const systemPrompt = '你是擅长长篇互动剧情结构设计的策划 AI，必须严格输出合法 JSON，禁止输出 Markdown、代码块、解释或省略字段。'
    const promptText = `[SYSTEM]\n${systemPrompt}\n\n[USER]\n${prompt}`
    if (isExpand) {
      pushStoryPromptDebug('story_expansion', promptText, '')
    }
    const logBatchId = notification.startTaskBatch({
      title: isExpand ? '剧情线扩充' : '剧情线生成',
      summary: 'AI 请求已发出，等待返回…',
      status: 'running',
      taskOrder: ['story_prompt', 'story_result'],
      tasks: {
        story_prompt: {
          label: isExpand ? '扩充提示词' : '生成提示词',
          status: 'success',
          detail: '已发送到 AI，点击查看完整提示词。',
          responseText: `==== 发送提示词 (System) ====\n${systemPrompt}\n\n==== 发送提示词 (User) ====\n${prompt}`,
          startedAt: Date.now(),
          updatedAt: Date.now()
        },
        story_result: {
          label: isExpand ? '扩充原始回复' : '生成原始回复',
          status: 'running',
          detail: '等待 AI 返回原始回复…',
          startedAt: Date.now(),
          updatedAt: Date.now()
        }
      }
    })

    const response = await callAI(
      {
        ...apiConfig,
        skipPromptBuild: true,
        promptMessagesPreprocessed: true
      },
      [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: prompt
        }
      ]
    )

    const responseText = typeof response?.content === 'string'
      ? response.content
      : (typeof response === 'string' ? response : '')

    notification.updateTaskBatchTaskState(logBatchId, 'story_result', {
      label: isExpand ? '扩充原始回复' : '生成原始回复',
      status: 'success',
      detail: '已获取 AI 原始回复，点击查看。',
      responseText,
      metrics: [
        { label: 'Token', value: response?.usage?.totalTokens || '未知', unit: 't' }
      ],
      updatedAt: Date.now()
    }, {
      summary: 'API 请求已完成',
      status: 'success',
      completedAt: Date.now()
    })

    if (isExpand) {
      pushStoryPromptDebug('story_expansion', promptText, responseText)
    }

    const parsed = tryParseJsonContent(responseText)
    if (!parsed) {
      throw new Error('AI 返回内容无法解析为合法 JSON')
    }

    const normalized = isExpand
      ? normalizeExpandedStoryGraph(parsed, selectedPack.value.name || 'AI 扩充剧情书')
      : normalizeGeneratedStoryGraph(parsed, selectedPack.value.name || 'AI 生成剧情书')
    if (isExpand) {
      if ((normalized.storyGraph?.nodes?.length || 0) < 2) {
        throw new Error('AI 扩充结果过短（不足 2 个增量节点/锚点），请调整扩充提示词后重试')
      }
    } else if ((normalized.storyGraph?.nodes?.length || 0) < 3) {
      throw new Error('AI 生成的剧情线过短（不足 3 个节点），请补充剧情原文或修改剧情生成提示词后重试')
    }

    if (isExpand) {
      const currentGraph = ensureStoryGraph(selectedPack.value.storyGraph || {})
      const mergedGraph = mergeExpandedStoryGraph(currentGraph, normalized.storyGraph)

      if ((mergedGraph.nodes?.length || 0) <= (currentGraph.nodes?.length || 0)) {
        throw new Error('AI 扩充未新增任何剧情节点，请调整扩充提示词后重试')
      }

      selectedPack.value.storyGraph = mergedGraph
    } else {
      selectedPack.value.name = normalized.name
      selectedPack.value.description = normalized.description
      selectedPack.value.storyGraph = normalized.storyGraph
    }
    
    markDirty()
    soundManager.playSuccess()
    storyAiLoading.value = ''
    setStoryBackgroundTasks([])
    await dialog.alert(`AI 已${isExpand ? '扩充' : '生成'}剧情线：共 ${normalized.storyGraph.nodes.length} 个节点，${normalized.storyGraph.edges.length} 条连线。`)
  } catch (error) {
    console.error(error)
    soundManager.playError()
    if (isExpand) {
      pushStoryPromptDebug('story_expansion', '', `[请求失败]\n${error.message || '未知错误'}`)
    }
    storyAiLoading.value = ''
    setStoryBackgroundTasks([])
    await dialog.alert(`AI ${isExpand ? '扩充' : '创建'}剧情失败：${error.message || '未知错误'}`)
  }
}

function clearStorylineGraph() {
  if (!selectedPack.value || !isStoryBook(selectedPack.value)) return
  if (!selectedPack.value.storyGraph) return
  
  selectedPack.value.storyGraph.nodes = []
  selectedPack.value.storyGraph.edges = []
  selectedPack.value.storyGraph.rootNodeId = ''
  selectedPack.value.storyGraph.runtime = {
    currentNodeId: '',
    visitedNodeIds: [],
    lastEvaluatedAt: 0,
    evaluationTurnCounter: 0,
    lastInjectedNodeIds: []
  }
  
  markDirty()
  soundManager.playSuccess()
}

async function manualJudgeCurrentNode() {
  soundManager.playClick()
  if (!selectedPack.value || !isStoryBook(selectedPack.value)) {
    notification.warning('当前未选中有效的剧情书。', 2200)
    return
  }
  if (storyAiLoading.value) {
    notification.info('已有剧情请求正在处理中，请稍候…', 1800)
    return
  }

  storyAiLoading.value = 'judge'
  notification.info('已开始请求 AI 判定当前剧情节点，请稍候…', 2200)
  setStoryBackgroundTasks(['story_judgment'])

  const graph = ensureStoryGraph(selectedPack.value?.storyGraph || {})
  const nodes = Array.isArray(graph.nodes) ? graph.nodes : []
  const edges = Array.isArray(graph.edges) ? graph.edges : []
  if (!nodes.length) {
    storyAiLoading.value = ''
    setStoryBackgroundTasks([])
    await dialog.alert('当前剧情书没有任何节点，无法判定。')
    return
  }

  const judgmentApiPresetId = graph?.settings?.judgmentApiPresetId || graph?.settings?.apiPresetId || null
  const apiConfig = getApiConfig(judgmentApiPresetId)

  try {
    // 获取最近3层剧情原文
    const recentContext = getRecentStoryContext(3)
    if (!recentContext) {
      storyAiLoading.value = ''
      setStoryBackgroundTasks([])
      await dialog.alert('当前没有可用的剧情记录，无法判定。请先进行一些剧情对话。')
      return
    }

    // 构建节点列表，并显式标记当前节点/直接后续，降低 AI 误跳到远期节点的概率
    const previousRuntime = graph.runtime || {}
    const currentRuntimeNodeId = String(previousRuntime.currentNodeId || graph.rootNodeId || nodes[0]?.id || '').trim()
    const nextCandidateIdSet = new Set(
      edges
        .filter(edge => String(edge?.from || '').trim() === currentRuntimeNodeId)
        .map(edge => String(edge?.to || '').trim())
        .filter(Boolean)
    )
    const nodeListText = nodes.map(node => {
      const nodeId = String(node.id || '').trim()
      const flags = []
      if (nodeId && nodeId === currentRuntimeNodeId) flags.push('当前')
      if (nodeId && nextCandidateIdSet.has(nodeId)) flags.push('当前节点的直接后续')
      const flagText = flags.length ? ` | 标记: ${flags.join('、')}` : ''
      return `- ID: ${node.id} | 标题: ${node.title || '未命名'} | 类型: ${node.nodeRole || 'main'}${flagText} | 内容摘要: ${String(node.content || '').slice(0, 260)}`
    }).join('\n')

    // 获取判定提示词模板
    const judgmentTemplate = String(graph?.settings?.judgmentPromptTemplate || '').trim() || getDefaultJudgmentPromptTemplate()
    const renderedPrompt = renderStorylinePromptTemplate(judgmentTemplate, {
      剧情原文: recentContext,
      剧情节点列表: nodeListText
    })
    const systemPrompt = '你是剧情进度判定引擎，必须严格输出 JSON。优先保持当前节点；只有原文明确完成当前阶段并进入后续阶段时才允许切换节点，严禁凭关键词跳远。'
    const promptText = `[SYSTEM]\n${systemPrompt}\n\n[USER]\n${renderedPrompt}`
    pushStoryPromptDebug('story_judgment', promptText, '')

    const logBatchId = notification.startTaskBatch({
      title: '剧情线判定',
      summary: 'AI 请求已发出，等待返回…',
      status: 'running',
      taskOrder: ['story_prompt', 'story_result'],
      tasks: {
        story_prompt: {
          label: '判定提示词',
          status: 'success',
          detail: '已发送到 AI，点击查看完整提示词。',
          responseText: `==== 发送提示词 (System) ====\n${systemPrompt}\n\n==== 发送提示词 (User) ====\n${renderedPrompt}`,
          startedAt: Date.now(),
          updatedAt: Date.now()
        },
        story_result: {
          label: '判定原始回复',
          status: 'running',
          detail: '等待 AI 返回原始回复…',
          startedAt: Date.now(),
          updatedAt: Date.now()
        }
      }
    })

    const response = await callAI(
      { ...apiConfig, skipPromptBuild: true, promptMessagesPreprocessed: true },
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: renderedPrompt }
      ]
    )

    const responseText = typeof response?.content === 'string'
      ? response.content
      : (typeof response === 'string' ? response : '')

    notification.updateTaskBatchTaskState(logBatchId, 'story_result', {
      label: '判定原始回复',
      status: 'success',
      detail: '已获取 AI 判定原始回复，点击查看。',
      responseText,
      metrics: [
        { label: 'Token', value: response?.usage?.totalTokens || '未知', unit: 't' }
      ],
      updatedAt: Date.now()
    }, {
      summary: 'API 请求已完成',
      status: 'success',
      completedAt: Date.now()
    })

    pushStoryPromptDebug('story_judgment', promptText, responseText)

    const parsed = tryParseJsonContent(responseText)
    if (!parsed || !parsed.currentNodeId) {
      throw new Error('AI 返回内容无法解析为合法判定结果')
    }

    const matchedNode = nodes.find(n => n.id === parsed.currentNodeId)
    if (!matchedNode) {
      throw new Error(`AI 判定的节点 ID "${parsed.currentNodeId}" 在当前剧情书中不存在`)
    }

    // 更新运行时状态
    if (!selectedPack.value.storyGraph) selectedPack.value.storyGraph = graph
    if (!selectedPack.value.storyGraph.runtime) {
      selectedPack.value.storyGraph.runtime = { currentNodeId: '', visitedNodeIds: [], lastEvaluatedAt: 0, evaluationTurnCounter: 0, lastInjectedNodeIds: [] }
    }
    selectedPack.value.storyGraph.runtime.currentNodeId = parsed.currentNodeId
    // 将当前和之前的所有节点标记为已访问
    const visited = new Set(selectedPack.value.storyGraph.runtime.visitedNodeIds || [])
    visited.add(parsed.currentNodeId)
    selectedPack.value.storyGraph.runtime.visitedNodeIds = [...visited]
    selectedPack.value.storyGraph.runtime.lastEvaluatedAt = Date.now()

    markDirty()
    soundManager.playSuccess()
    storyAiLoading.value = ''
    setStoryBackgroundTasks([])
    const confidenceLabel = { high: '高', medium: '中', low: '低' }[parsed.confidence] || parsed.confidence
    await dialog.alert(`判定完成！\n\n当前剧情节点：${matchedNode.title || matchedNode.id}\n置信度：${confidenceLabel}\n理由：${parsed.reason || '无'}`)
  } catch (error) {
    console.error(error)
    soundManager.playError()
    pushStoryPromptDebug('story_judgment', '', `[请求失败]\n${error.message || '未知错误'}`)
    storyAiLoading.value = ''
    setStoryBackgroundTasks([])
    await dialog.alert(`手动判定失败：${error.message || '未知错误'}`)
  }
}

function getRecentStoryContext(count = 3) {
  try {
    const runtimeStateVar = Array.isArray(store.gameGlobalVars)
      ? store.gameGlobalVars.find(v => v?.name === 'runtimeState')
      : null
    const storyHistory = runtimeStateVar?.value?.storyHistory
    if (!Array.isArray(storyHistory) || !storyHistory.length) return ''

    let collected = 0
    let blocks = []
    for (let i = storyHistory.length - 1; i >= 0 && collected < count; i--) {
      const msg = storyHistory[i]
      if (msg?.role === 'assistant') {
        const userMsg = (i > 0 && storyHistory[i - 1]?.role === 'user') ? storyHistory[i - 1] : null
        let block = `【正文片段】\n${String(msg.content || '').trim()}`
        if (userMsg && userMsg.content) {
          block = `【玩家输入】\n${String(userMsg.content || '').trim()}\n${block}`
        }
        blocks.unshift(block)
        collected++
      }
    }
    return blocks.join('\n\n')
  } catch (e) {
    console.warn('获取最近剧情原文失败', e)
    return ''
  }
}

function getDefaultJudgmentPromptTemplate() {
  return `你是一个“剧情进度定位/防跳点判定引擎”。你的任务不是续写剧情，也不是猜测未来，而是根据【最近的剧情原文】判断当前剧情实际停留在哪一个候选剧情节点。

【最近的剧情原文】
{{剧情原文}}

【候选剧情节点】
{{剧情节点列表}}

═══════════════════════════════════════
【判定目标】
只选择“剧情原文中已经发生、正在发生、或刚刚完成”的剧情阶段对应节点。
严禁因为候选节点里出现相同角色、地点、道具、阵营或关键词，就跳到更远的后续节点。

【强制判定流程】
1. 先提取剧情原文中的最新有效事实：
   - 当前地点/场景
   - 正在行动或对话的角色
   - 本段已经发生的关键事件
   - 当前冲突、任务目标或阶段结果
2. 再逐个对照候选节点：
   - 优先匹配“事件阶段与结果”，其次才看角色、地点、关键词。
   - 如果多个节点都像，选择“剧情进度最靠近当前已发生内容、且不提前透支未来事件”的节点。
   - 如果候选列表中有【当前】标记，且剧情原文没有明确完成当前节点并进入下一节点的关键事件，必须保持在【当前】节点。
   - 只有当剧情原文明确出现下一阶段的核心事件、场景转换、任务完成/失败、或重大转折时，才允许切换到后续节点。
3. 防跳点规则：
   - 不允许从早期节点直接跳到远期节点，除非原文明确发生了远期节点的核心事件。
   - 不允许把“伏笔、预告、计划、提及、梦境、回忆、旁白说明”当作剧情已经推进到该节点。
   - 不允许只凭标题相似或关键词重合判定。
   - 不允许输出候选列表以外的 ID。
4. 置信度规则：
   - high：原文与该节点的核心事件、地点/角色、阶段结果高度一致。
   - medium：核心事件大体一致，但部分细节缺失或相邻节点也有一定相似度。
   - low：信息不足、只是最接近；此时优先选择【当前】节点或最保守的相邻节点，不要跳远。

【输出要求】
只输出一个合法 JSON 对象，不要 markdown，不要代码块，不要额外解释。
JSON 字段必须完全如下：
{
  "currentNodeId": "必须是候选剧情节点列表中真实存在的ID",
  "confidence": "high|medium|low",
  "reason": "用一句话说明命中的核心事件；如果保持当前节点，说明未出现明确推进证据"
}`
}

async function togglePack(pack) {
  soundManager.playClick()
  if (isStoryBook(pack)) {
    currentStoryBookPackId.value = currentStoryBookPackId.value === pack.id ? '' : pack.id
    await store.setCurrentStoryBookPackId(currentStoryBookPackId.value || null)
    return
  }

  const idx = currentPackIds.value.indexOf(pack.id)
  if (idx >= 0) {
    currentPackIds.value.splice(idx, 1)
  } else {
    currentPackIds.value.push(pack.id)
  }
  await store.setCurrentWorldInfoPackIds([...currentPackIds.value])
}

function sanitizeFileName(name) {
  return String(name || '世界书')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
}

function normalizeWorldBookKeys(value) {
  if (Array.isArray(value)) {
    return value.map(v => String(v).trim()).filter(Boolean)
  }
  if (typeof value === 'string') {
    return value.split(/\r?\n|[,，|｜]/).map(v => v.trim()).filter(Boolean)
  }
  return []
}

function resolveWorldBookKeyAliases(...values) {
  for (const value of values) {
    const normalized = normalizeWorldBookKeys(value)
    if (normalized.length > 0) return normalized
  }
  return []
}

function buildWorldBookExportData(pack) {
  if (isStoryBook(pack)) {
    const nodes = Array.isArray(pack?.storyGraph?.nodes) ? pack.storyGraph.nodes : []
    return {
      name: pack?.name || '剧情书',
      description: pack?.description || '',
      type: 'storybook',
      entries: nodes.map(node => ({
        uid: node.id || generateEntryUid(),
        comment: node.title || '',
        content: node.content || '',
        key: Array.isArray(node.tags) ? node.tags : [],
        disable: node.enabled === false
      })),
      storyGraph: pack?.storyGraph || {},
      exportedAt: new Date().toISOString(),
      version: '1.0'
    }
  }

  const entries = Array.isArray(pack?.entries)
    ? pack.entries.map(entry => ({
        uid: entry.uid || generateEntryUid(),
        key: resolveWorldBookKeyAliases(entry.key, entry.keys, entry.keywords, entry.keysStr),
        keysecondary: resolveWorldBookKeyAliases(entry.keysecondary, entry.secondary_keys, entry.secondaryKeys, entry.secondaryKeysStr),
        exclude_key: resolveWorldBookKeyAliases(entry.exclude_key, entry.excludeKeys, entry.exclude_keys, entry.excludeKeysStr),
        comment: entry.comment || '',
        content: entry.content || '',
        constant: entry.constant === true,
        selective: entry.selective === true,
        order: Number(entry.order) || 100,
        position: entry.position !== undefined ? Number(entry.position) : 0,
        depth: entry.depth !== undefined ? Number(entry.depth) : 4,
        probability: entry.probability !== undefined ? Number(entry.probability) : 100,
        disable: entry.enabled === false,
        excludeRecursion: entry.excludeRecursion === true,
        preventRecursion: entry.preventRecursion === true
      }))
    : []

  return {
    name: pack?.name || '世界书',
    description: pack?.description || '',
    type: 'worldbook',
    entries,
    exportedAt: new Date().toISOString(),
    version: '1.0'
  }
}

async function exportPack(pack) {
  soundManager.playClick()

  const exportData = buildWorldBookExportData(pack)
  await exportFile(createJsonExportBlob(exportData), `${isStoryBook(pack) ? '剧情书' : '世界书'}_${sanitizeFileName(pack?.name) || (isStoryBook(pack) ? '剧情书' : '世界书')}_${new Date().toISOString().slice(0, 10)}.json`, {
    title: `??${isStoryBook(pack) ? '???' : '???'}?${pack?.name || '???'}`
  })

  soundManager.playSuccess()
}

async function deletePack(id) {
  soundManager.playClick()
  const pack = packs.value.find(item => item.id === id)
  if (isBuiltinPack(pack)) {
    await dialog.alert('内置世界书不能删除。点击左上角“内置”标识可以恢复默认。')
    return
  }
  const confirmed = await dialog.confirm(`确定要删除这个${isStoryBook(pack) ? '剧情书' : '世界书'}吗？`)
  if (confirmed) {
    await store.deleteWorldInfoPack(id)
    if (currentPackIds.value.includes(id)) {
      currentPackIds.value = currentPackIds.value.filter(pid => pid !== id)
      await store.setCurrentWorldInfoPackIds([...currentPackIds.value])
    }
    if (currentStoryBookPackId.value === id) {
      currentStoryBookPackId.value = ''
      await store.setCurrentStoryBookPackId(null)
    }
    if (selectedPack.value && selectedPack.value.id === id) {
      selectedPack.value = null
    }
    await loadPacks()
  }
}

function formatDate(timestamp) {
  if (!timestamp) return ''
  return new Date(timestamp).toLocaleDateString()
}
</script>

<style scoped>
/* ... (保留原有通用样式) ... */
.world-book-settings-screen {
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
  z-index: 200;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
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
  filter: blur(8px) brightness(0.4);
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
  background: rgba(15, 15, 26, 0.85);
}

.main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 800px;
  height: 90vh;
  display: flex;
  flex-direction: column;
  padding: 20px 20px 10px;
}

/* 标题区域 */
.header-section {
  text-align: center;
  margin-bottom: 15px;
  flex-shrink: 0;
}

.header-icon {
  width: 40px;
  height: 40px;
  margin: 0 auto 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 50%;
  box-shadow: 0 0 10px var(--gold-glow);
}

.page-title {
  font-size: 24px;
  color: var(--text-primary);
  margin: 0 0 4px;
  letter-spacing: 2px;
}

.page-subtitle {
  font-size: 10px;
  color: var(--text-dim);
  letter-spacing: 3px;
  margin-bottom: 8px;
}

.title-decoration {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.deco-line {
  width: 40px;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--gold-primary));
}

.deco-line:last-child { background: linear-gradient(90deg, var(--gold-primary), transparent); }

.deco-diamond {
  width: 6px;
  height: 6px;
  background: var(--gold-primary);
  transform: rotate(45deg);
  box-shadow: 0 0 8px var(--gold-glow);
}

/* 卡片 */
.settings-card {
  position: relative;
  background: var(--glass-bg);
  border-radius: 12px;
  backdrop-filter: blur(10px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex: 1;
  min-height: 0;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
}

.card-border {
  position: absolute;
  inset: 0;
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  pointer-events: none;
}

.card-frame {
  position: absolute;
  inset: 6px;
  pointer-events: none;
  opacity: 0.3;
}

.frame-corner {
  position: absolute;
  width: 10px;
  height: 10px;
}
.frame-corner::before, .frame-corner::after { content: ''; position: absolute; background: var(--gold-primary); }
.corner-tl { top: 0; left: 0; }
.corner-tl::before { width: 10px; height: 1px; top: 0; left: 0; }
.corner-tl::after { width: 1px; height: 10px; top: 0; left: 0; }
.corner-tr { top: 0; right: 0; }
.corner-tr::before { width: 10px; height: 1px; top: 0; right: 0; }
.corner-tr::after { width: 1px; height: 10px; top: 0; right: 0; }
.corner-bl { bottom: 0; left: 0; }
.corner-bl::before { width: 10px; height: 1px; bottom: 0; left: 0; }
.corner-bl::after { width: 1px; height: 10px; bottom: 0; left: 0; }
.corner-br { bottom: 0; right: 0; }
.corner-br::before { width: 10px; height: 1px; bottom: 0; right: 0; }
.corner-br::after { width: 1px; height: 10px; bottom: 0; right: 0; }

.panel-content {
  padding: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* 列表视图和详情视图容器 */
.list-view, .detail-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  min-height: 0;
  padding: 24px;
}

.list-view {
  overflow: hidden;
}

.detail-view {
  gap: 16px;
  overflow-y: auto;
  padding-right: 12px;
}

.detail-view::-webkit-scrollbar {
  width: 8px;
}

.detail-view::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.03);
}

.detail-view::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.28);
  border-radius: 999px;
}

.detail-view::-webkit-scrollbar-thumb:hover {
  background: rgba(212, 168, 83, 0.4);
}

.storybook-detail-shell {
  flex: 0 0 auto;
  min-height: 0;
  display: block;
  overflow: visible;
}

.detail-header-compact {
  flex-shrink: 0;
}

/* 顶部操作栏 */
.top-actions {
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 15px;
  flex-wrap: nowrap;
  padding-bottom: 15px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  justify-content: space-between;
}

.action-group {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: nowrap;
}

.btn {
  padding: 10px 20px;
  border-radius: 4px;
  border: 1px solid var(--glass-border);
  background: rgba(255, 255, 255, 0.05);
  color: var(--text-primary);
  cursor: pointer;
  transition: all 0.2s;
  font-size: 14px;
  letter-spacing: 1px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.2);
  transform: translateY(-1px);
}

.btn.primary {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.2), rgba(184, 134, 11, 0.2));
  color: var(--gold-light);
  border-color: rgba(212, 168, 83, 0.4);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
}

.btn.primary:hover {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.3), rgba(184, 134, 11, 0.3));
  border-color: var(--gold-primary);
  box-shadow: 0 4px 15px var(--gold-glow);
  text-shadow: 0 0 5px var(--gold-glow);
}

.mode-select-group {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(0, 0, 0, 0.2);
  padding: 4px;
  border-radius: 8px;
  border: 1px solid var(--glass-border);
}

.mode-btn {
  width: 36px;
  height: 36px;
  border-radius: 6px;
  color: var(--text-dim);
  background: transparent;
  border: 1px solid transparent;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.mode-btn:hover {
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.05);
}

.mode-btn.active {
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1);
  border-color: rgba(212, 168, 83, 0.3);
  box-shadow: 0 0 10px var(--gold-glow);
}

.btn.light {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0.1));
  color: rgba(255, 255, 255, 0.96);
  border-color: rgba(255, 255, 255, 0.36);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
}

.btn.light:hover {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.32), rgba(255, 255, 255, 0.16));
  border-color: rgba(255, 255, 255, 0.56);
  box-shadow: 0 4px 15px rgba(255, 255, 255, 0.16);
  text-shadow: 0 0 6px rgba(255, 255, 255, 0.22);
}

.btn.small {
  padding: 6px 12px;
  font-size: 12px;
}

.btn.icon-only {
  padding: 0;
  width: 38px;
  height: 38px;
  justify-content: center;
}

.text-btn {
  background: none;
  border: none;
  color: var(--gold-primary);
  cursor: pointer;
  font-size: 12px;
  text-decoration: underline;
  padding: 0 5px;
}
.text-btn:hover {
  color: var(--gold-light);
}

.info-text {
  font-size: 13px;
  color: var(--text-dim);
  flex: 1;
  display: flex;
  align-items: center;
  gap: 6px;
}

/* 列表容器 */
.pack-list-container {
  flex: 1;
  overflow-y: auto;
  padding-right: 5px;
}

.pack-list-container::-webkit-scrollbar, .detail-scroll-area::-webkit-scrollbar {
  width: 6px;
}
.pack-list-container::-webkit-scrollbar-track, .detail-scroll-area::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.02);
}
.pack-list-container::-webkit-scrollbar-thumb, .detail-scroll-area::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
}
.pack-list-container::-webkit-scrollbar-thumb:hover, .detail-scroll-area::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}

.pack-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.pack-item {
  position: relative;
  display: flex;
  align-items: center;
  padding: 15px 20px;
  background: rgba(212, 168, 83, 0.03);
  border: 1px solid rgba(212, 168, 83, 0.1);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  overflow: hidden;
  flex-wrap: wrap;
}

.pack-item:hover {
  background: rgba(212, 168, 83, 0.08);
  border-color: rgba(212, 168, 83, 0.2);
  transform: translateX(4px);
}

.pack-item.active {
  background: linear-gradient(90deg, rgba(212, 168, 83, 0.15), transparent);
  border-color: var(--gold-primary);
}

.item-glow {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: var(--gold-primary);
  opacity: 0;
  transition: opacity 0.3s;
}

.pack-item.active .item-glow {
  opacity: 1;
}

.builtin-badge {
  position: absolute;
  top: 8px;
  left: 10px;
  z-index: 3;
  border: 1px solid rgba(212, 168, 83, 0.55);
  border-radius: 4px;
  background: rgba(38, 30, 18, 0.92);
  color: var(--gold-light);
  padding: 2px 7px;
  font-size: 11px;
  line-height: 1.2;
  letter-spacing: 1px;
  cursor: pointer;
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.18);
}

.builtin-badge:hover {
  border-color: var(--gold-primary);
  background: rgba(74, 55, 24, 0.96);
  color: #fff4c9;
}

.detail-builtin-badge {
  position: static;
  flex: 0 0 auto;
  align-self: flex-start;
  margin-top: 4px;
}

.pack-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: var(--text-dim);
  margin-right: 15px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  flex-shrink: 0;
}

.pack-item.active .pack-icon {
  color: var(--gold-primary);
  border-color: rgba(212, 168, 83, 0.3);
  background: rgba(212, 168, 83, 0.05);
}

.pack-icon.story {
  color: #9ac7ff;
  background: rgba(91, 140, 255, 0.08);
  border-color: rgba(110, 160, 255, 0.16);
}

.pack-item.active .pack-icon.story {
  color: #b8d9ff;
  border-color: rgba(132, 182, 255, 0.42);
  background: rgba(91, 140, 255, 0.12);
}

.pack-info {
  flex: 1;
  min-width: 120px;
}

.pack-name {
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 6px;
  color: var(--text-primary);
  letter-spacing: 0.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pack-meta {
  display: flex;
  gap: 15px;
  font-size: 12px;
  color: var(--text-secondary);
  flex-wrap: wrap;
}

.meta-tag {
  display: flex;
  align-items: center;
  gap: 5px;
  opacity: 0.7;
  white-space: nowrap;
}

.pack-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  margin-left: auto;
}

/* 开关样式 */
.usage-switch {
  display: flex;
  align-items: center;
  gap: 10px;
}

.switch-label {
  font-size: 12px;
  color: var(--gold-light);
  white-space: nowrap;
}

.toggle-btn {
  width: 44px;
  height: 24px;
  background: rgba(255,255,255,0.1);
  border-radius: 12px;
  position: relative;
  cursor: pointer;
  border: none;
  transition: all 0.3s;
  flex-shrink: 0;
}

.toggle-btn.active {
  background: var(--gold-primary);
}

.toggle-thumb {
  width: 18px;
  height: 18px;
  background: #fff;
  border-radius: 50%;
  position: absolute;
  top: 3px;
  left: 3px;
  transition: all 0.3s;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

.toggle-btn.active .toggle-thumb {
  left: 23px;
}

.icon-btn {
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  padding: 8px;
  border-radius: 4px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
}

@media (max-width: 600px) {
  .pack-item {
    flex-wrap: wrap;
  }
  .pack-info {
    width: calc(100% - 55px);
    flex: none;
  }
  .pack-actions {
    width: 100%;
    margin-top: 12px;
    justify-content: flex-end;
    padding-left: 55px;
  }
}

.icon-btn.export:hover {
  background: rgba(96, 165, 250, 0.12);
  color: #8cc4ff;
}

.icon-btn.delete:hover {
  background: rgba(255, 82, 82, 0.1);
  color: #ff5252;
}

.icon-btn:disabled,
.icon-btn.disabled {
  cursor: not-allowed;
  opacity: 0.35;
}

.icon-btn.delete:disabled:hover,
.icon-btn.delete.disabled:hover {
  background: transparent;
  color: var(--text-dim);
}

.empty-state {
  text-align: center;
  padding: 60px 0;
  color: var(--text-dim);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
  border: 1px dashed rgba(255, 255, 255, 0.1);
  border-radius: 8px;
}

.empty-icon {
  font-size: 48px;
  opacity: 0.3;
  margin-bottom: 10px;
  color: var(--gold-primary);
}

.empty-state p {
  font-size: 18px;
  font-weight: 300;
  margin: 0;
  color: var(--text-secondary);
}

.sub-text {
  font-size: 13px;
  opacity: 0.6;
}

/* 详情视图样式 */
.detail-header {
  display: flex;
  align-items: center;
  gap: 20px;
  padding-bottom: 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  margin-bottom: 20px;
}

.back-icon-btn {
  width: 32px;
  height: 32px;
  border: 1px solid var(--glass-border);
}

.detail-title-group {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.pack-title-input {
  background: transparent;
  border: none;
  border-bottom: 1px solid transparent;
  color: var(--text-primary);
  font-size: 18px;
  font-weight: 500;
  padding: 2px 0;
  width: 100%;
  transition: all 0.2s;
}

.pack-title-input:focus {
  border-bottom-color: var(--gold-primary);
  outline: none;
}

.detail-meta {
  font-size: 12px;
  color: var(--text-dim);
  display: flex;
  gap: 10px;
  align-items: center;
}

.detail-actions {
  display: flex;
  align-items: center;
}

.detail-scroll-area {
  flex: 1;
  overflow-y: auto;
  padding-right: 5px;
}

.entries-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.entry-item {
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  overflow: hidden;
  transition: all 0.3s ease;
}

.entry-item:hover {
  border-color: rgba(255, 255, 255, 0.1);
}

.entry-item.expanded {
  background: rgba(20, 20, 30, 0.6);
  border-color: var(--gold-primary);
  box-shadow: 0 4px 20px rgba(0,0,0,0.3);
}

.entry-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 15px;
  cursor: pointer;
}

.header-left {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
}

.entry-name-input {
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 500;
  width: 200px;
  transition: color 0.2s;
}

.entry-name-input:focus {
  color: var(--gold-light);
  outline: none;
}

.status-indicator {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #444;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  border: 2px solid rgba(255, 255, 255, 0.1);
  flex-shrink: 0;
}

.status-indicator:hover {
  transform: scale(1.3);
  border-color: rgba(255, 255, 255, 0.3);
}

.status-indicator.active {
  background: #4ade80;
  box-shadow: 0 0 8px rgba(74, 222, 128, 0.6);
  border-color: rgba(74, 222, 128, 0.4);
}

.entry-item.disabled {
  opacity: 0.5;
}

.entry-item.disabled .entry-name-input {
  text-decoration: line-through;
  color: var(--text-dim);
}

.tag-preview {
  display: flex;
  gap: 5px;
}

.mini-tag {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 3px;
  font-family: monospace;
}

.mini-tag.blue {
  background: rgba(59, 130, 246, 0.2);
  color: #60a5fa;
}

.mini-tag.green {
  background: rgba(16, 185, 129, 0.2);
  color: #34d399;
}

.mini-tag.orange {
  background: rgba(251, 146, 60, 0.2);
  color: #fb923c;
}

.mini-tag.red {
  background: rgba(248, 113, 113, 0.2);
  color: #f87171;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.expand-icon {
  color: var(--text-dim);
  transition: transform 0.3s ease;
  font-size: 12px;
  margin-left: 5px;
}

.entry-item.expanded .expand-icon {
  transform: rotate(180deg);
  color: var(--gold-primary);
}

/* 编辑区域样式 */
.entry-body {
  padding: 15px;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
  background: rgba(0, 0, 0, 0.2);
}

.form-group {
  margin-bottom: 15px;
}

.group-label {
  font-size: 12px;
  color: var(--text-dim);
  margin-bottom: 6px;
}

.dark-input {
  width: 100%;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  padding: 8px 10px;
  color: #e0e0e0;
  font-family: monospace;
  font-size: 13px;
  resize: none;
  transition: border-color 0.2s;
}

.dark-input:focus {
  border-color: var(--gold-primary);
  outline: none;
  background: rgba(0, 0, 0, 0.5);
}

.keys-input {
  color: #60a5fa;
}

.content-textarea {
  resize: vertical;
  min-height: 120px;
  line-height: 1.6;
}

/* 逻辑折叠区 */
.logic-section {
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 15px;
}

.logic-header {
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.03);
  font-size: 12px;
  color: var(--text-secondary);
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
}

.logic-header:hover {
  background: rgba(255, 255, 255, 0.05);
}

.logic-content {
  padding: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
}

.form-row {
  display: flex;
  gap: 15px;
}

.form-group.half {
  flex: 1;
}

.properties-row {
  display: flex;
  gap: 20px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed rgba(255, 255, 255, 0.05);
}

.prop-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.prop-item label {
  font-size: 11px;
  color: var(--text-dim);
}

.prop-item.checkbox {
  flex-direction: row;
  align-items: center;
  padding-top: 18px;
}

.prop-item.checkbox label {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  color: var(--text-secondary);
}

.dark-input.number {
  width: 80px;
}

/* 递归控制行 */
.recursion-row {
  flex-wrap: wrap;
}

.recursion-row .prop-item.checkbox {
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
}

.recursion-row .prop-item.checkbox label {
  margin-bottom: 2px;
}

.prop-hint {
  font-size: 10px;
  color: var(--text-dim);
  opacity: 0.7;
  padding-left: 20px;
  line-height: 1.3;
}

.panel-footer {
  padding: 14px;
  text-align: center;
  border-top: 1px solid rgba(212, 168, 83, 0.15);
  background: rgba(212, 168, 83, 0.02);
}

.footer-hint {
  font-size: 12px;
  color: var(--text-dim);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.footer-hint i {
  color: var(--gold-primary);
}

/* 底部操作栏 */
.bottom-action-bar {
  margin-top: 30px;
  display: flex;
  justify-content: flex-start;
  padding: 0 20px;
}

.action-btn {
  background: transparent;
  border: none;
  padding: 10px 20px;
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 12px;
  transition: all 0.3s;
  color: var(--text-secondary);
  opacity: 0.8;
}

.action-btn:hover {
  opacity: 1;
  color: var(--text-primary);
  text-shadow: 0 0 10px rgba(255,255,255,0.3);
}

.back-btn:hover {
  transform: translateX(-5px);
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

/* 过渡动画 */
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.3s ease;
}

.fade-slide-enter-from {
  opacity: 0;
  transform: translateX(20px);
}

.fade-slide-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}

.expand-enter-active,
.expand-leave-active {
  transition: all 0.3s ease;
  overflow: hidden;
}

.expand-enter-from,
.expand-leave-to {
  opacity: 0;
  max-height: 0;
}

.expand-enter-to,
.expand-leave-from {
  opacity: 1;
  max-height: 800px; /* 增加最大高度以适应更多内容 */
}
</style>
