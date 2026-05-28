<template>
  <Transition name="map-modal">
    <div v-if="visible" class="world-map-modal">
      <div class="modal-backdrop" @click="$emit('close')"></div>
      
      <div class="map-container">
        <!-- Scroll Wrapper -->
        <div class="scroll-wrapper" :class="{ 'is-open': isOpen }">
          
          <!-- Left Scroll Rod -->
          <div class="scroll-rod left-rod">
            <div class="rod-finial top"></div>
            <div class="rod-body">
              <div class="rod-texture"></div>
              <div class="rod-highlight"></div>
            </div>
            <div class="rod-finial bottom"></div>
            <div class="rod-shadow"></div>
          </div>

          <!-- Map Content Area (The Paper) -->
          <div class="scroll-content">
            <!-- Paper Texture Overlay -->
            <div class="paper-texture"></div>
            
            <div class="map-frame" :class="{ 'settings-open': showSettings }">
              <!-- Decorative Corners inside the scroll -->
              <div class="corner corner-tl"></div>
              <div class="corner corner-tr"></div>
              <div class="corner corner-bl"></div>
              <div class="corner corner-br"></div>
              
              <button class="close-btn" @click="$emit('close')">
                <i class="fas fa-times"></i>
              </button>
              
              <div class="map-viewport">
                <div v-if="!mapData" class="loading-map">地图加载中...</div>
                <MapCanvas3D
                  v-else
                  ref="mapCanvasRef"
                  :mapData="mapData"
                  :playerPoint="playerLocation"
                  :npcs="gameNpcs"
                  :worldEvents="worldEvolutionEvents"
                  :selectedPoint="targetLocation"
                  :selectedLabel="targetLocation && !targetInfo?.worldEvent ? (displayInfo?.name || '') : ''"
                  :showZoomControls="true"
                  :showSettingsControl="true"
                  :showScaleRuler="true"
                  :showCoordinates="true"
                  @click="handleMapClick"
                  @settings-click="openSettings"
                />
                <!-- Vintage Overlay for Map Content -->
                <div class="vintage-overlay"></div>
              </div>
              
              <!-- Location Info Panel -->
              <Transition name="slide-up">
                <div
                  v-if="displayInfo && !showSettings"
                  class="location-info-panel"
                  :class="{ 'is-event-paper': displayInfo.isWorldEvent }"
                >
                  <!-- 演化事件纸张样式 -->
                  <template v-if="displayInfo.isWorldEvent">
                    <div class="paper-bg"></div>
                    <div class="paper-texture-overlay"></div>
                    <div class="paper-fold-shadows"></div>
                    
                    <div class="paper-content-wrapper">
                      <div class="paper-header">
                        <div class="paper-stamp-icon">{{ displayInfo.iconEmoji }}</div>
                        <div class="paper-title-area">
                          <h3 class="paper-title">{{ displayInfo.name }}</h3>
                          <div class="paper-coords">{{ displayInfo.coords }}</div>
                        </div>
                        <button class="paper-close-btn" @click="clearSelection">
                          <i class="fas fa-times"></i>
                        </button>
                      </div>
                      
                      <div class="paper-body">
                        <div class="paper-text" v-html="displayInfo.desc.replace(/\n/g, '<br>')"></div>
                      </div>
                      
                      <div class="paper-footer" v-if="targetDistance !== null">
                        <div class="paper-distance-mark">
                          <i class="fas fa-shoe-prints"></i> 距离: {{ targetDistance }} km
                        </div>
                      </div>
                    </div>
                  </template>
                  
                  <!-- 常规地点样式 -->
                  <template v-else>
                    <div class="panel-header">
                      <div class="loc-icon">
                        <span v-if="displayInfo.iconEmoji" class="loc-emoji-icon">{{ displayInfo.iconEmoji }}</span>
                        <i v-else :class="displayInfo.iconClass || (displayInfo.isTarget ? 'fas fa-map-pin' : 'fas fa-user-circle')"></i>
                      </div>
                      <div class="loc-title">
                        <h3>{{ displayInfo.name }}</h3>
                        <span class="loc-coords">{{ displayInfo.coords }}</span>
                      </div>
                      <button class="close-info" v-if="targetLocation" @click="clearSelection">
                        <i class="fas fa-times"></i>
                      </button>
                    </div>
                    
                    <div class="panel-body">
                      <p class="loc-desc">{{ displayInfo.desc }}</p>
                      
                      <div class="distance-badge" v-if="displayInfo.isTarget && targetDistance !== null">
                        <i class="fas fa-route"></i>
                        <span>距离: {{ targetDistance }} km</span>
                      </div>
                    </div>
                  </template>
                </div>
              </Transition>

              <!-- Settings Panel - Full Screen Layout (matching VariableSettings) -->
              <Transition name="settings">
                <div v-if="showSettings" class="evolution-settings-screen">
                  <!-- 背景层 -->
                  <div class="evo-background-layer">
                    <div class="evo-bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
                    <div class="evo-bg-overlay"></div>
                  </div>

                  <div class="evo-main-content">
                    <!-- 标题区域 -->
                    <div class="evo-header-section">
                      <div class="evo-header-icon">
                        <i class="fas fa-globe-americas"></i>
                      </div>
                      <h2 class="evo-page-title">世界演化</h2>
                      <p class="evo-page-subtitle">WORLD EVOLUTION</p>
                      <div class="evo-title-decoration">
                        <span class="evo-deco-line"></span>
                        <span class="evo-deco-diamond"></span>
                        <span class="evo-deco-line"></span>
                      </div>
                    </div>

                    <div class="evo-settings-container">
                      <!-- 左侧：系统控制 -->
                      <div class="evo-settings-card evo-control-section">
                        <div class="evo-card-border"></div>
                        <div class="evo-card-frame">
                          <div class="evo-frame-corner evo-corner-tl"></div>
                          <div class="evo-frame-corner evo-corner-tr"></div>
                          <div class="evo-frame-corner evo-corner-bl"></div>
                          <div class="evo-frame-corner evo-corner-br"></div>
                        </div>

                        <div class="evo-section-header">
                          <div class="evo-section-icon"><i class="fas fa-cogs"></i></div>
                          <span class="evo-section-title">系统控制</span>
                        </div>

                        <div class="evo-control-content">
                          <div class="evo-setting-group" style="margin-bottom: 20px;">
                            <div class="evo-setting-info" style="margin-bottom: 8px;">
                              <span class="evo-setting-title" style="font-size: 14px; color: var(--text-primary);">地理信息发送策略</span>
                              <span class="evo-setting-desc" style="display: block; font-size: 11px; color: var(--text-dim); margin-top: 4px;">控制发送给AI的世界地图信息量</span>
                            </div>
                            <select v-model="store.config.worldGeoPolicy" class="evo-var-input" style="width: 100%; cursor: pointer;" @change="store.saveGame()">
                              <option value="minimal">极省模式</option>
                              <option value="normal">较省模式 (默认)</option>
                              <option value="full">完整模式</option>
                            </select>
                          </div>

                          <div class="evo-setting-group" style="margin-bottom: 20px;">
                            <div class="evo-setting-info" style="margin-bottom: 8px;">
                              <span class="evo-setting-title" style="font-size: 14px; color: var(--text-primary);">演化间隔</span>
                              <span class="evo-setting-desc" style="display: block; font-size: 11px; color: var(--text-dim); margin-top: 4px;">累计多少层正文后执行一次世界演化，默认 5 层</span>
                            </div>
                            <input
                              v-model.number="worldEvolutionConfig.interval"
                              type="number"
                              min="1"
                              max="999"
                              class="evo-var-input"
                              style="width: 100%;"
                              @change="handleEvolutionIntervalChange"
                            />
                          </div>

                          <div class="evo-toggle-group">
                            <div class="evo-toggle-info">
                              <span class="evo-toggle-title">启用演化</span>
                              <span class="evo-toggle-desc">系统将在AI回复后自动推演并标记世界事件</span>
                            </div>
                            <button
                              class="evo-toggle-btn"
                              :class="{ active: worldEvolutionConfig.enabled }"
                              @click="toggleEvolution"
                            >
                              <div class="evo-toggle-thumb"></div>
                            </button>
                          </div>

                          <div class="evo-divider"></div>

                          <!-- 导航菜单 -->
                          <div class="evo-nav-menu" :class="{ disabled: !worldEvolutionConfig.enabled }">
                            <button
                              class="evo-nav-item-btn"
                              @click="evoActiveTab = 'prompts'"
                              :class="{ active: evoActiveTab === 'prompts' }"
                              :disabled="!worldEvolutionConfig.enabled"
                            >
                              <i class="fas fa-scroll"></i>
                              <span>提示词预设</span>
                              <i class="fas fa-chevron-right evo-arrow"></i>
                            </button>
                          </div>
                        </div>
                      </div>

                      <!-- 右侧：动态管理区域 -->
                      <div class="evo-settings-card evo-variables-section">
                        <div class="evo-card-border"></div>
                        <div class="evo-card-frame">
                          <div class="evo-frame-corner evo-corner-tl"></div>
                          <div class="evo-frame-corner evo-corner-tr"></div>
                          <div class="evo-frame-corner evo-corner-bl"></div>
                          <div class="evo-frame-corner evo-corner-br"></div>
                        </div>

                        <!-- 预设管理视图 -->
                        <template v-if="evoActiveTab === 'prompts'">
                          <!-- 预设列表视图 -->
                          <div v-if="!evoEditingPreset" class="evo-preset-list-view">
                            <div class="evo-section-header">
                              <div class="evo-section-icon"><i class="fas fa-folder-open"></i></div>
                              <span class="evo-section-title">预设管理</span>
                              <div class="evo-header-actions">
                                <button class="evo-icon-btn" @click="importEvolutionPreset" :disabled="!worldEvolutionConfig.enabled" title="导入预设">
                                  <i class="fas fa-file-import"></i>
                                </button>
                                <button class="evo-icon-btn" @click="exportAllEvolutionPresets" :disabled="!worldEvolutionConfig.enabled" title="导出所有预设">
                                  <i class="fas fa-file-export"></i>
                                </button>
                                <button class="evo-icon-btn evo-delete-all" @click="deleteAllEvolutionPresets" :disabled="!worldEvolutionConfig.enabled" title="清空所有">
                                  <i class="fas fa-trash-alt"></i>
                                </button>
                                <div class="evo-divider-v"></div>
                                <button class="evo-text-btn" @click="restoreDefaultEvolutionPresets" :disabled="!worldEvolutionConfig.enabled" title="恢复默认">
                                  <i class="fas fa-undo"></i> 默认
                                </button>
                                <button class="evo-add-btn" @click="createNewEvolutionPreset" :disabled="!worldEvolutionConfig.enabled">
                                  <i class="fas fa-plus"></i> 创建预设
                                </button>
                              </div>
                            </div>

                            <div class="evo-variables-list-container">
                              <div class="evo-preset-list">
                                <div
                                  v-for="preset in evolutionPresetList"
                                  :key="preset.id"
                                  class="evo-preset-item"
                                  :class="{ active: worldEvolutionConfig.activePresetId === preset.id }"
                                >
                                  <div class="evo-preset-info">
                                    <span class="evo-preset-name" v-if="!preset._isEditingName" @dblclick="startEditEvoPresetName(preset)">{{ preset.name }}</span>
                                    <input
                                      v-else
                                      v-model="preset.name"
                                      class="evo-var-input evo-name-input"
                                      @blur="finishEditEvoPresetName(preset)"
                                      @keyup.enter="finishEditEvoPresetName(preset)"
                                      autofocus
                                    />
                                    <span class="evo-preset-count">{{ preset.worldBooks?.length || 0 }} 个条目</span>
                                  </div>
                                  
                                  <div class="evo-preset-actions">
                                    <button
                                      class="evo-icon-action-btn evo-check-btn"
                                      :class="{ active: worldEvolutionConfig.activePresetId === preset.id }"
                                      @click="activateEvolutionPreset(preset.id)"
                                      title="使用此预设"
                                    >
                                      <i class="fas fa-check"></i>
                                    </button>
                                    <button
                                      class="evo-icon-action-btn evo-edit-btn"
                                      @click="editEvolutionPreset(preset)"
                                      title="编辑条目"
                                    >
                                      <i class="fas fa-edit"></i>
                                    </button>
                                    <button
                                      class="evo-icon-action-btn evo-export-btn"
                                      @click="exportEvolutionPreset(preset)"
                                      title="导出"
                                    >
                                      <i class="fas fa-file-export"></i>
                                    </button>
                                    <button
                                      class="evo-icon-action-btn evo-delete-btn"
                                      @click="deleteEvolutionPreset(preset.id)"
                                      title="删除"
                                      :disabled="evolutionPresetList.length <= 1"
                                    >
                                      <i class="fas fa-trash-alt"></i>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          <!-- 条目编辑视图 -->
                          <div v-else class="evo-entry-edit-view">
                            <div class="evo-section-header">
                              <button class="evo-icon-btn evo-back-icon" @click="evoEditingPreset = null">
                                <i class="fas fa-arrow-left"></i>
                              </button>
                              <div class="evo-section-title-row">
                                <span class="evo-section-title">{{ evoEditingPreset.name }}</span>
                                <button class="evo-inline-detail-btn" @click="openEvoVariablesModal" title="查看世界演化可用变量">
                                  <i class="fas fa-circle-info"></i>
                                  <span>详情</span>
                                </button>
                              </div>
                              <div class="evo-header-actions">
                                <button class="evo-add-btn" @click="addEvoBookEntry" :disabled="!worldEvolutionConfig.enabled">
                                  <i class="fas fa-plus"></i> 新增条目
                                </button>
                              </div>
                            </div>

                            <div class="evo-variables-list-container">
                              <div class="evo-prompt-entries-list">
                                <div
                                  v-for="(book, index) in evoEditingPreset.worldBooks"
                                  :key="book.id || index"
                                  class="evo-prompt-entry-item"
                                  :class="{ collapsed: book._collapsed }"
                                >
                                  <!-- 条目头部 -->
                                  <div class="evo-entry-header">
                                    <div class="evo-entry-drag-handle"><i class="fas fa-grip-vertical"></i></div>
                                    
                                    <!-- 开关 -->
                                    <div class="evo-switch-wrapper">
                                      <label class="evo-switch">
                                        <input type="checkbox" v-model="book.enabled">
                                        <span class="evo-slider round"></span>
                                      </label>
                                    </div>
                                    
                                    <div class="evo-entry-title-wrapper">
                                      <i
                                        class="fas fa-lightbulb evo-entry-icon"
                                        :class="book.triggerMode === 'green' ? 'is-green' : 'is-blue'"
                                      ></i>
                                      <input
                                        v-model="book.name"
                                        class="evo-entry-name-input"
                                        placeholder="条目名称"
                                      />
                                    </div>
                                    
                                    <div class="evo-entry-controls">
                                      <button class="evo-icon-btn" @click="moveEvoEntry(index, -1)" :disabled="index === 0">
                                        <i class="fas fa-arrow-up"></i>
                                      </button>
                                      <button class="evo-icon-btn" @click="moveEvoEntry(index, 1)" :disabled="index === evoEditingPreset.worldBooks.length - 1">
                                        <i class="fas fa-arrow-down"></i>
                                      </button>
                                      <button class="evo-icon-btn" @click="openEvoFullScreenEdit(book)" title="全屏编辑">
                                        <i class="fas fa-expand-alt"></i>
                                      </button>
                                      <button class="evo-icon-btn" @click="toggleEvoCollapse(book)">
                                        <i class="fas" :class="book._collapsed ? 'fa-angle-down' : 'fa-angle-up'"></i>
                                      </button>
                                      <button class="evo-delete-btn-small" @click="removeEvoBookEntry(index)">
                                        <i class="fas fa-trash-alt"></i>
                                      </button>
                                    </div>
                                  </div>
                                  
                                  <!-- 条目内容 (可折叠) -->
                                  <div v-show="!book._collapsed" class="evo-entry-content-area">
                                    <div class="evo-entry-trigger-panel">
                                      <div class="evo-entry-trigger-field">
                                        <label class="evo-entry-trigger-label">触发模式</label>
                                        <select v-model="book.triggerMode" class="evo-var-input evo-entry-trigger-select">
                                          <option v-for="option in evoTriggerModeOptions" :key="option.value" :value="option.value">
                                            {{ option.label }}
                                          </option>
                                        </select>
                                      </div>

                                      <div v-if="book.triggerMode === 'green'" class="evo-entry-trigger-field">
                                        <label class="evo-entry-trigger-label">绿灯关键词（每行 / 逗号分隔）</label>
                                        <textarea
                                          :value="formatEvoTriggerKeywords(book.keywords)"
                                          class="evo-var-input evo-prompt-textarea evo-entry-trigger-keywords"
                                          placeholder="例如：战争, 王都, 叛乱"
                                          rows="3"
                                          @input="updateEvoTriggerKeywords(book, $event.target.value)"
                                        ></textarea>
                                      </div>
                                    </div>

                                    <textarea
                                      v-model="book.content"
                                      class="evo-var-input evo-prompt-textarea"
                                      placeholder="输入系统指令内容..."
                                      rows="4"
                                    ></textarea>
                                  </div>
                                </div>
                                
                                <div v-if="!evoEditingPreset.worldBooks.length" class="evo-empty-tip">
                                  <span>暂无条目，请点击右上角添加</span>
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          <!-- 隐藏的文件输入框 -->
                          <input
                            type="file"
                            ref="evoImportFileInput"
                            accept=".json"
                            style="display: none"
                            @change="handleEvoImportFile"
                          />
                        </template>
                      </div>
                    </div>

                    <!-- 底部按钮 -->
                    <div class="evo-action-bar">
                      <button class="evo-action-btn evo-back-btn" @click="closeSettings">
                        <i class="fas fa-arrow-left"></i>
                        <span>返回</span>
                      </button>
                      <button class="evo-action-btn evo-next-btn" @click="handleSaveEvolution">
                        <span>保存配置</span>
                        <i class="fas fa-check"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </Transition>

              <!-- 全屏编辑弹窗 -->
              <div v-if="evoFullScreenEditingBook" class="evo-fullscreen-edit-overlay">
                <div class="evo-fullscreen-edit-modal">
                  <div class="evo-fullscreen-header">
                    <h3>编辑: {{ evoFullScreenEditingBook.name }}</h3>
                    <button class="evo-icon-btn" @click="closeEvoFullScreenEdit">
                      <i class="fas fa-times"></i>
                    </button>
                  </div>
                  <div class="evo-fullscreen-body">
                    <textarea
                      v-model="evoFullScreenEditingBook.content"
                      class="evo-fullscreen-textarea"
                      placeholder="输入详细的 Prompt 内容..."
                    ></textarea>
                  </div>
                  <div class="evo-fullscreen-footer">
                    <button class="evo-action-btn evo-next-btn" @click="closeEvoFullScreenEdit">
                      <span>完成</span>
                      <i class="fas fa-check"></i>
                    </button>
                  </div>
                </div>
              </div>

              <div v-if="showEvoVariablesModal" class="evo-variables-modal-overlay" @click="closeEvoVariablesModal">
                <div class="evo-variables-modal" @click.stop>
                  <div class="evo-variables-modal-header">
                    <div>
                      <h3>世界演化可用变量</h3>
                      <p>条目顺序就是插入位置，拖动条目即可控制变量插入到提示词中的具体位置。</p>
                    </div>
                    <button class="evo-icon-btn" @click="closeEvoVariablesModal">
                      <i class="fas fa-times"></i>
                    </button>
                  </div>
                  <div class="evo-variables-modal-body">
                    <div class="evo-variable-section">
                      <h4>世界演化专属变量</h4>
                      <div
                        v-for="item in evoAvailableVariables.primary"
                        :key="item.key"
                        class="evo-variable-item"
                      >
                        <code>{{ item.key }}</code>
                        <span>{{ item.desc }}</span>
                      </div>
                    </div>

                    <div class="evo-variable-section">
                      <h4>兼容别名</h4>
                      <div
                        v-for="item in evoAvailableVariables.aliases"
                        :key="item.key"
                        class="evo-variable-item"
                      >
                        <code>{{ item.key }}</code>
                        <span>{{ item.desc }}</span>
                      </div>
                    </div>

                    <div class="evo-variable-note">
                      说明：<strong>剧情原文、变量快照、地理信息</strong> 都可以通过拖动条目顺序来控制插入位置。
                      <strong>人物名录</strong> 中会附带当前人物事迹列表索引，供世界演化执行新增 / 修改 / 合并 / 删除操作时参考。
                      <strong>当前世界事件列表</strong> 会把现有地图事件一起送入模型，用于判断旧事件是继续、变化、迁移，还是应该结束移除。
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Right Scroll Rod -->
          <div class="scroll-rod right-rod">
            <div class="rod-finial top"></div>
            <div class="rod-body">
              <div class="rod-texture"></div>
              <div class="rod-highlight"></div>
            </div>
            <div class="rod-finial bottom"></div>
            <div class="rod-shadow"></div>
          </div>

        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, nextTick } from 'vue'
import { soundManager } from '../utils/sound'
import { useAppStore } from '../stores/appStore'
import { useDialog } from '../composables/useDialog'
import { useNotification } from '../composables/useNotification'
import { useVariableSystem } from '../composables/useVariableSystem'
import MapCanvas3D from './MapCanvas3D.vue'
import { defaultMapData } from '../utils/mapData'
import { DEFAULT_WORLD_EVOLUTION_INTERVAL, DEFAULT_WORLD_EVOLUTION_PRESETS, getDefaultWorldEvolutionConfig, normalizeWorldEvolutionConfig } from '../utils/world-evolution'
import startBg from '../assets/start_bg.jpg'
import { formatPresetKeywordsForTextarea, normalizePresetEntryForImport, normalizePresetKeywords } from '../utils/preset-trigger'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  birthplaceData: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['close'])
const store = useAppStore()
const dialog = useDialog()
const notification = useNotification()
const variableSystem = useVariableSystem()

const mapCanvasRef = ref(null)
const mapData = ref(null)
const targetLocation = ref(null)
const targetInfo = ref(null)
const showSettings = ref(false)
const isOpen = ref(false)
const showEvoVariablesModal = ref(false)

const DEFAULT_EVOLUTION_PROMPT = `请根据当前剧情上下文和玩家所在位置（{{location}}），推演世界其他地区可能发生的1-3个重要事件。
事件类型应多样化（如政治变动、军事冲突、经济波动、魔法异变、自然灾害等）。
请仅输出一个包含事件信息的JSON数组，格式如下：
[
  {
    "location": "区域名称",
    "name": "事件名称",
    "description": "事件简述",
    "type": "事件类型"
  }
]
请勿输出其他任何文本。`

// 玩家当前位置
const playerLocation = computed(() => {
  // 依赖 runtimeStoryHistoryVersion 触发重算：
  // persistGameState 使用 toRaw 绕过代理直接替换 gameGlobalVars 条目，
  // 导致 variableSystem.getSystemState() 读到的旧引用不会触发此 computed 重算。
  void (store.runtimeStoryHistoryVersion)
  const sysState = variableSystem.getSystemState()
  const activeLocation = (
    sysState?.player?.location && typeof sysState.player.location === 'object'
      ? sysState.player.location
      : (sysState?.location && typeof sysState.location === 'object' ? sysState.location : null)
  )

  const x = Number(activeLocation?.coordinates?.x ?? activeLocation?.coords?.x ?? activeLocation?.x)
  const y = Number(activeLocation?.coordinates?.y ?? activeLocation?.coords?.y ?? activeLocation?.y)
  if (Number.isFinite(x) && Number.isFinite(y)) {
    return { x, y }
  }

  const fallbackPoint = props.birthplaceData?.birthplace?.point
  const fallbackX = Number(fallbackPoint?.x)
  const fallbackY = Number(fallbackPoint?.y)
  if (Number.isFinite(fallbackX) && Number.isFinite(fallbackY)) {
    return { x: fallbackX, y: fallbackY }
  }

  return null
})

const gameNpcs = computed(() => {
  void (store.runtimeStoryHistoryVersion)
  const sysState = variableSystem.getSystemState()
  return sysState?.npcs || {}
})

const worldEvolutionEvents = computed(() => {
  void (store.runtimeStoryHistoryVersion)
  return variableSystem.getWorldEvents()
})

// 目标位置信息
const targetDistance = computed(() => {
  if (!playerLocation.value || !targetLocation.value) return null
  const dx = playerLocation.value.x - targetLocation.value.x
  const dy = playerLocation.value.y - targetLocation.value.y
  const distanceUnits = Math.sqrt(dx * dx + dy * dy)
  // 1坐标 = 1km
  return Math.round(distanceUnits * 1)
})

// 显示信息：优先显示点击位置，否则显示玩家位置
const displayInfo = computed(() => {
  if (targetLocation.value && !targetInfo.value) {
    console.warn('[WorldMapDebug.displayInfo] targetLocation exists but targetInfo is empty', {
      targetLocation: targetLocation.value,
      targetInfo: targetInfo.value,
      playerLocation: playerLocation.value
    })
  }

  if (targetLocation.value && targetInfo.value) {
    const worldEvent = targetInfo.value.worldEvent
    if (worldEvent) {
      const areaText = [worldEvent.region, worldEvent.subRegion, worldEvent.detail].filter(Boolean).join(' / ')
      const descText = areaText
        ? `${worldEvent.content}\n\n发生地：${areaText}`
        : (worldEvent.content || '世界上正在发生一件重要大事。')

      return {
        name: worldEvent.name || '世界事件',
        desc: descText,
        coords: `(${Math.round(targetLocation.value.x)}, ${Math.round(targetLocation.value.y)})`,
        isTarget: true,
        isWorldEvent: true,
        iconEmoji: worldEvent.icon || '⚡',
        iconClass: ''
      }
    }

    return {
      name: targetInfo.value.locationString?.split('|')[0] || '未知区域',
      desc: targetInfo.value.poi?.description || targetInfo.value.subRegion?.description || targetInfo.value.mainRegion?.description || '一片未知的土地...',
      coords: `(${Math.round(targetLocation.value.x)}, ${Math.round(targetLocation.value.y)})`,
      isTarget: true,
      iconEmoji: '',
      iconClass: 'fas fa-map-pin'
    }
  }
  const bp = props.birthplaceData?.birthplace
  if (bp) {
    console.debug('[WorldMapDebug.displayInfo] falling back to birthplace display', {
      birthplace: bp,
      playerLocation: playerLocation.value,
      targetLocation: targetLocation.value,
      targetInfo: targetInfo.value
    })

    return {
      name: bp.locationString?.split('|')[0] || '未知之地',
      desc: '你的当前所在地',
      coords: `(${Math.round(playerLocation.value.x)}, ${Math.round(playerLocation.value.y)})`,
      isTarget: false,
      iconEmoji: '',
      iconClass: 'fas fa-user-circle'
    }
  }
  return null
})

// 加载地图数据
async function loadMapData() {
  try {
    const cloneMapData = (data) => {
      if (!data) return null
      try {
        return JSON.parse(JSON.stringify(data))
      } catch {
        return data
      }
    }

    const packs = await store.getMapPacks()

    // 1) 优先当前存档地图快照，避免读档后被全局默认地图覆盖
    const saveSnapshot = store.activeMapSnapshot
    if (saveSnapshot?.mapData) {
      mapData.value = cloneMapData(saveSnapshot.mapData)
      return
    }

    // 2) 回退到出生地记录的地图包
    const birthplacePackId = props.birthplaceData?.birthplace?.mapPackId
    if (birthplacePackId) {
      const pack = packs.find(p => p.id === birthplacePackId)
      if (pack && pack.mapData) {
        mapData.value = pack.mapData
        return
      }
    }

    // 3) 回退到出生地内嵌地图快照
    const birthplaceSnapshot = props.birthplaceData?.birthplace?.mapSnapshot
    if (birthplaceSnapshot?.mapData) {
      mapData.value = cloneMapData(birthplaceSnapshot.mapData)
      return
    }

    // 4) 最后才回退到当前选中的全局地图包
    const currentPackId = await store.getCurrentMapPackId()
    if (currentPackId) {
      const pack = packs.find(p => p.id === currentPackId)
      if (pack && pack.mapData) {
        mapData.value = pack.mapData
        return
      }
    }
  } catch (error) {
    console.error('Failed to load map data:', error)
  }
  
  // 最终兜底：异界转生录大世界默认地图
  mapData.value = defaultMapData
}

watch(() => props.visible, async (newVal) => {
  if (newVal) {
    isOpen.value = false
    if (typeof soundManager.playMapOpen === 'function') {
      soundManager.playMapOpen()
    } else if (typeof soundManager.playPageTurn === 'function') {
      soundManager.playPageTurn()
    } else {
      soundManager.playClick()
    }
    
    await loadMapData()
    
    // Start unfolding animation
    requestAnimationFrame(() => {
      setTimeout(() => {
        isOpen.value = true
      }, 50)
    })

    // 聚焦到当前位置
    if (mapCanvasRef.value && playerLocation.value) {
      // MapCanvas3D 内部会自动处理聚焦，这里不再重复调用，避免坐标系不一致导致偏移
    }
  } else {
    isOpen.value = false
    soundManager.playClose()
    clearSelection()
  }
})

function handleMapClick(data) {
  soundManager.playClick()
  targetLocation.value = data.worldPos
  targetInfo.value = {
    mainRegion: data.mainRegion,
    subRegion: data.subRegion,
    poi: data.poi,
    worldEvent: data.worldEvent || null,
    locationString: data.locationString
  }
}

function clearSelection() {
  targetLocation.value = null
  targetInfo.value = null
}

// --- 世界演化预设系统 ---
const evoActiveTab = ref('prompts')
const evoEditingPreset = ref(null)

function getAgentState() {
  return {
    activePanelId: showSettings.value ? 'settings.world_map.evolution' : 'settings.world_map.view',
    activePanelLabel: showSettings.value ? '世界演化设置' : '世界地图视图',
    showSettings: showSettings.value === true,
    selectedLocationName: displayInfo.value?.name || '',
    groups: [
      {
        label: showSettings.value ? '世界演化页签' : '地图信息',
        items: showSettings.value
          ? [
              { name: '提示词预设', description: '管理世界演化预设条目' },
              { name: '世界演化变量说明', description: '查看世界演化可用变量' }
            ]
          : [
              { name: displayInfo.value?.name || '未知区域', description: displayInfo.value?.desc || '暂无地点说明' }
            ]
      }
    ]
  }
}

function openEvolutionSettingsForAgent() {
  showSettings.value = true
  return '已打开世界演化设置。'
}

function openMapViewForAgent() {
  showSettings.value = false
  return '已切回世界地图视图。'
}

defineExpose({
  getAgentState,
  openEvolutionSettingsForAgent,
  openMapViewForAgent
})
const evoImportFileInput = ref(null)
const evoFullScreenEditingBook = ref(null)
const evoTriggerModeOptions = [
  { value: 'blue', label: '蓝灯（常驻触发）' },
  { value: 'green', label: '绿灯（关键词触发）' }
]

function normalizeEvolutionBook(book = {}, fallbackName = '世界演化条目') {
  return {
    ...normalizePresetEntryForImport(book, {
      id: book?.id || generateId(),
      fallbackName
    }),
    _collapsed: book?._collapsed === true
  }
}

function formatEvoTriggerKeywords(value) {
  return formatPresetKeywordsForTextarea(value)
}

function updateEvoTriggerKeywords(book, value) {
  book.keywords = normalizePresetKeywords(value)
}

const evoAvailableVariables = {
  primary: [
    { key: '{{EVOLUTION_STORY_BATCH}}', desc: '本次达到演化间隔后聚合出的最新整批剧情原文。' },
    { key: '{{EVOLUTION_VARIABLE_SNAPSHOT}}', desc: '当前变量系统快照，适合给世界演化读取人物、状态与世界现状。' },
    { key: '{{EVOLUTION_GEO_INFO}}', desc: '当前地图与地理信息快照，适合约束事件发生地点与坐标。' },
    { key: '{{EVOLUTION_CHARACTER_ROSTER}}', desc: '重点人物与离场人物名录，内含当前人物事迹列表。' },
    { key: '{{EVOLUTION_EXISTING_EVENTS}}', desc: '当前已记录的世界事件列表，供世界演化判断哪些事件继续、变化或结束。' },
    { key: '{{EVOLUTION_INTERVAL}}', desc: '当前世界演化间隔值，例如 5。' }
  ],
  aliases: [
    { key: '{{剧情原文}}', desc: '兼容别名，等价于 {{EVOLUTION_STORY_BATCH}}。' },
    { key: '{{变量快照}}', desc: '兼容别名，等价于 {{EVOLUTION_VARIABLE_SNAPSHOT}}。' },
    { key: '{{STATUS}}', desc: '兼容旧变量系统写法，等价于变量快照。' },
    { key: '{{地理信息}}', desc: '兼容别名，等价于 {{EVOLUTION_GEO_INFO}}。' },
    { key: '{{GEOGRAPHY}}', desc: '兼容旧地理宏写法，等价于地理信息。' },
    { key: '{{重点人物名录}}', desc: '兼容别名，等价于 {{EVOLUTION_CHARACTER_ROSTER}}。' },
    { key: '{{当前世界事件列表}}', desc: '兼容别名，等价于 {{EVOLUTION_EXISTING_EVENTS}}。' },
    { key: '{{interval}}', desc: '兼容旧写法，等价于 {{EVOLUTION_INTERVAL}}。' }
  ]
}

// 默认演化预设数据
const DEFAULT_EVOLUTION_PRESETS = [
  {
    id: 'default_evolution_preset',
    name: '默认世界演化提示词',
    worldBooks: [
      {
        id: 'evo_wb_main',
        name: '演化主指令',
        content: DEFAULT_EVOLUTION_PROMPT,
        enabled: true,
        triggerMode: 'blue',
        keywords: [],
        _collapsed: true
      }
    ]
  }
]

function ensureWorldEvolutionConfig() {
  const normalizedConfig = normalizeWorldEvolutionConfig(store.config.worldEvolution)
  store.config.worldEvolution = normalizedConfig
  return normalizedConfig
}

const worldEvolutionConfig = computed(() => {
  return store.config.worldEvolution || getDefaultWorldEvolutionConfig()
})

const evolutionPresetList = computed(() => {
  return worldEvolutionConfig.value.presets || []
})

function openSettings() {
  soundManager.playClick()
  if (!store.config.worldGeoPolicy) {
    store.config.worldGeoPolicy = 'normal'
  }
  const normalizedConfig = ensureWorldEvolutionConfig()
  if (normalizedConfig.presets) {
    normalizedConfig.presets = normalizedConfig.presets.map(preset => ({
      ...preset,
      worldBooks: Array.isArray(preset.worldBooks)
        ? preset.worldBooks.map(book => normalizeEvolutionBook(book))
        : []
    }))
    store.config.worldEvolution = normalizedConfig
  }
  evoActiveTab.value = 'prompts'
  evoEditingPreset.value = null
  evoFullScreenEditingBook.value = null
  showEvoVariablesModal.value = false
  showSettings.value = true
}

function closeSettings() {
  soundManager.playClose()
  showEvoVariablesModal.value = false
  showSettings.value = false
}

function openEvoVariablesModal() {
  soundManager.playClick()
  showEvoVariablesModal.value = true
}

function closeEvoVariablesModal() {
  soundManager.playClose()
  showEvoVariablesModal.value = false
}

function toggleEvolution() {
  soundManager.playClick()
  worldEvolutionConfig.value.enabled = !worldEvolutionConfig.value.enabled
  store.config.worldEvolution = normalizeWorldEvolutionConfig(store.config.worldEvolution)
  store.saveGame()
}

function handleEvolutionIntervalChange() {
  soundManager.playClick()
  worldEvolutionConfig.value.interval = Math.max(
    1,
    Math.floor(Number(worldEvolutionConfig.value.interval) || DEFAULT_WORLD_EVOLUTION_INTERVAL)
  )
  store.config.worldEvolution = normalizeWorldEvolutionConfig(store.config.worldEvolution)
  store.saveGame()
}

function generateId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

function createNewEvolutionPreset() {
  soundManager.playClick()
  const newPreset = {
    id: generateId(),
    name: '新预设',
    worldBooks: [
      {
        id: generateId(),
        name: '基础配置',
        content: '请根据剧情上下文推演世界事件。',
        enabled: true,
        triggerMode: 'blue',
        keywords: [],
        _collapsed: true
      }
    ]
  }
  worldEvolutionConfig.value.presets.push(newPreset)
  worldEvolutionConfig.value.activePresetId = newPreset.id
}

async function deleteEvolutionPreset(id) {
  if (evolutionPresetList.value.length <= 1) return
  soundManager.playClick()
  const confirmed = await dialog.confirm('确定要删除此预设吗？')
  if (confirmed) {
    worldEvolutionConfig.value.presets = worldEvolutionConfig.value.presets.filter(p => p.id !== id)
    if (worldEvolutionConfig.value.activePresetId === id) {
      worldEvolutionConfig.value.activePresetId = worldEvolutionConfig.value.presets[0]?.id || null
    }
  }
}

function activateEvolutionPreset(id) {
  soundManager.playClick()
  worldEvolutionConfig.value.activePresetId = id
}

function editEvolutionPreset(preset) {
  soundManager.playClick()
  evoEditingPreset.value = preset
}

function startEditEvoPresetName(preset) {
  preset._isEditingName = true
}

function finishEditEvoPresetName(preset) {
  preset._isEditingName = false
  if (!preset.name?.trim()) preset.name = '未命名预设'
}

async function restoreDefaultEvolutionPresets() {
  const confirmed = await dialog.confirm('确定要恢复至默认配置吗？这将清空当前列表并加载默认预设。')
  if (confirmed) {
    soundManager.playConfirm()
    const defaults = normalizeWorldEvolutionConfig(getDefaultWorldEvolutionConfig())
    worldEvolutionConfig.value.presets = defaults.presets.map(preset => ({
      ...preset,
      worldBooks: Array.isArray(preset.worldBooks)
        ? preset.worldBooks.map(book => normalizeEvolutionBook(book))
        : []
    }))
    worldEvolutionConfig.value.activePresetId = defaults.activePresetId
    evoEditingPreset.value = null
  }
}

function exportEvolutionPreset(preset) {
  soundManager.playClick()
  if (!preset || !Array.isArray(preset.worldBooks)) {
    notification.error('导出失败：预设数据无效')
    return
  }
  try {
    const presetToExport = JSON.parse(JSON.stringify(preset))
    delete presetToExport._isEditingName
    if (Array.isArray(presetToExport.worldBooks)) {
      presetToExport.worldBooks.forEach(book => {
        if (book && typeof book === 'object') delete book._collapsed
      })
    }
    const data = JSON.stringify([presetToExport], null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const safeName = (presetToExport.name || 'preset').replace(/[\\/:*?"<>|]/g, '_').trim() || 'preset'
    a.href = url
    a.download = `evolution_preset_${safeName}_${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  } catch (err) {
    console.error(err)
    notification.error('导出失败：请稍后重试')
  }
}

function exportAllEvolutionPresets() {
  soundManager.playClick()
  const data = JSON.stringify(worldEvolutionConfig.value.presets, null, 2)
  const blob = new Blob([data], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `evolution_presets_${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function importEvolutionPreset() {
  soundManager.playClick()
  if (!evoImportFileInput.value) {
    notification.error('导入失败：文件选择器未初始化')
    return
  }
  evoImportFileInput.value.click()
}

function handleEvoImportFile(event) {
  const file = event.target.files[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result)
      if (Array.isArray(imported)) {
        let addedCount = 0
        imported.forEach(p => {
          if (Array.isArray(p?.worldBooks)) {
            const preset = JSON.parse(JSON.stringify(p))
            preset.id = generateId()
            if (!preset.name || !String(preset.name).trim()) preset.name = '导入预设'
            preset.worldBooks = preset.worldBooks.map(wb => ({
              ...normalizeEvolutionBook(wb),
              _collapsed: true
            }))
            worldEvolutionConfig.value.presets.push(preset)
            addedCount++
          }
        })
        if (addedCount > 0) {
          soundManager.playSuccess()
          worldEvolutionConfig.value.activePresetId = worldEvolutionConfig.value.presets[worldEvolutionConfig.value.presets.length - 1].id
          notification.success(`成功导入 ${addedCount} 个预设`)
        } else {
          dialog.alert('导入失败：未找到有效的预设数据')
          soundManager.playError()
        }
      } else {
        dialog.alert('导入失败：文件格式不正确 (需要数组格式)')
        soundManager.playError()
      }
    } catch (err) {
      console.error(err)
      dialog.alert('导入失败：无法解析文件')
      soundManager.playError()
    }
  }
  reader.readAsText(file)
  event.target.value = ''
}

async function deleteAllEvolutionPresets() {
  const confirmed = await dialog.confirm('确定要清空所有预设吗？系统将保留一个空白预设。')
  if (!confirmed) return
  soundManager.playClick()
  const emptyPreset = {
    id: generateId(),
    name: '默认预设',
    worldBooks: []
  }
  worldEvolutionConfig.value.presets = [emptyPreset]
  worldEvolutionConfig.value.activePresetId = emptyPreset.id
  evoEditingPreset.value = null
}

function addEvoBookEntry() {
  if (!evoEditingPreset.value) return
  soundManager.playClick()
  evoEditingPreset.value.worldBooks.push({
    id: generateId(),
    name: '新条目',
    content: '',
    enabled: true,
    triggerMode: 'blue',
    keywords: [],
    _collapsed: false
  })
}

function removeEvoBookEntry(index) {
  if (!evoEditingPreset.value) return
  soundManager.playClick()
  evoEditingPreset.value.worldBooks.splice(index, 1)
}

function moveEvoEntry(index, direction) {
  if (!evoEditingPreset.value) return
  const list = evoEditingPreset.value.worldBooks
  const newIndex = index + direction
  if (newIndex >= 0 && newIndex < list.length) {
    const item = list[index]
    list.splice(index, 1)
    list.splice(newIndex, 0, item)
  }
}

function toggleEvoCollapse(book) {
  book._collapsed = !book._collapsed
}

function openEvoFullScreenEdit(book) {
  soundManager.playClick()
  evoFullScreenEditingBook.value = book
}

function closeEvoFullScreenEdit() {
  soundManager.playClick()
  evoFullScreenEditingBook.value = null
}

async function handleSaveEvolution() {
  soundManager.playConfirm()
  store.config.worldEvolution = normalizeWorldEvolutionConfig(store.config.worldEvolution)
  if (worldEvolutionConfig.value.presets) {
    worldEvolutionConfig.value.presets.forEach(p => {
      delete p._isEditingName
    })
  }
  await store.saveGame()
  notification.success('世界演化配置已保存')
  closeSettings()
}
</script>

<style scoped>
.world-map-modal {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  perspective: 1500px;
}

.modal-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(5px);
  animation: fadeBackdrop 0.4s ease-out;
}

@keyframes fadeBackdrop {
  from { opacity: 0; }
  to { opacity: 1; }
}

.map-container {
  position: relative;
  width: 100%;
  height: 90vh;
  z-index: 10;
  display: flex;
  justify-content: center;
  align-items: center;
}

/* Scroll Wrapper */
.scroll-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  transition: filter 0.5s;
}



/* Scroll Rods - Enhanced 3D Style */
.scroll-rod {
  position: relative;
  width: 60px;
  height: 108%; /* Taller than content */
  z-index: 30;
  display: flex;
  flex-direction: column;
  align-items: center;
  transition: transform 1s cubic-bezier(0.25, 1, 0.5, 1);
  filter: drop-shadow(0 10px 20px rgba(0,0,0,0.6));
}

.rod-body {
  flex: 1;
  width: 100%;
  position: relative;
  /* Aged Dark Wood Gradient - Desaturated and darker */
  background: linear-gradient(to right, 
    #080402 0%, 
    #1a0f08 15%, 
    #2d1b0e 35%, 
    #3e2614 45%, /* Subtle highlight */
    #2d1b0e 60%, 
    #1a0f08 85%, 
    #080402 100%);
  box-shadow: inset 0 0 20px rgba(0,0,0,0.9);
}

.rod-texture {
  position: absolute;
  inset: 0;
  opacity: 0.15;
  background-image: repeating-linear-gradient(90deg, 
    transparent, 
    transparent 2px, 
    #000 3px, 
    transparent 4px);
  background-size: 10px 100%;
  transition: background-position 1s cubic-bezier(0.25, 1, 0.5, 1);
}

.scroll-wrapper.is-open .left-rod .rod-texture {
  background-position: -150px 0; /* Simulate rolling left */
}

.scroll-wrapper.is-open .right-rod .rod-texture {
  background-position: 150px 0; /* Simulate rolling right */
}

.rod-highlight {
  position: absolute;
  inset: 0;
  /* Sharper, more realistic cylindrical specular highlight */
  background: linear-gradient(to right, 
    rgba(255,255,255,0) 0%, 
    rgba(255,255,255,0.01) 30%, 
    rgba(255,255,255,0.06) 42%, 
    rgba(255,255,255,0.01) 55%, 
    rgba(255,255,255,0) 100%);
  pointer-events: none;
  mix-blend-mode: overlay;
}

/* Antique Brass Finials - Aged & Realistic */
.rod-finial {
  width: 68px;
  height: 48px;
  /* Metallic Antique Brass Gradient */
  background: linear-gradient(135deg, 
    #2b1d0e 0%, 
    #5e4b25 25%, 
    #8f703a 45%, 
    #b89855 50%, /* Metal Shine */
    #6d5228 65%, 
    #2b1d0e 100%);
  box-shadow: 
    0 8px 20px rgba(0,0,0,0.8), 
    inset 0 1px 1px rgba(255,255,255,0.3),
    inset 0 -5px 15px rgba(0,0,0,0.7);
  position: relative;
  z-index: 35;
  border: 1px solid #1a1005;
}

/* Weathering/Aging Texture for Finials */
.rod-finial::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.4'/%3E%3C/svg%3E");
  mix-blend-mode: multiply;
  opacity: 0.5;
  pointer-events: none;
}

/* Decorative Grooves on Finials */
.rod-finial::before {
  content: '';
  position: absolute;
  left: 6px;
  right: 6px;
  height: 1px;
  background: rgba(0,0,0,0.8);
  box-shadow: 0 1px 0 rgba(255,255,255,0.15);
  z-index: 2;
}

.rod-finial.top {
  margin-bottom: -4px;
  border-radius: 4px 4px 2px 2px;
  border-bottom: 4px solid #0f0804; /* Connector shadow */
}
.rod-finial.top::before { bottom: 12px; }

.rod-finial.bottom {
  margin-top: -4px;
  border-radius: 2px 2px 4px 4px;
  border-top: 4px solid #0f0804; /* Connector shadow */
}
.rod-finial.bottom::before { top: 12px; }

/* Scroll Content Area - The Paper */
.scroll-content {
  position: relative;
  height: 100%;
  width: 0;
  overflow: hidden;
  background: #1a1510;
  transition: width 1s cubic-bezier(0.25, 1, 0.5, 1);
  /* Drop shadow for the paper itself */
  box-shadow: 0 10px 50px rgba(0,0,0,0.5);
}

.scroll-wrapper.is-open .scroll-content {
  width: 90vw;
  max-width: 1400px;
}

/* Paper Texture Overlay (Behind map, but visible if map transparent) */
.paper-texture {
  position: absolute;
  inset: 0;
  background-color: #e6dcc3; /* Parchment base color */
  opacity: 0.1;
  pointer-events: none;
  z-index: 0;
}

.map-frame {
  position: relative;
  width: 90vw;
  max-width: 1400px;
  height: 100%;
  background: transparent;
  border: none;
}

.map-frame.settings-open :deep(.map-label) {
  opacity: 0;
  transition: opacity 0.3s;
}

.map-viewport {
  width: 100%;
  height: 100%;
  position: relative;
}

/* Vintage Overlay (On top of map) */
.vintage-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 25;
  /* Noise texture */
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.4'/%3E%3C/svg%3E");
  opacity: 0.4;
  mix-blend-mode: multiply;
  /* Deep side shadows to simulate 3D curling */
  box-shadow: 
    inset 30px 0 50px -10px rgba(0,0,0,0.85),
    inset -30px 0 50px -10px rgba(0,0,0,0.85),
    inset 0 0 100px rgba(78, 56, 30, 0.3);
}

/* Decorative Corners - Antique Engraved Style */
.corner {
  position: absolute;
  width: 40px;
  height: 40px;
  /* Metal border style using border-color and shadows instead of border-image for radius support */
  border: 3px solid #8f703a;
  z-index: 20;
  pointer-events: none;
  opacity: 1;
  filter: drop-shadow(0 2px 4px rgba(0,0,0,0.8));
  box-shadow: 
    inset 1px 1px 0 rgba(255,255,255,0.2),
    inset -1px -1px 0 rgba(0,0,0,0.5);
}

/* Hide top-right corner as it conflicts with close button */
.corner-tr {
  display: none;
}

.corner-tl { top: 20px; left: 20px; border-right: none; border-bottom: none; border-radius: 8px 0 0 0; }
/* .corner-tr is hidden */
.corner-bl { bottom: 20px; left: 20px; border-right: none; border-top: none; border-radius: 0 0 0 8px; }
.corner-br { bottom: 20px; right: 20px; border-left: none; border-top: none; border-radius: 0 0 8px 0; }

/* Adjust Map Internal Controls to avoid overlap with scroll corners */
:deep(.scale-ruler) {
  bottom: 40px !important;
  left: 50px !important;
}

:deep(.coord-display) {
  top: 40px !important;
  left: 50px !important;
}

:deep(.zoom-controls) {
  right: 50px !important;
}

.close-btn {
  position: absolute;
  top: 25px;
  right: 25px;
  width: 42px;
  height: 42px;
  /* Dark Metal Medallion Style */
  background: radial-gradient(circle at 30% 30%, #3e2614, #1a0f08);
  border: 2px solid #5e4b25;
  border-radius: 50%;
  color: #b89855;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 30;
  transition: all 0.3s;
  box-shadow: 
    0 5px 15px rgba(0,0,0,0.8),
    inset 0 2px 5px rgba(255,255,255,0.1);
}

.close-btn::after {
  content: '';
  position: absolute;
  inset: 2px;
  border: 1px solid rgba(184, 152, 85, 0.3);
  border-radius: 50%;
}

.close-btn:hover {
  background: radial-gradient(circle at 30% 30%, #5e3a20, #2d1b0e);
  color: #ffd700;
  border-color: #8f703a;
  transform: rotate(90deg) scale(1.1);
  box-shadow: 0 0 15px rgba(184, 152, 85, 0.4);
}

/* Info Panel - Vintage Style */
.location-info-panel {
  position: absolute;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
  width: 90%;
  max-width: 420px;
  background: linear-gradient(180deg, rgba(30, 26, 20, 0.95) 0%, rgba(20, 16, 12, 0.98) 100%);
  border: 1px solid rgba(198, 166, 100, 0.4);
  box-shadow:
    0 0 0 1px rgba(0,0,0,0.5),
    0 10px 30px rgba(0,0,0,0.6);
  border-radius: 4px;
  backdrop-filter: blur(10px);
  padding: 20px;
  z-index: 9999;
}

.location-info-panel::before {
  content: '';
  position: absolute;
  inset: 2px;
  border: 1px solid rgba(198, 166, 100, 0.1);
  pointer-events: none;
}

.panel-header {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(198, 166, 100, 0.2);
}

.loc-icon {
  width: 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle, rgba(198, 166, 100, 0.2) 0%, rgba(198, 166, 100, 0.05) 100%);
  border-radius: 50%;
  color: #c6a664;
  font-size: 20px;
  border: 1px solid rgba(198, 166, 100, 0.3);
  box-shadow: 0 0 10px rgba(198, 166, 100, 0.1);
}

.loc-emoji-icon {
  font-size: 20px;
  line-height: 1;
  filter: drop-shadow(0 1px 2px rgba(0,0,0,0.35));
}

.loc-title {
  flex: 1;
}

.loc-title h3 {
  margin: 0;
  font-size: 18px;
  color: #e8dcc8;
  font-weight: 600;
  font-family: 'Noto Serif SC', serif;
  letter-spacing: 0.5px;
}

.loc-coords {
  font-size: 11px;
  color: rgba(198, 166, 100, 0.6);
  font-family: monospace;
  margin-top: 2px;
  display: block;
}

.close-info {
  background: transparent;
  border: none;
  color: rgba(255,255,255,0.3);
  cursor: pointer;
  padding: 6px;
  transition: color 0.2s;
}

.close-info:hover {
  color: #c6a664;
}

.panel-body {
  font-size: 14px;
  color: rgba(232, 220, 200, 0.85);
  line-height: 1.6;
  font-family: 'Noto Serif SC', sans-serif;
}

.distance-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  padding: 5px 14px;
  background: rgba(74, 222, 128, 0.1);
  border: 1px solid rgba(74, 222, 128, 0.2);
  border-radius: 20px;
  color: #86efac;
  font-size: 12px;
  font-weight: 500;
}

.loading-map {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #c6a664;
  font-size: 18px;
  font-family: 'Noto Serif SC', serif;
  letter-spacing: 2px;
}

/* Event Paper Style */
.location-info-panel.is-event-paper {
  background: transparent;
  border: none;
  box-shadow: none;
  padding: 0;
  max-width: 480px;
  width: 90%;
  filter: drop-shadow(0 15px 25px rgba(0,0,0,0.6));
  border-radius: 4px; /* Added for cleaner edge */
}

.location-info-panel.is-event-paper::before {
  display: none;
}

.paper-bg {
  position: absolute;
  inset: 0;
  background-color: #e8dcc8; /* Base parchment color */
  border-radius: 2px;
  z-index: 1;
  box-shadow:
    inset 0 0 40px rgba(139, 115, 85, 0.15),
    inset 0 0 10px rgba(139, 115, 85, 0.2);
}

.paper-texture-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  opacity: 0.6;
  pointer-events: none;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.4'/%3E%3C/svg%3E");
  mix-blend-mode: multiply;
  border-radius: 2px;
}

.paper-fold-shadows {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
  background:
    linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.02) 48%, rgba(255,255,255,0.05) 50%, rgba(0,0,0,0.02) 52%, rgba(0,0,0,0) 100%),
    linear-gradient(0deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.03) 30%, rgba(0,0,0,0.01) 32%, rgba(0,0,0,0) 100%);
  border-radius: 2px;
}

.paper-content-wrapper {
  position: relative;
  z-index: 10;
  padding: 30px 35px 35px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.paper-header {
  display: flex;
  align-items: flex-start;
  gap: 15px;
  border-bottom: 2px solid rgba(94, 75, 54, 0.2);
  padding-bottom: 15px;
  position: relative;
}

.paper-stamp-icon {
  width: 45px;
  height: 45px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  border: 2px solid rgba(178, 34, 34, 0.6);
  color: #b22222;
  border-radius: 50%;
  transform: rotate(-10deg);
  opacity: 0.8;
  mix-blend-mode: multiply;
  font-family: serif;
  box-shadow: inset 0 0 5px rgba(178, 34, 34, 0.2);
}

.paper-title-area {
  flex: 1;
}

.paper-title {
  margin: 0 0 5px;
  font-size: 22px;
  font-family: 'Noto Serif SC', 'Kaiti', serif;
  color: #2c241b;
  font-weight: 800;
  letter-spacing: 1px;
  text-shadow: 0 0 1px rgba(0,0,0,0.1);
}

.paper-coords {
  font-size: 13px;
  font-family: 'Courier New', Courier, monospace;
  color: #5e4b36;
  opacity: 0.8;
}

.paper-close-btn {
  background: transparent;
  border: none;
  color: #5e4b36;
  font-size: 18px;
  cursor: pointer;
  padding: 5px;
  opacity: 0.6;
  transition: opacity 0.2s, transform 0.2s;
  position: absolute;
  right: 0;
  top: 0;
}

.paper-close-btn:hover {
  opacity: 1;
  transform: scale(1.1);
}

.paper-body {
  font-family: 'Noto Serif SC', 'FangSong', serif;
  font-size: 16px;
  line-height: 1.8;
  color: #2c241b;
  text-shadow: 0 0 1px rgba(44, 36, 27, 0.1);
}

.paper-text {
  text-align: justify;
}

.paper-text::first-letter {
  font-size: 1.4em;
  font-weight: bold;
  color: #1a1510;
}

.paper-footer {
  margin-top: 5px;
  display: flex;
  justify-content: flex-end;
}

.paper-distance-mark {
  font-family: 'Courier New', Courier, monospace;
  font-size: 13px;
  color: #5e4b36;
  border-top: 1px dashed rgba(94, 75, 54, 0.3);
  padding-top: 10px;
  font-weight: bold;
  opacity: 0.8;
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 动画 */
.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
  transform: translate(-50%, 30px);
}

.map-modal-enter-active,
.map-modal-leave-active {
  transition: opacity 0.4s ease;
}

.map-modal-enter-from,
.map-modal-leave-to {
  opacity: 0;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* ===== Evolution Settings Full Screen Layout ===== */
.evolution-settings-screen {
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
  z-index: 300;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.evo-background-layer { position: absolute; inset: 0; z-index: 0; }
.evo-bg-image { position: absolute; inset: 0; background-size: cover; background-position: center; filter: blur(8px) brightness(0.4); transform: scale(1.1); }
.evo-bg-overlay { position: absolute; inset: 0; background: rgba(15, 15, 26, 0.85); }

.evo-main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 900px;
  height: 85vh;
  display: flex;
  flex-direction: column;
  padding: 20px 20px 10px;
}

/* Header */
.evo-header-section { text-align: center; margin-bottom: 20px; flex-shrink: 0; }
.evo-header-icon {
  width: 40px; height: 40px; margin: 0 auto 8px;
  display: flex; align-items: center; justify-content: center;
  font-size: 20px; color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1); border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 50%; box-shadow: 0 0 10px var(--gold-glow);
}
.evo-page-title { font-size: 24px; color: var(--text-primary); margin: 0 0 4px; letter-spacing: 2px; }
.evo-page-subtitle { font-size: 10px; color: var(--text-dim); letter-spacing: 3px; margin-bottom: 8px; }
.evo-title-decoration { display: flex; align-items: center; justify-content: center; gap: 10px; }
.evo-deco-line { width: 40px; height: 1px; background: linear-gradient(90deg, transparent, var(--gold-primary)); }
.evo-deco-line:last-child { background: linear-gradient(90deg, var(--gold-primary), transparent); }
.evo-deco-diamond { width: 6px; height: 6px; background: var(--gold-primary); transform: rotate(45deg); box-shadow: 0 0 8px var(--gold-glow); }

/* Container */
.evo-settings-container {
  display: grid; grid-template-columns: 280px 1fr; gap: 20px;
  flex: 1; min-height: 0; margin-bottom: 20px;
}

.evo-settings-card {
  position: relative; background: var(--glass-bg); border-radius: 12px;
  backdrop-filter: blur(10px); display: flex; flex-direction: column;
  overflow: hidden; border: 1px solid var(--glass-border);
}

.evo-card-border {
  position: absolute; inset: 0; border: 1px solid rgba(212, 168, 83, 0.15);
  border-radius: 12px; pointer-events: none; z-index: 2;
}

.evo-card-frame { position: absolute; inset: 6px; pointer-events: none; opacity: 0.3; }
.evo-frame-corner { position: absolute; width: 10px; height: 10px; }
.evo-frame-corner::before, .evo-frame-corner::after { content: ''; position: absolute; background: var(--gold-primary); }
.evo-corner-tl { top: 0; left: 0; }
.evo-corner-tl::before { width: 10px; height: 1px; top: 0; left: 0; }
.evo-corner-tl::after { width: 1px; height: 10px; top: 0; left: 0; }
.evo-corner-tr { top: 0; right: 0; }
.evo-corner-tr::before { width: 10px; height: 1px; top: 0; right: 0; }
.evo-corner-tr::after { width: 1px; height: 10px; top: 0; right: 0; }
.evo-corner-bl { bottom: 0; left: 0; }
.evo-corner-bl::before { width: 10px; height: 1px; bottom: 0; left: 0; }
.evo-corner-bl::after { width: 1px; height: 10px; bottom: 0; left: 0; }
.evo-corner-br { bottom: 0; right: 0; }
.evo-corner-br::before { width: 10px; height: 1px; bottom: 0; right: 0; }
.evo-corner-br::after { width: 1px; height: 10px; bottom: 0; right: 0; }

.evo-section-header {
  display: flex; align-items: center; gap: 10px; padding: 15px;
  border-bottom: 1px solid rgba(255,255,255,0.05);
}
.evo-section-header .evo-header-actions { margin-left: auto; }
.evo-section-icon { width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; color: var(--gold-primary); }
.evo-section-title { font-size: 14px; font-weight: 500; color: var(--text-primary); }
.evo-section-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;
}
.evo-inline-detail-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(212, 168, 83, 0.28);
  background: rgba(212, 168, 83, 0.08);
  color: var(--gold-light);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}
.evo-inline-detail-btn:hover {
  background: rgba(212, 168, 83, 0.18);
  border-color: rgba(212, 168, 83, 0.55);
  box-shadow: 0 0 12px rgba(212, 168, 83, 0.14);
}
.evo-section-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;
}
.evo-inline-detail-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(212, 168, 83, 0.28);
  background: rgba(212, 168, 83, 0.08);
  color: var(--gold-light);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}
.evo-inline-detail-btn:hover {
  background: rgba(212, 168, 83, 0.18);
  border-color: rgba(212, 168, 83, 0.55);
  box-shadow: 0 0 12px rgba(212, 168, 83, 0.14);
}

/* Left Control */
.evo-control-content { padding: 20px; flex: 1; display: flex; flex-direction: column; overflow-y: auto; }
.evo-toggle-group { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.evo-toggle-info { display: flex; flex-direction: column; gap: 4px; }
.evo-toggle-title { font-size: 14px; color: var(--text-primary); }
.evo-toggle-desc { font-size: 11px; color: var(--text-dim); }

.evo-toggle-btn {
  width: 44px; height: 24px; background: rgba(255,255,255,0.1);
  border-radius: 12px; position: relative; cursor: pointer; border: none; transition: all 0.3s;
}
.evo-toggle-btn.active { background: var(--gold-primary); }
.evo-toggle-thumb {
  width: 18px; height: 18px; background: #fff; border-radius: 50%;
  position: absolute; top: 3px; left: 3px; transition: all 0.3s;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}
.evo-toggle-btn.active .evo-toggle-thumb { left: 23px; }

.evo-divider { height: 1px; background: rgba(255,255,255,0.05); margin: 20px 0; }

/* Nav Menu */
.evo-nav-menu { display: flex; flex-direction: column; gap: 8px; }
.evo-nav-menu.disabled { opacity: 0.5; pointer-events: none; }
.evo-nav-item-btn {
  display: flex; align-items: center; gap: 12px; padding: 12px 15px;
  background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 8px; color: var(--text-secondary); cursor: pointer;
  transition: all 0.2s; text-align: left; font-size: 14px;
}
.evo-nav-item-btn:hover { background: rgba(255, 255, 255, 0.08); color: var(--text-primary); transform: translateX(2px); }
.evo-nav-item-btn.active {
  background: rgba(212, 168, 83, 0.15); border-color: var(--gold-primary);
  color: var(--gold-light); box-shadow: 0 0 15px rgba(212, 168, 83, 0.1);
}
.evo-nav-item-btn i:first-child { width: 20px; text-align: center; color: var(--gold-primary); opacity: 0.8; }
.evo-arrow { margin-left: auto; font-size: 10px; opacity: 0.5; transition: transform 0.2s; }
.evo-nav-item-btn.active .evo-arrow { opacity: 1; transform: translateX(2px); color: var(--gold-primary); }

/* Right Panel */
.evo-variables-list-container { flex: 1; overflow-y: auto; padding: 10px; min-height: 0; }
.evo-preset-list-view, .evo-entry-edit-view { display: flex; flex-direction: column; height: 100%; overflow: hidden; }

/* Header Actions */
.evo-header-actions { display: flex; gap: 8px; align-items: center; }
.evo-divider-v { width: 1px; height: 20px; background: rgba(255,255,255,0.1); }

.evo-text-btn {
  background: transparent; border: none; color: var(--text-dim);
  cursor: pointer; font-size: 12px; display: flex; align-items: center; gap: 4px;
  transition: color 0.2s;
}
.evo-text-btn:hover { color: var(--text-primary); }

.evo-add-btn {
  background: rgba(212, 168, 83, 0.1); border: 1px solid rgba(212, 168, 83, 0.3);
  color: var(--gold-primary); padding: 4px 10px; border-radius: 4px;
  font-size: 12px; cursor: pointer; transition: all 0.2s;
  display: flex; align-items: center; gap: 6px;
}
.evo-add-btn:hover:not(:disabled) { background: rgba(212, 168, 83, 0.2); }
.evo-add-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.evo-icon-btn {
  background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1);
  color: var(--text-secondary); width: 28px; height: 28px; border-radius: 4px;
  display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s;
}
.evo-icon-btn:hover { background: rgba(255, 255, 255, 0.1); color: var(--text-primary); }
.evo-icon-btn:disabled { opacity: 0.3; cursor: not-allowed; }
.evo-back-icon { margin-right: 10px; }

/* Preset List */
.evo-preset-list { display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px; }
.evo-preset-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 16px; background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; transition: all 0.2s;
}
.evo-preset-item:hover { background: rgba(255, 255, 255, 0.06); border-color: rgba(212, 168, 83, 0.2); }
.evo-preset-item.active {
  border-color: var(--gold-primary); background: rgba(212, 168, 83, 0.05);
  box-shadow: inset 0 0 10px rgba(212, 168, 83, 0.1);
}
.evo-preset-info { display: flex; flex-direction: column; gap: 4px; flex: 1; }
.evo-preset-name { font-size: 14px; font-weight: 500; color: var(--text-primary); cursor: text; }
.evo-name-input { width: 100%; max-width: 200px; }
.evo-preset-count { font-size: 11px; color: var(--text-dim); }
.evo-preset-actions { display: flex; align-items: center; gap: 6px; }

.evo-icon-action-btn {
  width: 32px; height: 32px; border-radius: 50%;
  border: 1px solid rgba(255,255,255,0.1); background: transparent;
  color: var(--text-dim); cursor: pointer; display: flex;
  align-items: center; justify-content: center; transition: all 0.2s;
}
.evo-icon-action-btn:hover { border-color: var(--gold-primary); color: var(--gold-primary); }
.evo-icon-action-btn:disabled { opacity: 0.3; cursor: not-allowed; }
.evo-check-btn.active { background: var(--gold-primary); color: #000; border-color: var(--gold-primary); }

/* Entry Edit */
.evo-prompt-entries-list { display: flex; flex-direction: column; gap: 8px; }
.evo-prompt-entry-item {
  background: rgba(0,0,0,0.2); border-radius: 6px; padding: 8px;
  border: 1px solid rgba(255,255,255,0.05); transition: all 0.2s;
}
.evo-prompt-entry-item:hover { background: rgba(0,0,0,0.3); border-color: rgba(255,255,255,0.1); }
.evo-prompt-entry-item.collapsed .evo-entry-header { padding-bottom: 0; }

.evo-entry-header { display: flex; align-items: center; gap: 10px; padding-bottom: 8px; }
.evo-entry-drag-handle { color: var(--text-dim); cursor: grab; padding: 4px; }
.evo-entry-title-wrapper { flex: 1; display: flex; align-items: center; gap: 8px; }
.evo-entry-icon { font-size: 12px; transition: color 0.2s ease, filter 0.2s ease; }
.evo-entry-icon.is-blue { color: #58a6ff; filter: drop-shadow(0 0 6px rgba(88, 166, 255, 0.35)); }
.evo-entry-icon.is-green { color: #7CFC6B; filter: drop-shadow(0 0 6px rgba(124, 252, 107, 0.35)); }
.evo-entry-name-input {
  background: transparent; border: none; color: var(--text-primary);
  font-size: 13px; font-weight: 500; width: 100%;
}
.evo-entry-name-input:focus { outline: none; border-bottom: 1px solid var(--gold-primary); }
.evo-entry-controls { display: flex; gap: 4px; }

.evo-entry-content-area { padding: 0; border-top: 1px dashed rgba(255,255,255,0.05); }
.evo-entry-trigger-panel {
  padding: 12px 0;
  border-bottom: 1px dashed rgba(255,255,255,0.05);
  margin-bottom: 12px;
  display: grid;
  gap: 12px;
}
.evo-entry-trigger-field { display: grid; gap: 6px; }
.evo-entry-trigger-label { color: var(--text-secondary); font-size: 12px; }
.evo-entry-trigger-select { width: 100%; }
.evo-entry-trigger-keywords { min-height: 78px; }
.evo-prompt-textarea {
  font-family: 'Consolas', monospace; font-size: 12px; line-height: 1.5;
  background: rgba(0,0,0,0.2); border: none; width: 100%; display: block;
  padding: 10px; min-height: 100px; resize: vertical;
}

/* Switch */
.evo-switch { position: relative; display: inline-block; width: 36px; height: 20px; }
.evo-switch input { opacity: 0; width: 0; height: 0; }
.evo-slider {
  position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0;
  background-color: rgba(255,255,255,0.1); transition: .4s;
}
.evo-slider:before {
  position: absolute; content: ""; height: 16px; width: 16px;
  left: 2px; bottom: 2px; background-color: white; transition: .4s;
}
.evo-switch input:checked + .evo-slider { background-color: #22c55e; }
.evo-switch input:checked + .evo-slider:before { transform: translateX(16px); }
.evo-slider.round { border-radius: 20px; }
.evo-slider.round:before { border-radius: 50%; }

/* Delete button */
.evo-delete-btn-small {
  background: transparent; border: none; color: #f87171;
  cursor: pointer; padding: 4px; opacity: 0.6; transition: all 0.2s;
}
.evo-delete-btn-small:hover { opacity: 1; background: rgba(248, 113, 113, 0.1); border-radius: 4px; }

.evo-empty-tip {
  height: 100%; display: flex; flex-direction: column; align-items: center;
  justify-content: center; color: var(--text-dim); gap: 15px; opacity: 0.5; min-height: 200px;
}

/* Var Input */
.evo-var-input {
  background: rgba(0,0,0,0.2); border: 1px solid rgba(255,255,255,0.1);
  border-radius: 4px; padding: 6px; color: var(--text-primary); font-size: 13px; transition: all 0.2s;
}
.evo-var-input:focus { border-color: var(--gold-primary); outline: none; }

/* Action Bar */
.evo-action-bar {
  margin-top: 20px; display: flex; justify-content: space-between;
  align-items: center; padding: 0 20px;
}
.evo-action-btn {
  background: transparent; border: none; padding: 10px 20px;
  font-size: 16px; cursor: pointer; display: flex; align-items: center; gap: 12px;
  transition: all 0.3s; color: var(--text-secondary); opacity: 0.8;
}
.evo-action-btn:hover { opacity: 1; color: var(--text-primary); text-shadow: 0 0 10px rgba(255,255,255,0.3); }
.evo-back-btn:hover { transform: translateX(-5px); }
.evo-next-btn { color: var(--gold-primary); font-weight: 500; }
.evo-next-btn:hover { color: var(--gold-light); text-shadow: 0 0 10px var(--gold-glow); transform: translateX(5px); }

/* Fullscreen Edit */
.evo-fullscreen-edit-overlay {
  position: fixed; inset: 0; background: rgba(0, 0, 0, 0.9);
  z-index: 400; display: flex; align-items: center; justify-content: center;
  backdrop-filter: blur(5px); animation: evo-fade-in 0.2s ease;
}
.evo-fullscreen-edit-modal {
  width: 90%; height: 90%; background: #1a1b26;
  border: 1px solid var(--gold-primary); border-radius: 8px;
  display: flex; flex-direction: column; box-shadow: 0 0 50px rgba(0,0,0,0.8);
}
.evo-fullscreen-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 15px 20px; border-bottom: 1px solid rgba(255,255,255,0.1);
  background: rgba(0,0,0,0.2);
}
.evo-fullscreen-header h3 { color: var(--gold-primary); font-size: 18px; margin: 0; }
.evo-fullscreen-body { flex: 1; padding: 0; overflow: hidden; }
.evo-fullscreen-textarea {
  width: 100%; height: 100%; background: transparent; border: none;
  padding: 20px; color: #e0e0e0; font-family: 'Consolas', monospace;
  font-size: 14px; line-height: 1.6; resize: none; outline: none;
}
.evo-fullscreen-footer {
  padding: 15px 20px; border-top: 1px solid rgba(255,255,255,0.1);
  background: rgba(0,0,0,0.2); display: flex; justify-content: flex-end;
}

.evo-variables-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.72);
  backdrop-filter: blur(4px);
  z-index: 420;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.evo-variables-modal {
  width: min(760px, 100%);
  max-height: min(80vh, 760px);
  overflow: hidden;
  border-radius: 12px;
  border: 1px solid rgba(212, 168, 83, 0.3);
  background: linear-gradient(180deg, rgba(26, 22, 18, 0.98) 0%, rgba(18, 16, 13, 0.98) 100%);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
  display: flex;
  flex-direction: column;
}

.evo-variables-modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 20px 14px;
  border-bottom: 1px solid rgba(255,255,255,0.08);
}

.evo-variables-modal-header h3 {
  margin: 0 0 6px;
  color: var(--gold-light);
  font-size: 18px;
}

.evo-variables-modal-header p {
  margin: 0;
  color: var(--text-dim);
  font-size: 12px;
  line-height: 1.6;
}

.evo-variables-modal-body {
  padding: 18px 20px 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.evo-variable-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.evo-variable-section h4 {
  margin: 0;
  color: var(--text-primary);
  font-size: 14px;
}

.evo-variable-item {
  display: grid;
  grid-template-columns: minmax(180px, 260px) 1fr;
  gap: 14px;
  align-items: flex-start;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.06);
}

.evo-variable-item code {
  color: var(--gold-light);
  font-size: 12px;
  word-break: break-all;
  background: rgba(212, 168, 83, 0.08);
  border: 1px solid rgba(212, 168, 83, 0.18);
  border-radius: 6px;
  padding: 6px 8px;
}

.evo-variable-item span {
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.6;
}

.evo-variable-note {
  padding: 12px 14px;
  border-radius: 8px;
  background: rgba(212, 168, 83, 0.08);
  border: 1px solid rgba(212, 168, 83, 0.16);
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.7;
}

/* Settings Transition */
.settings-enter-active, .settings-leave-active { transition: opacity 0.3s ease; }
.settings-enter-from, .settings-leave-to { opacity: 0; }

@keyframes evo-fade-in {
  from { opacity: 0; transform: scale(0.98); }
  to { opacity: 1; transform: scale(1); }
}

/* Responsive */
@media (max-width: 768px) {
  .evo-main-content { height: 90vh; padding: 10px; }
  .evo-settings-container {
    grid-template-columns: 1fr; display: flex; flex-direction: column; overflow-y: auto;
  }
  .evo-control-section { flex: 0 0 auto; max-height: 40vh; overflow-y: auto; }
  .evo-variables-section { flex: 1; min-height: 400px; display: flex; flex-direction: column; }
  .evo-fullscreen-edit-modal { width: 100%; height: 100%; border-radius: 0; border: none; }
  .evo-action-bar { padding: 0 10px; flex-shrink: 0; }
}
</style>