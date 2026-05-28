<template>
  <Transition name="settings">
    <div v-if="visible" class="api-settings-screen">
      <!-- 背景层 -->
      <div class="background-layer">
        <div class="bg-image" :style="{ backgroundImage: `url(${currentStartBg})` }"></div>
        <div class="bg-gradient"></div>
        <div class="bg-overlay"></div>
      </div>

      <div class="main-content">
        <!-- 标题区域 -->
        <div class="header-section">
          <div class="header-icon">
            <i class="fas fa-server"></i>
          </div>
          <h2 class="page-title">主API设置</h2>
          <p class="page-subtitle">API CONFIGURATION</p>
          <div class="title-decoration">
            <span class="deco-line"></span>
            <span class="deco-diamond"></span>
            <span class="deco-line"></span>
          </div>
        </div>

        <!-- 设置面板容器 -->
        <div class="settings-container">
          
          <!-- 左侧：服务商选择 -->
          <div class="settings-card provider-section">
            <div class="card-glow"></div>
            <div class="card-border"></div>
            <div class="card-frame">
              <div class="frame-corner corner-tl"></div>
              <div class="frame-corner corner-tr"></div>
              <div class="frame-corner corner-bl"></div>
              <div class="frame-corner corner-br"></div>
            </div>

            <div class="section-header with-nav">
              <button class="nav-arrow" @click="toggleSettingsView('prev')">
                <i class="fas fa-chevron-left"></i>
              </button>
              <div class="header-center">
                <div class="section-icon"><i :class="currentViewIcon"></i></div>
                <span class="section-title">{{ currentViewTitle }}</span>
              </div>
              <button class="nav-arrow" @click="toggleSettingsView('next')">
                <i class="fas fa-chevron-right"></i>
              </button>
            </div>

            <!-- 视图 1: 服务商选择 -->
            <div v-if="currentView === 'provider'" class="provider-grid">
              <button
                v-for="provider in providers"
                :key="provider.id"
                class="provider-item"
                :class="{ active: localConfig.provider === provider.id }"
                @click="selectProvider(provider.id)"
                @mouseenter="soundManager.playHover()"
              >
                <div class="provider-icon">
                  <i :class="provider.icon"></i>
                </div>
                <div class="provider-info">
                  <span class="provider-name">{{ provider.name }}</span>
                  <span v-if="provider.desc" class="provider-desc">{{ provider.desc }}</span>
                </div>
                <div class="check-indicator" v-if="localConfig.provider === provider.id">
                  <i class="fas fa-check"></i>
                </div>
                <div class="active-border" v-if="localConfig.provider === provider.id"></div>
              </button>
            </div>

            <!-- 视图 2: 模块库 (左侧) -->
            <div v-if="currentView === 'order' || currentView === 'task_settings' || currentView === 'task_run_settings'" class="module-library-panel">
              <template v-if="!showExtendedTasks">
                <div class="library-desc">
                  点击 <i class="fas fa-plus-circle"></i> 添加到执行流
                </div>
                <div class="library-list">
                  <div 
                    v-for="key in localEnabledTasks" 
                    :key="key" 
                    class="library-item"
                    :class="taskDefinitions[key].class"
                    @click="addTaskToFlow(key)"
                    @mouseenter="soundManager.playHover()"
                  >
                    <div class="lib-icon">
                      <i :class="taskDefinitions[key].icon"></i>
                    </div>
                    <div class="lib-info">
                      <span class="lib-name">{{ taskDefinitions[key].name }}</span>
                      <span class="lib-desc">{{ getTaskDesc(key) }}</span>
                    </div>
                    <div 
                      class="lib-add" 
                      :class="{ 'is-remove': !defaultTasks.includes(key) }"
                      @click.stop="!defaultTasks.includes(key) ? removeEnabledTask(key) : addTaskToFlow(key)"
                    >
                      <i v-if="!defaultTasks.includes(key)" class="fas fa-minus"></i>
                      <i v-else class="fas fa-plus"></i>
                    </div>
                  </div>

                  <!-- More Tasks Button -->
                  <div 
                    class="library-item more-tasks-btn"
                    @click="showExtendedTasks = true"
                    @mouseenter="soundManager.playHover()"
                  >
                    <div class="lib-icon">
                      <i class="fas fa-th-large"></i>
                    </div>
                    <div class="lib-info">
                      <span class="lib-name">更多任务</span>
                      <span class="lib-desc">探索更多拓展功能模块</span>
                    </div>
                    <div class="lib-arrow">
                      <i class="fas fa-chevron-right"></i>
                    </div>
                  </div>
                </div>
              </template>

              <template v-else>
                <div class="extended-header">
                   <button class="back-btn-small" @click="showExtendedTasks = false" title="返回">
                     <i class="fas fa-arrow-left"></i>
                   </button>
                   <span>拓展任务库</span>
                </div>
                <div class="library-list">
                  <div 
                    v-for="key in allExtendedTasks" 
                    :key="key" 
                    class="library-item"
                    :class="[taskDefinitions[key].class, { active: currentTaskSettingsId === key }]"
                    @click="openTaskSettings(key)"
                    @mouseenter="soundManager.playHover()"
                  >
                    <div class="lib-icon">
                      <i :class="taskDefinitions[key].icon"></i>
                    </div>
                    <div class="lib-info">
                      <span class="lib-name">{{ taskDefinitions[key].name }}</span>
                      <span class="lib-desc">{{ getTaskDesc(key) }}</span>
                    </div>
                    <div 
                      class="lib-add" 
                      :class="{ 'disabled': localEnabledTasks.includes(key) }"
                      @click.stop="!localEnabledTasks.includes(key) && addTaskFromMore(key)"
                    >
                      <i v-if="localEnabledTasks.includes(key)" class="fas fa-check"></i>
                      <i v-else class="fas fa-plus"></i>
                    </div>
                  </div>
                </div>
              </template>
            </div>
          </div>

          <!-- 右侧：详细配置 / 执行顺序 -->
          <div class="settings-card config-section-card">
            <div class="card-border"></div>
            <div class="card-frame">
              <div class="frame-corner corner-tl"></div>
              <div class="frame-corner corner-tr"></div>
              <div class="frame-corner corner-bl"></div>
              <div class="frame-corner corner-br"></div>
            </div>

            <!-- Header: Provider Config Mode -->
            <div class="section-header" v-if="currentView === 'provider'">
              <div class="section-icon"><i class="fas fa-sliders-h"></i></div>
              <span class="section-title">参数配置</span>
              <button class="mobile-view-toggle mobile-only" @click="toggleSettingsView" title="切换到执行顺序">
                <i class="fas fa-layer-group"></i>
              </button>
              <span class="provider-badge desktop-only">{{ getCurrentProviderName() }}</span>
              
              <!-- 移动端服务商切换 -->
              <div class="mobile-provider-select">
                <select :value="localConfig.provider" @change="selectProvider($event.target.value)">
                  <option v-for="p in providers" :key="p.id" :value="p.id">{{ p.name }}</option>
                </select>
                <i class="fas fa-chevron-down"></i>
              </div>
            </div>

            <!-- Header: Execution Order Mode -->
            <div class="section-header" v-if="currentView === 'order'">
              <div class="section-icon"><i class="fas fa-stream"></i></div>
              <span class="section-title">执行顺序编排</span>
              <button class="mobile-view-toggle mobile-only" @click="toggleSettingsView" title="返回设置">
                <i class="fas fa-sliders-h"></i>
              </button>
              <div class="rate-limit-compact mobile-only" title="每分钟 API 限速">
                <i class="fas fa-gauge-high"></i>
                <span>限速</span>
                <input
                  type="number"
                  class="rate-limit-input"
                  min="-1"
                  step="1"
                  v-model.number="localConfig.rateLimitPerMinute"
                  @blur="normalizeRateLimitInput"
                  placeholder="-1"
                />
                <span class="rate-limit-unit">次/分</span>
              </div>
              <div class="header-actions">
                <button class="small-action-btn" @click="resetOrder" title="重置">
                  <i class="fas fa-undo"></i>
                </button>
              </div>
            </div>

            <!-- Header: Task Run Settings Mode -->
            <div class="section-header" v-if="currentView === 'task_run_settings'">
               <div class="section-icon"><i class="fas fa-sliders-h"></i></div>
               <span class="section-title">{{ taskDefinitions[currentTaskSettingsId]?.name || '任务' }} 调度设置</span>
               <button class="mobile-view-toggle mobile-only" @click="toggleSettingsView" title="返回">
                 <i class="fas fa-chevron-left"></i>
               </button>
               <div class="header-actions">
                 <button class="small-action-btn" @click="toggleSettingsView" title="返回">
                   <i class="fas fa-arrow-left"></i> 返回
                 </button>
               </div>
            </div>

            <!-- Header: Task Settings Mode (Only for non-Text-Optimization) -->
            <div class="section-header" v-if="currentView === 'task_settings' && currentTaskSettingsId !== 'text_optimization'">
               <div class="section-icon"><i class="fas fa-cog"></i></div>
               <span class="section-title">{{ taskDefinitions[currentTaskSettingsId]?.name || '任务设置' }}</span>
               <button class="mobile-view-toggle mobile-only" @click="toggleSettingsView" title="返回">
                 <i class="fas fa-chevron-left"></i>
               </button>
               <div class="header-actions">
                 <button class="small-action-btn" @click="toggleSettingsView" title="返回">
                   <i class="fas fa-arrow-left"></i> 返回
                 </button>
               </div>
            </div>

            <div class="config-scroll-area">
              <!-- Mode 1: Provider Config -->
              <div v-if="currentView === 'provider'">
                <!-- 连接配置 -->
                <div class="config-group">
                <div class="group-header-row">
                  <div class="header-left-group">
                    <h4 class="group-title">连接设置</h4>
                    <!-- API Preset Selector -->
                    <div class="api-preset-wrapper">
                      <button class="preset-trigger-btn" @click.stop="togglePresetMenu" :class="{ active: showPresetMenu }" title="切换 API 预设">
                        <i class="fas fa-bookmark preset-icon"></i>
                        <span class="preset-name">{{ currentPresetName }}</span>
                        <i class="fas fa-chevron-down arrow-icon"></i>
                      </button>
                      
                      <!-- Dropdown Menu -->
                      <div v-if="showPresetMenu" class="preset-dropdown-menu" @click.stop>
                        <div class="preset-menu-header">API 预设</div>
                        <div class="preset-list-container">
                          <div v-if="apiPresets.length === 0" class="empty-preset-tip">暂无预设</div>
                          
                          <div 
                            v-for="preset in apiPresets" 
                            :key="preset.id" 
                            class="preset-option-item"
                            :class="{ active: currentPresetId === preset.id }"
                            @click="loadPreset(preset)"
                          >
                            <span class="preset-option-name">{{ preset.name }}</span>
                            <button class="preset-delete-btn" @click.stop="deletePreset(preset.id)" title="删除预设">
                              <i class="fas fa-times"></i>
                            </button>
                          </div>
                        </div>
                        
                        <div class="preset-menu-footer">
                          <button class="add-preset-full-btn" @click="saveNewPreset">
                            <i class="fas fa-plus"></i> 保存当前配置
                          </button>
                        </div>
                      </div>
                      
                      <!-- Backdrop to close -->
                      <div v-if="showPresetMenu" class="fixed-backdrop" @click="closePresetMenu"></div>
                    </div>
                  </div>

                  <!-- 仅在非 OpenAI 模式下显示反代开关 -->
                  <div class="toggle-wrapper" v-if="localConfig.provider !== 'openai'">
                    <span class="toggle-label">使用反向代理</span>
                    <button
                      class="toggle-btn small"
                      :class="{ active: currentProviderConfig.useProxy }"
                      @click="currentProviderConfig.useProxy = !currentProviderConfig.useProxy"
                    >
                      <div class="toggle-thumb"></div>
                    </button>
                  </div>
                </div>
                
                <!-- API地址 -->
                <div class="input-group">
                  <label class="input-label">
                    <i class="fas fa-globe"></i>
                    <span>{{ currentProviderConfig.useProxy ? '代理服务器 URL' : 'API 端点' }}</span>
                  </label>
                  <div class="input-wrapper">
                    <input
                      type="text"
                      class="text-input"
                      :value="currentProviderConfig.useProxy ? currentProviderConfig.proxyUrl : currentProviderConfig.url"
                      @input="handleUrlInput"
                      @blur="handleUrlBlur"
                      :placeholder="getUrlPlaceholder()"
                    />
                  </div>
                  <p class="input-hint">{{ getUrlHint() }}</p>
                </div>

                <!-- 代理密码 (仅开启反向代理时显示) -->
                <div class="input-group" v-if="currentProviderConfig.useProxy">
                  <label class="input-label">
                    <i class="fas fa-lock"></i>
                    <span>代理密码</span>
                  </label>
                  <div class="input-wrapper with-action">
                    <input
                      :type="showApiKey ? 'text' : 'password'"
                      class="text-input"
                      v-model="currentProviderConfig.proxyPassword"
                      placeholder="输入代理访问密码"
                    />
                    <button class="input-action" @click="showApiKey = !showApiKey">
                      <i :class="showApiKey ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
                    </button>
                  </div>
                  <p class="input-hint">将用作代理的密码。</p>
                </div>

                <!-- API密钥 -->
                <div class="input-group">
                  <label class="input-label">
                    <i class="fas fa-key"></i>
                    <span>API 密钥</span>
                  </label>
                  <div class="input-wrapper with-action">
                    <input
                      :type="showApiKey ? 'text' : 'password'"
                      class="text-input"
                      v-model="currentProviderConfig.key"
                      :placeholder="getApiKeyPlaceholder()"
                    />
                    <button class="input-action" @click="showApiKey = !showApiKey">
                      <i :class="showApiKey ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
                    </button>
                  </div>
                </div>
              </div>

              <div class="divider"></div>

              <!-- 模型配置 -->
              <div class="config-group">
                <h4 class="group-title">模型设置</h4>
                <div class="input-group">
                  <label class="input-label">
                    <i class="fas fa-microchip"></i>
                    <span>模型名称</span>
                  </label>
                  <div class="input-wrapper with-button">
                    <input
                      type="text"
                      class="text-input"
                      v-model="currentProviderConfig.model"
                      placeholder="gpt-4o / gemini-pro / ..."
                    />
                    <button
                      class="fetch-btn"
                      :class="{ loading: isFetchingModels }"
                      @click="fetchModels"
                      :disabled="isFetchingModels"
                      @mouseenter="soundManager.playHover()"
                    >
                      <i v-if="isFetchingModels" class="fas fa-circle-notch fa-spin"></i>
                      <i v-else class="fas fa-sync-alt"></i>
                      <span>获取</span>
                    </button>
                  </div>
                </div>

                <!-- 模型列表 (折叠) -->
                <Transition name="expand">
                  <div v-if="fetchedModels.length > 0" class="models-list-panel">
                    <div class="models-grid">
                      <button
                        v-for="model in fetchedModels"
                        :key="model.id"
                        class="model-tag"
                        :class="{ selected: currentProviderConfig.model === model.id }"
                        @click="selectModel(model.id)"
                        @mouseenter="soundManager.playHover()"
                      >
                        {{ model.id }}
                      </button>
                    </div>
                  </div>
                </Transition>
                
                <div v-if="fetchModelsError" class="error-message">
                  <i class="fas fa-exclamation-triangle"></i> {{ fetchModelsError }}
                </div>
              </div>

              <div class="divider"></div>

              <!-- 高级参数 -->
              <div class="config-group">
                <div class="group-header-row">
                  <h4 class="group-title">高级参数</h4>
                  <div class="header-right-toggles">
                    <div class="toggle-wrapper">
                      <span class="toggle-label">流式响应</span>
                      <button
                        class="toggle-btn small"
                        :class="{ active: localConfig.stream }"
                        @click="localConfig.stream = !localConfig.stream"
                      >
                        <div class="toggle-thumb"></div>
                      </button>
                    </div>
                    <div class="toggle-wrapper" v-if="!isGoogleProvider">
                      <span class="toggle-label">联网搜索</span>
                      <button
                        class="toggle-btn small"
                        :class="{ active: localConfig.web_search }"
                        @click="localConfig.web_search = !localConfig.web_search"
                      >
                        <div class="toggle-thumb"></div>
                      </button>
                    </div>
                  </div>
                </div>

                <div class="params-grid">
                   <!-- Context Size (可输入) -->
                   <div class="param-control">
                    <div class="param-info">
                      <span>上下文大小 (Context Size)</span>
                    </div>
                    <input type="number" v-model.number="localConfig.context_size" class="text-input small-input" placeholder="8192" />
                  </div>

                   <!-- Max Response Tokens (可输入) -->
                   <div class="param-control">
                    <div class="param-info">
                      <span>最大响应 (Response Tokens)</span>
                    </div>
                    <input type="number" v-model.number="localConfig.max_tokens" class="text-input small-input" placeholder="500" />
                  </div>

                  <!-- Temperature -->
                  <div class="param-control">
                    <div class="param-info">
                      <span>随机性 (Temperature)</span>
                      <span class="param-val">{{ localConfig.temperature }}</span>
                    </div>
                    <input type="range" v-model.number="localConfig.temperature" min="0" max="2" step="0.1" class="gold-slider" />
                  </div>

                  <!-- Top P -->
                  <div class="param-control">
                    <div class="param-info">
                      <span>核采样 (Top P)</span>
                      <span class="param-val">{{ localConfig.top_p }}</span>
                    </div>
                    <input type="range" v-model.number="localConfig.top_p" min="0" max="1" step="0.05" class="gold-slider" />
                  </div>

                  <!-- Top K (Google AI 不支持，隐藏) -->
                  <div class="param-control" v-if="!isGoogleProvider">
                    <div class="param-info">
                      <span>Top K</span>
                      <span class="param-val">{{ localConfig.top_k }}</span>
                    </div>
                    <input type="range" v-model.number="localConfig.top_k" min="0" max="100" step="1" class="gold-slider" />
                  </div>

                  <!-- Reasoning Effort (Google AI 不支持，隐藏) -->
                  <div class="param-control" v-if="!isGoogleProvider">
                    <div class="param-info">
                      <span>推理强度 (Reasoning Effort)</span>
                      <span class="param-val">{{ localConfig.reasoning_effort || '关闭' }}</span>
                    </div>
                    <div class="config-select-wrapper">
                      <select v-model="localConfig.reasoning_effort">
                        <option value="">关闭</option>
                        <option value="low">低 (low)</option>
                        <option value="medium">中 (medium)</option>
                        <option value="high">高 (high)</option>
                      </select>
                      <i class="fas fa-chevron-down"></i>
                    </div>
                  </div>
                </div>
                <p v-if="isGoogleProvider" class="provider-param-note">
                  Google AI 页面已自动隐藏不兼容参数：Top K、推理强度、联网搜索。
                </p>
              </div>
              </div>

              <!-- Mode 2: Execution Order Editor -->
              <div v-if="currentView === 'order'" class="order-editor">
                <!-- Mobile Library -->
                <div class="mobile-task-library mobile-only">
                  <div class="mobile-lib-label">添加任务模块:</div>
                  <div class="mobile-lib-grid">
                    <button
                      v-for="(def, key) in taskDefinitions"
                      :key="key"
                      class="mobile-lib-item"
                      :class="def.class"
                      @click="addTaskToFlow(key)"
                    >
                      <i :class="def.icon"></i>
                      <span>{{ def.name }}</span>
                      <i class="fas fa-plus small-plus"></i>
                      <div class="mobile-lib-settings-btn" @click.stop="openTaskSettings(key)">
                        <i class="fas fa-cog"></i>
                      </div>
                    </button>
                  </div>
                </div>

                <div class="order-desc-row">
                  <div class="order-desc-right">
                    从左侧点击添加模块，拖拽模块调整顺序。同一行内的模块将并发执行。
                  </div>
                  <div class="rate-limit-compact desktop-only" title="每分钟 API 限速 (默认 -1 无上限)">
                    <i class="fas fa-gauge-high"></i>
                    <span>限速</span>
                    <input
                      type="number"
                      class="rate-limit-input"
                      min="-1"
                      step="1"
                      v-model.number="localConfig.rateLimitPerMinute"
                      @blur="normalizeRateLimitInput"
                      placeholder="-1"
                    />
                    <span class="rate-limit-unit">次/分</span>
                  </div>
                </div>

                <div class="execution-flow">
                  <div 
                    v-for="(step, stepIndex) in localExecutionOrder" 
                    :key="stepIndex" 
                    class="execution-step"
                    @dragover.prevent
                    @drop="onDrop($event, stepIndex)"
                  >
                    <div class="step-header">
                      <span class="step-label">步骤 {{ stepIndex + 1 }}</span>
                      <div class="step-controls">
                        <button class="step-control-btn" @click="moveStep(stepIndex, -1)" :disabled="stepIndex === 0" title="上移">
                          <i class="fas fa-chevron-up"></i>
                        </button>
                        <button class="step-control-btn" @click="moveStep(stepIndex, 1)" :disabled="stepIndex === localExecutionOrder.length - 1" title="下移">
                          <i class="fas fa-chevron-down"></i>
                        </button>
                        <button class="step-control-btn remove" @click="removeStep(stepIndex)" v-if="localExecutionOrder.length > 1" title="删除步骤">
                          <i class="fas fa-times"></i>
                        </button>
                      </div>
                    </div>
                    
                    <div class="step-container" :class="{ 'empty': step.length === 0 }">
                      <div 
                        v-for="(task, taskIndex) in step" 
                        :key="`${task}-${stepIndex}-${taskIndex}`" 
                        class="task-block"
                        :class="getTaskClass(task)"
                        draggable="true"
                        @dragstart="onDragStart($event, stepIndex, taskIndex)"
                        @click="handleTaskBlockClick(task)"
                        @mouseenter="soundManager.playHover()"
                      >
                        <i :class="getTaskIcon(task)"></i>
                        <span>{{ getTaskName(task) }}</span>
                        <div class="task-inline-actions">
                          <button class="task-settings-btn" @click.stop="openTaskRunSettings(task)" title="任务调度设置">
                            <i class="fas fa-cog"></i>
                          </button>
                          <button class="task-remove-btn" @click.stop="removeTask(stepIndex, taskIndex)">
                            <i class="fas fa-times"></i>
                          </button>
                        </div>
                      </div>
                      <div class="step-placeholder" v-if="step.length === 0">
                         <i class="fas fa-box-open"></i> 此步骤暂无任务
                      </div>
                    </div>
                  </div>
                  
                  <button class="add-step-btn" @click="addStep" @mouseenter="soundManager.playHover()">
                    <i class="fas fa-plus"></i> 新增串行步骤
                  </button>
                </div>
              </div>

              <!-- Mode 3: Task Run Settings -->
              <div v-if="currentView === 'task_run_settings'" class="task-settings-panel">
                <div class="preset-list-view">
                  <div class="section-header">
                    <button class="mobile-view-toggle mobile-only" @click="toggleSettingsView" title="返回"><i class="fas fa-chevron-left"></i></button>
                    <span class="section-title">{{ taskDefinitions[currentTaskSettingsId]?.name || '任务' }} 调度设置</span>
                  </div>
                  <div class="variables-list-container">
                    <!-- Task Connection Settings -->
                    <div class="config-group" v-if="currentTaskSettingsId !== 'main'">
                      <div class="group-header-row">
                        <div class="header-left-group">
                          <h4 class="group-title">连接设置</h4>
                          <!-- Task API Preset Selector -->
                          <div class="api-preset-wrapper">
                            <button class="preset-trigger-btn" @click.stop="toggleTaskApiPresetMenu" :class="{ active: showTaskApiPresetMenu }" title="切换 API 预设">
                              <i class="fas fa-server preset-icon"></i>
                              <span class="preset-name">{{ currentTaskApiPresetName }}</span>
                              <i class="fas fa-chevron-down arrow-icon"></i>
                            </button>
                            
                            <!-- Dropdown Menu -->
                            <div v-if="showTaskApiPresetMenu" class="preset-dropdown-menu" @click.stop>
                              <div class="preset-menu-header">API 预设</div>
                              <div class="preset-list-container">
                                <div class="preset-option-item" :class="{ active: !getTaskApiPresetId(currentTaskSettingsId) }" @click="selectTaskApiPreset(null)">
                                  <span class="preset-option-name">跟随主 API</span>
                                </div>
                                <div 
                                  v-for="preset in apiPresets" 
                                  :key="preset.id" 
                                  class="preset-option-item"
                                  :class="{ active: getTaskApiPresetId(currentTaskSettingsId) === preset.id }"
                                  @click="selectTaskApiPreset(preset.id)"
                                >
                                  <span class="preset-option-name">{{ preset.name }}</span>
                                </div>
                              </div>
                            </div>
                            
                            <!-- Backdrop to close -->
                            <div v-if="showTaskApiPresetMenu" class="fixed-backdrop" @click="closeTaskApiPresetMenu"></div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div class="config-group">
                      <h4 class="group-title">执行策略</h4>

                      <div class="input-group">
                        <label class="input-label">启用间隔（每隔 X 层 AI 回复执行）</label>
                        <input
                          type="number"
                          class="text-input small-input"
                          min="1"
                          max="999"
                          v-model.number="currentTaskRunSetting.interval"
                          @change="normalizeTaskRunSetting(currentTaskSettingsId)"
                        />
                        <p class="input-hint">1 表示每层都执行；2 表示每隔 2 层执行一次。</p>
                      </div>

                      <div class="input-group">
                        <label class="input-label">失败重试次数</label>
                        <input
                          type="number"
                          class="text-input small-input"
                          min="0"
                          max="10"
                          v-model.number="currentTaskRunSetting.retryCount"
                          @change="normalizeTaskRunSetting(currentTaskSettingsId)"
                        />
                        <p class="input-hint">任务失败后自动重试的次数。0 表示不重试。</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Mode 3: Task Settings -->
              <div v-if="currentView === 'task_settings'" class="task-settings-panel">
                 <div v-if="['text_optimization', 'text_to_video', 'memory'].includes(currentTaskSettingsId)">
                   <template v-if="currentTaskSettingsId === 'text_optimization'">
                   <!-- 3.1 预设列表视图 -->
                   <div v-if="!editingTextOptPreset" class="preset-list-view">
                    <div class="section-header">
                      <div class="section-icon"><i class="fas fa-folder-open"></i></div>
                      <button class="mobile-view-toggle mobile-only" @click="toggleSettingsView" title="返回">
                        <i class="fas fa-chevron-left"></i>
                      </button>
                      <span class="section-title">预设管理</span>
                      
                      <button class="small-action-btn" @click="showVariablesModal = true" title="查看可用变量">
                        <i class="fas fa-eye"></i>
                      </button>
                      <div class="header-actions">
                        <button class="icon-btn" @click="importTextOptPreset" title="导入预设">
                          <i class="fas fa-file-import"></i>
                        </button>
                        <button class="icon-btn" @click="exportTextOptPresets" title="导出所有预设">
                          <i class="fas fa-file-export"></i>
                        </button>
                        <div class="divider-v"></div>
                         <button class="text-btn" @click="restoreDefaultTextOptPresets" title="恢复默认">
                          <i class="fas fa-undo"></i> 默认
                        </button>
                        <button class="add-btn" @click="createNewTextOptPreset">
                          <i class="fas fa-plus"></i> 创建预设
                        </button>
                      </div>
                    </div>

                    <div class="variables-list-container">
                      <div class="preset-list">
                        <div 
                          v-for="preset in localTextOptPresets" 
                          :key="preset.id" 
                          class="preset-item"
                          :class="{ active: activeTextOptPresetId === preset.id }"
                        >
                          <div class="preset-info">
                            <span class="preset-name" v-if="!preset.isEditingName" @dblclick="startEditTextOptPresetName(preset)">{{ preset.name }}</span>
                            <input 
                              v-else
                              v-model="preset.name" 
                              class="var-input name-input"
                              @blur="finishEditTextOptPresetName(preset)"
                              @keyup.enter="finishEditTextOptPresetName(preset)"
                              autoFocus
                            />
                            <span class="preset-count">{{ preset.prompts?.length || 0 }} 个条目</span>
                          </div>
                          
                          <div class="preset-actions">
                             <button 
                              class="icon-action-btn check-btn" 
                              :class="{ active: activeTextOptPresetId === preset.id }"
                              @click="activateTextOptPreset(preset.id)"
                              title="使用此预设"
                            >
                              <i class="fas fa-check"></i>
                            </button>
                            <button 
                              class="icon-action-btn edit-btn" 
                              @click="editTextOptPreset(preset)"
                              title="编辑条目"
                            >
                              <i class="fas fa-edit"></i>
                            </button>
                            <button 
                              class="icon-action-btn export-btn" 
                              @click="exportTextOptPreset(preset)"
                              title="导出"
                            >
                              <i class="fas fa-file-export"></i>
                            </button>
                            <button 
                              class="icon-action-btn delete-btn" 
                              @click="deleteTextOptPreset(preset.id)"
                              title="删除"
                              :disabled="localTextOptPresets.length <= 1"
                            >
                              <i class="fas fa-trash-alt"></i>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                   </div>

                   <div v-else class="entry-edit-view">
                    <div class="section-header">
                      <button class="icon-btn back-icon" @click="editingTextOptPreset = null">
                        <i class="fas fa-arrow-left"></i>
                      </button>
                      <input v-model="editingTextOptPreset.name" class="section-title-input" placeholder="预设名称" />
                      <div class="header-actions">
                        <button class="add-btn" @click="addTextOptEntry">
                          <i class="fas fa-plus"></i> 新增条目
                        </button>
                      </div>
                    </div>

                    <div class="variables-list-container">
                      <div class="prompt-entries-list">
                        <div 
                          v-for="(item, index) in editingTextOptPreset.prompts" 
                          :key="item.id || index" 
                          class="prompt-entry-item"
                          :class="{ collapsed: item._collapsed }"
                        >
                          <!-- 条目头部 -->
                          <div class="entry-header">
                            <div class="entry-drag-handle"><i class="fas fa-grip-vertical"></i></div>
                            
                            <!-- 开关 -->
                            <div class="switch-wrapper">
                              <label class="switch">
                                <input type="checkbox" v-model="item.enabled">
                                <span class="slider round"></span>
                              </label>
                            </div>
                            
                            <div class="entry-title-wrapper">
                              <i
                                class="fas fa-lightbulb entry-icon"
                                :class="item.triggerMode === 'green' ? 'is-green' : 'is-blue'"
                              ></i>
                              <input
                                v-model="item.name"
                                class="entry-name-input"
                                placeholder="条目名称"
                              />
                            </div>
                            
                            <div class="entry-controls">
                              <button class="icon-btn" @click="moveTextOptEntry(index, -1)" :disabled="index === 0">
                                <i class="fas fa-arrow-up"></i>
                              </button>
                              <button class="icon-btn" @click="moveTextOptEntry(index, 1)" :disabled="index === editingTextOptPreset.prompts.length - 1">
                                <i class="fas fa-arrow-down"></i>
                              </button>
                              <button class="icon-btn" @click="toggleTextOptCollapse(item)">
                                <i class="fas" :class="item._collapsed ? 'fa-angle-down' : 'fa-angle-up'"></i>
                              </button>
                              <button class="icon-btn delete-btn" @click="removeTextOptEntry(index)">
                                <i class="fas fa-trash-alt"></i>
                              </button>
                            </div>
                          </div>
                          
                          <!-- 条目内容 (可折叠) -->
                          <div v-show="!item._collapsed" class="entry-content-area">
                             <div class="entry-trigger-panel">
                               <div class="entry-trigger-field">
                                 <label class="entry-trigger-label">触发模式</label>
                                 <select v-model="item.triggerMode" class="var-input entry-trigger-select">
                                   <option v-for="option in textOptTriggerModeOptions" :key="option.value" :value="option.value">
                                     {{ option.label }}
                                   </option>
                                 </select>
                               </div>

                               <div v-if="item.triggerMode === 'green'" class="entry-trigger-field">
                                 <label class="entry-trigger-label">绿灯关键词（每行 / 逗号分隔）</label>
                                 <textarea
                                   :value="formatTextOptTriggerKeywords(item.keywords)"
                                   class="var-input prompt-textarea entry-trigger-keywords"
                                   placeholder="例如：战斗, 告白, 王都"
                                   rows="3"
                                   @input="updateTextOptTriggerKeywords(item, $event.target.value)"
                                 ></textarea>
                               </div>
                             </div>

                             <textarea
                                v-model="item.content"
                                class="var-input prompt-textarea"
                                placeholder="输入系统提示词..."
                                rows="3"
                              ></textarea>
                          </div>
                        </div>
                        
                        <div v-if="!editingTextOptPreset.prompts.length" class="empty-tip">
                          <span>暂无条目，请点击右上角添加</span>
                        </div>
                      </div>
                    </div>
                   </div>
                   
                   <!-- 隐藏的文件输入框 -->
                   <input 
                     type="file" 
                     ref="importTextOptFileInput" 
                     accept=".json" 
                     style="display: none" 
                     @change="handleImportTextOptFile"
                   />
                   </template>

                   <template v-if="currentTaskSettingsId === 'text_to_video'">
                   <!-- Video Config View -->
                   <div v-if="videoSettingsMode === 'config'" class="preset-list-view">
                     <div class="section-header">
                        <button class="icon-btn back-icon" @click="toggleVideoSettingsMode">
                          <i class="fas fa-arrow-left"></i>
                        </button>
                        <span class="section-title">视频生成配置</span>
                        <button class="icon-btn" style="margin-left: auto;" @click="handleTestVideo" title="生成测试视频">
                           <i class="fas fa-video"></i>
                        </button>
                     </div>
                     <div class="variables-list-container config-scroll-area">
                     <form @submit.prevent>
                        <div class="input-group">
                           <label class="input-label">供应商</label>
                           <div class="config-select-wrapper">
                              <select v-model="localVideoConfig.provider">
                                 <option value="doubao">豆包 Seedance</option>
                                 <option value="xai">xAI Grok Video</option>
                                 <option value="custom">自定义 (Custom)</option>
                              </select>
                              <i class="fas fa-chevron-down"></i>
                           </div>
                        </div>
                        
                        <div class="input-group" v-if="localVideoConfig.provider === 'custom'">
                           <label class="input-label">API 地址 (完整 URL)</label>
                           <input type="text" class="text-input" v-model="localVideoConfig.customUrl" placeholder="https://.../generations" />
                           <p class="input-hint">请输入完整的创建任务 API 地址。查询状态将使用 {URL}/{taskId}</p>
                        </div>

                        <div class="input-group" v-if="localVideoConfig.provider === 'custom'">
                           <label class="input-label">模型名称</label>
                           <div class="input-wrapper with-button">
                              <input type="text" class="text-input" v-model="localVideoConfig.customModel" placeholder="model-name" />
                              <button class="fetch-btn" :class="{ loading: isFetchingVideoModels }" @click="fetchCustomVideoModels" :disabled="isFetchingVideoModels">
                                 <i v-if="isFetchingVideoModels" class="fas fa-circle-notch fa-spin"></i>
                                 <i v-else class="fas fa-sync-alt"></i>
                                 <span>获取</span>
                              </button>
                           </div>
                           <Transition name="expand">
                              <div v-if="fetchedVideoModels.length > 0" class="models-list-panel">
                                 <div class="models-grid">
                                    <button
                                       v-for="model in fetchedVideoModels"
                                       :key="model.id"
                                       class="model-tag"
                                       :class="{ selected: localVideoConfig.customModel === model.id }"
                                       @click="selectVideoModel(model.id)"
                                       @mouseenter="soundManager.playHover()"
                                    >
                                       {{ model.id }}
                                    </button>
                                 </div>
                              </div>
                           </Transition>
                           <div v-if="fetchVideoModelsError" class="error-message">
                              <i class="fas fa-exclamation-triangle"></i> {{ fetchVideoModelsError }}
                           </div>
                        </div>

                        <div class="input-group">
                           <label class="input-label">API Key</label>
                           <div class="input-wrapper with-action">
                              <input :type="showApiKey ? 'text' : 'password'" class="text-input" 
                                     :value="localVideoConfig.provider === 'xai' ? localVideoConfig.xaiApiKey : localVideoConfig.apiKey"
                                     @input="e => localVideoConfig.provider === 'xai' ? localVideoConfig.xaiApiKey = e.target.value : localVideoConfig.apiKey = e.target.value"
                                     placeholder="输入 API Key">
                              <button class="input-action" @click="showApiKey = !showApiKey"><i :class="showApiKey ? 'fas fa-eye-slash' : 'fas fa-eye'"></i></button>
                           </div>
                        </div>
                        </form>

                        <div class="divider"></div>

                        <div class="params-grid">
                           <div class="param-control">
                              <div class="param-info"><span>分辨率</span></div>
                              <div class="config-select-wrapper">
                                 <select v-model="localVideoConfig.resolution">
                                    <option value="480p">480p</option>
                                    <option value="720p">720p</option>
                                    <option value="1080p">1080p</option>
                                 </select>
                                 <i class="fas fa-chevron-down"></i>
                              </div>
                           </div>
                           
                           <div class="param-control">
                              <div class="param-info"><span>宽高比</span></div>
                              <div class="config-select-wrapper">
                                 <select v-model="localVideoConfig.ratio">
                                    <option value="16:9">16:9 (横屏)</option>
                                    <option value="9:16">9:16 (竖屏)</option>
                                    <option value="1:1">1:1 (方形)</option>
                                    <option value="4:3">4:3</option>
                                 </select>
                                 <i class="fas fa-chevron-down"></i>
                              </div>
                           </div>

                           <div class="param-control">
                              <div class="param-info"><span>时长 (秒)</span><span class="param-val">{{ localVideoConfig.duration }}</span></div>
                              <input type="range" v-model.number="localVideoConfig.duration" min="2" max="12" step="1" class="gold-slider" />
                           </div>

                        </div>

                        <div class="toggle-wrapper" style="margin-top: 15px;">
                           <span class="toggle-label">同步生成音频</span>
                           <button class="toggle-btn small" :class="{ active: localVideoConfig.generateAudio }" @click="localVideoConfig.generateAudio = !localVideoConfig.generateAudio">
                              <div class="toggle-thumb"></div>
                           </button>
                        </div>
                        <div class="toggle-wrapper" style="margin-top: 10px;">
                           <span class="toggle-label">本地缓存视频</span>
                           <button class="toggle-btn small" :class="{ active: localVideoConfig.cacheVideoBlob }" @click="localVideoConfig.cacheVideoBlob = !localVideoConfig.cacheVideoBlob">
                              <div class="toggle-thumb"></div>
                           </button>
                        </div>
                     </div>
                     <div class="floating-settings-btn" @click="showGallery = true" title="视频画廊">
                        <i class="fas fa-images"></i>
                     </div>
                   </div>
                   <div v-else-if="!editingVideoPreset" class="preset-list-view">
                    <div class="section-header">
                      <div class="section-icon"><i class="fas fa-folder-open"></i></div>
                      <button class="mobile-view-toggle mobile-only" @click="toggleSettingsView" title="返回">
                        <i class="fas fa-chevron-left"></i>
                      </button>
                      <span class="section-title">预设管理</span>
                      
                      <button class="small-action-btn" @click="showVariablesModal = true" title="查看可用变量">
                        <i class="fas fa-eye"></i>
                      </button>
                      <div class="header-actions">
                        <button class="icon-btn" @click="importVideoPreset" title="导入预设">
                          <i class="fas fa-file-import"></i>
                        </button>
                        <button class="icon-btn" @click="exportVideoPresets" title="导出所有预设">
                          <i class="fas fa-file-export"></i>
                        </button>
                        <div class="divider-v"></div>
                         <button class="text-btn" @click="restoreDefaultVideoPresets" title="恢复默认">
                          <i class="fas fa-undo"></i> 默认
                        </button>
                        <button class="add-btn" @click="createNewVideoPreset">
                          <i class="fas fa-plus"></i> 创建预设
                        </button>
                      </div>
                    </div>

                    <div class="variables-list-container">
                      <div class="preset-list">
                        <div 
                          v-for="preset in localVideoPresets" 
                          :key="preset.id" 
                          class="preset-item"
                          :class="{ active: activeVideoPresetId === preset.id }"
                        >
                          <div class="preset-info">
                            <span class="preset-name" v-if="!preset.isEditingName" @dblclick="startEditVideoPresetName(preset)">{{ preset.name }}</span>
                            <input 
                              v-else
                              v-model="preset.name" 
                              class="var-input name-input"
                              @blur="finishEditVideoPresetName(preset)"
                              @keyup.enter="finishEditVideoPresetName(preset)"
                              autoFocus
                            />
                            <span class="preset-count">{{ preset.prompts?.length || 0 }} 个条目</span>
                          </div>
                          
                          <div class="preset-actions">
                             <button 
                              class="icon-action-btn check-btn" 
                              :class="{ active: activeVideoPresetId === preset.id }"
                              @click="activateVideoPreset(preset.id)"
                              title="使用此预设"
                            >
                              <i class="fas fa-check"></i>
                            </button>
                            <button 
                              class="icon-action-btn edit-btn" 
                              @click="editVideoPreset(preset)"
                              title="编辑条目"
                            >
                              <i class="fas fa-edit"></i>
                            </button>
                            <button 
                              class="icon-action-btn export-btn" 
                              @click="exportVideoPreset(preset)"
                              title="导出"
                            >
                              <i class="fas fa-file-export"></i>
                            </button>
                            <button 
                              class="icon-action-btn delete-btn" 
                              @click="deleteVideoPreset(preset.id)"
                              title="删除"
                              :disabled="localVideoPresets.length <= 1"
                            >
                              <i class="fas fa-trash-alt"></i>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div class="floating-settings-btn" @click="toggleVideoSettingsMode" title="视频生成配置">
                      <i class="fas fa-cog"></i>
                    </div>
                   </div>

                   <div v-else class="entry-edit-view">
                    <div class="section-header">
                      <button class="icon-btn back-icon" @click="editingVideoPreset = null">
                        <i class="fas fa-arrow-left"></i>
                      </button>
                      <input v-model="editingVideoPreset.name" class="section-title-input" placeholder="预设名称" />
                      <div class="header-actions">
                        <button class="add-btn" @click="addVideoEntry">
                          <i class="fas fa-plus"></i> 新增条目
                        </button>
                      </div>
                    </div>

                    <div class="variables-list-container">
                      <div class="prompt-entries-list">
                        <div 
                          v-for="(item, index) in editingVideoPreset.prompts" 
                          :key="item.id || index" 
                          class="prompt-entry-item"
                          :class="{ collapsed: item._collapsed }"
                        >
                          <!-- 条目头部 -->
                          <div class="entry-header">
                            <div class="entry-drag-handle"><i class="fas fa-grip-vertical"></i></div>
                            
                            <!-- 开关 -->
                            <div class="switch-wrapper">
                              <label class="switch">
                                <input type="checkbox" v-model="item.enabled">
                                <span class="slider round"></span>
                              </label>
                            </div>
                            
                            <div class="entry-title-wrapper">
                              <i class="fas fa-video entry-icon"></i>
                              <input 
                                v-model="item.name" 
                                class="entry-name-input" 
                                placeholder="条目名称"
                              />
                            </div>
                            
                            <div class="entry-controls">
                              <button class="icon-btn" @click="moveVideoEntry(index, -1)" :disabled="index === 0">
                                <i class="fas fa-arrow-up"></i>
                              </button>
                              <button class="icon-btn" @click="moveVideoEntry(index, 1)" :disabled="index === editingVideoPreset.prompts.length - 1">
                                <i class="fas fa-arrow-down"></i>
                              </button>
                              <button class="icon-btn" @click="toggleVideoCollapse(item)">
                                <i class="fas" :class="item._collapsed ? 'fa-angle-down' : 'fa-angle-up'"></i>
                              </button>
                              <button class="icon-btn delete-btn" @click="removeVideoEntry(index)">
                                <i class="fas fa-trash-alt"></i>
                              </button>
                            </div>
                          </div>
                          
                          <!-- 条目内容 (可折叠) -->
                          <div v-show="!item._collapsed" class="entry-content-area">
                             <textarea 
                                v-model="item.content" 
                                class="var-input prompt-textarea" 
                                placeholder="输入视频生成提示词..."
                                rows="3"
                              ></textarea>
                          </div>
                        </div>
                        
                        <div v-if="!editingVideoPreset.prompts.length" class="empty-tip">
                          <span>暂无条目，请点击右上角添加</span>
                        </div>
                      </div>
                    </div>
                   </div>
                   
                   <!-- 隐藏的文件输入框 -->
                   <input 
                     type="file" 
                     ref="importVideoFileInput" 
                     accept=".json" 
                     style="display: none" 
                     @change="handleImportVideoFile"
                   />
                   </template>

                   <template v-if="currentTaskSettingsId === 'memory'">
                    <div class="memory-prompts-config preset-list-view">
                      <div class="section-header">
                         <button class="mobile-view-toggle mobile-only" @click="toggleSettingsView" title="返回"><i class="fas fa-chevron-left"></i></button>
                         <span class="section-title">记忆系统</span>
                      </div>
                      <div class="variables-list-container">
                        <div class="empty-settings" style="min-height: 240px;">
                          <i class="fas fa-diagram-project"></i>
                          <p>记忆系统提示词已迁移到独立的记忆系统可视化面板中维护。</p>
                          <p style="font-size: 12px; opacity: 0.7;">此处不再编辑旧摘要提示词，也不再写入任何旧记忆字段。</p>
                        </div>
                      </div>
                    </div>
                   </template>
                 </div>
                 <div v-else class="empty-settings">
                    <i class="fas fa-cog"></i>
                    <p>此任务暂无更多配置项</p>
                 </div>
              </div>

              <!-- Variables Modal -->
              <div v-if="showVariablesModal" class="variables-modal-overlay" @click="showVariablesModal = false">
                <div class="variables-modal" @click.stop>
                  <div class="modal-header">
                    <span>可用变量</span>
                    <button @click="showVariablesModal = false" class="close-modal-btn"><i class="fas fa-times"></i></button>
                  </div>
                  <div class="modal-content">
                    <div class="var-section">
                      <h5>常用宏变量</h5>
                      <div class="var-item"><code v-pre>{{STATUS}}</code> <span>完整变量系统快照 (JSON)</span></div>
                      <div class="var-item"><code v-pre>{{contentN}}</code> <span>最近 N 个对话块（含玩家输入与剧情输出；正文优化不会再自动把原文追加到底部，需在提示词中显式放置，例如 <span v-pre>{{content3}}</span> ）</span></div>
                      <div class="var-item"><code v-pre>{{nuserinput}}</code> <span>用户最新输入的内容</span></div>
                      <div class="var-item"><code v-pre>{{GEOGRAPHY}}</code> <span>当前世界地理信息</span></div>
                      <div class="var-item"><code v-pre>{{user}}</code> <span>玩家名称</span></div>
                      <div class="var-item"><code v-pre>{{char}}</code> <span>Game Master</span></div>
                    </div>
                    <div class="var-section" v-if="globalVarList.length > 0">
                      <h5>全局变量 (Global Vars)</h5>
                      <div class="var-item" v-for="v in globalVarList" :key="v.name">
                         <code>&#123;&#123;{{ v.name }}&#125;&#125;</code> <span>{{ v.value }}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            <!-- 测试连接区域 (仅 Provider 模式) -->
            <div v-if="currentView === 'provider'" class="test-connection-bar">
              <button
                class="test-btn"
                :class="{ testing: isTesting, success: testResult === 'success', error: testResult === 'error' }"
                :disabled="isTesting"
                @click="testConnection"
              >
                <i v-if="isTesting" class="fas fa-circle-notch fa-spin"></i>
                <i v-else-if="testResult === 'success'" class="fas fa-check"></i>
                <i v-else-if="testResult === 'error'" class="fas fa-times"></i>
                <i v-else class="fas fa-plug"></i>
                <span>{{ getTestButtonText() }}</span>
              </button>
              <span v-if="testMessage" class="test-msg" :class="testResult">{{ testMessage }}</span>
            </div>
          </div>
        </div>

        <!-- 底部按钮 -->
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
        <StoryVideoGallery :visible="showGallery" @close="showGallery = false" />
        <StoryVideoPlayer 
          :visible="showTestPlayer"
          :videoUrl="testPlayerUrl"
          :title="testPlayerTitle"
          :prompt="testPlayerPrompt"
          @close="showTestPlayer = false"
        />
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, reactive, watch, computed, onMounted, onUnmounted } from 'vue'
import { useAppStore } from '../stores/appStore'
import { useStoryVideo } from '../composables/useStoryVideo'
import { useApi } from '../composables/useApi'
import { useDialog } from '../composables/useDialog'
import { useMemorySystem } from '../composables/useMemorySystem'
import { soundManager } from '../utils/sound'
import startBg from '../assets/start_bg.jpg'
import mobileStartBg from '../../dtfy5d.jpg'
import StoryVideoGallery from './StoryVideoGallery.vue'
import StoryVideoPlayer from './StoryVideoPlayer.vue'
import { formatPresetKeywordsForTextarea, normalizePresetEntryForImport, normalizePresetKeywords } from '../utils/preset-trigger'
import {
  AGENT_BRIDGE_OPEN_TASK_ORDER_EVENT,
  AGENT_BRIDGE_OPEN_TASK_RUN_SETTINGS_EVENT
} from '../utils/agent-bridge'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'save'])
const store = useAppStore()
const { fetchModels: apiFetchModels } = useApi()
const { generateTestVideo, getPlaybackUrl } = useStoryVideo()
const dialog = useDialog()
const memorySystem = useMemorySystem()

// 本地配置
const localConfig = reactive({
  provider: 'openai',
  stream: true,
  web_search: false,
  context_size: 8192,
  max_tokens: 500,
  temperature: 0.7,
  top_p: 1.0,
  top_k: 40,
  frequency_penalty: 0,
  presence_penalty: 0,
  reasoning_effort: '',
  rateLimitPerMinute: -1,
  providers: {
    openai: { url: '', useProxy: false, proxyUrl: '', proxyPassword: '', key: '', model: '' },
    google: { url: '', useProxy: false, proxyUrl: '', proxyPassword: '', key: '', model: '' },
    deepseek: { url: '', useProxy: false, proxyUrl: '', proxyPassword: '', key: '', model: '' }
  }
})

const currentProviderConfig = computed(() => localConfig.providers[localConfig.provider])
const isGoogleProvider = computed(() => localConfig.provider === 'google')

// UI状态
const showApiKey = ref(false)
const isTesting = ref(false)
const currentTaskSettingsId = ref(null)
const testResult = ref(null)

// 视图切换
const currentView = ref('provider') // 'provider' | 'order'
const currentViewTitle = computed(() => {
  if (currentView.value === 'provider') return '选择服务商'
  if (currentView.value === 'order') return '调用顺序'
  if (currentView.value === 'task_run_settings') return '任务调度'
  if (currentView.value === 'task_settings') return '调用任务'
  return ''
})
const currentViewIcon = computed(() => {
  if (currentView.value === 'provider') return 'fas fa-cloud'
  if (currentView.value === 'order') return 'fas fa-layer-group'
  return 'fas fa-cog'
})

function toggleSettingsView(direction) {
  soundManager.playClick()
  if (currentView.value === 'task_settings' || currentView.value === 'task_run_settings') {
    currentView.value = 'order'
    return
  }
  currentView.value = currentView.value === 'provider' ? 'order' : 'provider'
}

function openTaskSettings(taskId) {
  soundManager.playClick()
  currentTaskSettingsId.value = taskId
  currentView.value = 'task_settings'
}

function handleAgentBridgeOpenTaskOrder() {
  currentTaskSettingsId.value = null
  currentView.value = 'order'
}

function handleAgentBridgeOpenTaskRunSettings() {
  currentTaskSettingsId.value = null
  currentView.value = 'task_run_settings'
}

function getAgentState() {
  const activePanelIdMap = {
    provider: 'settings.api.provider',
    order: 'settings.api.task_order',
    task_run_settings: 'settings.api.task_run',
    task_settings: 'settings.api.task_order'
  }

  const groups = [
    {
      label: 'API 设置子页',
      items: [
        { name: '选择服务商', description: '基础 API 提供商与参数配置' },
        { name: '调用顺序', description: '任务编排与调用顺序配置' },
        { name: '任务调度', description: '各任务的运行设置' }
      ]
    }
  ]

  return {
    activePanelId: activePanelIdMap[currentView.value] || 'settings.api.provider',
    activePanelLabel: currentViewTitle.value || '主 API 设置',
    currentView: currentView.value,
    currentTaskSettingsId: currentTaskSettingsId.value || '',
    groups
  }
}

function switchAgentViewForAgent(view = 'provider') {
  const text = String(view || '').trim().toLowerCase()
  if (['task_run', 'task_run_settings', '运行设置', '任务调度'].includes(text)) {
    currentTaskSettingsId.value = null
    currentView.value = 'task_run_settings'
    return '已切换到任务调度。'
  }
  if (['order', 'task_order', '调用顺序', '任务编排'].includes(text)) {
    currentTaskSettingsId.value = null
    currentView.value = 'order'
    return '已切换到任务编排。'
  }
  currentTaskSettingsId.value = null
  currentView.value = 'provider'
  return '已切换到主 API 设置。'
}

defineExpose({
  getAgentState,
  switchAgentViewForAgent
})

// ===== 背景图（响应 DLC 自定义 + 移动端） =====
const dlcBgDesign = ref(null)
const isMobileViewport = ref(typeof window !== 'undefined' && window.innerWidth <= 768)

const currentStartBg = computed(() => {
  const bg = dlcBgDesign.value?.startScreen
  if (isMobileViewport.value) {
    // 手机端：优先用手机端 DLC 背景 → 回退到电脑端 DLC 背景 → 默认手机端
    return bg?.mobileBg || bg?.desktopBg || mobileStartBg
  }
  // 电脑端：优先用电脑端 DLC 背景 → 默认
  return bg?.desktopBg || startBg
})

async function loadDlcBackgroundDesign() {
  try {
    const pack = await store.getActiveDlcPack?.()
    if (pack?.data?.backgroundDesign) {
      dlcBgDesign.value = pack.data.backgroundDesign
    } else {
      dlcBgDesign.value = null
    }
  } catch (e) {
    console.warn('[ApiSettings] 加载 DLC 背景配置失败:', e)
    dlcBgDesign.value = null
  }
}

function syncBgViewportLayout() {
  if (typeof window === 'undefined') return
  isMobileViewport.value = window.innerWidth <= 768
}

watch(() => store.activeDlcId, () => {
  loadDlcBackgroundDesign()
})

// 当面板打开时刷新一次 DLC 背景配置（避免在玩家中途切换 DLC 后仍是旧背景）
watch(() => props.visible, (val) => {
  if (val) {
    loadDlcBackgroundDesign()
    syncBgViewportLayout()
  }
})

onMounted(() => {
  loadDlcBackgroundDesign()
  syncBgViewportLayout()
  window.addEventListener('resize', syncBgViewportLayout)
  window.addEventListener(AGENT_BRIDGE_OPEN_TASK_ORDER_EVENT, handleAgentBridgeOpenTaskOrder)
  window.addEventListener(AGENT_BRIDGE_OPEN_TASK_RUN_SETTINGS_EVENT, handleAgentBridgeOpenTaskRunSettings)
})

onUnmounted(() => {
  window.removeEventListener('resize', syncBgViewportLayout)
  window.removeEventListener(AGENT_BRIDGE_OPEN_TASK_ORDER_EVENT, handleAgentBridgeOpenTaskOrder)
  window.removeEventListener(AGENT_BRIDGE_OPEN_TASK_RUN_SETTINGS_EVENT, handleAgentBridgeOpenTaskRunSettings)
})

function addTaskFromMore(taskId) {
  if (!localEnabledTasks.value.includes(taskId)) {
    localEnabledTasks.value.push(taskId)
    // Sync system state
    if (taskId === 'variable' && store.config.variableSystem) {
      store.config.variableSystem.enabled = true
    }
    if (taskId === 'world' && store.config.worldEvolution) {
      store.config.worldEvolution.enabled = true
    }
    if (taskId === 'memory') {
      memorySystem.saveConfig({ enabled: true })
    }
    soundManager.playSuccess()
  }
  showExtendedTasks.value = false
}

const showVariablesModal = ref(false)
const localTextOptPresets = ref([])
const activeTextOptPresetId = ref(null)
const editingTextOptPreset = ref(null)
const importTextOptFileInput = ref(null)
const textOptTriggerModeOptions = [
  { value: 'blue', label: '蓝灯（常驻触发）' },
  { value: 'green', label: '绿灯（关键词触发）' }
]

const localVideoPresets = ref([])
const activeVideoPresetId = ref(null)
const editingVideoPreset = ref(null)
const importVideoFileInput = ref(null)
const taskApiPresets = reactive({})

const videoSettingsMode = ref('presets') // 'presets' | 'config'
const showGallery = ref(false)
const isFetchingVideoModels = ref(false)
const fetchedVideoModels = ref([])
const fetchVideoModelsError = ref('')

const localVideoConfig = reactive({
  provider: 'doubao',
  apiKey: '',
  xaiApiKey: '',
  customUrl: '',
  customModel: '',
  ratio: '16:9',
  duration: 5,
  resolution: '720p',
  generateAudio: true,
  mergeLayerCount: 1,
  promptLlmEnabled: true,
  promptLlmApiUrl: '',
  promptLlmApiKey: '',
  promptLlmApiModel: '',
  promptConversionTemplate: '',
  autoGenerate: false,
  cacheVideoBlob: true,
  maxCachedVideos: 50,
  pollIntervalMs: 5000,
  useParentFetch: false,
  videoStyle: 'anime'
})

const globalVarList = computed(() => {
  const vars = store.globalConfig.globalVars || {}
  return Object.entries(vars).map(([name, value]) => ({ name, value }))
})

function normalizeTextOptPrompt(prompt = {}, fallbackName = '正文优化条目') {
  return {
    ...normalizePresetEntryForImport(prompt, {
      id: prompt?.id || store.generateId(),
      fallbackName
    }),
    _collapsed: prompt?._collapsed === true
  }
}

function normalizeTextOptPreset(preset = {}, fallbackName = '正文优化预设') {
  const promptSource = Array.isArray(preset?.prompts)
    ? preset.prompts
    : Array.isArray(preset?.worldBooks)
      ? preset.worldBooks
      : []

  return {
    ...preset,
    id: preset?.id || store.generateId(),
    name: String(preset?.name || fallbackName).trim() || fallbackName,
    prompts: promptSource.map(prompt => normalizeTextOptPrompt(prompt))
  }
}

function formatTextOptTriggerKeywords(value) {
  return formatPresetKeywordsForTextarea(value)
}

function updateTextOptTriggerKeywords(item, value) {
  item.keywords = normalizePresetKeywords(value)
}

// --- Text Optimization Preset Management ---

function createNewTextOptPreset() {
  soundManager.playClick()
  const newPreset = normalizeTextOptPreset({
    id: store.generateId(),
    name: '新预设',
    prompts: [
      {
        id: store.generateId(),
        name: '系统身份定义',
        content: '你是一位资深小说编辑。',
        enabled: true,
        triggerMode: 'blue',
        keywords: [],
        _collapsed: false
      }
    ]
  })
  localTextOptPresets.value.push(newPreset)
  activeTextOptPresetId.value = newPreset.id
}

async function deleteTextOptPreset(id) {
  if (localTextOptPresets.value.length <= 1) return
  soundManager.playClick()
  const confirmed = await dialog.confirm('确定要删除此预设吗？')
  if (confirmed) {
    localTextOptPresets.value = localTextOptPresets.value.filter(p => p.id !== id)
    if (activeTextOptPresetId.value === id) {
      activeTextOptPresetId.value = localTextOptPresets.value[0].id
    }
  }
}

function activateTextOptPreset(id) {
  soundManager.playClick()
  activeTextOptPresetId.value = id
}

function editTextOptPreset(preset) {
  soundManager.playClick()
  editingTextOptPreset.value = preset
}

function startEditTextOptPresetName(preset) {
  preset.isEditingName = true
}

function finishEditTextOptPresetName(preset) {
  preset.isEditingName = false
  if (!preset.name.trim()) preset.name = '未命名预设'
}

async function restoreDefaultTextOptPresets() {
  const confirmed = await dialog.confirm('确定要恢复至默认配置吗？这将清空当前列表并加载默认预设。')
  if (confirmed) {
    soundManager.playConfirm()
    initializeDefaultTextOptPresets(true)
    editingTextOptPreset.value = null
  }
}

function exportTextOptPresets() {
  soundManager.playClick()
  const data = JSON.stringify(localTextOptPresets.value, null, 2)
  const blob = new Blob([data], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `text_opt_presets_${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function exportTextOptPreset(preset) {
    soundManager.playClick()
    const data = JSON.stringify([preset], null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${preset.name}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
}

function importTextOptPreset() {
  soundManager.playClick()
  importTextOptFileInput.value.click()
}

function handleImportTextOptFile(event) {
  const file = event.target.files[0]
  if (!file) return
  
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result)
      if (Array.isArray(imported)) {
        let addedCount = 0
        imported.forEach(p => {
          if (Array.isArray(p?.prompts) || Array.isArray(p?.worldBooks)) {
             const preset = normalizeTextOptPreset({
               ...JSON.parse(JSON.stringify(p)),
               id: store.generateId(),
               name: !p?.name || !String(p.name).trim() ? '导入预设' : p.name
             })
             preset.prompts = preset.prompts.map(item => ({
               ...item,
               _collapsed: true
             }))
             localTextOptPresets.value.push(preset)
             addedCount++
          }
        })
        
        if (addedCount > 0) {
           soundManager.playSuccess()
           activeTextOptPresetId.value = localTextOptPresets.value[localTextOptPresets.value.length - 1].id
        } else {
           dialog.alert('导入失败：未找到有效的预设数据')
           soundManager.playError()
        }
      } else if (Array.isArray(imported?.prompts) || Array.isArray(imported?.worldBooks)) {
         const preset = normalizeTextOptPreset({
           ...JSON.parse(JSON.stringify(imported)),
           id: store.generateId(),
           name: !imported?.name || !String(imported.name).trim() ? '导入预设' : imported.name
         })
         preset.prompts = preset.prompts.map(item => ({
           ...item,
           _collapsed: true
         }))
         localTextOptPresets.value.push(preset)
         soundManager.playSuccess()
         activeTextOptPresetId.value = preset.id
      } else {
        dialog.alert('导入失败：文件格式不正确')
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

function addTextOptEntry() {
  if (!editingTextOptPreset.value) return
  soundManager.playClick()
  editingTextOptPreset.value.prompts.push({
    id: store.generateId(),
    name: '新条目',
    content: '',
    enabled: true,
    triggerMode: 'blue',
    keywords: [],
    _collapsed: false
  })
}

function removeTextOptEntry(index) {
  if (!editingTextOptPreset.value) return
  soundManager.playClick()
  editingTextOptPreset.value.prompts.splice(index, 1)
}

function moveTextOptEntry(index, direction) {
  if (!editingTextOptPreset.value) return
  const list = editingTextOptPreset.value.prompts
  const newIndex = index + direction
  if (newIndex >= 0 && newIndex < list.length) {
    const item = list[index]
    list.splice(index, 1)
    list.splice(newIndex, 0, item)
  }
}

function toggleTextOptCollapse(item) {
  item._collapsed = !item._collapsed
}

function initializeDefaultTextOptPresets(force = false) {
    // Default Presets
    const defaultPreset = normalizeTextOptPreset({
        id: 'preset_default',
        name: '默认正文优化',
        prompts: [
          { id: 'default_1', name: '系统身份定义', content: '你是一位资深小说编辑。请润色以下剧情文本，使其更具文学性和沉浸感。', enabled: true, triggerMode: 'blue', keywords: [] },
          { id: 'default_2', name: '上下文参考', content: '【最近剧情（含当前待润色正文）】\n{{content3}}\n\n【用户最新指令】\n{{nuserinput}}', enabled: true, triggerMode: 'blue', keywords: [] },
          { id: 'default_3', name: '润色要求', content: '请基于上述上下文，对AI生成的最新一段剧情进行润色。保持原意，不要增加新剧情。直接输出润色后的文本。', enabled: true, triggerMode: 'blue', keywords: [] }
        ]
    })
    
    if (force || !localTextOptPresets.value.length) {
        localTextOptPresets.value = [defaultPreset]
        activeTextOptPresetId.value = defaultPreset.id
    }
}

// --- End Text Optimization Preset Management ---

// --- Video Preset Management ---

// --- Generic Task API Preset Helpers ---
const showTaskApiPresetMenu = ref(false)

function getTaskApiPresetId(taskId) {
  return taskApiPresets[taskId] || null
}

const currentTaskApiPresetName = computed(() => {
  const presetId = getTaskApiPresetId(currentTaskSettingsId.value)
  if (!presetId) return '跟随主 API'
  const preset = apiPresets.value.find(p => p.id === presetId)
  return preset ? preset.name : '未知预设'
})
function toggleTaskApiPresetMenu() { showTaskApiPresetMenu.value = !showTaskApiPresetMenu.value }
function closeTaskApiPresetMenu() { showTaskApiPresetMenu.value = false }
function selectTaskApiPreset(id) {
  if (currentTaskSettingsId.value) {
    taskApiPresets[currentTaskSettingsId.value] = id
  }
  closeTaskApiPresetMenu()
}

function toggleVideoSettingsMode() {
  soundManager.playClick()
  videoSettingsMode.value = videoSettingsMode.value === 'presets' ? 'config' : 'presets'
}

async function fetchCustomVideoModels() {
  soundManager.playClick()
  isFetchingVideoModels.value = true
  fetchVideoModelsError.value = ''
  fetchedVideoModels.value = []

  try {
    const url = localVideoConfig.customUrl
    const key = localVideoConfig.apiKey
    
    if (!url) throw new Error('请输入 API 地址')
    if (!key) throw new Error('请输入 API Key')

    // Try to guess base URL from the generation endpoint
    let baseUrl = url
    // Remove common endpoint suffixes to get the base for /models
    baseUrl = baseUrl.replace(/\/videos\/generations\/?$/, '')
    baseUrl = baseUrl.replace(/\/chat\/completions\/?$/, '')
    baseUrl = baseUrl.replace(/\/generations\/?$/, '')
    
    // apiFetchModels handles adding /v1/models if needed
    const models = await apiFetchModels(baseUrl, key)
    
    if (models && models.length > 0) {
      fetchedVideoModels.value = models.map(id => ({ id }))
      soundManager.playSuccess()
    } else {
      throw new Error('未获取到模型列表')
    }
  } catch (e) {
    console.error('获取视频模型失败:', e)
    fetchVideoModelsError.value = e.message || '获取模型失败'
    soundManager.playError()
  } finally {
    isFetchingVideoModels.value = false
  }
}

function selectVideoModel(id) {
  soundManager.playClick()
  localVideoConfig.customModel = id
}


const showTestPlayer = ref(false)
const testPlayerUrl = ref('')
const testPlayerTitle = ref('')
const testPlayerPrompt = ref('')
const testVideoTaskId = ref(null)

async function handleTestVideo() {
  soundManager.playClick()
  const task = await generateTestVideo(localVideoConfig)
  if (task) {
     testVideoTaskId.value = task.id
     // if (typeof showDanmaku === 'function') showDanmaku('测试视频生成中...')
  }
}

watch(() => store.storyVideoTasks, async (tasks) => {
  if (!testVideoTaskId.value) return
  const task = tasks.find(t => t.id === testVideoTaskId.value)
  if (task && (task.status === 'succeeded' || task.status === 'cached')) {
     testVideoTaskId.value = null
     const url = await getPlaybackUrl(task)
     if (url) {
        testPlayerUrl.value = url
        testPlayerTitle.value = '测试视频'
        testPlayerPrompt.value = task.prompt
        showTestPlayer.value = true
     }
  }
}, { deep: true })

function createNewVideoPreset() {
  soundManager.playClick()
  const newPreset = {
    id: store.generateId(),
    name: '新视频预设',
    prompts: [
      {
        id: store.generateId(),
        name: '场景描述',
        content: '电影质感，高清晰度',
        enabled: true,
        _collapsed: false
      }
    ]
  }
  localVideoPresets.value.push(newPreset)
  activeVideoPresetId.value = newPreset.id
}

async function deleteVideoPreset(id) {
  if (localVideoPresets.value.length <= 1) return
  soundManager.playClick()
  const confirmed = await dialog.confirm('确定要删除此预设吗？')
  if (confirmed) {
    localVideoPresets.value = localVideoPresets.value.filter(p => p.id !== id)
    if (activeVideoPresetId.value === id) {
      activeVideoPresetId.value = localVideoPresets.value[0].id
    }
  }
}

function activateVideoPreset(id) {
  soundManager.playClick()
  activeVideoPresetId.value = id
}

function editVideoPreset(preset) {
  soundManager.playClick()
  editingVideoPreset.value = preset
}

function startEditVideoPresetName(preset) {
  preset.isEditingName = true
}

function finishEditVideoPresetName(preset) {
  preset.isEditingName = false
  if (!preset.name.trim()) preset.name = '未命名预设'
}

async function restoreDefaultVideoPresets() {
  const confirmed = await dialog.confirm('确定要恢复至默认配置吗？这将清空当前列表并加载默认预设。')
  if (confirmed) {
    soundManager.playConfirm()
    initializeDefaultVideoPresets(true)
    editingVideoPreset.value = null
  }
}

function exportVideoPresets() {
  soundManager.playClick()
  const data = JSON.stringify(localVideoPresets.value, null, 2)
  const blob = new Blob([data], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `video_presets_${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function exportVideoPreset(preset) {
    soundManager.playClick()
    const data = JSON.stringify([preset], null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${preset.name}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
}

function importVideoPreset() {
  soundManager.playClick()
  importVideoFileInput.value.click()
}

function handleImportVideoFile(event) {
  const file = event.target.files[0]
  if (!file) return
  
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result)
      // Simple import logic, similar to text opt
      if (Array.isArray(imported)) {
         imported.forEach(p => {
             p.id = store.generateId()
             if(p.prompts) p.prompts.forEach(item => item._collapsed = true)
             localVideoPresets.value.push(p)
         })
      } else if (imported.prompts) {
         imported.id = store.generateId()
         imported.prompts.forEach(item => item._collapsed = true)
         localVideoPresets.value.push(imported)
      }
      soundManager.playSuccess()
    } catch (err) {
      console.error(err)
      dialog.alert('导入失败')
      soundManager.playError()
    }
  }
  reader.readAsText(file)
  event.target.value = ''
}

function addVideoEntry() {
  if (!editingVideoPreset.value) return
  soundManager.playClick()
  editingVideoPreset.value.prompts.push({
    id: store.generateId(),
    name: '新条目',
    content: '',
    enabled: true,
    _collapsed: false
  })
}

function removeVideoEntry(index) {
  if (!editingVideoPreset.value) return
  soundManager.playClick()
  editingVideoPreset.value.prompts.splice(index, 1)
}

function moveVideoEntry(index, direction) {
  if (!editingVideoPreset.value) return
  const list = editingVideoPreset.value.prompts
  const newIndex = index + direction
  if (newIndex >= 0 && newIndex < list.length) {
    const item = list[index]
    list.splice(index, 1)
    list.splice(newIndex, 0, item)
  }
}

function toggleVideoCollapse(item) {
  item._collapsed = !item._collapsed
}

function initializeDefaultVideoPresets(force = false) {
    const defaultPreset = {
        id: 'preset_video_default',
        name: '默认文生视频',
        prompts: [
          { id: 'v_def_1', name: '系统指令', content: '你是一位专业的AI视频分镜师。请根据以下小说剧情，生成一段高质量的视频生成提示词。\n要求：\n1. 描述画面主体、动作、环境、光影、运镜。\n2. 风格为：Cinematic, 8k, highly detailed。\n3. 直接输出提示词，不要包含其他解释。', enabled: true },
          { id: 'v_def_2', name: '剧情内容', content: '【最近剧情】\n{{content3}}', enabled: true }
        ]
    }
    
    if (force || !localVideoPresets.value.length) {
        localVideoPresets.value = [defaultPreset]
        activeVideoPresetId.value = defaultPreset.id
    }
}

// --- End Video Preset Management ---

function removeEnabledTask(taskId) {
  const idx = localEnabledTasks.value.indexOf(taskId)
  if (idx !== -1) {
    localEnabledTasks.value.splice(idx, 1)
    // Sync system state
    if (taskId === 'variable' && store.config.variableSystem) {
      store.config.variableSystem.enabled = false
    }
    if (taskId === 'world' && store.config.worldEvolution) {
      store.config.worldEvolution.enabled = false
    }
    if (taskId === 'memory') {
      memorySystem.saveConfig({ enabled: false })
    }
    soundManager.playClick()
    // Also remove from execution order if present
    localExecutionOrder.value.forEach(step => {
      const taskIdx = step.indexOf(taskId)
      if (taskIdx !== -1) step.splice(taskIdx, 1)
    })
    // Clean up empty steps
    localExecutionOrder.value = localExecutionOrder.value.filter(step => step.length > 0)
  }
}

// 调用顺序相关
const localExecutionOrder = ref([])

// 任务定义
const taskDefinitions = {
  main: { name: '正文回复', icon: 'fas fa-feather-alt', class: 'task-main' },
  variable: { name: '变量系统', icon: 'fas fa-hourglass-half', class: 'task-variable' },
  world: { name: '世界演化', icon: 'fas fa-globe-americas', class: 'task-world' },
  text_optimization: { name: '正文优化', icon: 'fas fa-magic', class: 'task-opt' },
  text_to_video: { name: '文生视频', icon: 'fas fa-video', class: 'task-video' },
  memory: { name: '记忆系统', icon: 'fas fa-brain', class: 'task-memory' }
}

const localEnabledTasks = ref(['main', 'variable', 'world'])
const defaultTasks = ['main', 'variable', 'world', 'memory']
const allExtendedTasks = ['text_optimization', 'text_to_video', 'memory']
const showExtendedTasks = ref(false)

function createDefaultTaskRunSettings() {
  return {
    main: { interval: 1, retryCount: 0 },
    variable: { interval: 1, retryCount: 0 },
    world: { interval: 1, retryCount: 0 },
    text_optimization: { interval: 1, retryCount: 0 },
    text_to_video: { interval: 1, retryCount: 0 },
    memory: { interval: 1, retryCount: 0 }
  }
}

function clampInt(value, min, max, fallback) {
  const num = Number(value)
  if (!Number.isFinite(num)) return fallback
  const intVal = Math.floor(num)
  return Math.min(max, Math.max(min, intVal))
}

const REASONING_EFFORT_OPTIONS = ['low', 'medium', 'high']

function normalizeReasoningEffort(value) {
  if (typeof value !== 'string') return ''
  const normalized = value.trim().toLowerCase()
  return REASONING_EFFORT_OPTIONS.includes(normalized) ? normalized : ''
}

function normalizeWebSearch(value) {
  return value === true
}

function normalizeRateLimitValue(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return -1
  const intVal = Math.floor(num)
  return intVal > 0 ? intVal : -1
}

function normalizeRateLimitInput() {
  localConfig.rateLimitPerMinute = normalizeRateLimitValue(localConfig.rateLimitPerMinute)
}

function ensureTaskRunSettingsShape(settings = {}) {
  const merged = createDefaultTaskRunSettings()
  if (!settings || typeof settings !== 'object') return merged

  Object.keys(settings).forEach((taskId) => {
    const raw = settings[taskId] || {}
    merged[taskId] = {
      interval: clampInt(raw.interval, 1, 999, 1),
      retryCount: clampInt(raw.retryCount, 0, 10, 0)
    }
  })

  return merged
}

const localTaskRunSettings = ref(createDefaultTaskRunSettings())

function ensureTaskRunSettingForTask(taskId) {
  if (!taskId) return
  if (!localTaskRunSettings.value[taskId]) {
    localTaskRunSettings.value[taskId] = { interval: 1, retryCount: 0 }
  }
}

function normalizeTaskRunSetting(taskId) {
  if (!taskId) return
  ensureTaskRunSettingForTask(taskId)
  const target = localTaskRunSettings.value[taskId]
  target.interval = clampInt(target.interval, 1, 999, 1)
  target.retryCount = clampInt(target.retryCount, 0, 10, 0)
}

const currentTaskRunSetting = computed(() => {
  const taskId = currentTaskSettingsId.value
  if (!taskId) return { interval: 1, retryCount: 0 }
  ensureTaskRunSettingForTask(taskId)
  return localTaskRunSettings.value[taskId]
})

function getTaskName(id) { return taskDefinitions[id]?.name || id }
function getTaskIcon(id) { return taskDefinitions[id]?.icon || 'fas fa-cube' }
function getTaskClass(id) { return taskDefinitions[id]?.class || '' }
function getTaskDesc(id) {
  const descs = {
    main: '生成主要剧情内容',
    variable: '根据剧情更新角色属性',
    world: '推演宏观世界变动',
    text_optimization: '润色和优化生成的剧情文本',
    text_to_video: '根据剧情生成视频片段',
    memory: '用于记忆系统运行'
  }
  return descs[id] || ''
}

function addTaskToFlow(taskId) {
  soundManager.playClick()
  ensureTaskRunSettingForTask(taskId)
  if (localExecutionOrder.value.length === 0) {
    localExecutionOrder.value.push([taskId])
  } else {
    const lastStep = localExecutionOrder.value[localExecutionOrder.value.length - 1]
    lastStep.push(taskId)
  }
  // Also add to enabled tasks if not present (implies enabling system)
  if (!localEnabledTasks.value.includes(taskId)) {
     localEnabledTasks.value.push(taskId)
     if (taskId === 'variable' && store.config.variableSystem) store.config.variableSystem.enabled = true
     if (taskId === 'world' && store.config.worldEvolution) store.config.worldEvolution.enabled = true
     if (taskId === 'memory') memorySystem.saveConfig({ enabled: true })
  }
}

function removeTask(stepIndex, taskIndex) {
  soundManager.playClick()
  localExecutionOrder.value[stepIndex].splice(taskIndex, 1)
}

function resetOrder() {
  soundManager.playClick()
  localExecutionOrder.value = [['main'], ['variable', 'world', 'memory']]
}

function handleTaskBlockClick(taskId) {
  // 执行顺序编排中的卡片点击，统一打开调度设置页面
  openTaskRunSettings(taskId)
}

function openTaskRunSettings(taskId) {
  soundManager.playClick()
  ensureTaskRunSettingForTask(taskId)
  normalizeTaskRunSetting(taskId)
  currentTaskSettingsId.value = taskId
  currentView.value = 'task_run_settings'
}

function moveStep(index, direction) {
  const newIndex = index + direction
  if (newIndex >= 0 && newIndex < localExecutionOrder.value.length) {
    const temp = localExecutionOrder.value[index]
    localExecutionOrder.value[index] = localExecutionOrder.value[newIndex]
    localExecutionOrder.value[newIndex] = temp
    soundManager.playClick()
  }
}

// Drag & Drop Logic
let draggedItem = null

function onDragStart(e, stepIndex, taskIndex) {
  draggedItem = { stepIndex, taskIndex }
  e.dataTransfer.effectAllowed = 'move'
  e.dataTransfer.setData('text/plain', JSON.stringify({ stepIndex, taskIndex }))
  soundManager.playClick()
}

function onDrop(e, targetStepIndex) {
  if (!draggedItem) return
  
  const { stepIndex: sourceStepIndex, taskIndex: sourceTaskIndex } = draggedItem
  
  // 移动逻辑
  if (sourceStepIndex !== targetStepIndex || sourceTaskIndex !== -1) {
    const task = localExecutionOrder.value[sourceStepIndex][sourceTaskIndex]
    
    // Remove from source
    localExecutionOrder.value[sourceStepIndex].splice(sourceTaskIndex, 1)
    
    // Add to target
    localExecutionOrder.value[targetStepIndex].push(task)
    
    // Clean up empty steps (optional, but let's keep at least one or handle manually)
    if (localExecutionOrder.value[sourceStepIndex].length === 0) {
       // Optionally remove empty step if it's not the last one or logic requires
    }
    
    soundManager.playSuccess()
  }
  
  draggedItem = null
}

function addStep() {
  localExecutionOrder.value.push([])
  soundManager.playClick()
}

function removeStep(index) {
  // 如果步骤里有任务，先移到上一个或下一个步骤，或者禁止删除
  if (localExecutionOrder.value[index].length > 0) {
    // 简单处理：移到上一个步骤，如果没有上一个则移到下一个
    const targetIndex = index > 0 ? index - 1 : index + 1
    if (localExecutionOrder.value[targetIndex]) {
      localExecutionOrder.value[targetIndex].push(...localExecutionOrder.value[index])
    } else {
      // 无法删除唯一包含任务的步骤
      return
    }
  }
  localExecutionOrder.value.splice(index, 1)
  soundManager.playClick()
}
const testMessage = ref('')
const isFetchingModels = ref(false)
const fetchedModels = ref([])
const fetchModelsError = ref('')

// 提供商列表
const providers = [
  { id: 'openai', name: 'OpenAI (自定义)', desc: '', icon: 'fas fa-brain' },
  { id: 'google', name: 'Google AI', desc: '', icon: 'fab fa-google' },
  { id: 'deepseek', name: 'DeepSeek', desc: '', icon: 'fas fa-bolt' }
]

function getCurrentProviderName() {
  return providers.find(p => p.id === localConfig.provider)?.name || 'API'
}

// 同步数据
watch(() => props.visible, (newVal) => {
  if (newVal) {
    const mainApi = store.globalConfig.mainApi
    localConfig.provider = mainApi.provider || 'openai'
    localConfig.stream = mainApi.stream !== undefined ? mainApi.stream : true
    localConfig.web_search = normalizeWebSearch(mainApi.web_search)
    localConfig.context_size = mainApi.context_size || 8192
    localConfig.max_tokens = mainApi.max_tokens || 500
    localConfig.temperature = mainApi.temperature !== undefined ? mainApi.temperature : 0.7
    localConfig.top_p = mainApi.top_p !== undefined ? mainApi.top_p : 1.0
    localConfig.top_k = mainApi.top_k !== undefined ? mainApi.top_k : 40
    localConfig.reasoning_effort = normalizeReasoningEffort(mainApi.reasoning_effort)
    localConfig.rateLimitPerMinute = normalizeRateLimitValue(mainApi.rateLimitPerMinute)
    
    // Initialize Text Opt Presets
    if (store.globalConfig.textOptimizationPresets && store.globalConfig.textOptimizationPresets.length > 0) {
      localTextOptPresets.value = JSON.parse(JSON.stringify(store.globalConfig.textOptimizationPresets))
        .map(preset => normalizeTextOptPreset(preset))
      // Default collapsed state
      localTextOptPresets.value.forEach(p => {
         if(p.prompts) p.prompts.forEach(item => item._collapsed = true)
      })
    } else {
      // Legacy support or Init
      let initialPrompts = []
      if (store.globalConfig.textOptimizationPrompts) {
         initialPrompts = JSON.parse(JSON.stringify(store.globalConfig.textOptimizationPrompts))
           .map(prompt => normalizeTextOptPrompt(prompt, '默认'))
      } else if (store.globalConfig.textOptimizationPrompt) {
         initialPrompts = [normalizeTextOptPrompt({ id: 'legacy', content: store.globalConfig.textOptimizationPrompt, enabled: true, name: '默认' }, '默认')]
      }
      
      if (initialPrompts.length > 0) {
          localTextOptPresets.value = [normalizeTextOptPreset({
              id: 'preset_imported',
              name: '导入的配置',
              prompts: initialPrompts
          })]
      } else {
          initializeDefaultTextOptPresets(true)
      }
    }
    
    // Initialize Video Presets
    if (store.globalConfig.videoPresets && store.globalConfig.videoPresets.length > 0) {
      localVideoPresets.value = JSON.parse(JSON.stringify(store.globalConfig.videoPresets))
      localVideoPresets.value.forEach(p => {
         if(p.prompts) p.prompts.forEach(item => item._collapsed = true)
      })
    } else {
      initializeDefaultVideoPresets(true)
    }
    
    if (store.globalConfig.storyVideoConfig) {
      Object.assign(localVideoConfig, store.globalConfig.storyVideoConfig)
    }
    videoSettingsMode.value = 'presets'
    
    activeVideoPresetId.value = store.globalConfig.currentVideoPresetId || (localVideoPresets.value[0]?.id)
    
    // Load task API presets
    taskApiPresets.variable = store.config.variableSystem?.apiPresetId || null
    taskApiPresets.world = store.config.worldEvolution?.apiPresetId || null
    taskApiPresets.memory = store.globalConfig.memorySystem?.apiPresetId || null
    taskApiPresets.text_optimization = store.globalConfig.textOptimizationApiPresetId || null
    taskApiPresets.text_to_video = store.globalConfig.videoApiPresetId || null
    

    activeTextOptPresetId.value = store.globalConfig.currentTextOptimizationPresetId
        || (localTextOptPresets.value.length > 0 ? localTextOptPresets.value[0].id : null)

    localTaskRunSettings.value = ensureTaskRunSettingsShape(store.globalConfig.taskRunSettings)
    Object.keys(localTaskRunSettings.value).forEach(taskId => normalizeTaskRunSetting(taskId))


    if (store.globalConfig.enabledTasks) {
      localEnabledTasks.value = JSON.parse(JSON.stringify(store.globalConfig.enabledTasks))
      // Auto-migrate memory task
      if (!localEnabledTasks.value.includes('memory')) {
        localEnabledTasks.value.push('memory')
      }
    } else {
      localEnabledTasks.value = ['main', 'variable', 'world']
    }

    // Sync with actual system states (Priority: System State > Saved List)
    if (store.config.variableSystem && !store.config.variableSystem.enabled) {
       localEnabledTasks.value = localEnabledTasks.value.filter(t => t !== 'variable')
    } else if (store.config.variableSystem && store.config.variableSystem.enabled && !localEnabledTasks.value.includes('variable')) {
       localEnabledTasks.value.push('variable')
    }

    if (store.config.worldEvolution && !store.config.worldEvolution.enabled) {
       localEnabledTasks.value = localEnabledTasks.value.filter(t => t !== 'world')
    } else if (store.config.worldEvolution && store.config.worldEvolution.enabled && !localEnabledTasks.value.includes('world')) {
       localEnabledTasks.value.push('world')
    }

    if (memorySystem.config.value && !memorySystem.config.value.enabled) {
       localEnabledTasks.value = localEnabledTasks.value.filter(t => t !== 'memory')
    } else if (memorySystem.config.value && memorySystem.config.value.enabled && !localEnabledTasks.value.includes('memory')) {
       localEnabledTasks.value.push('memory')
    }
    
    // Load execution order
    if (store.globalConfig.executionOrder) {
      localExecutionOrder.value = JSON.parse(JSON.stringify(store.globalConfig.executionOrder))
    } else {
      // Default
      localExecutionOrder.value = [['main'], ['variable', 'world']]
    }

    // Filter localExecutionOrder based on enabled tasks
    localExecutionOrder.value = localExecutionOrder.value.map(step => 
      step.filter(task => localEnabledTasks.value.includes(task))
    ).filter(step => step.length > 0)
    if (localExecutionOrder.value.length === 0) localExecutionOrder.value.push(['main'])

    currentPresetId.value = store.globalConfig.currentApiPresetId || null

    if (mainApi.providers) {
      Object.keys(localConfig.providers).forEach(key => {
        if (mainApi.providers[key]) Object.assign(localConfig.providers[key], mainApi.providers[key])
      })
    } else {
      // 兼容旧数据
      const currentProvider = mainApi.provider || 'openai'
      localConfig.providers[currentProvider] = {
        url: mainApi.url || '',
        key: mainApi.key || '',
        model: mainApi.model || ''
      }
    }

    ensureProviderUrl('google')
    ensureProviderUrl('deepseek')
    
    resetStatus()
    editingTextOptPreset.value = null
    editingVideoPreset.value = null
  }
})

function resetStatus() {
  testResult.value = null
  testMessage.value = ''
  fetchedModels.value = []
  fetchModelsError.value = ''
  fetchedVideoModels.value = []
  fetchVideoModelsError.value = ''
}

function selectProvider(id) {
  soundManager.playClick()
  localConfig.provider = id
  ensureProviderUrl(id)
  resetStatus()
}

function getApiKeyPlaceholder() {
  const placeholders = {
    openai: 'sk-...',
    google: 'AIzaSy...',
    deepseek: 'sk-...'
  }
  return placeholders[localConfig.provider] || 'API Key'
}

function getOfficialUrl(providerId = localConfig.provider) {
  const urls = {
    openai: 'https://api.openai.com/v1',
    google: 'https://generativelanguage.googleapis.com/v1beta',
    deepseek: 'https://api.deepseek.com/v1'
  }
  return urls[providerId] || ''
}

function shouldAutoFillProviderUrl(providerId) {
  return providerId === 'google' || providerId === 'deepseek'
}

function ensureProviderUrl(providerId) {
  const config = localConfig.providers?.[providerId]
  if (!config || config.useProxy) return

  const currentUrl = String(config.url || '').trim()
  const legacyGoogleUrl = 'https://generativelanguage.googleapis.com/v1beta/openai'

  // 兼容旧默认值：自动迁移为不带 /openai 的 Google 端点
  if (providerId === 'google' && currentUrl === legacyGoogleUrl) {
    config.url = getOfficialUrl('google')
    return
  }

  if (shouldAutoFillProviderUrl(providerId) && !currentUrl) {
    config.url = getOfficialUrl(providerId)
  }
}

function getUrlPlaceholder() {
  if (currentProviderConfig.value.useProxy) return 'https://your-proxy.com/v1'
  return getOfficialUrl()
}

function getUrlHint() {
  if (currentProviderConfig.value.useProxy) return '输入代理服务器地址'
  if (shouldAutoFillProviderUrl(localConfig.provider)) return '已默认填入官方端点，可按需修改'
  return '留空则使用官方默认地址'
}

function handleUrlInput(e) {
  const val = e.target.value
  if (currentProviderConfig.value.useProxy) {
    currentProviderConfig.value.proxyUrl = val
  } else {
    currentProviderConfig.value.url = val
  }
}

function handleUrlBlur() {
  if (currentProviderConfig.value.useProxy) return
  ensureProviderUrl(localConfig.provider)
}

watch(
  () => [localConfig.provider, currentProviderConfig.value?.useProxy],
  ([providerId, useProxy]) => {
    if (!useProxy) {
      ensureProviderUrl(providerId)
    }
  }
)

// 老 APK (captureInput:true) 兜底：强制把 DOM 中已输入但未同步到 v-model 的内容刷回 reactive
// 即便用户停留在某个输入框未失焦（Android 老 WebView IME 偶发）也能保证 click 时取到真实值
function flushPendingInputsToReactive() {
  try {
    const active = document.activeElement
    if (active && typeof active.blur === 'function') {
      active.blur()
    }
    // 显式给所有 .api-settings-screen 内的 input/textarea 重派 input 事件，
    // 强制 v-model 与自定义 @input 监听器（如 handleUrlInput）从 DOM 重读值
    const root = document.querySelector('.api-settings-screen')
    if (root) {
      const fields = root.querySelectorAll('input.text-input, textarea.text-input')
      fields.forEach(el => {
        try {
          const ev = new Event('input', { bubbles: true })
          el.dispatchEvent(ev)
          const ch = new Event('change', { bubbles: true })
          el.dispatchEvent(ch)
        } catch {}
      })
    }
  } catch (e) {
    console.warn('[ApiSettings] flushPendingInputsToReactive failed:', e)
  }
}

// 获取模型
async function fetchModels() {
  soundManager.playClick()
  // 先把可能滞留在 DOM 的输入刷回 reactive（修复老 APK captureInput 残留）
  flushPendingInputsToReactive()
  await new Promise(r => setTimeout(r, 0)) // 让 Vue 处理一轮 reactive 更新

  isFetchingModels.value = true
  fetchModelsError.value = ''
  fetchedModels.value = []

  try {
    const config = currentProviderConfig.value
    const useProxy = config.useProxy
    const baseUrl = useProxy ? config.proxyUrl : (config.url || getOfficialUrl())
    const authKey = (useProxy && config.proxyPassword) ? config.proxyPassword : config.key

    if (!baseUrl) throw new Error('请输入API地址')
    if (!authKey) throw new Error(useProxy ? '请输入代理密码或API密钥' : '请输入API密钥')

    // 调用 API 获取模型列表
    const models = await apiFetchModels(baseUrl, authKey)
    
    if (models && models.length > 0) {
      fetchedModels.value = models.map(id => ({ id }))
      soundManager.playSuccess()
    } else {
      throw new Error('未获取到模型列表')
    }
  } catch (e) {
    console.error('获取模型失败:', e)
    fetchModelsError.value = e.message || '获取模型失败'
    soundManager.playError()
  } finally {
    isFetchingModels.value = false
  }
}

// --- API Preset Management ---
const showPresetMenu = ref(false)
const currentPresetId = ref(null)

const apiPresets = computed(() => store.globalConfig.apiPresets || [])
const currentPresetName = computed(() => {
  if (currentPresetId.value) {
    const p = apiPresets.value.find(v => v.id === currentPresetId.value)
    if (p) return p.name
  }
  return '自定义'
})

function togglePresetMenu() {
  soundManager.playClick()
  showPresetMenu.value = !showPresetMenu.value
}

function closePresetMenu() {
  showPresetMenu.value = false
}

function loadPreset(preset) {
  soundManager.playClick()
  try {
    const data = preset.data
    if (!data) return
    
    // Restore basic config
    localConfig.provider = data.provider || 'openai'
    localConfig.stream = data.stream !== undefined ? data.stream : true
    localConfig.web_search = normalizeWebSearch(data.web_search)
    localConfig.context_size = data.context_size || 8192
    localConfig.max_tokens = data.max_tokens || 500
    localConfig.temperature = data.temperature !== undefined ? data.temperature : 0.7
    localConfig.top_p = data.top_p !== undefined ? data.top_p : 1.0
    localConfig.top_k = data.top_k !== undefined ? data.top_k : 40
    localConfig.frequency_penalty = data.frequency_penalty || 0
    localConfig.presence_penalty = data.presence_penalty || 0
    localConfig.reasoning_effort = normalizeReasoningEffort(data.reasoning_effort)
    localConfig.rateLimitPerMinute = normalizeRateLimitValue(data.rateLimitPerMinute)
    
    // Restore providers config
    if (data.providers) {
      // Deep merge or overwrite
      Object.keys(data.providers).forEach(key => {
        if (localConfig.providers[key]) {
          Object.assign(localConfig.providers[key], data.providers[key])
        }
      })
    }
    
    currentPresetId.value = preset.id
    closePresetMenu()
    soundManager.playSuccess()
  } catch(e) {
    console.error('Failed to load preset', e)
    soundManager.playError()
  }
}

async function saveNewPreset() {
  soundManager.playClick()
  const name = await dialog.prompt('请输入预设名称:', '我的 API 配置')
  if (!name) return
  
  if (!store.globalConfig.apiPresets) {
    store.globalConfig.apiPresets = []
  }
  
  const newPreset = {
    id: 'api_' + Date.now(),
    name,
    data: JSON.parse(JSON.stringify(localConfig))
  }
  
  store.globalConfig.apiPresets.push(newPreset)
  store.saveGlobalData() // Persist
  
  currentPresetId.value = newPreset.id
  closePresetMenu()
  soundManager.playSuccess()
}

async function deletePreset(id) {
  const confirmed = await dialog.confirm('确定要删除此预设吗？')
  if (!confirmed) return
  
  const idx = store.globalConfig.apiPresets.findIndex(p => p.id === id)
  if (idx !== -1) {
    store.globalConfig.apiPresets.splice(idx, 1)
    store.saveGlobalData()
    if (currentPresetId.value === id) {
      currentPresetId.value = null
    }
    soundManager.playClick()
  }
}

function selectModel(id) {
  soundManager.playClick()
  currentProviderConfig.value.model = id
}

function getTestButtonText() {
  if (isTesting.value) return '测试中...'
  if (testResult.value === 'success') return '连接成功'
  if (testResult.value === 'error') return '连接失败'
  return '测试连接'
}

async function testConnection() {
  soundManager.playClick()
  // 先把 DOM 输入刷回 reactive（避免老 APK 上看似清空的现象）
  flushPendingInputsToReactive()
  await new Promise(r => setTimeout(r, 0))

  isTesting.value = true
  testResult.value = null
  testMessage.value = ''

  try {
    const config = currentProviderConfig.value
    const useProxy = config.useProxy
    const baseUrl = useProxy ? config.proxyUrl : (config.url || getOfficialUrl())
    const authKey = (useProxy && config.proxyPassword) ? config.proxyPassword : config.key

    if (!baseUrl) throw new Error('请输入API地址')
    if (!authKey) throw new Error(useProxy ? '请输入代理密码或API密钥' : '请输入API密钥')

    // 真实测试：尝试拉一次模型列表（最低成本的鉴权 + 连通性双验证）
    // 失败时降级为仅校验字段非空（保持旧行为兜底）
    try {
      const models = await apiFetchModels(baseUrl, authKey)
      if (Array.isArray(models) && models.length > 0) {
        // 把拉到的模型也回填给"获取"列表，避免再点一次
        fetchedModels.value = models.map(id => ({ id }))
      }
      testResult.value = 'success'
      testMessage.value = '连接成功'
      soundManager.playSuccess()
    } catch (probeErr) {
      // 部分服务商不暴露 /models（或被代理拦截），但鉴权字段都已填写时仍提示成功并附说明
      const msg = String(probeErr?.message || '')
      if (/请填写|请先填写|请输入/i.test(msg)) {
        throw probeErr
      }
      console.warn('[ApiSettings] testConnection 探测 /models 失败，回退为字段校验：', probeErr)
      testResult.value = 'success'
      testMessage.value = `字段校验通过（探测失败：${msg.slice(0, 40) || '网络异常'}）`
      soundManager.playSuccess()
    }
  } catch (e) {
    testResult.value = 'error'
    testMessage.value = e.message || '连接失败'
    soundManager.playError()
  } finally {
    isTesting.value = false
  }
}

function handleClose() {
  soundManager.playClick()
  emit('close')
}


async function handleSave() {
  soundManager.playConfirm()
  // 先把 DOM 输入刷回 reactive（修复老 APK captureInput 残留：避免保存空值）
  flushPendingInputsToReactive()
  await new Promise(r => setTimeout(r, 0))
  normalizeRateLimitInput()
  
  // Save Text Opt Presets
  const presetsToSave = JSON.parse(JSON.stringify(localTextOptPresets.value))
    .map(preset => normalizeTextOptPreset(preset))
  presetsToSave.forEach(p => delete p.isEditingName)
  store.globalConfig.textOptimizationPresets = presetsToSave
  store.globalConfig.currentTextOptimizationPresetId = activeTextOptPresetId.value
  
  // Update active prompts based on preset
  const activePreset = presetsToSave.find(p => p.id === activeTextOptPresetId.value)
  if (activePreset) {
      store.globalConfig.textOptimizationPrompts = JSON.parse(JSON.stringify(activePreset.prompts))
  } else {
      store.globalConfig.textOptimizationPrompts = []
  }

  // Save Video Presets
  const videoPresetsToSave = JSON.parse(JSON.stringify(localVideoPresets.value))
  videoPresetsToSave.forEach(p => delete p.isEditingName)
  store.globalConfig.videoPresets = videoPresetsToSave
  store.globalConfig.currentVideoPresetId = activeVideoPresetId.value
  
  const activeVideoPreset = localVideoPresets.value.find(p => p.id === activeVideoPresetId.value)
  if (activeVideoPreset) {
      store.globalConfig.videoPrompts = JSON.parse(JSON.stringify(activeVideoPreset.prompts))
  } else {
      store.globalConfig.videoPrompts = []
  }

  if (store.config.variableSystem) {
      store.config.variableSystem.apiPresetId = taskApiPresets.variable
  }
  if (store.config.worldEvolution) {
      store.config.worldEvolution.apiPresetId = taskApiPresets.world
  }
  if (store.globalConfig.memorySystem) {
      store.globalConfig.memorySystem.apiPresetId = taskApiPresets.memory
  }
  store.globalConfig.textOptimizationApiPresetId = taskApiPresets.text_optimization
  store.globalConfig.videoApiPresetId = taskApiPresets.text_to_video

  Object.keys(localTaskRunSettings.value).forEach(taskId => normalizeTaskRunSetting(taskId))
  store.globalConfig.taskRunSettings = JSON.parse(JSON.stringify(localTaskRunSettings.value))


  store.globalConfig.enabledTasks = JSON.parse(JSON.stringify(localEnabledTasks.value))
  // Filter out empty steps
  const cleanOrder = localExecutionOrder.value.filter(step => step.length > 0)
  if (cleanOrder.length === 0) cleanOrder.push(['main']) // Ensure main exists
  
  store.globalConfig.executionOrder = cleanOrder
  
  localConfig.reasoning_effort = normalizeReasoningEffort(localConfig.reasoning_effort)
  localConfig.web_search = normalizeWebSearch(localConfig.web_search)

  ensureProviderUrl('google')
  ensureProviderUrl('deepseek')

  store.globalConfig.mainApi = {
    provider: localConfig.provider,
    stream: localConfig.stream,
    web_search: localConfig.web_search,
    context_size: Number(localConfig.context_size),
    max_tokens: Number(localConfig.max_tokens),
    temperature: Number(localConfig.temperature),
    top_p: Number(localConfig.top_p),
    top_k: Number(localConfig.top_k),
    frequency_penalty: Number(localConfig.frequency_penalty) || 0,
    presence_penalty: Number(localConfig.presence_penalty) || 0,
    reasoning_effort: localConfig.reasoning_effort,
    rateLimitPerMinute: localConfig.rateLimitPerMinute,
    providers: JSON.parse(JSON.stringify(localConfig.providers))
  }

  // 更新当前选中的 API 预设
  if (currentPresetId.value) {
    const presetIndex = store.globalConfig.apiPresets?.findIndex(p => p.id === currentPresetId.value);
    if (presetIndex !== undefined && presetIndex !== -1) {
      store.globalConfig.apiPresets[presetIndex].data = JSON.parse(JSON.stringify(localConfig));
    }
  }

  // 修复：保存 API 配置后，仍保持当前激活的“酒馆预设包”生效
  // 同时，将当前设置的高级参数同步回酒馆预设包，避免参数被旧预设覆盖
  const activePromptPackId = await store.getCurrentPresetPackId()
  store.globalConfig.currentPresetId = activePromptPackId || null

  if (activePromptPackId) {
    try {
      const activePromptPack = await store.getPresetPack(activePromptPackId)
      
      const packParams = activePromptPack?.parameters
      if (packParams) {
        packParams.temperature = Number(localConfig.temperature)
        packParams.top_p = Number(localConfig.top_p)
        packParams.top_k = Number(localConfig.top_k)
        packParams.max_tokens = Number(localConfig.max_tokens)
        packParams.max_context = Number(localConfig.context_size)
        
        await store.savePresetPack(activePromptPack)
      }
      
      store.currentPreset = activePromptPack || null
    } catch (e) {
      console.warn('[ApiSettings] 同步/恢复当前酒馆预设包失败:', e)
    }
  } else {
    store.currentPreset = null
  }

  store.globalConfig.currentApiPresetId = currentPresetId.value
   
  store.globalConfig.storyVideoConfig = JSON.parse(JSON.stringify(localVideoConfig))
  
  await store.saveGlobalData()
  emit('save')
  emit('close')
}
</script>

<style scoped>
.api-settings-screen {
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-glow: rgba(212, 168, 83, 0.4);
  --bg-dark: #0f0f1a;
  --text-primary: #ffffff;
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-dim: rgba(255, 255, 255, 0.4);
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);
  --card-bg: rgba(20, 18, 15, 0.6);

  position: fixed;
  inset: 0;
  background: var(--bg-dark);
  display: flex;
  justify-content: center;
  align-items: flex-start;
  z-index: 200;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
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
  background-repeat: no-repeat;
  filter: blur(8px) brightness(0.4);
  transform: scale(1.1);
  transform-origin: center center;
}

.bg-gradient {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse at 30% 20%, rgba(212, 168, 83, 0.08) 0%, transparent 50%),
    radial-gradient(ellipse at 70% 80%, rgba(138, 100, 200, 0.06) 0%, transparent 50%),
    linear-gradient(180deg, rgba(26, 26, 46, 0.4) 0%, rgba(15, 15, 26, 0.7) 100%);
  pointer-events: none;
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
  max-width: 900px;
  min-height: 90vh;
  min-height: 90dvh;
  display: flex;
  flex-direction: column;
  padding: 20px 20px 10px;
  margin: auto 0;
}

/* 标题 - 紧凑版 */
.header-section {
  text-align: center;
  margin-bottom: 15px;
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

/* 内容容器 */
.settings-container {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 20px;
  flex: 1;
  min-height: 0;
  margin-bottom: 20px;
}

/* 通用卡片样式 */
.settings-card {
  position: relative;
  background: var(--glass-bg);
  border-radius: 12px;
  backdrop-filter: blur(10px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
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

/* 左侧：服务商列表 */
.provider-section {
  padding: 20px;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(212, 168, 83, 0.1);
}

.section-header.with-nav {
  justify-content: space-between;
}

.header-center {
  display: flex;
  align-items: center;
  gap: 10px;
}

.nav-arrow {
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  padding: 5px;
  transition: all 0.2s;
}

.nav-arrow:hover {
  color: var(--gold-primary);
  transform: scale(1.2);
}

/* 模块库样式 (左侧) */
.module-library-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 5px;
}

.library-desc {
  font-size: 12px;
  color: var(--text-dim);
  margin-bottom: 15px;
  text-align: center;
}

.library-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
  overflow-y: auto;
  min-height: 0;
  scrollbar-width: none;
}

.library-list::-webkit-scrollbar {
  display: none;
}

.library-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: rgba(0,0,0,0.2);
  border: 1px solid rgba(255,255,255,0.05);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.library-item:hover {
  transform: translateX(4px);
  background: rgba(255,255,255,0.05);
  border-color: var(--gold-primary);
}

.lib-icon {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(0,0,0,0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}

.lib-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.lib-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}

.lib-desc {
  font-size: 10px;
  color: var(--text-dim);
}

.lib-add {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 1px dashed rgba(255,255,255,0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  color: var(--text-dim);
  transition: all 0.2s;
}

.library-item:hover .lib-add {
  background: var(--gold-primary);
  border-color: var(--gold-primary);
  color: #000;
}

.lib-add.is-remove {
  border-color: #f87171;
  color: #f87171;
}

.lib-add.is-remove:hover {
  background: #f87171;
  color: #fff;
}

.lib-add.disabled {
  opacity: 0.5;
  cursor: not-allowed;
  border-color: transparent;
  background: rgba(255, 255, 255, 0.05);
  color: var(--gold-primary);
}

/* 任务颜色定义 */
.library-item.task-main .lib-icon { color: var(--gold-primary); }
.library-item.task-variable .lib-icon { color: #4ade80; }
.library-item.task-world .lib-icon { color: #60a5fa; }

.library-item.task-opt .lib-icon { color: #f472b6; }
.task-opt {
  background: linear-gradient(135deg, rgba(236, 72, 153, 0.2), rgba(236, 72, 153, 0.1));
  border: 1px solid rgba(236, 72, 153, 0.3);
  color: #f472b6;
}

.library-item.task-video .lib-icon { color: #a78bfa; }
.task-video {
  background: linear-gradient(135deg, rgba(167, 139, 250, 0.2), rgba(167, 139, 250, 0.1));
  border: 1px solid rgba(167, 139, 250, 0.3);
  color: #a78bfa;
}

.library-item.task-memory .lib-icon { color: #facc15; }
.task-memory {
  background: linear-gradient(135deg, rgba(250, 204, 21, 0.2), rgba(250, 204, 21, 0.1));
  border: 1px solid rgba(250, 204, 21, 0.3);
  color: #facc15;
}

.more-tasks-btn {
  background: rgba(255, 255, 255, 0.03);
  border: 1px dashed rgba(255, 255, 255, 0.1);
}
.more-tasks-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.3);
}
.more-tasks-btn .lib-icon {
  color: var(--text-secondary);
}
.lib-arrow {
  font-size: 10px;
  color: var(--text-dim);
  margin-left: auto;
}

.extended-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 5px;
  margin-bottom: 10px;
  border-bottom: 1px solid rgba(255,255,255,0.05);
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 500;
}

.back-btn-small {
  background: transparent;
  border: none;
  color: var(--text-dim);
  padding: 5px;
  cursor: pointer;
  transition: all 0.2s;
}
.back-btn-small:hover {
  color: var(--gold-primary);
  transform: translateX(-2px);
}

/* 右侧编辑器样式 */
.order-editor {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.order-desc-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 15px;
}

.order-desc-right {
  flex: 1;
  font-size: 12px;
  color: var(--text-dim);
  margin-bottom: 0;
  border-left: 2px solid var(--gold-primary);
  padding-left: 10px;
}

.rate-limit-input {
  width: 48px;
  padding: 4px 6px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(0, 0, 0, 0.24);
  color: var(--text-primary);
  text-align: center;
  font-size: 12px;
  transition: all 0.2s;
}

.rate-limit-input:focus {
  outline: none;
  border-color: rgba(212, 168, 83, 0.55);
  box-shadow: 0 0 0 2px rgba(212, 168, 83, 0.12);
}

.rate-limit-input::-webkit-outer-spin-button,
.rate-limit-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.rate-limit-compact {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid rgba(212, 168, 83, 0.22);
  background: rgba(212, 168, 83, 0.05);
  color: var(--gold-primary);
  font-size: 12px;
  flex-shrink: 0;
}

.rate-limit-compact > span:not(.rate-limit-unit) {
  color: var(--gold-primary);
}

.rate-limit-compact .rate-limit-unit {
  font-size: 11px;
  color: var(--text-dim);
}

@media (max-width: 768px) {
  .order-desc-row {
    flex-direction: column;
    align-items: flex-start;
    margin-bottom: 12px;
    gap: 10px;
  }
  
  .rate-limit-compact {
    padding: 2px 6px;
    font-size: 11px;
  }
}

.header-actions {
  margin-left: auto;
  display: flex;
  gap: 8px;
  align-items: center;
}

.small-action-btn {
  background: transparent;
  border: 1px solid rgba(255,255,255,0.1);
  color: var(--text-dim);
  border-radius: 4px;
  padding: 4px 8px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.small-action-btn:hover {
  color: var(--text-primary);
  border-color: var(--text-primary);
}

.step-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.step-controls {
  display: flex;
  gap: 4px;
}

.step-control-btn {
  background: transparent;
  border: none;
  color: var(--text-dim);
  padding: 2px;
  cursor: pointer;
  font-size: 10px;
  opacity: 0.5;
  transition: opacity 0.2s;
}

.step-control-btn:hover:not(:disabled) {
  opacity: 1;
  color: var(--text-primary);
}

.step-control-btn.remove:hover {
  color: #f87171;
}

.step-control-btn:disabled {
  opacity: 0.1;
  cursor: not-allowed;
}

.task-inline-actions {
  margin-left: auto;
  display: flex;
  gap: 4px;
  align-items: center;
}

.task-settings-btn {
  background: transparent;
  border: none;
  color: rgba(255,255,255,0.6);
  padding: 2px;
  cursor: pointer;
  font-size: 10px;
  display: none;
}

.task-remove-btn {
  background: transparent;
  border: none;
  color: rgba(255,255,255,0.5);
  margin-left: 0;
  padding: 2px;
  cursor: pointer;
  font-size: 10px;
  display: none;
}

.task-block:hover .task-settings-btn {
  display: block;
}

.task-block:hover .task-remove-btn {
  display: block;
}

.task-settings-btn:hover {
  color: var(--gold-primary);
}

.task-remove-btn:hover {
  color: #f87171;
}

.execution-flow {
  flex: 1;
  overflow-y: auto;
  padding: 5px;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.execution-step {
  background: rgba(0,0,0,0.2);
  border: 1px dashed rgba(255,255,255,0.1);
  border-radius: 8px;
  padding: 10px;
  transition: all 0.2s;
  position: relative;
}

.execution-step:hover {
  border-color: rgba(212, 168, 83, 0.3);
  background: rgba(212, 168, 83, 0.05);
}

.step-label {
  font-size: 10px;
  color: var(--text-dim);
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.step-container {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-height: 40px;
}

.task-block {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  cursor: grab;
  user-select: none;
  transition: all 0.2s;
  box-shadow: 0 2px 5px rgba(0,0,0,0.2);
  position: relative;
}

.settings-indicator {
  font-size: 10px;
  opacity: 0.6;
}

.task-block:active {
  cursor: grabbing;
  transform: scale(0.95);
}

.task-main {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.2), rgba(212, 168, 83, 0.1));
  border: 1px solid rgba(212, 168, 83, 0.3);
  color: var(--gold-primary);
}

.task-variable {
  background: linear-gradient(135deg, rgba(34, 197, 94, 0.2), rgba(34, 197, 94, 0.1));
  border: 1px solid rgba(34, 197, 94, 0.3);
  color: #4ade80;
}

.task-world {
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(59, 130, 246, 0.1));
  border: 1px solid rgba(59, 130, 246, 0.3);
  color: #60a5fa;
}

.step-placeholder {
  width: 100%;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-dim);
  font-size: 12px;
  border: 1px dashed rgba(255,255,255,0.1);
  border-radius: 6px;
}

.step-actions {
  position: absolute;
  top: 5px;
  right: 5px;
}

.step-btn {
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  padding: 4px;
  font-size: 10px;
  opacity: 0;
  transition: opacity 0.2s;
}

.execution-step:hover .step-btn {
  opacity: 1;
}

.step-btn:hover {
  color: #f87171;
}

.add-step-btn {
  width: 100%;
  padding: 10px;
  background: rgba(212, 168, 83, 0.05);
  border: 1px dashed rgba(255,255,255,0.2);
  border-radius: 8px;
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.add-step-btn:hover {
  background: rgba(212, 168, 83, 0.1);
  border-color: var(--gold-primary);
  color: var(--gold-primary);
}

.section-icon {
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(212, 168, 83, 0.1);
  border-radius: 6px;
  color: var(--gold-primary);
  font-size: 14px;
}

.section-title {
  font-size: 16px;
  color: var(--text-primary);
  font-weight: 500;
}

.provider-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
  flex: 1;
}

.provider-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: rgba(0,0,0,0.2);
  border: 1px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;
  outline: none; /* 移除默认聚焦边框 */
  overflow: hidden; /* 确保子元素不溢出 */
}

.provider-item:hover {
  background: rgba(212, 168, 83, 0.05);
}

.provider-item.active {
  background: linear-gradient(90deg, rgba(212, 168, 83, 0.15), rgba(212, 168, 83, 0.05));
  border-color: rgba(212, 168, 83, 0.3);
  box-shadow: none; /* 防止额外的阴影造成白边 */
}

.provider-icon {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255,255,255,0.05);
  border-radius: 50%;
  font-size: 16px;
  color: var(--text-dim);
  transition: all 0.2s;
}

.provider-item.active .provider-icon {
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1);
}

.provider-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.provider-name {
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 500;
}

.provider-desc {
  color: var(--text-dim);
  font-size: 11px;
}

.check-indicator {
  color: var(--gold-primary);
  font-size: 14px;
}

.active-border {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px; /* 稍微加宽一点 */
  background: var(--gold-primary);
  border-radius: 3px 0 0 3px;
}

/* 右侧：配置区域 */
.config-section-card {
  padding: 20px;
}

.provider-badge {
  margin-left: auto;
  font-size: 12px;
  color: var(--gold-light);
  background: rgba(212, 168, 83, 0.1);
  padding: 4px 10px;
  border-radius: 12px;
  border: 1px solid rgba(212, 168, 83, 0.2);
}

.mobile-provider-select {
  display: none;
  position: relative;
  margin-left: auto;
}

.mobile-view-toggle {
  display: none;
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  color: var(--gold-primary);
  width: 28px;
  height: 28px;
  border-radius: 4px;
  margin-left: 8px;
  cursor: pointer;
  align-items: center;
  justify-content: center;
  font-size: 12px;
}

.mobile-view-toggle:active {
  background: rgba(212, 168, 83, 0.2);
}

.mobile-only {
  display: none;
}

.mobile-provider-select select {
  appearance: none;
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 6px;
  color: var(--gold-primary);
  padding: 6px 24px 6px 12px;
  font-size: 13px;
  font-family: inherit;
  outline: none;
}

.mobile-provider-select i {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--gold-primary);
  font-size: 10px;
  pointer-events: none;
}

.small-input {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(212, 168, 83, 0.2);
  color: var(--gold-primary);
  font-family: 'JetBrains Mono', monospace;
}

.config-scroll-area {
  flex: 1;
  overflow-y: auto;
  padding-right: 10px;
}

.config-group {
  margin-bottom: 20px;
}

.group-title {
  font-size: 13px;
  color: var(--text-dim);
  margin-bottom: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.input-group {
  margin-bottom: 16px;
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

.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.text-input {
  width: 100%;
  background: rgba(0,0,0,0.3);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 6px;
  padding: 10px 12px;
  color: var(--text-primary);
  font-size: 13px;
  transition: all 0.3s;
}

.text-input:focus {
  border-color: var(--gold-primary);
  box-shadow: 0 0 0 2px rgba(212, 168, 83, 0.15);
  outline: none;
  background: rgba(0,0,0,0.5);
}

.input-hint {
  font-size: 11px;
  color: var(--text-dim);
  margin-top: 6px;
}

.with-action .text-input {
  padding-right: 40px;
}

.input-action {
  position: absolute;
  right: 4px;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
}

.input-action:hover { color: var(--gold-primary); }

.divider {
  height: 1px;
  background: rgba(255,255,255,0.05);
  margin: 20px 0;
}

.with-button {
  gap: 10px;
}

.fetch-btn {
  padding: 0 16px;
  height: 38px;
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 6px;
  color: var(--gold-primary);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  transition: all 0.3s;
  white-space: nowrap;
}

.fetch-btn:hover:not(:disabled) {
  background: rgba(212, 168, 83, 0.2);
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.1);
}

.models-list-panel {
  margin-top: 10px;
  background: rgba(0,0,0,0.2);
  border-radius: 6px;
  padding: 10px;
  border: 1px solid rgba(255,255,255,0.05);
}

/* API Preset Styles */
.header-left-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-left-group .group-title {
  margin-bottom: 0;
}

.api-preset-wrapper {
  position: relative;
}

.preset-trigger-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.2);
  border-radius: 4px;
  color: var(--gold-primary);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.preset-trigger-btn:hover {
  background: rgba(212, 168, 83, 0.2);
}

.preset-trigger-btn.active {
  background: rgba(212, 168, 83, 0.25);
  border-color: var(--gold-primary);
}

.library-item.active {
  background: rgba(212, 168, 83, 0.1);
  border-color: var(--gold-primary);
}

.preset-name {
  max-width: 120px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.arrow-icon {
  font-size: 10px;
  opacity: 0.7;
}

.preset-dropdown-menu {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 6px;
  width: 220px;
  background: #14120f;
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.5);
  z-index: 100;
  display: flex;
  flex-direction: column;
}

.preset-menu-header {
  padding: 8px 12px;
  font-size: 11px;
  color: var(--text-dim);
  border-bottom: 1px solid rgba(255,255,255,0.05);
  background: rgba(0,0,0,0.2);
}

.preset-list-container {
  max-height: 200px;
  overflow-y: auto;
}

.empty-preset-tip {
  padding: 15px;
  text-align: center;
  color: var(--text-dim);
  font-size: 12px;
}

.preset-option-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  cursor: pointer;
  transition: background 0.2s;
  border-bottom: 1px solid rgba(255,255,255,0.02);
}

.preset-option-item:last-child {
  border-bottom: none;
}

.preset-option-item:hover {
  background: rgba(255,255,255,0.05);
}

.preset-option-item.active {
  background: rgba(212, 168, 83, 0.1);
}

.preset-option-name {
  font-size: 13px;
  color: var(--text-secondary);
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-right: 8px;
}

.preset-option-item.active .preset-option-name {
  color: var(--gold-primary);
}

.preset-delete-btn {
  background: transparent;
  border: none;
  color: var(--text-dim);
  padding: 4px;
  border-radius: 4px;
  cursor: pointer;
  opacity: 0;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.preset-option-item:hover .preset-delete-btn {
  opacity: 1;
}

.preset-delete-btn:hover {
  color: #f87171;
  background: rgba(248, 113, 113, 0.1);
}

.preset-menu-footer {
  padding: 8px;
  border-top: 1px solid rgba(255,255,255,0.05);
  background: rgba(0,0,0,0.2);
}

.add-preset-full-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px;
  background: rgba(212, 168, 83, 0.1);
  border: 1px dashed rgba(212, 168, 83, 0.3);
  border-radius: 4px;
  color: var(--gold-primary);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.add-preset-full-btn:hover {
  background: rgba(212, 168, 83, 0.2);
}

.fixed-backdrop {
  position: fixed;
  inset: 0;
  z-index: 99;
  cursor: default;
}

.models-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.model-tag {
  padding: 4px 10px;
  font-size: 12px;
  color: var(--text-secondary);
  background: rgba(255,255,255,0.05);
  border: 1px solid transparent;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.model-tag:hover {
  background: rgba(212, 168, 83, 0.1);
  color: var(--gold-primary);
}

.model-tag.selected {
  background: rgba(212, 168, 83, 0.2);
  border-color: var(--gold-primary);
  color: var(--gold-primary);
}

.group-header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.header-right-toggles {
  display: flex;
  align-items: center;
  gap: 12px;
}

.toggle-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
}

.toggle-label {
  font-size: 12px;
  color: var(--text-secondary);
}

.toggle-btn {
  width: 36px;
  height: 20px;
  background: rgba(255,255,255,0.1);
  border-radius: 10px;
  position: relative;
  cursor: pointer;
  border: none;
  transition: all 0.3s;
}

.toggle-btn.active {
  background: var(--gold-primary);
}

.toggle-thumb {
  width: 16px;
  height: 16px;
  background: #fff;
  border-radius: 50%;
  position: absolute;
  top: 2px;
  left: 2px;
  transition: all 0.3s;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

.toggle-btn.active .toggle-thumb {
  left: 18px;
}

.params-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
}

.provider-param-note {
  margin-top: 10px;
  font-size: 12px;
  color: var(--text-dim);
}

.param-info {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 6px;
}

.param-val {
  color: var(--gold-primary);
  font-weight: bold;
}

.gold-slider {
  width: 100%;
  accent-color: var(--gold-primary);
  height: 4px;
  background: rgba(255,255,255,0.1);
  border-radius: 2px;
}

.test-connection-bar {
  margin-top: 10px;
  padding-top: 15px;
  border-top: 1px solid rgba(255,255,255,0.05);
  display: flex;
  align-items: center;
  gap: 15px;
}

.test-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 6px;
  color: var(--text-secondary);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
}

.test-btn:hover:not(:disabled) {
  background: rgba(255,255,255,0.1);
  color: var(--text-primary);
}

.test-btn.success {
  color: #4ade80;
  border-color: #4ade80;
  background: rgba(74, 222, 128, 0.1);
}

.test-btn.error {
  color: #f87171;
  border-color: #f87171;
  background: rgba(248, 113, 113, 0.1);
}

.test-msg {
  font-size: 12px;
}
.test-msg.success { color: #4ade80; }
.test-msg.error { color: #f87171; }

/* 底部按钮 - 极简文字风格 */
.action-bar {
  margin-top: 30px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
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
  text-shadow: 0 0 10px rgba(255,255,255,0.3);
}

.back-btn:hover {
  transform: translateX(-5px);
}

.next-btn {
  color: var(--gold-primary);
  font-weight: 500;
}

.next-btn:hover {
  color: var(--gold-light);
  text-shadow: 0 0 10px var(--gold-glow);
  transform: translateX(5px);
}

/* 响应式 */
@media (max-width: 768px) {
  .settings-container {
    grid-template-columns: 1fr;
    display: flex;
    flex-direction: column;
  }

  /* 移动端始终显示任务卡片的设置和删除按钮 */
  .task-settings-btn,
  .task-remove-btn {
    display: flex !important;
  }


  /* 移动端隐藏左侧面板 */
  .provider-section {
    display: none;
  }

  /* 移动端显示下拉框 */
  .mobile-provider-select {
    display: block;
  }
  
  .desktop-only {
    display: none;
  }

  .mobile-only {
    display: flex;
  }

  .provider-grid {
    flex-direction: row;
    overflow-x: auto;
  }

  .provider-item {
    min-width: 140px;
  }

  .params-grid {
    grid-template-columns: 1fr;
  }

  .header-right-toggles {
    flex-direction: column;
    align-items: flex-end;
  }

  .mobile-task-library {
    margin-bottom: 15px;
    background: rgba(0,0,0,0.2);
    padding: 10px;
    border-radius: 8px;
    border: 1px dashed rgba(255,255,255,0.1);
  }

  .mobile-lib-label {
    font-size: 11px;
    color: var(--text-dim);
    margin-bottom: 8px;
  }

  .mobile-lib-grid {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    padding-bottom: 5px;
  }

  .mobile-lib-item {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    border-radius: 4px;
    border: 1px solid rgba(255,255,255,0.1);
    background: rgba(255,255,255,0.05);
    color: var(--text-secondary);
    font-size: 12px;
    white-space: nowrap;
    cursor: pointer;
  }

  .mobile-lib-item.task-main { border-color: rgba(212, 168, 83, 0.3); color: var(--gold-primary); }
  .mobile-lib-item.task-variable { border-color: rgba(74, 222, 128, 0.3); color: #4ade80; }
  .mobile-lib-item.task-world { border-color: rgba(96, 165, 250, 0.3); color: #60a5fa; }
  .mobile-lib-item.task-opt { border-color: rgba(236, 72, 153, 0.3); color: #f472b6; }
  .mobile-lib-item.task-video { border-color: rgba(167, 139, 250, 0.3); color: #a78bfa; }

  .small-plus {
    font-size: 10px;
    opacity: 0.7;
    margin-left: 2px;
  }

  .mobile-lib-settings-btn {
    margin-left: 4px;
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: rgba(255,255,255,0.1);
  }
}

.area-input {
  resize: vertical;
  min-height: 100px;
}

.empty-settings {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: var(--text-dim);
  gap: 10px;
}
.empty-settings i {
  font-size: 32px;
  opacity: 0.5;
}

/* Prompt List Styles */
.prompt-entries-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.prompt-entry-item {
  background: rgba(0,0,0,0.2);
  border-radius: 6px;
  padding: 8px;
  border: 1px solid rgba(255,255,255,0.05);
  transition: all 0.2s;
}

.prompt-entry-item:hover {
  background: rgba(0,0,0,0.3);
  border-color: rgba(255,255,255,0.1);
}

.prompt-entry-item.collapsed .entry-header {
  padding-bottom: 0;
}

.entry-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 8px;
}

.entry-drag-handle {
  color: var(--text-dim);
  cursor: grab;
  padding: 4px;
}

.entry-title-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
}

.entry-icon {
  font-size: 12px;
  transition: color 0.2s ease, filter 0.2s ease;
}

.entry-icon.is-blue {
  color: #58a6ff;
  filter: drop-shadow(0 0 6px rgba(88, 166, 255, 0.35));
}

.entry-icon.is-green {
  color: #7CFC6B;
  filter: drop-shadow(0 0 6px rgba(124, 252, 107, 0.35));
}

.entry-name-input {
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 500;
  width: 100%;
}

.entry-name-input:focus {
  outline: none;
  border-bottom: 1px solid var(--gold-primary);
}

.entry-trigger-panel {
  padding: 12px 0;
  border-bottom: 1px dashed rgba(255,255,255,0.05);
  margin-bottom: 12px;
  display: grid;
  gap: 12px;
}

.entry-trigger-field {
  display: grid;
  gap: 6px;
}

.entry-trigger-label {
  color: var(--text-secondary);
  font-size: 12px;
}

.entry-trigger-select {
  width: 100%;
}

.entry-trigger-keywords {
  min-height: 78px;
}

.entry-content-area {
  padding: 0;
  border-top: 1px dashed rgba(255,255,255,0.05);
}

.prompt-textarea {
  font-family: 'Consolas', monospace;
  font-size: 12px;
  line-height: 1.5;
  background: rgba(0,0,0,0.2);
  border: none;
  width: 100%;
  display: block;
  padding: 10px;
  min-height: 100px;
  resize: vertical;
}

.entry-controls {
  display: flex;
  gap: 4px;
}

.icon-btn {
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  padding: 5px;
  font-size: 12px;
  transition: all 0.2s;
}
.icon-btn:hover:not(:disabled) {
  color: var(--gold-primary);
  background: rgba(255,255,255,0.1);
  border-radius: 4px;
}
.icon-btn:disabled {
  opacity: 0.2;
  cursor: not-allowed;
}

.delete-btn:hover {
  color: #f87171;
  background: rgba(248, 113, 113, 0.1);
}

/* Switch Styles */
.switch {
  position: relative;
  display: inline-block;
  width: 32px;
  height: 18px;
}
.switch input {
  opacity: 0;
  width: 0;
  height: 0;
}
.slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255,255,255,0.2);
  transition: .4s;
  border-radius: 18px;
}
.slider:before {
  position: absolute;
  content: "";
  height: 14px;
  width: 14px;
  left: 2px;
  bottom: 2px;
  background-color: white;
  transition: .4s;
  border-radius: 50%;
}
input:checked + .slider {
  background-color: #4ade80;
}
input:checked + .slider:before {
  transform: translateX(14px);
}

.list-actions {
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
}
.add-btn, .restore-btn {
  padding: 6px 12px;
  font-size: 12px;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 4px;
  color: var(--text-secondary);
  cursor: pointer;
}
.add-btn:hover { background: rgba(74, 222, 128, 0.1); color: #4ade80; border-color: #4ade80; }
.restore-btn:hover { background: rgba(255, 255, 255, 0.1); color: var(--text-primary); }

.variables-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 300;
}
.variables-modal {
  background: #1a1a1a;
  border: 1px solid var(--gold-primary);
  border-radius: 8px;
  width: 400px;
  max-width: 90%;
  box-shadow: 0 4px 20px rgba(0,0,0,0.5);
}
.modal-header {
  padding: 10px 15px;
  border-bottom: 1px solid rgba(255,255,255,0.1);
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: var(--gold-primary);
  font-weight: bold;
}
.close-modal-btn {
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
}
.close-modal-btn:hover { color: #fff; }
.modal-content {
  padding: 15px;
  max-height: 400px;
  overflow-y: auto;
}
.var-section h5 {
  color: var(--text-secondary);
  margin-bottom: 10px;
  font-size: 12px;
}
.var-item {
  display: flex;
  justify-content: space-between;
  padding: 6px;
  border-bottom: 1px solid rgba(255,255,255,0.05);
  font-size: 12px;
}
.var-item span {
  color: #ccc;
  font-size: 11px;
  opacity: 0.9;
}
.var-item code {
  background: rgba(255,255,255,0.1);
  padding: 2px 4px;
  border-radius: 4px;
  color: #4ade80;
  font-family: monospace;
}
.empty-list-tip {
  text-align: center;
  padding: 20px;
  color: var(--text-dim);
  font-size: 12px;
  border: 1px dashed rgba(255,255,255,0.1);
  border-radius: 6px;
}

.preset-manager-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(0,0,0,0.2);
  padding: 10px;
  border-radius: 6px;
  border: 1px solid rgba(255,255,255,0.05);
  margin-bottom: 15px;
}

.preset-select-wrapper {
  flex: 1;
  margin-right: 10px;
}

.full-width {
  width: 100%;
}

.dark-select {
  background: rgba(0,0,0,0.3);
  border: 1px solid rgba(255,255,255,0.1);
  color: var(--text-primary);
  padding: 6px 10px;
  border-radius: 4px;
  outline: none;
  font-size: 13px;
  width: 100%;
}
.dark-select:focus {
  border-color: var(--gold-primary);
}

.preset-actions {
  display: flex;
  gap: 5px;
}

/* Preset Manager Styles from VariableSettings */
.preset-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 20px;
}

.preset-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  transition: all 0.2s;
}

.preset-item:hover {
  background: rgba(212, 168, 83, 0.05);
  border-color: rgba(212, 168, 83, 0.2);
}

.preset-item.active {
  border-color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.05);
  box-shadow: inset 0 0 10px rgba(212, 168, 83, 0.1);
}

.preset-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

.preset-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
  cursor: text;
}

.preset-count {
  font-size: 11px;
  color: var(--text-dim);
}

.icon-action-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid rgba(255,255,255,0.1);
  background: transparent;
  color: var(--text-dim);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.icon-action-btn:hover {
  border-color: var(--gold-primary);
  color: var(--gold-primary);
}

.check-btn.active {
  background: var(--gold-primary);
  color: #000;
  border-color: var(--gold-primary);
}

.preset-list-view, .entry-edit-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.variables-list-container {
  flex: 1;
  overflow-y: auto;
  padding: 10px;
  min-height: 0;
}

.divider-v {
  width: 1px;
  height: 20px;
  background: rgba(255,255,255,0.1);
  margin: 0 5px;
}

.text-btn {
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
  transition: color 0.2s;
}

.text-btn:hover {
  color: var(--text-primary);
}

.var-input {
  background: rgba(0,0,0,0.2);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 4px;
  padding: 6px;
  color: var(--text-primary);
  font-size: 13px;
  transition: all 0.2s;
}

.var-input:focus {
  border-color: var(--gold-primary);
  outline: none;
}

.section-title-input {
  background: transparent;
  border: none;
  border-bottom: 1px solid transparent;
  color: var(--text-primary);
  font-size: 16px;
  font-weight: 500;
  width: 200px;
  transition: all 0.2s;
}

.section-title-input:focus {
  outline: none;
  border-bottom-color: var(--gold-primary);
  background: rgba(255, 255, 255, 0.05);
}

.floating-settings-btn {
  position: absolute;
  bottom: 20px;
  right: 20px;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--gold-primary);
  color: #000;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0,0,0,0.5);
  transition: all 0.2s;
  z-index: 10;
}
.floating-settings-btn:hover {
  transform: scale(1.1);
  box-shadow: 0 0 15px var(--gold-glow);
}

.config-select-wrapper {
  position: relative;
  width: 100%;
}

.config-select-wrapper select {
  width: 100%;
  appearance: none;
  background: rgba(0,0,0,0.3);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 6px;
  color: var(--text-primary);
  padding: 10px 30px 10px 12px;
  font-size: 13px;
  font-family: inherit;
  outline: none;
  transition: all 0.3s;
  cursor: pointer;
}

.config-select-wrapper select:focus {
  border-color: var(--gold-primary);
  box-shadow: 0 0 0 2px rgba(212, 168, 83, 0.15);
  background: rgba(0,0,0,0.5);
}

.config-select-wrapper i {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--gold-primary);
  font-size: 10px;
  pointer-events: none;
}

/* Autofill Fix */
input:-webkit-autofill,
input:-webkit-autofill:hover, 
input:-webkit-autofill:focus, 
input:-webkit-autofill:active {
    -webkit-box-shadow: 0 0 0 30px #14120f inset !important;
    -webkit-text-fill-color: var(--text-primary) !important;
    transition: background-color 5000s ease-in-out 0s;
}
</style>