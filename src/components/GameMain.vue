<template>
  <div class="game-hub-screen">
    <!-- 背景层 -->
    <div class="hub-background">
      <div class="background-image" :style="{ backgroundImage: `url(${currentBg})` }"></div>
      <div class="vignette"></div>
      <div class="particles"></div>
    </div>

    <button
      v-if="showHubFullscreenToggle"
      class="fullscreen-toggle"
      type="button"
      :title="isFullscreen ? '退出全屏' : '进入全屏'"
      :aria-label="isFullscreen ? '退出全屏' : '进入全屏'"
      @click="toggleFullscreen"
      @mouseenter="soundManager.playHover()"
    >
      <i :class="isFullscreen ? 'fas fa-compress' : 'fas fa-expand'"></i>
    </button>

    <!-- 3D 场景容器 -->
    <div class="scene-container" :class="{ 'book-opened': isBookOpen }">
      <!-- 3D 书籍组件 -->
      <div class="book-wrapper" :class="{ 'opening': isOpening }" @click="!isBookOpen && openBook()" @mouseenter="soundManager.playHover()">
        <div class="book-3d">
          <!-- 书籍封面 -->
          <div class="book-cover-front">
            <!-- 封面外侧 (正面) -->
            <div class="front-face-content">
              <div class="cover-texture"></div>
              <div class="cover-ornament">
                <div class="ornament-center">
                  <i class="fas" :class="difficultyIcon"></i>
                </div>
                <div class="cover-title">
                  <span>{{ coverRaceText }}</span>
                  <span>{{ coverLevelText }}</span>
                </div>
              </div>
              <div class="cover-corner tl"></div>
              <div class="cover-corner tr"></div>
              <div class="cover-corner bl"></div>
              <div class="cover-corner br"></div>
            </div>

            <!-- 封面内侧 (内页) -->
            <div class="inner-paper front">
              <div class="page-decor">
                <div class="magic-symbol"></div>
                <div class="text-lines"></div>
              </div>
            </div>
          </div>
          
          <!-- 书脊 -->
          <div class="book-spine"></div>
          
          <!-- 书籍封底 -->
          <div class="book-cover-back">
            <!-- 封底内侧 (内页) -->
            <div class="inner-paper back">
              <div class="page-decor">
                <div class="magic-symbol"></div>
                <div class="text-lines"></div>
              </div>
            </div>
          </div>

          <!-- 动态翻页动画层 -->
          <div class="dynamic-page page-1">
            <div class="page-decor">
              <div class="text-lines"></div>
            </div>
          </div>
          <div class="dynamic-page page-2">
            <div class="page-decor">
              <div class="magic-circle-small"></div>
              <div class="text-lines"></div>
            </div>
          </div>
          <div class="dynamic-page page-3">
            <div class="page-decor">
              <div class="text-lines"></div>
            </div>
          </div>
          
          <!-- 书页 (侧面视觉) -->
          <div class="book-pages-right"></div>
          <div class="book-pages-top"></div>
          <div class="book-pages-bottom"></div>
        </div>
        
        <!-- 新消息提醒羽毛笔 -->
        <Transition name="fade-bounce">
          <div class="notification-quill" v-if="hasUnreadMessage">
            <i class="fas fa-feather-alt"></i>
          </div>
        </Transition>
        
        <!-- 悬浮提示 -->
        <div class="interaction-hint" v-if="!isBookOpen">
          <span class="hint-text">点击打开冒险纪行</span>
          <div class="hint-line"></div>
        </div>
      </div>
    </div>

    <!-- 打开后的内容容器 (AdventureBook) -->
    <transition name="book-content-fade">
      <div class="book-content-overlay" v-show="isBookOpen">
        <AdventureBook
          v-if="shouldMountAdventureBook"
          ref="adventureBookRef"
          :characterData="characterData"
          :birthplaceData="birthplaceData"
          :lifeData="lifeData"
          @close="closeBook"
          @update-prompt="updatePrompt"
          @update-response="updateResponse"
          @update-stats="updateStats"
          @api-status-change="setApiGenerating"
          @update-background-task="updateBackgroundTask"
        />
      </div>
    </transition>

    <!-- 顶部左侧 3D 信纸提示词查看器 -->
    <transition name="fade-slide-down">
      <div class="prompt-3d-wrapper" v-if="!isBookOpen" @click="togglePromptViewer" @mouseenter="soundManager.playHover()">
        <div class="mailbox-3d-group">
          <!-- 3D 信箱主体 -->
          <div class="mailbox-structure">
            <div class="mb-face mb-back"></div>
            <div class="mb-face mb-right"></div>
            <div class="mb-face mb-left"></div>
            <div class="mb-face mb-top"></div>
            <div class="mb-face mb-bottom"></div>
            <div class="mb-face mb-front">
              <div class="mb-opening"></div>
              <div class="mb-door-handle"></div>
            </div>
            <!-- 信箱旗帜 -->
            <div class="mb-flag">
              <div class="flag-pole"></div>
              <div class="flag-cloth"></div>
            </div>
          </div>
          
          <!-- 飘出的信件 -->
          <div class="flying-letter-container">
            <div class="flying-paper">
              <div class="paper-content">
                <div class="paper-line l1"></div>
                <div class="paper-line l2"></div>
                <div class="paper-line l3"></div>
                <div class="paper-seal">
                  <i class="fas fa-feather-alt"></i>
                </div>
              </div>
            </div>
            <!-- 魔法粒子轨迹 -->
            <div class="magic-particles">
              <span class="particle p1"></span>
              <span class="particle p2"></span>
              <span class="particle p3"></span>
            </div>
          </div>
        </div>
        <div class="prompt-label-3d">
          <span>提示词</span>
          <span class="sub">PROMPT</span>
        </div>
        <!-- 生成中指示器 / 新提示词提醒 -->
        <div class="prompt-indicator" v-if="isApiGenerating || hasNewPrompt">
          <div class="pulse-dot" :class="{ 'generating': isApiGenerating }"></div>
        </div>
      </div>
    </transition>

    <!-- 左侧下方 记忆系统 3D 组件 -->
    <transition name="fade-slide-down">
      <div class="memory-3d-wrapper" v-if="!isBookOpen" @click="toggleMemoryViewer" @mouseenter="soundManager.playHover()" :class="{ 'scattering': isMemoryAnimating, 'has-vector-tasks': hasVectorTasks }">
        <div class="memory-pile-group">
          <!-- 落叶堆 -->
          <div class="leaf-pile">
            <div class="leaf l1"></div>
            <div class="leaf l2"></div>
            <div class="leaf l3"></div>
            <div class="leaf l4"></div>
            <div class="leaf l5"></div>
            <div class="leaf l6"></div>
            <div class="leaf l7"></div>
            <div class="leaf l8"></div>
            <div class="leaf l9"></div>
            <div class="leaf l10"></div>
            <div class="leaf l11"></div>
            <div class="leaf l12"></div>
            <div class="leaf l13"></div>
            <div class="leaf l14"></div>
            <div class="leaf l15"></div>
          </div>
        </div>
        <div class="memory-label-3d">
          <span>记忆系统</span>
          <span class="sub">MEMORY</span>
        </div>
      </div>
    </transition>

    <!-- 提示词查看弹窗 -->
    <Transition name="prompt-modal">
      <div v-if="showPromptViewer" class="prompt-viewer-screen">
        <!-- 背景层 -->
        <div class="background-layer" @click="showPromptViewer = false">
          <div class="bg-overlay"></div>
        </div>

        <div class="prompt-main-content">
          <!-- 标题区域 -->
          <div class="header-section">
            <div class="header-icon">
              <i class="fas fa-scroll"></i>
            </div>
            <h2 class="page-title">正文api提示词</h2>
            <p class="page-subtitle">API PROMPT</p>
            <div class="title-decoration">
              <span class="deco-line"></span>
              <span class="deco-diamond"></span>
              <span class="deco-line"></span>
            </div>
          </div>

          <!-- 内容面板 -->
          <div class="settings-card">
            <div class="card-border"></div>
            <div class="card-frame">
              <div class="frame-corner corner-tl"></div>
              <div class="frame-corner corner-tr"></div>
              <div class="frame-corner corner-bl"></div>
              <div class="frame-corner corner-br"></div>
            </div>

            <div class="panel-content" :class="{ 'panel-content-usage': promptViewerPage === 'usage' }">
              <template v-if="promptViewerPage === 'prompts'">
                <div v-if="hasAnyPrompt" class="prompt-container">
                  <div
                    v-for="(content, type) in prompts"
                    :key="type"
                    v-show="content"
                    class="prompt-entry"
                    :class="{ expanded: expandedPrompts[type] }"
                  >
                    <div class="entry-header" @click="toggleExpand(type)" @mouseenter="soundManager.playHover()">
                      <div class="header-left">
                        <div class="status-indicator" :class="{ active: !readStatus[type] }">
                          <div class="status-dot"></div>
                        </div>
                        <span class="entry-title">{{ getPromptTitle(type) }}</span>
                        
                        <!-- 切换按钮 -->
                        <button
                          class="mode-switch-btn"
                          @click.stop="toggleViewMode(type)"
                          @mouseenter="soundManager.playHover()"
                          :title="viewModes[type] === 'prompt' ? '切换到AI原始回复' : '切换到提示词'"
                        >
                          <i class="fas" :class="viewModes[type] === 'prompt' ? 'fa-code' : 'fa-terminal'"></i>
                          <span>{{ viewModes[type] === 'prompt' ? '提示词' : '原始回复' }}</span>
                        </button>
                        
                        <!-- 统计按钮 -->
                        <button
                          class="stats-btn"
                          @click.stop="showStats(type)"
                          @mouseenter="soundManager.playHover()"
                          title="查看API统计"
                          :disabled="!apiStats[type]"
                        >
                          <i class="fas fa-chart-bar"></i>
                        </button>
                        
                        <!-- 重新发送按钮 -->
                        <button
                          v-if="type !== 'main'"
                          class="resend-btn"
                          @click.stop="openResendDialog(type)"
                          @mouseenter="soundManager.playHover()"
                          title="重新发送"
                        >
                          <i class="fas fa-redo-alt"></i>
                        </button>
                      </div>
                      <div class="header-right">
                        <button class="icon-btn" @click.stop="clearPrompt(type)" @mouseenter="soundManager.playHover()" title="清除">
                          <i class="fas fa-trash-alt"></i>
                        </button>
                        <i class="fas fa-chevron-down expand-icon"></i>
                      </div>
                    </div>
                    
                    <Transition name="expand">
                      <div v-show="expandedPrompts[type]" class="entry-body">
                        <div class="prompt-scroll-area">
                          <div class="prompt-text" v-if="viewModes[type] === 'prompt'">{{ content }}</div>
                          <div class="prompt-text raw-response" v-else>{{ rawResponses[type] || '暂无原始回复' }}</div>
                        </div>
                      </div>
                    </Transition>
                  </div>
                </div>
                
                <div v-else class="no-prompt">
                  <div class="no-prompt-icon">
                    <i class="fas fa-feather-alt"></i>
                  </div>
                  <p class="no-prompt-title">暂无提示词记录</p>
                  <span class="no-prompt-desc">发送消息后将显示最新的提示词</span>
                </div>
              </template>

              <ApiUsageStatsPanel
                v-else
                ref="apiUsageStatsPanelRef"
                :stats="store.apiUsageStats"
              />
            </div>

            <!-- 底部提示 -->
            <div class="panel-footer">
              <div class="panel-footer-nav">
                <button
                  class="page-nav-btn"
                  type="button"
                  @click="goPromptViewerPrev"
                  @mouseenter="soundManager.playHover()"
                  :disabled="!canNavigatePromptViewerPrev"
                  title="上一页"
                >
                  <i class="fas fa-chevron-left"></i>
                </button>

                <div class="footer-center">
                  <span class="footer-hint">
                    <i class="fas" :class="promptViewerPage === 'usage' ? 'fa-chart-bar' : 'fa-info-circle'"></i>
                    {{ promptViewerHintText }}
                  </span>
                  <span class="footer-page-indicator">{{ promptViewerPageLabel }} · {{ promptViewerPageIndex + 1 }}/{{ promptViewerPages.length }}</span>
                </div>

                <button
                  class="page-nav-btn"
                  type="button"
                  @click="goPromptViewerNext"
                  @mouseenter="soundManager.playHover()"
                  :disabled="!canNavigatePromptViewerNext"
                  title="下一页"
                >
                  <i class="fas fa-chevron-right"></i>
                </button>
              </div>
            </div>
          </div>

          <!-- 底部操作栏 -->
          <div class="action-bar">
            <button class="action-btn back-btn" @click="showPromptViewer = false" @mouseenter="soundManager.playHover()">
              <i class="fas fa-arrow-left"></i>
              <span>返回</span>
            </button>
            <button
              class="action-btn next-btn"
              @click="handlePromptViewerPrimaryAction"
              :disabled="isPromptViewerPrimaryDisabled"
              @mouseenter="soundManager.playHover()"
            >
              <span>{{ promptViewerPrimaryLabel }}</span>
              <i class="fas" :class="promptViewerPrimaryIcon"></i>
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 顶部右侧 3D 地图组件 -->
    <transition name="fade-slide-down">
      <div class="map-3d-wrapper" v-if="!isBookOpen" @click="openMap" @mouseenter="soundManager.playHover()">
        <div class="map-3d-group">
          <!-- 3D 折叠地图 -->
          <div class="folded-map">
            <div class="map-segment seg-1"></div>
            <div class="map-segment seg-2"></div>
            <div class="map-segment seg-3"></div>
          </div>
          <!-- 悬浮指南针 -->
          <div class="compass-coin">
            <div class="compass-face">
              <i class="fas fa-compass"></i>
            </div>
          </div>
        </div>
        <div class="map-label-3d">
          <span>世界地图</span>
          <span class="sub">WORLD MAP</span>
        </div>
      </div>
    </transition>

    <!-- 后台任务加载弹窗容器 -->
    <div class="api-loading-container" v-if="visibleBackgroundTasks.length > 0">
      <ApiLoadingPopup
        v-for="taskId in visibleBackgroundTasks"
        :key="taskId"
        :visible="true"
        :text="getTaskLoadingText(taskId)"
        :disabled="isApiRateLimitWaiting"
        @cancel="cancelTask(taskId)"
      />
    </div>

    <!-- 世界地图弹窗 -->
    <WorldMapModal
      ref="worldMapModalRef"
      :visible="showMap"
      :birthplaceData="birthplaceData"
      @close="showMap = false"
    />

    <!-- 变量系统设置弹窗 -->
    <VariableSettings
      :visible="showVariableSettings"
      @close="showVariableSettings = false"
    />

    <!-- 记忆系统设置弹窗 -->
    <MemorySettings
      ref="memorySettingsRef"
      :visible="showMemoryViewer"
      @close="showMemoryViewer = false"
    />

    <!-- 底部左侧 3D 返回首页组件 -->
    <transition name="fade-slide-up">
      <div class="home-3d-wrapper" v-if="!isBookOpen" @click="goHome" @mouseenter="soundManager.playHover()">
        <div class="home-3d-group">
          <!-- 3D 小屋 (修正版) -->
          <div class="cottage-group">
            <div class="cottage-base">
              <div class="wall front"></div>
              <div class="wall back"></div>
              <div class="wall left"></div>
              <div class="wall right"></div>
              <div class="wall bottom"></div>
            </div>
            <div class="cottage-roof">
              <div class="roof-panel front"></div>
              <div class="roof-panel back"></div>
              <div class="roof-gable left"></div>
              <div class="roof-gable right"></div>
            </div>
            <div class="chimney"></div>
          </div>
        </div>
        
        <div class="home-label-3d">
          <span>返回标题</span>
          <span class="sub">HOME</span>
        </div>
      </div>
    </transition>

    <!-- 中部右侧 3D 变量系统组件 -->
    <transition name="fade-slide-right">
      <div class="variables-3d-wrapper" v-if="!isBookOpen" @click="openVariableSettings" @mouseenter="soundManager.playHover()">
        <div class="cube-cluster">
          <!-- 核心光效 -->
          <div class="cluster-core"></div>
          
          <!-- 顶部积木 (功能模块) -->
          <div class="v-block block-top">
            <div class="vb-face front"><div class="rune"></div></div>
            <div class="vb-face back"></div>
            <div class="vb-face right"></div>
            <div class="vb-face left"></div>
            <div class="vb-face top">
            </div>
            <div class="vb-face bottom"></div>
          </div>
          
          <!-- 左下积木 (数据模块) -->
          <div class="v-block block-left">
            <div class="vb-face front"></div>
            <div class="vb-face back"></div>
            <div class="vb-face right"><div class="rune"></div></div>
            <div class="vb-face left"></div>
            <div class="vb-face top"></div>
            <div class="vb-face bottom"></div>
          </div>
          
          <!-- 右下积木 (逻辑模块) -->
          <div class="v-block block-right">
            <div class="vb-face front"></div>
            <div class="vb-face back"></div>
            <div class="vb-face right"></div>
            <div class="vb-face left"></div>
            <div class="vb-face top"><div class="rune"></div></div>
            <div class="vb-face bottom"></div>
          </div>
        </div>
        
        <div class="variable-label-3d">
          <span>变量系统</span>
          <span class="sub">VARIABLES</span>
        </div>
      </div>
    </transition>

    <!-- 底部右侧 3D 设置组件 (Hub 状态下显示) -->
    <transition name="fade-slide-up">
      <div class="settings-3d-wrapper" v-if="!isBookOpen" @click="openSettings" @mouseenter="soundManager.playHover()">
        <div class="ink-stand-group">
          <!-- 3D 墨水瓶 (立方体) -->
          <div class="bottle-cube">
            <div class="face front"></div>
            <div class="face back"></div>
            <div class="face left"></div>
            <div class="face right"></div>
            <div class="face top">
              <div class="bottle-neck"></div>
            </div>
            <div class="face bottom"></div>
            <!-- 瓶内墨水 (视觉层) -->
            <div class="ink-fill"></div>
          </div>
          
          <!-- 3D 羽毛笔 -->
          <div class="quill-3d">
            <i class="fas fa-feather-alt"></i>
          </div>
        </div>
        
        <!-- 悬浮文字 -->
        <div class="setting-label-3d">
          <span>系统设置</span>
          <span class="sub">SETTINGS</span>
        </div>
      </div>
    </transition>

    <!-- API 统计弹窗 -->
    <ApiStatsModal
      :visible="showStatsModal"
      :stats="currentStatsData"
      :type="currentStatsType"
      @close="showStatsModal = false"
    />

    <!-- 重新发送对话框 -->
    <Transition name="fade">
      <div v-if="showResendDialog" class="resend-dialog-overlay" @click.self="showResendDialog = false">
        <div class="resend-dialog-container">
          <!-- 背景光效 -->
          <div class="dialog-glow"></div>

          <!-- 四角装饰 -->
          <div class="dialog-corner corner-tl"></div>
          <div class="dialog-corner corner-tr"></div>
          <div class="dialog-corner corner-bl"></div>
          <div class="dialog-corner corner-br"></div>

          <div class="dialog-content-wrapper">
            <h3 class="dialog-title">重新发送</h3>
            <p class="dialog-subtitle">TARGET: {{ getPromptTitle(resendType) }}</p>

            <div class="input-area">
            <textarea 
              v-model="resendInstruction" 
              placeholder="输入追加指令 (可选)...\n例如：专注于更新人物的好感度数值"
              rows="3"
            ></textarea>
            </div>
            
            <p class="dialog-hint">追加的指令将作为额外的用户输入发送给AI</p>

            <div class="dialog-buttons">
              <button class="game-btn cancel" @click="showResendDialog = false">
              取消
              </button>
              <button class="game-btn confirm" @click="executeResend">
                确定
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { soundManager } from '../utils/sound'
import AdventureBook from './AdventureBook.vue'
import WorldMapModal from './WorldMapModal.vue'
import VariableSettings from './VariableSettings.vue'
import ApiLoadingPopup from './ApiLoadingPopup.vue'
import ApiStatsModal from './ApiStatsModal.vue'
import ApiUsageStatsPanel from './ApiUsageStatsPanel.vue'
import { useAppStore } from '../stores/appStore'
import { useApi } from '../composables/useApi'
import MemorySettings from './MemorySettings.vue'

// 导入背景图资源
import bg1 from '@/assets/game_hub_bg.jpg'
import bg2 from '@/assets/game_hub_bg_v2.jpg'
import bg3 from '@/assets/game_hub_bg_v3.jpg'
import bg4 from '@/assets/game_hub_bg_v4.jpg'

const props = defineProps({
  characterData: {
    type: Object,
    required: true
  },
  birthplaceData: {
    type: Object,
    default: null
  },
  lifeData: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['save-game', 'open-settings', 'go-home', 'open-variable-settings'])

// 随机背景逻辑
const backgrounds = [bg2, bg3, bg4, bg1]
const defaultBg = backgrounds[Math.floor(Math.random() * backgrounds.length)]
const dlcInGameBg = ref('')
const currentBg = computed(() => dlcInGameBg.value || defaultBg)

const store = useAppStore()
const { rateLimitState } = useApi()
const isBookOpen = ref(false)
const isOpening = ref(false)
const worldMapModalRef = ref(null)
const memorySettingsRef = ref(null)
const showMap = ref(false)
const showVariableSettings = ref(false)
const showPromptViewer = ref(false)
const showMemoryViewer = ref(false)
const isMemoryAnimating = ref(false)
const showHubFullscreenToggle = computed(() => (
  !isBookOpen.value &&
  !isOpening.value &&
  !showPromptViewer.value &&
  !showMemoryViewer.value &&
  !showMap.value &&
  !showVariableSettings.value
))
const isFullscreen = ref(false)
const apiUsageStatsPanelRef = ref(null)
const promptViewerPages = ['prompts', 'usage']
const promptViewerPage = ref('prompts')
const expandedPrompts = ref({
  main: true,
  variable: false,
  world: false,
  memory_ingest: false,
  memory_summary: false,
  memory_query_rewrite: false,
  memory_compile: false,
  memory_plan: false,
  vector_extract: false,
  vector_retrieve: false,
  story_expansion: false,
  story_judgment: false
})
const prompts = ref({
  main: '',
  variable: '',
  world: '',
  memory_ingest: '',
  memory_summary: '',
  memory_query_rewrite: '',
  memory_compile: '',
  memory_plan: '',
  vector_extract: '',
  vector_retrieve: '',
  story_expansion: '',
  story_judgment: ''
})
const rawResponses = ref({
  main: '',
  variable: '',
  world: '',
  memory_ingest: '',
  memory_summary: '',
  memory_query_rewrite: '',
  memory_compile: '',
  memory_plan: '',
  vector_extract: '',
  vector_retrieve: '',
  story_expansion: '',
  story_judgment: ''
})
const viewModes = ref({
  main: 'prompt',
  variable: 'prompt',
  world: 'prompt',
  memory_ingest: 'prompt',
  memory_summary: 'prompt',
  memory_query_rewrite: 'prompt',
  memory_compile: 'prompt',
  memory_plan: 'prompt',
  vector_extract: 'prompt',
  vector_retrieve: 'prompt',
  story_expansion: 'prompt',
  story_judgment: 'prompt'
}) // 'prompt' | 'response'
const readStatus = ref({
  main: true,
  variable: true,
  world: true,
  memory_ingest: true,
  memory_summary: true,
  memory_query_rewrite: true,
  memory_compile: true,
  memory_plan: true,
  vector_extract: true,
  vector_retrieve: true,
  story_expansion: true,
  story_judgment: true
}) // true = read, false = unread

function sanitizeDebugPromptStorageMap(source = {}) {
  const safeSource = source && typeof source === 'object' ? { ...source } : {}

  if (Object.prototype.hasOwnProperty.call(safeSource, 'story_generation') && !Object.prototype.hasOwnProperty.call(safeSource, 'story_expansion')) {
    safeSource.story_expansion = safeSource.story_generation
  }

  delete safeSource.story_generation
  delete safeSource.memory
  delete safeSource.memory_small
  delete safeSource.memory_large

  return safeSource
}

// 从 localStorage 恢复提示词
const savedPrompts = localStorage.getItem('debug_prompts')
if (savedPrompts) {
  try {
    prompts.value = {
      ...prompts.value,
      ...sanitizeDebugPromptStorageMap(JSON.parse(savedPrompts))
    }
  } catch (e) {
    console.warn('Failed to load saved prompts', e)
  }
}

// 从 localStorage 恢复原始回复
const savedResponses = localStorage.getItem('debug_responses')
if (savedResponses) {
  try {
    rawResponses.value = {
      ...rawResponses.value,
      ...sanitizeDebugPromptStorageMap(JSON.parse(savedResponses))
    }
  } catch (e) {
    console.warn('Failed to load saved responses', e)
  }
}

function migrateLegacyPromptRuntimeState() {
  const legacyPrompt = String(prompts.value.story_generation || '')
  const legacyResponse = String(rawResponses.value.story_generation || '')

  if (legacyPrompt && !String(prompts.value.story_expansion || '')) {
    prompts.value.story_expansion = legacyPrompt
  }
  if (legacyResponse && !String(rawResponses.value.story_expansion || '')) {
    rawResponses.value.story_expansion = legacyResponse
  }

  delete prompts.value.story_generation
  delete rawResponses.value.story_generation
  delete readStatus.value.story_generation
  delete expandedPrompts.value.story_generation
  delete viewModes.value.story_generation
}

migrateLegacyPromptRuntimeState()

// 监听提示词变化并保存
watch(prompts, (newVal) => {
  localStorage.setItem('debug_prompts', JSON.stringify(sanitizeDebugPromptStorageMap(newVal)))
}, { deep: true })

// 监听原始回复变化并保存
watch(rawResponses, (newVal) => {
  localStorage.setItem('debug_responses', JSON.stringify(sanitizeDebugPromptStorageMap(newVal)))
}, { deep: true })

const copySuccess = ref(false)
const exportSuccess = ref(false)
const isExportingStats = ref(false)
const isApiGenerating = ref(false)
const hasUnreadMessage = ref(false)
const hasNewPrompt = ref(false)
const activeBackgroundTask = ref([])
const externalBackgroundTask = ref([])
const visibleBackgroundTasks = ref([])
const adventureBookRef = ref(null)
const shouldMountAdventureBook = ref(false)
let adventureBookPrewarmHandle = null
let adventureBookPrewarmUsesIdleCallback = false
const BACKGROUND_TASK_MIN_VISIBLE_MS = 1600
const backgroundTaskShownAt = new Map()
const backgroundTaskHideTimers = new Map()

const hasVectorTasks = computed(() => {
  return visibleBackgroundTasks.value.includes('vector_extract') || visibleBackgroundTasks.value.includes('vector_retrieve')
})
const isApiRateLimitWaiting = computed(() => Number(rateLimitState.value?.remainingMs || 0) > 0)

function getRateLimitRemainingSeconds() {
  return Math.max(1, Math.ceil((Number(rateLimitState.value?.remainingMs || 0)) / 1000))
}
// API 统计相关
const apiStats = ref({ main: null, variable: null, world: null, memory_ingest: null, memory_summary: null, memory_query_rewrite: null, memory_compile: null, memory_plan: null, vector_extract: null, vector_retrieve: null, story_expansion: null, story_judgment: null })
delete apiStats.value.story_generation
const showStatsModal = ref(false)
const currentStatsType = ref('main')
const currentStatsData = ref(null)
// 重新发送相关
const showResendDialog = ref(false)
const resendType = ref('')
const resendInstruction = ref('')

function getFullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement || null
}

function syncFullscreenState() {
  isFullscreen.value = !!getFullscreenElement()
}

async function enterFullscreen() {
  const el = document.documentElement
  const request = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen
  if (request) {
    await request.call(el)
  }
}

async function exitFullscreen() {
  const exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen
  if (exit) {
    await exit.call(document)
  }
}

async function toggleFullscreen() {
  soundManager.playClick()
  try {
    if (getFullscreenElement()) {
      await exitFullscreen()
    } else {
      await enterFullscreen()
    }
  } catch (error) {
    console.warn('全屏切换失败:', error)
  } finally {
    syncFullscreenState()
  }
}

function openMap() {
  soundManager.playMapOpen()
  showMap.value = true
}

function clearAdventureBookPrewarm() {
  if (adventureBookPrewarmHandle == null) return

  if (
    adventureBookPrewarmUsesIdleCallback &&
    typeof window !== 'undefined' &&
    typeof window.cancelIdleCallback === 'function'
  ) {
    window.cancelIdleCallback(adventureBookPrewarmHandle)
  } else {
    clearTimeout(adventureBookPrewarmHandle)
  }

  adventureBookPrewarmHandle = null
  adventureBookPrewarmUsesIdleCallback = false
}

function scheduleAdventureBookPrewarm() {
  if (shouldMountAdventureBook.value || adventureBookPrewarmHandle != null) return

  const run = () => {
    adventureBookPrewarmHandle = null
    adventureBookPrewarmUsesIdleCallback = false
    shouldMountAdventureBook.value = true
  }

  if (
    typeof window !== 'undefined' &&
    typeof window.requestIdleCallback === 'function'
  ) {
    adventureBookPrewarmUsesIdleCallback = true
    adventureBookPrewarmHandle = window.requestIdleCallback(run, { timeout: 1600 })
  } else {
    adventureBookPrewarmUsesIdleCallback = false
    adventureBookPrewarmHandle = setTimeout(run, 700)
  }
}

function openBook() {
  if (isOpening.value || isBookOpen.value) return
  
  soundManager.playClick()
  hasUnreadMessage.value = false // 打开书本时消除未读提醒
  isOpening.value = true
  clearAdventureBookPrewarm()
  shouldMountAdventureBook.value = true
  
  // 立即显示内容，不再等待动画
  isBookOpen.value = true
  store.isBookOpen = true // 同步到store
  
  // 动画结束后重置状态
  setTimeout(() => {
    isOpening.value = false
  }, 1000)
}

function closeBook() {
  soundManager.playClose()
  isBookOpen.value = false
  store.isBookOpen = false // 同步到store
}

async function ensureAdventureBookMounted() {
  if (adventureBookRef.value) {
    return adventureBookRef.value
  }

  if (!isBookOpen.value) {
    openBook()
  } else {
    shouldMountAdventureBook.value = true
  }

  await nextTick()

  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (adventureBookRef.value) return adventureBookRef.value
    await new Promise(resolve => setTimeout(resolve, 60))
    await nextTick()
  }

  return null
}

function goHome() {
  soundManager.playClick()
  emit('go-home')
}

function openSettings() {
  soundManager.playClick()
  emit('open-settings')
}

function openVariableSettings() {
  soundManager.playClick()
  showVariableSettings.value = true
}

function togglePromptViewer() {
  soundManager.playClick()
  showPromptViewer.value = !showPromptViewer.value
  /* 移除此逻辑，改为基于 readStatus 判断
  if (showPromptViewer.value) {
    hasNewPrompt.value = false // 打开查看器时消除绿点
  }
  */
}

function setPromptViewerPage(page) {
  if (!promptViewerPages.includes(page)) return
  promptViewerPage.value = page
}

function goPromptViewerPrev() {
  if (!canNavigatePromptViewerPrev.value) return
  soundManager.playClick()
  setPromptViewerPage(promptViewerPages[promptViewerPageIndex.value - 1])
}

function goPromptViewerNext() {
  if (!canNavigatePromptViewerNext.value) return
  soundManager.playClick()
  setPromptViewerPage(promptViewerPages[promptViewerPageIndex.value + 1])
}

function toggleMemoryViewer() {
  soundManager.playClick()
  if (showMemoryViewer.value) {
    showMemoryViewer.value = false
  } else {
    showMemoryViewer.value = true
  }
}

async function openAdventureBookForAgent() {
  const alreadyVisible = isBookOpen.value === true
  await ensureAdventureBookMounted()
  return alreadyVisible ? '冒险纪行已处于打开状态。' : '已打开冒险纪行。'
}

async function openPlayerSheetForAgent(payload = {}) {
  const instance = await ensureAdventureBookMounted()
  if (!instance?.openPlayerSheetForAgent) {
    throw new Error('冒险纪行尚未准备完成，暂时无法打开玩家面板。')
  }

  return instance.openPlayerSheetForAgent(payload)
}

async function openCharacterDetailForAgent(payload = {}) {
  const instance = await ensureAdventureBookMounted()
  if (!instance?.openCharacterDetailForAgent) {
    throw new Error('冒险纪行尚未准备完成，暂时无法打开人物详情。')
  }

  return instance.openCharacterDetailForAgent(payload)
}

async function openMemorySettingsForAgent() {
  const alreadyVisible = showMemoryViewer.value === true
  showMemoryViewer.value = true
  return alreadyVisible ? '记忆系统已处于打开状态。' : '已打开记忆系统。'
}

async function openPromptViewerForAgent() {
  const alreadyVisible = showPromptViewer.value === true
  showPromptViewer.value = true
  promptViewerPage.value = 'prompts'
  return alreadyVisible ? '提示词查看器已处于打开状态。' : '已打开提示词查看器。'
}

async function openWorldMapForAgent() {
  const alreadyVisible = showMap.value === true
  showMap.value = true
  return alreadyVisible ? '世界地图已处于打开状态。' : '已打开世界地图。'
}

async function openWorldMapEvolutionForAgent() {
  showMap.value = true
  await nextTick()
  const modal = worldMapModalRef.value
  if (!modal?.openEvolutionSettingsForAgent) {
    throw new Error('世界地图弹窗尚未准备完成，暂时无法打开世界演化设置。')
  }
  return modal.openEvolutionSettingsForAgent()
}

async function openWorldMapViewForAgent() {
  showMap.value = true
  await nextTick()
  const modal = worldMapModalRef.value
  if (!modal?.openMapViewForAgent) {
    throw new Error('世界地图弹窗尚未准备完成，暂时无法切回世界地图视图。')
  }
  return modal.openMapViewForAgent()
}

async function openMemoryPromptVarsForAgent() {
  showMemoryViewer.value = true
  await nextTick()
  const modal = memorySettingsRef.value
  if (!modal?.openPromptVarsForAgent) {
    throw new Error('记忆系统面板尚未准备完成，暂时无法打开提示词变量说明。')
  }
  return modal.openPromptVarsForAgent()
}

async function openMemoryManualMergeForAgent() {
  showMemoryViewer.value = true
  await nextTick()
  const modal = memorySettingsRef.value
  if (!modal?.openManualMergeForAgent) {
    throw new Error('记忆系统面板尚未准备完成，暂时无法打开手动合并。')
  }
  return modal.openManualMergeForAgent()
}

function getAgentState() {
  const worldMapState = worldMapModalRef.value?.getAgentState?.() || null
  const memoryState = memorySettingsRef.value?.getAgentState?.() || null
  const adventureBookState = adventureBookRef.value?.getAgentState?.() || null

  let activePanelId = 'game.main'
  let activePanelLabel = '主游戏界面'
  let groups = []
  let visibleText = ''
  let summaryText = ''

  if (showMemoryViewer.value && memoryState) {
    activePanelId = memoryState.activePanelId || 'settings.memory'
    activePanelLabel = memoryState.activePanelLabel || '记忆系统'
    groups = Array.isArray(memoryState.groups) ? memoryState.groups : []
    visibleText = typeof memoryState.visibleText === 'string' ? memoryState.visibleText : ''
    summaryText = typeof memoryState.summaryText === 'string' ? memoryState.summaryText : ''
  } else if (showMap.value && worldMapState) {
    activePanelId = worldMapState.activePanelId || 'settings.world_map.view'
    activePanelLabel = worldMapState.activePanelLabel || '世界地图'
    groups = Array.isArray(worldMapState.groups) ? worldMapState.groups : []
    visibleText = typeof worldMapState.visibleText === 'string' ? worldMapState.visibleText : ''
    summaryText = typeof worldMapState.summaryText === 'string' ? worldMapState.summaryText : ''
  } else if (isBookOpen.value && adventureBookState) {
    activePanelId = adventureBookState.activePanelId || 'game.adventure_book'
    activePanelLabel = adventureBookState.activePanelLabel || '冒险纪行'
    groups = Array.isArray(adventureBookState.groups) ? adventureBookState.groups : []
    visibleText = typeof adventureBookState.visibleText === 'string' ? adventureBookState.visibleText : ''
    summaryText = typeof adventureBookState.summaryText === 'string' ? adventureBookState.summaryText : ''
  } else if (showPromptViewer.value) {
    activePanelId = 'game.prompt_viewer'
    activePanelLabel = '提示词查看器'
  }

  return {
    activePanelId,
    activePanelLabel,
    groups,
    visibleText,
    summaryText,
    showAdventureBook: isBookOpen.value === true,
    showPromptViewer: showPromptViewer.value === true,
    showWorldMap: showMap.value === true,
    showMemoryViewer: showMemoryViewer.value === true,
    worldMapState,
    memoryState,
    adventureBookState,
    promptCount: Object.values(prompts.value).filter(Boolean).length,
    promptTypes: Object.entries(prompts.value)
      .filter(([_, content]) => Boolean(content))
      .map(([type]) => getPromptTitle(type))
  }
}

async function copyPrompt() {
  // 复制所有非空提示词
  const text = Object.entries(prompts.value)
    .filter(([_, content]) => content)
    .map(([type, content]) => `[${getPromptTitle(type)}]\n${content}`)
    .join('\n\n' + '-'.repeat(20) + '\n\n')
    
  if (!text) return
  
  try {
    await navigator.clipboard.writeText(text)
    copySuccess.value = true
    soundManager.playClick()
    setTimeout(() => {
      copySuccess.value = false
    }, 2000)
  } catch (error) {
    console.error('复制失败:', error)
  }
}

async function exportApiUsageStatsImage() {
  if (!apiUsageStatsPanelRef.value?.exportAsImage) return
  if (!hasApiUsageStatsData.value || isExportingStats.value) return

  isExportingStats.value = true
  exportSuccess.value = false

  try {
    soundManager.playClick()
    const exported = await apiUsageStatsPanelRef.value.exportAsImage()
    if (exported) {
      exportSuccess.value = true
      setTimeout(() => {
        exportSuccess.value = false
      }, 2200)
    }
  } catch (error) {
    console.error('导出 API 统计图片失败:', error)
  } finally {
    isExportingStats.value = false
  }
}

async function handlePromptViewerPrimaryAction() {
  if (promptViewerPage.value === 'usage') {
    await exportApiUsageStatsImage()
    return
  }
  await copyPrompt()
}

function getPromptTitle(type) {
  const normalizedType = normalizePromptTaskType(type)
  const titles = {
    main: '正文回复',
    variable: '变量系统',
    world: '世界演化',
    text_optimization: '正文优化',
    memory_ingest: '叙事记忆写入',
    memory_summary: '记忆摘要保存',
    memory_query_rewrite: '对象查询改写',
    memory_compile: '叙事上下文编译',
    memory_plan: '发送前检索规划',
    vector_extract: '记忆事实提取',
    vector_retrieve: '相关记忆检索',
    story_generation: '剧情扩充',
    story_expansion: '剧情扩充',
    story_judgment: '剧情判定'
  }
  return titles[normalizedType] || normalizedType
}

function toggleExpand(type) {
  soundManager.playClick()
  expandedPrompts.value[type] = !expandedPrompts.value[type]
  if (expandedPrompts.value[type]) {
    readStatus.value[type] = true // Mark as read when expanded
    updateGlobalReadStatus()
  }
}

function clearPrompt(type) {
  soundManager.playClick()
  prompts.value[type] = ''
}

const hasAnyPrompt = computed(() => Object.values(prompts.value).some(p => p))
const promptViewerPageIndex = computed(() => promptViewerPages.indexOf(promptViewerPage.value))
const promptViewerPageLabel = computed(() => (
  promptViewerPage.value === 'usage' ? '调用统计页' : '提示词页'
))
const promptViewerHintText = computed(() => (
  promptViewerPage.value === 'usage'
    ? '按模型累计展示当前存档中的 API 调用统计'
    : '提示词由系统根据当前游戏状态自动生成'
))
const hasApiUsageStatsData = computed(() => {
  const rawStats = store.apiUsageStats && typeof store.apiUsageStats === 'object' ? store.apiUsageStats : {}
  const modelMap = rawStats.models && typeof rawStats.models === 'object' ? rawStats.models : {}
  return Object.values(modelMap).some(entry => Number(entry?.calls) > 0)
})
const canNavigatePromptViewerPrev = computed(() => promptViewerPageIndex.value > 0)
const canNavigatePromptViewerNext = computed(() => promptViewerPageIndex.value < promptViewerPages.length - 1)
const promptViewerPrimaryLabel = computed(() => {
  if (promptViewerPage.value === 'usage') {
    if (exportSuccess.value) return '已导出'
    return isExportingStats.value ? '导出中...' : '导出图片'
  }
  return copySuccess.value ? '已复制' : '复制提示词'
})
const promptViewerPrimaryIcon = computed(() => {
  if (promptViewerPage.value === 'usage') {
    return exportSuccess.value ? 'fa-check' : 'fa-image'
  }
  return copySuccess.value ? 'fa-check' : 'fa-copy'
})
const isPromptViewerPrimaryDisabled = computed(() => (
  promptViewerPage.value === 'usage'
    ? (!hasApiUsageStatsData.value || isExportingStats.value)
    : !hasAnyPrompt.value
))

// 暴露方法供外部调用更新提示词
function normalizePromptTaskType(type = '') {
  const rawType = String(type || '').trim()
  return rawType === 'story_generation' ? 'story_expansion' : rawType
}

function updatePrompt(type, prompt) {
  // 兼容旧调用 (prompt)
  if (prompt === undefined && typeof type === 'string') {
    prompts.value.main = type
    readStatus.value.main = false
  } else {
    const rawType = String(type || '').trim()
    const normalizedType = normalizePromptTaskType(rawType)
    if (rawType && rawType !== normalizedType) {
      delete prompts.value[rawType]
      delete rawResponses.value[rawType]
      delete apiStats.value[rawType]
      delete readStatus.value[rawType]
      delete expandedPrompts.value[rawType]
      delete viewModes.value[rawType]
    }
    prompts.value[normalizedType] = prompt
    readStatus.value[normalizedType] = false
  }
  updateGlobalReadStatus()
}

function updateResponse(type, response) {
  const rawType = String(type || '').trim()
  const normalizedType = normalizePromptTaskType(rawType)
  if (rawType && rawType !== normalizedType) {
    delete rawResponses.value[rawType]
  }
  rawResponses.value[normalizedType] = response
  // Response usually comes after prompt, so we can keep it unread if prompt made it unread
}

function updateStats(type, stats) {
  const rawType = String(type || '').trim()
  const normalizedType = normalizePromptTaskType(rawType)
  if (rawType && rawType !== normalizedType) {
    delete apiStats.value[rawType]
  }
  apiStats.value[normalizedType] = stats
  if (stats) {
    store.recordApiUsageStat(normalizedType, stats)
  }
}

function showStats(type) {
  if (!apiStats.value[type]) return
  soundManager.playClick()
  currentStatsType.value = type
  currentStatsData.value = apiStats.value[type]
  showStatsModal.value = true
}

function openResendDialog(type) {
  soundManager.playClick()
  resendType.value = normalizePromptTaskType(type)
  resendInstruction.value = ''
  showResendDialog.value = true
}

function executeResend() {
  if (!adventureBookRef.value) return
  
  soundManager.playClick()
  showResendDialog.value = false
  
  // 调用 AdventureBook 的重新发送方法
  const instruction = resendInstruction.value.trim()
  adventureBookRef.value.resendTask(normalizePromptTaskType(resendType.value), instruction)
}

function updateGlobalReadStatus() {
  // If any item is unread, show global notification
  hasNewPrompt.value = Object.values(readStatus.value).some(status => !status)
}

function toggleViewMode(type) {
  soundManager.playClick()
  viewModes.value[type] = viewModes.value[type] === 'prompt' ? 'response' : 'prompt'
}

function setApiGenerating(status) {
  isApiGenerating.value = status
  // 当生成结束且书未打开时，显示羽毛笔提醒
  if (!status && !isBookOpen.value) {
    hasUnreadMessage.value = true
  }
}

function normalizeBackgroundTasks(tasks) {
  if (!Array.isArray(tasks)) return []
  return [...new Set(
    tasks
      .map(taskId => String(taskId || '').trim())
      .filter(Boolean)
  )]
}

function ensureBackgroundTaskVisible(taskId) {
  if (!taskId) return
  const hadPendingHide = backgroundTaskHideTimers.has(taskId)
  const pendingTimer = backgroundTaskHideTimers.get(taskId)
  if (pendingTimer) {
    clearTimeout(pendingTimer)
    backgroundTaskHideTimers.delete(taskId)
  }

  if (!visibleBackgroundTasks.value.includes(taskId)) {
    visibleBackgroundTasks.value = [...visibleBackgroundTasks.value, taskId]
  }

  if (!backgroundTaskShownAt.has(taskId) || hadPendingHide) {
    backgroundTaskShownAt.set(taskId, Date.now())
  }
}

function scheduleBackgroundTaskHide(taskId) {
  if (!taskId) return
  const shownAt = backgroundTaskShownAt.get(taskId) || Date.now()
  const elapsed = Date.now() - shownAt
  const remaining = Math.max(0, BACKGROUND_TASK_MIN_VISIBLE_MS - elapsed)

  const existingTimer = backgroundTaskHideTimers.get(taskId)
  if (existingTimer) {
    clearTimeout(existingTimer)
    backgroundTaskHideTimers.delete(taskId)
  }

  const finalizeHide = () => {
    visibleBackgroundTasks.value = visibleBackgroundTasks.value.filter(id => id !== taskId)
    backgroundTaskShownAt.delete(taskId)
    backgroundTaskHideTimers.delete(taskId)
  }

  if (remaining <= 0) {
    finalizeHide()
    return
  }

  const timer = setTimeout(finalizeHide, remaining)
  backgroundTaskHideTimers.set(taskId, timer)
}

function getMergedBackgroundTasks() {
  return normalizeBackgroundTasks([
    ...activeBackgroundTask.value,
    ...externalBackgroundTask.value
  ])
}

function syncVisibleBackgroundTasks(tasks) {
  const normalizedTasks = normalizeBackgroundTasks(tasks)
  normalizedTasks.forEach(ensureBackgroundTaskVisible)

  const normalizedSet = new Set(normalizedTasks)
  visibleBackgroundTasks.value.forEach((taskId) => {
    if (!normalizedSet.has(taskId)) {
      scheduleBackgroundTaskHide(taskId)
    }
  })
}

function syncBackgroundTaskDisplay(tasks) {
  const normalizedTasks = normalizeBackgroundTasks(tasks)
  activeBackgroundTask.value = normalizedTasks
  syncVisibleBackgroundTasks(getMergedBackgroundTasks())
}

function clearBackgroundTaskDisplay(immediate = false) {
  activeBackgroundTask.value = []
  const mergedTasks = getMergedBackgroundTasks()
  if (immediate) {
    backgroundTaskHideTimers.forEach(timer => clearTimeout(timer))
    backgroundTaskHideTimers.clear()
    backgroundTaskShownAt.clear()
    visibleBackgroundTasks.value = []
    syncVisibleBackgroundTasks(mergedTasks)
    return
  }

  syncVisibleBackgroundTasks(mergedTasks)
}

function updateBackgroundTask(tasks) {
  syncBackgroundTaskDisplay(tasks)
}

function updateExternalBackgroundTask(tasks) {
  externalBackgroundTask.value = normalizeBackgroundTasks(tasks)
  syncVisibleBackgroundTasks(getMergedBackgroundTasks())
}

function pushExternalPromptDebug(payload = {}, legacyPrompt = '', legacyResponse = '') {
  const normalizedPayload = typeof payload === 'string'
    ? { type: payload, prompt: legacyPrompt, response: legacyResponse }
    : (payload || {})

  const rawType = String(normalizedPayload?.type || '').trim()
  const type = rawType === 'story_generation' ? 'story_expansion' : rawType
  if (!type) return

  if (typeof normalizedPayload?.prompt === 'string') {
    updatePrompt(type, normalizedPayload.prompt)
  }
  if (typeof normalizedPayload?.response === 'string') {
    updateResponse(type, normalizedPayload.response)
  }
  if (normalizedPayload?.stats) {
    updateStats(type, normalizedPayload.stats)
  }
}

function getTaskLoadingText(taskId) {
  const names = {
    variable: '正在更新变量...',
    world: '正在推演世界...',
    text_optimization: '正在优化正文...',
    main: '正在生成回复...',
    memory_ingest: '正在写入叙事记忆...',
    memory_summary: '正在保存记忆摘要...',
    memory_query_rewrite: '正在改写对象检索查询...',
    memory_compile: '正在编译叙事记忆上下文...',
    memory_plan: '正在规划检索记忆...',
    vector_extract: '正在提取记忆事实...',
    vector_retrieve: '正在检索相关记忆...',
    story_generation: '正在请求剧情扩充...',
    story_expansion: '正在请求剧情扩充...',
    story_judgment: '正在请求剧情判定...'
  }
  const baseText = names[taskId] || '正在处理...'
  if (isApiRateLimitWaiting.value) {
    return `${baseText}（限速等待 ${getRateLimitRemainingSeconds()} 秒）`
  }
  return baseText
}

function cancelTask(taskId) {
  if (adventureBookRef.value) {
    adventureBookRef.value.cancelTask(taskId)
  }

  activeBackgroundTask.value = activeBackgroundTask.value.filter(id => id !== taskId)
  externalBackgroundTask.value = externalBackgroundTask.value.filter(id => id !== taskId)
  syncVisibleBackgroundTasks(getMergedBackgroundTasks())
}

function cancelGeneration() {
  if (adventureBookRef.value) {
    adventureBookRef.value.cancelGeneration()
  }
  clearBackgroundTaskDisplay(true)
}

onUnmounted(() => {
  backgroundTaskHideTimers.forEach(timer => clearTimeout(timer))
  backgroundTaskHideTimers.clear()
  backgroundTaskShownAt.clear()
})

async function openStoryEditorForAgent(payload = {}) {
  const instance = await ensureAdventureBookMounted()
  if (!instance?.openStoryEditorByIndex) {
    throw new Error('冒险纪行尚未准备完成，暂时无法打开正文编辑器。')
  }

  return instance.openStoryEditorByIndex(payload)
}

async function editStoryMessageForAgent(payload = {}) {
  const instance = await ensureAdventureBookMounted()
  if (!instance?.applyStoryEditByIndex) {
    throw new Error('冒险纪行尚未准备完成，暂时无法修改正文。')
  }

  return instance.applyStoryEditByIndex(payload, payload?.content)
}

async function resendStoryMessageForAgent(payload = {}) {
  const instance = await ensureAdventureBookMounted()
  if (!instance?.resendStoryMessageByIndex) {
    throw new Error('冒险纪行尚未准备完成，暂时无法重发正文。')
  }

  return instance.resendStoryMessageByIndex(payload)
}

async function retrySystemLogTaskForAgent(payload = {}) {
  const instance = await ensureAdventureBookMounted()
  if (!instance?.retrySystemLogTask) {
    throw new Error('冒险纪行尚未准备完成，暂时无法重试系统日志任务。')
  }

  return instance.retrySystemLogTask(payload)
}

// 暴露给父组件
defineExpose({
  updatePrompt,
  updateResponse,
  setApiGenerating,
  getAgentState,
  openAdventureBookForAgent,
  openPlayerSheetForAgent,
  openCharacterDetailForAgent,
  openMemorySettingsForAgent,
  openMemoryPromptVarsForAgent,
  openMemoryManualMergeForAgent,
  openPromptViewerForAgent,
  openWorldMapForAgent,
  openWorldMapEvolutionForAgent,
  openWorldMapViewForAgent,
  openStoryEditorForAgent,
  editStoryMessageForAgent,
  resendStoryMessageForAgent,
  retrySystemLogTaskForAgent,
  pushExternalPromptDebug,
  updateExternalBackgroundTask
})

if (typeof window !== 'undefined') {
  window.__yishijieGameMainGetAgentState = getAgentState
  window.__yishijieRetrySystemLogTask = retrySystemLogTaskForAgent
  window.__yishijiePushExternalPromptDebug = pushExternalPromptDebug
  window.__yishijieSetExternalBackgroundTasks = updateExternalBackgroundTask
}

// 书籍封面显示逻辑
const difficultyIcon = computed(() => {
  const diff = props.characterData?.difficulty || 'normal'
  const icons = {
    easy: 'fa-dove',
    normal: 'fa-user',
    hard: 'fa-skull',
    master: 'fa-dragon',
    honor: 'fa-crown'
  }
  return icons[diff] || 'fa-book-dead'
})

const coverRaceText = computed(() => {
  const raceName = props.characterData?.race?.name
  // 如果是中文，直接显示；如果是英文，转大写
  return raceName ? raceName.toUpperCase() : 'UNKNOWN'
})

const coverLevelText = computed(() => {
  // 尝试从 lifeData 获取等级，如果没有则默认为 1
  // 注意：lifeData 结构可能随版本变化，这里做个防御性检查
  const level = props.lifeData?.level || props.characterData?.level || 1
  return `LEVEL ${level}`
})

// 加载 DLC 游戏内背景
async function loadDlcInGameBackground() {
  try {
    const pack = await store.getActiveDlcPack()
    const bgImage = pack?.data?.backgroundDesign?.inGame?.backgroundImage
    dlcInGameBg.value = bgImage || ''
  } catch (e) {
    console.warn('加载 DLC 游戏内背景失败:', e)
    dlcInGameBg.value = ''
  }
}

onMounted(() => {
  store.isBookOpen = false
  scheduleAdventureBookPrewarm()
  loadDlcInGameBackground()
  document.addEventListener('fullscreenchange', syncFullscreenState)
  document.addEventListener('webkitfullscreenchange', syncFullscreenState)
  document.addEventListener('msfullscreenchange', syncFullscreenState)
  syncFullscreenState()
})

onUnmounted(() => {
  store.isBookOpen = false
  clearAdventureBookPrewarm()
  document.removeEventListener('fullscreenchange', syncFullscreenState)
  document.removeEventListener('webkitfullscreenchange', syncFullscreenState)
  document.removeEventListener('msfullscreenchange', syncFullscreenState)
  if (typeof window !== 'undefined') {
    delete window.__yishijieRetrySystemLogTask
  }
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700&family=Noto+Serif+SC:wght@400;700&display=swap');

.fullscreen-toggle {
  position: fixed;
  top: 12px;
  right: 12px;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  padding: 0;
  cursor: pointer;
  z-index: 120;
  color: rgba(255, 255, 255, 0.68);
  transition: color 0.2s ease, transform 0.2s ease;
}

.fullscreen-toggle i {
  font-size: 14px;
  filter: drop-shadow(0 0 6px rgba(0, 0, 0, 0.45));
}

.fullscreen-toggle:hover {
  color: rgba(255, 255, 255, 0.95);
  transform: scale(1.08);
}

.fullscreen-toggle:active {
  transform: scale(0.94);
}

.fullscreen-toggle:focus-visible {
  outline: 1px solid rgba(255, 255, 255, 0.5);
  outline-offset: 2px;
}

.game-hub-screen {
  position: fixed;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  font-family: 'Noto Serif SC', serif;
  color: #fff;
  overflow: hidden;
  perspective: 1500px; /* 3D 透视 */
}

/* ===== 背景 ===== */
.hub-background {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.background-image {
  position: absolute;
  inset: 0;
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  filter: brightness(0.6); /* 稍微压暗以突出前景 */
}

.vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, transparent 30%, rgba(0,0,0,0.8) 100%);
}

/* ===== 3D 场景容器 ===== */
.scene-container {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10;
  transition: transform 1s cubic-bezier(0.19, 1, 0.22, 1);
}

.scene-container.book-opened {
  transform: scale(3); /* 打开时放大，营造进入书本的感觉 */
  opacity: 0; /* 最终消失，让位给 overlay */
  pointer-events: none;
}

/* ===== 3D 书籍 ===== */
.book-wrapper {
  position: relative;
  width: 300px;
  height: 420px;
  cursor: pointer;
  transform-style: preserve-3d;
  transition: transform 0.5s ease;
}

.book-wrapper:hover {
  transform: translateY(-20px) rotateX(10deg) rotateY(-10deg);
}

/* 打开动画状态 */
.book-wrapper.opening {
  pointer-events: none;
}

.book-wrapper.opening .book-cover-front {
  transform: translateZ(25px) rotateY(-160deg);
}

.book-wrapper.opening .book-3d {
  /* 打开时稍微放正一点，方便看清内部 */
  transform: rotateY(0deg) rotateX(10deg) scale(1.1);
  transition: transform 1s ease;
}

.book-3d {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transform: rotateY(-15deg) rotateX(20deg); /* 初始倾斜角度 */
  transition: transform 0.5s ease;
}

/* 书籍各个面 */
.book-cover-front {
  position: absolute;
  width: 100%;
  height: 100%;
  /* 移除背景色，由子元素负责 */
  transform: translateZ(25px);
  transform-origin: left center;
  transform-style: preserve-3d;
  transition: transform 1s cubic-bezier(0.645, 0.045, 0.355, 1);
  border-radius: 8px 4px 4px 8px;
  /* 移除 overflow:hidden 以便显示背面，或将其移至 front-face-content */
}

.front-face-content {
  position: absolute;
  inset: 0;
  background: #721c24;
  border-radius: 8px 4px 4px 8px;
  overflow: hidden;
  backface-visibility: hidden;
  box-shadow:
    inset -4px 0 10px rgba(0,0,0,0.5),
    inset 0 0 20px rgba(0,0,0,0.3),
    10px 10px 30px rgba(0,0,0,0.6);
  display: flex;
  justify-content: center;
  align-items: center;
}

.cover-texture {
  position: absolute;
  inset: 0;
  background-image: url('https://www.transparenttextures.com/patterns/leather.png');
  opacity: 0.4;
  mix-blend-mode: multiply;
}

.cover-ornament {
  position: relative;
  z-index: 2;
  border: 2px solid #c6a664;
  width: 80%;
  height: 80%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #c6a664;
}

.ornament-center {
  font-size: 60px;
  margin-bottom: 20px;
  filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5));
}

.cover-title {
  font-family: 'Cinzel', serif;
  font-size: 24px;
  font-weight: bold;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 5px;
  text-shadow: 0 2px 4px rgba(0,0,0,0.5);
}

.cover-corner {
  position: absolute;
  width: 40px;
  height: 40px;
  border: 4px solid #c6a664;
  z-index: 2;
}

.tl { top: 15px; left: 15px; border-right: none; border-bottom: none; }
.tr { top: 15px; right: 15px; border-left: none; border-bottom: none; }
.bl { bottom: 15px; left: 15px; border-right: none; border-top: none; }
.br { bottom: 15px; right: 15px; border-left: none; border-top: none; }

.book-spine {
  position: absolute;
  top: 0;
  left: 0;
  width: 50px;
  height: 100%;
  background: linear-gradient(90deg, #4a1218, #5a161c, #4a1218);
  transform: translateX(-25px) rotateY(-90deg);
  box-shadow: inset 0 0 15px rgba(0,0,0,0.5);
}

.book-cover-back {
  position: absolute;
  width: 100%;
  height: 100%;
  background: #721c24;
  transform: translateZ(-25px);
  border-radius: 4px 8px 8px 4px;
  box-shadow:
    inset 0 0 20px rgba(0,0,0,0.3),
    -5px 5px 20px rgba(0,0,0,0.4);
  /* 确保内页显示在上面 */
  transform-style: preserve-3d;
}

.book-pages-right {
  position: absolute;
  top: 0;
  bottom: 0;
  right: 0;
  width: 50px;
  background: linear-gradient(90deg, #e6d2b5, #f3e5ce, #e6d2b5);
  transform: translateX(25px) rotateY(90deg);
  background-image: repeating-linear-gradient(90deg, #f3e5ce 0px, #e6d2b5 1px, #f3e5ce 2px);
  box-shadow:
    inset 0 0 10px rgba(0,0,0,0.1),
    2px 0 5px rgba(0,0,0,0.2);
}

.book-pages-top {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 50px;
  background: linear-gradient(180deg, #e6d2b5, #f3e5ce);
  transform: translateY(-25px) rotateX(90deg);
  background-image: repeating-linear-gradient(0deg, #f3e5ce 0px, #e6d2b5 1px, #f3e5ce 2px);
  box-shadow: inset 0 0 10px rgba(0,0,0,0.1);
}

.book-pages-bottom {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 50px;
  background: linear-gradient(0deg, #e6d2b5, #f3e5ce);
  transform: translateY(25px) rotateX(-90deg);
  background-image: repeating-linear-gradient(0deg, #f3e5ce 0px, #e6d2b5 1px, #f3e5ce 2px);
  box-shadow: inset 0 0 10px rgba(0,0,0,0.1);
}

/* 动态书页动画 */
.dynamic-page {
  position: absolute;
  width: 98%;
  height: 96%;
  top: 2%;
  left: 0;
  background: #f3e5ce;
  transform-origin: left center;
  transform: translateZ(20px); 
  border-radius: 4px;
  box-shadow: inset 0 0 10px rgba(0,0,0,0.1);
  transition: transform 1s cubic-bezier(0.645, 0.045, 0.355, 1);
  z-index: 1;
  overflow: hidden;
}

/* ===== 内页装饰与文字效果 ===== */
.inner-paper {
  position: absolute;
  top: 4px; bottom: 4px;
  left: 4px; right: 4px;
  background: #f3e5ce;
  box-shadow: inset 0 0 15px rgba(139, 115, 85, 0.2);
  /* 纸张纹理 */
  background-image: url('https://www.transparenttextures.com/patterns/cream-paper.png');
}

.inner-paper.front {
  /* 前封面的内侧：旋转180度放到背面 */
  transform: rotateY(180deg) translateZ(1px);
  border-radius: 4px 0 0 4px;
}

.inner-paper.back {
  /* 后封面的内侧：稍微浮起一点 */
  transform: translateZ(1px);
  border-radius: 0 4px 4px 0;
}

.page-decor {
  width: 100%;
  height: 100%;
  padding: 20px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  opacity: 0.7;
}

/* 魔法文字线 */
.text-lines {
  flex: 1;
  width: 100%;
  background-image: repeating-linear-gradient(
    transparent 0px,
    transparent 12px,
    rgba(61, 52, 43, 0.3) 13px,
    transparent 14px
  );
  mask-image: linear-gradient(to bottom, transparent, black 10%, black 90%, transparent);
  -webkit-mask-image: linear-gradient(to bottom, transparent, black 10%, black 90%, transparent);
}

/* 魔法符号 */
.magic-symbol {
  width: 60px;
  height: 60px;
  margin-bottom: 20px;
  border: 2px solid rgba(198, 166, 100, 0.6);
  border-radius: 50%;
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
}

.magic-symbol::after {
  content: '۞';
  font-size: 30px;
  color: rgba(61, 52, 43, 0.6);
}

.magic-circle-small {
  width: 40px;
  height: 40px;
  border: 1px solid rgba(198, 166, 100, 0.5);
  border-radius: 50%;
  margin: 10px auto;
  position: relative;
}

.magic-circle-small::before {
  content: '';
  position: absolute;
  inset: 4px;
  border: 1px dashed rgba(61, 52, 43, 0.3);
  border-radius: 50%;
}

/* 翻书动画关键帧 */
.book-wrapper.opening .dynamic-page.page-1 {
  transform: translateZ(20px) rotateY(-155deg);
  transition-delay: 0.1s;
}

.book-wrapper.opening .dynamic-page.page-2 {
  transform: translateZ(20px) rotateY(-145deg);
  transition-delay: 0.2s;
}

.book-wrapper.opening .dynamic-page.page-3 {
  transform: translateZ(20px) rotateY(-135deg);
  transition-delay: 0.25s;
}

/* ===== 悬浮提示 ===== */
.interaction-hint {
  position: absolute;
  bottom: -60px;
  left: 50%;
  transform: translateX(-50%);
  text-align: center;
  opacity: 0;
  transition: opacity 0.3s ease;
  animation: float 2s infinite ease-in-out;
}

.book-wrapper:hover .interaction-hint {
  opacity: 1;
}

@keyframes float {
  0%, 100% { transform: translateX(-50%) translateY(0); }
  50% { transform: translateX(-50%) translateY(-10px); }
}

.hint-text {
  font-family: 'Noto Serif SC', serif;
  font-size: 16px;
  color: rgba(255, 255, 255, 0.8);
  letter-spacing: 2px;
  text-shadow: 0 2px 4px rgba(0,0,0,0.8);
}

.hint-line {
  width: 40px;
  height: 2px;
  background: var(--gold-accent, #c6a664);
  margin: 5px auto 0;
}

/* ===== 内容覆盖层 ===== */
.book-content-overlay {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
  /* 稍微缩放一点，不要占满全屏，更有“打开一本书”的感觉 */
  width: 100%;
  height: 100%;
}

/* 过渡动画: book-content-fade */
.book-content-fade-enter-active,
.book-content-fade-leave-active {
  transition: opacity 0.8s ease, transform 0.8s cubic-bezier(0.19, 1, 0.22, 1);
}

.book-content-fade-enter-from {
  opacity: 0;
  transform: scale(0.8) translateY(20px);
}

.book-content-fade-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

/* ===== 底部左侧 3D 返回首页组件 ===== */
.home-3d-wrapper {
  position: absolute;
  bottom: 50px;
  left: 80px;
  width: 80px;
  height: 80px;
  perspective: 800px;
  cursor: pointer;
  z-index: 20;
}

.home-3d-group {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transform: rotateX(-20deg) rotateY(30deg);
  transition: transform 0.6s cubic-bezier(0.23, 1, 0.32, 1);
}

.home-3d-wrapper:hover .home-3d-group {
  transform: rotateX(-10deg) rotateY(45deg) scale(1.1);
}

/* 整体小屋容器，用于居中 */
.cottage-group {
  position: absolute;
  left: 50%;
  bottom: 10px;
  transform: translateX(-50%);
  transform-style: preserve-3d;
}

/* 小屋基座 (40x40x36) */
.cottage-base {
  position: absolute;
  bottom: 0;
  left: -20px;
  width: 40px;
  height: 36px;
  transform-style: preserve-3d;
}

.wall {
  position: absolute;
  width: 40px;
  height: 36px;
  background: #f3e5ce;
  border: 1px solid #8b4513;
  box-sizing: border-box;
}

.wall.front  { transform: translateZ(20px); }
.wall.back   { transform: rotateY(180deg) translateZ(20px); }
.wall.right  { transform: rotateY(90deg) translateZ(20px); }
.wall.left   { transform: rotateY(-90deg) translateZ(20px); }
.wall.bottom { 
  height: 40px; 
  transform: rotateX(-90deg) translateZ(18px); 
  background: rgba(0,0,0,0.6); 
  border: none;
  box-shadow: 0 0 20px rgba(0,0,0,0.8);
}

/* 门 */
.wall.front::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 12px;
  width: 16px;
  height: 22px;
  background: #5d4037;
  border-radius: 2px 2px 0 0;
  box-shadow: inset 0 0 5px rgba(0,0,0,0.5);
}

/* 屋顶 */
.cottage-roof {
  position: absolute;
  bottom: 30px;
  left: -20px;
  width: 40px;
  height: 24px;
  transform-style: preserve-3d;
}

/* 屋顶斜面 */
.roof-panel {
  position: absolute;
  width: 46px; /* 稍微宽一点做屋檐 */
  height: 30px;
  background: #a52a2a;
  border: 1px solid #800000;
  top: 0;
  left: -3px;
  transform-origin: top center;
  background-image: repeating-linear-gradient(0deg, rgba(0,0,0,0.1) 0, rgba(0,0,0,0.1) 4px, transparent 4px, transparent 8px);
}

.roof-panel.front {
  transform: rotateX(45deg);
}

.roof-panel.back {
  transform: rotateX(-45deg);
}

/* 屋顶侧面三角形 (Gable) */
.roof-gable {
  position: absolute;
  top: 0;
  width: 0;
  height: 0;
  border-left: 20px solid transparent;
  border-right: 20px solid transparent;
  border-bottom: 20px solid #f3e5ce;
  transform-origin: top center;
}

.roof-gable.left {
  transform: translateX(-20px) rotateY(-90deg);
  border-bottom-color: #e6d2b5; /* 稍微暗一点区分侧面 */
}

.roof-gable.right {
  transform: translateX(20px) rotateY(90deg);
  border-bottom-color: #e6d2b5;
}

/* 烟囱 */
.chimney {
  position: absolute;
  bottom: 38px;
  right: -10px;
  width: 8px;
  height: 16px;
  background: #555;
  transform: translateZ(5px);
  transform-style: preserve-3d;
}

.chimney::before {
  content: '';
  position: absolute;
  top: -4px;
  left: -2px;
  width: 12px;
  height: 4px;
  background: #333;
}

/* 标签 - 调整位置避免重叠 */
.home-label-3d {
  position: absolute;
  bottom: -40px;
  left: 50%;
  transform: translateX(-50%) translateZ(30px);
  display: flex;
  flex-direction: column;
  align-items: center;
  /* opacity: 0.6; */
  /* transition: opacity 0.3s; */
  white-space: nowrap;
}

.home-3d-wrapper:hover .home-label-3d {
  opacity: 1;
}

.home-label-3d span {
  display: block;
  font-family: 'Noto Serif SC', serif;
  font-size: 13px;
  font-weight: 700;
  color: #f8f1e4;
  text-shadow: 0 2px 8px rgba(0,0,0,0.8);
}

.home-label-3d span.sub {
  font-family: 'Cinzel', serif;
  font-size: 9px;
  font-weight: 400;
  color: rgba(248, 241, 228, 0.7);
  letter-spacing: 2px;
}

@media (max-width: 768px) {
  .home-3d-wrapper {
    bottom: 30px;
    left: 20px;
    transform: scale(0.8);
  }
}

/* ===== 底部右侧 3D 设置组件 ===== */
.settings-3d-wrapper {
  position: absolute;
  bottom: 50px;
  right: 80px;
  width: 60px;
  height: 80px;
  perspective: 800px;
  cursor: pointer;
  z-index: 20;
}

.ink-stand-group {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transform: rotateX(-20deg) rotateY(-30deg);
  transition: transform 0.6s cubic-bezier(0.23, 1, 0.32, 1);
}

.settings-3d-wrapper:hover .ink-stand-group {
  transform: rotateX(-10deg) rotateY(-45deg) scale(1.1);
}

/* --- 3D 墨水瓶 --- */
.bottle-cube {
  position: absolute;
  bottom: 0;
  left: 10px;
  width: 40px;
  height: 45px;
  transform-style: preserve-3d;
  /* 整体向中心偏移以便旋转轴心正确 */
  transform-origin: center center;
}

.face {
  position: absolute;
  width: 40px;
  height: 45px;
  background: rgba(42, 32, 22, 0.85); /* 深褐色半透明玻璃 */
  border: 1px solid rgba(198, 166, 100, 0.4); /* 金边 */
  box-shadow: inset 0 0 15px rgba(0,0,0,0.9);
}

/* 立方体构建 (宽40, 高45, 深40) -> translateZ 应该是一半的深度即 20 */
.face.front  { transform: translateZ(20px); }
.face.back   { transform: rotateY(180deg) translateZ(20px); }
.face.right  { width: 40px; transform: rotateY(90deg) translateZ(20px); }
.face.left   { width: 40px; transform: rotateY(-90deg) translateZ(20px); }

.face.top    { 
  width: 40px; height: 40px; 
  transform: rotateX(90deg) translateZ(20px); 
  background: rgba(60, 50, 40, 0.95);
  border-color: rgba(198, 166, 100, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
}

.face.bottom { 
  width: 40px; height: 40px; 
  transform: rotateX(-90deg) translateZ(25px); /* 底部位置调整 */
  background: #000;
  box-shadow: 0 0 30px rgba(0,0,0,0.8); /* 瓶底投影 */
}

/* 瓶口 */
.bottle-neck {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #000;
  box-shadow: inset 0 2px 5px rgba(255,255,255,0.1);
  border: 2px solid rgba(198, 166, 100, 0.3);
}

/* 瓶内墨水效果 (简单的内部面) */
.ink-fill {
  position: absolute;
  width: 30px;
  height: 30px;
  background: #000;
  top: 15px; left: 5px;
  transform: translateZ(0);
  filter: blur(4px);
  opacity: 0.8;
}

/* --- 3D 羽毛笔 --- */
.quill-3d {
  position: absolute;
  bottom: 40px; /* 插在瓶底以上 */
  left: 18px;
  font-size: 56px;
  color: #e6d2b5;
  transform-origin: bottom center;
  /* 初始状态：斜插在瓶中 */
  transform: translateZ(0) rotateX(15deg) rotateY(15deg) rotateZ(-15deg);
  filter: drop-shadow(2px 4px 6px rgba(0,0,0,0.5));
  transition: all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  pointer-events: none; /* 让点击穿透到 wrapper */
}

.settings-3d-wrapper:hover .quill-3d {
  /* 悬停状态：拔出、摆正、发光 */
  transform: translateZ(0) translateY(-30px) rotateX(0) rotateY(0) rotateZ(0);
  color: #fff;
  text-shadow: 
    0 0 10px rgba(255, 215, 0, 0.6),
    0 0 20px rgba(255, 215, 0, 0.4);
  filter: drop-shadow(0 10px 15px rgba(0,0,0,0.3));
}

/* --- 标签文字 --- */
.setting-label-3d {
  position: absolute;
  bottom: -30px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  /* opacity: 0.5; */
  /* transition: opacity 0.3s; */
}

.settings-3d-wrapper:hover .setting-label-3d {
  opacity: 1;
}

.setting-label-3d span {
  display: block;
  font-family: 'Noto Serif SC', serif;
  font-size: 13px;
  font-weight: 700;
  color: #f8f1e4;
  text-shadow: 0 2px 8px rgba(0,0,0,0.8);
}

.setting-label-3d span.sub {
  font-family: 'Cinzel', serif;
  font-size: 9px;
  font-weight: 400;
  color: rgba(248, 241, 228, 0.7);
  letter-spacing: 2px;
}

/* 动画: fade-slide-up */
.fade-slide-up-enter-active,
.fade-slide-up-leave-active {
  transition: opacity 0.5s ease, transform 0.5s ease;
}

.fade-slide-up-enter-from,
.fade-slide-up-leave-to {
  opacity: 0;
  transform: translateY(20px);
}

/* 动画: fade-slide-down */
.fade-slide-down-enter-active,
.fade-slide-down-leave-active {
  transition: opacity 0.5s ease, transform 0.5s ease;
}

.fade-slide-down-enter-from,
.fade-slide-down-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

/* 动画: fade-slide-right */
.fade-slide-right-enter-active,
.fade-slide-right-leave-active {
  transition: opacity 0.5s ease, transform 0.5s ease;
}

.fade-slide-right-enter-from,
.fade-slide-right-leave-to {
  opacity: 0;
  transform: translateX(20px);
}

/* ===== 顶部左侧 3D 信纸提示词查看器 ===== */
.prompt-3d-wrapper {
  position: absolute;
  top: 50px;
  left: 80px;
  width: 100px;
  height: 90px;
  perspective: 800px;
  cursor: pointer;
  z-index: 20;
}

.mailbox-3d-group {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transform: rotateX(10deg) rotateY(25deg);
  transition: transform 0.6s cubic-bezier(0.23, 1, 0.32, 1);
}

.prompt-3d-wrapper:hover .mailbox-3d-group {
  transform: rotateX(5deg) rotateY(15deg) scale(1.05);
}

/* 3D 信箱结构 */
.mailbox-structure {
  position: absolute;
  top: 15px;
  left: 15px;
  width: 60px;
  height: 40px;
  transform-style: preserve-3d;
}

.mb-face {
  position: absolute;
  background: linear-gradient(135deg, #4a3b2a 0%, #2c2216 100%);
  border: 1px solid rgba(212, 168, 83, 0.3);
  box-shadow: inset 0 0 10px rgba(0,0,0,0.5);
}

/* 前后面板 */
.mb-front, .mb-back {
  width: 60px;
  height: 40px;
}

.mb-front {
  transform: translateZ(20px);
  background: linear-gradient(135deg, #5c4a35 0%, #3d2f20 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(212, 168, 83, 0.5);
}

.mb-back {
  transform: translateZ(-20px) rotateY(180deg);
}

/* 左右面板 */
.mb-right, .mb-left {
  width: 40px;
  height: 40px;
  left: 10px;
}

.mb-right {
  transform: rotateY(90deg) translateZ(30px);
}

.mb-left {
  transform: rotateY(-90deg) translateZ(30px);
}

/* 上下面板 */
.mb-top, .mb-bottom {
  width: 60px;
  height: 40px;
  top: 0;
}

.mb-top {
  transform: rotateX(90deg) translateZ(20px);
  background: linear-gradient(135deg, #6b563d 0%, #4a3b2a 100%);
  border-top: 1px solid rgba(212, 168, 83, 0.6);
}

.mb-bottom {
  transform: rotateX(-90deg) translateZ(20px);
  box-shadow: 0 10px 20px rgba(0,0,0,0.5);
}

/* 投信口 */
.mb-opening {
  width: 44px;
  height: 8px;
  background: #1a1510;
  border-radius: 4px;
  box-shadow: inset 0 2px 4px rgba(0,0,0,0.8);
  border-bottom: 1px solid rgba(255,255,255,0.1);
}

.mb-door-handle {
  margin-top: 8px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: radial-gradient(circle, #d4a853 0%, #8b6d35 100%);
  box-shadow: 0 2px 4px rgba(0,0,0,0.3);
}

/* 信箱旗帜 */
.mb-flag {
  position: absolute;
  right: -5px;
  top: 10px;
  width: 4px;
  height: 25px;
  transform-style: preserve-3d;
  transform: rotateZ(0deg);
  transform-origin: bottom center;
  transition: transform 0.4s ease;
}

.prompt-3d-wrapper:hover .mb-flag {
  transform: rotateZ(-45deg);
}

.flag-pole {
  width: 3px;
  height: 100%;
  background: #8b6d35;
  border-radius: 2px;
}

.flag-cloth {
  position: absolute;
  top: 0;
  left: 2px;
  width: 15px;
  height: 10px;
  background: #c0392b;
  border-radius: 0 2px 2px 0;
  box-shadow: 1px 1px 3px rgba(0,0,0,0.3);
}

/* 飘出的信件 */
.flying-letter-container {
  position: absolute;
  top: 15px;
  left: 15px;
  width: 60px;
  height: 40px;
  transform-style: preserve-3d;
  pointer-events: none;
}

.flying-paper {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 36px;
  height: 48px;
  background: linear-gradient(135deg, #fffbf0 0%, #f0e6d2 100%);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 2px;
  /* 初始状态：位于信箱口（中心），通过 clip-path 隐藏，模拟未打印状态 */
  transform: translate(-50%, -50%) translateZ(21px);
  transform-style: preserve-3d;
  opacity: 0;
  clip-path: inset(50% 0 50% 0);
  box-shadow: 0 2px 5px rgba(0,0,0,0.1);
  display: flex;
  align-items: center;
  justify-content: center;
}

.prompt-3d-wrapper:hover .flying-paper {
  opacity: 1;
  animation: printAndFloat 1.5s cubic-bezier(0.25, 0.1, 0.25, 1) forwards;
}

@keyframes printAndFloat {
  0% {
    opacity: 1;
    clip-path: inset(50% 0 50% 0);
    transform: translate(-50%, -50%) translateZ(21px);
  }
  40% {
    /* 打印阶段：纸张完全吐出，稍微向前移动 */
    clip-path: inset(0 0 0 0);
    transform: translate(-50%, -50%) translateZ(35px) rotateX(-10deg);
  }
  100% {
    /* 飘浮阶段：向右上方飘走，带有自然的旋转 */
    clip-path: inset(0 0 0 0);
    transform: translate(-20%, -120%) translateZ(60px) rotateY(-15deg) rotateZ(10deg);
  }
}

.paper-content {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.paper-line {
  height: 2px;
  background: rgba(139, 115, 85, 0.2);
  border-radius: 1px;
}

.l1 { width: 80%; }
.l2 { width: 100%; }
.l3 { width: 60%; }

.paper-seal {
  position: absolute;
  bottom: 6px;
  right: 6px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: rgba(212, 168, 83, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
}

.paper-seal i {
  font-size: 8px;
  color: #8b6d35;
  transform: rotate(-15deg);
}

/* 魔法粒子 */
.magic-particles {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.particle {
  position: absolute;
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: #d4a853;
  opacity: 0;
  box-shadow: 0 0 4px #d4a853;
}

.prompt-3d-wrapper:hover .particle.p1 {
  animation: particleFloat 1s ease-out infinite;
  left: 20%;
  top: 20%;
}

.prompt-3d-wrapper:hover .particle.p2 {
  animation: particleFloat 1.2s ease-out infinite 0.2s;
  left: 80%;
  top: 30%;
}

.prompt-3d-wrapper:hover .particle.p3 {
  animation: particleFloat 0.8s ease-out infinite 0.4s;
  left: 50%;
  top: 10%;
}

@keyframes particleFloat {
  0% {
    transform: translate(0, 0) scale(0);
    opacity: 0;
  }
  50% {
    opacity: 1;
  }
  100% {
    transform: translate(10px, -20px) scale(0);
    opacity: 0;
  }
}

.prompt-label-3d {
  position: absolute;
  bottom: -8px;
  left: 50%;
  transform: translateX(-50%);
  text-align: center;
  white-space: nowrap;
}

.prompt-label-3d span {
  display: block;
  font-family: 'Noto Serif SC', serif;
  font-size: 13px;
  font-weight: 700;
  color: #f8f1e4;
  text-shadow: 0 2px 8px rgba(0,0,0,0.8);
}

.prompt-label-3d .sub {
  font-family: 'Cinzel', serif;
  font-size: 9px;
  font-weight: 400;
  color: rgba(248, 241, 228, 0.7);
  letter-spacing: 2px;
}

/* 羽毛笔提醒 */
.notification-quill {
  position: absolute;
  top: -25px;
  right: -25px;
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 28px;
  filter: drop-shadow(0 0 10px rgba(255, 215, 0, 0.6));
  z-index: 50;
  animation: float-quill 3s ease-in-out infinite;
  pointer-events: none;
}

@keyframes float-quill {
  0%, 100% { transform: translateY(0) rotate(25deg); }
  50% { transform: translateY(-15px) rotate(20deg); }
}

/* 渐变弹跳动画 */
.fade-bounce-enter-active,
.fade-bounce-leave-active {
  transition: all 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}

.fade-bounce-enter-from,
.fade-bounce-leave-to {
  opacity: 0;
  transform: scale(0) translateY(20px) rotate(0deg);
}

.prompt-indicator {
  position: absolute;
  top: 8px;
  right: 8px;
}

.pulse-dot {
  width: 10px;
  height: 10px;
  background: #22c55e;
  border-radius: 50%;
  animation: pulse 1.5s ease-in-out infinite;
  box-shadow: 0 0 10px rgba(34, 197, 94, 0.6);
}

@keyframes pulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.3); opacity: 0.7; }
}

/* ===== 提示词查看弹窗 ===== */
.prompt-viewer-screen {
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-glow: rgba(212, 168, 83, 0.4);
  --bg-dark: #0f0f1a;
  --text-primary: #ffffff;
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-dim: rgba(255, 255, 255, 0.4);
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);
  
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

.bg-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 15, 26, 0.85);
  backdrop-filter: blur(5px);
}

.prompt-main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 800px;
  height: 85vh;
  height: 85dvh;
  display: flex;
  flex-direction: column;
  padding: 20px;
}

/* 标题区域 */
.header-section {
  text-align: center;
  margin-bottom: 20px;
  flex-shrink: 0;
}

.header-icon {
  width: 40px;
  height: 40px;
  margin: 0 auto 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 50%;
  box-shadow: 0 0 10px var(--gold-glow);
}

.page-title {
  font-size: 24px;
  color: var(--text-primary);
  margin: 0 0 4px;
  letter-spacing: 2px;
}

.page-subtitle {
  font-size: 10px;
  color: var(--text-dim);
  letter-spacing: 3px;
  margin-bottom: 8px;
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

.deco-line:last-child { background: linear-gradient(90deg, var(--gold-primary), transparent); }

.deco-diamond {
  width: 6px;
  height: 6px;
  background: var(--gold-primary);
  transform: rotate(45deg);
  box-shadow: 0 0 8px var(--gold-glow);
}

/* 卡片容器 */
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
.frame-corner::before, .frame-corner::after { content: ''; position: absolute; background: var(--gold-primary); }
.corner-tl { top: 0; left: 0; }
.corner-tl::before { width: 10px; height: 1px; top: 0; left: 0; }
.corner-tl::after { width: 1px; height: 10px; top: 0; left: 0; }
.corner-tr { top: 0; right: 0; }
.corner-tr::before { width: 10px; height: 1px; top: 0; right: 0; }
.corner-tr::after { width: 1px; height: 10px; top: 0; right: 0; }
.corner-bl { bottom: 0; left: 0; }
.corner-bl::before { width: 10px; height: 1px; bottom: 0; left: 0; }
.corner-bl::after { width: 1px; height: 10px; bottom: 0; left: 0; }
.corner-br { bottom: 0; right: 0; }
.corner-br::before { width: 10px; height: 1px; bottom: 0; right: 0; }
.corner-br::after { width: 1px; height: 10px; bottom: 0; right: 0; }

.panel-content {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: rgba(0, 0, 0, 0.2);
  padding: 20px;
}

.prompt-container {
  flex: 1;
  overflow-y: auto;
  padding-right: 5px;
}

/* 提示词条目 */
.prompt-entry {
  background: rgba(212, 168, 83, 0.05);
  border: 1px solid rgba(212, 168, 83, 0.1);
  border-radius: 8px;
  overflow: hidden;
  transition: all 0.3s ease;
}

.prompt-entry.expanded {
  background: rgba(212, 168, 83, 0.08);
  border-color: rgba(212, 168, 83, 0.2);
}

.entry-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  cursor: pointer;
  transition: background 0.2s;
}

.entry-header:hover {
  background: rgba(255, 255, 255, 0.05);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: nowrap;
}

.status-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
}

.status-indicator.active {
  background: rgba(74, 222, 128, 0.2);
  box-shadow: 0 0 8px rgba(74, 222, 128, 0.4);
}

.status-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #9ca3af;
}

.status-indicator.active .status-dot {
  background: #4ade80;
}

.entry-title {
  font-size: 14px;
  color: var(--text-primary);
  font-weight: 500;
  margin-right: 10px;
}

.mode-switch-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  color: var(--text-secondary);
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
}

.mode-switch-btn:hover {
  background: rgba(212, 168, 83, 0.2);
  border-color: var(--gold-primary);
  color: var(--text-primary);
}

/* 统计按钮样式 */
.stats-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  background: rgba(74, 158, 255, 0.15);
  border: 1px solid rgba(74, 158, 255, 0.3);
  border-radius: 8px;
  color: #4a9eff;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  margin-left: 0;
  flex-shrink: 0;
}

.stats-btn:hover:not(:disabled) {
  background: rgba(74, 158, 255, 0.2);
  border-color: rgba(74, 158, 255, 0.5);
  color: #4a9eff;
}

.stats-btn:disabled {
  opacity: 0.5;
  background: rgba(255, 255, 255, 0.05);
  border-color: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.3);
  cursor: not-allowed;
}

/* 重新发送按钮样式 */
.resend-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  background: rgba(80, 200, 120, 0.15);
  border: 1px solid rgba(80, 200, 120, 0.3);
  border-radius: 8px;
  color: #50c878;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
}

.resend-btn:hover {
  background: rgba(80, 200, 120, 0.25);
  border-color: rgba(80, 200, 120, 0.5);
  color: #6edd96;
}

/* 重新发送对话框样式 */
.resend-dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  backdrop-filter: blur(8px);
}

.resend-dialog-container {
  position: relative;
  width: 500px;
  background: linear-gradient(180deg, rgba(20, 20, 20, 0.95) 0%, rgba(10, 10, 10, 0.98) 100%);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 2px;
  padding: 30px;
  box-shadow: 
    0 20px 50px rgba(0, 0, 0, 0.8), 
    0 0 0 1px rgba(0, 0, 0, 0.5),
    inset 0 0 20px rgba(0, 0, 0, 0.5);
  overflow: hidden;
}

/* 背景光效 */
.dialog-glow {
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle at 50% 50%, rgba(212, 175, 55, 0.05) 0%, transparent 50%);
  pointer-events: none;
  z-index: 0;
}

/* 四角装饰 */
.dialog-corner {
  position: absolute;
  width: 10px;
  height: 10px;
  border: 1px solid rgba(212, 175, 55, 0.8);
  transition: all 0.3s ease;
  z-index: 2;
}

.corner-tl {
  top: 0;
  left: 0;
  border-right: none;
  border-bottom: none;
  border-top-left-radius: 4px;
}

.corner-tr {
  top: 0;
  right: 0;
  border-left: none;
  border-bottom: none;
  border-top-right-radius: 4px;
}

.corner-bl {
  bottom: 0;
  left: 0;
  border-right: none;
  border-top: none;
  border-bottom-left-radius: 4px;
}

.corner-br {
  bottom: 0;
  right: 0;
  border-left: none;
  border-top: none;
  border-bottom-right-radius: 4px;
}

/* 内容布局 */
.dialog-content-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  position: relative;
  z-index: 1;
}

.dialog-title {
  font-family: 'Cinzel', serif;
  font-size: 24px;
  color: #d4af37;
  margin: 0 0 10px 0;
  text-shadow: 0 0 10px rgba(212, 175, 55, 0.3);
  letter-spacing: 4px;
  font-weight: 700;
}

.dialog-subtitle {
  font-family: 'Cinzel', serif;
  font-size: 12px;
  color: rgba(212, 175, 55, 0.6);
  text-transform: uppercase;
  margin-bottom: 20px;
  letter-spacing: 1px;
  position: relative;
  display: flex;
  align-items: center;
  gap: 15px;
}

.dialog-subtitle::before, .dialog-subtitle::after {
  content: '';
  width: 40px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(212, 175, 55, 0.3), transparent);
}

.input-area {
  width: 100%;
  margin-bottom: 10px;
}

.input-area textarea {
  width: 100%;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  padding: 12px;
  color: #d4af37;
  font-size: 14px;
  resize: vertical;
  min-height: 80px;
  font-family: 'Noto Serif SC', serif;
  transition: all 0.3s ease;
  box-shadow: inset 0 2px 10px rgba(0, 0, 0, 0.5);
}

.input-area textarea:focus {
  outline: none;
  border-color: rgba(212, 175, 55, 0.5);
  background: rgba(0, 0, 0, 0.8);
  box-shadow: 0 0 20px rgba(212, 175, 55, 0.1), inset 0 2px 5px rgba(0, 0, 0, 0.8);
}

.dialog-hint {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.3);
  margin-bottom: 20px;
  text-align: center;
}

/* 按钮组 */
.dialog-buttons {
  display: flex;
  justify-content: center;
  gap: 20px;
  width: 100%;
}

.game-btn {
  min-width: 100px;
  padding: 10px 24px;
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 0;
  color: rgba(255, 255, 255, 0.5);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-family: 'Cinzel', serif;
  font-weight: 700;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.game-btn:hover {
  border-color: rgba(255, 255, 255, 0.3);
  background: rgba(255, 255, 255, 0.05);
  color: #fff;
}

.game-btn.confirm {
  background: linear-gradient(45deg, #967d28, #d4af37);
  border: none;
  color: #000;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
}

.game-btn.confirm:hover {
  background: linear-gradient(45deg, #d4af37, #f4d03f);
  box-shadow: 0 0 20px rgba(212, 175, 55, 0.4);
  transform: translateY(-1px);
}

.raw-response {
  color: #a8a29e;
  font-family: 'Consolas', monospace;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.icon-btn {
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-btn:hover {
  color: #f87171;
  background: rgba(248, 113, 113, 0.1);
}

.expand-icon {
  color: var(--gold-primary);
  font-size: 12px;
  transition: transform 0.3s ease;
}

.prompt-entry.expanded .expand-icon {
  transform: rotate(180deg);
}

.entry-body {
  border-top: 1px solid rgba(255, 255, 255, 0.05);
  background: rgba(0, 0, 0, 0.2);
}

.prompt-scroll-area {
  max-height: 400px;
  overflow-y: auto;
  padding: 16px;
}

/* 展开动画 */
.expand-enter-active,
.expand-leave-active {
  transition: all 0.3s ease;
  max-height: 500px;
  opacity: 1;
}

.expand-enter-from,
.expand-leave-to {
  max-height: 0;
  opacity: 0;
}

.prompt-scroll-area::-webkit-scrollbar {
  width: 6px;
}

.prompt-scroll-area::-webkit-scrollbar-track {
  background: rgba(0,0,0,0.1);
}

.prompt-scroll-area::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.2);
  border-radius: 3px;
}

.prompt-scroll-area::-webkit-scrollbar-thumb:hover {
  background: rgba(212, 168, 83, 0.4);
}

.prompt-text {
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 14px;
  line-height: 1.8;
  color: var(--text-secondary);
  white-space: pre-wrap;
  word-break: break-word;
}

.panel-content-usage {
  padding: 18px;
  overflow-y: auto;
}

.no-prompt {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  color: var(--text-dim);
}

.no-prompt-icon {
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 50%;
  margin-bottom: 20px;
  font-size: 24px;
  color: var(--gold-primary);
  opacity: 0.5;
}

.no-prompt-title {
  font-size: 16px;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.no-prompt-desc {
  font-size: 12px;
  color: var(--text-dim);
}

.panel-footer {
  padding: 14px 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
  background: rgba(212, 168, 83, 0.02);
}

.panel-footer-nav {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
}

.footer-center {
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  text-align: center;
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

.footer-page-indicator {
  font-size: 11px;
  letter-spacing: 1px;
  color: rgba(255, 255, 255, 0.42);
}

.page-nav-btn {
  width: 38px;
  height: 38px;
  border: 1px solid rgba(212, 168, 83, 0.18);
  border-radius: 50%;
  background: rgba(255, 244, 214, 0.03);
  color: var(--gold-primary);
  cursor: pointer;
  transition: all 0.25s ease;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.04);
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.page-nav-btn:hover:not(:disabled) {
  color: var(--gold-light);
  border-color: rgba(212, 168, 83, 0.34);
  box-shadow: 0 0 16px rgba(212, 168, 83, 0.14);
  transform: translateY(-1px);
}

.page-nav-btn:disabled {
  cursor: not-allowed;
  opacity: 0.28;
  transform: none;
  box-shadow: none;
}

/* 底部操作栏 */
.action-bar {
  margin-top: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  padding: 0 10px;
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
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.action-btn:hover {
  opacity: 1;
  color: var(--text-primary);
  text-shadow: 0 0 10px rgba(255,255,255,0.3);
}

.back-btn:hover {
  transform: translateX(-5px);
}

.next-btn {
  color: var(--gold-primary);
  font-weight: 500;
}

.next-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
  transform: none;
  text-shadow: none;
  color: var(--text-dim);
}

.next-btn:hover:not(:disabled) {
  color: var(--gold-light);
  text-shadow: 0 0 10px var(--gold-glow);
  transform: translateX(5px);
}

/* 弹窗动画 */
.prompt-modal-enter-active,
.prompt-modal-leave-active {
  transition: all 0.3s ease;
}

.prompt-modal-enter-from,
.prompt-modal-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

/* ===== 中部右侧 3D 变量系统组件 (重构版) ===== */
.variables-3d-wrapper {
  position: absolute;
  top: 50%;
  right: 80px;
  width: 80px;
  height: 100px;
  transform: translateY(-50%);
  perspective: 800px;
  cursor: pointer;
  z-index: 50;
}

/* 积木簇容器 */
.cube-cluster {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transform: rotateX(-20deg) rotateY(-30deg);
  transition: transform 0.6s cubic-bezier(0.23, 1, 0.32, 1);
}

.variables-3d-wrapper:hover .cube-cluster {
  transform: rotateX(-10deg) rotateY(-15deg) scale(1.1);
}

/* 核心光效 */
.cluster-core {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 20px;
  height: 20px;
  transform: translate(-50%, -50%) translateZ(0);
  background: radial-gradient(circle, #ffd700 0%, transparent 70%);
  opacity: 0;
  transition: opacity 0.5s;
  filter: blur(5px);
}

.variables-3d-wrapper:hover .cluster-core {
  opacity: 0.8;
  animation: pulse-core 2s infinite;
}

@keyframes pulse-core {
  0%, 100% { opacity: 0.5; transform: translate(-50%, -50%) scale(1); }
  50% { opacity: 1; transform: translate(-50%, -50%) scale(1.5); }
}

/* 通用积木样式 */
.v-block {
  position: absolute;
  width: 24px;
  height: 24px;
  transform-style: preserve-3d;
  transition: all 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275); /* 弹性过渡 */
}

.vb-face {
  position: absolute;
  width: 24px;
  height: 24px;
  background: rgba(30, 25, 20, 0.9); /* 深色木质/石质 */
  border: 1px solid rgba(198, 166, 100, 0.5); /* 金边 */
  box-shadow: inset 0 0 10px rgba(0,0,0,0.8);
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 符文装饰 */
.rune {
  width: 12px;
  height: 12px;
  border: 1px solid rgba(212, 168, 83, 0.6);
  box-shadow: 0 0 4px rgba(212, 168, 83, 0.4), inset 0 0 4px rgba(212, 168, 83, 0.2);
  transform: rotate(45deg);
  position: relative;
}
.rune::after {
  content: '';
  position: absolute;
  inset: 2px;
  border: 1px solid rgba(212, 168, 83, 0.3);
}

.variables-3d-wrapper:hover .rune {
  border-color: rgba(212, 168, 83, 1.0);
  box-shadow: 0 0 8px rgba(212, 168, 83, 0.6), inset 0 0 6px rgba(212, 168, 83, 0.3);
}

/* 立方体面定位 */
.vb-face.front  { transform: translateZ(12px); }
.vb-face.back   { transform: rotateY(180deg) translateZ(12px); }
.vb-face.right  { transform: rotateY(90deg) translateZ(12px); }
.vb-face.left   { transform: rotateY(-90deg) translateZ(12px); }
.vb-face.top    { transform: rotateX(90deg) translateZ(12px); background: rgba(50, 40, 30, 0.95); transform-style: preserve-3d; }
.vb-face.bottom { transform: rotateX(-90deg) translateZ(12px); }

@keyframes glow-pulse {
  0%, 100% { opacity: 0.5; transform: translate(-50%, -50%) rotateX(90deg) scale(1); }
  50% { opacity: 1; transform: translate(-50%, -50%) rotateX(90deg) scale(1.5); }
}

/* --- 积木布局与动画 --- */

/* 顶部积木 (Block Top) */
.block-top {
  top: 50%; left: 50%;
  transform: translate(-50%, -100%) translateZ(12px); /* 位于中心上方 */
  z-index: 2;
}

/* 左下积木 (Block Left) */
.block-left {
  top: 50%; left: 50%;
  transform: translate(-100%, 0) translateZ(-12px); /* 位于左下方 */
  z-index: 1;
}

/* 右下积木 (Block Right) */
.block-right {
  top: 50%; left: 50%;
  transform: translate(0, 0) translateZ(12px); /* 位于右下方 */
  z-index: 3;
}

/* --- 悬停时的散开动画 (Disassemble) --- */
.variables-3d-wrapper:hover .block-top {
  transform: translate(-50%, -180%) translateZ(20px) rotateY(45deg) rotateX(10deg);
}

.variables-3d-wrapper:hover .block-left {
  transform: translate(-140%, 40%) translateZ(-20px) rotateY(-45deg) rotateZ(-10deg);
}

.variables-3d-wrapper:hover .block-right {
  transform: translate(40%, 40%) translateZ(20px) rotateY(45deg) rotateZ(10deg);
}

/* 标签 */
.variable-label-3d {
  position: absolute;
  bottom: -20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  white-space: nowrap;
}

.variable-label-3d span {
  font-family: 'Noto Serif SC', serif;
  color: #FFFFFF;
  font-size: 10px;
  letter-spacing: 2px;
  text-shadow: 0 2px 4px rgba(0,0,0,0.8);
}

.variable-label-3d span.sub {
  font-size: 8px;
  color: rgba(255, 255, 255, 0.8);
  margin-top: 2px;
}

@media (max-width: 768px) {
  .variables-3d-wrapper {
    right: 20px;
    transform: translateY(-50%) scale(0.8);
  }
}

/* ===== 顶部右侧 3D 地图组件 ===== */
.map-3d-wrapper {
  position: absolute;
  top: 50px;
  right: 80px;
  width: 100px;
  height: 80px;
  perspective: 800px;
  cursor: pointer;
  z-index: 20;
}

.map-3d-group {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transform: rotateX(20deg) rotateY(-20deg);
  transition: transform 0.6s cubic-bezier(0.23, 1, 0.32, 1);
}

.map-3d-wrapper:hover .map-3d-group {
  transform: rotateX(10deg) rotateY(-10deg) scale(1.1) translateZ(20px);
}

/* 3D 折叠地图 */
.folded-map {
  position: absolute;
  top: 10px;
  left: 10px;
  width: 80px;
  height: 60px;
  transform-style: preserve-3d;
}

.map-segment {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 32px;
  background: #f3e5ce;
  border-top: 1px solid #c6a664;
  border-bottom: 1px solid #c6a664;
  background-image: url('https://www.transparenttextures.com/patterns/aged-paper.png');
  box-shadow: inset 0 0 10px rgba(139, 69, 19, 0.2);
  transform-style: preserve-3d;
  transition: transform 0.6s ease;
}

/* 绘制地图纹理细节 */
.map-segment::after {
  content: '';
  position: absolute;
  inset: 4px;
  border: 1px dashed rgba(139, 69, 19, 0.3);
  background-image: repeating-linear-gradient(45deg, rgba(139, 69, 19, 0.1) 0, rgba(139, 69, 19, 0.1) 1px, transparent 1px, transparent 10px);
}

.seg-1 {
  left: 0;
  transform-origin: right center;
  transform: rotateY(5deg);
  z-index: 3;
  border-left: 1px solid #c6a664;
}

.seg-2 {
  left: 24px; /* 重叠以消除缝隙 */
  transform-origin: center center;
  transform: rotateY(0deg);
  z-index: 2;
  background: #ede0cc;
}

.seg-3 {
  left: 48px; /* 重叠以消除缝隙 */
  transform-origin: left center;
  transform: rotateY(-5deg);
  z-index: 1;
  border-right: 1px solid #c6a664;
}

.map-3d-wrapper:hover .seg-1 {
  transform: rotateY(20deg);
}
.map-3d-wrapper:hover .seg-2 {
  transform: rotateY(0deg) translateZ(5px);
}
.map-3d-wrapper:hover .seg-3 {
  transform: rotateY(-20deg);
}

/* 悬浮指南针金币 */
.compass-coin {
  position: absolute;
  bottom: -5px;
  right: -5px;
  width: 40px;
  height: 40px;
  transform-style: preserve-3d;
  transform: translateZ(30px);
}

.compass-face {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, #ffd700, #b8860b);
  border: 2px solid #8b4513;
  box-shadow: 0 4px 8px rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: #3e2723;
  transition: transform 0.6s ease;
}

.map-3d-wrapper:hover .compass-face {
  transform: rotate(360deg) scale(1.1);
  box-shadow: 0 8px 16px rgba(0,0,0,0.6);
}

/* 地图标签 */
.map-label-3d {
  position: absolute;
  bottom: -20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  /* opacity: 0.5; */
  /* transition: opacity 0.3s; */
  white-space: nowrap;
}

.map-3d-wrapper:hover .map-label-3d {
  opacity: 1;
}

.map-label-3d span {
  display: block;
  font-family: 'Noto Serif SC', serif;
  font-size: 13px;
  font-weight: 700;
  color: #f8f1e4;
  text-shadow: 0 2px 8px rgba(0,0,0,0.8);
}

.map-label-3d span.sub {
  font-family: 'Cinzel', serif;
  font-size: 9px;
  font-weight: 400;
  color: rgba(248, 241, 228, 0.7);
  letter-spacing: 2px;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .book-wrapper {
    width: 180px;
    height: 255px;
  }

  .book-3d {
    transform: rotateY(-12deg) rotateX(16deg) scale(0.92);
  }

  .interaction-hint {
    display: none;
  }
  
  .prompt-3d-wrapper {
    top: 30px;
    left: 20px;
    transform: scale(0.8);
  }
  
  .prompt-main-content {
    padding: 16px;
    height: 90vh;
    height: 90dvh;
  }
  
  .header-section {
    margin-bottom: 15px;
  }
  
  .header-icon {
    width: 32px;
    height: 32px;
    font-size: 16px;
  }
  
  .page-title {
    font-size: 20px;
  }

  .panel-content-usage {
    padding: 14px;
  }

  .panel-footer {
    padding: 12px 14px;
  }

  .panel-footer-nav {
    gap: 10px;
    grid-template-columns: 40px minmax(0, 1fr) 40px;
  }

  .footer-center {
    gap: 3px;
  }

  .page-nav-btn {
    width: 40px;
    height: 40px;
  }

  .action-bar {
    margin-top: 16px;
    padding: 0;
    flex-wrap: wrap;
  }

  .action-btn {
    min-height: 44px;
    flex: 1 1 180px;
    justify-content: center;
  }
  
  .map-3d-wrapper {
    top: 30px;
    right: 20px;
    transform: scale(0.8);
  }
  
  .settings-3d-wrapper {
    bottom: 30px;
    right: 20px;
    transform: scale(0.8);
  }
}

@media (max-width: 480px) {
  .book-wrapper {
    width: 156px;
    height: 220px;
  }

  .book-3d {
    transform: rotateY(-10deg) rotateX(14deg) scale(0.9);
  }

  .prompt-3d-wrapper {
    top: 20px;
    left: 15px;
    transform: scale(0.7);
  }
  
  .prompt-main-content {
    padding: 10px;
  }

  .panel-content-usage {
    padding: 10px;
  }

  .panel-footer {
    padding: 10px 12px;
  }

  .panel-footer-nav {
    gap: 8px;
    grid-template-columns: 36px minmax(0, 1fr) 36px;
  }

  .footer-hint {
    font-size: 11px;
    line-height: 1.5;
  }

  .footer-page-indicator {
    font-size: 10px;
    letter-spacing: 0.5px;
  }

  .page-nav-btn {
    width: 36px;
    height: 36px;
  }

  .action-bar {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }

  .action-btn {
    width: 100%;
    min-height: 42px;
    padding: 12px 14px;
    justify-content: center;
    font-size: 15px;
    flex: 0 0 auto;
  }
  
  .prompt-scroll-area {
    padding: 16px;
  }
  
  .prompt-text {
    font-size: 12px;
  }
}
</style>

<style scoped>
/* ===== 左侧下方 记忆系统 3D 组件 ===== */
.memory-3d-wrapper {
  position: absolute;
  top: 50%;
  left: 80px;
  width: 80px;
  height: 100px;
  transform: translateY(-50%);
  perspective: 800px;
  cursor: pointer;
  z-index: 20;
}

.memory-pile-group {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transform: rotateX(-20deg) rotateY(30deg);
  transition: transform 0.6s cubic-bezier(0.23, 1, 0.32, 1);
}

.memory-3d-wrapper:hover .memory-pile-group {
  transform: rotateX(-10deg) rotateY(15deg) scale(1.1);
}

.leaf-pile {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
}

.leaf {
  position: absolute;
  width: 28px;
  height: 18px;
  background: linear-gradient(135deg, #2a2a2a 0%, #050505 100%);
  border-radius: 2px 20px 2px 20px;
  border: 1px solid rgba(212, 168, 83, 0.5);
  box-shadow: 2px 3px 6px rgba(0, 0, 0, 0.5);
  transform-style: preserve-3d;
  transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

/* 各个叶子的位置和形态 */
/* 底部圆环 (Base Layer) - 宽范围 */
.leaf.l1 {
  top: 60%; left: 30%;
  transform: translateZ(0px) rotate(45deg);
  background: linear-gradient(135deg, #1a1a1a 0%, #050505 100%);
  z-index: 1;
}

.leaf.l2 {
  top: 60%; left: 70%;
  transform: translateZ(2px) rotate(-15deg);
  background: linear-gradient(135deg, #222222 0%, #080808 100%);
  z-index: 1;
}

.leaf.l3 {
  top: 30%; left: 60%;
  transform: translateZ(1px) rotate(80deg);
  background: linear-gradient(135deg, #1a1a1a 0%, #000000 100%);
  z-index: 1;
}

.leaf.l4 {
  top: 35%; left: 35%;
  transform: translateZ(0px) rotate(-45deg);
  background: linear-gradient(135deg, #252525 0%, #0a0a0a 100%);
  z-index: 1;
}

.leaf.l5 {
  top: 70%; left: 50%;
  transform: translateZ(3px) rotate(120deg);
  background: linear-gradient(135deg, #1f1f1f 0%, #050505 100%);
  z-index: 1;
}

.leaf.l6 {
  top: 25%; left: 50%;
  transform: translateZ(2px) rotate(-70deg);
  background: linear-gradient(135deg, #202020 0%, #000000 100%);
  z-index: 1;
}

/* 中间层 (Middle Layer) - 收缩范围，提高高度 */
.leaf.l7 {
  top: 45%; left: 40%;
  transform: translateZ(10px) rotate(160deg);
  background: linear-gradient(135deg, #2a2a2a 0%, #0a0a0a 100%);
  z-index: 2;
}

.leaf.l8 {
  top: 45%; left: 60%;
  transform: translateZ(12px) rotate(15deg);
  background: linear-gradient(135deg, #1f1f1f 0%, #050505 100%);
  z-index: 2;
}

.leaf.l9 {
  top: 55%; left: 50%;
  transform: translateZ(15px) rotate(-30deg);
  background: linear-gradient(135deg, #252525 0%, #080808 100%);
  z-index: 2;
}

.leaf.l10 {
  top: 35%; left: 50%;
  transform: translateZ(14px) rotate(90deg);
  background: linear-gradient(135deg, #202020 0%, #050505 100%);
  z-index: 2;
}

/* 顶部层 (Top Layer) - 形成尖顶 */
.leaf.l11 {
  top: 48%; left: 48%;
  transform: translateZ(20px) rotate(45deg);
  background: linear-gradient(135deg, #2a2a2a 0%, #0a0a0a 100%);
  z-index: 3;
}

.leaf.l12 {
  top: 50%; left: 52%;
  transform: translateZ(22px) rotate(-60deg);
  background: linear-gradient(135deg, #252525 0%, #050505 100%);
  z-index: 3;
}

.leaf.l13 {
  top: 46%; left: 50%;
  transform: translateZ(25px) rotate(135deg);
  background: linear-gradient(135deg, #2d2d2d 0%, #0d0d0d 100%);
  z-index: 3;
}

.leaf.l14 {
  top: 52%; left: 48%;
  transform: translateZ(28px) rotate(-10deg);
  background: linear-gradient(135deg, #222222 0%, #050505 100%);
  z-index: 4;
}

.leaf.l15 {
  top: 50%; left: 50%;
  transform: translateZ(35px) rotate(75deg) rotateX(20deg);
  background: linear-gradient(135deg, #333333 0%, #111111 100%);
  z-index: 5;
  box-shadow: 2px 5px 10px rgba(0,0,0,0.7);
}

/* 点击散开动画 */
.memory-3d-wrapper:hover .leaf:nth-child(3n+1) { animation: leaf-sway-1 2s ease-in-out infinite alternate; }
.memory-3d-wrapper:hover .leaf:nth-child(3n+2) { animation: leaf-sway-2 2.5s ease-in-out infinite alternate; }
.memory-3d-wrapper:hover .leaf:nth-child(3n+3) { animation: leaf-sway-3 2.2s ease-in-out infinite alternate; }

/* 向量任务处理中动画 */
.memory-3d-wrapper.has-vector-tasks .leaf {
  box-shadow: 0 0 10px rgba(100, 200, 255, 0.8), inset 0 0 5px rgba(100, 200, 255, 0.5);
  border-color: rgba(100, 200, 255, 0.6);
}
.memory-3d-wrapper.has-vector-tasks .leaf:nth-child(odd) { animation: leaf-pulse-blue 1.5s ease-in-out infinite alternate; }
.memory-3d-wrapper.has-vector-tasks .leaf:nth-child(even) { animation: leaf-pulse-blue 1.5s ease-in-out infinite alternate 0.75s; }

@keyframes leaf-pulse-blue {
  from { filter: brightness(1) drop-shadow(0 0 2px rgba(100,200,255,0.4)); }
  to { filter: brightness(1.5) drop-shadow(0 0 8px rgba(100,200,255,0.9)); }
}

@keyframes leaf-sway-1 {
  from { transform: translateZ(0) rotate(0deg); }
  to { transform: translateZ(5px) rotate(5deg) translateY(-2px); }
}

@keyframes leaf-sway-2 {
  from { transform: translateZ(0) rotate(0deg); }
  to { transform: translateZ(3px) rotate(-5deg) translateY(-3px); }
}

@keyframes leaf-sway-3 {
  from { transform: translateZ(0) rotate(0deg); }
  to { transform: translateZ(4px) rotate(3deg) translateY(-1px); }
}


.memory-label-3d {
  position: absolute;
  bottom: -20px;
  left: 50%;
  transform: translateX(-50%);
  text-align: center;
  white-space: nowrap;
}

.memory-label-3d span {
  display: block;
  font-family: 'Noto Serif SC', serif;
  color: #FFFFFF;
  font-size: 10px;
  letter-spacing: 2px;
  text-shadow: 0 2px 4px rgba(0,0,0,0.8);
}

.memory-label-3d .sub {
  font-size: 8px;
  color: rgba(255, 255, 255, 0.8);
  margin-top: 2px;
}

@media (max-width: 768px) {
  .memory-3d-wrapper {
    left: 20px;
    transform: translateY(-50%) scale(0.8);
  }
}

@media (max-width: 768px) {
  .scene-container {
    transition-duration: 0.65s;
  }

  .scene-container.book-opened {
    transform: scale(1.6);
  }

  .book-content-fade-enter-active,
  .book-content-fade-leave-active {
    transition: opacity 0.45s ease, transform 0.45s ease;
  }

  .book-content-fade-enter-from {
    transform: translateY(12px) scale(0.985);
  }

  .book-content-fade-leave-to {
    transform: translateY(6px) scale(0.99);
  }

  .bg-overlay {
    backdrop-filter: blur(2px);
    -webkit-backdrop-filter: blur(2px);
  }
}

@media (max-width: 480px) {
  .scene-container.book-opened {
    transform: scale(1.35);
  }

  .book-content-fade-enter-from {
    transform: translateY(10px) scale(0.99);
  }

  .book-content-fade-leave-to {
    transform: translateY(4px) scale(1);
  }
}
</style>

<style scoped>
.api-loading-container {
  position: fixed;
  top: 40px;
  right: clamp(260px, 22vw, 360px);
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-items: flex-end;
}

@media (max-width: 768px) {
  .api-loading-container {
    top: 60px;
    left: 10px;
    right: auto;
    transform: none;
    width: auto;
    max-width: calc(100vw - 20px);
    align-items: flex-start;
  }
}
</style>