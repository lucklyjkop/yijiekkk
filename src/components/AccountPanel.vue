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
            <i class="fas fa-user-astronaut"></i>
          </div>
          <h2 class="page-title">账户档案</h2>
          <p class="page-subtitle">ACCOUNT PROFILE</p>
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
            <div class="account-tab-bar">
              <button
                class="account-tab-btn"
                :class="{ active: activeTab === 'profile' }"
                @click="switchAccountTab('profile')"
              >
                <i class="fas fa-scroll"></i>
                <span>个人信息</span>
              </button>
              <button
                class="account-tab-btn"
                :class="{ active: activeTab === 'friends' }"
                @click="switchAccountTab('friends')"
              >
                <i class="fas fa-user-friends"></i>
                <span>异录好友</span>
                <span v-if="incomingRequestCount > 0" class="tab-count-badge">
                  {{ incomingRequestCount > 99 ? '99+' : incomingRequestCount }}
                </span>
              </button>
            </div>

            <div v-if="activeTab === 'profile'" class="account-profile-section">
              <!-- 账户顶部信息 (UID) -->
              <div class="account-top-bar">
                <div class="uid-badge">
                  UID: {{ currentUser?.id || '未分配' }}
                </div>
              </div>

              <div class="profile-main">
                <!-- 左侧头像上传 -->
                <div class="portrait-uploader">
                  <div class="portrait-preview" :style="{ backgroundImage: portraitUrl ? `url(${portraitUrl})` : 'none' }">
                    <i v-if="!portraitUrl" class="fas fa-user-plus placeholder-icon"></i>
                    
                    <div class="upload-overlay">
                      <i class="fas fa-camera"></i>
                      <span>更换头像</span>
                    </div>
                    
                    <input
                      type="file"
                      ref="fileInputRef"
                      class="hidden-file-input"
                      accept="image/png, image/jpeg, image/webp"
                      @change="handlePortraitUpload"
                    />
                    <div class="click-trigger" @click="triggerUpload"></div>
                  </div>
                  <span class="portrait-hint">点击上传头像</span>
                </div>

                <!-- 右侧基本信息 -->
                <div class="info-fields">
                  <div class="input-group">
                    <label class="input-label">
                      <i class="fas fa-signature"></i>
                      <span>冒险者名称</span>
                    </label>
                    <input
                      v-model="username"
                      type="text"
                      class="text-input"
                      placeholder="给自己起个好听的名字"
                      maxlength="20"
                    />
                  </div>
                  
                  <div class="input-group">
                    <label class="input-label">
                      <i class="fas fa-envelope"></i>
                      <span>绑定邮箱</span>
                    </label>
                    <input
                      type="text"
                      class="text-input disabled-input"
                      :value="currentUser?.email || ''"
                      disabled
                    />
                  </div>
                </div>
              </div>

              <!-- 默认人设设定 -->
              <div class="input-group persona-section">
                <label class="input-label">
                  <i class="fas fa-book-open"></i>
                  <span>默认人设 (Background)</span>
                  <span class="label-hint">开始新游戏时将自动填充此人设</span>
                </label>
                <textarea
                  v-model="persona"
                  class="prompt-textarea"
                  placeholder="描述你的专属冒险者背景、性格、特长... (不超过500字)"
                  maxlength="500"
                ></textarea>
                <div class="char-count" :class="{ 'is-full': persona.length >= 500 }">
                  {{ persona.length }} / 500
                </div>
              </div>

              <div class="profile-bottom-stats">
                <!-- 游玩时长 (左下角) -->
                <div class="playtime-badge">
                  <i class="fas fa-clock"></i>
                  游玩时长: {{ formattedPlayTime }}
                </div>
                
                <!-- 异录点 -->
                <div class="yilu-badge">
                  <i class="fas fa-coins"></i>
                  异录点: {{ currentUser?.yilu_points || 0 }}
                </div>
              </div>
            </div>

            <div v-else class="friends-panel">
              <div class="friends-toolbar">
                <div class="friends-chip">
                  <i class="fas fa-link"></i>
                  <span>好友 {{ friends.length }}</span>
                </div>
                <div class="friends-chip warning" v-if="incomingRequestCount > 0">
                  <i class="fas fa-bell"></i>
                  <span>待处理申请 {{ incomingRequestCount }}</span>
                </div>
                <button
                  class="friend-mini-btn ghost compact"
                  type="button"
                  @click="refreshFriendOverview"
                  :disabled="friendsLoading || friendSearchLoading || chatLoading"
                >
                  <i class="fas fa-sync-alt"></i>
                  <span>{{ friendsLoading ? '刷新中' : '刷新' }}</span>
                </button>
              </div>

              <div v-if="friendsError" class="friends-inline-error">
                <i class="fas fa-exclamation-triangle"></i>
                <span>{{ friendsError }}</span>
              </div>

              <!-- 聊天视图 -->
              <div v-if="friendView === 'chat' && selectedChatFriend" class="friend-chat-view">
                <div class="friend-chat-header">
                  <button class="friend-mini-btn ghost compact" type="button" @click="closeFriendChat">
                    <i class="fas fa-arrow-left"></i>
                    <span>返回通讯录</span>
                  </button>

                  <div class="friend-chat-target">
                    <div class="friend-avatar-wrapper">
                      <img v-if="getUserCosmetic(selectedChatFriend, 'avatar_frame')" :src="getUserCosmetic(selectedChatFriend, 'avatar_frame').image_url" class="avatar-frame" />
                      <div class="friend-avatar" :class="{'has-frame': getUserCosmetic(selectedChatFriend, 'avatar_frame')}">
                        <img v-if="getUserCosmetic(selectedChatFriend, 'avatar')" :src="getUserCosmetic(selectedChatFriend, 'avatar').image_url" class="custom-avatar" />
                        <span v-else>{{ getUserInitial(selectedChatFriend) }}</span>
                      </div>
                    </div>
                    <div class="friend-main">
                      <div class="friend-name">{{ getUserName(selectedChatFriend) }}</div>
                      <div class="friend-meta">
                        <span class="friend-uid-pill">UID: {{ selectedChatFriend.id }}</span>
                        <span>魔法传音</span>
                      </div>
                    </div>
                  </div>

                  <button
                    class="friend-mini-btn ghost compact"
                    type="button"
                    @click="reloadCurrentChat"
                    :disabled="chatLoading || chatSending"
                  >
                    <i class="fas fa-rotate-right"></i>
                    <span>重载</span>
                  </button>
                </div>

                <div class="friend-chat-limit-tip">
                  <i class="fas fa-hourglass-half"></i>
                  只保留10次聊天记录
                </div>

                <div class="friend-chat-messages">
                  <div v-if="chatLoading" class="friends-empty-state">
                    <i class="fas fa-spinner fa-spin"></i>
                    <span>正在读取传音记录...</span>
                  </div>

                  <template v-else>
                    <div v-if="chatError" class="friends-inline-error compact">
                      <i class="fas fa-exclamation-circle"></i>
                      <span>{{ chatError }}</span>
                    </div>

                    <div v-if="chatMessages.length === 0" class="friends-empty-state">
                      <i class="far fa-comment-dots"></i>
                      <span>还没有传音记录，发送第一句话吧</span>
                    </div>

                    <div
                      v-for="msg in chatMessages"
                      :key="msg.id"
                      class="chat-msg-row"
                      :class="{ self: msg.is_self }"
                    >
                      <div class="chat-msg-bubble" :class="{'has-custom-bg': getUserCosmetic(msg.is_self ? currentUser : selectedChatFriend, 'chat_bubble')}">
                        <img v-if="getUserCosmetic(msg.is_self ? currentUser : selectedChatFriend, 'chat_bubble')"
                             :src="getUserCosmetic(msg.is_self ? currentUser : selectedChatFriend, 'chat_bubble').image_url"
                             class="custom-bubble-bg" />
                        <div class="chat-msg-content-wrapper">
                          <div class="chat-msg-text">{{ msg.content }}</div>
                          <div class="chat-msg-time">{{ formatDateTime(msg.created_at) }}</div>
                        </div>
                      </div>
                    </div>
                  </template>
                </div>

                <form class="friend-chat-compose" @submit.prevent="sendFriendMessage">
                  <input
                    v-model="chatInput"
                    type="text"
                    class="text-input friend-chat-input"
                    placeholder="向好友发送一段魔法传音（最多500字）"
                    maxlength="500"
                    :disabled="chatSending"
                  />
                  <button
                    class="friend-mini-btn primary"
                    type="submit"
                    :disabled="chatSending || !chatInput.trim()"
                  >
                    <i class="fas fa-paper-plane"></i>
                    <span>{{ chatSending ? '发送中' : '发送' }}</span>
                  </button>
                </form>
              </div>

              <!-- 通讯录列表视图 -->
              <div v-else class="friend-list-view">
                <div v-if="friendView !== 'hub'" class="friends-subheader">
                  <button class="friend-mini-btn ghost compact" type="button" @click="goFriendHub">
                    <i class="fas fa-arrow-left"></i>
                    <span>返回</span>
                  </button>
                  <div class="friends-subtitle">
                    <i :class="friendViewMeta.icon"></i>
                    <span>{{ friendViewMeta.title }}</span>
                  </div>
                </div>

                <div v-if="friendView === 'hub'" class="friends-hub-grid">
                  <button class="friends-hub-tile" type="button" @click="openFriendView('search')">
                    <div class="hub-tile-icon">
                      <i class="fas fa-search"></i>
                    </div>
                    <div class="hub-tile-main">
                      <div class="hub-tile-title">搜索联系人</div>
                      <div class="hub-tile-desc">按 UID / 名称发起好友申请</div>
                    </div>
                  </button>

                  <button class="friends-hub-tile" type="button" @click="openFriendView('incoming')">
                    <div class="hub-tile-icon">
                      <i class="fas fa-inbox"></i>
                    </div>
                    <div class="hub-tile-main">
                      <div class="hub-tile-title">新申请（收到）</div>
                      <div class="hub-tile-desc">查看并审批收到的申请</div>
                    </div>
                    <span class="hub-tile-count alert">
                      {{ incomingRequestCount > 99 ? '99+' : incomingRequestCount }}
                    </span>
                  </button>

                  <button class="friends-hub-tile" type="button" @click="openFriendView('outgoing')">
                    <div class="hub-tile-icon">
                      <i class="fas fa-dove"></i>
                    </div>
                    <div class="hub-tile-main">
                      <div class="hub-tile-title">我发出的申请</div>
                      <div class="hub-tile-desc">查看当前等待回应的申请</div>
                    </div>
                    <span class="hub-tile-count">
                      {{ friendRequests.outgoing.length > 99 ? '99+' : friendRequests.outgoing.length }}
                    </span>
                  </button>

                  <button class="friends-hub-tile" type="button" @click="openFriendView('friends')">
                    <div class="hub-tile-icon">
                      <i class="fas fa-user-friends"></i>
                    </div>
                    <div class="hub-tile-main">
                      <div class="hub-tile-title">我的好友</div>
                      <div class="hub-tile-desc">进入好友列表并开启传音聊天</div>
                    </div>
                    <span class="hub-tile-count">
                      {{ friends.length > 99 ? '99+' : friends.length }}
                    </span>
                  </button>
                </div>

                <template v-else-if="friendView === 'search'">
                  <div class="input-group friend-search-group">
                  <label class="input-label">
                    <i class="fas fa-search"></i>
                    <span>搜索联系人（UID / 名称）</span>
                    <span class="label-hint">不会显示对方邮箱</span>
                  </label>

                  <div class="friend-search-row">
                    <input
                      v-model="friendSearchKeyword"
                      type="text"
                      class="text-input"
                      placeholder="输入 UID 或冒险者名称..."
                      maxlength="50"
                      @keyup.enter="handleFriendSearch"
                    />
                    <button
                      class="friend-mini-btn primary compact"
                      type="button"
                      @click="handleFriendSearch"
                      :disabled="friendSearchLoading"
                    >
                      <i class="fas fa-search"></i>
                      <span>{{ friendSearchLoading ? '搜索中' : '搜索' }}</span>
                    </button>
                    <button
                      class="friend-mini-btn ghost compact"
                      type="button"
                      @click="clearFriendSearch"
                      :disabled="friendSearchLoading && !friendSearchKeyword"
                    >
                      <i class="fas fa-eraser"></i>
                      <span>清空</span>
                    </button>
                  </div>
                </div>

                  <div v-if="friendSearchDone" class="friends-block">
                    <div class="friends-block-header">
                      <div class="friends-block-title">
                        <i class="fas fa-crosshairs"></i>
                        搜索结果
                      </div>
                      <div class="friends-block-count">{{ friendSearchResults.length }}</div>
                    </div>

                    <div v-if="friendSearchLoading" class="friends-empty-state">
                      <i class="fas fa-spinner fa-spin"></i>
                      <span>正在搜索联系人...</span>
                    </div>

                    <template v-else>
                      <div v-if="friendSearchResults.length === 0" class="friends-empty-state">
                        <i class="fas fa-user-slash"></i>
                        <span>未找到符合条件的冒险者</span>
                      </div>

                      <div v-for="item in friendSearchResults" :key="`search-${item.id}`" class="friend-row">
                        <div class="friend-avatar-wrapper">
                          <img v-if="getUserCosmetic(item, 'avatar_frame')" :src="getUserCosmetic(item, 'avatar_frame').image_url" class="avatar-frame" />
                          <div class="friend-avatar" :class="{'has-frame': getUserCosmetic(item, 'avatar_frame')}">
                            <img v-if="getUserCosmetic(item, 'avatar')" :src="getUserCosmetic(item, 'avatar').image_url" class="custom-avatar" />
                            <span v-else>{{ getUserInitial(item) }}</span>
                          </div>
                        </div>
                        <div class="friend-main">
                          <div class="friend-name">{{ getUserName(item) }}</div>
                          <div class="friend-meta">
                            <span class="friend-uid-pill">UID: {{ item.id }}</span>
                            <span>游玩: {{ formatPlayTimeShort(item.play_time) }}</span>
                          </div>
                        </div>
                        <div class="friend-row-actions">
                          <button
                            v-if="item.relation_status === 'friend'"
                            class="friend-mini-btn ghost"
                            type="button"
                            @click="openFriendChat(item)"
                          >
                            <i class="far fa-comment-dots"></i>
                            <span>聊天</span>
                          </button>

                          <button
                            v-else-if="item.relation_status === 'outgoing_pending'"
                            class="friend-mini-btn disabled"
                            type="button"
                            disabled
                          >
                            <i class="fas fa-paper-plane"></i>
                            <span>已申请</span>
                          </button>

                          <button
                            v-else-if="item.relation_status === 'incoming_pending'"
                            class="friend-mini-btn disabled"
                            type="button"
                            disabled
                          >
                            <i class="fas fa-hourglass-half"></i>
                            <span>待你处理</span>
                          </button>

                          <button
                            v-else
                            class="friend-mini-btn primary"
                            type="button"
                            @click="sendFriendRequest(item)"
                          >
                            <i class="fas fa-user-plus"></i>
                            <span>{{ item.relation_status === 'rejected' ? '重新申请' : '申请好友' }}</span>
                          </button>
                        </div>
                      </div>
                    </template>
                  </div>
                </template>

                <div v-else-if="friendView === 'incoming'" class="friends-block">
                  <div class="friends-block-header">
                    <div class="friends-block-title">
                      <i class="fas fa-inbox"></i>
                      新申请（收到）
                    </div>
                    <div class="friends-block-count alert">{{ friendRequests.incoming.length }}</div>
                  </div>

                  <div v-if="friendRequests.incoming.length === 0" class="friends-empty-state compact">
                    <i class="far fa-envelope-open"></i>
                    <span>暂无待处理好友申请</span>
                  </div>

                  <div v-for="item in friendRequests.incoming" :key="`incoming-${item.request_id}`" class="friend-row">
                    <div class="friend-avatar-wrapper">
                      <img v-if="getUserCosmetic(item.user, 'avatar_frame')" :src="getUserCosmetic(item.user, 'avatar_frame').image_url" class="avatar-frame" />
                      <div class="friend-avatar" :class="{'has-frame': getUserCosmetic(item.user, 'avatar_frame')}">
                        <img v-if="getUserCosmetic(item.user, 'avatar')" :src="getUserCosmetic(item.user, 'avatar').image_url" class="custom-avatar" />
                        <span v-else>{{ getUserInitial(item.user) }}</span>
                      </div>
                    </div>
                    <div class="friend-main">
                      <div class="friend-name">{{ getUserName(item.user) }}</div>
                      <div class="friend-meta">
                        <span class="friend-uid-pill">UID: {{ item.user.id }}</span>
                        <span>{{ formatDateTime(item.created_at) }}</span>
                      </div>
                    </div>
                    <div class="friend-row-actions">
                      <button class="friend-mini-btn primary" type="button" @click="respondFriendRequest(item.request_id, 'accept')">
                        <i class="fas fa-check"></i>
                        <span>同意</span>
                      </button>
                      <button class="friend-mini-btn danger" type="button" @click="respondFriendRequest(item.request_id, 'reject')">
                        <i class="fas fa-times"></i>
                        <span>拒绝</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div v-else-if="friendView === 'outgoing'" class="friends-block">
                  <div class="friends-block-header">
                    <div class="friends-block-title">
                      <i class="fas fa-dove"></i>
                      我发出的申请
                    </div>
                    <div class="friends-block-count">{{ friendRequests.outgoing.length }}</div>
                  </div>

                  <div v-if="friendRequests.outgoing.length === 0" class="friends-empty-state compact">
                    <i class="fas fa-feather-alt"></i>
                    <span>暂无已发送申请</span>
                  </div>

                  <div v-for="item in friendRequests.outgoing" :key="`outgoing-${item.request_id}`" class="friend-row">
                    <div class="friend-avatar-wrapper dim">
                      <img v-if="getUserCosmetic(item.user, 'avatar_frame')" :src="getUserCosmetic(item.user, 'avatar_frame').image_url" class="avatar-frame" />
                      <div class="friend-avatar" :class="{'has-frame': getUserCosmetic(item.user, 'avatar_frame')}">
                        <img v-if="getUserCosmetic(item.user, 'avatar')" :src="getUserCosmetic(item.user, 'avatar').image_url" class="custom-avatar" />
                        <span v-else>{{ getUserInitial(item.user) }}</span>
                      </div>
                    </div>
                    <div class="friend-main">
                      <div class="friend-name">{{ getUserName(item.user) }}</div>
                      <div class="friend-meta">
                        <span class="friend-uid-pill">UID: {{ item.user.id }}</span>
                        <span>{{ formatDateTime(item.created_at) }}</span>
                      </div>
                    </div>
                    <div class="friend-row-actions">
                      <button class="friend-mini-btn disabled" type="button" disabled>
                        <i class="fas fa-hourglass-half"></i>
                        <span>等待回应</span>
                      </button>
                      <button class="friend-mini-btn danger" type="button" @click="cancelOutgoingRequest(item)">
                        <i class="fas fa-ban"></i>
                        <span>取消申请</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div v-else-if="friendView === 'friends'" class="friends-block">
                  <div class="friends-block-header">
                    <div class="friends-block-title">
                      <i class="fas fa-book-reader"></i>
                      我的好友
                    </div>
                    <div class="friends-block-count">{{ friends.length }}</div>
                  </div>

                  <div v-if="friendsLoading" class="friends-empty-state">
                    <i class="fas fa-spinner fa-spin"></i>
                    <span>正在读取通讯录...</span>
                  </div>

                  <template v-else>
                    <div v-if="friends.length === 0" class="friends-empty-state">
                      <i class="fas fa-users-slash"></i>
                      <span>暂时还没有好友，试试上方搜索吧</span>
                    </div>

                    <div v-for="item in friends" :key="`friend-${item.user.id}`" class="friend-row">
                      <div class="friend-avatar-wrapper">
                        <img v-if="getUserCosmetic(item.user, 'avatar_frame')" :src="getUserCosmetic(item.user, 'avatar_frame').image_url" class="avatar-frame" />
                        <div class="friend-avatar" :class="{'has-frame': getUserCosmetic(item.user, 'avatar_frame')}">
                          <img v-if="getUserCosmetic(item.user, 'avatar')" :src="getUserCosmetic(item.user, 'avatar').image_url" class="custom-avatar" />
                          <span v-else>{{ getUserInitial(item.user) }}</span>
                        </div>
                      </div>
                      <div class="friend-main">
                        <div class="friend-name">{{ getUserName(item.user) }}</div>
                        <div class="friend-meta">
                          <span class="friend-uid-pill">UID: {{ item.user.id }}</span>
                          <span>游玩: {{ formatPlayTimeShort(item.user.play_time) }}</span>
                        </div>
                      </div>
                      <div class="friend-row-actions">
                        <button class="friend-mini-btn ghost" type="button" @click="openFriendChat(item.user)">
                          <i class="far fa-comment-dots"></i>
                          <span>聊天</span>
                        </button>
                        <button class="friend-mini-btn danger" type="button" @click="removeFriend(item.user)">
                          <i class="fas fa-user-minus"></i>
                          <span>删除</span>
                        </button>
                      </div>
                    </div>
                  </template>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 底部操作栏 -->
        <div class="action-bar">
          <div class="left-actions" style="display: flex; gap: 10px;">
            <button class="action-btn logout-btn" @click="handleLogout" @mouseenter="soundManager.playHover()">
              <i class="fas fa-sign-out-alt"></i>
              <span>退出登录</span>
            </button>
          </div>
          
          <div class="right-actions" style="display: flex; gap: 10px;">
            <button class="action-btn shop-btn" @click="openShop" @mouseenter="soundManager.playHover()">
              <i class="fas fa-store"></i>
              <span>装扮商店</span>
            </button>
            <button class="action-btn back-btn" @click="handleClose" @mouseenter="soundManager.playHover()">
              <i class="fas fa-times"></i>
              <span>取消</span>
            </button>
            <button
              v-if="activeTab === 'profile'"
              class="action-btn next-btn"
              @click="handleSave"
              @mouseenter="soundManager.playHover()"
            >
              <span>保存档案</span>
              <i class="fas fa-check"></i>
            </button>
            <button
              v-else
              class="action-btn next-btn"
              @click="switchAccountTab('profile')"
              @mouseenter="soundManager.playHover()"
            >
              <span>返回档案</span>
              <i class="fas fa-scroll"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import { useDialog } from '../composables/useDialog'
import { db } from '../utils/db'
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

const emit = defineEmits(['close', 'logout', 'update-user', 'open-shop'])
const store = useAppStore()
const dialog = useDialog()
const API_BASE_URL = 'https://api.yijzsl.online/api'
const FRIEND_MESSAGE_LIMIT = 10

// 表单状态（个人卷宗）
const username = ref('')
const persona = ref('')
const portraitUrl = ref('')
const fileInputRef = ref(null)

// 通讯录状态
const activeTab = ref('profile') // 'profile' | 'friends'
const friendsLoaded = ref(false)
const friendsLoading = ref(false)
const friendsError = ref('')
const friends = ref([])
const friendRequests = ref({
  incoming: [],
  outgoing: []
})

const friendSearchKeyword = ref('')
const friendSearchResults = ref([])
const friendSearchLoading = ref(false)
const friendSearchDone = ref(false)

const selectedChatFriend = ref(null)
const chatMessages = ref([])
const chatInput = ref('')
const chatLoading = ref(false)
const chatSending = ref(false)
const chatError = ref('')
const friendView = ref('hub') // hub | search | incoming | outgoing | friends | chat

const incomingRequestCount = computed(() => friendRequests.value.incoming.length)

const FRIEND_VIEW_MAP = {
  hub: { title: '通讯录总览', icon: 'fas fa-compass' },
  search: { title: '搜索联系人', icon: 'fas fa-search' },
  incoming: { title: '新申请（收到）', icon: 'fas fa-inbox' },
  outgoing: { title: '我发出的申请', icon: 'fas fa-dove' },
  friends: { title: '我的好友', icon: 'fas fa-user-friends' },
  chat: { title: '好友传音', icon: 'far fa-comment-dots' }
}

const friendViewMeta = computed(() => FRIEND_VIEW_MAP[friendView.value] || FRIEND_VIEW_MAP.hub)

function getAuthToken() {
  return localStorage.getItem('yishijie_token') || store.token || ''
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
    if (response.status === 403 && (data?.isBanned || message.includes('BANNED') || message.includes('封禁'))) {
      window.dispatchEvent(new CustomEvent('force-logout', {
        detail: { message: data?.detail || message || '您的账号已被管理员封禁。' }
      }))
    }
    throw new Error(message)
  }

  return data
}

function normalizeFriendListData(payload) {
  return Array.isArray(payload) ? payload : []
}

function normalizeFriendRequestData(payload) {
  return {
    incoming: Array.isArray(payload?.incoming) ? payload.incoming : [],
    outgoing: Array.isArray(payload?.outgoing) ? payload.outgoing : []
  }
}

function getUserName(user) {
  if (!user) return '未知冒险者'
  return String(user.username || `User_${user.id || '未知'}`)
}

function getUserInitial(user) {
  const name = getUserName(user)
  const first = name.trim().charAt(0)
  return first ? first.toUpperCase() : '？'
}

function getUserCosmetic(user, type) {
  if (!user || !user.equipped_cosmetics || !Array.isArray(user.equipped_cosmetics)) return null
  return user.equipped_cosmetics.find(c => c.type === type)
}

function formatDateTime(value) {
  if (!value) return '未知时间'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('zh-CN', {
    hour12: false,
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function formatPlayTimeShort(totalSeconds) {
  const sec = Number(totalSeconds) || 0
  if (sec <= 0) return '0小时'
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  if (h > 0) return m > 0 ? `${h}小时${m}分` : `${h}小时`
  return `${m}分钟`
}

async function loadFriendOverview({ silent = false } = {}) {
  if (!props.currentUser?.id) return

  if (!silent) {
    friendsLoading.value = true
    friendsError.value = ''
  }

  try {
    const [listRes, requestRes] = await Promise.all([
      apiRequest('/friends/list'),
      apiRequest('/friends/requests')
    ])

    friends.value = normalizeFriendListData(listRes?.data)
    friendRequests.value = normalizeFriendRequestData(requestRes?.data)
    friendsLoaded.value = true
    friendsError.value = ''
  } catch (e) {
    console.error('加载通讯录失败:', e)
    friendsError.value = e?.message || '通讯录加载失败'
  } finally {
    friendsLoading.value = false
  }
}

async function refreshFriendOverview() {
  soundManager.playClick()
  await loadFriendOverview()
  if (friendSearchDone.value && friendSearchKeyword.value.trim()) {
    await runFriendSearch({ silent: true })
  }
}

async function openFriendView(view) {
  soundManager.playClick()

  if (!friendsLoaded.value) {
    await loadFriendOverview({ silent: true })
  }

  if (friendView.value === 'chat' && view !== 'chat') {
    selectedChatFriend.value = null
    chatMessages.value = []
    chatInput.value = ''
    chatError.value = ''
  }

  friendView.value = view
}

function goFriendHub(playSound = true) {
  if (playSound) soundManager.playClick()

  if (friendView.value === 'chat') {
    selectedChatFriend.value = null
    chatMessages.value = []
    chatInput.value = ''
    chatError.value = ''
  }

  friendView.value = 'hub'
}

async function switchAccountTab(tab) {
  if (activeTab.value === tab) return
  soundManager.playClick()
  activeTab.value = tab

  if (tab === 'friends') {
    friendView.value = 'hub'
    if (!friendsLoaded.value) {
      await loadFriendOverview()
    }
  } else if (tab === 'profile' && friendView.value === 'chat') {
    closeFriendChat(false)
  }
}

function normalizeAccountTabForAgent(value = '') {
  const text = String(value || '').trim().toLowerCase()
  if (['friends', 'friend', '好友', '通讯录', '异录好友'].includes(text)) return 'friends'
  return 'profile'
}

function normalizeFriendViewForAgent(value = '') {
  const text = String(value || '').trim().toLowerCase()
  const viewMap = {
    hub: 'hub',
    home: 'hub',
    menu: 'hub',
    search: 'search',
    incoming: 'incoming',
    received: 'incoming',
    requests: 'incoming',
    outgoing: 'outgoing',
    sent: 'outgoing',
    friends: 'friends',
    list: 'friends',
    chat: 'chat'
  }
  return viewMap[text] || 'hub'
}

function findFriendByAgentInput(payload = {}) {
  const rawId = Number(payload?.userId ?? payload?.id)
  const rawName = String(payload?.username || payload?.name || payload?.target || '').trim().toLowerCase()
  return friends.value.find((item) => (
    (Number.isFinite(rawId) && Number(item?.id) === rawId) ||
    (rawName && String(getUserName(item)).trim().toLowerCase() === rawName) ||
    (rawName && String(getUserName(item)).trim().toLowerCase().includes(rawName))
  )) || null
}

function getAgentState() {
  let activePanelId = 'start.account.profile'
  let activePanelLabel = '账户档案'
  const groups = [
    {
      label: '账户页签',
      items: [
        { name: '个人信息', description: '查看昵称、头像、默认人设与游玩时长' },
        { name: '异录好友', description: '进入好友中心、搜索申请与聊天' }
      ]
    }
  ]

  if (activeTab.value === 'friends') {
    const friendViewId = normalizeFriendViewForAgent(friendView.value)
    const labelMap = {
      hub: '好友中心',
      search: '好友搜索',
      incoming: '收到的好友申请',
      outgoing: '发出的好友申请',
      friends: '好友列表',
      chat: '好友聊天'
    }
    activePanelId = `start.account.friends.${friendViewId}`
    activePanelLabel = labelMap[friendViewId] || '好友中心'

    if (friendViewId === 'hub') {
      groups.push({
        label: '好友功能',
        items: [
          { name: '搜索联系人', description: '按 UID / 名称搜索好友' },
          { name: '新申请（收到）', description: `当前 ${incomingRequestCount.value} 条待处理` },
          { name: '我发出的申请', description: `当前 ${friendRequests.value.outgoing.length} 条待回应` },
          { name: '我的好友', description: `当前 ${friends.value.length} 位好友` }
        ]
      })
    } else if (friendViewId === 'search') {
      groups.push({
        label: '搜索结果',
        items: friendSearchResults.value.slice(0, 12).map((item) => ({
          id: item.id,
          name: getUserName(item),
          description: `UID: ${item.id}`
        }))
      })
    } else if (friendViewId === 'incoming') {
      groups.push({
        label: '收到的申请',
        items: friendRequests.value.incoming.slice(0, 12).map((item) => ({
          id: item?.user?.id,
          name: getUserName(item?.user),
          description: formatDateTime(item?.created_at)
        }))
      })
    } else if (friendViewId === 'outgoing') {
      groups.push({
        label: '发出的申请',
        items: friendRequests.value.outgoing.slice(0, 12).map((item) => ({
          id: item?.user?.id,
          name: getUserName(item?.user),
          description: formatDateTime(item?.created_at)
        }))
      })
    } else if (friendViewId === 'friends') {
      groups.push({
        label: '好友列表',
        items: friends.value.slice(0, 12).map((item) => ({
          id: item.id,
          name: getUserName(item),
          description: `UID: ${item.id}`
        }))
      })
    } else if (friendViewId === 'chat' && selectedChatFriend.value) {
      groups.push({
        label: '当前聊天对象',
        items: [{
          id: selectedChatFriend.value.id,
          name: getUserName(selectedChatFriend.value),
          description: `最近 ${chatMessages.value.length} 条传音`
        }]
      })
    }
  }

  return {
    activePanelId,
    activePanelLabel,
    activeTab: activeTab.value,
    friendView: friendView.value,
    selectedFriendName: selectedChatFriend.value ? getUserName(selectedChatFriend.value) : '',
    groups
  }
}

async function switchAccountTabForAgent(tab = 'profile') {
  const targetTab = normalizeAccountTabForAgent(tab)
  await switchAccountTab(targetTab)
  return `已切换到账户档案的${targetTab === 'friends' ? '异录好友' : '个人信息'}页。`
}

async function openFriendViewForAgent(view = 'hub') {
  if (activeTab.value !== 'friends') {
    await switchAccountTab('friends')
  }
  const targetView = normalizeFriendViewForAgent(view)
  if (targetView === 'hub') {
    goFriendHub(false)
    return '已打开好友中心。'
  }
  await openFriendView(targetView)
  return `已打开${FRIEND_VIEW_MAP[targetView]?.title || '好友页面'}。`
}

async function openFriendChatForAgent(payload = {}) {
  if (activeTab.value !== 'friends') {
    await switchAccountTab('friends')
  }
  if (!friendsLoaded.value) {
    await loadFriendOverview({ silent: true })
  }
  const target = findFriendByAgentInput(payload)
  if (!target) {
    throw new Error('未找到对应的好友，无法打开聊天。')
  }
  await openFriendChat(target)
  return `已打开与「${getUserName(target)}」的好友聊天。`
}

async function runFriendSearch({ silent = false } = {}) {
  const keyword = friendSearchKeyword.value.trim()
  friendSearchDone.value = true
  friendSearchResults.value = []

  if (!keyword) return

  friendSearchLoading.value = true
  try {
    const result = await apiRequest(`/friends/search?keyword=${encodeURIComponent(keyword)}`)
    friendSearchResults.value = Array.isArray(result?.data) ? result.data : []
  } catch (e) {
    console.error('搜索好友失败:', e)
    if (!silent) {
      soundManager.playError()
      await dialog.alert(`搜索失败：${e.message || '请稍后重试。'}`)
    }
  } finally {
    friendSearchLoading.value = false
  }
}

async function handleFriendSearch() {
  soundManager.playClick()
  await runFriendSearch()
}

function clearFriendSearch() {
  soundManager.playClick()
  friendSearchKeyword.value = ''
  friendSearchResults.value = []
  friendSearchDone.value = false
}

async function refreshSearchResultsIfNeeded() {
  if (friendSearchDone.value && friendSearchKeyword.value.trim()) {
    await runFriendSearch({ silent: true })
  }
}

async function sendFriendRequest(user) {
  if (!user?.id) return
  soundManager.playClick()
  try {
    const result = await apiRequest('/friends/request', {
      method: 'POST',
      body: JSON.stringify({ targetUserId: user.id })
    })

    soundManager.playSuccess()
    await loadFriendOverview({ silent: true })
    await refreshSearchResultsIfNeeded()

    if (result?.message) {
      await dialog.alert(result.message)
    }
  } catch (e) {
    console.error('发送好友申请失败:', e)
    soundManager.playError()
    await dialog.alert(`发送申请失败：${e.message || '请稍后重试。'}`)
  }
}

async function respondFriendRequest(requestId, action) {
  soundManager.playClick()
  try {
    const result = await apiRequest(`/friends/requests/${requestId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ action })
    })

    soundManager.playSuccess()
    await loadFriendOverview({ silent: true })
    await refreshSearchResultsIfNeeded()

    if (result?.message) {
      await dialog.alert(result.message)
    }
  } catch (e) {
    console.error('处理好友申请失败:', e)
    soundManager.playError()
    await dialog.alert(`处理失败：${e.message || '请稍后重试。'}`)
  }
}

async function cancelOutgoingRequest(item) {
  const requestId = Number(item?.request_id)
  if (!Number.isFinite(requestId)) return

  soundManager.playClick()
  const targetName = getUserName(item?.user)
  const confirmed = await dialog.confirm(`确定要取消发给「${targetName}」的好友申请吗？`)
  if (!confirmed) return

  try {
    const result = await apiRequest(`/friends/requests/${requestId}`, {
      method: 'DELETE'
    })

    soundManager.playSuccess()
    await loadFriendOverview({ silent: true })
    await refreshSearchResultsIfNeeded()

    if (result?.message) {
      await dialog.alert(result.message)
    }
  } catch (e) {
    console.error('取消好友申请失败:', e)
    soundManager.playError()
    await dialog.alert(`取消失败：${e.message || '请稍后重试。'}`)
  }
}

async function removeFriend(user) {
  if (!user?.id) return
  soundManager.playClick()

  const confirmed = await dialog.confirm(`确定要将「${getUserName(user)}」移出通讯录吗？\n这会同时清空你们的魔法传音记录。`)
  if (!confirmed) return

  try {
    await apiRequest(`/friends/${user.id}`, {
      method: 'DELETE'
    })

    soundManager.playSuccess()

    if (selectedChatFriend.value?.id === user.id) {
      closeFriendChat(false)
    }

    await loadFriendOverview({ silent: true })
    await refreshSearchResultsIfNeeded()
  } catch (e) {
    console.error('删除好友失败:', e)
    soundManager.playError()
    await dialog.alert(`删除好友失败：${e.message || '请稍后重试。'}`)
  }
}

async function loadChatMessages(friendUserId) {
  if (!friendUserId) return
  chatLoading.value = true
  chatError.value = ''

  try {
    const result = await apiRequest(`/friends/messages/${friendUserId}`)
    const payload = result?.data || {}
    if (payload.friend) {
      selectedChatFriend.value = payload.friend
    }
    chatMessages.value = Array.isArray(payload.messages) ? payload.messages.slice(-FRIEND_MESSAGE_LIMIT) : []
  } catch (e) {
    console.error('读取聊天记录失败:', e)
    chatError.value = e?.message || '聊天记录加载失败'
  } finally {
    chatLoading.value = false
  }
}

async function openFriendChat(user) {
  if (!user?.id) return
  soundManager.playClick()

  activeTab.value = 'friends'
  friendView.value = 'chat'
  selectedChatFriend.value = {
    id: user.id,
    username: getUserName(user),
    play_time: Number(user.play_time) || 0
  }
  chatInput.value = ''
  chatMessages.value = []
  chatError.value = ''

  await loadChatMessages(user.id)
}

function closeFriendChat(playSound = true) {
  if (playSound) soundManager.playClick()
  selectedChatFriend.value = null
  chatMessages.value = []
  chatInput.value = ''
  chatLoading.value = false
  chatSending.value = false
  chatError.value = ''
  friendView.value = 'hub'
}

async function reloadCurrentChat() {
  if (!selectedChatFriend.value?.id) return
  soundManager.playClick()
  await loadChatMessages(selectedChatFriend.value.id)
}

async function sendFriendMessage() {
  const friendId = selectedChatFriend.value?.id
  const content = chatInput.value.trim()
  if (!friendId || !content) return

  soundManager.playClick()
  chatSending.value = true
  chatError.value = ''

  try {
    const result = await apiRequest(`/friends/messages/${friendId}`, {
      method: 'POST',
      body: JSON.stringify({ content })
    })

    const newMessage = result?.data
    if (newMessage) {
      chatMessages.value = [...chatMessages.value, newMessage].slice(-FRIEND_MESSAGE_LIMIT)
    }

    chatInput.value = ''
    soundManager.playConfirm()
    await loadFriendOverview({ silent: true })
    await refreshSearchResultsIfNeeded()
  } catch (e) {
    console.error('发送消息失败:', e)
    chatError.value = e?.message || '发送失败'
    soundManager.playError()
    await dialog.alert(`发送失败：${e.message || '请稍后重试。'}`)
  } finally {
    chatSending.value = false
  }
}

// 监听弹窗打开，初始化数据
watch(() => props.visible, async (newVal) => {
  if (newVal) {
    activeTab.value = 'profile'
    friendView.value = 'hub'
    selectedChatFriend.value = null
    chatMessages.value = []
    chatInput.value = ''
    chatError.value = ''
    friendsError.value = ''

    username.value = props.currentUser?.username || ''

    // 尝试从 IndexedDB 加载当前用户的档案设置
    if (props.currentUser?.id) {
      try {
        const userProfile = await db.getGlobal(`user_profile_${props.currentUser.id}`)
        if (userProfile) {
          if (userProfile.username) username.value = userProfile.username
          persona.value = userProfile.persona || ''
          portraitUrl.value = userProfile.portraitUrl || ''
        } else {
          // 如果没有本地档案，清空
          persona.value = ''
          portraitUrl.value = ''
        }
      } catch (e) {
        console.error('加载用户档案失败:', e)
      }

      // 预加载通讯录数据（不打断打开动画）
      loadFriendOverview({ silent: true }).catch((e) => {
        console.error('预加载通讯录失败:', e)
      })
    }
  }
})

function handleClose() {
  soundManager.playClick()
  emit('close')
}

function openShop() {
  soundManager.playClick()
  emit('open-shop')
}

defineExpose({
  getAgentState,
  switchAccountTabForAgent,
  openFriendViewForAgent,
  openFriendChatForAgent
})

async function handleLogout() {
  soundManager.playClick()
  const confirmed = await dialog.confirm('确定要退出当前账号吗？')
  if (!confirmed) return

  // 退出登录时，将本地游玩时长重置为0，避免下一个未登录的本地账号继承
  if (typeof store.setPlayTime === 'function') {
    store.setPlayTime(0)
  } else {
    // 兼容热更新未生效的场景
    if (store.playTimeStats) {
      store.playTimeStats.totalSeconds = 0
      store.playTimeStats.lastRecordTime = Date.now()
    }
  }

  closeFriendChat(false)
  friendsLoaded.value = false
  friends.value = []
  friendRequests.value = { incoming: [], outgoing: [] }
  friendSearchResults.value = []
  friendSearchKeyword.value = ''
  friendSearchDone.value = false

  emit('logout')
  emit('close')
}

async function handleSave() {
  soundManager.playClick()

  if (!props.currentUser?.id) return

  const profileData = {
    username: username.value.trim(),
    persona: persona.value.trim(),
    portraitUrl: portraitUrl.value
  }

  if (!profileData.username) {
    soundManager.playError()
    await dialog.alert('冒险者名称不能为空。')
    return
  }

  try {
    // 1. 保存到本地 IndexedDB
    await db.putGlobal(`user_profile_${props.currentUser.id}`, profileData)

    // 2. 若已登录，则同步后端用户名
    const token = localStorage.getItem('yishijie_token')
    let updatedUser = { ...props.currentUser, username: profileData.username }

    if (token) {
      const response = await fetch(`${API_BASE_URL}/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ username: profileData.username })
      })

      let data = null
      try {
        data = await response.json()
      } catch {
        data = null
      }

      if (!response.ok || !data?.success) {
        throw new Error(data?.message || `云端同步失败（${response.status}）`)
      }

      if (data.user && typeof data.user === 'object') {
        updatedUser = { ...updatedUser, ...data.user }
      }
    }

    // 3. 更新 localStorage + 通知父组件
    localStorage.setItem('yishijie_user', JSON.stringify(updatedUser))
    emit('update-user', updatedUser)

    soundManager.playSuccess()
    emit('close')
  } catch (e) {
    console.error('保存档案失败:', e)
    soundManager.playError()
    await dialog.alert(`保存失败：${e.message || '请稍后重试。'}`)
  }
}

// 触发文件选择
function triggerUpload() {
  soundManager.playClick()
  fileInputRef.value?.click()
}

// 处理图片上传
function handlePortraitUpload(event) {
  const file = event.target.files?.[0]
  if (!file) return

  // 校验大小 (限制 2MB)
  if (file.size > 2 * 1024 * 1024) {
    soundManager.playError()
    dialog.alert('头像图片大小不能超过 2MB。')
    event.target.value = ''
    return
  }

  const reader = new FileReader()
  reader.onload = (e) => {
    portraitUrl.value = e.target.result
    soundManager.playConfirm()
  }
  reader.readAsDataURL(file)
  event.target.value = '' // 清空 input 以便重复上传同一文件
}

// 格式化游玩时长
const formattedPlayTime = computed(() => {
  const totalSeconds = store.playTimeStats?.totalSeconds || 0
  if (totalSeconds === 0) return '0 小时'

  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)

  if (hours > 0) {
    if (minutes > 0) {
      return `${hours} 小时 ${minutes} 分钟`
    }
    return `${hours} 小时`
  }
  return `${minutes} 分钟`
})
</script>

<style scoped>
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
}

/* 输入框等 */
.input-group {
  margin-bottom: 20px;
}

.input-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.input-label i {
  color: var(--gold-primary);
  font-size: 12px;
}

.label-hint {
  font-size: 10px;
  color: var(--text-dim);
  margin-left: auto;
  font-weight: normal;
}

.text-input {
  width: 100%;
  background: rgba(0,0,0,0.3);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 6px;
  padding: 10px 12px;
  color: var(--text-primary);
  font-size: 13px;
  outline: none;
  transition: all 0.3s;
}

.text-input:focus {
  border-color: var(--gold-primary);
  background: rgba(0,0,0,0.5);
  box-shadow: 0 0 0 2px rgba(212, 168, 83, 0.15);
}

.prompt-textarea {
  width: 100%;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 12px;
  color: var(--text-primary);
  font-size: 13px;
  line-height: 1.5;
  resize: vertical;
  min-height: 100px;
  max-height: 200px;
  transition: all 0.3s;
  outline: none;
  font-family: inherit;
}

.prompt-textarea:focus {
  border-color: var(--gold-primary);
  box-shadow: 0 0 0 2px rgba(212, 168, 83, 0.15);
  background: rgba(0, 0, 0, 0.5);
}

.disabled-input {
  background: rgba(255, 255, 255, 0.02);
  color: rgba(255, 255, 255, 0.3);
  cursor: not-allowed;
  border-color: rgba(255, 255, 255, 0.05);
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

.next-btn {
  color: var(--gold-primary);
  font-weight: 500;
}

.next-btn:hover {
  color: var(--gold-light);
  text-shadow: 0 0 10px var(--gold-glow);
}

.logout-btn {
  color: #f87171;
}

.logout-btn:hover {
  color: #fca5a5;
  text-shadow: 0 0 10px rgba(248, 113, 113, 0.3);
}

.shop-btn {
  color: #a78bfa;
}

.shop-btn:hover {
  color: #c4b5fd;
  text-shadow: 0 0 10px rgba(167, 139, 250, 0.3);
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

/* Account specific */
.account-profile-section {
  display: flex;
  flex-direction: column;
  gap: 24px;
  position: relative;
}

.account-top-bar {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  position: absolute;
  top: -10px;
  left: 0;
  right: 0;
}


.profile-bottom-stats {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-top: auto;
}

.playtime-badge, .yilu-badge {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 6px 12px;
  border-radius: 12px;
  color: var(--text-secondary);
  font-size: 11px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  letter-spacing: 1px;
}

.playtime-badge i {
  color: var(--gold-primary);
}

.yilu-badge {
  background: rgba(212, 168, 83, 0.1);
  border-color: rgba(212, 168, 83, 0.2);
  color: var(--gold-light);
}

.yilu-badge i {
  color: var(--gold-primary);
}

.uid-badge {
  background: rgba(212, 168, 83, 0.15);
  border: 1px solid rgba(212, 168, 83, 0.3);
  padding: 4px 10px;
  border-radius: 12px;
  color: #f0d89a;
  font-size: 11px;
  font-family: monospace;
  letter-spacing: 1px;
}

.profile-main {
  display: flex;
  gap: 24px;
  align-items: flex-start;
  margin-top: 10px;
}

/* 头像上传区 */
.portrait-uploader {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.portrait-preview {
  position: relative;
  width: 100px;
  height: 100px;
  border-radius: 16px;
  background-color: rgba(0, 0, 0, 0.3);
  border: 2px dashed rgba(212, 168, 83, 0.4);
  background-size: cover;
  background-position: center;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  transition: all 0.3s ease;
}

.portrait-preview:hover {
  border-color: #d4a853;
  box-shadow: 0 0 15px rgba(212, 168, 83, 0.2);
}

.placeholder-icon {
  font-size: 32px;
  color: rgba(212, 168, 83, 0.3);
}

.upload-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: white;
  font-size: 12px;
  opacity: 0;
  transition: opacity 0.2s ease;
  pointer-events: none;
}

.portrait-preview:hover .upload-overlay {
  opacity: 1;
}

.hidden-file-input {
  display: none;
}

.click-trigger {
  position: absolute;
  inset: 0;
  cursor: pointer;
  z-index: 10;
}

.portrait-hint {
  font-size: 11px;
  color: var(--text-dim);
}

/* 右侧输入区 */
.info-fields {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.persona-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  position: relative;
}

.char-count {
  text-align: right;
  font-size: 11px;
  color: var(--text-dim);
  margin-top: -4px;
}

.char-count.is-full {
  color: #f87171;
}

/* ===== 通讯录（复用账户档案风格） ===== */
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

.tab-count-badge {
  min-width: 18px;
  height: 18px;
  padding: 0 6px;
  border-radius: 999px;
  background: rgba(248, 113, 113, 0.15);
  border: 1px solid rgba(248, 113, 113, 0.35);
  color: #fecaca;
  font-size: 10px;
  line-height: 16px;
  text-align: center;
  box-shadow: 0 0 10px rgba(248, 113, 113, 0.12);
}

.friends-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.friends-subheader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 0 2px;
}

.friends-subtitle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--gold-light);
  font-size: 12px;
  letter-spacing: 1px;
  padding: 6px 10px;
  border-radius: 999px;
  border: 1px solid rgba(212,168,83,0.25);
  background: rgba(212,168,83,0.08);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.03);
}

.friends-subtitle i {
  color: var(--gold-primary);
}

.friends-hub-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.friends-hub-tile {
  position: relative;
  text-align: left;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 84px;
  border-radius: 12px;
  border: 1px solid rgba(255,255,255,0.08);
  background: linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0.015));
  padding: 12px;
  cursor: pointer;
  transition: all 0.25s ease;
}

.friends-hub-tile:hover {
  border-color: rgba(212,168,83,0.3);
  background: linear-gradient(180deg, rgba(212,168,83,0.12), rgba(212,168,83,0.05));
  box-shadow: 0 8px 22px rgba(0,0,0,0.2), 0 0 16px rgba(212,168,83,0.08);
  transform: translateY(-1px);
}

.hub-tile-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(212,168,83,0.2);
  background: rgba(212,168,83,0.08);
  color: var(--gold-light);
  font-size: 14px;
}

.hub-tile-main {
  min-width: 0;
  flex: 1;
}

.hub-tile-title {
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 4px;
}

.hub-tile-desc {
  color: var(--text-dim);
  font-size: 11px;
  line-height: 1.3;
}

.hub-tile-count {
  position: absolute;
  top: 8px;
  right: 8px;
  min-width: 18px;
  height: 18px;
  padding: 0 6px;
  border-radius: 999px;
  border: 1px solid rgba(255,255,255,0.1);
  background: rgba(255,255,255,0.05);
  color: var(--text-dim);
  font-size: 10px;
  line-height: 16px;
  text-align: center;
}

.hub-tile-count.alert {
  border-color: rgba(248,113,113,0.3);
  background: rgba(248,113,113,0.1);
  color: #fecaca;
}

.friends-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.friends-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 11px;
  color: var(--text-secondary);
  border: 1px solid rgba(255,255,255,0.08);
  background: rgba(255,255,255,0.03);
  letter-spacing: 0.5px;
}

.friends-chip i {
  color: var(--gold-primary);
}

.friends-chip.warning {
  border-color: rgba(248, 113, 113, 0.22);
  background: rgba(248, 113, 113, 0.06);
  color: #fbd2d2;
}

.friends-chip.warning i {
  color: #f59e0b;
}

.friend-search-group {
  margin-bottom: 0;
}

.friend-search-row {
  display: flex;
  gap: 8px;
}

.friends-block {
  border: 1px solid rgba(255,255,255,0.07);
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(255,255,255,0.018), rgba(255,255,255,0.01));
  overflow: hidden;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.02);
}

.friends-block + .friends-block {
  margin-top: 2px;
}

.friends-block-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-bottom: 1px solid rgba(255,255,255,0.05);
  background: rgba(255,255,255,0.015);
}

.friends-block-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--text-secondary);
  font-size: 12px;
  letter-spacing: 0.5px;
}

.friends-block-title i {
  color: var(--gold-primary);
  width: 14px;
  text-align: center;
}

.friends-block-count {
  min-width: 20px;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid rgba(255,255,255,0.08);
  background: rgba(255,255,255,0.03);
  color: var(--text-dim);
  font-size: 11px;
  text-align: center;
}

.friends-block-count.alert {
  border-color: rgba(248,113,113,0.3);
  background: rgba(248,113,113,0.08);
  color: #fecaca;
}

.friends-empty-state {
  padding: 18px 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--text-dim);
  font-size: 12px;
  text-align: center;
}

.friends-empty-state.compact {
  padding: 12px;
}

.friends-empty-state i {
  color: rgba(212,168,83,0.75);
}

.friends-inline-error {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid rgba(248,113,113,0.2);
  background: rgba(248,113,113,0.06);
  color: #fecaca;
  font-size: 12px;
}

.friends-inline-error i {
  color: #fca5a5;
}

.friends-inline-error.compact {
  margin: 8px 8px 0;
  padding: 8px 10px;
}

.friend-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-top: 1px solid rgba(255,255,255,0.03);
  transition: background 0.2s ease;
}

.friend-row:hover {
  background: rgba(255,255,255,0.02);
}

.friend-avatar-wrapper {
  position: relative;
  width: 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.friend-avatar-wrapper.dim {
  opacity: 0.65;
}

.avatar-frame {
  position: absolute;
  inset: -4px;
  width: calc(100% + 8px);
  height: calc(100% + 8px);
  z-index: 2;
  object-fit: contain;
  pointer-events: none;
}

.friend-avatar {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(180deg, rgba(212,168,83,0.13), rgba(212,168,83,0.06));
  border: 1px solid rgba(212,168,83,0.2);
  color: var(--gold-light);
  font-weight: 600;
  font-size: 14px;
  flex-shrink: 0;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.04);
  overflow: hidden;
  position: relative;
  z-index: 1;
}

.friend-avatar.has-frame {
  border-radius: 50%;
  border: none;
}

.custom-avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.friend-main {
  flex: 1;
  min-width: 0;
}

.friend-name {
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.friend-meta {
  margin-top: 2px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 8px;
  color: var(--text-dim);
  font-size: 10px;
}

.friend-uid-pill {
  border: 1px solid rgba(212,168,83,0.2);
  background: rgba(212,168,83,0.06);
  color: rgba(240,216,154,0.9);
  padding: 1px 6px;
  border-radius: 999px;
  font-family: monospace;
  letter-spacing: 0.5px;
}

.friend-row-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  flex-wrap: wrap;
}

.friend-mini-btn {
  appearance: none;
  border: 1px solid rgba(255,255,255,0.1);
  background: rgba(255,255,255,0.03);
  color: var(--text-secondary);
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 11px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.friend-mini-btn i {
  font-size: 11px;
}

.friend-mini-btn:hover:not(:disabled) {
  color: var(--text-primary);
  border-color: rgba(255,255,255,0.16);
  background: rgba(255,255,255,0.05);
}

.friend-mini-btn.primary {
  color: var(--gold-light);
  border-color: rgba(212,168,83,0.3);
  background: rgba(212,168,83,0.08);
}

.friend-mini-btn.primary:hover:not(:disabled) {
  border-color: rgba(212,168,83,0.5);
  background: rgba(212,168,83,0.14);
  box-shadow: 0 0 12px rgba(212,168,83,0.08);
}

.friend-mini-btn.danger {
  color: #fecaca;
  border-color: rgba(248,113,113,0.22);
  background: rgba(248,113,113,0.06);
}

.friend-mini-btn.danger:hover:not(:disabled) {
  border-color: rgba(248,113,113,0.35);
  background: rgba(248,113,113,0.11);
}

.friend-mini-btn.ghost {
  color: var(--text-secondary);
}

.friend-mini-btn.disabled,
.friend-mini-btn:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.friend-mini-btn.compact {
  padding: 6px 9px;
}

.friend-chat-view {
  display: flex;
  flex-direction: column;
  gap: 10px;
  border: 1px solid rgba(255,255,255,0.07);
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(255,255,255,0.018), rgba(255,255,255,0.01));
  padding: 10px;
}

.friend-chat-header {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.friend-chat-target {
  flex: 1;
  min-width: 180px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.05);
  background: rgba(255,255,255,0.015);
}

.friend-chat-limit-tip {
  display: flex;
  align-items: center;
  gap: 8px;
  border-radius: 10px;
  padding: 8px 10px;
  color: var(--text-dim);
  font-size: 11px;
  border: 1px dashed rgba(212,168,83,0.15);
  background: rgba(212,168,83,0.03);
}

.friend-chat-limit-tip i {
  color: var(--gold-primary);
}

.friend-chat-messages {
  border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.05);
  background: rgba(0,0,0,0.18);
  min-height: 180px;
  max-height: 320px;
  overflow-y: auto;
  padding: 8px;
}

.chat-msg-row {
  display: flex;
  margin-bottom: 8px;
}

.chat-msg-row:last-child {
  margin-bottom: 0;
}

.chat-msg-row.self {
  justify-content: flex-end;
}

.chat-msg-bubble {
  position: relative;
  max-width: min(88%, 420px);
  border-radius: 12px;
  padding: 8px 10px 6px;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.07);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.02);
  overflow: hidden;
}

.chat-msg-bubble.has-custom-bg {
  background: transparent;
  border: none;
  padding: 12px 14px 10px;
}

.custom-bubble-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
}

.chat-msg-content-wrapper {
  position: relative;
  z-index: 1;
}

.chat-msg-row.self .chat-msg-bubble:not(.has-custom-bg) {
  background: rgba(212,168,83,0.08);
  border-color: rgba(212,168,83,0.2);
}

.chat-msg-text {
  color: var(--text-primary);
  font-size: 12px;
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-word;
}

.chat-msg-time {
  margin-top: 4px;
  font-size: 10px;
  color: var(--text-dim);
  text-align: right;
}

.friend-chat-compose {
  display: flex;
  gap: 8px;
  align-items: center;
}

.friend-chat-input {
  flex: 1;
}

.friend-list-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

@media (max-width: 480px) {
  .profile-main {
    flex-direction: column;
    align-items: center;
  }
  .info-fields {
    width: 100%;
  }

  .account-tab-bar {
    flex-direction: column;
  }

  .friends-subheader {
    flex-direction: column;
    align-items: stretch;
  }

  .friends-hub-grid {
    grid-template-columns: 1fr;
  }

  .friend-search-row {
    flex-direction: column;
  }

  .friend-row {
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .friend-row-actions {
    width: 100%;
    justify-content: flex-start;
    margin-top: 4px;
  }

  .friend-chat-header {
    align-items: stretch;
  }

  .friend-chat-target {
    order: -1;
    width: 100%;
  }

  .friend-chat-compose {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>