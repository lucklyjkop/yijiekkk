<template>
  <Teleport to="body">
    <div v-if="visible" class="era-pack-modal-overlay" @click.self="handleClose">
      <div class="era-pack-modal">
        <!-- 标题栏 -->
        <div class="modal-header">
          <h3>
            <i class="fas fa-clock"></i>
            时代表管理
          </h3>
          <button class="close-btn" @click="handleClose">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <!-- 主要内容区 -->
        <div class="modal-body">
          <!-- 时代表列表 -->
          <div class="pack-list-section">
            <div class="section-header">
              <span class="section-title">时代表列表</span>
              <div class="header-actions">
                <button class="action-btn create-btn" @click="showCreatePackModal = true">
                  <i class="fas fa-plus"></i>
                  <span>新建时代表</span>
                </button>
                <button class="action-btn import-btn" @click="triggerImport">
                  <i class="fas fa-file-import"></i>
                  <span>导入</span>
                </button>
                <input 
                  ref="importInputRef" 
                  type="file" 
                  accept=".json" 
                  style="display: none" 
                  @change="handleImportFile"
                />
              </div>
            </div>

            <div class="pack-list">
              <div 
                v-for="pack in eraPacks" 
                :key="pack.id" 
                class="pack-item"
                :class="{ 'active': currentPackId === pack.id }"
                @click="selectPack(pack)"
              >
                <div class="pack-info">
                  <div class="pack-name">
                    <i class="fas fa-hourglass-half"></i>
                    {{ pack.name }}
                    <span v-if="pack.isDefault" class="default-badge">默认</span>
                  </div>
                  <div class="pack-desc">{{ pack.description || '暂无描述' }}</div>
                  <div class="pack-meta">
                    <span><i class="fas fa-layer-group"></i> {{ pack.eras?.length || 0 }} 个时代</span>
                    <span v-if="pack.eras && getPackEraTypes(pack).length > 0" class="pack-types">
                      <span
                        v-for="typeInfo in getPackEraTypes(pack).slice(0, 3)"
                        :key="typeInfo.type"
                        class="type-chip"
                        :style="{ '--chip-color': typeInfo.color }"
                      >
                        {{ typeInfo.type }}({{ typeInfo.count }})
                      </span>
                      <span v-if="getPackEraTypes(pack).length > 3" class="type-more">
                        +{{ getPackEraTypes(pack).length - 3 }}
                      </span>
                    </span>
                  </div>
                </div>
                <div class="pack-actions" v-if="!pack.isDefault">
                  <button class="icon-btn edit-btn" @click.stop="startEditPack(pack)" title="编辑">
                    <i class="fas fa-edit"></i>
                  </button>
                  <button class="icon-btn export-btn" @click.stop="exportPack(pack)" title="导出">
                    <i class="fas fa-file-export"></i>
                  </button>
                  <button class="icon-btn delete-btn" @click.stop="confirmDeletePack(pack)" title="删除">
                    <i class="fas fa-trash"></i>
                  </button>
                </div>
                <div class="pack-actions" v-else>
                  <button class="icon-btn" disabled title="默认包不可操作">
                    <i class="fas fa-lock"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- 时代编辑区 -->
          <div class="era-editor-section" v-if="editingPack">
            <!-- 可滚动的编辑内容区 -->
            <div class="editor-scrollable">
              <div class="section-header">
                <span class="section-title">
                  <i class="fas fa-edit"></i>
                  编辑: {{ editingPack.name }}
                </span>
                <div class="header-actions">
                  <button class="action-btn ai-btn" @click="showAIGenerateModal = true">
                    <i class="fas fa-magic"></i>
                    <span>AI生成时代</span>
                  </button>
                  <button class="action-btn add-era-btn" @click="openAddEraModal" v-if="!editingPack.isDefault">
                    <i class="fas fa-plus"></i>
                    <span>添加时代</span>
                  </button>
                </div>
              </div>

              <!-- 时代表信息编辑 -->
              <div class="pack-info-form">
                <div class="form-row">
                  <label>时代表名称</label>
                  <input
                    type="text"
                    v-model="editingPack.name"
                    placeholder="输入时代表名称"
                    :disabled="editingPack.isDefault"
                  />
                </div>
                <div class="form-row">
                  <label>描述</label>
                  <textarea
                    v-model="editingPack.description"
                    placeholder="输入时代表描述"
                    rows="2"
                    :disabled="editingPack.isDefault"
                  ></textarea>
                </div>
              </div>

              <!-- 时代类型筛选 -->
              <div class="era-filter">
                <button
                  class="filter-btn"
                  :class="{ active: eraTypeFilter === 'all' }"
                  @click="eraTypeFilter = 'all'"
                >
                  全部 ({{ editingPack.eras?.length || 0 }})
                </button>
                <button
                  v-for="typeInfo in uniqueEraTypes"
                  :key="typeInfo.type"
                  class="filter-btn dynamic-type"
                  :class="{ active: eraTypeFilter === typeInfo.type }"
                  :style="{ '--type-color': typeInfo.color }"
                  @click="eraTypeFilter = typeInfo.type"
                >
                  {{ typeInfo.type }} ({{ typeInfo.count }})
                </button>
              </div>

              <!-- 时代列表 -->
              <div class="eras-list">
                <div class="list-header">
                  <span>时代列表 ({{ filteredEras.length }})</span>
                </div>
                <div class="eras-container">
                  <div
                    v-for="(era, index) in filteredEras"
                    :key="era.id"
                    class="era-item"
                    :style="{ '--era-color': era.typeColor || getDefaultTypeColor(era.type) }"
                  >
                    <div class="era-icon" :style="{ background: `${era.typeColor || getDefaultTypeColor(era.type)}20`, color: era.typeColor || getDefaultTypeColor(era.type) }">
                      <i :class="era.icon || 'fas fa-clock'"></i>
                    </div>
                    <div class="era-info">
                      <div class="era-name">
                        {{ era.name }}
                        <span class="era-type-badge" :style="{ background: `${era.typeColor || getDefaultTypeColor(era.type)}20`, color: era.typeColor || getDefaultTypeColor(era.type), borderColor: `${era.typeColor || getDefaultTypeColor(era.type)}50` }">{{ era.typeName || era.type }}</span>
                      </div>
                      <div class="era-name-en">{{ era.nameEn }}</div>
                      <div class="era-brief">{{ era.brief }}</div>
                      <div class="era-traits">
                        <span v-for="trait in (era.traits || []).slice(0, 3)" :key="trait" class="era-trait" :style="{ color: era.typeColor || getDefaultTypeColor(era.type), borderColor: `${era.typeColor || getDefaultTypeColor(era.type)}50` }">
                          {{ trait }}
                        </span>
                      </div>
                    </div>
                    <div class="era-actions" v-if="!editingPack.isDefault">
                      <button class="icon-btn" @click="editEra(era, index)" title="编辑">
                        <i class="fas fa-edit"></i>
                      </button>
                      <button class="icon-btn delete-btn" @click="deleteEra(era.id)" title="删除">
                        <i class="fas fa-trash"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 保存按钮 - 固定在底部 -->
            <div class="editor-actions-fixed" v-if="!editingPack.isDefault">
              <button class="save-btn" @click="saveEditingPack">
                <i class="fas fa-save"></i>
                <span>保存时代表</span>
              </button>
            </div>
          </div>

          <!-- 空状态 -->
          <div class="empty-editor" v-else>
            <div class="empty-icon">
              <i class="fas fa-hourglass-half"></i>
            </div>
            <p>选择一个时代表进行编辑</p>
            <p class="empty-hint">或创建新的时代表开始自定义时代</p>
          </div>
        </div>

        <!-- 底部操作栏 -->
        <div class="modal-footer">
          <button class="cancel-btn" @click="handleClose">
            <i class="fas fa-times"></i>
            <span>关闭</span>
          </button>
          <button class="confirm-btn" @click="confirmSelection" :disabled="!currentPackId">
            <i class="fas fa-check"></i>
            <span>确认选择</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 创建时代表弹窗 -->
    <div v-if="showCreatePackModal" class="sub-modal-overlay" @click.self="showCreatePackModal = false">
      <div class="sub-modal">
        <div class="sub-modal-header">
          <h4><i class="fas fa-plus"></i> 创建新时代表</h4>
          <button class="close-btn" @click="showCreatePackModal = false">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="sub-modal-body">
          <div class="form-row">
            <label>时代表名称 *</label>
            <input type="text" v-model="newPackForm.name" placeholder="输入时代表名称" />
          </div>
          <div class="form-row">
            <label>描述</label>
            <textarea v-model="newPackForm.description" placeholder="输入描述（可选）" rows="3"></textarea>
          </div>
        </div>
        <div class="sub-modal-footer">
          <button class="cancel-btn" @click="showCreatePackModal = false">取消</button>
          <button class="confirm-btn" @click="createNewPack" :disabled="!newPackForm.name">创建</button>
        </div>
      </div>
    </div>

    <!-- 添加/编辑时代弹窗 -->
    <div v-if="showAddEraModal" class="sub-modal-overlay" @click.self="closeEraModal">
      <div class="sub-modal large">
        <div class="sub-modal-header">
          <h4><i class="fas fa-clock"></i> {{ editingEraIndex >= 0 ? '编辑时代' : '添加新时代' }}</h4>
          <button class="close-btn" @click="closeEraModal">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="sub-modal-body">
          <div class="form-row">
            <label>时代名称 *</label>
            <input type="text" v-model="eraForm.name" placeholder="输入时代名称" />
          </div>
          <div class="form-row">
            <label>英文名称</label>
            <input type="text" v-model="eraForm.nameEn" placeholder="如：DARK AGE" />
          </div>
          <div class="form-row">
            <label>时期类型 *</label>
            <input type="text" v-model="eraForm.type" placeholder="如：低魔期、远古纪元、蒸汽时代..." />
            <div class="form-hint">可以自定义任何时期类型，如：远古纪元、蒸汽时代、魔法盛世等</div>
          </div>
          <div class="form-row">
            <label>时期类型颜色</label>
            <div class="color-picker-row">
              <input type="color" v-model="eraForm.typeColor" class="color-input" />
              <input type="text" v-model="eraForm.typeColor" placeholder="#6b9bd1" class="color-text" />
            </div>
            <div class="form-hint">用于在界面上区分不同时期类型</div>
          </div>
          <div class="form-row">
            <label>图标 (FontAwesome类名)</label>
            <input type="text" v-model="eraForm.icon" placeholder="如：fas fa-moon" />
          </div>
          <div class="form-row">
            <label>简短描述 *</label>
            <input type="text" v-model="eraForm.brief" placeholder="一句话描述，如：魔力枯竭，文明衰退" />
          </div>
          <div class="form-row">
            <label>详细描述</label>
            <textarea v-model="eraForm.description" placeholder="详细的时代背景描述" rows="4"></textarea>
          </div>
          <div class="form-row">
            <label>时代效果</label>
            <textarea v-model="eraForm.effect" placeholder="描述这个时代对角色的影响" rows="2"></textarea>
          </div>
          <div class="form-row">
            <label>特征标签 (用逗号分隔)</label>
            <input type="text" v-model="eraForm.traitsText" placeholder="如：魔力枯竭, 文明衰退, 生存艰难" />
          </div>
        </div>
        <div class="sub-modal-footer">
          <button class="cancel-btn" @click="closeEraModal">取消</button>
          <button class="confirm-btn" @click="saveEra" :disabled="!eraForm.name || !eraForm.type || !eraForm.brief">
            {{ editingEraIndex >= 0 ? '保存' : '添加' }}
          </button>
        </div>
      </div>
    </div>

    <!-- AI生成时代弹窗 -->
    <div v-if="showAIGenerateModal" class="sub-modal-overlay" @click.self="showAIGenerateModal = false">
      <div class="sub-modal large">
        <div class="sub-modal-header">
          <h4><i class="fas fa-magic"></i> AI生成时代</h4>
          <button class="close-btn" @click="showAIGenerateModal = false">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="sub-modal-body">
          <div class="form-row">
            <label>世界观/主题 *</label>
            <input 
              type="text" 
              v-model="aiGenerateForm.theme" 
              placeholder="例如：中世纪奇幻、蒸汽朋克、仙侠世界..."
            />
          </div>
          <div class="form-row">
            <label>详细描述</label>
            <textarea 
              v-model="aiGenerateForm.description" 
              placeholder="描述你想要的时代特点，例如：一个魔法与科技并存的世界，不同时期魔法的繁盛程度不同..."
              rows="4"
            ></textarea>
          </div>
          <div class="form-row">
            <label>生成数量</label>
            <input
              type="number"
              v-model.number="aiGenerateForm.count"
              min="1"
              max="20"
              placeholder="3-12"
            />
            <div class="form-hint">AI会根据主题自动设计合适的时期类型和具体时代</div>
          </div>
          <div class="ai-warning" v-if="!hasApiConfig">
            <i class="fas fa-exclamation-triangle"></i>
            <span>请先在设置中配置API才能使用AI生成功能</span>
          </div>
        </div>
        <div class="sub-modal-footer">
          <button class="cancel-btn" @click="showAIGenerateModal = false">取消</button>
          <button 
            class="confirm-btn ai-generate-btn" 
            @click="generateErasWithAI" 
            :disabled="!aiGenerateForm.theme || !hasApiConfig || isGenerating"
          >
            <i class="fas fa-magic" :class="{ 'fa-spin': isGenerating }"></i>
            <span>{{ isGenerating ? '生成中...' : '开始生成' }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 删除确认弹窗 -->
    <div v-if="showDeleteConfirm" class="sub-modal-overlay" @click.self="showDeleteConfirm = false">
      <div class="sub-modal small">
        <div class="sub-modal-header">
          <h4><i class="fas fa-exclamation-triangle"></i> 确认删除</h4>
        </div>
        <div class="sub-modal-body">
          <p>确定要删除时代表 "{{ packToDelete?.name }}" 吗？</p>
          <p class="delete-warning">此操作不可撤销！</p>
        </div>
        <div class="sub-modal-footer">
          <button class="cancel-btn" @click="showDeleteConfirm = false">取消</button>
          <button class="delete-confirm-btn" @click="deletePack">确认删除</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import { useDialog } from '../composables/useDialog'
import { useApi } from '../composables/useApi'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'select'])

const store = useAppStore()
const dialog = useDialog()
const { callAI } = useApi()

// 状态
const eraPacks = ref([])
const currentPackId = ref(null)
const editingPack = ref(null)
const isGenerating = ref(false)
const eraTypeFilter = ref('all')

// 弹窗状态
const showCreatePackModal = ref(false)
const showAddEraModal = ref(false)
const showAIGenerateModal = ref(false)
const showDeleteConfirm = ref(false)
const packToDelete = ref(null)

// 导入相关
const importInputRef = ref(null)

// 表单数据
const newPackForm = ref({
  name: '',
  description: ''
})

const eraForm = ref({
  id: '',
  name: '',
  nameEn: '',
  icon: 'fas fa-clock',
  type: '',
  typeColor: '#d4a853',
  brief: '',
  description: '',
  effect: '',
  traitsText: ''
})
const editingEraIndex = ref(-1)

const aiGenerateForm = ref({
  theme: '',
  description: '',
  count: 6
})

// 计算属性
const hasApiConfig = computed(() => {
  const api = store.currentApiConfig
  return api && api.key && api.model
})

const filteredEras = computed(() => {
  if (!editingPack.value?.eras) return []
  if (eraTypeFilter.value === 'all') return editingPack.value.eras
  return editingPack.value.eras.filter(e => e.type === eraTypeFilter.value || e.typeName === eraTypeFilter.value)
})

// 获取唯一的时期类型列表
const uniqueEraTypes = computed(() => {
  if (!editingPack.value?.eras) return []
  const typeMap = new Map()
  editingPack.value.eras.forEach(era => {
    const typeName = era.typeName || era.type
    if (typeName && !typeMap.has(typeName)) {
      typeMap.set(typeName, {
        type: typeName,
        color: era.typeColor || getDefaultTypeColor(era.type),
        count: 1
      })
    } else if (typeName) {
      typeMap.get(typeName).count++
    }
  })
  return Array.from(typeMap.values())
})

// 根据旧版类型获取默认颜色（兼容旧数据）
function getDefaultTypeColor(type) {
  switch (type) {
    case 'low-magic': return '#6b9bd1'
    case 'mid-magic': return '#7dd87d'
    case 'high-magic': return '#e07be0'
    default: return '#d4a853'
  }
}

// 默认时代表数据
const defaultEraPack = {
  id: 'default_era_pack',
  name: '异界转生录时代表',
  description: '默认时代表 - 包含12个不同特色的时代（低魔期/中魔期/高魔期各4个）',
  isDefault: true,
  eras: [
    // 低魔期 (4个)
    {
      id: 'era_dark_age',
      name: '黑暗纪元',
      nameEn: 'DARK AGE',
      icon: 'fas fa-moon',
      type: 'low-magic',
      typeName: '低魔期',
      brief: '魔力枯竭，文明衰退',
      description: '这是一个魔力几乎完全枯竭的时代。古老的魔法阵不再运转，曾经繁荣的魔法文明只剩下断壁残垣。人们依靠原始的工具和技艺艰难求生，魔法成为了传说中的神话。',
      effect: '魔法使用极为困难，但物理技能和生存技能获得加成。魔法物品极其稀有且珍贵。',
      traits: ['魔力枯竭', '文明衰退', '生存艰难', '魔法稀有']
    },
    {
      id: 'era_iron_dawn',
      name: '铁血黎明',
      nameEn: 'IRON DAWN',
      icon: 'fas fa-hammer',
      type: 'low-magic',
      typeName: '低魔期',
      brief: '工业萌芽，钢铁时代',
      description: '魔力虽然稀薄，但人类凭借智慧开启了另一条道路。巨大的炼铁炉日夜不息，蒸汽机器开始取代人力。这是一个用钢铁和齿轮创造奇迹的时代。',
      effect: '工程和锻造技能大幅提升，可以制作精密的机械装置。魔法被蒸汽科技所取代。',
      traits: ['蒸汽动力', '机械文明', '工业革命', '科技萌芽']
    },
    {
      id: 'era_twilight',
      name: '薄暮时分',
      nameEn: 'TWILIGHT ERA',
      icon: 'fas fa-sun',
      type: 'low-magic',
      typeName: '低魔期',
      brief: '魔力衰退，旧日黄昏',
      description: '曾经辉煌的魔法文明正在缓慢消逝。魔力如同夕阳般渐渐暗淡，老一辈的法师们竭力维护着最后的魔法传承，但新生代中能够感知魔力的人越来越少。',
      effect: '魔法虽然衰弱但仍可使用，古老的魔法知识和遗迹中可能藏有强大的力量。',
      traits: ['文明转型', '魔法遗产', '传承断裂', '智慧延续']
    },
    {
      id: 'era_sealed',
      name: '封印之世',
      nameEn: 'SEALED WORLD',
      icon: 'fas fa-lock',
      type: 'low-magic',
      typeName: '低魔期',
      brief: '魔法禁止，秩序统治',
      description: '为了结束魔法带来的战乱，世界各国联合起来封印了所有魔力节点。魔法被视为禁忌，魔法师被猎杀。在铁与血的秩序下，人们过着没有魔法的平静生活。',
      effect: '公开使用魔法将招来猎杀，但暗中仍有魔法传承者。非魔法战斗技能获得显著提升。',
      traits: ['魔法禁令', '秩序社会', '地下传承', '世俗权力']
    },
    // 中魔期 (4个)
    {
      id: 'era_awakening',
      name: '觉醒之时',
      nameEn: 'AWAKENING',
      icon: 'fas fa-eye',
      type: 'mid-magic',
      typeName: '中魔期',
      brief: '魔力复苏，百家争鸣',
      description: '沉睡千年的魔力开始苏醒，越来越多的人觉醒了魔法天赋。各种魔法流派如雨后春笋般涌现，学院、公会、教团争相招募新人。这是一个充满机遇的时代。',
      effect: '学习魔法更加容易，各种魔法流派可供选择。但魔法力量整体处于较低水平。',
      traits: ['魔力复苏', '百家争鸣', '机遇遍地', '竞争激烈']
    },
    {
      id: 'era_balance',
      name: '均衡之世',
      nameEn: 'EQUILIBRIUM',
      icon: 'fas fa-balance-scale',
      type: 'mid-magic',
      typeName: '中魔期',
      brief: '魔武并重，和平共处',
      description: '魔法与武技达到了完美的平衡。剑士与法师相互尊重，魔法骑士成为时代的宠儿。战争虽然存在，但各国都遵守着不使用毁灭性魔法的协定。',
      effect: '魔法和物理战斗都可以正常发展，可以尝试魔武双修的道路。',
      traits: ['魔武平衡', '和平协定', '多元发展', '稳定秩序']
    },
    {
      id: 'era_exploration',
      name: '探索纪元',
      nameEn: 'EXPLORATION',
      icon: 'fas fa-compass',
      type: 'mid-magic',
      typeName: '中魔期',
      brief: '大航海时代，魔法引航',
      description: '凭借魔法指南针和风元素魔法，冒险家们开始探索未知的海域和大陆。新发现的魔法材料和古老遗迹吸引着无数人踏上征途。这是冒险者的黄金时代。',
      effect: '探索和发现技能获得加成，可能发现稀有的魔法材料和遗迹。',
      traits: ['航海探险', '遗迹发现', '冒险精神', '未知世界']
    },
    {
      id: 'era_commerce',
      name: '商贸盛世',
      nameEn: 'GOLDEN TRADE',
      icon: 'fas fa-coins',
      type: 'mid-magic',
      typeName: '中魔期',
      brief: '魔法商业，繁荣发展',
      description: '魔法与商业完美结合，传送阵连接各大城市，魔法物品成为日常商品。商会的影响力甚至超过了部分国家。金币在这个时代拥有至高的力量。',
      effect: '商业和交易技能获得加成，更容易获得金钱和魔法物品，但一切都需要代价。',
      traits: ['商贸繁荣', '魔法商品', '财富至上', '商会势力']
    },
    // 高魔期 (4个)
    {
      id: 'era_glory',
      name: '荣光时代',
      nameEn: 'GLORY AGE',
      icon: 'fas fa-crown',
      type: 'high-magic',
      typeName: '高魔期',
      brief: '魔法鼎盛，文明巅峰',
      description: '这是魔法文明的黄金时代。浮空城点缀天际，魔法塔遍布大陆。高阶法师们能够呼风唤雨、移山填海。每个人都或多或少拥有魔法天赋。',
      effect: '魔法学习速度大幅提升，可以接触到高阶魔法。但竞争也异常激烈。',
      traits: ['魔法鼎盛', '文明巅峰', '人人魔法', '激烈竞争']
    },
    {
      id: 'era_divine',
      name: '神圣纪元',
      nameEn: 'DIVINE ERA',
      icon: 'fas fa-church',
      type: 'high-magic',
      typeName: '高魔期',
      brief: '神降世间，信仰为力',
      description: '众神在这个时代频繁显现神迹，神殿遍布各地。信仰的力量可以转化为神圣魔法，虔诚的信徒能够获得神明的祝福。神官和圣骑士是这个时代的主角。',
      effect: '神圣魔法和信仰之力极为强大，选择信仰可以获得神明的庇护和力量。',
      traits: ['神迹显现', '信仰为力', '神殿遍布', '圣光普照']
    },
    {
      id: 'era_chaos',
      name: '混沌时代',
      nameEn: 'CHAOS ERA',
      icon: 'fas fa-fire-alt',
      type: 'high-magic',
      typeName: '高魔期',
      brief: '魔力失控，群雄逐鹿',
      description: '过于充沛的魔力开始失控，魔潮频繁爆发，魔兽泛滥成灾。各大势力为了争夺魔力资源大打出手，强者为尊的法则在这个时代体现得淋漓尽致。',
      effect: '可以快速获得强大力量，但危险无处不在。战斗技能和生存能力至关重要。',
      traits: ['魔力失控', '群雄逐鹿', '危机四伏', '强者为尊']
    },
    {
      id: 'era_apocalypse',
      name: '末世黄昏',
      nameEn: 'APOCALYPSE',
      icon: 'fas fa-meteor',
      type: 'high-magic',
      typeName: '高魔期',
      brief: '毁灭将至，最后辉煌',
      description: '预言中的末日即将降临，外位面的入侵者已经撕开了世界的裂缝。英雄们正在进行最后的抵抗，每个人都可能成为拯救世界的关键。这是最好的时代，也是最坏的时代。',
      effect: '可以获得极其强大的力量和史诗级任务，但生存的难度也是最高的。',
      traits: ['末日预言', '英雄时代', '最终决战', '命运抉择']
    }
  ]
}

// 获取时代包的时期类型统计
function getPackEraTypes(pack) {
  if (!pack?.eras) return []
  const typeMap = new Map()
  pack.eras.forEach(era => {
    const typeName = era.typeName || era.type
    if (typeName && !typeMap.has(typeName)) {
      typeMap.set(typeName, {
        type: typeName,
        color: era.typeColor || getDefaultTypeColor(era.type),
        count: 1
      })
    } else if (typeName) {
      typeMap.get(typeName).count++
    }
  })
  return Array.from(typeMap.values())
}

// 方法
async function loadEraPacks() {
  try {
    const packs = await store.getEraPacks()
    
    // 确保默认时代表存在于列表中
    const hasDefault = packs.some(p => p.id === 'default_era_pack')
    if (!hasDefault) {
      // 尝试保存默认时代表到数据库
      try {
        await store.saveEraPack(defaultEraPack)
      } catch (e) {
        console.warn('保存默认时代表到数据库失败:', e)
      }
      packs.unshift(defaultEraPack)
    }
    
    eraPacks.value = packs.sort((a, b) => {
      if (a.isDefault) return -1
      if (b.isDefault) return 1
      return (b.createdAt || 0) - (a.createdAt || 0)
    })
    
    // 加载当前选中的时代表ID
    try {
      const savedPackId = await store.getCurrentEraPackId()
      if (savedPackId && packs.some(p => p.id === savedPackId)) {
        currentPackId.value = savedPackId
      } else {
        currentPackId.value = 'default_era_pack'
      }
    } catch (e) {
      console.warn('获取当前时代表ID失败:', e)
      currentPackId.value = 'default_era_pack'
    }
  } catch (e) {
    console.error('加载时代表失败:', e)
    // 即使加载失败，也显示默认时代表
    eraPacks.value = [defaultEraPack]
    currentPackId.value = 'default_era_pack'
  }
}

function getAgentState() {
  let activePanelId = 'manager.era.list'
  let activePanelLabel = '时代表管理'

  if (showCreatePackModal.value) {
    activePanelId = 'manager.era.create_pack'
    activePanelLabel = '创建时代表'
  } else if (showAddEraModal.value) {
    activePanelId = 'manager.era.edit_entry'
    activePanelLabel = editingEraIndex.value >= 0 ? '编辑时代条目' : '添加时代条目'
  } else if (showAIGenerateModal.value) {
    activePanelId = 'manager.era.ai_generate'
    activePanelLabel = 'AI生成时代'
  } else if (showDeleteConfirm.value) {
    activePanelId = 'manager.era.delete_confirm'
    activePanelLabel = '删除时代表确认'
  }

  const groups = [
    {
      label: '时代表列表',
      items: eraPacks.value.slice(0, 12).map((pack) => ({
        id: pack.id,
        name: pack.name || '未命名时代表',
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
          name: editingPack.value.name || '未命名时代表',
          description: `${editingPack.value.eras?.length || 0} 个时代条目`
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

  if (!id || id === 'manager.era.list') {
    return '已打开时代表管理。'
  }

  if (id === 'manager.era.create_pack') {
    showCreatePackModal.value = true
    return '已打开创建时代表弹窗。'
  }

  if (id === 'manager.era.edit_entry') {
    if (!editingPack.value) {
      throw new Error('当前没有可编辑的时代表。')
    }
    openAddEraModal()
    return '已打开时代条目编辑弹窗。'
  }

  if (id === 'manager.era.ai_generate') {
    if (!editingPack.value) {
      throw new Error('当前没有可编辑的时代表。')
    }
    showAIGenerateModal.value = true
    return '已打开 AI生成时代 弹窗。'
  }

  if (id === 'manager.era.delete_confirm') {
    if (!editingPack.value || editingPack.value.isDefault) {
      throw new Error('当前没有可删除的时代表。')
    }
    confirmDeletePack(editingPack.value)
    return '已打开删除时代表确认弹窗。'
  }

  return '当前目标暂未接入时代表管理导航。'
}

defineExpose({
  getAgentState,
  openNavigationTargetForAgent
})

function selectPack(pack) {
  soundManager.playClick()
  currentPackId.value = pack.id
  editingPack.value = JSON.parse(JSON.stringify(pack))
  eraTypeFilter.value = 'all'
}

function startEditPack(pack) {
  soundManager.playClick()
  editingPack.value = JSON.parse(JSON.stringify(pack))
  eraTypeFilter.value = 'all'
}

async function createNewPack() {
  if (!newPackForm.value.name) return
  
  soundManager.playConfirm()
  
  const newPack = {
    id: store.generateId(),
    name: newPackForm.value.name,
    description: newPackForm.value.description,
    isDefault: false,
    createdAt: Date.now(),
    eras: []
  }
  
  try {
    await store.saveEraPack(newPack)
    eraPacks.value.push(newPack)
    
    // 选中新创建的包
    currentPackId.value = newPack.id
    editingPack.value = JSON.parse(JSON.stringify(newPack))
    
    // 重置表单
    newPackForm.value = { name: '', description: '' }
    showCreatePackModal.value = false
  } catch (e) {
    console.error('创建时代表失败:', e)
    dialog.alert('创建时代表失败：' + e.message)
  }
}

async function saveEditingPack() {
  if (!editingPack.value || editingPack.value.isDefault) return
  
  soundManager.playConfirm()
  
  try {
    await store.saveEraPack(editingPack.value)
    
    // 更新列表
    const index = eraPacks.value.findIndex(p => p.id === editingPack.value.id)
    if (index >= 0) {
      eraPacks.value[index] = JSON.parse(JSON.stringify(editingPack.value))
    }
    
    soundManager.playSuccess()
  } catch (e) {
    console.error('保存时代表失败:', e)
    dialog.alert('保存时代表失败：' + e.message)
  }
}

function confirmDeletePack(pack) {
  packToDelete.value = pack
  showDeleteConfirm.value = true
}

async function deletePack() {
  if (!packToDelete.value) return
  
  soundManager.playClick()
  
  try {
    await store.deleteEraPack(packToDelete.value.id)
    eraPacks.value = eraPacks.value.filter(p => p.id !== packToDelete.value.id)
    
    if (currentPackId.value === packToDelete.value.id) {
      currentPackId.value = 'default_era_pack'
    }
    
    if (editingPack.value?.id === packToDelete.value.id) {
      editingPack.value = null
    }
    
    packToDelete.value = null
    showDeleteConfirm.value = false
  } catch (e) {
    console.error('删除时代表失败:', e)
    dialog.alert('删除时代表失败：' + e.message)
    showDeleteConfirm.value = false
  }
}

function openAddEraModal() {
  eraForm.value = {
    id: '',
    name: '',
    nameEn: '',
    icon: 'fas fa-clock',
    type: '',
    typeColor: '#d4a853',
    brief: '',
    description: '',
    effect: '',
    traitsText: ''
  }
  editingEraIndex.value = -1
  showAddEraModal.value = true
}

function editEra(era, index) {
  eraForm.value = {
    id: era.id,
    name: era.name,
    nameEn: era.nameEn || '',
    icon: era.icon || 'fas fa-clock',
    type: era.type || era.typeName || '',
    typeColor: era.typeColor || '#d4a853',
    brief: era.brief || '',
    description: era.description || '',
    effect: era.effect || '',
    traitsText: (era.traits || []).join(', ')
  }
  editingEraIndex.value = editingPack.value.eras.findIndex(e => e.id === era.id)
  showAddEraModal.value = true
}

function closeEraModal() {
  showAddEraModal.value = false
  editingEraIndex.value = -1
  eraForm.value = {
    id: '',
    name: '',
    nameEn: '',
    icon: 'fas fa-clock',
    type: '',
    typeColor: '#d4a853',
    brief: '',
    description: '',
    effect: '',
    traitsText: ''
  }
}

function saveEra() {
  if (!eraForm.value.name || !eraForm.value.type || !eraForm.value.brief || !editingPack.value) return
  
  const traits = eraForm.value.traitsText
    .split(/[,，]/)
    .map(t => t.trim())
    .filter(t => t.length > 0)
  
  const eraData = {
    id: eraForm.value.id || store.generateId(),
    name: eraForm.value.name,
    nameEn: eraForm.value.nameEn || eraForm.value.name.toUpperCase(),
    icon: eraForm.value.icon || 'fas fa-clock',
    type: eraForm.value.type,
    typeName: eraForm.value.type, // 使用用户输入的类型作为显示名
    typeColor: eraForm.value.typeColor || '#d4a853',
    brief: eraForm.value.brief,
    description: eraForm.value.description,
    effect: eraForm.value.effect,
    traits: traits
  }
  
  if (!editingPack.value.eras) {
    editingPack.value.eras = []
  }
  
  if (editingEraIndex.value >= 0) {
    // 编辑模式
    editingPack.value.eras[editingEraIndex.value] = eraData
  } else {
    // 添加模式
    editingPack.value.eras.push(eraData)
  }
  
  closeEraModal()
}

function deleteEra(eraId) {
  if (!editingPack.value) return
  editingPack.value.eras = editingPack.value.eras.filter(e => e.id !== eraId)
}

// 导入导出
function triggerImport() {
  importInputRef.value?.click()
}

async function handleImportFile(event) {
  const file = event.target.files?.[0]
  if (!file) return
  
  try {
    const text = await file.text()
    const data = JSON.parse(text)
    
    // 验证数据格式
    if (!data.name || !Array.isArray(data.eras)) {
      dialog.alert('无效的时代表文件格式')
      event.target.value = ''
      return
    }
    
    const newPack = {
      id: store.generateId(),
      name: data.name,
      description: data.description || '',
      isDefault: false,
      createdAt: Date.now(),
      eras: data.eras.map(era => ({
        ...era,
        id: store.generateId() // 生成新ID避免冲突
      }))
    }
    
    // 检查是否有重名
    const existingPack = eraPacks.value.find(p => p.name === newPack.name)
    if (existingPack) {
      newPack.name = `${newPack.name} (导入)`
    }
    
    await store.saveEraPack(newPack)
    eraPacks.value.push(newPack)
    
    soundManager.playSuccess()
    dialog.alert(`导入成功！时代表 "${newPack.name}" 包含 ${newPack.eras.length} 个时代`)
  } catch (e) {
    console.error('导入失败:', e)
    dialog.alert('导入失败：' + e.message)
  }
  
  // 重置input
  event.target.value = ''
}

function exportPack(pack) {
  if (pack.isDefault) {
    dialog.alert('默认时代表不可导出')
    return
  }
  
  const exportData = {
    name: pack.name,
    description: pack.description,
    eras: pack.eras,
    exportedAt: new Date().toISOString(),
    version: '1.0'
  }
  
  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `时代表_${pack.name}_${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
  
  soundManager.playSuccess()
}

// AI生成时代
async function generateErasWithAI() {
  if (!hasApiConfig.value || !aiGenerateForm.value.theme) return
  
  isGenerating.value = true
  
  try {
    const api = store.currentApiConfig
    const baseUrl = api.useProxy ? api.proxyUrl : api.url
    const provider = api.provider
    
    const count = aiGenerateForm.value.count || 6
    
    const prompt = `你是一个世界观设计师，请为一个游戏设计时代数据。

主题/世界观：${aiGenerateForm.value.theme}
详细描述：${aiGenerateForm.value.description || '无'}
生成数量：共${count}个时代

请生成一个JSON格式的时代数据，包含以下结构：
{
  "eras": [
    {
      "name": "时代名称（中文，2-4个字）",
      "nameEn": "ENGLISH NAME（英文，大写）",
      "icon": "FontAwesome图标类名（如 fas fa-moon）",
      "type": "时期类型ID（英文，如 ancient-era, steam-age, magic-bloom 等）",
      "typeName": "时期类型中文名（如 远古纪元、蒸汽时代、魔法盛世 等）",
      "typeColor": "时期类型颜色（十六进制颜色值，如 #6b9bd1）",
      "brief": "一句话简短描述（8-12个字）",
      "description": "详细背景描述（80-150字）",
      "effect": "对角色的影响（30-60字）",
      "traits": ["特征1", "特征2", "特征3", "特征4"] // 4个特征标签
    }
  ]
}

重要说明：
1. 时期类型(typeName)完全由你根据主题自由设计，不限于魔法相关
   - 例如：远古纪元、蒸汽时代、魔法盛世、神话时期、科技黎明、黄金年代、黑暗世纪等
   - 根据主题创造合适的时期划分，如仙侠世界可以用"洪荒纪"、"封神纪"、"修真纪"等
2. 同一个时期类型的时代应该有相同的typeName和typeColor
3. 建议设计2-4种不同的时期类型，每种类型包含1-4个具体时代
4. typeColor为该时期类型的主题色，相同类型的时代使用相同颜色
5. icon使用FontAwesome 5的图标类名
6. 每个时代都应该有独特的特色和世界观
7. 只返回JSON数据，不要其他说明

请直接返回JSON数据：`

    const callConfig = {
      ...api,
      temperature: api.temperature !== undefined ? api.temperature : 0.8,
      max_tokens: 4000,
      skipPromptBuild: true
    }
    
    const messages = [{ role: 'user', content: prompt }]
    
    const response = await callAI(callConfig, messages)
    const responseText = response.content || ''
    
    // 解析返回的JSON
    const jsonMatch = responseText.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('未能解析AI返回的时代数据')
    }
    
    const result = JSON.parse(jsonMatch[0])
    
    // 添加到编辑中的时代表
    if (editingPack.value && result.eras) {
      if (!editingPack.value.eras) {
        editingPack.value.eras = []
      }
      
      result.eras.forEach(era => {
        editingPack.value.eras.push({
          ...era,
          id: store.generateId()
        })
      })
      
      // 自动保存
      try {
        await store.saveEraPack(editingPack.value)
        
        // 同步更新列表
        const index = eraPacks.value.findIndex(p => p.id === editingPack.value.id)
        if (index >= 0) {
          eraPacks.value[index] = JSON.parse(JSON.stringify(editingPack.value))
        }
      } catch (saveError) {
        console.error('保存AI生成的时代失败:', saveError)
        dialog.alert('AI生成成功，但保存失败，请手动点击保存按钮')
      }
    }
    
    soundManager.playSuccess()
    showAIGenerateModal.value = false
    aiGenerateForm.value = { theme: '', description: '', count: 6 }
    
  } catch (e) {
    console.error('AI生成失败:', e)
    dialog.alert('AI生成失败：' + e.message)
  } finally {
    isGenerating.value = false
  }
}

async function confirmSelection() {
  if (!currentPackId.value) return
  
  soundManager.playConfirm()
  
  try {
    await store.setCurrentEraPackId(currentPackId.value)
  } catch (e) {
    console.warn('保存当前时代表ID失败:', e)
  }
  
  // 优先使用editingPack
  let selectedPack = null
  if (editingPack.value && editingPack.value.id === currentPackId.value) {
    selectedPack = JSON.parse(JSON.stringify(editingPack.value))
  } else {
    selectedPack = eraPacks.value.find(p => p.id === currentPackId.value)
  }
  
  emit('select', selectedPack)
  emit('close')
}

function handleClose() {
  soundManager.playClick()
  emit('close')
}

// 生命周期
onMounted(() => {
  if (props.visible) {
    loadEraPacks()
  }
})

watch(() => props.visible, (val) => {
  if (val) {
    loadEraPacks()
  }
})
</script>

<style scoped>
.era-pack-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  padding: 20px;
}

.era-pack-modal {
  background: linear-gradient(180deg, rgba(40, 32, 24, 0.98) 0%, rgba(30, 24, 18, 0.99) 100%);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 16px;
  width: 100%;
  max-width: 1200px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid rgba(212, 168, 83, 0.2);
}

.modal-header h3 {
  margin: 0;
  font-size: 20px;
  color: #d4a853;
  display: flex;
  align-items: center;
  gap: 10px;
}

.close-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  transition: all 0.2s;
}

.close-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}

.modal-body {
  flex: 1;
  display: flex;
  overflow: hidden;
  min-height: 0;
}

.pack-list-section {
  width: 340px;
  border-right: 1px solid rgba(212, 168, 83, 0.2);
  display: flex;
  flex-direction: column;
}

.section-header {
  padding: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.9);
  display: flex;
  align-items: center;
  gap: 8px;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: rgba(212, 168, 83, 0.15);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 8px;
  color: #d4a853;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn:hover {
  background: rgba(212, 168, 83, 0.25);
  border-color: rgba(212, 168, 83, 0.5);
}

.action-btn.ai-btn {
  background: rgba(147, 112, 219, 0.2);
  border-color: rgba(147, 112, 219, 0.4);
  color: #9370db;
}

.action-btn.ai-btn:hover {
  background: rgba(147, 112, 219, 0.3);
}

.pack-list {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
}

.pack-item {
  display: flex;
  align-items: center;
  padding: 14px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  margin-bottom: 10px;
  cursor: pointer;
  transition: all 0.2s;
}

.pack-item:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(212, 168, 83, 0.3);
}

.pack-item.active {
  background: rgba(212, 168, 83, 0.1);
  border-color: rgba(212, 168, 83, 0.5);
}

.pack-info {
  flex: 1;
  min-width: 0;
}

.pack-name {
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.pack-name i {
  color: #d4a853;
}

.default-badge {
  font-size: 10px;
  padding: 2px 6px;
  background: rgba(212, 168, 83, 0.2);
  border: 1px solid rgba(212, 168, 83, 0.4);
  border-radius: 4px;
  color: #d4a853;
}

.pack-desc {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-bottom: 6px;
}

.pack-meta {
  display: flex;
  gap: 12px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
  flex-wrap: wrap;
}

.pack-meta i {
  margin-right: 4px;
}

.pack-types {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.type-chip {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--chip-color, #d4a853) 15%, transparent);
  color: var(--chip-color, #d4a853);
  border: 1px solid color-mix(in srgb, var(--chip-color, #d4a853) 30%, transparent);
}

.type-more {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.5);
}

.pack-actions {
  display: flex;
  gap: 6px;
}

.icon-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  transition: all 0.2s;
}

.icon-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}

.icon-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.icon-btn.delete-btn:hover {
  background: rgba(239, 68, 68, 0.3);
  color: #ef4444;
}

/* 时代编辑区 */
.era-editor-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.editor-scrollable {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  padding-bottom: 0;
}

.pack-info-form {
  margin-bottom: 16px;
}

.form-row {
  margin-bottom: 14px;
}

.form-row label {
  display: block;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 6px;
}

.form-row input[type="text"],
.form-row input[type="number"],
.form-row textarea,
.form-row select {
  width: 100%;
  padding: 10px 14px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: #fff;
  font-size: 14px;
  transition: all 0.2s;
}

.form-row input:focus,
.form-row textarea:focus,
.form-row select:focus {
  outline: none;
  border-color: rgba(212, 168, 83, 0.5);
}

.form-row input:disabled,
.form-row textarea:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.form-hint {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
  margin-top: 4px;
}

.color-picker-row {
  display: flex;
  gap: 10px;
  align-items: center;
}

.color-input {
  width: 50px;
  height: 36px;
  padding: 2px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.3);
  cursor: pointer;
}

.color-input::-webkit-color-swatch-wrapper {
  padding: 2px;
}

.color-input::-webkit-color-swatch {
  border-radius: 4px;
  border: none;
}

.color-text {
  flex: 1;
}

/* 时代类型筛选 */
.era-filter {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.filter-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.filter-btn:hover {
  background: rgba(255, 255, 255, 0.1);
}

.filter-btn.active {
  background: rgba(212, 168, 83, 0.2);
  border-color: rgba(212, 168, 83, 0.4);
  color: #d4a853;
}

.filter-btn.dynamic-type {
  --type-color: #d4a853;
}

.filter-btn.dynamic-type.active {
  background: color-mix(in srgb, var(--type-color) 20%, transparent);
  border-color: color-mix(in srgb, var(--type-color) 40%, transparent);
  color: var(--type-color);
}

.filter-btn.dynamic-type:hover {
  background: color-mix(in srgb, var(--type-color) 15%, transparent);
}

/* 时代列表 */
.eras-list {
  flex: 1;
  min-height: 0;
  margin-bottom: 16px;
}

.list-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0;
  font-size: 13px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.8);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  margin-bottom: 10px;
}

.eras-container {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.era-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  /* margin-bottom 由 container gap 控制 */
  transition: all 0.2s;
}

.era-item:hover {
  background: rgba(255, 255, 255, 0.06);
}

.era-item {
  border-left: 3px solid var(--era-color, #d4a853);
}

.era-icon {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  font-size: 18px;
  flex-shrink: 0;
}


.era-info {
  flex: 1;
  min-width: 0;
}

.era-name {
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 2px;
}

.era-type-badge {
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: 500;
}


.era-name-en {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.4);
  letter-spacing: 1px;
  margin-bottom: 4px;
}

.era-brief {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  margin-bottom: 8px;
}

.era-traits {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.era-trait {
  font-size: 10px;
  padding: 3px 8px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.6);
}


.era-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.editor-actions-fixed {
  flex-shrink: 0;
  padding: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  background: linear-gradient(180deg, rgba(40, 32, 24, 0.95) 0%, rgba(30, 24, 18, 0.98) 100%);
}

.save-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 12px;
  background: linear-gradient(135deg, #d4a853 0%, #9a7a3a 100%);
  border: none;
  border-radius: 10px;
  color: #1a1a2e;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.save-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(212, 168, 83, 0.4);
}

/* 空状态 */
.empty-editor {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  text-align: center;
}

.empty-icon {
  font-size: 48px;
  color: rgba(212, 168, 83, 0.3);
  margin-bottom: 20px;
}

.empty-editor p {
  margin: 0;
  font-size: 16px;
  color: rgba(255, 255, 255, 0.6);
}

.empty-hint {
  font-size: 13px !important;
  color: rgba(255, 255, 255, 0.4) !important;
  margin-top: 8px !important;
}

/* 底部操作栏 */
.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 24px;
  border-top: 1px solid rgba(212, 168, 83, 0.2);
}

.cancel-btn,
.confirm-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.cancel-btn {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: rgba(255, 255, 255, 0.7);
}

.cancel-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.3);
}

.confirm-btn {
  background: linear-gradient(135deg, #d4a853 0%, #9a7a3a 100%);
  border: none;
  color: #1a1a2e;
  font-weight: 600;
}

.confirm-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(212, 168, 83, 0.4);
}

.confirm-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 子弹窗 */
.sub-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2100;
}

.sub-modal {
  background: linear-gradient(180deg, rgba(45, 38, 30, 0.98) 0%, rgba(35, 28, 22, 0.99) 100%);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 12px;
  width: 90%;
  max-width: 450px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
}

.sub-modal.large {
  max-width: 550px;
}

.sub-modal.small {
  max-width: 380px;
}

.sub-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(212, 168, 83, 0.2);
}

.sub-modal-header h4 {
  margin: 0;
  font-size: 16px;
  color: #d4a853;
  display: flex;
  align-items: center;
  gap: 8px;
}

.sub-modal-body {
  padding: 20px;
  overflow-y: auto;
}

.sub-modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 16px 20px;
  border-top: 1px solid rgba(212, 168, 83, 0.2);
}

.delete-warning {
  color: #ef4444;
  font-size: 13px;
  margin-top: 8px;
}

.delete-confirm-btn {
  padding: 10px 20px;
  background: linear-gradient(135deg, #ef4444 0%, #b91c1c 100%);
  border: none;
  border-radius: 8px;
  color: #fff;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.delete-confirm-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(239, 68, 68, 0.4);
}

.ai-warning {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 8px;
  color: #f59e0b;
  font-size: 13px;
}

.ai-generate-btn {
  background: linear-gradient(135deg, #9370db 0%, #6b4d9a 100%);
}

.ai-generate-btn:hover:not(:disabled) {
  box-shadow: 0 4px 15px rgba(147, 112, 219, 0.4);
}

/* 滚动条美化 */
.pack-list::-webkit-scrollbar,
.editor-scrollable::-webkit-scrollbar,
.sub-modal-body::-webkit-scrollbar {
  width: 6px;
}

.pack-list::-webkit-scrollbar-track,
.editor-scrollable::-webkit-scrollbar-track,
.sub-modal-body::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 3px;
}

.pack-list::-webkit-scrollbar-thumb,
.editor-scrollable::-webkit-scrollbar-thumb,
.sub-modal-body::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.3);
  border-radius: 3px;
}

/* 响应式 */
@media (max-width: 900px) {
  .modal-body {
    flex-direction: column;
  }
  
  .pack-list-section {
    width: 100%;
    max-height: 300px;
    border-right: none;
    border-bottom: 1px solid rgba(212, 168, 83, 0.2);
  }
  
  .era-editor-section {
    min-height: 400px;
  }
}

@media (max-width: 600px) {
  .era-pack-modal {
    max-height: 95vh;
  }
  
  .modal-header {
    padding: 16px;
  }
  
  .modal-header h3 {
    font-size: 16px;
  }
  
  .section-header {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .header-actions {
    width: 100%;
    flex-wrap: wrap;
  }
  
  .action-btn span {
    display: none;
  }
  
  .pack-list-section {
    max-height: 250px;
  }
  
  .era-filter {
    flex-wrap: wrap;
  }
  
  .filter-btn {
    padding: 6px 10px;
    font-size: 11px;
  }
}
</style>