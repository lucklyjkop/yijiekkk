<template>
  <div class="save-selection-screen">
    <!-- 背景层 (复用 StartScreen 风格) -->
    <div class="background-layer">
      <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
      <div class="bg-gradient"></div>
      <div class="bg-overlay"></div>
    </div>

    <div class="main-content">
      <!-- 标题 -->
      <div class="header-section">
        <div class="title-with-actions">
          <h2 class="page-title">选择存档</h2>
          <button
            class="action-btn sync-btn-top"
            @click="() => handleSyncCloud(false)"
            @mouseenter="soundManager.playHover()"
            title="将云端存档同步至本地"
          >
            <i class="fas fa-cloud-download-alt" :class="{ 'fa-spin': isSyncing }"></i>
            <span>同步云存档</span>
          </button>
        </div>
        <div class="title-decoration"></div>
      </div>

      <!-- 存档列表容器 -->
      <div class="save-list-container" v-if="saves.length > 0">
        <div
          v-for="save in saves"
          :key="save.id"
          class="save-card"
          :class="{ 'selected': selectedSaveId === save.id }"
          @click="selectSave(save.id)"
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

          <!-- 背景水印图标 -->
          <div class="save-bg-icon">
            <i class="fas fa-book-bookmark"></i>
          </div>
          
          <div class="card-content">
            <div class="save-info">
              <h3 class="save-name">{{ save.name }}</h3>
              <span class="save-time">{{ formatDate(save.timestamp) }}</span>
            </div>
            <div class="save-preview">
              {{ formatPreview(save.preview) }}
            </div>
          </div>
          
          <!-- 删除按钮 (移出 card-content 以便绝对定位) -->
          <button
            class="delete-btn"
            @click.stop="handleDelete(save.id)"
            @mouseenter="soundManager.playHover()"
            title="删除存档"
          >
            <i class="fas fa-trash-alt"></i>
          </button>

          <!-- 云存档图标 -->
          <button
            class="cloud-save-btn"
            :class="{ 'is-cloud': store.cloudSaveId === save.id }"
            @click.stop="handleCloudSaveClick(save.id)"
            @mousedown="startPressCloud(save.id)"
            @mouseup="endPressCloud"
            @mouseleave="endPressCloud"
            @touchstart="startPressCloud(save.id)"
            @touchend="endPressCloud"
            @touchcancel="endPressCloud"
            @contextmenu.prevent
            title="设为云存档 / 同步至云端"
          >
            <i class="fas fa-cloud"></i>
          </button>
        </div>
      </div>
      
      <!-- 空存档提示 -->
      <div class="empty-state" v-else>
        <div class="empty-icon">
          <i class="fas fa-scroll"></i>
        </div>
        <p class="empty-text">暂无存档记录</p>
        <p class="empty-sub">开始一场新的冒险吧！</p>
      </div>

      <!-- 底部操作栏 -->
      <div class="action-bar">
        <button class="action-btn back-btn" @click="handleBack" @mouseenter="soundManager.playHover()">
          <i class="fas fa-arrow-left"></i>
          <span>返回</span>
        </button>

        <div class="center-actions">
          <button
            class="action-btn import-btn"
            @click="triggerImport"
            @mouseenter="soundManager.playHover()"
          >
            <i class="fas fa-file-import"></i>
            <span>导入存档</span>
          </button>

          <button
            class="action-btn export-btn"
            :class="{ 'disabled': !selectedSaveId }"
            @click="handleExport"
            @mouseenter="!selectedSaveId ? null : soundManager.playHover()"
          >
            <i class="fas fa-file-export"></i>
            <span>导出存档</span>
          </button>
        </div>

        <button 
          class="action-btn next-btn" 
          :class="{ 'disabled': !selectedSaveId }"
          @click="handleLoad"
          @mouseenter="!selectedSaveId ? null : soundManager.playHover()"
        >
          <span>读取存档</span>
          <i class="fas fa-book-open"></i>
          <div class="btn-glow"></div>
        </button>
      </div>

      <input
        ref="importInputRef"
        type="file"
        accept=".json,application/json"
        class="hidden-file-input"
        @change="handleImportFile"
      />
    </div>

    <SaveExportOptionsModal
      :visible="exportModalVisible"
      :save-name="exportModalSaveName"
      @close="exportModalVisible = false"
      @confirm="onExportOptionsConfirmed"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import { useDialog } from '../composables/useDialog'
import SaveExportOptionsModal from './SaveExportOptionsModal.vue'
import startBg from '../assets/start_bg.jpg'

const emit = defineEmits(['back', 'load'])
const store = useAppStore()
const dialog = useDialog()

const saves = ref([])
const selectedSaveId = ref(null)
const importInputRef = ref(null)
const isSyncing = ref(false)

// 导出选项弹窗状态
const exportModalVisible = ref(false)
const exportModalSaveName = ref('')
const pendingExportSaveId = ref(null)

function refreshSaves() {
  saves.value = [...store.saves].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
}

onMounted(async () => {
  await store.loadGlobalData()
  refreshSaves()
  
  if (store.token) {
    handleSyncCloud(true) // 自动静默同步一次
  }
})

function selectSave(id) {
  if (selectedSaveId.value !== id) {
    selectedSaveId.value = id
    soundManager.playClick()
  }
}

function formatDate(timestamp) {
  return new Date(timestamp).toLocaleString()
}

function formatPreview(text) {
  if (!text) return '无预览信息'
  // 过滤掉旧版存档的默认文本
  if (text.includes('第 0 轮') || text.includes('0 人存活') || text.includes('无预览信息')) {
    return '异世界冒险'
  }
  return text
}

function sanitizeFileName(name) {
  const safe = String(name || 'save')
    .replace(/[\\/:*?"<>|]/g, '_')
    .trim()
  return safe || 'save'
}

async function handleDelete(id) {
  const confirmed = await dialog.confirm('确定要删除这个存档吗？此操作无法撤销。')
  if (confirmed) {
    soundManager.playClick()
    await store.deleteSave(id)
    refreshSaves()
    if (selectedSaveId.value === id) {
      selectedSaveId.value = null
    }
  }
}

function triggerImport() {
  soundManager.playClick()
  importInputRef.value?.click()
}

function describeBundleSummary(bundle) {
  if (!bundle || typeof bundle !== 'object') return ''
  const lines = []
  const flags = bundle.exportedFlags || {}

  if (flags.presets || Array.isArray(bundle.presets)) {
    const n = Array.isArray(bundle.presets) ? bundle.presets.length : 0
    lines.push(`· 预设包：${n} 个`)
  }
  if (flags.worldBooks || Array.isArray(bundle.worldBooks)) {
    const n = Array.isArray(bundle.worldBooks) ? bundle.worldBooks.length : 0
    lines.push(`· 世界书包：${n} 个`)
  }
  if (flags.apiPresets || Array.isArray(bundle.apiPresets)) {
    const n = Array.isArray(bundle.apiPresets) ? bundle.apiPresets.length : 0
    lines.push(`· API 预设：${n} 个`)
  }
  if (flags.apis || (bundle.apis && typeof bundle.apis === 'object')) {
    lines.push('· API 配置（含主对话 / 文生图 / 文生视频 的 URL 与密钥）')
  }
  if (flags.imageGenSettings || (bundle.imageGenSettings && typeof bundle.imageGenSettings === 'object')) {
    lines.push('· 文生图 / 文生视频设置（不含密钥）')
  }
  if (flags.gallery || (bundle.gallery && typeof bundle.gallery === 'object')) {
    const imgCount = Array.isArray(bundle.gallery?.images) ? bundle.gallery.images.length : 0
    const vidCount = Array.isArray(bundle.gallery?.videos) ? bundle.gallery.videos.length : 0
    lines.push(`· 图库：${imgCount} 张图片，${vidCount} 个视频`)
  }
  return lines.join('\n')
}

function describeBundleStats(stats) {
  if (!stats) return ''
  const parts = []
  if (stats.presets) parts.push(`预设 ${stats.presets} 个`)
  if (stats.worldBooks) parts.push(`世界书 ${stats.worldBooks} 个`)
  if (stats.apiPresets) parts.push(`API 预设 ${stats.apiPresets} 个`)
  if (stats.apis) parts.push('API 配置')
  if (stats.imageGenSettings) parts.push('文生图设置')
  if (stats.images) parts.push(`图片 ${stats.images} 张`)
  if (stats.videos) parts.push(`视频 ${stats.videos} 个`)
  return parts.length ? parts.join('、') : ''
}

async function handleImportFile(event) {
  const file = event?.target?.files?.[0]
  if (!file) return

  try {
    const text = await file.text()
    const data = JSON.parse(text)

    // 1. 检测附加内容 Bundle，由用户决定是否一并导入
    const bundle = data && typeof data === 'object' ? data.bundle : null
    const hasBundle = bundle
      && typeof bundle === 'object'
      && (
        Array.isArray(bundle.presets)
        || Array.isArray(bundle.worldBooks)
        || Array.isArray(bundle.apiPresets)
        || (bundle.apis && typeof bundle.apis === 'object')
        || (bundle.imageGenSettings && typeof bundle.imageGenSettings === 'object')
        || (bundle.gallery && typeof bundle.gallery === 'object')
      )

    let importBundle = false
    if (hasBundle) {
      const summary = describeBundleSummary(bundle)
      const message = `检测到该存档文件附带额外内容：

${summary}

是否一并导入到当前设备？
（同 ID 的内容将被覆盖，新 ID 将追加保留）

· 选择「确定」：导入存档 + 附加内容
· 选择「取消」：仅导入存档`
      importBundle = await dialog.confirm(message)
    }

    // 2. 导入存档主体
    const importedMeta = await store.importSave(data)
    if (!importedMeta) {
      throw new Error('未识别到有效存档数据')
    }

    // 3. 若用户选择导入附加内容，则调用 store.importExportBundle
    let bundleStats = null
    if (importBundle) {
      try {
        bundleStats = await store.importExportBundle(bundle)
      } catch (err) {
        console.error('导入附加内容失败:', err)
        await dialog.alert('附加内容导入失败：' + (err?.message || '未知错误') + '\n（存档主体已正常导入）')
      }
    }

    refreshSaves()
    selectedSaveId.value = importedMeta.id
    soundManager.playSuccess()

    const repairedMissingAssistantCount = Number(importedMeta?.repairedMissingAssistantCount || 0)
    const bundleStatsText = bundleStats ? describeBundleStats(bundleStats) : ''
    let alertMessage = `导入成功：${importedMeta.name}`

    if (bundleStatsText) {
      alertMessage += `\n\n附加内容已导入：${bundleStatsText}`
    }

    if (repairedMissingAssistantCount > 0) {
      alertMessage += `\n\n但检测到 ${repairedMissingAssistantCount} 条AI正文在导出文件中已经丢失。
当前已用占位文本保留楼层顺序，避免玩家输入被全部合并成一条。

如果要恢复真实AI正文，需要在原设备使用修复后的版本重新导出该存档。`
    }

    await dialog.alert(alertMessage)
  } catch (e) {
    console.error('导入存档失败:', e)
    soundManager.playError()
    await dialog.alert('导入失败：' + (e?.message || '无效的 JSON 文件'))
  } finally {
    event.target.value = ''
  }
}

async function handleExport() {
  if (!selectedSaveId.value) return

  soundManager.playClick()

  const saveMeta = store.saves.find(s => s.id === selectedSaveId.value)
  if (!saveMeta) {
    soundManager.playError()
    await dialog.alert('未找到选中的存档')
    return
  }

  // 先弹出选项弹窗，由用户决定是否要附带导出预设/世界书/API 等内容
  pendingExportSaveId.value = saveMeta.id
  exportModalSaveName.value = saveMeta.name
  exportModalVisible.value = true
}

async function onExportOptionsConfirmed(options) {
  exportModalVisible.value = false
  const saveId = pendingExportSaveId.value
  pendingExportSaveId.value = null
  if (!saveId) return

  try {
    const saveMeta = store.saves.find(s => s.id === saveId)
    if (!saveMeta) {
      throw new Error('未找到选中的存档')
    }

    const fullSave = await store.getFullSave(saveMeta.id)
    if (!fullSave) {
      throw new Error('读取存档数据失败')
    }

    const MEDIA_KEY_PATTERN = /(portrait|avatar|image|img|thumbnail|cover|icon|photo|picture|base64|dataurl|imageurl|characterimage|blobkey|立绘|头像|形象|图片|图像)/i
    const DROP_OBJECT_KEY_PATTERN = /^(apiPresets|evolutionPrompts|agentAssistant|textOptimizationPrompts|textOptimizationPresets|regexScripts|globalVars|storyVideoConfig|storyImageConfig|memorySystem|mainApi|naiPromptPresets|videoPresets|dlcVariablePromptPreset|dlcVariableDesign|promptMessages|rawResponse|compiledNarrativeContext|compiledNarrativeMeta|compiledNarrativeSections|lastCompiledContext|lastRuntimeFlow)$/i
    const CACHE_KEY_PATTERN = /^(inlineImageStates|inlineImageBindings|renderCache|renderedCache|cachedHtml|cachedPlainText|narrativeMemorySnapshot|narrativeMemorySnapshotTime)$/i
    const DROP_LOG_KEY_PATTERN = /^(systemLogs|writeDebugLogs|retrieveDebugLogs|compileDebugLogs|runtimeLogs|taskLogs)$/i
    const DROP_VECTOR_KEY_PATTERN = /^(vector|embedding|embeddings)$/i
    const DROP_VAR_NAME_PATTERN = /(preset|promptpreset|apipresets|textoptimizationpresets|naipromptpresets|videopresets|regexscripts|storyimageconfig|storyvideoconfig|mainapi|globalconfig)/i
    const SERIALIZED_CONFIG_PATTERN = /"prompt_order"\s*:|"system_prompt"\s*:|"marker"\s*:|"prompts"\s*:|"promptTemplate"\s*:|"worldBooks"\s*:|<Chain_of_Thought>|<writing_style>|{{setvar::/i

    function isDataUrl(value = '') {
      return /^data:(image|video|audio)\//i.test(String(value).trim())
    }

    function isBlobUrl(value = '') {
      return /^blob:/i.test(String(value).trim())
    }

    function isRemoteUrl(value = '') {
      return /^https?:\/\//i.test(String(value).trim())
    }

    function shouldEraseMediaString(key, value) {
      const safeKey = String(key || '').trim()
      const safeValue = typeof value === 'string' ? value.trim() : ''

      if (!safeValue) return false
      if (isDataUrl(safeValue) || isBlobUrl(safeValue)) return true
      if (MEDIA_KEY_PATTERN.test(safeKey) && (isRemoteUrl(safeValue) || safeValue.length > 256)) return true

      return false
    }

    function shouldDropSerializedConfigString(key, value) {
      const safeKey = String(key || '').trim()
      const safeValue = typeof value === 'string' ? value.trim() : ''

      if (!safeValue) return false
      if (SERIALIZED_CONFIG_PATTERN.test(safeValue)) return true
      if (/(prompt|preset|systemprompt|worldbook|变量提示词|提示词预设)/i.test(safeKey) && safeValue.length > 180) {
        return true
      }
      if (safeValue.length > 4000) return true

      return false
    }

    function shouldDropObjectKey(key, value) {
      const safeKey = String(key || '').trim()

      if (CACHE_KEY_PATTERN.test(safeKey)) return true
      if (DROP_OBJECT_KEY_PATTERN.test(safeKey)) return true
      if (/preset/i.test(safeKey) && value && typeof value === 'object') return true

      return false
    }

    function sanitizeStoryHistoryForExport(history = []) {
      return (Array.isArray(history) ? history : []).map((message) => {
        if (!message || typeof message !== 'object' || Array.isArray(message)) {
          return message
        }

        const nextMessage = {}
        Object.entries(message).forEach(([key, entryValue]) => {
          if (key === 'content') {
            if (typeof entryValue === 'string') {
              nextMessage[key] = shouldEraseMediaString(key, entryValue) ? '' : entryValue
            } else if (entryValue == null) {
              nextMessage[key] = ''
            } else {
              nextMessage[key] = String(entryValue)
            }
            return
          }

          if (shouldDropObjectKey(key, entryValue)) return

          if (DROP_LOG_KEY_PATTERN.test(key)) {
            nextMessage[key] = []
            return
          }

          if (DROP_VECTOR_KEY_PATTERN.test(key) && Array.isArray(entryValue)) {
            nextMessage[key] = []
            return
          }

          if (key === 'storyImageTasks' || key === 'storyVideoTasks') {
            nextMessage[key] = []
            return
          }

          if (key === 'inlineImageMappings') {
            nextMessage[key] = {}
            return
          }

          if (shouldEraseMediaString(key, entryValue)) {
            nextMessage[key] = ''
            return
          }

          nextMessage[key] = sanitizeForExport(entryValue, key)
        })

        return nextMessage
      })
    }

    function sanitizeForExport(value, currentKey = '') {
      if (typeof value === 'string') {
        return (shouldEraseMediaString(currentKey, value) || shouldDropSerializedConfigString(currentKey, value)) ? '' : value
      }

      if (Array.isArray(value)) {
        if (currentKey === 'storyHistory') {
          return sanitizeStoryHistoryForExport(value)
        }
        if (DROP_VECTOR_KEY_PATTERN.test(String(currentKey || '').trim())) {
          return []
        }
        return value.map(item => sanitizeForExport(item, currentKey))
      }

      if (!value || typeof value !== 'object') {
        return value
      }

      const nextValue = {}
      Object.entries(value).forEach(([key, entryValue]) => {
        if (shouldDropObjectKey(key, entryValue)) return

        if (DROP_LOG_KEY_PATTERN.test(key)) {
          nextValue[key] = []
          return
        }

        if (DROP_VECTOR_KEY_PATTERN.test(key) && Array.isArray(entryValue)) {
          nextValue[key] = []
          return
        }

        if (key === 'storyImageTasks' || key === 'storyVideoTasks') {
          nextValue[key] = []
          return
        }

        if (key === 'inlineImageMappings') {
          nextValue[key] = {}
          return
        }

        if (shouldEraseMediaString(key, entryValue)) {
          nextValue[key] = ''
          return
        }

        nextValue[key] = sanitizeForExport(entryValue, key)
      })

      return nextValue
    }

    const rawConfig = fullSave?.config && typeof fullSave.config === 'object' ? fullSave.config : {}
    const rawVariableSystem = rawConfig.variableSystem && typeof rawConfig.variableSystem === 'object'
      ? rawConfig.variableSystem
      : null
    const exportedConfig = sanitizeForExport({
      theme: typeof rawConfig.theme === 'string' ? rawConfig.theme : '',
      rules: typeof rawConfig.rules === 'string' ? rawConfig.rules : '',
      endCond: typeof rawConfig.endCond === 'string' ? rawConfig.endCond : '',
      worldEvolution: rawConfig.worldEvolution ?? null,
      interactionSystem: rawConfig.interactionSystem ?? null,
      variableSystem: rawVariableSystem
        ? {
            enabled: rawVariableSystem.enabled !== false,
            apiPresetId: rawVariableSystem.apiPresetId ?? null
          }
        : null
    })

    const rawGameGlobalVars = Array.isArray(fullSave?.gameGlobalVars) ? fullSave.gameGlobalVars : []
    const exportedGameGlobalVars = rawGameGlobalVars
      .map(item => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) return item

        const varName = String(item.name || '').trim()
        if (/^inlineImageMappings$/i.test(varName)) {
          return {
            ...item,
            value: {}
          }
        }

        if (DROP_VAR_NAME_PATTERN.test(varName)) {
          return null
        }

        return {
          ...item,
          value: sanitizeForExport(item.value, varName)
        }
      })
      .filter(Boolean)

    function sanitizeMacroVarsForExport(rawMacroVars) {
      if (!rawMacroVars || typeof rawMacroVars !== 'object' || Array.isArray(rawMacroVars)) {
        return {}
      }

      const nextMacroVars = {}
      Object.entries(rawMacroVars).forEach(([key, value]) => {
        if (typeof value === 'string') {
          const trimmed = value.trim()
          if (!trimmed) return
          if (shouldDropSerializedConfigString(key, trimmed)) return
          if (trimmed.length > 500) return
          nextMacroVars[key] = trimmed
          return
        }

        if (
          value == null ||
          typeof value === 'number' ||
          typeof value === 'boolean'
        ) {
          nextMacroVars[key] = value
        }
      })

      return nextMacroVars
    }

    const exportedGameState = {
      id: fullSave.id,
      config: exportedConfig,
      gameGlobalVars: exportedGameGlobalVars,
      storyVideoTasks: [],
      storyImageTasks: [],
      macroVars: sanitizeMacroVarsForExport(fullSave?.macroVars),
      activeMapSnapshot: sanitizeForExport(fullSave?.activeMapSnapshot ?? null),
      apiUsageStats: sanitizeForExport(fullSave?.apiUsageStats ?? null)
    }

    // 根据用户勾选项构建附加内容 Bundle（预设/世界书/API/图库 等）
    let bundle = null
    try {
      bundle = await store.buildExportBundle(options || {})
    } catch (e) {
      console.error('构建附加内容 Bundle 失败:', e)
    }

    const exportData = {
      type: 'yishijie-save',
      version: bundle ? '1.1' : '1.0',
      exportedAt: new Date().toISOString(),
      save: {
        id: saveMeta.id,
        name: saveMeta.name,
        timestamp: saveMeta.timestamp || Date.now(),
        preview: saveMeta.preview || '',
        gameState: exportedGameState
      }
    }
    if (bundle) {
      exportData.bundle = bundle
    }

    const fileName = `存档_${sanitizeFileName(saveMeta.name)}_${new Date().toISOString().slice(0, 10)}.json`
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    soundManager.playSuccess()
  } catch (e) {
    console.error('导出存档失败:', e)
    soundManager.playError()
    await dialog.alert('导出失败：' + (e?.message || '请稍后重试'))
  }
}

function handleBack() {
  soundManager.playClick()
  emit('back')
}

function handleLoad() {
  if (selectedSaveId.value) {
    soundManager.playConfirm()
    emit('load', selectedSaveId.value)
  }
}

function getAgentState() {
  const sortedSaves = [...saves.value].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
  const selectedSave = sortedSaves.find((item) => item.id === selectedSaveId.value) || null
  return {
    activePanelId: 'save.selection',
    activePanelLabel: '存档选择',
    selectedSaveId: selectedSaveId.value || '',
    selectedSaveName: selectedSave?.name || '',
    isSyncing: isSyncing.value === true,
    cloudSaveId: store.cloudSaveId || '',
    groups: [
      {
        label: '存档列表',
        items: sortedSaves.slice(0, 20).map((save) => ({
          id: save.id,
          name: save.name || '未命名存档',
          description: formatPreview(save.preview)
        }))
      }
    ]
  }
}

function selectSaveForAgent(payload = {}) {
  const saveId = String(payload?.saveId || payload?.id || '').trim()
  const saveName = String(payload?.saveName || payload?.name || payload?.target || '').trim().toLowerCase()
  const target = [...saves.value].find((save) => (
    (saveId && save.id === saveId) ||
    (saveName && String(save.name || '').trim().toLowerCase() === saveName) ||
    (saveName && String(save.name || '').trim().toLowerCase().includes(saveName))
  ))

  if (!target) {
    return { success: false, message: '未找到对应的存档。', state: getAgentState() }
  }

  selectSave(target.id)
  return { success: true, save: target, state: getAgentState() }
}

function loadSelectedSaveForAgent() {
  if (!selectedSaveId.value) {
    return { success: false, message: '当前尚未选中任何存档。', state: getAgentState() }
  }
  handleLoad()
  return { success: true, saveId: selectedSaveId.value, state: getAgentState() }
}

defineExpose({
  getAgentState,
  selectSaveForAgent,
  loadSelectedSaveForAgent
})

// --- 云存档功能 ---
async function handleSyncCloud(silent = false) {
  if (!store.token) {
    if (!silent) dialog.alert('请先登录账户才能使用云存档功能')
    return
  }
  if (isSyncing.value) return
  
  isSyncing.value = true
  try {
    const success = await store.syncCloudSave()
    if (success) {
      refreshSaves()
      if (!silent) {
        soundManager.playSuccess()
        dialog.alert('云存档同步成功！')
      }
    } else {
      if (!silent) dialog.alert('云端暂无存档或同步失败')
    }
  } catch (e) {
    console.error(e)
    if (!silent) dialog.alert('同步发生错误')
  } finally {
    isSyncing.value = false
  }
}

async function handleCloudSaveClick(saveId) {
  if (isLongPress) {
    isLongPress = false
    return
  }

  if (!store.token) {
    dialog.alert('请先登录账户才能使用云存档功能')
    return
  }
  
  // 如果已经是云存档，则执行上传更新
  if (store.cloudSaveId === saveId) {
    const confirmed = await dialog.confirm('是否将当前本地进度强制覆盖到云端？')
    if (confirmed) {
      soundManager.playClick()
      isSyncing.value = true
      try {
        await store.uploadCloudSave(saveId)
        soundManager.playSuccess()
        dialog.alert('上传云端成功！')
      } catch (e) {
        dialog.alert('上传失败: ' + e.message)
      } finally {
        isSyncing.value = false
      }
    }
    return
  }
  
  // 如果不是云存档，则设置并上传
  const confirmed = await dialog.confirm('是否将此存档设为【云存档】？\n注意：一个账号仅支持一个云端存档，覆盖会导致旧云存档丢失。')
  if (confirmed) {
    soundManager.playClick()
    isSyncing.value = true
    try {
      await store.uploadCloudSave(saveId)
      soundManager.playSuccess()
      dialog.alert('已设为云存档并上传成功！')
    } catch (e) {
      dialog.alert('设置云存档失败: ' + e.message)
    } finally {
      isSyncing.value = false
    }
  }
}

let pressTimer = null
let isLongPress = false

function startPressCloud(saveId) {
  isLongPress = false
  if (store.cloudSaveId !== saveId) return
  pressTimer = setTimeout(async () => {
    isLongPress = true
    // 长按触发删除云存档
    const confirmed = await dialog.confirm('确认要取消并删除云端存档吗？（本地存档不会被删除）')
    if (confirmed) {
      isSyncing.value = true
      try {
        await store.deleteCloudSave()
        soundManager.playSuccess()
        dialog.alert('云端存档已删除')
      } catch (e) {
        dialog.alert('删除失败')
      } finally {
        isSyncing.value = false
      }
    }
  }, 1000)
}

function endPressCloud() {
  if (pressTimer) {
    clearTimeout(pressTimer)
    pressTimer = null
  }
}
</script>

<style scoped>
.save-selection-screen {
  /* 复用 StartScreen 的变量 */
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-glow: rgba(212, 168, 83, 0.4);
  --bg-dark: #0f0f1a;
  --text-primary: #ffffff;
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-dim: rgba(255, 255, 255, 0.4);
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);
  --danger: #ef4444;
  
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
}

.header-section {
  text-align: center;
  margin-bottom: 40px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.title-with-actions {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 16px;
}

.page-title {
  font-size: 36px;
  color: var(--text-primary);
  margin: 0;
  letter-spacing: 4px;
  font-weight: 300;
  text-shadow: 0 2px 10px rgba(0,0,0,0.5);
}

.sync-btn-top {
  padding: 8px 16px;
  font-size: 14px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  color: var(--text-secondary);
}
.sync-btn-top:hover {
  background: rgba(212, 168, 83, 0.15);
  border-color: var(--gold-primary);
  color: var(--text-primary);
}
.sync-btn-top i.fa-spin {
  color: #38bdf8;
}

.title-decoration {
  width: 60px;
  height: 3px;
  background: var(--gold-primary);
  margin: 0 auto;
  box-shadow: 0 0 10px var(--gold-glow);
}

/* 存档列表容器 */
.save-list-container {
  flex: 1;
  width: 100%;
  max-width: 1200px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 24px;
  overflow-y: auto;
  padding: 20px 40px;
  scrollbar-width: none;
  align-content: start;
}

.save-list-container::-webkit-scrollbar {
  display: none;
}

.save-card {
  position: relative;
  height: 180px;
  background: var(--glass-bg);
  border-radius: 16px;
  cursor: pointer;
  transition: transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94), background 0.3s ease, box-shadow 0.3s ease;
  overflow: hidden;
  /* 移除 backdrop-filter 解决电脑端多卡片渲染卡顿问题 */
}

.save-card:hover {
  transform: translateY(-5px);
  background: rgba(255, 255, 255, 0.08);
}

.save-card.selected {
  transform: translateY(-5px) scale(1.02);
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.15) 0%, rgba(212, 168, 83, 0.05) 100%);
  box-shadow: 0 15px 30px rgba(0,0,0,0.3);
  border: 1px solid var(--gold-primary);
}

.card-border {
  position: absolute;
  inset: 0;
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  transition: all 0.3s ease;
}

.save-card:hover .card-border {
  border-color: rgba(212, 168, 83, 0.3);
}

/* 装饰边框 */
.card-frame {
  position: absolute;
  inset: 6px;
  pointer-events: none;
  z-index: 1;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.save-card.selected .card-frame {
  opacity: 1;
}

.frame-corner {
  position: absolute;
  width: 10px;
  height: 10px;
  border-color: var(--gold-primary);
  border-style: solid;
}

.corner-tl { top: 0; left: 0; border-width: 2px 0 0 2px; }
.corner-tr { top: 0; right: 0; border-width: 2px 2px 0 0; }
.corner-bl { bottom: 0; left: 0; border-width: 0 0 2px 2px; }
.corner-br { bottom: 0; right: 0; border-width: 0 2px 2px 0; }

.card-content {
  position: relative;
  z-index: 2;
  height: 100%;
  padding: 20px;
  display: flex;
  flex-direction: column;
}

.save-bg-icon {
  position: absolute;
  bottom: -20px;
  right: -10px;
  font-size: 120px;
  color: var(--text-dim);
  opacity: 0.05;
  transition: all 0.5s ease;
  pointer-events: none;
  z-index: 1;
  transform: rotate(-15deg);
}

.save-card.selected .save-bg-icon {
  color: var(--gold-primary);
  opacity: 0.1;
  transform: rotate(0deg) scale(1.1);
  bottom: -10px;
}

.save-info {
  margin-bottom: 16px;
  padding-right: 20px;
  position: relative;
  z-index: 2;
}

.save-name {
  font-size: 22px;
  color: var(--text-primary);
  margin: 0 0 8px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.save-time {
  font-size: 12px;
  color: var(--text-dim);
}

.save-preview {
  position: relative;
  z-index: 2;
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.6;
  flex: 1;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-shadow: 0 1px 2px rgba(0,0,0,0.5);
}

.delete-btn {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 32px;
  height: 32px;
  z-index: 20;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.05);
  border: none;
  color: var(--text-dim);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  opacity: 0;
}

.save-card:hover .delete-btn {
  opacity: 1;
}

.delete-btn:hover {
  background: rgba(239, 68, 68, 0.2);
  color: var(--danger);
}

.cloud-save-btn {
  position: absolute;
  bottom: 12px;
  right: 12px;
  width: 36px;
  height: 36px;
  z-index: 25;
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 18px;
  opacity: 0.8;
}

.save-card:hover .cloud-save-btn {
  opacity: 1;
}

.cloud-save-btn:hover {
  color: var(--text-primary);
  transform: scale(1.1);
}

.cloud-save-btn.is-cloud {
  color: #4ade80;
  opacity: 1;
  text-shadow: 0 0 10px rgba(74, 222, 128, 0.4);
}

.cloud-save-btn.is-cloud:hover {
  color: #86efac;
}

/* 空状态 */
.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--text-dim);
}

.empty-icon {
  font-size: 60px;
  margin-bottom: 20px;
  opacity: 0.5;
}

.empty-text {
  font-size: 18px;
  margin-bottom: 8px;
}

.empty-sub {
  font-size: 14px;
}

/* 底部操作栏 */
.action-bar {
  margin-top: 20px;
  display: flex;
  gap: 40px;
  align-items: center;
  flex-shrink: 0;
  width: min(100%, 1000px);
  display: grid;
  grid-template-columns: 1fr auto 1fr;
}

.back-btn {
  justify-self: start;
}

.next-btn {
  justify-self: end;
}

.center-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.import-btn,
.export-btn {
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.04);
  color: var(--text-secondary);
  padding: 10px 18px;
  font-size: 14px;
}

.import-btn:hover,
.export-btn:not(.disabled):hover {
  color: var(--text-primary);
  border-color: rgba(212, 168, 83, 0.45);
  background: rgba(212, 168, 83, 0.12);
}

.export-btn.disabled {
  opacity: 0.35;
  cursor: not-allowed;
  filter: grayscale(1);
}

.hidden-file-input {
  display: none;
}

.action-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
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

.next-btn:not(.disabled):hover::after {
  transform: scaleX(1);
  transform-origin: left;
}

.next-btn.disabled {
  opacity: 0.3;
  cursor: not-allowed;
  filter: grayscale(1);
}

.next-btn:not(.disabled):hover {
  text-shadow: 0 0 10px var(--gold-glow);
  transform: translateX(4px);
}

@media (max-width: 768px) {
  .save-list-container {
    grid-template-columns: 1fr;
    padding: 10px;
  }
  
  .header-section {
    margin-bottom: 20px;
  }
  
  .page-title {
    font-size: 24px;
  }
  
  .action-bar {
    width: 100%;
    padding: 0 12px;
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .back-btn,
  .next-btn {
    justify-self: stretch;
  }

  .center-actions {
    width: 100%;
    justify-content: center;
  }

  .import-btn,
  .export-btn {
    flex: 1;
  }

  .delete-btn {
    opacity: 1;
    background: rgba(255, 255, 255, 0.1);
  }
}
</style>