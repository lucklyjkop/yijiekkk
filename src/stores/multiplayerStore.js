import { defineStore } from 'pinia'
import { io } from 'socket.io-client'
import { db } from '../utils/db'

function getLocalUser() {
  try {
    return JSON.parse(localStorage.getItem('yishijie_user') || '{}')
  } catch (error) {
    return {}
  }
}

function normalizeUserId(value) {
  return String(value ?? '').trim()
}

function isSameUserId(a, b) {
  const left = normalizeUserId(a)
  const right = normalizeUserId(b)
  if (!left || !right) return false
  return left === right
}

function createRoomRequestToken() {
  const cryptoApi = typeof globalThis !== 'undefined' ? globalThis.crypto : null
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return cryptoApi.randomUUID()
  }
  return `create_room_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

const MAX_STORY_PREVIEW_MESSAGES = 5
const MULTIPLAYER_SERVER_ORIGIN = 'https://api.yijzsl.online'
const MULTIPLAYER_API_BASE_URL = `${MULTIPLAYER_SERVER_ORIGIN}/api`
const MULTIPLAYER_AVATAR_UPLOAD_URL = `${MULTIPLAYER_API_BASE_URL}/multiplayer-avatars/upload`
const MULTIPLAYER_AVATAR_MANIFEST_URL = `${MULTIPLAYER_API_BASE_URL}/multiplayer-avatars/manifest`
const MULTIPLAYER_REGEX_UPLOAD_URL = `${MULTIPLAYER_API_BASE_URL}/multiplayer-regex/upload`
const MULTIPLAYER_REGEX_MANIFEST_URL = `${MULTIPLAYER_API_BASE_URL}/multiplayer-regex/manifest`
const MULTIPLAYER_AVATAR_CACHE_IMAGE_TYPE = 'multiplayer_room_avatar'
const MULTIPLAYER_AVATAR_MAX_BYTES = 5 * 1024 * 1024
const MULTIPLAYER_AVATAR_ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp'
])

let roomPortraitUploadQueue = Promise.resolve()
let roomRegexUploadQueue = Promise.resolve()
const roomAvatarObjectUrlMap = new Map()
const roomAvatarLocalCacheIdMap = new Map()
const roomAvatarManifestInFlightMap = new Map()
const roomRegexManifestInFlightMap = new Map()
const roomRegexLocalEnabledStateMap = new Map()

function normalizePortraitMimeType(value) {
  return String(value || '').trim().toLowerCase()
}

function isAllowedPortraitMimeType(value) {
  const normalizedMime = normalizePortraitMimeType(value)
  return MULTIPLAYER_AVATAR_ALLOWED_MIME_TYPES.has(normalizedMime)
}

function inferPortraitMimeTypeFromSource(source) {
  const safeSource = String(source || '').trim().toLowerCase()
  if (!safeSource) return ''

  const stripped = safeSource.split('?')[0].split('#')[0]
  if (stripped.endsWith('.png')) return 'image/png'
  if (stripped.endsWith('.jpg') || stripped.endsWith('.jpeg')) return 'image/jpeg'
  if (stripped.endsWith('.webp')) return 'image/webp'
  return ''
}

function sanitizePortraitUploadFileName(char = {}, mimeType = '') {
  const extMap = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/webp': '.webp'
  }

  const normalizedMime = normalizePortraitMimeType(mimeType)
  const fallbackExt = extMap[normalizedMime] || '.png'
  const baseName = String(
    char?.portraitFileName ||
    char?.name ||
    char?.id ||
    'character_portrait'
  )
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 80) || 'character_portrait'

  const lowerBase = baseName.toLowerCase()
  if (lowerBase.endsWith('.png') || lowerBase.endsWith('.jpg') || lowerBase.endsWith('.jpeg') || lowerBase.endsWith('.webp')) {
    return baseName
  }

  return `${baseName}${fallbackExt}`
}

function resolvePortraitSourceUrl(source) {
  const safeSource = String(source || '').trim()
  if (!safeSource) return ''

  if (
    safeSource.startsWith('data:') ||
    safeSource.startsWith('blob:') ||
    safeSource.startsWith('http://') ||
    safeSource.startsWith('https://')
  ) {
    return safeSource
  }

  if (safeSource.startsWith('/')) {
    return `${MULTIPLAYER_SERVER_ORIGIN}${safeSource}`
  }

  return ''
}

function isRemotePortraitReference(source = '') {
  const safeSource = String(source || '').trim()
  if (!safeSource) return false
  return (
    safeSource.startsWith('/uploads/') ||
    safeSource.startsWith('/api/uploads/') ||
    safeSource.startsWith('http://') ||
    safeSource.startsWith('https://')
  )
}

async function convertPortraitSourceToBlob(source) {
  if (!source) return null

  if (typeof Blob !== 'undefined' && source instanceof Blob) {
    return source
  }

  if (source instanceof ArrayBuffer) {
    return new Blob([source])
  }

  if (ArrayBuffer.isView(source)) {
    return new Blob([source.buffer])
  }

  if (typeof source === 'string') {
    const resolvedUrl = resolvePortraitSourceUrl(source)
    if (!resolvedUrl) return null
    if (resolvedUrl.startsWith('blob:')) return null
    try {
      const response = await fetch(resolvedUrl)
      if (!response.ok) return null
      return await response.blob()
    } catch (error) {
      console.warn('[MultiplayerStore] 读取角色形象数据失败:', error)
      return null
    }
  }

  return null
}

function normalizeScenarioCharacterList(scenario) {
  const pregenCharacters = Array.isArray(scenario?.pregenCharacters) ? scenario.pregenCharacters : []
  return pregenCharacters
    .map((char) => {
      const charId = String(char?.id || '').trim()
      if (!charId) return null
      return {
        ...char,
        id: charId,
        portrait: typeof char?.portrait === 'string' ? char.portrait.trim() : '',
        portraitLocalId: typeof char?.portraitLocalId === 'string' ? char.portraitLocalId.trim() : '',
        portraitFileName: typeof char?.portraitFileName === 'string' ? char.portraitFileName.trim() : '',
        portraitMime: normalizePortraitMimeType(char?.portraitMime),
        portraitSize: Number.isFinite(Number(char?.portraitSize)) ? Number(char.portraitSize) : 0
      }
    })
    .filter(Boolean)
}

function enqueueRoomPortraitUploadTask(taskRunner) {
  const safeTaskRunner = typeof taskRunner === 'function'
    ? taskRunner
    : async () => ({ success: false, message: '无效的房间形象上传任务' })

  const taskPromise = roomPortraitUploadQueue.then(
    () => safeTaskRunner(),
    () => safeTaskRunner()
  )

  roomPortraitUploadQueue = taskPromise.catch(() => {})
  return taskPromise
}

function enqueueRoomRegexUploadTask(taskRunner) {
  const safeTaskRunner = typeof taskRunner === 'function'
    ? taskRunner
    : async () => ({ success: false, message: '无效的房间正则上传任务' })

  const taskPromise = roomRegexUploadQueue.then(
    () => safeTaskRunner(),
    () => safeTaskRunner()
  )

  roomRegexUploadQueue = taskPromise.catch(() => {})
  return taskPromise
}

function buildRoomAvatarMapKey(roomId = '', charId = '') {
  const safeRoomId = String(roomId || '').trim()
  const safeCharId = String(charId || '').trim()
  return safeRoomId && safeCharId ? `${safeRoomId}::${safeCharId}` : ''
}

function buildRoomAvatarCacheImageId(roomId = '', charId = '', updatedAt = 0) {
  const safeRoomId = String(roomId || '').trim()
  const safeCharId = String(charId || '').trim()
  const safeUpdatedAt = Number.isFinite(Number(updatedAt)) ? Number(updatedAt) : 0
  if (!safeRoomId || !safeCharId) return ''
  return `room_avatar_${safeRoomId}_${safeCharId}_${safeUpdatedAt}`
}

function revokeRoomAvatarObjectUrl(url = '') {
  const safeUrl = String(url || '').trim()
  if (!safeUrl || !safeUrl.startsWith('blob:')) return
  try {
    URL.revokeObjectURL(safeUrl)
  } catch (error) {
    console.warn('[MultiplayerStore] 释放角色形象对象 URL 失败:', error)
  }
}

function revokeRoomAvatarObjectUrlsByRoom(roomId = '') {
  const safeRoomId = String(roomId || '').trim()
  if (!safeRoomId) {
    for (const url of roomAvatarObjectUrlMap.values()) {
      revokeRoomAvatarObjectUrl(url)
    }
    roomAvatarObjectUrlMap.clear()
    roomAvatarLocalCacheIdMap.clear()
    return
  }

  for (const key of Array.from(roomAvatarObjectUrlMap.keys())) {
    if (!key.startsWith(`${safeRoomId}::`)) continue
    revokeRoomAvatarObjectUrl(roomAvatarObjectUrlMap.get(key))
    roomAvatarObjectUrlMap.delete(key)
    roomAvatarLocalCacheIdMap.delete(key)
  }
}

function normalizeRoomAvatarManifestEntry(entry = {}) {
  const safeEntry = entry && typeof entry === 'object' ? entry : {}
  return {
    roomId: String(safeEntry.roomId || '').trim(),
    charId: String(safeEntry.charId || '').trim(),
    url: String(safeEntry.url || '').trim(),
    mimeType: normalizePortraitMimeType(safeEntry.mimeType),
    size: Number.isFinite(Number(safeEntry.size)) ? Number(safeEntry.size) : 0,
    updatedAt: Number.isFinite(Number(safeEntry.updatedAt)) ? Number(safeEntry.updatedAt) : 0
  }
}

function parseRegexBool(value) {
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (['true', '1', 'yes', 'on'].includes(normalized)) return true
    if (['false', '0', 'no', 'off', ''].includes(normalized)) return false
  }
  return Boolean(value)
}

function parseRegexDepth(value) {
  if (value === undefined || value === null || value === '') return null
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return null
  return Math.max(0, Math.trunc(parsed))
}

function normalizeRegexPlacement(placement) {
  const source = Array.isArray(placement) ? placement : (placement == null ? [] : [placement])
  const normalized = source
    .map((item) => {
      const raw = typeof item === 'string' ? item.trim() : item
      if (raw === 0 || raw === '0' || raw === 1 || raw === '1' || raw === 'Input') return 1
      if (raw === 2 || raw === '2' || raw === 'Output') return 2
      if (raw === 3 || raw === '3' || raw === 'Slash') return 3
      return null
    })
    .filter((item) => item !== null)

  return normalized.length > 0 ? [...new Set(normalized)] : [2]
}

function normalizeRoomRegexScriptId(rawId, scriptName = '', findRegex = '', index = 0) {
  const safeRawId = String(rawId || '').trim()
  if (safeRawId) return safeRawId

  const normalizedSeed = `${String(scriptName || '').trim()}_${String(findRegex || '').trim()}_${index}`
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fa5]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80)

  return normalizedSeed ? `room_regex_${normalizedSeed}` : `room_regex_${Date.now()}_${index}`
}

function normalizeRoomRegexManifestEntry(entry = {}, index = 0) {
  const safeEntry = entry && typeof entry === 'object' ? entry : {}
  const scriptName = String(safeEntry.scriptName || safeEntry.name || `房间正则 ${index + 1}`).trim() || `房间正则 ${index + 1}`
  const findRegex = String(safeEntry.findRegex ?? safeEntry.regex ?? '').trim()
  const replaceString = String(safeEntry.replaceString ?? safeEntry.replacement ?? '')

  return {
    id: normalizeRoomRegexScriptId(safeEntry.id, scriptName, findRegex, index),
    scriptName,
    findRegex,
    replaceString,
    placement: normalizeRegexPlacement(safeEntry.placement),
    disabled: parseRegexBool(safeEntry.disabled),
    markdownOnly: parseRegexBool(safeEntry.markdownOnly),
    promptOnly: parseRegexBool(safeEntry.promptOnly),
    runOnEdit: parseRegexBool(safeEntry.runOnEdit),
    minDepth: parseRegexDepth(safeEntry.minDepth),
    maxDepth: parseRegexDepth(safeEntry.maxDepth),
    substituteRegex: Number.isFinite(Number(safeEntry.substituteRegex))
      ? Number(safeEntry.substituteRegex)
      : 0
  }
}

function buildRoomRegexToggleMapKey(roomId = '', scriptId = '') {
  const safeRoomId = String(roomId || '').trim()
  const safeScriptId = String(scriptId || '').trim()
  return safeRoomId && safeScriptId ? `${safeRoomId}::${safeScriptId}` : ''
}

function getRoomRegexLocalEnabledOverride(roomId = '', scriptId = '') {
  const mapKey = buildRoomRegexToggleMapKey(roomId, scriptId)
  if (!mapKey) return undefined
  if (!roomRegexLocalEnabledStateMap.has(mapKey)) return undefined
  return roomRegexLocalEnabledStateMap.get(mapKey)
}

function setRoomRegexLocalEnabledOverride(roomId = '', scriptId = '', enabled = true) {
  const mapKey = buildRoomRegexToggleMapKey(roomId, scriptId)
  if (!mapKey) return false
  roomRegexLocalEnabledStateMap.set(mapKey, enabled !== false)
  return true
}

function clearRoomRegexLocalEnabledOverrides(roomId = '') {
  const safeRoomId = String(roomId || '').trim()
  if (!safeRoomId) {
    roomRegexLocalEnabledStateMap.clear()
    return
  }

  for (const key of Array.from(roomRegexLocalEnabledStateMap.keys())) {
    if (!key.startsWith(`${safeRoomId}::`)) continue
    roomRegexLocalEnabledStateMap.delete(key)
  }
}

function clearRoomRegexManifestInFlightRequests(roomId = '') {
  const safeRoomId = String(roomId || '').trim()
  if (!safeRoomId) {
    roomRegexManifestInFlightMap.clear()
    return
  }
  roomRegexManifestInFlightMap.delete(safeRoomId)
}

function applyRoomRegexLocalEnabledOverrides(roomId = '', scripts = []) {
  const safeRoomId = String(roomId || '').trim()
  if (!safeRoomId || !Array.isArray(scripts)) return Array.isArray(scripts) ? scripts : []

  return scripts.map((script) => {
    const safeScript = script && typeof script === 'object' ? script : null
    if (!safeScript) return safeScript
    const overrideEnabled = getRoomRegexLocalEnabledOverride(safeRoomId, safeScript.id)
    if (overrideEnabled === undefined) return safeScript
    return {
      ...safeScript,
      disabled: !overrideEnabled
    }
  })
}

function dedupeStringList(list = []) {
  if (!Array.isArray(list)) return []
  return [...new Set(
    list
      .map((item) => String(item ?? '').trim())
      .filter(Boolean)
  )]
}

function clampMessageList(list = [], limit = 20) {
  if (!Array.isArray(list)) return []
  const safeLimit = Number.isFinite(Number(limit)) ? Math.max(1, Number(limit)) : 20
  return list.slice(-safeLimit)
}

function clampStoryPreviewMessages(list = []) {
  return clampMessageList(list, MAX_STORY_PREVIEW_MESSAGES)
}

function getOocMessageTimestamp(message) {
  const timestamp = Number(message?.timestamp)
  return Number.isFinite(timestamp) ? timestamp : 0
}

function compareOocMessages(left, right) {
  const timestampDelta = getOocMessageTimestamp(left) - getOocMessageTimestamp(right)
  if (timestampDelta !== 0) return timestampDelta

  const leftId = String(left?.id ?? '').trim()
  const rightId = String(right?.id ?? '').trim()
  if (leftId && rightId) return leftId.localeCompare(rightId)

  return String(left?.type ?? '').localeCompare(String(right?.type ?? ''))
}

function buildOocMessageIdentityKey(message) {
  if (!message || typeof message !== 'object') return ''
  const messageId = String(message.id ?? '').trim()
  if (messageId) return `id:${messageId}`

  const content = String(message.content ?? '').trim()
  const head = content.slice(0, 64)
  const tail = content.length > 64 ? content.slice(-32) : ''

  return [
    getOocMessageTimestamp(message),
    String(message.type ?? '').trim(),
    String(message.roomId ?? '').trim(),
    String(message.userId ?? '').trim(),
    String(message.username ?? '').trim(),
    Number.isFinite(Number(message.sides)) ? Number(message.sides) : '',
    Number.isFinite(Number(message.result)) ? Number(message.result) : '',
    content.length,
    head,
    tail
  ].join('|')
}

function normalizeOocMessageList(list = [], limit = 20) {
  if (!Array.isArray(list)) return []
  const safeLimit = Number.isFinite(Number(limit)) ? Math.max(1, Number(limit)) : 20

  const seenKeys = new Set()
  const normalized = []

  list.forEach((message) => {
    if (!message || typeof message !== 'object') return
    const normalizedMessage = {
      ...message,
      timestamp: getOocMessageTimestamp(message)
    }
    const key = buildOocMessageIdentityKey(normalizedMessage)
    if (!key || seenKeys.has(key)) return
    seenKeys.add(key)
    normalized.push(normalizedMessage)
  })

  if (normalized.length > 1) {
    normalized.sort(compareOocMessages)
  }

  return normalized.slice(-safeLimit)
}

function mergeOocMessageLists(primary = [], secondary = [], limit = 20) {
  const primaryList = Array.isArray(primary) ? primary : []
  const secondaryList = Array.isArray(secondary) ? secondary : []
  return normalizeOocMessageList([...secondaryList, ...primaryList], limit)
}

function getCharacterSelectionByUserId(characterSelections, userId) {
  if (!characterSelections || typeof characterSelections !== 'object') return null
  const safeUserId = normalizeUserId(userId)
  if (!safeUserId) return null

  if (Object.prototype.hasOwnProperty.call(characterSelections, safeUserId)) {
    const directValue = String(characterSelections[safeUserId] ?? '').trim()
    return directValue || null
  }

  const matchedKey = Object.keys(characterSelections).find((key) => isSameUserId(key, safeUserId))
  if (!matchedKey) return null

  const matchedValue = String(characterSelections[matchedKey] ?? '').trim()
  return matchedValue || null
}

function buildTakenCharacterIdsFromRoom(room, currentUserId) {
  if (!room || !room.characterSelections || typeof room.characterSelections !== 'object') return []
  return dedupeStringList(
    Object.entries(room.characterSelections)
      .filter(([uid, cid]) => !!String(cid ?? '').trim() && !isSameUserId(uid, currentUserId))
      .map(([, cid]) => cid)
  )
}

function isCharacterSelectionRequiredForRoom(room) {
  if (!room) return false
  const hasScenario = room.hasScenario === true || !!room.scenarioMeta || !!room.scenario
  if (!hasScenario) return false

  const historyMode = String(
    room.scenario?.historyMode ??
    room.scenarioMeta?.historyMode ??
    ''
  ).trim().toLowerCase()

  return historyMode !== 'free'
}

export const useMultiplayerStore = defineStore('multiplayer', {
  state: () => ({
    socket: null,
    connected: false,
    rooms: [],
    currentRoom: null,
    oocMessages: [],
    scenarioRequestingRoomId: null,
    runtimeRequestingRoomId: null,
    hostDisconnectState: null,
    createRoomInFlight: null,
    createRoomInFlightToken: null,
    reconnectCharacterSelectionGate: null,
    maxLocalOocMessages: 20
  }),
  getters: {
    isHost: (state) => {
      if (!state.currentRoom || !state.socket) return false
      const user = getLocalUser()
      return isSameUserId(state.currentRoom.hostId, user.id)
    },
    myUserId: () => {
      const user = getLocalUser()
      return normalizeUserId(user.id)
    },
    myUsername: () => {
      const user = getLocalUser()
      return user.username || '冒险者'
    },
    reconnectSelectionRequired: (state) => !!state.reconnectCharacterSelectionGate?.requiresSelection,
    roomRegexScripts: (state) => {
      return Array.isArray(state.currentRoom?.regexScripts) ? state.currentRoom.regexScripts : []
    }
  },
  actions: {
    emitMultiplayerGameStarted() {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('multiplayer-game-started'))
      }
    },

    buildReconnectCharacterSelectionGate(payload = {}) {
      const safePayload = payload && typeof payload === 'object' ? payload : {}
      const roomId = String(safePayload.roomId ?? this.currentRoom?.id ?? '').trim()
      const userId = normalizeUserId(safePayload.userId || this.myUserId)
      if (!roomId || !userId || !isSameUserId(userId, this.myUserId)) return null

      const selectedCharId = String(safePayload.selectedCharId ?? '').trim() || null
      const lastCharId = String(safePayload.lastCharId ?? '').trim() || null
      const recommendedCharId = String(
        safePayload.recommendedCharId ?? selectedCharId ?? lastCharId ?? ''
      ).trim() || null
      const takenCharacterIds = dedupeStringList(safePayload.takenCharacterIds)
      const canSelectRecommended = recommendedCharId
        ? !takenCharacterIds.includes(recommendedCharId)
        : false
      const message = String(
        safePayload.message || (
          recommendedCharId
            ? '检测到你刚刚断线重连，请先确认角色后继续。'
            : '检测到你刚刚断线重连，请先选择可用角色后继续。'
        )
      ).trim() || '检测到你刚刚断线重连，请先确认角色后继续。'

      return {
        roomId,
        userId,
        reason: String(safePayload.reason || 'reconnect').trim() || 'reconnect',
        requiresSelection: safePayload.requiresSelection !== false,
        selectedCharId,
        lastCharId,
        recommendedCharId,
        takenCharacterIds,
        canSelectRecommended:
          safePayload.canSelectRecommended === true || safePayload.canSelectRecommended === false
            ? !!safePayload.canSelectRecommended
            : canSelectRecommended,
        message
      }
    },

    setReconnectCharacterSelectionGate(payload = {}, options = {}) {
      const gate = this.buildReconnectCharacterSelectionGate(payload)
      if (!gate) return

      this.reconnectCharacterSelectionGate = {
        ...(this.reconnectCharacterSelectionGate && typeof this.reconnectCharacterSelectionGate === 'object'
          ? this.reconnectCharacterSelectionGate
          : {}),
        ...gate
      }

      if (
        this.currentRoom &&
        String(this.currentRoom.id) === String(gate.roomId) &&
        isSameUserId(gate.userId, this.myUserId)
      ) {
        this.patchRoomPlayer(gate.userId, {
          requiresCharacterReselect: true,
          lastSelectedCharId: gate.selectedCharId || gate.lastCharId || null
        })
      }

      if (options.dispatchEvent === false || typeof window === 'undefined') return

      window.dispatchEvent(new CustomEvent('reconnect-character-selection-required', {
        detail: this.reconnectCharacterSelectionGate
      }))
    },

    clearReconnectCharacterSelectionGate(options = {}) {
      const currentGate = this.reconnectCharacterSelectionGate
      if (!currentGate) return

      const targetRoomId = String(options.roomId ?? '').trim()
      if (targetRoomId && String(currentGate.roomId) !== targetRoomId) return

      this.reconnectCharacterSelectionGate = null

      if (this.currentRoom && (!targetRoomId || String(this.currentRoom.id) === targetRoomId)) {
        this.patchRoomPlayer(this.myUserId, {
          requiresCharacterReselect: false
        })
      }

      if (options.dispatchEvent === false || typeof window === 'undefined') return

      window.dispatchEvent(new CustomEvent('reconnect-character-selection-resolved', {
        detail: options.message || '角色已确认，已恢复行动权限。'
      }))
    },

    syncReconnectCharacterSelectionGateFromRoom(targetRoom = this.currentRoom) {
      if (!targetRoom || !targetRoom.id) {
        this.clearReconnectCharacterSelectionGate({ dispatchEvent: false })
        return
      }

      const existingGate = this.reconnectCharacterSelectionGate
      if (existingGate?.roomId && String(existingGate.roomId) !== String(targetRoom.id)) {
        this.clearReconnectCharacterSelectionGate({
          roomId: existingGate.roomId,
          dispatchEvent: false
        })
      }

      const myUserId = this.myUserId
      if (!myUserId) return

      const roomPlayer = Array.isArray(targetRoom.players)
        ? targetRoom.players.find((p) => isSameUserId(p?.userId, myUserId))
        : null

      if (!roomPlayer) {
        this.clearReconnectCharacterSelectionGate({
          roomId: targetRoom.id,
          dispatchEvent: false
        })
        return
      }

      const isPlaying = String(targetRoom.status || 'waiting') === 'playing'
      const requiresCharacterSelection = isCharacterSelectionRequiredForRoom(targetRoom)
      if (!isPlaying || !requiresCharacterSelection) {
        this.clearReconnectCharacterSelectionGate({
          roomId: targetRoom.id,
          dispatchEvent: false
        })
        return
      }

      const selectedCharId = getCharacterSelectionByUserId(targetRoom.characterSelections, myUserId)
      const lastCharId = String(
        roomPlayer.lastSelectedCharId ??
        existingGate?.lastCharId ??
        ''
      ).trim() || null
      const recommendedCharId = String(
        existingGate?.recommendedCharId ??
        selectedCharId ??
        lastCharId ??
        ''
      ).trim() || null
      const shouldRequire = !!roomPlayer.requiresCharacterReselect || !selectedCharId

      if (!shouldRequire) {
        this.clearReconnectCharacterSelectionGate({
          roomId: targetRoom.id,
          dispatchEvent: false
        })
        return
      }

      const takenCharacterIds = buildTakenCharacterIdsFromRoom(targetRoom, myUserId)
      this.setReconnectCharacterSelectionGate({
        roomId: targetRoom.id,
        userId: myUserId,
        reason: existingGate?.reason || 'room-state-sync',
        requiresSelection: true,
        selectedCharId: selectedCharId || null,
        lastCharId,
        recommendedCharId,
        takenCharacterIds,
        canSelectRecommended: recommendedCharId ? !takenCharacterIds.includes(recommendedCharId) : false,
        message: existingGate?.message || '你已断线重连，请先重新确认角色后继续。'
      }, {
        dispatchEvent: false
      })
    },

    patchRoomPlayer(userId, patch = {}) {
      if (!this.currentRoom || !Array.isArray(this.currentRoom.players)) return
      const safeUserId = normalizeUserId(userId)
      if (!safeUserId) return

      let hasChanged = false
      const nextPlayers = this.currentRoom.players.map((p) => {
        if (!isSameUserId(p?.userId, safeUserId)) return p
        hasChanged = true
        return {
          ...p,
          ...patch
        }
      })

      if (!hasChanged) return
      this.currentRoom = {
        ...this.currentRoom,
        players: nextPlayers
      }
      this.syncHostDisconnectFromRoom(this.currentRoom)
    },

    removeRoomPlayer(userId) {
      if (!this.currentRoom || !Array.isArray(this.currentRoom.players)) return
      const safeUserId = normalizeUserId(userId)
      if (!safeUserId) return

      const nextPlayers = this.currentRoom.players.filter((p) => !isSameUserId(p?.userId, safeUserId))
      if (nextPlayers.length === this.currentRoom.players.length) return

      this.currentRoom = {
        ...this.currentRoom,
        players: nextPlayers
      }
      this.syncHostDisconnectFromRoom(this.currentRoom)
    },

    syncHostDisconnectFromRoom(targetRoom = this.currentRoom) {
      if (!targetRoom || !Array.isArray(targetRoom.players)) {
        this.hostDisconnectState = null
        return
      }

      const hostPlayer = targetRoom.players.find((p) => isSameUserId(p?.userId, targetRoom.hostId))
      if (hostPlayer?.isDisconnected) {
        this.hostDisconnectState = {
          roomId: targetRoom.id,
          hostUserId: String(hostPlayer.userId ?? targetRoom.hostId ?? ''),
          hostName: hostPlayer.username || '房主',
          deadline: Number(hostPlayer.disconnectDeadline || 0) || null,
          graceMs: null
        }
      } else {
        this.hostDisconnectState = null
      }
    },

    ensureRoomScenario(roomId = this.currentRoom?.id) {
      if (!roomId || !this.socket || !this.connected) return
      if (!this.currentRoom || this.currentRoom.id !== roomId) return

      const room = this.currentRoom
      const shouldHaveScenario = room.hasScenario === true || !!room.scenarioMeta
      if (!shouldHaveScenario || room.scenario) return
      if (this.scenarioRequestingRoomId === roomId) return

      this.scenarioRequestingRoomId = roomId
      this.socket.emit('get_room_scenario', { roomId }, (res) => {
        if (this.scenarioRequestingRoomId === roomId) {
          this.scenarioRequestingRoomId = null
        }
        if (!res || !res.success || !res.scenario) return

        this.applyRoomScenario({
          roomId: res.roomId || roomId,
          scenario: res.scenario,
          scenarioMeta: res.scenarioMeta
        })
      })
    },

    mergeRoomState(roomPatch) {
      if (!roomPatch || typeof roomPatch !== 'object' || !roomPatch.id) return
      if (!this.currentRoom || this.currentRoom.id !== roomPatch.id) return

      const prevRoom = this.currentRoom
      const prevStatus = prevRoom?.status || 'waiting'
      const mergedRoom = {
        ...prevRoom,
        ...roomPatch,
        players: roomPatch.players ?? prevRoom.players ?? [],
        characterSelections: roomPatch.characterSelections ?? prevRoom.characterSelections ?? {},
        playerVariables: roomPatch.playerVariables ?? prevRoom.playerVariables ?? prevRoom.variables ?? {},
        characterVariables: roomPatch.characterVariables ?? prevRoom.characterVariables ?? {},
        scenarioMeta: roomPatch.scenarioMeta ?? prevRoom.scenarioMeta ?? null,
        hasScenario: roomPatch.hasScenario ?? prevRoom.hasScenario ?? false,
        playMode: roomPatch.playMode ?? prevRoom.playMode ?? prevRoom.scenario?.playMode ?? prevRoom.scenarioMeta?.playMode ?? 'default_trpg',
        avatarManifest: roomPatch.avatarManifest ?? prevRoom.avatarManifest ?? null,
        regexManifest: roomPatch.regexManifest ?? prevRoom.regexManifest ?? null,
        regexScripts: roomPatch.regexScripts ?? prevRoom.regexScripts ?? []
      }

      if (roomPatch.scenario !== undefined) {
        mergedRoom.scenario = roomPatch.scenario
      } else if (prevRoom.scenario !== undefined) {
        mergedRoom.scenario = prevRoom.scenario
      }

      const hasPatchOocMessages = roomPatch.oocMessages !== undefined
      const fallbackLocalOocMessages = normalizeOocMessageList(this.oocMessages, this.maxLocalOocMessages)
      const prevRoomOocMessages = Array.isArray(prevRoom.oocMessages) ? prevRoom.oocMessages : []

      if (hasPatchOocMessages) {
        mergedRoom.oocMessages = mergeOocMessageLists(
          roomPatch.oocMessages,
          mergeOocMessageLists(fallbackLocalOocMessages, prevRoomOocMessages, this.maxLocalOocMessages),
          this.maxLocalOocMessages
        )
      } else if (fallbackLocalOocMessages.length > 0) {
        mergedRoom.oocMessages = fallbackLocalOocMessages
      } else if (prevRoomOocMessages.length > 0) {
        mergedRoom.oocMessages = normalizeOocMessageList(prevRoomOocMessages, this.maxLocalOocMessages)
      }

      if (roomPatch.storyPreviewMessages !== undefined) {
        mergedRoom.storyPreviewMessages = clampStoryPreviewMessages(roomPatch.storyPreviewMessages)
      } else if (Array.isArray(prevRoom.storyPreviewMessages)) {
        mergedRoom.storyPreviewMessages = clampStoryPreviewMessages(prevRoom.storyPreviewMessages)
      }

      if (Array.isArray(mergedRoom.oocMessages)) {
        const normalizedOocMessages = normalizeOocMessageList(mergedRoom.oocMessages, this.maxLocalOocMessages)
        mergedRoom.oocMessages = normalizedOocMessages
        this.oocMessages = normalizedOocMessages
      }

      if (Array.isArray(mergedRoom.storyPreviewMessages)) {
        mergedRoom.storyPreviewMessages = clampStoryPreviewMessages(mergedRoom.storyPreviewMessages)
      }

      this.currentRoom = mergedRoom
      this.syncHostDisconnectFromRoom(mergedRoom)
      this.syncReconnectCharacterSelectionGateFromRoom(mergedRoom)

      if (prevStatus !== 'playing' && mergedRoom.status === 'playing') {
        this.emitMultiplayerGameStarted()
      }

      const shouldHaveScenario = mergedRoom.hasScenario === true || !!mergedRoom.scenarioMeta
      if (shouldHaveScenario && !mergedRoom.scenario) {
        this.ensureRoomScenario(mergedRoom.id)
      }
    },

    applyRoomScenario({ roomId, scenario, scenarioMeta }) {
      if (!roomId || !this.currentRoom || this.currentRoom.id !== roomId) return
      const resolvedPlayMode = (
        scenario?.playMode ??
        scenarioMeta?.playMode ??
        this.currentRoom.playMode ??
        this.currentRoom.scenarioMeta?.playMode ??
        'default_trpg'
      )

      this.currentRoom = {
        ...this.currentRoom,
        scenario,
        scenarioMeta: scenarioMeta ?? this.currentRoom.scenarioMeta ?? null,
        hasScenario: true,
        playMode: resolvedPlayMode
      }
      this.syncReconnectCharacterSelectionGateFromRoom(this.currentRoom)

      if (this.scenarioRequestingRoomId === roomId) {
        this.scenarioRequestingRoomId = null
      }

      this.syncRoomAvatarManifestAndPrefetch(roomId, {
        prefetchSelectedOnly: true,
        lazy: true
      }).catch((error) => {
        console.warn('[MultiplayerStore] 剧本同步后预取角色形象失败:', error)
      })

      this.syncRoomRegexManifest(roomId, {
        lazy: true
      }).catch((error) => {
        console.warn('[MultiplayerStore] 剧本同步后拉取房间正则失败:', error)
      })
    },

    applyRoomRuntime({ roomId, playerVariables, characterVariables, oocMessages, storyMessages, storyPreviewMessages }) {
      if (!roomId || !this.currentRoom || this.currentRoom.id !== roomId) return

      const nextRoom = {
        ...this.currentRoom
      }

      if (playerVariables && typeof playerVariables === 'object') {
        nextRoom.playerVariables = playerVariables
      }

      if (characterVariables && typeof characterVariables === 'object') {
        nextRoom.characterVariables = characterVariables
      }

      if (Array.isArray(oocMessages)) {
        nextRoom.oocMessages = mergeOocMessageLists(
          oocMessages,
          Array.isArray(this.currentRoom?.oocMessages) ? this.currentRoom.oocMessages : this.oocMessages,
          this.maxLocalOocMessages
        )
        this.oocMessages = [...nextRoom.oocMessages]
      }

      if (Array.isArray(storyMessages)) {
        nextRoom.storyMessages = storyMessages
      }

      if (Array.isArray(storyPreviewMessages)) {
        nextRoom.storyPreviewMessages = clampStoryPreviewMessages(storyPreviewMessages)
      }

      this.currentRoom = nextRoom
      this.syncReconnectCharacterSelectionGateFromRoom(this.currentRoom)
    },

    ensureRoomRuntime(roomId = this.currentRoom?.id) {
      if (!roomId || !this.socket || !this.connected) return
      if (!this.currentRoom || this.currentRoom.id !== roomId) return
      if (this.runtimeRequestingRoomId === roomId) return

      this.runtimeRequestingRoomId = roomId

      this.socket.emit('get_room_runtime', { roomId }, (res) => {
        if (this.runtimeRequestingRoomId === roomId) {
          this.runtimeRequestingRoomId = null
        }

        if (!res || !res.success) return

        this.applyRoomRuntime({
          roomId: res.roomId || roomId,
          playerVariables: res.playerVariables,
          characterVariables: res.characterVariables,
          oocMessages: res.oocMessages
        })
      })
    },

    requestRoomRuntimeSync(roomId = this.currentRoom?.id, options = {}) {
      return new Promise((resolve) => {
        if (!roomId || !this.socket || !this.connected || !this.currentRoom || this.currentRoom.id !== roomId) {
          return resolve({ success: false, message: '当前不在目标房间中' })
        }

        this.socket.emit('request_room_runtime_sync', {
          roomId,
          reason: String(options?.reason || 'manual').trim() || 'manual',
          requestId: String(options?.requestId || '').trim() || undefined
        }, (res) => {
          resolve(res && typeof res === 'object'
            ? res
            : { success: false, message: '请求房间补同步失败' })
        })
      })
    },

    applyVariableUpdates(updates = []) {
      if (!this.currentRoom || !Array.isArray(updates) || updates.length === 0) return

      const nextPlayerVariables = {
        ...(this.currentRoom.playerVariables || {})
      }

      updates.forEach(({ userId, varName, newValue }) => {
        const safeUserId = String(userId ?? '').trim()
        const safeVarName = String(varName ?? '').trim()
        if (!safeUserId || !safeVarName) return

        const prevUserVars = nextPlayerVariables[safeUserId] || {}
        nextPlayerVariables[safeUserId] = {
          ...prevUserVars,
          [safeVarName]: newValue
        }
      })

      this.currentRoom = {
        ...this.currentRoom,
        playerVariables: nextPlayerVariables
      }
    },

    async leaveCurrentRoomIfNeeded(targetRoomId = null) {
      if (!this.currentRoom) return
      if (targetRoomId && this.currentRoom.id === targetRoomId) return

      const roomIdToLeave = this.currentRoom.id
      this.clearReconnectCharacterSelectionGate({
        roomId: roomIdToLeave,
        dispatchEvent: false
      })
      this.scenarioRequestingRoomId = null
      this.runtimeRequestingRoomId = null
      this.clearRoomAvatarRuntimeCache(roomIdToLeave)
      this.clearRoomRegexRuntimeCache(roomIdToLeave)

      if (!this.socket || !this.connected) {
        this.currentRoom = null
        this.oocMessages = []
        this.hostDisconnectState = null
        this.reconnectCharacterSelectionGate = null
        return
      }

      await new Promise((resolve) => {
        let settled = false
        const done = () => {
          if (settled) return
          settled = true
          resolve()
        }

        this.socket.emit('leave_room', roomIdToLeave, () => done())
        setTimeout(done, 1200)
      })

      if (this.currentRoom && this.currentRoom.id === roomIdToLeave) {
        this.currentRoom = null
      }

      if (!this.currentRoom) {
        this.oocMessages = []
        this.runtimeRequestingRoomId = null
        this.hostDisconnectState = null
        this.reconnectCharacterSelectionGate = null
      }
    },

    connect() {
      if (this.socket && this.connected) return

      const user = getLocalUser()
      if (!user.id) return

      if (this.socket && !this.connected) {
        this.socket.disconnect()
        this.socket = null
      }

      // 统一指向线上正式服务器，避免本地开发时连接 localhost 失败
      const serverUrl = 'https://api.yijzsl.online'

      this.socket = io(serverUrl, {
        path: '/api/socket.io'
      })

      this.socket.on('connect', () => {
        this.connected = true
        const jwtToken = String(localStorage.getItem('yishijie_token') || '').trim()
        this.socket.emit('auth', {
          id: user.id,
          username: user.username || '冒险者',
          token: jwtToken || undefined
        })
      })

      this.socket.on('disconnect', () => {
        this.connected = false
        this.scenarioRequestingRoomId = null
        this.runtimeRequestingRoomId = null
        this.createRoomInFlight = null
        this.createRoomInFlightToken = null
        this.reconnectCharacterSelectionGate = null
        console.log('联机服务器连接中断，等待自动重连...')
      })

      this.socket.on('connect_error', (err) => {
        console.error('联机服务器连接失败:', err)
        this.connected = false
      })

      this.socket.on('room_list_update', (roomList) => {
        this.rooms = roomList
      })

      this.socket.on('room_state_update', ({ room }) => {
        if (!room || typeof room !== 'object') return

        if (!this.currentRoom && room.id) {
          const normalizedRoom = {
            ...room
          }

          if (Array.isArray(room.oocMessages)) {
            normalizedRoom.oocMessages = normalizeOocMessageList(room.oocMessages, this.maxLocalOocMessages)
            this.oocMessages = [...normalizedRoom.oocMessages]
          }

          if (Array.isArray(room.storyPreviewMessages)) {
            normalizedRoom.storyPreviewMessages = clampStoryPreviewMessages(room.storyPreviewMessages)
          }

          this.currentRoom = normalizedRoom
          this.syncHostDisconnectFromRoom(normalizedRoom)
          this.syncReconnectCharacterSelectionGateFromRoom(normalizedRoom)
          const shouldHaveScenario = normalizedRoom.hasScenario === true || !!normalizedRoom.scenarioMeta
          if (shouldHaveScenario && !normalizedRoom.scenario) {
            this.ensureRoomScenario(normalizedRoom.id)
          }
          this.ensureRoomRuntime(normalizedRoom.id)
          this.syncRoomAvatarManifestAndPrefetch(normalizedRoom.id, {
            prefetchSelectedOnly: true,
            lazy: true
          }).catch((error) => {
            console.warn('[MultiplayerStore] 首次同步房间形象清单失败:', error)
          })
          this.syncRoomRegexManifest(normalizedRoom.id, {
            lazy: true
          }).catch((error) => {
            console.warn('[MultiplayerStore] 首次同步房间正则清单失败:', error)
          })
          if (normalizedRoom.status === 'playing') {
            this.emitMultiplayerGameStarted()
          }
          return
        }

        const previousAvatarManifestVersion = Number(this.currentRoom?.avatarManifest?.version || 0)
        const previousRegexManifestVersion = Number(this.currentRoom?.regexManifest?.version || 0)
        this.mergeRoomState(room)
        const currentRoomId = String(this.currentRoom?.id || '').trim()
        const nextAvatarManifestVersion = Number(this.currentRoom?.avatarManifest?.version || 0)
        const nextRegexManifestVersion = Number(this.currentRoom?.regexManifest?.version || 0)

        if (currentRoomId && currentRoomId === String(room.id || '').trim() && nextAvatarManifestVersion !== previousAvatarManifestVersion) {
          this.syncRoomAvatarManifestAndPrefetch(currentRoomId, {
            forceFetch: true,
            prefetchSelectedOnly: true,
            lazy: true
          }).catch((error) => {
            console.warn('[MultiplayerStore] 房间形象清单版本更新后同步失败:', error)
          })
        }

        if (currentRoomId && currentRoomId === String(room.id || '').trim() && nextRegexManifestVersion !== previousRegexManifestVersion) {
          this.syncRoomRegexManifest(currentRoomId, {
            forceFetch: true,
            lazy: true
          }).catch((error) => {
            console.warn('[MultiplayerStore] 房间正则清单版本更新后同步失败:', error)
          })
        }
      })

      this.socket.on('room_avatar_manifest_update', (payload = {}) => {
        const roomId = String(payload.roomId || '').trim()
        if (!roomId || !this.currentRoom || String(this.currentRoom.id) !== roomId) return

        this.currentRoom = {
          ...this.currentRoom,
          avatarManifest: {
            roomId,
            version: Number(payload.version || 0) || 0,
            updatedAt: Number(payload.updatedAt || 0) || null,
            count: Number(payload.count || 0) || 0
          }
        }

        const prioritizedIds = []
        const payloadCharId = String(payload.charId || '').trim()
        if (payloadCharId) prioritizedIds.push(payloadCharId)
        this.getCurrentRoomSelectedCharacterIds(roomId).forEach((charId) => prioritizedIds.push(charId))

        this.syncRoomAvatarManifestAndPrefetch(roomId, {
          forceFetch: true,
          prefetchSelectedOnly: true,
          prefetchCharIds: prioritizedIds,
          lazy: true
        }).catch((error) => {
          console.warn('[MultiplayerStore] 形象清单广播同步失败:', error)
        })
      })

      this.socket.on('room_regex_manifest_update', (payload = {}) => {
        const roomId = String(payload.roomId || '').trim()
        if (!roomId || !this.currentRoom || String(this.currentRoom.id) !== roomId) return

        this.currentRoom = {
          ...this.currentRoom,
          regexManifest: {
            roomId,
            version: Number(payload.version || 0) || 0,
            updatedAt: Number(payload.updatedAt || 0) || null,
            count: Number(payload.count || 0) || 0
          }
        }

        this.syncRoomRegexManifest(roomId, {
          forceFetch: true,
          lazy: true
        }).catch((error) => {
          console.warn('[MultiplayerStore] 正则清单广播同步失败:', error)
        })
      })

      this.socket.on('room_scenario_update', ({ roomId, scenario, scenarioMeta }) => {
        this.applyRoomScenario({ roomId, scenario, scenarioMeta })
      })

      this.socket.on('room_player_joined', ({ room }) => {
        this.mergeRoomState(room)
      })

      this.socket.on('room_player_left', ({ room }) => {
        this.mergeRoomState(room)
      })

      this.socket.on('room_host_changed', ({ roomId, newHostId }) => {
        if (!this.currentRoom) return
        if (roomId && this.currentRoom.id !== roomId) return
        this.currentRoom = {
          ...this.currentRoom,
          hostId: newHostId
        }
        this.syncHostDisconnectFromRoom(this.currentRoom)
      })

      this.socket.on('player_disconnect_pending', (payload = {}) => {
        if (!this.currentRoom) return
        if (payload.roomId && String(this.currentRoom.id) !== String(payload.roomId)) return

        this.patchRoomPlayer(payload.userId, {
          isDisconnected: true,
          disconnectDeadline: payload.deadline || null
        })
      })

      this.socket.on('host_disconnect_warning', (payload = {}) => {
        if (!this.currentRoom) return
        if (payload.roomId && String(this.currentRoom.id) !== String(payload.roomId)) return

        const hostUserId = payload.hostUserId || payload.userId || this.currentRoom.hostId
        this.patchRoomPlayer(hostUserId, {
          isDisconnected: true,
          disconnectDeadline: payload.deadline || null
        })

        this.hostDisconnectState = {
          roomId: payload.roomId || this.currentRoom.id,
          hostUserId: String(hostUserId ?? ''),
          hostName: payload.hostName || payload.username || '房主',
          deadline: Number(payload.deadline || 0) || null,
          graceMs: Number(payload.graceMs || 0) || null,
          graceSeconds: Number(payload.graceSeconds || 0) || null,
          message: payload.message || ''
        }
      })

      this.socket.on('player_reconnected', (payload = {}) => {
        if (!this.currentRoom) return
        if (payload.roomId && String(this.currentRoom.id) !== String(payload.roomId)) return

        this.patchRoomPlayer(payload.userId, {
          isDisconnected: false,
          disconnectDeadline: null
        })
      })

      this.socket.on('host_reconnected', (payload = {}) => {
        if (!this.currentRoom) return
        if (payload.roomId && String(this.currentRoom.id) !== String(payload.roomId)) return
        this.hostDisconnectState = null
      })

      this.socket.on('player_disconnect_timeout_removed', (payload = {}) => {
        if (!this.currentRoom) return
        if (payload.roomId && String(this.currentRoom.id) !== String(payload.roomId)) return
        this.removeRoomPlayer(payload.userId)
      })

      this.socket.on('host_disconnect_timeout', (payload = {}) => {
        if (!this.currentRoom) return
        if (payload.roomId && String(this.currentRoom.id) !== String(payload.roomId)) return
        this.hostDisconnectState = null
      })

      this.socket.on('room_rejoin_success', (payload = {}) => {
        const requiredRoomIds = dedupeStringList(payload.requiresCharacterSelectionRoomIds)
        if (requiredRoomIds.length > 0) {
          const currentRoomId = String(this.currentRoom?.id || '').trim()
          const targetRoomId = requiredRoomIds.includes(currentRoomId)
            ? currentRoomId
            : requiredRoomIds[0]

          this.setReconnectCharacterSelectionGate({
            roomId: targetRoomId,
            userId: this.myUserId,
            reason: 'room-rejoin-success',
            requiresSelection: true,
            message: payload.message || '网络已恢复，请先确认角色后继续。'
          }, {
            dispatchEvent: false
          })
        }

        if (this.currentRoom?.id && this.currentRoom?.status === 'playing' && !this.isHost) {
          this.requestRoomRuntimeSync(this.currentRoom.id, {
            reason: 'room_rejoin_success'
          }).catch((error) => {
            console.warn('[MultiplayerStore] 重连成功后请求房主补同步失败:', error)
          })
        }

        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('room-rejoin-success', {
            detail: payload.message || '网络已恢复，已自动回到原房间。'
          }))
        }
      })

      this.socket.on('reconnect_character_selection_required', (payload = {}) => {
        const safeUserId = normalizeUserId(payload.userId || this.myUserId)
        if (!safeUserId || !isSameUserId(safeUserId, this.myUserId)) return

        this.setReconnectCharacterSelectionGate(payload, {
          dispatchEvent: true
        })
      })

      this.socket.on('reconnect_character_selection_resolved', (payload = {}) => {
        const safeUserId = normalizeUserId(payload.userId || this.myUserId)
        if (!safeUserId || !isSameUserId(safeUserId, this.myUserId)) return

        this.patchRoomPlayer(safeUserId, {
          requiresCharacterReselect: false,
          lastSelectedCharId: String(payload.charId ?? '').trim() || null
        })

        this.clearReconnectCharacterSelectionGate({
          roomId: payload.roomId,
          message: payload.message || '角色已确认，已恢复行动权限。',
          dispatchEvent: true
        })
      })

      this.socket.on('kicked_from_room', ({ roomId, message }) => {
        if (!this.currentRoom) return
        if (roomId && this.currentRoom.id !== roomId) return
        const closedRoomId = String(roomId || this.currentRoom.id || '').trim()
        this.clearRoomAvatarRuntimeCache(closedRoomId)
        this.clearRoomRegexRuntimeCache(closedRoomId)
        this.currentRoom = null
        this.oocMessages = []
        this.scenarioRequestingRoomId = null
        this.runtimeRequestingRoomId = null
        this.hostDisconnectState = null
        this.reconnectCharacterSelectionGate = null
        window.dispatchEvent(new CustomEvent('kicked-from-room', { detail: message }))
      })

      this.socket.on('room_inactive_closed', ({ roomId, message }) => {
        if (!this.currentRoom || this.currentRoom.id !== roomId) return
        this.clearRoomAvatarRuntimeCache(roomId)
        this.clearRoomRegexRuntimeCache(roomId)
        this.currentRoom = null
        this.oocMessages = []
        this.scenarioRequestingRoomId = null
        this.runtimeRequestingRoomId = null
        this.hostDisconnectState = null
        this.reconnectCharacterSelectionGate = null
        window.dispatchEvent(new CustomEvent('room-inactive-closed', {
          detail: message || '房间长时间无活动，已自动回收。'
        }))
      })

      this.socket.on('game_started', ({ room }) => {
        if (this.currentRoom?.id && room?.id && this.currentRoom.id !== room.id) return

        const normalizedRoom = {
          ...(room || {})
        }

        if (Array.isArray(room?.oocMessages)) {
          normalizedRoom.oocMessages = normalizeOocMessageList(room.oocMessages, this.maxLocalOocMessages)
        }
        if (Array.isArray(room?.storyPreviewMessages)) {
          normalizedRoom.storyPreviewMessages = clampStoryPreviewMessages(room.storyPreviewMessages)
        }

        this.currentRoom = normalizedRoom
        this.syncHostDisconnectFromRoom(normalizedRoom)
        this.syncReconnectCharacterSelectionGateFromRoom(normalizedRoom)
        this.oocMessages = Array.isArray(normalizedRoom.oocMessages) ? [...normalizedRoom.oocMessages] : []
        this.ensureRoomScenario(normalizedRoom?.id)
        this.ensureRoomRuntime(normalizedRoom?.id)
        if (!this.isHost && normalizedRoom?.id) {
          this.requestRoomRuntimeSync(normalizedRoom.id, {
            reason: 'game_started'
          }).catch((error) => {
            console.warn('[MultiplayerStore] 开局后请求房主补同步失败:', error)
          })
        }
        this.syncRoomAvatarManifestAndPrefetch(normalizedRoom?.id, {
          prefetchSelectedOnly: true,
          lazy: true
        }).catch((error) => {
          console.warn('[MultiplayerStore] 开局同步房间形象清单失败:', error)
        })
        this.syncRoomRegexManifest(normalizedRoom?.id, {
          lazy: true
        }).catch((error) => {
          console.warn('[MultiplayerStore] 开局同步房间正则清单失败:', error)
        })
        this.emitMultiplayerGameStarted()
      })

      this.socket.on('variable_update', ({ roomId, userId, varName, newValue }) => {
        if (!this.currentRoom || this.currentRoom.id !== roomId) return
        this.applyVariableUpdates([{ userId, varName, newValue }])
      })

      this.socket.on('variables_batch_update', ({ roomId, updates }) => {
        if (!this.currentRoom || this.currentRoom.id !== roomId) return
        this.applyVariableUpdates(Array.isArray(updates) ? updates : [])
      })

      this.socket.on('room_runtime_sync', (payload = {}) => {
        const roomId = String(payload?.roomId || '').trim()
        if (!this.currentRoom || (roomId && this.currentRoom.id !== roomId)) return

        const msgs = Array.isArray(payload?.storyMessages) ? payload.storyMessages : []
        const seenKeys = new Set()
        const normalizedMessages = msgs.filter(message => {
          const messageId = String(message.id ?? '').trim()
          const content = String(message.content ?? '').trim()
          const head = content.slice(0, 64)
          const tail = content.length > 64 ? content.slice(-32) : ''
          const key = [
            messageId ? `id:${messageId}` : 'noid',
            Number.isFinite(Number(message?.timestamp)) ? Number(message.timestamp) : 0,
            String(message.role ?? '').trim(),
            String(message.authorId ?? '').trim(),
            String(message.authorName ?? '').trim(),
            content.length,
            head,
            tail
          ].join('|')

          if (!key || seenKeys.has(key)) return false
          seenKeys.add(key)
          return true
        })

        if (normalizedMessages.length > 1) {
          normalizedMessages.sort((left, right) => {
            const timestampDelta = (Number.isFinite(Number(left?.timestamp)) ? Number(left.timestamp) : 0) - (Number.isFinite(Number(right?.timestamp)) ? Number(right.timestamp) : 0)
            if (timestampDelta !== 0) return timestampDelta
            const leftId = String(left?.id ?? '').trim()
            const rightId = String(right?.id ?? '').trim()
            if (leftId && rightId) return leftId.localeCompare(rightId)
            return String(left?.role ?? '').localeCompare(String(right?.role ?? ''))
          })
        }

        this.applyRoomRuntime({
          roomId: roomId || this.currentRoom.id,
          playerVariables: payload.playerVariables,
          characterVariables: payload.characterVariables,
          storyMessages: normalizedMessages,
          storyPreviewMessages: normalizedMessages.slice(-MAX_STORY_PREVIEW_MESSAGES)
        })
      })

      this.socket.on('ooc_message', (msg) => {
        if (!this.currentRoom) return
        if (msg?.roomId && this.currentRoom.id !== msg.roomId) return

        const nextOocMessages = mergeOocMessageLists(
          [msg],
          this.oocMessages,
          this.maxLocalOocMessages
        )

        this.oocMessages = nextOocMessages
        this.currentRoom = {
          ...this.currentRoom,
          oocMessages: nextOocMessages
        }
      })

      this.socket.on('story_messages_replaced', (payload) => {
        const roomId = Array.isArray(payload) ? null : payload?.roomId
        if (!this.currentRoom || (roomId && this.currentRoom.id !== roomId)) return

        const msgs = Array.isArray(payload) ? payload : payload?.messages
        if (!Array.isArray(msgs)) return

        // 去重并更新 store 中的 room.storyMessages
        const seenKeys = new Set()
        const normalizedMessages = msgs.filter(message => {
          const messageId = String(message.id ?? '').trim()
          const content = String(message.content ?? '').trim()
          const head = content.slice(0, 64)
          const tail = content.length > 64 ? content.slice(-32) : ''
          const key = [
            messageId ? `id:${messageId}` : 'noid',
            Number.isFinite(Number(message?.timestamp)) ? Number(message.timestamp) : 0,
            String(message.role ?? '').trim(),
            String(message.authorId ?? '').trim(),
            String(message.authorName ?? '').trim(),
            content.length,
            head,
            tail
          ].join('|')

          if (!key || seenKeys.has(key)) return false
          seenKeys.add(key)
          return true
        })

        if (normalizedMessages.length > 1) {
          normalizedMessages.sort((left, right) => {
            const timestampDelta = (Number.isFinite(Number(left?.timestamp)) ? Number(left.timestamp) : 0) - (Number.isFinite(Number(right?.timestamp)) ? Number(right.timestamp) : 0)
            if (timestampDelta !== 0) return timestampDelta
            const leftId = String(left?.id ?? '').trim()
            const rightId = String(right?.id ?? '').trim()
            if (leftId && rightId) return leftId.localeCompare(rightId)
            return String(left?.role ?? '').localeCompare(String(right?.role ?? ''))
          })
        }

        this.currentRoom = {
          ...this.currentRoom,
          storyMessages: normalizedMessages,
          storyPreviewMessages: normalizedMessages.slice(-MAX_STORY_PREVIEW_MESSAGES)
        }
        
        if (this.currentRoom.scenario && this.currentRoom.scenario.runtimeState) {
            this.currentRoom.scenario.runtimeState.storyMessages = normalizedMessages
        }
      })

      this.socket.on('story_update', (msg) => {
        if (!this.currentRoom || (msg?.roomId && this.currentRoom.id !== msg.roomId)) return
        if (!msg || typeof msg !== 'object') return

        const currentMessages = Array.isArray(this.currentRoom.storyMessages) ? [...this.currentRoom.storyMessages] : []
        
        // 简单去重
        const messageId = String(msg.id ?? '').trim()
        const content = String(msg.content ?? '').trim()
        const head = content.slice(0, 64)
        const tail = content.length > 64 ? content.slice(-32) : ''
        const key = [
          messageId ? `id:${messageId}` : 'noid',
          Number.isFinite(Number(msg?.timestamp)) ? Number(msg.timestamp) : 0,
          String(msg.role ?? '').trim(),
          String(msg.authorId ?? '').trim(),
          String(msg.authorName ?? '').trim(),
          content.length,
          head,
          tail
        ].join('|')

        const seenKeys = new Set(
          currentMessages.map(m => {
            const mId = String(m.id ?? '').trim()
            const mContent = String(m.content ?? '').trim()
            const mHead = mContent.slice(0, 64)
            const mTail = mContent.length > 64 ? mContent.slice(-32) : ''
            return [
              mId ? `id:${mId}` : 'noid',
              Number.isFinite(Number(m?.timestamp)) ? Number(m.timestamp) : 0,
              String(m.role ?? '').trim(),
              String(m.authorId ?? '').trim(),
              String(m.authorName ?? '').trim(),
              mContent.length,
              mHead,
              mTail
            ].join('|')
          }).filter(Boolean)
        )

        if (!key || seenKeys.has(key)) return

        currentMessages.push(msg)
        
        if (currentMessages.length > 1) {
          const lastMessage = currentMessages[currentMessages.length - 2]
          const lastTimestamp = Number.isFinite(Number(lastMessage?.timestamp)) ? Number(lastMessage.timestamp) : 0
          const msgTimestamp = Number.isFinite(Number(msg?.timestamp)) ? Number(msg.timestamp) : 0
          
          if (msgTimestamp < lastTimestamp) {
            currentMessages.sort((left, right) => {
              const timestampDelta = (Number.isFinite(Number(left?.timestamp)) ? Number(left.timestamp) : 0) - (Number.isFinite(Number(right?.timestamp)) ? Number(right.timestamp) : 0)
              if (timestampDelta !== 0) return timestampDelta
              const leftId = String(left?.id ?? '').trim()
              const rightId = String(right?.id ?? '').trim()
              if (leftId && rightId) return leftId.localeCompare(rightId)
              return String(left?.role ?? '').localeCompare(String(right?.role ?? ''))
            })
          }
        }

        this.currentRoom = {
          ...this.currentRoom,
          storyMessages: currentMessages,
          storyPreviewMessages: currentMessages.slice(-MAX_STORY_PREVIEW_MESSAGES)
        }

        if (this.currentRoom.scenario && this.currentRoom.scenario.runtimeState) {
            this.currentRoom.scenario.runtimeState.storyMessages = currentMessages
        }
      })
    },
    disconnect() {
      if (this.socket) {
        this.socket.disconnect()
        this.socket = null
      }
      this.connected = false
      this.clearRoomAvatarRuntimeCache()
      this.clearRoomRegexRuntimeCache()
      this.currentRoom = null
      this.oocMessages = []
      this.scenarioRequestingRoomId = null
      this.runtimeRequestingRoomId = null
      this.hostDisconnectState = null
      this.createRoomInFlight = null
      this.createRoomInFlightToken = null
      this.reconnectCharacterSelectionGate = null
    },
    refreshRooms() {
      if (this.socket && this.connected) {
        this.socket.emit('get_rooms')
      }
    },
    async joinRoomAndNavigate(roomId) {
      const res = await this.joinRoom(roomId, '')
      return !!res?.success
    },
    async createRoom(roomData = {}) {
      if (!this.socket || !this.connected) return { success: false, message: '未连接到服务器' }

      if (this.createRoomInFlight) {
        return await this.createRoomInFlight
      }

      const safeRoomData = roomData && typeof roomData === 'object' ? roomData : {}
      const tokenFromPayload = String(safeRoomData.clientCreateToken || '').trim()
      const clientCreateToken = tokenFromPayload || createRoomRequestToken()
      const payload = {
        ...safeRoomData,
        clientCreateToken
      }

      const requestPromise = (async () => {
        await this.leaveCurrentRoomIfNeeded()

        return await new Promise((resolve) => {
          let settled = false
          const done = (res) => {
            if (settled) return
            settled = true
            resolve(res)
          }

          this.socket.emit('create_room', payload, (res) => {
            const safeRes = res && typeof res === 'object'
              ? res
              : { success: false, message: '创建房间失败，请稍后重试' }

            if (safeRes.success) {
              const normalizedRoom = {
                ...(safeRes.room || {})
              }
  
              if (Array.isArray(safeRes.room?.oocMessages)) {
                normalizedRoom.oocMessages = normalizeOocMessageList(safeRes.room.oocMessages, this.maxLocalOocMessages)
              }
              if (Array.isArray(safeRes.room?.storyPreviewMessages)) {
                normalizedRoom.storyPreviewMessages = clampStoryPreviewMessages(safeRes.room.storyPreviewMessages)
              }
  
              this.currentRoom = normalizedRoom
              this.oocMessages = Array.isArray(normalizedRoom.oocMessages) ? [...normalizedRoom.oocMessages] : []
              this.hostDisconnectState = null
              this.syncReconnectCharacterSelectionGateFromRoom(this.currentRoom)
              this.ensureRoomScenario(safeRes.room?.id)
              this.ensureRoomRuntime(safeRes.room?.id)
              this.syncRoomAvatarManifestAndPrefetch(safeRes.room?.id, {
                prefetchSelectedOnly: true,
                lazy: true
              }).catch((error) => {
                console.warn('[MultiplayerStore] 创建房间后同步形象清单失败:', error)
              })
              this.syncRoomRegexManifest(safeRes.room?.id, {
                lazy: true
              }).catch((error) => {
                console.warn('[MultiplayerStore] 创建房间后同步正则清单失败:', error)
              })
            }
            done(safeRes)
          })

          setTimeout(() => done({ success: false, message: '创建房间请求超时，请重试' }), 60000)
        })
      })()

      this.createRoomInFlight = requestPromise
      this.createRoomInFlightToken = clientCreateToken

      try {
        return await requestPromise
      } finally {
        if (this.createRoomInFlight === requestPromise) {
          this.createRoomInFlight = null
          this.createRoomInFlightToken = null
        }
      }
    },
    async joinRoom(roomId, password = '', options = {}) {
      if (!this.socket || !this.connected) return { success: false, message: '未连接到服务器' }

      const {
        shouldAccept = null,
        onLateSuccess = null,
        timeoutMs = 60000
      } = options && typeof options === 'object' ? options : {}

      await this.leaveCurrentRoomIfNeeded(roomId)

      return await new Promise((resolve) => {
        let settled = false
        const done = (result) => {
          if (settled) return
          settled = true
          resolve(result)
        }

        this.socket.emit('join_room', { roomId, password }, (res) => {
          const safeRes = res && typeof res === 'object'
            ? res
            : { success: false, message: '加入房间失败，请稍后重试' }

          const accepted = typeof shouldAccept === 'function' ? shouldAccept(safeRes) : true
          if (!accepted) {
            if (safeRes.success) {
              this.socket.emit('leave_room', roomId, () => {})
              if (typeof onLateSuccess === 'function') {
                try {
                  onLateSuccess(safeRes)
                } catch (error) {
                  console.warn('加入房间取消回调执行失败:', error)
                }
              }
            }
            done({ success: false, cancelled: true, message: '已取消加入房间' })
            return
          }

          if (safeRes.success) {
            const normalizedRoom = {
              ...(safeRes.room || {})
            }

            if (Array.isArray(safeRes.room?.oocMessages)) {
              normalizedRoom.oocMessages = normalizeOocMessageList(safeRes.room.oocMessages, this.maxLocalOocMessages)
            }
            if (Array.isArray(safeRes.room?.storyPreviewMessages)) {
              normalizedRoom.storyPreviewMessages = clampStoryPreviewMessages(safeRes.room.storyPreviewMessages)
            }

            this.currentRoom = normalizedRoom
            this.oocMessages = Array.isArray(normalizedRoom.oocMessages) ? [...normalizedRoom.oocMessages] : []
            this.hostDisconnectState = null
            this.syncReconnectCharacterSelectionGateFromRoom(this.currentRoom)
            this.ensureRoomScenario(normalizedRoom?.id)
            this.ensureRoomRuntime(normalizedRoom?.id)
            this.syncRoomAvatarManifestAndPrefetch(normalizedRoom?.id, {
              prefetchSelectedOnly: true,
              lazy: true
            }).catch((error) => {
              console.warn('[MultiplayerStore] 加入房间后同步形象清单失败:', error)
            })
            this.syncRoomRegexManifest(normalizedRoom?.id, {
              lazy: true
            }).catch((error) => {
              console.warn('[MultiplayerStore] 加入房间后同步正则清单失败:', error)
            })

            // 兜底：若加入的是进行中房间，直接切入跑团主界面
            if (normalizedRoom?.status === 'playing') {
              this.emitMultiplayerGameStarted()
            }
          }
          done(safeRes)
        })

        setTimeout(() => done({ success: false, message: '加入房间请求超时，请重试' }), timeoutMs)
      })
    },
    leaveRoom() {
      return new Promise((resolve) => {
        if (!this.socket || !this.connected || !this.currentRoom) return resolve({ success: true })
        const leavingRoomId = this.currentRoom.id
        this.socket.emit('leave_room', leavingRoomId, (res) => {
          this.clearRoomAvatarRuntimeCache(leavingRoomId)
          this.clearRoomRegexRuntimeCache(leavingRoomId)
          this.currentRoom = null
          this.oocMessages = []
          this.scenarioRequestingRoomId = null
          this.runtimeRequestingRoomId = null
          this.hostDisconnectState = null
          this.reconnectCharacterSelectionGate = null
          resolve(res)
        })
      })
    },
    selectCharacter(charId) {
      return new Promise((resolve) => {
        if (!this.socket || !this.connected || !this.currentRoom) return resolve({ success: false })

        this.socket.emit('select_character', { roomId: this.currentRoom.id, charId }, (res) => {
          const safeRes = res && typeof res === 'object'
            ? res
            : { success: false, message: '角色选择失败，请稍后重试' }

          const normalizedCharId = (
            charId === null || charId === undefined || String(charId).trim() === ''
              ? null
              : String(charId).trim()
          )

          if (safeRes.success && normalizedCharId && this.reconnectCharacterSelectionGate) {
            this.patchRoomPlayer(this.myUserId, {
              requiresCharacterReselect: false,
              lastSelectedCharId: normalizedCharId
            })
            this.clearReconnectCharacterSelectionGate({
              roomId: this.currentRoom?.id,
              dispatchEvent: false
            })
          }

          if (safeRes.success && normalizedCharId) {
            const currentRoomId = String(this.currentRoom?.id || '').trim()
            if (currentRoomId) {
              this.syncRoomAvatarManifestAndPrefetch(currentRoomId, {
                prefetchSelectedOnly: true,
                prefetchCharIds: [normalizedCharId],
                lazy: true
              }).catch((error) => {
                console.warn('[MultiplayerStore] 切换角色后预取形象失败:', error)
              })
            }
          }

          resolve(safeRes)
        })
      })
    },
    kickPlayer(targetUserId) {
      return new Promise((resolve) => {
        if (!this.socket || !this.connected || !this.currentRoom) return resolve({ success: false })
        this.socket.emit('kick_player', { roomId: this.currentRoom.id, targetUserId }, (res) => {
          resolve(res)
        })
      })
    },
    startGame() {
      return new Promise((resolve) => {
        if (!this.socket || !this.connected || !this.currentRoom) return resolve({ success: false })
        this.socket.emit('start_game', { roomId: this.currentRoom.id }, (res) => {
          resolve(res)
        })
      })
    },

    buildScenarioPortraitUploadEntries(scenario = null) {
      const targetScenario = scenario && typeof scenario === 'object'
        ? scenario
        : (this.currentRoom?.scenario && typeof this.currentRoom.scenario === 'object'
          ? this.currentRoom.scenario
          : null)

      if (!targetScenario) return []

      return normalizeScenarioCharacterList(targetScenario).filter((char) => {
        if (!char.id) return false
        if (char.portraitLocalId) return true

        const portraitValue = String(char.portrait || '').trim()
        return (
          portraitValue.startsWith('data:') ||
          portraitValue.startsWith('/uploads/') ||
          portraitValue.startsWith('/api/uploads/') ||
          portraitValue.startsWith('http://') ||
          portraitValue.startsWith('https://')
        )
      })
    },

    async uploadRoomCharacterPortraits(payload = {}) {
      const roomId = String(payload?.roomId || this.currentRoom?.id || '').trim()
      if (!roomId) {
        return { success: false, message: '缺少房间ID，无法上传角色形象', totalCount: 0, uploadedCount: 0, failedCount: 0, failures: [] }
      }

      const token = String(localStorage.getItem('yishijie_token') || '').trim()
      if (!token) {
        return { success: false, message: '未登录，无法上传角色形象', totalCount: 0, uploadedCount: 0, failedCount: 0, failures: [] }
      }

      const uploadEntries = this.buildScenarioPortraitUploadEntries(payload?.scenario)
      if (uploadEntries.length === 0) {
        return { success: true, message: '没有可上传的角色形象', totalCount: 0, uploadedCount: 0, failedCount: 0, failures: [] }
      }

      let uploadedCount = 0
      let skippedCount = 0
      const failures = []
      const skipped = []

      for (const char of uploadEntries) {
        const normalizedCharId = String(char?.id || '').trim()
        if (!normalizedCharId) continue

        try {
          if (this.currentRoom?.id && String(this.currentRoom.id) !== roomId) {
            skipped.push({ charId: normalizedCharId, message: '当前已不在目标房间，已跳过上传' })
            skippedCount += 1
            continue
          }

          let sourceData = null
          if (char.portraitLocalId) {
            try {
              const localRecord = await db.getImage(char.portraitLocalId)
              sourceData = localRecord?.data || null
            } catch (error) {
              console.warn('[MultiplayerStore] 读取本地角色形象缓存失败:', error)
            }
          }

          if (!sourceData && char.portrait) {
            sourceData = char.portrait
          }

          const portraitBlob = await convertPortraitSourceToBlob(sourceData)
          if (!portraitBlob) {
            skipped.push({
              charId: normalizedCharId,
              message: isRemotePortraitReference(sourceData)
                ? '角色形象源已失效，已跳过上传'
                : '未找到可用的角色形象数据，已跳过上传'
            })
            skippedCount += 1
            continue
          }

          const normalizedMime = normalizePortraitMimeType(
            portraitBlob.type ||
            char.portraitMime ||
            inferPortraitMimeTypeFromSource(char.portraitFileName) ||
            inferPortraitMimeTypeFromSource(sourceData)
          )
          if (!isAllowedPortraitMimeType(normalizedMime)) {
            skipped.push({ charId: normalizedCharId, message: '角色形象格式不支持或类型缺失，已跳过上传' })
            skippedCount += 1
            continue
          }

          const normalizedSize = Number(portraitBlob.size || char.portraitSize || 0)
          if (!Number.isFinite(normalizedSize) || normalizedSize <= 0) {
            failures.push({ charId: normalizedCharId, message: '角色形象文件无效' })
            continue
          }

          if (normalizedSize >= MULTIPLAYER_AVATAR_MAX_BYTES) {
            failures.push({ charId: normalizedCharId, message: '角色形象文件必须小于 5MB' })
            continue
          }

          const uploadFileName = sanitizePortraitUploadFileName(char, normalizedMime)
          const formData = new FormData()
          formData.append('roomId', roomId)
          formData.append('charId', normalizedCharId)
          formData.append('file', portraitBlob, uploadFileName)

          const response = await fetch(MULTIPLAYER_AVATAR_UPLOAD_URL, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`
            },
            body: formData
          })

          let responseJson = null
          try {
            responseJson = await response.json()
          } catch {
            responseJson = null
          }

          if (!response.ok || !responseJson?.success) {
            throw new Error(responseJson?.message || `上传失败（HTTP ${response.status}）`)
          }

          uploadedCount += 1
        } catch (error) {
          failures.push({
            charId: normalizedCharId,
            message: error?.message || '上传失败'
          })
        }
      }

      const failedCount = failures.length
      const hasHardFailure = failedCount > 0
      return {
        success: !hasHardFailure,
        message: hasHardFailure
          ? '部分角色形象上传失败，已自动回退为无形象显示'
          : (uploadedCount > 0 ? '角色形象上传完成' : '未发现可上传的有效角色形象，已自动跳过'),
        totalCount: uploadEntries.length,
        uploadedCount,
        failedCount,
        skippedCount,
        failures,
        skipped
      }
    },

    enqueueRoomPortraitUpload(payload = {}) {
      return enqueueRoomPortraitUploadTask(() => this.uploadRoomCharacterPortraits(payload))
    },

    buildScenarioRegexUploadEntries(scenario = null) {
      const targetScenario = scenario && typeof scenario === 'object'
        ? scenario
        : (this.currentRoom?.scenario && typeof this.currentRoom.scenario === 'object'
          ? this.currentRoom.scenario
          : null)

      if (!targetScenario || !Array.isArray(targetScenario.regex_scripts)) return []
      return targetScenario.regex_scripts
        .map((script, index) => normalizeRoomRegexManifestEntry(script, index))
        .filter((script) => !!String(script?.findRegex || '').trim())
    },

    async uploadRoomScenarioRegex(payload = {}) {
      const roomId = String(payload?.roomId || this.currentRoom?.id || '').trim()
      if (!roomId) {
        return { success: false, message: '缺少房间ID，无法上传房间正则', totalCount: 0, uploadedCount: 0, roomId: '' }
      }

      const token = String(localStorage.getItem('yishijie_token') || '').trim()
      if (!token) {
        return { success: false, message: '未登录，无法上传房间正则', totalCount: 0, uploadedCount: 0, roomId }
      }

      const scripts = this.buildScenarioRegexUploadEntries(payload?.scenario)
      if (scripts.length === 0) {
        return { success: true, message: '没有可上传的房间正则', totalCount: 0, uploadedCount: 0, roomId, version: 0, count: 0 }
      }

      try {
        const response = await fetch(MULTIPLAYER_REGEX_UPLOAD_URL, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            roomId,
            scripts
          })
        })

        let responseJson = null
        try {
          responseJson = await response.json()
        } catch {
          responseJson = null
        }

        if (!response.ok || !responseJson?.success) {
          return {
            success: false,
            message: responseJson?.message || `上传房间正则失败（HTTP ${response.status}）`,
            totalCount: scripts.length,
            uploadedCount: 0,
            roomId
          }
        }

        if (this.currentRoom && String(this.currentRoom.id) === roomId) {
          this.currentRoom = {
            ...this.currentRoom,
            regexManifest: {
              roomId,
              version: Number(responseJson.version || 0) || 0,
              updatedAt: Number(responseJson.updatedAt || 0) || null,
              count: Number(responseJson.count || 0) || scripts.length
            }
          }
        }

        this.syncRoomRegexManifest(roomId, {
          forceFetch: true,
          lazy: true
        }).catch((error) => {
          console.warn('[MultiplayerStore] 上传房间正则后回拉清单失败:', error)
        })

        return {
          success: true,
          message: scripts.length > 0 ? '房间正则上传完成' : '没有可上传的房间正则',
          totalCount: scripts.length,
          uploadedCount: scripts.length,
          roomId,
          version: Number(responseJson.version || 0) || 0,
          count: Number(responseJson.count || 0) || scripts.length
        }
      } catch (error) {
        return {
          success: false,
          message: error?.message || '上传房间正则失败',
          totalCount: scripts.length,
          uploadedCount: 0,
          roomId
        }
      }
    },

    enqueueRoomRegexUpload(payload = {}) {
      return enqueueRoomRegexUploadTask(() => this.uploadRoomScenarioRegex(payload))
    },

    clearRoomRegexRuntimeCache(roomId = '') {
      const safeRoomId = String(roomId || '').trim()
      clearRoomRegexLocalEnabledOverrides(safeRoomId)
      clearRoomRegexManifestInFlightRequests(safeRoomId)

      if (!safeRoomId) {
        if (this.currentRoom) {
          this.currentRoom = {
            ...this.currentRoom,
            regexManifest: null,
            regexScripts: []
          }
        }
        return
      }

      if (this.currentRoom && String(this.currentRoom.id) === safeRoomId) {
        this.currentRoom = {
          ...this.currentRoom,
          regexManifest: null,
          regexScripts: []
        }
      }
    },

    clearRoomAvatarRuntimeCache(roomId = '') {
      revokeRoomAvatarObjectUrlsByRoom(roomId)
    },

    setRoomRegexScriptEnabled(roomId, scriptId, enabled = true) {
      const safeRoomId = String(roomId || this.currentRoom?.id || '').trim()
      const safeScriptId = String(scriptId || '').trim()
      if (!safeRoomId || !safeScriptId) {
        return { success: false, message: '正则脚本标识无效' }
      }

      const enabledState = enabled !== false
      setRoomRegexLocalEnabledOverride(safeRoomId, safeScriptId, enabledState)

      if (this.currentRoom && String(this.currentRoom.id) === safeRoomId && Array.isArray(this.currentRoom.regexScripts)) {
        this.currentRoom = {
          ...this.currentRoom,
          regexScripts: this.currentRoom.regexScripts.map((script) => {
            if (String(script?.id || '').trim() !== safeScriptId) return script
            return {
              ...script,
              disabled: !enabledState
            }
          })
        }
      }

      return { success: true, roomId: safeRoomId, scriptId: safeScriptId, enabled: enabledState }
    },

    patchRoomScenarioCharacterPortrait(roomId, charId, portraitUrl = '', metadata = {}) {
      const safeRoomId = String(roomId || '').trim()
      const safeCharId = String(charId || '').trim()
      if (!safeRoomId || !safeCharId) return false
      if (!this.currentRoom || String(this.currentRoom.id) !== safeRoomId) return false

      const currentScenario = this.currentRoom.scenario
      if (!currentScenario || !Array.isArray(currentScenario.pregenCharacters)) return false

      let hasChanged = false
      const nextCharacters = currentScenario.pregenCharacters.map((char) => {
        if (String(char?.id || '').trim() !== safeCharId) return char
        hasChanged = true
        return {
          ...char,
          portrait: String(portraitUrl || '').trim(),
          portraitMime: normalizePortraitMimeType(metadata?.portraitMime ?? metadata?.mimeType ?? char?.portraitMime),
          portraitSize: Number.isFinite(Number(metadata?.portraitSize ?? metadata?.size))
            ? Number(metadata?.portraitSize ?? metadata?.size)
            : Number(char?.portraitSize || 0),
          portraitUpdatedAt: Number.isFinite(Number(metadata?.portraitUpdatedAt ?? metadata?.updatedAt))
            ? Number(metadata?.portraitUpdatedAt ?? metadata?.updatedAt)
            : (char?.portraitUpdatedAt || null)
        }
      })

      if (!hasChanged) return false

      this.currentRoom = {
        ...this.currentRoom,
        scenario: {
          ...currentScenario,
          pregenCharacters: nextCharacters
        }
      }
      return true
    },

    getCurrentRoomSelectedCharacterIds(roomId = this.currentRoom?.id) {
      const safeRoomId = String(roomId || '').trim()
      if (!safeRoomId || !this.currentRoom || String(this.currentRoom.id) !== safeRoomId) return []

      const selections = this.currentRoom.characterSelections && typeof this.currentRoom.characterSelections === 'object'
        ? this.currentRoom.characterSelections
        : {}

      return dedupeStringList(Object.values(selections))
    },

    async fetchRoomAvatarManifest(roomId = this.currentRoom?.id, options = {}) {
      const safeRoomId = String(roomId || '').trim()
      if (!safeRoomId) {
        return { success: false, message: '缺少房间ID', roomId: '', manifest: [] }
      }

      const token = String(localStorage.getItem('yishijie_token') || '').trim()
      if (!token) {
        return { success: false, message: '未登录，无法拉取形象清单', roomId: safeRoomId, manifest: [] }
      }

      const forceFetch = options?.force === true
      if (!forceFetch && roomAvatarManifestInFlightMap.has(safeRoomId)) {
        return await roomAvatarManifestInFlightMap.get(safeRoomId)
      }

      let requestPromise = null
      requestPromise = (async () => {
        try {
          const requestUrl = `${MULTIPLAYER_AVATAR_MANIFEST_URL}?roomId=${encodeURIComponent(safeRoomId)}`
          const response = await fetch(requestUrl, {
            headers: {
              Authorization: `Bearer ${token}`
            }
          })

          let responseJson = null
          try {
            responseJson = await response.json()
          } catch {
            responseJson = null
          }

          if (!response.ok || !responseJson?.success) {
            return {
              success: false,
              message: responseJson?.message || `拉取形象清单失败（HTTP ${response.status}）`,
              roomId: safeRoomId,
              manifest: []
            }
          }

          const manifest = Array.isArray(responseJson.manifest)
            ? responseJson.manifest
              .map((entry) => normalizeRoomAvatarManifestEntry(entry))
              .filter((entry) => !!entry.charId && !!entry.url)
            : []

          const manifestMeta = {
            roomId: safeRoomId,
            version: Number(responseJson.version || 0) || 0,
            updatedAt: Number(responseJson.updatedAt || 0) || null,
            count: Number(responseJson.count || 0) || manifest.length
          }

          if (this.currentRoom && String(this.currentRoom.id) === safeRoomId) {
            this.currentRoom = {
              ...this.currentRoom,
              avatarManifest: manifestMeta
            }
          }

          return {
            success: true,
            roomId: safeRoomId,
            manifest,
            ...manifestMeta
          }
        } catch (error) {
          return {
            success: false,
            message: error?.message || '拉取形象清单失败',
            roomId: safeRoomId,
            manifest: []
          }
        }
      })().finally(() => {
        if (roomAvatarManifestInFlightMap.get(safeRoomId) === requestPromise) {
          roomAvatarManifestInFlightMap.delete(safeRoomId)
        }
      })

      roomAvatarManifestInFlightMap.set(safeRoomId, requestPromise)
      return await requestPromise
    },

    async preloadRoomAvatarEntry(entry = {}, options = {}) {
      const safeEntry = normalizeRoomAvatarManifestEntry(entry)
      const safeRoomId = String(options?.roomId || safeEntry.roomId || this.currentRoom?.id || '').trim()
      if (!safeRoomId || !safeEntry.charId || !safeEntry.url) {
        return { success: false, roomId: safeRoomId, charId: safeEntry.charId || '', message: '形象清单条目不完整' }
      }

      const mapKey = buildRoomAvatarMapKey(safeRoomId, safeEntry.charId)
      if (!mapKey) {
        return { success: false, roomId: safeRoomId, charId: safeEntry.charId, message: '形象缓存键无效' }
      }

      const nextCacheId = buildRoomAvatarCacheImageId(safeRoomId, safeEntry.charId, safeEntry.updatedAt)
      const previousCacheId = roomAvatarLocalCacheIdMap.get(mapKey)
      if (previousCacheId && previousCacheId !== nextCacheId) {
        db.deleteImage(previousCacheId).catch(() => {})
      }

      let portraitBlob = null

      if (nextCacheId) {
        try {
          const cachedRecord = await db.getImage(nextCacheId)
          if (cachedRecord?.data instanceof Blob) {
            portraitBlob = cachedRecord.data
          } else if (typeof cachedRecord?.data === 'string') {
            this.patchRoomScenarioCharacterPortrait(safeRoomId, safeEntry.charId, cachedRecord.data, {
              portraitMime: safeEntry.mimeType,
              portraitSize: safeEntry.size,
              portraitUpdatedAt: safeEntry.updatedAt
            })
            roomAvatarLocalCacheIdMap.set(mapKey, nextCacheId)
            return { success: true, roomId: safeRoomId, charId: safeEntry.charId, source: 'cache-string' }
          }
        } catch (error) {
          console.warn('[MultiplayerStore] 读取形象缓存失败:', error)
        }
      }

      if (!portraitBlob) {
        const remoteUrl = resolvePortraitSourceUrl(safeEntry.url)
        if (!remoteUrl) {
          return { success: false, roomId: safeRoomId, charId: safeEntry.charId, message: '形象地址无效' }
        }

        try {
          const response = await fetch(remoteUrl)
          if (!response.ok) {
            return { success: false, roomId: safeRoomId, charId: safeEntry.charId, message: `下载形象失败（HTTP ${response.status}）` }
          }
          portraitBlob = await response.blob()
        } catch (error) {
          return { success: false, roomId: safeRoomId, charId: safeEntry.charId, message: error?.message || '下载形象失败' }
        }
      }

      const normalizedSize = Number(portraitBlob?.size || safeEntry.size || 0)
      if (!Number.isFinite(normalizedSize) || normalizedSize <= 0) {
        return { success: false, roomId: safeRoomId, charId: safeEntry.charId, message: '形象文件无效' }
      }

      if (normalizedSize >= MULTIPLAYER_AVATAR_MAX_BYTES) {
        return { success: false, roomId: safeRoomId, charId: safeEntry.charId, message: '形象文件超过5MB限制' }
      }

      const previousObjectUrl = roomAvatarObjectUrlMap.get(mapKey)
      if (previousObjectUrl) {
        revokeRoomAvatarObjectUrl(previousObjectUrl)
      }

      const objectUrl = URL.createObjectURL(portraitBlob)
      roomAvatarObjectUrlMap.set(mapKey, objectUrl)
      if (nextCacheId) {
        roomAvatarLocalCacheIdMap.set(mapKey, nextCacheId)
      }

      try {
        if (nextCacheId) {
          await db.saveImage(nextCacheId, portraitBlob, MULTIPLAYER_AVATAR_CACHE_IMAGE_TYPE)
        }
      } catch (error) {
        console.warn('[MultiplayerStore] 写入形象缓存失败:', error)
      }

      this.patchRoomScenarioCharacterPortrait(safeRoomId, safeEntry.charId, objectUrl, {
        portraitMime: safeEntry.mimeType || portraitBlob.type,
        portraitSize: normalizedSize,
        portraitUpdatedAt: safeEntry.updatedAt
      })

      return { success: true, roomId: safeRoomId, charId: safeEntry.charId, source: 'prefetch' }
    },

    async preloadRoomAvatarEntries(entries = [], options = {}) {
      const safeEntries = Array.isArray(entries) ? entries : []
      const results = []

      for (const entry of safeEntries) {
        const result = await this.preloadRoomAvatarEntry(entry, options)
        results.push(result)
      }

      const successCount = results.filter((item) => item?.success).length
      return {
        success: results.length === 0 ? true : successCount > 0,
        totalCount: results.length,
        successCount,
        failedCount: results.length - successCount,
        results
      }
    },

    async syncRoomAvatarManifestAndPrefetch(roomId = this.currentRoom?.id, options = {}) {
      const safeRoomId = String(roomId || '').trim()
      if (!safeRoomId) {
        return { success: false, message: '缺少房间ID', roomId: '', manifest: [] }
      }

      const manifestResult = await this.fetchRoomAvatarManifest(safeRoomId, {
        force: options?.forceFetch === true
      })

      if (!manifestResult?.success) return manifestResult

      const manifestEntries = Array.isArray(manifestResult.manifest) ? manifestResult.manifest : []
      manifestEntries.forEach((entry) => {
        this.patchRoomScenarioCharacterPortrait(safeRoomId, entry.charId, resolvePortraitSourceUrl(entry.url), {
          portraitMime: entry.mimeType,
          portraitSize: entry.size,
          portraitUpdatedAt: entry.updatedAt
        })
      })

      const selectedCharSet = new Set(dedupeStringList(options?.prefetchCharIds))
      if (options?.prefetchSelectedOnly !== false) {
        this.getCurrentRoomSelectedCharacterIds(safeRoomId).forEach((charId) => {
          selectedCharSet.add(charId)
        })
      }

      const prefetchSelectedOnly = options?.prefetchSelectedOnly !== false
      const prioritizedEntries = prefetchSelectedOnly
        ? manifestEntries.filter((entry) => selectedCharSet.has(entry.charId))
        : manifestEntries
      const lazyEntries = prefetchSelectedOnly
        ? manifestEntries.filter((entry) => !selectedCharSet.has(entry.charId))
        : []

      const preloadResult = await this.preloadRoomAvatarEntries(prioritizedEntries, {
        roomId: safeRoomId
      })

      if (options?.lazy === true && lazyEntries.length > 0) {
        setTimeout(() => {
          this.preloadRoomAvatarEntries(lazyEntries, { roomId: safeRoomId }).catch(() => {})
        }, 80)
      }

      return {
        ...manifestResult,
        prefetchedCount: preloadResult.successCount,
        lazyCount: lazyEntries.length
      }
    },

    async fetchRoomRegexManifest(roomId = this.currentRoom?.id, options = {}) {
      const safeRoomId = String(roomId || '').trim()
      if (!safeRoomId) {
        return { success: false, message: '缺少房间ID', roomId: '', manifest: [] }
      }

      const token = String(localStorage.getItem('yishijie_token') || '').trim()
      if (!token) {
        return { success: false, message: '未登录，无法拉取正则清单', roomId: safeRoomId, manifest: [] }
      }

      const forceFetch = options?.force === true
      if (!forceFetch && roomRegexManifestInFlightMap.has(safeRoomId)) {
        return await roomRegexManifestInFlightMap.get(safeRoomId)
      }

      let requestPromise = null
      requestPromise = (async () => {
        try {
          const requestUrl = `${MULTIPLAYER_REGEX_MANIFEST_URL}?roomId=${encodeURIComponent(safeRoomId)}`
          const response = await fetch(requestUrl, {
            headers: {
              Authorization: `Bearer ${token}`
            }
          })

          let responseJson = null
          try {
            responseJson = await response.json()
          } catch {
            responseJson = null
          }

          if (!response.ok || !responseJson?.success) {
            return {
              success: false,
              message: responseJson?.message || `拉取正则清单失败（HTTP ${response.status}）`,
              roomId: safeRoomId,
              manifest: []
            }
          }

          const manifest = Array.isArray(responseJson.manifest)
            ? applyRoomRegexLocalEnabledOverrides(
              safeRoomId,
              responseJson.manifest
                .map((entry, index) => normalizeRoomRegexManifestEntry(entry, index))
                .filter((entry) => !!String(entry.findRegex || '').trim())
            )
            : []

          const manifestMeta = {
            roomId: safeRoomId,
            version: Number(responseJson.version || 0) || 0,
            updatedAt: Number(responseJson.updatedAt || 0) || null,
            count: Number(responseJson.count || 0) || manifest.length
          }

          if (this.currentRoom && String(this.currentRoom.id) === safeRoomId) {
            this.currentRoom = {
              ...this.currentRoom,
              regexManifest: manifestMeta,
              regexScripts: manifest
            }
          }

          return {
            success: true,
            roomId: safeRoomId,
            manifest,
            ...manifestMeta
          }
        } catch (error) {
          return {
            success: false,
            message: error?.message || '拉取正则清单失败',
            roomId: safeRoomId,
            manifest: []
          }
        }
      })().finally(() => {
        if (roomRegexManifestInFlightMap.get(safeRoomId) === requestPromise) {
          roomRegexManifestInFlightMap.delete(safeRoomId)
        }
      })

      roomRegexManifestInFlightMap.set(safeRoomId, requestPromise)
      return await requestPromise
    },

    async syncRoomRegexManifest(roomId = this.currentRoom?.id, options = {}) {
      const safeRoomId = String(roomId || '').trim()
      if (!safeRoomId) {
        return { success: false, message: '缺少房间ID', roomId: '', manifest: [] }
      }

      const manifestResult = await this.fetchRoomRegexManifest(safeRoomId, {
        force: options?.forceFetch === true
      })

      if (!manifestResult?.success) return manifestResult
      return manifestResult
    },

    getActiveRoomRegexScripts(roomId = this.currentRoom?.id, options = {}) {
      const safeRoomId = String(roomId || this.currentRoom?.id || '').trim()
      if (!safeRoomId) return []

      const sourceScripts = this.currentRoom && String(this.currentRoom.id) === safeRoomId && Array.isArray(this.currentRoom.regexScripts)
        ? this.currentRoom.regexScripts
        : []

      const withOverrides = applyRoomRegexLocalEnabledOverrides(safeRoomId, sourceScripts)
      if (options?.onlyEnabled === false) return withOverrides
      return withOverrides.filter((script) => !parseRegexBool(script?.disabled))
    },

    sendOocMessage(message) {
      return new Promise((resolve) => {
        if (!this.socket || !this.connected || !this.currentRoom) return resolve({ success: false })
        this.socket.emit('send_ooc_message', { roomId: this.currentRoom.id, message }, (res) => {
          resolve(res)
        })
      })
    }
  }
})