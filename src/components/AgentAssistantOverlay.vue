<template>
  <div class="agent-assistant-root">
    <Transition name="agent-float">
      <button
        v-if="showHiddenPeek"
        type="button"
        class="agent-hidden-peek"
        :class="hiddenPeekClass"
        :style="hiddenPeekStyle"
        @click="restoreFromCorner"
        aria-label="显示圣女助手"
      >
        <span class="peek-line"></span>
      </button>
    </Transition>

    <Transition name="agent-float">
      <button
        v-if="showFloatingButton"
        type="button"
        class="agent-floating-maiden"
        :class="{ 'is-dragging': isDragging, 'is-resting': !agentConfig.enabled }"
        :style="floatingButtonStyle"
        @mousedown.prevent="handleFloatingDragStart"
        @touchstart.prevent="handleFloatingDragStart"
        @click="handleFloatingClick"
      >
        <div class="avatar-wings" :class="{ 'is-flying': isDragging }">
          <svg class="wing left" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
            <path d="M 95,45 Q 50,0 5,20 Q 20,30 40,25 Q 20,40 10,50 Q 30,55 45,45 Q 30,70 25,80 Q 70,80 95,45 Z" fill="rgba(255,255,255,0.9)" stroke="#d4a853" stroke-width="3" stroke-linejoin="round"/>
          </svg>
          <svg class="wing right" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
            <path d="M 95,45 Q 50,0 5,20 Q 20,30 40,25 Q 20,40 10,50 Q 30,55 45,45 Q 30,70 25,80 Q 70,80 95,45 Z" fill="rgba(255,255,255,0.9)" stroke="#d4a853" stroke-width="3" stroke-linejoin="round"/>
          </svg>
        </div>
        <img :src="maidenChibi" alt="Agent 圣女" class="float-avatar" />
      </button>
    </Transition>

    <Transition name="agent-phone">
      <div v-if="panelVisible" class="agent-phone-overlay">
        <div
          class="agent-phone-shell"
          :class="{ 'is-dragging': isPanelDragging, 'is-resizing': isPanelResizing }"
          :style="panelStyle"
        >
          <!-- 缩放手柄（支持触屏） -->
          <div class="panel-resize-handle top-left" @pointerdown.stop="handlePanelResizeStart($event, 'nw')"></div>
          <div class="panel-resize-handle top-right" @pointerdown.stop="handlePanelResizeStart($event, 'ne')"></div>
          <div class="panel-resize-handle bottom-left" @pointerdown.stop="handlePanelResizeStart($event, 'sw')"></div>
          <div class="panel-resize-handle bottom-right" @pointerdown.stop="handlePanelResizeStart($event, 'se')"></div>

          <div class="phone-top-cutout"></div>

          <div class="agent-phone-screen">
            <div class="agent-phone-screen-bg" :style="{ backgroundImage: `url(${baseBgUrl})` }"></div>
            <div class="agent-phone-screen-content">
              <header
                class="agent-phone-header"
                :class="{ 'is-drag-pending': isPanelDragPending, 'is-dragging': isPanelDragging }"
                @pointerdown="handlePanelHeaderPointerDown"
              >
                <div class="header-main">
                <div class="header-avatar-wrap">
                  <span class="header-avatar-ring"></span>
                  <img :src="maidenPortrait" alt="圣女头像" class="header-avatar" />
                </div>
                <div class="header-text">
                  <p class="header-title">Agent 圣女助手</p>
                  <p class="header-subtitle">{{ currentPageSubtitle }}</p>
                </div>
              </div>

              <div class="header-actions">
                <div class="header-actions-left">
                  <button
                    v-if="showBackButton"
                    type="button"
                    class="nav-pill"
                    @click="handleBackButton"
                  >
                    返回
                  </button>
                  <button
                    v-if="activeApp !== 'home'"
                    type="button"
                    class="nav-pill secondary"
                    @click="openHome"
                  >
                    首页
                  </button>
                  <span
                    v-if="showQaBrowserErrorSummaryCard"
                    class="qa-browser-error-badge"
                    :class="{ 'is-empty': qaBrowserErrorEntries.length === 0 }"
                    :title="qaBrowserErrorBadgeTooltip"
                  >
                    {{ qaBrowserErrorBadgeText }}
                  </span>

                  <template v-if="activeApp === 'tasks' && taskView === 'detail'">
                    <span class="status-chip" :class="{ online: agentConfig.enabled }">
                      {{ agentConfig.enabled ? '圣女在线' : '休眠' }}
                    </span>
                    <span v-if="activeTaskSession.runtime?.stage !== 'idle'" class="status-chip workflow-chip">
                      {{ formatStageLabel(activeTaskSession.runtime?.stage) }}
                    </span>
                    <span v-if="agentConfig.apiPresetId" class="status-chip muted">预设</span>
                  </template>
                </div>

                <button type="button" class="close-btn" @click="closePanel">×</button>
              </div>
            </header>

            <section v-if="activeApp === 'home'" class="app-home-view">
              <div class="home-hero-card mobile-style">
                <div class="mobile-time">{{ formatTime() }}</div>
                <div class="mobile-status-bar">
                  <div class="hero-badge" :class="{ online: agentConfig.enabled }">
                    <span class="status-dot"></span>
                    {{ agentConfig.enabled ? '圣女在线' : '圣女休眠' }}
                  </div>
                </div>
              </div>

              <div class="app-grid-container">
                <div class="app-grid-row">
                  <button type="button" class="app-icon-btn task" @click="openTasksHome">
                    <div class="app-icon-wrap"><i class="fas fa-pen" style="font-size: 28px; color: #4a3b3f; transform: rotate(-45deg);"></i></div>
                    <span class="app-name">任务</span>
                  </button>

                  <button type="button" class="app-icon-btn qa" @click="openQaHome">
                    <div class="app-icon-wrap"><i class="fas fa-comments" style="font-size: 30px; color: #4a3b3f;"></i></div>
                    <span class="app-name">答疑</span>
                  </button>

                  <button type="button" class="app-icon-btn settings" @click="openSettingsApp">
                    <div class="app-icon-wrap"><i class="fas fa-cog" style="font-size: 30px; color: #4a3b3f;"></i></div>
                    <span class="app-name">设置</span>
                  </button>
                </div>
              </div>
            </section>

            <section v-else-if="activeApp === 'qa'" class="app-page">
              <template v-if="qaView === 'list'">
                <div class="page-toolbar">
                  <div class="page-title-group">
                    <h3>答疑会话</h3>
                    <p>可以新建对话，或继续之前的问答。</p>
                  </div>
                  <button type="button" class="primary-btn" @click="handleCreateQaSession">
                    新建对话
                  </button>
                </div>

                <div class="session-list">
                  <div
                    v-for="session in qaSessions"
                    :key="session.id"
                    class="session-card qa-card"
                    :class="{ active: session.id === activeQaSession.id }"
                  >
                    <div class="session-card-content" @click="openQaSession(session.id)">
                      <div class="session-card-header">
                        <span class="session-title">{{ session.title }}</span>
                        <span class="session-time">{{ formatDateTime(session.updatedAt) }}</span>
                      </div>
                      <div class="session-summary">{{ session.summary || '暂无摘要，点击继续对话。' }}</div>
                    </div>
                    <button type="button" class="delete-session-btn" @click.stop="handleDeleteQaSession(session.id)">
                      <i class="fas fa-trash-alt"></i>
                    </button>
                  </div>
                </div>
              </template>

              <template v-else>

                <div ref="contentScrollRef" class="message-scroll">
                  <article
                    v-for="message in qaMessages"
                    :key="message.id"
                    class="message-row"
                    :class="`role-${message.role}`"
                  >
                    <div v-if="message.role === 'assistant'" class="assistant-avatar-column">
                      <img :src="maidenPortrait" alt="圣女头像" class="message-avatar" />
                    </div>

                    <div class="message-bubble-wrap">
                      <div class="message-meta">
                        <span class="message-name">{{ message.role === 'assistant' ? '圣女' : '你' }}</span>
                        <span class="message-time">{{ formatTime(message.createdAt) }}</span>
                      </div>
                      <div class="message-bubble agent-md-content" v-html="renderAgentMarkdown(message.content)"></div>
                    </div>
                  </article>

                  <article v-if="sending" class="message-row role-assistant pending-row">
                    <div class="assistant-avatar-column">
                      <img :src="maidenPortrait" alt="圣女头像" class="message-avatar" />
                    </div>
                    <div class="message-bubble-wrap">
                      <div class="message-meta">
                        <span class="message-name">圣女</span>
                        <span class="message-time">正在回应</span>
                      </div>
                      <div
                        v-if="streamingPreview"
                        class="message-bubble agent-md-content streaming-preview-bubble"
                        v-html="renderAgentMarkdown(streamingPreview)"
                      ></div>
                      <div v-else class="message-bubble typing-bubble">
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                    </div>
                  </article>
                </div>

                <div v-if="!agentConfig.enabled" class="agent-disabled-card">
                  <div class="disabled-icon">✦</div>
                  <div class="disabled-content">
                    <p class="disabled-title">圣女当前处于休眠状态</p>
                    <p class="disabled-desc">请前往设置页开启助手后，再继续进行答疑。</p>
                  </div>
                  <button type="button" class="disabled-action" @click="quickEnableAgent">立即开启</button>
                </div>

                <div v-if="lastError" class="agent-error-tip">{{ lastError }}</div>

                <footer class="agent-input-bar">
                  <textarea
                    v-model="qaDraft"
                    class="agent-input"
                    :placeholder="qaConfig.inputPlaceholder"
                    :disabled="sending || !agentConfig.enabled"
                    @keydown.enter.exact.prevent="handleQaSubmit"
                  ></textarea>
                  <button
                    type="button"
                    class="send-btn"
                    :disabled="sending || !agentConfig.enabled || !qaDraft.trim()"
                    @click="handleQaSubmit"
                  >
                    发送
                  </button>
                </footer>
              </template>
            </section>

            <section v-else-if="activeApp === 'tasks'" class="app-page">
              <template v-if="taskView === 'list'">
                <div class="page-toolbar">
                  <div class="page-title-group">
                    <h3>任务列表</h3>
                    <p>每个任务都会保存自己的查阅记录、待办清单、执行日志与结果。</p>
                  </div>
                  <button type="button" class="primary-btn" @click="handleCreateTaskSession">
                    新建任务
                  </button>
                </div>

                <div class="session-list">
                  <div
                    v-for="session in taskSessions"
                    :key="session.id"
                    class="session-card task-card"
                    :class="{ active: session.id === activeTaskSession.id }"
                  >
                    <div class="session-card-content" @click="openTaskSession(session.id)" style="cursor: pointer;">
                      <div class="session-card-header">
                        <span class="session-title">{{ session.title }}</span>
                        <span class="session-time">{{ formatDateTime(session.updatedAt) }}</span>
                      </div>
                      <div class="session-summary">
                        {{ session.summary || session.runtime?.workSummary || '暂无摘要，点击继续任务。' }}
                      </div>
                      <div class="session-runtime-meta">
                        <span class="stage-pill">{{ formatStageLabel(session.runtime?.stage || 'idle') }}</span>
                      </div>
                    </div>
                    <button type="button" class="delete-session-btn" @click.stop="handleDeleteTaskSession(session.id)">
                      <i class="fas fa-trash-alt"></i>
                    </button>
                  </div>
                </div>
              </template>

              <template v-else>
                <div class="page-toolbar compact" style="display: none;">
                  <div class="page-title-group">
                    <h3>{{ activeTaskSession.title }}</h3>
                    <p>任务执行工作台</p>
                  </div>
                  <div class="toolbar-actions">
                    <button type="button" class="minor-btn" @click="handleClearTaskConversation">清空任务</button>
                    <button type="button" class="primary-btn" @click="handleCreateTaskSession">新建任务</button>
                  </div>
                </div>

                <div class="workflow-summary-bar" v-if="showWorkflowPanel" @click="workflowPanelExpanded = !workflowPanelExpanded">
                  <div class="summary-bar-left">
                    <span class="summary-bar-kicker">🎯 {{ runtimeState.currentTaskTitle || '任务编排中...' }}</span>
                  </div>
                  <div class="summary-bar-right">
                    <span v-if="runtimeState.todos && runtimeState.todos.length" class="summary-bar-progress">
                      📝 {{ runtimeState.todos.filter(t => t.status === 'completed').length }}/{{ runtimeState.todos.length }}
                    </span>
                    <span class="collapse-icon" style="font-size: 10px; opacity: 0.5; margin-left: 4px;">{{ workflowPanelExpanded ? '▲' : '▼' }}</span>
                  </div>
                </div>

                <div class="agent-workflow-panel-wrapper" v-if="showWorkflowPanel">
                  <div class="agent-workflow-panel-floating" v-show="workflowPanelExpanded" @wheel.stop @touchmove.stop>
                    <div class="agent-workflow-panel">
                      <div v-if="runtimeState.currentTaskTitle" class="workflow-card primary-card collapsible-card" :class="{ 'is-collapsed': collapsedCards.task }">
                        <div class="workflow-card-header" @click="toggleCard('task')">
                          <span class="workflow-kicker">当前任务</span>
                          <div style="display: flex; align-items: center; gap: 8px;">
                            <span class="workflow-stage-text">{{ formatStageLabel(runtimeState.stage) }}</span>
                            <span class="collapse-icon">{{ collapsedCards.task ? '▼' : '▲' }}</span>
                          </div>
                        </div>
                        <div v-show="!collapsedCards.task" class="workflow-card-content">
                          <div class="workflow-title">{{ runtimeState.currentTaskTitle }}</div>
                          <div v-if="runtimeState.currentTaskSummary" class="workflow-summary">
                            {{ runtimeState.currentTaskSummary }}
                          </div>
                        </div>
                      </div>

                    <div v-if="runtimeState.researchNotes.length" class="workflow-card collapsible-card" :class="{ 'is-collapsed': collapsedCards.research }">
                      <div class="workflow-card-header" @click="toggleCard('research')">
                        <span class="workflow-kicker">查阅记录</span>
                        <span class="collapse-icon">{{ collapsedCards.research ? '▼' : '▲' }}</span>
                      </div>
                      <ul v-show="!collapsedCards.research" class="workflow-list">
                        <li v-for="note in runtimeState.researchNotes" :key="note.id">
                          <strong>{{ note.title }}</strong>
                          <span>{{ note.content }}</span>
                        </li>
                      </ul>
                    </div>

                    <div v-if="runtimeState.todos.length" class="workflow-card collapsible-card" :class="{ 'is-collapsed': collapsedCards.todos }">
                      <div class="workflow-card-header" @click="toggleCard('todos')">
                        <span class="workflow-kicker">待办清单</span>
                        <span class="collapse-icon">{{ collapsedCards.todos ? '▼' : '▲' }}</span>
                      </div>
                      <ul v-show="!collapsedCards.todos" class="todo-list">
                        <li
                          v-for="todo in runtimeState.todos"
                          :key="todo.id"
                          class="todo-item"
                          :class="`status-${todo.status}`"
                        >
                          <span class="todo-badge">{{ getTodoStatusLabel(todo.status) }}</span>
                          <span class="todo-text">{{ todo.content }}</span>
                        </li>
                      </ul>
                    </div>

                    <div
                      v-if="runtimeState.options.length && runtimeState.stage === 'awaiting_choice'"
                      class="workflow-card"
                    >
                      <div class="workflow-card-header">
                        <span class="workflow-kicker">可选方案</span>
                        <span v-if="choiceCountdownActive" class="workflow-stage-text">{{ choiceCountdownText }}</span>
                      </div>
                      <div v-if="defaultChoiceLabel" class="option-default-tip">
                        60 秒内未选择将自动执行方案一：{{ defaultChoiceLabel }}
                      </div>
                      <div class="option-grid">
                        <button
                          v-for="(option, index) in runtimeState.options"
                          :key="option.id"
                          type="button"
                          class="option-card"
                          :class="{ default: option.id === defaultChoiceOptionId }"
                          :disabled="sending"
                          @click="handleOptionClick(option)"
                        >
                          <div class="option-topline">
                            <span class="option-index">方案 {{ index + 1 }}</span>
                            <span v-if="option.id === defaultChoiceOptionId" class="option-default-badge">默认</span>
                          </div>
                          <span class="option-title">{{ option.label }}</span>
                          <span v-if="option.description" class="option-desc">{{ option.description }}</span>
                        </button>
                      </div>
                    </div>

                    <div
                      v-if="runtimeState.pendingAction && runtimeState.stage === 'awaiting_confirmation'"
                      class="workflow-card confirm-card"
                    >
                      <div class="workflow-card-header">
                        <span class="workflow-kicker">待确认动作</span>
                      </div>
                      <div class="confirm-title">{{ runtimeState.pendingAction.label || runtimeState.pendingAction.type }}</div>
                      <div v-if="runtimeState.pendingAction.description" class="confirm-desc">
                        {{ runtimeState.pendingAction.description }}
                      </div>
                      <div v-if="runtimeState.pendingAction.confirmMessage" class="confirm-desc emphasis">
                        {{ runtimeState.pendingAction.confirmMessage }}
                      </div>
                      <div class="confirm-actions">
                        <button type="button" class="confirm-btn approve" :disabled="sending" @click="handleConfirmAction">
                          确认执行
                        </button>
                        <button type="button" class="confirm-btn reject" :disabled="sending" @click="handleCancelAction">
                          取消执行
                        </button>
                      </div>
                    </div>

                    <div v-if="runtimeState.executionLogs.length" class="workflow-card collapsible-card" :class="{ 'is-collapsed': collapsedCards.logs }">
                      <div class="workflow-card-header" @click="toggleCard('logs')">
                        <span class="workflow-kicker">执行日志</span>
                        <span class="collapse-icon">{{ collapsedCards.logs ? '▼' : '▲' }}</span>
                      </div>
                      <ul v-show="!collapsedCards.logs" class="log-list">
                        <li
                          v-for="log in runtimeState.executionLogs.slice(-8)"
                          :key="log.id"
                          class="log-item"
                          :class="`level-${log.level}`"
                        >
                          <div class="log-title">{{ log.title }}</div>
                          <div v-if="log.detail" class="log-detail">{{ log.detail }}</div>
                        </li>
                      </ul>
                    </div>

                    <div v-if="runtimeState.workSummary" class="workflow-card summary-card collapsible-card" :class="{ 'is-collapsed': collapsedCards.summary }">
                      <div class="workflow-card-header" @click="toggleCard('summary')">
                        <span class="workflow-kicker">工作摘要</span>
                        <span class="collapse-icon">{{ collapsedCards.summary ? '▼' : '▲' }}</span>
                      </div>
                      <div v-show="!collapsedCards.summary" class="workflow-summary">{{ runtimeState.workSummary }}</div>
                    </div>
                    </div>
                  </div>
                </div>

                <div ref="contentScrollRef" class="task-detail-scroll">
                  <div class="task-message-list">
                    <article
                      v-for="message in taskMessages"
                      :key="message.id"
                      class="message-row"
                      :class="`role-${message.role}`"
                    >
                      <div v-if="message.role === 'assistant'" class="assistant-avatar-column">
                        <img :src="maidenPortrait" alt="圣女头像" class="message-avatar" />
                      </div>

                      <div class="message-bubble-wrap">
                        <div class="message-meta">
                          <span class="message-name">{{ message.role === 'assistant' ? '圣女' : '你' }}</span>
                          <span class="message-time">{{ formatTime(message.createdAt) }}</span>
                        </div>
                        <div class="message-bubble agent-md-content" v-html="renderAgentMarkdown(message.content)"></div>
                      </div>
                    </article>

                    <article v-if="sending" class="message-row role-assistant pending-row">
                      <div class="assistant-avatar-column">
                        <img :src="maidenPortrait" alt="圣女头像" class="message-avatar" />
                      </div>
                      <div class="message-bubble-wrap">
                        <div class="message-meta">
                          <span class="message-name">圣女</span>
                          <span class="message-time">正在回应</span>
                        </div>
                        <div
                          v-if="streamingPreview"
                          class="message-bubble agent-md-content streaming-preview-bubble"
                          v-html="renderAgentMarkdown(streamingPreview)"
                        ></div>
                        <div v-else class="message-bubble typing-bubble">
                          <span></span>
                          <span></span>
                          <span></span>
                        </div>
                      </div>
                    </article>
                  </div>
                </div>

                <div v-if="!agentConfig.enabled" class="agent-disabled-card">
                  <div class="disabled-icon">✦</div>
                  <div class="disabled-content">
                    <p class="disabled-title">圣女当前处于休眠状态</p>
                    <p class="disabled-desc">请前往设置页开启助手后，再继续执行任务。</p>
                  </div>
                  <button type="button" class="disabled-action" @click="quickEnableAgent">立即开启</button>
                </div>

                <div v-if="lastError" class="agent-error-tip">{{ lastError }}</div>

                <footer class="agent-input-bar">
                  <textarea
                    v-model="taskDraft"
                    class="agent-input"
                    :placeholder="taskConfig.inputPlaceholder"
                    :disabled="sending || !agentConfig.enabled"
                    @keydown.enter.exact.prevent="handleTaskSubmit"
                  ></textarea>
                  <button
                    type="button"
                    class="send-btn"
                    :disabled="sending || !agentConfig.enabled || !taskDraft.trim()"
                    @click="handleTaskSubmit"
                  >
                    执行
                  </button>
                </footer>
              </template>
            </section>

            <section v-else class="app-page settings-page">
              <div class="page-toolbar">
                <div class="page-title-group">
                  <h3>助手设置</h3>
                  <p>分开配置答疑提示词与任务提示词。</p>
                </div>
              </div>

              <div class="settings-scroll">
                <div class="settings-card holy-card">
                  <div class="card-heading">
                    <p class="card-title">基础控制</p>
                    <p class="card-desc">控制圣女入口、权限范围与统一 API 预设。</p>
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
                      <small>关闭后仅保留外部入口，不再在游戏内显示圣女。</small>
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
              </div>

              <footer class="settings-footer">
                <button type="button" class="footer-btn save-btn" @click="handleSaveSettings">
                  保存设置
                </button>
              </footer>
            </section>
            </div>
          </div>

          <div class="phone-home-indicator"></div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useAppStore } from '../stores/appStore'
import { useAgentAssistant } from '../composables/useAgentAssistant'
import { useDialog } from '../composables/useDialog'
import {
  AGENT_PERMISSION_OPTIONS,
  createDefaultAgentAssistantConfig
} from '../utils/agent-assistant'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import maidenChibi from '../assets/holy_maiden_chibi_transparent.png'
import maidenPortrait from '../../holy_maiden_avatar.jpg'

const baseBgUrl = import.meta.env.BASE_URL + 'dtfy5d.webp'

const props = defineProps({
  floatingVisible: {
    type: Boolean,
    default: false
  }
})

const store = useAppStore()
const { confirm: showConfirm } = useDialog()
const {
  agentConfig,
  qaConfig,
  taskConfig,
  activeApp,
  qaSessions,
  taskSessions,
  activeQaSession,
  activeTaskSession,
  qaMessages,
  taskMessages,
  runtimeState,
  recentBrowserErrors,
  sending,
  lastError,
  streamingPreview,
  patchAgentConfig,
  persistAgentConfig,
  setActiveApp,
  createQaSession,
  activateQaSession,
  deleteQaSession,
  createTaskSession,
  activateTaskSession,
  deleteTaskSession,
  clearQaConversation: clearQaConversationAction,
  clearTaskConversation: clearTaskConversationAction,
  sendQaMessage,
  sendMessage,
  handleChoiceInput,
  handleConfirmationInput,
  autoSelectDefaultOption
} = useAgentAssistant()

const FLOAT_SIZE = 96
const VIEWPORT_PADDING = 12
const HIDE_ZONE = 84
const OPEN_PANEL_EVENT = 'agent-assistant:open-panel'
const OPEN_SETTINGS_EVENT = 'agent-assistant:open-settings'

const panelVisible = ref(false)
const qaView = ref('list')
const taskView = ref('list')
const qaDraft = ref('')
const taskDraft = ref('')
const contentScrollRef = ref(null)
const floatingPosition = ref({ x: 0, y: 0 })
const isDragging = ref(false)
const localSettings = ref(createEditableSettings(agentConfig.value))
const permissionOptions = AGENT_PERMISSION_OPTIONS
const apiPresetOptions = computed(() => store.globalConfig.apiPresets || [])

const workflowPanelExpanded = ref(false)

const collapsedCards = ref({
  task: true,
  research: true,
  todos: true,
  logs: true,
  summary: true
})

const toggleCard = (key) => {
  collapsedCards.value[key] = !collapsedCards.value[key]
}

const PANEL_DRAG_LONG_PRESS_MS = 280
const PANEL_DRAG_CANCEL_DISTANCE = 8
const PANEL_DRAG_TOUCH_MOVE_THRESHOLD = 10

// 手机面板拖拽和缩放状态
const panelTransform = ref({ x: 0, y: 0, width: 480, height: 860 })
const isPanelDragging = ref(false)
const isPanelDragPending = ref(false)
const isPanelResizing = ref(false)
let panelDragOrigin = { x: 0, y: 0, startX: 0, startY: 0 }
let panelResizeOrigin = { width: 0, height: 0, startX: 0, startY: 0, dir: '' }
let panelPressOrigin = { startX: 0, startY: 0 }
let panelDragPointerId = null
let panelDragPointerType = 'mouse'
let panelLongPressTimer = null
let panelResizePointerId = null

let activeDrag = null
let floatingDragStartTimer = null
let suppressClickUntil = 0
let resizeHandler = null
let choiceCountdownTimer = null
let autoChoosingDefaultOption = false

const showFloatingButton = computed(() => (
  props.floatingVisible &&
  agentConfig.value.showFloatingMaiden &&
  !agentConfig.value.floatingButton.hidden
))

const showHiddenPeek = computed(() => (
  props.floatingVisible &&
  agentConfig.value.showFloatingMaiden &&
  agentConfig.value.floatingButton.hidden
))

const showWorkflowPanel = computed(() => (
  activeApp.value === 'tasks' &&
  taskView.value === 'detail' &&
  (
    Boolean(runtimeState.value.currentTaskTitle) ||
    runtimeState.value.researchNotes.length > 0 ||
    runtimeState.value.todos.length > 0 ||
    runtimeState.value.options.length > 0 ||
    Boolean(runtimeState.value.pendingAction) ||
    runtimeState.value.executionLogs.length > 0 ||
    Boolean(runtimeState.value.workSummary)
  )
))

const floatingButtonStyle = computed(() => ({
  left: `${floatingPosition.value.x}px`,
  top: `${floatingPosition.value.y}px`
}))

const panelStyle = computed(() => {
  // Calculate scale based on current width/height relative to base width/height
  const viewport = getViewport()
  const isMobile = viewport.width <= 640
  const baseWidth = 480
  const baseHeight = 860
  const width = Math.max(isMobile ? 220 : 280, panelTransform.value.width)
  const height = Math.max(isMobile ? 360 : 480, panelTransform.value.height)
  
  // Calculate scale based on whichever dimension is more constrained
  const scaleX = width / baseWidth
  const scaleY = height / baseHeight
  const scale = Math.min(scaleX, scaleY)
  
  return {
    transform: `translate(${panelTransform.value.x}px, ${panelTransform.value.y}px)`,
    width: `${width}px`,
    height: `${height}px`,
    // Apply CSS variable for scale to be used by inner elements
    '--panel-scale': scale,
    // Set variables for exact pixel dimensions
    '--panel-width': `${width}px`,
    '--panel-height': `${height}px`,
    margin: 0
  }
})

const hiddenPeekPlacement = computed(() => {
  const viewport = getViewport()
  const position = getStoredFloatingPosition(agentConfig.value, viewport)
  const maxX = Math.max(VIEWPORT_PADDING, viewport.width - FLOAT_SIZE - VIEWPORT_PADDING)
  const maxY = Math.max(VIEWPORT_PADDING, viewport.height - FLOAT_SIZE - VIEWPORT_PADDING)
  const lineWidth = 6
  const lineHeight = 34
  const centerX = position.x + FLOAT_SIZE / 2
  const centerY = position.y + FLOAT_SIZE / 2
  const clampedLeft = Math.min(viewport.width - lineWidth - 6, Math.max(6, Math.round(centerX - lineWidth / 2)))
  const clampedTop = Math.min(viewport.height - lineHeight - 6, Math.max(6, Math.round(centerY - lineHeight / 2)))

  if (position.x <= VIEWPORT_PADDING) {
    return {
      side: 'left',
      top: clampedTop,
      left: -2
    }
  }

  if (position.x >= maxX) {
    return {
      side: 'right',
      top: clampedTop,
      right: -2
    }
  }

  if (position.y <= VIEWPORT_PADDING) {
    return {
      side: 'top',
      top: -2,
      left: clampedLeft
    }
  }

  if (position.y >= maxY) {
    return {
      side: 'bottom',
      bottom: -2,
      left: clampedLeft
    }
  }

  return {
    side: 'right',
    top: clampedTop,
    right: -2
  }
})

const hiddenPeekClass = computed(() => `edge-${hiddenPeekPlacement.value.side}`)

const hiddenPeekStyle = computed(() => {
  const placement = hiddenPeekPlacement.value
  const style = {}

  if (placement.top !== undefined) style.top = `${placement.top}px`
  if (placement.bottom !== undefined) style.bottom = `${placement.bottom}px`
  if (placement.left !== undefined) style.left = `${placement.left}px`
  if (placement.right !== undefined) style.right = `${placement.right}px`

  return style
})

const currentPageSubtitle = computed(() => {
  if (activeApp.value === 'home') return 'HOLY MAIDEN APP HOME'
  if (activeApp.value === 'qa') {
    return qaView.value === 'list' ? 'HOLY MAIDEN QA' : 'HOLY MAIDEN QA SESSION'
  }
  if (activeApp.value === 'tasks') {
    return taskView.value === 'list' ? 'HOLY MAIDEN TASKS' : 'HOLY MAIDEN TASK WORKSPACE'
  }
  return 'HOLY MAIDEN SETTINGS'
})

const showBackButton = computed(() => {
  if (activeApp.value === 'qa') return qaView.value === 'detail'
  if (activeApp.value === 'tasks') return taskView.value === 'detail'
  return false
})

const qaBrowserErrorEntries = computed(() => recentBrowserErrors.value || [])

const showQaBrowserErrorSummaryCard = computed(() => (
  activeApp.value === 'qa' &&
  qaView.value === 'detail' &&
  agentConfig.value.qa.showBrowserErrorSummary !== false
))

const qaBrowserErrorBadgeText = computed(() => (
  qaBrowserErrorEntries.value.length > 99 ? '99+' : String(qaBrowserErrorEntries.value.length)
))

const qaBrowserErrorBadgeTooltip = computed(() => (
  qaBrowserErrorEntries.value.length > 0
    ? `最近浏览器报错 ${qaBrowserErrorEntries.value.length} 条`
    : '最近浏览器报错 0 条'
))

const choiceCountdownNow = ref(Date.now())

const defaultChoiceOptionId = computed(() => (
  runtimeState.value.defaultOptionId || runtimeState.value.options[0]?.id || null
))

const defaultChoiceLabel = computed(() => (
  runtimeState.value.options.find((item) => item.id === defaultChoiceOptionId.value)?.label || ''
))

const choiceCountdownRemainingMs = computed(() => {
  if (runtimeState.value.stage !== 'awaiting_choice') return 0
  const deadline = Number(runtimeState.value.choiceDeadlineAt || 0)
  if (!deadline) return 0
  return Math.max(0, deadline - choiceCountdownNow.value)
})

const choiceCountdownActive = computed(() => (
  runtimeState.value.stage === 'awaiting_choice' && choiceCountdownRemainingMs.value > 0
))

const choiceCountdownText = computed(() => (
  `${Math.max(0, Math.ceil(choiceCountdownRemainingMs.value / 1000))}s 后自动执行方案一`
))

function clearChoiceCountdownTimer() {
  if (choiceCountdownTimer !== null) {
    window.clearInterval(choiceCountdownTimer)
    choiceCountdownTimer = null
  }
}

function syncChoiceCountdownTimer() {
  choiceCountdownNow.value = Date.now()
  clearChoiceCountdownTimer()

  if (runtimeState.value.stage !== 'awaiting_choice') return

  const deadline = Number(runtimeState.value.choiceDeadlineAt || 0)
  if (!deadline || deadline <= choiceCountdownNow.value) return

  choiceCountdownTimer = window.setInterval(() => {
    choiceCountdownNow.value = Date.now()
  }, 1000)
}

watch(
  () => [runtimeState.value.stage, runtimeState.value.choiceDeadlineAt, runtimeState.value.options.length],
  () => {
    syncChoiceCountdownTimer()
  },
  { immediate: true }
)

watch(
  choiceCountdownRemainingMs,
  async (value) => {
    if (runtimeState.value.stage !== 'awaiting_choice') return
    if (value > 0) return
    if (autoChoosingDefaultOption || sending.value) return
    if (!Number(runtimeState.value.choiceDeadlineAt || 0)) return

    autoChoosingDefaultOption = true
    try {
      taskView.value = 'detail'
      await setActiveApp('tasks')
      await autoSelectDefaultOption()
    } finally {
      autoChoosingDefaultOption = false
      syncChoiceCountdownTimer()
    }
  }
)

watch(
  agentConfig,
  (value) => {
    if (!isDragging.value) {
      syncFloatingPositionFromConfig(value)
    }
    if (activeApp.value !== 'settings') {
      localSettings.value = createEditableSettings(value)
    }
  },
  { immediate: true, deep: true }
)

watch(
  () => props.floatingVisible,
  (value) => {
    if (value && !agentConfig.value.floatingButton.hidden) {
      syncFloatingPositionFromConfig(agentConfig.value)
    }
  },
  { immediate: true }
)

watch(
  [activeApp, qaMessages, taskMessages, qaView, taskView, panelVisible, streamingPreview],
  async () => {
    if (!panelVisible.value) return
    const shouldScroll =
      (activeApp.value === 'qa' && qaView.value === 'detail') ||
      (activeApp.value === 'tasks' && taskView.value === 'detail')

    if (!shouldScroll) return

    await nextTick()
    scrollContentToBottom()
  },
  { deep: true }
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

function getViewport() {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 720 }
  }
  return {
    width: window.innerWidth,
    height: window.innerHeight
  }
}

function clampPanelPosition(position, size = panelTransform.value, viewport = getViewport()) {
  const isMobile = viewport.width <= 640
  const edgePadding = isMobile ? 4 : 12
  const panelWidth = Math.max(isMobile ? 220 : 280, Number(size?.width) || 480)
  const panelHeight = Math.max(isMobile ? 360 : 480, Number(size?.height) || 860)
  const maxX = Math.max(edgePadding, viewport.width - panelWidth - edgePadding)
  const maxY = Math.max(edgePadding, viewport.height - panelHeight - edgePadding)

  return {
    x: Math.min(maxX, Math.max(edgePadding, Math.round(position.x))),
    y: Math.min(maxY, Math.max(edgePadding, Math.round(position.y)))
  }
}

function clearPanelLongPressTimer() {
  if (panelLongPressTimer !== null) {
    window.clearTimeout(panelLongPressTimer)
    panelLongPressTimer = null
  }
}

function cleanupPanelDragListeners() {
  window.removeEventListener('pointermove', handlePanelHeaderPointerMove)
  window.removeEventListener('pointerup', handlePanelHeaderPointerUp)
  window.removeEventListener('pointercancel', handlePanelHeaderPointerUp)
}

function resetPanelDragState() {
  isPanelDragging.value = false
  isPanelDragPending.value = false
  panelDragPointerId = null
  panelPressOrigin = { startX: 0, startY: 0 }
  clearPanelLongPressTimer()
  cleanupPanelDragListeners()
}

function shouldIgnorePanelHeaderDrag(target) {
  return Boolean(target?.closest?.('button, input, textarea, select, option, a, .panel-resize-handle'))
}

function getDefaultFloatingPosition(viewport = getViewport()) {
  return {
    x: Math.round(viewport.width / 2 - FLOAT_SIZE / 2),
    y: Math.round(viewport.height / 2 - FLOAT_SIZE / 2 - 40)
  }
}

function clampPosition(position, viewport = getViewport()) {
  const maxX = Math.max(VIEWPORT_PADDING, viewport.width - FLOAT_SIZE - VIEWPORT_PADDING)
  const maxY = Math.max(VIEWPORT_PADDING, viewport.height - FLOAT_SIZE - VIEWPORT_PADDING)

  return {
    x: Math.min(maxX, Math.max(VIEWPORT_PADDING, Math.round(position.x))),
    y: Math.min(maxY, Math.max(VIEWPORT_PADDING, Math.round(position.y)))
  }
}

function getStoredFloatingPosition(config = agentConfig.value, viewport = getViewport()) {
  const x = Number.isFinite(Number(config.floatingButton?.x))
    ? Number(config.floatingButton.x)
    : getDefaultFloatingPosition(viewport).x
  const y = Number.isFinite(Number(config.floatingButton?.y))
    ? Number(config.floatingButton.y)
    : getDefaultFloatingPosition(viewport).y

  return clampPosition({ x, y }, viewport)
}

function syncFloatingPositionFromConfig(config = agentConfig.value) {
  const viewport = getViewport()
  floatingPosition.value = getStoredFloatingPosition(config, viewport)
}

function detectHiddenCorner(position, viewport = getViewport()) {
  const maxX = Math.max(VIEWPORT_PADDING, viewport.width - FLOAT_SIZE - VIEWPORT_PADDING)
  const maxY = Math.max(VIEWPORT_PADDING, viewport.height - FLOAT_SIZE - VIEWPORT_PADDING)
  const centerX = position.x + FLOAT_SIZE / 2
  const centerY = position.y + FLOAT_SIZE / 2
  const touchingLeft = position.x <= VIEWPORT_PADDING
  const touchingRight = position.x >= maxX
  const touchingTop = position.y <= VIEWPORT_PADDING
  const touchingBottom = position.y >= maxY

  if (touchingTop && touchingLeft) return 'top-left'
  if (touchingTop && touchingRight) return 'top-right'
  if (touchingBottom && touchingLeft) return 'bottom-left'
  if (touchingBottom && touchingRight) return 'bottom-right'

  if (touchingLeft) {
    return centerY < viewport.height / 2 ? 'top-left' : 'bottom-left'
  }

  if (touchingRight) {
    return centerY < viewport.height / 2 ? 'top-right' : 'bottom-right'
  }

  if (touchingTop) {
    return centerX < viewport.width / 2 ? 'top-left' : 'top-right'
  }

  if (touchingBottom) {
    return centerX < viewport.width / 2 ? 'bottom-left' : 'bottom-right'
  }

  return null
}

function getRevealPosition(corner, viewport = getViewport()) {
  const inset = 22
  const topY = 28
  const bottomY = Math.max(28, viewport.height - FLOAT_SIZE - 28)
  const leftX = inset
  const rightX = Math.max(inset, viewport.width - FLOAT_SIZE - inset)

  switch (corner) {
    case 'top-left':
      return { x: leftX, y: topY }
    case 'bottom-left':
      return { x: leftX, y: bottomY }
    case 'bottom-right':
      return { x: rightX, y: bottomY }
    case 'top-right':
    default:
      return { x: rightX, y: topY }
  }
}

function scrollContentToBottom() {
  if (!contentScrollRef.value) return
  contentScrollRef.value.scrollTop = contentScrollRef.value.scrollHeight
}

function formatBrowserErrorLocation(errorItem = {}) {
  const file = String(errorItem?.filename || errorItem?.source || '').trim()
  const shortFile = file ? file.split('/').pop().split('\\').pop().split('?')[0] : ''
  const line = Number.isFinite(Number(errorItem?.lineno)) && Number(errorItem.lineno) > 0 ? Number(errorItem.lineno) : null
  const col = Number.isFinite(Number(errorItem?.colno)) && Number(errorItem.colno) > 0 ? Number(errorItem.colno) : null
  if (!shortFile && !line && !col) return ''
  return [shortFile, line, col].filter((item) => item !== null && item !== '').join(':')
}

function clearFloatingDragTimer() {
  if (floatingDragStartTimer !== null) {
    window.clearTimeout(floatingDragStartTimer)
    floatingDragStartTimer = null
  }
}

function getFloatingDragPoint(event) {
  const touch = event?.touches?.[0] || event?.changedTouches?.[0]
  if (touch) {
    return {
      x: touch.clientX,
      y: touch.clientY
    }
  }

  return {
    x: event?.clientX || 0,
    y: event?.clientY || 0
  }
}

function handleFloatingDragStart(event) {
  if (!props.floatingVisible) return
  if (typeof event.button === 'number' && event.button === 2) return

  const { x: startX, y: startY } = getFloatingDragPoint(event)

  isDragging.value = false
  activeDrag = {
    startX,
    startY,
    originX: floatingPosition.value.x,
    originY: floatingPosition.value.y,
    moved: false,
    longPressReady: false
  }

  clearFloatingDragTimer()
  floatingDragStartTimer = window.setTimeout(() => {
    if (activeDrag) {
      activeDrag.longPressReady = true
    }
  }, 300)

  window.addEventListener('mousemove', handleFloatingDragMove)
  window.addEventListener('mouseup', handleFloatingDragEnd)
  window.addEventListener('touchmove', handleFloatingDragMove, { passive: true })
  window.addEventListener('touchend', handleFloatingDragEnd)
  window.addEventListener('touchcancel', handleFloatingDragEnd)
}

function handleFloatingDragMove(event) {
  if (!activeDrag || !activeDrag.longPressReady) return

  const { x: currentX, y: currentY } = getFloatingDragPoint(event)
  const deltaX = currentX - activeDrag.startX
  const deltaY = currentY - activeDrag.startY

  if (!activeDrag.moved && Math.hypot(deltaX, deltaY) < 6) return

  activeDrag.moved = true
  isDragging.value = true

  floatingPosition.value = clampPosition({
    x: activeDrag.originX + deltaX,
    y: activeDrag.originY + deltaY
  })
}

function handleFloatingDragEnd() {
  if (!activeDrag) {
    clearFloatingDragTimer()
    cleanupDragListeners()
    isDragging.value = false
    return
  }

  const wasMoved = activeDrag.moved
  const wasLongPress = activeDrag.longPressReady

  clearFloatingDragTimer()
  cleanupDragListeners()
  activeDrag = null

  if (!wasMoved) {
    isDragging.value = false
    if (wasLongPress) {
      suppressClickUntil = Date.now() + 260
    } else {
      // 短按（非长按、非拖动）：直接打开面板
      // 在触屏设备上 touchstart.prevent 会阻止合成 click 事件，
      // 因此 @click="handleFloatingClick" 不会触发，需要在此处直接打开面板。
      // 桌面端 mouseup 后 click 仍会触发，通过 suppressClickUntil 防止重复打开。
      suppressClickUntil = Date.now() + 260
      openPanel('home')
    }
    return
  }

  suppressClickUntil = Date.now() + 260
  finalizeFloatingPosition()
}

function cleanupDragListeners() {
  window.removeEventListener('mousemove', handleFloatingDragMove)
  window.removeEventListener('mouseup', handleFloatingDragEnd)
  window.removeEventListener('touchmove', handleFloatingDragMove)
  window.removeEventListener('touchend', handleFloatingDragEnd)
  window.removeEventListener('touchcancel', handleFloatingDragEnd)
}

async function finalizeFloatingPosition() {
  isDragging.value = false
  const viewport = getViewport()
  const clamped = clampPosition(floatingPosition.value, viewport)
  const hiddenCorner = detectHiddenCorner(clamped, viewport)

  floatingPosition.value = clamped

  if (hiddenCorner) {
    panelVisible.value = false
    await patchAgentConfig({
      floatingButton: {
        x: clamped.x,
        y: clamped.y,
        hidden: true,
        hiddenCorner
      }
    })
    return
  }

  await patchAgentConfig({
    floatingButton: {
      x: clamped.x,
      y: clamped.y,
      hidden: false,
      hiddenCorner: null
    }
  })
}

async function openPanel(target = 'home') {
  panelVisible.value = true

  const viewport = getViewport()
  const isMobileSize = viewport.width <= 640
  const needsInit = panelTransform.value.x === 0 && panelTransform.value.y === 0

  // 手机端每次打开都重新计算尺寸和居中，桌面端只在首次初始化
  if (needsInit || isMobileSize) {
    let initWidth = 480
    let initHeight = 860
    const padding = isMobileSize ? 16 : 48
    
    // 如果是手机或小屏幕，缩小初始尺寸
    if (isMobileSize || viewport.width < initWidth + padding || viewport.height < initHeight + padding) {
      const targetScale = Math.min(
        (viewport.width - padding) / 480,
        (viewport.height - padding) / 860
      )
      const finalScale = Math.max(0.45, Math.min(targetScale, 1))
      initWidth = Math.round(Math.max(260, 480 * finalScale))
      initHeight = Math.round(Math.max(420, 860 * finalScale))
    }
    
    panelTransform.value.width = initWidth
    panelTransform.value.height = initHeight
    panelTransform.value.x = Math.max(4, Math.round((viewport.width - initWidth) / 2))
    panelTransform.value.y = Math.max(4, Math.round((viewport.height - initHeight) / 2))
  }

  if (target === 'settings') {
    localSettings.value = createEditableSettings(agentConfig.value)
    await setActiveApp('settings')
    return
  }

  if (target === 'qa') {
    await setActiveApp('qa')
    qaView.value = 'list'
    return
  }

  if (target === 'tasks') {
    await setActiveApp('tasks')
    taskView.value = 'list'
    return
  }

  await setActiveApp('home')
}

async function handleFloatingClick() {
  if (Date.now() < suppressClickUntil || isDragging.value) return
  await openPanel('home')
}

async function restoreFromCorner() {
  const target = getStoredFloatingPosition(agentConfig.value)
  floatingPosition.value = target

  await patchAgentConfig({
    floatingButton: {
      x: target.x,
      y: target.y,
      hidden: false,
      hiddenCorner: null
    }
  })
}

function closePanel() {
  panelVisible.value = false
}

async function openHome() {
  await openPanel('home')
}

async function openQaHome() {
  await openPanel('qa')
}

async function openTasksHome() {
  await openPanel('tasks')
}

async function openSettingsApp() {
  await openPanel('settings')
}

function handleBackButton() {
  if (activeApp.value === 'qa' && qaView.value === 'detail') {
    qaView.value = 'list'
    return
  }
  if (activeApp.value === 'tasks' && taskView.value === 'detail') {
    taskView.value = 'list'
  }
}

async function handleCreateQaSession() {
  const session = await createQaSession(`答疑 ${formatDateTime(Date.now())}`)
  if (session) {
    qaView.value = 'detail'
  }
}

async function handleCreateTaskSession() {
  const session = await createTaskSession(`任务 ${formatDateTime(Date.now())}`)
  if (session) {
    taskView.value = 'detail'
  }
}

async function openQaSession(sessionId) {
  await activateQaSession(sessionId)
  await setActiveApp('qa')
  qaView.value = 'detail'
}

async function openTaskSession(sessionId) {
  await activateTaskSession(sessionId)
  await setActiveApp('tasks')
  taskView.value = 'detail'
}

async function handleQaSubmit() {
  const text = qaDraft.value.trim()
  if (!text || sending.value || !agentConfig.value.enabled) return

  qaDraft.value = ''
  qaView.value = 'detail'
  await setActiveApp('qa')
  await sendQaMessage(text)
}

async function handleTaskSubmit() {
  const text = taskDraft.value.trim()
  if (!text || sending.value || !agentConfig.value.enabled) return

  taskDraft.value = ''
  taskView.value = 'detail'
  await setActiveApp('tasks')
  await sendMessage(text)
}

async function handleOptionClick(option) {
  if (!option || sending.value) return
  taskView.value = 'detail'
  await setActiveApp('tasks')
  await handleChoiceInput(option.label || option.value || '')
}

async function handleConfirmAction() {
  if (sending.value) return
  taskView.value = 'detail'
  await setActiveApp('tasks')
  await handleConfirmationInput('确认')
}

async function handleCancelAction() {
  if (sending.value) return
  taskView.value = 'detail'
  await setActiveApp('tasks')
  await handleConfirmationInput('取消')
}

async function quickEnableAgent() {
  localSettings.value.enabled = true
  await handleSaveSettings()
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
  const position = clampPosition(getDefaultFloatingPosition())
  floatingPosition.value = position
  await patchAgentConfig({
    floatingButton: {
      x: position.x,
      y: position.y,
      hidden: false,
      hiddenCorner: null
    }
  })
}

async function handleClearQaConversation() {
  await clearQaConversationAction()
  qaView.value = 'detail'
  await nextTick()
  scrollContentToBottom()
}

async function handleClearTaskConversation() {
  await clearTaskConversationAction()
  taskView.value = 'detail'
  await nextTick()
  scrollContentToBottom()
}

async function handleDeleteQaSession(sessionId) {
  let confirmed = false

  try {
    confirmed = await showConfirm('确定要删除这个答疑会话吗？删除后无法恢复。')
  } catch (err) {
    confirmed = window.confirm('确定要删除这个答疑会话吗？删除后无法恢复。')
  }

  if (!confirmed) return
  await deleteQaSession(sessionId)
}

async function handleDeleteTaskSession(sessionId) {
  let confirmed = false

  try {
    confirmed = await showConfirm('确定要删除这个任务记录吗？删除后无法恢复。')
  } catch (err) {
    confirmed = window.confirm('确定要删除这个任务记录吗？删除后无法恢复。')
  }

  if (!confirmed) return
  await deleteTaskSession(sessionId)
}

async function handleSaveSettings() {
  await persistAgentConfig({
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
  })

  localSettings.value = createEditableSettings(agentConfig.value)
}

async function handleExternalOpenPanel(event) {
  const tab = event?.detail?.tab
  if (tab === 'settings') {
    await openPanel('settings')
    return
  }
  if (tab === 'tasks') {
    await openPanel('tasks')
    return
  }
  if (tab === 'qa' || tab === 'chat') {
    await openPanel('qa')
    return
  }
  await openPanel('home')
}

async function handleExternalOpenSettings() {
  await openPanel('settings')
}

function handlePanelHeaderPointerDown(event) {
  if (isPanelResizing.value || isPanelDragging.value) return
  if (event.pointerType === 'mouse' && event.button !== 0) return
  if (shouldIgnorePanelHeaderDrag(event.target)) return

  event.preventDefault()
  resetPanelDragState()

  panelDragPointerId = event.pointerId
  panelDragPointerType = event.pointerType || 'mouse'
  panelPressOrigin = {
    startX: event.clientX,
    startY: event.clientY
  }
  isPanelDragPending.value = true

  // 触屏设备：移动超过阈值后立即开始拖拽，无需长按
  // 鼠标设备：保留长按机制
  if (panelDragPointerType === 'mouse') {
    panelLongPressTimer = window.setTimeout(() => {
      if (!isPanelDragPending.value) return
      isPanelDragPending.value = false
      isPanelDragging.value = true
      panelDragOrigin = {
        x: panelTransform.value.x,
        y: panelTransform.value.y,
        startX: panelPressOrigin.startX,
        startY: panelPressOrigin.startY
      }
    }, PANEL_DRAG_LONG_PRESS_MS)
  }

  window.addEventListener('pointermove', handlePanelHeaderPointerMove)
  window.addEventListener('pointerup', handlePanelHeaderPointerUp)
  window.addEventListener('pointercancel', handlePanelHeaderPointerUp)
}

function handlePanelHeaderPointerMove(event) {
  if (panelDragPointerId !== null && event.pointerId !== panelDragPointerId) return

  if (isPanelDragging.value) {
    const dx = event.clientX - panelDragOrigin.startX
    const dy = event.clientY - panelDragOrigin.startY
    const nextPosition = clampPanelPosition({
      x: panelDragOrigin.x + dx,
      y: panelDragOrigin.y + dy
    })

    panelTransform.value.x = nextPosition.x
    panelTransform.value.y = nextPosition.y
    return
  }

  if (!isPanelDragPending.value) return

  const movedDistance = Math.hypot(
    event.clientX - panelPressOrigin.startX,
    event.clientY - panelPressOrigin.startY
  )

  // 触屏设备：移动超过阈值后立即进入拖拽模式（无需长按等待）
  if (panelDragPointerType === 'touch' && movedDistance > PANEL_DRAG_TOUCH_MOVE_THRESHOLD) {
    clearPanelLongPressTimer()
    isPanelDragPending.value = false
    isPanelDragging.value = true
    panelDragOrigin = {
      x: panelTransform.value.x,
      y: panelTransform.value.y,
      startX: panelPressOrigin.startX,
      startY: panelPressOrigin.startY
    }
    return
  }

  // 鼠标设备：移动过远则取消长按等待
  if (panelDragPointerType === 'mouse' && movedDistance > PANEL_DRAG_CANCEL_DISTANCE) {
    resetPanelDragState()
  }
}

function handlePanelHeaderPointerUp(event) {
  if (panelDragPointerId !== null && event.pointerId !== panelDragPointerId) return
  resetPanelDragState()
}

function handlePanelResizeStart(event, dir) {
  event.preventDefault()
  isPanelResizing.value = true
  panelResizePointerId = event.pointerId
  panelResizeOrigin = {
    width: panelTransform.value.width,
    height: panelTransform.value.height,
    x: panelTransform.value.x,
    y: panelTransform.value.y,
    startX: event.clientX,
    startY: event.clientY,
    dir
  }

  // 捕获 pointer 以确保触屏设备上的持续跟踪
  try { event.target.setPointerCapture(event.pointerId) } catch (_) {}
  
  window.addEventListener('pointermove', handlePanelResizeMove)
  window.addEventListener('pointerup', handlePanelResizeEnd)
  window.addEventListener('pointercancel', handlePanelResizeEnd)
}

function handlePanelResizeMove(event) {
  if (!isPanelResizing.value) return
  if (panelResizePointerId !== null && event.pointerId !== panelResizePointerId) return
  
  const dx = event.clientX - panelResizeOrigin.startX
  const dy = event.clientY - panelResizeOrigin.startY
  const { dir } = panelResizeOrigin
  
  let newWidth = panelResizeOrigin.width
  let newHeight = panelResizeOrigin.height
  let newX = panelResizeOrigin.x
  let newY = panelResizeOrigin.y
  
  if (dir.includes('e')) newWidth += dx
  if (dir.includes('w')) {
    newWidth -= dx
    newX += dx
  }
  if (dir.includes('s')) newHeight += dy
  if (dir.includes('n')) {
    newHeight -= dy
    newY += dy
  }
  
  // 最小尺寸限制（手机端更小）
  const viewport = getViewport()
  const isMobile = viewport.width <= 640
  const minWidth = isMobile ? 220 : 280
  const minHeight = isMobile ? 360 : 480
  
  if (newWidth >= minWidth) {
    panelTransform.value.width = newWidth
    panelTransform.value.x = newX
  }
  
  if (newHeight >= minHeight) {
    panelTransform.value.height = newHeight
    panelTransform.value.y = newY
  }
}

function handlePanelResizeEnd(event) {
  if (panelResizePointerId !== null && event && event.pointerId !== panelResizePointerId) return
  isPanelResizing.value = false
  panelResizePointerId = null
  window.removeEventListener('pointermove', handlePanelResizeMove)
  window.removeEventListener('pointerup', handlePanelResizeEnd)
  window.removeEventListener('pointercancel', handlePanelResizeEnd)
}

function handleResize() {
  if (!agentConfig.value.floatingButton.hidden) {
    syncFloatingPositionFromConfig(agentConfig.value)
  }

  const nextPanelPosition = clampPanelPosition(panelTransform.value)
  panelTransform.value.x = nextPanelPosition.x
  panelTransform.value.y = nextPanelPosition.y
}

function formatStageLabel(stage) {
  const stageMap = {
    idle: '待命中',
    researching: '查阅中',
    planning: '规划中',
    awaiting_choice: '等待选择',
    awaiting_confirmation: '等待确认',
    executing: '执行中',
    completed: '已完成',
    failed: '已失败'
  }
  return stageMap[stage] || '处理中'
}

function getTodoStatusLabel(status) {
  const statusMap = {
    pending: '待办',
    in_progress: '进行中',
    completed: '完成',
    blocked: '阻塞'
  }
  return statusMap[status] || '待办'
}

function formatTime(timestamp) {
  const date = new Date(timestamp || Date.now())
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

function formatDateTime(timestamp) {
  const date = new Date(timestamp || Date.now())
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${month}-${day} ${hours}:${minutes}`
}

function renderAgentMarkdown(text) {
  if (!text) return ''
  try {
    const raw = marked.parse(String(text), { breaks: true })
    return DOMPurify.sanitize(raw, {
      ALLOWED_TAGS: [
        'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'del',
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'ul', 'ol', 'li',
        'blockquote', 'pre', 'code',
        'a', 'hr', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
        'span', 'div', 'sub', 'sup'
      ],
      ALLOWED_ATTR: ['href', 'target', 'rel', 'class']
    })
  } catch (error) {
    console.warn('[AgentAssistant] Markdown 渲染失败，回退纯文本。', error)
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
  }
}

onMounted(() => {
  resizeHandler = () => handleResize()
  syncFloatingPositionFromConfig(agentConfig.value)

  window.addEventListener('resize', resizeHandler)
  window.addEventListener(OPEN_PANEL_EVENT, handleExternalOpenPanel)
  window.addEventListener(OPEN_SETTINGS_EVENT, handleExternalOpenSettings)
})

onUnmounted(() => {
  cleanupDragListeners()
  resetPanelDragState()
  clearChoiceCountdownTimer()
  if (resizeHandler) {
    window.removeEventListener('resize', resizeHandler)
  }
  window.removeEventListener(OPEN_PANEL_EVENT, handleExternalOpenPanel)
  window.removeEventListener(OPEN_SETTINGS_EVENT, handleExternalOpenSettings)
})
</script>

<style scoped>
.agent-assistant-root {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 260;
}

.agent-floating-maiden,
.agent-hidden-peek,
.agent-phone-overlay {
  pointer-events: auto;
}

.agent-floating-maiden {
  position: fixed;
  width: 96px;
  height: 96px;
  border: none;
  background: transparent;
  padding: 0;
  cursor: grab;
  z-index: 262;
  transition: transform 0.22s ease, filter 0.22s ease;
}

.agent-floating-maiden.is-dragging {
  cursor: grabbing;
  transform: scale(1.06);
}

.agent-floating-maiden:hover {
  transform: translateY(-2px) scale(1.05);
}

.float-avatar {
  position: absolute;
  inset: 10px;
  width: calc(100% - 20px);
  height: calc(100% - 20px);
  object-fit: contain;
  filter: drop-shadow(0 4px 8px rgba(255, 255, 255, 0.45));
  pointer-events: none; /* 禁用图片的鼠标事件，防止拖拽时触发图片默认行为 */
  user-select: none;
  -webkit-user-drag: none;
}

.float-status {
  position: absolute;
  left: 50%;
  bottom: -10px;
  transform: translateX(-50%);
  min-width: 86px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 11px;
  letter-spacing: 1px;
  color: #6d5379;
  background: linear-gradient(180deg, rgba(255, 250, 244, 0.96), rgba(241, 226, 199, 0.96));
  border: 1px solid rgba(216, 182, 122, 0.6);
  box-shadow: 0 8px 18px rgba(71, 54, 36, 0.18);
  white-space: nowrap;
}

.agent-floating-maiden.is-resting .float-status {
  color: #8c7265;
  background: linear-gradient(180deg, rgba(252, 244, 235, 0.96), rgba(231, 216, 203, 0.96));
}

/* 翅膀特效 */
.avatar-wings {
  position: absolute;
  top: 40%;
  left: 50%;
  width: 130px;
  height: 60px;
  transform: translate(-50%, -50%);
  z-index: -1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.avatar-wings.is-flying {
  opacity: 1;
}

.wing {
  width: 50px;
  height: 50px;
  transform-origin: 90% 45%;
}

.wing.left {
  animation: flapIdleLeft 3s infinite alternate ease-in-out;
}

.wing.right {
  animation: flapIdleRight 3s infinite alternate ease-in-out;
}

.is-flying .wing.left {
  animation: flapFastLeft 0.15s infinite alternate ease-in-out;
}

.is-flying .wing.right {
  animation: flapFastRight 0.15s infinite alternate ease-in-out;
}

@keyframes flapIdleLeft { 0% { transform: rotate(5deg) rotateY(0deg); } 100% { transform: rotate(-15deg) rotateY(40deg); } }
@keyframes flapIdleRight { 0% { transform: scaleX(-1) rotate(5deg) rotateY(0deg); } 100% { transform: scaleX(-1) rotate(-15deg) rotateY(40deg); } }
@keyframes flapFastLeft { 0% { transform: rotate(20deg) rotateY(0deg); } 100% { transform: rotate(-30deg) rotateY(60deg); } }
@keyframes flapFastRight { 0% { transform: scaleX(-1) rotate(20deg) rotateY(0deg); } 100% { transform: scaleX(-1) rotate(-30deg) rotateY(60deg); } }

.agent-hidden-peek {
  position: fixed;
  width: 6px;
  height: 34px;
  border: none;
  background: transparent;
  box-shadow: none;
  padding: 0;
  z-index: 261;
  cursor: pointer;
  overflow: visible;
}

.peek-line {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(244, 218, 120, 0.98), rgba(212, 168, 83, 0.94));
  box-shadow:
    0 0 6px rgba(244, 218, 120, 0.95),
    0 0 12px rgba(212, 168, 83, 0.55);
  opacity: 0.96;
}

.agent-hidden-peek.edge-left .peek-line {
  border-radius: 0 999px 999px 0;
}

.agent-hidden-peek.edge-right .peek-line {
  border-radius: 999px 0 0 999px;
}

.agent-phone-overlay {
  position: fixed;
  inset: 0;
  z-index: 265;
  padding: 24px 32px;
  pointer-events: none;
}

.agent-phone-shell {
  position: absolute;
  pointer-events: auto;
  border-radius: 38px;
  background: transparent;
  box-shadow:
    0 32px 60px rgba(17, 26, 44, 0.3),
    inset 0 0 0 1px rgba(255, 255, 255, 0.88),
    inset 0 -8px 22px rgba(190, 162, 111, 0.18);
  padding: 0;
  touch-action: none;
}

.agent-phone-shell.is-dragging {
  cursor: grabbing;
}

.agent-phone-shell.is-resizing {
  transition: none;
}

.panel-resize-handle {
  position: absolute;
  width: 24px;
  height: 24px;
  z-index: 20;
  touch-action: none;
}

.panel-resize-handle.top-left {
  top: -4px;
  left: -4px;
  cursor: nwse-resize;
}

.panel-resize-handle.top-right {
  top: -4px;
  right: -4px;
  cursor: nesw-resize;
}

.panel-resize-handle.bottom-left {
  bottom: -4px;
  left: -4px;
  cursor: nesw-resize;
}

.panel-resize-handle.bottom-right {
  bottom: -4px;
  right: -4px;
  cursor: nwse-resize;
}

.phone-top-cutout {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  width: 144px;
  height: 20px;
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(112, 102, 94, 0.86), rgba(43, 37, 36, 0.9));
  box-shadow: inset 0 2px 4px rgba(255, 255, 255, 0.12);
  z-index: 10;
}

.phone-home-indicator {
  position: absolute;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  width: 132px;
  height: 5px;
  border-radius: 999px;
  background: rgba(113, 96, 79, 0.35);
}

.agent-phone-screen {
  position: relative;
  height: 100%;
  border-radius: 38px; /* 匹配外壳圆角 */
  overflow: hidden;
  z-index: 2;
  background: transparent;
}

.agent-phone-screen-bg {
  position: absolute;
  inset: 0;
  background-size: 100% 100%;
  background-position: center;
  background-repeat: no-repeat;
  z-index: 0;
  /* 移除 opacity 让背景更清晰，如果你想让壁纸变暗一点可以设置一个较高的透明度遮罩 */
}

.agent-phone-screen-bg::after {
  content: '';
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0.2); /* 更轻量的白色半透明遮罩，或者可以直接设为0 */
}

.agent-phone-screen-content {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  z-index: 1;
  overflow: hidden;
}

.agent-phone-header {
  padding: 34px 18px 14px;
  background: rgba(255, 255, 255, 0.15); /* 降低头部背景透明度 */
  backdrop-filter: blur(10px); /* 添加一点毛玻璃效果 */
  -webkit-backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
  cursor: grab;
  user-select: none;
}

.agent-phone-header.is-drag-pending,
.agent-phone-header.is-dragging {
  cursor: grabbing;
}

.header-main {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-avatar-wrap {
  position: relative;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  flex-shrink: 0;
}

.header-avatar-ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.8);
  box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.4);
}

.header-avatar {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  background: rgba(255, 255, 255, 0.8);
}

.header-text {
  min-width: 0;
}

.header-title {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: #2a2226;
  letter-spacing: 1px;
  text-shadow: 0 1px 3px rgba(255, 255, 255, 0.6);
}

.header-subtitle {
  margin: 4px 0 0;
  font-size: 11px;
  letter-spacing: 2px;
  color: rgba(42, 34, 38, 0.72);
  text-shadow: 0 1px 2px rgba(255, 255, 255, 0.5);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
}

.header-actions-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.nav-pill,
.primary-btn,
.minor-btn,
.send-btn,
.close-btn,
.confirm-btn,
.app-card,
.session-card {
  border: none;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
}

.nav-pill,
.minor-btn {
  min-height: 38px;
  padding: 0 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.5); /* 降低按钮透明度 */
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: #444; /* 深色字体以便在浅色背景上阅读 */
  font-size: 13px;
  border: 1px solid rgba(255, 255, 255, 0.6);
}

.nav-pill.secondary {
  color: #5a7aa8;
}

.close-btn {
  margin-left: auto;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.66);
  color: #7f6760;
  font-size: 20px;
}

.app-page,
.app-home-view {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.app-home-view {
  padding: 18px;
  gap: 16px;
}

.home-hero-card,
.settings-card,
.workflow-card,
.session-card,
.page-toolbar,
.home-footer-note {
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.4); /* 让卡片半透明 */
  backdrop-filter: blur(12px); /* 配合毛玻璃效果 */
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.5);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
}

.home-hero-card {
  padding: 16px;
}

.hero-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.hero-badge,
.status-chip,
.stage-pill {
  display: inline-flex;
  align-items: center;
  min-height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  font-size: 12px;
  color: #6e5b62;
  background: rgba(255, 255, 255, 0.74);
  border: 1px solid rgba(213, 184, 133, 0.35);
}

.hero-badge.online,
.status-chip.online {
  color: #3b8a88;
  background: #d1f4f0;
  border: none;
  font-weight: normal;
  box-shadow: none;
}

.hero-meta {
  font-size: 12px;
  color: rgba(93, 77, 83, 0.72);
}

.hero-title {
  margin-top: 12px;
  font-size: 20px;
  font-weight: 700;
  color: #5d4d53;
}

.hero-desc {
  margin-top: 10px;
  font-size: 13px;
  line-height: 1.7;
  color: rgba(93, 77, 83, 0.82);
}

.app-home-view {
  background: transparent;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.home-hero-card {
  padding: 16px;
}

.home-hero-card.mobile-style {
  padding: 24px 20px 12px;
  background: transparent;
  border: none;
  box-shadow: none;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.mobile-time {
  font-size: 32px;
  font-weight: 600;
  color: #fff;
  letter-spacing: 1px;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.45), 0 1px 2px rgba(0, 0, 0, 0.3);
}

.mobile-status-bar {
  display: flex;
  align-items: center;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: #3b8a88;
  margin-right: 6px;
}

.app-grid-container {
  padding: 40px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24px;
  flex: 1;
}

.app-grid-row {
  display: flex;
  justify-content: center;
  gap: 32px;
  width: 100%;
}

.app-icon-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  background: transparent;
  border: none;
  padding: 0;
  cursor: pointer;
  width: 100%;
}

.app-icon-wrap {
  width: 64px;
  height: 64px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.85);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.08), inset 0 1px 1px rgba(255, 255, 255, 1);
  display: flex;
  justify-content: center;
  align-items: center;
  transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  position: relative;
  overflow: hidden;
}

.app-icon-wrap::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 50%;
  background: linear-gradient(180deg, rgba(255,255,255,0.6) 0%, rgba(255,255,255,0) 100%);
  border-radius: 18px 18px 0 0;
  pointer-events: none;
}

.app-icon-btn.task .app-icon-wrap {
  background: linear-gradient(180deg, #d8eeff, #b3d9ff);
}

.app-icon-btn.qa .app-icon-wrap {
  background: linear-gradient(180deg, #e2f5ec, #c2e2d4);
}

.app-icon-btn.settings .app-icon-wrap {
  background: linear-gradient(180deg, #ece9e8, #ded8d6);
}

.app-icon-btn:hover .app-icon-wrap {
  transform: translateY(-4px) scale(1.08);
  box-shadow: 0 12px 20px rgba(0, 0, 0, 0.15), inset 0 2px 0 rgba(255, 255, 255, 0.9);
}

.app-icon-btn:active .app-icon-wrap {
  transform: translateY(1px) scale(0.95);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.app-name {
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.5), 0 0 8px rgba(0, 0, 0, 0.2);
  white-space: nowrap;
}

.app-icon-btn.task .app-icon-wrap {
  background: linear-gradient(180deg, #e6f3ff, #cce6ff);
}

.app-icon-btn.qa .app-icon-wrap {
  background: linear-gradient(180deg, #f0f7f4, #d1e8df);
}

.app-icon-btn.settings .app-icon-wrap {
  background: linear-gradient(180deg, #f5f5f5, #e0e0e0);
}

.session-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 14px 24px rgba(95, 82, 70, 0.14);
}

.page-toolbar {
  padding: 14px 16px;
  margin: 16px 16px 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.page-toolbar.compact {
  margin-bottom: 12px;
}

.page-title-group h3 {
  margin: 0;
  font-size: 18px;
  color: #5d4d53;
}

.page-title-group p {
  margin: 4px 0 0;
  font-size: 12px;
  line-height: 1.55;
  color: rgba(93, 77, 83, 0.72);
}

.primary-btn {
  min-height: 40px;
  padding: 0 16px;
  border-radius: 14px;
  background: linear-gradient(180deg, rgba(113, 191, 255, 0.92), rgba(91, 155, 224, 0.92));
  color: #ffffff;
  box-shadow: 0 10px 18px rgba(91, 155, 224, 0.18);
}

.toolbar-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.session-list,
.settings-scroll,
.message-scroll,
.task-detail-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 12px 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.session-card {
  padding: 14px;
  text-align: left;
  position: relative;
}

.session-card-content {
  cursor: pointer;
}

.session-card.qa-card {
  padding-bottom: 52px;
}

.session-card.active {
  border-color: rgba(111, 191, 255, 0.4);
  box-shadow: 0 14px 22px rgba(91, 155, 224, 0.16);
}

.session-card-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
}

.session-title {
  font-size: 15px;
  font-weight: 700;
  color: #5d4d53;
}

.session-time {
  font-size: 11px;
  color: rgba(93, 77, 83, 0.6);
}

.session-summary {
  margin-top: 10px;
  font-size: 13px;
  line-height: 1.65;
  color: rgba(93, 77, 83, 0.78);
}

.session-runtime-meta {
  margin-top: 10px;
}

.stage-pill {
  color: #5677a4;
  background: rgba(223, 237, 255, 0.92);
  border-color: rgba(107, 158, 222, 0.3);
}

.delete-session-btn {
  position: absolute;
  bottom: 14px;
  right: 14px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.5);
  color: rgba(220, 53, 69, 0.7);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  z-index: 2;
}

.delete-session-btn:hover {
  background: rgba(220, 53, 69, 0.1);
  color: #dc3545;
  transform: scale(1.1);
}

.workflow-status-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 0 16px 4px;
}

.status-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.5px;
  background: rgba(220, 214, 206, 0.6);
  color: #7f6760;
  border: 1px solid rgba(171, 146, 126, 0.4);
}

.status-chip.online {
  background: rgba(214, 238, 222, 0.9);
  color: #4a805f;
  border-color: rgba(119, 189, 146, 0.4);
}

.status-chip.workflow-chip {
  color: #5d77a7;
  background: rgba(221, 236, 255, 0.88);
  border-color: rgba(121, 164, 219, 0.35);
}

.status-chip.muted {
  color: #89756c;
}

.workflow-summary-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 20px;
  background: linear-gradient(180deg, rgba(250, 246, 240, 0.96), rgba(242, 235, 222, 0.94));
  border-top: 1px solid rgba(214, 181, 128, 0.28);
  border-bottom: 1px solid rgba(214, 181, 128, 0.28);
  cursor: pointer;
  user-select: none;
  font-size: 14px;
  z-index: 10;
  box-shadow: 0 4px 12px rgba(95, 82, 70, 0.08);
  transition: all 0.2s ease;
  margin: 12px 16px 8px;
  border-radius: 12px;
}

.workflow-summary-bar:hover {
  background: linear-gradient(180deg, rgba(255, 252, 248, 0.98), rgba(248, 242, 230, 0.96));
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(95, 82, 70, 0.12);
}

.summary-bar-left {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  margin-right: 12px;
}

.summary-bar-kicker {
  font-weight: 700;
  color: #6b5a51;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  display: flex;
  align-items: center;
  gap: 8px;
}

.summary-bar-kicker::before {
  content: '✦';
  color: #d6b580;
  font-size: 14px;
  text-shadow: 0 0 4px rgba(214, 181, 128, 0.4);
}

.summary-bar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.summary-bar-progress {
  color: #8c7365;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.7);
  padding: 4px 8px;
  border-radius: 12px;
  border: 1px solid rgba(214, 181, 128, 0.3);
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.agent-workflow-panel-wrapper {
  /* reset from absolute */
  position: relative;
  z-index: 9;
  pointer-events: auto;
  margin: 0 16px 12px;
}

.agent-workflow-panel-floating {
  max-height: 50vh;
  overflow-y: auto;
  background: rgba(250, 248, 244, 0.6);
  border-radius: 12px;
  padding: 4px;
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  transform-origin: top;
}

/* Custom scrollbar for the floating panel */
.agent-workflow-panel-floating::-webkit-scrollbar {
  width: 6px;
}

.agent-workflow-panel-floating::-webkit-scrollbar-track {
  background: transparent;
}

.agent-workflow-panel-floating::-webkit-scrollbar-thumb {
  background: rgba(180, 160, 140, 0.4);
  border-radius: 3px;
}

.agent-workflow-panel-floating::-webkit-scrollbar-thumb:hover {
  background: rgba(180, 160, 140, 0.6);
}

.agent-workflow-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.workflow-card {
  padding: 14px 16px;
  background: rgba(255, 253, 250, 0.85);
  border: 1px solid rgba(214, 181, 128, 0.25);
  border-radius: 12px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.6);
}

.workflow-card.primary-card {
  background: linear-gradient(180deg, rgba(246, 251, 255, 0.9), rgba(238, 246, 255, 0.85));
  border-color: rgba(136, 172, 216, 0.25);
}

.workflow-card.confirm-card {
  background: linear-gradient(180deg, rgba(255, 250, 245, 0.9), rgba(252, 242, 230, 0.85));
  border-color: rgba(214, 150, 128, 0.25);
}

.workflow-card.summary-card {
  background: linear-gradient(180deg, rgba(251, 249, 255, 0.9), rgba(244, 240, 252, 0.85));
  border-color: rgba(160, 140, 210, 0.25);
}

.collapsible-card .workflow-card-header {
  cursor: pointer;
  user-select: none;
  margin-bottom: 0;
  padding-bottom: 0;
  transition: all 0.2s ease;
}

.collapsible-card:not(.is-collapsed) .workflow-card-header {
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(214, 181, 128, 0.15);
}

.primary-card:not(.is-collapsed) .workflow-card-header {
  border-bottom-color: rgba(136, 172, 216, 0.2);
}

.summary-card:not(.is-collapsed) .workflow-card-header {
  border-bottom-color: rgba(160, 140, 210, 0.15);
}

.collapse-icon {
  font-size: 10px;
  color: rgba(120, 100, 90, 0.5);
  transition: transform 0.2s ease;
}

.qa-browser-error-badge {
  min-width: 32px;
  height: 32px;
  padding: 0 10px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(180deg, #ff7a7a, #d64040);
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.2px;
  box-shadow: 0 8px 18px rgba(198, 57, 57, 0.28);
  border: 1px solid rgba(255, 255, 255, 0.34);
  line-height: 1;
}

.qa-browser-error-badge.is-empty {
  background: linear-gradient(180deg, #f0a2a2, #cd7272);
  box-shadow: 0 6px 14px rgba(180, 95, 95, 0.18);
}

.qa-browser-error-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0;
  margin: 0;
}

.qa-browser-error-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 0;
  border-top: 1px solid rgba(214, 181, 128, 0.18);
}

.qa-browser-error-item:first-child {
  border-top: none;
  padding-top: 0;
}

.qa-browser-error-title {
  font-size: 13px;
  line-height: 1.6;
  color: #6b4e52;
  font-weight: 600;
  white-space: pre-wrap;
}

.qa-browser-error-meta,
.qa-browser-error-empty {
  font-size: 12px;
  line-height: 1.55;
  color: rgba(107, 78, 82, 0.72);
}

.workflow-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.workflow-kicker {
  font-size: 11px;
  letter-spacing: 2px;
  color: rgba(113, 89, 77, 0.72);
}

.workflow-stage-text {
  font-size: 12px;
  color: #5c76a4;
}

.workflow-title {
  font-size: 16px;
  font-weight: 700;
  color: #5d4c53;
  line-height: 1.5;
}

.workflow-summary {
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.65;
  color: rgba(93, 76, 83, 0.82);
  white-space: pre-wrap;
}

.workflow-list,
.todo-list,
.log-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0;
  margin: 0;
}

.workflow-list li,
.log-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
  line-height: 1.6;
  color: rgba(93, 76, 83, 0.82);
}

.workflow-list strong,
.log-title {
  color: #5f4d55;
  font-weight: 700;
}

.todo-item {
  display: flex;
  gap: 10px;
  align-items: flex-start;
}

.todo-badge {
  min-width: 54px;
  text-align: center;
  border-radius: 999px;
  padding: 4px 8px;
  font-size: 11px;
  color: #7b655d;
  background: rgba(255, 255, 255, 0.74);
  border: 1px solid rgba(214, 181, 128, 0.26);
}

.todo-item.status-completed .todo-badge {
  color: #2e7b67;
  background: rgba(222, 247, 236, 0.92);
  border-color: rgba(80, 178, 139, 0.28);
}

.todo-item.status-in_progress .todo-badge {
  color: #416f9f;
  background: rgba(223, 237, 255, 0.92);
  border-color: rgba(107, 158, 222, 0.3);
}

.todo-item.status-blocked .todo-badge {
  color: #a15d54;
  background: rgba(255, 234, 230, 0.94);
  border-color: rgba(214, 124, 107, 0.28);
}

.todo-text {
  flex: 1;
  font-size: 13px;
  line-height: 1.6;
  color: rgba(93, 76, 83, 0.84);
}

.option-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

.option-default-tip {
  margin-bottom: 10px;
  font-size: 12px;
  line-height: 1.6;
  color: rgba(83, 118, 170, 0.82);
}

.option-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(242, 249, 255, 0.96), rgba(230, 240, 251, 0.96));
  padding: 12px 14px;
  text-align: left;
  border: 1px solid transparent;
}

.option-card.default {
  border-color: rgba(91, 155, 224, 0.38);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.65), 0 10px 18px rgba(91, 155, 224, 0.12);
}

.option-topline {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.option-index {
  font-size: 11px;
  letter-spacing: 1px;
  color: rgba(83, 118, 170, 0.72);
}

.option-default-badge {
  display: inline-flex;
  align-items: center;
  min-height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 11px;
  color: #3f6b9f;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid rgba(91, 155, 224, 0.26);
}

.option-title {
  font-size: 14px;
  font-weight: 700;
  color: #4d638f;
}

.option-desc,
.confirm-desc,
.log-detail {
  font-size: 12px;
  line-height: 1.6;
  color: rgba(77, 99, 143, 0.82);
}

.confirm-title {
  font-size: 15px;
  font-weight: 700;
  color: #7a554f;
}

.confirm-desc.emphasis {
  color: #8b5e53;
  margin-top: 8px;
}

.confirm-actions {
  display: flex;
  gap: 10px;
  margin-top: 12px;
}

.confirm-btn {
  flex: 1;
  min-height: 42px;
  border-radius: 14px;
}

.confirm-btn.approve {
  background: linear-gradient(180deg, rgba(113, 191, 255, 0.92), rgba(91, 155, 224, 0.92));
  color: #ffffff;
}

.confirm-btn.reject {
  background: rgba(255, 255, 255, 0.8);
  color: #8e645e;
  border: 1px solid rgba(212, 116, 98, 0.25);
}

.task-message-list,
.message-scroll {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.message-row {
  display: flex;
  gap: 10px;
  align-items: flex-start;
}

.message-row.role-user {
  justify-content: flex-end;
}

.assistant-avatar-column {
  width: 36px;
  flex-shrink: 0;
  display: flex;
  justify-content: center;
}

.message-avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid rgba(215, 184, 122, 0.7);
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.72);
}

.message-bubble-wrap {
  max-width: calc(100% - 58px);
}

.message-row.role-user .message-bubble-wrap {
  max-width: min(84%, 320px);
}

.message-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
  padding: 0 4px;
  font-size: 11px;
  color: rgba(102, 87, 82, 0.66);
}

.message-name {
  font-weight: 700;
  color: #7d6668;
}

.message-bubble {
  line-height: 1.65;
  padding: 12px 14px;
  border-radius: 18px;
  font-size: 14px;
  color: #5d4f53;
  background:
    linear-gradient(180deg, rgba(255, 252, 246, 0.96), rgba(241, 231, 211, 0.94));
  border: 1px solid rgba(212, 181, 126, 0.46);
  box-shadow: 0 10px 20px rgba(95, 82, 70, 0.08);
  word-break: break-word;
  overflow-wrap: break-word;
}

.streaming-preview-bubble {
  opacity: 0.96;
}

/* Markdown 渲染样式 */
.message-bubble.agent-md-content :deep(p) {
  margin: 0 0 0.6em;
  line-height: 1.65;
}
.message-bubble.agent-md-content :deep(p:last-child) {
  margin-bottom: 0;
}
.message-bubble.agent-md-content :deep(strong) {
  font-weight: 700;
  color: #4a3a40;
}
.message-bubble.agent-md-content :deep(em) {
  font-style: italic;
  color: #7a6065;
}
.message-bubble.agent-md-content :deep(ul),
.message-bubble.agent-md-content :deep(ol) {
  margin: 0.4em 0 0.6em;
  padding-left: 1.4em;
}
.message-bubble.agent-md-content :deep(li) {
  margin-bottom: 0.25em;
  line-height: 1.6;
}
.message-bubble.agent-md-content :deep(li:last-child) {
  margin-bottom: 0;
}
.message-bubble.agent-md-content :deep(h1),
.message-bubble.agent-md-content :deep(h2),
.message-bubble.agent-md-content :deep(h3),
.message-bubble.agent-md-content :deep(h4) {
  margin: 0.6em 0 0.3em;
  font-weight: 700;
  color: #4a3a40;
  line-height: 1.4;
}
.message-bubble.agent-md-content :deep(h1) { font-size: 1.15em; }
.message-bubble.agent-md-content :deep(h2) { font-size: 1.08em; }
.message-bubble.agent-md-content :deep(h3) { font-size: 1.02em; }
.message-bubble.agent-md-content :deep(h4) { font-size: 1em; }
.message-bubble.agent-md-content :deep(code) {
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(180, 160, 130, 0.15);
  font-size: 0.9em;
  font-family: 'Consolas', 'Monaco', monospace;
  color: #6b4f3a;
}
.message-bubble.agent-md-content :deep(pre) {
  margin: 0.5em 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(60, 50, 45, 0.06);
  overflow-x: auto;
  font-size: 0.88em;
  line-height: 1.5;
}
.message-bubble.agent-md-content :deep(pre code) {
  padding: 0;
  background: none;
  color: inherit;
}
.message-bubble.agent-md-content :deep(blockquote) {
  margin: 0.4em 0;
  padding: 4px 12px;
  border-left: 3px solid rgba(180, 155, 110, 0.5);
  color: #7a6a60;
  font-style: italic;
}
.message-bubble.agent-md-content :deep(hr) {
  border: none;
  border-top: 1px solid rgba(180, 160, 130, 0.3);
  margin: 0.6em 0;
}
.message-bubble.agent-md-content :deep(a) {
  color: #5b9bd5;
  text-decoration: underline;
}
.message-bubble.agent-md-content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 0.5em 0;
  font-size: 0.92em;
}
.message-bubble.agent-md-content :deep(th),
.message-bubble.agent-md-content :deep(td) {
  padding: 4px 8px;
  border: 1px solid rgba(180, 160, 130, 0.3);
  text-align: left;
}
.message-bubble.agent-md-content :deep(th) {
  background: rgba(180, 160, 130, 0.12);
  font-weight: 600;
}

/* 用户消息气泡中的 Markdown 颜色覆盖 */
.message-row.role-user .message-bubble.agent-md-content :deep(strong) { color: #ffffff; }
.message-row.role-user .message-bubble.agent-md-content :deep(em) { color: rgba(255,255,255,0.85); }
.message-row.role-user .message-bubble.agent-md-content :deep(h1),
.message-row.role-user .message-bubble.agent-md-content :deep(h2),
.message-row.role-user .message-bubble.agent-md-content :deep(h3),
.message-row.role-user .message-bubble.agent-md-content :deep(h4) { color: #ffffff; }
.message-row.role-user .message-bubble.agent-md-content :deep(code) {
  background: rgba(255,255,255,0.18);
  color: #ffffff;
}
.message-row.role-user .message-bubble.agent-md-content :deep(pre) {
  background: rgba(255,255,255,0.1);
}
.message-row.role-user .message-bubble.agent-md-content :deep(blockquote) {
  border-left-color: rgba(255,255,255,0.4);
  color: rgba(255,255,255,0.85);
}
.message-row.role-user .message-bubble.agent-md-content :deep(a) { color: #bde0ff; }

.message-row.role-user .message-bubble {
  background: linear-gradient(180deg, rgba(111, 191, 255, 0.92), rgba(91, 155, 224, 0.92));
  color: #ffffff;
}

.typing-bubble {
  display: inline-flex;
  gap: 6px;
  align-items: center;
}

.typing-bubble span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: rgba(104, 137, 180, 0.72);
  animation: typingPulse 1s ease-in-out infinite;
}

.typing-bubble span:nth-child(2) {
  animation-delay: 0.15s;
}

.typing-bubble span:nth-child(3) {
  animation-delay: 0.3s;
}

.agent-disabled-card {
  margin: 0 16px 12px;
  border-radius: 18px;
  padding: 14px;
  background: linear-gradient(180deg, rgba(253, 247, 238, 0.96), rgba(243, 230, 214, 0.96));
  border: 1px solid rgba(214, 181, 129, 0.44);
  display: flex;
  gap: 12px;
  align-items: center;
}

.disabled-icon {
  width: 38px;
  height: 38px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: #93716b;
  background: rgba(255, 255, 255, 0.78);
  flex-shrink: 0;
}

.disabled-content {
  flex: 1;
}

.disabled-title {
  margin: 0 0 4px;
  font-size: 14px;
  font-weight: 700;
  color: #6f595d;
}

.disabled-desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.55;
  color: rgba(111, 89, 93, 0.78);
}

.disabled-action,
.send-btn {
  min-height: 38px;
  padding: 0 14px;
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(111, 191, 255, 0.92), rgba(91, 155, 224, 0.92));
  color: #ffffff;
  font-size: 13px;
  box-shadow: 0 4px 10px rgba(91, 155, 224, 0.2);
}

.agent-error-tip {
  margin: 0 16px 12px;
  border-radius: 18px;
  padding: 10px 14px;
  background: rgba(255, 234, 229, 0.94);
  border: 1px solid rgba(219, 146, 126, 0.42);
  color: #9b5146;
  font-size: 12px;
}

.agent-input-bar {
  padding: 8px 16px 12px;
  display: flex;
  gap: 8px;
  align-items: flex-end;
  background: linear-gradient(180deg, rgba(255, 250, 243, 0.28), rgba(255, 247, 237, 0.82));
  border-top: 1px solid rgba(214, 182, 131, 0.24);
}

.agent-input {
  flex: 1;
  min-height: 48px;
  max-height: 120px;
  resize: vertical;
  border-radius: 14px;
  border: 1px solid rgba(214, 181, 128, 0.4);
  padding: 10px 12px;
  font-size: 13px;
  line-height: 1.5;
  color: #5a4f56;
  background: rgba(255, 255, 255, 0.85);
  box-shadow: inset 0 2px 4px rgba(95, 82, 70, 0.04);
}

.agent-input:focus {
  outline: none;
  border-color: rgba(91, 155, 224, 0.5);
  background: rgba(255, 255, 255, 0.95);
  box-shadow: inset 0 2px 4px rgba(95, 82, 70, 0.02), 0 0 0 3px rgba(91, 155, 224, 0.1);
}

.settings-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 12px 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.settings-card {
  padding: 16px;
}

.card-heading {
  margin-bottom: 14px;
}

.card-title {
  margin: 0 0 6px;
  font-size: 15px;
  font-weight: 700;
  color: #66525a;
}

.card-desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.55;
  color: rgba(102, 82, 90, 0.74);
}

.toggle-row {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  align-items: flex-start;
  padding: 12px 0;
  border-top: 1px solid rgba(214, 181, 128, 0.18);
}

.toggle-row:first-of-type {
  border-top: none;
  padding-top: 0;
}

.toggle-row input {
  margin-top: 4px;
  width: 18px;
  height: 18px;
  accent-color: #66b4ee;
}

.toggle-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.toggle-text strong {
  font-size: 14px;
  color: #684f58;
}

.toggle-text small {
  font-size: 12px;
  line-height: 1.5;
  color: rgba(104, 79, 88, 0.74);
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
  color: #7c6863;
}

.holy-select,
.holy-input,
.holy-textarea {
  width: 100%;
  border-radius: 16px;
  border: 1px solid rgba(214, 181, 128, 0.36);
  background: rgba(255, 255, 255, 0.82);
  color: #5b4b53;
  padding: 12px 14px;
  font-size: 14px;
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

.settings-footer {
  padding: 12px 16px 18px;
  display: flex;
  gap: 10px;
  border-top: 1px solid rgba(214, 181, 131, 0.22);
  background: rgba(255, 251, 244, 0.62);
}

.footer-btn {
  flex: 1;
}

.agent-float-enter-active,
.agent-float-leave-active,
.agent-phone-enter-active,
.agent-phone-leave-active {
  transition: opacity 0.24s ease, transform 0.24s ease;
}

.agent-float-enter-from,
.agent-float-leave-to,
.agent-phone-enter-from,
.agent-phone-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.96);
}

@keyframes auraFloat {
  0%,
  100% {
    transform: translateY(0);
    filter: saturate(1);
  }
  50% {
    transform: translateY(-4px);
    filter: saturate(1.08);
  }
}

@keyframes typingPulse {
  0%,
  100% {
    transform: scale(0.72);
    opacity: 0.45;
  }
  50% {
    transform: scale(1);
    opacity: 1;
  }
}

@media (max-width: 900px) {
  .agent-phone-overlay {
    padding: 8px;
  }
}

@media (max-width: 640px) {
  .agent-floating-maiden {
    width: 84px;
    height: 84px;
  }

  .float-avatar {
    inset: 8px;
    width: calc(100% - 16px);
    height: calc(100% - 16px);
  }

  .agent-phone-overlay {
    padding: 2px;
  }

  .agent-phone-shell {
    border-radius: 24px;
  }

  .agent-phone-screen {
    border-radius: 20px;
  }

  .phone-top-cutout {
    width: 100px;
    height: 16px;
    top: 10px;
  }

  .phone-home-indicator {
    width: 90px;
    height: 4px;
    bottom: 6px;
  }

  .agent-phone-header {
    padding: 26px 12px 10px;
  }

  .header-actions,
  .hero-header,
  .page-toolbar,
  .toolbar-actions,
  .confirm-actions,
  .settings-actions.inline,
  .settings-footer {
    flex-direction: column;
    align-items: stretch;
  }

  .app-grid {
    grid-template-columns: 1fr;
  }

  .message-row.role-user .message-bubble-wrap,
  .message-bubble-wrap {
    max-width: 100%;
  }

  .agent-input-bar {
    flex-direction: column;
  }

  .send-btn,
  .primary-btn {
    width: 100%;
    min-height: 40px;
    flex-basis: auto;
  }

  /* 手机端增大缩放手柄触控区域 */
  .panel-resize-handle {
    width: 36px;
    height: 36px;
  }

  .panel-resize-handle.top-left {
    top: -8px;
    left: -8px;
  }

  .panel-resize-handle.top-right {
    top: -8px;
    right: -8px;
  }

  .panel-resize-handle.bottom-left {
    bottom: -8px;
    left: -8px;
  }

  .panel-resize-handle.bottom-right {
    bottom: -8px;
    right: -8px;
  }

  /* 手机端保留缩放触控区域，但隐藏白色四角指示，避免像外露边框 */
  .panel-resize-handle::after {
    content: none;
  }
}
</style>