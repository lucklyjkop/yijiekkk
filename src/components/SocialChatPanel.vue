<template>
  <div class="social-chat-panel">
    <!-- 加载状态 -->
    <div v-if="chatStore.loading" class="chat-loading">
      <i class="fas fa-spinner fa-spin"></i>
      <span>正在连接世界频道…</span>
    </div>

    <!-- 错误提示 -->
    <div v-else-if="chatStore.errorMessage && !chatStore.joined" class="chat-error">
      <div class="chat-error-icon"><i class="fas fa-exclamation-triangle"></i></div>
      <p>{{ chatStore.errorMessage }}</p>
      <button class="chat-retry-btn" @click="handleJoin">重试</button>
    </div>

    <!-- 聊天内容 -->
    <template v-else-if="chatStore.joined">
      <!-- 频道设置栏 -->
      <div v-if="showSettings" class="chat-settings-panel" @click.stop>
        <div class="chat-settings-header">
          <span class="chat-settings-title"><i class="fas fa-cog"></i> 频道设置</span>
          <button class="chat-settings-close" type="button" @click="showSettings = false" title="关闭设置">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="chat-settings-body">
          <div class="chat-settings-item">
            <div class="chat-settings-copy">
              <span class="chat-settings-label">匿名模式</span>
              <span class="chat-settings-desc">开启后你的名字、账号名和存档名都会显示为“匿”</span>
            </div>
            <button
              type="button"
              class="chat-toggle-switch"
              :class="{ on: chatStore.anonymousMode }"
              :aria-checked="chatStore.anonymousMode ? 'true' : 'false'"
              aria-label="切换匿名模式"
              @click="chatStore.setAnonymousMode(!chatStore.anonymousMode)"
            >
              <div class="chat-toggle-knob"></div>
            </button>
          </div>
        </div>
      </div>

      <!-- 消息列表 -->
      <div
        ref="messageListRef"
        class="chat-message-list"
        @scroll="handleScroll"
      >
        <!-- 加载更多按钮 -->
        <div v-if="chatStore.hasMore" class="chat-load-more">
          <button
            v-if="!chatStore.loadingMore"
            class="chat-load-more-btn"
            @click="chatStore.fetchOlderMessages()"
          >
            <i class="fas fa-chevron-up"></i> 加载更早消息
          </button>
          <span v-else class="chat-loading-more-text">
            <i class="fas fa-spinner fa-spin"></i> 加载中…
          </span>
        </div>

        <!-- 空消息 -->
        <div v-if="!chatStore.hasMessages" class="chat-empty">
          <div class="chat-empty-icon"><i class="fas fa-feather-alt"></i></div>
          <p>世界频道暂无消息</p>
          <p class="chat-empty-hint">发条消息，打破沉默吧</p>
        </div>

        <!-- 消息条目 -->
        <div
          v-for="msg in chatStore.messages"
          :key="msg.id"
          class="chat-msg-row"
          :class="{ 'chat-msg-row-self': isSelfMessage(msg), 'chat-msg-row-highlight': highlightedMessageId === String(msg.id) }"
          :data-message-id="String(msg.id)"
        >
          <!-- 头像 + UID -->
          <div class="chat-avatar-col">
            <div
              class="chat-avatar"
              :style="getAvatarStyle(msg)"
              @touchstart.passive="onAvatarTouchStart($event, msg)"
              @touchend="onAvatarTouchEnd($event)"
              @touchcancel="onAvatarTouchEnd($event)"
              @touchmove.passive="onAvatarTouchMove($event)"
              @mousedown="onAvatarMouseDown($event, msg)"
              @mouseup="onAvatarMouseEnd()"
              @mouseleave="onAvatarMouseEnd()"
              @contextmenu.prevent
            >
              {{ getAvatarChar(msg) }}
            </div>
            <span class="chat-avatar-uid">{{ msg.user_id }}</span>
          </div>

          <!-- 气泡区域 -->
          <div class="chat-bubble-wrap">
            <!-- 名称 + 徽章 + 时间 -->
            <div class="chat-bubble-meta" :class="{ 'chat-bubble-meta-self': isSelfMessage(msg) }">
              <span class="chat-msg-name">{{ msg.player_name || msg.account_username }}</span>
              <span v-if="msg.level_text" class="chat-msg-badge">Lv.{{ msg.level_text }}</span>
              <span v-if="msg.adventure_rank_text" class="chat-msg-badge rank">{{ msg.adventure_rank_text }}</span>
              <span class="chat-msg-time">{{ formatMsgTime(msg.created_at) }}</span>
            </div>

            <!-- 赠礼卡片 · P5R 怪盗团预告状塔罗式设计 -->
            <div v-if="msg.message_type === 'gift' && msg.gift" class="chat-gift-card p5r-calling-card" :class="[getGiftCardClass(msg), `p5r-theme-${msg.gift.gift_type || 'item'}`]">
              <!-- ① 装饰背景层（流体色斑、放射线、网点、巨型花色水印、月光） -->
              <div class="p5r-bg-layer" aria-hidden="true">
                <div class="p5r-blob blob-1"></div>
                <div class="p5r-blob blob-2"></div>
                <div class="p5r-blob blob-3"></div>
                <div class="p5r-rays"></div>
                <div class="p5r-dots"></div>
                <div class="p5r-grid-lines"></div>
                <div class="p5r-suit-watermark">{{ getThemeSuit(msg.gift.gift_type) }}</div>
                <div class="p5r-moonlight"></div>
              </div>

              <!-- ② 顶部火焰锯齿边 -->
              <svg class="p5r-flame p5r-flame-top" viewBox="0 0 320 30" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0,30 L0,16 Q12,2 22,12 T48,8 T76,14 T108,4 T138,16 T168,6 T200,14 T232,4 T262,12 T294,8 L320,14 L320,30 Z"/>
              </svg>

              <!-- ③ 链条装饰（左右垂吊） -->
              <div class="p5r-chain p5r-chain-left" aria-hidden="true">
                <span v-for="n in 4" :key="`cl${n}`" class="chain-link" :style="{ animationDelay: `${n * 0.18}s` }"></span>
              </div>
              <div class="p5r-chain p5r-chain-right" aria-hidden="true">
                <span v-for="n in 4" :key="`cr${n}`" class="chain-link" :style="{ animationDelay: `${n * 0.22}s` }"></span>
              </div>

              <!-- ④ 蝴蝶面具徽章（怪盗团象征） -->
              <div class="p5r-mask" aria-hidden="true">
                <div class="mask-aura"></div>
                <svg viewBox="0 0 70 44" class="mask-svg">
                  <path class="mask-wing wing-l" d="M35,24 Q16,4 5,18 Q-2,32 12,38 Q26,40 35,30 Z"/>
                  <path class="mask-wing wing-r" d="M35,24 Q54,4 65,18 Q72,32 58,38 Q44,40 35,30 Z"/>
                  <ellipse class="mask-gem" cx="35" cy="24" rx="3.5" ry="5.5"/>
                  <path class="mask-eye" d="M14,20 Q18,17 23,19" fill="none" stroke-linecap="round"/>
                  <path class="mask-eye" d="M47,19 Q52,17 56,20" fill="none" stroke-linecap="round"/>
                  <circle class="mask-dot" cx="35" cy="14" r="1.6"/>
                  <circle class="mask-dot" cx="35" cy="35" r="1.6"/>
                </svg>
              </div>

              <!-- ⑤ 塔罗罗马数字 + 卡牌名 -->
              <div class="p5r-tarot-tag" aria-hidden="true">
                <span class="tarot-roman">{{ getTarotNumeral(msg.gift.gift_type) }}</span>
                <span class="tarot-name">{{ getTarotName(msg.gift.gift_type) }}</span>
              </div>

              <!-- ⑥ 顶部预告状跑马灯 -->
              <div class="p5r-banner">
                <div class="banner-bg"></div>
                <div class="banner-marquee">
                  <span class="marquee-track">
                    <span class="mt-item"><i class="fas fa-skull"></i> CALLING CARD</span>
                    <span class="mt-sep">◆</span>
                    <span class="mt-item">特别赠礼</span>
                    <span class="mt-sep">◆</span>
                    <span class="mt-item"><i class="fas fa-bolt"></i> SPECIAL DELIVERY</span>
                    <span class="mt-sep">◆</span>
                    <span class="mt-item">来自异界</span>
                    <span class="mt-sep">◆</span>
                    <span class="mt-item"><i class="fas fa-skull"></i> CALLING CARD</span>
                    <span class="mt-sep">◆</span>
                    <span class="mt-item">特别赠礼</span>
                    <span class="mt-sep">◆</span>
                    <span class="mt-item"><i class="fas fa-bolt"></i> SPECIAL DELIVERY</span>
                    <span class="mt-sep">◆</span>
                    <span class="mt-item">来自异界</span>
                    <span class="mt-sep">◆</span>
                  </span>
                </div>
              </div>

              <!-- ⑦ 散落贴纸（眼睛、闪电、火焰、星星、心） -->
              <div class="p5r-stickers" aria-hidden="true">
                <span class="sticker s-eye"><i class="fas fa-eye"></i></span>
                <span class="sticker s-bolt"><i class="fas fa-bolt"></i></span>
                <span class="sticker s-fire"><i class="fas fa-fire"></i></span>
                <span class="sticker s-star"><i class="fas fa-star"></i></span>
                <span class="sticker s-heart">{{ getThemeSuit(msg.gift.gift_type) }}</span>
              </div>

              <!-- ⑧ 类型胶囊贴纸（左侧倾斜） -->
              <span class="p5r-type-pill">
                <span class="pill-suit">{{ getThemeSuit(msg.gift.gift_type) }}</span>
                <i :class="getGiftTypeIcon(msg.gift.gift_type)"></i>
                <span class="pill-text">{{ getGiftTypeLabel(msg.gift.gift_type) }}</span>
              </span>

              <!-- ⑨ 主内容区 -->
              <div class="p5r-content">
                <!-- 物品名称 3D 卡 -->
                <div class="p5r-item-card">
                  <div class="item-icon-3d">
                    <span class="icon-bg-shape"></span>
                    <span class="icon-glow-ring"></span>
                    <i :class="getGiftTypeIcon(msg.gift.gift_type)"></i>
                    <span class="icon-shine"></span>
                  </div>
                  <div class="item-name-block">
                    <span class="item-tag">
                      <i class="fas fa-gem"></i>
                      <span>{{ getGiftTypeLabel(msg.gift.gift_type).toUpperCase() }} · 圣物</span>
                    </span>
                    <span class="item-name-text">{{ msg.gift.gift_display_name }}</span>
                    <svg class="item-underline-wave" viewBox="0 0 160 12" preserveAspectRatio="none" aria-hidden="true">
                      <path d="M3,8 Q15,2 28,6 T56,6 T84,6 T112,6 T140,6 T157,8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
                      <circle cx="3" cy="8" r="2.2" fill="currentColor"/>
                      <circle cx="157" cy="8" r="2.2" fill="currentColor"/>
                    </svg>
                  </div>
                </div>

                <!-- 心形/星形/闪电分隔器 -->
                <div class="p5r-divider" aria-hidden="true">
                  <span class="div-line"></span>
                  <span class="div-bead bead-l"></span>
                  <span class="div-icon">{{ getThemeSuit(msg.gift.gift_type) }}</span>
                  <span class="div-bead bead-r"></span>
                  <span class="div-line"></span>
                </div>

                <!-- FROM / 箭头 / TO -->
                <div class="p5r-players">
                  <div class="player-block from-block">
                    <div class="player-frame">
                      <i class="fas fa-feather-alt"></i>
                      <span class="frame-corner tl"></span>
                      <span class="frame-corner tr"></span>
                      <span class="frame-corner bl"></span>
                      <span class="frame-corner br"></span>
                    </div>
                    <div class="player-info">
                      <span class="player-label">FROM · 寄件</span>
                      <span class="player-name">{{ msg.gift.sender_player_name || msg.player_name }}</span>
                    </div>
                  </div>

                  <div class="p5r-arrow" aria-hidden="true">
                    <svg viewBox="0 0 56 28" class="arrow-svg">
                      <path d="M3,14 L46,14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="4 3"/>
                      <path d="M40,6 L52,14 L40,22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
                      <circle cx="3" cy="14" r="3" fill="currentColor"/>
                    </svg>
                    <i class="fas fa-paper-plane arrow-plane"></i>
                  </div>

                  <div class="player-block to-block">
                    <div class="player-frame">
                      <i class="fas fa-crown"></i>
                      <span class="frame-corner tl"></span>
                      <span class="frame-corner tr"></span>
                      <span class="frame-corner bl"></span>
                      <span class="frame-corner br"></span>
                    </div>
                    <div class="player-info">
                      <span class="player-label">TO · 收件</span>
                      <span class="player-name">{{ msg.gift.target_player_name ? msg.gift.target_player_name : '全员 · ALL' }}</span>
                    </div>
                  </div>
                </div>

                <!-- 状态/领取按钮 -->
                <div class="p5r-action-row">
                  <span v-if="isOwnGift(msg)" class="p5r-status status-own">
                    <i class="fas fa-check-double"></i>
                    <span>SENT · 已寄出</span>
                  </span>
                  <span v-else-if="hasClaimedGift(msg)" class="p5r-status status-claimed">
                    <i class="fas fa-check-circle"></i>
                    <span>CLAIMED · 已领取</span>
                  </span>
                  <span v-else-if="!canClaimGift(msg)" class="p5r-status status-locked">
                    <i class="fas fa-lock"></i>
                    <span>@{{ msg.gift.target_player_name }} 专属</span>
                  </span>
                  <button v-else class="p5r-claim-btn" :disabled="claimingGiftId === msg.gift.gift_id" @click="handleClaimGift(msg)">
                    <span class="btn-shadow"></span>
                    <span class="btn-base"></span>
                    <span class="btn-face">
                      <i class="fas fa-hand-holding-heart btn-icon-l"></i>
                      <span class="btn-text">{{ claimingGiftId === msg.gift.gift_id ? 'OPENING…' : 'TAKE IT · 领取' }}</span>
                      <i class="fas fa-bolt btn-icon-r"></i>
                    </span>
                    <span class="btn-shimmer"></span>
                    <span class="btn-spark"></span>
                  </button>
                </div>
              </div>

              <!-- ⑩ 底部火焰锯齿 -->
              <svg class="p5r-flame p5r-flame-bottom" viewBox="0 0 320 26" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0,0 L0,12 Q12,26 22,14 T48,18 T76,12 T108,22 T138,10 T168,20 T200,12 T232,22 T262,14 T294,18 L320,12 L320,0 Z"/>
              </svg>

              <!-- ⑪ 玫瑰角饰 -->
              <span class="p5r-rose rose-tl" aria-hidden="true"><i class="fas fa-fan"></i></span>
              <span class="p5r-rose rose-br" aria-hidden="true"><i class="fas fa-fan"></i></span>

            </div>

            <!-- 普通气泡（支持引用和长按引用） -->
            <div v-else>
              <!-- 引用块 -->
              <div
                v-if="msg.reply_to"
                class="chat-reply-quote"
                :class="{ 'chat-reply-quote-clickable': !!msg.reply_to?.id }"
                :role="msg.reply_to?.id ? 'button' : null"
                :tabindex="msg.reply_to?.id ? 0 : -1"
                :title="msg.reply_to?.id ? '点击跳转到原消息' : '原消息不可定位'"
                @click.stop="handleReplyQuoteClick(msg.reply_to)"
                @keydown.enter.prevent.stop="handleReplyQuoteClick(msg.reply_to)"
                @keydown.space.prevent.stop="handleReplyQuoteClick(msg.reply_to)"
              >
                <i class="fas fa-reply chat-reply-icon"></i>
                <span class="chat-reply-name">{{ msg.reply_to.player_name || '某人' }}</span>
                <span class="chat-reply-text">{{ msg.reply_to.content }}</span>
              </div>
              <div
                class="chat-bubble"
                :class="{ 'chat-bubble-self': isSelfMessage(msg) }"
                @touchstart.passive="onBubbleTouchStart($event, msg)"
                @touchend="onBubbleTouchEnd($event)"
                @touchmove.passive="onBubbleTouchMove($event)"
                @mousedown.right.prevent="onBubbleRightClick(msg)"
                @contextmenu.prevent
              >
                {{ msg.content }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 长按@提示 -->
      <Transition name="mention-toast">
        <div v-if="mentionToast" class="mention-toast">
          <i class="fas fa-at"></i> 已@{{ mentionToast }}
        </div>
      </Transition>

      <!-- 引用提示 -->
      <Transition name="mention-toast">
        <div v-if="quoteToast" class="mention-toast quote-toast">
          <i class="fas fa-reply"></i> 引用{{ quoteToast }}
        </div>
      </Transition>

      <!-- 引用预览条 -->
      <div v-if="replyTarget" class="chat-reply-bar">
        <div class="chat-reply-bar-content">
          <i class="fas fa-reply"></i>
          <span class="chat-reply-bar-name">{{ replyTarget.player_name }}</span>
          <span class="chat-reply-bar-text">{{ replyTarget.content }}</span>
        </div>
        <button class="chat-reply-bar-close" @click="clearReply" title="取消引用">
          <i class="fas fa-times"></i>
        </button>
      </div>

      <!-- 输入区 -->
      <div class="chat-input-area">
        <div v-if="chatStore.errorMessage" class="chat-send-error">
          {{ chatStore.errorMessage }}
        </div>
        <div class="chat-input-row">
          <input
            ref="chatInputRef"
            v-model="inputText"
            class="chat-input"
            type="text"
            :placeholder="replyTarget ? '回复 ' + replyTarget.player_name + '…' : '说点什么…'"
            maxlength="500"
            :disabled="chatStore.sendingMessage"
            @keydown.enter="handleSend"
          />
          <button
            class="chat-gift-btn"
            :disabled="chatStore.sendingMessage"
            @click="showGiftModal = true"
            title="赠送礼物"
          >
            <i class="fas fa-gift"></i>
          </button>
          <button
            class="chat-send-btn"
            :disabled="!inputText.trim() || chatStore.sendingMessage"
            @click="handleSend"
          >
            <i class="fas fa-paper-plane"></i>
          </button>
        </div>
        <div class="chat-input-hint">
          <span v-if="mentionTarget" class="chat-mention-indicator">
            <i class="fas fa-at"></i>{{ mentionTarget.player_name }}
            <button class="chat-mention-clear" @click="clearMention" title="取消@">×</button>
          </span>
          <span class="chat-char-count">{{ inputText.length }}/500</span>
        </div>
      </div>
    </template>

    <!-- 未加入状态 -->
    <div v-else class="chat-not-joined">
      <div class="chat-not-joined-icon"><i class="fas fa-comments"></i></div>
      <p>点击下方按钮加入世界频道</p>
      <p class="chat-not-joined-hint">需要先登录账号</p>
      <button class="chat-join-btn" @click="handleJoin">
        <i class="fas fa-sign-in-alt"></i> 加入世界频道
      </button>
    </div>

    <!-- 赠礼弹窗 -->
    <GiftSelectModal
      :visible="showGiftModal"
      :mentionTarget="mentionTarget"
      @close="showGiftModal = false"
      @clearMention="clearMention"
      @send="handleSendGift"
    />
  </div>
</template>

<script setup>
import { ref, nextTick, watch, onMounted, onUnmounted, defineExpose } from 'vue'
import { useSocialChatStore } from '@/stores/socialChatStore'
import { useAppStore } from '@/stores/appStore'
import { restoreCanonicalVariableSnapshot } from '@/utils/dlc-variable-design'
import GiftSelectModal from './GiftSelectModal.vue'

const chatStore = useSocialChatStore()
const appStore = useAppStore()

const inputText = ref('')
const messageListRef = ref(null)
const chatInputRef = ref(null)
const highlightedMessageId = ref('')
let autoScrollEnabled = true
let _jumpHighlightTimer = null

// ── 赠礼相关状态 ──
const showGiftModal = ref(false)
const mentionTarget = ref(null)
const mentionToast = ref('')
const claimingGiftId = ref(null)

// ── 设置面板 ──
const showSettings = ref(false)

// 暴露 toggleSettings 供父组件调用
defineExpose({ toggleSettings: () => { showSettings.value = !showSettings.value } })

// ── 引用回复状态 ──
const replyTarget = ref(null)
const quoteToast = ref('')

// ── 触摸长按检测（头像@） ──
const LONG_PRESS_MS = 500
const TOUCH_MOVE_THRESHOLD = 10
let _avatarLpTimer = null
let _avatarLpStartPos = null

function onAvatarTouchStart(event, msg) {
  if (isSelfMessage(msg)) return
  const touch = event.touches[0]
  if (!touch) return
  _avatarLpStartPos = { x: touch.clientX, y: touch.clientY }
  if (_avatarLpTimer) clearTimeout(_avatarLpTimer)
  _avatarLpTimer = setTimeout(() => {
    _avatarLpTimer = null
    triggerMention(msg)
  }, LONG_PRESS_MS)
}

function onAvatarMouseDown(event, msg) {
  if (event?.button !== 0) return
  if (isSelfMessage(msg)) return
  if (_avatarLpTimer) clearTimeout(_avatarLpTimer)
  _avatarLpTimer = setTimeout(() => {
    _avatarLpTimer = null
    triggerMention(msg)
  }, LONG_PRESS_MS)
}

function onAvatarTouchMove(event) {
  if (!_avatarLpTimer || !_avatarLpStartPos) return
  const touch = event.touches[0]
  const dx = Math.abs(touch.clientX - _avatarLpStartPos.x)
  const dy = Math.abs(touch.clientY - _avatarLpStartPos.y)
  if (dx > TOUCH_MOVE_THRESHOLD || dy > TOUCH_MOVE_THRESHOLD) {
    clearTimeout(_avatarLpTimer)
    _avatarLpTimer = null
  }
}

function onAvatarTouchEnd(event) {
  if (_avatarLpTimer) { clearTimeout(_avatarLpTimer); _avatarLpTimer = null }
}

function onAvatarMouseEnd() {
  if (_avatarLpTimer) { clearTimeout(_avatarLpTimer); _avatarLpTimer = null }
}

function triggerMention(msg) {
  const name = msg.player_name || msg.account_username || '冒险者'
  mentionTarget.value = { user_id: msg.user_id, player_name: name }
  const atText = `@${name} `
  if (!inputText.value.includes(atText)) {
    inputText.value = atText + inputText.value
  }
  mentionToast.value = name
  setTimeout(() => { mentionToast.value = '' }, 1500)
  if (navigator.vibrate) navigator.vibrate(30)
}

// ── 触摸长按检测（气泡引用回复） ──
let _bubbleLpTimer = null
let _bubbleLpStartPos = null

function onBubbleTouchStart(event, msg) {
  const touch = event.touches[0]
  _bubbleLpStartPos = { x: touch.clientX, y: touch.clientY }
  _bubbleLpTimer = setTimeout(() => {
    _bubbleLpTimer = null
    triggerQuote(msg)
  }, LONG_PRESS_MS)
}

function onBubbleTouchMove(event) {
  if (!_bubbleLpTimer || !_bubbleLpStartPos) return
  const touch = event.touches[0]
  const dx = Math.abs(touch.clientX - _bubbleLpStartPos.x)
  const dy = Math.abs(touch.clientY - _bubbleLpStartPos.y)
  if (dx > TOUCH_MOVE_THRESHOLD || dy > TOUCH_MOVE_THRESHOLD) {
    clearTimeout(_bubbleLpTimer)
    _bubbleLpTimer = null
  }
}

function onBubbleTouchEnd(event) {
  if (_bubbleLpTimer) { clearTimeout(_bubbleLpTimer); _bubbleLpTimer = null }
}

// 桌面端右键也可引用
function onBubbleRightClick(msg) {
  triggerQuote(msg)
}

function triggerQuote(msg) {
  replyTarget.value = {
    id: msg.id,
    player_name: msg.player_name || msg.account_username || '某人',
    content: String(msg.content || '').slice(0, 100),
    user_id: msg.user_id
  }
  quoteToast.value = replyTarget.value.player_name
  setTimeout(() => { quoteToast.value = '' }, 1500)
  if (navigator.vibrate) navigator.vibrate(30)
  nextTick(() => chatInputRef.value?.focus())
}

function clearMention() {
  if (mentionTarget.value) {
    const atText = `@${mentionTarget.value.player_name} `
    inputText.value = inputText.value.replace(atText, '')
  }
  mentionTarget.value = null
}

function clearReply() {
  replyTarget.value = null
}

// ── 赠礼消息判断 ──
function getMyUserId() {
  const user = appStore.user
  let myId = user?.id
  if (!myId) {
    try { const stored = JSON.parse(localStorage.getItem('yishijie_user') || '{}'); myId = stored?.id } catch (_) {}
  }
  return myId
}

function isOwnGift(msg) {
  const myId = getMyUserId()
  return myId && msg.gift && String(msg.gift.sender_user_id) === String(myId)
}

function hasClaimedGift(msg) {
  const myId = getMyUserId()
  if (!myId || !msg.gift) return false
  const claimed = Array.isArray(msg.gift.claimed_by) ? msg.gift.claimed_by : []
  return claimed.some(id => String(id) === String(myId))
}

function canClaimGift(msg) {
  if (!msg.gift) return false
  const myId = getMyUserId()
  if (!myId) return false
  if (String(msg.gift.sender_user_id) === String(myId)) return false
  if (hasClaimedGift(msg)) return false
  if (msg.gift.target_user_id && String(msg.gift.target_user_id) !== String(myId)) return false
  return true
}

function getGiftCardClass(msg) {
  if (isOwnGift(msg)) return 'gift-card-own'
  if (hasClaimedGift(msg)) return 'gift-card-claimed'
  if (!canClaimGift(msg)) return 'gift-card-locked'
  return 'gift-card-available'
}

function getGiftTypeLabel(type) { return { item: '物品', talent: '天赋', skill: '技能', npc: '人物' }[type] || '礼物' }
function getGiftTypeIcon(type) { return { item: 'fas fa-cube', talent: 'fas fa-star', skill: 'fas fa-bolt', npc: 'fas fa-user' }[type] || 'fas fa-gift' }

// 怪盗团预告状塔罗式装饰
function getThemeSuit(type) { return { item: '♦', talent: '♠', skill: '⚡', npc: '♥' }[type] || '★' }
function getTarotNumeral(type) { return { item: 'V', talent: 'XVII', skill: 'XVI', npc: 'VI' }[type] || '0' }
function getTarotName(type) { return { item: 'THE HIEROPHANT', talent: 'THE STAR', skill: 'THE TOWER', npc: 'THE LOVERS' }[type] || 'THE FOOL' }

async function handleSendGift(giftPayload) {
  const success = await chatStore.sendGift(giftPayload)
  if (success) {
    showGiftModal.value = false
    clearMention()
    await nextTick()
    scrollToBottom()
  }
}

async function handleClaimGift(msg) {
  if (!msg.gift || claimingGiftId.value) return
  claimingGiftId.value = msg.gift.gift_id
  const result = await chatStore.claimGift(msg.gift.gift_id)
  claimingGiftId.value = null
  if (result) {
    installGiftToLocalSave(result)
    const giftPromptText = `异界来客${result.senderPlayerName || '某人'}给我赠送了 ${result.giftDisplayName || '礼物'}`
    inputText.value = giftPromptText
    if (typeof appStore.setPendingAdventureInputText === 'function') {
      appStore.setPendingAdventureInputText(giftPromptText)
    }
    await nextTick()
    chatInputRef.value?.focus()
  }
}

function getActiveGiftDlcVariableDesign() {
  const runtimeDesign = appStore.config?.variableSystem?.dlcVariableDesign
  if (runtimeDesign) return runtimeDesign

  const creationDlcSnapshot = Array.isArray(appStore.gameGlobalVars)
    ? appStore.gameGlobalVars.find(item => item?.name === 'creationDlcSnapshot')?.value
    : null

  return creationDlcSnapshot?.data?.variableDesign || null
}

function cloneGiftValue(value) {
  if (value === null || value === undefined) return value
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value
  }
  return JSON.parse(JSON.stringify(value))
}

function getBestExistingArray(container, keys = []) {
  for (const key of keys) {
    const value = container?.[key]
    if (Array.isArray(value) && value.length > 0) return value
  }

  for (const key of keys) {
    const value = container?.[key]
    if (Array.isArray(value)) return value
  }

  return []
}

function syncPlayerCollectionKeys(player, keys = [], nextList = [], canonicalKey = '') {
  const normalizedList = Array.isArray(nextList) ? nextList : []
  const existingKeys = keys.filter(key => Array.isArray(player?.[key]))
  const targetKeys = new Set([
    ...(canonicalKey ? [canonicalKey] : []),
    ...(existingKeys.length > 0 ? existingKeys : [canonicalKey || keys[0]].filter(Boolean))
  ])

  for (const key of targetKeys) {
    player[key] = JSON.parse(JSON.stringify(normalizedList))
  }
}

function appendGiftToPlayerCollection(player, giftValue, { keys = [], canonicalKey = '' } = {}) {
  if (!player || typeof player !== 'object') return false

  const baseList = getBestExistingArray(player, keys)
  const nextList = Array.isArray(baseList) ? [...baseList] : []
  nextList.push(cloneGiftValue(giftValue))
  syncPlayerCollectionKeys(player, keys, nextList, canonicalKey)
  return true
}

function commitGiftInstalledState(nextState) {
  const currentVars = Array.isArray(appStore.gameGlobalVars) ? appStore.gameGlobalVars : []
  const nextVars = [...currentVars]
  const stateIndex = nextVars.findIndex(item => item?.name === 'variableSystemState')
  const nextEntry = {
    ...(stateIndex >= 0 ? nextVars[stateIndex] : {}),
    name: 'variableSystemState',
    value: nextState
  }

  if (stateIndex >= 0) {
    nextVars[stateIndex] = nextEntry
  } else {
    nextVars.push(nextEntry)
  }

  appStore.gameGlobalVars = nextVars
}

function installGiftToLocalSave(result) {
  try {
    const vars = Array.isArray(appStore.gameGlobalVars) ? appStore.gameGlobalVars : []
    const stateVar = vars.find(v => v.name === 'variableSystemState')
    if (!stateVar?.value) {
      console.warn('[SocialChat] 赠礼安装失败：找不到 variableSystemState')
      return
    }

    const { giftType, giftData } = result
    if (giftData === undefined || giftData === null) {
      console.warn('[SocialChat] 赠礼安装失败：giftData 为空', result)
      return
    }

    const activeDlcDesign = getActiveGiftDlcVariableDesign()
    const state = restoreCanonicalVariableSnapshot(stateVar.value, activeDlcDesign)

    if (!state || typeof state !== 'object') {
      console.warn('[SocialChat] 赠礼安装失败：variableSystemState 非法', stateVar.value)
      return
    }

    if (!state.player || typeof state.player !== 'object' || Array.isArray(state.player)) {
      state.player = {}
    }
    if (!state.npcs || typeof state.npcs !== 'object' || Array.isArray(state.npcs)) {
      state.npcs = {}
    }

    let installed = false

    if (giftType === 'item') {
      installed = appendGiftToPlayerCollection(state.player, giftData, {
        keys: ['inventory', 'items', '物品列表', '物品', '背包'],
        canonicalKey: 'inventory'
      })
    } else if (giftType === 'talent') {
      installed = appendGiftToPlayerCollection(state.player, giftData, {
        keys: ['天赋', 'talents'],
        canonicalKey: '天赋'
      })
    } else if (giftType === 'skill') {
      installed = appendGiftToPlayerCollection(state.player, giftData, {
        keys: ['技能列表', 'skills'],
        canonicalKey: '技能列表'
      })
    } else if (giftType === 'npc') {
      const npcData = typeof giftData === 'string'
        ? { 姓名: giftData }
        : cloneGiftValue(giftData)
      const npcName = npcData.姓名 || npcData.name || `赠送NPC_${Date.now()}`
      npcData.人物分类 = npcData.人物分类 || npcData.category || '在场'
      state.npcs[npcName] = npcData
      installed = true
    }

    if (!installed) {
      console.warn('[SocialChat] 未识别的赠礼类型，未写入变量系统:', giftType, result)
      return
    }

    commitGiftInstalledState(state)

    // 持久化到 IndexedDB，避免刷新后丢失领取的赠品
    appStore.saveGame().catch(err => {
      console.warn('[SocialChat] 赠礼安装后保存存档失败:', err)
    })
  } catch (e) {
    console.warn('[SocialChat] 赠礼安装失败:', e)
  }
}

// ── 原有功能 ──
function isSelfMessage(msg) { const myId = getMyUserId(); return myId && String(msg.user_id) === String(myId) }

function getAvatarChar(msg) { return (msg.player_name || msg.account_username || '?').charAt(0).toUpperCase() }

const AVATAR_PALETTES = [
  { bg: 'linear-gradient(135deg, #667eea, #764ba2)', shadow: 'rgba(102,126,234,0.3)' },
  { bg: 'linear-gradient(135deg, #f093fb, #f5576c)', shadow: 'rgba(245,87,108,0.3)' },
  { bg: 'linear-gradient(135deg, #4facfe, #00f2fe)', shadow: 'rgba(79,172,254,0.3)' },
  { bg: 'linear-gradient(135deg, #43e97b, #38f9d7)', shadow: 'rgba(67,233,123,0.3)' },
  { bg: 'linear-gradient(135deg, #fa709a, #fee140)', shadow: 'rgba(250,112,154,0.3)' },
  { bg: 'linear-gradient(135deg, #a18cd1, #fbc2eb)', shadow: 'rgba(161,140,209,0.3)' },
  { bg: 'linear-gradient(135deg, #ffecd2, #fcb69f)', shadow: 'rgba(252,182,159,0.3)' },
  { bg: 'linear-gradient(135deg, #89f7fe, #66a6ff)', shadow: 'rgba(102,166,255,0.3)' },
  { bg: 'linear-gradient(135deg, #fddb92, #d1fdff)', shadow: 'rgba(253,219,146,0.3)' },
  { bg: 'linear-gradient(135deg, #c471f5, #fa71cd)', shadow: 'rgba(196,113,245,0.3)' },
]
const SELF_AVATAR = { bg: 'linear-gradient(135deg, #d4a853, #f2d89a)', shadow: 'rgba(212,168,83,0.35)' }

function _hashUserId(uid) { let h = 0; const s = String(uid || ''); for (let i = 0; i < s.length; i++) { h = ((h << 5) - h) + s.charCodeAt(i); h |= 0 } return Math.abs(h) }

function getAvatarStyle(msg) {
  const p = isSelfMessage(msg) ? SELF_AVATAR : AVATAR_PALETTES[_hashUserId(msg.user_id) % AVATAR_PALETTES.length]
  return { background: p.bg, boxShadow: `0 3px 8px ${p.shadow}` }
}

function formatMsgTime(dateStr) {
  if (!dateStr) return ''
  try { const d = new Date(dateStr); return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}` } catch { return '' }
}

async function handleJoin() {
  await chatStore.joinChannel('global')
  autoScrollEnabled = true
  await scrollToBottomAfterRender()
}

async function handleSend() {
  const text = inputText.value.trim()
  if (!text) return
  const mentionUserIds = mentionTarget.value?.user_id ? [mentionTarget.value.user_id] : []
  const success = await chatStore.sendMessage(text, { replyTo: replyTarget.value || null, mentionUserIds })
  if (success) {
    inputText.value = ''
    clearMention()
    clearReply()
    await scrollToBottomAfterRender()
  }
}

function scrollToBottom() {
  const el = messageListRef.value
  if (el) el.scrollTop = el.scrollHeight
}

async function scrollToBottomAfterRender() {
  await nextTick()
  if (typeof requestAnimationFrame === 'function') {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  }
  scrollToBottom()
}

function findMessageRowElement(messageId) {
  const el = messageListRef.value
  if (!el || messageId === undefined || messageId === null || messageId === '') return null
  return el.querySelector(`[data-message-id="${String(messageId)}"]`)
}

function clearJumpHighlight() {
  if (_jumpHighlightTimer) {
    clearTimeout(_jumpHighlightTimer)
    _jumpHighlightTimer = null
  }
  highlightedMessageId.value = ''
}

function setJumpHighlight(messageId) {
  const targetId = String(messageId || '').trim()
  if (!targetId) return
  clearJumpHighlight()
  highlightedMessageId.value = targetId
  _jumpHighlightTimer = setTimeout(() => {
    if (highlightedMessageId.value === targetId) {
      highlightedMessageId.value = ''
    }
    _jumpHighlightTimer = null
  }, 2200)
}

async function scrollToMessageById(messageId) {
  const targetId = String(messageId || '').trim()
  if (!targetId) return false

  autoScrollEnabled = false

  let targetEl = findMessageRowElement(targetId)
  let loadAttempt = 0

  while (!targetEl && chatStore.hasMore && loadAttempt < 20) {
    const previousCount = chatStore.messages.length
    await chatStore.fetchOlderMessages()
    await nextTick()
    if (chatStore.messages.length === previousCount) break
    targetEl = findMessageRowElement(targetId)
    loadAttempt += 1
  }

  if (!targetEl) return false

  await nextTick()
  if (typeof requestAnimationFrame === 'function') {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  }

  targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' })
  setJumpHighlight(targetId)
  return true
}

async function handleReplyQuoteClick(replyTo) {
  const targetId = replyTo?.id
  if (!targetId) return
  await scrollToMessageById(targetId)
}

function handleScroll() {
  const el = messageListRef.value; if (!el) return
  autoScrollEnabled = el.scrollHeight - el.scrollTop - el.clientHeight < 60
}

watch(() => chatStore.messages.length, async () => {
  if (autoScrollEnabled) {
    await scrollToBottomAfterRender()
  }
})

onMounted(async () => {
  chatStore.setChatViewActive(true)
  if (chatStore.joined && chatStore.messages.length > 0) {
    autoScrollEnabled = true
    await scrollToBottomAfterRender()
  }
})
onUnmounted(() => {
  chatStore.setChatViewActive(false)
  if (_avatarLpTimer) clearTimeout(_avatarLpTimer)
  if (_bubbleLpTimer) clearTimeout(_bubbleLpTimer)
  clearJumpHighlight()
})
</script>

<style scoped>
.social-chat-panel { display: flex; flex-direction: column; height: 100%; min-height: 0; font-family: "Noto Serif SC", serif; color: var(--gs-text-main, #3b4354); position: relative; }

/* 设置面板 */
.chat-settings-panel {
  margin: 10px 10px 0;
  border: 1px solid rgba(212, 168, 83, 0.22);
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(253, 251, 247, 0.98), rgba(246, 241, 232, 0.98));
  box-shadow: 0 8px 20px rgba(59, 67, 84, 0.08);
  overflow: hidden;
}

.chat-settings-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-bottom: 1px solid rgba(212, 168, 83, 0.14);
  background: rgba(212, 168, 83, 0.06);
}

.chat-settings-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--gs-gold-dark, #a87f2e);
}

.chat-settings-close {
  width: 28px;
  height: 28px;
  border: 1px solid rgba(224, 216, 200, 0.9);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.85);
  color: var(--gs-text-sub, #7a8290);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.chat-settings-close:hover {
  color: var(--gs-text-main, #3b4354);
  border-color: rgba(212, 168, 83, 0.4);
  background: #fff;
}

.chat-settings-body {
  padding: 12px;
}

.chat-settings-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.55);
  border: 1px solid rgba(224, 216, 200, 0.7);
}

.chat-settings-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

.chat-settings-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--gs-text-main, #3b4354);
}

.chat-settings-desc {
  font-size: 11px;
  line-height: 1.5;
  color: var(--gs-text-sub, #7a8290);
}

.chat-toggle-switch {
  width: 42px;
  height: 24px;
  border: 1px solid rgba(224, 216, 200, 0.9);
  border-radius: 999px;
  background: #d8d1c5;
  position: relative;
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
  padding: 0;
}

.chat-toggle-switch.on {
  background: var(--gs-gold, #d4a853);
  border-color: rgba(212, 168, 83, 0.8);
}

.chat-toggle-knob {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  position: absolute;
  top: 2px;
  left: 2px;
  transition: transform 0.2s;
  box-shadow: 0 1px 4px rgba(0,0,0,0.2);
}

.chat-toggle-switch.on .chat-toggle-knob {
  transform: translateX(18px);
}

.chat-loading, .chat-error, .chat-empty, .chat-not-joined {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 10px; padding: 32px 16px; text-align: center; color: var(--gs-text-sub, #7a8290); font-size: 14px;
}
.chat-loading i, .chat-error-icon i, .chat-empty-icon i, .chat-not-joined-icon i { font-size: 28px; color: var(--gs-gold, #d4a853); }
.chat-error-icon i { color: var(--tone-error, #cc665a); }
.chat-empty-hint, .chat-not-joined-hint { font-size: 12px; color: var(--gs-text-sub, #7a8290); opacity: 0.7; }
.chat-retry-btn, .chat-join-btn {
  margin-top: 8px; padding: 8px 20px; border: 1px solid var(--gs-gold, #d4a853); border-radius: 6px;
  background: transparent; color: var(--gs-gold-dark, #a87f2e); font-family: inherit; font-size: 13px; cursor: pointer; transition: background 0.2s, color 0.2s;
}
.chat-retry-btn:hover, .chat-join-btn:hover { background: var(--gs-gold, #d4a853); color: #fff; }

.chat-message-list {
  flex: 1; min-height: 0; overflow-y: auto; overflow-x: clip; padding: 12px 10px; display: flex; flex-direction: column; gap: 14px;
  scrollbar-width: thin; scrollbar-color: var(--gs-border, #e0d8c8) transparent; background: rgba(245, 241, 235, 0.3);
}
/* 防止赠礼卡装饰物（玫瑰/面具/链条/box-shadow）+ 整卡漂浮动画
   在父容器极窄时反复触发横向滚动条闪烁 */
@supports not (overflow-x: clip) {
  .chat-message-list { overflow-x: hidden; }
}

.chat-load-more { text-align: center; padding: 6px 0; }
.chat-load-more-btn { border: none; background: transparent; color: var(--gs-gold, #d4a853); font-size: 12px; cursor: pointer; font-family: inherit; }
.chat-load-more-btn:hover { text-decoration: underline; }
.chat-loading-more-text { font-size: 12px; color: var(--gs-text-sub, #7a8290); }

.chat-msg-row { display: flex; align-items: flex-start; gap: 8px; max-width: 100%; min-width: 0; }
.chat-msg-row-self { flex-direction: row-reverse; }

.chat-avatar-col { display: flex; flex-direction: column; align-items: center; gap: 3px; flex-shrink: 0; width: 42px; }
.chat-avatar {
  width: 38px; height: 38px; border-radius: 10px; color: #fff; font-size: 16px; font-weight: 700;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0; user-select: none;
  text-shadow: 0 1px 2px rgba(0,0,0,0.15); transition: transform 0.15s ease; cursor: pointer; touch-action: none;
}
.chat-avatar:hover { transform: scale(1.08); }
.chat-avatar-uid { font-size: 9px; color: var(--gs-text-sub, #7a8290); opacity: 0.6; white-space: nowrap; text-align: center; max-width: 42px; overflow: hidden; text-overflow: ellipsis; line-height: 1; }

.chat-bubble-wrap { display: flex; flex-direction: column; max-width: calc(100% - 60px); min-width: 0; }
.chat-bubble-meta { display: flex; align-items: baseline; gap: 5px; flex-wrap: wrap; margin-bottom: 3px; padding-left: 4px; }
.chat-bubble-meta-self { flex-direction: row-reverse; padding-left: 0; padding-right: 4px; }
.chat-msg-name { font-weight: 600; font-size: 12px; color: var(--gs-text-sub, #7a8290); }
.chat-msg-badge { font-size: 10px; padding: 1px 4px; border-radius: 3px; background: var(--tone-info-bg, rgba(106, 130, 163, 0.08)); color: var(--tone-info, #6a82a3); white-space: nowrap; }
.chat-msg-badge.rank { background: var(--tone-success-bg, rgba(103, 166, 114, 0.08)); color: var(--tone-success, #67a672); }
.chat-msg-time { font-size: 10px; color: var(--gs-text-sub, #7a8290); opacity: 0.6; white-space: nowrap; }

/* 引用块 */
.chat-reply-quote {
  display: flex; align-items: center; gap: 4px; padding: 4px 8px; margin-bottom: 2px;
  border-left: 2px solid var(--gs-gold, #d4a853); border-radius: 0 4px 4px 0;
  background: rgba(212, 168, 83, 0.06); font-size: 11px; color: var(--gs-text-sub, #7a8290); max-width: 100%; overflow: hidden;
}
.chat-reply-quote-clickable {
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
}
.chat-reply-quote-clickable:hover {
  background: rgba(212, 168, 83, 0.12);
  border-left-color: rgba(212, 168, 83, 0.85);
  transform: translateY(-1px);
}
.chat-reply-quote-clickable:focus-visible {
  outline: 2px solid rgba(212, 168, 83, 0.45);
  outline-offset: 2px;
}
.chat-reply-icon { color: var(--gs-gold, #d4a853); font-size: 10px; flex-shrink: 0; }
.chat-reply-name { font-weight: 600; color: var(--gs-gold-dark, #a87f2e); flex-shrink: 0; }
.chat-reply-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.chat-msg-row-highlight .chat-bubble,
.chat-msg-row-highlight .chat-gift-card {
  animation: chat-jump-highlight 1.9s ease;
}

.chat-msg-row-highlight .chat-reply-quote {
  background: rgba(212, 168, 83, 0.12);
  border-left-color: rgba(212, 168, 83, 0.85);
}

@keyframes chat-jump-highlight {
  0% {
    box-shadow: 0 0 0 0 rgba(212, 168, 83, 0);
    transform: translateY(0);
  }
  20% {
    box-shadow: 0 0 0 2px rgba(212, 168, 83, 0.42), 0 10px 24px rgba(212, 168, 83, 0.18);
    transform: translateY(-1px);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(212, 168, 83, 0);
    transform: translateY(0);
  }
}

.chat-bubble {
  position: relative; padding: 8px 12px; border-radius: 0 10px 10px 10px; background: #fff;
  border: 1px solid var(--gs-border, #e0d8c8); font-size: 13.5px; line-height: 1.55;
  word-break: break-all; overflow-wrap: anywhere; color: var(--gs-text-main, #3b4354); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  cursor: pointer; touch-action: pan-y;
  -webkit-user-select: none; user-select: none;
}
.chat-bubble::before { content: ''; position: absolute; top: 0; left: -6px; width: 0; height: 0; border-style: solid; border-width: 0 6px 8px 0; border-color: transparent var(--gs-border, #e0d8c8) transparent transparent; }
.chat-bubble::after { content: ''; position: absolute; top: 1px; left: -4.5px; width: 0; height: 0; border-style: solid; border-width: 0 5px 7px 0; border-color: transparent #fff transparent transparent; }
.chat-bubble-self { border-radius: 10px 0 10px 10px; background: rgba(212, 168, 83, 0.12); border-color: rgba(212, 168, 83, 0.3); }
.chat-bubble-self::before { left: auto; right: -6px; border-width: 0 0 8px 6px; border-color: transparent transparent transparent rgba(212, 168, 83, 0.3); }
.chat-bubble-self::after { left: auto; right: -4.5px; border-width: 0 0 7px 5px; border-color: transparent transparent transparent rgba(212, 168, 83, 0.12); }

/* ╔════════════════════════════════════════════════════════════════╗
   ║  P5R · CALLING CARD · 怪盗团预告状·圆润豪华塔罗式赠礼卡        ║
   ║  设计：流体圆润底卡 + 火焰锯齿 + 链条吊坠 + 蝴蝶面具 +         ║
   ║       塔罗罗马数字 + 扑克花色 + 跑马灯预告状 + 玫瑰角饰        ║
   ╚════════════════════════════════════════════════════════════════╝ */
.chat-gift-card.p5r-calling-card {
  /* —— 主题颜色变量 —— */
  --p5r-main: #E52E5C;       /* 主色（怪盗红）*/
  --p5r-main-deep: #A41840;  /* 主色深 */
  --p5r-sec: #FFD93D;        /* 次色（金）*/
  --p5r-sec-deep: #E8A800;   /* 金深 */
  --p5r-bg: #FFF6E8;         /* 米卡底色 */
  --p5r-bg-deep: #F2D8B0;    /* 米卡底深 */
  --p5r-ink: #1a0e08;        /* 漆黑墨 */
  --p5r-cream: #FFFAF0;      /* 奶油白 */
  --p5r-radius: 36px;        /* 圆润大圆角 */

  position: relative;
  border-radius: var(--p5r-radius) 22px var(--p5r-radius) 22px;
  border: 3px solid var(--p5r-ink);
  background:
    radial-gradient(ellipse at top right, var(--p5r-bg) 0%, var(--p5r-bg-deep) 75%, color-mix(in srgb, var(--p5r-bg-deep) 60%, var(--p5r-main) 40%) 100%);
  /* 改为 visible 是为了让玫瑰/面具/链条等装饰可以溢出，但通过父级 overflow-x:clip 兜底 */
  overflow: visible;
  min-width: 300px;
  max-width: 350px;
  padding: 0;
  margin: 22px 8px 32px 0;
  font-family: 'Arial Black', 'Impact', 'Noto Sans SC', sans-serif;
  color: var(--p5r-ink);
  box-shadow:
    0 0 0 3px var(--p5r-bg),
    6px 6px 0 var(--p5r-ink),
    11px 11px 0 var(--p5r-sec),
    18px 18px 32px rgba(229, 46, 92, 0.28),
    inset 0 0 0 1px rgba(229, 46, 92, 0.1);
  isolation: isolate;
  transform: rotate(-0.3deg);              /* 静态轻微歪斜，取代漂浮动画 */
  transition:
    transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1),
    box-shadow 0.45s cubic-bezier(0.34, 1.56, 0.64, 1),
    filter 0.3s ease;
  /* 性能优化：让屏幕外的赠礼卡跳过渲染、动画与子树合成 */
  content-visibility: auto;
  contain-intrinsic-size: 480px 360px;
  contain: layout paint style;
}

/* p5r-card-float 整卡漂浮动画曾在每帧改变卡片位置，
   叠加 box-shadow 偏移与装饰负偏移会反复触发父级横向滚动条
   闪烁；在静态轻微旋转的基础上交给 hover 提供动感即可 */

/* —— 主题切换 —— */
.chat-gift-card.p5r-calling-card.p5r-theme-item {
  --p5r-main: #E52E5C;
  --p5r-main-deep: #A41840;
  --p5r-sec: #FFD93D;
  --p5r-sec-deep: #E8A800;
  --p5r-bg: #FFF1DC;
  --p5r-bg-deep: #F4D6A8;
  border-radius: var(--p5r-radius) 22px var(--p5r-radius) 22px;
}
.chat-gift-card.p5r-calling-card.p5r-theme-talent {
  --p5r-main: #7B2CC9;
  --p5r-main-deep: #4B1980;
  --p5r-sec: #FFD93D;
  --p5r-sec-deep: #E8A800;
  --p5r-bg: #F1E4FB;
  --p5r-bg-deep: #D6BAEE;
  border-radius: 22px var(--p5r-radius) 22px var(--p5r-radius);
}
.chat-gift-card.p5r-calling-card.p5r-theme-skill {
  --p5r-main: #1296F0;
  --p5r-main-deep: #0A5DA0;
  --p5r-sec: #FFD93D;
  --p5r-sec-deep: #E8A800;
  --p5r-bg: #E4F1FB;
  --p5r-bg-deep: #ADCFEF;
  border-radius: var(--p5r-radius);
}
.chat-gift-card.p5r-calling-card.p5r-theme-npc {
  --p5r-main: #FF4D8A;
  --p5r-main-deep: #B6275B;
  --p5r-sec: #43E2C2;
  --p5r-sec-deep: #18A088;
  --p5r-bg: #FFE6EC;
  --p5r-bg-deep: #FAB8C8;
  border-radius: var(--p5r-radius) 22px;
}

.chat-gift-card.p5r-calling-card:hover {
  transform: translateY(-5px) rotate(0.6deg) scale(1.015);
  box-shadow:
    0 0 0 3px var(--p5r-cream),
    8px 8px 0 var(--p5r-ink),
    14px 14px 0 var(--p5r-sec),
    24px 24px 44px rgba(229, 46, 92, 0.36),
    inset 0 0 0 1px var(--p5r-main);
}

.chat-gift-card.p5r-calling-card.gift-card-own { opacity: 0.9; filter: saturate(0.8) brightness(0.96); }
.chat-gift-card.p5r-calling-card.gift-card-claimed { filter: saturate(1.05); }
.chat-gift-card.p5r-calling-card.gift-card-locked { opacity: 0.85; filter: grayscale(35%); }

/* —— ① 装饰背景层 —— */
.p5r-calling-card .p5r-bg-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;
  border-radius: inherit;
}

.p5r-calling-card .p5r-blob {
  position: absolute;
  border-radius: 50%;
  /* 移除 mix-blend-mode + blur 以降低合成开销，
     用半透明叠色呈现近似的色块效果 */
  opacity: 0.45;
  animation: p5r-blob-morph 14s ease-in-out infinite;
}
.p5r-calling-card .blob-1 {
  width: 220px; height: 220px;
  top: -90px; right: -70px;
  background: radial-gradient(circle at 30% 30%, var(--p5r-main) 0%, transparent 70%);
  opacity: 0.55;
  border-radius: 58% 42% 50% 50% / 50% 50% 50% 50%;
}
.p5r-calling-card .blob-2 {
  width: 150px; height: 150px;
  bottom: -50px; left: -40px;
  background: radial-gradient(circle at 70% 30%, var(--p5r-sec) 0%, transparent 65%);
  opacity: 0.6;
  border-radius: 30% 70% 70% 30% / 30% 30% 70% 70%;
  animation-delay: -4s;
}
.p5r-calling-card .blob-3 {
  width: 100px; height: 100px;
  top: 55%; left: 28%;
  background: radial-gradient(circle, var(--p5r-main-deep) 0%, transparent 70%);
  opacity: 0.18;
  animation-delay: -8s;
}
@keyframes p5r-blob-morph {
  0%, 100% { border-radius: 58% 42% 50% 50% / 50% 50% 50% 50%; transform: translate(0, 0) rotate(0); }
  33% { border-radius: 30% 70% 70% 30% / 30% 30% 70% 70%; transform: translate(6px, -4px) rotate(8deg); }
  66% { border-radius: 70% 30% 40% 60% / 60% 30% 70% 40%; transform: translate(-4px, 6px) rotate(-6deg); }
}

/* 放射线 —— 静态版（移除 30s 旋转动画与遮罩，避免 conic-gradient 在每帧重绘） */
.p5r-calling-card .p5r-rays {
  position: absolute;
  width: 280px; height: 280px;
  top: -60px; right: -90px;
  background:
    repeating-conic-gradient(
      from 0deg at 50% 50%,
      var(--p5r-main) 0deg 4deg,
      transparent 4deg 22deg
    );
  opacity: 0.1;
  border-radius: 50%;
  -webkit-mask-image: radial-gradient(circle, #000 35%, transparent 75%);
          mask-image: radial-gradient(circle, #000 35%, transparent 75%);
}

/* 网点 */
.p5r-calling-card .p5r-dots {
  position: absolute; inset: 0;
  background-image: radial-gradient(var(--p5r-ink) 1.4px, transparent 1.5px);
  background-size: 14px 14px;
  background-position: 4px 4px;
  opacity: 0.07;
}

/* 网格直线（极淡） */
.p5r-calling-card .p5r-grid-lines {
  position: absolute; inset: 0;
  background-image:
    linear-gradient(0deg, transparent 49.5%, var(--p5r-ink) 50%, transparent 50.5%),
    linear-gradient(90deg, transparent 49.5%, var(--p5r-ink) 50%, transparent 50.5%);
  background-size: 80px 80px;
  opacity: 0.04;
}

/* 巨型花色水印 */
.p5r-calling-card .p5r-suit-watermark {
  position: absolute;
  bottom: -36px; left: -22px;
  font-size: 240px;
  font-weight: 900;
  color: var(--p5r-main);
  opacity: 0.07;
  line-height: 1;
  pointer-events: none;
  font-family: 'Arial Black', sans-serif;
  transform: rotate(-12deg);
  text-shadow: 4px 4px 0 var(--p5r-ink);
}

/* 月光高光（左上） —— 移除 blur filter，渐变本身已经柔和 */
.p5r-calling-card .p5r-moonlight {
  position: absolute;
  width: 130px; height: 130px;
  top: -30px; left: -30px;
  background: radial-gradient(circle, rgba(255,255,255,0.8) 0%, transparent 65%);
  opacity: 0.7;
  pointer-events: none;
}

/* —— ② 火焰锯齿边 —— */
.p5r-calling-card .p5r-flame {
  position: absolute;
  left: -2px; right: -2px;
  width: calc(100% + 4px);
  height: 22px;
  fill: var(--p5r-ink);
  z-index: 1;
  pointer-events: none;
  filter: drop-shadow(0 2px 0 var(--p5r-main-deep));
}
.p5r-calling-card .p5r-flame-top {
  top: -3px;
  border-top-left-radius: var(--p5r-radius);
  border-top-right-radius: 22px;
  overflow: hidden;
}
.p5r-calling-card .p5r-flame-bottom {
  bottom: -3px;
  transform: scaleY(-1);
  border-top-left-radius: 22px;
  border-top-right-radius: var(--p5r-radius);
  overflow: hidden;
}

/* —— ③ 链条装饰 —— */
.p5r-calling-card .p5r-chain {
  position: absolute;
  top: -10px;
  width: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  z-index: 6;
  pointer-events: none;
}
.p5r-calling-card .p5r-chain-left { left: 8%; }
.p5r-calling-card .p5r-chain-right { right: 14%; }

.p5r-calling-card .chain-link {
  width: 12px;
  height: 8px;
  border: 2px solid var(--p5r-ink);
  border-radius: 50%;
  background: linear-gradient(135deg, var(--p5r-sec), var(--p5r-sec-deep));
  box-shadow:
    inset 1px 1px 0 rgba(255,255,255,0.5),
    1px 1px 0 var(--p5r-ink);
  /* 改为整组链条由父元素一次性轻摆，单链节静态，节省 8 个独立动画 */
}
.p5r-calling-card .chain-link:nth-child(even) {
  width: 8px;
  height: 11px;
}
.p5r-calling-card .p5r-chain {
  animation: p5r-chain-sway 3.2s ease-in-out infinite;
  transform-origin: 50% 0;
}
.p5r-calling-card .p5r-chain-right { animation-delay: -1.6s; }

@keyframes p5r-chain-sway {
  0%, 100% { transform: rotate(-3deg); }
  50% { transform: rotate(3deg); }
}

/* —— ④ 蝴蝶面具徽章 —— */
.p5r-calling-card .p5r-mask {
  position: absolute;
  top: -22px;
  right: -8px;
  width: 82px;
  height: 56px;
  z-index: 7;
  pointer-events: none;
  filter: drop-shadow(2.5px 2.5px 0 var(--p5r-ink));
  transform: rotate(-10deg);
  /* 取消 4.5s 的 float 动画，节省一层重绘；翅膀本身仍有微动 */
}

.p5r-calling-card .mask-aura {
  position: absolute;
  inset: -4px;
  background: radial-gradient(ellipse, var(--p5r-sec) 0%, transparent 65%);
  opacity: 0.55;
  /* 移除 blur(4px) 与 pulse 动画 —— blur+渐变缩放是非常昂贵的合成 */
}

.p5r-calling-card .mask-svg { position: relative; width: 100%; height: 100%; z-index: 1; }
.p5r-calling-card .mask-wing {
  fill: var(--p5r-main);
  stroke: var(--p5r-ink);
  stroke-width: 2.5;
  stroke-linejoin: round;
  filter: drop-shadow(inset 0 -2px 0 rgba(0,0,0,0.3));
}
/* 翅膀微动改为静态（节省两条 1.4s 高频动画 + transform-origin 触发的重排） */
.p5r-calling-card .mask-gem {
  fill: var(--p5r-sec);
  stroke: var(--p5r-ink);
  stroke-width: 2;
}
.p5r-calling-card .mask-eye {
  stroke: var(--p5r-cream);
  stroke-width: 2;
}
.p5r-calling-card .mask-dot {
  fill: var(--p5r-sec-deep);
}

/* —— ⑤ 塔罗罗马数字 —— */
.p5r-calling-card .p5r-tarot-tag {
  position: absolute;
  top: 12px;
  left: 14px;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1px;
  pointer-events: none;
  transform: rotate(-3deg);
}
.p5r-calling-card .tarot-roman {
  font-size: 28px;
  font-weight: 900;
  color: var(--p5r-ink);
  line-height: 0.85;
  text-shadow:
    1.5px 1.5px 0 var(--p5r-sec),
    3px 3px 0 var(--p5r-main);
  font-family: 'Cormorant Garamond', 'Georgia', serif;
  font-style: italic;
  letter-spacing: 0.5px;
}
.p5r-calling-card .tarot-name {
  font-size: 7.5px;
  font-weight: 900;
  letter-spacing: 1.5px;
  color: var(--p5r-main-deep);
  background: var(--p5r-cream);
  border: 1.5px solid var(--p5r-ink);
  padding: 1.5px 5px;
  border-radius: 8px;
  margin-top: 2px;
  box-shadow: 1.5px 1.5px 0 var(--p5r-ink);
}

/* —— ⑥ 顶部预告状跑马灯 —— */
.p5r-calling-card .p5r-banner {
  position: absolute;
  top: 18px;
  left: 80px;
  right: 30px;
  height: 24px;
  z-index: 5;
  pointer-events: none;
  transform: rotate(-1deg);
  border-radius: 12px;
  overflow: hidden;
  border: 2px solid var(--p5r-ink);
  box-shadow: 2px 2px 0 var(--p5r-ink), 4px 4px 0 var(--p5r-sec);
}
.p5r-calling-card .p5r-banner .banner-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, var(--p5r-ink) 0%, var(--p5r-main-deep) 50%, var(--p5r-ink) 100%);
}
.p5r-calling-card .banner-marquee {
  position: relative;
  height: 100%;
  display: flex;
  align-items: center;
  overflow: hidden;
  mask-image: linear-gradient(90deg, transparent 0, #000 8%, #000 92%, transparent 100%);
}
.p5r-calling-card .marquee-track {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
  animation: p5r-marquee 14s linear infinite;
  padding-left: 100%;
  will-change: transform;
}
.p5r-calling-card .mt-item {
  font-size: 9px;
  font-weight: 900;
  letter-spacing: 1.5px;
  color: var(--p5r-cream);
  text-shadow: 1px 1px 0 rgba(0,0,0,0.7);
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.p5r-calling-card .mt-item i { color: var(--p5r-sec); font-size: 8px; }
.p5r-calling-card .mt-sep {
  color: var(--p5r-sec);
  font-size: 7px;
  text-shadow: 1px 1px 0 rgba(0,0,0,0.6);
}
@keyframes p5r-marquee {
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}

/* —— ⑦ 散落贴纸 —— */
.p5r-calling-card .p5r-stickers {
  position: absolute; inset: 0;
  pointer-events: none;
  z-index: 4;
}
.p5r-calling-card .sticker {
  position: absolute;
  width: 22px; height: 22px;
  display: flex; align-items: center; justify-content: center;
  background: var(--p5r-cream);
  border: 2px solid var(--p5r-ink);
  border-radius: 50%;
  box-shadow: 1.5px 1.5px 0 var(--p5r-ink);
  font-size: 10px;
}
/* 散落贴纸：改为全部静态，仅心形保留一条心跳动画作为视觉锚点
   原本 4 条独立无限动画 + filter:brightness 重绘，开销过大 */
.p5r-calling-card .s-eye {
  top: 88px; left: -10px;
  color: var(--p5r-main);
  transform: rotate(-12deg);
}
.p5r-calling-card .s-bolt {
  top: 130px; right: -8px;
  color: var(--p5r-sec-deep);
  background: var(--p5r-sec);
  transform: rotate(15deg);
}
.p5r-calling-card .s-fire {
  bottom: 110px; left: -12px;
  color: #FF6B35;
  transform: rotate(-8deg);
  width: 26px; height: 26px;
  font-size: 12px;
}
.p5r-calling-card .s-star {
  bottom: 60px; right: -10px;
  color: var(--p5r-sec-deep);
  background: var(--p5r-sec);
  transform: rotate(20deg);
  font-size: 8px;
}
.p5r-calling-card .s-heart {
  top: 165px; left: 36%;
  color: var(--p5r-main);
  font-size: 14px;
  font-weight: 900;
  width: 26px; height: 26px;
  transform: rotate(-15deg);
  background: var(--p5r-sec);
  animation: p5r-sticker-heartbeat 1.8s ease-in-out infinite;
}

@keyframes p5r-sticker-heartbeat {
  0%, 100% { transform: rotate(-15deg) scale(1); }
  30% { transform: rotate(-15deg) scale(1.15); }
  60% { transform: rotate(-15deg) scale(1); }
}

/* —— ⑧ 类型胶囊贴纸 —— */
.p5r-calling-card .p5r-type-pill {
  position: absolute;
  top: 50px;
  left: -10px;
  z-index: 6;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: linear-gradient(135deg, var(--p5r-main) 0%, var(--p5r-main-deep) 100%);
  color: var(--p5r-cream);
  border: 2.5px solid var(--p5r-ink);
  border-radius: 18px;
  padding: 5px 12px 5px 8px;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 1px;
  transform: rotate(-7deg);
  box-shadow:
    2.5px 2.5px 0 var(--p5r-ink),
    4.5px 4.5px 0 var(--p5r-sec);
  text-shadow: 1px 1px 0 rgba(0,0,0,0.4);
  font-family: 'Noto Sans SC', sans-serif;
}
.p5r-calling-card .pill-suit {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px; height: 18px;
  background: var(--p5r-sec);
  color: var(--p5r-ink);
  border: 2px solid var(--p5r-ink);
  border-radius: 50%;
  font-size: 11px;
  font-weight: 900;
  text-shadow: none;
}
.p5r-calling-card .p5r-type-pill i { font-size: 10px; color: var(--p5r-sec); }

/* —— ⑨ 主内容区 —— */
.p5r-calling-card .p5r-content {
  position: relative;
  z-index: 3;
  padding: 56px 18px 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

/* —— 物品名 3D 卡 —— */
.p5r-calling-card .p5r-item-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  background:
    linear-gradient(135deg, var(--p5r-cream) 0%, var(--p5r-bg) 100%);
  border: 2.5px solid var(--p5r-ink);
  border-radius: 22px 14px 22px 14px;
  box-shadow:
    inset 0 -3px 0 rgba(0,0,0,0.08),
    inset 0 2px 0 rgba(255,255,255,0.6),
    3px 3px 0 var(--p5r-ink),
    5px 5px 0 var(--p5r-main);
  position: relative;
  overflow: hidden;
}
.p5r-calling-card .p5r-item-card::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 20% 0%, rgba(255,255,255,0.6) 0%, transparent 50%);
  pointer-events: none;
}

.p5r-calling-card .item-icon-3d {
  position: relative;
  flex-shrink: 0;
  width: 48px; height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--p5r-cream);
  font-size: 20px;
  transform: rotate(-5deg);
  transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.p5r-calling-card:hover .item-icon-3d { transform: rotate(8deg) scale(1.08); }

.p5r-calling-card .icon-bg-shape {
  position: absolute; inset: 0;
  background: linear-gradient(135deg, var(--p5r-main) 0%, var(--p5r-main-deep) 100%);
  border: 2.5px solid var(--p5r-ink);
  border-radius: 16px;
  box-shadow:
    inset 0 -3px 0 rgba(0,0,0,0.25),
    inset 0 2px 0 rgba(255,255,255,0.3),
    2.5px 2.5px 0 var(--p5r-ink);
  z-index: 0;
}
.p5r-calling-card .icon-glow-ring {
  position: absolute; inset: -4px;
  border: 2px dashed var(--p5r-sec);
  border-radius: 18px;
  opacity: 0.7;
  animation: p5r-icon-ring-spin 8s linear infinite;
  z-index: 0;
}
@keyframes p5r-icon-ring-spin { to { transform: rotate(360deg); } }
.p5r-calling-card .item-icon-3d i {
  position: relative;
  z-index: 2;
  text-shadow: 1.5px 1.5px 0 rgba(0,0,0,0.5);
  filter: drop-shadow(0 0 4px var(--p5r-sec));
}
.p5r-calling-card .icon-shine {
  position: absolute;
  top: 4px; left: 4px;
  width: 14px; height: 5px;
  background: rgba(255,255,255,0.6);
  border-radius: 50%;
  z-index: 3;
  filter: blur(0.5px);
}

.p5r-calling-card .item-name-block {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
  position: relative;
  z-index: 1;
}
.p5r-calling-card .item-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 8.5px;
  font-weight: 900;
  letter-spacing: 1.4px;
  color: var(--p5r-main-deep);
  font-family: 'Noto Sans SC', sans-serif;
  text-transform: uppercase;
}
.p5r-calling-card .item-tag i { color: var(--p5r-sec-deep); font-size: 8px; }
.p5r-calling-card .item-name-text {
  font-size: 17px;
  font-weight: 900;
  color: var(--p5r-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: 'Noto Serif SC', 'Arial Black', sans-serif;
  letter-spacing: 0.5px;
  text-shadow: 1px 1px 0 rgba(255,255,255,0.6);
}
.p5r-calling-card .item-underline-wave {
  width: 100%;
  height: 8px;
  margin-top: 1px;
  color: var(--p5r-main);
  opacity: 0.85;
}

/* —— 心形/花色分隔器 —— */
.p5r-calling-card .p5r-divider {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 6px;
}
.p5r-calling-card .div-line {
  flex: 1;
  height: 0;
  border-top: 2.5px dashed var(--p5r-ink);
  opacity: 0.5;
}
.p5r-calling-card .div-bead {
  width: 6px; height: 6px;
  border-radius: 50%;
  background: var(--p5r-ink);
  flex-shrink: 0;
}
.p5r-calling-card .div-icon {
  font-size: 16px;
  font-weight: 900;
  color: var(--p5r-main);
  text-shadow:
    1px 1px 0 var(--p5r-ink),
    -1px -1px 0 var(--p5r-cream);
  flex-shrink: 0;
  /* 移除 div-icon 跳动动画，已经有玫瑰旋转/链条摆动等其它动效 */
}

/* —— FROM / TO 玩家 —— */
.p5r-calling-card .p5r-players {
  display: flex;
  align-items: stretch;
  gap: 6px;
  background: var(--p5r-cream);
  border: 2.5px solid var(--p5r-ink);
  border-radius: 22px;
  padding: 10px 12px;
  box-shadow:
    inset 0 -3px 0 rgba(0,0,0,0.08),
    3px 3px 0 var(--p5r-ink);
  position: relative;
}
.p5r-calling-card .p5r-players::before {
  content: '';
  position: absolute;
  top: -4px; left: 14px; right: 14px;
  height: 4px;
  border-radius: 4px 4px 0 0;
  background: linear-gradient(90deg, var(--p5r-main), var(--p5r-sec), var(--p5r-main));
}

.p5r-calling-card .player-block {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 0;
}
.p5r-calling-card .player-frame {
  position: relative;
  width: 36px; height: 36px;
  border: 2px solid var(--p5r-ink);
  border-radius: 14px;
  background: linear-gradient(135deg, var(--p5r-bg) 0%, var(--p5r-bg-deep) 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--p5r-main-deep);
  font-size: 14px;
  box-shadow: inset 0 0 0 1.5px var(--p5r-cream), inset 0 -2px 0 rgba(0,0,0,0.1);
  flex-shrink: 0;
}
.p5r-calling-card .from-block .player-frame { transform: rotate(-3deg); }
.p5r-calling-card .to-block .player-frame { transform: rotate(3deg); color: var(--p5r-sec-deep); }
.p5r-calling-card .frame-corner {
  position: absolute;
  width: 5px; height: 5px;
  background: var(--p5r-main);
  border: 1.5px solid var(--p5r-ink);
}
.p5r-calling-card .frame-corner.tl { top: -3px; left: -3px; border-radius: 3px 0 0 0; }
.p5r-calling-card .frame-corner.tr { top: -3px; right: -3px; border-radius: 0 3px 0 0; }
.p5r-calling-card .frame-corner.bl { bottom: -3px; left: -3px; border-radius: 0 0 0 3px; }
.p5r-calling-card .frame-corner.br { bottom: -3px; right: -3px; border-radius: 0 0 3px 0; }

.p5r-calling-card .player-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  min-width: 0;
  width: 100%;
}
.p5r-calling-card .player-label {
  font-size: 7.5px;
  font-weight: 900;
  letter-spacing: 1px;
  color: var(--p5r-main-deep);
  background: var(--p5r-bg);
  border: 1.5px solid var(--p5r-ink);
  padding: 1px 5px;
  border-radius: 6px;
  white-space: nowrap;
}
.p5r-calling-card .to-block .player-label {
  color: var(--p5r-sec-deep);
  background: color-mix(in srgb, var(--p5r-sec) 30%, var(--p5r-cream));
}
.p5r-calling-card .player-name {
  font-size: 11.5px;
  font-weight: 900;
  color: var(--p5r-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
  font-family: 'Noto Sans SC', sans-serif;
  text-align: center;
}

/* —— 中间箭头 —— */
.p5r-calling-card .p5r-arrow {
  position: relative;
  flex-shrink: 0;
  width: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--p5r-main);
}
.p5r-calling-card .arrow-svg {
  width: 100%; height: 28px;
  /* arrow-dash 改为非每帧重绘的虚线滚动：保留动画但减小幅度 */
  animation: p5r-arrow-dash 2s linear infinite;
}
@keyframes p5r-arrow-dash {
  0% { stroke-dashoffset: 0; }
  100% { stroke-dashoffset: -14; }
}
.p5r-calling-card .arrow-plane {
  position: absolute;
  font-size: 11px;
  color: var(--p5r-main);
  text-shadow: 1px 1px 0 var(--p5r-ink);
  /* 去掉 filter:drop-shadow，纸飞机本体已经有 text-shadow */
  animation: p5r-arrow-plane-fly 2.6s ease-in-out infinite;
}
@keyframes p5r-arrow-plane-fly {
  0%, 100% { transform: translateX(-10px) translateY(-6px) rotate(-12deg); }
  50% { transform: translateX(10px) translateY(-8px) rotate(2deg); }
}

/* —— 状态/按钮行 —— */
.p5r-calling-card .p5r-action-row {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  padding-top: 4px;
  margin-bottom: 8px;
}

/* 状态徽章 */
.p5r-calling-card .p5r-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 900;
  letter-spacing: 0.8px;
  padding: 8px 16px;
  border: 2.5px solid var(--p5r-ink);
  border-radius: 22px;
  background: var(--p5r-cream);
  color: var(--p5r-ink);
  font-family: 'Noto Sans SC', sans-serif;
  transform: rotate(-2deg);
  box-shadow:
    inset 0 -2px 0 rgba(0,0,0,0.1),
    2.5px 2.5px 0 var(--p5r-ink),
    4.5px 4.5px 0 var(--p5r-sec);
}
.p5r-calling-card .status-claimed {
  background: linear-gradient(135deg, var(--p5r-main) 0%, var(--p5r-main-deep) 100%);
  color: var(--p5r-cream);
  text-shadow: 1px 1px 0 rgba(0,0,0,0.4);
}
.p5r-calling-card .status-claimed i { color: var(--p5r-sec); font-size: 13px; }
.p5r-calling-card .status-own {
  background: var(--p5r-ink);
  color: var(--p5r-sec);
}
.p5r-calling-card .status-locked {
  background: #e8dac2;
  color: #5b4a2c;
  filter: saturate(0.6);
}

/* —— 领取按钮（多层立体）—— */
.p5r-calling-card .p5r-claim-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  background: transparent;
  border: none;
  padding: 0;
  cursor: pointer;
  transform: rotate(2deg);
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  font-family: 'Noto Sans SC', sans-serif;
  isolation: isolate;
}
.p5r-calling-card .p5r-claim-btn .btn-shadow {
  position: absolute;
  inset: 0;
  background: var(--p5r-sec);
  border: 2.5px solid var(--p5r-ink);
  border-radius: 22px;
  transform: translate(4px, 4px);
  z-index: 0;
}
.p5r-calling-card .p5r-claim-btn .btn-base {
  position: absolute;
  inset: 0;
  background: var(--p5r-ink);
  border-radius: 22px;
  transform: translate(2px, 2px);
  z-index: 1;
}
.p5r-calling-card .p5r-claim-btn .btn-face {
  position: relative;
  z-index: 2;
  background: linear-gradient(180deg,
    color-mix(in srgb, var(--p5r-main) 110%, white) 0%,
    var(--p5r-main) 50%,
    var(--p5r-main-deep) 100%);
  color: var(--p5r-cream);
  border: 2.5px solid var(--p5r-ink);
  border-radius: 22px;
  padding: 9px 18px;
  font-weight: 900;
  font-size: 13px;
  letter-spacing: 1px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  text-shadow: 1px 1px 0 rgba(0,0,0,0.5);
  box-shadow:
    inset 0 -3px 0 rgba(0,0,0,0.25),
    inset 0 3px 0 rgba(255,255,255,0.25);
  transition: transform 0.22s ease, filter 0.22s ease, background 0.22s ease;
}
.p5r-calling-card .p5r-claim-btn .btn-icon-l,
.p5r-calling-card .p5r-claim-btn .btn-icon-r {
  font-size: 12px;
  color: var(--p5r-sec);
  filter: drop-shadow(1px 1px 0 rgba(0,0,0,0.5));
}
/* 领取按钮的左右图标改为只在 hover 时摆动，常态静止以减少 idle 动画 */
.p5r-calling-card .p5r-claim-btn:hover:not(:disabled) .btn-icon-l { animation: p5r-claim-pulse-l 1.4s ease-in-out infinite; }
.p5r-calling-card .p5r-claim-btn:hover:not(:disabled) .btn-icon-r { animation: p5r-claim-pulse-r 1.4s ease-in-out infinite 0.4s; }
@keyframes p5r-claim-pulse-l {
  0%, 100% { transform: scale(1) rotate(0); }
  50% { transform: scale(1.25) rotate(-8deg); }
}
@keyframes p5r-claim-pulse-r {
  0%, 100% { transform: scale(1) rotate(0); }
  50% { transform: scale(1.25) rotate(12deg); }
}

.p5r-calling-card .p5r-claim-btn .btn-shimmer {
  position: absolute;
  top: 0; bottom: 0;
  left: -100%;
  width: 60%;
  background: linear-gradient(90deg,
    transparent 0%,
    rgba(255,255,255,0.55) 50%,
    transparent 100%);
  z-index: 3;
  border-radius: 22px;
  pointer-events: none;
  /* 去掉 mix-blend-mode:overlay，常态不跑 shimmer，只在 hover 触发 */
  opacity: 0;
}
.p5r-calling-card .p5r-claim-btn:hover:not(:disabled) .btn-shimmer {
  opacity: 1;
  animation: p5r-shimmer 2.6s ease-in-out infinite;
}
@keyframes p5r-shimmer {
  0% { left: -100%; }
  60% { left: 120%; }
  100% { left: 120%; }
}
.p5r-calling-card .p5r-claim-btn .btn-spark {
  position: absolute;
  top: -8px; right: -10px;
  width: 14px; height: 14px;
  background:
    radial-gradient(circle, var(--p5r-cream) 0%, transparent 70%);
  z-index: 4;
  pointer-events: none;
  border-radius: 50%;
  /* 减慢一倍频率，减少每秒重绘次数 */
  animation: p5r-spark-twinkle 3.2s ease-in-out infinite;
}
@keyframes p5r-spark-twinkle {
  0%, 100% { transform: scale(0.7); opacity: 0.5; }
  50% { transform: scale(1.3); opacity: 1; }
}

.p5r-calling-card .p5r-claim-btn:hover:not(:disabled) {
  transform: rotate(-1deg) translateY(-3px);
}
.p5r-calling-card .p5r-claim-btn:hover:not(:disabled) .btn-shadow {
  transform: translate(6px, 6px);
}
.p5r-calling-card .p5r-claim-btn:hover:not(:disabled) .btn-base {
  transform: translate(3px, 3px);
}
.p5r-calling-card .p5r-claim-btn:hover:not(:disabled) .btn-face {
  filter: brightness(1.08);
}
.p5r-calling-card .p5r-claim-btn:active:not(:disabled) {
  transform: rotate(0deg) translateY(2px);
}
.p5r-calling-card .p5r-claim-btn:active:not(:disabled) .btn-shadow,
.p5r-calling-card .p5r-claim-btn:active:not(:disabled) .btn-base {
  transform: translate(0, 0);
}
.p5r-calling-card .p5r-claim-btn:disabled {
  cursor: wait;
  opacity: 0.7;
  transform: rotate(0deg);
}

/* —— ⑪ 玫瑰角饰 —— */
.p5r-calling-card .p5r-rose {
  position: absolute;
  width: 26px; height: 26px;
  display: flex; align-items: center; justify-content: center;
  font-size: 14px;
  background: linear-gradient(135deg, var(--p5r-main) 0%, var(--p5r-main-deep) 100%);
  color: var(--p5r-sec);
  border: 2.5px solid var(--p5r-ink);
  border-radius: 50%;
  box-shadow: 1.5px 1.5px 0 var(--p5r-ink);
  z-index: 4;
  pointer-events: none;
  text-shadow: 1px 1px 0 rgba(0,0,0,0.4);
}
.p5r-calling-card .rose-tl {
  top: 36%; left: -10px;
  transform: rotate(-25deg);
  animation: p5r-rose-spin 12s linear infinite;
}
.p5r-calling-card .rose-br {
  bottom: 14%; right: -8px;
  transform: rotate(15deg);
  animation: p5r-rose-spin 12s linear infinite reverse;
}
@keyframes p5r-rose-spin {
  to { transform: rotate(360deg); }
}

/* —— ⑫ 底部跑马灯 —— */
.p5r-calling-card .p5r-running-text {
  position: relative;
  margin: 0;
  height: 22px;
  background: var(--p5r-ink);
  border-top: 2.5px solid var(--p5r-ink);
  overflow: hidden;
  border-bottom-left-radius: 22px;
  border-bottom-right-radius: var(--p5r-radius);
  display: flex;
  align-items: center;
  z-index: 2;
}
.p5r-calling-card .p5r-running-text::before,
.p5r-calling-card .p5r-running-text::after {
  content: '';
  position: absolute;
  top: 0; bottom: 0;
  width: 30px;
  z-index: 2;
  pointer-events: none;
}
.p5r-calling-card .p5r-running-text::before {
  left: 0;
  background: linear-gradient(90deg, var(--p5r-ink) 0%, transparent 100%);
}
.p5r-calling-card .p5r-running-text::after {
  right: 0;
  background: linear-gradient(-90deg, var(--p5r-ink) 0%, transparent 100%);
}
.p5r-calling-card .running-track {
  display: inline-block;
  white-space: nowrap;
  animation: p5r-running 18s linear infinite;
  padding-left: 100%;
  will-change: transform;
}
.p5r-calling-card .running-track span {
  font-size: 9.5px;
  font-weight: 900;
  letter-spacing: 2.5px;
  color: var(--p5r-sec);
  text-shadow: 1px 1px 0 rgba(0,0,0,0.6);
}
@keyframes p5r-running {
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}

/* —— 翻转：自身消息 —— */
.chat-msg-row-self .chat-gift-card.p5r-calling-card {
  border-radius: 22px var(--p5r-radius) 22px var(--p5r-radius);
  margin: 22px 0 32px 8px;
}
.chat-msg-row-self .chat-gift-card.p5r-calling-card .p5r-mask { right: auto; left: -8px; transform: rotate(12deg) scaleX(-1); }
.chat-msg-row-self .chat-gift-card.p5r-calling-card .p5r-tarot-tag { left: auto; right: 14px; align-items: flex-end; transform: rotate(3deg); }
.chat-msg-row-self .chat-gift-card.p5r-calling-card .p5r-banner { left: 30px; right: 80px; }
.chat-msg-row-self .chat-gift-card.p5r-calling-card .p5r-type-pill { left: auto; right: -10px; transform: rotate(7deg); }

/* —— 紧凑模式 —— */
@media (max-width: 360px) {
  .chat-gift-card.p5r-calling-card {
    min-width: 250px;
    max-width: 290px;
  }
  .p5r-calling-card .p5r-content { padding: 50px 14px 14px; }
  .p5r-calling-card .p5r-mask { width: 64px; height: 44px; top: -16px; }
  .p5r-calling-card .tarot-roman { font-size: 22px; }
  .p5r-calling-card .item-name-text { font-size: 14.5px; }
  .p5r-calling-card .p5r-banner { left: 64px; right: 24px; height: 22px; }
  .p5r-calling-card .player-frame { width: 30px; height: 30px; font-size: 12px; }
  .p5r-calling-card .player-name { font-size: 10.5px; }
  .p5r-calling-card .p5r-arrow { width: 38px; }
  .p5r-calling-card .p5r-suit-watermark { font-size: 180px; }
}

/* —— 性能模式：移动设备/小屏 + 触屏设备进一步削减动画 —— */
@media (max-width: 600px), (hover: none) and (pointer: coarse) {
  /* 链条改为静态 */
  .p5r-calling-card .p5r-chain { animation: none; transform: rotate(0); }
  /* 玫瑰角饰仅保留静态歪斜 */
  .p5r-calling-card .rose-tl,
  .p5r-calling-card .rose-br { animation: none; }
  /* 心形贴纸不再心跳 */
  .p5r-calling-card .s-heart { animation: none; }
  /* 装饰光圈停转 */
  .p5r-calling-card .icon-glow-ring { animation: none; }
  /* 火花和纸飞机停一停 */
  .p5r-calling-card .p5r-claim-btn .btn-spark { animation: none; opacity: 0.7; }
  .p5r-calling-card .arrow-plane { animation: none; transform: translateX(0) rotate(-6deg); }
  /* 跑马灯保留（信息核心），但放慢周期减少每秒帧重绘 */
  .p5r-calling-card .marquee-track { animation-duration: 22s; }
  .p5r-calling-card .running-track { animation-duration: 26s; }
  .p5r-calling-card .arrow-svg { animation: none; }
}

/* —— reduced motion —— */
@media (prefers-reduced-motion: reduce) {
  .chat-gift-card.p5r-calling-card,
  .p5r-calling-card .p5r-blob,
  .p5r-calling-card .p5r-rays,
  .p5r-calling-card .p5r-mask,
  .p5r-calling-card .mask-aura,
  .p5r-calling-card .mask-wing.wing-l,
  .p5r-calling-card .mask-wing.wing-r,
  .p5r-calling-card .marquee-track,
  .p5r-calling-card .running-track,
  .p5r-calling-card .chain-link,
  .p5r-calling-card .sticker,
  .p5r-calling-card .icon-glow-ring,
  .p5r-calling-card .arrow-svg,
  .p5r-calling-card .arrow-plane,
  .p5r-calling-card .div-icon,
  .p5r-calling-card .btn-icon-l,
  .p5r-calling-card .btn-icon-r,
  .p5r-calling-card .btn-shimmer,
  .p5r-calling-card .btn-spark,
  .p5r-calling-card .p5r-rose {
    animation: none !important;
  }
}

/* ╔═══════════════════════════════════════════════════════════╗
   ║   旧 P5 Deluxe 兼容层（避免类残留导致样式塌陷）            ║
   ╚═══════════════════════════════════════════════════════════╝ */
.chat-gift-card.p5-rounded-style.p5-deluxe {
  --p5-main: #E52E2D;   /* 主色 */
  --p5-sec: #F8C022;    /* 次色 */
  --p5-bg: #FFF9EE;     /* 米色卡片底 */
  --p5-bg-2: #FFF1D4;   /* 米色深 */
  --p5-ink: #1a1410;    /* 墨黑 */
  --p5-shape-br: 50%;
  --p5-radius: 32px;

  position: relative;
  border-radius: var(--p5-radius) 16px var(--p5-radius) 16px;
  border: 3px solid var(--p5-ink);
  background: var(--p5-bg);
  overflow: visible;
  min-width: 280px;
  max-width: 330px;
  box-shadow:
    5px 5px 0px var(--p5-ink),
    8px 8px 0px var(--p5-sec),
    12px 12px 22px rgba(0,0,0,0.18);
  padding: 0;
  margin: 14px 6px 22px 0;
  font-family: 'Arial Black', 'Impact', 'Noto Sans SC', sans-serif;
  color: var(--p5-ink);
  transition: transform 0.32s cubic-bezier(0.175, 0.885, 0.32, 1.275),
              box-shadow 0.32s ease;
  isolation: isolate;
}

/* 主题颜色 */
.chat-gift-card.p5-deluxe.p5-theme-item {
  --p5-main: #E52E2D;
  --p5-sec: #F8C022;
  --p5-bg: #FFF6E8;
  --p5-bg-2: #FFE8C2;
  --p5-shape-br: 58% 42% 50% 50% / 50% 50% 50% 50%;
}
.chat-gift-card.p5-deluxe.p5-theme-talent {
  --p5-main: #7E3AC1;
  --p5-sec: #00D4E0;
  --p5-bg: #F4ECFA;
  --p5-bg-2: #E6D6F2;
  --p5-shape-br: 30% 70% 70% 30% / 30% 30% 70% 70%;
  border-radius: 16px var(--p5-radius) 16px var(--p5-radius);
}
.chat-gift-card.p5-deluxe.p5-theme-skill {
  --p5-main: #0984E3;
  --p5-sec: #FFD32A;
  --p5-bg: #ECF6FF;
  --p5-bg-2: #D4E9FA;
  --p5-shape-br: 50%;
  border-radius: 24px;
}
.chat-gift-card.p5-deluxe.p5-theme-npc {
  --p5-main: #FF5783;
  --p5-sec: #1DD1A1;
  --p5-bg: #FFEFF3;
  --p5-bg-2: #FFD9E2;
  --p5-shape-br: 40% 60% 70% 30% / 40% 50% 60% 50%;
  border-radius: 36px;
}

.chat-gift-card.p5-deluxe:hover {
  transform: translateY(-3px) rotate(0.6deg);
  box-shadow:
    7px 7px 0px var(--p5-ink),
    11px 11px 0px var(--p5-sec),
    16px 16px 30px rgba(0,0,0,0.22);
}

.chat-gift-card.p5-deluxe.gift-card-own { opacity: 0.92; filter: grayscale(10%); }
.chat-gift-card.p5-deluxe.gift-card-claimed { opacity: 0.96; }
.chat-gift-card.p5-deluxe.gift-card-locked { opacity: 0.88; filter: grayscale(30%); }

/* ── 背景装饰层 ── */
.p5-deluxe .p5-bg-shapes {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;
  border-radius: inherit;
}

/* 爆炸放射线（漫画风强调）*/
.p5-deluxe .deco-burst {
  position: absolute;
  width: 220px; height: 220px;
  top: -110px; right: -80px;
  background:
    conic-gradient(from 0deg,
      var(--p5-sec) 0deg, var(--p5-sec) 12deg,
      transparent 12deg, transparent 24deg,
      var(--p5-sec) 24deg, var(--p5-sec) 36deg,
      transparent 36deg, transparent 48deg,
      var(--p5-sec) 48deg, var(--p5-sec) 60deg,
      transparent 60deg, transparent 72deg,
      var(--p5-sec) 72deg, var(--p5-sec) 84deg,
      transparent 84deg, transparent 96deg,
      var(--p5-sec) 96deg, var(--p5-sec) 108deg,
      transparent 108deg, transparent 120deg,
      var(--p5-sec) 120deg, var(--p5-sec) 132deg,
      transparent 132deg, transparent 144deg,
      var(--p5-sec) 144deg, var(--p5-sec) 156deg,
      transparent 156deg, transparent 168deg,
      var(--p5-sec) 168deg, var(--p5-sec) 180deg,
      transparent 180deg, transparent 360deg);
  opacity: 0.25;
  border-radius: 50%;
  animation: p5-burst-spin 24s linear infinite;
}
@keyframes p5-burst-spin {
  to { transform: rotate(360deg); }
}

.p5-deluxe .shape-base { position: absolute; transition: all 0.4s ease; }
.p5-deluxe .shape-1 {
  width: 160px; height: 160px;
  background: var(--p5-main);
  border-radius: var(--p5-shape-br);
  top: -50px; right: -40px;
  opacity: 0.85;
  box-shadow: inset -6px -6px 0 rgba(0,0,0,0.12);
}
.p5-deluxe .shape-2 {
  width: 110px; height: 110px;
  background: var(--p5-sec);
  border-radius: var(--p5-shape-br);
  bottom: -40px; left: -30px;
  opacity: 0.78;
}
.p5-deluxe .shape-3 {
  width: 50px; height: 50px;
  background: var(--p5-ink);
  border-radius: var(--p5-shape-br);
  top: 70%; left: 30%;
  opacity: 0.06;
}
.p5-deluxe.p5-theme-skill .shape-1 { transform: rotate(45deg); }
.p5-deluxe.p5-theme-skill .shape-2 { transform: rotate(-15deg); }
.p5-deluxe.p5-theme-talent .shape-1 { transform: rotate(20deg) scale(1.15); }

/* 网点 */
.p5-deluxe .shape-dots {
  position: absolute; inset: 0;
  background-image: radial-gradient(var(--p5-ink) 1.4px, transparent 1.4px);
  background-size: 13px 13px;
  opacity: 0.08;
}

/* 对角条纹（点缀）*/
.p5-deluxe .deco-stripes {
  position: absolute;
  width: 80px; height: 80px;
  bottom: 30%; right: 12px;
  background: repeating-linear-gradient(
    -45deg,
    var(--p5-ink) 0 2px,
    transparent 2px 8px
  );
  border-radius: 50%;
  opacity: 0.06;
}

/* ── 散落星星贴纸 ── */
.p5-stars-deco {
  position: absolute; inset: 0;
  pointer-events: none;
  z-index: 4;
}
.p5-stars-deco .deco-star {
  position: absolute;
  color: var(--p5-sec);
  text-shadow: 1.5px 1.5px 0 var(--p5-ink);
  filter: drop-shadow(1px 1px 0 var(--p5-ink));
}
.p5-stars-deco .s1 { top: 10px; left: 14px; font-size: 14px; transform: rotate(-15deg); }
.p5-stars-deco .s2 { top: 38%; right: 8px; font-size: 10px; color: var(--p5-main); transform: rotate(20deg); }
.p5-stars-deco .s3 { bottom: 76px; left: -6px; font-size: 16px; color: #fff; transform: rotate(8deg); }
.p5-stars-deco .s4 { top: 8px; right: 90px; font-size: 12px; color: var(--p5-main); transform: rotate(-25deg); }

/* ── 顶部飘带横幅 ── */
.p5-top-banner {
  position: absolute;
  top: -14px; left: 18px; right: 18px;
  z-index: 5;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  transform: rotate(-1.5deg);
  pointer-events: none;
}
.p5-top-banner .banner-bg {
  position: absolute;
  inset: 0;
  background: var(--p5-ink);
  border: 2.5px solid var(--p5-ink);
  border-radius: 6px;
  box-shadow: 2.5px 2.5px 0 var(--p5-sec);
  /* 锯齿状边缘 */
  clip-path: polygon(
    0 12%, 4% 0, 8% 12%, 12% 0, 16% 12%, 20% 0, 24% 12%, 28% 0,
    32% 12%, 36% 0, 40% 12%, 44% 0, 48% 12%, 52% 0, 56% 12%, 60% 0,
    64% 12%, 68% 0, 72% 12%, 76% 0, 80% 12%, 84% 0, 88% 12%, 92% 0, 96% 12%, 100% 0,
    100% 88%, 96% 100%, 92% 88%, 88% 100%, 84% 88%, 80% 100%, 76% 88%, 72% 100%,
    68% 88%, 64% 100%, 60% 88%, 56% 100%, 52% 88%, 48% 100%, 44% 88%, 40% 100%,
    36% 88%, 32% 100%, 28% 88%, 24% 100%, 20% 88%, 16% 100%, 12% 88%, 8% 100%, 4% 88%, 0 100%
  );
}
.p5-top-banner .banner-text {
  position: relative;
  color: #fff;
  font-size: 10.5px;
  font-weight: 900;
  letter-spacing: 1.6px;
  display: flex;
  align-items: center;
  gap: 6px;
  text-transform: uppercase;
  white-space: nowrap;
  padding: 0 8px;
}
.p5-top-banner .banner-text i {
  color: var(--p5-sec);
  font-size: 10px;
  animation: p5-paper-fly 2.4s ease-in-out infinite;
}
@keyframes p5-paper-fly {
  0%, 100% { transform: translate(0, 0) rotate(0deg); }
  50% { transform: translate(2px, -2px) rotate(8deg); }
}

/* ── 圆形印章勋章 ── */
.p5-medallion {
  position: absolute;
  top: 26px;
  right: -14px;
  width: 64px;
  height: 64px;
  z-index: 6;
  pointer-events: none;
  transform: rotate(-12deg);
  animation: p5-medallion-bob 4s ease-in-out infinite;
}
@keyframes p5-medallion-bob {
  0%, 100% { transform: rotate(-12deg) translateY(0); }
  50% { transform: rotate(-8deg) translateY(-2px); }
}
.p5-medallion .medallion-outer {
  position: absolute; inset: 0;
  background:
    repeating-conic-gradient(
      from 0deg,
      var(--p5-sec) 0deg 12deg,
      var(--p5-ink) 12deg 24deg
    );
  border-radius: 50%;
  border: 3px solid var(--p5-ink);
  box-shadow: 2px 2px 0 var(--p5-ink);
  animation: p5-medallion-spin 12s linear infinite;
}
@keyframes p5-medallion-spin {
  to { transform: rotate(360deg); }
}
.p5-medallion .medallion-inner {
  position: absolute;
  inset: 8px;
  background: var(--p5-main);
  border: 2.5px solid var(--p5-ink);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 22px;
  text-shadow: 1.5px 1.5px 0 var(--p5-ink);
  box-shadow: inset 2px 2px 0 rgba(255,255,255,0.3);
}
.p5-medallion .medallion-inner i {
  filter: drop-shadow(0 0 2px rgba(0,0,0,0.3));
}

/* ── 类型贴纸（左上角倾斜）── */
.p5-type-sticker {
  position: absolute;
  top: 50px;
  left: -8px;
  z-index: 5;
  background: var(--p5-main);
  color: #fff;
  border: 2.5px solid var(--p5-ink);
  border-radius: 16px;
  padding: 4px 12px 4px 10px;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 0.5px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transform: rotate(-6deg);
  box-shadow: 2.5px 2.5px 0 var(--p5-ink);
  text-shadow: 1px 1px 0 rgba(0,0,0,0.25);
}
.p5-type-sticker i { font-size: 10px; color: var(--p5-sec); }

/* ── 内容区 ── */
.p5-deluxe .gift-card-content {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  padding: 38px 18px 16px;
}

/* ── 物品名 + 手绘下划线 ── */
.p5-deluxe .gift-card-body {
  padding: 8px 0 4px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.p5-deluxe .gift-card-item-name {
  font-size: 17px;
  font-weight: 900;
  color: var(--p5-ink);
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: 'Noto Serif SC', 'Arial Black', sans-serif;
  background: rgba(255,255,255,0.7);
  padding: 8px 12px 10px;
  border-radius: 14px;
  border: 2.5px solid var(--p5-ink);
  box-shadow: 2.5px 2.5px 0 var(--p5-ink);
}
.p5-deluxe .item-icon-wrap {
  background: var(--p5-main);
  color: #fff;
  width: 36px; height: 36px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  border: 2.5px solid var(--p5-ink);
  box-shadow: 2px 2px 0 var(--p5-ink);
  font-size: 14px;
  text-shadow: 1px 1px 0 rgba(0,0,0,0.3);
  transform: rotate(-4deg);
  transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.p5-deluxe:hover .item-icon-wrap {
  transform: rotate(4deg) scale(1.05);
}
.p5-deluxe .item-name-block {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}
.p5-deluxe .item-name-text {
  font-size: 16px;
  font-weight: 900;
  color: var(--p5-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.p5-deluxe .item-name-underline {
  width: 100%;
  height: 6px;
  margin-top: 2px;
  color: var(--p5-main);
  opacity: 0.85;
}

/* ── 邮票打孔分隔 ── */
.p5-perforation {
  position: relative;
  height: 16px;
  margin: 4px -22px;
  display: flex;
  align-items: center;
  pointer-events: none;
}
.p5-perforation::before,
.p5-perforation::after {
  content: '';
  width: 16px; height: 16px;
  background: var(--gs-bg, #f6f1e8);
  border: 2.5px solid var(--p5-ink);
  border-radius: 50%;
  flex-shrink: 0;
}
.p5-perforation::before { margin-left: -8px; }
.p5-perforation::after { margin-right: -8px; margin-left: auto; }
.p5-perforation .perf-line {
  flex: 1;
  height: 0;
  border-top: 2.5px dashed var(--p5-ink);
  opacity: 0.45;
  margin: 0 4px;
}

/* 自身气泡时 perforation 颜色匹配自气泡背景 */
.chat-msg-row-self .p5-perforation::before,
.chat-msg-row-self .p5-perforation::after {
  background: var(--gs-bg, #f6f1e8);
}

/* ── FROM/TO 玩家标签 ── */
.p5-deluxe .gift-card-players {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255,255,255,0.85);
  padding: 8px 12px;
  border-radius: 14px;
  border: 2.5px solid var(--p5-ink);
  box-shadow: 2px 2px 0 var(--p5-ink);
  position: relative;
}
.p5-deluxe .player-tag {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
  font-family: 'Noto Sans SC', sans-serif;
  flex: 1;
  min-width: 0;
}
.p5-deluxe .from-player { align-items: flex-start; }
.p5-deluxe .to-player { align-items: flex-end; }
.p5-deluxe .tag-label {
  font-size: 9.5px;
  font-weight: 900;
  letter-spacing: 1.4px;
  padding: 1.5px 7px;
  border-radius: 8px;
  margin-bottom: 2px;
  background: var(--p5-ink);
  color: var(--p5-sec);
}
.p5-deluxe .from-player .tag-label { background: var(--p5-main); color: #fff; }
.p5-deluxe .to-player .tag-label { background: var(--p5-ink); color: var(--p5-sec); }
.p5-deluxe .tag-name {
  font-size: 12.5px;
  font-weight: 900;
  color: var(--p5-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100px;
}
.p5-deluxe .transfer-icon {
  color: #fff;
  font-size: 12px;
  background: var(--p5-main);
  width: 28px; height: 28px;
  border-radius: 50%;
  border: 2.5px solid var(--p5-ink);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 1.5px 1.5px 0 var(--p5-ink);
  transform: rotate(-8deg);
  animation: p5-plane-fly 3.5s ease-in-out infinite;
}
@keyframes p5-plane-fly {
  0%, 100% { transform: rotate(-8deg) translateX(0); }
  50% { transform: rotate(2deg) translateX(2px); }
}

/* ── 底部状态/按钮 ── */
.p5-deluxe .gift-card-footer {
  padding-top: 12px;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  position: relative;
  z-index: 2;
}

.p5-deluxe .p5-status-own,
.p5-deluxe .p5-status-claimed,
.p5-deluxe .p5-status-locked {
  font-weight: 900;
  font-size: 11.5px;
  letter-spacing: 0.5px;
  padding: 7px 16px;
  border-radius: 22px;
  border: 2.5px solid var(--p5-ink);
  background: #fff;
  color: var(--p5-ink);
  transform: rotate(-1.5deg);
  font-family: 'Noto Sans SC', sans-serif;
  box-shadow: 2.5px 2.5px 0 var(--p5-ink);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.p5-deluxe .p5-status-claimed {
  background: var(--p5-main);
  color: #fff;
  text-shadow: 1px 1px 0 rgba(0,0,0,0.25);
}
.p5-deluxe .p5-status-claimed i { color: var(--p5-sec); }
.p5-deluxe .p5-status-own {
  background: var(--p5-ink);
  color: var(--p5-sec);
}
.p5-deluxe .p5-status-locked {
  background: #f0e8d8;
  color: #6b5d45;
}

/* ── 领取按钮 Deluxe（多层立体）── */
.p5-deluxe .p5-btn-deluxe {
  position: relative;
  display: inline-flex;
  align-items: center;
  background: transparent;
  border: none;
  padding: 0;
  cursor: pointer;
  transform: rotate(2deg);
  transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  font-family: 'Noto Sans SC', sans-serif;
}
.p5-deluxe .p5-btn-deluxe .btn-shadow {
  position: absolute;
  inset: 0;
  background: var(--p5-ink);
  border-radius: 22px;
  transform: translate(3px, 3px);
  z-index: 0;
  transition: transform 0.18s ease;
}
.p5-deluxe .p5-btn-deluxe .btn-content {
  position: relative;
  z-index: 1;
  background: linear-gradient(180deg, var(--p5-main) 0%, color-mix(in srgb, var(--p5-main) 80%, #000) 100%);
  color: #fff;
  border: 2.5px solid var(--p5-ink);
  border-radius: 22px;
  padding: 8px 18px;
  font-weight: 900;
  font-size: 13px;
  letter-spacing: 0.5px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  text-shadow: 1px 1px 0 rgba(0,0,0,0.35);
  transition: transform 0.18s ease, box-shadow 0.18s ease, filter 0.18s ease;
  box-shadow: inset 0 -3px 0 rgba(0,0,0,0.18), inset 0 2px 0 rgba(255,255,255,0.18);
}
.p5-deluxe .p5-btn-deluxe .btn-content i {
  color: var(--p5-sec);
  font-size: 13px;
  filter: drop-shadow(1px 1px 0 rgba(0,0,0,0.4));
  animation: p5-claim-pulse 1.6s ease-in-out infinite;
}
@keyframes p5-claim-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.18); }
}
.p5-deluxe .p5-btn-deluxe:hover:not(:disabled) {
  transform: rotate(0deg) translateY(-2px);
}
.p5-deluxe .p5-btn-deluxe:hover:not(:disabled) .btn-shadow {
  transform: translate(5px, 5px);
}
.p5-deluxe .p5-btn-deluxe:hover:not(:disabled) .btn-content {
  filter: brightness(1.06);
  background: linear-gradient(180deg, color-mix(in srgb, var(--p5-main) 110%, #fff) 0%, var(--p5-main) 100%);
}
.p5-deluxe .p5-btn-deluxe:active:not(:disabled) {
  transform: rotate(0deg) translateY(0);
}
.p5-deluxe .p5-btn-deluxe:active:not(:disabled) .btn-shadow {
  transform: translate(0, 0);
}
.p5-deluxe .p5-btn-deluxe:disabled {
  cursor: not-allowed;
  opacity: 0.55;
  transform: rotate(0deg);
}
.p5-deluxe .p5-btn-deluxe:disabled .btn-content {
  filter: grayscale(0.5);
}

/* ── 底部斜彩带 ── */
.p5-ribbon-bottom {
  position: absolute;
  bottom: -10px;
  left: -8px;
  right: -8px;
  height: 22px;
  z-index: 3;
  display: flex;
  align-items: center;
  pointer-events: none;
  transform: rotate(-1.2deg);
}
.p5-ribbon-bottom .ribbon-fold-left,
.p5-ribbon-bottom .ribbon-fold-right {
  width: 14px;
  height: 22px;
  background: color-mix(in srgb, var(--p5-main) 70%, #000);
  flex-shrink: 0;
}
.p5-ribbon-bottom .ribbon-fold-left {
  clip-path: polygon(0 50%, 100% 0, 100% 100%);
  border-radius: 2px 0 0 2px;
}
.p5-ribbon-bottom .ribbon-fold-right {
  clip-path: polygon(0 0, 100% 50%, 0 100%);
}
.p5-ribbon-bottom .ribbon-body {
  flex: 1;
  height: 22px;
  background: var(--p5-main);
  border: 2px solid var(--p5-ink);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  box-shadow: 0 2px 0 var(--p5-ink);
}
.p5-ribbon-bottom .ribbon-text {
  color: #fff;
  font-size: 9.5px;
  font-weight: 900;
  letter-spacing: 2.5px;
  text-shadow: 1px 1px 0 rgba(0,0,0,0.4);
  white-space: nowrap;
}

/* ── 角落折角效果（右下）── */
.p5-corner-fold {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 24px;
  height: 24px;
  z-index: 1;
  background: linear-gradient(135deg,
    transparent 50%,
    var(--p5-bg-2) 50%,
    var(--p5-bg-2) 100%);
  border-bottom-right-radius: 16px;
  border-left: 1.5px solid var(--p5-ink);
  border-top: 1.5px solid var(--p5-ink);
  filter: drop-shadow(-1px -1px 0 rgba(0,0,0,0.15));
}

/* ── 兼容老类（不再渲染但避免样式塌陷） ── */
.p5-deluxe .gift-card-header { display: none; }

/* ── 自己消息侧边时翻转方向 ── */
.chat-msg-row-self .chat-gift-card.p5-deluxe {
  border-radius: 16px var(--p5-radius) 16px var(--p5-radius);
  margin: 14px 0 22px 6px;
}

/* ── 紧凑模式（窄屏） ── */
@media (max-width: 360px) {
  .chat-gift-card.p5-deluxe {
    min-width: 240px;
    max-width: 280px;
  }
  .p5-deluxe .gift-card-content { padding: 34px 14px 14px; }
  .p5-medallion { width: 54px; height: 54px; top: 22px; }
  .p5-type-sticker { font-size: 10px; padding: 3px 10px; }
  .p5-deluxe .item-name-text { font-size: 14px; }
}

/* ── reduced motion ── */
@media (prefers-reduced-motion: reduce) {
  .p5-deluxe .deco-burst,
  .p5-medallion,
  .p5-medallion .medallion-outer,
  .p5-deluxe .transfer-icon,
  .p5-deluxe .p5-btn-deluxe .btn-content i,
  .p5-top-banner .banner-text i {
    animation: none !important;
  }
}

/* 兼容旧 .p5-btn 类（基础样式以防回退渲染）*/
.p5-btn {
  display: flex; align-items: center; gap: 8px;
  background: var(--p5-main, #E52E2D); color: #fff;
  border: 2px solid #111; border-radius: 20px;
  padding: 8px 18px; font-weight: 900; font-size: 14px; font-family: sans-serif;
  cursor: pointer; transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  box-shadow: 2px 2px 0 #111;
}

/* 提示 toast */
.mention-toast {
  position: absolute; bottom: 70px; left: 50%; transform: translateX(-50%);
  padding: 6px 14px; border-radius: 16px; background: rgba(212, 168, 83, 0.9); color: #fff;
  font-size: 12px; font-weight: 600; white-space: nowrap; pointer-events: none; z-index: 10; box-shadow: 0 2px 8px rgba(212, 168, 83, 0.3);
}
.mention-toast i { margin-right: 4px; }
.quote-toast { background: rgba(106, 130, 163, 0.9); box-shadow: 0 2px 8px rgba(106, 130, 163, 0.3); }
.mention-toast-enter-active { transition: all 0.25s ease; }
.mention-toast-leave-active { transition: all 0.3s ease; }
.mention-toast-enter-from { opacity: 0; transform: translateX(-50%) translateY(8px); }
.mention-toast-leave-to { opacity: 0; transform: translateX(-50%) translateY(-4px); }

/* 引用预览条 */
.chat-reply-bar {
  display: flex; align-items: center; gap: 6px; padding: 6px 12px;
  background: rgba(212, 168, 83, 0.06); border-top: 1px solid rgba(212, 168, 83, 0.15);
  font-size: 11px; color: var(--gs-text-sub, #7a8290);
}
.chat-reply-bar-content { flex: 1; min-width: 0; display: flex; align-items: center; gap: 5px; overflow: hidden; }
.chat-reply-bar-content i { color: var(--gs-gold, #d4a853); font-size: 10px; flex-shrink: 0; }
.chat-reply-bar-name { font-weight: 600; color: var(--gs-gold-dark, #a87f2e); flex-shrink: 0; }
.chat-reply-bar-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chat-reply-bar-close { background: none; border: none; color: var(--gs-text-sub, #7a8290); font-size: 12px; cursor: pointer; padding: 2px; }
.chat-reply-bar-close:hover { color: var(--tone-error, #cc665a); }

/* 输入区 */
.chat-input-area { border-top: 1px solid var(--gs-border, #e0d8c8); padding: 8px 12px 6px; flex-shrink: 0; position: relative; }
.chat-send-error { font-size: 12px; color: var(--tone-error, #cc665a); margin-bottom: 4px; }
.chat-input-row { display: flex; gap: 6px; }
.chat-input {
  flex: 1; min-width: 0; padding: 8px 12px; border: 1px solid var(--gs-border, #e0d8c8); border-radius: 8px;
  background: var(--gs-bg-card, #fdfbf7); font-family: inherit; font-size: 13px;
  color: var(--gs-text-main, #3b4354); outline: none; transition: border-color 0.2s;
}
.chat-input:focus { border-color: var(--gs-gold, #d4a853); }
.chat-input:disabled { opacity: 0.6; }
.chat-gift-btn, .chat-send-btn {
  width: 38px; height: 38px; border: 1px solid var(--gs-gold, #d4a853); border-radius: 8px;
  background: transparent; color: var(--gs-gold-dark, #a87f2e); font-size: 15px; cursor: pointer;
  display: flex; align-items: center; justify-content: center; transition: background 0.2s, color 0.2s; flex-shrink: 0;
}
.chat-gift-btn:hover:not(:disabled) { background: rgba(212, 168, 83, 0.12); color: var(--gs-gold, #d4a853); }
.chat-send-btn:hover:not(:disabled) { background: var(--gs-gold, #d4a853); color: #fff; }
.chat-gift-btn:disabled, .chat-send-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.chat-input-hint { display: flex; align-items: center; justify-content: space-between; margin-top: 2px; }
.chat-char-count { font-size: 11px; color: var(--gs-text-sub, #7a8290); opacity: 0.6; margin-left: auto; }
.chat-mention-indicator { display: flex; align-items: center; gap: 3px; font-size: 11px; color: var(--gs-gold, #d4a853); font-weight: 600; }
.chat-mention-indicator i { font-size: 10px; }
.chat-mention-clear { background: none; border: none; color: var(--gs-text-sub, #7a8290); font-size: 14px; cursor: pointer; padding: 0 2px; line-height: 1; }
.chat-mention-clear:hover { color: var(--tone-error, #cc665a); }
</style>