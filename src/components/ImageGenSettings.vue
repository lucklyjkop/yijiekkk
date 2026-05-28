<template>
  <Transition name="settings">
    <div v-if="visible" class="image-settings-screen">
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
            <i class="fas fa-image"></i>
          </div>
          <h2 class="page-title">文生图设置</h2>
          <p class="page-subtitle">IMAGE GENERATION</p>
          <div class="title-decoration">
            <span class="deco-line"></span>
            <span class="deco-diamond"></span>
            <span class="deco-line"></span>
          </div>
        </div>

        <!-- 统一设置面板 -->
        <div class="settings-card">
          <div class="card-border"></div>
          <div class="card-frame">
            <div class="frame-corner corner-tl"></div>
            <div class="frame-corner corner-tr"></div>
            <div class="frame-corner corner-bl"></div>
            <div class="frame-corner corner-br"></div>
          </div>

          <div class="panel-content">
            <!-- 正文生图设置 - 置顶 -->
            <div class="config-group">
              <h4 class="group-title">正文生图</h4>
              
              <div class="toggle-row">
                <div class="toggle-wrapper">
                  <span class="toggle-label">启用正文生图</span>
                  <button
                    class="toggle-btn small"
                    :class="{ active: localConfig.inlineImageEnabled }"
                    @click="localConfig.inlineImageEnabled = !localConfig.inlineImageEnabled"
                  >
                    <div class="toggle-thumb"></div>
                  </button>
                </div>
              </div>
              <p class="input-hint" style="margin-top: 6px;">
                开启后，正文中的 <code class="inline-code">image###提示词###</code> 标签将变为"点击生图"按钮
              </p>
              <p class="input-hint" style="margin-top: 4px;">
                <i class="fas fa-random" style="margin-right: 4px; color: #d4a853;"></i>
                <strong>引擎分流</strong>：在提示词中添加 <code class="inline-code">link:NAI</code>、<code class="inline-code">link:com</code>（ComfyUI）或 <code class="inline-code">link:other</code>（自定义地址）可将该图片交给指定引擎生成
              </p>

              <div v-if="localConfig.inlineImageEnabled" class="inline-image-settings">
                <div class="toggle-row" style="margin-top: 10px; margin-bottom: 0;">
                  <div class="toggle-wrapper">
                    <span class="toggle-label">自动点击生图</span>
                    <button
                      class="toggle-btn small"
                      :class="{ active: localConfig.autoClickImageGen }"
                      @click="localConfig.autoClickImageGen = !localConfig.autoClickImageGen"
                    >
                      <div class="toggle-thumb"></div>
                    </button>
                  </div>
                </div>
                <p class="input-hint" style="margin-top: 6px;">
                  开启后，视图内可见的"点击生图"按钮将自动触发生成
                </p>

                <div class="input-group" style="margin-top: 12px;">
                  <label class="input-label">
                    <i class="fas fa-code"></i>
                    <span>识别正则</span>
                  </label>
                  <input
                    type="text"
                    class="text-input"
                    v-model="localConfig.inlineImageRegex"
                    placeholder="image###([\\s\\S]+?)###"
                  />
                  <p class="input-hint">
                    用于匹配正文中生图标签的正则表达式，第一个捕获组为提示词。默认: <code class="inline-code">image###([\\s\\S]+?)###</code>（支持多行提示词）
                  </p>
                </div>
              </div>
            </div>

            <!-- 人物画像生成 -->
            <div class="config-group">
              <h4 class="group-title">人物画像生成</h4>
              
              <div class="toggle-row">
                <div class="toggle-wrapper">
                  <span class="toggle-label">启用自动画像生成</span>
                  <button
                    class="toggle-btn small"
                    :class="{ active: localConfig.characterPortraitEnabled }"
                    @click="localConfig.characterPortraitEnabled = !localConfig.characterPortraitEnabled"
                  >
                    <div class="toggle-thumb"></div>
                  </button>
                </div>
              </div>
              <p class="input-hint" style="margin-top: 6px;">
                开启后，新增 NPC 时将自动调用 API 分析角色特征，生成画像提示词，再调用 NovelAI 生成人物形象并应用至角色详情面板
              </p>

              <div v-if="localConfig.characterPortraitEnabled" class="portrait-gen-settings">
                <div class="toggle-row" style="margin-top: 12px;">
                  <div class="toggle-wrapper">
                    <span class="toggle-label">人物画像自动更新</span>
                    <button
                      class="toggle-btn small"
                      :class="{ active: localConfig.characterPortraitAutoUpdateEnabled }"
                      @click="localConfig.characterPortraitAutoUpdateEnabled = !localConfig.characterPortraitAutoUpdateEnabled"
                    >
                      <div class="toggle-thumb"></div>
                    </button>
                  </div>
                </div>
                <p class="input-hint" style="margin-top: 6px;">
                  开启后，当 NPC 的外貌、穿着、当前行动任意一项发生变化时，会自动重新生成画像。需先开启上方“启用自动画像生成”才会生效
                </p>

                <div class="input-group" style="margin-top: 12px;">
                  <label class="input-label">
                    <i class="fas fa-server"></i>
                    <span>文本分析 API 预设</span>
                  </label>
                  <div class="config-select-wrapper">
                    <select v-model="localConfig.characterPortraitApiPresetId">
                      <option value="">跟随主 API</option>
                      <option v-for="preset in store.globalConfig.apiPresets" :key="preset.id" :value="preset.id">
                        {{ preset.name }}
                      </option>
                    </select>
                    <i class="fas fa-chevron-down"></i>
                  </div>
                </div>
                <div class="input-group" style="margin-top: 12px;">
                  <label class="input-label">
                    <i class="fas fa-scroll"></i>
                    <span>画像提示词模板</span>
                  </label>
                  <textarea
                    v-model="localConfig.characterPortraitPromptTemplate"
                    class="prompt-textarea"
                    rows="8"
                    :placeholder="defaultPortraitPromptPlaceholder"
                  ></textarea>
                  <p class="input-hint" v-pre>
                    自定义发送给主 API 的提示词模板。默认模板要求 LLM 输出 <strong>JSON 格式的英文提示词</strong>（含 quality/subject/hair/eyes 等字段），系统会自动解析并拼接。支持宏变量：<code class="inline-code">{{characterToon}}</code> 角色完整信息、<code class="inline-code">{{content1}}</code> 最近正文等。留空使用默认模板。
                  </p>
                  <button
                    v-if="localConfig.characterPortraitPromptTemplate"
                    class="reset-template-btn"
                    @click="localConfig.characterPortraitPromptTemplate = ''"
                    @mouseenter="soundManager.playHover()"
                  >
                    <i class="fas fa-undo"></i>
                    <span>恢复默认模板</span>
                  </button>
                </div>

                <div class="portrait-flow-info">
                  <div class="flow-step">
                    <div class="flow-icon"><i class="fas fa-brain"></i></div>
                    <div class="flow-text">
                      <span class="flow-title">步骤 1</span>
                      <span class="flow-desc">主 API 分析角色生成提示词</span>
                    </div>
                  </div>
                  <div class="flow-arrow"><i class="fas fa-chevron-right"></i></div>
                  <div class="flow-step">
                    <div class="flow-icon"><i class="fas fa-palette"></i></div>
                    <div class="flow-text">
                      <span class="flow-title">步骤 2</span>
                      <span class="flow-desc">NovelAI 生成人物画像</span>
                    </div>
                  </div>
                  <div class="flow-arrow"><i class="fas fa-chevron-right"></i></div>
                  <div class="flow-step">
                    <div class="flow-icon"><i class="fas fa-user-check"></i></div>
                    <div class="flow-text">
                      <span class="flow-title">步骤 3</span>
                      <span class="flow-desc">自动应用至角色面板</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 连接设置 -->
            <div class="config-group">
              <h4 class="group-title">连接设置</h4>
              
              <!-- 引擎切换 -->
              <div class="engine-switch">
                <button
                  class="engine-btn"
                  :class="{ active: localConfig.engine === 'nai' }"
                  @click="setImageEngine('nai')"
                >
                  <i class="fas fa-cloud"></i> NovelAI 生图
                </button>
                <button
                  class="engine-btn"
                  :class="{ active: localConfig.engine === 'comfyui' }"
                  @click="setImageEngine('comfyui')"
                >
                  <i class="fas fa-laptop-code"></i> ComfyUI 生图
                </button>
                <button
                  class="engine-btn"
                  :class="{ active: localConfig.engine === 'openai_compatible' }"
                  @click="setImageEngine('openai_compatible')"
                >
                  <i class="fas fa-globe"></i> 其他生图
                </button>
              </div>

              <div v-if="localConfig.engine === 'nai'" class="engine-settings">
                <div class="input-group">
                  <label class="input-label">
                    <i class="fas fa-key"></i>
                    <span>NovelAI API Key</span>
                  </label>
                  <div class="input-wrapper with-action">
                    <input
                      :type="showApiKey ? 'text' : 'password'"
                      class="text-input"
                      v-model="localConfig.apiKey"
                      placeholder="pst-..."
                    />
                    <button class="input-action" @click="showApiKey = !showApiKey">
                      <i :class="showApiKey ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
                    </button>
                  </div>
                  <p class="input-hint">在 NovelAI 账号设置中获取 API Key</p>
                </div>
              </div>

              <div v-else-if="localConfig.engine === 'openai_compatible'" class="engine-settings">
                <div class="input-group">
                  <label class="input-label">
                    <i class="fas fa-server"></i>
                    <span>服务商</span>
                  </label>
                  <div class="config-select-wrapper">
                    <select v-model="localConfig.openaiCompatibleProvider" @change="handleOpenAICompatibleProviderChange">
                      <option
                        v-for="provider in openaiCompatibleProviderOptions"
                        :key="provider.value"
                        :value="provider.value"
                      >
                        {{ provider.label }}
                      </option>
                    </select>
                    <i class="fas fa-chevron-down"></i>
                  </div>
                  <p class="input-hint">切换服务商会自动填入默认兼容地址，仍可继续手动修改。</p>
                </div>

                <div class="input-group">
                  <label class="input-label">
                    <i class="fas fa-link"></i>
                    <span>兼容 API 地址</span>
                  </label>
                  <input
                    type="text"
                    class="text-input"
                    v-model="localConfig.openaiCompatibleApiUrl"
                    :placeholder="currentOpenAICompatibleProviderInfo.defaultApiUrl || 'https://api.example.com/v1'"
                  />
                  <p class="input-hint">填写基础地址即可；发送请求时会自动补到 /images/generations。支持 OpenAI、Grok、Gemini 以及自定义兼容服务。</p>
                </div>

                <div class="input-group">
                  <label class="input-label">
                    <i class="fas fa-key"></i>
                    <span>兼容 API Key</span>
                  </label>
                  <div class="input-wrapper with-action">
                    <input
                      :type="showApiKey ? 'text' : 'password'"
                      class="text-input"
                      v-model="localConfig.openaiCompatibleApiKey"
                      placeholder="sk-..."
                    />
                    <button class="input-action" @click="showApiKey = !showApiKey">
                      <i :class="showApiKey ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
                    </button>
                  </div>
                  <p class="input-hint">按所选服务商填写对应的兼容接口密钥。</p>
                </div>
              </div>

              <div v-else class="engine-settings">
                <div class="input-group">
                  <label class="input-label">
                    <i class="fas fa-link"></i>
                    <span>ComfyUI API 地址</span>
                  </label>
                  <div class="input-wrapper with-action comfy-api-wrapper">
                    <input
                      type="text"
                      class="text-input"
                      v-model="localConfig.comfyUrl"
                      placeholder="http://localhost:8188"
                    />
                    <button class="comfy-connect-btn" @click="handleComfyConnect" :disabled="isConnectingComfy">
                      <i :class="isConnectingComfy ? 'fas fa-spinner fa-spin' : 'fas fa-sync-alt'"></i>
                      连接并刷新数据
                    </button>
                  </div>
                </div>

                <input
                  ref="comfyWorkflowFileInput"
                  type="file"
                  class="comfy-hidden-file-input"
                  accept=".json,.png,application/json,image/png"
                  @change="handleComfyWorkflowFileChange"
                />

                <div class="comfy-workflow-section">
                  <div class="comfy-workflow-header">
                    <div>
                      <div class="comfy-workflow-title">工作流</div>
                      <div class="comfy-workflow-subtitle">
                        支持标准工作流 JSON、API Prompt JSON，以及 PNG 元数据恢复
                      </div>
                    </div>
                    <span class="workflow-mode-badge" :class="{ active: isComfyWorkflowMode }">
                      {{ isComfyWorkflowMode ? '已应用工作流' : '固定参数模式' }}
                    </span>
                  </div>

                  <div class="workflow-toolbar">
                    <button class="workflow-action-btn" @click="triggerComfyWorkflowImport">
                      <i class="fas fa-file-import"></i>
                      <span>导入工作流</span>
                    </button>
                    <button class="workflow-action-btn" @click="toggleComfyWorkflowMode" :disabled="!hasComfyWorkflowData">
                      <i :class="isComfyWorkflowMode ? 'fas fa-toggle-on' : 'fas fa-toggle-off'"></i>
                      <span>{{ isComfyWorkflowMode ? '切回固定参数' : '应用工作流' }}</span>
                    </button>
                    <button class="workflow-action-btn" @click="openComfyWorkflowEditor" :disabled="!hasComfyWorkflowData">
                      <i class="fas fa-pen-to-square"></i>
                      <span>可视化编辑</span>
                    </button>
                    <button class="workflow-action-btn danger" @click="clearComfyWorkflow" :disabled="!hasComfyWorkflowData">
                      <i class="fas fa-trash"></i>
                      <span>清除</span>
                    </button>
                  </div>

                  <div v-if="hasComfyWorkflowData" class="workflow-status-card">
                    <div class="workflow-meta-row">
                      <span class="workflow-pill">{{ comfyWorkflowMeta.formatLabel || '已导入工作流' }}</span>
                      <span class="workflow-pill subtle">{{ comfyWorkflowMeta.fileName || '未命名工作流' }}</span>
                      <span class="workflow-pill subtle">{{ comfyWorkflowMeta.source || 'json' }}</span>
                    </div>

                    <div class="workflow-summary-grid" v-if="comfyWorkflowSummaryItems.length">
                      <div v-for="item in comfyWorkflowSummaryItems" :key="item.label" class="workflow-summary-item">
                        <span class="summary-label">{{ item.label }}</span>
                        <strong class="summary-value">{{ item.value }}</strong>
                      </div>
                    </div>

                    <div class="workflow-export-row">
                      <button class="workflow-action-btn small" @click="exportComfyWorkflowJson('primary')">
                        <i class="fas fa-download"></i>
                        <span>导出当前 JSON</span>
                      </button>
                      <button class="workflow-action-btn small" @click="exportComfyWorkflowJson('api')" :disabled="!localConfig.comfyWorkflow?.apiPrompt">
                        <i class="fas fa-code"></i>
                        <span>导出 API Prompt</span>
                      </button>
                      <button class="workflow-action-btn small" @click="exportComfyWorkflowPng">
                        <i class="fas fa-image"></i>
                        <span>导出 PNG</span>
                      </button>
                    </div>
                  </div>

                  <div v-else class="workflow-empty-state">
                    当前未导入工作流。此时 ComfyUI 会继续使用下方“模型 / 采样器 / VAE / 调度器 / Lora”参数拼装默认工作流。
                  </div>
                </div>

                <!-- Lora 设置 -->
                <div class="lora-section">
                  <div class="lora-header">
                    <span class="lora-title">LORA</span>
                  </div>
                  <div class="lora-list">
                    <div v-for="(lora, index) in localConfig.comfyLoras" :key="index" class="lora-item">
                      <div class="config-select-wrapper lora-select">
                        <select v-model="lora.name">
                          <option value="">选择 Lora...</option>
                          <option v-for="l in comfyUIData.loras" :key="l" :value="l">{{ l }}</option>
                        </select>
                        <i class="fas fa-chevron-down"></i>
                      </div>
                      <div class="lora-weight">
                        <input type="number" v-model.number="lora.strength_model" step="0.1" title="Model Strength" class="text-input small-input" />
                      </div>
                      <div class="lora-weight">
                        <input type="number" v-model.number="lora.strength_clip" step="0.1" title="Clip Strength" class="text-input small-input" />
                      </div>
                      <button class="lora-remove" @click="removeComfyLora(index)"><i class="fas fa-trash"></i></button>
                    </div>
                    <div class="lora-add-row">
                      <span class="add-lora-label">添加 LORA</span>
                      <div class="config-select-wrapper lora-select flex-1">
                        <select v-model="newLoraName">
                          <option value="">{{ comfyUIData.loras.length ? '选择并添加 Lora...' : '未连接' }}</option>
                          <option v-for="l in comfyUIData.loras" :key="l" :value="l">{{ l }}</option>
                        </select>
                        <i class="fas fa-chevron-down"></i>
                      </div>
                      <button class="add-lora-btn" @click="addComfyLora" :disabled="!newLoraName"><i class="fas fa-plus"></i></button>
                    </div>
                  </div>
                </div>

                <!-- ComfyUI 其他设置 -->
                <div class="comfy-other-settings">
                  <h5 class="sub-title">其他设置</h5>
                  <div class="input-group">
                    <label class="input-label"><span>模型文件</span></label>
                    <div class="config-select-wrapper">
                      <select v-model="localConfig.comfyModel">
                        <option value="">{{ comfyUIData.models.length ? '选择模型...' : '连接后选择' }}</option>
                        <option v-for="m in comfyUIData.models" :key="m" :value="m">{{ m }}</option>
                      </select>
                      <i class="fas fa-chevron-down"></i>
                    </div>
                  </div>
                  <div class="input-group">
                    <label class="input-label"><span>采样方法</span></label>
                    <div class="config-select-wrapper">
                      <select v-model="localConfig.comfySampler">
                        <option value="">{{ comfyUIData.samplers.length ? '选择采样器...' : '连接后选择' }}</option>
                        <option v-for="s in comfyUIData.samplers" :key="s" :value="s">{{ s }}</option>
                      </select>
                      <i class="fas fa-chevron-down"></i>
                    </div>
                  </div>
                  <div class="input-group">
                    <label class="input-label"><span>VAE</span></label>
                    <div class="config-select-wrapper">
                      <select v-model="localConfig.comfyVae">
                        <option value="">{{ comfyUIData.vaes.length ? '默认 (Baked)' : '连接后选择' }}</option>
                        <option value="baked">默认 (Baked)</option>
                        <option v-for="v in comfyUIData.vaes" :key="v" :value="v">{{ v }}</option>
                      </select>
                      <i class="fas fa-chevron-down"></i>
                    </div>
                  </div>
                  <div class="input-group">
                    <label class="input-label"><span>调度器 (Scheduler)</span></label>
                    <div class="config-select-wrapper">
                      <select v-model="localConfig.comfyScheduler">
                        <option value="">{{ comfyUIData.schedulers.length ? '选择调度器...' : '连接后选择' }}</option>
                        <option v-for="s in comfyUIData.schedulers" :key="s" :value="s">{{ s }}</option>
                      </select>
                      <i class="fas fa-chevron-down"></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 模型设置 -->
            <div class="config-group" v-if="localConfig.engine === 'nai'">
              <h4 class="group-title">模型设置</h4>
              
              <div class="input-group">
                <label class="input-label">
                  <i class="fas fa-microchip"></i>
                  <span>模型</span>
                </label>
                <div class="config-select-wrapper">
                  <select v-model="localConfig.model">
                    <option
                      v-for="(info, key) in NAI_MODELS"
                      :key="key"
                      :value="key"
                    >
                      {{ info.label }}{{ info.recommended ? ' ⭐' : '' }}
                    </option>
                  </select>
                  <i class="fas fa-chevron-down"></i>
                </div>
              </div>
            </div>

            <div class="config-group" v-else-if="localConfig.engine === 'openai_compatible'">
              <h4 class="group-title">模型设置</h4>

              <div class="input-group">
                <label class="input-label">
                  <i class="fas fa-microchip"></i>
                  <span>兼容模型</span>
                </label>
                <input
                  type="text"
                  class="text-input"
                  v-model="localConfig.openaiCompatibleModel"
                  :placeholder="currentOpenAICompatibleProviderInfo.modelPlaceholder"
                />
                <p class="input-hint">当前服务商建议模型：{{ currentOpenAICompatibleProviderInfo.modelPlaceholder }}</p>
              </div>
            </div>

            <div class="config-group">
              <h4 class="group-title">{{ localConfig.engine === 'comfyui' ? '基础设置' : '画面尺寸' }}</h4>

              <div class="input-group">
                <label class="input-label">
                  <i class="fas fa-expand-arrows-alt"></i>
                  <span>分辨率</span>
                </label>
                <div class="resolution-control">
                  <div class="config-select-wrapper resolution-select">
                    <select v-model="localConfig.resolution" @change="onResolutionPresetChange">
                      <option
                        v-for="(info, key) in NAI_RESOLUTIONS"
                        :key="key"
                        :value="key"
                      >
                        {{ info.label }}
                      </option>
                      <option value="custom">自定义</option>
                    </select>
                    <i class="fas fa-chevron-down"></i>
                  </div>
                  <div v-if="localConfig.resolution === 'custom'" class="custom-resolution-inputs">
                    <div class="res-input-group">
                      <label class="res-input-label">宽</label>
                      <input
                        type="number"
                        v-model.number="localConfig.customWidth"
                        class="text-input res-input"
                        placeholder="832"
                        min="64"
                        max="4096"
                        step="64"
                      />
                    </div>
                    <span class="res-separator">×</span>
                    <div class="res-input-group">
                      <label class="res-input-label">高</label>
                      <input
                        type="number"
                        v-model.number="localConfig.customHeight"
                        class="text-input res-input"
                        placeholder="1216"
                        min="64"
                        max="4096"
                        step="64"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 高级参数 -->
            <div class="config-group" v-if="localConfig.engine !== 'openai_compatible'">
              <h4 class="group-title">高级参数</h4>
              
              <div class="params-grid">
                <!-- 采样器 -->
                <div class="param-control full-width" v-if="localConfig.engine !== 'comfyui'">
                  <div class="param-info">
                    <span>采样器 (Sampler)</span>
                  </div>
                  <div class="config-select-wrapper">
                    <select v-model="localConfig.sampler">
                      <option v-for="s in NAI_SAMPLERS" :key="s" :value="s">{{ s }}</option>
                    </select>
                    <i class="fas fa-chevron-down"></i>
                  </div>
                </div>

                <!-- Steps -->
                <div class="param-control">
                  <div class="param-info">
                    <span>步数 (Steps)</span>
                    <span class="param-val">{{ localConfig.steps }}</span>
                  </div>
                  <input type="range" v-model.number="localConfig.steps" min="1" max="50" step="1" class="gold-slider" />
                </div>

                <!-- Scale -->
                <div class="param-control">
                  <div class="param-info">
                    <span>引导强度 (Scale)</span>
                    <span class="param-val">{{ localConfig.scale }}</span>
                  </div>
                  <input type="range" v-model.number="localConfig.scale" min="1" max="10" step="0.5" class="gold-slider" />
                </div>

                <!-- CFG Rescale -->
                <div class="param-control" v-if="localConfig.engine !== 'comfyui'">
                  <div class="param-info">
                    <span>CFG Rescale</span>
                    <span class="param-val">{{ localConfig.cfgRescale }}</span>
                  </div>
                  <input type="range" v-model.number="localConfig.cfgRescale" min="0" max="1" step="0.05" class="gold-slider" />
                </div>

                <!-- Seed -->
                <div class="param-control">
                  <div class="param-info">
                    <span>种子 (Seed)</span>
                  </div>
                  <input type="number" v-model.number="localConfig.seed" class="text-input small-input" placeholder="0 = 随机" />
                </div>
              </div>

              <template v-if="localConfig.engine !== 'comfyui'">
                <!-- 噪声设置 -->
                <div class="input-group" style="margin-top: 15px;">
                  <label class="input-label">
                    <i class="fas fa-wave-square"></i>
                    <span>噪声设置 (Noise Schedule)</span>
                  </label>
                  <div class="config-select-wrapper">
                    <select v-model="localConfig.noiseSchedule">
                      <option value="native">Native</option>
                      <option value="karras">Karras</option>
                      <option value="exponential">Exponential</option>
                      <option value="polyexponential">Polyexponential</option>
                    </select>
                    <i class="fas fa-chevron-down"></i>
                  </div>
                </div>

                <!-- UC Preset -->
                <div class="input-group" style="margin-top: 15px;">
                  <label class="input-label">
                    <i class="fas fa-shield-alt"></i>
                    <span>UC 预设</span>
                  </label>
                  <div class="config-select-wrapper">
                    <select v-model.number="localConfig.ucPreset">
                      <option v-for="uc in UC_PRESETS" :key="uc.value" :value="uc.value">{{ uc.label }}</option>
                    </select>
                    <i class="fas fa-chevron-down"></i>
                  </div>
                </div>

                <!-- Toggles -->
                <div class="toggle-row">
                  <div class="toggle-wrapper">
                    <span class="toggle-label">Variety+</span>
                    <button
                      class="toggle-btn small"
                      :class="{ active: localConfig.varietyPlus }"
                      @click="localConfig.varietyPlus = !localConfig.varietyPlus"
                    >
                      <div class="toggle-thumb"></div>
                    </button>
                  </div>
                  <div class="toggle-wrapper">
                    <span class="toggle-label">质量标签</span>
                    <button
                      class="toggle-btn small"
                      :class="{ active: localConfig.qualityToggle }"
                      @click="localConfig.qualityToggle = !localConfig.qualityToggle"
                    >
                      <div class="toggle-thumb"></div>
                    </button>
                  </div>
                </div>
              </template>
            </div>

            <div v-else class="config-group">
              <h4 class="group-title">兼容说明</h4>
              <p class="input-hint">其他生图当前走 OpenAI Images 兼容接口，实际使用的参数为服务商、兼容地址、模型、画面尺寸、正面提示词与负面提示词。步数、采样器、种子等参数由服务端模型自行决定。</p>
            </div>

            <!-- 提示词与生成 -->
            <div class="config-group">
              <h4 class="group-title">提示词与生成</h4>

              <template v-if="localConfig.engine === 'nai'">
                <!-- NAI 画师串预设管理 -->
                <div class="input-group">
                  <label class="input-label">
                    <i class="fas fa-bookmark"></i>
                    <span>画师串预设 (Prompt Presets)</span>
                  </label>
                  <div class="preset-controls">
                    <div class="config-select-wrapper preset-select">
                      <select v-model="selectedNaiPresetId" @change="applyNaiPreset">
                        <option value="">-- 自定义 --</option>
                        <option v-for="preset in store.globalConfig.naiPromptPresets || []" :key="preset.id" :value="preset.id">
                          {{ preset.name }}
                        </option>
                      </select>
                      <i class="fas fa-chevron-down"></i>
                    </div>
                    <button class="preset-action-btn save-btn" @click="saveNaiPreset" title="保存为预设">
                      <i class="fas fa-save"></i>
                    </button>
                    <button class="preset-action-btn delete-btn" v-if="selectedNaiPresetId" @click="deleteNaiPreset" title="删除预设">
                      <i class="fas fa-trash"></i>
                    </button>
                  </div>
                </div>

                <!-- 正面提示词 -->
                <div class="input-group">
                  <label class="input-label">
                    <i class="fas fa-plus-circle" style="color: #4ade80;"></i>
                    <span>正面提示词 (Prompt)</span>
                  </label>
                  <textarea
                    v-model="localConfig.positivePrompt"
                    class="prompt-textarea"
                    rows="4"
                    placeholder="1girl, solo, looking at viewer, smile, fantasy setting..."
                  ></textarea>
                </div>

                <!-- 负面提示词 -->
                <div class="input-group">
                  <label class="input-label">
                    <i class="fas fa-minus-circle" style="color: #f87171;"></i>
                    <span>负面提示词 (Negative Prompt)</span>
                  </label>
                  <textarea
                    v-model="localConfig.negativePrompt"
                    class="prompt-textarea"
                    rows="3"
                    :placeholder="DEFAULT_NEGATIVE_PROMPT"
                  ></textarea>
                </div>
              </template>

              <template v-else-if="localConfig.engine === 'openai_compatible'">
                <div class="input-group">
                  <label class="input-label">
                    <i class="fas fa-plus-circle" style="color: #4ade80;"></i>
                    <span>兼容正面提示词 (Prompt)</span>
                  </label>
                  <textarea
                    v-model="localConfig.openaiCompatiblePositivePrompt"
                    class="prompt-textarea"
                    rows="4"
                    placeholder="fantasy heroine, detailed costume, cinematic lighting..."
                  ></textarea>
                </div>

                <div class="input-group">
                  <label class="input-label">
                    <i class="fas fa-minus-circle" style="color: #f87171;"></i>
                    <span>兼容负面提示词 (Negative Prompt)</span>
                  </label>
                  <textarea
                    v-model="localConfig.openaiCompatibleNegativePrompt"
                    class="prompt-textarea"
                    rows="3"
                    placeholder="lowres, blurry, bad anatomy..."
                  ></textarea>
                  <p class="input-hint">部分兼容接口不支持负面提示词；服务端若不支持，会自动忽略该字段。</p>
                </div>
              </template>
               
              <template v-else>
                <!-- ComfyUI 正面提示词 -->
                <div class="input-group">
                  <label class="input-label">
                    <i class="fas fa-plus-circle" style="color: #4ade80;"></i>
                    <span>ComfyUI 正面提示词 (Prompt)</span>
                  </label>
                  <textarea
                    v-model="localConfig.comfyPositivePrompt"
                    class="prompt-textarea"
                    rows="4"
                    placeholder="1girl, solo, looking at viewer, smile, fantasy setting..."
                  ></textarea>
                </div>

                <!-- ComfyUI 负面提示词 -->
                <div class="input-group">
                  <label class="input-label">
                    <i class="fas fa-minus-circle" style="color: #f87171;"></i>
                    <span>ComfyUI 负面提示词 (Negative Prompt)</span>
                  </label>
                  <textarea
                    v-model="localConfig.comfyNegativePrompt"
                    class="prompt-textarea"
                    rows="3"
                    placeholder="lowres, bad anatomy, bad hands, text, error..."
                  ></textarea>
                </div>
              </template>

              <!-- 生成按钮 -->
              <div class="generate-section">
                <button
                  class="generate-btn"
                  :class="{ generating: isGenerating }"
                  :disabled="isGenerating || Boolean(currentGenerateConfigError)"
                  @click="handleGenerate"
                  @mouseenter="soundManager.playHover()"
                >
                  <i v-if="isGenerating" class="fas fa-circle-notch fa-spin"></i>
                  <i v-else class="fas fa-wand-magic-sparkles"></i>
                  <span>{{ isGenerating ? '生成中...' : '生成图片' }}</span>
                </button>
                <p v-if="currentGenerateConfigError" class="generate-hint">{{ currentGenerateConfigError }}</p>
                <p v-if="generateError" class="generate-error">
                  <i class="fas fa-exclamation-triangle"></i> {{ generateError }}
                </p>
              </div>

              <!-- 预览区域 -->
              <div v-if="previewUrl" class="preview-section">
                <div class="preview-header">
                  <span class="preview-title">
                    <i class="fas fa-image"></i> 最新生成
                  </span>
                  <div class="preview-actions">
                    <button class="preview-action-btn" @click="handleDownloadPreview" title="下载">
                      <i class="fas fa-download"></i>
                    </button>
                    <button class="preview-action-btn" @click="clearPreview" title="关闭预览">
                      <i class="fas fa-times"></i>
                    </button>
                  </div>
                </div>
                <div class="preview-image-container" @click="showFullPreview = true">
                  <img :src="previewUrl" alt="Generated" class="preview-image" />
                  <div class="preview-zoom-hint">
                    <i class="fas fa-search-plus"></i>
                  </div>
                </div>
                <div class="preview-params" v-if="previewParams">
                  <span>{{ previewParams.model }}</span>
                  <span>{{ previewParams.width }}×{{ previewParams.height }}</span>
                  <span v-if="previewParams.steps != null">Steps: {{ previewParams.steps }}</span>
                  <span v-if="previewParams.seed != null">Seed: {{ previewParams.seed }}</span>
                  <span v-if="previewParams.scale != null">Scale: {{ previewParams.scale }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 底部操作栏 -->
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

        <!-- 右下角画廊按钮 -->
        <div class="floating-gallery-btn" @click="showGallery = true" @mouseenter="soundManager.playHover()" title="图片画廊">
          <i class="fas fa-images"></i>
          <span v-if="imageTaskCount > 0" class="gallery-badge">{{ imageTaskCount }}</span>
        </div>
      </div>

      <!-- 图片画廊 -->
      <StoryImageGallery :visible="showGallery" @close="showGallery = false" />

      <!-- 全屏预览 -->
      <Transition name="fade">
        <div v-if="showFullPreview && previewUrl" class="full-preview-overlay" @click="showFullPreview = false">
          <img :src="previewUrl" alt="Full Preview" class="full-preview-image" @click.stop />
          <button class="full-preview-close" @click="showFullPreview = false">
            <i class="fas fa-times"></i>
          </button>
        </div>
      </Transition>

      <ComfyWorkflowEditorModal
        :visible="showComfyWorkflowEditor"
        :comfy-url="localConfig.comfyUrl"
        :workflow-text="comfyWorkflowJsonText"
        :workflow-payload="comfyWorkflowEditorPayload"
        @close="showComfyWorkflowEditor = false"
        @apply-json="handleComfyWorkflowEditorApplyJson"
      />
    </div>
  </Transition>
</template>

<script setup>
import { ref, reactive, watch, computed, onBeforeUnmount } from 'vue'
import { useAppStore } from '../stores/appStore'
import {
  useStoryImage,
  NAI_MODELS,
  NAI_SAMPLERS,
  NAI_RESOLUTIONS,
  UC_PRESETS,
  DEFAULT_NEGATIVE_PROMPT,
  OPENAI_COMPATIBLE_IMAGE_PROVIDERS
} from '../composables/useStoryImage'
import { DEFAULT_PORTRAIT_PROMPT_TEMPLATE } from '../composables/useCharacterPortrait'
import { useNotification } from '../composables/useNotification'
import { useDialog } from '../composables/useDialog'
import { soundManager } from '../utils/sound'
import { createImportedComfyWorkflowRecord, getComfyWorkflowExportFileName } from '../utils/comfyui-workflow'
import { createComfyWorkflowDataPngBlob, extractComfyWorkflowFromPng } from '../utils/comfyui-workflow-png'
import startBg from '../assets/start_bg.jpg'
import StoryImageGallery from './StoryImageGallery.vue'
import ComfyWorkflowEditorModal from './ComfyWorkflowEditorModal.vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'save'])
const store = useAppStore()
const {
  generateAndSave,
  getImageUrl,
  downloadImage,
  fetchComfyUIData,
  comfyUIData,
  getGenerationConfigError
} = useStoryImage()
const notification = useNotification()
const dialog = useDialog()

function cloneSerializableLocal(value, fallback = null) {
  if (value === undefined) return fallback
  try {
    return JSON.parse(JSON.stringify(value))
  } catch (error) {
    console.warn('克隆 ComfyUI 本地工作流状态失败，将回退到原值:', error)
    return fallback ?? value
  }
}

function createDefaultLocalComfyWorkflowState() {
  return {
    mode: 'preset',
    primaryFormat: '',
    primaryData: null,
    apiPrompt: null,
    uiWorkflow: null,
    summaryItems: [],
    meta: {
      source: '',
      fileName: '',
      fileBaseName: '',
      updatedAt: 0,
      nodeCount: 0,
      samplerCount: 0,
      formatLabel: '',
      editorUrl: '',
      dirty: false
    }
  }
}

function normalizeLocalComfyWorkflowState(value = null) {
  const defaults = createDefaultLocalComfyWorkflowState()
  const safeValue = value && typeof value === 'object' && !Array.isArray(value) ? value : {}

  return {
    ...defaults,
    ...safeValue,
    primaryData: cloneSerializableLocal(safeValue.primaryData, null),
    apiPrompt: cloneSerializableLocal(safeValue.apiPrompt, null),
    uiWorkflow: cloneSerializableLocal(safeValue.uiWorkflow, null),
    summaryItems: Array.isArray(safeValue.summaryItems) ? cloneSerializableLocal(safeValue.summaryItems, []) : [],
    meta: {
      ...defaults.meta,
      ...(safeValue.meta && typeof safeValue.meta === 'object' && !Array.isArray(safeValue.meta) ? safeValue.meta : {})
    }
  }
}

// 本地配置
const localConfig = reactive({
  engine: 'nai',
  apiKey: '',
  comfyUrl: 'http://localhost:8188',
  comfyModel: '',
  comfySampler: '',
  comfyScheduler: '',
  comfyVae: '',
  comfyLoras: [],
  comfyPositivePrompt: '',
  comfyNegativePrompt: '',
  comfyWorkflow: createDefaultLocalComfyWorkflowState(),
  model: 'nai-diffusion-4-5-curated',
  resolution: 'portrait',
  customWidth: 832,
  customHeight: 1216,
  sampler: 'k_euler_ancestral',
  steps: 28,
  scale: 5,
  positivePrompt: '',
  negativePrompt: '',
  openaiCompatibleProvider: 'openai',
  openaiCompatibleApiUrl: 'https://api.openai.com/v1',
  openaiCompatibleApiKey: '',
  openaiCompatibleModel: 'gpt-image-1',
  openaiCompatiblePositivePrompt: '',
  openaiCompatibleNegativePrompt: '',
  varietyPlus: false,
  cfgRescale: 0,
  qualityToggle: true,
  ucPreset: 4,
  seed: 0,
  noiseSchedule: 'karras',
  inlineImageEnabled: false,
  inlineImageRegex: 'image###([\\s\\S]+?)###',
  autoClickImageGen: false,
  characterPortraitEnabled: false,
  characterPortraitAutoUpdateEnabled: false,
  characterPortraitPromptTemplate: '',
  characterPortraitApiPresetId: ''
})

// 默认画像提示词占位符（截取前几行展示）
const defaultPortraitPromptPlaceholder = DEFAULT_PORTRAIT_PROMPT_TEMPLATE.substring(0, 200) + '...'

const openaiCompatibleProviderOptions = computed(() => {
  return Object.entries(OPENAI_COMPATIBLE_IMAGE_PROVIDERS).map(([value, info]) => ({
    value,
    ...info
  }))
})

const currentOpenAICompatibleProviderInfo = computed(() => {
  return OPENAI_COMPATIBLE_IMAGE_PROVIDERS[localConfig.openaiCompatibleProvider]
    || OPENAI_COMPATIBLE_IMAGE_PROVIDERS.custom
})

const currentGenerateConfigError = computed(() => getGenerationConfigError(localConfig))

function isKnownOpenAICompatibleModel(modelName) {
  return openaiCompatibleProviderOptions.value.some(option => option.modelPlaceholder === modelName)
}

function fillOpenAICompatibleDefaults({ forceApiUrl = false, syncKnownModel = false } = {}) {
  const providerInfo = currentOpenAICompatibleProviderInfo.value

  if (forceApiUrl || !localConfig.openaiCompatibleApiUrl) {
    localConfig.openaiCompatibleApiUrl = providerInfo.defaultApiUrl || ''
  }

  if (!localConfig.openaiCompatibleModel || (syncKnownModel && isKnownOpenAICompatibleModel(localConfig.openaiCompatibleModel))) {
    localConfig.openaiCompatibleModel = providerInfo.modelPlaceholder || ''
  }
}

function handleOpenAICompatibleProviderChange() {
  fillOpenAICompatibleDefaults({ forceApiUrl: true, syncKnownModel: true })
}

function setImageEngine(engine) {
  localConfig.engine = engine
  if (engine === 'openai_compatible') {
    fillOpenAICompatibleDefaults()
  }
  soundManager.playClick()
}

function getCurrentPositivePrompt() {
  if (localConfig.engine === 'comfyui') return localConfig.comfyPositivePrompt
  if (localConfig.engine === 'openai_compatible') return localConfig.openaiCompatiblePositivePrompt
  return localConfig.positivePrompt
}

function getCurrentNegativePrompt() {
  if (localConfig.engine === 'comfyui') return localConfig.comfyNegativePrompt
  if (localConfig.engine === 'openai_compatible') return localConfig.openaiCompatibleNegativePrompt
  return localConfig.negativePrompt || DEFAULT_NEGATIVE_PROMPT
}

function onResolutionPresetChange() {
  if (localConfig.resolution !== 'custom') {
    const res = NAI_RESOLUTIONS[localConfig.resolution]
    if (res) {
      localConfig.customWidth = res.width
      localConfig.customHeight = res.height
    }
  }
}

// UI 状态
const showApiKey = ref(false)
const isGenerating = ref(false)
const selectedNaiPresetId = ref('')
const generateError = ref('')
const isConnectingComfy = ref(false)
const newLoraName = ref('')
const previewUrl = ref(null)
const previewParams = ref(null)
const previewTask = ref(null)
const showGallery = ref(false)
const showFullPreview = ref(false)
const showComfyWorkflowEditor = ref(false)
const comfyWorkflowFileInput = ref(null)

const imageTaskCount = computed(() => (store.storyImageTasks || []).length)
const hasComfyWorkflowData = computed(() => {
  return Boolean(
    localConfig.comfyWorkflow?.primaryData
    || localConfig.comfyWorkflow?.apiPrompt
    || localConfig.comfyWorkflow?.uiWorkflow
  )
})
const isComfyWorkflowMode = computed(() => localConfig.comfyWorkflow?.mode === 'workflow')
const comfyWorkflowMeta = computed(() => localConfig.comfyWorkflow?.meta || {})
const comfyWorkflowSummaryItems = computed(() => {
  return Array.isArray(localConfig.comfyWorkflow?.summaryItems)
    ? localConfig.comfyWorkflow.summaryItems
    : []
})
const comfyWorkflowPrimaryPayload = computed(() => {
  if (localConfig.comfyWorkflow?.primaryFormat === 'standard_workflow' && localConfig.comfyWorkflow?.uiWorkflow) {
    return localConfig.comfyWorkflow.uiWorkflow
  }
  if (localConfig.comfyWorkflow?.primaryFormat === 'api_prompt' && localConfig.comfyWorkflow?.apiPrompt) {
    return localConfig.comfyWorkflow.apiPrompt
  }
  return localConfig.comfyWorkflow?.uiWorkflow || localConfig.comfyWorkflow?.apiPrompt || null
})
const comfyWorkflowVisualPayload = computed(() => {
  return localConfig.comfyWorkflow?.uiWorkflow
    ? cloneSerializableLocal(localConfig.comfyWorkflow.uiWorkflow, null)
    : null
})
const comfyWorkflowJsonText = computed(() => {
  const payload = comfyWorkflowVisualPayload.value || comfyWorkflowPrimaryPayload.value
  return payload ? JSON.stringify(payload, null, 2) : ''
})
const comfyWorkflowEditorPayload = computed(() => {
  return comfyWorkflowVisualPayload.value
})

// 同步数据
watch(() => props.visible, (newVal) => {
  if (newVal) {
    const cfg = store.globalConfig.storyImageConfig || {}
    localConfig.engine = cfg.engine || 'nai'
    localConfig.apiKey = cfg.apiKey || ''
    localConfig.comfyUrl = cfg.comfyUrl || 'http://localhost:8188'
    localConfig.comfyModel = cfg.comfyModel || ''
    localConfig.comfySampler = cfg.comfySampler || ''
    localConfig.comfyScheduler = cfg.comfyScheduler || ''
    localConfig.comfyVae = cfg.comfyVae || ''
    localConfig.comfyLoras = cfg.comfyLoras ? JSON.parse(JSON.stringify(cfg.comfyLoras)) : []
    localConfig.comfyPositivePrompt = cfg.comfyPositivePrompt || ''
    localConfig.comfyNegativePrompt = cfg.comfyNegativePrompt || ''
    localConfig.comfyWorkflow = normalizeLocalComfyWorkflowState(cfg.comfyWorkflow)
    localConfig.comfyWorkflow.meta.editorUrl = localConfig.comfyUrl || 'http://localhost:8188'
    localConfig.openaiCompatibleProvider = cfg.openaiCompatibleProvider || 'openai'
    localConfig.openaiCompatibleApiUrl = cfg.openaiCompatibleApiUrl || ''
    localConfig.openaiCompatibleApiKey = cfg.openaiCompatibleApiKey || ''
    localConfig.openaiCompatibleModel = cfg.openaiCompatibleModel || ''
    localConfig.openaiCompatiblePositivePrompt = cfg.openaiCompatiblePositivePrompt || ''
    localConfig.openaiCompatibleNegativePrompt = cfg.openaiCompatibleNegativePrompt || ''

    if (localConfig.engine === 'openai_compatible') {
      fillOpenAICompatibleDefaults()
    }
    
    // 如果配置了 ComfyUI 地址，尝试静默获取数据
    if (localConfig.engine === 'comfyui' && localConfig.comfyUrl && comfyUIData.value.models.length === 0) {
      fetchComfyUIData(localConfig.comfyUrl).catch(() => {})
    }
    if (localConfig.engine === 'openai_compatible') {
      fillOpenAICompatibleDefaults()
    }
    localConfig.model = cfg.model || 'nai-diffusion-4-5-curated'
    localConfig.resolution = cfg.resolution || 'portrait'
    localConfig.customWidth = cfg.customWidth ?? 832
    localConfig.customHeight = cfg.customHeight ?? 1216
    localConfig.sampler = cfg.sampler || 'k_euler_ancestral'
    localConfig.steps = cfg.steps ?? 28
    localConfig.scale = cfg.scale ?? 5
    localConfig.positivePrompt = cfg.positivePrompt || ''
    localConfig.negativePrompt = cfg.negativePrompt || ''
    localConfig.varietyPlus = cfg.varietyPlus ?? false
    localConfig.cfgRescale = cfg.cfgRescale ?? 0
    localConfig.qualityToggle = cfg.qualityToggle !== false
    localConfig.ucPreset = cfg.ucPreset ?? 4
    localConfig.seed = cfg.seed ?? 0
    localConfig.noiseSchedule = cfg.noiseSchedule || 'karras'
    localConfig.inlineImageEnabled = cfg.inlineImageEnabled ?? false
    localConfig.inlineImageRegex = cfg.inlineImageRegex === 'image###(.+?)###'
      ? 'image###([\\s\\S]+?)###'
      : (cfg.inlineImageRegex || 'image###([\\s\\S]+?)###')
    localConfig.autoClickImageGen = cfg.autoClickImageGen ?? false
    localConfig.characterPortraitEnabled = cfg.characterPortraitEnabled ?? false
    localConfig.characterPortraitAutoUpdateEnabled = cfg.characterPortraitAutoUpdateEnabled ?? false
    localConfig.characterPortraitPromptTemplate = cfg.characterPortraitPromptTemplate || ''
    localConfig.characterPortraitApiPresetId = cfg.characterPortraitApiPresetId || ''
    generateError.value = ''
  }
})

function getAgentState() {
  let activePanelId = 'settings.image_gen'
  let activePanelLabel = '文生图设置'

  if (showGallery.value) {
    activePanelId = 'settings.image_gen.gallery'
    activePanelLabel = '图片画廊'
  } else if (showFullPreview.value && previewUrl.value) {
    activePanelId = 'settings.image_gen.preview'
    activePanelLabel = '图片全屏预览'
  }

  return {
    activePanelId,
    activePanelLabel,
    engine: localConfig.engine,
    groups: [
      {
        label: '文生图功能',
        items: [
          { name: '基础配置', description: '切换引擎与生成参数' },
          { name: '图片画廊', description: '查看已生成图片任务' },
          { name: '全屏预览', description: previewUrl.value ? '当前存在预览图' : '当前暂无预览图' }
        ]
      }
    ]
  }
}

function openGalleryForAgent() {
  showGallery.value = true
  return '已打开图片画廊。'
}

function openPreviewForAgent() {
  if (!previewUrl.value) {
    throw new Error('当前没有可用的图片预览。')
  }
  showFullPreview.value = true
  return '已打开图片全屏预览。'
}

defineExpose({
  getAgentState,
  openGalleryForAgent,
  openPreviewForAgent
})

function applyNaiPreset() {
  if (!selectedNaiPresetId.value) return
  const preset = store.globalConfig.naiPromptPresets?.find(p => p.id === selectedNaiPresetId.value)
  if (preset) {
    localConfig.positivePrompt = preset.positivePrompt || ''
    localConfig.negativePrompt = preset.negativePrompt || ''
  }
}

async function saveNaiPreset() {
  const name = await dialog.prompt('请输入预设名称：')
  if (!name) return
  
  if (!store.globalConfig.naiPromptPresets) {
    store.globalConfig.naiPromptPresets = []
  }
  
  const newPreset = {
    id: 'nai_preset_' + Date.now(),
    name,
    positivePrompt: localConfig.positivePrompt,
    negativePrompt: localConfig.negativePrompt
  }
  
  store.globalConfig.naiPromptPresets.push(newPreset)
  store.saveGlobalData()
  selectedNaiPresetId.value = newPreset.id
  notification.show('预设已保存', 'success')
}

async function deleteNaiPreset() {
  if (!selectedNaiPresetId.value) return
  const confirmed = await dialog.confirm('确定要删除此预设吗？')
  if (!confirmed) return
  
  const index = store.globalConfig.naiPromptPresets?.findIndex(p => p.id === selectedNaiPresetId.value)
  if (index > -1) {
    store.globalConfig.naiPromptPresets.splice(index, 1)
    store.saveGlobalData()
    selectedNaiPresetId.value = ''
    notification.show('预设已删除', 'success')
  }
}

async function handleComfyConnect() {
  // 老 APK 兜底：先把 URL 输入框的 DOM 值刷回 reactive
  if (typeof flushPendingInputsToReactive === 'function') {
    flushPendingInputsToReactive()
    await new Promise(r => setTimeout(r, 0))
  }
  if (!localConfig.comfyUrl) return
  isConnectingComfy.value = true
  try {
    await fetchComfyUIData(localConfig.comfyUrl)
    localConfig.comfyWorkflow.meta.editorUrl = localConfig.comfyUrl
    notification.success('ComfyUI 连接成功，数据已刷新')
  } catch (e) {
    notification.error('ComfyUI 连接失败: ' + e.message)
  } finally {
    isConnectingComfy.value = false
  }
}

function buildWorkflowBaseName() {
  return String(
    comfyWorkflowMeta.value.fileBaseName
    || comfyWorkflowMeta.value.fileName
    || 'comfyui_workflow'
  ).replace(/\.[^.]+$/, '')
}

function applyImportedComfyWorkflow(record) {
  localConfig.comfyWorkflow = normalizeLocalComfyWorkflowState({
    ...record,
    mode: 'workflow',
    meta: {
      ...(record?.meta || {}),
      editorUrl: localConfig.comfyUrl || 'http://localhost:8188',
      dirty: false
    }
  })
}

async function importComfyWorkflowFromRaw(rawValue, source = 'json', fileName = '') {
  const record = createImportedComfyWorkflowRecord(rawValue, {
    objectInfo: comfyUIData.value.objectInfo || {},
    source,
    fileName
  })
  applyImportedComfyWorkflow(record)
  notification.success('已导入并应用 ComfyUI 工作流')
}

async function handleComfyWorkflowFileChange(event) {
  const file = event?.target?.files?.[0]
  if (!file) return

  try {
    const isPng = file.type === 'image/png' || /\.png$/i.test(file.name)
    if (isPng) {
      const extracted = await extractComfyWorkflowFromPng(file)
      await importComfyWorkflowFromRaw({
        workflow: extracted.workflow,
        prompt: extracted.prompt,
        meta: {
          ...(extracted.meta || {}),
          source: 'png',
          fileName: file.name
        }
      }, 'png', file.name)
    } else {
      const jsonText = await file.text()
      await importComfyWorkflowFromRaw(jsonText, 'json', file.name)
    }
  } catch (e) {
    notification.error(`工作流导入失败: ${e.message || '未知错误'}`)
  } finally {
    event.target.value = ''
  }
}

function triggerComfyWorkflowImport() {
  comfyWorkflowFileInput.value?.click()
}

function toggleComfyWorkflowMode() {
  if (!hasComfyWorkflowData.value) return
  localConfig.comfyWorkflow.mode = isComfyWorkflowMode.value ? 'preset' : 'workflow'
  notification.success(isComfyWorkflowMode.value ? '已启用 ComfyUI 工作流模式' : '已切回固定参数模式')
}

function clearComfyWorkflow() {
  localConfig.comfyWorkflow = createDefaultLocalComfyWorkflowState()
  localConfig.comfyWorkflow.meta.editorUrl = localConfig.comfyUrl || 'http://localhost:8188'
  notification.success('已清除 ComfyUI 工作流')
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function exportComfyWorkflowJson(kind = 'primary') {
  let payload = null
  let suffix = 'workflow'

  if (kind === 'api') {
    payload = localConfig.comfyWorkflow?.apiPrompt || null
    suffix = 'api_prompt'
  } else if (kind === 'workflow') {
    payload = localConfig.comfyWorkflow?.uiWorkflow || comfyWorkflowPrimaryPayload.value
    suffix = 'workflow'
  } else {
    payload = comfyWorkflowPrimaryPayload.value
  }

  if (!payload) {
    notification.error('当前没有可导出的工作流数据')
    return
  }

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' })
  downloadBlob(blob, getComfyWorkflowExportFileName(`${buildWorkflowBaseName()}_${suffix}`, 'json'))
}

async function exportComfyWorkflowPng() {
  if (!comfyWorkflowEditorPayload.value) {
    notification.error('当前没有可导出的工作流数据')
    return
  }

  try {
    const blob = await createComfyWorkflowDataPngBlob(comfyWorkflowEditorPayload.value, {
      title: comfyWorkflowMeta.value.fileName || 'ComfyUI 工作流',
      source: 'png_export',
      sourceLabel: comfyWorkflowMeta.value.fileName || comfyWorkflowMeta.value.formatLabel || 'PNG 导出'
    })
    downloadBlob(blob, getComfyWorkflowExportFileName(buildWorkflowBaseName(), 'png'))
  } catch (e) {
    notification.error(`PNG 导出失败: ${e.message || '未知错误'}`)
  }
}

function openComfyWorkflowEditor() {
  showComfyWorkflowEditor.value = true
}

async function handleComfyWorkflowEditorApplyJson(jsonText) {
  if (!String(jsonText || '').trim()) return
  try {
    const fileName = comfyWorkflowMeta.value.fileName || 'comfyui_editor.json'
    await importComfyWorkflowFromRaw(jsonText, 'editor', fileName)
    showComfyWorkflowEditor.value = false
  } catch (e) {
    notification.error(`编辑器回写失败: ${e.message || '未知错误'}`)
  }
}

function addComfyLora() {
  if (newLoraName.value) {
    localConfig.comfyLoras.push({
      name: newLoraName.value,
      strength_model: 1.0,
      strength_clip: 1.0
    })
    newLoraName.value = ''
  }
}

function removeComfyLora(index) {
  localConfig.comfyLoras.splice(index, 1)
}

// 生成图片
async function handleGenerate() {
  if (isGenerating.value || currentGenerateConfigError.value) return
  
  soundManager.playClick()
  isGenerating.value = true
  generateError.value = ''

  try {
    const result = await generateAndSave(getCurrentPositivePrompt(), {
      negativePrompt: getCurrentNegativePrompt()
    }, localConfig, () => {
      // 这里预留队列状态钩子
    })

    // 显示预览
    if (result && result.blob) {
      // 清除旧的预览 URL
      if (previewUrl.value) {
        URL.revokeObjectURL(previewUrl.value)
      }
      previewUrl.value = URL.createObjectURL(result.blob)
      previewParams.value = {
        model: result.model,
        width: result.width,
        height: result.height,
        steps: result.steps,
        seed: result.seed,
        scale: result.scale
      }
      previewTask.value = result
      soundManager.playSuccess()
    }
  } catch (e) {
    console.error('[ImageGen] 生成失败:', e)
    generateError.value = e.message || '生成失败'
    soundManager.playError()
  } finally {
    isGenerating.value = false
  }
}

function handleDownloadPreview() {
  if (previewTask.value) {
    downloadImage(previewTask.value)
  }
}

function clearPreview() {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value)
  }
  previewUrl.value = null
  previewParams.value = null
  previewTask.value = null
}

function handleClose() {
  soundManager.playClick()
  emit('close')
}

// 老 APK (captureInput:true) 兜底：强制把 DOM 中已输入但未同步到 v-model 的内容刷回 reactive
function flushPendingInputsToReactive() {
  try {
    const active = document.activeElement
    if (active && typeof active.blur === 'function') active.blur()
    const root = document.querySelector('.image-gen-settings-screen, .api-settings-screen')
    if (root) {
      const fields = root.querySelectorAll('input.text-input, textarea.text-input, textarea.prompt-textarea')
      fields.forEach(el => {
        try {
          el.dispatchEvent(new Event('input', { bubbles: true }))
          el.dispatchEvent(new Event('change', { bubbles: true }))
        } catch {}
      })
    }
  } catch (e) {
    console.warn('[ImageGenSettings] flushPendingInputsToReactive failed:', e)
  }
}

async function handleSave() {
  soundManager.playConfirm()

  // 修复老 APK captureInput 残留：保证 NAI Key / ComfyUI URL 等输入真正同步到 reactive
  flushPendingInputsToReactive()
  await new Promise(r => setTimeout(r, 0))

  store.globalConfig.storyImageConfig = {
    engine: localConfig.engine,
    apiKey: localConfig.apiKey,
    comfyUrl: localConfig.comfyUrl,
    comfyModel: localConfig.comfyModel,
    comfySampler: localConfig.comfySampler,
    comfyScheduler: localConfig.comfyScheduler,
    comfyVae: localConfig.comfyVae,
    comfyLoras: JSON.parse(JSON.stringify(localConfig.comfyLoras)),
    comfyPositivePrompt: localConfig.comfyPositivePrompt,
    comfyNegativePrompt: localConfig.comfyNegativePrompt,
    comfyWorkflow: cloneSerializableLocal(localConfig.comfyWorkflow, createDefaultLocalComfyWorkflowState()),
    model: localConfig.model,
    resolution: localConfig.resolution,
    customWidth: localConfig.customWidth,
    customHeight: localConfig.customHeight,
    sampler: localConfig.sampler,
    steps: localConfig.steps,
    scale: localConfig.scale,
    positivePrompt: localConfig.positivePrompt,
    negativePrompt: localConfig.negativePrompt,
    openaiCompatibleProvider: localConfig.openaiCompatibleProvider,
    openaiCompatibleApiUrl: localConfig.openaiCompatibleApiUrl,
    openaiCompatibleApiKey: localConfig.openaiCompatibleApiKey,
    openaiCompatibleModel: localConfig.openaiCompatibleModel,
    openaiCompatiblePositivePrompt: localConfig.openaiCompatiblePositivePrompt,
    openaiCompatibleNegativePrompt: localConfig.openaiCompatibleNegativePrompt,
    varietyPlus: localConfig.varietyPlus,
    cfgRescale: localConfig.cfgRescale,
    qualityToggle: localConfig.qualityToggle,
    ucPreset: localConfig.ucPreset,
    seed: localConfig.seed,
    noiseSchedule: localConfig.noiseSchedule,
    inlineImageEnabled: localConfig.inlineImageEnabled,
    inlineImageRegex: localConfig.inlineImageRegex,
    autoClickImageGen: localConfig.autoClickImageGen,
    characterPortraitEnabled: localConfig.characterPortraitEnabled,
    characterPortraitAutoUpdateEnabled: localConfig.characterPortraitAutoUpdateEnabled,
    characterPortraitPromptTemplate: localConfig.characterPortraitPromptTemplate,
    characterPortraitApiPresetId: localConfig.characterPortraitApiPresetId
  }

  await store.saveGlobalData()
  emit('save')
  emit('close')
}

onBeforeUnmount(() => {
  clearPreview()
})
</script>

<style scoped>
.image-settings-screen {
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

/* 主内容 - 与主题设置统一 600px */
.main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 600px;
  display: flex;
  flex-direction: column;
  padding: 20px;
  height: 90vh;
}

/* 标题区域 - 与主题设置统一 */
.header-section {
  text-align: center;
  margin-bottom: 20px;
  flex-shrink: 0;
}

.header-icon {
  width: 50px;
  height: 50px;
  margin: 0 auto 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 50%;
  box-shadow: 0 0 15px var(--gold-glow);
}

.page-title {
  font-size: 28px;
  color: var(--text-primary);
  margin: 0 0 5px;
  letter-spacing: 2px;
  font-weight: 300;
}

.page-subtitle {
  font-size: 11px;
  color: var(--text-dim);
  letter-spacing: 3px;
  margin-bottom: 10px;
  text-transform: uppercase;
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

/* 统一卡片 - 与主题设置一致 */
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

/* 面板内容 - 可滚动 */
.panel-content {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  scrollbar-width: thin;
  scrollbar-color: rgba(212, 168, 83, 0.3) transparent;
}

.panel-content::-webkit-scrollbar {
  width: 4px;
}

.panel-content::-webkit-scrollbar-track {
  background: transparent;
}

.panel-content::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.3);
  border-radius: 2px;
}

/* config-group 使用与主题设置一致的样式 */
.config-group {
  margin-bottom: 20px;
}

.group-title {
  font-size: 14px;
  color: var(--gold-primary);
  margin-bottom: 15px;
  border-bottom: 1px solid rgba(212, 168, 83, 0.2);
  padding-bottom: 5px;
}

.input-group {
  margin-bottom: 14px;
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
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  padding: 10px 12px;
  color: var(--text-primary);
  font-size: 13px;
  transition: all 0.3s;
  outline: none;
}

.text-input:focus {
  border-color: var(--gold-primary);
  box-shadow: 0 0 0 2px rgba(212, 168, 83, 0.15);
  background: rgba(0, 0, 0, 0.5);
}

.small-input {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(212, 168, 83, 0.2);
  color: var(--gold-primary);
  font-family: 'JetBrains Mono', monospace;
}

.input-hint {
  font-size: 11px;
  color: var(--text-dim);
  margin-top: 6px;
  line-height: 1.4;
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

/* Select */
.config-select-wrapper {
  position: relative;
}

.config-select-wrapper select {
  width: 100%;
  appearance: none;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  padding: 10px 32px 10px 12px;
  color: var(--text-primary);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
  outline: none;
}

.config-select-wrapper select:focus {
  border-color: var(--gold-primary);
}

.config-select-wrapper > i {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-dim);
  font-size: 10px;
  pointer-events: none;
}

/* Params Grid */
.params-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.param-control.full-width {
  grid-column: 1 / -1;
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
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
}

/* Toggles */
.toggle-row {
  display: flex;
  gap: 20px;
  margin-top: 15px;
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
  background: rgba(255, 255, 255, 0.1);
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
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.toggle-btn.active .toggle-thumb {
  left: 18px;
}

/* 提示词文本框 */
.prompt-textarea {
  width: 100%;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 12px;
  color: var(--text-primary);
  font-size: 13px;
  font-family: 'Consolas', monospace;
  line-height: 1.5;
  resize: vertical;
  min-height: 60px;
  transition: all 0.3s;
  outline: none;
}

.prompt-textarea:focus {
  border-color: var(--gold-primary);
  box-shadow: 0 0 0 2px rgba(212, 168, 83, 0.15);
  background: rgba(0, 0, 0, 0.5);
}

/* 生成按钮 */
.generate-section {
  margin: 15px 0;
  text-align: center;
}

.generate-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 12px 30px;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.2), rgba(212, 168, 83, 0.1));
  border: 1px solid rgba(212, 168, 83, 0.4);
  border-radius: 8px;
  color: var(--gold-primary);
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
  letter-spacing: 1px;
}

.generate-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.3), rgba(212, 168, 83, 0.15));
  box-shadow: 0 0 20px rgba(212, 168, 83, 0.2);
  transform: translateY(-2px);
}

.generate-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.generate-btn.generating {
  animation: pulse-glow 1.5s ease-in-out infinite;
}

@keyframes pulse-glow {
  0%, 100% { box-shadow: 0 0 10px rgba(212, 168, 83, 0.1); }
  50% { box-shadow: 0 0 25px rgba(212, 168, 83, 0.3); }
}

.generate-hint {
  font-size: 12px;
  color: var(--text-dim);
  margin-top: 8px;
}

.generate-error {
  font-size: 12px;
  color: #f87171;
  margin-top: 8px;
}

/* 预览区域 */
.preview-section {
  margin-top: 15px;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  overflow: hidden;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.preview-title {
  font-size: 13px;
  color: var(--gold-primary);
  display: flex;
  align-items: center;
  gap: 6px;
}

.preview-actions {
  display: flex;
  gap: 4px;
}

.preview-action-btn {
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 4px;
  font-size: 12px;
  transition: all 0.2s;
}

.preview-action-btn:hover {
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.1);
}

.preview-image-container {
  position: relative;
  cursor: zoom-in;
  display: flex;
  justify-content: center;
  padding: 10px;
  background: rgba(0, 0, 0, 0.2);
}

.preview-image {
  max-width: 100%;
  max-height: 250px;
  object-fit: contain;
  border-radius: 6px;
  transition: transform 0.3s;
}

.preview-image-container:hover .preview-image {
  transform: scale(1.02);
}

.preview-zoom-hint {
  position: absolute;
  bottom: 16px;
  right: 16px;
  background: rgba(0, 0, 0, 0.6);
  color: var(--text-dim);
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  opacity: 0;
  transition: opacity 0.2s;
}

.preview-image-container:hover .preview-zoom-hint {
  opacity: 1;
}

.preview-params {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 10px 14px;
}

.preview-params span {
  font-size: 10px;
  color: rgba(212, 168, 83, 0.7);
  background: rgba(212, 168, 83, 0.1);
  padding: 2px 8px;
  border-radius: 4px;
}

/* 右下角画廊按钮 */
.floating-gallery-btn {
  position: fixed;
  bottom: 30px;
  right: 30px;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: linear-gradient(135deg, #d4a853, #b8913c);
  border: 2px solid rgba(240, 216, 154, 0.4);
  color: #1a1510;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  cursor: pointer;
  box-shadow: 0 4px 15px rgba(212, 168, 83, 0.4), 0 0 30px rgba(212, 168, 83, 0.15);
  transition: all 0.3s ease;
  z-index: 100;
}

.floating-gallery-btn:hover {
  transform: scale(1.1) translateY(-2px);
  box-shadow: 0 6px 20px rgba(212, 168, 83, 0.5), 0 0 40px rgba(212, 168, 83, 0.25);
}

.gallery-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  background: #f87171;
  color: #fff;
  border-radius: 9px;
  font-size: 10px;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
}

/* 全屏预览 */
.full-preview-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.92);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  cursor: pointer;
}

.full-preview-image {
  max-width: 90vw;
  max-height: 90vh;
  object-fit: contain;
  border-radius: 4px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
  cursor: default;
}

.full-preview-close {
  position: absolute;
  top: 20px;
  right: 20px;
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  font-size: 24px;
  cursor: pointer;
  transition: color 0.2s;
}

.full-preview-close:hover {
  color: #fff;
}

.comfy-hidden-file-input {
  display: none;
}

.comfy-workflow-section {
  margin-top: 20px;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  padding: 15px;
}

.comfy-workflow-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.comfy-workflow-title {
  font-size: 13px;
  color: var(--gold-primary);
  font-weight: 600;
  letter-spacing: 1px;
}

.comfy-workflow-subtitle {
  margin-top: 4px;
  font-size: 11px;
  color: var(--text-dim);
  line-height: 1.5;
}

.workflow-mode-badge {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.04);
  color: var(--text-dim);
  font-size: 11px;
  white-space: nowrap;
}

.workflow-mode-badge.active {
  color: #86efac;
  border-color: rgba(74, 222, 128, 0.25);
  background: rgba(34, 197, 94, 0.12);
  box-shadow: inset 0 0 0 1px rgba(74, 222, 128, 0.06);
}

.workflow-toolbar,
.workflow-export-row,
.workflow-meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.workflow-toolbar {
  margin-bottom: 12px;
}

.workflow-status-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.28);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.workflow-pill {
  padding: 4px 9px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.9);
  font-size: 11px;
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.workflow-pill.subtle {
  color: var(--text-secondary);
  background: rgba(255, 255, 255, 0.04);
  border-color: rgba(255, 255, 255, 0.06);
}

.workflow-summary-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.workflow-summary-item {
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.summary-label {
  display: block;
  font-size: 11px;
  color: var(--text-dim);
  margin-bottom: 6px;
}

.summary-value {
  display: block;
  font-size: 12px;
  color: var(--text-primary);
  line-height: 1.6;
  word-break: break-word;
}

.workflow-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(0, 0, 0, 0.3);
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.workflow-action-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.14);
  color: var(--text-primary);
}

.workflow-action-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.workflow-action-btn.small {
  font-size: 11px;
}

.workflow-action-btn.danger {
  color: #fca5a5;
  border-color: rgba(248, 113, 113, 0.18);
  background: rgba(120, 30, 40, 0.22);
}

.workflow-action-btn.danger:hover:not(:disabled) {
  background: rgba(248, 113, 113, 0.12);
  border-color: rgba(248, 113, 113, 0.26);
  color: #fecaca;
}

.workflow-empty-state {
  padding: 12px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.28);
  border: 1px dashed rgba(255, 255, 255, 0.08);
  color: var(--text-dim);
  font-size: 12px;
  line-height: 1.6;
}

/* 底部操作栏 - 与主题设置统一 */
.action-bar {
  margin-top: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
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
  text-shadow: 0 0 10px rgba(255, 255, 255, 0.3);
}

.next-btn {
  color: var(--gold-primary);
  font-weight: 500;
}

.next-btn:hover {
  color: var(--gold-light);
  text-shadow: 0 0 10px var(--gold-glow);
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

.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

/* 自定义分辨率输入 */
.resolution-control {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.resolution-select {
  flex: 1;
}

.custom-resolution-inputs {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(212, 168, 83, 0.15);
  border-radius: 8px;
}

.res-input-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

.res-input-label {
  font-size: 10px;
  color: var(--text-dim);
  text-transform: uppercase;
  letter-spacing: 1px;
}

.res-input {
  text-align: center;
  font-family: 'JetBrains Mono', monospace;
  color: var(--gold-primary) !important;
  border-color: rgba(212, 168, 83, 0.2) !important;
  background: rgba(0, 0, 0, 0.3) !important;
}

.res-separator {
  color: var(--gold-primary);
  font-size: 18px;
  font-weight: bold;
  margin-top: 14px;
  opacity: 0.7;
}

/* 人物画像生成相关样式 */
.portrait-gen-settings {
  animation: fadeSlideDown 0.3s ease;
}

.reset-template-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  padding: 5px 12px;
  background: transparent;
  border: 1px solid rgba(212, 168, 83, 0.25);
  border-radius: 6px;
  color: var(--text-dim);
  font-size: 11px;
  cursor: pointer;
  transition: all 0.3s;
}

.reset-template-btn:hover {
  color: var(--gold-primary);
  border-color: rgba(212, 168, 83, 0.5);
  background: rgba(212, 168, 83, 0.08);
}

.portrait-flow-info {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 16px;
  padding: 14px 10px;
  background: rgba(212, 168, 83, 0.04);
  border: 1px solid rgba(212, 168, 83, 0.12);
  border-radius: 10px;
}

.flow-step {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}

.flow-icon {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(212, 168, 83, 0.12);
  border: 1px solid rgba(212, 168, 83, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gold-primary);
  font-size: 13px;
  flex-shrink: 0;
}

.flow-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.flow-title {
  font-size: 10px;
  color: var(--gold-primary);
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.flow-desc {
  font-size: 10px;
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.flow-arrow {
  color: rgba(212, 168, 83, 0.35);
  font-size: 10px;
  flex-shrink: 0;
}

/* 正文生图相关样式 */
.inline-image-settings {
  animation: fadeSlideDown 0.3s ease;
}

@keyframes fadeSlideDown {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.inline-code {
  display: inline;
  padding: 1px 5px;
  background: rgba(212, 168, 83, 0.12);
  border: 1px solid rgba(212, 168, 83, 0.2);
  border-radius: 3px;
  font-family: 'JetBrains Mono', 'Consolas', monospace;
  font-size: 11px;
  color: var(--gold-primary);
}

/* 引擎切换按钮 */
.engine-switch {
  display: flex;
  flex-wrap: wrap;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 8px;
  padding: 4px;
  margin-bottom: 20px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  gap: 4px;
}

.engine-btn {
  flex: 1 1 30%;
  min-width: 0;
  padding: 10px 12px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 13px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.engine-btn:hover {
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.05);
}

.engine-btn.active {
  color: var(--bg-dark);
  background: var(--gold-primary);
  font-weight: 500;
  box-shadow: 0 0 15px rgba(212, 168, 83, 0.3);
}

.engine-settings {
  animation: fadeSlideDown 0.3s ease;
}

.comfy-api-wrapper {
  display: flex;
  gap: 10px;
}

.comfy-api-wrapper .text-input {
  flex: 1;
}

.comfy-connect-btn {
  padding: 0 15px;
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 6px;
  color: var(--gold-primary);
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  white-space: nowrap;
}

.comfy-connect-btn:hover:not(:disabled) {
  background: rgba(212, 168, 83, 0.2);
}

.comfy-connect-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Lora 设置样式 */
.lora-section {
  margin-top: 20px;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  padding: 15px;
}

.lora-header {
  margin-bottom: 12px;
}

.lora-title {
  font-size: 13px;
  color: var(--gold-primary);
  font-weight: 600;
  letter-spacing: 1px;
}

.lora-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.lora-item {
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(0, 0, 0, 0.3);
  padding: 8px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.lora-select {
  flex: 2;
  min-width: 0;
}

.lora-weight {
  flex: 1;
  min-width: 0;
}

.lora-remove {
  background: transparent;
  border: none;
  color: #f87171;
  cursor: pointer;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s;
}

.lora-remove:hover {
  background: rgba(248, 113, 113, 0.1);
}

.lora-add-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 5px;
}

.add-lora-label {
  font-size: 12px;
  color: var(--gold-primary);
  white-space: nowrap;
}

.flex-1 {
  flex: 1;
}

.add-lora-btn {
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  color: var(--gold-primary);
  width: 36px;
  height: 36px;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.add-lora-btn:hover:not(:disabled) {
  background: rgba(212, 168, 83, 0.2);
}

.add-lora-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  border-color: rgba(255, 255, 255, 0.1);
  color: var(--text-dim);
}

/* 预设管理控件 */
.preset-controls {
  display: flex;
  gap: 10px;
  align-items: center;
}
.preset-select {
  flex: 1;
}
.preset-action-btn {
  width: 38px;
  height: 38px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(0, 0, 0, 0.3);
  color: var(--text-dim);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}
.preset-action-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
}
.preset-action-btn.save-btn:hover {
  color: #4ade80;
  border-color: rgba(74, 222, 128, 0.3);
}
.preset-action-btn.delete-btn:hover {
  color: #f87171;
  border-color: rgba(248, 113, 113, 0.3);
}

.comfy-other-settings {
  margin-top: 20px;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  padding: 15px;
}

.sub-title {
  font-size: 13px;
  color: var(--text-secondary);
  margin: 0 0 15px 0;
  font-weight: 500;
}

/* 响应式 */
@media (max-width: 768px) {
  .params-grid {
    grid-template-columns: 1fr;
  }

  .toggle-row {
    flex-direction: column;
    gap: 10px;
  }

  .floating-gallery-btn {
    bottom: 20px;
    right: 20px;
    width: 46px;
    height: 46px;
    font-size: 18px;
  }
}
</style>
