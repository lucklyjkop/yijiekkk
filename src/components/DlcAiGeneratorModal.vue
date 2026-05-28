<template>
  <Transition name="ai-modal">
    <div v-if="visible" class="ai-modal-overlay" @click.self="handleOverlayClick">
      <div class="ai-modal-container" :class="{ 'is-generating': phase === 'generating' }">
        <!-- 浮动装饰曲奇碎片 -->
        <div class="floating-crumbs">
          <span v-for="i in 12" :key="i" class="crumb" :style="getCrumbStyle(i)"></span>
        </div>

        <!-- 标题栏 -->
        <header class="ai-modal-header">
          <div class="ai-header-left">
            <div class="ai-header-icon jelly-hover">
              <i class="fas fa-cookie-bite"></i>
              <span class="icon-sparkle s1">✦</span>
              <span class="icon-sparkle s2">✦</span>
              <span class="icon-sparkle s3">✧</span>
            </div>
            <div class="ai-header-text">
              <h3 class="ai-header-title">AI DLC 生成器</h3>
              <p class="ai-header-subtitle">AI · DLC · GENERATOR</p>
            </div>
          </div>
          <button type="button" class="ai-close-btn jelly-hover" @click="handleClose">
            <i class="fas fa-times"></i>
          </button>
        </header>

        <!-- 输入阶段 -->
        <div v-if="phase === 'input'" class="ai-modal-body">
          <div class="ai-input-section">
            <div class="ai-input-intro jelly-in">
              <div class="intro-cookie">🍪</div>
              <div class="intro-text">
                <h4>描述你的 DLC 构想</h4>
                <p>告诉 AI 你想要什么样的世界观、种族、时代和玩法。AI 将逐步为你生成完整的 DLC 数据包。</p>
              </div>
            </div>

            <div class="ai-textarea-wrap jelly-in" style="animation-delay: 0.1s">
              <textarea
                ref="descriptionInput"
                v-model="description"
                class="ai-textarea"
                rows="6"
                placeholder="例如：一个以蒸汽朋克为主题的世界，人类与机械种族共存。世界经历了三个纪元——蒸汽黎明、齿轮鼎盛和锈蚀黄昏。机械种族拥有强大的体质但缺乏魔法天赋……"
                :disabled="generator.isGenerating.value"
              ></textarea>
              <div class="ai-textarea-counter">{{ description.length }} 字</div>
            </div>

            <div class="ai-input-tips jelly-in" style="animation-delay: 0.2s">
              <div class="tip-item">
                <span class="tip-emoji">💡</span>
                <span>描述越详细，AI 生成越精准。建议包含：世界观、种族、时代、核心冲突。</span>
              </div>
              <div class="tip-item">
                <span class="tip-emoji">⏱️</span>
                <span>完成全部 9 个步骤预计需要 3-8 分钟，取决于 AI 响应速度。</span>
              </div>
            </div>

            <div class="ai-input-actions jelly-in" style="animation-delay: 0.3s">
              <button
                type="button"
                class="ai-btn expand-btn jelly-hover"
                :class="{ active: showExpandPanel }"
                @click="showExpandPanel = !showExpandPanel"
              >
                <i class="fas fa-magic"></i>
                <span>AI 扩充</span>
              </button>
              <div class="actions-spacer"></div>
              <button type="button" class="ai-btn secondary jelly-hover" @click="handleClose">
                <i class="fas fa-times"></i>
                <span>取消</span>
              </button>
              <button
                type="button"
                class="ai-btn primary jelly-hover"
                :class="{ 'cookie-ready': description.trim().length > 0 }"
                :disabled="!description.trim()"
                @click="handleStartGeneration"
              >
                <span class="btn-cookie">🍪</span>
                <span>开始生成</span>
              </button>
            </div>

            <!-- 输入阶段扩充面板 -->
            <Transition name="expand-panel">
              <div v-if="showExpandPanel" class="expand-panel jelly-in">
                <div class="expand-panel-header">
                  <h5>选择要扩充的板块</h5>
                  <button type="button" class="expand-close" @click="showExpandPanel = false">
                    <i class="fas fa-times"></i>
                  </button>
                </div>
                <div class="expand-sections">
                  <button
                    v-for="step in generator.GENERATION_STEPS"
                    :key="'expand-input-'+step.id"
                    type="button"
                    class="expand-section-btn jelly-hover"
                    :class="{
                      selected: expandTargetSection === step.id,
                      expanding: generator.isExpanding.value && generator.expandingSection.value === step.id
                    }"
                    @click="expandTargetSection = step.id"
                    :disabled="generator.isExpanding.value"
                  >
                    <i :class="step.icon"></i>
                    <span>{{ step.label }}</span>
                    <span v-if="generator.isExpanding.value && generator.expandingSection.value === step.id" class="expanding-dot">
                      <span class="dot-pulse"></span>
                    </span>
                  </button>
                </div>
                <div class="expand-prompt-area">
                  <textarea
                    v-model="expandPrompt"
                    class="expand-textarea"
                    rows="3"
                    placeholder="描述你想要扩充或修改的方向（留空则自动扩充更多内容）"
                    :disabled="generator.isExpanding.value"
                  ></textarea>
                  <button
                    type="button"
                    class="ai-btn primary small jelly-hover"
                    :disabled="!expandTargetSection || generator.isExpanding.value"
                    @click="handleExpand"
                  >
                    <i class="fas fa-wand-magic-sparkles"></i>
                    <span>{{ generator.isExpanding.value ? '扩充中...' : '开始扩充' }}</span>
                  </button>
                </div>
              </div>
            </Transition>
          </div>
        </div>

        <!-- 生成进行中 -->
        <div v-else-if="phase === 'generating'" class="ai-modal-body">
          <!-- 顶部曲奇步骤轨道（含摘要信息） -->
          <div class="cookie-progress-scene">
            <div class="cookie-track">
              <div
                v-for="(step, idx) in generator.GENERATION_STEPS"
                :key="step.id"
                class="cookie-item"
                :class="{
                  eaten: generator.stepStatuses.value[idx] === 'done',
                  eating: idx === generator.currentStepIndex.value,
                  error: generator.stepStatuses.value[idx] === 'error',
                  skipped: generator.stepStatuses.value[idx] === 'skipped',
                  waiting: generator.stepStatuses.value[idx] === 'pending' && idx > generator.currentStepIndex.value
                }"
                @click="handleStepClick(idx)"
              >
                <div class="cookie-body">
                  <div class="cookie-face">
                    <template v-if="generator.stepStatuses.value[idx] === 'done'">
                      <div class="bite-mark"></div>
                      <span class="crumb-particle p1">·</span>
                      <span class="crumb-particle p2">·</span>
                      <span class="crumb-particle p3">·</span>
                    </template>
                    <template v-else-if="generator.stepStatuses.value[idx] === 'skipped'">
                      <i class="fas fa-forward skip-icon"></i>
                    </template>
                    <template v-else-if="idx === generator.currentStepIndex.value">
                      <div class="cookie-chomp"></div>
                    </template>
                    <template v-else>
                      <span class="cookie-chip c1"></span>
                      <span class="cookie-chip c2"></span>
                      <span class="cookie-chip c3"></span>
                    </template>
                  </div>
                </div>
                <span class="cookie-label">{{ step.label }}</span>
                <!-- 步骤完成摘要（Tooltip气泡） -->
                <div v-if="generator.stepSummaries.value[idx]" class="cookie-tooltip">
                  {{ generator.stepSummaries.value[idx] }}
                </div>
              </div>
            </div>

            <!-- 进度条 -->
            <div class="crumb-progress-bar">
              <div class="crumb-fill" :style="{ width: generator.progressPercent.value + '%' }">
                <span class="crumb-fill-shimmer"></span>
              </div>
            </div>
            <div class="progress-text">
              进度：{{ generator.completedSteps.value }} / {{ generator.totalSteps.value }}
              <span v-if="generator.isPaused.value" class="pause-badge jelly-hover">⏸ 已暂停</span>
            </div>
          </div>

          <!-- 中央大曲奇 + 当前步骤信息 -->
          <div class="central-area">
            <div class="big-cookie-wrapper jelly-in">
              <div class="big-cookie-container">
                <!-- 拟真曲奇 SVG -->
                <svg class="realistic-cookie" viewBox="0 0 200 200">
                  <!-- 曲奇主体 -->
                  <circle cx="100" cy="100" r="88" fill="url(#cookieGrad)" stroke="#a0804a" stroke-width="2"/>
                  <!-- 曲奇纹理 -->
                  <circle cx="100" cy="100" r="88" fill="url(#cookieTexture)" opacity="0.3"/>
                  <!-- 边缘凹凸 -->
                  <circle cx="100" cy="100" r="86" fill="none" stroke="#c8a06a" stroke-width="1" stroke-dasharray="4 6" opacity="0.4"/>
                  <!-- 9瓣扇区（完成部分） -->
                  <path
                    v-for="(step, idx) in generator.GENERATION_STEPS"
                    :key="'slice-'+step.id"
                    :d="getSlicePath(idx, 9, 86)"
                    :class="[
                      'cookie-slice',
                      { filled: generator.stepStatuses.value[idx] === 'done' },
                      { active: idx === generator.currentStepIndex.value },
                      { error: generator.stepStatuses.value[idx] === 'error' },
                      { skipped: generator.stepStatuses.value[idx] === 'skipped' }
                    ]"
                    :style="{ animationDelay: (idx * 0.06) + 's' }"
                  />
                  <!-- 分割线 -->
                  <line
                    v-for="idx in 9"
                    :key="'line-'+idx"
                    x1="100" y1="100"
                    :x2="getSliceLineX(idx)"
                    :y2="getSliceLineY(idx)"
                    stroke="#b8945a" stroke-width="1" opacity="0.35"
                  />
                  <!-- 巧克力碎片 -->
                  <circle cx="62" cy="58" r="5" fill="#5c3d1a" opacity="0.6"/>
                  <circle cx="135" cy="65" r="4.5" fill="#4a2e10" opacity="0.5"/>
                  <circle cx="80" cy="135" r="4" fill="#5c3d1a" opacity="0.55"/>
                  <circle cx="145" cy="125" r="5" fill="#4a2e10" opacity="0.45"/>
                  <circle cx="55" cy="115" r="3.5" fill="#5c3d1a" opacity="0.5"/>
                  <circle cx="115" cy="48" r="4" fill="#4a2e10" opacity="0.4"/>
                  <circle cx="125" cy="150" r="3.5" fill="#5c3d1a" opacity="0.5"/>
                  <circle cx="78" cy="78" r="3" fill="#4a2e10" opacity="0.35"/>
                  <!-- 中心计数 -->
                  <text x="100" y="95" text-anchor="middle" font-size="32" font-weight="900" fill="#2a1f0e" filter="url(#textShadow)">
                    {{ generator.completedSteps.value }}
                  </text>
                  <text x="100" y="118" text-anchor="middle" font-size="12" fill="#6b5d45" font-weight="700">
                    / {{ generator.totalSteps.value }} 完成
                  </text>
                  <!-- 渐变定义 -->
                  <defs>
                    <radialGradient id="cookieGrad" cx="40%" cy="35%" r="65%">
                      <stop offset="0%" stop-color="#e8d0a0"/>
                      <stop offset="50%" stop-color="#d4b878"/>
                      <stop offset="100%" stop-color="#c09850"/>
                    </radialGradient>
                    <pattern id="cookieTexture" width="12" height="12" patternUnits="userSpaceOnUse">
                      <circle cx="3" cy="3" r="1" fill="#b8945a" opacity="0.3"/>
                      <circle cx="9" cy="9" r="0.8" fill="#a08040" opacity="0.2"/>
                      <circle cx="6" cy="1" r="0.5" fill="#b8945a" opacity="0.15"/>
                    </pattern>
                    <filter id="textShadow">
                      <feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="#00000033"/>
                    </filter>
                  </defs>
                </svg>
                <!-- 吃曲奇动画覆盖 -->
                <div v-if="generator.isGenerating.value" class="cookie-eating-anim">
                  <span class="bite-sparkle s1">✧</span>
                  <span class="bite-sparkle s2">✦</span>
                  <span class="bite-sparkle s3">✧</span>
                </div>
              </div>
            </div>

            <!-- 当前步骤详情卡片 -->
            <div v-if="generator.currentStep.value" class="ai-current-step jelly-in">
              <div class="current-step-header">
                <div class="current-step-info">
                  <div class="step-icon-wrap">
                    <i :class="generator.currentStep.value.icon"></i>
                  </div>
                  <div>
                    <h4>{{ generator.currentStep.value.label }}</h4>
                    <p>{{ generator.currentStep.value.desc }}</p>
                  </div>
                </div>
                <div class="current-step-phase">
                  <span v-if="generator.streamingPhase.value === 'generating'" class="phase-badge generating jelly-hover">
                    <span class="phase-emoji">✨</span> 生成中
                  </span>
                  <span v-else-if="generator.streamingPhase.value === 'checking'" class="phase-badge checking jelly-hover">
                    <span class="phase-emoji">🔍</span> 自检中
                  </span>
                  <span v-else-if="generator.stepStatuses.value[generator.currentStepIndex.value] === 'saving'" class="phase-badge saving jelly-hover">
                    <span class="phase-emoji">💾</span> 保存中
                  </span>
                </div>
              </div>

              <!-- 流式文本输出 -->
              <div class="ai-stream-output" ref="streamOutputRef">
                <pre class="stream-text">{{ generator.streamingText.value || '等待 AI 响应...' }}<span class="stream-cursor">▊</span></pre>
              </div>
            </div>
          </div>

          <!-- 操作按钮区 -->
          <div class="ai-gen-actions">
            <!-- 上一步 -->
            <button
              type="button"
              class="ai-btn icon-btn jelly-hover"
              :disabled="generator.currentStepIndex.value <= 0"
              @click="generator.skipToPrev()"
              title="上一步"
            >
              <i class="fas fa-step-backward"></i>
            </button>

            <button
              v-if="!generator.isPaused.value"
              type="button"
              class="ai-btn secondary jelly-hover"
              @click="generator.pauseGeneration()"
            >
              <i class="fas fa-pause"></i>
              <span>暂停</span>
            </button>
            <button
              v-else
              type="button"
              class="ai-btn primary jelly-hover"
              @click="generator.resumeGeneration()"
            >
              <i class="fas fa-play"></i>
              <span>继续</span>
            </button>

            <button type="button" class="ai-btn danger jelly-hover" @click="handleCancelGeneration">
              <i class="fas fa-stop"></i>
              <span>取消</span>
            </button>

            <!-- 下一步 -->
            <button
              type="button"
              class="ai-btn icon-btn jelly-hover"
              :disabled="generator.currentStepIndex.value >= generator.totalSteps.value - 1"
              @click="generator.skipToNext()"
              title="跳过当前步骤"
            >
              <i class="fas fa-step-forward"></i>
            </button>
          </div>

          <!-- AI 扩充按钮 -->
          <div class="ai-expand-section" v-if="generator.generatedPackId.value">
            <button
              type="button"
              class="ai-btn expand-btn jelly-hover"
              :class="{ active: showExpandPanel }"
              @click="showExpandPanel = !showExpandPanel"
            >
              <i class="fas fa-magic"></i>
              <span>AI 扩充</span>
            </button>

            <!-- 扩充面板 -->
            <Transition name="expand-panel">
              <div v-if="showExpandPanel" class="expand-panel jelly-in">
                <div class="expand-panel-header">
                  <h5>选择要扩充的板块</h5>
                  <button type="button" class="expand-close" @click="showExpandPanel = false">
                    <i class="fas fa-times"></i>
                  </button>
                </div>
                <div class="expand-sections">
                  <button
                    v-for="step in generator.GENERATION_STEPS"
                    :key="'expand-'+step.id"
                    type="button"
                    class="expand-section-btn jelly-hover"
                    :class="{
                      selected: expandTargetSection === step.id,
                      expanding: generator.isExpanding.value && generator.expandingSection.value === step.id
                    }"
                    @click="expandTargetSection = step.id"
                    :disabled="generator.isExpanding.value"
                  >
                    <i :class="step.icon"></i>
                    <span>{{ step.label }}</span>
                    <span v-if="generator.isExpanding.value && generator.expandingSection.value === step.id" class="expanding-dot">
                      <span class="dot-pulse"></span>
                    </span>
                  </button>
                </div>
                <div class="expand-prompt-area">
                  <textarea
                    v-model="expandPrompt"
                    class="expand-textarea"
                    rows="3"
                    placeholder="描述你想要扩充或修改的方向（留空则自动扩充更多内容）"
                    :disabled="generator.isExpanding.value"
                  ></textarea>
                  <button
                    type="button"
                    class="ai-btn primary small jelly-hover"
                    :disabled="!expandTargetSection || generator.isExpanding.value"
                    @click="handleExpand"
                  >
                    <i class="fas fa-wand-magic-sparkles"></i>
                    <span>{{ generator.isExpanding.value ? '扩充中...' : '开始扩充' }}</span>
                  </button>
                </div>
              </div>
            </Transition>
          </div>
        </div>

        <!-- 生成完成 -->
        <div v-else-if="phase === 'complete'" class="ai-modal-body">
          <div class="ai-complete-section">
            <div class="complete-cookie-stack">
              <span class="big-cookie jelly-in">🎂</span>
              <div class="confetti-burst">
                <span v-for="i in 20" :key="i" class="confetti" :style="getConfettiStyle(i)"></span>
              </div>
            </div>
            <h4 class="complete-title jelly-in" style="animation-delay:0.15s">生成完成！</h4>
            <p class="complete-desc jelly-in" style="animation-delay:0.25s">
              AI 已完成所有 {{ generator.completedSteps.value }} 个步骤。
              你可以在编辑器中查看和调整。
            </p>

            <!-- 结果摘要 -->
            <div class="complete-summary jelly-in" style="animation-delay:0.35s">
              <div
                v-for="(step, idx) in generator.GENERATION_STEPS"
                :key="step.id"
                class="summary-item"
                :class="{
                  error: generator.stepStatuses.value[idx] === 'error',
                  skipped: generator.stepStatuses.value[idx] === 'skipped'
                }"
              >
                <span class="summary-emoji">{{ getSummaryEmoji(generator.stepStatuses.value[idx]) }}</span>
                <span class="summary-label">{{ step.label }}</span>
                <span class="summary-text">{{ generator.stepSummaries.value[idx] || generator.stepErrors.value[idx] || '-' }}</span>
              </div>
            </div>

            <!-- 完成后的扩充区域 -->
            <div class="complete-expand-section jelly-in" style="animation-delay:0.4s">
              <button
                type="button"
                class="ai-btn expand-btn jelly-hover"
                :class="{ active: showExpandPanel }"
                @click="showExpandPanel = !showExpandPanel"
              >
                <i class="fas fa-magic"></i>
                <span>AI 扩充指定板块</span>
              </button>

              <Transition name="expand-panel">
                <div v-if="showExpandPanel" class="expand-panel jelly-in">
                  <div class="expand-panel-header">
                    <h5>选择要扩充的板块</h5>
                    <button type="button" class="expand-close" @click="showExpandPanel = false">
                      <i class="fas fa-times"></i>
                    </button>
                  </div>
                  <div class="expand-sections">
                    <button
                      v-for="step in generator.GENERATION_STEPS"
                      :key="'expand2-'+step.id"
                      type="button"
                      class="expand-section-btn jelly-hover"
                      :class="{
                        selected: expandTargetSection === step.id,
                        expanding: generator.isExpanding.value && generator.expandingSection.value === step.id
                      }"
                      @click="expandTargetSection = step.id"
                      :disabled="generator.isExpanding.value"
                    >
                      <i :class="step.icon"></i>
                      <span>{{ step.label }}</span>
                    </button>
                  </div>
                  <div class="expand-prompt-area">
                    <textarea
                      v-model="expandPrompt"
                      class="expand-textarea"
                      rows="3"
                      placeholder="描述你想要扩充或修改的方向（留空则自动扩充更多内容）"
                      :disabled="generator.isExpanding.value"
                    ></textarea>
                    <button
                      type="button"
                      class="ai-btn primary small jelly-hover"
                      :disabled="!expandTargetSection || generator.isExpanding.value"
                      @click="handleExpand"
                    >
                      <i class="fas fa-wand-magic-sparkles"></i>
                      <span>{{ generator.isExpanding.value ? '扩充中...' : '开始扩充' }}</span>
                    </button>
                  </div>
                </div>
              </Transition>
            </div>

            <div class="complete-actions jelly-in" style="animation-delay:0.5s">
              <button type="button" class="ai-btn primary jelly-hover" @click="handleFinish">
                <i class="fas fa-edit"></i>
                <span>前往编辑器查看</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 全局错误 -->
        <div v-if="generator.globalError.value" class="ai-global-error jelly-in">
          <span>⚠️</span>
          <span>{{ generator.globalError.value }}</span>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useDlcAiGenerator } from '../composables/useDlcAiGenerator'

const props = defineProps({
  visible: { type: Boolean, default: false },
  dlcId: { type: String, default: '' }
})

const emit = defineEmits(['close', 'generated'])

const generator = useDlcAiGenerator()
const description = ref('')
const descriptionInput = ref(null)
const streamOutputRef = ref(null)

// 扩充相关
const showExpandPanel = ref(false)
const expandTargetSection = ref('')
const expandPrompt = ref('')

const phase = computed(() => {
  if (generator.isGenerating.value) return 'generating'
  if (generator.isComplete.value && generator.generatedPackId.value) return 'complete'
  return 'input'
})

watch(() => generator.streamingText.value, async () => {
  await nextTick()
  if (streamOutputRef.value) {
    streamOutputRef.value.scrollTop = streamOutputRef.value.scrollHeight
  }
})

watch(() => props.visible, async (val) => {
  if (val) {
    await nextTick()
    descriptionInput.value?.focus()
  }
})

function getCrumbStyle(i) {
  const size = 3 + Math.random() * 6
  return {
    width: size + 'px',
    height: size + 'px',
    left: Math.random() * 100 + '%',
    top: Math.random() * 100 + '%',
    animationDelay: (Math.random() * 8) + 's',
    animationDuration: (6 + Math.random() * 10) + 's',
    opacity: 0.15 + Math.random() * 0.25
  }
}

function getSlicePath(index, total, radius) {
  const cx = 100, cy = 100
  const angle = 360 / total
  const startAngle = (index * angle - 90) * Math.PI / 180
  const endAngle = ((index + 1) * angle - 90) * Math.PI / 180
  const x1 = cx + radius * Math.cos(startAngle)
  const y1 = cy + radius * Math.sin(startAngle)
  const x2 = cx + radius * Math.cos(endAngle)
  const y2 = cy + radius * Math.sin(endAngle)
  const largeArc = angle > 180 ? 1 : 0
  return `M ${cx},${cy} L ${x1},${y1} A ${radius},${radius} 0 ${largeArc},1 ${x2},${y2} Z`
}

function getSliceLineX(idx) {
  return 100 + 86 * Math.cos((idx * 40 - 90) * Math.PI / 180)
}
function getSliceLineY(idx) {
  return 100 + 86 * Math.sin((idx * 40 - 90) * Math.PI / 180)
}

function getConfettiStyle(i) {
  const colors = ['#d4a853', '#e8c06a', '#c8bda8', '#a08040', '#8b6e3e', '#ff9f43', '#ee5a24']
  return {
    '--x': (Math.random() * 200 - 100) + 'px',
    '--y': (Math.random() * -200 - 50) + 'px',
    '--r': (Math.random() * 720 - 360) + 'deg',
    backgroundColor: colors[i % colors.length],
    animationDelay: (Math.random() * 0.5) + 's'
  }
}

function getSummaryEmoji(status) {
  if (status === 'done') return '🍪'
  if (status === 'skipped') return '⏭️'
  if (status === 'error') return '💔'
  return '⏳'
}

function handleStepClick(idx) {
  // 点击已完成的步骤可以查看摘要（未来扩展）
}

function handleStartGeneration() {
  if (!description.value.trim()) return
  generator.startGeneration(description.value.trim(), props.dlcId || null)
}

function handleCancelGeneration() {
  generator.cancelGeneration()
}

function handleClose() {
  if (generator.isGenerating.value) {
    generator.cancelGeneration()
  }
  emit('close')
}

function handleOverlayClick() {
  if (!generator.isGenerating.value) {
    handleClose()
  }
}

function handleFinish() {
  emit('generated', generator.generatedPackId.value)
  emit('close')
}

function handleExpand() {
  if (!expandTargetSection.value) return
  generator.expandSection(expandTargetSection.value, expandPrompt.value || '')
  expandPrompt.value = ''
}
</script>

<style scoped>
/* ─── 果冻效果基础 ──────────────────────────────── */
.jelly-hover {
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.jelly-hover:hover {
  transform: scale(1.05);
}
.jelly-hover:active {
  transform: scale(0.95);
  transition-duration: 0.1s;
}

.jelly-in {
  animation: jellyBounceIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
@keyframes jellyBounceIn {
  0% { opacity: 0; transform: scale(0.6) translateY(15px); }
  50% { transform: scale(1.06) translateY(-3px); }
  70% { transform: scale(0.97) translateY(1px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}

/* ─── 覆盖层 ──────────────────────────────────────── */
.ai-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(42, 31, 14, 0.55);
  backdrop-filter: blur(10px);
  padding: 20px;
}

.ai-modal-container {
  position: relative;
  width: 100%;
  max-width: 820px;
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(165deg, #faf3e6 0%, #f0e8d5 30%, #e8dfc8 70%, #ddd4bd 100%);
  border: 3px solid #2a1f0e;
  border-radius: 28px;
  box-shadow:
    6px 6px 0 rgba(42, 31, 14, 0.6),
    0 20px 60px rgba(42, 31, 14, 0.25),
    inset 0 2px 0 rgba(255, 255, 255, 0.4);
  overflow: hidden;
}

/* ─── 浮动曲奇碎片 ─────────────────────────────── */
.floating-crumbs {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 0;
}
.crumb {
  position: absolute;
  border-radius: 50%;
  background: #d4a853;
  animation: crumbFloat linear infinite;
}
@keyframes crumbFloat {
  0% { transform: translateY(0) rotate(0deg); }
  25% { transform: translateY(-20px) rotate(90deg); }
  50% { transform: translateY(-10px) rotate(180deg); }
  75% { transform: translateY(-30px) rotate(270deg); }
  100% { transform: translateY(0) rotate(360deg); }
}

/* ─── 标题栏 ──────────────────────────────────────── */
.ai-modal-header {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 22px;
  background: linear-gradient(135deg, #2a1f0e 0%, #3d2f1a 100%);
  border-bottom: 3px solid #2a1f0e;
}

.ai-header-left {
  display: flex;
  align-items: center;
  gap: 14px;
}

.ai-header-icon {
  position: relative;
  width: 46px;
  height: 46px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #d4a853, #e8c06a);
  border-radius: 14px;
  font-size: 22px;
  color: #2a1f0e;
  border: 2px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 4px 12px rgba(212, 168, 83, 0.4);
}

.icon-sparkle {
  position: absolute;
  font-size: 10px;
  color: #ffeaa7;
  animation: sparkleFloat 2s ease-in-out infinite;
}
.icon-sparkle.s1 { top: -4px; right: -2px; animation-delay: 0s; }
.icon-sparkle.s2 { bottom: -2px; left: -3px; animation-delay: 0.7s; }
.icon-sparkle.s3 { top: 2px; right: -6px; animation-delay: 1.3s; font-size: 8px; }
@keyframes sparkleFloat {
  0%, 100% { opacity: 0.3; transform: scale(0.8) translateY(0); }
  50% { opacity: 1; transform: scale(1.2) translateY(-4px); }
}

.ai-header-title {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
  color: #ffeaa7;
  letter-spacing: 1px;
  text-shadow: 0 1px 3px rgba(0,0,0,0.3);
}

.ai-header-subtitle {
  margin: 3px 0 0;
  font-size: 10px;
  color: rgba(255, 234, 167, 0.45);
  letter-spacing: 3px;
  text-transform: uppercase;
}

.ai-close-btn {
  width: 38px;
  height: 38px;
  border: 2px solid rgba(255,255,255,0.15);
  background: rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  color: rgba(255, 234, 167, 0.6);
  font-size: 14px;
  cursor: pointer;
}
.ai-close-btn:hover {
  background: rgba(255, 80, 80, 0.2);
  border-color: rgba(255, 80, 80, 0.3);
  color: #ff6b6b;
}

/* ─── 内容区 ──────────────────────────────────────── */
.ai-modal-body {
  position: relative;
  z-index: 1;
  flex: 1;
  overflow-y: auto;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

/* ─── 输入阶段 ─────────────────────────────────────── */
.ai-input-intro {
  display: flex;
  gap: 16px;
  align-items: center;
  padding: 18px 20px;
  background: rgba(212, 168, 83, 0.12);
  border-radius: 18px;
  border: 2px solid rgba(212, 168, 83, 0.25);
}

.intro-cookie {
  font-size: 42px;
  animation: cookieWobble 3s ease-in-out infinite;
  flex-shrink: 0;
}
@keyframes cookieWobble {
  0%, 100% { transform: rotate(-5deg) scale(1); }
  25% { transform: rotate(5deg) scale(1.05); }
  50% { transform: rotate(-3deg) scale(1); }
  75% { transform: rotate(4deg) scale(1.02); }
}

.intro-text h4 {
  margin: 0 0 6px;
  font-size: 16px;
  color: #2a1f0e;
  font-weight: 800;
}
.intro-text p {
  margin: 0;
  font-size: 13px;
  color: #6b5d45;
  line-height: 1.55;
}

.ai-textarea-wrap {
  position: relative;
}

.ai-textarea {
  width: 100%;
  padding: 16px 18px;
  background: rgba(255, 255, 255, 0.6);
  border: 2px solid rgba(212, 168, 83, 0.3);
  border-radius: 16px;
  color: #2a1f0e;
  font-size: 14px;
  line-height: 1.65;
  resize: vertical;
  min-height: 140px;
  font-family: inherit;
  box-sizing: border-box;
  transition: border-color 0.3s, box-shadow 0.3s;
}
.ai-textarea:focus {
  outline: none;
  border-color: #d4a853;
  box-shadow: 0 0 0 4px rgba(212, 168, 83, 0.15), 0 8px 24px rgba(42, 31, 14, 0.08);
}
.ai-textarea::placeholder {
  color: #9a8c72;
}

.ai-textarea-counter {
  position: absolute;
  right: 14px;
  bottom: 10px;
  font-size: 11px;
  color: #9a8c72;
}

.ai-input-tips {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tip-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 12px;
  color: #6b5d45;
  line-height: 1.55;
}
.tip-emoji {
  font-size: 14px;
  flex-shrink: 0;
}

.ai-input-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-top: 8px;
}
.actions-spacer {
  flex: 1;
}

/* ─── 按钮 ─────────────────────────────────────────── */
.ai-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 11px 22px;
  border: 2px solid #2a1f0e;
  border-radius: 14px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
  box-shadow: 3px 3px 0 rgba(42, 31, 14, 0.5);
  transition: all 0.2s;
}
.ai-btn:active {
  box-shadow: 1px 1px 0 rgba(42, 31, 14, 0.5);
  transform: translate(2px, 2px) scale(0.97) !important;
}
.ai-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
  transform: none !important;
}

.ai-btn.primary {
  background: linear-gradient(135deg, #d4a853, #e8c06a);
  color: #2a1f0e;
}
.ai-btn.primary:hover:not(:disabled) {
  background: linear-gradient(135deg, #e8c06a, #f0d080);
  box-shadow: 4px 4px 0 rgba(42, 31, 14, 0.6);
}
.ai-btn.primary.cookie-ready {
  animation: cookieReady 1.5s ease-in-out infinite;
}
@keyframes cookieReady {
  0%, 100% { box-shadow: 3px 3px 0 rgba(42, 31, 14, 0.5); }
  50% { box-shadow: 3px 3px 0 rgba(42, 31, 14, 0.5), 0 0 20px rgba(212, 168, 83, 0.4); }
}

.btn-cookie {
  font-size: 18px;
  display: inline-block;
  animation: btnCookieSpin 3s linear infinite;
}
@keyframes btnCookieSpin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.ai-btn.secondary {
  background: #e8dfd0;
  color: #2a1f0e;
}
.ai-btn.secondary:hover:not(:disabled) {
  background: #f0e8d5;
}

.ai-btn.danger {
  background: rgba(220, 60, 60, 0.1);
  color: #b91c1c;
  border-color: rgba(185, 28, 28, 0.3);
}
.ai-btn.danger:hover:not(:disabled) {
  background: rgba(220, 60, 60, 0.18);
}

.ai-btn.icon-btn {
  padding: 10px 14px;
  font-size: 16px;
  background: rgba(212, 168, 83, 0.15);
  border-color: rgba(212, 168, 83, 0.4);
  color: #8b6e3e;
  box-shadow: 2px 2px 0 rgba(42, 31, 14, 0.3);
}
.ai-btn.icon-btn:hover:not(:disabled) {
  background: rgba(212, 168, 83, 0.3);
  color: #2a1f0e;
}

.ai-btn.small {
  padding: 8px 16px;
  font-size: 13px;
  border-radius: 10px;
}

.ai-btn.expand-btn {
  background: linear-gradient(135deg, rgba(147, 51, 234, 0.12), rgba(212, 168, 83, 0.12));
  border-color: rgba(147, 51, 234, 0.35);
  color: #7c3aed;
}
.ai-btn.expand-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(147, 51, 234, 0.2), rgba(212, 168, 83, 0.2));
}
.ai-btn.expand-btn.active {
  background: linear-gradient(135deg, rgba(147, 51, 234, 0.25), rgba(212, 168, 83, 0.18));
  border-color: rgba(147, 51, 234, 0.5);
  box-shadow: 3px 3px 0 rgba(147, 51, 234, 0.3);
}

/* ─── 曲奇步骤轨道 ──────────────────────────────── */
.cookie-progress-scene {
  padding: 8px 0;
}

.cookie-track {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 0 4px;
  overflow-x: auto;
  gap: 2px;
}

.cookie-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  flex: 0 0 auto;
  min-width: 56px;
  position: relative;
  cursor: default;
}

.cookie-body {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

/* 等待中的曲奇 */
.cookie-item.waiting .cookie-body {
  background: linear-gradient(135deg, #c8a96e, #b8945a);
  border: 2px solid rgba(42, 31, 14, 0.3);
  box-shadow: 2px 2px 0 rgba(42, 31, 14, 0.3);
}

/* 正在被吃的曲奇 */
.cookie-item.eating .cookie-body {
  background: linear-gradient(135deg, #d4a853, #e8c06a);
  border: 2px solid #2a1f0e;
  box-shadow: 0 0 20px rgba(212, 168, 83, 0.5);
  animation: cookieChomp 0.6s ease-in-out infinite;
}
@keyframes cookieChomp {
  0%, 100% { transform: scale(1) rotate(0deg); border-radius: 50%; }
  25% { transform: scale(1.1) rotate(-5deg); border-radius: 50% 50% 50% 40%; }
  50% { transform: scale(0.95) rotate(3deg); border-radius: 45% 50% 50% 50%; }
  75% { transform: scale(1.05) rotate(-2deg); border-radius: 50% 45% 50% 50%; }
}

/* 被吃掉的曲奇 */
.cookie-item.eaten .cookie-body {
  background: linear-gradient(135deg, rgba(34, 197, 94, 0.2), rgba(34, 197, 94, 0.1));
  border: 2px dashed rgba(34, 197, 94, 0.5);
  box-shadow: none;
  animation: eatenPop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes eatenPop {
  0% { transform: scale(1.3); }
  50% { transform: scale(0.85); }
  100% { transform: scale(1); }
}

/* 跳过的曲奇 */
.cookie-item.skipped .cookie-body {
  background: linear-gradient(135deg, rgba(156, 163, 175, 0.2), rgba(156, 163, 175, 0.1));
  border: 2px dashed rgba(156, 163, 175, 0.5);
  box-shadow: none;
}
.skip-icon {
  font-size: 12px;
  color: #9ca3af;
}

/* 出错的曲奇 */
.cookie-item.error .cookie-body {
  background: linear-gradient(135deg, rgba(220, 60, 60, 0.2), rgba(220, 60, 60, 0.1));
  border: 2px solid rgba(220, 60, 60, 0.4);
}

/* 巧克力碎片 */
.cookie-chip {
  position: absolute;
  width: 5px;
  height: 4px;
  border-radius: 50%;
  background: #5c3d1a;
}
.cookie-chip.c1 { top: 8px; left: 10px; }
.cookie-chip.c2 { top: 16px; right: 8px; width: 4px; height: 3px; }
.cookie-chip.c3 { bottom: 8px; left: 14px; width: 3px; height: 3px; }

/* 咬痕 */
.bite-mark {
  position: absolute;
  top: -2px;
  right: -2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: linear-gradient(135deg, #f0e8d5, #e8dfc8);
}

/* 碎屑粒子 */
.crumb-particle {
  position: absolute;
  font-size: 18px;
  font-weight: 900;
  color: #c8a96e;
  animation: crumbFall 1s ease-out forwards;
}
.crumb-particle.p1 { top: -8px; right: 5px; animation-delay: 0s; }
.crumb-particle.p2 { top: -4px; right: -5px; animation-delay: 0.1s; }
.crumb-particle.p3 { top: 0; right: 10px; animation-delay: 0.2s; }
@keyframes crumbFall {
  0% { opacity: 1; transform: translate(0, 0) scale(1); }
  100% { opacity: 0; transform: translate(var(--x, 10px), 20px) scale(0.3); }
}

/* 正在咀嚼的痕迹 */
.cookie-chomp {
  position: absolute;
  top: -3px;
  right: -3px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: linear-gradient(135deg, #f0e8d5, #e8dfc8);
  animation: chompBite 0.6s ease-in-out infinite alternate;
}
@keyframes chompBite {
  0% { transform: scale(0.3); opacity: 0.3; }
  100% { transform: scale(1); opacity: 1; }
}

.cookie-label {
  font-size: 9px;
  color: #6b5d45;
  text-align: center;
  white-space: nowrap;
  font-weight: 600;
}
.cookie-item.eating .cookie-label { color: #d4a853; font-weight: 800; }
.cookie-item.eaten .cookie-label { color: #16a34a; }
.cookie-item.error .cookie-label { color: #b91c1c; }
.cookie-item.skipped .cookie-label { color: #9ca3af; }

/* 步骤气泡提示 */
.cookie-tooltip {
  display: none;
  position: absolute;
  top: -8px;
  left: 50%;
  transform: translateX(-50%) translateY(-100%);
  background: #2a1f0e;
  color: #ffeaa7;
  font-size: 10px;
  padding: 5px 10px;
  border-radius: 8px;
  white-space: nowrap;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  z-index: 10;
  box-shadow: 0 4px 12px rgba(0,0,0,0.3);
  pointer-events: none;
}
.cookie-tooltip::after {
  content: '';
  position: absolute;
  bottom: -4px;
  left: 50%;
  transform: translateX(-50%);
  border-left: 5px solid transparent;
  border-right: 5px solid transparent;
  border-top: 5px solid #2a1f0e;
}
.cookie-item:hover .cookie-tooltip {
  display: block;
  animation: tooltipIn 0.2s ease-out;
}
@keyframes tooltipIn {
  from { opacity: 0; transform: translateX(-50%) translateY(-100%) scale(0.9); }
  to { opacity: 1; transform: translateX(-50%) translateY(-100%) scale(1); }
}

/* 面包屑进度条 */
.crumb-progress-bar {
  margin-top: 12px;
  height: 6px;
  background: rgba(42, 31, 14, 0.1);
  border-radius: 3px;
  overflow: hidden;
  border: 1px solid rgba(42, 31, 14, 0.12);
}
.crumb-fill {
  height: 100%;
  background: linear-gradient(90deg, #d4a853, #e8c06a, #f0d080);
  border-radius: 3px;
  transition: width 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
  position: relative;
  overflow: hidden;
}
.crumb-fill-shimmer {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.4) 50%, transparent 100%);
  animation: shimmer 1.5s ease-in-out infinite;
}
@keyframes shimmer {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

.progress-text {
  margin-top: 6px;
  text-align: center;
  font-size: 12px;
  color: #6b5d45;
  font-weight: 600;
}

.pause-badge {
  display: inline-block;
  margin-left: 8px;
  padding: 2px 10px;
  background: rgba(212, 168, 83, 0.2);
  border-radius: 8px;
  color: #a08040;
  font-size: 11px;
  border: 1px solid rgba(212, 168, 83, 0.3);
}

/* ─── 中央区域（大曲奇 + 步骤卡片）────────────── */
.central-area {
  display: flex;
  gap: 20px;
  align-items: flex-start;
}

.big-cookie-wrapper {
  flex-shrink: 0;
}

.big-cookie-container {
  position: relative;
  width: 180px;
  height: 180px;
}

.realistic-cookie {
  width: 100%;
  height: 100%;
  filter: drop-shadow(3px 4px 0px rgba(42, 31, 14, 0.4));
  overflow: visible;
}

.cookie-slice {
  fill: transparent;
  stroke: none;
  transition: fill 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.cookie-slice.filled {
  fill: rgba(34, 197, 94, 0.25);
  animation: sliceFillIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.cookie-slice.active {
  fill: rgba(212, 168, 83, 0.35);
  animation: slicePulse 1.2s ease-in-out infinite;
}
.cookie-slice.error {
  fill: rgba(220, 60, 60, 0.2);
}
.cookie-slice.skipped {
  fill: rgba(156, 163, 175, 0.15);
}

@keyframes sliceFillIn {
  0% { fill: rgba(34, 197, 94, 0); }
  50% { fill: rgba(34, 197, 94, 0.4); }
  100% { fill: rgba(34, 197, 94, 0.25); }
}
@keyframes slicePulse {
  0%, 100% { fill: rgba(212, 168, 83, 0.2); }
  50% { fill: rgba(212, 168, 83, 0.45); }
}

/* 吃曲奇动画 */
.cookie-eating-anim {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.bite-sparkle {
  position: absolute;
  font-size: 14px;
  color: #ffeaa7;
  animation: sparkleFloat 2s ease-in-out infinite;
}
.bite-sparkle.s1 { top: 8px; right: 15px; animation-delay: 0s; }
.bite-sparkle.s2 { bottom: 12px; left: 10px; animation-delay: 0.6s; }
.bite-sparkle.s3 { top: 20px; left: 15px; animation-delay: 1.2s; font-size: 10px; }

/* ─── 当前步骤详情 ─────────────────────────────────── */
.ai-current-step {
  flex: 1;
  min-width: 0;
  background: rgba(255, 255, 255, 0.5);
  border-radius: 18px;
  border: 2px solid rgba(42, 31, 14, 0.12);
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(42, 31, 14, 0.06);
}

.current-step-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: rgba(212, 168, 83, 0.08);
  border-bottom: 1px solid rgba(42, 31, 14, 0.08);
}

.current-step-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.step-icon-wrap {
  width: 34px;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #d4a853, #c8a040);
  border-radius: 10px;
  color: #fff;
  font-size: 15px;
  border: 2px solid rgba(42, 31, 14, 0.2);
}

.current-step-info h4 {
  margin: 0;
  font-size: 14px;
  color: #2a1f0e;
  font-weight: 700;
}
.current-step-info p {
  margin: 2px 0 0;
  font-size: 10px;
  color: #9a8c72;
}

.phase-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 12px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 700;
  border: 2px solid;
}
.phase-badge.generating {
  background: rgba(212, 168, 83, 0.15);
  color: #a08040;
  border-color: rgba(212, 168, 83, 0.3);
}
.phase-badge.checking {
  background: rgba(251, 191, 36, 0.12);
  color: #92400e;
  border-color: rgba(251, 191, 36, 0.3);
}
.phase-badge.saving {
  background: rgba(34, 197, 94, 0.1);
  color: #166534;
  border-color: rgba(34, 197, 94, 0.3);
}
.phase-emoji {
  font-size: 13px;
}

.ai-stream-output {
  max-height: 200px;
  overflow-y: auto;
  padding: 12px 16px;
  background: rgba(42, 31, 14, 0.03);
}

.stream-text {
  margin: 0;
  font-size: 11px;
  line-height: 1.7;
  color: #4a3d2a;
  white-space: pre-wrap;
  word-break: break-all;
  font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace;
}

.stream-cursor {
  color: #d4a853;
  animation: cursorBlink 0.8s step-end infinite;
}
@keyframes cursorBlink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}

/* ─── 生成操作按钮 ──────────────────────────────── */
.ai-gen-actions {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  padding-top: 4px;
}

/* ─── AI 扩充面板 ───────────────────────────────── */
.ai-expand-section,
.complete-expand-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.expand-panel {
  width: 100%;
  background: rgba(255, 255, 255, 0.5);
  border: 2px solid rgba(147, 51, 234, 0.2);
  border-radius: 16px;
  padding: 16px;
  overflow: hidden;
}

.expand-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.expand-panel-header h5 {
  margin: 0;
  font-size: 14px;
  color: #2a1f0e;
  font-weight: 700;
}
.expand-close {
  background: none;
  border: none;
  color: #9a8c72;
  font-size: 14px;
  cursor: pointer;
  padding: 4px;
}
.expand-close:hover { color: #b91c1c; }

.expand-sections {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.expand-section-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border: 1.5px solid rgba(42, 31, 14, 0.15);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.4);
  color: #6b5d45;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.2s;
}
.expand-section-btn:hover:not(:disabled) {
  background: rgba(147, 51, 234, 0.08);
  border-color: rgba(147, 51, 234, 0.3);
}
.expand-section-btn.selected {
  background: rgba(147, 51, 234, 0.12);
  border-color: rgba(147, 51, 234, 0.4);
  color: #7c3aed;
  box-shadow: 0 0 8px rgba(147, 51, 234, 0.15);
}
.expand-section-btn.expanding {
  background: rgba(147, 51, 234, 0.18);
  animation: expandingPulse 1.5s ease-in-out infinite;
}
@keyframes expandingPulse {
  0%, 100% { box-shadow: 0 0 5px rgba(147, 51, 234, 0.1); }
  50% { box-shadow: 0 0 15px rgba(147, 51, 234, 0.3); }
}
.expand-section-btn i {
  font-size: 11px;
}

.expanding-dot {
  display: inline-flex;
  align-items: center;
  margin-left: 2px;
}
.dot-pulse {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #7c3aed;
  animation: dotPulse 1s ease-in-out infinite;
}

.expand-prompt-area {
  display: flex;
  gap: 10px;
  align-items: flex-end;
}

.expand-textarea {
  flex: 1;
  padding: 10px 14px;
  background: rgba(255, 255, 255, 0.5);
  border: 1.5px solid rgba(42, 31, 14, 0.15);
  border-radius: 12px;
  color: #2a1f0e;
  font-size: 13px;
  line-height: 1.5;
  resize: none;
  font-family: inherit;
  box-sizing: border-box;
}
.expand-textarea:focus {
  outline: none;
  border-color: #7c3aed;
  box-shadow: 0 0 0 3px rgba(147, 51, 234, 0.1);
}
.expand-textarea::placeholder {
  color: #9a8c72;
}

/* Expand panel transition */
.expand-panel-enter-active {
  transition: all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.expand-panel-leave-active {
  transition: all 0.2s ease-in;
}
.expand-panel-enter-from {
  opacity: 0;
  transform: scaleY(0.8) translateY(-10px);
}
.expand-panel-leave-to {
  opacity: 0;
  transform: scaleY(0.9) translateY(-5px);
}

/* ─── 完成阶段 ──────────────────────────────────────── */
.ai-complete-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 20px 0;
}

.complete-cookie-stack {
  position: relative;
}

.big-cookie {
  font-size: 72px;
  display: block;
}

/* 纸屑爆发 */
.confetti-burst {
  position: absolute;
  top: 50%;
  left: 50%;
  pointer-events: none;
}
.confetti {
  position: absolute;
  width: 6px;
  height: 10px;
  border-radius: 2px;
  animation: confettiBurst 1.2s cubic-bezier(0.2, 0.6, 0.4, 1) forwards;
}
@keyframes confettiBurst {
  0% { opacity: 1; transform: translate(0, 0) rotate(0deg) scale(1); }
  80% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--x), var(--y)) rotate(var(--r)) scale(0.3); }
}

.complete-title {
  margin: 0;
  font-size: 22px;
  color: #2a1f0e;
  font-weight: 900;
}

.complete-desc {
  margin: 0;
  font-size: 14px;
  color: #6b5d45;
  text-align: center;
  max-width: 400px;
}

.complete-summary {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.4);
  border-radius: 16px;
  border: 2px solid rgba(42, 31, 14, 0.08);
}

.summary-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
  font-size: 13px;
}
.summary-item.error { opacity: 0.6; }
.summary-item.skipped { opacity: 0.5; }
.summary-emoji { font-size: 16px; flex-shrink: 0; }
.summary-label { color: #2a1f0e; min-width: 80px; font-weight: 600; }
.summary-text { color: #6b5d45; flex: 1; }

.complete-actions { padding-top: 10px; }

/* ─── 全局错误 ──────────────────────────────────────── */
.ai-global-error {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 24px;
  background: rgba(220, 60, 60, 0.08);
  border-top: 2px solid rgba(220, 60, 60, 0.15);
  font-size: 13px;
  color: #b91c1c;
}

/* ─── 动画 ──────────────────────────────────────────── */
.ai-modal-enter-active {
  transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.ai-modal-leave-active {
  transition: all 0.25s ease-in;
}
.ai-modal-enter-from {
  opacity: 0;
}
.ai-modal-enter-from .ai-modal-container {
  transform: scale(0.7) rotate(-3deg);
  opacity: 0;
}
.ai-modal-leave-to {
  opacity: 0;
}
.ai-modal-leave-to .ai-modal-container {
  transform: scale(0.9) rotate(2deg);
  opacity: 0;
}

/* ─── 滚动条 ──────────────────────────────────────── */
.ai-modal-body::-webkit-scrollbar,
.ai-stream-output::-webkit-scrollbar {
  width: 6px;
}
.ai-modal-body::-webkit-scrollbar-track,
.ai-stream-output::-webkit-scrollbar-track {
  background: transparent;
}
.ai-modal-body::-webkit-scrollbar-thumb,
.ai-stream-output::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.3);
  border-radius: 3px;
}

/* ─── 移动端 ────────────────────────────────────────── */
@media (max-width: 640px) {
  .ai-modal-overlay { padding: 10px; }
  .ai-modal-container { max-height: 95vh; border-radius: 20px; }
  .ai-modal-header { padding: 12px 16px; }
  .ai-modal-body { padding: 16px; gap: 14px; }
  .cookie-item { min-width: 40px; }
  .cookie-body { width: 30px; height: 30px; }
  .cookie-label { font-size: 8px; }
  .intro-cookie { font-size: 32px; }
  .central-area {
    flex-direction: column;
    align-items: center;
  }
  .big-cookie-container {
    width: 140px;
    height: 140px;
  }
  .ai-current-step { width: 100%; }
  .expand-sections { gap: 4px; }
  .expand-section-btn { padding: 4px 8px; font-size: 11px; }
  .expand-prompt-area { flex-direction: column; }
  .ai-gen-actions { flex-wrap: wrap; }
}
</style>