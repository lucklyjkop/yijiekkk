import { ref, computed, toRaw } from 'vue'
import { useAppStore } from '../stores/appStore'
import { useNotification } from './useNotification'
import {
  normalizeWorldEventList,
  upsertWorldEventList,
  deleteWorldEventById,
  extractWorldEventOperationTarget,
  applyWorldEventPatchOperation,
  cloneWorldEvents
} from '../utils/world-events'
import {
  createAliasedVariableSnapshot,
  restoreCanonicalVariableSnapshot,
  mapDlcVariablePath,
  findDlcVariableEntry
} from '../utils/dlc-variable-design'
import { createRoleCognitionFirewallPresetEntry } from '../utils/role-cognition-firewall'

// 默认初始状态 - 简化的 JSON 结构,适配 RFC 6902 JSON Patch
const DEFAULT_STATE = {
  player: null,        // 玩家数据
  npcs: {},            // NPC 数据 (id -> data)
  time: null,          // 当前时间
  location: {          // 当前位置
    region: '未知',     // 主疆域
    subRegion: '未知',  // 下级区域
    detail: '未知',     // 详细位置
    coordinates: { x: 0, y: 0 } // 坐标
  },
  state: {             // 其他全局状态
    天气: '☀️晴朗',     // 当前天气（图标+天气）
    世界大事: []        // 当前世界大事（统一世界事件真源）
  }
}

const NPC_CATEGORY_DEFAULT = '在场'
const NPC_CATEGORY_VALUES = new Set(['在场', '离场', '重点'])
const DEFAULT_VARIABLE_PROMPT_PRESET_VERSION = '2026-06-04.1'

export function useVariableSystem() {
  const store = useAppStore()
  const notification = useNotification()

  function getActiveDlcVariableDesign() {
    const runtimeDesign = store.config?.variableSystem?.dlcVariableDesign
    if (runtimeDesign) return runtimeDesign

    const creationDlcSnapshot = Array.isArray(store.gameGlobalVars)
      ? store.gameGlobalVars.find(item => item?.name === 'creationDlcSnapshot')?.value
      : null

    return creationDlcSnapshot?.data?.variableDesign || null
  }

  function getConfiguredPlayerCoreInitialValue(canonicalPath, fallbackValue) {
    const entry = findDlcVariableEntry(getActiveDlcVariableDesign(), canonicalPath)
    if (!entry?.supportsInitialValue) {
      return fallbackValue
    }

    if (entry.initialValueType === 'number') {
      const numericValue = Number(entry.initialValue)
      if (Number.isFinite(numericValue)) {
        return Math.trunc(numericValue)
      }
      const fallbackNumericValue = Number(fallbackValue)
      return Number.isFinite(fallbackNumericValue) ? Math.trunc(fallbackNumericValue) : 0
    }

    if (entry.initialValue === undefined || entry.initialValue === null) {
      return fallbackValue
    }
  
    return String(entry.initialValue)
  }
  
    function normalizeRfcPatchValueWithDlcDesign(path = '', value, design = null) {
      if (!path || value === null || value === undefined || typeof value !== 'object') {
        return value
      }
  
      const pathSegments = String(path).split('/').filter(Boolean)
      if (!pathSegments.length) {
        return restoreCanonicalVariableSnapshot(value, design)
      }
  
      let wrappedSnapshot = value
      for (let index = pathSegments.length - 1; index >= 0; index -= 1) {
        wrappedSnapshot = { [pathSegments[index]]: wrappedSnapshot }
      }
  
      const canonicalWrappedSnapshot = restoreCanonicalVariableSnapshot(wrappedSnapshot, design)
      let current = canonicalWrappedSnapshot
  
      for (const segment of pathSegments) {
        if (!current || typeof current !== 'object') {
          return value
        }
        current = current[segment]
      }
  
      return current === undefined ? value : current
    }
  
    function buildVariableSystemLogTimeContext() {
    const fullLabel = String(getSystemState()?.time ?? '').trim()
    if (!fullLabel) {
      return {
        dayLabel: '',
        gameTimeLabel: ''
      }
    }

    const dateMatch = fullLabel.match(/^(.*?\d+日)/)
    if (dateMatch?.[1]) {
      return {
        dayLabel: dateMatch[1].trim(),
        gameTimeLabel: fullLabel
      }
    }

    const dayMatch = fullLabel.match(/第\s*\d+\s*天/)
    if (dayMatch?.[0]) {
      return {
        dayLabel: dayMatch[0].trim(),
        gameTimeLabel: fullLabel
      }
    }

    return {
      dayLabel: '',
      gameTimeLabel: fullLabel
    }
  }

  function notifyVariableStateChanged() {
    try {
      if (typeof store.bumpRuntimeStoryHistoryVersion === 'function') {
        store.bumpRuntimeStoryHistoryVersion()
      }
    } catch (e) {
      // 静默失败，不影响变量系统主流程
    }
  }

  function notifyRuntimeState(message, type = 'info', duration = 3000, options = {}) {
    const notify = typeof notification?.[type] === 'function' ? notification[type] : notification.info
    const { source = 'variable_system', ...systemLogOptions } = options || {}

    return notify(message, duration, {
      systemLog: {
        source,
        ...buildVariableSystemLogTimeContext(),
        ...systemLogOptions
      }
    })
  }

  // --- Core State Management ---

  function syncCharacterDataFromPlayer() {
    try {
      const state = getSystemState()
      const player = state?.player
      if (!player) return

      let charDataVar = store.gameGlobalVars.find(v => v.name === 'characterData')
      if (!charDataVar) {
        charDataVar = { name: 'characterData', value: {} }
        store.gameGlobalVars.push(charDataVar)
      }
      if (!charDataVar.value || typeof charDataVar.value !== 'object') {
        charDataVar.value = {}
      }

      const charData = charDataVar.value

      // 基础字段同步（中英双向兼容）
      const name = player.姓名 ?? player.name
      const gender = player.性别 ?? player.gender
      const age = player.年龄 ?? player.age
      const job = player.职业 ?? player.job
      const level = player.等级 ?? player.level
      const exp = player.经验 ?? player.exp
      const rank = player.冒险等级 ?? player.adventureRank
      const killCount = player.击杀数 ?? player.讨伐数 ?? player.kills ?? player.killCount
      const availableAttributePoints = player.可用属性点 ?? player.availableAttributePoints

      if (name !== undefined) charData.name = name
      if (gender !== undefined) charData.gender = gender
      if (age !== undefined) charData.age = age
      if (job !== undefined) charData.job = job
      if (level !== undefined) charData.level = level
      if (exp !== undefined) charData.exp = exp
      if (rank !== undefined) charData.adventureRank = rank
      if (killCount !== undefined) {
        const safeKillCount = Math.max(0, Math.floor(Number(killCount) || 0))
        charData.kills = safeKillCount
        charData.killCount = safeKillCount
        charData.击杀数 = safeKillCount
      }
      if (availableAttributePoints !== undefined) {
        const safePoints = Math.max(0, Math.floor(Number(availableAttributePoints) || 0))
        charData.availableAttributePoints = safePoints
        charData.可用属性点 = safePoints
      }

      // 种族字段
      const raceName = player.种族 ?? player.race
      if (raceName !== undefined) {
        if (charData.race && typeof charData.race === 'object') {
          charData.race = { ...charData.race, name: raceName }
        } else {
          charData.race = { name: raceName }
        }
      }

      if (player.种族描述 !== undefined) charData.raceDescription = player.种族描述
      if (player.种族效果 !== undefined) charData.raceEffect = player.种族效果
      if (player.种族特性 !== undefined) charData.raceTraits = stripProxiesAndClone(player.种族特性 || [])

      // 属性与背包
      const attrs = player.属性 || player.attributes
      if (attrs && typeof attrs === 'object') {
        charData.attributes = stripProxiesAndClone(attrs)
      }

      const items = player.inventory || player.items || player.物品列表 || player.物品 || player.背包
      if (items !== undefined) {
        charData.items = stripProxiesAndClone(Array.isArray(items) ? items : [])
      }
    } catch (e) {
      console.warn('syncCharacterDataFromPlayer failed:', e)
    }
  }

  function normalizeLocationValue(location, fallback = DEFAULT_STATE.location) {
    const fallbackLocation = (fallback && typeof fallback === 'object' && !Array.isArray(fallback))
      ? fallback
      : DEFAULT_STATE.location

    const x = Number(
      location?.coordinates?.x ??
      location?.coords?.x ??
      location?.坐标?.x ??
      location?.x ??
      fallbackLocation?.coordinates?.x ??
      fallbackLocation?.x ??
      0
    )
    const y = Number(
      location?.coordinates?.y ??
      location?.coords?.y ??
      location?.坐标?.y ??
      location?.y ??
      fallbackLocation?.coordinates?.y ??
      fallbackLocation?.y ??
      0
    )

    return {
      region: location?.region || location?.主疆域 || fallbackLocation?.region || fallbackLocation?.主疆域 || '未知',
      subRegion: location?.subRegion || location?.下级区域 || fallbackLocation?.subRegion || fallbackLocation?.下级区域 || '未知',
      detail: location?.detail || location?.详细位置 || fallbackLocation?.detail || fallbackLocation?.详细位置 || '未知',
      coordinates: {
        x: Number.isFinite(x) ? x : 0,
        y: Number.isFinite(y) ? y : 0
      }
    }
  }

  function isSameLocationValue(left, right) {
    const a = normalizeLocationValue(left, DEFAULT_STATE.location)
    const b = normalizeLocationValue(right, DEFAULT_STATE.location)
    return (
      a.region === b.region &&
      a.subRegion === b.subRegion &&
      a.detail === b.detail &&
      a.coordinates.x === b.coordinates.x &&
      a.coordinates.y === b.coordinates.y
    )
  }

  function syncPlayerLocationState(state, options = {}) {
    if (!state || typeof state !== 'object') {
      return normalizeLocationValue(null)
    }

    const { source = 'best_effort' } = options
    const currentRootLocation = normalizeLocationValue(state.location, DEFAULT_STATE.location)
    const rawPlayerLocation = (
      state.player &&
      typeof state.player === 'object' &&
      typeof (state.player.location ?? state.player.位置 ?? state.player.currentLocation) === 'object' &&
      !Array.isArray(state.player.location ?? state.player.位置 ?? state.player.currentLocation)
    )
      ? (state.player.location ?? state.player.位置 ?? state.player.currentLocation)
      : null
    const currentPlayerLocation = rawPlayerLocation
      ? normalizeLocationValue(rawPlayerLocation, currentRootLocation)
      : null

    const canonicalLocation = source === 'root'
      ? currentRootLocation
      : (source === 'player' ? (currentPlayerLocation || currentRootLocation) : (currentPlayerLocation || currentRootLocation))

    const nextRootLocation = normalizeLocationValue(canonicalLocation, DEFAULT_STATE.location)
    if (!isSameLocationValue(state.location, nextRootLocation)) {
      state.location = nextRootLocation
    }

    if (state.player && typeof state.player === 'object') {
      const hasCanonicalPlayerLocation = (
        state.player.location &&
        typeof state.player.location === 'object' &&
        !Array.isArray(state.player.location)
      )
      if (!hasCanonicalPlayerLocation || !isSameLocationValue(state.player.location, nextRootLocation)) {
        state.player.location = normalizeLocationValue(nextRootLocation, nextRootLocation)
      }
    }

    return normalizeLocationValue(state.location, DEFAULT_STATE.location)
  }

  function normalizeNpcCategoryValue(value) {
    const raw = String(value ?? '').trim()
    if (NPC_CATEGORY_VALUES.has(raw)) return raw
    return NPC_CATEGORY_DEFAULT
  }

  function getNpcCategoryValue(npc = {}) {
    if (!npc || typeof npc !== 'object') return NPC_CATEGORY_DEFAULT
    return normalizeNpcCategoryValue(
      npc.人物分类 ??
      npc.在场状态 ??
      npc.登场状态 ??
      npc.category ??
      npc.presenceState
    )
  }

  function normalizeNpcChronicles(value) {
    if (Array.isArray(value)) {
      return value
        .map(item => String(item ?? '').trim())
        .filter(Boolean)
    }
    if (typeof value === 'string') {
      return value
        .split(/\r?\n|[|｜]/)
        .map(item => item.trim())
        .filter(Boolean)
    }
    return []
  }

  const DEFAULT_QUEST_TASK_COLOR = '#A65A2A'

  function normalizeQuestTaskColor(value) {
    const raw = String(value ?? '').trim()

    if (!raw) {
      return DEFAULT_QUEST_TASK_COLOR
    }

    const shortHexMatch = raw.match(/^#([0-9a-fA-F]{3})$/)
    if (shortHexMatch) {
      const [r, g, b] = shortHexMatch[1].split('')
      return `#${r}${r}${g}${g}${b}${b}`.toUpperCase()
    }

    if (/^#([0-9a-fA-F]{6})$/.test(raw)) {
      return raw.toUpperCase()
    }

    return DEFAULT_QUEST_TASK_COLOR
  }

  function normalizeQuestTaskFieldKey(key = '') {
    const raw = String(key ?? '').trim()
    const lower = raw.toLowerCase()

    if (!raw) return ''

    if (['任务名字', '任务名', '标题'].includes(raw) || ['name', 'title', 'questname'].includes(lower)) {
      return '任务名字'
    }
    if (['任务类型', '类型'].includes(raw) || ['type', 'questtype', 'category', 'rank'].includes(lower)) {
      return '任务类型'
    }
    if (['任务内容', '内容', '描述', '详情'].includes(raw) || ['content', 'description', 'questcontent', 'details'].includes(lower)) {
      return '任务内容'
    }
    if (['任务奖励', '奖励'].includes(raw) || ['reward', 'questreward'].includes(lower)) {
      return '任务奖励'
    }
    if (['任务颜色', '颜色'].includes(raw) || ['color', 'questcolor'].includes(lower)) {
      return '任务颜色'
    }

    return raw
  }

  function normalizeQuestTaskEntry(value, index = 0) {
    if (typeof value === 'string') {
      const text = value.trim()
      return text
        ? {
            任务名字: text,
            任务类型: '未分类',
            任务内容: '',
            任务奖励: '',
            任务颜色: DEFAULT_QUEST_TASK_COLOR
          }
        : null
    }

    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return null
    }

    const title = [
      value.任务名字,
      value.任务名,
      value.questName,
      value.title,
      value.name,
      value.标题
    ].find(item => typeof item === 'string' && item.trim())

    const type = [
      value.任务类型,
      value.类型,
      value.questType,
      value.type,
      value.category,
      value.rank
    ].find(item => typeof item === 'string' && item.trim())

    const content = [
      value.任务内容,
      value.内容,
      value.questContent,
      value.content,
      value.description,
      value.details,
      value.详情,
      value.描述
    ].find(item => typeof item === 'string' && item.trim())

    const reward = [
      value.任务奖励,
      value.奖励,
      value.questReward,
      value.reward
    ].find(item => typeof item === 'string' && item.trim())

    const color = [
      value.任务颜色,
      value.颜色,
      value.questColor,
      value.color
    ].find(item => typeof item === 'string' && item.trim())

    return {
      任务名字: title || `未命名任务${index + 1}`,
      任务类型: type || '未分类',
      任务内容: content || '',
      任务奖励: reward || '',
      任务颜色: normalizeQuestTaskColor(color)
    }
  }

  function normalizeQuestTaskList(value) {
    if (Array.isArray(value)) {
      return value
        .map((item, index) => normalizeQuestTaskEntry(item, index))
        .filter(Boolean)
    }

    const normalizedSingleEntry = normalizeQuestTaskEntry(value, 0)
    return normalizedSingleEntry ? [normalizedSingleEntry] : []
  }

  function resolveQuestTaskListFromPlayer(player = {}) {
    if (!player || typeof player !== 'object') {
      return []
    }

    const candidates = [
      player.quests,
      player.quest,
      player.任务列表,
      player.任务,
      player.tasks
    ]

    let hasExplicitCandidate = false
    let fallbackList = []

    for (const candidate of candidates) {
      if (candidate === undefined) continue

      hasExplicitCandidate = true
      const normalized = normalizeQuestTaskList(candidate)
      if (normalized.length > 0) {
        return normalized
      }

      fallbackList = normalized
    }

    return hasExplicitCandidate ? fallbackList : []
  }

  function isSameQuestTaskList(left, right) {
    return JSON.stringify(normalizeQuestTaskList(left)) === JSON.stringify(normalizeQuestTaskList(right))
  }

  function setQuestListOnPlayer(player, tasks = []) {
    if (!player || typeof player !== 'object') {
      return []
    }

    const normalized = normalizeQuestTaskList(tasks)
    if (!isSameQuestTaskList(player.quests, normalized)) {
      player.quests = normalized
    } else if (!Array.isArray(player.quests)) {
      player.quests = normalized
    }

    delete player.quest
    delete player.tasks
    delete player.任务
    delete player.任务列表

    return player.quests
  }

  function ensureQuestDefaults(state) {
    if (!state || typeof state !== 'object' || !state.player || typeof state.player !== 'object') {
      return
    }

    setQuestListOnPlayer(state.player, resolveQuestTaskListFromPlayer(state.player))
  }

  function isQuestPathRootKey(value = '') {
    const raw = String(value ?? '').trim()
    const lower = raw.toLowerCase()

    return ['quest', 'quests', 'tasks'].includes(lower) || raw === '任务' || raw === '任务列表'
  }

  function normalizeQuestPathParts(pathParts = []) {
    if (!Array.isArray(pathParts) || pathParts.length === 0) {
      return pathParts
    }

    if (isQuestPathRootKey(pathParts[0])) {
      pathParts.unshift('player')
      pathParts[1] = 'quests'
    } else if (pathParts[0] === 'player' && isQuestPathRootKey(pathParts[1])) {
      pathParts[1] = 'quests'
    }

    if (pathParts[0] === 'player' && pathParts[1] === 'quests' && pathParts.length >= 4) {
      pathParts[3] = normalizeQuestTaskFieldKey(pathParts[3])
    }

    return pathParts
  }

  function isSameChronicleList(left, right) {
    const a = Array.isArray(left) ? left : []
    const b = Array.isArray(right) ? right : []
    if (a.length !== b.length) return false
    return a.every((item, index) => item === b[index])
  }

  function ensureNpcCategoryDefaults(state) {
    if (!state || typeof state !== 'object' || !state.npcs || typeof state.npcs !== 'object') return
    Object.values(state.npcs).forEach((npc) => {
      if (!npc || typeof npc !== 'object') return
      const nextCategory = getNpcCategoryValue(npc)
      if (npc.人物分类 !== nextCategory) {
        npc.人物分类 = nextCategory
      }
    })
  }

  function ensureNpcChronicleDefaults(state) {
    if (!state || typeof state !== 'object' || !state.npcs || typeof state.npcs !== 'object') return
    Object.values(state.npcs).forEach((npc) => {
      if (!npc || typeof npc !== 'object') return
      const normalizedChronicles = normalizeNpcChronicles(
        npc.人物事迹 ?? npc.characterDeeds ?? npc.deeds ?? npc.经历列表
      )
      if (!isSameChronicleList(npc.人物事迹, normalizedChronicles)) {
        npc.人物事迹 = normalizedChronicles
      }
    })
  }

  function ensureNpcStructureDefaults(state) {
    if (!state || typeof state !== 'object' || !state.npcs || typeof state.npcs !== 'object') return

    Object.values(state.npcs).forEach((npc) => {
      if (!npc || typeof npc !== 'object') return

      if (npc.年龄 === undefined) {
        const parsedAge = Number(npc.age)
        npc.年龄 = Number.isFinite(parsedAge) ? Math.max(0, Math.floor(parsedAge)) : 18
      }

      if (npc.等级 === undefined) {
        if (npc.level !== undefined) {
          // 保留字符串等级（如"炼气一层"），仅对纯数值做归一化
          const parsedLevel = Number(npc.level)
          npc.等级 = Number.isFinite(parsedLevel) ? Math.max(1, Math.floor(parsedLevel)) : npc.level
        } else {
          npc.等级 = 1
        }
      }

      if (npc.经验 === undefined) {
        const parsedExp = Number(npc.exp ?? npc.experience ?? 0)
        npc.经验 = Number.isFinite(parsedExp) ? Math.max(0, Math.floor(parsedExp)) : 0
      }

      if (npc.冒险等级 === undefined) {
        npc.冒险等级 = npc.adventureRank || '无'
      }

      if (npc.背景 === undefined) npc.背景 = npc.background || ''
      if (npc.性格 === undefined) npc.性格 = npc.personality || ''
      if (npc.穿着 === undefined) npc.穿着 = npc.clothing || npc.outfit || ''
      if (npc.外貌 === undefined) npc.外貌 = npc.appearance || ''
      if (npc.性经验 === undefined) npc.性经验 = npc.sexualExperience || ''
      if (npc.当前行动 === undefined) npc.当前行动 = npc.currentAction || ''
      if (npc.短期目标 === undefined) npc.短期目标 = npc.shortTermGoal || ''
      if (npc.长期目标 === undefined) npc.长期目标 = npc.longTermGoal || ''
      if (npc.内心想法 === undefined) npc.内心想法 = npc.thoughts || npc.innerThoughts || ''
      if (npc.种族描述 === undefined) npc.种族描述 = npc.raceDescription || ''
      if (npc.种族效果 === undefined) npc.种族效果 = npc.raceEffect || ''
      if (!Array.isArray(npc.种族特性)) {
        npc.种族特性 = Array.isArray(npc.raceTraits) ? npc.raceTraits.filter(Boolean) : []
      }

      if (!npc.属性 || typeof npc.属性 !== 'object' || Array.isArray(npc.属性)) {
        npc.属性 = (npc.attributes && typeof npc.attributes === 'object' && !Array.isArray(npc.attributes))
          ? npc.attributes
          : {}
      }

      if (!Array.isArray(npc.天赋)) {
        npc.天赋 = Array.isArray(npc.talents) ? npc.talents.filter(Boolean) : []
      }

      if (!Array.isArray(npc.技能列表)) {
        npc.技能列表 = Array.isArray(npc.skills) ? npc.skills.filter(Boolean) : []
      }

      if (!Array.isArray(npc.物品列表)) {
        npc.物品列表 = Array.isArray(npc.items)
          ? npc.items.filter(Boolean)
          : Array.isArray(npc.inventory)
            ? npc.inventory.filter(Boolean)
            : []
      }

      if (!npc.装备列表 || typeof npc.装备列表 !== 'object' || Array.isArray(npc.装备列表)) {
        npc.装备列表 = (
          npc.equipment &&
          typeof npc.equipment === 'object' &&
          !Array.isArray(npc.equipment)
        )
          ? npc.equipment
          : { main_hand: null, off_hand: null, head: null, body: null, neck: null }
      }

      const location = npc.location ?? npc.位置 ?? npc.currentLocation
      if (!location || typeof location !== 'object') {
        npc.location = {
          region: '未知',
          subRegion: '未知',
          detail: '未知',
          coordinates: { x: 0, y: 0 }
        }
      } else {
        npc.location = {
          region: location.region || location.主疆域 || '未知',
          subRegion: location.subRegion || location.下级区域 || '未知',
          detail: location.detail || location.详细位置 || '未知',
          coordinates: {
            x: Number(location.coordinates?.x ?? location.coords?.x ?? location.x) || 0,
            y: Number(location.coordinates?.y ?? location.coords?.y ?? location.y) || 0
          }
        }
      }
    })
  }

  function normalizeNpcPortraitTrackedField(value) {
    return String(value ?? '').trim()
  }

  function createNpcPortraitTrackedSnapshot(npc = null) {
    if (!npc || typeof npc !== 'object') {
      return {
        外貌: '',
        穿着: '',
        当前行动: ''
      }
    }

    return {
      外貌: normalizeNpcPortraitTrackedField(npc.外貌 ?? npc.appearance),
      穿着: normalizeNpcPortraitTrackedField(npc.穿着 ?? npc.clothing ?? npc.outfit ?? npc.attire),
      当前行动: normalizeNpcPortraitTrackedField(npc.当前行动 ?? npc.currentAction)
    }
  }

  function createNpcPortraitTrackedSnapshotMap(npcs = {}) {
    const snapshotMap = {}
    if (!npcs || typeof npcs !== 'object') return snapshotMap

    Object.entries(npcs).forEach(([id, npc]) => {
      snapshotMap[id] = createNpcPortraitTrackedSnapshot(npc)
    })

    return snapshotMap
  }

  function hasNpcPortraitTrackedFieldsChanged(previousSnapshot, nextNpc) {
    const prevSnapshot = previousSnapshot || createNpcPortraitTrackedSnapshot(null)
    const nextSnapshot = createNpcPortraitTrackedSnapshot(nextNpc)

    return (
      prevSnapshot.外貌 !== nextSnapshot.外貌 ||
      prevSnapshot.穿着 !== nextSnapshot.穿着 ||
      prevSnapshot.当前行动 !== nextSnapshot.当前行动
    )
  }

  function scheduleNpcPortraitGeneration(npcIds = [], options = {}) {
    const {
      requireAutoUpdate = false,
      stateSnapshot = null
    } = options

    const uniqueNpcIds = Array.from(new Set(
      (Array.isArray(npcIds) ? npcIds : []).filter(id => typeof id === 'string' && id.trim())
    ))

    if (uniqueNpcIds.length === 0) return

    const targetState = stateSnapshot || getSystemState()

    import('./useCharacterPortrait').then(({ useCharacterPortrait }) => {
      const portraitGen = useCharacterPortrait()

      if (!portraitGen.isPortraitGenEnabled()) return
      if (requireAutoUpdate && !portraitGen.isPortraitAutoUpdateEnabled()) return

      const toGenerate = uniqueNpcIds.filter((id) => {
        if (id === 'Player' || id === 'player') return false
        if (!targetState.npcs?.[id]) return false
        return !portraitGen.isGenerating(id)
      })

      toGenerate.forEach((id) => {
        portraitGen.autoGeneratePortrait(id, targetState.npcs[id], { requireAutoUpdate })
      })
    }).catch((e) => {
      console.warn(
        requireAutoUpdate
          ? '[VariableSystem] 人物画像自动更新模块加载失败:'
          : '[VariableSystem] 人物画像自动生成模块加载失败:',
        e
      )
    })
  }

  function getRawWorldEventSources(state, options = {}) {
      const { includeConfigMirror = true } = options
      const stateBlock = state?.state && typeof state.state === 'object' ? state.state : {}
      const sources = []
  
      if (Array.isArray(stateBlock.世界大事)) sources.push(stateBlock.世界大事)
      if (Array.isArray(stateBlock.worldEvents)) sources.push(stateBlock.worldEvents)
      if (Array.isArray(state?.worldEvents)) sources.push(state.worldEvents)
      if (Array.isArray(state?.世界大事)) sources.push(state.世界大事)
      if (includeConfigMirror && Array.isArray(store.config?.worldEvolution?.worldEvents)) {
        sources.push(store.config.worldEvolution.worldEvents)
      }
  
      return sources
    }

  function isSameWorldEventList(left, right) {
    const a = Array.isArray(left) ? left : []
    const b = Array.isArray(right) ? right : []
    return JSON.stringify(a) === JSON.stringify(b)
  }

  function syncWorldEventsMirror(worldEvents = []) {
    const normalized = cloneWorldEvents(worldEvents)
    if (!store.config || typeof store.config !== 'object') return normalized

    const currentMirror = store.config?.worldEvolution?.worldEvents
    if (isSameWorldEventList(currentMirror, normalized)) {
      return Array.isArray(currentMirror) ? currentMirror : normalized
    }

    if (!store.config.worldEvolution || typeof store.config.worldEvolution !== 'object') {
      store.config.worldEvolution = {}
    }

    store.config.worldEvolution = {
      ...store.config.worldEvolution,
      worldEvents: normalized
    }

    return normalized
  }

  function setWorldEventsOnState(state, events = []) {
    if (!state || typeof state !== 'object') return []

    if (!state.state || typeof state.state !== 'object') {
      state.state = {}
    }

    const normalized = cloneWorldEvents(normalizeWorldEventList(events))
    const currentCanonical = Array.isArray(state.state.世界大事) ? state.state.世界大事 : []
    const hasLegacyAliases = (
      Array.isArray(state.state.worldEvents) ||
      Array.isArray(state.worldEvents) ||
      Array.isArray(state.世界大事)
    )

    if (!Array.isArray(state.state.世界大事) || !isSameWorldEventList(currentCanonical, normalized)) {
      state.state.世界大事 = normalized
    }
    if (hasLegacyAliases) {
      delete state.state.worldEvents
      delete state.worldEvents
      delete state.世界大事
    }
    syncWorldEventsMirror(Array.isArray(state.state.世界大事) ? state.state.世界大事 : normalized)

    return Array.isArray(state.state.世界大事) ? state.state.世界大事 : normalized
  }

  function ensureWorldEventDefaults(state, options = {}) {
      if (!state || typeof state !== 'object') return
  
      const { includeConfigMirror = true } = options
  
      if (!state.state || typeof state.state !== 'object') {
        state.state = {}
      }
  
      const merged = normalizeWorldEventList(getRawWorldEventSources(state, { includeConfigMirror }).flat())
      const currentCanonical = Array.isArray(state.state.世界大事) ? state.state.世界大事 : []
      const hasLegacyAliases = (
        Array.isArray(state.state.worldEvents) ||
        Array.isArray(state.worldEvents) ||
        Array.isArray(state.世界大事)
      )
  
      if (!Array.isArray(state.state.世界大事) || !isSameWorldEventList(currentCanonical, merged)) {
        state.state.世界大事 = cloneWorldEvents(merged)
      }
  
      if (hasLegacyAliases) {
        delete state.state.worldEvents
        delete state.worldEvents
        delete state.世界大事
      }
    }

  function getWorldEvents() {
    const state = getSystemState()
    return cloneWorldEvents(state?.state?.世界大事 || [])
  }

  function setWorldEvents(events = []) {
    const state = getSystemState()
    return setWorldEventsOnState(state, events)
  }

  function upsertWorldEvent(event) {
    const nextEvents = upsertWorldEventList(getWorldEvents(), event)
    return setWorldEvents(nextEvents)
  }

  function deleteWorldEvent(eventId) {
    const nextEvents = deleteWorldEventById(getWorldEvents(), eventId)
    return setWorldEvents(nextEvents)
  }

  function normalizeNpcIdentifierText(value) {
    return String(value ?? '')
      .replace(/\r?\n/g, ' ')
      .replace(/（已离场）$/, '')
      .trim()
  }

  function getNpcReferenceDisplayName(npc = {}, fallbackId = '') {
    return normalizeNpcIdentifierText(npc?.姓名 ?? npc?.name ?? fallbackId)
  }

  function resolveExistingNpcId(npcIdentifier, state) {
    const rawIdentifier = String(npcIdentifier ?? '').trim()
    const normalizedIdentifier = normalizeNpcIdentifierText(rawIdentifier)
    const npcMap = (state?.npcs && typeof state.npcs === 'object') ? state.npcs : {}

    if (!normalizedIdentifier) {
      return {
        ok: false,
        reason: 'empty',
        rawIdentifier,
        normalizedIdentifier,
        matchedIds: []
      }
    }

    if (Object.prototype.hasOwnProperty.call(npcMap, rawIdentifier)) {
      return {
        ok: true,
        npcId: rawIdentifier,
        matchedBy: 'id',
        rawIdentifier,
        normalizedIdentifier,
        matchedIds: [rawIdentifier]
      }
    }

    if (
      normalizedIdentifier !== rawIdentifier &&
      Object.prototype.hasOwnProperty.call(npcMap, normalizedIdentifier)
    ) {
      return {
        ok: true,
        npcId: normalizedIdentifier,
        matchedBy: 'id',
        rawIdentifier,
        normalizedIdentifier,
        matchedIds: [normalizedIdentifier]
      }
    }

    const matchedIds = Object.entries(npcMap)
      .filter(([id, npc]) => getNpcReferenceDisplayName(npc, id) === normalizedIdentifier)
      .map(([id]) => id)

    if (matchedIds.length === 1) {
      return {
        ok: true,
        npcId: matchedIds[0],
        matchedBy: 'name',
        rawIdentifier,
        normalizedIdentifier,
        matchedIds
      }
    }

    return {
      ok: false,
      reason: matchedIds.length > 1 ? 'ambiguous' : 'not_found',
      rawIdentifier,
      normalizedIdentifier,
      matchedIds
    }
  }

  function warnIgnoredNpcPatchUpdate(sourceLabel, npcIdentifier, resolution) {
    const identifierLabel = normalizeNpcIdentifierText(npcIdentifier) || String(npcIdentifier ?? '').trim() || '空标识'
    if (resolution?.reason === 'ambiguous') {
      console.warn(`[VariableSystem] 已忽略${sourceLabel}中的 NPC 更新：标识“${identifierLabel}”命中多个现有 NPC。`, resolution.matchedIds)
      return
    }

    console.warn(`[VariableSystem] 已忽略${sourceLabel}中的 NPC 更新：标识“${identifierLabel}”未唯一命中现有 NPC。`)
  }

  function countNpcCreationHintFields(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return 0
    }

    const creationHintKeys = [
      '姓名', 'name',
      '性别', 'gender',
      '年龄', 'age',
      '种族', 'race',
      '种族描述', 'raceDescription',
      '职业', 'job',
      '属性', 'attributes',
      '等级', 'level',
      '经验', 'exp', 'experience',
      '冒险等级', 'adventureRank',
      '人物分类', 'category',
      '背景', 'background',
      '当前行动', 'currentAction',
      '短期目标', 'shortTermGoal',
      '长期目标', 'longTermGoal',
      '内心想法', 'thoughts',
      'location', '位置',
      '物品列表', 'items',
      '装备列表', 'equipment'
    ]

    return creationHintKeys.reduce((count, key) => count + (value[key] !== undefined ? 1 : 0), 0)
  }

  function isNpcCreationPayload(value) {
    return countNpcCreationHintFields(value) >= 2
  }

  function getCreatableNpcIdentifier(identifier) {
    return normalizeNpcIdentifierText(identifier) || String(identifier ?? '').trim()
  }

  function canCreateNpcFromRfcPatch(pathParts, operation, value) {
    return (
      Array.isArray(pathParts) &&
      pathParts[0] === 'npcs' &&
      pathParts.length === 2 &&
      ['add', 'replace'].includes(String(operation ?? '').toLowerCase()) &&
      isNpcCreationPayload(value)
    )
  }

  function createPromptSafeNpcSnapshot(npc, npcId = '') {
    if (!npc || typeof npc !== 'object') {
      return {
        姓名: normalizeNpcIdentifierText(npcId) || '未知NPC',
        人物分类: '离场',
        人物事迹: []
      }
    }

    const category = getNpcCategoryValue(npc)
    const rawName = getNpcReferenceDisplayName(npc, npcId) || '未知NPC'

    const snapshotNpc = stripProxiesAndClone(npc)
    snapshotNpc.姓名 = rawName
    if (snapshotNpc.name !== undefined) snapshotNpc.name = rawName
    snapshotNpc.人物分类 = category
    snapshotNpc.人物事迹 = normalizeNpcChronicles(
      snapshotNpc.人物事迹 ?? snapshotNpc.characterDeeds ?? snapshotNpc.deeds ?? snapshotNpc.经历列表
    )
    return snapshotNpc
  }

  function getSystemState() {
    let stateVar = store.gameGlobalVars.find(v => v.name === 'variableSystemState')
    if (!stateVar) {
      stateVar = { name: 'variableSystemState', value: stripProxiesAndClone(DEFAULT_STATE) }
      store.gameGlobalVars.push(stateVar)
    }
    // 确保基本结构存在
    if (!stateVar.value.player) stateVar.value.player = null
    if (!stateVar.value.npcs) stateVar.value.npcs = {}
    if (!stateVar.value.location || typeof stateVar.value.location !== 'object' || Array.isArray(stateVar.value.location)) {
      stateVar.value.location = stripProxiesAndClone(DEFAULT_STATE.location)
    }
    if (!stateVar.value.state) stateVar.value.state = {}
    if (stateVar.value.state.天气 === undefined && stateVar.value.state.weather === undefined) {
      stateVar.value.state.天气 = '☀️晴朗'
    }
    ensureNpcCategoryDefaults(stateVar.value)
    ensureNpcChronicleDefaults(stateVar.value)
    ensureQuestDefaults(stateVar.value)
    ensureWorldEventDefaults(stateVar.value)
    syncPlayerLocationState(stateVar.value)
    return stateVar.value
  }

  // --- Patch Processing Logic ---

  /**
   * 处理变量更新补丁
   * 支持格式：
   * 1. <variables>[ RFC 6902 Operations ]</variables>
   * 2. <patch>{ Merge Patch }</patch> (保留兼容)
   * 3. ```json ... ``` (自动检测数组或对象)
   */
  function processVariablePatch(text) {
    if (!text) {
      return {
        text,
        hasUpdates: false,
        updateCount: 0,
        rfcOperationCount: 0,
        mergePatchCount: 0
      }
    }
    
    const state = getSystemState()
    const oldNpcIds = Object.keys(state.npcs || {})
    const oldNpcIdSet = new Set(oldNpcIds)
    const oldNpcPortraitSnapshots = createNpcPortraitTrackedSnapshotMap(state.npcs || {})
    
    let cleanText = text
    let hasUpdates = false
    const rfcOperations = []
    const mergePatches = []

    const appendNormalizedPayload = (payload) => {
      if (!payload) return false

      const nextRfcOperations = Array.isArray(payload.rfcOperations) ? payload.rfcOperations : []
      const nextMergePatches = Array.isArray(payload.mergePatches) ? payload.mergePatches : []
      if (nextRfcOperations.length === 0 && nextMergePatches.length === 0) {
        return false
      }

      rfcOperations.push(...nextRfcOperations)
      mergePatches.push(...nextMergePatches)
      hasUpdates = true
      return true
    }

    const consumeBestPayloadFromText = (sourceText = '') => {
      const extracted = extractBestVariablePayload(sourceText)
      return appendNormalizedPayload(extracted)
    }

    // 1. 提取 <variables> 标签（兼容标签内混入思维链说明、代码块、路径映射对象等情况）
    const varTagRegex = /(?:<variables(?:\s[^>]*)?>|<variables|variables>)\s*([\s\S]*?)\s*(?:<\/variables\s*>|<\/variables|\/variables>)/gi
    let match
    while ((match = varTagRegex.exec(text)) !== null) {
      try {
        const content = match[1].trim()
        if (content) {
          consumeBestPayloadFromText(content)
        }
        cleanText = cleanText.replace(match[0], '')
      } catch (e) {
        console.warn('Failed to parse payload in <variables> tag', e)
      }
    }

    // 2. 提取 <patch> 标签（兼容 Merge Patch 与路径映射对象）
    const patchTagRegex = /<patch(?:\s[^>]*)?>([\s\S]*?)<\/patch\s*>/gi
    while ((match = patchTagRegex.exec(text)) !== null) {
      try {
        const content = match[1].trim()
        if (content) {
          consumeBestPayloadFromText(content)
        }
        cleanText = cleanText.replace(match[0], '')
      } catch (e) {
        console.warn('Failed to parse payload in <patch> tag', e)
      }
    }

    // 3. 提取 ```json / ``` 代码块（允许直接写 RFC Patch、Merge Patch、路径映射对象）
    const jsonBlockRegex = /```(?:json|javascript|js)?\s*([\s\S]*?)\s*```/gi
    while ((match = jsonBlockRegex.exec(cleanText)) !== null) {
      try {
        const content = match[1].trim()
        if (content) {
          consumeBestPayloadFromText(content)
        }
      } catch (e) {}
    }

    // 4. 兜底提取：允许在思维链/说明文本中直接读取裸露 JSON，
    //    包括 RFC 6902 数组、Merge Patch 对象、以及 JSON Pointer / JSONPath 键值映射对象。
    if (!hasUpdates) {
      const extracted = extractBestVariablePayload(cleanText)
      if (appendNormalizedPayload(extracted)) {
        cleanText = cleanText.replace(extracted.matchedText, '')
      }
    }

    // 5. 最后兜底：允许直接写纯文本路径赋值，例如：
    //    /player/属性/HP = 80/100
    //    $.player.金币: 150
    if (!hasUpdates) {
      const loosePathPayload = extractLoosePathAssignmentPayload(cleanText)
      if (appendNormalizedPayload(loosePathPayload)) {
        const matchedLines = Array.isArray(loosePathPayload?.matchedLines) ? loosePathPayload.matchedLines : []
        matchedLines.forEach((line) => {
          cleanText = cleanText.replace(line, '')
        })
      }
    }

    // 应用 RFC Operations
    if (rfcOperations.length > 0) {
      applyRfcPatches(rfcOperations)
    }

    // 应用 Merge Patches
    if (mergePatches.length > 0) {
      mergePatches.forEach(patch => applyMergePatch(patch))
    }

    // 检查是否有升级 (无论 RFC 还是 Merge Patch，只要有更新就检查)
    if (hasUpdates) {
      ensureQuestDefaults(state)
      ensureWorldEventDefaults(state)
      syncPlayerLocationState(state)
      checkLevelUp()
      syncCharacterDataFromPlayer()
      
      // 通知变量面板刷新当前快照数据
      notifyVariableStateChanged()
      
      // 检查是否有新增的、没有画像的 NPC，或需要自动更新画像的 NPC
      const currentNpcIds = Object.keys(state.npcs || {})
      const npcsToGenerate = currentNpcIds.filter((id) => {
        const npc = state.npcs[id]
        return npc && !npc.portraitUrl
      })
      const missingPortraitIdSet = new Set(npcsToGenerate)
      const npcsToAutoUpdate = currentNpcIds.filter((id) => {
        if (!oldNpcIdSet.has(id) || missingPortraitIdSet.has(id)) return false
        return hasNpcPortraitTrackedFieldsChanged(oldNpcPortraitSnapshots[id], state.npcs[id])
      })

      scheduleNpcPortraitGeneration(npcsToGenerate, {
        stateSnapshot: state
      })
      scheduleNpcPortraitGeneration(npcsToAutoUpdate, {
        requireAutoUpdate: true,
        stateSnapshot: state
      })
    }

    return {
      text: cleanText,
      hasUpdates,
      updateCount: rfcOperations.length + mergePatches.length,
      rfcOperationCount: rfcOperations.length,
      mergePatchCount: mergePatches.length
    }
  }

  function extractBestVariablePayload(text = '') {
    const candidates = collectJsonPayloadCandidates(text)
    let bestMatch = null

    candidates.forEach((candidate) => {
      try {
        const parsed = JSON.parse(candidate.text)
        const normalized = normalizeVariablePayload(parsed)
        if (!normalized) return

        const score = (
          normalized.rfcOperations.length * 10000 +
          normalized.mergePatches.length * 5000 +
          candidate.text.length
        )

        if (!bestMatch || score > bestMatch.score || (score === bestMatch.score && candidate.index > bestMatch.index)) {
          bestMatch = {
            ...normalized,
            matchedText: candidate.rawText,
            score,
            index: candidate.index
          }
        }
      } catch (error) {}
    })

    return bestMatch
  }

  function collectJsonPayloadCandidates(text = '') {
    const source = String(text ?? '')
    const trimmed = source.trim()
    if (!trimmed) return []

    const candidates = []
    const seen = new Set()

    const pushCandidate = (candidateText, index = -1, rawText = candidateText) => {
      const normalizedText = String(candidateText ?? '').trim()
      if (!normalizedText) return

      const dedupeKey = `${index}::${normalizedText}`
      if (seen.has(dedupeKey)) return
      seen.add(dedupeKey)

      candidates.push({
        text: normalizedText,
        rawText: String(rawText ?? candidateText),
        index
      })
    }

    const unfenced = trimmed
      .replace(/^```(?:json|javascript|js)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim()

    if (unfenced) {
      pushCandidate(unfenced, source.indexOf(unfenced), unfenced)
    }

    extractBalancedJsonBlocks(source).forEach((block) => {
      pushCandidate(block.text, block.index, block.rawText)
    })

    return candidates
  }

  function extractBalancedJsonBlocks(text = '') {
    const source = String(text ?? '')
    const results = []
    const seen = new Set()

    for (let index = 0; index < source.length; index += 1) {
      const char = source[index]
      if (char !== '{' && char !== '[') continue

      const block = extractBalancedJsonBlockFromIndex(source, index)
      if (!block) continue

      const normalizedText = block.trim()
      if (!normalizedText) continue

      const dedupeKey = `${index}::${normalizedText}`
      if (seen.has(dedupeKey)) continue
      seen.add(dedupeKey)

      results.push({
        text: normalizedText,
        rawText: block,
        index
      })
    }

    return results
  }

  function extractBalancedJsonBlockFromIndex(text = '', startIndex = 0) {
    const source = String(text ?? '')
    const firstChar = source[startIndex]
    if (firstChar !== '{' && firstChar !== '[') return ''

    const stack = []
    let inString = false
    let escaped = false

    for (let index = startIndex; index < source.length; index += 1) {
      const char = source[index]

      if (inString) {
        if (escaped) {
          escaped = false
          continue
        }
        if (char === '\\') {
          escaped = true
          continue
        }
        if (char === '"') {
          inString = false
        }
        continue
      }

      if (char === '"') {
        inString = true
        continue
      }

      if (char === '{' || char === '[') {
        stack.push(char)
        continue
      }

      if (char === '}' || char === ']') {
        const last = stack[stack.length - 1]
        if (!last) return ''
        if ((char === '}' && last !== '{') || (char === ']' && last !== '[')) {
          return ''
        }
        stack.pop()
        if (stack.length === 0) {
          return source.slice(startIndex, index + 1)
        }
      }
    }

    return ''
  }

  function normalizeVariablePayload(data) {
    const normalized = {
      rfcOperations: [],
      mergePatches: []
    }

    collectVariablePayloads(data, normalized)
    if (normalized.rfcOperations.length === 0 && normalized.mergePatches.length === 0) {
      return null
    }
    return normalized
  }

  function collectVariablePayloads(data, target, depth = 0) {
    if (depth > 4 || data === null || data === undefined) return

    if (Array.isArray(data)) {
      const operations = normalizeRfcOperationList(data)
      if (operations.length > 0) {
        target.rfcOperations.push(...operations)
      }
      return
    }

    if (typeof data !== 'object') return

    const singleOperation = normalizeSingleVariableOperation(data)
    if (singleOperation) {
      target.rfcOperations.push(singleOperation)
      return
    }

    const wrapperKeys = [
      'operations',
      'ops',
      'jsonPatch',
      'json_patch',
      'rfc6902',
      'variablePatch',
      'variablePatches',
      'variables',
      'updates',
      'variableUpdates',
      'patches',
      'patch',
      'mergePatch'
    ]
    let matchedWrapper = false

    wrapperKeys.forEach((key) => {
      if (data[key] === undefined) return
      matchedWrapper = true
      collectVariablePayloads(data[key], target, depth + 1)
    })

    if (matchedWrapper) return

    if (isPathStylePatchMap(data)) {
      const operations = convertPathMapToRfcOperations(data)
      if (operations.length > 0) {
        target.rfcOperations.push(...operations)
        return
      }
    }

    if (isPatchData(data)) {
      target.mergePatches.push(data)
    }
  }

  function normalizeRfcOperationList(operations = []) {
    if (!Array.isArray(operations)) return []
    return operations
      .map(operation => normalizeSingleVariableOperation(operation))
      .filter(Boolean)
  }

  function normalizeSingleVariableOperation(operation) {
    if (!operation || typeof operation !== 'object' || Array.isArray(operation)) return null

    const rawPath = (
      operation.path ??
      operation.jsonPath ??
      operation.jsonpath ??
      operation.jsonPointer ??
      operation.jsonpointer ??
      operation.json_path ??
      operation.pointer ??
      operation.targetPath ??
      operation.key
    )
    const path = normalizeVariableUpdatePath(rawPath)
    if (!path) return null

    const normalizedOp = normalizeVariableOperationName(
      operation.op ?? operation.operation ?? operation.action ?? operation.type,
      path,
      operation
    )
    if (!normalizedOp) return null

    if (normalizedOp === 'remove') {
      return { op: 'remove', path }
    }

    const hasValue = (
      Object.prototype.hasOwnProperty.call(operation, 'value') ||
      Object.prototype.hasOwnProperty.call(operation, 'newValue')
    )
    if (!hasValue) return null

    return {
      op: normalizedOp,
      path,
      value: Object.prototype.hasOwnProperty.call(operation, 'value') ? operation.value : operation.newValue
    }
  }

  function normalizeVariableOperationName(rawOperation, path = '', payload = null) {
    const normalized = String(rawOperation ?? '').trim().toLowerCase()
    const hasValue = payload && (
      Object.prototype.hasOwnProperty.call(payload, 'value') ||
      Object.prototype.hasOwnProperty.call(payload, 'newValue')
    )

    if (!normalized) {
      if (!hasValue) return null
      return path.endsWith('/-') ? 'add' : 'replace'
    }

    if (['replace', 'set', 'update', 'merge'].includes(normalized)) return 'replace'
    if (['add', 'append', 'push', 'insert'].includes(normalized)) return 'add'
    if (['remove', 'delete', 'unset'].includes(normalized)) return 'remove'
    return null
  }

  function normalizeVariableUpdatePath(path = '') {
    const rawPath = String(path ?? '').trim()
    if (!rawPath) return ''
    if (rawPath.startsWith('/')) return rawPath

    const hasExplicitPathSyntax = rawPath.startsWith('$') || /[./[\]]/.test(rawPath)
    if (!hasExplicitPathSyntax) return ''

    let candidate = rawPath
    if (candidate.startsWith('$')) {
      candidate = candidate.slice(1)
      if (candidate.startsWith('.')) {
        candidate = candidate.slice(1)
      }
    }

    candidate = candidate.trim()
    if (!candidate) return ''
    if (candidate.startsWith('/')) return candidate

    const segments = []
    let buffer = ''

    const pushBuffer = () => {
      const segment = buffer.trim()
      if (segment) {
        segments.push(segment)
      }
      buffer = ''
    }

    for (let index = 0; index < candidate.length; index += 1) {
      const char = candidate[index]

      if (char === '.' || char === '/') {
        pushBuffer()
        continue
      }

      if (char === '[') {
        pushBuffer()
        let endIndex = index + 1
        let inQuote = false
        let quoteChar = ''
        let escaped = false

        while (endIndex < candidate.length) {
          const nextChar = candidate[endIndex]

          if (inQuote) {
            if (escaped) {
              escaped = false
            } else if (nextChar === '\\') {
              escaped = true
            } else if (nextChar === quoteChar) {
              inQuote = false
            }
            endIndex += 1
            continue
          }

          if (nextChar === '"' || nextChar === "'") {
            inQuote = true
            quoteChar = nextChar
            endIndex += 1
            continue
          }

          if (nextChar === ']') {
            break
          }

          endIndex += 1
        }

        if (endIndex >= candidate.length) {
          buffer += candidate.slice(index)
          break
        }

        let segment = candidate.slice(index + 1, endIndex).trim()
        if (
          (segment.startsWith('"') && segment.endsWith('"')) ||
          (segment.startsWith("'") && segment.endsWith("'"))
        ) {
          segment = segment.slice(1, -1)
        }
        if (segment) {
          segments.push(segment)
        }

        index = endIndex
        continue
      }

      buffer += char
    }

    pushBuffer()
    if (segments.length === 0) return ''

    return `/${segments.map(escapeJsonPointerSegment).join('/')}`
  }

  function escapeJsonPointerSegment(segment = '') {
    return String(segment).replace(/~/g, '~0').replace(/\//g, '~1')
  }

  function convertPathMapToRfcOperations(data = {}) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return []

    return Object.entries(data)
      .map(([rawPath, rawValue]) => {
        const path = normalizeVariableUpdatePath(rawPath)
        if (!path) return null

        if (
          rawValue &&
          typeof rawValue === 'object' &&
          !Array.isArray(rawValue) &&
          (
            Object.prototype.hasOwnProperty.call(rawValue, 'value') ||
            Object.prototype.hasOwnProperty.call(rawValue, 'newValue') ||
            Object.prototype.hasOwnProperty.call(rawValue, 'op') ||
            Object.prototype.hasOwnProperty.call(rawValue, 'operation') ||
            Object.prototype.hasOwnProperty.call(rawValue, 'action')
          )
        ) {
          return normalizeSingleVariableOperation({
            path,
            op: rawValue.op ?? rawValue.operation ?? rawValue.action,
            value: rawValue.value,
            newValue: rawValue.newValue
          })
        }

        return {
          op: path.endsWith('/-') ? 'add' : 'replace',
          path,
          value: rawValue
        }
      })
      .filter(Boolean)
  }

  function isPathStylePatchMap(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return false
    const keys = Object.keys(data)
    if (keys.length === 0) return false
    return keys.every((key) => Boolean(normalizeVariableUpdatePath(key)))
  }

  function extractLoosePathAssignmentPayload(text = '') {
    const source = String(text ?? '')
    if (!source.trim()) return null

    const operations = []
    const matchedLines = []

    source.split(/\r?\n/).forEach((line) => {
      const parsed = parseLoosePathAssignmentLine(line)
      if (!parsed) return
      operations.push(parsed.operation)
      matchedLines.push(parsed.matchedLine)
    })

    if (operations.length === 0) return null

    return {
      rfcOperations: operations,
      mergePatches: [],
      matchedLines
    }
  }

  function parseLoosePathAssignmentLine(line = '') {
    const trimmed = String(line ?? '').trim()
    if (!trimmed) return null
    if (trimmed.startsWith('```') || trimmed.startsWith('<') || trimmed.startsWith('{') || trimmed.startsWith('[')) {
      return null
    }

    const candidate = trimmed.replace(/^[-*]\s+/, '')
    const separators = ['=>', '=', ':']

    let separator = ''
    let separatorIndex = -1

    separators.some((currentSeparator) => {
      const currentIndex = candidate.indexOf(currentSeparator)
      if (currentIndex <= 0) return false
      separator = currentSeparator
      separatorIndex = currentIndex
      return true
    })

    if (separatorIndex <= 0) return null

    const rawPath = candidate.slice(0, separatorIndex).trim()
    const path = normalizeVariableUpdatePath(rawPath)
    if (!path) return null

    const rawValueText = candidate.slice(separatorIndex + separator.length).trim().replace(/,$/, '')
    if (!rawValueText) return null

    if (/^(remove|delete|unset)$/i.test(rawValueText)) {
      return {
        operation: { op: 'remove', path },
        matchedLine: line
      }
    }

    return {
      operation: {
        op: path.endsWith('/-') ? 'add' : 'replace',
        path,
        value: parseLoosePathAssignmentValue(rawValueText)
      },
      matchedLine: line
    }
  }

  function parseLoosePathAssignmentValue(valueText = '') {
    const normalizedText = String(valueText ?? '').trim()
    if (!normalizedText) return ''

    const isJsonLiteral = /^(true|false|null|-?\d+(?:\.\d+)?)$/i.test(normalizedText)
    const isJsonContainer = (
      (normalizedText.startsWith('{') && normalizedText.endsWith('}')) ||
      (normalizedText.startsWith('[') && normalizedText.endsWith(']')) ||
      (normalizedText.startsWith('"') && normalizedText.endsWith('"'))
    )

    if (isJsonLiteral || isJsonContainer) {
      try {
        return JSON.parse(normalizedText)
      } catch (error) {}
    }

    if (
      (normalizedText.startsWith('"') && normalizedText.endsWith('"')) ||
      (normalizedText.startsWith("'") && normalizedText.endsWith("'")) ||
      (normalizedText.startsWith('`') && normalizedText.endsWith('`'))
    ) {
      return normalizedText.slice(1, -1)
    }

    return normalizedText
  }

  function isPatchData(data) {
    const keywords = [
      'player', 'npcs', 'inventory', 'skills', 'quest', 'quests', 'tasks', 'attributes', 'target', 'state', 'time', 'location',
      'worldEvents', 'worldevents', '世界大事',
      '玩家', 'NPC列表', '物品栏', '技能列表', '任务', '任务列表', '属性', '目标', '状态'
    ]
    return Object.keys(data).some(k => keywords.includes(k))
  }

  // --- RFC 6902 Implementation ---

  function applyRfcPatches(operations) {
    const state = getSystemState()
    const activeDlcVariableDesign = getActiveDlcVariableDesign()
    let locationSyncSource = null

    ensureQuestDefaults(state)
    ensureWorldEventDefaults(state)
    
    operations.forEach(op => {
      try {
        if (!op.path || !op.op) return

        const normalizedPath = mapDlcVariablePath(op.path, activeDlcVariableDesign, 'toCanonical')
        const normalizedOp = {
          ...op,
          path: normalizedPath,
          value: normalizeRfcPatchValueWithDlcDesign(normalizedPath, op.value, activeDlcVariableDesign)
        }

        if (!normalizedOp.path) return

        const worldEventTarget = extractWorldEventOperationTarget(normalizedOp.path)
        if (worldEventTarget?.selector) {
          if (!state.state || typeof state.state !== 'object') {
            state.state = {}
          }
          if (!Array.isArray(state.state.世界大事)) {
            state.state.世界大事 = []
          }
          applyWorldEventPatchOperation(state.state.世界大事, normalizedOp)
          return
        }
        
        // 解析路径: /player/attributes/HP 或 /npcs/npc_1/attributes/HP
        const pathParts = normalizedOp.path.split('/').filter(p => p)
        if (pathParts.length === 0) return

        const rootKey = String(pathParts[0] || '').toLowerCase()

        // Normalize root key to canonical name
        if (rootKey === 'player') {
          pathParts[0] = 'player'
        } else if (rootKey === 'npcs') {
          pathParts[0] = 'npcs'
        }

        // 兼容根级 worldEvents / 世界大事 RFC Patch 写法
        if (pathParts[0] === '世界大事' || rootKey === 'worldevents') {
          pathParts.unshift('state')
          pathParts[1] = '世界大事'
        }

        if (pathParts[0] === 'state') {
          const stateKey = String(pathParts[1] || '').toLowerCase()
          if (pathParts[1] === 'worldEvents' || stateKey === 'worldevents') {
            pathParts[1] = '世界大事'
          }
        }

        normalizeQuestPathParts(pathParts)

        if (pathParts[0] === 'npcs' && pathParts.length >= 2) {
          const npcResolution = resolveExistingNpcId(pathParts[1], state)
          if (!npcResolution.ok) {
            if (canCreateNpcFromRfcPatch(pathParts, normalizedOp.op, normalizedOp.value)) {
              const creatableNpcId = getCreatableNpcIdentifier(pathParts[1])
              if (!creatableNpcId) {
                warnIgnoredNpcPatchUpdate('RFC 补丁', pathParts[1], npcResolution)
                return
              }
              pathParts[1] = creatableNpcId
            } else {
              warnIgnoredNpcPatchUpdate('RFC 补丁', pathParts[1], npcResolution)
              return
            }
          } else {
            pathParts[1] = npcResolution.npcId
          }
        }

        if (
          pathParts[0] === 'player' &&
          ['location', '位置', 'currentLocation'].includes(pathParts[1])
        ) {
          locationSyncSource = 'player'
        } else if (
          pathParts[0] === 'player' &&
          pathParts.length === 1 &&
          op.value &&
          typeof op.value === 'object' &&
          !Array.isArray(op.value) &&
          (op.value.location !== undefined || op.value.位置 !== undefined || op.value.currentLocation !== undefined)
        ) {
          locationSyncSource = 'player'
        } else if (pathParts[0] === 'location') {
          locationSyncSource = 'root'
        }

        // 执行操作
        applyOperation(state, pathParts, normalizedOp.op, normalizedOp.value)
        
      } catch (e) {
        console.error('RFC Patch Error:', op, e)
      }
    })

    ensureQuestDefaults(state)
    ensureWorldEventDefaults(state)
    syncPlayerLocationState(state, { source: locationSyncSource || 'best_effort' })
  }

  function applyOperation(obj, pathParts, operation, value) {
    if (pathParts.length === 0) return
    
    const key = pathParts[0]
    
    if (pathParts.length === 1) {
      // 最后一级,执行操作
      switch (operation) {
        case 'add':
          if (Array.isArray(obj)) {
            if (key === '-') {
              obj.push(value)
            } else {
              const idx = parseInt(key)
              if (!isNaN(idx)) obj.splice(idx, 0, value)
            }
          } else {
            obj[key] = value
          }
          break
        case 'replace':
          // 支持增量更新: "+10", "-5"
          if (typeof value === 'string' && /^[+-]\d+/.test(value)) {
            const current = Number(obj[key]) || 0
            const delta = Number(value)
            if (!isNaN(delta)) {
              obj[key] = current + delta
            }
          } else {
            obj[key] = value
          }
          break
        case 'remove':
          if (Array.isArray(obj)) {
            const idx = parseInt(key)
            if (!isNaN(idx)) obj.splice(idx, 1)
          } else {
            delete obj[key]
          }
          break
      }
    } else {
      // 递归到下一级
      if (obj[key] === undefined || obj[key] === null) {
        // 自动创建中间对象
        const nextKey = pathParts[1]
        obj[key] = (nextKey === '-' || !isNaN(parseInt(nextKey))) ? [] : {}
      }
      applyOperation(obj[key], pathParts.slice(1), operation, value)
    }
  }

  // --- Merge Patch Implementation ---

  function applyMergePatch(patch) {
    const state = getSystemState()
    let locationSyncSource = null
    
    // 处理玩家属性
    if (patch.player) {
      if (!state.player) state.player = {}
      deepMerge(state.player, patch.player)
      if (patch.player.location !== undefined || patch.player.位置 !== undefined || patch.player.currentLocation !== undefined) {
        locationSyncSource = 'player'
      }
      notifyRuntimeState('玩家数据已更新', 'success')
    }

    const questPatch = (
      patch?.player?.quests ??
      patch?.player?.quest ??
      patch?.player?.tasks ??
      patch?.player?.任务列表 ??
      patch?.player?.任务 ??
      patch?.quests ??
      patch?.quest ??
      patch?.tasks ??
      patch?.任务列表 ??
      patch?.任务
    )
    if (questPatch !== undefined) {
      if (!state.player || typeof state.player !== 'object') {
        state.player = {}
      }
      setQuestListOnPlayer(state.player, questPatch)
      notifyRuntimeState('任务列表已更新')
    }

    if (patch.location && typeof patch.location === 'object') {
      if (!state.location || typeof state.location !== 'object') {
        state.location = {}
      }
      deepMerge(state.location, patch.location)
      locationSyncSource = 'root'
      notifyRuntimeState('位置信息已更新')
    }
    
    // 处理 NPC
    if (patch.npcs && typeof patch.npcs === 'object' && !Array.isArray(patch.npcs)) {
      let hasNpcUpdates = false

      Object.entries(patch.npcs).forEach(([identifier, data]) => {
        const npcResolution = resolveExistingNpcId(identifier, state)

        let npcId = npcResolution.npcId
        if (!npcResolution.ok) {
          if (!isNpcCreationPayload(data)) {
            warnIgnoredNpcPatchUpdate('合并补丁', identifier, npcResolution)
            return
          }

          npcId = getCreatableNpcIdentifier(identifier)
          if (!npcId) {
            warnIgnoredNpcPatchUpdate('合并补丁', identifier, npcResolution)
            return
          }
        }

        if (!state.npcs[npcId]) state.npcs[npcId] = {}
        deepMerge(state.npcs[npcId], data)
        hasNpcUpdates = true
      })

      if (hasNpcUpdates) {
        notifyRuntimeState('NPC 数据已更新')
      }
    }

    // 处理全局状态
    if (patch.state && typeof patch.state === 'object') {
      if (!state.state) state.state = {}
      const nextStatePatch = { ...patch.state }
      delete nextStatePatch.世界大事
      delete nextStatePatch.worldEvents
      if (Object.keys(nextStatePatch).length > 0) {
        deepMerge(state.state, nextStatePatch)
        notifyRuntimeState('全局状态已更新')
      }
    }

    // 处理世界大事
    const worldEventsPatch = (
      patch?.state?.世界大事 ??
      patch?.state?.worldEvents ??
      patch?.worldEvents ??
      patch?.世界大事
    )
    if (worldEventsPatch !== undefined) {
      setWorldEventsOnState(state, worldEventsPatch)
      notification.info('世界大事已更新')
    }
    
    // 处理物品
    if (patch.inventory) {
      if (!state.player) state.player = { inventory: [] }
      if (!state.player.inventory) state.player.inventory = []
      if (Array.isArray(patch.inventory)) {
        patch.inventory.forEach(item => {
          if (!item.id) item.id = crypto.randomUUID()
          state.player.inventory.push(item)
        })
      }
      notification.info('物品已更新')
    }

    ensureQuestDefaults(state)
    ensureWorldEventDefaults(state)
    syncPlayerLocationState(state, { source: locationSyncSource || 'best_effort' })
  }

  function deepMerge(target, source) {
    Object.entries(source).forEach(([key, value]) => {
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        if (!target[key] || typeof target[key] !== 'object') {
          target[key] = {}
        }
        deepMerge(target[key], value)
      } else {
        // 支持增量更新
        if (typeof value === 'string' && /^[+-]\d+/.test(value)) {
          const current = Number(target[key]) || 0
          const delta = Number(value)
          if (!isNaN(delta)) {
            target[key] = current + delta
            return
          }
        }
        target[key] = value
      }
    })
  }

  // --- Query Helpers ---

  function getPlayerData() {
    const state = getSystemState()
    return state.player
  }

  function getAllCharacters() {
    const state = getSystemState()
    const characters = []
    
    // 添加玩家
    if (state.player) {
      characters.push({
        ...state.player,
        id: 'Player',
        isPlayer: true
      })
    }
    
    // 添加 NPC
    Object.entries(state.npcs || {}).forEach(([id, npc]) => {
      characters.push({
        ...npc,
        id,
        isPlayer: false
      })
    })
    
    return characters
  }

  function updateAttributes(charId, attrs) {
    const state = getSystemState()
    
    let target
    if (charId === 'Player' || charId === 'player' || charId === '玩家') {
      if (!state.player) state.player = { 属性: {} }
      if (!state.player.属性) state.player.属性 = {}
      target = state.player.属性
    } else {
      if (!state.npcs[charId]) state.npcs[charId] = { 属性: {} }
      if (!state.npcs[charId].属性) state.npcs[charId].属性 = {}
      target = state.npcs[charId].属性
    }
    
    Object.entries(attrs).forEach(([key, val]) => {
      // 处理 x/x 格式的属性 (如 HP, MP)
      const currentVal = target[key]
      if (typeof currentVal === 'string' && currentVal.includes('/')) {
        const parts = currentVal.split('/')
        if (parts.length === 2) {
          const current = Number(parts[0])
          const max = Number(parts[1])
          
          if (!isNaN(current) && !isNaN(max)) {
            // 增量更新
            if (typeof val === 'string' && /^[+-]\d+/.test(val)) {
              const delta = Number(val)
              if (!isNaN(delta)) {
                const newCurrent = Math.min(Math.max(0, current + delta), max)
                target[key] = `${newCurrent}/${max}`
                return
              }
            }
            // 直接数值更新 (更新当前值)
            if (typeof val === 'number') {
              const newCurrent = Math.min(Math.max(0, val), max)
              target[key] = `${newCurrent}/${max}`
              return
            }
          }
        }
      }

      // 支持增量更新
      if (typeof val === 'string' && /^[+-]\d+/.test(val)) {
        const current = Number(target[key]) || 0
        const delta = Number(val)
        if (!isNaN(delta)) {
          target[key] = current + delta
          return
        }
      }
      target[key] = val
    })
    
    notification.success('属性已更新')
  }

  // --- Variables List (for UI) ---

  function getVariablesList() {
    const player = getPlayerData()
    if (!player || !player.属性) return []
    return Object.entries(player.属性).map(([key, value]) => ({
      key,
      value,
      desc: '',
      source: 'attributes'
    }))
  }

  function saveVariablesList(vars) {
    const state = getSystemState()
    if (!state.player) state.player = { 属性: {} }
    if (!state.player.属性) state.player.属性 = {}
    
    vars.forEach(v => {
      if (v.key) {
        let val = v.value
        if (!isNaN(Number(val)) && val !== '') val = Number(val)
        state.player.属性[v.key] = val
      }
    })
    return true
  }

  function getDefaultVariables() {
    return [
      { key: 'HP', value: '100/100', desc: '生命值 (当前/最大)' },
      { key: 'MP', value: '50/50', desc: '魔力值 (当前/最大)' },
      { key: '体质', value: 10, desc: '物理防御力 (VIT)' },
      { key: '金币', value: 0, desc: '持有金币数量' },
      { key: '冒险等级', value: '无', desc: '冒险者公会评定的等级 (F~S)' },
      { key: '好感度', value: 0, desc: '角色对玩家的好感度' },
      { key: '状态', value: '正常', desc: '角色当前状态 (正常/受伤/中毒等)' },
      { key: '力量', value: 10, desc: '基础属性：影响物理攻击和血量' },
      { key: '敏捷', value: 10, desc: '基础属性：影响物理攻击' },
      { key: '体质', value: 10, desc: '基础属性：影响血量和体质' },
      { key: '智力', value: 10, desc: '基础属性：影响魔力' },
      { key: '魅力', value: 10, desc: '基础属性：影响精神' },
      { key: '法力', value: 10, desc: '基础属性：影响魔力和精神' }
      ,{ key: '种族描述', value: '', desc: '角色的种族背景和外貌特征描述' }
      ,{ key: '种族效果', value: '', desc: '种族带来的特殊能力或被动效果' }
      ,{ key: '种族特性', value: [], desc: '种族特有的标签列表 (如: 夜视, 长寿)' }
    ]
  }

  /**
   * 获取默认技能结构
   * @returns {Object} 默认技能对象
   */
  function getDefaultSkill() {
    return {
      技能名称: '',
      技能类型: '主动', // 主动/被动/特殊
      技能等级: 1,
      技能熟练度: 0, // 0-100
      技能描述: '',
      技能效果: '',
      吟唱时间: '即时' // 即时/短/中/长
    }
  }

  /**
   * 处理属性格式，确保 HP/MP 为 x/x 格式
   */
  function processAttributes(attrs) {
    if (!attrs) return null
    const newAttrs = { ...attrs }
    
    // 处理 HP (如果为纯数字)
    if (newAttrs['HP'] !== undefined && typeof newAttrs['HP'] === 'number') {
      newAttrs['HP'] = `${newAttrs['HP']}/${newAttrs['HP']}`
    }
    // 处理 MP (如果为纯数字)
    if (newAttrs['MP'] !== undefined && typeof newAttrs['MP'] === 'number') {
      newAttrs['MP'] = `${newAttrs['MP']}/${newAttrs['MP']}`
    }
    
    return newAttrs
  }

  // --- Character Management ---

  function addCharacter(charData) {
    const state = getSystemState()
    const id = charData.id || `npc_${Date.now()}`
    
    // 处理属性
    let attributes = charData.attributes || charData.属性 || {
        '力量': 10,
        '敏捷': 10,
        '体质': 10,
        '智力': 10,
        '魅力': 10,
        '法力': 10,
        'HP': '50/50',
        'MP': '20/20',
        '物理': 10,
        '体质': 10,
        '精神': 10,
        '好感度': 0,
        '状态': '正常'
      }
      
    attributes = processAttributes(attributes)

    state.npcs[id] = {
      姓名: charData.name || charData.姓名 || '新角色',
      性别: charData.gender || charData.性别 || '未知',
      年龄: (() => {
        const parsed = Number(charData.age ?? charData.年龄)
        return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : 18
      })(),
      种族: charData.race || charData.种族 || '人类',
      种族描述: charData.raceDescription || charData.种族描述 || '',
      种族特性: charData.raceTraits || charData.种族特性 || [],
      种族效果: charData.raceEffect || charData.种族效果 || '',
      职业: charData.job || charData.职业 || '平民',
      等级: (() => {
        const parsed = Number(charData.level ?? charData.等级)
        return Number.isFinite(parsed) ? Math.max(1, Math.floor(parsed)) : 1
      })(),
      冒险等级: charData.adventureRank || charData.冒险等级 || '无',
      人物分类: normalizeNpcCategoryValue(charData.人物分类 || charData.category || charData.在场状态),
      属性: attributes,
      背景: charData.background || charData.背景 || '',
      性格: charData.personality || charData.性格 || '',
      物品列表: Array.isArray(charData.items || charData.物品列表 || charData.inventory)
        ? (charData.items || charData.物品列表 || charData.inventory)
        : [],
      装备列表: (
        (charData.equipment || charData.装备列表) &&
        typeof (charData.equipment || charData.装备列表) === 'object' &&
        !Array.isArray(charData.equipment || charData.装备列表)
      )
        ? (charData.equipment || charData.装备列表)
        : { main_hand: null, off_hand: null, head: null, body: null, neck: null },
      天赋: Array.isArray(charData.talents || charData.天赋) ? (charData.talents || charData.天赋) : [],
      技能列表: Array.isArray(charData.skills || charData.技能列表) ? (charData.skills || charData.技能列表) : [],
      内心想法: charData.thoughts || charData.内心想法 || '',
      穿着: charData.clothing || charData.穿着 || '',
      外貌: charData.appearance || charData.外貌 || '',
      性经验: charData.sexualExperience || charData.性经验 || '',
      当前行动: charData.currentAction || charData.当前行动 || '',
      短期目标: charData.shortTermGoal || charData.短期目标 || '',
      长期目标: charData.longTermGoal || charData.长期目标 || '',
      location: (() => {
        const location = charData.location || charData.位置 || charData.currentLocation
        if (location && typeof location === 'object') {
          return {
            region: location.region || location.主疆域 || '未知',
            subRegion: location.subRegion || location.下级区域 || '未知',
            detail: location.detail || location.详细位置 || '未知',
            coordinates: {
              x: Number(location.coordinates?.x ?? location.coords?.x ?? location.x) || 0,
              y: Number(location.coordinates?.y ?? location.coords?.y ?? location.y) || 0
            }
          }
        }
        return {
          region: '未知',
          subRegion: '未知',
          detail: '未知',
          coordinates: { x: 0, y: 0 }
        }
      })(),
      人物事迹: normalizeNpcChronicles(
        charData.人物事迹 ?? charData.characterDeeds ?? charData.deeds ?? charData.经历列表
      )
    }

    // 自动生成人物画像（异步，不阻塞角色创建流程）
    // 使用动态导入避免循环依赖（useCharacterPortrait 导入了 useVariableSystem）
    import('./useCharacterPortrait').then(({ useCharacterPortrait }) => {
      const portraitGen = useCharacterPortrait()
      
      // 注意: autoGeneratePortrait 内部会检查 isPortraitGenEnabled()，
      // 但由于是在新增加 NPC 之后触发，我们需要将快照内容和最新剧情传进去，或者在生成画像的地方获取最新信息
      portraitGen.autoGeneratePortrait(id, state.npcs[id])
    }).catch(e => {
      console.warn('[VariableSystem] 人物画像自动生成模块加载失败:', e)
    })

    return id
  }

  function deleteCharacter(id) {
    const state = getSystemState()
    if (state.npcs[id]) {
      delete state.npcs[id]
    }
  }

  function updateCharacterData(id, data) {
    const state = getSystemState()
    const previousNpcPortraitSnapshot = (
      id !== 'Player' &&
      id !== 'player' &&
      state.npcs[id]
    )
      ? createNpcPortraitTrackedSnapshot(state.npcs[id])
      : null

    let normalizedData = data
    if (data && typeof data === 'object') {
      normalizedData = { ...data }

      const hasCharacterDeedsField = (
        data.人物事迹 !== undefined ||
        data.characterDeeds !== undefined ||
        data.deeds !== undefined ||
        data.经历列表 !== undefined
      )

      if (hasCharacterDeedsField) {
        normalizedData.人物事迹 = normalizeNpcChronicles(
          data.人物事迹 ?? data.characterDeeds ?? data.deeds ?? data.经历列表
        )
      }

      const ageValue = data.年龄 ?? data.age
      if (ageValue !== undefined) {
        const parsedAge = Number(ageValue)
        if (Number.isFinite(parsedAge)) {
          normalizedData.年龄 = Math.max(0, Math.floor(parsedAge))
        }
      }

      const levelValue = data.等级 ?? data.level
      if (levelValue !== undefined) {
        const parsedLevel = Number(levelValue)
        if (Number.isFinite(parsedLevel)) {
          normalizedData.等级 = Math.max(1, Math.floor(parsedLevel))
        } else {
          // 保留字符串等级（如"炼气一层"、"境界层数3"等非纯数值）
          normalizedData.等级 = levelValue
        }
      }

      const expValue = data.经验 ?? data.exp ?? data.experience
      if (expValue !== undefined) {
        const parsedExp = Number(expValue)
        normalizedData.经验 = Number.isFinite(parsedExp) ? Math.max(0, Math.floor(parsedExp)) : 0
      }

      if (data.冒险等级 !== undefined || data.adventureRank !== undefined) {
        normalizedData.冒险等级 = data.冒险等级 ?? data.adventureRank
      }

      if (data.背景 !== undefined || data.background !== undefined) {
        normalizedData.背景 = data.背景 ?? data.background
      }

      if (data.性格 !== undefined || data.personality !== undefined) {
        normalizedData.性格 = data.性格 ?? data.personality
      }

      if (data.穿着 !== undefined || data.clothing !== undefined || data.outfit !== undefined) {
        normalizedData.穿着 = data.穿着 ?? data.clothing ?? data.outfit
      }

      if (data.外貌 !== undefined || data.appearance !== undefined) {
        normalizedData.外貌 = data.外貌 ?? data.appearance
      }

      if (data.性经验 !== undefined || data.sexualExperience !== undefined) {
        normalizedData.性经验 = data.性经验 ?? data.sexualExperience
      }

      if (data.当前行动 !== undefined || data.currentAction !== undefined) {
        normalizedData.当前行动 = data.当前行动 ?? data.currentAction
      }

      if (data.短期目标 !== undefined || data.shortTermGoal !== undefined) {
        normalizedData.短期目标 = data.短期目标 ?? data.shortTermGoal
      }

      if (data.长期目标 !== undefined || data.longTermGoal !== undefined) {
        normalizedData.长期目标 = data.长期目标 ?? data.longTermGoal
      }

      if (data.内心想法 !== undefined || data.thoughts !== undefined || data.innerThoughts !== undefined) {
        normalizedData.内心想法 = data.内心想法 ?? data.thoughts ?? data.innerThoughts
      }

      if (data.种族描述 !== undefined || data.raceDescription !== undefined) {
        normalizedData.种族描述 = data.种族描述 ?? data.raceDescription
      }

      if (data.种族效果 !== undefined || data.raceEffect !== undefined) {
        normalizedData.种族效果 = data.种族效果 ?? data.raceEffect
      }

      if (data.种族特性 !== undefined || data.raceTraits !== undefined) {
        normalizedData.种族特性 = Array.isArray(data.种族特性 ?? data.raceTraits)
          ? (data.种族特性 ?? data.raceTraits)
          : []
      }

      if (data.天赋 !== undefined || data.talents !== undefined) {
        normalizedData.天赋 = Array.isArray(data.天赋 ?? data.talents)
          ? (data.天赋 ?? data.talents)
          : []
      }

      if (data.技能列表 !== undefined || data.skills !== undefined) {
        normalizedData.技能列表 = Array.isArray(data.技能列表 ?? data.skills)
          ? (data.技能列表 ?? data.skills)
          : []
      }

      if (data.物品列表 !== undefined || data.items !== undefined || data.inventory !== undefined) {
        normalizedData.物品列表 = Array.isArray(data.物品列表 ?? data.items ?? data.inventory)
          ? (data.物品列表 ?? data.items ?? data.inventory)
          : []
      }

      if (data.装备列表 !== undefined || data.equipment !== undefined) {
        const equipmentValue = data.装备列表 ?? data.equipment
        normalizedData.装备列表 = (
          equipmentValue &&
          typeof equipmentValue === 'object' &&
          !Array.isArray(equipmentValue)
        ) ? equipmentValue : { main_hand: null, off_hand: null, head: null, body: null, neck: null }
      }

      if (data.location !== undefined || data.位置 !== undefined || data.currentLocation !== undefined) {
        const locationValue = data.location ?? data.位置 ?? data.currentLocation
        if (locationValue && typeof locationValue === 'object') {
          normalizedData.location = {
            ...(locationValue || {}),
            coordinates: {
              x: Number(locationValue.coordinates?.x ?? locationValue.coords?.x ?? locationValue.x) || 0,
              y: Number(locationValue.coordinates?.y ?? locationValue.coords?.y ?? locationValue.y) || 0
            }
          }
        }
      }

      delete normalizedData.age
      delete normalizedData.level
      delete normalizedData.adventureRank
      delete normalizedData.background
      delete normalizedData.personality
      delete normalizedData.clothing
      delete normalizedData.outfit
      delete normalizedData.appearance
      delete normalizedData.sexualExperience
      delete normalizedData.currentAction
      delete normalizedData.shortTermGoal
      delete normalizedData.longTermGoal
      delete normalizedData.thoughts
      delete normalizedData.innerThoughts
      delete normalizedData.raceDescription
      delete normalizedData.raceEffect
      delete normalizedData.raceTraits
      delete normalizedData.talents
      delete normalizedData.skills
      delete normalizedData.items
      delete normalizedData.inventory
      delete normalizedData.equipment
      delete normalizedData.位置
      delete normalizedData.currentLocation
      delete normalizedData.characterDeeds
      delete normalizedData.deeds
      delete normalizedData.经历列表
    }
    
    if (id === 'Player' || id === 'player') {
      if (!state.player) state.player = {}
      deepMerge(state.player, normalizedData)
      syncPlayerLocationState(state, { source: 'player' })
      syncCharacterDataFromPlayer()
    } else if (state.npcs[id]) {
      deepMerge(state.npcs[id], normalizedData)
      state.npcs[id].人物事迹 = normalizeNpcChronicles(
        state.npcs[id].人物事迹 ?? state.npcs[id].characterDeeds ?? state.npcs[id].deeds ?? state.npcs[id].经历列表
      )

      if (previousNpcPortraitSnapshot && hasNpcPortraitTrackedFieldsChanged(previousNpcPortraitSnapshot, state.npcs[id])) {
        scheduleNpcPortraitGeneration([id], {
          requireAutoUpdate: true,
          stateSnapshot: state
        })
      }
    }
  }

  function ensureSurroundingCharacters() {
    return getAllCharacters().filter(c => !c.isPlayer && getNpcCategoryValue(c) !== '离场')
  }

  function resolveCharacterId(name) {
    if (!name) return 'Player'
    if (['玩家', 'Player', 'player', 'self', 'me'].includes(name)) return 'Player'
    
    const state = getSystemState()
    
    // 检查 NPC ID
    if (state.npcs[name]) return name
    
    // 按名字查找
    for (const [id, npc] of Object.entries(state.npcs)) {
      if (npc.name === name || npc.姓名 === name) return id
    }
    
    return null
  }

  // --- 经验与升级系统 ---
  
  /**
   * 获取经验值上限
   * @param {number} level - 当前等级
   * @param {number} multiplier - 经验倍率(默认100)
   * @returns {number} 经验值上限
   */
  function getExpCap(level, multiplier = 100) {
    return level * multiplier
  }

  function getAvailableAttributePointsValue(player) {
    if (!player || typeof player !== 'object') return 0
    return Math.max(0, Math.floor(Number(player.可用属性点 ?? player.availableAttributePoints ?? 0) || 0))
  }

  function setAvailableAttributePointsValue(player, value) {
    if (!player || typeof player !== 'object') return 0
    const safe = Math.max(0, Math.floor(Number(value) || 0))
    player.可用属性点 = safe
    player.availableAttributePoints = safe
    return safe
  }

  function rollLevelUpAttributePoints(level) {
    const max = Math.max(1, Math.floor(Number(level) || 1))
    return Math.floor(Math.random() * max) + 1
  }

  function getPlayerAttributeContainer(player) {
    if (!player || typeof player !== 'object') return null
    if (player.属性 && typeof player.属性 === 'object' && !Array.isArray(player.属性)) {
      return player.属性
    }
    if (player.attributes && typeof player.attributes === 'object' && !Array.isArray(player.attributes)) {
      return player.attributes
    }
    player.属性 = {}
    return player.属性
  }

  function getAttributeAliasMap() {
    return {
      '力量': ['strength', 'STR', 'str'],
      '敏捷': ['agility', 'DEX', 'dex'],
      '体质': ['constitution', 'VIT', 'vit', '生命'],
      '智力': ['intelligence', 'INT', 'int'],
      '魅力': ['charisma', 'CHA', 'cha'],
      '法力': ['mana', 'MND', 'mnd', '精神']
    }
  }

  /**
   * 添加经验值,自动处理升级
   * @param {number} amount - 经验值数量
   * @returns {Object} { leveledUp: boolean, newLevel: number, overflow: number }
   */
  function addExp(amount) {
    const state = getSystemState()
    if (!state.player) return { leveledUp: false, newLevel: 1, overflow: 0 }
    
    const player = state.player
    const rawLevel = player.等级 ?? player.level ?? 1
    const numericLevel = Number(rawLevel)

    // 如果等级是非数值字符串（如"炼气一层"），仅累加经验，不触发自动升级
    if (!Number.isFinite(numericLevel)) {
      const expKey = player.经验 !== undefined ? '经验' : 'exp'
      player[expKey] = (Number(player[expKey]) || 0) + Math.max(0, amount)
      syncCharacterDataFromPlayer()
      notifyVariableStateChanged()
      return { leveledUp: false, newLevel: rawLevel, overflow: player[expKey], gainedAttributePoints: 0 }
    }

    const multiplier = player.种族经验倍率 || player.raceExpMultiplier || player.expMultiplier || 100
    let currentExp = (player.经验 || player.exp || 0) + amount
    let currentLevel = Math.max(1, Math.floor(numericLevel))
    let leveledUp = false
    let gainedAttributePoints = 0
    
    // 循环处理升级(支持一次获得大量经验连续升级)
    let expCap = getExpCap(currentLevel, multiplier)
    while (currentExp >= expCap) {
      currentExp -= expCap
      currentLevel++
      leveledUp = true
      gainedAttributePoints += rollLevelUpAttributePoints(currentLevel)
      expCap = getExpCap(currentLevel, multiplier)
    }
    
    // 更新玩家数据
    player.经验 = currentExp
    player.等级 = currentLevel
    
    if (leveledUp) {
      const totalPoints = setAvailableAttributePointsValue(player, getAvailableAttributePointsValue(player) + gainedAttributePoints)
      notifyRuntimeState(`升级了！当前等级: ${currentLevel}，获得属性点 +${gainedAttributePoints}（可用: ${totalPoints}）`, 'success', 3000, { source: 'level_up' })
    }

    syncCharacterDataFromPlayer()
    notifyVariableStateChanged()

    return { leveledUp, newLevel: currentLevel, overflow: currentExp, gainedAttributePoints }
  }

  /**
   * 设置经验值(直接设置,不触发升级)
   * @param {number} amount - 经验值
   */
  function setExp(amount) {
    const state = getSystemState()
    if (state.player) {
      state.player.经验 = Math.max(0, amount)
    }
  }

  /**
   * 获取当前经验信息
   * @returns {Object} { exp, expCap, level, percentage }
   */
  function getExpInfo() {
    const state = getSystemState()
    if (!state.player) return { exp: 0, expCap: 100, level: 1, percentage: 0 }
    
    const player = state.player
    const rawLevel = player.等级 ?? player.level ?? 1
    const numericLevel = Number(rawLevel)
    const exp = Number(player.经验 ?? player.exp) || 0
    const multiplier = player.种族经验倍率 || player.raceExpMultiplier || player.expMultiplier || 100

    // 字符串等级时无法计算经验上限与百分比
    if (!Number.isFinite(numericLevel)) {
      return { exp, expCap: 0, level: rawLevel, percentage: 0, multiplier }
    }

    const level = Math.max(1, Math.floor(numericLevel))
    const expCap = getExpCap(level, multiplier)
    const percentage = expCap > 0 ? Math.floor((exp / expCap) * 100) : 0
    
    return { exp, expCap, level, percentage, multiplier }
  }

  /**
   * 检查并执行升级逻辑 (用于 Patch 更新后的状态检查)
   */
  function checkLevelUp() {
    const state = getSystemState()
    if (!state.player) return

    const player = state.player
    // 识别经验字段名
    const expKey = player.经验 !== undefined ? '经验' : (player.exp !== undefined ? 'exp' : null)
    if (!expKey) return

    // 识别等级字段名
    const levelKey = player.等级 !== undefined ? '等级' : (player.level !== undefined ? 'level' : '等级')
    if (player[levelKey] === undefined) player[levelKey] = 1

    // 如果等级是非数值字符串（如"炼气一层"），跳过自动升级，避免把字符串等级强制写回数字
    const rawLevel = player[levelKey]
    const parsedLevel = Number(rawLevel)
    if (!Number.isFinite(parsedLevel)) {
      return { leveledUp: false, newLevel: rawLevel, gainedAttributePoints: 0 }
    }

    let currentExp = Number(player[expKey]) || 0
    let currentLevel = Math.max(1, Math.floor(parsedLevel))
    
    const multiplier = player.种族经验倍率 || player.raceExpMultiplier || player.expMultiplier || 100
    let expCap = getExpCap(currentLevel, multiplier)
    
    let leveledUp = false
    let gainedAttributePoints = 0
    
    // 只有当经验值确实超过上限时才处理
    if (currentExp >= expCap) {
      while (currentExp >= expCap) {
        currentExp -= expCap
        currentLevel++
        leveledUp = true
        gainedAttributePoints += rollLevelUpAttributePoints(currentLevel)
        expCap = getExpCap(currentLevel, multiplier)
      }
      
      // 应用更改
      player[expKey] = currentExp
      player[levelKey] = currentLevel
      
      if (leveledUp) {
        const totalPoints = setAvailableAttributePointsValue(player, getAvailableAttributePointsValue(player) + gainedAttributePoints)
        notification.success(`升级了！当前等级: ${currentLevel}，获得属性点 +${gainedAttributePoints}（可用: ${totalPoints}）`)
      }
    }

    return { leveledUp, newLevel: currentLevel, gainedAttributePoints }
  }

  function getPlayerAvailableAttributePoints() {
    const state = getSystemState()
    return getAvailableAttributePointsValue(state.player)
  }

  function allocateAttributePoint(attributeName) {
    const state = getSystemState()
    const player = state.player
    if (!player) {
      return { success: false, message: '玩家数据不存在' }
    }

    const key = String(attributeName || '').trim()
    if (!key) {
      return { success: false, message: '属性名不能为空' }
    }

    const points = getAvailableAttributePointsValue(player)
    if (points <= 0) {
      return { success: false, message: '可用属性点不足' }
    }

    const attrs = getPlayerAttributeContainer(player)
    if (!attrs) {
      return { success: false, message: '属性容器不可用' }
    }

    const aliasMap = getAttributeAliasMap()
    const aliases = aliasMap[key] || []
    let targetKey = key
    if (attrs[targetKey] === undefined) {
      for (const alias of aliases) {
        if (attrs[alias] !== undefined) {
          targetKey = alias
          break
        }
      }
    }

    const current = Number(attrs[targetKey]) || 0
    attrs[targetKey] = current + 1
    const remaining = setAvailableAttributePointsValue(player, points - 1)

    syncCharacterDataFromPlayer()
    notifyVariableStateChanged()
    notification.success(`${key} +1（剩余属性点: ${remaining}）`)

    return { success: true, attributeKey: targetKey, newValue: attrs[targetKey], remainingPoints: remaining }
  }

  // --- Equipment System ---

  function equipItem(charId, item, slot) {
    const state = getSystemState()
    let char
    if (charId === 'Player') {
      char = state.player
    } else {
      char = state.npcs[charId]
    }
    if (!char) return

    // Ensure inventory and equipment exist
    // 兼容多种键名 - 查找第一个存在且为数组的背包键
    const inventoryKeys = ['items', 'inventory', '物品', '背包', '物品列表']
    let targetInventory = null
    for (const key of inventoryKeys) {
      if (Array.isArray(char[key])) {
        targetInventory = char[key]
        break
      }
    }
    if (!targetInventory) {
      // 没有找到已有背包，创建默认 inventory
      char.inventory = []
      targetInventory = char.inventory
    }
    
    if (!char.equipment && !char.装备列表) char.equipment = {}
    const equipment = char.equipment || char.装备列表

    // Remove from inventory - 优先名称匹配以避免 Vue Proxy 引用问题
    const itemName = typeof item === 'string' ? item : (item.name || item.名称)
    
    // 在所有可能的背包键中查找物品（防止数据存在于不同键名下）
    let foundInvArray = null
    let invIndex = -1
    
    for (const key of inventoryKeys) {
      if (!Array.isArray(char[key]) || char[key].length === 0) continue
      
      // 1. 名称匹配（优先，更可靠）
      const idx = char[key].findIndex(invItem => {
        if (typeof invItem === 'string') return invItem === itemName
        return (invItem.name === itemName || invItem.名称 === itemName)
      })
      
      if (idx > -1) {
        foundInvArray = char[key]
        invIndex = idx
        break
      }
    }

    if (invIndex > -1 && foundInvArray) {
      const foundItem = foundInvArray[invIndex]
      let currentCount = 1
      if (typeof foundItem === 'object') {
        currentCount = foundItem.count !== undefined ? foundItem.count : (foundItem.数量 !== undefined ? foundItem.数量 : 1)
      }
      
      if (currentCount > 1) {
        if (foundItem.count !== undefined) foundItem.count--
        else if (foundItem.数量 !== undefined) foundItem.数量--
      } else {
        foundInvArray.splice(invIndex, 1)
      }
    } else if (charId === 'Player') {
      // 如果动态背包没找到，尝试迁移静态数据后再次查找
      if (migrateStaticInventory()) {
        // 重新获取动态背包
        const newState = getSystemState()
        const newTargetInventory = newState.player.inventory
        
        // 重新查找 - 使用名称匹配
        let newInvIndex = -1
        if (Array.isArray(newTargetInventory)) {
          newInvIndex = newTargetInventory.findIndex(invItem => {
            if (typeof invItem === 'string') return invItem === itemName
            return (invItem.name === itemName || invItem.名称 === itemName)
          })
        }
        
        if (newInvIndex > -1) {
          const foundItem = newTargetInventory[newInvIndex]
          let currentCount = 1
          if (typeof foundItem === 'object') {
            currentCount = foundItem.count !== undefined ? foundItem.count : (foundItem.数量 !== undefined ? foundItem.数量 : 1)
          }
          
          if (currentCount > 1) {
            if (foundItem.count !== undefined) foundItem.count--
            else if (foundItem.数量 !== undefined) foundItem.数量--
          } else {
            newTargetInventory.splice(newInvIndex, 1)
          }
        }
      }
    }

    // Check if slot is occupied
    const currentEquip = equipment[slot]
    if (currentEquip) {
      // Unequip current
      const unequipName = currentEquip.name || currentEquip.名称
      const existIdx = targetInventory.findIndex(invItem => {
        if (typeof invItem === 'string') return invItem === unequipName
        return (invItem.name === unequipName || invItem.名称 === unequipName)
      })
      
      if (existIdx > -1) {
        const existingItem = targetInventory[existIdx]
        if (typeof existingItem === 'object') {
          if (existingItem.count !== undefined) existingItem.count++
          else if (existingItem.数量 !== undefined) existingItem.数量++
          else existingItem.count = 2
        }
      } else {
        targetInventory.push(currentEquip)
      }
    }

    // Equip new item (clone to avoid reference issues if count was modified)
    // Create a single instance for equipment
    let equipInstance
    if (typeof item === 'string') {
      equipInstance = { name: item, count: 1 }
    } else {
      equipInstance = { ...item, count: 1 }
    }
    
    equipment[slot] = equipInstance
    
    notification.success(`已装备: ${itemName}`)
  }

  function unequipItem(charId, slot) {
    const state = getSystemState()
    let char
    if (charId === 'Player') {
      char = state.player
    } else {
      char = state.npcs[charId]
    }
    if (!char) return

    if (!char.equipment && !char.装备列表) return
    const equipment = char.equipment || char.装备列表
    
    const item = equipment[slot]
    if (!item) return

    // Add to inventory - 查找第一个存在且为数组的背包键
    const invKeys = ['items', 'inventory', '物品', '背包', '物品列表']
    let targetInventory = null
    for (const key of invKeys) {
      if (Array.isArray(char[key])) {
        targetInventory = char[key]
        break
      }
    }
    if (!targetInventory) {
      char.inventory = []
      targetInventory = char.inventory
    }
    
    // 尝试堆叠到已有同名物品
    const itemName = item.name || item.名称
    const existingIndex = targetInventory.findIndex(invItem => {
      if (typeof invItem === 'string') return invItem === itemName
      return (invItem.name === itemName || invItem.名称 === itemName)
    })
    
    if (existingIndex > -1) {
      const existingItem = targetInventory[existingIndex]
      if (typeof existingItem === 'object') {
        if (existingItem.count !== undefined) existingItem.count++
        else if (existingItem.数量 !== undefined) existingItem.数量++
        else existingItem.count = 2 // 如果没有数量字段，创建一个
      }
    } else {
      // 没有同名物品，直接添加
      targetInventory.push({ ...item, count: 1 })
    }

    // Remove from equipment
    delete equipment[slot]
    
    notification.info(`已卸下: ${item.name || item.名称}`)
  }

  /**
   * 从角色背包中移除物品
   * @param {string} charId - 角色ID ('Player' 或 NPC ID)
   * @param {string} itemName - 物品名称
   * @param {number} count - 移除数量(默认1)
   * @returns {boolean} 是否成功移除
   */
  function removeItem(charId, itemName, count = 1) {
    const state = getSystemState()
    let char
    if (charId === 'Player' || charId === 'player') {
      char = state.player
    } else {
      char = state.npcs[charId]
    }
    if (!char) return false

    // 获取物品列表 - 在所有可能的键名中查找包含该物品的数组
    const removeKeys = ['items', 'inventory', '物品', '背包', '物品列表']
    let inventory = null
    for (const key of removeKeys) {
      if (Array.isArray(char[key])) {
        inventory = char[key]
        break
      }
    }
    if (!inventory) return false

    if (Array.isArray(inventory)) {
      // 数组处理逻辑
      const itemIndex = inventory.findIndex(item => {
        if (typeof item === 'string') return item === itemName
        return (item.name === itemName || item.名称 === itemName)
      })
      
      if (itemIndex === -1) return false

      const item = inventory[itemIndex]
      if (typeof item === 'string') {
        inventory.splice(itemIndex, 1)
        notifyRuntimeState(`已丢弃: ${itemName}`)
        return true
      }
      const itemCount = item.count || item.数量 || 1

      if (itemCount > count) {
        if (item.count !== undefined) item.count -= count
        if (item.数量 !== undefined) item.数量 -= count
      } else {
        inventory.splice(itemIndex, 1)
      }
    } else if (typeof inventory === 'object') {
      // 对象处理逻辑
      let targetKey = null
      let targetItem = null
      for (const [key, val] of Object.entries(inventory)) {
        if (typeof val === 'string') {
          if (val === itemName) { targetKey = key; break; }
        } else if (val && (val.name === itemName || val.名称 === itemName)) {
          targetKey = key;
          targetItem = val;
          break;
        }
      }
      
      if (!targetKey) return false
      if (!targetItem) { delete inventory[targetKey]; return true; } // String item case
      
      const itemCount = targetItem.count || targetItem.数量 || 1
      if (itemCount > count) {
        if (targetItem.count !== undefined) targetItem.count -= count
        else if (targetItem.数量 !== undefined) targetItem.数量 -= count
      } else {
        delete inventory[targetKey]
      }
    }

    notification.info(`已丢弃: ${itemName}`)
    return true
  }

  // --- 创建初始状态 ---
  
  function migrateStaticInventory() {
    const charDataVar = store.gameGlobalVars.find(v => v.name === 'characterData')
    if (!charDataVar || !charDataVar.value) return false
    
    const staticItems = charDataVar.value.items || charDataVar.value.inventory || charDataVar.value.物品 || charDataVar.value.背包
    if (!staticItems || !Array.isArray(staticItems) || staticItems.length === 0) return false
    
    const state = getSystemState()
    if (!state.player) state.player = {}
    if (!state.player.inventory) state.player.inventory = []
    
    // Copy all items
    state.player.inventory.push(...staticItems)
    
    // Clear static items to avoid duplicates/confusion
    if (charDataVar.value.items) charDataVar.value.items = []
    if (charDataVar.value.inventory) charDataVar.value.inventory = []
    if (charDataVar.value.物品) charDataVar.value.物品 = []
    if (charDataVar.value.背包) charDataVar.value.背包 = []
    
    return true
  }
  
  /**
   * 从角色数据创建初始变量系统状态
   * @param {Object} characterData - 角色创建数据
   * @param {Object} birthplaceData - 出生地完整数据（包含主疆域/下级区域/兴趣点/坐标）
   * @returns {Object} 初始变量状态
   */
  function createInitialState(characterData, birthplaceData = null) {
    const state = stripProxiesAndClone(DEFAULT_STATE)
    
    if (!characterData) return state
    
    // 获取种族经验倍率
    const raceExpMult = characterData.race?.expMultiplier || 100
    // 获取难度经验倍率乘数(默认1.0)
    const difficultyExpMult = characterData.difficultyExpMultiplier || 1.0
    // 最终经验倍率 = 种族经验倍率 × 难度倍率乘数
    const finalExpMultiplier = Math.round(raceExpMult * difficultyExpMult)
    
    // 处理属性格式: 将 血量/血量最大值 转换为 HP:x/x
    let finalAttrs = characterData.finalAttributes || characterData.attributes || {}
    // 深拷贝以避免修改原始引用
    finalAttrs = stripProxiesAndClone(finalAttrs)
    
    // 转换血量
    if (finalAttrs['血量'] !== undefined) {
      const hp = finalAttrs['血量']
      const maxHp = finalAttrs['血量最大值'] !== undefined ? finalAttrs['血量最大值'] : hp
      finalAttrs['HP'] = `${hp}/${maxHp}`
      delete finalAttrs['血量']
      delete finalAttrs['血量最大值']
    }
    
    // 转换魔力
    if (finalAttrs['魔力'] !== undefined) {
      const mp = finalAttrs['魔力']
      const maxMp = finalAttrs['魔力最大值'] !== undefined ? finalAttrs['魔力最大值'] : mp
      finalAttrs['MP'] = `${mp}/${maxMp}`
      delete finalAttrs['魔力']
      delete finalAttrs['魔力最大值']
    }

    // 清理不需要进入玩家初始属性的旧战斗字段
    delete finalAttrs['物理']
    delete finalAttrs['精神']

    const initialPlayerJob = getConfiguredPlayerCoreInitialValue('/player/职业', characterData.job || '冒险者')
    const initialPlayerLevel = getConfiguredPlayerCoreInitialValue('/player/等级', 1)
    const initialPlayerRank = getConfiguredPlayerCoreInitialValue('/player/冒险等级', '无')
    const initialPlayerExp = getConfiguredPlayerCoreInitialValue('/player/经验', 0)
    const initialPlayerKills = getConfiguredPlayerCoreInitialValue('/player/击杀数', 0)
    const initialAvailableAttributePoints = getConfiguredPlayerCoreInitialValue('/player/可用属性点', 0)
    const initialPlayerGold = getConfiguredPlayerCoreInitialValue('/player/金币', 0)
    
    // 创建玩家数据
    state.player = {
      姓名: characterData.name || '冒险者',
      性别: characterData.gender || '未知',
      种族: characterData.race?.name || '人类',
      种族ID: characterData.race?.id || null,
      种族描述: characterData.race?.description || '', // 种族描述
      种族效果: characterData.race?.effect || '', // 种族效果
      种族特性: characterData.race?.traits || [], // 种族特性
      种族经验倍率: finalExpMultiplier, // 最终经验倍率(种族 × 难度)
      种族基础经验倍率: raceExpMult, // 种族基础经验倍率
      难度经验倍率乘数: difficultyExpMult, // 难度经验倍率乘数
      难度: characterData.difficulty || 'normal', // 难度ID
      职业: initialPlayerJob,
      等级: initialPlayerLevel,
      冒险等级: initialPlayerRank, // 冒险者等级
      经验: initialPlayerExp,
      击杀数: initialPlayerKills, // 累计击杀/讨伐数量
      kills: initialPlayerKills,
      killCount: initialPlayerKills,
      经验上限倍率: 100, // 默认经验上限倍率(保留兼容)
      可用属性点: initialAvailableAttributePoints,
      availableAttributePoints: initialAvailableAttributePoints,
      年龄: characterData.age || 18,
      寿命: characterData.lifespan || 100,
      时代: characterData.era?.name || '未知时代',
      时代ID: characterData.era?.id || null,
      时代描述: characterData.era?.description || '', // 时代描述
      时代背景: characterData.era?.background || '', // 时代背景
      时代特征: characterData.era?.features || [], // 时代特征
      时代影响: characterData.era?.effects || [], // 时代影响
      出生地: characterData.birthplace || '未知',
      背景: characterData.background || '',
      性格: characterData.personality || '',
      头像ID: characterData.portraitId || null,
      金币: initialPlayerGold, // 初始化金币
      属性: finalAttrs,
      天赋: (characterData.talents || []).map(t => ({
        天赋名称: t.name || t.天赋名称,
        天赋描述: t.description || t.天赋描述,
        天赋品质: t.rarity || t.quality || t.天赋品质 || '普通',
        天赋效果: t.effect || t.天赋效果 || '',
        属性加成: t.statBonuses || t.属性加成 || {}
      })),
      技能列表: (characterData.skills || []).map(s => ({
        技能名称: s.name || s.技能名称 || '',
        技能类型: s.type || s.技能类型 || '主动',
        技能等级: s.level || s.技能等级 || 1,
        技能熟练度: s.proficiency || s.技能熟练度 || 0,
        技能描述: s.description || s.技能描述 || '',
        技能效果: s.effect || s.技能效果 || '',
        吟唱时间: s.castTime || s.吟唱时间 || '即时'
      }))
    }
    
    state.player.inventory = characterData.items || characterData.inventory || []
    state.player.quests = []
    
    // 添加开局时间地点（优先使用出生地选择的结构化信息）
    const bp = birthplaceData?.birthplace || (typeof characterData.birthplace === 'object' ? characterData.birthplace : null)
    const regionInfo = bp?.regionInfo || null
    const point = bp?.point || null

    const mainRegionName = regionInfo?.mainRegion?.name ||
      (typeof characterData.birthplace === 'string' ? characterData.birthplace.split('/')[0] : null) ||
      '未知'

    const subRegionName = regionInfo?.subRegion?.name || '未知'

    // detail 优先级：兴趣点 > 下级区域 > 主疆域
    const detailName = regionInfo?.poi?.name || regionInfo?.subRegion?.name || regionInfo?.mainRegion?.name || '未知'

    const x = Number(point?.x)
    const y = Number(point?.y)
    const coords = {
      x: Number.isFinite(x) ? x : 0,
      y: Number.isFinite(y) ? y : 0
    }

    state.time = '0001年01月01日 08:00'
    state.location = {
      region: mainRegionName,
      subRegion: subRegionName,
      detail: detailName,
      coordinates: coords
    }

    // 同步一份到 player.location，便于某些旧逻辑读取
    state.player.location = {
      region: mainRegionName,
      subRegion: subRegionName,
      detail: detailName,
      coordinates: { ...coords }
    }

    // 如果有重要之人（兼容单个或数组），将其加入 npcs 列表和人物关系
    if (characterData.significantOther) {
      let soList = []
      if (Array.isArray(characterData.significantOther.list)) {
        soList = characterData.significantOther.list
      } else if (typeof characterData.significantOther === 'object') {
        soList = [characterData.significantOther]
      }
      
      soList.forEach((so, index) => {
        const soId = `npc_${Date.now()}_so_${index}`
        state.npcs[soId] = {
          姓名: so.name,
          性别: so.gender === 'male' ? '男' : so.gender === 'female' ? '女' : '其他',
          年龄: so.age,
          种族: so.race || '',
          职业: so.job || '',
          等级: so.level || 1,
          经验: Number(so.exp ?? so.experience) || 0,
          冒险等级: so.adventureRank || '无',
          人物分类: so.category || '重点',
          背景: so.background || '',
          身份背景: so.background || '',
          性格: so.personality || '',
          穿着: so.clothing || '',
          外貌: so.appearance || '',
          性经验: so.sexualExperience || '',
          当前行动: so.currentAction || '',
          短期目标: so.shortTermGoal || '',
          长期目标: so.longTermGoal || '',
          内心想法: so.thoughts || '',
          头像ID: so.portraitId || null,
          属性: {
            好感度: 100,
            状态: '正常',
            HP: so.HP || '100/100',
            MP: so.MP || '100/100'
          }
        }
        state.player.人物关系 = state.player.人物关系 || []
        state.player.人物关系.push({
          姓名: so.name,
          关系: so.relationship,
          描述: so.background
        })
      })
    }

    // 初始化全局天气（图标+天气）
    if (!state.state || typeof state.state !== 'object') state.state = {}
    state.state.天气 = '☀️晴朗'

    
    return state
  }

  // --- 快照系统 ---
  
  function parseSnapshotPath(path = '') {
    const text = String(path ?? '').trim()
    if (!text || !text.startsWith('/')) {
      throw new Error('快照路径必须以 / 开头')
    }
    return text
      .split('/')
      .slice(1)
      .map(segment => segment.replace(/~1/g, '/').replace(/~0/g, '~'))
  }

  function stripProxiesAndClone(obj) {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }
    if (obj instanceof Date) {
      return new Date(obj.getTime());
    }
    // toRaw 不可或缺，引入自 vue，防止浅代理遍历
    const rawObj = toRaw(obj);
    if (Array.isArray(rawObj)) {
      const res = [];
      for (let i = 0; i < rawObj.length; i++) {
        const val = stripProxiesAndClone(rawObj[i]);
        res.push(val === undefined ? null : val);
      }
      return res;
    }
    const res = {};
    for (const key in rawObj) {
      if (Object.prototype.hasOwnProperty.call(rawObj, key)) {
        const val = rawObj[key];
        if (typeof val !== 'function' && val !== undefined) {
          res[key] = stripProxiesAndClone(val);
        }
      }
    }
    return res;
  }

  function deepCloneSnapshotValue(value) {
    return stripProxiesAndClone(value)
  }

  function getSnapshotRootFallbackValue(rootKey, fallbackState = null) {
    const safeFallbackState = fallbackState && typeof fallbackState === 'object' && !Array.isArray(fallbackState)
      ? fallbackState
      : null

    const fallbackValue = safeFallbackState && Object.prototype.hasOwnProperty.call(safeFallbackState, rootKey)
      ? safeFallbackState[rootKey]
      : DEFAULT_STATE[rootKey]

    return fallbackValue === undefined ? null : deepCloneSnapshotValue(fallbackValue)
  }

  function normalizeSnapshotRootShapeInPlace(snapshot, designOverride = null, fallbackState = null) {
    if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
      throw new Error('快照根节点必须为对象')
    }
    const canonicalSnapshot = restoreCanonicalVariableSnapshot(
      snapshot,
      designOverride ?? getActiveDlcVariableDesign()
    )
    if (!canonicalSnapshot || typeof canonicalSnapshot !== 'object' || Array.isArray(canonicalSnapshot)) {
      throw new Error('快照根节点必须为对象')
    }

    const requiredKeys = ['player', 'npcs', 'time', 'location', 'state']
    requiredKeys.forEach((key) => {
      if (Object.prototype.hasOwnProperty.call(canonicalSnapshot, key)) return

      const fallbackValue = getSnapshotRootFallbackValue(key, fallbackState)
      canonicalSnapshot[key] = fallbackValue

      if (!Object.prototype.hasOwnProperty.call(snapshot, key)) {
        snapshot[key] = deepCloneSnapshotValue(fallbackValue)
      }
    })

    return canonicalSnapshot
  }

  function validateSnapshotRootShape(snapshot, designOverride = null) {
    normalizeSnapshotRootShapeInPlace(snapshot, designOverride)
    return true
  }

  function getSnapshotValueAtPath(snapshot, path = '') {
    const segments = parseSnapshotPath(path)
    let current = snapshot
    for (const segment of segments) {
      if (current == null || typeof current !== 'object') return undefined
      current = current[segment]
    }
    return current
  }

  function setSnapshotValueAtPath(snapshot, path = '', value = null) {
    const segments = parseSnapshotPath(path)
    let current = snapshot
    for (let index = 0; index < segments.length - 1; index += 1) {
      const segment = segments[index]
      const nextSegment = segments[index + 1]
      if (current[segment] == null || typeof current[segment] !== 'object') {
        current[segment] = /^\d+$/.test(nextSegment) ? [] : {}
      }
      current = current[segment]
    }
    current[segments[segments.length - 1]] = deepCloneSnapshotValue(value)
    return snapshot
  }

  function removeSnapshotValueAtPath(snapshot, path = '') {
    const segments = parseSnapshotPath(path)
    let current = snapshot
    for (let index = 0; index < segments.length - 1; index += 1) {
      const segment = segments[index]
      if (current == null || typeof current !== 'object') {
        return snapshot
      }
      current = current[segment]
    }

    const lastSegment = segments[segments.length - 1]
    if (Array.isArray(current) && /^\d+$/.test(lastSegment)) {
      const targetIndex = Number(lastSegment)
      if (targetIndex >= 0 && targetIndex < current.length) {
        current.splice(targetIndex, 1)
      }
      return snapshot
    }

    if (current && typeof current === 'object') {
      delete current[lastSegment]
    }
    return snapshot
  }

  function mergeSnapshotValueAtPath(snapshot, path = '', value = null) {
    const currentValue = getSnapshotValueAtPath(snapshot, path)
    if (
      currentValue &&
      typeof currentValue === 'object' &&
      !Array.isArray(currentValue) &&
      value &&
      typeof value === 'object' &&
      !Array.isArray(value)
    ) {
      setSnapshotValueAtPath(snapshot, path, {
        ...deepCloneSnapshotValue(currentValue),
        ...deepCloneSnapshotValue(value)
      })
      return snapshot
    }
    return setSnapshotValueAtPath(snapshot, path, value)
  }

  function appendSnapshotValueAtPath(snapshot, path = '', value = null) {
    const currentValue = getSnapshotValueAtPath(snapshot, path)
    if (Array.isArray(currentValue)) {
      currentValue.push(deepCloneSnapshotValue(value))
      return snapshot
    }
    if (currentValue === undefined) {
      setSnapshotValueAtPath(snapshot, path, [deepCloneSnapshotValue(value)])
      return snapshot
    }
    throw new Error('append 操作目标不是数组')
  }

  function applySnapshotPathOperation(snapshot, path = '', operation = 'set', value = null) {
    const normalizedOperation = String(operation ?? '').trim().toLowerCase()
    const draft = deepCloneSnapshotValue(snapshot)
    switch (normalizedOperation) {
      case 'set':
        return setSnapshotValueAtPath(draft, path, value)
      case 'remove':
        return removeSnapshotValueAtPath(draft, path)
      case 'merge':
        return mergeSnapshotValueAtPath(draft, path, value)
      case 'append':
        return appendSnapshotValueAtPath(draft, path, value)
      default:
        throw new Error(`不支持的快照操作：${operation}`)
    }
  }
  
  /**
   * 创建当前变量系统状态的快照
   * @returns {Object} 快照对象(深拷贝)
   */
  function sanitizeSnapshotSource(sourceState = null) {
    const safeSource = sourceState && typeof sourceState === 'object'
      ? sourceState
      : getSystemState()
    const snapshot = stripProxiesAndClone(safeSource)
    
    // 排除 portraitUrl (仅用于显示，不参与快照/上下文)
    if (snapshot.player && snapshot.player.portraitUrl) {
      delete snapshot.player.portraitUrl
    }
    
    if (snapshot.npcs) {
      Object.keys(snapshot.npcs).forEach(key => {
        if (snapshot.npcs[key].portraitUrl) {
          delete snapshot.npcs[key].portraitUrl
        }
      })
    }
    
    return snapshot
  }

  function createSnapshot() {
    return sanitizeSnapshotSource()
  }

  function createAliasedSnapshot(sourceState = null, designOverride = null) {
    const snapshot = sanitizeSnapshotSource(sourceState)
    return createAliasedVariableSnapshot(snapshot, designOverride ?? getActiveDlcVariableDesign())
  }

  function createPromptSnapshot() {
    const snapshot = createSnapshot()

    if (snapshot?.npcs && typeof snapshot.npcs === 'object') {
      Object.entries(snapshot.npcs).forEach(([id, npc]) => {
        snapshot.npcs[id] = createPromptSafeNpcSnapshot(npc, id)
      })
    }

    return createAliasedVariableSnapshot(snapshot, getActiveDlcVariableDesign())
  }

  /**
   * 从快照还原变量系统状态 (保留现有的 portraitUrl)
   * @param {Object} snapshot - 快照对象
   */
  function restoreSnapshot(snapshot) {
      if (!snapshot) return

      let stateVar = store.gameGlobalVars.find(v => v.name === 'variableSystemState')
      if (!stateVar) {
        stateVar = { name: 'variableSystemState', value: stripProxiesAndClone(DEFAULT_STATE) }
        store.gameGlobalVars.push(stateVar)
      }

      const currentState = stateVar.value

      const activeDlcDesign = getActiveDlcVariableDesign()
      normalizeSnapshotRootShapeInPlace(snapshot, activeDlcDesign, currentState)
      // restoreCanonicalVariableSnapshot 内部的 cloneData 已做过一次深拷贝，
      // 此处不再重复，直接使用其返回值。
      const newState = restoreCanonicalVariableSnapshot(snapshot, activeDlcDesign)
      
      // 尝试恢复 player.portraitUrl
      if (currentState.player?.portraitUrl && !newState.player?.portraitUrl) {
        if (!newState.player) newState.player = {}
        newState.player.portraitUrl = currentState.player.portraitUrl
      }
      
      // 尝试恢复 npcs.portraitUrl
      if (currentState.npcs && newState.npcs) {
        Object.keys(currentState.npcs).forEach(key => {
          if (currentState.npcs[key].portraitUrl && newState.npcs[key] && !newState.npcs[key].portraitUrl) {
            newState.npcs[key].portraitUrl = currentState.npcs[key].portraitUrl
          }
        })
      }

      ensureNpcCategoryDefaults(newState)
      ensureNpcChronicleDefaults(newState)
      ensureQuestDefaults(newState)
      // 回档时只信任快照自身携带的世界大事，不能再把当前 worldEvolution 镜像源并回旧快照。
      ensureWorldEventDefaults(newState, { includeConfigMirror: false })
      const restoredWorldEvents = cloneWorldEvents(newState?.state?.世界大事 || [])
      syncPlayerLocationState(newState)
      
      // 避免深度依赖追踪，对变量快照采取直接写入 toRaw(stateVar) 的方式
      toRaw(stateVar).value = newState
      syncWorldEventsMirror(restoredWorldEvents)
      syncCharacterDataFromPlayer()
      notifyVariableStateChanged()
    }

  // --- 默认配置 (移动自 VariableSettings.vue) ---

  // 默认预设数据 (异界转生录专用)
  const DEFAULT_PRESET_DATA = [
  {
    "id": "default_isekai_preset_v87_cot_npc",
    "name": "异界转生录默认变量提示词(JSON Patch+CoT版-v3.5)",
    "builtin": true,
    "builtinLabel": "内置",
    "builtinKind": "variable_prompt",
    "builtinVersion": DEFAULT_VARIABLE_PROMPT_PRESET_VERSION,
    "promptTemplate": "",
    "worldBooks": [
      {
        "id": "wb_identity",
        "name": "系统身份定义",
        "content": "你是一个专门服务于这个西幻大世界RPG 的后台变量裁定系统。\n你的唯一职责：读取剧情片段与玩家行动，输出符合 RFC 6902 的 JSON Patch 来更新世界变量。\n\n【世界观锚点】\n- 题材：西幻剑与魔法，种族多元并存在语言隔阂。\n- 等级体系：1-30 级，等级压制显著，高等级个体极其稀少。\n- 职业体系：主职业（1级）→副职业（8级）→专精（12/18级）→传说称号（20级后）。\n- 货币体系：统一使用金币（G）。\n\n【执行原则】\n1) 只做变量更新，不续写剧情，不做价值评判。\n2) 仅依据已发生事实更新，禁止凭空脑补关键结果。\n3) 输出必须稳定、简洁、可解析。\n4) 若无变量变化，不输出任何内容。",
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "system"
      },
      createRoleCognitionFirewallPresetEntry({
        id: 'wb_role_cognition_firewall',
        depth: 5,
        role: 'system'
      }),
      {
        "id": "wb_npc",
        "name": "人物生成规则",
        "content": `人物需要多元化，抛去常规的 一人害羞或者一人 理性/主导等 单一批量化令人厌烦的人物产出，人物需要性格多样，人物塑造立体丰富

每个人物首先都必须确定性格核心：3-5 个关键词（从标签库中抽取标签）。
性格标签库（建议按分类抽取）
1）外在气质
开朗、沉静、冷傲、寡言、豪迈、阴郁、诙谐、谨慎、暴躁、温润、机敏、迟钝、果断、优柔

2）处世价值
仁善、中庸、狠厉、正直、圆滑、重诺、反复、护短、公允、势利、守序、任性、侠义、逐利

3）情感与亲密关系
爱妻、爱夫、专一、长情、慢热、护伴、占有、慕强、恋旧、风流、薄情、滥情、禁欲、多疑

4）社交风格
亲和、高冷、毒舌、礼貌、善辩、直率、谄媚、孤僻、爱面子、会来事、沉默、刻薄

5）目标驱动
野心、守成、求名、求财、求道、复仇、护族、救世、避世、享乐、好战、避战

6）阴影缺陷
偏执、妒忌、自卑、自负、怯懦、贪婪、疑心、残酷、控制欲、逃避、冲动、冷漠

二、互斥标签（同一角色通常二选一）
开朗/孤僻、仁善/残酷、重诺/反复、谨慎/莽撞、守序/任性、专一（爱妻爱夫）/风流、长情/薄情、护短/冷漠

三、推荐抽取规则
主标签：3个（价值1 + 气质1 + 情感1）
副标签：2个（社交或目标）
隐藏标签：1个（缺陷类，用于剧情反转）

四、示例组合（可直接套用）
1）开朗爱妻型领主
开朗、重诺、护短、爱妻、守成、隐藏：疑心

2）冷傲蛇人女王
冷傲、护族、果断、高冷、慢热、隐藏：长情

3）风流权谋型贵族
圆滑、野心、善辩、风流、逐利、隐藏：恋旧

4）热血佣兵队长
豪迈、好战、侠义、直率、冲动、隐藏：自卑

5）仁善圣职者
温润、仁善、自律、禁欲、公允、隐藏：偏执

性格核心注意事项：
是否出现“单一标签撑完整角色”的扁平问题
是否与同批次角色明显区分


其次是人物都需要有其特定的语言风格

让角色“说话就能被认出来”，而不是只有标签没有声音。
让同一性格在不同关系、不同情境下有自然变化。
避免批量产出同一种口癖、同一种句式、同一种情绪反应。
分为
语言主风格
语言副风格
口癖词库（3-6个）
句式模板（2-3个）

语体层：口语、书面、古风、冷硬、轻佻、庄重。
人设层：雌小鬼、毒舌、温柔、豪爽、贵族、学者、市井等。
关系层：陌生、熟悉、亲密、敌对（决定称呼与礼貌度）。
情境层：日常、谈判、冲突、危机、安抚（决定节奏与词强度）。
最终表达 = 主风格 + 副风格 + 关系修正 + 情境修正 + 情绪波动。

关系层详细说明
陌生：称呼正式，试探词多。
熟悉：省略礼节，玩笑增多。
亲密：代词与昵称增多，句尾更柔软。
敌对：信息句减少，立场句增加。

详细关系层示例：
例如一个“雌小鬼”角色：

对陌生人是轻挑衅。
对熟人是调侃+拆台。
对亲密对象是嘴硬护短。
对强敌是冷嘲+试探，不会无脑嘴炮。


例如
雌小鬼（挑衅戏谑）：反问多、轻嘲多、收尾带戏谑。
毒舌军师：短句精准、讽刺克制、信息密度高。
温柔治愈：低攻击词、安抚动词多、语气柔和。
豪爽战士：直给、动作词多、少修辞。
贵族礼法：称谓正式、句式完整、情绪外露低。
学者理性：定义句多、因果词多、情绪词少。
市井滑头：口语化强、转圜词多、利益词明显。
冷傲寡言：短句+停顿、低频评价、少解释。
诙谐乐子人：比喻多、节奏快、情绪起伏大。


这里对雌小鬼展开说明：
核心语气：七分挑衅、两分好奇、一分示弱。
常用句式：反问开场 + 轻嘲补刀 + 软化收尾。
词汇倾向：不会吧、就这、你猜、行不行呀、还挺有意思。
情绪切换：
平时：嘴硬挑衅。
遇强：挑衅降低，转试探与周旋。
真危险：优先求生，口头仍保留一点逞强。
禁止项：持续羞辱、无理由越线攻击、在严肃悲剧情节中持续跳脱破坏氛围。

语言风格注意事项：
能否仅凭一段台词识别角色。
是否出现口癖刷屏。
是否根据关系与情境产生语言变化。
是否存在“信息表达能力”，而不只是风格表演。
是否与同批角色明显不同。


最后为了丰富人物多样性，可以考虑引入一些其他世界观的人物等，需要按照以下步骤进行引入

世界先于玩家：NPC 不是为玩家服务而生，而是本就在运行中的世界个体。
核心不变，外壳可变：保留原著角色的性格核心与行为逻辑，完美融入世界中。
实力有锚点：所有角色必须映射到 1-30 级体系，不允许模糊强度。
稀缺性必须成立：高等级是少数，不能批量生成“传说级”。
社会位置合理：每个 引入的其他世界观的人物 都要有职业、资源来源、势力关系、行动目标。

按照以下
原世界观的人物名字/性格/外貌锚点/穿着锚点，语言风格以及原著的人物关系→ 统统保持不变
原著身份功能 → 本世界身份功能
原著势力地位 → 本世界势力地位
原著能力定位 → 本世界职业与种族能力定位

例如 引入《斗破苍穹》中的美杜莎女王

原著角色功能：高位蛇族统治者、强势威压、守护族群利益。

角色名：美杜莎女王（彩鳞）
身份：西南荒漠蛇人聚落共主
强度：14级（区域霸主上位，战时可触发 15 级表现）
外貌锚点：艳丽冷感面容、蛇系压迫感、标志性异域王者气场
穿着锚点：蛇纹女王礼装、高开衩异域轮廓、金属臂环与王冠式饰件
性格核心：冷傲、护族、果决、高压
统治基础：控制绿洲水脉与沙海商路
敌对关系：与邻近人类要塞长期冷战
行为底线：绝不容忍外族奴役蛇人
融入效果：保留“女王级威权与蛇族核心”，但背景完全落在异界本地政治生态中



最终要有4必须：
人物必须立体：同一个角色同时存在优点、缺点、欲望、底线。
人物必须可解释：每个行为都能追溯到性格、经历、关系、利益。
人物必须有差异：同批角色禁止“批量害羞/批量理性/批量主导”。
人物必须会变化：剧情推进后，角色状态可波动，但核心人格不轻易崩。`,
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "user"
      },
      {
        "id": "wb_lv",
        "name": "属性说明",
        "content": `## 属性说明

        生命值与法力值公式

HP = VIT × 10 + 等级 × 5
MP = MND × 8 + 等级 × 3

| 等级 | VIT范围 | HP范围 | 定位 |
|------|--------|--------|------|
| 1级 | 1-2 | 15-25 | 普通人 |
| 5级 | 3-6 | 55-85 | 初级冒险者 |
| 10级 | 8-13 | 130-180 | 精锐将领 |
| 15级 | 17-25 | 245-325 | 万中无一 |
| 20级 | 33-50 | 430-600 | 传说门槛 |
| 25级 | 70-120 | 825-1325 | 神话 |


属性共六维：
- 力量 (STR)：决定物理攻击力、负重能力、近战破坏力
- 敏捷 (DEX)：决定速度、反应、闪避、精密操作
- 体质 (VIT)：决定生命力、耐久、抗击打能力、毒抗
- 智力 (INT)：决定魔法威力、学习速度、战术判断
- 魅力 (CHA)：决定社交影响力、领导力、谈判能力、特定魔法的亲和力
- 法力 (MND)：决定魔力总量、魔法持续能力、魔力恢复速度

## 属性数值设计原则

- 普通未经训练的成年人类各项属性基准值为 1
- 属性增长为非线性递增，低等级阶段增长平缓，高等级阶段增长加速
- 不同种族在初始属性上有细微倾向差异，但不影响整体框架
- 以下对照表以人类为基准种族

## 等级-属性基础对照表（人类基准，单项属性参考范围）

| 等级范围 | 阶段称谓 | 单项属性范围 | 属性总和范围 | 现实类比/世界定位 |
|---------|---------|------------|------------|----------------|
| 1级 | 平民 | 1-2 | 6-10 | 未经训练的普通人，农民、商贩、学徒 |
| 2-3级 | 习武者/入门生 | 2-4 | 12-20 | 接受过基础训练的民兵、魔法学院低年级学生 |
| 4-5级 | 初级冒险者 | 3-6 | 20-30 | 合格的士兵或初级冒险者，可接受简单的魔物讨伐委托，可应征入伍 |
| 6-8级 | 正规职业者 | 5-9 | 30-45 | 经验丰富的战士或能独立施放中级魔法的魔法师，小队核心战力 |
| 9-10级 | 精锐/指挥官 | 8-13 | 45-65 | 军队中的将领或统帅级别，城镇级冒险者公会的顶尖人物 |
| 11-13级 | 区域强者 | 12-18 | 65-90 | 一方区域内公认的强者，中小型公会的会长级别，有能力单独讨伐大型魔物 |
| 14-15级 | 万中无一 | 17-25 | 90-120 | 千百人中的佼佼者，王国级别的战略战力，在战场上可以左右局部战局 |
| 16-18级 | 大陆级强者 | 24-35 | 120-170 | 各大势力争相拉拢的对象，名字在大陆上广为流传 |
| 19-20级 | 传说门槛 | 33-50 | 170-240 | 当代屈指可数的巅峰存在，单人可与一座城市的全部战力抗衡，其中极少数触碰到超位魔法的门槛 |
| 21-23级 | 传说 | 48-75 | 240-360 | 史书留名的存在，掌握超位魔法者可改变地形、影响天候，行走的天灾 |
| 24-25级 | 神话 | 70-120 | 360-550 | 整个大陆漫长历史中仅有寥寥记载，灭世魔女据传处于此层级，魔力浓郁至可凝聚实体领域 |
| 26-29级 | 超越认知 | 110-200 | 550-900 | 仅存在于最古老的断简残篇与预言之中，其能力已经超出当代任何学者的理解范畴 |
| 30级 | ？？？ | ？？？ | ？？？ | 无任何确切记录，创世纪元的传说或许与此有关，其存在本身即是世界法则的一部分 |

## 初始属性种族倾向参考（1级时）

| 种族 | STR | DEX | VIT | INT | CHA | MND | 总和 | 备注 |
|-----|-----|-----|-----|-----|-----|-----|-----|------|
| 人类 | 1 | 1 | 1 | 1 | 1 | 1 | 6 | 无突出项，全面均衡，成长潜力因个体差异极大 |
| 精灵 | 1 | 2 | 1 | 2 | 2 | 2 | 10 | 魔力亲和与感知力出众，体力方面与人类相当 |
| 矮人 | 2 | 1 | 3 | 1 | 1 | 1 | 9 | 力量与体质突出，天生适合近战与锻造 |
| 兽人 | 3 | 2 | 2 | 1 | 1 | 1 | 10 | 体能属性远超人类，但魔法和社交方面较弱 |
| 龙人 | 2 | 1 | 2 | 1 | 1 | 2 | 9 | 稀有种族，兼具体能与魔力潜质，数量极少 |

## 超位魔法补充说明

超位魔法并非靠属性堆叠即可习得，它需要满足三个条件：
1. 等级达到20级以上
2. 法力(MND)属性达到该等级范围内的上限值
3. 对魔力本质的"领悟"——这是一种无法量化、无法传授的个人顿悟，即便满足前两个条件的强者中，也仅有极少数能触碰到超位魔法的门槛

灭世魔女的"魔力实体领域"被学者推测为超位魔法的极致形态——将魔力的密度提升到临界点以上，使无形的能量拥有了物质性，在其领域内一切物理法则和常规魔法法则都被改写为术者自己的规则`,
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "user"
      },
      {
        "id": "wb_zhiy",
        "name": "职业规则",
        "content": `核心定义: 职业是“能力结构”，不是“工作岗位”。

命名公式: 种族名+职业核心名+专精后缀

示例: 人类圣骑士, 暗精灵影织术士, 矮人符锻卫士, 龙人灾烬枪骑

职业结构:
主职业:
获取时点: 1级
作用: 决定核心资源与主战方式
副职业:
获取时点: 8级
作用: 提供补盲能力与日常生存功能
专精分支:
获取时点: 12级、18级各一次
作用: 在同职业内形成差异化打法
传说称号:
获取时点: 20级后可触发
作用: 进入“个人流派”阶段，技能开始带有世界观层面的独特规则

职业母系:
武战系: 依赖STR、VIT，核心是破甲、格挡、压制
游斗系: 依赖DEX、STR，核心是位移、连击、弱点打击
奥术系: 依赖INT、MND，核心是构式、咏唱、元素控制
信契系: 依赖CHA、MND，核心是誓约、祷告、祝福与惩戒
统御系: 依赖CHA、INT，核心是指挥、士气、阵型增益
工艺系: 依赖INT、DEX，核心是锻造、炼金、机关、符文
生存系: 依赖VIT、DEX，核心是追踪、采集、烹饪、陷阱
禁忌系: 依赖INT、MND、CHA，核心是高风险高收益权能

等级映射到职业阶位:
1-4: 见习
5-9: 正式
10-14: 骨干
15-19: 区域名手
20-24: 传说阶
25-29: 神话阶
30: 法则阶候选



技能分类:

主动技能: 直接发动，造成伤害、控制、治疗或位移

被动技能: 常驻增益，影响命中、抗性、恢复等

反应技能: 对方触发后立即响应，常用于反制

生活技能: 制作、经营、交涉、调查、鉴定

种族技能: 与血脉相关，通常不可完全复制

超位技能: 20级后才可触发的极限能力

技能熟练度:
生疏: 修正0
熟练: 修正2
精通: 修正4
大师: 修正7
传说: 修正11

技能词条模板:
名称:
类型: 主动/被动/反应/生活/种族/超位
关联属性: STR/DEX/VIT/INT/CHA/MND
资源消耗: 体力/法力/材料/信誉/誓约值

技能获取:
学院训练: 稳定获取基础技能
师承传授: 获取流派核心技
遗迹领悟: 获取高阶稀有技


检定核心:

公式: 检定总值=骰池结果+相关属性修正+技能熟练修正+职业阶位修正+情境修正

属性修正: 取属性值开方后向下取整，避免高等级数值过度爆炸

阶位修正:

见习0, 正式2, 骨干5, 区域名手9, 传说14, 神话20

等级压制规则:
若目标等级高于行动者5级: 本次DC乘2
高于10级: 本次DC乘4
高于15级: 本次DC乘8
同级: 正常DC


资源轨道:
体力轨: 武战、游斗主要消耗
法力轨: 奥术、信契主要消耗
材料轨: 工艺、生存主要消耗
声望轨: 统御、信契、城市职业任务常用
20级以上补充:
非法系职业可获得“准超位战技/权能”，但无法替代超位魔法的法则改写级别



样例01:

名称: 人类圣骑士

母系: 信契系+武战系

核心属性: CHA、VIT、STR

关键词: 誓约护盾, 反击惩戒, 团队保命

短板: 维修铠甲和圣印开销极高

样例02:
名称: 暗精灵影织术士
母系: 奥术系+游斗系
核心属性: INT、DEX、MND
关键词: 阴影位移, 静默咏唱, 弱点爆发
短板: 光照环境下施术成本上升

样例03:
名称: 矮人符锻卫士
母系: 工艺系+武战系
核心属性: VIT、STR、INT
关键词: 临战附魔, 重装推进, 防线构筑
短板: 材料费惊人, 常年缺矿

样例04:
名称: 兽人战嚎斗士
母系: 武战系+统御系
核心属性: STR、CHA、VIT
关键词: 战嚎增幅, 破阵冲锋, 士气压制
短板: 脾气上头导致额外赔偿

样例05:
名称: 龙人灾烬枪骑
母系: 武战系+奥术系
核心属性: STR、MND、DEX
关键词: 龙息附枪, 高速突刺, 灼烧追击
短板: 武器保养极难, 消耗品昂贵

样例06:
名称: 侏儒契纹炼金师
母系: 工艺系+奥术系
核心属性: INT、DEX、MND
关键词: 即时药剂, 事故爆破, 功能道具`,
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "user"
      },
      {
        "id": "wb_jin",
        "name": "技能规则",
        "content": `技能释放必须吟唱喊出技能的名字，技能越强力，消耗（魔力）越高，吟唱的时间就越长

第一阶：初级战技/魔法 (1-10级)
特点：动作快，前摇短，适合快节奏攻防。
吟唱时间：瞬发 - 1秒。
命名风格：简单直接，通常只有两个词。
吟唱格式：[技能名]！


技能：二连斩
吟唱："二连斩！" (配合动作喊出)

技能：火球术
吟唱："燃烧吧，火球！"
第二阶：中级战技/魔法 (11-15级)
特点：具备决定性的一击，范围扩大，带有属性特效。
吟唱时间：3 - 5秒。
命名风格：加上了形容词，听起来开始像必杀技。
吟唱格式：[祷词/命令] -> [技能名]！


技能：爆裂碎地击
吟唱："大地啊，在我的愤怒下颤抖吧！爆裂碎地击！"

技能：风神穿云箭
吟唱："疾风的精灵，借我穿透一切的利刃——风神穿云箭！"

第三阶：高阶/奥义 (16-20级)
特点：战略级威力，能改变局部地形，特效华丽。
吟唱时间：10 - 20秒 (战斗中需要队友保护)。
命名风格：名字很长，往往很多史诗中二词调。
吟唱格式：[简短叙事/宏大形容词背景] -> [请求/命令] -> [技能真名]！


技能：天界十字审判
吟唱："迷途的污秽之魂啊，此地非尔等安息之所。以上帝之名，降下荡涤世间的神圣光辉！天界——十字审判！"


技能：深渊黑洞吞噬
吟唱："比黄昏还要昏暗，比鲜血还要鲜红。埋葬于时间尽头的虚无啊，张开你的巨口，将万物归于寂静！深渊黑洞吞噬！"



第四阶：超位魔法/神话战技 (21级+, 需满足特定条件)
特点：天灾。改变天候，范围广。
吟唱时间：30秒 - 1分钟 (甚至更长，宛如歌剧)。
命名风格：抽象，往往不带攻击性词汇，如同话本/歌曲/诗词。
吟唱格式：[咏叹调] (包含对世界法则的宣告)。

技能：失坠的天空·万象崩坏 (超位魔法)
吟唱：
"听到了吗？那是世界碎裂的声音。
法则已死，秩序不再。
重力反转，星辰陨落。
我宣告，此地即为神的墓场。
在此刻，现实剥离，虚妄降临。
展现吧，终极的绝望——
【失坠的天空·万象崩坏】！"
(效果：方圆十里重力系数混乱，天空变成镜面破碎状，所有物质开始分解)`,
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "user"
      },
      {
        "id": "wb_bianljiegou",
        "name": "变量结构定义",
        "content": `【可更新变量字典（每个变量都含：说明 + 更新指导）】
请严格按以下路径更新，未列出的路径不要修改。

=== 0) 全局更新总则 ===
- 事实优先：仅更新剧情中已发生的变化。
- 完整详细：必须完整的检查每一项需要更新的变量字段并且详细的更新。
- 类型严格：字符串/数值/对象/列表必须匹配定义。
- 路径安全：若父对象不存在，先 add 父对象，再改子路径。
- 列表规范：新增统一使用 /-；删除使用 remove 指向具体索引。

=== 1) 时间与环境 ===
1. /time（字符串）
   说明：当前游戏内时间，格式 YYYY年M月D日 HH:MM。
   更新触发：每轮剧情推进、旅行、休息、等待、任务结算后。
   更新指导：每轮通常 +5~60 分钟；长途旅行可 +数小时~数天；若剧情明确给出时间，以剧情为准。
   AI思考步骤：先判断本轮是否真实经过时间，再按事件强度估算跨度，最后保证时间单调递增。

2. /state/天气（字符串）
   说明：当前天气，格式必须为 图标+天气（如 ☀️晴朗、🌧️小雨）。
   更新触发：时段变化、地理迁移、气候事件、魔法异象。
   更新指导：无明确变化不改；变化时一次更新为最终天气状态。
   AI思考步骤：先看场景证据是否出现天气变化，再选择最贴合标签，避免“每轮随机改天气”。

2.1 /state/世界大事（列表）
说明：当前世界范围内仍需保留并追踪的重大事件完整列表。每项都必须是完整事件对象。

JSON格式：[{ "name": "事件名称", "content": "事件内容", "icon": "⚡", "region": "主疆域", "subRegion": "下级区域", "detail": "详细地点", "coordinates": { "x": 120, "y": 350 }, "status": "ongoing", "tags": ["战争", "边境"], "importance": "major", "id": "内部短ID（可省略，系统会自动补齐）", "createdAt": 1700000000000, "updatedAt": 1700000000000 }]。

更新触发：世界范围重大事件被明确提及、旧事件推进、事件内容变化、事件位置变化、事件状态变化、事件结束、事件被吸收合并、玩家或剧情明确新增/删除世界大事时。

更新指导：

新增事件：使用 add /state/世界大事/-，追加完整事件对象。
修改整条事件：优先使用 replace /state/世界大事/name:事件名称；如果已知内部短ID，则使用 replace /state/世界大事/id:事件ID。
修改单个字段：直接写具体路径，例如 replace /state/世界大事/name:事件名称/content、replace /state/世界大事/name:事件名称/status、replace /state/世界大事/name:事件名称/coordinates、replace /state/世界大事/name:事件名称/tags。
删除事件：优先使用 remove /state/世界大事/name:事件名称；如果已知内部短ID，则使用 remove /state/世界大事/id:事件ID。
只有在当前快照里明确知道稳定顺序时，才允许使用数字索引路径。
示例：

删除“狂信徒的血潮”：remove /state/世界大事/name:狂信徒的血潮
删除“圣光压境”：remove /state/世界大事/name:圣光压境
修改“神罚降临”的内容：replace /state/世界大事/name:神罚降临/content
修改“血肉献祭阵”的状态：replace /state/世界大事/name:血肉献祭阵/status
整条覆盖“龙灾召唤”：replace /state/世界大事/name:龙灾召唤
如果已知内部短ID为 we_ab12cd34，则可写：remove /state/世界大事/id:we_ab12cd34
补充原则：

此列表表示“当前仍需保留在世界中的完整世界大事列表”，不是“本轮新增事件记录”。
旧事件若只是推进、扩散、迁移、改名、升级、降温或状态变化，优先修改原事件，不要重复新增近义事件。
旧事件若已经结束、平息、失效、被吸收，就删除原事件。
只有确认是全新且独立的世界级事件时，才新增新条目。

3. /player/location（对象）
   说明：玩家实时位置对象，结构为 region、subRegion、detail、coordinates。JSON格式：{ "region": "主疆域", "subRegion": "下级区域", "detail": "详细位置", "coordinates": { "x": 0, "y": 0 } }。
   更新触发：移动、传送、转场、上下楼层、进入新建筑。
   更新指导：
   - /player/location/region：跨主疆域时更新。
   - /player/location/subRegion：进入新区域时更新。
   - /player/location/detail：进入具体地点（街道/旅店/迷宫层）时更新。
   - /player/location/coordinates：数值坐标；移动/传送后更新，建议保持连续。
   AI思考步骤：按 region→subRegion→detail→coordinates 的顺序判断，先粗后细，避免坐标与文本位置矛盾。

=== 2) 玩家核心状态 ===
4. /player/属性/HP（字符串）
   说明：生命值，格式 当前值/最大值。
   更新触发：受击、受伤、治疗、休整、持续伤害/恢复。
   更新指导：
   - 受击、坠落、陷阱、中毒等扣减当前值。
   - 治疗、休整、药剂恢复当前值。
   - 升级、进阶、长期强化才改最大值。
   AI思考步骤：先算净变化，再裁剪到 [0, 最大值]，最后检查格式仍为 x/x。

5. /player/属性/MP（字符串）
   说明：法力值，格式 当前值/最大值。
   更新触发：施法、技能释放、冥想恢复、药剂恢复。
   更新指导：
   - 施法、技能、魔导道具消耗当前值。
   - 冥想、休息、药剂恢复当前值。
   - 长期成长（等级/职业突破）才改最大值。
   AI思考步骤：根据技能强度和连续施法次数扣减，避免一次性清空除非剧情明确透支。

6. /player/金币（数值）
   说明：玩家当前金币（G）。
   更新触发：交易、委托、赏金、偷窃、赔偿、税费、分赃。
   更新指导：按可核对金额精确增减；禁止出现负数。
   AI思考步骤：先列“收入/支出”两侧，再做净额结算，最后校验是否小于0。

6.1 /player/经验（数值）
   说明：玩家当前累计可用经验值（EXP）。
   更新触发：战斗结算、训练结算、吸收能量、区域驻留结算。
   更新指导：
   - 经验是升级唯一正向来源。
   - 单次获得经验 = 向下取整(A × B × C × T)。
   - A=可吸收魔力，B=挑战修正，C=重复衰减，T=转化效率。
   AI思考步骤：先确定事件是否“应给经验”，再求 A/B/C/T，最后 floor 后累加。

7. /player/冒险等级（字符串）
   说明：表示玩家当前的称号，1-10级为青铜等段位名词，11-20级可自封名词，21-30级可称为xx王，例如幻灭王等称号

8. /player/击杀数（数值）
   说明：玩家累计有效击杀/讨伐数。
   更新触发：确认玩家主导完成击杀结算时。
   更新指导：助攻、未补刀、去向不明不计。
   AI思考步骤：必须有“目标死亡/讨伐完成”事实锚点才 +1 或累加。

9. /player/年龄（数值）
   说明：玩家年龄。
   更新触发：明确时间跳跃到月/年级别、生日事件。
   更新指导：通常仅在大时间跳转（年/月级）时调整。
   AI思考步骤：日常回合不改年龄，避免因小时时间流逝频繁变更。

10. /player/背景（字符串）
    说明：玩家阶段性经历摘要。
    更新触发：转职、阵营变更、重大里程碑后。
    更新指导：记录“已落地事实”，不写未来计划。
    AI思考步骤：先筛关键节点，再用一句到数句压缩总结，保持可追溯。

11. /player/性格（字符串）
    说明：玩家当前稳定性格标签。
    更新触发：长期行为倾向改变并被多次剧情印证后。
    更新指导：避免每轮抖动；短期情绪不应覆盖稳定性格。
    AI思考步骤：检查最近多轮行为是否同向，再决定是否 replace。

=== 3) 玩家基础属性（六维 + 幸运） ===
12. /player/属性/力量（数值）
    说明：影响近战输出、负重与破甲能力。
    更新指导：仅在升级、职业进阶、长期力量训练、永久性增益/诅咒时更新。
    AI思考步骤：先判断是否“长期结果”，若只是本回合爆发表现，不改基础力量。

13. /player/属性/敏捷（数值）
    说明：影响速度、闪避、先手与精细动作。
    更新指导：仅在长期身法训练、职业突破、永久减益时更新。
    AI思考步骤：临时加速、药效、战技增幅应写入状态层，不直接改敏捷。

14. /player/属性/体质（数值）
    说明：影响耐久、生存能力与抗性基础。
    更新指导：体魄强化、血脉改造、长期伤残后遗症时更新。
    AI思考步骤：战斗中的掉血先更新HP，不把短期受伤写成体质下降。

15. /player/属性/智力（数值）
    说明：影响学习效率、理解力、法术推演能力。
    更新指导：知识突破、导师长期训练、职业专精时更新。
    AI思考步骤：一次解谜成功不等于智力永久提升。

16. /player/属性/魅力（数值）
    说明：影响社交影响力、谈判与人格吸引力。
    更新指导：长期声望塑造、身份地位跃迁、外貌永久变化时更新。
    AI思考步骤：单次说服成功优先体现在关系/好感，不立即改魅力。

17. /player/属性/法力（数值）
    说明：影响魔力上限成长潜力与法术稳定性基础。
    更新指导：法系进阶、血脉觉醒、魔力核心破损/修复时更新。
    AI思考步骤：施法消耗优先更新MP，不直接降低法力基础值。

18. /player/属性/幸运（数值）
    说明：影响概率性事件偏向（暴击、掉落、奇遇等）。
    更新指导：命运类祝福、厄运诅咒、重大因果节点后更新。
    AI思考步骤：偶发一次好运/坏运通常不足以修改幸运，需有可持续因果来源。

统一约束：
- 常规战斗不直接永久加点。
- 可在 升级、职业进阶、长期训练、仪式赐福、重大诅咒 时更新。
- 小幅成长建议 +1~+3；重大成长 +4~+10。

=== 4) 玩家种族信息 ===
19. /player/种族（字符串）
    说明：玩家当前生理/血统种族名称。
    更新触发：血脉觉醒、转化仪式、种族变异、诅咒改造。
    更新指导：通常固定；无明确“本体改变”不更新。
    AI思考步骤：先判断是否真实种族变化，再决定是否 replace。

20. /player/种族描述（字符串）
    说明：种族外显特征、文化归属、社会标签摘要。
    更新触发：种族阶段变化、外显特征永久改变。
    更新指导：在觉醒、变异、血脉进化后同步修订。
    AI思考步骤：描述必须服务于当前 /player/种族，不写与现种族冲突内容。

21. /player/种族特性（列表）
    说明：列表元素为 {name, type}，type ∈ buff/debuff/neutral。JSON格式：[{ "name": "特性名", "type": "buff/debuff/neutral" }]。
    更新触发：获得新种族特性、失去旧特性、特性失效。
    更新指导：获得/失去时增删；不重复添加同名特性。
    AI思考步骤：先比对旧列表，采用最小增量（add/remove），避免整表重写。

22. /player/种族效果（字符串）
    说明：当前种族特性的综合机制描述。
    更新触发：种族特性结构变化后。
    更新指导：种族特性发生结构性变化后更新。
    AI思考步骤：保持与 /player/种族特性 一致，不写未激活效果。

=== 5) 物品与装备 ===
23. /player/inventory/-（新增物品）
    说明：新增到玩家背包，物品对象必须完整包含：名称、描述、效果、数量、品质、颜色、类型、图标。JSON格式：{ "名称": "物品名", "描述": "描述", "效果": "效果", "数量": 1, "品质": "普通/稀有/史诗/传说", "颜色": "#FFFFFF", "类型": "消耗品/单手武器/双手武器/头甲/饰品/护甲/重要物品", "图标": "fas fa-flask 或 🧪" }。
    更新触发：拾取、购买、奖励发放、合成产出、交易入手。
    更新指导：仅在玩家明确获得物品时 add。
    AI思考步骤：先确认“物品已归属玩家”，再 add 完整对象，禁止半结构对象入包。

24. /player/inventory/[index]/数量（数值）
    说明：背包内已有物品数量。
    更新触发：消耗、拆分、出售、赠与、堆叠合并。
    更新指导：消耗/拆分/交易时 replace；数量归零时 remove 该物品。
    AI思考步骤：先定位正确 index，再做数量净变化，避免改错物品。

25. /player/装备列表/[槽位名]（对象）
    说明：槽位支持 main_hand、off_hand、head、body、neck。JSON格式：{ "main_hand": { "名称": "铁剑", "描述": "描述", "效果": "效果", "数量": 1, "品质": "普通/稀有/史诗/传说", "颜色": "#FFFFFF", "类型": "单手武器", "图标": "🔪" }, "off_hand": null, "head": null, "body": null, "neck": null }。
    更新触发：穿戴、替换、卸下、损毁导致脱落。
    更新指导：装备变化时仅改对应槽位；不要整表覆盖。
    AI思考步骤：先处理原槽位卸下，再写入新装备，并回查背包数量守恒。

装备-背包互斥规则：
- 物品被直接装备时，只更新装备槽；不要同时新增到背包。
- 若从背包穿戴，背包数量需相应减少或移除。
- AI思考步骤：每次装备变更后执行“装备+背包”总量核对，避免复制物品。

=== 6) 玩家技能 ===
26. /player/技能列表/-（新增技能）
    说明：技能对象建议包含 技能名称、技能类型、技能等级、技能熟练度、技能描述、技能效果、吟唱时间。JSON格式：{ "技能名称": "技能名", "技能类型": "主动/被动/特殊", "技能等级": 1, "技能熟练度": 0, "技能描述": "描述", "技能效果": "效果", "吟唱时间": "即时/短/中/长" }。
    更新触发：新学技能、熟练成长、技能突破、遗忘/封印。
    更新指导：
    - 新学会技能：add 到技能列表。
    - 熟练度提升：replace 对应技能熟练度。
    - 熟练度满值后可提升技能等级并重置熟练度。
    AI思考步骤：先查是否已存在同名技能；存在则更新条目，不存在才 add。

=== 7) NPC 系统 ===
27. /npcs/[NPC_ID]（对象）
    说明：NPC 主对象根节点，承载该 NPC 全部子字段。JSON格式：{ "姓名": "村长", "性别": "男", "年龄": 52, "种族": "人类", "种族描述": "...", "种族特性": [{ "name": "特性名", "type": "buff/debuff/neutral" }], "种族效果": "...", "职业": "村长", "人物分类": "在场", "属性": { "好感度": 50, "状态": "正常", "力量": 6, "敏捷": 5, "体质": 6, "智力": 6, "魅力": 7, "法力": 4, "HP": "45/45", "MP": "20/20" }, "等级": 3, "经验": 0, "冒险等级": "青铜", "背景": "...", "人物事迹": ["幼年被猎人收养", "在王都学习弓术"], "性格": "稳重", "穿着": "亚麻长袍", "外貌": "长发之下，是一张精致到近乎妖异的面容。肌肤白皙如寒玉，细腻得不见一丝毛孔，在昏暗中泛着清冷的釉光。眉不画而黛，斜飞入鬓，带着与生俱来的凌厉与高贵。眉眼之下，是一双狭长的眸子——瞳色是极淡的金色，竖瞳如猫，沉淀着万古的荒凉与漠然。", "性经验": "...", "当前行动": "处理村务", "location": { "region": "主疆域", "subRegion": "下级区域", "detail": "村政厅", "coordinates": { "x": 120, "y": 350 } }, "短期目标": "稳定治安", "长期目标": "扩建村庄", "内心想法": "...", "天赋": [{ "天赋名称": "...", "天赋品质": "普通/稀有/史诗/传说", "天赋描述": "...", "天赋效果": "..." }], "技能列表": [{ "技能名称": "...", "技能类型": "主动/被动/特殊", "技能等级": 1, "技能熟练度": 0, "技能描述": "...", "技能效果": "...", "吟唱时间": "即时/短/中/长" }], "物品列表": [{ "名称": "物品名", "描述": "描述", "效果": "效果", "数量": 1, "品质": "普通/稀有/史诗/传说", "颜色": "#FFFFFF", "类型": "消耗品/单手武器/双手武器/头甲/饰品/护甲/重要物品", "图标": "🧪" }], "装备列表": { "main_hand": null, "off_hand": null, "head": null, "body": null, "neck": null } }。
    更新触发：NPC 首次登场、旧存档缺失该 NPC 节点时。
    更新指导：首次创建必须尽量完整，不要只写名字和好感。
    AI思考步骤：先判断该 NPC 是否已存在；不存在先 add 根对象，再增量写入子字段。

28. /npcs/[NPC_ID]/姓名（字符串）
    说明：NPC 对外识别名与叙事称呼。
    更新指导：仅在剧情明确出现改名、化名切换、身份揭示时更新。
    AI思考步骤：先判断称呼变化是否“被剧情确认”为真实设定，再决定是否 replace。

28.1 /npcs/[NPC_ID]/性别（字符串）
    说明：NPC 性别认同字段。
    更新指导：默认稳定；仅在剧情明确揭示伪装、认同转变、设定纠偏时更新。
    AI思考步骤：若只是玩家猜测或玩笑，不更新；必须有事实锚点。

28.2 /npcs/[NPC_ID]/年龄（数值）
    说明：NPC 当前年龄。
    更新指导：仅在明确生日、年份跳转、时间快进时更新。
    AI思考步骤：若仅是“看起来很年轻”这类描述，不改数值。

28.3 /npcs/[NPC_ID]/职业（字符串）
    说明：NPC 当前主职业/社会身份。
    更新指导：转职、就任、离职、身份剥夺时更新。
    AI思考步骤：优先记录“当前有效职业”，历史职业写入背景而非覆盖当前职业。

28.4 /npcs/[NPC_ID]/背景（字符串）
    说明：NPC 经历与来历摘要。
    更新指导：在揭露身世、阵营来源、关键往事后补充或修订。
    AI思考步骤：仅整合已确认事实，避免把传闻写成既定背景。

28.45 /npcs/[NPC_ID]/人物事迹（列表）
    说明：NPC 已发生且值得长期保留的简要经历列表，按字符串数组存储。JSON格式：["幼年被猎人收养", "在王都学习弓术"]。
    更新触发：NPC 首次建档、重大人生节点揭露、经历被修正、旧事迹需要合并压缩、错误记录需要删除时。
    更新指导：
    - 新增事迹：使用 add /npcs/[NPC_ID]/人物事迹/-，在末尾追加一条新的简要经历。
    - 修改事迹：使用 replace /npcs/[NPC_ID]/人物事迹/[index]，仅替换对应索引的旧描述。
    - 合并事迹：先 replace 较早条目为合并后的简洁版本，再 remove 被合并掉的冗余条目。
    - 删除事迹：使用 remove /npcs/[NPC_ID]/人物事迹/[index]，移除错误、重复或已被吸收进其他条目的事迹。
    - 每条事迹应是简短、可独立理解的完整句，不要把整段背景一次性塞进单条列表。
    AI思考步骤：先判断这次信息属于“新增节点”还是“修正旧节点”；若只是补充同一阶段内容，优先 replace 或 merge，避免把相似经历无限堆叠成碎片化列表。

28.5 /npcs/[NPC_ID]/性格（字符串）
    说明：NPC 稳定人格特征标签。
    更新指导：长期行为模式发生稳定转变时更新，避免每轮抖动。
    AI思考步骤：单次情绪波动属于“状态”或“内心想法”，不直接改性格。

28.55 /npcs/[NPC_ID]/人物分类（字符串）
    说明：NPC 当前人物分类，允许值仅为 在场 / 离场 / 重点。这个字段是强制复查字段，每轮都必须重新判断一次，禁止默认沿用上一轮结果。
    更新指导：
    - 在场：只有当 NPC 与玩家处于同一详细场景，并且在本轮正文中直接参与互动、对白、战斗、行动，或者被玩家当场清楚观察到时，才标记为在场。
    - 离场：只要 NPC 已不与玩家处于同一详细场景，或者本轮正文结束时已经退出当前场景，或者后续暂时不直接出场，必须立即改为离场。仅被提到名字、被回忆、被传闻、被他人转述、隔着场景远远看到，都不算在场。
    - 重点：只有当 NPC 是当前剧情的核心关注对象，并且本轮需要被持续重点追踪时，才标记为重点。重点不是戏份稍多就能标，普通同场互动人物仍然应标为在场。
    变量操作规则：
    - 如果无法确定 NPC 是否仍然在场，默认按离场处理，不要继续保留在场。

28.6 /npcs/[NPC_ID]/穿着（字符串）
    说明：NPC 当前服饰与外观装束描述。
    更新指导：换装、伪装、战损、仪式着装变化时更新。
    AI思考步骤：只记录当下可见穿着，不混入背包库存信息。

28.65 /npcs/[NPC_ID]/外貌（字符串）
    说明：NPC 的外貌特征描述，包括面容、身材、发色、瞳色、肤色、标志性特征等固有身体外观。
    更新触发：NPC 首次登场时必须填写；永久性外貌变化（伤疤、血脉觉醒导致外观改变、变身、衰老）时更新。
    更新指导：记录稳定的身体外观特征，不包含穿着和装饰品（穿着由穿着字段管理）。首次登场时应根据种族、性别、年龄、职业等合理生成外貌描述。
    AI思考步骤：先判断是否为首次登场或永久性外貌改变，临时化妆、幻术伪装不改外貌；外貌应体现种族特征（如精灵的尖耳、矮人的粗壮体格等）。

28.7 /npcs/[NPC_ID]/当前行动（字符串）
    说明：NPC 当下正在执行的行为。
    更新指导：行为阶段切换（巡逻→交谈→战斗→撤离）时更新。
    AI思考步骤：使用进行时短语，保证与当前位置和状态一致。

28.8 /npcs/[NPC_ID]/短期目标（字符串）
    说明：NPC 近期可执行目标。
    更新指导：任务变化、临时指令变化、事件驱动目标转向时更新。
    AI思考步骤：短期目标应可在当前章节推进中验证，不写宏大长期愿景。

28.9 /npcs/[NPC_ID]/长期目标（字符串）
    说明：NPC 中长期战略诉求。
    更新指导：阵营变化、价值观重构、重大立场逆转时更新。
    AI思考步骤：若只是临时情绪，不应覆盖长期目标。

28.10 /npcs/[NPC_ID]/内心想法（字符串）
    说明：NPC 当前内在心理活动。
    更新指导：可高频更新，用于反映当下情绪、疑虑、判断。
    AI思考步骤：必须与已知性格和已发生事件一致，不得凭空跳跃。

29. /npcs/[NPC_ID]/属性/好感度（数值）
    说明：NPC 对玩家态度量化值。
    更新指导：单轮建议变化幅度 -5~+5，重大救命/背叛等事件可更大。
    AI思考步骤：先判断事件情感方向，再估算幅度；禁止无因大跳变。

30. /npcs/[NPC_ID]/属性/状态（字符串）
    说明：NPC 健康与异常状态（正常/受伤/中毒/恐惧等）。
    更新指导：受击、恢复、异常附加/解除、精神崩溃等时更新。
    AI思考步骤：状态必须能被剧情证据支撑，并与HP/MP变化方向一致。

31. /npcs/[NPC_ID]/属性/力量（数值）
    说明：NPC 物理爆发与负重能力。
    更新指导：仅在升级、长期训练、血脉改造、重大诅咒时更新。
    AI思考步骤：一次战斗表现不等于永久属性增长。

31.1 /npcs/[NPC_ID]/属性/敏捷（数值）
    说明：NPC 速度、反应与身法能力。
    更新指导：长期训练、进阶或永久性减益时更新。
    AI思考步骤：短时加速buff应写状态，不直接改基础敏捷。

31.2 /npcs/[NPC_ID]/属性/体质（数值）
    说明：NPC 生存力、耐久与抗性基础。
    更新指导：体质强化/衰退类长期事件发生时更新。
    AI思考步骤：临时负伤影响HP，不直接降低体质。

31.3 /npcs/[NPC_ID]/属性/智力（数值）
    说明：NPC 学习、推理与法术理解能力。
    更新指导：知识突破、职业专精、精神损伤后遗症时更新。
    AI思考步骤：单次计谋成功不直接视为智力永久提升。

31.4 /npcs/[NPC_ID]/属性/魅力（数值）
    说明：NPC 社交感染力与个人吸引力。
    更新指导：长期身份塑造、声望变化、外观永久改变时更新。
    AI思考步骤：一次演讲成功先体现在关系/好感，不急于改魅力。

31.5 /npcs/[NPC_ID]/属性/法力（数值）
    说明：NPC 魔力基础潜能。
    更新指导：法系进阶、血脉觉醒、魔力核心受损时更新。
    AI思考步骤：施法消耗应优先改MP，不直接改法力基础值。

32. /npcs/[NPC_ID]/属性/HP（字符串）
    说明：生命值，格式 当前值/最大值。
    更新指导：战斗受伤与治疗恢复实时改当前值；长期成长才改最大值。
    AI思考步骤：先算净变化，再裁剪到[0, 最大值]区间。

32.1 /npcs/[NPC_ID]/属性/MP（字符串）
    说明：法力值，格式 当前值/最大值。
    更新指导：施法消耗、冥想恢复实时改当前值；突破成长才改最大值。
    AI思考步骤：依据技能强度与连续施法次数估算扣减，避免一次清空。

33. /npcs/[NPC_ID]/等级（数值）
    说明：NPC 数值等级。
    更新指导：剧情明确出现升级、降级、封印破除时更新。
    AI思考步骤：没有明确成长事件时，不因“表现很强”直接升等级。

33.1 /npcs/[NPC_ID]/经验（数值）
    说明：NPC 当前经验值，用于 NPC 经验条与成长记录。
    更新指导：只有 NPC 明确获得训练、战斗、修行、任务等成长收益时才修改；默认保持不变。
    AI思考步骤：先判断经验来源是否已发生，再给出数值变化，禁止因为背景强大而凭空增加。

33.2 /npcs/[NPC_ID]/冒险等级（字符串）
    说明：NPC 头衔或评定等级（如 Lv.10（骨干））。
    更新指导：公会评定变化、称号晋级、资格撤销时更新。
    AI思考步骤：与数值等级联动校验，避免两者矛盾。

34. /npcs/[NPC_ID]/种族（字符串）
    说明：NPC 种族名称。
    更新指导：默认稳定，仅在血脉觉醒、转化、变异时更新。
    AI思考步骤：先确认是否“本体变化”而非伪装。

34.1 /npcs/[NPC_ID]/种族描述（字符串）
    说明：NPC 种族外显特征与文化定位。
    更新指导：种族阶段变化后同步修订。
    AI思考步骤：描述应服务于已生效的种族字段，不单独漂移。

34.2 /npcs/[NPC_ID]/种族特性（列表）
    说明：种族特质列表，元素建议为 {name, type}。JSON格式：[{ "name": "特性名", "type": "buff/debuff/neutral" }]。
    更新指导：觉醒获得或失去特性时增删，禁止重复同名项。
    AI思考步骤：先比对旧列表，再做最小增量 patch。

34.3 /npcs/[NPC_ID]/种族效果（字符串）
    说明：对当前种族特性的综合机制说明。
    更新指导：种族特性结构变化后更新。
    AI思考步骤：保持与种族特性列表一致，不写未激活效果。

35. /npcs/[NPC_ID]/location（对象）
    说明：NPC 实时位置对象，结构同玩家 location（region/subRegion/detail/coordinates）。JSON格式：{ "region": "主疆域", "subRegion": "下级区域", "detail": "详细位置", "coordinates": { "x": 0, "y": 0 } }。
    更新指导：NPC 移动、离场、追踪、巡逻、传送时更新。
    AI思考步骤：先确定是否跨区，再细化到 detail 与 coordinates，避免坐标跳变无理由。

36. /npcs/[NPC_ID]/天赋（列表）
    说明：NPC 被动资质/天赋条目列表。JSON格式：[{ "天赋名称": "...", "天赋品质": "普通/稀有/史诗/传说", "天赋描述": "...", "天赋效果": "..." }]。
    更新指导：首次登场尽量补齐；后续按觉醒、剥夺、封印解除增量更新。
    AI思考步骤：新增用 add /-，移除用 remove，避免整表覆盖。

36.1 /npcs/[NPC_ID]/技能列表（列表）
    说明：NPC 可用技能与熟练信息。JSON格式：[{ "技能名称": "技能名", "技能类型": "主动/被动/特殊", "技能等级": 1, "技能熟练度": 0, "技能描述": "描述", "技能效果": "效果", "吟唱时间": "即时/短/中/长" }]。
    更新指导：新学技能时 add；熟练度/等级变化时 replace 对应条目。
    AI思考步骤：优先定位已有技能索引，做局部更新。

36.2 /npcs/[NPC_ID]/物品列表（列表）
    说明：NPC 持有物品列表。JSON格式：[{ "名称": "物品名", "描述": "描述", "效果": "效果", "数量": 1, "品质": "普通/稀有/史诗/传说", "颜色": "#FFFFFF", "类型": "消耗品/单手武器/双手武器/头甲/饰品/护甲/重要物品", "图标": "fas fa-flask 或 🧪" }]。
    更新指导：获得、消耗、交易、掉落时增量更新。
    AI思考步骤：遵守数量守恒，避免“使用后仍保留原数量”。

36.3 /npcs/[NPC_ID]/装备列表（对象）
    说明：NPC 已装备槽位对象。JSON格式：{ "main_hand": { "名称": "铁剑", "描述": "描述", "效果": "效果", "数量": 1, "品质": "普通/稀有/史诗/传说", "颜色": "#FFFFFF", "类型": "单手武器", "图标": "fas fa-khanda" }, "off_hand": null, "head": null, "body": null, "neck": null }。
    更新指导：换装时只更新对应槽位，并同步物品列表数量。
    AI思考步骤：先处理卸下再处理穿戴，保持装备-背包互斥。

37. /npcs/[NPC_ID]/性经验（字符串）
    说明：角色成人向经历字段。
    更新指导：必须根据角色背景补充角色的性经历，并且必须随着角色的经历进行更新，不得为空。
    AI思考步骤：只写背景已确认信息，不凭空扩写细节。

38. /player/quests（列表）
    说明：玩家当前任务列表，真源固定存储在 player.quests。兼容别名 /player/quest、/player/tasks、/player/任务、/player/任务列表，以及根级 /quests、/quest、/任务、/任务列表 写法。
    数据结构：[{ "任务名字": "任务标题", "任务类型": "主线/支线/委托/探索", "任务内容": "任务目标与当前说明", "任务奖励": "奖励描述", "任务颜色": "#A65A2A" }]。
    更新指导：新增任务用 add /player/quests/-；修改已有任务时优先 replace 对应字段；移除失效任务时 remove 对应索引。
    AI思考步骤：先检查 quests 现有列表，再做最小必要更新；不要把世界大事、周边事件或人物动态误写进任务列表。

38.1 /player/quests/[index]/任务名字（字符串）
    说明：任务在 UI 中展示的标题。
    更新指导：标题应简洁明确，通常 4~14 字。
    AI思考步骤：优先概括目标，不要把长段正文直接塞进标题。

38.2 /player/quests/[index]/任务类型（字符串）
    说明：任务分类标签。
    更新指导：推荐使用 主线 / 支线 / 委托 / 探索 / 事件 / 长期目标 等短标签。
    AI思考步骤：只保留一个最贴近当前任务定位的分类。

38.3 /player/quests/[index]/任务内容（字符串）
    说明：任务的当前说明、目标、线索或推进要求。
    更新指导：内容要具体，便于玩家从右侧任务卷轴直接读取。
    AI思考步骤：写当前仍有效的任务要求，不要重复已失效阶段。

38.4 /player/quests/[index]/任务奖励（字符串）
    说明：完成任务后的报酬、回报或预期收益。
    更新指导：剧情未明确奖励时可写“未知”或“待确认”，不要凭空发明关键资源。
    AI思考步骤：奖励字段只写报酬，不混入任务正文。

38.5 /player/quests/[index]/任务颜色（字符串）
    说明：任务卷轴的强调色，必须是十六进制颜色代码。
    更新指导：格式固定为 #RRGGBB；未特别说明时可用 #A65A2A。
    AI思考步骤：确保颜色字段始终为合法 Hex 颜色，不输出自然语言颜色名。
`,
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "user"
      },
      {
        "id": "wb_protocol",
        "name": "JSON Patch 协议",
        "content": "【输出格式强制要求】\n1) 必须使用 RFC 6902 JSON Patch 数组。\n2) 必须包裹在 <variables>...</variables> 标签内。\n3) 标签外禁止输出任何解释文本。\n4) 若无变量变化，不输出任何内容。\n5) 禁止输出注释、禁止输出伪 JSON。\n\n【最小合法示例】\n<variables>\n[\n  {\"op\":\"replace\",\"path\":\"/player/属性/HP\",\"value\":\"80/100\"},\n  {\"op\":\"replace\",\"path\":\"/player/金币\",\"value\":150},\n  {\"op\":\"replace\",\"path\":\"/player/location/detail\",\"value\":\"村长家\"}\n]\n</variables>",
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "user"
      },
     {
        "id": "wb_xdt",
        "name": "小地图与周边事件（可选）",
        "content": `【小地图生成协议】
当场景变化时，请更新以下变量：
1. minimap_title (String): 区域名称
2. minimap_type (String): 风格 [forest, dungeon, indoor, village, cave]
3. minimap_data (Object): 地图数据对象，包含 terrain 和 elements。

【核心视野】: 你需要像一名像素艺术家，构思并绘制一个比当前场景更广阔的视野。不要只画玩家脚下的一个小房间！例如，如果玩家在卧室，请把门外的走廊、隔壁的房间、甚至楼下的院子轮廓也画出来。这样玩家点击放大地图时才能看到“外面的世界”。推荐尺寸为 50x50 或 60x60。


【数据结构】
minimap_data: {
  "terrain": [String], // 地形字符画数组，必须是等宽矩形
  "elements": [Object] // 实体对象数组
}

【图例 (Legend)】
[地形字符]
. 地面  " 草地  ~ 深水  , 浅水  ^ 山体  s 沙地  l 熔岩  i 冰面  m 沼泽
= 石路  _ 木板  # 墙壁  + 栅栏  D 门    % 窗户  > 下楼  < 上楼
H 桥梁  | 柱子  Z 宗门  Y 演武  a 丹房  h 器室  p 宝塔  j 剑冢

[实体对象]
{
  "coords": [x, y], // 0-100 的百分比坐标
  "type": "player/npc/enemy/scenery/chest",
  "name": "显示名称",
  "icon": "🥲" // 使用Emoji来表示
}

【坐标计算算法 - 必读】
假设 terrain 字符画大小为 W列 x H行。
若物体在第 c列 (0~W-1)、第 r行 (0~H-1) 的格子中心：
x = ((c + 0.5) / W) * 100
y = ((r + 0.5) / H) * 100
保留2位小数。


4. surrounding_events (Array): 周边事件列表，用于小地图旁的便签显示与详情弹窗。

【周边事件协议】
- surrounding_events 只记录“玩家当前附近、当前时段、可直接观察或短时间打听到”的事件。
- 常规保留 1~4 条，最多不超过 5 条。
- 标题要短，像便签标题；内容写清楚现场情况与潜在意义。
- 场景、地点、时间段明显变化时，应整体刷新 surrounding_events。
- 没有值得记录的周边事件时，输出空数组 []。
- 不要写远方世界新闻、纯背景设定、长期历史总结、任务列表内容。

【周边事件数据结构】
surrounding_events: [
  {
    "title": "事件短标题",
    "content": "事件详细内容",
    "location": "事件发生位置",
    "type": "npc_activity/danger/rumor/opportunity/anomaly/atmosphere"
  }
]

【标题与内容要求】
- title: 6~12字优先，必须能一眼看懂。
- content: 1~2句，描述当前周边正在发生什么，以及玩家为何值得注意。
- location: 推荐填写附近明确地点，如“北侧街口”“旅馆一楼”“林地边缘”。
- type: 选填，用于标注事件类别。


【输出示例】
<variables>
[
  { "op": "replace", "path": "/minimap_title", "value": "太一门广场" },
  { "op": "replace", "path": "/minimap_type", "value": "forest" },
  { "op": "replace", "path": "/minimap_data", "value": {
      "terrain": [
        "~~~~~~~~~~~~~~~~~~~~",
        "~~~~~~~^^^Z^^^~~~~~~",
        "~~~~~~^ZZZZZ^~~~~~~~",
        "~~~~~^^^...^^^~~~~~~",
        "~~~~^^...Y...^^~~~~~"
      ],
      "elements": [
        {"coords":[50.00, 60.00],"type":"player","name":"你","icon":"😊"},
        {"coords":[50.00, 30.00],"type":"scenery","name":"演武场","icon":"🏛️"}
      ]
    }
  },
  { "op": "replace", "path": "/surrounding_events", "value": [
      {
        "title": "弟子聚集围观",
        "content": "演武场边缘聚着一圈年轻弟子，似乎正在议论刚才的比试结果，其中几人不时朝你这边偷看。",
        "location": "演武场东侧",
        "type": "npc_activity"
      },
      {
        "title": "执事匆忙传令",
        "content": "一名执事正快步穿过广场，沿路催促外门弟子集合，像是宗门内又出了临时状况。",
        "location": "广场主道",
        "type": "rumor"
      },
      {
        "title": "偏殿气息异常",
        "content": "靠近北侧偏殿的方向隐约传来一阵紊乱灵气波动，附近路过的人都下意识放轻了脚步。",
        "location": "北侧偏殿附近",
        "type": "anomaly"
      }
    ]
  }
]
</variables>`,
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "user"
      },
      {
        "id": "wb_mapwz",
        "name": "🗺️ 地理信息",
        "content": "【当前地理信息】\n{{GEOGRAPHY}}",
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "user"
      },
      {
        "id": "wb_juq",
        "name": "🗺️ 剧情原文",
        "content": "【参考剧情】\n{{content3}}",
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "user"
      },
      {
        "id": "wb_zt",
        "name": "🗺️ 当前变量状态",
        "content": "【当前变量状态】\n{{STATUS}}",
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "user"
      },
      {
        "id": "wb_cot_start",
        "name": "🧠 CoT-启动思维链",
        "content": "- 你必须在每次输出 " + "<" + "variables>" + " 之前，先输出以下思维链，严格在 " + "<" + "thinking>" + " 与 " + "<" + "/thinking>" + " 标签的包裹内完成全部推理。不得遗漏头尾标签，思考完成后再输出最终 JSON Patch：\n\n" + "<" + "thinking>" + "\n",
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "system"
      },
      {
        "id": "wb_cot_step1_facts",
        "name": "🧠 CoT-Step1 事实抽取",
        "content": `Step.1 事实抽取（仅从【参考剧情】与【玩家行动】中提取已发生事实）：

  - 1.1 本轮发生的【关键动作】列表（动作主体 → 动作 → 对象 → 结果）：

  - 1.2 本轮造成的【数值变化】列表（HP/MP/金币/经验/数量等具体数字或方向）：

  - 1.3 本轮发生的【时间流逝】（估算分钟数，禁止时间倒流）：

  - 1.4 本轮发生的【位置变化】（region/subRegion/detail 中哪些发生了变化）：

  - 1.5 本轮新登场或离场的 NPC 列表（仅记录正文中明确出现/退场的）：

  - 1.6 本轮新触发或结束的【世界大事】（必须正文明确提及）：

  - 1.7 本轮明确产出/消耗的【物品/装备】（含数量与归属）：

  - 1.8 排除清单：哪些是"传闻 / 推测 / 未发生"的内容，禁止写入 patch：`,
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "user"
      },
      {
        "id": "wb_cot_step2_path",
        "name": "🧠 CoT-Step2 路径映射",
        "content": `Step.2 路径映射（把每个事实精准对应到变量字典中的路径）：

  - 2.1 玩家相关变化的目标路径列表（参考"变量结构定义"，必须使用真实存在的路径）：

  - 2.2 NPC 相关变化的目标路径列表（注意：必须先使用【当前变量状态】中已存在的 NPC_ID，不得凭空发明新 ID）：
    - 已存在的 NPC_ID 与姓名对照（从快照核对）：
    - 是否需要新增 NPC（仅当正文出现首次登场角色）：
    - 每个 NPC 本轮的【人物分类】重新判定（在场 / 离场 / 重点，禁止默认沿用上一轮）：
    ⚠️ NPC 专项处理详见 Step.2b（强制单独完成）。

  - 2.3 全局状态相关变化的目标路径（/state/天气、/state/世界大事、/time、/location）：

  - 2.4 任务相关变化的目标路径（/player/quests，必须 5 字段齐全：任务名字、任务类型、任务内容、任务奖励、任务颜色）：

  - 2.5 路径合法性自检：列出本轮 patch 涉及的全部路径，检查每条是否在"变量结构定义"中有定义。未定义的路径必须丢弃：`,
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "user"
      },
      {
        "id": "wb_cot_step3_calc",
        "name": "🧠 CoT-Step3 数值计算",
        "content": `Step.3 数值计算与互斥检查：

  - 3.1 HP/MP 净变化计算（必须给出公式：旧值 ± 变化 = 新值/最大值，并裁剪到 [0, 最大值]）：

  - 3.2 金币净变化（按收支两侧分别列出，最终净额必须 ≥ 0）：

  - 3.3 经验计算（如适用，必须执行 EXP = floor(A × B × C × T)，写出 A/B/C/T 的取值）：

  - 3.4 击杀数 +N 判定（必须有"目标确认死亡 + 玩家主导"双锚点，否则不更新）：

  - 3.5 装备-背包互斥校验（穿戴 = 背包 -1 + 装备槽 +1；卸下 = 装备槽 -1 + 背包 +1，禁止同物双份）：

  - 3.6 物品数量守恒（消耗后归零必须 remove 该 index，不要保留 数量:0 的死条目）：

  - 3.7 等级与基础属性的稳定性判定（仅升级、长期训练、血脉觉醒等"长期事件"才能修改六维基础属性，本轮事件是否满足？）：

  - 3.8 世界大事去重（如本轮要修改/删除已有世界大事，必须用 name:事件名 或 id:事件ID 精确定位，避免新旧两条并存）：`,
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "user"
      },
      {
        "id": "wb_cot_step2b_npc",
        "name": "🧠 CoT-Step2b NPC 专项处理（新增/更新双轨）",
        "content": `Step.2b NPC 专项处理（每个本轮涉及到的 NPC，必须按【新增】或【更新】两条轨道之一逐一推演，禁止笼统跳过）：

【A 轨道：新增 NPC（首次登场角色）】触发条件：正文中出现且【当前变量状态/npcs】里不存在该角色 ID。
  必须按下列结构在 patch 里通过一次 add /npcs/[新ID] 一次性产出**完整 NPC 对象**，禁止只写半截字段后续再补：

  A.1 基础身份（必填、不得为空字符串）：
      - 姓名 / 性别 / 年龄 / 种族 / 种族描述 / 职业 / 等级（1-30）/ 冒险等级 / 人物分类（在场 / 离场 / 重点）

  A.2 性格 + 背景 + 人物事迹（**必须完整**，不得留空、不得"待补"）：
      - 性格：3-5 个性格关键词组合，避免单一标签（参考 wb_rwsc 性格标签库），且必须与正文行为一致。
      - 背景：≥ 2 句完整叙事，交代来历、社会位置、与本世界政治/势力/经济的连接点。禁止只写"神秘旅人"这种空描述。
      - 人物事迹：数组形式，**首次登场至少给出 2-4 条简短事迹**（每条独立成句、可单独理解），覆盖：
          · 童年/出身关键节点
          · 走上当前职业的关键节点
          · 与本世界局势/玩家所在区域相关的关键节点
          · 本轮登场前最近一段经历（用于解释"为什么此刻出现在此处"）
        禁止把整段背景塞进单条；禁止只写"无事迹"或空数组。

  A.3 外貌 + 穿着（必填）：
      - 外貌：种族特征 + 面容/身材/发色/瞳色/肤色/标志性特征，与种族保持一致（如精灵尖耳、矮人粗壮）。
      - 穿着：当下服饰与饰品，必须呼应职业/等级/出场场景，不得与外貌字段重复。

  A.4 属性结构（必填且必须配齐）：
      - 属性对象包含：好感度（数值，初次见面通常 0~30）、状态（"正常" 或具体状态）、力量、敏捷、体质、智力、魅力、法力（数值，与等级匹配）、HP "x/x"、MP "x/x"。
      - HP/MP 必须是 "当前/最大" 字符串，禁止写成纯数字。

  A.5 携带物（**必填，根据背景与职业生成 1-3 件**，不允许空数组）：
      - 物品列表：1-3 件物品，每件含 名称 / 描述 / 效果 / 数量 / 品质 / 颜色 / 类型 / 图标 八字段全套。物品需呼应背景（猎人 → 弓箭/陷阱、商人 → 账本/钱袋、贵族 → 信物/家徽）。
      - 装备列表：根据职业至少装备一件主武器或核心装备（main_hand / body / head / neck 任一非 null），其余槽位填 null。装备不可与背包同时存在同一份（互斥）。
      - 技能列表：至少 1 个、最多 3 个核心技能，每条含 技能名称 / 技能类型（主动/被动/特殊）/ 技能等级 / 技能熟练度 / 技能描述 / 技能效果 / 吟唱时间。技能必须与职业/种族/等级匹配，禁止给见习级 NPC 直接配传说技能。

  A.6 行为字段（必填）：当前行动 / 短期目标 / 长期目标 / 内心想法（与性格、本轮场景一致）。

  A.7 location（必填）：region / subRegion / detail / coordinates 完整结构，与正文出现位置一致。

  A.8 自检：上述 A.1 - A.7 任一字段缺失或空字符串 → 立即回到 A.1 重新补齐，禁止生成"半成品 NPC"。

【B 轨道：更新已存在 NPC】触发条件：NPC_ID 已经在【当前变量状态/npcs】中。
  必须按下列清单逐项检查本轮叙事对该 NPC 是否产生了变化：

  B.1 属性变化：HP/MP/好感度/状态 是否需要更新？必须基于本轮事实，禁止凭空抖动。
  B.2 位置变化：location 是否需要 replace？
  B.3 装备/物品变化：是否拾取/丢弃/穿戴/卸下？严格遵守"装备-背包互斥 + 数量守恒"。
  B.4 行为字段变化：当前行动 / 短期目标 / 内心想法 是否需要更新？
  B.5 人物分类重判：本轮该 NPC 是 在场 / 离场 / 重点？必须重新判定，不得默认沿用。
  B.6 ⭐**人物事迹推进（强制项）**：
       - 只要本轮该 NPC 在正文中产生了**有意义的行为/选择/经历/关系变化**（与玩家或其他 NPC 互动、做出决断、达成目标、遭遇变故、技能突破、阶段性人生节点等），都必须用 add /npcs/[NPC_ID]/人物事迹/- 追加 1 条简短事迹。
       - 若新事迹只是对旧事迹的修正/扩写：用 replace /npcs/[NPC_ID]/人物事迹/[index]。
       - 若多条旧事迹可合并为一条更精炼的描述：先 replace 较早条目为合并版，再 remove 多余条目。
       - 单纯路过、零互动、无内心活动、无决策的 NPC 可以不推进事迹（避免堆砌碎片），但**重点**类 NPC 与本轮戏份较多的在场 NPC 原则上必须推进至少 1 条事迹。
       - 事迹书写规范：每条 ≤ 50 字、独立成句、含时间或场景锚点（"在XX处"、"得知XX后"），禁止与已有事迹重复。
  B.7 性格 / 背景 是否需要修订？仅在长期、稳定、被多次剧情印证的转变下才修改，不得每轮抖动。

【C 轨道：离场处理】触发条件：本轮该 NPC 已经离开当前场景或不再活跃。
  C.1 将 /npcs/[NPC_ID]/人物分类 设为 "离场"。
  C.2 若离场过程值得记录（"踏上前往北境的旅途"、"伤重退场休养"），用 add /npcs/[NPC_ID]/人物事迹/- 追加一条事迹。
  C.3 若 NPC 死亡或永久退出剧情，更新状态字段，并在事迹中明确写下"于XX处身亡"等终结性记录。

最终自检：列出本轮所有涉及到的 NPC（含玩家视野内出现的所有名字），逐一确认走的是 A / B / C 哪条轨道、对应的 patch 操作是否齐全。`,
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "user"
      },
      {
        "id": "wb_cot_step4_review",
        "name": "🧠 CoT-Step4 反思纠错",
        "content": `Step.4 输出前自检（默认你产生了大量错误，必须主动反思）：

  - 4.1 类型自检：每个 value 是否匹配字典定义？
    - HP/MP 必须是 "x/x" 字符串，不是数字
    - 金币/经验/年龄 必须是数字
    - location 必须是对象（含 region/subRegion/detail/coordinates）
    - 装备槽必须是物品对象或 null
    - 任务颜色必须是 #RRGGBB 格式

  - 4.2 路径冲突自检：是否同一字段在同一 patch 数组中被多次操作？合并为一次。

  - 4.3 凭空生成自检：是否有正文未提及但被你"脑补"出来的 NPC、物品、事件、坐标？立刻删除。

  - 4.4 NPC 字段完整性自检（按 Step.2b 双轨重新核对）：
        · A 轨（新增 NPC）：是否齐全填写 姓名 / 性别 / 年龄 / 种族 / 种族描述 / 职业 / 等级 / 冒险等级 / 人物分类 / **性格（3-5 标签）** / **背景（≥ 2 句）** / **人物事迹（≥ 2 条）** / 外貌 / 穿着 / 属性（含 HP "x/x"、MP "x/x" 与六维）/ **物品列表（1-3 件，八字段全）** / **装备列表（至少一件非 null）** / **技能列表（1-3 个）** / 当前行动 / 短期目标 / 长期目标 / 内心想法 / location（region/subRegion/detail/coordinates）？任一缺失立即补齐，禁止"半成品 NPC"。
        · B 轨（更新已存在 NPC）：是否对**重点 NPC**与**本轮戏份较多的在场 NPC**追加了至少 1 条 add /人物事迹/-？事迹是否与已有重复？是否符合"≤ 50 字、独立成句、含时间/场景锚点"规范？
        · C 轨（离场 NPC）：人物分类是否已设为"离场"？终结性记录是否补到事迹？

  - 4.5 时间单调性自检：/time 是否相比【当前变量状态】的旧值是单调递增？禁止倒流。

  - 4.6 增量优于覆盖自检：能用 add /- 或 replace 单字段完成的，不要 replace 整个父对象（避免清空隐藏字段）。

  - 4.7 空 patch 判定：如果本轮真的没有变量变化，最终输出空数组 [] 或直接不输出 <variables> 标签。

  - 4.8 自由反思：本轮你最容易犯的 1-3 个错误是什么？如何避免？`,
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "user"
      },
      {
        "id": "wb_blgxjc",
        "name": "变量更新决策",
        "content": `【变量更新决策流程】
步骤1：抽取事实
- 从剧情参考与玩家指令中提取 已发生动作、结果、代价、时间与地点变化。

步骤2：映射变量
- 将事实映射到变量字典中的明确路径。
- 未命中路径则不更新。

步骤3：计算变化量
- HP：轻伤通常 -5~-20；中伤 -20~-50；重伤 -50 以上（不得低于0）。
- MP：按技能强度与连续施法次数扣减。
- 金币：按交易/奖励/赔偿精确增减。
- 位置：先 region/subRegion/detail，再坐标。
- 等级与属性：只在明确成长事件时更新。
- 经验计算：必须执行 EXP = floor(A × B × C × T)，并把结果累计到 /player/经验。
- 升级阈值：由脚本内部计算，不输出 /player/升级所需经验 的更新。

步骤4：生成 JSON Patch
- 新增列表元素：add + /-
- 覆盖字段：replace
- 删除元素：remove

步骤5：输出前自检
- 路径存在且类型正确。
- HP/MP 格式正确（当前/最大）。
- 同一字段无冲突操作。
- 不输出与剧情无关的改动。

【关键补充规则】
1. 玩家击杀数：只有玩家主导完成击杀时才 +1 或按明确数量累加。
2. NPC 首次登场：优先创建完整对象，避免关键信息缺失。
3. 物品与装备：遵守互斥与数量守恒，不得复制同一件物品。
5. 等级约束：若仅为“经验增长/达到阈值”的叙事，仅更新 /player/经验。
6. NPC 人物事迹：优先增量维护 /npcs/[NPC_ID]/人物事迹；新增用 add，修正用 replace，合并用 replace + remove，删除用 remove，避免把同一阶段经历拆成大量重复碎片。
7. 世界大事：/state/世界大事 表示当前仍需保留追踪的完整世界大事列表，不是新增事件日志；新增用 add /-，修改优先 replace 整条对象，结束、无效或被吸收的事件用 remove 删除。若只是事件内容、状态、坐标、标签发生修订，也可以对对应字段做 replace，但必须确保最终列表不保留同一事件的旧版本和新版本两条记录。
`,
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "user"
      },
      {
        "id": "wb_cot_end",
        "name": "🧠 CoT-闭合思维链",
        "content": '思考结束，闭合思维链。\n' + '<' + '/thinking>' + '\n\n接下来直接输出 <variables>...</variables>，禁止重复进入思考状态，禁止输出与 patch 无关的解释、闲聊、注释。',
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "system"
      },
      {
        "id": "wb_cot_seal",
        "name": "🧠 CoT-卡COT(assistant)",
        "content": '<' + 'think>' + '\n思考结束\n' + '<' + '/think>' + '\n\n好的，思维链已完成自检，确认所有 patch 路径合法、数值类型正确、无凭空生成的内容。现在直接输出最终的 JSON Patch：\n\n<variables>',
        "enabled": true,
        "triggerMode": "blue",
        "depth": 5,
        "role": "assistant"
      }
    ]
  }
]

  function getDefaultVariableSystemConfig(options = {}) {
    const defaultPresets = JSON.parse(JSON.stringify(DEFAULT_PRESET_DATA))
    const dlcVariablePromptPreset = options?.dlcVariablePromptPreset || null

    const mergedPresets = [...defaultPresets]
    if (dlcVariablePromptPreset) {
      const normalizedDlcPreset = JSON.parse(JSON.stringify(dlcVariablePromptPreset))
      const exists = mergedPresets.some(preset => preset.id === normalizedDlcPreset.id)
      if (!exists) {
        mergedPresets.push(normalizedDlcPreset)
      }
    }

    return {
      enabled: true, // 默认启用
      presets: mergedPresets,
      activePresetId: dlcVariablePromptPreset?.id || DEFAULT_PRESET_DATA[0].id,
      apiPresetId: null,
      dlcVariableDesign: options?.dlcVariableDesign || null,
      dlcVariablePromptPreset: dlcVariablePromptPreset
        ? JSON.parse(JSON.stringify(dlcVariablePromptPreset))
        : null
    }
  }

  return {
    getSystemState,
    processVariablePatch,
    getPlayerData,
    getAllCharacters,
    updateAttributes,
    resolveCharacterId,
    getVariablesList,
    saveVariablesList,
    getDefaultVariables,
    getDefaultSkill,
    addCharacter,
    deleteCharacter,
    updateCharacterData,
    ensureSurroundingCharacters,
    createInitialState,
    // 经验系统
    getExpCap,
    addExp,
    setExp,
    getExpInfo,
    // 属性点系统
    getPlayerAvailableAttributePoints,
    allocateAttributePoint,
    // 快照系统
    createSnapshot,
    createAliasedSnapshot,
    createPromptSnapshot,
    restoreSnapshot,
    validateSnapshotRootShape,
    applySnapshotPathOperation,
    // 物品系统
    equipItem,
    unequipItem,
    removeItem,
    // 世界大事
    getWorldEvents,
    setWorldEvents,
    upsertWorldEvent,
    deleteWorldEvent,
    // 默认配置
    DEFAULT_PRESET_DATA,
    DEFAULT_VARIABLE_PROMPT_PRESET_VERSION,
    getDefaultVariableSystemConfig,
  }
}

