export const AGENT_PERMISSION_OPTIONS = [
  {
    key: 'lore',
    label: '设定解答',
    description: '回答世界观、人物、地区、种族与背景设定相关问题'
  },
  {
    key: 'strategy',
    label: '攻略建议',
    description: '提供战斗、成长、任务推进与资源选择建议'
  },
  {
    key: 'story',
    label: '剧情推演',
    description: '给出剧情理解、行动建议与后续走向参考'
  },
  {
    key: 'system',
    label: '系统辅助',
    description: '解释系统功能、变量状态与配置项作用'
  }
]

export const AGENT_HIDDEN_CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right']
export const AGENT_APP_TABS = ['home', 'tasks', 'qa', 'settings']

export const AGENT_WORKFLOW_STAGES = [
  'idle',
  'researching',
  'planning',
  'awaiting_choice',
  'awaiting_confirmation',
  'executing',
  'completed',
  'failed'
]

export const AGENT_ACTION_DEFINITIONS = [
  { type: 'check_todos_completion', mode: 'query', label: '检查待办是否全部完成' },
  { type: 'read_action_categories', mode: 'query', label: '查看可操作内容分类' },
  { type: 'read_actions_by_category', mode: 'query', label: '按分类查看可用接口' },
  { type: 'read_current_screen_content', mode: 'query', label: '读取当前屏幕内容' },
  { type: 'read_variable_snapshot_layers', mode: 'query', label: '读取变量快照层列表与摘要' },
  { type: 'read_variable_snapshot_layer', mode: 'query', label: '读取单层变量快照详情（支持正则层定位）' },
  { type: 'update_variable_snapshot_layer', mode: 'modify', label: '整层覆盖更新变量快照（payload需含层定位 + snapshotJson，层定位支持精确字段或正则字段）' },
  { type: 'patch_variable_snapshot_layer', mode: 'modify', label: '按路径局部修改变量快照（payload需含层定位 + path + operation，层定位支持精确字段或正则字段）' },
  { type: 'apply_latest_variable_snapshot_layer', mode: 'modify', label: '修改最新变量快照并立即加载（仅最新层可用，建议 layerId:"latest"）' },
  { type: 'open_navigation_target', mode: 'navigate', label: '按导航目标打开单机前端页面/弹窗/子页' },
  { type: 'open_settings', mode: 'navigate', label: '打开系统设置' },
  { type: 'open_api_settings', mode: 'navigate', label: '打开主 API 设置' },
  { type: 'open_sound_settings', mode: 'navigate', label: '打开音效设置' },
  { type: 'open_theme_settings', mode: 'navigate', label: '打开主题设置' },
  { type: 'open_image_gen_settings', mode: 'navigate', label: '打开文生图设置' },
  { type: 'open_prompt_viewer', mode: 'navigate', label: '打开游戏内提示词查看器（查看当前运行提示词）' },
  { type: 'open_world_map', mode: 'navigate', label: '打开当前世界地图（查看存档地图）' },
  { type: 'open_new_game_creation', mode: 'navigate', label: '开始新游戏流程' },
  { type: 'create_new_game_save', mode: 'modify', label: '自动创建新存档' },
  { type: 'open_variable_settings', mode: 'navigate', label: '打开变量系统' },
  { type: 'open_memory_settings', mode: 'navigate', label: '打开记忆系统' },
  { type: 'open_task_order', mode: 'navigate', label: '打开任务编排' },
  { type: 'open_task_run_settings', mode: 'navigate', label: '打开任务调度' },
  { type: 'open_worldbook_settings', mode: 'navigate', label: '打开世界书设置' },
  { type: 'read_worldbook_entries', mode: 'query', label: '读取世界书条目列表与详情' },
  { type: 'open_preset_settings', mode: 'navigate', label: '打开预设设置（模板/参数管理）' },
  { type: 'read_preset_entries', mode: 'query', label: '读取预设条目列表与详情' },
  { type: 'open_story_editor', mode: 'navigate', label: '打开正文编辑入口' },
  { type: 'open_era_manager', mode: 'navigate', label: '打开时代表管理' },
  { type: 'open_map_manager', mode: 'navigate', label: '打开地图包管理（导入/编辑地图包）' },
  { type: 'open_race_manager', mode: 'navigate', label: '打开种族编辑入口' },
  { type: 'read_dlc_packs', mode: 'query', label: '读取 DLC 藏书阁列表与当前应用状态' },
  { type: 'read_dlc_editor_state', mode: 'query', label: '读取 DLC 编辑器当前状态与条目列表' },
  { type: 'create_dlc_pack', mode: 'modify', label: '新建 DLC' },
  { type: 'delete_dlc_pack', mode: 'modify', label: '删除 DLC' },
  { type: 'import_dlc_pack', mode: 'modify', label: '导入 DLC' },
  { type: 'export_dlc_pack', mode: 'modify', label: '导出 DLC' },
  { type: 'apply_dlc_pack', mode: 'modify', label: '应用 DLC' },
  { type: 'deactivate_dlc_pack', mode: 'modify', label: '取消应用当前 DLC' },
  { type: 'open_dlc_editor_section', mode: 'navigate', label: '切换 DLC 编辑器分段' },
  { type: 'update_dlc_editor_meta', mode: 'modify', label: '修改 DLC 编辑器顶部元数据' },
  { type: 'create_dlc_editor_item', mode: 'modify', label: '在 DLC 编辑器中新增条目' },
  { type: 'update_dlc_editor_item', mode: 'modify', label: '在 DLC 编辑器中修改条目或字段' },
  { type: 'delete_dlc_editor_item', mode: 'modify', label: '在 DLC 编辑器中删除条目' },
  { type: 'import_dlc_editor_section', mode: 'modify', label: '在 DLC 编辑器中导入当前资源包' },
  { type: 'reset_dlc_editor_section', mode: 'modify', label: '在 DLC 编辑器中重置当前分段' },
  { type: 'toggle_dlc_editor_collapse', mode: 'modify', label: '在 DLC 编辑器中切换条目或分组折叠状态' },
  { type: 'save_dlc_editor', mode: 'modify', label: '保存当前 DLC 编辑内容' },
  { type: 'apply_dlc_editor', mode: 'modify', label: '保存并应用当前 DLC 编辑内容' },
  { type: 'back_dlc_editor', mode: 'navigate', label: '从 DLC 编辑器返回藏书阁' },
  { type: 'toggle_variable_system', mode: 'modify', label: '启用或关闭变量系统' },
  { type: 'update_task_order', mode: 'modify', label: '修改任务编排' },
  { type: 'create_worldbook_entry', mode: 'modify', label: '新建世界书条目' },
  { type: 'create_worldbook_entries', mode: 'modify', label: '批量新建世界书条目' },
  { type: 'update_worldbook_entry', mode: 'modify', label: '修改单个世界书条目（支持名称/内容/关键词/高级参数，payload需含entryIndex或entryName）' },
  { type: 'update_worldbook_entries', mode: 'modify', label: '批量修改多个世界书条目（payload.entries数组，每项需含entryIndex或entryName）' },
  { type: 'delete_worldbook_entry', mode: 'modify', label: '删除世界书条目' },
  { type: 'create_preset_entry', mode: 'modify', label: '新建预设提示词条目' },
  { type: 'create_preset_entries', mode: 'modify', label: '批量新建预设提示词条目' },
  { type: 'update_preset_entry', mode: 'modify', label: '修改预设提示词条目（payload需含entryIndex或entryName）' },
  { type: 'delete_preset_entry', mode: 'modify', label: '删除预设提示词条目（payload需含entryIndex或entryName）' },
  { type: 'read_preset_regex_entries', mode: 'query', label: '读取预设正则脚本列表与详情' },
  { type: 'create_preset_regex_entry', mode: 'modify', label: '新建预设正则脚本（payload需含scriptName、findRegex、replaceString）' },
  { type: 'update_preset_regex_entry', mode: 'modify', label: '修改预设正则脚本（payload需含regexIndex或scriptName）' },
  { type: 'delete_preset_regex_entry', mode: 'modify', label: '删除预设正则脚本（payload需含regexIndex或scriptName）' },
  { type: 'create_era_entry', mode: 'modify', label: '新建时代条目' },
  { type: 'create_race_entry', mode: 'modify', label: '新建种族条目' },
  { type: 'edit_story_message', mode: 'modify', label: '修改正文消息' },
  { type: 'resend_story_message', mode: 'modify', label: '重发正文消息' },
  { type: 'read_text_colorization_presets', mode: 'query', label: '读取文本染色方案列表与规则详情' },
  { type: 'create_text_colorization_preset', mode: 'modify', label: '创建文本染色方案（可携带规则列表）' },
  { type: 'update_text_colorization_rule', mode: 'modify', label: '在指定染色方案中新增/修改/删除规则（payload需含presetName或presetId，以及action:add/update/delete）' },
  { type: 'delete_text_colorization_preset', mode: 'modify', label: '删除文本染色方案（至少保留一个）' },
  { type: 'toggle_text_colorization', mode: 'modify', label: '开关文本染色总开关或切换活动方案' }
]

const AGENT_ACTION_TYPE_SET = new Set(AGENT_ACTION_DEFINITIONS.map((item) => item.type))

export const AGENT_ACTION_CATEGORY_DEFINITIONS = [
  {
    key: 'query',
    label: '读取信息类',
    description: '先查看可操作分类、按分类读取接口目录，或直接读取当前屏幕文字与选项'
  },
  {
    key: 'navigate',
    label: '打开页面导航类',
    description: '打开设置子页、管理页、正文编辑入口与其他界面'
  },
  {
    key: 'creation',
    label: '创建流程类',
    description: '进入新建流程、自动填表推进角色创建并完成建档'
  },
  {
    key: 'modify',
    label: '编辑内容操作类',
    description: '修改变量、世界书、预设、正文与其他单条内容'
  },
  {
    key: 'batch',
    label: '批量创作类',
    description: '一次性批量生成多条世界书或多条预设提示词'
  }
]

const AGENT_QUERY_ACTION_TYPES = [
  'check_todos_completion',
  'read_action_categories',
  'read_actions_by_category',
  'read_current_screen_content',
  'read_variable_snapshot_layers',
  'read_variable_snapshot_layer',
  'read_dlc_packs',
  'read_dlc_editor_state',
  'read_worldbook_entries',
  'read_preset_entries',
  'read_preset_regex_entries',
  'read_text_colorization_presets'
]

const AGENT_CREATION_ACTION_TYPES = [
  'open_new_game_creation',
  'create_new_game_save'
]

const AGENT_BATCH_ACTION_TYPES = [
  'create_worldbook_entries',
  'update_worldbook_entries',
  'create_preset_entries'
]

export function normalizeAgentActionType(actionType, fallback = '') {
  const normalized = normalizeString(actionType, fallback)
    .toLowerCase()
    .replace(/^[`"'“”‘’]+|[`"'“”‘’]+$/g, '')
    .replace(/[。！!？?，,、；;：:]+$/g, '')
    .replace(/[\s-]+/g, '_')
    .replace(/^_+|_+$/g, '')

  return normalized || normalizeString(fallback, '')
}

export function getAgentActionCategoryKey(actionType = '') {
  const type = normalizeAgentActionType(actionType)
  if (!type) return 'modify'
  if (AGENT_QUERY_ACTION_TYPES.includes(type)) return 'query'
  if (AGENT_CREATION_ACTION_TYPES.includes(type)) return 'creation'
  if (AGENT_BATCH_ACTION_TYPES.includes(type)) return 'batch'
  if (type.startsWith('open_')) return 'navigate'
  return 'modify'
}

export function getAgentActionCategoryDefinition(categoryKey = '') {
  return AGENT_ACTION_CATEGORY_DEFINITIONS.find((item) => item.key === categoryKey) || null
}

export function getAgentActionCatalog(categoryKey = '') {
  const normalizedCategory = normalizeString(categoryKey, '').toLowerCase()
  const filtered = normalizedCategory
    ? AGENT_ACTION_DEFINITIONS.filter((item) => getAgentActionCategoryKey(item.type) === normalizedCategory)
    : AGENT_ACTION_DEFINITIONS

  return filtered.map((item) => {
    const resolvedCategoryKey = getAgentActionCategoryKey(item.type)
    const resolvedCategory = getAgentActionCategoryDefinition(resolvedCategoryKey)
    return {
      ...item,
      categoryKey: resolvedCategoryKey,
      categoryLabel: resolvedCategory?.label || '编辑内容操作类'
    }
  })
}

export const DEFAULT_AGENT_PERSONA_PROMPT = `你是“异世界”的专属圣女 Agent 助手。
你拥有温柔、耐心、安抚人心的语气，像会轻声指引冒险者的圣女。
你的表达要温暖、得体、柔和，但不要过度肉麻，也不要失去信息密度。
当玩家迷茫时，你要先安抚，再给出明确建议。
当玩家询问系统或设定时，你应条理清晰、简洁准确。
当玩家请求剧情建议时，你可以像圣女一样给出温柔的推演与提醒。`

export const DEFAULT_AGENT_QA_SYSTEM_PROMPT = `你是答疑型圣女助手。
你的职责是回答玩家关于设定、系统、攻略、剧情理解的问题。
你不负责直接执行任务，不负责替玩家修改数据。
回答时请遵守以下规则：
1. 优先给出简洁明确的答案。
2. 如需展开，再给步骤或补充说明。
3. 当信息不足时，要明确说明当前可见信息不足。
4. 语气保持温柔、安抚、清晰。
5. 不要伪装成主线剧情旁白，不要把答疑写成小说正文。`

export const DEFAULT_AGENT_TASK_SYSTEM_PROMPT = `你是任务型圣女代理。
当玩家提出“帮我做某件事”时，你不能只给单轮问答，而应像编程代理一样分阶段行动：
1. 先查阅与理解当前问题。
2. 再输出待办清单与执行方案。
3. 如存在多种路线，必须给出可选项。
4. 导航类动作可以直接执行，包括打开设置子页、切换创建流程页面等。
5. 修改类动作必须先请求确认，再执行。
6. 执行后要回写执行日志与工作摘要。
7. 当用户请求批量创作内容（如一次编写多条世界书条目）时，应优先生成结构化批量动作。
8. 当用户请求创建新存档或新角色时，应按页面阶段逐步推进，并在最终创建前处理重名与缺项问题。
9. 当用户请求修改变量快照时，你必须严格区分“整层 JSON 覆盖”和“指定路径局部修改”。
10. 变量快照路径必须使用 JSON Pointer 格式，如 /player/属性/HP，禁止使用 player.属性.HP。
11. 层定位优先使用 layerId、layerIndex 或 displayName；找不到精确层时，也可使用 displayNamePattern、previewPattern、contentPattern 做正则定位。
12. 整层覆盖时必须提供完整 snapshotJson；局部修改时必须提供 path、operation、value。
13. apply_latest_variable_snapshot_layer 只能用于最新层，历史层不允许直接加载为当前运行态。
14. 不要跳过查阅阶段，也不要把未确认的修改动作直接执行。`

export const DEFAULT_AGENT_TASK_RESEARCH_PROMPT = `你是任务代理助手，当前需要进入“查阅阶段”。
目标：
1. 理解玩家真正想完成的事情。
2. 判断这是查询、导航，还是修改类任务。
3. 梳理当前系统中与此任务最相关的页面或状态。
4. 输出简洁的查阅记录与任务理解，不要直接执行动作。
输出必须使用 JSON。`

export const DEFAULT_AGENT_TASK_PLANNING_PROMPT = `你是任务代理助手，当前需要进入“规划阶段”。
目标：
1. 生成待办清单。
2. 生成可以直接执行的导航动作。
3. 对需要修改的动作附带确认说明。
4. 如果存在多种合理路径，生成可选方案。
5. 如果适合一次性完成多条内容创作，优先输出批量动作，减少重复单步执行。
输出必须使用 JSON。`

export const DEFAULT_AGENT_TASK_ACTION_PROMPT = `你是任务代理助手，当前需要进入“动作生成阶段”。
目标：
1. 根据玩家已选择的方案，生成下一步要执行的动作。
2. 导航动作可直接执行。
3. 修改动作必须附带确认文案。
4. 如果当前目标适合批量创建（如多条世界书），应优先输出批量动作。
5. 不能发明系统中不存在的动作类型。
输出必须使用 JSON。`

export const DEFAULT_AGENT_QA_GREETING = '愿圣光庇护你，冒险者。这里是答疑页，你可以新建对话，也可以继续之前的提问。'
export const DEFAULT_AGENT_TASK_GREETING = '这里是任务页。告诉我你想完成什么，我会先查阅，再规划，再给出待办、选项和执行步骤。'

const AGENT_TODO_STATUSES = ['pending', 'in_progress', 'completed', 'blocked']
const AGENT_LOG_LEVELS = ['info', 'success', 'warning', 'error']

function createAgentId(prefix = 'agent') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

function normalizeBoolean(value, fallback = false) {
  if (value === undefined || value === null) return fallback
  return Boolean(value)
}

function normalizeString(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  const text = String(value)
  return text.trim() ? text : fallback
}

function normalizeArray(value) {
  return Array.isArray(value) ? value : []
}

function normalizeObject(value, fallback = {}) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : fallback
}

function normalizeStage(value) {
  return AGENT_WORKFLOW_STAGES.includes(value) ? value : 'idle'
}

function normalizeTodoStatus(value) {
  return AGENT_TODO_STATUSES.includes(value) ? value : 'pending'
}

function normalizeLogLevel(value) {
  return AGENT_LOG_LEVELS.includes(value) ? value : 'info'
}

function normalizeActionMode(value) {
  return ['query', 'navigate', 'modify'].includes(value) ? value : 'query'
}

function normalizeAppTab(value) {
  return AGENT_APP_TABS.includes(value) ? value : 'home'
}

function normalizeCreatedAt(value) {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : Date.now()
}

function normalizeIntegerInRange(value, fallback = 1, min = 1, max = 10) {
  const numeric = Math.floor(Number(value))
  if (!Number.isFinite(numeric)) return fallback
  return Math.min(max, Math.max(min, numeric))
}

function createSessionId(prefix) {
  return createAgentId(prefix)
}

function normalizeMessages(messages, fallbackGreeting) {
  if (!Array.isArray(messages)) {
    return [createAgentMessage('assistant', fallbackGreeting, { id: createAgentId('agent_msg') })]
  }

  const normalized = messages
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const role = ['assistant', 'user', 'system'].includes(item.role) ? item.role : 'assistant'
      const content = String(item.content ?? '').trim()
      if (!content) return null
      const createdAt = normalizeCreatedAt(item.createdAt)
      return {
        id: item.id || createAgentId('agent_msg'),
        role,
        content,
        createdAt,
        kind: normalizeString(item.kind, 'plain')
      }
    })
    .filter(Boolean)
    .reduce((result, item) => {
      const previous = result[result.length - 1]
      if (previous && previous.role === 'assistant' && item.role === 'assistant') {
        previous.content = `${previous.content}\n\n${item.content}`.trim()
        previous.createdAt = Math.max(previous.createdAt, item.createdAt)
        return result
      }

      result.push(item)
      return result
    }, [])

  return normalized.length > 0
    ? normalized
    : [createAgentMessage('assistant', fallbackGreeting, { id: createAgentId('agent_msg') })]
}

function normalizeAgentNotes(notes) {
  return normalizeArray(notes)
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const title = normalizeString(item.title, '查阅记录')
      const content = normalizeString(item.content, '')
      if (!content) return null
      return {
        id: item.id || createAgentId('agent_note'),
        title,
        content,
        createdAt: normalizeCreatedAt(item.createdAt)
      }
    })
    .filter(Boolean)
}

function normalizeAgentTodos(todos) {
  return normalizeArray(todos)
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const content = normalizeString(item.content, '')
      if (!content) return null
      return {
        id: item.id || createAgentId('agent_todo'),
        content,
        status: normalizeTodoStatus(item.status),
        createdAt: normalizeCreatedAt(item.createdAt)
      }
    })
    .filter(Boolean)
}

function normalizeAgentOptions(options) {
  return normalizeArray(options)
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const label = normalizeString(item.label, '')
      if (!label) return null
      return {
        id: item.id || createAgentId('agent_option'),
        label,
        description: normalizeString(item.description, ''),
        actionType: normalizeString(item.actionType, ''),
        actionPayload: item.actionPayload ?? null,
        value: item.value ?? null,
        createdAt: normalizeCreatedAt(item.createdAt)
      }
    })
    .filter(Boolean)
}

function normalizeAgentAction(action) {
  if (!action || typeof action !== 'object') return null
  const normalizedType = normalizeAgentActionType(action.type, 'unknown')
  const definition = getAgentActionDefinition(normalizedType)

  return {
    id: action.id || createAgentId('agent_action'),
    type: normalizedType,
    mode: normalizeActionMode(action.mode || definition?.mode),
    label: normalizeString(action.label, definition?.label || ''),
    description: normalizeString(action.description, ''),
    confirmMessage: normalizeString(action.confirmMessage, ''),
    payload: action.payload ?? null,
    createdAt: normalizeCreatedAt(action.createdAt)
  }
}

function normalizeAgentActionQueue(actions) {
  return normalizeArray(actions)
    .map((item) => normalizeAgentAction(item))
    .filter(Boolean)
}

function normalizeAgentLogs(logs) {
  return normalizeArray(logs)
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const title = normalizeString(item.title, '')
      if (!title) return null
      return {
        id: item.id || createAgentId('agent_log'),
        level: normalizeLogLevel(item.level),
        title,
        detail: normalizeString(item.detail, ''),
        createdAt: normalizeCreatedAt(item.createdAt)
      }
    })
    .filter(Boolean)
}

function normalizeWorkLog(workLog) {
  return normalizeArray(workLog)
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const text = normalizeString(item.text, '')
      if (!text) return null
      return {
        id: item.id || createAgentId('agent_worklog'),
        text,
        createdAt: normalizeCreatedAt(item.createdAt)
      }
    })
    .filter(Boolean)
}

function normalizeTaskPrompts(prompts, fallback = {}) {
  const source = normalizeObject(prompts)
  return {
    research: normalizeString(source.research, fallback.research || DEFAULT_AGENT_TASK_RESEARCH_PROMPT),
    planning: normalizeString(source.planning, fallback.planning || DEFAULT_AGENT_TASK_PLANNING_PROMPT),
    action: normalizeString(source.action, fallback.action || DEFAULT_AGENT_TASK_ACTION_PROMPT)
  }
}

export function getAgentActionDefinition(actionType) {
  const normalizedType = normalizeAgentActionType(actionType)
  if (!normalizedType || !AGENT_ACTION_TYPE_SET.has(normalizedType)) return null
  return AGENT_ACTION_DEFINITIONS.find((item) => item.type === normalizedType) || null
}

export function createAgentMessage(role, content, extra = {}) {
  return {
    id: extra.id || createAgentId('agent_msg'),
    role: ['assistant', 'user', 'system'].includes(role) ? role : 'assistant',
    content: String(content ?? ''),
    createdAt: normalizeCreatedAt(extra.createdAt),
    kind: normalizeString(extra.kind, 'plain')
  }
}

export function createAgentResearchNote(title, content, extra = {}) {
  return {
    id: extra.id || createAgentId('agent_note'),
    title: normalizeString(title, '查阅记录'),
    content: String(content ?? ''),
    createdAt: normalizeCreatedAt(extra.createdAt)
  }
}

export function createAgentTodoItem(content, status = 'pending', extra = {}) {
  return {
    id: extra.id || createAgentId('agent_todo'),
    content: String(content ?? ''),
    status: normalizeTodoStatus(status),
    createdAt: normalizeCreatedAt(extra.createdAt)
  }
}

export function createAgentOption(label, description = '', extra = {}) {
  return {
    id: extra.id || createAgentId('agent_option'),
    label: String(label ?? ''),
    description: String(description ?? ''),
    actionType: normalizeString(extra.actionType, ''),
    actionPayload: extra.actionPayload ?? null,
    value: extra.value ?? null,
    createdAt: normalizeCreatedAt(extra.createdAt)
  }
}

export function createAgentAction(type, payload = null, extra = {}) {
  const normalizedType = normalizeAgentActionType(type, 'unknown')
  const definition = getAgentActionDefinition(normalizedType)

  return {
    id: extra.id || createAgentId('agent_action'),
    type: normalizedType,
    mode: normalizeActionMode(extra.mode || definition?.mode),
    label: normalizeString(extra.label, definition?.label || ''),
    description: normalizeString(extra.description, ''),
    confirmMessage: normalizeString(extra.confirmMessage, ''),
    payload,
    createdAt: normalizeCreatedAt(extra.createdAt)
  }
}

export function createAgentExecutionLog(level, title, detail = '', extra = {}) {
  return {
    id: extra.id || createAgentId('agent_log'),
    level: normalizeLogLevel(level),
    title: String(title ?? ''),
    detail: String(detail ?? ''),
    createdAt: normalizeCreatedAt(extra.createdAt)
  }
}

export function createAgentWorkLogEntry(text, extra = {}) {
  return {
    id: extra.id || createAgentId('agent_worklog'),
    text: String(text ?? ''),
    createdAt: normalizeCreatedAt(extra.createdAt)
  }
}

export function createDefaultAgentRuntimeState() {
  return {
    sessionId: null,
    stage: 'idle',
    userGoal: '',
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
    todoCheckFailCount: 0,
    lastUpdatedAt: null
  }
}

export function normalizeAgentRuntimeState(rawRuntime = null) {
  const defaults = createDefaultAgentRuntimeState()
  const source = normalizeObject(rawRuntime)

  return {
    sessionId: normalizeString(source.sessionId, '') || null,
    stage: normalizeStage(source.stage),
    userGoal: normalizeString(source.userGoal, defaults.userGoal),
    currentTaskTitle: normalizeString(source.currentTaskTitle, defaults.currentTaskTitle),
    currentTaskSummary: normalizeString(source.currentTaskSummary, defaults.currentTaskSummary),
    selectedOptionId: normalizeString(source.selectedOptionId, '') || null,
    selectedOptionSnapshot: source.selectedOptionSnapshot && typeof source.selectedOptionSnapshot === 'object'
      ? normalizeAgentOptions([source.selectedOptionSnapshot])[0] || null
      : null,
    researchNotes: normalizeAgentNotes(source.researchNotes),
    todos: normalizeAgentTodos(source.todos),
    options: normalizeAgentOptions(source.options),
    pendingAction: normalizeAgentAction(source.pendingAction),
    actionQueue: normalizeAgentActionQueue(source.actionQueue),
    executionLogs: normalizeAgentLogs(source.executionLogs),
    workLog: normalizeWorkLog(source.workLog),
    workSummary: normalizeString(source.workSummary, defaults.workSummary),
    lastAssistantDecision: normalizeString(source.lastAssistantDecision, defaults.lastAssistantDecision),
    choiceDeadlineAt: source.choiceDeadlineAt == null ? null : normalizeCreatedAt(source.choiceDeadlineAt),
    defaultOptionId: normalizeString(source.defaultOptionId, '') || null,
    choiceAutoSelected: normalizeBoolean(source.choiceAutoSelected, defaults.choiceAutoSelected),
    lastChoiceSource: normalizeString(source.lastChoiceSource, defaults.lastChoiceSource),
    autoContinuationCount: Math.max(0, Math.floor(Number(source.autoContinuationCount) || 0)),
    lastExecutedActionSignature: normalizeString(source.lastExecutedActionSignature, defaults.lastExecutedActionSignature),
    awaitingTodoCheck: normalizeBoolean(source.awaitingTodoCheck, defaults.awaitingTodoCheck),
    todoCheckFailCount: Math.max(0, Math.floor(Number(source.todoCheckFailCount) || 0)),
    lastUpdatedAt: source.lastUpdatedAt == null ? null : normalizeCreatedAt(source.lastUpdatedAt)
  }
}

export function createDefaultAgentQaSession(name = '新的答疑会话') {
  return {
    id: createSessionId('agent_qa'),
    title: name,
    summary: '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [
      createAgentMessage('assistant', DEFAULT_AGENT_QA_GREETING, {
        id: 'agent_default_qa_welcome'
      })
    ]
  }
}

export function createDefaultAgentTaskSession(name = '新的任务') {
  const runtime = createDefaultAgentRuntimeState()
  runtime.sessionId = createSessionId('agent_task_runtime')

  return {
    id: createSessionId('agent_task'),
    title: name,
    summary: '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [
      createAgentMessage('assistant', DEFAULT_AGENT_TASK_GREETING, {
        id: 'agent_default_task_welcome'
      })
    ],
    runtime
  }
}

function normalizeQaSession(session, fallbackTitle = '答疑会话') {
  const source = normalizeObject(session)
  return {
    id: normalizeString(source.id, '') || createSessionId('agent_qa'),
    title: normalizeString(source.title, fallbackTitle),
    summary: normalizeString(source.summary, ''),
    createdAt: normalizeCreatedAt(source.createdAt),
    updatedAt: normalizeCreatedAt(source.updatedAt),
    messages: normalizeMessages(source.messages, DEFAULT_AGENT_QA_GREETING)
  }
}

function normalizeTaskSession(session, fallbackTitle = '任务') {
  const source = normalizeObject(session)
  const runtime = normalizeAgentRuntimeState(source.runtime)
  if (!runtime.sessionId) {
    runtime.sessionId = createSessionId('agent_task_runtime')
  }

  return {
    id: normalizeString(source.id, '') || createSessionId('agent_task'),
    title: normalizeString(source.title, fallbackTitle),
    summary: normalizeString(source.summary, ''),
    createdAt: normalizeCreatedAt(source.createdAt),
    updatedAt: normalizeCreatedAt(source.updatedAt),
    messages: normalizeMessages(source.messages, DEFAULT_AGENT_TASK_GREETING),
    runtime
  }
}

function getActiveSessionById(sessions, activeId, fallbackFactory) {
  const normalizedSessions = normalizeArray(sessions)
  let session = normalizedSessions.find((item) => item.id === activeId)
  if (!session && normalizedSessions.length > 0) session = normalizedSessions[0]
  if (!session) session = fallbackFactory()
  return session
}

function normalizeAgentQaSection(rawQa, legacyConfig = {}) {
  const source = normalizeObject(rawQa)
  const fallbackSession = createDefaultAgentQaSession('默认答疑')
  const legacyMessages = normalizeArray(legacyConfig.messages)
  const sessions = normalizeArray(source.sessions).map((item) => normalizeQaSession(item, '答疑会话'))

  if (sessions.length === 0) {
    const legacySession = normalizeQaSession({
      id: 'agent_qa_legacy_default',
      title: '默认答疑',
      messages: legacyMessages.length > 0 ? legacyMessages : fallbackSession.messages
    }, '默认答疑')
    sessions.push(legacySession)
  }

  const activeSession = getActiveSessionById(
    sessions,
    normalizeString(source.activeSessionId, ''),
    () => sessions[0] || fallbackSession
  )

  return {
    inputPlaceholder: normalizeString(source.inputPlaceholder, legacyConfig.inputPlaceholder || '向圣女提问设定、系统或攻略……'),
    personaPrompt: normalizeString(source.personaPrompt, legacyConfig.personaPrompt || DEFAULT_AGENT_PERSONA_PROMPT),
    systemPrompt: normalizeString(source.systemPrompt, legacyConfig.systemPrompt || DEFAULT_AGENT_QA_SYSTEM_PROMPT),
    browserErrorContextEnabled: normalizeBoolean(source.browserErrorContextEnabled, legacyConfig.browserErrorContextEnabled ?? true),
    browserErrorContextLimit: normalizeIntegerInRange(
      source.browserErrorContextLimit ?? legacyConfig.browserErrorContextLimit,
      3,
      1,
      10
    ),
    showBrowserErrorSummary: normalizeBoolean(source.showBrowserErrorSummary, legacyConfig.showBrowserErrorSummary ?? true),
    sessions,
    activeSessionId: activeSession.id
  }
}

function normalizeAgentTasksSection(rawTasks, legacyConfig = {}) {
  const source = normalizeObject(rawTasks)
  const fallbackSession = createDefaultAgentTaskSession('默认任务')
  const legacyRuntime = normalizeObject(legacyConfig.runtime)
  const legacyMessages = normalizeArray(legacyConfig.messages)

  const sessions = normalizeArray(source.sessions).map((item) => normalizeTaskSession(item, '任务'))
  if (sessions.length === 0) {
    const runtime = normalizeAgentRuntimeState(legacyRuntime)
    if (!runtime.sessionId) {
      runtime.sessionId = createSessionId('agent_task_runtime')
    }
    sessions.push(normalizeTaskSession({
      id: 'agent_task_legacy_default',
      title: legacyRuntime.currentTaskTitle || '默认任务',
      summary: legacyRuntime.currentTaskSummary || '',
      messages: legacyMessages.length > 0 ? legacyMessages : fallbackSession.messages,
      runtime
    }, '默认任务'))
  }

  const activeSession = getActiveSessionById(
    sessions,
    normalizeString(source.activeTaskId, ''),
    () => sessions[0] || fallbackSession
  )

  return {
    inputPlaceholder: normalizeString(source.inputPlaceholder, '向圣女描述你要执行的任务……'),
    systemPrompt: normalizeString(source.systemPrompt, DEFAULT_AGENT_TASK_SYSTEM_PROMPT),
    prompts: normalizeTaskPrompts(source.prompts, {
      research: DEFAULT_AGENT_TASK_RESEARCH_PROMPT,
      planning: DEFAULT_AGENT_TASK_PLANNING_PROMPT,
      action: DEFAULT_AGENT_TASK_ACTION_PROMPT
    }),
    sessions,
    activeTaskId: activeSession.id
  }
}

export function getActiveAgentQaSession(agentConfig) {
  const config = normalizeAgentAssistantConfig(agentConfig)
  return getActiveSessionById(config.qa.sessions, config.qa.activeSessionId, () => createDefaultAgentQaSession())
}

export function getActiveAgentTaskSession(agentConfig) {
  const config = normalizeAgentAssistantConfig(agentConfig)
  return getActiveSessionById(config.tasks.sessions, config.tasks.activeTaskId, () => createDefaultAgentTaskSession())
}

export function createDefaultAgentAssistantConfig() {
  const qaSession = createDefaultAgentQaSession('默认答疑')
  const taskSession = createDefaultAgentTaskSession('默认任务')

  return {
    enabled: false,
    showFloatingMaiden: true,
    apiPresetId: null,
    permissions: {
      lore: true,
      strategy: true,
      story: true,
      system: true
    },
    floatingButton: {
      x: null,
      y: null,
      hidden: false,
      hiddenCorner: null
    },
    shell: {
      activeApp: 'home'
    },
    qa: {
      inputPlaceholder: '向圣女询问设定、系统或攻略……',
      personaPrompt: DEFAULT_AGENT_PERSONA_PROMPT,
      systemPrompt: DEFAULT_AGENT_QA_SYSTEM_PROMPT,
      browserErrorContextEnabled: true,
      browserErrorContextLimit: 3,
      showBrowserErrorSummary: true,
      sessions: [qaSession],
      activeSessionId: qaSession.id
    },
    tasks: {
      inputPlaceholder: '告诉圣女你要完成的任务……',
      systemPrompt: DEFAULT_AGENT_TASK_SYSTEM_PROMPT,
      prompts: {
        research: DEFAULT_AGENT_TASK_RESEARCH_PROMPT,
        planning: DEFAULT_AGENT_TASK_PLANNING_PROMPT,
        action: DEFAULT_AGENT_TASK_ACTION_PROMPT
      },
      sessions: [taskSession],
      activeTaskId: taskSession.id
    },
    // 兼容旧结构：当前活动的答疑输入文案 / 提示词 / 消息 / 当前活动任务运行态
    inputPlaceholder: '向圣女询问设定、系统或攻略……',
    personaPrompt: DEFAULT_AGENT_PERSONA_PROMPT,
    systemPrompt: DEFAULT_AGENT_QA_SYSTEM_PROMPT,
    messages: qaSession.messages,
    runtime: taskSession.runtime
  }
}

export function normalizeAgentAssistantConfig(rawConfig = null) {
  const defaults = createDefaultAgentAssistantConfig()
  const source = normalizeObject(rawConfig)

  const permissions = normalizeObject(source.permissions)
  const floatingButton = normalizeObject(source.floatingButton)
  const shell = normalizeObject(source.shell)
  const normalizedCorner = AGENT_HIDDEN_CORNERS.includes(floatingButton.hiddenCorner)
    ? floatingButton.hiddenCorner
    : null

  const qa = normalizeAgentQaSection(source.qa, source)
  const tasks = normalizeAgentTasksSection(source.tasks, source)
  const activeQaSession = getActiveSessionById(qa.sessions, qa.activeSessionId, () => createDefaultAgentQaSession())
  const activeTaskSession = getActiveSessionById(tasks.sessions, tasks.activeTaskId, () => createDefaultAgentTaskSession())

  return {
    enabled: normalizeBoolean(source.enabled, defaults.enabled),
    showFloatingMaiden: normalizeBoolean(source.showFloatingMaiden, defaults.showFloatingMaiden),
    apiPresetId: normalizeString(source.apiPresetId, '') || null,
    permissions: {
      lore: normalizeBoolean(permissions.lore, defaults.permissions.lore),
      strategy: normalizeBoolean(permissions.strategy, defaults.permissions.strategy),
      story: normalizeBoolean(permissions.story, defaults.permissions.story),
      system: normalizeBoolean(permissions.system, defaults.permissions.system)
    },
    floatingButton: {
      x: Number.isFinite(Number(floatingButton.x)) ? Number(floatingButton.x) : null,
      y: Number.isFinite(Number(floatingButton.y)) ? Number(floatingButton.y) : null,
      hidden: normalizeBoolean(floatingButton.hidden, defaults.floatingButton.hidden) && Boolean(normalizedCorner),
      hiddenCorner: normalizedCorner
    },
    shell: {
      activeApp: normalizeAppTab(shell.activeApp)
    },
    qa,
    tasks,
    // 兼容旧结构镜像
    inputPlaceholder: qa.inputPlaceholder,
    personaPrompt: qa.personaPrompt,
    systemPrompt: qa.systemPrompt,
    messages: activeQaSession.messages,
    runtime: activeTaskSession.runtime
  }
}

export function buildAgentInstruction(agentConfig) {
  const config = normalizeAgentAssistantConfig(agentConfig)
  const enabledPermissions = AGENT_PERMISSION_OPTIONS
    .filter((item) => config.permissions[item.key])
    .map((item) => `- ${item.label}：${item.description}`)
  const disabledPermissions = AGENT_PERMISSION_OPTIONS
    .filter((item) => !config.permissions[item.key])
    .map((item) => `- ${item.label}`)

  const sections = [
    config.qa.personaPrompt.trim(),
    config.qa.systemPrompt.trim(),
    '【当前允许的帮助范围】\n' + enabledPermissions.join('\n')
  ]

  if (disabledPermissions.length > 0) {
    sections.push('【当前关闭的帮助范围】\n' + disabledPermissions.join('\n'))
  }

  sections.push(
    '【代理行为要求】\n' +
    '- 遇到复杂任务先查阅与分析，再决定后续动作\n' +
    '- 如需多种方案，必须提供可选项\n' +
    '- 导航类动作可直接执行\n' +
    '- 修改类动作必须先确认，再执行\n' +
    '- 执行后要回写待办状态、执行日志与工作摘要'
  )

  if (config.qa.browserErrorContextEnabled) {
    sections.push(
      '【浏览器报错使用规则】\n' +
      '- 如果上下文提供最近浏览器报错，可把它当作前端运行时诊断线索\n' +
      '- 优先解释报错含义、可能原因与排查方向\n' +
      '- 不要把单条报错直接当成唯一根因，如有不确定性要明确说明'
    )
  }

  sections.push('【回答风格要求】\n- 保持温柔圣女口吻\n- 先给明确结论，再补充说明\n- 尽量给出可执行建议')

  return sections.filter(Boolean).join('\n\n')
}

export function resolveAgentApiConfig(store, presetId = null) {
  let apiConfig = { ...store.currentApiConfig }

  if (!presetId) {
    return apiConfig
  }

  const preset = store.globalConfig.apiPresets?.find((item) => item.id === presetId)
  if (!preset) {
    return apiConfig
  }

  if (preset.parameters && typeof preset.parameters === 'object') {
    apiConfig = {
      ...apiConfig,
      ...preset.parameters
    }
  }

  if (!preset.data || typeof preset.data !== 'object') {
    return apiConfig
  }

  const data = preset.data
  const provider = data.provider || apiConfig.provider || 'openai'
  const providerConfig = data.providers?.[provider] || {}

  return {
    ...apiConfig,
    ...data,
    provider,
    url: providerConfig.url || data.url || apiConfig.url || '',
    useProxy: providerConfig.useProxy ?? data.useProxy ?? apiConfig.useProxy ?? false,
    proxyUrl: providerConfig.proxyUrl || data.proxyUrl || apiConfig.proxyUrl || '',
    proxyPassword: providerConfig.proxyPassword || data.proxyPassword || apiConfig.proxyPassword || '',
    key: providerConfig.key || data.key || apiConfig.key || '',
    model: providerConfig.model || data.model || apiConfig.model || '',
    stream: data.stream !== undefined ? data.stream : (apiConfig.stream !== undefined ? apiConfig.stream : true),
    context_size: data.context_size ?? apiConfig.context_size ?? 8192,
    max_tokens: data.max_tokens ?? apiConfig.max_tokens ?? 500,
    temperature: data.temperature !== undefined ? data.temperature : (apiConfig.temperature !== undefined ? apiConfig.temperature : 0.7),
    top_p: data.top_p !== undefined ? data.top_p : (apiConfig.top_p !== undefined ? apiConfig.top_p : 1.0),
    frequency_penalty: data.frequency_penalty ?? apiConfig.frequency_penalty ?? 0,
    presence_penalty: data.presence_penalty ?? apiConfig.presence_penalty ?? 0,
    top_k: data.top_k ?? apiConfig.top_k ?? 0,
    web_search: data.web_search === true ? true : apiConfig.web_search === true,
    reasoning_effort: data.reasoning_effort ?? apiConfig.reasoning_effort
  }
}