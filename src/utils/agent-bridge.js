export const AGENT_EXECUTE_ACTION_EVENT = 'agent-assistant:execute-action'
export const AGENT_OPEN_PANEL_EVENT = 'agent-assistant:open-panel'
export const AGENT_OPEN_SETTINGS_EVENT = 'agent-assistant:open-settings'

export const AGENT_BRIDGE_OPEN_SETTINGS_EVENT = 'agent-bridge:open-settings'
export const AGENT_BRIDGE_OPEN_API_SETTINGS_EVENT = 'agent-bridge:open-api-settings'
export const AGENT_BRIDGE_OPEN_SOUND_SETTINGS_EVENT = 'agent-bridge:open-sound-settings'
export const AGENT_BRIDGE_OPEN_THEME_SETTINGS_EVENT = 'agent-bridge:open-theme-settings'
export const AGENT_BRIDGE_OPEN_IMAGE_GEN_SETTINGS_EVENT = 'agent-bridge:open-image-gen-settings'
export const AGENT_BRIDGE_OPEN_VARIABLE_SETTINGS_EVENT = 'agent-bridge:open-variable-settings'
export const AGENT_BRIDGE_OPEN_MEMORY_SETTINGS_EVENT = 'agent-bridge:open-memory-settings'
export const AGENT_BRIDGE_OPEN_TASK_ORDER_EVENT = 'agent-bridge:open-task-order'
export const AGENT_BRIDGE_OPEN_TASK_RUN_SETTINGS_EVENT = 'agent-bridge:open-task-run-settings'
export const AGENT_BRIDGE_OPEN_WORLDBOOK_SETTINGS_EVENT = 'agent-bridge:open-worldbook-settings'
export const AGENT_BRIDGE_OPEN_PRESET_SETTINGS_EVENT = 'agent-bridge:open-preset-settings'
export const AGENT_BRIDGE_OPEN_STORY_EDITOR_EVENT = 'agent-bridge:open-story-editor'
export const AGENT_BRIDGE_OPEN_ERA_MANAGER_EVENT = 'agent-bridge:open-era-manager'
export const AGENT_BRIDGE_OPEN_MAP_MANAGER_EVENT = 'agent-bridge:open-map-manager'
export const AGENT_BRIDGE_OPEN_RACE_MANAGER_EVENT = 'agent-bridge:open-race-manager'

export const AGENT_BRIDGE_TOGGLE_VARIABLE_SYSTEM_EVENT = 'agent-bridge:toggle-variable-system'
export const AGENT_BRIDGE_UPDATE_TASK_ORDER_EVENT = 'agent-bridge:update-task-order'
export const AGENT_BRIDGE_CREATE_WORLDBOOK_ENTRY_EVENT = 'agent-bridge:create-worldbook-entry'
export const AGENT_BRIDGE_UPDATE_WORLDBOOK_ENTRY_EVENT = 'agent-bridge:update-worldbook-entry'
export const AGENT_BRIDGE_CREATE_PRESET_ENTRY_EVENT = 'agent-bridge:create-preset-entry'
export const AGENT_BRIDGE_UPDATE_PRESET_ENTRY_EVENT = 'agent-bridge:update-preset-entry'
export const AGENT_BRIDGE_DELETE_PRESET_ENTRY_EVENT = 'agent-bridge:delete-preset-entry'
export const AGENT_BRIDGE_CREATE_PRESET_REGEX_ENTRY_EVENT = 'agent-bridge:create-preset-regex-entry'
export const AGENT_BRIDGE_UPDATE_PRESET_REGEX_ENTRY_EVENT = 'agent-bridge:update-preset-regex-entry'
export const AGENT_BRIDGE_DELETE_PRESET_REGEX_ENTRY_EVENT = 'agent-bridge:delete-preset-regex-entry'
export const AGENT_BRIDGE_CREATE_ERA_ENTRY_EVENT = 'agent-bridge:create-era-entry'
export const AGENT_BRIDGE_CREATE_RACE_ENTRY_EVENT = 'agent-bridge:create-race-entry'
export const AGENT_BRIDGE_EDIT_STORY_MESSAGE_EVENT = 'agent-bridge:edit-story-message'
export const AGENT_BRIDGE_RESEND_STORY_MESSAGE_EVENT = 'agent-bridge:resend-story-message'

export const AGENT_BRIDGE_EVENT_BY_ACTION = {
  open_settings: AGENT_BRIDGE_OPEN_SETTINGS_EVENT,
  open_api_settings: AGENT_BRIDGE_OPEN_API_SETTINGS_EVENT,
  open_sound_settings: AGENT_BRIDGE_OPEN_SOUND_SETTINGS_EVENT,
  open_theme_settings: AGENT_BRIDGE_OPEN_THEME_SETTINGS_EVENT,
  open_image_gen_settings: AGENT_BRIDGE_OPEN_IMAGE_GEN_SETTINGS_EVENT,
  open_variable_settings: AGENT_BRIDGE_OPEN_VARIABLE_SETTINGS_EVENT,
  open_memory_settings: AGENT_BRIDGE_OPEN_MEMORY_SETTINGS_EVENT,
  open_task_order: AGENT_BRIDGE_OPEN_TASK_ORDER_EVENT,
  open_task_run_settings: AGENT_BRIDGE_OPEN_TASK_RUN_SETTINGS_EVENT,
  open_worldbook_settings: AGENT_BRIDGE_OPEN_WORLDBOOK_SETTINGS_EVENT,
  open_preset_settings: AGENT_BRIDGE_OPEN_PRESET_SETTINGS_EVENT,
  open_story_editor: AGENT_BRIDGE_OPEN_STORY_EDITOR_EVENT,
  open_era_manager: AGENT_BRIDGE_OPEN_ERA_MANAGER_EVENT,
  open_map_manager: AGENT_BRIDGE_OPEN_MAP_MANAGER_EVENT,
  open_race_manager: AGENT_BRIDGE_OPEN_RACE_MANAGER_EVENT,
  toggle_variable_system: AGENT_BRIDGE_TOGGLE_VARIABLE_SYSTEM_EVENT,
  update_task_order: AGENT_BRIDGE_UPDATE_TASK_ORDER_EVENT,
  create_worldbook_entry: AGENT_BRIDGE_CREATE_WORLDBOOK_ENTRY_EVENT,
  update_worldbook_entry: AGENT_BRIDGE_UPDATE_WORLDBOOK_ENTRY_EVENT,
  create_preset_entry: AGENT_BRIDGE_CREATE_PRESET_ENTRY_EVENT,
  update_preset_entry: AGENT_BRIDGE_UPDATE_PRESET_ENTRY_EVENT,
  delete_preset_entry: AGENT_BRIDGE_DELETE_PRESET_ENTRY_EVENT,
  create_preset_regex_entry: AGENT_BRIDGE_CREATE_PRESET_REGEX_ENTRY_EVENT,
  update_preset_regex_entry: AGENT_BRIDGE_UPDATE_PRESET_REGEX_ENTRY_EVENT,
  delete_preset_regex_entry: AGENT_BRIDGE_DELETE_PRESET_REGEX_ENTRY_EVENT,
  create_era_entry: AGENT_BRIDGE_CREATE_ERA_ENTRY_EVENT,
  create_race_entry: AGENT_BRIDGE_CREATE_RACE_ENTRY_EVENT,
  edit_story_message: AGENT_BRIDGE_EDIT_STORY_MESSAGE_EVENT,
  resend_story_message: AGENT_BRIDGE_RESEND_STORY_MESSAGE_EVENT
}

function getWindowInstance() {
  return typeof window !== 'undefined' ? window : null
}

export function getAgentBridgeEventName(actionType) {
  return AGENT_BRIDGE_EVENT_BY_ACTION[actionType] || ''
}

export function createAgentBridgeSuccess(message, data = null) {
  return {
    success: true,
    message: String(message || '操作已完成'),
    data
  }
}

export function createAgentBridgeFailure(message, data = null) {
  return {
    success: false,
    message: String(message || '操作失败'),
    data
  }
}

export function dispatchAgentBridgeEvent(eventName, detail = {}) {
  const win = getWindowInstance()
  if (!win || !eventName) return false
  win.dispatchEvent(new CustomEvent(eventName, { detail }))
  return true
}

export function dispatchAgentBridgeAction(action) {
  const eventName = getAgentBridgeEventName(action?.type)
  if (!eventName) return false

  return dispatchAgentBridgeEvent(eventName, {
    action,
    payload: action?.payload ?? null
  })
}

export function resolveAgentBridge(detail, payload) {
  if (!detail || typeof detail.resolveAction !== 'function') return false
  detail.resolveAction(payload)
  return true
}

export function resolveAgentBridgeSuccess(detail, message, data = null) {
  return resolveAgentBridge(detail, createAgentBridgeSuccess(message, data))
}

export function resolveAgentBridgeFailure(detail, message, data = null) {
  return resolveAgentBridge(detail, createAgentBridgeFailure(message, data))
}