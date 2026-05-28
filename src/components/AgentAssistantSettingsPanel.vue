<template>
  <div class="agent-settings-panel" :class="{ compact }">
    <div class="settings-card holy-card">
      <div class="card-heading">
        <p class="card-title">基础控制</p>
        <p class="card-desc">控制圣女入口、统一 API 预设与游戏内常驻显示。</p>
      </div>

      <label class="toggle-row">
        <span class="toggle-text">
          <strong>开启 Agent 助手</strong>
          <small>关闭后暂停任务与答疑，但不会丢失会话。</small>
        </span>
        <input v-model="localSettings.enabled" type="checkbox" />
      </label>

      <label class="toggle-row">
        <span class="toggle-text">
          <strong>显示游戏内常驻圣女</strong>
          <small>进入游戏后显示可拖拽圣女入口，拖到角落可隐藏。</small>
        </span>
        <input v-model="localSettings.showFloatingMaiden" type="checkbox" />
      </label>

      <div class="settings-card-subsection">
        <span class="field-label">统一 API 预设</span>
        <select v-model="localSettings.apiPresetId" class="holy-select">
          <option value="">跟随主 API 配置</option>
          <option v-for="preset in apiPresetOptions" :key="preset.id" :value="preset.id">
            {{ preset.name || preset.id }}
          </option>
        </select>
      </div>

      <div class="settings-card-subsection">
        <span class="field-label">答疑人设提示词</span>
        <textarea v-model="localSettings.personaPrompt" class="holy-textarea"></textarea>
      </div>
    </div>

    <div class="settings-card holy-card">
      <div class="card-heading">
        <p class="card-title">权限范围</p>
        <p class="card-desc">控制圣女允许协助的内容范围。</p>
      </div>

      <label
        v-for="permission in permissionOptions"
        :key="permission.key"
        class="toggle-row permission-row"
      >
        <span class="toggle-text">
          <strong>{{ permission.label }}</strong>
          <small>{{ permission.description }}</small>
        </span>
        <input v-model="localSettings.permissions[permission.key]" type="checkbox" />
      </label>
    </div>

    <div class="settings-card holy-card">
      <div class="card-heading">
        <p class="card-title">答疑提示词</p>
        <p class="card-desc">只作用于答疑页，不影响任务页。</p>
      </div>

      <label class="field-block">
        <span class="field-label">答疑输入框占位文案</span>
        <input v-model="localSettings.qaInputPlaceholder" type="text" class="holy-input" />
      </label>

      <label class="toggle-row">
        <span class="toggle-text">
          <strong>答疑自动读取最近浏览器报错</strong>
          <small>把最近前端运行时错误作为答疑上下文，帮助圣女结合真实报错进行解释。</small>
        </span>
        <input v-model="localSettings.qaBrowserErrorContextEnabled" type="checkbox" />
      </label>

      <label class="field-block">
        <span class="field-label">注入最近报错条数</span>
        <input
          v-model.number="localSettings.qaBrowserErrorContextLimit"
          type="number"
          min="1"
          max="10"
          class="holy-input"
          :disabled="!localSettings.qaBrowserErrorContextEnabled"
        />
      </label>

      <label class="toggle-row">
        <span class="toggle-text">
          <strong>答疑页显示最近报错摘要</strong>
          <small>在答疑会话顶部显示最近捕获到的浏览器报错，方便核对上下文。</small>
        </span>
        <input v-model="localSettings.qaShowBrowserErrorSummary" type="checkbox" />
      </label>

      <label class="field-block">
        <span class="field-label">答疑系统提示词</span>
        <textarea v-model="localSettings.qaSystemPrompt" class="holy-textarea large"></textarea>
      </label>
    </div>

    <div class="settings-card holy-card">
      <div class="card-heading">
        <p class="card-title">任务提示词</p>
        <p class="card-desc">任务页会先应用任务系统总提示词，再依次使用查阅、规划、动作生成三套阶段提示词。</p>
      </div>

      <label class="field-block">
        <span class="field-label">任务输入框占位文案</span>
        <input v-model="localSettings.taskInputPlaceholder" type="text" class="holy-input" />
      </label>

      <label class="field-block">
        <span class="field-label">任务系统总提示词</span>
        <textarea v-model="localSettings.taskSystemPrompt" class="holy-textarea"></textarea>
      </label>

      <label class="field-block">
        <span class="field-label">任务查阅阶段提示词</span>
        <textarea v-model="localSettings.taskResearchPrompt" class="holy-textarea"></textarea>
      </label>

      <label class="field-block">
        <span class="field-label">任务规划阶段提示词</span>
        <textarea v-model="localSettings.taskPlanningPrompt" class="holy-textarea"></textarea>
      </label>

      <label class="field-block">
        <span class="field-label">任务动作阶段提示词</span>
        <textarea v-model="localSettings.taskActionPrompt" class="holy-textarea"></textarea>
      </label>
    </div>

    <div class="settings-card holy-card">
      <div class="card-heading">
        <p class="card-title">会话管理</p>
        <p class="card-desc">可恢复默认提示词、重置浮层位置，或清空当前答疑 / 任务会话。</p>
      </div>

      <div class="settings-actions inline">
        <button type="button" class="minor-btn" @click="restoreDefaultPrompts">
          恢复默认提示词
        </button>
        <button type="button" class="minor-btn" @click="resetFloatingPosition">
          重置浮层位置
        </button>
        <button type="button" class="minor-btn danger" @click="handleClearQaConversation">
          清空当前答疑会话
        </button>
        <button type="button" class="minor-btn danger" @click="handleClearTaskConversation">
          清空当前任务会话
        </button>
      </div>
    </div>

    <div v-if="showFooter" class="settings-footer">
      <button
        v-if="showBackButton"
        type="button"
        class="footer-btn minor-btn"
        @click="$emit('back')"
      >
        {{ backButtonText }}
      </button>
      <button type="button" class="footer-btn save-btn" @click="handleSaveSettings">
        {{ saveButtonText }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useAppStore } from '../stores/appStore'
import { useAgentAssistant } from '../composables/useAgentAssistant'
import { AGENT_PERMISSION_OPTIONS, createDefaultAgentAssistantConfig } from '../utils/agent-assistant'

const props = defineProps({
  compact: {
    type: Boolean,
    default: false
  },
  showFooter: {
    type: Boolean,
    default: true
  },
  showBackButton: {
    type: Boolean,
    default: false
  },
  saveButtonText: {
    type: String,
    default: '保存设置'
  },
  backButtonText: {
    type: String,
    default: '返回'
  }
})

const emit = defineEmits(['saved', 'back'])

const store = useAppStore()
const {
  agentConfig,
  persistAgentConfig,
  patchAgentConfig,
  clearQaConversation,
  clearTaskConversation
} = useAgentAssistant()

const permissionOptions = AGENT_PERMISSION_OPTIONS
const apiPresetOptions = computed(() => store.globalConfig.apiPresets || [])
const localSettings = ref(createEditableSettings(agentConfig.value))

watch(
  agentConfig,
  (value) => {
    localSettings.value = createEditableSettings(value)
  },
  { immediate: true, deep: true }
)

function createEditableSettings(config) {
  return {
    enabled: config.enabled,
    showFloatingMaiden: config.showFloatingMaiden,
    apiPresetId: config.apiPresetId || '',
    permissions: {
      ...config.permissions
    },
    personaPrompt: config.qa.personaPrompt,
    qaInputPlaceholder: config.qa.inputPlaceholder,
    qaSystemPrompt: config.qa.systemPrompt,
    qaBrowserErrorContextEnabled: config.qa.browserErrorContextEnabled !== false,
    qaBrowserErrorContextLimit: config.qa.browserErrorContextLimit || 3,
    qaShowBrowserErrorSummary: config.qa.showBrowserErrorSummary !== false,
    taskInputPlaceholder: config.tasks.inputPlaceholder,
    taskSystemPrompt: config.tasks.systemPrompt,
    taskResearchPrompt: config.tasks.prompts.research,
    taskPlanningPrompt: config.tasks.prompts.planning,
    taskActionPrompt: config.tasks.prompts.action
  }
}

function restoreDefaultPrompts() {
  const defaults = createDefaultAgentAssistantConfig()
  localSettings.value.personaPrompt = defaults.qa.personaPrompt
  localSettings.value.qaInputPlaceholder = defaults.qa.inputPlaceholder
  localSettings.value.qaSystemPrompt = defaults.qa.systemPrompt
  localSettings.value.qaBrowserErrorContextEnabled = defaults.qa.browserErrorContextEnabled
  localSettings.value.qaBrowserErrorContextLimit = defaults.qa.browserErrorContextLimit
  localSettings.value.qaShowBrowserErrorSummary = defaults.qa.showBrowserErrorSummary
  localSettings.value.taskInputPlaceholder = defaults.tasks.inputPlaceholder
  localSettings.value.taskSystemPrompt = defaults.tasks.systemPrompt
  localSettings.value.taskResearchPrompt = defaults.tasks.prompts.research
  localSettings.value.taskPlanningPrompt = defaults.tasks.prompts.planning
  localSettings.value.taskActionPrompt = defaults.tasks.prompts.action
  localSettings.value.permissions = {
    ...defaults.permissions
  }
}

async function resetFloatingPosition() {
  await patchAgentConfig({
    floatingButton: {
      x: null,
      y: null,
      hidden: false,
      hiddenCorner: null
    }
  })
}

async function handleClearQaConversation() {
  await clearQaConversation()
}

async function handleClearTaskConversation() {
  await clearTaskConversation()
}

async function handleSaveSettings() {
  const nextConfig = {
    enabled: localSettings.value.enabled,
    showFloatingMaiden: localSettings.value.showFloatingMaiden,
    apiPresetId: localSettings.value.apiPresetId || null,
    permissions: {
      ...localSettings.value.permissions
    },
    qa: {
      inputPlaceholder: localSettings.value.qaInputPlaceholder,
      personaPrompt: localSettings.value.personaPrompt,
      systemPrompt: localSettings.value.qaSystemPrompt,
      browserErrorContextEnabled: localSettings.value.qaBrowserErrorContextEnabled === true,
      browserErrorContextLimit: localSettings.value.qaBrowserErrorContextLimit,
      showBrowserErrorSummary: localSettings.value.qaShowBrowserErrorSummary === true
    },
    tasks: {
      inputPlaceholder: localSettings.value.taskInputPlaceholder,
      systemPrompt: localSettings.value.taskSystemPrompt,
      prompts: {
        research: localSettings.value.taskResearchPrompt,
        planning: localSettings.value.taskPlanningPrompt,
        action: localSettings.value.taskActionPrompt
      }
    },
    floatingButton: {
      ...agentConfig.value.floatingButton
    }
  }

  await persistAgentConfig(nextConfig)
  emit('saved', nextConfig)
}
</script>

<style scoped>
.agent-settings-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.agent-settings-panel.compact {
  gap: 12px;
}

.settings-card {
  border-radius: 22px;
  padding: 16px;
}

.holy-card {
  background:
    linear-gradient(180deg, rgba(16, 24, 40, 0.8), rgba(25, 35, 50, 0.8));
  border: 1px solid rgba(56, 189, 248, 0.3);
  box-shadow: 0 14px 26px rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(10px);
}

.card-heading {
  margin-bottom: 14px;
}

.card-title {
  margin: 0 0 6px;
  font-size: 15px;
  font-weight: 700;
  color: #e0f2fe;
}

.card-desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.55;
  color: rgba(186, 230, 253, 0.7);
}

.toggle-row {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  align-items: flex-start;
  padding: 12px 0;
  border-top: 1px solid rgba(56, 189, 248, 0.15);
}

.toggle-row:first-of-type {
  border-top: none;
  padding-top: 0;
}

.toggle-row input {
  margin-top: 4px;
  width: 18px;
  height: 18px;
  accent-color: #38bdf8;
}

.toggle-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.toggle-text strong {
  font-size: 14px;
  color: #f0f9ff;
}

.toggle-text small {
  font-size: 12px;
  line-height: 1.5;
  color: rgba(186, 230, 253, 0.7);
}

.settings-card-subsection,
.field-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 12px;
}

.field-label {
  font-size: 12px;
  letter-spacing: 1px;
  color: #bae6fd;
}

.holy-select,
.holy-input,
.holy-textarea {
  width: 100%;
  border-radius: 16px;
  border: 1px solid rgba(56, 189, 248, 0.3);
  background: rgba(15, 23, 42, 0.6);
  color: #e0f2fe;
  padding: 12px 14px;
  font-size: 14px;
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.2);
}

.holy-select option {
  background: #0f172a;
  color: #e0f2fe;
}

.holy-textarea {
  min-height: 132px;
  resize: vertical;
  line-height: 1.6;
}

.holy-textarea.large {
  min-height: 190px;
}

.settings-actions.inline {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.minor-btn,
.save-btn {
  border: none;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease, background 0.2s ease;
}

.minor-btn {
  padding: 11px 14px;
  border-radius: 14px;
  background: rgba(15, 23, 42, 0.6);
  color: #bae6fd;
  border: 1px solid rgba(56, 189, 248, 0.3);
}

.minor-btn.danger {
  color: #fca5a5;
  background: rgba(69, 10, 10, 0.4);
  border-color: rgba(248, 113, 113, 0.3);
}

.minor-btn:hover {
  transform: translateY(-1px);
  background: rgba(15, 23, 42, 0.8);
  box-shadow: 0 4px 12px rgba(56, 189, 248, 0.15);
  border-color: rgba(56, 189, 248, 0.6);
}

.minor-btn.danger:hover {
  background: rgba(69, 10, 10, 0.6);
  box-shadow: 0 4px 12px rgba(248, 113, 113, 0.15);
  border-color: rgba(248, 113, 113, 0.6);
}

.minor-btn:active {
  transform: translateY(1px);
}

.save-btn {
  padding: 11px 16px;
  border-radius: 14px;
  background: linear-gradient(180deg, rgba(56, 189, 248, 0.9), rgba(2, 132, 199, 0.9));
  color: #ffffff;
  box-shadow: 0 10px 20px rgba(2, 132, 199, 0.3);
}

.settings-footer {
  display: flex;
  gap: 10px;
}

.footer-btn {
  flex: 1;
}

@media (max-width: 640px) {
  .settings-actions.inline,
  .settings-footer {
    flex-direction: column;
  }
}
</style>