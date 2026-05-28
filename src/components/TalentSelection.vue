<template>
  <div class="talent-screen">
    <!-- 背景层 -->
    <div class="background-layer">
      <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
      <div class="bg-gradient"></div>
      <div class="bg-overlay"></div>
      <!-- 星光粒子效果 -->
      <div class="particles">
        <div v-for="i in 20" :key="i" class="particle" :style="getParticleStyle(i)"></div>
      </div>
    </div>

    <div class="main-content">
      <!-- 标题区域 -->
      <div class="header-section">
        <h2 class="page-title">选择天赋</h2>
        <div class="title-decoration"></div>
        <p class="page-subtitle">CHOOSE YOUR TALENTS</p>
        
        <!-- 天赋包选择器 -->
        <div class="pack-selector">
          <button class="pack-btn" @click="showPackManager = true" @mouseenter="soundManager.playHover()">
            <i class="fas fa-box-open"></i>
            <span class="pack-name">{{ currentPackName }}</span>
            <i class="fas fa-chevron-down"></i>
          </button>
        </div>
      </div>

      <!-- 属性点和已选天赋数显示 -->
      <div class="status-bar">
        <div class="points-display">
          <div class="points-icon">
            <i class="fas fa-star"></i>
          </div>
          <div class="points-info">
            <span class="points-label">剩余属性点</span>
            <span class="points-value" :class="{ 'low': remainingPoints < 10 }">{{ remainingPoints }}</span>
          </div>
        </div>

        <div class="talent-count-display">
          <div class="count-icon">
            <i class="fas fa-gem"></i>
          </div>
          <div class="count-info">
            <span class="count-label">已选天赋</span>
            <span class="count-value">{{ selectedTalents.length }} / {{ maxTalents }}</span>
          </div>
        </div>
      </div>

      <!-- 随机天赋按钮 -->
      <div class="random-section">
        <button
          class="random-btn"
          :class="{ 'disabled': remainingPoints < 2 || selectedTalents.length >= maxTalents }"
          @click="handleRandomTalents"
          @mouseenter="remainingPoints >= 2 && selectedTalents.length < maxTalents && soundManager.playHover()"
        >
          <div class="btn-bg"></div>
          <div class="btn-shine"></div>
          <div class="dice-container">
            <i class="fas fa-dice dice-icon"></i>
          </div>
          <span>随机天赋</span>
          <span class="cost-tag">
            <i class="fas fa-coins"></i>
            -2点
          </span>
        </button>
        <p class="random-hint">
          <i class="fas fa-info-circle"></i>
          消耗2点属性点随机获得5个天赋供选择（已选天赋会保留）
        </p>
      </div>

      <!-- 天赋池区域 -->
      <div class="talent-pool-section" v-if="talentPool.length > 0">
        <div class="section-header">
          <h3>
            <i class="fas fa-sparkles"></i>
            天赋池
            <span class="pool-count">({{ talentPool.length }})</span>
          </h3>
          <span class="pool-hint">
            <i class="fas fa-mouse-pointer"></i>
            点击天赋查看详情并选择（最多{{ maxTalents }}个）
          </span>
        </div>
        
        <div class="talent-pool">
          <div
            v-for="talent in talentPool"
            :key="talent.id"
            class="talent-card"
            :class="[
              `rarity-${talent.rarity}`,
              { 'selected': isTalentSelected(talent.id) }
            ]"
            @click="handleTalentClick(talent)"
            @mouseenter="soundManager.playHover()"
          >
            <div class="card-glow"></div>
            <div class="card-border"></div>
            
            <!-- 品质标签 -->
            <div class="rarity-badge" :class="`rarity-${talent.rarity}`">
              {{ getRarityName(talent.rarity) }}
            </div>

            <!-- 选中标记 -->
            <div v-if="isTalentSelected(talent.id)" class="selected-mark">
              <i class="fas fa-check"></i>
            </div>
            
            <div class="card-content">
              <div class="talent-icon-wrapper">
                  <div class="talent-icon" :class="`rarity-${talent.rarity}`">
                    <i :class="talent.icon"></i>
                  </div>
                  <div class="icon-ring" :class="`rarity-${talent.rarity}`"></div>
                </div>
                <h4 class="talent-name">{{ talent.name }}</h4>
                <p class="talent-effect">{{ truncateText(talent.effect, 40) }}</p>
              
              <!-- 属性加成预览 -->
              <div class="stat-preview" v-if="hasStatBonuses(talent)">
                <span
                  v-for="(value, key) in getVisibleBonuses(talent)"
                  :key="key"
                  class="stat-tag"
                  :class="value > 0 ? 'positive' : 'negative'"
                >
                  {{ statConfig[key]?.name }} {{ value > 0 ? '+' : '' }}{{ value }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 已选天赋区域 -->
      <div class="selected-talents-section" v-if="selectedTalents.length > 0">
        <div class="section-header">
          <h3>
            <i class="fas fa-crown"></i>
            已选天赋
            <span class="selected-count">{{ selectedTalents.length }}/{{ maxTalents }}</span>
          </h3>
          <button class="clear-btn" @click="clearSelectedTalents">
            <i class="fas fa-trash-alt"></i>
            清空全部
          </button>
        </div>
        
        <div class="selected-talents">
          <div
            v-for="(talent, index) in selectedTalents"
            :key="talent.id"
            class="selected-talent-tag"
            :class="`rarity-${talent.rarity}`"
            @click="handleSelectedTalentClick(talent)"
            @mouseenter="soundManager.playHover()"
          >
            <div class="tag-glow" :class="`rarity-${talent.rarity}`"></div>
            <span class="talent-order" :class="`rarity-${talent.rarity}`">{{ index + 1 }}</span>
            <i :class="talent.icon" class="talent-icon-small"></i>
            <span class="talent-name-text">{{ talent.name }}</span>
            <div class="rarity-indicator" :class="`rarity-${talent.rarity}`">
              {{ getRarityName(talent.rarity) }}
            </div>
            <button
              class="remove-btn"
              @click.stop="removeTalent(talent.id)"
              title="移除天赋"
            >
              <i class="fas fa-times"></i>
            </button>
          </div>
        </div>
        
        <!-- 属性总计预览 -->
        <div class="total-bonuses" v-if="totalStatBonuses">
          <div class="bonuses-title">
            <i class="fas fa-calculator"></i>
            天赋属性总计
          </div>
          <div class="bonuses-grid">
            <div
              v-for="(config, statKey) in statConfig"
              :key="statKey"
              class="bonus-item"
              :class="getStatBonusClass(totalStatBonuses[statKey])"
              v-show="totalStatBonuses[statKey] !== 0"
            >
              <i :class="config.icon" :style="{ color: config.color }"></i>
              <span>{{ config.name }}</span>
              <span class="bonus-value">{{ formatStatBonus(totalStatBonuses[statKey]) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 空状态提示 -->
      <div class="empty-state" v-if="talentPool.length === 0">
        <div class="empty-icon">
          <i class="fas fa-wand-magic-sparkles"></i>
          <div class="empty-glow"></div>
        </div>
        <h4>开启你的天赋之旅</h4>
        <p>点击上方"随机天赋"按钮开始抽取你的天赋</p>
        <div class="empty-tips">
          <div class="tip-item">
            <i class="fas fa-dice"></i>
            <span>每次随机消耗2点属性点</span>
          </div>
          <div class="tip-item">
            <i class="fas fa-gem"></i>
            <span>最多可选择5个天赋</span>
          </div>
          <div class="tip-item">
            <i class="fas fa-star"></i>
            <span>品质越高的天赋越稀有</span>
          </div>
        </div>
      </div>

      <!-- 底部操作栏 -->
      <div class="action-bar">
        <button class="action-btn back-btn" @click="handleBack" @mouseenter="soundManager.playHover()">
          <i class="fas fa-arrow-left"></i>
          <span>返回</span>
        </button>

        <button
          class="action-btn next-btn"
          @click="handleNext"
          @mouseenter="soundManager.playHover()"
        >
          <span>下一步</span>
          <i class="fas fa-arrow-right"></i>
          <div class="btn-glow"></div>
        </button>
      </div>
    </div>

    <!-- 天赋详情弹窗 -->
    <Transition name="detail-popup">
      <div
        v-if="showTalentDetail"
        class="talent-detail-popup"
        @click.stop
      >
        <div class="detail-content" :class="`rarity-${detailTalent?.rarity}`">
          <div class="detail-header">
            <div class="detail-icon" :class="`rarity-${detailTalent?.rarity}`">
              <i :class="detailTalent?.icon"></i>
            </div>
            <div class="detail-title">
              <div class="rarity-label" :class="`rarity-${detailTalent?.rarity}`">
                {{ getRarityName(detailTalent?.rarity) }}
              </div>
              <h3>{{ detailTalent?.name }}</h3>
            </div>
            <button class="detail-close" @click="closeTalentDetail">
              <i class="fas fa-times"></i>
            </button>
          </div>
          
          <div class="detail-body">
            <!-- 天赋效果 -->
            <div class="detail-section">
              <div class="section-label">
                <i class="fas fa-scroll"></i>
                <span>天赋效果</span>
              </div>
              <p class="section-text">{{ detailTalent?.effect }}</p>
            </div>

            <!-- 属性加成 -->
            <div v-if="hasStatBonuses(detailTalent)" class="detail-section">
              <div class="section-label">
                <i class="fas fa-chart-bar"></i>
                <span>属性加成</span>
              </div>
              <div class="detail-stat-bonuses">
                <div
                  v-for="(config, statKey) in statConfig"
                  :key="statKey"
                  class="detail-stat-item"
                  :class="getStatBonusClass(detailTalent?.statBonuses?.[statKey])"
                  v-show="detailTalent?.statBonuses?.[statKey] !== 0 && detailTalent?.statBonuses?.[statKey] !== undefined"
                >
                  <i :class="config.icon" :style="{ color: config.color }"></i>
                  <span class="stat-label">{{ config.name }}</span>
                  <span class="stat-bonus-value">
                    {{ formatStatBonus(detailTalent?.statBonuses?.[statKey]) }}
                  </span>
                </div>
              </div>
            </div>

            <!-- 天赋描述 -->
            <div v-if="detailTalent?.description" class="detail-section">
              <div class="section-label">
                <i class="fas fa-book"></i>
                <span>背景故事</span>
              </div>
              <p class="section-text flavor-text">{{ detailTalent?.description }}</p>
            </div>
          </div>

          <div class="detail-footer">
            <button
              class="detail-select-btn"
              :class="{ 
                'selected': isTalentSelected(detailTalent?.id),
                'disabled': !canSelectTalent && !isTalentSelected(detailTalent?.id)
              }"
              @click="toggleTalentSelection"
            >
              <span v-if="isTalentSelected(detailTalent?.id)">
                <i class="fas fa-check"></i> 已选择
              </span>
              <span v-else-if="canSelectTalent">选择此天赋</span>
              <span v-else>天赋已满</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 点击遮罩层关闭详情弹窗 -->
    <div
      v-if="showTalentDetail"
      class="detail-overlay"
      @click="closeTalentDetail"
    ></div>

    <!-- 天赋包管理弹窗 -->
    <Transition name="modal-fade">
      <div v-if="showPackManager" class="pack-manager-overlay" @click.self="showPackManager = false">
        <div class="pack-manager-modal">
          <div class="modal-header">
            <h3>
              <i class="fas fa-box-open"></i>
              天赋包管理
            </h3>
            <button class="modal-close" @click="showPackManager = false">
              <i class="fas fa-times"></i>
            </button>
          </div>
          
          <div class="modal-body">
            <!-- 天赋包列表 -->
            <div class="pack-list">
              <div
                v-for="pack in talentPacks"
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
                    <span><i class="fas fa-gem"></i> {{ pack.talents?.length || 0 }} 个天赋</span>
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
            
            <!-- 导入天赋包 -->
            <div class="import-pack-section">
              <h4><i class="fas fa-file-import"></i> 导入天赋包</h4>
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
                <span class="import-hint">支持 .json 格式的天赋包文件</span>
              </div>
            </div>
            
            <!-- 创建新天赋包 -->
            <div class="create-pack-section">
              <h4><i class="fas fa-plus-circle"></i> 创建新天赋包</h4>
              <div class="create-pack-form">
                <input
                  v-model="newPackName"
                  type="text"
                  placeholder="天赋包名称"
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

    <!-- 天赋包编辑弹窗 -->
    <Transition name="modal-fade">
      <div v-if="showPackEditor && editingPack" class="pack-editor-overlay" @click.self="showPackEditor = false">
        <div class="pack-editor-modal">
          <div class="modal-header">
            <h3>
              <i class="fas fa-edit"></i>
              编辑天赋包
            </h3>
            <button class="modal-close" @click="showPackEditor = false">
              <i class="fas fa-times"></i>
            </button>
          </div>
          
          <div class="modal-body">
            <div class="editor-form">
              <label>
                <span>天赋包名称</span>
                <input v-model="editingPack.name" type="text" class="pack-input" maxlength="20" />
              </label>
              <label>
                <span>描述</span>
                <input v-model="editingPack.description" type="text" class="pack-input" maxlength="50" />
              </label>
            </div>
            
            <!-- 天赋列表 -->
            <div class="talents-section">
              <div class="talents-header">
                <h4><i class="fas fa-gem"></i> 天赋列表 ({{ filteredEditingTalents.length }}/{{ editingPack.talents?.length || 0 }})</h4>
                <div class="talents-actions">
                  <button class="add-talent-btn" @click="openTalentEditor()">
                    <i class="fas fa-plus"></i>
                    添加天赋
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
                      placeholder="天赋类型(可选，如：战斗、魔法、生存)"
                      maxlength="50"
                    />
                    <button
                      class="ai-generate-btn"
                      @click="generateTalentsWithAI"
                      :disabled="isGeneratingTalents"
                    >
                      <i :class="isGeneratingTalents ? 'fas fa-spinner fa-spin' : 'fas fa-robot'"></i>
                      {{ isGeneratingTalents ? '生成中...' : 'AI生成' }}
                    </button>
                  </div>
                </div>
              </div>
              
              <!-- 品质筛选器 -->
              <div class="rarity-filter">
                <span class="filter-label">品质筛选:</span>
                <div class="filter-buttons">
                  <button
                    class="filter-btn"
                    :class="{ active: talentRarityFilter === 'all' }"
                    @click="talentRarityFilter = 'all'"
                  >
                    全部
                  </button>
                  <button
                    v-for="(config, key) in rarityConfig"
                    :key="key"
                    class="filter-btn"
                    :class="[`rarity-${key}`, { active: talentRarityFilter === key }]"
                    @click="talentRarityFilter = key"
                  >
                    {{ config.name }}
                  </button>
                </div>
              </div>
              
              <div class="talents-list" v-if="filteredEditingTalents.length > 0">
                <div
                  v-for="talent in filteredEditingTalents"
                  :key="talent.id"
                  class="talent-list-item"
                  :class="`rarity-${talent.rarity}`"
                >
                  <div class="talent-list-icon" :class="`rarity-${talent.rarity}`">
                    <i :class="talent.icon"></i>
                  </div>
                  <div class="talent-list-info">
                    <div class="talent-list-name">{{ talent.name }}</div>
                    <div class="talent-list-rarity">{{ getRarityName(talent.rarity) }}</div>
                  </div>
                  <div class="talent-list-actions">
                    <button class="talent-action-btn" @click="openTalentEditor(talent)" title="编辑">
                      <i class="fas fa-edit"></i>
                    </button>
                    <button class="talent-action-btn delete" @click="deleteTalent(talent.id)" title="删除">
                      <i class="fas fa-trash"></i>
                    </button>
                  </div>
                </div>
              </div>
              <div v-else-if="editingPack.talents?.length > 0" class="talents-empty">
                <i class="fas fa-filter"></i>
                <p>没有符合筛选条件的天赋</p>
              </div>
              <div v-else class="talents-empty">
                <i class="fas fa-inbox"></i>
                <p>暂无天赋，点击上方按钮添加</p>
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

    <!-- 天赋编辑弹窗 -->
    <Transition name="modal-fade">
      <div v-if="showTalentEditor && editingTalent" class="talent-editor-overlay" @click.self="showTalentEditor = false">
        <div class="talent-editor-modal">
          <div class="modal-header">
            <h3>
              <i class="fas fa-wand-magic-sparkles"></i>
              {{ editingTalent.name ? '编辑天赋' : '添加天赋' }}
            </h3>
            <button class="modal-close" @click="showTalentEditor = false">
              <i class="fas fa-times"></i>
            </button>
          </div>
          
          <div class="modal-body">
            <div class="talent-form">
              <div class="form-row">
                <label class="form-label">
                  <span>名称 *</span>
                  <input v-model="editingTalent.name" type="text" class="form-input" maxlength="10" placeholder="天赋名称" />
                </label>
                <label class="form-label">
                  <span>品质</span>
                  <select v-model="editingTalent.rarity" class="form-select">
                    <option value="common">平庸</option>
                    <option value="uncommon">常见</option>
                    <option value="rare">稀有</option>
                    <option value="epic">史诗</option>
                    <option value="legendary">传说</option>
                    <option value="mythic">神迹</option>
                  </select>
                </label>
              </div>
              
              <label class="form-label">
                <span>图标</span>
                <input v-model="editingTalent.icon" type="text" class="form-input" placeholder="如: fas fa-star" />
              </label>
              
              <label class="form-label">
                <span>效果 *</span>
                <textarea v-model="editingTalent.effect" class="form-textarea" placeholder="天赋效果描述" rows="2"></textarea>
              </label>
              
              <label class="form-label">
                <span>背景故事</span>
                <textarea v-model="editingTalent.description" class="form-textarea" placeholder="背景故事（可选）" rows="2"></textarea>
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
                      v-model.number="editingTalent.statBonuses[key]"
                      type="number"
                      min="-20"
                      max="20"
                      class="stat-input"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div class="modal-footer">
            <button class="cancel-btn" @click="showTalentEditor = false">取消</button>
            <button class="save-btn" @click="saveTalent" :disabled="!editingTalent.name || !editingTalent.effect">
              <i class="fas fa-save"></i>
              保存天赋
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

    <!-- 天赋抽取动画遮罩层 -->
    <Transition name="drawing-fade">
      <div v-if="isDrawing" class="drawing-overlay" @click="skipDrawingAnimation">
        <div class="drawing-container">
          <!-- 标题 -->
          <div class="drawing-title">
            <i class="fas fa-wand-magic-sparkles"></i>
            <span>天赋抽取中...</span>
          </div>
          
          <!-- 抽取动画卡片区域 -->
          <div class="drawing-cards">
            <div
              v-for="(talent, index) in drawingTalents"
              :key="talent.id"
              class="drawing-card-wrapper"
              :class="{ 'revealed': index < revealedCount }"
              :style="{ '--card-index': index }"
            >
              <!-- 卡片背面 (未揭示) -->
              <div class="card-back">
                <div class="card-back-pattern">
                  <i class="fas fa-question"></i>
                </div>
                <div class="card-back-glow"></div>
              </div>
              
              <!-- 卡片正面 (已揭示) -->
              <div class="card-front" :class="`rarity-${talent.rarity}`">
                <div class="card-front-glow" :class="`rarity-${talent.rarity}`"></div>
                <div class="card-front-border" :class="`rarity-${talent.rarity}`"></div>
                
                <!-- 品质标签 -->
                <div class="drawing-rarity-badge" :class="`rarity-${talent.rarity}`">
                  {{ getRarityName(talent.rarity) }}
                </div>
                
                <div class="drawing-card-content">
                  <div class="drawing-talent-icon" :class="`rarity-${talent.rarity}`">
                    <i :class="talent.icon"></i>
                  </div>
                  <h4 class="drawing-talent-name">{{ talent.name }}</h4>
                  <p class="drawing-talent-effect">{{ truncateText(talent.effect, 30) }}</p>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 跳过提示 -->
          <div class="skip-hint">
            <i class="fas fa-hand-pointer"></i>
            <span>点击任意位置跳过动画</span>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import { soundManager } from '../utils/sound'
import { useAppStore } from '../stores/appStore'
import { useApi } from '../composables/useApi'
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
  raceData: {
    type: Object,
    required: true
  },
  initialData: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['back', 'next'])

// 常量
const maxTalents = 5
const randomCost = 2

// 状态 - 使用初始值恢复之前的选择
const spentPoints = ref(props.initialData?.spentPoints || 0)
const remainingPoints = computed(() => props.totalPoints - spentPoints.value)
const talentPool = ref(props.initialData?.talentPool || [])
const selectedTalents = ref(props.initialData?.selectedTalents || [])
const showTalentDetail = ref(false)
const detailTalent = ref(null)

// 抽取动画状态
const isDrawing = ref(false)
const drawingTalents = ref([])
const revealedCount = ref(0)

// 天赋包管理状态
const talentPacks = ref([])
const currentPackId = ref(null)
const showPackManager = ref(false)
const showPackEditor = ref(false)
const editingPack = ref(null)
const newPackName = ref('')
const newPackDescription = ref('')
const showTalentEditor = ref(false)
const editingTalent = ref(null)
const isGeneratingTalents = ref(false)
const generateCount = ref(5)
const generateTypePrompt = ref('') // AI生成天赋类型提示
const talentRarityFilter = ref('all') // 天赋品质筛选

// 消息弹窗状态
const showMessage = ref(false)
const messageText = ref('')
const messageType = ref('info') // 'info' | 'success' | 'error'

// 导入文件输入引用
const importFileInput = ref(null)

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

// 属性配置
const statConfig = {
  '力量': { name: '力量', icon: 'fas fa-fist-raised', color: '#ef4444' },
  '敏捷': { name: '敏捷', icon: 'fas fa-wind', color: '#22c55e' },
  '体质': { name: '体质', icon: 'fas fa-heart', color: '#ec4899' },
  '智力': { name: '智力', icon: 'fas fa-brain', color: '#3b82f6' },
  '魅力': { name: '魅力', icon: 'fas fa-star', color: '#f59e0b' },
  '法力': { name: '法力', icon: 'fas fa-magic', color: '#8b5cf6' }
}

// 天赋品质配置
const rarityConfig = {
  common: { name: '平庸', weight: 70, color: '#9ca3af' },
  uncommon: { name: '常见', weight: 20, color: '#22c55e' },
  rare: { name: '稀有', weight: 7, color: '#3b82f6' },
  epic: { name: '史诗', weight: 2, color: '#a855f7' },
  legendary: { name: '传说', weight: 0.9, color: '#f59e0b' },
  mythic: { name: '神迹', weight: 0.1, color: '#ef4444' }
}

// 默认天赋数据库（异界转生录天赋包）
const defaultTalentDatabase = [
  // ========== 平庸天赋 (Common) ==========
  {
    id: 'common_1',
    name: '早起的鸟儿',
    rarity: 'common',
    icon: 'fas fa-sun',
    effect: '每天早起时精神略微提升，但容易犯困。',
    description: '你从小就养成了早起的习惯，虽然这让你看起来很勤奋，但下午总是昏昏欲睡。',
    statBonuses: { '智力': 1, '体质': -1 }
  },
  {
    id: 'common_2',
    name: '铁胃',
    rarity: 'common',
    icon: 'fas fa-drumstick-bite',
    effect: '可以消化大部分食物，不易食物中毒。',
    description: '你的胃像是铁打的一样，什么都能吃下去，只是偶尔会消化不良。',
    statBonuses: { '体质': 2, '魅力': -1 }
  },
  {
    id: 'common_3',
    name: '话痨',
    rarity: 'common',
    icon: 'fas fa-comments',
    effect: '交流时更容易获得信息，但有时会说漏嘴。',
    description: '你天生爱说话，任何场合都能找到话题，只是有时候话太多反而惹人烦。',
    statBonuses: { '魅力': 2, '智力': -1 }
  },
  {
    id: 'common_4',
    name: '轻度洁癖',
    rarity: 'common',
    icon: 'fas fa-broom',
    effect: '保持整洁的环境会提升心情，但脏乱环境会影响状态。',
    description: '你对整洁有着不可抑制的追求，房间永远一尘不染。',
    statBonuses: { '智力': 1, '力量': -1 }
  },
  {
    id: 'common_5',
    name: '夜猫子',
    rarity: 'common',
    icon: 'fas fa-moon',
    effect: '夜间行动能力略微提升，但白天容易疲劳。',
    description: '你是个彻头彻尾的夜行动物，太阳对你来说就是天然的安眠药。',
    statBonuses: { '敏捷': 1, '体质': -1 }
  },
  {
    id: 'common_6',
    name: '马虎大意',
    rarity: 'common',
    icon: 'fas fa-dizzy',
    effect: '做事粗心但速度快，偶尔会有意外发现。',
    description: '细节从来不是你的强项，但你总能以惊人的速度完成任务。',
    statBonuses: { '敏捷': 2, '智力': -2 }
  },
  {
    id: 'common_7',
    name: '好奇宝宝',
    rarity: 'common',
    icon: 'fas fa-question-circle',
    effect: '对新事物充满好奇，学习新知识略快。',
    description: '世界上的一切都让你着迷，你总是忍不住想要探索未知。',
    statBonuses: { '智力': 1, '法力': 1, '力量': -1 }
  },
  {
    id: 'common_8',
    name: '厚脸皮',
    rarity: 'common',
    icon: 'fas fa-grin-beam',
    effect: '不易受到言语攻击影响，但有时会让人觉得没礼貌。',
    description: '别人的白眼和嘲笑对你来说就像微风拂面，完全不在意。',
    statBonuses: { '体质': 1, '魅力': -1 }
  },
  
  // ========== 常见天赋 (Uncommon) ==========
  {
    id: 'uncommon_1',
    name: '敏锐直觉',
    rarity: 'uncommon',
    icon: 'fas fa-eye',
    effect: '危险感知能力提升，能提前察觉陷阱和伏击。',
    description: '你的第六感异常敏锐，总能在危险来临前感到不安。',
    statBonuses: { '智力': 2, '敏捷': 1 }
  },
  {
    id: 'uncommon_2',
    name: '快速恢复',
    rarity: 'uncommon',
    icon: 'fas fa-heartbeat',
    effect: '伤口愈合速度略快，休息恢复效果提升。',
    description: '你的身体恢复能力比常人要强，小伤小病总是很快痊愈。',
    statBonuses: { '体质': 3, '法力': -1 }
  },
  {
    id: 'uncommon_3',
    name: '天生神力',
    rarity: 'uncommon',
    icon: 'fas fa-dumbbell',
    effect: '力量略高于常人，能搬动更重的物品。',
    description: '你生来就比同龄人更强壮，这让你在体力劳动中总是游刃有余。',
    statBonuses: { '力量': 3, '敏捷': -1 }
  },
  {
    id: 'uncommon_4',
    name: '灵活身手',
    rarity: 'uncommon',
    icon: 'fas fa-running',
    effect: '身体灵活，闪避能力提升。',
    description: '你的身体柔韧性极佳，能做出常人难以完成的动作。',
    statBonuses: { '敏捷': 3, '力量': -1 }
  },
  {
    id: 'uncommon_5',
    name: '魔力亲和',
    rarity: 'uncommon',
    icon: 'fas fa-hat-wizard',
    effect: '对魔法能量更敏感，学习魔法略快。',
    description: '你似乎天生就与魔法有缘，魔力在你体内流动得格外顺畅。',
    statBonuses: { '法力': 3, '力量': -1 }
  },
  {
    id: 'uncommon_6',
    name: '交际花',
    rarity: 'uncommon',
    icon: 'fas fa-handshake',
    effect: '社交能力提升，更容易获得他人好感。',
    description: '你天生具有亲和力，无论走到哪里都能交到朋友。',
    statBonuses: { '魅力': 3, '智力': -1 }
  },
  {
    id: 'uncommon_7',
    name: '坚韧意志',
    rarity: 'uncommon',
    icon: 'fas fa-shield-alt',
    effect: '精神抗性提升，不易被恐惧和魅惑。',
    description: '你的意志坚定如铁，任何试图动摇你内心的企图都将失败。',
    statBonuses: { '智力': 2, '体质': 1 }
  },
  {
    id: 'uncommon_8',
    name: '幸运儿',
    rarity: 'uncommon',
    icon: 'fas fa-clover',
    effect: '运气略好，关键时刻可能有好事发生。',
    description: '你似乎总是被幸运之神眷顾，总能在关键时刻化险为夷。',
    statBonuses: { '魅力': 1, '敏捷': 1, '智力': 1 }
  },
  
  // ========== 稀有天赋 (Rare) ==========
  {
    id: 'rare_1',
    name: '战斗本能',
    rarity: 'rare',
    icon: 'fas fa-crosshairs',
    effect: '战斗中反应速度大幅提升，能预判敌人动作。',
    description: '战斗对你来说就像呼吸一样自然，你的身体会自动做出最佳反应。',
    statBonuses: { '力量': 3, '敏捷': 3, '智力': -2 }
  },
  {
    id: 'rare_2',
    name: '魔法天才',
    rarity: 'rare',
    icon: 'fas fa-wand-magic-sparkles',
    effect: '魔法学习速度大幅提升，魔法威力增强。',
    description: '魔法对你来说不是学问，而是本能。你能轻松掌握他人需要数年才能学会的法术。',
    statBonuses: { '法力': 5, '智力': 2, '力量': -3 }
  },
  {
    id: 'rare_3',
    name: '铁壁防御',
    rarity: 'rare',
    icon: 'fas fa-shield-virus',
    effect: '物理防御力大幅提升，能承受更大伤害。',
    description: '你的身体异常坚韧，普通的攻击几乎无法对你造成伤害。',
    statBonuses: { '体质': 5, '力量': 2, '敏捷': -3 }
  },
  {
    id: 'rare_4',
    name: '疾风之速',
    rarity: 'rare',
    icon: 'fas fa-bolt',
    effect: '移动速度大幅提升，攻击速度也略有增加。',
    description: '你的速度快如疾风，敌人往往还没反应过来你就已经行动完毕。',
    statBonuses: { '敏捷': 5, '力量': 2, '体质': -3 }
  },
  {
    id: 'rare_5',
    name: '智者之眼',
    rarity: 'rare',
    icon: 'fas fa-glasses',
    effect: '能看穿事物本质，鉴定和分析能力大幅提升。',
    description: '你拥有洞察一切的慧眼，没有什么能逃过你的审视。',
    statBonuses: { '智力': 5, '法力': 2, '力量': -3 }
  },
  {
    id: 'rare_6',
    name: '领袖气质',
    rarity: 'rare',
    icon: 'fas fa-crown',
    effect: '天生具有领导才能，能鼓舞和指挥他人。',
    description: '你天生就是领袖，人们会不自觉地追随你的脚步。',
    statBonuses: { '魅力': 5, '智力': 2, '敏捷': -3 }
  },
  {
    id: 'rare_7',
    name: '再生之力',
    rarity: 'rare',
    icon: 'fas fa-heart-circle-plus',
    effect: '拥有强大的自愈能力，轻伤可自动恢复。',
    description: '你的身体拥有惊人的再生能力，伤口会以肉眼可见的速度愈合。',
    statBonuses: { '体质': 6, '法力': -2, '敏捷': -1 }
  },
  {
    id: 'rare_8',
    name: '元素亲和',
    rarity: 'rare',
    icon: 'fas fa-fire-flame-curved',
    effect: '对元素魔法有天生的亲和力，元素法术威力增强。',
    description: '火焰、冰霜、雷电...这些元素力量都对你格外亲近。',
    statBonuses: { '法力': 4, '智力': 3, '体质': -3 }
  },
  
  // ========== 史诗天赋 (Epic) ==========
  {
    id: 'epic_1',
    name: '龙之血脉',
    rarity: 'epic',
    icon: 'fas fa-dragon',
    effect: '体内流淌着远古龙族的血液，获得龙的部分力量。可抵抗火焰伤害，力量和生命力大幅提升。',
    description: '传说你的祖先曾与龙族有过血脉交融，这份力量如今觉醒在你身上。',
    statBonuses: { '力量': 6, '体质': 6, '法力': 3, '智力': -4, '魅力': -2 }
  },
  {
    id: 'epic_2',
    name: '时间感知',
    rarity: 'epic',
    icon: 'fas fa-hourglass-half',
    effect: '能感知时间的流动，关键时刻时间仿佛变慢。反应速度和预判能力极大提升。',
    description: '你能感知时间的脉动，在危急时刻，世界在你眼中变得缓慢。',
    statBonuses: { '敏捷': 8, '智力': 4, '体质': -3, '法力': -2 }
  },
  {
    id: 'epic_3',
    name: '灵魂共鸣',
    rarity: 'epic',
    icon: 'fas fa-ghost',
    effect: '能与灵魂和亡者交流，获得来自彼岸的知识。魔法能力大幅提升，但生命力略有下降。',
    description: '生与死的界限对你来说只是一道薄纱，你能听到亡者的低语。',
    statBonuses: { '法力': 8, '智力': 5, '体质': -5, '力量': -2 }
  },
  {
    id: 'epic_4',
    name: '完美体魄',
    rarity: 'epic',
    icon: 'fas fa-person-running',
    effect: '身体各项机能都接近人类极限，几乎不会生病，寿命延长。',
    description: '你的身体是造物主的杰作，完美得几乎不真实。',
    statBonuses: { '力量': 5, '敏捷': 5, '体质': 5, '魅力': 2, '智力': -4, '法力': -4 }
  },
  {
    id: 'epic_5',
    name: '命运之子',
    rarity: 'epic',
    icon: 'fas fa-star-of-life',
    effect: '被命运眷顾，在生死关头总能化险为夷。关键时刻有极小概率触发奇迹。',
    description: '命运的丝线在你身上交织，你注定不凡。',
    statBonuses: { '魅力': 6, '智力': 4, '敏捷': 3, '力量': -3, '体质': -2 }
  },
  {
    id: 'epic_6',
    name: '战神传承',
    rarity: 'epic',
    icon: 'fas fa-khanda',
    effect: '继承了远古战神的战斗记忆，武器掌握速度极快，战斗技巧大幅提升。',
    description: '在你握住武器的那一刻，无数战斗的记忆涌入脑海。',
    statBonuses: { '力量': 7, '敏捷': 5, '体质': 3, '法力': -5, '智力': -3 }
  },
  
  // ========== 传说天赋 (Legendary) ==========
  {
    id: 'legendary_1',
    name: '神之宠儿',
    rarity: 'legendary',
    icon: 'fas fa-hand-sparkles',
    effect: '受到某位神明的祝福，神圣魔法威力倍增，能召唤神明的力量进行庇护。但会受到暗属性额外伤害。',
    description: '神明的目光落在你身上，你是被选中的圣者。',
    statBonuses: { '法力': 10, '魅力': 8, '体质': 5, '力量': -5, '敏捷': -3 }
  },
  {
    id: 'legendary_2',
    name: '不死之躯',
    rarity: 'legendary',
    icon: 'fas fa-skull',
    effect: '拥有近乎不死的肉体，致命伤可在数分钟内恢复。但会被圣光灼伤，且无法使用神圣魔法。',
    description: '死亡曾与你擦肩而过，却无法带走你。你的生命力已超越凡人的极限。',
    statBonuses: { '体质': 15, '力量': 5, '法力': -8, '魅力': -5 }
  },
  {
    id: 'legendary_3',
    name: '全知之眼',
    rarity: 'legendary',
    icon: 'fas fa-eye-low-vision',
    effect: '能看穿一切幻象和谎言，洞察隐藏的真相。拥有预知短期未来的能力，但过度使用会导致剧烈头痛。',
    description: '你的双眼映射着真理的光芒，没有什么能在你面前隐藏。',
    statBonuses: { '智力': 12, '法力': 8, '魅力': 3, '力量': -8, '体质': -5 }
  },
  {
    id: 'legendary_4',
    name: '万物之语',
    rarity: 'legendary',
    icon: 'fas fa-language',
    effect: '能理解并使用世间一切语言，包括动物、植物和元素的语言。与万物沟通无障碍。',
    description: '从鸟兽的鸣叫到风的低语，世间万物的声音你都能听懂。',
    statBonuses: { '智力': 8, '魅力': 10, '法力': 5, '力量': -6, '敏捷': -4 }
  },
  {
    id: 'legendary_5',
    name: '虚空行者',
    rarity: 'legendary',
    icon: 'fas fa-circle-nodes',
    effect: '能短暂进入虚空空间，实现瞬间移动。可穿越物理障碍，但使用后需要较长恢复时间。',
    description: '空间对你来说不是障碍，你能在虚空中穿梭自如。',
    statBonuses: { '敏捷': 12, '法力': 8, '智力': 3, '体质': -8, '力量': -5 }
  },
  
  // ========== 神迹天赋 (Mythic) ==========
  {
    id: 'mythic_1',
    name: '创世之力',
    rarity: 'mythic',
    icon: 'fas fa-atom',
    effect: '拥有创造物质的神秘力量，能凭空创造简单物品。创造复杂物品需要大量魔力和精确的意念控制。',
    description: '创世神的力量碎片落入你的灵魂，你拥有了创造的本能。',
    statBonuses: { '法力': 15, '智力': 12, '魅力': 8, '力量': -10, '敏捷': -8, '体质': -5 }
  },
  {
    id: 'mythic_2',
    name: '命运主宰',
    rarity: 'mythic',
    icon: 'fas fa-infinity',
    effect: '能在极限状态下小幅度改变命运走向。每次使用都会消耗大量生命力，过度使用可能导致时间线混乱。',
    description: '命运的丝线在你指尖缠绕，你能轻轻拨动它们，改变未来的走向。',
    statBonuses: { '魅力': 15, '智力': 10, '法力': 10, '力量': -12, '体质': -10, '敏捷': -5 }
  },
  {
    id: 'mythic_3',
    name: '神躯化身',
    rarity: 'mythic',
    icon: 'fas fa-sun',
    effect: '你的身体本身就是神力的容器，所有属性获得巨大提升。但魔法对你的效果减半，且难以获得他人信任。',
    description: '你不是凡人，你的存在本身就是神迹。你的身体散发着难以言喻的神圣气息。',
    statBonuses: { '力量': 10, '敏捷': 10, '体质': 10, '智力': 5, '法力': 5, '魅力': -15 }
  },
  {
    id: 'mythic_4',
    name: '轮回记忆',
    rarity: 'mythic',
    icon: 'fas fa-rotate',
    effect: '继承了前世的全部记忆和部分能力。拥有数百年的知识积累，但有时会被过去的记忆困扰。',
    description: '这不是你第一次来到这个世界，前世的记忆如洪水般涌来。',
    statBonuses: { '智力': 18, '法力': 12, '魅力': 5, '力量': -10, '敏捷': -8, '体质': -8 }
  }
]

// 当前使用的天赋数据库（根据选择的天赋包）
const talentDatabase = ref([...defaultTalentDatabase])

// 默认天赋包ID
const DEFAULT_PACK_ID = 'default_pack'
const LEGACY_DEFAULT_PACK_ID = 'default_talent_pack'

// 初始化天赋包
onMounted(async () => {
  await loadTalentPacks()
})

// 加载天赋包列表
async function loadTalentPacks() {
  const packs = await store.getTalentPacks()
  
  // 如果没有默认包，创建一个；如果有，更新为最新版本
  const defaultPackIndex = packs.findIndex(p => p.id === DEFAULT_PACK_ID)
  const latestDefaultPack = {
    id: DEFAULT_PACK_ID,
    name: '异界转生录天赋包',
    description: '游戏内置的默认天赋包，包含36个精心设计的天赋',
    isDefault: true,
    createdAt: Date.now(),
    talents: [...defaultTalentDatabase]
  }
  
  if (defaultPackIndex === -1) {
    // 没有默认包，创建新的
    await store.saveTalentPack(latestDefaultPack)
    packs.unshift(latestDefaultPack)
    console.log('[TalentSelection] 创建默认天赋包')
  } else {
    // 默认包已存在，更新为最新版本（确保包含最新的天赋数据和属性）
    packs[defaultPackIndex] = latestDefaultPack
    await store.saveTalentPack(latestDefaultPack)
    console.log('[TalentSelection] 更新默认天赋包到最新版本')
  }
  
  talentPacks.value = packs
  
  // 获取当前选中的天赋包
  const savedPackId = await store.getCurrentTalentPackId()
  const normalizedSavedPackId = savedPackId === LEGACY_DEFAULT_PACK_ID ? DEFAULT_PACK_ID : savedPackId
  if (normalizedSavedPackId !== savedPackId) {
    await store.setCurrentTalentPackId(DEFAULT_PACK_ID)
  }

  if (normalizedSavedPackId && packs.some(p => p.id === normalizedSavedPackId)) {
    currentPackId.value = normalizedSavedPackId
  } else {
    currentPackId.value = DEFAULT_PACK_ID
  }
  
  // 加载当前天赋包的天赋
  await loadCurrentPack()
}

// 加载当前天赋包
async function loadCurrentPack() {
  const pack = talentPacks.value.find(p => p.id === currentPackId.value)
  if (pack) {
    talentDatabase.value = pack.talents || []
  } else {
    talentDatabase.value = [...defaultTalentDatabase]
  }
}

// 切换天赋包
async function switchPack(packId) {
  currentPackId.value = packId
  await store.setCurrentTalentPackId(packId)
  await loadCurrentPack()
  
  // 清空当前的天赋池和已选天赋
  talentPool.value = []
  selectedTalents.value = []
  
  soundManager.playClick()
  showPackManager.value = false
}

async function openPackManagerForAgent() {
  showPackManager.value = true
  showPackEditor.value = false
  return '已打开天赋选择页的天赋包管理弹窗。'
}

async function openPackEditorForAgent(payload = {}) {
  const text = String(payload?.packId || payload?.id || payload?.packName || payload?.name || '').trim().toLowerCase()
  const targetPack = text
    ? talentPacks.value.find((pack) => (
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
    ? `已打开天赋包编辑器「${targetPack.name || targetPack.id || '未命名天赋包'}」。`
    : '已打开新建天赋包编辑器。'
}

// 创建新天赋包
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
    talents: []
  }
  
  await store.saveTalentPack(newPack)
  talentPacks.value.push(newPack)
  
  newPackName.value = ''
  newPackDescription.value = ''
  
  soundManager.playConfirm()
  
  // 自动切换到新包
  await switchPack(newPack.id)
  showPackEditor.value = false
}

// 删除天赋包
async function deletePack(packId) {
  const pack = talentPacks.value.find(p => p.id === packId)
  if (!pack || pack.isDefault) {
    soundManager.playError()
    return
  }
  
  await store.deleteTalentPack(packId)
  talentPacks.value = talentPacks.value.filter(p => p.id !== packId)
  
  // 如果删除的是当前包，切换到默认包
  if (currentPackId.value === packId) {
    await switchPack(DEFAULT_PACK_ID)
  }
  
  soundManager.playClick()
}

// 导出天赋包
function exportPack(pack) {
  if (pack.isDefault) {
    soundManager.playError()
    showMessagePopup('默认天赋包不可导出', 'error')
    return
  }
  
  try {
    // 准备导出数据（排除一些内部字段）
    const exportData = {
      name: pack.name,
      description: pack.description || '',
      talents: pack.talents || [],
      exportedAt: new Date().toISOString(),
      version: '1.0'
    }
    
    // 创建Blob并下载
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `天赋包_${pack.name}_${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    soundManager.playSuccess()
    showMessagePopup(`天赋包"${pack.name}"导出成功！`, 'success')
  } catch (e) {
    console.error('导出天赋包失败:', e)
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
    
    // 验证导入数据格式
    if (!importData.name || !Array.isArray(importData.talents)) {
      throw new Error('无效的天赋包格式：缺少必要字段')
    }
    
    // 检查是否已存在同名天赋包
    const existingPack = talentPacks.value.find(p => p.name === importData.name)
    let finalName = importData.name
    if (existingPack) {
      // 添加后缀避免重名
      finalName = `${importData.name}_导入_${Date.now().toString(36)}`
    }
    
    // 创建新天赋包
    const newPack = {
      id: store.generateId(),
      name: finalName,
      description: importData.description || '',
      isDefault: false,
      createdAt: Date.now(),
      talents: importData.talents.map(talent => ({
        ...talent,
        id: store.generateId() // 为每个天赋生成新ID避免冲突
      }))
    }
    
    // 保存天赋包
    await store.saveTalentPack(newPack)
    talentPacks.value.push(newPack)
    
    soundManager.playSuccess()
    showMessagePopup(`成功导入天赋包"${finalName}"，包含 ${newPack.talents.length} 个天赋！`, 'success')
    
    // 清空文件输入以便再次选择同一文件
    event.target.value = ''
    
  } catch (e) {
    console.error('导入天赋包失败:', e)
    soundManager.playError()
    showMessagePopup('导入失败: ' + e.message, 'error')
    event.target.value = ''
  }
}

// 打开天赋包编辑器
function openPackEditor(pack = null) {
  if (pack) {
    editingPack.value = { ...pack }
  } else {
    editingPack.value = null
    newPackName.value = ''
    newPackDescription.value = ''
  }
  showPackEditor.value = true
}

// 保存天赋包编辑
async function savePackEdit() {
  if (editingPack.value) {
    await store.saveTalentPack(editingPack.value)
    const index = talentPacks.value.findIndex(p => p.id === editingPack.value.id)
    if (index !== -1) {
      talentPacks.value[index] = { ...editingPack.value }
    }
    if (currentPackId.value === editingPack.value.id) {
      await loadCurrentPack()
    }
    soundManager.playConfirm()
  }
  showPackEditor.value = false
  editingPack.value = null
}

// 打开天赋编辑器
function openTalentEditor(talent = null) {
  if (talent) {
    editingTalent.value = { ...talent }
  } else {
    editingTalent.value = {
      id: store.generateId(),
      name: '',
      rarity: 'common',
      icon: 'fas fa-star',
      effect: '',
      description: '',
      statBonuses: {
        '力量': 0,
        '敏捷': 0,
        '体质': 0,
        '智力': 0,
        '魅力': 0,
        '法力': 0
      }
    }
  }
  showTalentEditor.value = true
}

// 保存天赋
async function saveTalent() {
  if (!editingTalent.value || !editingTalent.value.name.trim()) {
    soundManager.playError()
    return
  }
  
  const pack = talentPacks.value.find(p => p.id === currentPackId.value)
  if (!pack) {
    soundManager.playError()
    return
  }
  
  const talentIndex = pack.talents.findIndex(t => t.id === editingTalent.value.id)
  if (talentIndex !== -1) {
    pack.talents[talentIndex] = { ...editingTalent.value }
  } else {
    pack.talents.push({ ...editingTalent.value })
  }
  
  await store.saveTalentPack(pack)
  await loadCurrentPack()
  
  showTalentEditor.value = false
  editingTalent.value = null
  soundManager.playConfirm()
}

// 删除天赋
async function deleteTalent(talentId) {
  if (!editingPack.value) return
  
  // 从编辑中的天赋包删除天赋
  editingPack.value.talents = editingPack.value.talents.filter(t => t.id !== talentId)
  
  // 同步更新到 talentPacks 数组
  const packIndex = talentPacks.value.findIndex(p => p.id === editingPack.value.id)
  if (packIndex !== -1) {
    talentPacks.value[packIndex].talents = [...editingPack.value.talents]
  }
  
  // 保存到数据库
  await store.saveTalentPack(editingPack.value)
  
  // 如果是当前使用的天赋包，重新加载
  if (currentPackId.value === editingPack.value.id) {
    await loadCurrentPack()
  }
  
  soundManager.playClick()
}

// AI生成天赋
async function generateTalentsWithAI() {
  if (isGeneratingTalents.value) return
  
  const apiConfig = store.currentApiConfig
  if (!apiConfig.key) {
    soundManager.playError()
    showMessagePopup('请先在设置中配置API密钥', 'error')
    return
  }
  
  soundManager.playClick()
  isGeneratingTalents.value = true
  
  try {
    const count = Math.min(Math.max(1, generateCount.value), 20)
    
    // 构建类型提示
    const typeHint = generateTypePrompt.value.trim()
      ? `\n\n特别要求：请围绕"${generateTypePrompt.value.trim()}"这个主题来设计天赋，天赋的效果和描述都应该与此主题相关。`
      : ''
    
    const prompt = `你是一个异世界转生游戏的天赋设计师。请为游戏设计${count}个独特的天赋。

天赋品质分为6个等级：
- common（平庸）：普通的小特点，属性加成很少
- uncommon（常见）：比较有用的特点，属性加成略多
- rare（稀有）：明显有益的天赋，属性加成较高
- epic（史诗）：非常强大的天赋，属性加成很高但可能有代价
- legendary（传说）：极其强大的天赋，属性加成极高但通常有负面效果
- mythic（神迹）：改变游戏规则的天赋，属性加成最高但代价也最大

六大属性：力量、敏捷、体质、智力、魅力、法力

请返回一个JSON数组，每个天赋包含：
- name: 天赋名称（中文，2-6个字）
- rarity: 品质（common/uncommon/rare/epic/legendary/mythic）
- icon: FontAwesome图标类名（如 fas fa-star）
- effect: 效果描述（中文，30-80字）
- description: 背景故事（中文，20-50字，可选）
- statBonuses: 属性加成对象，每个属性-20到+20的整数

请确保天赋设计有创意、平衡且有趣。品质分布建议：${count <= 5 ? '以常见和稀有为主' : '各品质都有一些，高品质较少'}${typeHint}

只返回JSON数组，不要其他内容。`

    const callConfig = {
      ...apiConfig,
      skipPromptBuild: true,
      temperature: apiConfig.temperature !== undefined ? apiConfig.temperature : 0.7
    }
    
    const messages = [
      { role: 'system', content: '你是一个专业的游戏设计师，擅长设计有创意的天赋系统。请只返回JSON数组，不要任何其他内容。' },
      { role: 'user', content: prompt }
    ]
    
    const response = await callAI(callConfig, messages)
    const content = response.content || ''
    await processGeneratedTalents(content, count)
    
  } catch (e) {
    console.error('AI生成天赋失败:', e)
    soundManager.playError()
    showMessagePopup(`生成失败: ${e.message}`, 'error')
  } finally {
    isGeneratingTalents.value = false
  }
}

// 处理生成的天赋内容
async function processGeneratedTalents(content, expectedCount) {
  if (!content) {
    throw new Error('API返回内容为空')
  }
  
  // 解析JSON
  const jsonMatch = content.match(/\[[\s\S]*\]/)
  if (!jsonMatch) {
    throw new Error('无法解析天赋数据')
  }
  
  const generatedTalents = JSON.parse(jsonMatch[0])
  
  // 添加ID并保存到当前包
  const pack = talentPacks.value.find(p => p.id === currentPackId.value)
  if (pack) {
    for (const talent of generatedTalents) {
      talent.id = store.generateId()
      // 确保statBonuses格式正确
      if (!talent.statBonuses) {
        talent.statBonuses = { '力量': 0, '敏捷': 0, '体质': 0, '智力': 0, '魅力': 0, '法力': 0 }
      }
      pack.talents.push(talent)
    }
    
    // 更新editingPack以便UI刷新
    if (editingPack.value && editingPack.value.id === pack.id) {
      editingPack.value = { ...pack }
    }
    
    await store.saveTalentPack(pack)
    await loadCurrentPack()
    
    soundManager.playSuccess()
    showMessagePopup(`成功生成 ${generatedTalents.length} 个天赋！`, 'success')
  }
}

// 获取当前天赋包名称
const currentPackName = computed(() => {
  const pack = talentPacks.value.find(p => p.id === currentPackId.value)
  return pack?.name || '未选择'
})

// 筛选编辑中的天赋列表
const filteredEditingTalents = computed(() => {
  if (!editingPack.value?.talents) return []
  if (talentRarityFilter.value === 'all') {
    return editingPack.value.talents
  }
  return editingPack.value.talents.filter(t => t.rarity === talentRarityFilter.value)
})

// 计算属性
const canSelectTalent = computed(() => {
  return selectedTalents.value.length < maxTalents
})

// 计算已选天赋的总属性加成
const totalStatBonuses = computed(() => {
  const totals = {
    '力量': 0,
    '敏捷': 0,
    '体质': 0,
    '智力': 0,
    '魅力': 0,
    '法力': 0
  }
  
  selectedTalents.value.forEach(talent => {
    if (talent.statBonuses) {
      for (const [key, value] of Object.entries(talent.statBonuses)) {
        if (totals[key] !== undefined) {
          totals[key] += value
        }
      }
    }
  })
  
  return totals
})

// 方法
function getParticleStyle(index) {
  const random = (min, max) => Math.random() * (max - min) + min
  return {
    left: `${random(0, 100)}%`,
    top: `${random(0, 100)}%`,
    animationDelay: `${random(0, 5)}s`,
    animationDuration: `${random(3, 6)}s`
  }
}

function getRarityName(rarity) {
  return rarityConfig[rarity]?.name || '未知'
}

function truncateText(text, maxLength) {
  if (!text) return ''
  return text.length > maxLength ? text.slice(0, maxLength) + '...' : text
}

function hasStatBonuses(talent) {
  if (!talent?.statBonuses) return false
  return Object.values(talent.statBonuses).some(v => v !== 0)
}

function getVisibleBonuses(talent) {
  if (!talent?.statBonuses) return {}
  const bonuses = {}
  for (const [key, value] of Object.entries(talent.statBonuses)) {
    if (value !== 0) {
      bonuses[key] = value
    }
  }
  // 只返回前3个
  const entries = Object.entries(bonuses).slice(0, 3)
  return Object.fromEntries(entries)
}

function formatStatBonus(value) {
  if (value === undefined || value === null) return ''
  return value > 0 ? `+${value}` : `${value}`
}

function getStatBonusClass(value) {
  if (value > 0) return 'positive'
  if (value < 0) return 'negative'
  return 'neutral'
}

function isTalentSelected(talentId) {
  return selectedTalents.value.some(t => t.id === talentId)
}

async function handleRandomTalents() {
  if (remainingPoints.value < randomCost || selectedTalents.value.length >= maxTalents) {
    soundManager.playError()
    return
  }

  // 构建可抽取天赋池（排除已选天赋）
  const selectedIds = new Set(selectedTalents.value.map(t => t.id))
  const availableTalents = talentDatabase.value.filter(t => t && t.id && !selectedIds.has(t.id))

  if (availableTalents.length === 0) {
    soundManager.playError()
    showMessagePopup('当前天赋包没有可抽取的新天赋，请先添加天赋后再试', 'error')
    return
  }

  const drawCount = Math.min(5, availableTalents.length)
  if (drawCount < 5) {
    showMessagePopup(`当前天赋包可用天赋不足5个，本次将抽取${drawCount}个。`, 'info')
  }

  soundManager.playDifficultySelect()
  spentPoints.value += randomCost

  // 根据概率随机选择可用数量的天赋
  const newPool = []
  const usedIds = new Set(selectedIds)

  while (newPool.length < drawCount) {
    const talent = getRandomTalent(usedIds)
    if (!talent) break

    usedIds.add(talent.id)
    newPool.push({ ...talent })
  }

  if (newPool.length === 0) {
    // 兜底：抽取失败时返还消耗
    spentPoints.value -= randomCost
    soundManager.playError()
    showMessagePopup('抽取失败：没有可用天赋', 'error')
    return
  }

  // 开始抽取动画
  isDrawing.value = true
  drawingTalents.value = newPool
  revealedCount.value = 0
  
  // 等待动画容器渲染
  await nextTick()
  
  // 逐个揭示天赋
  for (let i = 0; i < newPool.length; i++) {
    await new Promise(resolve => setTimeout(resolve, 300))
    revealedCount.value = i + 1
    // 根据品质播放不同音效
    const rarity = newPool[i].rarity
    if (rarity === 'mythic' || rarity === 'legendary') {
      soundManager.playSuccess()
    } else if (rarity === 'epic' || rarity === 'rare') {
      soundManager.playConfirm()
    } else {
      soundManager.playClick()
    }
  }
  
  // 等待最后一张卡片动画完成
  await new Promise(resolve => setTimeout(resolve, 800))
  
  // 结束动画，更新天赋池
  isDrawing.value = false
  talentPool.value = newPool
  drawingTalents.value = []
  revealedCount.value = 0
}

function skipDrawingAnimation() {
  if (!isDrawing.value) return
  
  // 立即显示所有天赋
  revealedCount.value = drawingTalents.value.length
  
  // 短暂延迟后结束动画
  setTimeout(() => {
    isDrawing.value = false
    talentPool.value = [...drawingTalents.value]
    drawingTalents.value = []
    revealedCount.value = 0
  }, 300)
}

function getRandomTalent(excludedIds = new Set()) {
  const availableTalents = talentDatabase.value.filter(t => t && t.id && !excludedIds.has(t.id))
  if (availableTalents.length === 0) return null

  // 计算总权重
  const totalWeight = Object.values(rarityConfig).reduce((sum, r) => sum + r.weight, 0)
  let random = Math.random() * totalWeight
  
  // 根据权重选择品质
  let selectedRarity = 'common'
  for (const [rarity, config] of Object.entries(rarityConfig)) {
    random -= config.weight
    if (random <= 0) {
      selectedRarity = rarity
      break
    }
  }

  // 从可用天赋中按品质随机选择
  const talentsOfRarity = availableTalents.filter(t => t.rarity === selectedRarity)
  if (talentsOfRarity.length === 0) {
    // 如果没有该品质的天赋，降级到常见
    const commonTalents = availableTalents.filter(t => t.rarity === 'common')
    if (commonTalents.length > 0) {
      return commonTalents[Math.floor(Math.random() * commonTalents.length)]
    }
    // 如果连常见都没有，则在全部可用天赋中随机
    return availableTalents[Math.floor(Math.random() * availableTalents.length)]
  }
  
  return talentsOfRarity[Math.floor(Math.random() * talentsOfRarity.length)]
}

function handleTalentClick(talent) {
  detailTalent.value = talent
  showTalentDetail.value = true
  soundManager.playClick()
}

function handleSelectedTalentClick(talent) {
  // 点击已选天赋查看详情
  detailTalent.value = talent
  showTalentDetail.value = true
  soundManager.playClick()
}

function closeTalentDetail() {
  showTalentDetail.value = false
  detailTalent.value = null
}

function toggleTalentSelection() {
  if (!detailTalent.value) return

  if (isTalentSelected(detailTalent.value.id)) {
    // 取消选择
    removeTalent(detailTalent.value.id)
  } else if (canSelectTalent.value) {
    // 添加选择
    selectedTalents.value.push({ ...detailTalent.value })
    soundManager.playConfirm()
  } else {
    soundManager.playError()
  }
}

function removeTalent(talentId) {
  selectedTalents.value = selectedTalents.value.filter(t => t.id !== talentId)
  soundManager.playClick()
}

function clearSelectedTalents() {
  selectedTalents.value = []
  soundManager.playClick()
}

function handleBack() {
  soundManager.playClick()
  // 传递当前状态给父组件，以便正确恢复点数
  emit('back', {
    talentPool: talentPool.value,
    selectedTalents: selectedTalents.value,
    spentPoints: spentPoints.value,
    pointsCost: spentPoints.value
  })
}

function handleNext() {
  soundManager.playConfirm()
  emit('next', {
    talents: selectedTalents.value,
    talentPool: talentPool.value,
    spentPoints: spentPoints.value,
    remainingPoints: remainingPoints.value,
    pointsCost: spentPoints.value
  })
}

function getAgentState() {
  const talentPoolItems = talentPool.value.map(talent => ({
    id: talent.id,
    name: talent.name,
    rarity: talent.rarity
  }))
  const selectedTalentItems = selectedTalents.value.map(talent => ({
    id: talent.id,
    name: talent.name,
    rarity: talent.rarity
  }))
  const currentPack = talentPacks.value.find((pack) => pack.id === currentPackId.value) || null
  const talentPackItems = talentPacks.value.map((pack) => ({
    id: pack.id,
    name: pack.name || '未命名天赋包',
    description: `${pack.talents?.length || 0} 个天赋${pack.id === currentPackId.value ? '，当前启用' : ''}`
  }))

  let activePanelId = 'create.talent'
  let activePanelLabel = '天赋选择'
  let groups = [
    {
      label: '当前天赋池',
      items: talentPoolItems.map((talent) => ({
        id: talent.id,
        name: talent.name || '未命名天赋',
        description: talent.rarity || ''
      }))
    },
    {
      label: '已选天赋',
      items: selectedTalentItems.map((talent) => ({
        id: talent.id,
        name: talent.name || '未命名天赋',
        description: talent.rarity || ''
      }))
    }
  ].filter((group) => group.items.length > 0)

  if (showPackEditor.value) {
    activePanelId = 'create.talent.pack_editor'
    activePanelLabel = '天赋选择-天赋包编辑'
    groups = [
      {
        label: '当前编辑包',
        items: [{
          name: editingPack.value?.name || newPackName.value || '新建天赋包',
          description: editingPack.value?.description || newPackDescription.value || '可编辑天赋包名称与描述'
        }]
      }
    ]
  } else if (showPackManager.value) {
    activePanelId = 'create.talent.pack_manager'
    activePanelLabel = '天赋选择-天赋包管理'
    groups = [
      {
        label: '天赋包列表',
        items: talentPackItems
      }
    ]
  }

  return {
    activePanelId,
    activePanelLabel,
    remainingPoints: remainingPoints.value,
    spentPoints: spentPoints.value,
    maxTalents: maxTalents.value,
    currentPackId: currentPackId.value,
    currentPackName: currentPack?.name || '',
    talentPool: talentPoolItems,
    selectedTalents: selectedTalentItems,
    talentPacks: talentPackItems,
    groups
  }
}

function normalizeAgentTalentIdentifiers(input) {
  if (Array.isArray(input)) return input
  if (input === undefined || input === null || input === '') return []
  return [input]
}

function findTalentForAgent(identifier) {
  const text = String(identifier ?? '').trim().toLowerCase()
  if (!text) return null

  return talentPool.value.find(talent => (
    String(talent.id || '').trim().toLowerCase() === text ||
    String(talent.name || '').trim().toLowerCase() === text
  )) || talentDatabase.value.find(talent => (
    String(talent.id || '').trim().toLowerCase() === text ||
    String(talent.name || '').trim().toLowerCase() === text
  )) || null
}

async function randomTalentsForAgent() {
  await handleRandomTalents()
  return {
    success: talentPool.value.length > 0,
    state: getAgentState()
  }
}

function selectTalentsForAgent(identifiers = [], options = {}) {
  const clearExisting = options.clearExisting !== false
  if (clearExisting) {
    selectedTalents.value = []
  }

  const candidateIdentifiers = normalizeAgentTalentIdentifiers(identifiers)
  const candidates = candidateIdentifiers.length > 0
    ? candidateIdentifiers.map(item => findTalentForAgent(item)).filter(Boolean)
    : talentPool.value.slice(0, Math.max(0, maxTalents.value - selectedTalents.value.length))

  const selectedIdSet = new Set(selectedTalents.value.map(talent => talent.id))
  candidates.forEach((talent) => {
    if (!talent?.id || selectedIdSet.has(talent.id)) return
    if (selectedTalents.value.length >= maxTalents.value) return
    selectedTalents.value.push({ ...talent })
    selectedIdSet.add(talent.id)
  })

  return {
    success: selectedTalents.value.length > 0,
    state: getAgentState()
  }
}

function submitForAgent() {
  handleNext()
  return { success: true, state: getAgentState() }
}

defineExpose({
  getAgentState,
  openPackManagerForAgent,
  openPackEditorForAgent,
  randomTalentsForAgent,
  selectTalentsForAgent,
  submitForAgent
})
</script>

<style scoped>
.talent-screen {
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
  
  /* 品质颜色 */
  --rarity-common: #9ca3af;
  --rarity-uncommon: #22c55e;
  --rarity-rare: #3b82f6;
  --rarity-epic: #a855f7;
  --rarity-legendary: #f59e0b;
  --rarity-mythic: #ef4444;
  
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

/* 隐藏整个屏幕的滚动条 */
.talent-screen::-webkit-scrollbar {
  display: none;
}

.talent-screen {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

/* 背景层 */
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
  background: rgba(15, 15, 26, 0.75);
}

/* 粒子效果 */
.particles {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.particle {
  position: absolute;
  width: 4px;
  height: 4px;
  background: var(--gold-primary);
  border-radius: 50%;
  opacity: 0;
  animation: particle-float 5s ease-in-out infinite;
}

@keyframes particle-float {
  0%, 100% {
    opacity: 0;
    transform: translateY(0) scale(0.5);
  }
  50% {
    opacity: 0.6;
    transform: translateY(-30px) scale(1);
  }
}

/* 主内容 */
.main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 1200px;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 30px 40px;
  overflow-y: auto;
}

/* 隐藏主内容区域滚动条 */
.main-content::-webkit-scrollbar {
  display: none;
}

.main-content {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

/* 标题区域 */
.header-section {
  text-align: center;
  margin-bottom: 16px;
  flex-shrink: 0;
}

.page-title {
  font-size: 32px;
  color: var(--text-primary);
  margin: 0 0 12px;
  letter-spacing: 4px;
  font-weight: 300;
  text-shadow: 0 2px 10px rgba(0,0,0,0.5);
}

.title-decoration {
  width: 60px;
  height: 3px;
  background: var(--gold-primary);
  margin: 0 auto 10px;
  box-shadow: 0 0 10px var(--gold-glow);
}

.page-subtitle {
  font-size: 11px;
  color: var(--text-dim);
  letter-spacing: 3px;
  margin: 0;
}

/* 状态栏 */
.status-bar {
  display: flex;
  gap: 24px;
  margin-bottom: 20px;
  flex-shrink: 0;
}

.points-display,
.talent-count-display {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 20px;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 25px;
}

.points-icon,
.count-icon {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}

.points-icon {
  color: var(--gold-primary);
}

.count-icon {
  color: var(--rarity-epic);
}

.points-info,
.count-info {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.points-label,
.count-label {
  font-size: 11px;
  color: var(--text-dim);
}

.points-value,
.count-value {
  font-size: 20px;
  font-weight: 700;
  font-family: 'Roboto', sans-serif;
}

.points-value {
  color: var(--gold-light);
}

.points-value.low {
  color: #ff6b6b;
}

.count-value {
  color: var(--text-primary);
}

/* 随机天赋按钮 */
.random-section {
  margin-bottom: 20px;
  text-align: center;
  flex-shrink: 0;
}

.random-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 14px 36px;
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.3) 0%, rgba(168, 85, 247, 0.1) 100%);
  border: 2px solid rgba(168, 85, 247, 0.5);
  border-radius: 30px;
  color: var(--text-primary);
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  overflow: hidden;
}

.random-btn .btn-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.4) 0%, rgba(168, 85, 247, 0.2) 100%);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.random-btn .btn-shine {
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
  transition: left 0.5s ease;
}

.random-btn:not(.disabled):hover .btn-bg {
  opacity: 1;
}

.random-btn:not(.disabled):hover .btn-shine {
  left: 100%;
}

.random-btn:not(.disabled):hover {
  transform: scale(1.02);
  box-shadow: 0 0 30px rgba(168, 85, 247, 0.4);
}

.random-btn i {
  font-size: 20px;
  color: var(--rarity-epic);
  position: relative;
  z-index: 2;
}

.random-btn span {
  position: relative;
  z-index: 2;
}

.random-btn .cost-tag {
  padding: 4px 10px;
  background: rgba(0, 0, 0, 0.4);
  border-radius: 12px;
  font-size: 12px;
  color: var(--gold-light);
}

.random-btn.disabled {
  opacity: 0.5;
  cursor: not-allowed;
  border-color: var(--glass-border);
}

.random-hint {
  margin-top: 10px;
  font-size: 12px;
  color: var(--text-dim);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.random-hint i {
  color: var(--gold-primary);
  opacity: 0.6;
}

.dice-container {
  position: relative;
  z-index: 2;
}

.dice-icon {
  font-size: 22px;
  color: var(--rarity-epic);
  animation: dice-pulse 2s ease-in-out infinite;
}

@keyframes dice-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}

.random-btn:hover .dice-icon {
  animation: dice-shake 0.5s ease-in-out;
}

@keyframes dice-shake {
  0%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(-15deg); }
  75% { transform: rotate(15deg); }
}

.random-btn .cost-tag {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 12px;
  background: rgba(0, 0, 0, 0.4);
  border-radius: 12px;
  font-size: 12px;
  color: var(--gold-light);
}

.random-btn .cost-tag i {
  font-size: 10px;
  color: var(--gold-primary);
}

/* 天赋池区域 */
.talent-pool-section,
.selected-talents-section {
  width: 100%;
  margin-bottom: 16px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.section-header h3 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  font-size: 16px;
  color: var(--gold-light);
  font-weight: 600;
}

.section-header h3 i {
  color: var(--gold-primary);
}

.pool-hint {
  font-size: 12px;
  color: var(--text-dim);
  display: flex;
  align-items: center;
  gap: 6px;
}

.pool-hint i {
  font-size: 10px;
  color: var(--gold-primary);
  opacity: 0.6;
}

.pool-count {
  font-size: 12px;
  color: var(--text-dim);
  font-weight: normal;
}

.selected-count {
  font-size: 13px;
  color: var(--gold-primary);
  font-weight: 700;
  padding: 2px 8px;
  background: rgba(212, 168, 83, 0.15);
  border-radius: 10px;
  margin-left: 4px;
}

.clear-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  background: rgba(248, 113, 113, 0.15);
  border: 1px solid rgba(248, 113, 113, 0.3);
  border-radius: 15px;
  color: #f87171;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.clear-btn:hover {
  background: rgba(248, 113, 113, 0.25);
  border-color: rgba(248, 113, 113, 0.5);
}

/* 天赋池 */
.talent-pool {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 14px;
}

/* 天赋卡片 */
.talent-card {
  position: relative;
  background: var(--glass-bg);
  border-radius: 14px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  overflow: hidden;
  backdrop-filter: blur(10px);
}

.talent-card:hover:not(.selected) {
  transform: translateY(-4px);
  background: rgba(255, 255, 255, 0.1);
}

.talent-card.selected {
  transform: translateY(-4px);
}

.card-glow {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
}

.talent-card:hover .card-glow,
.talent-card.selected .card-glow {
  opacity: 1;
}

.card-border {
  position: absolute;
  inset: 0;
  border-radius: 16px;
  transition: all 0.2s ease;
  pointer-events: none;
}

/* 品质样式 - 增强边框效果 */
.talent-card.rarity-common .card-border {
  border: 2px solid rgba(156, 163, 175, 0.25);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.05);
}
.talent-card.rarity-common.selected .card-border,
.talent-card.rarity-common:hover .card-border {
  border-color: var(--rarity-common);
  box-shadow: 0 0 15px rgba(156, 163, 175, 0.2), inset 0 1px 0 rgba(255,255,255,0.1);
}
.talent-card.rarity-common .card-glow {
  background: radial-gradient(ellipse at center, rgba(156, 163, 175, 0.08) 0%, transparent 70%);
}

.talent-card.rarity-uncommon .card-border {
  border: 2px solid rgba(34, 197, 94, 0.3);
  box-shadow: inset 0 1px 0 rgba(34, 197, 94, 0.1);
}
.talent-card.rarity-uncommon.selected .card-border,
.talent-card.rarity-uncommon:hover .card-border {
  border-color: var(--rarity-uncommon);
  box-shadow: 0 0 18px rgba(34, 197, 94, 0.25), inset 0 1px 0 rgba(34, 197, 94, 0.15);
}
.talent-card.rarity-uncommon .card-glow {
  background: radial-gradient(ellipse at center, rgba(34, 197, 94, 0.1) 0%, transparent 70%);
}

.talent-card.rarity-rare .card-border {
  border: 2px solid rgba(59, 130, 246, 0.35);
  box-shadow: inset 0 1px 0 rgba(59, 130, 246, 0.1);
}
.talent-card.rarity-rare.selected .card-border,
.talent-card.rarity-rare:hover .card-border {
  border-color: var(--rarity-rare);
  box-shadow: 0 0 20px rgba(59, 130, 246, 0.3), inset 0 1px 0 rgba(59, 130, 246, 0.2);
}
.talent-card.rarity-rare .card-glow {
  background: radial-gradient(ellipse at center, rgba(59, 130, 246, 0.12) 0%, transparent 70%);
}

.talent-card.rarity-epic .card-border {
  border: 2px solid rgba(168, 85, 247, 0.4);
  box-shadow: inset 0 1px 0 rgba(168, 85, 247, 0.15);
}
.talent-card.rarity-epic.selected .card-border,
.talent-card.rarity-epic:hover .card-border {
  border-color: var(--rarity-epic);
  box-shadow: 0 0 22px rgba(168, 85, 247, 0.35), inset 0 1px 0 rgba(168, 85, 247, 0.2);
}
.talent-card.rarity-epic .card-glow {
  background: radial-gradient(ellipse at center, rgba(168, 85, 247, 0.15) 0%, transparent 70%);
}

.talent-card.rarity-legendary .card-border {
  border: 2px solid rgba(245, 158, 11, 0.5);
  box-shadow: inset 0 1px 0 rgba(245, 158, 11, 0.2), 0 0 10px rgba(245, 158, 11, 0.15);
}
.talent-card.rarity-legendary.selected .card-border,
.talent-card.rarity-legendary:hover .card-border {
  border-color: var(--rarity-legendary);
  box-shadow: 0 0 28px rgba(245, 158, 11, 0.4), inset 0 1px 0 rgba(245, 158, 11, 0.25);
}
.talent-card.rarity-legendary .card-glow {
  background: radial-gradient(ellipse at center, rgba(245, 158, 11, 0.18) 0%, transparent 70%);
}
.talent-card.rarity-legendary {
  animation: legendary-card-shimmer 3s ease-in-out infinite;
}

@keyframes legendary-card-shimmer {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.05); }
}

.talent-card.rarity-mythic .card-border {
  border: 3px solid rgba(239, 68, 68, 0.5);
  box-shadow: inset 0 1px 0 rgba(239, 68, 68, 0.2), 0 0 15px rgba(239, 68, 68, 0.2);
}
.talent-card.rarity-mythic.selected .card-border,
.talent-card.rarity-mythic:hover .card-border {
  border-color: var(--rarity-mythic);
  box-shadow: 0 0 35px rgba(239, 68, 68, 0.5), inset 0 1px 0 rgba(239, 68, 68, 0.3);
}
.talent-card.rarity-mythic .card-glow {
  background: radial-gradient(ellipse at center, rgba(239, 68, 68, 0.2) 0%, transparent 70%);
}
.talent-card.rarity-mythic {
  animation: mythic-card-pulse 2s ease-in-out infinite;
}

@keyframes mythic-card-pulse {
  0%, 100% {
    filter: brightness(1);
    transform: translateY(0);
  }
  50% {
    filter: brightness(1.08);
  }
}

.talent-card.rarity-mythic:hover {
  animation: none;
}

/* 品质徽章 */
.rarity-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 3px 8px;
  border-radius: 10px;
  font-size: 10px;
  font-weight: 600;
  z-index: 5;
}

.rarity-badge.rarity-common { background: rgba(156, 163, 175, 0.3); color: var(--rarity-common); }
.rarity-badge.rarity-uncommon { background: rgba(34, 197, 94, 0.3); color: var(--rarity-uncommon); }
.rarity-badge.rarity-rare { background: rgba(59, 130, 246, 0.3); color: var(--rarity-rare); }
.rarity-badge.rarity-epic { background: rgba(168, 85, 247, 0.3); color: var(--rarity-epic); }
.rarity-badge.rarity-legendary { background: rgba(245, 158, 11, 0.3); color: var(--rarity-legendary); }
.rarity-badge.rarity-mythic { background: rgba(239, 68, 68, 0.3); color: var(--rarity-mythic); }

/* 选中标记 */
.selected-mark {
  position: absolute;
  top: 8px;
  left: 8px;
  width: 24px;
  height: 24px;
  background: var(--gold-primary);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--bg-dark);
  font-size: 12px;
  z-index: 5;
  box-shadow: 0 2px 8px rgba(212, 168, 83, 0.5);
}

.card-content {
  position: relative;
  z-index: 2;
  padding: 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 8px;
}

.talent-icon-wrapper {
  position: relative;
}

.talent-icon {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 12px;
  transition: all 0.3s ease;
  position: relative;
  z-index: 2;
}

.icon-ring {
  position: absolute;
  inset: -4px;
  border-radius: 16px;
  border: 2px solid transparent;
  opacity: 0;
  transition: all 0.3s ease;
}

.talent-card:hover .icon-ring,
.talent-card.selected .icon-ring {
  opacity: 1;
}

.icon-ring.rarity-common { border-color: rgba(156, 163, 175, 0.4); }
.icon-ring.rarity-uncommon { border-color: rgba(34, 197, 94, 0.4); }
.icon-ring.rarity-rare { border-color: rgba(59, 130, 246, 0.4); }
.icon-ring.rarity-epic { border-color: rgba(168, 85, 247, 0.4); }
.icon-ring.rarity-legendary { border-color: rgba(245, 158, 11, 0.5); box-shadow: 0 0 10px rgba(245, 158, 11, 0.3); }
.icon-ring.rarity-mythic { border-color: rgba(239, 68, 68, 0.5); box-shadow: 0 0 15px rgba(239, 68, 68, 0.4); animation: mythic-ring-glow 2s ease-in-out infinite; }

@keyframes mythic-ring-glow {
  0%, 100% { box-shadow: 0 0 10px rgba(239, 68, 68, 0.3); }
  50% { box-shadow: 0 0 20px rgba(239, 68, 68, 0.6); }
}

.talent-icon.rarity-common { color: var(--rarity-common); }
.talent-icon.rarity-uncommon { color: var(--rarity-uncommon); }
.talent-icon.rarity-rare { color: var(--rarity-rare); }
.talent-icon.rarity-epic { color: var(--rarity-epic); }
.talent-icon.rarity-legendary { color: var(--rarity-legendary); }
.talent-icon.rarity-mythic { color: var(--rarity-mythic); }

.talent-name {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.talent-effect {
  margin: 0;
  font-size: 11px;
  color: var(--text-secondary);
  line-height: 1.4;
  min-height: 32px;
}

/* 属性预览 */
.stat-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  justify-content: center;
  margin-top: 4px;
}

.stat-tag {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 8px;
  font-weight: 500;
}

.stat-tag.positive {
  background: rgba(34, 197, 94, 0.2);
  color: #4ade80;
}

.stat-tag.negative {
  background: rgba(248, 113, 113, 0.2);
  color: #f87171;
}

/* 已选天赋 */
.selected-talents {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.selected-talent-tag {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 18px;
  background: linear-gradient(135deg, rgba(20, 20, 35, 0.9) 0%, rgba(15, 15, 25, 0.95) 100%);
  border-radius: 16px;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
  overflow: hidden;
}

.selected-talent-tag::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 16px;
  padding: 2px;
  background: linear-gradient(135deg, transparent 0%, transparent 100%);
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
}

.tag-glow {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.15s ease;
  pointer-events: none;
}

.selected-talent-tag:hover .tag-glow {
  opacity: 1;
}

.tag-glow.rarity-common { background: radial-gradient(ellipse at center, rgba(156, 163, 175, 0.1) 0%, transparent 70%); }
.tag-glow.rarity-uncommon { background: radial-gradient(ellipse at center, rgba(34, 197, 94, 0.15) 0%, transparent 70%); }
.tag-glow.rarity-rare { background: radial-gradient(ellipse at center, rgba(59, 130, 246, 0.15) 0%, transparent 70%); }
.tag-glow.rarity-epic { background: radial-gradient(ellipse at center, rgba(168, 85, 247, 0.2) 0%, transparent 70%); }
.tag-glow.rarity-legendary { background: radial-gradient(ellipse at center, rgba(245, 158, 11, 0.25) 0%, transparent 70%); }
.tag-glow.rarity-mythic { background: radial-gradient(ellipse at center, rgba(239, 68, 68, 0.3) 0%, transparent 70%); }

.selected-talent-tag:hover {
  transform: translateY(-2px);
}

.selected-talent-tag:active {
  transform: scale(0.98);
}

/* 已选天赋边框样式 */
.selected-talent-tag.rarity-common {
  border: 2px solid rgba(156, 163, 175, 0.4);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}
.selected-talent-tag.rarity-common:hover {
  border-color: var(--rarity-common);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4), 0 0 15px rgba(156, 163, 175, 0.2);
}

.selected-talent-tag.rarity-uncommon {
  border: 2px solid rgba(34, 197, 94, 0.4);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}
.selected-talent-tag.rarity-uncommon:hover {
  border-color: var(--rarity-uncommon);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4), 0 0 15px rgba(34, 197, 94, 0.3);
}

.selected-talent-tag.rarity-rare {
  border: 2px solid rgba(59, 130, 246, 0.4);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}
.selected-talent-tag.rarity-rare:hover {
  border-color: var(--rarity-rare);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4), 0 0 15px rgba(59, 130, 246, 0.3);
}

.selected-talent-tag.rarity-epic {
  border: 2px solid rgba(168, 85, 247, 0.5);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3), 0 0 10px rgba(168, 85, 247, 0.15);
}
.selected-talent-tag.rarity-epic:hover {
  border-color: var(--rarity-epic);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4), 0 0 20px rgba(168, 85, 247, 0.35);
}

.selected-talent-tag.rarity-legendary {
  border: 2px solid rgba(245, 158, 11, 0.6);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3), 0 0 15px rgba(245, 158, 11, 0.2);
}
.selected-talent-tag.rarity-legendary:hover {
  border-color: var(--rarity-legendary);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4), 0 0 25px rgba(245, 158, 11, 0.4);
}

.selected-talent-tag.rarity-mythic {
  border: 2px solid rgba(239, 68, 68, 0.6);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3), 0 0 20px rgba(239, 68, 68, 0.25);
  animation: mythic-tag-border 2s ease-in-out infinite;
}
.selected-talent-tag.rarity-mythic:hover {
  border-color: var(--rarity-mythic);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4), 0 0 30px rgba(239, 68, 68, 0.5);
}

@keyframes mythic-tag-border {
  0%, 100% {
    border-color: rgba(239, 68, 68, 0.6);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3), 0 0 15px rgba(239, 68, 68, 0.2);
  }
  50% {
    border-color: rgba(239, 68, 68, 0.9);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3), 0 0 25px rgba(239, 68, 68, 0.4);
  }
}

.talent-order {
  width: 22px;
  height: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-size: 11px;
  font-weight: 700;
  position: relative;
  z-index: 2;
}

.talent-order.rarity-common { background: rgba(156, 163, 175, 0.2); color: var(--rarity-common); border: 1px solid rgba(156, 163, 175, 0.3); }
.talent-order.rarity-uncommon { background: rgba(34, 197, 94, 0.2); color: var(--rarity-uncommon); border: 1px solid rgba(34, 197, 94, 0.3); }
.talent-order.rarity-rare { background: rgba(59, 130, 246, 0.2); color: var(--rarity-rare); border: 1px solid rgba(59, 130, 246, 0.3); }
.talent-order.rarity-epic { background: rgba(168, 85, 247, 0.2); color: var(--rarity-epic); border: 1px solid rgba(168, 85, 247, 0.3); }
.talent-order.rarity-legendary { background: rgba(245, 158, 11, 0.2); color: var(--rarity-legendary); border: 1px solid rgba(245, 158, 11, 0.4); }
.talent-order.rarity-mythic { background: rgba(239, 68, 68, 0.2); color: var(--rarity-mythic); border: 1px solid rgba(239, 68, 68, 0.4); }

.talent-icon-small {
  font-size: 16px;
  position: relative;
  z-index: 2;
}

.selected-talent-tag.rarity-common .talent-icon-small { color: var(--rarity-common); }
.selected-talent-tag.rarity-uncommon .talent-icon-small { color: var(--rarity-uncommon); }
.selected-talent-tag.rarity-rare .talent-icon-small { color: var(--rarity-rare); }
.selected-talent-tag.rarity-epic .talent-icon-small { color: var(--rarity-epic); }
.selected-talent-tag.rarity-legendary .talent-icon-small { color: var(--rarity-legendary); text-shadow: 0 0 8px rgba(245, 158, 11, 0.5); }
.selected-talent-tag.rarity-mythic .talent-icon-small { color: var(--rarity-mythic); text-shadow: 0 0 10px rgba(239, 68, 68, 0.6); }

.talent-name-text {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  position: relative;
  z-index: 2;
}

.rarity-indicator {
  font-size: 10px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 10px;
  position: relative;
  z-index: 2;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.rarity-indicator.rarity-common { background: rgba(156, 163, 175, 0.2); color: var(--rarity-common); }
.rarity-indicator.rarity-uncommon { background: rgba(34, 197, 94, 0.2); color: var(--rarity-uncommon); }
.rarity-indicator.rarity-rare { background: rgba(59, 130, 246, 0.2); color: var(--rarity-rare); }
.rarity-indicator.rarity-epic { background: rgba(168, 85, 247, 0.25); color: var(--rarity-epic); }
.rarity-indicator.rarity-legendary { background: rgba(245, 158, 11, 0.25); color: var(--rarity-legendary); }
.rarity-indicator.rarity-mythic { background: rgba(239, 68, 68, 0.25); color: var(--rarity-mythic); }

.remove-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  margin-left: 6px;
  padding: 0;
  background: rgba(248, 113, 113, 0.15);
  border: 1px solid rgba(248, 113, 113, 0.3);
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
  z-index: 5;
  flex-shrink: 0;
}

.remove-btn i {
  font-size: 10px;
  color: rgba(248, 113, 113, 0.7);
  transition: all 0.2s ease;
}

.remove-btn:hover {
  background: rgba(248, 113, 113, 0.3);
  border-color: rgba(248, 113, 113, 0.6);
  transform: scale(1.1);
}

.remove-btn:hover i {
  color: #f87171;
}

.remove-btn:active {
  transform: scale(0.95);
}

/* 属性总计 */
.total-bonuses {
  margin-top: 16px;
  padding: 14px 18px;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.08) 0%, rgba(212, 168, 83, 0.02) 100%);
  border: 1px solid rgba(212, 168, 83, 0.2);
  border-radius: 14px;
}

.bonuses-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--gold-light);
  font-weight: 600;
  margin-bottom: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.bonuses-title i {
  color: var(--gold-primary);
}

.bonuses-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.bonus-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 20px;
  font-size: 12px;
}

.bonus-item i {
  font-size: 12px;
}

.bonus-item span {
  color: var(--text-secondary);
}

.bonus-value {
  font-weight: 700;
  font-family: 'Roboto', monospace;
}

.bonus-item.positive .bonus-value {
  color: #4ade80;
}

.bonus-item.negative .bonus-value {
  color: #f87171;
}

.bonus-item.positive {
  border: 1px solid rgba(74, 222, 128, 0.3);
}

.bonus-item.negative {
  border: 1px solid rgba(248, 113, 113, 0.3);
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 50px 20px;
  color: var(--text-dim);
}

.empty-icon {
  position: relative;
  width: 100px;
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 42px;
  color: var(--gold-primary);
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.15) 0%, rgba(212, 168, 83, 0.05) 100%);
  border: 2px solid rgba(212, 168, 83, 0.3);
  border-radius: 50%;
  margin-bottom: 24px;
}

.empty-glow {
  position: absolute;
  inset: -10px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(212, 168, 83, 0.2) 0%, transparent 70%);
  animation: empty-glow-pulse 3s ease-in-out infinite;
}

@keyframes empty-glow-pulse {
  0%, 100% { opacity: 0.5; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.1); }
}

.empty-state h4 {
  margin: 0 0 8px;
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
}

.empty-state p {
  font-size: 14px;
  margin: 0 0 24px;
  color: var(--text-secondary);
}

.empty-tips {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px 24px;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 14px;
}

.tip-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: var(--text-secondary);
}

.tip-item i {
  width: 20px;
  text-align: center;
  color: var(--gold-primary);
  font-size: 12px;
}

/* 底部操作栏 */
.action-bar {
  margin-top: auto;
  padding-top: 20px;
  display: flex;
  gap: 40px;
  align-items: center;
  flex-shrink: 0;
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

/* 详情弹窗 */
.detail-overlay {
  position: fixed;
  inset: 0;
  z-index: 150;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
}

.talent-detail-popup {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 90%;
  max-width: 420px;
  z-index: 160;
}

.detail-content {
  background: linear-gradient(180deg,
    rgba(30, 25, 20, 0.98) 0%,
    rgba(20, 18, 15, 0.98) 100%
  );
  border-radius: 20px;
  overflow: hidden;
  box-shadow:
    0 25px 60px rgba(0, 0, 0, 0.7),
    0 0 40px rgba(212, 168, 83, 0.15);
  backdrop-filter: blur(20px);
}

.detail-content::before {
  content: '';
  position: absolute;
  inset: 3px;
  border: 1px solid rgba(212, 168, 83, 0.15);
  border-radius: 17px;
  pointer-events: none;
}

/* 品质边框颜色 */
.detail-content.rarity-common { border: 1px solid var(--rarity-common); }
.detail-content.rarity-uncommon { border: 1px solid var(--rarity-uncommon); }
.detail-content.rarity-rare { border: 1px solid var(--rarity-rare); }
.detail-content.rarity-epic { border: 1px solid var(--rarity-epic); }
.detail-content.rarity-legendary { border: 1px solid var(--rarity-legendary); box-shadow: 0 0 30px rgba(245, 158, 11, 0.3); }
.detail-content.rarity-mythic { border: 1px solid var(--rarity-mythic); box-shadow: 0 0 40px rgba(239, 68, 68, 0.4); }

.detail-header {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 20px 22px 18px;
  background: linear-gradient(180deg,
    rgba(212, 168, 83, 0.1) 0%,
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
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 14px;
  flex-shrink: 0;
}

.detail-icon.rarity-common { color: var(--rarity-common); border: 1px solid rgba(156, 163, 175, 0.3); }
.detail-icon.rarity-uncommon { color: var(--rarity-uncommon); border: 1px solid rgba(34, 197, 94, 0.3); }
.detail-icon.rarity-rare { color: var(--rarity-rare); border: 1px solid rgba(59, 130, 246, 0.3); }
.detail-icon.rarity-epic { color: var(--rarity-epic); border: 1px solid rgba(168, 85, 247, 0.3); }
.detail-icon.rarity-legendary { color: var(--rarity-legendary); border: 1px solid rgba(245, 158, 11, 0.3); box-shadow: 0 0 15px rgba(245, 158, 11, 0.2); }
.detail-icon.rarity-mythic { color: var(--rarity-mythic); border: 1px solid rgba(239, 68, 68, 0.3); box-shadow: 0 0 20px rgba(239, 68, 68, 0.3); }

.detail-title {
  flex: 1;
}

.rarity-label {
  font-size: 11px;
  font-weight: 600;
  margin-bottom: 4px;
  letter-spacing: 1px;
}

.rarity-label.rarity-common { color: var(--rarity-common); }
.rarity-label.rarity-uncommon { color: var(--rarity-uncommon); }
.rarity-label.rarity-rare { color: var(--rarity-rare); }
.rarity-label.rarity-epic { color: var(--rarity-epic); }
.rarity-label.rarity-legendary { color: var(--rarity-legendary); }
.rarity-label.rarity-mythic { color: var(--rarity-mythic); }

.detail-title h3 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: var(--text-primary);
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
  color: var(--text-primary);
  transform: rotate(90deg);
}

.detail-body {
  padding: 18px 22px;
  max-height: 300px;
  overflow-y: auto;
}

.detail-body::-webkit-scrollbar {
  width: 4px;
}

.detail-body::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.03);
}

.detail-body::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.5);
  border-radius: 2px;
}

.detail-section {
  margin-bottom: 16px;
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
}

.section-text {
  margin: 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.75);
  line-height: 1.7;
  padding-left: 12px;
  border-left: 2px solid rgba(212, 168, 83, 0.3);
}

.flavor-text {
  font-style: italic;
  color: rgba(255, 255, 255, 0.6);
}

/* 详情属性加成 */
.detail-stat-bonuses {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.detail-stat-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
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
  font-size: 14px;
  width: 18px;
  text-align: center;
}

.stat-label {
  font-size: 12px;
  color: var(--text-secondary);
  flex: 1;
}

.stat-bonus-value {
  font-size: 14px;
  font-weight: 700;
  font-family: 'Roboto', monospace;
}

.detail-stat-item.positive .stat-bonus-value {
  color: #4ade80;
}

.detail-stat-item.negative .stat-bonus-value {
  color: #f87171;
}

.detail-footer {
  display: flex;
  justify-content: center;
  padding: 16px 22px;
  background: rgba(0, 0, 0, 0.2);
  border-top: 1px solid rgba(212, 168, 83, 0.15);
}

.detail-select-btn {
  padding: 12px 40px;
  background: linear-gradient(135deg, var(--gold-primary) 0%, var(--gold-dark) 100%);
  border: none;
  border-radius: 25px;
  color: var(--bg-dark);
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.3s ease;
  letter-spacing: 1px;
}

.detail-select-btn:hover:not(.disabled):not(.selected) {
  transform: scale(1.02);
  box-shadow: 0 6px 20px rgba(212, 168, 83, 0.4);
}

.detail-select-btn.selected {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
}

.detail-select-btn.disabled {
  opacity: 0.4;
  cursor: not-allowed;
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-dim);
}

/* 弹窗动画 */
.detail-popup-enter-active,
.detail-popup-leave-active {
  transition: all 0.3s ease;
}

.detail-popup-enter-from,
.detail-popup-leave-to {
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.9);
}

/* 响应式适配 */
@media (max-width: 1200px) {
  .talent-pool {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 900px) {
  .talent-pool {
    grid-template-columns: repeat(3, 1fr);
  }
  
  .status-bar {
    flex-direction: column;
    gap: 12px;
  }
}

@media (max-width: 768px) {
  .main-content {
    padding: 20px 16px;
  }

  .page-title {
    font-size: 24px;
  }

  .talent-pool {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }

  .talent-card .card-content {
    padding: 12px;
  }

  .talent-icon {
    width: 40px;
    height: 40px;
    font-size: 20px;
  }

  .talent-name {
    font-size: 13px;
  }

  .talent-effect {
    font-size: 10px;
    min-height: 28px;
  }

  .random-btn {
    padding: 12px 24px;
    font-size: 14px;
  }

  .action-bar {
    width: 100%;
    justify-content: space-between;
    padding: 0 10px;
  }

  .detail-stat-bonuses {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .talent-pool {
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .talent-card .card-content {
    padding: 10px;
  }

  .talent-icon {
    width: 36px;
    height: 36px;
    font-size: 18px;
  }

  .talent-name {
    font-size: 12px;
  }

  .rarity-badge {
    font-size: 9px;
    padding: 2px 6px;
  }
}

/* ========== 天赋抽取动画样式 ========== */

/* 抽取遮罩层淡入淡出 */
.drawing-fade-enter-active,
.drawing-fade-leave-active {
  transition: opacity 0.4s ease;
}

.drawing-fade-enter-from,
.drawing-fade-leave-to {
  opacity: 0;
}

/* 抽取遮罩层 */
.drawing-overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.drawing-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 40px;
  padding: 40px;
}

/* 抽取标题 */
.drawing-title {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 28px;
  color: var(--gold-light);
  font-weight: 600;
  letter-spacing: 4px;
  animation: title-pulse 2s ease-in-out infinite;
}

.drawing-title i {
  font-size: 32px;
  color: var(--gold-primary);
  animation: wand-shake 1s ease-in-out infinite;
}

@keyframes title-pulse {
  0%, 100% { opacity: 1; text-shadow: 0 0 10px var(--gold-glow); }
  50% { opacity: 0.8; text-shadow: 0 0 20px var(--gold-glow); }
}

@keyframes wand-shake {
  0%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(-10deg); }
  75% { transform: rotate(10deg); }
}

/* 抽取卡片区域 */
.drawing-cards {
  display: flex;
  gap: 20px;
  perspective: 1200px;
}

/* 单张卡片容器 */
.drawing-card-wrapper {
  width: 160px;
  height: 220px;
  position: relative;
  transform-style: preserve-3d;
  animation: card-float 3s ease-in-out infinite;
  animation-delay: calc(var(--card-index) * 0.15s);
}

@keyframes card-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}

/* 卡片背面 */
.card-back {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #2a2040 0%, #1a1530 100%);
  border: 2px solid rgba(168, 85, 247, 0.5);
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  backface-visibility: hidden;
  transform: rotateY(0deg);
  transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
}

.drawing-card-wrapper.revealed .card-back {
  transform: rotateY(180deg);
}

.card-back-pattern {
  font-size: 48px;
  color: rgba(168, 85, 247, 0.4);
  animation: question-pulse 2s ease-in-out infinite;
}

@keyframes question-pulse {
  0%, 100% { opacity: 0.4; transform: scale(1); }
  50% { opacity: 0.8; transform: scale(1.1); }
}

.card-back-glow {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, rgba(168, 85, 247, 0.2) 0%, transparent 70%);
  animation: glow-pulse 2s ease-in-out infinite;
}

@keyframes glow-pulse {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 1; }
}

/* 卡片正面 */
.card-front {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(30, 25, 20, 0.98) 0%, rgba(20, 18, 15, 0.98) 100%);
  border-radius: 16px;
  backface-visibility: hidden;
  transform: rotateY(-180deg);
  transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
}

.drawing-card-wrapper.revealed .card-front {
  transform: rotateY(0deg);
}

/* 正面光效 */
.card-front-glow {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
}

.drawing-card-wrapper.revealed .card-front-glow {
  opacity: 1;
  animation: reveal-glow 1s ease-out;
}

@keyframes reveal-glow {
  0% { opacity: 1; }
  100% { opacity: 0.5; }
}

.card-front-glow.rarity-common { background: radial-gradient(ellipse at center, rgba(156, 163, 175, 0.15) 0%, transparent 70%); }
.card-front-glow.rarity-uncommon { background: radial-gradient(ellipse at center, rgba(34, 197, 94, 0.2) 0%, transparent 70%); }
.card-front-glow.rarity-rare { background: radial-gradient(ellipse at center, rgba(59, 130, 246, 0.25) 0%, transparent 70%); }
.card-front-glow.rarity-epic { background: radial-gradient(ellipse at center, rgba(168, 85, 247, 0.3) 0%, transparent 70%); }
.card-front-glow.rarity-legendary { background: radial-gradient(ellipse at center, rgba(245, 158, 11, 0.35) 0%, transparent 70%); }
.card-front-glow.rarity-mythic { background: radial-gradient(ellipse at center, rgba(239, 68, 68, 0.4) 0%, transparent 70%); }

/* 正面边框 */
.card-front-border {
  position: absolute;
  inset: 0;
  border-radius: 16px;
  pointer-events: none;
}

.card-front-border.rarity-common { border: 2px solid rgba(156, 163, 175, 0.4); }
.card-front-border.rarity-uncommon { border: 2px solid rgba(34, 197, 94, 0.5); }
.card-front-border.rarity-rare { border: 2px solid rgba(59, 130, 246, 0.5); }
.card-front-border.rarity-epic { border: 2px solid rgba(168, 85, 247, 0.6); }
.card-front-border.rarity-legendary {
  border: 2px solid rgba(245, 158, 11, 0.7);
  box-shadow: 0 0 20px rgba(245, 158, 11, 0.3);
}
.card-front-border.rarity-mythic {
  border: 3px solid rgba(239, 68, 68, 0.8);
  box-shadow: 0 0 30px rgba(239, 68, 68, 0.4);
  animation: mythic-border-pulse 2s ease-in-out infinite;
}

@keyframes mythic-border-pulse {
  0%, 100% { box-shadow: 0 0 20px rgba(239, 68, 68, 0.3); }
  50% { box-shadow: 0 0 40px rgba(239, 68, 68, 0.6); }
}

/* 抽取卡片品质徽章 */
.drawing-rarity-badge {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 10px;
  font-weight: 700;
  z-index: 5;
  letter-spacing: 0.5px;
}

.drawing-rarity-badge.rarity-common { background: rgba(156, 163, 175, 0.3); color: var(--rarity-common); }
.drawing-rarity-badge.rarity-uncommon { background: rgba(34, 197, 94, 0.3); color: var(--rarity-uncommon); }
.drawing-rarity-badge.rarity-rare { background: rgba(59, 130, 246, 0.3); color: var(--rarity-rare); }
.drawing-rarity-badge.rarity-epic { background: rgba(168, 85, 247, 0.3); color: var(--rarity-epic); }
.drawing-rarity-badge.rarity-legendary { background: rgba(245, 158, 11, 0.3); color: var(--rarity-legendary); }
.drawing-rarity-badge.rarity-mythic { background: rgba(239, 68, 68, 0.3); color: var(--rarity-mythic); }

/* 抽取卡片内容 */
.drawing-card-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px 14px;
  text-align: center;
  gap: 10px;
}

.drawing-talent-icon {
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 14px;
  margin-bottom: 4px;
}

.drawing-talent-icon.rarity-common { color: var(--rarity-common); }
.drawing-talent-icon.rarity-uncommon { color: var(--rarity-uncommon); }
.drawing-talent-icon.rarity-rare { color: var(--rarity-rare); }
.drawing-talent-icon.rarity-epic { color: var(--rarity-epic); }
.drawing-talent-icon.rarity-legendary {
  color: var(--rarity-legendary);
  text-shadow: 0 0 15px rgba(245, 158, 11, 0.5);
}
.drawing-talent-icon.rarity-mythic {
  color: var(--rarity-mythic);
  text-shadow: 0 0 20px rgba(239, 68, 68, 0.6);
  animation: mythic-icon-glow 2s ease-in-out infinite;
}

@keyframes mythic-icon-glow {
  0%, 100% { text-shadow: 0 0 15px rgba(239, 68, 68, 0.4); }
  50% { text-shadow: 0 0 30px rgba(239, 68, 68, 0.8); }
}

.drawing-talent-name {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.3;
}

.drawing-talent-effect {
  margin: 0;
  font-size: 11px;
  color: var(--text-secondary);
  line-height: 1.4;
}

/* 跳过提示 */
.skip-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-dim);
  opacity: 0.6;
  animation: hint-fade 2s ease-in-out infinite;
}

.skip-hint i {
  font-size: 14px;
}

@keyframes hint-fade {
  0%, 100% { opacity: 0.4; }
  50% { opacity: 0.8; }
}

/* 揭示时的特效 */
.drawing-card-wrapper.revealed {
  animation: card-reveal 0.6s ease-out;
}

@keyframes card-reveal {
  0% { transform: scale(1); }
  30% { transform: scale(1.08); }
  100% { transform: scale(1); }
}

/* 高品质揭示特效 */
.drawing-card-wrapper.revealed .card-front.rarity-legendary::after,
.drawing-card-wrapper.revealed .card-front.rarity-mythic::after {
  content: '';
  position: absolute;
  inset: -50%;
  background: conic-gradient(from 0deg, transparent, rgba(255, 255, 255, 0.3), transparent);
  animation: shine-rotate 3s linear infinite;
  pointer-events: none;
}

@keyframes shine-rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 抽取动画响应式 */
@media (max-width: 900px) {
  .drawing-cards {
    gap: 14px;
  }
  
  .drawing-card-wrapper {
    width: 130px;
    height: 180px;
  }
  
  .drawing-talent-icon {
    width: 44px;
    height: 44px;
    font-size: 22px;
  }
  
  .drawing-talent-name {
    font-size: 13px;
  }
  
  .drawing-talent-effect {
    font-size: 10px;
  }
  
  .drawing-title {
    font-size: 22px;
  }
}

@media (max-width: 768px) {
  .drawing-cards {
    flex-wrap: wrap;
    justify-content: center;
    max-width: 400px;
    gap: 12px;
  }
  
  .drawing-card-wrapper {
    width: 110px;
    height: 160px;
  }
  
  .drawing-card-content {
    padding: 14px 10px;
    gap: 6px;
  }
  
  .drawing-talent-icon {
    width: 38px;
    height: 38px;
    font-size: 18px;
  }
  
  .drawing-talent-name {
    font-size: 12px;
  }
  
  .drawing-talent-effect {
    font-size: 9px;
  }
  
  .drawing-rarity-badge {
    font-size: 8px;
    padding: 3px 6px;
  }
  
  .drawing-title {
    font-size: 18px;
    gap: 10px;
  }
  
  .drawing-title i {
    font-size: 22px;
  }
  
  .skip-hint {
    font-size: 11px;
  }
}

@media (max-width: 480px) {
  .drawing-container {
    padding: 20px;
    gap: 24px;
  }
  
  .drawing-cards {
    max-width: 280px;
    gap: 8px;
  }
  
  .drawing-card-wrapper {
    width: 85px;
    height: 130px;
  }
  
  .drawing-card-content {
    padding: 10px 6px;
    gap: 4px;
  }
  
  .drawing-talent-icon {
    width: 32px;
    height: 32px;
    font-size: 16px;
    border-radius: 8px;
  }
  
  .drawing-talent-name {
    font-size: 10px;
  }
  
  .drawing-talent-effect {
    display: none;
  }
  
  .drawing-rarity-badge {
    font-size: 7px;
    padding: 2px 5px;
    top: 6px;
    right: 6px;
  }
  
  .card-back-pattern {
    font-size: 32px;
  }
}

/* ========== 天赋包管理样式 ========== */

/* 天赋包选择器按钮 */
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

/* 弹窗通用样式 */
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
.talent-editor-overlay {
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
.talent-editor-modal {
  background: linear-gradient(180deg, rgba(30, 28, 40, 0.98) 0%, rgba(20, 18, 28, 0.98) 100%);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 20px;
  width: 100%;
  max-width: 600px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.5), 0 0 40px rgba(212, 168, 83, 0.1);
  overflow: hidden;
}

.pack-editor-modal,
.talent-editor-modal {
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
  display: none;
}

.modal-body {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 24px;
  background: rgba(0, 0, 0, 0.2);
  border-top: 1px solid rgba(212, 168, 83, 0.15);
}

/* 天赋包列表 */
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

/* 导入天赋包 */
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
  color: var(--rarity-rare);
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
  color: var(--rarity-rare);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.import-pack-btn:hover {
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.3) 0%, rgba(59, 130, 246, 0.15) 100%);
  border-color: var(--rarity-rare);
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(59, 130, 246, 0.3);
}

.import-hint {
  font-size: 12px;
  color: var(--text-dim);
}

/* 创建天赋包 */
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

/* 天赋列表部分 */
.talents-section {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 14px;
  padding: 16px;
}

.talents-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 12px;
}

.talents-header h4 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--gold-light);
}

.talents-header h4 i {
  color: var(--gold-primary);
}

.talents-actions {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

.add-talent-btn {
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

.add-talent-btn:hover {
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
  border-color: var(--rarity-epic);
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
  border-color: var(--rarity-epic);
}

.generate-type-input::placeholder {
  color: var(--text-dim);
  font-size: 12px;
}

/* 品质筛选器样式 */
.rarity-filter {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.filter-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
}

.filter-buttons {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.filter-btn {
  padding: 5px 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 14px;
  color: var(--text-dim);
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.filter-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
}

.filter-btn.active {
  background: rgba(212, 168, 83, 0.2);
  border-color: var(--gold-primary);
  color: var(--gold-light);
}

.filter-btn.rarity-common { border-color: rgba(156, 163, 175, 0.3); }
.filter-btn.rarity-common:hover,
.filter-btn.rarity-common.active {
  background: rgba(156, 163, 175, 0.2);
  border-color: var(--rarity-common);
  color: var(--rarity-common);
}

.filter-btn.rarity-uncommon { border-color: rgba(34, 197, 94, 0.3); }
.filter-btn.rarity-uncommon:hover,
.filter-btn.rarity-uncommon.active {
  background: rgba(34, 197, 94, 0.2);
  border-color: var(--rarity-uncommon);
  color: var(--rarity-uncommon);
}

.filter-btn.rarity-rare { border-color: rgba(59, 130, 246, 0.3); }
.filter-btn.rarity-rare:hover,
.filter-btn.rarity-rare.active {
  background: rgba(59, 130, 246, 0.2);
  border-color: var(--rarity-rare);
  color: var(--rarity-rare);
}

.filter-btn.rarity-epic { border-color: rgba(168, 85, 247, 0.3); }
.filter-btn.rarity-epic:hover,
.filter-btn.rarity-epic.active {
  background: rgba(168, 85, 247, 0.2);
  border-color: var(--rarity-epic);
  color: var(--rarity-epic);
}

.filter-btn.rarity-legendary { border-color: rgba(245, 158, 11, 0.3); }
.filter-btn.rarity-legendary:hover,
.filter-btn.rarity-legendary.active {
  background: rgba(245, 158, 11, 0.2);
  border-color: var(--rarity-legendary);
  color: var(--rarity-legendary);
}

.filter-btn.rarity-mythic { border-color: rgba(239, 68, 68, 0.3); }
.filter-btn.rarity-mythic:hover,
.filter-btn.rarity-mythic.active {
  background: rgba(239, 68, 68, 0.2);
  border-color: var(--rarity-mythic);
  color: var(--rarity-mythic);
}

.ai-generate-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.2) 0%, rgba(168, 85, 247, 0.1) 100%);
  border: 1px solid rgba(168, 85, 247, 0.4);
  border-radius: 8px;
  color: var(--rarity-epic);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.ai-generate-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.3) 0%, rgba(168, 85, 247, 0.15) 100%);
  border-color: var(--rarity-epic);
  box-shadow: 0 0 15px rgba(168, 85, 247, 0.2);
}

.ai-generate-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 天赋列表项 */
.talents-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 300px;
  overflow-y: auto;
}

.talents-list::-webkit-scrollbar {
  width: 4px;
}

.talents-list::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.03);
}

.talents-list::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.3);
  border-radius: 2px;
}

.talent-list-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 10px;
  transition: all 0.2s ease;
}

.talent-list-item:hover {
  background: rgba(255, 255, 255, 0.06);
}

.talent-list-item.rarity-common { border-left: 3px solid var(--rarity-common); }
.talent-list-item.rarity-uncommon { border-left: 3px solid var(--rarity-uncommon); }
.talent-list-item.rarity-rare { border-left: 3px solid var(--rarity-rare); }
.talent-list-item.rarity-epic { border-left: 3px solid var(--rarity-epic); }
.talent-list-item.rarity-legendary { border-left: 3px solid var(--rarity-legendary); }
.talent-list-item.rarity-mythic { border-left: 3px solid var(--rarity-mythic); }

.talent-list-icon {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 8px;
  font-size: 16px;
}

.talent-list-icon.rarity-common { color: var(--rarity-common); }
.talent-list-icon.rarity-uncommon { color: var(--rarity-uncommon); }
.talent-list-icon.rarity-rare { color: var(--rarity-rare); }
.talent-list-icon.rarity-epic { color: var(--rarity-epic); }
.talent-list-icon.rarity-legendary { color: var(--rarity-legendary); }
.talent-list-icon.rarity-mythic { color: var(--rarity-mythic); }

.talent-list-info {
  flex: 1;
}

.talent-list-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.talent-list-rarity {
  font-size: 11px;
  color: var(--text-dim);
}

.talent-list-actions {
  display: flex;
  gap: 6px;
}

.talent-action-btn {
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

.talent-action-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
}

.talent-action-btn.delete:hover {
  background: rgba(239, 68, 68, 0.2);
  border-color: rgba(239, 68, 68, 0.4);
  color: #f87171;
}

.talents-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  color: var(--text-dim);
}

.talents-empty i {
  font-size: 32px;
  margin-bottom: 12px;
  opacity: 0.5;
}

.talents-empty p {
  margin: 0;
  font-size: 14px;
}

/* 天赋编辑表单 */
.talent-form {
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

.form-select {
  cursor: pointer;
}

.form-select option {
  background: var(--bg-dark);
  color: var(--text-primary);
}

.form-textarea {
  resize: vertical;
  min-height: 60px;
  font-family: inherit;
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

/* 响应式调整 */
@media (max-width: 768px) {
  .pack-manager-modal,
  .pack-editor-modal,
  .talent-editor-modal {
    max-width: 95%;
    max-height: 90vh;
  }
  
  .form-row {
    grid-template-columns: 1fr;
  }
  
  .stat-bonuses-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .talents-actions {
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

/* ========== 消息弹窗样式 ========== */

/* 消息弹窗动画 */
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

/* 消息弹窗遮罩层 */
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

/* 消息弹窗主体 */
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
  animation: message-slide-in 0.3s ease;
}

@keyframes message-slide-in {
  from {
    opacity: 0;
    transform: translateY(-20px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

/* 消息类型样式 */
.message-popup.message-info {
  border: 1px solid rgba(59, 130, 246, 0.4);
}

.message-popup.message-success {
  border: 1px solid rgba(34, 197, 94, 0.4);
}

.message-popup.message-error {
  border: 1px solid rgba(239, 68, 68, 0.4);
}

/* 消息图标 */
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

/* 消息文本 */
.message-text {
  flex: 1;
  margin: 0;
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.5;
}

/* 关闭按钮 */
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

/* 消息弹窗响应式 */
@media (max-width: 600px) {
  .message-popup-overlay {
    padding: 60px 16px;
  }
  
  .message-popup {
    min-width: auto;
    width: 100%;
    max-width: calc(100% - 32px);
  }
}
</style>