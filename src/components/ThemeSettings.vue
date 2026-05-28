<template>
  <Transition name="settings">
    <div v-if="visible" class="theme-settings-screen">
      <div class="background-layer">
        <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
        <div class="bg-gradient"></div>
        <div class="bg-overlay"></div>
      </div>

      <div class="main-content">
        <div class="header-section">
          <div class="header-icon">
            <i class="fas fa-palette"></i>
          </div>
          <h2 class="page-title">主题设置</h2>
          <p class="page-subtitle">THEME CONFIGURATION</p>
          <div class="title-decoration">
            <span class="deco-line"></span>
            <span class="deco-diamond"></span>
            <span class="deco-line"></span>
          </div>
        </div>

        <div class="settings-card">
          <div class="card-border"></div>
          <div class="card-frame">
            <div class="frame-corner corner-tl"></div>
            <div class="frame-corner corner-tr"></div>
            <div class="frame-corner corner-bl"></div>
            <div class="frame-corner corner-br"></div>
          </div>

          <div class="panel-content">
            <div class="config-group">
              <h4 class="group-title">冒险纪行设置</h4>

              <div class="input-group">
                <label class="input-label">
                  <i class="fas fa-text-height"></i>
                  <span>正文字体大小</span>
                </label>
                <div class="range-control">
                  <input
                    v-model.number="localConfig.adventureTextSize"
                    type="range"
                    min="12"
                    max="24"
                    step="1"
                    class="gold-slider"
                  />
                  <span class="value-display">{{ localConfig.adventureTextSize }}px</span>
                </div>
                <p class="input-hint">调整冒险纪行中间正文区域的字体大小。</p>
              </div>

              <div class="input-group">
                <label class="input-label">
                  <i class="fas fa-font"></i>
                  <span>页面字体</span>
                </label>
                <div class="font-select-wrapper">
                  <select v-model="localConfig.adventureFontFamily" class="text-select">
                    <option value="'Microsoft YaHei', sans-serif">黑体 (默认)</option>
                    <option value="'Noto Serif SC', serif">宋体</option>
                    <option value="'KaiTi', serif">楷体</option>
                    <option value="'SimSun', serif">中易宋体</option>
                    <option value="custom">自定义字体...</option>
                  </select>
                  <div v-if="localConfig.adventureFontFamily === 'custom'" class="custom-font-input">
                    <input
                      v-model="localConfig.customFontUrl"
                      type="text"
                      placeholder="字体URL (woff2/ttf)"
                      class="text-input"
                    />
                    <input
                      v-model="localConfig.customFontFamily"
                      type="text"
                      placeholder="字体族名称"
                      class="text-input"
                    />
                  </div>
                </div>
                <p class="input-hint">设置冒险纪行页面的全局字体。</p>
              </div>

              <div class="input-group">
                <label class="input-label">
                  <i class="fas fa-adjust"></i>
                  <span>主题色调</span>
                </label>
                <div class="theme-toggle-group">
                  <button
                    class="theme-btn"
                    :class="{ active: localConfig.adventureTheme === 'light' }"
                    @click="localConfig.adventureTheme = 'light'"
                    @mouseenter="soundManager.playHover()"
                  >
                    <i class="fas fa-sun"></i>
                    白日主题
                  </button>
                  <button
                    class="theme-btn"
                    :class="{ active: localConfig.adventureTheme === 'dark' }"
                    @click="localConfig.adventureTheme = 'dark'"
                    @mouseenter="soundManager.playHover()"
                  >
                    <i class="fas fa-moon"></i>
                    黑页主题
                  </button>
                </div>
                <p class="input-hint">切换冒险纪行的背景色调。</p>
              </div>

              <div class="input-group">
                <label class="input-label">
                  <i class="fas fa-layer-group"></i>
                  <span>正文楼层显示数量</span>
                </label>
                <div class="range-control">
                  <input
                    v-model.number="localConfig.adventureMessageLimit"
                    type="range"
                    min="10"
                    max="100"
                    step="10"
                    class="gold-slider"
                  />
                  <span class="value-display">{{ localConfig.adventureMessageLimit }}</span>
                </div>
                <p class="input-hint">设置冒险纪行中间正文区域显示的最近消息数量。</p>
              </div>
            </div>

            <div class="config-group">
              <h4 class="group-title">前端渲染设置</h4>

              <div class="input-group">
                <label class="input-label">
                  <i class="fas fa-code"></i>
                  <span>HTML渲染</span>
                </label>
                <div class="theme-toggle-group">
                  <button
                    class="theme-btn"
                    :class="{ active: localConfig.adventureHtmlRenderEnabled }"
                    @click="localConfig.adventureHtmlRenderEnabled = true"
                    @mouseenter="soundManager.playHover()"
                  >
                    开启
                  </button>
                  <button
                    class="theme-btn"
                    :class="{ active: !localConfig.adventureHtmlRenderEnabled }"
                    @click="localConfig.adventureHtmlRenderEnabled = false"
                    @mouseenter="soundManager.playHover()"
                  >
                    关闭
                  </button>
                </div>
                <p class="input-hint">关闭后将不解析消息内 HTML 标签，只按纯文本显示。</p>
              </div>

              <div class="input-group">
                <label class="input-label">
                  <i class="fas fa-crosshairs"></i>
                  <span>焦点渲染</span>
                </label>
                <div class="theme-toggle-group">
                  <button
                    class="theme-btn"
                    :class="{ active: localConfig.adventureFocusRenderEnabled }"
                    @click="localConfig.adventureFocusRenderEnabled = true"
                    @mouseenter="soundManager.playHover()"
                  >
                    开启
                  </button>
                  <button
                    class="theme-btn"
                    :class="{ active: !localConfig.adventureFocusRenderEnabled }"
                    @click="localConfig.adventureFocusRenderEnabled = false"
                    @mouseenter="soundManager.playHover()"
                  >
                    关闭
                  </button>
                </div>
                <p class="input-hint">开启后仅渲染屏幕可视区域内的 HTML 内容，离屏内容静默释放以优化性能。</p>
              </div>

              <div class="input-group">
                <label class="input-label">
                  <i class="fas fa-icons"></i>
                  <span>图标渲染</span>
                </label>
                <div class="theme-toggle-group">
                  <button
                    class="theme-btn"
                    :class="{ active: localConfig.adventureInlineIconRenderEnabled }"
                    @click="localConfig.adventureInlineIconRenderEnabled = true"
                    @mouseenter="soundManager.playHover()"
                  >
                    开启
                  </button>
                  <button
                    class="theme-btn"
                    :class="{ active: !localConfig.adventureInlineIconRenderEnabled }"
                    @click="localConfig.adventureInlineIconRenderEnabled = false"
                    @mouseenter="soundManager.playHover()"
                  >
                    关闭
                  </button>
                </div>
                <p class="input-hint">控制冒险纪行正文中的物品、装备、技能、天赋图标映射显示。关闭后将只显示原始名字文本。</p>
              </div>
            </div>

            <div class="config-group">
              <h4 class="group-title">文本染色设置</h4>

              <div class="input-group">
                <label class="input-label">
                  <i class="fas fa-highlighter"></i>
                  <span>文本染色开关</span>
                </label>
                <div class="theme-toggle-group">
                  <button
                    class="theme-btn"
                    :class="{ active: localConfig.textColorizationEnabled }"
                    @click="localConfig.textColorizationEnabled = true"
                    @mouseenter="soundManager.playHover()"
                  >
                    开启
                  </button>
                  <button
                    class="theme-btn"
                    :class="{ active: !localConfig.textColorizationEnabled }"
                    @click="localConfig.textColorizationEnabled = false"
                    @mouseenter="soundManager.playHover()"
                  >
                    关闭
                  </button>
                </div>
                <p class="input-hint">仅对纯文本消息生效。支持转义符与简单嵌套，不影响 HTML 内容。</p>
              </div>

              <div class="input-group">
                <label class="input-label">
                  <i class="fas fa-swatchbook"></i>
                  <span>当前染色方案</span>
                </label>
                <div class="preset-toolbar">
                  <select v-model="localConfig.activeTextColorizationPresetId" class="text-select preset-select">
                    <option
                      v-for="preset in localConfig.textColorizationPresets"
                      :key="preset.id"
                      :value="preset.id"
                    >
                      {{ preset.name }}
                    </option>
                  </select>
                  <button class="mini-action-btn" @click="handleAddPreset" @mouseenter="soundManager.playHover()">
                    <i class="fas fa-plus"></i>
                    新增方案
                  </button>
                  <button
                    class="mini-action-btn"
                    :disabled="!activeTextColorizationPreset"
                    @click="handleDuplicatePreset"
                    @mouseenter="soundManager.playHover()"
                  >
                    <i class="fas fa-copy"></i>
                    复制方案
                  </button>
                  <button
                    class="mini-action-btn danger-btn"
                    :disabled="localConfig.textColorizationPresets.length <= 1"
                    @click="handleRemovePreset"
                    @mouseenter="soundManager.playHover()"
                  >
                    <i class="fas fa-trash"></i>
                    删除方案
                  </button>
                </div>
                <p class="input-hint">默认已提供中英文引号、直角引号与书名号染色方案，可继续新增自己的规则集。</p>
              </div>

              <div v-if="activeTextColorizationPreset" class="preset-editor">
                <div class="input-group compact-group">
                  <label class="input-label">
                    <i class="fas fa-tag"></i>
                    <span>方案名称</span>
                  </label>
                  <input
                    v-model="activeTextColorizationPreset.name"
                    type="text"
                    class="text-input"
                    placeholder="请输入方案名称"
                  />
                </div>

                <div class="input-group compact-group">
                  <label class="input-label">
                    <i class="fas fa-eye"></i>
                    <span>方案预览</span>
                  </label>
                  <div class="preview-box">
                    <template
                      v-for="(segment, index) in getPresetPreviewSegments(activeTextColorizationPreset)"
                      :key="`${activeTextColorizationPreset.id}_preview_${index}`"
                    >
                      <span
                        class="preview-segment"
                        :style="segment.color ? { color: segment.color } : undefined"
                      >
                        {{ segment.text }}
                      </span>
                    </template>
                  </div>
                  <p class="input-hint">预览文本包含中文引号、英文双引号、直角引号与书名号，便于快速查看效果。</p>
                </div>

                <div class="rules-header">
                  <div class="rules-header-copy">
                    <h5 class="rules-title">染色规则</h5>
                    <p class="rules-hint">规则按顺序匹配；如存在冲突，会优先命中更长的首符号，再按列表顺序处理。</p>
                  </div>
                  <button class="mini-action-btn primary-btn" @click="handleAddRule" @mouseenter="soundManager.playHover()">
                    <i class="fas fa-plus"></i>
                    新增规则
                  </button>
                </div>

                <div v-if="activeTextColorizationPreset.rules.length > 0" class="rules-list">
                  <div
                    v-for="(rule, ruleIndex) in activeTextColorizationPreset.rules"
                    :key="rule.id || `${activeTextColorizationPreset.id}_${ruleIndex}`"
                    class="rule-card"
                    :class="{ 'is-collapsed': !isRuleExpanded(rule, ruleIndex) }"
                  >
                    <div class="rule-card-header" :class="{ collapsed: !isRuleExpanded(rule, ruleIndex) }">
                      <div class="rule-card-main">
                        <button
                          class="icon-action-btn rule-collapse-btn"
                          :class="{ 'is-expanded': isRuleExpanded(rule, ruleIndex) }"
                          @click="toggleRuleExpanded(rule, ruleIndex)"
                          @mouseenter="soundManager.playHover()"
                        >
                          <i
                            class="fas"
                            :class="isRuleExpanded(rule, ruleIndex) ? 'fa-chevron-down' : 'fa-chevron-right'"
                          ></i>
                        </button>

                        <div class="rule-card-title">
                          <span class="rule-index">规则 {{ ruleIndex + 1 }}</span>
                          <span
                            class="rule-badge"
                            :style="getRuleBadgeStyle(rule.color, rule.enabled !== false)"
                          >
                            {{ rule.enabled !== false ? '启用中' : '已停用' }}
                          </span>
                        </div>
                      </div>

                      <div class="rule-card-actions">
                        <button
                          class="icon-action-btn"
                          :disabled="ruleIndex === 0"
                          @click="moveRule(ruleIndex, -1)"
                          @mouseenter="soundManager.playHover()"
                        >
                          <i class="fas fa-arrow-up"></i>
                        </button>
                        <button
                          class="icon-action-btn"
                          :disabled="ruleIndex === activeTextColorizationPreset.rules.length - 1"
                          @click="moveRule(ruleIndex, 1)"
                          @mouseenter="soundManager.playHover()"
                        >
                          <i class="fas fa-arrow-down"></i>
                        </button>
                        <button
                          class="icon-action-btn danger-btn"
                          @click="handleRemoveRule(ruleIndex)"
                          @mouseenter="soundManager.playHover()"
                        >
                          <i class="fas fa-trash"></i>
                        </button>
                      </div>
                    </div>

                    <div v-if="isRuleExpanded(rule, ruleIndex)" class="rule-card-body">
                      <div class="rule-grid">
                        <div class="field-block field-span-2">
                          <label class="sub-label">规则名称</label>
                          <input
                            v-model="rule.name"
                            type="text"
                            class="text-input"
                            placeholder="例如：中文引号对白"
                          />
                        </div>

                        <div class="field-block">
                          <label class="sub-label">首符号</label>
                          <input
                            v-model="rule.startMarker"
                            type="text"
                            class="text-input marker-input"
                            placeholder="“"
                          />
                        </div>

                        <div class="field-block">
                          <label class="sub-label">尾符号</label>
                          <input
                            v-model="rule.endMarker"
                            type="text"
                            class="text-input marker-input"
                            placeholder="”"
                          />
                        </div>

                        <div class="field-block">
                          <label class="sub-label">显示颜色</label>
                          <div class="color-input-row">
                            <input
                              v-model="rule.color"
                              type="text"
                              class="text-input color-text-input"
                              placeholder="#f3d56b"
                              @blur="rule.color = normalizeRuleColor(rule.color)"
                            />
                            <input
                              v-model="rule.color"
                              type="color"
                              class="color-picker"
                            />
                          </div>
                        </div>

                        <div class="field-block">
                          <label class="sub-label">规则状态</label>
                          <div class="compact-toggle-group">
                            <button
                              class="compact-toggle-btn"
                              :class="{ active: rule.enabled !== false }"
                              @click="rule.enabled = true"
                            >
                              开启
                            </button>
                            <button
                              class="compact-toggle-btn"
                              :class="{ active: rule.enabled === false }"
                              @click="rule.enabled = false"
                            >
                              关闭
                            </button>
                          </div>
                        </div>
                      </div>

                      <div class="rule-preview-panel">
                        <span class="sub-label">规则预览</span>
                        <div class="preview-box rule-preview-box">
                          <template
                            v-for="(segment, previewIndex) in getRulePreviewSegments(rule)"
                            :key="`${rule.id || ruleIndex}_preview_${previewIndex}`"
                          >
                            <span
                              class="preview-segment"
                              :style="segment.color ? { color: segment.color } : undefined"
                            >
                              {{ segment.text }}
                            </span>
                          </template>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div v-else class="empty-rules-state">
                  <i class="fas fa-feather-alt"></i>
                  <span>当前方案还没有规则，点击“新增规则”开始配置。</span>
                </div>
              </div>
            </div>
          </div>

          <div class="panel-footer">
            <span class="footer-hint">
              <i class="fas fa-info-circle"></i>
              部分设置可能需要刷新页面生效
            </span>
          </div>
        </div>

        <div class="action-bar">
          <button class="action-btn back-btn" @click="handleClose" @mouseenter="soundManager.playHover()">
            <i class="fas fa-arrow-left"></i>
            <span>返回</span>
          </button>
          <button class="action-btn next-btn" @click="handleSave" @mouseenter="soundManager.playHover()">
            <span>保存配置</span>
            <i class="fas fa-check"></i>
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { computed, reactive, watch } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import { useDialog } from '../composables/useDialog'
import startBg from '../assets/start_bg.jpg'
import {
  DEFAULT_TEXT_COLORIZATION_PREVIEW_TEXT,
  buildTextColorizedSegments,
  createTextColorizationPresetDraft,
  createTextColorizationRuleDraft,
  normalizeTextColorizationSettings,
  sanitizeHexColor
} from '../utils/text-colorization'

const props = defineProps({
  visible: Boolean
})

const emit = defineEmits(['close', 'save'])
const store = useAppStore()
const dialog = useDialog()

const previewText = DEFAULT_TEXT_COLORIZATION_PREVIEW_TEXT

const localConfig = reactive({
  adventureTextSize: 16,
  adventureFontFamily: "'Microsoft YaHei', sans-serif",
  customFontUrl: '',
  customFontFamily: '',
  adventureTheme: 'light',
  adventureMessageLimit: 20,
  adventureHtmlRenderEnabled: true,
  adventureFocusRenderEnabled: false,
  adventureInlineIconRenderEnabled: true,
  textColorizationEnabled: true,
  activeTextColorizationPresetId: '',
  textColorizationPresets: []
})

const ruleExpansionState = reactive({})

const activeTextColorizationPreset = computed(() => {
  if (!Array.isArray(localConfig.textColorizationPresets) || localConfig.textColorizationPresets.length === 0) {
    return null
  }

  return localConfig.textColorizationPresets.find(
    preset => preset.id === localConfig.activeTextColorizationPresetId
  ) || localConfig.textColorizationPresets[0]
})

watch(
  () => props.visible,
  (newVal) => {
    if (newVal) {
      syncLocalConfig(store.globalConfig.theme || {})
    }
  }
)

function cloneValue(value) {
  return JSON.parse(JSON.stringify(value))
}

function getRuleStateKey(presetId, rule, ruleIndex) {
  return `${presetId || 'preset'}::${rule?.id || `rule_${ruleIndex}`}`
}

function resetRuleExpansionState(presets = []) {
  Object.keys(ruleExpansionState).forEach(key => {
    delete ruleExpansionState[key]
  })

  ;(Array.isArray(presets) ? presets : []).forEach(preset => {
    ;(Array.isArray(preset?.rules) ? preset.rules : []).forEach((rule, ruleIndex) => {
      ruleExpansionState[getRuleStateKey(preset.id, rule, ruleIndex)] = false
    })
  })
}

function isRuleExpanded(rule, ruleIndex, presetId = activeTextColorizationPreset.value?.id) {
  return ruleExpansionState[getRuleStateKey(presetId, rule, ruleIndex)] === true
}

function setRuleExpanded(rule, ruleIndex, expanded, presetId = activeTextColorizationPreset.value?.id) {
  ruleExpansionState[getRuleStateKey(presetId, rule, ruleIndex)] = expanded === true
}

function toggleRuleExpanded(rule, ruleIndex) {
  setRuleExpanded(rule, ruleIndex, !isRuleExpanded(rule, ruleIndex))
}

function syncLocalConfig(theme) {
  const textColorizationSettings = normalizeTextColorizationSettings(theme)

  localConfig.adventureTextSize = theme.adventureTextSize || 16
  localConfig.adventureFontFamily = theme.adventureFontFamily || "'Microsoft YaHei', sans-serif"
  localConfig.customFontUrl = theme.customFontUrl || ''
  localConfig.customFontFamily = theme.customFontFamily || ''
  localConfig.adventureTheme = theme.adventureTheme || 'light'
  localConfig.adventureMessageLimit = theme.adventureMessageLimit || 20
  localConfig.adventureHtmlRenderEnabled = theme.adventureHtmlRenderEnabled !== false
  localConfig.adventureFocusRenderEnabled = theme.adventureFocusRenderEnabled === true
  localConfig.adventureInlineIconRenderEnabled = theme.adventureInlineIconRenderEnabled !== false
  localConfig.textColorizationEnabled = textColorizationSettings.textColorizationEnabled !== false
  localConfig.activeTextColorizationPresetId = textColorizationSettings.activeTextColorizationPresetId
  localConfig.textColorizationPresets = cloneValue(textColorizationSettings.textColorizationPresets)
  resetRuleExpansionState(localConfig.textColorizationPresets)
}

function normalizeRuleColor(color) {
  return sanitizeHexColor(color)
}

function getRuleBadgeStyle(color, enabled) {
  const safeColor = sanitizeHexColor(color)
  return {
    color: enabled ? safeColor : 'rgba(255, 255, 255, 0.58)',
    borderColor: enabled ? `${safeColor}66` : 'rgba(255, 255, 255, 0.16)',
    background: enabled ? `${safeColor}1f` : 'rgba(255, 255, 255, 0.06)'
  }
}

function getPresetPreviewSegments(preset) {
  return buildTextColorizedSegments(previewText, preset?.rules || [], { plainTextOnly: true })
}

function getRulePreviewSegments(rule) {
  const startMarker = typeof rule?.startMarker === 'string' && rule.startMarker.length > 0 ? rule.startMarker : '“'
  const endMarker = typeof rule?.endMarker === 'string' && rule.endMarker.length > 0 ? rule.endMarker : '”'
  return buildTextColorizedSegments(
    `旁白：${startMarker}这里的内容会被染色${endMarker}`,
    [{ ...rule, startMarker, endMarker }],
    { plainTextOnly: true }
  )
}

function handleAddPreset() {
  soundManager.playClick()
  const preset = createTextColorizationPresetDraft({
    name: `新染色方案 ${localConfig.textColorizationPresets.length + 1}`
  })
  localConfig.textColorizationPresets = [...localConfig.textColorizationPresets, preset]
  localConfig.activeTextColorizationPresetId = preset.id
  if (preset.rules[0]) {
    setRuleExpanded(preset.rules[0], 0, true, preset.id)
  }
}

function handleDuplicatePreset() {
  if (!activeTextColorizationPreset.value) return

  soundManager.playClick()
  const sourcePreset = cloneValue(activeTextColorizationPreset.value)
  const duplicatedPreset = createTextColorizationPresetDraft({
    name: `${sourcePreset.name || '染色方案'} 副本`,
    rules: Array.isArray(sourcePreset.rules)
      ? sourcePreset.rules.map((rule, index) => createTextColorizationRuleDraft({
          ...rule,
          id: undefined,
          name: rule?.name || `规则 ${index + 1}`
        }))
      : []
  })

  localConfig.textColorizationPresets = [...localConfig.textColorizationPresets, duplicatedPreset]
  localConfig.activeTextColorizationPresetId = duplicatedPreset.id
  resetRuleExpansionState(localConfig.textColorizationPresets)
}

async function handleRemovePreset() {
  if (localConfig.textColorizationPresets.length <= 1) {
    await dialog.alert('至少需要保留一个染色方案。')
    return
  }

  soundManager.playClick()

  const currentIndex = localConfig.textColorizationPresets.findIndex(
    preset => preset.id === localConfig.activeTextColorizationPresetId
  )

  if (currentIndex < 0) return

  const nextPresets = localConfig.textColorizationPresets.filter((_, index) => index !== currentIndex)
  localConfig.textColorizationPresets = nextPresets

  if (nextPresets.length > 0) {
    const nextIndex = Math.min(currentIndex, nextPresets.length - 1)
    localConfig.activeTextColorizationPresetId = nextPresets[nextIndex].id
  }
}

function handleAddRule() {
  if (!activeTextColorizationPreset.value) return

  soundManager.playClick()
  const newRule = createTextColorizationRuleDraft({
    name: `规则 ${activeTextColorizationPreset.value.rules.length + 1}`
  })
  activeTextColorizationPreset.value.rules.push(newRule)
  setRuleExpanded(newRule, activeTextColorizationPreset.value.rules.length - 1, true)
}

function handleRemoveRule(ruleIndex) {
  if (!activeTextColorizationPreset.value) return

  soundManager.playClick()
  activeTextColorizationPreset.value.rules.splice(ruleIndex, 1)
}

function moveRule(ruleIndex, offset) {
  if (!activeTextColorizationPreset.value) return

  const targetIndex = ruleIndex + offset
  const rules = activeTextColorizationPreset.value.rules
  if (targetIndex < 0 || targetIndex >= rules.length) return

  soundManager.playClick()
  const [movedRule] = rules.splice(ruleIndex, 1)
  rules.splice(targetIndex, 0, movedRule)
}

function buildTextColorizationSettingsForSave() {
  const sanitizedPresets = (Array.isArray(localConfig.textColorizationPresets) ? localConfig.textColorizationPresets : [])
    .map((preset, presetIndex) => {
      const presetName = typeof preset?.name === 'string' && preset.name.trim()
        ? preset.name.trim()
        : `方案 ${presetIndex + 1}`

      const sanitizedRules = []

      ;(Array.isArray(preset?.rules) ? preset.rules : []).forEach((rule, ruleIndex) => {
        const startMarker = typeof rule?.startMarker === 'string' ? rule.startMarker : ''
        const endMarker = typeof rule?.endMarker === 'string' ? rule.endMarker : ''
        const hasStart = startMarker.length > 0
        const hasEnd = endMarker.length > 0
        const ruleName = typeof rule?.name === 'string' && rule.name.trim()
          ? rule.name.trim()
          : `规则 ${ruleIndex + 1}`

        if (!hasStart && !hasEnd) {
          return
        }

        if (!hasStart || !hasEnd) {
          throw new Error(`方案“${presetName}”中的规则“${ruleName}”需要同时填写首尾符号。`)
        }

        sanitizedRules.push(
          createTextColorizationRuleDraft({
            ...rule,
            id: rule?.id,
            name: ruleName,
            startMarker,
            endMarker,
            color: sanitizeHexColor(rule?.color),
            enabled: rule?.enabled !== false
          })
        )
      })

      return {
        id: typeof preset?.id === 'string' && preset.id.trim() ? preset.id : undefined,
        name: presetName,
        rules: sanitizedRules
      }
    })
    .map((preset, index) => createTextColorizationPresetDraft({
      ...preset,
      id: preset.id || undefined,
      name: preset.name || `方案 ${index + 1}`,
      rules: preset.rules
    }))

  const normalizedSettings = normalizeTextColorizationSettings({
    textColorizationEnabled: localConfig.textColorizationEnabled,
    activeTextColorizationPresetId: localConfig.activeTextColorizationPresetId,
    textColorizationPresets: sanitizedPresets
  })

  const activePreset = normalizedSettings.textColorizationPresets.find(
    preset => preset.id === normalizedSettings.activeTextColorizationPresetId
  )

  if (normalizedSettings.textColorizationEnabled && (!activePreset || activePreset.rules.length === 0)) {
    throw new Error('当前启用的染色方案至少需要一条完整规则，或者先关闭文本染色。')
  }

  return normalizedSettings
}

function handleClose() {
  soundManager.playClick()
  emit('close')
}

async function handleSave() {
  soundManager.playConfirm()

  if (localConfig.adventureFontFamily === 'custom' && (!localConfig.customFontUrl || !localConfig.customFontFamily)) {
    await dialog.alert('请填写自定义字体的 URL 和名称，或者选择默认字体。')
    return
  }

  let textColorizationSettings
  try {
    textColorizationSettings = buildTextColorizationSettingsForSave()
  } catch (error) {
    await dialog.alert(error?.message || '文本染色配置存在未完成项，请检查后再保存。')
    return
  }

  store.globalConfig.theme = {
    ...store.globalConfig.theme,
    adventureTextSize: localConfig.adventureTextSize,
    adventureFontFamily: localConfig.adventureFontFamily,
    customFontUrl: localConfig.customFontUrl,
    customFontFamily: localConfig.customFontFamily,
    adventureTheme: localConfig.adventureTheme,
    adventureMessageLimit: localConfig.adventureMessageLimit,
    adventureHtmlRenderEnabled: localConfig.adventureHtmlRenderEnabled,
    adventureFocusRenderEnabled: localConfig.adventureFocusRenderEnabled,
    adventureInlineIconRenderEnabled: localConfig.adventureInlineIconRenderEnabled,
    ...textColorizationSettings
  }

  await store.saveGlobalData()
  emit('save')
  emit('close')
}
</script>

<style scoped>
.theme-settings-screen {
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-glow: rgba(212, 168, 83, 0.4);
  --bg-dark: #0f0f1a;
  --text-primary: #ffffff;
  --text-secondary: rgba(255, 255, 255, 0.76);
  --text-dim: rgba(255, 255, 255, 0.48);
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);
  --danger-primary: #d76b6b;
  --danger-glow: rgba(215, 107, 107, 0.28);

  position: fixed;
  inset: 0;
  background: var(--bg-dark);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 200;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.background-layer {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.bg-image {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  filter: blur(8px) brightness(0.4);
  transform: scale(1.1);
}

.bg-gradient {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, transparent 0%, var(--bg-dark) 100%);
}

.bg-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 15, 26, 0.85);
}

.main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 600px;
  display: flex;
  flex-direction: column;
  padding: 20px;
  height: 92vh;
}

.header-section {
  text-align: center;
  margin-bottom: 20px;
  flex-shrink: 0;
}

.header-icon {
  width: 50px;
  height: 50px;
  margin: 0 auto 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 50%;
  box-shadow: 0 0 15px var(--gold-glow);
}

.page-title {
  font-size: 28px;
  color: var(--text-primary);
  margin: 0 0 5px;
  letter-spacing: 2px;
  font-weight: 300;
}

.page-subtitle {
  font-size: 11px;
  color: var(--text-dim);
  letter-spacing: 3px;
  margin-bottom: 10px;
  text-transform: uppercase;
}

.title-decoration {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.deco-line {
  width: 40px;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--gold-primary));
}

.deco-line:last-child {
  background: linear-gradient(90deg, var(--gold-primary), transparent);
}

.deco-diamond {
  width: 6px;
  height: 6px;
  background: var(--gold-primary);
  transform: rotate(45deg);
  box-shadow: 0 0 8px var(--gold-glow);
}

.settings-card {
  position: relative;
  background: var(--glass-bg);
  border-radius: 12px;
  backdrop-filter: blur(10px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex: 1;
  min-height: 0;
}

.card-border {
  position: absolute;
  inset: 0;
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  pointer-events: none;
}

.card-frame {
  position: absolute;
  inset: 6px;
  pointer-events: none;
  opacity: 0.3;
}

.frame-corner {
  position: absolute;
  width: 10px;
  height: 10px;
}

.frame-corner::before,
.frame-corner::after {
  content: '';
  position: absolute;
  background: var(--gold-primary);
}

.corner-tl {
  top: 0;
  left: 0;
}

.corner-tl::before {
  width: 10px;
  height: 1px;
  top: 0;
  left: 0;
}

.corner-tl::after {
  width: 1px;
  height: 10px;
  top: 0;
  left: 0;
}

.corner-tr {
  top: 0;
  right: 0;
}

.corner-tr::before {
  width: 10px;
  height: 1px;
  top: 0;
  right: 0;
}

.corner-tr::after {
  width: 1px;
  height: 10px;
  top: 0;
  right: 0;
}

.corner-bl {
  bottom: 0;
  left: 0;
}

.corner-bl::before {
  width: 10px;
  height: 1px;
  bottom: 0;
  left: 0;
}

.corner-bl::after {
  width: 1px;
  height: 10px;
  bottom: 0;
  left: 0;
}

.corner-br {
  bottom: 0;
  right: 0;
}

.corner-br::before {
  width: 10px;
  height: 1px;
  bottom: 0;
  right: 0;
}

.corner-br::after {
  width: 1px;
  height: 10px;
  bottom: 0;
  right: 0;
}

.panel-content {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.config-group {
  margin-bottom: 24px;
}

.group-title {
  font-size: 14px;
  color: var(--gold-primary);
  margin-bottom: 15px;
  border-bottom: 1px solid rgba(212, 168, 83, 0.2);
  padding-bottom: 5px;
}

.input-group {
  margin-bottom: 20px;
}

.compact-group {
  margin-bottom: 0;
}

.input-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.input-label i {
  color: var(--gold-primary);
  font-size: 12px;
}

.range-control {
  display: flex;
  align-items: center;
  gap: 15px;
  background: rgba(0, 0, 0, 0.2);
  padding: 10px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.gold-slider {
  flex: 1;
  accent-color: var(--gold-primary);
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
}

.value-display {
  font-family: monospace;
  color: var(--gold-light);
  width: 50px;
  text-align: right;
}

.font-select-wrapper {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.text-select,
.text-input {
  width: 100%;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  padding: 10px 12px;
  color: var(--text-primary);
  font-size: 13px;
  outline: none;
}

.text-select:focus,
.text-input:focus {
  border-color: var(--gold-primary);
  background: rgba(0, 0, 0, 0.5);
}

.custom-font-input {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 6px;
}

.theme-toggle-group {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.theme-btn {
  flex: 1;
  min-width: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 12px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  color: var(--text-dim);
  cursor: pointer;
  transition: all 0.3s;
}

.theme-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.05);
  color: var(--text-secondary);
}

.theme-btn.active {
  background: rgba(212, 168, 83, 0.1);
  border-color: var(--gold-primary);
  color: var(--gold-primary);
}

.theme-btn:disabled,
.mini-action-btn:disabled,
.icon-action-btn:disabled,
.compact-toggle-btn:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.input-hint {
  font-size: 11px;
  color: var(--text-dim);
  margin-top: 6px;
  line-height: 1.5;
}

.preset-toolbar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) repeat(3, auto);
  gap: 10px;
  align-items: center;
}

.preset-select {
  min-width: 0;
}

.preset-editor {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 18px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(0, 0, 0, 0.18);
}

.preview-box {
  background: rgba(0, 0, 0, 0.28);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  padding: 14px 16px;
  line-height: 1.8;
  white-space: pre-wrap;
  color: var(--text-primary);
  min-height: 64px;
}

.preview-segment {
  white-space: pre-wrap;
}

.rules-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.rules-header-copy {
  min-width: 0;
}

.rules-title {
  margin: 0;
  font-size: 14px;
  color: var(--text-primary);
}

.rules-hint {
  margin-top: 6px;
  font-size: 11px;
  line-height: 1.5;
  color: var(--text-dim);
}

.rules-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.rule-card {
  padding: 14px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.rule-card.is-collapsed {
  padding-bottom: 12px;
}

.rule-card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.rule-card-header.collapsed {
  margin-bottom: 0;
}

.rule-card-main {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.rule-collapse-btn.is-expanded {
  border-color: rgba(212, 168, 83, 0.4);
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.08);
}

.rule-card-title {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.rule-index {
  font-size: 13px;
  color: var(--gold-light);
}

.rule-badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid transparent;
  font-size: 11px;
}

.rule-card-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.rule-card-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.rule-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.field-block {
  min-width: 0;
}

.field-span-2 {
  grid-column: span 2;
}

.sub-label {
  display: block;
  margin-bottom: 6px;
  font-size: 12px;
  color: var(--text-dim);
}

.marker-input {
  text-align: center;
  font-family: 'Consolas', 'Courier New', monospace;
}

.color-input-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.color-text-input {
  min-width: 0;
}

.color-picker {
  width: 48px;
  min-width: 48px;
  height: 40px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  background: transparent;
  padding: 0;
  cursor: pointer;
}

.compact-toggle-group {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.compact-toggle-btn,
.mini-action-btn,
.icon-action-btn {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(0, 0, 0, 0.28);
  color: var(--text-secondary);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.25s ease;
}

.compact-toggle-btn {
  padding: 10px 12px;
  font-size: 12px;
}

.compact-toggle-btn.active {
  border-color: var(--gold-primary);
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.12);
}

.mini-action-btn {
  padding: 10px 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 12px;
  white-space: nowrap;
}

.icon-action-btn {
  width: 40px;
  height: 40px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.mini-action-btn:hover:not(:disabled),
.icon-action-btn:hover:not(:disabled),
.compact-toggle-btn:hover:not(:disabled) {
  border-color: rgba(212, 168, 83, 0.5);
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.06);
}

.primary-btn {
  border-color: rgba(212, 168, 83, 0.35);
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1);
}

.danger-btn {
  border-color: rgba(215, 107, 107, 0.25);
  color: #f0b2b2;
}

.danger-btn:hover:not(:disabled) {
  border-color: rgba(215, 107, 107, 0.45);
  background: rgba(215, 107, 107, 0.12);
  box-shadow: 0 0 12px var(--danger-glow);
}

.rule-preview-panel {
  margin-top: 14px;
}

.rule-preview-box {
  min-height: 54px;
}

.empty-rules-state {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px;
  border-radius: 10px;
  border: 1px dashed rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.03);
  color: var(--text-dim);
  font-size: 13px;
}

.empty-rules-state i {
  color: var(--gold-primary);
}

.panel-footer {
  padding: 14px;
  text-align: center;
  border-top: 1px solid rgba(212, 168, 83, 0.15);
  background: rgba(212, 168, 83, 0.02);
}

.footer-hint {
  font-size: 12px;
  color: var(--text-dim);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.footer-hint i {
  color: var(--gold-primary);
}

.action-bar {
  margin-top: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.action-btn {
  background: transparent;
  border: none;
  padding: 10px 20px;
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 12px;
  transition: all 0.3s;
  color: var(--text-secondary);
  opacity: 0.8;
}

.action-btn:hover {
  opacity: 1;
  color: var(--text-primary);
  text-shadow: 0 0 10px rgba(255, 255, 255, 0.3);
}

.next-btn {
  color: var(--gold-primary);
  font-weight: 500;
}

.next-btn:hover {
  color: var(--gold-light);
  text-shadow: 0 0 10px var(--gold-glow);
}

.settings-enter-active,
.settings-leave-active {
  transition: opacity 0.4s ease;
}

.settings-enter-from,
.settings-leave-to {
  opacity: 0;
}

@media (max-width: 900px) {
  .main-content {
    max-width: 100%;
  }

  .preset-toolbar {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .preset-select {
    grid-column: 1 / -1;
  }

  .rule-grid {
    grid-template-columns: 1fr;
  }

  .field-span-2 {
    grid-column: span 1;
  }
}

@media (max-width: 768px) {
  .main-content {
    padding: 14px;
    height: 100vh;
  }

  .panel-content {
    padding: 16px;
  }

  .theme-toggle-group,
  .action-bar,
  .rules-header {
    flex-direction: column;
    align-items: stretch;
  }

  .theme-btn,
  .mini-action-btn {
    width: 100%;
  }

  .preset-toolbar {
    grid-template-columns: 1fr;
  }

  .color-input-row {
    flex-direction: column;
    align-items: stretch;
  }

  .color-picker {
    width: 100%;
    min-width: 0;
  }

  .rule-card-header {
    flex-direction: column;
  }

  .rule-card-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .action-btn {
    justify-content: center;
    width: 100%;
  }

  .page-title {
    font-size: 24px;
  }
}
</style>