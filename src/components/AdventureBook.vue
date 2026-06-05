<template>
  <!-- 主体羊皮纸书卷 -->
  <div class="parchment-container" :class="adventureThemeClass">
    <!-- 关闭按钮 -->
    <button class="close-book-btn" @click="$emit('close')">
      <i class="fas fa-times"></i>
    </button>

    <!-- 纸张光影层 -->
    <div class="paper-texture-overlay"></div>
    <div class="paper-vignette"></div>
    
    <!-- 装饰边角 -->
    <div class="ornament-corner top-left"></div>
    <div class="ornament-corner top-right"></div>
    <div class="ornament-corner bottom-left"></div>
    <div class="ornament-corner bottom-right"></div>

    <!-- 移动端侧边栏切换按钮 -->
    <button class="mobile-toggle-btn left-toggle" @click="toggleLeftPanel">
      <img src="/Icons_Essential/v1.2/Icons/CatHead.png" class="mobile-toggle-icon" alt="玩家" />
    </button>
    <button class="mobile-toggle-btn right-toggle" @click="toggleRightPanel">
      <img src="/Icons_Essential/v1.2/Icons/Document.png" class="mobile-toggle-icon" alt="文档" />
    </button>

    <div
      v-if="activeWorldEventAnnouncement"
      :key="worldEventAnnouncementPlayId"
      class="world-event-announcement"
      aria-live="polite"
      @click="dismissWorldEventAnnouncement"
    >
      <div class="world-event-announcement-inner" :class="{ 'is-dismissing': isDismissingWorldEvent }">
        <div class="world-event-announcement-pin"></div>
        <div class="world-event-announcement-overline">
          <span class="world-event-announcement-line"></span>
          <span class="world-event-announcement-overline-text">世界大事</span>
          <span class="world-event-announcement-line"></span>
        </div>
        <div class="world-event-announcement-headline">
          <span class="world-event-announcement-icon">{{ activeWorldEventAnnouncement.icon || '⚡' }}</span>
          <span class="world-event-announcement-name">{{ activeWorldEventAnnouncement.name }}</span>
        </div>
        <div class="world-event-announcement-location">
          事件「{{ activeWorldEventAnnouncement.name }}」在 {{ activeWorldEventAnnouncement.locationText || '未知之地' }} {{ activeWorldEventAnnouncement.actionText || '发生了' }}
        </div>
        <div class="world-event-announcement-hint">点击阅毕</div>
      </div>
    </div>

    <!-- 剧情推进公告弹窗 -->
    <div
      v-if="activeStoryProgressAnnouncement"
      :key="storyProgressAnnouncementPlayId"
      class="story-progress-announcement"
      aria-live="polite"
      @click="dismissStoryProgressAnnouncement"
    >
      <div class="story-progress-announcement-backdrop"></div>
      <div class="story-progress-announcement-inner" :class="{ 'is-dismissing': isDismissingStoryProgress }">
        <div class="story-progress-announcement-scroll-cap top"></div>
        <div class="story-progress-announcement-body">
          <div class="story-progress-announcement-overline">
            <span class="story-progress-announcement-deco-line"></span>
            <span class="story-progress-announcement-overline-text">剧情推进</span>
            <span class="story-progress-announcement-deco-line"></span>
          </div>
          <div class="story-progress-announcement-chapter">
            <span class="story-progress-announcement-icon">📜</span>
            <span class="story-progress-announcement-title">{{ activeStoryProgressAnnouncement.toNodeTitle }}</span>
          </div>
          <div class="story-progress-announcement-route" v-if="activeStoryProgressAnnouncement.fromNodeTitle">
            <span class="story-progress-announcement-from">{{ activeStoryProgressAnnouncement.fromNodeTitle }}</span>
            <span class="story-progress-announcement-arrow">⟶</span>
            <span class="story-progress-announcement-to">{{ activeStoryProgressAnnouncement.toNodeTitle }}</span>
          </div>
          <div class="story-progress-announcement-summary" v-if="activeStoryProgressAnnouncement.summary">
            {{ activeStoryProgressAnnouncement.summary }}
          </div>
          <div class="story-progress-announcement-hint">点击阅毕</div>
        </div>
        <div class="story-progress-announcement-scroll-cap bottom"></div>
      </div>
    </div>

    <div
      v-if="activeNpcInteractionPrompt"
      :key="activeNpcInteractionPrompt.id"
      class="npc-interaction-prompt"
      aria-live="polite"
    >
      <div class="npc-interaction-prompt-inner">
        <div class="npc-interaction-prompt-fold-shadow"></div>
        <div class="npc-interaction-prompt-wax-seal"></div>
        <div class="npc-interaction-prompt-postmark"></div>

        <div class="npc-interaction-prompt-header">
          <div class="npc-interaction-prompt-sender-info">
            <div class="npc-interaction-prompt-title">
              <span class="npc-interaction-prompt-name">{{ activeNpcInteractionPrompt.npcName }}</span>
            </div>
          </div>
          
          <div
            v-if="activeNpcInteractionPromptAvatar"
            class="npc-interaction-prompt-avatar-wrap"
          >
            <img :src="activeNpcInteractionPromptAvatar" class="npc-interaction-prompt-avatar" alt="sender avatar" />
          </div>
        </div>

        <div class="npc-interaction-prompt-divider"></div>

        <div class="npc-interaction-prompt-reason">
          {{ activeNpcInteractionPrompt.contactReason || '似乎想与你说些什么。' }}
        </div>
        
        <div class="npc-interaction-prompt-actions">
          <button class="npc-interaction-prompt-btn secondary" @click="snoozeActiveNpcInteractionPrompt">
            稍后
          </button>
          <button class="npc-interaction-prompt-btn primary" @click="openActiveNpcInteractionPrompt">
            回应 <i class="fas fa-envelope-open-text" style="margin-left: 4px; font-size: 12px;"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- 后台任务加载弹窗 (Moved to GameMain) -->

    <!-- 玩家属性面板 -->
    <PlayerSheet
      ref="playerSheetRef"
      v-if="playerSheetHasOpened"
      v-show="showPlayerSheet"
      :visible="showPlayerSheet"
      :characterData="playerData"
      :lifeData="lifeData"
      :currentStats="currentStats"
      :portraitUrl="portraitData"
      @close="closePlayerSheet"
      @portrait-change="handlePortraitUpdate"
    />

    <!-- NPC 详情面板 -->
    <CharacterDetailModal
      ref="characterDetailModalRef"
      v-if="characterModalHasOpened"
      v-show="showCharacterModal"
      :visible="showCharacterModal"
      :character="selectedCharacter"
      :auto-open-interaction="characterModalAutoOpenInteraction"
      :initial-interaction-id="characterModalFocusInteractionId"
      @close="closeCharacterModal"
    />

    <!-- 主内容区域 - 三栏布局 -->
    <div class="main-layout">
      <!-- 移动端遮罩层 -->
      <div 
        class="mobile-backdrop" 
        v-if="showLeftPanel || showRightPanel" 
        @click="closeMobilePanels"
      ></div>
      <!-- ===== 左侧面板 - 冒险者档案 ===== -->
      <div class="left-panel" :class="{ 'mobile-open': showLeftPanel }">
        <div class="panel-content">
          <!-- 角色肖像区域 -->
          <div class="portrait-section">
            <div class="portrait-frame-container" @click="openPlayerSheet" title="点击查看角色详情">
              <div class="portrait-frame">
                <img 
                  v-if="portraitData" 
                  :src="portraitData" 
                  alt="角色肖像"
                  class="portrait-image"
                />
                <div v-else class="portrait-placeholder">
                  <i class="fas fa-user-hooded"></i>
                </div>
              </div>

            </div>
            
            <!-- 角色信息 -->
            <div class="character-header">
              <h2 class="character-name">{{ characterData?.name || '鲁迪乌斯' }}</h2>
              <div class="character-class-line">
                <span class="decor-line">——</span>
                <span class="character-title">{{ getCharacterTitle() }}</span>
                <span class="decor-line">——</span>
              </div>
            </div>
          </div>

          <div class="ink-divider"></div>

          <!-- 状态属性 -->
          <div class="stats-section">
            <!-- 等级剑形条 -->
            <div class="level-container">
              <div class="level-badge">{{ adventureLevelLabel }} {{ level }}</div>
              <div class="exp-bar-frame">
                <div class="exp-fill" :style="{ width: `${Math.max(0, Math.min(100, expPercent))}%` }"></div>
                <div class="exp-text">{{ adventureExpLabel }} {{ currentExp }}/{{ expCap }}</div>
              </div>
            </div>

            <!-- 属性条 -->
            <div class="stat-bars-group">
              <div class="stat-row mp">
                <div class="stat-icon"><i class="fas fa-hat-wizard"></i></div>
                <div class="stat-bar-outer">
                  <div class="stat-bar-inner" :style="{ width: `${Math.max(0, Math.min(100, (currentStats.mp / maxStats.mp) * 100))}%` }"></div>
                  <span class="stat-text">{{ currentStats.mp }} / {{ maxStats.mp }}</span>
                </div>
              </div>
              <div class="stat-row hp">
                <div class="stat-icon"><i class="fas fa-heart"></i></div>
                <div class="stat-bar-outer">
                  <div class="stat-bar-inner" :style="{ width: `${Math.max(0, Math.min(100, (currentStats.hp / maxStats.hp) * 100))}%` }"></div>
                  <span class="stat-text">{{ currentStats.hp }} / {{ maxStats.hp }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 资源袋 -->
          <div class="resources-pouch">
            <div class="resource-row">
              <i class="fas fa-coins gold-icon"></i>
              <span class="resource-name">{{ adventureGoldLabel }}</span>
              <span class="resource-val">{{ gold }}</span>
            </div>
            <div class="resource-row">
              <i class="fas fa-user-tag job-icon"></i>
              <span class="resource-name">{{ adventureJobLabel }}</span>
              <span class="resource-val">{{ job }}</span>
            </div>
          </div>

          <div class="ink-divider"></div>

          <!-- 冒险日志 -->
          <div class="journal-section">
            <div class="journal-title">
              <i class="fas fa-feather-alt"></i> 冒险日志
            </div>
            <div class="journal-grid">
              <div class="journal-item location">
                <label>{{ adventureLocationLabel }}</label>
                <span class="handwritten">{{ currentLocation }}</span>
              </div>
              <div class="journal-item reputation">
                <label>{{ adventureRankLabel }}</label>
                <div class="rank-badge">{{ adventureRank }}</div>
              </div>
              <div class="journal-item weather">
                <label>{{ adventureWeatherLabel }}</label>
                <span>{{ weatherDisplay }}</span>
              </div>
              <div class="journal-item time">
                <label>{{ adventureDateLabel }}</label>
                <span>{{ dateDisplay }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ===== 中间面板 - 地图与纪事 ===== -->
      <div class="center-panel">
        <div class="panel-content">
          <!-- 顶部装饰头 -->
          <div class="ornate-header">
            <div class="header-flourish left"></div>
            <h2 class="main-title">冒险纪行</h2>
            <div class="header-flourish right"></div>
          </div>

          <!-- 主显示区 -->
          <div class="display-viewport" :style="adventureTextStyle">
            <!-- 叙事模式 -->
            <div class="story-scroll-container">
              <div class="story-wrapper" ref="storyScrollRef">
                <div class="story-content">
                
                <div class="story-history" @click="handleStoryOptionClick">
                  <!-- 加载更多按钮 -->
                  <div v-if="hasMoreHistory" class="load-more-container">
                    <button class="load-more-btn" @click="loadMoreHistory">
                      <i class="fas fa-history"></i> 查看更早的记录
                    </button>
                  </div>

                  <div
                    v-for="(msg, idx) in visibleStoryHistory"
                    :key="(msg.id ?? `msg-${getRealMessageIndex(idx)}`)"
                    v-memo="[
                      msg.content,
                      msg.role,
                      msg._streaming,
                      msg.isInitial,
                      messageRenderSettingsFingerprint,
                      inlineImageEnabled ? buildInlineImageRenderSignature(msg) : '',
                      shouldRenderInitialHtml(msg, idx) ? 1 : 0,
                      shouldRenderReleasedHtml(msg, idx) ? 1 : 0,
                      buildMessageInlineEntitySignature(msg)
                    ]"
                    class="message-block"
                    :class="msg?.role"
                    v-focus-render="getMessageRenderKey(msg, idx)"
                    @contextmenu.prevent="showContextMenu($event, getRealMessageIndex(idx))"
                    @touchstart="handleMessageTouchStart($event, getRealMessageIndex(idx))"
                    @touchmove="handleMessageTouchMove"
                    @touchend="handleMessageTouchEnd"
                    @touchcancel="handleMessageTouchCancel"
                  >
                    <div class="message-content" v-if="msg">
                      <span v-if="msg.role === 'user'" class="user-prefix">&gt; </span>
                      <!-- Loading Animation for '...' content -->
                      <div v-if="msg.content === '...'" class="writing-indicator">
                        <i class="fas fa-feather-alt writing-feather"></i>
                        <span class="writing-text">Writing</span>
                      </div>
                      <div v-else-if="msg.content === '...retrieving...'" class="writing-indicator retrieving">
                        <i class="fas fa-database retrieving-icon"></i>
                        <span class="writing-text">Retrieving Memory</span>
                      </div>
                      <!-- 初始消息：仅在仍为 HTML 内容时走 HTML 渲染分支 -->
                      <div
                        v-else-if="msg.isInitial && shouldRenderInitialHtml(msg, idx)"
                        class="text-body html-content-body"
                        v-html="getRenderedHtmlContent(msg)"
                        v-activate-scripts
                      ></div>
                      <div
                        v-else-if="msg.isInitial && messageContainsHtml(msg)"
                        class="text-body plain-text-body html-released-body"
                        v-html="getReleasedHtmlContent(msg)"
                      ></div>
                      <div
                        v-else-if="msg.isInitial"
                        class="text-body plain-text-body"
                        v-html="getRenderedPlainText(msg)"
                      ></div>
                      <!-- 普通消息：支持 HTML 开关和焦点渲染 -->
                      <div
                        v-else
                        class="text-body plain-text-body"
                        :class="{ 'html-released-body': shouldRenderReleasedHtml(msg, idx) }"
                        v-html="shouldRenderReleasedHtml(msg, idx) ? getReleasedHtmlContent(msg) : getRenderedPlainText(msg)"
                        v-activate-scripts="!shouldRenderReleasedHtml(msg, idx)"
                      ></div>
                    </div>
                  </div>
                </div>

                <!-- 上下文菜单 -->
                <div 
                  v-if="contextMenu.visible" 
                  class="context-menu"
                  :style="{ top: contextMenu.y + 'px', left: contextMenu.x + 'px' }"
                  @click.stop
                >
                  <div class="menu-item" @click="handleMessageAction('edit')">
                    <i class="fas fa-edit"></i> 修改消息
                  </div>
                  <div 
                    class="menu-item" 
                    v-if="!isInitialMessage(contextMenu.messageIndex) && storyHistory[contextMenu.messageIndex]?.role === 'user'"
                    @click="handleMessageAction('resend')"
                  >
                    <i class="fas fa-redo"></i> 重新发送
                  </div>
                  <div 
                    class="menu-item delete" 
                    v-if="!isInitialMessage(contextMenu.messageIndex)"
                    @click="handleMessageAction('delete')"
                  >
                    <i class="fas fa-trash"></i> 删除消息
                  </div>
                </div>

                <!-- 编辑弹窗 -->
                <div v-if="editingMessage.index > -1" class="edit-modal-overlay">
                  <div class="edit-modal">
                    <h3>修改消息</h3>
                    <textarea v-model="editingMessage.content" rows="5"></textarea>
                    <div class="modal-actions">
                      <button @click="cancelEdit">取消</button>
                      <button @click="saveEdit" class="primary">保存</button>
                    </div>
                  </div>
                </div>

                <div class="ink-divider small"></div>



              </div>
            </div>

              <!-- 顶部回顶按钮 -->
              <div class="scroll-control top" @click="scrollToTop" title="回到顶部">
                <i class="fas fa-angle-double-up"></i>
              </div>

              <!-- 底部回底按钮 -->
              <div class="scroll-control bottom" @click="scrollToBottom" title="回到底部">
                <i class="fas fa-angle-double-down"></i>
              </div>
            </div>
            
            <!-- 底部输入栏 -->
            <div v-if="!activeBattleState || battleMinimized" class="input-bar-container">
              <div class="input-wrapper">
                <textarea
                  ref="inputRef"
                  v-model="inputText"
                  class="story-input"
                  placeholder="描述你的行动..."
                  rows="2"
                  @keydown="handleInputKeydown"
                  :disabled="loading"
                ></textarea>
                <button 
                  class="send-btn" 
                  @click="loading ? cancelGeneration() : handleUserInput()" 
                  :disabled="!loading && !inputText.trim()"
                  :class="{ 'is-generating': loading }"
                >
                  <i class="fas" :class="loading ? 'fa-stop' : 'fa-feather-alt'"></i>
                </button>
                </div>
              </div>
            </div>

            <div v-if="showBattleInitModal" class="battle-init-modal" @click.self="closeBattleInitModal">
              <section class="battle-init-sheet" aria-label="战斗初始化">
                <button type="button" class="battle-init-close" :disabled="battleInitializationBusy" @click="closeBattleInitModal">
                  <i class="fas fa-times"></i>
                </button>
                <header class="battle-init-heading">
                  <span>战术校准</span>
                  <h3>开始战斗</h3>
                </header>
                <p class="battle-init-copy">
                  选择用于初始化本场战斗的 API 预设。系统会读取最近 3 层正文和变量快照，补齐在场人物、血量、魔力与技能行动点。
                </p>
                <label class="battle-init-field">
                  <span>初始化 API 预设</span>
                  <select v-model="battleInitPresetId" :disabled="battleInitializationBusy">
                    <option value="">跟随主 API 配置</option>
                    <option
                      v-for="preset in battleApiPresetOptions"
                      :key="preset.id"
                      :value="preset.id"
                    >
                      {{ presetLabel(preset) }}
                    </option>
                  </select>
                </label>
                <div v-if="battleInitializationBusy" class="battle-init-loading">
                  <i class="fas fa-spinner fa-spin"></i>
                  <span>正在校准战斗数据...</span>
                </div>
                <footer class="battle-init-actions">
                  <button type="button" :disabled="battleInitializationBusy" @click="closeBattleInitModal">取消</button>
                  <button type="button" class="primary" :disabled="battleInitializationBusy || !pendingBattlePayload" @click="confirmStartBattle">
                    <i class="fas fa-play"></i>
                    开始战斗
                  </button>
                </footer>
              </section>
            </div>
          </div>
      </div>

      <!-- ===== 右侧面板 - 见闻录 ===== -->
      <div class="right-panel" :class="{ 'mobile-open': showRightPanel }">
        <div class="panel-content">
          <!-- 模式 1: 人物列表 -->
          <template v-if="activeBookmark === 1">
            <div class="action-guide character-list-mode">
              <h4 class="guide-title">人物列表</h4>
              <div class="character-category-tabs">
                <button
                  v-for="category in characterCategoryTabs"
                  :key="category.value"
                  type="button"
                  class="character-category-btn"
                  :class="{ active: activeCharacterCategory === category.value }"
                  @click="activeCharacterCategory = category.value"
                  @mouseenter="soundManager.playHover()"
                >
                  {{ category.label }}
                </button>
              </div>
              <div class="character-list-container">
                <div v-if="filteredCharacterList.length === 0" class="empty-tip">
                  <span>{{ characterListEmptyText }}</span>
                </div>
                <div
                  v-for="char in filteredCharacterList"
                  :key="char.id"
                  class="character-swipe-wrapper"
                  :class="{ 'delete-visible': swipedCharId === char.id || swipePreviewCharId === char.id }"
                >
                  <!-- 删除按钮（卡片后面） -->
                  <div class="swipe-delete-btn" @click.stop="handleCharacterDelete(char)">
                    <i class="fas fa-trash-alt"></i>
                    <span>删除</span>
                  </div>
                  <!-- 可滑动的卡片 -->
                  <div
                    class="character-card-item"
                    :class="{ 'swiped': swipedCharId === char.id }"
                    :data-char-id="char.id"
                    @click="handleCharCardClick(char, $event)"
                    @mouseenter="soundManager.playHover()"
                    @touchstart.passive="onSwipeStart($event, char.id)"
                    @touchmove.passive="onSwipeMove($event)"
                    @touchend="onSwipeEnd($event)"
                    @mousedown="onSwipeStart($event, char.id)"
                  >
                    <div class="char-card-header">
                      <span class="char-card-name" :class="getGenderClass(char)">{{ char.姓名 || char.name }}</span>
                      <span class="char-card-race" v-if="char.种族 || char.race">{{ char.种族 || char.race }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </template>

          <!-- 模式 2: 任务列表 -->
          <template v-else-if="activeBookmark === 2">
            <div class="action-guide task-list-mode">
              <h4 class="guide-title">任务列表</h4>
              <div class="task-scroll-list">
                <div v-if="questPanelTasks.length === 0" class="empty-tip">
                  <span>暂无任务记录</span>
                </div>
                <div
                  v-for="(task, index) in questPanelTasks"
                  :key="`${task.任务名字}-${index}`"
                  class="quest-swipe-wrapper"
                  :class="{ 'delete-visible': swipedQuestKey === `quest-${index}` || swipePreviewQuestKey === `quest-${index}` }"
                >
                  <div class="swipe-delete-btn" @click.stop="handleQuestDelete(task, index)">
                    <i class="fas fa-trash-alt"></i>
                  </div>
                  <article
                    class="quest-scroll-card"
                    :style="getQuestScrollStyle(task)"
                    :data-quest-key="`quest-${index}`"
                    @click="handleQuestCardClick(task, index)"
                    @touchstart.passive="onQuestSwipeStart($event, `quest-${index}`)"
                    @touchmove.passive="onQuestSwipeMove($event)"
                    @touchend="onQuestSwipeEnd"
                    @touchcancel="onQuestSwipeCancel"
                    @mousedown="onQuestSwipeStart($event, `quest-${index}`)"
                  >
                    <div class="quest-scroll-inner">
                      <div class="quest-scroll-icon">
                        <i class="fas fa-scroll"></i>
                      </div>
                      <h4 class="quest-scroll-title">{{ task.任务名字 }}</h4>
                      <div class="quest-scroll-seal">
                        <div class="quest-scroll-seal-inner"></div>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            </div>
          </template>

          <!-- 模式 0: 默认视图 (见闻录) -->
          <template v-else>
          <!-- 地点素描 -->
          <div class="sketch-container">
            <div class="sketch-paper">
              <MinimapRenderer 
                :map-data="minimapData"
                :grid-str="minimapGrid"
                :zoom="currentMapScale"
                :theme="minimapType" 
              />
              <div class="tape-strip top"></div>
              <div class="tape-strip bottom"></div>
            </div>
            <h3 class="sketch-caption">{{ minimapTitle || locationData.name }}</h3>
            <div class="sketch-zoom-controls">
              <div
                class="sketch-stars interactive"
                @mousedown="startStarDrag"
                @mousemove="onStarDrag"
                @mouseup="stopStarDrag"
                @mouseleave="stopStarDrag"
                @touchstart.prevent="startStarDrag"
                @touchmove.prevent="onStarDrag"
                @touchend="stopStarDrag"
                ref="starsRef"
              >
                <i
                  v-for="i in 5"
                  :key="i"
                  :class="['fas', i <= mapZoomLevel ? 'fa-star filled' : 'fa-star']"
                  @click="setZoomLevel(i)"
                ></i>
              </div>
              <button
                class="map-zoom-btn"
                type="button"
                title="放大小地图"
                @click="openMapZoomModal"
                @mouseenter="soundManager.playHover()"
              >
                <i class="fas fa-search-plus"></i>
              </button>
            </div>
          </div>

          <div class="ink-divider"></div>

          <!-- 行动指南 -->
          <div class="action-guide">
            <div class="guide-title guide-title-with-toggle">
              <span class="guide-title-text">{{ currentEventPanelTitle }}</span>
              <button
                type="button"
                class="guide-title-toggle"
                :title="currentEventPanelToggleTitle"
                :aria-label="currentEventPanelToggleTitle"
                @click="toggleEventPanelMode"
                @mouseenter="soundManager.playHover()"
              >
                <i class="fas fa-exchange-alt"></i>
              </button>
            </div>
            <div class="event-sticky-list">
              <button
                v-for="(eventItem, index) in eventPanelDisplayItems"
                :key="`${currentEventPanelMode}-${eventItem.title}-${index}`"
                type="button"
                class="event-sticky-note"
                :class="{
                  placeholder: eventItem.isPlaceholder,
                  'world-event-note': eventItem.displayMode === EVENT_PANEL_MODE_WORLD && !eventItem.isPlaceholder
                }"
                :disabled="eventItem.isPlaceholder"
                :title="eventItem.title"
                @contextmenu.prevent="handleEventItemContextMenu($event, eventItem)"
                @touchstart.passive="handleEventItemTouchStart($event, eventItem)"
                @touchmove.passive="handleEventItemTouchMove($event)"
                @touchend="handleEventItemTouchEnd"
                @touchcancel="handleEventItemTouchCancel"
                @click="openSurroundingEventDetail(eventItem)"
                @mouseenter="soundManager.playHover()"
              >
                <span class="event-sticky-title">{{ eventItem.title }}</span>
              </button>
            </div>
          </div>

          </template>

        </div>
        <!-- 移动端书签栏 (固定在底部) -->
        <div class="mobile-bookmarks-section">
          <div class="ink-divider small"></div>
          <div class="mobile-bookmarks-list">
            <div
              v-for="bookmark in sideBookmarkItems"
              :key="bookmark.id"
              class="mobile-bookmark-item"
              :class="{ 'active': activeBookmark === bookmark.id }"
              @click="handleBookmarkClick(bookmark.id)"
              @mouseenter="soundManager.playHover()"
            >
              <div class="bookmark-diamond">
                <span class="bookmark-text vertical">{{ bookmark.label }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 周边事件详情弹窗 -->
    <div
      v-if="showSurroundingEventModal && activeSurroundingEvent"
      class="event-detail-modal-overlay"
      @click="closeSurroundingEventDetail"
    >
      <div class="event-detail-modal paper-strip" @click.stop>
        <h3 class="event-detail-title">{{ activeSurroundingEvent.title }}</h3>
        <p v-if="activeSurroundingEvent.location" class="event-detail-location"><i class="fas fa-map-marker-alt"></i> {{ activeSurroundingEvent.location }}</p>
        <div class="event-detail-paper-body">
          <div class="event-detail-content">{{ activeSurroundingEvent.content || '暂无详细事件内容。' }}</div>
        </div>
        <div class="event-detail-sign">{{ activeSurroundingEventSign }}</div>
      </div>
    </div>

    <!-- 正文生图放大查看弹窗 -->
    <div
      v-if="showInlineImageZoomModal"
      class="inline-image-zoom-modal-overlay"
      @click="closeInlineImageZoom"
    >
      <div class="inline-image-zoom-modal" @click.stop>
        <button
          class="inline-image-zoom-close"
          type="button"
          title="关闭"
          @click="closeInlineImageZoom"
          @mouseenter="soundManager.playHover()"
        >
          <i class="fas fa-times"></i>
        </button>
        <div class="inline-image-zoom-body">
          <img
            v-if="inlineImageZoomUrl"
            :src="inlineImageZoomUrl"
            alt="放大查看"
            class="inline-image-zoom-img"
          />
        </div>
      </div>
    </div>

    <!-- 小地图放大查看弹窗 -->
    <div
      v-if="showMinimapZoomModal"
      class="minimap-zoom-modal-overlay"
      @click="closeMapZoomModal"
    >
      <div class="minimap-zoom-modal" @click.stop>
        <button
          class="minimap-zoom-modal-close"
          type="button"
          title="关闭"
          @click="closeMapZoomModal"
          @mouseenter="soundManager.playHover()"
        >
          <i class="fas fa-times"></i>
        </button>
        <h3 class="minimap-zoom-modal-title">小地图放大查看</h3>
        <div class="minimap-zoom-modal-canvas-wrap">
          <MinimapRenderer
            :map-data="minimapData"
            :grid-str="minimapGrid"
            :zoom="Math.max(currentMapScale, 1)"
            :theme="minimapType"
          />
        </div>
      </div>
    </div>

    <div v-if="activeBattleState && !battleMinimized" class="battle-fullscreen-layer">
      <button
        type="button"
        class="battle-layer-minimize"
        title="暂时收起战斗"
        aria-label="暂时收起战斗"
        @click="battleMinimized = true"
      >
        <i class="fas fa-compress-alt"></i>
      </button>
      <BattleSystem
        :battle="activeBattleState"
        :player="playerData"
        :player-portrait-url="portraitData || ''"
        :busy="battleActionBusy || battleInitializationBusy"
        :settings="battleSettings"
        :api-presets="store.globalConfig?.apiPresets || []"
        :processing-status="battleProcessingStatus"
        :initialization-status="battleInitializationStatus"
        :speech-bubble="battleSpeech"
        @submit="handleBattleActionSubmit"
        @auto="handleBattleAutoAction"
        @retreat="handleBattleRetreat"
        @settings-change="handleBattleSettingsChange"
        @reinitialize="handleBattleReinitialize"
        @dismiss-initialization-status="handleBattleInitializationStatusDismiss"
      />
    </div>

    <button
      v-if="activeBattleState && battleMinimized"
      type="button"
      class="battle-minimized-return"
      @click="battleMinimized = false"
    >
      <i class="fas fa-shield-alt"></i>
      返回战斗
    </button>

    <TaskScrollPopup
      :visible="selectedTaskPopupVisible"
      :task="selectedTaskData"
      @close="closeTaskPopup"
    />

    <!-- 右下角红色菱形书签 -->
    <div v-if="!activeBattleState || battleMinimized" class="corner-bookmarks">
      <div
        v-for="bookmark in sideBookmarkItems"
        :key="bookmark.id"
        class="bookmark-item"
        :class="{ 'active': activeBookmark === bookmark.id }"
        @click="handleBookmarkClick(bookmark.id)"
        @mouseenter="soundManager.playHover()"
      >
        <div class="bookmark-diamond">
          <span class="bookmark-text">{{ bookmark.label }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, shallowRef, triggerRef, toRaw, markRaw, reactive, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import { getDlcVariableDisplayName } from '../utils/dlc-variable-design'
import { useApi } from '../composables/useApi'
import { useDialog } from '../composables/useDialog'
import { SYSTEM_LOG_TASK_ORDER, useNotification } from '../composables/useNotification'
import { useVariableSystem } from '../composables/useVariableSystem'
import { useMemorySystem } from '../composables/useMemorySystem'
import { useStoryVideo } from '../composables/useStoryVideo'
import { useStoryImage, parseLinkDirective } from '../composables/useStoryImage'
import { buildChatMessages, MacroEngine, formatWorldGeoToonInfo, getPromptHistoryText, normalizeChatMessageSequence } from '../utils/prompt-utils'
import { buildWorldEvolutionPromptPayload, parseWorldEvolutionResponse, mergeWorldEvolutionEvents, mergeWorldEvolutionActivities, normalizeWorldEvolutionConfig, applyChronicleOperations } from '../utils/world-evolution'
import {
  tryParseJsonContent,
  renderStorylinePromptTemplate,
  getDefaultJudgmentPromptTemplate,
  getRecentStoryContext,
  ensureStoryGraph,
  mergeExpandedStoryGraph,
  normalizeGeneratedStoryGraph,
  normalizeExpandedStoryGraph,
  getDefaultStorylinePromptTemplate,
  getStorySourceContext,
  buildActiveWorldBooksPromptContext,
  buildStorylineGeneratePrompt
} from '../utils/storybook-utils'
import { normalizeWorldEventList, findMatchingWorldEvent } from '../utils/world-events'
import { generateInteractionId, normalizeInteractionSystemConfig, setNpcInteractionLogs } from '../utils/interaction-system'
import { filterTriggeredPresetEntries } from '../utils/preset-trigger'
import { db } from '../utils/db'
import PlayerSheet from './PlayerSheet.vue'
import CharacterDetailModal from './CharacterDetailModal.vue'
import TaskScrollPopup from './TaskScrollPopup.vue'
import BattleSystem from './BattleSystem.vue'
import defaultMalePortrait from '../assets/default_male_portrait.png'
import defaultFemalePortrait from '../assets/default_female_portrait.png'
// import ApiLoadingPopup from './ApiLoadingPopup.vue'
import MinimapRenderer from './MinimapRenderer.vue'
import { getEnabledTextColorizationRules, sanitizeHexColor } from '../utils/text-colorization'
import { getPlayerDetailSkillIcon } from '../utils/player-detail-skill-icons'

const VARIABLE_SNAPSHOT_RUNTIME_APPLIED_EVENT = 'yishijie-variable-snapshot-applied'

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

const emit = defineEmits(['close', 'update-prompt', 'update-response', 'update-stats', 'api-status-change', 'update-background-task'])
// 自定义指令：激活 v-html 中的 <script> 标签
// HTML5 规范规定 innerHTML 插入的 <script> 不会执行，此指令手动激活它们
function resolveDialogueAvatarUrl(name = '', preferredUrl = '') {
  const safeName = String(name || '').trim()
  const safePreferredUrl = String(preferredUrl || '').trim()
  const normalize = (value) => String(value || '').trim().replace(/\s+/g, '').toLowerCase()
  const manifest = (
    typeof window !== 'undefined' &&
    window.__YSJ_SURROUNDING_CHARACTER_MANIFEST &&
    typeof window.__YSJ_SURROUNDING_CHARACTER_MANIFEST === 'object'
  )
    ? window.__YSJ_SURROUNDING_CHARACTER_MANIFEST
    : {}

  const matchedEntry = safeName ? manifest[normalize(safeName)] : null
  const matchedUrl = matchedEntry && typeof matchedEntry === 'object'
    ? String(matchedEntry.portraitUrl || '').trim()
    : ''

  return matchedUrl || safePreferredUrl || ''
}

function enhanceDialogueAvatarCards(rootEl) {
  if (!(rootEl instanceof HTMLElement)) return

  const cards = rootEl.matches?.('[data-ysj-dialogue-card="1"]')
    ? [rootEl]
    : Array.from(rootEl.querySelectorAll('[data-ysj-dialogue-card="1"]'))

  cards.forEach((card) => {
    if (!(card instanceof HTMLElement)) return

    const rawName = String(card.dataset.ysjDialogueName || '').trim()
    const preferredUrl = String(card.dataset.ysjDialogueAvatarUrl || '').trim()
    const finalUrl = resolveDialogueAvatarUrl(rawName, preferredUrl)
    const fallbackText = Array.from(rawName)[0] || '？'

    const img = card.querySelector('[data-ysj-dialogue-avatar-img]')
    const fallback = card.querySelector('[data-ysj-dialogue-avatar-fallback]')

    if (fallback instanceof HTMLElement) {
      fallback.textContent = fallbackText
      fallback.style.display = 'flex'
    }

    if (!(img instanceof HTMLImageElement)) return

    if (!finalUrl) {
      img.removeAttribute('src')
      img.style.display = 'none'
      return
    }

    // 避免在流式渲染中重复给 img.src 赋值打断浏览器的图片下载请求
    const currentSrc = img.getAttribute('src')
    if (currentSrc !== finalUrl) {
      img.onload = () => {
        img.style.display = 'block'
        if (fallback instanceof HTMLElement) fallback.style.display = 'none'
      }

      img.onerror = () => {
        img.style.display = 'none'
        if (fallback instanceof HTMLElement) {
          fallback.style.display = 'flex'
          fallback.textContent = fallbackText
        }
      }

      // 为了确保 onerror/onload 生效，在赋值前清理状态
      img.removeAttribute('src')
      img.style.display = 'none'
      
      // 赋予新 URL 触发加载
      img.src = finalUrl
    } else {
      // 即使不赋值，也要判断如果图片已经加载完毕（比如缓存），则显示出来
      if (img.complete && img.naturalWidth > 0) {
        img.style.display = 'block'
        if (fallback instanceof HTMLElement) fallback.style.display = 'none'
      }
    }
  })
}

function activateScriptsInElement(el) {
  if (!(el instanceof HTMLElement)) return

  const html = el.innerHTML || ''
  const hasScript = /<script[\s>]/i.test(html)

  if (hasScript) {
    if (el.__lastActivatedScriptHtml !== html) {
      const scripts = el.querySelectorAll('script:not([data-activated="true"])')
      scripts.forEach(oldScript => {
        const newScript = document.createElement('script')
        Array.from(oldScript.attributes).forEach(attr => {
          newScript.setAttribute(attr.name, attr.value)
        })
        newScript.setAttribute('data-activated', 'true')
        newScript.textContent = oldScript.textContent
        oldScript.parentNode?.replaceChild(newScript, oldScript)
      })

      el.__lastActivatedScriptHtml = el.innerHTML || html
    }
  }

  enhanceDialogueAvatarCards(el)
}

function shouldActivateScripts(binding) {
  return binding?.value !== false
}

const vActivateScripts = {
  mounted(el, binding) {
    if (!shouldActivateScripts(binding)) return
    activateScriptsInElement(el)
  },
  updated(el, binding) {
    if (!shouldActivateScripts(binding)) return
    activateScriptsInElement(el)
  }
}


const store = useAppStore()

function normalizeStoryBookText(value = '') {
  return String(value || '')
    .toLowerCase()
    .replace(/[「」【】\[\]\(\)（）:：｜|,，。；;、\-\s]/g, '')
}

function getStoryBookEdgeRoleLabel(edge = {}) {
  const role = String(edge?.edgeRole || 'main').trim()
  if (role === 'branch_main') return '分支主线'
  if (role === 'side' || role === 'branch_side') return '分支支线'
  if (role === 'hidden') return '隐藏分支'
  return '主线'
}

async function updateStoryBookRuntimeAfterResponse(aiMsgIndex, options = {}) {
  try {
    if (typeof store.updateCurrentStoryBookRuntime !== 'function') return null

    const currentId = await store.getCurrentStoryBookPackId()
    if (!currentId) return null

    const rawPack = await db.getWorldInfoPack(currentId)
    if (!rawPack || rawPack.type !== 'storybook') return null

    const graph = ensureStoryGraph(rawPack.storyGraph || {})
    const nodes = Array.isArray(graph.nodes) ? graph.nodes : []
    const edges = Array.isArray(graph.edges) ? graph.edges : []
    const settings = graph.settings || {}
    if (nodes.length === 0) return null

    const previousRuntime = graph.runtime || {}
    const currentNodeId = String(previousRuntime.currentNodeId || graph.rootNodeId || nodes[0]?.id || '').trim()
    const currentNode = nodes.find(node => String(node?.id || '').trim() === currentNodeId) || nodes[0]
    if (!currentNode) return null

    const judgeInterval = Math.max(1, Math.floor(Number(settings.judgeInterval) || 2))
    const expandInterval = Math.max(0, Math.floor(Number(settings.expandInterval) || 0))
    const autoExpandEnabled = settings.autoExpandEnabled === true
    const nextTurnCounter = Math.max(0, Math.floor(Number(previousRuntime.evaluationTurnCounter) || 0)) + 1

    const visitedNodeIds = new Set(
      Array.isArray(previousRuntime.visitedNodeIds)
        ? previousRuntime.visitedNodeIds.map(id => String(id || '').trim()).filter(Boolean)
        : []
    )

    const outgoingEdges = edges.filter(edge => String(edge?.from || '').trim() === String(currentNode.id || '').trim())
    const nextCandidates = outgoingEdges
      .map(edge => {
        const target = nodes.find(node => String(node?.id || '').trim() === String(edge?.to || '').trim())
        if (!target) return null
        return { edge, node: target }
      })
      .filter(Boolean)

    const nextInjectedNodeIds = nextCandidates.map(item => String(item.node.id || '').trim()).filter(Boolean).slice(0, 3)

    let finalRuntime = {
      ...previousRuntime,
      currentNodeId: String(currentNode.id || '').trim(),
      evaluationTurnCounter: nextTurnCounter,
      lastInjectedNodeIds: nextInjectedNodeIds
    }

    // 1. 自动判定
    if (nextTurnCounter >= judgeInterval) {
      activeBackgroundTasks.value.add('story_judgment')
      emit('update-background-task', Array.from(activeBackgroundTasks.value))
      updateSystemLogTaskCell('story_judgment', {
        status: 'running',
        detail: '正在请求 AI 判定当前剧情节点…',
        error: '',
        retryable: false,
        startedAt: Date.now()
      }, options)

      const judgmentApiPresetId = settings.judgmentApiPresetId || settings.apiPresetId || null
      const apiConfig = getApiConfig(judgmentApiPresetId)

      try {
        const recentContext = getRecentStoryContext(storyHistory.value, 3)
        if (recentContext) {
          const currentRuntimeNodeId = String(currentNode.id || currentNodeId || '').trim()
          const nextCandidateIdSet = new Set(nextCandidates.map(item => String(item.node?.id || '').trim()).filter(Boolean))
          const nodeListText = nodes.map(node => {
            const nodeId = String(node.id || '').trim()
            const flags = []
            if (nodeId && nodeId === currentRuntimeNodeId) flags.push('当前')
            if (nodeId && nextCandidateIdSet.has(nodeId)) flags.push('当前节点的直接后续')
            const flagText = flags.length ? ` | 标记: ${flags.join('、')}` : ''
            return `- ID: ${node.id} | 标题: ${node.title || '未命名'} | 类型: ${node.nodeRole || 'main'}${flagText} | 内容摘要: ${String(node.content || '').slice(0, 260)}`
          }).join('\n')

          const judgmentTemplate = String(settings.judgmentPromptTemplate || '').trim() || getDefaultJudgmentPromptTemplate()
          const renderedPrompt = renderStorylinePromptTemplate(judgmentTemplate, {
            剧情原文: recentContext,
            剧情节点列表: nodeListText
          })
          const systemPrompt = '你是剧情进度判定引擎，必须严格输出 JSON。优先保持当前节点；只有原文明确完成当前阶段并进入后续阶段时才允许切换节点，严禁凭关键词跳远。'
          const promptText = `[SYSTEM]\n${systemPrompt}\n\n[USER]\n${renderedPrompt}`
          
          pushStoryPromptDebug('story_judgment', promptText, '')
          emit('update-prompt', 'story_judgment', promptText)

          const response = await callAI(
            { ...apiConfig, skipPromptBuild: true, promptMessagesPreprocessed: true },
            [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: renderedPrompt }
            ]
          )

          const responseText = typeof response?.content === 'string' ? response.content : (typeof response === 'string' ? response : '')
          pushStoryPromptDebug('story_judgment', promptText, responseText)
          emitTaskResponse('story_judgment', responseText, options)

          const parsed = tryParseJsonContent(responseText)
          if (parsed && parsed.currentNodeId) {
            const matchedNode = nodes.find(n => n.id === parsed.currentNodeId)
            if (matchedNode) {
              const isNewNode = parsed.currentNodeId !== currentNodeId

              finalRuntime.currentNodeId = parsed.currentNodeId
              visitedNodeIds.add(parsed.currentNodeId)
              finalRuntime.visitedNodeIds = [...visitedNodeIds]
              finalRuntime.evaluationTurnCounter = 0
              finalRuntime.lastEvaluatedAt = Date.now()

              const nextOutgoingIds = edges
                .filter(edge => String(edge?.from || '').trim() === parsed.currentNodeId)
                .map(edge => String(edge?.to || '').trim())
                .filter(Boolean)
                .slice(0, 3)
              finalRuntime.lastInjectedNodeIds = nextOutgoingIds

              // 节点确实变化了，弹出剧情推进公告
              if (isNewNode) {
                enqueueStoryProgressAnnouncement({
                  fromNodeTitle: currentNode?.title || currentNode?.id || '',
                  toNodeTitle: matchedNode.title || matchedNode.id || '未知章节',
                  summary: String(matchedNode.content || '').slice(0, 120).trim() || '',
                  confidence: parsed.confidence || '',
                  reason: parsed.reason || ''
                })
              }

              updateSystemLogTaskCell('story_judgment', {
                status: 'success',
                detail: `判定完成：${matchedNode.title || matchedNode.id}`,
                retryable: false,
                error: '',
                metrics: [
                  buildSystemLogTaskMetric('置信度', parsed.confidence || '未知', '', 'success')
                ]
              }, options)
            } else {
              throw new Error(`AI 判定的节点 ID "${parsed.currentNodeId}" 不存在`)
            }
          } else {
            throw new Error('AI 返回内容无法解析为合法判定结果')
          }
        } else {
          updateSystemLogTaskCell('story_judgment', {
            status: 'skipped',
            detail: '没有可用的剧情记录，跳过判定',
            retryable: false
          }, options)
        }
      } catch (error) {
        console.warn('[剧情书自动判定] 失败:', error)
        pushStoryPromptDebug('story_judgment', '', `[请求失败]\n${error.message || '未知错误'}`)
        emitTaskResponse('story_judgment', `[判定失败]: ${error.message || '未知错误'}`, options)
        updateSystemLogTaskCell('story_judgment', {
          status: 'error',
          detail: '剧情判定失败',
          retryable: true,
          error: error.message || '未知错误'
        }, options)
      } finally {
        activeBackgroundTasks.value.delete('story_judgment')
        emit('update-background-task', Array.from(activeBackgroundTasks.value))
      }
    }

    // 2. 自动扩充
    if (autoExpandEnabled && expandInterval > 0 && finalRuntime.evaluationTurnCounter === 0 && finalRuntime.visitedNodeIds.length % expandInterval === 0 && finalRuntime.visitedNodeIds.length > 0) {
      activeBackgroundTasks.value.add('story_expansion')
      emit('update-background-task', Array.from(activeBackgroundTasks.value))
      updateSystemLogTaskCell('story_expansion', {
        status: 'running',
        detail: '正在请求 AI 扩充剧情线…',
        error: '',
        retryable: false,
        startedAt: Date.now()
      }, options)

      const expandApiPresetId = settings.expandApiPresetId || settings.apiPresetId || null
      const apiConfig = getApiConfig(expandApiPresetId)

      try {
        const allPacks = await store.getWorldInfoPacks() || []
        const currentPackIds = await store.getCurrentWorldInfoPackIds() || []
        const prompt = await buildStorylineGeneratePrompt(rawPack, true, storyHistory.value, allPacks, currentPackIds)
        const systemPrompt = '你是擅长长篇互动剧情结构设计的策划 AI，必须严格输出合法 JSON，禁止输出 Markdown、代码块、解释或省略字段。'
        const promptText = `[SYSTEM]\n${systemPrompt}\n\n[USER]\n${prompt}`
        
        pushStoryPromptDebug('story_expansion', promptText, '')
        emit('update-prompt', 'story_expansion', promptText)

        const response = await callAI(
          { ...apiConfig, skipPromptBuild: true, promptMessagesPreprocessed: true },
          [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
          ]
        )

        const responseText = typeof response?.content === 'string' ? response.content : (typeof response === 'string' ? response : '')
        pushStoryPromptDebug('story_expansion', promptText, responseText)
        emitTaskResponse('story_expansion', responseText, options)

        const parsed = tryParseJsonContent(responseText)
        if (parsed) {
          const normalized = normalizeExpandedStoryGraph(parsed, rawPack.name || 'AI 扩充剧情书')
          if ((normalized.storyGraph?.nodes?.length || 0) >= 2) {
            const mergedGraph = mergeExpandedStoryGraph(graph, normalized.storyGraph)
            if ((mergedGraph.nodes?.length || 0) > (graph.nodes?.length || 0)) {
              rawPack.storyGraph = mergedGraph
              await store.saveWorldInfoPack(rawPack)
              
              updateSystemLogTaskCell('story_expansion', {
                status: 'success',
                detail: `扩充完成：新增 ${mergedGraph.nodes.length - graph.nodes.length} 个节点`,
                retryable: false,
                error: '',
                metrics: [
                  buildSystemLogTaskMetric('总节点', mergedGraph.nodes.length, '个', 'success')
                ]
              }, options)
            } else {
              throw new Error('AI 扩充未新增任何剧情节点')
            }
          } else {
            throw new Error('AI 生成的剧情线过短')
          }
        } else {
          throw new Error('AI 返回内容无法解析为合法 JSON')
        }
      } catch (error) {
        console.warn('[剧情书自动扩充] 失败:', error)
        pushStoryPromptDebug('story_expansion', '', `[请求失败]\n${error.message || '未知错误'}`)
        emitTaskResponse('story_expansion', `[扩充失败]: ${error.message || '未知错误'}`, options)
        updateSystemLogTaskCell('story_expansion', {
          status: 'error',
          detail: '剧情扩充失败',
          retryable: true,
          error: error.message || '未知错误'
        }, options)
      } finally {
        activeBackgroundTasks.value.delete('story_expansion')
        emit('update-background-task', Array.from(activeBackgroundTasks.value))
      }
    }

    return await store.updateCurrentStoryBookRuntime(finalRuntime)
  } catch (error) {
    console.warn('[剧情书推进判定] 更新运行态失败:', error)
    return null
  }
}

const activeTextColorizationRules = computed(() => getEnabledTextColorizationRules(store.globalConfig.theme || {}))
const textColorizationSignature = computed(() => (
  activeTextColorizationRules.value
    .map(rule => [
      rule.startMarker,
      rule.endMarker,
      rule.color,
      rule.enabled !== false ? 1 : 0
    ].join('\u001f'))
    .join('\u001e')
))

function escapeRegExp(text) {
  return String(text ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// === 文本染色正则缓存 ===
// 避免每次 applyAdventureTextColorization 都重新编译 RegExp
let _colorizationRegexCacheSignature = ''
let _colorizationRegexCacheEntries = []

function getCompiledTextColorizationRegexEntries(rules, signature) {
  if (signature === _colorizationRegexCacheSignature && _colorizationRegexCacheEntries.length > 0) {
    return _colorizationRegexCacheEntries
  }

  _colorizationRegexCacheEntries = rules
    .filter(rule => rule && rule.enabled !== false && rule.startMarker && rule.endMarker)
    .sort((left, right) => {
      if (right.startMarker.length !== left.startMarker.length) {
        return right.startMarker.length - left.startMarker.length
      }
      return left.startMarker.localeCompare(right.startMarker)
    })
    .map(rule => {
      const start = escapeRegExp(rule.startMarker)
      const end = escapeRegExp(rule.endMarker)
      return {
        pattern: new RegExp(`${start}([\\s\\S]*?)${end}`, 'g'),
        startMarker: rule.startMarker,
        endMarker: rule.endMarker,
        color: sanitizeHexColor(rule.color)
      }
    })

  _colorizationRegexCacheSignature = signature
  return _colorizationRegexCacheEntries
}

function createAdventureHtmlPlaceholder(index) {
  return `__ADVENTURE_TEXT_COLOR_PLACEHOLDER_${index}__`
}

function pushAdventureHtmlPlaceholder(placeholders, value) {
  const token = createAdventureHtmlPlaceholder(placeholders.length)
  placeholders.push({ token, value })
  return token
}

function restoreAdventureHtmlPlaceholders(text, placeholders = []) {
  let result = String(text ?? '')
  placeholders.forEach(({ token, value }) => {
    result = result.split(token).join(value)
  })
  return result
}

// 合并 3 次正则扫描为 1 次：先匹配完整的块级标签（script/style/code 等），
// 再匹配自闭合 input，最后匹配普通标签
const PROTECT_HTML_BLOCKS_RE = /(<(?:script|style|code|pre|textarea|button|select|option)\b[^>]*>[\s\S]*?<\/(?:script|style|code|pre|textarea|button|select|option)>)|(<input\b[^>]*\/?>)|(<[^>]+>)/gi

function protectAdventureHtmlBlocks(html, placeholders) {
  return html.replace(PROTECT_HTML_BLOCKS_RE, match => {
    return pushAdventureHtmlPlaceholder(placeholders, match)
  })
}

function applyAdventureTextColorization(html) {
  const safeHtml = typeof html === 'string' ? html : String(html ?? '')
  const rules = Array.isArray(activeTextColorizationRules.value) ? activeTextColorizationRules.value : []

  if (!safeHtml || rules.length === 0) {
    return safeHtml
  }

  const placeholders = []
  const protectedHtml = protectAdventureHtmlBlocks(safeHtml, placeholders)
  let result = protectedHtml

  // 使用缓存的编译后正则，避免每次调用都重新 new RegExp
  const compiledEntries = getCompiledTextColorizationRegexEntries(rules, textColorizationSignature.value)

  compiledEntries.forEach(entry => {
    // 重置 lastIndex 以确保全局匹配从头开始
    entry.pattern.lastIndex = 0
    result = result.replace(entry.pattern, (_, inner) => {
      return `${entry.startMarker}<span class="adventure-text-fragment text-colorized-fragment" style="color: ${entry.color};">${inner}</span>${entry.endMarker}`
    })
  })

  return restoreAdventureHtmlPlaceholders(result, placeholders)
}

const dialog = useDialog()
const notification = useNotification()
const variableSystem = useVariableSystem()
const memorySystem = useMemorySystem()
const { generateVideoForLayer, resumePolling: resumeVideoPolling } = useStoryVideo()
const {
  generateAndSave: generateStoryImageAndSave,
  getImageUrl: getStoryImageUrl,
  releaseImageUrl: releaseStoryImageUrl,
  getGenerationConfigError: getStoryImageConfigError,
  resolveCharacterPortraitFromGallery
} = useStoryImage()
const { callAI, loading } = useApi()
const storyScrollRef = ref(null)
const inputRef = ref(null)
const inputText = ref('')
const abortController = ref(null)
const taskControllers = ref({})
const responseKickoffPending = ref(false)
const activeBattleState = ref(null)
const battleActionBusy = ref(false)
const battleInitializationBusy = ref(false)
const battleSummaryBusy = ref(false)
const battleMinimized = ref(false)
const battleProcessingStatus = ref(null)
const battleInitializationStatus = ref(null)
const battleSpeech = ref([])
const battleSettings = ref({
  initializationApiPresetId: '',
  actionApiPresetId: '',
  settlementApiPresetId: '',
  actionConcurrencyLimit: 2,
  actionPrompt: '',
  settlementPrompt: ''
})
const showBattleInitModal = ref(false)
const pendingBattlePayload = ref(null)
const activeBattleSourcePayload = ref(null)
const activeBattleSourceMeta = ref(null)
const battlePreInitializationVariableSnapshot = ref(null)
const battleInitPresetId = ref('')
const playerSheetRef = ref(null)
const characterDetailModalRef = ref(null)
const playerSheetHasOpened = ref(false)
const characterModalHasOpened = ref(false)
const showPlayerSheet = ref(false)
const showCharacterModal = ref(false)
const characterModalAutoOpenInteraction = ref(false)
const characterModalFocusInteractionId = ref('')
const showMinimapZoomModal = ref(false)
const showInlineImageZoomModal = ref(false)
const inlineImageZoomUrl = ref(null)
 
// 监听模态框状态，同步到 store
watch([showPlayerSheet, showCharacterModal, showMinimapZoomModal, showInlineImageZoomModal], ([playerSheet, charModal, mapZoomModal, imgZoom]) => {
  store.isOverlayOpen = playerSheet || charModal || mapZoomModal || imgZoom

})
function openPlayerSheet() {
  soundManager.playClick()
  playerSheetHasOpened.value = true
  showPlayerSheet.value = true
}

function closePlayerSheet() {
  soundManager.playClose()
  showPlayerSheet.value = false
}

function closeCharacterModal() {
  soundManager.playClose()
  showCharacterModal.value = false
  characterModalAutoOpenInteraction.value = false
  characterModalFocusInteractionId.value = ''
}

function normalizeAdventureAgentVisibleText(text, limit = 220) {
  const normalized = String(text ?? '').replace(/\s+/g, ' ').trim()
  if (!normalized) return ''
  return normalized.length > limit ? `${normalized.slice(0, limit)}…` : normalized
}

function getAdventureViewportVisibleEntries(limit = 6) {
  const entries = []
  const container = storyScrollRef.value

  if (container instanceof HTMLElement) {
    const containerRect = container.getBoundingClientRect()
    const blocks = Array.from(container.querySelectorAll('.story-history > .message-block'))

    blocks.forEach((block) => {
      if (!(block instanceof HTMLElement)) return
      const rect = block.getBoundingClientRect()
      if (rect.bottom < containerRect.top || rect.top > containerRect.bottom) return

      const messageContent = block.querySelector('.message-content')
      const rawText = messageContent instanceof HTMLElement ? messageContent.innerText : block.innerText
      const text = normalizeAdventureAgentVisibleText(rawText, 200)
      if (!text) return

      const role = block.classList.contains('user')
        ? '玩家'
        : block.classList.contains('assistant')
          ? '剧情'
          : '消息'

      entries.push({ role, text })
    })
  }

  if (entries.length > 0) {
    return entries.slice(0, limit)
  }

  return (Array.isArray(visibleStoryHistory.value) ? visibleStoryHistory.value : [])
    .slice(-Math.max(1, limit))
    .map((msg) => {
      const rawText = msg?.role === 'assistant'
        ? stripStructuredStoryContentForPrompt(normalizeMarkdownFenceContent(msg?.content || ''))
        : normalizeMarkdownFenceContent(msg?.content || '')
      const text = normalizeAdventureAgentVisibleText(rawText, 200)
      if (!text || text === '...' || text === '...retrieving...') return null
      return {
        role: msg?.role === 'user' ? '玩家' : (msg?.role === 'assistant' ? '剧情' : '消息'),
        text
      }
    })
    .filter(Boolean)
}

function getAgentState() {
  const playerSheetState = playerSheetRef.value?.getAgentState?.() || null
  const characterDetailState = characterDetailModalRef.value?.getAgentState?.() || null

  let activePanelId = 'game.adventure_book'
  let activePanelLabel = '冒险纪行'
  let groups = []
  let visibleText = ''
  let summaryText = ''

  if (showPlayerSheet.value && playerSheetState) {
    activePanelId = playerSheetState.activePanelId || 'game.player_sheet.attributes'
    activePanelLabel = playerSheetState.activePanelLabel || '玩家面板'
    groups = Array.isArray(playerSheetState.groups) ? playerSheetState.groups : []
    visibleText = typeof playerSheetState.visibleText === 'string' ? playerSheetState.visibleText : ''
    summaryText = typeof playerSheetState.summaryText === 'string' ? playerSheetState.summaryText : ''
  } else if (showCharacterModal.value && characterDetailState) {
    activePanelId = characterDetailState.activePanelId || 'game.character_detail.attributes'
    activePanelLabel = characterDetailState.activePanelLabel || '人物详情'
    groups = Array.isArray(characterDetailState.groups) ? characterDetailState.groups : []
    visibleText = typeof characterDetailState.visibleText === 'string' ? characterDetailState.visibleText : ''
    summaryText = typeof characterDetailState.summaryText === 'string' ? characterDetailState.summaryText : ''
  } else {
    const visibleEntries = getAdventureViewportVisibleEntries()
    visibleText = visibleEntries
      .map((entry) => `[${entry.role}] ${entry.text}`)
      .join('\n')
      .trim()

    const summaryLines = ['- 当前面板：冒险纪行']
    if (visibleEntries.length > 0) {
      summaryLines.push(`- 当前可见正文条数：${visibleEntries.length}`)
    }
    if (visibleText) {
      summaryLines.push(`- 当前视口正文摘录：${normalizeAdventureAgentVisibleText(visibleText, 260)}`)
    }
    summaryText = summaryLines.join('\n')
  }

  return {
    activePanelId,
    activePanelLabel,
    showPlayerSheet: showPlayerSheet.value === true,
    showCharacterModal: showCharacterModal.value === true,
    selectedCharacterId: selectedCharacterId.value || '',
    groups,
    visibleText,
    summaryText
  }
}

async function openPlayerSheetForAgent(payload = {}) {
  playerSheetHasOpened.value = true
  showPlayerSheet.value = true
  await nextTick()

  if (payload?.tab && playerSheetRef.value?.switchTabForAgent) {
    const tabMessage = playerSheetRef.value.switchTabForAgent(payload.tab)
    return tabMessage || '已打开玩家面板。'
  }

  return '已打开玩家面板。'
}

const selectedCharacterId = ref(null)
const customPortraitUrl = ref(null)

function ensureRuntimeCharacterMeta(target, characterId) {
  if (!target || typeof target !== 'object') return target

  const safeId = String(characterId || '').trim()
  if (safeId) {
    Object.defineProperty(target, 'id', {
      value: safeId,
      writable: true,
      configurable: true,
      enumerable: false
    })
  }

  Object.defineProperty(target, 'isPlayer', {
    value: false,
    writable: true,
    configurable: true,
    enumerable: false
  })

  return target
}

const selectedCharacter = computed(() => {
  if (!selectedCharacterId.value) return {}

  const systemState = variableSystem.getSystemState()
  const liveNpc = systemState?.npcs?.[selectedCharacterId.value]
  if (liveNpc && typeof liveNpc === 'object') {
    return ensureRuntimeCharacterMeta(liveNpc, selectedCharacterId.value)
  }

  const fallbackChar = characterList.value.find(c => c.id === selectedCharacterId.value) || {}

  if (customPortraitUrl.value) {
    return {
      ...fallbackChar,
      portraitUrl: customPortraitUrl.value
    }
  }

  return fallbackChar
})

const battleApiPresetOptions = computed(() => {
  const presets = Array.isArray(store.globalConfig?.apiPresets) ? store.globalConfig.apiPresets : []
  return presets
    .filter(preset => preset && String(preset.id || '').trim())
    .map(preset => ({ ...preset, id: String(preset.id).trim() }))
})

function presetLabel(preset) {
  return preset?.name || preset?.名称 || preset?.label || preset?.id || '未命名预设'
}

const activeBackgroundTasks = ref(new Set()) // 并发任务集合: 'variable' | 'world'
const currentSystemLogBatchId = ref('')
const currentSystemLogAssistantMessageId = ref('')
const currentSystemLogReplyIndex = ref(0)
const systemLogTaskBatchOverrides = ref({})
const SYSTEM_LOG_TASK_LABELS = {
  variable: '变量',
  world: '演化',
  memory_ingest: '记忆写入',
  memory_summary: '摘要保存',
  vector_extract: '向量提取',
  vector_retrieve: '相关记忆',
  memory_plan: '上下文整理',
  story_judgment: '剧情判定',
  story_generation: '剧情扩充',
  story_expansion: '剧情扩充'
}
const activeBookmark = ref(3)
const sideBookmarkItems = [
  { id: 1, label: '人物' },
  { id: 2, label: '任务' },
  { id: 3, label: '' }
]

function handleBookmarkClick(index) {
  soundManager.playClick()
  activeBookmark.value = index
}

const WORLD_EVENT_ANNOUNCEMENT_TOTAL_MS = 5000
const WORLD_EVENT_ANNOUNCEMENT_GAP_MS = 220
const WORLD_EVENT_END_STATUSES = new Set([
  'ended', 'resolved', 'finished', 'over', 'inactive',
  '结束', '已结束', '结束了', '平息', '已平息', '终止', '完结', '消散'
])

const activeWorldEventAnnouncement = ref(null)
const isDismissingWorldEvent = ref(false)
const worldEventAnnouncementPlayId = ref(0)
const worldEventAnnouncementQueue = ref([])

let worldEventAnnouncementPreviousEvents = []
let worldEventAnnouncementMonitorReady = false
let worldEventAnnouncementTimer = null
let worldEventAnnouncementNextTimer = null

// ===== 剧情推进公告系统 =====
const activeStoryProgressAnnouncement = ref(null)
const isDismissingStoryProgress = ref(false)
const storyProgressAnnouncementPlayId = ref(0)
const storyProgressAnnouncementQueue = ref([])
let storyProgressAnnouncementTimer = null
let storyProgressAnnouncementNextTimer = null
const STORY_PROGRESS_ANNOUNCEMENT_GAP_MS = 400

const NPC_INTERACTION_PROMPT_SNOOZE_MS = 60 * 1000
const npcInteractionPromptTick = ref(Date.now())
let npcInteractionPromptTimer = null

function getSafeInteractionSystemConfig() {
  return normalizeInteractionSystemConfig(store.config?.interactionSystem || {})
}

function ensureInteractionSystemConfig() {
  const normalized = getSafeInteractionSystemConfig()
  store.config.interactionSystem = normalized
  return normalized
}

function sortPendingNpcInteractions(queue = []) {
  return [...(Array.isArray(queue) ? queue : [])].sort((left, right) => {
    const leftRemindAfter = Math.max(0, Math.floor(Number(left?.remindAfter) || 0))
    const rightRemindAfter = Math.max(0, Math.floor(Number(right?.remindAfter) || 0))
    if (leftRemindAfter !== rightRemindAfter) return leftRemindAfter - rightRemindAfter

    const leftPriority = Math.floor(Number(left?.priority) || 0)
    const rightPriority = Math.floor(Number(right?.priority) || 0)
    if (leftPriority !== rightPriority) return rightPriority - leftPriority

    const leftCreatedAt = Math.max(0, Math.floor(Number(left?.createdAt) || 0))
    const rightCreatedAt = Math.max(0, Math.floor(Number(right?.createdAt) || 0))
    return leftCreatedAt - rightCreatedAt
  })
}

function clearNpcInteractionPromptTimer() {
  if (!npcInteractionPromptTimer) return
  clearTimeout(npcInteractionPromptTimer)
  npcInteractionPromptTimer = null
}

function scheduleNpcInteractionPromptRefresh() {
  clearNpcInteractionPromptTimer()

  const queue = sortPendingNpcInteractions(getSafeInteractionSystemConfig().pendingNpcInteractions)
  const now = Date.now()
  const nextReminderAt = queue
    .map(item => Math.max(0, Math.floor(Number(item?.remindAfter) || 0)))
    .filter(remindAfter => remindAfter > now)
    .sort((left, right) => left - right)[0]

  if (!nextReminderAt) return

  npcInteractionPromptTimer = setTimeout(() => {
    npcInteractionPromptTick.value = Date.now()
    scheduleNpcInteractionPromptRefresh()
  }, Math.max(48, nextReminderAt - now + 16))
}

const activeNpcInteractionPrompt = computed(() => {
  if (showCharacterModal.value || showPlayerSheet.value || showMinimapZoomModal.value || showInlineImageZoomModal.value) {
    return null
  }

  const now = npcInteractionPromptTick.value
  const queue = sortPendingNpcInteractions(getSafeInteractionSystemConfig().pendingNpcInteractions)
  const available = queue.filter((item) => {
    const remindAfter = Math.max(0, Math.floor(Number(item?.remindAfter) || 0))
    return remindAfter <= now
  })

  return available[0] || null
})

const activeNpcInteractionPromptAvatar = ref(null)

watch(
  () => activeNpcInteractionPrompt.value,
  async (prompt) => {
    activeNpcInteractionPromptAvatar.value = null
    if (!prompt || !prompt.npcId) return
    
    const char = characterList.value.find(c => c.id === prompt.npcId)
    if (char && char.portraitId) {
      try {
        const img = await db.getImage(char.portraitId)
        if (img && img.data && activeNpcInteractionPrompt.value?.id === prompt.id) {
          activeNpcInteractionPromptAvatar.value = img.data
        }
      } catch (e) {
        console.error('Failed to load prompt avatar', e)
      }
    } else if (char && char.portraitUrl) {
       activeNpcInteractionPromptAvatar.value = char.portraitUrl
    }
  },
  { immediate: true }
)

watch(
  () => store.config?.interactionSystem,
  () => {
    npcInteractionPromptTick.value = Date.now()
    scheduleNpcInteractionPromptRefresh()
  },
  { deep: true, immediate: true }
)

function resolveNpcInteractionOperations(operations = [], npcId = '') {
  const safeNpcId = String(npcId || '').trim()
  if (!safeNpcId) return Array.isArray(operations) ? operations : []

  return (Array.isArray(operations) ? operations : []).map((operation) => {
    if (!operation || typeof operation !== 'object') return operation
    const nextPath = typeof operation.path === 'string'
      ? operation.path
        .replace(/\[NPC_ID\]/g, safeNpcId)
        .replace(/<NPC_ID>/g, safeNpcId)
        .replace(/NPC_ID/g, safeNpcId)
      : operation.path

    return {
      ...operation,
      path: nextPath
    }
  })
}

function applyWorldEvolutionNpcInteractions(npcInteractions = []) {
  const contacts = Array.isArray(npcInteractions) ? npcInteractions : []
  if (contacts.length === 0) {
    return {
      loggedCount: 0,
      queuedCount: 0,
      updatedCount: 0,
      logs: []
    }
  }

  let config = ensureInteractionSystemConfig()
  const pendingQueue = Array.isArray(config.pendingNpcInteractions) ? [...config.pendingNpcInteractions] : []
  const handledKeys = Array.isArray(config.handledNpcInteractionKeys) ? [...config.handledNpcInteractionKeys] : []

  let loggedCount = 0
  let queuedCount = 0
  let updatedCount = 0
  const logs = []

  contacts.forEach((contact, index) => {
    const rawNpcId = String(contact?.npcId || '').trim()
    const rawNpcName = String(contact?.npcName || '').trim()
    const matchedCharacter = characterList.value.find((char) => {
      const charName = String(char?.姓名 || char?.name || '').trim()
      return (rawNpcId && char.id === rawNpcId) || (rawNpcName && charName === rawNpcName)
    })
    const npcId = String(matchedCharacter?.id || rawNpcId).trim()
    const npcName = String(rawNpcName || matchedCharacter?.姓名 || matchedCharacter?.name || npcId).trim()
    if (!npcId || !npcName) return

    const dedupeKey = String(contact?.dedupeKey || '').trim()
    if (dedupeKey && handledKeys.includes(dedupeKey)) return
    if (dedupeKey && pendingQueue.some(item => String(item?.dedupeKey || '').trim() === dedupeKey)) return

    const snapshotBefore = JSON.parse(JSON.stringify(
      typeof variableSystem.createAliasedSnapshot === 'function'
        ? variableSystem.createAliasedSnapshot()
        : variableSystem.createPromptSnapshot()
    ))
    const resolvedOperations = resolveNpcInteractionOperations(contact?.operations, npcId)

    if (resolvedOperations.length > 0) {
      const patchPayload = `<variables>${JSON.stringify(resolvedOperations)}</variables>`
      const patchResult = variableSystem.processVariablePatch(patchPayload)
      if (patchResult?.hasUpdates === true) {
        updatedCount += 1
      }
    }

    const interactionId = String(contact?.interactionId || '').trim() || generateInteractionId(`interaction_world_${index}`)
    const contactReason = normalizeWorldEvolutionLogText(contact?.contactReason, `${npcName}似乎想联系你`)

    const assistantEntry = {
      id: generateInteractionId('assistant'),
      role: 'assistant',
      content: contact?.reply || `（${npcName}似乎主动联系了你。）`,
      innerThoughts: contact?.innerThoughts || '',
      variableChanges: Array.isArray(contact?.variableChanges) ? contact.variableChanges : [],
      timestamp: Date.now(),
      interactionId,
      replyToId: '',
      snapshotBefore,
      source: 'world_evolution_proactive',
      queueId: String(contact?.id || '').trim(),
      dedupeKey,
      autoTriggered: true
    }

    const existingLogs = Array.isArray(config.interactionLogs?.[npcId]) ? config.interactionLogs[npcId] : []
    config = setNpcInteractionLogs(config, npcId, [...existingLogs, assistantEntry])

    pendingQueue.push({
      id: String(contact?.id || '').trim() || generateInteractionId('pending_contact'),
      npcId,
      npcName,
      interactionId,
      entryId: assistantEntry.id,
      contactReason,
      priority: Math.max(0, Math.floor(Number(contact?.priority) || 0)),
      dedupeKey,
      createdAt: Math.max(0, Math.floor(Number(contact?.createdAt) || Date.now())),
      remindAfter: Date.now(),
      source: 'world_evolution_proactive'
    })

    logs.push(`人物「${npcName}」发起主动联系：${contactReason}`)
    loggedCount += 1
    queuedCount += 1
  })

  if (loggedCount > 0 || queuedCount > 0) {
    config.pendingNpcInteractions = sortPendingNpcInteractions(pendingQueue)
    config.handledNpcInteractionKeys = handledKeys
    store.config.interactionSystem = normalizeInteractionSystemConfig(config)
    npcInteractionPromptTick.value = Date.now()
    scheduleNpcInteractionPromptRefresh()
  }

  return {
    loggedCount,
    queuedCount,
    updatedCount,
    logs
  }
}

function snoozeActiveNpcInteractionPrompt() {
  const activePrompt = activeNpcInteractionPrompt.value
  if (!activePrompt) return

  soundManager.playClose()
  const remindAfter = Date.now() + NPC_INTERACTION_PROMPT_SNOOZE_MS
  const config = ensureInteractionSystemConfig()

  config.pendingNpcInteractions = sortPendingNpcInteractions(
    (Array.isArray(config.pendingNpcInteractions) ? config.pendingNpcInteractions : []).map((item) => {
      if (item?.id !== activePrompt.id) return item
      return {
        ...item,
        remindAfter
      }
    })
  )

  store.config.interactionSystem = normalizeInteractionSystemConfig(config)
  npcInteractionPromptTick.value = Date.now()
  scheduleNpcInteractionPromptRefresh()
}

async function openActiveNpcInteractionPrompt() {
  const activePrompt = activeNpcInteractionPrompt.value
  if (!activePrompt) return

  soundManager.playClick()
  const config = ensureInteractionSystemConfig()
  const nextHandledKeys = Array.isArray(config.handledNpcInteractionKeys) ? [...config.handledNpcInteractionKeys] : []

  if (activePrompt.dedupeKey) {
    const filteredKeys = nextHandledKeys.filter(key => key !== activePrompt.dedupeKey)
    filteredKeys.push(activePrompt.dedupeKey)
    config.handledNpcInteractionKeys = filteredKeys.slice(-300)
  }

  config.pendingNpcInteractions = (Array.isArray(config.pendingNpcInteractions) ? config.pendingNpcInteractions : [])
    .filter(item => item?.id !== activePrompt.id)

  store.config.interactionSystem = normalizeInteractionSystemConfig(config)
  npcInteractionPromptTick.value = Date.now()
  scheduleNpcInteractionPromptRefresh()

  const targetCharacter = characterList.value.find(char => char.id === activePrompt.npcId)
  if (!targetCharacter) {
    notification.warning('未找到该 NPC，本次主动联系已从队列中移除')
    return
  }

  await openCharacterDetail(targetCharacter, {
    autoOpenInteraction: true,
    initialInteractionId: activePrompt.interactionId
  })
}

// 玩家实时数据 (合并静态Prop和动态变量系统数据)
const playerData = computed(() => {
  const dynamicData = variableSystem.getPlayerData()
  if (!dynamicData) return props.characterData

  // 优先使用动态数据，保留静态数据中可能存在的字段
  return {
    ...props.characterData,
    ...dynamicData,
    // 确保 items 正确映射
    items: dynamicData.items || props.characterData.items || []
  }
})

// 人物列表数据
function parseBattleJson(rawText = '') {
  const source = String(rawText || '').trim()
  if (!source) return null

  const candidates = []
  const taggedPattern = /<(xd|battle_action|battle_settlement|battle_result)\b[^>]*>([\s\S]*?)<\/\1>/gi
  let taggedMatch = taggedPattern.exec(source)
  while (taggedMatch) {
    candidates.push(taggedMatch[2].trim())
    taggedMatch = taggedPattern.exec(source)
  }
  candidates.push(
    source,
    source.replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim()
  )
  const objectMatch = source.match(/\{[\s\S]*\}/)
  if (objectMatch) candidates.push(objectMatch[0])

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
    } catch (_) {}
  }
  return null
}

function hasBattlePayloadField(payload = {}, keys = []) {
  return keys.some(key => payload?.[key] !== undefined && payload?.[key] !== null && payload?.[key] !== '')
}

function isValidBattleTagPayload(payload = null) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return false

  const hasEnemyList = hasBattlePayloadField(payload, ['e', 'enemies', 'enemy', '敌方', '敌方人员'])
  const hasAllyList = hasBattlePayloadField(payload, ['a', 'allies', 'ally', '我方', '我方人员'])
  const hasBattleIdentity = hasBattlePayloadField(payload, ['title', 'name', 'n', 'bid', 'battleId', 'id', '战斗标题'])
  const hasBattleState = hasBattlePayloadField(payload, ['r', 'round', 'ph', 'phase', 'pid', 'playerId', 'ap', 'apMax', 's', 'skills', 'l', 'log'])

  return hasEnemyList || (hasBattleIdentity && (hasAllyList || hasBattleState))
}

function stringifyBattlePromptMacro(value) {
  if (value === undefined || value === null) return ''
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value, null, 2)
  } catch (_) {
    return String(value)
  }
}

function renderBattlePromptTemplate(template = '', values = {}) {
  const macroValues = values && typeof values === 'object' ? values : {}
  return String(template || '').replace(/\{\{\s*([^{}\s]+)\s*\}\}/g, (full, key) => {
    if (!Object.prototype.hasOwnProperty.call(macroValues, key)) return full
    return stringifyBattlePromptMacro(macroValues[key])
  })
}

function normalizeBattleTagSource(text = '') {
  return String(text || '')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#34;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, '&')
}

const inlineBattlePayloadRegistry = new Map()

function hashBattlePayloadText(text = '') {
  const source = String(text || '')
  let hash = 5381
  for (let index = 0; index < source.length; index += 1) {
    hash = ((hash << 5) + hash) + source.charCodeAt(index)
    hash |= 0
  }
  return Math.abs(hash).toString(36)
}

function registerInlineBattlePayload(payload = {}, source = '', context = {}) {
  const key = `battle-${hashBattlePayloadText(`${source}\n${JSON.stringify(payload)}`)}`
  inlineBattlePayloadRegistry.set(key, {
    payload,
    source,
    messageId: context?.messageId ?? null
  })
  return key
}

function buildInlineBattleStartButton(payload = {}, source = '', context = {}) {
  const key = registerInlineBattlePayload(payload, source, context)
  const battleName = escapeHtmlForDiagnostics(String(payload?.title || payload?.name || payload?.n || payload?.bid || payload?.battleId || '战斗遭遇').trim())
  const alliesCount = normalizeBattleList(payload?.a || payload?.allies || payload?.我方 || []).length
  const enemiesCount = normalizeBattleList(payload?.e || payload?.enemies || payload?.敌方 || []).length
  const meta = [alliesCount ? `我方 ${alliesCount}` : '', enemiesCount ? `敌方 ${enemiesCount}` : ''].filter(Boolean).join(' · ')
  return `<button type="button" class="battle-start-inline" data-battle-start="${key}">
    <span class="battle-start-inline-icon">◆</span>
    <span class="battle-start-inline-main">
      <strong>开始战斗</strong>
      <small>${battleName}${meta ? ` / ${escapeHtmlForDiagnostics(meta)}` : ''}</small>
    </span>
  </button>`
}

function extractBattleTagPayloads(text = '') {
  const payloads = []
  const source = normalizeBattleTagSource(text)
  const pattern = /<(batter|battle)\b[^>]*>([\s\S]*?)<\/\1>/gi
  let match = pattern.exec(source)
  while (match) {
    const parsed = parseBattleJson(match[2])
    if (isValidBattleTagPayload(parsed)) payloads.push(parsed)
    match = pattern.exec(source)
  }
  return payloads
}

function stripBattleTags(text = '') {
  return normalizeBattleTagSource(text).replace(/<(batter|battle)\b[^>]*>[\s\S]*?<\/\1>/gi, '').trim()
}

function hasBattleTags(text = '') {
  return /<(batter|battle)\b[^>]*>[\s\S]*?<\/\1>/i.test(normalizeBattleTagSource(text))
}

function renderBattleTaggedAdjacentContent(segment = '') {
  const text = String(segment || '')
  if (!text) return ''

  if (adventureHtmlRenderEnabled.value && containsRenderableHtml(text)) {
    return adventureInlineIconRenderEnabled.value && storyInlineEntityRegistry.value.entries.length > 0
      ? convertNewlinesAndInlineEntitiesInHtmlTextNodes(text)
      : convertNewlinesInHtmlTextNodes(text)
  }

  return parseBasicMarkdown(renderEscapedMultilineText(text))
}

function renderBattleTaggedPlainText(content = '', message = null) {
  const source = normalizeBattleTagSource(content)
  const pattern = /<(batter|battle)\b[^>]*>([\s\S]*?)<\/\1>/gi
  let cursor = 0
  let match
  let html = ''

  while ((match = pattern.exec(source)) !== null) {
    const before = source.slice(cursor, match.index)
    if (before) {
      html += renderBattleTaggedAdjacentContent(before)
    }

    const payload = parseBattleJson(match[2])
    if (payload && isValidBattleTagPayload(payload) && isBattleSystemEnabled()) {
      html += buildInlineBattleStartButton(payload, match[0], {
        messageId: message?.id ?? null
      })
    } else if (!isBattleSystemEnabled()) {
      html += `<div class="battle-start-disabled">战斗系统已关闭，本段战斗标签未触发。</div>`
    }

    cursor = match.index + match[0].length
  }

  const after = source.slice(cursor)
  if (after) {
    html += renderBattleTaggedAdjacentContent(after)
  }

  return html
}

function isBattleSystemEnabled() {
  return store.config?.battleSystem?.enabled !== false
}

function normalizeBattleList(value) {
  const source = Array.isArray(value)
    ? value
    : value && typeof value === 'object'
      ? Object.entries(value).map(([id, item]) => (
          item && typeof item === 'object'
            ? { id, ...item }
            : { id, name: String(item || id) }
        ))
    : typeof value === 'string'
      ? value.split(/[,，、\n]/).map(name => ({ name: name.trim() })).filter(item => item.name)
      : []
  return source
    .map(item => {
      if (typeof item === 'string') return { name: item.trim() }
      return item && typeof item === 'object' ? item : null
    })
    .filter(Boolean)
}

function normalizeBattleLog(value) {
  if (!Array.isArray(value)) return []
  return value
    .map((entry) => {
      if (typeof entry === 'string') return { text: entry }
      if (!entry || typeof entry !== 'object') return null
      return {
        ...entry,
        tone: String(entry.tone ?? entry.type ?? entry.t ?? entry.类型 ?? '').trim() || undefined,
        text: String(entry.text ?? entry.message ?? entry.x ?? entry.描述 ?? entry.内容 ?? '').trim()
      }
    })
    .filter(entry => entry && entry.text)
}

function cloneBattleSerializable(value, fallback = null) {
  try {
    return JSON.parse(JSON.stringify(value ?? fallback))
  } catch (error) {
    return fallback
  }
}

function captureBattlePreInitializationVariables() {
  const snapshot = typeof variableSystem.createSnapshot === 'function'
    ? variableSystem.createSnapshot()
    : variableSystem.getSystemState()
  battlePreInitializationVariableSnapshot.value = cloneBattleSerializable(snapshot, null)
}

function restoreBattlePreInitializationVariables() {
  if (!battlePreInitializationVariableSnapshot.value) return false
  const snapshot = cloneBattleSerializable(battlePreInitializationVariableSnapshot.value, null)
  if (!snapshot) return false
  if (typeof variableSystem.restoreSnapshot === 'function') {
    variableSystem.restoreSnapshot(snapshot)
    return true
  }
  return false
}

function createPlayerBattleActor() {
  const player = playerData.value || {}
  return {
    id: String(player.id || 'player'),
    name: player.name || player.姓名 || props.characterData?.name || '旅者',
    gender: player.gender || player.性别 || props.characterData?.gender || '',
    level: player.level || player.等级 || 1,
    hp: player.hp || player.HP || player.生命 || 100,
    maxHp: player.maxHp || player.hpMax || player.生命上限 || 100,
    mp: player.mp || player.MP || player.魔力 || 50,
    maxMp: player.maxMp || player.mpMax || player.魔力上限 || 50,
    portraitUrl: portraitData.value || player.portraitUrl || '',
    standeeUrl: player.standeeUrl || player.立绘 || player.形象 || ''
  }
}

function normalizeBattleLookupKey(value = '') {
  return String(value ?? '').trim().replace(/\s+/g, '').toLowerCase()
}

function findBattleCharacter(raw = {}) {
  const id = String(raw?.id ?? raw?.i ?? raw?.characterId ?? raw?.人物ID ?? raw?.npcId ?? '').trim()
  const name = String(raw?.name ?? raw?.n ?? raw?.名称 ?? raw?.姓名 ?? raw?.人物名 ?? '').trim()
  const idKey = normalizeBattleLookupKey(id)
  const nameKey = normalizeBattleLookupKey(name)
  const player = playerData.value || {}
  const playerIdKey = normalizeBattleLookupKey(player.id || 'player')
  const playerNameKey = normalizeBattleLookupKey(player.name || player.姓名 || props.characterData?.name)

  if ((idKey && idKey === playerIdKey) || (nameKey && nameKey === playerNameKey)) {
    return createPlayerBattleActor()
  }

  return characterList.value.find((char) => {
    const charId = normalizeBattleLookupKey(char?.id)
    const charName = normalizeBattleLookupKey(char?.姓名 || char?.name)
    return (idKey && charId === idKey) || (nameKey && charName === nameKey)
  }) || null
}

function ensureBattleCharacter(raw = {}, side = 'ally', index = 0) {
  const matched = findBattleCharacter(raw)
  if (matched) return matched

  const state = variableSystem.getSystemState()
  if (!state || typeof state !== 'object') return null
  if (!state.npcs || typeof state.npcs !== 'object') state.npcs = {}

  const name = String(raw?.name ?? raw?.n ?? raw?.名称 ?? raw?.姓名 ?? raw?.人物名 ?? `${side === 'enemy' ? '敌方' : '我方'}角色${index + 1}`).trim()
  const idBase = String(raw?.id ?? raw?.i ?? raw?.characterId ?? raw?.人物ID ?? raw?.npcId ?? '').trim()
  const npcId = idBase || `battle_${Date.now()}_${side}_${index}`
  if (!state.npcs[npcId]) {
    state.npcs[npcId] = {
      id: npcId,
      姓名: name,
      name,
      性别: raw?.gender ?? raw?.sx ?? raw?.性别 ?? '',
      等级: raw?.level ?? raw?.lv ?? raw?.等级 ?? 1,
      人物分类: '在场',
      当前行动: '卷入战斗',
      技能列表: Array.isArray(raw?.skills || raw?.s || raw?.技能列表) ? (raw.skills || raw.s || raw.技能列表) : [],
      isBattlePlaceholder: true,
      battleGenerated: true
    }
  }
  return state.npcs[npcId]
}

function readBattleNumber(source = {}, keys = [], fallback = 0) {
  for (const key of keys) {
    const value = source?.[key]
    if (value !== undefined && value !== null && value !== '') {
      const number = Number(value)
      if (Number.isFinite(number)) return Math.max(0, Math.floor(number))
    }
  }
  return fallback
}

function parseBattleResourcePair(value, fallbackCurrent = 0, fallbackMax = fallbackCurrent) {
  if (typeof value === 'string') {
    const match = value.match(/(\d+)\s*\/\s*(\d+)/)
    if (match) {
      return {
        current: Math.max(0, Math.floor(Number(match[1]) || 0)),
        max: Math.max(1, Math.floor(Number(match[2]) || 1))
      }
    }
  }
  const current = Number(value)
  if (Number.isFinite(current)) {
    const max = Math.max(1, Number(fallbackMax) || current || 1)
    return {
      current: Math.max(0, Math.min(max, Math.floor(current))),
      max
    }
  }
  return {
    current: Math.max(0, Math.floor(Number(fallbackCurrent) || 0)),
    max: Math.max(1, Math.floor(Number(fallbackMax) || Number(fallbackCurrent) || 1))
  }
}

function readBattleActorResource(raw = {}, type = 'hp', side = 'ally') {
  const attr = raw?.属性 || raw?.attributes || {}
  if (type === 'mp') {
    const pair = parseBattleResourcePair(
      raw?.mp ?? raw?.m ?? raw?.currentMp ?? raw?.魔力 ?? raw?.法力 ?? raw?.MP ?? attr?.MP,
      side === 'enemy' ? 80 : 60,
      raw?.maxMp ?? raw?.mmp ?? raw?.mpMax ?? raw?.魔力上限 ?? raw?.最大魔力 ?? raw?.MP上限
    )
    const max = readBattleNumber(raw, ['maxMp', 'mmp', 'mpMax', '魔力上限', '最大魔力', 'MP上限'], pair.max)
    return { current: Math.min(max, pair.current), max }
  }

  const pair = parseBattleResourcePair(
    raw?.hp ?? raw?.h ?? raw?.currentHp ?? raw?.生命 ?? raw?.血量 ?? raw?.HP ?? attr?.HP,
    side === 'enemy' ? 160 : 120,
    raw?.maxHp ?? raw?.mhp ?? raw?.hpMax ?? raw?.生命上限 ?? raw?.最大生命 ?? raw?.HP上限
  )
  const max = readBattleNumber(raw, ['maxHp', 'mhp', 'hpMax', '生命上限', '最大生命', 'HP上限'], pair.max)
  return { current: Math.min(max, pair.current), max }
}

function normalizeBattleActor(raw = {}, side = 'ally', index = 0) {
  const ensured = ensureBattleCharacter(raw, side, index) || {}
  const merged = { ...ensured, ...raw }
  const name = String(merged.name ?? merged.n ?? merged.姓名 ?? merged.名称 ?? merged.人物名 ?? `${side === 'enemy' ? '敌人' : '队友'}${index + 1}`).trim()
  const id = String(merged.id ?? merged.i ?? merged.characterId ?? merged.人物ID ?? merged.npcId ?? name)
  const hpResource = readBattleActorResource(merged, 'hp', side)
  const mpResource = readBattleActorResource(merged, 'mp', side)
  const maxHp = hpResource.max || 100
  const hp = hpResource.current
  const maxMp = mpResource.max || 50
  const mp = mpResource.current
  const portraitId = String(
    raw.portraitId || raw.头像ID || raw.avatarId ||
    ensured.portraitId || ensured.头像ID || ensured.avatarId ||
    ''
  ).trim()
  const portraitUrl = String(
    raw.portraitUrl || raw.avatarUrl || raw.ava || raw.头像URL || raw.头像 ||
    ensured.portraitUrl || ensured.avatarUrl || ensured.ava || ensured.头像URL || ensured.头像 ||
    ''
  ).trim()
  const standeeUrl = String(
    raw.standeeUrl || raw.imageUrl || raw.img || raw.立绘URL || raw.形象URL || raw.立绘 || raw.形象 ||
    ensured.standeeUrl || ensured.imageUrl || ensured.img || ensured.立绘URL || ensured.形象URL || ensured.立绘 || ensured.形象 ||
    ''
  ).trim()
  const actor = {
    ...merged,
    id,
    side,
    name,
    gender: merged.gender ?? merged.sx ?? merged.性别 ?? '',
    level: readBattleNumber(merged, ['level', 'lv', '等级'], 1) || 1,
    hp,
    maxHp,
    mp,
    maxMp,
    portraitId,
    portraitUrl,
    standeeUrl,
    statuses: Array.isArray(merged.statuses || merged.st || merged.状态 || merged.buffs) ? (merged.statuses || merged.st || merged.状态 || merged.buffs) : []
  }

  const state = variableSystem.getSystemState()
  if (state?.npcs?.[id] && state.npcs[id]?.isBattlePlaceholder) {
    Object.assign(state.npcs[id], {
      id,
      姓名: actor.name,
      name: actor.name,
      性别: actor.gender,
      等级: actor.level,
      hp: actor.hp,
      maxHp: actor.maxHp,
      mp: actor.mp,
      maxMp: actor.maxMp,
      portraitUrl: actor.portraitUrl,
      standeeUrl: actor.standeeUrl,
      状态: actor.statuses,
      人物分类: '在场'
    })
  }

  return actor
}

const battleActorImageCache = new Map()
let battleActorImageHydrationToken = 0

function getBattleActorDirectImage(actor = {}) {
  return String(
    actor.standeeUrl ||
    actor.imageUrl ||
    actor.img ||
    actor.立绘URL ||
    actor.形象URL ||
    actor.立绘 ||
    actor.形象 ||
    actor.portraitUrl ||
    actor.avatarUrl ||
    actor.ava ||
    actor.头像URL ||
    actor.头像 ||
    ''
  ).trim()
}

function getBattleActorPortraitId(actor = {}) {
  return String(actor.portraitId || actor.头像ID || actor.avatarId || actor.图片ID || '').trim()
}

function findBattleActorCharacterRecord(actor = {}) {
  const actorId = normalizeBattleLookupKey(actor?.id ?? actor?.i ?? actor?.characterId ?? actor?.人物ID ?? actor?.npcId)
  const actorName = normalizeBattleLookupKey(actor?.name ?? actor?.n ?? actor?.姓名 ?? actor?.名称 ?? actor?.人物名)
  const player = playerData.value || {}
  const playerId = normalizeBattleLookupKey(player.id || 'player')
  const playerName = normalizeBattleLookupKey(player.name || player.姓名 || props.characterData?.name)

  if ((actorId && actorId === playerId) || (actorName && actorName === playerName)) {
    return player
  }

  return characterList.value.find((char) => {
    const charId = normalizeBattleLookupKey(char?.id)
    const charName = normalizeBattleLookupKey(char?.姓名 || char?.name || char?.名称)
    return (actorId && charId === actorId) || (actorName && charName === actorName)
  }) || null
}

async function resolveBattleActorDisplayImage(actor = {}) {
  const directImage = getBattleActorDirectImage(actor)
  if (directImage) return directImage

  const character = findBattleActorCharacterRecord(actor)
  const characterImage = character ? getBattleActorDirectImage(character) : ''
  if (characterImage) return characterImage

  const portraitId = getBattleActorPortraitId(actor) || (character ? getBattleActorPortraitId(character) : '')
  if (portraitId) {
    const cacheKey = `portrait:${portraitId}`
    if (battleActorImageCache.has(cacheKey)) return battleActorImageCache.get(cacheKey)

    try {
      const imageRecord = await db.getImage(portraitId)
      const imageUrl = String(imageRecord?.data || '').trim()
      battleActorImageCache.set(cacheKey, imageUrl)
      if (imageUrl && character?.id) {
        const liveNpc = variableSystem.getSystemState()?.npcs?.[character.id]
        if (liveNpc && typeof liveNpc === 'object' && !liveNpc.portraitUrl) {
          liveNpc.portraitUrl = imageUrl
        }
      }
      if (imageUrl) return imageUrl
    } catch (error) {
      console.warn('[AdventureBook] 读取战斗人物形象失败:', actor?.name || actor?.姓名 || portraitId, error)
      battleActorImageCache.set(cacheKey, '')
    }
  }

  if (character && typeof resolveCharacterPortraitFromGallery === 'function') {
    const galleryTask = resolveCharacterPortraitFromGallery(character)
    if (galleryTask) {
      const cacheKey = `gallery:${galleryTask.id || galleryTask.taskId || character.id || character.姓名 || character.name}`
      if (battleActorImageCache.has(cacheKey)) return battleActorImageCache.get(cacheKey)

      try {
        const imageUrl = String(await getStoryImageUrl(galleryTask) || '').trim()
        battleActorImageCache.set(cacheKey, imageUrl)
        if (imageUrl) return imageUrl
      } catch (error) {
        console.warn('[AdventureBook] 读取战斗人物图库形象失败:', character?.姓名 || character?.name, error)
        battleActorImageCache.set(cacheKey, '')
      }
    }
  }

  return ''
}

async function hydrateBattleActorImages() {
  const state = activeBattleState.value
  if (!state) return

  const token = ++battleActorImageHydrationToken
  const hydrateList = async (actors = []) => {
    const nextActors = []
    let changed = false

    for (const actor of Array.isArray(actors) ? actors : []) {
      if (!actor || typeof actor !== 'object') {
        nextActors.push(actor)
        continue
      }

      const imageUrl = await resolveBattleActorDisplayImage(actor)
      if (token !== battleActorImageHydrationToken) return { actors, changed: false, aborted: true }

      if (imageUrl && (!actor.portraitUrl || !actor.standeeUrl)) {
        nextActors.push({
          ...actor,
          portraitUrl: actor.portraitUrl || imageUrl,
          standeeUrl: actor.standeeUrl || imageUrl
        })
        changed = true
      } else {
        nextActors.push(actor)
      }
    }

    return { actors: nextActors, changed, aborted: false }
  }

  const [alliesResult, enemiesResult] = await Promise.all([
    hydrateList(state.allies),
    hydrateList(state.enemies)
  ])
  if (token !== battleActorImageHydrationToken || alliesResult.aborted || enemiesResult.aborted) return
  if (!activeBattleState.value || activeBattleState.value !== state) return
  if (!alliesResult.changed && !enemiesResult.changed) return

  activeBattleState.value = {
    ...state,
    allies: alliesResult.actors,
    enemies: enemiesResult.actors
  }
}

function estimateBattleSkillCost(raw = {}, index = 0) {
  const direct = raw?.cost ?? raw?.c ?? raw?.ap ?? raw?.actionPointCost ?? raw?.行动点 ?? raw?.消耗
  if (direct !== undefined && direct !== null && direct !== '') {
    const parsed = Number(direct)
    return Math.min(6, Math.max(1, Number.isFinite(parsed) ? Math.floor(parsed) : 1))
  }

  const text = [
    raw?.name,
    raw?.n,
    raw?.技能名称,
    raw?.名称,
    raw?.description,
    raw?.d,
    raw?.技能描述,
    raw?.描述,
    raw?.effect,
    raw?.效果
  ].map(value => String(value ?? '')).join(' ')
  const power = Number(raw?.power ?? raw?.威力 ?? raw?.damage ?? raw?.伤害 ?? raw?.level ?? raw?.等级)
  let score = 1
  if (/终极|禁咒|奥义|绝技|毁灭|星坠|陨星|爆裂|爆炎|群体|全体|复活|无敌/.test(text)) score += 3
  if (/高级|强力|重击|连击|爆|大|群|范围|治疗|护盾|结界|控制|束缚/.test(text)) score += 2
  if (/普通|基础|轻击|小|侦查|步法/.test(text)) score -= 1
  if (Number.isFinite(power)) score += power >= 100 ? 3 : power >= 60 ? 2 : power >= 30 ? 1 : 0
  if (index >= 6) score += 1
  return Math.min(6, Math.max(1, score))
}

function normalizeBattleSkill(raw = {}, index = 0) {
  if (!raw || typeof raw !== 'object') {
    raw = { name: String(raw || `技能${index + 1}`) }
  }
  const name = String(raw.name ?? raw.n ?? raw.技能名称 ?? raw.名称 ?? `技能${index + 1}`).trim()
  return {
    ...raw,
    id: String(raw.id ?? raw.i ?? raw.skillId ?? raw.技能ID ?? name),
    name,
    description: String(raw.description ?? raw.d ?? raw.技能描述 ?? raw.描述 ?? '').trim(),
    iconUrl: String(raw.iconUrl ?? raw.ico ?? raw.icon ?? raw.图标 ?? raw.图片 ?? raw.skillIcon ?? raw.技能图标 ?? raw.图标URL ?? raw.iconPath ?? '').trim(),
    cost: estimateBattleSkillCost(raw, index)
  }
}

function readBattlePayloadList(payload = {}, keys = []) {
  for (const key of keys) {
    if (payload[key] !== undefined) return payload[key]
  }
  return undefined
}

function normalizeBattleState(payload = {}, previous = null) {
  const safePayload = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {}
  const safePrevious = previous && typeof previous === 'object' && !Array.isArray(previous) ? previous : {}
  const previousLog = normalizeBattleLog(safePrevious.log)
  const nextLog = normalizeBattleLog(safePayload.log || safePayload.logs || safePayload.l || safePayload.日志)
  const allies = normalizeBattleList(readBattlePayloadList(safePayload, ['allies', 'ally', 'a', '我方', '我方人员', '战斗方']))
  const enemies = normalizeBattleList(readBattlePayloadList(safePayload, ['enemies', 'enemy', 'e', '敌方', '敌对方', '敌方人员']))
  const maxActionPoints = Math.min(6, Number(safePayload.actionPointMax ?? safePayload.maxActionPoints ?? safePayload.maxAp ?? safePayload.apMax ?? safePayload.apm ?? safePrevious.actionPointMax ?? 6) || 6)
  const previousRound = Number(safePrevious.round ?? 1) || 1
  const nextRound = Number(safePayload.round ?? safePayload.r ?? safePayload.回合 ?? safePrevious.round ?? 1) || 1
  const explicitActionPoints = safePayload.actionPoints ?? safePayload.currentActionPoints ?? safePayload.ap ?? safePayload.行动点
  const defaultActionPoints = nextRound > previousRound
    ? Math.min(maxActionPoints, (Number(safePrevious.actionPoints) || maxActionPoints) + 1)
    : Number(safePrevious.actionPoints ?? maxActionPoints)
  const payloadSkills = readBattlePayloadList(safePayload, ['skills', 'skill', 's', '技能', '技能列表'])
  const playerSkills = playerData.value?.技能列表 || playerData.value?.skills || props.characterData?.技能列表 || props.characterData?.skills || []

  return {
    ...safePrevious,
    ...safePayload,
    battleId: String(safePayload.battleId || safePayload.bid || safePayload.id || safePrevious.battleId || `battle-${Date.now()}`),
    round: nextRound,
    roundTotal: Number(safePayload.roundTotal ?? safePayload.totalRounds ?? safePayload.rt ?? safePayload.tr ?? safePayload.总回合 ?? safePrevious.roundTotal ?? 5) || 5,
    phase: String(safePayload.phase || safePayload.ph || safePayload.阶段 || 'player'),
    playerId: String(safePayload.playerId || safePayload.pid || safePayload.玩家 || safePrevious.playerId || 'player'),
    allies: allies.length ? allies.map((item, index) => normalizeBattleActor(item, 'ally', index)) : (normalizeBattleList(safePrevious.allies).length ? normalizeBattleList(safePrevious.allies).map((item, index) => normalizeBattleActor(item, 'ally', index)) : [createPlayerBattleActor()]),
    enemies: enemies.length ? enemies.map((item, index) => normalizeBattleActor(item, 'enemy', index)) : normalizeBattleList(safePrevious.enemies).map((item, index) => normalizeBattleActor(item, 'enemy', index)),
    skills: (Array.isArray(payloadSkills) || (payloadSkills && typeof payloadSkills === 'object'))
      ? normalizeBattleList(payloadSkills).map(normalizeBattleSkill)
      : Array.isArray(safePrevious.skills)
        ? safePrevious.skills.map(normalizeBattleSkill)
        : Array.isArray(playerSkills)
          ? playerSkills.map(normalizeBattleSkill)
          : [],
    actionPoints: Math.min(maxActionPoints, explicitActionPoints !== undefined ? Number(explicitActionPoints) || maxActionPoints : defaultActionPoints),
    actionPointMax: maxActionPoints,
    log: nextLog.length ? nextLog : previousLog
  }
}

function appendBattleLog(entries = []) {
  if (!activeBattleState.value) return
  const normalizedEntries = normalizeBattleLog(Array.isArray(entries) ? entries : [entries])
  if (!normalizedEntries.length) return
  activeBattleState.value = {
    ...activeBattleState.value,
    log: [...normalizeBattleLog(activeBattleState.value.log), ...normalizedEntries]
  }
}

function normalizeBattleStatusForVariable(statuses = []) {
  const source = Array.isArray(statuses) ? statuses : (statuses ? [statuses] : [])
  const names = source
    .map(status => String((status?.name ?? status?.n ?? status?.名称 ?? status) || '').trim())
    .filter(Boolean)
  return names.length ? names.join('、') : '正常'
}

function normalizeBattleSkillForVariable(skill = {}, index = 0) {
  const source = skill && typeof skill === 'object' ? skill : { name: String(skill || `技能${index + 1}`) }
  const iconValue = String(source.iconUrl ?? source.ico ?? source.icon ?? source.图标 ?? source.图片 ?? source.skillIcon ?? source.技能图标 ?? source.图标URL ?? source.iconPath ?? '').trim()
  const normalized = {
    技能名称: String(source.name ?? source.n ?? source.技能名称 ?? source.名称 ?? `技能${index + 1}`).trim(),
    技能类型: source.技能类型 || source.type || '主动',
    技能等级: Number(source.技能等级 ?? source.level ?? 1) || 1,
    技能熟练度: Number(source.技能熟练度 ?? source.proficiency ?? 0) || 0,
    技能描述: String(source.description ?? source.d ?? source.技能描述 ?? source.描述 ?? '').trim(),
    技能效果: String(source.effect ?? source.技能效果 ?? source.效果 ?? '').trim(),
    吟唱时间: source.吟唱时间 || source.castTime || '即时',
    行动点消耗: Math.min(6, Math.max(1, Number(source.cost ?? source.c ?? source.行动点消耗 ?? 1) || 1))
  }
  if (iconValue) normalized.图标 = iconValue
  return normalized
}

function getBattleVariableCharacterId(actor = {}, side = '') {
  const playerAliases = getPlayerBattleAliases()
  const actorAliases = getBattleActorAliases(actor)
  if (side === 'ally' && actorAliases.some(alias => playerAliases.includes(alias))) return 'Player'

  const state = variableSystem.getSystemState()
  const directId = String(actor?.id ?? actor?.i ?? actor?.npcId ?? actor?.characterId ?? '').trim()
  if (directId && state?.npcs?.[directId]) return directId

  const actorName = normalizeBattleLookupKey(actor?.name ?? actor?.n ?? actor?.姓名 ?? actor?.名称)
  if (actorName && state?.npcs) {
    const found = Object.entries(state.npcs).find(([, npc]) => {
      const npcName = normalizeBattleLookupKey(npc?.姓名 ?? npc?.name ?? npc?.名称)
      return npcName && npcName === actorName
    })
    if (found) return found[0]
  }

  return directId || ''
}

function buildBattleVariableCharacterUpdate(actor = {}, side = '', options = {}) {
  const hp = Math.max(0, Math.floor(Number(actor.hp ?? actor.h ?? 0) || 0))
  const maxHp = Math.max(1, Math.floor(Number((actor.maxHp ?? actor.mhp ?? actor.hpMax ?? hp) || 1) || 1))
  const mp = Math.max(0, Math.floor(Number(actor.mp ?? actor.m ?? 0) || 0))
  const maxMp = Math.max(1, Math.floor(Number((actor.maxMp ?? actor.mmp ?? actor.mpMax ?? mp) || 1) || 1))
  const statusText = normalizeBattleStatusForVariable(actor.statuses ?? actor.st ?? actor.状态)
  const name = String(actor.name ?? actor.n ?? actor.姓名 ?? actor.名称 ?? '').trim()
  const skills = Array.isArray(options.skills)
    ? options.skills.map(normalizeBattleSkillForVariable)
    : Array.isArray(actor.skills ?? actor.s ?? actor.技能列表)
      ? (actor.skills ?? actor.s ?? actor.技能列表).map(normalizeBattleSkillForVariable)
      : undefined

  const update = {
    姓名: name,
    name,
    性别: actor.gender ?? actor.sx ?? actor.性别 ?? '',
    等级: actor.level ?? actor.lv ?? actor.等级 ?? 1,
    人物分类: side === 'enemy' ? '在场' : (actor.人物分类 || actor.category || '在场'),
    属性: {
      ...(actor.属性 || actor.attributes || {}),
      HP: `${hp}/${maxHp}`,
      MP: `${mp}/${maxMp}`,
      状态: statusText
    },
    当前行动: options.currentAction || actor.当前行动 || actor.currentAction || '卷入战斗'
  }

  if (skills && skills.length) update.技能列表 = skills
  if (actor.portraitUrl || actor.avatarUrl || actor.ava || actor.头像) update.头像 = actor.portraitUrl || actor.avatarUrl || actor.ava || actor.头像
  if (actor.standeeUrl || actor.imageUrl || actor.img || actor.立绘 || actor.形象) update.立绘 = actor.standeeUrl || actor.imageUrl || actor.img || actor.立绘 || actor.形象
  if (options.innerThoughts) update.内心想法 = options.innerThoughts
  return update
}

function syncBattleStateToVariables(state = activeBattleState.value, options = {}) {
  if (!state || typeof state !== 'object') return
  const allies = Array.isArray(state.allies) ? state.allies : []
  const enemies = Array.isArray(state.enemies) ? state.enemies : []
  const playerIndex = getBattlePlayerActorIndex(state)
  const playerSkills = Array.isArray(state.skills) ? state.skills : []
  let syncedCount = 0

  const syncActor = (actor, side, index) => {
    const characterId = getBattleVariableCharacterId(actor, side)
    const isPlayer = characterId === 'Player' || characterId === 'player'
    const update = buildBattleVariableCharacterUpdate(actor, side, {
      skills: isPlayer && playerSkills.length ? playerSkills : undefined,
      currentAction: options.currentAction
    })

    if (isPlayer) {
      variableSystem.updateCharacterData('Player', update)
      syncedCount += 1
      return
    }

    if (characterId) {
      const variableState = variableSystem.getSystemState()
      if (variableState?.npcs?.[characterId]) {
        variableSystem.updateCharacterData(characterId, update)
      } else if (typeof variableSystem.addCharacter === 'function') {
        variableSystem.addCharacter({
          id: characterId,
          ...update,
          name: update.姓名 || update.name || `战斗角色${index + 1}`
        })
      }
      syncedCount += 1
    }
  }

  allies.forEach((actor, index) => {
    syncActor(actor, 'ally', index)
  })
  enemies.forEach((actor, index) => {
    syncActor(actor, 'enemy', index)
  })

  if (syncedCount > 0 && options.log !== false) {
    appendBattleLog([{ tone: 'info', text: `变量同步：已同步 ${syncedCount} 名战斗人物的状态。` }])
  }
}

function syncBattleActionToVariables(action = {}) {
  if (!action || typeof action !== 'object') return
  const characterId = getBattleVariableCharacterId({
    id: action.actorId,
    name: action.actorName,
    side: action.side
  }, action.side)
  if (!characterId) return

  const speech = String(action.speech || action.say || '').trim()
  const movement = String(action.movement || action.act || action.description || '').trim()
  const innerThoughts = String(action.innerThoughts || action.thoughts || action.th || action.内心想法 || '').trim()
  const skillName = String(action.skillName || action.sk || '行动').trim()
  const update = {}
  if (movement || skillName) {
    update.当前行动 = [movement, skillName && skillName !== '行动' ? `使用 ${skillName}` : ''].filter(Boolean).join('；')
  }
  if (innerThoughts) {
    update.内心想法 = innerThoughts
  } else if (speech) {
    update.内心想法 = `战斗中刚说出「${speech.slice(0, 80)}」，情绪与意图随战况变化。`
  }

  if (Object.keys(update).length) {
    variableSystem.updateCharacterData(characterId, update)
  }
}

function buildBattleInitializationSummary(state = activeBattleState.value, initLog = []) {
  const safeState = state && typeof state === 'object' ? state : {}
  const allies = normalizeBattleList(safeState.allies)
  const enemies = normalizeBattleList(safeState.enemies)
  const skills = normalizeBattleList(safeState.skills)
  const actionPoints = Number(safeState.actionPoints ?? safeState.currentActionPoints ?? safeState.ap ?? 0) || 0
  const actionPointMax = Number(safeState.actionPointMax ?? safeState.maxActionPoints ?? safeState.apMax ?? 0) || 0
  const initializedItems = [
    `我方单位：${allies.length || 0} 名`,
    `敌方单位：${enemies.length || 0} 名`,
    `玩家技能：${skills.length || 0} 个`,
    `行动点：${actionPoints}/${actionPointMax || actionPoints || 0}`,
    `当前回合：第 ${Number(safeState.round ?? 1) || 1} 回合`
  ]

  const logItems = normalizeBattleLog(initLog).map(entry => entry.text).filter(Boolean).slice(0, 3)
  return {
    items: initializedItems,
    notes: logItems
  }
}

function applyBattlePayloadFromText(text = '') {
  if (!isBattleSystemEnabled()) return false
  const payloads = extractBattleTagPayloads(text)
  if (!payloads.length) return false
  const payload = payloads[payloads.length - 1]
  activeBattleState.value = normalizeBattleState(payload, activeBattleState.value)
  return true
}

function finalizeBattleTaggedText(text = '') {
  const hasBattleSyntax = hasBattleTags(text)
  const hasBattlePayload = hasBattleSyntax && extractBattleTagPayloads(text).length > 0
  const visibleText = stripBattleTags(text)
  return {
    hasBattleSyntax,
    hasBattlePayload,
    text: normalizeMarkdownFenceContent(text)
  }
}

function buildBattleSnapshotForPrompt() {
  return JSON.stringify(activeBattleState.value || {}, null, 2)
}

function getRecentBattleStoryContext(limit = 3) {
  const entries = Array.isArray(storyHistory.value) ? storyHistory.value : []
  return entries
    .filter(entry => entry && ['assistant', 'user'].includes(entry.role))
    .slice(-Math.max(1, limit))
    .map((entry, index) => ({
      i: index + 1,
      role: entry.role === 'user' ? 'player' : 'story',
      text: stripBattleTags(normalizeMarkdownFenceContent(entry.content || '')).slice(0, 1800)
    }))
    .filter(entry => entry.text)
}

function getBattleVariableSnapshotForPrompt() {
  try {
    const snapshot = typeof variableSystem.createAliasedSnapshot === 'function'
      ? variableSystem.createAliasedSnapshot()
      : typeof variableSystem.createPromptSnapshot === 'function'
        ? variableSystem.createPromptSnapshot()
        : variableSystem.getSystemState()
    return JSON.parse(JSON.stringify(snapshot || {}))
  } catch (error) {
    return {}
  }
}

const BATTLE_VARIABLE_OMIT_KEY_PATTERN = /(事迹|履历|传记|经历|回忆|记忆|日志|正文|剧情正文|历史正文|story|history|deed|biography|memoir|memory|log|transcript)/i

function pruneBattleVariableSnapshot(value, depth = 0) {
  if (depth > 8) return undefined
  if (Array.isArray(value)) {
    return value
      .slice(0, 80)
      .map(item => pruneBattleVariableSnapshot(item, depth + 1))
      .filter(item => item !== undefined)
  }
  if (!value || typeof value !== 'object') return value

  const result = {}
  for (const [key, item] of Object.entries(value)) {
    if (BATTLE_VARIABLE_OMIT_KEY_PATTERN.test(String(key))) continue
    const next = pruneBattleVariableSnapshot(item, depth + 1)
    if (next !== undefined) result[key] = next
  }
  return result
}

function getBattleVariableReferenceSnapshot() {
  return pruneBattleVariableSnapshot(getBattleVariableSnapshotForPrompt()) || {}
}

function getBattlePlaceholderActors(state = activeBattleState.value) {
  const actors = [
    ...(Array.isArray(state?.allies) ? state.allies : []),
    ...(Array.isArray(state?.enemies) ? state.enemies : [])
  ]
  return actors
    .filter(actor => actor?.isBattlePlaceholder || actor?.battleGenerated)
    .map(actor => ({
      id: actor.id,
      n: actor.name,
      side: actor.side || '',
      hp: actor.hp,
      mhp: actor.maxHp,
      mp: actor.mp,
      mmp: actor.maxMp
    }))
}

const DEFAULT_BATTLE_ACTION_PROMPT = [
  '任务：你是战斗行动分配器。本次只为 user.actorState 这一名角色生成一个本轮行动。',
  '【当前战斗状态】\n{{state}}',
  '【变量快照】\n{{variables}}',
  '【玩家行动】\n{{playerActions}}',
  '【本轮已分配行动】\n{{historyActions}}',
  '【当前行动者 actorState】\n{{actorState}}',
  '【额外指令】\n{{instruction}}',
  '输出格式：只输出 <xd> 与 </xd> 包裹的一个合法 JSON 对象，不要 Markdown、不要代码块、不要解释、不要 <battle> 标签。',
  '正确输出形态：<xd>{"a":{...},"l":[...]}</xd>。标签外不能有任何文字。',
  'JSON Schema：{"a":{"aid":"行动者ID","an":"行动者名","tid":"目标ID","tn":"目标名","sk":"技能名或普通行动","say":"台词，可为空字符串","th":"内心想法，可为空字符串","act":"可见动作，必须具体","x":"一句完整行动描述"},"l":[{"t":"enemy|ally|info","x":"日志文本"}]}',
  '必填规则：a 必须存在；aid/an 必须等于 actorState；act 和 x 不能为空；tid/tn 必须来自 state 中仍有 HP 的合理目标，不能选择已倒下目标。',
  '行为规则：参考 state、variables、playerActions、historyActions 和 actorState；不要重复 historyActions 中刚发生过的同质行动；不要写结算结果、扣血数值、治疗数值或状态变化，只描述意图与动作。',
  '台词规则：say 只写角色真正说出口的话，没有就写 ""；th 写由当前互动触发的内心想法，没有就写 ""；不要把动作塞进 say。',
  '失败兜底：如果无法判断技能，就让 sk="普通行动"，act 写谨慎移动/防御/观察等合理动作，仍然必须返回完整 JSON。',
  '示例：<xd>{"a":{"aid":"dark_swordman","an":"黑暗魔剑士","tid":"player","tn":"吴","sk":"暗影斩","say":"到此为止。","th":"他的防御出现了空隙，必须趁现在压制。","act":"举剑突进，斩向吴的肩侧。","x":"黑暗魔剑士对吴使用暗影斩，举剑突进斩向吴的肩侧。"},"l":[{"t":"enemy","x":"黑暗魔剑士低吼一声，挥剑压近。"}]}</xd>'
].join('\n')
const DEFAULT_BATTLE_SETTLEMENT_PROMPT = [
  '任务：你是战斗结算器。根据当前 state 与本轮 roundActions，结算本轮后的完整战斗状态。',
  '【当前战斗状态】\n{{state}}',
  '【变量快照】\n{{variables}}',
  '【玩家补充行动描述】\n{{playerNote}}',
  '【本轮全部行动 roundActions】\n{{roundActions}}',
  '【额外指令】\n{{instruction}}',
  '输出格式：只输出 <xd> 与 </xd> 包裹的一个合法 JSON 对象，不要 Markdown、不要代码块、不要解释、不要 <battle> 标签。',
  '正确输出形态：<xd>{"bid":"...","r":2,...}</xd>。标签外不能有任何文字。',
  '顶层 Schema：{"bid":"战斗ID","r":下一回合数,"ph":"player|enemy|settlement|ended","pid":"玩家ID","ap":玩家行动点,"apMax":行动点上限,"a":[我方人物],"e":[敌方人物],"s":[玩家技能],"chg":[变化明细],"l":[日志]}',
  '人物 Schema：{"id":"角色ID","n":"姓名","lv":等级,"h":当前HP,"mhp":最大HP,"m":当前MP,"mmp":最大MP,"sx":"性别","img":"立绘URL或空","ava":"头像URL或空","st":["状态"]}。a/e 必须返回完整数组，不能只返回变化角色。',
  '技能 Schema：{"id":"技能ID","n":"技能名","d":"描述","ico":"图标或空","c":行动点消耗}。s 必须保留玩家可用技能，未知时沿用 state.skills。',
  '变化 Schema：{"tid":"目标ID","tn":"目标名","side":"ally|enemy","h":结算后HP,"m":结算后MP,"dh":HP变化,"dm":MP变化,"st":["结算后状态"],"x":"变化说明"}。所有 HP/MP/状态变化都必须写入 chg。',
  '数值规则：h/m 不能小于 0，不能超过 mhp/mmp；伤害 dh 为负数，治疗 dh 为正数；消耗 dm 为负数，恢复 dm 为正数。',
  '资源规则：玩家技能蓝耗按 c*10 扣除；玩家无行动/等待时额外回复 20 MP；进入玩家阶段时 ap 在当前剩余基础上回复 1，若无行动则回复 2，不能超过 apMax。',
  '一致性规则：a/e 中的 h/m/st 必须和 chg、l 完全一致；l 只写本轮结果，不要复述旧日志；不能编造未在 roundActions 中发生的行动。',
  '回合规则：若战斗未结束，ph 通常返回 "player" 且 r 至少为当前回合；敌方全灭 ph="ended"；玩家倒下 ph="ended"。',
  '示例：<xd>{"bid":"demo","r":2,"ph":"player","pid":"player","ap":3,"apMax":6,"a":[{"id":"player","n":"吴","lv":7,"h":82,"mhp":100,"m":30,"mmp":50,"sx":"male","img":"","ava":"","st":[]}],"e":[{"id":"dark_swordman","n":"黑暗魔剑士","lv":1,"h":45,"mhp":160,"m":60,"mmp":80,"sx":"male","img":"","ava":"","st":["流血"]}],"s":[],"chg":[{"tid":"player","tn":"吴","side":"ally","h":82,"m":30,"dh":-18,"dm":0,"st":[],"x":"吴受到18点伤害。"}],"l":[{"t":"damage","x":"吴受到18点伤害。"}]}</xd>'
].join('\n')

const initializedBattleKeys = new Set()
const summarizedBattleKeys = new Set()
const battleSpeechTimers = new Map()

function notifyBattleApiError(stage = '处理', error = null) {
  const message = String(error?.message || error || '未知错误').trim()
  notifyRuntimeLog(`战斗${stage}失败：${message}`, 'error', 5000, { source: 'battle_system' })
}

function setBattleProcessingStatus(status = null) {
  if (!status || (Array.isArray(status) && status.length === 0)) {
    battleProcessingStatus.value = null
    return
  }
  const normalizeStatus = (item = {}) => ({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    actorId: String(item.actorId || ''),
    actorName: String(item.actorName || item.name || ''),
    text: String(item.text || '').trim(),
    phase: String(item.phase || item.kind || '').trim()
  })
  if (Array.isArray(status)) {
    battleProcessingStatus.value = {
      items: status.map(normalizeStatus)
    }
    return
  }
  battleProcessingStatus.value = normalizeStatus(status)
}

function showBattleSpeech(actorName = '', text = '', actionText = '') {
  const speechText = String(text || '').trim()
  if (!speechText) return
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  const nextBubble = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    actorName: String(actorName || '角色').trim(),
    text: speechText,
    actionText: String(actionText || '').trim()
  }
  nextBubble.id = id
  const current = Array.isArray(battleSpeech.value) ? battleSpeech.value : []
  battleSpeech.value = [...current, nextBubble].slice(-5)
  const timer = window.setTimeout(() => {
    battleSpeech.value = (Array.isArray(battleSpeech.value) ? battleSpeech.value : [])
      .filter(item => item?.id !== id)
    battleSpeechTimers.delete(id)
  }, 5000)
  battleSpeechTimers.set(id, timer)
}

function clearBattleSpeechBubbles() {
  battleSpeechTimers.forEach(timer => window.clearTimeout(timer))
  battleSpeechTimers.clear()
  battleSpeech.value = []
}

function readBattleActorHp(actor = {}) {
  const hp = Number(actor?.hp ?? actor?.h ?? actor?.生命 ?? actor?.血量 ?? 0)
  return Number.isFinite(hp) ? hp : 0
}

function getBattleEndReason(state = activeBattleState.value) {
  if (!state) return ''
  const enemies = Array.isArray(state.enemies) ? state.enemies : []
  const playerActor = getBattlePlayerActorFromState(state)
  const phase = normalizeBattlePhaseName(state.phase || state.ph)
  const logText = normalizeBattleLog(state.log).map(item => item.text).join('\n')

  if (enemies.length > 0 && enemies.every(enemy => readBattleActorHp(enemy) <= 0)) return 'victory'
  if (playerActor && readBattleActorHp(playerActor) <= 0) return 'defeat'
  if (/敌方全灭|战斗胜利/i.test(logText)) return 'victory'
  if (/玩家倒下|战斗失败|败北/i.test(logText)) return 'defeat'
  if (phase === 'ended') {
    if (/敌方全灭|战斗胜利|胜利|victory/i.test(logText)) return 'victory'
    if (/玩家倒下|战斗失败|败北|defeat/i.test(logText)) return 'defeat'
    return 'ended'
  }
  return ''
}

function buildBattleEndFallbackText(reason = '', state = activeBattleState.value) {
  const reasonText = reason === 'victory'
    ? '胜利'
    : reason === 'retreat'
      ? '撤退'
      : reason === 'defeat'
        ? '败北'
        : '结束'
  const logs = normalizeBattleLog(state?.log).map(item => `- ${item.text}`).join('\n')
  return [
    `【战斗${reasonText}】请根据以下战斗日志总结战斗成果，并继续推进剧情。`,
    logs ? `\n\n战斗日志：\n${logs}` : ''
  ].join('').trim()
}

function getBattlePayloadIdentity(payload = {}) {
  return String(payload?.battleId || payload?.bid || payload?.id || payload?.name || payload?.n || '').trim()
}

function replaceBattleTagInContent(content = '', sourceTag = '', replacement = '', state = activeBattleState.value) {
  const source = String(sourceTag || '').trim()
  const resultText = String(replacement || '').trim()
  if (!content || !resultText) return { text: content, replaced: false }

  if (source && content.includes(source)) {
    return { text: content.replace(source, resultText), replaced: true }
  }

  const targetIdentity = getBattlePayloadIdentity(activeBattleSourcePayload.value || state || {})
  let replaced = false
  const nextText = String(content).replace(/<(batter|battle)\b[^>]*>([\s\S]*?)<\/\1>/i, (full, tagName, inner) => {
    if (replaced) return full
    const payload = parseBattleJson(inner)
    const payloadIdentity = getBattlePayloadIdentity(payload || {})
    if (!targetIdentity || !payloadIdentity || payloadIdentity === targetIdentity) {
      replaced = true
      return resultText
    }
    return full
  })

  return { text: nextText, replaced }
}

function replaceActiveBattleTagWithSummary(summaryText = '', state = activeBattleState.value) {
  const resultText = String(summaryText || '').trim()
  if (!resultText) return false

  const meta = activeBattleSourceMeta.value || {}
  const sourceTag = String(meta.source || '').trim()
  const targetMessageId = meta.messageId
  const history = Array.isArray(storyHistory.value) ? storyHistory.value : []

  const candidateIndexes = []
  if (targetMessageId !== null && targetMessageId !== undefined && targetMessageId !== '') {
    const directIndex = history.findIndex(message => String(message?.id ?? '') === String(targetMessageId))
    if (directIndex >= 0) candidateIndexes.push(directIndex)
  }
  history.forEach((message, index) => {
    if (message?.role === 'assistant' && typeof message.content === 'string' && hasBattleTags(message.content) && !candidateIndexes.includes(index)) {
      candidateIndexes.push(index)
    }
  })

  for (const index of candidateIndexes) {
    const message = history[index]
    if (!message || typeof message.content !== 'string') continue
    const replaced = replaceBattleTagInContent(message.content, sourceTag, resultText, state)
    if (!replaced.replaced) continue

    storyHistory.value[index] = {
      ...message,
      content: replaced.text,
      _streaming: false
    }
    notifyStoryHistoryChangeSync()
    return true
  }

  return false
}

function finishBattleLocally(reason = '', state = activeBattleState.value, summaryOverride = '') {
  if (!state) return false
  const summaryText = String(summaryOverride || '').trim() ||
    buildBattleEndFallbackText(reason || getBattleEndReason(state) || 'ended', state)
  const replaced = replaceActiveBattleTagWithSummary(summaryText, state)
  if (!replaced) {
    notifyRuntimeLog('战斗已结束，但未找到可替换的 <battle> 标签。', 'warning', 4000, { source: 'battle_summary' })
  }
  activeBattleState.value = null
  activeBattleSourcePayload.value = null
  activeBattleSourceMeta.value = null
  battlePreInitializationVariableSnapshot.value = null
  battleInitializationStatus.value = null
  battleMinimized.value = false
  return replaced
}

async function summarizeEndedBattle(reason = '', state = activeBattleState.value) {
  if (!state || battleSummaryBusy.value) return false
  const battleKey = `${state.battleId || state.bid || 'battle'}:summary`
  if (summarizedBattleKeys.has(battleKey)) {
    finishBattleLocally(reason || getBattleEndReason(state), state)
    await saveGameState({ immediate: true })
    return true
  }
  summarizedBattleKeys.add(battleKey)
  battleSummaryBusy.value = true
  battleActionBusy.value = true

  try {
    const settings = normalizeBattleSystemSettings(battleSettings.value)
    const response = await requestBattleAi([
      {
        role: 'system',
        content: [
          '你是 TRPG 战斗结束总结器。',
          '根据战斗状态和战斗日志，总结本场战斗成果，输出一段可直接发送给剧情 AI 的玩家输入文本。',
          '必须包含：胜负结果、主要行动、伤亡/血量变化、获得或损失、后续剧情承接。不要输出 JSON，不要 Markdown 标题。'
        ].join('\n')
      },
      {
        role: 'user',
        content: JSON.stringify({
          reason,
          state,
          log: normalizeBattleLog(state.log)
        }, null, 2)
      }
    ], settings.settlementApiPresetId)

    const text = typeof response === 'string' ? response : (response?.content || '')
    const fallback = buildBattleEndFallbackText(reason, state)
    const summaryText = (stripBattleTags(text) || fallback).trim()
    finishBattleLocally(reason, state, summaryText)
    await saveGameState({ immediate: true })
    return true
  } catch (error) {
    notifyBattleApiError('总结', error)
    appendBattleLog([{ tone: 'damage', text: `战斗总结失败：${error?.message || '未知错误'}` }])
    const fallbackSummary = buildBattleEndFallbackText(reason, {
      ...state,
      log: [
        ...normalizeBattleLog(state?.log),
        { tone: 'damage', text: `战斗总结失败：${error?.message || '未知错误'}` }
      ]
    })
    finishBattleLocally(reason, state, fallbackSummary)
    await saveGameState({ immediate: true })
    return true
  } finally {
    battleSummaryBusy.value = false
    battleActionBusy.value = false
  }
}

async function maybeSummarizeEndedBattle(state = activeBattleState.value) {
  const reason = getBattleEndReason(state)
  if (!reason) return false
  await summarizeEndedBattle(reason, state)
  return true
}

async function initializeBattleStateFromAi(sourcePayload = {}, options = {}) {
  const state = activeBattleState.value
  if (!state || battleInitializationBusy.value) return

  const battleKey = `${state.battleId || sourcePayload?.battleId || sourcePayload?.bid || 'battle'}:init`
  if (!options.force && initializedBattleKeys.has(battleKey)) return
  initializedBattleKeys.add(battleKey)

  battleInitializationBusy.value = true
  battleInitializationStatus.value = {
    id: `${battleKey}:${Date.now()}`,
    phase: 'loading',
    title: '战斗初始化',
    text: '正在初始化中....',
    items: [
      '读取战斗标签与最近剧情',
      '校准在场人物、生命与魔力',
      '生成技能与行动点'
    ]
  }
  const settings = normalizeBattleSystemSettings(battleSettings.value)
  battleSettings.value = settings
  appendBattleLog([{ tone: 'info', text: '战斗初始化：正在校准在场人物与技能行动点。' }])

  try {
    const response = await requestBattleAi([
      {
        role: 'system',
        content: [
          '你是战斗初始化器。根据战斗标签、最近 3 层正文和变量快照，补齐战斗界面所需数据。',
          '只输出合法 JSON，不要 Markdown，不要解释。',
          '必须使用短键格式：bid=战斗ID，r=回合，ph=阶段，pid=玩家ID，a=我方数组，e=敌方数组，s=玩家技能数组，ap=当前行动点，apMax=行动点上限，l=日志。',
          '变量快照是优先真源：优先沿用 variables.player 与 variables.npcs 中已有姓名、等级、HP、MP、状态、技能、性格、内心想法和当前位置；只有缺失时才合理补齐。',
          '必须根据玩家信息、等级、职业、种族、天赋、属性与实力补齐玩家技能 s；技能要符合当前强度，不能凭空给出超越玩家实力的能力。',
          '人物字段短键：id,n,lv,h,mhp,m,mmp,sx,img,ava,st。若战斗标签中出现的人物在变量中缺失，必须创建合理人物数据并在 a/e 中返回；id 要稳定，方便写回 /npcs。',
          '技能字段短键：id,n,d,ico,c。c 是行动点消耗，1-6 的整数，越强的技能消耗越高，不能超过 6。',
          '本次初始化会作为一次变量更新落库：请返回完整、可写回变量的人物数值，不要返回半成品人物。不要删除已在战斗标签中出现的人物；缺失头像或立绘可以留空，前端会使用默认立绘。'
        ].join('\n')
      },
      {
        role: 'user',
        content: JSON.stringify({
          tag: sourcePayload,
          state,
          recentText: getRecentBattleStoryContext(3),
          variables: getBattleVariableReferenceSnapshot(),
          missingActors: getBattlePlaceholderActors(state),
          player: createPlayerBattleActor()
        }, null, 2)
      }
    ], settings.initializationApiPresetId)

    const text = typeof response === 'string' ? response : (response?.content || '')
    const initializedPayload = parseBattleJson(text)

    if (initializedPayload) {
      const currentLog = normalizeBattleLog(activeBattleState.value?.log)
      const initLog = normalizeBattleLog(initializedPayload.log || initializedPayload.logs || initializedPayload.l)
      activeBattleState.value = normalizeBattleState({
        ...initializedPayload,
        log: initLog.length ? [...currentLog, ...initLog] : currentLog
      }, activeBattleState.value)
      syncBattleStateToVariables(activeBattleState.value, {
        source: 'initialization',
        currentAction: '进入战斗',
        log: false
      })
      const summary = buildBattleInitializationSummary(activeBattleState.value, initLog)
      battleInitializationStatus.value = {
        id: `${battleKey}:complete:${Date.now()}`,
        phase: 'complete',
        title: '初始化完成',
        text: '本场战斗数据已完成校准。',
        items: summary.items,
        notes: summary.notes
      }
      appendBattleLog([{
        tone: 'info',
        text: `战斗初始化完成：${summary.items.join('，')}。`
      }])
      await maybeSummarizeEndedBattle(activeBattleState.value)
      await saveGameState({ immediate: true })
    } else {
      const fallbackText = stripBattleTags(text) || '初始化完成，但 AI 未返回结构化战斗数据。'
      appendBattleLog([{ tone: 'info', text: fallbackText }])
      syncBattleStateToVariables(activeBattleState.value, {
        source: 'initialization',
        currentAction: '进入战斗',
        log: false
      })
      battleInitializationStatus.value = {
        id: `${battleKey}:complete:${Date.now()}`,
        phase: 'complete',
        title: '初始化完成',
        text: fallbackText,
        items: buildBattleInitializationSummary(activeBattleState.value).items
      }
    }
  } catch (error) {
    notifyBattleApiError('初始化', error)
    const errorText = `战斗初始化失败：${error?.message || '未知错误'}`
    appendBattleLog([{ tone: 'damage', text: errorText }])
    battleInitializationStatus.value = {
      id: `${battleKey}:error:${Date.now()}`,
      phase: 'error',
      title: '初始化失败',
      text: errorText,
      items: ['已保留当前战斗数据，可检查 API 配置后重试。']
    }
  } finally {
    battleInitializationBusy.value = false
  }
}

function normalizeBattleSystemSettings(value = {}) {
  const limit = Number(value?.actionConcurrencyLimit ?? value?.concurrencyLimit ?? 2)
  return {
    initializationApiPresetId: String(
      value?.initializationApiPresetId ??
      value?.initApiPresetId ??
      value?.initializeApiPresetId ??
      value?.battleInitApiPresetId ??
      ''
    ).trim(),
    actionApiPresetId: String(value?.actionApiPresetId ?? value?.actionPresetId ?? '').trim(),
    settlementApiPresetId: String(value?.settlementApiPresetId ?? value?.settlementPresetId ?? '').trim(),
    actionConcurrencyLimit: Math.min(12, Math.max(1, Number.isFinite(limit) ? Math.floor(limit) : 2)),
    actionPrompt: String(value?.actionPrompt || value?.actionInstruction || DEFAULT_BATTLE_ACTION_PROMPT).trim() || DEFAULT_BATTLE_ACTION_PROMPT,
    settlementPrompt: String(value?.settlementPrompt || value?.settlementInstruction || DEFAULT_BATTLE_SETTLEMENT_PROMPT).trim() || DEFAULT_BATTLE_SETTLEMENT_PROMPT
  }
}

function handleBattleSettingsChange(settings) {
  battleSettings.value = normalizeBattleSystemSettings(settings)
}

function handleBattleInitializationStatusDismiss(id = '') {
  const currentId = String(battleInitializationStatus.value?.id || '')
  if (!id || String(id) === currentId) {
    battleInitializationStatus.value = null
    saveGameState({ immediate: true })
  }
}

function openBattleInitModal(payload = {}, meta = {}) {
  if (!isBattleSystemEnabled()) return
  battleInitializationStatus.value = null
  pendingBattlePayload.value = cloneBattleSerializable(payload, payload)
  activeBattleSourceMeta.value = {
    registryKey: String(meta.registryKey || '').trim(),
    source: String(meta.source || '').trim(),
    messageId: meta.messageId ?? null
  }
  battleInitPresetId.value = battleSettings.value.initializationApiPresetId || ''
  showBattleInitModal.value = true
}

function closeBattleInitModal() {
  if (battleInitializationBusy.value) return
  showBattleInitModal.value = false
  pendingBattlePayload.value = null
  if (!activeBattleState.value) activeBattleSourceMeta.value = null
}

async function confirmStartBattle() {
  if (!pendingBattlePayload.value || battleInitializationBusy.value) return
  const payload = cloneBattleSerializable(pendingBattlePayload.value, pendingBattlePayload.value)
  battleSettings.value = normalizeBattleSystemSettings({
    ...battleSettings.value,
    initializationApiPresetId: battleInitPresetId.value
  })
  showBattleInitModal.value = false
  activeBattleSourcePayload.value = cloneBattleSerializable(payload, payload)
  captureBattlePreInitializationVariables()
  activeBattleState.value = normalizeBattleState(payload, activeBattleState.value)
  await initializeBattleStateFromAi(payload, { force: true })
  showBattleInitModal.value = false
  pendingBattlePayload.value = null
}

async function handleBattleReinitialize(settings = null) {
  if (battleInitializationBusy.value) return
  const sourcePayload = cloneBattleSerializable(activeBattleSourcePayload.value || activeBattleState.value, activeBattleState.value)
  if (!sourcePayload) return
  if (settings) battleSettings.value = normalizeBattleSystemSettings(settings)
  const battleKey = `${activeBattleState.value?.battleId || sourcePayload?.battleId || sourcePayload?.bid || 'battle'}:init`
  initializedBattleKeys.delete(battleKey)
  battleProcessingStatus.value = null
  clearBattleSpeechBubbles()
  battleInitializationStatus.value = null
  const didRestoreVariables = restoreBattlePreInitializationVariables()
  activeBattleState.value = normalizeBattleState(sourcePayload, null)
  appendBattleLog([{
    tone: 'info',
    text: didRestoreVariables
      ? '战斗系统：已回滚上次初始化写入的变量，准备重新初始化。'
      : '战斗系统：已重置当前战斗，准备重新初始化。'
  }])
  await initializeBattleStateFromAi(sourcePayload, { force: true })
}

function createBattleApiConfig(presetId = '') {
  const baseConfig = presetId ? getApiConfig(presetId) : store.currentApiConfig
  return {
    ...baseConfig,
    stream: false,
    skipPromptBuild: true,
    max_tokens: Math.max(1200, Number(baseConfig?.max_tokens) || 0),
    temperature: 0.35
  }
}

function normalizeBattleAiMessages(messages = []) {
  const systemParts = []
  const userParts = []

  for (const item of Array.isArray(messages) ? messages : []) {
    const rawRole = String(item?.role || 'user').toLowerCase()
    const content = String(item?.content ?? '').trim()
    if (!content) continue

    if (rawRole === 'system') {
      systemParts.push(content)
    } else if (rawRole === 'assistant') {
      userParts.push(`【历史助手】\n${content}`)
    } else {
      userParts.push(content)
    }
  }

  const normalized = []
  if (systemParts.length) {
    normalized.push({ role: 'system', content: systemParts.join('\n\n') })
  }
  normalized.push({
    role: 'user',
    content: userParts.join('\n\n') || '请根据系统指令继续。'
  })
  return normalized
}

function isEmptyBattleAiResponseError(error) {
  return /API 返回内容为空|choices\s*[:=]?\s*\[\]/i.test(String(error?.message || ''))
}

function sanitizeBattleApiConfigForConsole(config = {}) {
  if (!config || typeof config !== 'object') return {}
  return {
    provider: config.provider || '',
    url: config.url || '',
    useProxy: config.useProxy === true,
    proxyUrl: config.proxyUrl || '',
    model: config.model || '',
    stream: config.stream === true,
    skipPromptBuild: config.skipPromptBuild === true,
    max_tokens: config.max_tokens,
    context_size: config.context_size,
    temperature: config.temperature,
    top_p: config.top_p,
    keyConfigured: Boolean(config.key),
    proxyPasswordConfigured: Boolean(config.proxyPassword)
  }
}

function summarizeBattleAiMessagesForConsole(messages = []) {
  return (Array.isArray(messages) ? messages : []).map((message, index) => {
    const content = String(message?.content ?? '')
    return {
      index,
      role: message?.role || 'user',
      length: content.length,
      preview: content.slice(0, 500)
    }
  })
}

async function requestBattleAi(messages, presetId = '') {
  const config = createBattleApiConfig(presetId)
  const normalizedMessages = normalizeBattleAiMessages(messages)
  try {
    return await callAI(config, normalizedMessages, null, null)
  } catch (error) {
    if (!isEmptyBattleAiResponseError(error)) throw error
    const retryMessages = normalizedMessages.map((message, index) => (
      index === normalizedMessages.length - 1
        ? {
            ...message,
            content: `${message.content}\n\n【强制要求】上一次兼容接口返回 choices=[]。这次必须输出非空文本；若无法推演，请输出 <xd> 包裹的最小合法 JSON。`
          }
        : message
    ))
    try {
      return await callAI({ ...config, stream: false, temperature: 0.2 }, retryMessages, null, null)
    } catch (retryError) {
      if (isEmptyBattleAiResponseError(retryError)) return ''
      throw retryError
    }
  }
}

function extractBattleSettlementState(text = '') {
  const tagPayload = extractBattleTagPayloads(text).at(-1)
  if (tagPayload) return tagPayload
  return parseBattleJson(text)
}

function readSettlementValue(source = {}, keys = []) {
  for (const key of keys) {
    if (source?.[key] !== undefined && source?.[key] !== null && source?.[key] !== '') {
      return source[key]
    }
  }
  return undefined
}

function toFiniteSettlementNumber(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function clampBattleResource(value, maxValue) {
  const max = Math.max(0, Number(maxValue) || 0)
  const number = Number(value)
  if (!Number.isFinite(number)) return 0
  return Math.max(0, Math.min(max, Math.floor(number)))
}

function normalizeBattleAliasList(values = []) {
  return Array.from(new Set(
    values
      .map(value => normalizeBattleLookupKey(value))
      .filter(Boolean)
  ))
}

function getPlayerBattleAliases() {
  const player = playerData.value || {}
  const state = activeBattleState.value || {}
  return normalizeBattleAliasList([
    'player',
    'user',
    '玩家',
    '主角',
    '我',
    state.playerId,
    player.id,
    player.i,
    player.name,
    player.n,
    player.姓名,
    player.名称,
    props.characterData?.id,
    props.characterData?.name,
    props.characterData?.姓名
  ])
}

function getBattleActorAliases(actor = {}) {
  const aliases = normalizeBattleAliasList([
    actor.id,
    actor.i,
    actor.pid,
    actor.playerId,
    actor.characterId,
    actor.npcId,
    actor.name,
    actor.n,
    actor.actorName,
    actor.姓名,
    actor.名称,
    actor.人物名
  ])
  const playerAliases = getPlayerBattleAliases()
  const isPlayerActor = aliases.some(alias => playerAliases.includes(alias))
  return isPlayerActor ? normalizeBattleAliasList([...aliases, ...playerAliases]) : aliases
}

function getSettlementChangeAliases(change = {}) {
  return normalizeBattleAliasList([
    readSettlementValue(change, ['tid', 'targetId', 'targetID', 'target', 'to', 'id', 'i', 'actorId', 'aid', 'pid', 'playerId', 'uid', 'userId', '角色ID', '目标ID']),
    readSettlementValue(change, ['tn', 'targetName', 'target_name', 'targetN', 'name', 'n', 'actorName', 'an', 'playerName', 'userName', '角色名', '目标名', '姓名', '名称'])
  ])
}

function getSettlementChangeList(payload = {}) {
  const raw = readSettlementValue(payload, [
    'chg',
    'changes',
    'change',
    'effects',
    'eff',
    'results',
    'rs',
    'settlements',
    '结算变化',
    '变化',
    '效果'
  ])
  if (Array.isArray(raw)) return raw.filter(item => item && typeof item === 'object')
  if (raw && typeof raw === 'object') {
    return Object.entries(raw).map(([id, item]) => (
      item && typeof item === 'object'
        ? { tid: id, ...item }
        : { tid: id, x: String(item || '') }
    ))
  }
  return []
}

function actorMatchesSettlementChange(actor = {}, change = {}) {
  const actorAliases = getBattleActorAliases(actor)
  const changeAliases = getSettlementChangeAliases(change)
  return actorAliases.some(alias => changeAliases.includes(alias))
}

function settlementChangeHasAbsoluteValue(change = {}) {
  return readSettlementValue(change, ['h', 'hp', 'afterHp', 'newHp', '生命', '血量']) !== undefined ||
    readSettlementValue(change, ['m', 'mp', 'afterMp', 'newMp', '魔力', '法力']) !== undefined ||
    readSettlementValue(change, ['mhp', 'maxHp', 'hpMax', '生命上限']) !== undefined ||
    readSettlementValue(change, ['mmp', 'maxMp', 'mpMax', '魔力上限']) !== undefined ||
    readSettlementValue(change, ['st', 'statuses', 'status', '状态']) !== undefined
}

function settlementChangeHasHpDelta(change = {}) {
  return readSettlementValue(change, ['dh', 'dhp', 'hpDelta', 'deltaHp', '生命变化', '血量变化']) !== undefined ||
    readSettlementValue(change, ['dmg', 'damage', 'hurt', 'loss', '伤害', '扣血']) !== undefined ||
    readSettlementValue(change, ['heal', 'healing', 'recover', '治疗', '恢复']) !== undefined
}

function settlementChangeHasMpDelta(change = {}) {
  return readSettlementValue(change, ['dm', 'dmp', 'mpDelta', 'deltaMp', '魔力变化', '法力变化']) !== undefined
}

function findPreviousSettlementActor(actor = {}, previousState = activeBattleState.value) {
  const actors = [
    ...(Array.isArray(previousState?.allies) ? previousState.allies : []),
    ...(Array.isArray(previousState?.enemies) ? previousState.enemies : [])
  ]
  return actors.find(previous => (
    actorMatchesSettlementChange(actor, { tid: previous.id, tn: previous.name, id: previous.id, n: previous.name }) ||
    actorMatchesSettlementChange(previous, { tid: actor.id, tn: actor.name, id: actor.id, n: actor.name })
  )) || null
}

function shouldApplySettlementChangeToActor(actor = {}, change = {}, previousActor = null, hasActorLists = false) {
  if (!hasActorLists) return true
  if (settlementChangeHasAbsoluteValue(change)) return true
  const hasHpDelta = settlementChangeHasHpDelta(change)
  const hasMpDelta = settlementChangeHasMpDelta(change)
  if (!hasHpDelta && !hasMpDelta) return false
  if (!previousActor) return true
  const hpUnchanged = hasHpDelta && Number(actor.hp ?? actor.h ?? 0) === Number(previousActor.hp ?? previousActor.h ?? 0)
  const mpUnchanged = hasMpDelta && Number(actor.mp ?? actor.m ?? 0) === Number(previousActor.mp ?? previousActor.m ?? 0)
  return hpUnchanged || mpUnchanged
}

function applySettlementChangesToActor(actor = {}, changes = []) {
  const matchingChanges = changes.filter(change => actorMatchesSettlementChange(actor, change))
  if (!matchingChanges.length) return actor

  const next = { ...actor }
  for (const change of matchingChanges) {
    const nextMaxHp = toFiniteSettlementNumber(readSettlementValue(change, ['mhp', 'maxHp', 'hpMax', '生命上限']))
    if (nextMaxHp !== null) next.maxHp = Math.max(1, Math.floor(nextMaxHp))
    const nextMaxMp = toFiniteSettlementNumber(readSettlementValue(change, ['mmp', 'maxMp', 'mpMax', '魔力上限']))
    if (nextMaxMp !== null) next.maxMp = Math.max(0, Math.floor(nextMaxMp))

    const hpAbsolute = toFiniteSettlementNumber(readSettlementValue(change, ['h', 'hp', 'afterHp', 'newHp', '生命', '血量']))
    const hpDelta = toFiniteSettlementNumber(readSettlementValue(change, ['dh', 'dhp', 'hpDelta', 'deltaHp', '生命变化', '血量变化']))
    const damage = toFiniteSettlementNumber(readSettlementValue(change, ['dmg', 'damage', 'hurt', 'loss', '伤害', '扣血']))
    const heal = toFiniteSettlementNumber(readSettlementValue(change, ['heal', 'healing', 'recover', '治疗', '恢复']))
    if (hpAbsolute !== null) {
      next.hp = clampBattleResource(hpAbsolute, next.maxHp || actor.maxHp || 0)
    } else {
      let hp = Number(next.hp ?? actor.hp ?? next.maxHp ?? 0)
      if (hpDelta !== null) hp += hpDelta
      if (damage !== null) hp -= Math.abs(damage)
      if (heal !== null) hp += Math.abs(heal)
      next.hp = clampBattleResource(hp, next.maxHp || actor.maxHp || 0)
    }

    const mpAbsolute = toFiniteSettlementNumber(readSettlementValue(change, ['m', 'mp', 'afterMp', 'newMp', '魔力', '法力']))
    const mpDelta = toFiniteSettlementNumber(readSettlementValue(change, ['dm', 'dmp', 'mpDelta', 'deltaMp', '魔力变化', '法力变化']))
    if (mpAbsolute !== null) {
      next.mp = clampBattleResource(mpAbsolute, next.maxMp || actor.maxMp || 0)
    } else if (mpDelta !== null) {
      next.mp = clampBattleResource(Number(next.mp ?? actor.mp ?? 0) + mpDelta, next.maxMp || actor.maxMp || 0)
    }

    const statuses = readSettlementValue(change, ['st', 'statuses', 'status', '状态'])
    if (Array.isArray(statuses)) next.statuses = statuses
  }

  return next
}

function deriveSettlementChangesFromLogs(logs = [], state = activeBattleState.value) {
  const actors = [
    ...(Array.isArray(state?.allies) ? state.allies : []),
    ...(Array.isArray(state?.enemies) ? state.enemies : [])
  ]
  if (!actors.length) return []

  const changes = []
  for (const log of normalizeBattleLog(logs)) {
    const text = String(log.text || '')
    if (!text) continue
    const damageMatch = text.match(/(?:受到|承受|损失|扣除|减少|造成)\s*(\d+)\s*点?(?:伤害|生命|血量|HP|hp)?/)
    const healMatch = text.match(/(?:恢复|回复|治疗)\s*(\d+)\s*点?(?:生命|血量|HP|hp)?/)
    if (!damageMatch && !healMatch) continue
    const actor = actors.find(item => item?.name && text.includes(item.name))
    if (!actor) continue
    changes.push({
      tid: actor.id,
      tn: actor.name,
      dh: damageMatch ? -Math.abs(Number(damageMatch[1]) || 0) : Math.abs(Number(healMatch?.[1]) || 0),
      x: text
    })
  }
  return changes
}

function settlementPayloadHasActorLists(payload = {}) {
  return normalizeBattleList(readBattlePayloadList(payload, ['allies', 'ally', 'a', '我方', '我方人员', '战斗方'])).length > 0 ||
    normalizeBattleList(readBattlePayloadList(payload, ['enemies', 'enemy', 'e', '敌方', '敌对方', '敌方人员'])).length > 0
}

function applyBattleSettlementPayload(settlementPayload = {}) {
  const settlementLog = normalizeBattleLog(settlementPayload.log || settlementPayload.logs || settlementPayload.l || settlementPayload.日志)
  const previousLog = normalizeBattleLog(activeBattleState.value?.log)
  const previousState = activeBattleState.value
  const hasActorLists = settlementPayloadHasActorLists(settlementPayload)
  const explicitChanges = getSettlementChangeList(settlementPayload)
  const derivedChanges = explicitChanges.length ? [] : deriveSettlementChangesFromLogs(settlementLog, activeBattleState.value)
  const allChanges = [...explicitChanges, ...derivedChanges]

  const nextState = normalizeBattleState({
    ...settlementPayload,
    log: [...previousLog, ...settlementLog]
  }, activeBattleState.value)

  if (!allChanges.length) return nextState
  const applyActorChanges = (actor) => {
    const previousActor = findPreviousSettlementActor(actor, previousState)
    const changes = allChanges.filter(change => (
      actorMatchesSettlementChange(actor, change) &&
      shouldApplySettlementChangeToActor(actor, change, previousActor, hasActorLists)
    ))
    return changes.length ? applySettlementChangesToActor(actor, changes) : actor
  }

  return {
    ...nextState,
    allies: Array.isArray(nextState.allies)
      ? nextState.allies.map(applyActorChanges)
      : [],
    enemies: Array.isArray(nextState.enemies)
      ? nextState.enemies.map(applyActorChanges)
      : []
  }
}

function normalizeBattlePhaseName(phase = '') {
  const value = String(phase || '').trim().toLowerCase()
  if (value.includes('player') || value.includes('我方') || value.includes('玩家')) return 'player'
  if (value.includes('enemy') || value.includes('敌')) return 'enemy'
  if (value.includes('settle') || value.includes('结算')) return 'settlement'
  return value
}

function applyBattleActionPointRecovery(nextState = {}, action = {}, remainingActionPoints = 0) {
  if (!nextState || typeof nextState !== 'object') return nextState
  const phase = normalizeBattlePhaseName(nextState.phase || nextState.ph)
  if (phase && phase !== 'player') return nextState
  const maxActionPoints = Math.min(6, Math.max(1, Number(nextState.actionPointMax ?? nextState.apMax ?? activeBattleState.value?.actionPointMax ?? 6) || 6))
  const base = Math.max(0, Number(remainingActionPoints) || 0)
  const recovery = action?.noAction ? 2 : 1
  const expectedActionPoints = Math.min(maxActionPoints, base + recovery)
  const currentActionPoints = Math.max(0, Number(nextState.actionPoints ?? nextState.ap ?? 0) || 0)
  return {
    ...nextState,
    actionPoints: Math.max(currentActionPoints, expectedActionPoints),
    actionPointMax: maxActionPoints
  }
}

function applyBattlePlayerManaDelta(state = {}, delta = 0) {
  if (!state || typeof state !== 'object' || !Number.isFinite(Number(delta)) || Number(delta) === 0) return state
  const allies = Array.isArray(state.allies) ? [...state.allies] : []
  const playerIndex = getBattlePlayerActorIndex(state)
  if (playerIndex < 0 || !allies[playerIndex]) return state
  const updateActor = (actor = {}) => {
    const maxMp = Math.max(0, Number(actor.maxMp ?? actor.mmp ?? actor.mpMax ?? 0) || 0)
    const currentMp = Math.max(0, Number(actor.mp ?? actor.m ?? 0) || 0)
    const mpCap = maxMp || (Number(delta) > 0 ? currentMp + Number(delta) : currentMp)
    const nextMp = clampBattleResource(currentMp + Number(delta), mpCap)
    return { ...actor, mp: nextMp, m: nextMp, maxMp, mmp: maxMp }
  }

  allies[playerIndex] = updateActor(allies[playerIndex])
  return { ...state, allies }
}

function getBattlePlayerActorIndex(state = activeBattleState.value) {
  const allies = Array.isArray(state?.allies) ? state.allies : []
  if (!allies.length) return -1
  const player = playerData.value || {}
  const idAliases = normalizeBattleAliasList([
    state?.playerId,
    player.id,
    player.i,
    props.characterData?.id
  ])
  const nameAliases = normalizeBattleAliasList([
    player.name,
    player.n,
    player.姓名,
    player.名称,
    props.characterData?.name,
    props.characterData?.姓名
  ])
  let index = allies.findIndex(actor => {
    const actorIds = normalizeBattleAliasList([
      actor?.id,
      actor?.i,
      actor?.pid,
      actor?.playerId,
      actor?.characterId
    ])
    return actorIds.some(alias => idAliases.includes(alias))
  })
  if (index >= 0) return index
  index = allies.findIndex(actor => {
    const actorNames = normalizeBattleAliasList([
      actor?.name,
      actor?.n,
      actor?.actorName,
      actor?.姓名,
      actor?.名称,
      actor?.人物名
    ])
    return actorNames.some(alias => nameAliases.includes(alias))
  })
  return index >= 0 ? index : 0
}

function getBattlePlayerActorFromState(state = activeBattleState.value) {
  const allies = Array.isArray(state?.allies) ? state.allies : []
  if (!allies.length) return null
  const playerIndex = getBattlePlayerActorIndex(state)
  return playerIndex >= 0 ? allies[playerIndex] : allies[0] || null
}

function updateBattlePlayerManaWithLimit(state = {}, limitValue = 0, mode = 'min') {
  if (!state || typeof state !== 'object') return state
  const targetValue = Number(limitValue)
  if (!Number.isFinite(targetValue)) return state
  const allies = Array.isArray(state.allies) ? [...state.allies] : []
  const playerIndex = getBattlePlayerActorIndex(state)
  if (playerIndex < 0 || !allies[playerIndex]) return state
  const updateActor = (actor = {}) => {
    const maxMp = Math.max(0, Number(actor.maxMp ?? actor.mmp ?? actor.mpMax ?? 0) || 0)
    const currentMp = Math.max(0, Number(actor.mp ?? actor.m ?? 0) || 0)
    const cap = maxMp || Math.max(currentMp, targetValue)
    const limited = mode === 'max' ? Math.min(currentMp, targetValue) : Math.max(currentMp, targetValue)
    const nextMp = clampBattleResource(limited, cap)
    return { ...actor, mp: nextMp, m: nextMp, maxMp, mmp: maxMp }
  }

  allies[playerIndex] = updateActor(allies[playerIndex])
  return { ...state, allies }
}

function recoverBattlePlayerMana(nextState = {}, action = {}) {
  if (!action?.noAction) return nextState
  const previousActor = getBattlePlayerActorFromState(activeBattleState.value)
  const previousMp = Math.max(0, Number(previousActor?.mp ?? previousActor?.m ?? 0) || 0)
  const maxMp = Math.max(0, Number(previousActor?.maxMp ?? previousActor?.mmp ?? previousActor?.mpMax ?? 0) || 0)
  const minimumMp = maxMp ? Math.min(maxMp, previousMp + 20) : previousMp + 20
  return updateBattlePlayerManaWithLimit(nextState, minimumMp, 'min')
}

function capBattlePlayerManaAfterSpend(nextState = {}, action = {}) {
  if (action?.noAction) return nextState
  const currentActor = getBattlePlayerActorFromState(activeBattleState.value)
  if (!currentActor) return nextState
  const currentMp = Math.max(0, Number(currentActor.mp ?? currentActor.m ?? 0) || 0)
  return updateBattlePlayerManaWithLimit(nextState, currentMp, 'max')
}

function getBattleActionActors(playerAction = {}) {
  const state = activeBattleState.value || {}
  const playerId = String(state.playerId || playerAction?.actorId || playerData.value?.id || 'player')
  const normalizeActor = (raw, index, side) => ({
    id: String(raw?.id ?? raw?.name ?? raw?.名称 ?? `${side}-${index}`),
    name: String(raw?.name ?? raw?.名称 ?? (side === 'enemy' ? `敌人${index + 1}` : `队友${index + 1}`)),
    side,
    hp: raw?.hp ?? raw?.生命 ?? null,
    maxHp: raw?.maxHp ?? raw?.生命上限 ?? null,
    mp: raw?.mp ?? raw?.魔力 ?? null,
    maxMp: raw?.maxMp ?? raw?.魔力上限 ?? null,
    statuses: raw?.statuses || raw?.状态 || raw?.buffs || []
  })

  const allies = Array.isArray(state.allies) ? state.allies.map((item, index) => normalizeActor(item, index, 'ally')) : []
  const enemies = Array.isArray(state.enemies) ? state.enemies.map((item, index) => normalizeActor(item, index, 'enemy')) : []
  return [...allies, ...enemies].filter(actor => actor.id !== playerId && readBattleActorHp(actor) > 0)
}

async function runWithConcurrency(items, limit, worker) {
  const safeItems = Array.isArray(items) ? items : []
  const results = new Array(safeItems.length)
  let cursor = 0
  const workerCount = Math.min(Math.max(1, limit), safeItems.length)

  await Promise.all(Array.from({ length: workerCount }, async () => {
    while (cursor < safeItems.length) {
      const index = cursor
      cursor += 1
      results[index] = await worker(safeItems[index], index)
    }
  }))

  return results
}

function readBattleActionValue(source = {}, keys = [], fallback = '') {
  for (const key of keys) {
    const value = source?.[key]
    if (value !== undefined && value !== null && value !== '') return value
  }
  return fallback
}

function cleanBattleSpeechText(value = '') {
  const text = String(value || '').trim()
  if (!text) return ''
  return text
    .split(/\n+/)
    .map(line => line.trim())
    .filter(line => line && !/^(动作|行为|行动|act|move|movement|description|x)\s*[:：]/i.test(line))
    .join('\n')
    .trim()
}

function normalizeBattleActionPayload(rawAction = {}, fallbackActor = {}) {
  const source = rawAction && typeof rawAction === 'object' ? rawAction : {}
  const speech = cleanBattleSpeechText(readBattleActionValue(source, ['speech', 'say', 'lang', '语言', '台词'], ''))
  const movement = String(readBattleActionValue(source, ['movement', 'act', 'move', '动作', '行为'], '')).trim()
  const innerThoughts = String(readBattleActionValue(source, ['innerThoughts', 'thoughts', 'th', '内心想法', '内心话'], '')).trim()
  const description = String(readBattleActionValue(source, ['description', 'x', 'text', '描述'], '')).trim()
  const actorName = String(readBattleActionValue(source, ['actorName', 'an', '角色名'], fallbackActor.name || '')).trim()
  const targetName = String(readBattleActionValue(source, ['targetName', 'tn', '目标名'], '')).trim()
  const skillName = String(readBattleActionValue(source, ['skillName', 'sk', 'skill', '技能'], '行动')).trim()

  return {
    ...source,
    actorId: String(readBattleActionValue(source, ['actorId', 'aid', 'a', '角色ID'], fallbackActor.id || '')).trim(),
    actorName,
    targetId: String(readBattleActionValue(source, ['targetId', 'tid', 't', '目标ID'], '')).trim(),
    targetName,
    skillName,
    speech,
    movement,
    innerThoughts,
    description: description || [speech, movement].filter(Boolean).join('；') || `${actorName || fallbackActor.name || '角色'} 使用 ${skillName}`,
    side: source.side || fallbackActor.side || ''
  }
}

async function requestSingleBattleActorAction(actor, playerAction, settings, historyActions = [], options = {}) {
  if (options.showStatus !== false) {
    setBattleProcessingStatus({
      phase: 'action',
      actorId: actor.id,
      actorName: actor.name,
      text: `正在等待「${actor.name}」行动...`
    })
  }
  const actionPromptTemplate = String(settings.actionPrompt || DEFAULT_BATTLE_ACTION_PROMPT).trim() || DEFAULT_BATTLE_ACTION_PROMPT
  const actionVariableSnapshot = getBattleVariableReferenceSnapshot()
  const actionPromptPayload = {
    state: activeBattleState.value || {},
    战斗状态: activeBattleState.value || {},
    variables: actionVariableSnapshot,
    变量快照: actionVariableSnapshot,
    变量信息: actionVariableSnapshot,
    playerActions: playerAction?.actions || [playerAction],
    玩家行动: playerAction?.actions || [playerAction],
    historyActions,
    历史行动: historyActions,
    actorState: actor,
    行动者: actor,
    instruction: '请只为 actorState 这个角色决定本轮行动，必须参考 historyActions，避免重复目标和不合理行动。',
    额外指令: '请只为 actorState 这个角色决定本轮行动，必须参考 historyActions，避免重复目标和不合理行动。'
  }
  const response = await requestBattleAi([
    {
      role: 'system',
      content: [
        '你是战斗行动分配器，只能为 user.actorState 生成一个行动。',
        '输出必须是 <xd> 包裹的单个合法 JSON 对象，禁止 Markdown、代码块、解释和 <battle> 标签。',
        '必须包含 a 对象；a.aid/a.an 必须对应 actorState；a.act 和 a.x 不能为空。',
        '不要在行动阶段结算 HP/MP/状态，不要输出伤害数字；只写角色意图、台词、内心想法和可见动作。',
        '若不确定技能，返回 sk="普通行动" 并写一个合理的观察/防御/移动动作，不能返回空内容。'
      ].join('\n')
    },
    {
      role: 'system',
      content: renderBattlePromptTemplate(actionPromptTemplate, actionPromptPayload)
    },
    {
      role: 'user',
      content: '请严格根据上方提示词中已经展开的宏变量生成本次行动，只输出 <xd>...</xd>。'
    }
  ], settings.actionApiPresetId)

  const text = typeof response === 'string' ? response : (response?.content || '')
  const payload = parseBattleJson(text) || {}
  const rawAction = payload.a || payload.action || (Array.isArray(payload.as) ? payload.as[0] : null) || (Array.isArray(payload.actions) ? payload.actions[0] : null)
  if (!rawAction || typeof rawAction !== 'object') {
    throw new Error(`AI 未返回「${actor.name}」的有效行动 JSON`)
  }
  const action = normalizeBattleActionPayload(rawAction, actor)
  if (action.speech) {
    showBattleSpeech(action.actorName || actor.name, action.speech, action.movement || action.description)
  }
  syncBattleActionToVariables(action)
  const logs = normalizeBattleLog(payload.l || payload.log)
  appendBattleLog(logs.length ? logs : [{
    tone: actor.side === 'enemy' ? 'enemy' : 'ally',
    text: action.description || `${actor.name} 执行了行动。`
  }])

  return {
    ...action,
    actorId: action.actorId || actor.id,
    actorName: action.actorName || actor.name,
    side: action.side || actor.side
  }
}

async function requestOtherBattleActions(playerAction, settings) {
  const actors = getBattleActionActors(playerAction)
  if (!actors.length) return []

  const results = []
  const concurrencyLimit = Math.min(
    actors.length,
    Math.max(1, Math.floor(Number(settings?.actionConcurrencyLimit) || 1))
  )

  for (let index = 0; index < actors.length; index += concurrencyLimit) {
    const batch = actors.slice(index, index + concurrencyLimit)
    setBattleProcessingStatus(batch.map(actor => ({
      phase: 'action',
      actorId: actor.id,
      actorName: actor.name,
      text: `正在等待「${actor.name}」行动...`
    })))
    const batchHistory = [...results]
    const batchResults = await Promise.all(batch.map(async actor => {
      try {
        return await requestSingleBattleActorAction(actor, playerAction, settings, batchHistory, { showStatus: false })
      } catch (error) {
        notifyBattleApiError(`${actor.name} 行动`, error)
        appendBattleLog([{
          tone: actor.side === 'enemy' ? 'enemy' : 'ally',
          text: `${actor.name} 行动分配失败：${error?.message || '未知错误'}`
        }])
        return normalizeBattleActionPayload({
          aid: actor.id,
          an: actor.name,
          act: '暂时观望',
          x: `${actor.name} 行动分配失败，暂时观望。`
        }, actor)
      }
    }))
    batchResults.filter(Boolean).forEach(nextAction => results.push(nextAction))
  }
  setBattleProcessingStatus(null)
  return results.filter(Boolean)
}

async function handleBattleActionSubmit(action) {
  if (!activeBattleState.value || battleActionBusy.value || battleInitializationBusy.value) return
  if (getBattleEndReason(activeBattleState.value)) {
    await maybeSummarizeEndedBattle(activeBattleState.value)
    return
  }
  battleActionBusy.value = true
  const settings = normalizeBattleSystemSettings(action?.settings || battleSettings.value)
  battleSettings.value = settings
  const noActionActor = activeBattleState.value?.allies?.find(actor => String(actor?.id || '') === String(activeBattleState.value?.playerId || 'player')) || activeBattleState.value?.allies?.[0] || {}
  const playerActions = action?.noAction
    ? [{
        actorId: noActionActor.id || activeBattleState.value?.playerId || 'player',
        actorName: noActionActor.name || playerData.value?.name || playerData.value?.姓名 || '玩家',
        targetId: '',
        targetName: '战场',
        skillName: '无行动',
        speech: action?.playerNote || '',
        movement: '等待行动点恢复',
        cost: 0,
        description: action?.actionText || '等待行动点恢复',
        isNoAction: true
      }]
    : Array.isArray(action?.actions) && action.actions.length
    ? action.actions
    : [action].filter(Boolean)
  const spentActionPoints = Math.min(
    Number(activeBattleState.value?.actionPointMax) || 6,
    Number(action?.cost) || playerActions.reduce((sum, item) => sum + (Number(item?.cost) || 0), 0)
  )
  const spentMana = Math.max(
    0,
    Number(action?.manaCost) || playerActions.reduce((sum, item) => sum + ((Number(item?.manaCost) || ((Number(item?.cost) || 0) * 10))), 0)
  )
  const remainingActionPoints = Math.max(
    0,
    Number.isFinite(Number(action?.remainingActionPoints))
      ? Number(action.remainingActionPoints)
      : (Number(activeBattleState.value?.actionPoints) || 0) - spentActionPoints
  )
  activeBattleState.value = applyBattlePlayerManaDelta({
    ...activeBattleState.value,
    actionPoints: remainingActionPoints,
    phase: 'enemy'
  }, -spentMana)
  syncBattleStateToVariables(activeBattleState.value, {
    source: 'player-action',
    currentAction: playerActions.map(item => item?.description || item?.movement || item?.skillName).filter(Boolean).join('；') || '执行战斗行动',
    log: false
  })
  appendBattleLog(playerActions.map(item => ({
    tone: 'player',
    text: `玩家行动：${item?.actorName || '玩家'} 对 ${item?.targetName || item?.target?.name || '目标'} 使用 ${item?.skillName || item?.skill?.name || '行动'}`
  })))
  playerActions.forEach(item => syncBattleActionToVariables({
    ...item,
    side: 'ally',
    speech: action?.playerNote || item?.speech || '',
    innerThoughts: item?.innerThoughts || ''
  }))
  if (action?.playerNote) {
    appendBattleLog([{ tone: 'info', text: `玩家补充：${action.playerNote}` }])
  }

  try {
    setBattleProcessingStatus({
      phase: 'action',
      text: '正在推演其他角色行动...'
    })
    const otherActions = await requestOtherBattleActions({ ...action, actions: playerActions }, settings)
    const roundActions = [
      ...playerActions.map(item => ({
        actorId: item?.actorId || activeBattleState.value?.playerId || 'player',
        actorName: item?.actorName || playerData.value?.name || playerData.value?.姓名 || '玩家',
        targetId: item?.targetId || item?.target?.id || '',
        targetName: item?.targetName || item?.target?.name || item?.target?.名称 || '',
        skillName: item?.skillName || item?.skill?.name || '行动',
        speech: action?.playerNote || '',
        movement: `${item?.actorName || '玩家'} 对 ${item?.targetName || item?.target?.name || item?.target?.名称 || '目标'} 使用 ${item?.skillName || item?.skill?.name || '行动'}`,
        cost: item?.cost || 1,
        description: item?.description || item?.text || `${item?.skillName || item?.skill?.name || '行动'}`
      })),
      ...otherActions
    ]

    setBattleProcessingStatus({
      phase: 'settlement',
      text: '正在结算本轮行动...'
    })
    const settlementPromptTemplate = String(settings.settlementPrompt || DEFAULT_BATTLE_SETTLEMENT_PROMPT).trim() || DEFAULT_BATTLE_SETTLEMENT_PROMPT
    const settlementBattleSnapshot = buildBattleSnapshotForPrompt()
    const settlementVariableSnapshot = getBattleVariableReferenceSnapshot()
    const settlementPromptPayload = {
      state: activeBattleState.value || {},
      战斗状态: activeBattleState.value || {},
      battleSnapshot: settlementBattleSnapshot,
      战斗状态文本: settlementBattleSnapshot,
      variables: settlementVariableSnapshot,
      变量快照: settlementVariableSnapshot,
      变量信息: settlementVariableSnapshot,
      playerNote: action?.playerNote || '',
      玩家补充行动: action?.playerNote || '',
      roundActions,
      本轮全部行动: roundActions,
      instruction: '请根据当前战斗状态、变量快照和本轮全部行动结算完整战斗状态，所有变化必须写入 chg。',
      额外指令: '请根据当前战斗状态、变量快照和本轮全部行动结算完整战斗状态，所有变化必须写入 chg。'
    }
    const settlementRequestMessages = [
      {
        role: 'system',
        content: [
          '你是战斗结算器，只能根据 state 和 roundActions 结算本轮后的完整状态。',
          '输出必须是 <xd> 包裹的单个合法 JSON 对象，禁止 Markdown、代码块、解释和 <battle> 标签。',
          '必须返回顶层字段 bid,r,ph,pid,ap,apMax,a,e,s,chg,l。',
          'a/e 必须是完整结算后人物数组；每个人必须包含 id,n,h,mhp,m,mmp,st；不能只返回发生变化的人。',
          '所有 HP/MP/状态变化必须同时体现在 a/e、chg 和 l 中，并三者一致。',
          '不要编造 roundActions 中没有发生的行动；l 只写本轮结算结果。'
        ].join('\n')
      },
      {
        role: 'system',
        content: renderBattlePromptTemplate(settlementPromptTemplate, settlementPromptPayload)
      },
      {
        role: 'user',
        content: '请严格根据上方提示词中已经展开的宏变量结算本轮行动，只输出 <xd>...</xd>。'
      }
    ]

    const settlementDebugConfig = createBattleApiConfig(settings.settlementApiPresetId)
    console.info('[BattleSystem] 战斗结算 API 调用开始', {
      apiPresetId: settings.settlementApiPresetId || '',
      config: sanitizeBattleApiConfigForConsole(settlementDebugConfig),
      promptLengths: {
        state: settlementBattleSnapshot.length,
        variables: stringifyBattlePromptMacro(settlementVariableSnapshot).length,
        roundActions: stringifyBattlePromptMacro(roundActions).length,
        renderedPrompt: String(settlementRequestMessages[1]?.content || '').length
      },
      messagesSummary: summarizeBattleAiMessagesForConsole(settlementRequestMessages),
      messages: settlementRequestMessages
    })

    let settlementResponse
    try {
      settlementResponse = await requestBattleAi(settlementRequestMessages, settings.settlementApiPresetId)
      console.info('[BattleSystem] 战斗结算 API 调用完成', {
        responseType: typeof settlementResponse,
        responseLength: typeof settlementResponse === 'string'
          ? settlementResponse.length
          : String(settlementResponse?.content || '').length,
        response: settlementResponse
      })
    } catch (error) {
      console.error('[BattleSystem] 战斗结算 API 调用失败', {
        error,
        name: error?.name,
        message: error?.message,
        stack: error?.stack,
        apiPresetId: settings.settlementApiPresetId || '',
        config: sanitizeBattleApiConfigForConsole(settlementDebugConfig),
        promptLengths: {
          state: settlementBattleSnapshot.length,
          variables: stringifyBattlePromptMacro(settlementVariableSnapshot).length,
          roundActions: stringifyBattlePromptMacro(roundActions).length,
          renderedPrompt: String(settlementRequestMessages[1]?.content || '').length
        },
        messagesSummary: summarizeBattleAiMessagesForConsole(settlementRequestMessages),
        messages: settlementRequestMessages
      })
      throw error
    }
    const settlementText = typeof settlementResponse === 'string' ? settlementResponse : (settlementResponse?.content || '')
    const settlementPayload = extractBattleSettlementState(settlementText)

    if (settlementPayload) {
      activeBattleState.value = applyBattleActionPointRecovery(
        capBattlePlayerManaAfterSpend(recoverBattlePlayerMana(applyBattleSettlementPayload(settlementPayload), action), action),
        action,
        remainingActionPoints
      )
      syncBattleStateToVariables(activeBattleState.value, {
        source: 'settlement',
        currentAction: '完成本轮战斗结算',
        log: false
      })
      const battleEnded = await maybeSummarizeEndedBattle(activeBattleState.value)
      if (battleEnded) return
    } else {
      notifyRuntimeLog('战斗结算返回内容无法解析，已保留当前状态并回到玩家阶段。', 'warning', 4000, { source: 'battle_system' })
      appendBattleLog([{ tone: 'info', text: stripBattleTags(settlementText) || '战斗结算完成，但 AI 未返回结构化状态。' }])
      activeBattleState.value = applyBattleActionPointRecovery(
        capBattlePlayerManaAfterSpend(recoverBattlePlayerMana({ ...activeBattleState.value, phase: 'player' }, action), action),
        action,
        remainingActionPoints
      )
      syncBattleStateToVariables(activeBattleState.value, {
        source: 'settlement',
        currentAction: '完成本轮战斗结算',
        log: false
      })
    }

    await saveGameState({ immediate: true })
  } catch (error) {
    notifyBattleApiError('处理', error)
    appendBattleLog([{ tone: 'damage', text: `战斗处理失败：${error?.message || '未知错误'}` }])
  } finally {
    setBattleProcessingStatus(null)
    battleActionBusy.value = false
  }
}

async function handleBattleAutoAction() {
  if (!activeBattleState.value || battleActionBusy.value || battleInitializationBusy.value) return
  const firstSkill = Array.isArray(activeBattleState.value.skills) && activeBattleState.value.skills[0]
    ? activeBattleState.value.skills[0]
    : { id: 'attack', name: '普通攻击', cost: 1 }
  const aliveEnemy = Array.isArray(activeBattleState.value.enemies)
    ? activeBattleState.value.enemies.find(enemy => readBattleActorHp(enemy) > 0)
    : null
  if (!aliveEnemy) {
    await maybeSummarizeEndedBattle(activeBattleState.value)
    return
  }
  const firstTarget = aliveEnemy
    ? aliveEnemy
    : { id: 'enemy', name: '敌人' }
  handleBattleActionSubmit({
    skill: firstSkill,
    target: firstTarget,
    actionText: `${firstSkill.name || '普通攻击'} -> ${firstTarget.name || firstTarget.名称 || '敌人'}`,
    cost: firstSkill.cost || 1
  })
}

async function handleBattleRetreat() {
  if (!activeBattleState.value || battleActionBusy.value || battleInitializationBusy.value) return
  const retreatLog = { tone: 'info', text: '玩家小队主动撤退，战斗结束。' }
  const retreatState = {
    ...activeBattleState.value,
    phase: 'ended',
    log: [...normalizeBattleLog(activeBattleState.value.log), retreatLog]
  }
  activeBattleState.value = retreatState
  await summarizeEndedBattle('retreat', retreatState)
}

const CHARACTER_CATEGORY_OPTIONS = [
  { value: '在场', label: '在场人物' },
  { value: '离场', label: '离场人物' },
  { value: '重点', label: '重点人物' }
]

const activeCharacterCategory = ref('在场')
const characterCategoryTabs = CHARACTER_CATEGORY_OPTIONS

function getCharacterCategory(char) {
  const raw = String(
    char?.人物分类 ??
    char?.在场状态 ??
    char?.登场状态 ??
    char?.category ??
    '在场'
  ).trim()

  return ['在场', '离场', '重点'].includes(raw) ? raw : '在场'
}

const characterList = computed(() => {
  // 使用 variableSystem 获取所有人物
  // 1. 过滤掉 isPlayer 标记为 true 的
  // 2. 过滤掉名字与当前玩家名字相同的 (防止 ID 不匹配的情况)
  const playerName = props.characterData?.name
  return variableSystem.getAllCharacters().filter(c => !c.isPlayer && (c.姓名 || c.name) !== playerName)
})

function normalizeDialogueAvatarLookupKey(value = '') {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, '')
    .toLowerCase()
}

const surroundingCharacterAvatarManifest = computed(() => {
  const manifest = {}

  characterList.value.forEach((char) => {
    const name = String(char?.姓名 || char?.name || '').trim()
    if (!name) return

    const lookupKey = normalizeDialogueAvatarLookupKey(name)
    if (!lookupKey || manifest[lookupKey]) return

    manifest[lookupKey] = {
      id: String(char?.id || '').trim(),
      name,
      portraitId: String(char?.portraitId || '').trim(),
      portraitUrl: String(char?.portraitUrl || '').trim()
    }
  })

  return manifest
})

let surroundingCharacterAvatarManifestSyncToken = 0

async function syncSurroundingCharacterAvatarManifestToWindow() {
  if (typeof window === 'undefined') return

  const syncToken = ++surroundingCharacterAvatarManifestSyncToken
  const manifestSource = surroundingCharacterAvatarManifest.value || {}
  const nextManifest = {}

  for (const [lookupKey, entry] of Object.entries(manifestSource)) {
    if (!entry || typeof entry !== 'object') continue

    let portraitUrl = String(entry.portraitUrl || '').trim()
    const portraitId = String(entry.portraitId || '').trim()

    if (!portraitUrl && portraitId) {
      try {
        const imageRecord = await db.getImage(portraitId)
        if (syncToken !== surroundingCharacterAvatarManifestSyncToken) return

        portraitUrl = String(imageRecord?.data || '').trim()
        if (portraitUrl && entry.id) {
          const liveNpc = variableSystem.getSystemState()?.npcs?.[entry.id]
          if (liveNpc && typeof liveNpc === 'object' && !liveNpc.portraitUrl) {
            liveNpc.portraitUrl = portraitUrl
          }
        }
      } catch (error) {
        console.warn('[AdventureBook] 读取周围人物头像失败:', entry.name, error)
      }
    }

    nextManifest[lookupKey] = {
      id: String(entry.id || '').trim(),
      name: String(entry.name || '').trim(),
      portraitUrl
    }
  }

  if (syncToken !== surroundingCharacterAvatarManifestSyncToken) return
  window.__YSJ_SURROUNDING_CHARACTER_MANIFEST = nextManifest
}

function clearSurroundingCharacterAvatarManifestFromWindow() {
  if (typeof window === 'undefined') return
  surroundingCharacterAvatarManifestSyncToken += 1
  delete window.__YSJ_SURROUNDING_CHARACTER_MANIFEST
}

watch(
  surroundingCharacterAvatarManifest,
  () => {
    syncSurroundingCharacterAvatarManifestToWindow().catch((error) => {
      console.warn('[AdventureBook] 同步周围人物头像桥接失败:', error)
    })
  },
  { deep: true, immediate: true }
)

const battleActorImageHydrationKey = computed(() => {
  const actorKey = (actors = []) => (Array.isArray(actors) ? actors : [])
    .map(actor => [
      actor?.id,
      actor?.name,
      actor?.姓名,
      actor?.portraitId,
      actor?.头像ID,
      actor?.portraitUrl,
      actor?.standeeUrl
    ].map(value => String(value ?? '').trim()).join(':'))
    .join('|')

  const characterKey = characterList.value
    .map(char => [
      char?.id,
      char?.姓名,
      char?.name,
      char?.portraitId,
      char?.头像ID,
      char?.portraitUrl,
      char?.standeeUrl,
      char?.形象,
      char?.立绘
    ].map(value => String(value ?? '').trim()).join(':'))
    .join('|')

  const galleryKey = Array.isArray(store.storyImageTasks)
    ? store.storyImageTasks.map(task => `${task?.id || task?.taskId || ''}:${task?.updatedAt || task?.timestamp || task?.status || ''}`).join('|')
    : ''

  return [
    activeBattleState.value?.battleId || '',
    actorKey(activeBattleState.value?.allies),
    actorKey(activeBattleState.value?.enemies),
    characterKey,
    galleryKey
  ].join('||')
})

watch(
  battleActorImageHydrationKey,
  () => {
    hydrateBattleActorImages().catch((error) => {
      console.warn('[AdventureBook] 水合战斗人物形象失败:', error)
    })
  },
  { immediate: true }
)

const filteredCharacterList = computed(() => {
  return characterList.value.filter(char => getCharacterCategory(char) === activeCharacterCategory.value)
})

const characterListEmptyText = computed(() => {
  if (characterList.value.length === 0) return '暂无人物记录'

  return {
    '在场': '暂无在场人物',
    '离场': '暂无离场人物',
    '重点': '暂无重点人物'
  }[activeCharacterCategory.value] || '暂无人物记录'
})

function formatCharStats(char) {
  const attrs = char.attributes || {}
  const result = {}
  // 简略展示
  if (attrs.HP !== undefined) result['HP'] = attrs.HP
  if (attrs.MP !== undefined) result['MP'] = attrs.MP
  if (attrs['金币'] !== undefined) result['金币'] = attrs['金币']
  return result
}

function getGenderClass(char) {
  const gender = char.性别 || char.gender
  if (!gender) return ''
  
  const g = String(gender).trim().toLowerCase()
  if (['女', 'female', 'woman', 'girl'].includes(g)) return 'female'
  if (['男', 'male', 'man', 'boy'].includes(g)) return 'male'
  return ''
}

async function openCharacterDetail(char, options = {}) {
  if (!char) return
  soundManager.playClick()
  selectedCharacterId.value = char.id
  customPortraitUrl.value = null
  characterModalHasOpened.value = true
  characterModalAutoOpenInteraction.value = options.autoOpenInteraction === true
  characterModalFocusInteractionId.value = String(
    options.initialInteractionId ??
    options.interactionId ??
    ''
  ).trim()
  showCharacterModal.value = true

  // 头像读取放到弹窗打开后异步执行，避免点击反馈被 IndexedDB 读取阻塞
  if (!char.portraitId) return

  const currentCharId = char.id
  try {
    const img = await db.getImage(char.portraitId)
    if (selectedCharacterId.value === currentCharId && img && img.data) {
      const liveNpc = variableSystem.getSystemState()?.npcs?.[currentCharId]
      if (liveNpc && typeof liveNpc === 'object') {
        liveNpc.portraitUrl = img.data
        ensureRuntimeCharacterMeta(liveNpc, currentCharId)
      } else {
        customPortraitUrl.value = img.data
      }
    }
  } catch (e) {
    console.error('Failed to load NPC portrait', e)
  }
}

async function openCharacterDetailForAgent(payload = {}) {
  const textId = String(payload?.characterId || payload?.npcId || payload?.id || '').trim().toLowerCase()
  const textName = String(payload?.characterName || payload?.name || payload?.target || '').trim().toLowerCase()

  let target = null
  if (textId || textName) {
    target = characterList.value.find((char) => (
      (textId && String(char?.id || '').trim().toLowerCase() === textId) ||
      (textName && String(char?.name || char?.姓名 || '').trim().toLowerCase() === textName) ||
      (textName && String(char?.name || char?.姓名 || '').trim().toLowerCase().includes(textName))
    ))
  } else if (selectedCharacterId.value) {
    target = characterList.value.find((char) => String(char?.id || '') === String(selectedCharacterId.value || ''))
  }

  if (!target) {
    throw new Error('未找到对应人物，无法打开人物详情；请提供角色名，或先在当前界面选中一个人物。')
  }

  await openCharacterDetail(target, payload)
  await nextTick()

  const targetLabel = target?.name || target?.姓名 || target?.id || '未命名人物'
  const targetId = String(payload?.targetId || '').trim()

  if (
    (payload?.openInteraction === true || payload?.interaction === true || targetId.startsWith('game.npc_interaction')) &&
    characterDetailModalRef.value?.openInteractionModalForAgent
  ) {
    const interactionMessage = await characterDetailModalRef.value.openInteractionModalForAgent(payload)
    return interactionMessage
      ? `已打开人物详情「${targetLabel}」，${interactionMessage}`
      : `已打开人物详情「${targetLabel}」。`
  }

  if (payload?.tab && characterDetailModalRef.value?.switchTabForAgent) {
    const tabMessage = characterDetailModalRef.value.switchTabForAgent(payload.tab)
    return tabMessage
      ? `已打开人物详情「${targetLabel}」，${tabMessage}`
      : `已打开人物详情「${targetLabel}」。`
  }

  return `已打开人物详情「${targetLabel}》。`
}

// ===== 人物列表滑动删除 =====
const swipedCharId = ref(null)       // 当前已展开删除按钮的人物 ID
const swipePreviewCharId = ref(null) // 当前正在滑动预览删除按钮的人物 ID

const DELETE_BTN_WIDTH = 80 // 删除按钮的宽度
const SWIPE_THRESHOLD = 40 // 触发展开的最小滑动距离

// 使用普通对象避免 Vue 响应式开销（拖拽过程中不需要触发组件更新）
let _swipeDrag = {
  active: false,
  charId: null,
  el: null,         // 正在拖拽的 DOM 元素
  startX: 0,
  currentX: 0,
  startTime: 0,
  wasSwiped: false   // 标记已展开状态下开始拖拽
}

function _getCardEl(charId) {
  // 从 DOM 中查找对应的卡片元素
  const wrapper = document.querySelector(`.character-card-item[data-char-id="${charId}"]`)
  return wrapper || null
}

function onSwipeStart(e, charId) {
  swipePreviewCharId.value = null

  // 如果点击的是另一个卡片，先关闭已展开的（带动画）
  if (swipedCharId.value && swipedCharId.value !== charId) {
    const prevEl = _getCardEl(swipedCharId.value)
    if (prevEl) {
      prevEl.style.transition = 'transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
      prevEl.style.transform = ''
    }
    swipedCharId.value = null
  }

  const clientX = e.touches ? e.touches[0].clientX : e.clientX
  const cardEl = e.currentTarget
  const wasSwiped = swipedCharId.value === charId

  _swipeDrag = {
    active: true,
    charId,
    el: cardEl,
    startX: wasSwiped ? clientX + DELETE_BTN_WIDTH : clientX,
    currentX: clientX,
    startTime: Date.now(),
    wasSwiped
  }

  // 拖拽开始时关闭 CSS transition 以实现即时跟手
  cardEl.style.transition = 'none'

  // 鼠标模式：在 document 上监听 move/up，避免光标离开元素后失去事件
  if (!e.touches) {
    document.addEventListener('mousemove', _onDocMouseMove)
    document.addEventListener('mouseup', _onDocMouseUp)
  }
}

function onSwipeMove(e) {
  if (!_swipeDrag.active) return
  const clientX = e.touches ? e.touches[0].clientX : e.clientX
  _swipeDrag.currentX = clientX

  // 直接操作 DOM，不触发 Vue 重渲染
  const deltaX = clientX - _swipeDrag.startX
  const translateX = Math.max(-DELETE_BTN_WIDTH, Math.min(0, deltaX))
  _swipeDrag.el.style.transform = `translateX(${translateX}px)`

  const nextPreviewCharId = (deltaX < -2 || _swipeDrag.wasSwiped) ? _swipeDrag.charId : null
  if (swipePreviewCharId.value !== nextPreviewCharId) {
    swipePreviewCharId.value = nextPreviewCharId
  }
}

function onSwipeEnd() {
  if (!_swipeDrag.active) return

  const { charId, el, startX, currentX, startTime, wasSwiped } = _swipeDrag
  const deltaX = currentX - startX
  const elapsed = Date.now() - startTime

  // 恢复 CSS transition 以产生回弹动画
  el.style.transition = 'transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)'

  // 快速滑动（fling）或超过阈值则展开
  const isFling = Math.abs(deltaX) > 20 && elapsed < 300
  const shouldOpen = deltaX < -SWIPE_THRESHOLD || (isFling && deltaX < 0)

  if (shouldOpen) {
    el.style.transform = `translateX(-${DELETE_BTN_WIDTH}px)`
    swipedCharId.value = charId
  } else {
    el.style.transform = ''
    // 如果之前已展开但向右拉回，则关闭
    if (wasSwiped) {
      swipedCharId.value = null
    }
  }

  swipePreviewCharId.value = null
  _swipeDrag.active = false

  // 清理 document 级别的事件监听
  document.removeEventListener('mousemove', _onDocMouseMove)
  document.removeEventListener('mouseup', _onDocMouseUp)
}

function _onDocMouseMove(e) {
  onSwipeMove(e)
}

function _onDocMouseUp() {
  onSwipeEnd()
}

function handleCharCardClick(char, event) {
  // 如果拖拽过程中有明显移动，忽略点击事件
  if (_swipeDrag.charId === char.id) {
    const totalMove = Math.abs(_swipeDrag.currentX - (_swipeDrag.startX - (_swipeDrag.wasSwiped ? DELETE_BTN_WIDTH : 0)))
    if (totalMove > 5) return
  }
  // 如果已展开，点击卡片关闭
  if (swipedCharId.value === char.id) {
    const el = _getCardEl(char.id)
    if (el) {
      el.style.transition = 'transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
      el.style.transform = ''
    }
    swipedCharId.value = null
    return
  }
  // 正常点击
  openCharacterDetail(char)
}

async function handleCharacterDelete(char) {
  const charName = char.姓名 || char.name || '该人物'
  const confirmed = await dialog.confirm(`确定要删除「${charName}」吗？此操作将从变量系统中移除该人物。`)
  if (!confirmed) return

  soundManager.playClick()
  variableSystem.deleteCharacter(char.id)
  swipedCharId.value = null
  notification.success(`已删除「${charName}」`, 2000)
  saveGameState()
}

// ===== 任务列表滑动删除 =====
const swipedQuestKey = ref(null)
const swipePreviewQuestKey = ref(null)

let _questSwipeDrag = {
  active: false,
  questKey: null,
  el: null,
  startX: 0,
  currentX: 0,
  startTime: 0,
  wasSwiped: false
}

function _getQuestCardEl(questKey) {
  const wrapper = document.querySelector(`.quest-scroll-card[data-quest-key="${questKey}"]`)
  return wrapper || null
}

function onQuestSwipeStart(e, questKey) {
  swipePreviewQuestKey.value = null

  if (swipedQuestKey.value && swipedQuestKey.value !== questKey) {
    const prevEl = _getQuestCardEl(swipedQuestKey.value)
    if (prevEl) {
      prevEl.style.transition = 'transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
      prevEl.style.transform = ''
    }
    swipedQuestKey.value = null
  }

  const clientX = e.touches ? e.touches[0].clientX : e.clientX
  const cardEl = e.currentTarget
  const wasSwiped = swipedQuestKey.value === questKey

  _questSwipeDrag = {
    active: true,
    questKey,
    el: cardEl,
    startX: wasSwiped ? clientX + DELETE_BTN_WIDTH : clientX,
    currentX: clientX,
    startTime: Date.now(),
    wasSwiped
  }

  cardEl.style.transition = 'none'

  if (!e.touches) {
    document.addEventListener('mousemove', _onQuestDocMouseMove)
    document.addEventListener('mouseup', _onQuestDocMouseUp)
  }
}

function onQuestSwipeMove(e) {
  if (!_questSwipeDrag.active) return
  const clientX = e.touches ? e.touches[0].clientX : e.clientX
  _questSwipeDrag.currentX = clientX

  const deltaX = clientX - _questSwipeDrag.startX
  const translateX = Math.max(-DELETE_BTN_WIDTH, Math.min(0, deltaX))
  _questSwipeDrag.el.style.transform = `translateX(${translateX}px)`

  const nextPreviewQuestKey = (deltaX < -2 || _questSwipeDrag.wasSwiped) ? _questSwipeDrag.questKey : null
  if (swipePreviewQuestKey.value !== nextPreviewQuestKey) {
    swipePreviewQuestKey.value = nextPreviewQuestKey
  }
}

function onQuestSwipeEnd() {
  if (!_questSwipeDrag.active) return

  const { questKey, el, startX, currentX, startTime, wasSwiped } = _questSwipeDrag
  const deltaX = currentX - startX
  const elapsed = Date.now() - startTime

  el.style.transition = 'transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)'

  const isFling = Math.abs(deltaX) > 20 && elapsed < 300
  const shouldOpen = deltaX < -SWIPE_THRESHOLD || (isFling && deltaX < 0)

  if (shouldOpen) {
    el.style.transform = `translateX(-${DELETE_BTN_WIDTH}px)`
    swipedQuestKey.value = questKey
  } else {
    el.style.transform = ''
    if (wasSwiped) {
      swipedQuestKey.value = null
    }
  }

  swipePreviewQuestKey.value = null
  _questSwipeDrag.active = false

  document.removeEventListener('mousemove', _onQuestDocMouseMove)
  document.removeEventListener('mouseup', _onQuestDocMouseUp)
}

function onQuestSwipeCancel() {
  if (!_questSwipeDrag.active) {
    swipePreviewQuestKey.value = null
    return
  }
  onQuestSwipeEnd()
}

function _onQuestDocMouseMove(e) {
  onQuestSwipeMove(e)
}

function _onQuestDocMouseUp() {
  onQuestSwipeEnd()
}

function handleQuestCardClick(task, index) {
  const questKey = `quest-${index}`

  if (_questSwipeDrag.questKey === questKey) {
    const totalMove = Math.abs(_questSwipeDrag.currentX - (_questSwipeDrag.startX - (_questSwipeDrag.wasSwiped ? DELETE_BTN_WIDTH : 0)))
    if (totalMove > 5) return
  }

  if (swipedQuestKey.value === questKey) {
    const el = _getQuestCardEl(questKey)
    if (el) {
      el.style.transition = 'transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
      el.style.transform = ''
    }
    swipedQuestKey.value = null
    return
  }

  openTaskPopup(task)
}

async function handleQuestDelete(task, index) {
  const taskName = String(task?.任务名字 || '').trim() || `第${index + 1}个任务`
  const confirmed = await dialog.confirm(`确定要删除任务「${taskName}」吗？`)
  if (!confirmed) return

  const systemState = variableSystem.getSystemState()
  const player = systemState?.player && typeof systemState.player === 'object' ? systemState.player : null
  if (!player) {
    notification.error('当前未找到任务数据', 2000)
    return
  }

  soundManager.playClick()

  player.quests = questPanelTasks.value
    .filter((_, taskIndex) => taskIndex !== index)
    .map(item => JSON.parse(JSON.stringify(item)))

  delete player.quest
  delete player.tasks
  delete player.任务
  delete player.任务列表

  const questEl = _getQuestCardEl(`quest-${index}`)
  if (questEl) {
    questEl.style.transform = ''
  }

  swipedQuestKey.value = null
  swipePreviewQuestKey.value = null

  notification.success(`已删除任务「${taskName}」`, 2000)
  await saveGameState({ immediate: true })
}

// 监听后台任务变化，通知父组件
watch(activeBackgroundTasks, (newVal) => {
  // 将 Set 转换为数组传递给父组件
  const tasksArray = Array.from(newVal)
  emit('update-background-task', tasksArray.length > 0 ? tasksArray : null)
}, { deep: true })

// ===== 正文生图功能 =====
const inlineImageConfig = computed(() => store.globalConfig.storyImageConfig || {})
const inlineImageEnabled = computed(() => inlineImageConfig.value.inlineImageEnabled === true)
const inlineImageRegex = computed(() => inlineImageConfig.value.inlineImageRegex || 'image###([\\s\\S]+?)###')
const autoClickImageGenEnabled = computed(() => inlineImageConfig.value.autoClickImageGen === true && inlineImageEnabled.value)

// 当正则配置变化时，清空所有缓存以确保新正则生效
watch(inlineImageRegex, () => {
  _messageInlineImageEmptyCache.clear()
  _cachedInlineImageRegexSource = ''
  _cachedInlineImageRegex = null
  // 失效所有消息的渲染缓存，强制使用新正则重新渲染
  const history = storyHistory.value || []
  for (const msg of history) {
    const entry = getMessageRenderCacheEntry(msg)
    if (entry) {
      entry.content = null
    }
  }
})

// 存储正文生图的状态: key = "msgId-promptHash" => { status: 'idle'|'generating'|'done'|'error', url: string|null, error: string|null }
const inlineImageStates = reactive({})
const inlineImageRestoreReady = ref(true)

function getInlineImageKey(msgId, prompt) {
  // 使用 msgId + prompt 的简易 hash 作为 key
  const hash = prompt.split('').reduce((acc, ch) => ((acc << 5) - acc + ch.charCodeAt(0)) | 0, 0)
  return `${msgId}-${Math.abs(hash)}`
}

function findStoryMessageById(msgId) {
  return storyHistory.value.find(message => Number(message?.id) === Number(msgId)) || null
}

function getInlineImageBindings(message) {
  const bindings = message?.inlineImageBindings
  return bindings && typeof bindings === 'object' && !Array.isArray(bindings) ? bindings : null
}

function ensureInlineImageBindings(message) {
  if (!message || typeof message !== 'object') return null
  const existingBindings = getInlineImageBindings(message)
  if (existingBindings) return existingBindings
  message.inlineImageBindings = {}
  return message.inlineImageBindings
}

function getInlineImageBinding(message, key) {
  const bindings = getInlineImageBindings(message)
  if (!bindings || !key) return null
  const binding = bindings[key]
  return binding && typeof binding === 'object' ? binding : null
}

function removeInlineImageBinding(message, key) {
  const bindings = getInlineImageBindings(message)
  if (!bindings || !key || !Object.prototype.hasOwnProperty.call(bindings, key)) return false

  delete bindings[key]
  if (Object.keys(bindings).length === 0) {
    delete message.inlineImageBindings
  }

  return true
}

function clearInlineImageRestoreEntryState(key) {
  if (!key) return

  inlineImageRestoreQueue.value = inlineImageRestoreQueue.value.filter((entry) => entry?.key !== key)
  inlineImageRestoreQueuedKeys.delete(key)
  inlineImageRestoreInFlightKeys.delete(key)
  releaseInlineImageStateByKey(key)
}

function discardInvalidInlineImageEntry(entry, { save = true } = {}) {
  if (!entry?.key) return false

  const message = findStoryMessageById(entry.msgId)
  const removedBinding = removeInlineImageBinding(message, entry.key)
  clearInlineImageRestoreEntryState(entry.key)

  if (entry.msgId != null) {
    invalidateRenderCacheForMsg(entry.msgId)
  }

  if (removedBinding && save) {
    saveGameState()
  }

  return removedBinding
}

function removeInlineImageBindingsByTaskId(taskId, { persist = false } = {}) {
  if (!taskId) return 0

  const normalizedTaskId = String(taskId)
  let removedCount = 0

  ;(Array.isArray(storyHistory.value) ? storyHistory.value : []).forEach((message) => {
    const bindings = getInlineImageBindings(message)
    if (!bindings) return

    Object.entries(bindings).forEach(([key, binding]) => {
      if (!binding || String(binding.taskId || '') !== normalizedTaskId) return

      if (removeInlineImageBinding(message, key)) {
        removedCount += 1
      }
      clearInlineImageRestoreEntryState(key)
      if (message?.id != null) {
        invalidateRenderCacheForMsg(message.id)
      }
    })
  })

  if (removedCount > 0 && persist) {
    saveGameState()
  }

  return removedCount
}

function handleStoryImageTaskDeleted(event) {
  const taskId = event?.detail?.taskId
  if (!taskId) return
  removeInlineImageBindingsByTaskId(taskId, { persist: false })
}

function buildInlineImageMappingsFromStoryHistory() {
  const mappings = {}
  const history = Array.isArray(storyHistory.value) ? storyHistory.value : []

  history.forEach((message) => {
    if (!message || typeof message !== 'object' || message.id == null) return
    const bindings = getInlineImageBindings(message)
    if (!bindings) return

    Object.entries(bindings).forEach(([key, binding]) => {
      if (!key || !binding || typeof binding !== 'object' || !binding.taskId) return
      mappings[key] = {
        taskId: binding.taskId,
        msgId: message.id,
        prompt: binding.prompt || '',
        updatedAt: binding.updatedAt || Date.now()
      }
    })
  })

  return mappings
}

const INLINE_IMAGE_IMMEDIATE_RESTORE_BATCH_SIZE = 6
const INLINE_IMAGE_BACKGROUND_RESTORE_BATCH_SIZE = 3
const STORY_IMAGE_TASK_DELETED_EVENT = 'story-image-task-deleted'
const inlineImageRestoreQueue = ref([])
const inlineImageRestoreQueuedKeys = new Set()
const inlineImageRestoreInFlightKeys = new Set()
let inlineImageBackgroundRestoreHandle = null
let inlineImageBackgroundRestoreUsesIdleCallback = false
let inlineImageBackgroundRestoreRunning = false
let inlineImageLegacyMappingsMigrated = false

function buildInlineImageTaskRef(taskId) {
  if (!taskId) return null
  return { id: taskId, imageBlobKey: taskId }
}

function getVisibleStoryMessageIds() {
  const visibleIds = new Set()
  const messages = Array.isArray(visibleStoryHistory.value) ? visibleStoryHistory.value : []
  messages.forEach((message) => {
    const normalizedId = Number(message?.id)
    if (Number.isFinite(normalizedId)) {
      visibleIds.add(normalizedId)
    }
  })
  return visibleIds
}

function isStoryMessageVisible(msgId) {
  return getVisibleStoryMessageIds().has(Number(msgId))
}

let _cachedInlineImageRegexSource = ''
let _cachedInlineImageRegex = null

function getInlineImageRegexPattern(logInvalid = true) {
  const configuredPattern = String(inlineImageRegex.value || '').trim()
  const effectivePattern = configuredPattern === 'image###(.+?)###'
    ? 'image###([\\s\\S]+?)###'
    : (configuredPattern || 'image###([\\s\\S]+?)###')

  if (_cachedInlineImageRegex && _cachedInlineImageRegexSource === effectivePattern) {
    _cachedInlineImageRegex.lastIndex = 0
    return _cachedInlineImageRegex
  }

  try {
    const compiled = new RegExp(effectivePattern, 'g')
    _cachedInlineImageRegexSource = effectivePattern
    _cachedInlineImageRegex = compiled
    return compiled
  } catch (e) {
    _cachedInlineImageRegexSource = ''
    _cachedInlineImageRegex = null
    if (logInvalid) {
      console.warn('[InlineImage] 无效的正则表达式:', inlineImageRegex.value, e)
    }
    return null
  }
}

function extractInlineImageEntriesFromMessage(message) {
  const msgId = message?.id
  const content = message?.content
  if (!msgId || typeof content !== 'string') return []

  const configuredPattern = String(inlineImageRegex.value || '').trim()
  if ((configuredPattern === '' || configuredPattern.includes('image###')) && !content.includes('image###')) {
    return []
  }

  const regexPattern = getInlineImageRegexPattern(false)
  if (!regexPattern) return []

  const entries = []
  const seenKeys = new Set()
  let match

  while ((match = regexPattern.exec(content)) !== null) {
    const rawPrompt = unescapeHtmlEntities(match[1])
    const key = getInlineImageKey(msgId, rawPrompt)

    if (!seenKeys.has(key)) {
      entries.push({ key, prompt: rawPrompt })
      seenKeys.add(key)
    }

    if (match.index === regexPattern.lastIndex) {
      regexPattern.lastIndex += 1
    }
  }

  return entries
}

// 关键性能优化（2026-04-24）：缓存「消息 content 没变 + 没有 inline image 实体」的快速路径。
// extractInlineImageEntriesFromMessage 每次都要跑正则全文匹配，在 100+ 条历史 + v-memo
// 频繁求值时是巨大的同步开销。把"消息中不含 image### 标签"这一最常见情况直接缓存。
const _messageInlineImageEmptyCache = new Map() // msgId -> content (含义: 此 content 已确认无 image 标签)
function buildInlineImageRenderSignature(message) {
  if (!inlineImageEnabled.value || !message?.id) return ''

  const msgId = message.id
  const content = typeof message.content === 'string' ? message.content : ''

  // 快速路径：上次这个消息的 content 已确认不含 image### 标签，且 content 未变
  if (_messageInlineImageEmptyCache.get(msgId) === content) {
    return ''
  }

  const entries = extractInlineImageEntriesFromMessage(message)
  if (entries.length === 0) {
    _messageInlineImageEmptyCache.set(msgId, content)
    if (_messageInlineImageEmptyCache.size > 600) {
      const keysIter = _messageInlineImageEmptyCache.keys()
      for (let i = 0; i < 100; i += 1) {
        const k = keysIter.next().value
        if (k === undefined) break
        _messageInlineImageEmptyCache.delete(k)
      }
    }
    return ''
  }

  // 含 image 标签的消息：仍需即时计算签名（因为 image 状态可能变化）
  // 但同时清掉空缓存，避免下一帧错误命中。
  _messageInlineImageEmptyCache.delete(msgId)

  const itemSignature = entries.map(({ prompt }) => {
    const runtime = resolveInlineImageRuntime(message, message.id, prompt)
    const binding = runtime.binding
    const state = runtime.state
    return [
      runtime.activeKey,
      binding?.taskId || '',
      state?.status || '',
      state?.taskId || '',
      state?.url ? 1 : 0,
      state?.error || ''
    ].join('\u001f')
  }).join('\u001e')

  return `${inlineImageRestoreReady.value ? 1 : 0}::${itemSignature}`
}

function releaseInlineImageStateByKey(key) {
  const state = inlineImageStates[key]
  if (!state) return

  if (state.taskId) {
    releaseStoryImageUrl(buildInlineImageTaskRef(state.taskId))
  } else if (state.url) {
    releaseStoryImageUrl(state.url)
  }

  delete inlineImageStates[key]
}

function releaseAllInlineImageStateUrls() {
  Object.keys(inlineImageStates).forEach((key) => {
    releaseInlineImageStateByKey(key)
  })
}

function pruneHiddenInlineImageStates() {
  const visibleIds = getVisibleStoryMessageIds()

  inlineImageRestoreQueue.value = inlineImageRestoreQueue.value.filter((entry) => {
    const keep = visibleIds.has(Number(entry?.msgId))
    if (!keep && entry?.key) {
      inlineImageRestoreQueuedKeys.delete(entry.key)
    }
    return keep
  })

  Object.keys(inlineImageStates).forEach((key) => {
    const state = inlineImageStates[key]
    const stateMsgId = Number(state?.msgId)

    if (!Number.isFinite(stateMsgId)) return
    if (visibleIds.has(stateMsgId)) return
    if (inlineImageRestoreInFlightKeys.has(key)) return
    if (state.status === 'queued' || state.status === 'generating') return

    releaseInlineImageStateByKey(key)
  })
}

function collectInlineImageRestoreEntries(messages, { newestFirst = true } = {}) {
  const sourceMessages = Array.isArray(messages) ? [...messages] : []
  if (newestFirst) sourceMessages.reverse()

  const entries = []
  const seenKeys = new Set()

  sourceMessages.forEach((message) => {
    if (!message || message.id == null) return

    const bindings = getInlineImageBindings(message)
    if (!bindings) return

    Object.entries(bindings).forEach(([key, binding]) => {
      if (!key || !binding || typeof binding !== 'object' || !binding.taskId) return
      if (seenKeys.has(key)) return

      seenKeys.add(key)
      entries.push({
        key,
        msgId: message.id,
        taskId: binding.taskId
      })
    })
  })

  return entries
}

function markInlineImageEntryPending(entry) {
  if (!entry?.key || !entry?.taskId) return

  const currentState = inlineImageStates[entry.key]
  if (currentState?.status === 'done' && currentState.taskId === entry.taskId && currentState.url) return
  if (currentState?.status === 'queued' || currentState?.status === 'generating') return
  if (
    (currentState?.status === 'restore-pending' || currentState?.status === 'restoring') &&
    currentState.taskId === entry.taskId
  ) {
    return
  }

  if (currentState?.taskId && currentState.taskId !== entry.taskId) {
    releaseStoryImageUrl(buildInlineImageTaskRef(currentState.taskId))
  }

  inlineImageStates[entry.key] = {
    status: 'restore-pending',
    url: null,
    error: null,
    taskId: entry.taskId,
    msgId: entry.msgId
  }
  invalidateRenderCacheForMsg(entry.msgId)
}

function markInlineImageEntryRestoring(entry) {
  if (!entry?.key || !entry?.taskId) return

  const currentState = inlineImageStates[entry.key]
  if (currentState?.status === 'done' && currentState.taskId === entry.taskId && currentState.url) return
  if (currentState?.status === 'queued' || currentState?.status === 'generating') return
  if (currentState?.status === 'restoring' && currentState.taskId === entry.taskId) return

  if (currentState?.taskId && currentState.taskId !== entry.taskId) {
    releaseStoryImageUrl(buildInlineImageTaskRef(currentState.taskId))
  }

  inlineImageStates[entry.key] = {
    status: 'restoring',
    url: null,
    error: null,
    taskId: entry.taskId,
    msgId: entry.msgId
  }
  invalidateRenderCacheForMsg(entry.msgId)
}

function shouldSkipInlineImageRestoreEntry(entry) {
  if (!entry?.key || !entry?.taskId) return true
  if (!isStoryMessageVisible(entry.msgId)) return true
  if (inlineImageRestoreInFlightKeys.has(entry.key)) return true

  const state = inlineImageStates[entry.key]
  if (state?.status === 'done' && state.taskId === entry.taskId && state.url) return true
  if ((state?.status === 'queued' || state?.status === 'generating') && state.msgId === entry.msgId) return true
  if (
    (state?.status === 'restore-pending' || state?.status === 'restoring') &&
    state.taskId === entry.taskId &&
    state.msgId === entry.msgId
  ) {
    return true
  }

  return false
}

function cancelInlineImageBackgroundRestore() {
  if (inlineImageBackgroundRestoreHandle == null) return

  if (
    inlineImageBackgroundRestoreUsesIdleCallback &&
    typeof window !== 'undefined' &&
    typeof window.cancelIdleCallback === 'function'
  ) {
    window.cancelIdleCallback(inlineImageBackgroundRestoreHandle)
  } else {
    clearTimeout(inlineImageBackgroundRestoreHandle)
  }

  inlineImageBackgroundRestoreHandle = null
  inlineImageBackgroundRestoreUsesIdleCallback = false
}

function scheduleInlineImageBackgroundRestore() {
  if (inlineImageBackgroundRestoreRunning || inlineImageRestoreQueue.value.length === 0 || inlineImageBackgroundRestoreHandle != null) {
    return
  }

  const run = () => {
    inlineImageBackgroundRestoreHandle = null
    inlineImageBackgroundRestoreUsesIdleCallback = false
    processInlineImageBackgroundRestoreQueue().catch((e) => {
      console.warn('[InlineImage] 后台恢复图片失败:', e)
    })
  }

  if (
    typeof window !== 'undefined' &&
    typeof window.requestIdleCallback === 'function'
  ) {
    inlineImageBackgroundRestoreUsesIdleCallback = true
    inlineImageBackgroundRestoreHandle = window.requestIdleCallback(run, { timeout: 1200 })
  } else {
    inlineImageBackgroundRestoreUsesIdleCallback = false
    inlineImageBackgroundRestoreHandle = setTimeout(run, 120)
  }
}

async function restoreInlineImageEntryBatch(entries) {
  if (!Array.isArray(entries) || entries.length === 0) return
  await Promise.allSettled(entries.map((entry) => restoreSingleInlineImageEntry(entry)))
}

async function processInlineImageBackgroundRestoreQueue() {
  if (inlineImageBackgroundRestoreRunning || inlineImageRestoreQueue.value.length === 0) return

  inlineImageBackgroundRestoreRunning = true
  try {
    const batch = inlineImageRestoreQueue.value.splice(0, INLINE_IMAGE_BACKGROUND_RESTORE_BATCH_SIZE)

    batch.forEach((entry) => {
      if (entry?.key) {
        inlineImageRestoreQueuedKeys.delete(entry.key)
      }
    })

    await restoreInlineImageEntryBatch(batch)
  } finally {
    inlineImageBackgroundRestoreRunning = false
    if (inlineImageRestoreQueue.value.length > 0) {
      scheduleInlineImageBackgroundRestore()
    }
  }
}

function enqueueInlineImageRestoreEntries(entries, { front = false } = {}) {
  const pendingEntries = []

  entries.forEach((entry) => {
    if (!entry?.key || !entry?.taskId) return
    if (!isStoryMessageVisible(entry.msgId)) return
    if (inlineImageRestoreQueuedKeys.has(entry.key)) return
    if (shouldSkipInlineImageRestoreEntry(entry)) return

    inlineImageRestoreQueuedKeys.add(entry.key)
    markInlineImageEntryPending(entry)
    pendingEntries.push(entry)
  })

  if (pendingEntries.length === 0) return

  inlineImageRestoreQueue.value = front
    ? [...pendingEntries, ...inlineImageRestoreQueue.value]
    : [...inlineImageRestoreQueue.value, ...pendingEntries]

  scheduleInlineImageBackgroundRestore()
}

async function restoreSingleInlineImageEntry(entry) {
  if (!entry?.key || !entry?.taskId) return
  if (!isStoryMessageVisible(entry.msgId)) {
    clearInlineImageRestoreEntryState(entry.key)
    return
  }
  if (inlineImageRestoreInFlightKeys.has(entry.key)) return

  const task = (store.storyImageTasks || []).find((item) => item.id === entry.taskId)
  if (!task || task.status !== 'completed') {
    discardInvalidInlineImageEntry(entry)
    return
  }

  inlineImageRestoreInFlightKeys.add(entry.key)
  try {
    markInlineImageEntryRestoring(entry)

    const url = await getStoryImageUrl(task)
    if (!url) {
      discardInvalidInlineImageEntry(entry)
      return
    }

    if (!isStoryMessageVisible(entry.msgId)) {
      clearInlineImageRestoreEntryState(entry.key)
      return
    }

    inlineImageStates[entry.key] = {
      status: 'done',
      url,
      error: null,
      taskId: entry.taskId,
      msgId: entry.msgId
    }
    invalidateRenderCacheForMsg(entry.msgId)
  } catch (e) {
    console.warn('[InlineImage] 恢复图片失败:', entry.key, e)
    discardInvalidInlineImageEntry(entry)
  } finally {
    inlineImageRestoreInFlightKeys.delete(entry.key)
  }
}

async function migrateLegacyInlineImageMappings() {
  if (inlineImageLegacyMappingsMigrated) return false
  inlineImageLegacyMappingsMigrated = true

  const legacyMappings = (store.gameGlobalVars || []).find(v => v.name === 'inlineImageMappings')?.value
  let migratedFromLegacyMappings = false

  if (legacyMappings && typeof legacyMappings === 'object') {
    for (const [key, mapping] of Object.entries(legacyMappings)) {
      if (!mapping || !mapping.taskId || mapping.msgId == null) continue

      const message = findStoryMessageById(mapping.msgId)
      if (!message) continue

      const bindings = ensureInlineImageBindings(message)
      if (!bindings) continue

      const existingBinding = bindings[key]
      if (existingBinding?.taskId === mapping.taskId) continue

      bindings[key] = {
        key,
        taskId: mapping.taskId,
        prompt: mapping.prompt || existingBinding?.prompt || '',
        updatedAt: mapping.updatedAt || Date.now()
      }
      migratedFromLegacyMappings = true
    }
  }

  if (migratedFromLegacyMappings) {
    await saveGameState({ immediate: true })
  }

  return migratedFromLegacyMappings
}

function unescapeHtmlEntities(text) {
  return String(text)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
}

function normalizeInlineImagePromptText(text) {
  const htmlPrompt = String(text ?? '')
  if (!htmlPrompt.trim()) return ''

  return unescapeHtmlEntities(
    htmlPrompt
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(?:p|div|li|blockquote|h[1-6])\s*>/gi, '\n')
      .replace(/<(?:p|div|li|blockquote|h[1-6])(?:\s[^>]*)?>/gi, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
  )
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function resolveInlineImagePromptIdentity(msgId, prompt) {
  const rawPrompt = unescapeHtmlEntities(prompt)
  const normalizedPrompt = normalizeInlineImagePromptText(prompt) || rawPrompt
  const normalizedKey = getInlineImageKey(msgId, normalizedPrompt)
  const legacyKey = rawPrompt !== normalizedPrompt ? getInlineImageKey(msgId, rawPrompt) : normalizedKey

  return {
    rawPrompt,
    normalizedPrompt,
    normalizedKey,
    legacyKey
  }
}

function resolveInlineImageRuntime(message, msgId, prompt) {
  const identity = resolveInlineImagePromptIdentity(msgId, prompt)
  const normalizedState = inlineImageStates[identity.normalizedKey]
  const legacyState = identity.legacyKey !== identity.normalizedKey
    ? inlineImageStates[identity.legacyKey]
    : null
  const normalizedBinding = getInlineImageBinding(message, identity.normalizedKey)
  const legacyBinding = identity.legacyKey !== identity.normalizedKey
    ? getInlineImageBinding(message, identity.legacyKey)
    : null
  const binding = normalizedBinding || legacyBinding || null
  // 必须优先使用 binding.key 对应 state，否则重新生成或恢复时状态无法匹配
  const boundState = binding ? inlineImageStates[binding.key] : null
  const state = boundState || normalizedState || legacyState || null
  const activeKey = binding?.key || (state === legacyState && legacyState ? identity.legacyKey : identity.normalizedKey)

  return {
    ...identity,
    binding,
    state,
    activeKey
  }
}

function isInlineImageActiveStatus(status) {
  return ['queued', 'generating', 'restore-pending', 'restoring'].includes(String(status || ''))
}

async function waitForInlineImageTaskCompletion(taskId, { timeoutMs = 8000, intervalMs = 120 } = {}) {
  if (!taskId) return null

  const deadline = Date.now() + Math.max(0, Number(timeoutMs) || 0)
  while (Date.now() <= deadline) {
    const task = (store.storyImageTasks || []).find(item => item.id === taskId) || null
    if (task?.status === 'completed') return task
    if (task?.status === 'failed') {
      throw new Error(task.errorMessage || '图片任务失败')
    }
    await new Promise(resolve => setTimeout(resolve, Math.max(50, Number(intervalMs) || 120)))
  }

  const latestTask = (store.storyImageTasks || []).find(item => item.id === taskId) || null
  if (latestTask?.status === 'completed') return latestTask
  return null
}

function queueInlineImageRestoreForTask(key, taskId, msgId) {
  if (!key || !taskId || msgId == null) return
  markInlineImageEntryPending({ key, taskId, msgId })
  enqueueInlineImageRestoreEntries([{ key, taskId, msgId }], { front: true })
  invalidateRenderCacheForMsg(msgId)
}

function processInlineImageTags(html, message) {
  if (!inlineImageEnabled.value) return html

  const msgId = message?.id
  if (!msgId || typeof html !== 'string' || !html) return html

  const configuredPattern = String(inlineImageRegex.value || '').trim()
  if ((configuredPattern === '' || configuredPattern.includes('image###')) && !html.includes('image###')) {
    return html
  }
  
  const regexPattern = getInlineImageRegexPattern(true)
  if (!regexPattern) return html
  
  const rawPrompts = []
  const rawRegex = new RegExp(regexPattern.source, 'g')
  let rawMatch
  while ((rawMatch = rawRegex.exec(message.content)) !== null) {
    rawPrompts.push(unescapeHtmlEntities(rawMatch[1]))
    if (rawMatch.index === rawRegex.lastIndex) rawRegex.lastIndex++
  }
  let matchIndex = 0

  return html.replace(regexPattern, (match, prompt) => {
    const effectivePrompt = matchIndex < rawPrompts.length ? rawPrompts[matchIndex++] : prompt
    const runtime = resolveInlineImageRuntime(message, msgId, effectivePrompt)
    const displayPrompt = runtime.normalizedPrompt
    const binding = runtime.binding
    const state = runtime.state
    const activeKey = runtime.activeKey

    if (state && state.status === 'done' && state.url) {
      // 已生成：显示图片 + 操作按钮（放大/重新生成）
      return `<div class="inline-gen-image-container">
        <img src="${state.url}" alt="Generated" class="inline-gen-image" />
        <div class="inline-gen-image-actions">
          <button class="inline-img-action-btn zoom-btn" data-inline-image-zoom="${escapeHtmlForDiagnostics(state.url)}" title="放大查看">
            <i class="fas fa-search-plus"></i>
          </button>
          <button class="inline-img-action-btn regen-btn" data-inline-image-regen-prompt="${escapeHtmlForDiagnostics(displayPrompt)}" data-inline-image-regen-msgid="${msgId}" data-inline-image-regen-key="${activeKey}" title="重新生成">
            <i class="fas fa-sync-alt"></i>
          </button>
        </div>
        <div class="inline-gen-image-prompt" title="${escapeHtmlForDiagnostics(displayPrompt)}">${escapeHtmlForDiagnostics(displayPrompt)}</div>
      </div>`
    }

    if (state && state.status === 'restoring' && binding?.taskId) {
      return `<div class="inline-gen-image-loading">
        <i class="fas fa-images fa-spin"></i>
        <span>正在恢复已生成图片...</span>
      </div>`
    }

    if (state && state.status === 'restore-pending' && binding?.taskId) {
      return `<div class="inline-gen-image-loading pending">
        <i class="fas fa-images"></i>
        <span>已生成图片，等待后台恢复...</span>
      </div>`
    }

    if (binding?.taskId && !inlineImageRestoreReady.value) {
      return `<div class="inline-gen-image-loading">
        <i class="fas fa-images fa-spin"></i>
        <span>正在检查已生成图片...</span>
      </div>`
    }
    
    if (state && state.status === 'queued') {
      // 等待中：显示等待动画
      return `<div class="inline-gen-image-loading">
        <i class="fas fa-hourglass-half fa-spin"></i>
        <span>排队等待生图中...</span>
      </div>`
    }
    
    if (state && state.status === 'generating') {
      // 生成中：显示加载动画
      return `<div class="inline-gen-image-loading">
        <i class="fas fa-circle-notch fa-spin"></i>
        <span>正在生成图片...</span>
      </div>`
    }
    
    if (state && state.status === 'error') {
      // 生成失败：显示错误和重试按钮
      return `<div class="inline-gen-image-error">
        <span class="inline-gen-error-text"><i class="fas fa-exclamation-triangle"></i> 生成失败: ${escapeHtmlForDiagnostics(state.error || '未知错误')}</span>
        <button class="inline-gen-btn retry" data-inline-image-prompt="${escapeHtmlForDiagnostics(displayPrompt)}" data-inline-image-msgid="${msgId}">
          <i class="fas fa-redo"></i> 重试
        </button>
      </div>`
    }
    
    // 默认：显示生图按钮
    return `<button class="inline-gen-btn" data-inline-image-prompt="${escapeHtmlForDiagnostics(displayPrompt)}" data-inline-image-msgid="${msgId}">
      <i class="fas fa-image"></i> 点击生图
    </button>`
  })
}

async function handleInlineImageGenerate(prompt, msgId) {
  const message = findStoryMessageById(msgId)
  const runtime = resolveInlineImageRuntime(message, msgId, prompt)
  const key = runtime.activeKey

  if (runtime.binding?.taskId) {
    if (!runtime.state || runtime.state.status !== 'done') {
      queueInlineImageRestoreForTask(key, runtime.binding.taskId, msgId)
    }
    return
  }
  if (runtime.state?.status === 'done' || isInlineImageActiveStatus(runtime.state?.status)) {
    return
  }

  const cfg = store.globalConfig.storyImageConfig || {}

  // 解析 link:* 指令，分流到不同引擎
  const { engine: linkEngine, cleanPrompt: linkCleanPrompt } = parseLinkDirective(runtime.normalizedPrompt)
  const effectiveCfg = linkEngine ? { ...cfg, engine: linkEngine } : cfg
  const effectivePrompt = linkEngine ? linkCleanPrompt : runtime.normalizedPrompt

  const configError = getStoryImageConfigError(effectiveCfg)
  if (configError) {
    notification.error(linkEngine ? `link:${linkEngine} 引擎配置不完整: ${configError}` : configError)
    return
  }

  inlineImageStates[key] = { status: 'queued', url: null, error: null, taskId: null, msgId }
  invalidateRenderCacheForMsg(msgId)

  try {
    const result = await generateStoryImageAndSave(effectivePrompt, {}, effectiveCfg, (status) => {
      if (inlineImageStates[key]) {
        inlineImageStates[key].status = status
        invalidateRenderCacheForMsg(msgId)
      }
    })

    const taskId = result?.id || null
    if (!taskId) {
      inlineImageStates[key] = { status: 'error', url: null, error: '未获取到图片', taskId: null, msgId }
      invalidateRenderCacheForMsg(msgId)
      return
    }

    saveInlineImageMapping(key, taskId, msgId, runtime.normalizedPrompt)

    const completedTask = await waitForInlineImageTaskCompletion(taskId)
    const url = completedTask ? await getStoryImageUrl(completedTask) : null

    if (url) {
      inlineImageStates[key] = { status: 'done', url, error: null, taskId, msgId }
    } else {
      inlineImageStates[key] = { status: 'restore-pending', url: null, error: null, taskId, msgId }
      queueInlineImageRestoreForTask(key, taskId, msgId)
    }
  } catch (e) {
    console.error('[InlineImage] 生成失败:', e)
    inlineImageStates[key] = { status: 'error', url: null, error: e.message || '生成失败', taskId: null, msgId }
  }

  invalidateRenderCacheForMsg(msgId)
}

// 保存正文消息上的图片绑定，并在存档时同步重建兼容旧版的映射表
function saveInlineImageMapping(key, taskId, msgId, prompt) {
  if (!taskId) return

  const message = findStoryMessageById(msgId)
  const bindings = ensureInlineImageBindings(message)
  if (!bindings) return

  bindings[key] = {
    key,
    taskId,
    prompt,
    updatedAt: Date.now()
  }
  
  // 强制立即保存，防止刷新时丢失绑定
  saveGameState({ immediate: true })
}

// 按“可见楼层优先 + 其余可见楼层分批后台恢复”恢复正文图片
async function restoreInlineImageStates(messages = visibleStoryHistory.value, options = {}) {
  if (!inlineImageEnabled.value) return

  const {
    immediateBatchSize = INLINE_IMAGE_IMMEDIATE_RESTORE_BATCH_SIZE,
    scheduleRemaining = true
  } = options || {}

  await migrateLegacyInlineImageMappings()

  const restoreEntries = collectInlineImageRestoreEntries(messages, { newestFirst: true })
    .filter((entry) => !shouldSkipInlineImageRestoreEntry(entry))
  if (restoreEntries.length === 0) {
    pruneHiddenInlineImageStates()
    return
  }

  const normalizedBatchSize = Number.isFinite(Number(immediateBatchSize))
    ? Math.max(0, Math.floor(Number(immediateBatchSize)))
    : restoreEntries.length

  const immediateEntries = normalizedBatchSize > 0
    ? restoreEntries.slice(0, normalizedBatchSize)
    : []

  const remainingEntries = normalizedBatchSize > 0
    ? restoreEntries.slice(normalizedBatchSize)
    : restoreEntries

  await restoreInlineImageEntryBatch(immediateEntries)

  if (scheduleRemaining && remainingEntries.length > 0) {
    enqueueInlineImageRestoreEntries(remainingEntries)
  }

  pruneHiddenInlineImageStates()
}

// 放大查看正文生图
function openInlineImageZoom(url) {
  if (!url) return
  soundManager.playClick()
  inlineImageZoomUrl.value = url
  showInlineImageZoomModal.value = true
}

function closeInlineImageZoom() {
  if (!showInlineImageZoomModal.value) return
  soundManager.playClose()
  showInlineImageZoomModal.value = false
  inlineImageZoomUrl.value = null
}

// 重新生成正文生图（替换画廊中的原图片）
async function handleInlineImageRegenerate(prompt, msgId, key) {
  const message = findStoryMessageById(msgId)
  const runtime = resolveInlineImageRuntime(message, msgId, prompt)
  const effectiveKey = key || runtime.activeKey || runtime.normalizedKey

  if (isInlineImageActiveStatus(inlineImageStates[effectiveKey]?.status)) {
    return
  }

  const cfg = store.globalConfig.storyImageConfig || {}

  // 解析 link:* 指令，分流到不同引擎
  const { engine: linkEngine, cleanPrompt: linkCleanPrompt } = parseLinkDirective(runtime.normalizedPrompt)
  const effectiveCfg = linkEngine ? { ...cfg, engine: linkEngine } : cfg
  const effectivePrompt = linkEngine ? linkCleanPrompt : runtime.normalizedPrompt

  const configError = getStoryImageConfigError(effectiveCfg)
  if (configError) {
    notification.error(linkEngine ? `link:${linkEngine} 引擎配置不完整: ${configError}` : configError)
    return
  }

  const oldTaskId = runtime.binding?.taskId || inlineImageStates[effectiveKey]?.taskId || null

  inlineImageStates[effectiveKey] = { status: 'queued', url: null, error: null, taskId: null, msgId }
  invalidateRenderCacheForMsg(msgId)

  try {
    const result = await generateStoryImageAndSave(effectivePrompt, {}, effectiveCfg, (status) => {
      if (inlineImageStates[effectiveKey]) {
        inlineImageStates[effectiveKey].status = status
        invalidateRenderCacheForMsg(msgId)
      }
    })

    const newTaskId = result?.id || null
    if (!newTaskId) {
      inlineImageStates[effectiveKey] = { status: 'error', url: null, error: '未获取到图片', taskId: null, msgId }
      invalidateRenderCacheForMsg(msgId)
      return
    }

    saveInlineImageMapping(effectiveKey, newTaskId, msgId, runtime.normalizedPrompt)

    const completedTask = await waitForInlineImageTaskCompletion(newTaskId)
    const url = completedTask ? await getStoryImageUrl(completedTask) : null

    inlineImageStates[effectiveKey] = url
      ? { status: 'done', url, error: null, taskId: newTaskId, msgId }
      : { status: 'restore-pending', url: null, error: null, taskId: newTaskId, msgId }

    if (!url) {
      queueInlineImageRestoreForTask(effectiveKey, newTaskId, msgId)
    }

    if (oldTaskId) {
      const oldIdx = store.storyImageTasks?.findIndex(t => t.id === oldTaskId)
      if (oldIdx !== -1 && oldIdx !== undefined) {
        try {
          const { imageDb } = await import('../utils/imageDb')
          await imageDb.deleteBlob(oldTaskId)
        } catch (e) {
          console.warn('[InlineImage] 删除旧图片 blob 失败:', e)
        }
        releaseStoryImageUrl(buildInlineImageTaskRef(oldTaskId))
        store.storyImageTasks.splice(oldIdx, 1)
      }
    }
  } catch (e) {
    console.error('[InlineImage] 重新生成失败:', e)
    inlineImageStates[effectiveKey] = { status: 'error', url: null, error: e.message || '重新生成失败', taskId: null, msgId }
  }

  invalidateRenderCacheForMsg(msgId)
}

function invalidateRenderCacheForMsg(msgId) {
  // 清除特定消息的渲染缓存，强制重新渲染
  const msg = storyHistory.value.find(m => Number(m.id) === Number(msgId))
  if (msg) {
    const entry = getMessageRenderCacheEntry(msg)
    if (entry) {
      // 将缓存内容标记为无效，让 getRenderedPlainText 重新渲染
      entry.content = null
    }
  }
}

// ===== 自动点击生图功能 =====
let autoClickObserver = null
let autoClickObserverRoot = null
const autoClickedKeys = new Set() // 记录已自动触发的 key，防止重复
let autoClickQueueCount = 0 // 当前队列中的待执行数量，用于计算延迟

let autoClickViewportScanTimer = null
let autoClickScrollContainer = null
let autoClickResizeBound = false
let autoClickVisualViewportBound = false

function isMobileViewportMode() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(max-width: 900px)').matches
}

function getInlineAutoClickViewportRect(container) {
  if (typeof window === 'undefined') return null

  const visualViewport = window.visualViewport
  const viewportRect = {
    top: visualViewport?.offsetTop ?? 0,
    left: visualViewport?.offsetLeft ?? 0,
    right: (visualViewport?.offsetLeft ?? 0) + (visualViewport?.width ?? window.innerWidth ?? document.documentElement?.clientWidth ?? 0),
    bottom: (visualViewport?.offsetTop ?? 0) + (visualViewport?.height ?? window.innerHeight ?? document.documentElement?.clientHeight ?? 0)
  }

  if (!(container instanceof HTMLElement)) {
    return viewportRect
  }

  const containerRect = container.getBoundingClientRect()
  if (!isMobileViewportMode()) {
    return containerRect
  }

  return {
    top: Math.max(containerRect.top, viewportRect.top),
    left: Math.max(containerRect.left, viewportRect.left),
    right: Math.min(containerRect.right, viewportRect.right),
    bottom: Math.min(containerRect.bottom, viewportRect.bottom)
  }
}

function isButtonInScrollViewport(btn, container) {
  if (!(btn instanceof HTMLElement)) return false

  const btnRect = btn.getBoundingClientRect()
  const effectiveRect = getInlineAutoClickViewportRect(container)
  if (!effectiveRect) return true

  if (effectiveRect.bottom <= effectiveRect.top || effectiveRect.right <= effectiveRect.left) {
    return false
  }

  const margin = isMobileViewportMode() ? 80 : 50 // 手机端视圈更宽松，兼容浏览器地址栏与缩放抖动

  return (
    btnRect.bottom >= (effectiveRect.top - margin) &&
    btnRect.top <= (effectiveRect.bottom + margin) &&
    btnRect.right >= (effectiveRect.left - margin) &&
    btnRect.left <= (effectiveRect.right + margin)
  )
}

function runInlineGenViewportFallbackScan() {
  if (!autoClickImageGenEnabled.value || !inlineImageRestoreReady.value) return

  const container = storyScrollRef.value
  if (!(container instanceof HTMLElement)) return

  const buttons = container.querySelectorAll('.inline-gen-btn:not(.retry)')
  buttons.forEach((btn) => {
    if (isButtonInScrollViewport(btn, container)) {
      tryAutoClickButton(btn)
    }
  })
}

function scheduleInlineGenViewportFallbackScan(delay = isMobileViewportMode() ? 96 : 120) {
  if (!autoClickImageGenEnabled.value || !inlineImageRestoreReady.value) return

  if (autoClickViewportScanTimer) {
    clearTimeout(autoClickViewportScanTimer)
  }

  autoClickViewportScanTimer = setTimeout(() => {
    autoClickViewportScanTimer = null
    runInlineGenViewportFallbackScan()
  }, Math.max(0, delay))
}

function handleInlineGenViewportChange() {
  scheduleInlineGenViewportFallbackScan()
}

function bindInlineGenViewportListeners() {
  const container = storyScrollRef.value

  if (autoClickScrollContainer !== container) {
    if (autoClickScrollContainer) {
      autoClickScrollContainer.removeEventListener('scroll', handleInlineGenViewportChange)
    }
    autoClickScrollContainer = container instanceof HTMLElement ? container : null
    autoClickScrollContainer?.addEventListener('scroll', handleInlineGenViewportChange, { passive: true })
  }

  if (!autoClickResizeBound && typeof window !== 'undefined') {
    window.addEventListener('resize', handleInlineGenViewportChange, { passive: true })
    window.addEventListener('orientationchange', handleInlineGenViewportChange)
    autoClickResizeBound = true
  }

  if (!autoClickVisualViewportBound && typeof window !== 'undefined' && window.visualViewport) {
    window.visualViewport.addEventListener('resize', handleInlineGenViewportChange)
    window.visualViewport.addEventListener('scroll', handleInlineGenViewportChange)
    autoClickVisualViewportBound = true
  }
}

function releaseInlineGenViewportListeners() {
  if (autoClickViewportScanTimer) {
    clearTimeout(autoClickViewportScanTimer)
    autoClickViewportScanTimer = null
  }

  if (autoClickScrollContainer) {
    autoClickScrollContainer.removeEventListener('scroll', handleInlineGenViewportChange)
    autoClickScrollContainer = null
  }

  if (autoClickResizeBound && typeof window !== 'undefined') {
    window.removeEventListener('resize', handleInlineGenViewportChange)
    window.removeEventListener('orientationchange', handleInlineGenViewportChange)
    autoClickResizeBound = false
  }

  if (autoClickVisualViewportBound && typeof window !== 'undefined' && window.visualViewport) {
    window.visualViewport.removeEventListener('resize', handleInlineGenViewportChange)
    window.visualViewport.removeEventListener('scroll', handleInlineGenViewportChange)
    autoClickVisualViewportBound = false
  }
}

function tryAutoClickButton(btn) {
  if (!(btn instanceof HTMLElement)) return
  if (!autoClickImageGenEnabled.value || !inlineImageRestoreReady.value) return

  const prompt = btn.getAttribute('data-inline-image-prompt')
  const msgId = btn.getAttribute('data-inline-image-msgid')
  if (!prompt || !msgId) return

  const key = getInlineImageKey(Number(msgId), prompt)
  const message = findStoryMessageById(Number(msgId))
  const binding = getInlineImageBinding(message, key)
  const state = inlineImageStates[key]

  // 已经绑定到正文的旧图，不应因为刷新或恢复竞态而再次触发生图
  if (binding?.taskId) return
  // 跳过已生成、正在生成、已失败的
  if (state && (state.status === 'done' || state.status === 'generating' || state.status === 'error')) return
  // 跳过已自动点击过的
  if (autoClickedKeys.has(key)) return

  autoClickedKeys.add(key)

  // 停止观察该按钮（避免重复触发）
  autoClickObserver?.unobserve(btn)

  // 延迟触发，避免同时发起过多请求
  autoClickQueueCount++
  const delay = autoClickQueueCount * 300
  setTimeout(() => {
    autoClickQueueCount = Math.max(0, autoClickQueueCount - 1)
    handleInlineImageGenerate(prompt, Number(msgId))
  }, Math.min(delay, 3000))
}

function createAutoClickObserver() {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return null

  const root = isMobileViewportMode() ? null : (storyScrollRef.value || null)

  return new IntersectionObserver(
    (entries) => {
      if (!autoClickImageGenEnabled.value) return

      entries.forEach(entry => {
        // 仅检查 isIntersecting，不检查 intersectionRatio（避免边界条件误过滤）
        if (!entry.isIntersecting) return
        tryAutoClickButton(entry.target)
      })
    },
    {
      root,
      threshold: 0.01,
      rootMargin: isMobileViewportMode() ? '260px 0px 260px 0px' : '200px 0px 200px 0px'
    }
  )
}

function scanAndObserveInlineGenButtons() {
  if (!autoClickImageGenEnabled.value || !inlineImageRestoreReady.value) return

  nextTick(() => {
    const container = storyScrollRef.value
    if (!(container instanceof HTMLElement)) return

    bindInlineGenViewportListeners()

    const desiredRoot = isMobileViewportMode() ? null : (storyScrollRef.value || null)
    if (autoClickObserver && autoClickObserverRoot !== desiredRoot) {
      autoClickObserver.disconnect()
      autoClickObserver = null
      autoClickObserverRoot = null
    }

    if (!autoClickObserver) {
      autoClickObserver = createAutoClickObserver()
      autoClickObserverRoot = desiredRoot
    }
    if (!autoClickObserver) return

    // 查找所有未处理的 inline-gen-btn 按钮（不含 retry 按钮）
    const buttons = container.querySelectorAll('.inline-gen-btn:not(.retry)')
    buttons.forEach(btn => {
      const prompt = btn.getAttribute('data-inline-image-prompt')
      const msgId = btn.getAttribute('data-inline-image-msgid')
      if (!prompt || !msgId) return

      const key = getInlineImageKey(Number(msgId), prompt)
      const message = findStoryMessageById(Number(msgId))
      const binding = getInlineImageBinding(message, key)
      // 跳过已处理的
      if (autoClickedKeys.has(key)) return
      // 跳过已绑定到正文的旧图
      if (binding?.taskId) return

      const state = inlineImageStates[key]
      if (state && (state.status === 'done' || state.status === 'generating' || state.status === 'error')) return

      const observedKey = btn.getAttribute('data-inline-image-observed-key')
      if (observedKey !== key) {
        autoClickObserver.observe(btn)
        btn.setAttribute('data-inline-image-observed-key', key)
      }

      // 同时做一次直接可见性检查作为兜底（处理手机端与嵌套滚动容器的边界情况）
      if (isButtonInScrollViewport(btn, container)) {
        tryAutoClickButton(btn)
      }
    })

    scheduleInlineGenViewportFallbackScan(0)
  })
}

function releaseAutoClickObserver() {
  if (autoClickObserver) {
    autoClickObserver.disconnect()
    autoClickObserver = null
  }
  autoClickObserverRoot = null
}

// 监听自动点击生图开关变化
watch(autoClickImageGenEnabled, (enabled) => {
  if (enabled) {
    bindInlineGenViewportListeners()
    scanAndObserveInlineGenButtons()
    scheduleInlineGenViewportFallbackScan(0)
  } else {
    releaseAutoClickObserver()
    releaseInlineGenViewportListeners()
  }
})

// 主题设置
const themeSettings = computed(() => store.globalConfig.theme || {})
const adventureThemeClass = computed(() => themeSettings.value.adventureTheme === 'dark' ? 'dark-theme' : 'light-theme')
const adventureHtmlRenderEnabled = computed(() => themeSettings.value.adventureHtmlRenderEnabled !== false)
const adventureFocusRenderEnabled = computed(() => themeSettings.value.adventureFocusRenderEnabled === true)
const adventureInlineIconRenderEnabled = computed(() => themeSettings.value.adventureInlineIconRenderEnabled !== false)

const focusVisibleMessageKeys = ref(new Set())
function isDynamicMobileResolutionMode() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(max-width: 900px)').matches
}
function getHtmlHydrationImmediateBatchSize() {
  return isDynamicMobileResolutionMode() ? 1 : 3
}
function getHtmlHydrationBackgroundBatchSize() {
  return isDynamicMobileResolutionMode() ? 1 : 3
}
function getFocusRenderRootMargin() {
  return isDynamicMobileResolutionMode() ? '200px 0px 200px 0px' : '120px 0px 120px 0px'
}
function getFocusReleaseHysteresisMargin() {
  return isDynamicMobileResolutionMode() ? 400 : 250
}
function getFocusVisibilityScrollEndDelay() {
  return isDynamicMobileResolutionMode() ? 250 : 150
}
function getFocusVisibleHydrationDelay() {
  return _isScrolling ? 400 : (isDynamicMobileResolutionMode() ? 120 : 48)
}
function getProgressiveDisplayRestoreStep() {
  return isDynamicMobileResolutionMode() ? 4 : 8
}
function getProgressiveDisplayRestoreDelay() {
  return isDynamicMobileResolutionMode() ? 140 : 90
}
function getNearBottomPinnedThreshold() {
  return isDynamicMobileResolutionMode() ? 180 : 120
}
function getVisibleHydrationAfterRestoreDelay() {
  return isDynamicMobileResolutionMode() ? 220 : 140
}
function getInitialDisplayBatchSize(totalMessages = 0) {
  return Math.min(isDynamicMobileResolutionMode() ? 6 : 8, totalMessages)
}
function getSaveGameDebounceMs() {
  return isDynamicMobileResolutionMode() ? 900 : 450
}
const htmlHydratedMessageKeys = ref(new Set())
const htmlHydrationQueue = ref([])
const htmlHydrationQueuedKeys = new Set()
let htmlHydrationKickoffTimer = null
let htmlHydrationBackgroundHandle = null
let htmlHydrationBackgroundUsesIdleCallback = false
let htmlHydrationBackgroundRunning = false
let focusObserver = null
let focusObserverRoot = null
let focusVisibilitySyncHandle = null
let focusVisibilitySyncUsesAnimationFrame = false
let focusElementKeyMap = new WeakMap()
const focusKeyElementMap = new Map()
// 释放滞回：消息离开可见区后，需要多远才真正释放（避免边界处反复切换）
// === 离屏占位高度缓存：记录消息元素最近一次真实渲染高度 ===
const _measuredHeightCache = new Map()

// === 滚动状态追踪（用于在滚动期间暂停水合，避免DOM变化打断滚动） ===
let _isScrolling = false
let _scrollEndTimer = null
let _pendingFocusUpdate = null
// 滚动期间暂停 IntersectionObserver 的焦点更新，等滚动结束后统一应用
let _deferredFocusSet = null

function areFocusSetsEqual(a, b) {
  if (a.size !== b.size) return false
  for (const item of a) {
    if (!b.has(item)) return false
  }
  return true
}

function markScrolling() {
  _isScrolling = true
  if (_scrollEndTimer) clearTimeout(_scrollEndTimer)
  _scrollEndTimer = setTimeout(() => {
    _isScrolling = false
    _scrollEndTimer = null

    // 滚动停止后，应用滚动期间积累的焦点变化
    if (_deferredFocusSet) {
      const deferred = _deferredFocusSet
      _deferredFocusSet = null
      if (!areFocusSetsEqual(deferred, focusVisibleMessageKeys.value)) {
        focusVisibleMessageKeys.value = deferred
      }
    }

    // 滚动停止后再触发一次水合
    if (adventureHtmlRenderEnabled.value) {
      scheduleFocusVisibilitySync()
    }
  }, getFocusVisibilityScrollEndDelay())
}

function normalizeMessageRenderKey(value) {
  if (value === undefined || value === null) return ''
  return String(value)
}

function getFocusObserverRoot() {
  return storyScrollRef.value instanceof HTMLElement ? storyScrollRef.value : null
}

function cancelScheduledFocusVisibilitySync() {
  if (focusVisibilitySyncHandle == null) return

  if (
    focusVisibilitySyncUsesAnimationFrame &&
    typeof window !== 'undefined' &&
    typeof window.cancelAnimationFrame === 'function'
  ) {
    window.cancelAnimationFrame(focusVisibilitySyncHandle)
  } else {
    clearTimeout(focusVisibilitySyncHandle)
  }

  focusVisibilitySyncHandle = null
  focusVisibilitySyncUsesAnimationFrame = false
}

function syncFocusVisibleElementsFromViewport() {
  if (!adventureFocusRenderEnabled.value) return

  const next = new Set(focusVisibleMessageKeys.value)
  let changed = false

  focusKeyElementMap.forEach((el, key) => {
    if (!(el instanceof HTMLElement) || !el.isConnected) {
      focusKeyElementMap.delete(key)
      if (next.delete(key)) {
        changed = true
      }
      return
    }

    // 缓存真实高度
    if (el.offsetHeight > 0) {
      _measuredHeightCache.set(key, el.offsetHeight)
    }

    const visible = isElementInStoryViewport(el)
    if (visible) {
      if (!next.has(key)) {
        next.add(key)
        changed = true
      }
    } else {
      // 释放滞回：仅当元素远离可见区域时才移除
      const stillInHysteresis = isElementInStoryViewport(el, FOCUS_RELEASE_HYSTERESIS_MARGIN)
      if (!stillInHysteresis && next.delete(key)) {
        changed = true
      }
    }
  })

  if (changed) {
    focusVisibleMessageKeys.value = next
  }
}

function scheduleFocusVisibilitySync() {
  if (!adventureFocusRenderEnabled.value) return

  cancelScheduledFocusVisibilitySync()

  const run = () => {
    focusVisibilitySyncHandle = null
    focusVisibilitySyncUsesAnimationFrame = false
    syncFocusVisibleElementsFromViewport()
  }

  if (
    typeof window !== 'undefined' &&
    typeof window.requestAnimationFrame === 'function'
  ) {
    focusVisibilitySyncUsesAnimationFrame = true
    focusVisibilitySyncHandle = window.requestAnimationFrame(run)
  } else {
    focusVisibilitySyncUsesAnimationFrame = false
    focusVisibilitySyncHandle = setTimeout(run, 16)
  }
}

function clearScheduledVisibleHtmlHydration() {
  if (!htmlHydrationKickoffTimer) return
  clearTimeout(htmlHydrationKickoffTimer)
  htmlHydrationKickoffTimer = null
}

function cancelHtmlHydrationBackground() {
  if (htmlHydrationBackgroundHandle == null) return

  if (
    htmlHydrationBackgroundUsesIdleCallback &&
    typeof window !== 'undefined' &&
    typeof window.cancelIdleCallback === 'function'
  ) {
    window.cancelIdleCallback(htmlHydrationBackgroundHandle)
  } else {
    clearTimeout(htmlHydrationBackgroundHandle)
  }

  htmlHydrationBackgroundHandle = null
  htmlHydrationBackgroundUsesIdleCallback = false
}

function releaseHtmlHydrationState() {
  clearScheduledVisibleHtmlHydration()
  cancelHtmlHydrationBackground()
  htmlHydrationQueue.value = []
  htmlHydrationQueuedKeys.clear()
  htmlHydratedMessageKeys.value = new Set()
}

function buildVisibleHtmlHydrationKeys({ newestFirst = true, preferFocusVisible = false } = {}) {
  const sourceMessages = Array.isArray(visibleStoryHistory.value) ? [...visibleStoryHistory.value] : []
  if (newestFirst) sourceMessages.reverse()

  const useFocusVisible = preferFocusVisible && adventureFocusRenderEnabled.value && focusVisibleMessageKeys.value.size > 0
  const keys = []
  const seenKeys = new Set()

  sourceMessages.forEach((message) => {
    if (!messageContainsHtml(message)) return

    const key = normalizeMessageRenderKey(message?.id)
    if (!key || seenKeys.has(key) || htmlHydratedMessageKeys.value.has(key)) return
    if (useFocusVisible && !focusVisibleMessageKeys.value.has(key)) return

    seenKeys.add(key)
    keys.push(key)
  })

  if (useFocusVisible && keys.length === 0) {
    return buildVisibleHtmlHydrationKeys({ newestFirst, preferFocusVisible: false })
  }

  return keys
}

function markHtmlMessagesHydrated(keys = []) {
  const next = new Set(htmlHydratedMessageKeys.value)
  let changed = false

  keys.forEach((key) => {
    const normalizedKey = normalizeMessageRenderKey(key)
    if (!normalizedKey) return

    htmlHydrationQueuedKeys.delete(normalizedKey)
    if (next.has(normalizedKey)) return

    next.add(normalizedKey)
    changed = true
  })

  if (changed) {
    // 水合时保持滚动位置：记录水合前的 scrollTop 和 scrollHeight，
    // 水合后仅在高度变化显著且发生在视口上方时才修正 scrollTop
    const container = storyScrollRef.value
    const shouldPreserveScroll = container instanceof HTMLElement && adventureFocusRenderEnabled.value
    const prevScrollTop = shouldPreserveScroll ? container.scrollTop : 0
    const prevScrollHeight = shouldPreserveScroll ? container.scrollHeight : 0

    htmlHydratedMessageKeys.value = next

    if (shouldPreserveScroll) {
      // 使用 nextTick + rAF 确保 DOM 已更新后再检查是否需要修正
      nextTick(() => {
        if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
          window.requestAnimationFrame(() => {
            if (!(container instanceof HTMLElement) || !container.isConnected) return
            const newScrollHeight = container.scrollHeight
            const delta = newScrollHeight - prevScrollHeight
            // 收口条件：
            // 1. 忽略微小高度变化（< 15px），这些变化是使用了缓存高度后的正常残差
            // 2. 不在用户主动滚动期间修正（避免与手指滚动冲突）
            // 3. 仅当高度变化超过阈值时才补偿，降低交界处的抽动感
            if (Math.abs(delta) > 15 && !_isScrolling) {
              container.scrollTop = prevScrollTop + delta
            }
          })
        }
      })
    }
  }
}

function scheduleHtmlHydrationBackground() {
  if (htmlHydrationBackgroundRunning || htmlHydrationQueue.value.length === 0 || htmlHydrationBackgroundHandle != null) {
    return
  }

  const run = () => {
    htmlHydrationBackgroundHandle = null
    htmlHydrationBackgroundUsesIdleCallback = false
    processHtmlHydrationBackgroundQueue()
  }

  if (
    typeof window !== 'undefined' &&
    typeof window.requestIdleCallback === 'function'
  ) {
    htmlHydrationBackgroundUsesIdleCallback = true
    htmlHydrationBackgroundHandle = window.requestIdleCallback(run, { timeout: 1200 })
  } else {
    htmlHydrationBackgroundUsesIdleCallback = false
    htmlHydrationBackgroundHandle = setTimeout(run, 120)
  }
}

function enqueueHtmlHydrationKeys(keys = [], { front = false } = {}) {
  const pendingKeys = []

  keys.forEach((key) => {
    const normalizedKey = normalizeMessageRenderKey(key)
    if (!normalizedKey) return
    if (htmlHydratedMessageKeys.value.has(normalizedKey) || htmlHydrationQueuedKeys.has(normalizedKey)) return

    htmlHydrationQueuedKeys.add(normalizedKey)
    pendingKeys.push(normalizedKey)
  })

  if (pendingKeys.length === 0) return

  htmlHydrationQueue.value = front
    ? [...pendingKeys, ...htmlHydrationQueue.value]
    : [...htmlHydrationQueue.value, ...pendingKeys]

  scheduleHtmlHydrationBackground()
}

function processHtmlHydrationBackgroundQueue() {
  if (htmlHydrationBackgroundRunning || htmlHydrationQueue.value.length === 0) return

  htmlHydrationBackgroundRunning = true
  try {
    const batch = htmlHydrationQueue.value.splice(0, getHtmlHydrationBackgroundBatchSize())
    markHtmlMessagesHydrated(batch)
  } finally {
    htmlHydrationBackgroundRunning = false
    if (htmlHydrationQueue.value.length > 0) {
      scheduleHtmlHydrationBackground()
    }
  }
}

function queueVisibleHtmlHydration({ immediateBatchSize = getHtmlHydrationImmediateBatchSize(), scheduleRemaining = true, preferFocusVisible = false } = {}) {
  if (!adventureHtmlRenderEnabled.value) return

  const keys = buildVisibleHtmlHydrationKeys({ newestFirst: true, preferFocusVisible })
  if (keys.length === 0) return

  const normalizedBatchSize = Number.isFinite(Number(immediateBatchSize))
    ? Math.max(0, Math.floor(Number(immediateBatchSize)))
    : keys.length

  const immediateKeys = normalizedBatchSize > 0
    ? keys.slice(0, normalizedBatchSize)
    : []

  const remainingKeys = normalizedBatchSize > 0
    ? keys.slice(normalizedBatchSize)
    : keys

  if (immediateKeys.length > 0) {
    markHtmlMessagesHydrated(immediateKeys)
  }

  if (scheduleRemaining && remainingKeys.length > 0) {
    enqueueHtmlHydrationKeys(remainingKeys)
  }
}

function scheduleVisibleHtmlHydration(delay = 80, options = {}) {
  clearScheduledVisibleHtmlHydration()
  // 滚动期间延迟水合，避免DOM变化打断滚动
  const effectiveDelay = _isScrolling ? Math.max(delay, 300) : delay
  htmlHydrationKickoffTimer = setTimeout(() => {
    htmlHydrationKickoffTimer = null
    // 如果仍在滚动，继续延迟
    if (_isScrolling) {
      scheduleVisibleHtmlHydration(200, options)
      return
    }
    queueVisibleHtmlHydration(options)
  }, Math.max(0, effectiveDelay))
}

function isHtmlMessageHydrated(msg, idx) {
  if (!adventureHtmlRenderEnabled.value) return false
  if (!messageContainsHtml(msg)) return false

  const key = getMessageRenderKey(msg, idx)
  return htmlHydratedMessageKeys.value.has(key)
}

function getHtmlMessageVisibilityState(msg, idx) {
  const key = getMessageRenderKey(msg, idx)
  if (!key) return 'unknown'

  if (focusVisibleMessageKeys.value.has(key)) {
    return 'visible'
  }

  const trackedEl = focusKeyElementMap.get(key)
  if (!(trackedEl instanceof HTMLElement) || !trackedEl.isConnected) {
    return 'unknown'
  }

  return isElementInStoryViewport(trackedEl) ? 'visible' : 'hidden'
}

function setFocusVisibleByKey(key, visible) {
  const normalizedKey = normalizeMessageRenderKey(key)
  if (!normalizedKey) return

  const next = new Set(focusVisibleMessageKeys.value)
  const hasKey = next.has(normalizedKey)

  if (visible && !hasKey) {
    next.add(normalizedKey)
    focusVisibleMessageKeys.value = next
  } else if (!visible && hasKey) {
    next.delete(normalizedKey)
    focusVisibleMessageKeys.value = next
  }
}

function isElementInStoryViewport(el, customExtraMargin) {
  if (!(el instanceof HTMLElement)) return false

  const rect = el.getBoundingClientRect()
  const container = storyScrollRef.value
  const extraMargin = typeof customExtraMargin === 'number' ? customExtraMargin : 80

  if (container instanceof HTMLElement) {
    const containerRect = container.getBoundingClientRect()
    return rect.bottom >= (containerRect.top - extraMargin) && rect.top <= (containerRect.bottom + extraMargin)
  }

  if (typeof window === 'undefined') return true
  const viewportHeight = window.innerHeight || document.documentElement?.clientHeight || 0
  return rect.bottom >= -extraMargin && rect.top <= (viewportHeight + extraMargin)
}

function ensureFocusObserver() {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return null

  const currentRoot = getFocusObserverRoot()
  if (focusObserver && focusObserverRoot !== currentRoot) {
    focusObserver.disconnect()
    focusObserver = null
    focusObserverRoot = null
  }

  if (!focusObserver) {
    focusObserverRoot = currentRoot
    focusObserver = new IntersectionObserver(
      (entries) => {
        // 基于当前最新状态（或滚动期间的延迟集合）构建下一帧的可见集合
        const base = _isScrolling && _deferredFocusSet ? _deferredFocusSet : focusVisibleMessageKeys.value
        const next = new Set(base)
        let changed = false

        entries.forEach(entry => {
          const key = focusElementKeyMap.get(entry.target)
          if (!key) return

          // 每次观察到元素时，缓存其真实高度，供离屏占位复用
          if (entry.target.offsetHeight > 0) {
            _measuredHeightCache.set(key, entry.target.offsetHeight)
          }

          const isVisible = entry.isIntersecting || isElementInStoryViewport(entry.target)
          if (isVisible) {
            if (!next.has(key)) {
              next.add(key)
              changed = true
            }
          } else {
            // 释放滞回：仅当元素远离可见区域（超过 hysteresis 距离）时才移除，
            // 避免边界处因微小滚动导致反复水合/释放
            const stillInHysteresis = isElementInStoryViewport(entry.target, getFocusReleaseHysteresisMargin())
            if (!stillInHysteresis && next.delete(key)) {
              changed = true
            }
          }
        })

        if (changed && !areFocusSetsEqual(next, focusVisibleMessageKeys.value)) {
          // 滚动期间不立即更新 focusVisibleMessageKeys，而是暂存到 _deferredFocusSet，
          // 等滚动结束后由 markScrolling 的 scrollEnd 回调统一应用，
          // 避免水合导致 DOM 高度突变 → scrollTop 跳动 → 循环触发
          if (_isScrolling) {
            _deferredFocusSet = next
            return
          }

          // 防抖：用 requestAnimationFrame 合并多次快速变化
          if (_pendingFocusUpdate) {
            typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function'
              ? window.cancelAnimationFrame(_pendingFocusUpdate)
              : clearTimeout(_pendingFocusUpdate)
          }
          const applyUpdate = () => {
            _pendingFocusUpdate = null
            focusVisibleMessageKeys.value = next
          }
          if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
            _pendingFocusUpdate = window.requestAnimationFrame(applyUpdate)
          } else {
            _pendingFocusUpdate = setTimeout(applyUpdate, 16)
          }
        }
      },
      {
        root: currentRoot,
        threshold: 0.01,
        rootMargin: getFocusRenderRootMargin()
      }
    )
  }

  return focusObserver
}

function observeFocusElement(el, key) {
  if (!(el instanceof HTMLElement)) return
  const normalizedKey = normalizeMessageRenderKey(key)
  if (!normalizedKey) return

  focusElementKeyMap.set(el, normalizedKey)
  focusKeyElementMap.set(normalizedKey, el)

  // 缓存真实渲染高度，供离屏占位复用
  if (el.offsetHeight > 0) {
    _measuredHeightCache.set(normalizedKey, el.offsetHeight)
  }

  if (!adventureFocusRenderEnabled.value) return

  const observer = ensureFocusObserver()
  if (!observer) {
    setFocusVisibleByKey(normalizedKey, isElementInStoryViewport(el))
    scheduleFocusVisibilitySync()
    return
  }

  observer.observe(el)
  setFocusVisibleByKey(normalizedKey, isElementInStoryViewport(el))
  scheduleFocusVisibilitySync()
}

function unobserveFocusElement(el, clearVisibility = true) {
  if (!(el instanceof HTMLElement)) return

  const key = focusElementKeyMap.get(el)
  if (focusObserver) {
    focusObserver.unobserve(el)
  }

  focusElementKeyMap.delete(el)
  if (key && focusKeyElementMap.get(key) === el) {
    focusKeyElementMap.delete(key)
  }

  if (clearVisibility && key) {
    setFocusVisibleByKey(key, false)
  }
}

function releaseFocusObserver() {
  cancelScheduledFocusVisibilitySync()
  if (focusObserver) {
    focusObserver.disconnect()
    focusObserver = null
  }
  focusObserverRoot = null
  focusElementKeyMap = new WeakMap()
  focusKeyElementMap.clear()
  focusVisibleMessageKeys.value = new Set()
}

function refreshFocusRenderObservation() {
  if (!adventureFocusRenderEnabled.value) return

  nextTick(() => {
    const container = storyScrollRef.value
    if (!(container instanceof HTMLElement)) return

    const observer = ensureFocusObserver()
    if (observer) {
      observer.disconnect()
    }

    focusElementKeyMap = new WeakMap()
    focusKeyElementMap.clear()
    focusVisibleMessageKeys.value = new Set()

    const elements = container.querySelectorAll('.message-block[data-focus-render-key]')
    elements.forEach((el) => {
      const key = el.getAttribute('data-focus-render-key')
      if (key) {
        observeFocusElement(el, key)
      }
    })

    syncFocusVisibleElementsFromViewport()
    scheduleFocusVisibilitySync()
  })
}

function bindFocusRenderDirective(el, bindingValue) {
  const key = normalizeMessageRenderKey(bindingValue)
  const prevKey = focusElementKeyMap.get(el)

  if (!key) {
    unobserveFocusElement(el)
    el.removeAttribute('data-focus-render-key')
    return
  }

  if (prevKey && prevKey !== key) {
    unobserveFocusElement(el)
  }

  el.setAttribute('data-focus-render-key', key)

  if (!adventureFocusRenderEnabled.value) {
    focusElementKeyMap.set(el, key)
    focusKeyElementMap.set(key, el)
    return
  }

  observeFocusElement(el, key)
}

const vFocusRender = {
  mounted(el, binding) {
    bindFocusRenderDirective(el, binding.value)
  },
  updated(el, binding) {
    bindFocusRenderDirective(el, binding.value)
  },
  unmounted(el) {
    unobserveFocusElement(el)
    el.removeAttribute('data-focus-render-key')
  }
}

watch(adventureFocusRenderEnabled, (enabled) => {
  if (enabled) {
    refreshFocusRenderObservation()
  } else {
    releaseFocusObserver()
  }

  if (adventureHtmlRenderEnabled.value) {
    scheduleVisibleHtmlHydration(60, {
      immediateBatchSize: getHtmlHydrationImmediateBatchSize(),
      scheduleRemaining: true,
      preferFocusVisible: enabled
    })
  }
}, { immediate: true })

watch(focusVisibleMessageKeys, () => {
  if (!adventureHtmlRenderEnabled.value) return

  // 滚动期间不立即水合，避免手机端滚动到底部时因 DOM 高度突变发生回弹/跳动
  const hydrationDelay = getFocusVisibleHydrationDelay()
  scheduleVisibleHtmlHydration(hydrationDelay, {
    immediateBatchSize: getHtmlHydrationImmediateBatchSize(),
    scheduleRemaining: true,
    preferFocusVisible: true
  })
})

watch(adventureHtmlRenderEnabled, (enabled) => {
  if (!enabled) {
    releaseHtmlHydrationState()
    return
  }

  scheduleVisibleHtmlHydration(80, {
    immediateBatchSize: getHtmlHydrationImmediateBatchSize(),
    scheduleRemaining: true,
    preferFocusVisible: true
  })
}, { immediate: true })

const adventureTextStyle = computed(() => {
  const s = themeSettings.value
  const style = {}
  
  if (s.adventureTextSize) {
    style.fontSize = `${s.adventureTextSize}px`
  }
  
  if (s.adventureFontFamily) {
    if (s.adventureFontFamily === 'custom' && s.customFontFamily) {
      style.fontFamily = s.customFontFamily
    } else if (s.adventureFontFamily !== 'custom') {
      style.fontFamily = s.adventureFontFamily
    }
  }
  
  return style
})

// 动态加载自定义字体 —— 仅监听字体相关的三个字段，避免 deep: true 导致任何 theme 属性变化都触发
watch(
  [
    () => themeSettings.value.adventureFontFamily,
    () => themeSettings.value.customFontUrl,
    () => themeSettings.value.customFontFamily
  ],
  ([fontFamily, fontUrl, fontFamilyName]) => {
    if (fontFamily === 'custom' && fontUrl && fontFamilyName) {
      const fontId = `custom-font-${fontFamilyName.replace(/\s+/g, '-')}`
      if (!document.getElementById(fontId)) {
        const style = document.createElement('style')
        style.id = fontId
        style.textContent = `
          @font-face {
            font-family: '${fontFamilyName}';
            src: url('${fontUrl}');
            font-display: swap;
          }
        `
        document.head.appendChild(style)
      }
    }
  },
  { immediate: true }
)

// 移动端侧边栏状态
const showLeftPanel = ref(false)
const showRightPanel = ref(false)

watch(showLeftPanel, (val) => {
  store.mobileLeftPanelOpen = val
})

watch(showRightPanel, (val) => {
  store.mobileRightPanelOpen = val
})

function closeMobilePanels() {
  showLeftPanel.value = false
  showRightPanel.value = false
}

function toggleLeftPanel() {
  soundManager.playClick()
  showLeftPanel.value = !showLeftPanel.value
  if (showLeftPanel.value) showRightPanel.value = false
}

function toggleRightPanel() {
  soundManager.playClick()
  showRightPanel.value = !showRightPanel.value
  if (showRightPanel.value) showLeftPanel.value = false
}

// 角色肖像数据
const portraitData = ref(null)

// 游戏状态（保留旧存档回退值；显示优先使用变量系统实时数据）
const runtimeLevelFallback = ref(1)
const runtimeExpPercentFallback = ref(0)
const currentDay = ref(1)
const currentYear = ref(1)
const currentMonth = ref(1)
const currentDayOfMonth = ref(1)
const currentPeriod = ref('清晨')

const variableSystemState = computed(() => {
  void (store.runtimeStoryHistoryVersion)
  return store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value || {}
})

const variablePlayerData = computed(() => {
  return variableSystemState.value?.player || {}
})

const STORY_INLINE_ICON_SOURCE_PRIORITY = { player: 2, npc: 1 }
const STORY_INLINE_ICON_TYPE_PRIORITY = { equipment: 4, item: 3, skill: 2, talent: 1 }
const STORY_INLINE_ICON_SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'PRE', 'CODE', 'SVG', 'TEXTAREA'])
const STORY_INLINE_ASCII_NAME_RE = /^[A-Za-z0-9 _-]+$/

function joinStoryInlineBasePath(basePath, relativePath) {
  const normalizedBase = String(basePath || '/').replace(/\/+$/, '')
  const normalizedRelative = String(relativePath || '').replace(/^\/+/, '')
  return normalizedBase ? `${normalizedBase}/${normalizedRelative}` : `/${normalizedRelative}`
}

const STORY_INLINE_SKILL_ICON_PUBLIC_BASE = joinStoryInlineBasePath(import.meta.env.BASE_URL, 'skilltianfu')

const STORY_INLINE_SKILL_ICON_FALLBACK_FILES = [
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

const storyInlineSkillIconUrls = STORY_INLINE_SKILL_ICON_FALLBACK_FILES
  .map(fileName => joinStoryInlineBasePath(import.meta.env.BASE_URL, `skilltianfu/16x16/${fileName}`))
  .filter(Boolean)

function getSeededStoryInlineSkillIcon(seedName = '') {
  if (!storyInlineSkillIconUrls.length) return ''
  if (!seedName) return storyInlineSkillIconUrls[0]

  let hash = 0
  const seed = String(seedName)
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash)
  }

  return storyInlineSkillIconUrls[Math.abs(hash) % storyInlineSkillIconUrls.length]
}

const STORY_INLINE_TALENT_ICON_MAP = {
  combat: 'fas fa-sword',
  magic: 'fas fa-wand-magic-sparkles',
  social: 'fas fa-comments',
  survival: 'fas fa-shield-alt',
  crafting: 'fas fa-hammer',
  knowledge: 'fas fa-book',
  physical: 'fas fa-dumbbell',
  special: 'fas fa-star',
  general: 'fas fa-gem'
}

const STORY_INLINE_QUALITY_COLOR_MAP = {
  mythic: '#ef4444',
  legendary: '#f59e0b',
  epic: '#a855f7',
  rare: '#3b82f6',
  uncommon: '#22c55e',
  common: '#8c7356',
  神话: '#ef4444',
  传说: '#f59e0b',
  史诗: '#a855f7',
  稀有: '#3b82f6',
  优秀: '#22c55e',
  普通: '#8c7356'
}

const STORY_INLINE_ITEM_ICON_RULES = [
  { icon: 'fas fa-flask', anyOf: ['药', '药水', '药剂', '恢复', '回复', '治疗', '消耗品', 'potion', 'flask'] },
  { icon: 'fas fa-scroll', anyOf: ['卷轴', 'scroll', '符文', '秘籍', '书', '典籍'] },
  { icon: 'fas fa-sword', anyOf: ['剑', '刀', '斩', '刃', '单手武器', '双手武器', '武器', 'sword', 'blade'] },
  { icon: 'fas fa-shield-alt', anyOf: ['盾', '守', '护甲', '甲', '盔', '头甲', 'armor', 'shield'] },
  { icon: 'fas fa-gem', anyOf: ['饰品', '项链', '戒指', 'neck', 'necklace', 'ring', 'gem', '宝石'] },
  { icon: 'fas fa-coins', anyOf: ['金币', '灵石', 'coin', 'gold'] },
  { icon: 'fas fa-key', anyOf: ['钥匙', '凭证', '令牌', '信物', 'key', 'token'] }
]

const STORY_INLINE_SKILL_ICON_RULES = [
  {
    icon: `${STORY_INLINE_SKILL_ICON_PUBLIC_BASE}/Spells/blinding_light_spell.png`,
    allOf: [['驱', '邪'], ['圣', '光'], ['神', '圣'], ['净', '化']],
    anyOf: ['驱散', '驱邪', '净化', '神圣', '圣光', '审判', 'holy', 'light', 'purify', 'judgement']
  },
  {
    icon: `${STORY_INLINE_SKILL_ICON_PUBLIC_BASE}/Spells/healing_spell.png`,
    allOf: [['圣', '疗'], ['神', '愈']],
    anyOf: ['治疗', '治愈', '疗愈', '回复', '恢复', '回春', 'heal', 'healing', 'cure', 'recovery']
  },
  {
    icon: `${STORY_INLINE_SKILL_ICON_PUBLIC_BASE}/Spells/divine_protection_spell.png`,
    anyOf: ['护盾', '护体', '屏障', '结界', '庇护', '守护', '圣盾', 'shield', 'barrier', 'guard', 'protection']
  },
  {
    icon: `${STORY_INLINE_SKILL_ICON_PUBLIC_BASE}/Spells/fire_spell_2.png`,
    allOf: [['火', '球'], ['炎', '爆'], ['爆', '炎'], ['烈', '焰']],
    anyOf: ['火', '炎', '焰', '燃', '烈火', 'fire', 'flame', 'burn', 'blaze']
  },
  {
    icon: `${STORY_INLINE_SKILL_ICON_PUBLIC_BASE}/Spells/ice_spell.png`,
    allOf: [['寒', '冰'], ['冰', '锥'], ['霜', '冻']],
    anyOf: ['冰', '霜', '冻', '寒', 'ice', 'frost', 'freeze', 'blizzard']
  },
  {
    icon: `${STORY_INLINE_SKILL_ICON_PUBLIC_BASE}/Spells/lightning_spell.png`,
    allOf: [['雷', '击'], ['电', '闪']],
    anyOf: ['雷', '电', '霆', '闪电', 'thunder', 'lightning', 'shock', 'volt']
  },
  {
    icon: `${STORY_INLINE_SKILL_ICON_PUBLIC_BASE}/Spells/water_spell.png`,
    allOf: [['水', '流'], ['潮', '汐'], ['海', '浪']],
    anyOf: ['水', '潮', '浪', '激流', 'water', 'wave', 'tidal', 'aqua']
  },
  {
    icon: `${STORY_INLINE_SKILL_ICON_PUBLIC_BASE}/Debuffs/poisoned.png`,
    anyOf: ['中毒', '毒', '剧毒', '毒液', 'poison', 'venom', 'toxic']
  },
  {
    icon: `${STORY_INLINE_SKILL_ICON_PUBLIC_BASE}/Buffs/swiftness.png`,
    anyOf: ['迅捷', '疾风', '风行', '风步', '加速', '闪避', 'swift', 'haste', 'dash', 'wind']
  },
  {
    icon: `${STORY_INLINE_SKILL_ICON_PUBLIC_BASE}/Buffs/magic_amplification.png`,
    anyOf: ['增幅', '强化', '赋能', '附魔', '觉醒', '爆发', 'amplify', 'empower', 'enchant', 'berserk']
  },
  {
    icon: `${STORY_INLINE_SKILL_ICON_PUBLIC_BASE}/Buffs/element_boost.png`,
    anyOf: ['元素强化', '元素亲和', '属性强化', '元素附着', '元素共鸣', 'element', 'elemental']
  },
  {
    icon: `${STORY_INLINE_SKILL_ICON_PUBLIC_BASE}/Buffs/ghost_form_(physical_damage_immunity).png`,
    anyOf: ['潜行', '隐匿', '隐身', '暗影', 'stealth', 'shadow', 'cloak', 'ghost']
  },
  {
    icon: `${STORY_INLINE_SKILL_ICON_PUBLIC_BASE}/Buffs/critical_boost.png`,
    anyOf: ['弓', '箭', '矢', '射', 'bow', 'arrow', 'shot', 'critical', 'crit']
  },
  {
    icon: `${STORY_INLINE_SKILL_ICON_PUBLIC_BASE}/Buffs/attack_boost.png`,
    anyOf: ['剑', '刀', '枪', '戟', '拳', '掌', '斩', '击', 'blade', 'slash', 'strike', 'melee']
  }
]

const STORY_INLINE_SKILL_TYPE_ICON_MAP = {
  主动: 'fas fa-sword',
  被动: 'fas fa-shield-alt',
  特殊: 'fas fa-star',
  反应: 'fas fa-bolt',
  生活: 'fas fa-hammer',
  active: 'fas fa-sword',
  passive: 'fas fa-shield-alt',
  special: 'fas fa-star',
  reaction: 'fas fa-bolt',
  utility: 'fas fa-hammer'
}

const STORY_INLINE_SKILL_TYPE_COLOR_MAP = {
  主动: '#c26a4a',
  被动: '#4f8a5b',
  特殊: '#8b5cf6',
  反应: '#3b82f6',
  生活: '#8c7356',
  active: '#c26a4a',
  passive: '#4f8a5b',
  special: '#8b5cf6',
  reaction: '#3b82f6',
  utility: '#8c7356'
}

function normalizeStoryInlineDisplayName(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

function normalizeStoryInlineKeywordText(value = '') {
  return String(value)
    .toLowerCase()
    .replace(/[\s_\-—·•:：,，.。!！?？/\\()（）[\]【】「」『』"'`~]+/g, '')
}

function normalizeStoryInlineAccentColor(value) {
  const raw = String(value ?? '').trim()
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(raw) ? raw : ''
}

function getStoryInlineCollection(source, keys = []) {
  for (const key of keys) {
    const value = source?.[key]
    if (Array.isArray(value)) return value
  }
  return []
}

function getStoryInlineObject(source, keys = []) {
  for (const key of keys) {
    const value = source?.[key]
    if (value && typeof value === 'object' && !Array.isArray(value)) return value
  }
  return {}
}

function getStoryInlineName(entry, keys = []) {
  if (typeof entry === 'string') {
    return normalizeStoryInlineDisplayName(entry)
  }

  for (const key of keys) {
    const name = normalizeStoryInlineDisplayName(entry?.[key])
    if (name) return name
  }

  return ''
}

function matchesStoryInlineKeywordRule(text, rules = []) {
  const normalizedText = normalizeStoryInlineKeywordText(text)
  if (!normalizedText) return ''

  const matchedRule = rules.find(rule => {
    const matchedAllOf = Array.isArray(rule?.allOf) && rule.allOf.some(group => (
      Array.isArray(group) &&
      group.every(keyword => normalizedText.includes(normalizeStoryInlineKeywordText(keyword)))
    ))

    if (matchedAllOf) return true

    return (
      Array.isArray(rule?.anyOf) &&
      rule.anyOf.some(keyword => normalizedText.includes(normalizeStoryInlineKeywordText(keyword)))
    )
  })

  return matchedRule?.icon || ''
}

function normalizeStoryInlineIconClass(icon) {
  const tokens = String(icon ?? '')
    .split(/\s+/)
    .map(token => token.trim())
    .filter(token => /^[a-z0-9_-]+$/i.test(token))

  return tokens.length > 0 ? tokens.join(' ') : ''
}

function normalizeStoryInlineIconUrl(icon) {
  const raw = String(icon ?? '').trim()
  if (!raw) return ''
  return /^(?:https?:\/\/|\/|\.{1,2}\/|data:image\/|blob:)/i.test(raw) ? raw : ''
}

function resolveStoryInlineIconDescriptor(icon, fallbackIcon = '') {
  const candidates = [
    { value: normalizeStoryInlineDisplayName(icon), explicit: true },
    { value: normalizeStoryInlineDisplayName(fallbackIcon), explicit: false }
  ]

  for (const candidate of candidates) {
    if (!candidate.value) continue

    const url = normalizeStoryInlineIconUrl(candidate.value)
    if (url) {
      return { kind: 'url', value: url, explicit: candidate.explicit }
    }

    const className = normalizeStoryInlineIconClass(candidate.value)
    if (className && /\bfa[a-z-]*\b/i.test(className)) {
      return { kind: 'class', value: className, explicit: candidate.explicit }
    }

    return { kind: 'text', value: candidate.value, explicit: candidate.explicit }
  }

  return null
}

function resolveStoryInlineQualityColor(value) {
  const normalized = normalizeStoryInlineDisplayName(value)
  if (!normalized) return ''

  return (
    STORY_INLINE_QUALITY_COLOR_MAP[normalized] ||
    STORY_INLINE_QUALITY_COLOR_MAP[normalized.toLowerCase()] ||
    ''
  )
}

function resolveStoryInlineItemFallbackIcon(entry, slotKey = '') {
  const slotIconMap = {
    main_hand: 'fas fa-sword',
    off_hand: 'fas fa-shield-alt',
    head: 'fas fa-crown',
    body: 'fas fa-tshirt',
    neck: 'fas fa-gem'
  }

  const searchText = [
    slotKey,
    entry?.类型,
    entry?.type,
    entry?.名称,
    entry?.name,
    entry?.描述,
    entry?.description
  ].filter(Boolean).join(' ')

  return matchesStoryInlineKeywordRule(searchText, STORY_INLINE_ITEM_ICON_RULES) || slotIconMap[slotKey] || 'fas fa-box-open'
}

function resolveStoryInlineSkillFallbackIcon(entry) {
  const skillName = getStoryInlineName(entry, ['技能名称', 'name', '名称']) ||
    normalizeStoryInlineDisplayName(entry?.技能类型 || entry?.type)
  return getPlayerDetailSkillIcon(skillName)
}

function resolveStoryInlineTalentFallbackIcon(entry) {
  const category = normalizeStoryInlineDisplayName(
    entry?.category ||
    entry?.分类 ||
    entry?.天赋类型 ||
    entry?.type
  ).toLowerCase()

  return STORY_INLINE_TALENT_ICON_MAP[category] || 'fas fa-gem'
}

function resolveStoryInlineEntryColor(type, entry) {
  const explicitColor = normalizeStoryInlineAccentColor(entry?.颜色 || entry?.color)
  if (explicitColor) return explicitColor

  if (type === 'item' || type === 'equipment') {
    return resolveStoryInlineQualityColor(entry?.品质 || entry?.quality || entry?.rarity) || '#8c7356'
  }

  if (type === 'talent') {
    return resolveStoryInlineQualityColor(entry?.天赋品质 || entry?.quality || entry?.rarity) || '#8b5cf6'
  }

  if (type === 'skill') {
    const skillType = normalizeStoryInlineDisplayName(entry?.技能类型 || entry?.type)
    return STORY_INLINE_SKILL_TYPE_COLOR_MAP[skillType] || '#5c7cbd'
  }

  return '#8c7356'
}

function buildStoryInlineEntityEntry(rawEntry, {
  type,
  source,
  nameKeys,
  fallbackIcon = '',
  colorResolver = null,
  preferFallbackIcon = false
} = {}) {
  const name = getStoryInlineName(rawEntry, nameKeys)
  if (!name) return null

  const explicitIcon = rawEntry && typeof rawEntry === 'object'
    ? (rawEntry.图标 ?? rawEntry.icon)
    : ''

  const descriptor = resolveStoryInlineIconDescriptor(preferFallbackIcon ? '' : explicitIcon, fallbackIcon)
  if (!descriptor) return null

  const color = typeof colorResolver === 'function' ? colorResolver(rawEntry) : ''

  return {
    name,
    type,
    source,
    iconKind: descriptor.kind,
    iconValue: descriptor.value,
    iconExplicit: descriptor.explicit,
    color: color || ''
  }
}

function compareStoryInlineEntryPriority(left, right) {
  const explicitDiff = Number(Boolean(left?.iconExplicit)) - Number(Boolean(right?.iconExplicit))
  if (explicitDiff !== 0) return explicitDiff

  const sourceDiff = (STORY_INLINE_ICON_SOURCE_PRIORITY[left?.source] || 0) - (STORY_INLINE_ICON_SOURCE_PRIORITY[right?.source] || 0)
  if (sourceDiff !== 0) return sourceDiff

  const typeDiff = (STORY_INLINE_ICON_TYPE_PRIORITY[left?.type] || 0) - (STORY_INLINE_ICON_TYPE_PRIORITY[right?.type] || 0)
  if (typeDiff !== 0) return typeDiff

  return 0
}

function upsertStoryInlineEntityEntry(registry, entry) {
  if (!entry?.name || !entry?.iconValue) return

  const existing = registry.get(entry.name)
  if (!existing || compareStoryInlineEntryPriority(entry, existing) > 0) {
    registry.set(entry.name, entry)
  }
}

function collectStoryInlineOwnerEntries(owner, source, registry) {
  if (!owner || typeof owner !== 'object') return

  getStoryInlineCollection(owner, ['物品列表', 'inventory', 'items', '物品', '背包']).forEach(item => {
    upsertStoryInlineEntityEntry(registry, buildStoryInlineEntityEntry(item, {
      type: 'item',
      source,
      nameKeys: ['名称', 'name', 'itemName'],
      fallbackIcon: resolveStoryInlineItemFallbackIcon(item),
      colorResolver: (entry) => resolveStoryInlineEntryColor('item', entry)
    }))
  })

  Object.entries(getStoryInlineObject(owner, ['装备列表', 'equipment'])).forEach(([slotKey, item]) => {
    if (!item) return

    upsertStoryInlineEntityEntry(registry, buildStoryInlineEntityEntry(item, {
      type: 'equipment',
      source,
      nameKeys: ['名称', 'name', 'itemName'],
      fallbackIcon: resolveStoryInlineItemFallbackIcon(item, slotKey),
      colorResolver: (entry) => resolveStoryInlineEntryColor('equipment', entry)
    }))
  })

  getStoryInlineCollection(owner, ['技能列表', 'skills']).forEach(skill => {
    upsertStoryInlineEntityEntry(registry, buildStoryInlineEntityEntry(skill, {
      type: 'skill',
      source,
      nameKeys: ['技能名称', 'name', '名称'],
      fallbackIcon: resolveStoryInlineSkillFallbackIcon(skill),
      preferFallbackIcon: true,
      colorResolver: (entry) => resolveStoryInlineEntryColor('skill', entry)
    }))
  })

  getStoryInlineCollection(owner, ['天赋', 'talents']).forEach(talent => {
    upsertStoryInlineEntityEntry(registry, buildStoryInlineEntityEntry(talent, {
      type: 'talent',
      source,
      nameKeys: ['天赋名称', 'name', '名称'],
      fallbackIcon: resolveStoryInlineTalentFallbackIcon(talent),
      colorResolver: (entry) => resolveStoryInlineEntryColor('talent', entry)
    }))
  })
}

const storyInlineEntityRegistry = computed(() => {
  const registry = new Map()

  collectStoryInlineOwnerEntries(variablePlayerData.value, 'player', registry)

  const npcEntries = variableSystemState.value?.npcs
  if (npcEntries && typeof npcEntries === 'object') {
    Object.values(npcEntries).forEach(npc => collectStoryInlineOwnerEntries(npc, 'npc', registry))
  }

  const entries = Array.from(registry.values()).sort((left, right) => {
    if (right.name.length !== left.name.length) {
      return right.name.length - left.name.length
    }
    return compareStoryInlineEntryPriority(right, left)
  })

  const byFirstChar = new Map()
  entries.forEach(entry => {
    const firstChar = entry.name.charAt(0)
    if (!firstChar) return
    if (!byFirstChar.has(firstChar)) {
      byFirstChar.set(firstChar, [])
    }
    byFirstChar.get(firstChar).push(entry)
  })

  return {
    entries,
    byFirstChar,
    signature: entries.map(entry => ([
      entry.name,
      entry.type,
      entry.source,
      entry.iconKind,
      entry.iconValue,
      entry.iconExplicit ? 1 : 0,
      entry.color
    ].join('\u001f'))).join('\u001e')
  }
})

const storyInlineEntitySignature = computed(() => storyInlineEntityRegistry.value.signature)

// === 按消息级别的实体图标指纹 ===
// 避免全局实体签名变化（NPC 数据更新等）导致所有消息 v-memo 全部失效。
// 不含任何实体名的消息返回常量 ''，不会因实体变化而重渲染；
// 包含实体名的消息返回当前全局签名，只在实体确实变化时才刷新。
//
// 关键性能优化（2026-04-24）：
// 这个函数是 v-memo 的依赖项，每次 storyHistory 触发响应（即每次 push/edit）都会被
// 整个 visibleStoryHistory（最多 N 条）调用，且每次都会做 N × M 次 String.includes
// （N=可见消息数，M=注册实体数，可达 50+）。在 100+ 条历史 + 50+ NPC 时，
// 单次发送可同步阻塞主线程数百毫秒——这是「点击发送 → UI 卡死」的核心源头之一。
// 现增加按消息 id 缓存：相同 (msg.id, msg.content, registry.signature) 命中时直接返回缓存。
const _messageInlineEntitySigCache = new Map() // msgId -> { content, registrySig, value }
function buildMessageInlineEntitySignature(msg) {
  if (!adventureInlineIconRenderEnabled.value) return ''
  const registry = storyInlineEntityRegistry.value
  if (!registry.entries || registry.entries.length === 0) return ''
  const content = msg?.content
  if (!content || typeof content !== 'string') return ''

  const msgId = msg?.id
  if (msgId != null) {
    const cached = _messageInlineEntitySigCache.get(msgId)
    if (cached && cached.content === content && cached.registrySig === registry.signature) {
      return cached.value
    }
  }

  // 快速扫描：消息正文是否包含任何已注册实体名
  const hasMatch = registry.entries.some(entry => content.includes(entry.name))
  const value = hasMatch ? registry.signature : ''

  if (msgId != null) {
    _messageInlineEntitySigCache.set(msgId, { content, registrySig: registry.signature, value })
    // 控制缓存大小，避免无限增长（一般可见消息数远小于此）
    if (_messageInlineEntitySigCache.size > 600) {
      // 删掉最早插入的几条（Map 保持插入顺序）
      const keysIter = _messageInlineEntitySigCache.keys()
      for (let i = 0; i < 100; i += 1) {
        const k = keysIter.next().value
        if (k === undefined) break
        _messageInlineEntitySigCache.delete(k)
      }
    }
  }

  return value
}

// === 消息渲染设置指纹 ===
// 合并所有渲染设置签名为单一数值，用于 v-memo 判定：
// 当任何渲染设置变化时 epoch 递增，触发对应消息重新渲染
// 注意：storyInlineEntitySignature 已从此处移除，改为按消息级别的
// buildMessageInlineEntitySignature() 单独进 v-memo，避免一次实体变化
// 导致所有正文消息全量重渲染（手机端卡顿根因之一）。
const messageRenderSettingsFingerprint = computed(() => {
  return [
    textColorizationSignature.value,
    renderableDisplayRegexSignature.value.user,
    renderableDisplayRegexSignature.value.assistant,
    markdownOnlyRegexSignature.value.user,
    markdownOnlyRegexSignature.value.assistant,
    adventureHtmlRenderEnabled.value ? 1 : 0,
    adventureInlineIconRenderEnabled.value ? 1 : 0
  ].join('\u001d')
})

function isStoryInlineBoundaryChar(char) {
  return !char || !/[A-Za-z0-9_]/.test(char)
}

function isStoryInlineNameBoundaryMatch(text, index, name) {
  if (!STORY_INLINE_ASCII_NAME_RE.test(name)) return true

  const prevChar = text[index - 1] || ''
  const nextChar = text[index + name.length] || ''
  return isStoryInlineBoundaryChar(prevChar) && isStoryInlineBoundaryChar(nextChar)
}

function findStoryInlineEntityEntryAt(text, startIndex) {
  const candidates = storyInlineEntityRegistry.value.byFirstChar.get(text.charAt(startIndex))
  if (!Array.isArray(candidates) || candidates.length === 0) return null

  for (const entry of candidates) {
    if (!text.startsWith(entry.name, startIndex)) continue
    if (!isStoryInlineNameBoundaryMatch(text, startIndex, entry.name)) continue
    return entry
  }

  return null
}

function escapeStoryHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&' + 'amp;')
    .replace(/</g, '&' + 'lt;')
    .replace(/>/g, '&' + 'gt;')
    .replace(/"/g, '&' + 'quot;')
    .replace(/'/g, '&' + '#39;')
}

function getEntityLabelSizeClass(rawName) {
  if (!rawName) return ''
  let w = 0
  for (let i = 0; i < rawName.length; i++) {
    w += (rawName.charCodeAt(i) > 0x7F) ? 2 : 1
  }
  if (w > 12) return ' story-inline-label-xs'
  if (w > 8) return ' story-inline-label-sm'
  if (w > 5) return ' story-inline-label-md'
  return ''
}

function createStoryInlineEntityHtml(entry) {
  const type = escapeStoryHtml(entry.type)
  const source = escapeStoryHtml(entry.source)
  const name = escapeStoryHtml(entry.name)
  const style = entry.color ? ` style="--story-inline-accent: ${escapeStoryHtml(entry.color)};"` : ''
  const labelSizeClass = getEntityLabelSizeClass(entry.name)
  
  let iconHtml = ''
  if (entry.iconKind === 'class') {
    iconHtml = `<i class="${escapeStoryHtml(entry.iconValue)}" aria-hidden="true"></i>`
  } else if (entry.iconKind === 'url') {
    iconHtml = `<img src="${escapeStoryHtml(entry.iconValue)}" alt="${name}" loading="lazy">`
  } else {
    iconHtml = `<span class="story-inline-entity-emoji">${escapeStoryHtml(entry.iconValue)}</span>`
  }

  return `<span class="story-inline-entity" data-inline-entity-type="${type}" data-inline-entity-source="${source}" title="${name}"${style}><span class="story-inline-entity-icon">${iconHtml}</span><span class="story-inline-entity-label${labelSizeClass}">${name}</span></span>`
}

function replaceStoryInlineText(sourceText) {
  if (!sourceText) return ''
  let index = 0
  let bufferStart = 0
  let changed = false
  let result = ''

  while (index < sourceText.length) {
    const entry = findStoryInlineEntityEntryAt(sourceText, index)
    if (!entry) {
      index += 1
      continue
    }

    if (bufferStart < index) {
      result += sourceText.slice(bufferStart, index)
    }

    result += createStoryInlineEntityHtml(entry)
    index += entry.name.length
    bufferStart = index
    changed = true
  }

  if (!changed) return sourceText

  if (bufferStart < sourceText.length) {
    result += sourceText.slice(bufferStart)
  }

  return result
}

function applyStoryInlineEntityIconsToHtml(html) {
  const safeHtml = typeof html === 'string' ? html : String(html ?? '')
  if (!safeHtml || storyInlineEntityRegistry.value.entries.length === 0) {
    return safeHtml
  }

  return processHtmlTextNodes(safeHtml, (text) => {
    return replaceStoryInlineText(text)
  })
}

const dlcVariableDesign = computed(() => store.config?.variableSystem?.dlcVariableDesign || null)

function getAdventureFieldLabel(canonicalPath, fallback) {
  return getDlcVariableDisplayName(dlcVariableDesign.value, canonicalPath, fallback) || fallback
}

const adventureLevelLabel = computed(() => getAdventureFieldLabel('/player/等级', '等级'))
const adventureExpLabel = computed(() => getAdventureFieldLabel('/player/经验', '经验'))
const adventureGoldLabel = computed(() => getAdventureFieldLabel('/player/金币', '金币'))
const adventureJobLabel = computed(() => getAdventureFieldLabel('/player/职业', '职业'))
const adventureRankLabel = computed(() => getAdventureFieldLabel('/player/冒险等级', '冒险者等级'))
const adventureLocationLabel = computed(() => getAdventureFieldLabel('/player/location', '所在地'))
const adventureWeatherLabel = computed(() => getAdventureFieldLabel('/state/天气', '天候'))
const adventureDateLabel = computed(() => getAdventureFieldLabel('/time', '日期'))

const level = computed(() => {
  const p = variablePlayerData.value || {}
  const raw = p.等级 ?? p.level ?? props.characterData?.level ?? runtimeLevelFallback.value ?? 1
  return Math.max(1, Math.floor(Number(raw) || 1))
})

const expMultiplier = computed(() => {
  const p = variablePlayerData.value || {}
  if (p.种族经验倍率 !== undefined) return Number(p.种族经验倍率) || 100
  if (p.经验上限倍率 !== undefined) return Number(p.经验上限倍率) || 100

  const race = props.characterData?.race
  if (race && typeof race === 'object' && race.expMultiplier !== undefined) {
    return Number(race.expMultiplier) || 100
  }

  return 100
})

const expCap = computed(() => {
  return Math.max(1, level.value * expMultiplier.value)
})

const currentExp = computed(() => {
  const p = variablePlayerData.value || {}
  const raw = p.经验 ?? p.exp ?? props.characterData?.exp
  return Math.max(0, Math.floor(Number(raw) || 0))
})

const expPercent = computed(() => {
  const p = variablePlayerData.value || {}
  const hasDynamicExp = p.经验 !== undefined || p.exp !== undefined || props.characterData?.exp !== undefined

  if (hasDynamicExp) {
    return Math.max(0, Math.min(100, Math.floor((currentExp.value / expCap.value) * 100)))
  }

  return Math.max(0, Math.min(100, Math.floor(Number(runtimeExpPercentFallback.value) || 0)))
})

// 从 variableSystemState 获取金币
const gold = computed(() => {
  const p = variablePlayerData.value || {}
  if (p.金币 !== undefined) return p.金币
  if (p.gold !== undefined) return p.gold
  return 0
})

const satiety = ref(85)

const job = computed(() => {
  const p = variablePlayerData.value || {}
  return p.职业 || p.job || props.characterData?.job || '冒险者'
})

const adventureRank = computed(() => {
  const p = variablePlayerData.value || {}
  return p.冒险等级 || p.adventureRank || '无'
})

const dateDisplay = computed(() => {
  // 优先从变量系统获取完整时间字符串 (支持中英文键名)
  const sysState = variableSystemState.value || {}
  const timeFromState = sysState.time || sysState.时间
  const timeFromPlayer = sysState.player?.时间 || sysState.player?.time
  const fullTime = timeFromState || timeFromPlayer
  
  if (fullTime && String(fullTime).trim()) {
    return String(fullTime).trim()
  }
  
  // 回退到本地 ref 拼接
  return `${String(currentYear.value).padStart(4, '0')}年${currentMonth.value}月${currentDayOfMonth.value}日`
})

const WEATHER_DEFAULT = '☀️晴朗'
const WEATHER_ICON_MAP = {
  '晴': '☀️',
  '晴朗': '☀️',
  '晴天': '☀️',
  '多云': '⛅',
  '阴天': '☁️',
  '微风': '🌬️',
  '大风': '💨',
  '小雨': '🌧️',
  '中雨': '🌧️',
  '大雨': '🌧️',
  '暴雨': '⛈️',
  '雷雨': '⛈️',
  '雷暴': '⛈️',
  '小雪': '❄️',
  '中雪': '❄️',
  '大雪': '❄️',
  '薄雾': '🌫️',
  '雾': '🌫️',
  '沙尘': '🌪️'
}

function normalizeWeatherDisplay(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return WEATHER_DEFAULT

  const compact = raw.replace(/\s+/g, '')
  const hasLeadingIcon = /^(☀️|🌤️|⛅|☁️|🌧️|⛈️|🌩️|❄️|🌫️|🌬️|💨|🌪️|🌈|🌙)/.test(compact)
  if (hasLeadingIcon) return compact

  const icon = WEATHER_ICON_MAP[compact] || '🌤️'
  return `${icon}${compact}`
}

const weather = ref(WEATHER_DEFAULT)

const weatherDisplay = computed(() => {
  const stateObj = variableSystemState.value?.state || {}
  const weatherFromState = stateObj.天气 ?? stateObj.weather
  const normalizedStateWeather = normalizeWeatherDisplay(weatherFromState)
  const normalizedRuntimeWeather = normalizeWeatherDisplay(weather.value)

  if (!weatherFromState || String(weatherFromState).trim() === '') {
    return normalizedRuntimeWeather
  }

  if (normalizedStateWeather === WEATHER_DEFAULT && normalizedRuntimeWeather !== WEATHER_DEFAULT) {
    return normalizedRuntimeWeather
  }

  return normalizedStateWeather
})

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

const hpStats = computed(() => {
  const attrs = playerAttrs.value

  if (attrs['HP'] !== undefined) return parseStatValue(attrs['HP'])
  if (attrs['hp'] !== undefined) return parseStatValue(attrs['hp'])
  if (attrs['血量'] !== undefined) {
    const parsed = parseStatValue(attrs['血量'])
    if (typeof attrs['血量'] === 'number') {
      const max = Number(attrs['血量最大值'] ?? attrs['血量上限'] ?? parsed.max)
      return { current: parsed.current, max: max || parsed.max }
    }
    return parsed
  }

  return { current: 50, max: 50 }
})

const mpStats = computed(() => {
  const attrs = playerAttrs.value

  if (attrs['MP'] !== undefined) return parseStatValue(attrs['MP'])
  if (attrs['mp'] !== undefined) return parseStatValue(attrs['mp'])
  if (attrs['魔力'] !== undefined) {
    const parsed = parseStatValue(attrs['魔力'])
    if (typeof attrs['魔力'] === 'number') {
      const max = Number(attrs['魔力最大值'] ?? attrs['魔力上限'] ?? parsed.max)
      return { current: parsed.current, max: max || parsed.max }
    }
    return parsed
  }

  return { current: 20, max: 20 }
})

// 角色状态
const currentStats = computed(() => {
  return {
    hp: Math.min(Math.max(0, hpStats.value.current), hpStats.value.max || 1),
    mp: Math.min(Math.max(0, mpStats.value.current), mpStats.value.max || 1)
  }
})

const maxStats = computed(() => {
  return {
    hp: hpStats.value.max || 50,
    mp: mpStats.value.max || 20
  }
})


// 当前位置
const currentLocation = computed(() => {
  // 1. 尝试从 variableSystem 获取动态位置
  const sysState = variableSystem.getSystemState()
  if (sysState?.location) {
    // location 已经是对象 { region, subRegion, detail, coordinates }
    // 优先显示最详细的位置
    if (sysState.location.detail && sysState.location.detail !== '未知') return sysState.location.detail
    if (sysState.location.subRegion && sysState.location.subRegion !== '未知') return sysState.location.subRegion
    if (sysState.location.region && sysState.location.region !== '未知') return sysState.location.region
  }

  // 2. 回退到出生地数据
  const bp = props.birthplaceData?.birthplace
  if (bp?.regionInfo?.poi?.name) return bp.regionInfo.poi.name
  if (bp?.regionInfo?.subRegion?.name) return bp.regionInfo.subRegion.name
  if (bp?.regionInfo?.mainRegion?.name) return bp.regionInfo.mainRegion.name
  return '布耶纳村'
})

// 地点数据
const locationData = ref({
  name: '布耶纳村',
  rating: 3,
  image: null,
  visited: true
})
const starsRef = ref(null)

const locationVisited = ref(true)

const locationImageStyle = computed(() => {
  if (locationData.value.image) {
    return { backgroundImage: `url(${locationData.value.image})` }
  }
  return { 
    background: 'linear-gradient(135deg, var(--bg-gradient-start) 0%, var(--bg-gradient-end) 100%)',
    filter: 'sepia(0.4)'
  }
})

const minimapGrid = computed(() => {
  void (store.runtimeStoryHistoryVersion)
  const varSystemState = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
  return varSystemState?.minimap_grid || "*\"*\"^\"*\"*\n*F\"\",\"\"F*\n\"\".F~F.\"\"\n\"F.,P,.F\"\n\"\".F~F.\"\"\n*F\"\",\"\"F*\n*\"*\"*\"*\"*"
})

const minimapData = computed(() => {
  void (store.runtimeStoryHistoryVersion)
  const varSystemState = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
  return varSystemState?.minimap_data || null
})

const minimapType = computed(() => {
  void (store.runtimeStoryHistoryVersion)
  const varSystemState = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
  return varSystemState?.minimap_type || 'forest'
})

const minimapTitle = computed(() => {
  void (store.runtimeStoryHistoryVersion)
  const varSystemState = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
  return varSystemState?.minimap_title || '小地图'
})

// 地图缩放控制
const mapZoomLevel = ref(3) // 1-5
const isStarDragging = ref(false)

const currentMapScale = computed(() => {
  // 将 1-5 映射到 0.6 - 1.8 的缩放范围
  const minScale = 0.6
  const maxScale = 1.8
  return minScale + (mapZoomLevel.value - 1) * (maxScale - minScale) / 4
})

function setZoomLevel(level) {
  mapZoomLevel.value = Math.max(1, Math.min(5, level))
  soundManager.playClick()
}

function openMapZoomModal() {
  soundManager.playClick()
  showMinimapZoomModal.value = true
}

function closeMapZoomModal() {
  if (!showMinimapZoomModal.value) return
  soundManager.playClose()
  showMinimapZoomModal.value = false
}

function startStarDrag(e) {
  isStarDragging.value = true
  onStarDrag(e)
}

function stopStarDrag() {
  isStarDragging.value = false
}

function onStarDrag(e) {
  if (!isStarDragging.value) return
  // 计算鼠标/触摸位置相对于容器的百分比
  const container = starsRef.value
  if (!container) return
  
  const rect = container.getBoundingClientRect()
  const clientX = e.touches ? e.touches[0].clientX : e.clientX
  const relativeX = clientX - rect.left
  const width = rect.width
  
  // 计算落在哪个星星上 (0-5)
  let level = Math.ceil((relativeX / width) * 5)
  
  // 限制范围并更新 (防抖处理可省略，直接更新响应快)
  if (level !== mapZoomLevel.value) {
    level = Math.max(1, Math.min(5, level))
    mapZoomLevel.value = level
    // 拖动时不播放音效，以免过于嘈杂，或者可以加节流
  }
}

// 当前事件
const currentEvent = ref({
  title: '',
  description: ''
})

// 历史事件
// 使用 shallowRef 避免深层响应式追踪：每次 .content = '...' 不会触发所有消息重渲染
// 需要 UI 更新时调用 notifyStoryHistoryChange()
const storyHistory = shallowRef([])

// 通知 Vue storyHistory 已变化，触发依赖它的 computed/watcher 重新求值
// 多次调用在同一微任务内会被 Vue 调度器合并为一次渲染
let _storyHistoryNotifyPending = false
function notifyStoryHistoryChange() {
  if (_storyHistoryNotifyPending) return
  _storyHistoryNotifyPending = true
  queueMicrotask(() => {
    _storyHistoryNotifyPending = false
    // 创建浅拷贝数组强制重新触发依赖，比 triggerRef 更安全地避免 Proxy 传播
    storyHistory.value = [...storyHistory.value]
  })
}

// 立即同步通知（用于需要 nextTick 前就看到变化的场景）
function notifyStoryHistoryChangeSync() {
  _storyHistoryNotifyPending = false
  storyHistory.value = [...storyHistory.value]
}

// 获取原始数组，直接操作避免触发浅劫持或 getter 开销
function _getRawStoryHistory() {
  return toRaw(storyHistory.value) || []
}

// === 流式传输 DOM 直写优化 ===
// 流式传输期间完全绕过 Vue 反应性，直接操作 DOM
// 避免每帧 triggerRef → visibleStoryHistory 重建 → v-for diff → 20+ 条 v-memo 求值
function flushStreamingContentToDOM(text) {
  const storyEl = storyScrollRef.value
  if (!storyEl) return false
  // 找最后一个 .message-block.assistant
  const blocks = storyEl.querySelectorAll('.message-block.assistant')
  if (blocks.length === 0) return false
  const lastBlock = blocks[blocks.length - 1]
  const textBody = lastBlock.querySelector('.text-body')
  if (!textBody) return false
  textBody.innerHTML = parseBasicMarkdown(renderEscapedMultilineText(text))
  return true
}

// 优化（2026-04-24）：发送主链上的轻量预检——只看最后两条是否存在
// 「连续同角色 / 占位消息 / 无效消息」即可决定是否需要回退到全量归一化。
// 在 100+ 条历史时，相比 normalizeAdventureStoryHistory 的全量遍历可省 50-200ms。
// 注意：handleUserInput / generateResponse 自身已经会维护尾部正确性，
// 因此绝大多数情况下这里会快速 return changed=false，跳过整个全量归一化。
function checkAdventureStoryHistoryTailDuplicate(messages = []) {
  const list = Array.isArray(messages) ? messages : []
  const len = list.length
  if (len < 2) return { changed: false }

  const last = list[len - 1]
  const prev = list[len - 2]

  // 异常的尾部消息（无效结构 / 占位文本）也需要回退到全量归一化
  if (!last || typeof last !== 'object') return { changed: true, reason: 'invalid_tail' }
  if (!prev || typeof prev !== 'object') return { changed: true, reason: 'invalid_prev' }

  const lastRole = last.role === 'user' || last.role === 'assistant' ? last.role : ''
  const prevRole = prev.role === 'user' || prev.role === 'assistant' ? prev.role : ''
  if (!lastRole || !prevRole) return { changed: true, reason: 'invalid_role' }

  const lastContent = String(last.content ?? '').trim()
  const prevContent = String(prev.content ?? '').trim()

  if (!lastContent || lastContent === '...' || lastContent === '...retrieving...') {
    return { changed: true, reason: 'placeholder_tail' }
  }
  if (!prevContent || prevContent === '...' || prevContent === '...retrieving...') {
    return { changed: true, reason: 'placeholder_prev' }
  }

  if (lastRole === prevRole) {
    return { changed: true, reason: 'consecutive_same_role' }
  }

  return { changed: false }
}

function normalizeAdventureStoryHistory(messages = []) {
  const sourceMessages = Array.isArray(messages) ? messages : []
  const normalizedMessages = []
  const stats = {
    originalCount: sourceMessages.length,
    mergedCount: 0,
    droppedInvalidCount: 0,
    droppedPlaceholderCount: 0
  }

  // 必须使用 toRaw 剥离 Proxy，防止在这大量的操作里触发海量的 getter 响应式依赖追踪
  const rawSourceMessages = toRaw(sourceMessages)
  rawSourceMessages.forEach((item) => {
    if (!item || typeof item !== 'object') {
      stats.droppedInvalidCount += 1
      return
    }

    const role = item.role === 'user' || item.role === 'assistant' ? item.role : ''
    if (!role) {
      stats.droppedInvalidCount += 1
      return
    }

    const content = String(item.content ?? '').trim()
    if (!content || content === '...' || content === '...retrieving...') {
      stats.droppedPlaceholderCount += 1
      return
    }

    const nextMessage = {
      ...item,
      role,
      content
    }

    const previous = normalizedMessages[normalizedMessages.length - 1]
    if (previous && previous.role === nextMessage.role) {
      previous.content = `${previous.content}\n\n${nextMessage.content}`.trim()
      previous.id = nextMessage.id ?? previous.id
      previous.snapshot = nextMessage.snapshot ?? previous.snapshot
      previous.snapshotTime = nextMessage.snapshotTime ?? previous.snapshotTime
      previous.narrativeMemorySnapshot = nextMessage.narrativeMemorySnapshot ?? previous.narrativeMemorySnapshot
      previous.narrativeMemorySnapshotTime = nextMessage.narrativeMemorySnapshotTime ?? previous.narrativeMemorySnapshotTime
      previous.isInitial = Boolean(previous.isInitial || nextMessage.isInitial)
      stats.mergedCount += 1
      return
    }

    normalizedMessages.push(nextMessage)
  })

  return {
    messages: normalizedMessages,
    changed:
      normalizedMessages.length !== sourceMessages.length ||
      stats.mergedCount > 0 ||
      stats.droppedInvalidCount > 0 ||
      stats.droppedPlaceholderCount > 0,
    stats
  }
}

// 用独立变量追踪 storyHistory 长度，避免 shallowRef triggerRef 时
// Vue 误以为 length 也变了（shallowRef 让整个 ref 脏化）
let _lastTrackedStoryHistoryLength = 0

// 监听故事历史变化，当新消息到来时恢复当前可见楼层图片、延迟水合 HTML，并扫描可见的生图按钮
// 注意：因为 storyHistory 是 shallowRef，不能用 watch(() => storyHistory.value.length) —
// triggerRef 会让 Vue 认为整个 ref 脏了，即使 length 没变也会触发 watcher
watch(storyHistory, () => {
  const currentLength = storyHistory.value.length
  if (currentLength === _lastTrackedStoryHistoryLength) return
  _lastTrackedStoryHistoryLength = currentLength

  const latestMessage = storyHistory.value[currentLength - 1]
  const latestRole = latestMessage?.role || ''
  const latestContent = String(latestMessage?.content ?? '')

  // 玩家消息入列时不需要立即触发这些重型后处理；
  // 它们更主要服务于新助手正文，真机高 DPR / 特定分辨率下这里会明显放大点击发送后的首帧卡顿。
  if (latestRole === 'user') {
    return
  }

  // 关键性能优化（2026-04-24）：
  // 占位 AI 消息（content === '...' / '...retrieving...'）入列时也跳过这些重型后处理。
  // 占位消息走的是 writing-indicator 分支，根本不渲染真实正文 HTML，
  // 因此 inline image 恢复 / HTML 水合 / 生图按钮扫描都是完全浪费的工作；
  // 在大量历史 + 启用 inline image / 自动生图时，这部分会同步阻塞主线程数十~数百毫秒，
  // 是「点击发送 → UI 卡死才看到 writing-indicator」的核心源头。
  // 真正的后处理会在主回复完成、占位被替换为正式正文（_streaming → false）后再触发一次。
  if (latestContent === '...' || latestContent === '...retrieving...') {
    return
  }

  if (inlineImageEnabled.value && inlineImageRestoreReady.value) {
    nextTick(() => {
      setTimeout(() => {
        restoreInlineImageStates(visibleStoryHistory.value, {
          immediateBatchSize: INLINE_IMAGE_IMMEDIATE_RESTORE_BATCH_SIZE,
          scheduleRemaining: true
        }).catch((e) => {
          console.warn('[InlineImage] 可见楼层图片恢复失败:', e)
        })
      }, 120)
    })
  }

  if (adventureHtmlRenderEnabled.value) {
    scheduleVisibleHtmlHydration(180, {
      immediateBatchSize: getHtmlHydrationImmediateBatchSize(),
      scheduleRemaining: true,
      preferFocusVisible: true
    })
  }

  if (autoClickImageGenEnabled.value) {
    // 等待 DOM 更新后再扫描；手机端额外补一轮主动视圈扫描
    nextTick(() => {
      setTimeout(() => scanAndObserveInlineGenButtons(), isMobileViewportMode() ? 120 : 300)
      scheduleInlineGenViewportFallbackScan(80)
    })
  }
})

// 可见历史消息 (基于楼层限制)
// 显示限制控制
const currentDisplayLimit = ref(20)
let progressiveDisplayRestoreHandle = null
let progressiveDisplayRestoreUsesIdleCallback = false
let progressiveDisplayRestoreTarget = 0

// 监听设置变化，更新默认限制，但不影响当前已加载的数量（除非重置）
watch(() => themeSettings.value.adventureMessageLimit, (newLimit) => {
  if (newLimit && currentDisplayLimit.value < newLimit) {
    currentDisplayLimit.value = newLimit
  }
}, { immediate: true })

function cancelProgressiveDisplayRestore() {
  if (progressiveDisplayRestoreHandle == null) return

  if (
    progressiveDisplayRestoreUsesIdleCallback &&
    typeof window !== 'undefined' &&
    typeof window.cancelIdleCallback === 'function'
  ) {
    window.cancelIdleCallback(progressiveDisplayRestoreHandle)
  } else {
    clearTimeout(progressiveDisplayRestoreHandle)
  }

  progressiveDisplayRestoreHandle = null
  progressiveDisplayRestoreUsesIdleCallback = false
}

function scheduleProgressiveDisplayRestore(targetLimit, { step = getProgressiveDisplayRestoreStep(), delay = getProgressiveDisplayRestoreDelay() } = {}) {
  const normalizedTarget = Number.isFinite(Number(targetLimit))
    ? Math.max(0, Math.floor(Number(targetLimit)))
    : 0

  progressiveDisplayRestoreTarget = normalizedTarget
  cancelProgressiveDisplayRestore()

  if (normalizedTarget <= 0 || currentDisplayLimit.value >= normalizedTarget) {
    return
  }

  const normalizedStep = Number.isFinite(Number(step))
    ? Math.max(1, Math.floor(Number(step)))
    : getProgressiveDisplayRestoreStep()

  const runRestore = async () => {
    progressiveDisplayRestoreHandle = null
    progressiveDisplayRestoreUsesIdleCallback = false

    const target = progressiveDisplayRestoreTarget
    if (target <= 0 || currentDisplayLimit.value >= target) return

    const keepBottomPinned = isNearBottom(getNearBottomPinnedThreshold())
    currentDisplayLimit.value = Math.min(target, currentDisplayLimit.value + normalizedStep)

    await nextTick()

    if (keepBottomPinned) {
      scrollToBottom(true)
    }

    if (currentDisplayLimit.value < target) {
      scheduleProgressiveDisplayRestore(target, { step: normalizedStep, delay })
      return
    }

    if (inlineImageEnabled.value && inlineImageRestoreReady.value) {
      restoreInlineImageStates(visibleStoryHistory.value, {
        immediateBatchSize: INLINE_IMAGE_IMMEDIATE_RESTORE_BATCH_SIZE,
        scheduleRemaining: true
      }).catch((e) => {
        console.warn('[InlineImage] 渐进恢复楼层后补图失败:', e)
      })
    }

    if (adventureHtmlRenderEnabled.value) {
      scheduleVisibleHtmlHydration(getVisibleHydrationAfterRestoreDelay(), {
        immediateBatchSize: getHtmlHydrationImmediateBatchSize(),
        scheduleRemaining: true,
        preferFocusVisible: true
      })
    }

    if (autoClickImageGenEnabled.value) {
      nextTick(() => {
        scheduleInlineGenViewportFallbackScan(isDynamicMobileResolutionMode() ? 40 : 80)
      })
    }
  }

  const invokeRestore = () => {
    runRestore().catch((err) => {
      console.warn('[AdventureBook] 渐进恢复显示楼层失败:', err)
    })
  }

  if (
    typeof window !== 'undefined' &&
    typeof window.requestIdleCallback === 'function'
  ) {
    progressiveDisplayRestoreUsesIdleCallback = true
    progressiveDisplayRestoreHandle = window.requestIdleCallback(invokeRestore, {
      timeout: Math.max(delay + 400, 800)
    })
  } else {
    progressiveDisplayRestoreUsesIdleCallback = false
    progressiveDisplayRestoreHandle = setTimeout(invokeRestore, delay)
  }
}

const visibleStoryHistory = computed(() => {
  if (!Array.isArray(storyHistory.value)) return []
  // 过滤掉无效消息并截取，强制返回未被 Proxy 包装的普通数组避免不必要的 VNode diff 卡顿
  const history = storyHistory.value
  const limit = currentDisplayLimit.value
  const result = []
  
  // 反向遍历提高性能
  for (let i = history.length - 1; i >= 0 && result.length < limit; i--) {
    const msg = history[i]
    if (msg && typeof msg === 'object') {
      result.unshift(msg)
    }
  }
  
  return result
})

const hasMoreHistory = computed(() => {
  return storyHistory.value && storyHistory.value.length > currentDisplayLimit.value
})

async function loadMoreHistory() {
  if (!storyScrollRef.value) return

  // 用户手动展开历史时，取消启动阶段的渐进恢复，避免两条路径同时修改显示上限
  cancelProgressiveDisplayRestore()
  
  // 记录加载前的滚动位置和高度
  const container = storyScrollRef.value
  const oldScrollHeight = container.scrollHeight
  const oldScrollTop = container.scrollTop
  
  // 增加显示的条数
  const step = 20
  currentDisplayLimit.value += step
  
  await nextTick()
  
  // 修正滚动位置，保持视觉上的位置不变
  const newScrollHeight = container.scrollHeight
  container.scrollTop = oldScrollTop + (newScrollHeight - oldScrollHeight)

  if (inlineImageEnabled.value && inlineImageRestoreReady.value) {
    restoreInlineImageStates(visibleStoryHistory.value, {
      immediateBatchSize: INLINE_IMAGE_IMMEDIATE_RESTORE_BATCH_SIZE,
      scheduleRemaining: true
    }).catch((e) => {
      console.warn('[InlineImage] 展开历史时恢复图片失败:', e)
    })
  }

  if (adventureHtmlRenderEnabled.value) {
    scheduleVisibleHtmlHydration(80, {
      immediateBatchSize: getHtmlHydrationImmediateBatchSize(),
      scheduleRemaining: true,
      preferFocusVisible: true
    })
  }

  if (autoClickImageGenEnabled.value) {
    scheduleInlineGenViewportFallbackScan(40)
    setTimeout(() => scanAndObserveInlineGenButtons(), isMobileViewportMode() ? 80 : 160)
  }
}

// 消息菜单状态
const contextMenu = ref({
  visible: false,
  x: 0,
  y: 0,
  messageIndex: -1
})

// 编辑状态
const editingMessage = ref({
  index: -1,
  content: ''
})

const MESSAGE_LONG_PRESS_MS = 450
const MESSAGE_LONG_PRESS_MOVE_THRESHOLD = 12

let messageLongPressTimer = null
let messageTouchStartPoint = null
let lastLongPressAt = 0
let contextMenuCloseHandler = null

// 周边事件 / 世界大事显示（来自变量系统）
const EVENT_PANEL_MODE_SURROUNDING = 'surrounding'
const EVENT_PANEL_MODE_WORLD = 'world'

function buildWorldEventLocation(eventItem = {}) {
  const directLocation = [
    eventItem?.location,
    eventItem?.area,
    eventItem?.region,
    eventItem?.事件发生位置,
    eventItem?.发生区域
  ].find(value => typeof value === 'string' && value.trim())

  if (directLocation) return directLocation

  const coordinates = eventItem?.coordinates
  if (Array.isArray(coordinates) && coordinates.length >= 2) {
    return `坐标 (${coordinates[0]}, ${coordinates[1]})`
  }

  if (coordinates && typeof coordinates === 'object') {
    const x = coordinates.x ?? coordinates.lng ?? coordinates.lon
    const y = coordinates.y ?? coordinates.lat
    if (x != null && y != null) {
      return `坐标 (${x}, ${y})`
    }
  }

  return ''
}

function buildWorldEventContent(eventItem = {}) {
  const mainContent = (
    eventItem?.content ||
    eventItem?.description ||
    eventItem?.summary ||
    eventItem?.事件内容 ||
    ''
  )

  if (typeof mainContent === 'string' && mainContent.trim()) {
    return mainContent
  }

  const status = eventItem?.status || eventItem?.state || eventItem?.事件状态 || ''
  const importance = eventItem?.importance || eventItem?.impact || eventItem?.重要度 || ''
  return [status ? `状态：${status}` : '', importance ? `影响：${importance}` : '']
    .filter(Boolean)
    .join('\n')
}

const currentEventPanelMode = ref(EVENT_PANEL_MODE_SURROUNDING)

let eventItemLongPressTimer = null
let eventItemTouchStartPayload = null
let skipNextEventItemClick = false

function cloneSurroundingEventList(events = []) {
  return (Array.isArray(events) ? events : []).map((item) => (
    item && typeof item === 'object' ? { ...item } : item
  ))
}

function setSurroundingEvents(events = []) {
  const state = variableSystemState.value
  if (!state || typeof state !== 'object') return []

  const normalized = cloneSurroundingEventList(events)
  state.surrounding_events = normalized

  if ('surroundingEvents' in state) {
    state.surroundingEvents = cloneSurroundingEventList(normalized)
  }
  if ('周边事件' in state) {
    state.周边事件 = cloneSurroundingEventList(normalized)
  }

  return normalized
}

const currentEventPanelTitle = computed(() => (
  currentEventPanelMode.value === EVENT_PANEL_MODE_WORLD ? '世界大事显示' : '周边事件显示'
))

const currentEventPanelToggleTitle = computed(() => (
  currentEventPanelMode.value === EVENT_PANEL_MODE_WORLD ? '切换为周边事件显示' : '切换为世界大事显示'
))

const surroundingEventsDisplay = computed(() => {
  const events = variableSystemState.value?.surrounding_events

  if (Array.isArray(events) && events.length > 0) {
    return events.map((item, idx) => ({
      title: item?.title || item?.事件标题 || `周边事件${idx + 1}`,
      content: item?.content || item?.事件内容 || '',
      location: item?.location || item?.事件发生位置 || '',
      isPlaceholder: false,
      displayMode: EVENT_PANEL_MODE_SURROUNDING,
      sourceIndex: idx
    }))
  }

  return [
    {
      title: '暂无周边事件',
      content: '当前场景暂无可记录的周边事件。',
      location: '',
      isPlaceholder: true,
      displayMode: EVENT_PANEL_MODE_SURROUNDING,
      sourceIndex: -1
    }
  ]
})

const worldEventsDisplay = computed(() => {
  const events = variableSystemState.value?.state?.世界大事

  if (Array.isArray(events) && events.length > 0) {
    return events.map((item, idx) => ({
      title: item?.name || item?.title || item?.事件标题 || `世界大事${idx + 1}`,
      content: buildWorldEventContent(item),
      location: buildWorldEventLocation(item),
      isPlaceholder: false,
      displayMode: EVENT_PANEL_MODE_WORLD,
      sourceIndex: idx,
      sourceId: String(item?.id || '')
    }))
  }

  return [
    {
      title: '暂无世界大事',
      content: '当前世界暂无可记录的世界大事。',
      location: '',
      isPlaceholder: true,
      displayMode: EVENT_PANEL_MODE_WORLD,
      sourceIndex: -1,
      sourceId: ''
    }
  ]
})

const eventPanelDisplayItems = computed(() => (
  currentEventPanelMode.value === EVENT_PANEL_MODE_WORLD
    ? worldEventsDisplay.value
    : surroundingEventsDisplay.value
))

function normalizeQuestPanelColor(value) {
  const raw = String(value ?? '').trim()

  if (/^#([0-9a-fA-F]{6})$/.test(raw)) {
    return raw.toUpperCase()
  }

  const shortHexMatch = raw.match(/^#([0-9a-fA-F]{3})$/)
  if (shortHexMatch) {
    const [r, g, b] = shortHexMatch[1].split('')
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase()
  }

  return '#A65A2A'
}

function normalizeQuestPanelEntry(entry, index = 0) {
  if (typeof entry === 'string') {
    const text = entry.trim()
    return text
      ? {
          任务名字: text,
          任务类型: '未分类',
          任务内容: '',
          任务奖励: '',
          任务颜色: '#A65A2A'
        }
      : null
  }

  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    return null
  }

  return {
    任务名字: (
      entry.任务名字 ||
      entry.任务名 ||
      entry.questName ||
      entry.title ||
      entry.name ||
      `未命名任务${index + 1}`
    ),
    任务类型: (
      entry.任务类型 ||
      entry.类型 ||
      entry.questType ||
      entry.type ||
      entry.category ||
      entry.rank ||
      '未分类'
    ),
    任务内容: (
      entry.任务内容 ||
      entry.内容 ||
      entry.questContent ||
      entry.content ||
      entry.description ||
      entry.details ||
      ''
    ),
    任务奖励: (
      entry.任务奖励 ||
      entry.奖励 ||
      entry.questReward ||
      entry.reward ||
      ''
    ),
    任务颜色: normalizeQuestPanelColor(
      entry.任务颜色 ||
      entry.颜色 ||
      entry.questColor ||
      entry.color
    )
  }
}

function normalizeQuestPanelList(value) {
  if (Array.isArray(value)) {
    return value
      .map((entry, index) => normalizeQuestPanelEntry(entry, index))
      .filter(Boolean)
  }

  const normalized = normalizeQuestPanelEntry(value, 0)
  return normalized ? [normalized] : []
}

const questPanelTasks = computed(() => {
  const player = variableSystemState.value?.player || {}
  const candidates = [
    player.quests,
    player.quest,
    player.任务列表,
    player.任务,
    player.tasks
  ]

  for (const candidate of candidates) {
    if (candidate === undefined) continue

    const normalized = normalizeQuestPanelList(candidate)
    if (normalized.length > 0) {
      return normalized
    }

    if (Array.isArray(candidate)) {
      return []
    }
  }

  return []
})

function getQuestScrollStyle(task = {}) {
  return {
    '--quest-accent': normalizeQuestPanelColor(task.任务颜色)
  }
}

const selectedTaskPopupVisible = ref(false)
const selectedTaskData = ref(null)

function openTaskPopup(task) {
  selectedTaskData.value = task
  selectedTaskPopupVisible.value = true
  soundManager.playClick()
}

function closeTaskPopup() {
  selectedTaskPopupVisible.value = false
  selectedTaskData.value = null
  soundManager.playClick()
}

const showSurroundingEventModal = ref(false)
const activeSurroundingEvent = ref(null)

const activeSurroundingEventSign = computed(() => (
  activeSurroundingEvent.value?.displayMode === EVENT_PANEL_MODE_WORLD ? '—— 世界大事' : '—— 周边见闻'
))

function clearEventItemLongPressTimer() {
  if (!eventItemLongPressTimer) return
  clearTimeout(eventItemLongPressTimer)
  eventItemLongPressTimer = null
}

function isSameEventPanelItem(left = null, right = null) {
  if (!left || !right) return false
  if (left.displayMode !== right.displayMode) return false

  if (left.sourceId && right.sourceId) {
    return left.sourceId === right.sourceId
  }

  return left.sourceIndex === right.sourceIndex && left.title === right.title
}

async function deleteEventPanelItem(eventItem) {
  if (!eventItem || eventItem.isPlaceholder) return

  const itemLabel = eventItem.displayMode === EVENT_PANEL_MODE_WORLD ? '世界大事' : '周边事件'
  const confirmed = await dialog.confirm(`确定要删除${itemLabel}「${eventItem.title}」吗？`)
  if (!confirmed) return

  soundManager.playClick()

  if (eventItem.displayMode === EVENT_PANEL_MODE_WORLD) {
    const currentEvents = variableSystem.getWorldEvents()
    const nextEvents = currentEvents.filter((item, idx) => {
      if (eventItem.sourceId) {
        return String(item?.id || '') !== eventItem.sourceId
      }
      return idx !== eventItem.sourceIndex
    })
    worldEventAnnouncementPreviousEvents = normalizeWorldEventList(nextEvents)
    variableSystem.setWorldEvents(nextEvents)
  } else {
    const currentEvents = Array.isArray(variableSystemState.value?.surrounding_events)
      ? variableSystemState.value.surrounding_events
      : []
    const nextEvents = currentEvents.filter((_, idx) => idx !== eventItem.sourceIndex)
    setSurroundingEvents(nextEvents)
  }

  if (isSameEventPanelItem(activeSurroundingEvent.value, eventItem)) {
    closeSurroundingEventDetail(false)
  }

  await saveGameState({ immediate: true })
  notification.success(`已删除${itemLabel}「${eventItem.title}」`, 2000)
}

function handleEventItemContextMenu(e, eventItem) {
  e.preventDefault()
  void deleteEventPanelItem(eventItem)
}

function handleEventItemTouchStart(e, eventItem) {
  if (!eventItem || eventItem.isPlaceholder || !e.touches || e.touches.length !== 1) return

  const touch = e.touches[0]
  skipNextEventItemClick = false
  eventItemTouchStartPayload = {
    x: touch.clientX,
    y: touch.clientY,
    item: eventItem
  }

  clearEventItemLongPressTimer()
  eventItemLongPressTimer = setTimeout(() => {
    const targetItem = eventItemTouchStartPayload?.item || null
    eventItemTouchStartPayload = null
    clearEventItemLongPressTimer()

    if (!targetItem) return
    skipNextEventItemClick = true
    void deleteEventPanelItem(targetItem)
  }, MESSAGE_LONG_PRESS_MS)
}

function handleEventItemTouchMove(e) {
  if (!eventItemTouchStartPayload || !e.touches || e.touches.length !== 1) return

  const touch = e.touches[0]
  const deltaX = Math.abs(touch.clientX - eventItemTouchStartPayload.x)
  const deltaY = Math.abs(touch.clientY - eventItemTouchStartPayload.y)

  if (deltaX > MESSAGE_LONG_PRESS_MOVE_THRESHOLD || deltaY > MESSAGE_LONG_PRESS_MOVE_THRESHOLD) {
    clearEventItemLongPressTimer()
    eventItemTouchStartPayload = null
  }
}

function handleEventItemTouchEnd() {
  clearEventItemLongPressTimer()
  eventItemTouchStartPayload = null
}

function handleEventItemTouchCancel() {
  clearEventItemLongPressTimer()
  eventItemTouchStartPayload = null
}

function toggleEventPanelMode() {
  currentEventPanelMode.value = (
    currentEventPanelMode.value === EVENT_PANEL_MODE_WORLD
      ? EVENT_PANEL_MODE_SURROUNDING
      : EVENT_PANEL_MODE_WORLD
  )
  soundManager.playClick()
}

function openSurroundingEventDetail(eventItem) {
  if (skipNextEventItemClick) {
    skipNextEventItemClick = false
    return
  }
  if (!eventItem || eventItem.isPlaceholder) return
  soundManager.playClick()
  activeSurroundingEvent.value = eventItem
  showSurroundingEventModal.value = true
}

function closeSurroundingEventDetail(playSound = true) {
  showSurroundingEventModal.value = false
  activeSurroundingEvent.value = null
  if (playSound) {
    soundManager.playClose()
  }
}

// 可用行动
const availableActions = ref([
  { text: '在后山练习魔法', cost: 10, completed: false, locked: false },
  { text: '向洛琪希请教', cost: 5, completed: false, locked: false },
  { text: '帮保罗干农活', cost: 20, completed: false, locked: false }
])

// 获取真实的消息索引
function getRealMessageIndex(visualIndex) {
  if (!storyHistory.value) return 0
  const total = storyHistory.value.length
  const limit = currentDisplayLimit.value
  // 如果总数超过限制，说明发生了截断，偏移量为 total - limit
  // 否则偏移量为 0
  const offset = total > limit ? total - limit : 0
  return visualIndex + offset
}

function getMessageRenderKey(msg, idx) {
  return normalizeMessageRenderKey(msg?.id ?? `msg-${getRealMessageIndex(idx)}`)
}

function messageContainsHtml(msg) {
  return getMessageRenderableMeta(msg).hasRenderableHtml
}

function shouldRenderInitialHtml(msg, idx) {
  if (!msg?.isInitial) return false
  // 仅当初始消息仍是 HTML 片段时才走 HTML 渲染分支；关闭焦点渲染时不再受水合态限制
  if (!messageContainsHtml(msg)) return false
  if (!adventureHtmlRenderEnabled.value) return false
  if (!adventureFocusRenderEnabled.value) return true
  if (!isHtmlMessageHydrated(msg, idx)) return false

  const visibilityState = getHtmlMessageVisibilityState(msg, idx)
  return visibilityState !== 'hidden'
}

function shouldRenderReleasedHtml(msg, idx) {
  if (!msg || msg.content === '...' || msg.content === '...retrieving...') return false
  if (!adventureHtmlRenderEnabled.value) return false
  if (!messageContainsHtml(msg)) return false
  if (!adventureFocusRenderEnabled.value) return false
  if (!isHtmlMessageHydrated(msg, idx)) return false

  return getHtmlMessageVisibilityState(msg, idx) === 'hidden'
}

function getReleasedHtmlContent(msg) {
  if (!msg) return ''

  const { preparedContent, hasRenderableHtml } = getMessageRenderableMeta(msg)

  if (!adventureHtmlRenderEnabled.value || !hasRenderableHtml) {
    return renderPlainText(msg.content, msg.role, preparedContent)
  }

  const previewText = extractHtmlPreviewText(preparedContent)
  const shortPreview = previewText.length > 160 ? `${previewText.slice(0, 160)}…` : previewText
  const previewHtml = shortPreview
    ? `<br><span class="html-release-preview">${escapeHtmlForDiagnostics(shortPreview)}</span>`
    : ''

  // 优先使用缓存的真实渲染高度，保持滚动条长度基本不变；
  // 仅在首次渲染（无缓存）时才按正文长度粗估
  const msgKey = normalizeMessageRenderKey(msg?.id)
  const cachedHeight = msgKey ? _measuredHeightCache.get(msgKey) : 0
  const contentLen = typeof msg.content === 'string' ? msg.content.length : 0
  const estimatedHeight = cachedHeight > 0
    ? cachedHeight
    : Math.min(Math.max(Math.round(contentLen * 0.6), 60), 600)

  return `<div class="html-release-placeholder-wrapper" style="min-height:${estimatedHeight}px"><span class="html-release-placeholder">[离屏HTML内容已延迟渲染]</span>${previewHtml}</div>`
}

// === 正则脚本预编译缓存 ===
const _compiledRegexCache = new Map()
const _COMPILED_REGEX_CACHE_MAX = 200

function _getCompiledRegex(pattern, flags) {
  const cacheKey = `${pattern}|||${flags}`
  let cached = _compiledRegexCache.get(cacheKey)
  if (!cached) {
    cached = new RegExp(pattern, flags)
    _compiledRegexCache.set(cacheKey, cached)
    // 限制缓存大小，淘汰最早的
    if (_compiledRegexCache.size > _COMPILED_REGEX_CACHE_MAX) {
      const firstKey = _compiledRegexCache.keys().next().value
      _compiledRegexCache.delete(firstKey)
    }
  }
  // 重置 lastIndex 以支持全局匹配
  cached.lastIndex = 0
  return cached
}

function applyRegexList(content, scripts) {
  let processed = content
  for (const script of scripts) {
    try {
      let pattern = script.findRegex
      let flags = 'g'

      // 解析 /pattern/flags 格式
      if (pattern.startsWith('/') && pattern.lastIndexOf('/') > 0) {
        const lastSlash = pattern.lastIndexOf('/')
        flags = pattern.substring(lastSlash + 1).trim()
        pattern = pattern.substring(1, lastSlash)
      }

      // 确保包含 g flag，并清理非法字符防止崩溃
      flags = flags.replace(/[^gimsuyv]/gi, '')
      // JS 中 g flag 必须保留，才能进行全局替换
      if (!flags.includes('g')) flags += 'g'
      
      // 去除可能遗留的额外转义或换行
      pattern = pattern.replace(/\\n/g, '\n').replace(/\\r/g, '\r')

      const regex = _getCompiledRegex(pattern, flags)
      // replaceString 支持 $1, $2 等占位符，这是 String.prototype.replace 的原生功能
      // 但需要处理 JSON 转义的换行符等
      let replacement = script.replaceString || ''
      
      // 处理常见的转义字符
      replacement = replacement.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t')

      processed = processed.replace(regex, replacement)
    } catch (e) {
      console.warn(`正则脚本 "${script.scriptName}" 执行失败:`, e)
    }
  }
  return processed
}

function parseRegexBool(value) {
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (['true', '1', 'yes', 'on'].includes(normalized)) return true
    if (['false', '0', 'no', 'off', ''].includes(normalized)) return false
  }
  return Boolean(value)
}

function normalizeRegexPlacement(placement) {
  const source = Array.isArray(placement) ? placement : (placement == null ? [] : [placement])
  return source
    .map(item => {
      const raw = typeof item === 'string' ? item.trim() : item
      if (raw === 1 || raw === '1' || raw === 'Input') return 1
      if (raw === 2 || raw === '2' || raw === 'Output') return 2
      if (raw === 3 || raw === '3' || raw === 'Slash') return 3
      return null
    })
    .filter(v => v !== null)
}

// 正则处理
function processRegex(content, placement, depth = null) {
  if (!store.currentPreset || !store.currentPreset.regex_scripts) return content
  
  const scripts = store.currentPreset.regex_scripts.filter(s => {
    if (parseRegexBool(s.disabled)) return false
    const placements = normalizeRegexPlacement(s.placement)
    if (!placements.includes(placement)) return false

    const isMarkdownOnly = parseRegexBool(s.markdownOnly)
    const isPromptOnly = parseRegexBool(s.promptOnly)
    if (isMarkdownOnly) return false  // Exclude markdownOnly scripts (handled in renderPlainText)
    if (isPromptOnly) return false    // Exclude promptOnly scripts (handled in prompt building)
    
    // 深度过滤
    const minDepth = (s.minDepth === undefined || s.minDepth === null || s.minDepth === '')
      ? null
      : Math.max(0, Math.floor(Number(s.minDepth)))
    const maxDepth = (s.maxDepth === undefined || s.maxDepth === null || s.maxDepth === '')
      ? null
      : Math.max(0, Math.floor(Number(s.maxDepth)))
    const hasDepthLimit = minDepth !== null || maxDepth !== null

    // 无 depth 上下文时，不执行设置了深度限制的脚本
    if (depth === null && hasDepthLimit) return false

    // 语义：
    // - minDepth = x: 跳过最近 x 层，x 层之后生效（depth >= x）
    // - maxDepth = y: 仅最近 y 层生效（depth < y）
    if (depth !== null) {
      if (minDepth !== null && Number.isFinite(minDepth) && depth < minDepth) return false
      if (maxDepth !== null && Number.isFinite(maxDepth) && depth >= maxDepth) return false
    }
    
    return true
  })
  
  return applyRegexList(content, scripts)
}

// 把"预设 regex_scripts + 全局正则 globalRegexScripts"合并成一个数组，
// 供前端 Markdown 显示渲染使用。两者字段结构一致（findRegex / replaceString /
// placement / disabled / markdownOnly / promptOnly / minDepth / maxDepth），
// 全局正则永远叠加在预设之后（与 prompt-utils.resolvePromptRegexScripts 顺序保持一致）。
function getMergedDisplayRegexSource() {
  const presetScripts = Array.isArray(store.currentPreset?.regex_scripts)
    ? store.currentPreset.regex_scripts
    : []
  const globalScripts = Array.isArray(store.globalConfig?.globalRegexScripts)
    ? store.globalConfig.globalRegexScripts
    : []
  if (presetScripts.length === 0 && globalScripts.length === 0) return []
  return [...presetScripts, ...globalScripts]
}

function getDisplayRegexScripts(role) {
  if (!role) return []

  const placement = role === 'user' ? 1 : (role === 'assistant' ? 2 : 0)
  if (placement === 0) return []

  const source = getMergedDisplayRegexSource()
  if (source.length === 0) return []

  return source.filter((s) => {
    if (parseRegexBool(s.disabled)) return false

    const placements = normalizeRegexPlacement(s.placement)
    if (!placements.includes(placement)) return false

    return parseRegexBool(s.markdownOnly)
  })
}

function preprocessRenderableDisplayContent(content, role) {
  let str = content == null ? '' : String(content)

  const displayScripts = getDisplayRegexScripts(role)
  if (displayScripts.length > 0) {
    str = applyRegexList(str, displayScripts)
  }

  return normalizeMarkdownFenceContent(str)
}

const NEWLINE_PRESERVE_TAGS = new Set(['style', 'script', 'pre', 'svg', 'code', 'textarea'])

function processHtmlTextNodes(html, textProcessor) {
  if (!html || typeof html !== 'string') return ''
  
  const tokenRegex = /(<!--[\s\S]*?-->)|(<[^>]+>)|([^<]+)/gi
  let result = ''
  let match
  const tagStack = []
  let skipCount = 0

  while ((match = tokenRegex.exec(html)) !== null) {
    if (match[1]) {
      // Comment
      result += match[1]
    } else if (match[2]) {
      // Tag
      const tagStr = match[2]
      const tagMatch = tagStr.match(/^<\/?([a-z0-9-]+)/i)
      if (tagMatch) {
        const tagName = tagMatch[1].toLowerCase()
        const isClosing = tagStr.startsWith('</')
        const isSelfClosing = tagStr.endsWith('/>')
        
        let shouldSkip = NEWLINE_PRESERVE_TAGS.has(tagName)
        if (!isClosing && !isSelfClosing) {
          if (tagStr.includes('story-inline-entity')) {
            const classMatch = tagStr.match(/class=["'][^"']*story-inline-entity[^"']*["']/i)
            if (classMatch) {
              shouldSkip = true
            }
          }
        }

        if (!isClosing && !isSelfClosing) {
          tagStack.push({ name: tagName, skip: shouldSkip })
          if (shouldSkip) skipCount++
        } else if (isClosing) {
          let idx = tagStack.length - 1
          while (idx >= 0 && tagStack[idx].name !== tagName) {
            idx--
          }
          if (idx !== -1) {
            for (let i = tagStack.length - 1; i >= idx; i--) {
              if (tagStack[i].skip) skipCount--
            }
            tagStack.length = idx
          }
        }
      }
      result += tagStr
    } else if (match[3]) {
      // Text
      let text = match[3]
      if (skipCount === 0) {
        text = textProcessor(text)
      }
      result += text
    }
  }
  return result
}

// 仅在“文本节点”中转换换行，避免把结构化 HTML 的缩进空白变成 <br> 导致 Grid/Flex 错位
function convertNewlinesInHtmlTextNodes(html) {
  if (!html || typeof html !== 'string') return ''
  return processHtmlTextNodes(html, (text) => {
    if (!text.includes('\n')) return text
    // 纯缩进/空白换行保持原样，避免在标签之间生成 <br>
    if (!text.trim()) return text
    return text.replace(/\n/g, '<br>')
  })
}

function escapeHtmlForDiagnostics(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

const RENDERABLE_WRAPPER_HINT_RE = /^(?:```(?:[a-zA-Z0-9_+-]+)?|<(?:!doctype|html|head|body|style|script|div|section|article|main|header|footer|nav|aside|table|form|svg|canvas|iframe|dialog|details)\b|<!--\s*(?:adventure-html|html-render|enable-html-render|front-end-assistant)\s*-->)/i
const RENDERABLE_HTML_TAG_NAMES = new Set([
  'a', 'article', 'aside', 'audio', 'blockquote', 'br', 'button', 'canvas', 'caption',
  'code', 'col', 'colgroup', 'details', 'dialog', 'div', 'em', 'fieldset', 'figcaption',
  'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'i',
  'iframe', 'img', 'input', 'label', 'li', 'main', 'nav', 'ol', 'option', 'p', 'picture',
  'pre', 'section', 'select', 'small', 'source', 'span', 'strong', 'style', 'sub',
  'summary', 'sup', 'svg', 'table', 'tbody', 'td', 'textarea', 'tfoot', 'th', 'thead',
  'tr', 'u', 'ul', 'video'
])
const NON_RENDERABLE_PSEUDO_TAG_NAMES = new Set([
  'analysis',
  'answer',
  'branch',
  'branches',
  'content',
  'think',
  'thought',
  'thinking',
  'variables'
])
const HTML_TAG_CANDIDATE_RE = /<\/?([a-z][a-z0-9:_-]*)\b[^>]*>/gi
const HTMLISH_ATTRIBUTE_RE = /\s(?:class|id|style|src|href|alt|title|width|height|type|value|name|placeholder|role|target|rel|disabled|checked|selected|controls|autoplay|loop|muted|poster|loading|slot|aria-[\w-]+|data-[\w-]+|on[a-z]+)\b(?:\s*=|\s|>|\/>)/i

function decodeRenderableEscapes(text) {
  return String(text ?? '')
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'")
    .replace(/\\\\/g, '\\')
}

function unwrapRenderableQuotedContent(content) {
  let text = String(content ?? '')
  if (!text) return text

  const quotePairs = [
    ['"', '"'],
    ["'", "'"],
    ['“', '”'],
    ['‘', '’']
  ]

  for (let pass = 0; pass < 2; pass += 1) {
    const trimmed = text.trim()
    let unwrapped = false

    for (const [leftQuote, rightQuote] of quotePairs) {
      if (!trimmed.startsWith(leftQuote) || !trimmed.endsWith(rightQuote) || trimmed.length <= (leftQuote.length + rightQuote.length)) {
        continue
      }

      const inner = decodeRenderableEscapes(trimmed.slice(leftQuote.length, trimmed.length - rightQuote.length).trim())
      if (!RENDERABLE_WRAPPER_HINT_RE.test(inner)) {
        continue
      }

      text = inner
      unwrapped = true
      break
    }

    if (!unwrapped) break
  }

  return text
}

function renderEscapedMultilineText(text) {
  return escapeHtmlForDiagnostics(text).replace(/\n/g, '<br>')
}

// 基础 Markdown 语法解析：将已 escape 的纯文本中的 markdown 标记转为 HTML
// 在 escapeHtml 之后调用，确保安全性（用户内容已转义）
function parseBasicMarkdown(escapedHtml) {
  if (!escapedHtml) return escapedHtml

  let result = escapedHtml

  // 1. 加粗+斜体: ***text*** 或 ___text___
  //    注意：escape 后 * 不变，但 _ 也不变
  result = result.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
  result = result.replace(/___(.+?)___/g, '<strong><em>$1</em></strong>')

  // 2. 加粗: **text** 或 __text__
  result = result.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  result = result.replace(/__(.+?)__/g, '<strong>$1</strong>')

  // 3. 斜体: *text* 或 _text_
  //    避免误匹配：要求 * 或 _ 前后不是字母数字（防止 a_b_c 被误解析）
  result = result.replace(/(?<![a-zA-Z0-9_])\*([^\s*](?:.*?[^\s*])?)\*(?![a-zA-Z0-9_])/g, '<em>$1</em>')
  result = result.replace(/(?<![a-zA-Z0-9_])_([^\s_](?:.*?[^\s_])?)_(?![a-zA-Z0-9_])/g, '<em>$1</em>')

  // 4. 删除线: ~~text~~
  result = result.replace(/~~(.+?)~~/g, '<del>$1</del>')

  // 5. 行内代码: `code`（在已 escape 的文本中 ` 保持原样）
  result = result.replace(/`([^`]+?)`/g, '<code>$1</code>')

  return result
}

function extractHtmlPreviewText(html) {
  return String(html ?? '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function containsRenderableHtml(content) {
  if (!content || typeof content !== 'string') return false

  const source = String(content)
  if (!/[<>]/.test(source)) return false

  const normalizedSource = source.trim()
  if (RENDERABLE_WRAPPER_HINT_RE.test(normalizedSource)) return true

  HTML_TAG_CANDIDATE_RE.lastIndex = 0
  let recognizedTagCount = 0
  let match

  while ((match = HTML_TAG_CANDIDATE_RE.exec(source)) !== null) {
    const rawTagName = String(match[1] || '').toLowerCase()
    const tagName = rawTagName.split(':').pop()
    if (!tagName || NON_RENDERABLE_PSEUDO_TAG_NAMES.has(tagName)) continue

    const tagText = match[0]
    const isKnownHtmlTag = RENDERABLE_HTML_TAG_NAMES.has(tagName)
    const isCustomElement = rawTagName.includes('-')
    const hasHtmlishAttribute = HTMLISH_ATTRIBUTE_RE.test(tagText)

    if (hasHtmlishAttribute || isCustomElement) {
      return true
    }

    if (isKnownHtmlTag) {
      recognizedTagCount += 1
      if (recognizedTagCount >= 2) {
        return true
      }
    }
  }

  return false
}

function convertLegacyInitialContentToPlainText(content) {
  const source = String(content ?? '')
  if (!containsRenderableHtml(source)) return source

  return source
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p\s*>/gi, '\n')
    .replace(/<\/div\s*>/gi, '\n')
    .replace(/<\/h[1-6]\s*>/gi, '\n')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/\r/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function detectHtmlRenderIssues(rawHtml, renderedHtml) {
  if (!rawHtml || !renderedHtml) return []

  const issues = []

  // 1) 容器内出现由格式换行产生的 <br>，常导致 Grid/Flex 排版错位
  const strayBreakInContainerPattern =
    /<(?:div|section|article|header|footer|main|aside|nav|ul|ol|table|tbody|thead|tr|form|fieldset)[^>]*>\s*<br\s*\/?>\s*<(?:div|section|article|header|footer|main|aside|nav|ul|ol|table|p)\b/i
  if (strayBreakInContainerPattern.test(renderedHtml)) {
    issues.push('结构化容器中出现了额外换行节点（<br>），可能导致网格/弹性布局错位。')
  }

  // 2) 含完整页面标签但以片段方式注入，容易与宿主样式冲突
  const fullPageTagPattern = /<\/?(?:html|head|body)\b/i
  if (fullPageTagPattern.test(rawHtml) && !/<!doctype\s+html/i.test(rawHtml)) {
    issues.push('检测到页面级标签（html/head/body）片段注入，建议改为 iframe 隔离渲染。')
  }

  return issues
}

function buildRenderDiagnosticsHtml(issues) {
  if (!Array.isArray(issues) || issues.length === 0) return ''

  const listItems = issues
    .map((issue) => `<li>${escapeHtmlForDiagnostics(issue)}</li>`)
    .join('')

  return `<div class="render-diagnostic" data-render-diagnostic="true">
    <div class="render-diagnostic-title">⚠ 检测到渲染风险</div>
    <ul>${listItems}</ul>
  </div>`
}

// 规范化 Markdown 围栏：去除 ```html / ``` 包裹符号，避免原样露出
function normalizeMarkdownFenceContent(content) {
  if (content == null) return ''
  let text = unwrapRenderableQuotedContent(String(content))
  if (!text.includes('```')) return text

  // 1. 去掉开头代码围栏（支持 ```html / ``` / ```lang，允许前导空白和可选换行）
  text = text.replace(/^\s*```(?:[a-zA-Z0-9_+-]+)?[ \t]*(?:\r?\n)?/i, '')
  // 2. 去掉结尾代码围栏（允许尾部空白和可选换行）
  text = text.replace(/(?:\r?\n)?[ \t]*```[ \t]*\s*$/i, '')

  // 3. 兜底：清理任何独立行的围栏标记（流式输出中常出现；也捕获行内仅为 ```lang 的残留）
  text = text.replace(/^[ \t]*```(?:[a-zA-Z0-9_+-]+)?[ \t]*$/gim, '')

  // 4. 额外兜底：清理行首紧跟的 ```lang 标记（如 "```html\n内容" 被流式分割后只剩 "```html" 在行首）
  //    此正则仅匹配行首的围栏标记后紧跟换行的情况，避免误伤正文
  text = text.replace(/^```(?:[a-zA-Z0-9_+-]+)?(?:\r?\n)/gim, '')

  // 5. 清理末尾孤立的 ``` （可能被流式截断后残留）
  text = text.replace(/```\s*$/g, '')

  // 6. 清理开头孤立的 ``` （可能被流式截断后残留在开头）
  text = text.replace(/^\s*```/g, '')

  return text.trim()
}

function stripStructuredStoryContentForPrompt(content) {
  if (content == null) return ''
  let text = normalizeMarkdownFenceContent(String(content))

  const contentMatches = Array.from(text.matchAll(/<content\b[^>]*>([\s\S]*?)<\/content>/gi))
  if (contentMatches.length > 0) {
    text = contentMatches
      .map(match => String(match[1] ?? '').trim())
      .filter(Boolean)
      .join('\n\n')
  }

  text = text
    .replace(/<branches\b[^>]*>[\s\S]*?<\/branches>/gi, '')
    .replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi, '')
    .replace(/<\/?content\b[^>]*>/gi, '')

  return text.trim()
}

function getAssistantMessagesForPrompt(sourceHistory = []) {
  return (Array.isArray(sourceHistory) ? sourceHistory : [])
    .filter(msg => (
      msg?.role === 'assistant' &&
      !msg?.isInitial &&
      typeof msg?.content === 'string' &&
      msg.content !== '...' &&
      msg.content !== '...retrieving...'
    ))
}

function getLatestAssistantStoryTextForPrompt(sourceHistory = []) {
  const latestMessage = getAssistantMessagesForPrompt(sourceHistory).slice(-1)[0]
  return latestMessage ? stripStructuredStoryContentForPrompt(latestMessage.content) : ''
}

function getRecentAssistantStoryTextForPrompt(sourceHistory = [], layerCount = 1) {
  return getPromptHistoryText(sourceHistory, layerCount)
}

const messageRenderCache = new WeakMap()
const MESSAGE_RENDER_CACHE_SYMBOL = Symbol('adventureMessageRenderCache')

const renderableDisplayRegexSignature = computed(() => {
  const scripts = getMergedDisplayRegexSource()
  if (scripts.length === 0) {
    return '[]'
  }

  return scripts.map((script) => [
    script.scriptName,
    script.findRegex,
    script.replaceString,
    script.disabled,
    script.markdownOnly,
    script.promptOnly,
    normalizeRegexPlacement(script.placement || []).join(',')
  ].join('\u001f')).join('\u001e')
})

const markdownOnlyRegexSignature = computed(() => {
  const scripts = getMergedDisplayRegexSource()
  if (scripts.length === 0) {
    return { user: '', assistant: '' }
  }

  const buildForPlacement = (placement) => {
    return scripts
      .filter(s => {
        if (parseRegexBool(s.disabled)) return false

        const placements = normalizeRegexPlacement(s.placement)
        if (!placements.includes(placement)) return false

        const isMarkdownOnly = parseRegexBool(s.markdownOnly)
        // 仅 markdownOnly 或同时开启 markdownOnly+promptOnly 的脚本都需要在显示端运行
        return isMarkdownOnly
      })
      .map(s => [
        s.scriptName,
        s.findRegex,
        s.replaceString,
        s.disabled,
        s.markdownOnly,
        s.promptOnly,
        normalizeRegexPlacement(s.placement || []).join(',')
      ].join('\u001f'))
      .join('\u001e')
  }

  return {
    user: buildForPlacement(1),
    assistant: buildForPlacement(2)
  }
})

function getMessageRenderCacheEntry(msg) {
  if (!msg || typeof msg !== 'object') return null

  const symbolEntry = msg[MESSAGE_RENDER_CACHE_SYMBOL]
  if (symbolEntry && typeof symbolEntry === 'object') {
    return symbolEntry
  }

  let entry = messageRenderCache.get(msg)
  if (!entry) {
    entry = {}
    try {
      Object.defineProperty(msg, MESSAGE_RENDER_CACHE_SYMBOL, {
        value: entry,
        configurable: true
      })
    } catch {
      messageRenderCache.set(msg, entry)
    }
  }

  return entry
}

function getMessageRenderableMeta(msg) {
  if (!msg || typeof msg.content !== 'string') {
    return {
      preparedContent: '',
      hasRenderableHtml: false
    }
  }

  const entry = getMessageRenderCacheEntry(msg)
  const role = msg.role || ''
  if (
    entry?.renderableMeta &&
    entry.renderableMeta.content === msg.content &&
    entry.renderableMeta.role === role &&
    entry.renderableMeta.regexSig === renderableDisplayRegexSignature.value
  ) {
    return entry.renderableMeta
  }

  const preparedContent = preprocessRenderableDisplayContent(msg.content, role)
  const meta = {
    content: msg.content,
    role,
    regexSig: renderableDisplayRegexSignature.value,
    preparedContent,
    hasRenderableHtml: containsRenderableHtml(preparedContent)
  }

  if (entry) {
    entry.renderableMeta = meta
  }

  return meta
}

function getRenderedPlainText(msg) {
  if (!msg) return ''

  // === 流式传输快速路径 ===
  // 流式传输中跳过 display regex、文本染色、实体图标等重型处理，
  // 只做基础文本转义和换行，避免每个 SSE chunk 都触发完整渲染管线卡死手机端
  if (msg._streaming) {
    const text = msg.content == null ? '' : String(msg.content)
    return parseBasicMarkdown(renderEscapedMultilineText(text))
  }

  const renderableMeta = getMessageRenderableMeta(msg)
  const entry = getMessageRenderCacheEntry(msg)
  if (!entry) {
    let html = renderPlainText(msg?.content, msg?.role, renderableMeta.preparedContent, null, msg)
    if (msg.id && inlineImageEnabled.value) {
      html = processInlineImageTags(html, msg)
    }
    return html
  }

  const role = msg.role
  const regexSig = role === 'user'
    ? markdownOnlyRegexSignature.value.user
    : role === 'assistant'
      ? markdownOnlyRegexSignature.value.assistant
      : ''

  // 正文生图渲染签名改为"当前消息级"，避免一张图状态变化牵连所有正文块一起重渲染
  const inlineImgSig = inlineImageEnabled.value
    ? buildInlineImageRenderSignature(msg)
    : ''

  // 按消息级别的实体指纹：不含实体引用的消息返回 ''，不因全局实体变化而失效
  const msgEntitySig = buildMessageInlineEntitySignature(msg)

  if (
    entry.type === 'plain' &&
    entry.content === msg.content &&
    entry.role === role &&
    entry.regexSig === regexSig &&
    entry.htmlRenderEnabled === adventureHtmlRenderEnabled.value &&
    entry.inlineImgSig === inlineImgSig &&
    entry.textColorizationSig === textColorizationSignature.value &&
    entry.inlineIconRenderEnabled === adventureInlineIconRenderEnabled.value &&
    entry.storyInlineSig === msgEntitySig
  ) {
    return entry.html
  }

  let html = renderPlainText(msg.content, role, renderableMeta.preparedContent, renderableMeta.hasRenderableHtml, msg)
  // 正文生图标签处理
  if (msg.id && inlineImageEnabled.value) {
    html = processInlineImageTags(html, msg)
  }
  
  entry.type = 'plain'
  entry.content = msg.content
  entry.role = role
  entry.regexSig = regexSig
  entry.htmlRenderEnabled = adventureHtmlRenderEnabled.value
  entry.inlineImgSig = inlineImgSig
  entry.textColorizationSig = textColorizationSignature.value
  entry.inlineIconRenderEnabled = adventureInlineIconRenderEnabled.value
  entry.storyInlineSig = msgEntitySig
  entry.html = html

  return html
}

function getRenderedHtmlContent(msg) {
  if (!msg) return ''

  const renderableMeta = getMessageRenderableMeta(msg)
  const entry = getMessageRenderCacheEntry(msg)
  if (!entry) {
    let html = renderHtmlContent(
      msg?.content,
      msg?.role,
      renderableMeta.preparedContent,
      renderableMeta.hasRenderableHtml
    )
    if (msg.id && inlineImageEnabled.value) {
      html = processInlineImageTags(html, msg)
    }
    return html
  }

  const inlineImgSig = inlineImageEnabled.value
    ? buildInlineImageRenderSignature(msg)
    : ''

  if (
    entry.type === 'initial' &&
    entry.content === msg.content &&
    entry.htmlRenderEnabled === adventureHtmlRenderEnabled.value &&
    entry.textColorizationSig === textColorizationSignature.value &&
    entry.inlineImgSig === inlineImgSig
  ) {
    return entry.html
  }

  let html = renderHtmlContent(
    msg.content,
    msg.role,
    renderableMeta.preparedContent,
    renderableMeta.hasRenderableHtml
  )
  // 正文生图标签处理
  if (msg.id && inlineImageEnabled.value) {
    html = processInlineImageTags(html, msg)
  }
  
  entry.type = 'initial'
  entry.content = msg.content
  entry.htmlRenderEnabled = adventureHtmlRenderEnabled.value
  entry.textColorizationSig = textColorizationSignature.value
  entry.inlineImgSig = inlineImgSig
  entry.html = html

  return html
}

// 合并换行转换与实体图标替换为单次 HTML 文本节点扫描，
// 避免对同一段 HTML 做两次 processHtmlTextNodes 全量扫描
function convertNewlinesAndInlineEntitiesInHtmlTextNodes(html) {
  if (!html || typeof html !== 'string') return ''
  const doInlineEntities = adventureInlineIconRenderEnabled.value && storyInlineEntityRegistry.value.entries.length > 0
  return processHtmlTextNodes(html, (text) => {
    let result = text
    if (text.includes('\n') && text.trim()) {
      result = result.replace(/\n/g, '<br>')
    }
    if (doInlineEntities) {
      result = replaceStoryInlineText(result)
    }
    return result
  })
}

// 方法
function renderPlainText(content, role, preparedContent = null, hasRenderableHtml = null, message = null) {
  if (content == null) return ''
  const str = preparedContent ?? preprocessRenderableDisplayContent(content, role)

  if (role === 'assistant' && hasBattleTags(str)) {
    const rendered = renderBattleTaggedPlainText(str, message)
    const colorizedHtml = applyAdventureTextColorization(rendered)
    return adventureInlineIconRenderEnabled.value ? applyStoryInlineEntityIconsToHtml(colorizedHtml) : colorizedHtml
  }

  if (!adventureHtmlRenderEnabled.value) {
    const plainHtml = applyAdventureTextColorization(parseBasicMarkdown(renderEscapedMultilineText(str)))
    return adventureInlineIconRenderEnabled.value ? applyStoryInlineEntityIconsToHtml(plainHtml) : plainHtml
  }

  const resolvedHasRenderableHtml = typeof hasRenderableHtml === 'boolean'
    ? hasRenderableHtml
    : containsRenderableHtml(str)

  let rendered = ''

  if (!resolvedHasRenderableHtml) {
    rendered = parseBasicMarkdown(renderEscapedMultilineText(str))
    const colorizedHtml = applyAdventureTextColorization(rendered)
    return adventureInlineIconRenderEnabled.value ? applyStoryInlineEntityIconsToHtml(colorizedHtml) : colorizedHtml
  }

  // HTML 正文：合并换行转换 + 实体图标为单次 processHtmlTextNodes 扫描
  if (adventureInlineIconRenderEnabled.value && storyInlineEntityRegistry.value.entries.length > 0) {
    rendered = convertNewlinesAndInlineEntitiesInHtmlTextNodes(str)
    return applyAdventureTextColorization(rendered)
  }

  // HTML 正文无实体图标时，仅做换行转换
  rendered = convertNewlinesInHtmlTextNodes(str)
  return applyAdventureTextColorization(rendered)
}

// 渲染初始 HTML 内容（人生序章等），不做换行转换
function renderHtmlContent(content, role = 'assistant', preparedContent = null, hasRenderableHtml = null) {
  if (content == null) return ''
  const str = preparedContent ?? preprocessRenderableDisplayContent(String(content), role)
  const resolvedHasRenderableHtml = typeof hasRenderableHtml === 'boolean'
    ? hasRenderableHtml
    : containsRenderableHtml(str)

  const rendered = resolvedHasRenderableHtml
    ? convertNewlinesInHtmlTextNodes(str)
    : renderEscapedMultilineText(str)

  const issues = resolvedHasRenderableHtml ? detectHtmlRenderIssues(str, rendered) : []
  if (issues.length > 0) {
    console.warn('[AdventureBook] 初始 HTML 渲染风险:', issues)
    return applyAdventureTextColorization(`${buildRenderDiagnosticsHtml(issues)}${rendered}`)
  }

  return applyAdventureTextColorization(rendered)
}

function getCharacterTitle() {
  const race = props.characterData?.race?.name || ''
  return race ? race : '无职转生者'
}

const OPTION_TEXT_ATTRS = [
  'data-option-text',
  'data-option',
  'data-text',
  'data-quick-reply',
  'data-quickreply',
  'data-send',
  'data-choice',
  'data-message',
  'data-value'
]

const OPTION_MARKER_ATTRS = [...OPTION_TEXT_ATTRS, 'data-fill-input', 'data-input']

function normalizeOptionText(text) {
  return String(text ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function hasOptionMarker(el) {
  if (!(el instanceof HTMLElement)) return false
  return OPTION_MARKER_ATTRS.some(attr => el.hasAttribute(attr))
}

function isOptionLikeClass(el) {
  if (!(el instanceof HTMLElement)) return false
  const classText = (el.getAttribute('class') || '').toLowerCase()
  if (!classText) return false
  const tokens = classText.split(/\s+/).filter(Boolean)
  return tokens.some(token => /(^|[-_])(option|choice|quick-reply|quickreply|reply-option|option-link)([-_]|$)/.test(token))
}

function isDisabledOptionElement(el) {
  if (!(el instanceof HTMLElement)) return true
  const ariaDisabled = (el.getAttribute('aria-disabled') || '').toLowerCase() === 'true'
  const classText = (el.getAttribute('class') || '').toLowerCase()
  return el.matches(':disabled') || ariaDisabled || classText.includes('disabled')
}

function extractOptionText(el) {
  if (!(el instanceof HTMLElement)) return ''

  for (const attr of OPTION_TEXT_ATTRS) {
    const attrValue = el.getAttribute(attr)
    const normalized = normalizeOptionText(attrValue)
    if (normalized) return normalized
  }

  const ariaLabel = normalizeOptionText(el.getAttribute('aria-label'))
  if (ariaLabel) return ariaLabel

  const text = normalizeOptionText(el.textContent)
  if (!text) return ''

  // 防止误命中大段正文（显式 marker 不受该限制）
  if (!hasOptionMarker(el) && text.length > 300) {
    return ''
  }

  return text
}

function fillInputWithOptionText(text, mode = 'append') {
  const optionText = normalizeOptionText(text)
  if (!optionText) return false

  const current = String(inputText.value || '')
  let nextValue = optionText

  if (mode === 'append' && current.trim()) {
    const separator = /\s$/.test(current) ? '' : ' '
    nextValue = `${current}${separator}${optionText}`
  } else if (mode === 'append_line' && current.trim()) {
    const separator = /\n\s*$/.test(current) ? '' : '\n'
    nextValue = `${current}${separator}${optionText}`
  }

  inputText.value = nextValue

  nextTick(() => {
    const inputEl = inputRef.value
    if (!inputEl) return
    inputEl.focus()

    const cursorPos = inputEl.value.length
    if (typeof inputEl.setSelectionRange === 'function') {
      inputEl.setSelectionRange(cursorPos, cursorPos)
    }
  })

  return true
}

function applyPendingAdventureInputText() {
  const pendingText = String(store.pendingAdventureInputText || '').trim()
  if (!pendingText) return false
  if (store.isBookOpen !== true) return false

  const currentText = String(inputText.value || '').trim()
  if (currentText && currentText.includes(pendingText)) {
    if (typeof store.clearPendingAdventureInputText === 'function') {
      store.clearPendingAdventureInputText()
    }
    return true
  }

  const applied = fillInputWithOptionText(
    pendingText,
    currentText ? 'append_line' : 'replace'
  )

  if (applied && typeof store.clearPendingAdventureInputText === 'function') {
    store.clearPendingAdventureInputText()
  }

  return applied
}

function scheduleApplyPendingAdventureInputText() {
  nextTick(() => {
    applyPendingAdventureInputText()
  })
}

watch(
  () => store.pendingAdventureInputText,
  (pendingText) => {
    if (!String(pendingText || '').trim()) return
    if (store.isBookOpen !== true) return
    scheduleApplyPendingAdventureInputText()
  },
  { immediate: true }
)

watch(
  () => store.isBookOpen,
  (opened) => {
    if (opened !== true) return
    if (!String(store.pendingAdventureInputText || '').trim()) return
    scheduleApplyPendingAdventureInputText()
  },
  { immediate: true }
)

function resolveOptionElement(target, markdownRoot) {
  let current = target instanceof HTMLElement ? target : null

  while (current && current !== markdownRoot) {
    if (hasOptionMarker(current) || isOptionLikeClass(current)) {
      return current
    }
    current = current.parentElement
  }

  if (markdownRoot && (hasOptionMarker(markdownRoot) || isOptionLikeClass(markdownRoot))) {
    return markdownRoot
  }

  return null
}

function handleStoryOptionClick(event) {
  const target = event.target
  if (!(target instanceof HTMLElement)) return

  const battleStartBtn = target.closest('[data-battle-start]')
  if (battleStartBtn) {
    event.preventDefault()
    event.stopPropagation()
    const key = battleStartBtn.getAttribute('data-battle-start') || ''
    const entry = inlineBattlePayloadRegistry.get(key)
    const payload = entry?.payload || entry
    if (payload) {
      soundManager.playClick()
      openBattleInitModal(payload, {
        registryKey: key,
        source: entry?.source || '',
        messageId: entry?.messageId ?? null
      })
    }
    return
  }

  // === 正文生图放大按钮点击检测 ===
  const zoomBtn = target.closest('[data-inline-image-zoom]')
  if (zoomBtn) {
    event.preventDefault()
    event.stopPropagation()
    const url = zoomBtn.getAttribute('data-inline-image-zoom')
    if (url) {
      openInlineImageZoom(url)
    }
    return
  }

  // === 正文生图重新生成按钮点击检测 ===
  const regenBtn = target.closest('[data-inline-image-regen-prompt]')
  if (regenBtn) {
    event.preventDefault()
    event.stopPropagation()
    const prompt = regenBtn.getAttribute('data-inline-image-regen-prompt')
    const msgId = regenBtn.getAttribute('data-inline-image-regen-msgid')
    const key = regenBtn.getAttribute('data-inline-image-regen-key')
    if (prompt && msgId && key) {
      soundManager.playClick()
      handleInlineImageRegenerate(prompt, Number(msgId), key)
    }
    return
  }

  // === 正文生图按钮点击检测 ===
  const inlineImgBtn = target.closest('[data-inline-image-prompt]')
  if (inlineImgBtn) {
    event.preventDefault()
    event.stopPropagation()
    const prompt = inlineImgBtn.getAttribute('data-inline-image-prompt')
    const msgId = inlineImgBtn.getAttribute('data-inline-image-msgid')
    if (prompt && msgId) {
      soundManager.playClick()
      handleInlineImageGenerate(prompt, Number(msgId))
    }
    return
  }

  const historyRoot = event.currentTarget
  if (!(historyRoot instanceof HTMLElement)) return

  const plainTextRoot = target.closest('.plain-text-body')
  if (!(plainTextRoot instanceof HTMLElement) || !historyRoot.contains(plainTextRoot)) {
    return
  }

  const optionEl = resolveOptionElement(target, plainTextRoot)
  if (!optionEl || isDisabledOptionElement(optionEl)) return

  const optionText = extractOptionText(optionEl)
  if (!optionText) return

  if (optionEl.tagName === 'A') {
    const href = optionEl.getAttribute('href') || ''
    if (!href || /^\s*javascript:/i.test(href) || hasOptionMarker(optionEl) || isOptionLikeClass(optionEl)) {
      event.preventDefault()
    }
  }

  if (fillInputWithOptionText(optionText, 'append')) {
    soundManager.playClick()
  }
}

function isMobileInputMode() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(max-width: 900px)').matches
}

function handleInputKeydown(e) {
  if (e.key !== 'Enter') return

  // 手机端 Enter 保持换行
  if (isMobileInputMode()) return

  // 电脑端 Shift + Enter 换行
  if (e.shiftKey) return

  // 电脑端 Enter 发送
  e.preventDefault()
  if (!loading.value) {
    handleUserInput()
  }
}

async function handleUserInput() {
  const value = inputText.value.trim()
  
  if (loading.value || responseKickoffPending.value) return // 生成中或正在启动生成时不重复发送
  if (!value) return
  
  soundManager.playConfirm()
  
  // 当前输入视为最新层 (depth = 0)
  // 注意：存入 storyHistory 的应该是原始文本。
  // processRegex 会在组装 prompt 发给大模型时执行 (带 placement='Input')
  // 以及在界面渲染时执行 (在 renderPlainText 中)
  // 所以这里不应该直接修改存入数据库的历史记录。
  const processedValue = value // 保持原样存入

  const historyArr = _getRawStoryHistory()
  const previousMessage = historyArr[historyArr.length - 1]
  
  if (previousMessage && previousMessage.role === 'user' && !previousMessage.isInitial) {
    previousMessage.content = `${String(previousMessage.content || '').trim()}\n\n${processedValue}`.trim()
  } else {
    // 添加玩家消息
    historyArr.push({
      id: Date.now(),
      role: 'user',
      content: processedValue,
      gameTime: variableSystem.getSystemState()?.time || ''
    })
  }
  
  // 不要替换整个数组，因为已经有多个引用（比如变量追踪）。我们触发 shallowRef 即可。
  notifyStoryHistoryChangeSync()
  
  inputText.value = ''
  await nextTick()
  scrollToBottom()
  
  // 保存玩家输入
  saveGameState()
  
  scheduleGenerateResponseKickoff()
}

function scheduleGenerateResponseKickoff() {
  if (responseKickoffPending.value) return
  responseKickoffPending.value = true

  const run = async () => {
    try {
      await generateResponse()
    } catch (error) {
      console.error('[AdventureBook] 延迟启动正文生成失败:', error)
    } finally {
      responseKickoffPending.value = false
    }
  }

  // 优化（2026-04-24）：从原本的「双层 RAF + 在 generateResponse 内部继续做大量同步重计算」
  // 简化为「单层 RAF 让出当前帧 → 让玩家消息先 paint → 立刻进入 generateResponse」。
  // 真正的让出主线程逻辑已在 generateResponse 头部「占位 AI 消息推入后再 await 一帧」内统一处理，
  // 这里只需要保证当前帧能完成玩家消息渲染即可。
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => {
      run()
    })
    return
  }

  setTimeout(() => {
    run()
  }, 0)
}

function clampTaskSettingInt(value, min, max, fallback) {
  const num = Number(value)
  if (!Number.isFinite(num)) return fallback
  const intVal = Math.floor(num)
  return Math.min(max, Math.max(min, intVal))
}

function getTaskRunSetting(taskId) {
  const all = store.globalConfig.taskRunSettings || {}
  const raw = all?.[taskId] || {}
  return {
    interval: clampTaskSettingInt(raw.interval, 1, 999, 1),
    retryCount: clampTaskSettingInt(raw.retryCount, 0, 10, 0)
  }
}

function getTaskDisplayName(taskId) {
  const map = {
    main: '正文回复',
    variable: '变量系统',
    world: '世界演化',
    text_optimization: '正文优化',
    text_to_video: '文生视频',
    memory: '记忆系统',
    memory_ingest: '叙事记忆写入',
    memory_summary: '记忆摘要保存',
    memory_plan: '发送前检索规划',
    vector_extract: '向量记忆提取',
    vector_retrieve: '向量记忆检索'
  }
  return map[taskId] || taskId
}

function getCurrentAiLayer() {
  return storyHistory.value.filter(m => m?.role === 'assistant').length + 1
}

function shouldRunTaskOnLayer(taskId, aiLayer) {
  const { interval } = getTaskRunSetting(taskId)
  return aiLayer % interval === 0
}

function getTaskSkipReason(taskId) {
  const { interval } = getTaskRunSetting(taskId)
  return `本层跳过（每隔 ${interval} 层执行）`
}

function getNormalizedWorldEvolutionConfig() {
  store.config.worldEvolution = normalizeWorldEvolutionConfig(store.config.worldEvolution)
  return store.config.worldEvolution
}

function countValidWorldEvolutionAssistantMessages(history = []) {
  return (Array.isArray(history) ? history : []).reduce((count, message) => {
    if (!message || message.role !== 'assistant' || message.isInitial) return count
    const content = String(message.content ?? '').trim()
    if (!content || content === '...' || content === '...retrieving...') return count
    return count + 1
  }, 0)
}

function reconcileWorldEvolutionProgressBeforeStoryResend(targetIndex) {
  const currentConfig = getNormalizedWorldEvolutionConfig()
  const previousBaseline = Math.max(0, Math.floor(Number(currentConfig?.lastEvolvedAssistantCount) || 0))
  if (previousBaseline <= 0) return currentConfig

  const retainedHistory = Array.isArray(storyHistory.value)
    ? storyHistory.value.slice(0, targetIndex)
    : []
  const retainedAssistantCount = countValidWorldEvolutionAssistantMessages(retainedHistory)
  if (previousBaseline <= retainedAssistantCount) return currentConfig

  const interval = Math.max(1, Math.floor(Number(currentConfig?.interval) || 1))
  const nextBaseline = previousBaseline % interval === 0
    ? Math.floor(retainedAssistantCount / interval) * interval
    : retainedAssistantCount

  store.config.worldEvolution = normalizeWorldEvolutionConfig({
    ...currentConfig,
    lastEvolvedAssistantCount: Math.max(0, Math.min(retainedAssistantCount, nextBaseline))
  })

  return store.config.worldEvolution
}

function normalizeWorldEventAnnouncementText(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  const text = String(value).replace(/\s+/g, ' ').trim()
  return text || fallback
}

function normalizeWorldEventAnnouncementStatus(value = '') {
  return normalizeWorldEventAnnouncementText(value, '').toLowerCase()
}

function isEndedWorldEvent(event = {}) {
  return WORLD_EVENT_END_STATUSES.has(
    normalizeWorldEventAnnouncementStatus(event?.status)
  )
}

function getWorldEventAnnouncementLocationText(event = {}) {
  const parts = [
    event.detail,
    event.subRegion,
    event.region
  ]
    .map(item => normalizeWorldEventAnnouncementText(item, ''))
    .filter(item => item && !['未知', '未知区域', '未知位置', '未知地点'].includes(item))

  return Array.from(new Set(parts)).join(' · ') || '未知之地'
}

function areWorldEventCoordinatesEqual(left, right) {
  const leftX = Number(left?.x)
  const leftY = Number(left?.y)
  const rightX = Number(right?.x)
  const rightY = Number(right?.y)
  return leftX === rightX && leftY === rightY
}

function areWorldEventTagsEqual(leftTags = [], rightTags = []) {
  const normalizeTags = (source) => Array.isArray(source)
    ? Array.from(new Set(
      source
        .map(item => normalizeWorldEventAnnouncementText(item, ''))
        .filter(Boolean)
    )).sort()
    : []

  return JSON.stringify(normalizeTags(leftTags)) === JSON.stringify(normalizeTags(rightTags))
}

function hasWorldEventMeaningfulChange(previousEvent = {}, nextEvent = {}) {
  const fields = ['name', 'content', 'icon', 'region', 'subRegion', 'detail', 'status', 'importance']
  for (const field of fields) {
    if (
      normalizeWorldEventAnnouncementText(previousEvent?.[field], '') !==
      normalizeWorldEventAnnouncementText(nextEvent?.[field], '')
    ) {
      return true
    }
  }

  if (!areWorldEventCoordinatesEqual(previousEvent?.coordinates, nextEvent?.coordinates)) {
    return true
  }

  return !areWorldEventTagsEqual(previousEvent?.tags, nextEvent?.tags)
}

function buildWorldEventAnnouncementKey(type = 'updated', event = {}, previousEvent = null) {
  const normalizedCurrent = normalizeWorldEventList([event])[0]
  const normalizedPrevious = previousEvent ? normalizeWorldEventList([previousEvent])[0] : null
  const anchor = normalizedCurrent || normalizedPrevious
  if (!anchor) return ''

  const identity = anchor.id || [
    normalizeWorldEventAnnouncementText(anchor.name, ''),
    normalizeWorldEventAnnouncementText(anchor.region, ''),
    normalizeWorldEventAnnouncementText(anchor.subRegion, ''),
    normalizeWorldEventAnnouncementText(anchor.detail, '')
  ].filter(Boolean).join('|')

  const signatureSource = normalizedCurrent || normalizedPrevious
  const signature = [
    normalizeWorldEventAnnouncementText(signatureSource?.name, ''),
    normalizeWorldEventAnnouncementText(signatureSource?.content, ''),
    normalizeWorldEventAnnouncementText(signatureSource?.status, ''),
    normalizeWorldEventAnnouncementText(signatureSource?.region, ''),
    normalizeWorldEventAnnouncementText(signatureSource?.subRegion, ''),
    normalizeWorldEventAnnouncementText(signatureSource?.detail, ''),
    Number.isFinite(signatureSource?.coordinates?.x) ? signatureSource.coordinates.x : '?',
    Number.isFinite(signatureSource?.coordinates?.y) ? signatureSource.coordinates.y : '?'
  ].join('|')

  return [type, identity, signature].filter(Boolean).join('::')
}

function buildWorldEventAnnouncementPayload(event = {}, type = 'updated', previousEvent = null) {
  const normalized = normalizeWorldEventList([event])[0]
  if (!normalized) return null

  const actionText = type === 'added'
    ? '发生了'
    : type === 'ended'
      ? '结束了'
      : '变化了'

  return {
    key: buildWorldEventAnnouncementKey(type, normalized, previousEvent),
    id: normalized.id || buildWorldEventAnnouncementKey(type, normalized, previousEvent),
    icon: normalized.icon || '⚡',
    name: normalized.name || '未知事件',
    locationText: getWorldEventAnnouncementLocationText(normalized),
    actionText,
    type
  }
}

function clearWorldEventAnnouncementTimers() {
  if (worldEventAnnouncementTimer) {
    clearTimeout(worldEventAnnouncementTimer)
    worldEventAnnouncementTimer = null
  }
  if (worldEventAnnouncementNextTimer) {
    clearTimeout(worldEventAnnouncementNextTimer)
    worldEventAnnouncementNextTimer = null
  }
}

function cloneWorldEvolutionData(value, fallback = null) {
  if (value === undefined) return fallback
  try {
    return JSON.parse(JSON.stringify(value))
  } catch (error) {
    console.warn('[WorldEvolution] 克隆回退数据失败:', error)
    return fallback
  }
}

function normalizeWorldEvolutionLogText(value, fallback = '') {
  const text = String(value ?? '').trim()
  return text || fallback
}

function truncateWorldEvolutionLogText(value, maxLength = 80) {
  const text = normalizeWorldEvolutionLogText(value, '')
  if (!text) return ''
  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text
}

function buildWorldEvolutionLogLocationText(location = {}) {
  const region = normalizeWorldEvolutionLogText(location?.region, '')
  const subRegion = normalizeWorldEvolutionLogText(location?.subRegion, '')
  const detail = normalizeWorldEvolutionLogText(location?.detail, '')
  const areaText = [region, subRegion, detail].filter(Boolean).join(' / ')
  const x = Number(location?.coordinates?.x)
  const y = Number(location?.coordinates?.y)

  if (areaText) return areaText
  if (Number.isFinite(x) && Number.isFinite(y)) return `坐标(${x}, ${y})`
  return ''
}

function isWorldEvolutionLogValueEqual(left, right) {
  try {
    return JSON.stringify(left ?? null) === JSON.stringify(right ?? null)
  } catch (error) {
    return normalizeWorldEvolutionLogText(left, '') === normalizeWorldEvolutionLogText(right, '')
  }
}

function formatWorldEvolutionLogValue(field, value) {
  if (field === 'location') {
    return buildWorldEvolutionLogLocationText(value) || '未知位置'
  }

  if (Array.isArray(value)) {
    const joined = value
      .map((item) => {
        if (typeof item === 'string') return item.trim()
        try {
          return truncateWorldEvolutionLogText(JSON.stringify(item), 30)
        } catch (error) {
          return truncateWorldEvolutionLogText(String(item ?? ''), 30)
        }
      })
      .filter(Boolean)
      .join('、')
    return truncateWorldEvolutionLogText(joined || `共 ${value.length} 项`, 80) || '空'
  }

  if (value && typeof value === 'object') {
    try {
      return truncateWorldEvolutionLogText(JSON.stringify(value), 80) || '空'
    } catch (error) {
      return truncateWorldEvolutionLogText(String(value), 80) || '空'
    }
  }

  const text = normalizeWorldEvolutionLogText(value, '')
  return text || '空'
}

const WORLD_EVOLUTION_CHARACTER_LOG_FIELD_LABELS = {
  location: '位置'
}

function buildWorldEvolutionCharacterChangeLogs(npcName = '', previousNpc = {}, nextNpc = {}, updates = {}) {
  const fields = Array.from(new Set(Object.keys(updates || {})))
  const resolvedNpcName = normalizeWorldEvolutionLogText(
    npcName || nextNpc?.姓名 || nextNpc?.name || previousNpc?.姓名 || previousNpc?.name,
    '未知人物'
  )
  const logs = []

  fields.forEach((field) => {
    const beforeValue = previousNpc?.[field]
    const afterValue = nextNpc?.[field]
    if (isWorldEvolutionLogValueEqual(beforeValue, afterValue)) return

    const label = WORLD_EVOLUTION_CHARACTER_LOG_FIELD_LABELS[field] || field
    if (afterValue === undefined || afterValue === null || afterValue === '') {
      logs.push(`人物「${resolvedNpcName}」的「${label}」已清空`)
      return
    }

    logs.push(`人物「${resolvedNpcName}」的「${label}」变更为：${formatWorldEvolutionLogValue(field, afterValue)}`)
  })

  return logs
}

function buildCurrentSystemLogTimeContext() {
  const fallbackDateLabel = `${String(currentYear.value).padStart(4, '0')}年${currentMonth.value}月${currentDayOfMonth.value}日`
  const fullLabel = normalizeWorldEvolutionLogText(dateDisplay.value, fallbackDateLabel)
  const dateMatch = fullLabel.match(/^(.*?\d+日)/)
  if (dateMatch?.[1]) {
    return {
      dayLabel: dateMatch[1].trim(),
      gameTimeLabel: fullLabel
    }
  }

  const dayMatch = fullLabel.match(/第\s*\d+\s*天/)
  if (dayMatch?.[0]) {
    return {
      dayLabel: dayMatch[0].trim(),
      gameTimeLabel: fullLabel
    }
  }

  return {
    dayLabel: `第${Math.max(1, Number(currentDay.value) || 1)}天`,
    gameTimeLabel: fullLabel
  }
}

function notifyRuntimeLog(message, type = 'info', duration = 3000, options = {}) {
  const notify = typeof notification?.[type] === 'function' ? notification[type] : notification.info
  const { source = 'runtime', ...systemLogOptions } = options || {}

  return notify(message, duration, {
    systemLog: {
      source,
      ...buildCurrentSystemLogTimeContext(),
      ...systemLogOptions
    }
  })
}

function appendSystemLogEntries(messages = [], options = {}) {
  const normalizedMessages = (Array.isArray(messages) ? messages : [])
    .map(item => normalizeWorldEvolutionLogText(item, ''))
    .filter(Boolean)

  if (normalizedMessages.length === 0) return

  const { dayLabel, gameTimeLabel } = buildCurrentSystemLogTimeContext()
  normalizedMessages.forEach((message) => {
    notification.pushSystemLog(message, {
      type: options.type || 'success',
      source: options.source || 'world_evolution',
      dayLabel,
      gameTimeLabel,
      duration: options.duration ?? 4200
    })
  })
}

const STALE_LIFECYCLE_REPLY_LIMIT = 3

function getTrackedAssistantReplyCount(history = storyHistory.value) {
  return (Array.isArray(history) ? history : []).filter((msg) => {
    const content = normalizeWorldEvolutionLogText(msg?.content, '')
    if (!content) return false
    if (content === '...' || content === '...retrieving...') return false
    if (content === '[本层未生成正文]') return false
    if (msg?.isInitial) return false
    return msg?.role === 'assistant'
  }).length
}

function normalizeLifecycleRecordMap(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function stableLifecycleStringify(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value ?? null)
  }

  if (Array.isArray(value)) {
    return `[${value.map(item => stableLifecycleStringify(item)).join(',')}]`
  }

  return `{${Object.keys(value)
    .sort()
    .map(key => `${JSON.stringify(key)}:${stableLifecycleStringify(value[key])}`)
    .join(',')}}`
}

function buildGenericLifecycleHash(value = '') {
  const source = normalizeWorldEvolutionLogText(value, '')
  let hash = 2166136261

  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }

  return Math.abs(hash >>> 0).toString(36)
}

function buildSurroundingEventLifecycleKey(eventItem = {}, index = 0) {
  const id = normalizeWorldEvolutionLogText(
    eventItem?.id || eventItem?.eventId || eventItem?.事件ID || '',
    ''
  )
  if (id) return `id:${id}`

  const title = normalizeWorldEvolutionLogText(eventItem?.title || eventItem?.事件标题 || eventItem?.name || '', '')
  const location = normalizeWorldEvolutionLogText(eventItem?.location || eventItem?.事件发生位置 || '', '')
  if (title || location) return `named:${title}|${location}`

  const content = normalizeWorldEvolutionLogText(eventItem?.content || eventItem?.事件内容 || '', '')
  return `anon:${index}:${buildGenericLifecycleHash(content)}`
}

function buildSurroundingEventLifecycleSignature(eventItem = {}) {
  return stableLifecycleStringify({
    title: eventItem?.title || eventItem?.事件标题 || eventItem?.name || '',
    content: eventItem?.content || eventItem?.事件内容 || eventItem?.description || '',
    location: eventItem?.location || eventItem?.事件发生位置 || '',
    status: eventItem?.status || eventItem?.状态 || '',
    time: eventItem?.time || eventItem?.时间 || ''
  })
}

function buildWorldEventLifecycleKey(eventItem = {}, index = 0) {
  const normalized = normalizeWorldEventList([eventItem], { maxEvents: 1 })[0]
  if (normalized?.id) return `id:${normalized.id}`

  return `world:${index}:${buildGenericLifecycleHash(stableLifecycleStringify(eventItem))}`
}

function buildWorldEventLifecycleSignature(eventItem = {}) {
  const normalized = normalizeWorldEventList([eventItem], { maxEvents: 1 })[0] || eventItem || {}
  return stableLifecycleStringify({
    name: normalized?.name || normalized?.title || '',
    content: normalized?.content || normalized?.description || '',
    coordinates: normalized?.coordinates || null,
    region: normalized?.region || '',
    subRegion: normalized?.subRegion || '',
    detail: normalized?.detail || '',
    status: normalized?.status || '',
    importance: normalized?.importance || '',
    tags: Array.isArray(normalized?.tags) ? normalized.tags : []
  })
}

function buildNpcLifecycleSignature(npc = {}) {
  const source = npc && typeof npc === 'object' ? npc : {}
  const meaningful = {}
  Object.keys(source).sort().forEach((key) => {
    const lowerKey = String(key).toLowerCase()
    if (['portrait', 'avatar', 'image', '图片', '头像', '立绘'].some(token => lowerKey.includes(token))) {
      return
    }
    meaningful[key] = source[key]
  })
  return stableLifecycleStringify(meaningful)
}

function getNpcDisplayName(npcId = '', npc = {}) {
  return normalizeWorldEvolutionLogText(
    npc?.姓名 || npc?.name || npc?.名称 || npcId,
    '未知人物'
  )
}

function refreshLifecycleMap(items = [], previousMap = {}, options = {}) {
  const currentAssistantCount = Math.max(0, Math.floor(Number(options.currentAssistantCount) || 0))
  const getKey = typeof options.getKey === 'function' ? options.getKey : () => ''
  const getSignature = typeof options.getSignature === 'function' ? options.getSignature : item => stableLifecycleStringify(item)
  const nextMap = {}

  const resolvedItems = (Array.isArray(items) ? items : []).map((item, index) => {
    const key = normalizeWorldEvolutionLogText(getKey(item, index), `item:${index}`)
    const signature = getSignature(item, index)
    const previous = previousMap?.[key]
    const previousCount = Math.max(0, Math.floor(Number(previous?.lastChangedAssistantCount) || 0))
    const lastChangedAssistantCount = previous && previous.signature === signature
      ? previousCount || currentAssistantCount
      : currentAssistantCount

    nextMap[key] = {
      signature,
      lastChangedAssistantCount
    }

    return {
      item,
      key,
      signature,
      lastChangedAssistantCount,
      staleReplyCount: Math.max(0, currentAssistantCount - lastChangedAssistantCount)
    }
  })

  return {
    items: resolvedItems,
    map: nextMap
  }
}

function applyStaleLifecycleCleanup(history = storyHistory.value) {
  const currentAssistantCount = getTrackedAssistantReplyCount(history)
  if (currentAssistantCount <= 0) {
    return {
      removedSurroundingCount: 0,
      removedWorldEventCount: 0,
      movedNpcCount: 0
    }
  }

  const currentConfig = getNormalizedWorldEvolutionConfig()
  const lifecycle = currentConfig?.staleLifecycle && typeof currentConfig.staleLifecycle === 'object'
    ? currentConfig.staleLifecycle
    : {}

  const logs = []
  const nextLifecycle = {
    eventActivityByKey: {},
    surroundingEventActivityByKey: {},
    npcActivityById: {}
  }

  const surroundingEvents = Array.isArray(variableSystemState.value?.surrounding_events)
    ? variableSystemState.value.surrounding_events
    : []
  const surroundingTracking = refreshLifecycleMap(
    surroundingEvents,
    normalizeLifecycleRecordMap(lifecycle.surroundingEventActivityByKey),
    {
      currentAssistantCount,
      getKey: buildSurroundingEventLifecycleKey,
      getSignature: buildSurroundingEventLifecycleSignature
    }
  )
  const keptSurroundingEvents = surroundingTracking.items
    .filter(entry => entry.staleReplyCount < STALE_LIFECYCLE_REPLY_LIMIT)
    .map(entry => entry.item)
  const removedSurroundingEntries = surroundingTracking.items
    .filter(entry => entry.staleReplyCount >= STALE_LIFECYCLE_REPLY_LIMIT)
  removedSurroundingEntries.forEach((entry) => {
    const title = normalizeWorldEvolutionLogText(
      entry.item?.title || entry.item?.事件标题 || entry.item?.name || entry.item?.content || entry.item?.事件内容,
      '未命名周边事件'
    )
    logs.push(`周边事件「${truncateWorldEvolutionLogText(title, 36)}」连续 ${STALE_LIFECYCLE_REPLY_LIMIT} 次 AI 回复未变化，已永久删除。`)
  })
  surroundingTracking.items
    .filter(entry => entry.staleReplyCount < STALE_LIFECYCLE_REPLY_LIMIT)
    .forEach((entry) => {
      nextLifecycle.surroundingEventActivityByKey[entry.key] = {
        signature: entry.signature,
        lastChangedAssistantCount: entry.lastChangedAssistantCount
      }
    })
  if (removedSurroundingEntries.length > 0) {
    setSurroundingEvents(keptSurroundingEvents)
  }

  const worldEvents = variableSystem.getWorldEvents()
  const worldEventTracking = refreshLifecycleMap(
    worldEvents,
    normalizeLifecycleRecordMap(lifecycle.eventActivityByKey),
    {
      currentAssistantCount,
      getKey: buildWorldEventLifecycleKey,
      getSignature: buildWorldEventLifecycleSignature
    }
  )
  const keptWorldEvents = worldEventTracking.items
    .filter(entry => entry.staleReplyCount < STALE_LIFECYCLE_REPLY_LIMIT)
    .map(entry => entry.item)
  const removedWorldEventEntries = worldEventTracking.items
    .filter(entry => entry.staleReplyCount >= STALE_LIFECYCLE_REPLY_LIMIT)
  removedWorldEventEntries.forEach((entry) => {
    const title = normalizeWorldEvolutionLogText(entry.item?.name || entry.item?.title || entry.item?.content, '未命名世界大事')
    logs.push(`世界大事「${truncateWorldEvolutionLogText(title, 36)}」连续 ${STALE_LIFECYCLE_REPLY_LIMIT} 次 AI 回复未变化，已永久删除。`)
  })
  worldEventTracking.items
    .filter(entry => entry.staleReplyCount < STALE_LIFECYCLE_REPLY_LIMIT)
    .forEach((entry) => {
      nextLifecycle.eventActivityByKey[entry.key] = {
        signature: entry.signature,
        lastChangedAssistantCount: entry.lastChangedAssistantCount
      }
    })
  const committedWorldEvents = removedWorldEventEntries.length > 0
    ? variableSystem.setWorldEvents(keptWorldEvents)
    : worldEvents
  if (removedWorldEventEntries.length > 0) {
    initializeWorldEventAnnouncementMonitor(committedWorldEvents)
  }

  const state = variableSystem.getSystemState()
  const npcs = state?.npcs && typeof state.npcs === 'object' ? state.npcs : {}
  let movedNpcCount = 0
  Object.entries(npcs).forEach(([npcId, npc]) => {
    if (!npc || typeof npc !== 'object') return
    if (npcId === 'Player' || npcId === 'player') return

    const key = String(npcId)
    const signature = buildNpcLifecycleSignature(npc)
    const previous = normalizeLifecycleRecordMap(lifecycle.npcActivityById)[key]
    const previousCount = Math.max(0, Math.floor(Number(previous?.lastChangedAssistantCount) || 0))
    const lastChangedAssistantCount = previous && previous.signature === signature
      ? previousCount || currentAssistantCount
      : currentAssistantCount
    const staleReplyCount = Math.max(0, currentAssistantCount - lastChangedAssistantCount)
    const category = normalizeWorldEvolutionLogText(npc?.人物分类 || npc?.category || npc?.在场状态, '在场')

    if (category !== '离场' && staleReplyCount >= STALE_LIFECYCLE_REPLY_LIMIT) {
      const npcName = getNpcDisplayName(npcId, npc)
      variableSystem.updateCharacterData(npcId, {
        人物分类: '离场',
        category: '离场'
      })
      movedNpcCount += 1
      logs.push(`人物「${npcName}」连续 ${STALE_LIFECYCLE_REPLY_LIMIT} 次 AI 回复未变化，已加入离场人物。`)

      const nextNpc = state?.npcs?.[npcId] || npc
      nextLifecycle.npcActivityById[key] = {
        signature: buildNpcLifecycleSignature(nextNpc),
        lastChangedAssistantCount: currentAssistantCount
      }
      return
    }

    nextLifecycle.npcActivityById[key] = {
      signature,
      lastChangedAssistantCount
    }
  })

  store.config.worldEvolution = normalizeWorldEvolutionConfig({
    ...currentConfig,
    worldEvents: committedWorldEvents,
    staleLifecycle: nextLifecycle
  })

  appendSystemLogEntries(logs, {
    source: 'stale_lifecycle_cleanup',
    type: 'info',
    duration: 5200
  })

  return {
    removedSurroundingCount: removedSurroundingEntries.length,
    removedWorldEventCount: removedWorldEventEntries.length,
    movedNpcCount
  }
}

function getSystemLogTaskLabel(taskId = '') {
  return SYSTEM_LOG_TASK_LABELS[taskId] || String(taskId || '').trim() || '任务'
}

function normalizeSystemLogTaskId(taskId = '') {
  const normalizedTaskId = String(taskId ?? '').trim()
  if (normalizedTaskId === 'memory') return 'memory_ingest'
  if (normalizedTaskId === 'story_generation') return 'story_expansion'
  return normalizedTaskId
}

function pushStoryPromptDebug(type, promptText = '', responseText = '') {
  if (typeof window === 'undefined') return
  if (typeof window.__yishijiePushExternalPromptDebug === 'function') {
    window.__yishijiePushExternalPromptDebug(type, promptText, responseText)
  }
}

function setSystemLogBatchOverride(taskId = '', batchId = '') {
  const normalizedTaskId = normalizeSystemLogTaskId(taskId)
  if (!normalizedTaskId) return
  const normalizedBatchId = String(batchId ?? '').trim()

  if (!normalizedBatchId) {
    delete systemLogTaskBatchOverrides.value[normalizedTaskId]
    return
  }

  systemLogTaskBatchOverrides.value[normalizedTaskId] = normalizedBatchId
}

function getSystemLogBatchTargetId(taskId = '', options = {}) {
  const normalizedTaskId = normalizeSystemLogTaskId(taskId)
  if (!normalizedTaskId) return ''

  const directBatchId = String(options?.systemLogBatchId ?? '').trim()
  if (directBatchId) return directBatchId

  const overrideBatchId = String(systemLogTaskBatchOverrides.value[normalizedTaskId] ?? '').trim()
  if (overrideBatchId) return overrideBatchId

  return String(currentSystemLogBatchId.value ?? '').trim()
}

function buildSystemLogTaskMetrics(metrics = []) {
  return (Array.isArray(metrics) ? metrics : [])
    .map((metric) => {
      const label = String(metric?.label ?? '').trim()
      const value = metric?.value
      if (!label && value === undefined) return null
      return {
        label: label || '数值',
        value: value ?? 0,
        unit: String(metric?.unit ?? '').trim(),
        tone: String(metric?.tone ?? '').trim()
      }
    })
    .filter(Boolean)
}

function buildSystemLogTaskMetric(label, value, unit = '', tone = '') {
  if (!label && value === undefined) return null
  return {
    label: String(label ?? '').trim() || '数值',
    value: value ?? 0,
    unit: String(unit ?? '').trim(),
    tone: String(tone ?? '').trim()
  }
}

function updateSystemLogTaskCell(taskId, patch = {}, options = {}) {
  const normalizedTaskId = normalizeSystemLogTaskId(taskId)
  const batchId = getSystemLogBatchTargetId(normalizedTaskId, options)
  if (!normalizedTaskId || !batchId) return null

  const replyIndex = Number.isFinite(Number(options.replyIndex))
    ? Number(options.replyIndex)
    : (Number(currentSystemLogReplyIndex.value) || 0)

  return notification.updateTaskBatchTaskState(
    batchId,
    normalizedTaskId,
    {
      label: getSystemLogTaskLabel(normalizedTaskId),
      ...patch,
      metrics: buildSystemLogTaskMetrics(patch.metrics),
      updatedAt: patch.updatedAt || Date.now()
    },
    {
      ...buildCurrentSystemLogTimeContext(),
      source: 'reply_task_batch',
      assistantMessageId: options.assistantMessageId ?? currentSystemLogAssistantMessageId.value ?? '',
      replyIndex,
      summary: String(options.batchSummary ?? '').trim()
    }
  )
}

function emitTaskResponse(taskId, response, options = {}) {
  const normalizedTaskId = String(taskId ?? '').trim()
  const normalizedSystemTaskId = normalizeSystemLogTaskId(normalizedTaskId)
  const normalizedResponse = typeof response === 'string'
    ? response
    : String(response ?? '')

  emit('update-response', normalizedTaskId, normalizedResponse)

  if (SYSTEM_LOG_TASK_ORDER.includes(normalizedSystemTaskId)) {
    const batchId = getSystemLogBatchTargetId(normalizedSystemTaskId, options)
    const batchEntry = batchId
      ? notification.systemLogs.value.find(item => item?.kind === 'task_batch' && item?.batchId === batchId)
      : null
    const existingTask = batchEntry?.tasks?.[normalizedSystemTaskId]

    updateSystemLogTaskCell(normalizedTaskId, {
      responseText: normalizedResponse,
      metrics: Array.isArray(existingTask?.metrics) ? existingTask.metrics : []
    }, options)
  }
}

function settleCurrentResponsePendingTasks(reason = '本轮未执行到此任务。') {
  const batchId = String(currentSystemLogBatchId.value ?? '').trim()
  if (!batchId) return

  const batchEntry = notification.systemLogs.value.find(item => item?.kind === 'task_batch' && item?.batchId === batchId)
  if (!batchEntry?.tasks || typeof batchEntry.tasks !== 'object') return

  SYSTEM_LOG_TASK_ORDER.forEach((taskId) => {
    const status = String(batchEntry.tasks?.[taskId]?.status ?? '').trim()
    if (status === 'pending' || status === 'running') {
      updateSystemLogTaskCell(taskId, {
        status: 'skipped',
        detail: reason,
        retryable: false
      }, {
        systemLogBatchId: batchId
      })
    }
  })
}

function createResponseTaskBatch(aiMsgIndex, taskRunMap = {}) {
  const currentMessage = storyHistory.value[aiMsgIndex] || {}
  const replyIndex = storyHistory.value.filter(item => item?.role === 'assistant' && !item?.isInitial).length
  const batchId = notification.startTaskBatch({
    title: `第 ${replyIndex} 条回复`,
    replyIndex,
    assistantMessageId: currentMessage.id ?? '',
    summary: '等待后台任务执行…',
    source: 'reply_task_batch',
    ...buildCurrentSystemLogTimeContext()
  })

  currentSystemLogBatchId.value = batchId
  currentSystemLogAssistantMessageId.value = currentMessage.id ?? ''
  currentSystemLogReplyIndex.value = replyIndex

  const hasScheduledTask = (taskId) => Object.prototype.hasOwnProperty.call(taskRunMap, taskId)
  const isSimpleMemoryMode = store.globalConfig.memorySystem?.memoryMode === 'simple'
  const hasMemoryEntryTask =
    hasScheduledTask('memory') ||
    hasScheduledTask('memory_ingest') ||
    hasScheduledTask('memory_summary')
  const shouldRunMemoryEntryTask =
    taskRunMap.memory === true ||
    taskRunMap.memory_ingest === true ||
    taskRunMap.memory_summary === true
  const shouldSkipMemoryEntryTask =
    !shouldRunMemoryEntryTask &&
    (
      taskRunMap.memory === false ||
      taskRunMap.memory_ingest === false ||
      taskRunMap.memory_summary === false
    )

  // 关键性能优化（2026-04-24）：
  // 之前这里在循环里对 SYSTEM_LOG_TASK_ORDER 的 9 个任务每个都调用一次
  // notification.updateTaskBatchTaskState(batchId, taskId, ...) ——
  // 由于 updateTaskBatchTaskState 内部走 splice(systemLogs, 1, merged)，
  // 9 次连续 splice 会让 GlobalNotification 内的 latestTaskBatch / displayedSystemLogs
  // computed 在一个 tick 内被反复触发重建（filter+sort 整个 systemLogs 数组）。
  // 在 systemLogs 接近上限 400 时，单次 createResponseTaskBatch 会同步阻塞主线程
  // 数十~数百毫秒，是「点击发送 → 看到玩家消息」卡顿的核心源头之一。
  // 现改为收集所有 task patch 后只调用一次 updateTaskBatchTasksBulk，9× → 1×。
  const taskPatches = {}
  const now = Date.now()
  SYSTEM_LOG_TASK_ORDER.forEach((taskId) => {
    let status = 'pending'
    let detail = '等待执行'

    if (taskId === 'story_judgment' || taskId === 'story_expansion') {
      // 剧情任务由 updateStoryBookRuntimeAfterResponse 内部决定是否执行
      status = 'pending'
      detail = '等待剧情判定/扩充触发条件…'
    } else if (taskId === 'variable') {
      if (!hasScheduledTask('variable')) {
        status = 'skipped'
        detail = '本轮未纳入执行链'
      } else if (taskRunMap.variable === false) {
        status = 'skipped'
        detail = getTaskSkipReason('variable') || '本层已跳过'
      }
    } else if (taskId === 'world') {
      if (!hasScheduledTask('world')) {
        status = 'skipped'
        detail = '本轮未纳入执行链'
      } else if (taskRunMap.world === false) {
        status = 'skipped'
        detail = getTaskSkipReason('world') || '本层已跳过'
      }
    } else if (
      ['memory_ingest', 'memory_summary'].includes(taskId) &&
      store.globalConfig.memorySystem?.enabled !== true
    ) {
      status = 'skipped'
      detail = '记忆系统未启用'
    } else if (
      ['memory_ingest', 'memory_summary'].includes(taskId) &&
      !hasMemoryEntryTask
    ) {
      status = 'skipped'
      detail = '本轮未纳入记忆写入链'
    } else if (
      ['memory_ingest', 'memory_summary'].includes(taskId) &&
      shouldSkipMemoryEntryTask
    ) {
      status = 'skipped'
      detail = getTaskSkipReason('memory') || '本层已跳过记忆任务'
    } else if (
      ['vector_extract', 'vector_retrieve', 'memory_plan'].includes(taskId) &&
      store.globalConfig.memorySystem?.enabled !== true
    ) {
      status = 'skipped'
      detail = '记忆系统未启用'
    } else if (['vector_extract', 'vector_retrieve'].includes(taskId) && isSimpleMemoryMode) {
      status = 'skipped'
      detail = '简单模式已关闭向量链路'
    } else if (taskId === 'vector_extract' && store.globalConfig.memorySystem?.vectorEnabled !== true) {
      status = 'skipped'
      detail = '向量提取未启用'
    }

    taskPatches[taskId] = {
      label: getSystemLogTaskLabel(taskId),
      status,
      detail,
      retryable: false,
      updatedAt: now
    }
  })

  notification.updateTaskBatchTasksBulk(batchId, taskPatches, {
    source: 'reply_task_batch',
    assistantMessageId: currentMessage.id ?? '',
    replyIndex,
    ...buildCurrentSystemLogTimeContext()
  })

  return batchId
}

function finalizeCurrentResponseTaskBatch(summary = '', targetBatchId = '') {
  const batchId = String(targetBatchId || currentSystemLogBatchId.value || '').trim()
  if (!batchId) return

  notification.updateTaskBatch(batchId, {
    summary: String(summary ?? '').trim(),
    completedAt: Date.now(),
    source: 'reply_task_batch',
    assistantMessageId: currentSystemLogAssistantMessageId.value ?? '',
    replyIndex: Number(currentSystemLogReplyIndex.value) || 0,
    ...buildCurrentSystemLogTimeContext()
  })
}

async function withSystemLogTaskBatchOverride(taskId, batchId, runner) {
  const normalizedTaskId = normalizeSystemLogTaskId(taskId)
  const normalizedBatchId = String(batchId ?? '').trim()
  if (normalizedBatchId) {
    setSystemLogBatchOverride(normalizedTaskId, normalizedBatchId)
  }

  try {
    return await runner()
  } finally {
    if (normalizedBatchId) {
      setSystemLogBatchOverride(normalizedTaskId, '')
    }
  }
}

async function retrySystemLogTask(payload = {}) {
  const taskId = normalizeSystemLogTaskId(payload?.taskId)
  const batchId = String(payload?.batchId ?? currentSystemLogBatchId.value ?? '').trim()
  const additionalInstruction = String(payload?.additionalInstruction ?? '').trim()
  const batchEntry = notification.systemLogs.value.find(item => item?.kind === 'task_batch' && item?.batchId === batchId)
  const targetAssistantMessageId = String(batchEntry?.assistantMessageId ?? '').trim()
  const targetAssistantIndex = targetAssistantMessageId
    ? storyHistory.value.findIndex(msg => String(msg?.id ?? '').trim() === targetAssistantMessageId)
    : -1
  const retryHistory = targetAssistantIndex >= 0
    ? storyHistory.value.slice(0, targetAssistantIndex + 1)
    : storyHistory.value

  if (!taskId) {
    throw new Error('未指定要重试的任务。')
  }

  if (!batchId) {
    throw new Error('未找到可重试的任务批次。')
  }

  const runTask = async () => {
    updateSystemLogTaskCell(taskId, {
      status: 'running',
      detail: '正在重试…',
      error: '',
      retryable: false,
      startedAt: Date.now()
    }, {
      systemLogBatchId: batchId
    })

    if (taskId === 'variable') {
      const context = await store.getPromptContext()
      await executeVariableTask(context, storyHistory.value, {
        additionalInstruction,
        systemLogBatchId: batchId
      })
    } else if (taskId === 'world') {
      const context = await store.getPromptContext()
      await executeWorldTask(context, storyHistory.value, {
        force: true,
        additionalInstruction,
        systemLogBatchId: batchId
      })
    } else if (taskId === 'memory_ingest' || taskId === 'memory_summary') {
      await executeMemoryTask(null, retryHistory, true, taskId, {
        systemLogBatchId: batchId
      })
    } else if (taskId === 'vector_extract') {
      await resendVectorExtractTask({
        systemLogBatchId: batchId,
        history: retryHistory
      })
    } else if (taskId === 'vector_retrieve') {
      await resendVectorRetrieveTask(additionalInstruction)
    } else if (taskId === 'memory_plan') {
      await resendNarrativePreparationTask('memory_plan', additionalInstruction)
    } else {
      await resendTask(taskId, additionalInstruction)
    }

    finalizeCurrentResponseTaskBatch('已手动重试失败任务。', batchId)
    await saveGameState({ immediate: true })
  }

  if (taskId === 'memory_plan') {
    await withSystemLogTaskBatchOverride('memory_plan', batchId, async () => {
      await withSystemLogTaskBatchOverride('vector_retrieve', batchId, runTask)
    })
  } else {
    await withSystemLogTaskBatchOverride(taskId, batchId, runTask)
  }

  return `${getSystemLogTaskLabel(taskId)} 已开始重试。`
}

if (typeof window !== 'undefined') {
  window.__yishijieAdventureRetrySystemLogTask = retrySystemLogTask
}

function buildWorldEvolutionEventLogMessage(type = 'updated', event = {}, previousEvent = null) {
  const currentEvent = normalizeWorldEventList([event])[0] || null
  const oldEvent = previousEvent ? normalizeWorldEventList([previousEvent])[0] : null
  const targetEvent = currentEvent || oldEvent
  if (!targetEvent) return ''

  const name = normalizeWorldEvolutionLogText(targetEvent.name, '未知事件')
  const locationText = buildWorldEvolutionLogLocationText(targetEvent)
  const contentText = truncateWorldEvolutionLogText(targetEvent.content, 80)

  if (type === 'added') {
    return `世界事件「${name}」${locationText ? `于 ${locationText} ` : ''}${contentText ? `发生：${contentText}` : '已发生'}`
  }

  if (type === 'ended') {
    return `世界事件「${name}」已结束${locationText ? `（${locationText}）` : ''}`
  }

  const changePieces = []
  const previousContent = truncateWorldEvolutionLogText(oldEvent?.content, 80)
  const previousStatus = normalizeWorldEvolutionLogText(oldEvent?.status, '')
  const nextStatus = normalizeWorldEvolutionLogText(targetEvent.status, '')
  const previousLocation = buildWorldEvolutionLogLocationText(oldEvent || {})

  if (previousContent !== contentText && contentText) {
    changePieces.push(`内容变更为：${contentText}`)
  }
  if (previousStatus !== nextStatus && nextStatus) {
    changePieces.push(`状态变更为：${nextStatus}`)
  }
  if (previousLocation !== locationText && locationText) {
    changePieces.push(`地点变更为：${locationText}`)
  }

  return `世界事件「${name}」已更新：${changePieces.join('；') || '事件信息发生变化'}`
}

function collectWorldEvolutionEventLogs(previousEvents = [], nextEvents = []) {
  const normalizedPrevious = normalizeWorldEventList(previousEvents)
  const normalizedNext = normalizeWorldEventList(nextEvents)
  const remainingPrevious = [...normalizedPrevious]
  const logs = []

  normalizedNext.forEach((nextEvent) => {
    const matchedPrevious = findMatchingWorldEvent(remainingPrevious, nextEvent)
    if (!matchedPrevious) {
      const message = buildWorldEvolutionEventLogMessage('added', nextEvent)
      if (message) logs.push(message)
      return
    }

    const previousIndex = remainingPrevious.findIndex(item => item === matchedPrevious || item?.id === matchedPrevious.id)
    if (previousIndex !== -1) {
      remainingPrevious.splice(previousIndex, 1)
    }

    if (isEndedWorldEvent(nextEvent) && !isEndedWorldEvent(matchedPrevious)) {
      const message = buildWorldEvolutionEventLogMessage('ended', nextEvent, matchedPrevious)
      if (message) logs.push(message)
      return
    }

    if (hasWorldEventMeaningfulChange(matchedPrevious, nextEvent)) {
      const message = buildWorldEvolutionEventLogMessage('updated', nextEvent, matchedPrevious)
      if (message) logs.push(message)
    }
  })

  remainingPrevious.forEach((previousEvent) => {
    if (isEndedWorldEvent(previousEvent)) return
    const message = buildWorldEvolutionEventLogMessage('ended', previousEvent, previousEvent)
    if (message) logs.push(message)
  })

  return logs
}

function buildWorldEvolutionRawEventLogs(worldEvents = []) {
  return normalizeWorldEventList(worldEvents)
    .map((event) => {
      const name = normalizeWorldEvolutionLogText(event?.name, '未知事件')
      const contentText = truncateWorldEvolutionLogText(event?.content, 100)
      const locationText = buildWorldEvolutionLogLocationText(event)
      const statusText = normalizeWorldEvolutionLogText(event?.status, '')
      const importanceText = normalizeWorldEvolutionLogText(event?.importance, '')
      const pieces = []

      if (contentText) pieces.push(contentText)
      if (locationText) pieces.push(`地点：${locationText}`)
      if (statusText) pieces.push(`状态：${statusText}`)
      if (importanceText) pieces.push(`级别：${importanceText}`)

      return `世界事件「${name}」：${pieces.join('；') || '发生变化'}`
    })
    .filter(Boolean)
}

function resolveWorldEvolutionNpcDisplayName(npcId = '', fallbackName = '') {
  const normalizedNpcId = normalizeWorldEvolutionLogText(npcId, '')
  const directName = normalizeWorldEvolutionLogText(fallbackName, '')
  if (directName && directName !== normalizedNpcId) {
    return directName
  }

  const systemNpc = normalizedNpcId
    ? variableSystem.getSystemState()?.npcs?.[normalizedNpcId]
    : null
  const systemNpcName = normalizeWorldEvolutionLogText(systemNpc?.姓名 || systemNpc?.name, '')
  if (systemNpcName) return systemNpcName

  const matchedCharacter = normalizedNpcId && Array.isArray(characterList.value)
    ? characterList.value.find(char => String(char?.id ?? '').trim() === normalizedNpcId)
    : null
  const matchedName = normalizeWorldEvolutionLogText(matchedCharacter?.姓名 || matchedCharacter?.name, '')
  if (matchedName) return matchedName

  return directName || normalizedNpcId || '未知人物'
}

function buildWorldEvolutionRawCharacterUpdateLogs(characterUpdates = []) {
  const logs = []

  ;(Array.isArray(characterUpdates) ? characterUpdates : []).forEach((activity) => {
    const npcName = resolveWorldEvolutionNpcDisplayName(
      activity?.npcId,
      activity?.npcName || activity?.updates?.姓名
    )
    const updates = activity?.updates && typeof activity.updates === 'object'
      ? activity.updates
      : {}

    Object.entries(updates).forEach(([field, value]) => {
      const label = WORLD_EVOLUTION_CHARACTER_LOG_FIELD_LABELS[field] || field
      logs.push(`人物「${npcName}」的「${label}」变更为：${formatWorldEvolutionLogValue(field, value)}`)
    })

    const chronicleOperations = Array.isArray(activity?.chronicleOperations)
      ? activity.chronicleOperations
      : []

    if (chronicleOperations.length > 0) {
      chronicleOperations.forEach((operation) => {
        const op = normalizeWorldEvolutionLogText(operation?.op, '').toLowerCase()
        if (op === 'remove') {
          logs.push(`人物「${npcName}」的人物事迹已移除`)
          return
        }

        const actionText = op === 'add' ? '新增' : '变更为'
        logs.push(`人物「${npcName}」的人物事迹${actionText}：${formatWorldEvolutionLogValue('人物事迹', operation?.value)}`)
      })
    } else if (Array.isArray(activity?.chronicles) && activity.chronicles.length > 0) {
      logs.push(`人物「${npcName}」的人物事迹变更为：${formatWorldEvolutionLogValue('人物事迹', activity.chronicles)}`)
    }
  })

  return logs
}

function buildWorldEvolutionRawNpcInteractionLogs(npcInteractions = []) {
  return (Array.isArray(npcInteractions) ? npcInteractions : [])
    .map((contact) => {
      const npcName = resolveWorldEvolutionNpcDisplayName(contact?.npcId, contact?.npcName)
      const reason = truncateWorldEvolutionLogText(
        contact?.contactReason || contact?.reply || `${npcName}似乎想联系你`,
        100
      )
      return `人物「${npcName}」发起主动联系：${reason}`
    })
    .filter(Boolean)
}

function normalizeWorldEvolutionOperationTarget(path = '') {
  const normalizedPath = normalizeWorldEvolutionLogText(path, '')
  if (!normalizedPath) return '未知目标'

  const segments = normalizedPath.split('/').filter(Boolean)
  if (segments[0] === 'state' && segments[1] === '世界大事') {
    const selector = normalizeWorldEvolutionLogText(segments[2], '世界大事')
      .replace(/^name:/, '')
      .replace(/^id:/, '')
      .replace(/\[\d+\]$/, '')
    const field = normalizeWorldEvolutionLogText(segments[3], '')
    return field
      ? `世界大事「${selector || '未知事件'}」的「${field}」`
      : `世界大事「${selector || '未知事件'}」`
  }

  if (segments[0] === 'npcs') {
    const npcId = normalizeWorldEvolutionLogText(segments[1], '未知人物')
    const npcName = resolveWorldEvolutionNpcDisplayName(npcId, '')
    const field = normalizeWorldEvolutionLogText(segments[2], '')
    return field
      ? `人物「${npcName}」的「${field}」`
      : `人物「${npcName}」`
  }

  return normalizedPath
}

function buildWorldEvolutionOperationLogs(operations = []) {
  return (Array.isArray(operations) ? operations : [])
    .map((operation) => {
      const op = normalizeWorldEvolutionLogText(operation?.op, '').toLowerCase()
      const path = normalizeWorldEvolutionLogText(operation?.path, '')
      if (!path) return ''

      const targetText = normalizeWorldEvolutionOperationTarget(path)
      const field = path.split('/').filter(Boolean).slice(-1)[0] || ''

      if (op === 'remove') {
        return `世界演化操作：已移除 ${targetText}`
      }

      const actionText = op === 'add' ? '新增为' : '变更为'
      return `世界演化操作：${targetText} ${actionText}：${formatWorldEvolutionLogValue(field, operation?.value)}`
    })
    .filter(Boolean)
}

function hasOwnKey(target, key) {
  return !!target && Object.prototype.hasOwnProperty.call(target, key)
}

function collectWorldEventAnnouncements(previousEvents = [], nextEvents = []) {
  const normalizedPrevious = normalizeWorldEventList(previousEvents)
  const normalizedNext = normalizeWorldEventList(nextEvents)
  const remainingPrevious = [...normalizedPrevious]
  const announcements = []

  normalizedNext.forEach((nextEvent) => {
    const matchedPrevious = findMatchingWorldEvent(remainingPrevious, nextEvent)
    if (!matchedPrevious) {
      const payload = buildWorldEventAnnouncementPayload(nextEvent, 'added')
      if (payload) announcements.push(payload)
      return
    }

    const previousIndex = remainingPrevious.findIndex(item => item?.id === matchedPrevious.id)
    if (previousIndex !== -1) {
      remainingPrevious.splice(previousIndex, 1)
    }

    if (isEndedWorldEvent(nextEvent) && !isEndedWorldEvent(matchedPrevious)) {
      const payload = buildWorldEventAnnouncementPayload(nextEvent, 'ended', matchedPrevious)
      if (payload) announcements.push(payload)
      return
    }

    if (hasWorldEventMeaningfulChange(matchedPrevious, nextEvent)) {
      const payload = buildWorldEventAnnouncementPayload(nextEvent, 'updated', matchedPrevious)
      if (payload) announcements.push(payload)
    }
  })

  remainingPrevious.forEach((previousEvent) => {
    if (isEndedWorldEvent(previousEvent)) return
    const payload = buildWorldEventAnnouncementPayload(previousEvent, 'ended', previousEvent)
    if (payload) announcements.push(payload)
  })

  return announcements
}

function dismissWorldEventAnnouncement() {
  if (isDismissingWorldEvent.value || !activeWorldEventAnnouncement.value) return
  
  isDismissingWorldEvent.value = true
  clearWorldEventAnnouncementTimers()
  
  // 等待离场动画完成
  setTimeout(() => {
    activeWorldEventAnnouncement.value = null
    isDismissingWorldEvent.value = false
    
    worldEventAnnouncementNextTimer = setTimeout(() => {
      playNextWorldEventAnnouncement()
    }, WORLD_EVENT_ANNOUNCEMENT_GAP_MS)
  }, 600) // 匹配 CSS 动画时间
}

function playNextWorldEventAnnouncement() {
  if (activeWorldEventAnnouncement.value || isDismissingWorldEvent.value) return
  if (!Array.isArray(worldEventAnnouncementQueue.value) || worldEventAnnouncementQueue.value.length === 0) return

  const [nextAnnouncement, ...restQueue] = worldEventAnnouncementQueue.value
  worldEventAnnouncementQueue.value = restQueue

  worldEventAnnouncementPlayId.value += 1
  activeWorldEventAnnouncement.value = nextAnnouncement
  isDismissingWorldEvent.value = false

  clearWorldEventAnnouncementTimers()
  // 移除自动关闭定时器，现在必须点击关闭
}

function enqueueWorldEventAnnouncements(announcements = []) {
  const queuedKeys = new Set(
    [
      activeWorldEventAnnouncement.value?.key,
      ...worldEventAnnouncementQueue.value.map(item => item?.key)
    ].filter(Boolean)
  )

  const nextAnnouncements = []
  ;(Array.isArray(announcements) ? announcements : []).forEach((announcement) => {
    if (!announcement?.key || queuedKeys.has(announcement.key)) return
    queuedKeys.add(announcement.key)
    nextAnnouncements.push(announcement)
  })

  if (nextAnnouncements.length === 0) return

  worldEventAnnouncementQueue.value = [
    ...worldEventAnnouncementQueue.value,
    ...nextAnnouncements
  ]
  playNextWorldEventAnnouncement()
}

// ===== 剧情推进公告队列系统 =====
function clearStoryProgressAnnouncementTimers() {
  if (storyProgressAnnouncementTimer) {
    clearTimeout(storyProgressAnnouncementTimer)
    storyProgressAnnouncementTimer = null
  }
  if (storyProgressAnnouncementNextTimer) {
    clearTimeout(storyProgressAnnouncementNextTimer)
    storyProgressAnnouncementNextTimer = null
  }
}

function dismissStoryProgressAnnouncement() {
  if (isDismissingStoryProgress.value || !activeStoryProgressAnnouncement.value) return

  isDismissingStoryProgress.value = true
  clearStoryProgressAnnouncementTimers()

  setTimeout(() => {
    activeStoryProgressAnnouncement.value = null
    isDismissingStoryProgress.value = false

    storyProgressAnnouncementNextTimer = setTimeout(() => {
      playNextStoryProgressAnnouncement()
    }, STORY_PROGRESS_ANNOUNCEMENT_GAP_MS)
  }, 700)
}

function playNextStoryProgressAnnouncement() {
  if (activeStoryProgressAnnouncement.value || isDismissingStoryProgress.value) return
  if (!Array.isArray(storyProgressAnnouncementQueue.value) || storyProgressAnnouncementQueue.value.length === 0) return

  const [next, ...rest] = storyProgressAnnouncementQueue.value
  storyProgressAnnouncementQueue.value = rest

  storyProgressAnnouncementPlayId.value += 1
  activeStoryProgressAnnouncement.value = next
  isDismissingStoryProgress.value = false

  clearStoryProgressAnnouncementTimers()
}

function enqueueStoryProgressAnnouncement(payload) {
  if (!payload || !payload.toNodeTitle) return

  const key = `story_progress_${payload.toNodeTitle}_${Date.now()}`
  const announcement = { ...payload, key }

  storyProgressAnnouncementQueue.value = [
    ...storyProgressAnnouncementQueue.value,
    announcement
  ]
  playNextStoryProgressAnnouncement()
}

function syncWorldEventAnnouncementMonitor(previousEvents = [], nextEvents = []) {
  const normalizedNext = normalizeWorldEventList(nextEvents)
  const announcements = collectWorldEventAnnouncements(previousEvents, normalizedNext)
  worldEventAnnouncementPreviousEvents = normalizedNext

  if (!worldEventAnnouncementMonitorReady || announcements.length === 0) return
  enqueueWorldEventAnnouncements(announcements)
}

function initializeWorldEventAnnouncementMonitor(events = []) {
  worldEventAnnouncementPreviousEvents = normalizeWorldEventList(events)
  worldEventAnnouncementQueue.value = []
  activeWorldEventAnnouncement.value = null
  isDismissingWorldEvent.value = false
  clearWorldEventAnnouncementTimers()
  worldEventAnnouncementMonitorReady = true
}

watch(
  () => variableSystemState.value?.state?.世界大事 || [],
  (events) => {
    if (!worldEventAnnouncementMonitorReady) return
    syncWorldEventAnnouncementMonitor(worldEventAnnouncementPreviousEvents, events)
  },
  { deep: true }
)

const WORLD_EVOLUTION_ROLLBACK_NPC_FIELDS = [
  '姓名',
  '性别',
  '年龄',
  '职业',
  '背景',
  '性格',
  '人物分类',
  '种族',
  '种族描述',
  '种族特性',
  '种族效果',
  '属性',
  '等级',
  '冒险等级',
  '外貌',
  '穿着',
  '性经验',
  '当前行动',
  '短期目标',
  '长期目标',
  '内心想法',
  'location',
  '天赋',
  '技能列表',
  '物品列表',
  '装备列表',
  '人物事迹'
]

function captureWorldEvolutionRollbackSnapshot(worldConfig = {}, existingWorldEvents = [], characterUpdates = [], variableState = {}) {
  const npcSnapshots = {}
  const npcs = variableState?.npcs && typeof variableState.npcs === 'object' ? variableState.npcs : {}

  ;(Array.isArray(characterUpdates) ? characterUpdates : []).forEach((activity) => {
    const npcId = String(activity?.npcId ?? '').trim()
    if (!npcId || !npcs[npcId] || npcSnapshots[npcId]) return

    const npc = npcs[npcId]
    const fieldSnapshots = {}

    WORLD_EVOLUTION_ROLLBACK_NPC_FIELDS.forEach((field) => {
      fieldSnapshots[field] = {
        existed: hasOwnKey(npc, field),
        value: cloneWorldEvolutionData(npc[field], null)
      }
    })

    npcSnapshots[npcId] = fieldSnapshots
  })

  return {
    worldEvents: cloneWorldEvolutionData(existingWorldEvents, []),
    characterActivities: cloneWorldEvolutionData(worldConfig?.characterActivities || [], []),
    npcSnapshots,
    lastEvolvedAssistantCount: Math.max(0, Math.floor(Number(worldConfig?.lastEvolvedAssistantCount) || 0)),
    lastEvolutionAt: Math.max(0, Math.floor(Number(worldConfig?.lastEvolutionAt) || 0)),
    capturedAt: Date.now()
  }
}

function restoreWorldEvolutionRollbackSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return false

  const rollbackWorldEvents = Array.isArray(snapshot.worldEvents) ? snapshot.worldEvents : []
  const rollbackActivities = Array.isArray(snapshot.characterActivities) ? snapshot.characterActivities : []

  variableSystem.setWorldEvents(rollbackWorldEvents)

  const currentConfig = getNormalizedWorldEvolutionConfig()
  store.config.worldEvolution = normalizeWorldEvolutionConfig({
    ...currentConfig,
    worldEvents: rollbackWorldEvents,
    characterActivities: rollbackActivities,
    lastEvolvedAssistantCount: Math.max(0, Math.floor(Number(snapshot.lastEvolvedAssistantCount) || 0)),
    lastEvolutionAt: Math.max(0, Math.floor(Number(snapshot.lastEvolutionAt) || 0)),
    lastAppliedRollback: null
  })

  const state = variableSystem.getSystemState()
  const npcSnapshots = snapshot.npcSnapshots && typeof snapshot.npcSnapshots === 'object'
    ? snapshot.npcSnapshots
    : {}

  Object.entries(npcSnapshots).forEach(([npcId, fields]) => {
    const npc = state?.npcs?.[npcId]
    if (!npc || !fields || typeof fields !== 'object') return

    WORLD_EVOLUTION_ROLLBACK_NPC_FIELDS.forEach((field) => {
      const fieldSnapshot = fields[field]
      if (!fieldSnapshot || typeof fieldSnapshot !== 'object') return

      if (fieldSnapshot.existed) {
        npc[field] = cloneWorldEvolutionData(fieldSnapshot.value, null)
      } else {
        delete npc[field]
      }
    })
  })

  initializeWorldEventAnnouncementMonitor(rollbackWorldEvents)
  return true
}

function normalizeCharacterChronicleList(value) {
  if (Array.isArray(value)) {
    return value
      .map(item => String(item ?? '').trim())
      .filter(Boolean)
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n|[|｜]/)
      .map(item => String(item ?? '').trim())
      .filter(Boolean)
  }
  return []
}

function applyWorldEvolutionCharacterUpdates(characterUpdates = []) {
  const state = variableSystem.getSystemState()
  let appliedCount = 0
  const logs = []

  ;(Array.isArray(characterUpdates) ? characterUpdates : []).forEach((activity) => {
    const npcId = activity?.npcId
    const currentNpc = state?.npcs?.[npcId]
    if (!npcId || !currentNpc) return

    const updates = activity?.updates && typeof activity.updates === 'object'
      ? { ...activity.updates }
      : {}

    const shouldWriteChronicles = (
      Array.isArray(activity?.chronicleOperations) && activity.chronicleOperations.length > 0
    ) || Array.isArray(activity?.chronicles)

    if (shouldWriteChronicles) {
      updates.人物事迹 = applyChronicleOperations(
        normalizeCharacterChronicleList(
          currentNpc.人物事迹 ?? currentNpc.characterDeeds ?? currentNpc.deeds ?? currentNpc.经历列表
        ),
        activity.chronicleOperations,
        activity.chronicles
      )
    }

    if (activity.category && !updates.人物分类) {
      updates.人物分类 = activity.category
    }

    const previousNpc = cloneWorldEvolutionData(currentNpc, {})
    variableSystem.updateCharacterData(npcId, updates)
    const nextNpc = cloneWorldEvolutionData(state?.npcs?.[npcId], {})
    logs.push(...buildWorldEvolutionCharacterChangeLogs(
      activity?.npcName || currentNpc?.姓名 || currentNpc?.name || npcId,
      previousNpc,
      nextNpc,
      updates
    ))

    appliedCount += 1
  })

  return {
    appliedCount,
    logs
  }
}

async function executeTaskWithRetry(taskId, context, history, aiMsgIndex, options = {}) {
  const { retryCount } = getTaskRunSetting(taskId)
  const maxAttempts = retryCount + 1
  let lastError = null

  // 强制子任务抛出错误，以便在这里进行重试拦截
  const subTaskOptions = { ...options, throwOnError: true }

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await executeTask(taskId, context, history, aiMsgIndex, subTaskOptions)
      return
    } catch (err) {
      if (err?.name === 'AbortError' || err?.message === 'The user aborted a request.') {
        // 只有正文任务(main)的取消才抛到外层显示在正文中
        if (options.throwOnError) {
          throw err
        }
        // 非正文任务取消，各子任务的 catch 已通过通知处理，直接返回
        return
      }

      lastError = err
      if (attempt < maxAttempts) {
        notifyRuntimeLog(`${getTaskDisplayName(taskId)} 执行失败，正在重试 (${attempt}/${retryCount})`, 'info', 2000, { source: taskId })
        // 增加延迟，避免 API 速率限制或网络抖动导致的连续瞬间失败
        await new Promise(resolve => setTimeout(resolve, 2000))
      }
    }
  }

  // 重试耗尽后，如果是非正文任务，手动弹出最终错误通知
  if (!options.throwOnError && taskId !== 'main') {
    notifyRuntimeLog(`${getTaskDisplayName(taskId)} 最终执行失败: ${lastError?.message || '未知错误'}`, 'error', 4000, { source: taskId })
  }

  // 只有正文任务(main)的错误才抛到外层显示在正文中
  if (options.throwOnError) {
    throw lastError || new Error(`${getTaskDisplayName(taskId)} 执行失败`)
  }
}

async function generateResponse() {
  // 优化（2026-04-24）：归一化只检查最近 2 条消息是否存在连续同角色，
  // 而不是每次发送都全量遍历整个 storyHistory（在 100+ 条历史时可省 50-200ms 同步阻塞）。
  // 完整的归一化保留给「加载存档」一次性场景。
  const historyArr = storyHistory.value
  const tailDuplicateResult = checkAdventureStoryHistoryTailDuplicate(historyArr)
  if (tailDuplicateResult.changed) {
    // 仅在确实发现尾部连续同角色时才退回全量归一化，作为兜底保护。
    const normalizedStoryHistoryResult = normalizeAdventureStoryHistory(historyArr)
    if (normalizedStoryHistoryResult.changed) {
      // 避免给 storyHistory 直接赋全新的数组导致大范围失联
      historyArr.splice(0, historyArr.length, ...normalizedStoryHistoryResult.messages)
      console.warn('[AdventureBook] 检测到当前聊天历史存在连续同角色消息，已在生成前自动归一化。', normalizedStoryHistoryResult.stats)
    }
  }

  const latestMessage = historyArr[historyArr.length - 1]
  if (!latestMessage || latestMessage.role !== 'user') {
    historyArr.push({
      id: Date.now(),
      role: 'user',
      content: '请继续当前剧情。',
      gameTime: variableSystem.getSystemState()?.time || ''
    })
    console.warn('[AdventureBook] 当前聊天历史在生成前未以玩家消息结束，已自动补入占位用户消息。')
  }

  abortController.value = new AbortController()

  // 1. 获取执行顺序（自动补入记忆任务，避免旧配置漏掉自动记忆链）
  // 使用浅拷贝 + map 替代 JSON.parse(JSON.stringify(...))，省一次重型序列化
  const rawOrder = store.globalConfig.executionOrder || [['main']]
  let executionOrder = Array.isArray(rawOrder)
    ? rawOrder
        .map(step => Array.isArray(step) ? step.filter(Boolean) : [])
        .filter(step => step.length > 0)
    : [['main']]

  const isMemoryEnabled = memorySystem.config.value.enabled === true
  if (isMemoryEnabled && !executionOrder.flat().includes('memory')) {
    if (executionOrder.length > 1) {
      executionOrder[1] = [...executionOrder[1], 'memory']
    } else {
      executionOrder.push(['memory'])
    }
  }

  if (executionOrder.length === 0) {
    executionOrder = [['main']]
  }

  const aiLayer = getCurrentAiLayer()
  const taskRunMap = {}
  const flatExecutionOrder = executionOrder.flat()
  flatExecutionOrder.forEach(taskId => {
    if (!taskId) return
    taskRunMap[taskId] = shouldRunTaskOnLayer(taskId, aiLayer)
  })

  const shouldRunMain = taskRunMap.main !== false
  if (!shouldRunMain && taskRunMap.text_optimization) {
    taskRunMap.text_optimization = false
    emit('update-prompt', 'text_optimization', '[正文回复未执行] 本层跳过正文优化')
  }


  // 添加当前 AI 消息占位 (仅当包含 main 任务时，但为了简单起见，我们总是添加，如果后续没有 main 任务更新它，它可能保持 loading 状态，这需要处理)
  // 目前假设必然包含 main 任务
  const historyArrForAI = _getRawStoryHistory()
  const aiMsgIndex = historyArrForAI.push({
    id: Date.now() + 1,
    role: 'assistant',
    content: '...',
    gameTime: variableSystem.getSystemState()?.time || ''
  }) - 1
  notifyStoryHistoryChangeSync()
  const responseTaskBatchId = createResponseTaskBatch(aiMsgIndex, taskRunMap)

  // 通知父组件 API 开始调用（提前到这里，让顶部进度条动画立刻起来）
  emit('api-status-change', true)

  // 初始化提示词占位符，确保用户能看到即将执行的任务
  flatExecutionOrder.forEach(taskId => {
    if (taskId !== 'main') {
      emit('update-prompt', taskId, taskRunMap[taskId] ? '等待执行...' : getTaskSkipReason(taskId))
    }
  })

  if (!shouldRunMain) {
    storyHistory.value[aiMsgIndex].content = `[${getTaskDisplayName('main')}] ${getTaskSkipReason('main')}`
    notifyStoryHistoryChange()
  }

  // 关键性能优化（2026-04-24）：
  // 在「玩家消息 + 占位 AI 消息」推入并 emit 完毕后，强制让出主线程一帧。
  // 这样浏览器能立刻完成两次 paint（绘制玩家消息 + 占位 writing-indicator），
  // 用户立即看到反馈。后续的同步重计算（buildVectorRetrieveQueryPackage、
  // buildRecentHistoryWindow、buildSummaryHistoryTextBeforeRecentWindow、
  // 记忆系统编译等）才在新的一帧中开始执行，不会再阻塞首屏渲染。
  await nextTick()
  scrollToBottom()
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    await new Promise(resolve => window.requestAnimationFrame(() => resolve()))
  }
  
  try {
    // 优化（2026-04-24）：用反向 for 循环替代 slice().reverse().find，
    // 避免在百级历史下做整数组浅拷贝 + 反转 + 遍历这三步连续重计算。
    let lastUserMsg = null
    for (let i = storyHistory.value.length - 1; i >= 0; i -= 1) {
      const msg = storyHistory.value[i]
      if (msg && msg.role === 'user') { lastUserMsg = msg; break }
    }

    let retrievedMemories = [];
    let memoryQueryPackage = null;
    let narrativeQueryRewriteResult = null;
    let semanticRetrieveResult = null;

    if (lastUserMsg && lastUserMsg.content) {
      memoryQueryPackage = buildVectorRetrieveQueryPackage(lastUserMsg);
    }

    // 剔除最后一条 placeholder，作为 Main 任务的初始 Context。
    // 在主正文完成后的后续步骤中，需要重新基于最新 storyHistory 截取快照，
    // 这样 {{contentN}} 会从本轮最新正文开始回溯，而不是停留在上一条正文。
    const historyArrForPrompt = _getRawStoryHistory()
    const historyForPrompt = historyArrForPrompt.slice(0, -1)
    
    // 让出主线程一帧，防止下面繁重的同步计算阻塞 UI 导致发卡
    await new Promise(resolve => setTimeout(resolve, 15))
    
    const recentRawHistoryWindow = memorySystem.buildRecentHistoryWindow(historyForPrompt)
    const recentHistoryStartIndex = Math.max(0, historyForPrompt.length - recentRawHistoryWindow.length)
    const recentPromptReadyHistoryWindow = memorySystem.buildPromptReadyChatHistory(recentRawHistoryWindow)
    const recentPromptReadyHistoryText = recentPromptReadyHistoryWindow
      .map((msg) => {
        const roleLabel = msg?.role === 'assistant' ? '剧情' : (msg?.role === 'user' ? '玩家' : '消息')
        return `[${roleLabel}]\n${String(msg?.content || '').trim()}`
      })
      .filter(Boolean)
      .join('\n\n')
    const preRecentSummaryContextText = memorySystem.buildSummaryHistoryTextBeforeRecentWindow(historyForPrompt, {
      recentWindowStartIndex: recentHistoryStartIndex
    })

    const baseNarrativeQueryPackage = {
      ...(memoryQueryPackage || {}),
      inputText: typeof lastUserMsg?.content === 'string' ? lastUserMsg.content : (memoryQueryPackage?.inputText || ''),
      recentContext: recentPromptReadyHistoryText || memoryQueryPackage?.recentContext || '',
      contextText: recentPromptReadyHistoryText || memoryQueryPackage?.contextText || '',
      recentSummary: recentPromptReadyHistoryText || memoryQueryPackage?.recentSummary || ''
    }

    const compiledNarrativeQueryPackage = baseNarrativeQueryPackage
    let compiledNarrativeContextResult = null
    const preCompileIngestStatus = store.globalConfig.memorySystem?.enabled
      ? memorySystem.getNarrativeIngestStatus(historyForPrompt)
      : null
    const preCompilePendingCount = Math.max(0, Math.floor(Number(preCompileIngestStatus?.pendingCount) || 0))
    const preCompilePendingLayers = Math.max(
      0,
      Math.floor(Number(preCompileIngestStatus?.pendingLayerCount) || 0)
    )
    const preCompileNeedsCatchUp = preCompilePendingLayers > 0
    const vectorRecallQueryPackage = {
      ...baseNarrativeQueryPackage,
      inputText: compiledNarrativeQueryPackage?.inputText || baseNarrativeQueryPackage?.inputText || '',
      queryIntent: compiledNarrativeQueryPackage?.queryIntent || baseNarrativeQueryPackage?.queryIntent || 'unknown',
      entityTerms: Array.isArray(compiledNarrativeQueryPackage?.entityTerms) && compiledNarrativeQueryPackage.entityTerms.length > 0
        ? compiledNarrativeQueryPackage.entityTerms
        : (baseNarrativeQueryPackage?.entityTerms || []),
      timeTerms: Array.isArray(compiledNarrativeQueryPackage?.timeTerms) && compiledNarrativeQueryPackage.timeTerms.length > 0
        ? compiledNarrativeQueryPackage.timeTerms
        : (baseNarrativeQueryPackage?.timeTerms || []),
      locationTerms: Array.isArray(compiledNarrativeQueryPackage?.locationTerms) && compiledNarrativeQueryPackage.locationTerms.length > 0
        ? compiledNarrativeQueryPackage.locationTerms
        : (baseNarrativeQueryPackage?.locationTerms || []),
      threadHints: Array.isArray(compiledNarrativeQueryPackage?.threadHints) ? compiledNarrativeQueryPackage.threadHints : [],
      stateHints: Array.isArray(compiledNarrativeQueryPackage?.stateHints) ? compiledNarrativeQueryPackage.stateHints : [],
      hotContextText: '',
      hotEntityTerms: [],
      hotEventTitles: []
    }

    const shouldShowMemoryCompileTask = Boolean(
      store.globalConfig.memorySystem?.enabled &&
      compiledNarrativeQueryPackage?.inputText
    )
    // 关键性能优化（2026-04-24）：
    // 默认跳过发送前热编译追平，让 compileNarrativePromptContextAdvanced 走"秒回快路径"或本地编译。
    // 原因：
    //  1) compileNarrativePromptContextAdvanced 内部存在"秒回快路径"——
    //     当 skipCatchUp=true 且存在 lastCompiledContext 缓存时，会立刻返回缓存结果；
    //  2) 文件后段（generateResponse 末尾）已存在 setTimeout 500ms 后异步触发的
    //     `ensureNarrativeRuntimeFresh + 预编译` 后台追平链路，下一轮发送即可拿到新鲜热态；
    //  3) 即使本轮缓存未命中（首次发送 / 查询主体大幅切换），也只是退化为
    //     `compileNarrativePromptContext` 的纯本地编译，不会再触发 LLM 追平请求。
    // 这样能把"点击发送 → AI 真正开始流式"的等待时间从 几百ms~数秒 压到 数十ms。
    //
    // 兜底保护：当待补层数过大（默认 ≥8 层，如刚导入大存档 / 长时间未发送），
    // 仍然执行同步追平，避免本轮 AI 记忆出现严重缺失。
    const PRE_COMPILE_FORCE_CATCHUP_THRESHOLD = 8
    const shouldSkipMemoryCompileCatchUp = preCompilePendingLayers < PRE_COMPILE_FORCE_CATCHUP_THRESHOLD

    if (shouldShowMemoryCompileTask) {
      activeBackgroundTasks.value.add('memory_compile')
      emit('update-background-task', Array.from(activeBackgroundTasks.value))
      // 文案分三档：(a) 无待补 (b) 有待补但走秒回策略 (c) 待补过多强制同步追平
      const compileRunningPromptText = preCompileNeedsCatchUp
        ? (
            shouldSkipMemoryCompileCatchUp
              ? `检测到热态记忆落后 ${preCompilePendingLayers} 层，本轮按秒回策略跳过发送前追平...`
              : `检测到热态记忆落后 ${preCompilePendingLayers} 层（≥${PRE_COMPILE_FORCE_CATCHUP_THRESHOLD}），正在先执行热编译追平...`
          )
        : '正在编译叙事记忆上下文...'
      const compileRunningResponseText = preCompileNeedsCatchUp
        ? (
            shouldSkipMemoryCompileCatchUp
              ? `[秒回策略] 当前待补 ${preCompilePendingCount} 条剧情，将在响应后台异步追平。`
              : `[强制追平] 当前待补 ${preCompilePendingCount} 条剧情，需先在发送前同步追平。`
          )
        : ''
      const compileRunningDetailText = preCompileNeedsCatchUp
        ? (
            shouldSkipMemoryCompileCatchUp
              ? `检测到热态落后 ${preCompilePendingLayers} 层，本轮按秒回策略跳过发送前追平…`
              : `检测到热态落后 ${preCompilePendingLayers} 层（≥${PRE_COMPILE_FORCE_CATCHUP_THRESHOLD}），正在先执行热编译追平…`
          )
        : '正在编译叙事记忆上下文…'
      emit('update-prompt', 'memory_compile', compileRunningPromptText)
      emit('update-response', 'memory_compile', compileRunningResponseText)
      updateSystemLogTaskCell('memory_compile', {
        status: 'running',
        detail: compileRunningDetailText,
        error: '',
        retryable: false,
        startedAt: Date.now(),
        metrics: preCompileNeedsCatchUp
          ? [
              buildSystemLogTaskMetric('待补层', preCompilePendingLayers, '层', 'warning'),
              buildSystemLogTaskMetric('待补消息', preCompilePendingCount, '条', 'warning')
            ]
          : []
      }, {
        systemLogBatchId: responseTaskBatchId
      })
    }

    try {
      compiledNarrativeContextResult = await memorySystem.compileNarrativePromptContextAdvanced(
        compiledNarrativeQueryPackage,
        {
          includedRecentTurns: historyForPrompt.length,
          messages: historyForPrompt,
          recentTurnPairs: memorySystem.config.value.protocol?.recentTurnPairs,
          catchUpSource: 'adventure_compile',
          skipCatchUp: shouldSkipMemoryCompileCatchUp
        }
      )

      if (shouldShowMemoryCompileTask) {
        const compileMeta = compiledNarrativeContextResult?.meta || {}
        const catchUpLayers = Math.max(
          0,
          Math.floor(Number(compileMeta.ingestCatchUpPendingLayersBefore || compileMeta.ingestCatchUpPendingCountBefore) || 0)
        )
        const compilePromptText = compileMeta.ingestCatchUpNeeded
          ? (
              compileMeta.ingestCatchUpSkipped
                ? `检测到热态记忆落后 ${catchUpLayers} 层，已按秒回策略跳过发送前追平。`
                : (compileMeta.ingestCatchUpSuccess === false
                    ? `检测到热态记忆落后 ${catchUpLayers} 层，但热编译追平失败，已按当前热态继续编译。`
                    : `检测到热态记忆落后 ${catchUpLayers} 层，已先执行热编译追平后继续编译。`)
            )
          : (
              compileMeta.queryRerankUsed
                ? '对象候选精排完成，已继续编译叙事记忆上下文。'
                : '本轮未触发对象候选精排，已完成叙事记忆上下文编译。'
            )

        emit('update-prompt', 'memory_compile', compilePromptText)
        emit('update-response', 'memory_compile', buildMemoryCompileSummary(compiledNarrativeContextResult) || '已完成叙事记忆上下文编译。')
        updateSystemLogTaskCell('memory_compile', {
          status: 'success',
          detail: compilePromptText,
          retryable: compileMeta.ingestCatchUpSuccess === false,
          error: '',
          metrics: [
            compileMeta.ingestCatchUpNeeded
              ? buildSystemLogTaskMetric('追平层', catchUpLayers, '层', compileMeta.ingestCatchUpSuccess === false ? 'warning' : '')
              : null,
            compileMeta.ingestCatchUpProcessedBatches > 0
              ? buildSystemLogTaskMetric('补写批次', compileMeta.ingestCatchUpProcessedBatches, '批', compileMeta.ingestCatchUpRetryCount > 0 ? 'warning' : '')
              : null,
            compileMeta.threadRepairCount > 0
              ? buildSystemLogTaskMetric('线程修正', compileMeta.threadRepairCount, '条', 'warning')
              : null
          ].filter(Boolean)
        }, {
          systemLogBatchId: responseTaskBatchId
        })
      }
    } catch (compileError) {
      console.warn('[叙事上下文编译] 正常发送流程失败:', compileError)
      if (shouldShowMemoryCompileTask) {
        emit('update-prompt', 'memory_compile', `叙事记忆上下文编译失败。`)
        emit('update-response', 'memory_compile', `[编译失败]: ${compileError?.message || '未知错误'}`)
        updateSystemLogTaskCell('memory_compile', {
          status: 'error',
          detail: preCompileNeedsCatchUp ? '热编译追平或上下文编译失败' : '叙事记忆上下文编译失败',
          retryable: true,
          error: compileError?.message || '未知错误'
        }, {
          systemLogBatchId: responseTaskBatchId
        })
      }
      notifyRuntimeLog(`叙事上下文编译失败: ${compileError?.message || '未知错误'}`, 'error', 4000, { source: 'memory_compile' })
      // 编译失败时初始化一个空结果，允许后续流程继续（无记忆上下文模式）
      compiledNarrativeContextResult = {
        compiledText: '',
        sections: {},
        tokenEstimate: 0,
        meta: { compileError: compileError?.message || '未知错误' }
      }
    } finally {
      if (shouldShowMemoryCompileTask) {
        activeBackgroundTasks.value.delete('memory_compile')
        emit('update-background-task', Array.from(activeBackgroundTasks.value))
      }
    }

    vectorRecallQueryPackage.hotContextText = compiledNarrativeContextResult?.compiledText || ''
    vectorRecallQueryPackage.hotEntityTerms = Array.isArray(compiledNarrativeContextResult?.sections?.entities)
      ? compiledNarrativeContextResult.sections.entities.map(item => item?.name || item?.id).filter(Boolean)
      : []
    vectorRecallQueryPackage.hotEventTitles = Array.isArray(compiledNarrativeContextResult?.sections?.events)
      ? compiledNarrativeContextResult.sections.events.map(item => item?.title || item?.summary).filter(Boolean)
      : []

    const compiledNarrativeCoverage =
      (compiledNarrativeContextResult.sections?.scene?.length || 0) +
      (compiledNarrativeContextResult.sections?.threads?.length || 0) +
      (compiledNarrativeContextResult.sections?.states?.length || 0) +
      (compiledNarrativeContextResult.sections?.relations?.length || 0) +
      (compiledNarrativeContextResult.sections?.events?.length || 0) +
      (compiledNarrativeContextResult.sections?.entities?.length || 0) +
      (compiledNarrativeContextResult.sections?.archives?.length || 0)

    const isSimpleMemoryMode = memorySystem.config.value.memoryMode === 'simple'
    const vectorFallbackEnabled = !isSimpleMemoryMode && (
      store.globalConfig.memorySystem?.retrieval?.vectorFallbackEnabled === true ||
      store.globalConfig.memorySystem?.vectorEnabled === true
    )

    const shouldRunVectorFallback = Boolean(
      vectorRecallQueryPackage?.inputText &&
      store.globalConfig.memorySystem?.enabled &&
      vectorFallbackEnabled &&
      (
        compiledNarrativeContextResult.meta?.suggestedVectorRecall === true ||
        !compiledNarrativeContextResult.compiledText ||
        compiledNarrativeCoverage <= 5
      )
    )

    // 语义检索分析仅在确认需要冷态向量召回时才执行，避免向量事实库关闭或热态覆盖充足时浪费 API 调用
    const semanticRetrieveEnabled = Boolean(
      shouldRunVectorFallback &&
      store.globalConfig.memorySystem?.enabled &&
      (
        memorySystem.config.value.semanticRetrieveEnabled === true ||
        memorySystem.config.value.vectorRetrieveEnhanceEnabled === true
      ) &&
      vectorRecallQueryPackage?.inputText
    )

    if (semanticRetrieveEnabled) {
      activeBackgroundTasks.value.add('memory_query_rewrite')
      emit('update-background-task', Array.from(activeBackgroundTasks.value))
      emit('update-prompt', 'memory_query_rewrite', '正在分析语义检索输入...')
      emit('update-response', 'memory_query_rewrite', '')

      try {
        semanticRetrieveResult = await memorySystem.analyzeSemanticRetrieveQuery({
          ...vectorRecallQueryPackage,
          recentContext: recentPromptReadyHistoryText,
          hotContextText: compiledNarrativeContextResult?.compiledText || ''
        })

        if (Array.isArray(semanticRetrieveResult?.promptMessages) && semanticRetrieveResult.promptMessages.length > 0) {
          emit(
            'update-prompt',
            'memory_query_rewrite',
            semanticRetrieveResult.promptMessages.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n')
          )
        } else {
          emit('update-prompt', 'memory_query_rewrite', '本轮未触发语义检索分析。')
        }

        if (semanticRetrieveResult?.stats) {
          emit('update-stats', 'memory_query_rewrite', semanticRetrieveResult.stats)
        }

        if (typeof semanticRetrieveResult?.rawContent === 'string' && semanticRetrieveResult.rawContent.trim()) {
          emit('update-response', 'memory_query_rewrite', semanticRetrieveResult.rawContent)
        } else {
          emit('update-response', 'memory_query_rewrite', '本轮未生成额外语义检索结果。')
        }
      } catch (queryRewriteError) {
        console.warn('[语义检索分析] 正常发送流程失败:', queryRewriteError)
        emit('update-prompt', 'memory_query_rewrite', '语义检索分析失败。')
        emit('update-response', 'memory_query_rewrite', `[分析失败]: ${queryRewriteError?.message || '未知错误'}`)
        notifyRuntimeLog(`语义检索分析失败: ${queryRewriteError?.message || '未知错误'}`, 'error', 4000, { source: 'memory_query_rewrite' })
      } finally {
        activeBackgroundTasks.value.delete('memory_query_rewrite')
        emit('update-background-task', Array.from(activeBackgroundTasks.value))
      }
    }

    let retrievalPlanResult = null
    const plannerEnabled = memorySystem.config.value.retrieval?.plannerEnabled !== false

    try {
      if (shouldRunVectorFallback) {
         // 当热态覆盖不足、查询带有远历史意图或关键实体/时间未命中时，启用冷态长程召回
         activeBackgroundTasks.value.add('vector_retrieve');
         updateSystemLogTaskCell('vector_retrieve', {
           status: 'running',
           detail: '正在检索相关记忆…',
           error: '',
           retryable: false,
           startedAt: Date.now()
         }, {
           systemLogBatchId: responseTaskBatchId
         });
         emit('update-background-task', Array.from(activeBackgroundTasks.value));
         emit('update-prompt', 'vector_retrieve', formatVectorRetrievePrompt(vectorRecallQueryPackage));
         
         if (shouldRunMain && storyHistory.value[aiMsgIndex]) {
           storyHistory.value[aiMsgIndex].content = '...retrieving...';
           notifyStoryHistoryChange()
         }

         const retrievalResult = await memorySystem.retrieveVectorMemory({
           ...vectorRecallQueryPackage,
           recentContext: recentPromptReadyHistoryText,
           semanticAnalysis: semanticRetrieveResult?.semanticAnalysis || null,
           semanticAnalysisRaw: semanticRetrieveResult?.rawContent || '',
           semanticAnalysisStats: semanticRetrieveResult?.stats || null
         });
         const formatted = formatVectorRetrieveDisplay(retrievalResult);
         retrievedMemories = formatted.memories;
         emitTaskResponse('vector_retrieve', formatted.displayText);
         updateSystemLogTaskCell('vector_retrieve', {
           status: 'success',
           detail: '相关记忆检索完成',
           retryable: false,
           error: '',
           metrics: [buildSystemLogTaskMetric('命中', formatted.memories?.length || 0, '条', (formatted.memories?.length || 0) > 0 ? 'success' : 'muted')]
         }, {
           systemLogBatchId: responseTaskBatchId
         });
         activeBackgroundTasks.value.delete('vector_retrieve');
         emit('update-background-task', Array.from(activeBackgroundTasks.value));
      } else if (vectorFallbackEnabled) {
         emit('update-prompt', 'vector_retrieve', '热态对象层已覆盖当前问题，本轮未触发冷态向量召回。');
         emitTaskResponse('vector_retrieve', '[已跳过] 热态对象层覆盖充足，本轮未触发冷态向量召回。');
         updateSystemLogTaskCell('vector_retrieve', {
           status: 'skipped',
           detail: '热态对象层覆盖充足，本轮未触发冷态向量召回',
           retryable: false,
           metrics: [buildSystemLogTaskMetric('命中', 0, '条', 'muted')]
         }, {
           systemLogBatchId: responseTaskBatchId
         });
         activeBackgroundTasks.value.delete('vector_retrieve');
         emit('update-background-task', Array.from(activeBackgroundTasks.value));
      } else {
         const skippedDetail = isSimpleMemoryMode ? '简单模式已关闭向量链路' : '向量检索未启用';
         emit('update-prompt', 'vector_retrieve', `${skippedDetail}。`);
         emitTaskResponse('vector_retrieve', `[已跳过] ${skippedDetail}。`);
         updateSystemLogTaskCell('vector_retrieve', {
           status: 'skipped',
           detail: skippedDetail,
           retryable: false,
           metrics: [buildSystemLogTaskMetric('命中', 0, '条', 'muted')]
         }, {
           systemLogBatchId: responseTaskBatchId
         });
         activeBackgroundTasks.value.delete('vector_retrieve');
         emit('update-background-task', Array.from(activeBackgroundTasks.value));
      }
    } catch (e) {
      console.warn('[向量检索] 失败，已跳过', e);
      emitTaskResponse('vector_retrieve', `[检索失败]: ${e.message}`);
      updateSystemLogTaskCell('vector_retrieve', {
        status: 'error',
        detail: '相关记忆检索失败',
        retryable: true,
        error: e?.message || '未知错误'
      }, {
        systemLogBatchId: responseTaskBatchId
      });
      notifyRuntimeLog(`检索相关记忆失败: ${e.message}`, 'error', 4000, { source: 'vector_retrieve' });
    } finally {
      if (shouldRunMain && storyHistory.value[aiMsgIndex] && storyHistory.value[aiMsgIndex].content === '...retrieving...') {
        storyHistory.value[aiMsgIndex].content = '...';
        notifyStoryHistoryChange()
      }
      activeBackgroundTasks.value.delete('vector_retrieve');
      emit('update-background-task', Array.from(activeBackgroundTasks.value));
    }

    if (store.globalConfig.memorySystem?.enabled && compiledNarrativeQueryPackage?.inputText && retrievedMemories.length > 0) {
      try {
        compiledNarrativeContextResult = await memorySystem.compileNarrativePromptContextAdvanced(
          compiledNarrativeQueryPackage,
          {
            includedRecentTurns: historyForPrompt.length,
            messages: historyForPrompt,
            recentTurnPairs: memorySystem.config.value.protocol?.recentTurnPairs,
            catchUpSource: 'adventure_compile_vector_merge',
            skipCatchUp: true,
            retrievedMemories
          }
        )
      } catch (vectorMergeCompileError) {
        console.warn('[叙事上下文编译] 当前轮向量召回合并失败，已沿用首轮编译结果:', vectorMergeCompileError)
      }
    }

    if (store.globalConfig.memorySystem?.enabled && compiledNarrativeQueryPackage?.inputText && plannerEnabled) {
      activeBackgroundTasks.value.add('memory_plan')
      updateSystemLogTaskCell('memory_plan', {
        status: 'running',
        detail: '正在整理发送前上下文记忆…',
        error: '',
        retryable: false,
        startedAt: Date.now()
      }, {
        systemLogBatchId: responseTaskBatchId
      })
      emit('update-background-task', Array.from(activeBackgroundTasks.value))
      emit('update-prompt', 'memory_plan', '正在整理发送前上下文记忆...')
      emitTaskResponse('memory_plan', '', {
        systemLogBatchId: responseTaskBatchId
      })

      try {
        retrievalPlanResult = await memorySystem.planNarrativeRetrieveInjection({
          queryPackage: compiledNarrativeQueryPackage,
          recentContext: recentPromptReadyHistoryText,
          compiledNarrativeContextResult,
          retrievedMemories,
          semanticAnalysis: semanticRetrieveResult?.semanticAnalysis || null,
          recentWindowStartIndex: recentHistoryStartIndex
        })

        if (Array.isArray(retrievalPlanResult?.promptMessages) && retrievalPlanResult.promptMessages.length > 0) {
          const displayPrompt = retrievalPlanResult.promptMessages
            .map(m => `[${m.role.toUpperCase()}]\n${m.content}`)
            .join('\n\n')
          emit('update-prompt', 'memory_plan', displayPrompt)
        } else {
          emit('update-prompt', 'memory_plan', '本轮未生成上下文记忆整理提示词。')
        }

        if (retrievalPlanResult?.stats) {
          emit('update-stats', 'memory_plan', retrievalPlanResult.stats)
        }

        const memoryPlanSummary = [
          retrievalPlanResult?.contextMemory ? `整理结果长度: ${String(retrievalPlanResult.contextMemory).length}` : '整理结果长度: 0',
          Array.isArray(retrievalPlanResult?.selectedTitles) && retrievalPlanResult.selectedTitles.length > 0
            ? `参考记忆: ${retrievalPlanResult.selectedTitles.join('、')}`
            : '',
          retrievalPlanResult?.contextMemorySource ? `结果来源: ${retrievalPlanResult.contextMemorySource}` : ''
        ].filter(Boolean).join('\n')

        if (typeof retrievalPlanResult?.rawContent === 'string' && retrievalPlanResult.rawContent.trim()) {
          emitTaskResponse('memory_plan', `${memoryPlanSummary ? `${memoryPlanSummary}\n\n` : ''}${retrievalPlanResult.rawContent}`, {
            systemLogBatchId: responseTaskBatchId
          })
        } else if (retrievalPlanResult?.contextMemory) {
          emitTaskResponse(
            'memory_plan',
            `${memoryPlanSummary ? `${memoryPlanSummary}\n\n` : ''}${retrievalPlanResult.contextMemory}`,
            { systemLogBatchId: responseTaskBatchId }
          )
        } else if (retrievalPlanResult?.error) {
          emitTaskResponse('memory_plan', `[整理失败]: ${retrievalPlanResult.error?.message || retrievalPlanResult.error}`, {
            systemLogBatchId: responseTaskBatchId
          })
        } else {
          emitTaskResponse('memory_plan', memoryPlanSummary || '本轮未生成额外上下文记忆。', {
            systemLogBatchId: responseTaskBatchId
          })
        }

        if (retrievalPlanResult?.error) {
          updateSystemLogTaskCell('memory_plan', {
            status: 'error',
            detail: '上下文记忆整理失败',
            retryable: true,
            error: retrievalPlanResult.error?.message || String(retrievalPlanResult.error || '未知错误')
          }, {
            systemLogBatchId: responseTaskBatchId
          })
        } else {
          updateSystemLogTaskCell('memory_plan', {
            status: 'success',
            detail: memoryPlanSummary || '本轮未生成额外上下文记忆。',
            retryable: false,
            error: '',
            metrics: [
              buildSystemLogTaskMetric('长度', retrievalPlanResult?.contextMemory ? String(retrievalPlanResult.contextMemory).length : 0, '字'),
              buildSystemLogTaskMetric('参考', Array.isArray(retrievalPlanResult?.selectedTitles) ? retrievalPlanResult.selectedTitles.length : 0, '条')
            ].filter(Boolean)
          }, {
            systemLogBatchId: responseTaskBatchId
          })
        }
        activeBackgroundTasks.value.delete('memory_plan')
        emit('update-background-task', Array.from(activeBackgroundTasks.value))
      } catch (e) {
        console.warn('[发送前上下文记忆整理] 失败，已跳过', e)
        emitTaskResponse('memory_plan', `[整理失败]: ${e.message}`, {
          systemLogBatchId: responseTaskBatchId
        })
        updateSystemLogTaskCell('memory_plan', {
          status: 'error',
          detail: '上下文记忆整理失败',
          retryable: true,
          error: e?.message || '未知错误'
        }, {
          systemLogBatchId: responseTaskBatchId
        })
        notifyRuntimeLog(`发送前上下文记忆整理失败: ${e.message}`, 'error', 4000, { source: 'memory_plan' })
      } finally {
        activeBackgroundTasks.value.delete('memory_plan')
        emit('update-background-task', Array.from(activeBackgroundTasks.value))
      }
    } else if (store.globalConfig.memorySystem?.enabled && compiledNarrativeQueryPackage?.inputText) {
      retrievalPlanResult = {
        used: false,
        promptMessages: [],
        rawContent: '',
        stats: null,
        candidates: [],
        selectedItems: [],
        selectedIds: [],
        selectedTitles: [],
        selectedModes: [],
        strategy: 'disabled',
        notes: '发送前检索规划已关闭',
        plannerPayload: {},
        contextMemory: '',
        contextMemorySource: 'disabled'
      }
      emit('update-prompt', 'memory_plan', '发送前检索规划已关闭。')
      emitTaskResponse('memory_plan', '[已跳过] 发送前检索规划已关闭。', {
        systemLogBatchId: responseTaskBatchId
      })
      updateSystemLogTaskCell('memory_plan', {
        status: 'skipped',
        detail: '发送前检索规划已关闭',
        retryable: false,
        metrics: [
          buildSystemLogTaskMetric('长度', 0, '字', 'muted'),
          buildSystemLogTaskMetric('参考', 0, '条', 'muted')
        ]
      }, {
        systemLogBatchId: responseTaskBatchId
      })
      activeBackgroundTasks.value.delete('memory_plan')
      emit('update-background-task', Array.from(activeBackgroundTasks.value))
    } else {
        activeBackgroundTasks.value.delete('memory_plan')
        emit('update-background-task', Array.from(activeBackgroundTasks.value))
    }

    // 获取上下文
    const context = await store.getPromptContext()
    context.organizedContextMemory = retrievalPlanResult?.contextMemory || ''
    context.keywordStrongHitMemories = retrievedMemories.filter(item => item && item.keywordStrongHit === true)
    context.retrievedMemories = context.organizedContextMemory
      ? []
      : (
        retrievalPlanResult?.selectedItems?.length
          ? retrievalPlanResult.selectedItems
          : retrievedMemories
      );
    context.compiledNarrativeContext = compiledNarrativeContextResult.compiledText;
    context.compiledNarrativeMeta = {
      ...compiledNarrativeContextResult.meta,
      queryRewriteUsed: narrativeQueryRewriteResult?.used === true,
      queryRewriteRaw: narrativeQueryRewriteResult?.rawContent || '',
      queryRewriteQuery: compiledNarrativeQueryPackage,
      semanticRetrieveUsed: semanticRetrieveResult?.used === true,
      semanticRetrieveRaw: semanticRetrieveResult?.rawContent || '',
      semanticRetrieveResult: semanticRetrieveResult?.semanticAnalysis || null,
      vectorRecallTriggered: shouldRunVectorFallback,
      retrievePlannerUsed: retrievalPlanResult?.used === true,
      retrievePlannerRaw: retrievalPlanResult?.rawContent || '',
      retrievePlannerCandidates: retrievalPlanResult?.candidates || [],
      retrievePlannerSelectedTitles: retrievalPlanResult?.selectedTitles || [],
      retrievePlannerSelectedModes: retrievalPlanResult?.selectedModes || [],
      retrievePlannerStrategy: retrievalPlanResult?.strategy || '',
      retrievePlannerCandidateCount: retrievalPlanResult?.candidates?.length || 0,
      retrievePlannerSummaryHistoryCount: retrievalPlanResult?.plannerSummaryHistoryCount || 0,
      retrievePlannerTotalReferenceCount: (retrievalPlanResult?.candidates?.length || 0) + (retrievalPlanResult?.plannerSummaryHistoryCount || 0),
      retrievePlannerContextMemory: retrievalPlanResult?.contextMemory || '',
      retrievePlannerContextSource: retrievalPlanResult?.contextMemorySource || '',
      retrievePlannerSupplementCount: retrievalPlanResult?.keywordRecallCount || 0,
      retrievePlannerSupplementTitles: retrievalPlanResult?.keywordRecallTitles || [],
      retrievePlannerSupplementMemory: retrievalPlanResult?.keywordRecallContent || '',
      retrievePlannerSupplementEntries: retrievalPlanResult?.keywordRecallEntries || [],
      retrievePlannerFallback: Boolean(
        retrievalPlanResult &&
        retrievalPlanResult.used !== true &&
        retrievalPlanResult?.contextMemorySource !== 'disabled'
      ),
      retrievePlannerMultiRoundEnabled: retrievalPlanResult?.multiRoundEnabled === true,
      retrievePlannerMultiRoundCount: retrievalPlanResult?.multiRoundCount || 0,
      retrievePlannerMultiRoundMaxRounds: retrievalPlanResult?.multiRoundMaxRounds || 0,
      retrievePlannerMultiRoundEndReason: retrievalPlanResult?.multiRoundEndReason || '',
      retrievePlannerMultiRoundRounds: retrievalPlanResult?.multiRoundRounds || []
    };

    memorySystem.setLatestRuntimeFlowSnapshot({
      source: 'adventure_send',
      savedAt: Date.now(),
      queryText: context.compiledNarrativeMeta.queryText || compiledNarrativeQueryPackage?.inputText || '',
      recentTurnCount: context.compiledNarrativeMeta.includedRecentTurns || 0,
      compiledText: compiledNarrativeContextResult.compiledText || '',
      tokenEstimate: compiledNarrativeContextResult.tokenEstimate || 0,
      organizedContextMemory: context.organizedContextMemory || '',
      retrievedMemories,
      meta: context.compiledNarrativeMeta
    });

    const getStepHistorySnapshot = () => {
      const liveHistory = Array.isArray(storyHistory.value) ? storyHistory.value.slice() : []
      const currentAiMsg = Number.isInteger(aiMsgIndex) ? liveHistory[aiMsgIndex] : null
      const currentAiContent = String(currentAiMsg?.content ?? '').trim()
      const hasResolvedCurrentAiMessage = (
        currentAiMsg?.role === 'assistant' &&
        currentAiContent &&
        currentAiContent !== '...' &&
        currentAiContent !== '...retrieving...'
      )

      if (hasResolvedCurrentAiMessage) {
        return liveHistory
      }

      if (Number.isInteger(aiMsgIndex) && aiMsgIndex >= 0 && aiMsgIndex < liveHistory.length) {
        liveHistory.splice(aiMsgIndex, 1)
        return liveHistory
      }

      return Array.isArray(historyForPrompt) ? historyForPrompt.slice() : []
    }
    
    // 按步骤执行
    for (const step of executionOrder) {
      if (step.length === 0) continue

      const runnableTasks = step.filter(taskId => taskRunMap[taskId])
      if (runnableTasks.length === 0) continue

      const containsMainTask = runnableTasks.includes('main')

      // main 与依赖正文结果的后台任务如果落在同一步，
      // 必须先完成正文写回，再让后续任务读取最新历史快照；
      // 否则记忆写入会稳定落后一层，下一次发送前永远显示“仍有 1 层待追平”。
      if (containsMainTask) {
        await executeTaskWithRetry(
          'main',
          context,
          historyForPrompt,
          aiMsgIndex,
          {
            throwOnError: true,
            systemLogBatchId: responseTaskBatchId
          }
        )

        const followUpTasks = runnableTasks.filter(taskId => taskId !== 'main')
        if (followUpTasks.length === 0) continue

        const postMainStepHistory = getStepHistorySnapshot()
        const followUpPromises = followUpTasks.map(taskId => executeTaskWithRetry(
          taskId,
          context,
          postMainStepHistory,
          aiMsgIndex,
          {
            throwOnError: false,
            systemLogBatchId: responseTaskBatchId
          }
        ))
        await Promise.all(followUpPromises)
        continue
      }

      const stepHistory = getStepHistorySnapshot()
      const promises = runnableTasks.map(taskId => executeTaskWithRetry(
        taskId,
        context,
        stepHistory,
        aiMsgIndex,
        {
          throwOnError: false,
          systemLogBatchId: responseTaskBatchId
        }
      ))
      await Promise.all(promises)
    }

    if (!storyHistory.value[aiMsgIndex].content || storyHistory.value[aiMsgIndex].content === '...') {
      storyHistory.value[aiMsgIndex].content = '[本层未生成正文]'
      notifyStoryHistoryChange()
    }

    if (shouldRunMain) {
      applyStaleLifecycleCleanup(storyHistory.value)
    }
    
    soundManager.playSuccess()
    // 保存当前变量快照到 AI 消息中
    storyHistory.value[aiMsgIndex].snapshot = typeof variableSystem.createAliasedSnapshot === 'function'
      ? variableSystem.createAliasedSnapshot()
      : variableSystem.createPromptSnapshot()
    storyHistory.value[aiMsgIndex].snapshotTime = Date.now()
    // 变量面板读取 runtimeState.storyHistory；这里要在保存前先即时发布最新层，
    // 避免玩家继续冒险时历史快照仍停留在旧楼层，直到刷新读档才看到新快照。
    syncRuntimeStoryHistoryForImmediateMemoryTasks(storyHistory.value)

    await updateStoryBookRuntimeAfterResponse(aiMsgIndex, {
      systemLogBatchId: responseTaskBatchId
    })

    settleCurrentResponsePendingTasks('本轮未触发该后台任务。')
    finalizeCurrentResponseTaskBatch('本轮后台任务状态已同步。', responseTaskBatchId)
    saveGameState()

    // 此时主流程均已完成并在前台响应。
    // 如果之前为了秒回跳过了追平（ingestCatchUpSkipped === true），
    // 或者本轮产生了新正文，此时在后台异步触发一次真正的追平与预编译。
    // 这不会阻塞主线，并能确保下次发消息前缓存是最新的。
    if (store.globalConfig.memorySystem?.enabled) {
      setTimeout(() => {
        memorySystem.ensureNarrativeRuntimeFresh(storyHistory.value, {
          recentTurnPairs: memorySystem.config.value.protocol?.recentTurnPairs,
          source: 'background_catchup',
          enqueue: true // 后台任务排队，避免把当前可能的正常手动重建挤掉
        }).then(() => {
          // 追平后主动触发一次预编译刷新缓存
          const backgroundQueryPackage = {
            inputText: '',
            contextText: '',
            recentSummary: '',
            entityTerms: [],
            timeTerms: [],
            locationTerms: [],
            threadHints: [],
            stateHints: [],
            queryIntent: 'unknown'
          }
          memorySystem.compileNarrativePromptContextAdvanced(backgroundQueryPackage, {
            includedRecentTurns: storyHistory.value.length,
            messages: storyHistory.value,
            recentTurnPairs: memorySystem.config.value.protocol?.recentTurnPairs,
            catchUpSource: 'background_compile',
            skipCatchUp: false
          }).catch(() => {})
        }).catch(e => console.warn('[Background CatchUp] failed:', e))
      }, 500)
    }

  } catch (err) {
    const errMessage = String(err?.message || '未知错误')
    settleCurrentResponsePendingTasks('正文未完成，后续任务已跳过。')
    if (err?.name === 'AbortError' || errMessage === 'The user aborted a request.') {
      storyHistory.value[aiMsgIndex].content = storyHistory.value[aiMsgIndex].content.replace('...', '') + `\n[已取消生成]`
      finalizeCurrentResponseTaskBatch('正文已取消，后续任务已跳过。', responseTaskBatchId)
    } else if (/Invalid consecutive (assistant|user) message/i.test(errMessage) || /message index/i.test(errMessage)) {
      storyHistory.value[aiMsgIndex].content = storyHistory.value[aiMsgIndex].content.replace('...', '') + `\n[消息序列异常: ${errMessage}]`
      finalizeCurrentResponseTaskBatch(`正文失败：${errMessage}`, responseTaskBatchId)
      console.error(err)
    } else {
      storyHistory.value[aiMsgIndex].content = storyHistory.value[aiMsgIndex].content.replace('...', '') + `\n[连接中断: ${errMessage}]`
      finalizeCurrentResponseTaskBatch(`正文失败：${errMessage}`, responseTaskBatchId)
      console.error(err)
    }
    notifyStoryHistoryChange()
    saveGameState()
  } finally {
    // 兜底清理：确保所有记忆系统后台任务弹窗都被关闭，
    // 防止错误传播后弹窗永远停留在"正在请求"状态
    const memoryTaskIds = ['memory_compile', 'memory_query_rewrite', 'memory_plan', 'vector_retrieve']
    for (const taskId of memoryTaskIds) {
      if (activeBackgroundTasks.value.has(taskId)) {
        activeBackgroundTasks.value.delete(taskId)
      }
    }
    emit('update-background-task', Array.from(activeBackgroundTasks.value))
    emit('api-status-change', false)
    abortController.value = null
  }
}

function getApiConfig(presetId) {
  let apiConfig = { ...store.currentApiConfig }
  if (!presetId) return apiConfig

  const preset = store.globalConfig.apiPresets?.find(p => p.id === presetId)
  if (!preset) return apiConfig

  // 兼容旧版预设结构
  if (preset.parameters && typeof preset.parameters === 'object') {
    apiConfig = { ...apiConfig, ...preset.parameters }
  }

  if (!preset.data || typeof preset.data !== 'object') return apiConfig

  const data = preset.data
  const provider = data.provider || apiConfig.provider || 'openai'
  const providerConfig = data.providers?.[provider] || {}

  const normalizeReasoningEffort = (value) => {
    if (typeof value !== 'string') return ''
    const normalized = value.trim().toLowerCase()
    return ['low', 'medium', 'high'].includes(normalized) ? normalized : ''
  }

  return {
    ...apiConfig,
    ...data,
    provider,
    // 兼容 providers[provider] 与扁平字段(data.url/key/model)
    url: providerConfig.url || data.url || apiConfig.url || '',
    useProxy: providerConfig.useProxy ?? data.useProxy ?? apiConfig.useProxy ?? false,
    proxyUrl: providerConfig.proxyUrl || data.proxyUrl || apiConfig.proxyUrl || '',
    proxyPassword: providerConfig.proxyPassword || data.proxyPassword || apiConfig.proxyPassword || '',
    key: providerConfig.key || data.key || apiConfig.key || '',
    model: providerConfig.model || data.model || apiConfig.model || '',
    stream: data.stream !== undefined ? data.stream : (apiConfig.stream !== undefined ? apiConfig.stream : true),
    context_size: data.context_size !== undefined ? Number(data.context_size) : (apiConfig.context_size ?? 8192),
    max_tokens: data.max_tokens !== undefined ? Number(data.max_tokens) : (apiConfig.max_tokens ?? 500),
    temperature: data.temperature !== undefined ? Number(data.temperature) : (apiConfig.temperature !== undefined ? Number(apiConfig.temperature) : 0.7),
    top_p: data.top_p !== undefined ? Number(data.top_p) : (apiConfig.top_p !== undefined ? Number(apiConfig.top_p) : 1.0),
    frequency_penalty: data.frequency_penalty !== undefined ? Number(data.frequency_penalty) : (apiConfig.frequency_penalty ?? 0),
    presence_penalty: data.presence_penalty !== undefined ? Number(data.presence_penalty) : (apiConfig.presence_penalty ?? 0),
    top_k: data.top_k !== undefined ? Number(data.top_k) : (apiConfig.top_k ?? 0),
    web_search: data.web_search === true ? true : apiConfig.web_search === true,
    reasoning_effort: normalizeReasoningEffort(data.reasoning_effort ?? apiConfig.reasoning_effort)
  }
}

async function executeTask(taskId, context, history, aiMsgIndex, options = {}) {
  if (taskId === 'main') {
    return executeMainTask(context, history, aiMsgIndex)
  } else if (taskId === 'variable') {
    return executeVariableTask(context, history, options)
  } else if (taskId === 'world') {
    return executeWorldTask(context, history, options)
  } else if (taskId === 'memory') {
    return executeMemoryTask(context, history, false, null, { ...options, aiMsgIndex })
  } else if (taskId === 'text_optimization') {
    return executeTextOptimizationTask(context, history, aiMsgIndex, options)
  } else if (taskId === 'text_to_video') {
    return executeTextToVideoTask(context, history, aiMsgIndex, options)
  }
}

async function executeMainTask(context, history, aiMsgIndex) {
  // notification.info('正在生成正文...', 2000)
  
  const rawHistory = Array.isArray(history) ? history : []
  // 新主链只发送近场原文窗口；更远历史改由编译式叙事上下文进入 system block。
  const memoryHistorySource = memorySystem.buildRecentHistoryWindow(rawHistory)
  const normalizedMemoryHistoryResult = normalizeChatMessageSequence(Array.isArray(memoryHistorySource) ? memoryHistorySource : [], {
    allowSystem: false,
    source: 'AdventureBook.executeMainTask.recentHistory',
    enforceAlternating: true
  })
  const memoryHistory = normalizedMemoryHistoryResult.messages

  const fullMessages = buildChatMessages(memoryHistory, context, {
      maxContext: store.mergedConfig.mainApi.context_size,
      maxResponse: store.mergedConfig.mainApi.max_tokens
  })

  // 更新提示词显示
  const displayPrompt = fullMessages.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n')
  emit('update-prompt', 'main', displayPrompt)

  // 流式更新 RAF 节流：将高频 SSE chunk 合并到每帧最多刷新一次 DOM，
  // 避免每个 token 都触发完整的渲染管线（display regex + 文本染色 + 实体图标）
  let _mainStreamPendingText = null
  let _mainStreamRafId = null
  let _mainStreamFirstChunk = true

  function flushMainStreamUpdate() {
    _mainStreamRafId = null
    if (_mainStreamPendingText === null || !storyHistory.value[aiMsgIndex]) return

    const processedText = _mainStreamPendingText
    _mainStreamPendingText = null

    // 只更新数据，不触发 Vue 反应性 —— 直接写 DOM 绕过完整渲染管线
    storyHistory.value[aiMsgIndex].content = processedText
    storyHistory.value[aiMsgIndex]._streaming = true
    const domWriteOk = flushStreamingContentToDOM(processedText)
    // 首个 chunk 时 DOM 里还是 writing-indicator（content 刚从 '...' 变过来），
    // .text-body 不存在，需要先让 Vue 重渲染切到真正的文本节点
    if (!domWriteOk) {
      notifyStoryHistoryChangeSync()
    }
    const shouldFollow = isNearBottom()
    if (shouldFollow) scrollToBottom()
  }

  // 调用 API
  const response = await callAI(
    {
      ...store.currentApiConfig,
      skipPromptBuild: true,
      promptMessagesPreprocessed: true
    },
    fullMessages,
    (text) => {
      // 确保 storyHistory[aiMsgIndex] 仍然存在
      if (!storyHistory.value[aiMsgIndex]) return
      
      let processedText = text;
      processedText = normalizeMarkdownFenceContent(processedText);
      if (_mainStreamFirstChunk && (!processedText || !processedText.trim())) return
      _mainStreamFirstChunk = false

      // 暂存最新文本，用 RAF 合并到下一帧刷新
      _mainStreamPendingText = processedText
      if (_mainStreamRafId == null) {
        if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
          _mainStreamRafId = window.requestAnimationFrame(flushMainStreamUpdate)
        } else {
          _mainStreamRafId = setTimeout(flushMainStreamUpdate, 16)
        }
      }
    },
    abortController.value?.signal
  )

  // 流式结束后确保最后一个 chunk 已刷新
  if (_mainStreamPendingText !== null) {
    if (_mainStreamRafId != null) {
      typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function'
        ? window.cancelAnimationFrame(_mainStreamRafId)
        : clearTimeout(_mainStreamRafId)
      _mainStreamRafId = null
    }
    flushMainStreamUpdate()
  }
  // 清除流式标记，后续渲染将走完整管线
  if (storyHistory.value[aiMsgIndex]) {
    storyHistory.value[aiMsgIndex]._streaming = false
    notifyStoryHistoryChange()
  }

  // 提取内容和统计信息
  const responseContent = typeof response?.content === 'string'
    ? response.content
    : (typeof response === 'string' ? response : '')
  const stats = response?.stats
  if (stats) emit('update-stats', 'main', stats)

  // 处理变量指令，并把最终正文稳定写回当前楼层。
  // 注意：callAI 在“流式响应为空”时会自动降级为非流式重试，
  // 此时外层配置仍可能保持 stream=true，不能只靠 !stream 判断是否回写正文，
  // 否则系统日志里的原始回复已有正文，但故事层仍会保留 "..."，
  // 最终被外层兜底替换成 "[本层未生成正文]"。
  if (responseContent) {
    // processVariablePatch 内部已自动通知变量面板刷新
    variableSystem.processVariablePatch(responseContent)
    emit('update-response', 'main', responseContent)

    const finalizedText = finalizeBattleTaggedText(responseContent).text
    if (storyHistory.value[aiMsgIndex]) {
      const shouldFollow = !store.currentApiConfig.stream || isNearBottom()
      storyHistory.value[aiMsgIndex].content = finalizedText
      notifyStoryHistoryChange()
      if (shouldFollow) scrollToBottom()
    }
  }
}

async function executeVariableTask(context, history, options = {}) {
  // 检查开关状态
  if (!store.config.variableSystem?.enabled) return

  activeBackgroundTasks.value.add('variable')
  // 创建独立控制器
  const controller = new AbortController()
  taskControllers.value['variable'] = controller
  // notification.info('正在更新变量...', 2000)
  
  // 使用新的提示词预设逻辑 (支持多预设)
  let systemPrompt = ''
  const variableConfig = store.config.variableSystem
  const statusInfo = JSON.stringify(
    (typeof variableSystem.createPromptSnapshot === 'function'
      ? variableSystem.createPromptSnapshot()
      : variableSystem.createSnapshot()),
    null,
    2
  )

  const variableTriggerText = getLatestAssistantStoryTextForPrompt(Array.isArray(history) ? history : storyHistory.value)

  let activeEntries = []
  
  if (variableConfig?.presets && variableConfig.activePresetId) {
    const activePreset = variableConfig.presets.find(p => p.id === variableConfig.activePresetId)
    if (activePreset && activePreset.worldBooks) {
      activeEntries = activePreset.worldBooks
    }
  } else if (variableConfig?.promptEntries) {
    // 兼容旧数据
    activeEntries = variableConfig.promptEntries
  }

  if (activeEntries.length > 0) {
    const triggeredEntries = filterTriggeredPresetEntries(activeEntries, variableTriggerText)
    systemPrompt = triggeredEntries
      .map(entry => entry.content)
      .join('\n')
  } else {
    // 默认回退逻辑（如果用户删除了所有预设）
    systemPrompt = `你是一个专门服务于RPG游戏的后台数值管理系统。
你的任务是实时监控剧情文本，判断主角及重要NPC的属性数值变化。

【输出格式强制要求】
1. 必须使用 RFC 6902 JSON Patch 格式数组。
2. 必须包裹在 <variables>...</variables> 标签内。
3. 如果没有检测到任何需要更新的变量，请不要输出任何内容。

【JSON Patch 示例】
<variables>
[
  { "op": "replace", "path": "/player/attributes/HP", "value": 80 },
  { "op": "add", "path": "/player/inventory/-", "value": { "名称": "恢复药水", "描述": "回血", "效果": "HP+50", "数量": 1, "品质": "稀有", "颜色": "#0000FF", "类型": "消耗品" } },
  { "op": "replace", "path": "/好感度/小仙女", "value": 85 }
]
</variables>

【属性更新逻辑】
1. 战斗/受伤：更新【HP】。
2. 施法/消耗：更新【MP】。
3. 交易/获得：更新【金币】。
4. 状态参考：当前完整变量快照(JSON)为 {{STATUS}}。`
  }

  // 处理全局占位符
  // 1. 处理 {{nuserinput}} - 用户最新输入
  if (systemPrompt.includes('{{nuserinput}}')) {
    const lastUserMessage = storyHistory.value
      .slice()
      .reverse()
      .find(msg => msg.role === 'user')
    const lastUserInput = lastUserMessage?.content || ''
    systemPrompt = systemPrompt.replace(/{{nuserinput}}/g, lastUserInput)
  }
  
  // 2. 处理 {{contentN}} - 最近N个对话块（含玩家输入、剧情输出；首轮可含初始人生历程）
  const contentPlaceholderRegex = /{{content(\d+)}}/g
  let contentMatch
  while ((contentMatch = contentPlaceholderRegex.exec(systemPrompt)) !== null) {
    const layerCount = parseInt(contentMatch[1], 10)
    const contentText = getRecentAssistantStoryTextForPrompt(
      Array.isArray(history) ? history : storyHistory.value,
      layerCount
    )
    systemPrompt = systemPrompt.replace(new RegExp(`{{content${layerCount}}}`, 'g'), contentText)
  }
  
  // 3. 处理 {{STATUS}} - 状态占位符
  if (systemPrompt.includes('{{STATUS}}')) {
    systemPrompt = systemPrompt.replace(/{{STATUS}}/g, statusInfo)
  } else {
    // 如果没有占位符，默认追加在最后，确保 AI 知道当前状态
    systemPrompt += `\n当前完整变量快照(JSON):\n${statusInfo}`
  }

  // 4. 处理 {{GEOGRAPHY}} - 地理信息占位符
  if (systemPrompt.includes('{{GEOGRAPHY}}')) {
    // 确保从正确的来源获取地图数据
    const geoPolicy = store.config.worldGeoPolicy || 'normal'
    const geoMapData = store.activeMapSnapshot?.mapData || context?.mapData || null
    const geoMapPackName = store.activeMapSnapshot?.mapPackName || context?.mapPackName || ''
    
    const geoInfo = formatWorldGeoToonInfo({
      mapData: geoMapData,
      mapPackName: geoMapPackName,
      policy: geoPolicy
    })
    systemPrompt = systemPrompt.replace(/{{GEOGRAPHY}}/g, geoInfo)
  }

  if (!systemPrompt.trim()) {
    emit('update-prompt', 'variable', '[VARIABLE]\n当前无命中的蓝灯/绿灯预设条目，已跳过变量更新。')
    emitTaskResponse('variable', '', options)
    updateSystemLogTaskCell('variable', {
      status: 'skipped',
      detail: '当前无命中的变量预设条目',
      retryable: false
    }, options)
    activeBackgroundTasks.value.delete('variable')
    delete taskControllers.value['variable']
    emit('update-background-task', Array.from(activeBackgroundTasks.value))
    return
  }

  const messages = [
    { role: 'system', content: systemPrompt }
  ]
  
  // 更新提示词显示
  const displayPrompt = messages.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n')
  emit('update-prompt', 'variable', displayPrompt)
  
  try {
    const apiConfig = getApiConfig(store.config.variableSystem?.apiPresetId)
    emitTaskResponse('variable', '', options)

    const response = await callAI(
      { ...apiConfig, skipPromptBuild: true, temperature: apiConfig.temperature !== undefined ? apiConfig.temperature : 0.1 },
      messages,
      (text) => {
        if (!activeBackgroundTasks.value.has('variable')) return
        const streamedText = typeof text === 'string' ? text : String(text ?? '')
        emitTaskResponse('variable', streamedText, options)
      },
      controller.signal
    )
    
    // 提取内容和统计信息
    const res = typeof response?.content === 'string'
      ? response.content
      : (typeof response === 'string' ? response : '')
    const stats = response?.stats
    if (stats) emit('update-stats', 'variable', stats)
    emitTaskResponse('variable', res || '', options)

    // 使用变量系统解析指令
    if (res) {
      const {
        hasUpdates,
        updateCount = 0,
        rfcOperationCount = 0,
        mergePatchCount = 0
      } = variableSystem.processVariablePatch(res)
      updateSystemLogTaskCell('variable', {
        status: 'success',
        detail: hasUpdates ? '变量已更新' : '本轮未检测到变量变更',
        retryable: false,
        error: '',
        metrics: [
          buildSystemLogTaskMetric('变更', updateCount, '项', hasUpdates ? 'success' : 'muted'),
          buildSystemLogTaskMetric('RFC', rfcOperationCount, '条'),
          buildSystemLogTaskMetric('Merge', mergePatchCount, '条')
        ].filter(Boolean)
      }, options)
      if (hasUpdates) {
        // currentStats / maxStats / gold 已改为 computed，
        // 会随着 variableSystemState 响应式自动刷新，无需手动赋值。
        // processVariablePatch 内部已自动通知变量面板刷新。
        notifyRuntimeLog('状态已更新', 'success', 2000, { source: 'variable' })
      }
    } else {
      updateSystemLogTaskCell('variable', {
        status: 'success',
        detail: '变量任务已执行，但未返回补丁',
        retryable: false,
        error: '',
        metrics: [buildSystemLogTaskMetric('变更', 0, '项', 'muted')]
      }, options)
    }
  } catch (e) {
    if (e?.name === 'AbortError' || e?.message === 'The user aborted a request.') {
      console.log('[variable] 变量更新请求已取消')
      updateSystemLogTaskCell('variable', {
        status: 'cancelled',
        detail: '变量更新已取消',
        retryable: true,
        error: ''
      }, options)
      notifyRuntimeLog('变量更新已取消', 'info', 2000, { source: 'variable' })
    } else {
      console.warn('Variable task failed:', e)
      updateSystemLogTaskCell('variable', {
        status: 'error',
        detail: '变量更新失败',
        retryable: true,
        error: e?.message || '未知错误'
      }, options)
      notifyRuntimeLog(`变量更新失败: ${e.message}`, 'error', 4000, { source: 'variable' })
    }
    if (options.throwOnError) throw e
  } finally {
    activeBackgroundTasks.value.delete('variable')
    delete taskControllers.value['variable']
  }
}

async function executeWorldTask(context, history, options = {}) {
  const worldConfig = getNormalizedWorldEvolutionConfig()
  if (!worldConfig?.enabled) {
    updateSystemLogTaskCell('world', {
      status: 'skipped',
      detail: '世界演化未启用',
      retryable: false
    }, options)
    return
  }

  activeBackgroundTasks.value.add('world')
  updateSystemLogTaskCell('world', {
    status: 'running',
    detail: options.force ? '正在重新推演世界变化…' : '正在推演世界变化…',
    error: '',
    retryable: false,
    startedAt: Date.now()
  }, options)
  const controller = new AbortController()
  taskControllers.value['world'] = controller

  try {
    const variableState = variableSystem.getSystemState()
    const existingWorldEvents = variableSystem.getWorldEvents()
    const payload = buildWorldEvolutionPromptPayload({
      worldEvolutionConfig: worldConfig,
      storyHistory: storyHistory.value,
      variableState,
      mapData: store.activeMapSnapshot?.mapData || context?.mapData || null,
      mapPackName: store.activeMapSnapshot?.mapPackName || context?.mapPackName || '',
      geoPolicy: store.config.worldGeoPolicy || 'normal',
      existingWorldEvents,
      force: options.force === true
    })

    if (payload.batch.assistantCount === 0) {
      emit('update-prompt', 'world', '[世界演化] 当前暂无可用于演化的正文层。')
      emitTaskResponse('world', '', options)
      updateSystemLogTaskCell('world', {
        status: 'skipped',
        detail: '当前暂无可用于世界演化的正文层',
        retryable: false
      }, options)
      return
    }

    if (!payload.batch.shouldEvolve && !options.force) {
      const skipMessage = `[世界演化] 本轮累计正文 ${payload.batch.pendingCount}/${payload.batch.interval}，未达到执行条件。`
      emit('update-prompt', 'world', skipMessage)
      emitTaskResponse('world', skipMessage, options)
      updateSystemLogTaskCell('world', {
        status: 'skipped',
        detail: `未达到执行条件（${payload.batch.pendingCount}/${payload.batch.interval}）`,
        retryable: false,
        metrics: [buildSystemLogTaskMetric('累计', payload.batch.pendingCount, '层')]
      }, options)
      return
    }

    if (!String(payload.promptText || '').trim()) {
      const skipMessage = '[世界演化] 当前无命中的蓝灯/绿灯预设条目，已跳过世界演化。'
      emit('update-prompt', 'world', skipMessage)
      emitTaskResponse('world', skipMessage, options)
      updateSystemLogTaskCell('world', {
        status: 'skipped',
        detail: '当前无命中的世界演化预设条目',
        retryable: false
      }, options)
      return
    }

    const messages = [...payload.messages]
    const instructionParts = [
      `请严格按协议输出本次世界演化结果。`,
      `优先使用 operations 增量操作语法；仅在确实需要整块重列结果时，再输出完整的 worldEvents 或 characterUpdates。`,
      `本次演化正文批次范围：第${payload.batch.batchStartLayer}层至第${payload.batch.batchEndLayer}层。`
    ]
    if (options.additionalInstruction) {
      instructionParts.push(`额外要求：${options.additionalInstruction}`)
    }
    messages.push({
      role: 'user',
      content: instructionParts.join('\n')
    })

    emit('update-prompt', 'world', messages.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n'))
    emitTaskResponse('world', '', options)

    const apiConfig = getApiConfig(worldConfig.apiPresetId)
    const response = await callAI(
      { ...apiConfig, stream: false, skipPromptBuild: true },
      messages,
      null,
      controller.signal
    )

    const res = typeof response?.content === 'string'
      ? response.content
      : (typeof response === 'string' ? response : '')
    const stats = response?.stats
    if (stats) emit('update-stats', 'world', stats)

    const parsed = parseWorldEvolutionResponse(res, {
      existingWorldEvents
    })
    if (parsed.parseError && parsed.worldEvents.length === 0 && parsed.characterUpdates.length === 0) {
      throw new Error('世界演化结果解析失败')
    }

    const rollbackSnapshot = captureWorldEvolutionRollbackSnapshot(
      worldConfig,
      existingWorldEvents,
      parsed.characterUpdates,
      variableState
    )
    const mergedEvents = mergeWorldEvolutionEvents(
      existingWorldEvents,
      parsed.worldEvents,
      parsed.worldEventsMode
    )
    const committedWorldEvents = variableSystem.setWorldEvents(mergedEvents)
    const mergedActivities = mergeWorldEvolutionActivities(worldConfig.characterActivities, parsed.characterUpdates)
    const characterUpdateResult = applyWorldEvolutionCharacterUpdates(parsed.characterUpdates)
    const proactiveInteractionResult = applyWorldEvolutionNpcInteractions(parsed.npcInteractions)
    const rawWorldEvolutionLogs = [
      ...buildWorldEvolutionRawEventLogs(parsed.worldEvents),
      ...buildWorldEvolutionRawCharacterUpdateLogs(parsed.characterUpdates),
      ...buildWorldEvolutionRawNpcInteractionLogs(parsed.npcInteractions),
      ...buildWorldEvolutionOperationLogs(parsed.operations)
    ]
    const fallbackWorldEvolutionLogs = [
      ...collectWorldEvolutionEventLogs(existingWorldEvents, committedWorldEvents),
      ...characterUpdateResult.logs,
      ...proactiveInteractionResult.logs
    ]
    const worldEvolutionLogs = rawWorldEvolutionLogs.length > 0
      ? rawWorldEvolutionLogs
      : fallbackWorldEvolutionLogs
    appendSystemLogEntries(worldEvolutionLogs, { source: 'world_evolution' })
    syncWorldEventAnnouncementMonitor(existingWorldEvents, committedWorldEvents)

    store.config.worldEvolution = normalizeWorldEvolutionConfig({
      ...worldConfig,
      worldEvents: committedWorldEvents,
      characterActivities: mergedActivities,
      lastEvolvedAssistantCount: payload.batch.assistantCount,
      lastEvolutionAt: Date.now(),
      lastAppliedRollback: rollbackSnapshot
    })

    const proactiveSummary = proactiveInteractionResult.queuedCount > 0
      ? `，触发 ${proactiveInteractionResult.queuedCount} 条主动联系`
      : ''
    const summary = `世界演化完成：同步 ${committedWorldEvents.length} 个世界事件，推进 ${characterUpdateResult.appliedCount} 名人物${proactiveSummary}。`
    updateSystemLogTaskCell('world', {
      status: 'success',
      detail: summary,
      retryable: false,
      error: '',
      metrics: [
        buildSystemLogTaskMetric('事件', committedWorldEvents.length, '个', 'success'),
        buildSystemLogTaskMetric('人物', characterUpdateResult.appliedCount, '名'),
        buildSystemLogTaskMetric('联系', proactiveInteractionResult.queuedCount || 0, '条')
      ].filter(Boolean)
    }, options)
    notification.pushSystemLog(summary, {
      type: 'info',
      source: 'world_evolution_summary',
      ...buildCurrentSystemLogTimeContext(),
      duration: 4200
    })
    emitTaskResponse('world', res || summary, options)
    await saveGameState({ immediate: true })

    if (options.force) {
      notification.success(summary, 2000)
    }
  } catch (e) {
    if (e?.name === 'AbortError' || e?.message === 'The user aborted a request.') {
      console.log('[world] 世界推演请求已取消')
      updateSystemLogTaskCell('world', {
        status: 'cancelled',
        detail: '世界推演已取消',
        retryable: true,
        error: ''
      }, options)
      notifyRuntimeLog('世界推演已取消', 'info', 2000, { source: 'world_evolution' })
    } else {
      console.warn('World task failed:', e)
      updateSystemLogTaskCell('world', {
        status: 'error',
        detail: '世界推演失败',
        retryable: true,
        error: e?.message || '未知错误'
      }, options)
      notifyRuntimeLog(`世界推演失败: ${e.message}`, 'error', 4000, { source: 'world_evolution' })
    }
    if (options.throwOnError) throw e
  } finally {
    activeBackgroundTasks.value.delete('world')
    delete taskControllers.value['world']
  }
}

async function executeMemoryTask(context, history, force = false, specificType = null, options = {}) {
  const historyMessages = Array.isArray(history) && history.length > 0
    ? history
    : storyHistory.value
  if (!store.globalConfig.memorySystem?.enabled) {
    ;['memory_ingest', 'memory_summary', 'vector_extract'].forEach((taskId) => {
      updateSystemLogTaskCell(taskId, {
        status: 'skipped',
        detail: '记忆系统未启用',
        retryable: false
      }, options)
    })
    return
  }

  const summaryOnly = specificType === 'memory_summary'
  const ingestOnly = specificType === 'memory_ingest'

  try {
    updateSystemLogTaskCell('memory_ingest', {
      status: 'running',
      detail: summaryOnly ? '正在为摘要重试准备记忆写入…' : '正在执行记忆写入…',
      error: '',
      retryable: false,
      startedAt: Date.now()
    }, options)
    updateSystemLogTaskCell('memory_summary', {
      status: summaryOnly ? 'running' : 'pending',
      detail: summaryOnly ? '正在重新执行摘要保存…' : '等待摘要保存阶段…',
      error: '',
      retryable: false,
      startedAt: Date.now()
    }, options)
    if (store.globalConfig.memorySystem?.vectorEnabled === true && !summaryOnly) {
      updateSystemLogTaskCell('vector_extract', {
        status: 'pending',
        detail: '等待向量提取阶段…',
        error: '',
        retryable: false
      }, options)
    } else {
      updateSystemLogTaskCell('vector_extract', {
        status: 'skipped',
        detail: summaryOnly ? '摘要重跑未触发向量提取' : '向量提取未启用',
        retryable: false
      }, options)
    }

    activeBackgroundTasks.value.add('memory_ingest')
    emit('update-background-task', Array.from(activeBackgroundTasks.value))
    emit('update-prompt', 'memory_ingest', summaryOnly ? '正在重新执行摘要保存所需的叙事记忆写入...' : '正在生成叙事记忆写入提示词...')
    emitTaskResponse('memory_ingest', '', options)
    emit('update-prompt', 'memory_summary', summaryOnly ? '正在重新执行摘要保存...' : '等待摘要保存阶段...')
    emitTaskResponse('memory_summary', '', options)

    const memoryTaskSource = force
      ? 'manual_memory_ingest'
      : (Number.isInteger(Number(options?.aiMsgIndex)) ? 'adventure_memory_task' : 'memory_ingest_panel')

    if (summaryOnly) {
      const summaryRetryResult = await memorySystem.retryNarrativeSummaryRecord(null, historyMessages)

      if (!summaryRetryResult?.success) {
        throw new Error(summaryRetryResult?.message || '摘要重试失败')
      }

      const summaryApplyResult = summaryRetryResult?.applyResult || { otherCharacterCount: 0, playerCount: 0, itemCount: 0 }
      const summaryCounts = [
        `其他角色记忆: ${summaryApplyResult.otherCharacterCount ?? 0}`,
        `玩家记忆: ${summaryApplyResult.playerCount ?? 0}`,
        `物件记忆: ${summaryApplyResult.itemCount ?? 0}`
      ].join('\n')

      updateSystemLogTaskCell('memory_ingest', {
        status: 'success',
        detail: '摘要重试无需重新执行叙事记忆写入。',
        retryable: false,
        error: ''
      }, options)

      if (Array.isArray(summaryRetryResult?.promptMessages) && summaryRetryResult.promptMessages.length > 0) {
        const displayPrompt = summaryRetryResult.promptMessages
          .map(m => `[${m.role.toUpperCase()}]\n${m.content}`)
          .join('\n\n')
        emit('update-prompt', 'memory_summary', displayPrompt)
      } else {
        emit('update-prompt', 'memory_summary', '摘要重试已完成。')
      }

      if (typeof summaryRetryResult?.rawResponse === 'string' && summaryRetryResult.rawResponse.trim()) {
        emitTaskResponse('memory_summary', `${summaryCounts}\n\n${summaryRetryResult.rawResponse}`, options)
      } else {
        emitTaskResponse('memory_summary', summaryCounts, options)
      }

      updateSystemLogTaskCell('memory_summary', {
        status: 'success',
        detail: summaryCounts,
        retryable: false,
        error: '',
        metrics: [
          buildSystemLogTaskMetric('其他角色', summaryApplyResult.otherCharacterCount ?? 0, '条', 'success'),
          buildSystemLogTaskMetric('玩家', summaryApplyResult.playerCount ?? 0, '条'),
          buildSystemLogTaskMetric('物件', summaryApplyResult.itemCount ?? 0, '条')
        ].filter(Boolean)
      }, options)

      if (force) {
        notifyRuntimeLog('记忆摘要重跑完成', 'success', 2000, { source: 'memory_summary' })
      }
      return
    }

    const ingestResult = await memorySystem.ingestRecentNarrativeBatch(historyMessages, {
      recentTurnPairs: memorySystem.config.value.protocol?.recentTurnPairs,
      source: memoryTaskSource,
      force,
      onRetry: ({ attempt, nextAttempt, maxAttempts, error }) => {
        emit('update-prompt', 'memory_ingest', `叙事记忆写入失败，正在准备第 ${nextAttempt}/${maxAttempts} 次尝试...`)
        emitTaskResponse('memory_ingest', `[第 ${attempt} 次失败] ${error?.message || '未知错误'}`, options)
      }
    })

    if (!ingestResult?.success) {
      throw ingestResult?.error || new Error(ingestResult?.message || '记忆写入失败')
    }

    updateSystemLogTaskCell('memory_ingest', {
      status: 'success',
      detail: ingestResult?.message || '已完成对象化叙事记忆写入。',
      retryable: false,
      error: '',
      metrics: [
        buildSystemLogTaskMetric('尝试', ingestResult?.attemptsUsed || 1, '次', ingestResult?.didRetry ? 'warning' : '')
      ].filter(Boolean)
    }, options)

    const targetAiMsgIndex = Number.isInteger(Number(options?.aiMsgIndex))
      ? Number(options.aiMsgIndex)
      : -1
    if (syncAssistantNarrativeMemorySnapshot(targetAiMsgIndex)) {
      saveGameState().catch((err) => {
        console.warn('保存叙事热态快照失败:', err)
      })
    }

    if (ingestResult?.didRetry) {
      notifyRuntimeLog(`叙事记忆写入已自动重试并成功（共 ${ingestResult.attemptsUsed || 1} 次）`, 'success', 2500, { source: 'memory_ingest' })
    }

    if (Array.isArray(ingestResult?.promptMessages) && ingestResult.promptMessages.length > 0) {
      const displayPrompt = ingestResult.promptMessages
        .map(m => `[${m.role.toUpperCase()}]\n${m.content}`)
        .join('\n\n')
      emit('update-prompt', 'memory_ingest', displayPrompt)
    } else {
      emit('update-prompt', 'memory_ingest', ingestResult?.message || '当前没有生成可发送的叙事记忆写入提示词。')
    }

    if (ingestResult?.stats) {
      emit('update-stats', 'memory_ingest', ingestResult.stats)
    }

    if (typeof ingestResult?.rawResponse === 'string' && ingestResult.rawResponse.trim()) {
      emitTaskResponse('memory_ingest', ingestResult.rawResponse, options)
    } else {
      emitTaskResponse('memory_ingest', ingestResult?.message || '已完成对象化叙事记忆写入。', options)
    }

    if (Array.isArray(ingestResult?.summaryPromptMessages) && ingestResult.summaryPromptMessages.length > 0) {
      const displayPrompt = ingestResult.summaryPromptMessages
        .map(m => `[${m.role.toUpperCase()}]\n${m.content}`)
        .join('\n\n')
      emit('update-prompt', 'memory_summary', displayPrompt)
    } else {
      emit('update-prompt', 'memory_summary', ingestResult?.summaryError ? '摘要保存阶段执行失败。' : '本轮未触发摘要保存。')
    }

    if (ingestResult?.summaryStats) {
      emit('update-stats', 'memory_summary', ingestResult.summaryStats)
    }

    const summaryCounts = ingestResult?.summaryApplyResult
      ? [
          `其他角色记忆: ${ingestResult.summaryApplyResult.otherCharacterCount ?? 0}`,
          `玩家记忆: ${ingestResult.summaryApplyResult.playerCount ?? 0}`,
          `物件记忆: ${ingestResult.summaryApplyResult.itemCount ?? 0}`
        ].join('\n')
      : ''

    if (typeof ingestResult?.summaryRawResponse === 'string' && ingestResult.summaryRawResponse.trim()) {
      emitTaskResponse('memory_summary', `${summaryCounts ? `${summaryCounts}\n\n` : ''}${ingestResult.summaryRawResponse}`, options)
    } else if (ingestResult?.summaryError) {
      emitTaskResponse('memory_summary', `[摘要保存失败]: ${ingestResult.summaryError?.message || ingestResult.summaryError}`, options)
    } else {
      emitTaskResponse('memory_summary', summaryCounts || '本轮未触发摘要保存。', options)
    }

    if (ingestResult?.summaryError) {
      updateSystemLogTaskCell('memory_summary', {
        status: 'error',
        detail: '摘要保存失败',
        retryable: true,
        error: ingestResult.summaryError?.message || String(ingestResult.summaryError || '未知错误')
      }, options)
    } else {
      updateSystemLogTaskCell('memory_summary', {
        status: 'success',
        detail: summaryCounts || '本轮未触发摘要保存。',
        retryable: false,
        error: '',
        metrics: [
          buildSystemLogTaskMetric('其他角色', ingestResult?.summaryApplyResult?.otherCharacterCount ?? 0, '条', 'success'),
          buildSystemLogTaskMetric('玩家', ingestResult?.summaryApplyResult?.playerCount ?? 0, '条'),
          buildSystemLogTaskMetric('物件', ingestResult?.summaryApplyResult?.itemCount ?? 0, '条')
        ].filter(Boolean)
      }, options)
    }

    if (store.globalConfig.memorySystem?.vectorEnabled === true && !summaryOnly) {
      updateSystemLogTaskCell('vector_extract', {
        status: 'running',
        detail: '正在提取长程向量事实…',
        error: '',
        retryable: false,
        startedAt: Date.now()
      }, options)

      const result = await memorySystem.extractVectorMemory(historyMessages, force, (prompt) => {
        const displayPrompt = prompt.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n')
        emit('update-prompt', 'vector_extract', `${displayPrompt}\n\n[长程事实层] 当前同步更新向量事实库。`)
      })

      if (result?.stats) emit('update-stats', 'vector_extract', result.stats)
      if (result?.rawResponse) {
        emitTaskResponse('vector_extract', result.rawResponse, options)
      } else if (result?.message) {
        emitTaskResponse('vector_extract', result.message, options)
      }

      if (result?.parseFailed) {
        updateSystemLogTaskCell('vector_extract', {
          status: 'error',
          detail: result?.message || '向量提取返回内容解析失败，将在下次自动重试',
          retryable: true,
          error: '返回内容无法解析为有效 JSON'
        }, options)
      } else {
        updateSystemLogTaskCell('vector_extract', {
          status: 'success',
          detail: result?.message || '已完成向量事实提取。',
          retryable: false,
          error: '',
          metrics: [
            buildSystemLogTaskMetric('条目', result?.count ?? 0, '条', (result?.count || 0) > 0 ? 'success' : 'muted')
          ].filter(Boolean)
        }, options)
      }
    }

    if (force) {
      notifyRuntimeLog(
        summaryOnly ? '记忆摘要重跑完成' : (ingestOnly ? '叙事记忆写入重跑完成' : '新记忆系统写入完成'),
        'success',
        2000,
        { source: summaryOnly ? 'memory_summary' : 'memory_ingest' }
      )
    }
  } catch (e) {
    if (e?.name === 'AbortError' || e?.message === 'The user aborted a request.') {
      console.log('[memory_ingest] 记忆写入请求已取消')
      emitTaskResponse('memory_ingest', '[已取消] 叙事记忆写入请求已取消。', options)
      updateSystemLogTaskCell('memory_ingest', {
        status: 'cancelled',
        detail: '记忆写入已取消',
        retryable: true,
        error: ''
      }, options)
      updateSystemLogTaskCell('memory_summary', {
        status: 'skipped',
        detail: '记忆写入已取消，摘要未执行',
        retryable: false
      }, options)
      updateSystemLogTaskCell('vector_extract', {
        status: 'skipped',
        detail: '记忆写入已取消，向量提取未执行',
        retryable: false
      }, options)
      notifyRuntimeLog('记忆写入已取消', 'info', 2000, { source: 'memory_ingest' })
    } else {
      console.warn('[memory_ingest] 记忆写入失败:', e)
      emitTaskResponse('memory_ingest', `[写入失败]: ${e.message}`, options)
      updateSystemLogTaskCell('memory_ingest', {
        status: 'error',
        detail: '记忆写入失败',
        retryable: true,
        error: e?.message || '未知错误'
      }, options)
      updateSystemLogTaskCell('memory_summary', {
        status: 'skipped',
        detail: '记忆写入失败，摘要未执行',
        retryable: false
      }, options)
      updateSystemLogTaskCell('vector_extract', {
        status: 'skipped',
        detail: '记忆写入失败，向量提取未执行',
        retryable: false
      }, options)
      if (force) notifyRuntimeLog(`记忆写入失败: ${e.message}`, 'error', 4000, { source: 'memory_ingest' })
    }
    if (options.throwOnError) throw e
  } finally {
    activeBackgroundTasks.value.delete('memory_ingest')
    emit('update-background-task', Array.from(activeBackgroundTasks.value))
  }
}

async function executeTextOptimizationTask(context, history, aiMsgIndex, options = {}) {
  const currentMsg = storyHistory.value[aiMsgIndex]
  if (!currentMsg || !currentMsg.content) return

  activeBackgroundTasks.value.add('text_optimization')
  // 创建独立控制器
  const controller = new AbortController()
  taskControllers.value['text_optimization'] = controller
  
  try {
     const originalText = currentMsg.content
     
     const historySource = storyHistory.value.slice(0, aiMsgIndex + 1)

     // 准备用户最新输入
     const lastUserMsg = historySource
        .slice(0, -1)
        .reverse()
        .find(m => m.role === 'user')
     const nuserinput = lastUserMsg ? lastUserMsg.content : ''

     // 生成变量快照 {{STATUS}}
     const statusInfo = JSON.stringify(
       (typeof variableSystem.createPromptSnapshot === 'function'
         ? variableSystem.createPromptSnapshot()
         : variableSystem.createSnapshot()),
       null,
       2
     )

     // 生成地理信息 {{GEOGRAPHY}}
     const geoPolicy = store.config.worldGeoPolicy || 'normal'
     const geoMapData = store.activeMapSnapshot?.mapData || context?.mapData || null
     const geoMapPackName = store.activeMapSnapshot?.mapPackName || context?.mapPackName || ''
     const geoInfo = formatWorldGeoToonInfo({
       mapData: geoMapData,
       mapPackName: geoMapPackName,
       policy: geoPolicy
     })

     const rawTextOptimizationPrompts = Array.isArray(store.globalConfig.textOptimizationPrompts)
        ? store.globalConfig.textOptimizationPrompts
        : []
     const triggeredTextOptimizationPrompts = filterTriggeredPresetEntries(rawTextOptimizationPrompts, originalText)

     let sysPromptContent = ''
     if (rawTextOptimizationPrompts.length > 0) {
        sysPromptContent = triggeredTextOptimizationPrompts
           .map(p => p.content)
           .join('\n')
     } else {
        sysPromptContent = '你是一位资深小说编辑。请结合提示词中显式插入的最近剧情进行润色。保持原意，不要增加新剧情。直接输出润色后的文本。\n\n【最近剧情（含当前待润色正文）】\n{{content3}}'
     }

     const macroEngine = new MacroEngine({
         'user': context.userName,
         'char': context.charName,
         'input': originalText,
         'nuserinput': nuserinput,
         'STATUS': statusInfo,
         'GEOGRAPHY': geoInfo
     }, historySource, [])
     sysPromptContent = macroEngine.process(sysPromptContent)

     if (!sysPromptContent.trim()) {
        emit('update-prompt', 'text_optimization', '[TEXT_OPTIMIZATION]\n当前无命中的蓝灯/绿灯预设条目，已跳过正文优化。')
        emit('update-response', 'text_optimization', '')
        return
     }
     
     const optimizePrompt = [
        { role: 'system', content: sysPromptContent }
     ]
     
     emit('update-prompt', 'text_optimization', optimizePrompt.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n'))

     const apiConfig = getApiConfig(store.globalConfig.textOptimizationApiPresetId)
     emit('update-response', 'text_optimization', '')

     // 正文优化流式 RAF 节流
     let _optStreamPending = null
     let _optStreamRaf = null
     function flushOptStreamUpdate() {
       _optStreamRaf = null
       if (_optStreamPending === null || !storyHistory.value[aiMsgIndex]) return
       const text = _optStreamPending
       _optStreamPending = null
       storyHistory.value[aiMsgIndex].content = text
       storyHistory.value[aiMsgIndex]._streaming = true
       const domWriteOk = flushStreamingContentToDOM(text)
       if (!domWriteOk) {
         notifyStoryHistoryChangeSync()
       }
       const shouldFollow = isNearBottom()
       if (shouldFollow) scrollToBottom()
     }

     const response = await callAI(
        { ...apiConfig, skipPromptBuild: true },
        optimizePrompt,
        (text) => {
            if (!activeBackgroundTasks.value.has('text_optimization') || !storyHistory.value[aiMsgIndex]) return
            const streamedText = typeof text === 'string' ? text : String(text ?? '')
            emit('update-response', 'text_optimization', streamedText)

            if (streamedText) {
               const cleanedText = normalizeMarkdownFenceContent(streamedText)
               _optStreamPending = cleanedText
               if (_optStreamRaf == null) {
                 _optStreamRaf = typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
                   ? window.requestAnimationFrame(flushOptStreamUpdate)
                   : setTimeout(flushOptStreamUpdate, 16)
               }
            }
        },
        controller.signal
     )

     // 确保最后 chunk 刷新
     if (_optStreamPending !== null) {
       if (_optStreamRaf != null) {
         typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function'
           ? window.cancelAnimationFrame(_optStreamRaf) : clearTimeout(_optStreamRaf)
         _optStreamRaf = null
       }
       flushOptStreamUpdate()
     }
     if (storyHistory.value[aiMsgIndex]) {
       storyHistory.value[aiMsgIndex]._streaming = false
       notifyStoryHistoryChange()
     }
     
     // Update stats/response if needed
     const stats = response?.stats
     if (stats) emit('update-stats', 'text_optimization', stats)
     const resContent = typeof response?.content === 'string'
       ? response.content
       : (typeof response === 'string' ? response : '')
     if (resContent) {
       emit('update-response', 'text_optimization', resContent)

       const finalizedText = normalizeMarkdownFenceContent(resContent) || resContent
       if (storyHistory.value[aiMsgIndex]) {
         const shouldFollow = !apiConfig.stream || isNearBottom()
         storyHistory.value[aiMsgIndex].content = finalizedText
         notifyStoryHistoryChange()
         if (shouldFollow) scrollToBottom()
       }
     }

  } catch (e) {
     if (e?.name === 'AbortError' || e?.message === 'The user aborted a request.') {
       console.log('[text_optimization] 正文优化请求已取消')
       notifyRuntimeLog('正文优化已取消', 'info', 2000, { source: 'text_optimization' })
     } else {
       console.warn('Text Optimization failed:', e)
       notifyRuntimeLog(`正文优化失败: ${e.message}`, 'error', 4000, { source: 'text_optimization' })
     }
     if (options.throwOnError) throw e
  } finally {
     activeBackgroundTasks.value.delete('text_optimization')
     delete taskControllers.value['text_optimization']
  }
}

async function executeTextToVideoTask(context, history, aiMsgIndex, options = {}) {
  // 查找最近的 AI 回复消息
  const len = storyHistory.value.length
  if (len === 0) return

  let targetMsg = null
  let targetIndex = -1
  for (let i = len - 1; i >= 0; i--) {
    const msg = storyHistory.value[i]
    if (msg.role === 'assistant' && msg.content && msg.content !== '...' && msg.content !== '...retrieving...') {
      targetMsg = msg
      targetIndex = i
      break
    }
  }

  if (!targetMsg) {
    console.warn('[text_to_video] 未找到可用于视频生成的剧情消息')
    return
  }

  activeBackgroundTasks.value.add('text_to_video')
  const controller = new AbortController()
  taskControllers.value['text_to_video'] = controller

  try {
    // 1. 准备视频提示词指令（从 videoPrompts 配置读取，类似 MainGame）
    let videoPromptInstruction = ''
    if (store.globalConfig.videoPrompts && store.globalConfig.videoPrompts.length > 0) {
      videoPromptInstruction = store.globalConfig.videoPrompts
        .filter(p => p.enabled)
        .map(p => p.content)
        .join('\n')
    } else {
      videoPromptInstruction = '【最近剧情】\n{{content3}}\n\n请根据以上剧情，生成一段详细的视频画面描述提示词。'
    }

    // 2. 解析宏变量
    const promptContext = context || await store.getPromptContext()
    const content3 = getPromptHistoryText(storyHistory.value, 3)

    const lastUserMsg = storyHistory.value
      .slice()
      .reverse()
      .find(m => m.role === 'user')
    const nuserinput = lastUserMsg ? lastUserMsg.content : ''

    const macroEngine = new MacroEngine({
      'user': promptContext.userName,
      'char': promptContext.charName,
      'input': targetMsg.content,
      'content1': targetMsg.content,
      'content3': content3,
      'nuserinput': nuserinput
    }, storyHistory.value, [])

    const resolvedPrompt = macroEngine.process(videoPromptInstruction)

    // 更新提示词显示
    emit('update-prompt', 'text_to_video', `[USER]\n${resolvedPrompt}`)

    // 3. 调用 LLM 获取视频画面描述
    let visualDescription = ''
    try {
      const vidApiConfig = getApiConfig(store.globalConfig.videoApiPresetId)
      const llmConfig = { ...vidApiConfig, stream: false, skipPromptBuild: true }
      const llmMessages = [{ role: 'user', content: resolvedPrompt }]
      const result = await callAI(llmConfig, llmMessages, null, controller.signal)
      if (result && result.content) {
        visualDescription = result.content
      }
    } catch (e) {
      if (e?.name === 'AbortError' || e?.message === 'The user aborted a request.') {
        console.log('[text_to_video] 视频提示词生成已取消')
        notifyRuntimeLog('文生视频已取消', 'info', 2000, { source: 'text_to_video' })
        if (options.throwOnError) throw e
        return
      }
      console.error('[text_to_video] LLM 视频提示词生成失败:', e)
      // 回退：直接使用目标消息内容
      visualDescription = targetMsg.content
    }

    if (!visualDescription) {
      console.warn('[text_to_video] 无法获取视频描述内容')
      return
    }

    emit('update-response', 'text_to_video', visualDescription)

    // 4. 生成视频
    const currentConfig = store.globalConfig.storyVideoConfig || {}
    try {
      const task = await generateVideoForLayer(
        targetIndex,
        targetMsg.id || null,
        visualDescription,
        currentConfig,
        { skipPromptConversion: true }
      )
      if (task) {
        if (task.status === 'failed') {
          notifyRuntimeLog(`视频生成失败: ${task.errorMessage || '未知错误'}`, 'error', 4000, { source: 'text_to_video' })
        } else {
          notifyRuntimeLog('视频生成任务已创建', 'success', 2000, { source: 'text_to_video' })
        }
      }
    } catch (e) {
      console.error('[text_to_video] 视频生成任务创建失败:', e)
      notifyRuntimeLog(`视频任务创建失败: ${e.message}`, 'error', 4000, { source: 'text_to_video' })
    }
  } catch (e) {
    if (e?.name === 'AbortError' || e?.message === 'The user aborted a request.') {
      console.log('[text_to_video] 文生视频请求已取消')
      notifyRuntimeLog('文生视频已取消', 'info', 2000, { source: 'text_to_video' })
    } else {
      console.warn('Text-to-video task failed:', e)
      notifyRuntimeLog(`文生视频失败: ${e.message}`, 'error', 4000, { source: 'text_to_video' })
    }
    if (options.throwOnError) throw e
  } finally {
    activeBackgroundTasks.value.delete('text_to_video')
    delete taskControllers.value['text_to_video']
  }
}

function cancelTask(taskId) {
  if (taskControllers.value[taskId]) {
    taskControllers.value[taskId].abort()
    delete taskControllers.value[taskId]
    console.log(`Task ${taskId} cancelled`)
  }
  activeBackgroundTasks.value.delete(taskId)
  emit('update-background-task', Array.from(activeBackgroundTasks.value))
}

function cancelGeneration() {
  if (abortController.value) {
    abortController.value.abort()
    abortController.value = null
  }
  // Cancel all background tasks
  for (const taskId in taskControllers.value) {
    taskControllers.value[taskId].abort()
    delete taskControllers.value[taskId]
  }
  activeBackgroundTasks.value.clear()
}

async function resendStoryJudgmentTask(additionalInstruction = '') {
  activeBackgroundTasks.value.add('story_judgment')
  emit('update-background-task', Array.from(activeBackgroundTasks.value))
  updateSystemLogTaskCell('story_judgment', {
    status: 'running',
    detail: '正在请求 AI 判定当前剧情节点…',
    error: '',
    retryable: false,
    startedAt: Date.now()
  })

  try {
    const currentId = await store.getCurrentStoryBookPackId()
    if (!currentId) {
      throw new Error('当前没有启用中的剧情书')
    }

    const rawPack = await db.getWorldInfoPack(currentId)
    if (!rawPack || rawPack.type !== 'storybook') {
      throw new Error('当前没有可用的剧情书数据')
    }

    const graph = ensureStoryGraph(rawPack.storyGraph || {})
    const nodes = Array.isArray(graph.nodes) ? graph.nodes : []
    const edges = Array.isArray(graph.edges) ? graph.edges : []
    const settings = graph.settings || {}

    if (nodes.length === 0) {
      throw new Error('当前剧情书没有可判定的节点')
    }

    const recentContext = getRecentStoryContext(storyHistory.value, 3)
    if (!recentContext) {
      updateSystemLogTaskCell('story_judgment', {
        status: 'skipped',
        detail: '没有可用的剧情记录，跳过判定',
        retryable: false
      })
      emitTaskResponse('story_judgment', '[跳过]: 没有可用的剧情记录，无法重试剧情判定。')
      return
    }

    const judgmentRuntime = graph.runtime || {}
    const currentRuntimeNodeId = String(judgmentRuntime.currentNodeId || graph.rootNodeId || nodes[0]?.id || '').trim()
    const nextCandidateIdSet = new Set(
      edges
        .filter(edge => String(edge?.from || '').trim() === currentRuntimeNodeId)
        .map(edge => String(edge?.to || '').trim())
        .filter(Boolean)
    )
    const nodeListText = nodes.map(node => {
      const nodeId = String(node.id || '').trim()
      const flags = []
      if (nodeId && nodeId === currentRuntimeNodeId) flags.push('当前')
      if (nodeId && nextCandidateIdSet.has(nodeId)) flags.push('当前节点的直接后续')
      const flagText = flags.length ? ` | 标记: ${flags.join('、')}` : ''
      return `- ID: ${node.id} | 标题: ${node.title || '未命名'} | 类型: ${node.nodeRole || 'main'}${flagText} | 内容摘要: ${String(node.content || '').slice(0, 260)}`
    }).join('\n')

    const judgmentTemplate = String(settings.judgmentPromptTemplate || '').trim() || getDefaultJudgmentPromptTemplate()
    const renderedPromptBase = renderStorylinePromptTemplate(judgmentTemplate, {
      剧情原文: recentContext,
      剧情节点列表: nodeListText
    })
    const renderedPrompt = additionalInstruction
      ? `${renderedPromptBase}\n\n【补充要求】\n${additionalInstruction}`
      : renderedPromptBase

    const systemPrompt = '你是剧情进度判定引擎，必须严格输出 JSON。优先保持当前节点；只有原文明确完成当前阶段并进入后续阶段时才允许切换节点，严禁凭关键词跳远。'
    const promptText = `[SYSTEM]\n${systemPrompt}\n\n[USER]\n${renderedPrompt}`

    pushStoryPromptDebug('story_judgment', promptText, '')
    emit('update-prompt', 'story_judgment', promptText)

    const judgmentApiPresetId = settings.judgmentApiPresetId || settings.apiPresetId || null
    const apiConfig = getApiConfig(judgmentApiPresetId)
    const response = await callAI(
      { ...apiConfig, skipPromptBuild: true, promptMessagesPreprocessed: true },
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: renderedPrompt }
      ]
    )

    const responseText = typeof response?.content === 'string' ? response.content : (typeof response === 'string' ? response : '')
    pushStoryPromptDebug('story_judgment', promptText, responseText)
    emitTaskResponse('story_judgment', responseText)

    const parsed = tryParseJsonContent(responseText)
    if (!parsed || !parsed.currentNodeId) {
      throw new Error('AI 返回内容无法解析为合法判定结果')
    }

    const matchedNode = nodes.find(node => node.id === parsed.currentNodeId)
    if (!matchedNode) {
      throw new Error(`AI 判定的节点 ID "${parsed.currentNodeId}" 不存在`)
    }

    const previousRuntime = graph.runtime || {}
    const visitedNodeIds = new Set(
      Array.isArray(previousRuntime.visitedNodeIds)
        ? previousRuntime.visitedNodeIds.map(id => String(id || '').trim()).filter(Boolean)
        : []
    )
    visitedNodeIds.add(parsed.currentNodeId)

    const nextOutgoingIds = edges
      .filter(edge => String(edge?.from || '').trim() === parsed.currentNodeId)
      .map(edge => String(edge?.to || '').trim())
      .filter(Boolean)
      .slice(0, 3)

    await store.updateCurrentStoryBookRuntime({
      ...previousRuntime,
      currentNodeId: parsed.currentNodeId,
      visitedNodeIds: [...visitedNodeIds],
      evaluationTurnCounter: 0,
      lastEvaluatedAt: Date.now(),
      lastInjectedNodeIds: nextOutgoingIds
    })

    updateSystemLogTaskCell('story_judgment', {
      status: 'success',
      detail: `判定完成：${matchedNode.title || matchedNode.id}`,
      retryable: false,
      error: '',
      metrics: [
        buildSystemLogTaskMetric('置信度', parsed.confidence || '未知', '', 'success')
      ]
    })
  } catch (error) {
    console.warn('[剧情书重发判定] 失败:', error)
    pushStoryPromptDebug('story_judgment', '', `[请求失败]\n${error.message || '未知错误'}`)
    emitTaskResponse('story_judgment', `[判定失败]: ${error.message || '未知错误'}`)
    updateSystemLogTaskCell('story_judgment', {
      status: 'error',
      detail: '剧情判定失败',
      retryable: true,
      error: error.message || '未知错误'
    })
  } finally {
    activeBackgroundTasks.value.delete('story_judgment')
    emit('update-background-task', Array.from(activeBackgroundTasks.value))
  }
}

async function resendStoryExpansionTask(additionalInstruction = '') {
  activeBackgroundTasks.value.add('story_expansion')
  emit('update-background-task', Array.from(activeBackgroundTasks.value))
  updateSystemLogTaskCell('story_expansion', {
    status: 'running',
    detail: '正在请求 AI 扩充剧情线…',
    error: '',
    retryable: false,
    startedAt: Date.now()
  })

  try {
    const currentId = await store.getCurrentStoryBookPackId()
    if (!currentId) {
      throw new Error('当前没有启用中的剧情书')
    }

    const rawPack = await db.getWorldInfoPack(currentId)
    if (!rawPack || rawPack.type !== 'storybook') {
      throw new Error('当前没有可用的剧情书数据')
    }

    const graph = ensureStoryGraph(rawPack.storyGraph || {})
    const settings = graph.settings || {}
    const expandApiPresetId = settings.expandApiPresetId || settings.apiPresetId || null
    const apiConfig = getApiConfig(expandApiPresetId)
    const allPacks = await store.getWorldInfoPacks() || []
    const currentPackIds = await store.getCurrentWorldInfoPackIds() || []
    const basePrompt = await buildStorylineGeneratePrompt(rawPack, true, storyHistory.value, allPacks, currentPackIds)
    const prompt = additionalInstruction
      ? `${basePrompt}\n\n【补充要求】\n${additionalInstruction}`
      : basePrompt
    const systemPrompt = '你是擅长长篇互动剧情结构设计的策划 AI，必须严格输出合法 JSON，禁止输出 Markdown、代码块、解释或省略字段。'
    const promptText = `[SYSTEM]\n${systemPrompt}\n\n[USER]\n${prompt}`

    pushStoryPromptDebug('story_expansion', promptText, '')
    emit('update-prompt', 'story_expansion', promptText)

    const response = await callAI(
      { ...apiConfig, skipPromptBuild: true, promptMessagesPreprocessed: true },
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt }
      ]
    )

    const responseText = typeof response?.content === 'string' ? response.content : (typeof response === 'string' ? response : '')
    pushStoryPromptDebug('story_expansion', promptText, responseText)
    emitTaskResponse('story_expansion', responseText)

    const parsed = tryParseJsonContent(responseText)
    if (!parsed) {
      throw new Error('AI 返回内容无法解析为合法 JSON')
    }

    const normalized = normalizeExpandedStoryGraph(parsed, rawPack.name || 'AI 扩充剧情书')
    if ((normalized.storyGraph?.nodes?.length || 0) < 2) {
      throw new Error('AI 扩充结果过短')
    }

    const mergedGraph = mergeExpandedStoryGraph(graph, normalized.storyGraph)
    if ((mergedGraph.nodes?.length || 0) <= (graph.nodes?.length || 0)) {
      throw new Error('AI 扩充未新增任何剧情节点')
    }

    rawPack.storyGraph = mergedGraph
    await store.saveWorldInfoPack(rawPack)

    updateSystemLogTaskCell('story_expansion', {
      status: 'success',
      detail: `扩充完成：新增 ${mergedGraph.nodes.length - graph.nodes.length} 个节点`,
      retryable: false,
      error: '',
      metrics: [
        buildSystemLogTaskMetric('总节点', mergedGraph.nodes.length, '个', 'success')
      ]
    })
  } catch (error) {
    console.warn('[剧情书重发扩充] 失败:', error)
    pushStoryPromptDebug('story_expansion', '', `[请求失败]\n${error.message || '未知错误'}`)
    emitTaskResponse('story_expansion', `[扩充失败]: ${error.message || '未知错误'}`)
    updateSystemLogTaskCell('story_expansion', {
      status: 'error',
      detail: '剧情扩充失败',
      retryable: true,
      error: error.message || '未知错误'
    })
  } finally {
    activeBackgroundTasks.value.delete('story_expansion')
    emit('update-background-task', Array.from(activeBackgroundTasks.value))
  }
}

// 重新发送任务 (支持追加指令)
async function resendTask(taskType, additionalInstruction = '') {
  const normalizedTaskType = normalizeSystemLogTaskId(taskType)

  if (normalizedTaskType === 'variable') {
    await resendVariableTask(additionalInstruction)
  } else if (normalizedTaskType === 'world') {
    await resendWorldTask(additionalInstruction)
  } else if (normalizedTaskType === 'text_optimization') {
    await resendTextOptimizationTask(additionalInstruction)
  } else if (normalizedTaskType === 'text_to_video') {
    await resendTextToVideoTask()
  } else if (normalizedTaskType === 'memory_small' || normalizedTaskType === 'memory_large' || normalizedTaskType === 'memory_ingest' || normalizedTaskType === 'memory_summary') {
    await resendMemoryTask(normalizedTaskType)
  } else if (normalizedTaskType === 'memory_query_rewrite' || normalizedTaskType === 'memory_compile' || normalizedTaskType === 'memory_plan') {
    await resendNarrativePreparationTask(normalizedTaskType, additionalInstruction)
  } else if (normalizedTaskType === 'vector_extract') {
    await resendVectorExtractTask()
  } else if (normalizedTaskType === 'vector_retrieve') {
    await resendVectorRetrieveTask(additionalInstruction)
  } else if (normalizedTaskType === 'story_judgment') {
    await resendStoryJudgmentTask(additionalInstruction)
  } else if (normalizedTaskType === 'story_expansion') {
    await resendStoryExpansionTask(additionalInstruction)
  }
}

async function resendVectorExtractTask(options = {}) {
  const historyMessages = Array.isArray(options?.history) && options.history.length > 0
    ? options.history
    : storyHistory.value

  updateSystemLogTaskCell('vector_extract', {
    status: 'running',
    detail: '正在重新提取向量事实…',
    error: '',
    retryable: false,
    startedAt: Date.now()
  }, options)
  activeBackgroundTasks.value.add('vector_extract')
  emit('update-background-task', Array.from(activeBackgroundTasks.value))
  emit('update-prompt', 'vector_extract', '正在强制提取最近剧情中的实体与事实...')

  try {
    const result = await memorySystem.extractVectorMemory(historyMessages, true, (prompt) => {
      const displayPrompt = prompt.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n')
      emit('update-prompt', 'vector_extract', displayPrompt)
    })

    if (result.stats) {
      emit('update-stats', 'vector_extract', result.stats)
    }

    if (result.rawResponse) {
      emit('update-response', 'vector_extract', result.rawResponse)
    } else {
      emit('update-response', 'vector_extract', result.message || '未提取到新的记忆事实。')
    }

    if (result.parseFailed) {
      updateSystemLogTaskCell('vector_extract', {
        status: 'error',
        detail: result.message || '向量提取返回内容解析失败，将在下次自动重试',
        retryable: true,
        error: '返回内容无法解析为有效 JSON'
      }, options)
      notifyRuntimeLog(result.message || '向量提取返回内容解析失败', 'error', 4000, { source: 'vector_extract' })
    } else {
      updateSystemLogTaskCell('vector_extract', {
        status: 'success',
        detail: result.message || '未提取到新的记忆事实。',
        retryable: false,
        error: '',
        metrics: [buildSystemLogTaskMetric('条目', result?.count ?? 0, '条', (result?.count || 0) > 0 ? 'success' : 'muted')]
      }, options)

      if (result.success && result.count > 0) {
        notifyRuntimeLog('提取记忆事实成功', 'success', 2000, { source: 'vector_extract' })
      } else {
        notifyRuntimeLog(result.message || '未提取到新的记忆事实。', 'info', 2000, { source: 'vector_extract' })
      }
    }
  } catch (e) {
    console.warn('[向量提取] 重新发送失败:', e)
    emit('update-response', 'vector_extract', `[提取失败]: ${e.message}`)
    updateSystemLogTaskCell('vector_extract', {
      status: 'error',
      detail: '向量提取失败',
      retryable: true,
      error: e?.message || '未知错误'
    }, options)
    notifyRuntimeLog(`提取记忆事实失败: ${e.message}`, 'error', 4000, { source: 'vector_extract' })
  } finally {
    activeBackgroundTasks.value.delete('vector_extract')
    emit('update-background-task', Array.from(activeBackgroundTasks.value))
  }
}

const VECTOR_QUERY_STOPWORDS = new Set([
  '玩家', '剧情', '系统', '然后', '于是', '但是', '如果', '因为', '所以', '这个', '那个',
  '现在', '这里', '那里', '我们', '你们', '他们', '自己', '已经', '还是', '继续', '进行',
  '任务', '地方', '东西', '情况', '时候', '一个', '一种', '一些', '没有', '不是'
])

function normalizeVectorQuerySourceText(value, maxLength = 240) {
  const text = String(value ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/</gi, '<')
    .replace(/>/gi, '>')
    .replace(/&/gi, '&')
    .replace(/\s+/g, ' ')
    .trim()

  if (!text) return ''
  if (!Number.isFinite(Number(maxLength)) || maxLength <= 0 || text.length <= maxLength) return text
  return text.slice(0, Math.max(1, Math.floor(maxLength))).trimEnd()
}

function extractVectorQueryEntityTerms(text = '') {
  const normalizedText = normalizeVectorQuerySourceText(text, 2000)
  if (!normalizedText) return []

  const buckets = new Map()
  const rawMatches = normalizedText.match(/[\u4e00-\u9fa5]{2,8}|[A-Za-z][A-Za-z0-9_-]{2,20}/g) || []

  rawMatches.forEach((term) => {
    const normalized = String(term || '').trim()
    if (!normalized) return
    if (VECTOR_QUERY_STOPWORDS.has(normalized)) return
    if (/^\d+$/.test(normalized)) return
    const weight = (buckets.get(normalized) || 0) + 1 + Math.min(3, normalized.length / 4)
    buckets.set(normalized, weight)
  })

  return Array.from(buckets.entries())
    .sort((left, right) => {
      if (right[1] !== left[1]) return right[1] - left[1]
      return String(right[0]).length - String(left[0]).length
    })
    .slice(0, 8)
    .map(([term]) => term)
}

function extractVectorQueryTimeTerms(text = '') {
  const source = String(text || '')
  if (!source.trim()) return []

  const patterns = [
    /今天|今晚|今夜|今早|今晨|今日/g,
    /昨天|昨晚|昨夜|昨晨/g,
    /明天|明晚|明早|次日|第二天/g,
    /刚才|刚刚|现在|目前|当前/g,
    /之前|以前|上次|当时|后来/g,
    /三天内|三日内|七天内|七日内|一周内/g,
    /\d+天后|\d+日后|\d+天内|\d+日内/g,
    /春天|夏天|秋天|冬天|春季|夏季|秋季|冬季/g,
    /春月|夏月|秋月|冬月/g,
    /\d+年|\d+月|\d+日|\d+时/g
  ]

  const matched = []
  patterns.forEach((pattern) => {
    const found = source.match(pattern)
    if (Array.isArray(found)) matched.push(...found)
  })

  return Array.from(new Set(matched)).slice(0, 8)
}

function detectVectorQueryIntent(inputText = '', contextText = '') {
  const combined = `${inputText}\n${contextText}`.toLowerCase()
  const rules = [
    { type: 'task_query', keywords: ['任务', '委托', '目标', '承诺', '约定', '报到', '要做什么', '还没完成'] },
    { type: 'relationship_query', keywords: ['关系', '态度', '信任', '敌意', '盟友', '答应我', '怎么看我'] },
    { type: 'character_query', keywords: ['谁', '人物', '角色', '身份', '背景', '名字', '来历'] },
    { type: 'location_query', keywords: ['哪里', '在哪', '去哪里', '地点', '入口', '通道', '营地', '北门'] },
    { type: 'item_query', keywords: ['物品', '道具', '徽章', '钥匙', '装备', '凭证', '还能用吗'] },
    { type: 'rule_query', keywords: ['规则', '条件', '限制', '禁令', '要求', '前提', '通行条件'] },
    { type: 'status_query', keywords: ['状态', '还在吗', '还有效吗', '诅咒', '受伤', '通缉', '封印'] },
    { type: 'event_query', keywords: ['发生了什么', '事件', '事故', '仪式', '那件事'] },
    { type: 'time_query', keywords: ['什么时候', '昨晚', '之前', '上次', '当时', '三天内', '冬月'] }
  ]

  const scored = rules
    .map(rule => ({
      type: rule.type,
      score: rule.keywords.reduce((sum, keyword) => sum + (combined.includes(keyword) ? 1 : 0), 0)
    }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)

  if (scored.length === 0) {
    return { queryIntent: 'unknown', queryIntentConfidence: 0 }
  }

  if (scored.length > 1 && scored[0].score === scored[1].score) {
    return { queryIntent: 'mixed_query', queryIntentConfidence: scored[0].score }
  }

  return {
    queryIntent: scored[0].type,
    queryIntentConfidence: scored[0].score
  }
}

function buildVectorRetrieveQueryPackage(lastUserMsg) {
  const storyMessages = Array.isArray(storyHistory.value) ? storyHistory.value : []
  const contextWindow = Math.max(1, Math.floor(Number(memorySystem.config.value.vectorQueryContextWindow) || 6))
  let lastUserIndex = -1

  for (let i = storyMessages.length - 1; i >= 0; i -= 1) {
    if (storyMessages[i] === lastUserMsg) {
      lastUserIndex = i
      break
    }
  }

  const isQueryContextMessage = (msg) => {
    if (!msg || typeof msg !== 'object') return false
    if (msg.role === 'system' || msg.type === 'system' || msg.isInitial) return false
    const content = normalizeVectorQuerySourceText(msg.content, 240)
    return Boolean(content) && content !== '...' && content !== '...retrieving...'
  }

  const historyBeforeCurrentUser = (lastUserIndex >= 0 ? storyMessages.slice(0, lastUserIndex) : storyMessages)
    .filter(isQueryContextMessage)

  const lastAssistantText = normalizeVectorQuerySourceText(
    [...historyBeforeCurrentUser].reverse().find(msg => msg.role === 'assistant')?.content || '',
    260
  )

  const recentMessages = historyBeforeCurrentUser.slice(-contextWindow)
  const recentSummary = recentMessages
    .map(msg => `${msg.role === 'user' ? '玩家' : '剧情'}: ${normalizeVectorQuerySourceText(msg.content, 120)}`)
    .filter(Boolean)
    .join('\n')

  const inputText = normalizeVectorQuerySourceText(lastUserMsg?.content || '', 320)
  const contextText = [lastAssistantText, recentSummary].filter(Boolean).join('\n')
  const entityTerms = extractVectorQueryEntityTerms([inputText, lastAssistantText, recentSummary].filter(Boolean).join('\n'))
  const timeTerms = extractVectorQueryTimeTerms([inputText, lastAssistantText, recentSummary].filter(Boolean).join('\n'))
  const { queryIntent, queryIntentConfidence } = detectVectorQueryIntent(inputText, contextText)

  return {
    inputText,
    contextText,
    recentSummary,
    lastAssistantText,
    entityTerms,
    timeTerms,
    queryIntent,
    queryIntentConfidence,
    contextWindow
  }
}

function formatVectorRetrievePrompt(queryPackage) {
  const lines = ['[QUERY_PACKAGE]']
  lines.push(`当前输入: ${queryPackage.inputText || '无'}`)
  if (queryPackage.lastAssistantText) lines.push(`上一条剧情: ${queryPackage.lastAssistantText}`)
  if (queryPackage.recentSummary) lines.push(`最近剧情摘要:\n${queryPackage.recentSummary}`)
  if (Array.isArray(queryPackage.entityTerms) && queryPackage.entityTerms.length > 0) {
    lines.push(`实体词: ${queryPackage.entityTerms.join('、')}`)
  }
  if (Array.isArray(queryPackage.timeTerms) && queryPackage.timeTerms.length > 0) {
    lines.push(`时间词: ${queryPackage.timeTerms.join('、')}`)
  }
  if (queryPackage.queryIntent && queryPackage.queryIntent !== 'unknown') {
    lines.push(`查询意图: ${queryPackage.queryIntent}${queryPackage.queryIntentConfidence ? ` (${queryPackage.queryIntentConfidence})` : ''}`)
  }
  return lines.join('\n')
}

// 优化 3：抽取向量检索结果展示逻辑为统一辅助函数
function formatVectorRetrieveDisplay(retrievalResult) {
  const memories = Array.isArray(retrievalResult?.memories) ? retrievalResult.memories : []
  const meta = retrievalResult?.meta || {}
  const queryPreview = meta.queryPackagePreview || {}
  const rerankSourceLabelMap = {
    api: '独立 Rerank API',
    llm: 'LLM 兜底重排',
    rough_fallback: '粗排回退',
    bi_encoder: '单阶段粗排',
    none: '未启用'
  }
  const typeLabelMap = {
    task: '任务',
    character: '角色',
    relationship: '关系',
    location: '地点',
    faction: '势力',
    event: '事件',
    clue: '线索',
    item: '物品',
    ability: '能力',
    status: '状态',
    rule: '规则',
    world: '世界',
    other: '其他事实'
  }
  const filterReasonLabelMap = {
    importance: '重要度不足',
    recent_context: '最近剧情已覆盖'
  }

  const filterReasonText = Object.entries(meta.filterReasonStats || {})
    .filter(([, count]) => Number(count) > 0)
    .map(([key, count]) => `${filterReasonLabelMap[key] || key} ${count}`)
    .join('；')

  const metaLines = [
    `模式: ${meta.mode === 'retrieve_rerank' ? '检索后重排' : '单阶段检索'}`,
    `候选数: ${meta.candidateCountUsed ?? 0}/${meta.candidateCountRequested ?? 0}`,
    `过滤后候选: ${meta.postFilterCount ?? meta.roughMatchCount ?? 0}`,
    `最终注入: ${meta.finalCount ?? memories.length}`,
    `精排来源: ${rerankSourceLabelMap[meta.rerankSource] || '未启用'}`,
    `同类型截断: ${meta.typeLimitedCount ?? 0}`
  ]
  if (queryPreview.contextWindow) metaLines.push(`查询窗口: ${queryPreview.contextWindow}`)
  if (queryPreview.inputText) metaLines.push(`当前输入: ${queryPreview.inputText}`)
  if (queryPreview.contextText) metaLines.push(`剧情上下文: ${queryPreview.contextText}`)
  if (Array.isArray(queryPreview.entityTerms) && queryPreview.entityTerms.length > 0) {
    metaLines.push(`实体词: ${queryPreview.entityTerms.join('、')}`)
  }
  if (Array.isArray(queryPreview.timeTerms) && queryPreview.timeTerms.length > 0) {
    metaLines.push(`时间词: ${queryPreview.timeTerms.join('、')}`)
  }
  if (queryPreview.queryIntent && queryPreview.queryIntent !== 'unknown') {
    metaLines.push(`查询意图: ${queryPreview.queryIntent}${queryPreview.queryIntentConfidence ? ` (${queryPreview.queryIntentConfidence})` : ''}`)
  }
  if (meta.enhanceRetrieveEnabled) {
    metaLines.push(`增强检索: ${meta.enhanceRetrieveUsed ? '已启用' : (meta.enhanceRetrieveFallback ? '回退普通检索' : '已关闭')}`)
  }
  if (meta.enhanceRewriteResult?.semanticQuery) {
    metaLines.push(`重写查询: ${meta.enhanceRewriteResult.semanticQuery}`)
  }
  if (Array.isArray(meta.enhanceRewriteResult?.entityFocus) && meta.enhanceRewriteResult.entityFocus.length > 0) {
    metaLines.push(`重写实体焦点: ${meta.enhanceRewriteResult.entityFocus.join('、')}`)
  }
  if (Array.isArray(meta.enhanceRewriteResult?.timeFocus) && meta.enhanceRewriteResult.timeFocus.length > 0) {
    metaLines.push(`重写时间焦点: ${meta.enhanceRewriteResult.timeFocus.join('、')}`)
  }
  if (Array.isArray(meta.enhanceVariants) && meta.enhanceVariants.length > 0) {
    metaLines.push(`增强召回路由: ${meta.enhanceVariants.map(item => `${item.source}:${item.inputText}`).join(' ｜ ')}`)
  }
  if (Array.isArray(meta.routeTargetTypes) && meta.routeTargetTypes.length > 0) {
    metaLines.push(`路由分类: ${meta.routeTargetTypes.map(type => typeLabelMap[type] || type).join('、')}`)
  }
  const routeScoreText = Object.entries(meta.routeScores || {})
    .map(([type, score]) => `${typeLabelMap[type] || type} ${score}`)
    .join('、')
  if (routeScoreText) {
    metaLines.push(`分类得分: ${routeScoreText}`)
  }
  const routeBudgetText = Object.entries(meta.routeBudgetCounts || {})
    .map(([type, count]) => `${typeLabelMap[type] || type} ${count}`)
    .join('、')
  if (routeBudgetText) {
    metaLines.push(`分类预算保留: ${routeBudgetText}`)
  }
  if ((meta.routeBudgetTrimmedCount || 0) > 0) {
    metaLines.push(`分类预算截断: ${meta.routeBudgetTrimmedCount}`)
  }
  if (meta.routeFallback) {
    metaLines.push('分类路由: 未命中，已回退全局检索')
  }
  if (filterReasonText) metaLines.push(`过滤原因: ${filterReasonText}`)
  if (meta.fallbackReason) metaLines.push(`回退原因: ${meta.fallbackReason}`)

  const displayText = memories.length > 0
    ? `${metaLines.join('\n')}\n\n${memories.map(m => {
        const scoreParts = []
        if (m.roughScore != null && Number.isFinite(Number(m.roughScore))) scoreParts.push(`粗排 ${Number(m.roughScore).toFixed(4)}`)
        if (m.rerankScore != null && Number.isFinite(Number(m.rerankScore))) scoreParts.push(`精排 ${Number(m.rerankScore).toFixed(4)}`)
        if (m.entityScore != null && Number.isFinite(Number(m.entityScore)) && Number(m.entityScore) > 0) scoreParts.push(`实体 ${Number(m.entityScore).toFixed(4)}`)
        if (m.timeMarkerScore != null && Number.isFinite(Number(m.timeMarkerScore)) && Number(m.timeMarkerScore) > 0) scoreParts.push(`时间 ${Number(m.timeMarkerScore).toFixed(4)}`)
        const infoParts = [
          typeLabelMap[m.type] || '其他事实',
          `重要度${m.importance || 3}`
        ]
        if (m.title) infoParts.push(`标题: ${m.title}`)
        if (Array.isArray(m.selectionReasons) && m.selectionReasons.length > 0) {
          infoParts.push(`入选原因: ${m.selectionReasons.join(' / ')}`)
        }
        if (Array.isArray(m.retrievalSources) && m.retrievalSources.length > 0) {
          infoParts.push(`召回来源: ${m.retrievalSources.join(' / ')}`)
        }
        const content = m.excerpt || m.summary || m.fact
        return `- [${infoParts.join('｜')}] ${content}${scoreParts.length ? `（${scoreParts.join(' / ')}）` : ''}`
      }).join('\n')}`
    : `${metaLines.join('\n')}\n\n未检索到高度相关的历史记忆。`

  return { memories, displayText }
}

function buildResendMemoryQueryPackage(additionalInstruction = '') {
  // 优化（2026-04-24）：用反向 for 替代 slice().reverse().find，
  // 重新发送链路也能受益。
  let lastUserMsg = null
  for (let i = storyHistory.value.length - 1; i >= 0; i -= 1) {
    const m = storyHistory.value[i]
    if (m && m.role === 'user') { lastUserMsg = m; break }
  }
  if (!lastUserMsg || !lastUserMsg.content) {
    notification.warning('未找到可用于重新执行的用户输入')
    return null
  }

  const queryPackage = buildVectorRetrieveQueryPackage(lastUserMsg)
  const instruction = String(additionalInstruction || '').trim()
  if (instruction) {
    queryPackage.inputText = [queryPackage.inputText, `补充要求：${instruction}`].filter(Boolean).join('\n')
    queryPackage.contextText = [queryPackage.contextText, `补充要求：${instruction}`].filter(Boolean).join('\n')
  }

  return queryPackage
}

function buildMemoryCompileSummary(compiledNarrativeContextResult = null) {
  const meta = compiledNarrativeContextResult?.meta || {}
  const summaryLine = [
    `场景 ${compiledNarrativeContextResult?.sections?.scene?.length || 0}`,
    `线程 ${compiledNarrativeContextResult?.sections?.threads?.length || 0}`,
    `状态 ${compiledNarrativeContextResult?.sections?.states?.length || 0}`,
    `关系 ${compiledNarrativeContextResult?.sections?.relations?.length || 0}`,
    `事件 ${compiledNarrativeContextResult?.sections?.events?.length || 0}`,
    `实体 ${compiledNarrativeContextResult?.sections?.entities?.length || 0}`,
    `归档 ${compiledNarrativeContextResult?.sections?.archives?.length || 0}`
  ].join(' ｜ ')

  const extraLines = []
  const catchUpBefore = Math.max(0, Number(meta.ingestCatchUpPendingLayersBefore ?? meta.ingestCatchUpPendingCountBefore ?? 0) || 0)
  const catchUpAfter = Math.max(0, Number(meta.ingestCatchUpPendingLayersAfter ?? meta.ingestCatchUpPendingCountAfter ?? 0) || 0)

  if (meta.ingestCatchUpUsed) {
    if (meta.ingestCatchUpSuccess === false) {
      extraLines.push(`热态追平失败：${meta.ingestCatchUpFailure || '未知错误'}（仍有 ${catchUpAfter} 层待补）`)
    } else if (catchUpBefore > 0 || Number(meta.ingestCatchUpProcessedBatches || 0) > 0) {
      extraLines.push(`编译前已自动追平 ${catchUpBefore} 层（${Number(meta.ingestCatchUpProcessedBatches || 0)} 批）`)
    }
  }

  if (meta.queryRerankError) {
    extraLines.push(`[精排失败，已回退本地编译]: ${meta.queryRerankError}`)
  }

  return [summaryLine, ...extraLines].filter(Boolean).join('\n')
}

function buildCompiledNarrativeCoverage(compiledNarrativeContextResult = null) {
  return (
    (compiledNarrativeContextResult?.sections?.scene?.length || 0) +
    (compiledNarrativeContextResult?.sections?.threads?.length || 0) +
    (compiledNarrativeContextResult?.sections?.states?.length || 0) +
    (compiledNarrativeContextResult?.sections?.relations?.length || 0) +
    (compiledNarrativeContextResult?.sections?.events?.length || 0) +
    (compiledNarrativeContextResult?.sections?.entities?.length || 0) +
    (compiledNarrativeContextResult?.sections?.archives?.length || 0)
  )
}

async function resendNarrativePreparationTask(taskType, additionalInstruction = '') {
  if (taskType === 'memory_plan') {
    updateSystemLogTaskCell('memory_plan', {
      status: 'running',
      detail: '正在重新整理上下文记忆…',
      error: '',
      retryable: false,
      startedAt: Date.now()
    })
    updateSystemLogTaskCell('vector_retrieve', {
      status: 'pending',
      detail: '等待相关记忆检索阶段…',
      error: '',
      retryable: false
    })
  } else if (taskType === 'vector_retrieve') {
    updateSystemLogTaskCell('vector_retrieve', {
      status: 'running',
      detail: '正在重新检索相关记忆…',
      error: '',
      retryable: false,
      startedAt: Date.now()
    })
  }

  const baseNarrativeQueryPackage = buildResendMemoryQueryPackage(additionalInstruction)
  if (!baseNarrativeQueryPackage) {
    if (taskType === 'memory_plan') {
      updateSystemLogTaskCell('memory_plan', {
        status: 'error',
        detail: '未找到可用于整理的用户输入',
        retryable: true,
        error: '未找到可用于整理的用户输入'
      })
      updateSystemLogTaskCell('vector_retrieve', {
        status: 'skipped',
        detail: '缺少可用于检索的用户输入',
        retryable: false
      })
    } else if (taskType === 'vector_retrieve') {
      updateSystemLogTaskCell('vector_retrieve', {
        status: 'error',
        detail: '未找到可用于检索的用户输入',
        retryable: true,
        error: '未找到可用于检索的用户输入'
      })
    }
    return
  }

  const recentRawHistoryWindow = memorySystem.buildRecentHistoryWindow(storyHistory.value)
  const recentHistoryStartIndex = Math.max(0, storyHistory.value.length - recentRawHistoryWindow.length)
  const recentPromptReadyHistoryWindow = memorySystem.buildPromptReadyChatHistory(recentRawHistoryWindow)
  const recentPromptReadyHistoryText = recentPromptReadyHistoryWindow
    .map((msg) => {
      const roleLabel = msg?.role === 'assistant' ? '剧情' : (msg?.role === 'user' ? '玩家' : '消息')
      return `[${roleLabel}]\n${String(msg?.content || '').trim()}`
    })
    .filter(Boolean)
    .join('\n\n')
  const preRecentSummaryContextText = memorySystem.buildSummaryHistoryTextBeforeRecentWindow(storyHistory.value, {
    recentWindowStartIndex: recentHistoryStartIndex
  })

  const compiledNarrativeQueryPackage = {
    ...baseNarrativeQueryPackage,
    recentContext: recentPromptReadyHistoryText || baseNarrativeQueryPackage.recentContext || '',
    contextText: recentPromptReadyHistoryText || baseNarrativeQueryPackage.contextText || '',
    recentSummary: recentPromptReadyHistoryText || baseNarrativeQueryPackage.recentSummary || ''
  }

  const preCompileIngestStatus = store.globalConfig.memorySystem?.enabled
    ? memorySystem.getNarrativeIngestStatus(storyHistory.value)
    : null
  const preCompilePendingCount = Math.max(0, Math.floor(Number(preCompileIngestStatus?.pendingCount) || 0))
  const preCompilePendingLayers = Math.max(
    0,
    Math.floor(Number(preCompileIngestStatus?.pendingLayerCount || preCompilePendingCount) || 0)
  )
  const preCompileNeedsCatchUp = preCompilePendingCount > 0

  let semanticRetrieveResult = null
  let compiledNarrativeContextResult = null
  let retrievedMemories = []
  let retrievalPlanResult = null

  activeBackgroundTasks.value.add('memory_compile')
  emit('update-background-task', Array.from(activeBackgroundTasks.value))
  emit(
    'update-prompt',
    'memory_compile',
    preCompileNeedsCatchUp
      ? `检测到热态记忆落后 ${preCompilePendingLayers} 层，正在先执行热编译追平...`
      : '正在编译叙事记忆上下文...'
  )
  emit(
    'update-response',
    'memory_compile',
    preCompileNeedsCatchUp
      ? `[热编译追平] 当前待补 ${preCompilePendingCount} 条剧情，准备补齐后再编译。`
      : ''
  )
  updateSystemLogTaskCell('memory_compile', {
    status: 'running',
    detail: preCompileNeedsCatchUp
      ? `检测到热态落后 ${preCompilePendingLayers} 层，正在先执行热编译追平…`
      : '正在编译叙事记忆上下文…',
    error: '',
    retryable: false,
    startedAt: Date.now(),
    metrics: preCompileNeedsCatchUp
      ? [
          buildSystemLogTaskMetric('待补层', preCompilePendingLayers, '层', 'warning'),
          buildSystemLogTaskMetric('待补消息', preCompilePendingCount, '条', 'warning')
        ]
      : []
  })

  try {
    compiledNarrativeContextResult = await memorySystem.compileNarrativePromptContextAdvanced(
      compiledNarrativeQueryPackage,
      {
        includedRecentTurns: Math.max(0, Number(baseNarrativeQueryPackage?.contextWindow || 0)),
        messages: storyHistory.value,
        recentTurnPairs: memorySystem.config.value.protocol?.recentTurnPairs,
        catchUpSource: 'adventure_resend_compile'
      }
    )

    const compileMeta = compiledNarrativeContextResult?.meta || {}
    const catchUpLayers = Math.max(
      0,
      Math.floor(Number(compileMeta.ingestCatchUpPendingLayersBefore || compileMeta.ingestCatchUpPendingCountBefore) || 0)
    )
    const compilePromptText = compileMeta.ingestCatchUpNeeded
      ? (
          compileMeta.ingestCatchUpSuccess === false
            ? `检测到热态记忆落后 ${catchUpLayers} 层，但热编译追平失败，已按当前热态继续编译。`
            : `检测到热态记忆落后 ${catchUpLayers} 层，已先执行热编译追平后继续编译。`
        )
      : (
          compileMeta.queryRerankUsed
            ? '对象候选精排完成，已继续编译叙事记忆上下文。'
            : '本轮未触发对象候选精排，已完成叙事记忆上下文编译。'
        )

    emit('update-prompt', 'memory_compile', compilePromptText)
    emit('update-response', 'memory_compile', buildMemoryCompileSummary(compiledNarrativeContextResult) || '已完成叙事记忆上下文编译。')
    updateSystemLogTaskCell('memory_compile', {
      status: 'success',
      detail: compilePromptText,
      retryable: compileMeta.ingestCatchUpSuccess === false,
      error: '',
      metrics: [
        compileMeta.ingestCatchUpNeeded
          ? buildSystemLogTaskMetric('追平层', catchUpLayers, '层', compileMeta.ingestCatchUpSuccess === false ? 'warning' : '')
          : null,
        compileMeta.ingestCatchUpProcessedBatches > 0
          ? buildSystemLogTaskMetric('补写批次', compileMeta.ingestCatchUpProcessedBatches, '批', compileMeta.ingestCatchUpRetryCount > 0 ? 'warning' : '')
          : null,
        compileMeta.threadRepairCount > 0
          ? buildSystemLogTaskMetric('线程修正', compileMeta.threadRepairCount, '条', 'warning')
          : null
      ].filter(Boolean)
    })
  } catch (e) {
    console.warn('[叙事上下文编译] 重新发送失败:', e)
    emit('update-response', 'memory_compile', `[编译失败]: ${e.message}`)
    updateSystemLogTaskCell('memory_compile', {
      status: 'error',
      detail: preCompileNeedsCatchUp ? '热编译追平或上下文编译失败' : '叙事记忆上下文编译失败',
      retryable: true,
      error: e?.message || '未知错误'
    })
    if (taskType === 'vector_retrieve') {
      updateSystemLogTaskCell('vector_retrieve', {
        status: 'error',
        detail: '相关记忆检索前置编译失败',
        retryable: true,
        error: e?.message || '未知错误'
      })
    } else if (taskType === 'memory_plan') {
      updateSystemLogTaskCell('memory_plan', {
        status: 'error',
        detail: '上下文整理前置编译失败',
        retryable: true,
        error: e?.message || '未知错误'
      })
    }
    notifyRuntimeLog(`叙事上下文编译失败: ${e.message}`, 'error', 4000, { source: 'memory_compile' })
    return
  } finally {
    activeBackgroundTasks.value.delete('memory_compile')
    emit('update-background-task', Array.from(activeBackgroundTasks.value))
  }

  if (taskType === 'memory_compile') return

  const vectorRecallQueryPackage = {
    ...compiledNarrativeQueryPackage,
    inputText: compiledNarrativeQueryPackage?.inputText || baseNarrativeQueryPackage?.inputText || '',
    queryIntent: compiledNarrativeQueryPackage?.queryIntent || baseNarrativeQueryPackage?.queryIntent || 'unknown',
    entityTerms: Array.isArray(compiledNarrativeQueryPackage?.entityTerms) && compiledNarrativeQueryPackage.entityTerms.length > 0
      ? compiledNarrativeQueryPackage.entityTerms
      : (baseNarrativeQueryPackage?.entityTerms || []),
    timeTerms: Array.isArray(compiledNarrativeQueryPackage?.timeTerms) && compiledNarrativeQueryPackage.timeTerms.length > 0
      ? compiledNarrativeQueryPackage.timeTerms
      : (baseNarrativeQueryPackage?.timeTerms || []),
    locationTerms: Array.isArray(compiledNarrativeQueryPackage?.locationTerms) && compiledNarrativeQueryPackage.locationTerms.length > 0
      ? compiledNarrativeQueryPackage.locationTerms
      : (baseNarrativeQueryPackage?.locationTerms || []),
    threadHints: Array.isArray(compiledNarrativeQueryPackage?.threadHints) ? compiledNarrativeQueryPackage.threadHints : [],
    stateHints: Array.isArray(compiledNarrativeQueryPackage?.stateHints) ? compiledNarrativeQueryPackage.stateHints : [],
    recentContext: recentPromptReadyHistoryText,
    hotContextText: compiledNarrativeContextResult?.compiledText || '',
    hotEntityTerms: Array.isArray(compiledNarrativeContextResult?.sections?.entities)
      ? compiledNarrativeContextResult.sections.entities.map(item => item?.name || item?.id).filter(Boolean)
      : [],
    hotEventTitles: Array.isArray(compiledNarrativeContextResult?.sections?.events)
      ? compiledNarrativeContextResult.sections.events.map(item => item?.title || item?.summary).filter(Boolean)
      : []
  }

  const isSimpleMemoryMode = memorySystem.config.value.memoryMode === 'simple'
  const vectorFallbackEnabled = !isSimpleMemoryMode && (
    store.globalConfig.memorySystem?.retrieval?.vectorFallbackEnabled === true ||
    store.globalConfig.memorySystem?.vectorEnabled === true
  )
  const compiledNarrativeCoverage = buildCompiledNarrativeCoverage(compiledNarrativeContextResult)
  const shouldRunVectorFallback = Boolean(
    vectorFallbackEnabled &&
    (
      taskType === 'vector_retrieve' ||
      compiledNarrativeContextResult?.meta?.suggestedVectorRecall === true ||
      !compiledNarrativeContextResult?.compiledText ||
      compiledNarrativeCoverage <= 5
    )
  )

  // 语义检索分析仅在确认需要冷态向量召回或显式重发语义检索任务时才执行
  const semanticRetrieveEnabled = Boolean(
    (shouldRunVectorFallback || taskType === 'memory_query_rewrite') &&
    (
      memorySystem.config.value.semanticRetrieveEnabled === true ||
      memorySystem.config.value.vectorRetrieveEnhanceEnabled === true
    ) &&
    vectorRecallQueryPackage?.inputText
  )

  if (semanticRetrieveEnabled) {
    activeBackgroundTasks.value.add('memory_query_rewrite')
    emit('update-background-task', Array.from(activeBackgroundTasks.value))
    emit('update-prompt', 'memory_query_rewrite', '正在分析语义检索输入...')
    emit('update-response', 'memory_query_rewrite', '')

    try {
      semanticRetrieveResult = await memorySystem.analyzeSemanticRetrieveQuery(vectorRecallQueryPackage)

      if (Array.isArray(semanticRetrieveResult?.promptMessages) && semanticRetrieveResult.promptMessages.length > 0) {
        emit(
          'update-prompt',
          'memory_query_rewrite',
          semanticRetrieveResult.promptMessages.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n')
        )
      } else {
        emit('update-prompt', 'memory_query_rewrite', '本轮未触发语义检索分析。')
      }

      if (semanticRetrieveResult?.stats) {
        emit('update-stats', 'memory_query_rewrite', semanticRetrieveResult.stats)
      }

      if (typeof semanticRetrieveResult?.rawContent === 'string' && semanticRetrieveResult.rawContent.trim()) {
        emit('update-response', 'memory_query_rewrite', semanticRetrieveResult.rawContent)
      } else {
        emit('update-response', 'memory_query_rewrite', '本轮未生成额外语义检索结果。')
      }
    } finally {
      activeBackgroundTasks.value.delete('memory_query_rewrite')
      emit('update-background-task', Array.from(activeBackgroundTasks.value))
    }
  }

  if (taskType === 'memory_query_rewrite') return

  activeBackgroundTasks.value.add('vector_retrieve')
  updateSystemLogTaskCell('vector_retrieve', {
    status: 'running',
    detail: '正在检索相关记忆…',
    error: '',
    retryable: false,
    startedAt: Date.now()
  })
  emit('update-background-task', Array.from(activeBackgroundTasks.value))
  emit('update-prompt', 'vector_retrieve', formatVectorRetrievePrompt(vectorRecallQueryPackage))

  try {
    if (shouldRunVectorFallback) {
      const retrievalResult = await memorySystem.retrieveVectorMemory({
        ...vectorRecallQueryPackage,
        semanticAnalysis: semanticRetrieveResult?.semanticAnalysis || null,
        semanticAnalysisRaw: semanticRetrieveResult?.rawContent || '',
        semanticAnalysisStats: semanticRetrieveResult?.stats || null
      })
      const formatted = formatVectorRetrieveDisplay(retrievalResult)
      retrievedMemories = formatted.memories
      emitTaskResponse('vector_retrieve', formatted.displayText)
      updateSystemLogTaskCell('vector_retrieve', {
        status: 'success',
        detail: '相关记忆检索完成',
        retryable: false,
        error: '',
        metrics: [buildSystemLogTaskMetric('命中', formatted.memories?.length || 0, '条', (formatted.memories?.length || 0) > 0 ? 'success' : 'muted')]
      })
      activeBackgroundTasks.value.delete('vector_retrieve')
      emit('update-background-task', Array.from(activeBackgroundTasks.value))
    } else if (vectorFallbackEnabled) {
      emitTaskResponse('vector_retrieve', '[已跳过] 热态对象层覆盖充足，本轮未触发冷态向量召回。')
      updateSystemLogTaskCell('vector_retrieve', {
        status: 'skipped',
        detail: '热态对象层覆盖充足，本轮未触发冷态向量召回',
        retryable: false,
        metrics: [buildSystemLogTaskMetric('命中', 0, '条', 'muted')]
      })
      activeBackgroundTasks.value.delete('vector_retrieve')
      emit('update-background-task', Array.from(activeBackgroundTasks.value))
    } else {
      const skippedDetail = isSimpleMemoryMode ? '简单模式已关闭向量链路' : '向量检索未启用'
      emitTaskResponse('vector_retrieve', `[已跳过] ${skippedDetail}。`)
      updateSystemLogTaskCell('vector_retrieve', {
        status: 'skipped',
        detail: skippedDetail,
        retryable: false,
        metrics: [buildSystemLogTaskMetric('命中', 0, '条', 'muted')]
      })
      activeBackgroundTasks.value.delete('vector_retrieve')
      emit('update-background-task', Array.from(activeBackgroundTasks.value))
    }
  } catch (e) {
    console.warn('[向量检索] 重新发送失败:', e)
    emitTaskResponse('vector_retrieve', `[检索失败]: ${e.message}`)
    updateSystemLogTaskCell('vector_retrieve', {
      status: 'error',
      detail: '相关记忆检索失败',
      retryable: true,
      error: e?.message || '未知错误'
    })
    notifyRuntimeLog(`检索相关记忆失败: ${e.message}`, 'error', 4000, { source: 'vector_retrieve' })
    return
  } finally {
    activeBackgroundTasks.value.delete('vector_retrieve')
    emit('update-background-task', Array.from(activeBackgroundTasks.value))
  }

  if (taskType === 'vector_retrieve') return

  const plannerEnabled = memorySystem.config.value.retrieval?.plannerEnabled !== false

  if (plannerEnabled) {
    activeBackgroundTasks.value.add('memory_plan')
    updateSystemLogTaskCell('memory_plan', {
      status: 'running',
      detail: '正在整理发送前上下文记忆…',
      error: '',
      retryable: false,
      startedAt: Date.now()
    })
    emit('update-background-task', Array.from(activeBackgroundTasks.value))
    emit('update-prompt', 'memory_plan', '正在整理发送前上下文记忆...')
    emitTaskResponse('memory_plan', '')

    try {
      retrievalPlanResult = await memorySystem.planNarrativeRetrieveInjection({
        queryPackage: compiledNarrativeQueryPackage,
        recentContext: recentPromptReadyHistoryText,
        compiledNarrativeContextResult,
        retrievedMemories,
        semanticAnalysis: semanticRetrieveResult?.semanticAnalysis || null,
        recentWindowStartIndex: recentHistoryStartIndex
      })

      if (Array.isArray(retrievalPlanResult?.promptMessages) && retrievalPlanResult.promptMessages.length > 0) {
        emit(
          'update-prompt',
          'memory_plan',
          retrievalPlanResult.promptMessages.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n')
        )
      } else {
        emit('update-prompt', 'memory_plan', '本轮未生成上下文记忆整理提示词。')
      }

      if (retrievalPlanResult?.stats) {
        emit('update-stats', 'memory_plan', retrievalPlanResult.stats)
      }

      const memoryPlanSummary = [
        retrievalPlanResult?.contextMemory ? `整理结果长度: ${String(retrievalPlanResult.contextMemory).length}` : '整理结果长度: 0',
        Array.isArray(retrievalPlanResult?.selectedTitles) && retrievalPlanResult.selectedTitles.length > 0
          ? `参考记忆: ${retrievalPlanResult.selectedTitles.join('、')}`
          : '',
        retrievalPlanResult?.contextMemorySource ? `结果来源: ${retrievalPlanResult.contextMemorySource}` : ''
      ].filter(Boolean).join('\n')

      if (typeof retrievalPlanResult?.rawContent === 'string' && retrievalPlanResult.rawContent.trim()) {
        emitTaskResponse('memory_plan', `${memoryPlanSummary ? `${memoryPlanSummary}\n\n` : ''}${retrievalPlanResult.rawContent}`)
      } else if (retrievalPlanResult?.contextMemory) {
        emitTaskResponse('memory_plan', `${memoryPlanSummary ? `${memoryPlanSummary}\n\n` : ''}${retrievalPlanResult.contextMemory}`)
      } else if (retrievalPlanResult?.error) {
        emitTaskResponse('memory_plan', `[整理失败]: ${retrievalPlanResult.error?.message || retrievalPlanResult.error}`)
      } else {
        emitTaskResponse('memory_plan', memoryPlanSummary || '本轮未生成额外上下文记忆。')
      }

      if (retrievalPlanResult?.error) {
        updateSystemLogTaskCell('memory_plan', {
          status: 'error',
          detail: '上下文记忆整理失败',
          retryable: true,
          error: retrievalPlanResult.error?.message || String(retrievalPlanResult.error || '未知错误')
        })
      } else {
        updateSystemLogTaskCell('memory_plan', {
          status: 'success',
          detail: memoryPlanSummary || '本轮未生成额外上下文记忆。',
          retryable: false,
          error: '',
          metrics: [
            buildSystemLogTaskMetric('长度', retrievalPlanResult?.contextMemory ? String(retrievalPlanResult.contextMemory).length : 0, '字'),
            buildSystemLogTaskMetric('参考', Array.isArray(retrievalPlanResult?.selectedTitles) ? retrievalPlanResult.selectedTitles.length : 0, '条')
          ].filter(Boolean)
        })
      }
      activeBackgroundTasks.value.delete('memory_plan')
      emit('update-background-task', Array.from(activeBackgroundTasks.value))
    } catch (e) {
      console.warn('[发送前上下文记忆整理] 重新发送失败:', e)
      emitTaskResponse('memory_plan', `[整理失败]: ${e.message}`)
      updateSystemLogTaskCell('memory_plan', {
        status: 'error',
        detail: '上下文记忆整理失败',
        retryable: true,
        error: e?.message || '未知错误'
      })
      notifyRuntimeLog(`发送前上下文记忆整理失败: ${e.message}`, 'error', 4000, { source: 'memory_plan' })
    } finally {
      activeBackgroundTasks.value.delete('memory_plan')
      emit('update-background-task', Array.from(activeBackgroundTasks.value))
    }
  } else {
    retrievalPlanResult = {
      used: false,
      promptMessages: [],
      rawContent: '',
      stats: null,
      candidates: [],
      selectedItems: [],
      selectedIds: [],
      selectedTitles: [],
      selectedModes: [],
      strategy: 'disabled',
      notes: '发送前检索规划已关闭',
      plannerPayload: {},
      contextMemory: '',
      contextMemorySource: 'disabled'
    }
    emit('update-prompt', 'memory_plan', '发送前检索规划已关闭。')
    emitTaskResponse('memory_plan', '[已跳过] 发送前检索规划已关闭。')
    updateSystemLogTaskCell('memory_plan', {
      status: 'skipped',
      detail: '发送前检索规划已关闭',
      retryable: false,
      metrics: [
        buildSystemLogTaskMetric('长度', 0, '字', 'muted'),
        buildSystemLogTaskMetric('参考', 0, '条', 'muted')
      ].filter(Boolean)
    })
    activeBackgroundTasks.value.delete('memory_plan')
    emit('update-background-task', Array.from(activeBackgroundTasks.value))
  }
}

async function resendVectorRetrieveTask(additionalInstruction = '') {
  const queryPackage = buildResendMemoryQueryPackage(additionalInstruction)
  if (!queryPackage) return

  updateSystemLogTaskCell('vector_retrieve', {
    status: 'running',
    detail: '正在重新检索相关记忆…',
    error: '',
    retryable: false,
    startedAt: Date.now()
  })
  activeBackgroundTasks.value.add('vector_retrieve')
  emit('update-background-task', Array.from(activeBackgroundTasks.value))
  emit('update-prompt', 'vector_retrieve', formatVectorRetrievePrompt(queryPackage))

  try {
    const retrievalResult = await memorySystem.retrieveVectorMemory(queryPackage)
    const { displayText, memories } = formatVectorRetrieveDisplay(retrievalResult)
    emitTaskResponse('vector_retrieve', displayText)
    updateSystemLogTaskCell('vector_retrieve', {
      status: 'success',
      detail: '相关记忆检索完成',
      retryable: false,
      error: '',
      metrics: [buildSystemLogTaskMetric('命中', memories?.length || 0, '条', (memories?.length || 0) > 0 ? 'success' : 'muted')]
    })
    notifyRuntimeLog('检索相关记忆成功', 'success', 2000, { source: 'vector_retrieve' })
  } catch (e) {
    console.warn('[向量检索] 重新发送失败:', e)
    emitTaskResponse('vector_retrieve', `[检索失败]: ${e.message}`)
    updateSystemLogTaskCell('vector_retrieve', {
      status: 'error',
      detail: '相关记忆检索失败',
      retryable: true,
      error: e?.message || '未知错误'
    })
    notifyRuntimeLog(`检索相关记忆失败: ${e.message}`, 'error', 4000, { source: 'vector_retrieve' })
  } finally {
    activeBackgroundTasks.value.delete('vector_retrieve')
    emit('update-background-task', Array.from(activeBackgroundTasks.value))
  }
}

async function resendTextToVideoTask() {
  const context = await store.getPromptContext()
  const history = storyHistory.value
  const aiMsgIndex = storyHistory.value.length - 1
  await executeTextToVideoTask(context, history, aiMsgIndex)
}

async function resendVariableTask(additionalInstruction = '') {
  // 检查开关状态
  if (!store.config.variableSystem?.enabled) {
    updateSystemLogTaskCell('variable', {
      status: 'skipped',
      detail: '变量系统未启用',
      retryable: false
    })
    notification.warning('变量系统未启用')
    return
  }

  activeBackgroundTasks.value.add('variable')
  updateSystemLogTaskCell('variable', {
    status: 'running',
    detail: '正在重新执行变量更新…',
    error: '',
    retryable: false,
    startedAt: Date.now()
  })
  // 创建独立控制器
  const controller = new AbortController()
  taskControllers.value['variable'] = controller
  emit('update-background-task', Array.from(activeBackgroundTasks.value))
  
  let systemPrompt = ''
  const variableConfig = store.config.variableSystem
  const statusInfo = JSON.stringify(
    (typeof variableSystem.createPromptSnapshot === 'function'
      ? variableSystem.createPromptSnapshot()
      : variableSystem.createSnapshot()),
    null,
    2
  )

  const variableTriggerText = getLatestAssistantStoryTextForPrompt(storyHistory.value)

  let activeEntries = []
  
  if (variableConfig?.presets && variableConfig.activePresetId) {
    const activePreset = variableConfig.presets.find(p => p.id === variableConfig.activePresetId)
    if (activePreset && activePreset.worldBooks) {
      activeEntries = activePreset.worldBooks
    }
  } else if (variableConfig?.promptEntries) {
    activeEntries = variableConfig.promptEntries
  }

  if (activeEntries.length > 0) {
    const triggeredEntries = filterTriggeredPresetEntries(activeEntries, variableTriggerText)
    systemPrompt = triggeredEntries
      .map(entry => entry.content)
      .join('\n')
  } else {
    systemPrompt = `你是一个专门服务于RPG游戏的后台数值管理系统。请根据上下文更新变量。`
  }

  // 处理占位符
  // 1. 处理 {{nuserinput}}
  if (systemPrompt.includes('{{nuserinput}}')) {
    const lastUserMessage = storyHistory.value
      .slice()
      .reverse()
      .find(msg => msg.role === 'user')
    const lastUserInput = lastUserMessage?.content || ''
    systemPrompt = systemPrompt.replace(/{{nuserinput}}/g, lastUserInput)
  }
  
  // 2. 处理 {{contentN}} - 最近N个对话块（含玩家输入、剧情输出；首轮可含初始人生历程）
  const contentPlaceholderRegex = /{{content(\d+)}}/g
  let contentMatch
  while ((contentMatch = contentPlaceholderRegex.exec(systemPrompt)) !== null) {
    const layerCount = parseInt(contentMatch[1], 10)
    const contentText = getRecentAssistantStoryTextForPrompt(storyHistory.value, layerCount)
    systemPrompt = systemPrompt.replace(new RegExp(`{{content${layerCount}}}`, 'g'), contentText)
  }

  if (systemPrompt.includes('{{STATUS}}')) {
    systemPrompt = systemPrompt.replace(/{{STATUS}}/g, statusInfo)
  } else {
    systemPrompt += `\n当前完整变量快照(JSON):\n${statusInfo}`
  }

  if (systemPrompt.includes('{{GEOGRAPHY}}')) {
    const context = await store.getPromptContext()
    const geoPolicy = store.config.worldGeoPolicy || 'normal'
    const geoMapData = store.activeMapSnapshot?.mapData || context?.mapData || null
    const geoMapPackName = store.activeMapSnapshot?.mapPackName || context?.mapPackName || ''
    
    const geoInfo = formatWorldGeoToonInfo({
      mapData: geoMapData,
      mapPackName: geoMapPackName,
      policy: geoPolicy
    })
    systemPrompt = systemPrompt.replace(/{{GEOGRAPHY}}/g, geoInfo)
  }

  if (!systemPrompt.trim()) {
    emit('update-prompt', 'variable', '[VARIABLE]\n当前无命中的蓝灯/绿灯预设条目，已跳过变量更新。')
    emitTaskResponse('variable', '')
    updateSystemLogTaskCell('variable', {
      status: 'skipped',
      detail: '当前无命中的变量预设条目',
      retryable: false
    })
    return
  }

  const messages = [
    { role: 'system', content: systemPrompt }
  ]
  
  // 如果有追加指令，添加为用户消息
  if (additionalInstruction) {
    messages.push({ role: 'user', content: additionalInstruction })
  }
  
  const displayPrompt = messages.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n')
  emit('update-prompt', 'variable', displayPrompt)
  
  try {
    const apiConfig = getApiConfig(store.config.variableSystem?.apiPresetId)
    emitTaskResponse('variable', '')

    const response = await callAI(
      { ...apiConfig, skipPromptBuild: true, temperature: apiConfig.temperature !== undefined ? apiConfig.temperature : 0.1 },
      messages,
      (text) => {
        // 确保回调安全
        if (!activeBackgroundTasks.value.has('variable')) return
        const streamedText = typeof text === 'string' ? text : String(text ?? '')
        emitTaskResponse('variable', streamedText)
      },
      controller.signal
    )
    
    const res = typeof response?.content === 'string'
      ? response.content
      : (typeof response === 'string' ? response : '')
    const stats = response?.stats
    if (stats) emit('update-stats', 'variable', stats)
    emitTaskResponse('variable', res || '')

    if (res) {
      const {
        hasUpdates,
        updateCount = 0,
        rfcOperationCount = 0,
        mergePatchCount = 0
      } = variableSystem.processVariablePatch(res)
      updateSystemLogTaskCell('variable', {
        status: 'success',
        detail: hasUpdates ? '变量已更新' : '本轮未检测到变量变更',
        retryable: false,
        error: '',
        metrics: [
          buildSystemLogTaskMetric('变更', updateCount, '项', hasUpdates ? 'success' : 'muted'),
          buildSystemLogTaskMetric('RFC', rfcOperationCount, '条'),
          buildSystemLogTaskMetric('Merge', mergePatchCount, '条')
        ].filter(Boolean)
      })
      if (hasUpdates) {
        // processVariablePatch 内部已自动通知变量面板刷新
        notifyRuntimeLog('变量已更新', 'success', 2000, { source: 'variable' })
      }
    } else {
      updateSystemLogTaskCell('variable', {
        status: 'success',
        detail: '变量任务已执行，但未返回补丁',
        retryable: false,
        error: '',
        metrics: [buildSystemLogTaskMetric('变更', 0, '项', 'muted')]
      })
    }
  } catch (e) {
    console.warn('Variable resend failed:', e)
    updateSystemLogTaskCell('variable', {
      status: 'error',
      detail: '变量更新失败',
      retryable: true,
      error: e?.message || '未知错误'
    })
    notifyRuntimeLog(`变量更新失败: ${e.message}`, 'error', 4000, { source: 'variable' })
  } finally {
    activeBackgroundTasks.value.delete('variable')
    delete taskControllers.value['variable']
    emit('update-background-task', Array.from(activeBackgroundTasks.value))
  }
}

async function resendWorldTask(additionalInstruction = '') {
  if (!store.config.worldEvolution?.enabled) {
    notification.warning('世界演化未启用')
    return
  }

  const rollbackSnapshot = store.config.worldEvolution?.lastAppliedRollback
  if (rollbackSnapshot) {
    restoreWorldEvolutionRollbackSnapshot(rollbackSnapshot)
    await saveGameState({ immediate: true })
    notifyRuntimeLog('已回退上一轮世界演化结果，正在重新推演...', 'info', 2000, { source: 'world_evolution' })
  }

  const context = await store.getPromptContext()
  await executeWorldTask(context, storyHistory.value, {
    force: true,
    additionalInstruction
  })
}
async function resendMemoryTask(specificType) {
    await executeMemoryTask(null, null, true, specificType)
}
async function resendTextOptimizationTask(additionalInstruction = '') {
  const len = storyHistory.value.length
  if (len === 0) return
  
  // 查找最后一条 AI 消息
  let aiMsgIndex = -1
  for (let i = len - 1; i >= 0; i--) {
      if (storyHistory.value[i].role === 'assistant') {
          aiMsgIndex = i
          break
      }
  }
  
  if (aiMsgIndex === -1) {
      notification.warning('未找到可优化的正文')
      return
  }

  activeBackgroundTasks.value.add('text_optimization')
  // 创建独立控制器
  const controller = new AbortController()
  taskControllers.value['text_optimization'] = controller
  emit('update-background-task', Array.from(activeBackgroundTasks.value))

  try {
     const currentMsg = storyHistory.value[aiMsgIndex]
     const originalText = currentMsg.content
     const context = await store.getPromptContext()

     const historySource = storyHistory.value.slice(0, aiMsgIndex + 1)

     // 准备用户最新输入
     const lastUserMsg = historySource
        .slice(0, -1)
        .reverse()
        .find(m => m.role === 'user')
     const nuserinput = lastUserMsg ? lastUserMsg.content : ''

     // 生成变量快照 {{STATUS}}
     const statusInfo = JSON.stringify(
       (typeof variableSystem.createPromptSnapshot === 'function'
         ? variableSystem.createPromptSnapshot()
         : variableSystem.createSnapshot()),
       null,
       2
     )

     // 生成地理信息 {{GEOGRAPHY}}
     const geoPolicy = store.config.worldGeoPolicy || 'normal'
     const geoMapData = store.activeMapSnapshot?.mapData || context?.mapData || null
     const geoMapPackName = store.activeMapSnapshot?.mapPackName || context?.mapPackName || ''
     const geoInfo = formatWorldGeoToonInfo({
       mapData: geoMapData,
       mapPackName: geoMapPackName,
       policy: geoPolicy
     })

     const rawTextOptimizationPrompts = Array.isArray(store.globalConfig.textOptimizationPrompts)
        ? store.globalConfig.textOptimizationPrompts
        : []
     const triggeredTextOptimizationPrompts = filterTriggeredPresetEntries(rawTextOptimizationPrompts, originalText)

     let sysPromptContent = ''
     if (rawTextOptimizationPrompts.length > 0) {
        sysPromptContent = triggeredTextOptimizationPrompts
           .map(p => p.content)
           .join('\n')
     } else {
        sysPromptContent = '你是一位资深小说编辑。请结合提示词中显式插入的最近剧情进行润色。保持原意，不要增加新剧情。直接输出润色后的文本。\n\n【最近剧情（含当前待润色正文）】\n{{content3}}'
     }

     const macroEngine = new MacroEngine({
         'user': context.userName,
         'char': context.charName,
         'input': originalText,
         'nuserinput': nuserinput,
         'STATUS': statusInfo,
         'GEOGRAPHY': geoInfo
     }, historySource, [])
     sysPromptContent = macroEngine.process(sysPromptContent)

     if (!sysPromptContent.trim()) {
         emit('update-prompt', 'text_optimization', '[TEXT_OPTIMIZATION]\n当前无命中的蓝灯/绿灯预设条目，已跳过正文优化。')
         emit('update-response', 'text_optimization', '')
         return
     }

     if (additionalInstruction) {
         sysPromptContent += `\n\n【额外要求】\n${additionalInstruction}`
     }
     
     const optimizePrompt = [
        { role: 'system', content: sysPromptContent }
     ]
     
     emit('update-prompt', 'text_optimization', optimizePrompt.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n'))

     const apiConfig = getApiConfig(store.globalConfig.textOptimizationApiPresetId)
     emit('update-response', 'text_optimization', '')

     // 重发正文优化流式 RAF 节流
     let _resendOptPending = null
     let _resendOptRaf = null
     function flushResendOptUpdate() {
       _resendOptRaf = null
       if (_resendOptPending === null || !storyHistory.value[aiMsgIndex]) return
       const t = _resendOptPending
       _resendOptPending = null
       storyHistory.value[aiMsgIndex].content = t
       storyHistory.value[aiMsgIndex]._streaming = true
       const domWriteOk = flushStreamingContentToDOM(t)
       if (!domWriteOk) {
         notifyStoryHistoryChangeSync()
       }
       const shouldFollow = isNearBottom()
       if (shouldFollow) scrollToBottom()
     }

     const response = await callAI(
        { ...apiConfig, skipPromptBuild: true },
        optimizePrompt,
         (text) => {
            if (!activeBackgroundTasks.value.has('text_optimization') || !storyHistory.value[aiMsgIndex]) return
            const streamedText = typeof text === 'string' ? text : String(text ?? '')
            emit('update-response', 'text_optimization', streamedText)

             if (streamedText) {
                const cleanedText = normalizeMarkdownFenceContent(streamedText)
                _resendOptPending = cleanedText
                if (_resendOptRaf == null) {
                  _resendOptRaf = typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
                    ? window.requestAnimationFrame(flushResendOptUpdate)
                    : setTimeout(flushResendOptUpdate, 16)
                }
             }
         },
         controller.signal
      )

      // 确保最后 chunk 刷新
      if (_resendOptPending !== null) {
        if (_resendOptRaf != null) {
          typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function'
            ? window.cancelAnimationFrame(_resendOptRaf) : clearTimeout(_resendOptRaf)
          _resendOptRaf = null
        }
        flushResendOptUpdate()
      }
      if (storyHistory.value[aiMsgIndex]) {
        storyHistory.value[aiMsgIndex]._streaming = false
        notifyStoryHistoryChange()
      }
       
       const stats = response?.stats
     if (stats) emit('update-stats', 'text_optimization', stats)
     const resContent = typeof response?.content === 'string'
       ? response.content
       : (typeof response === 'string' ? response : '')
     if (resContent) {
       emit('update-response', 'text_optimization', resContent)

       const finalizedText = normalizeMarkdownFenceContent(resContent) || resContent
       if (storyHistory.value[aiMsgIndex]) {
         const shouldFollow = !apiConfig.stream || isNearBottom()
         storyHistory.value[aiMsgIndex].content = finalizedText
         notifyStoryHistoryChange()
         if (shouldFollow) scrollToBottom()
       }
     }

  } catch (e) {
     console.warn('Text Optimization resend failed:', e)
     notification.error(`正文优化失败: ${e.message}`)
  } finally {
     activeBackgroundTasks.value.delete('text_optimization')
     delete taskControllers.value['text_optimization']
     emit('update-background-task', Array.from(activeBackgroundTasks.value))
  }
}


function isNearBottom(threshold = 100) {
  const el = storyScrollRef.value
  if (!el) return true
  const distance = el.scrollHeight - el.scrollTop - el.clientHeight
  return distance <= threshold
}


let _scrollToBottomTimer = null
let _scrollToBottomRAF = null

function scrollToBottom(immediate = false) {
  if (_scrollToBottomTimer) { clearTimeout(_scrollToBottomTimer); _scrollToBottomTimer = null }
  if (_scrollToBottomRAF) {
    typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function'
      ? window.cancelAnimationFrame(_scrollToBottomRAF)
      : clearTimeout(_scrollToBottomRAF)
    _scrollToBottomRAF = null
  }

  const doScroll = () => {
    const executeScroll = () => {
      _scrollToBottomRAF = null
      if (storyScrollRef.value) {
        storyScrollRef.value.scrollTop = storyScrollRef.value.scrollHeight
      }
    }
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      _scrollToBottomRAF = window.requestAnimationFrame(executeScroll)
    } else {
      executeScroll()
    }
  }

  if (immediate) {
    doScroll()
  } else {
    _scrollToBottomTimer = setTimeout(doScroll, 50)
  }
}

function scrollToTop() {
  if (storyScrollRef.value) {
    storyScrollRef.value.scrollTop = 0
  }
}

function clearMessageLongPressTimer() {
  if (!messageLongPressTimer) return
  clearTimeout(messageLongPressTimer)
  messageLongPressTimer = null
}

function closeContextMenu() {
  contextMenu.value.visible = false
  if (contextMenuCloseHandler) {
    document.removeEventListener('click', contextMenuCloseHandler)
    contextMenuCloseHandler = null
  }
}

function bindContextMenuOutsideClose() {
  if (contextMenuCloseHandler) {
    document.removeEventListener('click', contextMenuCloseHandler)
  }

  contextMenuCloseHandler = () => {
    // iOS 长按触发后的抬手 click 不应立即关闭菜单
    if (Date.now() - lastLongPressAt < 350) return
    closeContextMenu()
  }

  setTimeout(() => {
    document.addEventListener('click', contextMenuCloseHandler)
  }, 0)
}

function openContextMenuAt(x, y, index) {
  contextMenu.value = {
    visible: true,
    x,
    y,
    messageIndex: index
  }
  bindContextMenuOutsideClose()
}

function shouldAllowNativeTextSelection(target) {
  if (!(target instanceof HTMLElement)) return false
  return Boolean(
    target.closest('.text-body, .plain-text-body, .html-content-body, .message-content, .user-prefix, a, code, pre')
  )
}

function handleMessageTouchStart(e, index) {
  if (!e.touches || e.touches.length !== 1) return

  // 长按正文区域时优先保留系统文本选择能力（便于复制）
  if (shouldAllowNativeTextSelection(e.target)) {
    clearMessageLongPressTimer()
    messageTouchStartPoint = null
    return
  }

  const touch = e.touches[0]
  messageTouchStartPoint = {
    x: touch.clientX,
    y: touch.clientY,
    index
  }

  clearMessageLongPressTimer()
  messageLongPressTimer = setTimeout(() => {
    if (!messageTouchStartPoint) return

    lastLongPressAt = Date.now()
    openContextMenuAt(messageTouchStartPoint.x, messageTouchStartPoint.y, messageTouchStartPoint.index)

    if (typeof window !== 'undefined' && typeof window.getSelection === 'function') {
      const selection = window.getSelection()
      if (selection && typeof selection.removeAllRanges === 'function') {
        selection.removeAllRanges()
      }
    }
  }, MESSAGE_LONG_PRESS_MS)
}

function handleMessageTouchMove(e) {
  if (!messageTouchStartPoint || !e.touches || e.touches.length !== 1) return

  const touch = e.touches[0]
  const deltaX = Math.abs(touch.clientX - messageTouchStartPoint.x)
  const deltaY = Math.abs(touch.clientY - messageTouchStartPoint.y)

  if (deltaX > MESSAGE_LONG_PRESS_MOVE_THRESHOLD || deltaY > MESSAGE_LONG_PRESS_MOVE_THRESHOLD) {
    clearMessageLongPressTimer()
    messageTouchStartPoint = null
  }
}

function handleMessageTouchEnd() {
  clearMessageLongPressTimer()
  messageTouchStartPoint = null
}

function handleMessageTouchCancel() {
  clearMessageLongPressTimer()
  messageTouchStartPoint = null
}

// 上下文菜单逻辑
function showContextMenu(e, index) {
  e.preventDefault()
  openContextMenuAt(e.clientX, e.clientY, index)
}

function isInitialMessage(index) {
  return storyHistory.value[index]?.isInitial
}

async function handleMessageAction(action) {
  // contextMenu.messageIndex 是在 storyHistory 中的真实索引
  const index = contextMenu.value.messageIndex
  if (index === -1) return
  
  const msg = storyHistory.value[index]
  
  if (action === 'edit') {
    editingMessage.value = {
      index,
      content: msg.content
    }
  } else if (action === 'delete') {
    const confirmed = await dialog.confirm('确定要删除这条消息吗？')
    if (confirmed) {
      // 如果在生成过程中删除消息，取消生成
      if (loading.value) {
        cancelGeneration()
      }
      storyHistory.value.splice(index, 1)
      notifyStoryHistoryChangeSync()
    }
  } else if (action === 'resend') {
    const confirmed = await dialog.confirm('确定要从此处重新开始吗？之后的消息将被删除。')
    if (confirmed) {
      closeContextMenu()
      await resendStoryMessageByIndex(index)
      return
    }
  }
  
  if (action === 'delete') {
     saveGameState()
  }

  closeContextMenu()
}

function cancelEdit() {
  editingMessage.value = { index: -1, content: '' }
}

function saveEdit() {
  const { index, content } = editingMessage.value
  if (index > -1 && content.trim()) {
    const message = storyHistory.value[index]
    const finalized = message?.role === 'assistant'
      ? finalizeBattleTaggedText(content)
      : { text: content }
    storyHistory.value[index].content = finalized.text
    notifyStoryHistoryChangeSync()
    editingMessage.value = { index: -1, content: '' }
    saveGameState()
  }
}

function normalizeAgentStoryLocatorText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

function collectAgentStoryLocatorTexts(value, bucket = [], depth = 0, skipKeys = []) {
  if (depth > 4 || value == null) return bucket

  if (typeof value === 'string') {
    const text = normalizeAgentStoryLocatorText(value)
    if (text) bucket.push(text)
    return bucket
  }

  if (Array.isArray(value)) {
    value.forEach((item) => collectAgentStoryLocatorTexts(item, bucket, depth + 1, skipKeys))
    return bucket
  }

  if (typeof value === 'object') {
    Object.entries(value).forEach(([key, item]) => {
      if (skipKeys.includes(key)) return
      collectAgentStoryLocatorTexts(item, bucket, depth + 1, skipKeys)
    })
  }

  return bucket
}

function uniqueAgentStoryCandidates(candidates = []) {
  const map = new Map()
  candidates.forEach((item) => {
    const index = Number(item?.index)
    if (!Number.isInteger(index) || index < 0 || !item?.message) return
    if (!map.has(index)) {
      map.set(index, { index, message: item.message })
    }
  })
  return [...map.values()]
}

function isStoryCandidateAllowed(message, index, options = {}) {
  if (!message || !Number.isInteger(index) || index < 0 || index >= storyHistory.value.length) return false
  if (options.allowInitial !== true && message.isInitial) return false
  if (options.role && message.role !== options.role) return false
  if (options.editableOnly === true && message.role !== 'assistant') return false
  return true
}

function matchStoryMessagesByText(rawText = '', options = {}) {
  const text = normalizeAgentStoryLocatorText(rawText)
  if (!text) return []

  const lowerText = text.toLowerCase()
  const results = []

  storyHistory.value.forEach((message, index) => {
    if (!isStoryCandidateAllowed(message, index, options)) return
    const content = normalizeAgentStoryLocatorText(message?.content || '')
    if (!content) return
    const lowerContent = content.toLowerCase()
    if (
      content === text ||
      lowerContent === lowerText ||
      lowerContent.includes(lowerText)
    ) {
      results.push({ index, message })
    }
  })

  return uniqueAgentStoryCandidates(results)
}

function extractStoryMessageCandidatesFromText(rawText = '', options = {}) {
  const text = normalizeAgentStoryLocatorText(rawText)
  if (!text) return []

  const results = []

  const bracketRegex = /\[(\d+)\]/g
  let bracketMatch = null
  while ((bracketMatch = bracketRegex.exec(text))) {
    const index = Number(bracketMatch[1])
    const message = storyHistory.value[index]
    if (isStoryCandidateAllowed(message, index, options)) {
      results.push({ index, message })
    }
  }

  const ordinalRegex = /第\s*(\d+)\s*条(?:消息|正文|内容)?/g
  let ordinalMatch = null
  while ((ordinalMatch = ordinalRegex.exec(text))) {
    const index = Number(ordinalMatch[1]) - 1
    const message = storyHistory.value[index]
    if (isStoryCandidateAllowed(message, index, options)) {
      results.push({ index, message })
    }
  }

  if (results.length === 0 && text.length <= 120) {
    matchStoryMessagesByText(text, options).forEach((item) => results.push(item))
  }

  return uniqueAgentStoryCandidates(results)
}

function resolveStoryMessageCandidates(targetRef = null, options = {}) {
  const candidates = []

  const directIndex = Number.isInteger(Number(targetRef)) ? Number(targetRef) : -1
  if (directIndex >= 0) {
    const message = storyHistory.value[directIndex]
    if (isStoryCandidateAllowed(message, directIndex, options)) {
      candidates.push({ index: directIndex, message })
    }
  }

  if (targetRef && typeof targetRef === 'object') {
    const explicitIndex = Number.isInteger(Number(targetRef?.messageIndex))
      ? Number(targetRef.messageIndex)
      : (Number.isInteger(Number(targetRef?.index)) ? Number(targetRef.index) : -1)

    if (explicitIndex >= 0) {
      const message = storyHistory.value[explicitIndex]
      if (isStoryCandidateAllowed(message, explicitIndex, options)) {
        candidates.push({ index: explicitIndex, message })
      }
    }

    const explicitId = Number(targetRef?.messageId ?? targetRef?.id)
    if (Number.isInteger(explicitId)) {
      const idIndex = storyHistory.value.findIndex((message, index) => (
        isStoryCandidateAllowed(message, index, options) &&
        Number(message?.id) === explicitId
      ))
      if (idIndex >= 0) {
        candidates.push({ index: idIndex, message: storyHistory.value[idIndex] })
      }
    }

    const explicitText = normalizeAgentStoryLocatorText(
      targetRef?.targetText ?? targetRef?.referenceText ?? targetRef?.messageText ?? targetRef?.originalContent ?? targetRef?.text ?? ''
    )
    if (explicitText) {
      matchStoryMessagesByText(explicitText, options).forEach((item) => candidates.push(item))
    }

    collectAgentStoryLocatorTexts(
      targetRef,
      [],
      0,
      ['content', 'description', 'confirmMessage']
    ).forEach((text) => {
      extractStoryMessageCandidatesFromText(text, options).forEach((item) => candidates.push(item))
    })
  }

  return uniqueAgentStoryCandidates(candidates)
}

function resolveEditableStoryIndex(targetIndex = null) {
  const candidates = resolveStoryMessageCandidates(targetIndex, {
    role: 'assistant',
    editableOnly: true,
    allowInitial: false
  })

  if (candidates.length === 1) {
    return candidates[0].index
  }

  if (candidates.length > 1) {
    throw new Error(`正文目标不唯一，匹配到了多条消息：${candidates.slice(0, 8).map(item => `[${item.index}]`).join('、')}。请优先使用 messageIndex 精确定位。`)
  }

  const normalizedIndex = Number.isInteger(Number(targetIndex)) ? Number(targetIndex) : -1
  if (normalizedIndex >= 0 && normalizedIndex < storyHistory.value.length) {
    return normalizedIndex
  }

  for (let i = storyHistory.value.length - 1; i >= 0; i -= 1) {
    const msg = storyHistory.value[i]
    if (!msg?.isInitial && msg?.role === 'assistant') {
      return i
    }
  }

  for (let i = storyHistory.value.length - 1; i >= 0; i -= 1) {
    const msg = storyHistory.value[i]
    if (!msg?.isInitial) {
      return i
    }
  }

  return -1
}

function resolveResendStoryIndex(targetIndex = null) {
  const candidates = resolveStoryMessageCandidates(targetIndex, {
    role: 'user',
    allowInitial: false
  })

  if (candidates.length === 1) {
    return candidates[0].index
  }

  if (candidates.length > 1) {
    throw new Error(`重发目标不唯一，匹配到了多条玩家消息：${candidates.slice(0, 8).map(item => `[${item.index}]`).join('、')}。请优先使用 messageIndex 精确定位。`)
  }

  const normalizedIndex = Number.isInteger(Number(targetIndex)) ? Number(targetIndex) : -1
  if (normalizedIndex >= 0) {
    const msg = storyHistory.value[normalizedIndex]
    if (msg && !msg.isInitial && msg.role === 'user') {
      return normalizedIndex
    }
  }

  for (let i = storyHistory.value.length - 1; i >= 0; i -= 1) {
    const msg = storyHistory.value[i]
    if (msg && !msg.isInitial && msg.role === 'user') {
      return i
    }
  }

  return -1
}

function openStoryEditorByIndex(targetIndex = null) {
  const index = resolveEditableStoryIndex(targetIndex)
  if (index === -1) {
    throw new Error('当前没有可编辑的正文消息。')
  }

  editingMessage.value = {
    index,
    content: storyHistory.value[index]?.content || ''
  }

  nextTick(() => {
    scrollToBottom()
  })

  return `已打开第 ${index + 1} 条消息的正文编辑框。`
}

function applyStoryEditByIndex(targetIndex, nextContent) {
  const index = resolveEditableStoryIndex(targetIndex)
  const content = String(nextContent ?? '').trim()

  if (index === -1) {
    throw new Error('当前没有可编辑的正文消息。')
  }
  if (!content) {
    throw new Error('新的正文内容不能为空。')
  }

  storyHistory.value[index].content = content
  notifyStoryHistoryChangeSync()
  editingMessage.value = { index: -1, content: '' }
  saveGameState()

  nextTick(() => {
    scrollToBottom()
  })

  return `已更新第 ${index + 1} 条消息的正文内容。`
}

function waitForNextRenderFrame() {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => resolve())
      return
    }
    setTimeout(resolve, 16)
  })
}

async function waitForStoryResendUiSettle() {
  // 先让确认弹窗、右键菜单等界面元素完成关闭渲染，再执行快照回滚与消息裁剪。
  await nextTick()
  await waitForNextRenderFrame()
  await waitForNextRenderFrame()
}

async function resendStoryMessageByIndex(targetIndex) {
  const index = resolveResendStoryIndex(targetIndex)
  if (!Number.isInteger(index) || index < 0 || index >= storyHistory.value.length) {
    throw new Error('未找到可重发的正文消息索引。')
  }

  const msg = storyHistory.value[index]
  if (!msg || msg.isInitial || msg.role !== 'user') {
    throw new Error('只有玩家消息才能作为正文重发起点。')
  }

  await waitForStoryResendUiSettle()

  const content = msg.content
  let restored = false

  for (let i = index - 1; i >= 0; i -= 1) {
    const prevMsg = storyHistory.value[i]
    if (prevMsg.snapshot) {
      variableSystem.restoreSnapshot(prevMsg.snapshot)
      notifyRuntimeLog('已还原到该消息前的变量状态', 'info', 3000, { source: 'rollback' })
      restored = true
      break
    }
  }

  if (!restored) {
    const initialSnapshot = store.gameGlobalVars.find(v => v.name === 'initialSnapshot')?.value
    if (initialSnapshot) {
      variableSystem.restoreSnapshot(initialSnapshot)
      notifyRuntimeLog('已还原到初始状态', 'info', 3000, { source: 'rollback' })
    }
  }

  let restoredNarrativeSnapshot = false
  let narrativeRollbackResult = null
  let vectorRollbackResult = null
  if (store.globalConfig.memorySystem?.enabled !== false) {
    let previousNarrativeSnapshot = null
    for (let i = index - 1; i >= 0; i -= 1) {
      const prevMsg = storyHistory.value[i]
      if (!prevMsg?.narrativeMemorySnapshot) continue
      previousNarrativeSnapshot = prevMsg.narrativeMemorySnapshot
      break
    }

    const memoryRollbackResult = memorySystem.rollbackStoryResendMemoryState({
      messageIndex: index,
      messages: storyHistory.value,
      narrativeSnapshot: previousNarrativeSnapshot
    })

    restoredNarrativeSnapshot = memoryRollbackResult?.restoredSnapshot === true
    narrativeRollbackResult = memoryRollbackResult?.narrativeRollback || null
    vectorRollbackResult = memoryRollbackResult?.vectorRollback || null

    if (restoredNarrativeSnapshot) {
      notifyRuntimeLog('已还原到该消息前的记忆热态', 'info', 3000, { source: 'rollback' })
    } else if ((narrativeRollbackResult?.removedCount || 0) > 0 || (narrativeRollbackResult?.removedSummaryCount || 0) > 0) {
      notifyRuntimeLog('已按当前消息层回退记忆热态', 'info', 3000, { source: 'rollback' })
    }
  }

  if ((narrativeRollbackResult?.removedCount || 0) > 0 || (narrativeRollbackResult?.removedSummaryCount || 0) > 0) {
    console.log(`[叙事记忆] 正文重发：已回退 ${narrativeRollbackResult.removedCount || 0} 条对象化记忆、${narrativeRollbackResult.removedSummaryCount || 0} 条摘要记录，自消息索引 ${index} 起等待重新写入`)
  }

  if ((vectorRollbackResult?.removedCount || 0) > 0) {
    console.log(`[向量提取] 正文重发：已回退 ${vectorRollbackResult.removedCount || 0} 条向量记忆，自消息索引 ${index} 起等待重新提取`)
  }

  reconcileWorldEvolutionProgressBeforeStoryResend(index)

  const historyArr = _getRawStoryHistory()
  historyArr.splice(index)
  historyArr.push({ role: 'user', content, gameTime: variableSystem.getSystemState()?.time || '' })
  notifyStoryHistoryChangeSync()

  // 重发后的首轮记忆链会立即读取 runtimeState.storyHistory；
  // 这里先在内存里同步，避免等待防抖存档落盘期间继续读到旧正文。
  syncRuntimeStoryHistoryForImmediateMemoryTasks(storyHistory.value)

  nextTick(() => {
    scrollToBottom()
    // 先启动 AI 生成，不阻塞等待存档完成
    generateResponse()
    // 存档延后异步执行（走 450ms 防抖），不阻塞 AI 请求发出
    saveGameState()
  })

  return `已从第 ${index + 1} 条玩家消息重新开始生成正文。`
}

// 功能入口
function openInventory() { soundManager.playClick(); console.log('打开道具') }
function openStatus() { soundManager.playClick(); console.log('打开状态') }
function openSkills() { soundManager.playClick(); console.log('打开技能') }
function openJournal() { soundManager.playClick(); console.log('打开日志') }

// 加载肖像
function applyDefaultPortraitFallback() {
  const gender = props.characterData?.gender?.toLowerCase()
  if (gender === 'female' || gender === '女') {
    portraitData.value = defaultFemalePortrait
  } else {
    // 默认为男性 (包括 'male', '男', 'other', '其他' 或未知)
    portraitData.value = defaultMalePortrait
  }
}

async function loadPortrait() {
  applyDefaultPortraitFallback()

  // 尝试加载自定义头像
  const portraitId = props.characterData?.portraitId
  if (portraitId) {
    try {
      const imageData = await db.getImage(portraitId)
      if (imageData) {
        portraitData.value = imageData.data
        return
      }
    } catch (error) { console.error('加载肖像失败:', error) }
  }
}

function handlePortraitUpdate({ id, data }) {
  if (data) {
    portraitData.value = data
  } else {
    applyDefaultPortraitFallback()
  }
}

// 初始化故事历史
function initializeStory() {
  if (storyHistory.value.length > 0) return

  if (props.lifeData) {
    const initialLines = []

    // 添加人生序章（纯文字）
    if (props.lifeData.summary) {
      initialLines.push('人生序章')
      initialLines.push(String(props.lifeData.summary).trim())
    }

    // 添加人生历程（纯文字）
    if (props.lifeData.lifeStory && Array.isArray(props.lifeData.lifeStory)) {
      if (initialLines.length > 0) initialLines.push('')
      initialLines.push('人生历程')

      props.lifeData.lifeStory.forEach(story => {
        const ageLabel = story?.age ? `${story.age}：` : ''

        if (story?.narrative) {
          initialLines.push(`${ageLabel}${String(story.narrative).trim()}`)
        }
        if (story?.choice) {
          initialLines.push(`${ageLabel}${String(story.choice).trim()}`)
        }
      })
    }

    const initialContent = initialLines.join('\n').trim()

    if (initialContent) {
      storyHistory.value.push({
        id: Date.now(),
        role: 'assistant',
        content: initialContent,
        isInitial: true, // 标记为初始消息
        gameTime: variableSystem.getSystemState()?.time || ''
      })
      notifyStoryHistoryChangeSync()
    }
  }
}

defineExpose({
  cancelGeneration,
  cancelTask,
  resendTask,
  retrySystemLogTask,
  getAgentState,
  openPlayerSheetForAgent,
  openCharacterDetailForAgent,
  openStoryEditorByIndex,
  applyStoryEditByIndex,
  resendStoryMessageByIndex
})

function scheduleAfterFirstPaint(task) {
  const runTask = () => {
    Promise.resolve(task()).catch((err) => {
      console.warn('[AdventureBook] 首次打开延迟恢复失败:', err)
    })
  }

  if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
    setTimeout(runTask, 0)
    return
  }

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(runTask)
  })
}

function restoreAdventureBookRuntime(savedRuntime) {
  let runtimeStatePatched = false

  if (Array.isArray(savedRuntime?.storyHistory)) {
    // 克隆消息对象，避免直接修改 store 中的旧引用
    storyHistory.value = savedRuntime.storyHistory.map(msg => {
      if (!msg || typeof msg !== 'object') return msg
      return { ...msg }
    })
    
    // 修复：确保初始消息（人生序章/历程）在第一位
    // 先尝试通过 isInitial 标记查找
    let initialMsgIndex = storyHistory.value.findIndex(msg => msg?.isInitial)
    
    // 如果没有标记，尝试通过内容特征识别（兼容旧存档）
    if (initialMsgIndex === -1) {
      initialMsgIndex = storyHistory.value.findIndex(msg =>
        msg?.role === 'assistant' &&
        typeof msg?.content === 'string' &&
        (msg.content.includes('人生序章') || msg.content.includes('人生历程'))
      )
      // 为旧存档的初始消息添加标记
      if (initialMsgIndex !== -1) {
        storyHistory.value[initialMsgIndex].isInitial = true
        runtimeStatePatched = true
      }
    }

    if (initialMsgIndex !== -1) {
      const initialMsg = storyHistory.value[initialMsgIndex]
      if (/<[a-zA-Z][^>]*>/.test(String(initialMsg?.content ?? ''))) {
        initialMsg.content = convertLegacyInitialContentToPlainText(initialMsg.content)
        runtimeStatePatched = true
        console.log('已将旧存档人生序章迁移为纯文字')
      }
    }
    
    if (initialMsgIndex > 0) {
      // 初始消息不在第一位，需要移动到第一位
      const initialMsg = storyHistory.value.splice(initialMsgIndex, 1)[0]
      storyHistory.value.unshift(initialMsg)
      notifyStoryHistoryChangeSync()
      runtimeStatePatched = true
      console.log('已修复初始消息位置')
    }

    const normalizedStoryHistoryResult = normalizeAdventureStoryHistory(storyHistory.value)
    if (normalizedStoryHistoryResult.changed) {
      storyHistory.value = normalizedStoryHistoryResult.messages
      runtimeStatePatched = true
      console.log('已归一化旧存档聊天历史', normalizedStoryHistoryResult.stats)
    }
  }

  if (savedRuntime?.level !== undefined) runtimeLevelFallback.value = savedRuntime.level
  if (savedRuntime?.expPercent !== undefined) runtimeExpPercentFallback.value = savedRuntime.expPercent
  if (savedRuntime?.satiety !== undefined) satiety.value = savedRuntime.satiety
  if (savedRuntime?.currentDay !== undefined) currentDay.value = savedRuntime.currentDay
  if (savedRuntime?.currentYear !== undefined) currentYear.value = savedRuntime.currentYear
  if (savedRuntime?.currentMonth !== undefined) currentMonth.value = savedRuntime.currentMonth
  if (savedRuntime?.currentDayOfMonth !== undefined) currentDayOfMonth.value = savedRuntime.currentDayOfMonth
  if (savedRuntime?.weather) weather.value = normalizeWeatherDisplay(savedRuntime.weather)
  if (savedRuntime?.locationData) locationData.value = savedRuntime.locationData
  if (savedRuntime?.availableActions) availableActions.value = savedRuntime.availableActions
  activeBattleState.value = savedRuntime?.battleState
    ? normalizeBattleState(savedRuntime.battleState, null)
    : null
  activeBattleSourcePayload.value = savedRuntime?.battleSourcePayload
    ? cloneBattleSerializable(savedRuntime.battleSourcePayload, null)
    : (activeBattleState.value ? cloneBattleSerializable(activeBattleState.value, null) : null)
  activeBattleSourceMeta.value = savedRuntime?.battleSourceMeta
    ? cloneBattleSerializable(savedRuntime.battleSourceMeta, null)
    : null
  battlePreInitializationVariableSnapshot.value = savedRuntime?.battlePreInitializationVariableSnapshot
    ? cloneBattleSerializable(savedRuntime.battlePreInitializationVariableSnapshot, null)
    : null
  battleSettings.value = normalizeBattleSystemSettings(savedRuntime?.battleSettings)

  notification.replaceSystemLogs(savedRuntime?.systemLogs || [])

  // 旧存档兼容：若变量系统天气缺失/默认，占用 runtimeState.weather 回填
  const sysState = variableSystem.getSystemState()
  if (sysState) {
    if (!sysState.state || typeof sysState.state !== 'object') sysState.state = {}

    const stateWeatherRaw = sysState.state.天气 ?? sysState.state.weather
    const normalizedStateWeather = normalizeWeatherDisplay(stateWeatherRaw)
    const normalizedRuntimeWeather = normalizeWeatherDisplay(weather.value)

    if (
      !stateWeatherRaw ||
      String(stateWeatherRaw).trim() === '' ||
      (normalizedStateWeather === WEATHER_DEFAULT && normalizedRuntimeWeather !== WEATHER_DEFAULT)
    ) {
      sysState.state.天气 = normalizedRuntimeWeather
    }
  }

  if (runtimeStatePatched) {
    syncRuntimeStoryHistoryForImmediateMemoryTasks(storyHistory.value)
  }

  return runtimeStatePatched
}

async function bootstrapAdventureBookAfterOpen() {
  await loadPortrait()

  const savedRuntime = store.gameGlobalVars.find(v => v.name === 'runtimeState')?.value

  if (!savedRuntime) {
    notification.replaceSystemLogs([])
  }

  if (savedRuntime) {
    const runtimeStatePatched = restoreAdventureBookRuntime(savedRuntime)

    if (runtimeStatePatched) {
      saveGameState().catch((err) => {
        console.warn('延迟保存旧存档迁移结果失败:', err)
      })
      console.log('已安排保存旧存档迁移结果')
    }

    // 分批渲染：先只显示最后几条消息，快速渲染首屏；
    // 再用空闲调度渐进恢复显示上限，避免一次性展开 20+ 条消息导致主线程卡顿
    const totalMessages = storyHistory.value.length
    const initialBatch = getInitialDisplayBatchSize(totalMessages)
    const savedLimit = currentDisplayLimit.value
    const targetLimit = Math.min(
      totalMessages,
      Math.max(themeSettings.value.adventureMessageLimit || 20, savedLimit)
    )

    currentDisplayLimit.value = Math.min(initialBatch, targetLimit)

    await nextTick()
    scrollToBottom(true)
    // 首屏加载后用双重延迟兜底滚底：
    // 1) 单次 RAF 可能在复杂 DOM 完成布局前就执行完毕；
    // 2) 渐进恢复更多楼层时会在顶部插入内容，把视口推离底部。
    // 两层兜底确保玩家进入存档时始终看到最新正文，而不是停在顶部。
    setTimeout(() => scrollToBottom(true), 120)
    setTimeout(() => scrollToBottom(true), 350)

    if (targetLimit > currentDisplayLimit.value) {
      scheduleProgressiveDisplayRestore(targetLimit, {
        step: getProgressiveDisplayRestoreStep(),
        delay: getProgressiveDisplayRestoreDelay()
      })
    }
  } else {
    initializeStory()
    await nextTick()
    scrollToBottom(true)
  }

  // 绑定滚动状态追踪
  if (storyScrollRef.value) {
    storyScrollRef.value.addEventListener('scroll', markScrolling, { passive: true })
  }

  if (inlineImageEnabled.value) {
    try {
      await restoreInlineImageStates(visibleStoryHistory.value, {
        immediateBatchSize: INLINE_IMAGE_IMMEDIATE_RESTORE_BATCH_SIZE,
        scheduleRemaining: true
      })
    } catch (e) {
      console.warn('[InlineImage] 恢复图片状态失败:', e)
    } finally {
      inlineImageRestoreReady.value = true
    }
  }

  if (adventureHtmlRenderEnabled.value) {
    scheduleVisibleHtmlHydration(160, {
      immediateBatchSize: getHtmlHydrationImmediateBatchSize(),
      scheduleRemaining: true,
      preferFocusVisible: true
    })
  }

  if (autoClickImageGenEnabled.value) {
    bindInlineGenViewportListeners()
  }

  if (autoClickImageGenEnabled.value && inlineImageRestoreReady.value) {
    nextTick(() => {
      scheduleInlineGenViewportFallbackScan(0)
      setTimeout(() => scanAndObserveInlineGenButtons(), isMobileViewportMode() ? 140 : 500)
    })
  }

  initializeWorldEventAnnouncementMonitor(variableSystem.getWorldEvents())
}

function handleVariableSnapshotRuntimeApplied(event) {
  const detail = event?.detail && typeof event.detail === 'object' ? event.detail : {}
  const savedRuntime = store.gameGlobalVars.find(v => v.name === 'runtimeState')?.value
  if (savedRuntime) {
    restoreAdventureBookRuntime(savedRuntime)
  }

  if (detail.mode === 'latest_snapshot') {
    const nextSnapshot = detail.snapshot && typeof detail.snapshot === 'object'
      ? JSON.parse(JSON.stringify(detail.snapshot))
      : (
          typeof variableSystem.createAliasedSnapshot === 'function'
            ? variableSystem.createAliasedSnapshot()
            : variableSystem.createPromptSnapshot()
        )

    for (let index = storyHistory.value.length - 1; index >= 0; index -= 1) {
      const message = storyHistory.value[index]
      if (!message || message.role !== 'assistant') continue
      message.snapshot = JSON.parse(JSON.stringify(nextSnapshot))
      message.snapshotTime = Date.now()
      break
    }

    syncRuntimeStoryHistoryForImmediateMemoryTasks(storyHistory.value)
  }

  const sysState = variableSystem.getSystemState()
  const stateWeatherRaw = sysState?.state?.天气 ?? sysState?.state?.weather
  if (stateWeatherRaw != null && String(stateWeatherRaw).trim()) {
    weather.value = normalizeWeatherDisplay(stateWeatherRaw)
  }

  saveGameState({ immediate: true }).catch((err) => {
    console.warn('变量快照加载后同步正文运行态失败:', err)
  })
}

onMounted(() => {
  applyDefaultPortraitFallback()

  store.mobileLeftPanelOpen = false
  store.mobileRightPanelOpen = false

  if (typeof window !== 'undefined') {
    window.addEventListener(STORY_IMAGE_TASK_DELETED_EVENT, handleStoryImageTaskDeleted)
    window.addEventListener(VARIABLE_SNAPSHOT_RUNTIME_APPLIED_EVENT, handleVariableSnapshotRuntimeApplied)
  }

  syncSurroundingCharacterAvatarManifestToWindow().catch((error) => {
    console.warn('[AdventureBook] 初始化周围人物头像桥接失败:', error)
  })

  // 恢复待完成的视频轮询任务
  resumeVideoPolling()
  inlineImageRestoreReady.value = !inlineImageEnabled.value

  scheduleAfterFirstPaint(bootstrapAdventureBookAfterOpen)
})

let saveGameTimer = null
let saveGameInFlight = false
let saveGameQueued = false
const MESSAGE_SNAPSHOT_SERIALIZE_CACHE_SYMBOL = Symbol('adventureMessageSnapshotSerializedCache')
let lastSnapshotOptimizationFingerprint = ''

function serializeSnapshotForCompare(value) {
  try {
    return JSON.stringify(value ?? null)
  } catch (error) {
    console.warn('[AdventureBook] 快照序列化失败:', error)
    return ''
  }
}

function cacheSerializedMessageSnapshot(message, snapshotRef, serialized) {
  if (!message || typeof message !== 'object') return
  const cacheValue = { ref: snapshotRef, serialized }

  try {
    Object.defineProperty(message, MESSAGE_SNAPSHOT_SERIALIZE_CACHE_SYMBOL, {
      value: cacheValue,
      configurable: true,
      writable: true
    })
  } catch {
    message[MESSAGE_SNAPSHOT_SERIALIZE_CACHE_SYMBOL] = cacheValue
  }
}

function getSerializedMessageSnapshot(message) {
  if (!message || typeof message !== 'object') return ''
  const snapshotRef = message.snapshot ?? null
  const cached = message[MESSAGE_SNAPSHOT_SERIALIZE_CACHE_SYMBOL]
  if (cached && cached.ref === snapshotRef) {
    return cached.serialized
  }

  const serialized = serializeSnapshotForCompare(snapshotRef)
  cacheSerializedMessageSnapshot(message, snapshotRef, serialized)
  return serialized
}

function buildSnapshotOptimizationFingerprint() {
  const history = Array.isArray(storyHistory.value) ? storyHistory.value : []
  if (history.length === 0) return '0'

  const first = history[0]
  const last = history[history.length - 1]
  return [
    history.length,
    first?.id ?? '',
    last?.id ?? '',
    last?.snapshotTime ?? 0,
    last?.narrativeMemorySnapshotTime ?? 0
  ].join('|')
}

function scheduleSaveGameState() {
  if (saveGameTimer) {
    clearTimeout(saveGameTimer)
  }

  saveGameTimer = setTimeout(() => {
    saveGameTimer = null
    flushSaveGameState().catch((err) => {
      console.warn('保存游戏状态失败:', err)
    })
  }, getSaveGameDebounceMs())
}

function syncAssistantNarrativeMemorySnapshot(messageIndex = -1) {
  if (typeof memorySystem.createNarrativeRuntimeSnapshot !== 'function') return false

  const runtimeSnapshot = memorySystem.createNarrativeRuntimeSnapshot()
  if (!runtimeSnapshot) return false

  const targetIndex = Number.isInteger(Number(messageIndex)) ? Number(messageIndex) : -1
  if (targetIndex >= 0) {
    const message = storyHistory.value[targetIndex]
    if (message && message.role === 'assistant') {
      message.narrativeMemorySnapshot = runtimeSnapshot
      message.narrativeMemorySnapshotTime = runtimeSnapshot.savedAt || Date.now()
      return true
    }
  }

  for (let index = storyHistory.value.length - 1; index >= 0; index -= 1) {
    const message = storyHistory.value[index]
    if (!message || message.role !== 'assistant') continue
    message.narrativeMemorySnapshot = runtimeSnapshot
    message.narrativeMemorySnapshotTime = runtimeSnapshot.savedAt || Date.now()
    return true
  }

  return false
}

function syncLatestAssistantSnapshotWithCurrentState() {
  const currentSnapshot = typeof variableSystem.createAliasedSnapshot === 'function'
    ? variableSystem.createAliasedSnapshot()
    : variableSystem.createPromptSnapshot()
  const serializedCurrentSnapshot = serializeSnapshotForCompare(currentSnapshot)
  if (!serializedCurrentSnapshot) return false
  
  for (let index = storyHistory.value.length - 1; index >= 0; index -= 1) {
    const message = storyHistory.value[index]
    if (!message || message.role !== 'assistant') continue

    let runtimeStateNeedsSync = false
    const serializedExistingSnapshot = getSerializedMessageSnapshot(message)
    if (serializedExistingSnapshot !== serializedCurrentSnapshot) {
      message.snapshot = JSON.parse(serializedCurrentSnapshot)
      cacheSerializedMessageSnapshot(message, message.snapshot, serializedCurrentSnapshot)
      message.snapshotTime = Date.now()
      lastSnapshotOptimizationFingerprint = ''
      runtimeStateNeedsSync = true
    } else if (!message.snapshotTime) {
      message.snapshotTime = Date.now()
      runtimeStateNeedsSync = true
    }

    if (runtimeStateNeedsSync) {
      syncRuntimeStoryHistoryForImmediateMemoryTasks(storyHistory.value)
    }
    return runtimeStateNeedsSync
  }

  return false
}

function syncRuntimeStoryHistoryForImmediateMemoryTasks(nextHistory = storyHistory.value) {
  const safeHistory = Array.isArray(nextHistory) ? nextHistory : []
  const runtimeStateEntry = store.gameGlobalVars.find(v => v.name === 'runtimeState') || null
  const currentRuntimeState = runtimeStateEntry?.value && typeof runtimeStateEntry.value === 'object' && !Array.isArray(runtimeStateEntry.value)
    ? runtimeStateEntry.value
    : {}

  // 使用 markRaw 彻底阻断 Vue 将含有上百个巨型快照对象的故事数组转换为响应式 Proxy，
  // 避免在每次发送或重发消息时因深度依赖收集导致数秒的死机级卡顿。
  const nextRuntimeState = {
    ...currentRuntimeState,
    storyHistory: markRaw([...safeHistory]),
    battleState: activeBattleState.value
      ? JSON.parse(JSON.stringify(activeBattleState.value))
      : null,
    battleSourcePayload: activeBattleSourcePayload.value
      ? JSON.parse(JSON.stringify(activeBattleSourcePayload.value))
      : null,
    battleSourceMeta: activeBattleSourceMeta.value
      ? JSON.parse(JSON.stringify(activeBattleSourceMeta.value))
      : null,
    battlePreInitializationVariableSnapshot: battlePreInitializationVariableSnapshot.value
      ? JSON.parse(JSON.stringify(battlePreInitializationVariableSnapshot.value))
      : null,
    battleSettings: normalizeBattleSystemSettings(battleSettings.value)
  }

  if (runtimeStateEntry) {
    // 避免直接赋值触发深度依赖收集，使用 toRaw
    toRaw(runtimeStateEntry).value = nextRuntimeState
  } else {
    toRaw(store.gameGlobalVars).push({
      name: 'runtimeState',
      value: nextRuntimeState
    })
  }

  if (typeof store.bumpRuntimeStoryHistoryVersion === 'function') {
    store.bumpRuntimeStoryHistoryVersion()
  }

  return nextRuntimeState
}

function saveGameState({ immediate = false } = {}) {
  if (immediate) {
    return flushSaveGameState()
  }

  scheduleSaveGameState()
  return Promise.resolve()
}

async function flushSaveGameState() {
  if (saveGameTimer) {
    clearTimeout(saveGameTimer)
    saveGameTimer = null
  }

  if (saveGameInFlight) {
    saveGameQueued = true
    return
  }

  saveGameInFlight = true
  try {
    do {
      saveGameQueued = false
      await persistGameState()
    } while (saveGameQueued)
  } finally {
    saveGameInFlight = false
  }
}

function optimizeSnapshots() {
  if (!storyHistory.value || storyHistory.value.length === 0) {
    lastSnapshotOptimizationFingerprint = ''
    return
  }

  const fingerprint = buildSnapshotOptimizationFingerprint()
  if (fingerprint === lastSnapshotOptimizationFingerprint) return
  lastSnapshotOptimizationFingerprint = fingerprint
  
  const history = storyHistory.value
  const total = history.length
  
  // 存档瘦身策略：
  // 1. 始终保留最后 10 条消息的快照 (用于高频的近期悔棋/重新发送)
  // 2. 对于更早的消息，每隔 10 条保留一个关键帧快照
  // 3. 始终保留第一个快照作为兜底
  let firstSnapshotFound = false
  
  for (let i = 0; i < total; i++) {
    const msg = history[i]
    if (!msg.snapshot && !msg.narrativeMemorySnapshot) continue
    
    if (!firstSnapshotFound) {
      firstSnapshotFound = true
      continue
    }
    
    const isRecent = i >= total - 10
    const isKeyframe = i % 10 === 0
    
    if (!isRecent && !isKeyframe) {
      // 删掉冗余的完整快照，释放内存
      delete msg.snapshot
      delete msg.snapshotTime
      delete msg.narrativeMemorySnapshot
      delete msg.narrativeMemorySnapshotTime
    }
  }
}

async function persistGameState() {
  optimizeSnapshots(); // 保存前清理冗余快照，大幅减少存档体积

  const sysState = variableSystem.getSystemState()
  if (!sysState.state || typeof sysState.state !== 'object') sysState.state = {}
  sysState.state.天气 = weatherDisplay.value
  syncLatestAssistantSnapshotWithCurrentState()

  const existingRuntimeState = store.gameGlobalVars.find(v => v.name === 'runtimeState')?.value
  const runtimeStateBase = existingRuntimeState && typeof existingRuntimeState === 'object' && !Array.isArray(existingRuntimeState)
    ? existingRuntimeState
    : {}

  const runtimeState = {
    ...runtimeStateBase,
    storyHistory: markRaw([...storyHistory.value]),
    level: level.value,
    expPercent: expPercent.value,
    gold: gold.value,
    satiety: satiety.value,
    job: job.value,
    currentDay: currentDay.value,
    currentYear: currentYear.value,
    currentMonth: currentMonth.value,
    currentDayOfMonth: currentDayOfMonth.value,
    weather: weatherDisplay.value,
    locationData: locationData.value,
    availableActions: availableActions.value,
    battleState: activeBattleState.value ? JSON.parse(JSON.stringify(activeBattleState.value)) : null,
    battleSourcePayload: activeBattleSourcePayload.value ? JSON.parse(JSON.stringify(activeBattleSourcePayload.value)) : null,
    battleSourceMeta: activeBattleSourceMeta.value ? JSON.parse(JSON.stringify(activeBattleSourceMeta.value)) : null,
    battlePreInitializationVariableSnapshot: battlePreInitializationVariableSnapshot.value ? JSON.parse(JSON.stringify(battlePreInitializationVariableSnapshot.value)) : null,
    battleSettings: normalizeBattleSystemSettings(battleSettings.value),
    systemLogs: notification.getSystemLogsSnapshot()
  }

  // 更新 store 中的全局变量
  // 使用 toRaw 绕过 Pinia 响应式代理直接修改底层数组，
  // 避免替换 runtimeState/inlineImageMappings 时触发 gameGlobalVars 数组变更 →
  // variableSystemState computed → storyInlineEntityRegistry → messageRenderSettingsFingerprint
  // → 所有正文消息 v-memo 全部失效的级联重渲染
  const varsToSave = [
    { name: 'runtimeState', value: runtimeState },
    { name: 'inlineImageMappings', value: buildInlineImageMappingsFromStoryHistory() }
  ]

  const rawVars = toRaw(store.gameGlobalVars)
  varsToSave.forEach(newItem => {
    const index = rawVars.findIndex(v => v.name === newItem.name)
    if (index !== -1) {
      rawVars[index] = newItem
    } else {
      rawVars.push(newItem)
    }
  })

  // 执行保存
  await store.saveGame()

  // persistGameState 使用 toRaw 绕过 Pinia 代理写入底层数组，
  // 这会导致 VariableSettings 的 snapshotLayers computed 依赖的旧响应式引用失效。
  // 保存完成后重新通过响应式代理发布一次 runtimeState.storyHistory，
  // 让变量历史快照面板能读到最新数据，而不必等玩家刷新页面才更新。
  syncRuntimeStoryHistoryForImmediateMemoryTasks(storyHistory.value)
}

// 实时保存游戏状态
onUnmounted(() => {
  store.mobileLeftPanelOpen = false
  store.mobileRightPanelOpen = false
  clearSurroundingCharacterAvatarManifestFromWindow()
  if (typeof window !== 'undefined') {
    window.removeEventListener(STORY_IMAGE_TASK_DELETED_EVENT, handleStoryImageTaskDeleted)
    window.removeEventListener(VARIABLE_SNAPSHOT_RUNTIME_APPLIED_EVENT, handleVariableSnapshotRuntimeApplied)
  }
  if (storyScrollRef.value) {
    storyScrollRef.value.removeEventListener('scroll', markScrolling)
  }
  releaseFocusObserver()
  releaseAutoClickObserver()
  releaseInlineGenViewportListeners()
  releaseHtmlHydrationState()
  cancelProgressiveDisplayRestore()
  cancelInlineImageBackgroundRestore()
  releaseAllInlineImageStateUrls()
  clearWorldEventAnnouncementTimers()
  clearStoryProgressAnnouncementTimers()
  clearBattleSpeechBubbles()
  if (_scrollEndTimer) {
    clearTimeout(_scrollEndTimer)
    _scrollEndTimer = null
  }
  if (_pendingFocusUpdate) {
    typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function'
      ? window.cancelAnimationFrame(_pendingFocusUpdate)
      : clearTimeout(_pendingFocusUpdate)
    _pendingFocusUpdate = null
  }
  _deferredFocusSet = null
  // 清理滑动手势的 document 事件监听
  document.removeEventListener('mousemove', _onDocMouseMove)
  document.removeEventListener('mouseup', _onDocMouseUp)

  clearMessageLongPressTimer()
  if (contextMenuCloseHandler) {
    document.removeEventListener('click', contextMenuCloseHandler)
    contextMenuCloseHandler = null
  }

  flushSaveGameState().catch((err) => {
    console.warn('组件卸载时保存失败:', err)
  })
})
</script>

<style scoped>
/* 使用与原 GameMain.vue 相同的样式，但添加关闭按钮样式 */
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700&family=Noto+Serif+SC:wght@400;700&display=swap');

/* ===== 羊皮纸容器 ===== */
.parchment-container {
  /* 默认变量 (白日主题) */
  --parchment-bg: #f3e5ce;
  --parchment-dark: #e6d2b5;
  --ink-primary: #3d342b;
  --ink-secondary: #5e5044;
  --ink-faint: #8a7a6a;
  --gold-accent: #c6a664;
  --red-seal: #a63d40;
  --hp-red: #b94e48;
  --mp-green: #588157;
  --border-color: #8c7356;
  --bg-gradient-start: #e6ccb2;
  --bg-gradient-end: #ddb892;
  --input-bg: rgba(255, 255, 255, 0.4);
  --input-focus-bg: rgba(255, 255, 255, 0.6);
  --msg-user-bg: rgba(61, 52, 43, 0.08);
}

/* 黑页主题变量 */
.dark-theme {
  --parchment-bg: #17181c;
  --parchment-dark: #0e0f12;
  --ink-primary: #e0ddd8;
  --ink-secondary: #a5a09a;
  --ink-faint: #65615b;
  --gold-accent: #d4a853;
  --red-seal: #cf4649;
  --hp-red: #e06c75;
  --mp-green: #98c379;
  --border-color: #3d3a36;
  --bg-gradient-start: #222226;
  --bg-gradient-end: #1a1a1e;
  --input-bg: rgba(255, 255, 255, 0.05);
  --input-focus-bg: rgba(255, 255, 255, 0.1);
  --msg-user-bg: rgba(212, 168, 83, 0.04);
}

/* 应用主题变量 */
.parchment-container {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  background-color: var(--parchment-bg);
  transition: background-color 0.5s ease;
  box-shadow: 
    0 20px 50px rgba(0,0,0,0.6),
    0 0 0 1px rgba(255,255,255,0.1) inset;
  border-radius: 4px;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  font-family: 'Noto Serif SC', 'Times New Roman', serif;
  color: var(--ink-primary);
}

.close-book-btn {
  position: absolute;
  top: 10px;
  right: 15px;
  z-index: 50;
  width: 40px;
  height: 40px;
  background: transparent;
  color: var(--ink-secondary);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.close-book-btn:hover {
  transform: scale(1.1) rotate(90deg);
  color: var(--red-seal);
}

.close-book-btn i {
  font-size: 24px;
  filter: drop-shadow(0 0 2px rgba(255,255,255,0.5));
}

/* 纸张质感叠加层 */
.paper-texture-overlay {
  position: absolute;
  inset: 0;
  background-image: url('https://www.transparenttextures.com/patterns/cream-paper.png');
  opacity: 0.6;
  pointer-events: none;
  z-index: 1;
  mix-blend-mode: multiply;
}

.dark-theme .paper-texture-overlay {
  filter: grayscale(1);
  opacity: 0.25;
}

/* 纸张光影晕影 */
.paper-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, transparent 40%, rgba(139, 115, 85, 0.2) 100%);
  pointer-events: none;
  z-index: 2;
  box-shadow: inset 0 0 80px rgba(61, 52, 43, 0.15);
}

.dark-theme .paper-vignette {
  background: radial-gradient(circle at center, transparent 40%, rgba(0, 0, 0, 0.4) 100%);
  box-shadow: inset 0 0 80px rgba(0, 0, 0, 0.3);
}

/* 装饰边角 */
.ornament-corner {
  position: absolute;
  width: 80px;
  height: 80px;
  background-image: url("data:image/svg+xml,%3Csvg width='80' height='80' viewBox='0 0 80 80' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M2 2V30C2 30 10 10 30 2H2Z' fill='%23C6A664'/%3E%3Cpath d='M5 5V25C5 25 12 12 25 5H5Z' fill='%233D342B'/%3E%3C/svg%3E");
  background-size: contain;
  background-repeat: no-repeat;
  z-index: 20;
  opacity: 0.8;
}

.dark-theme .ornament-corner {
  filter: grayscale(1) brightness(1.2);
  opacity: 0.25;
}

.top-right { transform: rotate(90deg); top: 0; right: 0; }
.bottom-right { transform: rotate(180deg); bottom: 0; right: 0; }
.bottom-left { transform: rotate(270deg); bottom: 0; left: 0; }
.top-left { top: 0; left: 0; }

/* ===== 主布局 ===== */
.main-layout {
  flex: 1;
  display: flex;
  padding: 40px;
  gap: 30px;
  z-index: 5;
  position: relative;
  overflow: hidden;
}

/* 通用墨水分隔线 */
.ink-divider {
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--ink-secondary), transparent);
  margin: 15px 0;
  opacity: 0.5;
  filter: url(#ink-bleed);
}

.ink-divider.small {
  margin: 10px 0;
  opacity: 0.3;
}

/* ===== 左侧面板 ===== */
.left-panel {
  flex: 0 0 300px;
  display: flex;
  flex-direction: column;
}

.panel-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  position: relative;
}



/* 肖像区 */
.portrait-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 10px;
}

.portrait-frame-container {
  position: relative;
  margin-bottom: 15px;
  cursor: pointer;
  transition: transform 0.2s;
}

.portrait-frame-container:hover {
  transform: scale(1.05);
}

.portrait-frame {
  width: 140px;
  height: 160px;
  /* 移除边框和背景，直接显示形象 */
  border: none;
  background: transparent;
  /* 保持布局稳定 */
  display: flex;
  align-items: center;
  justify-content: center;
}

.portrait-image {
  width: 100%;
  height: 100%;
  object-fit: contain; /* 改为 contain 以完整显示，避免裁剪 */
  filter: sepia(0.2) contrast(1.1);
  /* 添加底部阴影增强立体感 */
  filter: drop-shadow(0 5px 5px rgba(0,0,0,0.3)) sepia(0.2) contrast(1.1);
}

.dark-theme .portrait-image {
  filter: drop-shadow(0 5px 5px rgba(0,0,0,0.5)) sepia(0.2) contrast(1.1);
}

.portrait-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 48px;
  color: var(--ink-secondary);
  opacity: 0.5;
  background: rgba(0,0,0,0.05);
  border-radius: 4px;
}

.race-badge {
  position: absolute;
  bottom: -10px;
  right: -10px;
  width: 36px;
  height: 36px;
  background: var(--red-seal);
  color: #f5e6c8;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Cinzel', serif;
  font-weight: bold;
  font-size: 18px;
  border: 2px solid #fff;
  box-shadow: 0 2px 5px rgba(0,0,0,0.3);
}

.character-header {
  text-align: center;
}

.character-name {
  font-family: 'Cinzel', serif;
  font-size: 24px;
  color: var(--ink-primary);
  margin: 0 0 5px 0;
  font-weight: 700;
  letter-spacing: 1px;
}

.character-class-line {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--ink-secondary);
  font-size: 12px;
}

.decor-line {
  opacity: 0.5;
}

/* 状态区 */
.stats-section {
  padding: 0 10px;
}

.level-container {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 15px;
}

.level-badge {
  font-family: 'Cinzel', serif;
  font-size: 20px;
  font-weight: bold;
  color: var(--ink-primary);
}

.exp-bar-frame {
  flex: 1;
  height: 18px;
  background: rgba(0,0,0,0.1);
  border: 1px solid var(--ink-secondary);
  position: relative;
  border-radius: 2px;
}

.exp-fill {
  height: 100%;
  background: var(--gold-accent);
  width: 45%;
}

.exp-text {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  color: var(--ink-primary);
  text-shadow: 0 0 2px rgba(255,255,255,0.8);
}

.stat-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.stat-icon {
  width: 20px;
  text-align: center;
  font-size: 14px;
}

.mp .stat-icon { color: var(--mp-green); }
.hp .stat-icon { color: var(--hp-red); }

.stat-bar-outer {
  flex: 1;
  height: 12px;
  background: rgba(0,0,0,0.05);
  border: 1px solid var(--border-color);
  position: relative;
  border-radius: 6px;
  overflow: hidden;
}

.stat-bar-inner {
  height: 100%;
  transition: width 0.3s ease;
}

.mp .stat-bar-inner { background: var(--mp-green); }
.hp .stat-bar-inner { background: var(--hp-red); }

.stat-text {
  position: absolute;
  right: 4px;
  top: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  font-size: 9px;
  color: var(--ink-primary);
  font-family: monospace;
}

/* 资源袋 */
.resources-pouch {
  display: flex;
  justify-content: space-around;
  background: rgba(198, 166, 100, 0.1);
  padding: 10px;
  border-radius: 8px;
  border: 1px dashed var(--border-color);
  margin-top: 10px;
}

.resource-row {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.resource-row i { font-size: 16px; margin-bottom: 4px; }
.gold-icon { color: #d4af37; filter: drop-shadow(0 1px 1px rgba(0,0,0,0.3)); }
.food-icon { color: #8d5524; }
.job-icon { color: #8d5524; }
.resource-name { font-size: 10px; color: var(--ink-secondary); }
.resource-val { font-size: 14px; font-weight: bold; font-family: 'Cinzel', serif; }

/* 日志区 */
.journal-title {
  font-size: 16px;
  font-weight: bold;
  border-bottom: 2px solid var(--border-color);
  padding-bottom: 5px;
  margin-bottom: 10px;
  font-family: 'Cinzel', serif;
}

.journal-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
}

.journal-item {
  display: flex;
  flex-direction: column;
}

.journal-item label {
  font-size: 10px;
  color: var(--ink-secondary);
  margin-bottom: 2px;
}

.journal-item span {
  font-size: 13px;
  font-weight: 600;
}

.handwritten {
  font-family: 'Kaushan Script', cursive, serif; /* 假设有手写字体，如果没有回退到 serif */
  color: var(--red-seal);
  transform: rotate(-2deg);
  display: inline-block;
}

/* ===== 中间面板 ===== */
.center-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  /* border-left: 1px solid rgba(140, 115, 86, 0.3); */
  /* border-right: 1px solid rgba(140, 115, 86, 0.3); */
  position: relative;
  padding: 0 20px; /* 减少内边距 */
  min-height: 0;
  overflow: hidden;
}

/* 装饰性侧边封条 */
.center-panel::before,
.center-panel::after {
  content: '';
  position: absolute;
  top: 10px;
  bottom: 10px;
  width: 3px;
  /* 双线风格：左深右浅，形成立体感 */
  border-left: 1px solid rgba(140, 115, 86, 0.3);
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  /* 中间填充淡淡的金色 */
  background: rgba(198, 166, 100, 0.1);
  /* 顶部和底部渐隐 */
  mask-image: linear-gradient(to bottom, transparent, black 15%, black 85%, transparent);
  -webkit-mask-image: linear-gradient(to bottom, transparent, black 15%, black 85%, transparent);
  pointer-events: none;
  z-index: 0;
}

.center-panel::before {
  left: 0;
}

.center-panel::after {
  right: 0;
}

.center-panel > .panel-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0; /* 重要：允许flex子元素缩小 */
  overflow: hidden;
}

.ornate-header {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 10px;
  margin-top: 0; /* 修复标题显示不全 */
  position: relative;
  z-index: 2;
}

.header-flourish {
  flex: 1;
  height: 1px;
  background: var(--gold-accent);
  position: relative;
  opacity: 0.8;
  max-width: 150px;
}

.header-flourish.left {
  background: linear-gradient(to right, transparent, var(--gold-accent));
  margin-right: 15px;
}

.header-flourish.right {
  background: linear-gradient(to left, transparent, var(--gold-accent));
  margin-left: 15px;
}

.header-flourish::after {
  content: '❧';
  position: absolute;
  top: 50%;
  font-size: 16px;
  color: var(--gold-accent);
  line-height: 0;
  font-family: 'Noto Serif SC', serif;
}

.header-flourish.left::after {
  right: -10px;
  transform: translate(0, -50%);
}

.header-flourish.right::after {
  left: -10px;
  transform: translate(0, -50%) scaleX(-1);
}

.main-title {
  font-family: 'Cinzel', 'Cormorant Garamond', 'Noto Serif SC', serif;
  font-size: 28px;
  color: var(--ink-primary);
  margin: 0 5px;
  text-shadow: 0 1px 0 rgba(255,255,255,0.5);
  line-height: 1.2;
  padding: 4px 0;
}

.display-viewport {
  flex: 1;
  /* 移除边框，扩大显示区域 */
  border: none;
  background: transparent;
  padding: 0; 
  position: relative;
  overflow: hidden;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

/* 输入栏样式 */
.input-bar-container {
  padding: 4px 0;
  margin-top: auto;
  border-top: 1px solid rgba(140, 115, 86, 0.3);
}

.input-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--input-bg);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  padding: 4px 6px;
  transition: all 0.3s ease;
}

.input-wrapper:focus-within {
  background: var(--input-focus-bg);
  border-color: var(--gold-accent);
  box-shadow: 0 0 5px rgba(198, 166, 100, 0.3);
}

.story-input {
  flex: 1;
  background: transparent;
  border: none;
  padding: 6px;
  height: 38px;
  min-height: 38px;
  line-height: 1.5;
  font-family: 'Noto Serif SC', serif;
  font-size: 14px;
  color: var(--ink-primary);
  outline: none;
  resize: none;
  overflow-y: auto;
}

.story-input::placeholder {
  color: var(--ink-faint);
  font-style: italic;
}

.send-btn {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--gold-accent);
  color: #fff;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: all 0.2s;
}

.send-btn i {
  pointer-events: none;
}

.send-btn:hover {
  background: #b08d55;
  transform: translateY(-1px);
}

.send-btn.is-generating {
  background: #a63d40;
}

.send-btn.is-generating:hover {
  background: #8e3235;
}

/* 叙事样式 */
.story-scroll-container {
  flex: 1;
  position: relative;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.story-wrapper {
  flex: 1;
  min-height: 0; /* 重要：允许flex子元素缩小以触发滚动 */
  overflow-y: auto;
  overflow-x: hidden;
  padding: 10px 15px 10px 10px;
  scrollbar-width: thin;
  scrollbar-color: var(--gold-accent) rgba(140, 115, 86, 0.15);
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
  touch-action: pan-y;
  /* 这里不能使用 contain / will-change 隔离滚动容器，
     否则会让内部 position: fixed 的消息上下文菜单定位异常或被裁切，
     表现为右键 / 长按菜单"打不开"。 */
}

/* 手机端用轻量细滚动条替代桌面端精美滚动条，兼顾帧率与可见性 */
@media (max-width: 900px) {
  .story-wrapper {
    scrollbar-width: thin; /* Firefox: 细滚动条 */
    scrollbar-color: rgba(198, 166, 100, 0.45) transparent;
  }
  .story-wrapper::-webkit-scrollbar {
    width: 4px; /* WebKit: 窄滚动条 */
  }
  .story-wrapper::-webkit-scrollbar-track {
    background: transparent;
    border: none;
    box-shadow: none;
  }
  .story-wrapper::-webkit-scrollbar-thumb {
    background: rgba(198, 166, 100, 0.45);
    border-radius: 2px;
    border: none;
    box-shadow: none;
  }
}

.story-content {
  min-height: min-content; /* 确保内容能撑开高度 */
}

/* 精美滚动条样式 - 适配羊皮纸主题 */
.story-wrapper::-webkit-scrollbar {
  width: 12px;
}

.story-wrapper::-webkit-scrollbar-track {
  background: rgba(140, 115, 86, 0.1);
  border-radius: 6px;
  border: 1px solid rgba(140, 115, 86, 0.2);
  box-shadow: inset 0 0 5px rgba(0, 0, 0, 0.05);
}

.story-wrapper::-webkit-scrollbar-thumb {
  background: linear-gradient(
    180deg,
    var(--gold-accent) 0%,
    #b8956a 50%,
    var(--gold-accent) 100%
  );
  border-radius: 6px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.4),
    inset 0 -1px 0 rgba(0, 0, 0, 0.1),
    0 1px 3px rgba(0, 0, 0, 0.2);
  transition: background 0.3s ease;
}

.story-wrapper::-webkit-scrollbar-thumb:hover {
  background: linear-gradient(
    180deg,
    #d4b574 0%,
    var(--gold-accent) 50%,
    #d4b574 100%
  );
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.5),
    inset 0 -1px 0 rgba(0, 0, 0, 0.15),
    0 2px 5px rgba(198, 166, 100, 0.4);
}

.story-wrapper::-webkit-scrollbar-thumb:active {
  background: linear-gradient(
    180deg,
    #a8854a 0%,
    #9a7a3a 50%,
    #a8854a 100%
  );
}

/* 滚动条顶部和底部装饰按钮 */
.story-wrapper::-webkit-scrollbar-button:single-button {
  display: none;
  height: 12px;
  background: rgba(140, 115, 86, 0.15);
  border-radius: 3px;
}

.scroll-control {
  position: absolute;
  right: 0;
  width: 12px;
  height: 12px;
  background: var(--gold-accent);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 100;
  font-size: 8px;
  border-radius: 2px;
  opacity: 0.6;
  transition: opacity 0.2s;
}

.scroll-control:hover {
  opacity: 1;
}

.scroll-control.top { top: 0; border-radius: 0 0 4px 4px; }
.scroll-control.bottom { bottom: 0; border-radius: 4px 4px 0 0; }

/* 章节标题 */
.chapter-header {
  text-align: center;
  margin: 30px 0 20px;
  padding-bottom: 15px;
  border-bottom: 2px solid var(--gold-accent);
}

.chapter-header i {
  font-size: 24px;
  color: var(--gold-accent);
  margin-bottom: 10px;
}

.chapter-header h3 {
  font-family: 'Cinzel', serif;
  font-size: 24px;
  color: var(--ink-primary);
  margin: 0 0 10px;
}

.chapter-summary {
  font-style: italic;
  color: var(--ink-secondary);
  font-size: 14px;
  line-height: 1.6;
}

/* 分隔符 */
.section-separator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin: 30px 0;
  color: var(--gold-accent);
  font-family: 'Cinzel', serif;
  font-weight: bold;
  opacity: 0.8;
}

.section-separator::before,
.section-separator::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--gold-accent);
  opacity: 0.5;
}

/* AI 叙事样式 (复古日记) */
.narration-entry {
  display: flex;
  margin-bottom: 25px;
  position: relative;
  padding-left: 20px;
}

.narration-sidebar {
  position: absolute;
  left: 0;
  top: 5px;
  bottom: 5px;
  width: 3px;
  background-color: rgba(140, 115, 86, 0.3);
  border-radius: 2px;
}

.narration-content {
  flex: 1;
}

.narration-time {
  display: block;
  font-size: 12px;
  font-weight: bold;
  color: var(--ink-faint);
  margin-bottom: 5px;
  font-family: 'Noto Serif SC', serif;
}

.narration-text {
  font-size: 15px;
  line-height: 1.8;
  color: var(--ink-secondary);
  margin: 0;
  text-align: justify;
}

/* 玩家选择样式 (文本风格) */
.player-choice-text {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin: 10px 0 20px 20px;
  padding: 8px 12px;
  background: rgba(198, 166, 100, 0.1);
  border-left: 2px solid var(--gold-accent);
  border-radius: 0 4px 4px 0;
}

.choice-bullet {
  color: var(--gold-accent);
  font-size: 12px;
}

.choice-age {
  color: var(--gold-accent);
  font-family: 'Noto Serif SC', serif;
  font-weight: bold;
  font-size: 14px;
  white-space: nowrap;
}

.choice-divider {
  color: rgba(140, 115, 86, 0.4);
  font-size: 12px;
}

.choice-content {
  color: var(--ink-primary);
  font-size: 14px;
  line-height: 1.5;
  font-style: italic;
}

/* 当前事件样式 */
.story-entry.current {
  margin-top: 40px;
  padding-top: 20px;
  border-top: 1px dashed var(--border-color);
  animation: fadeIn 1s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.entry-date {
  font-size: 12px;
  color: var(--gold-accent);
  font-weight: bold;
  margin-bottom: 5px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.entry-date::before {
  content: '';
  width: 6px;
  height: 6px;
  background: var(--gold-accent);
  border-radius: 50%;
}

.entry-title {
  font-family: 'Cinzel', serif;
  font-size: 22px;
  margin: 0 0 15px 0;
  color: var(--ink-primary);
  text-shadow: 0 1px 0 rgba(255,255,255,0.5);
}

.entry-body {
  font-size: 16px;
  line-height: 1.9;
  color: var(--ink-primary);
}

/* ===== 右侧面板 ===== */
.right-panel {
  flex: 0 0 320px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.right-panel .panel-content {
  min-height: 0;
  overflow: hidden;
}

.sketch-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 20px;
}

.sketch-paper {
  position: relative;
  width: 240px;
  height: 160px;
  background: var(--parchment-bg);
  border: 1px solid #ccc;
  padding: 8px;
  box-shadow: 2px 2px 5px rgba(0,0,0,0.1);
  transform: rotate(1deg);
}

.sketch-image {
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
}

.tape-strip {
  position: absolute;
  width: 60px;
  height: 20px;
  background: rgba(255, 255, 255, 0.6);
  border-left: 1px dashed rgba(0,0,0,0.1);
  border-right: 1px dashed rgba(0,0,0,0.1);
  transform: rotate(-30deg);
  opacity: 0.7;
}

.tape-strip.top { top: -10px; left: 50%; transform: translateX(-50%) rotate(2deg); }

.stamp-mark {
  position: absolute;
  bottom: 10px;
  right: 10px;
  border: 3px double var(--red-seal);
  color: var(--red-seal);
  padding: 2px 8px;
  font-weight: bold;
  font-family: 'Courier New', monospace;
  transform: rotate(-15deg);
  opacity: 0.8;
  font-size: 16px;
}

.sketch-caption {
  margin-top: 15px;
  font-family: 'Cinzel', serif;
  font-size: 20px;
}

.sketch-zoom-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 4px;
}

.map-zoom-btn {
  width: 20px;
  height: 20px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--red-seal);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0.88;
  transition: transform 0.2s ease, color 0.2s ease, opacity 0.2s ease;
}

.map-zoom-btn i {
  font-size: 13px;
  line-height: 1;
}

.map-zoom-btn:hover {
  transform: scale(1.15);
  color: #d91f2c;
  opacity: 1;
}

/* 可交互的星星 */
.sketch-stars.interactive {
  cursor: pointer;
  padding: 5px;
}
.sketch-stars.interactive:hover i { opacity: 0.8; }
.sketch-stars i.filled { color: var(--gold-accent); transform: scale(1.1); }
.sketch-stars i {
  color: #ccc;
  font-size: 14px;
  margin: 0 2px;
  transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.minimap-zoom-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(26, 21, 16, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 125;
  backdrop-filter: blur(2px);
}

.minimap-zoom-modal {
  position: relative;
  width: min(560px, calc(100vw - 36px));
  background: var(--parchment-bg);
  border: 1px solid rgba(140, 115, 86, 0.55);
  border-radius: 6px;
  box-shadow: 0 14px 28px rgba(0, 0, 0, 0.32);
  padding: 18px 18px 16px;
}

.minimap-zoom-modal-title {
  margin: 0 0 12px;
  text-align: center;
  font-family: 'Cinzel', 'Noto Serif SC', serif;
  font-size: 18px;
  color: var(--ink-primary);
}

.minimap-zoom-modal-close {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.06);
  color: var(--ink-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
}

.minimap-zoom-modal-close:hover {
  color: var(--red-seal);
  transform: rotate(90deg);
}

.minimap-zoom-modal-canvas-wrap {
  width: 100%;
  aspect-ratio: 4 / 3;
  min-height: 260px;
  border: 1px solid rgba(140, 115, 86, 0.38);
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.04);
  overflow: hidden;
}

/* 行动指南 */
.action-guide {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.guide-title {
  font-size: 14px;
  color: var(--ink-secondary);
  border-bottom: 1px solid var(--border-color);
  margin-bottom: 10px;
}

.guide-title-with-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.guide-title-text {
  flex: 1;
}

.guide-title-toggle {
  appearance: none;
  border: none;
  background: transparent;
  color: rgba(123, 94, 59, 0.82);
  width: 20px;
  height: 20px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  opacity: 0.88;
  transition: transform 0.2s ease, color 0.2s ease, opacity 0.2s ease;
}

.guide-title-toggle i {
  font-size: 13px;
}

.guide-title-toggle:hover {
  transform: translateY(-1px);
  color: #8f6738;
  opacity: 1;
}

.guide-title-toggle:focus-visible {
  outline: 2px solid rgba(176, 126, 69, 0.28);
  outline-offset: 2px;
  border-radius: 2px;
}

.action-guide.character-list-mode {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.event-sticky-list {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  align-content: start;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  touch-action: pan-y;
  padding: 4px 6px 16px 0;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.event-sticky-list::-webkit-scrollbar {
  width: 0;
  height: 0;
  display: none;
}

.event-sticky-note {
  appearance: none;
  border: 1px solid rgba(140, 115, 86, 0.35);
  background: linear-gradient(145deg, rgba(255, 243, 196, 0.75), rgba(244, 224, 170, 0.9));
  color: #4a3d2f;
  min-height: 72px;
  padding: 10px;
  border-radius: 2px;
  box-shadow: 0 3px 8px rgba(61, 52, 43, 0.18);
  font-family: 'Noto Serif SC', serif;
  text-align: left;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s ease, box-shadow 0.2s ease, filter 0.2s ease;
  cursor: pointer;
  transform: rotate(-1.2deg);
  touch-action: pan-y;
  -webkit-tap-highlight-color: transparent;
}

.event-sticky-note:nth-child(even) {
  transform: rotate(1.1deg);
}

.event-sticky-note:hover {
  transform: translateY(-2px) rotate(0deg);
  box-shadow: 0 6px 12px rgba(61, 52, 43, 0.25);
  filter: saturate(1.08);
}

.event-sticky-note.placeholder {
  background: linear-gradient(145deg, rgba(235, 229, 217, 0.85), rgba(219, 211, 196, 0.9));
  color: var(--ink-faint);
  cursor: not-allowed;
  filter: grayscale(0.35);
}

.event-sticky-note.world-event-note {
  background: linear-gradient(145deg, rgba(252, 237, 187, 0.82), rgba(232, 201, 132, 0.92));
  border-color: rgba(161, 123, 68, 0.4);
}

.event-sticky-note:disabled:hover {
  transform: rotate(0deg);
  box-shadow: 0 3px 8px rgba(61, 52, 43, 0.14);
}

.event-sticky-title {
  font-size: 14px;
  line-height: 1.45;
  font-weight: 600;
  text-align: center;
  display: -webkit-box;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  word-break: break-word;
}

.event-detail-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(35, 28, 20, 0.52);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 120;
  backdrop-filter: blur(2px);
}

.event-detail-modal {
  position: relative;
  width: min(500px, calc(100vw - 40px));
  max-height: min(80vh, 700px);
  overflow-y: auto;
  background-color: #f4e4bc;
  background-image: 
    url('https://www.transparenttextures.com/patterns/cream-paper.png'),
    radial-gradient(circle at 10% 10%, rgba(0,0,0,0.03), transparent 30%),
    radial-gradient(circle at 90% 80%, rgba(0,0,0,0.03), transparent 30%);
  background-size: auto, 100% 100%, 100% 100%;
  background-blend-mode: multiply, normal, normal;
  border: none;
  border-radius: 2px 5px 3px 4px;
  box-shadow:
    0 1px 4px rgba(0, 0, 0, 0.05), 
    0 5px 15px rgba(0, 0, 0, 0.1),
    0 15px 35px rgba(0, 0, 0, 0.2);
  padding: 50px 35px 35px;
  transform: rotate(-1deg);
}

.event-detail-modal.paper-strip::before,
.event-detail-modal.paper-strip::after {
  content: '';
  position: absolute;
  top: -15px;
  width: 110px;
  height: 35px;
  background-color: rgba(255, 255, 255, 0.35);
  background-image: url('https://www.transparenttextures.com/patterns/cream-paper.png');
  backdrop-filter: blur(2px);
  border: none;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  pointer-events: none;
  opacity: 0.95;
  z-index: 10;
}

.event-detail-modal.paper-strip::before {
  left: 18%;
  transform: rotate(-8deg);
}

.event-detail-modal.paper-strip::after {
  right: 16%;
  transform: rotate(7deg);
}

.event-detail-title {
  margin: 0 0 15px;
  color: #5c4b37;
  font-family: 'Cinzel', 'Noto Serif SC', serif;
  font-size: 32px;
  letter-spacing: 0.5px;
  border-bottom: 2px solid rgba(92, 75, 55, 0.15);
  padding-bottom: 12px;
}

.event-detail-location {
  margin: -5px 0 20px;
  color: #8c7356;
  font-size: 14px;
  font-style: italic;
}

.event-detail-paper-body {
  background: transparent;
  border: none;
  padding: 10px 5px;
  box-shadow: none;
}

.event-detail-content {
  white-space: pre-wrap;
  line-height: 1.9;
  font-size: 17px;
  color: #3d342b;
  font-family: 'Noto Serif SC', serif;
  letter-spacing: 0.02em;
}

.event-detail-sign {
  margin-top: 10px;
  text-align: right;
  font-style: italic;
  color: #6e5e4e;
  font-size: 12px;
}

/* ===== 世界大事标题动画 ===== */
.world-event-announcement {
  position: absolute;
  top: 42px;
  left: 50%;
  transform: translateX(-50%);
  width: min(760px, calc(100% - 180px));
  z-index: 70;
  text-align: center;
  cursor: pointer;
  pointer-events: auto;
  perspective: 1000px;
}

.world-event-announcement-inner {
  position: relative;
  padding: 24px 32px;
  color: var(--ink-primary);
  background:
    linear-gradient(135deg, rgba(245, 235, 215, 0.95), rgba(230, 215, 185, 0.95)),
    url("data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100' height='100' filter='url(%23noise)' opacity='0.08'/%3E%3C/svg%3E");
  box-shadow:
    0 10px 30px rgba(0, 0, 0, 0.15),
    inset 0 0 20px rgba(140, 100, 50, 0.1),
    inset 0 0 2px rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(180, 140, 90, 0.3);
  border-radius: 2px 2px 4px 15px / 2px 15px 4px 2px;
  transform-origin: top center;
  animation: worldEventAnnouncementPaperIn 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) both,
             worldEventAnnouncementPaperSway 4s ease-in-out infinite alternate 0.8s;
  transition: transform 0.2s ease, filter 0.2s ease;
}

.world-event-announcement-inner:hover {
  filter: brightness(1.05);
}

.world-event-announcement-inner.is-dismissing {
  animation: worldEventAnnouncementPaperOut 0.6s cubic-bezier(0.36, 0, 0.66, -0.56) both;
}

/* 破旧纸张边缘效果 */
.world-event-announcement-inner::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background:
    linear-gradient(90deg, transparent 0%, rgba(140, 100, 50, 0.05) 5%, transparent 10%),
    linear-gradient(90deg, transparent 90%, rgba(140, 100, 50, 0.05) 95%, transparent 100%);
  pointer-events: none;
  z-index: 1;
}

.world-event-announcement-pin {
  position: absolute;
  top: -8px;
  left: 50%;
  transform: translateX(-50%);
  width: 14px;
  height: 14px;
  background: radial-gradient(circle at 30% 30%, #e8d0a0, #b08d55 60%, #5a4220);
  border-radius: 50%;
  box-shadow:
    0 3px 5px rgba(0,0,0,0.3),
    inset 0 -2px 4px rgba(0,0,0,0.4),
    inset 0 2px 4px rgba(255,255,255,0.6);
  z-index: 2;
}

.world-event-announcement-pin::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  width: 2px;
  height: 6px;
  background: #5a4220;
  box-shadow: -1px 1px 2px rgba(0,0,0,0.2);
  z-index: -1;
}

.world-event-announcement-overline {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-bottom: 12px;
  position: relative;
  z-index: 2;
}

.world-event-announcement-line {
  flex: 0 1 100px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(160, 120, 60, 0.6), transparent);
}

.world-event-announcement-overline-text {
  font-size: 13px;
  letter-spacing: 0.42em;
  color: #8a6a3b;
  text-transform: uppercase;
  font-weight: 600;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.5);
}

.world-event-announcement-headline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  max-width: 100%;
  font-family: 'Cinzel', 'Noto Serif SC', serif;
  font-size: 32px;
  font-weight: 700;
  letter-spacing: 0.03em;
  color: #4a3620;
  text-shadow: 0 1px 1px rgba(255, 255, 255, 0.7);
  position: relative;
  z-index: 2;
}

.world-event-announcement-icon {
  flex-shrink: 0;
  font-size: 26px;
  filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.15));
}

.world-event-announcement-name {
  display: inline-block;
  max-width: min(100%, 560px);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  border-bottom: 2px dashed rgba(160, 120, 60, 0.3);
  padding-bottom: 4px;
}

.world-event-announcement-location {
  margin-top: 16px;
  font-size: 15px;
  letter-spacing: 0.12em;
  color: #6a5232;
  font-weight: 500;
  position: relative;
  z-index: 2;
}

.world-event-announcement-hint {
  margin-top: 12px;
  font-size: 12px;
  color: #a08c70;
  letter-spacing: 0.2em;
  opacity: 0.7;
  animation: hintPulse 2s ease-in-out infinite;
}

@keyframes worldEventAnnouncementPaperIn {
  0% {
    opacity: 0;
    transform: rotateX(60deg) translateY(-50px) scale(0.8);
    filter: brightness(1.5);
  }
  100% {
    opacity: 1;
    transform: rotateX(0deg) translateY(0) scale(1);
    filter: brightness(1);
  }
}

@keyframes worldEventAnnouncementPaperOut {
  0% {
    opacity: 1;
    transform: rotateX(0deg) translateY(0) scale(1);
  }
  100% {
    opacity: 0;
    transform: rotateX(-30deg) translateY(30px) scale(0.9);
  }
}

@keyframes worldEventAnnouncementPaperSway {
  0% { transform: rotateZ(-1deg) rotateX(2deg); }
  100% { transform: rotateZ(1deg) rotateX(-2deg); }
}

@keyframes hintPulse {
  0%, 100% { opacity: 0.4; }
  50% { opacity: 0.9; }
}

/* ===== 剧情推进公告弹窗 ===== */
.story-progress-announcement {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 75;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: min(15vh, 120px);
  cursor: pointer;
  pointer-events: auto;
  perspective: 1200px;
}

.story-progress-announcement-backdrop {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: radial-gradient(ellipse at center top, rgba(0, 0, 0, 0.55), rgba(0, 0, 0, 0.35));
  animation: storyProgressBackdropIn 0.5s ease-out both;
}

.story-progress-announcement-inner {
  position: relative;
  width: min(620px, calc(100% - 48px));
  animation: storyProgressScrollOpen 0.9s cubic-bezier(0.16, 1, 0.3, 1) both;
}

.story-progress-announcement-inner.is-dismissing {
  animation: storyProgressScrollClose 0.7s cubic-bezier(0.55, 0, 1, 0.45) both;
}

/* 卷轴头尾装饰 */
.story-progress-announcement-scroll-cap {
  height: 18px;
  background:
    linear-gradient(180deg,
      #5a4830 0%, #8b7355 20%, #a0896a 40%,
      #c4a97a 50%,
      #a0896a 60%, #8b7355 80%, #5a4830 100%);
  border-radius: 6px;
  box-shadow:
    0 2px 8px rgba(0, 0, 0, 0.4),
    inset 0 1px 0 rgba(255, 255, 255, 0.15),
    inset 0 -1px 0 rgba(0, 0, 0, 0.3);
  position: relative;
  z-index: 3;
}

.story-progress-announcement-scroll-cap.top {
  border-radius: 6px 6px 0 0;
  margin-bottom: -2px;
}

.story-progress-announcement-scroll-cap.bottom {
  border-radius: 0 0 6px 6px;
  margin-top: -2px;
}

/* 卷轴正文区域 */
.story-progress-announcement-body {
  position: relative;
  padding: 32px 36px 28px;
  background:
    linear-gradient(180deg,
      rgba(28, 22, 16, 0.97) 0%,
      rgba(35, 28, 20, 0.98) 50%,
      rgba(28, 22, 16, 0.97) 100%);
  border-left: 2px solid rgba(196, 169, 122, 0.35);
  border-right: 2px solid rgba(196, 169, 122, 0.35);
  box-shadow:
    inset 0 0 40px rgba(0, 0, 0, 0.3),
    inset 0 0 10px rgba(196, 169, 122, 0.05);
  text-align: center;
  color: #e8dcc8;
  animation: storyProgressContentFade 0.6s ease-out 0.4s both;
}

/* 金色发光边框动画 */
.story-progress-announcement-body::before {
  content: '';
  position: absolute;
  top: -1px; left: -1px; right: -1px; bottom: -1px;
  border: 1px solid rgba(196, 169, 122, 0.25);
  animation: storyProgressGlowPulse 3s ease-in-out infinite alternate 1s;
  pointer-events: none;
}

.story-progress-announcement-overline {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-bottom: 18px;
}

.story-progress-announcement-deco-line {
  flex: 0 1 80px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(196, 169, 122, 0.5), transparent);
}

.story-progress-announcement-overline-text {
  font-size: 12px;
  letter-spacing: 0.5em;
  color: rgba(196, 169, 122, 0.7);
  text-transform: uppercase;
  font-weight: 600;
}

.story-progress-announcement-chapter {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  max-width: 100%;
  margin-bottom: 6px;
}

.story-progress-announcement-icon {
  flex-shrink: 0;
  font-size: 28px;
  filter: drop-shadow(0 0 8px rgba(196, 169, 122, 0.4));
  animation: storyProgressIconFloat 3s ease-in-out infinite alternate 1s;
}

.story-progress-announcement-title {
  font-family: 'Cinzel', 'Noto Serif SC', serif;
  font-size: 26px;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: #f0e6d2;
  text-shadow:
    0 0 12px rgba(196, 169, 122, 0.3),
    0 1px 2px rgba(0, 0, 0, 0.5);
  display: inline-block;
  max-width: min(100%, 460px);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.story-progress-announcement-route {
  margin-top: 14px;
  font-size: 14px;
  color: rgba(196, 169, 122, 0.65);
  letter-spacing: 0.08em;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
}

.story-progress-announcement-from {
  opacity: 0.7;
  max-width: 180px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.story-progress-announcement-arrow {
  color: rgba(196, 169, 122, 0.5);
  font-size: 16px;
}

.story-progress-announcement-to {
  color: rgba(240, 230, 210, 0.9);
  font-weight: 600;
  max-width: 180px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.story-progress-announcement-summary {
  margin-top: 16px;
  font-size: 14px;
  line-height: 1.7;
  color: rgba(232, 220, 200, 0.6);
  letter-spacing: 0.04em;
  max-height: 80px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  text-overflow: ellipsis;
}

.story-progress-announcement-hint {
  margin-top: 18px;
  font-size: 11px;
  color: rgba(196, 169, 122, 0.4);
  letter-spacing: 0.25em;
  animation: hintPulse 2s ease-in-out infinite;
}

/* 剧情推进动画关键帧 */
@keyframes storyProgressBackdropIn {
  0% { opacity: 0; }
  100% { opacity: 1; }
}

@keyframes storyProgressBackdropOut {
  0% { opacity: 1; }
  100% { opacity: 0; }
}

@keyframes storyProgressScrollOpen {
  0% {
    opacity: 0;
    transform: scaleY(0.02) scaleX(0.6);
    filter: brightness(2);
  }
  40% {
    opacity: 1;
    transform: scaleY(0.8) scaleX(1.02);
    filter: brightness(1.2);
  }
  70% {
    transform: scaleY(1.05) scaleX(1);
    filter: brightness(1.05);
  }
  100% {
    transform: scaleY(1) scaleX(1);
    filter: brightness(1);
  }
}

@keyframes storyProgressScrollClose {
  0% {
    opacity: 1;
    transform: scaleY(1) scaleX(1);
    filter: brightness(1);
  }
  40% {
    transform: scaleY(0.9) scaleX(1.02);
  }
  100% {
    opacity: 0;
    transform: scaleY(0.02) scaleX(0.5);
    filter: brightness(2);
  }
}

@keyframes storyProgressContentFade {
  0% { opacity: 0; transform: translateY(8px); }
  100% { opacity: 1; transform: translateY(0); }
}

@keyframes storyProgressGlowPulse {
  0% { border-color: rgba(196, 169, 122, 0.15); box-shadow: 0 0 0 rgba(196, 169, 122, 0); }
  100% { border-color: rgba(196, 169, 122, 0.4); box-shadow: 0 0 15px rgba(196, 169, 122, 0.08); }
}

@keyframes storyProgressIconFloat {
  0% { transform: translateY(0) rotate(-3deg); }
  100% { transform: translateY(-4px) rotate(3deg); }
}

/* 移动端适配 */
@media (max-width: 768px) {
  .story-progress-announcement {
    padding-top: min(10vh, 80px);
  }

  .story-progress-announcement-inner {
    width: calc(100% - 24px);
  }

  .story-progress-announcement-body {
    padding: 24px 20px 20px;
  }

  .story-progress-announcement-title {
    font-size: 20px;
  }

  .story-progress-announcement-summary {
    font-size: 13px;
    -webkit-line-clamp: 2;
    max-height: 52px;
  }
}


@keyframes promptFloat {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}

@keyframes avatarGlow {
  0%, 100% { box-shadow: 0 4px 10px rgba(140, 115, 86, 0.15), 0 0 0px rgba(188, 163, 127, 0); }
  50% { box-shadow: 0 4px 15px rgba(140, 115, 86, 0.2), 0 0 12px rgba(188, 163, 127, 0.4); }
}

@keyframes badgePulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(188, 163, 127, 0.3); }
  50% { box-shadow: 0 0 0 4px rgba(188, 163, 127, 0); }
}

@keyframes iconBounce {
  0%, 100% { transform: translateY(0) scale(1); }
  50% { transform: translateY(-1.5px) scale(1.1); }
}

@keyframes borderGlow {
  0%, 100% { border-color: rgba(188, 163, 127, 0.2); }
  50% { border-color: rgba(188, 163, 127, 0.6); }
}

@keyframes buttonShine {
  0%, 70% { transform: rotate(30deg) translateX(-150%); }
  100% { transform: rotate(30deg) translateX(150%); }
}

.npc-interaction-prompt {
  position: absolute;
  top: 54px;
  right: 60px;
  width: min(340px, calc(100% - 40px));
  pointer-events: none;
  z-index: 72;
  perspective: 1000px;
  animation: promptFloat 4s ease-in-out infinite;
}

.npc-interaction-prompt-inner {
  pointer-events: auto;
  position: relative;
  padding: 20px 24px;
  border-radius: 2px 2px 2px 16px; /* 模拟信件折角 */
  background-color: #f7eedf;
  background-image:
    url('https://www.transparenttextures.com/patterns/cream-paper.png'),
    linear-gradient(120deg, rgba(255,255,255,0.7) 0%, rgba(255,255,255,0) 40%, rgba(139,115,85,0.05) 100%);
  box-shadow:
    -5px 15px 25px rgba(45, 31, 26, 0.2),
    0 2px 8px rgba(0, 0, 0, 0.1),
    inset 0 1px 1px rgba(255, 255, 255, 0.9),
    inset 1px 0 1px rgba(255, 255, 255, 0.8),
    inset -1px -1px 2px rgba(139,115,85,0.1);
  color: #4a3a2a;
  transform-origin: top right;
  animation: letterDropIn 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.1) forwards;
  border: 1px solid rgba(188, 163, 127, 0.4);
}

/* 模拟信封折角阴影 */
.npc-interaction-prompt-fold-shadow {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 0;
  height: 0;
  border-style: solid;
  border-width: 16px 0 0 16px;
  border-color: transparent transparent transparent rgba(139,115,85,0.15);
  pointer-events: none;
}

/* 拟真火漆印章 */
.npc-interaction-prompt-wax-seal {
  position: absolute;
  top: -12px;
  right: 30px;
  width: 32px;
  height: 32px;
  background: radial-gradient(circle at 30% 30%, #a83232, #7a1f1f 70%, #4a1010);
  border-radius: 50%;
  box-shadow:
    inset 0 1px 2px rgba(255,255,255,0.2),
    inset 0 -1px 3px rgba(0,0,0,0.4),
    0 2px 4px rgba(0,0,0,0.3);
  opacity: 0.9;
  z-index: 3;
  pointer-events: none;
  transform: rotate(15deg);
}
.npc-interaction-prompt-wax-seal::after {
  content: '✉';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: rgba(255, 220, 150, 0.4);
  font-size: 16px;
  text-shadow: 0 1px 1px rgba(0,0,0,0.6);
}

/* 邮戳印记 */
.npc-interaction-prompt-postmark {
  position: absolute;
  top: 10px;
  right: 15px;
  width: 50px;
  height: 50px;
  border: 2px solid rgba(139, 115, 85, 0.2);
  border-radius: 50%;
  opacity: 0.6;
  pointer-events: none;
  transform: rotate(-10deg);
  z-index: 0;
}
.npc-interaction-prompt-postmark::before {
  content: '';
  position: absolute;
  top: 50%;
  left: -10px;
  right: -10px;
  height: 1px;
  background: rgba(139, 115, 85, 0.2);
}
.npc-interaction-prompt-postmark::after {
  content: '';
  position: absolute;
  top: 50%;
  left: -10px;
  right: -10px;
  height: 1px;
  background: rgba(139, 115, 85, 0.2);
  transform: translateY(4px);
}

.npc-interaction-prompt-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  position: relative;
  z-index: 2;
  gap: 12px;
}

.npc-interaction-prompt-sender-info {
  flex: 1;
  padding-top: 4px;
}

.npc-interaction-prompt-avatar-wrap {
  width: 52px;
  height: 52px;
  flex-shrink: 0;
  border-radius: 2px;
  padding: 3px;
  background: #fff;
  border: 1px solid #dcd3c6;
  box-shadow: 1px 2px 5px rgba(0,0,0,0.1);
  transform: rotate(3deg);
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  position: relative;
}
.npc-interaction-prompt-avatar-wrap::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  border: 1px dashed rgba(188, 163, 127, 0.4);
  margin: 2px;
  pointer-events: none;
}
.npc-interaction-prompt-inner:hover .npc-interaction-prompt-avatar-wrap {
  transform: rotate(0deg) scale(1.05);
}

.npc-interaction-prompt-avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: sepia(0.2) contrast(1.1); /* 微微做旧 */
}

.npc-interaction-prompt-title {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.npc-interaction-prompt-name {
  font-family: 'Cinzel', 'Noto Serif SC', serif;
  font-size: 22px;
  font-weight: 700;
  color: #3b2b1a;
  text-shadow: 1px 1px 0px rgba(255, 255, 255, 0.6);
  letter-spacing: 0.05em;
  border-bottom: 2px solid rgba(188, 163, 127, 0.3);
  padding-bottom: 2px;
}

.npc-interaction-prompt-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #a83232;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.1em;
  font-family: 'Noto Serif SC', serif;
  opacity: 0.8;
}

.npc-interaction-prompt-divider {
  display: none; /* 移除传统分割线 */
}

.npc-interaction-prompt-reason {
  position: relative;
  z-index: 2;
  font-size: 13.5px;
  line-height: 1.6;
  color: #6b5a48;
  font-family: 'Noto Serif SC', serif;
  text-align: justify;
  min-height: 40px;
  padding: 0 4px;
}

.npc-interaction-prompt-actions {
  position: relative;
  z-index: 2;
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.npc-interaction-prompt-btn {
  height: 30px;
  padding: 0 14px;
  border-radius: 15px;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.05em;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: 'Noto Serif SC', serif;
}

.npc-interaction-prompt-btn.secondary {
  background: transparent;
  border: 1px solid rgba(188, 163, 127, 0.4);
  color: #8c6030;
}
.npc-interaction-prompt-btn.secondary:hover {
  background: rgba(188, 163, 127, 0.1);
  color: #4a3320;
  border-color: rgba(188, 163, 127, 0.6);
}

.npc-interaction-prompt-btn.primary {
  background: #a67c52;
  border: 1px solid #8c6030;
  color: #fff8e7;
  box-shadow: 0 2px 6px rgba(166, 124, 82, 0.3);
}
.npc-interaction-prompt-btn.primary:hover {
  background: #8c6030;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(166, 124, 82, 0.4);
}
.npc-interaction-prompt-btn.primary:active {
  transform: translateY(0);
  box-shadow: 0 1px 3px rgba(166, 124, 82, 0.3);
}

@keyframes letterDropIn {
  0% {
    opacity: 0;
    transform: rotateX(45deg) rotateY(-15deg) translateY(-20px) scale(0.9);
  }
  100% {
    opacity: 1;
    transform: rotateX(0) rotateY(0) translateY(0) scale(1);
  }
}

@keyframes worldEventAnnouncementReveal {
  0% {
    opacity: 0;
    transform: translateY(-18px) scale(1.06);
    filter: blur(10px);
  }
  14% {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0);
  }
  78% {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0);
  }
  100% {
    opacity: 0;
    transform: translateY(-24px) scale(0.985);
    filter: blur(8px);
  }
}

@keyframes worldEventAnnouncementGlow {
  0%, 10% {
    opacity: 0;
    transform: scale(0.88);
  }
  20%, 72% {
    opacity: 1;
    transform: scale(1);
  }
  100% {
    opacity: 0;
    transform: scale(1.04);
  }
}

@keyframes worldEventAnnouncementLine {
  0%, 12% {
    opacity: 0;
    transform: scaleX(0.2);
  }
  22%, 76% {
    opacity: 0.9;
    transform: scaleX(1);
  }
  100% {
    opacity: 0;
    transform: scaleX(0.55);
  }
}

@keyframes worldEventAnnouncementOverline {
  0%, 16% {
    opacity: 0;
    transform: translateY(6px);
    letter-spacing: 0.6em;
  }
  26%, 76% {
    opacity: 0.95;
    transform: translateY(0);
    letter-spacing: 0.42em;
  }
  100% {
    opacity: 0;
    transform: translateY(-4px);
    letter-spacing: 0.56em;
  }
}

@keyframes worldEventAnnouncementHeadline {
  0%, 18% {
    opacity: 0;
    transform: translateY(14px) scale(0.96);
    letter-spacing: 0.18em;
  }
  30%, 78% {
    opacity: 1;
    transform: translateY(0) scale(1);
    letter-spacing: 0.03em;
  }
  100% {
    opacity: 0;
    transform: translateY(-8px) scale(0.992);
    letter-spacing: 0.1em;
  }
}

@keyframes worldEventAnnouncementLocation {
  0%, 24% {
    opacity: 0;
    transform: translateY(10px);
  }
  34%, 78% {
    opacity: 0.92;
    transform: translateY(0);
  }
  100% {
    opacity: 0;
    transform: translateY(-4px);
  }
}

@keyframes worldEventAnnouncementSide {
  0%, 18% {
    opacity: 0;
  }
  28%, 76% {
    opacity: 0.72;
  }
  100% {
    opacity: 0;
  }
}

/* ===== 响应式 ===== */
/* 移动端切换按钮 - 纯图标风格 */
.mobile-toggle-btn {
  display: none;
  position: absolute;
  top: 10px;
  width: 34px;
  height: 34px;
  padding: 0;
  border: none;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  z-index: 50;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.18s ease, filter 0.18s ease, opacity 0.18s ease;
  -webkit-tap-highlight-color: transparent;
}

.mobile-toggle-btn::before {
  content: none;
}

.mobile-toggle-btn:hover {
  transform: translateY(-1px) scale(1.04);
  filter: brightness(1.03);
}

.mobile-toggle-btn:active {
  transform: translateY(1px) scale(0.92);
}

.mobile-toggle-icon {
  width: 22px;
  height: 22px;
  object-fit: contain;
  opacity: 0.92;
  filter:
    sepia(0.42)
    saturate(0.78)
    hue-rotate(-6deg)
    brightness(0.9)
    drop-shadow(0 1px 0 rgba(255,255,255,0.42));
  transition:
    transform 0.18s ease,
    filter 0.18s ease,
    opacity 0.18s ease;
}

.mobile-toggle-btn:hover .mobile-toggle-icon {
  transform: scale(1.08);
  opacity: 1;
  filter:
    sepia(0.5)
    saturate(0.92)
    hue-rotate(-8deg)
    brightness(0.84)
    drop-shadow(0 1px 0 rgba(255,255,255,0.5));
}

.mobile-toggle-btn:active .mobile-toggle-icon {
  transform: scale(0.9);
  filter:
    sepia(0.56)
    saturate(0.98)
    hue-rotate(-10deg)
    brightness(0.78)
    drop-shadow(0 1px 0 rgba(255,255,255,0.35));
}

.left-toggle { left: 15px; }
.right-toggle { right: 65px; /* 避开关闭按钮 */ }

.mobile-backdrop {
  display: none;
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.5);
  z-index: 40;
  backdrop-filter: blur(2px);
}

@media (max-width: 1200px) {
  /* 平板模式优化，保持部分布局 */
  .main-layout { gap: 20px; padding: 30px; }
  .left-panel { flex: 0 0 260px; }
  .right-panel { flex: 0 0 280px; }
}

/* 消息样式 */
.message-block {
  margin-bottom: 30px;
  line-height: 1.8;
  position: relative;
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
  touch-action: pan-y;
  /* 手机端启用 content-visibility 跳过离屏消息的渲染，
     桌面端保持关闭以避免上下文菜单 fixed 定位异常 */
  contain: layout style;
}

@media (max-width: 900px) {
  .message-block {
    content-visibility: auto;
    contain-intrinsic-size: auto 120px;
  }
}

/* 允许正文文本被长按选择和复制 */
.message-block .message-content,
.message-block .text-body,
.message-block .user-prefix,
.message-block .plain-text-body,
.message-block .html-content-body,
.message-block .plain-text-body :deep(*),
.message-block .html-content-body :deep(*) {
  -webkit-user-select: text;
  user-select: text;
  -webkit-touch-callout: default;
}

/* 玩家消息样式 - 优化色调 */
.message-block.user {
  background: linear-gradient(to right, var(--msg-user-bg), transparent);
  border: 1px solid rgba(198, 166, 100, 0.3);
  border-left: 3px solid var(--gold-accent);
  border-radius: 2px;
  padding: 4px 12px;
  line-height: 1.5;
  color: var(--ink-primary);
  margin-top: 20px;
  box-shadow: 0 2px 6px rgba(61, 52, 43, 0.05);
  font-family: 'Noto Serif SC', serif;
  font-weight: bold;
}

.message-block.user .message-content {
  display: flex;
  align-items: flex-start;
}

.user-prefix {
  margin-right: 10px;
  color: var(--gold-accent);
  font-weight: bold;
  font-family: monospace;
  font-size: 16px;
  line-height: 1.6;
}

/* AI 消息样式 */
.message-block.assistant {
  color: var(--ink-primary);
  padding-bottom: 30px; /* 为装饰线留出空间 */
}

.load-more-container {
  display: flex;
  justify-content: center;
  margin-bottom: 20px;
  padding-top: 10px;
}

.load-more-btn {
  background: rgba(140, 115, 86, 0.1);
  border: 1px dashed var(--gold-accent);
  color: var(--ink-secondary);
  padding: 5px 15px;
  border-radius: 15px;
  cursor: pointer;
  font-size: 12px;
  font-family: 'Noto Serif SC', serif;
  transition: all 0.3s ease;
}

.load-more-btn:hover {
  background: rgba(198, 166, 100, 0.2);
  color: var(--ink-primary);
}

/* 书写动画 */
.writing-indicator {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
  opacity: 0.8;
}

.writing-feather {
  font-size: 18px;
  color: var(--gold-accent);
  animation: write-move 1s ease-in-out infinite alternate;
  transform-origin: bottom left;
}

.retrieving-icon {
  font-size: 18px;
  color: #64c8ff;
  animation: retrieve-pulse 1.5s ease-in-out infinite alternate;
}

@keyframes retrieve-pulse {
  0% { transform: scale(0.9); opacity: 0.7; }
  100% { transform: scale(1.1); opacity: 1; filter: drop-shadow(0 0 5px rgba(100,200,255,0.8)); }
}

.writing-indicator.retrieving .writing-text {
  color: #64c8ff;
}

.writing-text {
  font-size: 12px;
  color: var(--ink-secondary);
  font-family: 'Cinzel', serif;
  letter-spacing: 2px;
  position: relative;
}

.writing-text::after {
  content: '...';
  position: absolute;
  animation: dots 1.5s steps(4, end) infinite;
  width: 15px;
  display: inline-block;
  overflow: hidden;
  vertical-align: bottom;
}

@keyframes write-move {
  0% { transform: rotate(0deg) translate(0, 0); }
  100% { transform: rotate(-15deg) translate(5px, -2px); }
}

@keyframes dots {
  0%, 20% { content: ''; }
  40% { content: '.'; }
  60% { content: '..'; }
  80%, 100% { content: '...'; }
}

/* AI 消息底部装饰线 */
.message-block.assistant::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 10%;
  right: 10%;
  height: 1px;
  background: linear-gradient(90deg, 
    transparent 0%, 
    rgba(198, 166, 100, 0.4) 50%, 
    transparent 100%
  );
}

/* 装饰线中间的菱形 */
.message-block.assistant::before {
  content: '';
  position: absolute;
  bottom: -3px;
  left: 50%;
  transform: translateX(-50%) rotate(45deg);
  width: 6px;
  height: 6px;
  background: var(--gold-accent);
  opacity: 0.6;
}

/* 上下文菜单 */
.context-menu {
  position: fixed;
  z-index: 1000;
  background: var(--bg-gradient-start);
  border: 1px solid var(--gold-accent);
  border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.5);
  padding: 5px 0;
  min-width: 120px;
}

.menu-item {
  padding: 6px 12px;
  color: var(--ink-primary);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  transition: background 0.2s;
}

.menu-item:hover {
  background: rgba(198, 166, 100, 0.2);
}

.menu-item.delete {
  color: #ff6b6b;
}

/* 编辑弹窗 */
.edit-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  backdrop-filter: blur(2px);
}

.edit-modal {
  background: var(--parchment-bg);
  padding: 20px;
  border: 2px solid var(--border-color);
  border-radius: 8px;
  width: 90%;
  max-width: 500px;
  box-shadow: 0 10px 25px rgba(0,0,0,0.5);
}

.edit-modal h3 {
  margin: 0 0 15px;
  color: var(--ink-primary);
  font-family: 'Cinzel', serif;
}

.edit-modal textarea {
  width: 100%;
  padding: 10px;
  background: rgba(255,255,255,0.5);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  resize: vertical;
  font-family: inherit;
  margin-bottom: 15px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.modal-actions button {
  padding: 6px 15px;
  border: 1px solid var(--border-color);
  background: transparent;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
}

.modal-actions button:hover {
  background: rgba(0,0,0,0.05);
}

.modal-actions button.primary {
  background: var(--gold-accent);
  color: white;
  border-color: var(--gold-accent);
}

.modal-actions button.primary:hover {
  background: #b08d55;
}

.separator-line {
  display: flex;
  align-items: center;
  text-align: center;
  margin: 20px 0;
  color: var(--gold-accent);
}

.separator-line::before,
.separator-line::after {
  content: '';
  flex: 1;
  border-bottom: 1px solid var(--gold-accent);
}

.separator-line span {
  padding: 0 10px;
  font-family: 'Cinzel', serif;
  font-weight: bold;
}

.choice-record {
  color: var(--ink-secondary);
  margin: 5px 0 15px;
  opacity: 0.8;
}

@media (max-width: 900px) {
  /* 移动端隐藏主页面的悬浮书签 */
  /* 移动端保持全屏显示 */
  .parchment-container {
    position: fixed;
    width: 100vw;
    height: 100vh;
    max-width: 100vw;
    max-height: 100vh;
    border-radius: 0;
  }
  
  /* 减小装饰角元素 */
  .ornament-corner {
    width: 30px;
    height: 30px;
    opacity: 0.5;
  }
  
  /* 调整关闭按钮位置，避免太靠边 */
  .close-book-btn {
    top: 8px;
    right: 12px;
    width: 32px;
    height: 32px;
  }
  
  .close-book-btn i {
    font-size: 20px;
  }
  
  /* 调整侧边栏切换按钮 */
  .left-toggle { left: 12px; }
  .right-toggle { right: 58px; }

  .mobile-toggle-btn i {
    font-size: 20px;
  }
  
  .corner-bookmarks {
    display: none !important;
  }

  /* 移动端模式 */
  .main-layout {
    flex-direction: row; 
    padding: 25px 8px 8px; /* 进一步减少padding，为底部按钮留出空间 */
    position: relative;
    overflow: hidden;
    gap: 0;
  }

  /* 调整标题位置 */
  .ornate-header {
    margin-top: 0;
    margin-bottom: 8px;
  }
  
  .main-title {
    font-size: 18px;
  }

  .mobile-toggle-btn {
    display: flex;
  }

  .mobile-backdrop {
    display: block;
  }

  /* 侧边栏改为抽屉式 */
  .left-panel,
  .right-panel {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 280px;
    background: var(--parchment-bg);
    z-index: 45;
    padding: 50px 0 0;
    box-shadow: 0 0 20px rgba(0,0,0,0.3);
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    overflow: hidden;
    border: none;
    display: flex;
    flex-direction: column;
  }

  /* 左侧栏 */
  .left-panel {
    left: 0;
    transform: translateX(-100%);
    border-right: 2px solid var(--border-color);
  }

  /* 右侧栏 */
  .right-panel {
    right: 0;
    transform: translateX(100%);
    border-left: 2px solid var(--border-color);
  }

  /* 内容区域负责滚动 */
  .right-panel .panel-content {
    padding: 0 20px;
    overflow-y: auto;
    overflow-x: hidden;
    flex: 1;
    min-height: 0;
  }

  /* 打开状态 */
  .left-panel.mobile-open {
    transform: translateX(0);
  }

  .right-panel.mobile-open {
    transform: translateX(0);
  }

  /* 中间内容 */
  .center-panel {
    width: 100%;
    border: none;
    padding: 0 5px;
    margin: 0;
  }
  
  /* 减小输入栏的高度 */
  .input-bar-container {
    padding: 4px 0;
  }
  
  .input-wrapper {
    gap: 8px;
    padding: 4px 6px;
    align-items: center;
  }
  
  .story-input {
    min-height: 38px;
    height: 38px;
    padding: 8px 10px;
    font-size: 13px;
    resize: none;
  }
  
  .send-btn {
    width: 40px;
    height: 40px;
    border-radius: 8px;
  }
  
  /* 调整消息间距 */
  .message-block {
    margin-bottom: 20px;
  }
  
  .message-block.user {
    margin-top: 15px;
  }

  .ornament-corner { width: 40px; height: 40px; }
  .parchment-container { width: 100%; height: 100%; border-radius: 0; }
  
  .main-title {
    font-size: 24px;
  }
  
  .close-book-btn {
    top: 10px;
    right: 15px;
  }
}

/* 正文显示样式 - 支持 HTML 渲染 */
.plain-text-body {
  word-break: break-word;
  line-height: 1.8;
}

.plain-text-body :deep(.battle-start-inline) {
  display: inline-grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 12px;
  margin: 18px 0;
  padding: 12px 18px;
  min-width: min(360px, 100%);
  border: 1px solid rgba(173, 128, 58, 0.68);
  background: linear-gradient(135deg, rgba(58, 42, 28, 0.92), rgba(18, 16, 17, 0.9));
  color: #f4d68a;
  font-family: 'Noto Serif SC', serif;
  cursor: pointer;
  box-shadow: 0 10px 24px rgba(50, 32, 14, 0.18), inset 0 0 18px rgba(229, 190, 108, 0.08);
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}

.plain-text-body :deep(.battle-start-inline:hover) {
  transform: translateY(-1px);
  border-color: rgba(244, 214, 138, 0.95);
  box-shadow: 0 14px 30px rgba(50, 32, 14, 0.26), 0 0 18px rgba(229, 190, 108, 0.24);
}

.plain-text-body :deep(.battle-start-inline-icon) {
  color: #f6d47a;
  text-shadow: 0 0 10px rgba(246, 212, 122, 0.65);
}

.plain-text-body :deep(.battle-start-inline-main) {
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: left;
}

.plain-text-body :deep(.battle-start-inline-main strong) {
  font-size: 18px;
  letter-spacing: 1px;
}

.plain-text-body :deep(.battle-start-inline-main small) {
  color: rgba(244, 214, 138, 0.72);
  font-size: 12px;
  line-height: 1.35;
}

.plain-text-body :deep(.battle-start-disabled) {
  display: inline-block;
  margin: 12px 0;
  padding: 8px 12px;
  border: 1px dashed rgba(140, 115, 86, 0.45);
  color: rgba(94, 80, 68, 0.78);
  font-size: 13px;
}

.battle-init-modal {
  position: fixed;
  inset: 0;
  z-index: 10050;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(15, 13, 13, 0.58);
  backdrop-filter: blur(4px);
}

.battle-init-sheet {
  position: relative;
  width: min(560px, 92vw);
  padding: 28px 32px 24px;
  border: 1px solid rgba(205, 166, 91, 0.76);
  background: linear-gradient(145deg, rgba(24, 20, 18, 0.96), rgba(8, 8, 10, 0.96));
  color: #ead6a8;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45), inset 0 0 28px rgba(205, 166, 91, 0.08);
}

.battle-init-close {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 30px;
  height: 30px;
  border: 0;
  background: transparent;
  color: rgba(234, 214, 168, 0.72);
  cursor: pointer;
}

.battle-init-heading {
  text-align: center;
  margin-bottom: 16px;
}

.battle-init-heading span {
  display: block;
  color: rgba(234, 214, 168, 0.66);
  font-size: 12px;
  letter-spacing: 3px;
}

.battle-init-heading h3 {
  margin: 4px 0 0;
  color: #f2d37c;
  font-size: 30px;
  letter-spacing: 2px;
}

.battle-init-copy {
  margin: 0 0 18px;
  color: rgba(234, 214, 168, 0.78);
  font-size: 14px;
  line-height: 1.7;
}

.battle-init-field {
  display: grid;
  gap: 8px;
  margin-bottom: 14px;
  color: #f2d37c;
  font-weight: 700;
}

.battle-init-field select {
  width: 100%;
  height: 42px;
  border: 1px solid rgba(205, 166, 91, 0.72);
  background: rgba(5, 5, 6, 0.86);
  color: #ead6a8;
  padding: 0 12px;
  outline: none;
}

.battle-init-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 32px;
  color: rgba(242, 211, 124, 0.9);
}

.battle-init-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 18px;
}

.battle-init-actions button {
  min-width: 120px;
  height: 38px;
  border: 1px solid rgba(205, 166, 91, 0.62);
  background: rgba(11, 10, 9, 0.82);
  color: #ead6a8;
  cursor: pointer;
}

.battle-init-actions button.primary {
  background: linear-gradient(135deg, rgba(205, 166, 91, 0.34), rgba(87, 58, 28, 0.48));
  color: #f8df96;
}

.battle-fullscreen-layer {
  position: absolute;
  inset: 0;
  z-index: 10040;
  background: #050507;
}

.battle-fullscreen-layer :deep(.battle-system) {
  width: 100%;
  height: 100%;
  min-height: 0;
  border: 0;
}

.battle-layer-minimize {
  position: absolute;
  top: 14px;
  right: 58px;
  z-index: 10042;
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(211, 174, 99, 0.62);
  background: rgba(8, 8, 10, 0.72);
  color: #f4d68a;
  cursor: pointer;
  box-shadow: 0 0 18px rgba(0, 0, 0, 0.34), inset 0 0 12px rgba(211, 174, 99, 0.08);
}

.battle-layer-minimize:hover {
  border-color: rgba(244, 214, 138, 0.96);
  color: #fff0b8;
}

.battle-minimized-return {
  position: absolute;
  right: 24px;
  bottom: 82px;
  z-index: 10030;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border: 1px solid rgba(211, 174, 99, 0.68);
  background: linear-gradient(135deg, rgba(42, 30, 18, 0.96), rgba(10, 9, 9, 0.92));
  color: #f4d68a;
  font-family: 'Noto Serif SC', serif;
  cursor: pointer;
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.34);
}

/* 初始 HTML 内容样式（人生序章等） */
.html-content-body {
  word-break: break-word;
  line-height: 1.8;
}

.plain-text-body :deep(.adventure-text-fragment),
.html-content-body :deep(.adventure-text-fragment) {
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
  margin: 0 0 0.95em;
}

.plain-text-body :deep(.adventure-text-fragment:last-child),
.html-content-body :deep(.adventure-text-fragment:last-child) {
  margin-bottom: 0;
}

.plain-text-body :deep(.text-colorized-fragment),
.html-content-body :deep(.text-colorized-fragment) {
  font-weight: 650;
  text-shadow:
    0 1px 0 rgba(255, 255, 255, 0.42),
    0 0 1px rgba(255, 248, 220, 0.22);
}

.plain-text-body :deep(.story-inline-entity) {
  --story-inline-accent: var(--gold-accent);
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  vertical-align: bottom; /* Better alignment for text wrapping */
  margin: 0 0.15em;
  padding: 0;
  background: transparent;
  border: none;
  box-shadow: none;
  line-height: 1;
  cursor: default;
  text-decoration: none;
}

.plain-text-body :deep(.story-inline-entity:hover .story-inline-entity-icon) {
  transform: translateY(-2px);
  filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.15));
}

.plain-text-body :deep(.story-inline-entity-icon) {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.2em; /* Reduced size slightly to fit better inline */
  height: 2.2em;
  margin-bottom: 0.25em;
  background: transparent; /* Removed black background */
  color: var(--story-inline-accent);
  transition: transform 0.2s cubic-bezier(0.25, 0.8, 0.25, 1), filter 0.2s ease;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.1));
}

.plain-text-body :deep(.story-inline-entity-icon i) {
  font-size: 1.5em; /* Increased slightly to compensate for no background */
  filter: drop-shadow(0 0 2px rgba(255, 255, 255, 0.8)); /* Slight light glow to separate from parchment */
}

.plain-text-body :deep(.story-inline-entity-icon img) {
  width: 100%;
  height: 100%;
  object-fit: contain; /* Prevent cropping since there's no border */
}

.plain-text-body :deep(.story-inline-entity-emoji) {
  font-size: 1.4em;
  line-height: 1;
}

.plain-text-body :deep(.story-inline-entity-label) {
  font-size: 0.7em;
  color: var(--ink-primary);
  font-weight: 600;
  text-align: center;
  white-space: normal;
  max-width: 5em;
  overflow-wrap: break-word;
  word-break: break-all;
  line-height: 1.15;
  letter-spacing: 0.02em;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.5);
}

/* 中等长度名字（视觉宽度 6-8）：缩小字号 */
.plain-text-body :deep(.story-inline-label-md) {
  font-size: 0.6em;
  max-width: 6em;
}

/* 较长名字（视觉宽度 9-12）：进一步缩小 */
.plain-text-body :deep(.story-inline-label-sm) {
  font-size: 0.52em;
  max-width: 7em;
}

/* 超长名字（视觉宽度 > 12）：最小字号 */
.plain-text-body :deep(.story-inline-label-xs) {
  font-size: 0.45em;
  max-width: 8em;
}

/* ===== 暗色主题下内联图标适配 ===== */
.dark-theme .plain-text-body :deep(.story-inline-entity-icon) {
  filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.4));
}

.dark-theme .plain-text-body :deep(.story-inline-entity-icon i) {
  filter: drop-shadow(0 0 4px rgba(212, 168, 83, 0.35));
}

.dark-theme .plain-text-body :deep(.story-inline-entity-icon img) {
  filter: brightness(0.9) drop-shadow(0 0 3px rgba(212, 168, 83, 0.25));
}

.dark-theme .plain-text-body :deep(.story-inline-entity-label) {
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6);
}

.dark-theme .plain-text-body :deep(.story-inline-entity:hover .story-inline-entity-icon) {
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.35));
}

@media (max-width: 900px) {
  .message-block.user {
    box-shadow: none;
    background: rgba(198, 166, 100, 0.08);
  }

  .message-block.assistant::before,
  .message-block.assistant::after {
    content: none;
  }

  .plain-text-body :deep(.text-colorized-fragment),
  .html-content-body :deep(.text-colorized-fragment),
  .plain-text-body :deep(.story-inline-entity-label),
  .dark-theme .plain-text-body :deep(.story-inline-entity-label) {
    text-shadow: none;
  }

  .plain-text-body :deep(.story-inline-entity-icon),
  .plain-text-body :deep(.story-inline-entity-icon i),
  .dark-theme .plain-text-body :deep(.story-inline-entity-icon),
  .dark-theme .plain-text-body :deep(.story-inline-entity-icon i),
  .dark-theme .plain-text-body :deep(.story-inline-entity-icon img) {
    filter: none;
    transition: none;
  }

  .plain-text-body :deep(.story-inline-entity:hover .story-inline-entity-icon),
  .dark-theme .plain-text-body :deep(.story-inline-entity:hover .story-inline-entity-icon) {
    transform: none;
    filter: none;
  }

  .edit-modal-overlay,
  .minimap-zoom-modal-overlay,
  .mobile-backdrop,
  .event-detail-modal-overlay,
  .npc-interaction-prompt,
  .context-menu {
    backdrop-filter: none;
  }

  /* 手机端关闭纸条装饰的 backdrop-filter */
  .event-detail-modal.paper-strip::before,
  .event-detail-modal.paper-strip::after {
    backdrop-filter: none;
  }

  /* 手机端简化肖像图片滤镜 */
  .portrait-image {
    filter: none;
  }
  .dark-theme .portrait-image {
    filter: none;
  }
}

.html-released-body {
  opacity: 0.82;
}

.html-release-placeholder {
  display: inline-block;
  font-size: 12px;
  letter-spacing: 0.2px;
  color: var(--ink-faint);
  border: 1px dashed rgba(140, 115, 86, 0.45);
  padding: 2px 8px;
  border-radius: 12px;
}

.html-release-preview {
  color: var(--ink-secondary);
  font-size: 13px;
  opacity: 0.9;
}

.render-diagnostic {
  margin: 0 0 12px;
  padding: 10px 12px;
  border: 1px solid rgba(207, 70, 73, 0.45);
  border-left: 4px solid var(--red-seal);
  border-radius: 4px;
  background: rgba(207, 70, 73, 0.08);
  color: var(--ink-primary);
  font-size: 13px;
  line-height: 1.6;
}

.render-diagnostic-title {
  font-weight: 700;
  margin-bottom: 4px;
  color: var(--red-seal);
}

.render-diagnostic ul {
  margin: 0;
  padding-left: 18px;
}

.render-diagnostic li {
  margin: 2px 0;
}

/* HTML 内容内部元素样式 */
.plain-text-body :deep(p) {
  margin: 0.5em 0;
}

.plain-text-body :deep(h1),
.plain-text-body :deep(h2),
.plain-text-body :deep(h3),
.plain-text-body :deep(h4),
.plain-text-body :deep(h5),
.plain-text-body :deep(h6) {
  color: var(--ink-primary);
  font-family: 'Cinzel', 'Noto Serif SC', serif;
  margin: 0.8em 0 0.4em;
}

.plain-text-body :deep(h3) {
  font-size: 1.2em;
  border-bottom: 1px solid rgba(140, 115, 86, 0.3);
  padding-bottom: 4px;
}

.plain-text-body :deep(em),
.plain-text-body :deep(i) {
  color: var(--ink-secondary);
  font-style: italic;
}

.plain-text-body :deep(strong),
.plain-text-body :deep(b) {
  color: var(--ink-primary);
  font-weight: 700;
}

.plain-text-body :deep(a) {
  color: var(--gold-accent);
  text-decoration: underline;
  cursor: pointer;
}

.plain-text-body :deep(a:hover) {
  color: #b08d55;
}

.plain-text-body :deep(ul),
.plain-text-body :deep(ol) {
  padding-left: 1.5em;
  margin: 0.5em 0;
}

.plain-text-body :deep(li) {
  margin: 0.3em 0;
}

.plain-text-body :deep(blockquote) {
  border-left: 3px solid var(--gold-accent);
  margin: 0.5em 0;
  padding: 0.3em 1em;
  background: rgba(198, 166, 100, 0.08);
  color: var(--ink-secondary);
  font-style: italic;
}

.plain-text-body :deep(hr) {
  border: none;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--ink-secondary), transparent);
  margin: 1em 0;
  opacity: 0.4;
}

.plain-text-body :deep(table) {
  border-collapse: collapse;
  width: 100%;
  margin: 0.5em 0;
  font-size: 0.9em;
}

.plain-text-body :deep(th),
.plain-text-body :deep(td) {
  border: 1px solid rgba(140, 115, 86, 0.3);
  padding: 4px 8px;
  text-align: left;
}

.plain-text-body :deep(th) {
  background: rgba(198, 166, 100, 0.15);
  font-weight: 700;
}

.plain-text-body :deep(code) {
  background: rgba(0, 0, 0, 0.06);
  padding: 1px 4px;
  border-radius: 3px;
  font-family: monospace;
  font-size: 0.9em;
}

.plain-text-body :deep(del),
.plain-text-body :deep(s) {
  text-decoration: line-through;
  color: var(--ink-faint);
  opacity: 0.75;
}

.plain-text-body :deep(pre) {
  background: rgba(0, 0, 0, 0.06);
  padding: 8px 12px;
  border-radius: 4px;
  overflow-x: auto;
  font-size: 0.85em;
  line-height: 1.4;
}

.plain-text-body :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 4px;
  margin: 0.5em 0;
}

.plain-text-body :deep(.separator-line) {
  display: flex;
  align-items: center;
  text-align: center;
  margin: 20px 0;
  color: var(--gold-accent);
}

.plain-text-body :deep(.separator-line)::before,
.plain-text-body :deep(.separator-line)::after {
  content: '';
  flex: 1;
  border-bottom: 1px solid var(--gold-accent);
}

.plain-text-body :deep(.separator-line span) {
  padding: 0 10px;
  font-family: 'Cinzel', serif;
  font-weight: bold;
}

.plain-text-body :deep(.choice-record) {
  color: var(--ink-secondary);
  margin: 5px 0 15px;
  opacity: 0.8;
}

/* ===== 移动端侧边栏书签 ===== */
.mobile-bookmarks-section {
  display: none;
  flex-direction: column;
  padding: 10px 20px 30px;
  background: var(--parchment-bg);
  flex-shrink: 0;
  position: relative;
  z-index: 10;
}

.mobile-bookmarks-list {
  display: flex;
  justify-content: center;
  gap: 20px;
  padding: 10px 0;
}

.mobile-bookmark-item {
  width: 40px;
  height: 60px;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  /* 默认稍微向下，保持一致性 */
  margin-bottom: -10px;
}

.mobile-bookmark-item.active {
  transform: translateY(-15px);
  margin-bottom: 0;
}

@media (max-width: 900px) {
  .mobile-bookmarks-section {
    display: flex;
  }
}

/* ===== 右下角红色书签 ===== */
.corner-bookmarks {
  position: absolute;
  bottom: 0;
  right: 40px;
  z-index: 100;
  display: flex;
  flex-direction: row;
  align-items: flex-end;
  gap: 12px;
  pointer-events: none;
  padding-bottom: 0;
}

.bookmark-item {
  position: relative;
  width: 36px;
  height: 60px;
  pointer-events: auto;
  cursor: pointer;
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  margin-bottom: -25px; /* 默认隐藏大部分 */
  filter: drop-shadow(0 4px 6px rgba(0,0,0,0.4));
}

/* 复用 bookmark-diamond 类名，但修改为五边形样式 */
.bookmark-diamond {
  width: 100%;
  height: 100%;
  background: linear-gradient(180deg, var(--red-seal) 0%, #8a2c2f 100%);
  /* 五边形：上方三角形，下方矩形 */
  clip-path: polygon(50% 0%, 100% 25%, 100% 100%, 0% 100%, 0% 25%);
  transition: all 0.3s ease;
  position: relative;
}

/* 增加纹理质感 */
.bookmark-diamond::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.1) 50%, transparent 100%);
  opacity: 0.3;
}

/* 缝线装饰 */
.bookmark-diamond::before {
  content: '';
  position: absolute;
  top: 25%;
  left: 4px;
  right: 4px;
  bottom: 4px;
  border: 1px dashed rgba(255, 255, 255, 0.4);
  border-top: none;
}

.bookmark-item:hover {
  transform: translateY(-5px); /* 悬停轻微上浮 */
}

.bookmark-item.active {
  transform: translateY(-20px); /* 选中明显弹出 */
}

.bookmark-item:hover .bookmark-diamond,
.bookmark-item.active .bookmark-diamond {
  background: linear-gradient(180deg, #d65a5d 0%, var(--red-seal) 100%);
}

.bookmark-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 10px;
  color: rgba(255, 255, 255, 0.9);
  font-weight: bold;
  pointer-events: none;
  text-shadow: 0 1px 2px rgba(0,0,0,0.3);
  white-space: nowrap;
}

/* 垂直排列文字 (针对移动端可能的布局调整，这里先通用) */
.bookmark-text.vertical {
  writing-mode: vertical-lr;
}

.character-category-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.character-category-btn {
  appearance: none;
  border: 1px solid rgba(140, 115, 86, 0.35);
  background: rgba(140, 115, 86, 0.08);
  color: var(--ink-secondary);
  font-family: 'Noto Serif SC', serif;
  font-size: 12px;
  padding: 6px 12px;
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.22s ease;
}

.character-category-btn:hover {
  color: var(--ink-primary);
  border-color: rgba(198, 166, 100, 0.8);
  background: rgba(198, 166, 100, 0.14);
}

.character-category-btn.active {
  color: #fff;
  border-color: var(--gold-accent);
  background: linear-gradient(135deg, var(--gold-accent), #b8956a);
  box-shadow: 0 4px 10px rgba(198, 166, 100, 0.24);
}

.dark-theme .character-category-btn {
  background: rgba(255, 255, 255, 0.05);
  border-color: rgba(212, 168, 83, 0.28);
}

.dark-theme .character-category-btn:hover {
  background: rgba(212, 168, 83, 0.16);
}

.dark-theme .character-category-btn.active {
  color: #1a1815;
  background: linear-gradient(135deg, #f0c56b, #d4a853);
}

/* 人物列表样式 */
.character-list-container {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  padding: 4px 5px 16px 0;
  -webkit-overflow-scrolling: touch;
  scroll-behavior: smooth;
}

.character-list-container::-webkit-scrollbar {
  width: 8px;
}

.character-list-container::-webkit-scrollbar-track {
  background: rgba(140, 115, 86, 0.12);
  border-radius: 6px;
}

.character-list-container::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, var(--gold-accent), #b8956a);
  border-radius: 6px;
}

.task-list-mode {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
}

.task-scroll-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-right: 4px;
  touch-action: pan-y;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}

.task-scroll-list::-webkit-scrollbar {
  width: 0;
  height: 0;
}

.quest-swipe-wrapper {
  position: relative;
  overflow: hidden;
  border-radius: 6px;
  flex-shrink: 0;
  margin-bottom: 12px;
  margin-inline: 8px;
}

.quest-scroll-card {
  --quest-accent: #3b6b8c;
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  width: 100%;
  background: transparent;
  padding: 0;
  border: none;
  cursor: pointer;
  transition: transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94), filter 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  box-sizing: border-box;
  user-select: none;
  -webkit-user-select: none;
  touch-action: pan-y;
  will-change: transform;
}

.quest-scroll-card:hover {
  filter: drop-shadow(0 4px 8px rgba(139, 115, 85, 0.2));
}

.quest-scroll-inner {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 52px;
  padding: 10px 16px;
  background: var(--parchment-bg); /* 参考人物列表的底色 */
  border: 1px solid rgba(140, 115, 86, 0.2);
  border-radius: 6px;
  box-shadow: 2px 2px 6px rgba(0,0,0,0.05);
  transition: all 0.3s ease;
  overflow: hidden;
}

.quest-scroll-card:hover .quest-scroll-inner {
  background: var(--parchment-dark); /* 参考人物 hover 底色 */
  border-color: var(--gold-accent);
  box-shadow: 4px 4px 12px rgba(0,0,0,0.1);
}

.quest-scroll-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: var(--quest-accent);
  margin-right: 12px;
  position: relative;
  z-index: 1;
}

.quest-scroll-title {
  margin: 0;
  flex: 1;
  font-family: 'Cinzel', serif;
  font-size: 18px;
  color: #3b6b8c; /* 参考人物列表的颜色 */
  font-weight: 700;
  text-align: left;
  position: relative;
  z-index: 1;
}

.quest-scroll-seal {
  width: 20px;
  height: 20px;
  background: radial-gradient(circle at 35% 35%, #E74C3C, #C0392B 60%, #922B21);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2), inset 0 2px 4px rgba(255,255,255,0.3), inset 0 -2px 4px rgba(0,0,0,0.2);
  position: relative;
  z-index: 1;
  margin-left: 12px;
  flex-shrink: 0;
}

.quest-scroll-seal-inner {
  width: 10px;
  height: 10px;
  border: 1px dotted rgba(255,255,255,0.7);
  border-radius: 50%;
}

.dark-theme .quest-scroll-inner {
  background: var(--dark-panel-bg);
  border-color: rgba(212, 196, 168, 0.2);
  box-shadow: 0 4px 12px rgba(0,0,0,0.3);
}

.dark-theme .quest-scroll-card:hover .quest-scroll-inner {
  background: var(--dark-panel-bg-hover);
  border-color: var(--gold-accent);
}

.dark-theme .quest-scroll-icon {
  color: #74c0fc;
}

.dark-theme .quest-scroll-title {
  color: #74c0fc;
}

.dark-theme .quest-scroll-title {
  color: #E6D5B8;
  text-shadow: 1px 1px 2px rgba(0,0,0,0.8);
}

.dark-theme .quest-scroll-content {
  color: rgba(245, 232, 204, 0.88);
}

.character-card-item {
  position: relative;
  /* 使用不透明背景，确保完全遮住后面的删除按钮 */
  background: var(--parchment-bg);
  border: 1px solid rgba(140, 115, 86, 0.2);
  border-radius: 6px;
  padding: 15px 20px 15px 40px;
  transition: all 0.3s ease;
  box-shadow: 2px 2px 6px rgba(0,0,0,0.05);
  cursor: pointer;
  overflow: hidden;
}

/* 书签孔洞装饰 */
.character-card-item::before {
  content: '';
  position: absolute;
  left: 15px;
  top: 50%;
  transform: translateY(-50%);
  width: 10px;
  height: 10px;
  border: 2px solid rgba(140, 115, 86, 0.5);
  border-radius: 50%;
  background: transparent;
  box-shadow: inset 1px 1px 2px rgba(0,0,0,0.2);
}

.character-swipe-wrapper .character-card-item:hover {
  /* 使用不透明背景，防止后方删除按钮透出 */
  background: var(--parchment-dark);
  border-color: var(--gold-accent);
  box-shadow: 4px 4px 12px rgba(0,0,0,0.1);
}

.character-card-item:hover::before {
  border-color: var(--gold-accent);
}

.char-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  /* 移除底部边框和间距，因为只剩一行内容 */
  margin-bottom: 0;
  border-bottom: none;
  padding-bottom: 0;
}

.char-card-name {
  font-family: 'Cinzel', serif;
  font-size: 18px;
  font-weight: 700;
  color: var(--ink-primary);
  letter-spacing: 0.5px;
}

.char-card-name.female {
  color: #c75c7e; /* Rose for light theme */
}
.char-card-name.male {
  color: #3b6b8c; /* Steel Blue for light theme */
}

.dark-theme .char-card-name.female {
  color: #ff8fab; /* Light Pink for dark theme */
  text-shadow: 0 0 5px rgba(255, 143, 171, 0.3);
}
.dark-theme .char-card-name.male {
  color: #74c0fc; /* Light Blue for dark theme */
  text-shadow: 0 0 5px rgba(116, 192, 252, 0.3);
}

.char-card-race {
  font-size: 12px;
  color: var(--ink-secondary);
  background: rgba(140, 115, 86, 0.15);
  padding: 2px 8px;
  border-radius: 4px;
  font-family: 'Noto Serif SC', serif;
}

.char-card-stats {
  display: flex;
  gap: 15px;
  flex-wrap: wrap;
  font-family: 'Noto Serif SC', serif;
  font-size: 14px;
  color: var(--ink-secondary);
  opacity: 0.9;
}

.empty-tip {
  text-align: center;
  padding: 20px;
  color: var(--ink-faint);
  font-style: italic;
}

/* ===== 滑动删除样式 ===== */
.character-swipe-wrapper {
  position: relative;
  overflow: hidden;
  border-radius: 6px;
  flex-shrink: 0;
}

.character-swipe-wrapper .character-card-item {
  position: relative;
  z-index: 2;
  transition: transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  user-select: none;
  -webkit-user-select: none;
  touch-action: pan-y;
  will-change: transform;
  /* 确保卡片宽度填满容器 */
  box-sizing: border-box;
}

.swipe-delete-btn {
  position: absolute;
  right: 0;
  top: 0;
  bottom: 0;
  width: 80px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  background: linear-gradient(135deg, #c0392b 0%, #a63d40 100%);
  color: #fff;
  cursor: pointer;
  z-index: 1;
  border-radius: 0 6px 6px 0;
  font-family: 'Noto Serif SC', serif;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 1px;
  opacity: 0;
  transform: translateX(12px);
  pointer-events: none;
  transition: opacity 0.18s ease, transform 0.18s ease, background 0.2s ease;
  box-shadow: inset 2px 0 6px rgba(0, 0, 0, 0.15);
}

.character-swipe-wrapper.delete-visible .swipe-delete-btn,
.quest-swipe-wrapper.delete-visible .swipe-delete-btn {
  opacity: 1;
  transform: translateX(0);
  pointer-events: auto;
}

.swipe-delete-btn i {
  font-size: 18px;
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.3));
}

.swipe-delete-btn:hover {
  background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%);
}

.swipe-delete-btn:active {
  background: linear-gradient(135deg, #a93226 0%, #922b21 100%);
}

/* 暗色主题下的删除按钮 */
.dark-theme .swipe-delete-btn {
  background: linear-gradient(135deg, #cf4649 0%, #a63d40 100%);
  box-shadow: inset 2px 0 6px rgba(0, 0, 0, 0.3);
}

.dark-theme .swipe-delete-btn:hover {
  background: linear-gradient(135deg, #e85558 0%, #cf4649 100%);
}

/* ===== 正文生图按钮与图片样式 ===== */
.plain-text-body :deep(.inline-gen-btn) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  margin: 4px 2px;
  background: linear-gradient(135deg, rgba(198, 166, 100, 0.15), rgba(198, 166, 100, 0.08));
  border: 1px solid rgba(198, 166, 100, 0.4);
  border-radius: 6px;
  color: var(--gold-accent);
  font-size: 13px;
  font-family: 'Noto Serif SC', serif;
  cursor: pointer;
  transition: all 0.3s ease;
  vertical-align: middle;
}

.plain-text-body :deep(.inline-gen-btn:hover) {
  background: linear-gradient(135deg, rgba(198, 166, 100, 0.25), rgba(198, 166, 100, 0.15));
  border-color: var(--gold-accent);
  box-shadow: 0 0 10px rgba(198, 166, 100, 0.2);
  transform: translateY(-1px);
}

.plain-text-body :deep(.inline-gen-btn:active) {
  transform: translateY(0);
}

.plain-text-body :deep(.inline-gen-btn.retry) {
  background: linear-gradient(135deg, rgba(166, 61, 64, 0.15), rgba(166, 61, 64, 0.08));
  border-color: rgba(166, 61, 64, 0.4);
  color: var(--red-seal);
  font-size: 12px;
  padding: 4px 10px;
}

.plain-text-body :deep(.inline-gen-btn.retry:hover) {
  background: linear-gradient(135deg, rgba(166, 61, 64, 0.25), rgba(166, 61, 64, 0.15));
  border-color: var(--red-seal);
}

.plain-text-body :deep(.inline-gen-image-container) {
  display: block;
  margin: 12px 0;
  text-align: center;
}

.plain-text-body :deep(.inline-gen-image) {
  max-width: 100%;
  max-height: 500px;
  border-radius: 6px;
  border: 1px solid rgba(140, 115, 86, 0.3);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  cursor: zoom-in;
  transition: transform 0.3s ease;
}

.plain-text-body :deep(.inline-gen-image:hover) {
  transform: scale(1.02);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.25);
}

.plain-text-body :deep(.inline-gen-image-prompt) {
  font-size: 10px;
  color: var(--ink-faint);
  margin-top: 4px;
  font-style: italic;
  opacity: 0.7;
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.plain-text-body :deep(.inline-gen-image-loading) {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  margin: 4px 2px;
  background: rgba(198, 166, 100, 0.08);
  border: 1px dashed rgba(198, 166, 100, 0.3);
  border-radius: 6px;
  color: var(--gold-accent);
  font-size: 13px;
  animation: inlineGenPulse 1.5s ease-in-out infinite;
}

@keyframes inlineGenPulse {
  0%, 100% { opacity: 0.7; }
  50% { opacity: 1; }
}

.plain-text-body :deep(.inline-gen-image-error) {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  margin: 4px 2px;
  background: rgba(166, 61, 64, 0.06);
  border: 1px solid rgba(166, 61, 64, 0.2);
  border-radius: 6px;
  font-size: 12px;
}

.plain-text-body :deep(.inline-gen-error-text) {
  color: var(--red-seal);
}

/* ===== 正文生图操作按钮（放大/重新生成） ===== */
.plain-text-body :deep(.inline-gen-image-actions) {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-top: 6px;
  margin-bottom: 2px;
}

.plain-text-body :deep(.inline-img-action-btn) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid rgba(140, 115, 86, 0.35);
  border-radius: 50%;
  background: linear-gradient(145deg, rgba(243, 229, 206, 0.95), rgba(230, 210, 181, 0.95));
  color: var(--ink-secondary);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.25s ease;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.plain-text-body :deep(.inline-img-action-btn:hover) {
  transform: translateY(-2px);
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.18);
}

.plain-text-body :deep(.inline-img-action-btn:active) {
  transform: translateY(0);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
}

.plain-text-body :deep(.inline-img-action-btn.zoom-btn:hover) {
  color: var(--gold-accent);
  border-color: var(--gold-accent);
  background: linear-gradient(145deg, rgba(198, 166, 100, 0.18), rgba(243, 229, 206, 0.95));
}

.plain-text-body :deep(.inline-img-action-btn.regen-btn:hover) {
  color: var(--red-seal);
  border-color: var(--red-seal);
  background: linear-gradient(145deg, rgba(166, 61, 64, 0.12), rgba(243, 229, 206, 0.95));
}

/* ===== 正文生图放大查看弹窗 ===== */
.inline-image-zoom-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(20, 16, 12, 0.72);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 130;
  backdrop-filter: blur(4px);
}

.inline-image-zoom-modal {
  position: relative;
  max-width: calc(100vw - 40px);
  max-height: calc(100vh - 40px);
}

.inline-image-zoom-close {
  position: absolute;
  top: -14px;
  right: -14px;
  width: 32px;
  height: 32px;
  border: 1px solid rgba(140, 115, 86, 0.5);
  border-radius: 50%;
  background: linear-gradient(145deg, var(--parchment-bg), var(--parchment-dark));
  color: var(--ink-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 14px;
  z-index: 5;
  transition: all 0.25s ease;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
}

.inline-image-zoom-close:hover {
  color: var(--red-seal);
  border-color: var(--red-seal);
  transform: rotate(90deg);
}

.inline-image-zoom-body {
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid rgba(140, 115, 86, 0.4);
  border-radius: 8px;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.15);
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.4);
}

.inline-image-zoom-img {
  max-width: calc(100vw - 60px);
  max-height: calc(100vh - 60px);
  object-fit: contain;
  display: block;
}
</style>
