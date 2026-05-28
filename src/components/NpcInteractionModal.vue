<template>
  <Transition name="npc-interaction-fade">
    <div v-if="visible" class="galgame-overlay" @click.self="handleOverlayClick">
      <div class="galgame-bg" :style="backgroundStyle"></div>
      <div class="galgame-bg-blur"></div>

      <Transition name="fade">
        <div class="galgame-top-left-group" v-show="uiVisible && !showSettings">
          <div class="galgame-menu-topLeft" @click="handleOpenSettings">
            <div class="menu-icon-wrap">
              <i class="fas fa-dharmachakra"></i>
            </div>
            <span class="menu-text">MENU</span>
          </div>
        </div>
      </Transition>

      <Transition name="fade">
        <div class="galgame-top-right" v-show="uiVisible && !showSettings">
          <div class="galgame-menu-topRight" @click="handleClose" title="关闭互动页">
            <div class="menu-icon-wrap">
              <i class="fas fa-times"></i>
            </div>
          </div>
        </div>
      </Transition>

      <NpcInteractionSettings
        ref="interactionSettingsRef"
        :visible="showSettings"
        :character="character"
        @close="handleSettingsClose"
        @save="handleSettingsSaved"
      />

      <div class="galgame-character-layer" v-show="!showSettings">
        <img v-if="portraitUrl" :src="portraitUrl" class="galgame-character-img" :alt="characterName" />
        <div v-else class="galgame-character-placeholder"><i class="fas fa-user"></i></div>
      </div>

      <div v-if="!uiVisible && !showSettings" class="galgame-reveal-layer" @click="uiVisible = true"></div>

      <Transition name="slide-up">
        <div class="galgame-bottom-ui" v-show="uiVisible && !showSettings">
          <div class="galgame-name-display-outer">
            <div class="name-pinyin">{{ characterPinyin }}</div>
            <div class="name-main">{{ characterName }}</div>
            <div class="name-sub">CHARACTER</div>
          </div>

          <div class="galgame-dialog-wrap">
            <div class="galgame-dialog-box">
              <div class="galgame-dialog-left-panel" :class="{ 'is-mobile-hidden': isMobileArchiveHidden }">
                <div class="galgame-internal-archive" v-if="characterName">
                  <div class="archive-header">
                    <div class="archive-logo">
                      <i class="fas fa-id-badge"></i>
                    </div>
                    <div class="archive-title">
                      <span class="main-title">ARCHIVE</span>
                      <span class="sub-title">PERSONAL RECORD</span>
                    </div>
                  </div>
                  <div class="archive-content">
                    <div class="stat-item">
                      <span class="stat-icon"><i class="fas fa-crown"></i></span>
                      <span class="stat-label">{{ npcTitleLabel }}</span>
                      <span class="stat-value">{{ characterTitle }}</span>
                    </div>
                    <div class="stat-item">
                      <span class="stat-icon"><i class="fas fa-star"></i></span>
                      <span class="stat-label">{{ levelLabel }}</span>
                      <span class="stat-value">{{ levelLabel }} {{ levelText }}</span>
                    </div>
                    <div class="stat-item">
                      <span class="stat-icon"><i class="fas fa-heart"></i></span>
                      <span class="stat-label">{{ favorLabel }}</span>
                      <span class="stat-value" :style="{ color: favorColor, fontWeight: 'bold' }">{{ favorText }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="galgame-logs" :class="{ 'is-mobile-hidden': !isMobileArchiveHidden }">
                <button
                  class="galgame-log-edit-btn"
                  :disabled="!canEditCurrentPage"
                  :title="canEditCurrentPage ? '编辑当前消息' : '当前页暂无可编辑内容'"
                  @click="openEditModal"
                >
                  <i class="fas fa-pen"></i>
                </button>

                <div class="galgame-logs-scroll" ref="logsScrollRef">
                  <template v-if="currentPage">
                    <div class="galgame-page-meta">
                      <span>第 {{ currentPage.groupIndex + 1 }} 轮</span>
                      <span class="page-meta-divider">·</span>
                      <span>{{ currentPage.pageLabel }}</span>
                    </div>

                    <div class="galgame-log-entry" :class="`role-${currentDisplayEntry.role}`">
                      <div class="log-role-name">
                        <span class="role-diamond">◆</span>
                        {{ currentPageRoleName }}
                      </div>

                      <div
                        v-if="currentDisplayEntry.innerThoughts && interactionConfig.showInnerThoughts && currentDisplayEntry.role !== 'user'"
                        class="log-thought"
                      >
                        （{{ currentDisplayEntry.innerThoughts }}）
                      </div>

                      <div class="log-content" :class="{ placeholder: currentDisplayEntry.isPlaceholder }">
                        {{ currentDisplayEntry.content }}
                      </div>

                      <div
                        v-if="currentDisplayEntry.variableChanges && currentDisplayEntry.variableChanges.length"
                        class="log-vars"
                      >
                        <span v-for="change in currentDisplayEntry.variableChanges" :key="change.id || change.label" class="var-chip">
                          <i class="fas fa-sparkles"></i> {{ change.label }}
                        </span>
                      </div>
                    </div>
                  </template>

                  <div v-else class="galgame-empty">
                    <i class="fas fa-feather-alt" style="margin-bottom: 10px; font-size: 24px;"></i><br />
                    与 {{ characterName }} 的第一次互动...
                  </div>
                </div>

                <div v-if="currentPage" class="galgame-page-nav">
                  <button
                    type="button"
                    class="page-arrow-btn"
                    :disabled="!hasPrevPage"
                    title="上一页"
                    @click="goPrevPage"
                  >
                    <i class="fas fa-chevron-left"></i>
                  </button>

                  <div class="page-indicator">
                    <span class="page-indicator-main">{{ currentPageFlatIndex + 1 }} / {{ pagedEntries.length }}</span>
                    <span class="page-indicator-sub">{{ currentPage.pageLabel }}</span>
                  </div>

                  <button
                    type="button"
                    class="page-arrow-btn"
                    :disabled="!hasNextPage"
                    title="下一页"
                    @click="goNextPage"
                  >
                    <i class="fas fa-chevron-right"></i>
                  </button>
                </div>
              </div>

              <div class="galgame-dialog-side">
                <div class="hide-action" @click="toggleUi">
                  <span class="hide-text">HIDE</span>
                  <div class="hide-icon-wrap">
                    <i class="fas fa-dharmachakra"></i>
                  </div>
                </div>
                <div class="hide-diamonds">
                  <span>◆</span>
                  <span>◆</span>
                  <span>◆</span>
                </div>
              </div>
            </div>

            <div class="galgame-bottom-left-decor">
              <span>◆</span>
              <span>◆</span>
              <span>◆</span>
            </div>

            <button class="mobile-view-toggle" @click="toggleMobileArchive">
              <i class="fas" :class="isMobileArchiveHidden ? 'fa-id-badge' : 'fa-comments'"></i>
              {{ isMobileArchiveHidden ? '显示档案' : '显示互动' }}
            </button>
          </div>

          <div class="galgame-input-container">
            <Transition name="input-panel-slide">
              <div v-if="showInputPanel" class="galgame-floating-input">
                <textarea
                  v-model="draftInput"
                  class="galgame-input"
                  :disabled="sending"
                  placeholder="输入你的回应或互动方式..."
                  @keydown.enter.exact.prevent="handleSend"
                ></textarea>

                <div class="galgame-input-actions">
                  <span class="input-hint">{{ sending ? `等待 ${characterName} 回复...` : 'Enter 发送, Shift+Enter 换行' }}</span>

                  <div class="input-action-buttons">
                    <button
                      v-if="canResendCurrentEntry"
                      class="galgame-resend-btn"
                      :disabled="sending"
                      title="重新发送当前玩家消息"
                      @click="handleResendCurrentEntry"
                    >
                      <i class="fas fa-rotate-right"></i>
                    </button>

                    <button class="galgame-send-btn" @click="handleSend" :disabled="sending || !draftInput.trim()">
                      <i class="fas" :class="sending ? 'fa-spinner fa-spin' : 'fa-paper-plane'"></i>
                    </button>
                  </div>
                </div>
              </div>
            </Transition>

            <button class="galgame-input-toggle" @click="toggleInputPanel">
              <i class="fas" :class="showInputPanel ? 'fa-times' : 'fa-comment-dots'"></i>
            </button>
          </div>
        </div>
      </Transition>

      <Transition name="fade">
        <div v-if="showEditModal" class="galgame-edit-overlay" @click.self="closeEditModal">
          <div class="galgame-edit-modal">
            <div class="galgame-edit-header">
              <div>
                <h3>编辑{{ currentPage?.pageLabel || '消息' }}</h3>
                <p>{{ currentPageRoleName }}</p>
              </div>
              <button class="galgame-edit-close" @click="closeEditModal">
                <i class="fas fa-times"></i>
              </button>
            </div>

            <div class="galgame-edit-body">
              <template v-if="isEditingAssistantPage">
                <div class="galgame-edit-section">
                  <div class="galgame-edit-section-title">内心话</div>
                  <textarea
                    v-model="editInnerThoughtsDraft"
                    class="galgame-edit-textarea galgame-edit-textarea-thought"
                    placeholder="请输入 AI 的内心话..."
                  ></textarea>
                </div>

                <div class="galgame-edit-section">
                  <div class="galgame-edit-section-title">正式回复</div>
                  <textarea
                    v-model="editDraft"
                    class="galgame-edit-textarea"
                    placeholder="请输入 AI 面向玩家的正式回复..."
                  ></textarea>
                </div>

                <div class="galgame-edit-section">
                  <div class="galgame-edit-section-title">变量变化（查看）</div>
                  <div v-if="currentDisplayEntry?.variableChanges?.length" class="galgame-edit-readonly-box">
                    <div class="galgame-edit-chip-list">
                      <span
                        v-for="change in currentDisplayEntry.variableChanges"
                        :key="change.id || change.label"
                        class="galgame-edit-chip"
                      >
                        {{ change.label }}
                      </span>
                    </div>
                  </div>
                  <div v-else class="galgame-edit-empty-note">当前这条 AI 回复没有记录变量变化</div>
                </div>
              </template>

              <template v-else>
                <textarea
                  v-model="editDraft"
                  class="galgame-edit-textarea"
                  placeholder="请输入要更新的消息内容..."
                ></textarea>
              </template>
            </div>

            <div class="galgame-edit-footer">
              <button
                v-if="canDeleteCurrentPage"
                class="galgame-edit-delete-btn"
                title="删除当前消息"
                @click="deleteCurrentEntry"
              >
                <i class="fas fa-trash-alt"></i>
              </button>
              <button class="galgame-edit-btn secondary" @click="closeEditModal">取消</button>
              <button class="galgame-edit-btn primary" :disabled="!canSaveEditModal" @click="saveEditModal">保存</button>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </Transition>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import NpcInteractionSettings from './NpcInteractionSettings.vue'
import {
  getNpcInteractionLogs,
  normalizeInteractionSystemConfig
} from '../utils/interaction-system'
import { pinyin } from 'pinyin-pro'
import { DLC_UI_LABEL_PATHS, getDlcUiLabel, getDlcVariableDisplayName } from '../utils/dlc-variable-design'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  character: {
    type: Object,
    default: () => ({})
  },
  sending: {
    type: Boolean,
    default: false
  },
  initialInteractionId: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['close', 'open-settings', 'send', 'update-entry', 'resend-entry', 'delete-entry'])

const store = useAppStore()
const dlcVariableDesign = computed(() => store.config?.variableSystem?.dlcVariableDesign || null)

function getNpcFieldLabel(canonicalPath, fallback) {
  return getDlcVariableDisplayName(dlcVariableDesign.value, canonicalPath, fallback) || fallback
}

function getNpcUiLabel(canonicalPath, fallback) {
  return getDlcUiLabel(dlcVariableDesign.value, canonicalPath, fallback) || fallback
}

const levelLabel = computed(() => getNpcFieldLabel('/npcs/[NPC_ID]/等级', '等级'))
const favorLabel = computed(() => getNpcFieldLabel('/npcs/[NPC_ID]/属性/好感度', '好感'))
const npcTitleLabel = computed(() => getNpcUiLabel(DLC_UI_LABEL_PATHS.NPC_TITLE, '称号'))

const showSettings = ref(false)
const interactionSettingsRef = ref(null)
const draftInput = ref('')
const logsScrollRef = ref(null)
const showInputPanel = ref(false)
const uiVisible = ref(true)
const isMobileArchiveHidden = ref(true)
const currentPageKey = ref('')
const followLatestPage = ref(false)
const showEditModal = ref(false)
const editDraft = ref('')
const editInnerThoughtsDraft = ref('')

function toggleMobileArchive() {
  soundManager.playClick?.()
  isMobileArchiveHidden.value = !isMobileArchiveHidden.value
}

function toggleUi() {
  soundManager.playClick?.()
  uiVisible.value = !uiVisible.value
}

function toggleInputPanel() {
  soundManager.playClick?.()
  showInputPanel.value = !showInputPanel.value
}

const interactionConfig = computed(() => {
  return normalizeInteractionSystemConfig(store.config?.interactionSystem || {})
})

const characterId = computed(() => {
  return String(props.character?.id || props.character?.姓名 || props.character?.name || '').trim()
})

const displayLogs = computed(() => {
  if (!characterId.value) return []
  return getNpcInteractionLogs(interactionConfig.value, characterId.value)
})

const characterName = computed(() => {
  return props.character?.姓名 || props.character?.name || '未知人物'
})

const characterPinyin = computed(() => {
  if (!characterName.value || characterName.value === '未知人物') return 'UNKNOWN'
  try {
    return pinyin(characterName.value, { toneType: 'none' }).toUpperCase()
  } catch (error) {
    return 'CHARACTER'
  }
})

const characterTitle = computed(() => {
  return props.character?.称号 || props.character?.title || props.character?.职业 || props.character?.job || '等待与你互动'
})

const portraitUrl = computed(() => {
  return props.character?.portraitUrl || ''
})

const levelText = computed(() => {
  return props.character?.等级 || props.character?.level || 1
})

const favorText = computed(() => {
  const attrs = props.character?.属性 || props.character?.attributes || {}
  return attrs?.好感度 ?? attrs?.favorability ?? props.character?.favorability ?? 0
})

const favorColor = computed(() => {
  const value = Number(favorText.value) || 0
  if (value >= 80) return '#ec4899'
  if (value >= 40) return '#fb7185'
  if (value >= 10) return '#22c55e'
  if (value >= -10) return '#e7d7bd'
  return '#ef4444'
})

const backgroundStyle = computed(() => {
  if (portraitUrl.value) {
    return { backgroundImage: `url(${portraitUrl.value})` }
  }
  return {
    background:
      'radial-gradient(circle at top left, rgba(255,255,255,0.18), transparent 35%), linear-gradient(135deg, #a78b5f 0%, #6f4e37 42%, #2d1f1a 100%)'
  }
})

function createUserPlaceholder(groupId) {
  return {
    id: `placeholder_user_${groupId}`,
    role: 'user',
    content: '（该轮玩家消息缺失）',
    innerThoughts: '',
    variableChanges: [],
    isPlaceholder: true
  }
}

function createAssistantPlaceholder(groupId, isLatest) {
  return {
    id: `placeholder_assistant_${groupId}`,
    role: 'assistant',
    content: props.sending && isLatest ? `等待 ${characterName.value} 回复...` : '（本轮尚无回复）',
    innerThoughts: '',
    variableChanges: [],
    isPlaceholder: true
  }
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

    if (!currentGroup) {
      currentGroup = {
        id: entry.interactionId || `interaction_group_orphan_${index}`,
        userEntry: null,
        replyEntry: entry
      }
      groups.push(currentGroup)
      return
    }

    currentGroup.replyEntry = entry
  })

  return groups.map((group, groupIndex, source) => {
    const isLatest = groupIndex === source.length - 1
    const hasAssistantPage = Boolean(group.replyEntry) || (isLatest && props.sending)

    return {
      id: group.id,
      userEntry: group.userEntry,
      replyEntry: group.replyEntry,
      hasAssistantPage,
      userPageEntry: group.userEntry || createUserPlaceholder(group.id),
      assistantPageEntry: hasAssistantPage
        ? (group.replyEntry || createAssistantPlaceholder(group.id, isLatest))
        : null
    }
  })
}

const interactionGroups = computed(() => {
  return buildInteractionGroups(displayLogs.value)
})

const pagedEntries = computed(() => {
  return interactionGroups.value.flatMap((group, groupIndex) => {
    const pages = [
      {
        key: `${group.id}_user`,
        groupId: group.id,
        groupIndex,
        type: 'user',
        pageLabel: '玩家输入',
        persistedEntry: group.userEntry,
        displayEntry: group.userPageEntry
      }
    ]

    if (group.hasAssistantPage) {
      pages.push({
        key: `${group.id}_assistant`,
        groupId: group.id,
        groupIndex,
        type: 'assistant',
        pageLabel: 'AI回复',
        persistedEntry: group.replyEntry,
        displayEntry: group.assistantPageEntry
      })
    }

    return pages
  })
})

function getDefaultPageKey() {
  if (!interactionGroups.value.length) return ''
  const lastGroup = interactionGroups.value[interactionGroups.value.length - 1]
  return lastGroup.hasAssistantPage ? `${lastGroup.id}_assistant` : `${lastGroup.id}_user`
}

function resolvePreferredPageKey() {
  const preferredInteractionId = String(props.initialInteractionId || '').trim()
  if (preferredInteractionId) {
    const matchedAssistantPage = pagedEntries.value.find((page) => (
      page.type === 'assistant' && (
        page.groupId === preferredInteractionId ||
        page.persistedEntry?.interactionId === preferredInteractionId ||
        page.persistedEntry?.id === preferredInteractionId
      )
    ))
    if (matchedAssistantPage?.key) return matchedAssistantPage.key

    const matchedAnyPage = pagedEntries.value.find((page) => (
      page.groupId === preferredInteractionId ||
      page.persistedEntry?.interactionId === preferredInteractionId ||
      page.persistedEntry?.id === preferredInteractionId
    ))
    if (matchedAnyPage?.key) return matchedAnyPage.key
  }

  return getDefaultPageKey()
}

const currentPageFlatIndex = computed(() => {
  return pagedEntries.value.findIndex(page => page.key === currentPageKey.value)
})

const currentPage = computed(() => {
  const index = currentPageFlatIndex.value
  if (index < 0) return null
  return pagedEntries.value[index] || null
})

const currentDisplayEntry = computed(() => {
  return currentPage.value?.displayEntry || null
})

const currentPageRoleName = computed(() => {
  const entry = currentDisplayEntry.value
  if (!entry) return ''
  if (entry.role === 'user') return '我'
  if (entry.role === 'system') return '系统'
  return characterName.value
})

const isEditingAssistantPage = computed(() => {
  const entry = currentPage.value?.persistedEntry
  return entry?.role === 'assistant' || entry?.role === 'system'
})

const canSaveEditModal = computed(() => {
  if (isEditingAssistantPage.value) {
    return Boolean(editDraft.value.trim() || editInnerThoughtsDraft.value.trim())
  }
  return Boolean(editDraft.value.trim())
})

const canDeleteCurrentPage = computed(() => {
  return Boolean(currentPage.value?.persistedEntry?.id && !props.sending)
})

const hasPrevPage = computed(() => currentPageFlatIndex.value > 0)
const hasNextPage = computed(() => {
  return currentPageFlatIndex.value >= 0 && currentPageFlatIndex.value < pagedEntries.value.length - 1
})

const canEditCurrentPage = computed(() => {
  return Boolean(currentPage.value?.persistedEntry?.id && !currentPage.value?.displayEntry?.isPlaceholder)
})

const canResendCurrentEntry = computed(() => {
  return Boolean(
    currentPage.value?.type === 'user' &&
    currentPage.value?.persistedEntry?.id &&
    !props.sending
  )
})

function resetLogsScroll() {
  if (!logsScrollRef.value) return
  logsScrollRef.value.scrollTop = 0
}

async function ensureCurrentPage() {
  await nextTick()
  const pageExists = pagedEntries.value.some(page => page.key === currentPageKey.value)
  if (followLatestPage.value || !currentPageKey.value || !pageExists) {
    currentPageKey.value = resolvePreferredPageKey()
  }
  await nextTick()
  resetLogsScroll()
}

watch(
  () => displayLogs.value,
  async () => {
    if (!props.visible) return
    await ensureCurrentPage()
  },
  { deep: true }
)

watch(
  () => currentPageKey.value,
  async () => {
    await nextTick()
    resetLogsScroll()
  }
)

watch(
  () => props.sending,
  (sending) => {
    if (!sending) {
      followLatestPage.value = false
    }
  }
)

watch(
  () => props.visible,
  async (visible) => {
    if (!visible) {
      showSettings.value = false
      draftInput.value = ''
      uiVisible.value = true
      showInputPanel.value = false
      showEditModal.value = false
      editDraft.value = ''
      editInnerThoughtsDraft.value = ''
      currentPageKey.value = ''
      followLatestPage.value = false
      return
    }

    isMobileArchiveHidden.value = true
    showEditModal.value = false
    editDraft.value = ''
    editInnerThoughtsDraft.value = ''
    currentPageKey.value = resolvePreferredPageKey()
    await nextTick()
    resetLogsScroll()
  },
  { immediate: true }
)

function handleOverlayClick() {
  if (uiVisible.value) {
    handleClose()
  }
}

function getAgentState() {
  const settingsState = interactionSettingsRef.value?.getAgentState?.() || null
  const defaultGroups = [
    {
      label: '互动记录',
      items: pagedEntries.value.slice(0, 4).map((page) => ({
        name: page.pageLabel || '互动记录',
        description: String(page.displayEntry?.content || '当前暂无内容').slice(0, 48)
      }))
    }
  ].filter((group) => Array.isArray(group.items) && group.items.length > 0)

  if (showSettings.value && settingsState) {
    return {
      activePanelId: settingsState.activePanelId || 'game.npc_interaction.prompts',
      activePanelLabel: settingsState.activePanelLabel || 'NPC互动-提示词',
      currentCharacterName: characterName.value,
      showSettings: true,
      groups: Array.isArray(settingsState.groups) && settingsState.groups.length > 0
        ? settingsState.groups
        : defaultGroups
    }
  }

  return {
    activePanelId: 'game.npc_interaction.dialog',
    activePanelLabel: '人物互动',
    currentCharacterName: characterName.value,
    showSettings: false,
    groups: defaultGroups.length > 0
      ? defaultGroups
      : [{
          label: '互动记录',
          items: [{ name: '当前暂无互动记录', description: '可发送新的互动内容' }]
        }]
  }
}

async function openSettingsForAgent(payload = {}) {
  showSettings.value = true
  await nextTick()
  const settings = interactionSettingsRef.value
  if (!settings?.getAgentState) {
    throw new Error('人物互动设置页尚未准备完成。')
  }

  if (payload?.openChronicleRange === true && settings?.openChronicleRangeModalForAgent) {
    return settings.openChronicleRangeModalForAgent()
  }

  if (payload?.tab && settings?.switchTabForAgent) {
    return settings.switchTabForAgent(payload.tab)
  }

  return '已打开人物互动设置。'
}

async function switchSettingsTabForAgent(tab = 'prompts') {
  return openSettingsForAgent({ tab })
}

async function openChronicleRangeModalForAgent() {
  return openSettingsForAgent({ openChronicleRange: true })
}

function handleClose() {
  soundManager.playClose?.()
  emit('close')
}

function handleOpenSettings() {
  soundManager.playClick?.()
  showSettings.value = true
}

function handleSettingsClose() {
  soundManager.playClose?.()
  showSettings.value = false
}

function handleSettingsSaved() {
  soundManager.playSuccess?.()
  showSettings.value = false
}

function goPrevPage() {
  if (!hasPrevPage.value) return
  soundManager.playClick?.()
  followLatestPage.value = false
  currentPageKey.value = pagedEntries.value[currentPageFlatIndex.value - 1]?.key || currentPageKey.value
}

function goNextPage() {
  if (!hasNextPage.value) return
  soundManager.playClick?.()
  followLatestPage.value = false
  currentPageKey.value = pagedEntries.value[currentPageFlatIndex.value + 1]?.key || currentPageKey.value
}

function openEditModal() {
  if (!canEditCurrentPage.value || !currentDisplayEntry.value) return
  soundManager.playClick?.()
  editDraft.value = currentDisplayEntry.value.content || ''
  editInnerThoughtsDraft.value = isEditingAssistantPage.value
    ? (currentDisplayEntry.value.innerThoughts || '')
    : ''
  showEditModal.value = true
}

function closeEditModal() {
  soundManager.playClick?.()
  showEditModal.value = false
  editDraft.value = ''
  editInnerThoughtsDraft.value = ''
}

function saveEditModal() {
  const entryId = currentPage.value?.persistedEntry?.id
  const content = editDraft.value.trim()
  const innerThoughts = editInnerThoughtsDraft.value.trim()
  if (!entryId) return
  if (isEditingAssistantPage.value) {
    if (!content && !innerThoughts) return
  } else if (!content) {
    return
  }

  soundManager.playConfirm?.()
  emit('update-entry', {
    npcId: characterId.value,
    entryId,
    content,
    innerThoughts: isEditingAssistantPage.value ? innerThoughts : undefined
  })
  showEditModal.value = false
  editDraft.value = ''
  editInnerThoughtsDraft.value = ''
}

function deleteCurrentEntry() {
  const entryId = currentPage.value?.persistedEntry?.id
  const entryRole = currentPage.value?.persistedEntry?.role
  if (!entryId) return

  const fallbackPageKey = currentPageFlatIndex.value > 0
    ? pagedEntries.value[currentPageFlatIndex.value - 1]?.key || ''
    : ''

  soundManager.playClick?.()
  followLatestPage.value = false
  currentPageKey.value = fallbackPageKey
  emit('delete-entry', {
    npcId: characterId.value,
    entryId,
    role: entryRole
  })
  showEditModal.value = false
  editDraft.value = ''
  editInnerThoughtsDraft.value = ''
}

function handleSend() {
  const content = draftInput.value.trim()
  if (!content || props.sending) return

  soundManager.playClick?.()
  followLatestPage.value = true
  emit('send', {
    npcId: characterId.value,
    content
  })
  draftInput.value = ''
}

function handleResendCurrentEntry() {
  const entryId = currentPage.value?.persistedEntry?.id
  if (!entryId || !canResendCurrentEntry.value) return

  soundManager.playConfirm?.()
  followLatestPage.value = true
  emit('resend-entry', {
    npcId: characterId.value,
    entryId
  })
}

defineExpose({
  getAgentState,
  openSettingsForAgent,
  switchSettingsTabForAgent,
  openChronicleRangeModalForAgent
})
</script>

<style scoped>
.galgame-reveal-layer {
  position: absolute;
  inset: 0;
  z-index: 100;
  cursor: pointer;
}

.galgame-overlay {
  position: fixed;
  inset: 0;
  z-index: 5000;
  display: flex;
  flex-direction: column;
  background: #000;
  overflow: hidden;
}

.galgame-bg {
  position: absolute;
  inset: -2%;
  width: 104%;
  height: 104%;
  background-size: cover;
  background-position: center;
  filter: blur(5px) brightness(0.7);
  z-index: 1;
}

.galgame-bg-blur {
  position: absolute;
  inset: 0;
  background: linear-gradient(to bottom, rgba(0, 0, 0, 0.05) 0%, rgba(0, 0, 0, 0.4) 100%);
  z-index: 2;
  pointer-events: none;
}

.galgame-top-left-group {
  position: absolute;
  left: 0;
  top: 30px;
  z-index: 10;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.galgame-menu-topLeft {
  background: #ffffff;
  border-radius: 0 30px 30px 0;
  display: flex;
  align-items: center;
  padding: 8px 25px 8px 15px;
  gap: 12px;
  color: #5a8bd8;
  cursor: pointer;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  width: fit-content;
}

.galgame-menu-topLeft:hover {
  background: #f0f8ff;
  transform: translateX(5px);
}

.galgame-menu-topLeft .menu-icon-wrap {
  font-size: 28px;
}

.galgame-menu-topLeft .menu-text {
  font-size: 18px;
  font-family: Arial, sans-serif;
  font-weight: bold;
  letter-spacing: 1px;
}

.galgame-top-right {
  position: absolute;
  top: 30px;
  right: 0;
  display: flex;
  gap: 15px;
  z-index: 10;
}

.galgame-menu-topRight {
  background: #ffffff;
  border-radius: 30px 0 0 30px;
  display: flex;
  align-items: center;
  padding: 8px 15px 8px 15px;
  color: #5a8bd8;
  cursor: pointer;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  width: fit-content;
}

.galgame-menu-topRight:hover {
  background: #f0f8ff;
  transform: translateX(-5px);
}

.galgame-menu-topRight .menu-icon-wrap {
  font-size: 24px;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.galgame-character-layer {
  position: absolute;
  left: 20%;
  transform: translateX(-50%);
  bottom: 15vh;
  height: 85vh;
  width: 50vw;
  z-index: 3;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  pointer-events: none;
}

.galgame-character-img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  object-position: bottom center;
  filter: drop-shadow(0 0 25px rgba(0, 0, 0, 0.3));
  animation: characterFadeIn 0.8s ease-out both;
  -webkit-mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 1) 80%, rgba(0, 0, 0, 0) 100%);
  mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 1) 80%, rgba(0, 0, 0, 0) 100%);
}

@keyframes characterFadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.galgame-character-placeholder {
  font-size: 200px;
  color: rgba(255, 255, 255, 0.1);
  margin-bottom: 20vh;
}

.galgame-bottom-ui {
  position: absolute;
  bottom: 30px;
  left: 2%;
  right: 2%;
  z-index: 5;
  display: flex;
  flex-direction: column;
}

.galgame-dialog-wrap {
  position: relative;
  width: 100%;
}

.galgame-dialog-box {
  background: rgba(252, 253, 255, 0.72);
  border-radius: 25px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
  height: 220px;
  display: flex;
  position: relative;
  overflow: hidden;
  backdrop-filter: blur(10px);
}

.galgame-dialog-left-panel {
  width: 280px;
  padding: 20px 25px;
  border-right: 1px dashed rgba(90, 139, 216, 0.22);
  display: flex;
  flex-direction: column;
  justify-content: center;
  background: linear-gradient(to right, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.04) 100%);
  transition: all 0.3s ease;
  flex-shrink: 0;
}

.mobile-view-toggle {
  display: none;
  position: absolute;
  left: 16px;
  bottom: 16px;
  z-index: 16;
  min-height: 38px;
  background: rgba(255, 255, 255, 0.74);
  border: 1.5px solid rgba(90, 139, 216, 0.55);
  color: #5a8bd8;
  border-radius: 999px;
  padding: 8px 14px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.1);
  align-items: center;
  gap: 8px;
  backdrop-filter: blur(8px);
  transition: all 0.25s ease;
}

.mobile-view-toggle:active {
  transform: scale(0.97);
}

.mobile-view-toggle i {
  font-size: 13px;
}

.galgame-name-display-outer {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  color: rgba(255, 255, 255, 0.9);
  font-family: "Microsoft YaHei", sans-serif;
  margin-bottom: -15px;
  margin-left: 40px;
  z-index: 10;
  position: relative;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
}

.galgame-name-display-outer .name-pinyin {
  font-size: 14px;
  letter-spacing: 4px;
  color: #5a8bd8;
  margin-left: 5px;
}

.galgame-name-display-outer .name-main {
  font-size: 42px;
  font-weight: 900;
  letter-spacing: 6px;
  margin: -5px 0;
  color: #333;
  text-shadow: 0 2px 15px rgba(255, 255, 255, 0.8), 2px 2px 0 rgba(255, 255, 255, 1);
}

.galgame-name-display-outer .name-sub {
  align-self: flex-start;
  font-size: 12px;
  letter-spacing: 3px;
  color: #888;
  margin-left: 5px;
  margin-top: 2px;
}

.galgame-internal-archive {
  display: flex;
  flex-direction: column;
  gap: 12px;
  font-size: 14px;
  color: #555;
  padding-left: 5px;
  padding-top: 5px;
  padding-bottom: 5px;
}

.archive-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 8px;
  border-bottom: 1px dashed rgba(90, 139, 216, 0.3);
}

.archive-logo {
  font-size: 20px;
  color: #5a8bd8;
  background: rgba(90, 139, 216, 0.1);
  width: 32px;
  height: 32px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.archive-title {
  display: flex;
  flex-direction: column;
}

.archive-title .main-title {
  font-size: 14px;
  font-family: Arial, sans-serif;
  font-weight: 900;
  letter-spacing: 2px;
  color: #333;
}

.archive-title .sub-title {
  font-size: 9px;
  color: #888;
  letter-spacing: 1px;
}

.archive-content {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.stat-icon {
  color: #8ab4f8;
  font-size: 14px;
  width: 16px;
  text-align: center;
}

.stat-label {
  font-weight: bold;
  color: #5a8bd8;
  width: 40px;
  font-size: 13px;
}

.stat-value {
  color: #333;
  font-weight: 500;
}

.galgame-logs {
  position: relative;
  flex: 1;
  padding: 24px 128px 70px 30px;
  display: flex;
  flex-direction: column;
}

.galgame-log-edit-btn {
  position: absolute;
  top: 16px;
  right: 82px;
  z-index: 14;
  width: 34px;
  height: 34px;
  border-radius: 12px;
  border: 1px solid rgba(90, 139, 216, 0.34);
  background: rgba(255, 255, 255, 0.78);
  color: #5a8bd8;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  backdrop-filter: blur(10px);
  box-shadow: 0 6px 16px rgba(90, 139, 216, 0.16);
  transition: all 0.25s ease;
}

.galgame-log-edit-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  background: #f0f8ff;
  color: #3b6bba;
  border-color: rgba(90, 139, 216, 0.55);
}

.galgame-log-edit-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.galgame-logs-scroll {
  flex: 1;
  overflow-y: auto;
  scroll-behavior: smooth;
  padding-right: 18px;
}

.galgame-logs-scroll::-webkit-scrollbar {
  width: 6px;
}

.galgame-logs-scroll::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.02);
}

.galgame-logs-scroll::-webkit-scrollbar-thumb {
  background: rgba(90, 139, 216, 0.3);
  border-radius: 3px;
}

.galgame-logs-scroll::-webkit-scrollbar-thumb:hover {
  background: rgba(90, 139, 216, 0.6);
}

.galgame-page-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  color: #6a89b8;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.page-meta-divider {
  opacity: 0.65;
}

.galgame-log-entry {
  font-size: 24px;
  line-height: 1.6;
  color: #333;
  animation: fadeIn 0.4s ease;
}

.log-role-name {
  font-size: 20px;
  font-weight: bold;
  color: #333;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
}

.role-diamond {
  color: #5a8bd8;
  margin-right: 8px;
  font-size: 18px;
}

.role-user .log-role-name {
  color: #e27d4a;
}

.role-user .role-diamond {
  color: #e27d4a;
}

.log-thought {
  color: #888;
  font-style: italic;
  font-size: 20px;
  margin-bottom: 8px;
}

.log-content {
  word-break: break-word;
  white-space: pre-wrap;
  font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
  letter-spacing: 1px;
}

.log-content.placeholder {
  color: #8e97ab;
  font-style: italic;
}

.log-vars {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 15px;
}

.var-chip {
  font-size: 13px;
  background: #f0f7ff;
  border: 1px solid #cce0ff;
  padding: 4px 12px;
  border-radius: 15px;
  color: #5a8bd8;
}

.galgame-page-nav {
  position: absolute;
  right: 50px;
  bottom: 16px;
  z-index: 14;
  display: flex;
  align-items: center;
  gap: 10px;
}

.page-arrow-btn {
  width: 34px;
  height: 34px;
  border: none;
  background: transparent;
  color: #5a8bd8;
  font-size: 24px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  text-shadow: 0 2px 6px rgba(90, 139, 216, 0.16);
  transition: all 0.25s ease;
}

.page-arrow-btn:hover:not(:disabled) {
  color: #3b6bba;
  transform: scale(1.06);
}

.page-arrow-btn:disabled {
  opacity: 0.28;
  cursor: not-allowed;
}

.page-indicator {
  min-width: 82px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  color: #5a8bd8;
}

.page-indicator-main {
  font-size: 13px;
  font-weight: 800;
}

.page-indicator-sub {
  font-size: 11px;
  color: #7a90b8;
}

.galgame-empty {
  color: #aaa;
  text-align: center;
  margin-top: auto;
  margin-bottom: auto;
  font-style: italic;
  font-size: 18px;
}

.galgame-dialog-side {
  position: absolute;
  right: 30px;
  top: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  gap: 15px;
  z-index: 10;
  pointer-events: none;
}

.hide-action {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  color: #5a8bd8;
  pointer-events: auto;
}

.hide-text {
  font-size: 18px;
  font-family: Arial, sans-serif;
  font-weight: bold;
  letter-spacing: 1.5px;
}

.hide-icon-wrap {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: #ffffff;
  border: 2px solid #5a8bd8;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
}

.hide-action:hover .hide-icon-wrap {
  background: #f0f8ff;
  transform: scale(1.05);
}

.hide-diamonds {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: #5a8bd8;
  font-size: 14px;
  margin-right: 16px;
}

.galgame-bottom-left-decor {
  position: absolute;
  left: 20px;
  bottom: -28px;
  display: flex;
  gap: 12px;
  color: #5a8bd8;
  font-size: 20px;
  z-index: 6;
}

.galgame-input-container {
  position: absolute;
  right: 20px;
  bottom: 250px;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 15px;
}

.galgame-input-toggle {
  background: #ffffff;
  color: #5a8bd8;
  border: none;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  font-size: 24px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);
  transition: all 0.3s ease;
}

.galgame-input-toggle:hover {
  transform: scale(1.1);
  color: #3b6bba;
}

.galgame-floating-input {
  width: 450px;
  background: rgba(252, 253, 255, 0.98);
  border-radius: 16px;
  padding: 18px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.9);
  display: flex;
  flex-direction: column;
  gap: 12px;
  transform-origin: bottom right;
}

.input-panel-slide-enter-active,
.input-panel-slide-leave-active {
  transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.input-panel-slide-enter-from,
.input-panel-slide-leave-to {
  opacity: 0;
  transform: scale(0.8) translateY(20px);
}

.galgame-input {
  min-height: 120px;
  background: #f4f7f9;
  border: 1px solid #dce4ec;
  border-radius: 12px;
  color: #333;
  padding: 15px;
  font-size: 16px;
  resize: none;
  outline: none;
  transition: all 0.3s;
  line-height: 1.6;
}

.galgame-input:focus {
  border-color: #5a8bd8;
  background: #fff;
  box-shadow: 0 0 0 3px rgba(90, 139, 216, 0.1);
}

.galgame-input::placeholder {
  color: #9ab;
}

.galgame-input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.galgame-input-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.input-hint {
  font-size: 13px;
  color: #888;
}

.input-action-buttons {
  display: flex;
  align-items: center;
  gap: 10px;
}

.galgame-resend-btn {
  background: rgba(90, 139, 216, 0.12);
  color: #5a8bd8;
  border: 1px solid rgba(90, 139, 216, 0.28);
  width: 38px;
  height: 38px;
  border-radius: 14px;
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s ease;
  box-shadow: 0 4px 10px rgba(90, 139, 216, 0.14);
}

.galgame-resend-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  background: rgba(90, 139, 216, 0.18);
  color: #3b6bba;
}

.galgame-resend-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  box-shadow: none;
}

.galgame-send-btn {
  background: #5a8bd8;
  color: #fff;
  border: none;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  font-size: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  box-shadow: 0 4px 12px rgba(90, 139, 216, 0.3);
}

.galgame-send-btn:hover:not(:disabled) {
  transform: translateY(-2px) scale(1.05);
  box-shadow: 0 6px 18px rgba(90, 139, 216, 0.4);
}

.galgame-send-btn:disabled {
  background: #ccc;
  cursor: not-allowed;
  box-shadow: none;
}

.galgame-edit-overlay {
  position: fixed;
  inset: 0;
  z-index: 5200;
  background: rgba(12, 18, 32, 0.42);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.galgame-edit-modal {
  width: min(720px, 100%);
  border-radius: 22px;
  background: rgba(248, 250, 255, 0.96);
  border: 1px solid rgba(90, 139, 216, 0.2);
  box-shadow: 0 20px 60px rgba(24, 36, 64, 0.22);
  overflow: hidden;
}

.galgame-edit-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 22px 14px;
  border-bottom: 1px solid rgba(90, 139, 216, 0.12);
}

.galgame-edit-header h3 {
  margin: 0 0 4px;
  color: #325a9d;
  font-size: 22px;
}

.galgame-edit-header p {
  margin: 0;
  color: #7b8eaf;
  font-size: 13px;
}

.galgame-edit-close {
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 12px;
  background: rgba(90, 139, 216, 0.08);
  color: #5a8bd8;
  cursor: pointer;
  transition: all 0.25s ease;
}

.galgame-edit-close:hover {
  background: rgba(90, 139, 216, 0.14);
  color: #3b6bba;
}

.galgame-edit-body {
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.galgame-edit-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.galgame-edit-section-title {
  color: #5a8bd8;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.4px;
}

.galgame-edit-textarea {
  width: 100%;
  min-height: 220px;
  resize: vertical;
  border: 1px solid rgba(90, 139, 216, 0.18);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.88);
  color: #334155;
  padding: 16px 18px;
  font-size: 16px;
  line-height: 1.7;
  outline: none;
}

.galgame-edit-textarea-thought {
  min-height: 120px;
}

.galgame-edit-textarea:focus {
  border-color: rgba(90, 139, 216, 0.48);
  box-shadow: 0 0 0 4px rgba(90, 139, 216, 0.08);
}

.galgame-edit-readonly-box {
  border: 1px solid rgba(90, 139, 216, 0.14);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.72);
  padding: 14px 16px;
}

.galgame-edit-chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.galgame-edit-chip {
  display: inline-flex;
  align-items: center;
  min-height: 30px;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(90, 139, 216, 0.1);
  border: 1px solid rgba(90, 139, 216, 0.18);
  color: #4d73b6;
  font-size: 13px;
  line-height: 1.4;
}

.galgame-edit-empty-note {
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(90, 139, 216, 0.06);
  color: #7b8eaf;
  font-size: 13px;
  line-height: 1.6;
}

.galgame-edit-delete-btn {
  width: 42px;
  height: 42px;
  border: 1px solid rgba(239, 68, 68, 0.22);
  border-radius: 14px;
  background: rgba(239, 68, 68, 0.08);
  color: #ef4444;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s ease;
}

.galgame-edit-delete-btn:hover {
  background: rgba(239, 68, 68, 0.14);
  color: #dc2626;
  transform: translateY(-1px);
}

.galgame-edit-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 0 22px 22px;
}

.galgame-edit-btn {
  min-width: 96px;
  height: 42px;
  border-radius: 14px;
  border: none;
  cursor: pointer;
  font-size: 14px;
  font-weight: 700;
  transition: all 0.25s ease;
}

.galgame-edit-btn.secondary {
  background: rgba(90, 139, 216, 0.08);
  color: #5a8bd8;
}

.galgame-edit-btn.primary {
  background: linear-gradient(135deg, #5a8bd8 0%, #78a7ef 100%);
  color: #fff;
  box-shadow: 0 10px 20px rgba(90, 139, 216, 0.22);
}

.galgame-edit-btn:hover:not(:disabled) {
  transform: translateY(-1px);
}

.galgame-edit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.npc-interaction-fade-enter-active,
.npc-interaction-fade-leave-active {
  transition: opacity 0.4s ease;
}

.npc-interaction-fade-enter-from,
.npc-interaction-fade-leave-to {
  opacity: 0;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
  transform: translateY(30px);
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 768px) {
  .galgame-bottom-ui {
    left: 3%;
    right: 3%;
    bottom: 16px;
  }

  .galgame-dialog-box {
    height: 320px;
    min-height: 320px;
    max-height: 320px;
  }

  .mobile-view-toggle {
    display: inline-flex;
  }

  .galgame-bottom-left-decor {
    display: none;
  }

  .galgame-dialog-left-panel,
  .galgame-logs {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    transition: transform 0.28s ease, opacity 0.28s ease;
  }

  .galgame-dialog-left-panel {
    z-index: 11;
    background: rgba(252, 253, 255, 0.82);
    border-right: none;
    align-items: flex-start;
    justify-content: flex-start;
    padding: 18px 18px 70px 18px;
  }

  .galgame-dialog-left-panel.is-mobile-hidden {
    transform: translateX(-100%);
    opacity: 0;
    pointer-events: none;
  }

  .galgame-logs {
    z-index: 10;
    padding: 54px 88px 76px 18px;
    background: transparent;
  }

  .galgame-logs.is-mobile-hidden {
    transform: translateX(100%);
    opacity: 0;
    pointer-events: none;
  }

  .galgame-log-edit-btn {
    top: 12px;
    right: 64px;
    width: 32px;
    height: 32px;
    border-radius: 10px;
  }

  .galgame-page-nav {
    right: 30px;
    bottom: 12px;
    gap: 8px;
  }

  .page-arrow-btn {
    width: 30px;
    height: 30px;
    font-size: 20px;
  }

  .page-indicator {
    min-width: 70px;
  }

  .page-indicator-main {
    font-size: 12px;
  }

  .page-indicator-sub {
    font-size: 10px;
  }

  .galgame-name-display-outer {
    margin-left: 18px;
    margin-bottom: -10px;
  }

  .galgame-name-display-outer .name-main {
    font-size: 32px;
    letter-spacing: 4px;
  }

  .galgame-name-display-outer .name-pinyin {
    font-size: 12px;
    letter-spacing: 3px;
  }

  .galgame-character-layer {
    left: 50%;
    width: 92vw;
  }

  .galgame-dialog-side {
    right: 15px;
    gap: 8px;
    z-index: 12;
  }

  .hide-text {
    display: none;
  }

  .galgame-input-container {
    right: 10px;
    bottom: 280px;
  }

  .galgame-floating-input {
    width: 90vw;
    max-width: 350px;
  }

  .galgame-input-actions {
    align-items: flex-end;
  }

  .input-hint {
    max-width: 170px;
    line-height: 1.5;
  }

  .galgame-edit-modal {
    border-radius: 18px;
  }

  .galgame-edit-header {
    padding: 18px 18px 12px;
  }

  .galgame-edit-body {
    padding: 16px 18px;
  }

  .galgame-edit-footer {
    padding: 0 18px 18px;
  }

  .galgame-edit-textarea {
    min-height: 180px;
    font-size: 15px;
  }
}
</style>