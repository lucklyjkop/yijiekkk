<template>
  <div class="race-screen">
    <!-- 背景层 -->
    <div class="background-layer">
      <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
      <div class="bg-gradient"></div>
      <div class="bg-overlay"></div>
    </div>

    <div class="main-content">
      <!-- 标题区域 -->
      <div class="header-section">
        <h2 class="page-title">{{ raceSelectionTitle }}</h2>
        <div class="title-decoration"></div>
        <p class="page-subtitle">CHOOSE YOUR RACE</p>
        
        <!-- 种族包选择器 -->
        <div class="pack-selector">
          <button class="pack-btn" @click="showPackManager = true" @mouseenter="soundManager.playHover()">
            <i class="fas fa-box-open"></i>
            <span class="pack-name">{{ currentPackName }}</span>
            <i class="fas fa-chevron-down"></i>
          </button>
        </div>
      </div>

      <!-- 属性点显示 -->
      <div class="points-display">
        <div class="points-icon">
          <i class="fas fa-star"></i>
        </div>
        <div class="points-info">
          <span class="points-label">{{ remainingPointsTitle }}</span>
          <span class="points-value" :class="{ 'low': remainingPoints < 20 }">{{ remainingPoints }}</span>
        </div>
      </div>

      <!-- 种族选项卡片 -->
      <div class="race-container">
        <!-- 内置种族 -->
        <div
          v-for="race in allRaces"
          :key="race.id"
          class="race-card"
          :class="{
            'selected': selectedRace === race.id,
            'disabled': !canSelectRace(race) && selectedRace !== race.id,
            'custom': race.isCustom
          }"
          @click="(event) => handleRaceClick(event, race)"
          @mouseenter="canSelectRace(race) && soundManager.playHover()"
        >
          <div class="card-glow"></div>
          <div class="card-border"></div>
          
          <!-- 消耗点数徽章 -->
          <div class="cost-badge" :class="{ 'free': race.cost === 0 }">
            <span v-if="race.cost === 0">免费</span>
            <span v-else>-{{ race.cost }}点</span>
          </div>

          <!-- 自定义标记 -->
          <div v-if="race.isCustom" class="custom-badge">
            <i class="fas fa-user-edit"></i>
          </div>
          
          <div class="card-content">
            <!-- 头部：图标和名称 -->
            <div class="card-header">
              <div class="race-icon">
                <i :class="race.icon"></i>
              </div>
              <div class="race-info">
                <h3 class="race-name">{{ race.name }}</h3>
                <span class="race-name-en">{{ race.nameEn }}</span>
              </div>
            </div>

            <!-- 特性标签 - 区分增益和负面（只显示前3个） -->
            <div class="race-traits">
              <span
                v-for="trait in race.traits.slice(0, 3)"
                :key="trait.name || trait"
                class="trait-tag"
                :class="getTraitClass(trait)"
              >
                <i :class="getTraitIcon(trait)"></i>
                {{ typeof trait === 'object' ? trait.name : trait }}
              </span>
              <span v-if="race.traits.length > 3" class="trait-more">
                +{{ race.traits.length - 3 }}
              </span>
            </div>

            <!-- 查看详情提示 -->
            <div class="view-detail-hint">
              <i class="fas fa-info-circle"></i>
              <span>点击查看详情</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 随机种族按钮 -->
      <div class="random-section">
        <button 
          class="random-btn"
          :class="{ 'disabled': hasUsedRandom, 'used': hasUsedRandom && randomRace }"
          @click="handleRandomRace"
          @mouseenter="!hasUsedRandom && soundManager.playHover()"
        >
          <div class="btn-bg"></div>
          <i class="fas fa-dice"></i>
          <span v-if="!hasUsedRandom">{{ randomRaceActionText }}</span>
          <span v-else-if="randomRace">已随机：{{ randomRace.name }}</span>
          <span v-else>随机机会已用</span>
        </button>
      </div>

      <!-- 底部操作栏 -->
      <div class="action-bar">
        <button class="action-btn back-btn" @click="handleBack" @mouseenter="soundManager.playHover()">
          <i class="fas fa-arrow-left"></i>
          <span>返回</span>
        </button>

        <button 
          class="action-btn next-btn" 
          :class="{ 'disabled': !selectedRace }"
          @click="handleNext"
          @mouseenter="selectedRace && soundManager.playHover()"
        >
          <span>下一步</span>
          <i class="fas fa-arrow-right"></i>
          <div class="btn-glow"></div>
        </button>
      </div>
    </div>


    <!-- 种族详情弹窗 -->
    <Transition name="detail-popup">
      <div
        v-if="showRaceDetail"
        class="race-detail-popup"
        :style="detailPopupStyle"
        @click.stop
      >
        <div class="detail-arrow" :class="detailArrowPosition"></div>
        <div class="detail-content">
          <div class="detail-header">
            <div class="detail-icon">
              <i :class="detailRace?.icon"></i>
            </div>
            <div class="detail-title">
              <h3>{{ detailRace?.name }}</h3>
              <span class="detail-name-en">{{ detailRace?.nameEn }}</span>
            </div>
            <button class="detail-close" @click="closeRaceDetail">
              <i class="fas fa-times"></i>
            </button>
          </div>
          
          <div class="detail-body">
            <!-- 种族描述 -->
            <div class="detail-section">
              <div class="section-label">
                <i class="fas fa-scroll"></i>
                <span>{{ raceDescriptionTitle }}</span>
              </div>
              <p class="section-text">{{ detailRace?.description }}</p>
            </div>

            <!-- 属性加成 -->
            <div v-if="hasStatBonuses(detailRace)" class="detail-section">
              <div class="section-label">
                <i class="fas fa-chart-bar"></i>
                <span>{{ raceFieldLabel }}属性加成</span>
              </div>
              <div class="detail-stat-bonuses">
                <div
                  v-for="(config, statKey) in statConfig"
                  :key="statKey"
                  class="detail-stat-item"
                  :class="getStatBonusClass(getRaceStatBonuses(detailRace)[statKey])"
                  v-show="getRaceStatBonuses(detailRace)[statKey] !== 0"
                >
                  <i :class="config.icon" :style="{ color: config.color }"></i>
                  <span class="stat-label">{{ config.name }}</span>
                  <span class="stat-bonus-value">
                    {{ formatStatBonus(getRaceStatBonuses(detailRace)[statKey]) }}
                  </span>
                </div>
              </div>
            </div>

            <!-- 初始数值 -->
            <div class="detail-section">
              <div class="section-label">
                <i class="fas fa-heart-pulse"></i>
                <span>初始数值</span>
              </div>
              <div class="detail-stat-bonuses">
                <div class="detail-stat-item positive">
                  <i class="fas fa-heart" style="color: #ef4444;"></i>
                  <span class="stat-label">{{ hpLabel }}</span>
                  <span class="stat-bonus-value">{{ formatBaseValue(detailRace?.baseHp || 60) }}</span>
                </div>
                <div class="detail-stat-item positive">
                  <i class="fas fa-magic" style="color: #8b5cf6;"></i>
                  <span class="stat-label">{{ mpLabel }}</span>
                  <span class="stat-bonus-value">{{ formatBaseValue(detailRace?.baseMp || 20) }}</span>
                </div>
              </div>
            </div>

            <!-- 种族效果 -->
            <div class="detail-section">
              <div class="section-label">
                <i class="fas fa-magic"></i>
                <span>{{ raceEffectTitle }}</span>
              </div>
              <p class="section-text">{{ detailRace?.effect || getRaceEffect(detailRace) }}</p>
            </div>

            <!-- 种族特性 -->
            <div class="detail-section">
              <div class="section-label">
                <i class="fas fa-tags"></i>
                <span>{{ raceTraitsTitle }}</span>
              </div>
              <div class="detail-traits">
                <div
                  v-for="trait in detailRace?.traits"
                  :key="trait.name || trait"
                  class="detail-trait-item"
                  :class="getTraitClass(trait)"
                >
                  <i :class="getTraitIcon(trait)"></i>
                  <span>{{ typeof trait === 'object' ? trait.name : trait }}</span>
                </div>
              </div>
            </div>

            <!-- 经验倍率 -->
            <div class="detail-section exp-section">
              <div class="section-label">
                <i class="fas fa-chart-line"></i>
                <span>升级难度</span>
              </div>
              <div class="exp-multiplier-display">
                <div class="exp-multiplier-bar">
                  <div class="exp-multiplier-fill" :style="{ width: getExpMultiplierWidth(detailRace) + '%' }"></div>
                  <div class="exp-multiplier-marker" :style="{ left: getExpMultiplierWidth(detailRace) + '%' }"></div>
                </div>
                <div class="exp-multiplier-labels">
                  <span class="exp-label easy">简单</span>
                  <span class="exp-label normal">普通</span>
                  <span class="exp-label hard">困难</span>
                </div>
                <div class="exp-multiplier-value">
                  <span>经验倍率: </span>
                  <strong :class="getExpMultiplierClass(detailRace)">{{ detailRace?.expMultiplier || 100 }}</strong>
                  <span class="exp-hint">（{{ getExpMultiplierHint(detailRace) }}）</span>
                </div>
              </div>
            </div>
          </div>

          <div class="detail-footer">
            <div class="detail-cost" :class="{ 'free': detailRace?.cost === 0 }">
              <span v-if="detailRace?.cost === 0">免费选择</span>
              <span v-else>消耗 {{ detailRace?.cost }} 点</span>
            </div>
            <button
              class="detail-select-btn"
              :class="{ 'disabled': !canSelectRace(detailRace) && selectedRace !== detailRace?.id }"
              @click="confirmSelectRace"
            >
              <span v-if="selectedRace === detailRace?.id">已选择</span>
              <span v-else>{{ selectRaceActionText }}</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 点击遮罩层关闭详情弹窗 -->
    <div
      v-if="showRaceDetail"
      class="detail-overlay"
      @click="closeRaceDetail"
    ></div>

    <!-- 种族包管理弹窗 -->
    <Transition name="modal-fade">
      <div v-if="showPackManager" class="pack-manager-overlay" @click.self="showPackManager = false">
        <div class="pack-manager-modal">
          <div class="modal-header">
            <h3>
              <i class="fas fa-box-open"></i>
              种族包管理
            </h3>
            <button class="modal-close" @click="showPackManager = false">
              <i class="fas fa-times"></i>
            </button>
          </div>
          
          <div class="modal-body">
            <!-- 种族包列表 -->
            <div class="pack-list">
              <div
                v-for="pack in racePacks"
                :key="pack.id"
                class="pack-item"
                :class="{ 'active': pack.id === currentPackId }"
                @click="switchPack(pack.id)"
              >
                <div class="pack-info">
                  <div class="pack-title">
                    <i :class="pack.isDefault ? 'fas fa-crown' : 'fas fa-folder'"></i>
                    <span>{{ pack.name }}</span>
                    <span v-if="pack.isDefault" class="default-badge">默认</span>
                  </div>
                  <p class="pack-desc">{{ pack.description || '暂无描述' }}</p>
                  <div class="pack-meta">
                    <span><i class="fas fa-users"></i> {{ pack.races?.length || 0 }} 个种族</span>
                  </div>
                </div>
                <div class="pack-actions">
                  <button
                    v-if="!pack.isDefault"
                    class="pack-action-btn export"
                    @click.stop="exportPack(pack)"
                    title="导出"
                  >
                    <i class="fas fa-download"></i>
                  </button>
                  <button
                    v-if="!pack.isDefault"
                    class="pack-action-btn edit"
                    @click.stop="openPackEditor(pack)"
                    title="编辑"
                  >
                    <i class="fas fa-edit"></i>
                  </button>
                  <button
                    v-if="!pack.isDefault"
                    class="pack-action-btn delete"
                    @click.stop="deletePack(pack.id)"
                    title="删除"
                  >
                    <i class="fas fa-trash"></i>
                  </button>
                </div>
                <div class="pack-check" v-if="pack.id === currentPackId">
                  <i class="fas fa-check-circle"></i>
                </div>
              </div>
            </div>
            
            <!-- 导入种族包 -->
            <div class="import-pack-section">
              <h4><i class="fas fa-file-import"></i> 导入种族包</h4>
              <div class="import-pack-form">
                <input
                  ref="importFileInput"
                  type="file"
                  accept=".json"
                  @change="handleImportFile"
                  style="display: none;"
                />
                <button class="import-pack-btn" @click="triggerImportFile">
                  <i class="fas fa-upload"></i>
                  选择文件导入
                </button>
                <span class="import-hint">支持 .json 格式的种族包文件</span>
              </div>
            </div>
            
            <!-- 创建新种族包 -->
            <div class="create-pack-section">
              <h4><i class="fas fa-plus-circle"></i> 创建新种族包</h4>
              <div class="create-pack-form">
                <input
                  v-model="newPackName"
                  type="text"
                  placeholder="种族包名称"
                  class="pack-input"
                  maxlength="20"
                />
                <input
                  v-model="newPackDescription"
                  type="text"
                  placeholder="描述（可选）"
                  class="pack-input"
                  maxlength="50"
                />
                <button class="create-pack-btn" @click="createNewPack" :disabled="!newPackName.trim()">
                  <i class="fas fa-plus"></i>
                  创建
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 种族包编辑弹窗 -->
    <Transition name="modal-fade">
      <div v-if="showPackEditor && editingPack" class="pack-editor-overlay" @click.self="showPackEditor = false">
        <div class="pack-editor-modal">
          <div class="modal-header">
            <h3>
              <i class="fas fa-edit"></i>
              编辑种族包
            </h3>
            <button class="modal-close" @click="showPackEditor = false">
              <i class="fas fa-times"></i>
            </button>
          </div>
          
          <div class="modal-body">
            <div class="editor-form">
              <label>
                <span>种族包名称</span>
                <input v-model="editingPack.name" type="text" class="pack-input" maxlength="20" />
              </label>
              <label>
                <span>描述</span>
                <input v-model="editingPack.description" type="text" class="pack-input" maxlength="50" />
              </label>
            </div>
            
            <!-- 种族列表 -->
            <div class="races-section">
              <div class="races-header">
                <h4><i class="fas fa-users"></i> 种族列表 ({{ editingPack.races?.length || 0 }})</h4>
                <div class="races-actions">
                  <button class="add-race-btn" @click="openRaceEditor()">
                    <i class="fas fa-plus"></i>
                    添加种族
                  </button>
                  <div class="ai-generate-section">
                    <input
                      v-model.number="generateCount"
                      type="number"
                      min="1"
                      max="20"
                      class="generate-count-input"
                      placeholder="数量"
                    />
                    <input
                      v-model="generateTypePrompt"
                      type="text"
                      class="generate-type-input"
                      placeholder="种族类型(可选，如：兽人、精灵变种)"
                      maxlength="50"
                    />
                    <button
                      class="ai-generate-btn"
                      @click="generateRacesWithAI"
                      :disabled="isGeneratingRaces"
                    >
                      <i :class="isGeneratingRaces ? 'fas fa-spinner fa-spin' : 'fas fa-robot'"></i>
                      {{ isGeneratingRaces ? '生成中...' : 'AI生成' }}
                    </button>
                  </div>
                </div>
              </div>
              
              <div class="races-list" v-if="editingPack.races?.length > 0">
                <div
                  v-for="race in editingPack.races"
                  :key="race.id"
                  class="race-list-item"
                >
                  <div class="race-list-icon">
                    <i :class="race.icon"></i>
                  </div>
                  <div class="race-list-info">
                    <div class="race-list-name">{{ race.name }}</div>
                    <div class="race-list-cost">消耗 {{ race.cost }} 点</div>
                  </div>
                  <div class="race-list-actions">
                    <button class="race-action-btn" @click="openRaceEditor(race)" title="编辑">
                      <i class="fas fa-edit"></i>
                    </button>
                    <button class="race-action-btn delete" @click="deleteRace(race.id)" title="删除">
                      <i class="fas fa-trash"></i>
                    </button>
                  </div>
                </div>
              </div>
              <div v-else class="races-empty">
                <i class="fas fa-inbox"></i>
                <p>暂无种族，点击上方按钮添加</p>
              </div>
            </div>
          </div>
          
          <div class="modal-footer">
            <button class="cancel-btn" @click="showPackEditor = false">取消</button>
            <button class="save-btn" @click="savePackEdit">
              <i class="fas fa-save"></i>
              保存
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 种族编辑弹窗 -->
    <Transition name="modal-fade">
      <div v-if="showRaceEditor && editingRace" class="race-editor-overlay" @click.self="showRaceEditor = false">
        <div class="race-editor-modal">
          <div class="modal-header">
            <h3>
              <i class="fas fa-user-plus"></i>
              {{ editingRace.name ? '编辑种族' : '添加种族' }}
            </h3>
            <button class="modal-close" @click="showRaceEditor = false">
              <i class="fas fa-times"></i>
            </button>
          </div>
          
          <div class="modal-body">
            <div class="race-form">
              <div class="form-row">
                <label class="form-label">
                  <span>名称 *</span>
                  <input v-model="editingRace.name" type="text" class="form-input" maxlength="10" placeholder="种族名称" />
                </label>
                <label class="form-label">
                  <span>英文名</span>
                  <input v-model="editingRace.nameEn" type="text" class="form-input" maxlength="20" placeholder="RACE NAME" />
                </label>
              </div>
              
              <div class="form-row">
                <label class="form-label">
                  <span>消耗点数</span>
                  <input v-model.number="editingRace.cost" type="number" min="0" max="100" class="form-input" />
                </label>
                <label class="form-label">
                  <span>图标</span>
                  <input v-model="editingRace.icon" type="text" class="form-input" placeholder="如: fas fa-star" />
                </label>
              </div>
              
              <div class="form-row">
                <label class="form-label">
                  <span>经验倍率</span>
                  <input v-model.number="editingRace.expMultiplier" type="number" min="50" max="200" class="form-input" placeholder="100" />
                  <small class="form-hint">70-90弱小 | 100基准 | 110-150强力（倍率越高升级越慢）</small>
                </label>
              </div>
              
              <div class="form-row">
                <label class="form-label">
                  <span>初始血量 (HP)</span>
                  <input v-model.number="editingRace.baseHp" type="number" min="25" max="150" class="form-input" placeholder="60" />
                </label>
                <label class="form-label">
                  <span>初始魔力 (MP)</span>
                  <input v-model.number="editingRace.baseMp" type="number" min="5" max="50" class="form-input" placeholder="20" />
                </label>
              </div>

              <label class="form-label">
                <span>描述 *</span>
                <textarea v-model="editingRace.description" class="form-textarea" placeholder="种族描述" rows="2"></textarea>
              </label>
              
              <label class="form-label">
                <span>种族效果</span>
                <textarea v-model="editingRace.effect" class="form-textarea" placeholder="种族效果描述" rows="2"></textarea>
              </label>
              
              <!-- 属性加成 -->
              <div class="stat-bonuses-section">
                <h4>属性加成</h4>
                <div class="stat-bonuses-grid">
                  <div v-for="(config, key) in statConfig" :key="key" class="stat-bonus-input">
                    <label>
                      <i :class="config.icon" :style="{ color: config.color }"></i>
                      {{ config.name }}
                    </label>
                    <input
                      v-model.number="editingRace.statBonuses[key]"
                      type="number"
                      min="-20"
                      max="20"
                      class="stat-input"
                    />
                  </div>
                </div>
              </div>
              
              <!-- 种族特性 -->
              <div class="traits-section">
                <h4>种族特性</h4>
                <div class="traits-list">
                  <div
                    v-for="(trait, index) in editingRace.traits"
                    :key="index"
                    class="trait-edit-item"
                    :class="trait.type"
                  >
                    <input
                      v-model="trait.name"
                      type="text"
                      class="trait-name-input"
                      placeholder="特性名称"
                      maxlength="10"
                    />
                    <select v-model="trait.type" class="trait-type-select">
                      <option value="buff">增益</option>
                      <option value="debuff">负面</option>
                      <option value="neutral">中性</option>
                    </select>
                    <button class="remove-trait-btn" @click="removeTrait(index)">
                      <i class="fas fa-times"></i>
                    </button>
                  </div>
                  <button class="add-trait-btn" @click="addTrait">
                    <i class="fas fa-plus"></i>
                    添加特性
                  </button>
                </div>
              </div>
            </div>
          </div>
          
          <div class="modal-footer">
            <button class="cancel-btn" @click="showRaceEditor = false">取消</button>
            <button class="save-btn" @click="saveRace" :disabled="!editingRace.name || !editingRace.description">
              <i class="fas fa-save"></i>
              保存种族
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 消息弹窗 -->
    <Transition name="message-popup">
      <div v-if="showMessage" class="message-popup-overlay" @click="closeMessage">
        <div class="message-popup" :class="`message-${messageType}`" @click.stop>
          <div class="message-icon">
            <i :class="messageType === 'success' ? 'fas fa-check-circle' : messageType === 'error' ? 'fas fa-exclamation-circle' : 'fas fa-info-circle'"></i>
          </div>
          <p class="message-text">{{ messageText }}</p>
          <button class="message-close" @click="closeMessage">
            <i class="fas fa-times"></i>
          </button>
        </div>
      </div>
    </Transition>

  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { soundManager } from '../utils/sound'
import { useAppStore } from '../stores/appStore'
import { useApi } from '../composables/useApi'
import {
  DLC_UI_LABEL_PATHS,
  getDlcUiLabel,
  getDlcVariableDisplayName,
  getPlayerAttributeDisplayName
} from '../utils/dlc-variable-design'
import startBg from '../assets/start_bg.jpg'

const store = useAppStore()
const { callAI } = useApi()

const props = defineProps({
  totalPoints: {
    type: Number,
    required: true
  },
  characterData: {
    type: Object,
    required: true
  },
  initialData: {
    type: Object,
    default: null
  },
  dlcVariableDesign: {
    type: [Object, Array],
    default: undefined
  }
})

const emit = defineEmits(['back', 'next'])

const fallbackDlcVariableDesign = ref(null)

const dlcVariableDesign = computed(() => {
  if (props.dlcVariableDesign !== undefined && props.dlcVariableDesign !== null) {
    return props.dlcVariableDesign
  }
  return store.config?.variableSystem?.dlcVariableDesign || fallbackDlcVariableDesign.value || null
})

const raceFieldLabel = computed(() => (
  getDlcVariableDisplayName(dlcVariableDesign.value, '/player/种族', '种族') || '种族'
))
const raceSelectionTitle = computed(() => `选择${raceFieldLabel.value}`)
const remainingPointsTitle = computed(() => getDlcUiLabel(
  dlcVariableDesign.value,
  DLC_UI_LABEL_PATHS.REMAINING_POINTS,
  '剩余属性点'
))
const raceDescriptionTitle = computed(() => (
  getDlcVariableDisplayName(dlcVariableDesign.value, '/player/种族描述', '种族描述') || '种族描述'
))
const raceEffectTitle = computed(() => (
  getDlcVariableDisplayName(dlcVariableDesign.value, '/player/种族效果', '种族效果') || '种族效果'
))
const raceTraitsTitle = computed(() => (
  getDlcVariableDisplayName(dlcVariableDesign.value, '/player/种族特性', '种族特性') || '种族特性'
))
const selectRaceActionText = computed(() => `选择此${raceFieldLabel.value}`)
const randomRaceActionText = computed(() => `随机${raceFieldLabel.value}（免费，仅一次）`)
const hpLabel = computed(() => (
  getDlcVariableDisplayName(dlcVariableDesign.value, '/player/属性/HP', 'HP') || 'HP'
))
const mpLabel = computed(() => (
  getDlcVariableDisplayName(dlcVariableDesign.value, '/player/属性/MP', 'MP') || 'MP'
))

// 使用初始值恢复之前的选择
const selectedRace = ref(props.initialData?.selectedRace || null)
const hasUsedRandom = ref(props.initialData?.hasUsedRandom || false)
const randomRace = ref(props.initialData?.randomRace || null)

// 种族详情弹窗状态
const showRaceDetail = ref(false)
const detailRace = ref(null)
const detailPopupStyle = ref({})
const detailArrowPosition = ref('top')

// 种族包管理状态
const racePacks = ref([])
const currentPackId = ref(null)
const showPackManager = ref(false)
const showPackEditor = ref(false)
const editingPack = ref(null)
const newPackName = ref('')
const newPackDescription = ref('')
const showRaceEditor = ref(false)
const editingRace = ref(null)
const isGeneratingRaces = ref(false)
const generateCount = ref(5)
const generateTypePrompt = ref('')

// 消息弹窗状态
const showMessage = ref(false)
const messageText = ref('')
const messageType = ref('info')

// 导入文件输入引用
const importFileInput = ref(null)

// 属性配置
const statMetaMap = {
  '力量': { icon: 'fas fa-fist-raised', color: '#ef4444' },
  '敏捷': { icon: 'fas fa-wind', color: '#22c55e' },
  '体质': { icon: 'fas fa-heart', color: '#ec4899' },
  '智力': { icon: 'fas fa-brain', color: '#3b82f6' },
  '魅力': { icon: 'fas fa-star', color: '#f59e0b' },
  '法力': { icon: 'fas fa-magic', color: '#8b5cf6' }
}

const statConfig = computed(() => Object.fromEntries(
  Object.entries(statMetaMap).map(([key, meta]) => ([
    key,
    {
      ...meta,
      name: getPlayerAttributeDisplayName(dlcVariableDesign.value, key, key)
    }
  ]))
))

// 默认种族数据库（异界转生录种族包）- 包含原有8个种族 + 新增5个种族
const defaultRaceDatabase = [
  // 原有8个种族
  {
    id: 'human',
    name: '人类',
    nameEn: 'HUMAN',
    icon: 'fas fa-user',
    cost: 0,
    description: '最常见的种族，适应力强，潜力无限。',
    effect: '人类在所有技能检定中获得+1加成，且学习新技能时所需时间减少20%。',
    traits: [
      { name: '全能', type: 'buff' },
      { name: '适应力', type: 'buff' },
      { name: '社交', type: 'buff' }
    ],
    statBonuses: {
      '力量': -3,
      '敏捷': 0,
      '体质': 0,
      '智力': 2,
      '魅力': 0,
      '法力': 0
    },
    expMultiplier: 100 // 人类 - 基准倍率
    , baseHp: 60,
    baseMp: 20
  },
  {
    id: 'elf',
    name: '精灵',
    nameEn: 'ELF',
    icon: 'fas fa-leaf',
    cost: 15,
    description: '优雅的长耳种族，擅长魔法与弓箭。',
    effect: '精灵拥有天生的魔法亲和力，施法消耗减少15%，且在森林环境中获得隐蔽优势。',
    traits: [
      { name: '长寿', type: 'buff' },
      { name: '魔力亲和', type: 'buff' },
      { name: '敏捷', type: 'buff' },
      { name: '体质脆弱', type: 'debuff' }
    ],
    statBonuses: {
      '力量': -2,
      '敏捷': 4,
      '体质': -3,
      '智力': 2,
      '魅力': 1,
      '法力': 3
    },
    expMultiplier: 120 // 精灵 - 较强种族，升级较慢
    , baseHp: 45,
    baseMp: 45
  },
  {
    id: 'dwarf',
    name: '矮人',
    nameEn: 'DWARF',
    icon: 'fas fa-hammer',
    cost: 10,
    description: '矮壮坚韧的工匠种族，精于锻造。',
    effect: '矮人的体质提供+2生命值加成，且锻造和采矿相关检定获得+3加成。',
    traits: [
      { name: '坚韧', type: 'buff' },
      { name: '锻造', type: 'buff' },
      { name: '抗毒', type: 'buff' },
      { name: '移动缓慢', type: 'debuff' }
    ],
    statBonuses: {
      '力量': 2,
      '敏捷': -3,
      '体质': 4,
      '智力': 0,
      '魅力': -1,
      '法力': 0
    },
    expMultiplier: 110 // 矮人 - 中等强度
    , baseHp: 90,
    baseMp: 10
  },
  {
    id: 'orc',
    name: '兽人',
    nameEn: 'ORC',
    icon: 'fas fa-fist-raised',
    cost: 10,
    description: '强壮好战的种族，崇尚力量与荣誉。',
    effect: '兽人的战斗本能使其近战攻击伤害+2，且在生命值低于30%时获得狂暴状态。',
    traits: [
      { name: '力量', type: 'buff' },
      { name: '耐力', type: 'buff' },
      { name: '战斗本能', type: 'buff' },
      { name: '智力低下', type: 'debuff' }
    ],
    statBonuses: {
      '力量': 5,
      '敏捷': 0,
      '体质': 3,
      '智力': -4,
      '魅力': -2,
      '法力': 0
    },
    expMultiplier: 90 // 兽人 - 较弱智力，升级较快
    , baseHp: 100,
    baseMp: 5
  },
  {
    id: 'demon',
    name: '魔族',
    nameEn: 'DEMON',
    icon: 'fas fa-fire',
    cost: 25,
    description: '来自深渊的种族，拥有强大的暗黑力量。',
    effect: '魔族可以使用暗黑魔法，在黑暗中获得夜视能力，但在圣光下受到额外伤害。',
    traits: [
      { name: '暗黑魔法', type: 'buff' },
      { name: '夜视', type: 'buff' },
      { name: '恐惧光环', type: 'buff' },
      { name: '惧怕圣光', type: 'debuff' },
      { name: '被歧视', type: 'debuff' }
    ],
    statBonuses: {
      '力量': 2,
      '敏捷': 0,
      '体质': 0,
      '智力': 3,
      '魅力': -4,
      '法力': 5
    },
    expMultiplier: 130 // 魔族 - 强力种族，升级较慢
    , baseHp: 70,
    baseMp: 50
  },
  {
    id: 'angel',
    name: '天使',
    nameEn: 'ANGEL',
    icon: 'fas fa-feather-alt',
    cost: 30,
    description: '神圣的天界使者，掌握治愈与光明之力。',
    effect: '天使拥有飞行能力和治愈之力，可以治愈自身和队友，但无法说出谎言。',
    traits: [
      { name: '圣光', type: 'buff' },
      { name: '飞行', type: 'buff' },
      { name: '治愈', type: 'buff' },
      { name: '无法说谎', type: 'debuff' }
    ],
    statBonuses: {
      '力量': -2,
      '敏捷': 1,
      '体质': 0,
      '智力': 2,
      '魅力': 5,
      '法力': 4
    },
    expMultiplier: 140 // 天使 - 强力种族，升级慢
    , baseHp: 65,
    baseMp: 40
  },
  {
    id: 'dragonborn',
    name: '龙裔',
    nameEn: 'DRAGONBORN',
    icon: 'fas fa-dragon',
    cost: 35,
    description: '拥有龙血的古老种族，可以喷吐龙息。',
    effect: '龙裔每日可释放一次龙息攻击，拥有天生的龙鳞护甲，但需要更长的休息时间。',
    traits: [
      { name: '龙息', type: 'buff' },
      { name: '龙鳞', type: 'buff' },
      { name: '威压', type: 'buff' },
      { name: '嗜睡', type: 'debuff' }
    ],
    statBonuses: {
      '力量': 4,
      '敏捷': -2,
      '体质': 3,
      '智力': 0,
      '魅力': 2,
      '法力': 2
    },
    expMultiplier: 150 // 龙裔 - 最强种族之一，升级最慢
    , baseHp: 120,
    baseMp: 15
  },
  {
    id: 'beastkin',
    name: '兽人族',
    nameEn: 'BEASTKIN',
    icon: 'fas fa-paw',
    cost: 12,
    description: '拥有兽类特征的种族，感官敏锐。',
    effect: '兽人族拥有敏锐的感官，追踪和感知检定+3，但在情绪激动时可能失控。',
    traits: [
      { name: '敏锐感官', type: 'buff' },
      { name: '野性本能', type: 'buff' },
      { name: '速度', type: 'buff' },
      { name: '容易暴怒', type: 'debuff' }
    ],
    statBonuses: {
      '力量': 2,
      '敏捷': 4,
      '体质': 1,
      '智力': -2,
      '魅力': -1,
      '法力': 0
    },
    expMultiplier: 95 // 兽人族 - 中等偏弱
    , baseHp: 80,
    baseMp: 10
  },
  // 新增5个种族
  {
    id: 'goblin',
    name: '哥布林',
    nameEn: 'GOBLIN',
    icon: 'fas fa-mask',
    cost: 5,
    description: '狡猾的小型绿皮种族，擅长偷窃和陷阱制作。',
    effect: '哥布林拥有天生的偷窃能力，潜行和开锁检定+3，但因体型较小，力量较弱。',
    traits: [
      { name: '狡猾', type: 'buff' },
      { name: '潜行', type: 'buff' },
      { name: '陷阱专家', type: 'buff' },
      { name: '体型弱小', type: 'debuff' },
      { name: '贪婪', type: 'debuff' }
    ],
    statBonuses: {
      '力量': -4,
      '敏捷': 5,
      '体质': -2,
      '智力': 2,
      '魅力': -3,
      '法力': 0
    },
    expMultiplier: 70 // 哥布林 - 弱小种族，升级很快
    , baseHp: 30,
    baseMp: 5
  },
  {
    id: 'undead',
    name: '亡灵',
    nameEn: 'UNDEAD',
    icon: 'fas fa-skull',
    cost: 20,
    description: '死而复生的存在，不需要进食和睡眠。',
    effect: '亡灵不受毒素和疾病影响，不需要呼吸和睡眠，但神圣魔法会造成双倍伤害。',
    traits: [
      { name: '不死', type: 'buff' },
      { name: '无需进食', type: 'buff' },
      { name: '毒素免疫', type: 'buff' },
      { name: '惧怕圣光', type: 'debuff' },
      { name: '被厌恶', type: 'debuff' }
    ],
    statBonuses: {
      '力量': 2,
      '敏捷': -1,
      '体质': 5,
      '智力': 1,
      '魅力': -6,
      '法力': 2
    },
    expMultiplier: 115 // 亡灵 - 中等强度
    , baseHp: 85,
    baseMp: 20
  },
  {
    id: 'fairy',
    name: '妖精',
    nameEn: 'FAIRY',
    icon: 'fas fa-spa',
    cost: 18,
    description: '来自精灵森林的微型种族，拥有自然魔法。',
    effect: '妖精可以飞行，与动植物沟通，自然魔法威力+20%，但身体极为脆弱。',
    traits: [
      { name: '飞行', type: 'buff' },
      { name: '自然亲和', type: 'buff' },
      { name: '魔法天赋', type: 'buff' },
      { name: '极度脆弱', type: 'debuff' },
      { name: '惧铁', type: 'debuff' }
    ],
    statBonuses: {
      '力量': -6,
      '敏捷': 6,
      '体质': -4,
      '智力': 4,
      '魅力': 4,
      '法力': 6
    },
    expMultiplier: 80 // 妖精 - 身体脆弱，升级较快
    , baseHp: 25,
    baseMp: 50
  },
  {
    id: 'vampire',
    name: '吸血鬼',
    nameEn: 'VAMPIRE',
    icon: 'fas fa-tint',
    cost: 28,
    description: '永生的夜之贵族，以鲜血为食。',
    effect: '吸血鬼在夜间能力大幅提升，可以通过吸血恢复生命，但阳光和圣物会造成伤害。',
    traits: [
      { name: '永生', type: 'buff' },
      { name: '夜视', type: 'buff' },
      { name: '魅惑', type: 'buff' },
      { name: '吸血恢复', type: 'buff' },
      { name: '惧怕阳光', type: 'debuff' },
      { name: '嗜血', type: 'debuff' }
    ],
    statBonuses: {
      '力量': 4,
      '敏捷': 4,
      '体质': 2,
      '智力': 2,
      '魅力': 3,
      '法力': 2
    },
    expMultiplier: 145 // 吸血鬼 - 强力种族，升级慢
    , baseHp: 90,
    baseMp: 30
  },
  {
    id: 'slime',
    name: '史莱姆',
    nameEn: 'SLIME',
    icon: 'fas fa-circle',
    cost: 8,
    description: '由魔力凝聚而成的胶状生物，可以改变形态。',
    effect: '史莱姆可以自由变形，物理攻击效果减半，可以吞噬小型物品，但惧怕火焰和冰冻。',
    traits: [
      { name: '变形', type: 'buff' },
      { name: '物理抗性', type: 'buff' },
      { name: '吞噬', type: 'buff' },
      { name: '惧怕极端温度', type: 'debuff' },
      { name: '无法使用装备', type: 'debuff' }
    ],
    statBonuses: {
      '力量': -2,
      '敏捷': 3,
      '体质': 6,
      '智力': -3,
      '魅力': -4,
      '法力': 4
    },
    expMultiplier: 75 // 史莱姆 - 弱小种族，升级快
    , baseHp: 50,
    baseMp: 20
  },
  {
    id: 'yuri',
    name: '百合',
    nameEn: 'YURI',
    icon: 'fas fa-venus',
    cost: 10,
    description: '这是人类的亚种，百合种族中的癖好为百合，并且种族中全是女性',
    effect: '百合种族全是女性，对同性具有更高的吸引力，在与女性交互时更容易获得好感。',
    traits: [
      { name: '纯女性', type: 'neutral' },
      { name: '同性吸引', type: 'buff' },
      { name: '魅惑', type: 'buff' }
    ],
    statBonuses: {
      '力量': -2,
      '敏捷': 1,
      '体质': -1,
      '智力': 1,
      '魅力': 4,
      '法力': 1
    },
    expMultiplier: 100,
    baseHp: 55,
    baseMp: 25
  }
]

// 当前使用的种族数据库
const raceDatabase = ref([...defaultRaceDatabase])

// 默认种族包ID
const DEFAULT_PACK_ID = 'default_race_pack'

// 初始化种族包
onMounted(async () => {
  if (!props.dlcVariableDesign && !store.config?.variableSystem?.dlcVariableDesign) {
    try {
      const activeDlcPack = await store.getActiveDlcPack()
      fallbackDlcVariableDesign.value = activeDlcPack?.data?.variableDesign || null
    } catch (error) {
      console.warn('[RaceSelection] 读取当前激活 DLC 的变量设计失败:', error)
      fallbackDlcVariableDesign.value = null
    }
  }

  await loadRacePacks()
})

// 加载种族包列表
async function loadRacePacks() {
  try {
    // 直接使用 db 模块，避免 store 方法可能的缓存问题
    const { db } = await import('../utils/db')
    let packs = await db.getAllRacePacks()
    
    // 确保 packs 是数组
    if (!Array.isArray(packs)) {
      packs = []
    }
    
    // 如果没有默认包，创建一个；如果有，更新为最新版本
    const defaultPackIndex = packs.findIndex(p => p.id === DEFAULT_PACK_ID)
    const latestDefaultPack = {
      id: DEFAULT_PACK_ID,
      name: '异界转生录种族包',
      description: '游戏内置的默认种族包，包含14个精心设计的种族',
      isDefault: true,
      createdAt: Date.now(),
      races: JSON.parse(JSON.stringify(defaultRaceDatabase))
    }
    
    if (defaultPackIndex === -1) {
      // 没有默认包，创建新的
      await db.saveRacePack(JSON.parse(JSON.stringify(latestDefaultPack)))
      packs.unshift(latestDefaultPack)
      console.log('[RaceSelection] 创建默认种族包:', latestDefaultPack.name, '包含', latestDefaultPack.races.length, '个种族')
    } else {
      // 默认包已存在，更新为最新版本（确保包含最新的种族数据和属性）
      packs[defaultPackIndex] = latestDefaultPack
      await db.saveRacePack(JSON.parse(JSON.stringify(latestDefaultPack)))
      console.log('[RaceSelection] 更新默认种族包到最新版本')
    }
    
    // 确保默认种族包在列表最前面
    packs.sort((a, b) => {
      if (a.isDefault) return -1
      if (b.isDefault) return 1
      return (b.createdAt || 0) - (a.createdAt || 0)
    })
    
    racePacks.value = packs
    console.log('[RaceSelection] 加载种族包列表:', packs.length, '个种族包')
    
    // 获取当前选中的种族包
    const savedPackId = await db.getGlobal('currentRacePackId')
    if (savedPackId && packs.some(p => p.id === savedPackId)) {
      currentPackId.value = savedPackId
    } else {
      currentPackId.value = DEFAULT_PACK_ID
      await db.putGlobal('currentRacePackId', DEFAULT_PACK_ID)
    }
    
    // 加载当前种族包的种族
    await loadCurrentPack()
  } catch (e) {
    console.error('[RaceSelection] 加载种族包失败:', e)
    // 出错时使用默认数据
    racePacks.value = [{
      id: DEFAULT_PACK_ID,
      name: '异界转生录种族包',
      description: '游戏内置的默认种族包，包含14个精心设计的种族',
      isDefault: true,
      createdAt: Date.now(),
      races: JSON.parse(JSON.stringify(defaultRaceDatabase))
    }]
    currentPackId.value = DEFAULT_PACK_ID
    raceDatabase.value = [...defaultRaceDatabase]
  }
}

// 加载当前种族包
async function loadCurrentPack() {
  const pack = racePacks.value.find(p => p.id === currentPackId.value)
  if (pack) {
    raceDatabase.value = pack.races || []
  } else {
    raceDatabase.value = [...defaultRaceDatabase]
  }
}

// 切换种族包
async function switchPack(packId) {
  currentPackId.value = packId
  const { db } = await import('../utils/db')
  await db.putGlobal('currentRacePackId', packId)
  await loadCurrentPack()
  
  // 清空当前选择
  selectedRace.value = null
  randomRace.value = null
  hasUsedRandom.value = false
  
  soundManager.playClick()
  showPackManager.value = false
}

async function openPackManagerForAgent() {
  showPackManager.value = true
  showPackEditor.value = false
  return '已打开种族选择页的种族包管理弹窗。'
}

async function openPackEditorForAgent(payload = {}) {
  const text = String(payload?.packId || payload?.id || payload?.packName || payload?.name || '').trim().toLowerCase()
  const targetPack = text
    ? racePacks.value.find((pack) => (
        String(pack?.id || '').trim().toLowerCase() === text ||
        String(pack?.name || '').trim().toLowerCase() === text
      )) || null
    : null

  if (targetPack) {
    editingPack.value = JSON.parse(JSON.stringify(targetPack))
    newPackName.value = ''
    newPackDescription.value = ''
  } else {
    editingPack.value = null
    newPackName.value = String(payload?.packName || payload?.name || '').trim()
    newPackDescription.value = String(payload?.description || '').trim()
  }

  showPackEditor.value = true
  showPackManager.value = false

  return targetPack
    ? `已打开种族包编辑器「${targetPack.name || targetPack.id || '未命名种族包'}」。`
    : '已打开新建种族包编辑器。'
}

// 创建新种族包
async function createNewPack() {
  if (!newPackName.value.trim()) {
    soundManager.playError()
    return
  }
  
  const newPack = {
    id: store.generateId(),
    name: newPackName.value.trim(),
    description: newPackDescription.value.trim(),
    isDefault: false,
    createdAt: Date.now(),
    races: []
  }
  
  // 直接使用 db 模块保存，避免 store 方法可能的缓存问题
  try {
    const { db } = await import('../utils/db')
    await db.saveRacePack(JSON.parse(JSON.stringify(newPack)))
  } catch (e) {
    console.error('保存种族包失败:', e)
    soundManager.playError()
    showMessagePopup('创建种族包失败: ' + e.message, 'error')
    return
  }
  
  racePacks.value.push(newPack)
  
  newPackName.value = ''
  newPackDescription.value = ''
  
  soundManager.playConfirm()
  
  // 自动打开编辑
  openPackEditor(newPack)
}

// 删除种族包
async function deletePack(packId) {
  const pack = racePacks.value.find(p => p.id === packId)
  if (!pack || pack.isDefault) {
    soundManager.playError()
    return
  }
  
  const { db } = await import('../utils/db')
  await db.deleteRacePack(packId)
  racePacks.value = racePacks.value.filter(p => p.id !== packId)
  
  // 如果删除的是当前包，切换到默认包
  if (currentPackId.value === packId) {
    await switchPack(DEFAULT_PACK_ID)
  }
  
  soundManager.playClick()
}

// 导出种族包
function exportPack(pack) {
  if (pack.isDefault) {
    soundManager.playError()
    showMessagePopup('默认种族包不可导出', 'error')
    return
  }
  
  try {
    const exportData = {
      name: pack.name,
      description: pack.description || '',
      races: pack.races || [],
      exportedAt: new Date().toISOString(),
      version: '1.0'
    }
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `种族包_${pack.name}_${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    soundManager.playSuccess()
    showMessagePopup(`种族包"${pack.name}"导出成功！`, 'success')
  } catch (e) {
    console.error('导出种族包失败:', e)
    soundManager.playError()
    showMessagePopup('导出失败: ' + e.message, 'error')
  }
}

// 触发导入文件选择
function triggerImportFile() {
  importFileInput.value?.click()
}

// 处理导入文件
async function handleImportFile(event) {
  const file = event.target.files?.[0]
  if (!file) return
  
  try {
    const text = await file.text()
    const importData = JSON.parse(text)
    
    if (!importData.name || !Array.isArray(importData.races)) {
      throw new Error('无效的种族包格式：缺少必要字段')
    }
    
    const existingPack = racePacks.value.find(p => p.name === importData.name)
    let finalName = importData.name
    if (existingPack) {
      finalName = `${importData.name}_导入_${Date.now().toString(36)}`
    }
    
    const generateId = () => 'id_' + Math.random().toString(36).substr(2, 9)
    
    const newPack = {
      id: generateId(),
      name: finalName,
      description: importData.description || '',
      isDefault: false,
      createdAt: Date.now(),
      races: importData.races.map(race => ({
        ...race,
        id: generateId()
      }))
    }
    
    const { db } = await import('../utils/db')
    await db.saveRacePack(JSON.parse(JSON.stringify(newPack)))
    racePacks.value.push(newPack)
    
    soundManager.playSuccess()
    showMessagePopup(`成功导入种族包"${finalName}"，包含 ${newPack.races.length} 个种族！`, 'success')
    
    event.target.value = ''
    
  } catch (e) {
    console.error('导入种族包失败:', e)
    soundManager.playError()
    showMessagePopup('导入失败: ' + e.message, 'error')
    event.target.value = ''
  }
}

// 打开种族包编辑器
function openPackEditor(pack = null) {
  if (pack) {
    editingPack.value = JSON.parse(JSON.stringify(pack))
  } else {
    editingPack.value = null
    newPackName.value = ''
    newPackDescription.value = ''
  }
  showPackEditor.value = true
  showPackManager.value = false
}

// 保存种族包编辑
async function savePackEdit() {
  if (editingPack.value) {
    const { db } = await import('../utils/db')
    await db.saveRacePack(JSON.parse(JSON.stringify(editingPack.value)))
    const index = racePacks.value.findIndex(p => p.id === editingPack.value.id)
    if (index !== -1) {
      racePacks.value[index] = { ...editingPack.value }
    }
    if (currentPackId.value === editingPack.value.id) {
      await loadCurrentPack()
    }
    soundManager.playConfirm()
  }
  showPackEditor.value = false
  editingPack.value = null
}

// 打开种族编辑器
function openRaceEditor(race = null) {
  const generateId = () => 'id_' + Math.random().toString(36).substr(2, 9)
  
  if (race) {
    editingRace.value = JSON.parse(JSON.stringify(race))
  } else {
    editingRace.value = {
      id: generateId(),
      name: '',
      nameEn: '',
      icon: 'fas fa-user',
      cost: 10,
      description: '',
      effect: '',
      traits: [],
      statBonuses: {
        '力量': 0,
        '敏捷': 0,
        '体质': 0,
        '智力': 0,
        '魅力': 0,
        '法力': 0
      },
      expMultiplier: 100, // 默认经验倍率
      baseHp: 60,
      baseMp: 20,
      isCustom: true
    }
  }
  showRaceEditor.value = true
}

// 保存种族
async function saveRace() {
  if (!editingRace.value || !editingRace.value.name.trim()) {
    soundManager.playError()
    return
  }
  
  if (!editingPack.value) {
    soundManager.playError()
    return
  }
  
  const raceIndex = editingPack.value.races.findIndex(r => r.id === editingRace.value.id)
  if (raceIndex !== -1) {
    editingPack.value.races[raceIndex] = { ...editingRace.value }
  } else {
    editingPack.value.races.push({ ...editingRace.value })
  }
  
  showRaceEditor.value = false
  editingRace.value = null
  soundManager.playConfirm()
}

// 删除种族
function deleteRace(raceId) {
  if (!editingPack.value) return
  
  editingPack.value.races = editingPack.value.races.filter(r => r.id !== raceId)
  soundManager.playClick()
}

// 添加特性
function addTrait() {
  if (!editingRace.value) return
  editingRace.value.traits.push({ name: '', type: 'neutral' })
}

// 删除特性
function removeTrait(index) {
  if (!editingRace.value) return
  editingRace.value.traits.splice(index, 1)
}

// AI生成种族
async function generateRacesWithAI() {
  if (isGeneratingRaces.value) return
  
  // 使用新的currentApiConfig计算属性获取当前API配置
  const apiConfig = store.currentApiConfig
  if (!apiConfig.key) {
    soundManager.playError()
    showMessagePopup('请先在设置中配置API密钥', 'error')
    return
  }
  
  soundManager.playClick()
  isGeneratingRaces.value = true
  
  try {
    const count = Math.min(Math.max(1, generateCount.value), 20)
    
    const typeHint = generateTypePrompt.value.trim()
      ? `\n\n特别要求：请围绕"${generateTypePrompt.value.trim()}"这个主题来设计种族，种族的特性和描述都应该与此主题相关。`
      : ''
    
    const prompt = `你是一个异世界转生游戏的种族设计师。请为游戏设计${count}个独特的可选种族。

种族消耗点数范围：0-40（越强大消耗越高）

六大属性：力量、敏捷、体质、智力、魅力、法力

初始HP/MP：HP范围25-150，MP范围5-50

种族特性类型：buff（增益/绿色）、debuff（负面/红色）、neutral（中性/紫色）

请返回一个JSON数组，每个种族包含：
- name: 种族名称（中文，2-6个字）
- nameEn: 英文名称（大写，如 HUMAN）
- icon: FontAwesome图标类名（如 fas fa-star）
- cost: 消耗点数（0-40的整数，根据强度平衡）
- description: 种族描述（中文，30-50字）
- effect: 种族效果（中文，描述具体的游戏效果，30-80字）
- traits: 特性数组，每个包含 name（特性名，2-4字）和 type（buff/debuff/neutral）
- statBonuses: 属性加成对象，每个属性-10到+10的整数（强属性应有弱属性平衡）
- expMultiplier: 经验倍率（70-150的整数，强力种族倍率高升级慢，弱小种族倍率低升级快，人类基准为100）
- baseHp: 初始HP（25-150的整数）
- baseMp: 初始MP（5-50的整数）

设计要求：
1. 种族要有独特的背景和特色
2. 属性加成要平衡，强项和弱项相对应
3. 特性要有2-4个增益和1-2个负面效果
4. cost要根据整体强度合理设定
5. expMultiplier要与种族强度对应：弱小种族70-90，普通种族95-110，强力种族115-150${typeHint}

只返回JSON数组，不要其他内容。`

    const callConfig = {
      ...apiConfig,
      skipPromptBuild: true,
      temperature: apiConfig.temperature !== undefined ? apiConfig.temperature : 0.7
    }
    
    const messages = [
      { role: 'system', content: '你是一个专业的游戏设计师，擅长设计有创意的种族系统。请只返回JSON数组，不要任何其他内容。' },
      { role: 'user', content: prompt }
    ]
    
    const response = await callAI(callConfig, messages)
    const content = response.content || ''
    await processGeneratedRaces(content, count)
    
  } catch (e) {
    console.error('AI生成种族失败:', e)
    soundManager.playError()
    showMessagePopup(`生成失败: ${e.message}`, 'error')
  } finally {
    isGeneratingRaces.value = false
  }
}

// 处理生成的种族内容
async function processGeneratedRaces(content, expectedCount) {
  if (!content) {
    throw new Error('API返回内容为空')
  }
  
  const jsonMatch = content.match(/\[[\s\S]*\]/)
  if (!jsonMatch) {
    throw new Error('无法解析种族数据')
  }
  
  const generatedRaces = JSON.parse(jsonMatch[0])
  const generateId = () => 'id_' + Math.random().toString(36).substr(2, 9)
  
  if (editingPack.value) {
    for (const race of generatedRaces) {
      race.id = generateId()
      race.isCustom = true
      if (!race.statBonuses) {
        race.statBonuses = { '力量': 0, '敏捷': 0, '体质': 0, '智力': 0, '魅力': 0, '法力': 0 }
      }
      // 确保有经验倍率，默认根据cost估算
      if (!race.expMultiplier) {
        // 根据消耗点数估算经验倍率：cost越高种族越强，经验倍率越高
        race.expMultiplier = Math.min(150, Math.max(70, 100 + Math.floor((race.cost || 0) * 1.5)))
      }
      if (!race.baseHp) race.baseHp = 60
      if (!race.baseMp) race.baseMp = 20
      editingPack.value.races.push(race)
    }
    
    soundManager.playSuccess()
    showMessagePopup(`成功生成 ${generatedRaces.length} 个种族！`, 'success')
  }
}

// 显示消息弹窗
function showMessagePopup(text, type = 'info') {
  messageText.value = text
  messageType.value = type
  showMessage.value = true
}

// 关闭消息弹窗
function closeMessage() {
  showMessage.value = false
  messageText.value = ''
}

// 获取当前种族包名称
const currentPackName = computed(() => {
  const pack = racePacks.value.find(p => p.id === currentPackId.value)
  return pack?.name || '未选择'
})

// 合并内置种族和自定义种族
const allRaces = computed(() => {
  return raceDatabase.value
})

const selectedRaceData = computed(() => {
  return allRaces.value.find(r => r.id === selectedRace.value)
})

const remainingPoints = computed(() => {
  if (!selectedRace.value) return props.totalPoints
  const race = allRaces.value.find(r => r.id === selectedRace.value)
  if (randomRace.value && randomRace.value.id === selectedRace.value) {
    return props.totalPoints
  }
  return props.totalPoints - (race ? race.cost : 0)
})

// 获取特性的样式类
function getTraitClass(trait) {
  if (typeof trait === 'string') return 'neutral'
  return trait.type || 'neutral'
}

// 获取特性图标
function getTraitIcon(trait) {
  if (typeof trait === 'string') return 'fas fa-circle'
  switch (trait.type) {
    case 'buff': return 'fas fa-plus'
    case 'debuff': return 'fas fa-minus'
    default: return 'fas fa-circle'
  }
}

function canSelectRace(race) {
  if (randomRace.value && randomRace.value.id === race.id) {
    return true
  }
  return race.cost <= props.totalPoints
}

function selectRace(race) {
  if (!canSelectRace(race) && selectedRace.value !== race.id) return
  
  if (selectedRace.value !== race.id) {
    selectedRace.value = race.id
    soundManager.playClick()
  }
}

// 处理种族卡片点击 - 显示详情弹窗
function handleRaceClick(event, race) {
  if (!canSelectRace(race) && selectedRace.value !== race.id) return
  
  soundManager.playClick()
  detailRace.value = race
  
  const rect = event.currentTarget.getBoundingClientRect()
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight
  const popupWidth = 360
  const popupHeight = 420
  const margin = 20
  
  let left = rect.left + rect.width / 2 - popupWidth / 2
  let top = rect.bottom + 10
  
  if (left < margin) left = margin
  if (left + popupWidth > viewportWidth - margin) left = viewportWidth - popupWidth - margin
  
  const spaceBelow = viewportHeight - rect.bottom - margin
  const spaceAbove = rect.top - margin
  
  if (spaceBelow >= popupHeight) {
    top = rect.bottom + 10
    detailArrowPosition.value = 'top'
  } else if (spaceAbove >= popupHeight) {
    top = rect.top - popupHeight - 10
    detailArrowPosition.value = 'bottom'
  } else {
    top = Math.max(margin, (viewportHeight - popupHeight) / 2)
    detailArrowPosition.value = 'hidden'
  }
  
  if (top < margin) top = margin
  if (top + popupHeight > viewportHeight - margin) {
    top = viewportHeight - popupHeight - margin
  }
  
  detailPopupStyle.value = {
    left: `${left}px`,
    top: `${top}px`
  }
  
  showRaceDetail.value = true
}

// 关闭种族详情弹窗
function closeRaceDetail() {
  showRaceDetail.value = false
  detailRace.value = null
}

// 确认选择种族
function confirmSelectRace() {
  if (detailRace.value && canSelectRace(detailRace.value)) {
    selectedRace.value = detailRace.value.id
    soundManager.playClick()
    closeRaceDetail()
  }
}

// 获取种族效果描述
function getRaceEffect(race) {
  if (!race) return ''
  return race.effect || '该种族具有独特的能力和特性，将在冒险中发挥作用。'
}

function handleRandomRace() {
  if (hasUsedRandom.value) return
  
  hasUsedRandom.value = true
  soundManager.playClick()
  
  const randomIndex = Math.floor(Math.random() * allRaces.value.length)
  randomRace.value = allRaces.value[randomIndex]
  selectedRace.value = randomRace.value.id
  
  soundManager.playDifficultySelect()
}

function handleBack() {
  soundManager.playClick()
  const race = allRaces.value.find(r => r.id === selectedRace.value)
  const isRandomSelected = randomRace.value && randomRace.value.id === selectedRace.value
  const cost = selectedRace.value ? (isRandomSelected ? 0 : race.cost) : 0
  
  emit('back', {
    selectedRace: selectedRace.value,
    hasUsedRandom: hasUsedRandom.value,
    randomRace: randomRace.value,
    pointsCost: cost
  })
}

function handleNext() {
  if (selectedRace.value) {
    soundManager.playClick()
    const race = allRaces.value.find(r => r.id === selectedRace.value)
    const isRandomSelected = randomRace.value && randomRace.value.id === selectedRace.value
    emit('next', {
      race: race,
      pointsCost: isRandomSelected ? 0 : race.cost,
      remainingPoints: remainingPoints.value,
      isRandom: isRandomSelected
    })
  }
}

function getAgentState() {
  const races = allRaces.value.map(race => ({
    id: race.id,
    name: race.name,
    nameEn: race.nameEn,
    cost: race.cost,
    selectable: canSelectRace(race) || selectedRace.value === race.id
  }))
  const currentPack = racePacks.value.find((pack) => pack.id === currentPackId.value) || null
  const racePackItems = racePacks.value.map((pack) => ({
    id: pack.id,
    name: pack.name || '未命名种族包',
    description: `${pack.races?.length || 0} 个种族${pack.id === currentPackId.value ? '，当前启用' : ''}`
  }))

  let activePanelId = 'create.race'
  let activePanelLabel = '种族选择'
  let groups = [
    {
      label: '可选种族',
      items: races.map((race) => ({
        id: race.id,
        name: race.name || race.nameEn || '未命名种族',
        description: `消耗 ${race.cost} 点${race.selectable ? '' : '（当前不可选）'}`
      }))
    }
  ]

  if (showPackEditor.value) {
    activePanelId = 'create.race.pack_editor'
    activePanelLabel = '种族选择-种族包编辑'
    groups = [
      {
        label: '当前编辑包',
        items: [{
          name: editingPack.value?.name || newPackName.value || '新建种族包',
          description: editingPack.value?.description || newPackDescription.value || '可编辑种族包名称与描述'
        }]
      }
    ]
  } else if (showPackManager.value) {
    activePanelId = 'create.race.pack_manager'
    activePanelLabel = '种族选择-种族包管理'
    groups = [
      {
        label: '种族包列表',
        items: racePackItems
      }
    ]
  }

  return {
    activePanelId,
    activePanelLabel,
    selectedRace: selectedRace.value,
    hasUsedRandom: hasUsedRandom.value,
    randomRaceId: randomRace.value?.id || null,
    currentPackId: currentPackId.value,
    currentPackName: currentPack?.name || '',
    races,
    racePacks: racePackItems,
    groups
  }
}

function findRaceForAgent(identifier) {
  const text = String(identifier ?? '').trim().toLowerCase()
  if (!text) return null

  return allRaces.value.find(race => (
    String(race.id || '').trim().toLowerCase() === text ||
    String(race.name || '').trim().toLowerCase() === text ||
    String(race.nameEn || '').trim().toLowerCase() === text
  )) || null
}

function selectRaceForAgent(identifier) {
  const target = typeof identifier === 'object' && identifier
    ? identifier
    : findRaceForAgent(identifier)

  if (!target) {
    return { success: false, message: '未找到对应的种族。', state: getAgentState() }
  }

  if (!canSelectRace(target) && selectedRace.value !== target.id) {
    return { success: false, message: '当前剩余点数不足以选择该种族。', state: getAgentState() }
  }

  selectedRace.value = target.id
  showRaceDetail.value = false
  detailRace.value = null

  return { success: true, race: target, state: getAgentState() }
}

function randomRaceForAgent() {
  handleRandomRace()
  return {
    success: Boolean(selectedRace.value),
    race: allRaces.value.find(race => race.id === selectedRace.value) || null,
    state: getAgentState()
  }
}

function submitForAgent() {
  if (!selectedRace.value) {
    return { success: false, message: '尚未选择种族。', state: getAgentState() }
  }

  handleNext()
  return { success: true, state: getAgentState() }
}

defineExpose({
  getAgentState,
  openPackManagerForAgent,
  openPackEditorForAgent,
  selectRaceForAgent,
  randomRaceForAgent,
  submitForAgent
})

// 格式化属性加成显示
function formatStatBonus(value) {
  if (value === undefined || value === null) return '0'
  if (value > 0) return `+${value}`
  return value.toString()
}

// 获取属性加成的样式类
function getStatBonusClass(value) {
  if (value > 0) return 'positive'
  if (value < 0) return 'negative'
  return 'neutral'
}

// 格式化基础数值显示 (x/x)
function formatBaseValue(value) {
  return `${value}/${value}`
}

// 获取种族的属性加成（兼容旧数据）
function getRaceStatBonuses(race) {
  const defaultBonuses = {
    '力量': 0,
    '敏捷': 0,
    '体质': 0,
    '智力': 0,
    '魅力': 0,
    '法力': 0
  }
  // 合并默认值和种族的属性加成，确保所有属性都存在
  return { ...defaultBonuses, ...(race?.statBonuses || {}) }
}

// 检查种族是否有任何属性加成
function hasStatBonuses(race) {
  const bonuses = getRaceStatBonuses(race)
  return Object.values(bonuses).some(v => v !== 0)
}

// 获取经验倍率进度条宽度（50-200映射到0-100%）
function getExpMultiplierWidth(race) {
  const multiplier = race?.expMultiplier || 100
  // 70-150 映射到 0-100%
  return Math.min(100, Math.max(0, ((multiplier - 70) / 80) * 100))
}

// 获取经验倍率样式类
function getExpMultiplierClass(race) {
  const multiplier = race?.expMultiplier || 100
  if (multiplier <= 85) return 'exp-easy'
  if (multiplier <= 105) return 'exp-normal'
  if (multiplier <= 130) return 'exp-hard'
  return 'exp-very-hard'
}

// 获取经验倍率提示文字
function getExpMultiplierHint(race) {
  const multiplier = race?.expMultiplier || 100
  if (multiplier <= 75) return '升级非常快'
  if (multiplier <= 90) return '升级较快'
  if (multiplier <= 105) return '升级速度正常'
  if (multiplier <= 125) return '升级较慢'
  if (multiplier <= 145) return '升级缓慢'
  return '升级非常慢'
}
</script>

<style scoped>
.race-screen {
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-dark: #9a7a3a;
  --gold-glow: rgba(212, 168, 83, 0.4);
  --bg-dark: #0f0f1a;
  --bg-secondary: #16162a;
  --text-primary: #ffffff;
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-dim: rgba(255, 255, 255, 0.4);
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);
  --buff-color: #4ade80;
  --debuff-color: #f87171;
  --neutral-color: #a78bfa;
  
  position: fixed;
  inset: 0;
  background: var(--bg-dark);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  overflow: hidden;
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
  filter: blur(4px);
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
  background: rgba(15, 15, 26, 0.7);
}

.main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 1200px;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
}

/* 标题区域 */
.header-section {
  text-align: center;
  margin-bottom: 20px;
}

.page-title {
  font-size: 36px;
  color: var(--text-primary);
  margin: 0 0 16px;
  letter-spacing: 4px;
  font-weight: 300;
  text-shadow: 0 2px 10px rgba(0,0,0,0.5);
}

.title-decoration {
  width: 60px;
  height: 3px;
  background: var(--gold-primary);
  margin: 0 auto 12px;
  box-shadow: 0 0 10px var(--gold-glow);
}

.page-subtitle {
  font-size: 12px;
  color: var(--text-dim);
  letter-spacing: 3px;
  margin: 0;
}

/* 种族包选择器 */
.pack-selector {
  margin-top: 16px;
}

.pack-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 10px 20px;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.15) 0%, rgba(212, 168, 83, 0.05) 100%);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 20px;
  color: var(--gold-light);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.pack-btn:hover {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.25) 0%, rgba(212, 168, 83, 0.1) 100%);
  border-color: var(--gold-primary);
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(212, 168, 83, 0.2);
}

.pack-btn i:first-child {
  color: var(--gold-primary);
}

.pack-btn .pack-name {
  font-weight: 600;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pack-btn i:last-child {
  font-size: 10px;
  color: var(--text-dim);
  transition: transform 0.3s ease;
}

.pack-btn:hover i:last-child {
  transform: rotate(180deg);
}

/* 属性点显示 */
.points-display {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 24px;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 30px;
  margin-bottom: 30px;
}

.points-icon {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gold-primary);
  font-size: 18px;
}

.points-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.points-label {
  font-size: 12px;
  color: var(--text-dim);
}

.points-value {
  font-size: 24px;
  font-weight: 700;
  color: var(--gold-light);
  font-family: 'Roboto', sans-serif;
}

.points-value.low {
  color: #ff6b6b;
}

/* 种族卡片容器 */
.race-container {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  width: 100%;
  max-height: 450px;
  overflow-y: auto;
  padding: 10px;
}

/* 滚动条美化 */
.race-container::-webkit-scrollbar {
  width: 6px;
}

.race-container::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 3px;
}

.race-container::-webkit-scrollbar-thumb {
  background: var(--gold-primary);
  border-radius: 3px;
}

.race-card {
  position: relative;
  background: var(--glass-bg);
  border-radius: 16px;
  cursor: pointer;
  transition: all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  overflow: hidden;
  backdrop-filter: blur(10px);
  min-height: 220px;
}

.race-card:hover:not(.disabled) {
  transform: translateY(-6px);
  background: rgba(255, 255, 255, 0.1);
}

.race-card.selected {
  transform: translateY(-6px) scale(1.02);
  background: linear-gradient(180deg, rgba(212, 168, 83, 0.2) 0%, rgba(212, 168, 83, 0.05) 100%);
  box-shadow: 0 15px 35px rgba(0,0,0,0.5), 0 0 30px rgba(212, 168, 83, 0.2);
}

.race-card.disabled {
  opacity: 0.4;
  cursor: not-allowed;
  filter: grayscale(0.5);
}

.race-card.custom {
  border: 1px dashed rgba(167, 139, 250, 0.5);
}

.card-border {
  position: absolute;
  inset: 0;
  border: 1px solid var(--glass-border);
  border-radius: 16px;
  transition: all 0.3s ease;
}

.race-card:hover:not(.disabled) .card-border {
  border-color: rgba(212, 168, 83, 0.4);
}

.race-card.selected .card-border {
  border-color: var(--gold-primary);
  border-width: 2px;
  box-shadow: inset 0 0 25px rgba(212, 168, 83, 0.15);
}

/* 消耗点数徽章 */
.cost-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  padding: 4px 10px;
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid rgba(212, 168, 83, 0.5);
  border-radius: 12px;
  font-size: 11px;
  font-weight: 600;
  color: var(--gold-light);
  z-index: 5;
}

.cost-badge.free {
  background: rgba(76, 175, 80, 0.3);
  border-color: rgba(76, 175, 80, 0.5);
  color: #81c784;
}

/* 自定义徽章 */
.custom-badge {
  position: absolute;
  top: 12px;
  left: 12px;
  width: 26px;
  height: 26px;
  background: rgba(167, 139, 250, 0.3);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--neutral-color);
  font-size: 11px;
  z-index: 5;
}

.card-content {
  position: relative;
  z-index: 2;
  padding: 16px;
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 10px;
}

/* 卡片头部 */
.card-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-top: 4px;
}

.race-icon {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  color: var(--text-dim);
  background: rgba(0, 0, 0, 0.2);
  border-radius: 12px;
  transition: all 0.3s ease;
  flex-shrink: 0;
}

.race-card:hover:not(.disabled) .race-icon,
.race-card.selected .race-icon {
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.15);
  transform: scale(1.05);
  box-shadow: 0 0 20px var(--gold-glow);
}

.race-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: left;
}

.race-name {
  font-size: 17px;
  color: var(--text-secondary);
  margin: 0;
  font-weight: 600;
  transition: color 0.3s ease;
}

.race-card.selected .race-name {
  color: var(--gold-light);
}

.race-name-en {
  font-size: 9px;
  color: var(--text-dim);
  letter-spacing: 1.5px;
  text-transform: uppercase;
}

/* 特性标签样式 */
.race-traits {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: auto;
}

.trait-more {
  font-size: 10px;
  padding: 3px 8px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-dim);
  border: 1px solid var(--glass-border);
}

/* 查看详情提示 */
.view-detail-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--glass-border);
  font-size: 11px;
  color: var(--text-dim);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.race-card:hover .view-detail-hint {
  opacity: 1;
}

.view-detail-hint i {
  font-size: 10px;
  color: var(--gold-primary);
}

.trait-tag {
  font-size: 10px;
  padding: 3px 8px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
  font-weight: 500;
}

.trait-tag i {
  font-size: 7px;
}

.trait-tag.buff {
  color: var(--buff-color);
  background: rgba(74, 222, 128, 0.15);
  border: 1px solid rgba(74, 222, 128, 0.4);
}

.trait-tag.debuff {
  color: var(--debuff-color);
  background: rgba(248, 113, 113, 0.15);
  border: 1px solid rgba(248, 113, 113, 0.4);
}

.trait-tag.neutral {
  color: var(--neutral-color);
  background: rgba(167, 139, 250, 0.15);
  border: 1px solid rgba(167, 139, 250, 0.4);
}

/* 随机种族按钮 */
.random-section {
  margin: 24px 0;
}

.random-btn {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 32px;
  background: transparent;
  border: 1px solid var(--glass-border);
  border-radius: 30px;
  color: var(--text-secondary);
  font-size: 15px;
  cursor: pointer;
  transition: all 0.3s ease;
  overflow: hidden;
}

.random-btn .btn-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(138, 100, 200, 0.2) 0%, rgba(138, 100, 200, 0.05) 100%);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.random-btn:not(.disabled):hover .btn-bg {
  opacity: 1;
}

.random-btn:not(.disabled):hover {
  border-color: rgba(138, 100, 200, 0.5);
  color: var(--text-primary);
  transform: scale(1.02);
}

.random-btn i {
  font-size: 18px;
  color: #a78bfa;
  position: relative;
  z-index: 2;
}

.random-btn span {
  position: relative;
  z-index: 2;
}

.random-btn.disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.random-btn.used {
  border-color: var(--gold-primary);
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.15) 0%, rgba(212, 168, 83, 0.05) 100%);
}

.random-btn.used i {
  color: var(--gold-primary);
}

/* 底部操作栏 */
.action-bar {
  margin-top: 30px;
  display: flex;
  gap: 40px;
  align-items: center;
}

.action-btn {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 32px;
  background: transparent;
  border: none;
  font-size: 16px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.3s ease;
  overflow: hidden;
  border-radius: 4px;
}

.back-btn:hover {
  color: var(--text-primary);
  transform: translateX(-4px);
}

.next-btn {
  font-size: 18px;
  font-weight: 600;
  color: var(--gold-primary);
  letter-spacing: 2px;
}

.next-btn::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 2px;
  background: var(--gold-primary);
  transform: scaleX(0);
  transform-origin: right;
  transition: transform 0.3s ease;
}

.next-btn:not(.disabled):hover::after {
  transform: scaleX(1);
  transform-origin: left;
}

.next-btn.disabled {
  opacity: 0.3;
  cursor: not-allowed;
  filter: grayscale(1);
}

.next-btn:not(.disabled):hover {
  text-shadow: 0 0 10px var(--gold-glow);
  transform: translateX(4px);
}

/* 种族详情弹窗样式 */
.detail-overlay {
  position: fixed;
  inset: 0;
  z-index: 150;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(2px);
}

.race-detail-popup {
  position: fixed;
  width: 380px;
  background: linear-gradient(180deg,
    rgba(30, 25, 20, 0.98) 0%,
    rgba(20, 18, 15, 0.98) 100%
  );
  border: 1px solid rgba(212, 168, 83, 0.4);
  border-radius: 20px;
  z-index: 160;
  box-shadow:
    0 25px 60px rgba(0, 0, 0, 0.7),
    0 0 40px rgba(212, 168, 83, 0.15),
    inset 0 1px 0 rgba(255, 255, 255, 0.05);
  overflow: hidden;
  backdrop-filter: blur(20px);
}

.race-detail-popup::before {
  content: '';
  position: absolute;
  inset: 3px;
  border: 1px solid rgba(212, 168, 83, 0.15);
  border-radius: 17px;
  pointer-events: none;
  z-index: 1;
}

.race-detail-popup::after {
  content: '';
  position: absolute;
  top: 0;
  left: 20%;
  right: 20%;
  height: 1px;
  background: linear-gradient(90deg,
    transparent,
    var(--gold-primary),
    transparent
  );
  z-index: 2;
}

.detail-arrow {
  position: absolute;
  width: 18px;
  height: 18px;
  background: linear-gradient(135deg, rgba(30, 25, 20, 0.98) 0%, rgba(25, 22, 18, 0.98) 100%);
  border: 1px solid rgba(212, 168, 83, 0.4);
  transform: rotate(45deg);
  left: 50%;
  margin-left: -9px;
  z-index: 3;
}

.detail-arrow.top {
  top: -10px;
  border-right: none;
  border-bottom: none;
  box-shadow: -3px -3px 8px rgba(0, 0, 0, 0.3);
}

.detail-arrow.bottom {
  bottom: -10px;
  border-left: none;
  border-top: none;
  box-shadow: 3px 3px 8px rgba(0, 0, 0, 0.3);
}

.detail-arrow.hidden {
  display: none;
}

.detail-content {
  position: relative;
  z-index: 2;
}

.detail-header {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 20px 22px 18px;
  background: linear-gradient(180deg,
    rgba(212, 168, 83, 0.12) 0%,
    rgba(212, 168, 83, 0.03) 60%,
    transparent 100%
  );
}

.detail-header::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 22px;
  right: 22px;
  height: 1px;
  background: linear-gradient(90deg,
    transparent,
    rgba(212, 168, 83, 0.3),
    transparent
  );
}

.detail-icon {
  width: 52px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  color: var(--gold-primary);
  background: linear-gradient(135deg,
    rgba(212, 168, 83, 0.2) 0%,
    rgba(212, 168, 83, 0.08) 100%
  );
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 14px;
  flex-shrink: 0;
  box-shadow:
    0 4px 12px rgba(0, 0, 0, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.detail-title {
  flex: 1;
}

.detail-title h3 {
  margin: 0 0 4px;
  font-size: 20px;
  font-weight: 600;
  color: var(--gold-light);
  text-shadow: 0 2px 8px rgba(212, 168, 83, 0.3);
  letter-spacing: 1px;
}

.detail-name-en {
  font-size: 10px;
  color: var(--text-dim);
  letter-spacing: 2px;
  text-transform: uppercase;
}

.detail-close {
  width: 34px;
  height: 34px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: var(--text-dim);
  font-size: 14px;
  cursor: pointer;
  border-radius: 10px;
  transition: all 0.25s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.detail-close:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(212, 168, 83, 0.3);
  color: var(--gold-primary);
  transform: rotate(90deg);
}

.detail-body {
  padding: 18px 22px;
  max-height: 280px;
  overflow-y: auto;
}

.detail-body::-webkit-scrollbar {
  width: 4px;
}

.detail-body::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.03);
  border-radius: 2px;
}

.detail-body::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.5);
  border-radius: 2px;
}

.detail-body::-webkit-scrollbar-thumb:hover {
  background: var(--gold-primary);
}

.detail-section {
  margin-bottom: 18px;
}

.detail-section:last-child {
  margin-bottom: 0;
}

.section-label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  color: var(--gold-light);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.section-label i {
  color: var(--gold-primary);
  font-size: 11px;
  opacity: 0.8;
}

.section-text {
  margin: 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
  line-height: 1.7;
  padding-left: 0;
  border-left: 2px solid rgba(212, 168, 83, 0.3);
  padding-left: 12px;
}

.detail-traits {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.detail-trait-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  padding: 6px 12px;
  border-radius: 20px;
  font-weight: 500;
  border: 1px solid transparent;
}

.detail-trait-item i {
  font-size: 9px;
}

.detail-trait-item.buff {
  color: var(--buff-color);
  background: rgba(74, 222, 128, 0.12);
  border-color: rgba(74, 222, 128, 0.25);
}

.detail-trait-item.debuff {
  color: var(--debuff-color);
  background: rgba(248, 113, 113, 0.12);
  border-color: rgba(248, 113, 113, 0.25);
}

.detail-trait-item.neutral {
  color: var(--text-secondary);
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.15);
}

/* 详情弹窗属性加成样式 */
.detail-stat-bonuses {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.detail-stat-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 8px;
  border: 1px solid var(--glass-border);
}

.detail-stat-item.positive {
  border-color: rgba(74, 222, 128, 0.3);
  background: rgba(74, 222, 128, 0.08);
}

.detail-stat-item.negative {
  border-color: rgba(248, 113, 113, 0.3);
  background: rgba(248, 113, 113, 0.08);
}

.detail-stat-item i {
  font-size: 12px;
  width: 16px;
  text-align: center;
}

.stat-label {
  font-size: 11px;
  color: var(--text-secondary);
  flex: 1;
}

.stat-bonus-value {
  font-size: 13px;
  font-weight: 700;
  font-family: 'Roboto', monospace;
  min-width: 28px;
  text-align: right;
}

.detail-stat-item.positive .stat-bonus-value {
  color: var(--buff-color);
}

.detail-stat-item.negative .stat-bonus-value {
  color: var(--debuff-color);
}

/* 经验倍率显示样式 */
.exp-section {
  background: rgba(0, 0, 0, 0.15);
  border-radius: 10px;
  padding: 12px;
  margin-top: 8px;
}

.exp-multiplier-display {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.exp-multiplier-bar {
  position: relative;
  height: 8px;
  background: linear-gradient(to right, 
    #4ade80 0%, 
    #fbbf24 50%, 
    #ef4444 100%
  );
  border-radius: 4px;
  overflow: visible;
}

.exp-multiplier-fill {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  background: transparent;
}

.exp-multiplier-marker {
  position: absolute;
  top: -3px;
  width: 4px;
  height: 14px;
  background: white;
  border-radius: 2px;
  transform: translateX(-50%);
  box-shadow: 0 0 6px rgba(0, 0, 0, 0.5);
}

.exp-multiplier-labels {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  color: var(--text-dim);
}

.exp-label.easy { color: #4ade80; }
.exp-label.normal { color: #fbbf24; }
.exp-label.hard { color: #ef4444; }

.exp-multiplier-value {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 13px;
  color: var(--text-secondary);
  margin-top: 4px;
}

.exp-multiplier-value strong {
  font-size: 16px;
  font-weight: 700;
}

.exp-multiplier-value strong.exp-easy { color: #4ade80; }
.exp-multiplier-value strong.exp-normal { color: #fbbf24; }
.exp-multiplier-value strong.exp-hard { color: #f97316; }
.exp-multiplier-value strong.exp-very-hard { color: #ef4444; }

.exp-hint {
  font-size: 11px;
  color: var(--text-dim);
}

.detail-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 22px;
  background: linear-gradient(180deg,
    rgba(0, 0, 0, 0.2) 0%,
    rgba(0, 0, 0, 0.3) 100%
  );
  border-top: 1px solid rgba(212, 168, 83, 0.15);
}

.detail-cost {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--gold-primary);
}

.detail-cost::before {
  content: '';
  width: 8px;
  height: 8px;
  background: var(--gold-primary);
  border-radius: 50%;
  box-shadow: 0 0 8px var(--gold-glow);
}

.detail-cost.free {
  color: #81c784;
}

.detail-cost.free::before {
  background: #81c784;
  box-shadow: 0 0 8px rgba(129, 199, 132, 0.5);
}

.detail-select-btn {
  position: relative;
  padding: 11px 28px;
  background: linear-gradient(135deg, var(--gold-primary) 0%, var(--gold-dark) 100%);
  border: none;
  border-radius: 10px;
  color: var(--bg-dark);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.3s ease;
  letter-spacing: 1px;
  overflow: hidden;
}

.detail-select-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg,
    transparent,
    rgba(255, 255, 255, 0.3),
    transparent
  );
  transition: left 0.5s ease;
}

.detail-select-btn:hover:not(.disabled)::before {
  left: 100%;
}

.detail-select-btn:hover:not(.disabled) {
  transform: translateY(-2px);
  box-shadow:
    0 6px 20px rgba(212, 168, 83, 0.4),
    0 0 30px rgba(212, 168, 83, 0.2);
}

.detail-select-btn:active:not(.disabled) {
  transform: translateY(0);
}

.detail-select-btn.disabled {
  opacity: 0.4;
  cursor: not-allowed;
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-dim);
}

/* 详情弹窗动画 */
.detail-popup-enter-active,
.detail-popup-leave-active {
  transition: all 0.25s ease;
}

.detail-popup-enter-from,
.detail-popup-leave-to {
  opacity: 0;
  transform: scale(0.9);
}

/* ========== 种族包管理弹窗样式 ========== */

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.3s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.pack-manager-overlay,
.pack-editor-overlay,
.race-editor-overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.pack-manager-modal,
.pack-editor-modal,
.race-editor-modal {
  background: linear-gradient(180deg, rgba(30, 28, 40, 0.98) 0%, rgba(20, 18, 28, 0.98) 100%);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 20px;
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.5), 0 0 40px rgba(212, 168, 83, 0.1);
  overflow: hidden;
}

.race-editor-modal {
  max-width: 650px;
  max-height: 92vh;
}

.pack-editor-modal,
.race-editor-modal {
  max-width: 700px;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  background: linear-gradient(180deg, rgba(212, 168, 83, 0.1) 0%, transparent 100%);
  border-bottom: 1px solid rgba(212, 168, 83, 0.2);
}

.modal-header h3 {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: var(--gold-light);
}

.modal-header h3 i {
  color: var(--gold-primary);
}

.modal-close {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: var(--text-dim);
  cursor: pointer;
  transition: all 0.2s ease;
}

.modal-close:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
  transform: rotate(90deg);
}

.modal-body {
  flex: 1;
  padding: 20px 24px;
  overflow-y: auto;
}

.modal-body::-webkit-scrollbar {
  width: 6px;
}

.modal-body::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.03);
  border-radius: 3px;
}

.modal-body::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.4);
  border-radius: 3px;
}

.modal-body::-webkit-scrollbar-thumb:hover {
  background: rgba(212, 168, 83, 0.6);
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 24px;
  background: rgba(0, 0, 0, 0.2);
  border-top: 1px solid rgba(212, 168, 83, 0.15);
}

/* 种族包列表 */
.pack-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 24px;
}

.pack-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.pack-item:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(212, 168, 83, 0.3);
}

.pack-item.active {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.1) 0%, rgba(212, 168, 83, 0.03) 100%);
  border-color: var(--gold-primary);
  box-shadow: 0 0 20px rgba(212, 168, 83, 0.15);
}

.pack-info {
  flex: 1;
}

.pack-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 6px;
}

.pack-title i {
  color: var(--gold-primary);
}

.default-badge {
  font-size: 10px;
  padding: 2px 8px;
  background: rgba(212, 168, 83, 0.2);
  border: 1px solid rgba(212, 168, 83, 0.4);
  border-radius: 10px;
  color: var(--gold-light);
  font-weight: 700;
}

.pack-desc {
  margin: 0 0 8px;
  font-size: 13px;
  color: var(--text-secondary);
}

.pack-meta {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: var(--text-dim);
}

.pack-meta i {
  margin-right: 4px;
  color: var(--gold-primary);
  opacity: 0.6;
}

.pack-actions {
  display: flex;
  gap: 8px;
}

.pack-action-btn {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: var(--text-dim);
  cursor: pointer;
  transition: all 0.2s ease;
}

.pack-action-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
}

.pack-action-btn.delete:hover {
  background: rgba(239, 68, 68, 0.2);
  border-color: rgba(239, 68, 68, 0.4);
  color: #f87171;
}

.pack-action-btn.export:hover {
  background: rgba(34, 197, 94, 0.2);
  border-color: rgba(34, 197, 94, 0.4);
  color: #4ade80;
}

.pack-check {
  color: var(--gold-primary);
  font-size: 20px;
}

/* 导入种族包 */
.import-pack-section {
  padding-top: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  margin-bottom: 20px;
}

.import-pack-section h4 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 16px;
  font-size: 14px;
  font-weight: 600;
  color: var(--gold-light);
}

.import-pack-section h4 i {
  color: #3b82f6;
}

.import-pack-form {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.import-pack-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.2) 0%, rgba(59, 130, 246, 0.1) 100%);
  border: 1px solid rgba(59, 130, 246, 0.4);
  border-radius: 10px;
  color: #3b82f6;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.import-pack-btn:hover {
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.3) 0%, rgba(59, 130, 246, 0.15) 100%);
  border-color: #3b82f6;
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(59, 130, 246, 0.3);
}

.import-hint {
  font-size: 12px;
  color: var(--text-dim);
}

/* 创建种族包 */
.create-pack-section {
  padding-top: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.create-pack-section h4 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 16px;
  font-size: 14px;
  font-weight: 600;
  color: var(--gold-light);
}

.create-pack-section h4 i {
  color: var(--gold-primary);
}

.create-pack-form {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.pack-input {
  flex: 1;
  min-width: 150px;
  padding: 10px 16px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: var(--text-primary);
  font-size: 14px;
  transition: all 0.2s ease;
}

.pack-input:focus {
  outline: none;
  border-color: var(--gold-primary);
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.2);
}

.pack-input::placeholder {
  color: var(--text-dim);
}

.create-pack-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: linear-gradient(135deg, var(--gold-primary) 0%, var(--gold-dark) 100%);
  border: none;
  border-radius: 10px;
  color: var(--bg-dark);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.create-pack-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(212, 168, 83, 0.4);
}

.create-pack-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 编辑器表单 */
.editor-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 24px;
}

.editor-form label {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.editor-form label span {
  font-size: 12px;
  font-weight: 600;
  color: var(--gold-light);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

/* 种族列表部分 */
.races-section {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 14px;
  padding: 16px;
}

.races-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 12px;
}

.races-header h4 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--gold-light);
}

.races-header h4 i {
  color: var(--gold-primary);
}

.races-actions {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

.add-race-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: rgba(34, 197, 94, 0.15);
  border: 1px solid rgba(34, 197, 94, 0.4);
  border-radius: 8px;
  color: #4ade80;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.add-race-btn:hover {
  background: rgba(34, 197, 94, 0.25);
  border-color: #4ade80;
}

.ai-generate-section {
  display: flex;
  align-items: center;
  gap: 8px;
}

.generate-count-input {
  width: 60px;
  padding: 8px 12px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  color: var(--text-primary);
  font-size: 13px;
  text-align: center;
}

.generate-count-input:focus {
  outline: none;
  border-color: #a855f7;
}

.generate-type-input {
  flex: 1;
  min-width: 120px;
  max-width: 200px;
  padding: 8px 12px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  color: var(--text-primary);
  font-size: 13px;
}

.generate-type-input:focus {
  outline: none;
  border-color: #a855f7;
}

.generate-type-input::placeholder {
  color: var(--text-dim);
  font-size: 12px;
}

.ai-generate-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.2) 0%, rgba(168, 85, 247, 0.1) 100%);
  border: 1px solid rgba(168, 85, 247, 0.4);
  border-radius: 8px;
  color: #a855f7;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.ai-generate-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.3) 0%, rgba(168, 85, 247, 0.15) 100%);
  border-color: #a855f7;
  box-shadow: 0 0 15px rgba(168, 85, 247, 0.2);
}

.ai-generate-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 种族列表项 */
.races-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 300px;
  overflow-y: auto;
}

.races-list::-webkit-scrollbar {
  width: 4px;
}

.races-list::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.03);
}

.races-list::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.3);
  border-radius: 2px;
}

.race-list-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 10px;
  border-left: 3px solid var(--gold-primary);
  transition: all 0.2s ease;
}

.race-list-item:hover {
  background: rgba(255, 255, 255, 0.06);
}

.race-list-icon {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 8px;
  font-size: 16px;
  color: var(--gold-primary);
}

.race-list-info {
  flex: 1;
}

.race-list-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.race-list-cost {
  font-size: 11px;
  color: var(--text-dim);
}

.race-list-actions {
  display: flex;
  gap: 6px;
}

.race-action-btn {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  color: var(--text-dim);
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 12px;
}

.race-action-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
}

.race-action-btn.delete:hover {
  background: rgba(239, 68, 68, 0.2);
  border-color: rgba(239, 68, 68, 0.4);
  color: #f87171;
}

.races-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  color: var(--text-dim);
}

.races-empty i {
  font-size: 32px;
  margin-bottom: 12px;
  opacity: 0.5;
}

.races-empty p {
  margin: 0;
  font-size: 14px;
}

/* 种族编辑表单 */
.race-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.form-label {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label span {
  font-size: 12px;
  font-weight: 600;
  color: var(--gold-light);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.form-input,
.form-select,
.form-textarea {
  padding: 10px 14px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: var(--text-primary);
  font-size: 14px;
  transition: all 0.2s ease;
}

.form-input:focus,
.form-select:focus,
.form-textarea:focus {
  outline: none;
  border-color: var(--gold-primary);
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.2);
}

.form-input::placeholder,
.form-textarea::placeholder {
  color: var(--text-dim);
}

.form-textarea {
  resize: vertical;
  min-height: 60px;
  font-family: inherit;
}

.form-hint {
  display: block;
  margin-top: 4px;
  font-size: 11px;
  color: var(--text-dim);
  font-style: italic;
}

/* 属性加成部分 */
.stat-bonuses-section {
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.stat-bonuses-section h4 {
  margin: 0 0 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--gold-light);
}

.stat-bonuses-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.stat-bonus-input {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.stat-bonus-input label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-secondary);
}

.stat-bonus-input label i {
  font-size: 12px;
}

.stat-input {
  padding: 8px 12px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: var(--text-primary);
  font-size: 14px;
  text-align: center;
  width: 100%;
}

.stat-input:focus {
  outline: none;
  border-color: var(--gold-primary);
}

/* 特性编辑部分 */
.traits-section {
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.traits-section h4 {
  margin: 0 0 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--gold-light);
}

.traits-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.trait-edit-item {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 8px;
  border-left: 3px solid var(--glass-border);
}

.trait-edit-item.buff {
  border-left-color: var(--buff-color);
}

.trait-edit-item.debuff {
  border-left-color: var(--debuff-color);
}

.trait-edit-item.neutral {
  border-left-color: var(--neutral-color);
}

.trait-name-input {
  flex: 1;
  padding: 8px 12px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  color: var(--text-primary);
  font-size: 13px;
}

.trait-type-select {
  padding: 8px 12px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  color: var(--text-primary);
  font-size: 13px;
  cursor: pointer;
}

.trait-type-select option {
  background: var(--bg-dark);
}

.remove-trait-btn {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(239, 68, 68, 0.2);
  border: none;
  border-radius: 6px;
  color: #f87171;
  cursor: pointer;
  transition: all 0.2s ease;
}

.remove-trait-btn:hover {
  background: rgba(239, 68, 68, 0.4);
}

.add-trait-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px;
  background: rgba(212, 168, 83, 0.1);
  border: 1px dashed rgba(212, 168, 83, 0.3);
  border-radius: 8px;
  color: var(--text-dim);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.add-trait-btn:hover {
  border-color: var(--gold-primary);
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.15);
}

/* 底部按钮 */
.cancel-btn,
.save-btn {
  padding: 10px 24px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.cancel-btn {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: var(--text-secondary);
}

.cancel-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
}

.save-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  background: linear-gradient(135deg, var(--gold-primary) 0%, var(--gold-dark) 100%);
  border: none;
  color: var(--bg-dark);
}

.save-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(212, 168, 83, 0.4);
}

.save-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* ========== 消息弹窗样式 ========== */

.message-popup-enter-active,
.message-popup-leave-active {
  transition: all 0.3s ease;
}

.message-popup-enter-from,
.message-popup-leave-to {
  opacity: 0;
}

.message-popup-enter-from .message-popup,
.message-popup-leave-to .message-popup {
  transform: translateY(-20px) scale(0.95);
}

.message-popup-overlay {
  position: fixed;
  inset: 0;
  z-index: 300;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 100px;
}

.message-popup {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 18px 24px;
  background: linear-gradient(135deg, rgba(30, 28, 40, 0.98) 0%, rgba(20, 18, 28, 0.98) 100%);
  border-radius: 16px;
  box-shadow: 0 15px 40px rgba(0, 0, 0, 0.5), 0 0 30px rgba(212, 168, 83, 0.1);
  max-width: 500px;
  min-width: 300px;
}

.message-popup.message-info {
  border: 1px solid rgba(59, 130, 246, 0.4);
}

.message-popup.message-success {
  border: 1px solid rgba(34, 197, 94, 0.4);
}

.message-popup.message-error {
  border: 1px solid rgba(239, 68, 68, 0.4);
}

.message-icon {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  border-radius: 50%;
  flex-shrink: 0;
}

.message-info .message-icon {
  background: rgba(59, 130, 246, 0.15);
  color: #3b82f6;
}

.message-success .message-icon {
  background: rgba(34, 197, 94, 0.15);
  color: #22c55e;
}

.message-error .message-icon {
  background: rgba(239, 68, 68, 0.15);
  color: #ef4444;
}

.message-text {
  flex: 1;
  margin: 0;
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.5;
}

.message-close {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: var(--text-dim);
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.message-close:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
}

/* 移动端适配 */
@media (max-width: 1200px) {
  .race-container {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 900px) {
  .race-container {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .main-content {
    padding: 20px 16px;
    justify-content: flex-start;
    padding-top: 40px;
  }

  .page-title {
    font-size: 24px;
  }

  .race-container {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
    max-height: 55vh;
  }

  .race-card {
    min-height: 180px;
  }

  .card-content {
    padding: 12px;
    gap: 8px;
  }

  .card-header {
    gap: 10px;
  }

  .race-icon {
    width: 40px;
    height: 40px;
    font-size: 20px;
  }

  .race-name {
    font-size: 15px;
  }

  .cost-badge {
    font-size: 10px;
    padding: 3px 8px;
  }

  .trait-tag {
    font-size: 9px;
    padding: 2px 6px;
  }

  .random-btn {
    padding: 12px 24px;
    font-size: 14px;
  }

  .action-bar {
    width: 100%;
    justify-content: space-between;
    padding: 0 20px;
  }
  
  .pack-manager-modal,
  .pack-editor-modal,
  .race-editor-modal {
    max-width: 95%;
    max-height: 90vh;
  }
  
  .form-row {
    grid-template-columns: 1fr;
  }
  
  .stat-bonuses-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .races-actions {
    width: 100%;
    justify-content: space-between;
  }
  
  .create-pack-form {
    flex-direction: column;
  }
  
  .pack-input {
    width: 100%;
  }
}

@media (max-width: 480px) {
  .race-container {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .race-card {
    min-height: 160px;
  }

  .card-content {
    padding: 12px;
  }

  .card-header {
    gap: 10px;
  }

  .race-icon {
    width: 36px;
    height: 36px;
    font-size: 18px;
  }

  .race-name {
    font-size: 14px;
  }

  .cost-badge {
    font-size: 9px;
    padding: 2px 6px;
    top: 8px;
    right: 8px;
  }
  
  .race-traits {
    gap: 4px;
  }
  
  .trait-tag {
    font-size: 9px;
    padding: 2px 5px;
  }
  
  .stat-bonuses-grid {
    grid-template-columns: 1fr 1fr;
  }
  
  .ai-generate-section {
    width: 100%;
  }
  
  .generate-count-input {
    flex: 1;
  }
  
  .ai-generate-btn {
    flex: 2;
  }
}
</style>