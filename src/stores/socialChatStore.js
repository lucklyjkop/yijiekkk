/**
 * 公共聊天（社交频道）独立状态管理
 *
 * 完全独立于主剧情 / 记忆 / 世界演化 / 联机模式，
 * 自行管理独立 Socket.IO 连接，只要用户已登录即可使用。
 *
 * 修复点：
 * 1. Socket 重连后自动重新 auth + 重新加入当前频道
 * 2. 新消息监听在连接恢复后自动重挂
 * 3. 增加轻量兜底同步，避免偶发漏消息
 * 4. 发送成功后主动同步最近消息，确保自己发出的消息立刻可见
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { io } from 'socket.io-client'
import { buildChatProfile } from '@/utils/social-chat-profile'

const CHAT_SERVER_URL = 'https://api.yijzsl.online'
const CHAT_SERVER_PATH = '/api/socket.io'
const REALTIME_FALLBACK_SYNC_MS = 2500
const CONNECT_TIMEOUT_MS = 8000
const AUTH_SETTLE_DELAY_MS = 220

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('yishijie_user') || '{}')
  } catch (_) {
    return {}
  }
}

export const useSocialChatStore = defineStore('socialChat', () => {
  // ── 状态 ──
  const messages = ref([])           // 当前频道的消息列表（按 id 正序）
  const currentChannelSlug = ref('global')
  const joined = ref(false)          // 是否已加入频道
  const loading = ref(false)         // 初始加载中
  const loadingMore = ref(false)     // 上滑加载更多
  const hasMore = ref(true)          // 是否还有更早消息
  const sendingMessage = ref(false)
  const errorMessage = ref('')
  const unreadCount = ref(0)         // 未读消息计数
  const mentionNotifyCount = ref(0)  // 被@/被引用的未读计数
  const chatViewActive = ref(false)  // 聊天面板当前是否可见
  const connected = ref(false)       // Socket 是否已连接
  const connecting = ref(false)      // Socket 是否正在连接中

  // 自定义字段配置（用户可在聊天设置中添加）
  const customProfileFields = ref({})

  // 匿名模式
  const anonymousMode = ref(_loadAnonymousMode())

  function _loadAnonymousMode() {
    try {
      return localStorage.getItem('yishijie_chat_anonymous') === 'true'
    } catch (_) { return false }
  }

  function setAnonymousMode(enabled) {
    anonymousMode.value = !!enabled
    try {
      localStorage.setItem('yishijie_chat_anonymous', String(!!enabled))
    } catch (_) { /* ignore */ }
  }

  // ── 计算属性 ──
  const hasMessages = computed(() => messages.value.length > 0)
  const oldestMessageId = computed(() => messages.value.length > 0 ? messages.value[0].id : null)

  // ── 内部状态 ──
  let _socket = null
  let _newMsgListener = null
  let _syncTimer = null

  function _readAuthContext() {
    const token = String(localStorage.getItem('yishijie_token') || '').trim()
    const user = readStoredUser()
    return {
      token,
      userId: user?.id || '',
      username: user?.username || '冒险者'
    }
  }

  function _mergeMessages(incomingMessages = []) {
    const merged = new Map()

    for (const item of Array.isArray(messages.value) ? messages.value : []) {
      if (item && item.id != null) {
        merged.set(String(item.id), item)
      }
    }

    for (const item of Array.isArray(incomingMessages) ? incomingMessages : []) {
      if (item && item.id != null) {
        merged.set(String(item.id), item)
      }
    }

    messages.value = Array.from(merged.values())
      .sort((a, b) => Number(a?.id || 0) - Number(b?.id || 0))
  }

  function _registerNewMessageListener(socket) {
    if (!socket) return

    if (_newMsgListener) {
      socket.off('social_chat_new_message', _newMsgListener)
    }

    _newMsgListener = ({ channelSlug, message }) => {
      const currentSlug = String(currentChannelSlug.value || 'global').trim() || 'global'
      if (String(channelSlug || 'global').trim() !== currentSlug) return
      if (!message || message.id == null) return

      const exists = messages.value.some(m => String(m?.id) === String(message.id))
      if (exists) return

      messages.value.push(message)

      if (!chatViewActive.value) {
        unreadCount.value++
      }

      // 检测是否被@或被引用
      const myId = _readAuthContext().userId
      if (myId && String(message.user_id) !== String(myId)) {
        const mentionIds = Array.isArray(message.mention_user_ids) ? message.mention_user_ids : []
        const isMentioned = mentionIds.some(id => String(id) === String(myId))
        const isQuoted = message.reply_to && String(message.reply_to.user_id) === String(myId)
        if (isMentioned || isQuoted) {
          mentionNotifyCount.value++
        }
      }
    }

    socket.on('social_chat_new_message', _newMsgListener)

    // 赠礼领取广播：更新本地消息的 claimed_by 状态
    socket.off('social_chat_gift_claimed')
    socket.on('social_chat_gift_claimed', ({ giftId, claimerUserId }) => {
      if (!giftId || !claimerUserId) return
      for (const msg of messages.value) {
        if (msg?.gift && msg.gift.gift_id === giftId) {
          if (!Array.isArray(msg.gift.claimed_by)) msg.gift.claimed_by = []
          if (!msg.gift.claimed_by.includes(claimerUserId)) {
            msg.gift.claimed_by.push(claimerUserId)
          }
          break
        }
      }
    })
  }

  function _startRealtimeSync() {
    if (_syncTimer) return
    _syncTimer = setInterval(() => {
      if (!joined.value) return
      void _syncRecentMessages({ silent: true, keepJoined: true })
    }, REALTIME_FALLBACK_SYNC_MS)
  }

  function _stopRealtimeSync() {
    if (_syncTimer) {
      clearInterval(_syncTimer)
      _syncTimer = null
    }
  }

  function _ensureSocket() {
    if (_socket && _socket.connected) {
      return _socket
    }

    const { token, userId, username } = _readAuthContext()
    if (!token || !userId) {
      errorMessage.value = '请先登录账号'
      return null
    }

    if (_socket) {
      if (!_socket.connected && !_socket.connecting) {
        _socket.connect()
      }
      return _socket
    }

    connecting.value = true
    errorMessage.value = ''

    _socket = io(CHAT_SERVER_URL, {
      path: CHAT_SERVER_PATH,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 20,
      reconnectionDelay: 1500
    })

    _socket.on('connect', () => {
      const latestAuth = _readAuthContext()

      connected.value = true
      connecting.value = false

      _socket.emit('auth', {
        id: latestAuth.userId,
        username: latestAuth.username,
        token: latestAuth.token
      })

      _registerNewMessageListener(_socket)

      console.log('[SocialChat] 独立 Socket 连接成功')

      // 重连后房间 membership 会丢失，需要自动重新加入频道
      if (joined.value || messages.value.length > 0) {
        setTimeout(() => {
          void _syncRecentMessages({ silent: true, keepJoined: true })
        }, AUTH_SETTLE_DELAY_MS)
      }
    })

    _socket.on('disconnect', () => {
      connected.value = false
      connecting.value = false
      console.log('[SocialChat] Socket 断开')
    })

    _socket.on('connect_error', (err) => {
      connecting.value = false
      connected.value = false
      console.warn('[SocialChat] 连接失败:', err.message)
    })

    return _socket
  }

  function _waitForSocketConnected(socket, timeoutMs = CONNECT_TIMEOUT_MS) {
    return new Promise((resolve) => {
      if (!socket) {
        resolve(false)
        return
      }

      if (socket.connected) {
        resolve(true)
        return
      }

      let settled = false

      const finish = (value) => {
        if (settled) return
        settled = true
        socket.off('connect', onConnect)
        socket.off('connect_error', onError)
        clearTimeout(timer)
        resolve(value)
      }

      const onConnect = () => finish(true)
      const onError = () => finish(false)

      const timer = setTimeout(() => finish(false), timeoutMs)

      socket.once('connect', onConnect)
      socket.once('connect_error', onError)
    })
  }

  async function _syncRecentMessages({ silent = false, keepJoined = false } = {}) {
    const socket = _ensureSocket()
    if (!socket) return false

    const isConnected = await _waitForSocketConnected(socket)
    if (!isConnected) {
      if (!silent) {
        errorMessage.value = '连接服务器超时，请稍后重试'
      }
      return false
    }

    const slug = String(currentChannelSlug.value || 'global').trim() || 'global'
    _registerNewMessageListener(socket)

    return new Promise((resolve) => {
      setTimeout(() => {
        socket.emit('social_chat_join', { channelSlug: slug }, (res) => {
          if (res?.success) {
            const recent = Array.isArray(res.messages) ? res.messages : []
            _mergeMessages(recent)
            joined.value = true
            hasMore.value = recent.length >= 50 || hasMore.value
            errorMessage.value = ''
            resolve(true)
            return
          }

          if (!silent) {
            errorMessage.value = res?.message || '加入频道失败'
          }
          if (!keepJoined) {
            joined.value = false
          }
          resolve(false)
        })
      }, AUTH_SETTLE_DELAY_MS)
    })
  }

  // ── 加入频道 ──
  async function joinChannel(slug = 'global') {
    currentChannelSlug.value = String(slug || 'global').trim() || 'global'
    loading.value = true
    errorMessage.value = ''

    const ok = await _syncRecentMessages({ silent: false, keepJoined: false })

    loading.value = false
    if (ok) {
      unreadCount.value = 0
      _startRealtimeSync()
    }

    return ok
  }

  // ── 加载更早消息 ──
  async function fetchOlderMessages() {
    if (!hasMore.value || loadingMore.value) return
    if (!_socket || !_socket.connected) return

    const bid = oldestMessageId.value
    if (!bid) return

    loadingMore.value = true
    return new Promise((resolve) => {
      _socket.emit('social_chat_fetch_before', {
        channelSlug: currentChannelSlug.value,
        beforeId: bid
      }, (res) => {
        loadingMore.value = false
        if (res?.success) {
          const older = Array.isArray(res.messages) ? res.messages : []
          const existingIds = new Set(messages.value.map(m => String(m?.id)))
          const unique = older.filter(m => !existingIds.has(String(m?.id)))
          messages.value = [...unique, ...messages.value]
          hasMore.value = res.hasMore ?? (older.length >= 50)
        }
        resolve()
      })
    })
  }

  // ── 发送赠礼 ──
  async function sendGift({ giftType, giftData, giftDisplayName, targetUserId, targetPlayerName } = {}) {
    const socket = _ensureSocket()
    if (!socket) return false

    const isConnected = await _waitForSocketConnected(socket, 4000)
    if (!isConnected) {
      errorMessage.value = '未连接到服务器'
      return false
    }

    sendingMessage.value = true
    errorMessage.value = ''

    const profile = _buildProfileWithAnonymous()

    return new Promise((resolve) => {
      socket.emit('social_chat_send_gift', {
        channelSlug: currentChannelSlug.value,
        giftType,
        giftData,
        giftDisplayName,
        targetUserId: targetUserId || null,
        targetPlayerName: targetPlayerName || null,
        profile
      }, async (res) => {
        sendingMessage.value = false
        if (res?.success) {
          void _syncRecentMessages({ silent: true, keepJoined: true })
          resolve(true)
        } else {
          errorMessage.value = res?.message || '赠送失败'
          resolve(false)
        }
      })
    })
  }

  // ── 领取赠礼 ──
  async function claimGift(giftId) {
    const socket = _ensureSocket()
    if (!socket) return null

    const isConnected = await _waitForSocketConnected(socket, 4000)
    if (!isConnected) {
      errorMessage.value = '未连接到服务器'
      return null
    }

    return new Promise((resolve) => {
      socket.emit('social_chat_claim_gift', {
        giftId,
        channelSlug: currentChannelSlug.value
      }, (res) => {
        if (res?.success) {
          resolve({
            giftType: res.giftType,
            giftData: res.giftData,
            giftDisplayName: res.giftDisplayName,
            senderPlayerName: res.senderPlayerName
          })
        } else {
          errorMessage.value = res?.message || '领取失败'
          resolve(null)
        }
      })
    })
  }

  // ── 发送消息（支持引用回复和@提及） ──
  async function sendMessage(content, { replyTo, mentionUserIds } = {}) {
    const socket = _ensureSocket()
    if (!socket) return false

    const isConnected = await _waitForSocketConnected(socket, 4000)
    if (!isConnected) {
      errorMessage.value = '未连接到服务器'
      return false
    }

    const trimmed = String(content || '').trim()
    if (!trimmed) return false
    if (trimmed.length > 500) {
      errorMessage.value = '消息最长 500 字'
      return false
    }

    sendingMessage.value = true
    errorMessage.value = ''

    const profile = _buildProfileWithAnonymous()

    return new Promise((resolve) => {
      socket.emit('social_chat_send', {
        channelSlug: currentChannelSlug.value,
        content: trimmed,
        profile,
        replyTo: replyTo || null,
        mentionUserIds: Array.isArray(mentionUserIds) ? mentionUserIds : []
      }, async (res) => {
        sendingMessage.value = false
        if (res?.success) {
          void _syncRecentMessages({ silent: true, keepJoined: true })
          resolve(true)
        } else {
          errorMessage.value = res?.message || '发送失败'
          resolve(false)
        }
      })
    })
  }

  // ── 离开频道 ──
  function leaveChannel() {
    _stopRealtimeSync()

    if (_socket && _newMsgListener) {
      _socket.off('social_chat_new_message', _newMsgListener)
      _newMsgListener = null
    }

    if (_socket && _socket.connected) {
      _socket.emit('social_chat_leave', { channelSlug: currentChannelSlug.value })
    }

    joined.value = false
    messages.value = []
    hasMore.value = true
    errorMessage.value = ''
  }

  // ── 断开独立 Socket 连接 ──
  function disconnect() {
    leaveChannel()
    if (_socket) {
      _socket.disconnect()
      _socket = null
    }
    connected.value = false
    connecting.value = false
  }

  // ── 聊天面板可见性控制 ──
  function setChatViewActive(active) {
    chatViewActive.value = active
    if (active) {
      unreadCount.value = 0
      mentionNotifyCount.value = 0
      if (joined.value) {
        _startRealtimeSync()
      }
    }
  }

  function _buildProfileWithAnonymous() {
    const profile = buildChatProfile({ customFields: customProfileFields.value })
    if (anonymousMode.value) {
      profile.playerName = '匿'
      profile.saveName = '匿'
      profile.accountUsername = '匿'
    }
    return profile
  }

  // ── 更新自定义字段 ──
  function setCustomProfileFields(fields) {
    if (fields && typeof fields === 'object') {
      customProfileFields.value = { ...fields }
    }
  }

  // ── 清理 ──
  function $reset() {
    disconnect()
    customProfileFields.value = {}
    unreadCount.value = 0
    chatViewActive.value = false
  }

  return {
    // state
    messages,
    currentChannelSlug,
    joined,
    loading,
    loadingMore,
    hasMore,
    sendingMessage,
    errorMessage,
    unreadCount,
    mentionNotifyCount,
    chatViewActive,
    connected,
    connecting,
    customProfileFields,
    anonymousMode,
    // computed
    hasMessages,
    oldestMessageId,
    // actions
    joinChannel,
    fetchOlderMessages,
    sendMessage,
    sendGift,
    claimGift,
    leaveChannel,
    disconnect,
    setChatViewActive,
    setCustomProfileFields,
    setAnonymousMode,
    $reset
  }
})