<template>
  <Transition name="settings">
    <div class="account-settings-screen" v-if="visible" :class="{ 'dark-mode': isDarkMode }">
      <!-- 背景层 -->
      <div class="background-layer">
        <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
        <div class="bg-overlay-light"></div>
      </div>

      <div class="main-content lobby-content modern-lobby">
        <!-- Decorative top borders -->
        <div class="deco-top-left"><div class="sq"></div><div class="sq"></div><div class="sq"></div></div>
        <div class="deco-top-right"></div>

        <!-- 头部信息 -->
        <div class="lobby-header modern-header-area">
          <div class="room-title-area">
            <h2 class="room-name">{{ room?.name || '未知房间' }}</h2>
            <div class="room-id">ROOM ID: {{ room?.id }} <i class="fas fa-copy" @click="copyRoomId" title="复制房间号" style="cursor: pointer;"></i></div>
          </div>
          <div class="room-status">
            <span class="player-count"><i class="fas fa-users"></i> {{ room?.players?.length || 0 }} / {{ room?.maxPlayers || 4 }}</span>
            <button
              v-if="isMobileViewport"
              class="modern-action-btn mobile-panel-toggle"
              @click="toggleMobileSidebar"
              @mouseenter="playHover"
              :title="showMobileSidebar ? '收起玩家与聊天' : '展开玩家与聊天'"
            >
              <i class="fas fa-columns"></i>
              <span class="toggle-text">{{ showMobileSidebar ? '收起' : '玩家与聊天' }}</span>
            </button>
            <button class="modern-action-btn back-btn" @click="leaveRoom" @mouseenter="playHover">
              <i class="fas fa-sign-out-alt"></i> 离开房间
            </button>
          </div>
        </div>

        <div v-if="hostDisconnectNotice" class="host-disconnect-banner">
          <i class="fas fa-triangle-exclamation"></i>
          <span>房主 <b>{{ hostDisconnectNotice.hostName }}</b> 网络波动，{{ hostDisconnectNotice.countdownText }} 内未恢复将关闭房间。</span>
        </div>

        <div class="lobby-body">
          <!-- 左侧：人物卡选择 (如果有剧本) -->
          <div class="lobby-left settings-card">
            <div class="card-border"></div>
            <div class="panel-content">
              <h3 class="section-title"><i class="fas fa-user-friends"></i> 角色选择</h3>

              <div v-if="reconnectSelectionRequired" class="reconnect-character-banner">
                <i class="fas fa-rotate"></i>
                <span>{{ reconnectSelectionMessage }}</span>
                <button
                  v-if="reconnectRecommendedCharId && !isCharTakenByOthers(reconnectRecommendedCharId)"
                  class="reconnect-recommend-btn"
                  @click="selectReconnectRecommended"
                >
                  选择断线前角色
                </button>
              </div>
              
              <div v-if="!requiresCharacterSelection" class="empty-state">
                <i class="fas fa-dice-d20 empty-icon"></i>
                <div class="empty-title">自由跑团模式</div>
                <div class="empty-tip">本房间无预设剧本，玩家将使用自己的档案角色</div>
              </div>

              <div v-else-if="!effectiveScenario" class="empty-state">
                <i class="fas fa-scroll empty-icon"></i>
                <div class="empty-title">剧本加载中</div>
                <div class="empty-tip">正在同步房间剧本数据，请稍候...</div>
              </div>
              
              <div v-else class="character-list">
                <div class="scenario-desc">
                  <h4>{{ effectiveScenario.name }}</h4>
                  <p>{{ effectiveScenario.background }}</p>
                </div>
                
                <div
                  v-for="char in effectiveScenario.pregenCharacters || []"
                  :key="char.id"
                  class="char-select-card"
                  :class="{
                    'selected': mySelectedCharId === char.id,
                    'taken': isCharTakenByOthers(char.id),
                    'recommended': reconnectSelectionRequired && reconnectRecommendedCharId === char.id && !isCharTakenByOthers(char.id)
                  }"
                  @click="selectCharacter(char.id)"
                >
                  <div class="char-info">
                    <div class="char-name">{{ char.name }}</div>
                    <div class="char-class">{{ char.race }} {{ char.class }}</div>
                  </div>
                  <div class="char-status">
                    <button class="char-detail-btn" @click.stop="openCharacterDetail(char)" title="查看角色详情">
                      <i class="fas fa-circle-info"></i>
                      <span>详情</span>
                    </button>
                    <span v-if="mySelectedCharId === char.id" class="status-badge mine">由我选择</span>
                    <span v-else-if="isCharTakenByOthers(char.id)" class="status-badge taken">已被 {{ getCharOwnerName(char.id) }} 选择</span>
                    <span
                      v-else-if="reconnectSelectionRequired && reconnectRecommendedCharId === char.id"
                      class="status-badge recommended"
                    >
                      断线前角色推荐
                    </span>
                    <span v-else class="status-badge available">可选</span>
                  </div>
                </div>
                
                <!-- 取消选择按钮 -->
                <button
                  v-if="mySelectedCharId && !reconnectSelectionRequired"
                  class="modern-action-btn cancel-select-btn"
                  @click.stop="selectCharacter(null)"
                >
                  取消选择
                </button>
              </div>
            </div>
          </div>

          <!-- 右侧：玩家列表与聊天（移动端抽屉） -->
          <div class="lobby-right" :class="{ 'mobile-drawer-open': isMobileViewport && showMobileSidebar }">
            <div v-if="isMobileViewport" class="mobile-drawer-header">
              <div class="mobile-drawer-top">
                <div class="mobile-drawer-title">玩家与聊天</div>
                <button class="mobile-drawer-close" @click="closeMobileSidebar" title="关闭侧栏">
                  <i class="fas fa-times"></i>
                </button>
              </div>
              <div class="mobile-drawer-tabs">
                <button
                  class="mobile-drawer-tab"
                  :class="{ active: mobileDrawerTab === 'players' }"
                  @click="switchMobileDrawerTab('players')"
                >
                  玩家列表
                </button>
                <button
                  class="mobile-drawer-tab"
                  :class="{ active: mobileDrawerTab === 'chat' }"
                  @click="switchMobileDrawerTab('chat')"
                >
                  聊天
                </button>
              </div>
            </div>

            <!-- 玩家列表 -->
            <div v-show="!isMobileViewport || mobileDrawerTab === 'players'" class="settings-card players-card">
              <div class="card-border"></div>
              <div class="panel-content players-panel-content">
                <div class="players-header">
                  <h3 class="section-title players-title"><i class="fas fa-users"></i> 玩家列表</h3>
                  <button class="modern-action-btn invite-btn" @click="openInviteModal" title="邀请好友">
                    <i class="fas fa-user-plus"></i> 邀请
                  </button>
                </div>
                <div class="player-list players-scroll">
                  <div v-for="p in room?.players" :key="p.userId" class="player-item" :class="{ 'is-disconnected': !!p.isDisconnected }">
                    <div class="player-info">
                      <i class="fas fa-user-circle player-avatar"></i>
                      <span class="player-name">{{ p.username }}</span>
                      <span v-if="sameUserId(p.userId, room?.hostId)" class="host-badge"><i class="fas fa-crown"></i> 房主</span>
                      <span v-if="sameUserId(p.userId, mpStore.myUserId)" class="me-badge">(我)</span>
                      <span class="selected-char-tag" v-if="getCharNameForUser(p.userId)">
                        <i class="fas fa-id-card"></i> {{ getCharNameForUser(p.userId) }}
                      </span>
                      <span v-if="p.isDisconnected" class="disconnect-badge">
                        <i class="fas fa-wifi"></i> 暂离 {{ formatDisconnectCountdown(p.disconnectDeadline) }}
                      </span>
                    </div>
                    <div class="player-actions" v-if="mpStore.isHost && !sameUserId(p.userId, mpStore.myUserId)">
                      <button class="kick-btn" @click="kickPlayer(p.userId)" title="踢出房间"><i class="fas fa-ban"></i></button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- OOC 聊天室 -->
            <div v-show="!isMobileViewport || mobileDrawerTab === 'chat'" class="settings-card chat-card">
              <div class="card-border"></div>
              <div class="panel-content chat-content">
                <div class="chat-messages" ref="chatScrollRef">
                  <div v-if="mpStore.oocMessages.length === 0" class="chat-empty">暂无消息，来打个招呼吧~</div>
                  <div v-for="msg in mpStore.oocMessages" :key="msg.id" class="chat-message" :class="{'is-me': msg.userId === mpStore.myUserId}">
                    <div class="msg-header">
                      <span class="msg-author">{{ msg.username }}</span>
                      <span class="msg-time">{{ formatTime(msg.timestamp) }}</span>
                    </div>
                    <div class="msg-body">{{ msg.content }}</div>
                  </div>
                </div>
                <div class="chat-input-area">
                  <input
                    type="text"
                    v-model="chatInput"
                    class="text-input"
                    placeholder="按 Enter 发送消息..."
                    @keyup.enter="sendChatMessage"
                  />
                  <button class="send-btn" @click="sendChatMessage"><i class="fas fa-paper-plane"></i></button>
                </div>
              </div>
            </div>
          </div>

          <div
            v-if="isMobileViewport"
            class="mobile-sidebar-mask"
            :class="{ show: showMobileSidebar }"
            @click="closeMobileSidebar"
          ></div>
        </div>

        <!-- 底部房主操作 -->
        <div class="lobby-footer" v-if="mpStore.isHost && room?.status !== 'playing'">
          <button class="primary-btn start-btn" @click="startGame" @mouseenter="playHover" :disabled="!canStartGame">
            <i class="fas fa-play"></i> 开始跑团
          </button>
          <div class="start-tip" v-if="!canStartGame && requiresCharacterSelection">需要所有玩家都选择角色后才能开始</div>
        </div>
        <div class="lobby-footer" v-else-if="room?.status !== 'playing'">
          <div class="start-tip">等待房主开始游戏...</div>
        </div>
        <div class="lobby-footer" v-else-if="room?.status === 'playing' && reconnectSelectionRequired">
          <div class="start-tip">请确认角色以继续游戏...</div>
        </div>
        <div class="lobby-footer" v-else-if="room?.status === 'playing'">
          <button class="primary-btn start-btn" @click="resumeGame" @mouseenter="playHover">
            <i class="fas fa-play"></i> 返回游戏
          </button>
        </div>
      </div>

      <!-- 角色详情弹窗 (浅色现代风格) -->
      <Transition name="fade">
        <div v-if="viewingChar" class="modal-overlay" @click="closeCharacterDetail">
          <div class="modern-char-modal" @click.stop>
            <button class="modern-close-btn" @click="closeCharacterDetail" title="关闭"><i class="fas fa-times"></i></button>

            <!-- Decorative top borders -->
            <div class="deco-top-left"><div class="sq"></div><div class="sq"></div><div class="sq"></div></div>
            <div class="deco-top-right"></div>

            <div class="modern-modal-layout">
              <!-- Left Panel -->
              <div class="modern-left-panel">
                <div class="modern-header">
                  <div class="modern-label">CHARACTER CARD</div>
                  <div class="modern-vert-line"></div>
                  <div class="modern-race-class">{{ viewingChar.charData.race || 'Unknown' }} | {{ viewingChar.charData.class || 'Unknown' }}</div>
                  <div class="modern-title-group">
                    <div class="modern-title-main">CHARACTER</div>
                    <div class="modern-title-sub">DESIGN</div>
                  </div>
                  <div class="modern-brand">
                    <span class="brand-p1">DATA</span><span class="brand-p2">ARCHIVE</span>
                  </div>
                </div>

                <div class="modern-scroll-content">
                  <!-- Core Stats -->
                  <div class="modern-section">
                    <div class="modern-section-title">CORE STATUS</div>
                    <div class="modern-stat-row">
                      <span class="modern-stat-label">HP</span>
                      <span class="modern-stat-line"></span>
                      <span class="modern-stat-val">{{ viewingChar.charData.hp || 10 }}/{{ viewingChar.charData.maxHp || 10 }}</span>
                    </div>
                    <div class="modern-stat-row">
                      <span class="modern-stat-label">MP</span>
                      <span class="modern-stat-line"></span>
                      <span class="modern-stat-val">{{ viewingChar.charData.mp || 10 }}/{{ viewingChar.charData.maxMp || 10 }}</span>
                    </div>
                  </div>

                  <!-- Custom Stats -->
                  <div class="modern-section" v-if="viewingChar.charData.customStats?.length">
                    <div class="modern-section-title">ATTRIBUTES</div>
                    <div class="modern-attr-grid">
                      <div v-for="stat in viewingChar.charData.customStats" :key="stat.name" class="modern-attr-item">
                        <span class="attr-name">{{ stat.name }}</span>
                        <span class="attr-val">{{ stat.value }}</span>
                      </div>
                    </div>
                  </div>

                  <!-- Skills -->
                  <div class="modern-section" v-if="viewingChar.charData.skills?.length">
                    <div class="modern-section-title">SKILLS & ABILITIES</div>
                    <div class="modern-skill-list">
                      <div v-for="skill in viewingChar.charData.skills" :key="skill.name" class="modern-skill-item">
                        <div class="modern-skill-header">
                          <span class="modern-skill-name">{{ skill.name }}</span>
                          <span class="modern-skill-cost">{{ skill.cost || '无消耗' }}</span>
                        </div>
                        <div class="modern-skill-desc" v-if="skill.description">{{ skill.description }}</div>
                        <div class="modern-skill-effect" v-if="skill.effect">{{ skill.effect }}</div>
                      </div>
                    </div>
                  </div>

                  <!-- Background -->
                  <div class="modern-section" v-if="viewingChar.charData.background">
                    <div class="modern-section-title">BACKGROUND</div>
                    <div class="modern-desc-text">{{ viewingChar.charData.background }}</div>
                  </div>
                </div>
              </div>

              <!-- Right Panel -->
              <div class="modern-right-panel">
                <div class="modern-name-block">
                  <div class="modern-name-bg">{{ viewingChar.username }}</div>
                  <div class="modern-name-front">
                    <span class="name-highlight">{{ viewingChar.charName.slice(0, Math.ceil(viewingChar.charName.length/2)) }}</span>
                    <span class="name-dark">{{ viewingChar.charName.slice(Math.ceil(viewingChar.charName.length/2)) }}</span>
                  </div>
                  <div class="modern-player-name">PLAYER: {{ viewingChar.username }}</div>
                </div>

                <div class="modern-portrait-container">
                  <div v-if="detailPortraitLoading" class="modern-portrait-loading">
                    <i class="fas fa-spinner fa-spin"></i>
                  </div>
                  <img v-else-if="detailBackdropPortrait && !detailPortraitLoadFailed" :src="detailBackdropPortrait" class="modern-portrait" />
                  <div v-else class="modern-portrait-placeholder">NO IMAGE</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Transition>

      <!-- 离开房间确认弹窗 -->
      <Transition name="fade">
        <div v-if="showLeaveConfirm" class="modal-overlay" @click="showLeaveConfirm = false">
          <div class="modern-confirm-modal" @click.stop>
            <div class="deco-top-left"><div class="sq"></div><div class="sq"></div><div class="sq"></div></div>
            
            <div class="confirm-content-wrapper">
              <div class="confirm-icon-wrapper">
                <i class="fas fa-door-open"></i>
              </div>
              <h3 class="confirm-title">离开房间</h3>
              <p class="confirm-desc">确定要离开当前房间吗？</p>
              
              <div class="confirm-actions">
                <button class="modern-action-btn" @click="showLeaveConfirm = false">
                  <i class="fas fa-times"></i> 取消
                </button>
                <button class="modern-action-btn danger-btn" @click="confirmLeaveRoom">
                  <i class="fas fa-sign-out-alt"></i> 确定离开
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>

      <!-- 邀请好友弹窗 (发送方) -->
      <Transition name="fade">
        <div v-if="showInviteModal" class="modal-overlay" @click.self="showInviteModal = false">
          <div class="invite-modal-content">
            <div class="modal-header">
              <h3>邀请好友</h3>
              <button class="close-icon-btn" @click="showInviteModal = false"><i class="fas fa-times"></i></button>
            </div>
            <div class="friend-list">
              <div v-if="onlineFriends.length === 0" class="empty-friends">暂无在线好友</div>
              <div v-for="friend in onlineFriends" :key="friend.userId" class="friend-item">
                <div class="friend-info">
                  <i class="fas fa-user-circle"></i>
                  <span>{{ friend.username }}</span>
                </div>
                <button class="modern-action-btn invite-action-btn" @click="sendInvite(friend.userId)">邀请</button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </Transition>

  <!-- 被邀请提示弹窗 (接收方) -->
  <Transition name="slide-down">
    <div v-if="incomingInvite" class="incoming-invite-toast">
      <div class="invite-toast-bg"></div>
      <div class="invite-toast-content">
        <div class="invite-toast-icon">
          <i class="fas fa-envelope-open-text"></i>
        </div>
        <div class="invite-toast-info">
          <div class="invite-toast-title">跑团邀请</div>
          <div class="invite-toast-desc">
            <span class="highlight">{{ incomingInvite.inviterName }}</span> 邀请你加入房间 <br/>
            【<span class="highlight">{{ incomingInvite.roomName }}</span>】
          </div>
          <div class="invite-toast-timer">将在 {{ inviteCountDown }}s 后自动拒绝</div>
        </div>
        <div class="invite-toast-actions">
          <button class="toast-btn reject" @click="handleInvite(false)">
            <i class="fas fa-times"></i>
          </button>
          <button class="toast-btn accept" @click="handleInvite(true)">
            <i class="fas fa-check"></i>
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useMultiplayerStore } from '../stores/multiplayerStore'
import { useAppStore } from '../stores/appStore'
import { useDialog } from '../composables/useDialog'
import { useApi } from '../composables/useApi'
import { soundManager } from '../utils/sound'
import startBg from '../assets/start_bg.jpg'

const props = defineProps({
  visible: Boolean
})

const emit = defineEmits(['leave', 'game-start'])

const mpStore = useMultiplayerStore()
const appStore = useAppStore()
const dialog = useDialog()
const { apiRequest } = useApi()

const isDarkMode = computed(() => appStore.globalConfig.theme?.adventureTheme === 'dark')

const room = computed(() => mpStore.currentRoom)
const chatInput = ref('')
const chatScrollRef = ref(null)
const isManualLeaving = ref(false)
const showLeaveConfirm = ref(false)
const nowTs = ref(Date.now())
const showMobileSidebar = ref(false)
const mobileDrawerTab = ref('players')
const isMobileViewport = ref(false)
const viewingChar = ref(null)
const detailBackdropPortrait = computed(() => {
  return String(viewingChar.value?.charData?.portrait || '').trim()
})
const detailPortraitLoading = ref(false)
const detailPortraitLoadFailed = ref(false)
let detailPortraitLoadToken = 0
let disconnectTicker = null
let mobileViewportQuery = null

const effectiveScenario = computed(() => room.value?.scenario || null)
const hasScenario = computed(() => {
  if (!room.value) return false

  // 优先信任后端显式标记，避免仅凭 scenarioId 误判导致长期“剧本加载中”
  if (room.value.hasScenario === true) return true
  if (room.value.hasScenario === false) return false

  // 兼容旧字段
  return !!room.value.scenario || !!room.value.scenarioMeta
})

const requiresCharacterSelection = computed(() => {
  if (!hasScenario.value) return false
  if (room.value?.scenarioMeta?.historyMode === 'free') return false
  if (effectiveScenario.value?.historyMode === 'free') return false
  return true
})

const reconnectSelectionGate = computed(() => {
  const gate = mpStore.reconnectCharacterSelectionGate
  if (!gate || !room.value?.id) return null
  if (String(gate.roomId || '') !== String(room.value.id)) return null
  if (!gate.requiresSelection) return null
  return gate
})

const reconnectSelectionRequired = computed(() => !!reconnectSelectionGate.value)

const reconnectRecommendedCharId = computed(() => {
  if (!reconnectSelectionGate.value) return null
  return reconnectSelectionGate.value.recommendedCharId || reconnectSelectionGate.value.lastCharId || null
})

const reconnectSelectionMessage = computed(() => {
  if (!reconnectSelectionGate.value) return ''
  return reconnectSelectionGate.value.message || '检测到你刚刚断线重连，请先确认角色后继续。'
})

const mySelectedCharId = computed(() => {
  return getSelectedCharIdByUserId(room.value, mpStore.myUserId)
})

const hostDisconnectNotice = computed(() => {
  if (!room.value || !mpStore.hostDisconnectState) return null
  const state = mpStore.hostDisconnectState
  if (state.roomId && String(state.roomId) !== String(room.value.id)) return null

  const deadline = Number(state.deadline || 0)
  const remainSeconds = deadline ? Math.max(0, Math.ceil((deadline - nowTs.value) / 1000)) : null
  return {
    ...state,
    remainSeconds,
    countdownText: remainSeconds === null ? '短时间' : `${remainSeconds}s`
  }
})

function updateDetailPortraitLoadingState(portraitUrl = '') {
  detailPortraitLoadToken += 1
  const currentToken = detailPortraitLoadToken
  const safePortrait = String(portraitUrl || '').trim()

  if (!safePortrait) {
    detailPortraitLoading.value = false
    detailPortraitLoadFailed.value = false
    return
  }

  if (typeof Image === 'undefined') {
    detailPortraitLoading.value = false
    detailPortraitLoadFailed.value = false
    return
  }

  detailPortraitLoading.value = true
  detailPortraitLoadFailed.value = false

  const probeImage = new Image()
  probeImage.onload = () => {
    if (currentToken !== detailPortraitLoadToken) return
    detailPortraitLoading.value = false
    detailPortraitLoadFailed.value = false
  }
  probeImage.onerror = () => {
    if (currentToken !== detailPortraitLoadToken) return
    detailPortraitLoading.value = false
    detailPortraitLoadFailed.value = true
  }
  probeImage.src = safePortrait
}

watch(detailBackdropPortrait, (nextPortrait) => {
  updateDetailPortraitLoadingState(nextPortrait)
}, { immediate: true })

function resetMobileSidebarState() {
  showMobileSidebar.value = false
  mobileDrawerTab.value = 'players'
}

function updateMobileViewport(matches) {
  isMobileViewport.value = !!matches
  if (!isMobileViewport.value) {
    resetMobileSidebarState()
  }
}

function handleMobileViewportChange(event) {
  updateMobileViewport(event?.matches)
}

function toggleMobileSidebar() {
  if (!isMobileViewport.value) return
  playClick()
  showMobileSidebar.value = !showMobileSidebar.value
  if (showMobileSidebar.value) {
    mobileDrawerTab.value = 'players'
  }
}

function closeMobileSidebar() {
  showMobileSidebar.value = false
}

function switchMobileDrawerTab(tab) {
  mobileDrawerTab.value = tab === 'chat' ? 'chat' : 'players'
}

// ================== 邀请系统 ==================
const showInviteModal = ref(false)
const onlineFriends = ref([])
const friendList = ref([])
const incomingInvite = ref(null)
const inviteCountDown = ref(0)
let inviteTimer = null

async function openInviteModal() {
  playClick()
  showInviteModal.value = true
  if (mpStore.socket) {
    try {
      const result = await apiRequest('/friends/list')
      friendList.value = result?.data || []
    } catch (e) {
      console.error('获取好友列表失败:', e)
    }
    // 请求在线用户列表
    mpStore.socket.emit('get_online_users')
  }
}

function sendInvite(targetUserId) {
  playClick()
  if (mpStore.socket && room.value) {
    mpStore.socket.emit('send_invite', {
      targetUserId,
      roomId: room.value.id,
      roomName: room.value.name,
      inviterName: mpStore.myUsername
    })
    dialog.toast('邀请已发送')
  }
}

async function handleInvite(accept) {
  playClick()
  if (inviteTimer) clearInterval(inviteTimer)

  const invite = incomingInvite.value
  incomingInvite.value = null

  if (!accept || !invite) return

  const res = await mpStore.joinRoom(invite.roomId, '')
  if (!res?.success) {
    dialog.alert(res?.message || '加入受邀房间失败')
  }
}

onMounted(() => {
  disconnectTicker = setInterval(() => {
    nowTs.value = Date.now()
  }, 1000)

  if (typeof window !== 'undefined') {
    window.addEventListener('room-rejoin-success', handleRoomRejoinSuccess)

    mobileViewportQuery = window.matchMedia('(max-width: 900px)')
    updateMobileViewport(mobileViewportQuery.matches)
    if (typeof mobileViewportQuery.addEventListener === 'function') {
      mobileViewportQuery.addEventListener('change', handleMobileViewportChange)
    } else if (typeof mobileViewportQuery.addListener === 'function') {
      mobileViewportQuery.addListener(handleMobileViewportChange)
    }
  }

  const handleOnlineUsersList = (users) => {
    const roomUserIds = room.value?.players?.map(p => String(p.userId)) || []
    const fIds = friendList.value.map(f => String(f.user?.id || f.id))
    onlineFriends.value = users.filter(u =>
      String(u.userId) !== String(mpStore.myUserId) &&
      !roomUserIds.includes(String(u.userId)) &&
      fIds.includes(String(u.userId))
    )
  }

  const handleReceiveInvite = (inviteData) => {
    incomingInvite.value = inviteData
    inviteCountDown.value = 15
    soundManager.playDing && soundManager.playDing()
    if (inviteTimer) clearInterval(inviteTimer)
    inviteTimer = setInterval(() => {
      inviteCountDown.value--
      if (inviteCountDown.value <= 0) {
        handleInvite(false) // 自动超时拒绝
      }
    }, 1000)
  }

  const socketHandlers = {
    online_users_list: handleOnlineUsersList,
    receive_invite: handleReceiveInvite
  }

  if (mpStore.socket) {
    mpStore.socket.on('online_users_list', socketHandlers.online_users_list)
    mpStore.socket.on('receive_invite', socketHandlers.receive_invite)
  }

  window.__roomLobbySocketHandlers = socketHandlers;
})

onUnmounted(() => {
  if (inviteTimer) clearInterval(inviteTimer)
  if (disconnectTicker) {
    clearInterval(disconnectTicker)
    disconnectTicker = null
  }
  if (typeof window !== 'undefined') {
    window.removeEventListener('room-rejoin-success', handleRoomRejoinSuccess)
  }
  if (mobileViewportQuery) {
    if (typeof mobileViewportQuery.removeEventListener === 'function') {
      mobileViewportQuery.removeEventListener('change', handleMobileViewportChange)
    } else if (typeof mobileViewportQuery.removeListener === 'function') {
      mobileViewportQuery.removeListener(handleMobileViewportChange)
    }
    mobileViewportQuery = null
  }
  if (mpStore.socket && window.__roomLobbySocketHandlers) {
    const handlers = window.__roomLobbySocketHandlers;
    mpStore.socket.off('online_users_list', handlers.online_users_list)
    mpStore.socket.off('receive_invite', handlers.receive_invite)
    delete window.__roomLobbySocketHandlers;
  }
  
  friendList.value = []
})

const canStartGame = computed(() => {
  if (!room.value) return false
  if (!requiresCharacterSelection.value) return true // 自由模式随时可开
  if (!effectiveScenario.value) return false // 剧本未同步完时不允许开始

  // 剧本模式：每个玩家都必须选了卡
  const playersCount = room.value.players.length
  const selectionsCount = Object.keys(room.value.characterSelections || {}).length
  return selectionsCount === playersCount
})

// 监听消息自动滚动
watch(() => mpStore.oocMessages.length, () => {
  nextTick(() => {
    if (chatScrollRef.value) {
      chatScrollRef.value.scrollTop = chatScrollRef.value.scrollHeight
    }
  })
})

watch(() => room.value, (nextRoom) => {
  if (!props.visible) return
  if (nextRoom) return
  if (isManualLeaving.value) return
  emit('leave')
})

watch(() => props.visible, (visible) => {
  if (visible) {
    resetMobileSidebarState()
  }
})

watch(() => room.value?.id, () => {
  if (isMobileViewport.value) {
    resetMobileSidebarState()
  }
})

watch([() => showMobileSidebar.value, () => mobileDrawerTab.value], () => {
  if (!isMobileViewport.value || !showMobileSidebar.value || mobileDrawerTab.value !== 'chat') return
  nextTick(() => {
    if (chatScrollRef.value) {
      chatScrollRef.value.scrollTop = chatScrollRef.value.scrollHeight
    }
  })
})

function sameUserId(a, b) {
  const left = String(a ?? '').trim()
  const right = String(b ?? '').trim()
  if (!left || !right) return false
  return left === right
}

function getSelectedCharIdByUserId(targetRoom, userId) {
  if (!targetRoom || !targetRoom.characterSelections || typeof targetRoom.characterSelections !== 'object') {
    return null
  }

  const directValue = String(targetRoom.characterSelections[userId] ?? '').trim()
  if (directValue) return directValue

  const entry = Object.entries(targetRoom.characterSelections)
    .find(([uid]) => sameUserId(uid, userId))
  const matchedValue = String(entry?.[1] ?? '').trim()
  return matchedValue || null
}

function isCharTakenByOthers(charId) {
  if (!room.value || !room.value.characterSelections) return false
  for (const [uid, cid] of Object.entries(room.value.characterSelections)) {
    if (cid === charId && !sameUserId(uid, mpStore.myUserId)) return true
  }
  return false
}

function getCharOwnerName(charId) {
  if (!room.value || !room.value.characterSelections) return '未知'
  for (const [uid, cid] of Object.entries(room.value.characterSelections)) {
    if (cid === charId) {
      const p = room.value.players.find(p => sameUserId(p.userId, uid))
      return p ? p.username : '未知'
    }
  }
  return '未知'
}

function getCharNameForUser(userId) {
  if (!room.value || !room.value.characterSelections) return null
  const entry = Object.entries(room.value.characterSelections).find(([uid]) => sameUserId(uid, userId))
  const charId = entry?.[1] || null
  if (!charId) return null
  const charData = effectiveScenario.value?.pregenCharacters?.find(c => c.id === charId)
  return charData ? charData.name : null
}

function getCharOwnerForDetail(charId) {
  if (!room.value || !room.value.characterSelections) return null
  for (const [uid, cid] of Object.entries(room.value.characterSelections)) {
    if (cid === charId) {
      const player = room.value.players.find(p => sameUserId(p.userId, uid))
      return {
        userId: uid,
        username: player?.username || '未知玩家'
      }
    }
  }
  return null
}

function openCharacterDetail(char) {
  if (!char) return
  const owner = getCharOwnerForDetail(char.id)
  viewingChar.value = {
    userId: owner?.userId || '',
    username: owner?.username || '暂无玩家选择',
    charName: char.name || '未知角色',
    charData: char || {}
  }
  playClick()
  nextTick(() => {
    const el = document.querySelector('.modern-scroll-content')
    if (el) el.scrollTop = 0
    const layout = document.querySelector('.modern-modal-layout')
    if (layout) layout.scrollTop = 0
  })
}

function closeCharacterDetail() {
  viewingChar.value = null
}

async function selectReconnectRecommended() {
  if (!reconnectRecommendedCharId.value) return
  await selectCharacter(reconnectRecommendedCharId.value)
}

async function selectCharacter(charId) {
  if (charId && isCharTakenByOthers(charId)) return
  if (
    reconnectSelectionRequired.value &&
    (charId === null || charId === undefined || String(charId).trim() === '')
  ) {
    return
  }

  playClick()
  const res = await mpStore.selectCharacter(charId)
  if (!res?.success) {
    dialog.alert(res?.message || '选择失败')
  } else if (room.value?.status === 'playing') {
    // 选角成功且房间正在进行中（重连选角情况），直接返回游戏
    resumeGame()
  }
}

function resumeGame() {
  playClick()
  emit('game-start')
}

async function leaveRoom() {
  playClick()
  showLeaveConfirm.value = true
}

async function confirmLeaveRoom() {
  playClick()
  showLeaveConfirm.value = false
  isManualLeaving.value = true
  try {
    await mpStore.leaveRoom()
    emit('leave')
  } finally {
    isManualLeaving.value = false
  }
}

async function kickPlayer(userId) {
  playClick()
  if (await dialog.confirm('确定要踢出该玩家吗？')) {
    await mpStore.kickPlayer(userId)
  }
}

async function startGame() {
  playClick()
  if (!canStartGame.value) return
  const res = await mpStore.startGame()
  if (!res.success) {
    dialog.alert(res.message || '启动失败')
  }
}

async function sendChatMessage() {
  if (!chatInput.value.trim()) return
  const msg = chatInput.value.trim()
  chatInput.value = ''
  await mpStore.sendOocMessage(msg)
}

function copyRoomId() {
  if (room.value?.id) {
    navigator.clipboard.writeText(room.value.id)
    dialog.toast('房间号已复制')
  }
}

function formatTime(ts) {
  const d = new Date(ts)
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
}

function formatDisconnectCountdown(deadline) {
  const safeDeadline = Number(deadline || 0)
  if (!safeDeadline) return '重连中'
  const remainSeconds = Math.max(0, Math.ceil((safeDeadline - nowTs.value) / 1000))
  return `${remainSeconds}s`
}

function handleRoomRejoinSuccess(event) {
  const message = String(event?.detail || '网络已恢复，已自动回到原房间。')
  if (typeof dialog?.toast === 'function') {
    dialog.toast(message)
  }
}

function playHover() {
  soundManager.playHover()
}

function playClick() {
  soundManager.playClick()
}
</script>

<style scoped>
.account-settings-screen {
  --gold-primary: #e0e0e0; /* 修改为银白 */
  --gold-light: #ffffff;
  --gold-glow: rgba(255, 255, 255, 0.2);
  --bg-dark: #0a0a0c;
  --text-primary: #e0e0e0;
  --text-secondary: rgba(255, 255, 255, 0.6);
  --text-dim: rgba(255, 255, 255, 0.4);
  --glass-bg: transparent;
  --glass-border: rgba(255, 255, 255, 0.15);
  
  position: fixed;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 500;
}

.background-layer {
  position: absolute;
  inset: 0;
}

.bg-image {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  filter: blur(6px) brightness(0.2) grayscale(0.8);
  transform: scale(1.05);
}

.bg-overlay-light {
  position: absolute;
  inset: 0;
  background: rgba(236, 242, 238, 0.85); /* modern surface color */
  backdrop-filter: blur(10px);
}

.modern-lobby {
  background: linear-gradient(160deg, #ecf2ee 0%, #e4ede7 100%);
  border: 3px solid #1f2e28;
  border-radius: 16px;
  box-shadow: 0 20px 40px rgba(0,0,0,0.2);
  color: #1f2e28;
  font-family: 'Helvetica Neue', Helvetica, Arial, 'Noto Sans SC', sans-serif;
  overflow: hidden;
}

.main-content.lobby-content {
  position: relative;
  z-index: 10;
  width: 95%;
  max-width: 1100px;
  height: 90vh;
  display: flex;
  flex-direction: column;
  padding: 20px;
}

.lobby-header.modern-header-area {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  background: transparent;
  border-bottom: 3px solid #1f2e28;
  padding: 10px 0 20px 0;
  border-radius: 0;
  position: relative;
  z-index: 10;
}

.room-title-area {
  margin-left: 60px; /* offset for deco-top-left */
}

.room-name {
  font-size: 32px;
  font-weight: 900;
  color: #1f2e28;
  font-family: 'Helvetica Neue', Helvetica, Arial, 'Noto Sans SC', sans-serif;
  letter-spacing: -0.5px;
  margin: 0 0 5px 0;
  text-transform: uppercase;
}

.room-id {
  font-size: 13px;
  color: #555;
  font-weight: bold;
}

.room-status {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-right: 20px;
}

.modern-action-btn {
  background: #fff;
  border: 2px solid #1f2e28;
  color: #1f2e28;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: bold;
  font-size: 14px;
  transition: all 0.2s;
  box-shadow: 2px 2px 0px #1f2e28;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.modern-action-btn:hover,
.modern-action-btn:focus {
  background: #20c997;
  color: #fff;
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0px #1f2e28;
  outline: none;
}
.modern-action-btn:active {
  background: #20c997;
  color: #fff;
  transform: translate(0, 0);
  box-shadow: 2px 2px 0px #1f2e28;
  outline: none;
}

.host-disconnect-banner {
  margin: -10px 0 18px;
  padding: 10px 14px;
  border-left: 4px solid #e74c3c;
  color: #c0392b;
  font-size: 13px;
  letter-spacing: 0.4px;
  background: #fadbd8;
  border-radius: 4px;
}

.host-disconnect-banner i {
  margin-right: 8px;
  color: #c0392b;
}

.reconnect-character-banner {
  margin: -6px 0 14px;
  padding: 10px 12px;
  border-left: 4px solid #f39c12;
  color: #d35400;
  background: #fdebd0;
  border-radius: 4px;
  font-size: 13px;
  letter-spacing: 0.3px;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.reconnect-character-banner i {
  color: #d35400;
}

.reconnect-recommend-btn {
  border: 1px solid #d35400;
  background: transparent;
  color: #d35400;
  padding: 5px 10px;
  font-size: 12px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.25s ease;
  font-weight: bold;
}

.reconnect-recommend-btn:hover {
  background: #d35400;
  color: #fff;
}

.player-count {
  font-size: 18px;
  font-weight: 800;
  color: #1f2e28;
}

/* action-btn kept for other usages if any, but mostly replaced by modern-action-btn */
.action-btn {
  background: transparent;
  border: 1px solid rgba(255,255,255,0.2);
  color: var(--text-secondary);
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s;
}

.action-btn:hover {
  background: rgba(255,255,255,0.1);
  color: #fff;
}

.mobile-panel-toggle,
.mobile-sidebar-mask,
.mobile-drawer-header {
  display: none;
}

.invite-btn {
  padding: 4px 10px;
  font-size: 12px;
}

.lobby-body {
  display: flex;
  gap: 20px;
  flex: 1;
  min-height: 0;
}

.lobby-left {
  flex: 3;
  display: flex;
  flex-direction: column;
}

.lobby-right {
  flex: 2;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.settings-card {
  position: relative;
  background: #f7f9f8;
  border: 2px solid #1f2e28;
  border-radius: 8px;
  box-shadow: 4px 4px 0px rgba(31,46,40,0.1);
  overflow: hidden;
}

.card-border {
  display: none;
}

.panel-content {
  padding: 20px;
  height: 100%;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.section-title {
  color: #1f2e28;
  font-size: 16px;
  font-family: 'Helvetica Neue', Helvetica, Arial, 'Noto Sans SC', sans-serif;
  font-weight: 900;
  letter-spacing: 1px;
  margin: 0 0 15px 0;
  border-bottom: 2px solid #1f2e28;
  padding-bottom: 8px;
  text-transform: uppercase;
}

.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  opacity: 0.8;
}

.empty-icon { font-size: 40px; color: #20c997; margin-bottom: 15px; }
.empty-title { color: #1f2e28; font-weight: bold; font-size: 18px; margin-bottom: 5px; }
.empty-tip { color: #555; font-size: 13px; }

/* 角色选择列表 */
.scenario-desc {
  margin-bottom: 25px;
  background: #fff;
  border-left: 4px solid #20c997;
  padding: 15px;
  border-radius: 4px;
  border: 1px solid #ddd;
  border-left-width: 4px;
}

.scenario-desc h4 { color: #1f2e28; font-weight: 900; font-family: 'Helvetica Neue', sans-serif; margin: 0 0 8px 0; letter-spacing: 0px;}
.scenario-desc p { color: #555; font-size: 13px; margin: 0; line-height: 1.6; }

.char-select-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  border: 2px solid #1f2e28;
  background: #fff;
  border-radius: 6px;
  margin-bottom: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.char-select-card:hover:not(.taken) {
  transform: translate(-2px, -2px);
  box-shadow: 4px 4px 0px #20c997;
  border-color: #20c997;
}

.char-select-card.selected {
  border-color: #20c997;
  background: #eefaf6;
  box-shadow: 4px 4px 0px #20c997;
  transform: translate(-2px, -2px);
}

.char-select-card.recommended {
  border-color: #f39c12;
  background: #fdf6ec;
}

.char-select-card.taken {
  opacity: 0.6;
  cursor: not-allowed;
  background: #f0f0f0;
  border-color: #ccc;
}

.char-name { font-size: 16px; font-weight: 800; color: #1f2e28; margin-bottom: 4px; }
.char-class { font-size: 12px; color: #666; font-weight: bold; }

.char-status {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.char-detail-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 10px;
  border: 1px solid #1f2e28;
  background: #fff;
  color: #1f2e28;
  border-radius: 4px;
  font-size: 12px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.2s ease;
}

.char-detail-btn i {
  font-size: 12px;
}

.char-detail-btn:hover {
  background: #1f2e28;
  color: #fff;
}

.status-badge {
  font-size: 12px;
  padding: 4px 12px;
  border-radius: 4px;
  font-family: 'Helvetica Neue', sans-serif;
  font-weight: 800;
  letter-spacing: 0px;
}
.status-badge.available { border: 2px solid #1f2e28; background: #fff; color: #1f2e28; }
.status-badge.mine { background: #20c997; color: #fff; border: 2px solid #20c997; }
.status-badge.taken { background: #e0e0e0; color: #888; border: 2px solid #ccc; }
.status-badge.recommended { border: 2px solid #f39c12; color: #d6820f; background: #fff; }

.cancel-select-btn {
  width: 100%;
  margin-top: 15px;
  padding: 12px;
  justify-content: center;
}

/* 角色详情弹窗 - 统一版式 */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1900;
  backdrop-filter: blur(5px);
}

.char-detail-modal {
  width: 90%;
  max-width: 500px;
  padding: 20px;
}

.char-detail-content p { color: rgba(255,255,255,0.8); font-size: 14px; margin-bottom: 5px; }
.char-detail-content strong { color: var(--gold-light); }

/* 浅色现代风格人物详情弹窗 */
.modern-char-modal {
  --modern-accent: #20c997;
  --modern-ink: #1f2e28;
  --modern-surface: #ecf2ee;
  --modern-surface-2: #e4ede7;
  width: 90vw;
  max-width: 1000px;
  height: 80vh;
  max-height: 700px;
  background: #f7f9f8;
  border: 3px solid var(--modern-ink);
  border-radius: 16px;
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 40px rgba(0,0,0,0.42);
  font-family: 'Helvetica Neue', Helvetica, Arial, 'Noto Sans SC', sans-serif;
  color: var(--modern-ink);
}

.modern-close-btn {
  position: absolute;
  top: 20px;
  right: 20px;
  width: 40px;
  height: 40px;
  background: #f2f6f3;
  border: 2px solid var(--modern-ink);
  border-radius: 50%;
  cursor: pointer;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: var(--modern-ink);
  transition: all 0.2s;
  box-shadow: 2px 2px 0 var(--modern-ink);
}
.modern-close-btn:hover {
  background: var(--modern-accent);
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 var(--modern-ink);
}

/* Decorations */
.deco-top-left {
  position: absolute;
  top: 20px;
  left: 20px;
  display: grid;
  grid-template-columns: 16px 16px;
  grid-template-rows: 16px 16px;
  gap: 4px;
}
.deco-top-left .sq {
  background: #20c997;
}
.deco-top-left .sq:nth-child(1) { grid-column: 1; grid-row: 1; }
.deco-top-left .sq:nth-child(2) { grid-column: 1; grid-row: 2; }
.deco-top-left .sq:nth-child(3) { grid-column: 2; grid-row: 2; }

.deco-top-right {
  position: absolute;
  top: 20px;
  right: 80px;
  width: 120px;
  height: 24px;
  background: #20c997;
}

.modern-modal-layout {
  display: flex;
  width: 100%;
  height: 100%;
  padding-top: 60px;
}

/* Left Panel */
.modern-left-panel {
  width: 45%;
  height: 100%;
  padding: 0 30px 30px 40px;
  display: flex;
  flex-direction: column;
  position: relative;
  z-index: 10;
}

.modern-header {
  margin-bottom: 20px;
  position: relative;
}

.modern-label {
  font-weight: 800;
  font-size: 14px;
  letter-spacing: 1px;
  margin-bottom: 20px;
}

.modern-vert-line {
  width: 4px;
  height: 40px;
  background: #20c997;
  margin-bottom: 15px;
}

.modern-race-class {
  font-weight: 700;
  font-size: 13px;
  margin-bottom: 5px;
}

.modern-title-group {
  margin-bottom: 15px;
}
.modern-title-main {
  font-weight: 900;
  font-size: 24px;
  letter-spacing: -0.5px;
}
.modern-title-sub {
  font-weight: 900;
  font-size: 24px;
  letter-spacing: -0.5px;
  display: inline-block;
  border-bottom: 4px solid #111;
  padding-bottom: 2px;
}

.modern-brand {
  display: flex;
  align-items: center;
  font-size: 32px;
  font-weight: 900;
  letter-spacing: -1px;
  margin-bottom: 10px;
}
.brand-p1 {
  color: #111;
}
.brand-p2 {
  color: transparent;
  -webkit-text-stroke: 1px #111;
  writing-mode: vertical-rl;
  font-size: 16px;
  margin-left: 5px;
  letter-spacing: 2px;
}

.modern-scroll-content {
  flex: 1;
  overflow-y: auto;
  padding-right: 10px;
}
.modern-scroll-content::-webkit-scrollbar { width: 4px; }
.modern-scroll-content::-webkit-scrollbar-track { background: #e0e0e0; }
.modern-scroll-content::-webkit-scrollbar-thumb { background: #20c997; }

.modern-section {
  margin-bottom: 25px;
}
.modern-section-title {
  font-size: 11px;
  font-weight: 800;
  color: #111;
  letter-spacing: 1px;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
}
.modern-section-title::before {
  content: '';
  display: inline-block;
  width: 6px;
  height: 6px;
  background: #20c997;
  margin-right: 8px;
}

.modern-stat-row {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 700;
}
.modern-stat-label {
  width: 40px;
}
.modern-stat-line {
  flex: 1;
  height: 1px;
  background: #20c997;
  margin: 0 10px;
}
.modern-stat-val {
  min-width: 50px;
  text-align: right;
}

.modern-attr-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.modern-attr-item {
  display: flex;
  justify-content: space-between;
  border-bottom: 1px solid #ddd;
  padding-bottom: 4px;
  font-size: 13px;
}
.attr-name { font-weight: 600; color: #555; }
.attr-val { font-weight: 800; }

.modern-skill-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.modern-skill-item {
  margin-bottom: 12px;
}
.modern-skill-header {
  display: flex;
  justify-content: space-between;
  border-bottom: 2px solid #111;
  padding-bottom: 4px;
  margin-bottom: 4px;
}
.modern-skill-name {
  font-weight: 800;
  font-size: 14px;
}
.modern-skill-cost {
  font-size: 11px;
  font-weight: 700;
  color: #20c997;
}
.modern-skill-desc {
  font-size: 12px;
  color: #555;
  line-height: 1.4;
  margin-bottom: 2px;
}
.modern-skill-effect {
  font-size: 12px;
  font-weight: 700;
  color: #111;
}

.modern-desc-text {
  font-size: 13px;
  line-height: 1.6;
  color: #444;
  padding-left: 10px;
  border-left: 2px solid #20c997;
}

/* Right Panel */
.modern-right-panel {
  width: 55%;
  height: 100%;
  position: relative;
  display: flex;
  flex-direction: column;
}

.modern-name-block {
  position: absolute;
  top: -10px;
  left: -50px;
  z-index: 20;
  pointer-events: none;
}

.modern-name-bg {
  font-size: 80px;
  font-weight: 900;
  color: transparent;
  -webkit-text-stroke: 2px rgba(32, 201, 151, 0.15);
  position: absolute;
  top: -10px;
  left: 0;
  white-space: nowrap;
  letter-spacing: -2px;
}

.modern-name-front {
  font-size: 64px;
  font-weight: 900;
  line-height: 1;
  margin-top: 30px;
  white-space: nowrap;
  text-shadow: 2px 2px 0px #f7f9f8, -2px -2px 0px #f7f9f8, 2px -2px 0px #f7f9f8, -2px 2px 0px #f7f9f8;
}
.name-highlight { color: #20c997; }
.name-dark { color: #111; }

.modern-player-name {
  font-size: 14px;
  font-weight: 800;
  color: #111;
  margin-top: 5px;
  margin-left: 5px;
  text-transform: uppercase;
  background: #f7f9f8;
  display: inline-block;
  padding: 2px 8px;
  border: 1px solid #111;
}

.modern-portrait-container {
  flex: 1;
  width: 100%;
  position: relative;
  z-index: 5;
  padding: 20px 20px 20px 0;
  overflow: hidden;
}

.modern-portrait {
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: right bottom;
  filter: drop-shadow(0 0 10px rgba(0,0,0,0.1));
}

.modern-portrait-placeholder,
.modern-portrait-loading {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40px;
  font-weight: 900;
  color: rgba(0,0,0,0.05);
}

/* 玩家列表 */
.players-card { flex: 1; display: flex; flex-direction: column; min-height: 0; margin-bottom: 20px;}
.players-header { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
.players-title { margin: 0; flex: 1; border-bottom: none; }
.player-list { overflow-y: auto; margin-bottom: 10px; }
.players-scroll { flex: 1; min-height: 0; }
.player-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 15px;
  background: #fff;
  border: 2px solid #1f2e28;
  border-radius: 6px;
  margin-bottom: 8px;
}
.player-item.is-disconnected {
  border-color: #e74c3c;
  background: #fdf0ed;
}
.player-info { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.player-avatar { color: #20c997; font-size: 20px; }
.player-name { color: #1f2e28; font-size: 14px; font-weight: bold; }
.host-badge { font-size: 10px; background: #20c997; color: #fff; padding: 2px 6px; border-radius: 4px; font-weight: bold; }
.me-badge { font-size: 12px; color: #888; font-weight: bold; }
.disconnect-badge {
  font-size: 11px;
  color: #e74c3c;
  border: 1px solid #e74c3c;
  padding: 1px 8px;
  border-radius: 4px;
  background: #fff;
}
.selected-char-tag {
  font-size: 11px;
  color: #1f2e28;
  background: #eefaf6;
  border: 1px solid #20c997;
  padding: 2px 8px;
  border-radius: 4px;
  margin-left: auto;
  font-weight: bold;
}
.kick-btn { background: #fff; border: 1px solid #e74c3c; color: #e74c3c; border-radius: 4px; cursor: pointer; margin-left: 10px; padding: 4px 8px; }
.kick-btn:hover { background: #e74c3c; color: #fff; }

/* 聊天 */
.chat-card { flex: 2; display: flex; flex-direction: column; min-height: 0; }
.chat-content { padding: 15px; }
.chat-messages { flex: 1; overflow-y: auto; margin-bottom: 15px; padding-right: 5px; }
.chat-empty { text-align: center; color: #888; font-size: 12px; margin-top: 20px; font-weight: bold; }
.chat-message { margin-bottom: 15px; }
.msg-header { display: flex; justify-content: space-between; margin-bottom: 2px; }
.msg-author { font-size: 12px; color: #1f2e28; font-weight: 800; }
.is-me .msg-author { color: #20c997; }
.msg-time { font-size: 10px; color: #888; font-weight: bold; }
.msg-body { font-size: 13px; color: #333; background: #fff; padding: 8px 12px; border: 2px solid #1f2e28; border-radius: 6px; word-break: break-all; display: inline-block; margin-top: 4px; box-shadow: 2px 2px 0px rgba(31,46,40,0.1); }

.chat-input-area { display: flex; gap: 10px; }
.text-input {
  flex: 1;
  background: #fff;
  border: 2px solid #1f2e28;
  color: #1f2e28;
  padding: 10px 15px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: bold;
  transition: border-color 0.2s;
}
.text-input:focus { outline: none; border-color: #20c997; }
.send-btn {
  background: #20c997;
  color: #fff;
  border: 2px solid #1f2e28;
  width: 50px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 2px 2px 0px #1f2e28;
  display: flex;
  align-items: center;
  justify-content: center;
}
.send-btn:hover { background: #18b385; transform: translate(-1px, -1px); box-shadow: 3px 3px 0px #1f2e28; }

/* 底部房主操作 */
.lobby-footer {
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
  position: relative;
  z-index: 10;
}

.primary-btn {
  background: #20c997;
  border: 3px solid #1f2e28;
  color: #1f2e28;
  padding: 12px 40px;
  border-radius: 8px;
  cursor: pointer;
  font-family: 'Helvetica Neue', 'Noto Sans SC', sans-serif;
  font-weight: 900;
  font-size: 20px;
  letter-spacing: 2px;
  transition: all 0.2s;
  box-shadow: 4px 4px 0px #1f2e28;
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.primary-btn:hover:not(:disabled) {
  background: #18b385;
  color: #fff;
  transform: translate(-2px, -2px);
  box-shadow: 6px 6px 0px #1f2e28;
}

.primary-btn:disabled {
  background: #e0e0e0;
  border-color: #999;
  color: #888;
  box-shadow: none;
  cursor: not-allowed;
}

.start-tip { color: #555; font-size: 13px; font-weight: bold; }

/* 玩家列表滚动条样式 */
.player-list::-webkit-scrollbar { width: 6px; }
.player-list::-webkit-scrollbar-track { background: rgba(0,0,0,0.05); border-radius: 3px; }
.player-list::-webkit-scrollbar-thumb { background: #20c997; border-radius: 3px; }
.player-list::-webkit-scrollbar-thumb:hover { background: #18b385; }

.chat-messages::-webkit-scrollbar { width: 6px; }
.chat-messages::-webkit-scrollbar-track { background: rgba(0,0,0,0.05); border-radius: 3px; }
.chat-messages::-webkit-scrollbar-thumb { background: #20c997; border-radius: 3px; }

/* 确认弹窗样式 */
.modern-confirm-modal {
  width: 90vw;
  max-width: 400px;
  background: #f7f9f8;
  border: 3px solid #1f2e28;
  border-radius: 16px;
  position: relative;
  overflow: hidden;
  box-shadow: 0 20px 40px rgba(0,0,0,0.42);
  font-family: 'Helvetica Neue', Helvetica, Arial, 'Noto Sans SC', sans-serif;
  color: #1f2e28;
}

.confirm-content-wrapper {
  padding: 40px 30px 30px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.confirm-icon-wrapper {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: #fdf0ed;
  border: 3px solid #e74c3c;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  color: #e74c3c;
  margin-bottom: 20px;
  box-shadow: 4px 4px 0 rgba(231, 76, 60, 0.2);
}

.confirm-title {
  font-size: 22px;
  font-weight: 900;
  margin: 0 0 10px 0;
  letter-spacing: 1px;
}

.confirm-desc {
  font-size: 14px;
  color: #555;
  margin: 0 0 30px 0;
  line-height: 1.6;
  font-weight: bold;
}

.confirm-actions {
  display: flex;
  gap: 15px;
  width: 100%;
}

.confirm-actions .modern-action-btn {
  flex: 1;
  justify-content: center;
  padding: 12px;
  font-size: 15px;
}

.danger-btn {
  background: #e74c3c !important;
  color: #fff !important;
  border-color: #1f2e28 !important;
}
.danger-btn:hover, .danger-btn:focus {
  background: #c0392b !important;
  box-shadow: 3px 3px 0 #1f2e28 !important;
}

/* 邀请弹窗相关 */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 2000;
}

.invite-modal-content {
  background: #ecf2ee;
  border: 3px solid #1f2e28;
  border-radius: 8px;
  width: 350px;
  max-width: 90vw;
  box-shadow: 0 10px 30px rgba(0,0,0,0.5);
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  border-bottom: 2px solid #1f2e28;
}
.modal-header h3 { margin: 0; color: #1f2e28; font-size: 16px; font-weight: 900; }
.close-icon-btn { background: transparent; border: none; color: #1f2e28; cursor: pointer; font-size: 16px; }
.close-icon-btn:hover { color: #e74c3c; }

.friend-list {
  padding: 15px;
  max-height: 300px;
  overflow-y: auto;
}
.empty-friends { text-align: center; color: #555; padding: 20px 0; font-size: 13px; font-weight: bold; }
.friend-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  background: #fff;
  border: 2px solid #1f2e28;
  border-radius: 6px;
  margin-bottom: 8px;
}
.friend-info { display: flex; align-items: center; gap: 8px; color: #1f2e28; font-size: 14px; font-weight: bold;}
.invite-action-btn { padding: 4px 12px; font-size: 12px; }

/* 邀请通知 Toast */
.incoming-invite-toast {
  position: fixed;
  top: 40px;
  left: 50%;
  transform: translateX(-50%);
  width: 360px;
  background: rgba(20, 20, 30, 0.95);
  border: 1px solid var(--gold-primary);
  border-radius: 12px;
  box-shadow: 0 15px 35px rgba(0,0,0,0.6), 0 0 15px rgba(212, 168, 83, 0.3);
  z-index: 9999;
  overflow: hidden;
}

.invite-toast-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.2) 0%, transparent 100%);
  pointer-events: none;
}

.invite-toast-content {
  position: relative;
  display: flex;
  align-items: center;
  padding: 15px;
  gap: 15px;
}

.invite-toast-icon {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #d4a853, #b8860b);
  display: flex;
  justify-content: center;
  align-items: center;
  color: #1a1a2e;
  font-size: 18px;
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.5);
}

.invite-toast-info {
  flex: 1;
}

.invite-toast-title {
  color: var(--gold-light);
  font-size: 14px;
  font-weight: bold;
  margin-bottom: 4px;
}

.invite-toast-desc {
  color: #fff;
  font-size: 12px;
  line-height: 1.4;
}

.highlight {
  color: var(--gold-primary);
  font-weight: bold;
}

.invite-toast-timer {
  font-size: 10px;
  color: var(--text-dim);
  margin-top: 4px;
}

.invite-toast-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.toast-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: none;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  transition: all 0.2s;
  color: #fff;
}

.toast-btn.accept {
  background: #67c23a;
  box-shadow: 0 0 10px rgba(103, 194, 58, 0.4);
}
.toast-btn.accept:hover { background: #85ce61; transform: scale(1.1); }

.toast-btn.reject {
  background: #f56c6c;
  box-shadow: 0 0 10px rgba(245, 108, 108, 0.4);
}
.toast-btn.reject:hover { background: #f78989; transform: scale(1.1); }

/* 动画 */
.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translate(-50%, -100%);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 900px) {
  .modern-char-modal {
    height: 90vh;
  }
  .modern-modal-layout {
    flex-direction: column;
    overflow-y: auto;
  }
  .modern-left-panel {
    order: 2;
    width: 100%;
    height: auto;
    padding: 20px;
  }
  .modern-right-panel {
    order: 1;
    width: 100%;
    height: 350px;
    flex-shrink: 0;
  }
  .modern-name-block {
    top: 0;
    left: 20px;
  }
  .modern-name-bg {
    font-size: 50px;
  }
  .modern-name-front {
    font-size: 40px;
    margin-top: 40px;
  }
  .deco-top-right {
    display: none;
  }

  .account-settings-screen {
    align-items: stretch;
    padding-bottom: env(safe-area-inset-bottom, 0px);
  }

  .main-content.lobby-content {
    height: 100vh;
    height: 100dvh;
    max-height: 100dvh;
    max-width: 100%;
    padding: calc(env(safe-area-inset-top, 0px) + 10px) 10px calc(env(safe-area-inset-bottom, 0px) + 10px);
  }

  .lobby-header {
    margin-bottom: 10px;
    padding: 10px 0;
    align-items: flex-start;
    gap: 15px;
    flex-direction: column;
  }

  .room-title-area {
    width: 100%;
    margin-left: 0;
    padding-left: 60px;
    min-width: 0;
    box-sizing: border-box;
  }

  .room-name {
    font-size: 20px;
    letter-spacing: 2px;
    line-height: 1.3;
  }

  .room-id {
    font-size: 12px;
    word-break: break-all;
  }

  .room-status {
    width: 100%;
    margin-left: 0;
    gap: 10px;
    flex-wrap: wrap;
    justify-content: flex-start;
    align-items: center;
  }

  .player-count {
    font-size: 13px;
  }

  .mobile-panel-toggle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border-color: #1f2e28;
    color: #1f2e28;
    padding: 8px 10px;
    font-size: 12px;
  }

  .mobile-panel-toggle .toggle-text {
    white-space: nowrap;
  }

  .back-btn {
    padding: 8px 10px;
    font-size: 12px;
    white-space: nowrap;
  }

  .lobby-body {
    position: relative;
    display: block;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .lobby-left {
    width: 100%;
    height: 100%;
    min-height: 0;
  }

  .lobby-left .panel-content {
    padding: 14px 12px 12px;
  }

  .lobby-right {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    width: min(92vw, 360px);
    padding: calc(env(safe-area-inset-top, 0px) + 12px) 10px calc(env(safe-area-inset-bottom, 0px) + 10px);
    background: #ecf2ee;
    border-left: 3px solid #1f2e28;
    box-shadow: -16px 0 36px rgba(0, 0, 0, 0.2);
    z-index: 620;
    transform: translateX(100%);
    transition: transform 0.28s ease;
    pointer-events: none;
    gap: 10px;
    overflow: hidden;
  }

  .lobby-right.mobile-drawer-open {
    transform: translateX(0);
    pointer-events: auto;
  }

  .mobile-sidebar-mask {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    backdrop-filter: blur(2px);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.2s ease;
    z-index: 610;
  }

  .mobile-sidebar-mask.show {
    opacity: 1;
    pointer-events: auto;
  }

  .mobile-drawer-header {
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex-shrink: 0;
  }

  .mobile-drawer-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .mobile-drawer-title {
    color: #1f2e28;
    font-size: 16px;
    letter-spacing: 1px;
    font-weight: 900;
  }

  .mobile-drawer-close {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    border: 2px solid #1f2e28;
    background: #fff;
    color: #1f2e28;
    cursor: pointer;
    font-weight: bold;
  }

  .mobile-drawer-tabs {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .mobile-drawer-tab {
    border: 2px solid #1f2e28;
    background: #fff;
    color: #1f2e28;
    height: 36px;
    border-radius: 6px;
    font-size: 13px;
    font-weight: bold;
    cursor: pointer;
  }

  .mobile-drawer-tab.active {
    border-color: #20c997;
    color: #fff;
    background: #20c997;
  }

  .players-card,
  .chat-card {
    border: 2px solid #1f2e28;
    border-radius: 8px;
    background: #f7f9f8;
  }

  .players-card {
    flex: 1;
    min-height: 0;
    margin-bottom: 10px;
  }

  .chat-card {
    flex: 1;
    min-height: 0;
  }

  .players-panel-content,
  .chat-content {
    padding: 12px 10px;
  }

  .players-title {
    margin-bottom: 0;
    font-size: 16px;
    letter-spacing: 1px;
  }

  .players-scroll {
    margin-bottom: 0;
  }

  .player-item {
    padding: 10px;
  }

  .chat-messages {
    min-height: 0;
  }

  .chat-input-area {
    gap: 8px;
  }

  .text-input {
    min-width: 0;
    padding: 10px 12px;
  }

  .send-btn {
    width: 44px;
    flex-shrink: 0;
  }

  .lobby-footer {
    margin-top: 14px;
    gap: 8px;
  }

  .primary-btn {
    font-size: 18px;
    letter-spacing: 3px;
  }

  .start-tip {
    font-size: 12px;
    text-align: center;
  }

  .host-disconnect-banner {
    margin: 0 0 10px;
    font-size: 12px;
  }
}

@media (max-width: 640px) {
  .mobile-panel-toggle {
    padding: 7px 9px;
    font-size: 11px;
  }

  .invite-modal-content {
    width: calc(100vw - 20px);
  }

  .char-select-card {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .char-status {
    width: 100%;
  }

  .status-badge {
    display: inline-flex;
    width: 100%;
    justify-content: center;
  }
}

/* ===== 黑夜模式 ===== */
.account-settings-screen.dark-mode {
  --gold-primary: #2dd4a8;
  --gold-light: #5aecc8;
  --gold-glow: rgba(45, 212, 168, 0.35);
  --text-primary: #e0e4e8;
  --text-secondary: rgba(224, 228, 232, 0.65);
  --text-dim: rgba(224, 228, 232, 0.4);
  --glass-border: rgba(255, 255, 255, 0.18);
}

.dark-mode .bg-overlay-light {
  background: rgba(12, 14, 20, 0.92);
}

.dark-mode .bg-image {
  filter: blur(6px) brightness(0.15) grayscale(0.6);
}

.dark-mode .modern-lobby {
  background: linear-gradient(160deg, #0f1115 0%, #181c24 100%);
  border-color: var(--glass-border);
  color: var(--text-primary);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
}

.dark-mode .lobby-header.modern-header-area {
  border-bottom-color: var(--glass-border);
}

.dark-mode .room-name {
  color: var(--text-primary);
}

.dark-mode .room-id {
  color: var(--text-dim);
}

.dark-mode .player-count {
  color: var(--text-primary);
}

.dark-mode .host-disconnect-banner {
  border-left-color: #e74c3c;
  color: #ff8080;
  background: rgba(120, 20, 20, 0.2);
}

.dark-mode .host-disconnect-banner i {
  color: #ff8080;
}

.dark-mode .reconnect-character-banner {
  border-left-color: #f39c12;
  color: #ffb347;
  background: rgba(100, 70, 20, 0.2);
}

.dark-mode .reconnect-character-banner i {
  color: #ffb347;
}

.dark-mode .reconnect-recommend-btn {
  border-color: #ffb347;
  color: #ffb347;
}

.dark-mode .reconnect-recommend-btn:hover {
  background: #ffb347;
  color: #0f1115;
}

.dark-mode .modern-action-btn {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--glass-border);
  color: var(--text-primary);
  box-shadow: none;
}

.dark-mode .modern-action-btn:hover,
.dark-mode .modern-action-btn:focus {
  background: var(--gold-primary);
  color: #0f1115;
  box-shadow: 0 0 12px var(--gold-glow);
}

.dark-mode .modern-action-btn:active {
  background: var(--gold-primary);
  color: #0f1115;
  box-shadow: none;
}

.dark-mode .settings-card {
  background: rgba(20, 24, 32, 0.95);
  border-color: var(--glass-border);
  box-shadow: none;
}

.dark-mode .section-title {
  color: var(--text-primary);
  border-bottom-color: var(--glass-border);
}

.dark-mode .empty-icon {
  color: var(--gold-primary);
}

.dark-mode .empty-title {
  color: var(--text-primary);
}

.dark-mode .empty-tip {
  color: var(--text-dim);
}

/* 角色选择 */
.dark-mode .scenario-desc {
  background: rgba(30, 35, 45, 0.8);
  border-color: var(--glass-border);
  border-left-color: var(--gold-primary);
}

.dark-mode .scenario-desc h4 {
  color: var(--text-primary);
}

.dark-mode .scenario-desc p {
  color: var(--text-dim);
}

.dark-mode .char-select-card {
  border-color: var(--glass-border);
  background: rgba(25, 30, 40, 0.85);
}

.dark-mode .char-select-card:hover:not(.taken) {
  box-shadow: 0 0 16px var(--gold-glow);
  border-color: var(--gold-primary);
}

.dark-mode .char-select-card.selected {
  border-color: var(--gold-primary);
  background: rgba(45, 212, 168, 0.08);
  box-shadow: 0 0 16px var(--gold-glow);
}

.dark-mode .char-select-card.recommended {
  border-color: #f39c12;
  background: rgba(243, 156, 18, 0.08);
}

.dark-mode .char-select-card.taken {
  background: rgba(40, 46, 58, 0.4);
  border-color: rgba(255, 255, 255, 0.08);
}

.dark-mode .char-name {
  color: var(--text-primary);
}

.dark-mode .char-class {
  color: var(--text-dim);
}

.dark-mode .char-detail-btn {
  border-color: var(--glass-border);
  background: rgba(30, 35, 45, 0.9);
  color: var(--text-primary);
}

.dark-mode .char-detail-btn:hover {
  background: var(--text-primary);
  color: #0f1115;
}

.dark-mode .status-badge.available {
  border-color: var(--glass-border);
  background: rgba(30, 35, 45, 0.9);
  color: var(--text-primary);
}

.dark-mode .status-badge.mine {
  background: var(--gold-primary);
  color: #0f1115;
  border-color: var(--gold-primary);
}

.dark-mode .status-badge.taken {
  background: rgba(60, 65, 75, 0.5);
  color: rgba(255, 255, 255, 0.3);
  border-color: rgba(255, 255, 255, 0.08);
}

.dark-mode .status-badge.recommended {
  border-color: #f39c12;
  color: #ffb347;
  background: rgba(243, 156, 18, 0.08);
}

/* 玩家列表 */
.dark-mode .player-item {
  background: rgba(25, 30, 40, 0.85);
  border-color: var(--glass-border);
}

.dark-mode .player-item.is-disconnected {
  border-color: #e74c3c;
  background: rgba(120, 20, 20, 0.15);
}

.dark-mode .player-avatar {
  color: var(--gold-primary);
}

.dark-mode .player-name {
  color: var(--text-primary);
}

.dark-mode .host-badge {
  background: var(--gold-primary);
  color: #0f1115;
}

.dark-mode .me-badge {
  color: var(--text-dim);
}

.dark-mode .disconnect-badge {
  color: #ff6b6b;
  border-color: #ff6b6b;
  background: transparent;
}

.dark-mode .selected-char-tag {
  color: var(--gold-primary);
  background: rgba(45, 212, 168, 0.08);
  border-color: rgba(45, 212, 168, 0.3);
}

.dark-mode .kick-btn {
  background: transparent;
  border-color: #ff6b6b;
  color: #ff6b6b;
}

.dark-mode .kick-btn:hover {
  background: #e74c3c;
  color: #fff;
}

/* 聊天 */
.dark-mode .chat-empty {
  color: var(--text-dim);
}

.dark-mode .msg-author {
  color: var(--text-primary);
}

.dark-mode .is-me .msg-author {
  color: var(--gold-primary);
}

.dark-mode .msg-time {
  color: var(--text-dim);
}

.dark-mode .msg-body {
  color: var(--text-primary);
  background: rgba(30, 35, 45, 0.8);
  border-color: var(--glass-border);
  box-shadow: none;
}

.dark-mode .text-input {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--glass-border);
  color: var(--text-primary);
}

.dark-mode .text-input:focus {
  border-color: var(--gold-primary);
}

.dark-mode .send-btn {
  background: var(--gold-primary);
  color: #0f1115;
  border-color: var(--glass-border);
  box-shadow: none;
}

.dark-mode .send-btn:hover {
  background: var(--gold-light);
  box-shadow: 0 0 12px var(--gold-glow);
}

/* 底部 */
.dark-mode .primary-btn {
  background: var(--gold-primary);
  border-color: var(--glass-border);
  color: #0f1115;
  box-shadow: 0 0 16px var(--gold-glow);
}

.dark-mode .primary-btn:hover:not(:disabled) {
  background: var(--gold-light);
  color: #0f1115;
  box-shadow: 0 0 24px var(--gold-glow);
}

.dark-mode .primary-btn:disabled {
  background: rgba(60, 65, 75, 0.6);
  border-color: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.3);
  box-shadow: none;
}

.dark-mode .start-tip {
  color: var(--text-dim);
}

/* 确认弹窗 */
.dark-mode .modern-confirm-modal {
  background: rgba(20, 24, 32, 0.98);
  border-color: var(--glass-border);
  color: var(--text-primary);
}

.dark-mode .confirm-desc {
  color: var(--text-dim);
}

.dark-mode .confirm-icon-wrapper {
  background: rgba(231, 76, 60, 0.1);
}

/* 邀请弹窗 */
.dark-mode .invite-modal-content {
  background: rgba(20, 24, 32, 0.98);
  border-color: var(--glass-border);
}

.dark-mode .modal-header {
  border-bottom-color: var(--glass-border);
}

.dark-mode .modal-header h3 {
  color: var(--text-primary);
}

.dark-mode .close-icon-btn {
  color: var(--text-primary);
}

.dark-mode .empty-friends {
  color: var(--text-dim);
}

.dark-mode .friend-item {
  background: rgba(30, 35, 45, 0.8);
  border-color: var(--glass-border);
}

.dark-mode .friend-info {
  color: var(--text-primary);
}

/* 人物详情弹窗 */
.dark-mode .modern-char-modal {
  --modern-accent: #2dd4a8;
  --modern-ink: rgba(255, 255, 255, 0.85);
  background: rgba(20, 24, 32, 0.98);
  border-color: rgba(255, 255, 255, 0.18);
  color: var(--text-primary);
}

.dark-mode .modern-close-btn {
  background: rgba(30, 35, 45, 0.9);
  border-color: rgba(255, 255, 255, 0.18);
  color: var(--text-primary);
  box-shadow: none;
}

.dark-mode .modern-close-btn:hover {
  background: #2dd4a8;
  color: #0f1115;
}

.dark-mode .deco-top-left .sq {
  background: #2dd4a8;
}

.dark-mode .deco-top-right {
  background: #2dd4a8;
}

.dark-mode .modern-vert-line {
  background: #2dd4a8;
}

.dark-mode .modern-section-title {
  color: var(--text-primary);
}

.dark-mode .modern-section-title::before {
  background: #2dd4a8;
}

.dark-mode .modern-stat-line {
  background: #2dd4a8;
}

.dark-mode .modern-attr-item {
  border-bottom-color: rgba(255, 255, 255, 0.08);
}

.dark-mode .attr-name {
  color: var(--text-dim);
}

.dark-mode .attr-val {
  color: var(--text-primary);
}

.dark-mode .modern-skill-header {
  border-bottom-color: var(--glass-border);
}

.dark-mode .modern-skill-name {
  color: var(--text-primary);
}

.dark-mode .modern-skill-cost {
  color: #2dd4a8;
}

.dark-mode .modern-skill-desc {
  color: var(--text-dim);
}

.dark-mode .modern-skill-effect {
  color: var(--text-primary);
}

.dark-mode .modern-desc-text {
  color: rgba(224, 228, 232, 0.7);
  border-left-color: #2dd4a8;
}

.dark-mode .modern-title-sub {
  border-bottom-color: var(--text-primary);
}

.dark-mode .brand-p1 {
  color: var(--text-primary);
}

.dark-mode .brand-p2 {
  -webkit-text-stroke-color: var(--text-primary);
}

.dark-mode .name-highlight {
  color: #2dd4a8;
}

.dark-mode .name-dark {
  color: var(--text-primary);
}

.dark-mode .modern-name-bg {
  -webkit-text-stroke-color: rgba(45, 212, 168, 0.1);
}

.dark-mode .modern-name-front {
  text-shadow: 2px 2px 0px rgba(20, 24, 32, 0.98), -2px -2px 0px rgba(20, 24, 32, 0.98), 2px -2px 0px rgba(20, 24, 32, 0.98), -2px 2px 0px rgba(20, 24, 32, 0.98);
}

.dark-mode .modern-player-name {
  color: var(--text-primary);
  background: rgba(20, 24, 32, 0.95);
  border-color: var(--glass-border);
}

.dark-mode .modern-scroll-content::-webkit-scrollbar-track {
  background: rgba(40, 46, 58, 0.5);
}

.dark-mode .modern-scroll-content::-webkit-scrollbar-thumb {
  background: #2dd4a8;
}

.dark-mode .player-list::-webkit-scrollbar-track {
  background: rgba(40, 46, 58, 0.5);
}

.dark-mode .player-list::-webkit-scrollbar-thumb {
  background: #2dd4a8;
}

.dark-mode .chat-messages::-webkit-scrollbar-track {
  background: rgba(40, 46, 58, 0.5);
}

.dark-mode .chat-messages::-webkit-scrollbar-thumb {
  background: #2dd4a8;
}

/* 移动端黑夜模式 */
@media (max-width: 900px) {
  .dark-mode .lobby-right {
    background: rgba(15, 17, 21, 0.98);
    border-left-color: var(--glass-border);
  }

  .dark-mode .mobile-drawer-title {
    color: var(--text-primary);
  }

  .dark-mode .mobile-drawer-close {
    border-color: var(--glass-border);
    background: rgba(30, 35, 45, 0.9);
    color: var(--text-primary);
  }

  .dark-mode .mobile-drawer-tab {
    border-color: var(--glass-border);
    background: rgba(30, 35, 45, 0.9);
    color: var(--text-primary);
  }

  .dark-mode .mobile-drawer-tab.active {
    border-color: var(--gold-primary);
    background: var(--gold-primary);
    color: #0f1115;
  }

  .dark-mode .players-card,
  .dark-mode .chat-card {
    border-color: var(--glass-border);
    background: rgba(20, 24, 32, 0.95);
  }

  .dark-mode .mobile-panel-toggle {
    border-color: var(--glass-border);
    color: var(--text-primary);
  }
}
</style>