<template>
  <div class="multiplayer-book-container modern-style" :class="{ 'dark-mode': isDarkMode }">
    <!-- 背景层 -->
    <div class="background-layer">
      <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
      <div class="bg-overlay-light"></div>
    </div>

    <!-- 顶部导航 -->
    <div class="top-nav modern-top-nav">
      <div class="nav-left">
        <button class="modern-action-btn mobile-panel-btn" @click="showLeftPanel = !showLeftPanel" @mouseenter="playHover">
          <i class="fas fa-users"></i> 队伍状态
        </button>
        <button class="modern-action-btn" @click="handleGoHome" @mouseenter="playHover">
          <i class="fas fa-home"></i> 返回大厅
        </button>
      </div>
      <div class="room-info">
        <span class="room-name">{{ room?.name }}</span>
        <span class="room-id">ID: {{ room?.id }}</span>
      </div>
      <div class="nav-right">
        <button class="modern-action-btn" @click="$emit('open-settings')" @mouseenter="playHover">
          <i class="fas fa-cog"></i> 设置
        </button>
        <button class="modern-action-btn mobile-panel-btn" @click="showRightPanel = !showRightPanel" @mouseenter="playHover">
          <i class="fas fa-comments"></i> OOC交流
        </button>
      </div>
    </div>

    <div v-if="hostDisconnectNotice" class="host-disconnect-banner">
      <i class="fas fa-triangle-exclamation"></i>
      <span>房主 <b>{{ hostDisconnectNotice.hostName }}</b> 网络波动，{{ hostDisconnectNotice.countdownText }} 内未恢复将关闭房间。</span>
    </div>

    <div class="main-layout">
      <!-- 移动端侧栏遮罩 -->
      <div
        class="mobile-panel-overlay"
        v-if="showLeftPanel || showRightPanel"
        @click="showLeftPanel = false; showRightPanel = false"
      ></div>

      <!-- 左栏：状态栏 -->
      <div class="side-panel left-panel modern-panel" :class="{ 'mobile-show': showLeftPanel }">
        <h3 class="panel-title modern-title"><i class="fas fa-users"></i> 队伍状态</h3>
        <div class="party-list">
          <div
            v-for="p in partyMembers"
            :key="p.userId"
            class="party-member-card"
            :class="{
              'is-my-turn': turnState.expectedUsers.some(uid => String(uid) === String(p.userId)) || (turnState.expectedUsers.length === 0 && (currentTurnUsers.some(u => String(u.userId) === String(p.userId)) || currentTurnUserId === 'ALL' || currentTurnUserId === 'all')),
              'is-me': String(p.userId) === String(mpStore.myUserId),
              'is-disconnected': !!p.isDisconnected
            }"
            @click="viewCharacter(p)"
            title="点击查看详细人物卡"
          >
            <div class="member-avatar-wrapper">
              <img v-if="getUserCosmetic(p, 'avatar_frame')" :src="getUserCosmetic(p, 'avatar_frame').image_url" class="avatar-frame" />
              <div class="member-avatar" :class="{'has-frame': getUserCosmetic(p, 'avatar_frame')}">
                <img v-if="getUserCosmetic(p, 'avatar')" :src="getUserCosmetic(p, 'avatar').image_url" class="custom-avatar" />
                <img
                  v-else-if="p.portrait"
                  :src="p.portrait"
                  class="member-avatar-image"
                  :alt="`${p.charName || p.username} 头像`"
                />
                <span v-else class="member-avatar-fallback">{{ getAvatarFallbackText(p.charName || p.username) }}</span>
              </div>
            </div>
            <div class="member-info-wrapper">
              <div class="member-header">
                <span class="member-name">{{ p.charName }}</span>
                <span class="member-username">{{ p.username }}</span>
                <span v-if="p.isDisconnected" class="member-disconnect-tag"><i class="fas fa-wifi"></i> 暂离 {{ formatDisconnectCountdown(p.disconnectDeadline) }}</span>
                <span v-if="turnState.submittedUsers.includes(String(p.userId))" class="submitted-check" title="已完成回合操作"><i class="fas fa-check"></i></span>
              </div>
              <div class="member-stats">
                <div class="stat-bar hp-bar">
                  <div class="stat-fill" :style="{ width: `${(p.hp / p.maxHp) * 100}%` }"></div>
                  <span class="stat-text">HP {{ p.hp }}/{{ p.maxHp }}</span>
                </div>
                <div class="stat-bar mp-bar">
                  <div class="stat-fill" :style="{ width: `${(p.mp / p.maxMp) * 100}%` }"></div>
                  <span class="stat-text">MP {{ p.mp }}/{{ p.maxMp }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="my-character-details" v-if="myCharacter">
          <div class="my-char-header">
            <h3 class="panel-title modern-title my-char-title"><i class="fas fa-id-card"></i> 我的角色</h3>
            <button
              class="modern-action-btn my-char-bag-btn"
              type="button"
              title="查看角色变量"
              @click="openMyCharacterVariables"
            >
              <i class="fas fa-briefcase"></i>
            </button>
          </div>
          <div class="my-char-content">
            <div class="detail-row"><strong>姓名:</strong> {{ myCharacter.name }}</div>
            <div class="detail-row"><strong>种族:</strong> {{ myCharacter.race }}</div>
            <div class="detail-row"><strong>职业:</strong> {{ myCharacter.class }}</div>
            
            <div class="detail-section" v-if="myCharacter.customStats?.length">
              <strong>属性:</strong>
              <div class="stat-grid">
                <div v-for="stat in myCharacter.customStats" :key="stat.name" class="stat-item">
                  <span class="stat-name">{{ stat.name }}</span>
                  <span class="stat-val">{{ stat.value }}</span>
                </div>
              </div>
            </div>

            <div class="detail-section" v-if="myCharacter.skills?.length">
              <strong>技能:</strong>
              <div class="skill-list-mini">
                <div
                  v-for="skill in myCharacter.skills"
                  :key="skill.name"
                  class="skill-item-mini"
                  :title="`${skill.description || ''}\n${skill.effect || ''}\n\n点击追加技能名，长按查看详情`"
                  @mousedown="startSkillLongPress(skill)"
                  @mouseup="cancelSkillLongPress"
                  @mouseleave="cancelSkillLongPress"
                  @touchstart.passive="startSkillLongPress(skill)"
                  @touchend="cancelSkillLongPress"
                  @touchcancel="cancelSkillLongPress"
                  @touchmove.passive="cancelSkillLongPress"
                  @click="handleSkillClick(skill)"
                >
                  {{ skill.name }} ({{ skill.cost || '无消耗' }})
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 中栏：主干剧情 (IC) -->
      <div class="center-panel modern-panel">
        <div class="story-history" ref="storyScrollRef">
          <div v-if="storyMessages.length === 0" class="story-empty">
            故事即将开始...
          </div>
          <div
            v-for="msg in storyMessages"
            :key="msg.id"
            class="story-message"
            :class="msg.role"
          >
            <div class="msg-author" v-if="msg.role !== 'system'">
              <span>{{ msg.authorName }}</span>
              <button v-if="mpStore.isHost" class="msg-delete-btn" @click="deleteStoryMessage(msg.id)" title="删除此消息">
                <i class="fas fa-trash-alt"></i>
              </button>
            </div>
            <div class="msg-author dm-author" v-else>
              <span>DM</span>
              <button v-if="mpStore.isHost" class="msg-delete-btn" @click="deleteStoryMessage(msg.id)" title="删除此消息">
                <i class="fas fa-trash-alt"></i>
              </button>
            </div>
            <div class="msg-content">
              <div v-html="renderMarkdown(msg.content)"></div>
              
              <!-- DM 消息设置按钮 -->
              <div v-if="msg.role === 'system' && mpStore.isHost" class="dm-msg-actions">
                <button class="modern-action-btn dm-inline-btn" @click="openDmSettings" title="DM 调试面板">
                  <i class="fas fa-cog"></i> DM设置
                </button>
              </div>
            </div>
          </div>
          <!-- 正在生成动画 -->
          <div v-if="isAiGenerating" class="generating-indicator">
            {{ generatingText }}<span class="dots">...</span>
          </div>
        </div>

        <div class="action-input-area">
          <div v-if="reconnectSelectionRequired" class="reconnect-action-gate-banner">
            <i class="fas fa-user-shield"></i>
            <span>{{ reconnectSelectionMessage }}</span>
            <button class="reconnect-open-settings-btn" type="button" @click="openReconnectCharacterSelection">
              前往角色确认
            </button>
          </div>
          <div class="turn-indicator-row">
            <button v-if="mpStore.isHost" class="modern-action-btn host-btn" @click="forceNextTurn" title="强制切回合">
              <i class="fas fa-step-forward"></i> 强制切回合
            </button>
            <div class="turn-indicator" :class="{ 'my-turn': isMyTurn && !isTurnProcessing }">
              {{ turnIndicatorDisplayText }}
            </div>
            <button v-if="mpStore.isHost" class="modern-action-btn host-btn" @click="hostIntervene" title="DM 插嘴">
              <i class="fas fa-comment-dots"></i> DM 插嘴
            </button>
          </div>
          <div class="input-wrapper">
            <textarea
              v-model="actionInput"
              class="modern-textarea action-textarea"
              :placeholder="actionInputPlaceholder"
              :disabled="isActionInputDisabled"
              @keydown.enter.prevent="submitAction"
            ></textarea>
            <button
              class="modern-action-btn submit-action-btn"
              @click="submitAction"
              :disabled="isActionInputDisabled || !actionInput.trim()"
            >
              <i class="fas fa-paper-plane"></i> 发送
            </button>
          </div>
        </div>
      </div>

      <!-- 右栏：场外交流 & 检定 (OOC) -->
      <div
        class="side-panel right-panel modern-panel"
        :class="{ 'mobile-show': showRightPanel }"
      >

        <div class="ooc-tabs modern-tabs" style="margin-bottom:0; border-bottom: 2px solid #1f2e28; padding: 0;">
          <button class="ooc-settings-btn" @click="showRegexSettings = true" title="房间正则设置" style="border-radius: 0;">
            <i class="fas fa-sliders-h"></i>
          </button>
          <button class="ooc-tab active" style="border-radius: 0; border: none; margin-bottom: 0;">聊天 & 系统</button>
        </div>
        
        <div class="ooc-messages" ref="oocScrollRef">
          <div
            v-for="msg in oocRenderMessages"
            :key="msg.id"
            class="ooc-message"
            :class="[
              msg.type,
              msg.type === 'chat' ? (msg.isMine ? 'from-me' : 'from-other') : 'event-message'
            ]"
          >
            <template v-if="msg.type === 'chat'">
              <div class="ooc-chat-row" :class="msg.isMine ? 'from-me' : 'from-other'">
                <div class="ooc-chat-avatar-wrapper">
                  <img v-if="msg.equippedCosmetics?.avatar_frame" :src="msg.equippedCosmetics.avatar_frame.image_url" class="avatar-frame" />
                  <div class="ooc-chat-avatar" :class="{'has-frame': msg.equippedCosmetics?.avatar_frame}">
                    <img v-if="msg.equippedCosmetics?.avatar" :src="msg.equippedCosmetics.avatar.image_url" class="custom-avatar" />
                    <img
                      v-else-if="msg.avatarUrl"
                      :src="msg.avatarUrl"
                      class="ooc-chat-avatar-image"
                      :alt="`${msg.displayUsername} 头像`"
                    />
                    <span v-else class="ooc-chat-avatar-fallback">{{ msg.avatarFallback }}</span>
                  </div>
                </div>
                <div class="ooc-chat-main">
                  <span class="ooc-author">{{ msg.displayUsername }}</span>
                  <div class="ooc-bubble" :class="{'has-custom-bg': msg.equippedCosmetics?.chat_bubble}">
                    <img v-if="msg.equippedCosmetics?.chat_bubble"
                         :src="msg.equippedCosmetics.chat_bubble.image_url"
                         class="custom-bubble-bg" />
                    <div class="ooc-chat-content-wrapper">
                      <span class="ooc-content">{{ msg.content }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </template>
            <template v-else-if="msg.type === 'system'">
              <span class="system-content"><i class="fas fa-info-circle"></i> {{ msg.content }}</span>
            </template>
            <template v-else-if="msg.type === 'dice'">
              <span class="dice-content"><i class="fas fa-dice"></i> {{ msg.username }} 掷出了 <strong>{{ msg.result }}</strong> (D{{ msg.sides }})</span>
            </template>
          </div>
        </div>

        <div class="ooc-input-area">
          <div class="ooc-chat-box">
            <input
              type="text"
              v-model="oocInput"
              class="modern-input ooc-input"
              placeholder="OOC 场外交流..."
              @keyup.enter="sendOocMessage"
            />
            <button class="modern-action-btn send-ooc-btn" @click="sendOocMessage"><i class="fas fa-paper-plane"></i></button>
          </div>
        </div>
      </div>
    </div>

    <!-- 查看人物详情弹窗 (浅色现代风格) -->
    <Transition name="fade">
      <div v-if="viewingChar" class="modal-overlay" @click="viewingChar = null">
        <div class="modern-char-modal" @click.stop>
          <button class="modern-close-btn" @click="viewingChar = null" title="关闭"><i class="fas fa-times"></i></button>

          <!-- Decorative top borders -->
          <div class="deco-top-left"><div class="sq"></div><div class="sq"></div><div class="sq"></div></div>
          <div class="deco-top-right"></div>

          <div class="modern-modal-layout">
            <!-- Left Panel -->
            <div class="modern-left-panel">
              <div class="modern-header">
                <div class="modern-label">CHARACTER CARD</div>
                <div class="modern-vert-line"></div>
                <div class="modern-race-class">{{ viewingChar.charData.race || 'Unknown' }} | {{ viewingChar.charData.class || 'Unknown' }}</div>
                <div class="modern-title-group">
                  <div class="modern-title-main">CHARACTER</div>
                  <div class="modern-title-sub">DESIGN</div>
                </div>
                <div class="modern-brand">
                  <span class="brand-p1">DATA</span><span class="brand-p2">ARCHIVE</span>
                </div>
              </div>

              <div class="modern-scroll-content">
                <!-- Core Stats -->
                <div class="modern-section">
                  <div class="modern-section-title">
                    CORE STATUS
                    <button class="modern-var-btn" @click="openVariableViewer(viewingChar)">
                      <i class="fas fa-database"></i> 变量
                    </button>
                  </div>
                  <div class="modern-stat-row">
                    <span class="modern-stat-label">HP</span>
                    <span class="modern-stat-line"></span>
                    <span class="modern-stat-val">{{ getCharVar(viewingChar.userId, 'HP') || `${viewingChar.hp}/${viewingChar.maxHp}` }}</span>
                  </div>
                  <div class="modern-stat-row">
                    <span class="modern-stat-label">MP</span>
                    <span class="modern-stat-line"></span>
                    <span class="modern-stat-val">{{ getCharVar(viewingChar.userId, 'MP') || `${viewingChar.mp}/${viewingChar.maxMp}` }}</span>
                  </div>
                </div>

                <!-- Custom Stats -->
                <div class="modern-section" v-if="viewingChar.charData.customStats?.length">
                  <div class="modern-section-title">ATTRIBUTES</div>
                  <div class="modern-attr-grid">
                    <div v-for="stat in viewingChar.charData.customStats" :key="stat.name" class="modern-attr-item">
                      <span class="attr-name">{{ stat.name }}</span>
                      <span class="attr-val">{{ stat.value }}</span>
                    </div>
                  </div>
                </div>

                <!-- Skills -->
                <div class="modern-section" v-if="viewingChar.charData.skills?.length">
                  <div class="modern-section-title">SKILLS & ABILITIES</div>
                  <div class="modern-skill-list">
                    <div v-for="skill in viewingChar.charData.skills" :key="skill.name" class="modern-skill-item">
                      <div class="modern-skill-header">
                        <span class="modern-skill-name">{{ skill.name }}</span>
                        <span class="modern-skill-cost">{{ skill.cost || '无消耗' }}</span>
                      </div>
                      <div class="modern-skill-desc" v-if="skill.description">{{ skill.description }}</div>
                      <div class="modern-skill-effect" v-if="skill.effect">{{ skill.effect }}</div>
                    </div>
                  </div>
                </div>

                <!-- Background -->
                <div class="modern-section" v-if="viewingChar.charData.background">
                  <div class="modern-section-title">BACKGROUND</div>
                  <div class="modern-desc-text">{{ viewingChar.charData.background }}</div>
                </div>

                <!-- Secret -->
                <div class="modern-section" v-if="viewingChar.charData.secret && (String(viewingChar.userId) === String(mpStore.myUserId) || mpStore.isHost)">
                  <div class="modern-section-title" style="color: #e85d75;">
                    <i class="fas fa-lock" style="margin-right: 5px;"></i> SECRET (ONLY YOU & DM)
                  </div>
                  <div class="modern-desc-text" style="border-left-color: #e85d75; color: #a72835;">
                    {{ viewingChar.charData.secret }}
                  </div>
                </div>
              </div>
            </div>

            <!-- Right Panel -->
            <div class="modern-right-panel">
              <div class="modern-name-block">
                <div class="modern-name-bg">{{ viewingChar.username }}</div>
                <div class="modern-name-front">
                  <span class="name-highlight">{{ viewingChar.charName.slice(0, Math.ceil(viewingChar.charName.length/2)) }}</span>
                  <span class="name-dark">{{ viewingChar.charName.slice(Math.ceil(viewingChar.charName.length/2)) }}</span>
                </div>
                <div class="modern-player-name">PLAYER: {{ viewingChar.username }}</div>
              </div>

              <div class="modern-portrait-container">
                <img v-if="detailBackdropPortrait" :src="detailBackdropPortrait" class="modern-portrait" />
                <div v-else class="modern-portrait-placeholder">NO IMAGE</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 查看变量/修改变量弹窗 (浅色现代风格) -->
    <Transition name="fade">
      <div v-if="showVariableViewer" class="modal-overlay" @click="showVariableViewer = false">
        <div class="modern-basic-modal" @click.stop style="max-width: 600px; max-height: 80vh;">
          <button class="modern-close-btn" @click="showVariableViewer = false" title="关闭"><i class="fas fa-times"></i></button>

          <!-- Decorative top borders -->
          <div class="deco-top-left"><div class="sq"></div><div class="sq"></div><div class="sq"></div></div>

          <div class="modern-modal-header">
            <div class="modern-title-group">
              <div class="modern-title-sub">VARIABLE DATA</div>
              <div class="modern-title-main">当前变量记录</div>
            </div>
            <div class="modern-label" style="margin-bottom: 0; margin-top: 10px;">
              PLAYER: {{ viewingVariableChar?.username }}
            </div>
          </div>
          
          <div class="modern-modal-body modern-scroll-content">
            <p class="modern-tip">由 DM 更新或产生的变量数据记录于此。</p>
            
            <div v-if="Object.keys(getCharAllVars(viewingVariableChar?.userId)).length === 0" class="modern-empty-state">
              暂无变量数据
            </div>
            
            <div v-else class="modern-attr-grid" style="grid-template-columns: 1fr;">
              <div v-for="(val, key) in getCharAllVars(viewingVariableChar?.userId)" :key="key" class="modern-attr-item" style="align-items: center; border-bottom: 2px solid #1f2e28; padding: 8px 0;">
                <span class="attr-name" style="width: 120px; color: #1f2e28;">{{ key }}</span>
                <span class="attr-val" style="flex: 1; text-align: left; word-break: break-all;" v-if="!mpStore.isHost">{{ val }}</span>
                <input v-else type="text" v-model="editVarBuffer[key]" class="modern-input" style="flex: 1; margin: 0 10px;" />
                <button v-if="mpStore.isHost" class="modern-action-btn" style="padding: 4px 12px; font-size: 12px;" @click="submitVarEdit(viewingVariableChar.userId, key)">
                  修改
                </button>
              </div>
            </div>

            <!-- 房主新增变量 -->
            <div v-if="mpStore.isHost" style="margin-top: 25px; border-top: 3px solid #1f2e28; padding-top: 20px;">
              <strong style="color: #1f2e28; display: block; margin-bottom: 12px; font-weight: 900; font-size: 14px;">添加新变量</strong>
              <div style="display: flex; gap: 10px;">
                <input type="text" v-model="newVarName" placeholder="变量名称" class="modern-input" style="width: 140px;" />
                <input type="text" v-model="newVarValue" placeholder="变量值" class="modern-input" style="flex: 1;" />
                <button class="modern-action-btn" @click="addNewVariable(viewingVariableChar.userId)">
                  <i class="fas fa-plus"></i> 添加
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 正则设置弹窗 (浅色现代风格) -->
    <Transition name="fade">
      <div v-if="showRegexSettings" class="modal-overlay" @click="showRegexSettings = false">
        <div class="modern-basic-modal" @click.stop style="max-width: 500px; max-height: 70vh;">
          <button class="modern-close-btn" @click="showRegexSettings = false" title="关闭"><i class="fas fa-times"></i></button>
          
          <div class="deco-top-left"><div class="sq"></div><div class="sq"></div><div class="sq"></div></div>
          
          <div class="modern-modal-header">
            <div class="modern-title-group">
              <div class="modern-title-sub">REGEX SETTINGS</div>
              <div class="modern-title-main">房间正则显示设置</div>
            </div>
          </div>
          
          <div class="modern-modal-body modern-scroll-content">
            <p class="modern-tip">这些正则来自于当前跑团剧本，仅影响你本地的消息显示。你可以逐条开启或关闭。</p>
            
            <div v-if="roomRegexScripts.length === 0" class="modern-empty-state">
              当前房间无正则脚本
            </div>
            
            <div v-else style="display: flex; flex-direction: column; gap: 12px;">
              <div v-for="script in roomRegexScripts" :key="script.id" class="modern-list-item">
                <div style="flex: 1; min-width: 0; margin-right: 15px;">
                  <div style="font-weight: 900; color: #1f2e28; margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 14px;">{{ script.scriptName || '未命名正则' }}</div>
                  <div style="font-size: 12px; color: #555; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: bold;">{{ script.findRegex }}</div>
                </div>
                <label class="modern-switch" style="flex-shrink: 0;">
                  <input type="checkbox" :checked="!script.disabled" @change="toggleRegexScript(script.id, $event.target.checked)" />
                  <span class="slider"></span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 退出跑团确认弹窗 -->
    <Transition name="fade">
      <div v-if="showHomeConfirm" class="modal-overlay" @click="showHomeConfirm = false">
        <div class="modern-confirm-modal" @click.stop>
          <div class="deco-top-left"><div class="sq"></div><div class="sq"></div><div class="sq"></div></div>
          
          <div class="confirm-content-wrapper">
            <div class="confirm-icon-wrapper">
              <i class="fas fa-home"></i>
            </div>
            <h3 class="confirm-title">返回大厅</h3>
            <p class="confirm-desc">确定要退出跑团返回大厅吗？</p>
            
            <div class="confirm-actions">
              <button class="modern-action-btn" @click="showHomeConfirm = false">
                <i class="fas fa-times"></i> 取消
              </button>
              <button class="modern-action-btn danger-btn" @click="confirmGoHome">
                <i class="fas fa-sign-out-alt"></i> 确定返回
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- DM 调试面板 (浅色现代风格) -->
    <Transition name="fade">
      <div v-if="showDmSettings" class="modal-overlay" @click="showDmSettings = false">
        <div class="modern-basic-modal" @click.stop style="max-width: 800px; height: 85vh;">
          <button class="modern-close-btn" @click="showDmSettings = false" title="关闭"><i class="fas fa-times"></i></button>
          
          <div class="deco-top-left"><div class="sq"></div><div class="sq"></div><div class="sq"></div></div>
          
          <div class="modern-modal-header" style="margin-bottom: 10px;">
            <div class="modern-title-group" style="margin-bottom: 10px;">
              <div class="modern-title-sub">DM SETTINGS</div>
              <div class="modern-title-main">DM 调试面板</div>
            </div>
          </div>
          
          <div class="modern-tabs">
            <button :class="{active: dmTab === 'memory'}" @click="dmTab = 'memory'">上下文记忆</button>
            <button :class="{active: dmTab === 'prompt'}" @click="dmTab = 'prompt'">DM 提示词</button>
            <button :class="{active: dmTab === 'summary'}" @click="dmTab = 'summary'">本地总结</button>
            <button :class="{active: dmTab === 'last_sent'}" @click="dmTab = 'last_sent'">发送提示词</button>
            <button :class="{active: dmTab === 'last_reply'}" @click="dmTab = 'last_reply'">完整 AI 回复</button>
          </div>
          
          <div class="modern-modal-body modern-scroll-content" style="padding-top: 10px; display: flex; flex-direction: column;">
            <div v-if="dmTab === 'memory'" style="display: flex; flex-direction: column; height: 100%;">
              <p class="modern-tip">这里显示的是当前的剧情记忆链，你可以直接修改它们，修改后会同步给所有人。</p>
              <div class="memory-editor modern-scroll-content">
                <div v-for="(msg, idx) in editingMemory" :key="idx" class="memory-item">
                  <label>{{ msg.role === 'system' ? 'DM' : msg.authorName }}</label>
                  <textarea v-model="msg.content" class="modern-textarea"></textarea>
                </div>
              </div>
            </div>

            <div v-if="dmTab === 'prompt'" style="display: flex; flex-direction: column; height: 100%;">
              <p class="modern-tip">这是生成 DM 回复时注入的核心系统提示词，你可以修改或加上新的规则。</p>
              <textarea v-model="customDmPrompt" class="modern-textarea" style="flex: 1; min-height: 250px;"></textarea>
              <button class="modern-action-btn" @click="resetDmPrompt" style="margin-top: 15px; width: 100%; justify-content: center; padding: 12px;">恢复默认提示词</button>
            </div>

            <div v-if="dmTab === 'summary'" style="display: flex; flex-direction: column; height: 100%;">
              <p class="modern-tip">总结仅保存在房主本地，并作为后续 DM 上下文压缩记忆参与生成，不会同步给玩家。</p>
              <div class="memory-editor modern-scroll-content" style="margin-bottom: 12px;">
                <div class="memory-item">
                  <label>总结提示词</label>
                  <textarea v-model="dmSummaryPrompt" class="modern-textarea" style="min-height: 180px;"></textarea>
                </div>
                <div class="memory-item">
                  <label>当前状态</label>
                  <div class="modern-tip" style="margin: 0;">
                    待纳入新总结的正文条数：{{ pendingDmSummaryMessageCount }} 条；当前本地总结：{{ dmSummaryRecords.length }} 条
                  </div>
                </div>
                <div v-if="dmSummaryRecords.length > 0" class="memory-item">
                  <label>已有本地总结</label>
                  <div class="memory-editor modern-scroll-content" style="max-height: 240px;">
                    <div v-for="record in dmSummaryRecords" :key="record.id" class="memory-item">
                      <label>{{ formatDmSummaryTime(record.createdAt) }} · 覆盖 {{ record.sourceMessageCount || 0 }} 条 · 截止第 {{ record.coveredMessageCount || 0 }} 条</label>
                      <textarea :value="record.content" class="modern-textarea readonly" readonly></textarea>
                    </div>
                  </div>
                </div>
                <div v-else class="modern-empty-state">
                  暂无本地总结，点击下方按钮可把“上次总结后新增的剧情”整理为长期上下文。
                </div>
              </div>
              <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                <button class="modern-action-btn primary" :disabled="isGeneratingDmSummary || pendingDmSummaryMessageCount <= 0" @click="generateLocalDmSummary" style="flex: 1; justify-content: center;">
                  <i class="fas" :class="isGeneratingDmSummary ? 'fa-spinner fa-spin' : 'fa-scroll'"></i>
                  {{ isGeneratingDmSummary ? '总结中...' : '生成本地总结' }}
                </button>
                <button class="modern-action-btn" @click="resetDmSummaryPrompt" style="justify-content: center;">
                  <i class="fas fa-rotate-left"></i> 重置总结提示词
                </button>
                <button class="modern-action-btn" :disabled="dmSummaryRecords.length === 0" @click="clearLocalDmSummaries" style="justify-content: center;">
                  <i class="fas fa-trash"></i> 清空本地总结
                </button>
              </div>
            </div>

            <div v-if="dmTab === 'last_sent'" style="display: flex; flex-direction: column; height: 100%;">
              <p class="modern-tip">这是本轮向大模型实际发送的完整提示词（系统提示词+上下文）。</p>
              <div class="memory-editor modern-scroll-content">
                <div v-for="(msg, idx) in lastSentPrompt" :key="idx" class="memory-item">
                  <label>{{ msg.role }}</label>
                  <textarea :value="msg.content" class="modern-textarea readonly" readonly></textarea>
                </div>
                <div v-if="!lastSentPrompt || lastSentPrompt.length === 0" class="modern-empty-state">
                  暂无记录，请等待下一轮生成。
                </div>
              </div>
            </div>

            <div v-if="dmTab === 'last_reply'" style="display: flex; flex-direction: column; height: 100%;">
              <p class="modern-tip">这是本轮大模型实际返回的完整原始回复（未解析前的 JSON 文本）。</p>
              <textarea :value="lastAiReply" class="modern-textarea readonly" readonly style="flex: 1; min-height: 250px;"></textarea>
              <div v-if="!lastAiReply" class="modern-empty-state">
                暂无记录，请等待下一轮生成。
              </div>
            </div>
          </div>

          <div class="modern-modal-footer">
            <button
              class="modern-action-btn"
              :disabled="isAiGenerating"
              @click="resendLastAction"
              :title="isAiGenerating ? 'DM 正在处理中，请稍候再试' : '删除最后一条 DM 回复，并重新生成'"
            >
              <i class="fas" :class="isAiGenerating ? 'fa-spinner fa-spin' : 'fa-redo'"></i>
              {{ isAiGenerating ? '处理中...' : '重新生成最新回复' }}
            </button>
            <button class="modern-action-btn primary" @click="saveDmSettings">
              <i class="fas fa-save"></i> 保存修改
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useMultiplayerStore } from '../stores/multiplayerStore'
import { soundManager } from '../utils/sound'
import { useDialog } from '../composables/useDialog'
import { useApi } from '../composables/useApi'
import { useAppStore } from '../stores/appStore'
import startBg from '../assets/start_bg.jpg'
import { marked } from 'marked'
import { db } from '../utils/db'

const emit = defineEmits(['go-home', 'open-settings', 'open-room-lobby'])

const mpStore = useMultiplayerStore()
const appStore = useAppStore()
const dialog = useDialog()
const { callAI } = useApi()

const isDarkMode = computed(() => appStore.globalConfig.theme?.adventureTheme === 'dark')

const room = computed(() => mpStore.currentRoom)
const disconnectNowTs = ref(Date.now())
let disconnectTicker = null

const SCENARIO_PLAY_MODE_DEFAULT = 'default_trpg'
const SCENARIO_PLAY_MODE_IMMERSIVE = 'immersive_roleplay'

function normalizeRoomPlayMode(playMode) {
  return playMode === SCENARIO_PLAY_MODE_IMMERSIVE
    ? SCENARIO_PLAY_MODE_IMMERSIVE
    : SCENARIO_PLAY_MODE_DEFAULT
}

function resolveRoomPlayMode(targetRoom = room.value) {
  return normalizeRoomPlayMode(
    targetRoom?.playMode ??
    targetRoom?.scenario?.playMode ??
    targetRoom?.scenarioMeta?.playMode
  )
}

const hostDisconnectNotice = computed(() => {
  const state = mpStore.hostDisconnectState
  if (!room.value || !state) return null
  if (state.roomId && String(state.roomId) !== String(room.value.id)) return null

  const deadline = Number(state.deadline || 0)
  const remainSeconds = deadline ? Math.max(0, Math.ceil((deadline - disconnectNowTs.value) / 1000)) : null

  return {
    ...state,
    remainSeconds,
    countdownText: remainSeconds === null ? '短时间' : `${remainSeconds}s`
  }
})

const reconnectSelectionGate = computed(() => {
  const gate = mpStore.reconnectCharacterSelectionGate
  if (!gate || !room.value?.id) return null
  if (!gate.requiresSelection) return null
  if (String(gate.roomId || '') !== String(room.value.id)) return null
  return gate
})

const reconnectSelectionRequired = computed(() => !!reconnectSelectionGate.value)

const reconnectSelectionMessage = computed(() => {
  if (!reconnectSelectionGate.value) return ''
  return reconnectSelectionGate.value.message || '检测到你刚刚断线重连，请先确认角色后继续。'
})

const RUNTIME_PERSIST_DEBOUNCE_MS = 800
let runtimePersistTimer = null
const hasRoomAiResponse = ref(false)

const DM_WORKER_HEARTBEAT_INTERVAL_MS = 15 * 1000
const DM_WORKER_REGISTER_THROTTLE_MS = 1200
const HOST_ACTION_DEDUP_WINDOW_MS = 12 * 1000
const HOST_ACTION_DEDUP_MAX_TRACK = 200
let dmWorkerHeartbeatTimer = null
let activeDmWorkerRoomId = ''
let activeDmWorkerSocketId = ''
let dmWorkerRegisterSeq = 0
let dmWorkerRegisterInFlight = false
let dmWorkerLastRegisterAt = 0
let dmWorkerLastRegisterRoomId = ''
const hostActionInFlightMap = new Map()
const hostActionHandledAtMap = new Map()

function clearDmWorkerHeartbeatTimer() {
  if (dmWorkerHeartbeatTimer) {
    clearInterval(dmWorkerHeartbeatTimer)
    dmWorkerHeartbeatTimer = null
  }
}

function clearDmWorkerBindingState(options = {}) {
  dmWorkerRegisterSeq += 1
  dmWorkerRegisterInFlight = false
  dmWorkerLastRegisterAt = 0
  dmWorkerLastRegisterRoomId = ''
  activeDmWorkerRoomId = ''
  activeDmWorkerSocketId = ''
  if (options.keepHeartbeat !== true) {
    clearDmWorkerHeartbeatTimer()
  }
}

function sendDmWorkerHeartbeat(roomId = activeDmWorkerRoomId) {
  const safeRoomId = String(roomId || '').trim()
  if (!safeRoomId || !mpStore.socket || !mpStore.connected || !mpStore.isHost) return

  const currentRoomId = String(room.value?.id || '').trim()
  if (!currentRoomId || currentRoomId !== safeRoomId) return
  mpStore.socket.emit('host_dm_worker_heartbeat', { roomId: safeRoomId })
}

function startDmWorkerHeartbeat(roomId) {
  const safeRoomId = String(roomId || '').trim()
  clearDmWorkerHeartbeatTimer()
  if (!safeRoomId || !mpStore.socket) return

  dmWorkerHeartbeatTimer = setInterval(() => {
    sendDmWorkerHeartbeat(safeRoomId)
  }, DM_WORKER_HEARTBEAT_INTERVAL_MS)
}

function unregisterDmWorker(roomId = activeDmWorkerRoomId, reason = 'unknown') {
  const safeRoomId = String(roomId || '').trim()
  const safeReason = String(reason || '').trim()
  clearDmWorkerBindingState()

  if (safeRoomId && mpStore.socket && mpStore.connected) {
    mpStore.socket.emit('host_unregister_dm_worker', { roomId: safeRoomId }, (ack = {}) => {
      if (ack?.success === false) {
        const ackMessage = String(ack?.message || '').trim()
        const expectedReason = (
          safeReason === 'component_unmounted' ||
          safeReason.endsWith(':inactive') ||
          safeReason.endsWith(':no_room') ||
          safeReason.endsWith(':switch_room')
        )
        const expectedAck = /房间不存在|未鉴权用户|仅房主可注销/.test(ackMessage)

        if (!(expectedReason || expectedAck || !mpStore.connected)) {
          console.warn('[MultiplayerBook] 注销 DM Worker 失败', { roomId: safeRoomId, reason: safeReason, ack })
        }
      }
    })
  }
}

function registerDmWorker(reason = 'sync') {
  if (!mpStore.socket || !mpStore.connected || !mpStore.isHost) {
    unregisterDmWorker(activeDmWorkerRoomId, `${reason}:inactive`)
    return
  }

  const targetRoomId = String(room.value?.id || '').trim()
  if (!targetRoomId) {
    unregisterDmWorker(activeDmWorkerRoomId, `${reason}:no_room`)
    return
  }

  const currentSocketId = String(mpStore.socket.id || '').trim()
  if (!currentSocketId) return

  if (activeDmWorkerRoomId === targetRoomId && activeDmWorkerSocketId === currentSocketId) {
    startDmWorkerHeartbeat(targetRoomId)
    sendDmWorkerHeartbeat(targetRoomId)
    return
  }

  const now = Date.now()
  if (dmWorkerRegisterInFlight && dmWorkerLastRegisterRoomId === targetRoomId) {
    return
  }
  if (
    dmWorkerLastRegisterRoomId === targetRoomId &&
    (now - dmWorkerLastRegisterAt) < DM_WORKER_REGISTER_THROTTLE_MS
  ) {
    return
  }

  if (activeDmWorkerRoomId && activeDmWorkerRoomId !== targetRoomId) {
    unregisterDmWorker(activeDmWorkerRoomId, `${reason}:switch_room`)
  }

  const registerSeq = ++dmWorkerRegisterSeq
  dmWorkerRegisterInFlight = true
  dmWorkerLastRegisterAt = now
  dmWorkerLastRegisterRoomId = targetRoomId

  const inflightGuardTimer = setTimeout(() => {
    if (registerSeq !== dmWorkerRegisterSeq) return
    dmWorkerRegisterInFlight = false
  }, 5000)

  mpStore.socket.emit('host_register_dm_worker', { roomId: targetRoomId }, (ack = {}) => {
    clearTimeout(inflightGuardTimer)
    if (registerSeq !== dmWorkerRegisterSeq) return
    dmWorkerRegisterInFlight = false

    if (!ack?.success) {
      console.warn('[MultiplayerBook] 注册 DM Worker 失败', { roomId: targetRoomId, reason, ack })
      clearDmWorkerBindingState()
      return
    }

    activeDmWorkerRoomId = targetRoomId
    activeDmWorkerSocketId = currentSocketId
    startDmWorkerHeartbeat(targetRoomId)
    sendDmWorkerHeartbeat(targetRoomId)
  })
}

function syncDmWorkerBinding(reason = 'sync') {
  if (!mpStore.isHost || !mpStore.connected || !mpStore.socket) {
    if (activeDmWorkerRoomId) {
      unregisterDmWorker(activeDmWorkerRoomId, `${reason}:inactive`)
    } else {
      clearDmWorkerHeartbeatTimer()
    }
    return
  }

  registerDmWorker(reason)
}

function deepClone(value, fallback = null) {
  if (value === undefined) return fallback
  try {
    return JSON.parse(JSON.stringify(value))
  } catch (error) {
    console.warn('[MultiplayerBook] 深拷贝失败，已回退默认值', error)
    return fallback
  }
}

function isHistoricalRoomScenario(targetRoom = room.value) {
  const scenario = targetRoom?.scenario
  if (!scenario || typeof scenario !== 'object') return false
  if (scenario.isHistorical === true) return true
  const scenarioId = String(scenario.id || targetRoom?.scenarioId || '')
  return scenarioId.startsWith('history_')
}

function isAiSystemMessage(msg) {
  if (!msg || typeof msg !== 'object') return false
  if (String(msg.role || '').toLowerCase() !== 'system') return false

  const source = String(msg.source || '').trim().toLowerCase()
  if (source === 'ai') return true
  if (source === 'host_intervene') return false

  // 兼容旧数据：历史消息没有 source 字段时，默认按 AI 系统消息处理
  const authorId = String(msg.authorId || '').trim().toLowerCase()
  return !source && authorId === 'dm'
}

function refreshAiResponseGate(messages = storyMessages.value) {
  hasRoomAiResponse.value = Array.isArray(messages) && messages.some(isAiSystemMessage)
}

function extractScenarioDiceType(rawScenario = {}) {
  if (rawScenario?.diceType !== undefined) {
    const directDiceType = Number(rawScenario.diceType)
    if (!isNaN(directDiceType)) return directDiceType
  }

  const diceRules = String(rawScenario?.diceRules || '').toUpperCase()
  if (diceRules.includes('D0') || diceRules.includes('无骰子') || diceRules.includes('NONE')) return 0
  if (diceRules.includes('D100') || diceRules.includes('COC')) return 100
  if (diceRules.includes('D6')) return 6
  return 20
}

function formatHistoryScenarioName(sourceScenario, roomName = '') {
  const sourceName = sourceScenario?.name || ''
  const roomLabel = roomName || '联机跑团'
  return sourceName ? `${sourceName}（历史剧本）` : `${roomLabel}（历史剧本）`
}

function shouldStripHistoricalPersistPortrait(portraitValue = '') {
  const safePortrait = String(portraitValue || '').trim()
  if (!safePortrait) return false

  const normalizedPortrait = safePortrait.toLowerCase()
  if (normalizedPortrait.startsWith('blob:') || normalizedPortrait.startsWith('data:')) {
    return true
  }

  if (normalizedPortrait.includes('/uploads/multiplayer-avatars/')) {
    return true
  }

  return false
}

function sanitizeHistoricalScenarioForPersist(rawScenario = null) {
  if (!rawScenario || typeof rawScenario !== 'object') return rawScenario

  const safeScenario = deepClone(rawScenario, {})
  if (!safeScenario || typeof safeScenario !== 'object') return rawScenario

  if (!Array.isArray(safeScenario.pregenCharacters)) return safeScenario

  safeScenario.pregenCharacters = safeScenario.pregenCharacters.map((char) => {
    if (!char || typeof char !== 'object') return char
    const nextChar = { ...char }
    const portraitValue = String(nextChar.portrait || '').trim()
    nextChar.portrait = shouldStripHistoricalPersistPortrait(portraitValue) ? '' : portraitValue
    return nextChar
  })

  return safeScenario
}

function buildLazyHistoricalScenario(targetRoom, runtimeState) {
  const sourceScenario = targetRoom?.scenario && typeof targetRoom.scenario === 'object'
    ? deepClone(targetRoom.scenario, {})
    : null

  const roomLabel = targetRoom?.name || '联机跑团'
  const sourceDiceType = extractScenarioDiceType(sourceScenario || {})
  const sourcePregenCharacters = Array.isArray(sourceScenario?.pregenCharacters)
    ? deepClone(sourceScenario.pregenCharacters, [])
    : []
  const sourceClues = Array.isArray(sourceScenario?.clues)
    ? deepClone(sourceScenario.clues, [])
    : []
  const playerCount = Number(sourceScenario?.playerCount || targetRoom?.maxPlayers || sourcePregenCharacters.length || 4) || 4
  const inferredHistoryMode = sourcePregenCharacters.length > 0 ? 'scripted' : 'free'

  return {
    ...(sourceScenario || {}),
    id: `history_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name: formatHistoryScenarioName(sourceScenario, roomLabel),
    playerCount,
    diceType: sourceDiceType,
    diceRules: sourceScenario?.diceRules || `D${sourceDiceType}`,
    background: sourceScenario?.background || '自由跑团历史记录：会实时保存剧情与角色变量，供后续续跑。',
    specialRules: sourceScenario?.specialRules || '',
    clues: inferredHistoryMode === 'scripted' ? sourceClues : [],
    pregenCharacters: inferredHistoryMode === 'scripted' ? sourcePregenCharacters : [],
    isHistorical: true,
    historyTag: sourceScenario?.historyTag || '历史剧本',
    historyMode: sourceScenario?.historyMode || inferredHistoryMode,
    sourceScenarioId: sourceScenario?.isHistorical ? (sourceScenario?.sourceScenarioId || null) : (sourceScenario?.id || null),
    sourceScenarioName: sourceScenario?.isHistorical ? (sourceScenario?.sourceScenarioName || null) : (sourceScenario?.name || null),
    runtimeState: deepClone(runtimeState, {}),
    updatedAt: Date.now()
  }
}

function normalizeIdentityToken(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]/g, '')
}

function extractDigitToken(value) {
  return String(value ?? '').replace(/\D+/g, '')
}

function getRoomPlayerVariablesObj(targetRoom = room.value) {
  if (!targetRoom) return {}
  const playerVars = targetRoom.playerVariables
  const legacyVars = targetRoom.variables

  if (playerVars && Object.keys(playerVars).length > 0) return playerVars
  if (legacyVars && Object.keys(legacyVars).length > 0) return legacyVars
  return playerVars || legacyVars || {}
}

function getRoomCharacterVariablesObj(targetRoom = room.value) {
  if (!targetRoom) return {}
  const direct = targetRoom.characterVariables
  if (direct && typeof direct === 'object' && Object.keys(direct).length > 0) return direct

  const fromScenarioRuntime = targetRoom.scenario?.runtimeState?.characterVariables
  if (fromScenarioRuntime && typeof fromScenarioRuntime === 'object') return fromScenarioRuntime

  return {}
}

function getRoomVariablesObj(targetRoom = room.value) {
  return getRoomPlayerVariablesObj(targetRoom)
}

function resolveRoomPlayer(targetRoom, identifier) {
  if (!targetRoom || !Array.isArray(targetRoom.players)) return null

  const raw = String(identifier ?? '').trim()
  if (!raw) return null

  const exactById = targetRoom.players.find(p => String(p.userId) === raw)
  if (exactById) return exactById

  const lowerRaw = raw.toLowerCase()
  const exactByName = targetRoom.players.find(p => String(p.username || '').toLowerCase() === lowerRaw)
  if (exactByName) return exactByName

  const normalizedRaw = normalizeIdentityToken(raw)
  const rawDigits = extractDigitToken(raw)

  return targetRoom.players.find((p) => {
    const uid = String(p.userId ?? '')
    const uname = String(p.username ?? '')
    const normalizedUid = normalizeIdentityToken(uid)
    const normalizedUname = normalizeIdentityToken(uname)

    if (normalizedRaw && (normalizedRaw === normalizedUid || normalizedRaw === normalizedUname)) {
      return true
    }

    if (normalizedRaw && normalizedRaw.length >= 4 && (
      normalizedRaw.includes(normalizedUid) ||
      normalizedRaw.includes(normalizedUname) ||
      normalizedUid.includes(normalizedRaw) ||
      normalizedUname.includes(normalizedRaw)
    )) {
      return true
    }

    if (rawDigits) {
      const uidDigits = extractDigitToken(uid)
      const unameDigits = extractDigitToken(uname)
      if ((uidDigits && uidDigits === rawDigits) || (unameDigits && unameDigits === rawDigits)) {
        return true
      }
    }

    return false
  }) || null
}

function resolveRoomUserId(targetRoom, identifier) {
  const player = resolveRoomPlayer(targetRoom, identifier)
  return player ? String(player.userId) : null
}

function findSelectedCharacterId(targetRoom, userId, username = '') {
  if (!targetRoom || !targetRoom.characterSelections || typeof targetRoom.characterSelections !== 'object') return null

  const selections = targetRoom.characterSelections
  const resolvedUserId = resolveRoomUserId(targetRoom, userId) || String(userId ?? '').trim()
  if (resolvedUserId && selections[resolvedUserId]) return selections[resolvedUserId]

  const resolvedPlayer = resolveRoomPlayer(targetRoom, userId) || resolveRoomPlayer(targetRoom, username)
  const normalizedCandidates = [
    normalizeIdentityToken(resolvedUserId),
    normalizeIdentityToken(username),
    normalizeIdentityToken(resolvedPlayer?.username || '')
  ].filter(Boolean)

  for (const [selectionKey, charId] of Object.entries(selections)) {
    if (!charId) continue
    const normalizedKey = normalizeIdentityToken(selectionKey)
    if (normalizedCandidates.includes(normalizedKey)) return charId
  }

  return null
}

function resolveVariableOwnerKey(variablesObj, targetRoom, userId, username = '') {
  if (!variablesObj || typeof variablesObj !== 'object') return null
  const keys = Object.keys(variablesObj)
  if (keys.length === 0) return null

  const candidateSet = new Set()
  const addCandidate = (value) => {
    const str = String(value ?? '').trim()
    if (str) candidateSet.add(str)
  }

  addCandidate(userId)
  addCandidate(username)

  const resolvedPlayer = resolveRoomPlayer(targetRoom, userId) || resolveRoomPlayer(targetRoom, username)
  if (resolvedPlayer) {
    addCandidate(resolvedPlayer.userId)
    addCandidate(resolvedPlayer.username)
  }

  // 1) 先匹配完全一致 key
  for (const candidate of candidateSet) {
    if (Object.prototype.hasOwnProperty.call(variablesObj, candidate)) {
      return candidate
    }
  }

  // 2) 再做大小写不敏感匹配
  const lowerKeyMap = new Map(keys.map(k => [String(k).toLowerCase(), k]))
  for (const candidate of candidateSet) {
    const hit = lowerKeyMap.get(String(candidate).toLowerCase())
    if (hit !== undefined) return hit
  }

  // 3) 最后做归一化/数字别名匹配
  const normalizedCandidates = Array.from(candidateSet).map(normalizeIdentityToken).filter(Boolean)
  const digitCandidates = Array.from(candidateSet).map(extractDigitToken).filter(Boolean)

  for (const key of keys) {
    const normalizedKey = normalizeIdentityToken(key)
    if (normalizedKey && normalizedCandidates.some(n =>
      n === normalizedKey || (n.length >= 4 && (n.includes(normalizedKey) || normalizedKey.includes(n)))
    )) {
      return key
    }

    const digitKey = extractDigitToken(key)
    if (digitKey && digitCandidates.some(d => d === digitKey)) {
      return key
    }
  }

  return null
}

function getCharAllVarsFromRoom(targetRoom, userId, username = '') {
  const playerVariablesObj = getRoomPlayerVariablesObj(targetRoom)
  const ownerKey = resolveVariableOwnerKey(playerVariablesObj, targetRoom, userId, username)
  if (ownerKey) {
    const vars = playerVariablesObj[ownerKey]
    if (vars && typeof vars === 'object') return vars
  }

  const selectedCharId = findSelectedCharacterId(targetRoom, userId, username)
  if (!selectedCharId) return {}

  const characterVariablesObj = getRoomCharacterVariablesObj(targetRoom)
  const charVars = characterVariablesObj[selectedCharId]
  return charVars && typeof charVars === 'object' ? charVars : {}
}

function getCharAllVars(userId, username = '') {
  return getCharAllVarsFromRoom(room.value, userId, username)
}

function resolvePartyMemberByIdentifier(identifier) {
  const roomPlayer = resolveRoomPlayer(room.value, identifier)
  if (!roomPlayer) return null
  return partyMembers.value.find(p => String(p.userId) === String(roomPlayer.userId)) || null
}

function applyLocalVariableChange(userId, varName, newValue) {
  if (!room.value) return
  const normalizedVarName = String(varName ?? '').trim()
  if (!normalizedVarName) return

  if (!room.value.playerVariables || typeof room.value.playerVariables !== 'object') {
    room.value.playerVariables = {}
  }

  const resolvedUserId = resolveRoomUserId(room.value, userId) || String(userId ?? '').trim()
  if (!resolvedUserId) return

  if (!room.value.playerVariables[resolvedUserId] || typeof room.value.playerVariables[resolvedUserId] !== 'object') {
    room.value.playerVariables[resolvedUserId] = {}
  }

  room.value.playerVariables[resolvedUserId][normalizedVarName] = newValue

  const selectedCharId = findSelectedCharacterId(room.value, resolvedUserId)
  if (selectedCharId) {
    if (!room.value.characterVariables || typeof room.value.characterVariables !== 'object') {
      room.value.characterVariables = {}
    }
    if (!room.value.characterVariables[selectedCharId] || typeof room.value.characterVariables[selectedCharId] !== 'object') {
      room.value.characterVariables[selectedCharId] = {}
    }
    room.value.characterVariables[selectedCharId][normalizedVarName] = newValue
  }
}

function formatDisconnectCountdown(deadline) {
  const safeDeadline = Number(deadline || 0)
  if (!safeDeadline) return '重连中'
  const remainSeconds = Math.max(0, Math.ceil((safeDeadline - disconnectNowTs.value) / 1000))
  return `${remainSeconds}s`
}

function handleRoomRejoinSuccessEvent(event) {
  const message = String(event?.detail || '网络已恢复，已自动回到原房间。')
  if (typeof dialog?.toast === 'function') {
    dialog.toast(message)
  }
}

const showLeftPanel = ref(false)
const showRightPanel = ref(false)
const showHomeConfirm = ref(false)

// ================= 状态栏数据 =================
const partyMembers = computed(() => {
  if (!room.value || !room.value.players) return []
  return room.value.players.map(p => {
    const charId = findSelectedCharacterId(room.value, p.userId, p.username)
    const charData = room.value.scenario?.pregenCharacters?.find(c => c.id === charId) || {}
    
    const allVars = getCharAllVars(p.userId, p.username)
    const hpStr = allVars['HP'] || `${charData.hp || 10}/${charData.maxHp || 10}`
    const mpStr = allVars['MP'] || `${charData.mp || 10}/${charData.maxMp || 10}`
    
    let hp = charData.hp || 10, maxHp = charData.maxHp || 10
    if (typeof hpStr === 'string' && hpStr.includes('/')) {
      [hp, maxHp] = hpStr.split('/').map(Number)
    } else if (!isNaN(Number(hpStr))) {
      hp = Number(hpStr)
    }

    let mp = charData.mp || 10, maxMp = charData.maxMp || 10
    if (typeof mpStr === 'string' && mpStr.includes('/')) {
      [mp, maxMp] = mpStr.split('/').map(Number)
    } else if (!isNaN(Number(mpStr))) {
      mp = Number(mpStr)
    }

    return {
      userId: p.userId,
      username: p.username,
      charId: charId,
      charName: charData.name || (charId ? '角色同步中' : '未选择角色'),
      portrait: charData.portrait || p.portrait || null,
      charData: charData,
      hp: hp || 0,
      maxHp: maxHp || 1,
      mp: mp || 0,
      maxMp: maxMp || 1,
      isDisconnected: !!p.isDisconnected,
      disconnectDeadline: p.disconnectDeadline || null,
      equipped_cosmetics: p.equipped_cosmetics || []
    }
  })
})

const viewingChar = ref(null)

const detailBackdropPortrait = computed(() => {
  return String(viewingChar.value?.portrait || '').trim() || ''
})

function viewCharacter(p) {
  viewingChar.value = p
  soundManager.playClick()
  nextTick(() => {
    const el = document.querySelector('.modern-scroll-content')
    if (el) el.scrollTop = 0
    const layout = document.querySelector('.modern-modal-layout')
    if (layout) layout.scrollTop = 0
  })
}

const myCharacter = computed(() => {
  if (!room.value) return null
  const charId = findSelectedCharacterId(room.value, mpStore.myUserId, mpStore.myUsername)
  if (!charId) return null
  return room.value.scenario?.pregenCharacters?.find(c => c.id === charId) || null
})

function getAvatarFallbackText(name = '') {
  const safeName = String(name || '').trim()
  if (!safeName) return '？'
  const normalized = safeName.replace(/[\[\]【】]/g, '')
  const first = normalized.charAt(0)
  if (!first) return '？'
  return /[a-z]/.test(first) ? first.toUpperCase() : first
}

function getUserCosmetic(user, type) {
  if (!user || !user.equipped_cosmetics || !Array.isArray(user.equipped_cosmetics)) return null
  return user.equipped_cosmetics.find(c => c.type === type)
}

function resolveOocMessageMember(message = {}) {
  const byUserId = resolvePartyMemberByIdentifier(message?.userId)
  if (byUserId) return byUserId
  return resolvePartyMemberByIdentifier(message?.username)
}

function isMyOocMessage(message = {}) {
  const currentRoom = room.value
  const myResolvedUserId = String(resolveRoomUserId(currentRoom, mpStore.myUserId) || mpStore.myUserId || '').trim()
  const msgResolvedUserId = String(
    resolveRoomUserId(currentRoom, message?.userId) ||
    resolveRoomUserId(currentRoom, message?.username) ||
    message?.userId ||
    ''
  ).trim()

  if (myResolvedUserId && msgResolvedUserId) {
    return myResolvedUserId === msgResolvedUserId
  }

  const safeMsgUsername = String(message?.username || '').trim()
  const safeMyUsername = String(mpStore.myUsername || '').trim()
  return !!safeMsgUsername && !!safeMyUsername && safeMsgUsername === safeMyUsername
}

const SKILL_LONG_PRESS_MS = 450
let skillLongPressTimer = null
let skillLongPressTriggered = false

function getMyPartyMember() {
  return partyMembers.value.find(p => String(p.userId) === String(mpStore.myUserId)) || null
}

function openMyCharacterVariables() {
  const me = getMyPartyMember()
  if (me) {
    openVariableViewer(me)
    return
  }

  if (!myCharacter.value) {
    dialog.toast?.('暂无可查看的角色信息')
    return
  }

  openVariableViewer({
    userId: mpStore.myUserId,
    username: mpStore.myUsername || '我',
    charName: myCharacter.value.name || '我的角色',
    charData: myCharacter.value,
    hp: myCharacter.value.hp || 10,
    maxHp: myCharacter.value.maxHp || 10,
    mp: myCharacter.value.mp || 10,
    maxMp: myCharacter.value.maxMp || 10,
    portrait: myCharacter.value.portrait || null
  })
}

function appendSkillNameToActionInput(skill) {
  const skillName = String(skill?.name || '').trim()
  if (!skillName) return

  const base = String(actionInput.value || '')
  const joiner = base && !/\s$/.test(base) ? ' ' : ''
  actionInput.value = `${base}${joiner}${skillName}`
}

function startSkillLongPress() {
  cancelSkillLongPress()
  skillLongPressTriggered = false

  skillLongPressTimer = setTimeout(() => {
    skillLongPressTriggered = true
    const me = getMyPartyMember()
    if (me) {
      viewCharacter(me)
      return
    }
    if (myCharacter.value) {
      viewCharacter({
        userId: mpStore.myUserId,
        username: mpStore.myUsername || '我',
        charName: myCharacter.value.name || '我的角色',
        charData: myCharacter.value,
        hp: myCharacter.value.hp || 10,
        maxHp: myCharacter.value.maxHp || 10,
        mp: myCharacter.value.mp || 10,
        maxMp: myCharacter.value.maxMp || 10,
        portrait: myCharacter.value.portrait || null
      })
    }
  }, SKILL_LONG_PRESS_MS)
}

function cancelSkillLongPress() {
  if (skillLongPressTimer) {
    clearTimeout(skillLongPressTimer)
    skillLongPressTimer = null
  }
}

function handleSkillClick(skill) {
  if (skillLongPressTriggered) {
    skillLongPressTriggered = false
    return
  }
  appendSkillNameToActionInput(skill)
}

// ================= 回合与剧情 =================
const currentTurnUsers = computed(() => {
  const normalizedTurn = normalizeNextTurnSelection(room.value?.currentTurnUserId, 'ALL')
  if (normalizedTurn === 'ALL') return partyMembers.value

  const turnIds = normalizeTurnUserList(normalizedTurn)
  return partyMembers.value.filter(p => turnIds.includes(String(p.userId)) || turnIds.includes(p.username))
})

const currentTurnUserName = computed(() => {
  const turnIdRaw = room.value?.currentTurnUserId
  if (!turnIdRaw || turnIdRaw === 'ALL' || turnIdRaw === 'all') return '所有人'
  
  if (currentTurnUsers.value.length > 0) {
    return currentTurnUsers.value.map(u => u.username || '未知玩家').join('、')
  }
  return '所有人'
})

const isMyTurn = computed(() => {
  // 如果后端正在收集，优先用期望列表判断
  if (turnState.value.expectedUsers.length > 0) {
    return turnState.value.expectedUsers.some(uid => String(uid) === String(mpStore.myUserId))
  }
  
  const turnIdRaw = String(room.value?.currentTurnUserId || room.value?.hostId)
  if (turnIdRaw === 'ALL' || turnIdRaw === 'all') return true
  
  // 检查我的 ID 是否在当前回合列表里
  return currentTurnUsers.value.some(u => String(u.userId) === String(mpStore.myUserId))
})

const currentTurnUserId = computed(() => String(room.value?.currentTurnUserId || room.value?.hostId))

const storyMessages = ref([])
const MAX_STORY_PREVIEW_MESSAGES = 5

function getStoryMessageTimestamp(message) {
  const timestamp = Number(message?.timestamp)
  return Number.isFinite(timestamp) ? timestamp : 0
}

function compareStoryMessages(left, right) {
  const timestampDelta = getStoryMessageTimestamp(left) - getStoryMessageTimestamp(right)
  if (timestampDelta !== 0) return timestampDelta

  const leftId = String(left?.id ?? '').trim()
  const rightId = String(right?.id ?? '').trim()
  if (leftId && rightId) return leftId.localeCompare(rightId)

  return String(left?.role ?? '').localeCompare(String(right?.role ?? ''))
}

function buildStoryMessageIdentityKey(message) {
  if (!message || typeof message !== 'object') return ''

  const messageId = String(message.id ?? '').trim()
  if (messageId) return `id:${messageId}`

  const content = String(message.content ?? '').trim()
  const head = content.slice(0, 64)
  const tail = content.length > 64 ? content.slice(-32) : ''

  return [
    'noid',
    getStoryMessageTimestamp(message),
    String(message.role ?? '').trim(),
    String(message.authorId ?? '').trim(),
    String(message.authorName ?? '').trim(),
    content.length,
    head,
    tail
  ].join('|')
}

function buildDedupedStoryMessages(messages = [], options = {}) {
  if (!Array.isArray(messages) || messages.length === 0) return []

  const dedupedMessages = []
  const seenKeys = new Set()

  messages.forEach((message) => {
    const messageKey = buildStoryMessageIdentityKey(message)
    if (!messageKey || seenKeys.has(messageKey)) return
    seenKeys.add(messageKey)
    dedupedMessages.push(message)
  })

  if (options.sort !== false && dedupedMessages.length > 1) {
    dedupedMessages.sort(compareStoryMessages)
  }

  return dedupedMessages
}

function isSameStoryMessageList(left = [], right = []) {
  if (left === right) return true
  if (!Array.isArray(left) || !Array.isArray(right)) return false
  if (left.length !== right.length) return false

  for (let index = 0; index < left.length; index += 1) {
    if (buildStoryMessageIdentityKey(left[index]) !== buildStoryMessageIdentityKey(right[index])) {
      return false
    }
  }

  return true
}

function appendStoryMessagesUnique(incomingMessages = [], options = {}) {
  if (!Array.isArray(incomingMessages) || incomingMessages.length === 0) return false

  const nextMessages = [...storyMessages.value]
  const seenKeys = new Set(
    nextMessages
      .map((message) => buildStoryMessageIdentityKey(message))
      .filter(Boolean)
  )

  let hasChanges = false

  incomingMessages.forEach((message) => {
    const messageKey = buildStoryMessageIdentityKey(message)
    if (!messageKey || seenKeys.has(messageKey)) return

    seenKeys.add(messageKey)
    nextMessages.push(message)
    hasChanges = true
  })

  if (!hasChanges) return false

  if (options.sort !== false && nextMessages.length > 1) {
    nextMessages.sort(compareStoryMessages)
  }

  storyMessages.value = nextMessages
  return true
}

function hydrateStoryMessagesFromRoom(targetRoom = room.value, options = {}) {
  const runtimeMessages = Array.isArray(targetRoom?.storyMessages) ? targetRoom.storyMessages : []
  const previewMessages = Array.isArray(targetRoom?.storyPreviewMessages)
    ? targetRoom.storyPreviewMessages.slice(-MAX_STORY_PREVIEW_MESSAGES)
    : []

  const bootstrapMessages = runtimeMessages.length > 0 ? runtimeMessages : previewMessages
  const normalizedBootstrap = buildDedupedStoryMessages(bootstrapMessages, { sort: true })

  if (options.forceReplace === true) {
    const shouldReplace = !isSameStoryMessageList(storyMessages.value, normalizedBootstrap)
    if (shouldReplace) {
      storyMessages.value = normalizedBootstrap
      if (normalizedBootstrap.length > 0 && options.scroll !== false) {
        scrollToBottom(storyScrollRef)
      }
    }

    refreshAiResponseGate(storyMessages.value)
    return
  }

  const changed = appendStoryMessagesUnique(normalizedBootstrap, { sort: true })
  refreshAiResponseGate(storyMessages.value)

  if (changed && options.scroll !== false) {
    scrollToBottom(storyScrollRef)
  }
}

const isAiGenerating = ref(false)
const generatingText = ref('DM 正在思考中')
const actionInput = ref('')
const storyScrollRef = ref(null)
const TURN_PHASE_IDLE = 'idle'
const TURN_PHASE_COLLECTING = 'collecting'
const TURN_PHASE_PROCESSING = 'processing'

const turnState = ref({
  phase: TURN_PHASE_IDLE,
  expectedUsers: [],
  submittedUsers: [],
  startedAt: null,
  expiresAt: null
})

function isObjectPlaceholderToken(value) {
  return /^\[object\s+object\]$/i.test(String(value ?? '').trim())
}

function normalizeTurnUserToken(rawValue) {
  if (rawValue === null || rawValue === undefined) return ''

  if (typeof rawValue === 'object') {
    const candidate =
      rawValue.userId ?? rawValue.userid ?? rawValue.userID ??
      rawValue.id ?? rawValue.uid ?? rawValue.username ??
      rawValue.user ?? rawValue.name ?? rawValue.playerId ??
      rawValue.targetUserId ?? rawValue['玩家ID'] ?? rawValue['玩家']
    if (candidate === undefined || candidate === null) return ''
    return normalizeTurnUserToken(candidate)
  }

  const text = String(rawValue ?? '').trim()
  if (!text || isObjectPlaceholderToken(text)) return ''
  return text
}

function normalizeTurnUserList(rawList = []) {
  const source = Array.isArray(rawList) ? rawList : [rawList]
  const result = []
  const seen = new Set()

  source.forEach((item) => {
    if (typeof item === 'string' && item.includes(',')) {
      item.split(',').forEach((part) => {
        const token = normalizeTurnUserToken(part)
        if (!token || seen.has(token)) return
        seen.add(token)
        result.push(token)
      })
      return
    }

    const token = normalizeTurnUserToken(item)
    if (!token || seen.has(token)) return
    seen.add(token)
    result.push(token)
  })

  return result
}

function collectNextTurnTokenCandidates(rawValue) {
  if (rawValue === null || rawValue === undefined) return []

  if (Array.isArray(rawValue)) {
    return rawValue.flatMap(item => collectNextTurnTokenCandidates(item))
  }

  if (typeof rawValue === 'object') {
    const candidate =
      rawValue.userId ?? rawValue.userid ?? rawValue.userID ??
      rawValue.id ?? rawValue.uid ?? rawValue.username ??
      rawValue.user ?? rawValue.name ?? rawValue.playerId ??
      rawValue.targetUserId ?? rawValue['玩家ID'] ?? rawValue['玩家']
    if (candidate === undefined || candidate === null) return []
    return collectNextTurnTokenCandidates(candidate)
  }

  const text = String(rawValue ?? '').trim()
  if (!text) return []

  if ((text.startsWith('[') || text.startsWith('{')) && !isObjectPlaceholderToken(text)) {
    try {
      const parsed = JSON.parse(text)
      return collectNextTurnTokenCandidates(parsed)
    } catch (_) {
      // ignore parse error, fallback to plain text split
    }
  }

  return text
    .split(',')
    .map(item => String(item ?? '').trim())
    .filter(Boolean)
}

function normalizeNextTurnSelection(rawValue, fallbackValue = 'ALL') {
  const fallback = String(fallbackValue ?? 'ALL').trim() || 'ALL'
  const candidates = collectNextTurnTokenCandidates(rawValue)
  const result = []
  const seen = new Set()

  for (const candidate of candidates) {
    const token = normalizeTurnUserToken(candidate)
    if (!token || seen.has(token)) continue
    const upperToken = token.toUpperCase()
    if (upperToken === 'ALL' || token === '*') return 'ALL'
    seen.add(token)
    result.push(token)
  }

  return result.length > 0 ? result.join(',') : fallback
}

const turnCountdownDeadline = ref(0)
const turnCountdownNow = ref(Date.now())

const isTurnProcessing = computed(() => turnState.value.phase === TURN_PHASE_PROCESSING)

const hasActiveTurnCountdown = computed(() => (
  turnState.value.phase === TURN_PHASE_COLLECTING &&
  turnCountdownDeadline.value > 0 &&
  Array.isArray(turnState.value.expectedUsers) &&
  turnState.value.expectedUsers.length > 0
))

const turnCountdownSeconds = computed(() => {
  if (!hasActiveTurnCountdown.value) return 0
  return Math.max(0, Math.ceil((turnCountdownDeadline.value - turnCountdownNow.value) / 1000))
})

const turnCountdownText = computed(() => {
  const safeSeconds = Math.max(0, Number(turnCountdownSeconds.value) || 0)
  const minutes = Math.floor(safeSeconds / 60)
  const seconds = safeSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
})

const isActionInputDisabled = computed(() => {
  if (reconnectSelectionRequired.value) return true
  if (isTurnProcessing.value) return true
  return hasSubmitted.value || isAiGenerating.value
})

const actionInputPlaceholder = computed(() => {
  if (reconnectSelectionRequired.value) return '断线重连后请先确认角色，确认后可继续行动。'
  return '描述你的行动...'
})

const turnIndicatorDisplayText = computed(() => {
  if (isTurnProcessing.value) {
    return generatingText.value || 'DM 正在思考中'
  }

  if (hasActiveTurnCountdown.value) {
    const mySubmitted = turnState.value.submittedUsers.includes(String(mpStore.myUserId))
    if (isMyTurn.value && !mySubmitted) return `你的回合 剩余 ${turnCountdownText.value}`
    return `等待中 剩余 ${turnCountdownText.value}`
  }

  if (hasSubmitted.value) return '已完成当前回合操作'
  
  if (turnState.value.expectedUsers && turnState.value.expectedUsers.length > 0) {
    const unsubmittedUsernames = turnState.value.expectedUsers
      .filter(uid => !turnState.value.submittedUsers.includes(String(uid)))
      .map((uid) => {
        const safeUid = normalizeTurnUserToken(uid)
        if (!safeUid) return ''
        return partyMembers.value.find(p => String(p.userId) === String(safeUid))?.username || safeUid
      })
      .filter(Boolean)

    if (unsubmittedUsernames.length > 0) {
      return isMyTurn.value ? '你的回合' : `等待 ${unsubmittedUsernames.join('、')} 行动...`
    }
  }

  const fallbackTurnName = isObjectPlaceholderToken(currentTurnUserName.value)
    ? '队友'
    : currentTurnUserName.value
  return isMyTurn.value ? '你的回合' : `等待 ${fallbackTurnName} 行动...`
})

function setTurnCountdownByServer(expiresAt) {
  const safeExpiresAt = Number(expiresAt)
  if (!Number.isFinite(safeExpiresAt) || safeExpiresAt <= Date.now()) {
    clearTurnCountdown()
    return
  }
  turnCountdownDeadline.value = safeExpiresAt
}

function clearTurnCountdown() {
  turnCountdownDeadline.value = 0
}

function buildRuntimeStateSnapshot(targetRoom = room.value) {
  const scenarioRuntimeState = targetRoom?.scenario?.runtimeState && typeof targetRoom.scenario.runtimeState === 'object'
    ? targetRoom.scenario.runtimeState
    : {}

  const latestStoryMessages = Array.isArray(storyMessages.value) && storyMessages.value.length > 0
    ? storyMessages.value
    : (Array.isArray(targetRoom?.storyMessages) ? targetRoom.storyMessages : [])

  return {
    ...deepClone(scenarioRuntimeState, {}),
    storyMessages: deepClone(latestStoryMessages, []),
    playerVariables: deepClone(getRoomPlayerVariablesObj(targetRoom), {}),
    characterVariables: deepClone(getRoomCharacterVariablesObj(targetRoom), {}),
    updatedAt: Date.now(),
    lastRoomId: targetRoom?.id || null,
    lastRoomName: targetRoom?.name || ''
  }
}

function clearRuntimePersistTimer() {
  if (runtimePersistTimer) {
    clearTimeout(runtimePersistTimer)
    runtimePersistTimer = null
  }
}

function isRuntimeSyncPublicStoryMessage(message, targetRoom = room.value) {
  if (!message || typeof message !== 'object') return false

  const immersiveMode = resolveRoomPlayMode(targetRoom) === SCENARIO_PLAY_MODE_IMMERSIVE
  if (!immersiveMode) return true

  const role = String(message.role || '').trim().toLowerCase()
  const source = String(message.source || '').trim().toLowerCase()

  if (role !== 'system') return false
  return ['ai_public', 'host_intervene', 'dm_timeout'].includes(source)
}

function buildRuntimeSyncStoryMessages(targetRoom = room.value, options = {}) {
  const safeLimit = Number.isFinite(Number(options?.limit))
    ? Math.max(1, Number(options.limit))
    : MAX_STORY_PREVIEW_MESSAGES

  const sourceMessages = Array.isArray(storyMessages.value) && storyMessages.value.length > 0
    ? storyMessages.value
    : (Array.isArray(targetRoom?.storyMessages) ? targetRoom.storyMessages : [])

  return sourceMessages
    .filter((message) => isRuntimeSyncPublicStoryMessage(message, targetRoom))
    .slice(-safeLimit)
    .map((message) => deepClone(message, message))
}

function buildRuntimeSyncVariableSnapshot(targetRoom = room.value, targetUserId = '') {
  void targetUserId

  return {
    playerVariables: deepClone(getRoomPlayerVariablesObj(targetRoom), {}),
    characterVariables: deepClone(getRoomCharacterVariablesObj(targetRoom), {})
  }
}

function submitRoomRuntimeSync(syncRequest = {}) {
  if (!mpStore.isHost || !mpStore.socket || !room.value?.id) return

  const safeRequestId = String(syncRequest?.requestId || '').trim()
  const safeTargetUserId = String(syncRequest?.targetUserId || '').trim()
  const safeTargetSocketId = String(syncRequest?.targetSocketId || '').trim()
  if (!safeTargetUserId) return

  const variableSnapshot = buildRuntimeSyncVariableSnapshot(room.value, safeTargetUserId)

  mpStore.socket.emit('host_submit_room_runtime_sync', {
    roomId: room.value.id,
    requestId: safeRequestId || undefined,
    targetUserId: safeTargetUserId,
    targetSocketId: safeTargetSocketId || undefined,
    reason: String(syncRequest?.reason || 'manual').trim() || 'manual',
    storyMessages: buildRuntimeSyncStoryMessages(room.value, {
      limit: syncRequest?.recentLimit
    }),
    playerVariables: variableSnapshot.playerVariables,
    characterVariables: variableSnapshot.characterVariables
  }, (ack = {}) => {
    if (ack?.success === false) {
      console.warn('[MultiplayerBook] 房主补同步发送失败', ack)
    }
  })
}

async function persistHistoricalRuntimeState(reason = '') {
  const targetRoom = room.value
  if (!targetRoom || !mpStore.isHost) return

  // 门禁：仅在“收到 AI 回复”或“本身就是历史剧本”时允许写入本地历史剧本
  const isHistory = isHistoricalRoomScenario(targetRoom)
  if (!hasRoomAiResponse.value && !isHistory) return

  try {
    const runtimeState = buildRuntimeStateSnapshot(targetRoom)
    const updatedAt = Date.now()
    const currentScenario = targetRoom?.scenario && typeof targetRoom.scenario === 'object'
      ? targetRoom.scenario
      : null

    const roomDeclaresScenario = (
      targetRoom?.hasScenario === true ||
      !!targetRoom?.scenarioMeta ||
      !!String(targetRoom?.scenarioId || '').trim()
    )
    const scenarioModeHint = String(
      currentScenario?.historyMode ??
      targetRoom?.scenarioMeta?.historyMode ??
      ''
    ).trim().toLowerCase()
    const shouldWaitForScenarioSync = roomDeclaresScenario && scenarioModeHint !== 'free' && !currentScenario
    if (shouldWaitForScenarioSync) {
      console.debug('[MultiplayerBook] 历史剧本持久化延后：等待剧本对象同步完成', {
        reason,
        roomId: targetRoom?.id || null,
        scenarioId: targetRoom?.scenarioId || null
      })
      return
    }

    const hasHistoricalScenario = isHistoricalRoomScenario(targetRoom) && !!currentScenario?.id

    const scenarioToSave = hasHistoricalScenario
      ? {
          ...deepClone(currentScenario, {}),
          id: currentScenario.id,
          isHistorical: true,
          historyTag: currentScenario.historyTag || '历史剧本',
          historyMode: currentScenario.historyMode || (Array.isArray(currentScenario.pregenCharacters) && currentScenario.pregenCharacters.length > 0 ? 'scripted' : 'free'),
          runtimeState,
          updatedAt
        }
      : {
          ...buildLazyHistoricalScenario(targetRoom, runtimeState),
          updatedAt
        }

    const scenarioToPersist = sanitizeHistoricalScenarioForPersist(scenarioToSave)
    await db.saveScenario(scenarioToPersist)

    if (mpStore.currentRoom && String(mpStore.currentRoom.id) === String(targetRoom.id)) {
      mpStore.currentRoom = {
        ...mpStore.currentRoom,
        scenarioId: scenarioToPersist.id,
        hasScenario: true,
        scenarioMeta: {
          ...(mpStore.currentRoom.scenarioMeta || {}),
          id: scenarioToPersist.id,
          name: scenarioToPersist.name || '历史剧本',
          playerCount: Number(scenarioToPersist.playerCount || mpStore.currentRoom.maxPlayers || 0) || null,
          diceRules: scenarioToPersist.diceRules || `D${scenarioToPersist.diceType || 20}`,
          historyMode: scenarioToPersist.historyMode || 'free'
        },
        scenario: scenarioToSave
      }
    }
  } catch (error) {
    console.error('[MultiplayerBook] 持久化历史剧本失败:', reason, error)
  }
}

function scheduleHistoricalRuntimePersist(reason = '') {
  if (!mpStore.isHost) return
  clearRuntimePersistTimer()
  runtimePersistTimer = setTimeout(() => {
    runtimePersistTimer = null
    persistHistoricalRuntimeState(reason)
  }, RUNTIME_PERSIST_DEBOUNCE_MS)
}

const hasSubmitted = computed(() => {
  return turnState.value.submittedUsers.includes(String(mpStore.myUserId))
})

watch(() => room.value?.id, () => {
  hydrateStoryMessagesFromRoom(room.value, {
    forceReplace: true,
    scroll: true
  })

  turnState.value = {
    phase: TURN_PHASE_IDLE,
    expectedUsers: [],
    submittedUsers: [],
    startedAt: null,
    expiresAt: null
  }
  clearTurnCountdown()
}, { immediate: true })

watch(
  () => [String(room.value?.id || ''), mpStore.isHost, mpStore.connected, String(mpStore.socket?.id || '')],
  () => {
    syncDmWorkerBinding('watch_room_host_or_socket')
  },
  { immediate: true }
)

watch(() => room.value?.storyMessages, (nextMessages) => {
  if (!Array.isArray(nextMessages) || nextMessages.length === 0) return

  const changed = appendStoryMessagesUnique(nextMessages, { sort: true })
  if (!changed) return

  refreshAiResponseGate(storyMessages.value)
  scrollToBottom(storyScrollRef)
}, { deep: true })

watch(() => room.value?.storyPreviewMessages, (nextPreviewMessages) => {
  if (!Array.isArray(nextPreviewMessages) || nextPreviewMessages.length === 0) return

  const previewTailMessages = nextPreviewMessages.slice(-MAX_STORY_PREVIEW_MESSAGES)
  const changed = appendStoryMessagesUnique(previewTailMessages, { sort: true })
  if (!changed) return

  refreshAiResponseGate(storyMessages.value)
  scrollToBottom(storyScrollRef)
}, { deep: true, immediate: true })

watch(() => room.value?.scenario, (newScenario) => {
  if (!mpStore.isHost) return
  const localMsgs = newScenario?.runtimeState?.storyMessages
  if (!Array.isArray(localMsgs) || localMsgs.length === 0) return

  const changed = appendStoryMessagesUnique(localMsgs, { sort: true })
  if (!changed) return

  refreshAiResponseGate(storyMessages.value)
  scrollToBottom(storyScrollRef)
}, { deep: true, immediate: true })

watch(storyMessages, () => {
  scheduleHistoricalRuntimePersist('watch_story_messages')
}, { deep: true })

watch(() => room.value?.playerVariables, () => {
  scheduleHistoricalRuntimePersist('watch_player_variables')
}, { deep: true })

watch(() => room.value?.characterVariables, () => {
  scheduleHistoricalRuntimePersist('watch_character_variables')
}, { deep: true })

function isCurrentRoomPayload(roomId) {
  if (!roomId) return true
  if (!room.value?.id) return false
  return String(room.value.id) === String(roomId)
}

function stripMarkdownJsonFence(rawText) {
  let text = String(rawText ?? '').trim()
  if (!text) return ''
  if (!text.startsWith('```')) return text

  text = text.replace(/^```[^\r\n]*[\r\n]?/i, '')
  text = text.replace(/[\r\n]?\s*```$/i, '')
  return text.trim()
}

function decodeBasicHtmlEntities(rawText) {
  return String(rawText ?? '')
    .replace(/\u0026lt;/gi, '<')
    .replace(/\u0026gt;/gi, '>')
    .replace(/\u0026quot;/gi, '"')
    .replace(/\u0026#34;/gi, '"')
    .replace(/\u0026apos;/gi, "'")
    .replace(/\u0026#39;/gi, "'")
    .replace(/\u0026amp;/gi, '&')
}

function extractTaskWrappedText(rawText) {
  const text = String(rawText ?? '').trim()
  if (!text) return ''

  const tagMatch = text.match(/<task\b[^>]*>([\s\S]*?)<\/task>/i)
  if (tagMatch) return String(tagMatch[1] ?? '').trim()

  const jsonTaskMatch = text.match(/["'“”‘’]?task["'“”‘’]?\s*[：:]\s*(\{[\s\S]*\}|\[[\s\S]*\])/i)
  if (jsonTaskMatch) return String(jsonTaskMatch[1] ?? '').trim()

  return ''
}

function normalizeJsonLikePunctuation(rawText) {
  return String(rawText ?? '')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/｛/g, '{')
    .replace(/｝/g, '}')
    .replace(/［/g, '[')
    .replace(/］/g, ']')
    .replace(/：/g, ':')
    .replace(/，/g, ',')
}

function tryParseJsonLike(rawText) {
  const seed = String(rawText ?? '').trim()
  if (!seed) return null

  const candidates = []
  const pushCandidate = (value) => {
    const text = String(value ?? '').trim()
    if (!text || candidates.includes(text)) return
    candidates.push(text)
  }

  const punctuationNormalized = normalizeJsonLikePunctuation(seed)

  pushCandidate(seed)
  pushCandidate(punctuationNormalized)
  pushCandidate(seed.replace(/,\s*([}\]])/g, '$1'))
  pushCandidate(punctuationNormalized.replace(/,\s*([}\]])/g, '$1'))

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate)
    } catch {}
  }

  return null
}

function escapeRegexToken(rawText) {
  return String(rawText ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function trimWrappingQuotes(rawText) {
  let text = String(rawText ?? '').trim()
  if (!text) return ''

  const quotePairs = [
    ['"', '"'],
    ["'", "'"],
    ['“', '”'],
    ['‘', '’']
  ]

  for (const [leftQuote, rightQuote] of quotePairs) {
    if (text.startsWith(leftQuote) && text.endsWith(rightQuote) && text.length >= 2) {
      text = text.slice(leftQuote.length, text.length - rightQuote.length).trim()
      break
    }
  }

  return text
}

function decodeEscapedString(rawText) {
  return String(rawText ?? '')
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'")
    .replace(/\\\\/g, '\\')
}

function normalizeVarPatchItem(patch) {
  if (!patch || typeof patch !== 'object') return null

  const userId =
    patch.userId ?? patch.userid ?? patch.userID ??
    patch.username ?? patch.user ?? patch.targetUserId ??
    patch['用户ID'] ?? patch['玩家ID'] ?? patch['玩家']

  const varNameRaw =
    patch.varName ?? patch.varname ?? patch.key ?? patch.name ??
    patch['变量名']

  const newValue =
    patch.newValue ?? patch.value ?? patch['新值'] ?? patch['变量值'] ?? ''

  const varName = String(varNameRaw ?? '').trim()
  if (!varName) return null

  return {
    userId: userId === undefined || userId === null ? '' : String(userId),
    varName,
    newValue
  }
}

function extractLooseField(rawText, keys = []) {
  const source = String(rawText ?? '')
  if (!source) return ''

  for (const key of keys) {
    const escapedKey = escapeRegexToken(key)

    const quotedPattern = new RegExp(
      `["'“”‘’]?${escapedKey}["'“”‘’]?\\s*[：:]\\s*["“”'‘’]([\\s\\S]*?)["“”'‘’]`,
      'i'
    )
    const quotedMatch = source.match(quotedPattern)
    if (quotedMatch) {
      return decodeEscapedString(String(quotedMatch[1] ?? '').trim())
    }

    const unquotedPattern = new RegExp(
      `["'“”‘’]?${escapedKey}["'“”‘’]?\\s*[：:]\\s*([^,，}\\]\\r\\n]+)`,
      'i'
    )
    const unquotedMatch = source.match(unquotedPattern)
    if (unquotedMatch) {
      return decodeEscapedString(String(unquotedMatch[1] ?? '').trim())
    }
  }

  return ''
}

function extractBalancedArray(rawText, startIndex) {
  const text = String(rawText ?? '')
  if (!text || startIndex < 0 || startIndex >= text.length) return ''

  const startChar = text[startIndex]
  if (startChar !== '[' && startChar !== '［') return ''

  let depth = 0
  let inString = false
  let stringQuote = ''
  let escaped = false

  for (let index = startIndex; index < text.length; index += 1) {
    const ch = text[index]

    if (inString) {
      if (escaped) {
        escaped = false
        continue
      }
      if (ch === '\\') {
        escaped = true
        continue
      }

      if (
        ch === stringQuote ||
        ((stringQuote === '"' || stringQuote === '“' || stringQuote === '”') && (ch === '"' || ch === '“' || ch === '”')) ||
        ((stringQuote === "'" || stringQuote === '‘' || stringQuote === '’') && (ch === "'" || ch === '‘' || ch === '’'))
      ) {
        inString = false
        stringQuote = ''
      }
      continue
    }

    if (ch === '"' || ch === "'" || ch === '“' || ch === '”' || ch === '‘' || ch === '’') {
      inString = true
      stringQuote = ch
      continue
    }

    if (ch === '[' || ch === '［') depth += 1
    if (ch === ']' || ch === '］') {
      depth -= 1
      if (depth === 0) {
        return text.slice(startIndex, index + 1)
      }
    }
  }

  return ''
}

function extractBalancedObject(rawText, startIndex) {
  const text = String(rawText ?? '')
  if (!text || startIndex < 0 || startIndex >= text.length) return ''

  const startChar = text[startIndex]
  if (startChar !== '{' && startChar !== '｛') return ''

  let depth = 0
  let inString = false
  let stringQuote = ''
  let escaped = false

  for (let index = startIndex; index < text.length; index += 1) {
    const ch = text[index]

    if (inString) {
      if (escaped) {
        escaped = false
        continue
      }
      if (ch === '\\') {
        escaped = true
        continue
      }

      if (
        ch === stringQuote ||
        ((stringQuote === '"' || stringQuote === '“' || stringQuote === '”') && (ch === '"' || ch === '“' || ch === '”')) ||
        ((stringQuote === "'" || stringQuote === '‘' || stringQuote === '’') && (ch === "'" || ch === '‘' || ch === '’'))
      ) {
        inString = false
        stringQuote = ''
      }
      continue
    }

    if (ch === '"' || ch === "'" || ch === '“' || ch === '”' || ch === '‘' || ch === '’') {
      inString = true
      stringQuote = ch
      continue
    }

    if (ch === '{' || ch === '｛') depth += 1
    if (ch === '}' || ch === '｝') {
      depth -= 1
      if (depth === 0) {
        return text.slice(startIndex, index + 1)
      }
    }
  }

  return ''
}

function extractCharacterViewsObjectSegment(rawText) {
  const source = String(rawText ?? '')
  if (!source) return ''

  const keyPatterns = ['characterViews', 'character_views', '角色视角', '角色私有剧情', '人物卡视角剧情']
  for (const key of keyPatterns) {
    const keyRegex = new RegExp(`["'“”‘’]?${escapeRegexToken(key)}["'“”‘’]?\\s*[：:]`, 'i')
    const keyMatch = keyRegex.exec(source)
    if (!keyMatch) continue

    const startSearchFrom = keyMatch.index + keyMatch[0].length
    const tail = source.slice(startSearchFrom)
    const localObjectStart = tail.search(/[\\{｛]/)
    if (localObjectStart === -1) continue

    const absoluteStart = startSearchFrom + localObjectStart
    const objectSegment = extractBalancedObject(source, absoluteStart)
    if (objectSegment) return objectSegment
  }

  return ''
}

function extractVarPatchArraySegment(rawText) {
  const source = String(rawText ?? '')
  if (!source) return ''

  const keyPatterns = ['varPatch', '变量修改']
  for (const key of keyPatterns) {
    const keyRegex = new RegExp(`["'“”‘’]?${escapeRegexToken(key)}["'“”‘’]?\\s*[：:]`, 'i')
    const keyMatch = keyRegex.exec(source)
    if (!keyMatch) continue

    const startSearchFrom = keyMatch.index + keyMatch[0].length
    const tail = source.slice(startSearchFrom)
    const localArrayStart = tail.search(/[\[\［]/)
    if (localArrayStart === -1) continue

    const absoluteStart = startSearchFrom + localArrayStart
    const arraySegment = extractBalancedArray(source, absoluteStart)
    if (arraySegment) return arraySegment
  }

  return ''
}

function extractVarPatchFromLooseText(rawText) {
  const source = String(rawText ?? '')
  const objectMatches = source.match(/\{[\s\S]*?\}/g)
  if (!Array.isArray(objectMatches) || objectMatches.length === 0) return []

  const patchItems = objectMatches
    .map((block) => {
      const userId = extractLooseField(block, [
        'userId', 'userid', 'userID', 'username', 'user', 'targetUserId', '用户ID', '玩家ID', '玩家'
      ])
      const varName = extractLooseField(block, [
        'varName', 'varname', 'key', 'name', '变量名'
      ])
      const newValue = extractLooseField(block, [
        'newValue', 'value', '新值', '变量值'
      ])

      return normalizeVarPatchItem({ userId, varName, newValue })
    })
    .filter(Boolean)

  return patchItems
}

function normalizeVarPatchList(value) {
  if (Array.isArray(value)) {
    return value.map(normalizeVarPatchItem).filter(Boolean)
  }

  if (value && typeof value === 'object') {
    const nested = value.varPatch ?? value.var_patch ?? value['变量修改']
    if (nested !== undefined) return normalizeVarPatchList(nested)

    const singleItem = normalizeVarPatchItem(value)
    return singleItem ? [singleItem] : []
  }

  if (!value || typeof value !== 'string') return []

  const source = stripMarkdownJsonFence(String(value))
  const strictParsed = tryParseJsonLike(source)

  if (Array.isArray(strictParsed)) {
    return strictParsed.map(normalizeVarPatchItem).filter(Boolean)
  }

  if (strictParsed && typeof strictParsed === 'object') {
    const nestedResult = normalizeVarPatchList(
      strictParsed.varPatch ?? strictParsed.var_patch ?? strictParsed['变量修改'] ?? strictParsed
    )
    if (nestedResult.length > 0) return nestedResult
  }

  const arraySegment = extractVarPatchArraySegment(source) || source
  const parsedArray = tryParseJsonLike(arraySegment)
  if (Array.isArray(parsedArray)) {
    return parsedArray.map(normalizeVarPatchItem).filter(Boolean)
  }

  const normalizedSegment = normalizeJsonLikePunctuation(arraySegment)
  const parsedNormalizedArray = tryParseJsonLike(normalizedSegment)
  if (Array.isArray(parsedNormalizedArray)) {
    return parsedNormalizedArray.map(normalizeVarPatchItem).filter(Boolean)
  }

  return extractVarPatchFromLooseText(normalizedSegment || source)
}

function normalizeCharacterViewsPayload(value) {
  const result = {}
  const appendView = (rawKey, rawContent) => {
    const key = String(rawKey ?? '').trim()
    if (!key) return

    let content = ''
    if (typeof rawContent === 'string') {
      content = decodeEscapedString(trimWrappingQuotes(rawContent)).trim()
    } else if (rawContent && typeof rawContent === 'object') {
      content = String(
        rawContent.content ??
        rawContent.view ??
        rawContent.text ??
        rawContent.story ??
        rawContent['剧情'] ??
        ''
      ).trim()
    }

    if (!content) return

    if (result[key]) {
      result[key] = `${result[key]}\n\n${content}`
    } else {
      result[key] = content
    }
  }

  let source = value
  if (typeof source === 'string') {
    const text = stripMarkdownJsonFence(String(source))
    if (!text.trim()) return result

    const parsed = tryParseJsonLike(text)
    if (parsed) {
      source = parsed
    } else {
      const segment = extractCharacterViewsObjectSegment(text)
      source = segment ? tryParseJsonLike(segment) : null
    }
  }

  if (Array.isArray(source)) {
    source.forEach((entry) => {
      if (!entry || typeof entry !== 'object') return
      const key =
        entry.characterId ?? entry.charId ?? entry.characterName ??
        entry.role ?? entry.name ?? entry.key ?? entry['角色'] ?? ''
      const content =
        entry.content ?? entry.view ?? entry.text ?? entry.story ?? entry['剧情'] ?? ''
      appendView(key, content)
    })
    return result
  }

  if (!source || typeof source !== 'object') return result

  const nestedViews = (
    source.characterViews ??
    source.character_views ??
    source['角色视角'] ??
    source['角色私有剧情'] ??
    source['人物卡视角剧情']
  )

  if (nestedViews !== undefined && nestedViews !== source) {
    return normalizeCharacterViewsPayload(nestedViews)
  }

  Object.entries(source).forEach(([rawKey, rawContent]) => {
    appendView(rawKey, rawContent)
  })

  return result
}

function normalizeDmPayloadObject(parsed) {
  if (!parsed || typeof parsed !== 'object') {
    return {
      matched: false,
      content: '',
      contentPublic: '',
      characterViews: {},
      nextTurn: 'ALL',
      varPatch: []
    }
  }

  let payload = parsed
  if (payload.task && typeof payload.task === 'object') {
    payload = payload.task
  }

  if (typeof payload.task === 'string') {
    const nestedTaskRaw = extractTaskWrappedText(payload.task) || payload.task
    const nestedTaskParsed = tryParseJsonLike(stripMarkdownJsonFence(nestedTaskRaw))
    if (nestedTaskParsed && typeof nestedTaskParsed === 'object') {
      payload = nestedTaskParsed
    }
  }

  const content = typeof payload.content === 'string'
    ? payload.content.trim()
    : (typeof payload['剧情'] === 'string' ? payload['剧情'].trim() : '')

  const contentPublic = String(
    payload.contentPublic ??
    payload.content_public ??
    payload.publicContent ??
    payload['公共可见剧情'] ??
    payload['公共剧情'] ??
    ''
  ).trim()

  const characterViews = normalizeCharacterViewsPayload(
    payload.characterViews ??
    payload.character_views ??
    payload['角色视角'] ??
    payload['角色私有剧情'] ??
    payload['人物卡视角剧情']
  )

  const nextTurnRaw =
    payload.nextTurn ?? payload.next_turn ?? payload['next_turn'] ??
    payload['下一回合'] ?? payload['下回合']

  const nextTurn = normalizeNextTurnSelection(nextTurnRaw, 'ALL')

  const varPatchSource = payload.varPatch ?? payload.var_patch ?? payload['变量修改']
  const varPatch = normalizeVarPatchList(varPatchSource)

  const matched =
    !!content ||
    !!contentPublic ||
    Object.keys(characterViews).length > 0 ||
    varPatch.length > 0 ||
    nextTurnRaw !== undefined ||
    payload.nextTurn !== undefined ||
    payload.contentPublic !== undefined ||
    payload.characterViews !== undefined ||
    payload.varPatch !== undefined ||
    payload['变量修改'] !== undefined

  return { matched, content, contentPublic, characterViews, nextTurn, varPatch }
}

function collectDmPayloadCandidates(rawContent) {
  const candidates = []
  const pushCandidate = (value) => {
    const text = String(value ?? '').trim()
    if (!text || candidates.includes(text)) return
    candidates.push(text)
  }

  const raw = String(rawContent ?? '')
  const decoded = decodeBasicHtmlEntities(raw)

  pushCandidate(raw)
  pushCandidate(stripMarkdownJsonFence(raw))
  pushCandidate(decoded)
  pushCandidate(stripMarkdownJsonFence(decoded))

  const taskFromRaw = extractTaskWrappedText(raw)
  const taskFromDecoded = extractTaskWrappedText(decoded)

  ;[taskFromRaw, taskFromDecoded].forEach((taskText) => {
    pushCandidate(taskText)
    pushCandidate(stripMarkdownJsonFence(taskText))
  })

  return candidates
}

function extractLooseDmPayload(rawContent) {
  const candidates = collectDmPayloadCandidates(rawContent)

  for (const candidate of candidates) {
    const parsed = tryParseJsonLike(candidate)
    if (!parsed) continue

    const normalized = normalizeDmPayloadObject(parsed)
    if (normalized.matched) return normalized
  }

  for (const candidate of candidates) {
    const objectMatch = candidate.match(/\{[\s\S]*\}/)
    if (!objectMatch) continue

    const parsed = tryParseJsonLike(objectMatch[0])
    if (!parsed) continue

    const normalized = normalizeDmPayloadObject(parsed)
    if (normalized.matched) return normalized
  }

  const source =
    candidates.find(text => /["'“”‘’]?(contentPublic|content|公共可见剧情|公共剧情)["'“”‘’]?\s*[：:]/i.test(text)) ||
    candidates[0] ||
    ''

  if (!source.trim()) {
    return {
      matched: false,
      content: '',
      contentPublic: '',
      characterViews: {},
      nextTurn: 'ALL',
      varPatch: []
    }
  }

  let contentPublic = extractLooseField(source, [
    'contentPublic', 'content_public', 'publicContent', '公共可见剧情', '公共剧情'
  ])
  let content = extractLooseField(source, ['content', '剧情'])

  if (!contentPublic && !content) {
    const contentKeyRegex = /["'“”‘’]?(contentPublic|content)["'“”‘’]?\s*[：:]\s*/i
    const contentKeyMatch = contentKeyRegex.exec(source)

    if (contentKeyMatch) {
      const valueStart = (contentKeyMatch.index ?? 0) + contentKeyMatch[0].length
      const tail = source.slice(valueStart)

      const boundaryKeys = ['nextTurn', 'next_turn', 'varPatch', '变量修改', 'characterViews', '角色视角']
      let valueEnd = tail.length
      boundaryKeys.forEach((key) => {
        const boundaryRegex = new RegExp(`[,，]\\s*["'“”‘’]?${escapeRegexToken(key)}["'“”‘’]?\\s*[：:]`, 'i')
        const boundaryIndex = tail.search(boundaryRegex)
        if (boundaryIndex !== -1) {
          valueEnd = Math.min(valueEnd, boundaryIndex)
        }
      })

      let segment = tail.slice(0, valueEnd).trim()
      if (segment.endsWith(',') || segment.endsWith('，')) {
        segment = segment.slice(0, -1).trim()
      }

      const value = decodeEscapedString(trimWrappingQuotes(segment)).trim()
      const keyText = String(contentKeyMatch[1] || '').toLowerCase()
      if (keyText === 'contentpublic') {
        contentPublic = value
      } else {
        content = value
      }
    }
  }

  contentPublic = decodeEscapedString(trimWrappingQuotes(contentPublic)).trim()
  content = decodeEscapedString(trimWrappingQuotes(content)).trim()

  const nextTurnRaw = extractLooseField(source, ['nextTurn', 'next_turn', '下一回合', '下回合'])
  const nextTurn = normalizeNextTurnSelection(nextTurnRaw || 'ALL', 'ALL')

  const varPatchSegment = extractVarPatchArraySegment(source)
  const varPatch = varPatchSegment
    ? normalizeVarPatchList(varPatchSegment)
    : normalizeVarPatchList(source)

  const characterViewsSegment = extractCharacterViewsObjectSegment(source)
  const characterViews = characterViewsSegment
    ? normalizeCharacterViewsPayload(characterViewsSegment)
    : {}

  return {
    matched: (
      !!content ||
      !!contentPublic ||
      Object.keys(characterViews).length > 0 ||
      varPatch.length > 0 ||
      /["'“”‘’]?(nextTurn|next_turn|下一回合|下回合)["'“”‘’]?\s*[：:]/i.test(source)
    ),
    content,
    contentPublic,
    characterViews,
    nextTurn,
    varPatch
  }
}

function compressHiddenSystemInfoForPrompt(rawText) {
  return String(rawText ?? '').replace(/<!--\s*\[系统隐藏信息\]\s*([\s\S]*?)-->/gi, (_match, hiddenBody) => {
    const normalized = String(hiddenBody ?? '').replace(/\s+/g, ' ').trim()
    if (!normalized) return ''

    const diceMatch = normalized.match(/(.+?)当前投掷\s*D(\d+)\s*[：:]\s*掷出了\s*(\d+)/i)
    if (diceMatch) {
      const player = diceMatch[1].trim()
      return `[骰:${player}:D${diceMatch[2]}=${diceMatch[3]}]`
    }

    return `[隐藏:${normalized}]`
  })
}

function stripHtmlTagsForPrompt(rawText) {
  return String(rawText ?? '')
    .replace(/<\/?[a-zA-Z][\w:-]*(?:\s[^<>]*)?>/g, '')
    .replace(/<[^>\n]{1,200}>/g, '')
}

function sanitizeMultiplayerPromptText(rawText) {
  let text = compressHiddenSystemInfoForPrompt(rawText)
  text = text.replace(/<!--[\s\S]*?-->/g, ' ')
  text = stripHtmlTagsForPrompt(text)
  text = text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
  return text
}

function normalizeVariableMapFromSource(rawVariables) {
  const result = {}

  if (Array.isArray(rawVariables)) {
    rawVariables.forEach((item) => {
      const key = String(item?.name ?? item?.key ?? '').trim()
      if (!key || Object.prototype.hasOwnProperty.call(result, key)) return
      result[key] = item?.value ?? ''
    })
    return result
  }

  if (rawVariables && typeof rawVariables === 'object') {
    Object.entries(rawVariables).forEach(([key, value]) => {
      const safeKey = String(key ?? '').trim()
      if (!safeKey || Object.prototype.hasOwnProperty.call(result, safeKey)) return
      result[safeKey] = value
    })
  }

  return result
}

function isSameUserId(a, b) {
  const left = String(a || '').trim().toLowerCase()
  const right = String(b || '').trim().toLowerCase()
  return left === right && left !== ''
}

function getRoomPlayerVariablesMapByUserId(playerVariables = {}, userId = '') {
  if (!playerVariables || typeof playerVariables !== 'object') return {}
  const safeUserId = String(userId ?? '').trim()
  if (!safeUserId) return {}

  const direct = playerVariables[safeUserId]
  if (direct && typeof direct === 'object') return direct

  const fallbackKey = Object.keys(playerVariables).find((key) => isSameUserId(key, safeUserId))
  if (!fallbackKey) return {}
  const fallbackValue = playerVariables[fallbackKey]
  return fallbackValue && typeof fallbackValue === 'object' ? fallbackValue : {}
}

function buildScenarioCharacterVariableContexts(targetRoom = room.value) {
  const scenarioCharacters = Array.isArray(targetRoom?.scenario?.pregenCharacters)
    ? targetRoom.scenario.pregenCharacters
    : []
  const runtimeCharacterVariables = targetRoom?.characterVariables && typeof targetRoom.characterVariables === 'object'
    ? targetRoom.characterVariables
    : {}
  const playerVariables = targetRoom?.playerVariables && typeof targetRoom.playerVariables === 'object'
    ? targetRoom.playerVariables
    : {}
  const characterSelections = targetRoom?.characterSelections && typeof targetRoom.characterSelections === 'object'
    ? targetRoom.characterSelections
    : {}

  const contexts = scenarioCharacters
    .map((char) => {
      const charId = String(char?.id ?? '').trim()
      if (!charId) return null

      const defaultVariables = normalizeVariableMapFromSource(char?.variables ?? char?.characterVariables)
      const runtimeVariables = normalizeVariableMapFromSource(runtimeCharacterVariables[charId])

      return {
        id: charId,
        name: String(char?.name || '').trim(),
        variables: {
          ...defaultVariables,
          ...runtimeVariables
        }
      }
    })
    .filter(Boolean)

  Object.entries(characterSelections).forEach(([selectionUserId, selectedCharIdRaw]) => {
    const selectedCharId = String(selectedCharIdRaw ?? '').trim()
    if (!selectedCharId) return

    const targetContext = contexts.find((ctx) => ctx.id === selectedCharId)
    if (!targetContext) return

    const selectedPlayerVariables = normalizeVariableMapFromSource(
      getRoomPlayerVariablesMapByUserId(playerVariables, selectionUserId)
    )
    if (Object.keys(selectedPlayerVariables).length === 0) return

    targetContext.variables = {
      ...targetContext.variables,
      ...selectedPlayerVariables
    }
  })

  return contexts
}

function normalizeClueKeywordContextText(text = '') {
  return String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function buildClueKeywordContextText({ currentInputText = '', recentStoryMessages = [] } = {}) {
  const recentContextTexts = (Array.isArray(recentStoryMessages) ? recentStoryMessages : [])
    .slice(-2)
    .map((msg) => sanitizeMultiplayerPromptText(msg?.content))
    .filter(Boolean)

  const merged = [
    sanitizeMultiplayerPromptText(currentInputText),
    ...recentContextTexts
  ]
    .filter(Boolean)
    .join(' ')

  return normalizeClueKeywordContextText(merged)
}

function parseClueTriggerCondition(rawCondition = '') {
  const text = String(rawCondition ?? '').trim()
  if (!text) {
    return { keywords: [], ifRules: [] }
  }

  const ifRules = []
  let keywordSource = text
  const ifRegex = /if\s+([^\s><=]+)\s*(>=|<=|>|<|=)\s*([^\s,，;；|]+)/gi
  let match = null

  while ((match = ifRegex.exec(text)) !== null) {
    const leftOperand = String(match[1] || '').trim()
    const operator = String(match[2] || '=').trim()
    const rightRaw = String(match[3] || '').trim()

    let characterName = ''
    let variableName = leftOperand
    const dotIndex = leftOperand.indexOf('.')

    if (dotIndex >= 0) {
      characterName = leftOperand.slice(0, dotIndex).trim()
      variableName = leftOperand.slice(dotIndex + 1).trim()
    }

    if (variableName) {
      ifRules.push({
        characterName,
        variableName,
        operator,
        rightRaw
      })
    }

    keywordSource = keywordSource.replace(match[0], ' ')
  }

  const keywords = keywordSource
    .split(/[,，;\n；|]/)
    .map((item) => item.trim())
    .filter(Boolean)

  return { keywords, ifRules }
}

function parseComparableNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  const text = String(value ?? '').trim()
  if (!text) return Number.NaN
  const numberMatch = text.match(/-?\d+(?:\.\d+)?/)
  return numberMatch ? Number(numberMatch[0]) : Number.NaN
}

function compareClueConditionValues(leftValue, operator, rightRaw) {
  const leftNumber = parseComparableNumber(leftValue)
  const rightNumber = parseComparableNumber(rightRaw)

  if (Number.isFinite(leftNumber) && Number.isFinite(rightNumber)) {
    if (operator === '>') return leftNumber > rightNumber
    if (operator === '<') return leftNumber < rightNumber
    if (operator === '>=') return leftNumber >= rightNumber
    if (operator === '<=') return leftNumber <= rightNumber
    return leftNumber === rightNumber
  }

  if (operator !== '=') return false
  return String(leftValue ?? '').trim() === String(rightRaw ?? '').trim()
}

function getVariableValueByName(variableMap, varName) {
  if (!variableMap || typeof variableMap !== 'object') return undefined
  const safeVarName = String(varName ?? '').trim()
  if (!safeVarName) return undefined

  if (Object.prototype.hasOwnProperty.call(variableMap, safeVarName)) {
    return variableMap[safeVarName]
  }

  const normalizedVarName = normalizeIdentityToken(safeVarName)
  const hitEntry = Object.entries(variableMap).find(([key]) => (
    normalizeIdentityToken(key) === normalizedVarName
  ))

  return hitEntry ? hitEntry[1] : undefined
}

function matchCharacterContextByName(characterContexts = [], characterName = '') {
  const safeCharacterName = String(characterName ?? '').trim()
  if (!safeCharacterName) return []
  const normalizedCharacterName = normalizeIdentityToken(safeCharacterName)

  return (Array.isArray(characterContexts) ? characterContexts : []).filter((ctx) => (
    normalizeIdentityToken(ctx?.name || '') === normalizedCharacterName
  ))
}

function evaluateIfRuleOnCharacterContext(ifRule, characterContext) {
  if (!ifRule || !characterContext) return false
  const variableValue = getVariableValueByName(characterContext.variables, ifRule.variableName)
  if (variableValue === undefined) return false
  return compareClueConditionValues(variableValue, ifRule.operator, ifRule.rightRaw)
}

function evaluateClueIfRules(ifRules = [], characterContexts = []) {
  if (!Array.isArray(ifRules) || ifRules.length === 0) return true
  const contexts = Array.isArray(characterContexts) ? characterContexts : []
  if (contexts.length === 0) return false

  return ifRules.every((ifRule) => {
    const scopedContexts = ifRule.characterName
      ? matchCharacterContextByName(contexts, ifRule.characterName)
      : contexts

    if (!Array.isArray(scopedContexts) || scopedContexts.length === 0) return false
    return scopedContexts.some((ctx) => evaluateIfRuleOnCharacterContext(ifRule, ctx))
  })
}

function evaluateClueKeywords(keywords = [], keywordContextText = '') {
  if (!Array.isArray(keywords) || keywords.length === 0) return true
  const normalizedContext = normalizeClueKeywordContextText(keywordContextText)
  if (!normalizedContext) return false

  return keywords.some((keyword) => {
    const normalizedKeyword = normalizeClueKeywordContextText(keyword)
    if (!normalizedKeyword) return false
    return normalizedContext.includes(normalizedKeyword)
  })
}

function shouldIncludeScenarioClue(clue, runtimeOptions = {}) {
  if (!clue || typeof clue !== 'object') return false

  const triggerCondition = String(
    clue?.triggerCondition ?? clue?.condition ?? clue?.trigger ?? ''
  ).trim()

  if (!triggerCondition) return true

  const parsed = parseClueTriggerCondition(triggerCondition)
  const hasKeywordRule = parsed.keywords.length > 0
  const hasIfRule = parsed.ifRules.length > 0

  if (!hasKeywordRule && !hasIfRule) return true

  const keywordMatched = hasKeywordRule
    ? evaluateClueKeywords(parsed.keywords, runtimeOptions.keywordContextText || '')
    : true

  const ifMatched = hasIfRule
    ? evaluateClueIfRules(parsed.ifRules, runtimeOptions.characterContexts || [])
    : true

  // 关键词 + if 同时存在时为 AND
  return keywordMatched && ifMatched
}

function filterTriggeredScenarioClues(clues = [], runtimeOptions = {}) {
  if (!Array.isArray(clues)) return []

  const keywordContextText = runtimeOptions.keywordContextText ?? buildClueKeywordContextText({
    currentInputText: runtimeOptions.currentInputText,
    recentStoryMessages: runtimeOptions.recentStoryMessages
  })

  const characterContexts = runtimeOptions.characterContexts ?? buildScenarioCharacterVariableContexts(
    runtimeOptions.room
  )

  return clues.filter((clue) => shouldIncludeScenarioClue(clue, {
    keywordContextText,
    characterContexts
  }))
}

onMounted(() => {
  disconnectTicker = setInterval(() => {
    const now = Date.now()
    disconnectNowTs.value = now
    turnCountdownNow.value = now
  }, 1000)

  if (typeof window !== 'undefined') {
    window.addEventListener('room-rejoin-success', handleRoomRejoinSuccessEvent)
  }

  hydrateStoryMessagesFromRoom(room.value, {
    forceReplace: true,
    scroll: true
  })

  if (room.value?.id && typeof mpStore.ensureRoomRuntime === 'function') {
    mpStore.ensureRoomRuntime(room.value.id, {
      includeStory: mpStore.isHost && isHistoricalRoomScenario(room.value)
    })
  }
  if (room.value?.id && room.value?.status === 'playing' && !mpStore.isHost && typeof mpStore.requestRoomRuntimeSync === 'function') {
    mpStore.requestRoomRuntimeSync(room.value.id, {
      reason: 'book_mounted'
    }).catch((error) => {
      console.warn('[MultiplayerBook] 进入联机正文后请求房主补同步失败:', error)
    })
  }

  const handleStoryUpdate = (msg) => {
    if (!isCurrentRoomPayload(msg?.roomId)) return

    const lastMessage = storyMessages.value[storyMessages.value.length - 1]
    const shouldSort = getStoryMessageTimestamp(msg) < getStoryMessageTimestamp(lastMessage)
    const changed = appendStoryMessagesUnique([msg], { sort: shouldSort })
    if (!changed) return

    if (isAiSystemMessage(msg)) {
      hasRoomAiResponse.value = true
    }
    scrollToBottom(storyScrollRef)
    scheduleHistoricalRuntimePersist('story_update')
  }

  const handleStoryMessagesReplaced = (payload) => {
    const roomId = Array.isArray(payload) ? null : payload?.roomId
    if (!isCurrentRoomPayload(roomId)) return

    const msgs = Array.isArray(payload) ? payload : payload?.messages
    if (!Array.isArray(msgs)) return

    const normalizedMessages = buildDedupedStoryMessages(msgs, { sort: true })
    
    storyMessages.value = normalizedMessages
    
    if (room.value) {
      room.value.storyMessages = [...normalizedMessages]
      room.value.storyPreviewMessages = normalizedMessages.slice(-MAX_STORY_PREVIEW_MESSAGES)
      if (room.value.scenario && room.value.scenario.runtimeState) {
        room.value.scenario.runtimeState.storyMessages = [...normalizedMessages]
      }
    }

    refreshAiResponseGate(storyMessages.value)
    scrollToBottom(storyScrollRef)
    scheduleHistoricalRuntimePersist('story_messages_replaced')
  }

  const handleTurnStateUpdate = (state) => {
    if (!isCurrentRoomPayload(state?.roomId)) return
    const normalizedExpectedUsers = normalizeTurnUserList(state?.expectedUsers || [])
    const normalizedSubmittedUsers = normalizeTurnUserList(state?.submittedUsers || [])
    const incomingPhase = String(state?.phase || '').trim().toLowerCase()
    const normalizedPhase = [TURN_PHASE_IDLE, TURN_PHASE_COLLECTING, TURN_PHASE_PROCESSING].includes(incomingPhase)
      ? incomingPhase
      : (normalizedExpectedUsers.length > 0 ? TURN_PHASE_COLLECTING : TURN_PHASE_IDLE)
    const startedAt = Number(state?.startedAt)
    const expiresAt = Number(state?.expiresAt)
    turnState.value = {
      phase: normalizedPhase,
      expectedUsers: normalizedExpectedUsers,
      submittedUsers: normalizedSubmittedUsers,
      startedAt: Number.isFinite(startedAt) ? startedAt : null,
      expiresAt: Number.isFinite(expiresAt) ? expiresAt : null
    }
    if (normalizedPhase === TURN_PHASE_COLLECTING) {
      setTurnCountdownByServer(expiresAt)
    } else {
      clearTurnCountdown()
    }
  }

  const handleDmGenerating = (payload) => {
    if (typeof payload === 'boolean') {
      isAiGenerating.value = payload
      generatingText.value = 'DM 正在思考中'
    } else if (payload && typeof payload === 'object') {
      if (!isCurrentRoomPayload(payload.roomId)) return
      isAiGenerating.value = !!payload.isGenerating
      generatingText.value = payload.text || 'DM 正在思考中'
    }
    if (isAiGenerating.value) {
      clearTurnCountdown()
      turnState.value = {
        ...turnState.value,
        phase: TURN_PHASE_PROCESSING,
        expiresAt: null
      }
    }
    scrollToBottom(storyScrollRef)
  }

  const handleVariableUpdate = (payload) => {
    if (!isCurrentRoomPayload(payload?.roomId)) return
    scheduleHistoricalRuntimePersist('variable_update')
  }

  const handleVariablesBatchUpdate = (payload) => {
    if (!isCurrentRoomPayload(payload?.roomId)) return
    scheduleHistoricalRuntimePersist('variables_batch_update')
  }

  const handleHostPrepareRuntimeSync = (payload = {}) => {
    if (!mpStore.isHost) return
    if (!isCurrentRoomPayload(payload?.roomId)) return
    submitRoomRuntimeSync(payload)
  }

  const socketHandlers = {
    story_update: handleStoryUpdate,
    story_messages_replaced: handleStoryMessagesReplaced,
    turn_state_update: handleTurnStateUpdate,
    dm_generating: handleDmGenerating,
    variable_update: handleVariableUpdate,
    variables_batch_update: handleVariablesBatchUpdate,
    host_prepare_runtime_sync: handleHostPrepareRuntimeSync,
    socket_connect: () => {
      syncDmWorkerBinding('socket_connect')
    },
    socket_disconnect: () => {
      clearDmWorkerBindingState()
      hostActionInFlightMap.clear()
      hostActionHandledAtMap.clear()
    }
  }

  if (mpStore.socket) {
    mpStore.socket.on('story_update', socketHandlers.story_update)
    mpStore.socket.on('story_messages_replaced', socketHandlers.story_messages_replaced)
    mpStore.socket.on('turn_state_update', socketHandlers.turn_state_update)
    mpStore.socket.on('dm_generating', socketHandlers.dm_generating)
    mpStore.socket.on('variable_update', socketHandlers.variable_update)
    mpStore.socket.on('variables_batch_update', socketHandlers.variables_batch_update)
    mpStore.socket.on('connect', socketHandlers.socket_connect)
    mpStore.socket.on('disconnect', socketHandlers.socket_disconnect)

    // 房主特有：处理玩家行动与房主补同步请求
    if (mpStore.isHost) {
      socketHandlers.host_process_action = handleHostProcessAction
      mpStore.socket.on('host_process_action', socketHandlers.host_process_action)
      mpStore.socket.on('host_prepare_runtime_sync', socketHandlers.host_prepare_runtime_sync)
      scheduleHistoricalRuntimePersist('host_mounted')
    }

    syncDmWorkerBinding('mounted')
  }

  window.__mpBookSocketHandlers = socketHandlers;
})

onUnmounted(() => {
  cancelSkillLongPress()
  clearRuntimePersistTimer()
  persistHistoricalRuntimeState('unmounted_flush')
  clearTurnCountdown()

  if (disconnectTicker) {
    clearInterval(disconnectTicker)
    disconnectTicker = null
  }

  if (typeof window !== 'undefined') {
    window.removeEventListener('room-rejoin-success', handleRoomRejoinSuccessEvent)
  }

  if (activeDmWorkerRoomId) {
    unregisterDmWorker(activeDmWorkerRoomId, 'component_unmounted')
  } else {
    clearDmWorkerHeartbeatTimer()
    clearDmWorkerBindingState()
  }
  hostActionInFlightMap.clear()
  hostActionHandledAtMap.clear()

  if (mpStore.socket && window.__mpBookSocketHandlers) {
    const handlers = window.__mpBookSocketHandlers;
    mpStore.socket.off('story_update', handlers.story_update)
    mpStore.socket.off('story_messages_replaced', handlers.story_messages_replaced)
    mpStore.socket.off('turn_state_update', handlers.turn_state_update)
    mpStore.socket.off('dm_generating', handlers.dm_generating)
    mpStore.socket.off('variable_update', handlers.variable_update)
    mpStore.socket.off('variables_batch_update', handlers.variables_batch_update)
    if (handlers.host_process_action) {
      mpStore.socket.off('host_process_action', handlers.host_process_action)
    }
    if (handlers.host_prepare_runtime_sync) {
      mpStore.socket.off('host_prepare_runtime_sync', handlers.host_prepare_runtime_sync)
    }
    if (handlers.socket_connect) {
      mpStore.socket.off('connect', handlers.socket_connect)
    }
    if (handlers.socket_disconnect) {
      mpStore.socket.off('disconnect', handlers.socket_disconnect)
    }
    delete window.__mpBookSocketHandlers;
  }
})

// ================= DM 调试面板 =================
const showDmSettings = ref(false)
const dmTab = ref('memory')
const editingMemory = ref([])
const lastSentPrompt = ref([])
const lastAiReply = ref('')

const DM_SUMMARY_RECORD_LIMIT = 12
const defaultDmSummaryPromptText = `你是联机跑团房主的本地剧情总结器。
你的输出只供房主后续 DM 上下文使用，不会直接展示给玩家。

请严格遵守：
1. 只总结已经发生的客观事实，不要续写剧情，不要代替玩家行动。
2. 优先保留：时间推进、地点变化、人物关系/状态变化、重要线索、未解决悬念、关键物品与变量变化。
3. 若同一事件已经在“已有本地总结”里出现，本次只补充新增变化，不要整段重复。
4. 使用简体中文输出，纯文本即可，不要 JSON，不要代码块，不要多余解释。
5. 重点写“后续 DM 必须记住的信息”，省略华丽修辞。
6. 如果本次没有新的长期信息，明确写“暂无新的长期信息”。

推荐输出结构：
【剧情长期总结】
- 事件推进：...
- 人物状态：...
- 线索与悬念：...
- 物品与变量：...
`
const dmSummaryPrompt = ref(defaultDmSummaryPromptText)
const dmSummaryRecords = ref([])
const isGeneratingDmSummary = ref(false)

function getDmSummaryPromptStorageKey(targetRoom = room.value) {
  const roomId = String(targetRoom?.id || '').trim()
  return roomId ? `dmSummaryPrompt_${roomId}` : ''
}

function getDmSummaryRecordsStorageKey(targetRoom = room.value) {
  const roomId = String(targetRoom?.id || '').trim()
  return roomId ? `dmSummaryRecords_${roomId}` : ''
}

function readStoredDmSummaryPrompt(targetRoom = room.value) {
  const storageKey = getDmSummaryPromptStorageKey(targetRoom)
  if (!storageKey) return defaultDmSummaryPromptText

  try {
    const cachedPrompt = localStorage.getItem(storageKey)
    return typeof cachedPrompt === 'string' && cachedPrompt.trim()
      ? cachedPrompt
      : defaultDmSummaryPromptText
  } catch (error) {
    console.warn('[MultiplayerBook] 读取本地总结提示词失败:', error)
    return defaultDmSummaryPromptText
  }
}

function loadStoredDmSummaryRecords(targetRoom = room.value) {
  const storageKey = getDmSummaryRecordsStorageKey(targetRoom)
  if (!storageKey) return []

  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || '[]')
    if (!Array.isArray(parsed)) return []

    return parsed
      .filter((item) => item && typeof item === 'object' && String(item.content || '').trim())
      .map((item) => ({
        id: String(item.id || `dm_summary_${Date.now()}`),
        createdAt: Number(item.createdAt || 0) || Date.now(),
        coveredMessageCount: Math.max(0, Number(item.coveredMessageCount || 0) || 0),
        sourceMessageCount: Math.max(0, Number(item.sourceMessageCount || 0) || 0),
        content: String(item.content || '').trim()
      }))
      .slice(-DM_SUMMARY_RECORD_LIMIT)
  } catch (error) {
    console.warn('[MultiplayerBook] 读取本地总结记录失败:', error)
    return []
  }
}

function persistDmSummaryPrompt(targetRoom = room.value, promptText = dmSummaryPrompt.value) {
  const storageKey = getDmSummaryPromptStorageKey(targetRoom)
  if (!storageKey) return

  try {
    const normalizedPrompt = String(promptText || '').trim()
    if (normalizedPrompt) {
      localStorage.setItem(storageKey, normalizedPrompt)
    } else {
      localStorage.removeItem(storageKey)
    }
  } catch (error) {
    console.warn('[MultiplayerBook] 保存本地总结提示词失败:', error)
  }
}

function persistDmSummaryRecords(targetRoom = room.value, records = dmSummaryRecords.value) {
  const storageKey = getDmSummaryRecordsStorageKey(targetRoom)
  if (!storageKey) return

  try {
    const normalizedRecords = (Array.isArray(records) ? records : [])
      .filter((item) => item && typeof item === 'object' && String(item.content || '').trim())
      .map((item) => ({
        id: String(item.id || `dm_summary_${Date.now()}`),
        createdAt: Number(item.createdAt || 0) || Date.now(),
        coveredMessageCount: Math.max(0, Number(item.coveredMessageCount || 0) || 0),
        sourceMessageCount: Math.max(0, Number(item.sourceMessageCount || 0) || 0),
        content: String(item.content || '').trim()
      }))
      .slice(-DM_SUMMARY_RECORD_LIMIT)

    if (normalizedRecords.length > 0) {
      localStorage.setItem(storageKey, JSON.stringify(normalizedRecords))
    } else {
      localStorage.removeItem(storageKey)
    }
  } catch (error) {
    console.warn('[MultiplayerBook] 保存本地总结记录失败:', error)
  }
}

function formatDmSummaryTime(timestamp = 0) {
  const safeTimestamp = Number(timestamp || 0)
  if (!Number.isFinite(safeTimestamp) || safeTimestamp <= 0) return '未知时间'
  const date = new Date(safeTimestamp)
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  const hh = String(date.getHours()).padStart(2, '0')
  const mi = String(date.getMinutes()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}`
}

function getLatestDmSummaryCoveredCount() {
  const lastRecord = Array.isArray(dmSummaryRecords.value) && dmSummaryRecords.value.length > 0
    ? dmSummaryRecords.value[dmSummaryRecords.value.length - 1]
    : null
  const coveredCount = Number(lastRecord?.coveredMessageCount || 0)
  return Number.isFinite(coveredCount) && coveredCount > 0 ? coveredCount : 0
}

function buildDmSummarySourceMessages(sourceMessages = storyMessages.value) {
  const messages = Array.isArray(sourceMessages) ? sourceMessages.filter(Boolean) : []
  if (messages.length === 0) return []

  const coveredCount = Math.min(messages.length, Math.max(0, getLatestDmSummaryCoveredCount()))
  const pendingMessages = messages.slice(coveredCount)
  return pendingMessages.length > 0 ? pendingMessages : []
}

const pendingDmSummaryMessageCount = computed(() => {
  return buildDmSummarySourceMessages(storyMessages.value).length
})

function buildDmSummaryContextText(targetRoom = room.value, limit = 4) {
  const safeLimit = Number.isFinite(Number(limit)) ? Math.max(1, Number(limit)) : 4
  const records = Array.isArray(dmSummaryRecords.value)
    ? dmSummaryRecords.value.filter((item) => String(item?.content || '').trim())
    : []

  return records
    .slice(-safeLimit)
    .map((record, index) => (
      `[总结${index + 1}｜${formatDmSummaryTime(record.createdAt)}｜覆盖至第${Number(record.coveredMessageCount || 0)}条]\n${String(record.content || '').trim()}`
    ))
    .join('\n\n')
}

function buildDmSummaryPromptMessages(targetRoom = room.value, sourceMessages = []) {
  const promptText = String(
    dmSummaryPrompt.value ||
    readStoredDmSummaryPrompt(targetRoom) ||
    defaultDmSummaryPromptText
  ).trim() || defaultDmSummaryPromptText

  const summaryContextText = buildDmSummaryContextText(targetRoom, 4)
  const storyText = (Array.isArray(sourceMessages) ? sourceMessages : [])
    .map((msg) => {
      const sanitizedMsgContent = sanitizeMultiplayerPromptText(msg?.content)
      if (!sanitizedMsgContent) return ''
      if (msg.role === 'system') return `[DM]: ${sanitizedMsgContent}`
      if (msg.role === 'player') return `[玩家 ${msg.authorName} (${msg.authorId})]: ${sanitizedMsgContent}`
      return `[${String(msg.role || 'unknown')}]: ${sanitizedMsgContent}`
    })
    .filter(Boolean)
    .join('\n')

  const userContent = [
    `房间：${String(targetRoom?.name || '未知房间')}`,
    `模式：${resolveRoomPlayMode(targetRoom) === SCENARIO_PLAY_MODE_IMMERSIVE ? '沉浸扮演' : '标准跑团'}`,
    summaryContextText ? `【已有本地总结】\n${summaryContextText}` : '',
    `【本次新增剧情片段】\n${storyText || '无'}`
  ].filter(Boolean).join('\n\n')

  return [
    { role: 'system', content: promptText },
    { role: 'user', content: userContent }
  ]
}

function resetDmSummaryPrompt() {
  soundManager.playClick()
  dmSummaryPrompt.value = defaultDmSummaryPromptText
}

function clearLocalDmSummaries() {
  soundManager.playClick()
  dmSummaryRecords.value = []
  persistDmSummaryRecords(room.value, [])
  if (dialog && typeof dialog.success === 'function') {
    dialog.success('已清空房主本地总结')
  } else if (dialog && typeof dialog.toast === 'function') {
    dialog.toast('已清空房主本地总结')
  }
}

async function generateLocalDmSummary() {
  if (isGeneratingDmSummary.value) return

  const sourceMessages = buildDmSummarySourceMessages(storyMessages.value)
  if (sourceMessages.length === 0) {
    if (dialog && typeof dialog.toast === 'function') {
      dialog.toast('暂无可纳入总结的新剧情')
    } else if (dialog && typeof dialog.alert === 'function') {
      dialog.alert('暂无可纳入总结的新剧情')
    }
    return
  }

  isGeneratingDmSummary.value = true
  try {
    const apiConfig = {
      ...appStore.currentApiConfig,
      skipPromptBuild: true,
      stream: false
    }
    const promptMessages = buildDmSummaryPromptMessages(room.value, sourceMessages)
    const response = await callAI(apiConfig, promptMessages)

    let summaryText = String(response?.content || response || '').trim()
    summaryText = normalizeRenderableFenceContent(stripMarkdownJsonFence(summaryText))
      .replace(/^["'“”]+|["'“”]+$/g, '')
      .trim()

    if (!summaryText) {
      throw new Error('AI 未返回有效总结')
    }

    const nextRecord = {
      id: `dm_summary_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      createdAt: Date.now(),
      coveredMessageCount: Array.isArray(storyMessages.value) ? storyMessages.value.length : sourceMessages.length,
      sourceMessageCount: sourceMessages.length,
      content: summaryText
    }

    dmSummaryRecords.value = [
      ...(Array.isArray(dmSummaryRecords.value) ? dmSummaryRecords.value.filter((item) => String(item?.content || '').trim()) : []),
      nextRecord
    ].slice(-DM_SUMMARY_RECORD_LIMIT)
    persistDmSummaryRecords(room.value, dmSummaryRecords.value)
    dmTab.value = 'summary'

    if (dialog && typeof dialog.success === 'function') {
      dialog.success('房主本地总结已生成')
    } else if (dialog && typeof dialog.toast === 'function') {
      dialog.toast('房主本地总结已生成')
    }
  } catch (error) {
    console.error('[MultiplayerBook] 生成房主本地总结失败:', error)
    if (dialog && typeof dialog.alert === 'function') {
      dialog.alert(`生成本地总结失败：${String(error?.message || error || '未知错误')}`)
    } else if (dialog && typeof dialog.toast === 'function') {
      dialog.toast('生成本地总结失败')
    }
  } finally {
    isGeneratingDmSummary.value = false
  }
}

const defaultDmPromptText = `你是一个专业的 TRPG 跑团 DM（地下城主）。
【当前剧本信息】
名称：{{scenarioName}}
背景故事：{{scenarioBackground}}
特殊规则：{{scenarioRules}}
关键线索：{{scenarioClues}}

【上下文剧情】
{{contextStory}}

【全体玩家当前状态】
{{playersStateInfo}}

【DM 核心职责与响应协议】
1. 根据玩家的行动，推进剧情发展，并以 DM 的口吻进行生动描述。绝对不要代替玩家行动或编造玩家角色的台词/行为。你必须时刻引导剧情，结合背景信息和剧本发展主线。
2. 记住并参考前面的聊天记录与剧情上下文。
3. 如果有需要判定的情况，直接使用玩家投掷的结果进行判定，如果不需要判定请直接无视玩家的投掷结果。
4. 【行动限制】玩家一切的行为都只能根据玩家目前现有的变量（如当前拥有的物品、技能、状态等）进行行动。如果玩家天马行空、凭空捏造能力或物品，DM 必须严厉禁止并且降下惩罚（如扣除血量或遭遇意外）。
5. 【多人互动机制】你需要关注到队伍中的**每一位玩家**。
   - 当某玩家行动时，其他玩家可能在旁观或有自己的小动作，请在剧情描述中适当给未行动的玩家分配镜头（例如描述他们的表情、状态或所处环境的变化）。
   - 在合适的剧情节点，主动抛出事件或疑问引导其他玩家参与互动。
6. 【强制输出格式】
你**必须且只能**输出一个 JSON 格式的对象，不要输出任何额外的解释或对话。JSON 的结构严格如下：
\`\`\`json
{
  "content": "你的剧情描述。",
  "nextTurn": "接下来可以行动的用户ID，多个ID用逗号分隔（如 ID1,ID2），如果所有人可自由抢答则填 ALL",
  "varPatch": [
    { "userId": "受影响的玩家ID", "varName": "HP", "newValue": "30/100" },
    { "userId": "受影响的玩家ID", "varName": "获得的物品", "newValue": "古旧的微光长剑" }
  ]
}
\`\`\`
- \`content\`：包含生动的剧情描述、NPC对话、环境变化等，支持 Markdown 格式。
- \`nextTurn\`：必须指定本轮需要参与互动的玩家。当前刚行动完的玩家是：{{currentActionUser}}。
- \`varPatch\`：如果剧情中玩家的状态发生了改变（如受伤、消耗魔力、获得新物品、失去物品、属性提升等），必须在这里记录。如果没有变动，请返回空数组 []。
`

const defaultImmersiveDmPromptText = `你是一个专业的 TRPG 跑团 DM（地下城主），当前为【沉浸扮演模式】。
【当前剧本信息】
名称：{{scenarioName}}
背景故事：{{scenarioBackground}}
特殊规则：{{scenarioRules}}
关键线索：{{scenarioClues}}

【上下文剧情】
{{contextStory}}

【全体玩家当前状态】
{{playersStateInfo}}

【沉浸扮演模式强约束】
1. 玩家行动不会显示在公共剧情不要泄露任何玩家私密互动内容（不在其他玩家视野内/不可被感知到的行动为私密行动）。
2. 【公共剧情】：禁止描绘任何玩家的个体行动或私密对话。公共剧情只能侧重于宏观环境变化、世界性事件、显眼的NPC行为、或者所有人都能直观看到的群体性现象。
3. 【私有视角剧情（核心）】：重点的剧情交互必须在各个玩家的“私有视角”内输出，让玩家以第一人称感受剧情反馈。
   - 例如：角色A与NPC在私下交谈，交谈的详细内容只能写在角色A的私有视角中。
   - 距离控制：如果角色B在远处，角色B的私有视角只能写“你在远处隐约听到了角色A在与NPC交谈”或“你看到他们似乎在密谋什么”，绝不能把具体对话内容泄露给角色B。
   - 每个角色的私有视角必须且仅限该角色“当前感知、听觉、视觉可及的信息”，严禁越权泄露其他角色的行动和隐私。
4. 变量更新必须写入 varPatch，且由系统按可见性分发：普通玩家仅看到自己的变量更新，房主可看到全量调试视角。
5. 绝对不要代替玩家行动或编造玩家角色的台词/行为；只描述世界反馈、NPC、环境变化和结果。
6. 【强制输出格式】
你必须且只能输出一个 JSON 对象，不要输出任何额外解释。结构如下：
\`\`\`json
{
  "contentPublic": "公共可见剧情正文（Markdown）",
  "characterViews": {
    "角色ID或角色名": "仅该角色可见的私有视角剧情（Markdown）"
  },
  "nextTurn": "接下来可行动玩家ID，多个用逗号分隔，或 ALL",
  "varPatch": [
    { "userId": "受影响玩家ID", "varName": "HP", "newValue": "30/100" }
  ]
}
\`\`\`
- \`contentPublic\`：所有玩家可见的公共剧情。没有公共剧情时返回空字符串 ""。
- \`characterViews\`：角色私有剧情映射；Key 可使用“角色ID”或“角色名”（系统会双向兼容），无私有剧情可返回空对象 {}。
- \`nextTurn\`：必须指定下一轮可行动玩家。当前刚行动完的玩家是：{{currentActionUser}}。
- \`varPatch\`：变量变更数组；无变更时返回 []。
`

const DM_PROMPT_RULES_TOKEN = '特殊规则：{{scenarioRules}}'
const DM_PROMPT_CLUES_TOKEN = '关键线索：{{scenarioClues}}'

function ensureDmPromptContainsScenarioClues(promptText) {
  const text = String(promptText ?? '')
  if (!text.trim()) return text
  if (text.includes('{{scenarioClues}}')) return text

  if (text.includes(DM_PROMPT_RULES_TOKEN)) {
    return text.replace(DM_PROMPT_RULES_TOKEN, `${DM_PROMPT_RULES_TOKEN}\n${DM_PROMPT_CLUES_TOKEN}`)
  }

  if (text.includes('{{scenarioRules}}')) {
    return text.replace('{{scenarioRules}}', `{{scenarioRules}}\n${DM_PROMPT_CLUES_TOKEN}`)
  }

  return `${text}\n${DM_PROMPT_CLUES_TOKEN}`
}

function formatScenarioClues(clues = []) {
  if (!Array.isArray(clues) || clues.length === 0) return '无'

  const lines = clues
    .map((clue, index) => {
      const name = String(clue?.name || '').trim()
      const content = String(clue?.content || '').trim()
      if (!name && !content) return ''
      if (name && content) return `${index + 1}. ${name}：${content}`
      return `${index + 1}. ${name || content}`
    })
    .filter(Boolean)

  return lines.length > 0 ? lines.join('\n') : '无'
}

function resolvePromptProfileKeyByMode(playMode) {
  return normalizeRoomPlayMode(playMode) === SCENARIO_PLAY_MODE_IMMERSIVE
    ? 'immersive'
    : 'default'
}

function getLegacyDmPromptStorageKey(targetRoom = room.value) {
  return targetRoom?.id ? `dmPrompt_${targetRoom.id}` : ''
}

function getDmPromptStorageKey(targetRoom = room.value, promptProfileKey = resolvePromptProfileKeyByMode(resolveRoomPlayMode(targetRoom))) {
  const roomId = String(targetRoom?.id || '').trim()
  if (!roomId) return ''
  const safeProfileKey = promptProfileKey === 'immersive' ? 'immersive' : 'default'
  return `dmPrompt_${roomId}_${safeProfileKey}`
}

function getDefaultPromptByProfile(promptProfileKey = 'default') {
  if (promptProfileKey === 'immersive') {
    return ensureDmPromptContainsScenarioClues(defaultImmersiveDmPromptText)
  }
  return ensureDmPromptContainsScenarioClues(defaultDmPromptText)
}

function ensurePromptByModeContainsClues(promptText, promptProfileKey = 'default') {
  const normalizedPrompt = ensureDmPromptContainsScenarioClues(promptText)
  if (String(normalizedPrompt || '').trim()) return normalizedPrompt
  return getDefaultPromptByProfile(promptProfileKey)
}

function readCachedDmPrompt(targetRoom = room.value, promptProfileKey = resolvePromptProfileKeyByMode(resolveRoomPlayMode(targetRoom))) {
  const storageKey = getDmPromptStorageKey(targetRoom, promptProfileKey)
  if (storageKey) {
    const cachedPrompt = localStorage.getItem(storageKey)
    if (typeof cachedPrompt === 'string' && cachedPrompt.trim()) {
      const normalizedPrompt = ensurePromptByModeContainsClues(cachedPrompt, promptProfileKey)
      if (normalizedPrompt !== cachedPrompt) {
        localStorage.setItem(storageKey, normalizedPrompt)
      }
      return normalizedPrompt
    }
  }

  if (promptProfileKey === 'default') {
    const legacyKey = getLegacyDmPromptStorageKey(targetRoom)
    const legacyPrompt = legacyKey ? localStorage.getItem(legacyKey) : ''
    if (typeof legacyPrompt === 'string' && legacyPrompt.trim()) {
      const normalizedLegacyPrompt = ensurePromptByModeContainsClues(legacyPrompt, 'default')
      if (storageKey) {
        localStorage.setItem(storageKey, normalizedLegacyPrompt)
      }
      if (legacyKey && normalizedLegacyPrompt !== legacyPrompt) {
        localStorage.setItem(legacyKey, normalizedLegacyPrompt)
      }
      return normalizedLegacyPrompt
    }
  }

  return ''
}

function readScenarioDmPrompt(targetRoom = room.value, promptProfileKey = resolvePromptProfileKeyByMode(resolveRoomPlayMode(targetRoom))) {
  const scenarioPrompts = targetRoom?.scenario?.dmPrompts
  if (scenarioPrompts && typeof scenarioPrompts === 'object') {
    const scenarioPrompt = scenarioPrompts[promptProfileKey]
    if (typeof scenarioPrompt === 'string' && scenarioPrompt.trim()) {
      return ensurePromptByModeContainsClues(scenarioPrompt, promptProfileKey)
    }
  }

  if (promptProfileKey === 'default') {
    const legacyScenarioPrompt = targetRoom?.scenario?.dmPrompt
    if (typeof legacyScenarioPrompt === 'string' && legacyScenarioPrompt.trim()) {
      return ensurePromptByModeContainsClues(legacyScenarioPrompt, 'default')
    }
  }

  return ''
}

function resolveDmPromptByPriority(targetRoom = room.value) {
  const roomPlayMode = resolveRoomPlayMode(targetRoom)
  const promptProfileKey = resolvePromptProfileKeyByMode(roomPlayMode)

  const cachedPrompt = readCachedDmPrompt(targetRoom, promptProfileKey)
  if (cachedPrompt.trim()) return cachedPrompt

  const scenarioPrompt = readScenarioDmPrompt(targetRoom, promptProfileKey)
  if (scenarioPrompt.trim()) return scenarioPrompt

  return getDefaultPromptByProfile(promptProfileKey)
}

function syncDmPromptByRoom(targetRoom = room.value) {
  customDmPrompt.value = resolveDmPromptByPriority(targetRoom)
}

const customDmPrompt = ref(defaultDmPromptText)

// 使用 "getter 数组" 写法，Vue 会逐项用 === 比较 id 与 playMode 这两个原始值，
// 避免因为 room.value 引用变化（如 socket 推送房间更新）而误触发，
// 否则会在用户编辑 DM/总结提示词但尚未点击"保存"时把输入重置回默认值。
watch(
  [() => room.value?.id, () => resolveRoomPlayMode(room.value)],
  ([newRoomId], [oldRoomId]) => {
    syncDmPromptByRoom(room.value)
    // 仅在房间真正切换时才重置总结记录，避免覆盖未保存的编辑
    if (newRoomId !== oldRoomId) {
      dmSummaryPrompt.value = readStoredDmSummaryPrompt(room.value)
      dmSummaryRecords.value = loadStoredDmSummaryRecords(room.value)
    }
  },
  { immediate: true }
)

// 用序列化字符串作为 watch 源，避免 socket 推送 update_room 时 scenario 变成新引用
// 而误触发，从而把用户在 DM 设置面板里未保存的输入重置回剧本默认值。
// 同时在 DM 设置面板打开时不强制重置，让用户的编辑保持有效。
watch(() => {
  try {
    return JSON.stringify(room.value?.scenario?.dmPrompts ?? null)
  } catch (_) {
    return ''
  }
}, () => {
  if (showDmSettings.value) return
  const roomPlayMode = resolveRoomPlayMode(room.value)
  const promptProfileKey = resolvePromptProfileKeyByMode(roomPlayMode)
  const cachedPrompt = readCachedDmPrompt(room.value, promptProfileKey)
  if (!cachedPrompt.trim()) {
    syncDmPromptByRoom(room.value)
  }
})

watch(() => String(room.value?.scenario?.dmPrompt || ''), () => {
  if (showDmSettings.value) return
  const roomPlayMode = resolveRoomPlayMode(room.value)
  const promptProfileKey = resolvePromptProfileKeyByMode(roomPlayMode)
  if (promptProfileKey !== 'default') return

  const cachedPrompt = readCachedDmPrompt(room.value, 'default')
  if (!cachedPrompt.trim()) {
    syncDmPromptByRoom(room.value)
  }
})

function openDmSettings() {
  soundManager.playClick()
  customDmPrompt.value = resolveDmPromptByPriority(room.value)
  dmSummaryPrompt.value = readStoredDmSummaryPrompt(room.value)
  dmSummaryRecords.value = loadStoredDmSummaryRecords(room.value)
  editingMemory.value = JSON.parse(JSON.stringify(storyMessages.value.slice(-20)))
  showDmSettings.value = true
}

function resetDmPrompt() {
  soundManager.playClick()
  const roomPlayMode = resolveRoomPlayMode(room.value)
  const promptProfileKey = resolvePromptProfileKeyByMode(roomPlayMode)
  customDmPrompt.value = getDefaultPromptByProfile(promptProfileKey)
}

function saveDmSettings() {
  soundManager.playClick()
  // 1. 保存 Prompt（优先房间级缓存）
  const roomPlayMode = resolveRoomPlayMode(room.value)
  const promptProfileKey = resolvePromptProfileKeyByMode(roomPlayMode)
  const normalizedPrompt = ensurePromptByModeContainsClues(customDmPrompt.value, promptProfileKey)
  customDmPrompt.value = normalizedPrompt

  const storageKey = getDmPromptStorageKey(room.value, promptProfileKey)
  if (storageKey) {
    if (normalizedPrompt.trim()) {
      localStorage.setItem(storageKey, normalizedPrompt)
    } else {
      localStorage.removeItem(storageKey)
    }
  }

  if (promptProfileKey === 'default') {
    const legacyKey = getLegacyDmPromptStorageKey(room.value)
    if (legacyKey) {
      if (normalizedPrompt.trim()) {
        localStorage.setItem(legacyKey, normalizedPrompt)
      } else {
        localStorage.removeItem(legacyKey)
      }
    }
  }

  persistDmSummaryPrompt(room.value, dmSummaryPrompt.value)

  // 2. 保存并同步记忆
  if (mpStore.socket) {
    // 因为编辑的只是最后 20 条，我们要拼回完整记录里
    const originalLength = storyMessages.value.length
    const editLength = editingMemory.value.length
    const unchanged = storyMessages.value.slice(0, originalLength - editLength)
    const newMsgs = [...unchanged, ...editingMemory.value]
    
    mpStore.socket.emit('update_story_messages', { roomId: room.value.id, messages: newMsgs })
    storyMessages.value = [...newMsgs]
    if (room.value) {
      room.value.storyMessages = [...newMsgs]
      room.value.storyPreviewMessages = newMsgs.slice(-MAX_STORY_PREVIEW_MESSAGES)
      if (room.value.scenario && room.value.scenario.runtimeState) {
        room.value.scenario.runtimeState.storyMessages = [...newMsgs]
      }
    }
    scheduleHistoricalRuntimePersist('dm_save_settings')
  }
  showDmSettings.value = false
  if (dialog && typeof dialog.success === 'function') {
    dialog.success('DM 设置已保存，剧情记忆修改已同步')
  } else if (dialog && typeof dialog.show === 'function') {
    dialog.show('DM 设置已保存，剧情记忆修改已同步')
  } else {
    console.log('DM 设置已保存，剧情记忆修改已同步')
  }
}

function rememberHostActionHandled(actionId) {
  const safeActionId = String(actionId || '').trim()
  if (!safeActionId) return
  hostActionHandledAtMap.set(safeActionId, Date.now())

  if (hostActionHandledAtMap.size <= HOST_ACTION_DEDUP_MAX_TRACK) return
  const sortedEntries = Array.from(hostActionHandledAtMap.entries())
    .sort((left, right) => Number(left[1] || 0) - Number(right[1] || 0))
  const removeCount = Math.max(0, sortedEntries.length - Math.floor(HOST_ACTION_DEDUP_MAX_TRACK * 0.6))
  for (let index = 0; index < removeCount; index += 1) {
    hostActionHandledAtMap.delete(sortedEntries[index][0])
  }
}

function compactPromptInlineText(rawValue, maxLength = 80) {
  const text = String(rawValue ?? '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return ''
  if (!Number.isFinite(Number(maxLength)) || Number(maxLength) <= 0) return text
  return text.length > Number(maxLength) ? `${text.slice(0, Number(maxLength))}…` : text
}

function getAdaptiveDmPromptBudget(playerCount = 1, isFallback = false) {
  const safeCount = Math.max(1, Number(playerCount) || 1)
  const heavyRoom = safeCount >= 5
  const mediumRoom = safeCount >= 3

  const baseBudget = {
    historyLimit: heavyRoom ? 10 : (mediumRoom ? 14 : 20),
    maxExtraVars: heavyRoom ? 6 : 10,
    maxCustomStats: heavyRoom ? 6 : 10,
    maxSkills: heavyRoom ? 4 : (mediumRoom ? 6 : 8),
    maxTextLength: heavyRoom ? 48 : 80
  }

  if (!isFallback) return baseBudget

  return {
    historyLimit: Math.max(6, Math.floor(baseBudget.historyLimit * 0.6)),
    maxExtraVars: Math.max(3, Math.floor(baseBudget.maxExtraVars * 0.5)),
    maxCustomStats: Math.max(4, Math.floor(baseBudget.maxCustomStats * 0.6)),
    maxSkills: Math.max(2, Math.floor(baseBudget.maxSkills * 0.5)),
    maxTextLength: Math.max(32, Math.floor(baseBudget.maxTextLength * 0.75))
  }
}

function buildDmMessagesForAction({ targetRoom, actionMsg, budget, promptTemplate }) {
  const safeBudget = budget || getAdaptiveDmPromptBudget(partyMembers.value.length, false)

  let playersStateInfo = ''
  partyMembers.value.forEach((p) => {
    const charData = targetRoom?.scenario?.pregenCharacters?.find(c => c.id === p.charId) || {}
    const allVars = getCharAllVarsFromRoom(targetRoom, p.userId, p.username)
    const finalHp = allVars['HP'] || `${p.hp}/${p.maxHp}`
    const finalMp = allVars['MP'] || `${p.mp}/${p.maxMp}`

    playersStateInfo += `\n--- 玩家：${p.username} | 角色：${p.charName} (${charData.race || '未知种族'} ${charData.class || '未知职业'}) ---\n`
    playersStateInfo += `HP: ${compactPromptInlineText(finalHp, safeBudget.maxTextLength)}, MP: ${compactPromptInlineText(finalMp, safeBudget.maxTextLength)}\n`

    const extraVarsEntries = Object.keys(allVars)
      .filter(key => key !== 'HP' && key !== 'MP')
      .slice(0, safeBudget.maxExtraVars)
      .map((key) => `${compactPromptInlineText(key, 20)}(${compactPromptInlineText(allVars[key], safeBudget.maxTextLength)})`)
    if (extraVarsEntries.length > 0) {
      playersStateInfo += `动态变量: ${extraVarsEntries.join(', ')}\n`
    }

    if (Array.isArray(charData.customStats) && charData.customStats.length > 0) {
      const compactStats = charData.customStats
        .slice(0, safeBudget.maxCustomStats)
        .map((stat) => `${compactPromptInlineText(stat?.name, 20)}(${compactPromptInlineText(stat?.value, 18)})`)
      if (compactStats.length > 0) {
        playersStateInfo += `初始属性: ${compactStats.join(', ')}\n`
      }
    }

    if (Array.isArray(charData.skills) && charData.skills.length > 0) {
      const visibleSkills = charData.skills.slice(0, safeBudget.maxSkills).map((skill) => {
        const name = compactPromptInlineText(skill?.name, 22) || '未知技能'
        const cost = compactPromptInlineText(skill?.cost, 16) || '无'
        const effect = compactPromptInlineText(skill?.effect, safeBudget.maxTextLength)
        return `${name}(耗:${cost}${effect ? `,效:${effect}` : ''})`
      })
      if (visibleSkills.length > 0) {
        const omittedCount = Math.max(0, charData.skills.length - visibleSkills.length)
        playersStateInfo += `技能: ${visibleSkills.join(' | ')}${omittedCount > 0 ? ` | ...其余${omittedCount}项省略` : ''}\n`
      }
    }
  })

  const diceRulesText = targetRoom?.scenario?.diceRules || 'D20'
  const fullRules = (targetRoom?.scenario?.specialRules || '') + `\n检定骰子规则：${diceRulesText}`

  const recentStory = storyMessages.value.slice(-safeBudget.historyLimit)
  let contextStoryText = ''
  const localSummaryText = buildDmSummaryContextText(targetRoom, 4)

  if (localSummaryText) {
    contextStoryText += `[房主本地总结]\n${localSummaryText}\n\n`
  }

  for (const msg of recentStory) {
    const sanitizedMsgContent = sanitizeMultiplayerPromptText(msg.content)
    if (!sanitizedMsgContent) continue

    if (msg.role === 'system') {
      contextStoryText += `[DM]: ${sanitizedMsgContent}\n`
    } else if (msg.role === 'player') {
      contextStoryText += `[玩家 ${msg.authorName} (${msg.authorId})]: ${sanitizedMsgContent}\n`
    }
  }

  const sanitizedActionContent = sanitizeMultiplayerPromptText(actionMsg?.content)
  const triggeredScenarioClues = filterTriggeredScenarioClues(targetRoom?.scenario?.clues || [], {
    room: targetRoom,
    currentInputText: sanitizedActionContent,
    recentStoryMessages: recentStory
  })

  if (sanitizedActionContent && !recentStory.find(m => m.id === actionMsg.id)) {
    contextStoryText += `[玩家 ${actionMsg.authorName} (${actionMsg.authorId})]: ${sanitizedActionContent}\n`
  }

  let sysPrompt = promptTemplate
    .replace('{{scenarioName}}', targetRoom?.scenario?.name || '自由探索')
    .replace('{{scenarioBackground}}', targetRoom?.scenario?.background || '无')
    .replace('{{scenarioRules}}', fullRules)
    .replace('{{scenarioClues}}', formatScenarioClues(triggeredScenarioClues))
    .replace('{{contextStory}}', contextStoryText.trim() || '无')
    .replace('{{playersStateInfo}}', playersStateInfo)
    .replace('{{currentActionUser}}', `${actionMsg.authorName} (ID: ${actionMsg.authorId})`)

  const messages = [
    { role: 'system', content: sysPrompt },
    { role: 'user', content: `[玩家 ${actionMsg.authorName} (${actionMsg.authorId})]: ${sanitizedActionContent || '沉默'}` }
  ]

  return { messages, budget: safeBudget }
}

function escapeStatusHtml(value) {
  const escapeMap = {
    '&': '\x26amp;',
    '<': '\x26lt;',
    '>': '\x26gt;',
    '"': '\x26quot;',
    "'": '\x26#39;'
  }
  return String(value ?? '').replace(/[&<>"']/g, (char) => escapeMap[char] || char)
}

function normalizeStatusPatchValue(value) {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  try {
    return JSON.stringify(value)
  } catch (_) {
    return String(value)
  }
}

function parseStatusNumericValue(value) {
  const text = normalizeStatusPatchValue(value)
  if (!text) return null

  const ratioMatch = text.match(/^([-+]?\d+(?:\.\d+)?)\s*\/\s*([-+]?\d+(?:\.\d+)?)$/)
  if (ratioMatch) {
    const numerator = Number(ratioMatch[1])
    return Number.isFinite(numerator) ? numerator : null
  }

  const normalizedNumericText = text.replace(/[,\s，]/g, '')
  if (!/^[-+]?\d+(?:\.\d+)?$/.test(normalizedNumericText)) return null
  const parsed = Number(normalizedNumericText)
  return Number.isFinite(parsed) ? parsed : null
}

function classifyStatusRuneType(varName, newValue, patch = {}) {
  const oldValue = patch.oldValue ?? patch.prevValue ?? patch.beforeValue ?? patch.fromValue ?? patch.lastValue ?? patch.previousValue ?? patch['旧值'] ?? patch['原值']
  const oldNumber = parseStatusNumericValue(oldValue)
  const newNumber = parseStatusNumericValue(newValue)

  if (oldNumber !== null && newNumber !== null) {
    if (newNumber > oldNumber) return 'up'
    if (newNumber < oldNumber) return 'down'
    return 'neutral'
  }

  const combinedText = `${String(varName ?? '')} ${String(newValue ?? '')}`.toLowerCase()
  const riseKeywords = ['增加', '提升', '恢复', '回复', '获得', '解锁', '强化', 'gain', 'heal', 'up']
  const declineKeywords = ['减少', '降低', '扣除', '失去', '受伤', '损坏', '衰减', 'debuff', 'down', 'lost']

  if (riseKeywords.some(keyword => combinedText.includes(keyword))) return 'up'
  if (declineKeywords.some(keyword => combinedText.includes(keyword))) return 'down'
  return 'neutral'
}

function getStatusRuneMeta(type = 'neutral') {
  if (type === 'up') {
    return { icon: 'fa-arrow-up', label: '提升' }
  }
  if (type === 'down') {
    return { icon: 'fa-arrow-down', label: '下降' }
  }
  return { icon: 'fa-minus', label: '中性' }
}

function buildStatusUpdateRuneBlock(varPatch = []) {
  const safePatchList = Array.isArray(varPatch) ? varPatch : []
  if (safePatchList.length === 0) return ''

  const playerGroups = {}
  safePatchList.forEach((entry) => {
    const patch = entry && typeof entry === 'object' ? entry : {}
    const targetIdentifier = patch.userId ?? patch.userid ?? patch.userID ?? patch.username ?? patch.user ?? patch.targetUserId ?? patch['玩家ID'] ?? patch['玩家']
    const matchedPartyMember = resolvePartyMemberByIdentifier(targetIdentifier)
    const nameDisplay = matchedPartyMember ? matchedPartyMember.username : (targetIdentifier || '未知玩家')
    
    if (!playerGroups[nameDisplay]) {
      playerGroups[nameDisplay] = []
    }
    playerGroups[nameDisplay].push(patch)
  })

  const groupHtmls = Object.keys(playerGroups).map((playerName) => {
    const patches = playerGroups[playerName]
    const safeName = escapeStatusHtml(playerName)
    
    const renderPatch = (patch) => {
      const varName = patch.varName ?? patch.varname ?? patch.key ?? patch.name ?? patch['变量名'] ?? '未知变量'
      const newValue = normalizeStatusPatchValue(patch.newValue ?? patch.value ?? patch['新值'] ?? patch['变量值'] ?? '')
      const safeVarName = escapeStatusHtml(varName)
      const safeNewValue = escapeStatusHtml(newValue || '（空）')
      const runeType = classifyStatusRuneType(varName, newValue, patch)
      const runeMeta = getStatusRuneMeta(runeType)

      return `<div class="status-rune-item status-rune-${runeType}">
        <span class="status-rune-icon"><i class="fas ${runeMeta.icon}"></i></span>
        <span class="status-rune-text">
          <strong class="status-rune-player">${safeName}</strong>
          <span class="status-rune-desc">的</span>
          <strong class="status-rune-var">${safeVarName}</strong>
          <span class="status-rune-desc">变更为</span>
          <strong class="status-rune-value">${safeNewValue}</strong>
        </span>
        <span class="status-rune-tag">${runeMeta.label}</span>
      </div>`
    }

    if (patches.length <= 1) {
      return renderPatch(patches[0])
    }

    const latestPatch = patches[patches.length - 1]
    const summaryHtml = renderPatch(latestPatch)
    const hiddenPatchesHtml = patches.slice(0, patches.length - 1).map(renderPatch).join('\n')
    
    return `<details class="status-rune-group">
      <summary class="status-rune-summary">
        ${summaryHtml}
        <div class="status-rune-expand-hint"><i class="fas fa-chevron-down"></i> 还有 ${patches.length - 1} 项更新</div>
      </summary>
      <div class="status-rune-group-content">
        ${hiddenPatchesHtml}
      </div>
    </details>`
  }).join('\n')

  return `\n\n<div class="status-update-rune-panel">
  <div class="status-update-rune-title">
    <i class="fas fa-gem"></i>
    <span>状态更新</span>
  </div>
  <div class="status-update-rune-list">
${groupHtmls}
  </div>
</div>`
}

async function resendLastAction() {
  if (isAiGenerating.value) {
    if (dialog && typeof dialog.toast === 'function') {
      dialog.toast('当前已有一次 DM 生成正在进行，请稍候再试。')
    } else if (dialog && typeof dialog.alert === 'function') {
      dialog.alert('当前已有一次 DM 生成正在进行，请稍候再试。')
    } else {
      console.warn('[MultiplayerBook] 已阻止重复触发重新生成：DM 仍在生成中')
    }
    return
  }
  
  soundManager.playClick()
  
  const targetRoom = room.value
  let lastPlayerMsg = null
  let truncateIndex = -1

  const currentMyUsername = partyMembers.value.find(p => String(p.userId) === String(mpStore.myUserId))?.username || mpStore.myUsername || '未知玩家'
  const currentMyAvatarUrl = partyMembers.value.find(p => String(p.userId) === String(mpStore.myUserId))?.avatarUrl || ''

  // 1. 优先尝试从本次发送给 AI 的 Prompt 中找最近的玩家行动
  if (lastSentPrompt.value && lastSentPrompt.value.length > 0) {
    const reversedPrompt = [...lastSentPrompt.value].reverse()
    const lastUserPrompt = reversedPrompt.find(m => m.role === 'user')
    if (lastUserPrompt) {
      lastPlayerMsg = {
        id: `resend_${Date.now()}`,
        role: 'player',
        content: lastUserPrompt.content,
        roomId: targetRoom.id,
        username: currentMyUsername,
        avatarUrl: currentMyAvatarUrl
      }
    }
  }

  // 2. 如果没找到，尝试从公屏消息里找
  const lastPlayerMsgIdx = storyMessages.value.findLastIndex(m => m.role === 'player' || (m.role === 'system' && m.content.startsWith('【玩家行动】')))
  if (lastPlayerMsgIdx !== -1) {
    if (!lastPlayerMsg) {
      lastPlayerMsg = storyMessages.value[lastPlayerMsgIdx]
      // 如果是隐藏的玩家行动，需要提取出来
      if (lastPlayerMsg.role === 'system' && lastPlayerMsg.content.startsWith('【玩家行动】')) {
        const actionContent = lastPlayerMsg.content.replace('【玩家行动】', '').trim()
        lastPlayerMsg = {
          id: `resend_${Date.now()}`,
          role: 'player',
          content: actionContent,
          roomId: targetRoom.id,
          username: currentMyUsername, // 补充 username，防止界面显示 undefined
          avatarUrl: currentMyAvatarUrl // 补充 avatarUrl
        }
      }
    }
    truncateIndex = lastPlayerMsgIdx
  } else {
    // 沉浸模式下公屏没有 player 消息，截断到最后一个 system 消息之前
    const lastSysIdx = storyMessages.value.findLastIndex(m => m.role === 'system' && m.source !== 'ai_public')
    if (lastSysIdx !== -1) {
      truncateIndex = lastSysIdx - 1
    }
    
    // 如果是沉浸模式并且已经找到了要截断的位置，说明之前有行动（即使不在公屏中）
    // 此时就算 lastPlayerMsg 为空，也应当允许重新生成，因为可能是基于之前的状态继续
    if (!lastPlayerMsg && lastSysIdx !== -1) {
       lastPlayerMsg = {
          id: `resend_immersion_${Date.now()}`,
          role: 'player',
          content: '继续', // 提供一个默认内容以绕过检查
          roomId: targetRoom.id,
          username: currentMyUsername, // 补充 username，防止界面显示 undefined
          avatarUrl: currentMyAvatarUrl // 补充 avatarUrl
        }
    }
  }

  if (!lastPlayerMsg) {
    dialog.alert('未找到玩家发出的行动，无法重新生成。')
    return
  }
  
  // 截断该玩家行动之后的所有系统回复
  let newMsgs = storyMessages.value
  if (truncateIndex >= 0) {
    newMsgs = storyMessages.value.slice(0, truncateIndex + 1)
  } else if (truncateIndex === -1 && storyMessages.value.length > 0) {
    newMsgs = []
  }
  
  showDmSettings.value = false
  
  // 【关键修复】本地必须先更新消息列表，否则 AI 获取到的上下文还是包含旧的 DM 回复
  storyMessages.value = [...newMsgs]
  if (room.value) {
    room.value.storyMessages = [...newMsgs]
    room.value.storyPreviewMessages = newMsgs.slice(-MAX_STORY_PREVIEW_MESSAGES)
    if (room.value.scenario && room.value.scenario.runtimeState) {
      room.value.scenario.runtimeState.storyMessages = [...newMsgs]
    }
  }
  
  // 发送给服务器强制同步新的截断历史
  mpStore.socket.emit('update_story_messages', { roomId: room.value.id, messages: newMsgs })
  scheduleHistoricalRuntimePersist('resend_last_action')
  
  // 重新触发 AI，并且在本地和远端都显示“房主正在请求重新生成”的动画
  isAiGenerating.value = true
  generatingText.value = '房主正在请求重新生成'
  
  // 发送给后端的 dm_generating 状态可以带上自定义文本
  mpStore.socket.emit('dm_generating', { isGenerating: true, text: '房主正在请求重新生成' })
  
  const manualResendActionId = `manual_resend_${String(lastPlayerMsg?.id || 'unknown')}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  handleHostProcessAction({
    actionMsg: {
      ...lastPlayerMsg,
      id: manualResendActionId
    },
    room: room.value,
    allowOutOfTurnReply: true,
    forceActionId: manualResendActionId
  })
}

// ================= 房主 API 作 DM 核心逻辑 =================
async function handleHostProcessAction(payload = {}) {
  const safePayload = payload && typeof payload === 'object' ? payload : {}
  const actionMsg = safePayload.actionMsg
  const incomingRoomId = String(safePayload.roomId || safePayload.room?.id || '').trim()
  if (incomingRoomId && !isCurrentRoomPayload(incomingRoomId)) return

  const targetRoom = safePayload.room && typeof safePayload.room === 'object'
    ? safePayload.room
    : room.value

  const allowOutOfTurnReply = safePayload.allowOutOfTurnReply === true || safePayload.allowOutOfTurn === true
  const normalizedActionId = String(
    safePayload.forceActionId || safePayload.actionId || actionMsg?.id || ''
  ).trim()

  console.log('房主收到玩家行动需要处理:', {
    actionId: normalizedActionId || null,
    actionMsg,
    relayMode: safePayload.room ? 'full' : 'light'
  })

  if (!actionMsg || typeof actionMsg !== 'object' || !targetRoom || !mpStore.socket) return

  if (!allowOutOfTurnReply && normalizedActionId) {
    const inFlightAt = Number(hostActionInFlightMap.get(normalizedActionId) || 0)
    if (inFlightAt > 0) {
      console.warn('[MultiplayerBook] 忽略重复的 host_process_action（处理中）', {
        roomId: targetRoom?.id,
        actionId: normalizedActionId
      })
      return
    }

    const handledAt = Number(hostActionHandledAtMap.get(normalizedActionId) || 0)
    if (handledAt > 0 && (Date.now() - handledAt) < HOST_ACTION_DEDUP_WINDOW_MS) {
      console.warn('[MultiplayerBook] 忽略重复的 host_process_action（短窗口去重）', {
        roomId: targetRoom?.id,
        actionId: normalizedActionId
      })
      return
    }
  }

  if (normalizedActionId) {
    hostActionInFlightMap.set(normalizedActionId, Date.now())
  }

  const immersiveMode = resolveRoomPlayMode(targetRoom) === SCENARIO_PLAY_MODE_IMMERSIVE

  try {
    const promptProfileKey = resolvePromptProfileKeyByMode(resolveRoomPlayMode(targetRoom))
    const defaultPromptTemplate = getDefaultPromptByProfile(promptProfileKey)
    const promptTemplate = ensurePromptByModeContainsClues(customDmPrompt.value || defaultPromptTemplate, promptProfileKey)
    const primaryBudget = getAdaptiveDmPromptBudget(partyMembers.value.length, false)
    const primaryBuild = buildDmMessagesForAction({
      targetRoom,
      actionMsg,
      budget: primaryBudget,
      promptTemplate
    })

    lastSentPrompt.value = deepClone(primaryBuild.messages, [])

    const apiConfig = {
      ...appStore.currentApiConfig,
      skipPromptBuild: true,
      stream: false
    }

    let response
    try {
      response = await callAI(apiConfig, primaryBuild.messages)
    } catch (primaryError) {
      console.warn('[MultiplayerBook] DM 主请求失败，尝试短上下文重试', {
        roomId: targetRoom?.id,
        actionId: normalizedActionId || null,
        error: primaryError?.message || primaryError
      })

      const fallbackBudget = getAdaptiveDmPromptBudget(partyMembers.value.length, true)
      const fallbackBuild = buildDmMessagesForAction({
        targetRoom,
        actionMsg,
        budget: fallbackBudget,
        promptTemplate
      })
      lastSentPrompt.value = deepClone(fallbackBuild.messages, [])

      response = await callAI(apiConfig, fallbackBuild.messages)
    }

    let rawContent = response?.content || response || ''
    lastAiReply.value = rawContent
    let content = 'DM 思考被打断了...'
    let contentPublic = ''
    let characterViews = {}
    let nextTurnUserId = 'ALL'
    let varPatch = []
    let variableChangesText = ''

    // 最大兼容解析：task 标签、宽松 JSON、全角引号/标点
    const parsedPayload = extractLooseDmPayload(rawContent)

    if (parsedPayload.matched) {
      content = String(parsedPayload.content || '').trim()
      contentPublic = String(parsedPayload.contentPublic || '').trim()
      characterViews = parsedPayload.characterViews && typeof parsedPayload.characterViews === 'object'
        ? parsedPayload.characterViews
        : {}

      if (!content && contentPublic) {
        content = contentPublic
      }

      if (
        !content &&
        !contentPublic &&
        (!Array.isArray(parsedPayload.varPatch) || parsedPayload.varPatch.length === 0) &&
        String(rawContent || '').trim()
      ) {
        content = String(rawContent || '').trim()
      }

      nextTurnUserId = parsedPayload.nextTurn || 'ALL'
      varPatch = Array.isArray(parsedPayload.varPatch) ? parsedPayload.varPatch : []

      if (!immersiveMode && varPatch.length > 0) {
        variableChangesText = buildStatusUpdateRuneBlock(varPatch)
        content += variableChangesText
      }
    } else {
      content = String(rawContent || '').trim() || content

      // 兼容旧版 NEXT_TURN 标记格式
      const nextTurnMatch = content.match(/\[NEXT_TURN:\s*([a-zA-Z0-9_,-]+)\]/i)
      if (nextTurnMatch) {
        nextTurnUserId = nextTurnMatch[1].trim()
        content = content.replace(/\[NEXT_TURN:\s*([a-zA-Z0-9_,-]+)\]/i, '').trim()
      }

      if (immersiveMode) {
        // 严格模式：未显式提供 contentPublic 时不自动回退为公共剧情
        characterViews = {}
      }

      console.warn('[MultiplayerBook] DM 回复未匹配结构化字段，已回退原始文本', {
        roomId: targetRoom?.id,
        preview: content.slice(0, 200)
      })
    }

    const hostResponsePayload = {
      roomId: targetRoom.id,
      actionId: normalizedActionId || undefined,
      allowOutOfTurn: allowOutOfTurnReply === true,
      content,
      nextTurnUserId,
      varPatch
    }

    if (immersiveMode) {
      // 严格模式：仅发送 AI 明确返回的公共剧情，禁止 content -> contentPublic 自动兜底
      hostResponsePayload.contentPublic = contentPublic || ''
      hostResponsePayload.characterViews = characterViews
    }

    // 发回给服务器
    mpStore.socket.emit('host_ai_response', hostResponsePayload)

    // 告诉其他人我们不再 generating 了
    isAiGenerating.value = false
    generatingText.value = 'DM 正在思考中'
    mpStore.socket.emit('dm_generating', false)

  } catch (error) {
    console.error('DM 处理异常:', error)
    
    const hostResponsePayload = {
      roomId: targetRoom.id,
      actionId: normalizedActionId || undefined,
      allowOutOfTurn: allowOutOfTurnReply === true,
      content: '*（系统提示：DM 的 AI 接口调用失败，请房主检查配置）*',
      nextTurnUserId: 'ALL'
    }

    if (immersiveMode) {
      hostResponsePayload.contentPublic = hostResponsePayload.content
      hostResponsePayload.characterViews = {}
    }

    mpStore.socket.emit('host_ai_response', hostResponsePayload)

    isAiGenerating.value = false
    generatingText.value = 'DM 正在思考中'
    mpStore.socket.emit('dm_generating', false)
  } finally {
    if (normalizedActionId) {
      hostActionInFlightMap.delete(normalizedActionId)
      rememberHostActionHandled(normalizedActionId)
    }
  }
}

function openReconnectCharacterSelection() {
  playClick()
  emit('open-room-lobby')
}

async function submitAction() {
  if (reconnectSelectionRequired.value) {
    const message = reconnectSelectionMessage.value || '请先确认角色后再继续行动。'
    if (dialog && typeof dialog.toast === 'function') {
      dialog.toast(message)
    } else if (dialog && typeof dialog.alert === 'function') {
      dialog.alert(message)
    } else {
      console.warn('[MultiplayerBook] 重连选角未完成，已阻止提交行动:', message)
    }
    return
  }

  if (!actionInput.value.trim() || isActionInputDisabled.value) return
  if (!room.value?.id || !mpStore.socket) return

  const text = actionInput.value.trim()
  actionInput.value = ''

  // 根据剧本设置获取骰子面数，默认 d20
  let diceSides = 20
  if (room.value?.scenario?.diceRules) {
    const rules = room.value.scenario.diceRules
    if (rules.includes('D0') || rules.includes('无骰子')) diceSides = 0
    else if (rules.includes('D100') || rules.includes('COC')) diceSides = 100
    else if (rules.includes('D6') || rules.includes('简易')) diceSides = 6
  } else if (room.value?.scenario?.diceType === 0) {
    diceSides = 0
  }

  const myUsername = partyMembers.value.find(p => String(p.userId) === String(mpStore.myUserId))?.username || '未知玩家'

  let finalContent = ''
  if (diceSides > 0) {
    // 每次发送动作时，自动触发一次跑团检定，追加在文字前，使用 <!-- --> 注释包裹，使前端解析 Markdown 时隐藏，但发给 AI 能读到
    const checkResult = Math.floor(Math.random() * diceSides) + 1
    if (isMyTurn.value) {
      finalContent = `<!-- [系统隐藏信息] ${myUsername}当前投掷 D${diceSides}：掷出了 ${checkResult} -->\n${myUsername}当前输入：\n${text}`
    } else {
      finalContent = `<!-- [系统隐藏信息] ${myUsername}当前投掷 D${diceSides}：掷出了 ${checkResult} -->\n互动外的${myUsername}当前输入：\n${text}`
    }
  } else {
    if (isMyTurn.value) {
      finalContent = `${myUsername}当前输入：\n${text}`
    } else {
      finalContent = `互动外的${myUsername}当前输入：\n${text}`
    }
  }

  mpStore.socket.emit('game_action', { roomId: room.value.id, content: finalContent }, (result) => {
    if (!result || result.success !== false) return

    if (!actionInput.value.trim()) {
      actionInput.value = text
    }

    const message = String(result.message || '当前不能提交行动，请稍后重试')
    if (dialog && typeof dialog.toast === 'function') {
      dialog.toast(message)
    } else if (dialog && typeof dialog.alert === 'function') {
      dialog.alert(message)
    } else {
      console.warn('[MultiplayerBook] game_action 提交被拒绝:', message)
    }
  })
}

// ================= 房主特权 =================
function forceNextTurn() {
  if (mpStore.socket) {
    mpStore.socket.emit('force_next_turn', { roomId: room.value.id })
  }
}

async function hostIntervene() {
  const text = await dialog.prompt('DM 插嘴', '作为 DM，你可以直接发送剧情：')
  if (text) {
    if (mpStore.socket) {
      mpStore.socket.emit('host_intervene', { roomId: room.value.id, content: text })
    }
  }
}

// ================= 变量查看与管理 =================
const showVariableViewer = ref(false)
const viewingVariableChar = ref(null)
const editVarBuffer = ref({}) // 临时保存房主编辑的变量值
const newVarName = ref('')
const newVarValue = ref('')

function getCharVar(userId, varName, username = '') {
  const vars = getCharAllVars(userId, username)
  return vars[varName]
}

function openVariableViewer(char) {
  if (!char) return

  const safeChar = {
    userId: char.userId || mpStore.myUserId,
    username: char.username || mpStore.myUsername || '我',
    ...char
  }

  viewingVariableChar.value = safeChar
  // 初始化编辑 buffer
  const vars = getCharAllVars(safeChar.userId, safeChar.username)
  editVarBuffer.value = JSON.parse(JSON.stringify(vars || {}))
  newVarName.value = ''
  newVarValue.value = ''
  showVariableViewer.value = true
  soundManager.playClick()
}

function submitVarEdit(userId, varName, directNewValue = undefined) {
  if (!mpStore.isHost) return

  const normalizedVarName = String(varName ?? '').trim()
  if (!normalizedVarName) {
    dialog.alert('变量名不能为空')
    return
  }

  const pickedValue = directNewValue !== undefined ? directNewValue : editVarBuffer.value[normalizedVarName]
  const newValue = pickedValue === null || pickedValue === undefined ? '' : String(pickedValue)

  // 直接应用到本地显示（避免等待与 undefined 展示）
  applyLocalVariableChange(userId, normalizedVarName, newValue)
  editVarBuffer.value[normalizedVarName] = newValue

  if (mpStore.socket) {
    // 房主手动修改单个变量（后端会做 userId/用户名别名归一化）
    mpStore.socket.emit('host_update_variables', {
      roomId: room.value.id,
      userId,
      varName: normalizedVarName,
      newValue
    })
  }

  scheduleHistoricalRuntimePersist('submit_var_edit')

  if (dialog && typeof dialog.success === 'function') {
    dialog.success(`已应用 ${normalizedVarName} 的修改`)
  } else if (dialog && typeof dialog.show === 'function') {
    dialog.show(`已应用 ${normalizedVarName} 的修改`)
  } else {
    console.log(`已应用 ${normalizedVarName} 的修改`)
  }
}

function addNewVariable(userId) {
  if (!mpStore.isHost) return
  if (!newVarName.value.trim() || !newVarValue.value.trim()) {
    dialog.alert('变量名和变量值不能为空')
    return
  }
  
  const varName = newVarName.value.trim()
  const varValue = newVarValue.value.trim()
  submitVarEdit(userId, varName, varValue)

  editVarBuffer.value[varName] = varValue
  newVarName.value = ''
  newVarValue.value = ''
}

// ================= OOC 交流 =================
const oocMessages = computed(() => mpStore.oocMessages)
const oocRenderMessages = computed(() => {
  const currentRoom = room.value
  return (oocMessages.value || []).map((rawMsg) => {
    const msg = rawMsg && typeof rawMsg === 'object' ? rawMsg : {}
    if (String(msg.type || '') !== 'chat') {
      return msg
    }

    const member = resolveOocMessageMember(msg)
    const displayUsername = String(member?.username || msg.username || '未知玩家')
    const avatarUrl = String(member?.portrait || '').trim()
    const avatarFallback = getAvatarFallbackText(member?.charName || displayUsername)

    let equippedCosmetics = {}
    if (member?.equipped_cosmetics) {
      if (Array.isArray(member.equipped_cosmetics)) {
        member.equipped_cosmetics.forEach(c => {
          equippedCosmetics[c.type] = c
        })
      }
    } else if (msg.userId) {
       // Fallback to fetch from users if member doesn't have it directly (e.g. not in room players yet but sent message)
       const user = partyMembers.value.find(p => p.userId === msg.userId)
       if (user?.equipped_cosmetics && Array.isArray(user.equipped_cosmetics)) {
           user.equipped_cosmetics.forEach(c => {
             equippedCosmetics[c.type] = c
           })
       }
    }

    return {
      ...msg,
      isMine: isMyOocMessage(msg),
      displayUsername,
      avatarUrl,
      avatarFallback,
      equippedCosmetics
    }
  })
})
const oocInput = ref('')
const oocScrollRef = ref(null)

watch(() => mpStore.oocMessages.length, () => {
  scrollToBottom(oocScrollRef)
})

async function sendOocMessage() {
  if (!oocInput.value.trim()) return
  const msg = oocInput.value.trim()
  oocInput.value = ''
  await mpStore.sendOocMessage(msg)
}

// ================= 辅助函数 =================
function deleteStoryMessage(msgId) {
  dialog.confirm('确认删除', '确定要删除这条消息吗？此操作将同步给所有玩家。').then(res => {
    if (res) {
      soundManager.playClick()
      const newMsgs = storyMessages.value.filter(m => m.id !== msgId)
      storyMessages.value = [...newMsgs]
      if (room.value) {
        room.value.storyMessages = [...newMsgs]
        room.value.storyPreviewMessages = newMsgs.slice(-MAX_STORY_PREVIEW_MESSAGES)
        if (room.value.scenario && room.value.scenario.runtimeState) {
          room.value.scenario.runtimeState.storyMessages = [...newMsgs]
        }
      }
      if (mpStore.socket) {
        mpStore.socket.emit('update_story_messages', { roomId: room.value.id, messages: newMsgs })
      }
      scheduleHistoricalRuntimePersist('delete_story_message')
    }
  })
}

function handleGoHome() {
  playClick()
  showHomeConfirm.value = true
}

function confirmGoHome() {
  playClick()
  showHomeConfirm.value = false
  mpStore.leaveRoom()
  emit('go-home')
}

function playHover() { soundManager.playHover() }
function playClick() { soundManager.playClick() }

function scrollToBottom(refEl) {
  nextTick(() => {
    if (refEl.value) {
      refEl.value.scrollTop = refEl.value.scrollHeight
    }
  })
}

const showRegexSettings = ref(false)
const roomRegexScripts = computed(() => {
  return mpStore.getActiveRoomRegexScripts(room.value?.id, { onlyEnabled: false }) || []
})

function toggleRegexScript(scriptId, enabled) {
  soundManager.playClick()
  mpStore.setRoomRegexScriptEnabled(room.value?.id, scriptId, enabled)
}

const MULTIPLAYER_RENDERABLE_WRAPPER_HINT_RE = /^(?:```(?:[a-zA-Z0-9_+-]+)?|<(?:!doctype|html|head|body|style|script|div|section|article|main|header|footer|nav|aside|table|form|svg|canvas|iframe|dialog|details)\b)/i

function decodeRenderableEscapes(rawText) {
  return String(rawText ?? '')
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'")
    .replace(/\\\\/g, '\\')
}

function unwrapRenderableQuotedContent(rawText) {
  let text = String(rawText ?? '')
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
      if (!MULTIPLAYER_RENDERABLE_WRAPPER_HINT_RE.test(inner)) {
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

function normalizeRenderableFenceContent(rawText) {
  let text = unwrapRenderableQuotedContent(rawText)
  if (!text.includes('```')) return text

  text = text.replace(/^\s*```(?:[a-zA-Z0-9_+-]+)?[ \t]*(?:\r?\n)?/i, '')
  text = text.replace(/(?:\r?\n)?[ \t]*```[ \t]*\s*$/i, '')
  text = text.replace(/^[ \t]*```(?:[a-zA-Z0-9_+-]+)?[ \t]*$/gim, '')
  text = text.replace(/^```(?:[a-zA-Z0-9_+-]+)?(?:\r?\n)/gim, '')
  text = text.replace(/```\s*$/g, '')
  text = text.replace(/^\s*```/g, '')

  return text.trim()
}

function renderMarkdown(text) {
  if (!text) return ''
  let processed = text

  const activeScripts = mpStore.getActiveRoomRegexScripts(room.value?.id, { onlyEnabled: true })
  
  if (activeScripts && activeScripts.length > 0) {
    for (const script of activeScripts) {
      if (!script.findRegex) continue
      try {
        let patternStr = script.findRegex
        let flags = 'g'
        const match = patternStr.match(/^\/(.+)\/([gimsuy]*)$/)
        if (match) {
          patternStr = match[1]
          flags = match[2]
        }
        const regex = new RegExp(patternStr, flags)

        processed = processed.replace(regex, (...args) => {
          let rep = script.replaceString || ''
          
          const lastArg = args[args.length - 1]
          const hasNamedGroups = typeof lastArg === 'object' && lastArg !== null
          const numCaptureGroups = args.length - (hasNamedGroups ? 4 : 3)

          rep = rep.replace(/\$&/g, () => args[0])
          rep = rep.replace(/\$(\d+)/g, (m, g1) => {
            const index = parseInt(g1, 10)
            if (index === 0) return args[0]
            if (index > 0 && index <= numCaptureGroups) {
              return args[index] !== undefined ? args[index] : ''
            }
            return m
          })

          rep = rep.replace(/\{\{([^}]+)\}\}/g, (m, varPath) => {
            const pathStr = varPath.trim()
            let charName = ''
            let varName = pathStr
            
            const dotIndex = pathStr.indexOf('.')
            if (dotIndex > 0) {
              charName = pathStr.substring(0, dotIndex).trim()
              varName = pathStr.substring(dotIndex + 1).trim()
            }
            
            if (charName) {
              const targetPlayer = partyMembers.value.find(p =>
                p.charName === charName || p.username === charName
              )
              if (targetPlayer) {
                const vars = getCharAllVars(targetPlayer.userId, targetPlayer.username)
                if (vars[varName] !== undefined) return vars[varName]
              }
            }
            
            const myVars = getCharAllVars(mpStore.myUserId, mpStore.myUsername)
            if (myVars[varName] !== undefined) return myVars[varName]
            if (myVars[pathStr] !== undefined) return myVars[pathStr]

            return m
          })

          return rep
        })
      } catch (e) {
        console.warn('正则执行失败', script.findRegex, e)
      }
    }
  }

  processed = normalizeRenderableFenceContent(processed)
  return marked.parse(processed)
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700&family=Noto+Serif+JP:wght@400;700&display=swap');

.multiplayer-book-container {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  background: #ecf2ee;
  z-index: 100;
  font-family: 'Helvetica Neue', Helvetica, Arial, 'Noto Sans SC', sans-serif;
  overflow: hidden;

  /* Modern Light Theme */
  --bg-paper: #f7f9f8;
  --bg-header: transparent;
  --border-main: #1f2e28;
  --accent-gold: #20c997;
  --text-main: #1f2e28;
  --text-dim: #555;
  --hp-green: #e74c3c; /* HP */
  --mp-blue: #3498db; /* MP */
  --panel-bg: #f7f9f8;
  --panel-border: #1f2e28;
  --btn-hover: #20c997;
  
  --modern-ink: #1f2e28;
  --modern-accent: #20c997;
  --modern-surface: #ecf2ee;
  --modern-surface-2: #e4ede7;
}

.bg-overlay-light {
  position: absolute;
  inset: 0;
  background: rgba(236, 242, 238, 0.85);
  backdrop-filter: blur(10px);
}

.guild-card-style {
  background-color: rgba(10, 10, 12, 0.95);
  background-image: none;
  border: 1px solid var(--border-main);
  border-radius: 0;
  box-shadow: 0 20px 60px rgba(0,0,0,0.8);
  color: var(--text-main);
  position: relative;
}

.guild-side-panel {
  background-color: transparent;
  background-image: none;
  border: none;
  color: var(--text-main);
}

.card-header {
  display: flex;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 2px solid var(--border-main);
  background: linear-gradient(to bottom, var(--bg-header), transparent);
  margin: -20px -20px 15px -20px;
  padding: 16px 24px 12px 24px;
}

.header-branding {
  display: flex;
  gap: 15px;
  align-items: center;
}

.guild-emblem {
  width: 50px;
  height: 50px;
  background: #a63d40;
  border-radius: 50%;
  border: 3px solid var(--border-main);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #f3e5ce;
  box-shadow: 0 2px 5px rgba(0,0,0,0.2);
}
.guild-emblem > i { font-size: 24px; color: rgba(255, 255, 255, 0.9); }

.card-title-block { display: flex; flex-direction: column; }
.sub-title { font-size: 10px; letter-spacing: 2px; color: var(--text-dim); }
.main-title { font-size: 24px; font-weight: bold; font-family: 'Cinzel', serif; line-height: 1; margin-bottom: 4px; color: var(--text-main); }
.registrant { font-size: 12px; font-weight: bold; color: var(--text-main); }
.registrant .diamond { color: var(--accent-gold); }
.registrant .name { font-size: 14px; border-bottom: 1px solid var(--text-dim); padding: 0 5px; font-family: 'Cinzel', serif; }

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
  filter: blur(6px) brightness(0.35) grayscale(0.6);
  transform: scale(1.05);
}


/* 顶部导航 */
.top-nav {
  position: relative;
  z-index: 10;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 30px;
  background: #f7f9f8;
  border-bottom: 3px solid #1f2e28;
}

.host-disconnect-banner {
  position: relative;
  z-index: 10;
  margin: 0 15px;
  padding: 8px 14px;
  border-left: 2px solid rgba(235, 120, 120, 0.75);
  background: linear-gradient(to right, rgba(120, 20, 20, 0.22), rgba(120, 20, 20, 0));
  color: rgba(255, 215, 215, 0.95);
  font-size: 13px;
  letter-spacing: 0.4px;
}

.host-disconnect-banner i {
  margin-right: 8px;
  color: rgba(255, 170, 170, 0.95);
}


.nav-left, .nav-right {
  display: flex;
  flex-direction: row;
  gap: 10px;
  align-items: center;
}
.nav-left { justify-content: flex-start; }
.nav-right { justify-content: flex-end; }

.mobile-panel-btn {
  display: none !important;
}

.room-info {
  text-align: center;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}
.room-name {
  color: #1f2e28;
  font-size: 24px;
  font-weight: 900;
  letter-spacing: 1px;
  display: block;
  text-transform: uppercase;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.room-id {
  color: #555;
  font-size: 12px;
  font-weight: bold;
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

/* 三栏布局 */
.main-layout {
  position: relative;
  z-index: 10;
  flex: 1;
  display: flex;
  gap: 0;
  padding: 0;
  min-height: 0;
}

.modern-panel {
  background: #f7f9f8;
  border: 3px solid #1f2e28;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-top: none;
}

.panel-title.modern-title {
  color: #1f2e28;
  font-size: 16px;
  font-weight: 900;
  margin: 0;
  padding: 12px 15px;
  background: transparent;
  border-bottom: 2px solid var(--border-main);
  text-align: center;
  position: relative;
  letter-spacing: 1px;
  text-transform: uppercase;
}

/* 左栏：状态 */
.left-panel {
  width: 280px;
  flex-shrink: 0;
  border-left: none;
  border-radius: 0;
}

.party-list {
  padding: 10px;
  overflow-y: auto;
  flex: 1;
}

.party-list::-webkit-scrollbar { width: 6px; }
.party-list::-webkit-scrollbar-track { background: rgba(0,0,0,0.05); border-radius: 3px; }
.party-list::-webkit-scrollbar-thumb { background: #20c997; border-radius: 3px; }
.party-list::-webkit-scrollbar-thumb:hover { background: #18b385; }

.party-member-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  background: #fff;
  border: 2px solid #1f2e28;
  border-radius: 6px;
  padding: 10px 15px;
  margin-bottom: 12px;
  transition: all 0.3s;
  color: var(--text-main);
  position: relative;
}
.party-member-card:hover {
  transform: translate(-2px, -2px);
  box-shadow: 4px 4px 0px #20c997;
  border-color: #20c997;
}

.member-avatar-wrapper {
  position: relative;
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.avatar-frame {
  position: absolute;
  inset: -6px;
  width: calc(100% + 12px);
  height: calc(100% + 12px);
  z-index: 2;
  object-fit: contain;
  pointer-events: none;
}

.member-avatar {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  flex-shrink: 0;
  overflow: hidden;
  border: 2px solid #1f2e28;
  background: #f0f0f0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  position: relative;
  z-index: 1;
}

.member-avatar.has-frame {
  border: none;
}

.custom-avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.member-avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.member-avatar-fallback {
  font-size: 16px;
  color: #1f2e28;
  font-weight: 900;
}

.party-member-card.is-my-turn {
  border-color: #20c997;
  background: #eefaf6;
  box-shadow: 4px 4px 0px #20c997;
  transform: translate(-2px, -2px);
}
.party-member-card.is-my-turn .member-name {
  color: #20c997;
}

.party-member-card.is-me {
  background: #f7f9f8;
}

.party-member-card.is-disconnected {
  border-color: #e74c3c;
  background: #fdf0ed;
}

.member-info-wrapper {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.member-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  border-bottom: 1px solid #ddd;
  padding-bottom: 4px;
  margin-bottom: 4px;
}

.member-name {
  color: var(--text-main);
  font-size: 14px;
  font-weight: 900;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.member-username {
  color: var(--text-dim);
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 60px;
  font-weight: bold;
}

.member-disconnect-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: 6px;
  padding: 1px 7px;
  border: 1px solid rgba(255, 140, 140, 0.5);
  border-radius: 999px;
  color: rgba(255, 190, 190, 0.95);
  font-size: 10px;
  line-height: 1.2;
  background: rgba(120, 20, 20, 0.25);
}

.submitted-check {
  color: #4ade80;
  margin-left: 5px;
  font-size: 14px;
}

.stat-bar {
  height: 6px;
  background: #e0e0e0;
  border: 1px solid #1f2e28;
  border-radius: 3px;
  margin-bottom: 10px;
  margin-top: 16px;
  position: relative;
  overflow: visible;
}

.stat-fill {
  height: 100%;
  transition: width 0.3s ease;
  border-radius: 2px;
}

.hp-bar .stat-fill { background: var(--hp-green); }
.mp-bar .stat-fill { background: var(--mp-blue); }

.stat-text {
  position: absolute;
  top: -16px;
  right: 0;
  font-size: 11px;
  color: #1f2e28;
  font-weight: 900;
}

.my-character-details {
  border-top: 2px solid var(--border-main);
  background: #fff;
  position: relative;
}

.my-char-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-right: 12px;
}

.my-char-title {
  margin-top: 20px;
  flex: 1;
}

.my-char-bag-btn {
  padding: 4px 8px;
  margin-top: 18px;
}

.my-char-content {
  padding: 15px;
  font-size: 13px;
  color: var(--text-main);
  overflow-y: auto;
  max-height: 300px;
}

.detail-row { margin-bottom: 5px; border-bottom: 1px solid #eee; padding-bottom: 4px; font-weight: bold;}
.detail-row strong { color: #1f2e28; }

.detail-section { margin-top: 15px; }
.detail-section strong { color: #1f2e28; display: block; margin-bottom: 8px; font-weight: 900;}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}
.stat-item {
  background: #f7f9f8;
  border: 1px solid #1f2e28;
  padding: 4px 8px;
  border-radius: 4px;
  display: flex;
  justify-content: space-between;
}
.stat-val { font-weight: bold; color: #1f2e28; }

.skill-list-mini {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.skill-item-mini {
  background: #fff;
  border: 1px solid #1f2e28;
  border-left: 4px solid #20c997;
  padding: 6px;
  border-radius: 4px;
  cursor: pointer;
  color: #1f2e28;
  font-weight: bold;
  user-select: none;
  -webkit-user-select: none;
  transition: all 0.2s ease;
}

.skill-item-mini:hover {
  background: #f0f0f0;
  transform: translateX(2px);
}

.skill-item-mini:active {
  background: #e0e0e0;
}

/* 中栏：剧情 */
.center-panel {
  flex: 1;
  min-width: 0;
  border-left: none;
  border-right: none;
  border-radius: 0;
}

.story-history {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.story-empty {
  text-align: center;
  color: #888;
  font-weight: bold;
  margin-top: 50px;
}

.story-message {
  margin-bottom: 20px;
}

.story-message.system .msg-content {
  background: transparent;
  border: none;
  border-top: 2px solid #1f2e28;
  border-bottom: 2px solid #1f2e28;
  padding: 14px 0;
  border-radius: 0;
  color: #1f2e28;
  line-height: 1.8;
  box-shadow: none;
  position: relative;
  font-weight: 500;
  width: 100%;
  margin: 0;
}

.dm-msg-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
  padding-top: 8px;
}

.story-message .msg-author {
  color: #555;
  font-size: 13px;
  margin-bottom: 4px;
  font-weight: 900;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.story-message.system .msg-author {
  color: #1f2e28;
  padding-left: 0;
}

.msg-delete-btn {
  background: transparent;
  border: none;
  color: #ccc;
  cursor: pointer;
  padding: 4px;
  transition: all 0.2s;
}
.msg-delete-btn:hover {
  color: #e74c3c;
  transform: scale(1.1);
}

.story-message.player .msg-content {
  color: #444;
  font-style: italic;
  padding: 10px 15px;
  border-left: 4px solid #1f2e28;
  background: rgba(0,0,0,0.03);
  border-radius: 0 8px 8px 0;
  font-weight: bold;
}

.generating-indicator {
  color: #20c997;
  font-style: italic;
  padding: 10px;
  font-weight: bold;
}

.action-input-area {
  padding: 8px 15px;
  background: #f7f9f8;
  border-top: 3px solid #1f2e28;
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.reconnect-action-gate-banner {
  margin-bottom: 10px;
  padding: 8px 12px;
  border-left: 2px solid rgba(212, 168, 83, 0.75);
  background: linear-gradient(to right, rgba(90, 70, 20, 0.24), rgba(90, 70, 20, 0));
  color: rgba(255, 240, 210, 0.95);
  font-size: 12px;
  letter-spacing: 0.3px;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.reconnect-action-gate-banner i {
  color: rgba(255, 230, 170, 0.95);
}

.reconnect-open-settings-btn {
  border: 1px solid rgba(212, 168, 83, 0.48);
  background: rgba(212, 168, 83, 0.12);
  color: rgba(255, 240, 210, 0.95);
  padding: 4px 10px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.25s ease;
}

.reconnect-open-settings-btn:hover {
  border-color: rgba(255, 230, 170, 0.85);
  background: rgba(212, 168, 83, 0.2);
  color: #fff;
}

.turn-indicator-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-bottom: 4px;
}

.turn-indicator {
  font-size: 12px;
  color: #888;
  font-weight: bold;
  text-align: center;
  letter-spacing: 1px;
}
.turn-indicator.my-turn {
  color: #20c997;
}

.host-btn {
  padding: 4px 8px;
  font-size: 11px;
  border: 1px solid var(--modern-ink);
  box-shadow: 1px 1px 0px var(--modern-ink);
  opacity: 0.7;
}
.host-btn:hover {
  box-shadow: 2px 2px 0px var(--modern-ink);
  transform: translate(-1px, -1px);
  opacity: 1;
}
.host-btn:active {
  box-shadow: 1px 1px 0px var(--modern-ink);
  transform: translate(0, 0);
}
.host-btn:focus-visible {
  outline: 2px solid var(--modern-accent);
  outline-offset: 2px;
}
.host-btn:focus {
  outline: none;
}

.input-wrapper {
  display: flex;
  gap: 10px;
  align-items: center;
}

.action-textarea {
  flex: 1;
  min-height: 40px;
  height: 40px;
  padding: 8px 12px;
  font-size: 13px;
  resize: none;
}
.submit-action-btn {
  font-size: 14px;
  padding: 0 16px;
  height: 40px;
  flex-shrink: 0;
}

/* 右栏：OOC */
.right-panel {
  width: 320px;
  flex-shrink: 0;
  position: relative;
  overflow: hidden;
  border-right: none;
  border-radius: 0;
}

.right-panel > * {
  position: relative;
  z-index: 1;
}

.ooc-settings-btn {
  background: transparent;
  border: none;
  color: #555;
  cursor: pointer;
  padding: 0 15px;
  font-size: 16px;
  transition: color 0.2s;
  border-right: 2px solid #1f2e28;
}
.ooc-settings-btn:hover {
  color: #1f2e28;
}

.ooc-tab {
  flex: 1;
  background: transparent;
  border: none;
  color: #555;
  padding: 12px;
  font-size: 14px;
  font-weight: 900;
  letter-spacing: 1px;
  cursor: pointer;
  transition: all 0.2s;
}
.ooc-tab.active {
  color: #1f2e28;
  background: #fff;
}

.ooc-messages {
  flex: 1;
  overflow-y: auto;
  padding: 20px 15px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ooc-message {
  font-size: 13px;
  line-height: 1.5;
}

.ooc-message.event-message {
  align-self: center;
  max-width: 92%;
}

.ooc-chat-row {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  width: 100%;
}

.ooc-chat-row.from-me {
  flex-direction: row-reverse;
}

.ooc-chat-avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
  border: 2px solid #1f2e28;
  background: #f0f0f0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.ooc-chat-avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.ooc-chat-avatar-fallback {
  color: #1f2e28;
  font-size: 13px;
  font-weight: 900;
  line-height: 1;
}

.ooc-chat-main {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  max-width: calc(100% - 46px);
}

.ooc-chat-row.from-me .ooc-chat-main {
  align-items: flex-end;
}

.ooc-chat-row.from-other .ooc-chat-main {
  align-items: flex-start;
}

.ooc-author {
  color: #555;
  font-size: 11px;
  font-weight: bold;
}

.ooc-bubble {
  position: relative;
  border: 2px solid #1f2e28;
  background: #fff;
  padding: 8px 10px;
  max-width: 100%;
  border-radius: 8px;
  box-shadow: 2px 2px 0px rgba(31,46,40,0.1);
  overflow: hidden;
}

.ooc-bubble.has-custom-bg {
  border: none;
  background: transparent;
  padding: 12px 14px;
}

.custom-bubble-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
}

.ooc-chat-content-wrapper {
  position: relative;
  z-index: 1;
}

.ooc-chat-row.from-me .ooc-bubble:not(.has-custom-bg) {
  background: #eefaf6;
  border-color: #20c997;
}

.ooc-content {
  color: #1f2e28;
  word-break: break-word;
  white-space: pre-wrap;
  font-weight: 500;
}

.system-content,
.dice-content {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #1f2e28;
  background: rgba(0,0,0,0.05);
  border: 1px solid #1f2e28;
  padding: 6px 10px;
  border-radius: 4px;
  font-weight: bold;
}

.dice-content strong {
  color: #e74c3c;
}

.ooc-input-area {
  padding: 15px;
  background: transparent;
  border-top: 3px solid var(--border-main);
  position: relative;
}

.ooc-chat-box {
  display: flex;
  gap: 10px;
}

.send-ooc-btn {
  padding: 0 15px;
}

/* Markdown 内容样式 */
:deep(.msg-content p) { margin-bottom: 10px; }
:deep(.msg-content p:last-child) { margin-bottom: 0; }
:deep(.msg-content strong) { color: #20c997; }
:deep(.msg-content em) { color: #888; font-style: italic; }

:deep(.status-update-rune-panel) {
  position: relative;
  margin-top: 14px;
  padding: 12px;
  background: rgba(32, 201, 151, 0.05);
  border: 2px dashed #20c997;
  border-radius: 8px;
}

:deep(.status-update-rune-title) {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  color: #1f2e28;
  font-weight: 900;
  letter-spacing: 1px;
  font-size: 13px;
}

:deep(.status-update-rune-title i) {
  color: #20c997;
}

:deep(.status-update-rune-list) {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

:deep(.status-rune-item) {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid #ddd;
  background: #fff;
  border-radius: 6px;
}

:deep(.status-rune-icon) {
  width: 20px;
  text-align: center;
  color: #1f2e28;
}

:deep(.status-rune-text) {
  flex: 1;
  min-width: 0;
  color: #444;
  font-size: 13px;
  line-height: 1.45;
  word-break: break-word;
}

:deep(.status-rune-player) {
  color: #1f2e28;
  margin-right: 2px;
  font-weight: 900;
}

:deep(.status-rune-desc) {
  color: #888;
  margin: 0 2px;
}

:deep(.status-rune-var) {
  color: #e74c3c;
  margin-right: 2px;
  font-weight: bold;
}

:deep(.status-rune-value) {
  color: #1f2e28;
  margin-left: 2px;
  font-weight: 900;
}

:deep(.status-rune-tag) {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: bold;
  padding: 2px 8px;
  border: 1px solid currentColor;
  border-radius: 4px;
}

:deep(.status-rune-item.status-rune-up) {
  border-color: #20c997;
  background: #eefaf6;
}
:deep(.status-rune-item.status-rune-up .status-rune-icon),
:deep(.status-rune-item.status-rune-up .status-rune-tag) {
  color: #20c997;
}

:deep(.status-rune-item.status-rune-down) {
  border-color: #e74c3c;
  background: #fdf0ed;
}
:deep(.status-rune-item.status-rune-down .status-rune-icon),
:deep(.status-rune-item.status-rune-down .status-rune-tag) {
  color: #e74c3c;
}

:deep(.status-rune-item.status-rune-neutral) {
  border-color: #3498db;
  background: #eaf4fb;
}
:deep(.status-rune-item.status-rune-neutral .status-rune-icon),
:deep(.status-rune-item.status-rune-neutral .status-rune-tag) {
  color: #3498db;
}

:deep(.status-rune-group) {
  display: block;
}
:deep(.status-rune-summary) {
  list-style: none;
  cursor: pointer;
}
:deep(.status-rune-summary::-webkit-details-marker) {
  display: none;
}
:deep(.status-rune-summary:hover .status-rune-item) {
  border-color: rgba(255,255,255,0.2);
}
:deep(.status-rune-expand-hint) {
  font-size: 11px;
  color: #555;
  text-align: center;
  margin-top: 4px;
  padding: 4px;
  background: #eee;
  border-radius: 4px;
  transition: all 0.2s;
  font-weight: bold;
}
:deep(.status-rune-summary:hover .status-rune-expand-hint) {
  color: #1f2e28;
  background: #e0e0e0;
}
:deep(.status-rune-group[open] .status-rune-expand-hint i) {
  transform: rotate(180deg);
}
:deep(.status-rune-group[open] .status-rune-expand-hint) {
  margin-bottom: 8px;
}
:deep(.status-rune-group-content) {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-left: 12px;
  border-left: 2px dashed #ccc;
  margin-top: 8px;
}

/* 确认弹窗样式 */
.modern-confirm-modal {
  width: 90vw;
  max-width: 400px;
  background: #f7f9f8;
  border: 3px solid #1f2e28;
  border-radius: 16px;
  position: relative;
  overflow: hidden;
  box-shadow: 0 20px 40px rgba(0,0,0,0.42);
  font-family: 'Helvetica Neue', Helvetica, Arial, 'Noto Sans SC', sans-serif;
  color: #1f2e28;
}

.confirm-content-wrapper {
  padding: 40px 30px 30px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.confirm-icon-wrapper {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: #fdf0ed;
  border: 3px solid #e74c3c;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  color: #e74c3c;
  margin-bottom: 20px;
  box-shadow: 4px 4px 0 rgba(231, 76, 60, 0.2);
}

.confirm-title {
  font-size: 22px;
  font-weight: 900;
  margin: 0 0 10px 0;
  letter-spacing: 1px;
}

.confirm-desc {
  font-size: 14px;
  color: #555;
  margin: 0 0 30px 0;
  line-height: 1.6;
  font-weight: bold;
}

.confirm-actions {
  display: flex;
  gap: 15px;
  width: 100%;
}

.confirm-actions .modern-action-btn {
  flex: 1;
  justify-content: center;
  padding: 12px;
  font-size: 15px;
}

.danger-btn {
  background: #e74c3c !important;
  color: #fff !important;
  border-color: #1f2e28 !important;
}
.danger-btn:hover, .danger-btn:focus {
  background: #c0392b !important;
  box-shadow: 3px 3px 0 #1f2e28 !important;
}

/* 弹窗及扩展样式 */
.party-member-card {
  cursor: pointer;
}
.party-member-card:hover {
  background: rgba(255,255,255,0.05);
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  backdrop-filter: blur(5px);
}

.char-detail-modal {
  width: 90%;
  max-width: 500px;
  padding: 20px;
}

.char-detail-content p { color: rgba(255,255,255,0.8); font-size: 14px; margin-bottom: 5px; }
.char-detail-content strong { color: var(--gold-light); }

/* 浅色现代风格通用弹窗 */
.modern-basic-modal {
  --modern-accent: #20c997;
  --modern-ink: #1f2e28;
  --modern-surface: #ecf2ee;
  --modern-surface-2: #e4ede7;
  width: 90vw;
  background: #f7f9f8;
  border: 3px solid var(--modern-ink);
  border-radius: 16px;
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 40px rgba(0,0,0,0.42);
  font-family: 'Helvetica Neue', Helvetica, Arial, 'Noto Sans SC', sans-serif;
  color: var(--modern-ink);
}

.modern-modal-header {
  padding: 30px 30px 10px 40px;
  position: relative;
  z-index: 10;
}

.modern-modal-body {
  padding: 0 30px 30px 40px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.modern-modal-footer {
  padding: 15px 30px;
  border-top: 3px solid var(--modern-ink);
  display: flex;
  justify-content: flex-end;
  gap: 15px;
  background: rgba(255, 255, 255, 0.3);
}

.modern-tip {
  font-size: 13px;
  font-weight: bold;
  color: #555;
  background: #fff;
  border-left: 4px solid var(--modern-accent);
  padding: 10px 15px;
  margin-bottom: 20px;
  border-radius: 4px;
  border-right: 1px solid #ddd;
  border-top: 1px solid #ddd;
  border-bottom: 1px solid #ddd;
}

.modern-empty-state {
  text-align: center;
  color: #888;
  font-weight: bold;
  padding: 30px;
  font-size: 14px;
}

.modern-input {
  background: #fff;
  border: 2px solid var(--modern-ink);
  color: var(--modern-ink);
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: bold;
  transition: all 0.2s;
  font-family: inherit;
}
.modern-input:focus {
  outline: none;
  border-color: var(--modern-accent);
  box-shadow: 2px 2px 0 var(--modern-ink);
}

.modern-action-btn {
  background: #fff;
  border: 2px solid var(--modern-ink);
  color: var(--modern-ink);
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 900;
  font-size: 14px;
  transition: all 0.2s;
  box-shadow: 2px 2px 0px var(--modern-ink);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: inherit;
}
.modern-action-btn:hover,
.modern-action-btn:focus {
  background: var(--modern-accent);
  color: #fff;
  border-color: var(--modern-ink);
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0px var(--modern-ink);
  outline: none;
}
.modern-action-btn:active {
  outline: none;
  background: var(--modern-accent);
  color: #fff;
  border-color: var(--modern-ink);
  box-shadow: 2px 2px 0px var(--modern-ink);
  transform: translate(0, 0);
}
.modern-action-btn:disabled,
.modern-action-btn:disabled:hover,
.modern-action-btn:disabled:focus,
.modern-action-btn:disabled:active {
  cursor: not-allowed;
  opacity: 0.55;
  background: #f2f2f2;
  color: #888;
  border-color: var(--modern-ink);
  box-shadow: none;
  transform: none;
  outline: none;
}
.modern-action-btn.primary {
  background: var(--modern-accent);
  color: #fff;
}
.modern-action-btn.primary:hover {
  background: #2b997c;
}

.modern-list-item {
  background: #fff;
  border: 2px solid var(--modern-ink);
  border-radius: 8px;
  padding: 12px 15px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 2px 2px 0 rgba(31, 46, 40, 0.1);
}

.modern-switch {
  position: relative;
  display: inline-block;
  width: 44px;
  height: 24px;
}
.modern-switch input { opacity: 0; width: 0; height: 0; }
.modern-switch .slider {
  position: absolute;
  cursor: pointer;
  top: 0; left: 0; right: 0; bottom: 0;
  background-color: #ccc;
  transition: .3s;
  border-radius: 24px;
  border: 2px solid var(--modern-ink);
}
.modern-switch .slider:before {
  position: absolute;
  content: "";
  height: 14px; width: 14px;
  left: 3px; bottom: 3px;
  background-color: white;
  transition: .3s;
  border-radius: 50%;
  border: 2px solid var(--modern-ink);
}
.modern-switch input:checked + .slider {
  background-color: var(--modern-accent);
}
.modern-switch input:checked + .slider:before {
  transform: translateX(20px);
}

.modern-tabs {
  display: flex;
  gap: 10px;
  padding: 0 30px 0 40px;
  margin-bottom: 15px;
  border-bottom: 3px solid var(--modern-ink);
}
.modern-tabs button {
  background: transparent;
  border: 3px solid transparent;
  border-bottom: none;
  color: #555;
  padding: 10px 20px;
  cursor: pointer;
  font-size: 15px;
  font-weight: 900;
  transition: all 0.2s;
  border-radius: 8px 8px 0 0;
  font-family: inherit;
}
.modern-tabs button:hover {
  color: var(--modern-ink);
  background: rgba(255,255,255,0.5);
}
.modern-tabs button.active {
  color: var(--modern-ink);
  border-color: var(--modern-ink);
  background: #fff;
  margin-bottom: -3px;
  border-bottom: 3px solid #fff;
}

.modern-textarea {
  background: #fff;
  border: 2px solid var(--modern-ink);
  border-radius: 8px;
  color: var(--modern-ink);
  padding: 15px;
  font-family: 'Helvetica Neue', Helvetica, Arial, 'Noto Sans SC', sans-serif;
  font-size: 14px;
  line-height: 1.6;
  resize: vertical;
  transition: all 0.2s;
  font-weight: bold;
}
.modern-textarea:focus {
  outline: none;
  border-color: var(--modern-accent);
  box-shadow: 4px 4px 0 var(--modern-ink);
}
.modern-textarea.readonly {
  background: #f0f0f0;
  color: #555;
  cursor: not-allowed;
}

.memory-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 20px;
}
.memory-item label {
  color: var(--modern-ink);
  font-size: 15px;
  font-weight: 900;
  display: inline-block;
  background: #fff;
  border: 2px solid var(--modern-ink);
  padding: 4px 12px;
  border-radius: 6px;
  align-self: flex-start;
  box-shadow: 2px 2px 0 var(--modern-ink);
}

/* 浅色现代风格人物详情弹窗 */
.modern-char-modal {
  --modern-accent: #20c997;
  --modern-ink: #1f2e28;
  --modern-surface: #ecf2ee;
  --modern-surface-2: #e4ede7;
  width: 90vw;
  max-width: 1000px;
  height: 80vh;
  max-height: 700px;
  background: #f7f9f8;
  border: 3px solid var(--modern-ink);
  border-radius: 16px;
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 40px rgba(0,0,0,0.42);
  font-family: 'Helvetica Neue', Helvetica, Arial, 'Noto Sans SC', sans-serif;
  color: var(--modern-ink);
}

.modern-close-btn {
  position: absolute;
  top: 20px;
  right: 20px;
  width: 40px;
  height: 40px;
  background: #fff;
  border: 2px solid var(--modern-ink);
  border-radius: 50%;
  cursor: pointer;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: var(--modern-ink);
  transition: all 0.2s;
  box-shadow: 2px 2px 0 var(--modern-ink);
}
.modern-close-btn:hover {
  background: var(--modern-accent);
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 var(--modern-ink);
}

/* Decorations */
.deco-top-left {
  position: absolute;
  top: 20px;
  left: 20px;
  display: grid;
  grid-template-columns: 16px 16px;
  grid-template-rows: 16px 16px;
  gap: 4px;
}
.deco-top-left .sq {
  background: #20c997;
}
.deco-top-left .sq:nth-child(1) { grid-column: 1; grid-row: 1; }
.deco-top-left .sq:nth-child(2) { grid-column: 1; grid-row: 2; }
.deco-top-left .sq:nth-child(3) { grid-column: 2; grid-row: 2; }

.deco-top-right {
  position: absolute;
  top: 20px;
  right: 80px;
  width: 120px;
  height: 24px;
  background: #20c997;
}

.modern-modal-layout {
  display: flex;
  width: 100%;
  height: 100%;
  padding-top: 60px;
}

/* Left Panel */
.modern-left-panel {
  width: 45%;
  height: 100%;
  padding: 0 30px 30px 40px;
  display: flex;
  flex-direction: column;
  position: relative;
  z-index: 10;
}

.modern-header {
  margin-bottom: 20px;
  position: relative;
}

.modern-label {
  font-weight: 800;
  font-size: 14px;
  letter-spacing: 1px;
  margin-bottom: 20px;
}

.modern-vert-line {
  width: 4px;
  height: 40px;
  background: #20c997;
  margin-bottom: 15px;
}

.modern-race-class {
  font-weight: 700;
  font-size: 13px;
  margin-bottom: 5px;
}

.modern-title-group {
  margin-bottom: 15px;
}
.modern-title-main {
  font-weight: 900;
  font-size: 24px;
  letter-spacing: -0.5px;
}
.modern-title-sub {
  font-weight: 900;
  font-size: 24px;
  letter-spacing: -0.5px;
  display: inline-block;
  border-bottom: 4px solid #111;
  padding-bottom: 2px;
}

.modern-brand {
  display: flex;
  align-items: center;
  font-size: 32px;
  font-weight: 900;
  letter-spacing: -1px;
  margin-bottom: 10px;
}
.brand-p1 {
  color: #111;
}
.brand-p2 {
  color: transparent;
  -webkit-text-stroke: 1px #111;
  writing-mode: vertical-rl;
  font-size: 16px;
  margin-left: 5px;
  letter-spacing: 2px;
}

.modern-scroll-content {
  flex: 1;
  overflow-y: auto;
  padding-right: 10px;
}
.modern-scroll-content::-webkit-scrollbar { width: 4px; }
.modern-scroll-content::-webkit-scrollbar-track { background: #e0e0e0; }
.modern-scroll-content::-webkit-scrollbar-thumb { background: #20c997; }

.modern-section {
  margin-bottom: 25px;
}
.modern-section-title {
  font-size: 11px;
  font-weight: 800;
  color: #111;
  letter-spacing: 1px;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
}
.modern-section-title::before {
  content: '';
  display: inline-block;
  width: 6px;
  height: 6px;
  background: #20c997;
  margin-right: 8px;
}

.modern-var-btn {
  background: transparent;
  border: 1px solid #111;
  border-radius: 4px;
  color: #111;
  font-size: 10px;
  padding: 2px 8px;
  margin-left: auto;
  cursor: pointer;
  transition: all 0.2s;
  font-family: inherit;
  font-weight: bold;
}
.modern-var-btn:hover {
  background: #111;
  color: #f7f9f8;
}

.modern-stat-row {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 700;
}
.modern-stat-label {
  width: 40px;
}
.modern-stat-line {
  flex: 1;
  height: 1px;
  background: #20c997;
  margin: 0 10px;
}
.modern-stat-val {
  min-width: 50px;
  text-align: right;
}

.modern-attr-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.modern-attr-item {
  display: flex;
  justify-content: space-between;
  border-bottom: 1px solid #ddd;
  padding-bottom: 4px;
  font-size: 13px;
}
.attr-name { font-weight: 600; color: #555; }
.attr-val { font-weight: 800; }

.modern-skill-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.modern-skill-item {
  margin-bottom: 12px;
}
.modern-skill-header {
  display: flex;
  justify-content: space-between;
  border-bottom: 2px solid #111;
  padding-bottom: 4px;
  margin-bottom: 4px;
}
.modern-skill-name {
  font-weight: 800;
  font-size: 14px;
}
.modern-skill-cost {
  font-size: 11px;
  font-weight: 700;
  color: #20c997;
}
.modern-skill-desc {
  font-size: 12px;
  color: #555;
  line-height: 1.4;
  margin-bottom: 2px;
}
.modern-skill-effect {
  font-size: 12px;
  font-weight: 700;
  color: #111;
}

.modern-desc-text {
  font-size: 13px;
  line-height: 1.6;
  color: #444;
  padding-left: 10px;
  border-left: 2px solid #20c997;
}

/* Right Panel */
.modern-right-panel {
  width: 55%;
  height: 100%;
  position: relative;
  display: flex;
  flex-direction: column;
}

.modern-name-block {
  position: absolute;
  top: -10px;
  left: -50px;
  z-index: 20;
  pointer-events: none;
}

.modern-name-bg {
  font-size: 80px;
  font-weight: 900;
  color: transparent;
  -webkit-text-stroke: 2px rgba(32, 201, 151, 0.15);
  position: absolute;
  top: -10px;
  left: 0;
  white-space: nowrap;
  letter-spacing: -2px;
}

.modern-name-front {
  font-size: 64px;
  font-weight: 900;
  line-height: 1;
  margin-top: 30px;
  white-space: nowrap;
  text-shadow: 2px 2px 0px #f7f9f8, -2px -2px 0px #f7f9f8, 2px -2px 0px #f7f9f8, -2px 2px 0px #f7f9f8;
}
.name-highlight { color: #20c997; }
.name-dark { color: #111; }

.modern-player-name {
  font-size: 14px;
  font-weight: 800;
  color: #111;
  margin-top: 5px;
  margin-left: 5px;
  text-transform: uppercase;
  background: #f7f9f8;
  display: inline-block;
  padding: 2px 8px;
  border: 1px solid #111;
}

.modern-portrait-container {
  flex: 1;
  width: 100%;
  position: relative;
  z-index: 5;
  padding: 20px 20px 20px 0;
  overflow: hidden;
}

.modern-portrait {
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: right bottom;
  filter: drop-shadow(0 0 10px rgba(0,0,0,0.1));
}

.modern-portrait-placeholder,
.modern-portrait-loading {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40px;
  font-weight: 900;
  color: rgba(0,0,0,0.05);
}

.memory-editor { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 15px; padding-right: 5px; }
.memory-editor::-webkit-scrollbar { width: 6px; }
.memory-editor::-webkit-scrollbar-track { background: rgba(0,0,0,0.2); border-radius: 3px; }
.memory-editor::-webkit-scrollbar-thumb { background: #20c997; border-radius: 3px; }

.mobile-panel-overlay {
  display: none;
}

@media (max-width: 768px) {
  .top-nav {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-areas:
      "room room"
      "left right";
    gap: 8px 10px;
    align-items: center;
    padding: 8px 10px;
  }

  .nav-left {
    grid-area: left;
    justify-content: flex-start;
    gap: 8px;
  }

  .nav-right {
    grid-area: right;
    justify-content: flex-end;
    gap: 8px;
  }

  .room-info {
    grid-area: room;
    width: 100%;
    max-width: 100%;
  }
  
  .room-name {
    font-size: 15px;
  }
  
  .room-id {
    font-size: 10px;
  }

  .top-nav .modern-action-btn {
    padding: 6px 10px;
    font-size: 12px;
    white-space: nowrap;
    box-shadow: 1px 1px 0px var(--modern-ink);
  }

  .top-nav .modern-action-btn:hover,
  .top-nav .modern-action-btn:focus {
    box-shadow: 2px 2px 0px var(--modern-ink);
  }
  
  .mobile-panel-btn {
    display: inline-flex !important;
    font-size: 12px;
    padding: 6px 10px;
    color: var(--modern-ink);
  }
  
  .mobile-panel-overlay {
    display: block;
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.6);
    z-index: 40;
  }
  
  .left-panel {
    display: none;
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    z-index: 50;
    background: #f7f9f8;
    width: 85%;
    max-width: 300px;
    border-right: 3px solid var(--border-main);
    border-left: 3px solid var(--border-main);
    border-top: 3px solid var(--border-main);
  }
  .left-panel.mobile-show {
    display: flex;
  }

  .party-member-card {
    gap: 10px;
    padding: 10px 12px;
  }

  .member-avatar-wrapper {
    width: 42px;
    height: 42px;
  }

  .member-avatar {
    width: 36px;
    height: 36px;
  }
  
  .right-panel {
    display: none;
    position: absolute;
    right: 0;
    top: 0;
    bottom: 0;
    z-index: 50;
    background: #f7f9f8;
    width: 85%;
    max-width: 320px;
    border-left: 3px solid var(--border-main);
    border-right: 3px solid var(--border-main);
    border-top: 3px solid var(--border-main);
  }
  .right-panel.mobile-show {
    display: flex;
  }

  .ooc-chat-avatar {
    width: 30px;
    height: 30px;
  }

  .ooc-chat-main {
    max-width: calc(100% - 40px);
  }
  
  .center-panel {
    width: 100%;
  }

  .modern-char-modal {
    height: 90vh;
  }
  .modern-modal-layout {
    flex-direction: column;
    overflow-y: auto;
  }
  .modern-left-panel {
    order: 2;
    width: 100%;
    height: auto;
    padding: 20px;
  }
  .modern-right-panel {
    order: 1;
    width: 100%;
    height: 350px;
    flex-shrink: 0;
  }
  .modern-name-block {
    top: 0;
    left: 20px;
  }
  .modern-name-bg {
    font-size: 50px;
  }
  .modern-name-front {
    font-size: 40px;
    margin-top: 40px;
  }
  .deco-top-right {
    display: none;
  }
  
  .main-layout {
    padding: 10px 5px;
  }
}

/* ===== 黑夜模式 ===== */
.multiplayer-book-container.dark-mode {
  background: #0f1115;
  --bg-paper: rgba(20, 24, 32, 0.95);
  --bg-header: transparent;
  --border-main: rgba(255, 255, 255, 0.18);
  --accent-gold: #2dd4a8;
  --text-main: #e0e4e8;
  --text-dim: rgba(224, 228, 232, 0.5);
  --hp-green: #e74c3c;
  --mp-blue: #5dade2;
  --panel-bg: rgba(20, 24, 32, 0.95);
  --panel-border: rgba(255, 255, 255, 0.18);
  --btn-hover: #2dd4a8;
  --modern-ink: rgba(255, 255, 255, 0.85);
  --modern-accent: #2dd4a8;
  --modern-surface: #0f1115;
  --modern-surface-2: #181c24;
}

.dark-mode .bg-overlay-light {
  background: rgba(12, 14, 20, 0.92);
}

.dark-mode .bg-image {
  filter: blur(6px) brightness(0.15) grayscale(0.6);
}

/* 顶部导航 */
.dark-mode .top-nav {
  background: rgba(20, 24, 32, 0.95);
  border-bottom-color: var(--border-main);
}

.dark-mode .room-name {
  color: var(--text-main);
}

.dark-mode .room-id {
  color: var(--text-dim);
}

.dark-mode .host-disconnect-banner {
  border-left-color: rgba(235, 120, 120, 0.75);
  background: linear-gradient(to right, rgba(120, 20, 20, 0.3), rgba(120, 20, 20, 0));
  color: rgba(255, 215, 215, 0.95);
}

.dark-mode .host-disconnect-banner i {
  color: rgba(255, 170, 170, 0.95);
}

/* 侧栏面板 */
.dark-mode .modern-panel {
  background: var(--panel-bg);
  border-color: var(--border-main);
}

.dark-mode .panel-title.modern-title {
  color: var(--text-main);
  border-bottom-color: var(--border-main);
}

/* 队伍卡片 */
.dark-mode .party-member-card {
  background: rgba(30, 35, 45, 0.85);
  border-color: var(--border-main);
  color: var(--text-main);
}

.dark-mode .party-member-card:hover {
  box-shadow: 0 0 12px rgba(45, 212, 168, 0.3);
  border-color: var(--accent-gold);
  background: rgba(35, 40, 50, 0.9);
}

.dark-mode .party-member-card.is-my-turn {
  border-color: var(--accent-gold);
  background: rgba(45, 212, 168, 0.08);
  box-shadow: 0 0 16px rgba(45, 212, 168, 0.25);
}

.dark-mode .party-member-card.is-my-turn .member-name {
  color: var(--accent-gold);
}

.dark-mode .party-member-card.is-me {
  background: rgba(35, 40, 52, 0.9);
}

.dark-mode .party-member-card.is-disconnected {
  border-color: #e74c3c;
  background: rgba(120, 20, 20, 0.15);
}

.dark-mode .member-avatar:not(.has-frame) {
  border-color: var(--border-main);
  background: rgba(40, 46, 58, 0.8);
}

.dark-mode .member-avatar-fallback {
  color: var(--text-dim);
}

.dark-mode .member-header {
  border-bottom-color: rgba(255, 255, 255, 0.1);
}

.dark-mode .member-name {
  color: var(--text-main);
}

.dark-mode .member-username {
  color: var(--text-dim);
}

.dark-mode .stat-bar {
  background: rgba(40, 46, 58, 0.8);
  border-color: var(--border-main);
}

.dark-mode .stat-text {
  color: var(--text-main);
}

.dark-mode .my-character-details {
  border-top-color: var(--border-main);
  background: rgba(25, 30, 40, 0.9);
}

.dark-mode .my-char-content {
  color: var(--text-main);
}

.dark-mode .detail-row {
  border-bottom-color: rgba(255, 255, 255, 0.08);
}

.dark-mode .detail-row strong {
  color: var(--text-main);
}

.dark-mode .detail-section strong {
  color: var(--text-main);
}

.dark-mode .stat-item {
  background: rgba(30, 35, 45, 0.8);
  border-color: var(--border-main);
}

.dark-mode .stat-val {
  color: var(--text-main);
}

.dark-mode .skill-item-mini {
  background: rgba(30, 35, 45, 0.8);
  border-color: var(--border-main);
  border-left-color: var(--accent-gold);
  color: var(--text-main);
}

.dark-mode .skill-item-mini:hover {
  background: rgba(40, 46, 58, 0.9);
}

.dark-mode .skill-item-mini:active {
  background: rgba(50, 56, 68, 0.9);
}

/* 中栏：剧情 */
.dark-mode .story-empty {
  color: var(--text-dim);
}

.dark-mode .story-message.system .msg-content {
  border-top-color: var(--border-main);
  border-bottom-color: var(--border-main);
  color: var(--text-main);
}

.dark-mode .story-message .msg-author {
  color: var(--text-dim);
}

.dark-mode .story-message.system .msg-author {
  color: var(--text-main);
}

.dark-mode .story-message.player .msg-content {
  color: rgba(224, 228, 232, 0.7);
  border-left-color: var(--border-main);
  background: rgba(255, 255, 255, 0.03);
}

.dark-mode .msg-delete-btn {
  color: rgba(255, 255, 255, 0.2);
}

.dark-mode .msg-delete-btn:hover {
  color: #e74c3c;
}

.dark-mode .generating-indicator {
  color: var(--accent-gold);
}

/* 输入区域 */
.dark-mode .action-input-area {
  background: var(--panel-bg);
  border-top-color: var(--border-main);
}

.dark-mode .turn-indicator {
  color: var(--text-dim);
}

.dark-mode .turn-indicator.my-turn {
  color: var(--accent-gold);
}

.dark-mode .host-btn {
  border-color: var(--modern-ink);
  box-shadow: 1px 1px 0px rgba(255, 255, 255, 0.15);
}

.dark-mode .host-btn:hover {
  box-shadow: 0 0 8px rgba(45, 212, 168, 0.3);
}

/* OOC 右栏 */
.dark-mode .ooc-settings-btn {
  color: var(--text-dim);
  border-right-color: var(--border-main);
}

.dark-mode .ooc-settings-btn:hover {
  color: var(--text-main);
}

.dark-mode .ooc-tab {
  color: var(--text-dim);
}

.dark-mode .ooc-tab.active {
  color: var(--text-main);
  background: var(--panel-bg);
}

.dark-mode .ooc-bubble:not(.has-custom-bg) {
  border-color: var(--border-main);
  background: rgba(30, 35, 45, 0.85);
}

.dark-mode .ooc-chat-row.from-me .ooc-bubble:not(.has-custom-bg) {
  background: rgba(45, 212, 168, 0.08);
  border-color: var(--accent-gold);
}

.dark-mode .ooc-content {
  color: var(--text-main);
}

.dark-mode .ooc-author {
  color: var(--text-dim);
}

.dark-mode .ooc-chat-avatar {
  border-color: var(--border-main);
  background: rgba(40, 46, 58, 0.8);
}

.dark-mode .ooc-chat-avatar-fallback {
  color: var(--text-dim);
}

.dark-mode .system-content,
.dark-mode .dice-content {
  color: var(--text-main);
  background: rgba(255, 255, 255, 0.04);
  border-color: var(--border-main);
}

.dark-mode .ooc-input-area {
  border-top-color: var(--border-main);
}

/* Markdown 样式 */
.dark-mode :deep(.msg-content strong) {
  color: var(--accent-gold);
}

.dark-mode :deep(.msg-content em) {
  color: var(--text-dim);
}

/* 状态更新面板 */
.dark-mode :deep(.status-update-rune-panel) {
  background: rgba(45, 212, 168, 0.04);
  border-color: rgba(45, 212, 168, 0.3);
}

.dark-mode :deep(.status-update-rune-title) {
  color: var(--text-main);
}

.dark-mode :deep(.status-rune-item) {
  border-color: var(--border-main);
  background: rgba(30, 35, 45, 0.8);
}

.dark-mode :deep(.status-rune-icon) {
  color: var(--text-dim);
}

.dark-mode :deep(.status-rune-text) {
  color: rgba(224, 228, 232, 0.7);
}

.dark-mode :deep(.status-rune-player) {
  color: var(--text-main);
}

.dark-mode :deep(.status-rune-value) {
  color: var(--text-main);
}

.dark-mode :deep(.status-rune-item.status-rune-up) {
  border-color: rgba(45, 212, 168, 0.4);
  background: rgba(45, 212, 168, 0.06);
}

.dark-mode :deep(.status-rune-item.status-rune-down) {
  border-color: rgba(231, 76, 60, 0.4);
  background: rgba(231, 76, 60, 0.06);
}

.dark-mode :deep(.status-rune-item.status-rune-neutral) {
  border-color: rgba(52, 152, 219, 0.4);
  background: rgba(52, 152, 219, 0.06);
}

.dark-mode :deep(.status-rune-expand-hint) {
  color: var(--text-dim);
  background: rgba(40, 46, 58, 0.6);
}

.dark-mode :deep(.status-rune-summary:hover .status-rune-expand-hint) {
  color: var(--text-main);
  background: rgba(50, 56, 68, 0.8);
}

.dark-mode :deep(.status-rune-group-content) {
  border-left-color: rgba(255, 255, 255, 0.1);
}

/* 确认弹窗 */
.dark-mode .modern-confirm-modal {
  background: rgba(20, 24, 32, 0.98);
  border-color: var(--border-main);
  color: var(--text-main);
}

.dark-mode .confirm-desc {
  color: var(--text-dim);
}

.dark-mode .confirm-icon-wrapper {
  background: rgba(231, 76, 60, 0.1);
}

/* 通用弹窗 */
.dark-mode .modern-basic-modal {
  background: rgba(20, 24, 32, 0.98);
  border-color: var(--border-main);
  color: var(--text-main);
}

.dark-mode .modern-modal-footer {
  border-top-color: var(--border-main);
  background: rgba(15, 18, 24, 0.5);
}

.dark-mode .modern-tip {
  background: rgba(30, 35, 45, 0.8);
  border-left-color: var(--accent-gold);
  border-right-color: var(--border-main);
  border-top-color: var(--border-main);
  border-bottom-color: var(--border-main);
  color: var(--text-dim);
}

.dark-mode .modern-input {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--border-main);
  color: var(--text-main);
}

.dark-mode .modern-input:focus {
  border-color: var(--accent-gold);
  box-shadow: 0 0 8px rgba(45, 212, 168, 0.2);
}

.dark-mode .modern-action-btn {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--border-main);
  color: var(--text-main);
  box-shadow: none;
}

.dark-mode .modern-action-btn:hover,
.dark-mode .modern-action-btn:focus {
  background: var(--accent-gold);
  color: #0f1115;
  box-shadow: 0 0 12px rgba(45, 212, 168, 0.3);
}

.dark-mode .modern-action-btn:active {
  background: var(--accent-gold);
  color: #0f1115;
  box-shadow: none;
}

.dark-mode .modern-action-btn:disabled,
.dark-mode .modern-action-btn:disabled:hover,
.dark-mode .modern-action-btn:disabled:focus,
.dark-mode .modern-action-btn:disabled:active {
  background: rgba(30, 35, 45, 0.55);
  color: rgba(255, 255, 255, 0.45);
  border-color: rgba(255, 255, 255, 0.18);
  box-shadow: none;
}

.dark-mode .modern-action-btn.primary {
  background: var(--accent-gold);
  color: #0f1115;
}

.dark-mode .modern-action-btn.primary:hover {
  background: #5aecc8;
}

.dark-mode .modern-list-item {
  background: rgba(30, 35, 45, 0.8);
  border-color: var(--border-main);
  box-shadow: none;
}

.dark-mode .modern-switch .slider {
  background-color: rgba(60, 65, 75, 0.8);
  border-color: var(--border-main);
}

.dark-mode .modern-switch .slider:before {
  background-color: rgba(200, 200, 200, 0.9);
  border-color: var(--border-main);
}

.dark-mode .modern-switch input:checked + .slider {
  background-color: var(--accent-gold);
}

.dark-mode .modern-tabs {
  border-bottom-color: var(--border-main);
}

.dark-mode .modern-tabs button {
  color: var(--text-dim);
}

.dark-mode .modern-tabs button:hover {
  color: var(--text-main);
  background: rgba(255, 255, 255, 0.04);
}

.dark-mode .modern-tabs button.active {
  color: var(--text-main);
  border-color: var(--border-main);
  background: var(--panel-bg);
  border-bottom-color: var(--panel-bg);
}

.dark-mode .modern-textarea {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--border-main);
  color: var(--text-main);
}

.dark-mode .modern-textarea:focus {
  border-color: var(--accent-gold);
  box-shadow: 0 0 12px rgba(45, 212, 168, 0.15);
}

.dark-mode .modern-textarea.readonly {
  background: rgba(40, 46, 58, 0.5);
  color: var(--text-dim);
}

.dark-mode .memory-item label {
  color: var(--text-main);
  background: rgba(30, 35, 45, 0.8);
  border-color: var(--border-main);
  box-shadow: none;
}

/* 人物详情弹窗 */
.dark-mode .modern-char-modal {
  background: rgba(20, 24, 32, 0.98);
  border-color: var(--border-main);
  color: var(--text-main);
}

.dark-mode .modern-close-btn {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--border-main);
  color: var(--text-main);
  box-shadow: none;
}

.dark-mode .modern-close-btn:hover {
  background: var(--accent-gold);
  color: #0f1115;
  box-shadow: 0 0 8px rgba(45, 212, 168, 0.3);
}

.dark-mode .deco-top-left .sq {
  background: var(--accent-gold);
}

.dark-mode .deco-top-right {
  background: var(--accent-gold);
}

.dark-mode .modern-vert-line {
  background: var(--accent-gold);
}

.dark-mode .modern-section-title {
  color: var(--text-main);
}

.dark-mode .modern-section-title::before {
  background: var(--accent-gold);
}

.dark-mode .modern-stat-line {
  background: var(--accent-gold);
}

.dark-mode .modern-attr-item {
  border-bottom-color: rgba(255, 255, 255, 0.08);
}

.dark-mode .attr-name {
  color: var(--text-dim);
}

.dark-mode .attr-val {
  color: var(--text-main);
}

.dark-mode .modern-skill-header {
  border-bottom-color: var(--border-main);
}

.dark-mode .modern-skill-name {
  color: var(--text-main);
}

.dark-mode .modern-skill-cost {
  color: var(--accent-gold);
}

.dark-mode .modern-skill-desc {
  color: var(--text-dim);
}

.dark-mode .modern-skill-effect {
  color: var(--text-main);
}

.dark-mode .modern-desc-text {
  color: rgba(224, 228, 232, 0.7);
  border-left-color: var(--accent-gold);
}

.dark-mode .modern-var-btn {
  border-color: var(--border-main);
  color: var(--text-main);
}

.dark-mode .modern-var-btn:hover {
  background: var(--text-main);
  color: #0f1115;
}

.dark-mode .modern-title-sub {
  border-bottom-color: var(--text-main);
}

.dark-mode .brand-p1 {
  color: var(--text-main);
}

.dark-mode .brand-p2 {
  -webkit-text-stroke-color: var(--text-main);
}

.dark-mode .name-highlight {
  color: var(--accent-gold);
}

.dark-mode .name-dark {
  color: var(--text-main);
}

.dark-mode .modern-name-bg {
  -webkit-text-stroke-color: rgba(45, 212, 168, 0.1);
}

.dark-mode .modern-name-front {
  text-shadow: 2px 2px 0px rgba(20, 24, 32, 0.98), -2px -2px 0px rgba(20, 24, 32, 0.98), 2px -2px 0px rgba(20, 24, 32, 0.98), -2px 2px 0px rgba(20, 24, 32, 0.98);
}

.dark-mode .modern-player-name {
  color: var(--text-main);
  background: rgba(20, 24, 32, 0.95);
  border-color: var(--border-main);
}

.dark-mode .modern-scroll-content::-webkit-scrollbar-track {
  background: rgba(40, 46, 58, 0.5);
}

.dark-mode .modern-scroll-content::-webkit-scrollbar-thumb {
  background: var(--accent-gold);
}

.dark-mode .modern-empty-state {
  color: var(--text-dim);
}

.dark-mode .party-list::-webkit-scrollbar-track {
  background: rgba(40, 46, 58, 0.5);
}

.dark-mode .party-list::-webkit-scrollbar-thumb {
  background: var(--accent-gold);
}

.dark-mode .memory-editor::-webkit-scrollbar-track {
  background: rgba(40, 46, 58, 0.5);
}

.dark-mode .memory-editor::-webkit-scrollbar-thumb {
  background: var(--accent-gold);
}

/* 移动端侧栏黑夜模式 */
@media (max-width: 768px) {
  .dark-mode .left-panel {
    background: var(--panel-bg);
    border-color: var(--border-main);
  }
  .dark-mode .right-panel {
    background: var(--panel-bg);
    border-color: var(--border-main);
  }
}

.dark-mode .reconnect-action-gate-banner {
  border-left-color: rgba(212, 168, 83, 0.75);
  background: linear-gradient(to right, rgba(90, 70, 20, 0.3), rgba(90, 70, 20, 0));
  color: rgba(255, 240, 210, 0.95);
}

.dark-mode .action-textarea {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--border-main);
  color: var(--text-main);
}

.dark-mode .story-history::-webkit-scrollbar {
  width: 6px;
}

.dark-mode .story-history::-webkit-scrollbar-track {
  background: rgba(40, 46, 58, 0.5);
}

.dark-mode .story-history::-webkit-scrollbar-thumb {
  background: var(--accent-gold);
  border-radius: 3px;
}
</style>