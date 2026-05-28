/**
 * 公共聊天 — 角色身份快照构建器
 *
 * 从当前存档的变量系统中提取 姓名、等级、冒险等级 等字段，
 * 生成一份轻量 profile 对象随消息一起发送到后端。
 *
 * 支持自定义字段：调用者可传入 customFields 对象，其中的键值对
 * 会作为额外展示信息附带在 profile_snapshot_json 中。
 */

import { useAppStore } from '@/stores/appStore'

/**
 * 构建当前存档的聊天身份快照
 * @param {Object} [options]
 * @param {Object} [options.customFields] - 自定义字段键值对，如 { '门派': '青云门' }
 * @param {Object} [options.variableState] - 直接传入变量系统 state（测试用），不传则自动获取
 * @returns {{ accountUsername: string, saveId: string, saveName: string, playerName: string, levelText: string, adventureRankText: string, customFields: Object }}
 */
export function buildChatProfile(options = {}) {
  const store = useAppStore()

  // 账号信息
  const user = store.user || {}
  const accountUsername = user.username || '冒险者'

  // 存档信息
  const saveId = store.currentSaveId || ''
  const currentSave = (store.saves || []).find(s => s.id === saveId)
  const saveName = currentSave?.name || ''

  // 变量系统中的角色数据
  const varState = options.variableState || _getVariableState(store)
  const player = varState?.player || {}

  const playerName = String(player.姓名 ?? player.name ?? accountUsername).trim()
  const levelText = _formatField(player.等级 ?? player.level)
  const adventureRankText = _formatField(player.冒险等级 ?? player.adventureRank)

  // 自定义字段（传入什么就带什么，后端会序列化并截断到 2000 字符）
  const customFields = {}
  if (options.customFields && typeof options.customFields === 'object') {
    for (const [k, v] of Object.entries(options.customFields)) {
      if (k && v !== undefined && v !== null && v !== '') {
        customFields[String(k).slice(0, 50)] = String(v).slice(0, 200)
      }
    }
  }

  return {
    accountUsername,
    saveId,
    saveName,
    playerName,
    levelText,
    adventureRankText,
    customFields
  }
}

/**
 * 尝试从 appStore 的 gameGlobalVars 中读取变量系统的 player 分组
 */
function _getVariableState(store) {
  try {
    const vars = store.gameGlobalVars || []
    // player 分组通常存储在 characterData.value 或直接存在 player 名字的变量中
    const charDataVar = vars.find(v => v.name === 'characterData')
    if (charDataVar?.value && typeof charDataVar.value === 'object') {
      return { player: charDataVar.value }
    }
    // 回退：尝试直接找 player 变量
    const playerVar = vars.find(v => v.name === 'player')
    if (playerVar?.value && typeof playerVar.value === 'object') {
      return { player: playerVar.value }
    }
  } catch (e) {
    console.warn('[SocialChatProfile] 变量系统读取失败:', e)
  }
  return { player: {} }
}

function _formatField(value) {
  if (value === undefined || value === null) return ''
  return String(value).trim()
}