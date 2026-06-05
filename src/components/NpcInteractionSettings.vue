<template>
  <Transition name="settings">
    <div v-if="visible" class="evolution-settings-screen">
      <div class="evo-background-layer">
        <div class="evo-bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
        <div class="evo-bg-overlay"></div>
      </div>

      <div class="evo-main-content">
        <div class="evo-header-section">
          <div class="evo-header-icon">
            <i class="fas fa-comments"></i>
          </div>
          <h2 class="evo-page-title">人物互动设置</h2>
          <p class="evo-page-subtitle">NPC INTERACTION</p>
          <div class="evo-title-decoration">
            <span class="evo-deco-line"></span>
            <span class="evo-deco-diamond"></span>
            <span class="evo-deco-line"></span>
          </div>
        </div>

        <div class="evo-settings-container">
          <div class="evo-settings-card evo-control-section">
            <div class="evo-card-border"></div>
            <div class="evo-card-frame">
              <div class="evo-frame-corner evo-corner-tl"></div>
              <div class="evo-frame-corner evo-corner-tr"></div>
              <div class="evo-frame-corner evo-corner-bl"></div>
              <div class="evo-frame-corner evo-corner-br"></div>
            </div>

            <div class="evo-section-header">
              <div class="evo-section-icon"><i class="fas fa-cogs"></i></div>
              <span class="evo-section-title">系统控制</span>
            </div>

            <div class="evo-control-content">
              <div class="evo-setting-group">
                <div class="evo-setting-info">
                  <span class="evo-setting-title">API 预设</span>
                  <span class="evo-setting-desc">默认跟随主 API，也可为互动系统单独指定预设</span>
                </div>
                <select v-model="localConfig.apiPresetId" class="evo-var-input" style="width: 100%; cursor: pointer;">
                  <option :value="null">跟随主 API</option>
                  <option v-for="preset in apiPresets" :key="preset.id" :value="preset.id">
                    {{ preset.name }}
                  </option>
                </select>
              </div>

              <div class="evo-setting-group">
                <div class="evo-setting-info">
                  <span class="evo-setting-title">显示内心话</span>
                  <span class="evo-setting-desc">开启后在互动日志中显示 NPC 的未说出口想法</span>
                </div>
                <select v-model="localConfig.showInnerThoughts" class="evo-var-input" style="width: 100%; cursor: pointer;">
                  <option :value="true">启用</option>
                  <option :value="false">关闭</option>
                </select>
              </div>

              <div class="evo-toggle-group">
                <div class="evo-toggle-info">
                  <span class="evo-toggle-title">启用互动系统</span>
                  <span class="evo-toggle-desc">关闭后保留历史日志，但禁止发送新的互动请求</span>
                </div>
                <button
                  class="evo-toggle-btn"
                  :class="{ active: localConfig.enabled }"
                  @click="toggleEnabled"
                >
                  <div class="evo-toggle-thumb"></div>
                </button>
              </div>

              <div class="evo-divider"></div>

              <div class="evo-nav-menu">
                <button
                  class="evo-nav-item-btn"
                  :class="{ active: activeTab === 'logs' }"
                  type="button"
                  @click="switchSettingsTab('logs')"
                >
                  <i class="fas fa-book-open"></i>
                  <span>日志查看</span>
                  <i class="fas fa-chevron-right evo-arrow"></i>
                </button>
                <button
                  class="evo-nav-item-btn"
                  :class="{ active: activeTab === 'prompts' }"
                  type="button"
                  @click="switchSettingsTab('prompts')"
                >
                  <i class="fas fa-scroll"></i>
                  <span>提示词预设</span>
                  <i class="fas fa-chevron-right evo-arrow"></i>
                </button>
              </div>

              <div class="evo-note-card">
                <div class="evo-note-title">默认互动预设说明</div>
                <ul class="evo-note-list">
                  <li>默认预设已包含 NPC 状态、玩家状态、世界状态、互动历史与本轮输入插槽</li>
                  <li>输出协议要求返回内心话、正式回复、变量变更操作和前端展示用变化摘要</li>
                  <li>建议优先使用增量操作路径，例如 <code>/npcs/[NPC_ID]/属性/好感度</code></li>
                </ul>
              </div>
            </div>
          </div>

          <div class="evo-settings-card evo-variables-section">
            <template v-if="activeTab === 'logs'">
              <div class="evo-log-view">
                <div class="evo-section-header">
                  <div class="evo-section-icon"><i class="fas fa-book-open"></i></div>
                  <span class="evo-section-title">日志查看</span>
                  <div class="evo-header-actions">
                    <button
                      class="evo-text-btn"
                      :disabled="!canExtractChronicleManually"
                      @click="openChronicleRangeModal"
                    >
                      <i class="fas fa-object-group"></i> 手动提炼事迹
                    </button>
                    <button
                      class="evo-add-btn"
                      :disabled="!latestUnextractedRange || isExtractingChronicle"
                      @click="autoExtractLatestChronicleRange"
                    >
                      <i class="fas" :class="isExtractingChronicle ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'"></i>
                      自动提炼最近未提炼区间
                    </button>
                  </div>
                </div>

                <div class="evo-variables-list-container">
                  <template v-if="!currentCharacterId">
                    <div class="evo-empty-tip">
                      <span>当前未指定 NPC，无法查看互动日志</span>
                    </div>
                  </template>

                  <template v-else>
                    <div class="interaction-chronicle-summary-card">
                      <div class="interaction-chronicle-summary-header">
                        <span>当前人物事迹</span>
                        <span>{{ currentNpcChronicles.length }} 条</span>
                      </div>

                      <div v-if="currentNpcChronicles.length" class="interaction-chronicle-summary-list">
                        <div
                          v-for="(chronicle, index) in currentNpcChronicles"
                          :key="`chronicle_${index}`"
                          class="interaction-chronicle-summary-item"
                        >
                          <span class="interaction-log-badge">事迹 {{ index + 1 }}</span>
                          <span class="interaction-chronicle-summary-text">{{ chronicle }}</span>
                        </div>
                      </div>
                      <div v-else class="interaction-chronicle-empty">
                        当前 NPC 还没有人物事迹记录
                      </div>
                    </div>

                    <div class="interaction-log-viewer">
                      <div v-if="!currentNpcLogItems.length" class="evo-empty-tip">
                        <span>当前 NPC 暂无互动日志</span>
                      </div>

                      <div v-else class="interaction-log-list">
                        <div
                          v-for="item in currentNpcLogItems"
                          :key="item.group.id || item.index"
                          class="interaction-log-item"
                          :class="{ extracted: item.extracted }"
                        >
                          <div class="interaction-log-item-header" @click="toggleLogExpand(item.index)">
                            <span class="interaction-log-badge">#{{ item.index }}</span>
                            <span class="interaction-log-role">{{ item.roleLabel }}</span>
                            <span class="interaction-log-status">
                              <span
                                class="interaction-log-tag"
                                :class="item.extracted ? 'extracted' : 'pending'"
                              >
                                {{ item.extracted ? '事迹' : '未提炼' }}
                              </span>
                            </span>
                            <span class="interaction-log-preview">{{ item.preview }}</span>
                            <i class="fas fa-chevron-right arrow" :class="{ rotated: isLogExpanded(item.index) }"></i>
                          </div>

                          <div v-show="isLogExpanded(item.index)" class="interaction-log-details">
                            <div
                              v-if="item.group.userEntry"
                              class="interaction-log-block"
                            >
                              <div class="interaction-log-label">玩家输入</div>
                              <div class="interaction-log-text">{{ item.group.userEntry.content || '（空）' }}</div>
                            </div>

                            <div
                              v-if="item.group.replyEntry"
                              class="interaction-log-block"
                            >
                              <div class="interaction-log-label">日志正文</div>
                              <div class="interaction-log-text">{{ item.group.replyEntry.content || '（空）' }}</div>
                            </div>

                            <div
                              v-if="item.group.replyEntry && item.group.replyEntry.innerThoughts"
                              class="interaction-log-block thought"
                            >
                              <div class="interaction-log-label">内心话</div>
                              <div class="interaction-log-text">{{ item.group.replyEntry.innerThoughts }}</div>
                            </div>

                            <div
                              v-if="item.group.replyEntry && item.group.replyEntry.variableChanges && item.group.replyEntry.variableChanges.length"
                              class="interaction-log-block"
                            >
                              <div class="interaction-log-label">变量变化</div>
                              <div class="interaction-log-chip-list">
                                <span
                                  v-for="change in item.group.replyEntry.variableChanges"
                                  :key="change.id || change.label"
                                  class="interaction-log-chip"
                                >
                                  {{ change.label }}
                                </span>
                              </div>
                            </div>

                            <div
                              v-if="item.coveringRanges.length"
                              class="interaction-log-block chronicle"
                            >
                              <div class="interaction-log-label">已提炼人物事迹</div>
                              <div class="interaction-log-chronicle-list">
                                <div
                                  v-for="range in item.coveringRanges"
                                  :key="range.id"
                                  class="interaction-log-chronicle-item"
                                >
                                  <div class="interaction-log-chronicle-meta">
                                    <span class="interaction-log-chronicle-badge">
                                      {{ range.mode === 'auto' ? 'AUTO' : 'MANUAL' }}
                                    </span>
                                    <span>{{ getRangeDisplayText(range, item.index) }}</span>
                                  </div>
                                  <div class="interaction-log-text">{{ range.chronicleText }}</div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </template>
                </div>
              </div>
            </template>

            <template v-else-if="!editingPreset">
              <div class="evo-preset-list-view">
                <div class="evo-section-header">
                  <div class="evo-section-icon"><i class="fas fa-folder-open"></i></div>
                  <span class="evo-section-title">预设管理</span>
                  <div class="evo-header-actions">
                    <button class="evo-icon-btn" @click="importPreset" title="导入预设">
                      <i class="fas fa-file-import"></i>
                    </button>
                    <button class="evo-icon-btn" @click="exportAllPresets" title="导出所有预设">
                      <i class="fas fa-file-export"></i>
                    </button>
                    <button class="evo-icon-btn evo-delete-all" @click="deleteAllPresets" title="清空所有">
                      <i class="fas fa-trash-alt"></i>
                    </button>
                    <div class="evo-divider-v"></div>
                    <button class="evo-text-btn" @click="restoreDefaultPresets" title="恢复默认">
                      <i class="fas fa-undo"></i> 默认
                    </button>
                    <button class="evo-add-btn" @click="createNewPreset">
                      <i class="fas fa-plus"></i> 创建预设
                    </button>
                  </div>
                </div>

                <div class="evo-variables-list-container">
                  <div class="evo-preset-list">
                    <div
                      v-for="preset in localConfig.presets"
                      :key="preset.id"
                      class="evo-preset-item"
                      :class="{ active: localConfig.activePresetId === preset.id }"
                    >
                      <div class="evo-preset-info">
                        <span
                          v-if="!preset._isEditingName"
                          class="evo-preset-name"
                          @dblclick="startEditPresetName(preset)"
                        >
                          {{ preset.name }}
                        </span>
                        <input
                          v-else
                          v-model="preset.name"
                          class="evo-var-input evo-name-input"
                          @blur="finishEditPresetName(preset)"
                          @keyup.enter="finishEditPresetName(preset)"
                          autofocus
                        />
                        <span class="evo-preset-count">{{ preset.worldBooks?.length || 0 }} 个条目</span>
                      </div>

                      <div class="evo-preset-actions">
                        <button
                          class="evo-icon-action-btn evo-check-btn"
                          :class="{ active: localConfig.activePresetId === preset.id }"
                          @click="activatePreset(preset.id)"
                          title="使用此预设"
                        >
                          <i class="fas fa-check"></i>
                        </button>
                        <button
                          class="evo-icon-action-btn evo-edit-btn"
                          @click="editPreset(preset)"
                          title="编辑条目"
                        >
                          <i class="fas fa-edit"></i>
                        </button>
                        <button
                          class="evo-icon-action-btn evo-export-btn"
                          @click="exportPreset(preset)"
                          title="导出"
                        >
                          <i class="fas fa-file-export"></i>
                        </button>
                        <button
                          class="evo-icon-action-btn evo-delete-btn"
                          @click="deletePreset(preset.id)"
                          :disabled="localConfig.presets.length <= 1"
                          title="删除"
                        >
                          <i class="fas fa-trash-alt"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <template v-else>
              <div class="evo-entry-edit-view">
                <div class="evo-section-header">
                  <button class="evo-icon-btn evo-back-icon" @click="editingPreset = null">
                    <i class="fas fa-arrow-left"></i>
                  </button>
                  <span class="evo-section-title">{{ editingPreset.name }}</span>
                  <div class="evo-header-actions">
                    <button class="evo-add-btn" @click="addBookEntry">
                      <i class="fas fa-plus"></i> 新增条目
                    </button>
                  </div>
                </div>

                <div class="evo-variables-list-container">
                  <div class="evo-prompt-entries-list">
                    <div
                      v-for="(book, index) in editingPreset.worldBooks"
                      :key="book.id || index"
                      class="evo-prompt-entry-item"
                      :class="{ collapsed: book._collapsed }"
                    >
                      <div class="evo-entry-header">
                        <div class="evo-entry-drag-handle"><i class="fas fa-grip-vertical"></i></div>

                        <div class="evo-switch-wrapper">
                          <label class="evo-switch">
                            <input type="checkbox" v-model="book.enabled" />
                            <span class="evo-slider round"></span>
                          </label>
                        </div>

                        <div class="evo-entry-title-wrapper">
                          <i class="fas fa-lightbulb evo-entry-icon"></i>
                          <input
                            v-model="book.name"
                            class="evo-entry-name-input"
                            placeholder="条目名称"
                          />
                        </div>

                        <div class="evo-entry-controls">
                          <button class="evo-icon-btn" @click="moveEntry(index, -1)" :disabled="index === 0">
                            <i class="fas fa-arrow-up"></i>
                          </button>
                          <button
                            class="evo-icon-btn"
                            @click="moveEntry(index, 1)"
                            :disabled="index === editingPreset.worldBooks.length - 1"
                          >
                            <i class="fas fa-arrow-down"></i>
                          </button>
                          <button class="evo-icon-btn" @click="openFullScreenEdit(book)" title="全屏编辑">
                            <i class="fas fa-expand-alt"></i>
                          </button>
                          <button class="evo-icon-btn" @click="toggleCollapse(book)">
                            <i class="fas" :class="book._collapsed ? 'fa-angle-down' : 'fa-angle-up'"></i>
                          </button>
                          <button class="evo-delete-btn-small" @click="removeBookEntry(index)">
                            <i class="fas fa-trash-alt"></i>
                          </button>
                        </div>
                      </div>

                      <div v-show="!book._collapsed" class="evo-entry-content-area">
                        <textarea
                          v-model="book.content"
                          class="evo-var-input evo-prompt-textarea"
                          placeholder="输入系统指令内容..."
                          rows="4"
                        ></textarea>
                      </div>
                    </div>

                    <div v-if="!editingPreset.worldBooks.length" class="evo-empty-tip">
                      <span>暂无条目，请点击右上角添加</span>
                    </div>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </div>

        <div class="evo-action-bar">
          <button class="evo-action-btn evo-back-btn" @click="handleClose">
            <i class="fas fa-arrow-left"></i>
            <span>返回</span>
          </button>
          <button class="evo-action-btn evo-next-btn" @click="handleSave">
            <span>保存配置</span>
            <i class="fas fa-check"></i>
          </button>
        </div>
      </div>

      <input
        type="file"
        ref="importFileInput"
        accept=".json"
        style="display: none"
        @change="handleImportFile"
      />

      <div v-if="fullScreenEditingBook" class="evo-fullscreen-edit-overlay">
        <div class="evo-fullscreen-edit-modal">
          <div class="evo-fullscreen-header">
            <h3>编辑: {{ fullScreenEditingBook.name }}</h3>
            <button class="evo-icon-btn" @click="closeFullScreenEdit">
              <i class="fas fa-times"></i>
            </button>
          </div>
          <div class="evo-fullscreen-body">
            <textarea
              v-model="fullScreenEditingBook.content"
              class="evo-fullscreen-textarea"
              placeholder="输入详细 Prompt 内容..."
            ></textarea>
          </div>
          <div class="evo-fullscreen-footer">
            <button class="evo-action-btn evo-next-btn" @click="closeFullScreenEdit">
              <span>完成</span>
              <i class="fas fa-check"></i>
            </button>
          </div>
        </div>
      </div>

      <Transition name="fade">
        <div
          v-if="showChronicleRangeModal"
          class="manual-merge-modal-overlay"
          @click="closeChronicleRangeModal"
        >
          <div class="manual-merge-modal-content interaction-chronicle-modal" @click.stop>
            <div class="modal-header">
              <h3 class="modal-title"><i class="fas fa-scroll"></i> 提炼人物事迹</h3>
              <button class="close-btn" @click="closeChronicleRangeModal"><i class="fas fa-times"></i></button>
            </div>
            <p class="modal-subtitle">
              为 <strong>{{ currentCharacterName || '当前 NPC' }}</strong> 选择要提炼的日志区间。提炼完成后会将区间内容写入该 NPC 的一条人物事迹，并给对应日志打上已提炼标记。
            </p>

            <div class="merge-selectors">
              <div class="selector-group">
                <label>首层：</label>
                <select v-model.number="chronicleRangeStart" class="evo-var-input select-inline">
                  <option
                    v-for="floor in availableInteractionLogFloors"
                    :key="`chronicle-start-${floor}`"
                    :value="floor"
                  >
                    #{{ floor }}
                  </option>
                </select>
              </div>
              <div class="selector-span"><i class="fas fa-arrow-right"></i></div>
              <div class="selector-group">
                <label>尾层：</label>
                <select v-model.number="chronicleRangeEnd" class="evo-var-input select-inline">
                  <option
                    v-for="floor in availableInteractionLogFloors"
                    :key="`chronicle-end-${floor}`"
                    :value="floor"
                  >
                    #{{ floor }}
                  </option>
                </select>
              </div>
            </div>

            <div v-if="chronicleRangeError" class="merge-error">
              <i class="fas fa-exclamation-circle"></i> {{ chronicleRangeError }}
            </div>

            <div class="modal-actions-box">
              <button class="action-btn back-btn" @click="closeChronicleRangeModal">取消</button>
              <button
                class="action-btn primary"
                :disabled="isExtractingChronicle || !!chronicleRangeError"
                @click="confirmManualChronicleExtract"
              >
                <i class="fas" :class="isExtractingChronicle ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'"></i>
                <span>{{ isExtractingChronicle ? '提炼中...' : '确认提炼' }}</span>
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </Transition>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import startBg from '../assets/start_bg.jpg'
import { useAppStore } from '../stores/appStore'
import { useDialog } from '../composables/useDialog'
import { useNotification } from '../composables/useNotification'
import { useApi } from '../composables/useApi'
import { useVariableSystem } from '../composables/useVariableSystem'
import { soundManager } from '../utils/sound'
import { exportFile } from '../utils/export-file'
import {
  DEFAULT_INTERACTION_PRESETS,
  generateInteractionId,
  getNpcInteractionChronicleRanges,
  getNpcInteractionLogs,
  normalizeInteractionSystemConfig,
  setNpcInteractionChronicleRanges
} from '../utils/interaction-system'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  character: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['close', 'save'])

const store = useAppStore()
const dialog = useDialog()
const notification = useNotification()
const { callAI } = useApi()
const variableSystem = useVariableSystem()

const localConfig = reactive({
  enabled: true,
  presets: [],
  activePresetId: null,
  apiPresetId: null,
  showInnerThoughts: true
})

const editingPreset = ref(null)
const importFileInput = ref(null)
const fullScreenEditingBook = ref(null)
const activeTab = ref('prompts')
const showChronicleRangeModal = ref(false)
const chronicleRangeStart = ref(null)
const chronicleRangeEnd = ref(null)
const isExtractingChronicle = ref(false)
const expandedLogState = reactive({})

const apiPresets = computed(() => store.globalConfig.apiPresets || [])

const currentCharacterId = computed(() => {
  return String(props.character?.id || props.character?.姓名 || props.character?.name || '').trim()
})

const currentCharacterName = computed(() => {
  return props.character?.姓名 || props.character?.name || '当前 NPC'
})

const liveInteractionConfig = computed(() => {
  return normalizeInteractionSystemConfig(store.config?.interactionSystem || {})
})

const currentNpcLogs = computed(() => {
  if (!currentCharacterId.value) return []
  return getNpcInteractionLogs(liveInteractionConfig.value, currentCharacterId.value)
})

const currentNpcChronicleRanges = computed(() => {
  if (!currentCharacterId.value) return []
  return getNpcInteractionChronicleRanges(liveInteractionConfig.value, currentCharacterId.value)
})

const currentNpcData = computed(() => {
  const state = variableSystem.getSystemState?.() || {}
  return state?.npcs?.[currentCharacterId.value] || props.character || {}
})

const currentNpcChronicles = computed(() => {
  return normalizeTextList(
    currentNpcData.value?.人物事迹 ??
    currentNpcData.value?.characterDeeds ??
    currentNpcData.value?.deeds ??
    currentNpcData.value?.经历列表
  )
})

function getInteractionGroupEntries(group = {}) {
  return [group.userEntry, group.replyEntry].filter(entry => entry && typeof entry === 'object')
}

function getInteractionGroupEntryIds(group = {}) {
  return getInteractionGroupEntries(group)
    .map(entry => entry.id)
    .filter(Boolean)
}

function buildInteractionGroups(logs = []) {
  const groups = []
  let currentGroup = null

  ;(Array.isArray(logs) ? logs : []).forEach((entry, index) => {
    if (!entry || typeof entry !== 'object') return

    if (entry.role === 'user') {
      currentGroup = {
        id: entry.interactionId || entry.id || `interaction_group_${index}`,
        userEntry: entry,
        replyEntry: null
      }
      groups.push(currentGroup)
      return
    }

    if (!currentGroup || currentGroup.replyEntry) {
      currentGroup = {
        id: entry.interactionId || entry.id || `interaction_group_orphan_${index}`,
        userEntry: null,
        replyEntry: entry
      }
      groups.push(currentGroup)
      return
    }

    currentGroup.replyEntry = entry
  })

  return groups
}

const currentNpcLogGroups = computed(() => {
  return buildInteractionGroups(currentNpcLogs.value)
})

const availableInteractionLogFloors = computed(() => {
  return currentNpcLogGroups.value.map((_, index) => index + 1)
})

const currentNpcLogItems = computed(() => {
  return currentNpcLogGroups.value.map((group, index) => {
    const coveringRanges = getChronicleRangesForGroup(index + 1, group)
    return {
      index: index + 1,
      group,
      roleLabel: getInteractionGroupRoleLabel(group),
      preview: buildInteractionLogPreview(group),
      extracted: coveringRanges.length > 0,
      coveringRanges
    }
  })
})

const latestUnextractedRange = computed(() => {
  const items = currentNpcLogItems.value
  if (!items.length) return null

  let end = -1
  for (let index = items.length - 1; index >= 0; index -= 1) {
    if (!items[index].extracted) {
      end = index + 1
      break
    }
  }

  if (end === -1) return null

  let start = end
  for (let index = end - 2; index >= 0; index -= 1) {
    if (items[index].extracted) break
    start = index + 1
  }

  return { start, end }
})

const canExtractChronicleManually = computed(() => {
  return Boolean(currentCharacterId.value && availableInteractionLogFloors.value.length > 0)
})

const chronicleRangeError = computed(() => {
  if (!currentCharacterId.value) return '当前未指定 NPC'
  if (!chronicleRangeStart.value || !chronicleRangeEnd.value) return '请选择首层和尾层'
  if (chronicleRangeStart.value > chronicleRangeEnd.value) return '首层不能大于尾层'

  const selectedItems = currentNpcLogItems.value.slice(chronicleRangeStart.value - 1, chronicleRangeEnd.value)
  if (!selectedItems.length) return '所选区间没有可提炼的日志'
  if (isChronicleRangeOverlapping(chronicleRangeStart.value, chronicleRangeEnd.value)) {
    return '所选区间与已提炼日志重叠，请改选未提炼区间'
  }
  return ''
})

function cloneData(value) {
  return JSON.parse(JSON.stringify(value))
}

function normalizeTextList(value) {
  if (Array.isArray(value)) {
    return value
      .map(item => String(item ?? '').trim())
      .filter(Boolean)
  }

  if (typeof value === 'string') {
    return value
      .split('\n')
      .map(item => item.trim())
      .filter(Boolean)
  }

  return []
}

function ensureCollapsedFlags(presets = []) {
  presets.forEach((preset) => {
    if (Array.isArray(preset.worldBooks)) {
      preset.worldBooks.forEach((book) => {
        if (book._collapsed === undefined) book._collapsed = true
      })
    }
  })
}

function clearExpandedLogState() {
  Object.keys(expandedLogState).forEach((key) => {
    delete expandedLogState[key]
  })
}

function getInteractionRoleLabel(entry = {}) {
  if (entry.role === 'user') return '玩家输入'
  if (entry.role === 'system') return '系统消息'
  return `${currentCharacterName.value} 回复`
}

function getInteractionGroupRoleLabel(group = {}) {
  if (group.replyEntry) return getInteractionRoleLabel(group.replyEntry)
  if (group.userEntry) return getInteractionRoleLabel(group.userEntry)
  return '互动日志'
}

function buildInteractionLogPreview(group = {}) {
  const userText = String((group.userEntry && group.userEntry.content) || '').trim()
  const replyText = String((group.replyEntry && group.replyEntry.content) || '').trim()
  const thoughtText = String((group.replyEntry && group.replyEntry.innerThoughts) || '').trim()
  const segments = []

  if (userText) {
    segments.push(`玩家：${userText}`)
  }
  if (thoughtText) {
    segments.push(`内心：${thoughtText}`)
  } else if (replyText) {
    segments.push(`回复：${replyText}`)
  }

  const source = segments.join(' / ') || '（空日志）'
  return source.length > 60 ? `${source.slice(0, 60)}...` : source
}

function getChronicleEntryIds(range = {}) {
  if (Array.isArray(range.entryIds) && range.entryIds.length > 0) {
    return range.entryIds.filter(Boolean)
  }
  return [range.startEntryId, range.endEntryId].filter(Boolean)
}

function getChronicleRangesForGroup(logIndex, group = {}) {
  const groupEntryIds = getInteractionGroupEntryIds(group)

  return currentNpcChronicleRanges.value.filter((range) => {
    const rangeEntryIds = getChronicleEntryIds(range)
    if (rangeEntryIds.length > 0 && groupEntryIds.length > 0) {
      return groupEntryIds.some(id => rangeEntryIds.includes(id))
    }
    if (range.startIndex != null && range.endIndex != null) {
      return logIndex >= range.startIndex && logIndex <= range.endIndex
    }
    return false
  })
}

function getRangeDisplayText(range = {}, fallbackIndex = 1) {
  const rangeEntryIds = getChronicleEntryIds(range)

  if (rangeEntryIds.length > 0) {
    const matchedIndexes = currentNpcLogGroups.value
      .map((group, index) => ({
        index: index + 1,
        entryIds: getInteractionGroupEntryIds(group)
      }))
      .filter(item => item.entryIds.some(id => rangeEntryIds.includes(id)))
      .map(item => item.index)

    if (matchedIndexes.length > 0) {
      const start = matchedIndexes[0]
      const end = matchedIndexes[matchedIndexes.length - 1]
      return start === end ? `#${start}` : `#${start} - #${end}`
    }
  }

  const start = Number(range.startIndex) || fallbackIndex
  const end = Number(range.endIndex) || fallbackIndex
  return start === end ? `#${start}` : `#${start} - #${end}`
}

function isChronicleRangeOverlapping(start, end) {
  const selectedIds = currentNpcLogItems.value
    .slice(start - 1, end)
    .flatMap(item => getInteractionGroupEntryIds(item.group))
    .filter(Boolean)

  return currentNpcChronicleRanges.value.some((range) => {
    const rangeEntryIds = getChronicleEntryIds(range)

    if (selectedIds.length > 0 && rangeEntryIds.length > 0) {
      return selectedIds.some(id => rangeEntryIds.includes(id))
    }

    if (range.startIndex != null && range.endIndex != null) {
      return !(end < range.startIndex || start > range.endIndex)
    }

    return false
  })
}

function syncLocalConfigFromStore() {
  const normalized = normalizeInteractionSystemConfig(store.config?.interactionSystem || {})
  localConfig.enabled = normalized.enabled
  localConfig.apiPresetId = normalized.apiPresetId || null
  localConfig.showInnerThoughts = normalized.showInnerThoughts !== false
  localConfig.presets = cloneData(normalized.presets || [])
  localConfig.activePresetId = normalized.activePresetId || localConfig.presets[0]?.id || null
  ensureCollapsedFlags(localConfig.presets)

  editingPreset.value = null
  fullScreenEditingBook.value = null
  activeTab.value = 'prompts'
  showChronicleRangeModal.value = false
  chronicleRangeStart.value = null
  chronicleRangeEnd.value = null
  clearExpandedLogState()
}

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      syncLocalConfigFromStore()
    }
  },
  { immediate: true }
)

function generateId(prefix = 'interaction') {
  return generateInteractionId(prefix)
}

function toggleEnabled() {
  soundManager.playClick()
  localConfig.enabled = !localConfig.enabled
}

function switchSettingsTab(tabKey) {
  if (activeTab.value === tabKey) return
  soundManager.playClick()
  activeTab.value = tabKey
  if (tabKey !== 'prompts') {
    editingPreset.value = null
  }
}

function toggleLogExpand(index) {
  expandedLogState[index] = !expandedLogState[index]
  soundManager.playClick()
}

function isLogExpanded(index) {
  return !!expandedLogState[index]
}

function createNewPreset() {
  soundManager.playClick()
  const newPreset = {
    id: generateId('preset'),
    name: '新互动预设',
    worldBooks: [
      {
        id: generateId('entry'),
        name: '基础配置',
        content: '请根据当前 NPC、玩家与互动历史输出 JSON 格式的互动结果。',
        enabled: true,
        _collapsed: false
      }
    ]
  }
  localConfig.presets.push(newPreset)
  localConfig.activePresetId = newPreset.id
}

async function deletePreset(id) {
  if (localConfig.presets.length <= 1) return
  soundManager.playClick()
  const confirmed = await dialog.confirm('确定要删除此互动预设吗？')
  if (!confirmed) return

  localConfig.presets = localConfig.presets.filter(preset => preset.id !== id)
  if (localConfig.activePresetId === id) {
    localConfig.activePresetId = localConfig.presets[0]?.id || null
  }
  if (editingPreset.value?.id === id) {
    editingPreset.value = null
  }
}

function activatePreset(id) {
  soundManager.playClick()
  localConfig.activePresetId = id
}

function editPreset(preset) {
  soundManager.playClick()
  editingPreset.value = preset
}

function startEditPresetName(preset) {
  preset._isEditingName = true
}

function finishEditPresetName(preset) {
  preset._isEditingName = false
  if (!String(preset.name || '').trim()) {
    preset.name = '未命名互动预设'
  }
}

async function restoreDefaultPresets() {
  const confirmed = await dialog.confirm('确定要恢复默认互动预设吗？当前列表会被默认内容覆盖。')
  if (!confirmed) return

  soundManager.playConfirm()
  localConfig.presets = cloneData(DEFAULT_INTERACTION_PRESETS)
  localConfig.activePresetId = localConfig.presets[0]?.id || null
  ensureCollapsedFlags(localConfig.presets)
  editingPreset.value = null
}

async function exportPreset(preset) {
  soundManager.playClick()

  if (!preset || !Array.isArray(preset.worldBooks)) {
    notification.error('导出失败：预设数据无效')
    return
  }

  try {
    const presetToExport = cloneData(preset)
    delete presetToExport._isEditingName
    presetToExport.worldBooks?.forEach((book) => {
      if (book && typeof book === 'object') delete book._collapsed
    })

    const data = JSON.stringify([presetToExport], null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const safeName = String(presetToExport.name || 'interaction_preset').replace(/[\\/:*?"<>|]/g, '_').trim() || 'interaction_preset'
    await exportFile(blob, `interaction_preset_${safeName}_${new Date().toISOString().slice(0, 10)}.json`, {
      title: 'Export interaction preset'
    })
  } catch (error) {
    console.error(error)
    notification.error('导出失败：请稍后重试')
  }
}

async function exportAllPresets() {
  soundManager.playClick()
  const data = JSON.stringify(localConfig.presets, null, 2)
  await exportFile(blob, `interaction_presets_${new Date().toISOString().slice(0, 10)}.json`, { title: 'Export JSON' })
}

function importPreset() {
  soundManager.playClick()
  if (!importFileInput.value) {
    notification.error('导入失败：文件选择器未初始化')
    return
  }
  importFileInput.value.click()
}

function handleImportFile(event) {
  const file = event.target.files[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = (loadEvent) => {
    try {
      const imported = JSON.parse(loadEvent.target.result)
      if (!Array.isArray(imported)) {
        dialog.alert('导入失败：文件格式不正确，需要预设数组格式。')
        soundManager.playError()
        return
      }

      let addedCount = 0
      imported.forEach((presetLike) => {
        if (!Array.isArray(presetLike?.worldBooks)) return
        const preset = cloneData(presetLike)
        preset.id = generateId('preset')
        if (!String(preset.name || '').trim()) preset.name = '导入互动预设'
        preset.worldBooks.forEach((book) => {
          book.id = book.id || generateId('entry')
          book._collapsed = true
        })
        localConfig.presets.push(preset)
        addedCount += 1
      })

      if (addedCount > 0) {
        soundManager.playSuccess()
        localConfig.activePresetId = localConfig.presets[localConfig.presets.length - 1].id
        notification.success(`成功导入 ${addedCount} 个互动预设`)
      } else {
        dialog.alert('导入失败：未找到有效的互动预设数据')
        soundManager.playError()
      }
    } catch (error) {
      console.error(error)
      dialog.alert('导入失败：无法解析文件')
      soundManager.playError()
    }
  }

  reader.readAsText(file)
  event.target.value = ''
}

async function deleteAllPresets() {
  const confirmed = await dialog.confirm('确定要清空所有互动预设吗？系统会保留一个空白预设。')
  if (!confirmed) return

  soundManager.playClick()
  const emptyPreset = {
    id: generateId('preset'),
    name: '默认互动预设',
    worldBooks: []
  }
  localConfig.presets = [emptyPreset]
  localConfig.activePresetId = emptyPreset.id
  editingPreset.value = null
}

function addBookEntry() {
  if (!editingPreset.value) return
  soundManager.playClick()
  editingPreset.value.worldBooks.push({
    id: generateId('entry'),
    name: '新条目',
    content: '',
    enabled: true,
    _collapsed: false
  })
}

function removeBookEntry(index) {
  if (!editingPreset.value) return
  soundManager.playClick()
  editingPreset.value.worldBooks.splice(index, 1)
}

function moveEntry(index, direction) {
  if (!editingPreset.value) return
  const list = editingPreset.value.worldBooks
  const newIndex = index + direction
  if (newIndex < 0 || newIndex >= list.length) return

  const item = list[index]
  list.splice(index, 1)
  list.splice(newIndex, 0, item)
}

function toggleCollapse(book) {
  book._collapsed = !book._collapsed
}

function openFullScreenEdit(book) {
  soundManager.playClick()
  fullScreenEditingBook.value = book
}

function closeFullScreenEdit() {
  soundManager.playClick()
  fullScreenEditingBook.value = null
}

function openChronicleRangeModal() {
  if (!canExtractChronicleManually.value) {
    notification.info('当前 NPC 暂无可提炼日志')
    return
  }

  const latestRange = latestUnextractedRange.value
  chronicleRangeStart.value = latestRange?.start || availableInteractionLogFloors.value[0] || 1
  chronicleRangeEnd.value = latestRange?.end || availableInteractionLogFloors.value[availableInteractionLogFloors.value.length - 1] || chronicleRangeStart.value
  showChronicleRangeModal.value = true
  soundManager.playClick()
}

function closeChronicleRangeModal() {
  showChronicleRangeModal.value = false
  soundManager.playClick()
}

function buildInteractionApiConfig(presetId) {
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

  const normalizeReasoningEffort = (value) => {
    if (typeof value !== 'string') return ''
    const normalized = value.trim().toLowerCase()
    return ['low', 'medium', 'high'].includes(normalized) ? normalized : ''
  }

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
    stream: data.stream !== undefined ? data.stream : (apiConfig.stream !== undefined ? apiConfig.stream : true),
    context_size: data.context_size !== undefined ? Number(data.context_size) : (apiConfig.context_size ?? 8192),
    max_tokens: data.max_tokens !== undefined ? Number(data.max_tokens) : (apiConfig.max_tokens ?? 500),
    temperature: data.temperature !== undefined ? Number(data.temperature) : (apiConfig.temperature !== undefined ? Number(apiConfig.temperature) : 0.7),
    top_p: data.top_p !== undefined ? Number(data.top_p) : (apiConfig.top_p !== undefined ? Number(apiConfig.top_p) : 1.0),
    frequency_penalty: data.frequency_penalty !== undefined ? Number(data.frequency_penalty) : (apiConfig.frequency_penalty ?? 0),
    presence_penalty: data.presence_penalty !== undefined ? Number(data.presence_penalty) : (apiConfig.presence_penalty ?? 0),
    top_k: data.top_k !== undefined ? Number(data.top_k) : (apiConfig.top_k ?? 0),
    web_search: data.web_search === true ? true : apiConfig.web_search === true,
    reasoning_effort: normalizeReasoningEffort(data.reasoning_effort ?? apiConfig.reasoning_effort)
  }
}

function sanitizeChronicleText(rawText) {
  let text = String(rawText || '').trim()
  if (!text) return ''
  text = text.replace(/^\s*```(?:[\w-]+)?/i, '').replace(/```\s*$/i, '').trim()
  text = text.replace(/<\/?chronicle>/gi, '').trim()
  text = text.replace(/^(人物事迹|事迹)[:：]\s*/i, '').trim()
  text = text.replace(/^["'“”]+|["'“”]+$/g, '').trim()
  text = text.replace(/\s*\n+\s*/g, ' ').trim()
  if (/^无有效人物事迹/.test(text)) return ''
  return text
}

function buildChronicleSourceText(items = [], startFloor = 1) {
  return items
    .map((item, index) => {
      const floor = startFloor + index
      const group = item && item.group ? item.group : item
      const replyEntry = group.replyEntry
      const lines = [`#${floor}`]

      if (group.userEntry) {
        lines.push(`[玩家输入] ${group.userEntry.content || '（空）'}`)
      }

      if (replyEntry) {
        lines.push(`[${getInteractionRoleLabel(replyEntry)}] ${replyEntry.content || '（空）'}`)
        if (replyEntry.innerThoughts) {
          lines.push(`内心话：${replyEntry.innerThoughts}`)
        }
        if (Array.isArray(replyEntry.variableChanges) && replyEntry.variableChanges.length > 0) {
          lines.push(`变量变化：${replyEntry.variableChanges.map(change => change.label).join('；')}`)
        }
      }

      if (!group.userEntry && !replyEntry) {
        lines.push('（空日志）')
      }

      return lines.join('\n')
    })
    .join('\n\n')
}

async function requestChronicleSummary(entries = [], startFloor = 1, endFloor = 1, mode = 'manual') {
  const promptMessages = [
    {
      role: 'system',
      content: `你是“异世界人物事迹整理员”。
你的任务是把同一名 NPC 的一段互动日志提炼成适合写入“人物事迹”的一条简洁记录。

要求：
1. 只记录已经发生且值得长期保留的客观经历、关系变化、承诺、冲突、转折或重要状态变化。
2. 必须明确写出 NPC 名称“${currentCharacterName.value}”，必要时可写玩家，但不要写成对白。
3. 输出 1 条简洁完整的中文事迹，禁止编号、Markdown、代码块、JSON。
4. 不要简单复述每句对话，而要归纳成“已经发生过什么”。
5. 若这段日志不足以形成有效人物事迹，只输出“无有效人物事迹”。`
    },
    {
      role: 'user',
      content: `当前 NPC：${currentCharacterName.value}

已有人物事迹：
${currentNpcChronicles.value.length ? currentNpcChronicles.value.map((item, index) => `${index + 1}. ${item}`).join('\n') : '暂无'}

待提炼日志区间：#${startFloor} - #${endFloor}
提炼模式：${mode === 'auto' ? '自动提炼最近未提炼区间' : '手动选择区间'}

日志内容：
${buildChronicleSourceText(entries, startFloor)}`
    }
  ]

  const response = await callAI(
    {
      ...buildInteractionApiConfig(localConfig.apiPresetId),
      stream: false,
      skipPromptBuild: true
    },
    promptMessages,
    null,
    null
  )

  return sanitizeChronicleText(response?.content || response || '')
}

async function persistChronicleExtraction(items = [], startFloor = 1, endFloor = 1, chronicleText = '', mode = 'manual') {
  if (!currentCharacterId.value || !chronicleText || !items.length) return

  const flatEntries = items
    .flatMap(item => getInteractionGroupEntries(item && item.group ? item.group : item))
    .filter(Boolean)

  if (!flatEntries.length) return

  const currentConfig = normalizeInteractionSystemConfig(store.config?.interactionSystem || {})
  const existingRanges = getNpcInteractionChronicleRanges(currentConfig, currentCharacterId.value)
  const nextRange = {
    id: generateId('chronicle_range'),
    startEntryId: flatEntries[0]?.id || '',
    endEntryId: flatEntries[flatEntries.length - 1]?.id || '',
    startIndex: startFloor,
    endIndex: endFloor,
    entryIds: flatEntries.map(entry => entry?.id).filter(Boolean),
    chronicleText,
    mode,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }

  const existingChronicles = currentNpcChronicles.value.slice()
  const nextChronicles = existingChronicles.includes(chronicleText)
    ? existingChronicles
    : [...existingChronicles, chronicleText]

  variableSystem.updateCharacterData(currentCharacterId.value, {
    人物事迹: nextChronicles
  })

  store.config.interactionSystem = setNpcInteractionChronicleRanges(
    currentConfig,
    currentCharacterId.value,
    [...existingRanges, nextRange]
  )

  await store.saveGame()
}

function sendChronicleToAdventureInput(chronicleText = '') {
  const text = String(chronicleText || '').trim()
  if (!text || typeof store.setPendingAdventureInputText !== 'function') return false

  const npcName = String(currentCharacterName.value || '当前 NPC').trim()
  store.setPendingAdventureInputText(`【人物互动：${npcName}】\n${text}`)
  return true
}

async function extractChronicleRange(startFloor, endFloor, mode = 'manual') {
  if (isExtractingChronicle.value) return false
  if (!currentCharacterId.value) {
    notification.error('当前未指定 NPC')
    return false
  }

  const items = currentNpcLogItems.value.slice(startFloor - 1, endFloor)
  if (!items.length) {
    notification.warning('所选区间没有可提炼日志')
    return false
  }

  isExtractingChronicle.value = true
  try {
    const chronicleText = await requestChronicleSummary(items, startFloor, endFloor, mode)
    if (!chronicleText) {
      notification.info('这段日志暂时不足以提炼为有效人物事迹')
      return false
    }

    await persistChronicleExtraction(items, startFloor, endFloor, chronicleText, mode)
    sendChronicleToAdventureInput(chronicleText)
    notification.success(mode === 'auto' ? '已自动提炼最近未提炼区间' : '已提炼为人物事迹')
    return true
  } catch (error) {
    console.error('提炼人物事迹失败:', error)
    notification.error(`提炼失败：${error?.message || '未知错误'}`)
    return false
  } finally {
    isExtractingChronicle.value = false
  }
}

async function confirmManualChronicleExtract() {
  if (chronicleRangeError.value || isExtractingChronicle.value) return
  const success = await extractChronicleRange(chronicleRangeStart.value, chronicleRangeEnd.value, 'manual')
  if (success) {
    closeChronicleRangeModal()
  }
}

async function autoExtractLatestChronicleRange() {
  if (!latestUnextractedRange.value) {
    notification.info('当前没有可自动提炼的最近未提炼区间')
    return
  }

  soundManager.playConfirm()
  await extractChronicleRange(latestUnextractedRange.value.start, latestUnextractedRange.value.end, 'auto')
}

function getAgentState() {
  return {
    activePanelId: showChronicleRangeModal.value ? 'game.npc_interaction.chronicle_range' : (activeTab.value === 'logs' ? 'game.npc_interaction.logs' : 'game.npc_interaction.prompts'),
    activePanelLabel: showChronicleRangeModal.value ? 'NPC互动-提炼范围' : (activeTab.value === 'logs' ? 'NPC互动-日志' : 'NPC互动-提示词'),
    activeTab: activeTab.value,
    currentCharacterName: currentCharacterName.value,
    groups: [
      {
        label: 'NPC互动设置',
        items: [
          { name: '提示词', description: '管理 NPC 互动预设与配置' },
          { name: '日志', description: '查看互动日志与人物事迹提炼' }
        ]
      }
    ]
  }
}

function switchTabForAgent(tab = 'prompts') {
  const text = String(tab || '').trim().toLowerCase()
  activeTab.value = ['logs', 'log', '日志'].includes(text) ? 'logs' : 'prompts'
  return `已切换到${activeTab.value === 'logs' ? 'NPC互动-日志' : 'NPC互动-提示词'}。`
}

function openChronicleRangeModalForAgent() {
  openChronicleRangeModal()
  return showChronicleRangeModal.value ? '已打开 NPC互动-提炼范围。' : '当前没有可提炼的日志范围。'
}

defineExpose({
  getAgentState,
  switchTabForAgent,
  openChronicleRangeModalForAgent
})

function handleClose() {
  soundManager.playClick()
  emit('close')
}

async function handleSave() {
  soundManager.playConfirm()

  const presetsToSave = cloneData(localConfig.presets)
  presetsToSave.forEach((preset) => {
    delete preset._isEditingName
  })

  const nextConfig = normalizeInteractionSystemConfig({
    ...(store.config?.interactionSystem || {}),
    enabled: localConfig.enabled,
    apiPresetId: localConfig.apiPresetId || null,
    showInnerThoughts: localConfig.showInnerThoughts,
    presets: presetsToSave,
    activePresetId: localConfig.activePresetId
  })

  store.config.interactionSystem = nextConfig
  await store.saveGame()
  notification.success('互动配置已保存')
  emit('save')
  emit('close')
}
</script>

<style scoped>
/* ===== Evolution Settings Full Screen Layout ===== */
.evolution-settings-screen {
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
  z-index: 300;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.evo-background-layer {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.evo-bg-image {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  filter: blur(8px) brightness(0.4);
  transform: scale(1.1);
}

.evo-bg-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 15, 26, 0.85);
}

.evo-main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 900px;
  height: 85vh;
  display: flex;
  flex-direction: column;
  padding: 20px 20px 10px;
}

/* Header */
.evo-header-section {
  text-align: center;
  margin-bottom: 20px;
  flex-shrink: 0;
}

.evo-header-icon {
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

.evo-page-title {
  font-size: 24px;
  color: var(--text-primary);
  margin: 0 0 4px;
  letter-spacing: 2px;
}

.evo-page-subtitle {
  font-size: 10px;
  color: var(--text-dim);
  letter-spacing: 3px;
  margin-bottom: 8px;
}

.evo-title-decoration {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.evo-deco-line {
  width: 40px;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--gold-primary));
}

.evo-deco-line:last-child {
  background: linear-gradient(90deg, var(--gold-primary), transparent);
}

.evo-deco-diamond {
  width: 6px;
  height: 6px;
  background: var(--gold-primary);
  transform: rotate(45deg);
  box-shadow: 0 0 8px var(--gold-glow);
}

/* Container */
.evo-settings-container {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 20px;
  flex: 1;
  min-height: 0;
  margin-bottom: 20px;
}

.evo-settings-card {
  position: relative;
  background: var(--glass-bg);
  border-radius: 12px;
  backdrop-filter: blur(10px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--glass-border);
}

.evo-card-border {
  position: absolute;
  inset: 0;
  border: 1px solid rgba(212, 168, 83, 0.15);
  border-radius: 12px;
  pointer-events: none;
  z-index: 2;
}

.evo-card-frame {
  position: absolute;
  inset: 6px;
  pointer-events: none;
  opacity: 0.3;
}

.evo-frame-corner {
  position: absolute;
  width: 10px;
  height: 10px;
}

.evo-frame-corner::before,
.evo-frame-corner::after {
  content: '';
  position: absolute;
  background: var(--gold-primary);
}

.evo-corner-tl {
  top: 0;
  left: 0;
}

.evo-corner-tl::before {
  width: 10px;
  height: 1px;
  top: 0;
  left: 0;
}

.evo-corner-tl::after {
  width: 1px;
  height: 10px;
  top: 0;
  left: 0;
}

.evo-corner-tr {
  top: 0;
  right: 0;
}

.evo-corner-tr::before {
  width: 10px;
  height: 1px;
  top: 0;
  right: 0;
}

.evo-corner-tr::after {
  width: 1px;
  height: 10px;
  top: 0;
  right: 0;
}

.evo-corner-bl {
  bottom: 0;
  left: 0;
}

.evo-corner-bl::before {
  width: 10px;
  height: 1px;
  bottom: 0;
  left: 0;
}

.evo-corner-bl::after {
  width: 1px;
  height: 10px;
  bottom: 0;
  left: 0;
}

.evo-corner-br {
  bottom: 0;
  right: 0;
}

.evo-corner-br::before {
  width: 10px;
  height: 1px;
  bottom: 0;
  right: 0;
}

.evo-corner-br::after {
  width: 1px;
  height: 10px;
  bottom: 0;
  right: 0;
}

.evo-section-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 15px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.evo-section-header .evo-header-actions {
  margin-left: auto;
}

.evo-section-icon {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gold-primary);
}

.evo-section-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

/* Left Control */
.evo-control-content {
  padding: 20px;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.evo-setting-group {
  margin-bottom: 20px;
}

.evo-setting-info {
  margin-bottom: 8px;
}

.evo-setting-title {
  display: block;
  font-size: 14px;
  color: var(--text-primary);
}

.evo-setting-desc {
  display: block;
  margin-top: 4px;
  font-size: 11px;
  color: var(--text-dim);
  line-height: 1.6;
}

.evo-toggle-group {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  gap: 16px;
}

.evo-toggle-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.evo-toggle-title {
  font-size: 14px;
  color: var(--text-primary);
}

.evo-toggle-desc {
  font-size: 11px;
  color: var(--text-dim);
  line-height: 1.6;
}

.evo-toggle-btn {
  width: 44px;
  height: 24px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  position: relative;
  cursor: pointer;
  border: none;
  transition: all 0.3s;
  flex-shrink: 0;
}

.evo-toggle-btn.active {
  background: var(--gold-primary);
}

.evo-toggle-thumb {
  width: 18px;
  height: 18px;
  background: #fff;
  border-radius: 50%;
  position: absolute;
  top: 3px;
  left: 3px;
  transition: all 0.3s;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.evo-toggle-btn.active .evo-toggle-thumb {
  left: 23px;
}

.evo-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.05);
  margin: 20px 0;
}

/* Nav Menu */
.evo-nav-menu {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.evo-nav-menu.disabled {
  opacity: 0.5;
  pointer-events: none;
}

.evo-nav-item-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 15px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;
  font-size: 14px;
}

.evo-nav-item-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text-primary);
  transform: translateX(2px);
}

.evo-nav-item-btn.active {
  background: rgba(212, 168, 83, 0.15);
  border-color: var(--gold-primary);
  color: var(--gold-light);
  box-shadow: 0 0 15px rgba(212, 168, 83, 0.1);
}

.evo-nav-item-btn i:first-child {
  width: 20px;
  text-align: center;
  color: var(--gold-primary);
  opacity: 0.8;
}

.evo-arrow {
  margin-left: auto;
  font-size: 10px;
  opacity: 0.5;
  transition: transform 0.2s;
}

.evo-nav-item-btn.active .evo-arrow {
  opacity: 1;
  transform: translateX(2px);
  color: var(--gold-primary);
}

.evo-note-card {
  margin-top: auto;
  padding: 12px 14px;
  border-radius: 8px;
  background: rgba(212, 168, 83, 0.08);
  border: 1px solid rgba(212, 168, 83, 0.16);
}

.evo-note-title {
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--gold-light);
}

.evo-note-list {
  margin: 0;
  padding-left: 18px;
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.7;
}

.evo-note-list code {
  color: var(--gold-light);
  font-size: 11px;
  background: rgba(212, 168, 83, 0.08);
  border: 1px solid rgba(212, 168, 83, 0.18);
  border-radius: 4px;
  padding: 1px 4px;
}

/* Right Panel */
.evo-variables-list-container {
  flex: 1;
  overflow-y: auto;
  padding: 10px;
  min-height: 0;
}

.evo-preset-list-view,
.evo-entry-edit-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

/* Header Actions */
.evo-header-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.evo-divider-v {
  width: 1px;
  height: 20px;
  background: rgba(255, 255, 255, 0.1);
}

.evo-text-btn {
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
  transition: color 0.2s;
}

.evo-text-btn:hover {
  color: var(--text-primary);
}

.evo-add-btn {
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  color: var(--gold-primary);
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 6px;
}

.evo-add-btn:hover {
  background: rgba(212, 168, 83, 0.2);
}

.evo-icon-btn {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: var(--text-secondary);
  width: 28px;
  height: 28px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}

.evo-icon-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
}

.evo-icon-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.evo-back-icon {
  margin-right: 10px;
}

/* Preset List */
.evo-preset-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 20px;
}

.evo-preset-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  transition: all 0.2s;
  gap: 14px;
}

.evo-preset-item:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(212, 168, 83, 0.2);
}

.evo-preset-item.active {
  border-color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.05);
  box-shadow: inset 0 0 10px rgba(212, 168, 83, 0.1);
}

.evo-preset-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 0;
}

.evo-preset-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
  cursor: text;
}

.evo-name-input {
  width: 100%;
  max-width: 200px;
}

.evo-preset-count {
  font-size: 11px;
  color: var(--text-dim);
}

.evo-preset-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.evo-icon-action-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: transparent;
  color: var(--text-dim);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.evo-icon-action-btn:hover {
  border-color: var(--gold-primary);
  color: var(--gold-primary);
}

.evo-icon-action-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.evo-check-btn.active {
  background: var(--gold-primary);
  color: #000;
  border-color: var(--gold-primary);
}

/* Entry Edit */
.evo-prompt-entries-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.evo-prompt-entry-item {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 6px;
  padding: 8px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  transition: all 0.2s;
}

.evo-prompt-entry-item:hover {
  background: rgba(0, 0, 0, 0.3);
  border-color: rgba(255, 255, 255, 0.1);
}

.evo-prompt-entry-item.collapsed .evo-entry-header {
  padding-bottom: 0;
}

.evo-entry-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 8px;
}

.evo-entry-drag-handle {
  color: var(--text-dim);
  cursor: grab;
  padding: 4px;
}

.evo-entry-title-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.evo-entry-icon {
  color: var(--gold-primary);
  font-size: 12px;
}

.evo-entry-name-input {
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 500;
  width: 100%;
}

.evo-entry-name-input:focus {
  outline: none;
  border-bottom: 1px solid var(--gold-primary);
}

.evo-entry-controls {
  display: flex;
  gap: 4px;
}

.evo-entry-content-area {
  padding: 0;
  border-top: 1px dashed rgba(255, 255, 255, 0.05);
}

.evo-prompt-textarea {
  font-family: 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.5;
  background: rgba(0, 0, 0, 0.2);
  border: none;
  width: 100%;
  display: block;
  padding: 10px;
  min-height: 100px;
  resize: vertical;
}

/* Switch */
.evo-switch {
  position: relative;
  display: inline-block;
  width: 36px;
  height: 20px;
}

.evo-switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.evo-slider {
  position: absolute;
  cursor: pointer;
  inset: 0;
  background-color: rgba(255, 255, 255, 0.1);
  transition: 0.4s;
}

.evo-slider:before {
  position: absolute;
  content: "";
  height: 16px;
  width: 16px;
  left: 2px;
  bottom: 2px;
  background-color: white;
  transition: 0.4s;
}

.evo-switch input:checked + .evo-slider {
  background-color: #22c55e;
}

.evo-switch input:checked + .evo-slider:before {
  transform: translateX(16px);
}

.evo-slider.round {
  border-radius: 20px;
}

.evo-slider.round:before {
  border-radius: 50%;
}

/* Delete button */
.evo-delete-btn-small {
  background: transparent;
  border: none;
  color: #f87171;
  cursor: pointer;
  padding: 4px;
  opacity: 0.6;
  transition: all 0.2s;
}

.evo-delete-btn-small:hover {
  opacity: 1;
  background: rgba(248, 113, 113, 0.1);
  border-radius: 4px;
}

.evo-empty-tip {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--text-dim);
  gap: 15px;
  opacity: 0.5;
  min-height: 200px;
}

.evo-log-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.interaction-chronicle-summary-card {
  margin-bottom: 14px;
  padding: 16px;
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(212, 168, 83, 0.08), rgba(255, 255, 255, 0.03));
  border: 1px solid rgba(212, 168, 83, 0.18);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.03);
}

.interaction-chronicle-summary-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  margin-bottom: 12px;
  color: var(--gold-light);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.3px;
}

.interaction-chronicle-summary-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.interaction-chronicle-summary-item {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 10px;
  align-items: start;
}

.interaction-chronicle-summary-text {
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.6;
}

.interaction-chronicle-empty {
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.6;
}

.interaction-log-viewer {
  flex: 1;
  min-height: 0;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.16);
  padding: 10px;
  overflow-y: auto;
}

.interaction-log-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-bottom: 20px;
}

.interaction-log-item {
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.045), rgba(255, 255, 255, 0.02));
  overflow: hidden;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.16);
}

.interaction-log-item.extracted {
  border-color: rgba(212, 168, 83, 0.3);
  box-shadow:
    inset 0 0 0 1px rgba(212, 168, 83, 0.08),
    0 8px 24px rgba(0, 0, 0, 0.16);
}

.interaction-log-item-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  cursor: pointer;
  background: rgba(0, 0, 0, 0.22);
  transition: background 0.2s ease, transform 0.2s ease;
}

.interaction-log-item-header:hover {
  background: rgba(255, 255, 255, 0.05);
}

.interaction-log-badge {
  font-family: 'Consolas', monospace;
  font-size: 11px;
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.14);
  padding: 3px 8px;
  border-radius: 6px;
  min-width: 46px;
  text-align: center;
  flex-shrink: 0;
  border: 1px solid rgba(212, 168, 83, 0.12);
}

.interaction-log-role {
  font-size: 12px;
  color: var(--text-primary);
  white-space: nowrap;
  flex-shrink: 0;
  font-weight: 600;
}

.interaction-log-status {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.interaction-log-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 20px;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
}

.interaction-log-tag.extracted {
  background: rgba(34, 197, 94, 0.16);
  color: #4ade80;
  border: 1px solid rgba(34, 197, 94, 0.26);
}

.interaction-log-tag.pending {
  background: rgba(255, 255, 255, 0.06);
  color: var(--text-dim);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.interaction-log-preview {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  opacity: 0.96;
}

.interaction-log-details {
  padding: 14px 16px 16px;
  background: rgba(0, 0, 0, 0.26);
  border-top: 1px dashed rgba(255, 255, 255, 0.05);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.interaction-log-block {
  background: rgba(255, 255, 255, 0.045);
  border-left: 2px solid rgba(255, 255, 255, 0.15);
  border-radius: 8px;
  padding: 12px 14px;
}

.interaction-log-block.thought {
  border-left-color: rgba(96, 165, 250, 0.8);
}

.interaction-log-block.chronicle {
  border-left-color: rgba(212, 168, 83, 0.8);
}

.interaction-log-label {
  font-size: 10px;
  color: var(--text-dim);
  text-transform: uppercase;
  margin-bottom: 6px;
  letter-spacing: 0.8px;
}

.interaction-log-text {
  font-size: 12px;
  color: #f1ede2;
  line-height: 1.65;
  white-space: pre-wrap;
}

.interaction-log-chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.interaction-log-chip {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 11px;
  background: rgba(255, 255, 255, 0.05);
  color: var(--text-secondary);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.interaction-log-chronicle-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.interaction-log-chronicle-item {
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(212, 168, 83, 0.08);
  border: 1px solid rgba(212, 168, 83, 0.12);
}

.interaction-log-chronicle-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
  font-size: 11px;
  color: var(--gold-light);
}

.interaction-log-chronicle-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 20px;
  padding: 0 8px;
  border-radius: 999px;
  background: rgba(212, 168, 83, 0.16);
  border: 1px solid rgba(212, 168, 83, 0.24);
  font-size: 10px;
  font-weight: 700;
  color: var(--gold-primary);
}

.manual-merge-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.78);
  backdrop-filter: blur(5px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 360;
}

.manual-merge-modal-content {
  background: linear-gradient(180deg, rgba(17, 17, 28, 0.98), rgba(13, 13, 22, 0.98));
  border: 1px solid var(--glass-border);
  border-radius: 14px;
  width: 90%;
  max-width: 520px;
  padding: 24px;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.45);
  position: relative;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.modal-title {
  font-size: 18px;
  color: var(--gold-primary);
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.close-btn {
  background: transparent;
  border: none;
  color: var(--text-dim);
  font-size: 16px;
  cursor: pointer;
  transition: color 0.2s;
}

.close-btn:hover {
  color: #f87171;
}

.modal-subtitle {
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 24px;
  line-height: 1.6;
}

.merge-selectors {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  margin-bottom: 18px;
  background: rgba(0, 0, 0, 0.2);
  padding: 15px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.selector-group {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.selector-group label {
  font-size: 12px;
  color: var(--text-secondary);
}

.selector-span {
  color: var(--gold-primary);
  font-size: 14px;
  padding-top: 20px;
}

.select-inline {
  appearance: auto;
}

.merge-error {
  margin-bottom: 18px;
  color: #fca5a5;
  font-size: 12px;
  line-height: 1.5;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.18);
}

.modal-actions-box {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.action-btn {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04);
  color: var(--text-secondary);
  border-radius: 8px;
  padding: 8px 14px;
  font-size: 12px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.action-btn.primary {
  border-color: rgba(212, 168, 83, 0.35);
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.08);
}

.action-btn.back-btn {
  color: var(--text-secondary);
}

/* Var Input */
.evo-var-input {
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  padding: 6px;
  color: var(--text-primary);
  font-size: 13px;
  transition: all 0.2s;
}

.evo-var-input:focus {
  border-color: var(--gold-primary);
  outline: none;
}

/* Action Bar */
.evo-action-bar {
  margin-top: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
}

.evo-action-btn {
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

.evo-action-btn:hover {
  opacity: 1;
  color: var(--text-primary);
  text-shadow: 0 0 10px rgba(255, 255, 255, 0.3);
}

.evo-back-btn:hover {
  transform: translateX(-5px);
}

.evo-next-btn {
  color: var(--gold-primary);
  font-weight: 500;
}

.evo-next-btn:hover {
  color: var(--gold-light);
  text-shadow: 0 0 10px var(--gold-glow);
  transform: translateX(5px);
}

/* Fullscreen Edit */
.evo-fullscreen-edit-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.9);
  z-index: 400;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(5px);
  animation: evo-fade-in 0.2s ease;
}

.evo-fullscreen-edit-modal {
  width: 90%;
  height: 90%;
  background: #1a1b26;
  border: 1px solid var(--gold-primary);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 0 50px rgba(0, 0, 0, 0.8);
}

.evo-fullscreen-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(0, 0, 0, 0.2);
}

.evo-fullscreen-header h3 {
  color: var(--gold-primary);
  font-size: 18px;
  margin: 0;
}

.evo-fullscreen-body {
  flex: 1;
  padding: 0;
  overflow: hidden;
}

.evo-fullscreen-textarea {
  width: 100%;
  height: 100%;
  background: transparent;
  border: none;
  padding: 20px;
  color: #e0e0e0;
  font-family: 'Consolas', monospace;
  font-size: 14px;
  line-height: 1.6;
  resize: none;
  outline: none;
}

.evo-fullscreen-footer {
  padding: 15px 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(0, 0, 0, 0.2);
  display: flex;
  justify-content: flex-end;
}

/* Settings Transition */
.settings-enter-active,
.settings-leave-active {
  transition: opacity 0.3s ease;
}

.settings-enter-from,
.settings-leave-to {
  opacity: 0;
}

@keyframes evo-fade-in {
  from {
    opacity: 0;
    transform: scale(0.98);
  }

  to {
    opacity: 1;
    transform: scale(1);
  }
}

/* Responsive */
@media (max-width: 768px) {
  .evo-main-content {
    height: 90vh;
    padding: 10px;
  }

  .evo-settings-container {
    grid-template-columns: 1fr;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
  }

  .evo-control-section {
    flex: 0 0 auto;
    max-height: 40vh;
    overflow-y: auto;
  }

  .evo-variables-section {
    flex: 1;
    min-height: 400px;
    display: flex;
    flex-direction: column;
  }

  .evo-fullscreen-edit-modal {
    width: 100%;
    height: 100%;
    border-radius: 0;
    border: none;
  }

  .evo-action-bar {
    padding: 0 10px;
    flex-shrink: 0;
  }

  .evo-preset-item {
    flex-direction: column;
    align-items: stretch;
  }

  .evo-preset-actions {
    justify-content: flex-end;
    flex-wrap: wrap;
  }

  .evo-entry-header,
  .interaction-log-item-header,
  .merge-selectors {
    flex-wrap: wrap;
  }

  .evo-entry-title-wrapper,
  .interaction-log-preview {
    min-width: 100%;
  }

  .manual-merge-modal-content {
    width: calc(100% - 20px);
    padding: 18px;
  }

  .modal-actions-box {
    flex-wrap: wrap;
  }
}
</style>
