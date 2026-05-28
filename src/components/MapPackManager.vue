<template>
  <Teleport to="body">
    <div v-if="visible" class="map-pack-modal-overlay" @click.self="handleClose">
      <div class="map-pack-modal">
        <!-- 标题栏 -->
        <div class="modal-header">
          <h3>
            <i class="fas fa-globe-asia"></i>
            地图包管理
          </h3>
          <button class="close-btn" @click="handleClose">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <!-- 主要内容区 -->
        <div class="modal-body">
          <!-- 地图包列表 -->
          <div class="pack-list-section">
            <div class="section-header">
              <span class="section-title">地图包列表</span>
              <div class="header-actions">
                <button class="action-btn create-btn" @click="showCreatePackModal = true">
                  <i class="fas fa-plus"></i>
                  <span>新建地图包</span>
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
                v-for="pack in mapPacks" 
                :key="pack.id" 
                class="pack-item"
                :class="{ 'active': currentPackId === pack.id }"
                @click="selectPack(pack)"
              >
                <div class="pack-info">
                  <div class="pack-name">
                    <i class="fas fa-map"></i>
                    {{ pack.name }}
                    <span v-if="pack.isDefault" class="default-badge">默认</span>
                  </div>
                  <div class="pack-desc">{{ pack.description || '暂无描述' }}</div>
                  <div class="pack-meta">
                    <span><i class="fas fa-globe"></i> {{ pack.mapData?.main_regions?.length || 0 }} 个大陆</span>
                    <span><i class="fas fa-map-marker-alt"></i> {{ pack.mapData?.points_of_interest?.length || 0 }} 个兴趣点</span>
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

          <!-- 地图编辑区 -->
          <div class="map-editor-section" v-if="editingPack">
            <div class="section-header">
              <span class="section-title">
                <i class="fas fa-edit"></i>
                编辑: {{ editingPack.name }}
              </span>
              <div class="header-actions">
                <button class="action-btn ai-btn" @click="showAIGenerateModal = true">
                  <i class="fas fa-magic"></i>
                  <span>AI生成地图</span>
                </button>
                <button class="action-btn add-region-btn" @click="showAddRegionModal = true">
                  <i class="fas fa-plus"></i>
                  <span>添加区域</span>
                </button>
              </div>
            </div>

            <!-- 地图信息编辑 -->
            <div class="map-info-form">
              <div class="form-row">
                <label>地图包名称</label>
                <input 
                  type="text" 
                  v-model="editingPack.name" 
                  placeholder="输入地图包名称"
                  :disabled="editingPack.isDefault"
                />
              </div>
              <div class="form-row">
                <label>描述</label>
                <textarea 
                  v-model="editingPack.description" 
                  placeholder="输入地图包描述"
                  rows="2"
                  :disabled="editingPack.isDefault"
                ></textarea>
              </div>
              <div class="form-row">
                <label>地图尺寸</label>
                <div class="size-inputs">
                  <input 
                    type="number" 
                    v-model.number="editingPack.mapData.width" 
                    placeholder="宽度"
                    :disabled="editingPack.isDefault"
                  />
                  <span>×</span>
                  <input 
                    type="number" 
                    v-model.number="editingPack.mapData.height" 
                    placeholder="高度"
                    :disabled="editingPack.isDefault"
                  />
                </div>
              </div>
            </div>

            <!-- 主区域列表 -->
            <div class="regions-list">
              <div class="list-header">
                <span>主大陆列表 ({{ editingPack.mapData?.main_regions?.length || 0 }})</span>
              </div>
              <div class="regions-container">
                <div
                  v-for="(region, index) in editingPack.mapData?.main_regions || []"
                  :key="index"
                  class="region-item"
                >
                  <div class="region-color" :style="{ background: region.color }"></div>
                  <div class="region-info">
                    <div class="region-name">{{ region.name }}</div>
                    <div class="region-desc">{{ region.description?.slice(0, 50) }}{{ region.description?.length > 50 ? '...' : '' }}</div>
                  </div>
                  <div class="region-actions" v-if="!editingPack.isDefault">
                    <button class="icon-btn" @click="editRegion(region, 'main', index)" title="编辑">
                      <i class="fas fa-edit"></i>
                    </button>
                    <button class="icon-btn delete-btn" @click="deleteRegion('main', index)" title="删除">
                      <i class="fas fa-trash"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- 子区域列表 -->
            <div class="regions-list sub-regions">
              <div class="list-header">
                <span>下辖区域列表 ({{ editingPack.mapData?.sub_regions?.length || 0 }})</span>
                <button class="action-btn small" @click="showAddSubRegionModal = true" v-if="!editingPack.isDefault">
                  <i class="fas fa-plus"></i>
                  <span>添加子区域</span>
                </button>
              </div>
              <div class="regions-container">
                <div
                  v-for="(region, index) in editingPack.mapData?.sub_regions || []"
                  :key="'sub-' + index"
                  class="region-item sub-region-item"
                >
                  <div class="region-color" :style="{ background: region.color }"></div>
                  <div class="region-info">
                    <div class="region-name">
                      {{ region.name }}
                      <span class="parent-region-badge" v-if="region.main_region">{{ region.main_region }}</span>
                    </div>
                    <div class="region-desc">{{ region.description?.slice(0, 50) }}{{ region.description?.length > 50 ? '...' : '' }}</div>
                  </div>
                  <div class="region-actions" v-if="!editingPack.isDefault">
                    <button class="icon-btn" @click="editRegion(region, 'sub', index)" title="编辑">
                      <i class="fas fa-edit"></i>
                    </button>
                    <button class="icon-btn delete-btn" @click="deleteRegion('sub', index)" title="删除">
                      <i class="fas fa-trash"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- 兴趣点列表 -->
            <div class="poi-list">
              <div class="list-header">
                <span>兴趣点列表 ({{ editingPack.mapData?.points_of_interest?.length || 0 }})</span>
                <button class="action-btn small" @click="showAddPOIModal = true" v-if="!editingPack.isDefault">
                  <i class="fas fa-plus"></i>
                  <span>添加兴趣点</span>
                </button>
              </div>
              <div class="poi-container">
                <div 
                  v-for="(poi, index) in editingPack.mapData?.points_of_interest || []" 
                  :key="index"
                  class="poi-item"
                >
                  <div class="poi-icon">
                    <i class="fas fa-map-marker-alt"></i>
                  </div>
                  <div class="poi-info">
                    <div class="poi-name">{{ poi.name }}</div>
                    <div class="poi-location">{{ poi.main_region }} ({{ poi.x }}, {{ poi.y }})</div>
                  </div>
                  <div class="poi-actions" v-if="!editingPack.isDefault">
                    <button class="icon-btn" @click="editPOI(poi, index)" title="编辑">
                      <i class="fas fa-edit"></i>
                    </button>
                    <button class="icon-btn delete-btn" @click="deletePOI(index)" title="删除">
                      <i class="fas fa-trash"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- 保存按钮 -->
            <div class="editor-actions" v-if="!editingPack.isDefault">
              <button class="save-btn" @click="saveEditingPack">
                <i class="fas fa-save"></i>
                <span>保存地图包</span>
              </button>
            </div>
          </div>

          <!-- 空状态 -->
          <div class="empty-editor" v-else>
            <div class="empty-icon">
              <i class="fas fa-map-marked-alt"></i>
            </div>
            <p>选择一个地图包进行编辑</p>
            <p class="empty-hint">或创建新的地图包开始自定义你的世界</p>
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

    <!-- 创建地图包弹窗 -->
    <div v-if="showCreatePackModal" class="sub-modal-overlay" @click.self="showCreatePackModal = false">
      <div class="sub-modal">
        <div class="sub-modal-header">
          <h4><i class="fas fa-plus"></i> 创建新地图包</h4>
          <button class="close-btn" @click="showCreatePackModal = false">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="sub-modal-body">
          <div class="form-row">
            <label>地图包名称 *</label>
            <input type="text" v-model="newPackForm.name" placeholder="输入地图包名称" />
          </div>
          <div class="form-row">
            <label>描述</label>
            <textarea v-model="newPackForm.description" placeholder="输入描述（可选）" rows="3"></textarea>
          </div>
          <div class="form-row">
            <label>地图尺寸</label>
            <div class="size-inputs">
              <input type="number" v-model.number="newPackForm.width" placeholder="宽度" />
              <span>×</span>
              <input type="number" v-model.number="newPackForm.height" placeholder="高度" />
            </div>
          </div>
        </div>
        <div class="sub-modal-footer">
          <button class="cancel-btn" @click="showCreatePackModal = false">取消</button>
          <button class="confirm-btn" @click="createNewPack" :disabled="!newPackForm.name">创建</button>
        </div>
      </div>
    </div>

    <!-- 添加主区域弹窗 -->
    <div v-if="showAddRegionModal" class="sub-modal-overlay" @click.self="showAddRegionModal = false">
      <div class="sub-modal large">
        <div class="sub-modal-header">
          <h4><i class="fas fa-globe"></i> {{ editingRegionIndex >= 0 ? '编辑主区域' : '添加新主区域' }}</h4>
          <button class="close-btn" @click="closeRegionModal">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="sub-modal-body">
          <div class="form-row">
            <label>区域名称 *</label>
            <input type="text" v-model="regionForm.name" placeholder="输入区域名称" />
          </div>
          <div class="form-row">
            <label>描述</label>
            <textarea v-model="regionForm.description" placeholder="输入区域描述" rows="3"></textarea>
          </div>
          <div class="form-row">
            <label>颜色</label>
            <div class="color-picker-row">
              <input type="color" v-model="regionForm.color" />
              <input type="text" v-model="regionForm.color" placeholder="#8fbc8f" />
            </div>
          </div>
          <div class="form-row">
            <label>边界坐标点 (JSON格式)</label>
            <textarea
              v-model="regionForm.pointsJson"
              placeholder='例如: [[100, 100], [200, 100], [200, 200], [100, 200]]'
              rows="4"
            ></textarea>
            <div class="form-hint">每个点格式为 [x, y]，多个点组成封闭多边形</div>
          </div>
        </div>
        <div class="sub-modal-footer">
          <button class="cancel-btn" @click="closeRegionModal">取消</button>
          <button class="confirm-btn" @click="saveRegion" :disabled="!regionForm.name">
            {{ editingRegionIndex >= 0 ? '保存' : '添加' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 添加子区域弹窗 -->
    <div v-if="showAddSubRegionModal" class="sub-modal-overlay" @click.self="showAddSubRegionModal = false">
      <div class="sub-modal large">
        <div class="sub-modal-header">
          <h4><i class="fas fa-map-marked"></i> {{ editingSubRegionIndex >= 0 ? '编辑子区域' : '添加新子区域' }}</h4>
          <button class="close-btn" @click="closeSubRegionModal">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="sub-modal-body">
          <div class="form-row">
            <label>区域名称 *</label>
            <input type="text" v-model="subRegionForm.name" placeholder="输入子区域名称" />
          </div>
          <div class="form-row">
            <label>所属主区域 *</label>
            <select v-model="subRegionForm.main_region">
              <option value="">选择主区域</option>
              <option v-for="region in editingPack?.mapData?.main_regions || []" :key="region.name" :value="region.name">
                {{ region.name }}
              </option>
            </select>
          </div>
          <div class="form-row">
            <label>描述</label>
            <textarea v-model="subRegionForm.description" placeholder="输入区域描述" rows="3"></textarea>
          </div>
          <div class="form-row">
            <label>颜色</label>
            <div class="color-picker-row">
              <input type="color" v-model="subRegionForm.color" />
              <input type="text" v-model="subRegionForm.color" placeholder="#a0522d" />
            </div>
          </div>
          <div class="form-row">
            <label>边界坐标点 (JSON格式)</label>
            <textarea
              v-model="subRegionForm.pointsJson"
              placeholder='例如: [[100, 100], [200, 100], [200, 200], [100, 200]]'
              rows="4"
            ></textarea>
            <div class="form-hint">每个点格式为 [x, y]，多个点组成封闭多边形</div>
          </div>
        </div>
        <div class="sub-modal-footer">
          <button class="cancel-btn" @click="closeSubRegionModal">取消</button>
          <button class="confirm-btn" @click="saveSubRegion" :disabled="!subRegionForm.name || !subRegionForm.main_region">
            {{ editingSubRegionIndex >= 0 ? '保存' : '添加' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 添加兴趣点弹窗 -->
    <div v-if="showAddPOIModal" class="sub-modal-overlay" @click.self="showAddPOIModal = false">
      <div class="sub-modal">
        <div class="sub-modal-header">
          <h4><i class="fas fa-map-marker-alt"></i> {{ editingPOIIndex >= 0 ? '编辑兴趣点' : '添加兴趣点' }}</h4>
          <button class="close-btn" @click="closePOIModal">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="sub-modal-body">
          <div class="form-row">
            <label>名称 *</label>
            <input type="text" v-model="poiForm.name" placeholder="输入兴趣点名称" />
          </div>
          <div class="form-row">
            <label>描述</label>
            <textarea v-model="poiForm.description" placeholder="输入描述" rows="2"></textarea>
          </div>
          <div class="form-row">
            <label>所属大陆</label>
            <select v-model="poiForm.main_region">
              <option value="">选择大陆</option>
              <option v-for="region in editingPack?.mapData?.main_regions || []" :key="region.name" :value="region.name">
                {{ region.name }}
              </option>
            </select>
          </div>
          <div class="form-row">
            <label>坐标</label>
            <div class="coord-inputs">
              <input type="number" v-model.number="poiForm.x" placeholder="X" />
              <input type="number" v-model.number="poiForm.y" placeholder="Y" />
            </div>
          </div>
        </div>
        <div class="sub-modal-footer">
          <button class="cancel-btn" @click="closePOIModal">取消</button>
          <button class="confirm-btn" @click="savePOI" :disabled="!poiForm.name">
            {{ editingPOIIndex >= 0 ? '保存' : '添加' }}
          </button>
        </div>
      </div>
    </div>

    <!-- AI生成地图弹窗 -->
    <div v-if="showAIGenerateModal" class="sub-modal-overlay" @click.self="showAIGenerateModal = false">
      <div class="sub-modal large">
        <div class="sub-modal-header">
          <h4><i class="fas fa-magic"></i> AI生成地图</h4>
          <button class="close-btn" @click="showAIGenerateModal = false">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="sub-modal-body">
          <div class="form-row">
            <label>地图主题/世界观 *</label>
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
              placeholder="描述你想要的世界特点，例如：一个由七个王国组成的大陆，中央是巨大的魔法森林，北方是冰雪覆盖的山脉..."
              rows="4"
            ></textarea>
          </div>
          <div class="form-row">
            <label>大陆数量</label>
            <input 
              type="number" 
              v-model.number="aiGenerateForm.regionCount" 
              min="1" 
              max="20"
              placeholder="3-10"
            />
          </div>
          <div class="form-row">
            <label>子区域数量（每个大陆）</label>
            <input
              type="number"
              v-model.number="aiGenerateForm.subRegionCount"
              min="0"
              max="10"
              placeholder="1-5"
            />
            <div class="form-hint">每个大陆下辖的子区域数量，如王国、城邦等</div>
          </div>
          <div class="form-row">
            <label>兴趣点数量</label>
            <input
              type="number"
              v-model.number="aiGenerateForm.poiCount"
              min="0"
              max="50"
              placeholder="5-20"
            />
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
            @click="generateMapWithAI" 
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
          <p>确定要删除地图包 "{{ packToDelete?.name }}" 吗？</p>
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
import { defaultMapData } from '../utils/mapData'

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

// 调试：检查store方法是否存在
console.log('[MapPackManager] Store 方法检查:', {
  saveMapPack: typeof store.saveMapPack,
  getMapPacks: typeof store.getMapPacks,
  deleteMapPack: typeof store.deleteMapPack,
  generateId: typeof store.generateId
})

// 状态
const mapPacks = ref([])
const currentPackId = ref(null)
const editingPack = ref(null)
const isGenerating = ref(false)

// 弹窗状态
const showCreatePackModal = ref(false)
const showAddRegionModal = ref(false)
const showAddSubRegionModal = ref(false)
const showAddPOIModal = ref(false)
const showAIGenerateModal = ref(false)
const showDeleteConfirm = ref(false)
const packToDelete = ref(null)

// 导入相关
const importInputRef = ref(null)

// 表单数据
const newPackForm = ref({
  name: '',
  description: '',
  width: 5000,
  height: 3500
})

const regionForm = ref({
  name: '',
  description: '',
  color: '#8fbc8f',
  pointsJson: ''
})
const editingRegionIndex = ref(-1)
const editingRegionType = ref('main')

const subRegionForm = ref({
  name: '',
  description: '',
  color: '#a0522d',
  main_region: '',
  pointsJson: ''
})
const editingSubRegionIndex = ref(-1)

const poiForm = ref({
  name: '',
  description: '',
  main_region: '',
  x: 0,
  y: 0
})
const editingPOIIndex = ref(-1)

const aiGenerateForm = ref({
  theme: '',
  description: '',
  regionCount: 5,
  subRegionCount: 2,
  poiCount: 10
})

// 计算属性
const hasApiConfig = computed(() => {
  const api = store.currentApiConfig
  return api && api.key && api.model
})

// 默认地图包数据
const defaultMapPack = {
  id: 'default_map_pack',
  name: '异界转生录大世界地图',
  description: '异界转生录缝合大世界默认出生地地图。',
  isDefault: true,
  mapData: JSON.parse(JSON.stringify(defaultMapData))
}

// 方法
async function loadMapPacks() {
  try {
    const packs = await store.getMapPacks()
    const normalizedPacks = Array.isArray(packs) ? packs.filter(Boolean) : []
    const defaultPackCopy = JSON.parse(JSON.stringify(defaultMapPack))

    // 强制覆盖数据库中的默认地图包，清空旧默认地图内容
    try {
      await store.saveMapPack(JSON.parse(JSON.stringify(defaultPackCopy)))
    } catch (e) {
      console.warn('覆盖默认地图包到数据库失败:', e)
    }

    const defaultIndex = normalizedPacks.findIndex(p => p.id === 'default_map_pack')
    if (defaultIndex >= 0) {
      normalizedPacks[defaultIndex] = defaultPackCopy
    } else {
      normalizedPacks.unshift(defaultPackCopy)
    }
    
    mapPacks.value = normalizedPacks.sort((a, b) => {
      if (a.isDefault) return -1
      if (b.isDefault) return 1
      return (b.createdAt || 0) - (a.createdAt || 0)
    })
    
    // 加载当前选中的地图包ID
    try {
      const savedPackId = await store.getCurrentMapPackId()
      if (savedPackId && normalizedPacks.some(p => p.id === savedPackId)) {
        currentPackId.value = savedPackId
      } else {
        currentPackId.value = 'default_map_pack'
      }
    } catch (e) {
      console.warn('获取当前地图包ID失败:', e)
      currentPackId.value = 'default_map_pack'
    }

    // 强制同步右侧编辑区，避免继续显示上一次打开时缓存的旧默认地图
    const selectedPack = mapPacks.value.find(p => p.id === currentPackId.value) || defaultPackCopy
    editingPack.value = JSON.parse(JSON.stringify(selectedPack))
  } catch (e) {
    console.error('加载地图包失败:', e)
    // 即使加载失败，也显示默认地图包
    const fallbackPack = JSON.parse(JSON.stringify(defaultMapPack))
    mapPacks.value = [fallbackPack]
    currentPackId.value = 'default_map_pack'
    editingPack.value = JSON.parse(JSON.stringify(fallbackPack))
  }
}

function selectPack(pack) {
  soundManager.playClick()
  currentPackId.value = pack.id
  const clonedPack = JSON.parse(JSON.stringify(pack))
  if (!clonedPack.mapData) {
    clonedPack.mapData = {
      width: 5000,
      height: 3500,
      main_regions: [],
      sub_regions: [],
      points_of_interest: []
    }
  }
  editingPack.value = clonedPack
}

function getAgentState() {
  let activePanelId = 'manager.map.list'
  let activePanelLabel = '地图包管理'

  if (showCreatePackModal.value) {
    activePanelId = 'manager.map.create_pack'
    activePanelLabel = '创建地图包'
  } else if (showAddRegionModal.value) {
    activePanelId = 'manager.map.edit_main_region'
    activePanelLabel = '编辑主区域'
  } else if (showAddSubRegionModal.value) {
    activePanelId = 'manager.map.edit_sub_region'
    activePanelLabel = '编辑子区域'
  } else if (showAddPOIModal.value) {
    activePanelId = 'manager.map.edit_poi'
    activePanelLabel = '编辑兴趣点'
  } else if (showAIGenerateModal.value) {
    activePanelId = 'manager.map.ai_generate'
    activePanelLabel = 'AI生成地图'
  } else if (showDeleteConfirm.value) {
    activePanelId = 'manager.map.delete_confirm'
    activePanelLabel = '删除地图包确认'
  }

  const groups = [
    {
      label: '地图包列表',
      items: mapPacks.value.slice(0, 12).map((pack) => ({
        id: pack.id,
        name: pack.name || '未命名地图包',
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
          name: editingPack.value.name || '未命名地图包',
          description: `主区域:${editingPack.value.mapData?.main_regions?.length || 0} / 子区域:${editingPack.value.mapData?.sub_regions?.length || 0} / 兴趣点:${editingPack.value.mapData?.points_of_interest?.length || 0}`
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

  if (!id || id === 'manager.map.list') {
    return '已打开地图包管理。'
  }

  if (id === 'manager.map.create_pack') {
    showCreatePackModal.value = true
    return '已打开创建地图包弹窗。'
  }

  if (id === 'manager.map.edit_main_region') {
    if (!editingPack.value) throw new Error('当前没有可编辑的地图包。')
    showAddRegionModal.value = true
    return '已打开主区域编辑弹窗。'
  }

  if (id === 'manager.map.edit_sub_region') {
    if (!editingPack.value) throw new Error('当前没有可编辑的地图包。')
    showAddSubRegionModal.value = true
    return '已打开子区域编辑弹窗。'
  }

  if (id === 'manager.map.edit_poi') {
    if (!editingPack.value) throw new Error('当前没有可编辑的地图包。')
    showAddPOIModal.value = true
    return '已打开兴趣点编辑弹窗。'
  }

  if (id === 'manager.map.ai_generate') {
    if (!editingPack.value) throw new Error('当前没有可编辑的地图包。')
    showAIGenerateModal.value = true
    return '已打开 AI生成地图 弹窗。'
  }

  if (id === 'manager.map.delete_confirm') {
    if (!editingPack.value || editingPack.value.isDefault) {
      throw new Error('当前没有可删除的地图包。')
    }
    confirmDeletePack(editingPack.value)
    return '已打开删除地图包确认弹窗。'
  }

  return '当前目标暂未接入地图包管理导航。'
}

defineExpose({
  getAgentState,
  openNavigationTargetForAgent
})

function startEditPack(pack) {
  soundManager.playClick()
  const clonedPack = JSON.parse(JSON.stringify(pack))
  if (!clonedPack.mapData) {
    clonedPack.mapData = {
      width: 5000,
      height: 3500,
      main_regions: [],
      sub_regions: [],
      points_of_interest: []
    }
  }
  editingPack.value = clonedPack
}

async function createNewPack() {
  if (!newPackForm.value.name) return
  
  soundManager.playConfirm()
  
  // 检查store方法是否存在
  if (typeof store.saveMapPack !== 'function') {
    console.error('[MapPackManager] store.saveMapPack 不是函数，请刷新页面重试')
    dialog.alert('系统错误：请刷新页面后重试。如果问题持续，请清除浏览器缓存。')
    return
  }
  
  const newPack = {
    id: store.generateId(),
    name: newPackForm.value.name,
    description: newPackForm.value.description,
    isDefault: false,
    createdAt: Date.now(),
    mapData: {
      width: newPackForm.value.width || 5000,
      height: newPackForm.value.height || 3500,
      terrains: [],
      main_regions: [],
      sub_regions: [],
      points_of_interest: []
    }
  }
  
  try {
    const result = await store.saveMapPack(newPack)
    console.log('[MapPackManager] 保存地图包结果:', result)
    mapPacks.value.push(newPack)
    
    // 选中新创建的包
    currentPackId.value = newPack.id
    editingPack.value = JSON.parse(JSON.stringify(newPack))
    
    // 重置表单
    newPackForm.value = { name: '', description: '', width: 5000, height: 3500 }
    showCreatePackModal.value = false
  } catch (e) {
    console.error('创建地图包失败:', e)
    dialog.alert('创建地图包失败：' + e.message)
  }
}

async function saveEditingPack() {
  if (!editingPack.value || editingPack.value.isDefault) return
  
  soundManager.playConfirm()
  
  try {
    await store.saveMapPack(editingPack.value)
    
    // 更新列表
    const index = mapPacks.value.findIndex(p => p.id === editingPack.value.id)
    if (index >= 0) {
      mapPacks.value[index] = JSON.parse(JSON.stringify(editingPack.value))
    }
    
    soundManager.playSuccess()
  } catch (e) {
    console.error('保存地图包失败:', e)
    dialog.alert('保存地图包失败：' + e.message)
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
    await store.deleteMapPack(packToDelete.value.id)
    mapPacks.value = mapPacks.value.filter(p => p.id !== packToDelete.value.id)
    
    if (currentPackId.value === packToDelete.value.id) {
      currentPackId.value = 'default_map_pack'
    }
    
    if (editingPack.value?.id === packToDelete.value.id) {
      editingPack.value = null
    }
    
    packToDelete.value = null
    showDeleteConfirm.value = false
  } catch (e) {
    console.error('删除地图包失败:', e)
    dialog.alert('删除地图包失败：' + e.message)
    showDeleteConfirm.value = false
  }
}

function editRegion(region, type, index) {
  if (type === 'sub') {
    subRegionForm.value = {
      name: region.name,
      description: region.description || '',
      color: region.color || '#a0522d',
      main_region: region.main_region || '',
      pointsJson: JSON.stringify(region.points)
    }
    editingSubRegionIndex.value = index
    showAddSubRegionModal.value = true
  } else {
    regionForm.value = {
      name: region.name,
      description: region.description || '',
      color: region.color || '#8fbc8f',
      pointsJson: JSON.stringify(region.points)
    }
    editingRegionType.value = type
    editingRegionIndex.value = index
    showAddRegionModal.value = true
  }
}

function closeRegionModal() {
  showAddRegionModal.value = false
  editingRegionIndex.value = -1
  regionForm.value = { name: '', description: '', color: '#8fbc8f', pointsJson: '' }
}

function saveRegion() {
  if (!regionForm.value.name || !editingPack.value) return
  
  let points = []
  try {
    points = JSON.parse(regionForm.value.pointsJson || '[]')
  } catch (e) {
    dialog.alert('坐标格式错误，请使用正确的JSON数组格式')
    return
  }
  
  const regionData = {
    name: regionForm.value.name,
    description: regionForm.value.description,
    color: regionForm.value.color,
    points: points
  }
  
  if (editingRegionIndex.value >= 0) {
    // 编辑模式
    if (editingRegionType.value === 'main') {
      editingPack.value.mapData.main_regions[editingRegionIndex.value] = regionData
    } else {
      editingPack.value.mapData.sub_regions[editingRegionIndex.value] = regionData
    }
  } else {
    // 添加模式
    if (!editingPack.value.mapData.main_regions) {
      editingPack.value.mapData.main_regions = []
    }
    editingPack.value.mapData.main_regions.push(regionData)
  }
  
  closeRegionModal()
}

function deleteRegion(type, index) {
  if (!editingPack.value) return
  
  if (type === 'main') {
    editingPack.value.mapData.main_regions.splice(index, 1)
  } else if (type === 'sub') {
    editingPack.value.mapData.sub_regions.splice(index, 1)
  }
}

function closeSubRegionModal() {
  showAddSubRegionModal.value = false
  editingSubRegionIndex.value = -1
  subRegionForm.value = { name: '', description: '', color: '#a0522d', main_region: '', pointsJson: '' }
}

function saveSubRegion() {
  if (!subRegionForm.value.name || !subRegionForm.value.main_region || !editingPack.value) return
  
  let points = []
  try {
    points = JSON.parse(subRegionForm.value.pointsJson || '[]')
  } catch (e) {
    dialog.alert('坐标格式错误，请使用正确的JSON数组格式')
    return
  }
  
  const subRegionData = {
    name: subRegionForm.value.name,
    description: subRegionForm.value.description,
    color: subRegionForm.value.color,
    main_region: subRegionForm.value.main_region,
    points: points
  }
  
  if (!editingPack.value.mapData.sub_regions) {
    editingPack.value.mapData.sub_regions = []
  }
  
  if (editingSubRegionIndex.value >= 0) {
    editingPack.value.mapData.sub_regions[editingSubRegionIndex.value] = subRegionData
  } else {
    editingPack.value.mapData.sub_regions.push(subRegionData)
  }
  
  closeSubRegionModal()
}

function editPOI(poi, index) {
  poiForm.value = {
    name: poi.name,
    description: poi.description || '',
    main_region: poi.main_region || '',
    x: poi.x || 0,
    y: poi.y || 0
  }
  editingPOIIndex.value = index
  showAddPOIModal.value = true
}

function closePOIModal() {
  showAddPOIModal.value = false
  editingPOIIndex.value = -1
  poiForm.value = { name: '', description: '', main_region: '', x: 0, y: 0 }
}

function savePOI() {
  if (!poiForm.value.name || !editingPack.value) return
  
  const poiData = {
    name: poiForm.value.name,
    description: poiForm.value.description,
    main_region: poiForm.value.main_region,
    x: poiForm.value.x,
    y: poiForm.value.y
  }
  
  if (!editingPack.value.mapData.points_of_interest) {
    editingPack.value.mapData.points_of_interest = []
  }
  
  if (editingPOIIndex.value >= 0) {
    editingPack.value.mapData.points_of_interest[editingPOIIndex.value] = poiData
  } else {
    editingPack.value.mapData.points_of_interest.push(poiData)
  }
  
  closePOIModal()
}

function deletePOI(index) {
  if (!editingPack.value) return
  editingPack.value.mapData.points_of_interest.splice(index, 1)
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
    
    let newPack = null
    
    // 检测导入格式
    if (data.name && data.mapData) {
      // 标准地图包格式
      newPack = {
        id: store.generateId(),
        name: data.name,
        description: data.description || '',
        isDefault: false,
        createdAt: Date.now(),
        mapData: data.mapData
      }
    } else if (data.main_regions && data.points_of_interest) {
      // 原神2.0 JSON格式 (直接包含地图数据)
      const fileName = file.name.replace(/\.json$/i, '').replace(/_map_data$/, '')
      newPack = {
        id: store.generateId(),
        name: fileName || '导入的地图',
        description: `从${file.name}导入的地图数据`,
        isDefault: false,
        createdAt: Date.now(),
        mapData: {
          width: data.width || 5000,
          height: data.height || 3500,
          terrains: data.terrains || [],
          main_regions: data.main_regions || [],
          sub_regions: data.sub_regions || [],
          points_of_interest: data.points_of_interest || []
        }
      }
    } else {
      dialog.alert('无效的地图包文件格式。\n\n支持的格式：\n1. 标准地图包格式 (包含name和mapData)\n2. 原神2.0格式 (包含main_regions和points_of_interest)')
      event.target.value = ''
      return
    }
    
    // 检查是否有重名
    const existingPack = mapPacks.value.find(p => p.name === newPack.name)
    if (existingPack) {
      newPack.name = `${newPack.name} (导入)`
    }
    
    try {
      await store.saveMapPack(newPack)
      mapPacks.value.push(newPack)
      
      // 统计导入数据
      const stats = {
        mainRegions: newPack.mapData.main_regions?.length || 0,
        subRegions: newPack.mapData.sub_regions?.length || 0,
        pois: newPack.mapData.points_of_interest?.length || 0
      }
      
      soundManager.playSuccess()
      dialog.alert(`导入成功！\n\n地图名称: ${newPack.name}\n主区域: ${stats.mainRegions} 个\n子区域: ${stats.subRegions} 个\n兴趣点: ${stats.pois} 个`)
    } catch (saveError) {
      console.error('保存导入的地图包失败:', saveError)
      dialog.alert('保存导入的地图包失败：' + saveError.message)
    }
  } catch (e) {
    console.error('导入失败:', e)
    dialog.alert('导入失败：' + e.message)
  }
  
  // 重置input
  event.target.value = ''
}

function exportPack(pack) {
  if (pack.isDefault) {
    dialog.alert('默认地图包不可导出')
    return
  }
  
  const exportData = {
    name: pack.name,
    description: pack.description,
    mapData: pack.mapData,
    exportedAt: new Date().toISOString(),
    version: '1.0'
  }
  
  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `地图包_${pack.name}_${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
  
  soundManager.playSuccess()
}

// AI生成地图
async function generateMapWithAI() {
  if (!hasApiConfig.value || !aiGenerateForm.value.theme) return
  
  isGenerating.value = true
  
  try {
    const api = store.currentApiConfig
    const baseUrl = api.useProxy ? api.proxyUrl : api.url
    
    const totalSubRegions = aiGenerateForm.value.regionCount * aiGenerateForm.value.subRegionCount
    
    const prompt = `你是一个地图设计师，请为一个游戏设计世界地图数据。

主题/世界观：${aiGenerateForm.value.theme}
详细描述：${aiGenerateForm.value.description || '无'}
大陆数量：${aiGenerateForm.value.regionCount}个
每个大陆子区域数量：${aiGenerateForm.value.subRegionCount}个（共约${totalSubRegions}个子区域）
兴趣点数量：${aiGenerateForm.value.poiCount}个

请生成一个JSON格式的地图数据，包含以下结构：
{
  "main_regions": [
    {
      "name": "大陆名称",
      "description": "大陆描述（50-100字）",
      "color": "#颜色代码（十六进制）",
      "points": [[x1,y1], [x2,y2], ...] // 多边形顶点坐标，形成封闭区域，坐标范围0-5000
    }
  ],
  "sub_regions": [
    {
      "name": "子区域名称（如王国、城邦、领地等）",
      "description": "子区域描述（30-50字）",
      "color": "#颜色代码（与所属大陆相近但有区分）",
      "main_region": "所属大陆名称（必须与main_regions中的name对应）",
      "points": [[x1,y1], [x2,y2], ...] // 子区域应在所属大陆范围内
    }
  ],
  "points_of_interest": [
    {
      "name": "地点名称",
      "description": "地点描述",
      "main_region": "所属大陆",
      "sub_region": "所属子区域（可选）",
      "x": 数字,
      "y": 数字
    }
  ]
}

注意：
1. 坐标范围为0-5000，地图尺寸为5000x3500
2. 多边形的点需要按顺序排列，形成封闭区域
3. 颜色使用不同的色调区分不同区域，子区域颜色应与所属大陆相近但有差异
4. 每个大陆都应该有${aiGenerateForm.value.subRegionCount}个子区域，子区域的points应在大陆范围内
5. 兴趣点坐标应该在对应大陆或子区域的多边形内部
6. 只返回JSON数据，不要其他说明

请直接返回JSON数据：`

    const callConfig = {
      ...api,
      temperature: api.temperature !== undefined ? api.temperature : 0.7,
      max_tokens: 8000,
      skipPromptBuild: true
    }
    
    const messages = [{ role: 'user', content: prompt }]
    
    const response = await callAI(callConfig, messages)
    const responseText = response.content || ''
    
    // 解析返回的JSON
    const jsonMatch = responseText.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('未能解析AI返回的地图数据')
    }
    
    const mapData = JSON.parse(jsonMatch[0])
    
    // 更新编辑中的地图包
    if (editingPack.value) {
      editingPack.value.mapData.main_regions = mapData.main_regions || []
      editingPack.value.mapData.sub_regions = mapData.sub_regions || []
      editingPack.value.mapData.points_of_interest = mapData.points_of_interest || []
      
      // 自动保存到数据库并更新列表
      try {
        await store.saveMapPack(editingPack.value)
        
        // 同步更新mapPacks列表
        const index = mapPacks.value.findIndex(p => p.id === editingPack.value.id)
        if (index >= 0) {
          mapPacks.value[index] = JSON.parse(JSON.stringify(editingPack.value))
        }
        
        console.log('[MapPackManager] AI生成的地图已保存:', {
          id: editingPack.value.id,
          mainRegions: editingPack.value.mapData.main_regions?.length,
          subRegions: editingPack.value.mapData.sub_regions?.length,
          pois: editingPack.value.mapData.points_of_interest?.length
        })
      } catch (saveError) {
        console.error('保存AI生成的地图失败:', saveError)
        dialog.alert('AI生成成功，但保存失败，请手动点击保存按钮')
      }
    }
    
    soundManager.playSuccess()
    showAIGenerateModal.value = false
    aiGenerateForm.value = { theme: '', description: '', regionCount: 5, subRegionCount: 2, poiCount: 10 }
    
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
    // 保存选择
    await store.setCurrentMapPackId(currentPackId.value)
  } catch (e) {
    console.warn('保存当前地图包ID失败:', e)
  }
  
  // 优先使用editingPack（可能包含未保存的更改），否则使用mapPacks列表中的数据
  let selectedPack = null
  if (editingPack.value && editingPack.value.id === currentPackId.value) {
    selectedPack = JSON.parse(JSON.stringify(editingPack.value))
  } else {
    selectedPack = mapPacks.value.find(p => p.id === currentPackId.value)
  }
  
  console.log('[MapPackManager] 确认选择地图包:', {
    id: selectedPack?.id,
    name: selectedPack?.name,
    mainRegions: selectedPack?.mapData?.main_regions?.length,
    subRegions: selectedPack?.mapData?.sub_regions?.length
  })
  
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
    loadMapPacks()
  }
})

watch(() => props.visible, (val) => {
  if (val) {
    loadMapPacks()
  }
})
</script>

<style scoped>
.map-pack-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  padding: 20px;
}

.map-pack-modal {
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
  width: 320px;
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

.action-btn.small {
  padding: 6px 10px;
  font-size: 11px;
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
}

.pack-meta i {
  margin-right: 4px;
}

.parent-region-badge {
  font-size: 10px;
  padding: 2px 6px;
  background: rgba(139, 69, 19, 0.3);
  border: 1px solid rgba(139, 69, 19, 0.5);
  border-radius: 4px;
  color: #daa520;
  margin-left: 8px;
}

.sub-region-item {
  border-left: 3px solid rgba(139, 69, 19, 0.5);
}

.sub-regions .list-header {
  border-color: rgba(139, 69, 19, 0.3);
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

/* 地图编辑区 */
.map-editor-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 16px;
  overflow-y: auto;
}

.map-info-form {
  margin-bottom: 20px;
}

.form-row {
  margin-bottom: 16px;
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

.size-inputs,
.coord-inputs {
  display: flex;
  align-items: center;
  gap: 10px;
}

.size-inputs input,
.coord-inputs input {
  flex: 1;
}

.size-inputs span {
  color: rgba(255, 255, 255, 0.5);
}

.color-picker-row {
  display: flex;
  gap: 10px;
}

.color-picker-row input[type="color"] {
  width: 50px;
  height: 38px;
  padding: 2px;
  cursor: pointer;
}

.color-picker-row input[type="text"] {
  flex: 1;
}

.form-hint {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
  margin-top: 4px;
}

/* 区域和兴趣点列表 */
.regions-list,
.poi-list {
  margin-bottom: 20px;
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

.regions-container,
.poi-container {
  max-height: 200px;
  overflow-y: auto;
}

.region-item,
.poi-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 8px;
  margin-bottom: 8px;
}

.region-color {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.poi-icon {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #d4a853;
}

.region-info,
.poi-info {
  flex: 1;
  min-width: 0;
}

.region-name,
.poi-name {
  font-size: 13px;
  font-weight: 500;
  color: #fff;
}

.region-desc,
.poi-location {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.5);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.region-actions,
.poi-actions {
  display: flex;
  gap: 4px;
}

.editor-actions {
  margin-top: auto;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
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
.regions-container::-webkit-scrollbar,
.poi-container::-webkit-scrollbar,
.map-editor-section::-webkit-scrollbar,
.sub-modal-body::-webkit-scrollbar {
  width: 6px;
}

.pack-list::-webkit-scrollbar-track,
.regions-container::-webkit-scrollbar-track,
.poi-container::-webkit-scrollbar-track,
.map-editor-section::-webkit-scrollbar-track,
.sub-modal-body::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 3px;
}

.pack-list::-webkit-scrollbar-thumb,
.regions-container::-webkit-scrollbar-thumb,
.poi-container::-webkit-scrollbar-thumb,
.map-editor-section::-webkit-scrollbar-thumb,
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
  
  .map-editor-section {
    min-height: 400px;
  }
}

@media (max-width: 600px) {
  .map-pack-modal {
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
}
</style>