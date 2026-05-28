<template>
  <Transition name="settings">
    <div v-if="visible" class="memory-settings-screen">
      <div class="background-layer">
        <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
        <div class="bg-gradient"></div>
        <div class="bg-overlay"></div>
      </div>

      <div class="main-content">
        <div class="header-section">
          <div class="header-icon">
            <i class="fas fa-brain"></i>
          </div>
          <h2 class="page-title">记忆系统</h2>
          <p class="page-subtitle">COMPILED NARRATIVE MEMORY</p>
          <div class="title-decoration">
            <span class="deco-line"></span>
            <span class="deco-diamond"></span>
            <span class="deco-line"></span>
          </div>
        </div>

        <div class="settings-card">
          <div class="card-glow"></div>
          <div class="card-border"></div>
          <div class="card-frame">
            <div class="frame-corner corner-tl"></div>
            <div class="frame-corner corner-tr"></div>
            <div class="frame-corner corner-bl"></div>
            <div class="frame-corner corner-br"></div>
          </div>

          <div class="section-header">
            <div class="section-icon"><i class="fas fa-diagram-project"></i></div>
            <span class="section-title">记忆系统设置</span>
            <div class="section-actions">
              <button
                class="mode-switch-btn"
                type="button"
                :title="`切换记忆模式（当前：${memoryModeLabel}）`"
                @click="toggleMemoryMode"
              >
                <i class="fas fa-repeat"></i>
                <span>{{ memoryModeLabel }}</span>
              </button>
            </div>
          </div>

          <div class="control-content">
            <section class="section-block">
              <div class="block-header">
                <div>
                  <div class="block-title">记忆系统配置</div>
                  <div class="block-desc">{{ memoryConfigBlockDesc }}</div>
                </div>
                <button class="toggle-btn" :class="{ active: localConfig.enabled }" @click="toggleEnabled">
                  <div class="toggle-thumb"></div>
                </button>
              </div>

              <div class="config-grid memory-config-grid" :class="{ 'is-simple-mode': isSimpleMemoryMode }">
                <div class="config-panel write-config-panel">
                  <div class="panel-title">写入记忆层</div>
                  <div class="field-grid" :class="{ 'single-row-grid': isSimpleMemoryMode }">
                    <label class="field-group" v-if="!isSimpleMemoryMode">
                      <span class="field-label">热态主写入 API 预设</span>
                      <span class="field-hint">未单独设置时，跟随“主API设置”中的“记忆系统默认 API”。</span>
                      <select v-model="localConfig.apiPresetId" class="text-input">
                        <option :value="null">跟随记忆系统默认 API</option>
                        <option v-for="preset in apiPresets" :key="preset.id" :value="preset.id">
                          {{ preset.name }}
                        </option>
                      </select>
                    </label>

                    <label class="field-group" v-if="!isSimpleMemoryMode">
                      <span class="field-label">热态摘要保存 API 预设</span>
                      <span class="field-hint">未单独设置时，先跟随热态主写入 API；若主写入也未单配，则继续回退到记忆系统默认 API。</span>
                      <select v-model="localConfig.summaryApiPresetId" class="text-input">
                        <option :value="null">跟随热态主写入 API</option>
                        <option v-for="preset in apiPresets" :key="`summary-${preset.id}`" :value="preset.id">
                          {{ preset.name }}
                        </option>
                      </select>
                    </label>

                    <label class="field-group" v-if="!isSimpleMemoryMode">
                      <span class="field-label">对象候选精排 API 预设</span>
                      <span class="field-hint">未单独设置时，先跟随热态主写入 API；若主写入也未单配，则继续回退到记忆系统默认 API。</span>
                      <select v-model="localConfig.queryRerankApiPresetId" class="text-input">
                        <option :value="null">跟随热态主写入 API</option>
                        <option v-for="preset in apiPresets" :key="`query-rerank-${preset.id}`" :value="preset.id">
                          {{ preset.name }}
                        </option>
                      </select>
                    </label>

                    <label class="field-group" v-if="!isSimpleMemoryMode">
                      <span class="field-label">写入后保存摘要</span>
                      <select v-model="localConfig.saveSummaryAfterIngest" class="text-input">
                        <option :value="true">开启</option>
                        <option :value="false">关闭</option>
                      </select>
                    </label>

                    <label class="field-group" v-if="!isSimpleMemoryMode">
                      <span class="field-label">对象冲突检查</span>
                      <select v-model="localConfig.conflictJudgeEnabled" class="text-input">
                        <option :value="true">开启</option>
                        <option :value="false">关闭</option>
                      </select>
                    </label>

                    <label class="field-group" v-if="localConfig.conflictJudgeEnabled">
                      <span class="field-label">热态冲突检查 API 预设</span>
                      <span class="field-hint">未单独设置时，先跟随热态主写入 API；若主写入也未单配，则继续回退到记忆系统默认 API。</span>
                      <select v-model="localConfig.conflictJudgeApiPresetId" class="text-input">
                        <option :value="null">跟随热态主写入 API</option>
                        <option v-for="preset in apiPresets" :key="`conflict-${preset.id}`" :value="preset.id">
                          {{ preset.name }}
                        </option>
                      </select>
                    </label>

                    <label class="field-group">
                      <span class="field-label">近场原文轮对</span>
                      <input v-model.number="localConfig.recentTurnPairs" type="number" min="1" max="12" class="text-input" />
                    </label>

                    <label class="field-group">
                      <span class="field-label">编译上下文预算</span>
                      <input v-model.number="localConfig.compiledContextTokenBudget" type="number" min="-1" step="50" class="text-input" />
                    </label>

                    <label class="field-group" v-if="!isSimpleMemoryMode">
                      <span class="field-label">最小写入轮对</span>
                      <input v-model.number="localConfig.minBatchTurns" type="number" min="1" max="6" class="text-input" />
                    </label>

                    <label class="field-group" v-if="!isSimpleMemoryMode">
                      <span class="field-label">单次写入最大轮对</span>
                      <input v-model.number="localConfig.maxBatchTurns" type="number" min="-1" class="text-input" />
                    </label>

                    <label class="field-group" v-if="!isSimpleMemoryMode">
                      <span class="field-label">Checkpoint 间隔</span>
                      <input v-model.number="localConfig.checkpointInterval" type="number" min="1" max="60" class="text-input" />
                    </label>

                    <label class="field-group" v-if="!isSimpleMemoryMode">
                      <span class="field-label">老化倍率</span>
                      <span class="field-hint">默认 2，表示当前摘要 / 事件 / 线程的老化 age 阈值整体按现有基础翻倍。</span>
                      <input v-model.number="localConfig.agingMultiplier" type="number" min="1" max="12" step="1" class="text-input" />
                    </label>

                    <details class="field-group-collapsible" v-if="!isSimpleMemoryMode">
                      <summary class="field-group-collapsible-toggle">
                        <span class="field-label">候选池 Limit 配置</span>
                        <span class="field-hint">控制热态编译各层的候选上限与精排入选上限。展开可逐项调整。</span>
                      </summary>
                      <div class="field-grid" style="margin-top: 0; padding: 0;">
                        <label class="field-group">
                          <span class="field-label">热态线程直留</span>
                          <input v-model.number="localConfig.hotThreadLimit" type="number" min="1" max="20" class="text-input" />
                        </label>
                        <label class="field-group">
                          <span class="field-label">热态状态直留</span>
                          <input v-model.number="localConfig.hotStateLimit" type="number" min="1" max="30" class="text-input" />
                        </label>
                        <label class="field-group">
                          <span class="field-label">热态关系直留</span>
                          <input v-model.number="localConfig.hotRelationLimit" type="number" min="1" max="20" class="text-input" />
                        </label>
                        <label class="field-group">
                          <span class="field-label">热态事件直留</span>
                          <input v-model.number="localConfig.hotEventLimit" type="number" min="1" max="20" class="text-input" />
                        </label>
                        <label class="field-group">
                          <span class="field-label">热态实体直留</span>
                          <input v-model.number="localConfig.hotEntityLimit" type="number" min="1" max="20" class="text-input" />
                        </label>
                        <label class="field-group">
                          <span class="field-label">线程候选上限</span>
                          <input v-model.number="localConfig.threadCandidateLimit" type="number" min="1" max="40" class="text-input" />
                        </label>
                        <label class="field-group">
                          <span class="field-label">状态候选上限</span>
                          <input v-model.number="localConfig.stateCandidateLimit" type="number" min="1" max="60" class="text-input" />
                        </label>
                        <label class="field-group">
                          <span class="field-label">关系候选上限</span>
                          <input v-model.number="localConfig.relationCandidateLimit" type="number" min="1" max="40" class="text-input" />
                        </label>
                        <label class="field-group">
                          <span class="field-label">事件候选上限</span>
                          <input v-model.number="localConfig.eventCandidateLimit" type="number" min="1" max="60" class="text-input" />
                        </label>
                        <label class="field-group">
                          <span class="field-label">实体候选上限</span>
                          <input v-model.number="localConfig.entityCandidateLimit" type="number" min="1" max="40" class="text-input" />
                        </label>
                        <label class="field-group">
                          <span class="field-label">归档候选上限</span>
                          <input v-model.number="localConfig.archiveCandidateLimit" type="number" min="1" max="20" class="text-input" />
                        </label>
                        <label class="field-group">
                          <span class="field-label">精排候选总上限</span>
                          <span class="field-hint">送入 LLM 精排的候选对象总数上限。</span>
                          <input v-model.number="localConfig.rerankCandidateTotalLimit" type="number" min="4" max="60" class="text-input" />
                        </label>
                        <label class="field-group">
                          <span class="field-label">精排入选总上限</span>
                          <span class="field-hint">精排后最终进入编译结果的对象总数上限。</span>
                          <input v-model.number="localConfig.rerankSelectedTotalLimit" type="number" min="4" max="40" class="text-input" />
                        </label>
                      </div>
                    </details>
                  </div>
                </div>

                <div class="config-panel vector-config-panel" v-if="!isSimpleMemoryMode">
                  <div class="panel-title">向量化设置</div>
                  <div class="panel-desc">向量事实库与语义检索仅作为检索记忆层的长程补充。</div>
                  <div class="field-grid vector-field-grid">
                    <div class="toggle-row">
                      <div>
                        <div class="field-label">启用向量事实库</div>
                        <div class="field-hint">作为检索记忆层的长程补充，不再承担旧摘要链职责。</div>
                      </div>
                      <button class="toggle-btn" :class="{ active: localConfig.vectorEnabled }" @click="toggleVectorEnabled">
                        <div class="toggle-thumb"></div>
                      </button>
                    </div>

                    <div class="toggle-row">
                      <div>
                        <div class="field-label">启用语义检索</div>
                        <div class="field-hint">在向量召回前先分析"玩家输入 + 最近原始剧情 + 热编译摘要"，作为中间证据层使用。仅在向量事实库启用且热态覆盖不足触发冷态召回时生效。</div>
                      </div>
                      <button class="toggle-btn" :class="{ active: localConfig.semanticRetrieveEnabled, disabled: !localConfig.vectorEnabled }" :disabled="!localConfig.vectorEnabled" @click="toggleSemanticRetrieveEnabled">
                        <div class="toggle-thumb"></div>
                      </button>
                    </div>

                    <label class="field-group">
                      <span class="field-label">向量提取 API 预设</span>
                      <select v-model="localConfig.vectorExtractApiPresetId" class="text-input">
                        <option :value="null">跟随主写入 API</option>
                        <option v-for="preset in apiPresets" :key="`vec-extract-${preset.id}`" :value="preset.id">
                          {{ preset.name }}
                        </option>
                      </select>
                    </label>

                    <label class="field-group">
                      <span class="field-label">语义检索分析 API 预设</span>
                      <select v-model="localConfig.vectorRetrieveEnhanceApiPresetId" class="text-input">
                        <option :value="null">不单独指定</option>
                        <option v-for="preset in apiPresets" :key="`vec-rewrite-${preset.id}`" :value="preset.id">
                          {{ preset.name }}
                        </option>
                      </select>
                    </label>

                    <label class="field-group">
                      <span class="field-label">向量提取间隔</span>
                      <input v-model.number="localConfig.vectorExtractInterval" type="number" min="1" max="20" class="text-input" />
                    </label>

                    <label class="field-group">
                      <span class="field-label">检索模式</span>
                      <select v-model="localConfig.vectorRetrieveMode" class="text-input">
                        <option value="bi_encoder">Bi-Encoder</option>
                        <option value="retrieve_rerank">Retrieve + Rerank</option>
                      </select>
                    </label>

                    <label class="field-group">
                      <span class="field-label">最终注入数量</span>
                      <input v-model.number="localConfig.vectorRetrieveTopK" type="number" min="1" max="10" class="text-input" />
                    </label>

                    <label class="field-group">
                      <span class="field-label">粗排候选数</span>
                      <input v-model.number="localConfig.vectorRetrieveCandidateCount" type="number" min="1" max="50" class="text-input" />
                    </label>

                    <label class="field-group">
                      <span class="field-label">相似度阈值</span>
                      <input v-model.number="localConfig.vectorScoreThreshold" type="number" min="0" max="1" step="0.05" class="text-input" />
                    </label>

                    <label class="field-group">
                      <span class="field-label">Embedding API 地址</span>
                      <input v-model="localConfig.vectorApiUrl" type="text" class="text-input" placeholder="例如：https://api.openai.com/v1" />
                    </label>

                    <label class="field-group">
                      <span class="field-label">Embedding Key</span>
                      <input v-model="localConfig.vectorApiKey" type="password" class="text-input" placeholder="留空则跟随主配置" />
                    </label>

                    <label class="field-group">
                      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                        <span class="field-label" style="margin-bottom: 0;">Embedding 模型</span>
                        <span class="fetch-action" @click="fetchEmbeddingModels" :class="{ disabled: isFetchingEmbeddingModels }">
                          <i class="fas fa-sync-alt" :class="{ 'fa-spin': isFetchingEmbeddingModels }"></i>
                          {{ isFetchingEmbeddingModels ? '获取中...' : '获取模型' }}
                        </span>
                      </div>
                      <div v-if="fetchedEmbeddingModels.length > 0" style="margin-bottom: 8px;">
                        <select v-model="localConfig.vectorApiModel" class="text-input">
                          <option v-for="m in fetchedEmbeddingModels" :key="m" :value="m">{{ m }}</option>
                        </select>
                      </div>
                      <input v-else v-model="localConfig.vectorApiModel" type="text" class="text-input" placeholder="text-embedding-3-small" />
                      <div v-if="fetchEmbeddingModelsError" style="color: #ff6b6b; font-size: 12px; margin-top: 4px;">
                        <i class="fas fa-exclamation-triangle"></i> {{ fetchEmbeddingModelsError }}
                      </div>
                    </label>

                    <template v-if="localConfig.vectorRetrieveMode === 'retrieve_rerank'">
                      <label class="field-group">
                        <span class="field-label">Rerank API 地址</span>
                        <input v-model="localConfig.vectorRerankApiUrl" type="text" class="text-input" placeholder="例如：https://api.siliconflow.cn/v1/rerank" />
                      </label>

                      <label class="field-group">
                        <span class="field-label">Rerank Key</span>
                        <input v-model="localConfig.vectorRerankApiKey" type="password" class="text-input" placeholder="留空则跟随 Embedding Key" />
                      </label>

                      <label class="field-group">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                          <span class="field-label" style="margin-bottom: 0;">Rerank 模型</span>
                          <span class="fetch-action" @click="fetchRerankModels" :class="{ disabled: isFetchingRerankModels }">
                            <i class="fas fa-sync-alt" :class="{ 'fa-spin': isFetchingRerankModels }"></i>
                            {{ isFetchingRerankModels ? '获取中...' : '获取模型' }}
                          </span>
                        </div>
                        <div v-if="fetchedRerankModels.length > 0" style="margin-bottom: 8px;">
                          <select v-model="localConfig.vectorRerankModel" class="text-input">
                            <option v-for="m in fetchedRerankModels" :key="m" :value="m">{{ m }}</option>
                          </select>
                        </div>
                        <input v-else v-model="localConfig.vectorRerankModel" type="text" class="text-input" placeholder="BAAI/bge-reranker-v2-m3" />
                        <div v-if="fetchRerankModelsError" style="color: #ff6b6b; font-size: 12px; margin-top: 4px;">
                          <i class="fas fa-exclamation-triangle"></i> {{ fetchRerankModelsError }}
                        </div>
                      </label>

                      <label class="field-group">
                        <span class="field-label">启用 LLM 重排兜底</span>
                        <select v-model="localConfig.vectorRerankUseLlmFallback" class="text-input">
                          <option :value="true">开启</option>
                          <option :value="false">关闭</option>
                        </select>
                      </label>

                      <label class="field-group" v-if="localConfig.vectorRerankUseLlmFallback">
                        <span class="field-label">LLM 重排 API 预设</span>
                        <select v-model="localConfig.vectorRerankLlmApiPresetId" class="text-input">
                          <option :value="null">跟随主配置</option>
                          <option v-for="preset in apiPresets" :key="`rerank-llm-${preset.id}`" :value="preset.id">
                            {{ preset.name }}
                          </option>
                        </select>
                      </label>
                    </template>
                  </div>
                </div>

                <div class="config-panel retrieval-config-panel">
                  <div class="panel-title">检索记忆层</div>
                  <div class="panel-desc">发送前上下文记忆整理的生效项。</div>
                  <div class="field-grid retrieval-field-grid">
                    <label class="field-group">
                      <span class="field-label">上下文记忆整理 API 预设</span>
                      <span class="field-hint">用于发送前整理关键历史并直接生成可入模的上下文记忆正文；当前会参考候选记忆的标题、关键词与完整摘要正文。未单独设置时，跟随“主API设置”中的“记忆系统默认 API”。</span>
                      <select v-model="localConfig.retrievalApiPresetId" class="text-input">
                        <option :value="null">跟随记忆系统默认 API</option>
                        <option v-for="preset in apiPresets" :key="`retrieve-${preset.id}`" :value="preset.id">
                          {{ preset.name }}
                        </option>
                      </select>
                    </label>

                    <div class="toggle-row">
                      <div>
                        <div class="field-label">启用发送前检索规划</div>
                        <div class="field-hint">关闭后将跳过发送前上下文记忆整理这一步，直接沿用热编译结果与可选向量召回。</div>
                      </div>
                      <button class="toggle-btn" :class="{ active: localConfig.retrievalPlannerEnabled }" @click="localConfig.retrievalPlannerEnabled = !localConfig.retrievalPlannerEnabled">
                        <div class="toggle-thumb"></div>
                      </button>
                    </div>

                    <div class="toggle-row" style="margin-top: 12px;">
                      <span class="toggle-label">多轮检索</span>
                      <span class="field-hint" style="flex: 1; margin: 0 8px;">开启后检索规划器将进行多轮检索，AI 可判断是否需要继续检索以补全遗漏记忆。默认关闭。</span>
                      <button class="toggle-btn" :class="{ active: localConfig.multiRoundEnabled }" @click="localConfig.multiRoundEnabled = !localConfig.multiRoundEnabled">
                        <div class="toggle-thumb"></div>
                      </button>
                    </div>

                    <label class="field-group" v-if="localConfig.multiRoundEnabled">
                      <span class="field-label">最大检索轮数</span>
                      <span class="field-hint">多轮检索的最大轮数，AI 可能在达到上限前提前终止。建议 2~5 轮。</span>
                      <input type="number" v-model.number="localConfig.multiRoundMaxRounds" min="2" max="10" step="1" class="text-input" />
                    </label>

                    <label class="field-group">
                      <span class="field-label">关键词补召回阈值（%）</span>
                      <span class="field-hint">检索规划结束后，若某条未被选中的候选记忆，其自身关键词被本次检索关键词命中的百分比达到此阈值，则自动追加到最终正文的【补充记忆】段。设为 0 表示关闭，推荐 50。</span>
                      <input type="number" v-model.number="localConfig.keywordRecallThreshold" min="0" max="100" step="1" class="text-input" />
                    </label>

                    <label class="field-group">
                      <span class="field-label">检索规划完整候选上限</span>
                      <span class="field-hint">发送完整摘要的候选记忆条数上限；摘要历史概览也遵循同一规则。默认 200，超出的远层记忆只发送 ID、标题与关键词。</span>
                      <input type="number" v-model.number="localConfig.plannerCandidateLimit" min="1" step="1" class="text-input" />
                    </label>

                    <label class="field-group">
                      <span class="field-label">检索规划标题候选上限</span>
                      <span class="field-hint">超出完整候选上限后，仅发送标题的候选记忆条数上限。-1 表示无上限，所有超出的候选均以标题形式保留。</span>
                      <input type="number" v-model.number="localConfig.plannerTitleOnlyLimit" min="-1" max="500" step="8" class="text-input" />
                    </label>

                    <label class="field-group">
                      <span class="field-label">本地回退标题策略</span>
                      <span class="field-hint">仅在整理器未返回完整上下文记忆、也未返回可解析的摘要 ID 时，才用于本地后备选择。</span>
                      <select v-model="localConfig.titleReplacementStrategy" class="text-input">
                        <option value="title_to_summary">标题 → 摘要</option>
                        <option value="auto">自动决策</option>
                      </select>
                    </label>

                  </div>
                </div>
              </div>
            </section>

            <div class="divider"></div>

            <section class="section-block" v-if="!isSimpleMemoryMode">
              <div class="block-header">
                <div>
                  <div class="block-title">记忆系统提示词</div>
                  <div class="block-desc">旧小总结 / 大总结 / 审计提示词已彻底移除，只保留新系统对象写入与召回提示词。</div>
                </div>
              </div>

              <div class="prompt-card-list">
                <div v-for="section in promptSections" :key="section.key" class="prompt-card">
                  <button class="prompt-card-header" @click="togglePromptSection(section.key)">
                    <div>
                      <div class="prompt-card-title">{{ section.label }}</div>
                      <div class="prompt-card-desc">{{ section.description }}</div>
                    </div>
                    <div class="prompt-card-actions">
                      <button class="text-btn small" @click.stop="resetPromptTemplate(section.key)">默认</button>
                      <i class="fas fa-chevron-right arrow" :class="{ rotated: promptSectionExpanded[section.key] }"></i>
                    </div>
                  </button>
                  <div v-show="promptSectionExpanded[section.key]" class="prompt-card-body">
                    <textarea
                      v-model="localPromptTemplates[section.key]"
                      class="prompt-textarea"
                      rows="10"
                      :placeholder="`请输入 ${section.label}`"
                    ></textarea>
                  </div>
                </div>
              </div>
            </section>

            <div class="divider"></div>

            <section class="section-block">
              <div class="block-header">
                <div>
                  <div class="block-title">运行态图谱</div>
                </div>
                <div class="toolbar-actions runtime-primary-actions">
                  <button
                    class="text-btn small"
                    :disabled="isExportingMemoryPack || isImportingMemoryPack"
                    @click="openMemoryExportPicker"
                  >
                    <i class="fas fa-file-export"></i> 导出记忆
                  </button>
                  <button
                    class="text-btn small"
                    :disabled="isExportingMemoryPack || isImportingMemoryPack"
                    @click="triggerMemoryImport"
                  >
                    <i class="fas fa-file-import"></i> 导入记忆
                  </button>
                  <button class="text-btn small" @click="refreshCompiledNarrativePreview">
                    <i class="fas fa-rotate"></i> 刷新编译
                  </button>
                  <button class="text-btn small" @click="clearCompiledNarrativePreview">
                    <i class="fas fa-eraser"></i> 清空预览
                  </button>
                </div>
              </div>

              <div class="pill-grid">
                <div class="stat-pill">
                  <span class="pill-label">模式</span>
                  <strong>{{ localConfig.enabled ? '已启用' : '已关闭' }}</strong>
                </div>
                <div class="stat-pill">
                  <span class="pill-label">对象总量</span>
                  <strong>{{ narrativeRuntimeStats.totalObjects }}</strong>
                </div>
                <div class="stat-pill">
                  <span class="pill-label">写入游标</span>
                  <strong>{{ narrativeRuntimeStats.lastIngestCursor }}</strong>
                </div>
                <div class="stat-pill">
                  <span class="pill-label">Mutation</span>
                  <strong>{{ narrativeRuntimeStats.mutationCount }}</strong>
                </div>
                <div class="stat-pill">
                  <span class="pill-label">Checkpoint</span>
                  <strong>{{ narrativeRuntimeStats.checkpointCount }}</strong>
                </div>
                <div class="stat-pill" v-if="!isSimpleMemoryMode">
                  <span class="pill-label">向量事实</span>
                  <strong>{{ vectorMemoryList.length }}</strong>
                </div>
              </div>

              <MemoryRuntimeFlow
                :stages="runtimeFlowStages"
                :active-stage-id="runtimeFlowActiveStageId"
                :source-label="runtimeFlowSourceLabel"
                :saved-at="runtimeFlowSavedAt"
                :empty-text="runtimeFlowEmptyText"
                :auxiliary-details="runtimeFlowAuxiliaryDetails"
                :simple-mode="isSimpleMemoryMode"
                @select-stage="runtimeFlowActiveStageId = $event"
              />

              <div class="compiled-preview-grid">
                <div class="preview-card">
                  <div class="preview-card-header">
                    <span>最近摘要写入概览</span>
                    <div class="tag-list">
                      <span class="keyword-tag">其他角色 {{ (narrativeMemoryRuntime?.lastSummarySave?.applyResult?.otherCharacterCount || narrativeMemoryRuntime?.lastSummarySave?.applyResult?.eventCount) ?? 0 }}</span>
                      <span class="keyword-tag">玩家 {{ (narrativeMemoryRuntime?.lastSummarySave?.applyResult?.playerCount || narrativeMemoryRuntime?.lastSummarySave?.applyResult?.archiveCount) ?? 0 }}</span>
                      <span class="keyword-tag">物件 {{ (narrativeMemoryRuntime?.lastSummarySave?.applyResult?.itemCount || narrativeMemoryRuntime?.lastSummarySave?.applyResult?.vectorCount) ?? 0 }}</span>
                    </div>
                  </div>
                  <div class="meta-stack">
                    <div class="meta-line"><span>保存时间</span><strong>{{ formatDateTime(narrativeMemoryRuntime?.lastSummarySave?.savedAt) }}</strong></div>
                    <div class="meta-line"><span>源范围</span><strong>{{ formatRange(narrativeMemoryRuntime?.lastSummarySave?.sourceStartIndex, narrativeMemoryRuntime?.lastSummarySave?.sourceEndIndex) }}</strong></div>
                    <div class="meta-line"><span>其他角色记忆数</span><strong>{{ (narrativeMemoryRuntime?.lastSummarySave?.applyResult?.otherCharacterCount || narrativeMemoryRuntime?.lastSummarySave?.applyResult?.eventCount) ?? 0 }}</strong></div>
                    <div class="meta-line"><span>玩家记忆数</span><strong>{{ (narrativeMemoryRuntime?.lastSummarySave?.applyResult?.playerCount || narrativeMemoryRuntime?.lastSummarySave?.applyResult?.archiveCount) ?? 0 }}</strong></div>
                    <div class="meta-line"><span>物件记忆数</span><strong>{{ (narrativeMemoryRuntime?.lastSummarySave?.applyResult?.itemCount || narrativeMemoryRuntime?.lastSummarySave?.applyResult?.vectorCount) ?? 0 }}</strong></div>
                  </div>
                  <div class="summary-empty" style="margin: 0 16px 16px;">
                    摘要详情可点击下方 AI 回复原始层号查看；这里的层号按原始消息层号显示（例如 3、5、7），也可按该原始层号手动补写 / 重写摘要。
                  </div>
                  <div class="toolbar-actions" style="margin: 0 16px 12px;">
                    <button class="text-btn small" @click="openManualSummaryWritePrompt">
                      <i class="fas fa-pen-to-square"></i> 手动写入摘要
                    </button>
                  </div>
                  <div v-if="summaryLayerEntries.length" class="layer-list-container" style="margin: 0 16px 16px; padding-top: 12px; border-top: 1px solid var(--border-color);">
                    <div style="font-weight: bold; margin-bottom: 8px; color: var(--text-primary); font-size: 14px;">全部写入历史（共 {{ summaryLayerEntries.length }} 层）</div>
                    <div class="layer-pills" style="display: flex; flex-wrap: wrap; gap: 6px; max-height: 200px; overflow-y: auto;">
                      <button
                        v-for="entry in summaryLayerEntries"
                        :key="entry.key"
                        class="text-btn small"
                        @click="openSummaryHistoryLayer(entry.record, entry.assistantLayerLabel)"
                        :title="`AI 回复层 #${entry.assistantLayerLabel}｜消息范围 ${formatRange(entry.record?.sourceStartIndex, entry.record?.sourceEndIndex)}`"
                        style="padding: 2px 8px; font-size: 12px; border: 1px solid var(--border-color); border-radius: 12px; background: rgba(0,0,0,0.2);"
                      >
                        AI层 {{ entry.assistantLayerLabel }}
                      </button>
                    </div>
                  </div>
                </div>

                <div class="preview-card" v-if="isSimpleMemoryMode">
                  <div class="preview-card-header">
                    <span>最近检索规划概览</span>
                  </div>
                  <div class="meta-stack">
                    <div class="meta-line"><span>规划时间</span><strong>{{ formatDateTime(narrativeMemoryRuntime?.lastRetrievePlan?.plannedAt) }}</strong></div>
                    <div class="meta-line"><span>联合候选</span><strong>{{ narrativeMemoryRuntime?.lastRetrievePlan?.candidates?.length ?? 0 }}</strong></div>
                    <div class="meta-line"><span>摘要历史概览</span><strong>{{ narrativeMemoryRuntime?.lastRetrievePlan?.plannerSummaryHistoryCount ?? 0 }}</strong></div>
                    <div class="meta-line"><span>合计参考</span><strong>{{ (narrativeMemoryRuntime?.lastRetrievePlan?.candidates?.length ?? 0) + (narrativeMemoryRuntime?.lastRetrievePlan?.plannerSummaryHistoryCount ?? 0) }}</strong></div>
                    <div class="meta-line"><span>选中标题</span><strong>{{ formatArray(narrativeMemoryRuntime?.lastRetrievePlan?.selectedTitles) }}</strong></div>
                    <div class="meta-line"><span>选中模式</span><strong>{{ formatArray(narrativeMemoryRuntime?.lastRetrievePlan?.selectedModes) }}</strong></div>
                    <div class="meta-line"><span>补充记忆</span><strong>{{ narrativeMemoryRuntime?.lastRetrievePlan?.keywordRecallCount || 0 }} 项</strong></div>
                    <template v-if="narrativeMemoryRuntime?.lastRetrievePlan?.keywordRecallEntries?.length">
                      <div class="meta-line" style="flex-direction: column; align-items: flex-start; padding-left: 8px; font-size: 13px; color: var(--text-secondary);">
                        <div v-for="(entry, idx) in narrativeMemoryRuntime.lastRetrievePlan.keywordRecallEntries" :key="idx" style="margin-top: 4px; border-left: 2px solid var(--border-color); padding-left: 8px;">
                          <div style="font-weight: bold; color: var(--text-primary);">{{ entry.title }} ({{ entry.hitPercent }}%)</div>
                          <div>命中 {{ entry.matchCount }} 个 / 总计 {{ entry.totalKeywordsCount }} 个</div>
                          <div>命中词：{{ entry.matchedTerms && entry.matchedTerms.length ? entry.matchedTerms.join('、') : '—' }}</div>
                        </div>
                      </div>
                    </template>
                    <div class="meta-line"><span>替换策略</span><strong>{{ stringifyValue(narrativeMemoryRuntime?.lastRetrievePlan?.strategy) }}</strong></div>
                    <template v-if="narrativeMemoryRuntime?.lastRetrievePlan?.multiRoundEnabled">
                      <div class="meta-line"><span>多轮检索</span><strong>已启用（{{ narrativeMemoryRuntime?.lastRetrievePlan?.multiRoundCount || 0 }} / {{ narrativeMemoryRuntime?.lastRetrievePlan?.multiRoundMaxRounds || 0 }} 轮）</strong></div>
                      <div class="meta-line"><span>结束原因</span><strong>{{ narrativeMemoryRuntime?.lastRetrievePlan?.multiRoundEndReason === 'ai_decided_sufficient' ? 'AI 判断已充分' : (narrativeMemoryRuntime?.lastRetrievePlan?.multiRoundEndReason === 'max_rounds_reached' ? '已达最大轮数' : (narrativeMemoryRuntime?.lastRetrievePlan?.multiRoundEndReason || '—')) }}</strong></div>
                      <template v-if="Array.isArray(narrativeMemoryRuntime?.lastRetrievePlan?.multiRoundRounds)">
                        <div v-for="(round, idx) in narrativeMemoryRuntime.lastRetrievePlan.multiRoundRounds" :key="idx" class="meta-line" style="flex-direction: column; align-items: flex-start;">
                          <strong style="margin-bottom: 4px;">第 {{ round.round }} 轮{{ round.isFinalRound ? '（最后一轮）' : '' }}：选中 {{ round.selectedCount }} 项</strong>
                          <span style="font-size: 12px; color: var(--text-secondary); word-break: break-all;">{{ round.rawContentPreview || '（无原始回复）' }}</span>
                        </div>
                      </template>
                    </template>
                  </div>
                  <div class="summary-empty" style="margin: 0 16px 16px;">
                    完整请求与原始回复可在下方"摘要"标签页查看。
                  </div>
                </div>

                <div class="preview-card" v-else>
                  <div class="preview-card-header">
                    <span>向量提取概览</span>
                    <div class="toolbar-actions">
                      <button class="text-btn small" @click="openVectorExtractPicker">
                        <i class="fas fa-magic"></i> 手动提取
                      </button>
                    </div>
                  </div>
                  <div class="meta-stack">
                    <div class="meta-line"><span>事实库总量</span><strong>{{ vectorMemoryList.length }} 条</strong></div>
                    <div class="meta-line"><span>最近提取游标</span><strong>{{ narrativeMemoryRuntime?.lastVectorExtractLayer || runtimeState?.lastVectorExtractLayer || 0 }}</strong></div>
                    <div class="meta-line"><span>最近摘要生成</span><strong>{{ formatDateTime(narrativeMemoryRuntime?.lastSummarySave?.savedAt) }}</strong></div>
                  </div>
                  <div class="summary-empty" style="margin: 0 16px 16px;">
                    完整向量事实库可在下方"向量"标签页查看。
                  </div>
                </div>

                <div class="preview-card">
                  <div class="preview-card-header">
                    <span>热态同步概览</span>
                    <div class="toolbar-actions">
                      <button class="text-btn small" @click="handleRebuildNarrativeRuntime" :disabled="isRebuildingNarrativeRuntime">
                        <i class="fas fa-arrows-rotate"></i>
                        {{ isRebuildingNarrativeRuntime ? '重建中...' : '一键重建' }}
                      </button>
                    </div>
                  </div>
                  <div class="meta-stack">
                    <div class="meta-line"><span>热态落后层数</span><strong>{{ narrativeIngestStatus.pendingLayerCount ?? 0 }}</strong></div>
                    <div class="meta-line"><span>待写入消息数</span><strong>{{ narrativeIngestStatus.pendingCount ?? 0 }}</strong></div>
                    <div class="meta-line"><span>最近成功写入</span><strong>{{ formatDateTime(narrativeIngestStatus.lastIngestSuccessAt) }}</strong></div>
                    <div class="meta-line"><span>最近写入尝试</span><strong>{{ formatDateTime(narrativeIngestStatus.lastIngestAttemptAt) }}</strong></div>
                    <div class="meta-line"><span>最近重建时间</span><strong>{{ formatDateTime(narrativeIngestStatus.lastRebuildAt) }}</strong></div>
                    <div class="meta-line"><span>失败范围</span><strong>{{ formatRange(narrativeIngestStatus.lastFailure?.sourceStartIndex, narrativeIngestStatus.lastFailure?.sourceEndIndex) }}</strong></div>
                  </div>
                  <div class="summary-empty" style="margin: 0 16px 16px;">
                    {{ narrativeSyncStatusText }}
                  </div>
                  <div v-if="narrativeIngestStatus.lastFailure?.message" class="log-card" style="margin: 0 16px 16px;">
                    <div class="log-title">最近写入失败原因</div>
                    <pre class="mono-block">{{ narrativeIngestStatus.lastFailure.message }}</pre>
                  </div>
                </div>

                <div class="preview-card">
                  <div class="preview-card-header">
                    <span>摘要同步概览</span>
                  </div>
                  <div class="meta-stack">
                    <div class="meta-line"><span>摘要保存</span><strong>{{ summarySyncStatus.summaryEnabled ? '已启用' : '已关闭' }}</strong></div>
                    <div class="meta-line"><span>总记录数</span><strong>{{ summarySyncStatus.totalRecords }}</strong></div>
                    <div class="meta-line"><span>成功记录</span><strong>{{ summarySyncStatus.successCount }}</strong></div>
                    <div class="meta-line"><span>失败记录</span><strong>{{ summarySyncStatus.failedCount }}</strong></div>
                    <div class="meta-line"><span>待处理异常</span><strong>{{ summarySyncFailedLayerBadges.length }}</strong></div>
                    <div class="meta-line"><span>最近摘要时间</span><strong>{{ formatDateTime(summarySyncStatus.latestSuccessSavedAt) }}</strong></div>
                  </div>
                  <div class="summary-empty summary-sync-failure-shell" style="margin: 0 16px 16px;">
                    <div class="summary-sync-failure-title">异常摘要层</div>
                    <div v-if="summarySyncFailedLayerBadges.length > 0" class="summary-sync-failure-list">
                      <button
                        v-for="badge in summarySyncFailedLayerBadges"
                        :key="badge.key"
                        class="summary-sync-failure-badge"
                        :title="badge.error || '点击按该层原提示词重试摘要请求'"
                        :disabled="summaryRetryRecordKey === badge.recordKey"
                        @click="handleRetrySummaryRecord(badge)"
                      >
                        <i class="fas fa-triangle-exclamation"></i>
                        <span>{{ badge.label }}</span>
                      </button>
                    </div>
                    <div v-else class="summary-sync-failure-empty">
                      当前未发现摘要请求报错或空回的异常层。
                    </div>
                  </div>
                  <div class="summary-empty" style="margin: 0 16px 16px;">
                    {{ summarySyncOverviewText }}
                  </div>
                  <div v-if="summarySyncStatus.latestFailedError" class="log-card" style="margin: 0 16px 16px;">
                    <div class="log-title">最近失败原因</div>
                    <pre class="mono-block">{{ summarySyncStatus.latestFailedError }}</pre>
                  </div>
                </div>
              </div>

              <div class="runtime-toolbar">
                <input
                  v-model="runtimeSearch"
                  type="text"
                  class="text-input runtime-search"
                  placeholder="搜索当前图谱节点 / 标签 / 摘要关键词"
                />
                <div class="runtime-tabs">
                  <button
                    v-for="tab in visibleRuntimeTabs"
                    :key="tab.key"
                    class="runtime-tab-btn"
                    :class="{ active: activeRuntimeTab === tab.key }"
                    @click="activeRuntimeTab = tab.key"
                  >
                    {{ tab.label }}
                  </button>
                </div>
              </div>

              <div class="runtime-graph-shell">
                <div class="runtime-graph-meta">
                  <div class="runtime-graph-info">
                    <span class="runtime-graph-kicker">记忆图谱</span>
                    <span class="runtime-graph-caption">
                      当前标签：{{ activeRuntimeTabLabel }} ｜ 命中 {{ activeRuntimeTabCount }} 项
                    </span>
                  </div>
                </div>

                <MermaidGraphPanel
                  :key="runtimeGraphInstanceKey"
                  :graph-definition="runtimeGraphDefinition"
                  :node-details="runtimeGraphNodeDetails"
                  :title="`${activeRuntimeTabLabel}记忆图谱`"
                  :subtitle="runtimeGraphSubtitle"
                  :edit-button-title="`编辑${activeRuntimeTabLabel}原始内容`"
                  @edit-raw="openRuntimeRawEditor"
                />
              </div>
            </section>
          </div>
        </div>

        <div
          v-if="summaryLayerDialogVisible"
          class="runtime-editor-overlay"
          @click.self="closeSummaryHistoryLayerDialog"
        >
          <div class="runtime-editor-card" style="max-width: 980px; max-height: 88vh; overflow: hidden;">
            <div class="runtime-editor-header">
              <div class="runtime-editor-title-group">
                <div class="runtime-editor-title">AI 回复第 {{ selectedSummaryLayerNumber || '—' }} 层写入记忆</div>
                <div class="runtime-editor-subtitle">
                  显示该层保存的全部摘要记忆分类；每条记忆都支持单独编辑并保存。
                </div>
              </div>

              <button
                class="runtime-editor-close"
                type="button"
                title="关闭弹窗"
                @click="closeSummaryHistoryLayerDialog"
              >
                <i class="fas fa-xmark"></i>
              </button>
            </div>

            <div class="runtime-editor-body" style="display: flex; flex-direction: column; gap: 12px; min-height: 0; overflow-y: auto; overscroll-behavior: contain;">
              <div class="meta-stack" style="margin: 0;">
                <div class="meta-line"><span>保存时间</span><strong>{{ formatDateTime(selectedSummarySaveRecord?.savedAt) }}</strong></div>
                <div class="meta-line"><span>源范围</span><strong>{{ formatRange(selectedSummarySaveRecord?.sourceStartIndex, selectedSummarySaveRecord?.sourceEndIndex) }}</strong></div>
                <div class="meta-line"><span>状态</span><strong>{{ selectedSummarySaveRecord?.status || 'success' }}</strong></div>
                <div class="meta-line"><span>关键词</span><strong>{{ formatArray(selectedSummarySaveRecord?.keywords) }}</strong></div>
              </div>

              <div class="summary-empty" style="margin: 0;">
                各分类默认折叠；展开后可滚动查看。每条记忆右侧可直接编辑并保存。
              </div>

              <div v-if="selectedSummaryLayerSections.length > 0" style="display: flex; flex-direction: column; gap: 12px; padding-right: 4px;">
                <details
                  v-for="section in selectedSummaryLayerSections"
                  :key="section.key"
                  class="log-card"
                  style="margin: 0;"
                >
                  <summary class="log-title" style="cursor: pointer; user-select: none; display: flex; align-items: center; justify-content: space-between; gap: 12px;">
                    <span>{{ section.label }}（{{ section.items.length }}）</span>
                    <span style="font-size: 12px; color: var(--text-secondary); font-weight: 500;">点击展开</span>
                  </summary>
                  <div style="display: flex; flex-direction: column; gap: 10px; margin-top: 10px; max-height: 36vh; overflow-y: auto; overscroll-behavior: contain; padding-right: 4px;">
                    <div
                      v-for="(item, itemIndex) in section.items"
                      :key="`${section.key}_${item.id || item.title || itemIndex}`"
                      style="padding: 10px 12px; border: 1px solid var(--border-color); border-radius: 10px; background: rgba(0, 0, 0, 0.14);"
                    >
                      <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 6px;">
                        <div style="font-weight: 700; color: var(--text-primary); min-width: 0;">
                          {{ item.title || item.name || item.id || `条目 ${itemIndex + 1}` }}
                        </div>
                        <button
                          class="text-btn small"
                          type="button"
                          :disabled="summaryItemEditorSaving"
                          @click.stop="openSummaryItemEditor(section.key, itemIndex)"
                        >
                          <i class="fas fa-pen"></i> 编辑
                        </button>
                      </div>
                      <div v-if="item.summary || item.excerpt || item.fact" style="color: var(--text-secondary); line-height: 1.6; white-space: pre-wrap;">
                        {{ item.summary || item.excerpt || item.fact }}
                      </div>
                      <div v-if="Array.isArray(item.keywords) && item.keywords.length" class="tag-list" style="margin-top: 8px;">
                        <span v-for="keyword in item.keywords" :key="keyword" class="keyword-tag">{{ keyword }}</span>
                      </div>

                      <div
                        v-if="summaryItemEditor.sectionKey === section.key && summaryItemEditor.itemIndex === itemIndex"
                        style="margin-top: 12px; display: flex; flex-direction: column; gap: 10px;"
                      >
                        <textarea
                          v-model="summaryItemEditorText"
                          class="prompt-textarea runtime-editor-textarea"
                          spellcheck="false"
                          placeholder="请输入当前记忆的 JSON"
                          style="min-height: 160px; max-height: 28vh;"
                        ></textarea>
                        <div v-if="summaryItemEditorError" class="runtime-editor-error">
                          <i class="fas fa-triangle-exclamation"></i>
                          <span>{{ summaryItemEditorError }}</span>
                        </div>
                        <div class="runtime-editor-actions">
                          <button class="text-btn small" type="button" :disabled="summaryItemEditorSaving" @click="closeSummaryItemEditor">
                            <i class="fas fa-xmark"></i>
                            取消
                          </button>
                          <button class="text-btn small runtime-editor-save-btn" type="button" :disabled="summaryItemEditorSaving" @click="saveSummaryItemEdit">
                            <i class="fas fa-floppy-disk"></i>
                            {{ summaryItemEditorSaving ? '保存中...' : '保存该记忆' }}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </details>
              </div>
              <div v-else class="summary-empty" style="margin: 0;">
                该层暂无可展示的分类记忆。
              </div>
            </div>
          </div>
        </div>

        <div
          v-if="runtimeRawEditorVisible"
          class="runtime-editor-overlay"
          @click.self="closeRuntimeRawEditor"
        >
          <div class="runtime-editor-card">
            <div class="runtime-editor-header">
              <div class="runtime-editor-title-group">
                <div class="runtime-editor-title">{{ runtimeRawEditorLabel }}原始内容</div>
                <div class="runtime-editor-subtitle">直接编辑当前分类整组 JSON，保存后立即写回当前存档并刷新图谱。</div>
              </div>

              <button
                class="runtime-editor-close"
                type="button"
                title="关闭编辑"
                :disabled="runtimeRawEditorSaving"
                @click="closeRuntimeRawEditor"
              >
                <i class="fas fa-xmark"></i>
              </button>
            </div>

            <div class="runtime-editor-body">
              <div class="runtime-editor-hint">{{ runtimeRawEditorHint }}</div>
              <textarea
                v-model="runtimeRawEditorText"
                class="prompt-textarea runtime-editor-textarea"
                spellcheck="false"
                placeholder="请输入当前分类的原始 JSON 内容"
              ></textarea>
              <div v-if="runtimeRawEditorError" class="runtime-editor-error">
                <i class="fas fa-triangle-exclamation"></i>
                <span>{{ runtimeRawEditorError }}</span>
              </div>
              <div class="runtime-editor-actions">
                <button class="text-btn small" type="button" :disabled="runtimeRawEditorSaving" @click="closeRuntimeRawEditor">
                  <i class="fas fa-arrow-left"></i>
                  取消
                </button>
                <button class="text-btn small runtime-editor-save-btn" type="button" :disabled="runtimeRawEditorSaving" @click="saveRuntimeRawEditor">
                  <i class="fas fa-floppy-disk"></i>
                  {{ runtimeRawEditorSaving ? '保存中...' : '保存并刷新图谱' }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div
          v-if="memoryExportPickerVisible"
          class="memory-export-picker-overlay"
          @click.self="closeMemoryExportPicker"
        >
          <div class="memory-export-picker-dialog">
            <div class="memory-export-picker-header">
              <h3 class="memory-export-picker-title">导出记忆运行态</h3>
              <p class="memory-export-picker-desc">
                为当前存档选择导出格式。导出内容包含记忆运行态、向量事实、摘要历史与调试日志，但不包含剧情原文历史。
              </p>
            </div>

            <div class="memory-export-picker-options">
              <button
                type="button"
                class="memory-export-option-btn"
                :disabled="isExportingMemoryPack"
                @click="confirmMemoryExport('json')"
              >
                <div class="memory-export-option-icon">
                  <i class="fas fa-file-code"></i>
                </div>
                <div class="memory-export-option-copy">
                  <div class="memory-export-option-title">JSON 导出</div>
                  <div class="memory-export-option-desc">
                    导出为可读 JSON，适合备份、版本管理与手工检查。
                  </div>
                </div>
              </button>

              <button
                type="button"
                class="memory-export-option-btn"
                :disabled="isExportingMemoryPack"
                @click="confirmMemoryExport('png')"
              >
                <div class="memory-export-option-icon">
                  <i class="fas fa-file-image"></i>
                </div>
                <div class="memory-export-option-copy">
                  <div class="memory-export-option-title">PNG 导出</div>
                  <div class="memory-export-option-desc">
                    生成可分享的数据型 PNG，并在图片内部嵌入完整记忆运行态。
                  </div>
                </div>
              </button>
            </div>

            <div class="memory-export-picker-footer">
              <button
                type="button"
                class="memory-export-picker-cancel"
                :disabled="isExportingMemoryPack"
                @click="closeMemoryExportPicker"
              >
                {{ isExportingMemoryPack ? '导出中...' : '取消' }}
              </button>
            </div>
          </div>
        </div>

        <div
          v-if="vectorExtractPickerVisible"
          class="vector-extract-picker-overlay"
          @click.self="closeVectorExtractPicker"
        >
          <div class="vector-extract-picker-dialog parchment-texture">
            <div class="picker-inner-content">
              <div class="picker-header">
                <h3 class="picker-title">手动提取向量事实</h3>
                <p class="picker-desc">
                  选择一个层数区间进行强制提取。如果在该区间内已有旧的提取记录，它们将被替换。
                </p>
              </div>

              <div class="picker-body">
                <div class="input-row">
                  <label class="picker-field">
                    <span class="field-label">起始层数 (从 1 开始)</span>
                    <input v-model.number="vectorExtractStart" type="number" min="1" class="styled-input" />
                  </label>
                  <label class="picker-field">
                    <span class="field-label">结束层数 (按可提取层数计)</span>
                    <input v-model.number="vectorExtractEnd" type="number" min="1" class="styled-input" />
                  </label>
                </div>

                <div v-if="vectorExtractResultPreview" class="debug-panel">
                  <details class="debug-collapsible">
                    <summary class="debug-summary">
                      <div class="debug-status-row">
                        <span class="debug-label">调试信息 (点击展开)</span>
                        <span v-if="vectorExtractResultPreview.success" class="status-badge success">执行成功</span>
                        <span v-else class="status-badge error">执行失败</span>
                      </div>
                      <span class="debug-hint">{{ vectorExtractResultPreview.message }}</span>
                    </summary>
                    <div class="debug-content">
                      <div class="debug-card" v-if="vectorExtractResultPreview.rawResponse">
                        <div class="debug-card-title">AI 原始回复</div>
                        <pre class="debug-card-code">{{ vectorExtractResultPreview.rawResponse }}</pre>
                      </div>
                      <div class="debug-card" v-if="vectorExtractResultPreview.promptMessages">
                        <div class="debug-card-title">发送的提示词</div>
                        <pre class="debug-card-code">{{ formatPromptMessages(vectorExtractResultPreview.promptMessages) }}</pre>
                      </div>
                    </div>
                  </details>
                </div>
              </div>

              <div class="picker-footer">
                <button
                  type="button"
                  class="picker-btn-cancel"
                  :disabled="isExtractingVector"
                  @click="closeVectorExtractPicker"
                >
                  取消
                </button>
                <button
                  type="button"
                  class="picker-btn-submit"
                  :disabled="isExtractingVector"
                  @click="confirmVectorExtract"
                >
                  <span>{{ isExtractingVector ? '提取中...' : '开始提取' }}</span>
                  <i class="fas fa-magic" v-if="!isExtractingVector"></i>
                </button>
              </div>
            </div>
          </div>
        </div>

        <input
          ref="memoryImportInputRef"
          type="file"
          accept=".json,.png,application/json,image/png"
          class="hidden-file-input"
          @change="handleMemoryImportChange"
        />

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
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, reactive, computed, watch, toRaw } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import { useMemorySystem } from '../composables/useMemorySystem'
import { useApi } from '../composables/useApi'
import { useDialog } from '../composables/useDialog'
import MermaidGraphPanel from './MermaidGraphPanel.vue'
import MemoryRuntimeFlow from './MemoryRuntimeFlow.vue'
import {
  createDefaultNarrativePromptTemplates
} from '../utils/memory-prompts'
import { buildMemoryRuntimeGraphPayload } from '../utils/memory-mermaid'
import {
  createMemoryDataPngBlob,
  extractMemoryPackFromPng,
  getMemoryExportFileName,
  isMemoryPngFile
} from '../utils/memory-png'
import startBg from '../assets/start_bg.jpg'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'save'])
const store = useAppStore()
const memorySystem = useMemorySystem()
const dialog = useDialog()
const { fetchModels: apiFetchModels } = useApi()

const isFetchingEmbeddingModels = ref(false)
const fetchedEmbeddingModels = ref([])
const fetchEmbeddingModelsError = ref('')

async function fetchEmbeddingModels() {
  soundManager.playClick()
  isFetchingEmbeddingModels.value = true
  fetchEmbeddingModelsError.value = ''
  fetchedEmbeddingModels.value = []
  try {
    const url = localConfig.vectorApiUrl.trim()
    const key = localConfig.vectorApiKey.trim() || store.globalConfig.apiKeys?.[store.globalConfig.apiPresetId] || store.getApiConfig?.(null)?.key || ''
    if (!url || !key) {
      throw new Error('请先配置完整的 Embedding API 地址和对应 Key (如留空则需主预设有 Key)')
    }
    const models = await apiFetchModels(url, key)
    const filtered = models.filter(m => {
      const lower = m.toLowerCase()
      return (lower.includes('embed') || lower.includes('bge') || lower.includes('m3e') || lower.includes('text-')) && !lower.includes('rerank')
    })
    fetchedEmbeddingModels.value = filtered.length > 0 ? filtered : models
    if (fetchedEmbeddingModels.value.length === 0) {
      fetchEmbeddingModelsError.value = '未获取到任何可用模型'
    } else if (!localConfig.vectorApiModel && fetchedEmbeddingModels.value.length > 0) {
      localConfig.vectorApiModel = fetchedEmbeddingModels.value[0]
    }
  } catch (e) {
    console.error('获取 Embedding 模型失败:', e)
    fetchEmbeddingModelsError.value = e.message || '获取模型失败'
    soundManager.playError()
  } finally {
    isFetchingEmbeddingModels.value = false
  }
}

const isFetchingRerankModels = ref(false)
const fetchedRerankModels = ref([])
const fetchRerankModelsError = ref('')

async function fetchRerankModels() {
  soundManager.playClick()
  isFetchingRerankModels.value = true
  fetchRerankModelsError.value = ''
  fetchedRerankModels.value = []
  try {
    const url = localConfig.vectorRerankApiUrl.trim()
    const key = localConfig.vectorRerankApiKey.trim() || localConfig.vectorApiKey.trim() || store.globalConfig.apiKeys?.[store.globalConfig.apiPresetId] || store.getApiConfig?.(null)?.key || ''
    if (!url || !key) {
      throw new Error('请先配置完整的 Rerank API 地址和对应 Key')
    }
    const models = await apiFetchModels(url, key)
    const filtered = models.filter(m => m.toLowerCase().includes('rerank'))
    fetchedRerankModels.value = filtered.length > 0 ? filtered : models
    if (fetchedRerankModels.value.length > 0 && !localConfig.vectorRerankModel) {
      localConfig.vectorRerankModel = fetchedRerankModels.value[0]
    } else if (fetchedRerankModels.value.length === 0) {
      fetchRerankModelsError.value = '未获取到任何可用模型'
    }
  } catch (e) {
    console.error('获取 Rerank 模型失败:', e)
    fetchRerankModelsError.value = e.message || '获取模型失败'
    soundManager.playError()
  } finally {
    isFetchingRerankModels.value = false
  }
}

const DEFAULT_PROMPT_TEMPLATES = {
  ...createDefaultNarrativePromptTemplates()
}

const promptSections = [
  {
    key: 'ingest',
    label: '对象写入提示词',
    description: '把最新剧情批次写入 scene / thread / state / relation / event / entity。'
  },
  {
    key: 'summary',
    label: '摘要保存提示词',
    description: '主写入完成后，只总结本层剧情的新增推进，生成稳定标题与正文摘要，不再要求摘录。'
  },
  {
    key: 'retrievePlanner',
    label: '发送前上下文记忆整理提示词',
    description: '发送前会结合当前输入、最近原始剧情、热编译摘要，以及候选记忆的标题、关键词和完整摘要正文，整理输出最终上下文记忆。'
  },
  {
    key: 'multiRoundRetrievePlanner',
    label: '多轮检索提示词（非最后一轮）',
    description: '多轮检索模式下，非最后一轮使用此提示词。AI 会根据前序检索结果判断是否需要继续检索。支持 {{previousResults}}、{{currentRound}}、{{maxRounds}} 变量。'
  },
  {
    key: 'multiRoundRetrievePlannerFinal',
    label: '多轮检索提示词（最后一轮）',
    description: '多轮检索模式下，最后一轮使用此提示词。AI 必须基于所有前序检索结果整理出完整的上下文记忆。支持 {{previousResults}}、{{currentRound}}、{{maxRounds}} 变量。'
  },
  {
    key: 'queryRewrite',
    label: '编译查询改写提示词',
    description: '把当前输入重写为适合对象层召回与编译的查询包。'
  },
  {
    key: 'rerank',
    label: '对象候选精排提示词',
    description: '为线程、状态、关系、事件、实体候选做最终排序。'
  },
  {
    key: 'conflictJudge',
    label: '对象冲突裁决提示词',
    description: '判断新旧对象冲突时如何覆盖、失效、保留。'
  },
  {
    key: 'vectorExtract',
    label: '向量事实提取提示词',
    description: '把剧情提炼成长程向量事实库。'
  },
  {
    key: 'vectorQueryRewrite',
    label: '语义检索分析提示词',
    description: '在长程向量召回前，先分析玩家输入、最近原始剧情与热编译摘要。'
  },
  {
    key: 'vectorRerank',
    label: '向量候选重排提示词',
    description: '对长程向量候选做最终 LLM 兜底重排。'
  }
]

const runtimeTabs = [
  { key: 'scene', label: '场景' },
  { key: 'threads', label: '线程' },
  { key: 'states', label: '状态' },
  { key: 'relations', label: '关系' },
  { key: 'relationNetwork', label: '关系网' },
  { key: 'events', label: '事件' },
  { key: 'entities', label: '实体' },
  { key: 'archives', label: '归档' },
  { key: 'vector', label: '向量' },
  { key: 'summary', label: '摘要' },
  { key: 'mutations', label: '变更' },
  { key: 'checkpoints', label: '检查点' },
  { key: 'logs', label: '日志' }
]
const visibleRuntimeTabs = computed(() => {
  if (!isSimpleMemoryMode.value) return runtimeTabs
  return runtimeTabs.filter(tab => tab.key !== 'vector')
})

const localConfig = reactive({
  enabled: true,
  memoryMode: 'full',
  apiPresetId: null,
  summaryApiPresetId: null,
  queryRerankApiPresetId: null,
  conflictJudgeApiPresetId: null,
  conflictJudgeEnabled: false,
  retrievalApiPresetId: null,
  retrievalPlannerEnabled: false,
  multiRoundEnabled: false,
  multiRoundMaxRounds: 3,
  keywordRecallThreshold: 50,
  plannerCandidateLimit: 200,
  plannerTitleOnlyLimit: -1,
  recentTurnPairs: 3,
  compiledContextTokenBudget: -1,
  titleReplacementStrategy: 'title_to_summary',
  hotThreadLimit: 4,
  hotStateLimit: 5,
  hotRelationLimit: 3,
  hotEventLimit: 3,
  hotEntityLimit: 4,
  threadCandidateLimit: 10,
  stateCandidateLimit: 14,
  relationCandidateLimit: 10,
  eventCandidateLimit: 16,
  entityCandidateLimit: 10,
  archiveCandidateLimit: 6,
  rerankCandidateTotalLimit: 24,
  rerankSelectedTotalLimit: 16,
  retrievalSummaryBudget: 900,
  retrievalExcerptBudget: 500,
  minBatchTurns: 1,
  maxBatchTurns: -1,
  saveSummaryAfterIngest: true,
  retrievalPlannerReturnsTitlesOnly: true,
  retrievalPlannerAutoReplaceEnabled: true,
  checkpointInterval: 12,
  agingMultiplier: 2,
  maxHotEventCards: 200,
  vectorEnabled: false,
  semanticRetrieveEnabled: false,
  vectorExtractApiPresetId: null,
  vectorExtractInterval: 3,
  vectorRetrieveMode: 'bi_encoder',
  vectorRetrieveCandidateCount: 12,
  vectorRetrieveTopK: 3,
  vectorScoreThreshold: 0.3,
  vectorRetrieveEnhanceEnabled: false,
  vectorRetrieveEnhanceApiPresetId: null,
  vectorQueryContextWindow: 6,
  vectorRetrieveUseContextQuery: true,
  vectorRetrieveUseEntityQuery: true,
  vectorRetrieveDuplicateWindow: 6,
  vectorRetrieveMinImportance: 1,
  vectorRetrieveMaxPerType: 1,
  vectorApiUrl: '',
  vectorApiKey: '',
  vectorApiModel: 'text-embedding-3-small',
  vectorRerankApiUrl: '',
  vectorRerankApiKey: '',
  vectorRerankModel: '',
  vectorRerankUseLlmFallback: true,
  vectorRerankLlmApiPresetId: null
})

const localPromptTemplates = reactive({
  ingest: DEFAULT_PROMPT_TEMPLATES.ingest,
  summary: DEFAULT_PROMPT_TEMPLATES.summary,
  retrievePlanner: DEFAULT_PROMPT_TEMPLATES.retrievePlanner,
  multiRoundRetrievePlanner: DEFAULT_PROMPT_TEMPLATES.multiRoundRetrievePlanner,
  multiRoundRetrievePlannerFinal: DEFAULT_PROMPT_TEMPLATES.multiRoundRetrievePlannerFinal,
  queryRewrite: DEFAULT_PROMPT_TEMPLATES.queryRewrite,
  rerank: DEFAULT_PROMPT_TEMPLATES.rerank,
  conflictJudge: DEFAULT_PROMPT_TEMPLATES.conflictJudge,
  vectorExtract: DEFAULT_PROMPT_TEMPLATES.vectorExtract,
  vectorQueryRewrite: DEFAULT_PROMPT_TEMPLATES.vectorQueryRewrite,
  vectorRerank: DEFAULT_PROMPT_TEMPLATES.vectorRerank
})

const defaultExpandedPromptKeys = new Set([])
const promptSectionExpanded = reactive(
  Object.fromEntries(promptSections.map(section => [section.key, defaultExpandedPromptKeys.has(section.key)]))
)

const activeRuntimeTab = ref('scene')
const runtimeSearch = ref('')
const manualCompiledPreview = ref(null)
const runtimeGraphResetVersion = ref(0)
const runtimeRawEditorVisible = ref(false)
const runtimeRawEditorSaving = ref(false)
const runtimeRawEditorText = ref('')
const runtimeRawEditorError = ref('')
const runtimeRawEditorTabKey = ref('scene')
const memoryImportInputRef = ref(null)
const memoryExportPickerVisible = ref(false)
const isExportingMemoryPack = ref(false)
const isImportingMemoryPack = ref(false)
const vectorExtractPickerVisible = ref(false)
const vectorExtractStart = ref(0)
const vectorExtractEnd = ref(0)
const isExtractingVector = ref(false)
const vectorExtractResultPreview = ref(null)

const apiPresets = computed(() => {
  return Array.isArray(store.globalConfig?.apiPresets) ? store.globalConfig.apiPresets : []
})

const isSimpleMemoryMode = computed(() => localConfig.memoryMode === 'simple')
const memoryModeLabel = computed(() => (isSimpleMemoryMode.value ? '简单模式' : '满血模式'))
const memoryConfigBlockDesc = computed(() => (
  isSimpleMemoryMode.value
    ? '简单模式仅保留本地热态编译与记忆检索规划设置。'
    : '写入记忆层与向量化设置并列显示，下方为检索记忆层。'
))

const runtimeState = computed(() => {
  // 依赖 runtimeStoryHistoryVersion 触发重算：
  // persistGameState 使用 toRaw 绕过 Pinia 代理直接替换 gameGlobalVars 条目，
  // 导致此 computed 的旧响应式依赖失效；
  // 通过读取版本号建立新的依赖关系，在 bumpRuntimeStoryHistoryVersion() 后自动刷新。
  void (store.runtimeStoryHistoryVersion)
  const rawVars = toRaw(store.gameGlobalVars)
  const entry = rawVars.find(item => item.name === 'runtimeState')
  const value = entry?.value ?? toRaw(entry)?.value
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value
    : null
})

const isRebuildingNarrativeRuntime = ref(false)
const narrativeRuntimeSyncActionMessage = ref('')
const isRepairingSummaries = ref(false)
const summarySyncActionMessage = ref('')

const EMPTY_NARRATIVE_INGEST_STATUS = {
  totalMessages: 0,
  totalIngestibleCount: 0,
  processedIngestibleCount: 0,
  processedLayerCount: 0,
  pendingCount: 0,
  pendingLayerCount: 0,
  pendingStartIndex: null,
  pendingEndIndex: null,
  lastIngestCursor: 0,
  isLocked: false,
  lastFailure: null,
  lastIngestAttemptAt: 0,
  lastIngestSuccessAt: 0,
  lastRebuildAt: 0
}

const narrativeIngestStatus = computed(() => {
  if (!props.visible) return EMPTY_NARRATIVE_INGEST_STATUS
  return memorySystem.getNarrativeIngestStatus(runtimeState.value?.storyHistory || [])
})

const narrativeSyncStatusText = computed(() => {
  if (narrativeRuntimeSyncActionMessage.value) {
    return narrativeRuntimeSyncActionMessage.value
  }

  if (isRebuildingNarrativeRuntime.value) {
    return '正在从当前保留剧情重建叙事热态记忆，请稍候...'
  }

  if (narrativeIngestStatus.value.isLocked) {
    const pendingLayers = Math.max(0, Math.floor(Number(narrativeIngestStatus.value.pendingLayerCount) || 0))
    return pendingLayers > 0
      ? `当前有热态同步任务正在运行，仍有 ${pendingLayers} 层等待追平。`
      : '当前有热态同步任务正在运行，请稍候。'
  }

  const pendingLayers = Math.max(0, Math.floor(Number(narrativeIngestStatus.value.pendingLayerCount) || 0))
  if (pendingLayers > 0 && narrativeIngestStatus.value.lastFailure?.message) {
    return `热态写入曾失败，当前仍有 ${pendingLayers} 层等待补齐；发送前编译会继续自动追平。`
  }

  if (pendingLayers > 0) {
    return `热态常驻层当前落后 ${pendingLayers} 层；发送前编译会先自动追平。`
  }

  if (narrativeIngestStatus.value.lastFailure?.message) {
    return '最近一次热态写入失败已不再阻塞当前热态；后续发送会继续按最新剧情保持同步。'
  }

  return '热态记忆当前已与最新剧情保持同步。'
})

const narrativeMemoryRuntime = computed(() => {
  const runtime = runtimeState.value?.memoryRuntime
  return runtime && typeof runtime === 'object' && !Array.isArray(runtime) ? runtime : null
})

const EMPTY_SUMMARY_SYNC_STATUS = {
  summaryEnabled: false, totalRecords: 0, failedCount: 0, successCount: 0,
  hasTailGap: false, pendingRepairCount: 0, latestSuccessEndIndex: -1,
  latestSuccessSavedAt: 0, lastIngestCursor: 0, latestFailedError: ''
}

const summarySyncStatus = computed(() => {
  if (!props.visible) return EMPTY_SUMMARY_SYNC_STATUS
  return memorySystem.getNarrativeSummarySyncStatus(runtimeState.value?.storyHistory || [])
})

const summarySyncOverviewText = computed(() => {
  if (summarySyncActionMessage.value) return summarySyncActionMessage.value
  if (!summarySyncStatus.value.summaryEnabled) return '摘要保存功能已关闭，不会在热态写入后自动保存摘要。'
  if (summarySyncFailedLayerBadges.value.length > 0) {
    return '以下红色层号代表摘要请求已发起但空回或报错；点击对应层号可按该层原提示词重新发起请求。'
  }
  if (summarySyncStatus.value.totalRecords === 0) return '尚无摘要记录。'
  return '摘要保存当前未发现异常层。'
})

const vectorMemoryList = computed(() => {
  const list = Array.isArray(runtimeState.value?.vectorMemory) ? runtimeState.value.vectorMemory : []
  return [...list].sort((left, right) => Number(right.timestamp || 0) - Number(left.timestamp || 0))
})

const narrativeRuntimeStats = computed(() => {
  const runtime = narrativeMemoryRuntime.value
  const sceneCount = runtime?.sceneAnchor ? 1 : 0
  const threadCount = Array.isArray(runtime?.activeThreads) ? runtime.activeThreads.length : 0
  const stateCount = Array.isArray(runtime?.stateSlots) ? runtime.stateSlots.length : 0
  const relationCount = Array.isArray(runtime?.relationEdges) ? runtime.relationEdges.length : 0
  const eventCount = Array.isArray(runtime?.eventCards) ? runtime.eventCards.length : 0
  const entityCount = Array.isArray(runtime?.entityCards) ? runtime.entityCards.length : 0
  const archiveCount = Array.isArray(runtime?.archiveCards) ? runtime.archiveCards.length : 0
  const mutationCount = Array.isArray(runtime?.mutationLog) ? runtime.mutationLog.length : 0
  const checkpointCount = Array.isArray(runtime?.checkpoints) ? runtime.checkpoints.length : 0

  return {
    sceneCount,
    threadCount,
    stateCount,
    relationCount,
    eventCount,
    entityCount,
    archiveCount,
    mutationCount,
    checkpointCount,
    lastIngestCursor: Math.max(0, Math.floor(Number(runtime?.lastIngestCursor) || 0)),
    totalObjects: sceneCount + threadCount + stateCount + relationCount + eventCount + entityCount + archiveCount
  }
})

const narrativeSceneAnchorPreview = computed(() => narrativeMemoryRuntime.value?.sceneAnchor || null)

const compiledNarrativePreviewResult = computed(() => {
  if (manualCompiledPreview.value && typeof manualCompiledPreview.value === 'object') {
    return manualCompiledPreview.value
  }
  const lastCompiled = narrativeMemoryRuntime.value?.lastCompiledContext
  return lastCompiled && typeof lastCompiled === 'object' && !Array.isArray(lastCompiled)
    ? lastCompiled
    : null
})

const compiledNarrativePreviewText = computed(() => {
  return String(compiledNarrativePreviewResult.value?.compiledText || '')
})

const compiledNarrativePreviewMeta = computed(() => {
  const meta = compiledNarrativePreviewResult.value?.meta
  return meta && typeof meta === 'object' && !Array.isArray(meta) ? meta : {}
})

const runtimeFlowActiveStageId = ref('compile')

const runtimeFlowSnapshot = computed(() => {
  const snapshot = narrativeMemoryRuntime.value?.lastRuntimeFlow
  return snapshot && typeof snapshot === 'object' && !Array.isArray(snapshot)
    ? snapshot
    : null
})

function buildRuntimeFlowFallbackSnapshot(result = null, meta = {}, source = 'compiled_preview') {
  return {
    version: 1,
    savedAt: Math.max(0, Math.floor(Number(result?.compiledAt) || Date.now())),
    source,
    queryText: String(meta?.queryText || meta?.queryRewriteQuery?.inputText || '').trim(),
    recentTurnCount: Math.max(0, Math.floor(Number(meta?.includedRecentTurns) || 0)),
    compiledText: String(result?.compiledText || '').trim(),
    tokenEstimate: Math.max(0, Math.floor(Number(result?.tokenEstimate) || 0)),
    organizedContextMemory: String(meta?.retrievePlannerContextMemory || '').trim(),
    retrievedMemories: [],
    meta: cloneJsonValue(meta, {})
  }
}

function resolveRuntimeFlowSourceLabel(source = '') {
  switch (String(source || '').trim()) {
    case 'adventure_send':
      return '最近一次真实发送链（冒险纪行正文）'
    case 'game_main_send':
      return '最近一次真实发送链（主游戏正文）'
    case 'manual_preview':
      return '当前编译预览（仅热态编译）'
    case 'compiled_preview':
      return '最近编译结果回推'
    default:
      return '基于最近一次发送链或当前编译预览生成'
  }
}

function formatRuntimeFlowStatusLabel(status = 'idle') {
  switch (String(status || 'idle')) {
    case 'success':
      return '已完成'
    case 'fallback':
      return '本地回退'
    case 'suggestion':
      return '建议触发'
    case 'error':
      return '执行异常'
    default:
      return '未触发'
  }
}

function truncateRuntimeFlowText(value, maxLength = 180) {
  const text = String(value ?? '').trim()
  if (!text) return ''
  return text
}

function formatRuntimeFlowList(items = [], { emptyText = '—', limit = 8, mapper = (item) => item } = {}) {
  const safeItems = Array.isArray(items)
    ? items.map(mapper).filter(Boolean).slice(0, limit)
    : []
  if (safeItems.length === 0) return emptyText
  return safeItems.map((item, index) => `${index + 1}. ${item}`).join('\n')
}

function formatRetrievedMemoriesFlowText(memories = []) {
  if (!Array.isArray(memories) || memories.length === 0) {
    return '本轮未命中向量记忆。'
  }

  return memories
    .slice(0, 8)
    .map((item, index) => {
      const title = String(item?.title || item?.summary || item?.fact || item?.id || `候选 ${index + 1}`).trim()
      const score = Number.isFinite(Number(item?.score)) ? ` ｜ score=${Number(item.score).toFixed(2)}` : ''
      const summary = String(item?.summary || item?.fact || item?.excerpt || '').trim()
      return summary
        ? `${index + 1}. ${title}${score}\n${summary}`
        : `${index + 1}. ${title}${score}`
    })
    .join('\n\n')
}

function formatRuntimeFlowDebugContent(value, emptyText = '—') {
  if (typeof value === 'string') {
    const text = value.trim()
    return text || emptyText
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return emptyText
    const pretty = stringifyPrettyJson(value)
    return String(pretty || '').trim() || emptyText
  }

  if (value && typeof value === 'object') {
    if (Object.keys(value).length === 0) return emptyText
    const pretty = stringifyPrettyJson(value)
    return String(pretty || '').trim() || emptyText
  }

  if (value === 0 || value === false) {
    return String(value)
  }

  return emptyText
}

function formatRuntimeFlowCandidateSource(source = '') {
  const normalized = String(source || '').trim()
  if (!normalized) return '未知来源'

  const sourceMap = {
    hot_compiled_thread: '热态线程',
    hot_compiled_state: '热态状态',
    hot_compiled_relation: '热态关系',
    compiled_event: '热态事件',
    compiled_archive: '归档摘要',
    compiled_thread: '线程摘要',
    compiled_state: '状态槽',
    compiled_relation: '关系边',
    compiled_entity: '实体档案',
    vector_memory: '向量记忆'
  }

  return sourceMap[normalized] || normalized
}

function formatRuntimeFlowPlannerCandidates(candidates = [], totalCount = 0) {
  const list = Array.isArray(candidates)
    ? candidates.filter(item => item && typeof item === 'object' && !Array.isArray(item))
    : []

  if (list.length === 0) {
    return totalCount > 0
      ? `本轮共记录 ${totalCount} 条候选，但当前快照未保留逐条候选详情。`
      : '本轮未记录历史候选。'
  }

  return list.map((item, index) => {
    const lines = [
      `[${index + 1}] ${String(item.title || item.id || `候选 ${index + 1}`).trim() || `候选 ${index + 1}`}`,
      `- 来源：${formatRuntimeFlowCandidateSource(item.source)}`,
      `- 类型：${String(item.kind || item.type || 'unknown') || 'unknown'}`,
      `- 发送优先级：${Number.isFinite(Number(item.sendPriority)) ? Number(item.sendPriority) : '—'}`
    ]

    if (Number.isFinite(Number(item.sourceStartIndex)) || Number.isFinite(Number(item.sourceEndIndex))) {
      lines.push(`- 源范围：${formatRange(item.sourceStartIndex, item.sourceEndIndex)}`)
    }

    const summary = String(item.summary || '').trim()
    if (summary) {
      lines.push(`- 摘要：${summary}`)
    }

    const excerpt = String(item.excerpt || '').trim()
    if (excerpt && excerpt !== summary) {
      lines.push(`- 摘录：${excerpt}`)
    }

    return lines.join('\n')
  }).join('\n\n')
}

function buildRuntimeFlowAuxiliaryDetails(snapshot = null) {
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) return {}

  const meta = snapshot.meta && typeof snapshot.meta === 'object' && !Array.isArray(snapshot.meta)
    ? snapshot.meta
    : {}

  const plannerCandidates = Array.isArray(meta.retrievePlannerCandidates)
    ? meta.retrievePlannerCandidates
    : []

  const candidateCount = Math.max(
    plannerCandidates.length,
    Math.max(0, Math.floor(Number(meta.retrievePlannerCandidateCount) || 0))
  )
  const plannerSummaryHistoryCount = Math.max(
    0,
    Math.floor(Number(meta.retrievePlannerSummaryHistoryCount ?? meta.plannerSummaryHistoryCount) || 0)
  )
  const totalReferenceCount = candidateCount + plannerSummaryHistoryCount
  const selectedCount = Array.isArray(meta.retrievePlannerSelectedTitles)
    ? meta.retrievePlannerSelectedTitles.length
    : 0

  const sourceSummary = Object.entries(
    plannerCandidates.reduce((result, item) => {
      const key = formatRuntimeFlowCandidateSource(item?.source)
      result[key] = Number(result[key] || 0) + 1
      return result
    }, {})
  ).map(([label, count]) => `${label} ${count}`).join('、')

  return {
    history: {
      id: 'history',
      label: '历史候选',
      kicker: '桥接子节点',
      description: '发送前检索规划会在这里汇总热态编译、归档摘要与向量召回等历史候选，再决定哪些内容真正进入最终上下文。',
      chips: [
        candidateCount > 0 ? `联合候选 ${candidateCount} 项` : '',
        plannerSummaryHistoryCount > 0 ? `摘要历史 ${plannerSummaryHistoryCount} 项` : '',
        selectedCount > 0 ? `入选 ${selectedCount} 项` : ''
      ].filter(Boolean),
      metrics: [
        { label: '联合候选', value: candidateCount },
        { label: '摘要历史概览', value: plannerSummaryHistoryCount },
        { label: '合计参考', value: totalReferenceCount },
        { label: '入选标题', value: selectedCount },
        { label: '规划策略', value: meta.retrievePlannerStrategy || '—' },
        { label: '来源分布', value: sourceSummary || '—' }
      ],
      summary: totalReferenceCount > 0
        ? `本轮发送前检索规划共整理出 ${candidateCount} 条联合历史候选，并额外提供 ${plannerSummaryHistoryCount} 条摘要历史概览作为独立参考。`
        : '当前快照未记录可供发送前检索规划查看的历史候选。',
      blocks: [
        {
          label: '完整历史候选列表',
          content: formatRuntimeFlowPlannerCandidates(plannerCandidates, candidateCount),
          tone: 'strong'
        },
        {
          label: '本轮入选标题',
          content: formatRuntimeFlowList(meta.retrievePlannerSelectedTitles, { emptyText: '本轮未选中额外标题。' }),
          tone: 'subtle'
        }
      ]
    }
  }
}

function buildRuntimeFlowStages(snapshot = null) {
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) return []

  const meta = snapshot.meta && typeof snapshot.meta === 'object' && !Array.isArray(snapshot.meta)
    ? snapshot.meta
    : {}

  const queryText = String(snapshot.queryText || meta.queryText || meta.queryRewriteQuery?.inputText || '').trim()
  const recentTurnCount = Math.max(0, Math.floor(Number(snapshot.recentTurnCount || meta.includedRecentTurns) || 0))
  const compiledText = String(snapshot.compiledText || '').trim()
  const tokenEstimate = Math.max(0, Math.floor(Number(snapshot.tokenEstimate) || 0))
  const organizedContextMemory = String(snapshot.organizedContextMemory || meta.retrievePlannerContextMemory || '').trim()
  const retrievedMemories = Array.isArray(snapshot.retrievedMemories) ? snapshot.retrievedMemories : []
  const queryPackage = meta.queryRewriteQuery && typeof meta.queryRewriteQuery === 'object' && !Array.isArray(meta.queryRewriteQuery)
    ? meta.queryRewriteQuery
    : { inputText: queryText }
  const finalOutputText = organizedContextMemory || compiledText

  const includedThreadCount = Array.isArray(meta.includedThreadIds) ? meta.includedThreadIds.length : 0
  const includedStateCount = Array.isArray(meta.includedStateIds) ? meta.includedStateIds.length : 0
  const includedEventCount = Array.isArray(meta.includedEventIds) ? meta.includedEventIds.length : 0
  const includedEntityCount = Array.isArray(meta.includedEntityIds) ? meta.includedEntityIds.length : 0
  const rerankCandidateCount = Array.isArray(meta.queryRerankCandidateEntries)
    ? meta.queryRerankCandidateEntries.length
    : Math.max(0, Math.floor(Number(meta.focusedCandidateCount) || 0))
  const rerankSelectedCount = Array.isArray(meta.queryRerankSelectedEntries)
    ? meta.queryRerankSelectedEntries.length
    : 0

  const inputChips = []
  if (meta.ingestCatchUpUsed) inputChips.push('编译前追平')
  if (meta.ingestCatchUpSkipped) inputChips.push('跳过追平')
  if (meta.ingestCatchUpSuccess === false) inputChips.push('追平失败')

  const inputStatus = queryText ? 'success' : 'idle'
  const compileStatus = compiledText
    ? 'success'
    : (meta.ingestCatchUpSuccess === false ? 'fallback' : 'idle')

  const rewriteUsed = meta.queryRewriteUsed === true
  const semanticUsed = meta.semanticRetrieveUsed === true
  const rewriteStatus = rewriteUsed || semanticUsed ? 'success' : 'idle'

  const vectorTriggered = meta.vectorRecallTriggered === true
  const vectorSuggested = meta.suggestedVectorRecall === true
  const vectorStatus = vectorTriggered ? 'success' : (vectorSuggested ? 'suggestion' : 'idle')

  const plannerSource = String(meta.retrievePlannerContextSource || '').trim()
  const plannerUsed = meta.retrievePlannerUsed === true
  const plannerDisabled = plannerSource === 'disabled'
  const plannerFallback = meta.retrievePlannerFallback === true
  const plannerHasOutput = Boolean(
    (typeof meta.retrievePlannerRaw === 'string' && meta.retrievePlannerRaw.trim()) ||
    (typeof meta.retrievePlannerContextMemory === 'string' && meta.retrievePlannerContextMemory.trim()) ||
    (Array.isArray(meta.retrievePlannerSelectedTitles) && meta.retrievePlannerSelectedTitles.length > 0)
  )
  const plannerStatus = plannerUsed
    ? 'success'
    : plannerHasOutput
      ? (plannerFallback ? 'fallback' : 'success')
      : (plannerFallback ? 'fallback' : (plannerDisabled ? 'idle' : 'idle'))
  const plannerCandidateCount = Math.max(0, Math.floor(Number(meta.retrievePlannerCandidateCount) || 0))
  const plannerSummaryHistoryCount = Math.max(
    0,
    Math.floor(Number(meta.retrievePlannerSummaryHistoryCount ?? meta.plannerSummaryHistoryCount) || 0)
  )
  const plannerReferenceCount = plannerCandidateCount + plannerSummaryHistoryCount

  const outputStatus = finalOutputText ? 'success' : 'idle'
  const outputSourceLabel = organizedContextMemory
    ? (
        plannerUsed
          ? '检索规划注入'
          : (plannerFallback ? '本地回退整理' : '整理输出')
      )
    : '热态编译直出'

  const stages = [
    {
      id: 'input',
      label: '玩家输入',
      status: inputStatus,
      statusLabel: formatRuntimeFlowStatusLabel(inputStatus),
      caption: queryText ? '已捕获本轮查询与近场上下文窗口' : '暂无可用查询输入',
      description: '进入发送主链前的真实输入与追平信息，用于解释后续编译与检索链路为何触发。',
      metric: recentTurnCount ? `${recentTurnCount} 轮` : '等待输入',
      chips: inputChips,
      metrics: [
        { label: '最近轮数', value: recentTurnCount || '—' },
        { label: '追平前待写入', value: meta.ingestCatchUpUsed ? (meta.ingestCatchUpPendingLayersBefore ?? meta.ingestCatchUpPendingCountBefore ?? 0) : '—' },
        { label: '追平后待写入', value: meta.ingestCatchUpUsed ? (meta.ingestCatchUpPendingLayersAfter ?? meta.ingestCatchUpPendingCountAfter ?? 0) : '—' },
        { label: '追平批次', value: meta.ingestCatchUpUsed ? (meta.ingestCatchUpProcessedBatches ?? 0) : '—' }
      ],
      summary: truncateRuntimeFlowText(queryText, 220) || '本轮尚无稳定查询文本。',
      blocks: [
        { label: '本轮输入', content: queryText || '暂无查询文本。', tone: 'strong' },
        { label: '查询包', content: stringifyPrettyJson(queryPackage), tone: 'subtle' },
        { label: '追平结果', content: meta.ingestCatchUpSuccess === false ? (meta.ingestCatchUpFailure || '叙事热态追平失败。') : '本轮编译前追平正常。', tone: 'subtle' }
      ]
    },
    {
      id: 'compile',
      label: '热态编译',
      status: compileStatus,
      statusLabel: formatRuntimeFlowStatusLabel(compileStatus),
      caption: compiledText ? `热态覆盖分 ${meta.hotCoverageScore ?? 0}` : '本轮未生成可注入编译正文',
      description: '把 scene / thread / state / relation / event / entity 等热态对象重新编排成可直接进入主链的叙事上下文。',
      metric: tokenEstimate ? `≈${tokenEstimate} token` : '无输出',
      chips: [
        `线程 ${includedThreadCount}`,
        `状态 ${includedStateCount}`,
        `事件 ${includedEventCount}`,
        `实体 ${includedEntityCount}`
      ],
      metrics: [
        { label: '编译 Token', value: tokenEstimate || 0 },
        { label: '预算上限', value: localConfig.compiledContextTokenBudget || 0 },
        { label: '热态覆盖分', value: meta.hotCoverageScore ?? 0 },
        { label: '对象候选精排', value: meta.queryRerankUsed ? '已触发' : '未触发' }
      ],
      summary: compiledText
        ? `本轮热态编译共纳入线程 ${includedThreadCount}、状态 ${includedStateCount}、事件 ${includedEventCount}、实体 ${includedEntityCount}。`
        : '当前未生成可直接注入的热态编译正文。',
      blocks: [
        { label: '编译结果', content: compiledText || '暂无编译输出。', tone: 'strong' },
        {
          label: '发送提示词（对象候选精排）',
          content: meta.queryRerankPromptText || '本轮未触发对象候选精排，因此没有发送额外提示词。',
          tone: 'subtle',
          collapsible: true,
          summary: meta.queryRerankUsed ? '默认折叠，点击展开查看完整发送提示词。' : '本轮未触发对象候选精排。'
        },
        {
          label: '完整候选对象列表',
          content: formatRuntimeFlowDebugContent(
            meta.queryRerankCandidateEntries,
            '本轮没有可供对象候选精排的额外候选对象。'
          ),
          tone: 'subtle',
          collapsible: true,
          summary: rerankCandidateCount > 0
            ? `默认折叠，点击展开查看 ${rerankCandidateCount} 条完整候选对象。`
            : '本轮没有额外候选对象。'
        },
        {
          label: '完整入选结果',
          content: formatRuntimeFlowDebugContent(
            meta.queryRerankSelectedEntries,
            '本轮未产生对象候选精排入选结果。'
          ),
          tone: 'strong',
          collapsible: true,
          summary: rerankSelectedCount > 0
            ? `默认折叠，点击展开查看 ${rerankSelectedCount} 条入选结果。`
            : (meta.queryRerankUsed ? '对象候选精排未返回有效入选结果。' : '本轮未触发对象候选精排。')
        },
        {
          label: '最终编译对象快照',
          content: formatRuntimeFlowDebugContent(
            meta.compileSelectedSections,
            '暂无最终编译对象快照。'
          ),
          tone: 'subtle',
          collapsible: true,
          summary: '默认折叠，点击展开查看最终纳入 scene / thread / state / relation / event / entity / archive 的完整对象。'
        },
        { label: '对象候选精排原始回复', content: meta.queryRerankRaw || meta.queryRerankError || '本轮未触发对象候选精排。', tone: 'subtle' },
        { label: '掉落原因', content: formatArray(meta.droppedReasons), tone: 'subtle' }
      ]
    },
    {
      id: 'rewrite',
      label: '查询改写',
      status: rewriteStatus,
      statusLabel: rewriteUsed ? '已改写' : (semanticUsed ? '已分析' : formatRuntimeFlowStatusLabel(rewriteStatus)),
      caption: rewriteUsed ? '对象查询已改写进入冷态检索链' : (semanticUsed ? '已完成语义检索分析' : '本轮未触发额外查询分析'),
      description: '在进入冷态检索前，对查询包做对象改写与语义分析，决定接下来召回什么、如何召回。',
      metric: `${(Array.isArray(queryPackage?.entityTerms) ? queryPackage.entityTerms.length : 0) + (Array.isArray(queryPackage?.timeTerms) ? queryPackage.timeTerms.length : 0)} 焦点`,
      chips: [
        rewriteUsed ? '对象查询改写' : '',
        semanticUsed ? '语义检索分析' : '',
        queryPackage?.queryIntent ? `意图：${queryPackage.queryIntent}` : ''
      ].filter(Boolean),
      metrics: [
        { label: '改写输入', value: queryPackage?.inputText || '—' },
        { label: '改写意图', value: queryPackage?.queryIntent || '—' },
        { label: '实体焦点', value: formatArray(queryPackage?.entityTerms) },
        { label: '时间焦点', value: formatArray(queryPackage?.timeTerms) }
      ],
      summary: rewriteUsed
        ? '本轮已输出对象查询改写结果，并为后续冷态链路补充更聚焦的检索意图。'
        : (semanticUsed ? '本轮未做对象改写，但已完成语义检索分析。' : '本轮直接沿用原始查询进入后续步骤。'),
      blocks: [
        { label: '查询包', content: stringifyPrettyJson(queryPackage), tone: 'subtle' },
        { label: '对象查询改写原始回复', content: meta.queryRewriteRaw || '本轮未触发对象查询改写。', tone: 'strong' },
        { label: '语义检索分析原始回复', content: meta.semanticRetrieveRaw || '本轮未触发语义检索分析。', tone: 'subtle' }
      ]
    },
    {
      id: 'vector',
      label: '向量召回',
      status: vectorStatus,
      statusLabel: vectorTriggered ? '已召回' : (vectorSuggested ? '建议召回' : formatRuntimeFlowStatusLabel(vectorStatus)),
      caption: vectorTriggered
        ? (retrievedMemories.length > 0 ? `已命中 ${retrievedMemories.length} 条长程记忆` : '已触发，但本轮未命中向量记忆')
        : (vectorSuggested ? '当前编译建议补冷态召回' : '热态足够，本轮跳过冷态召回'),
      description: '根据热态覆盖度与改写结果，决定是否走向量事实库召回补冷态证据。',
      metric: vectorTriggered ? `${retrievedMemories.length} 条` : (vectorSuggested ? '建议' : '跳过'),
      chips: [
        semanticUsed ? '附带语义分析' : '',
        meta.suggestedVectorRecall ? '编译建议召回' : ''
      ].filter(Boolean),
      metrics: [
        { label: '建议冷态召回', value: meta.suggestedVectorRecall ? '是' : '否' },
        { label: '实际触发', value: vectorTriggered ? '已触发' : '未触发' },
        { label: '命中数量', value: retrievedMemories.length },
        { label: '语义分析', value: semanticUsed ? '已参与' : '未参与' }
      ],
      summary: vectorTriggered
        ? `本轮已执行冷态向量召回，共返回 ${retrievedMemories.length} 条候选。`
        : (vectorSuggested ? '当前编译结果认为热态覆盖不足，理论上建议补冷态召回。' : '当前热态覆盖充足，因此本轮跳过了冷态向量召回。'),
      blocks: [
        { label: '命中向量记忆', content: formatRetrievedMemoriesFlowText(retrievedMemories), tone: 'strong' }
      ]
    },
    {
      id: 'planner',
      label: '检索规划',
      status: plannerStatus,
      statusLabel: (plannerUsed || plannerHasOutput) ? '已触发' : (plannerDisabled ? '已关闭' : (plannerFallback ? '本地回退' : formatRuntimeFlowStatusLabel(plannerStatus))),
      caption: (plannerUsed || plannerHasOutput)
        ? `联合候选 ${plannerCandidateCount} 项｜摘要历史 ${plannerSummaryHistoryCount} 项`
        : (plannerDisabled ? '发送前检索规划已关闭' : (plannerFallback ? '规划器未产出有效结果，已回退本地策略' : '本轮未触发检索规划')),
      description: '发送前最后一道整理层，会把热态编译、冷态召回与摘要历史重新整理成真正送入主链的上下文记忆。',
      metric: (plannerUsed || plannerHasOutput)
        ? `${Array.isArray(meta.retrievePlannerSelectedTitles) ? meta.retrievePlannerSelectedTitles.length : 0} 项`
        : (plannerFallback ? '回退' : (plannerDisabled ? '关闭' : '跳过')),
      chips: [
        (plannerUsed || plannerHasOutput) ? '规划器已启用' : '',
        plannerFallback ? '本地标题策略回退' : '',
        plannerDisabled ? '规划器关闭' : '',
        meta.retrievePlannerMultiRoundEnabled ? `多轮检索 ${meta.retrievePlannerMultiRoundCount || 0}/${meta.retrievePlannerMultiRoundMaxRounds || 0}` : ''
      ].filter(Boolean),
      metrics: [
        { label: '联合候选', value: plannerCandidateCount },
        { label: '摘要历史概览', value: plannerSummaryHistoryCount },
        { label: '合计参考', value: plannerReferenceCount },
        { label: '规划策略', value: meta.retrievePlannerStrategy || '—' },
        { label: '上下文来源', value: plannerSource || '—' },
        { label: '选中模式', value: formatArray(meta.retrievePlannerSelectedModes) },
        { label: '补充记忆', value: `${meta.retrievePlannerSupplementCount ?? 0} 项` },
        ...(meta.retrievePlannerMultiRoundEnabled ? [
          { label: '多轮检索', value: `${meta.retrievePlannerMultiRoundCount || 0} / ${meta.retrievePlannerMultiRoundMaxRounds || 0} 轮` },
          { label: '结束原因', value: meta.retrievePlannerMultiRoundEndReason === 'ai_decided_sufficient' ? 'AI 判断已充分' : (meta.retrievePlannerMultiRoundEndReason === 'max_rounds_reached' ? '已达最大轮数' : (meta.retrievePlannerMultiRoundEndReason || '—')) }
        ] : [])
      ],
      summary: (plannerUsed || plannerHasOutput)
        ? `本轮规划器已整理 ${plannerCandidateCount} 条联合候选，并参考 ${plannerSummaryHistoryCount} 条摘要历史概览；最终选中 ${Array.isArray(meta.retrievePlannerSelectedTitles) ? meta.retrievePlannerSelectedTitles.length : 0} 个标题进入上下文。${meta.retrievePlannerMultiRoundEnabled ? `（多轮检索：共执行 ${meta.retrievePlannerMultiRoundCount || 0} 轮）` : ''}`
        : (plannerFallback ? '规划器没有返回稳定结果，当前已回退到本地整理策略。' : (plannerDisabled ? '当前已显式关闭发送前检索规划。' : '本轮未触发发送前检索规划。')),
      blocks: [
        { label: '规划选中标题', content: formatRuntimeFlowList(meta.retrievePlannerSelectedTitles, { emptyText: '本轮未选中额外标题。' }), tone: 'subtle' },
        { label: '检索规划原始回复', content: meta.retrievePlannerRaw || (plannerDisabled ? '发送前检索规划已关闭。' : '本轮未触发检索规划。'), tone: 'strong' },
        { label: '规划输出上下文', content: meta.retrievePlannerContextMemory || organizedContextMemory || '本轮未生成额外上下文记忆。', tone: 'subtle' },
        { label: '补充记忆', content: meta.retrievePlannerSupplementMemory || '本轮未生成补充记忆。', tone: 'subtle' },
        ...(Array.isArray(meta.retrievePlannerSupplementEntries) && meta.retrievePlannerSupplementEntries.length > 0
          ? [{
              label: '补充记忆命中明细',
              content: meta.retrievePlannerSupplementEntries.map(entry =>
                `标题：${entry.title}\n` +
                `命中百分比：${entry.hitPercent}%\n` +
                `命中详情：命中 ${entry.matchCount} 个 / 总计 ${entry.totalKeywordsCount} 个\n` +
                `命中关键词：${entry.matchedTerms && entry.matchedTerms.length ? entry.matchedTerms.join('、') : '—'}`
              ).join('\n\n'),
              tone: 'subtle'
            }]
          : []),
        ...(Array.isArray(meta.retrievePlannerMultiRoundRounds) && meta.retrievePlannerMultiRoundRounds.length > 0
          ? meta.retrievePlannerMultiRoundRounds.map((round, idx) => ({
              label: `第 ${round.round || idx + 1} 轮检索${round.isFinalRound ? '（最后一轮）' : ''}`,
              content: `选中 ${round.selectedCount || 0} 项 | ${round.needMoreRetrieval ? '需要继续' : '已充分'}\n${round.reason ? `原因：${round.reason}\n` : ''}${round.rawContentPreview || '（无原始回复）'}`,
              tone: 'subtle'
            }))
          : [])
      ]
    },
    {
      id: 'output',
      label: '最终上下文',
      status: outputStatus,
      statusLabel: formatRuntimeFlowStatusLabel(outputStatus),
      caption: outputStatus === 'success' ? outputSourceLabel : '暂无最终上下文输出',
      description: '真正送入主链的最后文本：优先使用检索规划产出的 context memory，否则回退到热态编译正文。',
      metric: outputStatus === 'success' ? `${String(finalOutputText).length} 字` : '无输出',
      chips: [
        organizedContextMemory ? '已注入整理上下文' : '沿用热态编译',
        retrievedMemories.length > 0 ? `冷态候选 ${retrievedMemories.length}` : ''
      ].filter(Boolean),
      metrics: [
        { label: '输出来源', value: outputSourceLabel },
        { label: '规划上下文长度', value: organizedContextMemory ? String(organizedContextMemory.length) : 0 },
        { label: '编译正文长度', value: compiledText ? String(compiledText.length) : 0 },
        { label: '冷态候选数', value: retrievedMemories.length }
      ],
      summary: organizedContextMemory
        ? '本轮最终送入主链的是检索规划整理后的上下文记忆正文。'
        : '本轮未生成独立整理上下文，因此最终沿用了热态编译结果。',
      blocks: [
        { label: '最终上下文正文', content: finalOutputText || '暂无最终上下文输出。', tone: 'strong' },
        { label: '来源说明', content: organizedContextMemory ? `当前输出来自 ${outputSourceLabel}。` : '当前输出直接沿用热态编译正文。', tone: 'subtle' }
      ]
    }
  ]
  
  if (isSimpleMemoryMode.value) {
    return stages.filter(stage => ['input', 'compile', 'planner', 'output'].includes(stage.id))
  }

  return stages
}

const runtimeFlowResolvedSnapshot = computed(() => {
  if (manualCompiledPreview.value && compiledNarrativePreviewResult.value) {
    return buildRuntimeFlowFallbackSnapshot(compiledNarrativePreviewResult.value, compiledNarrativePreviewMeta.value, 'manual_preview')
  }

  if (runtimeFlowSnapshot.value) {
    return runtimeFlowSnapshot.value
  }

  if (compiledNarrativePreviewResult.value) {
    return buildRuntimeFlowFallbackSnapshot(compiledNarrativePreviewResult.value, compiledNarrativePreviewMeta.value, 'compiled_preview')
  }

  return null
})

const runtimeFlowStages = computed(() => buildRuntimeFlowStages(runtimeFlowResolvedSnapshot.value))
const runtimeFlowAuxiliaryDetails = computed(() => buildRuntimeFlowAuxiliaryDetails(runtimeFlowResolvedSnapshot.value))
const runtimeFlowSavedAt = computed(() => Number(runtimeFlowResolvedSnapshot.value?.savedAt || 0))
const runtimeFlowSourceLabel = computed(() => resolveRuntimeFlowSourceLabel(runtimeFlowResolvedSnapshot.value?.source || ''))
const runtimeFlowEmptyText = computed(() => {
  if (localConfig.enabled === false) {
    return '记忆系统已关闭，暂无可视化主链运行状态。'
  }
  return '暂无运行主链数据，可先执行一次发送或点击“刷新编译”。'
})

watch(
  runtimeFlowStages,
  (stages) => {
    const ids = Array.isArray(stages) ? stages.map(stage => stage?.id).filter(Boolean) : []
    if (ids.length === 0) {
      runtimeFlowActiveStageId.value = ''
      return
    }
    if (!ids.includes(runtimeFlowActiveStageId.value)) {
      runtimeFlowActiveStageId.value = ids.includes('compile') ? 'compile' : ids[0]
    }
  },
  { immediate: true, deep: true }
)

const narrativeWriteLogPreview = computed(() => {
  const list = Array.isArray(narrativeMemoryRuntime.value?.writeDebugLogs)
    ? narrativeMemoryRuntime.value.writeDebugLogs
    : []
  return list.slice().reverse().slice(0, 10)
})

const selectedSummarySaveId = ref('')
const summaryLayerDialogVisible = ref(false)
const selectedSummaryLayerNumber = ref(0)
const summaryItemEditor = reactive({
  sectionKey: '',
  itemIndex: -1
})
const summaryItemEditorText = ref('')
const summaryItemEditorSaving = ref(false)
const summaryItemEditorError = ref('')

const summarySaveHistory = computed(() => {
  const history = Array.isArray(narrativeMemoryRuntime.value?.summarySaveHistory)
    ? narrativeMemoryRuntime.value.summarySaveHistory
      .filter(item => item && typeof item === 'object' && !Array.isArray(item))
      .map(item => ({ ...item }))
    : []

  const latest = narrativeMemoryRuntime.value?.lastSummarySave
  if (latest && typeof latest === 'object' && !Array.isArray(latest)) {
    const latestKey = getSummarySaveRecordKey(latest)
    if (!history.some(item => getSummarySaveRecordKey(item) === latestKey)) {
      history.push({ ...latest })
    }
  }

  const dedupedMap = new Map()
  history.forEach((item) => {
    const start = Number.isFinite(Number(item?.sourceStartIndex)) ? Number(item.sourceStartIndex) : null
    const end = Number.isFinite(Number(item?.sourceEndIndex)) ? Number(item.sourceEndIndex) : null
    const rangeKey = start !== null && end !== null
      ? `range_${start}_${end}`
      : `fallback_${getSummarySaveRecordKey(item)}`

    const existing = dedupedMap.get(rangeKey)
    if (!existing) {
      dedupedMap.set(rangeKey, item)
      return
    }

    const existingSavedAt = Number(existing?.savedAt || 0)
    const currentSavedAt = Number(item?.savedAt || 0)
    const shouldReplace = currentSavedAt > existingSavedAt
      || (
        currentSavedAt === existingSavedAt
        && String(existing?.status || 'success') === 'error'
        && String(item?.status || 'success') !== 'error'
      )

    if (shouldReplace) {
      dedupedMap.set(rangeKey, item)
    }
  })

  return [...dedupedMap.values()].sort((left, right) => Number(right.savedAt || 0) - Number(left.savedAt || 0))
})

const summaryRetryRecordKey = ref('')

const summaryLayerEntries = computed(() => {
  const history = summarySaveHistory.value
  const messages = Array.isArray(runtimeState.value?.storyHistory) ? runtimeState.value.storyHistory : []

  return history
    .map((record) => {
      const start = Number.isFinite(Number(record?.sourceStartIndex)) ? Math.floor(Number(record.sourceStartIndex)) : null
      const end = Number.isFinite(Number(record?.sourceEndIndex)) ? Math.floor(Number(record.sourceEndIndex)) : start

      let rawAssistantStart = null
      let rawAssistantEnd = null

      for (let index = 0; index < messages.length; index += 1) {
        const msg = messages[index]
        if (msg?.role !== 'assistant') continue
        if (start != null && end != null && index >= start && index <= end) {
          if (rawAssistantStart == null) rawAssistantStart = index + 1
          rawAssistantEnd = index + 1
        }
      }

      const assistantLayerLabel = rawAssistantStart == null
        ? formatRange(start, end)
        : (rawAssistantStart === rawAssistantEnd ? String(rawAssistantStart) : `${rawAssistantStart}-${rawAssistantEnd}`)

      return {
        key: `${getSummarySaveRecordKey(record)}_${assistantLayerLabel}`,
        record,
        assistantLayer: rawAssistantStart ?? 0,
        assistantLayerEnd: rawAssistantEnd ?? rawAssistantStart ?? 0,
        assistantLayerLabel
      }
    })
    .sort((left, right) => {
      const rightLayer = Number(right.assistantLayer || 0)
      const leftLayer = Number(left.assistantLayer || 0)
      if (rightLayer !== leftLayer) return rightLayer - leftLayer
      return Number(right.record?.savedAt || 0) - Number(left.record?.savedAt || 0)
    })
})

const summarySyncFailedLayerBadges = computed(() => {
  const history = summarySaveHistory.value
  const messages = Array.isArray(runtimeState.value?.storyHistory) ? runtimeState.value.storyHistory : []

  const pendingFailures = history.filter((record, currentIndex) => {
    if (!record || typeof record !== 'object' || record.status !== 'error') return false
    const recordSavedAt = Number(record?.savedAt) || 0
    const recordId = typeof record?.id === 'string' && record.id.trim() ? record.id.trim() : ''
    const recordStart = Number(record?.sourceStartIndex)
    const recordEnd = Number(record?.sourceEndIndex)

    return !history.some((candidate, candidateIndex) => {
      if (candidateIndex === currentIndex || !candidate || typeof candidate !== 'object' || candidate.status === 'error') {
        return false
      }

      const candidateSavedAt = Number(candidate?.savedAt) || 0
      if (candidateSavedAt < recordSavedAt) return false

      const candidateId = typeof candidate?.id === 'string' && candidate.id.trim() ? candidate.id.trim() : ''
      if (recordId && candidateId && candidateId === recordId) return true

      const candidateStart = Number(candidate?.sourceStartIndex)
      const candidateEnd = Number(candidate?.sourceEndIndex)
      return Number.isFinite(recordStart)
        && Number.isFinite(recordEnd)
        && Number.isFinite(candidateStart)
        && Number.isFinite(candidateEnd)
        && recordStart === candidateStart
        && recordEnd === candidateEnd
    })
  })

  return pendingFailures.map((record) => {
    const start = Number.isFinite(Number(record?.sourceStartIndex)) ? Math.floor(Number(record.sourceStartIndex)) : null
    const end = Number.isFinite(Number(record?.sourceEndIndex)) ? Math.floor(Number(record.sourceEndIndex)) : start

    let assistantStart = null
    let assistantEnd = null
    let assistantCount = 0

    for (let index = 0; index < messages.length; index += 1) {
      const msg = messages[index]
      if (msg?.role !== 'assistant') continue
      assistantCount += 1
      if (start != null && end != null && index >= start && index <= end) {
        if (assistantStart == null) assistantStart = assistantCount
        assistantEnd = assistantCount
      }
    }

    const layerLabel = assistantStart == null
      ? `#${formatRange(start, end)}`
      : (assistantStart === assistantEnd ? `#${assistantStart}` : `#${assistantStart}-${assistantEnd}`)

    return {
      key: `${getSummarySaveRecordKey(record)}_${layerLabel}`,
      recordKey: typeof record?.id === 'string' && record.id.trim() ? record.id.trim() : getSummarySaveRecordKey(record),
      label: layerLabel,
      error: String(record?.error || '').trim(),
      record
    }
  })
})

const selectedSummarySaveRecord = computed(() => {
  const list = summarySaveHistory.value
  return list.find(item => getSummarySaveRecordKey(item) === selectedSummarySaveId.value) || list[0] || null
})

const selectedSummaryLayerPayload = computed(() => {
  const payload = selectedSummarySaveRecord.value?.payload
  return payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {}
})

const selectedSummaryLayerSections = computed(() => {
  const payload = selectedSummaryLayerPayload.value
  const sectionDefs = [
    { key: 'otherCharacterMemories', label: '其他角色记忆' },
    { key: 'playerMemories', label: '玩家记忆' },
    { key: 'itemMemories', label: '物件记忆' },
    { key: 'events', label: '旧协议事件记忆' },
    { key: 'archives', label: '旧协议归档记忆' },
    { key: 'vectorMemories', label: '旧协议向量记忆' }
  ]

  return sectionDefs
    .map((section) => ({
      ...section,
      items: Array.isArray(payload?.[section.key])
        ? payload[section.key].filter(item => item && typeof item === 'object' && !Array.isArray(item))
        : []
    }))
    .filter(section => section.items.length > 0)
})

const selectedSummaryLayerRawPayloadText = computed(() => stringifyPrettyJson(selectedSummaryLayerPayload.value || {}))

const narrativeRetrieveLogPreview = computed(() => {
  const list = Array.isArray(narrativeMemoryRuntime.value?.retrieveDebugLogs)
    ? narrativeMemoryRuntime.value.retrieveDebugLogs
    : []
  return list.slice().reverse().slice(0, 10)
})

const narrativeCompileLogPreview = computed(() => {
  const list = Array.isArray(narrativeMemoryRuntime.value?.compileDebugLogs)
    ? narrativeMemoryRuntime.value.compileDebugLogs
    : []
  return list.slice().reverse().slice(0, 10)
})

function normalizeSearchText(value) {
  return String(value ?? '').trim().toLowerCase()
}

function buildSearchableText(...parts) {
  return parts
    .flat()
    .filter(Boolean)
    .map(part => String(part))
    .join('\n')
}

function sortByUpdated(source = []) {
  return [...source].sort((left, right) => {
    return Number(right.updatedAt || right.createdAt || right.timestamp || 0) - Number(left.updatedAt || left.createdAt || left.timestamp || 0)
  })
}

function filterCollection(source = [], textBuilder) {
  const list = sortByUpdated(Array.isArray(source) ? source : [])
  const query = normalizeSearchText(runtimeSearch.value)
  if (!query) return list
  return list.filter(item => normalizeSearchText(textBuilder(item)).includes(query))
}

const filteredThreads = computed(() => filterCollection(
  narrativeMemoryRuntime.value?.activeThreads || [],
  item => buildSearchableText(item.title, item.summary, item.goal, item.blockingReason, item.relatedEntities, item.relatedLocations, item.relatedItems)
))

const filteredStates = computed(() => filterCollection(
  narrativeMemoryRuntime.value?.stateSlots || [],
  item => buildSearchableText(item.scopeType, item.scopeId, item.slotType, item.value, item.summary)
))

const filteredRelations = computed(() => filterCollection(
  narrativeMemoryRuntime.value?.relationEdges || [],
  item => buildSearchableText(item.sourceEntityId, item.targetEntityId, item.relationType, item.stance, item.summary)
))

const filteredRelationNetwork = computed(() => filterCollection(
  narrativeMemoryRuntime.value?.relationNetwork || [],
  item => buildSearchableText(item.sourceEntityId, item.targetEntityId, item.relationType, item.summary, item.status)
))

const filteredEvents = computed(() => filterCollection(
  narrativeMemoryRuntime.value?.eventCards || [],
  item => buildSearchableText(item.title, item.summary, item.excerpt, item.entityRefs, item.locationRefs, item.threadRefs, item.timeLabels)
))

const filteredEntities = computed(() => filterCollection(
  narrativeMemoryRuntime.value?.entityCards || [],
  item => buildSearchableText(item.name, item.aliases, item.currentStatus, item.stableFacts, item.currentStance, item.affiliations, item.relatedThreads, item.relatedEvents)
))

const filteredArchives = computed(() => filterCollection(
  narrativeMemoryRuntime.value?.archiveCards || [],
  item => buildSearchableText(item.title, item.arcTitle, item.summary, item.excerpt, item.keywords, item.entityRefs, item.timeSpan)
))

const filteredVectorMemories = computed(() => filterCollection(
  vectorMemoryList.value || [],
  item => buildSearchableText(item.title, item.summary, item.excerpt, item.fact, item.keywords, item.entities, item.primaryType, item.secondaryTypes)
))

const filteredMutations = computed(() => filterCollection(
  narrativeMemoryRuntime.value?.mutationLog || [],
  item => buildSearchableText(item.type, item.sourceStartIndex, item.sourceEndIndex, item.appliedCount, item.lastIngestCursor)
))

const filteredCheckpoints = computed(() => filterCollection(
  narrativeMemoryRuntime.value?.checkpoints || [],
  item => buildSearchableText(item.id, item.lastIngestCursor, item.activeThreadCount, item.eventCount, item.entityCount)
))

const filteredSceneAnchor = computed(() => {
  const anchor = narrativeSceneAnchorPreview.value
  if (!anchor || typeof anchor !== 'object') return null
  const query = normalizeSearchText(runtimeSearch.value)
  if (!query) return anchor

  const searchable = buildSearchableText(
    anchor.timeLabel,
    anchor.locationLabel,
    anchor.immediateGoal,
    anchor.immediateRisk,
    anchor.conversationFocus,
    anchor.recentChange,
    anchor.presentEntities
  )

  return normalizeSearchText(searchable).includes(query) ? anchor : null
})

const filteredSummaryHistory = computed(() => {
  const list = summarySaveHistory.value
  const query = normalizeSearchText(runtimeSearch.value)
  if (!query) return list
  return list.filter(item => normalizeSearchText(buildSearchableText(
    formatRange(item?.sourceStartIndex, item?.sourceEndIndex),
    item?.status,
    item?.error,
    item?.rawResponse,
    (item?.payload?.events || []).map(entry => [entry?.title, entry?.summary, entry?.excerpt]),
    (item?.payload?.archives || []).map(entry => [entry?.title, entry?.summary, entry?.excerpt]),
    (item?.payload?.vectorMemories || []).map(entry => [entry?.title, entry?.summary, entry?.excerpt, entry?.fact])
  )).includes(query))
})

const filteredRetrievePlan = computed(() => {
  const plan = narrativeMemoryRuntime.value?.lastRetrievePlan
  if (!plan || typeof plan !== 'object') return null
  const query = normalizeSearchText(runtimeSearch.value)
  if (!query) return plan

  const searchable = buildSearchableText(
    plan.strategy,
    plan.selectedTitles,
    plan.selectedModes,
    plan.rawContent,
    plan.error,
    (plan?.candidates || []).map(entry => [entry?.title, entry?.summary, entry?.mode])
  )

  return normalizeSearchText(searchable).includes(query) ? plan : null
})

function formatNarrativeDebugLog(log) {
  if (!log || typeof log !== 'object') return ''
  const parts = []
  if (log.kind) parts.push(`[${log.kind}]`)
  if (log.mode) parts.push(`mode=${log.mode}`)
  if (Number.isFinite(Number(log.sourceStartIndex)) || Number.isFinite(Number(log.sourceEndIndex))) {
    parts.push(`range=#${formatRange(log.sourceStartIndex, log.sourceEndIndex)}`)
  }
  if (Number.isFinite(Number(log.appliedCount))) parts.push(`applied=${Number(log.appliedCount)}`)
  if (Number.isFinite(Number(log.tokenEstimate))) parts.push(`tokens≈${Number(log.tokenEstimate)}`)
  if (typeof log.message === 'string' && log.message.trim()) parts.push(log.message.trim())
  if (Array.isArray(log.dropReasons) && log.dropReasons.length > 0) parts.push(`drop=${log.dropReasons.join('、')}`)
  return parts.join(' ｜ ')
}

const narrativeWriteLogPreviewText = computed(() => narrativeWriteLogPreview.value.map(formatNarrativeDebugLog).join('\n'))
const narrativeRetrieveLogPreviewText = computed(() => narrativeRetrieveLogPreview.value.map(formatNarrativeDebugLog).join('\n'))
const narrativeCompileLogPreviewText = computed(() => narrativeCompileLogPreview.value.map(formatNarrativeDebugLog).join('\n'))

const filteredWriteLogs = computed(() => filterCollection(
  narrativeWriteLogPreview.value || [],
  item => formatNarrativeDebugLog(item)
))

const filteredRetrieveLogs = computed(() => filterCollection(
  narrativeRetrieveLogPreview.value || [],
  item => formatNarrativeDebugLog(item)
))

const filteredCompileLogs = computed(() => filterCollection(
  narrativeCompileLogPreview.value || [],
  item => formatNarrativeDebugLog(item)
))

const activeRuntimeTabLabel = computed(() => {
  return runtimeTabs.find(tab => tab.key === activeRuntimeTab.value)?.label || '图谱'
})

const activeRuntimeTabCount = computed(() => {
  switch (activeRuntimeTab.value) {
    case 'scene':
      return filteredSceneAnchor.value ? 1 : 0
    case 'threads':
      return filteredThreads.value.length
    case 'states':
      return filteredStates.value.length
    case 'relations':
      return filteredRelations.value.length
    case 'relationNetwork':
      return filteredRelationNetwork.value.length
    case 'events':
      return filteredEvents.value.length
    case 'entities':
      return filteredEntities.value.length
    case 'archives':
      return filteredArchives.value.length
    case 'vector':
      return filteredVectorMemories.value.length
    case 'summary':
      return filteredSummaryHistory.value.length + (filteredRetrievePlan.value ? 1 : 0)
    case 'mutations':
      return filteredMutations.value.length
    case 'checkpoints':
      return filteredCheckpoints.value.length
    case 'logs':
      return filteredWriteLogs.value.length + filteredRetrieveLogs.value.length + filteredCompileLogs.value.length
    default:
      return 0
  }
})

const runtimeGraphSubtitle = computed(() => {
  const parts = [
    `当前标签：${activeRuntimeTabLabel.value}`,
    `结果 ${activeRuntimeTabCount.value} 项`,
    '滚轮高清缩放',
    '拖动画布',
    '点击节点详情'
  ]
  const searchText = String(runtimeSearch.value || '').trim()
  if (searchText) {
    parts.unshift(`筛选：${searchText}`)
  }
  return parts.join(' ｜ ')
})

const runtimeGraphPayload = computed(() => buildMemoryRuntimeGraphPayload({
  tabKey: activeRuntimeTab.value,
  query: runtimeSearch.value,
  sceneAnchor: filteredSceneAnchor.value,
  threads: filteredThreads.value,
  states: filteredStates.value,
  relations: filteredRelations.value,
  relationNetwork: filteredRelationNetwork.value,
  events: filteredEvents.value,
  entities: filteredEntities.value,
  archives: filteredArchives.value,
  vectorMemories: filteredVectorMemories.value,
  summaryHistory: filteredSummaryHistory.value,
  lastRetrievePlan: filteredRetrievePlan.value,
  mutations: filteredMutations.value,
  checkpoints: filteredCheckpoints.value,
  writeLogs: filteredWriteLogs.value,
  retrieveLogs: filteredRetrieveLogs.value,
  compileLogs: filteredCompileLogs.value
}))

const runtimeGraphDefinition = computed(() => runtimeGraphPayload.value?.definition || '')
const runtimeGraphNodeDetails = computed(() => runtimeGraphPayload.value?.nodeDetails || {})
const runtimeGraphInstanceKey = computed(() => `${activeRuntimeTab.value}-${runtimeGraphResetVersion.value}`)
const runtimeRawEditorLabel = computed(() => {
  return runtimeTabs.find(tab => tab.key === runtimeRawEditorTabKey.value)?.label || '当前分类'
})
const runtimeRawEditorHint = computed(() => {
  switch (runtimeRawEditorTabKey.value) {
    case 'scene':
      return '场景分类请编辑单个 JSON 对象；如需清空当前场景锚点，请直接填写 null。'
    case 'summary':
      return '摘要分类请编辑一个 JSON 对象，并包含 summarySaveHistory、lastSummarySave、lastRetrievePlan 三个字段；不需要的字段可写 [] 或 null。'
    case 'logs':
      return '日志分类请编辑一个 JSON 对象，并包含 writeDebugLogs、retrieveDebugLogs、compileDebugLogs 三个数组字段。'
    default:
      return `${runtimeRawEditorLabel.value}分类请编辑整组 JSON 数组；如需清空当前分类，请直接填写 []。`
  }
})

function sanitizeInt(value, fallback, min = 1, max = Number.MAX_SAFE_INTEGER) {
  const numeric = Math.floor(Number(value) || 0)
  if (!Number.isFinite(numeric)) return fallback
  return Math.min(max, Math.max(min, numeric || fallback))
}

function sanitizeScore(value, fallback = 0.3) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return fallback
  return Math.max(0, Math.min(1, numeric))
}

function formatDateTime(value) {
  const timestamp = Number(value)
  if (!Number.isFinite(timestamp) || timestamp <= 0) return '—'
  return new Date(timestamp).toLocaleString('zh-CN', { hour12: false })
}

function getSummarySaveRecordKey(record) {
  if (!record || typeof record !== 'object') return ''
  if (typeof record.id === 'string' && record.id.trim()) return record.id.trim()
  return [
    Number(record.savedAt || 0),
    Number.isFinite(Number(record.sourceStartIndex)) ? Number(record.sourceStartIndex) : 'na',
    Number.isFinite(Number(record.sourceEndIndex)) ? Number(record.sourceEndIndex) : 'na',
    typeof record.status === 'string' ? record.status : 'success'
  ].join('_')
}

function formatArray(value) {
  return Array.isArray(value) && value.length > 0 ? value.join('、') : '—'
}

function formatKeyValueMap(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return '—'
  const labelMap = {
    thread: '线程',
    state: '状态',
    relation: '关系',
    event: '事件',
    entity: '实体',
    archive: '归档'
  }
  const entries = Object.entries(value)
    .filter(([, count]) => Number(count) > 0)
    .map(([key, count]) => `${labelMap[key] || key}:${count}`)
  return entries.length > 0 ? entries.join('、') : '—'
}

function formatPromptMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return '—'
  return messages
    .map((item, index) => {
      const role = String(item?.role || 'message').trim() || 'message'
      const content = String(item?.content || '').trim()
      return `[${role}#${index + 1}]\n${content || '（空）'}`
    })
    .join('\n\n')
}

function stringifyValue(value) {
  if (Array.isArray(value)) return value.length > 0 ? value.join('、') : '—'
  const text = String(value ?? '').trim()
  return text || '—'
}

function formatRange(start, end) {
  const safeStart = Number.isFinite(Number(start)) ? Math.floor(Number(start)) + 1 : null
  const safeEnd = Number.isFinite(Number(end)) ? Math.floor(Number(end)) + 1 : safeStart
  if (safeStart == null && safeEnd == null) return '—'
  if (safeStart === safeEnd) return String(safeStart ?? safeEnd)
  return `${safeStart ?? '?'}-${safeEnd ?? '?'}`
}

function cloneJsonValue(value, fallback = null) {
  try {
    if (value === undefined) return fallback
    return JSON.parse(JSON.stringify(value))
  } catch (error) {
    return fallback
  }
}

function stringifyPrettyJson(value) {
  try {
    return JSON.stringify(value ?? null, null, 2)
  } catch (error) {
    return 'null'
  }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function requirePlainObject(value, label = '对象') {
  if (!isPlainObject(value)) {
    throw new Error(`${label}必须是 JSON 对象。`)
  }
  return cloneJsonValue(value, {})
}

function requirePlainObjectArray(value, label = '列表') {
  if (!Array.isArray(value)) {
    throw new Error(`${label}必须是 JSON 数组。`)
  }
  return value.map((item, index) => {
    if (!isPlainObject(item)) {
      throw new Error(`${label}第 ${index + 1} 项必须是 JSON 对象。`)
    }
    return cloneJsonValue(item, {})
  })
}

function getRuntimeStateRecord() {
  memorySystem.getNarrativeRuntimeState({ createIfMissing: true })
  const rawVars = toRaw(store.gameGlobalVars)
  const entry = rawVars.find(item => item.name === 'runtimeState')
  const value = entry?.value ?? toRaw(entry)?.value
  return isPlainObject(value) ? value : null
}

function buildRuntimeRawEditorPayload(tabKey = activeRuntimeTab.value) {
  const runtimeRecord = getRuntimeStateRecord()
  const memoryRuntime = isPlainObject(runtimeRecord?.memoryRuntime)
    ? runtimeRecord.memoryRuntime
    : null

  switch (tabKey) {
    case 'scene':
      return cloneJsonValue(memoryRuntime?.sceneAnchor ?? null, null)
    case 'threads':
      return cloneJsonValue(memoryRuntime?.activeThreads ?? [], [])
    case 'states':
      return cloneJsonValue(memoryRuntime?.stateSlots ?? [], [])
    case 'relations':
      return cloneJsonValue(memoryRuntime?.relationEdges ?? [], [])
    case 'relationNetwork':
      return cloneJsonValue(memoryRuntime?.relationNetwork ?? [], [])
    case 'events':
      return cloneJsonValue(memoryRuntime?.eventCards ?? [], [])
    case 'entities':
      return cloneJsonValue(memoryRuntime?.entityCards ?? [], [])
    case 'archives':
      return cloneJsonValue(memoryRuntime?.archiveCards ?? [], [])
    case 'vector':
      return cloneJsonValue(runtimeRecord?.vectorMemory ?? [], [])
    case 'summary':
      return {
        summarySaveHistory: cloneJsonValue(memoryRuntime?.summarySaveHistory ?? [], []),
        lastSummarySave: cloneJsonValue(memoryRuntime?.lastSummarySave ?? null, null),
        lastRetrievePlan: cloneJsonValue(memoryRuntime?.lastRetrievePlan ?? null, null)
      }
    case 'mutations':
      return cloneJsonValue(memoryRuntime?.mutationLog ?? [], [])
    case 'checkpoints':
      return cloneJsonValue(memoryRuntime?.checkpoints ?? [], [])
    case 'logs':
      return {
        writeDebugLogs: cloneJsonValue(memoryRuntime?.writeDebugLogs ?? [], []),
        retrieveDebugLogs: cloneJsonValue(memoryRuntime?.retrieveDebugLogs ?? [], []),
        compileDebugLogs: cloneJsonValue(memoryRuntime?.compileDebugLogs ?? [], [])
      }
    default:
      return null
  }
}

function openRuntimeRawEditor() {
  soundManager.playClick()
  runtimeRawEditorTabKey.value = activeRuntimeTab.value
  runtimeRawEditorText.value = stringifyPrettyJson(buildRuntimeRawEditorPayload(activeRuntimeTab.value))
  runtimeRawEditorError.value = ''
  runtimeRawEditorVisible.value = true
}

function closeRuntimeRawEditor(options = {}) {
  if (runtimeRawEditorSaving.value) return
  if (!options.silent) {
    soundManager.playClick()
  }
  runtimeRawEditorVisible.value = false
  runtimeRawEditorError.value = ''
  if (!options.preserveText) {
    runtimeRawEditorText.value = ''
  }
}

function applyRuntimeRawEditorPayload(tabKey, payload) {
  const runtimeRecord = getRuntimeStateRecord()
  const memoryRuntime = isPlainObject(runtimeRecord?.memoryRuntime)
    ? runtimeRecord.memoryRuntime
    : memorySystem.getNarrativeRuntimeState({ createIfMissing: true })

  if (!runtimeRecord || !isPlainObject(memoryRuntime)) {
    throw new Error('无法获取当前存档的记忆运行态。')
  }

  if (!Array.isArray(runtimeRecord.vectorMemory)) {
    runtimeRecord.vectorMemory = []
  }

  switch (tabKey) {
    case 'scene':
      if (payload !== null && !isPlainObject(payload)) {
        throw new Error('场景分类必须是 JSON 对象或 null。')
      }
      memoryRuntime.sceneAnchor = payload === null ? null : cloneJsonValue(payload, {})
      break
    case 'threads':
      memoryRuntime.activeThreads = requirePlainObjectArray(payload, '线程列表')
      break
    case 'states':
      memoryRuntime.stateSlots = requirePlainObjectArray(payload, '状态列表')
      break
    case 'relations':
      memoryRuntime.relationEdges = requirePlainObjectArray(payload, '关系列表')
      break
    case 'relationNetwork':
      memoryRuntime.relationNetwork = requirePlainObjectArray(payload, '关系网列表')
      break
    case 'events':
      memoryRuntime.eventCards = requirePlainObjectArray(payload, '事件列表')
      break
    case 'entities':
      memoryRuntime.entityCards = requirePlainObjectArray(payload, '实体列表')
      break
    case 'archives':
      memoryRuntime.archiveCards = requirePlainObjectArray(payload, '归档列表')
      break
    case 'vector':
      runtimeRecord.vectorMemory = requirePlainObjectArray(payload, '向量记忆列表')
      break
    case 'summary': {
      const section = requirePlainObject(payload, '摘要分类内容')
      const history = requirePlainObjectArray(section.summarySaveHistory ?? [], '摘要历史')
      memoryRuntime.summarySaveHistory = history
      if (Object.prototype.hasOwnProperty.call(section, 'lastSummarySave')) {
        memoryRuntime.lastSummarySave = section.lastSummarySave == null
          ? null
          : requirePlainObject(section.lastSummarySave, '最新摘要记录')
      } else {
        memoryRuntime.lastSummarySave = history.length > 0 ? cloneJsonValue(history[history.length - 1], {}) : null
      }
      memoryRuntime.lastRetrievePlan = section.lastRetrievePlan == null
        ? null
        : requirePlainObject(section.lastRetrievePlan, '最近检索计划')
      break
    }
    case 'mutations':
      memoryRuntime.mutationLog = requirePlainObjectArray(payload, '变更记录')
      break
    case 'checkpoints':
      memoryRuntime.checkpoints = requirePlainObjectArray(payload, '检查点列表')
      break
    case 'logs': {
      const section = requirePlainObject(payload, '日志分类内容')
      memoryRuntime.writeDebugLogs = requirePlainObjectArray(section.writeDebugLogs ?? [], '写入日志')
      memoryRuntime.retrieveDebugLogs = requirePlainObjectArray(section.retrieveDebugLogs ?? [], '检索日志')
      memoryRuntime.compileDebugLogs = requirePlainObjectArray(section.compileDebugLogs ?? [], '编译日志')
      break
    }
    default:
      throw new Error('暂不支持编辑当前分类。')
  }

  memoryRuntime.lastCompiledContext = null
  selectedSummarySaveId.value = ''
  store.saveGame()
  runtimeGraphResetVersion.value += 1
}

function saveRuntimeRawEditor() {
  if (runtimeRawEditorSaving.value) return

  runtimeRawEditorSaving.value = true
  runtimeRawEditorError.value = ''

  try {
    const parsed = JSON.parse(String(runtimeRawEditorText.value || 'null'))
    applyRuntimeRawEditorPayload(runtimeRawEditorTabKey.value, parsed)
    narrativeRuntimeSyncActionMessage.value = `已保存${runtimeRawEditorLabel.value}原始内容并刷新图谱。`
    runtimeRawEditorVisible.value = false
    runtimeRawEditorText.value = ''
    soundManager.playConfirm()
  } catch (error) {
    runtimeRawEditorError.value = String(error?.message || error || '原始内容保存失败')
    soundManager.playError()
  } finally {
    runtimeRawEditorSaving.value = false
  }
}

function normalizeMemoryExportFormat(value = 'json') {
  const normalized = String(value || '').trim().toLowerCase()
  return normalized === 'png' ? 'png' : 'json'
}

function sanitizeFileBaseName(value, fallback = 'memory_runtime') {
  const text = String(value || '').trim().replace(/[\\/:*?"<>|]/g, '_')
  return text || fallback
}

function normalizeMemoryCursorMode(value = 'extractable_count') {
  const normalized = String(value || '').trim().toLowerCase()
  return normalized === 'raw_index' ? 'raw_index' : 'extractable_count'
}

function downloadBlob(blob, fileName) {
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(objectUrl)
}

function buildMemoryExportPayload() {
  const runtimeRecord = getRuntimeStateRecord()
  const exportedAt = Date.now()
  const saveId = String(store.currentSaveId || '').trim()
  const currentSaveMeta = saveId
    ? (Array.isArray(store.saves) ? store.saves.find(s => s.id === saveId) : null)
    : null
  const saveName = currentSaveMeta?.name
    ? String(currentSaveMeta.name).trim()
    : (saveId ? `存档 ${saveId}` : '当前存档')

  return {
    format: 'yishijie-memory-runtime-pack',
    version: 1,
    meta: {
      title: '记忆运行态',
      description: '包含当前存档的记忆运行态、向量事实、摘要历史与调试日志；不包含剧情原文历史。',
      exportedAt,
      saveId,
      saveName,
      accent: '#d4a853'
    },
    runtime: {
      memoryRuntime: isPlainObject(runtimeRecord?.memoryRuntime)
        ? cloneJsonValue(runtimeRecord.memoryRuntime, {})
        : {},
      vectorMemory: Array.isArray(runtimeRecord?.vectorMemory)
        ? cloneJsonValue(runtimeRecord.vectorMemory, [])
        : [],
      lastVectorExtractLayer: Math.max(0, Math.floor(Number(runtimeRecord?.lastVectorExtractLayer) || 0)),
      vectorExtractCursorMode: normalizeMemoryCursorMode(runtimeRecord?.vectorExtractCursorMode)
    }
  }
}

function buildMemoryExportBaseName(memoryPack = null) {
  const meta = memoryPack?.meta && typeof memoryPack.meta === 'object' ? memoryPack.meta : {}
  const saveId = sanitizeFileBaseName(meta.saveId || 'current_save', 'current_save')
  const dateLabel = new Date(Number(meta.exportedAt) || Date.now()).toISOString().slice(0, 10)
  return `memory_${saveId}_${dateLabel}`
}

function normalizeImportedMemoryPack(payload) {
  const safePayload = requirePlainObject(payload, '记忆包')
  const format = String(safePayload.format || '').trim()
  if (format && format !== 'yishijie-memory-runtime-pack') {
    throw new Error('该文件不是异世界记忆运行态导出包。')
  }

  const hasRuntimeSection = isPlainObject(safePayload.runtime)
  const hasLegacyRuntime = (
    Object.prototype.hasOwnProperty.call(safePayload, 'memoryRuntime') ||
    Object.prototype.hasOwnProperty.call(safePayload, 'vectorMemory') ||
    Object.prototype.hasOwnProperty.call(safePayload, 'lastVectorExtractLayer') ||
    Object.prototype.hasOwnProperty.call(safePayload, 'vectorExtractCursorMode')
  )

  if (!hasRuntimeSection && !hasLegacyRuntime) {
    throw new Error('记忆包缺少可导入的 runtime 数据段。')
  }

  const runtimeSection = requirePlainObject(
    safePayload.runtime ?? {
      memoryRuntime: safePayload.memoryRuntime ?? {},
      vectorMemory: safePayload.vectorMemory ?? [],
      lastVectorExtractLayer: safePayload.lastVectorExtractLayer,
      vectorExtractCursorMode: safePayload.vectorExtractCursorMode
    },
    '记忆包运行态'
  )

  return {
    format: 'yishijie-memory-runtime-pack',
    version: Math.max(1, Math.floor(Number(safePayload.version) || 1)),
    meta: isPlainObject(safePayload.meta) ? cloneJsonValue(safePayload.meta, {}) : {},
    runtime: {
      memoryRuntime: requirePlainObject(runtimeSection.memoryRuntime ?? {}, '叙事记忆运行态'),
      vectorMemory: requirePlainObjectArray(runtimeSection.vectorMemory ?? [], '向量记忆列表'),
      lastVectorExtractLayer: Math.max(0, Math.floor(Number(runtimeSection.lastVectorExtractLayer) || 0)),
      vectorExtractCursorMode: normalizeMemoryCursorMode(runtimeSection.vectorExtractCursorMode)
    }
  }
}

function applyImportedMemoryPack(memoryPack) {
  const runtimeRecord = getRuntimeStateRecord()
  if (!runtimeRecord) {
    throw new Error('无法获取当前存档的运行态记录。')
  }

  runtimeRecord.memoryRuntime = requirePlainObject(memoryPack?.runtime?.memoryRuntime ?? {}, '叙事记忆运行态')
  runtimeRecord.vectorMemory = requirePlainObjectArray(memoryPack?.runtime?.vectorMemory ?? [], '向量记忆列表')
  runtimeRecord.lastVectorExtractLayer = Math.max(0, Math.floor(Number(memoryPack?.runtime?.lastVectorExtractLayer) || 0))
  runtimeRecord.vectorExtractCursorMode = normalizeMemoryCursorMode(memoryPack?.runtime?.vectorExtractCursorMode)

  memorySystem.getNarrativeRuntimeState({ createIfMissing: true })
  manualCompiledPreview.value = null
  selectedSummarySaveId.value = ''
  runtimeGraphResetVersion.value += 1
  narrativeRuntimeSyncActionMessage.value = '已导入记忆运行态并覆盖当前存档记忆层；剧情原文历史保持不变。'
  store.saveGame()
}

function openMemoryExportPicker() {
  if (isExportingMemoryPack.value || isImportingMemoryPack.value) return
  soundManager.playClick()
  memoryExportPickerVisible.value = true
}

function closeMemoryExportPicker(options = {}) {
  if (isExportingMemoryPack.value) return
  if (!options.silent) {
    soundManager.playClick()
  }
  memoryExportPickerVisible.value = false
}

async function confirmMemoryExport(format = 'json') {
  if (isExportingMemoryPack.value) return

  soundManager.playClick()
  isExportingMemoryPack.value = true

  try {
    const targetFormat = normalizeMemoryExportFormat(format)
    const memoryPack = buildMemoryExportPayload()
    const baseName = buildMemoryExportBaseName(memoryPack)

    if (targetFormat === 'png') {
      const pngBlob = await createMemoryDataPngBlob(memoryPack)
      downloadBlob(pngBlob, getMemoryExportFileName(baseName, 'png'))
    } else {
      const jsonBlob = new Blob([JSON.stringify(memoryPack, null, 2)], {
        type: 'application/json;charset=utf-8'
      })
      downloadBlob(jsonBlob, getMemoryExportFileName(baseName, 'json'))
    }

    closeMemoryExportPicker({ silent: true })
    narrativeRuntimeSyncActionMessage.value = `已导出当前存档记忆包（${targetFormat.toUpperCase()}）。`
    soundManager.playConfirm()
  } catch (error) {
    console.error('导出记忆包失败:', error)
    soundManager.playError()
    await dialog.alert(`导出记忆包失败：${String(error?.message || error || '未知错误')}`, {
      title: '导出失败'
    })
  } finally {
    isExportingMemoryPack.value = false
  }
}

function triggerMemoryImport() {
  if (isImportingMemoryPack.value || isExportingMemoryPack.value) return
  soundManager.playClick()
  if (memoryImportInputRef.value) {
    memoryImportInputRef.value.value = ''
    memoryImportInputRef.value.click()
  }
}

async function handleMemoryImportChange(event) {
  const file = event?.target?.files?.[0]
  if (!file || isImportingMemoryPack.value) return

  isImportingMemoryPack.value = true

  try {
    const parsed = isMemoryPngFile(file)
      ? await extractMemoryPackFromPng(file)
      : JSON.parse(await file.text())
    const memoryPack = normalizeImportedMemoryPack(parsed)

    const confirmed = await dialog.confirm(
      '导入会覆盖当前存档的记忆运行态、向量事实、摘要历史、日志与游标，但不会恢复剧情原文历史。确定继续导入吗？'
    )
    if (!confirmed) {
      return
    }

    applyImportedMemoryPack(memoryPack)
    soundManager.playConfirm()
    await dialog.alert(
      `已成功导入 ${sanitizeFileBaseName(file.name || '当前文件', '记忆包')}，并覆盖当前存档的记忆运行态。`,
      { title: '导入完成' }
    )
  } catch (error) {
    console.error('导入记忆包失败:', error)
    soundManager.playError()
    await dialog.alert(
      `导入失败，请确认文件格式为异世界记忆运行态导出 JSON 或数据型 PNG。\n\n${String(error?.message || error || '未知错误')}`,
      { title: '导入失败' }
    )
  } finally {
    isImportingMemoryPack.value = false
    if (event?.target) {
      event.target.value = ''
    }
  }
}

function getVectorExtractPickerSource() {
  const history = Array.isArray(runtimeState.value?.storyHistory) ? runtimeState.value.storyHistory : []
  const extractableCount = Array.isArray(memorySystem.getVectorExtractableEntries(history))
    ? memorySystem.getVectorExtractableEntries(history).length
    : 0
  return { history, extractableCount }
}

function openVectorExtractPicker() {
  soundManager.playClick()
  const { extractableCount } = getVectorExtractPickerSource()
  vectorExtractStart.value = extractableCount > 0 ? 1 : 0
  vectorExtractEnd.value = extractableCount > 0 ? extractableCount : 0
  vectorExtractResultPreview.value = null
  vectorExtractPickerVisible.value = true
}

function closeVectorExtractPicker() {
  if (isExtractingVector.value) return
  soundManager.playClick()
  vectorExtractPickerVisible.value = false
  vectorExtractResultPreview.value = null
}

async function confirmVectorExtract() {
  if (isExtractingVector.value) return
  soundManager.playClick()
  isExtractingVector.value = true

  const { history, extractableCount } = getVectorExtractPickerSource()

  if (extractableCount <= 0) {
    await dialog.alert('当前存档暂无可提取的有效剧情层。', { title: '暂无内容' })
    isExtractingVector.value = false
    return
  }

  const start = Math.max(1, Math.min(extractableCount, Number(vectorExtractStart.value) || 1))
  const end = Math.max(1, Math.min(extractableCount, Number(vectorExtractEnd.value) || extractableCount))
  
  if (start > end) {
    await dialog.alert('起始层数不能大于结束层数。', { title: '参数错误' })
    isExtractingVector.value = false
    return
  }
  
  try {
    vectorExtractResultPreview.value = null
    const result = await memorySystem.extractVectorMemoryRange(history, {
      startLayer: start,
      endLayer: end
    })
    
    vectorExtractResultPreview.value = result

    if (result?.success) {
      soundManager.playConfirm()
      // 若提取结果正常且数量>0，直接关闭并提示
      if (result.count > 0) {
        await dialog.alert(`提取成功。\n${result.message || ''}`, { title: '提取完成' })
        closeVectorExtractPicker()
      } else {
        // 如果未提取到新事实，弹层不关闭，允许用户查看原始回复
        await dialog.alert('提取执行完成，但未返回新的记忆事实。', { title: '提示' })
      }
    } else {
      soundManager.playError()
      await dialog.alert(`提取失败：${result?.message || '未知错误'}`, { title: '提取失败' })
    }
  } catch (error) {
    soundManager.playError()
    await dialog.alert(`提取执行异常：${String(error?.message || error)}`, { title: '执行异常' })
  } finally {
    isExtractingVector.value = false
  }
}

function toggleEnabled() {
  soundManager.playClick()
  localConfig.enabled = !localConfig.enabled
}

function toggleMemoryMode() {
  soundManager.playClick()
  localConfig.memoryMode = localConfig.memoryMode === 'simple' ? 'full' : 'simple'
  // 简单模式只是在运行时关闭向量链路，不应把满血模式下已配置好的向量化设置直接清空；
  // 否则用户切回满血模式时会发现之前的向量开关、API、模型与阈值全部丢失。
  if (localConfig.memoryMode === 'simple' && activeRuntimeTab.value === 'vector') {
    activeRuntimeTab.value = 'scene'
  }
}

function toggleVectorEnabled() {
  soundManager.playClick()
  localConfig.vectorEnabled = !localConfig.vectorEnabled
}

function toggleSemanticRetrieveEnabled() {
  soundManager.playClick()
  localConfig.semanticRetrieveEnabled = !localConfig.semanticRetrieveEnabled
}

function togglePromptSection(key) {
  soundManager.playClick()
  promptSectionExpanded[key] = !promptSectionExpanded[key]
}

function extractSummaryKeywordsFromPayload(payload = {}) {
  const sectionKeys = ['otherCharacterMemories', 'playerMemories', 'itemMemories', 'events', 'archives', 'vectorMemories']
  const keywordSet = new Set()

  sectionKeys.forEach((sectionKey) => {
    const items = Array.isArray(payload?.[sectionKey]) ? payload[sectionKey] : []
    items.forEach((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return

      const title = String(item.title || item.name || '').trim()
      if (title) keywordSet.add(title)

      ;(Array.isArray(item.keywords) ? item.keywords : []).forEach((keyword) => {
        const normalized = String(keyword || '').trim()
        if (normalized) keywordSet.add(normalized)
      })
    })
  })

  return [...keywordSet].slice(0, 40)
}

function openSummaryHistoryLayer(record, layerLabel) {
  soundManager.playClick()
  if (!record || typeof record !== 'object') return
  selectedSummarySaveId.value = getSummarySaveRecordKey(record)
  selectedSummaryLayerNumber.value = String(layerLabel || '—')
  closeSummaryItemEditor({ silent: true })
  summaryLayerDialogVisible.value = true
}

function openSummaryItemEditor(sectionKey, itemIndex) {
  const section = selectedSummaryLayerSections.value.find(item => item.key === sectionKey)
  const target = Array.isArray(section?.items) ? section.items[itemIndex] : null
  if (!target) return

  soundManager.playClick()
  summaryItemEditor.sectionKey = sectionKey
  summaryItemEditor.itemIndex = itemIndex
  summaryItemEditorText.value = stringifyPrettyJson(target)
  summaryItemEditorError.value = ''
}

function closeSummaryItemEditor(options = {}) {
  if (summaryItemEditorSaving.value) return
  if (!options.silent) {
    soundManager.playClick()
  }
  summaryItemEditor.sectionKey = ''
  summaryItemEditor.itemIndex = -1
  summaryItemEditorText.value = ''
  summaryItemEditorError.value = ''
}

function saveSummaryItemEdit() {
  if (summaryItemEditorSaving.value) return

  summaryItemEditorSaving.value = true
  summaryItemEditorError.value = ''

  try {
    const parsed = JSON.parse(String(summaryItemEditorText.value || '{}'))
    const itemPayload = requirePlainObject(parsed, '记忆条目')

    const runtimeRecord = getRuntimeStateRecord()
    const memoryRuntime = isPlainObject(runtimeRecord?.memoryRuntime)
      ? runtimeRecord.memoryRuntime
      : memorySystem.getNarrativeRuntimeState({ createIfMissing: true })

    if (!runtimeRecord || !isPlainObject(memoryRuntime)) {
      throw new Error('无法获取当前存档的记忆运行态。')
    }

    if (!Array.isArray(memoryRuntime.summarySaveHistory)) {
      memoryRuntime.summarySaveHistory = []
    }

    const targetKey = selectedSummarySaveId.value
    const targetIndex = memoryRuntime.summarySaveHistory.findIndex(item => getSummarySaveRecordKey(item) === targetKey)
    if (targetIndex < 0) {
      throw new Error('未找到当前层的摘要记录。')
    }

    const nextRecord = cloneJsonValue(memoryRuntime.summarySaveHistory[targetIndex], {})
    const nextPayload = requirePlainObject(nextRecord.payload ?? {}, '摘要层 Payload')
    const targetSectionKey = summaryItemEditor.sectionKey

    if (!Array.isArray(nextPayload[targetSectionKey])) {
      throw new Error('当前摘要分类不存在或不是列表。')
    }

    const itemIndex = summaryItemEditor.itemIndex
    if (itemIndex < 0 || itemIndex >= nextPayload[targetSectionKey].length) {
      throw new Error('当前记忆条目索引无效。')
    }

    nextPayload[targetSectionKey][itemIndex] = cloneJsonValue(itemPayload, {})
    nextRecord.payload = nextPayload
    nextRecord.keywords = extractSummaryKeywordsFromPayload(nextPayload)

    memoryRuntime.summarySaveHistory[targetIndex] = nextRecord

    if (memoryRuntime.lastSummarySave && getSummarySaveRecordKey(memoryRuntime.lastSummarySave) === targetKey) {
      memoryRuntime.lastSummarySave = {
        ...cloneJsonValue(memoryRuntime.lastSummarySave, {}),
        payload: cloneJsonValue(nextPayload, {}),
        keywords: extractSummaryKeywordsFromPayload(nextPayload)
      }
    }

    narrativeRuntimeSyncActionMessage.value = `已保存 AI 回复第 ${selectedSummaryLayerNumber.value || '当前'} 层中的单条记忆。`
    store.saveGame()
    runtimeGraphResetVersion.value += 1
    soundManager.playConfirm()
    closeSummaryItemEditor({ silent: true })
  } catch (error) {
    summaryItemEditorError.value = String(error?.message || error || '记忆条目保存失败')
    soundManager.playError()
  } finally {
    summaryItemEditorSaving.value = false
  }
}

async function openManualSummaryWritePrompt() {
  soundManager.playClick()
  const input = await dialog.prompt('请输入需要手动写入摘要的 AI 回复原始层号（例如 3、5、7）。')
  if (input === null) return

  const layerNumber = Math.floor(Number(input) || 0)
  if (!Number.isFinite(layerNumber) || layerNumber <= 0) {
    soundManager.playError()
    summarySyncActionMessage.value = '手动写入摘要失败：请输入有效的 AI 回复原始层号。'
    return
  }

  const history = Array.isArray(runtimeState.value?.storyHistory) ? runtimeState.value.storyHistory : []
  const assistantEntries = history
    .map((msg, index) => ({ msg, index, rawLayer: index + 1 }))
    .filter(entry => entry.msg?.role === 'assistant')

  const targetAssistantIndex = assistantEntries.findIndex(entry => entry.rawLayer === layerNumber)
  const targetAssistant = targetAssistantIndex >= 0 ? assistantEntries[targetAssistantIndex] : null
  if (!targetAssistant) {
    soundManager.playError()
    summarySyncActionMessage.value = `手动写入摘要失败：原始层号 ${layerNumber} 不是有效的 AI 回复层。`
    return
  }

  const previousAssistant = targetAssistantIndex > 0 ? assistantEntries[targetAssistantIndex - 1] : null
  const sourceStartIndex = previousAssistant ? previousAssistant.index + 1 : 0
  const sourceEndIndex = targetAssistant.index
  const manualRecord = {
    id: '',
    sourceStartIndex,
    sourceEndIndex
  }

  summaryRetryRecordKey.value = `manual_summary_${layerNumber}`
  summarySyncActionMessage.value = `正在按 AI 回复原始层号 ${layerNumber} 手动写入摘要，请稍候...`

  try {
    const result = await memorySystem.retryNarrativeSummaryRecord(manualRecord, history)
    if (result?.success) {
      soundManager.playConfirm()
      runtimeGraphResetVersion.value += 1
    } else {
      soundManager.playError()
    }
    summarySyncActionMessage.value = result?.message || `AI 回复原始层号 ${layerNumber} 的摘要写入完成。`
  } catch (error) {
    soundManager.playError()
    summarySyncActionMessage.value = `手动写入摘要失败：${String(error?.message || error || '未知错误')}`
  } finally {
    summaryRetryRecordKey.value = ''
  }
}

function closeSummaryHistoryLayerDialog() {
  if (summaryItemEditorSaving.value) return
  soundManager.playClick()
  summaryLayerDialogVisible.value = false
  closeSummaryItemEditor({ silent: true })
}

function resetPromptTemplate(key) {
  localPromptTemplates[key] = DEFAULT_PROMPT_TEMPLATES[key] || ''
  soundManager.playConfirm()
}

function refreshCompiledNarrativePreview() {
  const history = Array.isArray(runtimeState.value?.storyHistory) ? runtimeState.value.storyHistory : []
  const lastUserMsg = [...history].reverse().find(msg =>
    msg?.role === 'user' &&
    String(msg?.content || '').trim() &&
    msg?.content !== '...' &&
    msg?.content !== '...retrieving...'
  )

  Promise.resolve(
    memorySystem.compileNarrativePromptContextAdvanced(
      {
        inputText: typeof lastUserMsg?.content === 'string' ? lastUserMsg.content : ''
      },
      {
        includedRecentTurns: history.length,
        messages: history,
        recentTurnPairs: localConfig.recentTurnPairs,
        catchUpSource: 'memory_settings_preview'
      }
    )
  ).then((result) => {
    manualCompiledPreview.value = result
  })
  soundManager.playClick()
}

function clearCompiledNarrativePreview() {
  manualCompiledPreview.value = null
  soundManager.playClick()
}

function resolvePromptTemplateValue(source = {}, key = '') {
  const rawValue = source?.[key]
  const normalizedValue = typeof rawValue === 'string'
    ? rawValue
    : (rawValue == null ? '' : String(rawValue))
  if (normalizedValue.trim()) return normalizedValue
  return String(DEFAULT_PROMPT_TEMPLATES[key] || '')
}

function loadPromptTemplates(source = {}) {
  promptSections.forEach((section) => {
    localPromptTemplates[section.key] = resolvePromptTemplateValue(source, section.key)
  })
}

function loadCurrentConfig() {
  manualCompiledPreview.value = null
  const config = memorySystem.config.value || {}
  const rawConfig = store.globalConfig?.memorySystem && typeof store.globalConfig.memorySystem === 'object' && !Array.isArray(store.globalConfig.memorySystem)
    ? store.globalConfig.memorySystem
    : {}
  const fullModeVectorSnapshot = rawConfig.fullModeVectorConfigSnapshot && typeof rawConfig.fullModeVectorConfigSnapshot === 'object' && !Array.isArray(rawConfig.fullModeVectorConfigSnapshot)
    ? rawConfig.fullModeVectorConfigSnapshot
    : null
  const snapshotHas = (key) => Boolean(fullModeVectorSnapshot && Object.prototype.hasOwnProperty.call(fullModeVectorSnapshot, key))

  localConfig.enabled = config.enabled !== false
  localConfig.memoryMode = config.memoryMode === 'simple' ? 'simple' : 'full'
  localConfig.apiPresetId = config.writePipeline?.apiPresetId ?? null
  localConfig.summaryApiPresetId = config.writePipeline?.summaryApiPresetId ?? null
  localConfig.conflictJudgeApiPresetId = config.writePipeline?.conflictJudgeApiPresetId || null
  localConfig.conflictJudgeEnabled = config.writePipeline?.conflictJudgeEnabled || false
  localConfig.retrievalApiPresetId = config.retrieval?.plannerApiPresetId ?? null
  localConfig.retrievalPlannerEnabled = config.retrieval?.plannerEnabled !== false
  localConfig.multiRoundEnabled = config.retrieval?.multiRoundEnabled === true
  localConfig.multiRoundMaxRounds = sanitizeInt(config.retrieval?.multiRoundMaxRounds, 3, 2, 10)
  localConfig.recentTurnPairs = sanitizeInt(config.protocol?.recentTurnPairs, 3, 1, 12)
  localConfig.compiledContextTokenBudget = sanitizeInt(config.protocol?.compiledContextTokenBudget, -1, -1, 16000)
  const savedTitleReplacementStrategy = String(config.protocol?.titleReplacementStrategy || 'title_to_summary').trim() || 'title_to_summary'
  localConfig.titleReplacementStrategy = savedTitleReplacementStrategy === 'title_to_excerpt'
    ? 'title_to_summary'
    : savedTitleReplacementStrategy
  localConfig.retrievalSummaryBudget = sanitizeInt(config.protocol?.retrievalSummaryBudget, 900, 100, 4000)
  localConfig.retrievalExcerptBudget = sanitizeInt(config.protocol?.retrievalExcerptBudget, 500, 50, 3000)
  localConfig.minBatchTurns = sanitizeInt(config.writePipeline?.minBatchTurns, 1, 1, 6)
  const rawMaxBatch = config.writePipeline?.maxBatchTurns
  localConfig.maxBatchTurns = (rawMaxBatch === -1 || rawMaxBatch == null) ? -1 : sanitizeInt(rawMaxBatch, -1, 1, 999)
  localConfig.saveSummaryAfterIngest = config.writePipeline?.saveSummaryAfterIngest !== false
  localConfig.queryRerankApiPresetId = snapshotHas('queryRerankApiPresetId')
    ? fullModeVectorSnapshot.queryRerankApiPresetId
    : (config.retrieval?.rerankLlmApiPresetId || null)
  localConfig.retrievalPlannerReturnsTitlesOnly = config.retrieval?.plannerReturnsTitlesOnly !== false
  localConfig.retrievalPlannerAutoReplaceEnabled = config.retrieval?.plannerAutoReplaceEnabled !== false
  
  const rawThreshold = Number(config.retrieval?.keywordRecallThreshold)
  let safeThreshold = 50
  if (Number.isFinite(rawThreshold)) {
    if (rawThreshold === 0) {
      safeThreshold = 0
    } else if (rawThreshold > 0 && rawThreshold <= 100) {
      safeThreshold = Math.floor(rawThreshold)
    }
  }
  localConfig.keywordRecallThreshold = safeThreshold

  localConfig.plannerCandidateLimit = sanitizeInt(config.retrieval?.plannerCandidateLimit, 200, 1)
  const rawTitleOnly = Number(config.retrieval?.plannerTitleOnlyLimit)
  localConfig.plannerTitleOnlyLimit = (Number.isFinite(rawTitleOnly) && rawTitleOnly >= 0) ? Math.floor(rawTitleOnly) : -1
  localConfig.checkpointInterval = sanitizeInt(config.retention?.checkpointInterval, 12, 1, 60)
  localConfig.agingMultiplier = sanitizeInt(config.retention?.agingMultiplier, 2, 1, 12)
  localConfig.maxHotEventCards = sanitizeInt(config.retention?.maxHotEventCards, 200, 20, 1000)
  // 候选池 limit 配置
  const cc = config.compiler || {}
  localConfig.hotThreadLimit = sanitizeInt(cc.hotThreadLimit, 4, 1, 20)
  localConfig.hotStateLimit = sanitizeInt(cc.hotStateLimit, 5, 1, 30)
  localConfig.hotRelationLimit = sanitizeInt(cc.hotRelationLimit, 3, 1, 20)
  localConfig.hotEventLimit = sanitizeInt(cc.hotEventLimit, 3, 1, 20)
  localConfig.hotEntityLimit = sanitizeInt(cc.hotEntityLimit, 4, 1, 20)
  localConfig.threadCandidateLimit = sanitizeInt(cc.threadCandidateLimit, 10, 1, 40)
  localConfig.stateCandidateLimit = sanitizeInt(cc.stateCandidateLimit, 14, 1, 60)
  localConfig.relationCandidateLimit = sanitizeInt(cc.relationCandidateLimit, 10, 1, 40)
  localConfig.eventCandidateLimit = sanitizeInt(cc.eventCandidateLimit, 16, 1, 60)
  localConfig.entityCandidateLimit = sanitizeInt(cc.entityCandidateLimit, 10, 1, 40)
  localConfig.archiveCandidateLimit = sanitizeInt(cc.archiveCandidateLimit, 6, 1, 20)
  localConfig.rerankCandidateTotalLimit = sanitizeInt(cc.rerankCandidateTotalLimit, 24, 4, 60)
  localConfig.rerankSelectedTotalLimit = sanitizeInt(cc.rerankSelectedTotalLimit, 16, 4, 40)
  localConfig.vectorEnabled = snapshotHas('vectorEnabled')
    ? fullModeVectorSnapshot.vectorEnabled === true
    : (config.vectorEnabled === true || config.retrieval?.vectorFallbackEnabled === true)
  localConfig.semanticRetrieveEnabled = snapshotHas('semanticRetrieveEnabled')
    ? fullModeVectorSnapshot.semanticRetrieveEnabled === true
    : (config.semanticRetrieveEnabled === true || config.vectorRetrieveEnhanceEnabled === true)
  localConfig.vectorExtractApiPresetId = snapshotHas('vectorExtractApiPresetId')
    ? fullModeVectorSnapshot.vectorExtractApiPresetId
    : (config.vectorExtractApiPresetId || null)
  localConfig.vectorExtractInterval = sanitizeInt(
    snapshotHas('vectorExtractInterval') ? fullModeVectorSnapshot.vectorExtractInterval : config.vectorExtractInterval,
    3,
    1,
    20
  )
  localConfig.vectorRetrieveMode = (snapshotHas('vectorRetrieveMode') ? fullModeVectorSnapshot.vectorRetrieveMode : config.vectorRetrieveMode) === 'retrieve_rerank'
    ? 'retrieve_rerank'
    : 'bi_encoder'
  localConfig.vectorRetrieveCandidateCount = sanitizeInt(
    snapshotHas('vectorRetrieveCandidateCount') ? fullModeVectorSnapshot.vectorRetrieveCandidateCount : config.vectorRetrieveCandidateCount,
    12,
    1,
    50
  )
  localConfig.vectorRetrieveTopK = sanitizeInt(
    snapshotHas('vectorRetrieveTopK') ? fullModeVectorSnapshot.vectorRetrieveTopK : config.vectorRetrieveTopK,
    3,
    1,
    10
  )
  localConfig.vectorScoreThreshold = sanitizeScore(
    snapshotHas('vectorScoreThreshold') ? fullModeVectorSnapshot.vectorScoreThreshold : config.vectorScoreThreshold,
    0.3
  )
  localConfig.vectorRetrieveEnhanceEnabled = snapshotHas('vectorRetrieveEnhanceEnabled')
    ? fullModeVectorSnapshot.vectorRetrieveEnhanceEnabled === true
    : (config.vectorRetrieveEnhanceEnabled === true)
  localConfig.vectorRetrieveEnhanceApiPresetId = snapshotHas('vectorRetrieveEnhanceApiPresetId')
    ? fullModeVectorSnapshot.vectorRetrieveEnhanceApiPresetId
    : (config.vectorRetrieveEnhanceApiPresetId || config.retrieval?.queryRewriteApiPresetId || null)
  localConfig.vectorQueryContextWindow = sanitizeInt(
    snapshotHas('vectorQueryContextWindow') ? fullModeVectorSnapshot.vectorQueryContextWindow : config.vectorQueryContextWindow,
    6,
    1,
    12
  )
  localConfig.vectorRetrieveUseContextQuery = snapshotHas('vectorRetrieveUseContextQuery')
    ? fullModeVectorSnapshot.vectorRetrieveUseContextQuery !== false
    : (config.vectorRetrieveUseContextQuery !== false)
  localConfig.vectorRetrieveUseEntityQuery = snapshotHas('vectorRetrieveUseEntityQuery')
    ? fullModeVectorSnapshot.vectorRetrieveUseEntityQuery !== false
    : (config.vectorRetrieveUseEntityQuery !== false)
  localConfig.vectorRetrieveDuplicateWindow = sanitizeInt(
    snapshotHas('vectorRetrieveDuplicateWindow') ? fullModeVectorSnapshot.vectorRetrieveDuplicateWindow : config.vectorRetrieveDuplicateWindow,
    6,
    0,
    20
  )
  localConfig.vectorRetrieveMinImportance = sanitizeInt(
    snapshotHas('vectorRetrieveMinImportance') ? fullModeVectorSnapshot.vectorRetrieveMinImportance : config.vectorRetrieveMinImportance,
    1,
    1,
    5
  )
  localConfig.vectorRetrieveMaxPerType = sanitizeInt(
    snapshotHas('vectorRetrieveMaxPerType') ? fullModeVectorSnapshot.vectorRetrieveMaxPerType : config.vectorRetrieveMaxPerType,
    1,
    1,
    5
  )
  localConfig.vectorApiUrl = String(
    snapshotHas('vectorApiUrl') ? fullModeVectorSnapshot.vectorApiUrl : (config.vectorApiUrl || '')
  ).trim()
  localConfig.vectorApiKey = String(
    snapshotHas('vectorApiKey') ? fullModeVectorSnapshot.vectorApiKey : (config.vectorApiKey || '')
  ).trim()
  localConfig.vectorApiModel = String(
    snapshotHas('vectorApiModel') ? fullModeVectorSnapshot.vectorApiModel : (config.vectorApiModel || 'text-embedding-3-small')
  ).trim()
  localConfig.vectorRerankApiUrl = String(
    snapshotHas('vectorRerankApiUrl') ? fullModeVectorSnapshot.vectorRerankApiUrl : (config.vectorRerankApiUrl || '')
  ).trim()
  localConfig.vectorRerankApiKey = String(
    snapshotHas('vectorRerankApiKey') ? fullModeVectorSnapshot.vectorRerankApiKey : (config.vectorRerankApiKey || '')
  ).trim()
  localConfig.vectorRerankModel = String(
    snapshotHas('vectorRerankModel') ? fullModeVectorSnapshot.vectorRerankModel : (config.vectorRerankModel || '')
  ).trim()
  localConfig.vectorRerankUseLlmFallback = snapshotHas('vectorRerankUseLlmFallback')
    ? fullModeVectorSnapshot.vectorRerankUseLlmFallback !== false
    : (config.vectorRerankUseLlmFallback !== false)
  localConfig.vectorRerankLlmApiPresetId = snapshotHas('vectorRerankLlmApiPresetId')
    ? fullModeVectorSnapshot.vectorRerankLlmApiPresetId
    : (config.vectorRerankLlmApiPresetId || null)

  narrativeRuntimeSyncActionMessage.value = ''
  summarySyncActionMessage.value = ''
  loadPromptTemplates(config.narrativePromptTemplates || {})
}

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      loadCurrentConfig()
    } else {
      closeRuntimeRawEditor({ silent: true })
    }
  },
  { immediate: true }
)

// 监听 runtimeStoryHistoryVersion 变化，在面板可见时刷新图表与运行态视图
watch(
  () => store.runtimeStoryHistoryVersion,
  () => {
    if (!props.visible) return
    runtimeGraphResetVersion.value += 1
    narrativeRuntimeSyncActionMessage.value = ''
  }
)

async function handleRebuildNarrativeRuntime() {
  if (isRebuildingNarrativeRuntime.value) return

  soundManager.playClick()
  isRebuildingNarrativeRuntime.value = true

  const hadRunningTask = narrativeIngestStatus.value.isLocked === true
  narrativeRuntimeSyncActionMessage.value = hadRunningTask
    ? '当前有热态同步任务正在运行，已排队等待后执行完整重建...'
    : '正在从当前保留剧情重建叙事热态记忆，请稍候...'

  try {
    const result = await memorySystem.rebuildNarrativeMemoryFromMessages(runtimeState.value?.storyHistory || [], {
      source: 'memory_settings_manual_rebuild'
    })
    const pendingAfter = Math.max(0, Math.floor(Number(result?.backlogAfter?.pendingLayerCount ?? result?.backlogAfter?.pendingCount) || 0))

    if (result?.success) {
      soundManager.playConfirm()
      narrativeRuntimeSyncActionMessage.value = pendingAfter > 0
        ? `${result.message || '已完成叙事热态记忆重建。'} 当前仍有 ${pendingAfter} 层待补齐。`
        : (result.message || '已完成叙事热态记忆重建。')
      return
    }

    narrativeRuntimeSyncActionMessage.value = result?.message || '重建叙事热态记忆失败。'
  } catch (error) {
    narrativeRuntimeSyncActionMessage.value = `重建叙事热态记忆失败：${String(error?.message || error || '未知错误')}`
  } finally {
    isRebuildingNarrativeRuntime.value = false
  }
}

async function handleRetrySummaryRecord(badge) {
  const recordKey = String(badge?.recordKey || '').trim()
  if (!recordKey || summaryRetryRecordKey.value === recordKey) return

  soundManager.playClick()
  summaryRetryRecordKey.value = recordKey
  summarySyncActionMessage.value = `正在重试 ${badge?.label || '该层'} 的摘要请求，请稍候...`

  try {
    const result = await memorySystem.retryNarrativeSummaryRecord(recordKey, runtimeState.value?.storyHistory || [])
    if (result?.success) {
      soundManager.playConfirm()
      runtimeGraphResetVersion.value += 1
    }
    summarySyncActionMessage.value = result?.message || '摘要重试完成。'
  } catch (error) {
    summarySyncActionMessage.value = `摘要重试失败：${String(error?.message || error || '未知错误')}`
  } finally {
    summaryRetryRecordKey.value = ''
  }
}

function handleClose() {
  soundManager.playClick()
  emit('close')
}

function buildFullModeVectorConfigSnapshot() {
  return {
    vectorEnabled: localConfig.vectorEnabled === true,
    semanticRetrieveEnabled: localConfig.semanticRetrieveEnabled === true,
    vectorRetrieveEnhanceEnabled: localConfig.vectorRetrieveEnhanceEnabled === true,
    vectorExtractApiPresetId: localConfig.vectorExtractApiPresetId,
    vectorExtractInterval: sanitizeInt(localConfig.vectorExtractInterval, 3, 1, 20),
    vectorRetrieveMode: localConfig.vectorRetrieveMode,
    vectorRetrieveCandidateCount: sanitizeInt(localConfig.vectorRetrieveCandidateCount, 12, 1, 50),
    vectorRetrieveTopK: sanitizeInt(localConfig.vectorRetrieveTopK, 3, 1, 10),
    vectorScoreThreshold: sanitizeScore(localConfig.vectorScoreThreshold, 0.3),
    vectorRetrieveEnhanceApiPresetId: localConfig.vectorRetrieveEnhanceApiPresetId,
    vectorQueryContextWindow: sanitizeInt(localConfig.vectorQueryContextWindow, 6, 1, 12),
    vectorRetrieveUseContextQuery: localConfig.vectorRetrieveUseContextQuery,
    vectorRetrieveUseEntityQuery: localConfig.vectorRetrieveUseEntityQuery,
    vectorRetrieveDuplicateWindow: sanitizeInt(localConfig.vectorRetrieveDuplicateWindow, 6, 0, 20),
    vectorRetrieveMinImportance: sanitizeInt(localConfig.vectorRetrieveMinImportance, 1, 1, 5),
    vectorRetrieveMaxPerType: sanitizeInt(localConfig.vectorRetrieveMaxPerType, 1, 1, 5),
    vectorApiUrl: localConfig.vectorApiUrl,
    vectorApiKey: localConfig.vectorApiKey,
    vectorApiModel: localConfig.vectorApiModel,
    vectorRerankApiUrl: localConfig.vectorRerankApiUrl,
    vectorRerankApiKey: localConfig.vectorRerankApiKey,
    vectorRerankModel: localConfig.vectorRerankModel,
    vectorRerankUseLlmFallback: localConfig.vectorRerankUseLlmFallback,
    vectorRerankLlmApiPresetId: localConfig.vectorRerankLlmApiPresetId,
    queryRerankApiPresetId: localConfig.queryRerankApiPresetId
  }
}

function handleSave() {
  const sanitizedPromptTemplates = {}
  promptSections.forEach((section) => {
    sanitizedPromptTemplates[section.key] = String(localPromptTemplates[section.key] || '').trim()
      || DEFAULT_PROMPT_TEMPLATES[section.key]
      || ''
  })

  const simpleModeOnSave = localConfig.memoryMode === 'simple'
  const fullModeVectorConfigSnapshot = buildFullModeVectorConfigSnapshot()

  memorySystem.saveConfig({
    enabled: localConfig.enabled,
    memoryMode: simpleModeOnSave ? 'simple' : 'full',
    summaryApiPresetId: null,
    retrievalApiPresetId: null,
    protocol: {
      recentTurnPairs: sanitizeInt(localConfig.recentTurnPairs, 3, 1, 12),
      compiledContextTokenBudget: sanitizeInt(localConfig.compiledContextTokenBudget, -1, -1, 16000),
      injectAsSystemBlock: true,
      titleReplacementStrategy: localConfig.titleReplacementStrategy || 'title_to_summary',
      retrievalSummaryBudget: sanitizeInt(localConfig.retrievalSummaryBudget, 900, 100, 4000),
      retrievalExcerptBudget: sanitizeInt(localConfig.retrievalExcerptBudget, 500, 50, 3000)
    },
    writePipeline: {
      apiPresetId: localConfig.apiPresetId,
      summaryApiPresetId: localConfig.summaryApiPresetId,
      conflictJudgeApiPresetId: localConfig.conflictJudgeApiPresetId,
      conflictJudgeEnabled: localConfig.conflictJudgeEnabled,
      minBatchTurns: sanitizeInt(localConfig.minBatchTurns, 1, 1, 6),
      maxBatchTurns: localConfig.maxBatchTurns === -1 ? -1 : sanitizeInt(localConfig.maxBatchTurns, -1, 1, 999),
      saveSummaryAfterIngest: localConfig.saveSummaryAfterIngest !== false
    },
    retrieval: {
      vectorFallbackEnabled: simpleModeOnSave ? false : localConfig.vectorEnabled,
      plannerApiPresetId: localConfig.retrievalApiPresetId,
      plannerEnabled: localConfig.retrievalPlannerEnabled !== false,
      multiRoundEnabled: localConfig.multiRoundEnabled === true,
      multiRoundMaxRounds: sanitizeInt(localConfig.multiRoundMaxRounds, 3, 2, 10),
      plannerReturnsTitlesOnly: localConfig.retrievalPlannerReturnsTitlesOnly !== false,
      plannerAutoReplaceEnabled: localConfig.retrievalPlannerAutoReplaceEnabled !== false,
      keywordRecallThreshold: sanitizeInt(localConfig.keywordRecallThreshold, 50, 0, 100),
      plannerCandidateLimit: sanitizeInt(localConfig.plannerCandidateLimit, 200, 1),
      plannerTitleOnlyLimit: Number(localConfig.plannerTitleOnlyLimit) < 0 ? -1 : Math.max(0, Math.floor(Number(localConfig.plannerTitleOnlyLimit) || 0)),
      queryRewriteApiPresetId: simpleModeOnSave ? null : localConfig.vectorRetrieveEnhanceApiPresetId,
      rerankLlmApiPresetId: simpleModeOnSave ? null : localConfig.queryRerankApiPresetId
    },
    compiler: {
      hotThreadLimit: sanitizeInt(localConfig.hotThreadLimit, 4, 1, 20),
      hotStateLimit: sanitizeInt(localConfig.hotStateLimit, 5, 1, 30),
      hotRelationLimit: sanitizeInt(localConfig.hotRelationLimit, 3, 1, 20),
      hotEventLimit: sanitizeInt(localConfig.hotEventLimit, 3, 1, 20),
      hotEntityLimit: sanitizeInt(localConfig.hotEntityLimit, 4, 1, 20),
      threadCandidateLimit: sanitizeInt(localConfig.threadCandidateLimit, 10, 1, 40),
      stateCandidateLimit: sanitizeInt(localConfig.stateCandidateLimit, 14, 1, 60),
      relationCandidateLimit: sanitizeInt(localConfig.relationCandidateLimit, 10, 1, 40),
      eventCandidateLimit: sanitizeInt(localConfig.eventCandidateLimit, 16, 1, 60),
      entityCandidateLimit: sanitizeInt(localConfig.entityCandidateLimit, 10, 1, 40),
      archiveCandidateLimit: sanitizeInt(localConfig.archiveCandidateLimit, 6, 1, 20),
      rerankCandidateTotalLimit: sanitizeInt(localConfig.rerankCandidateTotalLimit, 24, 4, 60),
      rerankSelectedTotalLimit: sanitizeInt(localConfig.rerankSelectedTotalLimit, 16, 4, 40)
    },
    retention: {
      checkpointInterval: sanitizeInt(localConfig.checkpointInterval, 12, 1, 60),
      agingMultiplier: sanitizeInt(localConfig.agingMultiplier, 2, 1, 12),
      maxHotEventCards: sanitizeInt(localConfig.maxHotEventCards, 200, 20, 1000)
    },
    narrativePromptTemplates: sanitizedPromptTemplates,

    // 当前向量事实层仍在使用的配置项，保留为新系统的长程召回层参数
    vectorEnabled: simpleModeOnSave ? false : localConfig.vectorEnabled,
    vectorExtractApiPresetId: localConfig.vectorExtractApiPresetId,
    vectorExtractInterval: sanitizeInt(localConfig.vectorExtractInterval, 3, 1, 20),
    vectorRetrieveMode: localConfig.vectorRetrieveMode,
    vectorRetrieveCandidateCount: sanitizeInt(localConfig.vectorRetrieveCandidateCount, 12, 1, 50),
    vectorRetrieveTopK: sanitizeInt(localConfig.vectorRetrieveTopK, 3, 1, 10),
    vectorScoreThreshold: sanitizeScore(localConfig.vectorScoreThreshold, 0.3),
    semanticRetrieveEnabled: simpleModeOnSave ? false : localConfig.semanticRetrieveEnabled,
    vectorRetrieveEnhanceEnabled: simpleModeOnSave ? false : localConfig.semanticRetrieveEnabled,
    vectorRetrieveEnhanceApiPresetId: localConfig.vectorRetrieveEnhanceApiPresetId,
    vectorQueryContextWindow: sanitizeInt(localConfig.vectorQueryContextWindow, 6, 1, 12),
    vectorRetrieveUseContextQuery: localConfig.vectorRetrieveUseContextQuery,
    vectorRetrieveUseEntityQuery: localConfig.vectorRetrieveUseEntityQuery,
    vectorRetrieveDuplicateWindow: sanitizeInt(localConfig.vectorRetrieveDuplicateWindow, 6, 0, 20),
    vectorRetrieveMinImportance: sanitizeInt(localConfig.vectorRetrieveMinImportance, 1, 1, 5),
    vectorRetrieveMaxPerType: sanitizeInt(localConfig.vectorRetrieveMaxPerType, 1, 1, 5),
    vectorApiUrl: localConfig.vectorApiUrl,
    vectorApiKey: localConfig.vectorApiKey,
    vectorApiModel: localConfig.vectorApiModel,
    vectorRerankApiUrl: localConfig.vectorRerankApiUrl,
    vectorRerankApiKey: localConfig.vectorRerankApiKey,
    vectorRerankModel: localConfig.vectorRerankModel,
    vectorRerankUseLlmFallback: localConfig.vectorRerankUseLlmFallback,
    vectorRerankLlmApiPresetId: localConfig.vectorRerankLlmApiPresetId,
    fullModeVectorConfigSnapshot
  })

  soundManager.playConfirm()
  emit('save')
  emit('close')
}

function getAgentState() {
  return {
    activePanelId: `settings.memory.${activeRuntimeTab.value}`,
    activePanelLabel: '记忆系统设置',
    groups: [
      {
        label: '新记忆系统',
        items: [
          { name: '主链配置', description: '近场原文、编译上下文、对象写入与召回层参数' },
          { name: '提示词实验室', description: '编辑对象写入、编译查询、向量提取与重排提示词' },
          { name: '运行态图谱', description: '以 Mermaid 图谱查看场景、线程、状态、关系、事件、实体、归档、变更与检查点' }
        ]
      }
    ]
  }
}

function openPromptVarsForAgent() {
  activeRuntimeTab.value = 'logs'
  return '已切换到记忆系统日志视图。'
}

function openManualMergeForAgent() {
  activeRuntimeTab.value = 'mutations'
  return '已切换到记忆系统变更时间线。'
}

defineExpose({
  getAgentState,
  openPromptVarsForAgent,
  openManualMergeForAgent
})
</script>

<style scoped>
.memory-settings-screen {
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-glow: rgba(212, 168, 83, 0.35);
  --bg-dark: #0f0f1a;
  --bg-panel: rgba(255, 255, 255, 0.05);
  --bg-panel-strong: rgba(255, 255, 255, 0.07);
  --border-light: rgba(255, 255, 255, 0.08);
  --text-primary: #ffffff;
  --text-secondary: rgba(255, 255, 255, 0.72);
  --text-dim: rgba(255, 255, 255, 0.45);

  position: fixed;
  inset: 0;
  z-index: 1500;
  display: flex;
  justify-content: center;
  align-items: center;
  background: var(--bg-dark);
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
  filter: blur(8px) brightness(0.38);
  transform: scale(1.06);
}

.bg-gradient {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at top center, rgba(212, 168, 83, 0.08), transparent 30%),
    radial-gradient(circle at bottom left, rgba(255, 255, 255, 0.04), transparent 28%);
}

.bg-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 15, 26, 0.84);
}

.main-content {
  position: relative;
  z-index: 10;
  width: min(1180px, 94vw);
  height: min(920px, 90vh);
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.header-section {
  text-align: center;
  flex-shrink: 0;
}

.header-icon {
  width: 52px;
  height: 52px;
  margin: 0 auto 10px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.28);
  box-shadow: 0 0 18px var(--gold-glow);
  font-size: 22px;
}

.page-title {
  margin: 0 0 6px;
  color: var(--text-primary);
  font-size: 28px;
  letter-spacing: 2px;
}

.page-subtitle {
  margin: 0 0 10px;
  color: var(--text-dim);
  font-size: 11px;
  letter-spacing: 5px;
}

.title-decoration {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.deco-line {
  width: 52px;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--gold-primary));
}

.deco-line:last-child {
  background: linear-gradient(90deg, var(--gold-primary), transparent);
}

.deco-diamond {
  width: 8px;
  height: 8px;
  transform: rotate(45deg);
  background: var(--gold-primary);
  box-shadow: 0 0 10px var(--gold-glow);
}

.settings-card {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  border-radius: 18px;
  background: rgba(30, 29, 37, 0.8);
  border: 1px solid var(--border-light);
  backdrop-filter: blur(12px);
}

.card-glow {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at top right, rgba(212, 168, 83, 0.08), transparent 35%);
  pointer-events: none;
}

.card-border {
  position: absolute;
  inset: 0;
  border-radius: 18px;
  box-shadow: inset 0 0 0 1px rgba(212, 168, 83, 0.06);
  pointer-events: none;
}

.card-frame {
  position: absolute;
  inset: 10px;
  pointer-events: none;
  opacity: 0.3;
}

.frame-corner {
  position: absolute;
  width: 12px;
  height: 12px;
}

.frame-corner::before,
.frame-corner::after {
  content: '';
  position: absolute;
  background: var(--gold-primary);
}

.corner-tl { top: 0; left: 0; }
.corner-tl::before { width: 12px; height: 1px; top: 0; left: 0; }
.corner-tl::after { width: 1px; height: 12px; top: 0; left: 0; }

.corner-tr { top: 0; right: 0; }
.corner-tr::before { width: 12px; height: 1px; top: 0; right: 0; }
.corner-tr::after { width: 1px; height: 12px; top: 0; right: 0; }

.corner-bl { bottom: 0; left: 0; }
.corner-bl::before { width: 12px; height: 1px; bottom: 0; left: 0; }
.corner-bl::after { width: 1px; height: 12px; bottom: 0; left: 0; }

.corner-br { bottom: 0; right: 0; }
.corner-br::before { width: 12px; height: 1px; bottom: 0; right: 0; }
.corner-br::after { width: 1px; height: 12px; bottom: 0; right: 0; }

.section-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 18px 22px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.section-icon {
  width: 26px;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gold-primary);
}

.section-title {
  color: var(--text-primary);
  font-size: 15px;
  font-weight: 600;
}

.section-actions {
  margin-left: auto;
}

.mode-switch-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid rgba(212, 168, 83, 0.24);
  background: rgba(212, 168, 83, 0.08);
  color: var(--gold-light);
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.mode-switch-btn:hover {
  border-color: rgba(212, 168, 83, 0.42);
  background: rgba(212, 168, 83, 0.15);
  transform: translateY(-1px);
}

.control-content {
  height: calc(100% - 63px);
  overflow-y: auto;
  padding: 22px;
  scrollbar-gutter: stable;
  scrollbar-width: thin;
  scrollbar-color: rgba(212, 168, 83, 0.55) rgba(255, 255, 255, 0.06);
}

.control-content::-webkit-scrollbar {
  width: 10px;
}

.control-content::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 999px;
}

.control-content::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.55);
  border-radius: 999px;
}

.control-content::-webkit-scrollbar-thumb:hover {
  background: rgba(212, 168, 83, 0.75);
}

.section-block {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.block-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}

.block-title {
  color: var(--text-primary);
  font-size: 18px;
  font-weight: 600;
}

.block-desc {
  margin-top: 6px;
  color: var(--text-dim);
  font-size: 12px;
  line-height: 1.6;
}

.config-grid,
.compiled-preview-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.memory-config-grid {
  align-items: stretch;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-areas:
    "write vector"
    "retrieve retrieve";
}

.memory-config-grid.is-simple-mode {
  grid-template-columns: 1fr;
  grid-template-areas:
    "write"
    "retrieve";
}

.write-config-panel {
  grid-area: write;
}

.vector-config-panel {
  grid-area: vector;
}

.retrieval-config-panel {
  grid-area: retrieve;
}

.write-config-panel,
.vector-config-panel,
.retrieval-config-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.write-config-panel .field-grid,
.vector-config-panel .field-grid,
.retrieval-config-panel .field-grid {
  align-content: start;
}

.write-config-panel .field-grid,
.vector-config-panel .field-grid {
  flex: 1 1 auto;
}

.config-panel,
.preview-card,
.runtime-card,
.prompt-card,
.log-card {
  background: var(--bg-panel);
  border: 1px solid var(--border-light);
  border-radius: 14px;
  overflow: hidden;
}

.panel-title,
.preview-card-header,
.runtime-card-header,
.log-title {
  padding: 14px 16px;
  color: var(--text-primary);
  font-weight: 600;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.panel-desc {
  padding: 12px 16px 0;
  color: var(--text-dim);
  font-size: 11px;
  line-height: 1.65;
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  padding: 16px;
  background: transparent;
}

.field-grid.single-row-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

@media (min-width: 1024px) {
  .field-grid.single-row-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.retrieval-field-grid,
.vector-field-grid {
  padding-top: 14px;
}

.config-note-card {
  min-height: 100%;
  padding: 14px 16px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.config-note-title {
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 8px;
}

.config-note-text {
  color: var(--text-dim);
  font-size: 12px;
  line-height: 1.7;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 100%;
}

.write-config-panel > .field-grid > .field-group > .text-input {
  margin-top: auto;
}

.field-group-collapsible {
  grid-column: 1 / -1;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  padding: 12px;
  transition: all 0.2s ease;
}

.field-group-collapsible-toggle {
  display: flex;
  flex-direction: column;
  gap: 4px;
  cursor: pointer;
  user-select: none;
  outline: none;
  list-style: none;
}

.field-group-collapsible-toggle::-webkit-details-marker {
  display: none;
}

.field-group-collapsible[open] .field-group-collapsible-toggle {
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px dashed rgba(255, 255, 255, 0.1);
}

/* ===== 向量提取专属弹窗样式 (去除GPT感圆角, 增加羊皮纸/魔法感) ===== */
.vector-extract-picker-overlay {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(10, 8, 14, 0.75);
  backdrop-filter: blur(4px);
}

.vector-extract-picker-dialog {
  width: 90%;
  max-width: 600px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  position: relative;
  background-color: #211e26;
  border: 1px solid rgba(212, 168, 83, 0.3);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.6), inset 0 0 0 1px rgba(255, 255, 255, 0.05);
  /* 调整圆角，去除浓浓的GPT味道 */
  border-radius: 4px;
}

/* 增加四角金属装饰感 */
.vector-extract-picker-dialog::before,
.vector-extract-picker-dialog::after {
  content: '';
  position: absolute;
  width: 16px;
  height: 16px;
  border: 2px solid var(--gold-primary);
  pointer-events: none;
  z-index: 10;
}
.vector-extract-picker-dialog::before {
  top: -2px;
  left: -2px;
  border-right: none;
  border-bottom: none;
}
.vector-extract-picker-dialog::after {
  bottom: -2px;
  right: -2px;
  border-left: none;
  border-top: none;
}

.picker-inner-content {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 24px;
}

.picker-header {
  margin-bottom: 20px;
  border-bottom: 1px solid rgba(212, 168, 83, 0.2);
  padding-bottom: 16px;
}

.picker-title {
  color: var(--text-primary);
  font-size: 20px;
  font-weight: 600;
  margin: 0 0 8px 0;
  font-family: 'Noto Serif SC', serif;
}

.picker-desc {
  color: var(--text-dim);
  font-size: 13px;
  line-height: 1.5;
  margin: 0;
}

.picker-body {
  flex: 1;
  overflow-y: auto;
  min-height: 0;
  padding-right: 8px;
}

/* 滚动条美化 */
.picker-body::-webkit-scrollbar {
  width: 6px;
}
.picker-body::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 3px;
}
.picker-body::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.4);
  border-radius: 3px;
}

.input-row {
  display: flex;
  gap: 20px;
  margin-bottom: 24px;
}

.picker-field {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.styled-input {
  background: rgba(10, 8, 14, 0.6);
  border: 1px solid rgba(212, 168, 83, 0.2);
  border-radius: 2px;
  color: #fff;
  padding: 10px 12px;
  font-family: inherit;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s;
}

.styled-input:focus {
  border-color: var(--gold-primary);
  box-shadow: inset 0 0 0 1px rgba(212, 168, 83, 0.2);
}

.debug-panel {
  margin-top: 16px;
}

.debug-collapsible {
  background: rgba(0, 0, 0, 0.2);
  border: 1px dashed rgba(255, 255, 255, 0.15);
  border-radius: 2px;
  padding: 12px;
}

.debug-summary {
  cursor: pointer;
  list-style: none;
  outline: none;
}
.debug-summary::-webkit-details-marker {
  display: none;
}

.debug-status-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.debug-label {
  color: var(--gold-light);
  font-size: 14px;
  font-weight: 500;
}

.status-badge {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 2px;
  background: rgba(0,0,0,0.3);
}
.status-badge.success { color: #6ed196; border: 1px solid rgba(110, 209, 150, 0.3); }
.status-badge.error { color: #ec7f7f; border: 1px solid rgba(236, 127, 127, 0.3); }

.debug-hint {
  display: block;
  color: var(--text-dim);
  font-size: 12px;
  margin-top: 4px;
}

.debug-content {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.debug-card {
  background: rgba(10, 8, 14, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 2px;
  overflow: hidden;
}

.debug-card-title {
  padding: 8px 12px;
  font-size: 12px;
  color: var(--gold-light);
  background: rgba(255, 255, 255, 0.03);
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.debug-card-code {
  margin: 0;
  padding: 12px;
  font-size: 12px;
  color: rgba(242, 236, 223, 0.85);
  font-family: 'Consolas', 'SFMono-Regular', monospace;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 250px;
  overflow-y: auto;
}

.picker-footer {
  display: flex;
  justify-content: flex-end;
  gap: 16px;
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid rgba(212, 168, 83, 0.1);
}

.picker-btn-cancel {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: var(--text-secondary);
  padding: 8px 20px;
  border-radius: 2px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.picker-btn-cancel:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.05);
  color: #fff;
}

.picker-btn-submit {
  background: rgba(212, 168, 83, 0.15);
  border: 1px solid var(--gold-primary);
  color: var(--gold-light);
  padding: 8px 24px;
  border-radius: 2px;
  cursor: pointer;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;
}

.picker-btn-submit:hover:not(:disabled) {
  background: rgba(212, 168, 83, 0.25);
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.3);
}

.picker-btn-cancel:disabled,
.picker-btn-submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.field-label {
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
}

.field-hint {
  color: var(--text-dim);
  font-size: 11px;
  line-height: 1.5;
}

.fetch-action {
  font-size: 12px;
  color: var(--gold-primary, #d4a853);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  transition: opacity 0.2s, filter 0.2s;
}

.fetch-action:hover {
  filter: brightness(1.2);
}

.fetch-action.disabled {
  opacity: 0.5;
  cursor: not-allowed;
  pointer-events: none;
}

.text-input {
  width: 100%;
  border: 1px solid rgba(255, 255, 255, 0.11);
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.24);
  color: var(--text-primary);
  padding: 10px 12px;
  font-size: 13px;
  font-family: inherit;
}

.text-input:focus {
  outline: none;
  border-color: rgba(212, 168, 83, 0.55);
  box-shadow: 0 0 0 3px rgba(212, 168, 83, 0.08);
}

.toggle-row {
  grid-column: 1 / -1;
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: center;
}

.toggle-btn {
  width: 48px;
  height: 26px;
  border: none;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  position: relative;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.25s ease;
}

.toggle-btn.active {
  background: var(--gold-primary);
}

.toggle-btn.disabled,
.toggle-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
  pointer-events: none;
}

.toggle-thumb {
  position: absolute;
  top: 4px;
  left: 4px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  transition: all 0.25s ease;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.28);
}

.toggle-btn.active .toggle-thumb {
  left: 26px;
}

.pill-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
}

.stat-pill {
  padding: 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.pill-label {
  color: var(--text-dim);
  font-size: 11px;
}

.stat-pill strong {
  color: var(--text-primary);
  font-size: 18px;
}

.runtime-graph-shell {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.runtime-graph-meta {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.runtime-graph-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.runtime-graph-kicker {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--gold-light);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.8px;
  text-transform: uppercase;
}

.runtime-graph-caption,
.runtime-graph-note {
  color: var(--text-dim);
  font-size: 12px;
  line-height: 1.6;
}

.runtime-graph-note {
  max-width: 420px;
  text-align: right;
}

.preview-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.meta-stack {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.meta-stack.two-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.meta-line {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
  color: var(--text-secondary);
  font-size: 12px;
  padding: 8px 0;
  border-bottom: 1px dashed rgba(255, 255, 255, 0.06);
}

.meta-line:last-child {
  border-bottom: none;
}

.meta-line strong {
  color: var(--text-primary);
  text-align: right;
  line-height: 1.5;
}

.runtime-toolbar {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.runtime-search {
  max-width: 420px;
}

.runtime-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.runtime-tab-btn,
.text-btn.small {
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.04);
  color: var(--text-secondary);
  border-radius: 999px;
  padding: 8px 14px;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s ease;
}

.runtime-tab-btn.active,
.text-btn.small:hover {
  color: var(--text-primary);
  border-color: rgba(212, 168, 83, 0.35);
  background: rgba(212, 168, 83, 0.12);
}

.toolbar-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.runtime-primary-actions {
  flex-wrap: wrap;
  justify-content: flex-end;
}

.text-btn.small {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.text-btn.small:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  pointer-events: none;
}

.prompt-card-list,
.runtime-card-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.prompt-card-header {
  width: 100%;
  padding: 16px;
  border: none;
  background: transparent;
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: center;
  cursor: pointer;
  text-align: left;
}

.prompt-card-title {
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 600;
}

.prompt-card-desc {
  margin-top: 6px;
  color: var(--text-dim);
  font-size: 12px;
  line-height: 1.6;
}

.prompt-card-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.prompt-card-body {
  padding: 0 16px 16px;
}

.prompt-textarea,
.mono-block {
  width: 100%;
  min-height: 180px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(0, 0, 0, 0.24);
  color: var(--text-primary);
  border-radius: 12px;
  padding: 14px;
  font-family: 'Consolas', 'SFMono-Regular', monospace;
  font-size: 12px;
  line-height: 1.7;
  resize: vertical;
  white-space: pre-wrap;
}

.mono-block {
  min-height: 160px;
  margin: 0;
  overflow: auto;
}

.runtime-card-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.runtime-title {
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 600;
}

.runtime-meta {
  color: var(--text-dim);
  font-size: 11px;
}

.runtime-summary {
  margin: 0;
  color: var(--text-secondary);
  line-height: 1.7;
  font-size: 13px;
}

.memory-content-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.memory-content-item {
  padding: 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.memory-content-label,
.summary-badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(212, 168, 83, 0.12);
  border: 1px solid rgba(212, 168, 83, 0.24);
  color: var(--gold-light);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.memory-content-label.alt {
  background: rgba(120, 135, 255, 0.12);
  border-color: rgba(120, 135, 255, 0.22);
  color: #c5cdff;
}

.memory-content-text,
.summary-snippet-body,
.summary-snippet-foot {
  margin: 10px 0 0;
  color: var(--text-secondary);
  line-height: 1.7;
  font-size: 13px;
}

.memory-content-text.subtle,
.summary-snippet-foot {
  color: var(--text-dim);
}

.summary-group-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  padding: 0 16px 16px;
}

.summary-group-card {
  min-width: 0;
  padding: 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.summary-group-title {
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 600;
}

.summary-history-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.summary-history-item {
  width: 100%;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.035);
  padding: 12px 14px;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s ease;
}

.summary-history-item:hover,
.summary-history-item.active {
  border-color: rgba(212, 168, 83, 0.3);
  background: rgba(212, 168, 83, 0.08);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.16);
}

.summary-history-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
  color: var(--text-primary);
  font-size: 12px;
  font-weight: 600;
}

.summary-history-head strong {
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 600;
}

.summary-history-meta {
  margin-top: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  color: var(--text-dim);
  font-size: 11px;
}

.summary-status-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid rgba(212, 168, 83, 0.22);
  background: rgba(212, 168, 83, 0.12);
  color: var(--gold-light);
}

.summary-status-badge.error {
  border-color: rgba(205, 116, 116, 0.26);
  background: rgba(205, 116, 116, 0.12);
  color: #f2b4b4;
}

.summary-snippet-card {
  padding: 12px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.summary-snippet-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
  color: var(--text-primary);
  font-size: 12px;
  font-weight: 600;
}

.summary-empty {
  padding: 14px 12px;
  color: var(--text-dim);
  font-size: 12px;
  border: 1px dashed rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.02);
}

.summary-sync-failure-shell {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.summary-sync-failure-title {
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
}

.summary-sync-failure-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.summary-sync-failure-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 999px;
  border: 1px solid rgba(230, 85, 85, 0.38);
  background: rgba(230, 85, 85, 0.12);
  color: #ff8e8e;
  cursor: pointer;
  font-size: 12px;
  font-weight: 600;
  transition: all 0.2s ease;
}

.summary-sync-failure-badge:hover:not(:disabled) {
  color: #ffd4d4;
  border-color: rgba(255, 124, 124, 0.55);
  background: rgba(255, 92, 92, 0.18);
}

.summary-sync-failure-badge:disabled {
  opacity: 0.55;
  cursor: wait;
}

.summary-sync-failure-empty {
  color: var(--text-dim);
  line-height: 1.7;
}

.tag-list,
.log-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.keyword-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(212, 168, 83, 0.12);
  border: 1px solid rgba(212, 168, 83, 0.25);
  color: var(--gold-light);
  font-size: 11px;
}

.keyword-tag.alt {
  background: rgba(120, 135, 255, 0.12);
  border-color: rgba(120, 135, 255, 0.22);
  color: #c5cdff;
}

.timeline-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.timeline-item {
  display: flex;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.timeline-bullet {
  width: 12px;
  height: 12px;
  margin-top: 6px;
  border-radius: 50%;
  background: var(--gold-primary);
  box-shadow: 0 0 10px var(--gold-glow);
  flex-shrink: 0;
}

.timeline-bullet.checkpoint {
  background: #8ac6ff;
  box-shadow: 0 0 10px rgba(138, 198, 255, 0.3);
}

.timeline-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.timeline-header,
.timeline-body {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
  justify-content: space-between;
  color: var(--text-secondary);
  font-size: 12px;
}

.timeline-header span:first-child {
  color: var(--text-primary);
  font-weight: 600;
}

.log-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.log-card .mono-block {
  min-height: 220px;
}

.empty-state {
  padding: 26px 20px;
  text-align: center;
  color: var(--text-dim);
  border: 1px dashed rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.03);
}

.arrow {
  font-size: 10px;
  color: var(--text-dim);
  transition: transform 0.25s ease;
}

.rotated {
  transform: rotate(90deg);
  color: var(--gold-primary);
}

.divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.05);
  margin: 20px 0;
}

.action-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 12px;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 10px 18px;
  background: transparent;
  border: none;
  color: var(--text-secondary);
  font-size: 16px;
  cursor: pointer;
  transition: all 0.25s ease;
}

.action-btn:hover {
  color: var(--text-primary);
}

.back-btn:hover {
  transform: translateX(-4px);
}

.next-btn {
  color: var(--gold-primary);
  font-weight: 600;
}

.next-btn:hover {
  color: var(--gold-light);
  transform: translateX(4px);
}

.runtime-editor-overlay {
  position: fixed;
  inset: 0;
  z-index: 1600;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(10, 12, 20, 0.7);
  backdrop-filter: blur(10px);
}

.runtime-editor-card {
  width: min(980px, 94vw);
  max-height: min(86vh, 920px);
  display: flex;
  flex-direction: column;
  border-radius: 20px;
  border: 1px solid rgba(212, 168, 83, 0.18);
  background:
    radial-gradient(circle at top right, rgba(212, 168, 83, 0.08), transparent 30%),
    linear-gradient(180deg, rgba(33, 31, 42, 0.96), rgba(19, 20, 30, 0.98));
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.03),
    0 30px 70px rgba(0, 0, 0, 0.35);
  overflow: hidden;
}

.runtime-editor-header {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  align-items: flex-start;
  padding: 18px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.runtime-editor-title-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.runtime-editor-title {
  color: var(--text-primary);
  font-size: 18px;
  font-weight: 700;
}

.runtime-editor-subtitle {
  color: var(--text-dim);
  font-size: 12px;
  line-height: 1.6;
}

.runtime-editor-close {
  width: 36px;
  height: 36px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.04);
  color: var(--text-secondary);
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.2s ease;
}

.runtime-editor-close:hover {
  color: var(--text-primary);
  border-color: rgba(212, 168, 83, 0.3);
  background: rgba(212, 168, 83, 0.1);
}

.runtime-editor-close:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.runtime-editor-body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 14px;
  padding: 18px 20px 20px;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.runtime-editor-hint {
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid rgba(212, 168, 83, 0.12);
  background: rgba(255, 255, 255, 0.035);
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.7;
}

.runtime-editor-textarea {
  min-height: 420px;
  flex: 1 1 auto;
}

.runtime-editor-error {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid rgba(214, 109, 109, 0.22);
  background: rgba(214, 109, 109, 0.1);
  color: #f6c1c1;
  font-size: 12px;
  line-height: 1.7;
}

.runtime-editor-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  flex-wrap: wrap;
}

.runtime-editor-save-btn {
  color: var(--gold-light);
  border-color: rgba(212, 168, 83, 0.22);
  background: rgba(212, 168, 83, 0.12);
}

.runtime-editor-save-btn:hover {
  color: #fff6db;
  border-color: rgba(212, 168, 83, 0.36);
  background: rgba(212, 168, 83, 0.18);
}

.memory-export-picker-overlay {
  position: fixed;
  inset: 0;
  z-index: 1600;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(10, 12, 20, 0.72);
  backdrop-filter: blur(10px);
}

.memory-export-picker-dialog {
  width: min(720px, 92vw);
  border-radius: 20px;
  border: 1px solid rgba(212, 168, 83, 0.18);
  background:
    radial-gradient(circle at top right, rgba(212, 168, 83, 0.08), transparent 30%),
    linear-gradient(180deg, rgba(33, 31, 42, 0.96), rgba(19, 20, 30, 0.98));
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.03),
    0 30px 70px rgba(0, 0, 0, 0.35);
  overflow: hidden;
}

.memory-export-picker-header {
  padding: 20px 22px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.memory-export-picker-title {
  margin: 0;
  color: var(--text-primary);
  font-size: 20px;
  font-weight: 700;
}

.memory-export-picker-desc {
  margin: 8px 0 0;
  color: var(--text-dim);
  font-size: 12px;
  line-height: 1.7;
}

.memory-export-picker-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  padding: 18px 22px 8px;
}

.memory-export-option-btn {
  width: 100%;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.04);
  color: var(--text-secondary);
  padding: 18px;
  display: flex;
  gap: 14px;
  align-items: flex-start;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s ease;
}

.memory-export-option-btn:hover {
  color: var(--text-primary);
  border-color: rgba(212, 168, 83, 0.32);
  background: rgba(212, 168, 83, 0.08);
  transform: translateY(-2px);
}

.memory-export-option-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
  pointer-events: none;
  transform: none;
}

.memory-export-option-icon {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gold-light);
  background: rgba(212, 168, 83, 0.12);
  border: 1px solid rgba(212, 168, 83, 0.22);
  flex-shrink: 0;
}

.memory-export-option-copy {
  min-width: 0;
}

.memory-export-option-title {
  color: var(--text-primary);
  font-size: 15px;
  font-weight: 600;
}

.memory-export-option-desc {
  margin-top: 8px;
  color: var(--text-dim);
  font-size: 12px;
  line-height: 1.7;
}

.memory-export-picker-footer {
  display: flex;
  justify-content: flex-end;
  padding: 0 22px 20px;
}

.memory-export-picker-cancel {
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.04);
  color: var(--text-secondary);
  padding: 9px 18px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.memory-export-picker-cancel:hover {
  color: var(--text-primary);
  border-color: rgba(212, 168, 83, 0.32);
  background: rgba(212, 168, 83, 0.1);
}

.hidden-file-input {
  display: none;
}

.settings-enter-active,
.settings-leave-active {
  transition: opacity 0.35s ease;
}

.settings-enter-from,
.settings-leave-to {
  opacity: 0;
}

@media (max-width: 1100px) {
  .main-content {
    width: min(96vw, 96vw);
    height: 92vh;
  }

  .config-grid,
  .compiled-preview-grid,
  .summary-group-grid,
  .log-grid {
    grid-template-columns: 1fr;
  }

  .memory-config-grid {
    grid-template-areas:
      "write"
      "vector"
      "retrieve";
  }

  .pill-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .field-grid,
  .meta-stack.two-col {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .memory-settings-screen {
    justify-content: flex-start;
    align-items: stretch;
    overflow-y: auto;
    overflow-x: hidden;
    -webkit-overflow-scrolling: touch;
    padding-top: env(safe-area-inset-top, 0px);
    box-sizing: border-box;
  }

  .main-content {
    width: 100%;
    min-height: 100vh;
    height: auto;
    padding: 14px 14px calc(18px + env(safe-area-inset-bottom, 0px));
    box-sizing: border-box;
  }

  .page-title {
    font-size: 24px;
  }

  .settings-card {
    flex: 0 0 auto;
    min-height: 0;
    overflow: visible;
  }

  .control-content {
    height: auto;
    max-height: none;
    overflow-y: visible;
    padding: 16px 16px calc(88px + env(safe-area-inset-bottom, 0px));
  }

  .pill-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .block-header,
  .preview-card-header,
  .runtime-card-header,
  .runtime-editor-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .action-bar {
    position: sticky;
    bottom: 0;
    z-index: 30;
    margin-top: 12px;
    padding: 12px 14px calc(12px + env(safe-area-inset-bottom, 0px));
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(20, 20, 30, 0.96);
    backdrop-filter: blur(10px);
    box-shadow: 0 -8px 20px rgba(0, 0, 0, 0.18);
  }

  .action-btn {
    min-height: 44px;
  }

  .toggle-row {
    align-items: flex-start;
  }

  .toolbar-actions,
  .runtime-editor-actions {
    flex-wrap: wrap;
  }

  .runtime-editor-overlay {
    padding: 12px;
  }

  .runtime-editor-card {
    width: 100%;
    max-height: 100%;
  }

  .runtime-editor-body {
    padding: 16px;
  }

  .runtime-editor-textarea {
    min-height: 52vh;
  }
}
</style>