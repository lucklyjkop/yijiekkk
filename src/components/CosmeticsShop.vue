<template>
  <Transition name="settings">
    <div v-if="visible" class="account-settings-screen">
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
            <i class="fas fa-store"></i>
          </div>
          <h2 class="page-title">装扮商店</h2>
          <p class="page-subtitle">COSMETICS SHOP</p>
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
            <div class="shop-header">
                <div class="yilu-badge-large">
                  <i class="fas fa-coins"></i>
                  异录点: {{ currentUser?.yilu_points || 0 }}
                </div>
            </div>

            <div class="account-tab-bar">
              <button
                class="account-tab-btn"
                :class="{ active: activeTab === 'avatar_frame' }"
                @click="switchTab('avatar_frame')"
              >
                <i class="fas fa-border-style"></i>
                <span>头像框</span>
              </button>
              <button
                class="account-tab-btn"
                :class="{ active: activeTab === 'avatar' }"
                @click="switchTab('avatar')"
              >
                <i class="fas fa-user-circle"></i>
                <span>动态头像</span>
              </button>
              <button
                class="account-tab-btn"
                :class="{ active: activeTab === 'chat_bubble' }"
                @click="switchTab('chat_bubble')"
              >
                <i class="fas fa-comment-dots"></i>
                <span>聊天气泡</span>
              </button>
              <button
                class="account-tab-btn"
                :class="{ active: activeTab === 'my_cosmetics' }"
                @click="switchTab('my_cosmetics')"
              >
                <i class="fas fa-box-open"></i>
                <span>我的装扮</span>
              </button>
            </div>

            <div class="cosmetics-grid">
              <div v-if="loading" class="loading-state">
                <i class="fas fa-spinner fa-spin"></i>
                <span>加载中...</span>
              </div>
              
              <template v-else>
                <div v-if="displayItems.length === 0" class="empty-state">
                  <i class="fas fa-box-open"></i>
                  <span>暂无装扮</span>
                </div>

                <div v-for="item in displayItems" :key="item.id || item.user_cosmetic_id" class="cosmetic-item">
                  <div class="cosmetic-preview">
                    <img v-if="item.image_url" :src="item.image_url" :alt="item.name" />
                    <i v-else class="fas fa-image placeholder-icon"></i>
                  </div>
                  <div class="cosmetic-info">
                    <div class="cosmetic-name">{{ item.name }}</div>
                    <div v-if="activeTab !== 'my_cosmetics'" class="cosmetic-price">
                      <i class="fas fa-coins"></i>
                      {{ item.price }} 异录点
                    </div>
                    <div v-else class="cosmetic-status">
                      <span v-if="item.is_equipped" class="equipped-tag">已装备</span>
                    </div>
                  </div>
                  <div class="cosmetic-actions">
                    <template v-if="activeTab !== 'my_cosmetics'">
                      <button 
                        v-if="myCosmeticIds.includes(item.id)" 
                        class="action-btn-small disabled" 
                        disabled
                      >
                        已拥有
                      </button>
                      <button 
                        v-else 
                        class="action-btn-small primary" 
                        @click="buyCosmetic(item)"
                        :disabled="buying || (currentUser?.yilu_points || 0) < item.price"
                      >
                        购买
                      </button>
                    </template>
                    <template v-else>
                      <button 
                        v-if="item.is_equipped" 
                        class="action-btn-small danger" 
                        @click="equipCosmetic(item, false)"
                      >
                        卸下
                      </button>
                      <button 
                        v-else 
                        class="action-btn-small primary" 
                        @click="equipCosmetic(item, true)"
                      >
                        装备
                      </button>
                    </template>
                  </div>
                </div>
              </template>
            </div>
          </div>
        </div>

        <!-- 底部操作栏 -->
        <div class="action-bar">
          <div class="left-actions"></div>
          <div class="right-actions">
            <button class="action-btn back-btn" @click="handleClose" @mouseenter="soundManager.playHover()">
              <i class="fas fa-times"></i>
              <span>返回</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { soundManager } from '../utils/sound'
import { useDialog } from '../composables/useDialog'
import startBg from '../assets/start_bg.jpg'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  currentUser: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['close', 'update-user'])
const dialog = useDialog()
const API_BASE_URL = 'https://api.yijzsl.online/api'

const activeTab = ref('avatar_frame')
const loading = ref(false)
const buying = ref(false)

const shopItems = ref([])
const myCosmetics = ref([])

const myCosmeticIds = computed(() => myCosmetics.value.map(c => c.cosmetic_id))

const displayItems = computed(() => {
  if (activeTab.value === 'my_cosmetics') {
    return myCosmetics.value
  }
  return shopItems.value
})

function getAuthToken() {
  return localStorage.getItem('yishijie_token') || ''
}

function getAuthHeaders(extra = {}) {
  const token = getAuthToken()
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra
  }
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: getAuthHeaders(options.headers || {})
  })

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok || !data?.success) {
    const message = data?.message || `请求失败（${response.status}）`
    throw new Error(message)
  }

  return data
}

async function loadShopItems(type) {
  loading.value = true
  try {
    const res = await apiRequest(`/cosmetics/shop?type=${type}`)
    shopItems.value = res.data || []
  } catch (e) {
    console.error('加载商店失败:', e)
  } finally {
    loading.value = false
  }
}

async function loadMyCosmetics() {
  loading.value = true
  try {
    const res = await apiRequest('/cosmetics/my')
    myCosmetics.value = res.data || []
  } catch (e) {
    console.error('加载我的装扮失败:', e)
  } finally {
    loading.value = false
  }
}

async function loadData() {
  if (activeTab.value === 'my_cosmetics') {
    await loadMyCosmetics()
  } else {
    await loadShopItems(activeTab.value)
    // 静默加载已拥有列表以更新按钮状态
    try {
      const res = await apiRequest('/cosmetics/my')
      myCosmetics.value = res.data || []
    } catch(e) {}
  }
}

function switchTab(tab) {
  if (activeTab.value === tab) return
  soundManager.playClick()
  activeTab.value = tab
  loadData()
}

async function buyCosmetic(item) {
  soundManager.playClick()
  const confirmed = await dialog.confirm(`确定花费 ${item.price} 异录点购买「${item.name}」吗？`)
  if (!confirmed) return

  buying.value = true
  try {
    await apiRequest(`/cosmetics/buy/${item.id}`, { method: 'POST' })
    soundManager.playSuccess()
    
    // 更新本地异录点
    if (props.currentUser) {
      const updatedUser = { ...props.currentUser, yilu_points: props.currentUser.yilu_points - item.price }
      emit('update-user', updatedUser)
    }

    await loadData()
    dialog.alert('购买成功！你可以在“我的装扮”中装备它。')
  } catch (e) {
    console.error('购买失败:', e)
    soundManager.playError()
    dialog.alert(e.message || '购买失败')
  } finally {
    buying.value = false
  }
}

async function equipCosmetic(item, equip) {
  soundManager.playClick()
  try {
    await apiRequest(`/cosmetics/equip/${item.cosmetic_id}`, {
      method: 'POST',
      body: JSON.stringify({ equip })
    })
    soundManager.playSuccess()
    await loadMyCosmetics()
  } catch (e) {
    console.error('操作失败:', e)
    soundManager.playError()
    dialog.alert(e.message || '操作失败')
  }
}

function handleClose() {
  soundManager.playClick()
  emit('close')
}

watch(() => props.visible, (newVal) => {
  if (newVal) {
    activeTab.value = 'avatar_frame'
    loadData()
  }
})

function normalizeCosmeticsTabForAgent(value = '') {
  const text = String(value || '').trim().toLowerCase()
  if (['avatar', '动态头像', '头像'].includes(text)) return 'avatar'
  if (['chat_bubble', 'chat-bubble', 'bubble', '聊天气泡', '气泡'].includes(text)) return 'chat_bubble'
  if (['my_cosmetics', 'my-cosmetics', 'mine', '我的装扮', '已拥有装扮'].includes(text)) return 'my_cosmetics'
  return 'avatar_frame'
}

function getAgentState() {
  const labelMap = {
    avatar_frame: '装扮商店-头像框',
    avatar: '装扮商店-动态头像',
    chat_bubble: '装扮商店-聊天气泡',
    my_cosmetics: '装扮商店-我的装扮'
  }
  const targetMap = {
    avatar_frame: 'start.cosmetics.avatar_frame',
    avatar: 'start.cosmetics.avatar',
    chat_bubble: 'start.cosmetics.chat_bubble',
    my_cosmetics: 'start.cosmetics.my_cosmetics'
  }

  return {
    activePanelId: targetMap[activeTab.value] || 'start.cosmetics.avatar_frame',
    activePanelLabel: labelMap[activeTab.value] || '装扮商店',
    activeTab: activeTab.value,
    groups: [
      {
        label: activeTab.value === 'my_cosmetics' ? '我的装扮' : '商店物品',
        items: displayItems.value.slice(0, 12).map((item) => ({
          id: item.id || item.user_cosmetic_id,
          name: item.name || '未命名装扮',
          description: activeTab.value === 'my_cosmetics'
            ? (item.is_equipped ? '已装备' : '未装备')
            : `${item.price || 0} 异录点`
        }))
      }
    ]
  }
}

async function switchTabForAgent(tab = 'avatar_frame') {
  const nextTab = normalizeCosmeticsTabForAgent(tab)
  if (activeTab.value !== nextTab) {
    switchTab(nextTab)
    await Promise.resolve()
  }
  return `已打开${getAgentState().activePanelLabel}。`
}

defineExpose({
  getAgentState,
  switchTabForAgent
})

</script>

<style scoped>
/* 样式复用 AccountPanel 的基础结构 */
.account-settings-screen {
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
  z-index: 500;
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
  max-width: 600px;
  display: flex;
  flex-direction: column;
  padding: 20px;
  height: 90vh;
}

.header-section {
  text-align: center;
  margin-bottom: 20px;
  flex-shrink: 0;
}

.header-icon {
  width: 50px;
  height: 50px;
  margin: 0 auto 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 50%;
  box-shadow: 0 0 15px var(--gold-glow);
}

.page-title {
  font-size: 28px;
  color: var(--text-primary);
  margin: 0 0 5px;
  letter-spacing: 2px;
  font-weight: 300;
}

.page-subtitle {
  font-size: 11px;
  color: var(--text-dim);
  letter-spacing: 3px;
  margin-bottom: 10px;
  text-transform: uppercase;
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
  flex: 1;
  overflow-y: auto;
  padding: 24px;
  display: flex;
  flex-direction: column;
}

.shop-header {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 16px;
}

.yilu-badge-large {
  background: rgba(212, 168, 83, 0.15);
  border: 1px solid rgba(212, 168, 83, 0.3);
  padding: 8px 16px;
  border-radius: 16px;
  color: var(--gold-light);
  font-size: 14px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  letter-spacing: 1px;
  box-shadow: 0 0 10px var(--gold-glow);
}

.yilu-badge-large i {
  color: var(--gold-primary);
}

/* Tab Bar 复用 */
.account-tab-bar {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
  padding: 4px;
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0.015));
  border: 1px solid rgba(255,255,255,0.06);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.03);
}

.account-tab-btn {
  flex: 1;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.25s ease;
}

.account-tab-btn i {
  color: rgba(212, 168, 83, 0.75);
  font-size: 12px;
}

.account-tab-btn:hover {
  color: var(--text-primary);
  background: rgba(255,255,255,0.03);
  border-color: rgba(255,255,255,0.08);
}

.account-tab-btn.active {
  color: var(--gold-light);
  background: linear-gradient(180deg, rgba(212,168,83,0.12), rgba(212,168,83,0.05));
  border-color: rgba(212,168,83,0.28);
  box-shadow: inset 0 0 0 1px rgba(212,168,83,0.08), 0 0 16px rgba(212,168,83,0.08);
}

.account-tab-btn.active::after {
  content: '';
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: 4px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(212,168,83,0.9), transparent);
}

/* 商店列表 */
.cosmetics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 16px;
  flex: 1;
  overflow-y: auto;
  align-content: start;
}

.cosmetic-item {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  transition: all 0.3s;
}

.cosmetic-item:hover {
  border-color: var(--gold-primary);
  background: rgba(0, 0, 0, 0.5);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
}

.cosmetic-preview {
  width: 80px;
  height: 80px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
}

.cosmetic-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.placeholder-icon {
  font-size: 24px;
  color: rgba(255, 255, 255, 0.2);
}

.cosmetic-info {
  text-align: center;
  width: 100%;
}

.cosmetic-name {
  font-size: 13px;
  color: var(--text-primary);
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cosmetic-price {
  font-size: 12px;
  color: var(--gold-light);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.cosmetic-price i {
  font-size: 10px;
  color: var(--gold-primary);
}

.cosmetic-status {
  height: 18px;
}

.equipped-tag {
  font-size: 10px;
  background: rgba(52, 211, 153, 0.2);
  color: #6ee7b7;
  padding: 2px 6px;
  border-radius: 4px;
  border: 1px solid rgba(52, 211, 153, 0.4);
}

.cosmetic-actions {
  width: 100%;
  margin-top: auto;
}

.action-btn-small {
  width: 100%;
  padding: 6px;
  border-radius: 6px;
  border: none;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn-small.primary {
  background: rgba(212, 168, 83, 0.15);
  border: 1px solid rgba(212, 168, 83, 0.3);
  color: var(--gold-light);
}

.action-btn-small.primary:hover:not(:disabled) {
  background: rgba(212, 168, 83, 0.3);
  box-shadow: 0 0 8px var(--gold-glow);
}

.action-btn-small.danger {
  background: rgba(248, 113, 113, 0.15);
  border: 1px solid rgba(248, 113, 113, 0.3);
  color: #fca5a5;
}

.action-btn-small.danger:hover {
  background: rgba(248, 113, 113, 0.3);
}

.action-btn-small.disabled {
  background: rgba(255, 255, 255, 0.05);
  color: var(--text-dim);
  cursor: not-allowed;
}

.loading-state, .empty-state {
  grid-column: 1 / -1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  color: var(--text-dim);
  gap: 12px;
  font-size: 14px;
}

.loading-state i, .empty-state i {
  font-size: 24px;
  color: rgba(212, 168, 83, 0.5);
}

/* 底部操作栏 */
.action-bar {
  margin-top: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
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

/* 动画 */
.settings-enter-active,
.settings-leave-active {
  transition: opacity 0.4s ease;
}

.settings-enter-from,
.settings-leave-to {
  opacity: 0;
}
</style>