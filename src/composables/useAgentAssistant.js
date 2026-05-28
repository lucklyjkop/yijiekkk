import { computed, ref } from 'vue'
import { useAppStore } from '../stores/appStore'
import { useApi } from './useApi'
import { normalizeChatMessageSequence } from '../utils/prompt-utils'
import {
  AGENT_ACTION_CATEGORY_DEFINITIONS,
  AGENT_ACTION_DEFINITIONS,
  DEFAULT_AGENT_QA_GREETING,
  buildAgentInstruction,
  createAgentAction,
  createAgentExecutionLog,
  createAgentMessage,
  createAgentOption,
  createAgentResearchNote,
  createAgentTodoItem,
  createAgentWorkLogEntry,
  createDefaultAgentAssistantConfig,
  createDefaultAgentQaSession,
  createDefaultAgentTaskSession,
  getActiveAgentQaSession,
  getActiveAgentTaskSession,
  getAgentActionCatalog,
  getAgentActionDefinition,
  normalizeAgentActionType,
  normalizeAgentAssistantConfig,
  normalizeAgentRuntimeState,
  resolveAgentApiConfig
} from '../utils/agent-assistant'
import { findAgentNavigationTargetsByText, getAgentNavigationCatalogText, getAgentNavigationTarget } from '../utils/agent-navigation-targets'
import { AGENT_EXECUTE_ACTION_EVENT } from '../utils/agent-bridge'

const MAX_AGENT_CHAT_HISTORY = 14
const ACTION_EXECUTION_TIMEOUT = 3200
const DEFAULT_OPTION_TIMEOUT_MS = 60000
const AUTO_CONTINUE_ACTION_LIMIT = 2
const SHORT_DIRECT_INTENT_MAX_LENGTH = 10
const DIRECT_OPEN_INTENT_REGEX = /(打开|进入|前往|去到|去|点开|切到|切换到|查看|看看|帮我打开|帮我切到)/
const MULTI_STEP_HINT_REGEX = /(并|然后|再|顺便|接着|继续)/
const POSITIVE_CONFIRM_INPUTS = ['确认', '确定', '执行', '继续', '是', '好的', '好', '同意', 'ok', 'yes']
const NEGATIVE_CONFIRM_INPUTS = ['取消', '否', '不要', '不执行', '停止', '算了', 'no']
const AGENT_BROWSER_ERROR_READER_KEY = '__yishijieAgentGetRecentBrowserErrors'
const AGENT_BROWSER_ERROR_EVENT = 'yishijie:browser-error-updated'
const browserErrorEntries = ref([])
let browserErrorListenerBound = false

function normalizeTextContent(value) {
  return String(value ?? '').replace(/\r\n/g, '\n').trim()
}

function normalizeStreamingText(value) {
  return String(value ?? '').replace(/\r\n/g, '\n')
}

function decodeEscapedJsonPreviewChar(source = '', index = 0) {
  const char = source[index]
  switch (char) {
    case 'n':
      return { value: '\n', offset: 0 }
    case 'r':
      return { value: '\r', offset: 0 }
    case 't':
      return { value: '\t', offset: 0 }
    case 'b':
      return { value: '\b', offset: 0 }
    case 'f':
      return { value: '\f', offset: 0 }
    case '"':
      return { value: '"', offset: 0 }
    case '\\':
      return { value: '\\', offset: 0 }
    case '/':
      return { value: '/', offset: 0 }
    case 'u': {
      const unicodeHex = source.slice(index + 1, index + 5)
      if (/^[0-9a-fA-F]{4}$/.test(unicodeHex)) {
        return {
          value: String.fromCharCode(Number.parseInt(unicodeHex, 16)),
          offset: 4
        }
      }
      return { value: '', offset: 0 }
    }
    default:
      return { value: char || '', offset: 0 }
  }
}

function extractJsonFieldPreview(rawText, fieldNames = []) {
  const text = normalizeStreamingText(rawText)
  if (!text) return ''

  const names = Array.isArray(fieldNames) ? fieldNames : [fieldNames]
  for (const fieldName of names) {
    const normalizedFieldName = String(fieldName || '').trim()
    if (!normalizedFieldName) continue

    const escapedFieldName = normalizedFieldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const matcher = new RegExp(`"${escapedFieldName}"\\s*:\\s*"`)
    const match = matcher.exec(text)
    if (!match) continue

    let index = match.index + match[0].length
    let preview = ''
    let escaped = false

    while (index < text.length) {
      const char = text[index]

      if (escaped) {
        const decoded = decodeEscapedJsonPreviewChar(text, index)
        preview += decoded.value
        index += decoded.offset + 1
        escaped = false
        continue
      }

      if (char === '\\') {
        escaped = true
        index += 1
        continue
      }

      if (char === '"') {
        return preview
      }

      preview += char
      index += 1
    }

    return preview
  }

  return ''
}

function normalizeDecisionInput(value) {
  return normalizeTextContent(value)
    .replace(/[。！!？?，,、]/g, '')
    .toLowerCase()
}

function getBrowserErrorReader() {
  if (typeof window === 'undefined') return null
  return typeof window[AGENT_BROWSER_ERROR_READER_KEY] === 'function'
    ? window[AGENT_BROWSER_ERROR_READER_KEY]
    : null
}

function readRecentBrowserErrors(limit = null) {
  const reader = getBrowserErrorReader()
  if (!reader) return []

  try {
    const entries = reader(limit)
    return Array.isArray(entries)
      ? entries.filter((item) => item && typeof item === 'object')
      : []
  } catch (error) {
    console.warn('[AgentAssistant] 读取最近浏览器报错失败。', error)
    return []
  }
}

function syncRecentBrowserErrors(event = null) {
  if (Array.isArray(event?.detail?.entries)) {
    browserErrorEntries.value = event.detail.entries.filter((item) => item && typeof item === 'object')
    return
  }
  browserErrorEntries.value = readRecentBrowserErrors()
}

function ensureBrowserErrorBridge() {
  if (typeof window === 'undefined') return
  syncRecentBrowserErrors()
  if (browserErrorListenerBound) return

  window.addEventListener(AGENT_BROWSER_ERROR_EVENT, syncRecentBrowserErrors)
  browserErrorListenerBound = true
}

function summarizeBrowserErrorFile(value, maxLength = 56) {
  const text = normalizeTextContent(value)
  if (!text) return ''
  return text.length > maxLength ? `…${text.slice(-maxLength)}` : text
}

function summarizeBrowserErrorStack(value, maxLines = 2, maxLength = 220) {
  const text = normalizeTextContent(value)
  if (!text) return ''
  const summary = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, maxLines)
    .join(' | ')
  return summary.length > maxLength ? `${summary.slice(0, maxLength)}…` : summary
}

function formatBrowserErrorContextLine(entry = {}, index = 0) {
  const type = normalizeTextContent(entry?.type || 'runtime_error') || 'runtime_error'
  const message = normalizeTextContent(entry?.message || '未知错误') || '未知错误'
  const locationFile = summarizeBrowserErrorFile(entry?.filename || entry?.source || '')
  const locationLine = Number.isFinite(Number(entry?.lineno)) && Number(entry.lineno) > 0 ? `L${Number(entry.lineno)}` : ''
  const locationCol = Number.isFinite(Number(entry?.colno)) && Number(entry.colno) > 0 ? `C${Number(entry.colno)}` : ''
  const location = [locationFile, locationLine, locationCol].filter(Boolean).join(' ')
  const extras = [normalizeTextContent(entry?.componentName || ''), normalizeTextContent(entry?.info || ''), location].filter(Boolean)
  const stack = summarizeBrowserErrorStack(entry?.stack)

  return `${index + 1}. [${type}] ${message}${extras.length ? `（${extras.join(' | ')}）` : ''}${stack ? `\n   stack: ${stack}` : ''}`
}

function getAgentScreenSnapshot() {
  if (typeof window === 'undefined' || typeof window.__yishijieAgentGetCurrentScreenContent !== 'function') {
    return null
  }

  try {
    return window.__yishijieAgentGetCurrentScreenContent()
  } catch (error) {
    console.warn('[AgentAssistant] 读取当前屏幕快照失败。', error)
    return null
  }
}

function buildAgentScreenSearchText(snapshot = null) {
  if (!snapshot || typeof snapshot !== 'object') return ''
  const groupTexts = Array.isArray(snapshot.groups)
    ? snapshot.groups.flatMap((group) => {
        const header = group?.label ? [group.label] : []
        const items = Array.isArray(group?.items)
          ? group.items.flatMap((item) => [item?.name, item?.label, item?.description].filter(Boolean))
          : []
        return [...header, ...items]
      })
    : []

  return normalizeTextContent([
    snapshot.title,
    snapshot.summaryText,
    snapshot.visibleText,
    ...groupTexts
  ].filter(Boolean).join('\n')).toLowerCase()
}

function isNavigationActionResolvedByUi(action, snapshot = getAgentScreenSnapshot()) {
  if (!action || action.mode !== 'navigate' || !snapshot) return false

  const screenText = buildAgentScreenSearchText(snapshot)
  if (!screenText) return false

  const actionType = normalizeAgentActionType(action?.type)
  const screenTitle = String(snapshot.title || '')

  switch (actionType) {
    case 'open_navigation_target': {
      const targetId = normalizeTextContent(action?.payload?.targetId || action?.payload?.target)
      const target = getAgentNavigationTarget(targetId)
      const activePanelId = normalizeTextContent(snapshot?.controllerState?.activePanelId || '')
      if (targetId && activePanelId) {
        return activePanelId === targetId
      }
      if (target?.label) {
        return screenTitle === target.label || screenText.includes(target.label.toLowerCase())
      }
      return false
    }
    case 'open_settings':
      return screenTitle === '系统设置弹窗'
    case 'open_api_settings':
      return screenTitle === '主 API 设置' || screenText.includes('当前设置子面板：主 api 设置')
    case 'open_sound_settings':
      return screenTitle === '音效设置'
    case 'open_theme_settings':
      return screenTitle === '主题设置'
    case 'open_image_gen_settings':
      return screenTitle === '文生图设置' || screenText.includes('image generation')
    case 'open_prompt_viewer':
      return screenTitle === '提示词查看器' || screenText.includes('正文api提示词') || screenText.includes('api prompt')
    case 'open_world_map':
      return screenTitle === '世界地图'
    case 'open_variable_settings':
      return screenTitle === '变量系统'
    case 'open_memory_settings':
      return screenTitle === '记忆系统'
    case 'open_task_order':
      return screenTitle === '主 API 设置' && (screenText.includes('任务编排') || screenText.includes('执行顺序'))
    case 'open_task_run_settings':
      return screenTitle === '主 API 设置' && (screenText.includes('任务调度') || screenText.includes('任务运行'))
    case 'open_worldbook_settings':
      return screenTitle === '世界书设置' || screenText.includes('世界书视图')
    case 'open_preset_settings':
      return screenTitle === '预设设置' || screenText.includes('导入酒馆预设')
    case 'open_story_editor':
      return screenText.includes('正文编辑') || screenText.includes('修改消息')
    case 'open_era_manager':
      return screenTitle === '时代表管理' || screenText.includes('时代表')
    case 'open_map_manager':
      return screenTitle === '地图包管理' || screenText.includes('地图包列表') || screenText.includes('新建地图包')
    case 'open_race_manager':
      return screenTitle === '种族包管理' || screenText.includes('种族')
    case 'open_new_game_creation':
      return [
        'difficulty-select',
        'character-registration',
        'era-selection',
        'race-selection',
        'talent-selection',
        'birthplace-selection',
        'experience-mode-selection',
        'birth-initialization',
        'generated-experience-editor'
      ].includes(snapshot.view)
    default:
      return false
  }
}

function normalizeConversationHistory(messages) {
  const normalizedResult = normalizeChatMessageSequence(Array.isArray(messages) ? messages : [], {
    allowSystem: false,
    source: 'agentConversationHistory',
    enforceAlternating: true
  })

  if (normalizedResult.changed) {
    console.warn('[AgentAssistant] 检测到连续会话消息，已在入模前自动归一化。', normalizedResult.stats)
  }

  return normalizedResult.messages.slice(-MAX_AGENT_CHAT_HISTORY)
}

function cloneDeep(value) {
  return JSON.parse(JSON.stringify(value))
}

function extractJsonBlock(text) {
  const source = String(text ?? '').trim()
  if (!source) return ''

  const direct = source
    .replace(/^```(?:json|text)?\s*/i, '')
    .replace(/```$/i, '')
    .trim()

  if (!direct) return ''

  if (direct.startsWith('{') || direct.startsWith('[')) {
    return direct
  }

  const startIndex = direct.search(/[\{\[]/)
  if (startIndex === -1) return ''

  const openingChar = direct[startIndex]
  const closingChar = openingChar === '{' ? '}' : ']'
  let depth = 0
  let inString = false
  let escaped = false

  for (let index = startIndex; index < direct.length; index += 1) {
    const char = direct[index]

    if (escaped) {
      escaped = false
      continue
    }

    if (char === '\\') {
      escaped = true
      continue
    }

    if (char === '"') {
      inString = !inString
      continue
    }

    if (inString) continue

    if (char === openingChar) {
      depth += 1
    } else if (char === closingChar) {
      depth -= 1
      if (depth === 0) {
        return direct.slice(startIndex, index + 1)
      }
    }
  }

  return ''
}

function safeParseAgentJson(rawText, fallback = {}) {
  try {
    const extracted = extractJsonBlock(rawText)
    if (!extracted) return fallback
    const parsed = JSON.parse(extracted)
    return parsed && typeof parsed === 'object' ? parsed : fallback
  } catch (error) {
    console.warn('[AgentAssistant] JSON 解析失败，回退到兜底结构。', error)
    return fallback
  }
}

function buildActionCatalogText() {
  const actionHints = {
    open_navigation_target: '用于开始页、登录、账户、好友中心、工坊、装扮商店、DLC 藏书阁、DLC 编辑工坊、存档页等单机前端页面导航；payload 应优先带 targetId。',
    read_variable_snapshot_layers: '读取变量快照层摘要；返回 layerId、layerIndex、displayName、isInitial、isLatest、snapshotTime、preview 与操作提示，可作为后续修改定位依据。',
    read_variable_snapshot_layer: '读取某一层变量快照完整 JSON；payload 可带 layerId、layerIndex、displayName，必要时也可带 displayNamePattern / previewPattern / contentPattern 做正则定位。',
    update_variable_snapshot_layer: '整层覆盖某一层变量快照；payload 可带 layerId、layerIndex、displayName，必要时也可带 displayNamePattern / previewPattern / contentPattern，并提供完整 snapshotJson。历史层只能保存，最新层可配合 apply_latest_variable_snapshot_layer 立即加载。',
    patch_variable_snapshot_layer: '按 JSON Pointer 路径局部修改某一层变量快照；payload 可带 layerId、layerIndex、displayName，必要时也可带 displayNamePattern / previewPattern / contentPattern，并提供 path、operation、value。path 必须形如 /player/属性/HP。',
    apply_latest_variable_snapshot_layer: '修改最新层变量快照并立即加载到当前运行态；最稳妥的写法是 layerId:"latest"。也支持先用 displayNamePattern / previewPattern / contentPattern 定位，但若命中多层或最终不是最新层会返回候选或失败。',
    open_prompt_viewer: '查看当前这局游戏最近一次运行的提示词记录，不是系统设置里的预设模板。',
    open_world_map: '查看当前存档的世界地图与地点，不是地图包管理。',
    open_preset_settings: '用于管理预设包、提示词模板与生成参数，不是游戏内左上角提示词查看器。',
    open_map_manager: '用于导入、编辑、切换地图包资源，不是当前存档的世界地图。',
    read_dlc_packs: '读取后会返回 DLC 书架列表、当前应用的 DLC、各 DLC 的 id/name/title/版本/是否可编辑，可直接用于后续应用、删除、导出或打开编辑器。',
    read_dlc_editor_state: '读取后会返回当前 DLC 编辑器所处的分段、当前 DLC 名称、资源概览，以及当前分段条目列表。',
    create_dlc_pack: '新建 DLC；payload 可带 name/title，若带 openEditor=true 则创建后直接打开编辑器。',
    delete_dlc_pack: '删除 DLC；payload 至少应带 dlcId 或 dlcName，内置原典 DLC 不可删除。',
    import_dlc_pack: '导入 DLC；payload 可带 pack 对象、rawData 对象，或 jsonText/rawJson 字符串。',
    export_dlc_pack: '导出 DLC；payload 至少应带 dlcId 或 dlcName；默认会触发下载，也会返回导出的结构化 JSON。',
    apply_dlc_pack: '应用某个 DLC；payload 至少应带 dlcId 或 dlcName。',
    deactivate_dlc_pack: '取消当前已应用的 DLC，恢复原版流程。',
    open_dlc_editor_section: '切换 DLC 编辑器分段；payload 需含 section，例如 difficulty / era / race / talent / map / variable / prompt / overview。',
    update_dlc_editor_meta: '修改 DLC 顶部元数据；payload 可含 name、title、subtitle、author、version、description 以及 coverAccent、coverEmblem、coverEmbossText、coverImage。',
    create_dlc_editor_item: '在指定分段新增条目；payload 需含 section。支持 difficulty / era / race / talent / variable / prompt。',
    update_dlc_editor_item: '修改指定分段的条目或字段；payload 需含 section，并通过 itemIndex / itemId / itemName / canonicalPath 等定位目标。也支持 section=map 或 section=prompt 且 scope=preset 的字段更新。',
    delete_dlc_editor_item: '删除指定分段条目；payload 需含 section，并通过 itemIndex / itemId / itemName / canonicalPath 等定位目标。支持 difficulty / era / race / talent / variable / prompt。',
    import_dlc_editor_section: '把当前全局资源包导入到 DLC 编辑器当前分段；payload 需含 section，支持 era / race / talent / map。',
    reset_dlc_editor_section: '重置指定分段；payload 需含 section，当前支持 variable / prompt / map。',
    toggle_dlc_editor_collapse: '切换 DLC 编辑器折叠状态；可用于条目折叠、变量分组折叠或变量提示词编辑器折叠。',
    save_dlc_editor: '保存当前 DLC 编辑器内容。',
    apply_dlc_editor: '保存并应用当前 DLC 编辑器内容。',
    back_dlc_editor: '从 DLC 编辑器返回 DLC 藏书阁；若有未保存修改，需传 force=true 才会直接返回。',
    read_worldbook_entries: '读取后会返回世界书包、条目索引 entryIndex、条目名 entryName，可直接用于后续修改。',
    update_worldbook_entry: '单条修改时使用；payload 至少要带 entryIndex 或 entryName。',
    update_worldbook_entries: '批量修改时使用；payload.entries 数组中每项至少要带 entryIndex 或 entryName。',
    read_preset_entries: '读取后会返回预设包、条目索引 entryIndex、条目名 entryName，可直接用于后续修改或删除。',
    update_preset_entry: '单条修改预设提示词时使用；payload 至少要带 entryIndex 或 entryName。',
    delete_preset_entry: '删除预设提示词时使用；payload 至少要带 entryIndex 或 entryName。',
    read_preset_regex_entries: '读取后会返回预设包中的正则脚本列表，含 regexIndex、scriptName，可直接用于后续修改或删除。',
    create_preset_regex_entry: '新建正则脚本；payload 需含 scriptName、findRegex、replaceString，可选 placement、disabled、promptOnly、markdownOnly、minDepth、maxDepth。',
    update_preset_regex_entry: '修改正则脚本；payload 至少要带 regexIndex 或 scriptName 来定位目标，可修改 newScriptName、findRegex、replaceString、placement、disabled、promptOnly、markdownOnly、runOnEdit、minDepth、maxDepth。',
    delete_preset_regex_entry: '删除正则脚本；payload 至少要带 regexIndex 或 scriptName。',
    read_text_colorization_presets: '读取后会返回所有染色方案名称、规则列表，可用于后续创建/修改/删除。',
    create_text_colorization_preset: '创建新染色方案；payload 可带 presetName 和 rules 数组（每条规则需含 name, startMarker, endMarker, color）。',
    update_text_colorization_rule: '在指定方案中新增/修改/删除单条规则；payload 需含 presetName/presetId + action(add/update/delete)。add 时需提供 name, startMarker, endMarker, color；update 时需提供 ruleIndex 或 ruleName 加上要改的字段；delete 时需提供 ruleIndex 或 ruleName。',
    delete_text_colorization_preset: '删除染色方案；payload 需含 presetName 或 presetId，至少保留一个方案。',
    toggle_text_colorization: '开关染色总开关或切换活动方案；payload 可含 enabled 和/或 activePresetName。',
    open_story_editor: '可配合 [12]、第12条消息、消息内容片段等文本定位正文目标。',
    edit_story_message: '正文修改时可用 messageIndex、messageId，或用 [12]/第12条/内容片段做自然语言定位。',
    resend_story_message: '正文重发时可用 messageIndex、messageId，或用 [12]/第12条/内容片段做自然语言定位。'
  }

  const actionText = AGENT_ACTION_CATEGORY_DEFINITIONS
    .map((category) => {
      const actions = getAgentActionCatalog(category.key)
      if (!actions.length) return ''
      const lines = actions
        .map((item) => {
          const hint = actionHints[item.type] ? ` | ${actionHints[item.type]}` : ''
          return `- ${item.type} | ${item.mode} | ${item.label}${hint}`
        })
        .join('\n')
      return `【${category.label}】\n- 说明：${category.description}\n${lines}`
    })
    .filter(Boolean)
    .join('\n\n')

  const navigationText = getAgentNavigationCatalogText()
  return [actionText, navigationText ? `【通用导航目标注册表】\n${navigationText}` : '']
    .filter(Boolean)
    .join('\n\n')
}

function buildResearchPrompt(userInput, runtimeContext, runtimeState, promptTemplate) {
  return `${promptTemplate}

【用户最新请求】
${userInput}

${runtimeContext}

【当前代理状态】
- 当前阶段：${runtimeState.stage || 'idle'}
- 当前任务标题：${runtimeState.currentTaskTitle || '无'}
- 当前任务摘要：${runtimeState.currentTaskSummary || '无'}

【输出要求】
必须只输出合法 JSON，不要输出 markdown 代码块，不要输出解释。

【JSON Schema】
{
  "taskTitle": "一句话任务标题",
  "taskSummary": "你对玩家需求的理解摘要",
  "notes": ["查阅发现1", "查阅发现2"],
  "replyText": "以圣女口吻向玩家说明你已完成查阅与理解"
}`
}

function buildPlanningPrompt(userInput, runtimeContext, researchResult, promptTemplate) {
  return `${promptTemplate}

【用户原始请求】
${userInput}

${runtimeContext}

【查阅结果】
${JSON.stringify(researchResult, null, 2)}

【可用动作目录】
${buildActionCatalogText()}

【意图理解优先规则（最高优先级）】
- 你必须先理解用户的真实意图，再决定是否需要导航操作。
- 如果用户是在询问某功能"是什么""做什么""怎么用""有什么作用""什么意思"，或者在问一个概念性的问题，你必须先回答说明，不要直接产出导航动作。
- 只有用户明确使用了命令式表达（如"打开XX""进入XX""切到XX""帮我打开XX""带我去XX"）时，才允许在规划中包含导航动作。
- 禁止仅因为用户提到了某个页面或功能的名字，就自动把请求当作"打开该页面"来处理。
- 如果拿不准用户是在问问题还是在要求导航，优先当作问问题处理，在回复中说明该功能并询问是否需要打开。

【规划优先策略】
- 如果你还不确定当前能做什么，先使用 read_action_categories 查看分类，再使用 read_actions_by_category 查看某一类接口。
- 如果你需要了解当前屏幕上实际显示了什么文字、有哪些选项、种族、时代、地点或按钮，优先使用 read_current_screen_content。
- 如果用户明确要打开变量系统或记忆系统，优先直接使用 open_variable_settings / open_memory_settings，不要改成其他近义动作。
- 如果用户要查看变量快照有哪些层，优先使用 read_variable_snapshot_layers。
- 如果用户要查看某一层变量快照详情，优先使用 read_variable_snapshot_layer，并先给出明确层定位；找不到精确层时，可使用 displayNamePattern / previewPattern / contentPattern 做正则定位。
- 如果用户要“把第几层改成一整段 JSON”，优先使用 update_variable_snapshot_layer；层定位可用 layerId、layerIndex、displayName，必要时也可用正则定位字段。
- 如果用户要“只改某个字段/某个路径”，优先使用 patch_variable_snapshot_layer，path 必须使用 JSON Pointer 格式，例如 /player/属性/HP；层定位同样可使用正则字段。
- 如果用户要求“修改后立即加载当前状态”，且目标是最新层，必须使用 apply_latest_variable_snapshot_layer；最稳妥的写法是 layerId:"latest"，历史层禁止直接 apply。
- 如果用户要打开文生图、生图、图片生成配置，优先使用 open_image_gen_settings。
- 如果用户要打开"当前运行提示词 / 提示词页面 / Prompt 页面 / 左上角提示词查看器"，必须使用 open_prompt_viewer，不要错误改成 open_preset_settings。
- open_preset_settings 只用于"预设包 / 提示词模板 / 注入条目 / 生成参数"管理，不用于查看当前正在运行的提示词。
- 如果用户要打开"世界地图 / 当前地图 / 地图界面"，必须使用 open_world_map，不要错误改成 open_map_manager。
- open_map_manager 只用于"地图包导入 / 地图包编辑 / 地图资源包管理"，不用于查看当前存档的世界地图。
- 如果用户要打开 API、音效、主题、世界书、预设等设置子页，优先使用对应的精确打开动作，而不是只用 open_settings。
- 如果用户要打开开始页、存档页、登录页、注册页、账户档案、好友中心、创意工坊、我的作品、上传作品、作品预览、装扮商店等单机前端页面，请优先使用 open_navigation_target，并在 payload 中带 targetId / targetLabel。
- 当请求含义更像"页面目标"而不是"动作类型"时，你应优先复用注册表中的目标说明来选择最贴近的现有动作，并在 replyText 中说明你命中的页面。
- 要明确区分"父页面"和"父页面内部子标签"：例如账户档案 ≠ 好友聊天，创意工坊 ≠ 上传作品弹窗，预设设置 ≠ 预设 regex 页。
- 只有确实存在两种以上明显不同的可行路线、且需要玩家明确取舍时，才生成 options。
- 如果用户要“帮我创建一个新存档 / 自动填角色并开始新游戏”，优先使用 create_new_game_save。
- 如果用户只是想进入新建流程页面，还没要求自动填写和创建，使用 open_new_game_creation。
- 如果用户要一次生成多条世界书条目，优先使用 create_worldbook_entries。
- 如果用户要一次生成多条预设提示词，优先使用 create_preset_entries。
- 能用一个批量动作完成的任务，不要拆成多个重复的单条动作。
- 如果用户要删除预设提示词，使用 delete_preset_entry，payload 需含 entryIndex 或 entryName。
- 如果用户要管理预设中的正则脚本（查看/新增/修改/删除正则），优先使用 read_preset_regex_entries、create_preset_regex_entry、update_preset_regex_entry、delete_preset_regex_entry 系列动作。
- 操作正则前，先用 read_preset_regex_entries 读取当前正则列表，再根据返回的 regexIndex 或 scriptName 进行修改/删除。
- 新建正则时，payload 需含 scriptName、findRegex、replaceString；修改正则时，payload 至少包含 regexIndex 或 scriptName 来定位。
- 如果用户要管理文本染色方案（创建/修改/删除染色规则、切换方案、开关染色），优先使用对应的 text_colorization 系列动作，不要打开主题设置页再手动操作。
- 先用 read_text_colorization_presets 读取现有方案，再根据结果执行创建/修改/删除。
- 如果用户要往已有方案里添加新的染色规则，使用 update_text_colorization_rule 并设 action 为 "add"，同时提供 name、startMarker、endMarker、color；不要使用 create_text_colorization_preset 来添加单条规则。
- 创建方案时可以在 rules 数组中同时带上多条规则，每条规则都需要 name、startMarker、endMarker、color 四个字段。
- 待办清单必须按实际执行顺序排列；只有确认所有待办都已完成，任务才算真正结束。

【输出要求】
必须只输出合法 JSON，不要输出 markdown 代码块，不要输出解释。

【JSON Schema】
{
  "replyText": "向玩家说明你已整理出方案、待办和后续动作",
  "todos": [
    { "content": "待办内容", "status": "pending" }
  ],
  "options": [
    {
      "label": "方案名称",
      "description": "方案说明",
      "actionType": "open_settings",
      "actionPayload": { "target": "settings" },
      "value": "option_a"
    }
  ],
  "actions": [
    {
      "type": "open_settings",
      "mode": "navigate",
      "label": "打开系统设置",
      "description": "先进入系统设置页",
      "confirmMessage": "",
      "payload": { "target": "settings" }
    }
  ],
  "workSummary": "本轮计划摘要"
}`
}

function buildActionPrompt(userInput, runtimeContext, runtimeState, selectedOption, promptTemplate) {
  return `${promptTemplate}

【用户原始请求】
${userInput}

${runtimeContext}

【当前任务状态】
${JSON.stringify({
  currentTaskTitle: runtimeState.currentTaskTitle,
  currentTaskSummary: runtimeState.currentTaskSummary,
  researchNotes: runtimeState.researchNotes,
  todos: runtimeState.todos,
  executionLogs: Array.isArray(runtimeState.executionLogs)
    ? runtimeState.executionLogs.slice(-6).map((item) => ({
        title: item?.title || '',
        detail: item?.detail || ''
      }))
    : [],
  workSummary: runtimeState.workSummary
}, null, 2)}

【玩家本轮选择】
${selectedOption ? JSON.stringify(selectedOption, null, 2) : '无（请根据当前任务自动决定下一步动作）'}

【可用动作目录】
${buildActionCatalogText()}

【动作选择示例】
- 查看可操作分类 -> read_action_categories
- 按分类查看接口 -> read_actions_by_category
- 读取当前屏幕内容 -> read_current_screen_content
- 打开开始页登录弹窗 -> open_navigation_target（payload: {"targetId":"start.login"}）
- 打开账户档案 -> open_navigation_target（payload: {"targetId":"start.account.profile"}）
- 打开创意工坊 -> open_navigation_target（payload: {"targetId":"start.workshop.market"}）
- 打开存档选择页 -> open_navigation_target（payload: {"targetId":"save.selection"}）
- 打开记忆系统 -> open_memory_settings
- 打开变量系统 -> open_variable_settings
- 打开文生图设置 -> open_image_gen_settings
- 打开提示词查看器 -> open_prompt_viewer
- 打开世界地图 -> open_world_map
- 自动创建新存档 -> create_new_game_save
- 批量创建世界书条目 -> create_worldbook_entries
- 批量修改多个世界书条目 -> update_worldbook_entries
- 读取预设提示词条目 -> read_preset_entries
- 批量创建预设提示词 -> create_preset_entries
- 删除预设提示词 -> delete_preset_entry（payload: {"packName":"预设包名","entryIndex":3}）
- 读取预设正则脚本 -> read_preset_regex_entries
- 新建预设正则 -> create_preset_regex_entry（payload: {"scriptName":"正则名","findRegex":"/匹配规则/g","replaceString":"替换内容","placement":[2]}）
- 修改预设正则 -> update_preset_regex_entry（payload: {"regexIndex":0,"newScriptName":"新名称","findRegex":"/新规则/g"}）
- 删除预设正则 -> delete_preset_regex_entry（payload: {"regexIndex":0}）
- 只进入新建流程 -> open_new_game_creation
- 读取变量快照层列表 -> read_variable_snapshot_layers
- 读取第 6 层变量快照 -> read_variable_snapshot_layer（payload: {"displayName":"第6层"}）
- 读取包含“圣剑”内容的快照层 -> read_variable_snapshot_layer（payload: {"contentPattern":"圣剑"}）
- 整层覆盖第 6 层变量快照 -> update_variable_snapshot_layer（payload: {"displayName":"第6层","snapshotJson":{"player":{},"npcs":{},"time":"","location":{},"state":{}}}）
- 局部修改预览中命中 HP 的快照层 -> patch_variable_snapshot_layer（payload: {"previewPattern":"HP","path":"/player/属性/HP","operation":"set","value":"55/80"}）
- 修改最新层并立即加载 -> apply_latest_variable_snapshot_layer（payload: {"layerId":"latest","path":"/player/属性/HP","operation":"set","value":"68/68"}）
- 读取染色方案 -> read_text_colorization_presets
- 创建染色方案 -> create_text_colorization_preset（payload: {"presetName":"方案名","rules":[{"name":"规则名","startMarker":"「","endMarker":"」","color":"#e8c76a"}]}）
- 在已有方案中添加染色规则 -> update_text_colorization_rule（payload: {"presetName":"方案名","action":"add","name":"新规则","startMarker":"《","endMarker":"》","color":"#ff6b6b"}）
- 修改已有染色规则 -> update_text_colorization_rule（payload: {"presetName":"方案名","action":"update","ruleName":"规则名","color":"#00ff00"}）
- 删除已有染色规则 -> update_text_colorization_rule（payload: {"presetName":"方案名","action":"delete","ruleName":"规则名"}）
- 删除染色方案 -> delete_text_colorization_preset
- 开关染色 / 切换方案 -> toggle_text_colorization

【目标定位补充规则】
- 如果刚执行过 read_worldbook_entries / read_preset_entries / read_preset_regex_entries / read_current_screen_content，你必须优先复用返回结果里的编号、标题、关键词和摘要文本来生成后续修改动作。
- “提示词页面 / 查看当前提示词 / Prompt 页面” => open_prompt_viewer；不要误写成 open_preset_settings。
- “预设设置 / 提示词模板 / 预设包管理” => open_preset_settings；不要误写成 open_prompt_viewer。
- “世界地图 / 当前地图 / 地图界面” => open_world_map；不要误写成 open_map_manager。
- “地图包管理 / 地图包编辑 / 导入地图包” => open_map_manager；不要误写成 open_world_map。
- “账户档案 / 账户资料” 是父页面；“好友搜索 / 好友申请 / 好友聊天” 是账户档案内部子页，禁止混为一谈。
- “创意工坊” 是父页面；“我的作品 / 上传作品 / 作品预览” 是工坊内部页面或弹窗，禁止用父页概念代替。
- “登录页 / 注册页 / 忘记密码 / 隐私协议” 是登录体系内不同层级页面，不能只笼统写成“打开登录弹窗”。
- 世界书单条修改时，优先使用 update_worldbook_entry，payload 至少包含 entryIndex 或 entryName；若没有明确字段，也可以在 payload 文本里明确出现类似 “[13] 新条目14” 的目标提示。
- 世界书多条修改时，优先使用 update_worldbook_entries；如果玩家引用多个 [索引] 列表项，必须输出批量动作，不要拆回单条动作。
- 预设单条修改时，update_preset_entry.payload 至少包含 entryIndex 或 entryName；若读取结果里已有 "[3] 提示词名"，优先直接复用 entryIndex: 3。
- 预设提示词删除时，delete_preset_entry.payload 至少包含 entryIndex 或 entryName。
- 预设正则修改时，update_preset_regex_entry.payload 至少包含 regexIndex 或 scriptName；若读取结果里已有 "[0] 正则名"，优先直接复用 regexIndex: 0。
- 预设正则删除时，delete_preset_regex_entry.payload 至少包含 regexIndex 或 scriptName。
- 正文编辑 / 正文重发时，payload 可使用 messageIndex、messageId；若没有明确字段，也可以使用类似 "[12]""第12条消息""某段正文内容片段" 作为目标提示。
- 如果你没有拿到足够的定位信息，就先继续调用读取型动作，不要直接输出缺少定位字段的修改动作。

【动作阶段强约束】
- 每次决定下一步动作前，都要先检查当前 todos。
- 只要 todos 中仍存在 pending / in_progress / blocked 项，就禁止把任务判定为完成。
- 如果当前动作只是前置导航，必须继续输出后续真正目标动作，不能只停在"页面已打开"。
- 若上一项待办已完成，应把对应待办视为完成，并继续围绕剩余未完成待办生成下一步动作。
- 只有确认 todos 全部为 completed 时，才允许返回空 actions。

【nextAction 强制协议】
- 每次响应 JSON 必须包含 nextAction 字段，用于指定本轮 actions 执行完毕后的下一步。
- 如果还有后续工作要做，nextAction 应该是一个具体的动作对象，例如 { "type": "open_settings", "label": "下一步打开设置" }。
- 如果你认为本轮所有动作执行完即可结束，nextAction 必须固定为 { "type": "check_todos_completion" }。
- 系统收到 check_todos_completion 后会自动检查 todos 是否全部 completed；只有检查通过才算任务真正完成，否则会继续调用你生成下一步动作。
- 如果 nextAction 字段缺失、为空、被截断或格式无效，系统会视为"任务未完成"并继续调用你。
- 禁止在 nextAction 中返回不存在的动作类型。

【输出要求】
必须只输出合法 JSON，不要输出 markdown 代码块，不要输出解释。

【JSON Schema】
{
  "replyText": "说明接下来准备执行什么",
  "actions": [
    {
      "type": "open_settings",
      "mode": "navigate",
      "label": "打开系统设置",
      "description": "动作说明",
      "confirmMessage": "",
      "payload": { "target": "settings" }
    }
  ],
  "nextAction": { "type": "check_todos_completion" },
  "workSummary": "本轮动作摘要"
}`
}

function formatResearchNotes(notes = []) {
  if (!Array.isArray(notes) || notes.length === 0) return ''
  return notes.map((item, index) => `${index + 1}. ${item.content || item}`).join('\n')
}

function formatTodosText(todos = []) {
  if (!Array.isArray(todos) || todos.length === 0) return ''
  return todos
    .map((item, index) => {
      const statusMap = {
        pending: '待处理',
        in_progress: '进行中',
        completed: '已完成',
        blocked: '已阻塞'
      }
      return `${index + 1}. [${statusMap[item.status] || '待处理'}] ${item.content}`
    })
    .join('\n')
}

function formatOptionsText(options = []) {
  if (!Array.isArray(options) || options.length === 0) return ''
  return options
    .map((item, index) => `${index + 1}. ${item.label}${item.description ? `：${item.description}` : ''}`)
    .join('\n')
}

function summarizeMessages(messages, fallback = '') {
  const latest = [...(Array.isArray(messages) ? messages : [])]
    .reverse()
    .find((item) => normalizeTextContent(item?.content))

  if (!latest) return fallback
  const text = normalizeTextContent(latest.content).replace(/\n+/g, ' ')
  return text.length > 60 ? `${text.slice(0, 60)}…` : text
}

function isPositiveConfirmation(input) {
  const normalized = normalizeDecisionInput(input)
  return POSITIVE_CONFIRM_INPUTS.includes(normalized)
}

function isNegativeConfirmation(input) {
  const normalized = normalizeDecisionInput(input)
  return NEGATIVE_CONFIRM_INPUTS.includes(normalized)
}

function resolveOptionFromInput(input, options = []) {
  const normalized = normalizeDecisionInput(input)
  if (!normalized) return null

  const numericIndex = Number.parseInt(normalized, 10)
  if (Number.isFinite(numericIndex) && numericIndex >= 1 && numericIndex <= options.length) {
    return options[numericIndex - 1]
  }

  return options.find((item) => {
    const label = normalizeDecisionInput(item.label)
    const value = normalizeDecisionInput(item.value)
    return normalized === label || normalized === value || (label && normalized.includes(label))
  }) || null
}

function shouldTreatConfirmationInputAsReplan(input = '') {
  const text = normalizeTextContent(input)
  if (!text) return false
  if (isPositiveConfirmation(text) || isNegativeConfirmation(text)) return false
  if (text.length >= 4) return true
  return /[\[\]{}()、，,。；;：:\n]/.test(text)
}

function resolveAgentLocatorPayload(payload = null) {
  const source = payload && typeof payload === 'object' ? payload : {}
  const entryIndex = Number.isInteger(source?.entryIndex) ? source.entryIndex : -1
  const entryUid = normalizeTextContent(source?.entryUid || '')
  const entryName = normalizeTextContent(
    source?.entryName ?? source?.name ?? source?.title ?? source?.comment ?? ''
  )
  return { entryIndex, entryUid, entryName }
}

function collectAgentPayloadTexts(value, bucket = [], depth = 0) {
  if (depth > 4 || value == null) return bucket

  if (typeof value === 'string') {
    const text = normalizeTextContent(value)
    if (text) bucket.push(text)
    return bucket
  }

  if (Array.isArray(value)) {
    value.forEach((item) => collectAgentPayloadTexts(item, bucket, depth + 1))
    return bucket
  }

  if (typeof value === 'object') {
    Object.entries(value).forEach(([key, item]) => {
      if (['content', 'confirmMessage', 'description'].includes(key)) return
      collectAgentPayloadTexts(item, bucket, depth + 1)
    })
  }

  return bucket
}

function hasRegexLocatorHint(payload = null) {
  const texts = collectAgentPayloadTexts(payload)
  return texts.some((text) => (
    /\[\d+\]/.test(text) ||
    /第\s*\d+\s*条(?:消息|正文|内容|条目|提示词)?/.test(text) ||
    /(?:条目|词条|名字|名称|提示词|预设|消息|正文)[^。\n]{0,16}(?:叫|名为|是|为|：|:)/.test(text) ||
    /新条目\d*|新提示词\d*/.test(text)
  ))
}

function hasSnapshotLayerPatternLocator(payload = null) {
  const source = payload && typeof payload === 'object' ? payload : {}
  return Boolean(
    normalizeTextContent(source?.displayNamePattern ?? '') ||
    normalizeTextContent(source?.previewPattern ?? '') ||
    normalizeTextContent(source?.contentPattern ?? '')
  )
}

function hasSnapshotLayerLocator(payload = null) {
  const source = payload && typeof payload === 'object' ? payload : {}
  return Boolean(
    normalizeTextContent(source?.layerId ?? '') ||
    normalizeTextContent(source?.displayName ?? '') ||
    Number.isInteger(Number(source?.layerIndex)) ||
    hasSnapshotLayerPatternLocator(source)
  )
}

function validateAgentModifyAction(action = null) {
  const actionType = normalizeAgentActionType(action?.type, '')
  const payload = action?.payload && typeof action.payload === 'object' ? action.payload : {}

  if (actionType === 'update_worldbook_entry' || actionType === 'delete_worldbook_entry') {
    const locator = resolveAgentLocatorPayload(payload)
    if (locator.entryIndex >= 0 || locator.entryUid || locator.entryName || hasRegexLocatorHint(payload)) {
      return { valid: true }
    }
    return {
      valid: false,
      message: '世界书单条修改动作缺少条目定位信息，需要 entryIndex、entryUid、entryName，或在 payload 文本中明确出现类似 “[13] 新条目14” 的目标提示。'
    }
  }

  if (actionType === 'update_worldbook_entries') {
    const entries = Array.isArray(payload?.entries)
      ? payload.entries.filter((item) => item && typeof item === 'object')
      : []

    if (entries.length === 0) {
      if (hasRegexLocatorHint(payload)) {
        return { valid: true }
      }
      return {
        valid: false,
        message: '世界书批量修改动作缺少 entries 数组。每项都需要 entryIndex、entryUid 或 entryName；或者在 payload 文本中明确给出类似 “[13] 新条目14、[14] 新条目16” 的目标列表。'
      }
    }

    const invalidItem = entries.find((item) => {
      const locator = resolveAgentLocatorPayload(item)
      return !(locator.entryIndex >= 0 || locator.entryUid || locator.entryName || hasRegexLocatorHint(item))
    })
    if (invalidItem) {
      return {
        valid: false,
        message: '世界书批量修改动作中的每一项都必须带 entryIndex、entryUid、entryName，或可被正则识别的目标文本。'
      }
    }
  }

  if (actionType === 'update_preset_entry' || actionType === 'delete_preset_entry') {
    const locator = resolveAgentLocatorPayload(payload)
    if (locator.entryIndex >= 0 || locator.entryName || hasRegexLocatorHint(payload)) {
      return { valid: true }
    }
    return {
      valid: false,
      message: `预设${actionType === 'delete_preset_entry' ? '删除' : '修改'}动作缺少提示词定位信息，需要 entryIndex、entryName，或在 payload 文本中明确出现类似 "[3] 提示词名称" 的目标提示。`
    }
  }

  if (actionType === 'update_preset_regex_entry' || actionType === 'delete_preset_regex_entry') {
    const regexIndex = Number.isInteger(Number(payload?.regexIndex)) ? Number(payload.regexIndex) : -1
    const scriptName = normalizeTextContent(payload?.scriptName ?? '')
    if (regexIndex >= 0 || scriptName || hasRegexLocatorHint(payload)) {
      return { valid: true }
    }
    return {
      valid: false,
      message: `预设正则${actionType === 'delete_preset_regex_entry' ? '删除' : '修改'}动作缺少定位信息，需要 regexIndex 或 scriptName。`
    }
  }

  if (actionType === 'update_variable_snapshot_layer' || actionType === 'patch_variable_snapshot_layer' || actionType === 'read_variable_snapshot_layer') {
    const hasLayerLocator = hasSnapshotLayerLocator(payload)
    if (!hasLayerLocator) {
      return {
        valid: false,
        message: '变量快照动作缺少层定位信息，需要 layerId、layerIndex、displayName，或 displayNamePattern / previewPattern / contentPattern。'
      }
    }

    if (actionType === 'update_variable_snapshot_layer' && payload?.snapshotJson == null) {
      return {
        valid: false,
        message: '整层覆盖变量快照时必须提供 snapshotJson，且内容应为完整 JSON 对象。'
      }
    }

    if (actionType === 'patch_variable_snapshot_layer') {
      const path = normalizeTextContent(payload?.path ?? '')
      const operation = normalizeTextContent(payload?.operation ?? '').toLowerCase()
      if (!path.startsWith('/')) {
        return {
          valid: false,
          message: '变量快照局部修改的 path 必须使用 JSON Pointer 格式，并以 / 开头，例如 /player/属性/HP。'
        }
      }
      if (!['set', 'remove', 'merge', 'append'].includes(operation)) {
        return {
          valid: false,
          message: '变量快照局部修改的 operation 仅支持 set、remove、merge、append。'
        }
      }
      if (operation !== 'remove' && payload?.value === undefined) {
        return {
          valid: false,
          message: '变量快照局部修改在非 remove 操作时必须提供 value。'
        }
      }
    }

    return { valid: true }
  }

  if (actionType === 'apply_latest_variable_snapshot_layer') {
    if (!hasSnapshotLayerLocator(payload)) {
      return {
        valid: false,
        message: '最新层快照动作缺少层定位信息。最稳妥的写法是 layerId:"latest"，也可使用 layerIndex、displayName，或 displayNamePattern / previewPattern / contentPattern。'
      }
    }

    const hasSnapshotJson = payload?.snapshotJson != null
    const path = normalizeTextContent(payload?.path ?? '')
    const operation = normalizeTextContent(payload?.operation ?? '').toLowerCase()

    if (!hasSnapshotJson) {
      if (!path.startsWith('/')) {
        return {
          valid: false,
          message: '最新层局部修改并加载时，path 必须以 / 开头，例如 /player/属性/HP。'
        }
      }
      if (!['set', 'remove', 'merge', 'append'].includes(operation)) {
        return {
          valid: false,
          message: '最新层局部修改并加载时，operation 仅支持 set、remove、merge、append。'
        }
      }
      if (operation !== 'remove' && payload?.value === undefined) {
        return {
          valid: false,
          message: '最新层局部修改并加载在非 remove 操作时必须提供 value。'
        }
      }
    }

    return { valid: true }
  }

  if (actionType === 'edit_story_message' || actionType === 'resend_story_message' || actionType === 'open_story_editor') {
    const messageIndex = Number.isInteger(Number(payload?.messageIndex)) ? Number(payload.messageIndex) : -1
    const messageId = normalizeTextContent(payload?.messageId ?? payload?.id ?? '')
    if (messageIndex >= 0 || messageId || hasRegexLocatorHint(payload)) {
      return { valid: true }
    }
    return {
      valid: false,
      message: '正文定位信息不足，需要 messageIndex、messageId，或在 payload 文本中明确出现类似 “[12]” 或 “第12条消息” 的目标提示。'
    }
  }

  return { valid: true }
}

function getActionSignature(action = null) {
  if (!action || typeof action !== 'object') return ''
  const type = normalizeAgentActionType(action.type, '')
  if (!type) return ''

  let payloadText = ''
  try {
    payloadText = JSON.stringify(action.payload ?? null) || ''
  } catch (error) {
    payloadText = ''
  }

  return `${type}:${payloadText}`
}

function formatActionResultMessage(action = null, result = null) {
  const baseMessage = normalizeTextContent(result?.message || '')
  const actionType = normalizeAgentActionType(action?.type, '')
  const data = result?.data && typeof result.data === 'object' ? result.data : null

  let detail = ''
  if (actionType === 'read_current_screen_content') {
    detail = normalizeTextContent(data?.summaryText || data?.visibleText || '')
  } else if (actionType === 'read_action_categories' || actionType === 'read_actions_by_category') {
    detail = normalizeTextContent(data?.summaryText || '')
  } else if (actionType === 'read_variable_snapshot_layers') {
    detail = [
      normalizeTextContent(data?.summaryText || ''),
      normalizeTextContent(data?.operationHint || '')
    ].filter(Boolean).join('\n\n')
  } else if (actionType === 'read_variable_snapshot_layer') {
    let snapshotJsonText = ''
    try {
      snapshotJsonText = data?.snapshotJson ? JSON.stringify(data.snapshotJson, null, 2) : ''
    } catch (error) {
      snapshotJsonText = ''
    }
    detail = [
      normalizeTextContent(data?.summaryText || ''),
      snapshotJsonText ? `【变量快照 JSON】\n${snapshotJsonText}` : ''
    ].filter(Boolean).join('\n\n')
  } else if (actionType === 'read_worldbook_entries' || actionType === 'read_preset_entries' || actionType === 'read_preset_regex_entries' || actionType === 'read_text_colorization_presets') {
    detail = [
      normalizeTextContent(data?.summaryText || ''),
      normalizeTextContent(data?.operationHint || '')
    ].filter(Boolean).join('\n\n')
  }

  return [baseMessage, detail].filter(Boolean).join('\n\n')
}

function getUnfinishedTodos(todos = []) {
  return (Array.isArray(todos) ? todos : []).filter((item) => item && item.status !== 'completed')
}

function findTodoIndexForAction(action = null, todos = []) {
  const list = Array.isArray(todos) ? todos : []
  if (list.length === 0) return -1

  const actionType = normalizeAgentActionType(action?.type, '')
  const matchers = {
    open_navigation_target: (text) => (
      text.includes('打开') ||
      text.includes('进入') ||
      text.includes('切换') ||
      text.includes('查看') ||
      text.includes('登录') ||
      text.includes('公告') ||
      text.includes('工坊') ||
      text.includes('账户') ||
      text.includes('好友') ||
      text.includes('装扮') ||
      text.includes('存档') ||
      text.includes('dlc') ||
      text.includes('藏书阁')
    ),
    read_dlc_packs: (text) => (
      (text.includes('dlc') || text.includes('藏书阁') || text.includes('篇章'))
      && (text.includes('读取') || text.includes('查看') || text.includes('列出') || text.includes('书架') || text.includes('列表'))
    ),
    read_dlc_editor_state: (text) => text.includes('dlc') && text.includes('编辑') && (text.includes('查看') || text.includes('读取') || text.includes('状态')),
    create_dlc_pack: (text) => (text.includes('创建') || text.includes('新建')) && text.includes('dlc'),
    delete_dlc_pack: (text) => (text.includes('删除') || text.includes('移除')) && text.includes('dlc'),
    import_dlc_pack: (text) => text.includes('导入') && text.includes('dlc'),
    export_dlc_pack: (text) => text.includes('导出') && text.includes('dlc'),
    apply_dlc_pack: (text) => (text.includes('应用') || text.includes('启用')) && text.includes('dlc'),
    deactivate_dlc_pack: (text) => (text.includes('取消应用') || text.includes('停用') || text.includes('关闭')) && text.includes('dlc'),
    open_dlc_editor_section: (text) => text.includes('dlc') && (text.includes('分段') || text.includes('切到') || text.includes('切换')),
    update_dlc_editor_meta: (text) => text.includes('dlc') && (text.includes('标题') || text.includes('作者') || text.includes('版本') || text.includes('简介') || text.includes('封面')),
    create_dlc_editor_item: (text) => text.includes('dlc') && (text.includes('新增') || text.includes('添加') || text.includes('创建')) && (text.includes('难度') || text.includes('时代') || text.includes('种族') || text.includes('天赋') || text.includes('变量') || text.includes('提示词')),
    update_dlc_editor_item: (text) => text.includes('dlc') && (text.includes('修改') || text.includes('编辑') || text.includes('更新')) && (text.includes('难度') || text.includes('时代') || text.includes('种族') || text.includes('天赋') || text.includes('地图') || text.includes('变量') || text.includes('提示词')),
    delete_dlc_editor_item: (text) => text.includes('dlc') && (text.includes('删除') || text.includes('移除')) && (text.includes('难度') || text.includes('时代') || text.includes('种族') || text.includes('天赋') || text.includes('变量') || text.includes('提示词')),
    import_dlc_editor_section: (text) => text.includes('dlc') && text.includes('导入') && (text.includes('时代') || text.includes('种族') || text.includes('天赋') || text.includes('地图')),
    reset_dlc_editor_section: (text) => text.includes('dlc') && (text.includes('重置') || text.includes('恢复原版') || text.includes('清空')) && (text.includes('变量') || text.includes('提示词') || text.includes('地图')),
    toggle_dlc_editor_collapse: (text) => text.includes('dlc') && (text.includes('折叠') || text.includes('展开') || text.includes('收起')),
    save_dlc_editor: (text) => text.includes('保存') && text.includes('dlc'),
    apply_dlc_editor: (text) => text.includes('dlc') && (text.includes('保存并应用') || text.includes('应用编辑')),
    back_dlc_editor: (text) => text.includes('dlc') && (text.includes('返回') || text.includes('回到')),
    open_worldbook_settings: (text) => text.includes('世界书'),
    open_preset_settings: (text) => text.includes('预设'),
    open_prompt_viewer: (text) => text.includes('提示词') || text.includes('prompt'),
    open_world_map: (text) => text.includes('世界地图') || text.includes('当前地图'),
    open_variable_settings: (text) => text.includes('变量'),
    open_memory_settings: (text) => text.includes('记忆'),
    open_task_order: (text) => text.includes('任务编排') || text.includes('执行顺序'),
    open_task_run_settings: (text) => text.includes('任务调度') || text.includes('任务运行'),
    read_current_screen_content: (text) => (
      text.includes('读取') ||
      text.includes('识别') ||
      text.includes('查看') ||
      text.includes('检索') ||
      text.includes('列出') ||
      text.includes('查找')
    ),
    create_worldbook_entries: (text) => text.includes('批量') || text.includes('世界书') || text.includes('条目') || text.includes('录入'),
    create_preset_entries: (text) => text.includes('批量') || text.includes('预设') || text.includes('录入'),
    update_worldbook_entry: (text) => text.includes('修改') || text.includes('重命名') || text.includes('修正'),
    delete_preset_entry: (text) => text.includes('删除') || text.includes('移除') || text.includes('提示词'),
    read_preset_regex_entries: (text) => text.includes('正则') || text.includes('regex') || text.includes('读取'),
    create_preset_regex_entry: (text) => text.includes('正则') || text.includes('新建') || text.includes('创建'),
    update_preset_regex_entry: (text) => text.includes('正则') || text.includes('修改') || text.includes('更新'),
    delete_preset_regex_entry: (text) => text.includes('正则') || text.includes('删除') || text.includes('移除'),
    create_new_game_save: (text) => text.includes('新存档') || text.includes('新游戏') || text.includes('建档')
  }

  const matcher = matchers[actionType]
  if (typeof matcher === 'function') {
    const matchedIndex = list.findIndex((item) => item.status !== 'completed' && matcher(normalizeTextContent(item.content)))
    if (matchedIndex >= 0) return matchedIndex
  }

  return list.findIndex((item) => item.status !== 'completed')
}

function advanceTodosAfterActionSuccess(action = null, todos = []) {
  const list = cloneDeep(Array.isArray(todos) ? todos : [])
  if (list.length === 0) return list

  const currentIndex = findTodoIndexForAction(action, list)
  if (currentIndex < 0) return list

  list[currentIndex] = {
    ...list[currentIndex],
    status: 'completed'
  }

  const nextIndex = list.findIndex((item, index) => index > currentIndex && item.status !== 'completed')
  if (nextIndex >= 0 && list[nextIndex].status === 'pending') {
    list[nextIndex] = {
      ...list[nextIndex],
      status: 'in_progress'
    }
  }

  return list
}

function shouldTreatAsDirectNavigationIntent(userInput, keywords = [], excludeKeywords = []) {
  const text = normalizeTextContent(userInput)
  if (!text) return false
  const hasKeyword = (Array.isArray(keywords) ? keywords : []).some((keyword) => text.includes(keyword))
  if (!hasKeyword) return false
  const hasExcludedKeyword = (Array.isArray(excludeKeywords) ? excludeKeywords : []).some((keyword) => text.includes(keyword))
  if (hasExcludedKeyword) return false
  const isShortCommand = text.length <= SHORT_DIRECT_INTENT_MAX_LENGTH
  return isShortCommand || DIRECT_OPEN_INTENT_REGEX.test(text)
}

function resolveDirectNavigationPlan(userInput = '') {
  const text = normalizeTextContent(userInput)
  if (!text) return null

  const matchedNavigationTargets = findAgentNavigationTargetsByText(text)
  const targetPlanMap = {
    'start.home': { type: 'open_navigation_target', label: '打开开始界面', summary: '用户要回到开始界面或主标题。' },
    'start.settings': { type: 'open_navigation_target', label: '打开开始页系统设置', summary: '用户要打开开始页里的系统设置。' },
    'start.contact': { type: 'open_navigation_target', label: '打开联系我们', summary: '用户要打开联系我们页面。' },
    'start.announcement.menu': { type: 'open_navigation_target', label: '打开公告中心', summary: '用户要打开公告中心菜单。' },
    'start.announcement.updates': { type: 'open_navigation_target', label: '打开最新公告', summary: '用户要查看版本公告与更新日志。' },
    'start.announcement.agent_settings': { type: 'open_navigation_target', label: '打开开始页 Agent 设置', summary: '用户要查看开始页中的 Agent 助手设置。' },
    'start.login': { type: 'open_navigation_target', label: '打开登录弹窗', summary: '用户要打开登录页。' },
    'start.login.register': { type: 'open_navigation_target', label: '打开注册页', summary: '用户要打开注册页。' },
    'start.login.forgot_password': { type: 'open_navigation_target', label: '打开忘记密码页', summary: '用户要打开忘记密码页。' },
    'start.login.privacy': { type: 'open_navigation_target', label: '打开隐私协议弹窗', summary: '用户要查看注册协议。' },
    'start.account.profile': { type: 'open_navigation_target', label: '打开账户档案', summary: '用户要打开账户资料页。' },
    'start.account.friends.hub': { type: 'open_navigation_target', label: '打开好友中心', summary: '用户要查看账户档案中的好友中心。' },
    'start.account.friends.search': { type: 'open_navigation_target', label: '打开好友搜索', summary: '用户要进入好友搜索页。' },
    'start.account.friends.incoming': { type: 'open_navigation_target', label: '打开收到的好友申请', summary: '用户要查看收到的好友申请。' },
    'start.account.friends.outgoing': { type: 'open_navigation_target', label: '打开发出的好友申请', summary: '用户要查看自己发出的好友申请。' },
    'start.account.friends.list': { type: 'open_navigation_target', label: '打开好友列表', summary: '用户要查看好友列表。' },
    'start.account.friends.chat': { type: 'open_navigation_target', label: '打开好友聊天', summary: '用户要进入具体好友聊天页。' },
    'start.workshop.market': { type: 'open_navigation_target', label: '打开创意工坊', summary: '用户要打开创意工坊市场。' },
    'start.workshop.my_items': { type: 'open_navigation_target', label: '打开我的作品', summary: '用户要查看自己上传的作品。' },
    'start.workshop.upload': { type: 'open_navigation_target', label: '打开上传作品弹窗', summary: '用户要进入工坊上传/修改作品弹窗。' },
    'start.workshop.preview': { type: 'open_navigation_target', label: '打开作品预览', summary: '用户要查看工坊作品预览。' },
    'start.cosmetics.avatar_frame': { type: 'open_navigation_target', label: '打开装扮商店', summary: '用户要打开装扮商店头像框页。' },
    'start.cosmetics.avatar': { type: 'open_navigation_target', label: '打开动态头像商店', summary: '用户要打开装扮商店的动态头像页。' },
    'start.cosmetics.chat_bubble': { type: 'open_navigation_target', label: '打开聊天气泡商店', summary: '用户要打开装扮商店的聊天气泡页。' },
    'start.cosmetics.my_cosmetics': { type: 'open_navigation_target', label: '打开我的装扮', summary: '用户要打开装扮商店中的我的装扮页。' },
    'start.dlc.library': { type: 'open_navigation_target', label: '打开 DLC 藏书阁', summary: '用户要进入 DLC 藏书阁查看、创建、导入、导出、应用或删除 DLC。' },
    'start.dlc.editor': { type: 'open_navigation_target', label: '打开 DLC 编辑工坊', summary: '用户要打开某个 DLC 的编辑工坊页面。' },
    'save.selection': { type: 'open_navigation_target', label: '打开存档选择页', summary: '用户要进入或查看存档选择相关页面。' },
    'create.difficulty': { type: 'open_navigation_target', label: '打开难度选择页', summary: '用户要进入新游戏创建流程的难度选择页。' },
    'create.character': { type: 'open_navigation_target', label: '打开角色登记页', summary: '用户要进入新游戏创建流程的角色登记页。' },
    'create.era': { type: 'open_navigation_target', label: '打开时代选择页', summary: '用户要进入新游戏创建流程的时代选择页。' },
    'create.era.pack_manager': { type: 'open_navigation_target', label: '打开时代选择里的时代表管理', summary: '用户要打开时代选择页内部的时代表管理弹窗。' },
    'create.race': { type: 'open_navigation_target', label: '打开种族选择页', summary: '用户要进入新游戏创建流程的种族选择页。' },
    'create.race.pack_manager': { type: 'open_navigation_target', label: '打开种族包管理弹窗', summary: '用户要打开种族选择页里的种族包管理弹窗。' },
    'create.race.pack_editor': { type: 'open_navigation_target', label: '打开种族包编辑器', summary: '用户要打开种族选择页里的种族包编辑器。' },
    'create.talent': { type: 'open_navigation_target', label: '打开天赋选择页', summary: '用户要进入新游戏创建流程的天赋选择页。' },
    'create.talent.pack_manager': { type: 'open_navigation_target', label: '打开天赋包管理弹窗', summary: '用户要打开天赋选择页里的天赋包管理弹窗。' },
    'create.talent.pack_editor': { type: 'open_navigation_target', label: '打开天赋包编辑器', summary: '用户要打开天赋选择页里的天赋包编辑器。' },
    'create.birthplace': { type: 'open_navigation_target', label: '打开出生地选择页', summary: '用户要进入新游戏创建流程的出生地选择页。' },
    'create.birthplace.map_manager': { type: 'open_navigation_target', label: '打开出生地地图包管理', summary: '用户要打开出生地选择页里的地图包管理弹窗。' },
    'create.experience_mode': { type: 'open_navigation_target', label: '打开经历模式选择页', summary: '用户要进入经历模式选择页。' },
    'create.birth_init': { type: 'open_navigation_target', label: '打开出生初始化页', summary: '用户要进入个人经历模式下的出生初始化页。' },
    'create.generated_experience': { type: 'open_navigation_target', label: '打开生成经历编辑页', summary: '用户要进入 AI 生成经历编辑页。' },
    'game.prompt_viewer': { type: 'open_prompt_viewer', label: '打开提示词查看器', summary: '用户要查看当前这局游戏最近生成的运行提示词，不是预设设置。' },
    'game.world_map': { type: 'open_world_map', label: '打开世界地图', summary: '用户要查看当前存档的世界地图，不是地图包管理。' },
    'game.memory': { type: 'open_memory_settings', label: '打开记忆系统', summary: '用户要直接进入当前存档的记忆系统。' },
    'game.variable': { type: 'open_navigation_target', label: '打开变量系统', summary: '用户要进入当前存档的变量系统。' },
    'game.adventure_book': { type: 'open_navigation_target', label: '打开冒险纪行', summary: '用户要打开主书页或回到冒险纪行。' },
    'game.player_sheet.attributes': { type: 'open_navigation_target', label: '打开玩家面板能力页', summary: '用户要查看玩家面板中的能力页。' },
    'game.player_sheet.inventory': { type: 'open_navigation_target', label: '打开玩家面板道具页', summary: '用户要查看玩家面板中的道具页。' },
    'game.player_sheet.talents': { type: 'open_navigation_target', label: '打开玩家面板技能页', summary: '用户要查看玩家面板中的技能页。' },
    'game.player_sheet.equipment': { type: 'open_navigation_target', label: '打开玩家面板装备页', summary: '用户要查看玩家面板中的装备页。' },
    'game.player_sheet.settings': { type: 'open_navigation_target', label: '打开玩家面板设置页', summary: '用户要查看玩家面板中的设置页。' },
    'game.character_detail.attributes': { type: 'open_navigation_target', label: '打开人物详情能力页', summary: '用户要查看某个人物详情中的能力页。' },
    'game.character_detail.inventory': { type: 'open_navigation_target', label: '打开人物详情背包页', summary: '用户要查看某个人物详情中的背包页。' },
    'game.character_detail.talents': { type: 'open_navigation_target', label: '打开人物详情赋能页', summary: '用户要查看某个人物详情中的赋能页。' },
    'game.character_detail.equipment': { type: 'open_navigation_target', label: '打开人物详情装备页', summary: '用户要查看某个人物详情中的装备页。' },
    'game.character_detail.secrets': { type: 'open_navigation_target', label: '打开人物详情秘闻页', summary: '用户要查看某个人物详情中的秘闻页。' },
    'game.character_detail.settings': { type: 'open_navigation_target', label: '打开人物详情设置页', summary: '用户要查看某个人物详情中的设置页。' },
    'game.story_editor': { type: 'open_story_editor', label: '打开正文编辑器', summary: '用户要定位并打开正文编辑器。' },
    'settings.preset.prompts': { type: 'open_preset_settings', label: '打开预设设置', summary: '用户要进入预设设置页，管理提示词模板与生成参数。' },
    'settings.preset.regex': { type: 'open_navigation_target', label: '打开预设 Regex 页', summary: '用户要进入预设脚本与正则规则页。' },
    'manager.map.list': { type: 'open_map_manager', label: '打开地图包管理', summary: '用户要进入地图包管理页，导入、编辑或切换地图包。' },
    'settings.memory': { type: 'open_memory_settings', label: '打开记忆系统', summary: '用户要直接进入记忆系统面板。' },
    'settings.variable.variables': { type: 'open_navigation_target', label: '打开变量系统-变量页', summary: '用户要进入变量系统中的变量页。' },
    'settings.variable.prompts': { type: 'open_navigation_target', label: '打开变量系统-提示词页', summary: '用户要进入变量系统提示词页。' },
    'settings.variable.characters': { type: 'open_navigation_target', label: '打开变量系统-角色列表', summary: '用户要进入变量系统角色列表。' },
    'settings.variable.character_detail': { type: 'open_navigation_target', label: '打开变量系统-角色详情', summary: '用户要进入变量系统角色详情。' },
    'settings.image_gen': { type: 'open_image_gen_settings', label: '打开文生图设置', summary: '用户要直接进入文生图设置面板。' },
    'settings.image_gen.gallery': { type: 'open_navigation_target', label: '打开图片画廊', summary: '用户要进入文生图设置中的图片画廊。' },
    'settings.image_gen.preview': { type: 'open_navigation_target', label: '打开图片全屏预览', summary: '用户要进入文生图设置中的图片全屏预览。' },
    'game.npc_interaction.dialog': { type: 'open_navigation_target', label: '打开人物互动弹窗', summary: '用户要打开人物详情里的互动弹窗。' },
    'game.npc_interaction.prompts': { type: 'open_navigation_target', label: '打开人物互动提示词页', summary: '用户要进入人物互动设置中的提示词页。' },
    'game.npc_interaction.logs': { type: 'open_navigation_target', label: '打开人物互动日志页', summary: '用户要进入人物互动设置中的日志页。' },
    'game.npc_interaction.chronicle_range': { type: 'open_navigation_target', label: '打开人物互动提炼范围', summary: '用户要进入人物互动设置中的提炼范围弹窗。' },
    'settings.api.provider': { type: 'open_navigation_target', label: '打开主 API 设置', summary: '用户要进入主 API 设置页。' },
    'settings.api.task_order': { type: 'open_task_order', label: '打开任务编排', summary: '用户要直接查看任务编排。' },
    'settings.api.task_run': { type: 'open_task_run_settings', label: '打开任务调度', summary: '用户要直接查看任务调度设置。' },
    'settings.memory.prompt_vars': { type: 'open_navigation_target', label: '打开记忆变量说明', summary: '用户要查看记忆系统提示词变量说明。' },
    'settings.memory.manual_merge': { type: 'open_navigation_target', label: '打开记忆手动合并', summary: '用户要进入记忆系统手动合并弹窗。' },
    'settings.world_map.view': { type: 'open_navigation_target', label: '打开世界地图视图', summary: '用户要查看世界地图视图。' },
    'settings.world_map.evolution': { type: 'open_navigation_target', label: '打开世界演化设置', summary: '用户要进入世界演化设置。' },
    'manager.era.list': { type: 'open_era_manager', label: '打开时代表管理', summary: '用户要进入时代表管理页面。' },
    'manager.era.create_pack': { type: 'open_navigation_target', label: '打开创建时代表', summary: '用户要进入创建时代表弹窗。' },
    'manager.era.edit_entry': { type: 'open_navigation_target', label: '打开时代条目编辑', summary: '用户要进入时代条目编辑弹窗。' },
    'manager.era.ai_generate': { type: 'open_navigation_target', label: '打开 AI生成时代', summary: '用户要进入 AI 生成时代弹窗。' },
    'manager.era.delete_confirm': { type: 'open_navigation_target', label: '打开删除时代表确认', summary: '用户要进入删除确认弹窗。' },
    'manager.race.list': { type: 'open_race_manager', label: '打开种族包管理', summary: '用户要进入种族包管理页面。' },
    'manager.race.edit_entry': { type: 'open_navigation_target', label: '打开种族编辑', summary: '用户要进入种族编辑弹窗。' },
    'manager.map.create_pack': { type: 'open_navigation_target', label: '打开创建地图包', summary: '用户要进入创建地图包弹窗。' },
    'manager.map.edit_main_region': { type: 'open_navigation_target', label: '打开主区域编辑', summary: '用户要进入主区域编辑弹窗。' },
    'manager.map.edit_sub_region': { type: 'open_navigation_target', label: '打开子区域编辑', summary: '用户要进入子区域编辑弹窗。' },
    'manager.map.edit_poi': { type: 'open_navigation_target', label: '打开兴趣点编辑', summary: '用户要进入兴趣点编辑弹窗。' },
    'manager.map.ai_generate': { type: 'open_navigation_target', label: '打开 AI生成地图', summary: '用户要进入 AI 生成地图弹窗。' },
    'manager.map.delete_confirm': { type: 'open_navigation_target', label: '打开删除地图包确认', summary: '用户要进入删除地图包确认弹窗。' },
    'manager.race.list': { type: 'open_race_manager', label: '打开种族包管理', summary: '用户要进入种族包管理页面。' },
    'manager.race.edit_entry': { type: 'open_navigation_target', label: '打开种族编辑', summary: '用户要进入种族编辑弹窗。' }
  }

  const matchedTarget = matchedNavigationTargets.find((item) => targetPlanMap[item.id])
  if (matchedTarget) {
    const plan = targetPlanMap[matchedTarget.id]
    const researchNote = createAgentResearchNote('导航注册表命中', `${matchedTarget.label}：${matchedTarget.description}`)
    const action = createAgentAction(plan.type, {
      targetId: matchedTarget.id,
      targetLabel: matchedTarget.label,
      sourceText: text
    }, {
      label: plan.label,
      description: `${plan.summary}（命中目标：${matchedTarget.label}）`
    })

    return {
      taskTitle: plan.label,
      taskSummary: `${plan.summary}（命中目标：${matchedTarget.label}）`,
      researchNotes: [researchNote],
      replyText: `这是一个明确的导航请求，我将直接为你处理“${matchedTarget.label}”。`,
      todos: [
        createAgentTodoItem('识别明确导航目标', 'completed'),
        createAgentTodoItem(plan.label, 'in_progress')
      ],
      actions: [action],
      workSummary: `${plan.summary}（命中目标：${matchedTarget.label}）`
    }
  }

  const directIntents = [
    {
      type: 'open_prompt_viewer',
      keywords: ['提示词页面', '提示词页', '查看提示词', '当前提示词', '运行提示词', 'api提示词', 'prompt page', 'prompt viewer'],
      excludeKeywords: ['预设', '模板', '预设包', '条目', '注入', '设置', '管理'],
      label: '打开提示词查看器',
      summary: '用户要查看当前这局游戏最近生成的运行提示词，不是预设设置。'
    },
    {
      type: 'open_world_map',
      keywords: ['世界地图', '当前地图', '地图页面', '地图界面', 'world map'],
      excludeKeywords: ['地图包', '地图包管理', '资源包', '导入', '编辑'],
      label: '打开世界地图',
      summary: '用户要查看当前存档的世界地图，不是地图包管理。'
    },
    {
      type: 'open_preset_settings',
      keywords: ['预设设置', '预设页面', '预设页', '预设包', '提示词模板', '预设模板', '提示词预设'],
      excludeKeywords: ['当前提示词', '运行提示词', 'api提示词', 'prompt viewer'],
      label: '打开预设设置',
      summary: '用户要进入预设设置页，管理提示词模板与生成参数。'
    },
    {
      type: 'open_map_manager',
      keywords: ['地图包管理', '地图包页面', '地图资源包', '地图包'],
      excludeKeywords: ['世界地图', '当前地图', '地图界面'],
      label: '打开地图包管理',
      summary: '用户要进入地图包管理页，导入、编辑或切换地图包。'
    },
    {
      type: 'open_memory_settings',
      keywords: ['记忆系统', '记忆设置', '记忆面板'],
      label: '打开记忆系统',
      summary: '用户要直接进入记忆系统面板。'
    },
    {
      type: 'open_variable_settings',
      keywords: ['变量系统', '变量设置', '变量面板'],
      label: '打开变量系统',
      summary: '用户要直接进入变量系统面板。'
    },
    {
      type: 'open_image_gen_settings',
      keywords: ['文生图', '生图', '图片生成', '图像生成'],
      label: '打开文生图设置',
      summary: '用户要直接进入文生图设置面板。'
    },
    {
      type: 'open_task_order',
      keywords: ['任务编排', '执行顺序', '调用顺序'],
      label: '打开任务编排',
      summary: '用户要直接查看任务编排。'
    },
    {
      type: 'open_task_run_settings',
      keywords: ['任务调度', '任务运行', '运行设置'],
      label: '打开任务调度',
      summary: '用户要直接查看任务调度设置。'
    }
  ]

  const matchedIntent = directIntents.find((item) => shouldTreatAsDirectNavigationIntent(text, item.keywords, item.excludeKeywords))
  if (!matchedIntent) return null

  const researchNote = createAgentResearchNote('快捷识别', matchedIntent.summary)
  const action = createAgentAction(matchedIntent.type, null, {
    label: matchedIntent.label,
    description: matchedIntent.summary
  })

  return {
    taskTitle: matchedIntent.label,
    taskSummary: matchedIntent.summary,
    researchNotes: [researchNote],
    replyText: `这是一个明确的导航请求，我将直接为你处理“${matchedIntent.label}”。`,
    todos: [
      createAgentTodoItem('识别明确导航目标', 'completed'),
      createAgentTodoItem(matchedIntent.label, 'in_progress')
    ],
    actions: [action],
    workSummary: matchedIntent.summary
  }
}

function shouldAttemptAutoContinuation(runtime = null) {
  const state = runtime && typeof runtime === 'object' ? runtime : {}
  const autoCount = Math.max(0, Math.floor(Number(state.autoContinuationCount) || 0))
  if (autoCount >= AUTO_CONTINUE_ACTION_LIMIT) return false

  const selectedOptionActionType = normalizeAgentActionType(state.selectedOptionSnapshot?.actionType, '')
  const lastExecutedSignature = String(state.lastExecutedActionSignature || '')
  if (selectedOptionActionType && !lastExecutedSignature.startsWith(`${selectedOptionActionType}:`)) {
    return true
  }

  if (getUnfinishedTodos(state.todos).length > 0) {
    return true
  }

  const goalText = normalizeTextContent(state.userGoal)
  const hasMultiStepHint = MULTI_STEP_HINT_REGEX.test(goalText)
  const todoCount = Array.isArray(state.todos) ? state.todos.length : 0
  return hasMultiStepHint || todoCount > 1
}

function toResearchNotes(items = []) {
  return (Array.isArray(items) ? items : [])
    .map((item) => {
      const content = typeof item === 'string' ? item : item?.content
      const title = typeof item === 'object' ? item?.title : ''
      const text = normalizeTextContent(content)
      if (!text) return null
      return createAgentResearchNote(title || '查阅记录', text)
    })
    .filter(Boolean)
}

function toTodoItems(items = []) {
  return (Array.isArray(items) ? items : [])
    .map((item) => {
      if (typeof item === 'string') {
        return createAgentTodoItem(item, 'pending')
      }
      if (!item || typeof item !== 'object') return null
      const content = normalizeTextContent(item.content)
      if (!content) return null
      return createAgentTodoItem(content, item.status || 'pending')
    })
    .filter(Boolean)
}

function toAgentOptions(items = []) {
  return (Array.isArray(items) ? items : [])
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const label = normalizeTextContent(item.label)
      if (!label) return null
      return createAgentOption(label, item.description || '', {
        actionType: item.actionType,
        actionPayload: item.actionPayload,
        value: item.value
      })
    })
    .filter(Boolean)
}

function toAgentActions(items = []) {
  return (Array.isArray(items) ? items : [])
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const type = normalizeTextContent(item.type)
      if (!type) return null
      const definition = getAgentActionDefinition(type)
      return createAgentAction(type, item.payload ?? null, {
        mode: item.mode || definition?.mode,
        label: item.label || definition?.label,
        description: item.description,
        confirmMessage: item.confirmMessage
      })
    })
    .filter(Boolean)
}

function buildOptionPromptMessage(options = []) {
  const optionText = formatOptionsText(options)
  return `我已经整理出可选方案，请先从下面选一项，我再继续为你推进：\n\n${optionText}\n\n你可以直接回复编号，或回复方案名称；如果你想补充新的要求、修改目标，也可以直接输入新的完整需求，我会重新整理方案。`
}

function buildConfirmationPromptMessage(action) {
  const title = action?.label || '执行修改动作'
  const confirmText = action?.confirmMessage || '该操作会修改当前数据或配置，是否确认执行？'
  return `${title}\n\n${confirmText}\n\n请直接回复“确认”或“取消”。`
}

function buildPlanMessage(planningResult) {
  const sections = []

  if (planningResult.replyText) {
    sections.push(planningResult.replyText)
  }

  if (planningResult.researchNotes?.length) {
    sections.push(`【查阅结论】\n${formatResearchNotes(planningResult.researchNotes)}`)
  }

  if (planningResult.todos?.length) {
    sections.push(`【待办清单】\n${formatTodosText(planningResult.todos)}`)
  }

  if (planningResult.options?.length) {
    sections.push(`【可选方案】\n${formatOptionsText(planningResult.options)}`)
  }

  if (planningResult.workSummary) {
    sections.push(`【本轮摘要】\n${planningResult.workSummary}`)
  }

  return sections.filter(Boolean).join('\n\n')
}

export function useAgentAssistant() {
  const store = useAppStore()
  const api = useApi()

  // 浏览器报错桥此前只定义了读取/订阅逻辑，但没有真正初始化，
  // 导致答疑模式右上角始终显示 0 条，运行时上下文里也经常拿不到最近报错。
  ensureBrowserErrorBridge()

  const sending = ref(false)
  const lastError = ref('')
  const streamingPreview = ref('')

  const agentConfig = computed(() => normalizeAgentAssistantConfig(store.globalConfig.agentAssistant))
  const shell = computed(() => agentConfig.value.shell)
  const qaConfig = computed(() => agentConfig.value.qa)
  const taskConfig = computed(() => agentConfig.value.tasks)
  const activeApp = computed(() => shell.value.activeApp)
  const qaSessions = computed(() => qaConfig.value.sessions || [])
  const taskSessions = computed(() => taskConfig.value.sessions || [])
  const activeQaSession = computed(() => getActiveAgentQaSession(agentConfig.value))
  const activeTaskSession = computed(() => getActiveAgentTaskSession(agentConfig.value))
  const qaMessages = computed(() => activeQaSession.value.messages || [])
  const taskMessages = computed(() => activeTaskSession.value.messages || [])
  const runtimeState = computed(() => normalizeAgentRuntimeState(activeTaskSession.value.runtime))
  const recentBrowserErrors = computed(() => {
    const limit = qaConfig.value.browserErrorContextLimit || 3
    return browserErrorEntries.value.slice(0, limit)
  })
  const messages = computed(() => activeApp.value === 'tasks' ? taskMessages.value : qaMessages.value)

  function formatTaskSessionHistoryMessage(message = {}, index = 0) {
    const roleLabel = message?.role === 'assistant' ? '圣女' : '你'
    const kindLabel = normalizeTextContent(message?.kind || '')
    const normalizedText = normalizeTextContent(message?.content || '').replace(/\n+/g, ' ')
    if (!normalizedText) return ''

    const clippedText = normalizedText.length > 180
      ? `${normalizedText.slice(0, 180)}…`
      : normalizedText

    return `${index + 1}. ${roleLabel}${kindLabel ? `（${kindLabel}）` : ''}：${clippedText}`
  }

  function buildTaskWindowContextSummary(options = {}) {
    const sections = []
    const summaryLines = []
    const excludeLatestUserInput = normalizeTextContent(options?.excludeLatestUserInput || '')
    const stageText = normalizeTextContent(runtimeState.value.stage || 'idle')

    if (activeTaskSession.value?.title) {
      summaryLines.push(`- 当前任务窗口：${normalizeTextContent(activeTaskSession.value.title)}`)
    }
    if (stageText) {
      summaryLines.push(`- 上一轮任务阶段：${stageText}`)
    }
    if (runtimeState.value.currentTaskTitle) {
      summaryLines.push(`- 上一轮任务标题：${normalizeTextContent(runtimeState.value.currentTaskTitle)}`)
    }
    if (runtimeState.value.currentTaskSummary) {
      summaryLines.push(`- 上一轮任务摘要：${normalizeTextContent(runtimeState.value.currentTaskSummary)}`)
    }
    if (runtimeState.value.workSummary) {
      summaryLines.push(`- 上一轮工作摘要：${normalizeTextContent(runtimeState.value.workSummary)}`)
    }

    if (summaryLines.length > 0) {
      sections.push(summaryLines.join('\n'))
    }

    const recentResearchNotes = Array.isArray(runtimeState.value.researchNotes)
      ? runtimeState.value.researchNotes.slice(0, 5)
      : []
    const researchText = formatResearchNotes(recentResearchNotes)
    if (researchText) {
      sections.push(`【上一轮查阅记录】\n${researchText}`)
    }

    const recentTodos = Array.isArray(runtimeState.value.todos)
      ? runtimeState.value.todos.slice(0, 8)
      : []
    const todoText = formatTodosText(recentTodos)
    if (todoText) {
      sections.push(`【上一轮待办清单】\n${todoText}`)
    }

    const executionLogText = (Array.isArray(runtimeState.value.executionLogs) ? runtimeState.value.executionLogs : [])
      .slice(-4)
      .map((item, index) => {
        const title = normalizeTextContent(item?.title || '执行记录')
        const detail = normalizeTextContent(item?.detail || '')
        const merged = [title, detail].filter(Boolean).join('：')
        return merged ? `${index + 1}. ${merged}` : ''
      })
      .filter(Boolean)
      .join('\n')
    if (executionLogText) {
      sections.push(`【上一轮执行记录】\n${executionLogText}`)
    }

    let historyMessages = Array.isArray(taskMessages.value) ? [...taskMessages.value] : []
    if (excludeLatestUserInput && historyMessages.length > 0) {
      const latestMessage = historyMessages[historyMessages.length - 1]
      const latestText = normalizeTextContent(latestMessage?.content || '')
      if (latestMessage?.role === 'user' && latestText === excludeLatestUserInput) {
        historyMessages = historyMessages.slice(0, -1)
      }
    }

    const recentMessageLines = historyMessages
      .filter((message) => normalizeTextContent(message?.content || ''))
      .slice(-6)
      .map((message, index) => formatTaskSessionHistoryMessage(message, index))
      .filter(Boolean)

    if (recentMessageLines.length > 0) {
      sections.push(`【当前任务窗口最近对话】\n${recentMessageLines.join('\n')}`)
    }

    return sections.filter(Boolean).join('\n')
  }

  function prepareConfigForPersistence(candidate = {}) {
    const next = {
      ...agentConfig.value,
      ...candidate,
      permissions: {
        ...agentConfig.value.permissions,
        ...(candidate.permissions || {})
      },
      floatingButton: {
        ...agentConfig.value.floatingButton,
        ...(candidate.floatingButton || {})
      },
      shell: {
        ...agentConfig.value.shell,
        ...(candidate.shell || {})
      },
      qa: {
        ...agentConfig.value.qa,
        ...(candidate.qa || {})
      },
      tasks: {
        ...agentConfig.value.tasks,
        ...(candidate.tasks || {}),
        prompts: {
          ...agentConfig.value.tasks.prompts,
          ...(candidate.tasks?.prompts || {})
        }
      }
    }

    // 兼容旧结构：顶层答疑字段写回 qa
    if (candidate.personaPrompt !== undefined) next.qa.personaPrompt = candidate.personaPrompt
    if (candidate.systemPrompt !== undefined) next.qa.systemPrompt = candidate.systemPrompt
    if (candidate.inputPlaceholder !== undefined) next.qa.inputPlaceholder = candidate.inputPlaceholder

    if (candidate.messages !== undefined) {
      const sessions = cloneDeep(next.qa.sessions || [])
      if (sessions.length === 0) {
        sessions.push(createDefaultAgentQaSession('默认答疑'))
      }
      const activeId = next.qa.activeSessionId || sessions[0].id
      const index = sessions.findIndex((item) => item.id === activeId)
      const sessionIndex = index >= 0 ? index : 0
      sessions[sessionIndex] = {
        ...sessions[sessionIndex],
        messages: candidate.messages,
        updatedAt: Date.now(),
        summary: summarizeMessages(candidate.messages, sessions[sessionIndex].summary || '')
      }
      next.qa.sessions = sessions
      next.qa.activeSessionId = sessions[sessionIndex].id
    }

    // 兼容旧结构：顶层 runtime 写回任务会话
    if (candidate.runtime !== undefined) {
      const sessions = cloneDeep(next.tasks.sessions || [])
      if (sessions.length === 0) {
        sessions.push(createDefaultAgentTaskSession('默认任务'))
      }
      const activeId = next.tasks.activeTaskId || sessions[0].id
      const index = sessions.findIndex((item) => item.id === activeId)
      const sessionIndex = index >= 0 ? index : 0
      sessions[sessionIndex] = {
        ...sessions[sessionIndex],
        runtime: candidate.runtime,
        updatedAt: Date.now(),
        summary: normalizeTextContent(candidate.runtime?.currentTaskSummary) || sessions[sessionIndex].summary || ''
      }
      next.tasks.sessions = sessions
      next.tasks.activeTaskId = sessions[sessionIndex].id
    }

    return normalizeAgentAssistantConfig(next)
  }

  function setAgentConfig(nextConfig) {
    store.globalConfig.agentAssistant = prepareConfigForPersistence(nextConfig)
    return store.globalConfig.agentAssistant
  }

  async function persistAgentConfig(nextConfig) {
    setAgentConfig(nextConfig)
    await store.saveGlobalData()
    return store.globalConfig.agentAssistant
  }

  async function patchAgentConfig(patch = {}) {
    return persistAgentConfig(patch)
  }

  async function setActiveApp(tab) {
    return patchAgentConfig({
      shell: { activeApp: tab }
    })
  }

  async function persistQaSection(sectionPatch = {}) {
    return patchAgentConfig({
      qa: {
        ...qaConfig.value,
        ...sectionPatch
      }
    })
  }

  async function persistTaskSection(sectionPatch = {}) {
    return patchAgentConfig({
      tasks: {
        ...taskConfig.value,
        ...sectionPatch,
        prompts: {
          ...taskConfig.value.prompts,
          ...(sectionPatch.prompts || {})
        }
      }
    })
  }

  async function updateQaSessions(mutator, nextActiveId = null) {
    const sessions = cloneDeep(qaSessions.value)
    const mutated = mutator(sessions) || sessions
    const activeSessionId = nextActiveId || qaConfig.value.activeSessionId || mutated[0]?.id || createDefaultAgentQaSession().id
    await persistQaSection({
      sessions: mutated,
      activeSessionId
    })
    return mutated
  }

  async function updateTaskSessions(mutator, nextActiveId = null) {
    const sessions = cloneDeep(taskSessions.value)
    const mutated = mutator(sessions) || sessions
    const activeTaskId = nextActiveId || taskConfig.value.activeTaskId || mutated[0]?.id || createDefaultAgentTaskSession().id
    await persistTaskSection({
      sessions: mutated,
      activeTaskId
    })
    return mutated
  }

  async function activateQaSession(sessionId) {
    const exists = qaSessions.value.some((item) => item.id === sessionId)
    if (!exists) return null
    await persistQaSection({ activeSessionId: sessionId })
    await setActiveApp('qa')
    return sessionId
  }

  async function activateTaskSession(sessionId) {
    const exists = taskSessions.value.some((item) => item.id === sessionId)
    if (!exists) return null
    await persistTaskSection({ activeTaskId: sessionId })
    await setActiveApp('tasks')
    return sessionId
  }

  async function createQaSession(title = '新的答疑会话') {
    const session = createDefaultAgentQaSession(title)
    await updateQaSessions((sessions) => {
      sessions.unshift(session)
      return sessions
    }, session.id)
    await setActiveApp('qa')
    return session
  }

  async function deleteQaSession(sessionId) {
    if (!sessionId) return false

    const wasActive = activeQaSession.value?.id === sessionId

    let nextActiveId = null
    const remainingSessions = qaSessions.value.filter((session) => session.id !== sessionId)
    if (wasActive) {
      if (remainingSessions.length > 0) {
        nextActiveId = remainingSessions[0].id
      }
    } else {
      nextActiveId = activeQaSession.value?.id
    }

    await updateQaSessions((sessions) => {
      return sessions.filter((session) => session.id !== sessionId)
    }, nextActiveId)

    return true
  }

  async function createTaskSession(title = '新的任务') {
    const session = createDefaultAgentTaskSession(title)
    await updateTaskSessions((sessions) => {
      sessions.unshift(session)
      return sessions
    }, session.id)
    await setActiveApp('tasks')
    return session
  }

  async function deleteTaskSession(sessionId) {
    if (!sessionId) return false
    
    // Check if this is the active session before we delete it
    const wasActive = activeTaskSession.value?.id === sessionId
    
    // We need to pass the next active ID explicitly because updateTaskSessions uses mutated[0]?.id if not provided,
    // which would activate the first remaining session (or create a new one if empty)
    let nextActiveId = null
    const remainingSessions = taskSessions.value.filter(s => s.id !== sessionId)
    if (wasActive) {
      if (remainingSessions.length > 0) {
        nextActiveId = remainingSessions[0].id
      }
    } else {
      nextActiveId = activeTaskSession.value?.id // Keep current active if deleting a different one
    }
    
    await updateTaskSessions((sessions) => {
      return sessions.filter((session) => session.id !== sessionId)
    }, nextActiveId)
    
    return true
  }

  async function replaceQaMessages(sessionId = activeQaSession.value.id, nextMessages = []) {
    await updateQaSessions((sessions) => sessions.map((item) => {
      if (item.id !== sessionId) return item
      return {
        ...item,
        messages: nextMessages,
        updatedAt: Date.now(),
        summary: summarizeMessages(nextMessages, item.summary || '')
      }
    }), sessionId)
  }

  async function replaceTaskMessages(sessionId = activeTaskSession.value.id, nextMessages = []) {
    await updateTaskSessions((sessions) => sessions.map((item) => {
      if (item.id !== sessionId) return item
      return {
        ...item,
        messages: nextMessages,
        updatedAt: Date.now(),
        summary: summarizeMessages(nextMessages, item.summary || item.runtime?.currentTaskSummary || '')
      }
    }), sessionId)
  }

  async function patchTaskRuntime(runtimePatch = {}, sessionId = activeTaskSession.value.id) {
    await updateTaskSessions((sessions) => sessions.map((item) => {
      if (item.id !== sessionId) return item
      return {
        ...item,
        runtime: {
          ...normalizeAgentRuntimeState(item.runtime),
          ...runtimePatch,
          lastUpdatedAt: Date.now()
        },
        updatedAt: Date.now(),
        summary: normalizeTextContent(runtimePatch.currentTaskSummary) || item.summary || ''
      }
    }), sessionId)
  }

  async function appendQaMessage(role, content, extra = {}) {
    const text = normalizeTextContent(content)
    if (!text) return null
    const message = createAgentMessage(role, text, extra)
    const nextMessages = [...qaMessages.value, message]
    await replaceQaMessages(activeQaSession.value.id, nextMessages)
    return message
  }

  async function appendTaskMessage(role, content, extra = {}) {
    const text = normalizeTextContent(content)
    if (!text) return null
    const message = createAgentMessage(role, text, extra)
    const nextMessages = [...taskMessages.value, message]
    await replaceTaskMessages(activeTaskSession.value.id, nextMessages)
    return message
  }

  async function appendMessage(role, content, extra = {}) {
    if (activeApp.value === 'tasks') {
      return appendTaskMessage(role, content, extra)
    }
    return appendQaMessage(role, content, extra)
  }

  function setStreamingPreview(nextText = '') {
    streamingPreview.value = normalizeStreamingText(nextText)
  }

  function clearStreamingPreview() {
    streamingPreview.value = ''
  }

  function updateTaskStreamingPreview(rawText, fieldNames = ['replyText', 'taskSummary', 'workSummary']) {
    setStreamingPreview(extractJsonFieldPreview(rawText, fieldNames))
  }

  async function appendExecutionLog(level, title, detail = '') {
    const nextLogs = [
      ...runtimeState.value.executionLogs,
      createAgentExecutionLog(level, title, detail)
    ]
    await patchTaskRuntime({ executionLogs: nextLogs })
    return nextLogs[nextLogs.length - 1]
  }

  async function appendWorkLog(text) {
    const normalized = normalizeTextContent(text)
    if (!normalized) return null
    const nextWorkLog = [
      ...runtimeState.value.workLog,
      createAgentWorkLogEntry(normalized)
    ]
    await patchTaskRuntime({ workLog: nextWorkLog })
    return nextWorkLog[nextWorkLog.length - 1]
  }

  async function clearQaConversation(sessionId = activeQaSession.value.id) {
    const currentSession = qaSessions.value.find((item) => item.id === sessionId) || createDefaultAgentQaSession('默认答疑')
    await replaceQaMessages(sessionId, [
      createAgentMessage('assistant', DEFAULT_AGENT_QA_GREETING, {
        id: 'agent_default_qa_welcome'
      })
    ])
    await updateQaSessions((sessions) => sessions.map((item) => (
      item.id === sessionId
        ? { ...item, title: currentSession.title || item.title, summary: '' }
        : item
    )), sessionId)
  }

  async function clearTaskConversation(sessionId = activeTaskSession.value.id) {
    const currentSession = taskSessions.value.find((item) => item.id === sessionId) || createDefaultAgentTaskSession('默认任务')
    await updateTaskSessions((sessions) => sessions.map((item) => {
      if (item.id !== sessionId) return item
      const fresh = createDefaultAgentTaskSession(item.title || currentSession.title || '默认任务')
      return {
        ...item,
        messages: fresh.messages,
        runtime: fresh.runtime,
        summary: ''
      }
    }), sessionId)
  }

  async function clearConversation() {
    if (activeApp.value === 'tasks') {
      return clearTaskConversation()
    }
    return clearQaConversation()
  }

  async function buildRuntimeContextText(contextMode = 'shared', options = {}) {
    try {
      const promptContext = await store.getPromptContext()
      const saveMeta = store.saves.find((item) => item.id === store.currentSaveId) || null
      const enabledTasks = Array.isArray(store.globalConfig.enabledTasks) ? store.globalConfig.enabledTasks : []
      const executionOrder = Array.isArray(store.globalConfig.executionOrder) ? store.globalConfig.executionOrder : []
      const actionCategoryCatalog = (
        typeof window !== 'undefined' &&
        typeof window.__yishijieAgentGetActionCategoryCatalog === 'function'
      )
        ? window.__yishijieAgentGetActionCategoryCatalog()
        : null
      const currentScreenContent = (
        typeof window !== 'undefined' &&
        typeof window.__yishijieAgentGetCurrentScreenContent === 'function'
      )
        ? window.__yishijieAgentGetCurrentScreenContent()
        : null
      const shouldIncludeBrowserErrors = contextMode === 'qa' && qaConfig.value.browserErrorContextEnabled !== false
      if (shouldIncludeBrowserErrors) {
        ensureBrowserErrorBridge()
      }
      const recentErrors = shouldIncludeBrowserErrors
        ? readRecentBrowserErrors(qaConfig.value.browserErrorContextLimit || 3)
        : []

      const sections = ['【当前游戏上下文】']

      if (saveMeta?.name) {
        sections.push(`- 当前存档：${saveMeta.name}`)
      }
      if (saveMeta?.preview) {
        sections.push(`- 存档概览：${saveMeta.preview}`)
      }
      if (promptContext?.userName) {
        sections.push(`- 当前玩家：${promptContext.userName}`)
      }
      if (promptContext?.userPersona) {
        sections.push(`- 玩家身份：${promptContext.userPersona}`)
      }
      if (promptContext?.characterCard?.scenario) {
        sections.push(`- 世界与场景：${promptContext.characterCard.scenario}`)
      }
      if (promptContext?.mapPackName) {
        sections.push(`- 当前地图：${promptContext.mapPackName}`)
      }

      sections.push(
        `- 变量系统：${store.config?.variableSystem?.enabled ? '已启用' : '未启用'}`,
        `- 世界演化：${store.config?.worldEvolution?.enabled ? '已启用' : '未启用'}`,
        `- 已启用任务：${enabledTasks.length > 0 ? enabledTasks.join('、') : '无'}`,
        `- 当前任务编排：${executionOrder.length > 0 ? JSON.stringify(executionOrder) : '未配置'}`
      )

      if (Array.isArray(actionCategoryCatalog?.categories) && actionCategoryCatalog.categories.length > 0) {
        const categoryLines = actionCategoryCatalog.categories.map((category) => {
          const actionCount = Array.isArray(category.actions) ? category.actions.length : 0
          return `- ${category.label}：${actionCount} 项（${category.description || '无描述'}）`
        }).join('\n')
        sections.push(`【可操作内容分类】\n${categoryLines}`)
      }

      if (currentScreenContent?.summaryText) {
        sections.push(`【当前屏幕可读内容】\n${currentScreenContent.summaryText}`)
      }

      if (contextMode === 'task') {
        const taskWindowContext = buildTaskWindowContextSummary(options)
        if (taskWindowContext) {
          sections.push(`【任务窗口延续上下文】\n${taskWindowContext}`)
        }
      }

      if (shouldIncludeBrowserErrors) {
        if (recentErrors.length > 0) {
          const errorLines = recentErrors.map((entry, index) => formatBrowserErrorContextLine(entry, index)).join('\n')
          sections.push(`【最近浏览器报错】\n${errorLines}\n- 以上内容是前端运行时线索，不一定等于唯一根因。`)
        } else {
          sections.push('【最近浏览器报错】\n- 当前未记录到新的浏览器运行时错误。')
        }
      }

      return sections.join('\n')
    } catch (error) {
      console.warn('[AgentAssistant] 读取运行时上下文失败，将使用简化上下文。', error)
      return '【当前游戏上下文】\n- 未读取到更多上下文，请基于玩家问题给出保守、清晰的回答。'
    }
  }

  async function callAgentJson(messagesPayload, minTokens = 1200, temperature = null, maxRetries = 2, onProgress = null) {
    const resolvedConfig = resolveAgentApiConfig(store, agentConfig.value.apiPresetId)
    const effectiveMaxTokens = Math.max(resolvedConfig.max_tokens || minTokens, minTokens)
    const apiConfig = {
      ...resolvedConfig,
      skipPromptBuild: true,
      max_tokens: effectiveMaxTokens
    }
    // temperature: 仅在调用方显式指定时覆盖，否则跟随主 API 配置
    if (temperature !== null && temperature !== undefined) {
      apiConfig.temperature = temperature
    }

    let lastError = null
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      if (attempt > 0 && typeof onProgress === 'function') {
        onProgress('')
      }

      try {
        const result = await api.callAI(
          apiConfig,
          messagesPayload,
          typeof onProgress === 'function' ? onProgress : null
        )
        const content = result?.content || (typeof result === 'string' ? result : '')
        if (content && content.trim()) {
          return result
        }
        // 空响应，视为可重试
        const resultType = typeof result
        const resultKeys = result && typeof result === 'object' ? Object.keys(result).join(', ') : ''
        const resultPreview = resultType === 'string' ? result.slice(0, 200) : (resultKeys ? `{${resultKeys}}` : String(result))
        lastError = new Error(`API 返回内容为空（实际响应类型: ${resultType}, 摘要: ${resultPreview}）`)
        console.warn(`[AgentAssistant] API 返回内容为空（第 ${attempt + 1} 次, 类型: ${resultType}, 字段: [${resultKeys}]），${attempt < maxRetries ? '将自动重试…' : '已达重试上限。'}`)
      } catch (error) {
        lastError = error
        console.warn(`[AgentAssistant] API 调用失败（第 ${attempt + 1} 次）：${error?.message || '未知错误'}${attempt < maxRetries ? '，将自动重试…' : ''}`)
      }

      if (attempt < maxRetries) {
        // 等待递增间隔后重试
        await new Promise(resolve => setTimeout(resolve, 1500 * (attempt + 1)))
      }
    }

    throw lastError || new Error('API 调用失败且已达重试上限')
  }

  async function sendQaMessage(userInput) {
    const text = normalizeTextContent(userInput)
    if (!text || sending.value) return null

    sending.value = true
    lastError.value = ''
    await setActiveApp('qa')

    const userMessage = createAgentMessage('user', text)
    const draftMessages = [...qaMessages.value, userMessage]
    await replaceQaMessages(activeQaSession.value.id, draftMessages)

    try {
      const runtimeContext = await buildRuntimeContextText('qa')
      const systemInstruction = buildAgentInstruction({
        ...agentConfig.value,
        qa: {
          ...qaConfig.value
        }
      })

      const llmMessages = [
        { role: 'system', content: systemInstruction },
        { role: 'system', content: runtimeContext },
        ...normalizeConversationHistory(draftMessages)
      ]

      clearStreamingPreview()
      const result = await callAgentJson(llmMessages, 800, 0.6, 2, (partialContent) => {
        setStreamingPreview(partialContent)
      })
      const assistantContent = normalizeTextContent(result?.content || result)

      if (!assistantContent) {
        throw new Error('答疑助手未返回有效内容')
      }

      const assistantMessage = createAgentMessage('assistant', assistantContent)
      await replaceQaMessages(activeQaSession.value.id, [...draftMessages, assistantMessage])
      return assistantMessage
    } catch (error) {
      lastError.value = error?.message || '发送失败'
      console.error('[AgentAssistant] 答疑消息发送失败:', error)

      const fallbackMessage = createAgentMessage(
        'assistant',
        `抱歉，圣女暂时无法回应这条答疑请求。\n\n原因：${lastError.value}`
      )
      await replaceQaMessages(activeQaSession.value.id, [...draftMessages, fallbackMessage])
      return fallbackMessage
    } finally {
      sending.value = false
    }
  }

  async function runTaskResearchPhase(userInput, runtimeContext) {
    const prompt = buildResearchPrompt(
      userInput,
      runtimeContext,
      runtimeState.value,
      [
        normalizeTextContent(taskConfig.value.systemPrompt),
        normalizeTextContent(taskConfig.value.prompts.research)
      ].filter(Boolean).join('\n\n')
    )
    clearStreamingPreview()
    const result = await callAgentJson([{ role: 'user', content: prompt }], 900, null, 2, (partialContent) => {
      updateTaskStreamingPreview(partialContent, ['replyText', 'taskSummary', 'taskTitle'])
    })
    const parsed = safeParseAgentJson(result?.content || result, {})

    return {
      taskTitle: normalizeTextContent(parsed.taskTitle) || '代理任务',
      taskSummary: normalizeTextContent(parsed.taskSummary) || normalizeTextContent(userInput),
      researchNotes: toResearchNotes(parsed.notes || []),
      replyText: normalizeTextContent(parsed.replyText) || '我先帮你查阅了一下当前情况，并整理出问题的核心。'
    }
  }

  async function runTaskPlanningPhase(userInput, runtimeContext, researchResult) {
    const prompt = buildPlanningPrompt(
      userInput,
      runtimeContext,
      {
        taskTitle: researchResult.taskTitle,
        taskSummary: researchResult.taskSummary,
        notes: researchResult.researchNotes.map((item) => item.content),
        replyText: researchResult.replyText
      },
      [
        normalizeTextContent(taskConfig.value.systemPrompt),
        normalizeTextContent(taskConfig.value.prompts.planning)
      ].filter(Boolean).join('\n\n')
    )

    clearStreamingPreview()
    const result = await callAgentJson([{ role: 'user', content: prompt }], 1400, null, 2, (partialContent) => {
      updateTaskStreamingPreview(partialContent, ['replyText', 'workSummary', 'taskSummary'])
    })
    const parsed = safeParseAgentJson(result?.content || result, {})

    return {
      replyText: normalizeTextContent(parsed.replyText) || '我已经整理出了接下来的执行方案。',
      todos: toTodoItems(parsed.todos || []),
      options: toAgentOptions(parsed.options || []),
      actions: toAgentActions(parsed.actions || []),
      workSummary: normalizeTextContent(parsed.workSummary) || ''
    }
  }

  async function runTaskActionPhase(userInput, runtimeContext, selectedOption = null, fallbackActions = []) {
    const prompt = buildActionPrompt(
      userInput,
      runtimeContext,
      runtimeState.value,
      selectedOption,
      [
        normalizeTextContent(taskConfig.value.systemPrompt),
        normalizeTextContent(taskConfig.value.prompts.action)
      ].filter(Boolean).join('\n\n')
    )

    clearStreamingPreview()
    const result = await callAgentJson([{ role: 'user', content: prompt }], 1100, null, 2, (partialContent) => {
      updateTaskStreamingPreview(partialContent, ['replyText', 'workSummary', 'taskSummary'])
    })
    const parsed = safeParseAgentJson(result?.content || result, {})

    let actions = toAgentActions(parsed.actions || [])
    if (actions.length === 0 && fallbackActions.length > 0) {
      actions = fallbackActions
    }

    const optionTargetAction = selectedOption?.actionType
      ? createAgentAction(selectedOption.actionType, selectedOption.actionPayload ?? null, {
          label: selectedOption.label,
          description: selectedOption.description,
          confirmMessage: selectedOption.actionType.startsWith('open_')
            ? ''
            : `将根据你选择的方案"${selectedOption.label}"执行修改操作，是否确认继续？`
        })
      : null

    if (optionTargetAction) {
      const targetActionType = normalizeAgentActionType(optionTargetAction.type, '')
      const hasTargetAction = actions.some((item) => (
        normalizeAgentActionType(item?.type, '') === targetActionType
      ))
      if (!hasTargetAction) {
        actions = [...actions, optionTargetAction]
      }
    }

    // 解析模型返回的 nextAction 字段
    let nextAction = null
    if (parsed.nextAction && typeof parsed.nextAction === 'object' && parsed.nextAction.type) {
      const nextActionType = normalizeAgentActionType(parsed.nextAction.type, '')
      if (nextActionType) {
        nextAction = createAgentAction(nextActionType, parsed.nextAction.payload ?? null, {
          mode: parsed.nextAction.mode,
          label: parsed.nextAction.label || getAgentActionDefinition(nextActionType)?.label || '',
          description: parsed.nextAction.description || ''
        })
      }
    }

    return {
      replyText: normalizeTextContent(parsed.replyText) || '',
      actions,
      nextAction,
      workSummary: normalizeTextContent(parsed.workSummary) || runtimeState.value.workSummary || ''
    }
  }

  async function dispatchAction(action) {
    if (!action) {
      return { success: false, message: '缺少可执行动作。' }
    }

    if (typeof window === 'undefined') {
      return { success: false, message: '当前环境不支持执行界面动作。' }
    }

    const normalizedType = normalizeAgentActionType(action?.type)
    const definition = getAgentActionDefinition(normalizedType)
    const runtimeAction = {
      ...action,
      type: normalizedType || action?.type || '',
      mode: action?.mode || definition?.mode || action?.mode,
      label: action?.label || definition?.label || normalizedType || action?.type || ''
    }

    return new Promise((resolve) => {
      let settled = false
      const finish = (payload) => {
        if (settled) return
        settled = true
        resolve(payload && typeof payload === 'object' ? payload : { success: false, message: '动作执行返回格式无效。' })
      }

      const timer = window.setTimeout(() => {
        const screenSnapshot = getAgentScreenSnapshot()

        if (isNavigationActionResolvedByUi(runtimeAction, screenSnapshot)) {
          finish({
            success: true,
            message: `${runtimeAction.label || runtimeAction.type} 已在界面中打开，本次按执行成功处理。`,
            data: {
              resolvedBy: 'ui_snapshot',
              screenTitle: screenSnapshot?.title || '',
              view: screenSnapshot?.view || ''
            }
          })
          return
        }

        finish({
          success: false,
          message: `动作 ${runtimeAction.type || action?.type || 'unknown'} 未在时限内返回桥接回执。`
        })
      }, ACTION_EXECUTION_TIMEOUT)

      const detail = {
        action: runtimeAction,
        resolveAction(payload) {
          window.clearTimeout(timer)
          finish(payload)
        }
      }

      const directExecutor = window.__yishijieAgentExecuteActionBridge
      if (typeof directExecutor === 'function') {
        try {
          const maybePromise = directExecutor({ detail })
          if (maybePromise && typeof maybePromise.then === 'function') {
            maybePromise.catch((error) => {
              window.clearTimeout(timer)
              finish({
                success: false,
                message: error?.message || '直连桥接执行失败。'
              })
            })
          }
        } catch (error) {
          window.clearTimeout(timer)
          finish({
            success: false,
            message: error?.message || '直连桥接执行失败。'
          })
        }
        return
      }

      window.dispatchEvent(new CustomEvent(AGENT_EXECUTE_ACTION_EVENT, { detail }))
    })
  }

  async function completeWorkflow(summaryText = '', extraMessage = '') {
    await patchTaskRuntime({
      stage: 'completed',
      pendingAction: null,
      actionQueue: [],
      options: [],
      workSummary: summaryText || runtimeState.value.workSummary || '',
      choiceDeadlineAt: null,
      defaultOptionId: null,
      selectedOptionSnapshot: null,
      choiceAutoSelected: false,
      lastChoiceSource: '',
      autoContinuationCount: 0,
      lastExecutedActionSignature: '',
      awaitingTodoCheck: false,
      todoCheckFailCount: 0
    })

    if (extraMessage) {
      await appendTaskMessage('assistant', extraMessage, { kind: 'workflow_summary' })
    }
  }

  async function failWorkflow(errorMessage) {
    const text = normalizeTextContent(errorMessage) || '未知错误'
    await patchTaskRuntime({
      stage: 'failed',
      pendingAction: null,
      actionQueue: [],
      options: [],
      choiceDeadlineAt: null,
      defaultOptionId: null,
      selectedOptionSnapshot: null
    })
    await appendExecutionLog('error', '代理执行失败', text)
    await appendTaskMessage('assistant', `抱歉，这次代理执行失败了。\n\n原因：${text}`, { kind: 'workflow_error' })
  }

  async function stagePendingAction(action, remainingQueue = [], assistantPrefix = '') {
    const normalizedPendingAction = createAgentAction(action?.type, action?.payload ?? null, {
      id: action?.id,
      mode: action?.mode,
      label: action?.label,
      description: action?.description,
      confirmMessage: action?.confirmMessage,
      createdAt: action?.createdAt
    })

    const validation = validateAgentModifyAction(normalizedPendingAction)
    if (!validation.valid) {
      const pendingActionType = normalizeAgentActionType(normalizedPendingAction?.type, '')
      const isSnapshotAction = [
        'update_variable_snapshot_layer',
        'patch_variable_snapshot_layer',
        'apply_latest_variable_snapshot_layer'
      ].includes(pendingActionType)
      const replanMessage = isSnapshotAction
        ? '我会基于最近一次读取到的变量快照层列表，重新整理一个带精确 layerId、layerIndex、displayName 或正则定位字段的快照动作。'
        : '我会基于最近一次读取结果，重新整理一个带精确定位字段的修改动作。'
      const replanInstruction = isSnapshotAction
        ? '上一步生成的变量快照动作缺少层定位字段。请结合最近读取到的变量快照层列表，重新生成带 layerId、layerIndex、displayName 或 displayNamePattern / previewPattern / contentPattern 的修改动作。'
        : '上一步生成的修改动作缺少定位字段。请结合最近一次读取结果，重新生成带精确定位字段的修改动作。'

      await appendExecutionLog('warning', '修改动作缺少定位字段', validation.message)
      await patchTaskRuntime({
        stage: 'planning',
        pendingAction: null,
        actionQueue: remainingQueue,
        options: [],
        lastAssistantDecision: validation.message,
        choiceDeadlineAt: null,
        defaultOptionId: null
      })
      await appendTaskMessage(
        'assistant',
        `${assistantPrefix ? `${assistantPrefix}\n\n` : ''}${validation.message}\n\n${replanMessage}`,
        { kind: 'workflow_replan' }
      )
      return attemptAutoContinuation(replanInstruction)
    }

    await patchTaskRuntime({
      stage: 'awaiting_confirmation',
      pendingAction: normalizedPendingAction,
      actionQueue: remainingQueue,
      options: [],
      lastAssistantDecision: assistantPrefix || '',
      choiceDeadlineAt: null,
      defaultOptionId: null
    })

    const confirmationMessage = [
      assistantPrefix,
      buildConfirmationPromptMessage(normalizedPendingAction)
    ].filter(Boolean).join('\n\n')

    await appendTaskMessage('assistant', confirmationMessage, { kind: 'workflow_confirm' })
  }

  async function continueActionQueue(previousActionResultMessage = '') {
    const queue = [...runtimeState.value.actionQueue]
    const nextAction = queue.shift()

    if (!nextAction) {
      // 队列为空时，先检查是否需要进行 todo 完成检查
      if (runtimeState.value.awaitingTodoCheck) {
        // 执行本地 todo 完成检查
        const checkResult = await executeLocalTodoCheck()
        if (checkResult === 'completed') {
          const summaryMessage = previousActionResultMessage || runtimeState.value.workSummary || '本轮代理动作已经执行完成。'
          await completeWorkflow(runtimeState.value.workSummary, summaryMessage)
          return null
        }
        // checkResult === 'incomplete'，继续自动续推
        return attemptAutoContinuation('待办检查发现仍有未完成项，继续推进下一步。')
      }

      // 注入一次 check_todos_completion 检查
      const checkAction = createAgentAction('check_todos_completion', null, {
        label: '检查待办是否全部完成',
        description: '动作队列已清空，自动注入待办完成检查。'
      })
      await patchTaskRuntime({ awaitingTodoCheck: true })
      return executeActionAndContinue(checkAction, [], previousActionResultMessage)
    }

    if (nextAction.mode === 'modify') {
      await stagePendingAction(nextAction, queue, previousActionResultMessage)
      return null
    }

    return executeActionAndContinue(nextAction, queue, previousActionResultMessage)
  }

  async function attemptAutoContinuation(previousActionResultMessage = '') {
    if (!shouldAttemptAutoContinuation(runtimeState.value)) {
      // 即使续推次数达到上限，也不能直接完成——先做一次 todo 检查
      const unfinishedTodos = getUnfinishedTodos(runtimeState.value.todos)
      if (unfinishedTodos.length > 0) {
        await appendExecutionLog(
          'warning',
          '自动续推已达上限但待办未完成',
          `仍有 ${unfinishedTodos.length} 项未完成，任务暂停等待手动介入。`
        )
        await patchTaskRuntime({ stage: 'planning' })
        await appendTaskMessage(
          'assistant',
          '自动续推已达上限，但待办尚未全部完成。如需继续推进，请再发一条消息告诉我。',
          { kind: 'workflow_pending_todos' }
        )
        return null
      }
      return null
    }

    const runtimeContext = await buildRuntimeContextText('task')
    const actionResult = await runTaskActionPhase(
      runtimeState.value.userGoal || previousActionResultMessage,
      runtimeContext,
      runtimeState.value.selectedOptionSnapshot || null,
      []
    )

    await patchTaskRuntime({
      autoContinuationCount: Math.max(0, Math.floor(Number(runtimeState.value.autoContinuationCount) || 0)) + 1,
      workSummary: actionResult.workSummary || runtimeState.value.workSummary
    })

    if (actionResult.replyText) {
      await appendTaskMessage('assistant', actionResult.replyText, { kind: 'workflow_action_plan' })
    }

    // 如果模型返回了 nextAction，追加到动作列表末尾
    let nextActions = [...actionResult.actions]
    if (actionResult.nextAction) {
      nextActions = [...nextActions, actionResult.nextAction]
    }

    const firstAction = nextActions.shift() || null
    if (!firstAction) {
      const unfinishedTodos = getUnfinishedTodos(runtimeState.value.todos)
      const lastExecutedSignature = String(runtimeState.value.lastExecutedActionSignature || '')
      if (unfinishedTodos.length > 0 && !lastExecutedSignature.startsWith('read_current_screen_content:')) {
        const fallbackReadAction = createAgentAction('read_current_screen_content', null, {
          label: '读取当前屏幕内容',
          description: '根据未完成待办读取当前界面，继续识别下一步操作。'
        })
        return executeActionAndContinue(fallbackReadAction, [], '我先继续读取当前界面信息，再推进下一步。')
      }
      // 模型没有返回任何动作也没有 nextAction，视为协议不完整，注入 todo 检查
      const checkAction = createAgentAction('check_todos_completion', null, {
        label: '检查待办是否全部完成',
        description: '模型未返回有效 nextAction，自动注入待办完成检查。'
      })
      return executeActionAndContinue(checkAction, [], '我先检查一下待办完成状态。')
    }

    const nextActionSignature = getActionSignature(firstAction)
    if (nextActionSignature && nextActionSignature === runtimeState.value.lastExecutedActionSignature) {
      await appendExecutionLog('warning', '自动续推已停止', '下一步动作与刚执行的动作重复，已停止继续自动调用。')
      // 重复动作时也注入 todo 检查而不是直接结束
      const checkAction = createAgentAction('check_todos_completion', null, {
        label: '检查待办是否全部完成',
        description: '检测到重复动作，改为检查待办完成状态。'
      })
      return executeActionAndContinue(checkAction, [], '检测到重复动作，我先检查待办完成状态。')
    }

    const continuationPrefix = previousActionResultMessage
      ? `${previousActionResultMessage}\n\n我继续为你推进下一步。`
      : '我继续为你推进下一步。'

    if (firstAction.mode === 'modify') {
      await stagePendingAction(firstAction, nextActions, continuationPrefix)
      return null
    }

    return executeActionAndContinue(firstAction, nextActions, continuationPrefix)
  }

  async function executeLocalTodoCheck() {
    await appendExecutionLog('info', '正在检查待办完成状态', '自动核对 todos 是否全部为 completed。')
    const unfinishedTodos = getUnfinishedTodos(runtimeState.value.todos)
    if (unfinishedTodos.length === 0) {
      await appendExecutionLog('success', '待办全部完成', '所有待办项均已标记为 completed，任务可以收口。')
      await patchTaskRuntime({ awaitingTodoCheck: false, todoCheckFailCount: 0 })
      return 'completed'
    }

    const failCount = Math.max(0, Math.floor(Number(runtimeState.value.todoCheckFailCount) || 0)) + 1
    await appendExecutionLog(
      'warning',
      '待办尚未全部完成',
      `仍有 ${unfinishedTodos.length} 项未完成：${unfinishedTodos.map((item) => item.content).join('；')}（第 ${failCount} 次检查未通过）`
    )
    await patchTaskRuntime({
      awaitingTodoCheck: false,
      todoCheckFailCount: failCount,
      stage: 'planning'
    })
    await appendTaskMessage(
      'assistant',
      '我刚检查了待办列表，当前仍有未完成项，因此不会直接判定任务完成。我会继续围绕剩余待办推进下一步。',
      { kind: 'workflow_pending_todos' }
    )
    return 'incomplete'
  }

  async function executeActionAndContinue(action, remainingQueue = [], prefixMessage = '') {
    const actionType = normalizeAgentActionType(action?.type, '')

    // check_todos_completion 本地执行，不走桥接
    if (actionType === 'check_todos_completion') {
      await patchTaskRuntime({
        stage: 'executing',
        pendingAction: null,
        actionQueue: remainingQueue,
        options: [],
        choiceDeadlineAt: null,
        defaultOptionId: null,
        awaitingTodoCheck: true
      })

      await appendExecutionLog('info', '开始执行：检查待办是否全部完成', '本地核对 todos 状态。')
      await appendWorkLog('开始执行动作：检查待办是否全部完成')

      const checkResult = await executeLocalTodoCheck()
      if (checkResult === 'completed') {
        const summaryMessage = [prefixMessage, '所有待办已完成，任务结束。'].filter(Boolean).join('\n\n')
        await completeWorkflow(runtimeState.value.workSummary, summaryMessage)
        return null
      }

      // 未完成，继续自动续推
      return attemptAutoContinuation('待办检查发现仍有未完成项，继续推进下一步。')
    }

    await patchTaskRuntime({
      stage: 'executing',
      pendingAction: null,
      actionQueue: remainingQueue,
      options: [],
      choiceDeadlineAt: null,
      defaultOptionId: null
    })

    const definition = getAgentActionDefinition(action.type)
    const actionLabel = action.label || definition?.label || action.type

    await appendExecutionLog('info', `开始执行：${actionLabel}`, action.description || '')
    await appendWorkLog(`开始执行动作：${actionLabel}`)

    let result = await dispatchAction(action)

    if (!result?.success && action?.mode === 'navigate') {
      const screenSnapshot = getAgentScreenSnapshot()
      if (isNavigationActionResolvedByUi(action, screenSnapshot)) {
        result = {
          success: true,
          message: `${actionLabel} 已在界面中打开，本次按执行成功处理。`,
          data: {
            resolvedBy: 'post_result_ui_snapshot',
            screenTitle: screenSnapshot?.title || '',
            view: screenSnapshot?.view || ''
          }
        }
      }
    }

    if (!result?.success) {
      await appendExecutionLog('error', `执行失败：${actionLabel}`, result?.message || '未收到成功回执')
      await failWorkflow(result?.message || `${actionLabel} 执行失败`)
      return null
    }

    const successMessage = formatActionResultMessage(action, result) || `${actionLabel} 已执行。`
    await appendExecutionLog('success', `执行成功：${actionLabel}`, successMessage)
    await appendWorkLog(`已完成动作：${actionLabel}`)
    const nextTodos = advanceTodosAfterActionSuccess(action, runtimeState.value.todos)
    await patchTaskRuntime({
      lastExecutedActionSignature: getActionSignature(action),
      todos: nextTodos
    })

    const combinedMessage = [prefixMessage, successMessage].filter(Boolean).join('\n\n')
    return continueActionQueue(combinedMessage)
  }

  async function executeSelectedOption(option, selectionMeta = {}) {
    if (!option || sending.value) return null

    sending.value = true
    lastError.value = ''

    const source = normalizeTextContent(selectionMeta.source || 'user') || 'user'
    const noticeMessage = normalizeTextContent(selectionMeta.noticeMessage || '')
    if (noticeMessage) {
      await appendTaskMessage('assistant', noticeMessage, { kind: 'workflow_choice_auto' })
    }

    try {
      const runtimeContext = await buildRuntimeContextText('task')
      const actionResult = await runTaskActionPhase(runtimeState.value.userGoal || option.label || '', runtimeContext, option)

      await patchTaskRuntime({
        selectedOptionId: option.id,
        selectedOptionSnapshot: option,
        options: runtimeState.value.options,
        workSummary: actionResult.workSummary || runtimeState.value.workSummary,
        choiceDeadlineAt: null,
        defaultOptionId: null,
        choiceAutoSelected: source === 'timeout',
        lastChoiceSource: source,
        autoContinuationCount: 0
      })

      if (actionResult.replyText) {
        await appendTaskMessage('assistant', actionResult.replyText, { kind: 'workflow_action_plan' })
      }

      // 如果模型返回了 nextAction，追加到动作列表末尾
      if (actionResult.nextAction) {
        actionResult.actions.push(actionResult.nextAction)
      }

      if (actionResult.actions.length === 0) {
        // 没有动作也没有 nextAction，注入 todo 检查
        const checkAction = createAgentAction('check_todos_completion', null, {
          label: '检查待办是否全部完成',
          description: '方案选择后模型未返回有效动作，自动注入待办完成检查。'
        })
        return executeActionAndContinue(checkAction, [], noticeMessage || `我已收到你的选择：${option.label}`)
      }

      const nextActions = [...actionResult.actions]
      const firstAction = nextActions.shift()

      const executionPrefix = normalizeTextContent(selectionMeta.executionPrefix) || (
        source === 'timeout'
          ? `已自动采用方案一：${option.label}`
          : `你选择了方案：${option.label}`
      )

      if (firstAction.mode === 'modify') {
        await stagePendingAction(firstAction, nextActions, executionPrefix)
        return null
      }

      return await executeActionAndContinue(firstAction, nextActions, executionPrefix)
    } catch (error) {
      lastError.value = error?.message || '发送失败'
      console.error('[AgentAssistant] 方案选择处理失败:', error)
      await failWorkflow(lastError.value)
      return null
    } finally {
      sending.value = false
    }
  }

  async function handleChoiceInput(userInput) {
    const text = normalizeTextContent(userInput)
    const userMessage = createAgentMessage('user', text)
    const draftMessages = [...taskMessages.value, userMessage]
    await replaceTaskMessages(activeTaskSession.value.id, draftMessages)

    const option = resolveOptionFromInput(text, runtimeState.value.options)
    if (!option) {
      await appendTaskMessage('assistant', '我收到了你的新补充要求，这次不再强制沿用上一轮可选方案。我会基于你刚才这句话重新整理任务计划。', {
        kind: 'workflow_replan'
      })
      return startTaskWorkflow(text, { skipUserMessageAppend: true })
    }

    return executeSelectedOption(option, { source: 'user' })
  }

  async function autoSelectDefaultOption() {
    if (runtimeState.value.stage !== 'awaiting_choice' || runtimeState.value.options.length === 0 || sending.value) {
      return null
    }

    const option = runtimeState.value.options.find((item) => item.id === runtimeState.value.defaultOptionId)
      || runtimeState.value.options[0]

    if (!option) {
      return null
    }

    return executeSelectedOption(option, {
      source: 'timeout',
      noticeMessage: `60 秒内未收到你的选择，已自动采用方案一：${option.label}。`,
      executionPrefix: `已自动采用方案一：${option.label}`
    })
  }

  async function handleConfirmationInput(userInput) {
    const text = normalizeTextContent(userInput)
    const userMessage = createAgentMessage('user', text)
    const draftMessages = [...taskMessages.value, userMessage]
    await replaceTaskMessages(activeTaskSession.value.id, draftMessages)

    if (isNegativeConfirmation(text)) {
      await patchTaskRuntime({
        stage: 'completed',
        pendingAction: null,
        actionQueue: [],
        options: [],
        selectedOptionSnapshot: null,
        lastAssistantDecision: '用户取消了修改动作'
      })
      await appendExecutionLog('warning', '用户取消执行', runtimeState.value.pendingAction?.label || '')
      await appendTaskMessage('assistant', '好的，这次我先不执行修改动作。如需继续，请再告诉我。', {
        kind: 'workflow_cancelled'
      })
      return null
    }

    if (!isPositiveConfirmation(text)) {
      if (shouldTreatConfirmationInputAsReplan(text)) {
        await patchTaskRuntime({
          stage: 'planning',
          pendingAction: null,
          actionQueue: [],
          options: [],
          lastAssistantDecision: '用户在确认阶段补充了新的修改说明，转为重新规划',
          choiceDeadlineAt: null,
          defaultOptionId: null
        })
        await appendTaskMessage(
          'assistant',
          '我收到了你对这次修改动作的补充说明，这次不再直接沿用上一条待确认动作。我会基于你刚才这句话重新整理更准确的修改方案。',
          { kind: 'workflow_replan' }
        )
        return startTaskWorkflow(text, { skipUserMessageAppend: true })
      }

      await appendTaskMessage('assistant', '为了避免误操作，请直接回复“确认”或“取消”；如果你想补充新的修改范围、目标条目或索引，也可以直接把补充内容完整发给我，我会重新整理动作。', {
        kind: 'workflow_confirm_retry'
      })
      return null
    }

    const pendingAction = runtimeState.value.pendingAction
    const remainingQueue = [...runtimeState.value.actionQueue]
    if (!pendingAction) {
      await appendTaskMessage('assistant', '当前没有待确认的动作。', { kind: 'workflow_confirm_empty' })
      return null
    }

    const rebuiltPendingAction = createAgentAction(pendingAction.type, pendingAction.payload ?? null, {
      id: pendingAction.id,
      mode: pendingAction.mode,
      label: pendingAction.label,
      description: pendingAction.description,
      confirmMessage: pendingAction.confirmMessage,
      createdAt: pendingAction.createdAt
    })

    const validation = validateAgentModifyAction(rebuiltPendingAction)
    if (!validation.valid) {
      await appendExecutionLog('warning', '待确认修改动作无效', validation.message)
      await patchTaskRuntime({
        stage: 'planning',
        pendingAction: null,
        actionQueue: remainingQueue,
        options: [],
        lastAssistantDecision: validation.message,
        choiceDeadlineAt: null,
        defaultOptionId: null
      })
      await appendTaskMessage(
        'assistant',
        `${validation.message}\n\n我会基于最近读取到的世界书条目列表重新整理动作，不会继续执行这条缺少定位字段的旧修改。`,
        { kind: 'workflow_replan' }
      )
      return attemptAutoContinuation('待确认的世界书修改动作缺少必要的条目定位字段。请重新生成带 entryIndex / entryName 的修改动作。')
    }

    await patchTaskRuntime({
      pendingAction: rebuiltPendingAction
    })

    return executeActionAndContinue(rebuiltPendingAction, remainingQueue, '好的，我现在开始执行你刚确认的修改。')
  }

  async function startTaskWorkflow(userInput, options = {}) {
    const text = normalizeTextContent(userInput)
    const skipUserMessageAppend = options.skipUserMessageAppend === true
    let draftMessages = [...taskMessages.value]

    if (!skipUserMessageAppend) {
      const userMessage = createAgentMessage('user', text)
      draftMessages = [...taskMessages.value, userMessage]
      await replaceTaskMessages(activeTaskSession.value.id, draftMessages)
    }

    sending.value = true
    lastError.value = ''
    await setActiveApp('tasks')

    const runtimeContext = await buildRuntimeContextText('task', {
      excludeLatestUserInput: text
    })
    await patchTaskRuntime({
      sessionId: runtimeState.value.sessionId || createDefaultAgentTaskSession().runtime.sessionId,
      stage: 'researching',
      userGoal: text,
      currentTaskTitle: '',
      currentTaskSummary: '',
      selectedOptionId: null,
      selectedOptionSnapshot: null,
      researchNotes: [],
      todos: [],
      options: [],
      pendingAction: null,
      actionQueue: [],
      executionLogs: [],
      workLog: [],
      workSummary: '',
      lastAssistantDecision: '',
      choiceDeadlineAt: null,
      defaultOptionId: null,
      choiceAutoSelected: false,
      lastChoiceSource: '',
      autoContinuationCount: 0,
      lastExecutedActionSignature: '',
      awaitingTodoCheck: false,
      todoCheckFailCount: 0
    })

    await appendExecutionLog('info', '开始查阅用户请求', text)
    await appendWorkLog(`收到新任务：${text}`)

    try {
      // 直接导航快捷通道已禁用：所有任务统一走 AI 交互思考流程，
      // 不再根据关键词匹配自动跳转页面。导航动作仍然可用，
      // 但必须由 AI 规划阶段产出后才能执行。

      const researchResult = await runTaskResearchPhase(text, runtimeContext)

      await patchTaskRuntime({
        stage: 'planning',
        currentTaskTitle: researchResult.taskTitle,
        currentTaskSummary: researchResult.taskSummary,
        researchNotes: researchResult.researchNotes,
        lastAssistantDecision: researchResult.replyText
      })

      await appendExecutionLog('success', '完成查阅阶段', researchResult.taskSummary)

      const planningResult = await runTaskPlanningPhase(text, runtimeContext, researchResult)

      const nextTodos = planningResult.todos.length > 0
        ? planningResult.todos
        : [
            createAgentTodoItem('完成查阅与整理', 'completed'),
            createAgentTodoItem('等待玩家下一步选择', planningResult.options.length ? 'pending' : 'completed')
          ]

      await patchTaskRuntime({
        currentTaskTitle: researchResult.taskTitle,
        currentTaskSummary: researchResult.taskSummary,
        researchNotes: researchResult.researchNotes,
        todos: nextTodos,
        options: planningResult.options,
        actionQueue: planningResult.actions,
        workSummary: planningResult.workSummary,
        lastAssistantDecision: planningResult.replyText
      })

      const basePlanMessage = buildPlanMessage({
        replyText: planningResult.replyText,
        researchNotes: researchResult.researchNotes,
        todos: nextTodos,
        options: planningResult.options,
        workSummary: planningResult.workSummary
      })

      await appendTaskMessage('assistant', basePlanMessage, { kind: 'workflow_plan' })

      if (planningResult.options.length > 0) {
        await patchTaskRuntime({
          stage: 'awaiting_choice',
          choiceDeadlineAt: Date.now() + DEFAULT_OPTION_TIMEOUT_MS,
          defaultOptionId: planningResult.options[0]?.id || null,
          choiceAutoSelected: false,
          lastChoiceSource: ''
        })
        await appendTaskMessage('assistant', buildOptionPromptMessage(planningResult.options), {
          kind: 'workflow_options'
        })
        return null
      }

      const actionResult = await runTaskActionPhase(text, runtimeContext, null, planningResult.actions)
      if (actionResult.replyText) {
        await appendTaskMessage('assistant', actionResult.replyText, { kind: 'workflow_action_plan' })
      }
      await patchTaskRuntime({
        workSummary: actionResult.workSummary || planningResult.workSummary
      })

      // 如果模型返回了 nextAction，追加到动作列表末尾
      const nextActions = [...actionResult.actions]
      if (actionResult.nextAction) {
        nextActions.push(actionResult.nextAction)
      }

      const firstAction = nextActions.shift() || null

      if (!firstAction) {
        // 没有动作时注入 todo 检查
        const checkAction = createAgentAction('check_todos_completion', null, {
          label: '检查待办是否全部完成',
          description: '动作阶段无可执行动作，自动注入待办完成检查。'
        })
        return executeActionAndContinue(checkAction, nextActions, '当前没有待执行动作，我先检查待办完成状态。')
      }

      if (firstAction.mode === 'modify') {
        await stagePendingAction(firstAction, nextActions, '我已经整理好下一步修改动作。')
        return null
      }

      return executeActionAndContinue(firstAction, nextActions, '我先帮你执行一个导航动作。')
    } catch (error) {
      lastError.value = error?.message || '发送失败'
      console.error('[AgentAssistant] 代理工作流失败:', error)
      await failWorkflow(lastError.value)
      return null
    } finally {
      sending.value = false
    }
  }

  async function sendMessage(userInput) {
    const text = normalizeTextContent(userInput)
    if (!text || sending.value) return null

    if (activeApp.value === 'qa') {
      return sendQaMessage(text)
    }

    const stage = runtimeState.value.stage
    if (stage === 'awaiting_choice' && runtimeState.value.options.length > 0) {
      return handleChoiceInput(text)
    }

    if (stage === 'awaiting_confirmation' && runtimeState.value.pendingAction) {
      return handleConfirmationInput(text)
    }

    return startTaskWorkflow(text)
  }

  return {
    agentConfig,
    shell,
    qaConfig,
    taskConfig,
    activeApp,
    qaSessions,
    taskSessions,
    activeQaSession,
    activeTaskSession,
    qaMessages,
    taskMessages,
    messages,
    runtimeState,
    recentBrowserErrors,
    sending,
    lastError,
    streamingPreview,
    setAgentConfig,
    persistAgentConfig,
    patchAgentConfig,
    setActiveApp,
    createQaSession,
    activateQaSession,
    deleteQaSession,
    createTaskSession,
    activateTaskSession,
    deleteTaskSession,
    clearConversation,
    clearQaConversation,
    clearTaskConversation,
    sendQaMessage,
    sendMessage,
    handleChoiceInput,
    handleConfirmationInput,
    autoSelectDefaultOption
  }
}