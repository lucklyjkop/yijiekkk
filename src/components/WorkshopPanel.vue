<template>
  <div class="workshop-screen" style="z-index: 210;">
    <!-- 背景层 -->
    <div class="background-layer">
      <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
      <div class="bg-gradient"></div>
      <div class="bg-aurora"></div>
      <div class="bg-overlay"></div>
      <!-- 浮动粒子（位置和大小在挂载时一次性计算，避免每次重渲染都变更样式导致闪烁） -->
      <div class="floating-particles">
        <div
          class="particle"
          v-for="p in particles"
          :key="p.id"
          :style="p.style"
        ></div>
      </div>
    </div>

    <!-- 主体 -->
    <div class="main-content">
      <!-- 头部装饰 -->
      <div class="header-section">
        <div class="header-icon">
          <i class="fas fa-puzzle-piece"></i>
          <div class="icon-ring"></div>
        </div>
        <h2 class="page-title">创意工坊</h2>
        <p class="page-subtitle">CREATIVE WORKSHOP</p>
        <div class="title-decoration">
          <span class="deco-line left"></span>
          <span class="deco-diamond"></span>
          <span class="deco-line right"></span>
        </div>
      </div>

      <div class="workshop-card">
        <div class="card-border"></div>
        <div class="card-shine"></div>
        
        <!-- 顶部分类页签 -->
        <div class="workshop-tabs">
          <button
            v-for="tab in mainTabs"
            :key="tab.id"
            :class="['tab-btn', { active: currentTab === tab.id }]"
            @click="currentTab = tab.id"
          >
            <i :class="tab.icon"></i>
            <span>{{ tab.name }}</span>
            <div class="tab-indicator" v-if="currentTab === tab.id"></div>
          </button>
        </div>

        <!-- 主体内容区 -->
        <div class="workshop-body">
        
        <!-- 浏览工坊 (Market) -->
        <div v-if="currentTab === 'market'" class="tab-content market-view">
          <!-- 搜索与筛选栏 -->
          <div class="filter-bar">
            <div class="search-box">
              <i class="fas fa-search search-icon"></i>
              <input 
                type="text" 
                v-model="searchQuery" 
                placeholder="搜索作品..." 
                @keyup.enter="handleSearch"
              />
              <div class="search-glow"></div>
            </div>
            
            <div class="filter-group">
              <div class="select-wrapper">
                <select v-model="selectedCategory" @change="fetchItems(1)">
                  <option value="all">全部分类</option>
                  <option v-for="(name, key) in categories" :key="key" :value="key">{{ name }}</option>
                </select>
                <i class="fas fa-chevron-down select-arrow"></i>
              </div>
              
              <div class="select-wrapper">
                <select v-model="selectedSort" @change="fetchItems(1)">
                  <option value="newest">最新上传</option>
                  <option value="popular">最多点赞</option>
                  <option value="downloads">最多下载</option>
                </select>
                <i class="fas fa-chevron-down select-arrow"></i>
              </div>
            </div>
          </div>

          <!-- 物品列表 -->
          <div class="items-grid" v-if="!loading && items.length > 0">
            <div class="item-card" v-for="item in items" :key="item.id">
              <div class="item-card-glow"></div>
              <div class="item-card-border"></div>
              <div class="item-clickable-area" @click="openPreview(item)">
                <div class="item-cover">
                  <div class="cover-skeleton"></div>
                  <img
                    v-if="getCoverUrl(item)"
                    :src="getCoverUrl(item)"
                    :alt="item.title"
                    loading="lazy"
                    class="cover-img"
                  />
                  <div v-if="!item.image_url" class="no-cover-placeholder">
                    <i class="fas fa-box-open"></i>
                  </div>
                  <div class="cover-overlay"></div>
                  <div class="category-badge">
                    <i class="fas fa-tag"></i>
                    {{ categories[item.category] || '其他' }}
                  </div>
                </div>
                <div class="item-info">
                  <h3 class="item-title" :title="item.title">{{ item.title }}</h3>
                  <p class="item-author">
                    <i class="fas fa-user-circle"></i>
                    {{ item.author_name || '佚名' }}
                  </p>
                  <p class="item-desc">{{ item.description || '暂无描述' }}</p>
                </div>
              </div>
              <div class="item-footer">
                <div class="item-stats">
                  <span class="stat-item" :class="{ 'liked': item.isLiked }" @click="toggleLike(item)">
                    <i class="fas fa-heart"></i>
                    <span>{{ item.likes }}</span>
                  </span>
                  <span class="stat-item downloads-stat">
                    <i class="fas fa-download"></i>
                    <span>{{ item.downloads }}</span>
                  </span>
                </div>
                <button class="download-btn" @click="handleDownload(item)">
                  <i class="fas fa-magic"></i>
                  <span>导入</span>
                  <div class="btn-shine"></div>
                </button>
              </div>
            </div>
          </div>
          
          <!-- 空状态 -->
          <div v-if="!loading && items.length === 0" class="empty-state">
            <div class="empty-icon-wrapper">
              <i class="fas fa-ghost empty-icon"></i>
              <div class="empty-glow"></div>
            </div>
            <p class="empty-title">没有找到相关作品</p>
            <p class="empty-tip">请尝试切换分类、排序，或修改关键词</p>
          </div>

          <!-- 加载中 -->
          <div v-if="loading" class="loading-state">
            <div class="loading-spinner">
              <div class="spinner-ring"></div>
              <div class="spinner-ring inner"></div>
              <i class="fas fa-wand-magic-sparkles spinner-icon"></i>
            </div>
            <p>正在连接中...</p>
          </div>

          <!-- 分页 -->
          <div class="pagination" v-if="totalPages > 1">
            <button :disabled="currentPage === 1" @click="fetchItems(currentPage - 1)" class="page-btn">
              <i class="fas fa-chevron-left"></i>
            </button>
            <div class="page-info">
              <span class="current-page">{{ currentPage }}</span>
              <span class="page-sep">/</span>
              <span class="total-pages">{{ totalPages }}</span>
            </div>
            <button :disabled="currentPage === totalPages" @click="fetchItems(currentPage + 1)" class="page-btn">
              <i class="fas fa-chevron-right"></i>
            </button>
          </div>
        </div>

        <!-- 我的作品 (My Items) -->
        <div v-if="currentTab === 'my_items'" class="tab-content my-items-view">
          <div class="my-items-header">
            <div class="my-items-title-group">
              <h3 class="my-items-title">
                <i class="fas fa-scroll"></i>
                我上传的作品
              </h3>
              <p class="my-items-subtitle">管理你发布的资源包与审核状态</p>
            </div>
            <button class="upload-new-btn" @click="openUploadModal()">
              <i class="fas fa-cloud-upload-alt"></i>
              <span>上传新作品</span>
              <div class="btn-shine"></div>
            </button>
          </div>

          <div class="items-grid" v-if="!loadingMyItems && myItems.length > 0">
            <div class="item-card my-item-card" v-for="item in myItems" :key="item.id">
              <div class="item-card-glow"></div>
              <div class="item-card-border"></div>
              <div class="status-ribbon" :class="'status-' + item.status">
                <i :class="item.status === 'approved' ? 'fas fa-check' : item.status === 'rejected' ? 'fas fa-times' : 'fas fa-clock'"></i>
                {{ formatStatus(item.status) }}
              </div>
              <div class="item-clickable-area" @click="openPreview(item)">
                <div class="item-cover">
                  <div class="cover-skeleton"></div>
                  <img
                    v-if="getCoverUrl(item)"
                    :src="getCoverUrl(item)"
                    :alt="item.title"
                    loading="lazy"
                    class="cover-img"
                  />
                  <div v-if="!item.image_url" class="no-cover-placeholder">
                    <i class="fas fa-box-open"></i>
                  </div>
                  <div class="cover-overlay"></div>
                  <div class="category-badge">
                    <i class="fas fa-tag"></i>
                    {{ categories[item.category] || '其他' }}
                  </div>
                </div>
                <div class="item-info">
                  <h3 class="item-title">{{ item.title }}</h3>
                  <p class="item-desc">{{ item.description || '暂无描述' }}</p>
                  <div class="my-item-stats">
                    <span><i class="fas fa-heart"></i> {{ item.likes }}</span>
                    <span><i class="fas fa-download"></i> {{ item.downloads }}</span>
                  </div>
                </div>
              </div>
              <div class="item-actions">
                <button class="action-edit-btn" @click="openUploadModal(item)">
                  <i class="fas fa-edit"></i>
                  <span>修改</span>
                </button>
                <button class="action-delete-btn" @click="confirmDelete(item)">
                  <i class="fas fa-trash-alt"></i>
                  <span>删除</span>
                </button>
              </div>
            </div>
          </div>

          <div v-if="!loadingMyItems && myItems.length === 0" class="empty-state">
            <div class="empty-icon-wrapper">
              <i class="fas fa-box-open empty-icon"></i>
              <div class="empty-glow"></div>
            </div>
            <p class="empty-title">你还没有上传过任何作品</p>
            <p class="empty-tip">点击上方按钮开始创作吧</p>
          </div>
        </div>
      </div>

      <!-- 底部操作栏 -->
      <div class="bottom-action-bar">
        <button class="back-btn" @click="$emit('close')">
          <i class="fas fa-arrow-left"></i>
          <span>返回</span>
        </button>
      </div>
    </div>
  </div>

    <!-- 上传/编辑 模态框 -->
    <Transition name="modal-fade">
      <div v-if="showUploadModal" class="upload-modal-overlay upload-editor-overlay" @click.self="showUploadModal = false">
        <div class="upload-modal upload-editor-modal">
          <div class="modal-frame-glow"></div>
          <div class="modal-frame-noise"></div>

          <div class="modal-header">
            <div class="modal-header-left">
              <div class="modal-header-icon">
                <i :class="editMode ? 'fas fa-edit' : 'fas fa-cloud-upload-alt'"></i>
              </div>
              <div class="modal-heading">
                <h3 class="modal-title">{{ editMode ? '修改作品' : '上传新作品' }}</h3>
                <p class="modal-subtitle">
                  {{ editMode ? '微调信息并再次发布到创意工坊' : '将你的创意打包成可分享的魔法卷轴' }}
                </p>
              </div>
            </div>
            <button class="modal-close" @click="showUploadModal = false">
              <i class="fas fa-times"></i>
            </button>
          </div>

          <form @submit.prevent="submitUpload" class="upload-form">
            <section class="upload-section">
              <div class="section-header">
                <div class="section-title-wrap">
                  <span class="section-icon"><i class="fas fa-feather-alt"></i></span>
                  <h4 class="section-title">基础信息</h4>
                </div>
                <span class="section-hint">带 <span class="required">*</span> 为必填项</span>
              </div>

              <div class="section-body">
                <div class="form-group">
                  <label class="form-label">
                    <i class="fas fa-heading"></i>
                    作品标题 <span class="required">*</span>
                  </label>
                  <input type="text" v-model="uploadForm.title" required maxlength="50" class="form-input form-input-lg" placeholder="输入响亮的标题" />
                </div>

                <div class="form-group">
                  <label class="form-label">
                    <i class="fas fa-folder"></i>
                    作品分类 <span class="required">*</span>
                  </label>
                  <div class="select-wrapper modal-select">
                    <select v-model="uploadForm.category" required @change="loadLocalResources" :disabled="editMode">
                      <option value="" disabled>请选择要上传的内容类型...</option>
                      <option v-for="(name, key) in categories" :key="key" :value="key">{{ name }}</option>
                    </select>
                    <i class="fas fa-chevron-down select-arrow"></i>
                  </div>
                  <p v-if="editMode" class="file-hint subtle">
                    <i class="fas fa-lock"></i>
                    修改模式下不可变更分类
                  </p>
                </div>

                <div class="form-group">
                  <label class="form-label">
                    <i class="fas fa-align-left"></i>
                    作品描述
                  </label>
                  <textarea v-model="uploadForm.description" rows="3" class="form-textarea" placeholder="详细介绍你的作品..."></textarea>
                </div>
              </div>
            </section>

            <section class="upload-section">
              <div class="section-header">
                <div class="section-title-wrap">
                  <span class="section-icon"><i class="fas fa-cube"></i></span>
                  <h4 class="section-title">{{ uploadForm.category === 'nai_style' ? '画师串内容' : '资源文件' }}</h4>
                </div>
                <span class="section-hint">{{ editMode ? '当前为修改模式' : '将自动打包本地配置' }}</span>
              </div>

              <div class="section-body">
                <!-- 在新增模式下显示资源选择 -->
                <div class="form-group">
                  <template v-if="editMode && !uploadForm.replaceResource">
                    <label class="form-label">
                      <i class="fas fa-lock"></i>
                      数据文件 <span class="file-hint-inline">(保持当前线上版本)</span>
                    </label>
                    <div class="locked-file-hint">
                      <i class="fas fa-lock"></i>
                      已使用最近发布的文件版本。勾选下方选项可替换为本地新版本。
                    </div>
                    <label class="checkbox-label" style="margin-top: 12px; display: flex; align-items: center; gap: 8px; cursor: pointer;">
                      <input type="checkbox" v-model="uploadForm.replaceResource" @change="loadLocalResources" />
                      <span style="font-size: 13px; color: #f3ce84;">我要替换资源文件 (提交后需重新审核)</span>
                    </label>
                  </template>

                  <template v-if="!editMode || uploadForm.replaceResource">
                    <label class="form-label">
                      <i class="fas fa-box-open"></i>
                      选择要打包的游戏内资源 <span class="required">*</span>
                    </label>
                    <div class="select-wrapper modal-select resource-select" v-if="uploadForm.category">
                      <select v-model="uploadForm.selectedResourceId" required @change="onResourceSelected">
                        <option value="" disabled>请选择具体的资源包...</option>
                        <option v-for="res in localResources" :key="res.id" :value="res.id">{{ res.name }}</option>
                      </select>
                      <i class="fas fa-chevron-down select-arrow"></i>
                    </div>

                    <div v-else class="file-hint-box">
                      <i class="fas fa-info-circle"></i>
                      请先选择作品分类...
                    </div>

                    <p v-if="uploadForm.category && localResources.length === 0 && !loadingResources" class="file-hint warning">
                      <i class="fas fa-exclamation-triangle"></i>
                      没有找到可上传的资源，请先在游戏内创建配置
                    </p>
                    <p v-if="loadingResources" class="file-hint">
                      <i class="fas fa-spinner fa-spin"></i>
                      加载资源中...
                    </p>
                    
                    <label v-if="editMode" class="checkbox-label" style="margin-top: 12px; display: flex; align-items: center; gap: 8px; cursor: pointer;">
                      <input type="checkbox" v-model="uploadForm.replaceResource" @change="loadLocalResources" />
                      <span style="font-size: 13px; color: #f3ce84;">撤销替换，保留线上版本</span>
                    </label>
                  </template>
                </div>
              </div>
            </section>

            <section class="upload-section">
              <div class="section-header">
                <div class="section-title-wrap">
                  <span class="section-icon"><i class="fas fa-image"></i></span>
                  <h4 class="section-title">封面图片</h4>
                </div>
                <span class="section-hint">可选项</span>
              </div>

              <div class="section-body">
                <!-- DLC 内置封面提示 -->
                <div v-if="dlcBuiltinCoverUrl" class="dlc-builtin-cover-hint" style="margin-bottom: 12px;">
                  <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                    <i class="fas fa-check-circle" style="color: #4ade80;"></i>
                    <span style="font-size: 13px; color: #4ade80;">已有内置封面图片，可上传新图片覆盖</span>
                  </div>
                  <img :src="dlcBuiltinCoverUrl" alt="DLC内置封面" style="max-width: 200px; max-height: 120px; border-radius: 6px; border: 1px solid rgba(212, 168, 83, 0.3); object-fit: cover;" />
                </div>

                <div class="file-upload-area">
                  <input type="file" ref="imageFileRef" accept="image/png, image/jpeg, image/webp" class="file-input themed-file-input" />
                  <p class="file-hint">
                    <i class="fas fa-wand-magic-sparkles"></i>
                    {{ dlcBuiltinCoverUrl ? '上传新图片将覆盖内置封面' : '建议比例 16:9，最大 5MB' }}
                  </p>
                  <p class="file-hint subtle">
                    <i class="fas fa-info-circle"></i>
                    封面仅影响工坊展示，不影响实际导入内容
                  </p>
                </div>
              </div>
            </section>

            <div class="modal-actions">
              <button type="button" class="modal-cancel-btn" @click="showUploadModal = false">
                <i class="fas fa-times"></i>
                取消
              </button>
              <button type="submit" class="modal-submit-btn" :disabled="uploading || (!editMode && !uploadForm.selectedResourceId) || (editMode && uploadForm.replaceResource && !uploadForm.selectedResourceId)">
                <i :class="uploading ? 'fas fa-spinner fa-spin' : (editMode ? 'fas fa-save' : 'fas fa-upload')"></i>
                {{ uploading ? '上传中...' : (editMode ? '保存修改' : '确认上传') }}
                <div class="btn-shine"></div>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>

    <!-- 预览模态框 -->
    <Transition name="modal-fade">
    <div v-if="showPreviewModal" class="upload-modal-overlay" @click.self="closePreview">
      <div class="upload-modal preview-modal">
        <div class="modal-header preview-header">
          <h3 class="modal-title preview-title">预览作品</h3>
          <button class="modal-close preview-close" @click="closePreview">
            <i class="fas fa-times"></i>
          </button>
        </div>
        
        <div class="preview-content">
          <div class="preview-base-info" v-if="previewItem">
            <div class="preview-cover-wrap">
              <div class="preview-cover">
                <img
                  v-if="getPreviewCoverUrl(previewItem)"
                  :src="getPreviewCoverUrl(previewItem)"
                  :alt="previewItem.title"
                  class="preview-cover-img"
                  loading="eager"
                />
                <i v-else class="fas fa-box-open placeholder-icon"></i>
              </div>
            </div>
            <div class="preview-info-text">
              <h2 class="preview-main-title">{{ previewItem.title }}</h2>
              <div class="preview-meta">
                <span class="preview-author"><i class="fas fa-user-circle"></i> {{ previewItem.author_name || '佚名' }}</span>
                <span class="preview-category-tag"><i class="fas fa-tag"></i> {{ categories[previewItem.category] || '其他' }}</span>
              </div>
              <div class="preview-stats">
                <span><i class="fas fa-heart"></i> {{ previewItem.likes }}</span>
                <span><i class="fas fa-download"></i> {{ previewItem.downloads }}</span>
              </div>
            </div>
          </div>
          
          <div class="preview-description-box" v-if="previewItem?.description">
            <h4 class="preview-section-title">作品描述</h4>
            <p class="preview-description-text">{{ previewItem.description }}</p>
          </div>

          <div v-if="loadingPreview" class="loading-state">
            <div class="loading-spinner" style="width: 40px; height: 40px; margin-bottom: 10px;">
              <div class="spinner-ring"></div>
              <div class="spinner-ring inner"></div>
            </div>
            <p>正在连接中...</p>
          </div>
          <div v-else-if="previewError" class="empty-state">
            <i class="fas fa-exclamation-triangle" style="font-size: 30px; color: #f87171; margin-bottom: 10px;"></i>
            <p>{{ previewError }}</p>
          </div>
          <div v-else class="preview-data">
            <div class="preview-list">
              <h4 class="preview-section-title">内容详情 ({{ previewList.length }})</h4>
              <div v-for="(pItem, index) in previewList" :key="index" class="preview-list-item">
                <span v-if="pItem.tag" class="preview-tag">[{{ pItem.tag }}]</span>
                <span class="preview-name">{{ pItem.name }}:</span>
                <span class="preview-desc">{{ pItem.desc }}</span>
              </div>
            </div>
          </div>
        </div>
        
        <div class="modal-actions preview-actions">
          <button class="download-btn preview-download-btn" @click="handleDownload(previewItem)">
            <i class="fas fa-magic"></i> 导入
            <div class="btn-shine"></div>
          </button>
        </div>
      </div>
    </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useAppStore } from '../stores/appStore'
import { useDialog } from '../composables/useDialog'
import { useNotification } from '../composables/useNotification'
import startBg from '../assets/start_bg.jpg'

const emit = defineEmits(['close'])

const store = useAppStore()
const dialog = useDialog()
const notification = useNotification()

// 浮动粒子（仅在组件初始化时计算一次，避免响应式重渲染时 Math.random() 不停变化导致闪屏）
const particles = Object.freeze(
  Array.from({ length: 12 }, (_, i) => ({
    id: i,
    style: {
      '--delay': (i * 0.8) + 's',
      '--x': (Math.random() * 100) + '%',
      '--size': (2 + Math.random() * 3) + 'px'
    }
  }))
)

// 基础状态
const currentTab = ref('market')
const mainTabs = [
  { id: 'market', name: '浏览工坊', icon: 'fas fa-compass' },
  { id: 'my_items', name: '我的作品', icon: 'fas fa-folder-open' }
]

const categories = {
  'trpg_script': '跑团剧本',
  'race': '种族包',
  'talent': '天赋包',
  'map': '地图包',
  'worldbook': '世界书',
  'dlc': 'DLC扩展包',
  'prompt_optimize': '正文优化预设',
  'prompt_variable': '变量提示词预设',
  'nai_style': 'NAI画师串',
  'avatar_frame': '头像框',
  'avatar': '动态头像',
  'chat_bubble': '聊天气泡'
}

const isDefaultWorkshopResource = (category, resource = null) => {
  if (!resource || typeof resource !== 'object') return false

  const id = String(resource.id || '').trim()
  const name = String(resource.name || '').trim()

  if (category === 'dlc') {
    return resource.isBuiltin === true || resource.editable === false || name === '异界转生录'
  }

  if (category === 'race' || category === 'map' || category === 'worldbook') {
    return id === 'default' || id === 'system_default'
  }

  if (category === 'talent') {
    return id === 'default' || id === 'system_default' || name === '异界转生录天赋包'
  }

  return false
}

const getDefaultResourceBlockMessage = (category) => {
  return category === 'dlc'
    ? '默认原版 DLC 不可上传，请选择自定义 DLC。'
    : '默认作品不可上传，请选择自定义资源。'
}

const filterUploadableResources = (category, resources = []) => {
  return Array.isArray(resources)
    ? resources.filter(resource => !isDefaultWorkshopResource(category, resource))
    : []
}

// ================= 市场浏览 =================
const items = ref([])
const loading = ref(false)
const currentPage = ref(1)
const totalPages = ref(1)
const searchQuery = ref('')
const selectedCategory = ref('all')
const selectedSort = ref('newest')

const API_BASE_URL = 'https://api.yijzsl.online/api'

const handleAuthError = (res) => {
  if (res.status === 401 || res.status === 403) {
    store.token = null
    localStorage.removeItem('yishijie_token')
    window.dispatchEvent(new Event('force-logout'))
    return true
  }
  return false
}

const getApiUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  if (path.startsWith('/uploads')) {
    return `${API_BASE_URL.replace(/\/api$/, '')}/api${path}`;
  }
  return `${API_BASE_URL.replace(/\/api$/, '')}${path}`;
}

/**
 * 获取列表卡片封面 URL：优先使用缩略图，回退到原图
 */
const getCoverUrl = (item) => {
  if (!item) return '';
  const thumbSrc = item.thumb_url ? getApiUrl(item.thumb_url) : '';
  if (thumbSrc) return thumbSrc;
  return item.image_url ? getApiUrl(item.image_url) : '';
}

const getPreviewCoverUrl = (item) => {
  if (!item) return '';
  const imageSrc = item.image_url ? getApiUrl(item.image_url) : '';
  if (imageSrc) return imageSrc;
  return item.thumb_url ? getApiUrl(item.thumb_url) : '';
}

const fetchItems = async (page = 1) => {
  loading.value = true
  currentPage.value = page
  try {
    let url = `${API_BASE_URL}/workshop/list?page=${page}&limit=12&sort=${selectedSort.value}`
    if (selectedCategory.value !== 'all') {
      url += `&category=${selectedCategory.value}`
    }
    if (searchQuery.value) {
      url += `&search=${encodeURIComponent(searchQuery.value)}`
    }

    const res = await fetch(url)
    const data = await res.json()
    if (data.success) {
      const fetchedItems = data.data

      // 批量获取点赞状态（单次请求替代 N+1）
      if (store.token && fetchedItems.length > 0) {
        try {
          const itemIds = fetchedItems.map(item => item.id)
          const likeRes = await fetch(`${API_BASE_URL}/workshop/batch-like-status`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${store.token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ itemIds })
          })
          if (!handleAuthError(likeRes)) {
            const likeData = await likeRes.json()
            if (likeData.success && likeData.likeMap) {
              for (const item of fetchedItems) {
                item.isLiked = !!likeData.likeMap[item.id]
              }
            }
          }
        } catch (e) {
          // 批量接口失败时静默降级，所有 isLiked 默认 false
          console.warn('批量获取点赞状态失败:', e)
          for (const item of fetchedItems) {
            item.isLiked = false
          }
        }
      }

      items.value = fetchedItems
      totalPages.value = data.pagination.totalPages
    } else {
      notification.show('获取列表失败', 'error')
    }
  } catch (error) {
    console.error(error)
    notification.show('网络错误', 'error')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  fetchItems(1)
}

const toggleLike = async (item) => {
  if (!store.token) {
    dialog.alert('请先登录账户才能点赞')
    return
  }
  try {
    const res = await fetch(`${API_BASE_URL}/workshop/${item.id}/like`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${store.token}` }
    })
    if (handleAuthError(res)) return;
    const data = await res.json()
    if (data.success) {
      item.likes = data.likes
      item.isLiked = data.isLiked
    } else {
      notification.show(data.message || '操作失败', 'error')
    }
  } catch (error) {
    notification.show('网络错误', 'error')
  }
}

// 导入各类资源的管理器或对应的处理方法
import { db } from '../utils/db'

// 组件挂载时检查 token 并尝试更新
onMounted(() => {
  const localToken = localStorage.getItem('yishijie_token')
  if (localToken && !store.token) {
    store.token = localToken
  }
  fetchItems(1)
})

// ================= 预览功能 =================
const showPreviewModal = ref(false)
const previewItem = ref(null)
const loadingPreview = ref(false)
const previewError = ref('')
const previewList = ref([])

const openPreview = async (item) => {
  previewItem.value = item
  showPreviewModal.value = true
  loadingPreview.value = true
  previewError.value = ''
  previewList.value = []
  
  try {
    const fileUrl = getApiUrl(item.file_url)
    const response = await fetch(fileUrl)
    if (!response.ok) throw new Error('无法获取文件')
    
    const textContent = await response.text()
    let parsedData
    try {
      parsedData = JSON.parse(textContent)
    } catch (e) {
      throw new Error('文件格式解析失败')
    }
    
    previewList.value = formatPreviewData(item.category, parsedData)
  } catch (err) {
    previewError.value = err.message
  } finally {
    loadingPreview.value = false
  }
}

const closePreview = () => {
  showPreviewModal.value = false
  previewItem.value = null
}

const getRarityName = (rarity) => {
  const map = {
    'common': '普通',
    'uncommon': '稀有',
    'rare': '罕见',
    'epic': '史诗',
    'legendary': '传说',
    'mythic': '神迹'
  }
  return map[rarity] || rarity
}

const formatPreviewData = (category, data) => {
  let list = []
  try {
    if (category === 'race') {
      const arr = Array.isArray(data) ? data : (data.races || [data])
      list = arr.map(r => ({ name: r.name, desc: r.description }))
    } else if (category === 'talent') {
      const arr = Array.isArray(data) ? data : (data.talents || [data])
      list = arr.map(t => ({ tag: getRarityName(t.rarity), name: t.name, desc: t.description }))
    } else if (category === 'map') {
      const arr = Array.isArray(data) ? data : (data.regions || [data])
      list = arr.map(m => ({ name: m.name, desc: m.description }))
    } else if (category === 'worldbook') {
      const arr = Array.isArray(data) ? data : (data.entries || [data])
      list = arr.map(e => ({ tag: e.keys?.join(', '), name: e.name || '词条', desc: e.content }))
    } else if (category === 'dlc') {
      const pack = data && typeof data.pack === 'object' && !Array.isArray(data.pack) ? data.pack : data
      const packData = pack && typeof pack.data === 'object' && !Array.isArray(pack.data) ? pack.data : {}
      list = [
        { name: 'DLC 标题', desc: pack.title || pack.name || '未命名DLC' },
        { name: '副标题', desc: pack.subtitle || '无' },
        { name: '简介', desc: pack.description || '暂无描述' },
        { name: '难度数量', desc: `${Array.isArray(packData.difficulties) ? packData.difficulties.length : 0}项` },
        { name: '时代数量', desc: `${Array.isArray(packData.eras) ? packData.eras.length : 0}项` },
        { name: '种族数量', desc: `${Array.isArray(packData.races) ? packData.races.length : 0}项` },
        { name: '天赋数量', desc: `${Array.isArray(packData.talents) ? packData.talents.length : 0}项` },
        { name: '地图', desc: packData.mapPack?.name || '未设置' },
        { name: '世界书包', desc: `${Array.isArray(packData.worldBookPacks) ? packData.worldBookPacks.length : 0}组` }
      ]
    } else if (category === 'prompt_variable') {
      list = [{ name: data.name || '变量预设', desc: data.description || '包含变量定义的预设包' }]
    } else if (category === 'prompt_optimize') {
      const arr = Array.isArray(data) ? data : (data.regexes || [data])
      list = arr.map(r => ({ name: r.scriptName || '替换规则', desc: `匹配: ${r.regex} -> 替换: ${r.replacement}` }))
    } else if (category === 'nai_style') {
      list = [
        { name: '正面提示词', desc: data.positivePrompt },
        { name: '负面提示词', desc: data.negativePrompt }
      ]
    } else if (category === 'avatar_frame' || category === 'avatar' || category === 'chat_bubble') {
        list = [
            { name: '装扮名称', desc: data.name },
            { name: '类型', desc: category }
        ]
    } else if (category === 'trpg_script') {
      const charCount = Array.isArray(data.pregenCharacters) ? data.pregenCharacters.length : 0;
      const clueCount = Array.isArray(data.clues) ? data.clues.length : 0;
      const diceName = data.diceType === 0 ? '无骰子' : `D${data.diceType || 20}`;
      list = [
        { name: '剧本名称', desc: data.name || '未知' },
        { name: '联机人数', desc: `${data.playerCount || charCount}人` },
        { name: '核心骰子', desc: diceName },
        { name: '背景故事', desc: data.background || '无' },
        { name: '包含预设卡', desc: `${charCount}张` },
        { name: '包含线索', desc: `${clueCount}条` },
      ]
    } else {
      list = [{ name: '未知', desc: '暂不支持预览该内容格式' }]
    }
  } catch(e) {
    list = [{ name: '解析错误', desc: '数据格式异常' }]
  }
  return list
}

// 下载处理逻辑
const handleDownload = async (item) => {
  try {
    const fileUrl = getApiUrl(item.file_url)
    const confirmed = await dialog.confirm(`是否确定下载并导入 [${item.title}] ?`)
    if (!confirmed) return

    notification.show('正在下载...', 'info')
    
    fetch(`${API_BASE_URL}/workshop/${item.id}/download`, { method: 'POST' }).catch(e => console.error(e))

    const response = await fetch(fileUrl)
    if (!response.ok) throw new Error('文件下载失败')
    
    const textContent = await response.text()
    let parsedData
    try {
      parsedData = JSON.parse(textContent)
    } catch (e) {
      throw new Error('不支持的文件格式或文件已损坏')
    }

    await importItemData(item.category, item.title, parsedData)
    
    item.downloads++
    
    if (item.category === 'dlc') {
      await dialog.alert(`[${item.title}] 已成功下载并导入！\n\n该 DLC 扩展包已存入本地，请在开始界面右上角的"DLC 扩展内容"中查看、应用或编辑。`)
    } else if (item.category === 'nai_style') {
      await dialog.alert(`[${item.title}] 已成功下载并导入！\n\n该画师串预设已存入本地，请在"文生图设置 -> 画师串预设"中选择使用。`)
    } else if (item.category === 'trpg_script') {
      await dialog.alert(`[${item.title}] 已成功下载并导入！\n\n该跑团剧本已存入本地，请在联机模式的"我的剧本"中查看。`)
    } else {
      await dialog.alert(`[${item.title}] 已成功下载并导入！\n\n该资源已添加到您的本地数据中，可在对应的设置面板中查看和管理。`)
    }
  } catch (error) {
    console.error('下载失败:', error)
    notification.show(error.message || '下载或解析失败', 'error')
  }
}

// 对应 7 种分类的数据写入逻辑
const importItemData = async (category, title, data) => {
  switch (category) {
    case 'race':
      await db.saveRacePack({
        id: 'workshop_' + Date.now(),
        name: title + ' (工坊)',
        races: Array.isArray(data) ? data : (data.races || [data]),
        enabled: true,
        createdAt: Date.now()
      })
      break
    case 'talent':
      await db.saveTalentPack({
        id: 'workshop_' + Date.now(),
        name: title + ' (工坊)',
        talents: Array.isArray(data) ? data : (data.talents || [data]),
        enabled: true,
        createdAt: Date.now()
      })
      break
    case 'map':
      await db.saveMapPack({
        id: 'workshop_' + Date.now(),
        name: title + ' (工坊)',
        description: data.description || '',
        mapData: data.mapData || data,
        enabled: true,
        createdAt: Date.now()
      })
      break
    case 'worldbook':
      await db.saveWorldInfoPack({
        id: 'workshop_' + Date.now(),
        name: title + ' (工坊)',
        entries: Array.isArray(data) ? data : (data.entries || [data]),
        enabled: true,
        createdAt: Date.now()
      })
      break
    case 'dlc': {
      const importedPack = await store.importDlcPack(data)
      if (!importedPack) {
        throw new Error('DLC 导入失败，请检查数据格式。')
      }
      break
    }
    case 'prompt_variable':
      const newVarPreset = {
        id: 'workshop_var_' + Date.now(),
        name: title + ' (工坊)',
        ...data
      }
      if (!store.globalConfig.variablePresets) store.globalConfig.variablePresets = []
      store.globalConfig.variablePresets.push(newVarPreset)
      await store.saveGlobalData()
      break
    case 'prompt_optimize':
      if (!store.globalConfig.regexScripts) store.globalConfig.regexScripts = []
      const regexArr = Array.isArray(data) ? data : (data.regexes || [])
      regexArr.forEach(reg => {
        store.globalConfig.regexScripts.push({
          id: 'workshop_reg_' + Date.now() + Math.random(),
          ...reg
        })
      })
      await store.saveGlobalData()
      break
    case 'nai_style':
      if (!store.globalConfig.naiPromptPresets) store.globalConfig.naiPromptPresets = []
      
      const newNaiPreset = {
        id: 'workshop_nai_' + Date.now(),
        name: title + ' (工坊)',
        positivePrompt: data.positivePrompt || '',
        negativePrompt: data.negativePrompt || ''
      }
      store.globalConfig.naiPromptPresets.push(newNaiPreset)
      await store.saveGlobalData()
      break
    case 'avatar_frame':
    case 'avatar':
    case 'chat_bubble':
       dialog.alert('装扮类资源请在装扮商店中查看和管理');
       break;
    case 'trpg_script':
      const allScenarios = await db.getAllScenarios();
      let importedName = data.name || title;
      // 检查同名
      if (allScenarios.some(s => String(s.name).trim() === String(importedName).trim())) {
        importedName = `${importedName} (工坊)`;
      }
      
      const newScenario = {
        ...data,
        id: 'scenario_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        name: importedName,
        isHistorical: false,
        updatedAt: Date.now()
      };
      
      // 清除可能残留的运行态
      if (newScenario.runtimeState) {
        newScenario.runtimeState = {
          storyMessages: [],
          playerVariables: {},
          characterVariables: {},
          updatedAt: Date.now(),
          lastRoomName: '',
          lastRoomId: null
        }
      }
      
      // 恢复人物形象到本地缓存
      if (Array.isArray(newScenario.pregenCharacters)) {
        for (const char of newScenario.pregenCharacters) {
          if (char.portrait && char.portrait.startsWith('data:')) {
            try {
              const response = await fetch(char.portrait);
              const blob = await response.blob();
              const newLocalId = 'scenario_char_portrait_' + char.id + '_' + Date.now();
              await db.saveImage(newLocalId, blob, 'scenario_character_portrait');
              
              char.portraitLocalId = newLocalId;
              char.portrait = ''; // 移除巨大的 base64 字符串
              char.portraitMime = blob.type;
              char.portraitSize = blob.size;
              char.portraitUpdatedAt = Date.now();
            } catch (err) {
              console.warn('恢复剧本人物形象失败:', char.name, err);
            }
          }
        }
      }
      
      await db.saveScenario(newScenario);
      break;
    default:
      dialog.alert(`已下载 [${title}] 的数据内容，但当前类别不支持自动安装。`)
      console.log('工坊数据:', data)
      break
  }
}

// ================= 我的作品 =================
const myItems = ref([])
const loadingMyItems = ref(false)

const formatStatus = (status) => {
  return {
    'pending': '审核中',
    'approved': '已通过',
    'rejected': '已拒绝'
  }[status] || status
}

const fetchMyItems = async () => {
  if (!store.token) return
  loadingMyItems.value = true
  try {
    const res = await fetch(`${API_BASE_URL}/workshop/my-items?limit=50`, {
      headers: { 'Authorization': `Bearer ${store.token}` }
    })
    if (handleAuthError(res)) return;
    const data = await res.json()
    if (data.success) {
      myItems.value = data.data
    }
  } catch (error) {
    console.error(error)
  } finally {
    loadingMyItems.value = false
  }
}

// ================= 上传与编辑 =================
const showUploadModal = ref(false)
const editMode = ref(false)
const uploading = ref(false)
const imageFileRef = ref(null)

const localResources = ref([])
const loadingResources = ref(false)
const dlcBuiltinCoverUrl = ref('')

const uploadForm = ref({
  id: null,
  title: '',
  category: '',
  description: '',
  selectedResourceId: '',
  replaceResource: false,
  naiPositive: '',
  naiNegative: ''
})

const loadLocalResources = async () => {
  localResources.value = []
  uploadForm.value.selectedResourceId = ''
  if (!uploadForm.value.category) return
  if (editMode.value && !uploadForm.value.replaceResource) return
  
  loadingResources.value = true
  try {
    const cat = uploadForm.value.category
    if (cat === 'race') {
      const packs = await store.getRacePacks()
      localResources.value = packs.filter(p => p.id !== 'default' && p.id !== 'system_default')
    } else if (cat === 'talent') {
      const packs = await store.getTalentPacks()
      localResources.value = packs.filter(p => p.id !== 'default' && p.id !== 'system_default' && p.name !== '异界转生录天赋包')
    } else if (cat === 'map') {
      const packs = await store.getMapPacks()
      localResources.value = packs.filter(p => p.id !== 'default' && p.id !== 'system_default')
    } else if (cat === 'worldbook') {
      const packs = await store.getWorldInfoPacks()
      localResources.value = packs.filter(p => p.id !== 'default' && p.id !== 'system_default')
    } else if (cat === 'dlc') {
      const packs = await store.getDlcPacks()
      localResources.value = packs.filter(p => !p.isBuiltin && p.editable !== false && p.name !== '异界转生录')
    } else if (cat === 'prompt_optimize') {
      const scripts = store.globalConfig.regexScripts || []
      localResources.value = scripts.map((s, idx) => ({ id: s.id || `reg_${idx}`, name: s.scriptName || '未命名脚本', data: s }))
    } else if (cat === 'prompt_variable') {
      const presets = store.globalConfig.variablePresets || []
      localResources.value = presets.map((p, idx) => ({ id: p.id || `var_${idx}`, name: p.name || '未命名变量预设', data: p }))
    } else if (cat === 'nai_style') {
      const presets = store.globalConfig.naiPromptPresets || []
      localResources.value = presets.map((p, idx) => ({ id: p.id || `nai_${idx}`, name: p.name || '未命名画师串', data: p }))
    } else if (cat === 'avatar_frame' || cat === 'avatar' || cat === 'chat_bubble') {
        const res = await fetch(`${API_BASE_URL}/cosmetics/my`);
        const data = await res.json();
        if (data.success) {
            localResources.value = data.data.filter(c => c.type === cat).map(c => ({ id: c.id, name: c.name, data: c }));
        } else {
            localResources.value = [];
        }
    } else if (cat === 'trpg_script') {
      const allScenarios = await db.getAllScenarios();
      localResources.value = allScenarios
        .filter(s => !s.isHistorical) // 仅允许初始剧本
        .map(s => ({
          id: s.id,
          name: s.name,
          data: s
        }));
    }
  } catch (error) {
    console.error('加载本地资源失败:', error)
  } finally {
    loadingResources.value = false
  }
}

const onResourceSelected = () => {
  const res = localResources.value.find(r => r.id === uploadForm.value.selectedResourceId)
  if (res && !uploadForm.value.title) {
    uploadForm.value.title = res.name
  }
  // DLC 内置封面检测
  dlcBuiltinCoverUrl.value = ''
  if (uploadForm.value.category === 'dlc' && res) {
    const coverImage = String(res.cover?.image || '').trim()
    if (coverImage && (coverImage.startsWith('data:') || coverImage.startsWith('http'))) {
      dlcBuiltinCoverUrl.value = coverImage
    }
  }
}

const openUploadModal = (item = null) => {
  if (!store.token) {
    dialog.alert('请先登录账户才能发布作品')
    return
  }
  localResources.value = []
  dlcBuiltinCoverUrl.value = ''
  if (item) {
    editMode.value = true
    uploadForm.value = {
      id: item.id,
      title: item.title,
      category: item.category,
      description: item.description,
      selectedResourceId: '',
      replaceResource: false,
      naiPositive: '',
      naiNegative: ''
    }
  } else {
    editMode.value = false
    uploadForm.value = { id: null, title: '', category: '', description: '', selectedResourceId: '', replaceResource: false, naiPositive: '', naiNegative: '' }
  }
  showUploadModal.value = true
}

const packageResourceToFile = async () => {
  const resId = uploadForm.value.selectedResourceId
  const cat = uploadForm.value.category
  let payload = null

  if (cat === 'race') {
    payload = await store.getRacePack(resId)
  } else if (cat === 'talent') {
    payload = await store.getTalentPack(resId)
  } else if (cat === 'map') {
    payload = await store.getMapPack(resId)
  } else if (cat === 'worldbook') {
    payload = await store.getWorldInfoPack(resId)
  } else if (cat === 'dlc') {
    payload = await store.exportDlcPack(resId)
  } else if (cat === 'nai_style') {
    const res = localResources.value.find(r => r.id === resId)
    if (res && res.data) {
      payload = {
        positivePrompt: res.data.positivePrompt || '',
        negativePrompt: res.data.negativePrompt || ''
      }
    }
  } else if (cat === 'trpg_script') {
    const res = localResources.value.find(r => r.id === resId)
    if (res && res.data) {
      payload = JSON.parse(JSON.stringify(res.data));
      
      // 处理人物形象打包：将本地 blob 转化为 base64 存入 payload
      if (Array.isArray(payload.pregenCharacters)) {
        for (const char of payload.pregenCharacters) {
          if (char.portraitLocalId) {
            try {
              const imageRecord = await db.getImage(char.portraitLocalId);
              if (imageRecord && imageRecord.data) {
                let base64Data = imageRecord.data;
                if (imageRecord.data instanceof Blob) {
                  base64Data = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(imageRecord.data);
                  });
                }
                char.portrait = base64Data;
              }
            } catch (err) {
              console.warn('打包剧本人物形象失败:', char.name, err);
            }
          }
        }
      }

      // 深度校验：禁止包含任何历史运行态数据
      const hasRuntimeData = payload.isHistorical ||
        (payload.runtimeState && (
          (Array.isArray(payload.runtimeState.storyMessages) && payload.runtimeState.storyMessages.length > 0) ||
          (payload.runtimeState.playerVariables && Object.keys(payload.runtimeState.playerVariables).length > 0) ||
          (payload.runtimeState.characterVariables && Object.keys(payload.runtimeState.characterVariables).length > 0)
        ));
        
      if (hasRuntimeData) {
        throw new Error('禁止上传历史剧本或包含运行态数据的剧本，请选择初始剧本。');
      }
    }
  } else if (cat === 'avatar_frame' || cat === 'avatar' || cat === 'chat_bubble') {
      const res = localResources.value.find(r => r.id === resId)
      payload = res ? res.data : null
  } else {
    const res = localResources.value.find(r => r.id === resId)
    payload = res ? res.data : null
  }

  if (!payload) throw new Error('无法读取到完整的资源数据')

  const jsonStr = JSON.stringify(payload, null, 2)
  const blob = new Blob([jsonStr], { type: 'application/json' })
  return new File([blob], `${cat}_${Date.now()}.json`, { type: 'application/json' })
}

const submitUpload = async () => {
  uploading.value = true
  const formData = new FormData()
  formData.append('title', uploadForm.value.title)
  formData.append('category', uploadForm.value.category)
  formData.append('description', uploadForm.value.description)
  
  if (imageFileRef.value && imageFileRef.value.files[0]) {
    formData.append('image', imageFileRef.value.files[0])
  }

  try {
    if (!editMode.value || (editMode.value && uploadForm.value.replaceResource)) {
      const dataFile = await packageResourceToFile()
      formData.append('file', dataFile)
    }

    // DLC 内置封面：如果用户没有手动上传封面但 DLC 有内置封面，自动转换为文件附加
    if (!formData.has('image') && !(imageFileRef.value && imageFileRef.value.files[0]) && dlcBuiltinCoverUrl.value) {
      try {
        const coverResponse = await fetch(dlcBuiltinCoverUrl.value)
        const coverBlob = await coverResponse.blob()
        const coverFile = new File([coverBlob], `dlc_cover_${Date.now()}.${coverBlob.type === 'image/png' ? 'png' : coverBlob.type === 'image/webp' ? 'webp' : 'jpg'}`, { type: coverBlob.type || 'image/jpeg' })
        formData.append('image', coverFile)
      } catch (coverErr) {
        console.warn('DLC 内置封面转换失败，将不附加封面:', coverErr)
      }
    }

    const url = editMode.value
      ? `${API_BASE_URL}/workshop/${uploadForm.value.id}`
      : `${API_BASE_URL}/workshop/upload`
      
    const method = editMode.value ? 'PUT' : 'POST'

    const res = await fetch(url, {
      method,
      headers: { 'Authorization': `Bearer ${store.token}` },
      body: formData
    })
    if (handleAuthError(res)) {
      throw new Error('登录已失效，请重新登录')
    }
    
    let data;
    try {
      data = await res.json()
    } catch (e) {
      if (res.status === 413) {
        throw new Error('上传的文件过大，服务器拒绝接收 (413)')
      } else if (!res.ok) {
        throw new Error(`服务器异常: HTTP ${res.status}`)
      } else {
        throw new Error('解析服务器响应失败')
      }
    }
    if (data.success) {
      notification.show(data.message, 'success')
      showUploadModal.value = false
      fetchMyItems()
    } else {
      notification.show(data.message || '上传失败', 'error')
    }
  } catch (error) {
    console.error(error)
    notification.show(error.message || '打包或上传过程发生错误', 'error')
  } finally {
    uploading.value = false
  }
}

const confirmDelete = async (item) => {
  const confirmed = await dialog.confirm('确定要删除这个作品吗？此操作不可恢复。')
  if (confirmed) {
    try {
      const res = await fetch(`${API_BASE_URL}/workshop/${item.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${store.token}` }
      })
      if (handleAuthError(res)) return;
      const data = await res.json()
      if (data.success) {
        notification.show('删除成功', 'success')
        fetchMyItems()
      } else {
        notification.show(data.message || '删除失败', 'error')
      }
    } catch (error) {
      notification.show('网络错误', 'error')
    }
  }
}

// 监听 Tab 切换
function normalizeWorkshopTabForAgent(value = '') {
  const text = String(value || '').trim().toLowerCase()
  if (['my_items', 'my-items', 'mine', '我的作品', '我上传的作品'].includes(text)) return 'my_items'
  return 'market'
}

function resolveWorkshopItemCandidate(payload = {}) {
  const itemId = String(payload?.itemId || payload?.id || '').trim()
  const title = String(payload?.title || payload?.name || payload?.target || '').trim().toLowerCase()
  const pool = [...items.value, ...myItems.value]
  return pool.find((item) => (
    (itemId && String(item?.id || '') === itemId) ||
    (title && String(item?.title || '').trim().toLowerCase() === title) ||
    (title && String(item?.title || '').trim().toLowerCase().includes(title))
  )) || null
}

function getAgentState() {
  let activePanelId = currentTab.value === 'my_items' ? 'start.workshop.my_items' : 'start.workshop.market'
  let activePanelLabel = currentTab.value === 'my_items' ? '我的作品' : '创意工坊市场'
  const groups = []

  if (showUploadModal.value) {
    activePanelId = 'start.workshop.upload'
    activePanelLabel = '上传作品弹窗'
    groups.push({
      label: '上传作品信息',
      items: [
        { name: uploadForm.value.title || '未命名作品', description: uploadForm.value.category || '未选择分类' }
      ]
    })
  } else if (showPreviewModal.value) {
    activePanelId = 'start.workshop.preview'
    activePanelLabel = '作品预览'
    groups.push({
      label: '预览内容',
      items: [
        { name: previewItem.value?.title || '未命名作品', description: previewItem.value?.category || '未知分类' },
        ...previewList.value.slice(0, 10).map((item) => ({
          name: item?.name || '未命名条目',
          description: item?.desc || ''
        }))
      ]
    })
  } else if (currentTab.value === 'my_items') {
    groups.push({
      label: '我的作品',
      items: myItems.value.slice(0, 12).map((item) => ({
        id: item.id,
        name: item.title || '未命名作品',
        description: formatStatus(item.status)
      }))
    })
  } else {
    groups.push({
      label: '工坊市场',
      items: items.value.slice(0, 12).map((item) => ({
        id: item.id,
        name: item.title || '未命名作品',
        description: categories[item.category] || '其他'
      }))
    })
  }

  return {
    activePanelId,
    activePanelLabel,
    currentTab: currentTab.value,
    showUploadModal: showUploadModal.value === true,
    showPreviewModal: showPreviewModal.value === true,
    previewItemTitle: previewItem.value?.title || '',
    groups
  }
}

async function switchTabForAgent(tab = 'market') {
  const nextTab = normalizeWorkshopTabForAgent(tab)
  if (currentTab.value !== nextTab) {
    currentTab.value = nextTab
    await nextTick()
  }
  if (nextTab === 'my_items' && (!store.token && !localStorage.getItem('yishijie_token'))) {
    throw new Error('当前未登录，无法查看“我的作品”。')
  }
  return `已打开${nextTab === 'my_items' ? '我的作品' : '创意工坊市场'}。`
}

async function openUploadModalForAgent(payload = {}) {
  if (payload?.itemId || payload?.id || payload?.title || payload?.name || payload?.target) {
    await switchTabForAgent('my_items')
    const target = resolveWorkshopItemCandidate(payload)
    if (!target) {
      throw new Error('未找到要修改的工坊作品。')
    }
    openUploadModal(target)
    return `已打开作品「${target.title || '未命名作品'}」的修改弹窗。`
  }

  openUploadModal()
  return '已打开上传作品弹窗。'
}

async function openPreviewForAgent(payload = {}) {
  const target = resolveWorkshopItemCandidate(payload)
  if (!target) {
    throw new Error('未找到要预览的工坊作品。')
  }
  await openPreview(target)
  return `已打开作品「${target.title || '未命名作品'}」的预览页。`
}

defineExpose({
  getAgentState,
  switchTabForAgent,
  openUploadModalForAgent,
  openPreviewForAgent
})

watch(currentTab, (newVal) => {
  if (newVal === 'market') {
    fetchItems(1)
  } else if (newVal === 'my_items') {
    if (!store.token && !localStorage.getItem('yishijie_token')) {
      dialog.alert('请先登录以查看我的作品').then(() => {
        currentTab.value = 'market'
      })
    } else {
      if (!store.token) {
        store.token = localStorage.getItem('yishijie_token')
      }
      fetchMyItems()
    }
  }
})
</script>

<style scoped>
/* ========== 核心变量 ========== */
/* ===== 蛋糕过渡入场支持：动画期间预挂载，结束后揭幕 ===== */
.workshop-screen.workshop-reveal-target {
  /* 默认隐藏（动画期间在下层预加载，但用户看不到） */
  opacity: 0;
  transform: translateZ(0);
  transition: opacity 0.45s ease;
  pointer-events: none;
  /* 强制独立合成层，防止移动端闪烁 */
  will-change: opacity;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
}
.workshop-screen.workshop-reveal-target.is-revealed {
  opacity: 1;
  transform: translateZ(0);
  pointer-events: all;
}
@media (prefers-reduced-motion: reduce) {
  .workshop-screen.workshop-reveal-target,
  .workshop-screen.workshop-reveal-target.is-revealed {
    transition: opacity 0.2s ease;
    transform: none;
    animation: none;
  }
}

.workshop-screen {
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
  --gold-light: #b8932d;
  --gold-dark: #5a4422;
  --gold-glow: rgba(212, 168, 83, 0.4);
  --gold-accent: #f4d08d;
  --bg-dark: #0f0f1a;
  --bg-card: var(--p5-white);
  --text-primary: #2a1f0e;
  --text-secondary: #6b5d45;
  --text-dim: #9a8c72;
  --glass-bg: var(--p5-white);
  --glass-border: var(--p5-black);
  --ws-primary: #c9a44a;
  --ws-glow: rgba(212, 168, 83, 0.4);
  --border-color: rgba(42, 31, 14, 0.15);
  --buff-color: #4ade80;
  --debuff-color: #c0392b;
  
  position: fixed;
  inset: 0;
  background: var(--bg-dark);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 200;
  font-family: 'Arial Black', 'Impact', 'Noto Sans SC', sans-serif;
}

/* ========== 背景层 ========== */
.background-layer {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  /* 强制独立合成层，避免移动端滚动时与父级 transform/filter 共享层而闪烁 */
  transform: translateZ(0);
  will-change: transform;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.bg-image {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  filter: blur(12px) brightness(0.4);
  /* 用 translate3d 触发 GPU 合成，减少 iOS WebView 的重绘闪烁 */
  transform: scale(1.08) translateZ(0);
  will-change: transform;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  contain: paint;
}

/* Android WebView：禁用模糊滤镜（性能差且会与父级 transform/clip-path 一起闪屏） */
.is-native-android .bg-image {
  filter: brightness(0.4);
  transform: scale(1.04) translateZ(0);
}
.is-native-android .bg-aurora,
.is-native-android .floating-particles {
  display: none;
}
.bg-gradient {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 20% 10%, rgba(212, 168, 83, 0.2) 0%, transparent 40%),
    radial-gradient(circle at 80% 90%, rgba(139, 110, 62, 0.12) 0%, transparent 35%),
    linear-gradient(180deg, rgba(210, 200, 180, 0.88) 0%, rgba(210, 200, 180, 0.94) 100%);
  transform: translateZ(0);
}
.bg-aurora {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(var(--p5-cream-dark) 1.2px, transparent 1.2px);
  background-size: 16px 16px;
  opacity: 0.35;
  transform: translateZ(0);
}
.bg-overlay { display: none; }

/* 浮动粒子 */
.floating-particles { position: absolute; inset: 0; pointer-events: none; }
.particle {
  position: absolute;
  width: var(--size);
  height: var(--size);
  background: var(--p5-gold);
  border-radius: 50%;
  left: var(--x);
  bottom: -10px;
  opacity: 0;
  animation: float-up 8s var(--delay) infinite;
  box-shadow: 2px 2px 0 var(--p5-black);
}
@keyframes float-up {
  0% { opacity: 0; transform: translateY(0) scale(0.5); }
  10% { opacity: 0.6; }
  90% { opacity: 0.1; }
  100% { opacity: 0; transform: translateY(-100vh) scale(0.2); }
}

/* ========== 主内容 ========== */
.main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 1050px;
  display: flex;
  flex-direction: column;
  padding: 20px;
  height: 92vh;
}

/* ========== 头部 ========== */
.header-section {
  text-align: center;
  margin-bottom: 16px;
  flex-shrink: 0;
}

.header-icon {
  position: relative;
  width: 60px;
  height: 60px;
  margin: 0 auto 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: #fff;
  background: var(--p5-gold);
  border: 3px solid var(--p5-black);
  border-radius: 50%;
  box-shadow: var(--p5-shadow);
  transform: rotate(-5deg);
  transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.header-icon:hover {
  transform: rotate(5deg) scale(1.1);
}

.icon-ring {
  display: none;
}

.page-title {
  display: inline-block;
  font-size: 26px;
  color: #fff;
  margin: 0 0 8px;
  letter-spacing: 2px;
  font-weight: 900;
  background: var(--p5-black);
  padding: 6px 22px;
  border-radius: var(--p5-radius-pill);
  border: 3px solid var(--p5-black);
  box-shadow: var(--p5-shadow);
  transform: rotate(-1deg);
}

.page-subtitle {
  font-size: 12px;
  color: var(--p5-gold);
  letter-spacing: 4px;
  margin-bottom: 10px;
  text-transform: uppercase;
  font-weight: 900;
}

.title-decoration {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.deco-line {
  width: 40px;
  height: 3px;
  border-radius: 2px;
}

.deco-line.left {
  background: var(--p5-gold);
}

.deco-line.right {
  background: var(--p5-gold);
}

.deco-diamond {
  width: 12px;
  height: 12px;
  background: var(--p5-gold);
  transform: rotate(45deg);
  border: 2px solid var(--p5-black);
  box-shadow: 2px 2px 0 var(--p5-black);
}

/* ========== 工坊卡片 ========== */
.workshop-card {
  position: relative;
  background: var(--p5-cream);
  background-image: radial-gradient(var(--p5-cream-dark) 1px, transparent 1px);
  background-size: 12px 12px;
  border: 3px solid var(--p5-black);
  border-radius: var(--p5-radius) var(--p5-radius) var(--p5-radius) 8px;
  box-shadow: 6px 6px 0px rgba(42,31,14,0.7);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex: 1;
  min-height: 0;
}

.card-border {
  display: none;
}

.card-shine {
  display: none;
}

/* 装饰圆点 */
.workshop-card::before {
  content: '';
  position: absolute;
  top: -25px;
  right: -25px;
  width: 90px;
  height: 90px;
  background: var(--p5-gold);
  border-radius: 50%;
  opacity: 0.15;
  pointer-events: none;
  z-index: 0;
}

.workshop-card::after {
  content: '';
  position: absolute;
  bottom: -20px;
  left: -20px;
  width: 70px;
  height: 70px;
  background: var(--p5-black);
  border-radius: 50%;
  opacity: 0.08;
  pointer-events: none;
  z-index: 0;
}

/* ========== 标签页 ========== */
.workshop-tabs {
  display: flex;
  gap: 8px;
  background: transparent;
  border-bottom: 2px dashed rgba(42, 31, 14, 0.15);
  padding: 14px 18px 12px;
  position: relative;
  z-index: 3;
}

.tab-btn {
  position: relative;
  padding: 10px 22px;
  background: var(--p5-white);
  border: 2px solid var(--p5-black);
  border-radius: var(--p5-radius-sm);
  color: var(--p5-black);
  font-size: 14px;
  font-weight: 900;
  font-family: inherit;
  cursor: pointer;
  box-shadow: 2px 2px 0 var(--p5-black);
  transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.2s ease, background 0.2s ease;
  display: flex;
  align-items: center;
  gap: 8px;
  letter-spacing: 0.5px;
}

.tab-btn i { font-size: 13px; transition: color 0.3s; color: var(--p5-gold); }

.tab-btn:hover {
  transform: translateY(-2px) rotate(1deg);
  box-shadow: 4px 4px 0 var(--p5-black);
}

.tab-btn.active {
  color: #fff;
  background: var(--p5-black);
  box-shadow: 3px 3px 0 var(--p5-gold);
  transform: rotate(-1deg);
}

.tab-btn.active i { color: var(--p5-gold); }

.tab-indicator {
  display: none;
}

/* ========== 内容区 ========== */
.workshop-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.workshop-body::-webkit-scrollbar { width: 5px; }
.workshop-body::-webkit-scrollbar-track { background: rgba(255,255,255,0.02); border-radius: 3px; }
.workshop-body::-webkit-scrollbar-thumb { background: rgba(212, 168, 83, 0.3); border-radius: 3px; }
.workshop-body::-webkit-scrollbar-thumb:hover { background: rgba(212, 168, 83, 0.5); }

/* ========== 搜索与筛选 ========== */
.filter-bar {
  display: flex;
  justify-content: space-between;
  margin-bottom: 22px;
  gap: 14px;
  flex-wrap: wrap;
}

.search-box {
  position: relative;
  flex: 1;
  min-width: 220px;
}

.search-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--gold-primary);
  font-size: 13px;
  opacity: 0.7;
  z-index: 2;
}

.search-box input {
  width: 100%;
  padding: 11px 14px 11px 38px;
  background: rgba(0,0,0,0.3);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 6px;
  color: var(--text-primary);
  font-size: 13px;
  transition: all 0.3s ease;
  position: relative;
  z-index: 1;
}

.search-box input::placeholder { color: var(--text-dim); }

.search-box input:focus {
  outline: none;
  border-color: var(--gold-primary);
  background: rgba(0,0,0,0.5);
  box-shadow: 0 0 0 2px rgba(212, 168, 83, 0.15);
}

.search-glow {
  position: absolute;
  inset: -1px;
  border-radius: 13px;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.1), transparent);
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.3s;
}

.search-box:focus-within .search-glow { opacity: 1; }

.filter-group {
  display: flex;
  gap: 10px;
}

.select-wrapper {
  position: relative;
}

.select-wrapper select {
  appearance: none;
  padding: 11px 36px 11px 14px;
  background: rgba(0,0,0,0.3);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 6px;
  color: var(--text-primary);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s ease;
  min-width: 110px;
}

.select-wrapper select:focus {
  outline: none;
  border-color: var(--gold-primary);
  background: rgba(0,0,0,0.5);
  box-shadow: 0 0 0 2px rgba(212, 168, 83, 0.15);
}

.select-wrapper select option {
  background: #1a1a2e;
  color: var(--text-primary);
}

.select-arrow {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--gold-primary);
  font-size: 10px;
  pointer-events: none;
  opacity: 0.6;
}

/* ========== 物品网格 ========== */
.items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
  gap: 18px;
}

.item-card {
  position: relative;
  background: var(--glass-bg);
  border-radius: 12px;
  backdrop-filter: blur(10px);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: all 0.35s cubic-bezier(0.25, 0.46, 0.45, 0.94);
}

.item-card-border {
  position: absolute;
  inset: 0;
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  pointer-events: none;
  z-index: 2;
  transition: all 0.35s ease;
}

.item-card-glow {
  position: absolute;
  inset: 0;
  border-radius: 12px;
  opacity: 0;
  transition: opacity 0.4s ease;
  pointer-events: none;
  z-index: 0;
  box-shadow: 0 8px 32px rgba(212, 168, 83, 0.12);
}

.item-card:hover {
  transform: translateY(-5px);
}

.item-card:hover .item-card-border {
  border-color: var(--gold-primary);
  box-shadow: 0 0 0 1px rgba(212, 168, 83, 0.15);
}

.item-card:hover .item-card-glow {
  opacity: 1;
}

.item-card:hover .item-card-glow {
  opacity: 1;
}

.item-clickable-area {
  display: flex;
  flex-direction: column;
  flex: 1;
  cursor: pointer;
}

.item-cover {
  height: 150px;
  position: relative;
  overflow: hidden;
  background: rgba(10, 8, 16, 0.72);
}

.cover-skeleton {
  position: absolute;
  inset: 0;
  z-index: 0;
  background:
    linear-gradient(120deg, rgba(212, 168, 83, 0.04) 25%, rgba(212, 168, 83, 0.12) 40%, rgba(212, 168, 83, 0.04) 55%),
    linear-gradient(135deg, rgba(255,255,255,0.03), rgba(212, 168, 83, 0.06));
  background-size: 220% 100%, 100% 100%;
  animation: workshop-cover-skeleton 1.5s linear infinite;
}

@keyframes workshop-cover-skeleton {
  0% { background-position: 200% 0, 0 0; }
  100% { background-position: -40% 0, 0 0; }
}

.cover-img {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 1;
  transform: scale(1);
  transition: transform 0.55s ease;
}

.item-card:hover .cover-img {
  transform: scale(1.03);
}

.cover-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  background: linear-gradient(180deg, transparent 40%, rgba(18, 16, 26, 0.9) 100%);
}

.no-cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.15) 0%, rgba(15, 15, 26, 0.8) 100%);
  font-size: 3rem;
  color: var(--gold-primary);
  opacity: 0.4;
  position: relative;
  z-index: 1;
}

.category-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  background: rgba(15, 15, 26, 0.7);
  border: 1px solid var(--gold-primary);
  color: var(--gold-light);
  padding: 4px 12px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 6px;
  letter-spacing: 1px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.5);
  backdrop-filter: blur(4px);
}

.category-badge i { font-size: 9px; }

.item-info {
  padding: 16px 20px 12px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.item-title {
  margin: 0 0 6px 0;
  font-size: 16px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--gold-light);
  font-weight: 600;
  letter-spacing: 0.5px;
}

.item-author {
  font-size: 12px;
  color: var(--text-dim);
  margin: 0 0 8px 0;
  display: flex;
  align-items: center;
  gap: 5px;
}

.item-author i { font-size: 11px; color: var(--gold-primary); opacity: 0.5; }

.item-desc {
  font-size: 13px;
  color: var(--text-secondary);
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.6;
  flex: 1;
  opacity: 0.9;
}

.item-footer {
  padding: 10px 16px 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid rgba(212, 168, 83, 0.08);
}

.item-stats {
  display: flex;
  gap: 14px;
  font-size: 13px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  transition: all 0.25s ease;
  color: var(--text-dim);
  padding: 4px 8px;
  border-radius: 8px;
}

.stat-item:hover {
  color: var(--debuff-color);
  background: rgba(248, 113, 113, 0.08);
}

.stat-item.liked {
  color: var(--debuff-color);
  text-shadow: 0 0 8px rgba(248, 113, 113, 0.4);
}

.stat-item.liked i {
  animation: heart-beat 0.6s ease;
}

@keyframes heart-beat {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.3); }
}

.stat-item i { font-size: 12px; }

.downloads-stat { cursor: default; }
.downloads-stat:hover { color: var(--text-dim); background: none; }

.download-btn {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 16px;
  background: linear-gradient(135deg, var(--gold-primary) 0%, var(--gold-dark) 100%);
  border: none;
  border-radius: 6px;
  color: var(--bg-dark);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.3s ease;
  overflow: hidden;
  letter-spacing: 0.5px;
}

.download-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px var(--ws-glow);
}

.btn-shine {
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
  transition: left 0.5s ease;
}

.download-btn:hover .btn-shine,
.upload-new-btn:hover .btn-shine,
.modal-submit-btn:hover .btn-shine {
  left: 100%;
}

/* ========== 我的作品 ========== */
.my-items-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 22px;
  flex-wrap: wrap;
  gap: 12px;
}

.my-items-title {
  margin: 0 0 4px;
  font-size: 18px;
  color: var(--gold-light);
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 600;
}

.my-items-title i { color: var(--gold-primary); font-size: 16px; }

.my-items-subtitle {
  margin: 0;
  font-size: 13px;
  color: var(--text-dim);
}

.upload-new-btn {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 22px;
  background: linear-gradient(135deg, var(--gold-primary) 0%, var(--gold-dark) 100%);
  border: none;
  border-radius: 6px;
  color: var(--bg-dark);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.3s ease;
  overflow: hidden;
  letter-spacing: 0.5px;
}

.upload-new-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px var(--ws-glow);
}

.status-ribbon {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 700;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 5px;
  letter-spacing: 0.5px;
  backdrop-filter: blur(8px);
}

.status-pending {
  background: rgba(243, 156, 18, 0.2);
  border: 1px solid rgba(243, 156, 18, 0.5);
  color: #f39c12;
}

.status-approved {
  background: rgba(46, 204, 113, 0.2);
  border: 1px solid rgba(46, 204, 113, 0.5);
  color: #2ecc71;
}

.status-rejected {
  background: rgba(231, 76, 60, 0.2);
  border: 1px solid rgba(231, 76, 60, 0.5);
  color: #e74c3c;
}

.my-item-stats {
  margin-top: 10px;
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: var(--text-dim);
}

.my-item-stats i {
  color: var(--gold-primary);
  opacity: 0.6;
  margin-right: 4px;
}

.item-actions {
  display: flex;
  border-top: 1px solid rgba(212, 168, 83, 0.08);
}

.action-edit-btn, .action-delete-btn {
  flex: 1;
  padding: 10px;
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  transition: all 0.25s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 13px;
}

.action-edit-btn { border-right: 1px solid rgba(212, 168, 83, 0.08); }

.action-edit-btn:hover {
  color: var(--gold-light);
  background: rgba(212, 168, 83, 0.08);
}

.action-delete-btn:hover {
  color: var(--debuff-color);
  background: rgba(248, 113, 113, 0.08);
}

/* ========== 空状态与加载 ========== */
.empty-state, .loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
  color: var(--text-dim);
}

.empty-icon-wrapper {
  position: relative;
  margin-bottom: 20px;
}

.empty-icon {
  font-size: 4rem;
  color: var(--gold-primary);
  opacity: 0.3;
}

.empty-glow {
  position: absolute;
  inset: -20px;
  background: radial-gradient(circle, var(--ws-glow), transparent 70%);
  opacity: 0.4;
}

.empty-title {
  font-size: 18px;
  color: var(--text-secondary);
  margin: 0 0 8px;
  font-weight: 500;
}

.empty-tip {
  font-size: 13px;
  margin: 0;
  opacity: 0.6;
}

.loading-spinner {
  position: relative;
  width: 60px;
  height: 60px;
  margin-bottom: 20px;
}

.spinner-ring {
  position: absolute;
  inset: 0;
  border: 2px solid rgba(212, 168, 83, 0.15);
  border-top-color: var(--gold-primary);
  border-radius: 50%;
  animation: spin 1.2s linear infinite;
}

.spinner-ring.inner {
  inset: 8px;
  border-top-color: var(--gold-light);
  animation-direction: reverse;
  animation-duration: 0.8s;
}

.spinner-icon {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: var(--gold-primary);
  font-size: 16px;
}

@keyframes spin { to { transform: rotate(360deg); } }

/* ========== 分页 ========== */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 28px;
}

.page-btn {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.25s ease;
  font-size: 12px;
}

.page-btn:hover:not(:disabled) {
  border-color: var(--gold-primary);
  background: rgba(0, 0, 0, 0.5);
  box-shadow: 0 0 0 2px rgba(212, 168, 83, 0.15);
}

.page-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.page-info {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
}

.current-page {
  color: var(--gold-light);
  font-weight: 700;
  font-size: 18px;
}

.page-sep { color: var(--text-dim); }
.total-pages { color: var(--text-dim); }

/* ========== 底部操作栏 ========== */
.bottom-action-bar {
  margin-top: 16px;
  display: flex;
  justify-content: center;
  flex-shrink: 0;
}

.back-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 24px;
  background: transparent;
  border: none;
  font-size: 15px;
  cursor: pointer;
  color: var(--text-dim);
  transition: all 0.3s ease;
  letter-spacing: 1px;
}

.back-btn:hover {
  color: var(--gold-light);
  transform: translateX(-4px);
  text-shadow: 0 0 10px var(--ws-glow);
}

.back-btn i { transition: transform 0.3s; }
.back-btn:hover i { transform: translateX(-3px); }

/* ========== 上传模态框 ========== */
.modal-fade-enter-active, .modal-fade-leave-active {
  transition: opacity 0.3s ease;
}
.modal-fade-enter-from, .modal-fade-leave-to {
  opacity: 0;
}

.upload-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 2100;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
}

.upload-modal {
  width: 100%;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.upload-editor-overlay {
  background:
    radial-gradient(circle at 18% 12%, rgba(212, 168, 83, 0.24) 0%, transparent 42%),
    radial-gradient(circle at 82% 86%, rgba(136, 106, 48, 0.22) 0%, transparent 45%),
    rgba(6, 7, 14, 0.84);
  backdrop-filter: blur(10px) saturate(1.08);
}

.upload-editor-modal {
  position: relative;
  width: 100%;
  max-width: 700px;
  max-height: 85vh;
  border-radius: 20px;
  border: 1px solid rgba(232, 197, 123, 0.34);
  background:
    radial-gradient(circle at 12% 0%, rgba(214, 169, 86, 0.18), transparent 34%),
    radial-gradient(circle at 88% 100%, rgba(122, 93, 43, 0.2), transparent 38%),
    linear-gradient(160deg, rgba(38, 29, 16, 0.9) 0%, rgba(16, 17, 28, 0.95) 55%, rgba(10, 12, 20, 0.96) 100%);
  box-shadow:
    0 30px 80px rgba(0, 0, 0, 0.6),
    0 0 48px rgba(212, 168, 83, 0.15);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.upload-editor-modal::before {
  content: '';
  position: absolute;
  inset: 1px;
  border-radius: 19px;
  border: 1px solid rgba(255, 233, 180, 0.08);
  pointer-events: none;
  z-index: 0;
}

.upload-editor-modal::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(125deg, rgba(255, 255, 255, 0.08), transparent 32%);
  border-radius: 20px;
  pointer-events: none;
  z-index: 0;
}

.modal-frame-glow {
  position: absolute;
  inset: -1px;
  border-radius: 20px;
  box-shadow: inset 0 0 38px rgba(212, 168, 83, 0.1);
  pointer-events: none;
  z-index: 0;
}

.modal-frame-noise {
  position: absolute;
  inset: 0;
  border-radius: 20px;
  background-image: repeating-linear-gradient(
    45deg,
    rgba(255, 255, 255, 0.012),
    rgba(255, 255, 255, 0.012) 1px,
    transparent 1px,
    transparent 4px
  );
  opacity: 0.25;
  pointer-events: none;
  z-index: 0;
}

.upload-editor-modal .modal-header {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 18px 22px;
  background: linear-gradient(180deg, rgba(229, 185, 100, 0.14) 0%, rgba(229, 185, 100, 0.02) 100%);
  border-bottom: 1px solid rgba(212, 168, 83, 0.22);
}

.modal-header-left {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.upload-editor-modal .modal-header-icon {
  width: 46px;
  height: 46px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(145deg, rgba(212, 168, 83, 0.32), rgba(212, 168, 83, 0.1));
  border: 1px solid rgba(235, 204, 138, 0.5);
  border-radius: 14px;
  color: var(--gold-light);
  font-size: 18px;
  box-shadow:
    inset 0 1px 0 rgba(255, 240, 210, 0.2),
    0 10px 18px rgba(70, 50, 18, 0.32);
  flex-shrink: 0;
}

.modal-heading {
  min-width: 0;
}

.upload-editor-modal .modal-title {
  margin: 0;
  font-size: 25px;
  line-height: 1.2;
  font-weight: 700;
  color: #f5dfac;
  letter-spacing: 0.8px;
  text-shadow: 0 2px 14px rgba(212, 168, 83, 0.2);
}

.modal-subtitle {
  margin: 6px 0 0;
  font-size: 12px;
  color: rgba(255, 236, 191, 0.76);
  letter-spacing: 0.35px;
  line-height: 1.45;
}

.upload-editor-modal .modal-close {
  width: 38px;
  height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  border: 1px solid rgba(255, 228, 169, 0.2);
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 225, 167, 0.86);
  cursor: pointer;
  transition: all 0.28s ease;
  flex-shrink: 0;
}

.upload-editor-modal .modal-close:hover {
  transform: rotate(90deg) translateY(-1px);
  background: rgba(255, 126, 126, 0.16);
  border-color: rgba(255, 135, 135, 0.45);
  color: #ffd2d2;
  box-shadow: 0 8px 16px rgba(103, 26, 26, 0.25);
}

.upload-editor-modal .upload-form {
  position: relative;
  z-index: 1;
  padding: 18px 22px 0;
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.upload-editor-modal .upload-form::-webkit-scrollbar {
  width: 6px;
}
.upload-editor-modal .upload-form::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.03);
  border-radius: 3px;
}
.upload-editor-modal .upload-form::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.35);
  border-radius: 3px;
}

.upload-section {
  position: relative;
  border-radius: 16px;
  border: 1px solid rgba(212, 168, 83, 0.22);
  background:
    linear-gradient(150deg, rgba(31, 24, 15, 0.62) 0%, rgba(11, 13, 23, 0.7) 100%);
  padding: 14px;
  overflow: visible;
  flex-shrink: 0;
}

.upload-section::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(255, 231, 182, 0.05), transparent 26%);
  pointer-events: none;
}

.section-header {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.section-title-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
}

.section-icon {
  width: 28px;
  height: 28px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #f6dc9d;
  font-size: 13px;
  border: 1px solid rgba(244, 214, 146, 0.35);
  background: linear-gradient(145deg, rgba(212, 168, 83, 0.28), rgba(212, 168, 83, 0.06));
}

.section-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.5px;
  color: #f5ddaa;
}

.section-hint {
  font-size: 12px;
  color: rgba(255, 223, 158, 0.74);
  white-space: nowrap;
}

.section-body {
  position: relative;
  z-index: 1;
}

.upload-editor-modal .form-group {
  margin-bottom: 13px;
}
.upload-editor-modal .form-group:last-child {
  margin-bottom: 0;
}

.upload-editor-modal .form-label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  color: #f2d79a;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.45px;
}

.upload-editor-modal .form-label i {
  color: var(--gold-primary);
  font-size: 12px;
  opacity: 0.92;
}

.upload-editor-modal .required {
  color: #ff7b7b;
  font-size: 11px;
}

.upload-editor-modal .form-input,
.upload-editor-modal .form-textarea,
.upload-editor-modal .select-wrapper select {
  width: 100%;
  box-sizing: border-box;
  padding: 11px 13px;
  border-radius: 10px;
  border: 1px solid rgba(236, 207, 145, 0.15);
  background:
    linear-gradient(140deg, rgba(8, 10, 18, 0.76) 0%, rgba(20, 22, 34, 0.72) 100%);
  color: #f8f6f1;
  font-size: 13px;
  transition: all 0.25s ease;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
}

.upload-editor-modal .form-input:focus,
.upload-editor-modal .form-textarea:focus,
.upload-editor-modal .select-wrapper select:focus {
  outline: none;
  border-color: rgba(243, 206, 132, 0.75);
  box-shadow:
    0 0 0 2px rgba(212, 168, 83, 0.2),
    0 8px 22px rgba(58, 45, 19, 0.26);
  background:
    linear-gradient(140deg, rgba(10, 12, 22, 0.9) 0%, rgba(22, 24, 38, 0.86) 100%);
}

.upload-editor-modal .form-input::placeholder,
.upload-editor-modal .form-textarea::placeholder {
  color: rgba(255, 236, 196, 0.36);
}

.upload-editor-modal .form-textarea {
  resize: vertical;
  min-height: 78px;
  line-height: 1.55;
  font-family: inherit;
}

.upload-editor-modal .prompt-textarea {
  min-height: 96px;
}

.upload-editor-modal .form-input:disabled,
.upload-editor-modal .form-textarea:disabled,
.upload-editor-modal .select-wrapper select:disabled {
  opacity: 0.62;
  cursor: not-allowed;
  filter: grayscale(0.15);
}

.upload-editor-modal .form-input-lg {
  min-height: 46px;
  font-size: 14px;
}

.upload-editor-modal .modal-select select {
  width: 100%;
}

.upload-editor-modal .select-wrapper select {
  appearance: none;
  padding-right: 38px;
}

.upload-editor-modal .select-wrapper select option {
  background: #141727;
  color: #f8f4ea;
}

.upload-editor-modal .select-wrapper .select-arrow {
  right: 12px;
  color: rgba(247, 220, 152, 0.82);
  font-size: 11px;
}

.prompt-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.prompt-field {
  border: 1px solid rgba(212, 168, 83, 0.18);
  border-radius: 12px;
  padding: 10px;
  background: linear-gradient(150deg, rgba(255, 224, 160, 0.04), rgba(0, 0, 0, 0.18));
}

.upload-editor-modal .file-hint-inline {
  font-size: 11px;
  color: rgba(255, 225, 167, 0.62);
  font-weight: 400;
}

.upload-editor-modal .file-hint-box {
  padding: 12px;
  border-radius: 10px;
  color: rgba(255, 225, 167, 0.72);
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 8px;
  border: 1px dashed rgba(227, 182, 91, 0.28);
  background: rgba(255, 212, 120, 0.06);
}

.upload-editor-modal .file-hint-box i {
  color: #f3c975;
}

.upload-editor-modal .locked-file-hint {
  padding: 12px;
  border-radius: 10px;
  border: 1px dashed rgba(255, 213, 138, 0.24);
  background: rgba(255, 245, 220, 0.04);
  color: rgba(255, 228, 176, 0.74);
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.upload-editor-modal .locked-file-hint i {
  color: rgba(255, 225, 168, 0.74);
}

.upload-editor-modal .file-upload-area {
  border: 1px dashed rgba(229, 188, 107, 0.34);
  border-radius: 12px;
  padding: 10px;
  background: linear-gradient(140deg, rgba(255, 231, 179, 0.04), rgba(17, 20, 32, 0.44));
}

.upload-editor-modal .themed-file-input {
  width: 100%;
  font-size: 13px;
  color: rgba(255, 237, 200, 0.86);
  padding: 6px;
}

.upload-editor-modal .themed-file-input::file-selector-button,
.upload-editor-modal .themed-file-input::-webkit-file-upload-button {
  margin-right: 12px;
  border: 1px solid rgba(238, 201, 122, 0.52);
  border-radius: 8px;
  padding: 8px 12px;
  background: linear-gradient(135deg, rgba(236, 196, 111, 0.92), rgba(176, 133, 56, 0.92));
  color: #1b1410;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.25s ease;
}

.upload-editor-modal .themed-file-input::file-selector-button:hover,
.upload-editor-modal .themed-file-input::-webkit-file-upload-button:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(117, 86, 26, 0.34);
}

.upload-editor-modal .file-hint {
  font-size: 12px;
  color: rgba(255, 225, 167, 0.78);
  margin: 7px 0 0;
  display: flex;
  align-items: center;
  gap: 6px;
}

.upload-editor-modal .file-hint.subtle {
  color: rgba(255, 225, 167, 0.56);
}

.upload-editor-modal .file-hint.warning {
  color: #ffbe67;
}

.upload-editor-modal .file-hint i {
  font-size: 11px;
}

.upload-editor-modal .modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin: auto -22px 0;
  padding: 14px 22px 16px;
  border-top: 1px solid rgba(233, 195, 115, 0.18);
  background: rgba(10, 12, 20, 0.95);
  backdrop-filter: blur(8px);
  position: sticky;
  bottom: 0;
  z-index: 10;
  flex-shrink: 0;
}

.upload-editor-modal .modal-cancel-btn,
.upload-editor-modal .modal-submit-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 130px;
  padding: 11px 22px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.25s ease;
  letter-spacing: 0.4px;
}

.upload-editor-modal .modal-cancel-btn {
  border: 1px solid rgba(255, 223, 163, 0.22);
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 227, 168, 0.86);
}

.upload-editor-modal .modal-cancel-btn:hover {
  transform: translateY(-1px);
  background: rgba(255, 228, 168, 0.1);
  color: #ffe7ba;
}

.upload-editor-modal .modal-submit-btn {
  position: relative;
  border: none;
  color: #22190f;
  background: linear-gradient(135deg, #e9be70 0%, #bd8d3b 52%, #d4a953 100%);
  box-shadow: 0 8px 22px rgba(111, 79, 24, 0.32);
  overflow: hidden;
}

.upload-editor-modal .modal-submit-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow:
    0 14px 28px rgba(117, 86, 24, 0.42),
    0 0 22px rgba(212, 168, 83, 0.24);
}

.upload-editor-modal .modal-submit-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
  filter: grayscale(0.18);
}

/* ========== 预览模态框 ========== */
.preview-modal {
  max-width: 650px;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.6);
  border-radius: 12px;
  backdrop-filter: blur(10px);
}

.preview-header {
  position: relative;
  background: linear-gradient(180deg, rgba(212, 168, 83, 0.1) 0%, transparent 100%);
  border-bottom: 1px solid rgba(212, 168, 83, 0.15);
  padding: 20px 24px;
}

.preview-title {
  color: var(--gold-light);
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 1px;
}

.preview-close {
  width: 34px;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: var(--text-dim);
  cursor: pointer;
  transition: all 0.25s ease;
}

.preview-close:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--gold-primary);
  transform: rotate(90deg);
}

.preview-content {
  padding: 24px;
  overflow-y: auto;
  max-height: 70vh;
}
.preview-content::-webkit-scrollbar { width: 4px; }
.preview-content::-webkit-scrollbar-track { background: rgba(255,255,255,0.02); }
.preview-content::-webkit-scrollbar-thumb { background: rgba(212, 168, 83, 0.3); border-radius: 2px; }

.preview-base-info {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
}

.preview-cover-wrap {
  width: 160px;
  height: 120px;
  flex-shrink: 0;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid rgba(212, 168, 83, 0.2);
  background: rgba(0,0,0,0.3);
}

.preview-cover {
  width: 100%;
  height: 100%;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.12), rgba(15, 15, 26, 0.82));
}

.preview-cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.preview-cover .placeholder-icon {
  font-size: 40px;
  color: var(--gold-primary);
  opacity: 0.3;
}

.preview-info-text {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.preview-main-title {
  margin: 0 0 10px 0;
  font-size: 22px;
  color: var(--text-primary);
  font-weight: 700;
  text-shadow: 0 2px 4px rgba(0,0,0,0.5);
}

.preview-meta {
  display: flex;
  gap: 16px;
  margin-bottom: 12px;
  font-size: 13px;
}

.preview-author {
  color: var(--text-dim);
  display: flex;
  align-items: center;
  gap: 6px;
}

.preview-author i { color: var(--gold-primary); opacity: 0.6; }

.preview-category-tag {
  color: var(--gold-light);
  background: rgba(212, 168, 83, 0.15);
  padding: 2px 8px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.preview-stats {
  display: flex;
  gap: 16px;
  font-size: 13px;
  color: var(--text-dim);
  margin-top: auto;
}

.preview-stats i {
  color: var(--gold-primary);
  opacity: 0.6;
  margin-right: 4px;
}

.preview-description-box {
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 20px;
}

.preview-section-title {
  color: var(--gold-light);
  font-size: 15px;
  margin: 0 0 12px 0;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}

.preview-section-title::before {
  content: '';
  display: block;
  width: 4px;
  height: 14px;
  background: var(--gold-primary);
  border-radius: 2px;
}

.preview-description-text {
  color: var(--text-secondary);
  font-size: 14px;
  line-height: 1.6;
  margin: 0;
  white-space: pre-wrap;
}

.preview-list {
  background: rgba(0,0,0,0.2);
  border: 1px solid rgba(255,255,255,0.05);
  border-radius: 8px;
  padding: 16px;
}

.preview-list-item {
  margin-bottom: 16px;
  line-height: 1.6;
  font-size: 14px;
}
.preview-list-item:last-child {
  margin-bottom: 0;
}

.preview-tag {
  color: var(--gold-light);
  font-weight: 600;
  margin-right: 4px;
}

.preview-name {
  color: var(--text-primary);
  font-weight: 600;
  margin-right: 6px;
}

.preview-desc {
  color: var(--text-secondary);
}

.preview-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border-top: none;
  padding: 10px 30px 30px;
}

.preview-download-btn {
  padding: 12px 40px;
  font-size: 15px;
  border-radius: 6px;
  background: linear-gradient(135deg, var(--gold-primary) 0%, var(--gold-dark) 100%);
  color: var(--bg-dark);
  font-weight: bold;
}

/* ========== 移动端适配 ========== */
@media (max-width: 768px) {
  .workshop-screen {
    align-items: stretch;
    /* 关键修复：移除整页滚动，恢复内部滚动模型，避免父级 transform 让 fixed 背景失效 */
  }
  .background-layer {
    /* 保持 absolute inset:0，相对 workshop-screen（fixed 占满视口）覆盖整屏 */
    position: absolute;
    inset: 0;
  }
  .main-content {
    padding: 12px;
    /* 与桌面端保持一致：固定全屏高度，让内部 workshop-body 滚动 */
    height: 100%;
    max-height: 100%;
    padding-bottom: 12px;
  }
  .workshop-card {
    flex: 1;
    min-height: 0;
  }
  .workshop-body {
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    /* 提升为独立合成层，避免滚动时背景闪烁 */
    transform: translateZ(0);
    will-change: scroll-position;
  }
  .page-title { font-size: 24px; letter-spacing: 2px; }
  .header-icon { width: 44px; height: 44px; font-size: 20px; }
  .workshop-tabs { overflow-x: auto; }
  .tab-btn { padding: 12px 18px; font-size: 13px; white-space: nowrap; }
  .workshop-body { padding: 14px; }
  .filter-bar { flex-direction: column; }
  .search-box { min-width: 100%; }
  .filter-group { width: 100%; }
  .filter-group .select-wrapper { flex: 1; }
  .filter-group .select-wrapper select { width: 100%; }
  .my-items-header { flex-direction: column; align-items: flex-start; }
  
  /* 手机端列表视图 */
  .items-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .item-card, .my-item-card {
    flex-direction: row;
    height: auto;
    min-height: 110px;
  }
  
  .item-clickable-area {
    flex-direction: row;
    flex: 1;
    min-width: 0;
  }
  
  .item-cover {
    width: 110px;
    height: auto;
    flex-shrink: 0;
  }
  
  .category-badge {
    top: 6px;
    right: auto;
    left: 6px;
    padding: 2px 6px;
    font-size: 9px;
    transform: scale(0.9);
    transform-origin: top left;
  }
  
  .item-info {
    padding: 10px 12px 36px 12px;
    justify-content: flex-start;
  }
  
  .item-desc {
    -webkit-line-clamp: 1;
  }
  
  .item-footer {
    position: absolute;
    bottom: 0;
    right: 0;
    left: 110px;
    border-top: none;
    padding: 0 12px 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  
  .download-btn {
    padding: 4px 10px;
    font-size: 11px;
  }
  
  .download-btn span {
    display: none;
  }
  
  .item-actions {
    position: absolute;
    bottom: 0;
    right: 0;
    border-top: none;
    border-left: 1px solid rgba(212, 168, 83, 0.08);
    flex-direction: column;
    height: 100%;
    width: 40px;
    background: var(--glass-bg);
  }
  
  .action-edit-btn, .action-delete-btn {
    flex: 1;
    border-right: none;
  }
  
  .action-edit-btn {
    border-bottom: 1px solid rgba(212, 168, 83, 0.08);
  }
  
  .action-edit-btn span, .action-delete-btn span {
    display: none;
  }
  
  .status-ribbon {
    top: 6px;
    left: 6px;
    padding: 2px 6px;
    font-size: 10px;
  }
  .upload-modal { max-width: 95%; }

  .upload-editor-modal {
    border-radius: 16px;
    max-height: 92vh;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
  }
  .upload-editor-modal::before { border-radius: 15px; }
  .upload-editor-modal::after,
  .modal-frame-glow,
  .modal-frame-noise { border-radius: 16px; }

  .upload-editor-modal .modal-header {
    padding: 15px 14px;
  }

  .upload-editor-modal .modal-title {
    font-size: 21px;
  }

  .upload-editor-modal .modal-subtitle {
    font-size: 11px;
  }

  .upload-editor-modal .upload-form {
    padding: 14px 14px 0;
    gap: 12px;
    overflow: visible;
  }

  .upload-editor-modal .prompt-grid {
    grid-template-columns: 1fr;
  }

  .upload-editor-modal .prompt-textarea {
    min-height: 68px;
  }

  .upload-editor-modal .section-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }

  .upload-editor-modal .modal-actions {
    margin: 10px -14px 0;
    padding: 12px 14px 14px;
    flex-direction: column-reverse;
  }

  .upload-editor-modal .modal-cancel-btn,
  .upload-editor-modal .modal-submit-btn {
    width: 100%;
  }

  .preview-base-info {
    flex-direction: column;
    gap: 12px;
  }

  .preview-cover-wrap {
    width: 100%;
    height: 160px;
  }
}

@media (max-width: 480px) {
  .tab-btn { padding: 10px 14px; font-size: 12px; }
  .tab-btn span { display: none; }
  .tab-btn i { font-size: 16px; }

  .upload-editor-modal .modal-header-icon {
    width: 40px;
    height: 40px;
    font-size: 15px;
    border-radius: 12px;
  }

  .upload-editor-modal .modal-title {
    font-size: 18px;
  }

  .upload-editor-modal .upload-section {
    padding: 12px;
  }

  .upload-editor-modal .section-title {
    font-size: 14px;
  }

  .upload-editor-modal .section-hint {
    font-size: 11px;
  }

  .upload-editor-modal .form-input-lg {
    min-height: 42px;
    font-size: 13px;
  }

  .upload-editor-modal .modal-cancel-btn,
  .upload-editor-modal .modal-submit-btn {
    min-width: 0;
    font-size: 13px;
    padding: 10px 14px;
  }

  .preview-content {
    padding: 16px;
  }

  .preview-main-title {
    font-size: 18px;
  }

  .preview-meta {
    flex-wrap: wrap;
    gap: 8px;
  }
}
</style>