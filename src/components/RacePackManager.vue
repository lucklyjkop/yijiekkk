<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div v-if="visible" class="race-pack-manager-overlay" @click.self="handleClose">
        <div class="race-pack-manager-modal">
          <div class="modal-header">
            <h3>
              <i class="fas fa-box-open"></i>
              种族包管理
            </h3>
            <button class="modal-close" @click="handleClose">
              <i class="fas fa-times"></i>
            </button>
          </div>

          <div class="modal-body">
            <div class="pack-list-column">
              <div class="section-header">
                <span class="section-title">种族包列表</span>
              </div>

              <div class="pack-list">
                <button
                  v-for="pack in racePacks"
                  :key="pack.id"
                  type="button"
                  class="pack-item"
                  :class="{ active: currentPackId === pack.id }"
                  @click="selectPack(pack)"
                >
                  <div class="pack-item-main">
                    <div class="pack-item-title">
                      <i :class="pack.isDefault ? 'fas fa-crown' : 'fas fa-folder'"></i>
                      <span>{{ pack.name }}</span>
                      <span v-if="pack.isDefault" class="default-badge">默认</span>
                    </div>
                    <div class="pack-item-desc">{{ pack.description || '暂无描述' }}</div>
                    <div class="pack-item-meta">
                      <span><i class="fas fa-users"></i> {{ pack.races?.length || 0 }} 个种族</span>
                    </div>
                  </div>
                  <div class="pack-item-actions" @click.stop>
                    <button
                      v-if="!pack.isDefault"
                      type="button"
                      class="mini-icon-btn"
                      title="导出"
                      @click="exportPack(pack)"
                    >
                      <i class="fas fa-download"></i>
                    </button>
                    <button
                      v-if="!pack.isDefault"
                      type="button"
                      class="mini-icon-btn danger"
                      title="删除"
                      @click="deletePack(pack.id)"
                    >
                      <i class="fas fa-trash"></i>
                    </button>
                  </div>
                </button>
              </div>

              <div class="create-pack-panel">
                <div class="section-header small">
                  <span class="section-title">新建种族包</span>
                </div>
                <input
                  v-model="newPackName"
                  type="text"
                  class="pack-input"
                  placeholder="种族包名称"
                  maxlength="24"
                />
                <input
                  v-model="newPackDescription"
                  type="text"
                  class="pack-input"
                  placeholder="描述（可选）"
                  maxlength="80"
                />
                <button
                  type="button"
                  class="primary-btn full-width"
                  :disabled="!newPackName.trim()"
                  @click="createNewPack"
                >
                  <i class="fas fa-plus"></i>
                  创建种族包
                </button>
              </div>
            </div>

            <div class="pack-editor-column">
              <template v-if="editingPack">
                <div class="editor-header">
                  <div class="editor-title-group">
                    <h4>{{ editingPack.name || '未命名种族包' }}</h4>
                    <p>可直接编辑包信息，并继续添加 / 编辑种族。</p>
                  </div>
                  <div class="editor-actions">
                    <button type="button" class="minor-btn" @click="openRaceEditor()">
                      <i class="fas fa-plus"></i>
                      添加种族
                    </button>
                    <button type="button" class="primary-btn" @click="savePackEdit">
                      <i class="fas fa-save"></i>
                      保存种族包
                    </button>
                  </div>
                </div>

                <div class="editor-form">
                  <label class="form-label">
                    <span>种族包名称</span>
                    <input v-model="editingPack.name" type="text" class="pack-input" maxlength="24" />
                  </label>

                  <label class="form-label">
                    <span>描述</span>
                    <textarea
                      v-model="editingPack.description"
                      class="pack-textarea"
                      rows="3"
                      placeholder="描述这个种族包的定位与风格"
                    ></textarea>
                  </label>
                </div>

                <div class="race-list-section">
                  <div class="section-header small">
                    <span class="section-title">种族列表 ({{ editingPack.races?.length || 0 }})</span>
                  </div>

                  <div v-if="editingPack.races?.length" class="race-list">
                    <div
                      v-for="race in editingPack.races"
                      :key="race.id"
                      class="race-item"
                    >
                      <div class="race-item-main">
                        <div class="race-item-title">
                          <i :class="race.icon || 'fas fa-user'"></i>
                          <span>{{ race.name || '未命名种族' }}</span>
                        </div>
                        <div class="race-item-desc">{{ race.description || '暂无描述' }}</div>
                        <div class="race-item-meta">
                          <span>消耗 {{ race.cost ?? 0 }} 点</span>
                          <span>经验倍率 {{ race.expMultiplier ?? 100 }}</span>
                        </div>
                      </div>
                      <div class="race-item-actions">
                        <button type="button" class="mini-icon-btn" @click="openRaceEditor(race)" title="编辑">
                          <i class="fas fa-edit"></i>
                        </button>
                        <button type="button" class="mini-icon-btn danger" @click="deleteRace(race.id)" title="删除">
                          <i class="fas fa-trash"></i>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div v-else class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <p>当前种族包还没有种族。</p>
                    <span>点击上方“添加种族”开始创建。</span>
                  </div>
                </div>
              </template>

              <div v-else class="empty-editor">
                <i class="fas fa-feather-alt"></i>
                <p>请选择一个种族包，或先在左侧新建种族包。</p>
              </div>
            </div>
          </div>

          <Transition name="modal-fade">
            <div v-if="showRaceEditor && editingRace" class="race-editor-overlay" @click.self="closeRaceEditor">
              <div class="race-editor-modal">
                <div class="modal-header nested">
                  <h3>
                    <i class="fas fa-user-plus"></i>
                    {{ editingRace.name ? '编辑种族' : '添加种族' }}
                  </h3>
                  <button class="modal-close" @click="closeRaceEditor">
                    <i class="fas fa-times"></i>
                  </button>
                </div>

                <div class="modal-body nested-body">
                  <div class="editor-form grid-two">
                    <label class="form-label">
                      <span>名称 *</span>
                      <input v-model="editingRace.name" type="text" class="pack-input" maxlength="16" />
                    </label>

                    <label class="form-label">
                      <span>英文名</span>
                      <input v-model="editingRace.nameEn" type="text" class="pack-input" maxlength="24" />
                    </label>

                    <label class="form-label">
                      <span>图标</span>
                      <input v-model="editingRace.icon" type="text" class="pack-input" placeholder="fas fa-user" />
                    </label>

                    <label class="form-label">
                      <span>消耗点数</span>
                      <input v-model.number="editingRace.cost" type="number" min="0" max="100" class="pack-input" />
                    </label>

                    <label class="form-label">
                      <span>基础 HP</span>
                      <input v-model.number="editingRace.baseHp" type="number" min="1" max="999" class="pack-input" />
                    </label>

                    <label class="form-label">
                      <span>基础 MP</span>
                      <input v-model.number="editingRace.baseMp" type="number" min="0" max="999" class="pack-input" />
                    </label>

                    <label class="form-label">
                      <span>经验倍率</span>
                      <input v-model.number="editingRace.expMultiplier" type="number" min="10" max="300" class="pack-input" />
                    </label>
                  </div>

                  <label class="form-label">
                    <span>描述</span>
                    <textarea v-model="editingRace.description" class="pack-textarea" rows="3"></textarea>
                  </label>

                  <label class="form-label">
                    <span>效果</span>
                    <textarea v-model="editingRace.effect" class="pack-textarea" rows="3"></textarea>
                  </label>

                  <label class="form-label">
                    <span>特性（JSON 数组）</span>
                    <textarea
                      v-model="editingRaceTraitsJson"
                      class="pack-textarea code"
                      rows="6"
                      placeholder='[{"name":"全能","type":"buff"}]'
                    ></textarea>
                  </label>

                  <label class="form-label">
                    <span>属性加成（JSON 对象）</span>
                    <textarea
                      v-model="editingRaceStatJson"
                      class="pack-textarea code"
                      rows="8"
                      placeholder='{"力量":0,"敏捷":0,"体质":0,"智力":0,"魅力":0,"法力":0}'
                    ></textarea>
                  </label>
                </div>

                <div class="modal-footer">
                  <button type="button" class="minor-btn" @click="closeRaceEditor">取消</button>
                  <button type="button" class="primary-btn" @click="saveRace">
                    <i class="fas fa-save"></i>
                    保存种族
                  </button>
                </div>
              </div>
            </div>
          </Transition>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import { useDialog } from '../composables/useDialog'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close'])

const store = useAppStore()
const dialog = useDialog()

const racePacks = ref([])
const currentPackId = ref(null)
const editingPack = ref(null)
const showRaceEditor = ref(false)
const editingRace = ref(null)
const editingRaceTraitsJson = ref('[]')
const editingRaceStatJson = ref('{\n  "力量": 0,\n  "敏捷": 0,\n  "体质": 0,\n  "智力": 0,\n  "魅力": 0,\n  "法力": 0\n}')

const newPackName = ref('')
const newPackDescription = ref('')

watch(
  () => props.visible,
  async (value) => {
    if (!value) return
    await loadRacePacks()
  },
  { immediate: true }
)

async function loadRacePacks() {
  racePacks.value = await store.getRacePacks()

  const savedPackId = await store.getCurrentRacePackId()
  if (savedPackId && racePacks.value.some(pack => pack.id === savedPackId)) {
    currentPackId.value = savedPackId
  } else {
    currentPackId.value = racePacks.value.find(pack => pack?.isDefault)?.id || racePacks.value[0]?.id || null
    if (currentPackId.value) {
      await store.setCurrentRacePackId(currentPackId.value)
    }
  }

  const currentPack = racePacks.value.find(pack => pack.id === currentPackId.value) || racePacks.value[0] || null
  editingPack.value = currentPack ? JSON.parse(JSON.stringify(currentPack)) : null
}

function getAgentState() {
  let activePanelId = 'manager.race.list'
  let activePanelLabel = '种族包管理'

  if (showRaceEditor.value && editingRace.value) {
    activePanelId = 'manager.race.edit_entry'
    activePanelLabel = editingRace.value?.name ? '编辑种族' : '添加种族'
  }

  const groups = [
    {
      label: '种族包列表',
      items: racePacks.value.slice(0, 12).map((pack) => ({
        id: pack.id,
        name: pack.name || '未命名种族包',
        description: pack.description || ''
      }))
    }
  ]

  if (editingPack.value) {
    groups.push({
      label: '当前编辑包',
      items: [
        {
          id: editingPack.value.id,
          name: editingPack.value.name || '未命名种族包',
          description: `${editingPack.value.races?.length || 0} 个种族`
        }
      ]
    })
  }

  return {
    activePanelId,
    activePanelLabel,
    currentPackId: currentPackId.value || '',
    currentPackName: editingPack.value?.name || '',
    groups
  }
}

async function openNavigationTargetForAgent(targetId = '') {
  const id = String(targetId || '').trim()

  if (!id || id === 'manager.race.list') {
    return '已打开种族包管理。'
  }

  if (id === 'manager.race.edit_entry') {
    if (!editingPack.value) {
      throw new Error('当前没有可编辑的种族包。')
    }
    openRaceEditor()
    return '已打开种族编辑弹窗。'
  }

  return '当前目标暂未接入种族包管理导航。'
}

defineExpose({
  getAgentState,
  openNavigationTargetForAgent
})

function handleClose() {
  soundManager.playClick()
  emit('close')
}

async function selectPack(pack) {
  soundManager.playClick()
  currentPackId.value = pack.id
  await store.setCurrentRacePackId(pack.id)
  editingPack.value = JSON.parse(JSON.stringify(pack))
}

async function createNewPack() {
  if (!newPackName.value.trim()) return

  const pack = {
    id: store.generateId(),
    name: newPackName.value.trim(),
    description: newPackDescription.value.trim(),
    isDefault: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    races: []
  }

  await store.saveRacePack(pack)
  currentPackId.value = pack.id
  await store.setCurrentRacePackId(pack.id)
  await loadRacePacks()
  newPackName.value = ''
  newPackDescription.value = ''
  soundManager.playConfirm()
}

async function deletePack(packId) {
  const pack = racePacks.value.find(item => item.id === packId)
  if (!pack || pack.isDefault) return

  const confirmed = await dialog.confirm(`确定要删除种族包「${pack.name}」吗？`)
  if (!confirmed) return

  await store.deleteRacePack(packId)

  if (currentPackId.value === packId) {
    currentPackId.value = null
  }

  await loadRacePacks()
  soundManager.playClick()
}

function exportPack(pack) {
  try {
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `race_pack_${pack.name || 'export'}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    soundManager.playSuccess()
  } catch (error) {
    console.error('[RacePackManager] 导出失败:', error)
    soundManager.playError()
  }
}

async function savePackEdit() {
  if (!editingPack.value) return
  editingPack.value.updatedAt = Date.now()
  await store.saveRacePack(editingPack.value)
  await loadRacePacks()
  soundManager.playConfirm()
}

function openRaceEditor(race = null) {
  if (race) {
    editingRace.value = JSON.parse(JSON.stringify(race))
  } else {
    editingRace.value = {
      id: store.generateId(),
      name: '',
      nameEn: '',
      icon: 'fas fa-user',
      cost: 0,
      description: '',
      effect: '',
      traits: [],
      statBonuses: {
        力量: 0,
        敏捷: 0,
        体质: 0,
        智力: 0,
        魅力: 0,
        法力: 0
      },
      expMultiplier: 100,
      baseHp: 60,
      baseMp: 20,
      isCustom: true
    }
  }

  editingRaceTraitsJson.value = JSON.stringify(editingRace.value.traits || [], null, 2)
  editingRaceStatJson.value = JSON.stringify(editingRace.value.statBonuses || {
    力量: 0,
    敏捷: 0,
    体质: 0,
    智力: 0,
    魅力: 0,
    法力: 0
  }, null, 2)
  showRaceEditor.value = true
  soundManager.playClick()
}

function closeRaceEditor() {
  showRaceEditor.value = false
  editingRace.value = null
}

function parseRaceEditorJson(value, fallback) {
  if (!value.trim()) return fallback
  const parsed = JSON.parse(value)
  return parsed
}

function saveRace() {
  if (!editingPack.value || !editingRace.value?.name?.trim()) {
    soundManager.playError()
    return
  }

  try {
    editingRace.value.traits = parseRaceEditorJson(editingRaceTraitsJson.value, [])
    editingRace.value.statBonuses = parseRaceEditorJson(editingRaceStatJson.value, {
      力量: 0,
      敏捷: 0,
      体质: 0,
      智力: 0,
      魅力: 0,
      法力: 0
    })

    const index = editingPack.value.races.findIndex(item => item.id === editingRace.value.id)
    if (index >= 0) {
      editingPack.value.races[index] = JSON.parse(JSON.stringify(editingRace.value))
    } else {
      editingPack.value.races.push(JSON.parse(JSON.stringify(editingRace.value)))
    }

    closeRaceEditor()
    soundManager.playConfirm()
  } catch (error) {
    console.error('[RacePackManager] 种族 JSON 解析失败:', error)
    soundManager.playError()
  }
}

function deleteRace(raceId) {
  if (!editingPack.value) return
  editingPack.value.races = editingPack.value.races.filter(item => item.id !== raceId)
  soundManager.playClick()
}
</script>

<style scoped>
.race-pack-manager-overlay {
  position: fixed;
  inset: 0;
  z-index: 250;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 24px;
  background: rgba(10, 10, 18, 0.7);
  backdrop-filter: blur(10px);
}

.race-pack-manager-modal,
.race-editor-modal {
  width: min(1200px, 96vw);
  max-height: 92vh;
  overflow: hidden;
  border-radius: 24px;
  background: linear-gradient(180deg, rgba(26, 22, 18, 0.98), rgba(42, 34, 25, 0.96));
  border: 1px solid rgba(212, 168, 83, 0.28);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
  color: #f3e7cf;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 22px;
  border-bottom: 1px solid rgba(212, 168, 83, 0.14);
}

.modal-header h3 {
  margin: 0;
  font-size: 22px;
  display: flex;
  align-items: center;
  gap: 10px;
  color: #f3d79c;
}

.modal-header.nested h3 {
  font-size: 18px;
}

.modal-close {
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  color: #f2d497;
  cursor: pointer;
}

.modal-body {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  gap: 18px;
  min-height: 0;
  max-height: calc(92vh - 82px);
  padding: 18px;
  overflow-x: hidden;
}

.pack-list-column,
.pack-editor-column {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.pack-list,
.race-list,
.nested-body {
  overflow-y: auto;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.section-header.small {
  margin-bottom: 10px;
}

.section-title {
  font-size: 14px;
  color: #f1d39a;
  letter-spacing: 1px;
}

.pack-item,
.session-btn {
  width: 100%;
}

.pack-item,
.race-item,
.create-pack-panel,
.editor-form,
.empty-editor,
.empty-state {
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(212, 168, 83, 0.12);
}

.pack-item,
.race-item {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 14px;
  margin-bottom: 10px;
  text-align: left;
  color: inherit;
  cursor: pointer;
}

.pack-item.active {
  border-color: rgba(212, 168, 83, 0.42);
  box-shadow: 0 0 0 1px rgba(212, 168, 83, 0.14) inset;
}

.pack-item-main,
.race-item-main {
  flex: 1;
  min-width: 0;
}

.pack-item-title,
.race-item-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 700;
  color: #f8e9c0;
}

.pack-item-desc,
.race-item-desc {
  margin-top: 6px;
  font-size: 12px;
  color: rgba(243, 231, 207, 0.72);
  line-height: 1.6;
}

.pack-item-meta,
.race-item-meta {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 11px;
  color: rgba(212, 168, 83, 0.82);
}

.pack-item-actions,
.race-item-actions,
.editor-actions,
.toolbar-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.default-badge {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(212, 168, 83, 0.18);
  color: #f1d39a;
  font-size: 10px;
}

.mini-icon-btn,
.primary-btn,
.minor-btn {
  border: none;
  cursor: pointer;
}

.mini-icon-btn {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.08);
  color: #f1d39a;
}

.mini-icon-btn.danger {
  color: #f08a7c;
}

.primary-btn,
.minor-btn {
  min-height: 40px;
  padding: 0 14px;
  border-radius: 14px;
}

.primary-btn {
  background: linear-gradient(180deg, rgba(212, 168, 83, 0.92), rgba(174, 127, 45, 0.94));
  color: #fff;
}

.minor-btn {
  background: rgba(255, 255, 255, 0.08);
  color: #f3e7cf;
}

.full-width {
  width: 100%;
}

.create-pack-panel,
.empty-editor,
.empty-state {
  padding: 14px;
}

.empty-editor,
.empty-state {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  justify-content: center;
  min-height: 180px;
  color: rgba(243, 231, 207, 0.72);
  text-align: center;
}

.editor-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
}

.editor-title-group h4 {
  margin: 0;
  font-size: 18px;
  color: #f6dfb2;
}

.editor-title-group p {
  margin: 6px 0 0;
  font-size: 12px;
  color: rgba(243, 231, 207, 0.72);
}

.editor-form {
  padding: 14px;
}

.editor-form.grid-two {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.form-label {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 12px;
  color: #f0d9af;
}

.pack-input,
.pack-textarea {
  width: 100%;
  border-radius: 14px;
  border: 1px solid rgba(212, 168, 83, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #f3e7cf;
  padding: 12px 14px;
}

.pack-textarea {
  resize: vertical;
}

.pack-textarea.code {
  font-family: Consolas, 'Courier New', monospace;
}

.race-list-section {
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.race-editor-overlay {
  position: fixed;
  inset: 0;
  z-index: 260;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 24px;
  background: rgba(8, 8, 14, 0.72);
  backdrop-filter: blur(8px);
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 16px 22px 22px;
  border-top: 1px solid rgba(212, 168, 83, 0.14);
}

.nested-body {
  max-height: calc(92vh - 170px);
  padding: 16px 22px 0;
}

.modal-body::-webkit-scrollbar {
  width: 8px;
}

.modal-body::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.04);
  border-radius: 999px;
}

.modal-body::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.42);
  border-radius: 999px;
}

.modal-body::-webkit-scrollbar-thumb:hover {
  background: rgba(212, 168, 83, 0.58);
}

@media (max-width: 900px) {
  .modal-body {
    grid-template-columns: 1fr;
    max-height: calc(92vh - 82px);
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
    scrollbar-color: rgba(212, 168, 83, 0.42) rgba(255, 255, 255, 0.04);
    scrollbar-gutter: stable;
  }

  .editor-header,
  .editor-actions,
  .modal-footer {
    flex-direction: column;
    align-items: stretch;
  }

  .editor-form.grid-two {
    grid-template-columns: 1fr;
  }
}
</style>