
/**
 * 世界书扫描引擎 — 对齐 SillyTavern (public/scripts/world-info.js) 的核心行为。
 *
 * 设计目标：彻底取代旧的 prompt-utils.js 内嵌扫描器，修复以下问题：
 *  1. "关键词模式跟常驻一样全部发送" — 旧版 normalize 会把 content 非空且
 *     无关键词的条目自动转 constant，导致关键词模式实际等价常驻。新版严格
 *     按用户填的字段判断（key 非空 & constant=false 时只在文本命中关键词
 *     才激活）。
 *  2. "关键词模式根本不发送" — 旧版扫描 chatHistory 时只看消息内容，且
 *     若 chat 为空就匹配不到。新版优先把 globalScanData（如最新用户输入）
 *     拼进扫描文本，确保新建对话第一条就能命中。
 *  3. selectiveLogic 4 种语义、概率、分组互斥、递归扫描、scanDepth、
 *     matchWholeWords、caseSensitive、正则关键词全部对齐酒馆。
 *
 * 暴露 API：
 *   world_info_logic / world_info_position 常量
 *   matchWorldInfoKey(text, key, entry)
 *   scanWorldInfo(chatHistory, worldInfoPack, globalScanData, runtimeOptions)
 */

import { shouldSuppressCharacterWorldBookEntry } from './npc-worldbook'

export const world_info_logic = {
  AND_ANY: 0,
  NOT_ALL: 1,
  NOT_ANY: 2,
  AND_ALL: 3
}

export const world_info_position = {
  before: 0, // Before Char Def
  after: 1, // After Char Def
  ANTop: 2, // Author's Note Top
  ANBottom: 3, // Author's Note Bottom
  atDepth: 4, // At Depth
  EMTop: 5,
  EMBottom: 6
}

const WI_DEFAULT_SCAN_DEPTH = 4
const WI_MAX_RECURSION_STEPS = 10

function toFiniteNumber(value, fallback = 0) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function getSendPositionRank(entry) {
  const position = toFiniteNumber(entry?.position ?? entry?.insertion_position, world_info_position.before)
  if (position === world_info_position.before) return 0
  if (position === world_info_position.atDepth) return 2
  return 1
}

/**
 * Sort world info entries in the same order they are assembled for sending.
 * Before Char entries are sent first, non-depth After entries next, then At Depth
 * entries inside chat history. Entries in the same bucket follow ascending order.
 */
export function compareWorldInfoEntriesBySendOrder(a, b) {
  const rankA = getSendPositionRank(a)
  const rankB = getSendPositionRank(b)
  const rankDiff = rankA - rankB
  if (rankDiff !== 0) return rankDiff

  if (rankA === 2) {
    const depthDiff = toFiniteNumber(a?.depth, 4) - toFiniteNumber(b?.depth, 4)
    if (depthDiff !== 0) return depthDiff
  }

  const orderDiff = toFiniteNumber(a?.order, 100) - toFiniteNumber(b?.order, 100)
  if (orderDiff !== 0) return orderDiff

  const nameA = String(a?.comment || a?.name || a?.uid || a?.id || '')
  const nameB = String(b?.comment || b?.name || b?.uid || b?.id || '')
  return nameA.localeCompare(nameB, 'zh-Hans')
}

function escapeRegex(s) {
  return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 把 entry 上的关键词字段（兼容多别名）规整成数组。 */
export function readEntryKeyList(entry, primaryKey = 'key') {
  if (!entry) return []
  const aliasMap = {
    key: ['key', 'keys', 'keywords', 'keysStr'],
    keysecondary: ['keysecondary', 'secondary_keys', 'secondaryKeys', 'secondaryKeysStr'],
    exclude_key: ['exclude_key', 'excludeKeys', 'exclude_keys', 'excludeKeysStr']
  }
  const aliases = aliasMap[primaryKey] || [primaryKey]
  for (const name of aliases) {
    const value = entry[name]
    if (Array.isArray(value)) {
      const arr = value.map((v) => String(v ?? '').trim()).filter(Boolean)
      if (arr.length > 0) return arr
    } else if (typeof value === 'string' && value.trim()) {
      const arr = value
        .split(/\r?\n|[,，|｜]/)
        .map((v) => v.trim())
        .filter(Boolean)
      if (arr.length > 0) return arr
    }
  }
  return []
}

/**
 * 单条关键词匹配。
 *  - 正则：/pattern/flags
 *  - 全词匹配（matchWholeWords）：ASCII 词字符两侧才算"词内"，对中文兼容
 *  - 大小写敏感（caseSensitive）：默认 false
 */
export function matchWorldInfoKey(text, key, entry) {
  if (!key) return false
  const rawKey = String(key)

  // 正则关键词
  const regexMatch = rawKey.match(/^\/(.+)\/([a-z]*)$/i)
  if (regexMatch) {
    try {
      const regex = new RegExp(regexMatch[1], regexMatch[2])
      return regex.test(text || '')
    } catch (e) {
      console.warn('[WorldInfo] 无法解析正则关键词:', rawKey)
      return false
    }
  }

  let haystack = text || ''
  let needle = rawKey.trim()
  if (!needle) return false

  if (!entry?.caseSensitive) {
    haystack = haystack.toLowerCase()
    needle = needle.toLowerCase()
  }

  if (entry?.matchWholeWords) {
    try {
      const escaped = escapeRegex(needle)
      const regex = new RegExp(
        `(?:^|[^A-Za-z0-9_])${escaped}(?:$|[^A-Za-z0-9_])`,
        entry?.caseSensitive ? '' : 'i'
      )
      return regex.test(text || '')
    } catch (e) {
      return haystack.includes(needle)
    }
  }

  return haystack.includes(needle)
}

/**
 * 单轮扫描器内部状态。
 * chatHistory[0] 是最早的消息；this.history[0] 是最新的（倒序方便 slice 取最近 N 条）。
 */
class WIScanner {
  constructor(chatHistory) {
    this.history = Array.isArray(chatHistory) ? [...chatHistory].reverse() : []
    this.activatedUids = new Set()
    this.recurseBuffer = []
  }

  /** 取最近 depth 条聊天的合并文本 + 递归缓冲 + globalScanData。 */
  buildScanText(depth, globalScanData = '') {
    const safeDepth = Math.max(0, Number(depth) || 0)
    const slice = safeDepth > 0 ? this.history.slice(0, safeDepth) : this.history
    const parts = slice.map((m) => (m && typeof m.content === 'string' ? m.content : ''))
    if (this.recurseBuffer.length > 0) parts.push(...this.recurseBuffer)
    if (globalScanData) parts.push(String(globalScanData))
    return parts.join('\n')
  }

  /** 取条目专属扫描文本：优先用 entry.scanDepth，否则用全局深度。 */
  buildScanTextForEntry(entry, defaultDepth, globalScanData) {
    const entryDepth = entry?.scanDepth
    const depth = entryDepth !== null && entryDepth !== undefined && entryDepth !== ''
      ? Math.max(0, Number(entryDepth) || 0)
      : defaultDepth
    return this.buildScanText(depth, globalScanData)
  }

  /** 检查单个条目是否应当激活。 */
  checkEntry(entry, scanText) {
    // 1. 排除关键词：命中即否决
    const excludeKeys = readEntryKeyList(entry, 'exclude_key')
    for (const k of excludeKeys) {
      if (matchWorldInfoKey(scanText, k, entry)) return false
    }

    // 2. 主关键词
    const primaryKeys = readEntryKeyList(entry, 'key')
    let primaryMatched = false

    if (primaryKeys.length === 0) {
      // 没有主关键词：直接视为常驻模式
      primaryMatched = true
    } else {
      // 关键有主关键词时，一律走"关键词模式"匹配，
      // 即使 constant=true 也强制要求扫描文本里命中关键词。
      //
      // 这是一道安全网：旧版本曾经存在 bug，会把"无关键词 + 内容非空"的
      // 关键词模式条目悄悄写成 constant=true。即使后来用户在 UI 里补填了
      // 关键词，数据库里 constant 字段仍然是 true。如果这里像酒馆那样
      // "constant=true 直接绕过关键词检查"，就会让这些条目无差别全发，
      // 跟"常驻模式"一模一样。
      //
      // 真正的常驻模式按设计就不会同时填关键词，所以这里的处理不影响
      // 用户主动设置的纯常驻条目（它们 primaryKeys.length === 0，会进上面
      // 那个分支）。
      for (const k of primaryKeys) {
        if (matchWorldInfoKey(scanText, k, entry)) {
          primaryMatched = true
          break
        }
      }
      if (!primaryMatched) return false
    }

    // 3. 次级关键词 + selectiveLogic
    if (entry.selective === true) {
      const secondary = readEntryKeyList(entry, 'keysecondary')
      if (secondary.length > 0) {
        const logic = Number.isFinite(entry.selectiveLogic) ? entry.selectiveLogic : world_info_logic.AND_ANY
        let matchCount = 0
        for (const k of secondary) {
          if (matchWorldInfoKey(scanText, k, entry)) matchCount += 1
        }
        const hasAny = matchCount > 0
        const hasAll = matchCount === secondary.length
        switch (logic) {
          case world_info_logic.AND_ANY:
            if (!hasAny) return false
            break
          case world_info_logic.AND_ALL:
            if (!hasAll) return false
            break
          case world_info_logic.NOT_ALL:
            if (hasAll) return false
            break
          case world_info_logic.NOT_ANY:
            if (hasAny) return false
            break
          default:
            if (!hasAny) return false
        }
      }
    }

    // 4. 概率
    const useProb = entry.useProbability !== false
    const prob = Number.isFinite(entry.probability) ? entry.probability : 100
    if (useProb && prob < 100) {
      if (Math.random() * 100 > prob) return false
    }

    return true
  }
}

function getEntryUid(entry, fallbackIndex) {
  return String(entry?.uid || entry?.id || `__idx_${fallbackIndex}`)
}

/**
 * 在一组激活条目中按分组互斥规则做剔除：同一 group 内只保留 1 条。
 *  - 如果有任意条目设置了 useGroupScoring=true，则按 groupWeight*Math.random() 加权抽签
 *  - 否则取 order 最大的那条
 */
function resolveGroupExclusions(entries) {
  if (!Array.isArray(entries) || entries.length === 0) return []
  const grouped = new Map()
  const ungrouped = []
  for (const entry of entries) {
    const groupName = String(entry?.group || '').trim()
    if (!groupName) {
      ungrouped.push(entry)
      continue
    }
    if (!grouped.has(groupName)) grouped.set(groupName, [])
    grouped.get(groupName).push(entry)
  }

  const winners = []
  for (const [, members] of grouped) {
    if (members.length === 1) {
      winners.push(members[0])
      continue
    }
    const useScoring = members.some((m) => m?.useGroupScoring === true)
    if (useScoring) {
      let bestScore = -Infinity
      let chosen = members[0]
      for (const m of members) {
        const w = Number.isFinite(m?.groupWeight) ? Math.max(0, m.groupWeight) : 100
        const score = w * Math.random()
        if (score > bestScore) {
          bestScore = score
          chosen = m
        }
      }
      winners.push(chosen)
    } else {
      const sorted = [...members].sort((a, b) => (Number(b?.order) || 0) - (Number(a?.order) || 0))
      winners.push(sorted[0])
    }
  }

  return [...ungrouped, ...winners]
}

/**
 * 主扫描入口。
 *
 * @param {Array<{role:string, content:string}>} chatHistory 完整聊天历史（按时间正序）
 * @param {{entries:Array, settings?:object}} worldInfoPack 世界书包
 * @param {string} globalScanData 额外扫描文本（一般是当前用户输入）
 * @param {object} runtimeOptions 运行期选项：
 *      - surroundingNpcNames: 用于 NPC 人物书去重
 *      - scanDepth: 全局默认扫描深度（每条 entry.scanDepth 优先）
 *      - maxRecursion: 最大递归轮数（默认 10）
 * @returns {Array} 已激活的条目列表（按 order 倒序排列）
 */
export function scanWorldInfo(chatHistory, worldInfoPack, globalScanData = '', runtimeOptions = {}) {
  const entries = Array.isArray(worldInfoPack?.entries) ? worldInfoPack.entries : []
  if (entries.length === 0) return []

  const safeRuntime = runtimeOptions && typeof runtimeOptions === 'object' && !Array.isArray(runtimeOptions)
    ? runtimeOptions
    : {}
  const surroundingNpcNames = Array.isArray(safeRuntime.surroundingNpcNames)
    ? safeRuntime.surroundingNpcNames
    : []
  const defaultScanDepth = Number.isFinite(Number(safeRuntime.scanDepth))
    ? Math.max(0, Number(safeRuntime.scanDepth))
    : WI_DEFAULT_SCAN_DEPTH
  const maxRecursion = Number.isFinite(Number(safeRuntime.maxRecursion))
    ? Math.max(1, Number(safeRuntime.maxRecursion))
    : WI_MAX_RECURSION_STEPS

  const scanner = new WIScanner(chatHistory)
  const allActivated = []
  let pass = 0
  let hasNew = true

  while (hasNew && pass < maxRecursion) {
    pass += 1
    hasNew = false
    const passActivated = []

    for (let i = 0; i < entries.length; i += 1) {
      const entry = entries[i]
      if (!entry) continue
      // 启用状态
      if (entry.disable === true || entry.enabled === false) continue
      // 已激活
      const uid = getEntryUid(entry, i)
      if (scanner.activatedUids.has(uid)) continue
      // 第二轮起跳过 excludeRecursion 条目
      if (pass > 1 && entry.excludeRecursion === true) continue
      // 人物书自动抑制（不在场角色不注入其专属条目）
      if (shouldSuppressCharacterWorldBookEntry(entry, surroundingNpcNames)) continue

      const scanText = scanner.buildScanTextForEntry(entry, defaultScanDepth, globalScanData)
      if (!scanner.checkEntry(entry, scanText)) continue

      passActivated.push(entry)
    }

    if (passActivated.length === 0) break

    // 分组互斥
    const winners = resolveGroupExclusions(passActivated)
    let shouldPreventRecursion = false

    for (const entry of winners) {
      const uid = getEntryUid(entry, entries.indexOf(entry))
      if (scanner.activatedUids.has(uid)) continue
      scanner.activatedUids.add(uid)
      allActivated.push(entry)

      // 递归注入：把内容加入下一轮扫描文本
      if (entry.excludeRecursion !== true) {
        if (typeof entry.content === 'string' && entry.content.trim()) {
          scanner.recurseBuffer.push(entry.content)
        }
      }

      // 处理递归控制逻辑
      if (entry.preventRecursion === true) {
        shouldPreventRecursion = true
      } else if (entry.excludeRecursion !== true) {
        hasNew = true
      }
    }

    // 如果当前轮有条目阻止递归，立即终止下一轮的触发
    if (shouldPreventRecursion) {
      hasNew = false
    }
  }

  // Keep the scan result in the same order the prompt builder sends entries.
  allActivated.sort(compareWorldInfoEntriesBySendOrder)
  return allActivated
}
