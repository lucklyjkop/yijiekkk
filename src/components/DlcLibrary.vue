<template>
  <div class="dlc-library-screen">
    <!-- P5 波点转场动画覆盖层 -->
    <div v-if="showEntranceAnim" class="p5-wipe-overlay" @animationend="onWipeEnd">
      <!-- 多层波点从右往左刷过 -->
      <div class="p5-wipe-layer p5-wipe-1">
        <div class="p5-dot-pattern"></div>
      </div>
      <div class="p5-wipe-layer p5-wipe-2">
        <div class="p5-dot-pattern dot-alt"></div>
      </div>
      <div class="p5-wipe-layer p5-wipe-3">
        <div class="p5-dot-pattern dot-small"></div>
      </div>
      <!-- 中央文字 -->
      <div class="p5-wipe-text">
        <span class="wipe-title">DLC</span>
        <span class="wipe-sub">DIMENSIONAL LORE COLLECTION</span>
      </div>
    </div>

    <!-- P5 退出动画覆盖层 -->
    <div v-if="showExitAnim" class="p5-exit-overlay" @animationend="onExitWipeEnd">
      <div class="p5-exit-layer p5-exit-1">
        <div class="p5-dot-pattern dot-alt"></div>
      </div>
      <div class="p5-exit-layer p5-exit-2">
        <div class="p5-dot-pattern"></div>
      </div>
      <div class="p5-exit-layer p5-exit-3">
        <div class="p5-dot-pattern dot-small"></div>
      </div>
    </div>

    <div class="background-layer">
      <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
      <div class="bg-gradient"></div>
      <div class="bg-overlay"></div>
      <div class="bg-glow glow-1"></div>
      <div class="bg-glow glow-2"></div>
      <div class="bg-particles">
        <span
          v-for="index in 24"
          :key="`particle-${index}`"
          class="particle"
          :style="getParticleStyle(index)"
        ></span>
      </div>
    </div>

    <div class="page-shell">
      <div class="header-section">
        <div class="header-main">
          <div class="header-icon">
            <i class="fas fa-layer-group"></i>
          </div>
          <div class="header-copy">
            <h2 class="page-title">DLC 扩展内容</h2>
            <p class="page-subtitle">DIMENSIONAL LORE COLLECTION</p>
            <div class="title-decoration">
              <span class="deco-line"></span>
              <span class="deco-diamond"></span>
              <span class="deco-line"></span>
            </div>
          </div>
        </div>

        <div class="header-actions">
          <button
            type="button"
            class="action-btn secondary"
            @click="handleBack"
            @mouseenter="soundManager.playHover()"
          >
            <i class="fas fa-arrow-left"></i>
            <span>返回开始页</span>
          </button>
          <button
            type="button"
            class="action-btn"
            @click="handleCreateDlc"
            @mouseenter="soundManager.playHover()"
          >
            <i class="fas fa-plus"></i>
            <span>新增 DLC</span>
          </button>
          <button
            type="button"
            class="action-btn"
            @click="triggerImport"
            @mouseenter="soundManager.playHover()"
          >
            <i class="fas fa-file-import"></i>
            <span>导入 DLC</span>
          </button>
        </div>
      </div>

      <div class="settings-card">
        <div class="settings-card-surface">
          <div class="card-border"></div>
          <div class="card-frame">
            <div class="frame-corner corner-tl"></div>
            <div class="frame-corner corner-tr"></div>
            <div class="frame-corner corner-bl"></div>
            <div class="frame-corner corner-br"></div>
          </div>

          <div class="panel-content">
            <section class="active-dlc-banner" :class="{ inactive: !activePack }">
              <div class="banner-badge">
                <i class="fas fa-bolt"></i>
                <span>{{ activePack ? '当前已应用 DLC' : '当前为原版流程' }}</span>
              </div>

              <div class="banner-main">
                <div class="banner-copy">
                  <h3 class="banner-title">{{ activePack?.title || '未启用任何自定义 DLC' }}</h3>
                  <p class="banner-desc">
                    {{
                      activePack?.description
                        || '点击“开始新游戏”时将继续进入原版《异界转生录》创建流程。'
                    }}
                  </p>
                </div>

                <div class="banner-actions">
                  <button
                    v-if="activePack"
                    type="button"
                    class="banner-btn secondary"
                    @click="handleDeactivateDlc"
                    @mouseenter="soundManager.playHover()"
                  >
                    <i class="fas fa-power-off"></i>
                    <span>取消应用</span>
                  </button>
                  <button
                    v-if="activePack"
                    type="button"
                    class="banner-btn"
                    @click="handleEdit(activePack)"
                    @mouseenter="soundManager.playHover()"
                  >
                    <i class="fas fa-pen-nib"></i>
                    <span>{{ activePack.editable ? '编辑当前 DLC' : '查看当前 DLC' }}</span>
                  </button>
                </div>
              </div>
            </section>

            <section class="shelf-toolbar">
              <div class="toolbar-copy">
                <div class="toolbar-title">书架总览</div>
                <div class="toolbar-desc">
                  共收录 {{ packs.length }} 本篇章设定书。每本书都可作为新游戏的数据源。
                </div>
              </div>

              <div class="toolbar-meta">
                <span class="meta-chip">
                  <i class="fas fa-scroll"></i>
                  <span>开始页美化复用</span>
                </span>
                <span class="meta-chip">
                  <i class="fas fa-sliders-h"></i>
                  <span>编辑器风格复用设置页</span>
                </span>
              </div>
            </section>

            <div v-if="packs.length === 0 && !isLoading" class="empty-state">
              <i class="fas fa-book-dead"></i>
              <span>书架暂时空无一物。</span>
            </div>

            <div v-else class="bookshelf-grid">
              <article
                v-for="pack in packs"
                :key="pack.id"
                class="book-card"
                :class="{
                  active: isPackActive(pack),
                  selected: isPackSelected(pack),
                  builtin: pack.isBuiltin,
                  readonly: pack.editable === false
                }"
                :style="getBookStyle(pack)"
                @click="handleCardClick(pack, $event)"
                @contextmenu.prevent="handleCardContextMenu(pack, $event)"
                @touchstart.passive="startBookLongPress(pack, $event)"
                @touchend.passive="cancelBookLongPress"
                @touchmove.passive="cancelBookLongPress"
                @touchcancel="cancelBookLongPress"
              >
                <div class="book-cover" :class="{ 'has-cover-image': Boolean(pack.cover?.image) }">
                  <div
                    v-if="pack.cover?.image"
                    class="book-cover-blur"
                    :style="{ backgroundImage: `url(${pack.cover.image})` }"
                  ></div>
                  <div
                    v-if="pack.cover?.image"
                    class="book-cover-image"
                    :style="{ backgroundImage: `url(${pack.cover.image})` }"
                  ></div>
                  <div v-else class="book-cover-fallback"></div>
                  <div class="book-cover-overlay"></div>
                  <div class="book-foil"></div>

                  <div class="book-status" v-if="isPackActive(pack)">
                    <i class="fas fa-check-circle"></i>
                    <span>已应用</span>
                  </div>

                  <div class="book-status builtin" v-else-if="pack.isBuiltin">
                    <i class="fas fa-crown"></i>
                    <span>原典</span>
                  </div>
                </div>

                <div class="book-info">
                  <div class="info-top">
                    <div class="book-name-row">
                      <span class="book-name">{{ pack.name }}</span>
                      <span class="book-version">v{{ pack.version || '1.0.0' }}</span>
                    </div>
                    <p class="book-description">
                      {{ pack.description || '尚未填写 DLC 简介。' }}
                    </p>
                  </div>

                  <div class="book-footer">
                    <div class="book-meta">
                      <span>作者：{{ pack.author || '玩家自制' }}</span>
                      <span>更新：{{ formatDate(pack.updatedAt || pack.createdAt) }}</span>
                    </div>
                  </div>
                </div>

                <button
                  v-if="isPackSelected(pack) && pack.exportable !== false"
                  type="button"
                  class="book-export-fab"
                  :title="`导出《${pack.name}》`"
                  @click.stop="openExportPicker(pack)"
                  @mouseenter="soundManager.playHover()"
                >
                  <i class="fas fa-file-export"></i>
                </button>
              </article>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="exportPickerVisible"
      class="export-picker-overlay"
      @click.self="closeExportPicker"
    >
      <div class="export-picker-dialog">
        <div class="export-picker-header">
          <h3 class="export-picker-title">导出 DLC</h3>
          <p class="export-picker-desc">
            为《{{ exportTargetPack?.name || '当前 DLC' }}》选择导出格式。
          </p>
        </div>

        <div class="export-picker-options">
          <button
            type="button"
            class="export-option-btn"
            @click="confirmExport('json')"
            @mouseenter="soundManager.playHover()"
          >
            <div class="export-option-icon">
              <i class="fas fa-file-code"></i>
            </div>
            <div class="export-option-copy">
              <div class="export-option-title">JSON 导出</div>
              <div class="export-option-desc">
                保持现有 DLC 数据结构，适合文本级备份与版本管理。
              </div>
            </div>
          </button>

          <button
            type="button"
            class="export-option-btn"
            @click="confirmExport('png')"
            @mouseenter="soundManager.playHover()"
          >
            <div class="export-option-icon">
              <i class="fas fa-file-image"></i>
            </div>
            <div class="export-option-copy">
              <div class="export-option-title">PNG 导出</div>
              <div class="export-option-desc">
                生成可分享的封面图，并在图片内部嵌入完整 DLC 数据。
              </div>
            </div>
          </button>
        </div>

        <div class="export-picker-footer">
          <button
            type="button"
            class="export-picker-cancel"
            @click="closeExportPicker"
            @mouseenter="soundManager.playHover()"
          >
            取消
          </button>
        </div>
      </div>
    </div>

    <input
      ref="importInputRef"
      type="file"
      accept=".json,.png,application/json,image/png"
      class="hidden-file-input"
      @change="handleImportChange"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import { useDialog } from '../composables/useDialog'
import {
  createDlcDataPngBlob,
  extractDlcPackFromPng,
  getDlcExportFileName,
  isDlcPngFile
} from '../utils/dlc-png'
import startBg from '../assets/start_bg.jpg'

const dlcLibProps = defineProps({
  skipEntranceAnim: { type: Boolean, default: false }
})

const emit = defineEmits(['back', 'edit'])

const store = useAppStore()
const dialog = useDialog()

const showEntranceAnim = ref(!dlcLibProps.skipEntranceAnim)
const showExitAnim = ref(false)

function onWipeEnd(e) {
  // Only dismiss when the outermost layer finishes
  if (e.target.classList.contains('p5-wipe-overlay')) {
    showEntranceAnim.value = false
  }
}

function onExitWipeEnd(e) {
  if (e.target.classList.contains('p5-exit-overlay')) {
    emit('back')
  }
}

const packs = ref([])
const isLoading = ref(false)
const importInputRef = ref(null)
const longPressTimer = ref(null)
const lastLongPressAt = ref(0)
const selectedPackId = ref('')
const exportPickerVisible = ref(false)
const exportTargetPackId = ref('')
const LONG_PRESS_DURATION = 650
const LONG_PRESS_CLICK_GUARD = 900

const activePack = computed(() => {
  const targetId = String(store.activeDlcId || '').trim()
  if (!targetId) return null
  return packs.value.find(pack => String(pack?.id || '').trim() === targetId) || null
})

const exportTargetPack = computed(() => {
  const targetId = String(exportTargetPackId.value || '').trim()
  if (!targetId) return null
  return packs.value.find(pack => getPackId(pack) === targetId) || null
})

function getParticleStyle(index) {
  const size = Math.random() * 4 + 2
  return {
    width: `${size}px`,
    height: `${size}px`,
    left: `${Math.random() * 100}%`,
    top: `${Math.random() * 100}%`,
    animationDelay: `${(index % 7) * 0.6}s`,
    animationDuration: `${12 + (index % 6) * 2}s`
  }
}

function getBookStyle(pack) {
  const accent = pack?.cover?.accent || '#d4a853'
  return {
    '--book-accent': accent,
    '--book-accent-soft': `${accent}33`
  }
}

function getDifficultyCount(pack) {
  return Array.isArray(pack?.data?.difficulties) ? pack.data.difficulties.length : 0
}

function getRaceCount(pack) {
  return Array.isArray(pack?.data?.races) ? pack.data.races.length : 0
}

function getTalentCount(pack) {
  return Array.isArray(pack?.data?.talents) ? pack.data.talents.length : 0
}

function getMapLabel(pack) {
  return pack?.data?.mapPack?.name ? '已配置' : '默认'
}

function getPackId(pack) {
  return String(pack?.id || '').trim()
}

function isPackActive(pack) {
  const packId = getPackId(pack)
  return packId !== '' && packId === String(store.activeDlcId || '').trim()
}

function isPackSelected(pack) {
  const packId = getPackId(pack)
  return packId !== '' && packId === selectedPackId.value
}

function selectPack(pack) {
  selectedPackId.value = getPackId(pack)
}

function isInteractiveChild(target) {
  return Boolean(target?.closest?.('button, a, input, textarea, select, label'))
}

function clearLongPressTimer() {
  if (longPressTimer.value) {
    clearTimeout(longPressTimer.value)
    longPressTimer.value = null
  }
}

function formatDate(timestamp) {
  const numeric = Number(timestamp || 0)
  if (!numeric) return '刚刚整理'
  const date = new Date(numeric)
  if (Number.isNaN(date.getTime())) return '刚刚整理'
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function normalizeAgentDlcText(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  const text = String(value).trim()
  return text || fallback
}

function buildAgentPackSummary(pack = null) {
  if (!pack) return null
  return {
    id: String(pack.id || '').trim(),
    name: String(pack.name || '').trim(),
    title: String(pack.title || pack.name || '').trim(),
    version: String(pack.version || '').trim(),
    description: String(pack.description || '').trim(),
    isBuiltin: pack.isBuiltin === true,
    editable: pack.editable !== false,
    active: isPackActive(pack)
  }
}

function resolvePackForAgent(payload = {}, options = {}) {
  const source = payload && typeof payload === 'object' ? payload : {}
  const packId = normalizeAgentDlcText(source.dlcId || source.id || source.packId)
  const packName = normalizeAgentDlcText(source.dlcName || source.name || source.packName || source.title)

  if (packId) {
    return packs.value.find(pack => String(pack?.id || '').trim() === packId) || null
  }

  if (packName) {
    const exact = packs.value.find(pack => (
      String(pack?.name || '').trim() === packName ||
      String(pack?.title || '').trim() === packName
    ))
    if (exact) return exact

    const lowered = packName.toLowerCase()
    const fuzzy = packs.value.find(pack => (
      String(pack?.name || '').trim().toLowerCase().includes(lowered) ||
      String(pack?.title || '').trim().toLowerCase().includes(lowered)
    ))
    if (fuzzy) return fuzzy
  }

  if (source.useActive !== false && activePack.value) {
    return activePack.value
  }

  if (options.fallbackFirst === true) {
    return packs.value.find(pack => options.includeBuiltin === true || !pack?.isBuiltin) || null
  }

  return null
}

function normalizeExportFormat(value = 'json') {
  const normalized = String(value || '').trim().toLowerCase()
  return normalized === 'png' ? 'png' : 'json'
}

function closeExportPicker() {
  exportPickerVisible.value = false
  exportTargetPackId.value = ''
}

function syncTransientLibraryState() {
  const existingIds = new Set(packs.value.map(pack => getPackId(pack)).filter(Boolean))
  if (selectedPackId.value && !existingIds.has(selectedPackId.value)) {
    selectedPackId.value = ''
  }
  if (exportTargetPackId.value && !existingIds.has(exportTargetPackId.value)) {
    closeExportPicker()
  }
}

function downloadBlob(blob, fileName) {
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(objectUrl)
}

async function downloadExportedPack(pack, exported, format = 'json') {
  const targetFormat = normalizeExportFormat(format)
  if (targetFormat === 'png') {
    const pngBlob = await createDlcDataPngBlob(pack, exported)
    downloadBlob(pngBlob, getDlcExportFileName(pack?.name || 'dlc', 'png'))
    return
  }

  const jsonBlob = new Blob([JSON.stringify(exported, null, 2)], { type: 'application/json;charset=utf-8' })
  downloadBlob(jsonBlob, getDlcExportFileName(pack?.name || 'dlc', 'json'))
}

async function loadPacks() {
  isLoading.value = true
  try {
    await store.getActiveDlcId()
    packs.value = await store.getDlcPacks()
    syncTransientLibraryState()
  } finally {
    isLoading.value = false
  }
}

function handleBack() {
  soundManager.playClick()
  showExitAnim.value = true
  // Fallback: if animation doesn't fire event, emit after timeout
  setTimeout(() => {
    emit('back')
  }, 1600)
}

async function handleCreateDlc() {
  soundManager.playClick()
  const nextName = window.prompt('请输入新的 DLC 名称', '新的异界篇章')
  if (nextName === null) return

  const draft = store.createDlcPackDraft(nextName)
  const savedId = await store.saveDlcPack(draft)
  if (!savedId) {
    await dialog.alert('创建 DLC 失败，请稍后重试。', '创建失败')
    return
  }

  await loadPacks()
  const createdPack = packs.value.find(pack => pack.id === savedId)
  if (createdPack) {
    selectPack(createdPack)
    emit('edit', createdPack.id)
  }
}

function triggerImport() {
  soundManager.playClick()
  if (importInputRef.value) {
    importInputRef.value.value = ''
    importInputRef.value.click()
  }
}

async function handleImportChange(event) {
  const file = event?.target?.files?.[0]
  if (!file) return

  try {
    const parsed = isDlcPngFile(file)
      ? await extractDlcPackFromPng(file)
      : JSON.parse(await file.text())

    const importedPack = await store.importDlcPack(parsed)
    if (!importedPack) {
      throw new Error('导入失败')
    }
    await loadPacks()
    selectPack(importedPack)
    await dialog.alert(`已成功导入 DLC《${importedPack.name}》。`, '导入完成')
  } catch (error) {
    console.error('导入 DLC 文件失败:', error)
    await dialog.alert('导入失败，请确认文件格式为异世界 DLC 导出 JSON 或数据型 PNG。', '导入失败')
  } finally {
    if (event?.target) {
      event.target.value = ''
    }
  }
}

async function handleExport(pack, format = 'json') {
  soundManager.playClick()
  try {
    const exported = await store.exportDlcPack(pack.id)
    if (!exported) {
      await dialog.alert('导出 DLC 失败，请稍后再试。', '导出失败')
      return
    }

    await downloadExportedPack(pack, exported, format)
  } catch (error) {
    console.error('导出 DLC 失败:', error)
    await dialog.alert(`导出 DLC 失败：${error?.message || '请稍后再试。'}`, '导出失败')
  }
}

async function handleToggleApply(pack) {
  soundManager.playClick()
  if (isPackActive(pack)) {
    await handleDeactivateDlc()
    return
  }

  const success = await store.setActiveDlcId(pack.id)
  if (!success) {
    await dialog.alert('应用 DLC 失败，请稍后再试。', '操作失败')
    return
  }

  await loadPacks()
}

async function handleDeactivateDlc() {
  soundManager.playClick()
  const success = await store.setActiveDlcId(null)
  if (!success) {
    await dialog.alert('取消应用 DLC 失败，请稍后再试。', '操作失败')
    return
  }
  await loadPacks()
}

async function handleDelete(pack) {
  soundManager.playClick()
  const confirmed = await dialog.confirm(`确定要删除 DLC《${pack.name}》吗？此操作不可恢复。`)
  if (!confirmed) return

  const success = await store.deleteDlcPack(pack.id)
  if (!success) {
    await dialog.alert('删除 DLC 失败，请稍后再试。', '删除失败')
    return
  }

  await loadPacks()
}

function handleCardClick(pack, event) {
  if (!pack) return
  if (isInteractiveChild(event?.target)) return
  if (Date.now() - lastLongPressAt.value < LONG_PRESS_CLICK_GUARD) return

  if (!isPackSelected(pack)) {
    soundManager.playClick()
    selectPack(pack)
    return
  }

  if (isPackActive(pack)) return
  void handleToggleApply(pack)
}

async function handleCardContextMenu(pack, event) {
  if (event?.preventDefault) event.preventDefault()
  if (!pack || pack.isBuiltin) return
  if (isInteractiveChild(event?.target)) return
  lastLongPressAt.value = Date.now()
  clearLongPressTimer()
  await handleDelete(pack)
}

function startBookLongPress(pack, event) {
  if (!pack || pack.isBuiltin) return
  if (isInteractiveChild(event?.target)) return

  clearLongPressTimer()
  longPressTimer.value = setTimeout(async () => {
    lastLongPressAt.value = Date.now()
    clearLongPressTimer()
    await handleDelete(pack)
  }, LONG_PRESS_DURATION)
}

function cancelBookLongPress() {
  clearLongPressTimer()
}

function handleEdit(pack) {
  soundManager.playClick()
  selectPack(pack)
  emit('edit', pack.id)
}

function openExportPicker(pack) {
  if (!pack || pack.exportable === false) return
  soundManager.playClick()
  selectPack(pack)
  exportTargetPackId.value = getPackId(pack)
  exportPickerVisible.value = true
}

async function confirmExport(format = 'json') {
  const targetPack = exportTargetPack.value
  const targetFormat = normalizeExportFormat(format)
  closeExportPicker()

  if (!targetPack) {
    await dialog.alert('未找到要导出的 DLC。', '导出失败')
    return
  }

  await handleExport(targetPack, targetFormat)
}

async function createDlcForAgent(payload = {}) {
  const nextName = normalizeAgentDlcText(payload?.name || payload?.dlcName || payload?.title, '新的异界篇章')
  const draft = store.createDlcPackDraft(nextName)
  const savedId = await store.saveDlcPack(draft)
  if (!savedId) {
    return { success: false, message: '创建 DLC 失败。', state: getAgentState() }
  }

  await loadPacks()
  const createdPack = packs.value.find(pack => pack.id === savedId) || null
  if (createdPack) {
    selectPack(createdPack)
  }
  if (payload?.openEditor === true && createdPack) {
    emit('edit', createdPack.id)
  }

  return {
    success: true,
    message: payload?.openEditor === true
      ? `已创建 DLC《${createdPack?.name || nextName}》，并打开编辑器。`
      : `已创建 DLC《${createdPack?.name || nextName}》。`,
    pack: buildAgentPackSummary(createdPack),
    state: getAgentState()
  }
}

async function importDlcForAgent(payload = {}) {
  let rawData = payload?.pack ?? payload?.rawData ?? payload?.data ?? payload?.jsonText ?? payload?.rawJson
  if (typeof rawData === 'string') {
    rawData = JSON.parse(rawData)
  }

  if (!rawData || typeof rawData !== 'object') {
    return { success: false, message: '缺少有效的 DLC 导入数据。', state: getAgentState() }
  }

  const importedPack = await store.importDlcPack(rawData)
  if (!importedPack) {
    return { success: false, message: '导入 DLC 失败。', state: getAgentState() }
  }

  await loadPacks()
  selectPack(importedPack)
  if (payload?.openEditor === true) {
    emit('edit', importedPack.id)
  }

  return {
    success: true,
    message: payload?.openEditor === true
      ? `已导入 DLC《${importedPack.name}》，并打开编辑器。`
      : `已导入 DLC《${importedPack.name}》。`,
    pack: buildAgentPackSummary(importedPack),
    state: getAgentState()
  }
}

async function exportDlcForAgent(payload = {}) {
  const targetPack = resolvePackForAgent(payload)
  if (!targetPack) {
    return { success: false, message: '未找到要导出的 DLC。', state: getAgentState() }
  }

  const exported = await store.exportDlcPack(targetPack.id)
  if (!exported) {
    return { success: false, message: '导出 DLC 失败。', state: getAgentState() }
  }

  const exportFormat = normalizeExportFormat(payload?.format || payload?.fileType || payload?.exportAs)
  if (payload?.download !== false) {
    await downloadExportedPack(targetPack, exported, exportFormat)
  }

  return {
    success: true,
    message: `已导出 DLC《${targetPack.name}》${exportFormat === 'png' ? '（PNG）' : '（JSON）'}。`,
    pack: buildAgentPackSummary(targetPack),
    exported,
    format: exportFormat,
    state: getAgentState()
  }
}

async function applyDlcForAgent(payload = {}) {
  const targetPack = resolvePackForAgent(payload)
  if (!targetPack) {
    return { success: false, message: '未找到要应用的 DLC。', state: getAgentState() }
  }

  const success = await store.setActiveDlcId(targetPack.id)
  if (!success) {
    return { success: false, message: '应用 DLC 失败。', state: getAgentState() }
  }

  await loadPacks()
  return {
    success: true,
    message: `已应用 DLC《${targetPack.name}》。`,
    pack: buildAgentPackSummary(targetPack),
    state: getAgentState()
  }
}

async function deactivateDlcForAgent() {
  const success = await store.setActiveDlcId(null)
  if (!success) {
    return { success: false, message: '取消应用 DLC 失败。', state: getAgentState() }
  }

  await loadPacks()
  return {
    success: true,
    message: '已取消应用当前 DLC，恢复原版流程。',
    state: getAgentState()
  }
}

async function deleteDlcForAgent(payload = {}) {
  const targetPack = resolvePackForAgent(payload)
  if (!targetPack) {
    return { success: false, message: '未找到要删除的 DLC。', state: getAgentState() }
  }
  if (targetPack.isBuiltin) {
    return { success: false, message: '内置原典 DLC 不可删除。', state: getAgentState() }
  }

  const success = await store.deleteDlcPack(targetPack.id)
  if (!success) {
    return { success: false, message: '删除 DLC 失败。', state: getAgentState() }
  }

  await loadPacks()
  return {
    success: true,
    message: `已删除 DLC《${targetPack.name}》。`,
    pack: buildAgentPackSummary(targetPack),
    state: getAgentState()
  }
}

function openEditorForAgent(payload = {}) {
  const targetPack = resolvePackForAgent(payload, { fallbackFirst: true, includeBuiltin: true })
  if (!targetPack) {
    return { success: false, message: '未找到要打开的 DLC。', state: getAgentState() }
  }

  emit('edit', targetPack.id)
  return {
    success: true,
    message: `已打开 DLC 编辑工坊：${targetPack.name}`,
    pack: buildAgentPackSummary(targetPack),
    state: getAgentState()
  }
}

function getAgentState() {
  return {
    activePanelId: 'dlc.library',
    activePanelLabel: 'DLC 藏书阁',
    currentActiveDlcId: String(store.activeDlcId || ''),
    currentActiveDlcName: activePack.value?.name || '',
    groups: [
      {
        label: '书架操作',
        items: [
          { id: 'create', name: '新增 DLC' },
          { id: 'import', name: '导入 DLC' },
          { id: 'back', name: '返回开始页' }
        ]
      },
      {
        label: '当前书架',
        items: packs.value.slice(0, 12).map(pack => ({
          id: pack.id,
          name: pack.name,
          description: isPackActive(pack) ? '当前已应用' : (pack.description || '')
        }))
      }
    ]
  }
}

defineExpose({
  getAgentState,
  createDlcForAgent,
  importDlcForAgent,
  exportDlcForAgent,
  applyDlcForAgent,
  deactivateDlcForAgent,
  deleteDlcForAgent,
  openEditorForAgent
})

onMounted(() => {
  loadPacks()
})

onUnmounted(() => {
  clearLongPressTimer()
})
</script>

<style scoped>
.dlc-library-screen {
  --p5-gold: #d4a853;
  --p5-gold-light: #e8c06a;
  --p5-black: #2a1f0e;
  --p5-white: #e8dfd0;
  --p5-cream: #d8cdb8;
  --p5-cream-dark: #c8bda8;
  --p5-shadow: 4px 4px 0px rgba(42,31,14,0.7);
  --p5-radius: 24px;
  --p5-radius-sm: 16px;
  --p5-radius-pill: 40px;
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-dark: #9a7a3a;
  --text-primary: #2a1f0e;
  --text-secondary: #6b5d45;
  --text-dim: #9a8c72;

  position: fixed;
  inset: 0;
  z-index: 110;
  overflow: hidden;
  color: var(--text-primary);
  font-family: 'Arial Black', 'Impact', 'Noto Sans SC', sans-serif;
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
  transform: scale(1.08);
  filter: blur(12px) brightness(0.4);
}

.bg-gradient {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 20% 10%, rgba(212, 168, 83, 0.2) 0%, transparent 40%),
    radial-gradient(circle at 80% 90%, rgba(139, 110, 62, 0.12) 0%, transparent 35%),
    linear-gradient(180deg, rgba(210, 200, 180, 0.88) 0%, rgba(210, 200, 180, 0.94) 100%);
}

.bg-overlay {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(var(--p5-cream-dark) 1.2px, transparent 1.2px);
  background-size: 16px 16px;
  opacity: 0.35;
}

.bg-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(90px);
  opacity: 0.35;
  pointer-events: none;
}

.glow-1 {
  width: 420px;
  height: 420px;
  top: 8%;
  left: 4%;
  background: radial-gradient(circle, rgba(212, 168, 83, 0.32) 0%, transparent 72%);
}

.glow-2 {
  width: 340px;
  height: 340px;
  right: 10%;
  bottom: 12%;
  background: radial-gradient(circle, rgba(99, 78, 180, 0.28) 0%, transparent 72%);
}

.bg-particles {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.particle {
  position: absolute;
  border-radius: 999px;
  background: rgba(255, 246, 215, 0.9);
  box-shadow: 0 0 10px rgba(240, 216, 154, 0.45);
  animation: floatParticle linear infinite;
}

@keyframes floatParticle {
  0% {
    opacity: 0;
    transform: translateY(10px) scale(0.5);
  }
  18%,
  78% {
    opacity: 0.85;
  }
  100% {
    opacity: 0;
    transform: translateY(-80px) scale(1.15);
  }
}

.page-shell {
  position: relative;
  z-index: 1;
  width: min(1480px, calc(100vw - 56px));
  height: min(960px, calc(100vh - 48px));
  margin: 24px auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.header-section {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
}

.header-main {
  display: flex;
  align-items: center;
  gap: 18px;
  min-width: 0;
}

.header-icon {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  border: 3px solid var(--p5-black);
  background: var(--p5-gold);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24px;
  box-shadow: var(--p5-shadow);
  position: relative;
  transform: rotate(-5deg);
  transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.header-icon:hover {
  transform: rotate(5deg) scale(1.1);
}

.header-icon::before {
  display: none;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.header-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.page-title {
  margin: 0;
  font-size: 26px;
  font-weight: 900;
  color: #fff;
  letter-spacing: 2px;
  background: var(--p5-black);
  padding: 6px 20px;
  border-radius: var(--p5-radius-pill);
  border: 3px solid var(--p5-black);
  box-shadow: var(--p5-shadow);
  transform: rotate(-1deg);
  display: inline-block;
}

.page-subtitle {
  margin: 8px 0 0;
  color: var(--p5-gold);
  letter-spacing: 2px;
  font-size: 12px;
  font-weight: 900;
}

.title-decoration {
  display: flex;
  margin-top: 8px;
  align-items: center;
  gap: 10px;
}

.deco-line {
  width: 60px;
  height: 3px;
  background: var(--p5-gold);
  border-radius: 2px;
}

.deco-diamond {
  width: 12px;
  height: 12px;
  transform: rotate(45deg);
  background: var(--p5-gold);
  border: 2px solid var(--p5-black);
  box-shadow: 2px 2px 0 var(--p5-black);
}

.header-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 12px;
}

.action-btn,
.banner-btn,
.book-action {
  border: 2px solid var(--p5-black);
  background: var(--p5-cream);
  color: var(--p5-black);
  border-radius: var(--p5-radius-sm);
  cursor: pointer;
  font-weight: 900;
  font-family: inherit;
  box-shadow: 3px 3px 0 var(--p5-black);
  transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.2s ease;
}

.action-btn:hover,
.banner-btn:hover,
.book-action:hover {
  transform: translateY(-2px) rotate(1deg);
  box-shadow: 5px 5px 0 var(--p5-black);
  background: var(--p5-white);
}

.action-btn:active,
.banner-btn:active,
.book-action:active {
  transform: translateY(1px);
  box-shadow: 1px 1px 0 var(--p5-black);
}

.action-btn {
  min-height: 40px;
  padding: 0 20px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.action-btn i {
  color: var(--p5-gold);
}

.action-btn.secondary,
.banner-btn.secondary {
  background: var(--p5-white);
  border-color: var(--p5-black);
  color: var(--text-secondary);
}

.settings-card {
  position: relative;
  flex: 1;
  min-height: 0;
  border-radius: var(--p5-radius) var(--p5-radius) var(--p5-radius) 8px;
  background: var(--p5-cream);
  background-image: radial-gradient(var(--p5-cream-dark) 1px, transparent 1px);
  background-size: 12px 12px;
  border: 3px solid var(--p5-black);
  overflow-y: auto;
  overflow-x: hidden;
  box-shadow: 6px 6px 0px rgba(42,31,14,0.7);
}

.settings-card-surface {
  position: relative;
  min-height: 100%;
}

.settings-card::-webkit-scrollbar {
  width: 6px;
}

.settings-card::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--p5-gold);
}

.card-border {
  display: none;
}

.card-frame {
  position: absolute;
  inset: 12px;
  pointer-events: none;
  border: 2px dashed rgba(42, 31, 14, 0.08);
  border-radius: 18px;
}

.frame-corner { display: none; }
.corner-tl, .corner-tr, .corner-bl, .corner-br { display: none; }

.panel-content {
  position: relative;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.active-dlc-banner {
  border-radius: var(--p5-radius-sm);
  padding: 24px;
  background: var(--p5-white);
  border: 2px solid var(--p5-black);
  box-shadow: 3px 3px 0 var(--p5-black);
  position: relative;
  overflow: hidden;
}

.active-dlc-banner::before {
  content: '';
  position: absolute;
  top: -20px;
  right: -20px;
  width: 100px;
  height: 100px;
  background: var(--p5-gold);
  border-radius: 50%;
  opacity: 0.15;
  pointer-events: none;
}

.active-dlc-banner.inactive {
  background: var(--p5-cream);
  border-style: dashed;
}

.active-dlc-banner.inactive::before {
  display: none;
}

.banner-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 28px;
  padding: 0 14px;
  border-radius: var(--p5-radius-pill);
  background: var(--p5-black);
  border: 2px solid var(--p5-black);
  color: #fff;
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 1px;
  box-shadow: 2px 2px 0 var(--p5-gold);
  transform: rotate(-1deg);
}

.banner-main {
  margin-top: 16px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
}

.banner-title {
  margin: 0;
  font-size: 20px;
  font-weight: 900;
  letter-spacing: 1px;
  color: var(--p5-black);
}

.inactive .banner-title {
  color: var(--text-secondary);
}

.banner-desc {
  margin: 8px 0 0;
  max-width: 820px;
  color: var(--text-dim);
  line-height: 1.6;
  font-size: 13px;
  font-weight: 600;
}

.banner-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 12px;
}

.banner-btn {
  min-height: 36px;
  padding: 0 16px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  white-space: nowrap;
  border-radius: var(--p5-radius-sm);
}

.shelf-toolbar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  padding-bottom: 12px;
  border-bottom: 2px dashed rgba(42, 31, 14, 0.15);
  margin: 0 32px;
}

@media (max-width: 768px) {
  .shelf-toolbar {
    margin: 0 16px;
    padding-bottom: 8px;
    gap: 8px;
  }
}

.toolbar-title {
  font-size: 16px;
  font-weight: 900;
  letter-spacing: 1px;
  color: var(--p5-black);
}

.toolbar-desc {
  margin-top: 4px;
  color: var(--text-dim);
  font-size: 12px;
  font-weight: 700;
}

.toolbar-meta {
  display: none;
}

.meta-chip {
  display: none;
}

.bookshelf-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 24px;
  padding: 0 32px 32px;
}

.book-card {
  position: relative;
  min-height: 420px;
  border-radius: var(--p5-radius-sm);
  overflow: hidden;
  background: var(--p5-white);
  border: 3px solid var(--p5-black);
  box-shadow: var(--p5-shadow);
  display: flex;
  flex-direction: column;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.2s ease;
  touch-action: manipulation;
  isolation: isolate;
}

.book-card.active {
  border-color: var(--p5-gold);
  box-shadow: 5px 5px 0 var(--p5-gold);
}

.book-card.selected {
  border-color: var(--p5-black);
  box-shadow: 6px 6px 0 var(--p5-gold);
  transform: translateY(-4px) rotate(-1deg);
}

.book-card.selected::after {
  content: '';
  position: absolute;
  inset: 8px;
  border-radius: 12px;
  border: 2px dashed rgba(42, 31, 14, 0.1);
  pointer-events: none;
  z-index: 1;
}

.book-card.active::before {
  content: '';
  position: absolute;
  top: -15px;
  left: -15px;
  width: 60px;
  height: 60px;
  background: var(--p5-gold);
  border-radius: 50%;
  opacity: 0.2;
  pointer-events: none;
  z-index: 10;
}

.book-card:hover {
  transform: translateY(-4px) rotate(1deg);
  box-shadow: 6px 6px 0 var(--p5-black);
}

.book-spine {
  display: none;
}

.book-cover {
  position: absolute;
  inset: 0;
  min-height: 0;
  padding: 24px 24px 0;
  border-radius: 0;
  overflow: hidden;
  background: transparent;
  border: none;
  box-shadow: none;
}

.book-cover-blur,
.book-cover-image,
.book-cover-fallback,
.book-cover-overlay,
.book-foil {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.book-cover-blur {
  background-size: cover;
  background-position: center;
  filter: blur(2px);
  transform: scale(1.02);
  opacity: 1;
}

.book-cover-image {
  background-size: cover;
  background-position: center;
  opacity: 1;
  filter: none;
}

.book-cover-fallback {
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--book-accent) 50%, #2a2030 50%), #1a1525 100%);
}

.book-cover-overlay {
  background:
    linear-gradient(180deg, transparent 0%, transparent 40%, rgba(10, 12, 22, 0.5) 100%);
}

.book-foil {
  background: none;
}

.book-heading {
  position: relative;
  z-index: 2;
  max-width: min(72%, 420px);
  margin-top: 0;
}

.book-title {
  font-size: 34px;
  font-weight: 800;
  line-height: 1.08;
  text-shadow: 0 6px 20px rgba(0, 0, 0, 0.5);
}

.book-subtitle {
  margin-top: 8px;
  color: rgba(255, 243, 215, 0.9);
  letter-spacing: 0.26em;
  font-size: 12px;
}

.book-status {
  position: absolute;
  z-index: 3;
  top: 14px;
  right: 14px;
  min-height: 28px;
  padding: 0 12px;
  border-radius: var(--p5-radius-pill);
  background: var(--p5-gold);
  border: 2px solid var(--p5-black);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 900;
  color: #fff;
  letter-spacing: 1px;
  box-shadow: 2px 2px 0 var(--p5-black);
  transform: rotate(2deg);
}

.book-status.builtin {
  background: var(--p5-cream);
  border-color: var(--p5-black);
  color: var(--p5-black);
}

.book-info {
  position: relative;
  z-index: 2;
  flex: 1;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: auto;
  background: linear-gradient(180deg, transparent 0%, rgba(42, 31, 14, 0.6) 15%, rgba(42, 31, 14, 0.85) 100%);
}

.info-top {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.book-name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.book-name {
  font-size: 18px;
  font-weight: 900;
  line-height: 1.3;
  color: #fff;
  letter-spacing: 1px;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
}

.book-version {
  color: var(--p5-gold-light);
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 1px;
  padding: 2px 8px;
  border-radius: 10px;
  background: rgba(42, 31, 14, 0.4);
  border: 1px solid rgba(212, 168, 83, 0.3);
}

.book-description {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.7);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.book-footer {
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.15);
}

.book-meta {
  display: flex;
  justify-content: space-between;
  color: rgba(255, 255, 255, 0.5);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1px;
}

.book-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.book-action {
  min-height: 40px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.book-action.primary {
  background: var(--p5-gold);
  color: #fff;
}

.book-action.primary:hover {
  background: var(--p5-gold-light);
}

.book-action.danger {
  background: #c0392b;
  color: #fff;
  border-color: var(--p5-black);
}

.book-action.danger:hover {
  background: #e74c3c;
}

.book-export-fab {
  position: absolute;
  right: 16px;
  bottom: 16px;
  width: 44px;
  height: 44px;
  border: 2px solid var(--p5-black);
  border-radius: 50%;
  background: var(--p5-gold);
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 12;
  box-shadow: 2px 2px 0 var(--p5-black);
  transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.2s ease;
  transform: rotate(-3deg);
}

.book-export-fab i {
  font-size: 16px;
}

.book-export-fab:hover {
  transform: translateY(-2px) rotate(5deg) scale(1.1);
  box-shadow: 3px 3px 0 var(--p5-black);
  background: var(--p5-gold-light);
}

.export-picker-overlay {
  position: fixed;
  inset: 0;
  z-index: 160;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(7, 10, 18, 0.56);
  backdrop-filter: blur(10px);
}

.export-picker-dialog {
  width: min(560px, calc(100vw - 32px));
  border-radius: var(--p5-radius);
  border: 3px solid var(--p5-black);
  background: var(--p5-cream);
  background-image: radial-gradient(var(--p5-cream-dark) 1px, transparent 1px);
  background-size: 12px 12px;
  box-shadow: 8px 8px 0 rgba(42,31,14,0.7);
  padding: 26px 24px 22px;
}

.export-picker-header {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.export-picker-title {
  margin: 0;
  font-size: 20px;
  font-weight: 900;
  color: var(--p5-black);
  letter-spacing: 1px;
}

.export-picker-desc {
  margin: 0;
  color: var(--text-dim);
  font-size: 13px;
  line-height: 1.7;
}

.export-picker-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin-top: 18px;
}

.export-option-btn {
  border: 2px solid var(--p5-black);
  border-radius: var(--p5-radius-sm);
  background: var(--p5-white);
  padding: 18px 16px;
  display: flex;
  align-items: flex-start;
  gap: 14px;
  text-align: left;
  cursor: pointer;
  color: var(--p5-black);
  font-family: inherit;
  box-shadow: 3px 3px 0 var(--p5-black);
  transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.2s ease;
}

.export-option-btn:hover {
  transform: translateY(-3px) rotate(1deg);
  box-shadow: 5px 5px 0 var(--p5-black);
}

.export-option-icon {
  flex: none;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--p5-gold);
  color: #fff;
  font-size: 18px;
  border: 2px solid var(--p5-black);
  box-shadow: 2px 2px 0 var(--p5-black);
}

.export-option-copy {
  min-width: 0;
}

.export-option-title {
  font-size: 16px;
  font-weight: 900;
  color: var(--p5-black);
}

.export-option-desc {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--text-dim);
}

.export-picker-footer {
  margin-top: 18px;
  display: flex;
  justify-content: flex-end;
}

.export-picker-cancel {
  min-height: 38px;
  padding: 0 18px;
  border-radius: var(--p5-radius-sm);
  border: 2px solid var(--p5-black);
  background: var(--p5-white);
  color: var(--p5-black);
  font-weight: 900;
  font-family: inherit;
  cursor: pointer;
  box-shadow: 2px 2px 0 var(--p5-black);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.export-picker-cancel:hover {
  transform: translateY(-2px);
  box-shadow: 3px 3px 0 var(--p5-black);
}

.empty-state {
  flex: 1;
  min-height: 320px;
  border-radius: var(--p5-radius-sm);
  border: 2px dashed rgba(42, 31, 14, 0.2);
  background: var(--p5-cream);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  color: var(--text-secondary);
  font-weight: 700;
}

.empty-state i {
  font-size: 34px;
  color: var(--p5-gold);
}

.loading-state i {
  animation: loadingSpin 1.2s linear infinite;
}

@keyframes loadingSpin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.hidden-file-input {
  display: none;
}

@media (max-width: 1100px) {
  .page-shell {
    width: min(100vw - 28px, 100%);
    height: min(100vh - 28px, 100%);
    margin: 14px auto;
  }

  .header-section,
  .banner-main,
  .shelf-toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .toolbar-meta {
    justify-content: flex-start;
  }

  .bookshelf-grid {
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  }
}

@media (max-width: 768px) {
  .page-shell {
    width: calc(100vw - 16px);
    height: calc(100vh - 16px);
    margin: 8px auto;
  }

  .panel-content {
    padding: 20px 18px 18px;
  }

  .header-main {
    align-items: flex-start;
  }

  .header-icon {
    width: 58px;
    height: 58px;
    font-size: 22px;
  }

  .page-title {
    font-size: 30px;
  }

  .bookshelf-grid {
    grid-template-columns: 1fr;
  }

  .bookshelf-grid {
    padding: 0 16px 16px;
  }

  .book-card {
    min-height: 480px;
  }

  .header-actions {
    flex-direction: row;
    flex-wrap: nowrap;
    justify-content: space-between;
    gap: 8px;
    margin-top: 12px;
  }

  .action-btn {
    flex: 1;
    min-height: 44px;
    padding: 0 8px;
    justify-content: center;
    border-radius: 8px;
  }

  .action-btn span {
    display: none;
  }
  
  .action-btn i {
    font-size: 18px;
  }

  .banner-actions {
    flex-direction: row;
    width: 100%;
    gap: 8px;
    margin-top: 8px;
  }

  .banner-btn {
    flex: 1;
    justify-content: center;
    min-height: 36px;
    padding: 0 8px;
    border-radius: 6px;
    font-size: 12px;
  }

  .deco-line {
    width: 46px;
  }
}

/* ═══════════════════════════════════════════
   P5 波点转场动画 - 从右到左刷过
   ═══════════════════════════════════════════ */
.p5-wipe-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  pointer-events: none;
  animation: p5-overlay-dismiss 0.4s ease-out 1.8s forwards;
}

@keyframes p5-overlay-dismiss {
  0% { opacity: 1; }
  100% { opacity: 0; }
}

/* 波点层基础样式 */
.p5-wipe-layer {
  position: absolute;
  inset: 0;
  transform: translateX(100%);
  will-change: transform;
}

/* 第一层：深棕主色，最先出现 */
.p5-wipe-1 {
  animation: p5-wipe-slide 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94) 0s forwards;
}

/* 第二层：金色，略有延迟 */
.p5-wipe-2 {
  animation: p5-wipe-slide 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94) 0.12s forwards;
}

/* 第三层：浅色波点，最后出现并退出 */
.p5-wipe-3 {
  animation: p5-wipe-slide-exit 1.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) 0.24s forwards;
}

@keyframes p5-wipe-slide {
  0% {
    transform: translateX(100%);
  }
  45% {
    transform: translateX(0%);
  }
  65% {
    transform: translateX(0%);
  }
  100% {
    transform: translateX(-100%);
  }
}

@keyframes p5-wipe-slide-exit {
  0% {
    transform: translateX(100%);
  }
  35% {
    transform: translateX(0%);
  }
  55% {
    transform: translateX(0%);
  }
  100% {
    transform: translateX(-100%);
  }
}

/* 波点图案 */
.p5-dot-pattern {
  position: absolute;
  inset: 0;
  background-color: #2a1f0e;
  /* 圆润大波点 */
  background-image: radial-gradient(circle, rgba(212, 168, 83, 0.3) 8px, transparent 8px);
  background-size: 28px 28px;
}

.p5-dot-pattern.dot-alt {
  background-color: #d4a853;
  background-image: radial-gradient(circle, rgba(42, 31, 14, 0.25) 6px, transparent 6px);
  background-size: 22px 22px;
}

.p5-dot-pattern.dot-small {
  background-color: #e8dfd0;
  background-image: radial-gradient(circle, rgba(212, 168, 83, 0.4) 4px, transparent 4px);
  background-size: 16px 16px;
}

/* 中央过渡文字 */
.p5-wipe-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) rotate(-3deg);
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  opacity: 0;
  animation: p5-text-flash 1.2s ease 0.35s forwards;
  pointer-events: none;
}

@keyframes p5-text-flash {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) rotate(-3deg) scale(0.8);
  }
  20% {
    opacity: 1;
    transform: translate(-50%, -50%) rotate(-3deg) scale(1.05);
  }
  50% {
    opacity: 1;
    transform: translate(-50%, -50%) rotate(-3deg) scale(1);
  }
  80% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) rotate(-3deg) scale(0.95);
  }
}

.wipe-title {
  font-family: 'Arial Black', 'Impact', sans-serif;
  font-size: 72px;
  font-weight: 900;
  color: #fff;
  letter-spacing: 12px;
  text-shadow: 4px 4px 0 #2a1f0e, -2px -2px 0 #d4a853;
  background: #2a1f0e;
  padding: 8px 40px;
  border-radius: 40px;
  border: 4px solid #d4a853;
  box-shadow: 6px 6px 0 rgba(42,31,14,0.6);
}

.wipe-sub {
  font-family: 'Arial Black', sans-serif;
  font-size: 14px;
  font-weight: 900;
  color: #2a1f0e;
  letter-spacing: 4px;
  background: #d4a853;
  padding: 4px 20px;
  border-radius: 20px;
  border: 2px solid #2a1f0e;
  box-shadow: 3px 3px 0 #2a1f0e;
  transform: rotate(2deg);
}

/* ═══════════════════════════════════════════
   P5 退出动画 - 从左到右刷过（反向）
   ═══════════════════════════════════════════ */
.p5-exit-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  pointer-events: all;
  animation: p5-exit-hold 1.5s ease forwards;
}

@keyframes p5-exit-hold {
  0%, 90% { opacity: 1; }
  100% { opacity: 1; }
}

.p5-exit-layer {
  position: absolute;
  inset: 0;
  transform: translateX(-100%);
  will-change: transform;
}

/* 退出：从左侧滑入覆盖画面 */
.p5-exit-1 {
  animation: p5-exit-slide 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94) 0s forwards;
}

.p5-exit-2 {
  animation: p5-exit-slide 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94) 0.1s forwards;
}

.p5-exit-3 {
  animation: p5-exit-slide 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94) 0.2s forwards;
}

@keyframes p5-exit-slide {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(0%);
  }
}
</style>