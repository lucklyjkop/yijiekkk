<template>
  <Transition name="settings">
    <div v-if="visible" class="preset-settings-screen">
      <!-- 背景层 -->
      <div class="background-layer">
        <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
        <div class="bg-gradient"></div>
        <div class="bg-overlay"></div>
      </div>

      <div class="main-content">
        <!-- 标题区域 -->
        <div class="header-section">
          <div class="header-icon">
            <i class="fas fa-sliders-h"></i>
          </div>
          <h2 class="page-title">预设设置</h2>
          <p class="page-subtitle">PRESET SETTINGS</p>
          <div class="title-decoration">
            <span class="deco-line"></span>
            <span class="deco-diamond"></span>
            <span class="deco-line"></span>
          </div>
        </div>

        <!-- 设置面板 -->
        <div class="settings-card">
          <div class="card-border"></div>
          <div class="card-frame">
            <div class="frame-corner corner-tl"></div>
            <div class="frame-corner corner-tr"></div>
            <div class="frame-corner corner-bl"></div>
            <div class="frame-corner corner-br"></div>
          </div>

          <div class="panel-content">
            <Transition name="fade-slide" mode="out-in">
              <!-- 详情视图 -->
              <div v-if="selectedPack" class="detail-view" key="detail">
                <div class="detail-header">
                  <button 
                    class="icon-btn back-icon-btn" 
                    @click="saveAndBack"
                    @mouseenter="soundManager.playHover()"
                    title="保存并返回"
                  >
                    <i class="fas fa-arrow-left"></i>
                  </button>
                  <button
                    v-if="isBuiltinPack(selectedPack)"
                    class="builtin-badge detail-builtin-badge"
                    @click="restoreBuiltinPack(selectedPack)"
                    @mouseenter="soundManager.playHover()"
                    title="恢复默认"
                  >
                    内置
                  </button>
                  <div class="detail-title-group">
                    <input 
                      v-model="selectedPack.name" 
                      class="pack-title-input" 
                      placeholder="预设名称"
                      @change="markDirty"
                    />
                    <div class="detail-meta">
                      <span>{{ selectedPack.prompts ? selectedPack.prompts.length : 0 }} 个提示词</span>
                      <span class="divider">•</span>
                      <button class="text-btn" @click="savePackData">保存修改</button>
                    </div>
                  </div>
                  
                  <!-- 选项卡切换 -->
                  <div class="tab-switcher">
                    <button
                      class="tab-btn"
                      :class="{ active: activeTab === 'prompts' }"
                      @click="activeTab = 'prompts'"
                    >
                      提示词
                    </button>
                    <button
                      class="tab-btn"
                      :class="{ active: activeTab === 'regex' }"
                      @click="activeTab = 'regex'"
                    >
                      正则
                    </button>
                  </div>
                </div>

                <div class="detail-scroll-area">
                  <!-- 提示词列表 -->
                  <div v-if="activeTab === 'prompts'" class="prompts-list">
                    <div class="list-actions">
                       <button 
                        class="btn primary small"
                        @click="addPrompt"
                        @mouseenter="soundManager.playHover()"
                      >
                        <i class="fas fa-plus"></i> 新建提示词
                      </button>
                    </div>
                    
                    <div 
                      v-for="(prompt, idx) in selectedPack.prompts" 
                      :key="idx" 
                      class="entry-item"
                      :class="{ expanded: prompt.expanded, dragging: draggedIndex === idx }"
                      draggable="true"
                      @dragstart="onDragStart(idx, $event)"
                      @dragend="onDragEnd"
                      @dragover.prevent
                      @dragenter.prevent
                      @drop="onDrop(idx)"
                    >
                      <!-- 条目头部 -->
                      <div class="entry-header" @click="toggleEntry(prompt)" @mouseenter="soundManager.playHover()">
                        <div class="header-left">
                          <!-- 拖拽把手 -->
                          <div class="drag-handle" title="按住拖拽排序">
                            <i class="fas fa-grip-vertical"></i>
                          </div>
                          
                          <div class="status-indicator" :class="{ active: prompt.enabled !== false }" title="启用状态">
                            <div class="status-dot"></div>
                          </div>
                          <input 
                            v-model="prompt.name" 
                            class="entry-name-input" 
                            placeholder="未命名提示词" 
                            @click.stop
                            @change="markDirty"
                          />
                          <div class="tag-preview" v-if="!prompt.expanded">
                            <span class="mini-tag purple" v-if="isSpecialEntry(prompt)">{{ getSpecialEntryName(prompt) }}</span>
                            <template v-else>
                              <span class="mini-tag role-tag">{{ prompt.role || 'system' }}</span>

                            </template>
                          </div>
                        </div>
                        <div class="header-right">
                          <!-- 快捷开关 -->
                          <div class="usage-switch small-switch" @click.stop>
                            <button 
                              class="toggle-btn small"
                              :class="{ active: prompt.enabled !== false }"
                              @click="togglePromptEnabled(prompt)"
                              @mouseenter="soundManager.playHover()"
                              title="启用/禁用"
                            >
                              <span class="toggle-thumb"></span>
                            </button>
                          </div>

                          <button class="icon-btn delete-entry" @click.stop="deletePrompt(idx)" title="删除条目">
                            <i class="fas fa-trash-alt"></i>
                          </button>
                          <i class="fas fa-chevron-down expand-icon"></i>
                        </div>
                      </div>
                      
                      <!-- 条目内容 (编辑区域) -->
                      <Transition name="expand">
                        <div class="entry-body" v-show="prompt.expanded">
                          <div class="form-row">
                            <div class="form-group quarter">
                              <div class="group-label">角色 (Role)</div>
                              <select v-model="prompt.role" class="dark-select" @change="markDirty">
                                <option value="system">System</option>
                                <option value="user">User</option>
                                <option value="assistant">Assistant</option>
                              </select>
                            </div>

                             <div class="form-group quarter">
                              <div class="group-label">启用</div>
                              <div class="checkbox-wrapper">
                                <input type="checkbox" :checked="prompt.enabled !== false" @change="(e) => { prompt.enabled = e.target.checked; markDirty() }">
                                <span>启用</span>
                              </div>
                            </div>
                          </div>

                          <!-- 内容 -->
                          <div class="form-group content-group">
                            <div class="group-label">
                              内容 (Content) 
                              <span v-if="!isSpecialEntry(prompt)">- 支持宏 {{'{' + '{user}' + '}'}}, {{'{' + '{char}' + '}'}}</span>
                            </div>
                            
                            <!-- 特殊条目提示与调试 -->
                            <div v-if="isSpecialEntry(prompt)" class="special-entry-group">
                              <div class="special-entry-notice">
                                <i class="fas fa-lock"></i>
                                <span>此条目内容将从{{ getSourceDescription(prompt) }}动态获取，无法在此编辑。</span>
                              </div>
                              <div class="debug-actions">
                                <button class="btn small debug-btn" @click="debugSpecialEntry(prompt)">
                                  <i class="fas fa-bug"></i> 调试
                                </button>
                              </div>
                            </div>
                            
                            <!-- 调试日志显示 -->
                            <div v-if="prompt.debugInfo" class="debug-console">
                              <div class="debug-header">
                                <span>调试日志</span>
                                <button class="close-debug" @click="prompt.debugInfo = null"><i class="fas fa-times"></i></button>
                              </div>
                              <div class="debug-content">{{ prompt.debugInfo }}</div>
                            </div>

                            <textarea 
                              v-model="prompt.content" 
                              class="dark-input content-textarea"
                              :class="{ 'disabled-textarea': isSpecialEntry(prompt) }"
                              :placeholder="isSpecialEntry(prompt) ? '（内容由系统自动生成）' : '输入提示词内容...'"
                              :disabled="isSpecialEntry(prompt)"
                              @change="markDirty"
                            ></textarea>
                          </div>
                        </div>
                      </Transition>
                    </div>
                  </div>

                  <!-- 正则设置 -->
                  <div v-else-if="activeTab === 'regex'" class="regex-panel">
                    <div class="list-actions">
                      <div class="left-actions">
                        <button 
                          class="btn small"
                          @click="triggerRegexImport"
                          @mouseenter="soundManager.playHover()"
                        >
                          <i class="fas fa-file-import"></i> 导入正则
                        </button>
                        <button 
                          class="btn small"
                          @click="exportRegex"
                          @mouseenter="soundManager.playHover()"
                        >
                          <i class="fas fa-file-export"></i> 导出正则
                        </button>
                        <input 
                          type="file" 
                          ref="regexFileInput" 
                          accept=".json" 
                          style="display: none" 
                          @change="handleRegexImport"
                        />
                      </div>
                       <button 
                        class="btn primary small"
                        @click="addRegex"
                        @mouseenter="soundManager.playHover()"
                      >
                        <i class="fas fa-plus"></i> 新建正则
                      </button>
                    </div>

                    <div 
                      v-for="(regex, idx) in selectedPack.regex_scripts" 
                      :key="idx" 
                      class="entry-item"
                      :class="{ expanded: regex.expanded }"
                    >
                      <div class="entry-header" @click="toggleEntry(regex)" @mouseenter="soundManager.playHover()">
                        <div class="header-left">
                          <div class="status-indicator" :class="{ active: !regex.disabled }" title="启用/禁用">
                            <div class="status-dot"></div>
                          </div>
                          <input 
                            v-model="regex.scriptName" 
                            class="entry-name-input" 
                            placeholder="未命名正则" 
                            @click.stop
                            @change="markDirty"
                          />
                          <div class="tag-preview" v-if="!regex.expanded">
                            <span class="mini-tag blue">/{{ regex.findRegex ? regex.findRegex.substr(1, 10) + '...' : '' }}/</span>
                          </div>
                        </div>
                        <div class="header-right">
                          <!-- 独立开关 -->
                          <div class="usage-switch small-switch" @click.stop>
                            <button 
                              class="toggle-btn small"
                              :class="{ active: !regex.disabled }"
                              @click="toggleRegexEnabled(regex)"
                              @mouseenter="soundManager.playHover()"
                            >
                              <span class="toggle-thumb"></span>
                            </button>
                          </div>

                          <button class="icon-btn debug-entry" @click.stop="openDebug(regex)" title="调试正则">
                            <i class="fas fa-bug"></i>
                          </button>
                          <button class="icon-btn delete-entry" @click.stop="deleteRegex(idx)" title="删除正则">
                            <i class="fas fa-trash-alt"></i>
                          </button>
                          <i class="fas fa-chevron-down expand-icon"></i>
                        </div>
                      </div>

                      <Transition name="expand">
                        <div class="entry-body" v-show="regex.expanded">
                          <div class="form-group">
                            <div class="group-label">正则名称 (Script Name)</div>
                            <input type="text" v-model="regex.scriptName" class="dark-input" @change="markDirty">
                          </div>
                          <div class="form-group">
                            <div class="group-label">匹配规则 (Regex) - 如 /User:/g</div>
                            <input type="text" v-model="regex.findRegex" class="dark-input code-font" @change="markDirty">
                          </div>
                          <div class="form-group">
                            <div class="group-label">替换内容 (Replace String)</div>
                            <textarea 
                              v-model="regex.replaceString" 
                              class="dark-input content-textarea code-font"
                              placeholder="替换为..."
                              rows="3"
                              @change="markDirty"
                            ></textarea>
                          </div>
                          <div class="form-row">
                            <div class="form-group quarter">
                              <div class="group-label">位置 (Placement)</div>
                              <div class="checkbox-group">
                                <label class="checkbox-wrapper">
                                  <input type="checkbox" :checked="regex.placement.includes(1)" @change="(e) => updatePlacement(regex, 1, e.target.checked)">
                                  <span>1 (用户输入)</span>
                                </label>
                                <label class="checkbox-wrapper">
                                  <input type="checkbox" :checked="regex.placement.includes(2)" @change="(e) => updatePlacement(regex, 2, e.target.checked)">
                                  <span>2 (AI 输出)</span>
                                </label>
                                <label class="checkbox-wrapper">
                                  <input type="checkbox" :checked="regex.placement.includes(3)" @change="(e) => updatePlacement(regex, 3, e.target.checked)">
                                  <span>3 (Slash 命令)</span>
                                </label>
                              </div>
                            </div>
                            <div class="form-group quarter">
                              <div class="group-label">选项</div>
                              <div class="checkbox-group">
                                <label class="checkbox-wrapper">
                                  <input type="checkbox" :checked="!regex.disabled" @change="(e) => { regex.disabled = !e.target.checked; markDirty() }">
                                  <span>启用</span>
                                </label>
                                <label class="checkbox-wrapper">
                                  <input type="checkbox" v-model="regex.markdownOnly" @change="markDirty">
                                  <span>仅 Markdown</span>
                                </label>
                                <label class="checkbox-wrapper">
                                  <input type="checkbox" v-model="regex.promptOnly" @change="markDirty">
                                  <span>仅 Prompt</span>
                                </label>
                                <label class="checkbox-wrapper">
                                  <input type="checkbox" v-model="regex.runOnEdit" @change="markDirty">
                                  <span>编辑时运行</span>
                                </label>
                              </div>
                            </div>
                          </div>
                          <div class="form-row">
                            <div class="form-group quarter">
                                <div class="group-label">最小深度 (Min Depth)</div>
                                <input type="number" v-model.number="regex.minDepth" class="dark-input" placeholder="无限制" @change="markDirty">
                            </div>
                            <div class="form-group quarter">
                                <div class="group-label">最大深度 (Max Depth)</div>
                                <input type="number" v-model.number="regex.maxDepth" class="dark-input" placeholder="无限制" @change="markDirty">
                            </div>
                          </div>
                        </div>
                      </Transition>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 列表视图 -->
              <div v-else class="list-view" key="list">
                <!-- 顶部操作栏 -->
                <div class="top-actions">
                  <div class="action-group">
                    <!-- 预设模式：导入/导出/新建预设 -->
                    <template v-if="activeMode === 'preset'">
                      <div class="file-input-wrapper">
                        <button
                          class="btn primary icon-only"
                          @click="triggerFileInput"
                          @mouseenter="soundManager.playHover()"
                          title="导入酒馆预设"
                        >
                          <i class="fas fa-file-import"></i>
                        </button>
                        <input
                          type="file"
                          ref="fileInput"
                          accept=".json"
                          style="display: none"
                          @change="handleFileImport"
                        />
                      </div>
                      <button
                        class="btn light icon-only"
                        @click="exportAllPacks"
                        @mouseenter="soundManager.playHover()"
                        title="导出全部预设"
                      >
                        <i class="fas fa-file-export"></i>
                      </button>
                      <button
                        class="btn light icon-only"
                        @click="createNewPack"
                        @mouseenter="soundManager.playHover()"
                        title="新建预设"
                      >
                        <i class="fas fa-plus"></i>
                      </button>
                    </template>

                    <!-- 全局正则模式：导入/导出/新建正则 -->
                    <template v-else>
                      <div class="file-input-wrapper">
                        <button
                          class="btn primary icon-only"
                          @click="triggerGlobalRegexImport"
                          @mouseenter="soundManager.playHover()"
                          title="导入全局正则"
                        >
                          <i class="fas fa-file-import"></i>
                        </button>
                        <input
                          type="file"
                          ref="globalRegexFileInput"
                          accept=".json"
                          style="display: none"
                          @change="handleGlobalRegexImport"
                        />
                      </div>
                      <button
                        class="btn light icon-only"
                        @click="exportGlobalRegex"
                        @mouseenter="soundManager.playHover()"
                        title="导出全局正则"
                      >
                        <i class="fas fa-file-export"></i>
                      </button>
                      <button
                        class="btn light icon-only"
                        @click="addGlobalRegex"
                        @mouseenter="soundManager.playHover()"
                        title="新建全局正则"
                      >
                        <i class="fas fa-plus"></i>
                      </button>
                    </template>
                  </div>

                  <!-- 预设/全局正则 模式切换图标 -->
                  <div class="mode-select-group">
                    <button
                      class="mode-btn"
                      :class="{ active: activeMode === 'preset' }"
                      @click="switchActiveMode('preset')"
                      @mouseenter="soundManager.playHover()"
                      title="预设设置"
                    >
                      <i class="fas fa-sliders-h"></i>
                    </button>
                    <button
                      class="mode-btn"
                      :class="{ active: activeMode === 'global' }"
                      @click="switchActiveMode('global')"
                      @mouseenter="soundManager.playHover()"
                      title="全局正则（始终生效）"
                    >
                      <i class="fas fa-code"></i>
                    </button>
                  </div>
                </div>

                <!-- 预设列表 -->
                <div v-if="activeMode === 'preset'" class="pack-list-container">
                  <div class="pack-list">
                    <div
                      v-for="pack in packs"
                      :key="pack.id"
                      class="pack-item"
                      :class="{ active: currentPackId === pack.id }"
                      @click="viewDetails(pack)"
                      @mouseenter="soundManager.playHover()"
                    >
                      <div class="item-glow"></div>
                      <button
                        v-if="isBuiltinPack(pack)"
                        class="builtin-badge"
                        @click.stop="restoreBuiltinPack(pack)"
                        @mouseenter="soundManager.playHover()"
                        title="恢复默认"
                      >
                        内置
                      </button>
                      <div class="pack-icon">
                        <i class="fas fa-sliders-h"></i>
                      </div>
                      <div class="pack-info">
                        <div class="pack-name">{{ pack.name }}</div>
                        <div class="pack-meta">
                          <span class="meta-tag">
                            <i class="fas fa-list-ul"></i> {{ pack.prompts ? pack.prompts.length : 0 }} 提示词
                          </span>
                          <span class="meta-tag">
                            <i class="far fa-clock"></i> {{ formatDate(pack.updatedAt) }}
                          </span>
                        </div>
                      </div>
                      <div class="pack-actions" @click.stop>
                        <!-- 开关按钮 -->
                        <div class="usage-switch">
                          <span class="switch-label" v-if="currentPackId === pack.id">使用中</span>
                          <button
                            class="toggle-btn"
                            :class="{ active: currentPackId === pack.id }"
                            @click="togglePack(pack.id)"
                            @mouseenter="soundManager.playHover()"
                          >
                            <span class="toggle-thumb"></span>
                          </button>
                        </div>

                        <button
                          class="icon-btn export"
                          @click="exportPack(pack)"
                          @mouseenter="soundManager.playHover()"
                          title="导出"
                        >
                          <i class="fas fa-file-export"></i>
                        </button>
                        
                        <button
                          class="icon-btn delete"
                          :class="{ disabled: isBuiltinPack(pack) }"
                          :disabled="isBuiltinPack(pack)"
                          @click="deletePack(pack.id)"
                          @mouseenter="soundManager.playHover()"
                          title="删除"
                        >
                          <i class="fas fa-trash-alt"></i>
                        </button>
                      </div>
                    </div>

                    <!-- 空状态 -->
                    <div v-if="packs.length === 0" class="empty-state">
                      <div class="empty-icon">
                        <i class="fas fa-file-code"></i>
                      </div>
                      <p>暂无预设</p>
                      <span class="sub-text">请导入酒馆预设 JSON 文件以配置生成参数</span>
                    </div>
                  </div>
                </div>

                <!-- 全局正则列表 -->
                <div v-else class="pack-list-container">
                  <div class="global-regex-banner">
                    <i class="fas fa-globe"></i>
                    <span>全局正则不依赖任何预设，无论切换至哪个预设都始终生效</span>
                  </div>
                  <div class="regex-panel global-regex-panel">
                    <div
                      v-for="(regex, idx) in globalRegexScripts"
                      :key="regex.id || idx"
                      class="entry-item"
                      :class="{ expanded: regex.expanded }"
                    >
                      <div class="entry-header" @click="toggleEntry(regex)" @mouseenter="soundManager.playHover()">
                        <div class="header-left">
                          <div class="status-indicator" :class="{ active: !regex.disabled }" title="启用/禁用">
                            <div class="status-dot"></div>
                          </div>
                          <input
                            v-model="regex.scriptName"
                            class="entry-name-input"
                            placeholder="未命名正则"
                            @click.stop
                            @change="markGlobalRegexDirty"
                          />
                          <div class="tag-preview" v-if="!regex.expanded">
                            <span class="mini-tag blue">/{{ regex.findRegex ? regex.findRegex.substr(1, 10) + '...' : '' }}/</span>
                          </div>
                        </div>
                        <div class="header-right">
                          <div class="usage-switch small-switch" @click.stop>
                            <button
                              class="toggle-btn small"
                              :class="{ active: !regex.disabled }"
                              @click="toggleGlobalRegexEnabled(regex)"
                              @mouseenter="soundManager.playHover()"
                              title="启用/禁用"
                            >
                              <span class="toggle-thumb"></span>
                            </button>
                          </div>

                          <button class="icon-btn debug-entry" @click.stop="openDebug(regex)" title="调试正则">
                            <i class="fas fa-bug"></i>
                          </button>
                          <button class="icon-btn delete-entry" @click.stop="deleteGlobalRegex(idx)" title="删除正则">
                            <i class="fas fa-trash-alt"></i>
                          </button>
                          <i class="fas fa-chevron-down expand-icon"></i>
                        </div>
                      </div>

                      <Transition name="expand">
                        <div class="entry-body" v-show="regex.expanded">
                          <div class="form-group">
                            <div class="group-label">正则名称 (Script Name)</div>
                            <input type="text" v-model="regex.scriptName" class="dark-input" @change="markGlobalRegexDirty">
                          </div>
                          <div class="form-group">
                            <div class="group-label">匹配规则 (Regex) - 如 /User:/g</div>
                            <input type="text" v-model="regex.findRegex" class="dark-input code-font" @change="markGlobalRegexDirty">
                          </div>
                          <div class="form-group">
                            <div class="group-label">替换内容 (Replace)</div>
                            <textarea
                              v-model="regex.replaceString"
                              class="dark-input content-textarea code-font"
                              rows="3"
                              @change="markGlobalRegexDirty"
                            ></textarea>
                          </div>
                          <div class="form-row">
                            <div class="form-group quarter">
                              <div class="group-label">作用位置 (Placement)</div>
                              <div class="checkbox-group">
                                <label class="checkbox-wrapper">
                                  <input type="checkbox" :checked="regex.placement.includes(1)" @change="(e) => updateGlobalRegexPlacement(regex, 1, e.target.checked)">
                                  <span>1 (用户输入)</span>
                                </label>
                                <label class="checkbox-wrapper">
                                  <input type="checkbox" :checked="regex.placement.includes(2)" @change="(e) => updateGlobalRegexPlacement(regex, 2, e.target.checked)">
                                  <span>2 (AI 输出)</span>
                                </label>
                                <label class="checkbox-wrapper">
                                  <input type="checkbox" :checked="regex.placement.includes(3)" @change="(e) => updateGlobalRegexPlacement(regex, 3, e.target.checked)">
                                  <span>3 (Slash 命令)</span>
                                </label>
                              </div>
                            </div>
                            <div class="form-group quarter">
                              <div class="group-label">运行选项 (Run Options)</div>
                              <div class="checkbox-group">
                                <label class="checkbox-wrapper">
                                  <input type="checkbox" :checked="!regex.disabled" @change="(e) => { regex.disabled = !e.target.checked; markGlobalRegexDirty() }">
                                  <span>启用</span>
                                </label>
                                <label class="checkbox-wrapper">
                                  <input type="checkbox" v-model="regex.markdownOnly" @change="markGlobalRegexDirty">
                                  <span>仅 Markdown</span>
                                </label>
                                <label class="checkbox-wrapper">
                                  <input type="checkbox" v-model="regex.promptOnly" @change="markGlobalRegexDirty">
                                  <span>仅 Prompt</span>
                                </label>
                                <label class="checkbox-wrapper">
                                  <input type="checkbox" v-model="regex.runOnEdit" @change="markGlobalRegexDirty">
                                  <span>编辑时运行</span>
                                </label>
                              </div>
                            </div>
                          </div>
                          <div class="form-row">
                            <div class="form-group quarter">
                              <div class="group-label">最小深度 (Min Depth)</div>
                              <input type="number" v-model.number="regex.minDepth" class="dark-input" placeholder="无限制" @change="markGlobalRegexDirty">
                            </div>
                            <div class="form-group quarter">
                              <div class="group-label">最大深度 (Max Depth)</div>
                              <input type="number" v-model.number="regex.maxDepth" class="dark-input" placeholder="无限制" @change="markGlobalRegexDirty">
                            </div>
                          </div>
                        </div>
                      </Transition>
                    </div>

                    <!-- 空状态 -->
                    <div v-if="globalRegexScripts.length === 0" class="empty-state">
                      <div class="empty-icon">
                        <i class="fas fa-globe"></i>
                      </div>
                      <p>暂无全局正则</p>
                      <span class="sub-text">点击右上角 + 新建，或导入一个正则脚本 JSON</span>
                    </div>
                  </div>
                </div>
              </div>
            </Transition>
          </div>

          <!-- 面板底部装饰 -->
          <div class="panel-footer">
            <span class="footer-hint">
              <i class="fas fa-mouse-pointer"></i>
              {{ selectedPack ? '修改内容会自动暂存，点击返回以保存' : '点击列表项查看详情，点击开关启用' }}
            </span>
          </div>
        </div>

        <!-- 底部操作栏 -->
        <div class="bottom-action-bar">
          <button class="action-btn back-btn" @click="handleClose" @mouseenter="soundManager.playHover()">
            <i class="fas fa-arrow-left"></i>
            <span>返回</span>
          </button>
        </div>

        <!-- 调试弹窗 -->
        <Transition name="fade">
          <div v-if="showDebug" class="debug-overlay">
            <div class="debug-panel">
              <div class="debug-header">
                <div class="debug-title">
                  <i class="fas fa-bug"></i>
                  <span>调试脚本: {{ debugScript?.scriptName }}</span>
                </div>
                <button class="close-btn" @click="closeDebug">
                  <i class="fas fa-times"></i>
                </button>
              </div>
              
              <div class="debug-content">
                <div class="debug-info">
                  <span class="info-label">当前正则:</span>
                  <code class="regex-code">{{ debugScript?.findRegex }}</code>
                  <span class="info-arrow"><i class="fas fa-arrow-right"></i></span>
                  <span class="info-label">替换为:</span>
                  <code class="regex-code replacement">"{{ debugScript?.replaceString }}"</code>
                </div>

                <div class="test-area">
                  <div class="test-box">
                    <label>测试输入 (Input)</label>
                    <textarea 
                      v-model="debugInput" 
                      placeholder="在此输入要测试的文本..."
                    ></textarea>
                  </div>
                  <div class="test-arrow">
                    <i class="fas fa-chevron-right"></i>
                  </div>
                  <div class="test-box">
                    <div class="box-header">
                      <label>测试结果 (Result)</label>
                      <div class="mode-switch">
                        <button :class="{ active: debugMode === 'preview' }" @click="debugMode = 'preview'">预览</button>
                        <button :class="{ active: debugMode === 'code' }" @click="debugMode = 'code'">源码</button>
                      </div>
                    </div>
                    <div v-if="debugMode === 'code'" class="result-view">{{ debugResult }}</div>
                    <div v-else class="result-view preview-mode">{{ debugResultHtml }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Transition>

      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import { processRegexScripts } from '../utils/prompt-utils'
import { useDialog } from '../composables/useDialog'
import { useMemorySystem } from '../composables/useMemorySystem'
import { createJsonExportBlob, exportFile } from '../utils/export-file'
import startBg from '../assets/start_bg.jpg'
import {
  createBuiltinPresetPacks,
  getBuiltinPresetPackFactory,
  getBuiltinPresetPackVersion,
  isBuiltinPack,
  normalizeBuiltinThinkingStripRegexScripts,
  sortBuiltinFirst
} from '../utils/builtin-packs'

const props = defineProps({
  visible: Boolean
})

const emit = defineEmits(['close'])

const store = useAppStore()
const dialog = useDialog()
const memorySystem = useMemorySystem()
const fileInput = ref(null)
const regexFileInput = ref(null)
const globalRegexFileInput = ref(null)
const packs = ref([])
const currentPackId = ref(null)
const selectedPack = ref(null)
const isDirty = ref(false)
const activeTab = ref('prompts') // prompts | regex
const activeMode = ref('preset') // preset | global —— 列表视图下的“预设/全局正则”切换
const globalRegexScripts = ref([]) // 本地编辑副本
const globalRegexDirty = ref(false)
const draggedIndex = ref(null)

// 调试相关
const showDebug = ref(false)
const debugScript = ref(null)
const debugInput = ref('这是一段测试文本，包含 AI 和 <think>思维链</think>。')
const debugMode = ref('preview') // preview | code
const debugResult = computed(() => {
  if (!debugScript.value) return ''
  // 构造临时脚本对象，强制启用且跳过位置检查
  // 注意：Preset 中的字段是 findRegex 和 replaceString，而 processRegexScripts 需要 regex 和 replacement
  const tempScript = {
      ...debugScript.value,
      regex: debugScript.value.findRegex,
      replacement: debugScript.value.replaceString,
      disabled: false,
      placement: [1, 2, 3], // 匹配所有位置，确保调试时不被跳过
      markdownOnly: false,
      promptOnly: false,
      minDepth: null,
      maxDepth: null,
  }
  // 传 undefined 作为 placement，跳过 placement 检查（走 Markdown 渲染路径）
  return processRegexScripts(debugInput.value, [tempScript], undefined)
})
const debugResultHtml = computed(() => debugResult.value)

// 特殊条目定义
const specialEntries = {
  'charDescription': { name: 'Char Description', source: '角色卡片' },
  'charPersonality': { name: 'Char Personality', source: '角色卡片' },
  'scenario': { name: 'Scenario', source: '角色卡片' },
  'personaDescription': { name: 'Persona Description', source: '用户设置' },
  'worldInfoBefore': { name: 'World Info (↑Char)', source: '世界设定' },
  'worldInfoAfter': { name: 'World Info (↓Char)', source: '世界设定' },
  'chatHistory': { name: 'Chat History', source: '聊天记录' },
  'dialogueExamples': { name: 'Chat Examples', source: '角色卡片' },
  // 兼容旧版
  'chat_history': { name: 'Chat History', source: '聊天记录' },
  'example_messages': { name: 'Chat Examples', source: '角色卡片' },
  'char_description': { name: 'Char Description', source: '角色卡片' },
  'char_personality': { name: 'Char Personality', source: '角色卡片' },
  'world_info_before': { name: 'World Info (↑Char)', source: '世界设定' },
  'world_info_after': { name: 'World Info (↓Char)', source: '世界设定' }
}

function isSpecialEntry(prompt) {
  return !!specialEntries[prompt.identifier] || prompt.name === 'Chat History'
}

function getSpecialEntryName(prompt) {
  if (prompt.name === 'Chat History') return 'Chat History'
  return specialEntries[prompt.identifier]?.name || prompt.identifier
}

function getSourceDescription(prompt) {
  if (prompt.name === 'Chat History') return '聊天记录'
  return specialEntries[prompt.identifier]?.source || '外部来源'
}

function getAgentState() {
  return {
    activePanelId: activeTab.value === 'regex' ? 'settings.preset.regex' : 'settings.preset.prompts',
    activePanelLabel: activeTab.value === 'regex' ? '预设 Regex 页' : '预设设置',
    activeTab: activeTab.value,
    currentPackId: currentPackId.value || '',
    currentPackName: selectedPack.value?.name || '',
    groups: [
      {
        label: '预设页签',
        items: [
          { name: '提示词', description: '预设注入条目与顺序管理' },
          { name: 'Regex', description: '预设脚本与正则规则' }
        ]
      }
    ]
  }
}

function switchTabForAgent(tab = 'prompts') {
  const text = String(tab || '').trim().toLowerCase()
  activeTab.value = ['regex', 'script', '脚本', '正则'].includes(text) ? 'regex' : 'prompts'
  return `已切换到${activeTab.value === 'regex' ? '预设 Regex 页' : '预设设置'}。`
}

defineExpose({
  getAgentState,
  switchTabForAgent
})

async function debugSpecialEntry(prompt) {
  const logs = []
  const log = (msg, type = 'info') => {
    logs.push(`[${type.toUpperCase()}] ${msg}`)
  }

  log('开始调试条目配置...')
  log(`Name: "${prompt.name}"`)
  log(`Identifier: "${prompt.identifier}"`)
  log(`Role: ${prompt.role}`)
  log(`Enabled: ${prompt.enabled}`)

  // 1. 检查 Chat History 识别逻辑
  const isChatHistoryName = prompt.name && prompt.name.toLowerCase() === 'chat history'
  const isChatHistoryId = prompt.identifier === 'chatHistory' || prompt.identifier === 'chat_history'
  
  if (isChatHistoryId || isChatHistoryName) {
    log('✅ 识别为 Chat History 容器', 'success')
    if (isChatHistoryId) log(`- 匹配规则: Identifier 匹配 (${prompt.identifier})`)
    if (isChatHistoryName) log(`- 匹配规则: Name 匹配 (${prompt.name})`)
    
    log('注意：Chat History 条目作为消息插入的锚点。', 'info')
    log('如果此条目启用 (Enabled=true)，聊天记录将插入在此处。', 'info')
    log('如果未启用或未找到，系统将强制追加到 Prompt 末尾。', 'info')

    // 尝试从 Store 中获取实际的 Chat History 预览
    try {
      const runtimeVar = store.gameGlobalVars.find(v => v.name === 'runtimeState')
      if (runtimeVar && runtimeVar.value && runtimeVar.value.storyHistory) {
        let history = runtimeVar.value.storyHistory
        // 新记忆链预览：显示近场原文窗口，而不是旧摘要压缩结果
        history = memorySystem.buildRecentHistoryWindow(history)

        const compiledPreview = await memorySystem.compileNarrativePromptContextAdvanced({}, {
          includedRecentTurns: history.length
        })
        if (compiledPreview?.compiledText) {
          const previewText = compiledPreview.compiledText
          log(`[编译上下文预览] ${previewText.substring(0, 120)}${previewText.length > 120 ? '...' : ''}`, 'info')
        }
        
        if (history.length > 0) {
          log(`当前检测到 ${history.length} 条聊天记录:`, 'success')
          // 显示最后几条
          const lastMsg = history[history.length - 1]
          const role = lastMsg.role || 'unknown'
          const content = lastMsg.content || ''
          log(`[最后一条] ${role}: ${content.substring(0, 50)}${content.length > 50 ? '...' : ''}`, 'info')
        } else {
          log('⚠️ 当前聊天记录为空', 'warning')
        }
      } else {
        log('⚠️ 未在全局状态中找到 runtimeState.storyHistory，可能尚未开始游戏或保存', 'warning')
      }
    } catch (e) {
      log('读取聊天记录失败: ' + e.message, 'error')
    }

  } else if (specialEntries[prompt.identifier]) {
    log(`✅ 识别为特殊条目: ${specialEntries[prompt.identifier].name}`, 'success')
    
    // 尝试获取上下文预览
    try {
      const context = await store.getPromptContext()
      let previewContent = ''
      
      if (prompt.identifier === 'charDescription') previewContent = context.characterCard?.description
      else if (prompt.identifier === 'charPersonality') previewContent = context.characterCard?.personality
      else if (prompt.identifier === 'scenario') previewContent = context.characterCard?.scenario
      else if (prompt.identifier === 'personaDescription') previewContent = context.userPersona
      else if (prompt.identifier === 'worldInfoBefore') previewContent = '[World Info Before Block]'
      else if (prompt.identifier === 'worldInfoAfter') previewContent = '[World Info After Block]'
      
      if (previewContent) {
        log('提取内容预览:', 'success')
        log(previewContent.substring(0, 100) + (previewContent.length > 100 ? '...' : ''), 'info')
      } else {
        log('当前上下文为空或无数据', 'info')
      }
    } catch (e) {
      log('获取上下文失败: ' + e.message, 'error')
    }
  } else {
    log('⚠️ 未识别为任何特殊条目，将作为普通文本处理', 'error')
    log('这可能是导致插入位置错误的原因。请检查 Identifier 设置。', 'error')
  }

  prompt.debugInfo = logs.join('\n')
}

// 将预设参数应用到主API设置的高级参数中
async function applyPresetParamsToMainApi(parameters) {
  if (!parameters) return
  
  const mainApi = store.globalConfig.mainApi || {}
  
  // 映射预设参数到主API设置
  if (parameters.temperature !== undefined) mainApi.temperature = parameters.temperature
  if (parameters.top_p !== undefined) mainApi.top_p = parameters.top_p
  if (parameters.top_k !== undefined) mainApi.top_k = parameters.top_k
  if (parameters.max_tokens !== undefined) mainApi.max_tokens = parameters.max_tokens
  if (parameters.max_context !== undefined) mainApi.context_size = parameters.max_context
  
  store.globalConfig.mainApi = mainApi
  await store.saveGlobalData()
  console.log('[PresetSettings] 已将预设参数应用到主API高级参数:', parameters)
}

// 监听可见性变化，刷新列表
watch(() => props.visible, async (newVal) => {
  if (newVal) {
    await loadPacks()
    selectedPack.value = null // 重置详情视图
    isDirty.value = false
    activeTab.value = 'prompts'
    activeMode.value = 'preset'
    loadGlobalRegexScripts()
  } else {
    // 关闭时持久化全局正则
    await persistGlobalRegexIfDirty()
  }
})

function loadGlobalRegexScripts() {
  const raw = Array.isArray(store.globalConfig?.globalRegexScripts)
    ? store.globalConfig.globalRegexScripts
    : []
  globalRegexScripts.value = JSON.parse(JSON.stringify(raw)).map((s, i) => normalizeGlobalRegexScript(s, i))
  globalRegexDirty.value = false
}

function normalizeGlobalRegexScript(script = {}, index = 0) {
  const placement = Array.isArray(script.placement)
    ? script.placement.map(v => Number(v)).filter(v => Number.isFinite(v))
    : [2]
  const findRegex = script.findRegex ?? script.regex ?? ''
  const replaceString = script.replaceString ?? script.replacement ?? ''
  return {
    ...script,
    id: script.id || store.generateId(),
    scriptName: script.scriptName || `Regex ${index + 1}`,
    findRegex: findRegex == null ? '' : String(findRegex),
    replaceString: replaceString == null ? '' : String(replaceString),
    trimStrings: Array.isArray(script.trimStrings) ? script.trimStrings : [],
    placement: placement.length > 0 ? [...new Set(placement)] : [2],
    disabled: script.disabled === true,
    markdownOnly: script.markdownOnly === true,
    promptOnly: script.promptOnly === true,
    runOnEdit: script.runOnEdit === true,
    substituteRegex: Number.isFinite(Number(script.substituteRegex)) ? Number(script.substituteRegex) : 0,
    minDepth: script.minDepth ?? null,
    maxDepth: script.maxDepth ?? null,
    expanded: false
  }
}

function markGlobalRegexDirty() {
  globalRegexDirty.value = true
}

async function persistGlobalRegexIfDirty() {
  if (!globalRegexDirty.value) return
  const cleanList = globalRegexScripts.value.map(s => {
    const { expanded, ...rest } = s
    return rest
  })
  store.globalConfig.globalRegexScripts = cleanList
  try {
    await store.saveGlobalData()
  } catch (e) {
    console.error('保存全局正则失败:', e)
  }
  globalRegexDirty.value = false
}

async function switchActiveMode(mode) {
  if (activeMode.value === mode) return
  soundManager.playClick()
  // 切换前持久化当前全局正则
  if (activeMode.value === 'global') {
    await persistGlobalRegexIfDirty()
  }
  activeMode.value = mode
}

function addGlobalRegex() {
  soundManager.playClick()
  globalRegexScripts.value.push({
    id: store.generateId(),
    scriptName: '新全局正则',
    findRegex: '',
    replaceString: '',
    placement: [2],
    disabled: false,
    markdownOnly: false,
    promptOnly: false,
    runOnEdit: false,
    minDepth: null,
    maxDepth: null,
    trimStrings: [],
    substituteRegex: 0,
    expanded: true
  })
  markGlobalRegexDirty()
}

async function deleteGlobalRegex(index) {
  soundManager.playClick()
  const confirmed = await dialog.confirm('确定要删除这个全局正则吗？')
  if (confirmed) {
    globalRegexScripts.value.splice(index, 1)
    markGlobalRegexDirty()
    await persistGlobalRegexIfDirty()
  }
}

function toggleGlobalRegexEnabled(regex) {
  soundManager.playClick()
  regex.disabled = !regex.disabled
  markGlobalRegexDirty()
  // 启停切换是关键状态，立即落库
  persistGlobalRegexIfDirty()
}

function updateGlobalRegexPlacement(regex, value, checked) {
  if (checked) {
    if (!regex.placement.includes(value)) regex.placement.push(value)
  } else {
    const idx = regex.placement.indexOf(value)
    if (idx > -1) regex.placement.splice(idx, 1)
  }
  markGlobalRegexDirty()
}

function triggerGlobalRegexImport() {
  soundManager.playClick()
  globalRegexFileInput.value?.click()
}

async function handleGlobalRegexImport(event) {
  const file = event.target.files[0]
  if (!file) return
  try {
    const text = await file.text()
    const json = JSON.parse(text)
    const scripts = Array.isArray(json) ? json : [json]
    const validScripts = scripts.filter(s => s.scriptName || s.findRegex || s.regex)
    if (validScripts.length > 0) {
      validScripts.forEach((s, i) => {
        globalRegexScripts.value.push(normalizeGlobalRegexScript(s, globalRegexScripts.value.length + i))
      })
      markGlobalRegexDirty()
      await persistGlobalRegexIfDirty()
      soundManager.playSuccess()
      await dialog.alert(`成功导入 ${validScripts.length} 个全局正则脚本`)
    } else {
      throw new Error('未找到有效的正则脚本')
    }
  } catch (err) {
    console.error(err)
    soundManager.playError()
    await dialog.alert('导入失败：' + err.message)
  } finally {
    event.target.value = ''
  }
}

async function exportGlobalRegex() {
  soundManager.playClick()
  if (!globalRegexScripts.value.length) {
    dialog.alert('当前没有可导出的全局正则脚本')
    return
  }
  const cleanScripts = globalRegexScripts.value.map(s => {
    const { expanded, ...rest } = s
    return rest
  })
  await exportFile(createJsonExportBlob(cleanScripts), `全局正则_${new Date().toISOString().slice(0, 10)}.json`, { title: 'Export global regex' })
  soundManager.playSuccess()
}

async function loadPacks() {
  const loadedPacks = await store.getPresetPacks()
  let didSaveBuiltinPack = false
  for (const defaultBuiltinPack of createBuiltinPresetPacks()) {
    const builtinPack = loadedPacks.find(pack => String(pack?.id || '') === String(defaultBuiltinPack.id || ''))
    if (!builtinPack) {
      await store.savePresetPack(defaultBuiltinPack, { syncDlcSource: false })
      didSaveBuiltinPack = true
      continue
    }

    const latestBuiltinVersion = getBuiltinPresetPackVersion(builtinPack.id) || defaultBuiltinPack.builtinVersion
    if (
      !isBuiltinPack(builtinPack) ||
      String(builtinPack?.builtinVersion || '') !== String(latestBuiltinVersion || '')
    ) {
      await store.savePresetPack(defaultBuiltinPack, { syncDlcSource: false })
      didSaveBuiltinPack = true
      continue
    }

    const isUserModifiedBuiltin = builtinPack?.builtinUserModified === true
    const migratedBuiltinPack = {
      ...builtinPack,
      builtin: true,
      builtinLabel: '内置',
      builtinKind: 'preset',
      builtinVersion: latestBuiltinVersion,
      builtinUserModified: isUserModifiedBuiltin,
      regex_scripts: isUserModifiedBuiltin
        ? (Array.isArray(builtinPack?.regex_scripts) ? builtinPack.regex_scripts : [])
        : normalizeBuiltinThinkingStripRegexScripts(builtinPack?.regex_scripts || [])
    }
    const needsBuiltinMetadataSave = !isBuiltinPack(builtinPack) ||
      migratedBuiltinPack.builtinUserModified !== builtinPack?.builtinUserModified ||
      migratedBuiltinPack.builtinVersion !== builtinPack?.builtinVersion ||
      (
        !isUserModifiedBuiltin &&
        JSON.stringify(migratedBuiltinPack.regex_scripts || []) !== JSON.stringify(builtinPack?.regex_scripts || [])
    )
    if (needsBuiltinMetadataSave) {
      await store.savePresetPack(migratedBuiltinPack, { syncDlcSource: false })
      didSaveBuiltinPack = true
    }
  }
  packs.value = sortBuiltinFirst(didSaveBuiltinPack ? await store.getPresetPacks() : loadedPacks)
  currentPackId.value = await store.getCurrentPresetPackId()
}

async function handleClose() {
  soundManager.playClick()
  if (isDirty.value && selectedPack.value) {
    await savePackData() // 关闭前尝试保存
  }
  await persistGlobalRegexIfDirty()
  emit('close')
}

function triggerFileInput() {
  soundManager.playClick()
  fileInput.value.click()
}

function createNewPack() {
  soundManager.playClick()
  selectedPack.value = {
    id: store.generateId(),
    name: '新预设',
    parameters: {
      temperature: 1,
      frequency_penalty: 0,
      presence_penalty: 0,
      top_p: 1,
      top_k: 0,
      top_a: 1,
      min_p: 0,
      repetition_penalty: 1,
      max_tokens: 4000,
      max_context: 8192
    },
    prompts: [
      {
        name: 'Chat History',
        identifier: 'chatHistory',
        role: 'system',
        content: '',
        injection_position: 0,
        injection_depth: 0,
        enabled: true,
        expanded: false
      }
    ],
    regex_scripts: [],
    createdAt: Date.now()
  }
  activeTab.value = 'prompts'
  isDirty.value = true
}

function triggerRegexImport() {
  soundManager.playClick()
  regexFileInput.value.click()
}

async function handleFileImport(event) {
  const file = event.target.files[0]
  if (!file) return

  try {
    const text = await file.text()
    const json = JSON.parse(text)
    
    // 解析酒馆格式
    const pack = parseTavernPreset(json, file.name.replace('.json', ''))
    
    if (pack) {
      await store.savePresetPack(pack)
      // 导入后将预设的生成参数应用到主API的高级参数中
      if (pack.parameters) {
        await applyPresetParamsToMainApi(pack.parameters)
      }
      await loadPacks()
      soundManager.playSuccess()
      await dialog.alert(`成功导入预设：${pack.name}（生成参数已同步至主API高级参数）`)
    } else {
      throw new Error('无法识别的文件格式')
    }
  } catch (err) {
    console.error(err)
    soundManager.playError()
    await dialog.alert('导入失败：' + err.message)
  } finally {
    event.target.value = '' // 重置 input
  }
}

function parseTavernPreset(json, defaultName) {
  console.log('[Preset Parser] 开始解析预设:', defaultName)
  console.log('[Preset Parser] prompts 数量:', json.prompts?.length)
  console.log('[Preset Parser] prompt_order 存在:', !!json.prompt_order)
  
  // 基本校验,至少应该有 parameters 或 prompts
  if (!json.prompts && typeof json.temperature === 'undefined') {
    return null
  }

  const parameters = {
    temperature: json.temperature ?? 1,
    frequency_penalty: json.frequency_penalty ?? 0,
    presence_penalty: json.presence_penalty ?? 0,
    top_p: json.top_p ?? 1,
    top_k: json.top_k ?? 0,
    top_a: json.top_a ?? 1,
    min_p: json.min_p ?? 0,
    repetition_penalty: json.repetition_penalty ?? 1,
    max_tokens: json.openai_max_tokens ?? json.max_tokens ?? 4000,
    max_context: json.openai_max_context ?? json.context_length ?? 8192,
  }

  // 构建原始 prompts 字典 (按 identifier 索引)
  const promptsDict = {}
  if (Array.isArray(json.prompts)) {
    json.prompts.forEach(p => {
      const id = p.identifier || (p.name === 'Chat History' ? 'chatHistory' : null)
      if (id) {
        promptsDict[id] = {
          name: p.name || 'Unnamed',
          role: p.role || 'system',
          content: p.content || '',
          identifier: id,
          injection_position: p.injection_position || 0,
          injection_depth: p.injection_depth || 0,
          enabled: p.enabled !== false,
          expanded: false
        }
      }
    })
  }
  
  console.log('[Preset Parser] 构建 prompts 字典,共', Object.keys(promptsDict).length, '个条目')

  // 处理排序配置：不依赖固定键名（如 prompt_order），而是全局查找 character_id: 100001 对应的 order
  let prompts = []
  let promptOrderConfig = null

  const findOrderConfigByCharacterId = (source, targetCharacterId = 100001) => {
    const queue = [source]
    let fallbackConfig = null

    while (queue.length > 0) {
      const current = queue.shift()
      if (!current || typeof current !== 'object') continue

      if (Array.isArray(current)) {
        current.forEach(item => queue.push(item))
        continue
      }

      const hasValidOrderArray = Array.isArray(current.order) && current.order.some(item =>
        item && typeof item === 'object' && typeof item.identifier === 'string'
      )

      if (hasValidOrderArray) {
        if (!fallbackConfig) fallbackConfig = current

        if (current.character_id === targetCharacterId || current.character_id === String(targetCharacterId)) {
          return current
        }
      }

      Object.values(current).forEach(value => {
        if (value && typeof value === 'object') {
          queue.push(value)
        }
      })
    }

    return fallbackConfig
  }

  promptOrderConfig = findOrderConfigByCharacterId(json, 100001)

  if (promptOrderConfig) {
    if (promptOrderConfig.character_id === 100001 || promptOrderConfig.character_id === '100001') {
      console.log('[Preset Parser] 使用 character_id: 100001 的排序配置')
    } else {
      console.warn('[Preset Parser] 未找到 character_id: 100001，已回退到其他 order 配置, character_id:', promptOrderConfig.character_id)
    }
  }
  
  if (promptOrderConfig && Array.isArray(promptOrderConfig.order)) {
    console.log('[Preset Parser] 应用 prompt_order 排序,共', promptOrderConfig.order.length, '个定义')
    
    // 严格按照 prompt_order 中的顺序构建 prompts 数组
    promptOrderConfig.order.forEach((orderItem, index) => {
      const identifier = orderItem.identifier
      const enabledInOrder = orderItem.enabled !== false
      
      // 只添加在 prompt_order 中明确定义的条目
      if (promptsDict[identifier]) {
        const prompt = {
          ...promptsDict[identifier],
          // 使用 prompt_order 中的 enabled 状态(这是关键!)
          enabled: enabledInOrder
        }
        prompts.push(prompt)
        console.log(`[Preset Parser] [${index}] ${identifier}: "${prompt.name}" (enabled: ${enabledInOrder})`)
      } else {
        console.warn(`[Preset Parser] ⚠️ prompt_order[${index}] identifier "${identifier}" 在 prompts 中未找到,已跳过`)
      }
    })
    
    console.log('[Preset Parser] ✅ 排序完成,最终显示', prompts.length, '个条目')
  } else {
    // 如果没有 prompt_order,使用原始顺序(兼容旧格式)
    console.log('[Preset Parser] 未找到有效的 prompt_order,使用原始顺序')
    prompts = Array.isArray(json.prompts) ? json.prompts.map(p => ({
      name: p.name || 'Unnamed',
      role: p.role || 'system',
      content: p.content || '',
      identifier: p.identifier || (p.name === 'Chat History' ? 'chatHistory' : ''),
      injection_position: p.injection_position || 0,
      injection_depth: p.injection_depth || 0,
      enabled: p.enabled !== false,
      expanded: false
    })) : []
  }


  // 强制检查是否存在 Chat History 条目，如果不存在则添加
  const hasChatHistory = prompts.some(p => 
    p.identifier === 'chatHistory' || 
    p.identifier === 'chat_history' || 
    p.name === 'Chat History'
  );

  if (!hasChatHistory) {
    // 默认添加到最后
    prompts.push({
      name: 'Chat History',
      identifier: 'chatHistory',
      role: 'system', // 这里的 role 其实不重要，因为它是占位符
      content: '',
      injection_position: 0,
      injection_depth: 0,
      enabled: true,
      expanded: false
    });
  }

  // 解析正则（兼容两种 SillyTavern 路径）
  const normalizeRegexScript = (script = {}, index = 0) => {
    const normalizedPlacement = Array.isArray(script.placement)
      ? script.placement
          .map(v => Number(v))
          .filter(v => Number.isFinite(v))
      : [2]

    const placement = normalizedPlacement.length > 0
      ? [...new Set(normalizedPlacement)]
      : [2]

    const findRegex = script.findRegex ?? script.regex ?? ''
    const replaceString = script.replaceString ?? script.replacement ?? ''

    return {
      ...script,
      id: script.id || store.generateId(),
      scriptName: script.scriptName || `Regex ${index + 1}`,
      findRegex: findRegex == null ? '' : String(findRegex),
      replaceString: replaceString == null ? '' : String(replaceString),
      trimStrings: Array.isArray(script.trimStrings) ? script.trimStrings : [],
      placement,
      disabled: script.disabled === true,
      markdownOnly: script.markdownOnly === true,
      promptOnly: script.promptOnly === true,
      runOnEdit: script.runOnEdit === true,
      substituteRegex: Number.isFinite(Number(script.substituteRegex)) ? Number(script.substituteRegex) : 0,
      minDepth: script.minDepth ?? null,
      maxDepth: script.maxDepth ?? null,
      expanded: false
    }
  }

  const regexSourceV1 = json?.extensions?.SPreset?.RegexBinding?.regexes
  const regexSourceV2 = json?.extensions?.regex_scripts
  const rawRegexScripts = (Array.isArray(regexSourceV1) && regexSourceV1.length > 0)
    ? regexSourceV1
    : (Array.isArray(regexSourceV2) ? regexSourceV2 : [])

  const regex_scripts = rawRegexScripts.map((script, index) => normalizeRegexScript(script, index))

  return {
    id: store.generateId(),
    name: defaultName,
    parameters,
    prompts,
    regex_scripts,
    originalData: json
  }
}

function viewDetails(pack) {
  soundManager.playClick()
  selectedPack.value = JSON.parse(JSON.stringify(pack))
  isDirty.value = false
  activeTab.value = 'prompts'
}

async function saveAndBack() {
  soundManager.playClick()
  await savePackData()
  selectedPack.value = null
  await loadPacks()
}

async function savePackData() {
  if (!selectedPack.value) return
  
  const packToSave = JSON.parse(JSON.stringify(selectedPack.value))
  if (isBuiltinPack(packToSave)) {
    packToSave.builtin = true
    packToSave.builtinLabel = '内置'
    packToSave.builtinKind = 'preset'
    packToSave.builtinVersion = packToSave.builtinVersion || getBuiltinPresetPackVersion(packToSave.id)
    packToSave.builtinUserModified = true
  }
  // 清理 UI 状态
  if (packToSave.prompts) {
    packToSave.prompts.forEach(p => delete p.expanded)
  }
  if (packToSave.regex_scripts) {
    packToSave.regex_scripts.forEach(r => delete r.expanded)
  }
  
  await store.savePresetPack(packToSave)
  isDirty.value = false
  soundManager.playConfirm()
}

async function restoreBuiltinPack(pack) {
  if (!isBuiltinPack(pack)) return
  soundManager.playClick()
  const confirmed = await dialog.confirm('确定要将这个内置预设恢复为默认内容吗？当前修改会被覆盖。')
  if (!confirmed) return

  const createRestoredPack = getBuiltinPresetPackFactory(pack.id)
  if (!createRestoredPack) return
  const restoredPack = createRestoredPack()
  await store.savePresetPack(restoredPack, { syncDlcSource: false })
  if (selectedPack.value && String(selectedPack.value.id || '') === String(restoredPack.id || '')) {
    selectedPack.value = JSON.parse(JSON.stringify(restoredPack))
    activeTab.value = 'prompts'
    isDirty.value = false
  }
  if (currentPackId.value === restoredPack.id) {
    store.currentPreset = JSON.parse(JSON.stringify(restoredPack))
  }
  await loadPacks()
  soundManager.playSuccess()
}

function toggleEntry(prompt) {
  soundManager.playClick()
  prompt.expanded = !prompt.expanded
}

function markDirty() {
  isDirty.value = true
}

function addPrompt() {
  soundManager.playClick()
  if (!selectedPack.value.prompts) selectedPack.value.prompts = []
  selectedPack.value.prompts.push({
    name: '新提示词',
    role: 'system',
    content: '',
    injection_position: 0,
    injection_depth: 0,
    enabled: true,
    expanded: true
  })
  markDirty()
}

async function deletePrompt(index) {
  soundManager.playClick()
  const confirmed = await dialog.confirm('确定要删除这个提示词吗？')
  if (confirmed) {
    selectedPack.value.prompts.splice(index, 1)
    markDirty()
  }
}

function addRegex() {
  soundManager.playClick()
  if (!selectedPack.value.regex_scripts) selectedPack.value.regex_scripts = []
  selectedPack.value.regex_scripts.push({
    scriptName: '新正则',
    findRegex: '',
    replaceString: '',
    placement: [2],
    disabled: false,
    markdownOnly: false,
    promptOnly: false,
    runOnEdit: false,
    minDepth: null,
    maxDepth: null,
    expanded: true
  })
  markDirty()
}

async function deleteRegex(index) {
  soundManager.playClick()
  const confirmed = await dialog.confirm('确定要删除这个正则吗？')
  if (confirmed) {
    selectedPack.value.regex_scripts.splice(index, 1)
    markDirty()
  }
}

function updatePlacement(regex, value, checked) {
  if (checked) {
    if (!regex.placement.includes(value)) regex.placement.push(value)
  } else {
    const idx = regex.placement.indexOf(value)
    if (idx > -1) regex.placement.splice(idx, 1)
  }
  markDirty()
}

function toggleRegexEnabled(regex) {
  soundManager.playClick()
  regex.disabled = !regex.disabled
  markDirty()
}

async function handleRegexImport(event) {
  const file = event.target.files[0]
  if (!file) return

  try {
    const text = await file.text()
    const json = JSON.parse(text)
    
    // 兼容数组或单个对象
    const scripts = Array.isArray(json) ? json : [json]
    
    // 简单的格式校验
    const validScripts = scripts.filter(s => s.scriptName || s.findRegex)
    
    if (validScripts.length > 0) {
      if (!selectedPack.value.regex_scripts) selectedPack.value.regex_scripts = []
      
      // 添加到列表
      validScripts.forEach(s => {
        selectedPack.value.regex_scripts.push({
          ...s,
          expanded: false // 默认折叠
        })
      })
      
      markDirty()
      soundManager.playSuccess()
      await dialog.alert(`成功导入 ${validScripts.length} 个正则脚本`)
    } else {
      throw new Error('未找到有效的正则脚本')
    }
  } catch (err) {
    console.error(err)
    soundManager.playError()
    await dialog.alert('导入失败：' + err.message)
  } finally {
    event.target.value = ''
  }
}

async function exportRegex() {
  soundManager.playClick()
  if (!selectedPack.value.regex_scripts || selectedPack.value.regex_scripts.length === 0) {
    dialog.alert('当前没有可导出的正则脚本')
    return
  }

  // 清理不需要的字段 (如 expanded)
  const cleanScripts = selectedPack.value.regex_scripts.map(s => {
    const { expanded, ...rest } = s
    return rest
  })

  await exportFile(createJsonExportBlob(cleanScripts), `${selectedPack.value.name}_regex.json`, { title: 'Export regex' })
  soundManager.playSuccess()
}

function sanitizeFileName(name) {
  return String(name || '预设')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
}

function buildPresetExportData(pack) {
  const parameters = pack?.parameters || {}
  const prompts = Array.isArray(pack?.prompts)
    ? pack.prompts.map((prompt, index) => {
        const identifier = prompt.identifier || (prompt.name === 'Chat History' ? 'chatHistory' : `custom_prompt_${index + 1}`)
        return {
          identifier,
          name: prompt.name || `Prompt ${index + 1}`,
          role: prompt.role || 'system',
          content: prompt.content || '',
          injection_position: Number(prompt.injection_position ?? 0),
          injection_depth: Number(prompt.injection_depth ?? 0),
          enabled: prompt.enabled !== false
        }
      })
    : []

  const regex_scripts = Array.isArray(pack?.regex_scripts)
    ? pack.regex_scripts.map((script, index) => {
        const placement = Array.isArray(script.placement)
          ? script.placement.map(v => Number(v)).filter(v => Number.isFinite(v))
          : [2]

        return {
          id: script.id || `regex_${index + 1}`,
          scriptName: script.scriptName || `Regex ${index + 1}`,
          findRegex: script.findRegex ?? script.regex ?? '',
          replaceString: script.replaceString ?? script.replacement ?? '',
          trimStrings: Array.isArray(script.trimStrings) ? script.trimStrings : [],
          placement: placement.length > 0 ? [...new Set(placement)] : [2],
          disabled: script.disabled === true,
          markdownOnly: script.markdownOnly === true,
          promptOnly: script.promptOnly === true,
          runOnEdit: script.runOnEdit === true,
          substituteRegex: Number.isFinite(Number(script.substituteRegex)) ? Number(script.substituteRegex) : 0,
          minDepth: script.minDepth ?? null,
          maxDepth: script.maxDepth ?? null
        }
      })
    : []

  const exportData = {
    name: pack?.name || '预设',
    temperature: parameters.temperature ?? 1,
    frequency_penalty: parameters.frequency_penalty ?? 0,
    presence_penalty: parameters.presence_penalty ?? 0,
    top_p: parameters.top_p ?? 1,
    top_k: parameters.top_k ?? 0,
    top_a: parameters.top_a ?? 1,
    min_p: parameters.min_p ?? 0,
    repetition_penalty: parameters.repetition_penalty ?? 1,
    openai_max_tokens: parameters.max_tokens ?? 4000,
    openai_max_context: parameters.max_context ?? 8192,
    prompts,
    prompt_order: [
      {
        character_id: 100001,
        order: prompts.map(prompt => ({
          identifier: prompt.identifier,
          enabled: prompt.enabled !== false
        }))
      }
    ],
    exportedAt: new Date().toISOString(),
    version: '1.0'
  }

  if (regex_scripts.length > 0) {
    exportData.extensions = {
      SPreset: {
        RegexBinding: {
          regexes: regex_scripts
        }
      },
      regex_scripts
    }
  }

  return exportData
}

async function exportPack(pack) {
  soundManager.playClick()

  const exportData = buildPresetExportData(pack)
  await exportFile(createJsonExportBlob(exportData), `预设_${sanitizeFileName(pack?.name) || '预设'}_${new Date().toISOString().slice(0, 10)}.json`, { title: `Export preset: ${pack?.name || 'preset'}` })

  soundManager.playSuccess()
}

async function togglePack(id) {
  soundManager.playClick()
  if (currentPackId.value === id) {
    currentPackId.value = null
    await store.setCurrentPresetPackId(null)
  } else {
    currentPackId.value = id
    await store.setCurrentPresetPackId(id)
    // 启用预设时，将预设的生成参数应用到主API的高级参数中
    const pack = packs.value.find(p => p.id === id)
    if (pack && pack.parameters) {
      await applyPresetParamsToMainApi(pack.parameters)
    }
  }
}

async function deletePack(id) {
  soundManager.playClick()
  const pack = packs.value.find(item => item.id === id)
  if (isBuiltinPack(pack)) {
    await dialog.alert('内置预设不能删除。点击左上角“内置”标识可以恢复默认。')
    return
  }
  const confirmed = await dialog.confirm('确定要删除这个预设吗？')
  if (confirmed) {
    await store.deletePresetPack(id)
    if (currentPackId.value === id) {
      currentPackId.value = null
      await store.setCurrentPresetPackId(null)
    }
    if (selectedPack.value && selectedPack.value.id === id) {
      selectedPack.value = null
    }
    await loadPacks()
  }
}

function formatDate(timestamp) {
  if (!timestamp) return ''
  return new Date(timestamp).toLocaleDateString()
}

function togglePromptEnabled(prompt) {
  soundManager.playClick()
  prompt.enabled = !prompt.enabled
  markDirty()
}

function onDragStart(index, event) {
  draggedIndex.value = index
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.dropEffect = 'move'
  // 仅在点击 handle 时允许拖拽的优化可以放在这里，目前允许整行拖拽体验更好
}

function onDragEnd(event) {
  draggedIndex.value = null
}

function onDrop(index) {
  if (draggedIndex.value === null || draggedIndex.value === index) return
  
  const items = selectedPack.value.prompts
  const [removed] = items.splice(draggedIndex.value, 1)
  items.splice(index, 0, removed)
  
  markDirty()
  soundManager.playClick()
}

function openDebug(script) {
  soundManager.playClick()
  debugScript.value = script
  showDebug.value = true
}

function closeDebug() {
  soundManager.playClick()
  showDebug.value = false
  debugScript.value = null
}
</script>

<style scoped>
/* 复用 WorldBookSettings 的大部分样式，并添加特有样式 */
.preset-settings-screen {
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

.bg-image {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  filter: blur(8px) brightness(0.4);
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
  background: rgba(15, 15, 26, 0.85);
}

.main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 800px;
  height: 90vh;
  display: flex;
  flex-direction: column;
  padding: 20px 20px 10px;
}

/* 标题区域 */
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

/* 卡片 */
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
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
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
  padding: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* 列表视图和详情视图容器 */
.list-view, .detail-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  padding: 24px;
}

/* 顶部操作栏 */
.top-actions {
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  flex-wrap: wrap;
  padding-bottom: 15px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.action-group {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

/* 预设/全局正则模式切换 */
.mode-select-group {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(0, 0, 0, 0.25);
  padding: 4px;
  border-radius: 8px;
  border: 1px solid var(--glass-border);
  margin-left: auto;
}

.mode-select-group .mode-btn {
  width: 36px;
  height: 36px;
  border-radius: 6px;
  color: var(--text-dim);
  background: transparent;
  border: 1px solid transparent;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.mode-select-group .mode-btn:hover {
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.05);
}

.mode-select-group .mode-btn.active {
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.12);
  border-color: rgba(212, 168, 83, 0.35);
  box-shadow: 0 0 10px var(--gold-glow);
}

/* 全局正则提示横幅 */
.global-regex-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  margin-bottom: 12px;
  background: linear-gradient(90deg, rgba(212, 168, 83, 0.1), rgba(212, 168, 83, 0.02));
  border: 1px solid rgba(212, 168, 83, 0.25);
  border-radius: 8px;
  color: var(--gold-light);
  font-size: 12px;
  letter-spacing: 0.4px;
}

.global-regex-banner i {
  color: var(--gold-primary);
  filter: drop-shadow(0 0 6px var(--gold-glow));
}

.global-regex-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.btn {
  padding: 10px 20px;
  border-radius: 4px;
  border: 1px solid var(--glass-border);
  background: rgba(255, 255, 255, 0.05);
  color: var(--text-primary);
  cursor: pointer;
  transition: all 0.2s;
  font-size: 14px;
  letter-spacing: 1px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.2);
  transform: translateY(-1px);
}

.btn.primary {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.2), rgba(184, 134, 11, 0.2));
  color: var(--gold-light);
  border-color: rgba(212, 168, 83, 0.4);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
}

.btn.primary:hover {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.3), rgba(184, 134, 11, 0.3));
  border-color: var(--gold-primary);
  box-shadow: 0 4px 15px var(--gold-glow);
  text-shadow: 0 0 5px var(--gold-glow);
}

.btn.light {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0.1));
  color: rgba(255, 255, 255, 0.96);
  border-color: rgba(255, 255, 255, 0.36);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
}

.btn.light:hover {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.32), rgba(255, 255, 255, 0.16));
  border-color: rgba(255, 255, 255, 0.56);
  box-shadow: 0 4px 15px rgba(255, 255, 255, 0.16);
  text-shadow: 0 0 6px rgba(255, 255, 255, 0.22);
}

.btn.small {
  padding: 6px 12px;
  font-size: 12px;
}

.text-btn {
  background: none;
  border: none;
  color: var(--gold-primary);
  cursor: pointer;
  font-size: 12px;
  text-decoration: underline;
  padding: 0 5px;
}
.text-btn:hover {
  color: var(--gold-light);
}

.info-text {
  font-size: 13px;
  color: var(--text-dim);
  flex: 1;
  display: flex;
  align-items: center;
  gap: 6px;
}

/* 列表容器 */
.pack-list-container {
  flex: 1;
  overflow-y: auto;
  padding-right: 5px;
}

.pack-list-container::-webkit-scrollbar, .detail-scroll-area::-webkit-scrollbar {
  width: 6px;
}
.pack-list-container::-webkit-scrollbar-track, .detail-scroll-area::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.02);
}
.pack-list-container::-webkit-scrollbar-thumb, .detail-scroll-area::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
}
.pack-list-container::-webkit-scrollbar-thumb:hover, .detail-scroll-area::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}

.pack-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.pack-item {
  position: relative;
  display: flex;
  align-items: center;
  padding: 15px 20px;
  background: rgba(212, 168, 83, 0.03);
  border: 1px solid rgba(212, 168, 83, 0.1);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  overflow: hidden;
}

.pack-item:hover {
  background: rgba(212, 168, 83, 0.08);
  border-color: rgba(212, 168, 83, 0.2);
  transform: translateX(4px);
}

.pack-item.active {
  background: linear-gradient(90deg, rgba(212, 168, 83, 0.15), transparent);
  border-color: var(--gold-primary);
}

.item-glow {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: var(--gold-primary);
  opacity: 0;
  transition: opacity 0.3s;
}

.pack-item.active .item-glow {
  opacity: 1;
}

.builtin-badge {
  position: absolute;
  top: 8px;
  left: 10px;
  z-index: 3;
  border: 1px solid rgba(212, 168, 83, 0.55);
  border-radius: 4px;
  background: rgba(38, 30, 18, 0.92);
  color: var(--gold-light);
  padding: 2px 7px;
  font-size: 11px;
  line-height: 1.2;
  letter-spacing: 1px;
  cursor: pointer;
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.18);
}

.builtin-badge:hover {
  border-color: var(--gold-primary);
  background: rgba(74, 55, 24, 0.96);
  color: #fff4c9;
}

.detail-builtin-badge {
  position: static;
  flex: 0 0 auto;
  align-self: flex-start;
  margin-top: 4px;
}

.pack-icon {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: var(--text-dim);
  margin-right: 15px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  flex-shrink: 0;
}

.pack-item.active .pack-icon {
  color: var(--gold-primary);
  border-color: rgba(212, 168, 83, 0.3);
  background: rgba(212, 168, 83, 0.05);
}

.pack-info {
  flex: 1;
  min-width: 120px;
}

.pack-name {
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 6px;
  color: var(--text-primary);
  letter-spacing: 0.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pack-meta {
  display: flex;
  gap: 15px;
  font-size: 12px;
  color: var(--text-secondary);
  flex-wrap: wrap;
}

.meta-tag {
  display: flex;
  align-items: center;
  gap: 5px;
  opacity: 0.7;
  white-space: nowrap;
}

.pack-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  margin-left: auto;
}

/* 开关样式 */
.usage-switch {
  display: flex;
  align-items: center;
  gap: 10px;
}

.switch-label {
  font-size: 12px;
  color: var(--gold-light);
  white-space: nowrap;
}

.toggle-btn {
  width: 44px;
  height: 24px;
  background: rgba(255,255,255,0.1);
  border-radius: 12px;
  position: relative;
  cursor: pointer;
  border: none;
  transition: all 0.3s;
  flex-shrink: 0;
}

.toggle-btn.active {
  background: var(--gold-primary);
}

.toggle-thumb {
  width: 18px;
  height: 18px;
  background: #fff;
  border-radius: 50%;
  position: absolute;
  top: 3px;
  left: 3px;
  transition: all 0.3s;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

.toggle-btn.active .toggle-thumb {
  left: 23px;
}

.toggle-btn.small {
  width: 36px;
  height: 20px;
}

.toggle-btn.small .toggle-thumb {
  width: 14px;
  height: 14px;
  top: 3px;
  left: 3px;
}

.toggle-btn.small.active .toggle-thumb {
  left: 19px;
}

.small-switch {
  margin-right: 8px;
}

.icon-btn {
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  padding: 8px;
  border-radius: 4px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
}

.icon-btn.export:hover {
  background: rgba(96, 165, 250, 0.12);
  color: #8cc4ff;
}

.icon-btn.delete:hover {
  background: rgba(255, 82, 82, 0.1);
  color: #ff5252;
}

.icon-btn:disabled,
.icon-btn.disabled {
  cursor: not-allowed;
  opacity: 0.35;
}

.icon-btn.delete:disabled:hover,
.icon-btn.delete.disabled:hover {
  background: transparent;
  color: var(--text-dim);
}

.empty-state {
  text-align: center;
  padding: 60px 0;
  color: var(--text-dim);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
  border: 1px dashed rgba(255, 255, 255, 0.1);
  border-radius: 8px;
}

.empty-icon {
  font-size: 48px;
  opacity: 0.3;
  margin-bottom: 10px;
  color: var(--gold-primary);
}

.empty-state p {
  font-size: 18px;
  font-weight: 300;
  margin: 0;
  color: var(--text-secondary);
}

.sub-text {
  font-size: 13px;
  opacity: 0.6;
}

/* 详情视图样式 */
.detail-header {
  display: flex;
  align-items: center;
  gap: 20px;
  padding-bottom: 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.back-icon-btn {
  width: 32px;
  height: 32px;
  border: 1px solid var(--glass-border);
}

.detail-title-group {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.pack-title-input {
  background: transparent;
  border: none;
  border-bottom: 1px solid transparent;
  color: var(--text-primary);
  font-size: 18px;
  font-weight: 500;
  padding: 2px 0;
  width: 100%;
  transition: all 0.2s;
}

.pack-title-input:focus {
  border-bottom-color: var(--gold-primary);
  outline: none;
}

.detail-meta {
  font-size: 12px;
  color: var(--text-dim);
  display: flex;
  gap: 10px;
  align-items: center;
}

.detail-actions {
  display: flex;
  align-items: center;
}

.detail-scroll-area {
  flex: 1;
  overflow-y: auto;
  padding-right: 5px;
}

/* 选项卡 */
.tab-switcher {
  display: flex;
  gap: 5px;
  background: rgba(0,0,0,0.3);
  padding: 4px;
  border-radius: 6px;
}

.tab-btn {
  background: transparent;
  border: none;
  color: var(--text-dim);
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s;
}

.tab-btn.active {
  background: rgba(255,255,255,0.1);
  color: var(--gold-primary);
}

.tab-btn:hover:not(.active) {
  color: var(--text-primary);
}

/* 提示词列表项 */
.prompts-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.list-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.left-actions {
  display: flex;
  gap: 10px;
}

.entry-item {
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  overflow: hidden;
  transition: all 0.2s ease;
}

.entry-item:hover {
  border-color: rgba(255, 255, 255, 0.1);
}

.entry-item.dragging {
  opacity: 0.5;
  border-color: var(--gold-primary);
  transform: scale(0.99);
}

.entry-item.expanded {
  background: rgba(20, 20, 30, 0.6);
  border-color: var(--gold-primary);
  box-shadow: 0 4px 20px rgba(0,0,0,0.3);
}

.entry-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 15px;
  cursor: pointer;
}

.header-left {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
}

.drag-handle {
  color: var(--text-dim);
  cursor: grab;
  padding: 4px;
  transition: color 0.2s;
  display: flex;
  align-items: center;
}

.drag-handle:hover {
  color: var(--gold-primary);
}

.entry-item:active .drag-handle {
  cursor: grabbing;
}

.entry-name-input {
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 500;
  width: 200px;
  transition: color 0.2s;
}

.entry-name-input:focus {
  color: var(--gold-light);
  outline: none;
}

.status-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #444;
  display: flex;
  align-items: center;
  justify-content: center;
}

.status-indicator.active {
  background: #4ade80;
  box-shadow: 0 0 5px rgba(74, 222, 128, 0.5);
}

.tag-preview {
  display: flex;
  gap: 5px;
}

.mini-tag {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 3px;
  font-family: monospace;
}

.role-tag {
  background: rgba(59, 130, 246, 0.2);
  color: #60a5fa;
}

.pos-tag {
  background: rgba(16, 185, 129, 0.2);
  color: #34d399;
}

.mini-tag.purple {
  background: rgba(139, 92, 246, 0.2);
  color: #a78bfa;
  border: 1px solid rgba(139, 92, 246, 0.3);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.expand-icon {
  color: var(--text-dim);
  transition: transform 0.3s ease;
  font-size: 12px;
  margin-left: 5px;
}

.entry-item.expanded .expand-icon {
  transform: rotate(180deg);
  color: var(--gold-primary);
}

.entry-body {
  padding: 15px;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
  background: rgba(0, 0, 0, 0.2);
}

.form-group {
  margin-bottom: 15px;
}

.group-label {
  font-size: 12px;
  color: var(--text-dim);
  margin-bottom: 6px;
}

.dark-input, .dark-select {
  width: 100%;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  padding: 8px 10px;
  color: #e0e0e0;
  font-family: monospace;
  font-size: 13px;
  transition: border-color 0.2s;
}

.dark-input:focus, .dark-select:focus {
  border-color: var(--gold-primary);
  outline: none;
  background: rgba(0, 0, 0, 0.5);
}

.content-textarea {
  resize: vertical;
  min-height: 120px;
  line-height: 1.6;
}

.disabled-textarea {
  opacity: 0.5;
  cursor: not-allowed;
  background: rgba(0, 0, 0, 0.2);
  font-style: italic;
}

.special-entry-group {
  margin-bottom: 10px;
}

.special-entry-notice {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: rgba(139, 92, 246, 0.1);
  border: 1px solid rgba(139, 92, 246, 0.2);
  border-radius: 4px;
  color: #a78bfa;
  font-size: 12px;
  margin-bottom: 5px;
}

.debug-actions {
  display: flex;
  justify-content: flex-end;
}

.debug-btn {
  border-color: rgba(139, 92, 246, 0.4);
  color: #a78bfa;
}

.debug-btn:hover {
  background: rgba(139, 92, 246, 0.2);
}

.debug-console {
  background: #000;
  border: 1px solid #333;
  border-radius: 4px;
  padding: 10px;
  margin-bottom: 15px;
  font-family: 'Consolas', monospace;
  font-size: 12px;
}

.debug-header {
  display: flex;
  justify-content: space-between;
  border-bottom: 1px solid #333;
  padding-bottom: 5px;
  margin-bottom: 5px;
  color: #888;
}

.close-debug {
  background: none;
  border: none;
  color: #888;
  cursor: pointer;
}

.close-debug:hover {
  color: #fff;
}

.form-row {
  display: flex;
  gap: 15px;
  flex-wrap: wrap;
}

.form-group.quarter {
  flex: 1;
  min-width: 120px;
}

.checkbox-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 8px;
  color: var(--text-secondary);
  font-size: 13px;
}

.code-font {
  font-family: 'JetBrains Mono', 'Consolas', monospace;
}

.checkbox-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}


.panel-footer {
  padding: 14px;
  text-align: center;
  border-top: 1px solid rgba(212, 168, 83, 0.15);
  background: rgba(212, 168, 83, 0.02);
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

/* 底部操作栏 */
.bottom-action-bar {
  margin-top: 30px;
  display: flex;
  justify-content: flex-start;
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

/* 动画 */
.settings-enter-active,
.settings-leave-active {
  transition: opacity 0.4s ease;
}

.settings-enter-from,
.settings-leave-to {
  opacity: 0;
}

/* 过渡动画 */
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.3s ease;
}

.fade-slide-enter-from {
  opacity: 0;
  transform: translateX(20px);
}

.fade-slide-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}

.expand-enter-active,
.expand-leave-active {
  transition: all 0.3s ease;
  overflow: hidden;
}

.expand-enter-from,
.expand-leave-to {
  opacity: 0;
  max-height: 0;
}

.expand-enter-to,
.expand-leave-from {
  opacity: 1;
  max-height: 800px;
}

@media (max-width: 768px) {
  .main-content {
    padding: 10px 5px;
    height: 100%;
    width: 100%;
    max-width: 100%;
  }

  /* 操作栏适配 */
  .list-actions {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }

  .left-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    width: 100%;
  }

  .left-actions .btn {
    justify-content: center;
    width: 100%;
  }

  /* 隐藏非必要元素 */
  .info-text {
    display: none;
  }

  /* 调试弹窗移动端适配 */
  .debug-panel {
    width: 95% !important;
    height: 90% !important;
  }

  .debug-content {
    padding: 10px !important;
    gap: 10px !important;
  }

  .debug-info {
    flex-direction: column;
    align-items: stretch;
    max-height: 120px;
  }

  .regex-code {
    width: 100%;
    max-height: 60px;
  }

  .info-arrow {
    display: none;
  }

  .test-area {
    flex-direction: column;
  }

  .test-arrow {
    transform: rotate(90deg);
    padding: 5px 0;
  }

  .test-box textarea, .result-view {
    font-size: 12px;
    padding: 8px;
  }

  .settings-card {
    border-radius: 8px;
  }

  .list-view, .detail-view {
    padding: 10px;
  }

  .params-grid {
    grid-template-columns: 1fr;
  }

  /* 详情页头部紧凑化 */
  .detail-header {
    gap: 10px;
    padding-bottom: 10px;
    margin-bottom: 10px;
  }

  .detail-title-group {
    min-width: 0; /* 允许缩小 */
    flex: 1;
  }

  .pack-title-input {
    font-size: 16px;
    width: 100%;
  }

  .detail-meta {
    flex-wrap: wrap;
    gap: 5px;
  }

  /* 标签页按钮缩小 */
  .tab-switcher {
    width: 100%;
    justify-content: space-between;
    margin-top: 5px;
  }

  .tab-btn {
    flex: 1;
    text-align: center;
    padding: 6px 4px;
    font-size: 12px;
  }

  /* 列表项紧凑化 */
  .entry-header {
    padding: 8px 6px;
  }

  .header-left {
    gap: 5px;
    overflow: hidden;
    flex: 1;
    min-width: 0; /* 关键：允许缩小 */
  }

  .drag-handle {
    padding: 2px;
    flex-shrink: 0;
  }

  .status-indicator {
    flex-shrink: 0;
  }

  .entry-name-input {
    font-size: 13px;
    width: 100%;
    flex: 1;
    min-width: 0; /* 关键：防止撑开 */
    text-overflow: ellipsis;
  }

  /* 手机端强制隐藏标签预览以节省空间 */
  .tag-preview {
    display: none !important;
  }

  .header-right {
    gap: 4px;
    flex-shrink: 0; /* 防止右侧按钮被挤压 */
    margin-left: 5px;
  }

  /* 缩小右侧操作区 */
  .usage-switch.small-switch {
    margin-right: 2px;
  }

  .pack-item {
    flex-wrap: wrap;
  }
  .pack-info {
    width: calc(100% - 55px);
    flex: none;
  }
  .pack-actions {
    width: 100%;
    margin-top: 12px;
    justify-content: flex-end;
    padding-left: 55px;
  }

  .pack-item {
    flex-wrap: wrap;
  }
  .pack-info {
    width: calc(100% - 55px);
    flex: none;
  }
  .pack-actions {
    width: 100%;
    margin-top: 12px;
    justify-content: flex-end;
    padding-left: 55px;
  }

  .toggle-btn.small {
    transform: scale(0.75);
    transform-origin: right center;
  }

  .icon-btn {
    padding: 2px;
    width: 22px;
    height: 22px;
    font-size: 12px;
  }

  /* 列表项更紧凑 */
  .entry-header {
    padding: 6px 4px;
  }
  
  .entry-name-input {
    font-size: 12px;
  }

  /* 底部按钮栏调整 */
  .bottom-action-bar {
    margin-top: 15px;
    padding: 0 10px;
  }

  .action-btn {
    padding: 8px 16px;
    font-size: 14px;
  }
}

/* 调试弹窗样式 */
.debug-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(5px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 300;
}

.debug-panel {
  width: 80%;
  height: 80%;
  background: #1e1e2d;
  border: 1px solid #d4a853;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 0 30px rgba(0,0,0,0.5);
}

.debug-header {
  padding: 15px 20px;
  background: rgba(212, 168, 83, 0.1);
  border-bottom: 1px solid rgba(212, 168, 83, 0.2);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.debug-title {
  font-weight: bold;
  color: #d4a853;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
}

.close-btn {
  background: none;
  border: none;
  color: rgba(255,255,255,0.5);
  cursor: pointer;
  font-size: 18px;
  transition: color 0.2s;
}

.close-btn:hover {
  color: #fff;
}

.debug-content {
  flex: 1;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  overflow: hidden;
}

.debug-info {
  padding: 12px;
  background: rgba(0,0,0,0.2);
  border-radius: 4px;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  flex-wrap: wrap;
  max-height: 150px;
  overflow-y: auto;
  flex-shrink: 0;
}

.info-label {
  color: rgba(255,255,255,0.5);
  font-size: 12px;
}

.regex-code {
  background: rgba(0,0,0,0.3);
  padding: 4px 8px;
  border-radius: 4px;
  font-family: monospace;
  color: #a5b4fc;
  font-size: 12px;
  max-height: 100px;
  overflow-y: auto;
  display: inline-block;
  vertical-align: top;
}

.regex-code.replacement {
  color: #6ee7b7;
  white-space: pre-wrap;
  max-width: 100%;
  word-break: break-all;
}

.info-arrow {
  color: rgba(255,255,255,0.3);
}

.test-area {
  flex: 1;
  display: flex;
  gap: 15px;
  min-height: 0;
}

.test-box {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
}

.test-box label {
  font-size: 12px;
  color: rgba(255,255,255,0.6);
}

.test-box textarea {
  flex: 1;
  resize: none;
  background: rgba(0,0,0,0.3);
  border: 1px solid rgba(255,255,255,0.1);
  padding: 10px;
  border-radius: 4px;
  color: #fff;
  font-family: monospace;
  font-size: 14px;
}

.test-box textarea:focus {
  outline: none;
  border-color: #d4a853;
}

.result-view {
  flex: 1;
  background: rgba(0,0,0,0.3);
  border: 1px solid rgba(255,255,255,0.1);
  padding: 10px;
  border-radius: 4px;
  color: #6ee7b7;
  font-family: monospace;
  white-space: pre-wrap;
  overflow-y: auto;
  font-size: 14px;
}

.result-view.preview-mode {
  font-family: sans-serif;
  color: #e0e0e0;
  background: rgba(255, 255, 255, 0.05);
}

.box-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.mode-switch {
  display: flex;
  background: rgba(0,0,0,0.3);
  border-radius: 4px;
  padding: 2px;
}

.mode-switch button {
  background: transparent;
  border: none;
  color: #888;
  font-size: 12px;
  padding: 2px 8px;
  cursor: pointer;
  border-radius: 2px;
}

.mode-switch button.active {
  background: rgba(255,255,255,0.1);
  color: #fff;
}

.test-arrow {
  display: flex;
  align-items: center;
  color: rgba(255,255,255,0.3);
  font-size: 20px;
}

.icon-btn.debug-entry:hover {
  background: rgba(59, 130, 246, 0.2);
  color: #60a5fa;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
