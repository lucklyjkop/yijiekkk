<template>
  <div class="guild-card-overlay" @click.self="$emit('close')">
    <div class="guild-card" :class="{ 'dark-mode': isDarkMode }">
      <!-- 关闭按钮 -->
      <button class="close-btn" @click="$emit('close')">
        <i class="fas fa-times"></i>
      </button>

      <!-- 顶部 Header 区域 -->
      <header class="card-header">
        <!-- 左上：Logo & 标题 -->
        <div class="header-branding">
          <div class="guild-emblem">
            <img src="/Icons_Essential/v1.2/Icons/Flower2.png" class="emblem-img" style="width: 100%; height: 100%; object-fit: contain;" />
          </div>
          <div class="card-title-block">
            <div class="sub-title">INFORMATION ARCHIVE</div>
            <div class="main-title">信息档案</div>
            <div class="registrant">
              <span class="diamond">◆</span> 注册者 【 <span class="name">{{ playerRealName }}</span> 】
            </div>
          </div>
        </div>

        <!-- 右上：Rank & 状态 -->
        <div class="header-status">
          <div class="rank-stamp">
            <div class="rank-label">RANK</div>
            <div class="rank-value">{{ rankDisplay.en }}</div>
            <div class="rank-kanji">{{ rankDisplay.cn }}</div>
          </div>
          
          <div class="vitals-group">
            <!-- 等级行 -->
            <div class="level-row">
              <span class="label">▶ {{ playerLevelLabel }}</span>
              <div class="level-display">
                <span class="brace">{</span>
                <span class="val">{{ level }}</span>
                <span class="brace">}</span>
              </div>
              <span class="next-exp">Next: {{ nextExp }}</span>
            </div>
            <!-- HP/MP 行 -->
            <div class="bars-row">
              <div class="status-bar hp">
                <span class="label">▶ {{ playerHpLabel }}</span>
                <span class="value-text">
                  <span class="curr">{{ clampedCurrentStats.hp }}</span>
                  <span class="sep">/</span>
                  <span class="max">{{ maxStats.hp }}<span class="suffix">(MAX)</span></span>
                </span>
              </div>
              <div class="status-bar mp">
                <span class="label">▶ {{ playerMpLabel }}</span>
                <span class="value-text">
                  <span class="curr">{{ clampedCurrentStats.mp }}</span>
                  <span class="sep">/</span>
                  <span class="max">{{ maxStats.mp }}<span class="suffix">(MAX)</span></span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <!-- 主体内容区域 -->
      <div class="card-body">
        <!-- 左栏：立绘 -->
        <div class="col-portrait">
          <div class="portrait-frame" @click="openPortraitUpload" :class="{ 'clickable': isPlayerSheet }">
            <img :src="displayPortrait" class="char-img" />
            <div class="portrait-hover-overlay" v-if="isPlayerSheet">
              <i class="fas fa-camera"></i>
              <span>更换形象</span>
            </div>
            <!-- 装饰边框角 -->
            <div class="frame-corner tl"></div>
            <div class="frame-corner tr"></div>
            <div class="frame-corner bl"></div>
            <div class="frame-corner br"></div>
          </div>
        </div>

        <!-- 右栏：详情 -->
        <div class="col-details">
          <!-- 职业 & 经验 -->
          <div class="job-row">
            <div class="job-name">
              <span class="diamond">◆</span> {{ playerJobLabel }} : <span class="val">{{ displayJob }}</span>
            </div>
            <div class="exp-bar-container">
              <span class="label">{{ playerExpLabel }}</span>
              <div class="exp-bar">
                <div class="exp-fill" :style="{ width: expPercentage + '%' }"></div>
              </div>
              <span class="percent">{{ currentExp }}/{{ expCap }}</span>
            </div>
          </div>

          <!-- 动态视窗：根据底部Tab切换 -->
          <div class="viewport-panel">
            
            <!-- 1. 属性视图 (Attributes) -->
            <div v-if="currentTab === 'attributes'" class="tab-view attributes-view">
              <!-- 上半部分：个人资料 & 技能预览 -->
              <div class="split-row">
                <div class="profile-box">
                  <div class="box-label">{{ baseProfileTitle }}</div>
                  <div class="profile-item">▶ {{ playerAgeLabel }} : {{ getDisplayAge() }}</div>
                  <div class="profile-item">▶ 性别 : {{ getDisplayGender() }}</div>
                  <div class="profile-item race-item">
                    ▶ {{ playerRaceLabel }} : {{ getDisplayRace() }}
                    <button class="info-btn race-info-btn" @click.stop="openRaceDetail" title="查看种族详情">
                      <i class="fas fa-info"></i>
                    </button>
                  </div>
                </div>
                
                <div class="skills-preview-box">
                  <!-- 种族特性展示 -->
                  <div class="race-traits-container">
                    <template v-if="raceTraits && raceTraits.length > 0">
                      <div
                        v-for="trait in raceTraits"
                        :key="trait.name || trait"
                        class="trait-bubble"
                        :class="getTraitClass(trait)"
                      >
                        <i :class="getTraitIcon(trait)"></i>
                        <span>{{ typeof trait === 'object' ? trait.name : trait }}</span>
                      </div>
                    </template>
                    <div v-else class="no-traits-text">无种族特性</div>
                  </div>

                  <div class="talent-scroll-list">
                    <div
                      class="skill-pill"
                      v-for="talent in talentsForDisplay"
                      :key="talent.id || talent.name"
                      @click="showTalentDetail(talent)"
                      :title="talent.effect || talent.description || '点击查看详情'"
                    >
                      <i class="fas fa-star"></i>
                      <span class="sp-name">{{ talent.name }}</span>
                    </div>
                    <div v-if="talentsForDisplay.length === 0" class="no-skills">无特殊能力</div>
                  </div>
                </div>
              </div>

              <div class="divider-line"></div>

              <!-- 下半部分：属性列表 & 战斗能力 & 武器 -->
              <div class="split-row bottom">
                <!-- 左侧滚动区域：基础属性 + 战斗属性 -->
                <div class="left-scroll-container">
                  <!-- 基础属性 -->
                  <div class="base-attributes-box">
                    <div class="base-attributes-header">
                      <div class="section-title">▶ {{ baseAttributesTitle }} (Attributes)</div>
                      <span
                        class="attr-point-badge"
                        :class="{ active: availableAttributePoints > 0 }"
                        :title="`当前${availableAttributePointsLabel}: ${availableAttributePoints}`"
                      >
                        <i class="fas fa-gem"></i>
                        <span class="attr-point-value">{{ availableAttributePoints }}</span>
                      </span>
                    </div>
                    <div class="stats-grid" style="margin-top: 10px; padding: 0 5px;">
                      <div class="stat-line" v-for="attr in processedBaseAttributes" :key="attr.key">
                        <span class="stat-diamond" :style="{ color: attr.color }">◆</span>
                        <span class="stat-name" :style="{ color: attr.color }">{{ attr.label }}</span>
                        <div class="crystal-track">
                          <button
                            type="button"
                            class="crystal crystal-btn"
                            v-for="n in 5" 
                            :key="n"
                            :class="{ filled: n <= attr.level, allocatable: canAllocateAttributePoint }"
                            :style="{ '--c-color': attr.color }"
                            :disabled="!canAllocateAttributePoint"
                            :title="canAllocateAttributePoint ? `点击提升 ${attr.name}` : '无可用属性点'"
                            @click="handleAllocateAttributePoint(attr.key)"
                          ></button>
                        </div>
                        <span class="stat-value" :style="{ color: attr.color }">{{ attr.value }}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- 右侧固定：武器性能 -->
                <div class="weapon-box">
                  <div class="section-title">▶ {{ weaponSlotTitle }}</div>
                  <div class="weapon-display" :class="{ 'is-dual': equippedWeaponDisplay.items.length > 1 }">
                    <div class="weapon-list" :class="{ dual: equippedWeaponDisplay.items.length > 1 }">
                      <div class="weapon-chip" v-for="weapon in equippedWeaponDisplay.items" :key="weapon.key">
                        <div class="weapon-chip-label">{{ weapon.label }}</div>
                        <div class="weapon-chip-icon">
                          <i v-if="isIconClass(weapon.icon)" :class="weapon.icon"></i>
                          <span v-else class="emoji-icon">{{ weapon.icon }}</span>
                        </div>
                        <div class="weapon-chip-name">{{ weapon.name }}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 2. 装备视图 -->
            <div v-else-if="currentTab === 'equipment'" class="tab-view equipment-view">
              <div class="view-header">
                <span class="title-text">{{ equipmentListTitle }}</span>
                <div class="header-line"></div>
              </div>
              <div class="equip-grid">
                <div
                  :class="['equip-card', 'clickable', { 'has-item': slot.item, 'two-handed': slot.isTwoHanded }]"
                  v-for="slot in equipmentDisplayEntries"
                  :key="slot.key"
                  @click="handleSlotClick(slot.key)"
                >
                  <div class="slot-icon-bg">
                    <i :class="slot.icon"></i>
                  </div>
                  <div class="equip-info">
                    <span class="slot-label">{{ slot.name }}</span>
                    <span class="equip-item-name" :class="slot.itemQualityClass" :style="slot.itemColorStyle">{{ slot.itemName }}</span>
                  </div>
                  <div class="status-indicator"></div>
                </div>
              </div>
            </div>

            <!-- 3. 物品视图 -->
            <div v-else-if="currentTab === 'inventory'" class="tab-view inventory-view">
              <div class="view-header" style="margin-bottom: 5px;">
                <div class="inv-title-group" style="display: flex; justify-content: space-between; align-items: flex-end;">
                  <span style="font-size: 18px; color: var(--text-main); font-weight: 500;">背包物品 (Inventory)</span>
                  <span class="inv-count" style="font-size: 14px; color: var(--text-main); font-weight: 500;">共 {{ inventory.length }} 件</span>
                </div>
                <div class="header-line" style="height: 1px; background: rgba(139, 69, 19, 0.2); margin: 8px 0 12px 0;"></div>
                <div class="inv-filter-bar" style="display: flex; gap: 8px; flex-wrap: wrap;">
                  <button
                    v-for="cat in inventoryCategories"
                    :key="cat.id"
                    class="filter-chip"
                    :class="{ active: selectedCategory === cat.id }"
                    @click="selectedCategory = cat.id"
                    :style="{
                      borderRadius: '12px', padding: '4px 12px', border: '1px solid rgba(139, 69, 19, 0.4)',
                      background: selectedCategory === cat.id ? '#c6a664' : 'transparent',
                      color: selectedCategory === cat.id ? '#fff' : 'var(--text-main)',
                      fontSize: '12px', cursor: 'pointer', transition: 'all 0.2s',
                      boxShadow: selectedCategory === cat.id ? 'inset 0 0 5px rgba(0,0,0,0.2)' : 'none'
                    }"
                  >{{ cat.name }}</button>
                </div>
              </div>
              <div class="inventory-layout" style="display: flex; gap: 20px; height: calc(100% - 90px); overflow: hidden; margin-top: 10px;">
                <div class="items-grid custom-scrollbar-wrapper" style="display: flex; flex-wrap: wrap; gap: 10px; align-content: flex-start; overflow-y: auto; padding-right: 5px; width: 100%;">
                  <div
                    v-for="(item, idx) in paddedFilteredInventory"
                    :key="idx"
                    class="equip-slot-wrapper"
                    style="cursor: pointer; display: flex; flex-direction: column; align-items: center; width: calc(20% - 8px); box-sizing: border-box;"
                    @click="item ? selectItem(item, idx) : null"
                  >
                    <div
                      class="pixel-slot"
                      style="width: 100%; aspect-ratio: 1/1; background: rgba(0,0,0,0.05); border: 1px solid rgba(139,69,19,0.2); border-radius: 4px; display: flex; justify-content: center; align-items: center; position: relative; box-shadow: inset 0 0 10px rgba(0,0,0,0.03);"
                    >
                      <template v-if="item">
                        <i v-if="item._iconIsClass" :class="item._iconValue" class="slot-item-icon" style="font-size: 24px;" :style="item.color ? { color: item.color } : {}"></i>
                        <span v-else class="slot-item-icon" style="font-size: 24px; font-style: normal;" :style="item.color ? { color: item.color } : {}">{{ item._iconValue }}</span>
                        <div class="item-count-badge" v-if="(item.count || item.数量) > 1" style="position: absolute; bottom: 2px; right: 2px; background: rgba(0,0,0,0.6); color: white; font-size: 10px; padding: 1px 4px; border-radius: 4px;">x{{ item.count || item.数量 }}</div>
                      </template>
                    </div>
                    <div
                      class="equip-name-label"
                      :style="item ? item._nameStyle : { color: 'transparent' }"
                      style="width: 100%; text-align: center; font-size: 11px; margin-top: -1px; background: rgba(255,255,255,0.7); border: 1px solid rgba(139,69,19,0.2); border-top: none; padding: 2px 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; box-sizing: border-box; min-height: 18px;"
                    >
                      {{ item ? item._formattedName : '&nbsp;' }}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 4. 技能视图 -->
            <div v-else-if="currentTab === 'talents'" class="tab-view talents-view custom-scrollbar-wrapper" style="overflow: hidden;">
              <div class="view-header" style="margin-bottom: 10px; display: flex; align-items: center; justify-content: center; position: relative;">
                <div class="header-line" style="flex: 1; height: 2px; background: dashed rgba(139, 69, 19, 0.4); border-top: 2px dashed rgba(139, 69, 19, 0.4); opacity: 0.6;"></div>
                <span style="font-size: 18px; font-weight: bold; letter-spacing: 2px; color: var(--text-main); margin: 0 15px;">• • • SKILL TREE • • •</span>
                <div class="header-line" style="flex: 1; height: 2px; background: dashed rgba(139, 69, 19, 0.4); border-top: 2px dashed rgba(139, 69, 19, 0.4); opacity: 0.6;"></div>
              </div>
              
              <div class="ts-book-container">
                <!-- Left Page: Skill Tree -->
                <div class="ts-list-pane skill-tree-scroll-area custom-scrollbar-wrapper">
                  <div v-if="skillTreeLevels.length > 0" class="skill-tree-canvas">
                    <div v-for="(level, lIndex) in skillTreeLevels" :key="'level-'+lIndex" class="skill-tree-level">
                      <div
                        v-for="(item, iIndex) in level"
                        :key="'node-'+lIndex+'-'+iIndex"
                        class="skill-tree-node"
                        :class="{ 'active': selectedTSItem === item }"
                        @click="selectTSItem(item, item._type)"
                      >
                        <div class="skill-node-icon-wrapper">
                          <img :src="getPlayerDetailSkillIcon(item._name)" class="skill-node-icon" />
                        </div>
                        <div class="skill-node-name">{{ item._name }}</div>
                      </div>
                    </div>
                  </div>
                  <div v-else class="ts-empty">
                    暂无天赋或技能
                  </div>
                </div>
                
                <!-- Right Page: Details -->
                <div class="ts-detail-pane">
                  <div v-if="selectedTSItem" class="ts-detail-content">
                    <div class="ts-detail-header">
                      <div class="ts-detail-visual-icon">
                        <img :src="getPlayerDetailSkillIcon(selectedTSItem.name)" style="width: 48px; height: 48px; object-fit: contain;" />
                      </div>
                      <div class="ts-detail-header-info">
                        <div class="ts-detail-title">{{ selectedTSItem.name }}</div>
                        <div class="ts-detail-tags">
                          <div class="ts-detail-badge" v-if="selectedTSItemType === 'talent'" :class="getTalentQualityClass(selectedTSItem)">
                            {{ selectedTSItem.quality || selectedTSItem.品质 || '普通' }}
                          </div>
                          <div class="ts-detail-badge" v-if="selectedTSItemType === 'skill'">
                            Lv.{{ selectedTSItem.level || 1 }}
                          </div>
                          <div class="ts-stat" v-if="selectedTSItemType === 'skill'"><i class="fas fa-chart-line"></i> 熟练度 {{ selectedTSItem.proficiency || 0 }}%</div>
                          <div class="ts-stat" v-if="selectedTSItemType === 'skill' && selectedTSItem.type"><i class="fas fa-tag"></i> {{ selectedTSItem.type || '主动' }}</div>
                        </div>
                      </div>
                    </div>
                    
                    <div class="ts-desc-box custom-scrollbar-wrapper">
                      <div class="ts-desc-bg-icon">
                        <img :src="getPlayerDetailSkillIcon(selectedTSItem.name)" style="width: 120px; height: 120px; object-fit: contain; opacity: 0.1;" />
                      </div>
                      <div class="ts-detail-desc-card" style="position: relative; z-index: 1;">
                        <div class="ts-detail-desc-title"><i class="fas fa-quote-left"></i> 描述 DESCRIPTION</div>
                        <div class="ts-detail-desc">
                          {{ selectedTSItem.description || selectedTSItem.描述 || selectedTSItem.effect || '暂无详细描述...' }}
                        </div>
                      </div>

                      <div class="ts-detail-bottom-panels" style="position: relative; z-index: 1; margin-top: auto; padding-top: 10px;">
                        <div v-if="selectedTSItemType === 'skill' && selectedTSItem.proficiency !== undefined" class="ts-proficiency-panel">
                          <div class="ts-proficiency-header">
                            <span>熟练度 PROFICIENCY</span>
                            <strong>{{ selectedTSItem.proficiency || 0 }}%</strong>
                          </div>
                          <div class="ts-proficiency-track">
                            <div class="ts-proficiency-fill" :style="{ width: `${selectedTSItem.proficiency || 0}%` }"></div>
                          </div>
                        </div>
                        
                        <div class="ts-detail-effect" v-if="selectedTSItem.effect || selectedTSItem.效果">
                          <span class="ts-effect-label">EFFECT</span>
                          <div class="ts-effect-text">{{ selectedTSItem.effect || selectedTSItem.效果 }}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div v-else class="ts-empty-detail">
                    <i class="fas fa-hand-pointer" style="font-size: 32px; margin-bottom: 10px; opacity: 0.5;"></i>
                    <div>请选择左侧列表中的项目<br>查看详细信息</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 5. 设置视图 -->
            <div v-else-if="currentTab === 'settings'" class="tab-view settings-view">
              <div class="view-header" style="margin-bottom: 12px;">
                <span class="title-text">角色设置</span>
                <div class="header-line"></div>
              </div>

              <div class="settings-form-container">
                <!-- 姓名编辑 -->
                <div class="settings-field-group">
                  <label class="settings-field-label">
                    <img src="/Icons_Essential/v1.2/Icons/Pencil.png" class="settings-field-icon" />
                    <span>角色姓名</span>
                  </label>
                  <div class="settings-input-wrapper">
                    <input
                      type="text"
                      v-model="editPlayerName"
                      class="settings-text-input"
                      placeholder="输入角色姓名..."
                      maxlength="30"
                      @focus="onSettingsFieldFocus"
                    />
                    <span class="settings-char-count">{{ editPlayerName.length }}/30</span>
                  </div>
                </div>

                <!-- 背景/人设编辑 -->
                <div class="settings-field-group">
                  <label class="settings-field-label">
                    <img src="/Icons_Essential/v1.2/Icons/Book.png" class="settings-field-icon" />
                    <span>背景 / 人设</span>
                  </label>
                  <div class="settings-textarea-wrapper">
                    <textarea
                      v-model="editPlayerBackground"
                      class="settings-textarea"
                      placeholder="描述角色的背景故事、性格特点、行为准则..."
                      maxlength="1000"
                      rows="6"
                      @focus="onSettingsFieldFocus"
                    ></textarea>
                    <span class="settings-char-count">{{ editPlayerBackground.length }}/1000</span>
                  </div>
                </div>

                <!-- 保存 / 重置 -->
                <div class="settings-action-bar">
                  <button
                    class="settings-btn settings-btn-reset"
                    @click="resetSettingsFields"
                    :disabled="!settingsFieldsDirty"
                    title="撤销修改"
                  >
                    <i class="fas fa-undo-alt"></i>
                    <span>撤销</span>
                  </button>
                  <button
                    class="settings-btn settings-btn-save"
                    @click="savePlayerSettings"
                    :disabled="!settingsFieldsDirty"
                    title="保存修改"
                  >
                    <i class="fas fa-save"></i>
                    <span>保存修改</span>
                  </button>
                </div>

                <label class="settings-toggle-row" :class="{ active: battleSystemEnabled }">
                  <span class="settings-toggle-title">
                    <img src="/Icons_Essential/v1.2/Icons/Gear.png" class="settings-field-icon" />
                    <span>战斗系统</span>
                  </span>
                  <span class="settings-toggle-copy">
                    <strong>{{ battleSystemEnabled ? '开启' : '关闭' }}</strong>
                    <small>{{ battleSystemEnabled ? '识别战斗标签并切换界面' : '战斗标签按普通剧情处理' }}</small>
                  </span>
                  <input
                    type="checkbox"
                    :checked="battleSystemEnabled"
                    @change="handleBattleSystemToggle"
                  />
                  <span class="settings-toggle-switch" aria-hidden="true"></span>
                </label>

                <!-- 提示信息 -->
                <div class="settings-hint-box">
                  <i class="fas fa-info-circle"></i>
                  <span>修改姓名和人设后，后续发送的 AI 提示词会实时反映最新内容。</span>
                </div>
              </div>
            </div>

          </div> <!-- End Viewport -->
        </div>
      </div>

      <!-- 底部 Footer: 菜单选择 -->
      <div class="card-footer">
        <!-- 统计数据 (钱/讨伐) -->
        <div class="footer-stats">
          <div class="stat-box">
            <span class="label">{{ ownedGoldTitle }}</span>
            <span class="val">{{ gold }} <small>G</small></span>
          </div>
          <div class="stat-box">
            <span class="label">{{ killCountTitle }}</span>
            <span class="val">{{ killCount }} <small>体</small></span>
          </div>
        </div>

        <!-- 菜单导航 -->
        <div class="menu-select-bar">
          <div class="menu-title-deco">
            ▶ MENU SELECT ◀
          </div>
          <div class="menu-icons">
            <button class="menu-btn" :class="{ active: currentTab === 'attributes' }" @click="currentTab = 'attributes'" title="能力">
              <img src="/Icons_Essential/v1.2/Icons/Info.png" class="menu-icon-img" />
              <span class="btn-label">能力</span>
            </button>
            <button class="menu-btn" :class="{ active: currentTab === 'inventory' }" @click="currentTab = 'inventory'" title="道具">
              <img src="/Icons_Essential/v1.2/Icons/Backpack.png" class="menu-icon-img" />
              <span class="btn-label">道具</span>
            </button>
            <button class="menu-btn" :class="{ active: currentTab === 'talents' }" @click="currentTab = 'talents'" title="技能">
              <img src="/Icons_Essential/v1.2/Icons/Book.png" class="menu-icon-img" />
              <span class="btn-label">技能</span>
            </button>
            <button class="menu-btn" :class="{ active: currentTab === 'equipment' }" @click="currentTab = 'equipment'" title="装备">
              <img src="/Icons_Essential/v1.2/Icons/Briefcase.png" class="menu-icon-img" />
              <span class="btn-label">装备</span>
            </button>
            <button class="menu-btn" :class="{ active: currentTab === 'settings' }" @click="currentTab = 'settings'" title="设置">
              <img src="/Icons_Essential/v1.2/Icons/Gear.png" class="menu-icon-img" />
              <span class="btn-label">设置</span>
            </button>
          </div>
        </div>
      </div>

      <!-- 天赋详情弹窗 -->
      <div v-if="selectedTalent" class="talent-detail-modal" @click="selectedTalent = null">
        <div class="td-content" @click.stop>
          <div class="td-header">
            <i class="fas fa-star"></i>
            <span>{{ selectedTalent.name }}</span>
          </div>
          <div class="td-body">
            {{ selectedTalent.effect || selectedTalent.description || '暂无详细描述' }}
          </div>
          <button class="td-close" @click="selectedTalent = null">关闭</button>
        </div>
      </div>

      <!-- 种族详情弹窗 -->
      <div v-if="showRaceModal" class="race-sphere-modal" @click="showRaceModal = false">
        <div class="sphere-scene" @click.stop>
          <!-- 中心光球 -->
          <div class="core-sphere">
            <div class="inner-light"></div>
            <div class="race-title-group">
              <span class="label-tiny">RACE</span>
              <h2 class="race-title-text">{{ getDisplayRace() }}</h2>
            </div>
          </div>
          
          <!-- 环绕轨道 -->
          <div class="orbit-ring">
            <div 
              v-for="(trait, index) in raceTraits" 
              :key="index"
              class="satellite-node"
              :class="getTraitClass(trait)"
              :style="getSatelliteStyle(index, raceTraits.length)"
            >
              <div class="satellite-stabilizer">
                <div class="satellite-body">
                  <i :class="getTraitIcon(trait)"></i>
                  <span class="satellite-label">{{ typeof trait === 'object' ? trait.name : trait }}</span>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 底部描述信息 -->
          <div class="sphere-info-panel" v-if="displayRaceDescription || displayRaceEffect">
            <div class="info-content">
              <p v-if="displayRaceDescription" class="race-desc">{{ displayRaceDescription }}</p>
              <div v-if="displayRaceEffect" class="race-effect">
                <span class="effect-label">EFFECT</span>
                <span>{{ displayRaceEffect }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 物品详情 3D 模态框 -->
      <div v-if="showItemModal && selectedItem" class="item-artifact-modal" @click.self="closeItemDetail">
        <div class="artifact-scene" @click.stop>
          <!-- 背景光效 -->
          <div class="artifact-glow" :style="getItemGlowStyle(selectedItem)"></div>
          
          <!-- 左侧操作按钮 - 装备按钮 (仅玩家可装备物品显示) -->
          <div class="side-action-bubble left" v-if="isPlayerSheet">
            <button v-if="selectedItem._isEquipped" class="bubble-btn unequip-bubble" @click.stop="handleUnequipFromModal">
              <i class="fas fa-arrow-down"></i>
              <span>拆卸</span>
            </button>
            <button v-else-if="isEquippableItem(selectedItem)" class="bubble-btn equip-bubble" @click.stop="handleEquipFromModal">
              <i class="fas fa-hand-holding"></i>
              <span>装备</span>
            </button>
          </div>

          <!-- 左侧数据线与信息 -->
          <div class="data-lines left">
            <div class="line-group top">
              <span class="line-label">TYPE</span>
              <span class="line-value">{{ selectedItem.type || selectedItem.类型 || '道具' }}</span>
              <div class="line-deco"></div>
            </div>
            <div class="line-group bottom">
              <span class="line-label">QUALITY</span>
              <span class="line-value" :class="getItemQualityClass(selectedItem)" :style="getItemColorStyle(selectedItem)">{{ selectedItem.quality || selectedItem.品质 || '普通' }}</span>
              <div class="line-deco"></div>
            </div>
          </div>

          <!-- 中心物品展示核心 -->
          <div class="artifact-core">
            <div class="core-frame" :class="getItemQualityClass(selectedItem)">
              <div class="item-visual">
                <i
                  v-if="isIconClass(getItemDisplayIcon(selectedItem))"
                  :class="getItemDisplayIcon(selectedItem)"
                ></i>
                <span v-else class="emoji-icon">{{ getItemDisplayIcon(selectedItem) }}</span>
              </div>
              <div class="item-count-badge" v-if="selectedItem.count > 1">x{{ selectedItem.count }}</div>
            </div>
            <h2 class="artifact-name" :class="[getItemQualityClass(selectedItem), { 'long-name': isLongItemName(selectedItem) }]" :style="getItemColorStyle(selectedItem)">{{ selectedItem.name || selectedItem.名称 || '未知物品' }}</h2>
          </div>

          <!-- 右侧数据线与信息 -->
          <div class="data-lines right">
            <div class="line-group mid">
              <div class="line-deco"></div>
              <span class="line-label">COUNT</span>
              <span class="line-value">{{ selectedItem.count || selectedItem.数量 || 1 }}</span>
            </div>
          </div>

          <!-- 右侧操作按钮 - 丢弃按钮 (仅玩家物品显示) -->
          <div class="side-action-bubble right" v-if="isPlayerSheet">
            <button class="bubble-btn discard-bubble" @click.stop="handleDiscardFromModal">
              <i class="fas fa-trash-alt"></i>
              <span>丢弃</span>
            </button>
          </div>

          <!-- 底部描述 -->
          <div class="artifact-desc-panel">
            <div class="desc-text">{{ selectedItem.description || selectedItem.描述 || selectedItem.desc || '暂无描述' }}</div>
            <div class="item-effect-display" v-if="selectedItem.effect || selectedItem.效果">
              <span class="effect-label">EFFECT</span>
              <span class="effect-value">{{ selectedItem.effect || selectedItem.效果 }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 头像上传弹窗 -->
      <div v-if="showPortraitUploadModal" class="portrait-upload-modal" @click.self="showPortraitUploadModal = false">
        <div class="pum-content">
          <div class="pum-header">
            <span>更换形象</span>
            <button class="close-btn-mini" @click="showPortraitUploadModal = false"><i class="fas fa-times"></i></button>
          </div>
          <div class="pum-body">
            <PortraitUpload 
              :portraitId="currentPortraitId"
              @change="handlePortraitChange"
              label="上传或拖拽图片"
            />
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useAppStore } from '../stores/appStore'
import { useVariableSystem } from '../composables/useVariableSystem'
import { DLC_UI_LABEL_PATHS, getDlcUiLabel, getDlcVariableDisplayName } from '../utils/dlc-variable-design'
import { useStoryImage } from '../composables/useStoryImage'
import { db } from '../utils/db'
import { getPlayerDetailSkillIcon } from '../utils/player-detail-skill-icons'
import defaultMaleIcon from '../assets/default_male_icon.png'
import defaultFemaleIcon from '../assets/default_female_icon.png'
import PortraitUpload from './PortraitUpload.vue'

const props = defineProps({
  characterData: Object,
  lifeData: Object,
  currentStats: Object,
  portraitUrl: String,
  visible: { type: Boolean, default: true },
  isPlayerSheet: { type: Boolean, default: true } // 是否是玩家面板，NPC面板传 false
})

const emit = defineEmits(['close', 'portrait-change'])

const store = useAppStore()
const variableSystem = useVariableSystem()
const { saveExternalImageToGallery } = useStoryImage()
const isDarkMode = computed(() => store.globalConfig.theme?.adventureTheme === 'dark')
const dlcVariableDesign = computed(() => {
  const configDesign = store.config?.variableSystem?.dlcVariableDesign
  if (configDesign) return configDesign

  const creationDlcSnapshot = Array.isArray(store.gameGlobalVars)
    ? store.gameGlobalVars.find(item => item?.name === 'creationDlcSnapshot')?.value
    : null

  return creationDlcSnapshot?.data?.variableDesign || null
})

function getPlayerFieldLabel(canonicalPath, fallback) {
  return getDlcVariableDisplayName(dlcVariableDesign.value, canonicalPath, fallback) || fallback
}

function getPlayerAttributeLabel(key, fallback = key) {
  return getPlayerFieldLabel(`/player/属性/${key}`, fallback)
}

function getPlayerUiLabel(canonicalPath, fallback) {
  return getDlcUiLabel(dlcVariableDesign.value, canonicalPath, fallback) || fallback
}

function getPlayerEquipmentRootLabel(fallback = '装备列表') {
  return getPlayerFieldLabel('/player/装备列表', fallback) || fallback
}

function getPlayerEquipmentLabel(slotKey, fallback) {
  return getPlayerFieldLabel(`/player/装备列表/${slotKey}`, fallback) || fallback
}

function getPlayerEquipmentKeyCandidates(slotKey) {
  const candidates = [slotKey]

  if (slotKey === 'main_hand') {
    candidates.push('weapon', '右手', '武器', '主手', '单手武器', '双手武器', getPlayerEquipmentLabel('main_hand', '右手'))
  }
  if (slotKey === 'off_hand') {
    candidates.push('左手', '副手', '盾牌', getPlayerEquipmentLabel('off_hand', '左手'))
  }
  if (slotKey === 'head') {
    candidates.push('头部', '头甲', '帽子', getPlayerEquipmentLabel('head', '头部'))
  }
  if (slotKey === 'body') {
    candidates.push('身体', '护甲', '衣服', getPlayerEquipmentLabel('body', '身体'))
  }
  if (slotKey === 'neck') {
    candidates.push('饰品', '项链', '戒指', getPlayerEquipmentLabel('neck', '饰品'))
  }

  return Array.from(new Set(candidates.map(key => String(key ?? '').trim()).filter(Boolean)))
}

function pickEquipmentContainer(...sources) {
  for (const source of sources) {
    if (source && typeof source === 'object' && !Array.isArray(source)) {
      return source
    }
  }
  return {}
}

const showPortraitUploadModal = ref(false)
const skillTimelineState = ref({ x: 0, y: 0, scale: 1, isDragging: false, lastX: 0, lastY: 0, lastDist: 0 })
const cachedRacePacks = ref(null)
let cachedRacePacksPromise = null

function normalizeRaceLookupName(value) {
  if (value && typeof value === 'object') {
    return String(value.name || value.名称 || value.label || '').trim()
  }
  return String(value || '').trim()
}

function getRaceTraitLookupSignature(value) {
  if (!Array.isArray(value) || value.length === 0) return ''
  return value
    .map((trait, index) => {
      if (typeof trait === 'string') return trait.trim()
      if (!trait || typeof trait !== 'object') return `trait-${index + 1}`
      return `${trait.name || trait.名称 || `trait-${index + 1}`}:${trait.type || trait.类型 || 'neutral'}`
    })
    .join('|')
}

async function getCachedRacePacks() {
  if (Array.isArray(cachedRacePacks.value)) {
    return cachedRacePacks.value
  }
  if (!cachedRacePacksPromise) {
    cachedRacePacksPromise = db.getAllRacePacks()
      .then((packs) => {
        const normalized = Array.isArray(packs) ? packs : []
        cachedRacePacks.value = normalized
        return normalized
      })
      .catch((error) => {
        cachedRacePacksPromise = null
        throw error
      })
  }
  return cachedRacePacksPromise
}

function getDistance(touches) {
  const dx = touches[0].clientX - touches[1].clientX
  const dy = touches[0].clientY - touches[1].clientY
  return Math.hypot(dx, dy)
}

function startSkillDrag(e) {
  if (!e.touches) {
    e.preventDefault() // Prevent text selection on mouse drag
    skillTimelineState.value.isDragging = true
    skillTimelineState.value.lastX = e.clientX
    skillTimelineState.value.lastY = e.clientY
  } else {
    skillTimelineState.value.isDragging = true
    if (e.touches.length === 2) {
      skillTimelineState.value.lastDist = getDistance(e.touches)
    } else {
      skillTimelineState.value.lastX = e.touches[0].clientX
      skillTimelineState.value.lastY = e.touches[0].clientY
    }
  }
}

function onSkillDrag(e) {
  if (!skillTimelineState.value.isDragging) return
  
  if (!e.touches) {
    const dx = e.clientX - skillTimelineState.value.lastX
    const dy = e.clientY - skillTimelineState.value.lastY
    skillTimelineState.value.x += dx
    skillTimelineState.value.y += dy
    skillTimelineState.value.lastX = e.clientX
    skillTimelineState.value.lastY = e.clientY
  } else {
    if (e.touches.length === 2) {
      const newDist = getDistance(e.touches)
      const scaleChange = newDist / (skillTimelineState.value.lastDist || 1)
      const newScale = Math.min(Math.max(0.5, skillTimelineState.value.scale * scaleChange), 2)
      skillTimelineState.value.scale = newScale
      skillTimelineState.value.lastDist = newDist
    } else {
      const dx = e.touches[0].clientX - skillTimelineState.value.lastX
      const dy = e.touches[0].clientY - skillTimelineState.value.lastY
      skillTimelineState.value.x += dx
      skillTimelineState.value.y += dy
      skillTimelineState.value.lastX = e.touches[0].clientX
      skillTimelineState.value.lastY = e.touches[0].clientY
    }
  }
}

function onSkillWheel(e) {
  e.preventDefault()
  const delta = e.deltaY > 0 ? -0.1 : 0.1
  const newScale = Math.min(Math.max(0.5, skillTimelineState.value.scale + delta), 2)
  skillTimelineState.value.scale = newScale
}

function endSkillDrag() {
  skillTimelineState.value.isDragging = false
}

function resetSkillView() {
  // Reset to center
  skillTimelineState.value.x = 0
  skillTimelineState.value.y = 0
  skillTimelineState.value.scale = 1
}

function getSkillNodeStyle(index) {
  const layer = Math.floor(index / 3) + 1 // 每层3个节点
  const posInLayer = index % 3
  
  const stepY = -150 // 向上排布
  const stepX = 180 // 水平间距
  
  const top = layer * stepY
  const left = (posInLayer - 1) * stepX // -1 0 1 => 左 中 右

  return {
    position: 'absolute',
    left: `${left}px`,
    top: `${top}px`,
    transform: 'translate(-50%, -50%)',
    zIndex: 10
  }
}

function joinBasePath(basePath, relativePath) {
  const normalizedBase = String(basePath || '/').replace(/\/+$/, '')
  const normalizedRelative = String(relativePath || '').replace(/^\/+/, '')
  return normalizedBase ? `${normalizedBase}/${normalizedRelative}` : `/${normalizedRelative}`
}

const SKILL_ICON_PUBLIC_BASE = joinBasePath(import.meta.env.BASE_URL, 'skilltianfu')

const STEALTH_MOBILITY_SKILL_KEYWORDS = [
  '潜行', '潜伏', '潜藏', '潜踪', '隐匿', '隐身', '隐遁', '匿形', '遁形', '遁影',
  '暗影', '幽影', '影遁', '影步', '影闪', '影舞', '月影', '夜影', '黑雾', '烟幕',
  '迷踪', '迷影', '无影', '无声', '无踪', '鬼步', '鬼影', '幻步', '残影', '诡步',
  '诡行', '幽步', '幽遁', '虚化', '虚步', '灵体', '幽魂', '夜行', '潜伏者', '隐秘行动',
  '隐杀', '匿踪', '魅影', '影化', '雾化', 'stealth', 'shadow', 'cloak', 'vanish', 'ghost',
  'phaseout', 'shroud', 'stalker', 'fadeout', 'invisible'
]

const ASSASSIN_KILL_SKILL_KEYWORDS = [
  '刺客', '刺杀号', '刺杀', '绝杀', '暗杀', '暗杀号', '暗刃', '暗刺', '影刺', '影杀号',
  '袭杀', '袭刺', '背刺', '偷袭', '伏击', '夜袭', '割喉', '封喉', '断喉', '灭口',
  '索命', '取命', '瞬杀', '秒杀', '绝命', '绝命刺', '断命', '致命刺', '毒刃', '毒刺',
  '血刺', '飞刀', '暗器', '袖剑', '匕首', '短匕', '双匕', '手里剑', '苦无', '投刀',
  '投刃', '影袭', '绝影刺', '追命刺', '绝息', 'knife', 'dagger', 'assassin', 'backstab', 'ambush',
  'stab', 'execute', 'finisher', 'silentkill', 'cutthroat'
]

const MELEE_WEAPON_SKILL_KEYWORDS = [
  '剑', '剑技', '剑术', '剑法', '剑势', '剑式', '剑招', '剑舞', '剑气', '剑芒',
  '剑意', '剑心', '剑魂', '剑岚', '剑罡', '剑阵', '剑诀', '御剑', '飞剑', '拔剑',
  '拔刀斩', '居合', '居合斩', '快剑', '迅剑', '重剑', '大剑', '巨剑', '双剑', '短剑',
  '长剑', '细剑', '魔剑', '圣剑', '黑剑', '光剑', '符剑', '灵剑', '一刀流', '二刀流',
  '刀', '刀技', '刀术', '刀法', '刀势', '刀式', '刀招', '刀意', '刀气', '刀芒',
  '刀舞', '刀岚', '刀罡', '霸刀', '狂刀', '血刀', '魔刀', '太刀', '短刀', '长刀',
  '双刀', '连刀', '拔刀', '斩', '斩击', '斩杀', '横斩', '纵斩', '连斩', '二连斩',
  '三连斩', '十字斩', '月牙斩', '回旋斩', '裂空斩', '破空斩', '断空斩', '裂地斩', '断岳斩', '弧光斩',
  '燕返', '一闪', '闪斩', '刃闪', '刃舞', '刃风', '刃牙', '武技', '武艺', '武斗',
  '战技', '奥义', '秘剑', '秘刀', '流派技', '绝技', '斧', '斧技', '斧术', '斧法',
  '战斧', '巨斧', '断头斧', '锤', '锤技', '锤术', '战锤', '重锤', '大锤', '镰',
  '镰刀', '镰技', '镰术', '拳', '拳技', '拳术', '拳法', '拳斗', '掌', '掌法',
  '掌击', '爪', '爪技', '爪击', '腿技', '腿法', '踢技', '膝击', '肘击', '格斗',
  '搏击', '体术', '武斗术', '百裂拳', '碎骨拳', '铁拳', '冲拳', '崩拳', '寸拳', '裂爪',
  '斗殴', '近战', '白刃', '兵刃', '武斗家', '武者', '斗士', '剑豪', '刀客', '刃击',
  'sword', 'blade', 'slash', 'slashing', 'katana', 'saber', 'rapier', 'greatsword', 'dualblade', 'fist',
  'punch', 'kick', 'melee', 'martial', 'claw', 'axe', 'hammer', 'scythe'
]

const PIERCE_WEAPON_SKILL_KEYWORDS = [
  '枪', '枪技', '枪术', '枪法', '枪势', '枪式', '枪招', '枪意', '枪芒', '枪舞',
  '枪阵', '长枪', '短枪', '战枪', '骑枪', '龙枪', '圣枪', '魔枪', '影枪', '破军枪',
  '回马枪', '突击枪', '突刺', '刺击', '穿刺', '贯穿', '穿透', '破甲', '破盾', '穿心',
  '透骨', '矛', '矛技', '矛术', '矛法', '战矛', '长矛', '短矛', '投矛', '标枪',
  '戟', '戟技', '戟法', '方天画戟', '三叉戟', '叉击', '鱼叉', '穿云刺', '螺旋枪', '贯日枪',
  '穿杨刺', '破军刺', '夺命枪', '飞矛', '冲锋枪术', '捅刺', '枪舞术', '矛舞术', 'pierce', 'thrust',
  'impale', 'spear', 'lance', 'pike', 'halberd', 'trident', 'javelin'
]

const RANGED_WEAPON_SKILL_KEYWORDS = [
  '弓', '弓技', '弓术', '弓法', '弓势', '弓式', '箭', '箭技', '箭术', '箭法',
  '箭雨', '箭阵', '箭幕', '箭网', '箭舞', '箭矢', '连射', '散射', '速射', '齐射',
  '齐发', '贯射', '穿杨', '追踪箭', '追风箭', '破甲箭', '爆裂箭', '蓄力射击', '精准射击', '远射',
  '狙击', '狙杀', '点射', '射击', '扫射', '重射', '穿云箭', '流星箭', '多重射击', '弩',
  '弩箭', '弩炮', '重弩', '轻弩', '连弩', '火铳', '火枪', '铳击', '步枪', '手炮',
  '枪械', '炮击', '弹幕', '子弹', '飞矢', '猎杀号', '鹰眼', '百步穿杨', '弓骑', '长弓',
  '短弓', '追猎', '远程', '弹射', '暴风箭', '破魔箭', '裂空箭', 'bow', 'archery', 'arrow',
  'volley', 'barrage', 'multishot', 'ranged', 'shot', 'shoot', 'snipe', 'sniper', 'crossbow', 'bolt',
  'rifle', 'gunshot', 'marksman'
]

const SKILL_ICON_FALLBACK_FILES = [
  'fa1.png', 'fa10.png', 'fa11.png', 'fa12.png', 'fa100.png',
  'fa101.png', 'fa102.png', 'fa103.png', 'fa104.png', 'fa105.png',
  'fa106.png', 'fa107.png', 'fa108.png', 'fa109.png', 'fa110.png',
  'fa111.png', 'fa112.png', 'fa113.png', 'fa114.png', 'fa115.png',
  'fa116.png', 'fa120.png', 'fa1000.png', 'fa1001.png', 'fa1002.png',
  'fa1003.png', 'fa1004.png', 'fa1005.png', 'fa1006.png', 'fa1007.png',
  'fa1008.png', 'fa1009.png', 'fa1010.png', 'fa1011.png', 'fa1012.png',
  'fa1013.png', 'fa1014.png', 'fa1015.png', 'fa1016.png', 'fa1017.png',
  'fa1018.png', 'fa1019.png', 'fa1020.png', 'fa1021.png', 'fa1022.png',
  'fa1023.png', 'fa1024.png', 'fa1025.png', 'fa1026.png', 'fa1027.png',
  'fa1028.png', 'fa1029.png', 'fa1030.png', 'fa1031.png', 'fa1032.png',
  'fa1033.png', 'fa1034.png', 'fa1035.png', 'fa1036.png', 'fa1037.png',
  'fa1038.png', 'fa1039.png', 'fa1040.png', 'fa1041.png', 'fa1042.png',
  'fa1043.png', 'fa1044.png', 'fa1045.png', 'fa1046.png', 'fa1047.png',
  'fa1048.png', 'fa1049.png', 'fa1050.png', 'fa1051.png', 'fa1052.png',
  'fa1053.png', 'fa1054.png', 'fa1055.png', 'fa1056.png', 'fa1057.png',
  'fa1058.png', 'fa1059.png', 'fa1060.png', 'fa1061.png', 'fa1062.png',
  'fa1063.png', 'fa1064.png', 'fa1065.png', 'fa1066.png', 'fa1067.png',
  'fa1068.png', 'fa1069.png', 'fa1070.png', 'fa1071.png', 'fa1072.png',
  'fa1073.png', 'fa1074.png', 'fa1075.png', 'fa1076.png', 'fa1077.png',
  'fa1078.png', 'fa1079.png', 'fa1080.png'
]

const skillIconUrls = SKILL_ICON_FALLBACK_FILES
  .map(fileName => joinBasePath(import.meta.env.BASE_URL, `skilltianfu/16x16/${fileName}`))
  .filter(Boolean)

const SKILL_ICON_RULES = [
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/summoning_spell.png`,
    allOf: [['亡灵', '召唤'], ['元素', '召唤'], ['契约', '召唤'], ['魔物', '召唤']],
    anyOf: ['召唤', '召来', '通灵', '唤灵', '唤兽', '唤魔', '式神', '使魔', '英灵', '契灵', '傀儡术', '魔偶', 'summon', 'summoning', 'necromancy']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/teleportation_spell.png`,
    allOf: [['空间', '转移'], ['瞬', '步'], ['闪', '现']],
    anyOf: ['瞬移', '传送', '闪现', '跃迁', '位移', '折跃', '穿梭', '遁空', '相位', '空间魔法', '闪步', '瞬步', 'teleport', 'blink', 'warp', 'phase']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/thorn_vine_spell.png`,
    allOf: [['荆', '棘'], ['藤', '蔓'], ['自然', '缠绕']],
    anyOf: ['荆棘', '藤蔓', '树藤', '缠绕', '根须', '自然', '木灵', '森罗', '花藤', '蔓生', 'thorn', 'vine', 'nature', 'root']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/lightning_spell.png`,
    allOf: [['雷', '枪'], ['雷', '击'], ['电', '闪']],
    anyOf: ['雷', '电', '霆', '霹雳', '落雷', '雷暴', '雷鸣', '轰雷', '闪电', 'lightning', 'thunder', 'volt', 'shock']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/ice_spell.png`,
    allOf: [['寒', '冰'], ['冰', '枪'], ['冰', '锥'], ['霜', '冻']],
    anyOf: ['冰', '霜', '冻', '寒', '雪', '凝结', '零度', '极寒', 'ice', 'frost', 'freeze', 'blizzard']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/water_spell.png`,
    allOf: [['水', '流'], ['潮', '汐'], ['海', '浪']],
    anyOf: ['水流', '潮汐', '海浪', '激流', '浪潮', '海啸', '水枪', '水刃', '涌泉', 'water', 'tidal', 'wave', 'aqua']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/on_fire_(burning).png`,
    anyOf: ['燃烧', '灼烧', '点燃', '焚身', 'burn', 'burning', 'ignite']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/fire_spell_2.png`,
    allOf: [['火', '球'], ['炎', '爆'], ['爆', '炎'], ['烈', '焰']],
    anyOf: ['火', '炎', '焰', '灼', '燃', '熔', '爆炎', '炎爆', '赤焰', '业火', '火球', '烈火', 'fire', 'flame', 'inferno', 'blaze']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/healing_spell.png`,
    allOf: [['圣', '疗'], ['神', '愈']],
    anyOf: ['治疗', '治愈', '疗愈', '愈合', '回复', '回春', '复苏', '圣疗', '医治', 'heal', 'healing', 'cure', 'recovery']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/regeneration.png`,
    anyOf: ['再生', '复原', '自愈', '生息', 'regen', 'regeneration']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/mana_replenish.png`,
    anyOf: ['法力', '魔力', '回蓝', '冥想', '魔能', '蓝量', '奥术', '秘法', '魔导', 'arcane', 'mana', 'magic', 'sorcery']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/divine_protection_spell.png`,
    anyOf: ['护盾', '护体', '屏障', '结界', '庇护', '守护', '神佑', '圣盾', '护佑', '壁垒', '铁壁', '金钟', 'shield', 'barrier', 'guard', 'protection']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/defense_boost.png`,
    anyOf: ['防御强化', '守势', '格挡', '招架', '御守', '坚守', '护甲强化', 'block', 'parry', 'defense']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/blinding_light_spell.png`,
    allOf: [['圣', '光'], ['光', '耀'], ['神', '圣'], ['光', '明']],
    anyOf: ['圣光', '神圣', '净化', '审判', '耀光', '光耀', '光明', '辉光', '圣裁', 'holy', 'light', 'purify', 'judgement']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/blinded.png`,
    anyOf: ['致盲', '失明', '炫目', 'blind', 'blinding']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/cursed_(disarmed+silenced).png`,
    anyOf: ['诅咒', '厄运', '咒杀', 'curse', 'cursed', 'hex']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/glow.png`,
    anyOf: ['光环', '辉耀', '闪耀', 'aura', 'glow']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/poisoned.png`,
    anyOf: ['中毒', '毒', '剧毒', '毒雾', '毒液', '腐毒', '蛇毒', '瘴气', 'poison', 'venom', 'toxic']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/poison_dagger.png`,
    allOf: [['毒', '刃'], ['毒', '刺'], ['暗', '杀'], ['背', '刺']],
    anyOf: ASSASSIN_KILL_SKILL_KEYWORDS
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/bleeding.png`,
    anyOf: ['流血', '割裂', '撕裂', '出血', '血刃', '血斩', 'bleed', 'bleeding', 'rend']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/stunned.png`,
    anyOf: ['眩晕', '击晕', '震慑', '昏迷', '闷击', 'stun', 'stunned']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/paralyzed.png`,
    anyOf: ['麻痹', '感电', '瘫痪', 'paralyze', 'paralysis']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/silenced.png`,
    anyOf: ['沉默', '封口', '禁言', 'silence', 'silenced']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/slowed.png`,
    anyOf: ['减速', '迟缓', '缓速', '缓行', 'slow', 'slowed']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/confused.png`,
    anyOf: ['混乱', '迷乱', '魅惑', '惑乱', 'confuse', 'confused', 'charm']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/sleeping.png`,
    anyOf: ['睡眠', '沉睡', '催眠', 'sleep', 'sleeping', 'hypnosis']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/disarmed.png`,
    anyOf: ['缴械', '卸武', 'disarm', 'disarmed']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/counterspell.png`,
    anyOf: ['反制', '反击', '反射', '弹反', '格反', '回击', '截击', '破招', 'counter', 'counterspell', 'riposte']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/attack_speed_boost.png`,
    anyOf: ['连击', '速射', '快剑', '迅斩', '急袭', '狂袭', '多重射击', '连射', '疾斩', 'attack speed', 'rapid', 'multi shot']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/critical_boost.png`,
    anyOf: ['暴击', '会心', '致命', '必杀', '穿杨', '爆头', 'critical', 'crit', 'fatal']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/swiftness.png`,
    anyOf: ['迅捷', '疾风', '风行', '风步', '加速', '闪避', '轻身', '神行', '疾走', '风刃', '风暴', 'swift', 'haste', 'dash', 'wind']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/magic_amplification.png`,
    anyOf: ['增幅', '强化', '赋能', '附魔', '魔化', '狂暴', '战吼', '爆发', '专注', '蓄力', '觉醒', '超载', 'amplify', 'empower', 'enchant', 'berserk']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/knockback_boost.png`,
    anyOf: ['击退', '震飞', '冲撞', 'knockback', 'bash']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/knockback_resistance.png`,
    anyOf: ['霸体', '抗击退', '稳固', '不动如山', 'tenacity', 'steadfast']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/lucky_boost.png`,
    anyOf: ['幸运', '祝福', '鸿运', 'luck', 'lucky']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/element_boost.png`,
    anyOf: ['元素强化', '属性强化', '元素附着', '元素共鸣', 'element', 'elemental']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/negative_status_resistance.png`,
    anyOf: ['净心', '抗性', '免疫', '耐性', '抗咒', 'resistance', 'immune', 'immunity']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/ghost_form_(physical_damage_immunity).png`,
    anyOf: STEALTH_MOBILITY_SKILL_KEYWORDS
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/attack_boost.png`,
    anyOf: MELEE_WEAPON_SKILL_KEYWORDS
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/poison_dagger.png`,
    anyOf: PIERCE_WEAPON_SKILL_KEYWORDS
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/critical_boost.png`,
    anyOf: RANGED_WEAPON_SKILL_KEYWORDS
  }
]

function normalizeSkillKeywordText(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[\s_\-—·•:：,，.。!！?？/\\()（）[\]【】「」『』"'`~]+/g, '')
}

function matchesAnyKeyword(normalizedText, keywords = []) {
  return keywords.some(keyword => normalizedText.includes(normalizeSkillKeywordText(keyword)))
}

function matchesAllKeywordGroup(normalizedText, groups = []) {
  return groups.some(group => group.every(keyword => normalizedText.includes(normalizeSkillKeywordText(keyword))))
}

function resolveRuleBasedSkillIcon(seedName) {
  const normalizedText = normalizeSkillKeywordText(seedName)
  if (!normalizedText) return ''

  const matchedRule = SKILL_ICON_RULES.find(rule => {
    if (matchesAllKeywordGroup(normalizedText, rule.allOf)) return true
    if (matchesAnyKeyword(normalizedText, rule.anyOf)) return true
    return false
  })

  return matchedRule?.icon || ''
}

const getSeededRandomSkillIcon = (seedName) => {
  if (!skillIconUrls.length) return ''
  if (!seedName) return skillIconUrls[0]

  let hash = 0
  for (let i = 0; i < seedName.length; i++) {
    hash = seedName.charCodeAt(i) + ((hash << 5) - hash)
  }

  return skillIconUrls[Math.abs(hash) % skillIconUrls.length]
}

const getRandomSkillIcon = (seedName) => {
  return resolveRuleBasedSkillIcon(seedName) || getSeededRandomSkillIcon(seedName)
}

function getGlobalConnectionStyle(index) {
  const layer = Math.floor(index / 3) + 1
  const posInLayer = index % 3
  
  const stepY = -150
  const stepX = 180
  
  const top = layer * stepY
  const left = (posInLayer - 1) * stepX
  
  // 假设总是连接到上一层的中心节点 (0, (layer-1)*stepY)
  const parentTop = (layer - 1) * stepY
  const parentLeft = 0
  
  const dx = left - parentLeft
  const dy = top - parentTop
  const length = Math.sqrt(dx * dx + dy * dy)
  const angle = Math.atan2(dy, dx) * 180 / Math.PI

  return {
    position: 'absolute',
    backgroundColor: '#a88f6a',
    zIndex: 1,
    width: `${length}px`,
    height: '2px',
    top: `${parentTop}px`,
    left: `${parentLeft}px`,
    transform: `rotate(${angle}deg)`,
    transformOrigin: '0 50%'
  }
}

const currentTab = ref('attributes')
const tabs = [
  { id: 'attributes', name: '能力', icon: '/Icons_Essential/v1.2/Icons/Info.png' },
  { id: 'inventory', name: '道具', icon: '/Icons_Essential/v1.2/Icons/Backpack.png' },
  { id: 'talents', name: '技能', icon: '/Icons_Essential/v1.2/Icons/Book.png' },
  { id: 'equipment', name: '装备', icon: '/Icons_Essential/v1.2/Icons/Briefcase.png' },
  { id: 'settings', name: '设置', icon: '/Icons_Essential/v1.2/Icons/Gear.png' }
]

// Watch tab change to reset view
watch(currentTab, (newVal) => {
  if (newVal === 'talents') {
    nextTick(() => {
      resetSkillView()
      if (!selectedTSItem.value && skillTreeLevels.value.length > 0 && skillTreeLevels.value[0].length > 0) {
        const firstItem = skillTreeLevels.value[0][0];
        selectTSItem(firstItem, firstItem._type);
      }
    })
  }
})

// 数据计算
// 统一获取最新的角色数据
const realCharacterData = computed(() => {
  // 关联运行时刷新版本号，确保 characterData 写入后所有依赖此 computed 的字段都能实时刷新
  void (store.runtimeStoryHistoryVersion)
  const globalCharData = store.gameGlobalVars.find(v => v.name === 'characterData')?.value
  return globalCharData || props.characterData || {}
})

const realLifeData = computed(() => {
  // 关联运行时刷新版本号，确保 lifeData 写入后能实时刷新
  void (store.runtimeStoryHistoryVersion)
  const globalLifeData = store.gameGlobalVars.find(v => v.name === 'lifeData')?.value
  return globalLifeData || props.lifeData || {}
})

const displayPortrait = computed(() => {
  if (props.portraitUrl) return props.portraitUrl
  
  // 如果没有传入头像URL，使用默认图标
  const gender = String(realCharacterData.value.gender ?? '').toLowerCase()
  if (gender === 'female' || gender === '女') {
    return defaultFemaleIcon
  }
  return defaultMaleIcon
})

const characterName = computed(() => realCharacterData.value.name || 'No Name')

// 获取真实的玩家姓名（注册者）
const playerRealName = computed(() => {
  return realCharacterData.value.playerName || realCharacterData.value.name || '玩家'
})
const playerLevelLabel = computed(() => getPlayerFieldLabel('/player/等级', '等级'))
const playerHpLabel = computed(() => getPlayerAttributeLabel('HP', '血量'))
const playerMpLabel = computed(() => getPlayerAttributeLabel('MP', '魔力'))
const playerJobLabel = computed(() => getPlayerFieldLabel('/player/职业', '职业'))
const playerExpLabel = computed(() => getPlayerFieldLabel('/player/经验', '经验'))
const playerAgeLabel = computed(() => getPlayerFieldLabel('/player/年龄', '年龄'))
const playerRaceLabel = computed(() => getPlayerFieldLabel('/player/种族', '种族'))
const availableAttributePointsLabel = computed(() => getPlayerFieldLabel('/player/可用属性点', '可用属性点'))
const baseAttributesTitle = computed(() => getPlayerUiLabel(DLC_UI_LABEL_PATHS.BASE_ATTRIBUTES, '基础属性'))
const ownedGoldTitle = computed(() => getPlayerUiLabel(DLC_UI_LABEL_PATHS.OWNED_GOLD, '持有金币'))
const baseProfileTitle = computed(() => getPlayerUiLabel(DLC_UI_LABEL_PATHS.BASE_PROFILE, '基础档案'))
const killCountTitle = computed(() => getPlayerUiLabel(DLC_UI_LABEL_PATHS.KILL_COUNT, '讨伐数'))
const equipmentListTitle = computed(() => getPlayerEquipmentRootLabel('装备列表'))
const equipmentSlotLabels = computed(() => ({
  main_hand: getPlayerEquipmentLabel('main_hand', '右手'),
  off_hand: getPlayerEquipmentLabel('off_hand', '左手'),
  head: getPlayerEquipmentLabel('head', '头部'),
  body: getPlayerEquipmentLabel('body', '身体'),
  neck: getPlayerEquipmentLabel('neck', '饰品')
}))

const level = computed(() => {
  const p = variablePlayerData.value || {}
  return Number(p.等级 ?? p.level ?? realCharacterData.value?.level ?? 1)
})

// 经验系统
const expMultiplier = computed(() => {
  // 优先从 variableSystemState 获取
  void (store.runtimeStoryHistoryVersion)
  const varSystemState = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
  if (varSystemState?.player?.种族经验倍率 !== undefined) {
    return varSystemState.player.种族经验倍率
  }
  if (varSystemState?.player?.经验上限倍率 !== undefined) {
    return varSystemState.player.经验上限倍率
  }
  
  // 从种族数据获取经验倍率
  const race = realCharacterData.value?.race
  if (race && typeof race === 'object' && race.expMultiplier !== undefined) {
    return race.expMultiplier
  }
  return 100 // 默认倍率
})

const expCap = computed(() => {
  // 经验值上限 = 等级 × 经验倍率
  return level.value * expMultiplier.value
})

const currentExp = computed(() => {
  // 优先从 variableSystemState 获取
  void (store.runtimeStoryHistoryVersion)
  const varSystemState = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
  if (varSystemState?.player?.经验 !== undefined) {
    return varSystemState.player.经验
  }
  return realCharacterData.value?.exp || 0
})

const expPercentage = computed(() => {
  if (expCap.value <= 0) return 0
  return Math.min(100, Math.floor((currentExp.value / expCap.value) * 100))
})

// 距离下一级所需经验
const nextExp = computed(() => {
  return Math.max(0, expCap.value - currentExp.value)
})
const gold = computed(() => {
  // 优先从 variableSystemState 获取
  void (store.runtimeStoryHistoryVersion)
  const varSystemState = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
  const p = varSystemState?.player || {}
  if (p.金币 !== undefined) {
    return p.金币
  }
  if (p.gold !== undefined) {
    return p.gold
  }
  
  const attrs = realCharacterData.value?.attributes || {}
  return attrs['金币'] || attrs.gold || 0
})

const killCount = computed(() => {
  const p = variablePlayerData.value || {}
  const raw = (
    p.击杀数 ?? p.讨伐数 ?? p.kills ?? p.killCount ??
    realCharacterData.value?.击杀数 ?? realCharacterData.value?.讨伐数 ??
    realCharacterData.value?.kills ?? realCharacterData.value?.killCount ??
    0
  )

  return Math.max(0, Math.floor(Number(raw) || 0))
})

const displayJob = computed(() => variablePlayerData.value?.职业 || variablePlayerData.value?.job || realCharacterData.value?.job || '冒险者')

// 冒险者等级显示
const adventureRank = computed(() => {
  // 优先从 variableSystemState 获取
  void (store.runtimeStoryHistoryVersion)
  const varSystemState = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
  return varSystemState?.player?.冒险等级 || varSystemState?.player?.adventureRank || '无'
})

const rankDisplay = computed(() => {
  const raw = String(adventureRank.value).toUpperCase().replace('级', '').trim()
  
  // 预定义映射
  const map = {
    'F': { en: 'STONE', cn: '石块' },
    'E': { en: 'IRON', cn: '黑铁' },
    'D': { en: 'COPPER', cn: '赤铜' },
    'C': { en: 'BRONZE', cn: '青铜' },
    'B': { en: 'SILVER', cn: '白银' },
    'A': { en: 'GOLD', cn: '黄金' },
    'S': { en: 'PLATINUM', cn: '白金' },
    'SS': { en: 'MITHRIL', cn: '秘银' },
    'SSS': { en: 'ADAMANTITE', cn: '精金' }
  }
  
  // 检查是否是单字母
  if (map[raw]) {
    return map[raw]
  }
  
  // 如果不是单字母，尝试解析 (例如 "青铜级" -> "BRONZE" / "青铜")
  // 简单回退：显示原值
  return {
    en: 'RANK',
    cn: raw
  }
})


// 通用属性获取函数
const getAttributeValue = (keys, defaultVal = 0) => {
  const final = realLifeData.value.finalAttributes || realCharacterData.value.finalAttributes || {}
  const base = realCharacterData.value.attributes || {}
  for (const k of keys) {
    if (final[k] !== undefined) return Number(final[k])
    if (base[k] !== undefined) return Number(base[k])
  }
  return defaultVal
}

// 解析HP/MP格式 (支持 "100/100" 或 100)
const parseStatValue = (val) => {
  if (typeof val === 'string' && val.includes('/')) {
    const [curr, max] = val.split('/').map(v => parseInt(v, 10))
    return { current: curr || 0, max: max || 0 }
  }
  const num = parseInt(val, 10) || 0
  return { current: num, max: num }
}

const playerAttrs = computed(() => {
  void (store.runtimeStoryHistoryVersion)
  const varSystemState = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
  const player = varSystemState?.player || {}
  // 兼容中文/英文字段：属性 与 attributes
  return {
    ...(player.attributes || {}),
    ...(player.属性 || {})
  }
})

// 从变量系统获取血量和魔力
const hpStats = computed(() => {
  const attrs = playerAttrs.value
  
  // 优先检查 HP 变量 (可能包含 "current/max" 格式)
  if (attrs['HP'] !== undefined) return parseStatValue(attrs['HP'])
  if (attrs['hp'] !== undefined) return parseStatValue(attrs['hp'])
  if (attrs['血量'] !== undefined) return parseStatValue(attrs['血量'])
  
  // 回退到最大值计算
  const max = attrs['血量最大值'] || attrs['血量上限'] || attrs['HP最大值'] || attrs['HP上限'] || getAttributeValue(['血量', 'HP', 'hp', '生命值', '生命'], 100)
  const current = attrs['血量'] !== undefined ? attrs['血量'] : (props.currentStats?.hp || max)
  return { current: Number(current), max: Number(max) }
})

const mpStats = computed(() => {
  const attrs = playerAttrs.value
  
  // 优先检查 MP 变量
  if (attrs['MP'] !== undefined) return parseStatValue(attrs['MP'])
  if (attrs['mp'] !== undefined) return parseStatValue(attrs['mp'])
  if (attrs['魔力'] !== undefined) return parseStatValue(attrs['魔力'])
  
  // 回退到最大值计算
  const max = attrs['魔力最大值'] || attrs['魔力上限'] || attrs['MP最大值'] || attrs['MP上限'] || getAttributeValue(['魔力', 'MP', 'mp', 'Mana', 'mana', '法力'], 40)
  const current = attrs['魔力'] !== undefined ? attrs['魔力'] : (props.currentStats?.mp || max)
  return { current: Number(current), max: Number(max) }
})

const maxStats = computed(() => ({
  hp: hpStats.value.max,
  mp: mpStats.value.max
}))

const clampedCurrentStats = computed(() => ({
  hp: Math.min(Math.max(0, hpStats.value.current), hpStats.value.max),
  mp: Math.min(Math.max(0, mpStats.value.current), mpStats.value.max)
}))

// 基础属性列表
const baseAttributes = computed(() => {
  const finalAttrs = playerAttrs.value
  const lifeFinal = realLifeData.value.finalAttributes || realCharacterData.value.finalAttributes || {}
  const baseAttrs = { ...realCharacterData.value.attributes, ...lifeFinal }
  
  // 合并属性，优先使用最终属性
  const attrs = { ...baseAttrs, ...(finalAttrs || {}) }
  
  // 辅助函数：尝试多种键名获取属性值
  const getAttr = (keys, defaultValue = 0) => {
    for (const k of keys) {
      if (attrs[k] !== undefined && attrs[k] !== null) return Number(attrs[k])
    }
    return defaultValue
  }

  return [
    { key: '力量', name: '力量', en: 'STR', icon: 'fas fa-fist-raised', color: '#ef4444', value: getAttr(['力量', 'strength', 'STR', 'str']) },
    { key: '敏捷', name: '敏捷', en: 'DEX', icon: 'fas fa-wind', color: '#22c55e', value: getAttr(['敏捷', 'agility', 'DEX', 'dex']) },
    { key: '体质', name: '体质', en: 'VIT', icon: 'fas fa-heart', color: '#ec4899', value: getAttr(['体质', 'constitution', 'VIT', 'vit', '生命']) },
    { key: '智力', name: '智力', en: 'INT', icon: 'fas fa-brain', color: '#3b82f6', value: getAttr(['智力', 'intelligence', 'INT', 'int']) },
    { key: '魅力', name: '魅力', en: 'CHA', icon: 'fas fa-star', color: '#f97316', value: getAttr(['魅力', 'charisma', 'CHA', 'cha']) },
    { key: '法力', name: '法力', en: 'MND', icon: 'fas fa-hat-wizard', color: '#a855f7', value: getAttr(['法力', 'mana', 'MND', 'mnd', '精神']) }
  ].map(item => {
    // Simple logic for crystal level: normalized against a standard max (e.g. 20 for early game, or sum)
    // Or just relative to each other? Let's use a dynamic total of these stats.
    return item
  })
})

// Add crystal level calculation to baseAttributes
const processedBaseAttributes = computed(() => {
  const list = baseAttributes.value
  const total = list.reduce((sum, item) => sum + Math.max(0, item.value), 0) || 1
  
  return list.map(item => {
    const level = item.value <= 0 ? 0 : Math.min(5, Math.ceil((item.value / total) * 5))
    const displayName = getPlayerAttributeLabel(item.key, item.name)
    return {
      ...item,
      level,
      label: `${displayName} (${item.en})`
    }
  })
})


// 种族相关
const showRaceModal = ref(false)
const enrichedRaceData = ref({})

// 监听种族相关字段，避免深监听整个存档和变量树导致手机端打开面板时卡顿
watch(
  [
    () => props.visible !== false,
    () => {
      const charData = realCharacterData.value || {}
      const globalVars = Array.isArray(store.gameGlobalVars) ? store.gameGlobalVars : []
      const varSystemState = globalVars.find(v => v.name === 'variableSystemState')?.value
      const playerData = varSystemState?.player || {}
      return String(charData?.raceId || playerData?.种族ID || playerData?.raceId || '').trim()
    },
    () => {
      const charData = realCharacterData.value || {}
      const globalVars = Array.isArray(store.gameGlobalVars) ? store.gameGlobalVars : []
      const varSystemState = globalVars.find(v => v.name === 'variableSystemState')?.value
      const playerData = varSystemState?.player || {}
      return normalizeRaceLookupName(charData?.race || playerData?.种族 || playerData?.race)
    },
    () => {
      const charData = realCharacterData.value || {}
      const globalVars = Array.isArray(store.gameGlobalVars) ? store.gameGlobalVars : []
      const varSystemState = globalVars.find(v => v.name === 'variableSystemState')?.value
      const playerData = varSystemState?.player || {}
      return String(charData?.raceDescription || playerData?.种族描述 || playerData?.raceDescription || '').trim()
    },
    () => {
      const charData = realCharacterData.value || {}
      const globalVars = Array.isArray(store.gameGlobalVars) ? store.gameGlobalVars : []
      const varSystemState = globalVars.find(v => v.name === 'variableSystemState')?.value
      const playerData = varSystemState?.player || {}
      return String(charData?.raceEffect || playerData?.种族效果 || playerData?.raceEffect || '').trim()
    },
    () => {
      const charData = realCharacterData.value || {}
      const globalVars = Array.isArray(store.gameGlobalVars) ? store.gameGlobalVars : []
      const varSystemState = globalVars.find(v => v.name === 'variableSystemState')?.value
      const playerData = varSystemState?.player || {}
      const raceTraits = charData?.raceTraits || playerData?.种族特性 || playerData?.raceTraits
      return getRaceTraitLookupSignature(raceTraits)
    }
  ],
  async ([visible, raceId, raceName, raceDescription, raceEffect]) => {
    if (!visible) return

    const charData = realCharacterData.value || {}
    const globalVars = Array.isArray(store.gameGlobalVars) ? store.gameGlobalVars : []
    const varSystemState = globalVars.find(v => v.name === 'variableSystemState')?.value
    const playerData = varSystemState?.player || {}
    const raceTraits = charData?.raceTraits || playerData?.种族特性 || playerData?.raceTraits

    // 如果已有完整信息，直接使用
    if (raceDescription && raceEffect && Array.isArray(raceTraits) && raceTraits.length > 0) {
      enrichedRaceData.value = {
        description: raceDescription,
        effect: raceEffect,
        traits: raceTraits
      }
      return
    }

    if (!raceId && !raceName) {
      enrichedRaceData.value = {}
      return
    }

    // 否则尝试从数据库加载（带实例级缓存，避免每次打开都全量读取）
    try {
      const packs = await getCachedRacePacks()
      let foundRace = null

      // 优先通过 ID 查找
      if (raceId) {
        for (const pack of packs) {
          if (pack.races) {
            const race = pack.races.find(r => String(r.id || '') === raceId)
            if (race) {
              foundRace = race
              break
            }
          }
        }
      }

      // 如果没找到，尝试通过名称查找
      if (!foundRace && raceName) {
        for (const pack of packs) {
          if (pack.races) {
            const race = pack.races.find(r => normalizeRaceLookupName(r?.name) === raceName)
            if (race) {
              foundRace = race
              break
            }
          }
        }
      }

      enrichedRaceData.value = foundRace
        ? {
            description: foundRace.description,
            effect: foundRace.effect,
            traits: foundRace.traits
          }
        : {}
    } catch (e) {
      console.warn('无法加载种族详情:', e)
    }
  },
  { immediate: true }
)

// 从 variableSystemState 获取玩家种族数据
const variablePlayerData = computed(() => {
  void (store.runtimeStoryHistoryVersion)
  const varSystemState = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
  return varSystemState?.player || {}
})

const availableAttributePoints = computed(() => {
  const p = variablePlayerData.value || {}
  return Math.max(
    0,
    Math.floor(Number(
      p.可用属性点 ?? p.availableAttributePoints ?? realCharacterData.value?.availableAttributePoints ?? 0
    ) || 0)
  )
})

const isAllocatingAttributePoint = ref(false)
const canAllocateAttributePoint = computed(() => {
  return !!props.isPlayerSheet && availableAttributePoints.value > 0 && !isAllocatingAttributePoint.value
})

async function handleAllocateAttributePoint(attributeKey) {
  if (!canAllocateAttributePoint.value || !attributeKey) return
  if (typeof variableSystem.allocateAttributePoint !== 'function') return

  isAllocatingAttributePoint.value = true
  try {
    const result = variableSystem.allocateAttributePoint(attributeKey)
    if (result?.success) {
      await Promise.resolve(store.saveGame?.())
    }
  } catch (e) {
    console.warn('分配属性点失败:', e)
  } finally {
    isAllocatingAttributePoint.value = false
  }
}

const hasRaceInfo = computed(() => {
  // 检查多个数据来源
  return !!(
    realCharacterData.value.raceDescription || 
    enrichedRaceData.value.description || 
    realCharacterData.value.raceEffect || 
    enrichedRaceData.value.effect ||
    variablePlayerData.value.种族描述 ||
    variablePlayerData.value.种族效果
  )
})

const normalizeTraitList = (source) => {
  if (!Array.isArray(source)) return []

  return source
    .filter(trait => trait !== undefined && trait !== null && (typeof trait === 'string' || typeof trait === 'object'))
    .map((trait, index) => {
      if (typeof trait === 'string') return trait
      return {
        ...trait,
        name: trait.name || trait.名称 || `特性${index + 1}`,
        type: typeof trait.type === 'string' ? trait.type : 'neutral'
      }
    })
}

const raceTraits = computed(() => {
  const enrichedTraits = normalizeTraitList(enrichedRaceData.value.traits)
  if (enrichedTraits.length > 0) return enrichedTraits

  const variableTraits = normalizeTraitList(variablePlayerData.value.种族特性)
  if (variableTraits.length > 0) return variableTraits

  const fallbackTraits = normalizeTraitList(realCharacterData.value.raceTraits)
  if (fallbackTraits.length > 0) return fallbackTraits

  return []
})

const displayRaceDescription = computed(() => {
  return realCharacterData.value.raceDescription || 
         variablePlayerData.value.种族描述 || 
         enrichedRaceData.value.description || ''
})

const displayRaceEffect = computed(() => {
  return realCharacterData.value.raceEffect || 
         variablePlayerData.value.种族效果 || 
         enrichedRaceData.value.effect || ''
})

function openRaceDetail() {
  showRaceModal.value = true
}

function getTraitClass(trait) {
  if (!trait || typeof trait === 'string') return 'neutral'
  return typeof trait.type === 'string' ? trait.type : 'neutral'
}

function getTraitIcon(trait) {
  if (!trait || typeof trait === 'string') return 'fas fa-circle'
  switch (trait.type) {
    case 'buff': return 'fas fa-plus'
    case 'debuff': return 'fas fa-minus'
    default: return 'fas fa-circle'
  }
}

const selectedTalent = ref(null)
function showTalentDetail(talent) {
  selectedTalent.value = talent
}

const selectedTSItem = ref(null)
const selectedTSItemType = ref('talent') // 'talent' or 'skill'

const skillTreeLevels = computed(() => {
  const allItems = [
    ...skills.value.map(s => ({ ...s, _type: 'skill', _name: s.name }))
  ];
  
  const levels = [];
  let currentLevel = [];
  // 动态计算每层宽度，防止单个 level 过多节点溢出，最大每层2-3个
  const pattern = [1, 2, 2]; // Tree width pattern, 稍微缩小宽度防止溢出
  let pIdx = 0;
  
  for (let i = 0; i < allItems.length; i++) {
    currentLevel.push(allItems[i]);
    if (currentLevel.length === pattern[pIdx] || i === allItems.length - 1) {
      levels.push(currentLevel);
      currentLevel = [];
      pIdx = (pIdx + 1) % pattern.length;
    }
  }
  
  return levels;
});

function selectTSItem(item, type) {
  selectedTSItem.value = item
  selectedTSItemType.value = type
}

function getTalentQualityClass(talent) {
  const q = String(talent.quality || talent.品质 || '').toLowerCase()
  if (['rare', '稀有', '蓝色'].includes(q)) return 'q-rare'
  if (['epic', '史诗', '紫色'].includes(q)) return 'q-epic'
  if (['legendary', '传说', '橙色'].includes(q)) return 'q-legendary'
  return 'q-common'
}

const selectedItem = ref(null)
const showItemModal = ref(false)
const selectedSlot = ref(null)

function selectItem(item) {
  selectedItem.value = item
  showItemModal.value = true
  selectedSlot.value = null
}

function closeItemDetail() {
  showItemModal.value = false
}

const normalizeListField = (source) => {
  if (Array.isArray(source)) {
    return source.filter(item => item !== undefined && item !== null)
  }
  if (source && typeof source === 'object') {
    return Object.values(source).filter(item => item !== undefined && item !== null)
  }
  return []
}

function normalizeTalentItem(item, index) {
  if (typeof item === 'string') {
    return {
      id: `talent-${index}-${item}`,
      name: item,
      type: '天赋',
      level: 1,
      description: '',
      effect: ''
    }
  }

  const talentName = item.name || item.天赋名称 || item.名称 || `未知天赋${index + 1}`
  return {
    id: item.id || item.天赋ID || `talent-${index}-${talentName}`,
    name: talentName,
    type: item.type || item.天赋类型 || '天赋',
    level: Number(item.level ?? item.等级 ?? 1) || 1,
    description: item.description || item.desc || item.天赋描述 || item.描述 || '',
    effect: item.effect || item.天赋效果 || item.效果 || ''
  }
}

function normalizeSkillItem(item, index) {
  if (typeof item === 'string') {
    return {
      id: `skill-${index}-${item}`,
      name: item,
      type: '技能',
      level: 1,
      proficiency: 0,
      description: '',
      effect: ''
    }
  }

  const skillName = item.name || item.技能名称 || item.名称 || `未知技能${index + 1}`
  const rawProficiency = Number(item.proficiency ?? item.技能熟练度 ?? 0)
  return {
    id: item.id || item.skillId || item.技能ID || `skill-${index}-${skillName}`,
    name: skillName,
    type: item.type || item.技能类型 || '技能',
    level: Number(item.level ?? item.技能等级 ?? 1) || 1,
    proficiency: Math.min(100, Math.max(0, Number.isFinite(rawProficiency) ? rawProficiency : 0)),
    description: item.description || item.desc || item.技能描述 || item.描述 || '',
    effect: item.effect || item.技能效果 || item.效果 || ''
  }
}

function dedupeByIdentity(list) {
  const seen = new Set()
  const result = []

  list.forEach((item) => {
    const key = `${item.id || ''}|${item.name || ''}`.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      result.push(item)
    }
  })

  return result
}

const talentsForDisplay = computed(() => {
  const dynamicTalents = [
    ...normalizeListField(variablePlayerData.value.天赋),
    ...normalizeListField(variablePlayerData.value.talents)
  ]

  const fallbackTalents = [
    ...normalizeListField(realCharacterData.value?.天赋),
    ...normalizeListField(realCharacterData.value?.talents),
    ...normalizeListField(props.characterData?.天赋),
    ...normalizeListField(props.characterData?.talents)
  ]

  const source = dynamicTalents.length > 0 ? dynamicTalents : fallbackTalents
  return dedupeByIdentity(source.map((item, index) => normalizeTalentItem(item, index)))
})

const skills = computed(() => {
  const dynamicSkills = [
    ...normalizeListField(variablePlayerData.value.技能列表),
    ...normalizeListField(variablePlayerData.value.skills),
    ...normalizeListField(variablePlayerData.value.技能)
  ]

  const fallbackSkills = [
    ...normalizeListField(realCharacterData.value?.技能列表),
    ...normalizeListField(realCharacterData.value?.skills),
    ...normalizeListField(realCharacterData.value?.技能),
    ...normalizeListField(props.characterData?.技能列表),
    ...normalizeListField(props.characterData?.skills),
    ...normalizeListField(props.characterData?.技能)
  ]

  const source = dynamicSkills.length > 0 ? dynamicSkills : fallbackSkills
  return dedupeByIdentity(source.map((item, index) => normalizeSkillItem(item, index)))
})

// 装备
const baseEquipmentSlots = computed(() => [
  { key: 'main_hand', name: equipmentSlotLabels.value.main_hand, icon: 'fas fa-khanda' },
  { key: 'off_hand', name: equipmentSlotLabels.value.off_hand, icon: 'fas fa-shield-alt' },
  { key: 'head', name: equipmentSlotLabels.value.head, icon: 'fas fa-helmet-safety' },
  { key: 'body', name: equipmentSlotLabels.value.body, icon: 'fas fa-shirt' },
  { key: 'neck', name: equipmentSlotLabels.value.neck, icon: 'fas fa-gem' }
])

// 检测是否装备了双手武器
const hasTwoHandedWeapon = computed(() => {
  const mainHandItem = getEquipItem('main_hand')
  if (!mainHandItem) return false
  
  const type = String(mainHandItem.type ?? mainHandItem.类型 ?? '').toLowerCase()
  const twoHandedTypes = ['双手武器', 'two-handed', 'two handed', '双手剑', '双手斧', '双手锤', '长柄武器', '弓', '弩', '法杖', '长枪', '步枪', '蒸汽步枪']
  
  return twoHandedTypes.some(t => type.includes(t.toLowerCase())) ||
         String(mainHandItem.name || mainHandItem.名称 || '').includes('双手')
})

// 根据是否有双手武器动态调整装备槽位
const equipmentSlots = computed(() => {
  if (hasTwoHandedWeapon.value) {
    return [
      { key: 'main_hand', name: equipmentSlotLabels.value.main_hand, icon: 'fas fa-khanda', isTwoHanded: true },
      { key: 'head', name: equipmentSlotLabels.value.head, icon: 'fas fa-helmet-safety' },
      { key: 'body', name: equipmentSlotLabels.value.body, icon: 'fas fa-shirt' },
      { key: 'neck', name: equipmentSlotLabels.value.neck, icon: 'fas fa-gem' }
    ]
  }
  return baseEquipmentSlots.value
})

function normalizePlayerEquipmentDisplayItem(rawItem) {
  if (!rawItem) return null
  if (typeof rawItem === 'string') {
    return { name: rawItem, 名称: rawItem, count: 1, icon: 'fas fa-box', description: '暂无详细描述...' }
  }
  return rawItem
}

const playerEquipmentItemMap = computed(() => {
  const runtimePlayerData = variablePlayerData.value || {}
  const staticCharacterData = realCharacterData.value || {}
  const propsCharacterData = props.characterData || {}
  const equipmentRootLabel = getPlayerEquipmentRootLabel('装备列表')

  const varEquip = pickEquipmentContainer(
    runtimePlayerData.equipment,
    runtimePlayerData.装备列表,
    runtimePlayerData[equipmentRootLabel],
    runtimePlayerData.装备
  )

  const equip = pickEquipmentContainer(
    staticCharacterData.equipment,
    staticCharacterData.装备列表,
    staticCharacterData[equipmentRootLabel],
    propsCharacterData.equipment,
    propsCharacterData.装备列表,
    propsCharacterData[equipmentRootLabel]
  )

  const resolved = {}

  ;['main_hand', 'off_hand', 'head', 'body', 'neck'].forEach((slot) => {
    const checkKeys = getPlayerEquipmentKeyCandidates(slot)
    let rawItem = null

    for (const key of checkKeys) {
      if (varEquip[key]) {
        rawItem = varEquip[key]
        break
      }
    }

    if (!rawItem) {
      for (const key of checkKeys) {
        if (equip[key]) {
          rawItem = equip[key]
          break
        }
      }
    }

    resolved[slot] = normalizePlayerEquipmentDisplayItem(rawItem)
  })

  return resolved
})

function getEquipItem(slot) {
  return playerEquipmentItemMap.value?.[slot] || null
}

const equipmentDisplayEntries = computed(() => (
  equipmentSlots.value.map((slot) => {
    const item = getEquipItem(slot.key)
    return {
      ...slot,
      item,
      itemQualityClass: getItemQualityClass(item),
      itemColorStyle: getItemColorStyle(item),
      itemName: item?.name || item?.名称 || '未装备'
    }
  })
))

// 武器槽位标题（根据是否双手武器动态变化）
const weaponSlotTitle = computed(() => {
  if (hasTwoHandedWeapon.value) {
    return getPlayerEquipmentLabel('main_hand', '双手武器')
  }
  return getPlayerEquipmentLabel('main_hand', '主手武器')
})

// 统一判断武器类型（兼容中英文）
function isTwoHandedWeaponType(itemOrType) {
  const rawType = typeof itemOrType === 'string' ? itemOrType : (itemOrType?.type || itemOrType?.类型 || '')
  const type = String(rawType || '').toLowerCase()
  if (!type) return false

  return [
    '双手武器', 'two-handed', 'two handed',
    '双手剑', '双手斧', '双手锤', '长柄武器',
    '弓', '弩', '法杖', '长枪', '步枪', '蒸汽步枪'
  ].some(t => type.includes(String(t).toLowerCase()))
}

function isOneHandedWeaponType(itemOrType) {
  const rawType = typeof itemOrType === 'string' ? itemOrType : (itemOrType?.type || itemOrType?.类型 || '')
  const type = String(rawType || '').toLowerCase()
  if (!type) return false

  // 双手武器优先判定，防止误识别
  if (isTwoHandedWeaponType(type)) return false

  const customMainHandLabels = [
    getPlayerEquipmentLabel('main_hand', '右手').toLowerCase(),
    '单手武器', 'one-handed', 'one handed',
    'main hand', 'right hand', '右手',
    '单手剑', '短剑', '匕首', '刺剑'
  ].filter(Boolean)

  return customMainHandLabels.some(t => type.includes(t))
}

// 装备的武器显示信息
const equippedWeaponDisplay = computed(() => {
  const mainHand = getEquipItem('main_hand')
  const offHand = getEquipItem('off_hand')

  if (hasTwoHandedWeapon.value && mainHand) {
    return {
      items: [
        {
          key: 'main_hand',
          label: equipmentSlotLabels.value.main_hand,
          name: mainHand.name || mainHand.名称 || '未知武器',
          icon: mainHand.icon || mainHand.图标 || getDefaultIcon(mainHand.type || mainHand.类型 || '双手武器')
        }
      ]
    }
  }

  const items = []

  if (mainHand) {
    items.push({
      key: 'main_hand',
      label: equipmentSlotLabels.value.main_hand,
      name: mainHand.name || mainHand.名称 || '未知武器',
      icon: mainHand.icon || mainHand.图标 || getDefaultIcon(mainHand.type || mainHand.类型 || '单手武器')
    })
  }

  if (offHand) {
    items.push({
      key: 'off_hand',
      label: equipmentSlotLabels.value.off_hand,
      name: offHand.name || offHand.名称 || '未知装备',
      icon: offHand.icon || offHand.图标 || getDefaultIcon(offHand.type || offHand.类型 || '盾牌')
    })
  }

  if (items.length === 0) {
    items.push({
      key: 'unarmed',
      label: '武器',
      name: '素手',
      icon: 'fas fa-hand-paper'
    })
  }

  return { items }
})

// 保留旧函数以兼容其他地方的调用
function getEquippedWeaponName() {
  return equippedWeaponDisplay.value.items?.[0]?.name || '素手'
}

// 辅助显示函数
function getDisplayAge() {
  const val = variablePlayerData.value?.年龄 ?? variablePlayerData.value?.age ?? realCharacterData.value?.age
  if (val === undefined || val === null || val === '') return '未知'
  return val + '岁'
}

function getDisplayGender() {
  const val = variablePlayerData.value?.性别 ?? variablePlayerData.value?.gender ?? realCharacterData.value?.gender
  if (!val) return '未知'
  const map = { 'male': '男', 'female': '女', 'other': '其他', '男': '男', '女': '女' }
  return map[String(val).toLowerCase()] || val
}

function getDisplayRace() {
  // 尝试从不同结构中获取种族名称
  // 优先检查 variableSystemState
  const varRace = variablePlayerData.value.种族 || variablePlayerData.value.race
  if (varRace) {
    if (typeof varRace === 'string') return varRace
    if (varRace.名称 || varRace.name) return varRace.名称 || varRace.name
  }

  const race = realCharacterData.value.race
  if (!race) return '未知'
  if (typeof race === 'string') return race
  return race.name || race.label || '未知'
}

function getSatelliteStyle(index, total) {
  const angle = (360 / total) * index
  return {
    '--angle': `${angle}deg`
  }
}

// 物品
const inventory = computed(() => {
  // 1. 尝试从动态变量系统获取 (兼容多种键名)
  // 注意：使用函数查找第一个非空数组，避免空数组 [] 被视为 truthy 导致后续键被跳过
  let list = null
  const playerKeys = ['items', 'inventory', '物品', '背包', '物品列表']
  for (const key of playerKeys) {
    const val = variablePlayerData.value[key]
    if (Array.isArray(val) && val.length > 0) {
      list = val
      break
    }
  }
  // 如果所有键都没有非空数组，取第一个存在的数组（即使为空）
  if (!list) {
    for (const key of playerKeys) {
      if (Array.isArray(variablePlayerData.value[key])) {
        list = variablePlayerData.value[key]
        break
      }
    }
  }
  if (!list) list = []
  
  // 2. 如果动态数据为空，回退到静态数据
  if (!list || list.length === 0) {
    list = realCharacterData.value.items || realCharacterData.value.inventory || props.characterData?.items || []
  }

  if (!Array.isArray(list) && typeof list === 'object' && list !== null) {
    list = Object.values(list)
  }

  const safeList = Array.isArray(list)
    ? list.filter(item => item !== undefined && item !== null && (typeof item === 'string' || typeof item === 'object'))
    : []

  return safeList.map(item => {
    const normalizedItem = typeof item === 'string'
      ? {
          name: item,
          count: 1,
          icon: 'fas fa-box',
          description: '...',
          quality: 'common',
          type: '杂物',
          color: undefined,
          effect: '',
          _original: item
        }
      : (() => {
          const type = item.type || item.类型 || '杂物'
          return {
            name: item.name || item.名称 || '未知物品',
            count: item.count || item.数量 || 1,
            icon: item.icon || item.图标 || getDefaultIcon(type),
            description: item.description || item.desc || item.描述 || '...',
            quality: item.quality || item.品质 || 'common',
            type,
            color: item.color || item.颜色 || item.Color, // 支持自定义颜色 (增加大小写兼容)
            effect: item.effect || item.效果 || '',
            _original: item // 保留原始引用，用于装备操作
          }
        })()

    const iconValue = normalizedItem.icon || normalizedItem.图标 || 'fas fa-box'

    return {
      ...normalizedItem,
      _iconValue: iconValue,
      _iconIsClass: isIconClass(iconValue),
      _formattedName: formatItemName(normalizedItem.name || normalizedItem.名称),
      _nameStyle: getItemNameStyle(normalizedItem)
    }
  })
})

function getDefaultIcon(type) {
  const t = String(type ?? '').toLowerCase()
  if (t.includes('单手') || t.includes('one-handed') || t.includes('weapon') || t.includes('剑') || t.includes('刀')) return 'fas fa-khanda'
  if (t.includes('双手') || t.includes('two-handed') || t.includes('斧') || t.includes('枪')) return 'fas fa-khanda'
  if (t.includes('弓') || t.includes('弩')) return 'fas fa-bullseye'
  if (t.includes('杖') || t.includes('staff')) return 'fas fa-staff'
  if (t.includes('消耗') || t.includes('consumable') || t.includes('药') || t.includes('potion')) return 'fas fa-flask'
  if (t.includes('头') || t.includes('head') || t.includes('helm') || t.includes('帽')) return 'fas fa-helmet-safety'
  if (t.includes('甲') || t.includes('armor') || t.includes('body') || t.includes('衣') || t.includes('袍')) return 'fas fa-shirt'
  if (t.includes('饰') || t.includes('neck') || t.includes('ring') || t.includes('accessory') || t.includes('项链') || t.includes('戒')) return 'fas fa-gem'
  if (t.includes('盾') || t.includes('shield')) return 'fas fa-shield-alt'
  if (t.includes('书') || t.includes('book') || t.includes('卷')) return 'fas fa-book'
  if (t.includes('重要') || t.includes('key')) return 'fas fa-key'
  return 'fas fa-box'
}

function getItemDisplayIcon(item) {
  if (!item) return 'fas fa-box'
  return item.icon || item.图标 || getDefaultIcon(item.type || item.类型 || '杂物')
}

function isIconClass(icon) {
  if (!icon) return true
  const iconStr = String(icon)
  return iconStr.includes('fa-') || iconStr.includes('mdi-') || iconStr.includes(' ')
}

function getItemQualityClass(item) {
  if (!item) return ''
  const q = String(item.quality ?? item.品质 ?? '').toLowerCase()
  if (['rare', '稀有', '蓝色'].includes(q)) return 'q-rare'
  if (['epic', '史诗', '紫色'].includes(q)) return 'q-epic'
  if (['legendary', '传说', '橙色'].includes(q)) return 'q-legendary'
  return 'q-common'
}

function getItemGlowStyle(item) {
  if (item.color || item.颜色) return { '--glow-color': item.color || item.颜色 }
  const q = String(item.quality ?? item.品质 ?? '').toLowerCase()
  if (['rare', '稀有', '蓝色'].includes(q)) return { '--glow-color': '#3b82f6' }
  if (['epic', '史诗', '紫色'].includes(q)) return { '--glow-color': '#a855f7' }
  if (['legendary', '传说', '橙色'].includes(q)) return { '--glow-color': '#eab308' }
  return { '--glow-color': '#8c7356' } // 默认颜色
}

function clampColorChannel(value) {
  return Math.min(255, Math.max(0, Math.round(value)))
}

function parseColorToRgb(colorValue) {
  if (typeof colorValue !== 'string') return null
  const value = colorValue.trim()
  if (!value) return null

  if (value.startsWith('#')) {
    const hex = value.slice(1)
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0] + hex[0], 16)
      const g = parseInt(hex[1] + hex[1], 16)
      const b = parseInt(hex[2] + hex[2], 16)
      if ([r, g, b].every(Number.isFinite)) return { r, g, b }
    }

    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16)
      const g = parseInt(hex.slice(2, 4), 16)
      const b = parseInt(hex.slice(4, 6), 16)
      if ([r, g, b].every(Number.isFinite)) return { r, g, b }
    }

    return null
  }

  const rgbMatch = value.match(/^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)/i)
  if (!rgbMatch) return null

  const r = clampColorChannel(Number(rgbMatch[1]))
  const g = clampColorChannel(Number(rgbMatch[2]))
  const b = clampColorChannel(Number(rgbMatch[3]))
  return { r, g, b }
}

function toRgbString(rgb) {
  return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`
}

function ensureReadableItemTextColor(rawColor) {
  const parsed = parseColorToRgb(rawColor)
  if (!parsed) return rawColor

  const luminance = (0.299 * parsed.r + 0.587 * parsed.g + 0.114 * parsed.b) / 255

  // 羊皮纸模式下，亮色文字会发虚，向深墨色混合提高可读性
  if (!isDarkMode.value && luminance > 0.72) {
    return toRgbString({
      r: clampColorChannel(parsed.r * 0.42 + 61 * 0.58),
      g: clampColorChannel(parsed.g * 0.42 + 52 * 0.58),
      b: clampColorChannel(parsed.b * 0.42 + 43 * 0.58)
    })
  }

  // 夜间模式下，过暗文字会沉底，向浅金色轻微提亮
  if (isDarkMode.value && luminance < 0.28) {
    return toRgbString({
      r: clampColorChannel(parsed.r * 0.5 + 230 * 0.5),
      g: clampColorChannel(parsed.g * 0.5 + 218 * 0.5),
      b: clampColorChannel(parsed.b * 0.5 + 199 * 0.5)
    })
  }

  return rawColor
}

function getItemColorStyle(item) {
  if (!item) return {}

  const customColor = item.color || item.颜色
  if (customColor) return { color: ensureReadableItemTextColor(customColor) }

  const q = String(item.quality ?? item.品质 ?? '').toLowerCase()
  if (['rare', '稀有', '蓝色'].includes(q)) return { color: '#3b82f6' }
  if (['epic', '史诗', '紫色'].includes(q)) return { color: '#a855f7' }
  if (['legendary', '传说', '橙色'].includes(q)) return { color: '#eab308' }

  return {}
}

// 判断物品名称是否过长（用于物品详情弹窗自适应）
function isLongItemName(item) {
  if (!item) return false
  const name = item.name || item.名称 || ''
  // 按字符宽度估算（中文约2、英文/数字/符号约1）
  let visualLen = 0
  for (const ch of name) {
    visualLen += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 2 : 1
  }
  return visualLen > 12
}

// 智能截断道具名称：短名称直接显示，长名称截断加省略号
function formatItemName(name) {
  if (!name) return '???'
  // 按字符宽度估算（中文约2、英文/数字/符号约1）
  let visualLen = 0
  for (const ch of name) {
    visualLen += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 2 : 1
  }
  // 视觉宽度 ≤ 10 的短名称直接展示
  if (visualLen <= 10) return name
  // 较长名称：截断到约 8 个视觉宽度 + 省略号
  let truncated = ''
  let accum = 0
  for (const ch of name) {
    const w = /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 2 : 1
    if (accum + w > 8) break
    truncated += ch
    accum += w
  }
  return truncated + '…'
}

function getItemNameStyle(item) {
  const style = {
    ...getItemColorStyle(item),
    textShadow: isDarkMode.value
      ? '0 1px 2px rgba(0,0,0,0.9), 0 0 10px rgba(0,0,0,0.6)'
      : '0 1px 0 rgba(255,255,255,0.88), 0 0 2px rgba(255,255,255,0.82), 0 1px 2px rgba(61,52,43,0.48)'
  }

  const q = String(item?.quality ?? item?.品质 ?? '').toLowerCase()
  if (!isDarkMode.value && !item?.color && !item?.颜色 && ['legendary', '传说', '橙色'].includes(q)) {
    style.color = '#bc7a00'
  }

  return style
}

function getSkillTypeClass(skill) {
  const type = String(skill?.type ?? skill?.技能类型 ?? '').toLowerCase()
  if (['主动', 'active', '攻击'].includes(type)) return 'skill-active'
  if (['被动', 'passive', '防御'].includes(type)) return 'skill-passive'
  if (['特殊', 'special', '奥义'].includes(type)) return 'skill-special'
  return 'skill-active'
}

function handleSlotClick(slotKey) {
  const item = getEquipItem(slotKey)
  if (item) {
    selectedItem.value = { ...item, _isEquipped: true }
    selectedSlot.value = slotKey
    showItemModal.value = true
  }
}

const inventoryCategories = [
  { id: 'all', name: '全部' },
  { id: 'weapon', name: '武器', types: ['单手武器', '双手武器', 'Main Hand', 'Off Hand', '右手', '左手', 'Weapon'] },
  { id: 'armor', name: '防具', types: ['头甲', '护甲', 'Head', 'Body', '头部', '身体', 'Armor'] },
  { id: 'accessory', name: '饰品', types: ['饰品', 'Accessory', 'Neck', 'Ring', 'Necklace', '戒指', '项链'] },
  { id: 'consumable', name: '消耗品', types: ['消耗品', 'Consumable'] },
  { id: 'other', name: '其他', types: [] }
]
const selectedCategory = ref('all')

const filteredInventory = computed(() => {
  if (selectedCategory.value === 'all') return inventory.value
  
  const cat = inventoryCategories.find(c => c.id === selectedCategory.value)
  if (!cat) return inventory.value
  
  if (cat.id === 'other') {
    const knownTypes = inventoryCategories.filter(c => c.id !== 'all' && c.id !== 'other').flatMap(c => c.types)
    return inventory.value.filter(item => !knownTypes.includes(item.type || item.类型))
  }
  
  return inventory.value.filter(item => cat.types.includes(item.type || item.类型))
})

const paddedFilteredInventory = computed(() => {
  return [
    ...filteredInventory.value,
    ...Array(Math.max(0, 20 - filteredInventory.value.length)).fill(null)
  ]
})

watch(
  () => props.visible,
  (visible) => {
    if (!visible) return

    const warmUp = () => {
      void playerEquipmentItemMap.value
      void paddedFilteredInventory.value
    }

    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(warmUp)
      return
    }

    setTimeout(warmUp, 0)
  },
  { immediate: true }
)

function handleEquipFromModal() {
  if (!selectedItem.value) return

  const item = selectedItem.value
  const originalItem = item._original || item
  const type = String(item.type || item.类型 || '')
  const normalizedType = type.toLowerCase()
  const normalizedName = String(item.name || item.名称 || '').toLowerCase()

  const mainHandItem = getEquipItem('main_hand')
  const mainIsTwoHanded = !!mainHandItem && (
    isTwoHandedWeaponType(mainHandItem) ||
    String(mainHandItem.name || mainHandItem.名称 || '').includes('双手')
  )

  let slot = null

  const customLabels = {
    main_hand: getPlayerEquipmentLabel('main_hand', '右手').toLowerCase(),
    off_hand: getPlayerEquipmentLabel('off_hand', '左手').toLowerCase(),
    head: getPlayerEquipmentLabel('head', '头部').toLowerCase(),
    body: getPlayerEquipmentLabel('body', '身体').toLowerCase(),
    neck: getPlayerEquipmentLabel('neck', '饰品').toLowerCase(),
  }

  if (isTwoHandedWeaponType(item) || normalizedName.includes('双手')) {
    // 双手武器占用主手，先卸下副手
    if (getEquipItem('off_hand')) {
      variableSystem.unequipItem('Player', 'off_hand')
    }
    slot = 'main_hand'
  } else if (isOneHandedWeaponType(item) || [customLabels.main_hand, 'main hand', 'one-handed', 'one handed', '右手', 'right hand'].some(t => t && normalizedType.includes(t))) {
    // 单手武器：主手空 -> 主手；主手已有单手 -> 副手；主手为双手 -> 替换主手
    if (!mainHandItem || mainIsTwoHanded) {
      slot = 'main_hand'
    } else {
      slot = 'off_hand'
    }
  } else if ([customLabels.off_hand, '盾牌', 'shield', 'off hand', '左手', 'left hand'].some(t => t && normalizedType.includes(t))) {
    slot = 'off_hand'
  } else if ([customLabels.head, '头甲', 'head', 'helmet', '头部'].some(t => t && normalizedType.includes(t))) {
    slot = 'head'
  } else if ([customLabels.body, '护甲', 'body', 'armor', '身体', '胸甲'].some(t => t && normalizedType.includes(t))) {
    slot = 'body'
  } else if ([customLabels.neck, '饰品', 'accessory', 'neck', 'ring', 'necklace', '戒指', '项链'].some(t => t && normalizedType.includes(t))) {
    slot = 'neck'
  }

  if (!slot) return

  variableSystem.equipItem('Player', originalItem, slot)
  closeItemDetail()
  store.saveGame()
}

// 判断物品是否可装备
function isEquippableItem(item) {
  if (!item) return false
  const type = String(item?.type ?? item?.类型 ?? '').toLowerCase()
  
  const customLabels = [
    getPlayerEquipmentLabel('main_hand', '右手'),
    getPlayerEquipmentLabel('off_hand', '左手'),
    getPlayerEquipmentLabel('head', '头部'),
    getPlayerEquipmentLabel('body', '身体'),
    getPlayerEquipmentLabel('neck', '饰品')
  ].filter(Boolean).map(t => t.toLowerCase())

  const equipableTypes = [
    ...customLabels,
    '单手武器', '双手武器', 'main hand', 'off hand', 'one-handed', 'two-handed',
    '头甲', 'head', 'helmet', '头部',
    '护甲', 'body', 'armor', '身体', '胸甲',
    '饰品', 'accessory', 'neck', '项链', '戒指',
    '盾牌', 'shield', '左手', '右手',
    'weapon', 'armor', 'equipment'
  ]
  return equipableTypes.some(t => type.includes(t.toLowerCase()))
}

function handleUnequipFromModal() {
  if (!selectedSlot.value) return
  variableSystem.unequipItem('Player', selectedSlot.value)
  closeItemDetail()
  store.saveGame()
}

// 丢弃物品
async function handleDiscardFromModal() {
  if (!selectedItem.value) return
  const item = selectedItem.value
  
  // 调用变量系统移除物品
  try {
    // 尝试使用变量系统的移除方法
    let deleted = false
    if (variableSystem.removeItem) {
      deleted = variableSystem.removeItem('Player', item.name || item.名称, 1)
    }
      
    if (!deleted) {
      console.warn('variableSystem.removeItem 删除失败或不可用，尝试备用逻辑')
      const name = item.name || item.名称

      // 辅助删除函数
      const tryDeleteFromContainer = (container) => {
        if (!container) return false
        // 1. 尝试作为数组处理
        if (Array.isArray(container)) {
          const idx = container.findIndex(i => {
            if (typeof i === 'string') return i === name
            if (!i || typeof i !== 'object') return false
            return (i.name === name || i.名称 === name)
          })
          if (idx > -1) {
            const targetItem = container[idx]
            if (typeof targetItem === 'string') {
              container.splice(idx, 1)
              return true
            }
            const currentCount = targetItem.count || targetItem.数量 || 1
            if (currentCount > 1) {
               if (targetItem.count !== undefined) targetItem.count--
               else if (targetItem.数量 !== undefined) targetItem.数量--
            } else {
              container.splice(idx, 1)
            }
            return true
          }
        } 
        // 2. 尝试作为对象处理
        else if (typeof container === 'object') {
          let targetKey = null
          let targetItem = null
          for (const [key, val] of Object.entries(container)) {
            if (typeof val === 'string') {
              if (val === name) { targetKey = key; break; }
            } else if (val && (val.name === name || val.名称 === name)) {
              targetKey = key;
              targetItem = val;
              break;
            }
          }
          if (targetKey) {
            if (!targetItem) { delete container[targetKey]; return true; } // String item case
            const currentCount = targetItem.count || targetItem.数量 || 1
            if (currentCount > 1) {
               if (targetItem.count !== undefined) targetItem.count--
               else if (targetItem.数量 !== undefined) targetItem.数量--
            } else {
              delete container[targetKey]
            }
            return true
          }
        }
        return false
      }

      // 1. 如果 variableSystem.removeItem 没删掉（可能是因为没有该方法），再次尝试手动从 variableSystemState 删除
      if (!variableSystem.removeItem) {
        const stateVar = store.gameGlobalVars.find(v => v.name === 'variableSystemState')
        if (stateVar && stateVar.value && stateVar.value.player) {
          const player = stateVar.value.player
          const keys = ['items', 'inventory', '物品', '背包', '物品列表']
          for (const key of keys) {
            if (player[key]) {
              if (tryDeleteFromContainer(player[key])) {
                deleted = true
                // console.log(`Deleted from variableSystemState (Manual) - ${key}`)
                break
              }
            }
          }
        }
      }

      // 2. 如果还是没删掉，尝试从 characterData 删除 (关键步骤)
      if (!deleted) {
        const charDataVar = store.gameGlobalVars.find(v => v.name === 'characterData')
        if (charDataVar && charDataVar.value) {
          const player = charDataVar.value
          const keys = ['items', 'inventory', '物品', '背包', '物品列表']
          for (const key of keys) {
            if (player[key]) {
              if (tryDeleteFromContainer(player[key])) {
                deleted = true
                // console.log(`Deleted from characterData - ${key}`)
                break
              }
            }
          }
        }
      }
    }

    // 关键修复：删除后立即保存存档，防止刷新后物品恢复
    if (deleted) {
      await store.saveGame()
    }
    
    closeItemDetail()
  } catch (e) {
    console.error('丢弃物品失败:', e)
  }
}

function openPortraitUpload() {
  if (props.isPlayerSheet) {
    showPortraitUploadModal.value = true
  }
}

async function handlePortraitChange(payload) {
  if (!payload) {
    // Removal handled by handlePortraitRemove or payload is null
    await handlePortraitRemove()
    return
  }
  const { id, data } = payload
  
  // Update Global Vars
  updateGlobalPortraitId(id)
  
  // Close modal
  showPortraitUploadModal.value = false
  
  // Emit to parent (AdventureBook)
  emit('portrait-change', { id, data })

  // 保存玩家形象到画廊
  if (data) {
    const charName = playerRealName.value || characterName.value || '玩家'
    try {
      await saveExternalImageToGallery(data, {
        category: 'player',
        characterName: charName,
        source: 'upload'
      })
    } catch (err) {
      console.warn('[PlayerSheet] 保存玩家形象到画廊失败:', err)
    }
  }

  // Save
  await store.saveGame()
}

async function handlePortraitRemove() {
  updateGlobalPortraitId(null)
  emit('portrait-change', { id: null, data: null })
  showPortraitUploadModal.value = false
  await store.saveGame()
}

function updateGlobalPortraitId(id) {
  // 1. Update characterData
  const charDataVar = store.gameGlobalVars.find(v => v.name === 'characterData')
  if (charDataVar && charDataVar.value) {
    charDataVar.value.portraitId = id
  }
  
  // 2. Update variableSystemState
  const varSystemVar = store.gameGlobalVars.find(v => v.name === 'variableSystemState')
  if (varSystemVar && varSystemVar.value && varSystemVar.value.player) {
    varSystemVar.value.player.portraitId = id
    varSystemVar.value.player.头像ID = id
  }
  
  // Force refresh of displayPortrait if needed (computed dependency)
}

// Compute current ID for the upload component
const currentPortraitId = computed(() => {
  return variablePlayerData.value.portraitId ||
         variablePlayerData.value.头像ID ||
         realCharacterData.value.portraitId || ''
})

function getAgentState() {
  const tabLabelMap = {
    attributes: '玩家面板-能力',
    inventory: '玩家面板-道具',
    talents: '玩家面板-技能',
    equipment: '玩家面板-装备',
    settings: '玩家面板-设置'
  }

  const activePanelIdMap = {
    attributes: 'game.player_sheet.attributes',
    inventory: 'game.player_sheet.inventory',
    talents: 'game.player_sheet.talents',
    equipment: 'game.player_sheet.equipment',
    settings: 'game.player_sheet.settings'
  }

  const groups = [
    {
      label: '玩家面板页签',
      items: tabs.map((tab) => ({ name: tab.name }))
    }
  ]

  if (showPortraitUploadModal.value) {
    groups.push({
      label: '当前弹窗',
      items: [{ name: '玩家头像上传', description: '上传或移除玩家头像' }]
    })
  }
  if (showRaceModal.value) {
    groups.push({
      label: '当前弹窗',
      items: [{ name: '种族详情', description: '查看玩家种族详情' }]
    })
  }
  if (showItemModal.value && selectedItem.value) {
    groups.push({
      label: '当前物品',
      items: [{ name: selectedItem.value?.name || selectedItem.value?.名称 || '未命名物品' }]
    })
  }

  return {
    activePanelId: activePanelIdMap[currentTab.value] || 'game.player_sheet.attributes',
    activePanelLabel: tabLabelMap[currentTab.value] || '玩家面板',
    currentTab: currentTab.value,
    groups
  }
}

function switchTabForAgent(tab = 'attributes') {
  const text = String(tab || '').trim().toLowerCase()
  const tabMap = {
    attributes: 'attributes',
    attribute: 'attributes',
    info: 'attributes',
    inventory: 'inventory',
    item: 'inventory',
    items: 'inventory',
    道具: 'inventory',
    talents: 'talents',
    skills: 'talents',
    技能: 'talents',
    equipment: 'equipment',
    equip: 'equipment',
    装备: 'equipment',
    settings: 'settings',
    设置: 'settings'
  }
  currentTab.value = tabMap[text] || 'attributes'
  return `已切换到${getAgentState().activePanelLabel}。`
}

// ===== 设置页：角色姓名 & 背景/人设编辑 =====
const editPlayerName = ref('')
const editPlayerBackground = ref('')
const settingsFieldsInitialized = ref(false)
const battleSystemEnabled = computed(() => store.config?.battleSystem?.enabled !== false)

function ensureBattleSystemConfig() {
  if (!store.config || typeof store.config !== 'object') store.config = {}
  if (!store.config.battleSystem || typeof store.config.battleSystem !== 'object') {
    store.config.battleSystem = { enabled: true }
  }
  if (store.config.battleSystem.enabled !== false) {
    store.config.battleSystem.enabled = true
  }
  return store.config.battleSystem
}

async function handleBattleSystemToggle(event) {
  const config = ensureBattleSystemConfig()
  config.enabled = event?.target?.checked === true
  await store.saveGame()
}

// 当切换到 settings 标签页时，初始化编辑字段
watch(currentTab, (newVal) => {
  if (newVal === 'settings') {
    initSettingsFields()
  }
})

function initSettingsFields() {
  const charData = realCharacterData.value || {}
  editPlayerName.value = charData.playerName || charData.name || ''
  editPlayerBackground.value = charData.background || ''
  settingsFieldsInitialized.value = true
}

const settingsFieldsDirty = computed(() => {
  if (!settingsFieldsInitialized.value) return false
  const charData = realCharacterData.value || {}
  const origName = charData.playerName || charData.name || ''
  const origBg = charData.background || ''
  return editPlayerName.value !== origName || editPlayerBackground.value !== origBg
})

function resetSettingsFields() {
  initSettingsFields()
}

function onSettingsFieldFocus() {
  if (!settingsFieldsInitialized.value) {
    initSettingsFields()
  }
}

async function savePlayerSettings() {
  const newName = editPlayerName.value.trim()
  const newBg = editPlayerBackground.value.trim()

  if (!newName) {
    return
  }

  // 1. 更新 characterData
  const charDataVar = store.gameGlobalVars.find(v => v.name === 'characterData')
  if (charDataVar && charDataVar.value) {
    charDataVar.value.name = newName
    charDataVar.value.playerName = newName
    charDataVar.value.background = newBg
  }

  // 2. 更新 variableSystemState 中的玩家数据
  const varSystemVar = store.gameGlobalVars.find(v => v.name === 'variableSystemState')
  if (varSystemVar && varSystemVar.value && varSystemVar.value.player) {
    varSystemVar.value.player.姓名 = newName
    varSystemVar.value.player.name = newName
    if (varSystemVar.value.player.人设 !== undefined || newBg) {
      varSystemVar.value.player.人设 = newBg
    }
    if (varSystemVar.value.player.背景 !== undefined || newBg) {
      varSystemVar.value.player.背景 = newBg
    }
  }

  // 3. 重新初始化编辑字段（使 dirty 状态归零）
  settingsFieldsInitialized.value = false
  nextTick(() => initSettingsFields())

  // 4. 持久化存档
  await store.saveGame()
}

defineExpose({
  getAgentState,
  switchTabForAgent
})

</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700&family=Noto+Serif+JP:wght@400;700&display=swap');

/* 全局变量：适配主页面风格 (羊皮纸/黑夜) */
.guild-card {
  /* 白日模式 (羊皮纸) */
  --bg-paper: #f3e5ce;       /* 主背景 */
  --bg-header: rgba(198, 166, 100, 0.15); /* 头部淡金底色 */
  --border-main: #8c7356;    /* 主边框色 (深棕) */
  --accent-gold: #c6a664;    /* 强调色 (金) */
  --text-main: #3d342b;      /* 主文字 (深墨) */
  --text-dim: #5e5044;       /* 次级文字 */
  --rank-stamp-border: #c6a664;
  --hp-green: #588157;       /* 复古绿 */
  --mp-blue: #4a6fa5;        /* 复古蓝 */
  --panel-bg: rgba(255, 255, 255, 0.4); /* 半透明面板底色 */
  --panel-border: rgba(140, 115, 86, 0.3);
  --btn-hover: rgba(198, 166, 100, 0.2);
  --text-shadow-light: 0 1px 0 rgba(255,255,255,0.5); /* 亮色模式使用白色高光投影 */
  --text-shadow-hard: 1px 1px 0 rgba(255,255,255,0.5);
}

.guild-card.dark-mode {
  /* 黑夜模式 (中性暗色 + 金色点缀) */
  --bg-paper: #17181c;       /* 主背景 - 中性冷灰 */
  --bg-header: rgba(212, 168, 83, 0.08);  /* 头部淡金底色 */
  --border-main: #3d3a36;    /* 主边框色 - 降低暖度 */
  --accent-gold: #d4a853;    /* 强调色 */
  --text-main: #e0ddd8;      /* 主文字 - 近白微暖 */
  --text-dim: #a5a09a;       /* 次级文字 */
  --rank-stamp-border: #d4a853;
  --hp-green: #68a357;
  --mp-blue: #5b8aa0;
  --panel-bg: rgba(0, 0, 0, 0.3);
  --panel-border: rgba(70, 66, 62, 0.5);
  --btn-hover: rgba(212, 168, 83, 0.12);
  --text-shadow-light: 0 1px 2px rgba(0,0,0,0.6); /* 暗色模式使用黑色投影 */
  --text-shadow-hard: 1px 1px 0 rgba(0,0,0,0.8);
}

.guild-card-overlay {
  position: fixed;
  inset: 0;
  /* 加深遮罩层不透明度，修复“背后黑线”问题 */
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 2000;
  backdrop-filter: blur(5px);
}

.guild-card {
  width: 960px;
  height: 640px;
  max-width: 98vw;
  background-color: var(--bg-paper);
  background-image: url('https://www.transparenttextures.com/patterns/cream-paper.png');
  border: 3px solid var(--border-main);
  border-radius: 6px;
  box-shadow: 
    0 20px 60px rgba(0,0,0,0.6),
    inset 0 0 60px rgba(0,0,0,0.1);
  display: flex;
  flex-direction: column;
  padding: 16px;
  color: var(--text-main);
  font-family: 'Noto Serif JP', 'Cinzel', serif;
  position: relative;
  transition: all 0.3s ease;
}

.guild-card.dark-mode {
  background-image: url('https://www.transparenttextures.com/patterns/black-scales.png');
}

/* 关闭按钮 */
.close-btn {
  position: absolute;
  top: -15px;
  right: -15px;
  width: 32px;
  height: 32px;
  background: var(--border-main);
  border: 2px solid #e6d2b5;
  border-radius: 50%;
  color: #e6d2b5;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  z-index: 100;
  transition: transform 0.2s;
}
.close-btn:hover { transform: scale(1.1) rotate(90deg); color: #fff; border-color: #fff; }

/* ===== Header ===== */
.card-header {
  display: flex;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 2px solid var(--border-main);
  background: linear-gradient(to bottom, var(--bg-header), transparent);
  margin: -16px -16px 10px -16px; /* 撑满顶部 */
  padding: 16px 24px 12px 24px;
}

.header-branding {
  display: flex;
  gap: 15px;
  align-items: center;
}

.guild-emblem {
  width: 60px;
  height: 60px;
  background: #a63d40; /* 红色印章风格 */
  border-radius: 50%;
  border: 3px solid var(--border-main);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #f3e5ce;
  box-shadow: 0 2px 5px rgba(0,0,0,0.2);
  position: relative;
}
.guild-emblem > i { 
  font-size: 36px; 
  color: rgba(255, 255, 255, 0.9);
}
.emblem-star {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}
.emblem-star i {
  font-size: 14px;
  color: #a63d40;
  margin: 0;
}

.card-title-block {
  display: flex;
  flex-direction: column;
}
.sub-title { font-size: 10px; letter-spacing: 2px; color: var(--text-dim); }
.main-title { font-size: 28px; font-weight: bold; font-family: 'Cinzel', serif; line-height: 1; margin-bottom: 4px; color: var(--text-main); text-shadow: var(--text-shadow-light); }
.registrant { font-size: 14px; font-weight: bold; color: var(--text-main); }
.registrant .diamond { color: var(--accent-gold); }
.registrant .name { font-size: 16px; border-bottom: 1px solid var(--text-dim); padding: 0 5px; font-family: 'Cinzel', serif; }

.header-status {
  display: flex;
  gap: 25px;
  align-items: center;
}

/* Rank Stamp */
.rank-stamp {
  border: 3px solid var(--rank-stamp-border);
  border-radius: 6px;
  padding: 4px 12px;
  text-align: center;
  background: rgba(255,255,255,0.1);
  box-shadow: inset 0 0 10px rgba(0,0,0,0.05);
}
.rank-label { font-size: 9px; border-bottom: 1px solid var(--border-main); margin-bottom: 2px; color: var(--text-dim); }
.rank-value { font-family: 'Cinzel'; font-weight: bold; font-size: 16px; color: var(--hp-green); }
.rank-kanji { font-weight: bold; font-size: 18px; color: var(--hp-green); line-height: 1; }

/* Vitals */
.vitals-group {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
}

.level-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.level-row .label { font-weight: bold; font-size: 16px; font-family: 'Cinzel'; color: var(--text-main); }
.level-display { font-size: 32px; font-weight: bold; font-family: 'Cinzel'; color: var(--text-main); line-height: 0.8; }
.level-display .val { color: #9b59b6; margin: 0 4px; /* 紫色保持特色，或改为 gold */ }
.next-exp { font-size: 10px; color: var(--text-dim); margin-left: auto; }

.bars-row {
  display: flex;
  gap: 20px;
}
.status-bar {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-family: 'Cinzel', serif;
}
.status-bar .label { font-weight: bold; font-size: 14px; color: var(--text-main); }
.value-text { border-bottom: 2px solid var(--text-dim); padding: 0 10px; font-size: 18px; min-width: 120px; text-align: center; }
.hp .curr { color: var(--hp-green); font-weight: bold; }
.mp .curr { color: var(--mp-blue); font-weight: bold; }
.max { font-size: 12px; color: var(--text-dim); margin-left: 4px; }
.suffix { font-size: 9px; transform: scale(0.8); display: inline-block; }

/* ===== Body ===== */
.card-body {
  flex: 1;
  display: flex;
  gap: 20px;
  padding: 10px 0;
  overflow: hidden;
}

/* Left Column */
.col-portrait {
  flex: 0 0 280px;
  display: flex;
  flex-direction: column;
}
.portrait-frame {
  flex: 1;
  border: 4px double var(--border-main);
  position: relative;
  background: rgba(0,0,0,0.05);
  padding: 4px;
  box-shadow: 0 5px 15px rgba(0,0,0,0.1);
  transition: all 0.3s ease;
}
.portrait-frame.clickable {
  cursor: pointer;
}
.portrait-frame.clickable:hover {
  box-shadow: 0 0 15px var(--accent-gold);
  border-color: var(--accent-gold);
}
.portrait-frame.clickable:hover .portrait-hover-overlay {
  opacity: 1;
}
.char-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  image-rendering: auto !important;
  -ms-interpolation-mode: bicubic;
  backface-visibility: hidden;
  filter: sepia(0.2) contrast(1.1);
}
.dark-mode .char-img { filter: sepia(0.2) contrast(1.1); }

.placeholder-img { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 60px; color: var(--text-dim); opacity: 0.3; }

/* Corners */
.frame-corner {
  position: absolute;
  width: 15px; height: 15px;
  border: 3px solid var(--accent-gold);
  background: var(--bg-paper);
  z-index: 2;
}
.frame-corner.tl { top: -2px; left: -2px; border-right: none; border-bottom: none; }
.frame-corner.tr { top: -2px; right: -2px; border-left: none; border-bottom: none; }
.frame-corner.bl { bottom: -2px; left: -2px; border-right: none; border-top: none; }
.frame-corner.br { bottom: -2px; right: -2px; border-left: none; border-top: none; }

/* Right Column */
.col-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
}

/* Job & Will */
.job-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--border-main);
  padding-bottom: 8px;
  flex-shrink: 0;
}
.job-name { font-size: 18px; font-weight: bold; color: var(--text-main); }
.job-name .diamond { color: var(--border-main); }
.job-name .val { margin-left: 5px; }

.exp-bar-container {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}
.exp-bar {
  width: 150px;
  height: 12px;
  background: rgba(0,0,0,0.1);
  border: 1px solid var(--text-dim);
  border-radius: 2px;
  overflow: hidden;
}
.exp-fill { 
  background: linear-gradient(to right, #b8860b, #ffd700); 
  height: 100%; 
  transition: width 0.3s ease;
  box-shadow: 0 0 6px rgba(255, 215, 0, 0.4);
}

/* Viewport Panel */
.viewport-panel {
  flex: 1;
  background: var(--panel-bg);
  border: 1px solid var(--panel-border);
  border-radius: 4px;
  padding: 15px;
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.tab-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 10px;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(5px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Attributes View Layout */
.attributes-view .split-row {
  display: flex;
  gap: 20px;
}
.attributes-view .split-row.bottom {
  flex: 1;
  overflow: hidden; /* 防止撑开父容器 */
}

.left-scroll-container {
  flex: 1;
  overflow-y: auto;
  padding-right: 4px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  /* 隐藏滚动条 */
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.left-scroll-container::-webkit-scrollbar {
  display: none;
}

.base-attributes-box {
  background: transparent;
  border: none;
  padding: 0 5px;
}

.profile-box {
  flex: 0 0 160px;
  border: 1px solid var(--text-dim);
  background: rgba(0,0,0,0.05);
  padding: 8px;
  font-size: 13px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.box-label { 
  background: var(--text-dim); color: #fff; 
  font-size: 10px; padding: 1px 4px; 
  margin-bottom: 4px; width: fit-content; 
}

.profile-item {
  display: flex;
  align-items: center;
}

.profile-item.race-item {
  position: relative;
}

.info-btn {
  background: rgba(198, 166, 100, 0.1);
  border: 1px solid var(--accent-gold);
  border-radius: 50%;
  width: 16px;
  height: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--accent-gold) !important;
  cursor: pointer;
  margin-left: 6px;
  font-size: 10px;
  transition: all 0.2s ease;
  z-index: 5;
}

.info-btn:hover {
  background: var(--accent-gold);
  color: var(--bg-paper) !important;
  transform: scale(1.1);
  box-shadow: 0 0 5px var(--accent-gold);
}

/* 种族信息按钮特殊样式 */
.race-info-btn {
  width: 18px;
  height: 18px;
  font-size: 10px;
  /* 符合羊皮纸风格的暗金色 */
  background: rgba(198, 166, 100, 0.15);
  border: 1px solid var(--accent-gold);
  color: var(--accent-gold) !important;
  margin-left: 8px;
  box-shadow: none;
  animation: none;
  transition: all 0.3s ease;
}

.race-info-btn:hover {
  /* 悬停时变为实心暗金，文字变白 */
  background: var(--accent-gold);
  color: var(--bg-paper) !important;
  border-color: var(--accent-gold);
  transform: translateY(-1px);
  box-shadow: 0 2px 5px rgba(0,0,0,0.1);
  animation: none;
}

.skills-preview-box {
  flex: 1;
  border: 1px solid var(--border-main);
  background: rgba(0,0,0,0.02);
  padding: 8px 12px;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  gap: 8px;
  position: relative;
}

.race-traits-container {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
  padding-bottom: 8px;
  border-bottom: 1px dashed var(--text-dim);
  opacity: 0.9;
  min-height: 24px;
  align-items: center;
}

.no-traits-text {
  font-size: 10px;
  color: var(--text-dim);
  font-style: italic;
}

.trait-bubble {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  gap: 3px;
  font-weight: bold;
}

.trait-bubble.buff {
  color: #22c55e;
  background: rgba(34, 197, 94, 0.1);
  border: 1px solid rgba(34, 197, 94, 0.2);
}

.trait-bubble.debuff {
  color: #ef4444;
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.2);
}

.trait-bubble.neutral {
  color: #a855f7;
  background: rgba(168, 85, 247, 0.1);
  border: 1px solid rgba(168, 85, 247, 0.2);
}

.trait-bubble i {
  font-size: 8px;
}

/* 装饰内边框 */
.skills-preview-box::after {
  content: '';
  position: absolute;
  inset: 3px;
  border: 1px solid var(--border-main);
  opacity: 0.3;
  pointer-events: none;
}

.talent-scroll-list {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 98px;
  overflow-y: auto;
  padding-right: 4px;
  scrollbar-width: thin;
  scrollbar-color: rgba(140, 115, 86, 0.72) transparent;
}

.talent-scroll-list::-webkit-scrollbar {
  width: 6px;
}

.talent-scroll-list::-webkit-scrollbar-track {
  background: rgba(140, 115, 86, 0.1);
  border-radius: 999px;
}

.talent-scroll-list::-webkit-scrollbar-thumb {
  background: linear-gradient(to bottom, rgba(198, 166, 100, 0.88), rgba(140, 115, 86, 0.8));
  border-radius: 999px;
}

.skill-pill {
  position: relative;
  z-index: 2;
  flex-shrink: 0;
  font-weight: bold;
  font-size: 14px;
  line-height: 1.2;
  color: var(--text-main);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  background: rgba(255,255,255,0.2);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
}
.skill-pill:hover {
  background: rgba(255,255,255,0.4);
  transform: translateX(2px);
  box-shadow: 0 2px 5px rgba(0,0,0,0.05);
}
.skill-pill i {
  color: var(--accent-gold);
  font-size: 14px;
  text-shadow: 0 1px 2px rgba(0,0,0,0.1);
}
.sp-name {
  font-family: 'Noto Serif JP', serif;
  letter-spacing: 0.5px;
}

.no-skills {
  position: relative;
  z-index: 2;
  color: var(--text-dim);
  font-size: 13px;
  font-style: italic;
  padding: 8px 10px;
  border: 1px dashed rgba(140, 115, 86, 0.35);
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.12);
}

/* 天赋详情弹窗 */
.talent-detail-modal {
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.4);
  backdrop-filter: blur(2px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 500;
  animation: fadeIn 0.2s ease;
}
.td-content {
  width: 300px;
  background: var(--bg-paper);
  border: 2px solid var(--border-main);
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.3);
  display: flex;
  flex-direction: column;
  gap: 12px;
  position: relative;
}
.td-header {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 18px;
  font-weight: bold;
  color: var(--text-main);
  border-bottom: 1px solid var(--border-main);
  padding-bottom: 8px;
}
.td-header i { color: var(--accent-gold); }
.td-body {
  font-size: 14px;
  line-height: 1.6;
  color: var(--text-dim);
  min-height: 60px;
}
.td-close {
  align-self: flex-end;
  background: var(--border-main);
  color: #fff;
  border: none;
  padding: 4px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: opacity 0.2s;
}
.td-close:hover { opacity: 0.9; }

.race-content {
  width: 360px;
  max-height: 80vh;
}

.race-content .td-body {
  max-height: 400px;
  overflow-y: auto;
}

.race-traits-block,
.race-desc-block,
.race-effect-block {
  margin-bottom: 12px;
  padding: 8px;
  background: rgba(0,0,0,0.05);
  border-radius: 4px;
}

.block-label {
  font-size: 11px;
  font-weight: bold;
  color: var(--accent-gold);
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.traits-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}

.trait-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: bold;
}

.trait-item.buff {
  background: rgba(34, 197, 94, 0.15);
  color: #22c55e;
  border: 1px solid rgba(34, 197, 94, 0.3);
}

.trait-item.debuff {
  background: rgba(239, 68, 68, 0.15);
  color: #ef4444;
  border: 1px solid rgba(239, 68, 68, 0.3);
}

.trait-item.neutral {
  background: rgba(168, 85, 247, 0.15);
  color: #a855f7;
  border: 1px solid rgba(168, 85, 247, 0.3);
}

.trait-item i {
  font-size: 10px;
}

.no-info {
  text-align: center;
  color: var(--text-dim);
  font-style: italic;
  padding: 20px;
}

.race-desc-block p,
.race-effect-block p {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--text-main);
}

.divider-line {
  height: 2px;
  background: var(--border-main);
  opacity: 0.2;
  margin: 5px 0;
}

.section-title {
  font-weight: bold;
  color: #fff;
  background: var(--text-dim);
  display: inline-block;
  padding: 2px 12px;
  font-size: 12px;
  margin-bottom: 0;
  border-radius: 10px 10px 10px 0;
}

.base-attributes-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding-right: 6px;
}

.attr-point-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 10px;
  border-radius: 999px;
  border: 1px solid rgba(123, 87, 44, 0.55);
  background: rgba(255, 248, 220, 0.65);
  color: #7a4f1d;
  font-size: 12px;
  line-height: 1;
}

.attr-point-badge.active {
  border-color: rgba(246, 173, 0, 0.9);
  color: #b45309;
  background: rgba(255, 230, 138, 0.7);
  box-shadow: 0 0 10px rgba(246, 173, 0, 0.35);
}

.attr-point-value {
  min-width: 1.4em;
  text-align: center;
  font-weight: 700;
}

.stats-grid {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.stat-line {
  display: flex;
  align-items: center;
  gap: 10px;
}
.stat-diamond { font-size: 10px; }
.stat-name { width: 90px; font-weight: bold; font-size: 14px; }
.crystal-track {
  display: flex;
  gap: 3px;
}
.crystal {
  width: 10px;
  height: 18px;
  background: rgba(0,0,0,0.1);
  border: 1px solid var(--text-dim);
  transform: skewX(-15deg);
  position: relative;
}

.crystal-btn {
  appearance: none;
  -webkit-appearance: none;
  border-radius: 0;
  padding: 0;
  margin: 0;
  cursor: default;
  outline: none;
}

.crystal-btn.allocatable {
  cursor: pointer;
  transition: transform 0.15s ease, filter 0.15s ease;
}

.crystal-btn.allocatable:hover {
  transform: skewX(-15deg) translateY(-1px);
  filter: brightness(1.08);
}

.crystal-btn:disabled {
  opacity: 1;
}

.crystal.filled {
  background: var(--c-color);
  border-color: rgba(0,0,0,0.3);
  box-shadow: inset 1px 1px 2px rgba(255,255,255,0.4);
}
.stat-value {
  font-family: 'Cinzel', serif;
  font-weight: bold;
  min-width: 30px;
  text-align: right;
  font-size: 14px;
  margin-left: auto;
}

.weapon-box {
  flex: 0 0 200px;
  border: 1px solid var(--text-dim);
  background: rgba(0,0,0,0.03);
  padding: 8px;
  display: flex;
  flex-direction: column;
}
.weapon-display {
  flex: 1;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.weapon-list {
  width: 100%;
  display: flex;
  align-items: stretch;
  justify-content: center;
  gap: 10px;
}

.weapon-list.dual {
  gap: 8px;
}

.weapon-chip {
  flex: 1 1 0;
  min-width: 0;
  max-width: 128px;
  border: 1px solid rgba(140, 115, 86, 0.35);
  background: rgba(255, 255, 255, 0.16);
  border-radius: 6px;
  padding: 8px 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
}

.weapon-list.dual .weapon-chip {
  max-width: 92px;
  padding: 7px 4px;
}

.weapon-chip-label {
  font-size: 10px;
  letter-spacing: 1px;
  color: var(--text-dim);
}

.weapon-chip-icon {
  color: var(--text-main);
  font-size: 24px;
  line-height: 1;
  opacity: 0.9;
}

.weapon-list.dual .weapon-chip-icon {
  font-size: 20px;
}

.weapon-chip-name {
  width: 100%;
  text-align: center;
  font-size: 12px;
  font-weight: bold;
  color: var(--text-main);
  line-height: 1.2;
  word-break: break-word;
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.weapon-list.dual .weapon-chip-name {
  font-size: 11px;
}

/* Inventory Grid */
.inventory-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
  padding: 5px;
  flex: 1;
  overflow-y: auto;
  align-content: start;
}
.inv-cell {
  aspect-ratio: 0.78;
  border: 1px solid rgba(140, 115, 86, 0.3);
  background: rgba(0,0,0,0.05);
  border-radius: 4px;
  position: relative;
  transition: all 0.2s;
  cursor: pointer;
}
.inv-cell:hover {
  background: rgba(198, 166, 100, 0.1);
  border-color: var(--accent-gold);
}
.inv-cell.selected {
  border-color: var(--accent-gold);
  background: rgba(198, 166, 100, 0.2);
  box-shadow: 0 0 8px rgba(198, 166, 100, 0.3);
}

.item-icon {
  width: 60%;
  height: 60%;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  color: var(--text-main);
}
.emoji-icon {
  font-style: normal;
  line-height: 1;
}

/* 品质颜色 */
.q-common { color: var(--text-main); }
.q-rare { color: #3b82f6; text-shadow: 0 0 2px rgba(59, 130, 246, 0.3); }
.q-epic { color: #a855f7; text-shadow: 0 0 2px rgba(168, 85, 247, 0.3); }
.q-legendary { color: #eab308; text-shadow: 0 0 2px rgba(234, 179, 8, 0.3); }

.item-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  width: 100%;
  height: 100%;
  justify-content: center;
  padding: 6px 2px 0;
  overflow: hidden;
}
.item-wrapper i { font-size: 26px; }

.item-name-tiny {
  width: 100%;
  margin-top: auto;
  padding: 3px 4px 4px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.3px;
  line-height: 1.25;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  border-radius: 0 0 3px 3px;
  border-top: 1px solid rgba(140, 115, 86, 0.22);
  background: linear-gradient(180deg, rgba(255, 248, 235, 0.88), rgba(244, 231, 205, 0.75));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5), 0 -1px 3px rgba(140, 115, 86, 0.08);
}

.guild-card.dark-mode .item-name-tiny {
  border-color: rgba(212, 168, 83, 0.25);
  background: linear-gradient(180deg, rgba(30, 28, 24, 0.85), rgba(20, 18, 15, 0.75));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 -1px 3px rgba(0, 0, 0, 0.15);
}

.item-wrapper .qty {
  position: absolute; bottom: 0; right: 0;
  background: rgba(0,0,0,0.6); color: #fff;
  font-size: 10px; padding: 0 4px;
  border-radius: 2px 0 2px 0;
}

/* Talents List */
.talents-universe-container {
  flex: 1;
  overflow: hidden;
  position: relative;
  cursor: grab;
  user-select: none;
  background-image: radial-gradient(circle at center, rgba(198, 166, 100, 0.05) 0%, transparent 70%);
}

.talents-universe-container:active {
  cursor: grabbing;
}

.skills-universe {
  position: relative;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  transition: transform 0.05s linear;
}

.skill-core-node {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 60px;
  height: 60px;
  background: radial-gradient(circle, #c6a664, #8c7356);
  border-radius: 50%;
  box-shadow: 0 0 30px rgba(198, 166, 100, 0.6);
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 4px solid var(--bg-paper);
}

.core-symbol {
  font-size: 24px;
  color: #fff;
  animation: pulseCore 3s infinite ease-in-out;
}

@keyframes pulseCore {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.1); opacity: 0.8; }
}

/* Parchment Card Style */
.skill-parchment-card {
  width: 220px;
  background: #fdf6e3; /* Light parchment */
  background-image: url('https://www.transparenttextures.com/patterns/cream-paper.png');
  border: none;
  border-radius: 0;
  padding: 15px;
  /* Inset border to follow clip-path */
  box-shadow: inset 0 0 0 1px rgba(140, 115, 86, 0.4), inset 0 0 20px rgba(140, 115, 86, 0.05);
  /* Cut bottom-right corner */
  clip-path: polygon(0 0, 100% 0, 100% calc(100% - 30px), calc(100% - 30px) 100%, 0 100%);
  /* Drop shadow via filter */
  filter: drop-shadow(0 4px 6px rgba(0,0,0,0.1));
  position: relative;
  transition: all 0.3s ease;
  color: #3d342b;
  cursor: pointer;
}

/* Hover Effect */
.skill-parchment-card:hover {
  transform: scale(1.05);
  box-shadow: 0 8px 20px rgba(0,0,0,0.15);
  z-index: 10;
  border-color: #c6a664;
}

/* Card Deco Bar (Left Stripe) */
.card-deco-bar {
  position: absolute;
  top: 10px;
  bottom: 10px;
  left: 0;
  width: 4px;
  background: #c6a664;
  border-radius: 0 2px 2px 0;
}

.skill-parchment-card.skill-active .card-deco-bar { background: #ef4444; }
.skill-parchment-card.skill-passive .card-deco-bar { background: #22c55e; }
.skill-parchment-card.skill-special .card-deco-bar { background: #a855f7; }

.skill-card-visual {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
}

.skill-icon-hex {
  width: 40px;
  height: 40px;
  background: rgba(140, 115, 86, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%);
  color: #8c7356;
  font-size: 18px;
}

.skill-parchment-card.skill-active .skill-icon-hex { background: rgba(239, 68, 68, 0.1); color: #ef4444; }
.skill-parchment-card.skill-passive .skill-icon-hex { background: rgba(34, 197, 94, 0.1); color: #22c55e; }
.skill-parchment-card.skill-special .skill-icon-hex { background: rgba(168, 85, 247, 0.1); color: #a855f7; }

.skill-level-badge {
  font-size: 12px;
  font-family: monospace;
  color: #8c7356;
  font-weight: bold;
}

.skill-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 4px;
}

.skill-name {
  font-weight: bold;
  color: #3d342b;
  font-size: 16px;
  font-family: 'Noto Serif SC', serif;
}

.skill-type {
  font-size: 9px;
  text-transform: uppercase;
  color: #8c7356;
  font-weight: normal;
}

.skill-prof-bar-container {
  height: 4px;
  background: rgba(140, 115, 86, 0.2);
  margin-bottom: 6px;
  width: 100%;
  border-radius: 2px;
  overflow: hidden;
}

.skill-prof-fill {
  height: 100%;
  background: #4ade80;
  box-shadow: 0 0 4px rgba(74, 222, 128, 0.5);
  border-radius: 2px;
}

.skill-desc-preview {
  font-size: 12px;
  color: #5e5044;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.parchment-corner {
  position: absolute;
  width: 8px;
  height: 8px;
  border: 1px solid rgba(140, 115, 86, 0.3);
}

.parchment-corner.tr {
  top: 4px;
  right: 4px;
  border-bottom: none;
  border-left: none;
}

.parchment-corner.bl {
  bottom: 4px;
  left: 4px;
  border-top: none;
  border-right: none;
}

.empty-skills-text {
  position: absolute;
  top: 80px;
  width: 200px;
  left: -100px;
  text-align: center;
  color: var(--text-dim);
  font-style: italic;
}

/* Equipment View */
.equipment-view .view-header {
  flex-direction: column;
  align-items: flex-start;
  display: flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 10px;
  padding: 0 5px;
}

.inventory-view .view-header {
  flex-direction: column;
  align-items: stretch;
  padding-bottom: 0;
  margin-bottom: 10px;
  border-bottom: none;
}

.inv-title-group {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  border-bottom: 1px solid rgba(140, 115, 86, 0.3);
  padding-bottom: 5px;
}

.inv-filter-bar {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 5px;
  /* Hide scrollbar */
  scrollbar-width: none;
}
.inv-filter-bar::-webkit-scrollbar { display: none; }

.filter-chip {
  background: rgba(0,0,0,0.05);
  border: 1px solid var(--text-dim);
  color: var(--text-dim);
  padding: 2px 10px;
  border-radius: 12px;
  font-size: 11px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
}
.filter-chip.active, .filter-chip:hover {
  background: var(--accent-gold);
  color: #fff;
  border-color: var(--accent-gold);
}

.title-text {
  font-weight: bold;
  color: var(--text-main);
  font-size: 14px;
}

.header-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(to right, var(--text-dim), transparent);
  opacity: 0.3;
}

.equip-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
  padding: 5px;
}

.equip-card {
  display: flex;
  align-items: center;
  gap: 15px;
  background: rgba(0,0,0,0.03);
  border: 1px solid rgba(140, 115, 86, 0.2);
  border-radius: 6px;
  padding: 15px;
  position: relative;
  transition: all 0.2s;
  overflow: hidden;
}

.equip-card:hover {
  background: rgba(198, 166, 100, 0.1);
  border-color: var(--accent-gold);
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0,0,0,0.05);
}

.equip-card.has-item {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(140, 115, 86, 0.4);
}

.slot-icon-bg {
  width: 40px;
  height: 40px;
  background: rgba(0,0,0,0.1);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: var(--text-dim);
  border: 1px dashed var(--text-dim);
}

.has-item .slot-icon-bg {
  background: var(--accent-gold);
  color: #fff;
  border-style: solid;
  box-shadow: 0 2px 5px rgba(0,0,0,0.2);
}

.equip-info {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.slot-label {
  font-size: 10px;
  color: var(--text-dim);
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: 2px;
}

.equip-item-name {
  font-family: 'Cinzel', serif;
  font-weight: bold;
  font-size: 14px;
  color: var(--text-main);
}

.has-item .equip-item-name {
  color: var(--text-main);
  text-shadow: 0 0 1px rgba(0,0,0,0.1);
}

.status-indicator {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(0,0,0,0.1);
}

.has-item .status-indicator {
  background: #22c55e;
  box-shadow: 0 0 5px #22c55e;
}

.equip-card.clickable {
  cursor: pointer;
}

/* 双手武器槽位样式 */
.equip-card.two-handed {
  grid-column: span 2;
  background: linear-gradient(135deg, rgba(198, 166, 100, 0.1), rgba(0,0,0,0.03));
  border-color: rgba(198, 166, 100, 0.4);
}

.equip-card.two-handed .slot-icon-bg {
  width: 50px;
  height: 50px;
  font-size: 22px;
}

.equip-card.two-handed .slot-label {
  color: #c6a664;
  font-weight: bold;
}

.equip-btn {
  margin-top: 10px;
  background: var(--accent-gold);
  color: #fff;
  border: none;
  padding: 5px 15px;
  border-radius: 4px;
  cursor: pointer;
  font-family: inherit;
}

/* ===== Footer ===== */
.card-footer {
  margin-top: 10px;
  border-top: 2px solid var(--border-main);
  padding-top: 10px;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
}

.footer-stats {
  display: flex;
  gap: 20px;
}
.stat-box {
  background: var(--text-main);
  color: var(--bg-paper);
  padding: 4px 15px;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 100px;
  border: 2px solid var(--bg-paper);
  box-shadow: 0 2px 5px rgba(0,0,0,0.2);
}
.stat-box .label { font-size: 10px; opacity: 0.8; }
.stat-box .val { font-family: 'Cinzel'; font-size: 16px; font-weight: bold; }

.menu-select-bar {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}
.menu-title-deco {
  font-family: 'Cinzel';
  font-weight: bold;
  color: var(--text-main);
  margin-bottom: 5px;
  margin-right: 10px;
}
.menu-icons {
  display: flex;
  gap: 10px;
}
.menu-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  color: var(--text-dim);
  transition: all 0.2s;
  padding: 5px 10px;
}
.menu-btn:hover, .menu-btn.active {
  color: var(--text-main);
  background-color: var(--btn-hover);
  border-radius: 4px;
  transform: translateY(-2px);
}
.menu-btn i { font-size: 20px; margin-bottom: 2px; }
.menu-btn .menu-icon-img {
  width: 24px;
  height: 24px;
  margin-bottom: 4px;
  opacity: 0.6; /* 未选中时图标变淡，代替原本纯色字体的变淡 */
  transition: all 0.2s;
}
.menu-btn:hover .menu-icon-img, .menu-btn.active .menu-icon-img {
  opacity: 1; /* 选中或悬浮时恢复完全不透明 */
  filter: drop-shadow(0 2px 2px rgba(0,0,0,0.3)); /* 可选：增加一点立体感 */
}
.btn-label { font-size: 10px; font-weight: bold; }

/* 移动端适配 */
@media (max-width: 768px) {
  .guild-card {
    height: 95vh;
    width: 95vw;
    padding: 8px;
    max-height: 95vh;
  }
  
  /* 头部优化 */
  .card-header {
    flex-direction: row;
    flex-wrap: wrap;
    padding: 8px 4px;
    margin: -8px -8px 5px -8px;
  }
  
  .header-branding {
    width: 100%;
    margin-bottom: 8px;
    justify-content: center;
    text-align: center;
  }
  
  .card-title-block {
    align-items: center;
  }

  .header-status {
    width: 100%;
    justify-content: space-between;
    gap: 10px;
    padding: 0 5px;
  }
  
  .rank-stamp {
    transform: scale(0.9);
    margin-left: -5px;
  }
  
  .vitals-group {
    flex: 1;
    align-items: flex-end;
  }
  
  .level-row {
    font-size: 14px;
  }
  
  .level-display {
    font-size: 24px;
  }

  .bars-row {
    gap: 10px;
    width: 100%;
    justify-content: flex-end;
  }
  
  .status-bar .label {
    display: none; /* 手机端隐藏文字标签，只留数值，节省空间 */
  }
  
  .value-text {
    min-width: auto;
    font-size: 14px;
    padding: 0 5px;
  }

  /* 主体内容优化 - 左图右文混排布局 */
  .card-body {
    display: block;
    padding: 0;
    overflow-y: auto; /* 整个body滚动 */
    overflow-x: hidden;
    position: relative;
  }
  
  /* 左侧立绘 - 调整高度以匹配右侧文字内容 */
  .col-portrait {
    float: left;
    width: 100px;
    height: 125px;
    margin-right: 12px;
    margin-bottom: 5px;
  }

  .portrait-frame {
    height: 100%;
    border-width: 2px;
  }
  
  /* 必须确保中间的所有容器都是 block 且 visible，否则浮动环绕不生效 */
  .col-details,
  .viewport-panel {
    display: block !important;
    overflow: visible !important;
    width: auto;
  }

  .tab-view.attributes-view,
  .attributes-view .split-row {
    display: block !important;
    overflow: visible !important;
    width: auto;
  }

  .job-row {
    margin-bottom: 4px;
    padding-bottom: 4px;
    padding-top: 2px;
  }
  
  .job-name {
    font-size: 14px;
  }
  
  .exp-bar-container {
    display: none; /* 手机端为了对齐，暂时隐藏经验条 */
  }
  
  .viewport-panel {
    padding: 0;
    border: none;
    background: transparent;
  }

  /* 属性面板优化 */
  .attributes-view .split-row {
    display: block;
  }
  
  /* 基础档案显示在立绘右侧 */
  .profile-box {
    width: auto;
    margin-bottom: 0;
    border: none;
    background: transparent;
    padding: 0;
  }
  
  .profile-item {
    font-size: 12px;
    margin-bottom: 2px;
    line-height: 1.4;
  }

  /* 技能预览和其他内容清除浮动，显示在下方 */
  .skills-preview-box,
  .divider-line,
  .split-row.bottom {
    clear: both;
    display: block;
    width: 100%;
    margin-top: 10px;
  }
  
  .skills-preview-box {
    margin-bottom: 15px;
  }

  .attributes-view .split-row.bottom {
    flex-direction: column;
    overflow: visible;
  }
  
  .left-scroll-container {
    overflow: visible;
  }

  .weapon-box {
    margin-top: 10px;
  }

  /* 技能页、装备页、物品页 - 需要 flex 布局和固定高度，不能用 block */
  .talents-view,
  .equipment-view,
  .inventory-view {
    display: flex !important;
    flex-direction: column;
    overflow: hidden !important;
    clear: both; /* 清除浮动，避免被立绘浮动影响 */
  }

  .talents-view {
    min-height: 0;
    height: auto;
    max-height: none;
    overflow: visible !important;
    padding-bottom: 12px;
  }

  .talents-universe-container {
    min-height: 250px;
    flex: 1;
  }

  .equipment-view,
  .inventory-view {
    min-height: 250px;
  }

  /* 底部优化 */
  .card-footer {
    flex-direction: column;
    gap: 8px;
    padding-top: 5px;
    margin-top: 5px;
  }
  
  .footer-stats {
    width: 100%;
    justify-content: space-around;
  }
  
  .menu-select-bar {
    width: 100%;
    align-items: center;
  }
  
  .menu-title-deco {
    display: none;
  }
  
  .menu-icons {
    width: 100%;
    justify-content: space-between;
  }
  
  .menu-btn {
    padding: 4px 2px;
    flex: 1;
  }
  
  .btn-label {
    font-size: 9px;
    transform: scale(0.9);
  }
}

/* 嵌套的 3D 物品模态框样式 (复用) */
.item-artifact-modal {
  position: fixed;
  inset: 0;
  z-index: 3000;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(8px);
  display: flex;
  justify-content: center;
  align-items: center;
  perspective: 1200px;
  animation: sphereFadeIn 0.3s ease;
}

.artifact-scene {
  position: relative;
  width: 800px;
  height: 500px;
  display: flex;
  justify-content: center;
  align-items: center;
  transform-style: preserve-3d;
}

.artifact-glow {
  position: absolute;
  width: 400px;
  height: 400px;
  background: radial-gradient(circle, var(--glow-color) 0%, transparent 70%);
  opacity: 0.2;
  filter: blur(40px);
  z-index: 0;
  animation: pulseGlow 4s infinite alternate;
}

.artifact-core {
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 10;
  transform: translateZ(50px);
}

.core-frame {
  width: 140px;
  height: 140px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  background: rgba(0, 0, 0, 0.6);
  border-radius: 20px;
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
  box-shadow: 0 0 20px rgba(0,0,0,0.5);
  margin-bottom: 20px;
  transition: all 0.3s ease;
  animation: floatArtifact 6s ease-in-out infinite;
}

.core-frame.q-rare { border-color: #3b82f6; box-shadow: 0 0 30px rgba(59, 130, 246, 0.3); }
.core-frame.q-epic { border-color: #a855f7; box-shadow: 0 0 30px rgba(168, 85, 247, 0.3); }
.core-frame.q-legendary { border-color: #eab308; box-shadow: 0 0 30px rgba(234, 179, 8, 0.3); }

.item-visual {
  font-size: 64px;
  color: #fff;
  filter: drop-shadow(0 0 10px rgba(255,255,255,0.5));
}

.item-count-badge {
  position: absolute;
  bottom: -10px;
  right: -10px;
  background: #3d342b;
  color: #fff;
  border: 1px solid #c6a664;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: bold;
}

.artifact-name {
  font-family: 'Cinzel', serif;
  font-size: 18px;
  color: #fff;
  text-shadow: 0 2px 4px rgba(0,0,0,0.8);
  margin: 10px 0 0 0;
  letter-spacing: 1px;
  text-align: center;
  max-width: 220px;
  word-wrap: break-word;
  overflow-wrap: break-word;
  line-height: 1.4;
}

/* 长物品名称自适应缩小 */
.artifact-name.long-name {
  font-size: 14px;
  letter-spacing: 0.5px;
  max-width: 200px;
  line-height: 1.3;
}

.data-lines {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  gap: 60px;
  width: 250px;
}

.data-lines.left {
  right: 60%;
  align-items: flex-end;
  text-align: right;
}

.data-lines.right {
  left: 60%;
  align-items: flex-start;
  text-align: left;
}

.line-group {
  display: flex;
  flex-direction: column;
  position: relative;
  opacity: 0;
  animation: slideLine 0.5s ease forwards;
}

.line-group.top { animation-delay: 0.1s; }
.line-group.bottom { animation-delay: 0.2s; }
.line-group.mid { animation-delay: 0.3s; }

.line-label {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.5);
  letter-spacing: 1px;
  margin-bottom: 2px;
}

.line-value {
  font-size: 18px;
  color: #fff;
  font-family: 'Cinzel', serif;
}

.line-deco {
  height: 2px;
  width: 100px;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.5), transparent);
  margin-top: 5px;
  position: relative;
}

.left .line-deco { background: linear-gradient(to left, rgba(255,255,255,0.8), transparent); }
.right .line-deco { background: linear-gradient(to right, rgba(255,255,255,0.8), transparent); }

.artifact-desc-panel {
  position: absolute;
  bottom: -40px;
  width: 60%;
  text-align: center;
  color: rgba(255, 255, 255, 0.8);
  font-family: 'Noto Serif JP', serif;
  background: linear-gradient(to right, transparent, rgba(0,0,0,0.5), transparent);
  padding: 15px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.desc-text {
  font-size: 14px;
  line-height: 1.6;
  font-style: italic;
}

@keyframes pulseGlow {
  from { opacity: 0.2; transform: scale(1); }
  to { opacity: 0.4; transform: scale(1.1); }
}

@keyframes floatArtifact {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

@keyframes slideLine {
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
}

.left .line-group { animation-name: slideLineLeft; }
@keyframes slideLineLeft {
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
}

.right .line-group { animation-name: slideLineRight; }
@keyframes slideLineRight {
  from { opacity: 0; transform: translateX(-20px); }
  to { opacity: 1; transform: translateX(0); }
}

/* 物品详情 - 水泡动作按钮 */
.side-action-bubble {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 100;
  animation: bubbleFloat 4s ease-in-out infinite;
}

.side-action-bubble.left {
  left: 60px;
  animation-delay: 0s;
}

.side-action-bubble.right {
  right: 60px;
  animation-delay: 2s;
}

.bubble-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, rgba(50, 50, 50, 0.95), rgba(15, 15, 15, 0.98));
  border: 2px solid rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.85);
  cursor: pointer;
  gap: 4px;
  box-shadow: 
    0 10px 30px rgba(0, 0, 0, 0.7),
    inset 0 3px 12px rgba(255, 255, 255, 0.08),
    inset 0 -8px 20px rgba(0, 0, 0, 0.4);
  transition: all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
}

.bubble-btn i {
  font-size: 22px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
  transition: all 0.3s ease;
}

.bubble-btn span {
  font-size: 11px;
  font-weight: bold;
  letter-spacing: 0.5px;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.bubble-btn:hover {
  transform: scale(1.12);
  border-color: rgba(255, 255, 255, 0.35);
  box-shadow: 
    0 15px 40px rgba(0, 0, 0, 0.8),
    inset 0 3px 15px rgba(255, 255, 255, 0.15),
    0 0 25px rgba(198, 166, 100, 0.25);
}

.bubble-btn:hover i {
  color: #fff;
  transform: scale(1.15);
}

.bubble-btn:active {
  transform: scale(1.02);
}

/* 装备按钮特殊样式 */
.equip-bubble:hover {
  border-color: rgba(34, 197, 94, 0.5);
  box-shadow: 
    0 15px 40px rgba(0, 0, 0, 0.8),
    inset 0 3px 15px rgba(255, 255, 255, 0.15),
    0 0 25px rgba(34, 197, 94, 0.3);
}

.equip-bubble:hover i {
  color: #22c55e;
}

/* 丢弃按钮特殊样式 */
.discard-bubble:hover {
  border-color: rgba(239, 68, 68, 0.5);
  box-shadow: 
    0 15px 40px rgba(0, 0, 0, 0.8),
    inset 0 3px 15px rgba(255, 255, 255, 0.15),
    0 0 25px rgba(239, 68, 68, 0.3);
}

.discard-bubble:hover i {
  color: #ef4444;
}

/* 拆卸按钮特殊样式 */
.unequip-bubble:hover {
  border-color: rgba(239, 68, 68, 0.5);
  box-shadow: 
    0 15px 40px rgba(0, 0, 0, 0.8),
    inset 0 3px 15px rgba(255, 255, 255, 0.15),
    0 0 25px rgba(239, 68, 68, 0.3);
}

.unequip-bubble:hover i {
  color: #ef4444;
}

@keyframes bubbleFloat {
  0%, 100% { transform: translateY(-50%); }
  25% { transform: translateY(-52%) translateX(3px); }
  50% { transform: translateY(-48%); }
  75% { transform: translateY(-50%) translateX(-3px); }
}

@keyframes sphereFadeIn {
  from { opacity: 0; transform: scale(0.9); }
  to { opacity: 1; transform: scale(1); }
}

/* 新增：3D 种族光球效果 */
.race-sphere-modal {
  position: fixed;
  inset: 0;
  z-index: 3000;
  background: rgba(0, 0, 0, 0.9);
  backdrop-filter: blur(10px);
  display: flex;
  justify-content: center;
  align-items: center;
  perspective: 1200px;
  animation: sphereFadeIn 0.5s ease;
}

.sphere-scene {
  position: relative;
  width: 600px;
  height: 600px;
  display: flex;
  justify-content: center;
  align-items: center;
  transform-style: preserve-3d;
}

/* 中心球体 */
.core-sphere {
  width: 180px;
  height: 180px;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.9), rgba(198, 166, 100, 0.8), rgba(61, 52, 43, 0.9));
  box-shadow: 
    0 0 60px rgba(198, 166, 100, 0.4),
    inset 0 0 30px rgba(0, 0, 0, 0.5);
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10;
  animation: floatSphere 6s ease-in-out infinite;
}

.inner-light {
  position: absolute;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255,255,255,0.2) 0%, transparent 70%);
  mix-blend-mode: overlay;
}

.race-title-group {
  text-align: center;
  z-index: 20;
  transform: translateZ(20px);
}

.label-tiny {
  font-size: 10px;
  letter-spacing: 2px;
  color: rgba(255, 255, 255, 0.7);
  display: block;
  margin-bottom: 2px;
}

.race-title-text {
  font-family: 'Cinzel', serif;
  font-size: 24px;
  color: #fff;
  margin: 0;
  text-shadow: 0 2px 4px rgba(0,0,0,0.5);
  font-weight: bold;
}

/* 轨道环 */
.orbit-ring {
  position: absolute;
  width: 400px;
  height: 400px;
  border: 1px dashed rgba(255, 255, 255, 0.15);
  border-radius: 50%;
  transform-style: preserve-3d;
  animation: rotateOrbit 30s linear infinite;
}

/* 卫星节点 */
.satellite-node {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  transform-style: preserve-3d;
  /* --angle 由内联样式提供 */
  transform: rotateZ(var(--angle)) translateY(-200px);
}

/* 新增：静态稳定器，抵消初始角度 */
.satellite-stabilizer {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  transform: rotateZ(calc(var(--angle) * -1));
}

.satellite-body {
  width: auto;
  background: rgba(20, 20, 20, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.2);
  padding: 6px 12px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #fff;
  white-space: nowrap;
  box-shadow: 0 4px 10px rgba(0,0,0,0.5);
  animation: counterRotate 30s linear infinite;
  transition: all 0.3s ease;
  cursor: pointer;
}

.satellite-body:hover {
  background: rgba(198, 166, 100, 0.2);
  border-color: #c6a664;
  transform: scale(1.1);
  box-shadow: 0 0 15px rgba(198, 166, 100, 0.4);
  z-index: 100;
}

.satellite-body i {
  color: #c6a664;
}

.satellite-node.buff .satellite-body i { color: #22c55e; }
.satellite-node.debuff .satellite-body i { color: #ef4444; }
.satellite-node.neutral .satellite-body i { color: #a855f7; }

.satellite-label {
  font-size: 12px;
  font-weight: bold;
}

/* 底部面板 */
.sphere-info-panel {
  position: absolute;
  bottom: -120px;
  width: 80%;
  text-align: center;
  color: rgba(255, 255, 255, 0.8);
  font-family: 'Noto Serif JP', serif;
  background: linear-gradient(to right, transparent, rgba(0,0,0,0.6), transparent);
  padding: 10px;
  border-top: 1px solid rgba(198, 166, 100, 0.3);
  border-bottom: 1px solid rgba(198, 166, 100, 0.3);
}

.info-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.race-desc {
  font-size: 14px;
  margin: 0;
  line-height: 1.6;
  text-shadow: 0 1px 2px #000;
}

.race-effect {
  font-size: 13px;
  color: #e2e8f0;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
}

.effect-label {
  font-size: 10px;
  background: #a855f7;
  color: #fff;
  padding: 2px 6px;
  border-radius: 2px;
  font-weight: bold;
}

@keyframes rotateOrbit {
  from { transform: rotateZ(0deg); }
  to { transform: rotateZ(360deg); }
}

@keyframes counterRotate {
  from { transform: rotateZ(0deg); }
  to { transform: rotateZ(-360deg); }
}

@keyframes floatSphere {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

@keyframes sphereFadeIn {
  from { opacity: 0; transform: scale(0.9); }
  to { opacity: 1; transform: scale(1); }
}

/* 物品详情 3D 模态框 移动端适配 */
@media (max-width: 768px) {
  .artifact-scene {
    width: 320px;
    height: 400px;
    flex-direction: column;
  }
  
  .core-frame {
    width: 80px;
    height: 80px;
  }
  
  .item-visual { font-size: 32px; }
  .artifact-name { font-size: 18px; }
  
  .data-lines {
    position: relative;
    width: 100%;
    flex-direction: row;
    justify-content: space-around;
    top: auto;
    transform: none;
    margin-top: 20px;
    gap: 10px;
  }
  
  .data-lines.left, .data-lines.right {
    left: auto; right: auto;
    text-align: center;
    align-items: center;
  }
  
  .line-deco { width: 40px; margin: 5px auto; background: rgba(255,255,255,0.3); }
  
  .artifact-desc-panel {
    bottom: -60px;
    width: 90%;
  }
  
  /* 水泡按钮移动端适配 */
  .side-action-bubble.left {
    left: 15px;
  }
  
  .side-action-bubble.right {
    right: 15px;
  }
  
  .bubble-btn {
    width: 55px;
    height: 55px;
  }
  
  .bubble-btn i {
    font-size: 18px;
  }
  
  .bubble-btn span {
    font-size: 9px;
  }
}

/* 移动端适配 */
@media (max-width: 768px) {
  .sphere-scene {
    width: 320px;
    height: 320px;
  }

  .core-sphere {
    width: 100px;
    height: 100px;
    box-shadow: 0 0 30px rgba(198, 166, 100, 0.4), inset 0 0 15px rgba(0, 0, 0, 0.5);
  }

  .race-title-text {
    font-size: 16px;
  }

  .orbit-ring {
    width: 220px;
    height: 220px;
  }

  /* 缩小轨道半径: 从 200px -> 110px */
  .satellite-node {
    transform: rotateZ(var(--angle)) translateY(-110px);
  }

  .satellite-body {
    padding: 3px 6px;
    gap: 4px;
    border-radius: 12px;
  }
  .satellite-body i {
    font-size: 12px;
  }
  .satellite-label {
    font-size: 10px;
  }

  .sphere-info-panel {
    bottom: -140px; /* 给下方留出更多空间，防止遮挡 */
    width: 95%;
    padding: 10px 5px;
  }

  .race-desc {
    font-size: 12px;
  }
}

/* ===== 设置视图 (Settings Tab) ===== */
.settings-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow-y: auto;
}

.settings-form-container {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 4px 8px;
}

.settings-field-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.settings-field-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 700;
  color: var(--accent-gold);
  letter-spacing: 1px;
  text-transform: uppercase;
  text-shadow: var(--text-shadow-light);
}

.settings-field-icon {
  width: 20px;
  height: 20px;
  object-fit: contain;
  opacity: 0.85;
}

.settings-input-wrapper,
.settings-textarea-wrapper {
  position: relative;
}

.settings-text-input {
  width: 100%;
  padding: 10px 60px 10px 14px;
  background: var(--panel-bg);
  border: 1.5px solid var(--panel-border);
  border-radius: 6px;
  color: var(--text-main);
  font-family: 'Noto Serif JP', serif;
  font-size: 15px;
  outline: none;
  transition: border-color 0.25s, box-shadow 0.25s;
  box-sizing: border-box;
}

.settings-text-input:focus {
  border-color: var(--accent-gold);
  box-shadow: 0 0 0 2px rgba(198, 166, 100, 0.18);
}

.settings-textarea {
  width: 100%;
  padding: 10px 14px 28px 14px;
  background: var(--panel-bg);
  border: 1.5px solid var(--panel-border);
  border-radius: 6px;
  color: var(--text-main);
  font-family: 'Noto Serif JP', serif;
  font-size: 14px;
  line-height: 1.6;
  outline: none;
  resize: vertical;
  min-height: 72px;
  max-height: 150px;
  transition: border-color 0.25s, box-shadow 0.25s;
  box-sizing: border-box;
}

.settings-textarea:focus {
  border-color: var(--accent-gold);
  box-shadow: 0 0 0 2px rgba(198, 166, 100, 0.18);
}

.settings-char-count {
  position: absolute;
  right: 10px;
  bottom: 6px;
  font-size: 11px;
  color: var(--text-dim);
  opacity: 0.7;
  pointer-events: none;
  font-family: monospace;
}

.settings-input-wrapper .settings-char-count {
  top: 50%;
  bottom: auto;
  transform: translateY(-50%);
}

.settings-action-bar {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 4px;
}

.settings-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  border-radius: 6px;
  border: 1.5px solid var(--panel-border);
  font-family: 'Noto Serif JP', serif;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s;
  background: var(--panel-bg);
  color: var(--text-main);
}

.settings-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.settings-btn-reset:not(:disabled):hover {
  background: rgba(180, 80, 80, 0.12);
  border-color: rgba(180, 80, 80, 0.4);
  color: #c06060;
}

.settings-btn-save {
  background: linear-gradient(135deg, rgba(198, 166, 100, 0.2), rgba(198, 166, 100, 0.08));
  border-color: var(--accent-gold);
  color: var(--accent-gold);
}

.settings-btn-save:not(:disabled):hover {
  background: linear-gradient(135deg, rgba(198, 166, 100, 0.35), rgba(198, 166, 100, 0.15));
  box-shadow: 0 2px 12px rgba(198, 166, 100, 0.2);
}

.settings-toggle-row {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 14px;
  min-height: 44px;
  padding: 6px 10px;
  background: linear-gradient(135deg, rgba(198, 166, 100, 0.08), rgba(255, 255, 255, 0.2));
  border: 1.5px solid var(--panel-border);
  border-radius: 6px;
  cursor: pointer;
  transition: border-color 0.25s, box-shadow 0.25s, background 0.25s;
  box-sizing: border-box;
}

.settings-toggle-row:hover,
.settings-toggle-row.active {
  border-color: var(--accent-gold);
  box-shadow: 0 2px 14px rgba(198, 166, 100, 0.16);
}

.settings-toggle-row input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.settings-toggle-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--accent-gold);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 1px;
  white-space: nowrap;
}

.settings-toggle-switch {
  position: relative;
  width: 46px;
  height: 24px;
  border: 1px solid rgba(140, 115, 86, 0.55);
  border-radius: 999px;
  background: rgba(60, 50, 42, 0.16);
  box-shadow: inset 0 1px 5px rgba(40, 30, 20, 0.18);
}

.settings-toggle-switch::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 4px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #8c7356;
  box-shadow: 0 1px 4px rgba(40, 30, 20, 0.28);
  transition: transform 0.25s, background 0.25s, box-shadow 0.25s;
}

.settings-toggle-row.active .settings-toggle-switch {
  background: rgba(198, 166, 100, 0.24);
  border-color: var(--accent-gold);
}

.settings-toggle-row.active .settings-toggle-switch::after {
  transform: translateX(21px);
  background: var(--accent-gold);
  box-shadow: 0 0 10px rgba(198, 166, 100, 0.38);
}

.settings-toggle-copy {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.settings-toggle-copy strong {
  color: var(--text-main);
  font-size: 13px;
  letter-spacing: 0.5px;
}

.settings-toggle-copy small {
  color: var(--text-dim);
  font-size: 11px;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.settings-hint-box {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 14px;
  background: rgba(198, 166, 100, 0.06);
  border: 1px dashed var(--panel-border);
  border-radius: 6px;
  font-size: 12px;
  color: var(--text-dim);
  line-height: 1.5;
}

.settings-hint-box i {
  margin-top: 2px;
  color: var(--accent-gold);
  opacity: 0.7;
  flex-shrink: 0;
}

/* 暗色模式下输入框适配 */
.guild-card.dark-mode .settings-text-input,
.guild-card.dark-mode .settings-textarea {
  background: rgba(30, 30, 36, 0.6);
  border-color: rgba(70, 66, 62, 0.6);
}

.guild-card.dark-mode .settings-text-input::placeholder,
.guild-card.dark-mode .settings-textarea::placeholder {
  color: rgba(160, 155, 148, 0.5);
}

/* 移动端适配 */
@media (max-width: 700px) {
  .settings-form-container {
    padding: 2px 2px;
    gap: 12px;
  }

  .settings-text-input {
    font-size: 14px;
    padding: 8px 50px 8px 10px;
  }

  .settings-textarea {
    font-size: 13px;
    min-height: 80px;
  }

  .settings-action-bar {
    flex-direction: column;
  }

  .settings-btn {
    justify-content: center;
  }
}

.item-effect-display {
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  justify-content: center;
}

.effect-label {
  background: #a855f7;
  color: #fff;
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: bold;
}

.effect-value {
  color: #e2e8f0;
  font-size: 13px;
}

/* Portrait Hover Overlay */
.portrait-hover-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #fff;
  opacity: 0;
  transition: opacity 0.3s ease;
  gap: 8px;
  z-index: 5;
}

.portrait-upload-modal {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.8);
  z-index: 3000;
  display: flex;
  justify-content: center;
  align-items: center;
  backdrop-filter: blur(5px);
}
.pum-content {
  background: var(--bg-paper);
  border: 2px solid var(--border-main);
  padding: 20px;
  border-radius: 8px;
  min-width: 300px;
  display: flex;
  flex-direction: column;
  gap: 15px;
}
.pum-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
  border-bottom: 1px solid var(--border-main);
  padding-bottom: 10px;
}
.close-btn-mini {
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  font-size: 16px;
}
.close-btn-mini:hover { color: var(--text-main); }
/* Talents & Skills Book Layout */
.ts-book-container {
  display: flex;
  gap: 20px;
  flex: 1;
  height: calc(100% - 40px);
  min-height: 0;
}

.ts-list-pane {
  flex: 1;
  border-right: 2px dashed rgba(140, 115, 86, 0.4);
  padding-right: 15px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

/* 技能树样式 */
.skill-tree-scroll-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 10px;
  /* 确保有一定的内边距，防止贴边 */
  padding-left: 20px;
  padding-right: 20px;
}

.skill-tree-canvas {
  display: flex;
  flex-direction: column-reverse; /* 自下而上 */
  align-items: center;
  gap: 35px;
  padding-bottom: 20px;
  width: 100%;
}

.skill-tree-level {
  display: flex;
  justify-content: center;
  gap: 15px;
  position: relative;
  width: 100%;
  flex-wrap: wrap; /* 允许换行以防超出边界 */
}

/* 连接线 */
.skill-tree-level:not(:first-child)::after {
  content: '';
  position: absolute;
  bottom: -25px; /* 连接到下一层 */
  left: 50%;
  transform: translateX(-50%);
  width: 2px;
  height: 10px;
  background-color: rgba(140, 115, 86, 0.4);
  z-index: 0;
}
.skill-tree-level:not(:last-child)::before {
  content: '';
  position: absolute;
  top: -25px; /* 连接到上一层 */
  left: 50%;
  transform: translateX(-50%);
  width: 2px;
  height: 10px;
  background-color: rgba(140, 115, 86, 0.4);
  z-index: 0;
}

.skill-tree-node {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  z-index: 1;
  transition: transform 0.2s, filter 0.2s;
  padding: 5px;
  border-radius: 8px;
  background: transparent;
}

.skill-tree-node:hover {
  transform: scale(1.1);
}

.skill-tree-node.active {
  background: rgba(140, 115, 86, 0.1);
  box-shadow: 0 0 10px rgba(140, 115, 86, 0.3);
}

.skill-node-icon-wrapper {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #2c251d; /* 深色背景，符合主题 */
  border: 2px solid rgba(140, 115, 86, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  box-shadow: 0 4px 6px rgba(0,0,0,0.3);
  position: relative;
  overflow: hidden;
}

.skill-node-icon-wrapper::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  box-shadow: inset 0 0 10px rgba(0,0,0,0.8);
  pointer-events: none;
}

.skill-node-icon {
  width: 24px;
  height: 24px;
  object-fit: contain;
  image-rendering: pixelated; /* 保持像素感 */
}

.skill-node-name {
  font-size: 11px;
  color: var(--text-main);
  font-weight: bold;
  text-shadow: 0 1px 0 rgba(255,255,255,0.5);
  text-align: center;
  max-width: 68px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.skill-tree-node.active .skill-node-icon-wrapper {
  border-color: var(--accent-gold);
  box-shadow: 0 0 15px rgba(198, 166, 100, 0.5);
}
.skill-tree-node.active .skill-node-name {
  color: var(--accent-gold);
}

.ts-detail-pane {
  flex: 1.2;
  display: flex;
  flex-direction: column;
  padding: 0 10px;
  overflow-y: auto;
}

.ts-detail-content {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.ts-detail-header {
  display: flex;
  align-items: flex-start;
  gap: 15px;
  margin-bottom: 15px;
  border-bottom: 2px solid rgba(140, 115, 86, 0.4);
  padding-bottom: 12px;
}

.ts-detail-visual-icon {
  width: 64px;
  height: 64px;
  background: linear-gradient(135deg, rgba(253, 246, 227, 0.8) 0%, rgba(230, 213, 184, 0.8) 100%);
  border: 3px solid var(--border-main);
  border-radius: 8px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 32px;
  color: var(--text-dim);
  box-shadow: 2px 2px 0 rgba(62, 39, 35, 0.2), inset 0 0 8px rgba(140, 115, 86, 0.3);
  flex-shrink: 0;
}

.ts-detail-header-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
}

.ts-detail-title {
  font-size: 22px;
  font-weight: bold;
  color: var(--text-main);
  line-height: 1.3;
  text-shadow: var(--text-shadow-hard);
  word-break: break-word;
}

.ts-detail-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.ts-detail-badge {
  background: var(--text-dim);
  color: #fff;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 13px;
  font-weight: bold;
  white-space: nowrap;
  box-shadow: 1px 1px 0 rgba(0,0,0,0.2);
}

.ts-detail-badge.q-common { background: #8c7356; }
.ts-detail-badge.q-uncommon { background: #16a34a; }
.ts-detail-badge.q-rare { background: #2563eb; }
.ts-detail-badge.q-epic { background: #9333ea; }
.ts-detail-badge.q-legendary { background: #ca8a04; }

.ts-stat {
  font-size: 13px;
  font-weight: bold;
  color: var(--text-main);
  background: rgba(140, 115, 86, 0.2);
  padding: 2px 8px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
  box-shadow: inset 0 0 4px rgba(255,255,255,0.5);
}

.ts-proficiency-panel {
  padding: 10px 12px;
  background: rgba(253, 246, 227, 0.7);
  border: 1px solid rgba(140, 115, 86, 0.4);
  border-radius: 6px;
  box-shadow: inset 0 0 8px rgba(140, 115, 86, 0.08);
  flex-shrink: 0;
}

.ts-proficiency-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
  color: var(--text-dim);
  font-size: 13px;
  font-weight: bold;
}

.ts-proficiency-header strong {
  color: var(--text-main);
  font-size: 14px;
}

.ts-proficiency-track {
  width: 100%;
  height: 10px;
  background: rgba(140, 115, 86, 0.14);
  border: 1px solid rgba(140, 115, 86, 0.4);
  border-radius: 999px;
  overflow: hidden;
  box-shadow: inset 0 1px 3px rgba(0,0,0,0.12);
}

.ts-proficiency-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #d97706 0%, #f59e0b 45%, #22c55e 100%);
  transition: width 0.3s ease;
}

.ts-desc-box {
  position: relative;
  background: rgba(140, 115, 86, 0.1);
  border: 2px solid rgba(140, 115, 86, 0.4);
  border-radius: 6px;
  padding: 15px;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.ts-desc-bg-icon {
  position: absolute;
  right: -20px;
  bottom: -20px;
  font-size: 120px;
  color: rgba(140, 115, 86, 0.08);
  transform: rotate(-15deg);
  pointer-events: none;
  z-index: 0;
}

.ts-detail-desc-card {
  background: rgba(253, 246, 227, 0.5);
  border: 1px dashed rgba(140, 115, 86, 0.4);
  border-radius: 6px;
  padding: 12px;
  margin-bottom: 15px;
  flex: 1 0 auto;
  display: flex;
  flex-direction: column;
}

.ts-detail-desc-title {
  font-size: 12px;
  font-weight: bold;
  color: var(--text-dim);
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 6px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.ts-detail-desc {
  font-family: 'Noto Serif SC', serif;
  font-size: 15px;
  line-height: 1.7;
  color: var(--text-main);
  white-space: pre-wrap;
  text-shadow: 1px 1px 0 rgba(255,255,255,0.5);
  flex: 1;
}

.ts-detail-bottom-panels {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.ts-detail-effect {
  background: linear-gradient(135deg, rgba(253, 246, 227, 0.8) 0%, rgba(230, 213, 184, 0.8) 100%);
  border: 1px solid rgba(140, 115, 86, 0.4);
  border-radius: 6px;
  padding: 15px 12px 12px;
  position: relative;
  box-shadow: inset 0 0 10px rgba(140, 115, 86, 0.1), 0 2px 4px rgba(0,0,0,0.05);
  flex-shrink: 0;
  margin-bottom: 2px;
}

.ts-effect-label {
  position: absolute;
  top: -10px;
  left: 12px;
  background: var(--text-dim);
  padding: 2px 10px;
  font-size: 12px;
  font-weight: bold;
  color: #fdf6e3;
  border: 1px solid var(--text-main);
  border-radius: 4px;
  box-shadow: 1px 1px 0 rgba(0,0,0,0.2);
  letter-spacing: 1px;
}

.ts-effect-text {
  font-size: 14px;
  color: var(--text-main);
  line-height: 1.6;
  font-weight: 500;
}

.ts-empty-detail {
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: var(--text-dim);
  text-align: center;
  font-size: 18px;
  background: rgba(140, 115, 86, 0.05);
  border: 2px dashed rgba(140, 115, 86, 0.4);
  border-radius: 8px;
}

.ts-empty {
  text-align: center;
  color: var(--text-dim);
  padding: 20px;
}

/* Custom Scrollbar for TS */
.custom-scrollbar-wrapper::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar-wrapper::-webkit-scrollbar-track {
  background: rgba(140, 115, 86, 0.1);
  border-radius: 3px;
}
.custom-scrollbar-wrapper::-webkit-scrollbar-thumb {
  background: rgba(140, 115, 86, 0.4);
  border-radius: 3px;
}

/* Hide scrollbars in player skill detail view while preserving scroll */
.talents-view .skill-tree-scroll-area,
.talents-view .ts-detail-pane,
.talents-view .ts-desc-box {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.talents-view .ts-detail-pane,
.talents-view .ts-desc-box {
  overflow-x: hidden;
}

.talents-view .skill-tree-scroll-area::-webkit-scrollbar,
.talents-view .ts-detail-pane::-webkit-scrollbar,
.talents-view .ts-desc-box::-webkit-scrollbar {
  width: 0;
  height: 0;
  display: none;
}

@media (max-width: 768px) {
  .ts-book-container {
    flex-direction: column;
    height: auto;
    flex: none;
    gap: 14px;
  }
  .ts-list-pane {
    border-right: none;
    border-bottom: 2px dashed rgba(140, 115, 86, 0.4);
    padding-right: 0;
    padding-bottom: 15px;
    height: auto;
    min-height: 160px;
    max-height: 220px;
    flex: none;
  }
  .ts-detail-pane {
    padding: 15px 0 0 0;
    flex: none;
    min-height: 0;
    overflow: visible;
  }
  .ts-detail-content {
    height: auto;
    min-height: 0;
  }
  .ts-detail-header {
    gap: 12px;
    margin-bottom: 12px;
    padding-bottom: 10px;
  }
  .ts-detail-visual-icon {
    width: 56px;
    height: 56px;
  }
  .ts-detail-title {
    font-size: 18px;
  }
  .ts-desc-box {
    padding: 12px;
    overflow: visible;
    flex: none;
  }
  .ts-detail-desc {
    font-size: 14px;
    line-height: 1.65;
  }
  .ts-detail-desc-card {
    flex: none;
    margin-bottom: 12px;
  }
  .ts-detail-bottom-panels {
    gap: 12px;
  }
}
</style>
