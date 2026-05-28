<template>
  <div class="storybook-editor">
    <div class="editor-shell">
      <div class="editor-main">
        <div class="editor-topbar">
          <div class="editor-title-group">
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
              <div class="editor-badge">剧情书图谱</div>
              <div class="top-icon-actions-mobile">
                <button class="btn light small icon-btn-mobile" type="button" @click="handleAddNode" title="新建节点">
                  <i class="fas fa-plus"></i>
                  <span class="mobile-icon-only">新建节点</span>
                </button>
              </div>
            </div>
            <div class="editor-title-row">
              <input
                :value="packName"
                class="pack-name-input"
                placeholder="剧情书名称"
                @input="emitPackNameUpdate($event.target.value)"
              />
              <button
                class="icon-action-btn"
                type="button"
                title="剧情书全局设置"
                @click="openSettingsModal"
              >
                <i class="fas fa-gear"></i>
              </button>
            </div>
            <div class="editor-subtitle">
              <span>{{ nodeCount }} 个剧情节点</span>
              <span class="divider">•</span>
              <span>{{ edgeCount }} 条推进连线</span>
              <span class="divider">•</span>
              <span>{{ spoilerGuardLabel }}</span>
            </div>
          </div>

          <div class="editor-actions">
            <button class="btn primary small" type="button" @click="handleGenerateStoryline(false)" :disabled="!!aiLoading">
              <i :class="aiLoading === 'generate' ? 'fas fa-spinner fa-spin' : 'fas fa-wand-magic-sparkles'"></i>
              <span>{{ aiLoading === 'generate' ? 'AI 生成中…' : 'AI 创建剧情' }}</span>
            </button>
            <button class="btn primary small" type="button" @click="handleGenerateStoryline(true)" :disabled="!!aiLoading">
              <i :class="aiLoading === 'expand' ? 'fas fa-spinner fa-spin' : 'fas fa-code-branch'"></i>
              <span>{{ aiLoading === 'expand' ? 'AI 扩充中…' : 'AI 扩充剧情' }}</span>
            </button>
            <button class="btn accent small" type="button" @click="$emit('manual-judge')" :disabled="!!aiLoading" title="手动调用AI判定当前处于哪个剧情节点">
              <i :class="aiLoading === 'judge' ? 'fas fa-spinner fa-spin' : 'fas fa-crosshairs'"></i>
              <span>{{ aiLoading === 'judge' ? '判定中…' : '手动判定' }}</span>
            </button>
            <button class="btn light small icon-btn-desktop-only" type="button" @click="handleAddNode" title="新建节点">
              <i class="fas fa-plus"></i>
              <span>新建节点</span>
            </button>
            <button class="btn danger small icon-btn-mobile" type="button" @click="handleClearStoryline" title="清空所有剧情节点和连线">
              <i class="fas fa-trash-alt"></i>
              <span class="mobile-icon-only">清空</span>
            </button>
          </div>
        </div>

        <div class="graph-panel">
          <MermaidGraphPanel
            :graph-definition="graphDefinition"
            :node-details="nodeDetails"
            :highlight-node-id="currentRuntimeNodeId"
            highlight-marker-title="当前运行节点"
            title="剧情推进图谱"
            subtitle="主线 / 分支支线 / 分支主线"
            edit-button-title="打开当前节点编辑弹窗"
            @edit-raw="openActiveNodeEditor"
          />
        </div>

      </div>

      <aside class="editor-sidebar">
        <div class="sidebar-card">
          <div class="sidebar-card-header">
            <div>
              <h4>剧情节点</h4>
              <p>点击节点会打开弹窗编辑当前剧情节点</p>
            </div>
          </div>

          <div class="node-list">
            <button
              v-for="node in displayNodes"
              :key="node.id"
              type="button"
              class="node-card"
              :class="{
                active: activeNodeId === node.id,
                'is-current': node.id === currentRuntimeNodeId,
                'is-locked': node.locked
              }"
              @click="node.locked ? null : selectNode(node.id)"
              :disabled="node.locked"
            >
              <div
                v-if="node.id === currentRuntimeNodeId"
                class="current-node-indicator"
                title="当前运行节点"
                aria-hidden="true"
              >
                <i class="fas fa-arrow-pointer"></i>
              </div>
              <div v-if="node.visited && node.id !== currentRuntimeNodeId" class="visited-node-badge">
                <i class="fas fa-check-circle"></i>
              </div>
              <div class="node-card-title" style="text-align: left;">
                <span>{{ node.locked ? '🔒 ???' : (node.title || '未命名节点') }}</span>
                <em style="flex-shrink: 0;">{{ node.locked ? '未解锁' : getNodeRoleLabel(node.nodeRole) }}</em>
              </div>
              <div class="node-card-preview" :class="{ 'spoiler-blur': node.locked }" style="text-align: left; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; white-space: normal;">
                {{ node.locked ? '此剧情节点尚未到达，内容已隐藏。' : getNodePreview(node.content) }}
              </div>
            </button>

            <div v-if="editableNodes.length === 0" class="empty-mini-state">
              当前还没有剧情节点，点击"新建剧情节点"开始设计剧情线。
            </div>
          </div>
        </div>

      </aside>
    </div>

    <Teleport to="body">
      <div
        v-if="showNodeEditorModal && activeNode"
        class="node-editor-modal-backdrop"
        @click.self="closeNodeEditor"
      >
        <div class="node-editor-modal">
          <div class="node-editor-modal-header">
            <div class="node-editor-modal-title">
              <h4>剧情节点编辑</h4>
              <p>以弹窗方式编辑当前节点、节点内容与后续推进连线</p>
            </div>
            <div style="display: flex; gap: 8px; align-items: center;">
              <button class="icon-action-btn danger" type="button" title="删除当前节点" @click="removeActiveNode">
                <i class="fas fa-trash-alt"></i>
              </button>
              <button class="icon-action-btn" type="button" title="关闭编辑弹窗" @click="closeNodeEditor">
                <i class="fas fa-xmark"></i>
              </button>
            </div>
          </div>

          <div class="node-editor-modal-body">
            <div class="setting-grid">
              <label class="setting-item">
                <span>节点标题</span>
                <input
                  class="dark-input"
                  type="text"
                  :value="activeNode.title"
                  @input="updateNodeField('title', $event.target.value)"
                />
              </label>

              <label class="setting-item">
                <span>节点类型</span>
                <select
                  class="dark-input"
                  :value="activeNode.nodeRole"
                  @change="updateNodeField('nodeRole', $event.target.value)"
                >
                  <option value="start">起点</option>
                  <option value="main">主线</option>
                  <option value="branch_side">分支支线</option>
                  <option value="branch_main">分支主线</option>
                  <option value="ending">终点</option>
                </select>
              </label>

              <label class="setting-item">
                <span>选择文案</span>
                <input
                  class="dark-input"
                  type="text"
                  :value="activeNode.choiceLabel || ''"
                  @input="updateNodeField('choiceLabel', $event.target.value)"
                />
              </label>

              <label class="setting-item">
                <span>标签</span>
                <input
                  class="dark-input"
                  type="text"
                  :value="(activeNode.tags || []).join('、')"
                  placeholder="主线、试炼、角色转折"
                  @change="updateNodeTags($event.target.value)"
                />
              </label>

              <label class="setting-item">
                <span>节点内容</span>
                <textarea
                  class="dark-input textarea"
                  rows="7"
                  :value="activeNode.content"
                  placeholder="输入当前剧情节点内容"
                  @input="updateNodeField('content', $event.target.value)"
                ></textarea>
              </label>
            </div>

            <div class="edge-editor">
              <div class="edge-editor-header">
                <h5>下一步可推进节点</h5>
                <button class="btn ghost tiny" type="button" @click="addEdgeFromActiveNode">
                  <i class="fas fa-link"></i>
                  添加推进
                </button>
              </div>

              <div class="edge-list">
                <div
                  v-for="edge in activeOutgoingEdges"
                  :key="edge.id"
                  class="edge-card"
                >
                  <div class="edge-row">
                    <label>
                      <span>目标节点</span>
                      <select
                        class="dark-input"
                        :value="edge.to"
                        @change="updateEdgeField(edge.id, 'to', $event.target.value)"
                      >
                        <option value="">请选择</option>
                        <option
                          v-for="node in selectableTargetNodes(edge.id)"
                          :key="node.id"
                          :value="node.id"
                        >
                          {{ node.title || '未命名节点' }}
                        </option>
                      </select>
                    </label>

                    <label>
                      <span>推进类型</span>
                      <select
                        class="dark-input"
                        :value="edge.edgeRole"
                        @change="updateEdgeField(edge.id, 'edgeRole', $event.target.value)"
                      >
                        <option value="main">主线</option>
                        <option value="side">支线</option>
                        <option value="branch_main">分支主线</option>
                        <option value="hidden">隐藏分支</option>
                      </select>
                    </label>
                  </div>

                  <div class="edge-row">
                    <label>
                      <span>选择描述</span>
                      <input
                        class="dark-input"
                        type="text"
                        :value="edge.choiceText || ''"
                        @input="updateEdgeField(edge.id, 'choiceText', $event.target.value)"
                      />
                    </label>
                    <label>
                      <span>触发条件</span>
                      <input
                        class="dark-input"
                        type="text"
                        :value="edge.conditionText || ''"
                        @input="updateEdgeField(edge.id, 'conditionText', $event.target.value)"
                      />
                    </label>
                  </div>

                  <div class="edge-actions">
                    <button class="icon-action-btn danger" type="button" title="删除连线" @click="removeEdge(edge.id)">
                      <i class="fas fa-trash-alt"></i>
                    </button>
                  </div>
                </div>

                <div v-if="activeOutgoingEdges.length === 0" class="empty-mini-state">
                  当前节点还没有下一步推进目标。
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- 全局设置弹窗 -->
    <Teleport to="body">
      <div v-if="showSettingsModal" class="node-editor-modal-backdrop" @click.self="closeSettingsModal">
        <div class="node-editor-modal">
          <div class="node-editor-modal-header">
            <div class="node-editor-modal-title">
              <h4>剧情书全局设置</h4>
              <p>控制剧情生成、推进判定与剧透保护</p>
            </div>
            <button class="icon-action-btn" type="button" title="关闭设置" @click="closeSettingsModal">
              <i class="fas fa-xmark"></i>
            </button>
          </div>

          <div class="node-editor-modal-body">
            <div class="setting-grid">
              <!-- ═══ API 预设区 ═══ -->
              <div class="setting-section-title"><i class="fas fa-server"></i> API 预设</div>

              <div class="setting-row-responsive">
                <label class="setting-item">
                  <span>剧情生成</span>
                  <select
                    class="dark-input"
                    :value="storySettings.apiPresetId || ''"
                    @change="updateSettingsField('apiPresetId', $event.target.value || null)"
                  >
                    <option value="">跟随主预设</option>
                    <option v-for="preset in apiPresets" :key="preset.id" :value="preset.id">{{ preset.name || preset.id }}</option>
                  </select>
                </label>

                <label class="setting-item">
                  <span>剧情线判定</span>
                  <select
                    class="dark-input"
                    :value="storySettings.judgmentApiPresetId || ''"
                    @change="updateSettingsField('judgmentApiPresetId', $event.target.value || null)"
                  >
                    <option value="">跟随主预设</option>
                    <option v-for="preset in apiPresets" :key="'judge-' + preset.id" :value="preset.id">{{ preset.name || preset.id }}</option>
                  </select>
                </label>

                <label class="setting-item">
                  <span>剧情扩充</span>
                  <select
                    class="dark-input"
                    :value="storySettings.expandApiPresetId || ''"
                    @change="updateSettingsField('expandApiPresetId', $event.target.value || null)"
                  >
                    <option value="">跟随生成预设</option>
                    <option v-for="preset in apiPresets" :key="'expand-' + preset.id" :value="preset.id">{{ preset.name || preset.id }}</option>
                  </select>
                </label>
              </div>

              <!-- ═══ 剧情原文 ═══ -->
              <div class="setting-section-title"><i class="fas fa-scroll"></i> 剧情原文</div>

              <label class="setting-item">
                <textarea
                  class="dark-input textarea"
                  rows="5"
                  :value="storySettings.storySourceText || ''"
                  placeholder="填写想要扩展为剧情书的原始剧情、梗概、序章原文或主线概述。"
                  @input="updateSettingsField('storySourceText', $event.target.value)"
                ></textarea>
                <span class="setting-hint">可填写剧情简介、主线梗概、原始大纲或想让 AI 扩写的剧情原文。</span>
              </label>

              <!-- ═══ 运行参数 ═══ -->
              <div class="setting-section-title"><i class="fas fa-sliders"></i> 运行参数</div>

              <div class="setting-row-responsive-fourth">
                <label class="setting-item">
                  <span>发送原文数量</span>
                  <input class="dark-input" type="number" min="1" max="20" :value="storySettings.sendSourceCount" @change="updateSettingsField('sendSourceCount', Number($event.target.value) || 6)" />
                </label>
                <label class="setting-item">
                  <span>判定间隔（AI 回复层）</span>
                  <input class="dark-input" type="number" min="1" max="20" :value="storySettings.judgeInterval" @change="updateSettingsField('judgeInterval', Number($event.target.value) || 2)" />
                </label>
                <label class="setting-item">
                  <span>扩充间隔（已判定节点）</span>
                  <input class="dark-input" type="number" min="0" max="50" :value="storySettings.expandInterval || 0" @change="updateSettingsField('expandInterval', Number($event.target.value) || 0)" />
                  <span class="setting-hint">0 = 不自动扩充</span>
                </label>
                <div class="setting-item checkbox-group">
                  <label class="custom-toggle">
                    <input type="checkbox" :checked="storySettings.autoExpandEnabled === true" @change="updateSettingsField('autoExpandEnabled', $event.target.checked)" />
                    <span class="toggle-slider"></span>
                    <span class="toggle-label">自动扩充</span>
                  </label>
                  <label class="custom-toggle">
                    <input type="checkbox" :checked="storySettings.spoilerGuardEnabled === true" @change="updateSettingsField('spoilerGuardEnabled', $event.target.checked)" />
                    <span class="toggle-slider"></span>
                    <span class="toggle-label">防剧透</span>
                  </label>
                </div>
              </div>

              <!-- ═══ 提示词区 ═══ -->
              <div class="setting-section-title"><i class="fas fa-wand-magic-sparkles"></i> 提示词模板</div>

              <div class="setting-item">
                <div class="collapsible-header" @click="showGenerationPrompt = !showGenerationPrompt">
                  <span class="collapsible-title">
                    <i class="fas fa-chevron-right" :class="{ expanded: showGenerationPrompt }"></i>
                    剧情生成提示词
                  </span>
                  <button class="icon-action-btn tiny prompt-reset-btn" type="button" @click.stop="restoreDefaultPromptTemplate" title="恢复默认">
                    <i class="fas fa-rotate-left"></i>
                  </button>
                </div>
                <div v-show="showGenerationPrompt" class="collapsible-body">
                  <textarea class="dark-input textarea prompt-template-input" rows="8" :value="storySettings.generationPromptTemplate" placeholder="剧情生成提示词模板" @input="updateSettingsField('generationPromptTemplate', $event.target.value)"></textarea>
                  <span class="setting-hint" v-pre>{{剧情原文}} 读取上方剧情原文，{{启用世界书}} 读取已启用世界书。</span>
                </div>
              </div>

              <div class="setting-item">
                <div class="collapsible-header" @click="showExpandPrompt = !showExpandPrompt">
                  <span class="collapsible-title">
                    <i class="fas fa-chevron-right" :class="{ expanded: showExpandPrompt }"></i>
                    剧情扩充提示词
                  </span>
                  <button class="icon-action-btn tiny prompt-reset-btn" type="button" @click.stop="restoreDefaultExpandTemplate" title="恢复默认">
                    <i class="fas fa-rotate-left"></i>
                  </button>
                </div>
                <div v-show="showExpandPrompt" class="collapsible-body">
                  <textarea class="dark-input textarea prompt-template-input" rows="8" :value="storySettings.expandPromptTemplate" placeholder="剧情扩充提示词模板" @input="updateSettingsField('expandPromptTemplate', $event.target.value)"></textarea>
                  <span class="setting-hint" v-pre>用于 AI 扩充剧情时的提示词。{{剧情原文}} 为最近聊天记录，{{现有剧情节点}} 为当前所有节点摘要，{{启用世界书}} 为已启用世界书。</span>
                </div>
              </div>

              <div class="setting-item">
                <div class="collapsible-header" @click="showJudgmentPrompt = !showJudgmentPrompt">
                  <span class="collapsible-title">
                    <i class="fas fa-chevron-right" :class="{ expanded: showJudgmentPrompt }"></i>
                    剧情线判定提示词
                  </span>
                  <button class="icon-action-btn tiny prompt-reset-btn" type="button" @click.stop="restoreDefaultJudgmentTemplate" title="恢复默认">
                    <i class="fas fa-rotate-left"></i>
                  </button>
                </div>
                <div v-show="showJudgmentPrompt" class="collapsible-body">
                  <textarea class="dark-input textarea prompt-template-input" rows="6" :value="storySettings.judgmentPromptTemplate" placeholder="剧情线判定提示词模板" @input="updateSettingsField('judgmentPromptTemplate', $event.target.value)"></textarea>
                  <span class="setting-hint" v-pre>{{剧情原文}} 为最近聊天记录，{{剧情节点列表}} 为所有剧情节点。</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import MermaidGraphPanel from './MermaidGraphPanel.vue'
import { useDialog } from '../composables/useDialog'
import {
  getDefaultJudgmentPromptTemplate,
  getDefaultStorylineExpandPromptTemplate,
  getDefaultStorylinePromptTemplate,
  normalizeStoryBookPromptSettings
} from '../utils/storybook-utils'

const dialog = useDialog()

const DEFAULT_STORYBOOK_GENERATION_PROMPT_TEMPLATE = `你是一位专业的互动叙事架构师。请根据以下提供的「剧情原文」与「启用的世界书」，生成一份结构化的长篇互动剧情大纲，用于 Mermaid 流程图可视化编辑。

═══════════════════════════════════════
【剧情原文】
{{剧情原文}}

【启用的世界书】
{{启用世界书}}
═══════════════════════════════════════

▌一、核心叙事规范

1. 人称与视角
   - 严禁在剧情节点中使用「你」「我」「我们」等第一/第二人称代词。
   - 所有描述必须使用角色名、称号、代称或第三人称（如「主角」「冒险者」「少年」等）。
   - 节点内容应采用客观叙述视角，像一位旁观的编年史记录者在书写事件经过。

2. 推进方式
   - 剧情必须以「时间节点 + 具体事件 + 引入/遭遇角色」三要素来推进，而非抽象地罗列主题或情绪。
   - 每个剧情节点应清晰描述：什么时间发生了什么事、在哪里发生、哪些角色参与或被引入。
   - 事件描述需要有具体细节，不能只是「发生了一场战斗」这样的一句话概括，至少包含起因、关键转折、结果或悬念。

3. 大纲体裁
   - 采用「剧情大纲」体裁，每个节点 100-300 字左右，描述该阶段的主要事件、环境氛围、角色状态变化。
   - 不要写成聊天对白脚本，不要写成流水账式的行动清单，也不要只写一句话梗概。
   - 节点标题应简洁有力，如「黎明前的密谈」「古堡地下的祭坛」「雨夜追逐」等场景化命名。

▌二、节奏与张力控制

4. 叙事节奏的呼吸感
   - 严禁全程高压节奏。剧情线必须有「张弛有度」的节奏设计：
     · 紧张事件（战斗、追逐、对峙、危机）之后，必须安排缓冲节点（休整、探索、日常互动、情报收集、角色对话）。
     · 建议遵循「起承转合」的基本韵律：每 3-4 个节点为一个小叙事单元，包含铺垫→发展→高潮→收束。
   - 不要让主角连续遭遇 3 个以上的突发危机事件——这会导致叙事疲劳。
   - 穿插以下类型的「低强度节点」来调节节奏：
     · 角色之间的日常互动或深入交谈（建立/加深关系）
     · 对新地点、新文化、新势力的探索与了解
     · 情报收集、线索整理、策略规划
     · 修炼/训练/准备阶段（体现角色成长）
     · 回忆、独白、心理变化（但以第三人称叙述）

5. 悬念与伏笔
   - 在前期节点中埋下至少 2-3 个伏笔或未解之谜，在中后期节点逐步揭示。
   - 每个叙事单元结束时应留有一个小悬念或转折，驱动读者/玩家想了解下一步发展。

▌三、分支结构设计

6. 主线与支线关系
   - 主线是贯穿始终的核心冲突线，必须有清晰的起因、发展、高潮和（至少一个可能的）结局方向。
   - 可以围绕一件影响全局的大事展开主线，例如异界位面入侵、王都政变、灾厄扩散、遗物现世、宗门战争、神谕失控；但必须在大事推进过程中穿插小事，如调查、误会、交易、护送、修整、角色互动、支线委托、情报交换、资源争夺。
   - 支线应承担以下功能中的一项或多项：
     · 扩展世界观——展示原文和世界书中提及的地点、势力、历史
     · 补充情报——为主线推进提供关键信息或资源
     · 深化角色关系——引入新角色或加深与现有角色的羁绊
     · 制造变数——提供可能改变主线走向的机会或风险
   - 支线不应写成与主线完全无关的独立故事，必须在某个节点与主线产生关联。

7. 分支选择
   - 分支选择不能像选项一样是固定的选择，应该是更宏观的方向，不同的方向导向事情向不同的结局/分支发展。
   - 分支汇聚时要自然，不要强行让所有支线硬性合流到同一个节点。

8. 节点数量与连线
   - 总计生成 12-20 个剧情节点（含序章和至少 1 个结局方向节点）。
   - 保证至少 2-3 条可走的路线（主线 + 支线扩展），形成有实际分歧意义的图谱。
   - 每个节点的后续推进连线不超过 3 条，避免选择爆炸。

▌四、世界书整合

9. 世界书元素融入
   - 优先保留剧情原文中的核心设定。在不冲突的前提下，积极吸收世界书中的：
     · 地点名称与地理特征
     · 势力/阵营/组织及其关系
     · 重要 NPC 及其性格与动机
     · 特殊规则、禁忌、魔法体系或科技设定
     · 历史事件与传说
   - 当剧情原文较短或信息不足时，可根据世界书补足合理的事件过渡和背景描述，但不能凭空捏造与世界书矛盾的设定。

▌五、输出格式

请严格按以下 JSON 格式输出（不要包含 markdown 代码块标记）：
{
  "nodes": [
    {
      "id": "唯一ID",
      "title": "节点标题（场景化命名）",
      "content": "节点内容（100-300字的剧情大纲描述）",
      "nodeRole": "start|main|branch_side|branch_main|ending",
      "choiceLabel": "从上一个节点到达此处时的选择描述",
      "tags": ["相关标签"]
    }
  ],
  "edges": [
    {
      "from": "起始节点ID",
      "to": "目标节点ID",
      "edgeRole": "main|side|branch_main|hidden",
      "choiceText": "玩家看到的选择描述"
    }
  ]
}

nodeRole 说明：start=序章/起点，main=主线节点，branch_side=支线节点，branch_main=分支主线，ending=结局方向
edgeRole 说明：main=主线推进，side=支线扩展，branch_main=分支主线推进，hidden=隐藏分支（需满足特定条件）`

const props = defineProps({
  packName: {
    type: String,
    default: ''
  },
  storyGraph: {
    type: Object,
    default: () => ({})
  },
  apiPresets: {
    type: Array,
    default: () => []
  },
  previewSpoilerGuard: {
    type: Boolean,
    default: true
  },
  aiLoading: {
    type: String,
    default: ''
  }
})

const emit = defineEmits([
  'update:pack-name',
  'update:story-graph',
  'update-pack-settings',
  'generate-storyline',
  'clear-storyline',
  'manual-judge'
])

const DEFAULT_EXPAND_PROMPT_TEMPLATE = `你是一位专业的互动叙事架构师。请基于以下当前剧情书的「现有剧情节点」「最近的剧情原文」与「启用的世界书」，在现有剧情大纲的基础上进行逻辑延展与支线扩写，用于 Mermaid 流程图可视化编辑。

═══════════════════════════════════════
【现有剧情节点】
{{现有剧情节点}}

【最近的剧情原文】
{{剧情原文}}

【启用的世界书】
{{启用世界书}}
═══════════════════════════════════════

▌一、扩充核心原则

1. 保留与继承
   - 必须完整保留现有的所有节点和连线，不得删除、修改或重命名任何已有节点。
   - 新节点应作为现有节点的后续延展、支线分叉或平行事件线加入。
   - 新节点的 ID 必须使用全新的唯一标识，不得与已有节点 ID 冲突。

2. 人称与视角
   - 严禁在剧情节点中使用「你」「我」「我们」等第一/第二人称代词。
   - 所有描述必须使用角色名、称号、代称或第三人称（如「主角」「冒险者」「少年」等）。
   - 节点内容应采用客观叙述视角，像一位旁观的编年史记录者在书写事件经过。

3. 推进方式
   - 剧情必须以「时间节点 + 具体事件 + 引入/遭遇角色」三要素来推进，而非抽象地罗列主题或情绪。
   - 每个新节点应清晰描述：什么时间发生了什么事、在哪里发生、哪些角色参与或被引入。
   - 事件描述需要有具体细节，至少包含起因、关键转折、结果或悬念。

4. 大纲体裁
   - 采用「剧情大纲」体裁，每个新节点 100-300 字左右。
   - 不要写成聊天对白脚本，不要写成流水账式的行动清单。
   - 节点标题应简洁有力，如「黎明前的密谈」「古堡地下的祭坛」等场景化命名。

▌二、节奏与张力控制

5. 叙事节奏的呼吸感
   - 严禁全程高压节奏。新增节点必须有「张弛有度」的设计：
     · 紧张事件之后安排缓冲节点（休整、探索、日常互动、情报收集）。
     · 穿插低强度节点：角色交谈、探索新地点、情报整理、修炼/准备阶段等。
   - 不要让主角连续遭遇 3 个以上的突发危机事件。

6. 悬念与伏笔
   - 新增节点中应埋下 1-2 个新的伏笔或未解之谜。
   - 可以呼应或揭示现有节点中已埋下的伏笔。

▌三、扩充结构设计

7. 扩充方向
   - 为现有的末端节点（没有后续连线的节点）补充后续发展。
   - 为现有的主线节点添加新的支线分叉。
   - 引入新的角色、势力或事件来丰富剧情维度。
   - 如果现有节点缺少结局方向，应补充至少 1 个结局方向节点。

8. 分支选择
   - 分支处的选择应当是「路径选择」而非「对错选择」。
   - 避免强制二选一、锁死路线的设计。
   - 新增分支应与现有剧情线产生关联，不要写成完全独立的故事。

9. 新增规模
   - 新增 5-10 个剧情节点。
   - 每个新节点至少有 1 条连线与现有或其他新节点相连。
   - 新节点的后续推进连线不超过 3 条。

▌四、世界书整合

10. 世界书元素融入
    - 优先保留现有剧情中的核心设定。在不冲突的前提下，积极吸收世界书中的地点、势力、NPC、规则等。
    - 涉及新人物的节点中，必须包含该人物的详情信息（外貌、性格、动机与立场）。

▌五、输出格式

请严格按以下 JSON 格式输出完整图谱（包含新旧所有节点和连线，不要包含 markdown 代码块标记）：
{
  "nodes": [
    {
      "id": "唯一ID",
      "title": "节点标题（场景化命名）",
      "content": "节点内容（100-300字的剧情大纲描述）",
      "nodeRole": "start|main|branch_side|branch_main|ending",
      "choiceLabel": "从上一个节点到达此处时的选择描述",
      "tags": ["相关标签"]
    }
  ],
  "edges": [
    {
      "from": "起始节点ID",
      "to": "目标节点ID",
      "edgeRole": "main|side|branch_main|hidden",
      "choiceText": "玩家看到的选择描述"
    }
  ]
}

nodeRole 说明：start=序章/起点，main=主线节点，branch_side=支线节点，branch_main=分支主线，ending=结局方向
edgeRole 说明：main=主线推进，side=支线扩展，branch_main=分支主线推进，hidden=隐藏分支（需满足特定条件）`

const DEFAULT_JUDGMENT_PROMPT_TEMPLATE = getDefaultJudgmentPromptTemplate()

const showSettingsModal = ref(false)
const showNodeEditorModal = ref(false)
const activeNodeId = ref('')

const showGenerationPrompt = ref(false)
const showExpandPrompt = ref(false)
const showJudgmentPrompt = ref(false)

function openSettingsModal() {
  showSettingsModal.value = true
  showGenerationPrompt.value = false
  showExpandPrompt.value = false
  showJudgmentPrompt.value = false
}

function closeSettingsModal() {
  showSettingsModal.value = false
}

function handleGenerateStoryline(isExpand = false) {
  emit('generate-storyline', isExpand)
}

const getDefaultPromptTemplate = () => getDefaultStorylinePromptTemplate()
const getDefaultExpandPromptTemplate = () => getDefaultStorylineExpandPromptTemplate()
const getDefaultJudgmentTemplate = () => getDefaultJudgmentPromptTemplate()

const editableNodes = computed(() => {
  const nodes = Array.isArray(props.storyGraph?.nodes) ? props.storyGraph.nodes : []
  return nodes
})

const editableEdges = computed(() => {
  const edges = Array.isArray(props.storyGraph?.edges) ? props.storyGraph.edges : []
  return edges
})

const storySettings = computed(() => ({
  apiPresetId: props.storyGraph?.settings?.apiPresetId ?? null,
  judgmentApiPresetId: props.storyGraph?.settings?.judgmentApiPresetId ?? null,
  expandApiPresetId: props.storyGraph?.settings?.expandApiPresetId ?? null,
  storySourceText: String(props.storyGraph?.settings?.storySourceText || ''),
  generationPromptTemplate: String(props.storyGraph?.settings?.generationPromptTemplate || '').trim() || getDefaultPromptTemplate(),
  expandPromptTemplate: String(props.storyGraph?.settings?.expandPromptTemplate || '').trim() || getDefaultExpandPromptTemplate(),
  judgmentPromptTemplate: String(props.storyGraph?.settings?.judgmentPromptTemplate || '').trim() || getDefaultJudgmentTemplate(),
  sendSourceCount: Number(props.storyGraph?.settings?.sendSourceCount) || 6,
  judgeInterval: Number(props.storyGraph?.settings?.judgeInterval) || 2,
  expandInterval: Number(props.storyGraph?.settings?.expandInterval) || 0,
  autoExpandEnabled: props.storyGraph?.settings?.autoExpandEnabled === true,
  spoilerGuardEnabled: props.storyGraph?.settings?.spoilerGuardEnabled !== false
}))

const visitedNodeIds = computed(() => {
  const ids = props.storyGraph?.runtime?.visitedNodeIds
  return Array.isArray(ids) ? new Set(ids) : new Set()
})

const displayNodes = computed(() => {
  const spoilerEnabled = storySettings.value.spoilerGuardEnabled
  const currentId = currentRuntimeNodeId.value
  const visited = visitedNodeIds.value

  return editableNodes.value.map(node => {
    const isVisited = visited.has(node.id)
    const isCurrent = node.id === currentId
    const locked = spoilerEnabled && !isVisited && !isCurrent
    return { ...node, visited: isVisited, locked }
  })
})

const nodeCount = computed(() => editableNodes.value.length)
const edgeCount = computed(() => editableEdges.value.length)
const spoilerGuardLabel = computed(() => storySettings.value.spoilerGuardEnabled ? '防剧透已启用' : '防剧透已关闭')

const resolvedActiveNodeId = computed(() => {
  const nodes = editableNodes.value
  if (!nodes.length) return ''
  if (activeNodeId.value && nodes.some(node => node.id === activeNodeId.value)) return activeNodeId.value
  return nodes[0]?.id || ''
})

const activeNode = computed(() => editableNodes.value.find(node => node.id === resolvedActiveNodeId.value) || null)

const activeOutgoingEdges = computed(() => editableEdges.value.filter(edge => edge.from === resolvedActiveNodeId.value))

const currentRuntimeNodeId = computed(() => {
  return props.storyGraph?.runtime?.currentNodeId || props.storyGraph?.rootNodeId || editableNodes.value[0]?.id || ''
})

const currentRuntimeNode = computed(() => editableNodes.value.find(node => node.id === currentRuntimeNodeId.value) || null)

const currentNodeTitle = computed(() => currentRuntimeNode.value?.title || '尚未定位剧情节点')
const currentNodeContent = computed(() => {
  const text = currentRuntimeNode.value?.content || ''
  return text || '当前没有可注入的剧情节点内容。'
})

const nextCandidateNodes = computed(() => {
  const currentId = currentRuntimeNodeId.value
  if (!currentId) return []
  const candidates = editableEdges.value
    .filter(edge => edge.from === currentId && edge.to)
    .map(edge => {
      const target = editableNodes.value.find(node => node.id === edge.to)
      if (!target) return null
      return {
        id: target.id,
        title: target.title || '未命名节点',
        preview: getNodePreview(target.content)
      }
    })
    .filter(Boolean)
  return candidates.slice(0, 4)
})

const graphDefinition = computed(() => {
  const nodes = displayNodes.value
  const edges = editableEdges.value

  if (!nodes.length) {
    return `flowchart LR
empty["当前暂无剧情节点"]
classDef empty fill:#211b18,stroke:#d4a853,color:#fff3d9,stroke-width:1.5px;
class empty empty;`
  }

  const lines = [
    'flowchart LR',
    'classDef start fill:#1f3340,stroke:#8cc6ff,color:#ecf8ff,stroke-width:1.5px;',
    'classDef main fill:#332616,stroke:#d4a853,color:#fff3d9,stroke-width:1.5px;',
    'classDef branch_side fill:#2b2038,stroke:#cda8ff,color:#f2ebff,stroke-width:1.5px;',
    'classDef branch_main fill:#19352a,stroke:#79dfb5,color:#eafff5,stroke-width:1.5px;',
    'classDef ending fill:#3c2024,stroke:#ff9cab,color:#ffeef1,stroke-width:1.5px;',
    'classDef hidden fill:#1a1d2b,stroke:#66708b,color:#dbe2f2,stroke-dasharray: 5 3;',
    'classDef locked fill:#16141c,stroke:#504b64,color:#8a83a3,stroke-dasharray: 3 3;'
  ]

  nodes.forEach((node) => {
    const isCurrent = node.id === currentRuntimeNodeId.value
    const displayTitle = node.locked ? '🔒 ???' : (node.title || '未命名节点')
    const safeTitle = sanitizeMermaidText(displayTitle)

    lines.push(`${node.id}["${safeTitle}"]`)
    
    if (node.locked) {
      lines.push(`class ${node.id} locked;`)
    } else {
      lines.push(`class ${node.id} ${normalizeNodeRoleClass(node.nodeRole)};`)
      if (isCurrent) {
        // 当前节点加粗高亮样式覆盖
        lines.push(`style ${node.id} stroke-width:3px,stroke:#79dfb5;`)
      }
    }
  })

  edges.forEach((edge) => {
    if (!edge.from || !edge.to) return
    const fromNode = nodes.find(n => n.id === edge.from)
    const toNode = nodes.find(n => n.id === edge.to)
    
    const isLocked = (fromNode && fromNode.locked) || (toNode && toNode.locked)
    const label = isLocked ? '???' : sanitizeMermaidText(edge.choiceText || getNodeRoleLabel(edge.edgeRole))
    
    if (isLocked) {
      lines.push(`${edge.from} -.->|${label}| ${edge.to}`)
    } else {
      lines.push(`${edge.from} -->|${label}| ${edge.to}`)
    }
  })

  return lines.join('\n')
})

const nodeDetails = computed(() => {
  const details = {}
  editableNodes.value.forEach((node) => {
    details[node.id] = {
      title: node.title || '未命名节点',
      typeLabel: getNodeRoleLabel(node.nodeRole),
      summary: node.content || '暂无节点内容',
      fields: [
        { label: '节点类型', value: getNodeRoleLabel(node.nodeRole) },
        { label: '选择文案', value: node.choiceLabel || '—' },
        { label: '标签', value: Array.isArray(node.tags) && node.tags.length ? node.tags.join('、') : '—' },
        { label: '内容', value: node.content || '暂无节点内容' }
      ],
      rawLabel: `${node.title || '未命名节点'}｜${node.content || '暂无节点内容'}`
    }
  })
  return details
})

function sanitizeMermaidText(value) {
  return String(value || '')
    .replace(/"/g, '＂')
    .replace(/'/g, '＇')
    .replace(/\[/g, '［')
    .replace(/\]/g, '］')
    .replace(/\(/g, '（')
    .replace(/\)/g, '）')
    .replace(/\{/g, '｛')
    .replace(/\}/g, '｝')
    .replace(/</g, '‹')
    .replace(/>/g, '›')
    .replace(/\|/g, '｜')
    .replace(/`/g, '｀')
    .replace(/;/g, '；')
}

function normalizeNodeRoleClass(role) {
  if (role === 'start') return 'start'
  if (role === 'branch_side' || role === 'side') return 'branch_side'
  if (role === 'branch_main') return 'branch_main'
  if (role === 'ending') return 'ending'
  return 'main'
}

function getNodeRoleLabel(role) {
  if (role === 'start') return '起点'
  if (role === 'branch_side' || role === 'side') return '分支支线'
  if (role === 'branch_main') return '分支主线'
  if (role === 'ending') return '终点'
  if (role === 'hidden') return '隐藏分支'
  return '主线'
}

function getNodePreview(content) {
  const text = String(content || '').trim()
  if (!text) return '暂无内容'
  return text.length > 46 ? `${text.slice(0, 46)}…` : text
}

function emitPackNameUpdate(value) {
  emit('update:pack-name', value)
}

function cloneGraph() {
  return JSON.parse(JSON.stringify(props.storyGraph || {}))
}

function emitStoryGraph(graph) {
  emit('update:story-graph', graph)
}

function ensureGraphSkeleton(graph) {
  if (!Array.isArray(graph.nodes)) graph.nodes = []
  if (!Array.isArray(graph.edges)) graph.edges = []

  graph.settings = normalizeStoryBookPromptSettings({
    apiPresetId: null,
    judgmentApiPresetId: null,
    expandApiPresetId: null,
    storySourceText: '',
    generationPromptTemplate: getDefaultPromptTemplate(),
    expandPromptTemplate: getDefaultExpandPromptTemplate(),
    judgmentPromptTemplate: getDefaultJudgmentTemplate(),
    sendSourceCount: 6,
    judgeInterval: 2,
    expandInterval: 0,
    autoExpandEnabled: false,
    spoilerGuardEnabled: true,
    ...(graph.settings && typeof graph.settings === 'object' ? graph.settings : {})
  })

  if (!String(graph.settings.judgmentPromptTemplate || '').trim()) {
    graph.settings.judgmentPromptTemplate = getDefaultJudgmentTemplate()
  }

  graph.runtime = {
    currentNodeId: '',
    visitedNodeIds: [],
    lastEvaluatedAt: 0,
    evaluationTurnCounter: 0,
    lastInjectedNodeIds: [],
    ...(graph.runtime && typeof graph.runtime === 'object' ? graph.runtime : {})
  }

  return graph
}

function toggleSettingsPanel() {
  showSettingsModal.value = !showSettingsModal.value
}

function createNode() {
  return {
    id: `story_node_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    title: '新剧情节点',
    content: '',
    nodeRole: editableNodes.value.length === 0 ? 'start' : 'main',
    spoilerLevel: 0,
    choiceLabel: '',
    tags: [],
    x: 0,
    y: 0,
    enabled: true
  }
}

function createEdge(from = '') {
  return {
    id: `story_edge_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    from,
    to: '',
    edgeRole: 'main',
    conditionText: '',
    choiceText: '',
    priority: 0
  }
}

async function handleClearStoryline() {
  const confirmed = await dialog.confirm('确定要清空当前剧情线的所有节点和连线吗？此操作不可撤销！')
  if (confirmed) {
    emit('clear-storyline')
  }
}

async function removeActiveNode() {
  const activeId = resolvedActiveNodeId.value || activeNodeId.value
  if (!activeId) return
  
  const confirmed = await dialog.confirm('确定要删除这个剧情节点及其相关的所有连线吗？')
  if (!confirmed) return
  
  const graph = ensureGraphSkeleton(cloneGraph())
  graph.nodes = graph.nodes.filter(node => node.id !== activeId)
  graph.edges = graph.edges.filter(edge => edge.from !== activeId && edge.to !== activeId)
  
  if (graph.rootNodeId === activeId) {
    graph.rootNodeId = graph.nodes[0]?.id || ''
  }
  
  if (graph.runtime.currentNodeId === activeId) {
    graph.runtime.currentNodeId = graph.rootNodeId || graph.nodes[0]?.id || ''
  }
  
  graph.runtime.visitedNodeIds = Array.isArray(graph.runtime.visitedNodeIds)
    ? graph.runtime.visitedNodeIds.filter(id => id !== activeId)
    : []
    
  activeNodeId.value = graph.nodes[0]?.id || ''
  emitStoryGraph(graph)
  closeNodeEditor()
}

function handleAddNode() {
  const graph = ensureGraphSkeleton(cloneGraph())
  const node = createNode()
  graph.nodes.push(node)
  if (!graph.rootNodeId) graph.rootNodeId = node.id
  if (!graph.runtime.currentNodeId) graph.runtime.currentNodeId = node.id
  activeNodeId.value = node.id
  showNodeEditorModal.value = true
  emitStoryGraph(graph)
}

function selectNode(nodeId) {
  activeNodeId.value = nodeId
  showNodeEditorModal.value = true
}

function openActiveNodeEditor(nodeId = '') {
  const requestedNodeId = String(nodeId || '').trim()
  const targetId = requestedNodeId && editableNodes.value.some(node => node.id === requestedNodeId)
    ? requestedNodeId
    : (resolvedActiveNodeId.value || editableNodes.value[0]?.id || '')

  if (!targetId) return

  activeNodeId.value = targetId
  showNodeEditorModal.value = true
}

function closeNodeEditor() {
  showNodeEditorModal.value = false
}

function updateSettingsField(field, value) {
  const graph = ensureGraphSkeleton(cloneGraph())
  graph.settings[field] = value
  emitStoryGraph(graph)
}

function restoreDefaultPromptTemplate() {
  updateSettingsField('generationPromptTemplate', getDefaultPromptTemplate())
}

function restoreDefaultExpandTemplate() {
  updateSettingsField('expandPromptTemplate', getDefaultExpandPromptTemplate())
}

function restoreDefaultJudgmentTemplate() {
  updateSettingsField('judgmentPromptTemplate', getDefaultJudgmentTemplate())
}

function updateNodeField(field, value) {
  const graph = ensureGraphSkeleton(cloneGraph())
  const node = graph.nodes.find(item => item.id === resolvedActiveNodeId.value)
  if (!node) return
  node[field] = value
  emitStoryGraph(graph)
}

function updateNodeTags(value) {
  const tags = String(value || '')
    .split(/[,，、|｜]/)
    .map(item => item.trim())
    .filter(Boolean)
  updateNodeField('tags', tags)
}

function addEdgeFromActiveNode() {
  const activeId = resolvedActiveNodeId.value
  if (!activeId) return
  const graph = ensureGraphSkeleton(cloneGraph())
  graph.edges.push(createEdge(activeId))
  emitStoryGraph(graph)
}

function updateEdgeField(edgeId, field, value) {
  const graph = ensureGraphSkeleton(cloneGraph())
  const edge = graph.edges.find(item => item.id === edgeId)
  if (!edge) return
  edge[field] = value
  emitStoryGraph(graph)
}

function removeEdge(edgeId) {
  const graph = ensureGraphSkeleton(cloneGraph())
  graph.edges = graph.edges.filter(edge => edge.id !== edgeId)
  emitStoryGraph(graph)
}

function selectableTargetNodes(edgeId) {
  const currentId = resolvedActiveNodeId.value
  return editableNodes.value.filter(node => node.id !== currentId)
}

function applySpoilerPreview() {
  const graph = ensureGraphSkeleton(cloneGraph())
  const runtime = graph.runtime || {}
  const currentId = runtime.currentNodeId || graph.rootNodeId || graph.nodes[0]?.id || ''
  if (!currentId) return
  const visited = Array.isArray(runtime.visitedNodeIds) ? runtime.visitedNodeIds : []
  const normalizedVisited = [...new Set([...visited, currentId])]
  graph.runtime = {
    ...runtime,
    currentNodeId: currentId,
    visitedNodeIds: normalizedVisited,
    lastInjectedNodeIds: editableEdges.value
      .filter(edge => edge.from === currentId && edge.to)
      .map(edge => edge.to)
      .slice(0, 3)
  }
  emitStoryGraph(graph)
}
</script>

<style scoped>
/* === 当前节点标识 === */
.current-node-indicator {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin-bottom: 8px;
  border-radius: 999px;
  color: #ffffff;
  background:
    radial-gradient(circle at 30% 28%, rgba(255, 255, 255, 0.34), rgba(255, 255, 255, 0.08) 58%, rgba(255, 255, 255, 0.02) 100%),
    rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.22);
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.05),
    0 0 14px rgba(255, 255, 255, 0.22);
  animation: current-cursor-float 2.2s ease-in-out infinite;
}

.current-node-indicator i {
  font-size: 13px;
  transform: rotate(-14deg);
  filter: drop-shadow(0 0 8px rgba(255, 255, 255, 0.5));
}

@keyframes current-cursor-float {
  0%, 100% {
    transform: translateY(0);
    box-shadow:
      0 0 0 1px rgba(255, 255, 255, 0.05),
      0 0 12px rgba(255, 255, 255, 0.18);
  }
  50% {
    transform: translateY(-2px);
    box-shadow:
      0 0 0 1px rgba(255, 255, 255, 0.08),
      0 0 18px rgba(255, 255, 255, 0.28);
  }
}

.visited-node-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  color: rgba(121, 223, 181, 0.6);
  font-size: 13px;
}

.node-card.is-current {
  border-color: rgba(121, 223, 181, 0.35) !important;
  background: linear-gradient(180deg, rgba(121, 223, 181, 0.08), rgba(18, 17, 23, 0.9)) !important;
}

.node-card.is-locked {
  opacity: 0.55;
  cursor: not-allowed !important;
  border-color: rgba(100, 100, 120, 0.2) !important;
  background: linear-gradient(180deg, rgba(30, 28, 36, 0.7), rgba(22, 20, 28, 0.85)) !important;
  position: relative;
  overflow: hidden;
}

.node-card.is-locked::after {
  content: '';
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    45deg,
    transparent,
    transparent 8px,
    rgba(80, 75, 100, 0.08) 8px,
    rgba(80, 75, 100, 0.08) 16px
  );
  pointer-events: none;
  border-radius: inherit;
}

.spoiler-blur {
  filter: blur(4px);
  user-select: none;
  pointer-events: none;
}

.btn.accent {
  background: linear-gradient(135deg, rgba(121, 223, 181, 0.15), rgba(121, 223, 181, 0.08));
  color: #79dfb5;
  border: 1px solid rgba(121, 223, 181, 0.2);
}

.btn.accent:hover {
  background: linear-gradient(135deg, rgba(121, 223, 181, 0.25), rgba(121, 223, 181, 0.12));
  border-color: rgba(121, 223, 181, 0.4);
}

.storybook-editor {
  display: flex;
  flex: 1;
  min-height: 0;
}

.editor-shell {
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: 100%;
  min-height: 0;
}

.editor-main {
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;
  overflow: visible;
}

.editor-sidebar {
  display: flex;
  flex-direction: column;
  gap: 24px;
  overflow: visible;
}

.editor-topbar,
.runtime-preview-card,
.sidebar-card {
  background: linear-gradient(180deg, rgba(23, 20, 24, 0.8), rgba(18, 17, 23, 0.9));
  border: 1px solid rgba(212, 168, 83, 0.08);
  border-radius: 14px;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.18);
  backdrop-filter: blur(8px);
}

.editor-topbar {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 18px;
  flex-wrap: wrap;
}

@media (max-width: 768px) {
  .editor-topbar {
    flex-direction: column;
    align-items: stretch;
  }
  
  .editor-actions {
    flex-wrap: wrap !important;
    justify-content: flex-start !important;
    width: 100%;
  }

  .editor-actions .btn {
    flex: 0 0 auto;
  }

  .mobile-icon-only {
    display: none;
  }
  
  .icon-btn-mobile {
    padding: 0 10px;
  }

  .icon-btn-desktop-only {
    display: none !important;
  }
  
  .editor-actions {
    justify-content: space-between !important;
  }
}

.top-icon-actions-mobile {
  display: none;
}

@media (max-width: 768px) {
  .top-icon-actions-mobile {
    display: flex;
    gap: 8px;
  }
}

.editor-title-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.editor-badge {
  display: inline-flex;
  width: fit-content;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 12px;
  color: rgba(255, 249, 234, 0.7);
  background: rgba(212, 168, 83, 0.06);
  border: 1px solid rgba(212, 168, 83, 0.12);
}

.editor-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.pack-name-input {
  min-width: 0;
  width: min(100%, 440px);
  font-size: 20px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: #fff9ea;
  background: transparent;
  border: none;
  border-bottom: 1px solid rgba(212, 168, 83, 0.18);
  padding: 4px 0;
}

.pack-name-input:focus {
  outline: none;
  border-bottom-color: #d4a853;
}

.editor-subtitle {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  color: rgba(255, 248, 231, 0.72);
  font-size: 12px;
}

.divider {
  opacity: 0.45;
}

.editor-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.graph-panel {
  min-height: 520px;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid rgba(212, 168, 83, 0.08);
  background:
    radial-gradient(circle at top, rgba(212, 168, 83, 0.04), transparent 38%),
    linear-gradient(180deg, rgba(14, 12, 18, 0.8), rgba(10, 8, 14, 0.9));
  backdrop-filter: blur(8px);
}

.runtime-preview-card {
  padding: 20px 24px;
}

.card-header,
.sidebar-card-header,
.edge-editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.card-header h4,
.sidebar-card-header h4,
.edge-editor-header h5 {
  margin: 0;
  color: #fff3d9;
}

.card-header p,
.sidebar-card-header p {
  margin: 4px 0 0;
  color: rgba(255, 249, 234, 0.6);
  font-size: 12px;
}



.sidebar-card {
  padding: 16px;
}

.setting-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 14px;
}

.setting-row-responsive {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.setting-row-responsive-fourth {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.checkbox-group {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 12px;
}

.custom-toggle {
  display: inline-flex;
  align-items: center;
  cursor: pointer;
  user-select: none;
  gap: 10px;
}

.custom-toggle input {
  display: none;
}

.toggle-slider {
  position: relative;
  width: 36px;
  height: 20px;
  background-color: rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  transition: .3s;
  box-shadow: inset 0 1px 3px rgba(0,0,0,0.3);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.toggle-slider:before {
  position: absolute;
  content: "";
  height: 14px;
  width: 14px;
  left: 2px;
  bottom: 2px;
  background-color: #d4a853;
  border-radius: 50%;
  transition: .3s;
}

.custom-toggle input:checked + .toggle-slider {
  background-color: rgba(212, 168, 83, 0.2);
  border-color: rgba(212, 168, 83, 0.3);
}

.custom-toggle input:checked + .toggle-slider:before {
  transform: translateX(16px);
  background-color: #fff9ea;
  box-shadow: 0 0 8px rgba(212, 168, 83, 0.8);
}

.toggle-label {
  color: rgba(255, 249, 234, 0.82);
  font-size: 13px;
}

@media (max-width: 768px) {
  .setting-row-responsive,
  .setting-row-responsive-fourth {
    grid-template-columns: 1fr;
  }

  .checkbox-group {
    flex-direction: row;
    justify-content: flex-start;
    gap: 16px;
    margin-top: 8px;
  }
}

.setting-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: rgba(255, 249, 234, 0.82);
  font-size: 13px;
}

.setting-item.checkbox {
  flex-direction: row;
  align-items: center;
}

.collapsible-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 10px 14px;
  cursor: pointer;
  user-select: none;
  background: rgba(18, 16, 22, 0.5);
  border: 1px solid rgba(212, 168, 83, 0.08);
  border-radius: 8px;
  transition: all 0.2s ease;
}

.collapsible-header:hover {
  background: rgba(26, 23, 30, 0.8);
  border-color: rgba(212, 168, 83, 0.15);
}

.collapsible-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 500;
  color: #fff9ea;
}

.collapsible-title i {
  font-size: 12px;
  color: rgba(212, 168, 83, 0.6);
  transition: transform 0.2s ease;
}

.collapsible-title i.expanded {
  transform: rotate(90deg);
}

.prompt-reset-btn {
  padding: 4px;
  width: 26px;
  height: 26px;
  font-size: 13px;
  color: rgba(255, 249, 234, 0.5);
  background: transparent;
  border: none;
}

.prompt-reset-btn:hover {
  color: #fff;
  background: rgba(212, 168, 83, 0.15);
  border-radius: 6px;
}

.collapsible-body {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.setting-hint {
  color: rgba(255, 249, 234, 0.54);
  font-size: 12px;
  line-height: 1.6;
}

.setting-item-with-action {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.collapsible-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 10px 14px;
  cursor: pointer;
  user-select: none;
  background: rgba(18, 16, 22, 0.5);
  border: 1px solid rgba(212, 168, 83, 0.08);
  border-radius: 8px;
  transition: all 0.2s ease;
}

.collapsible-header:hover {
  background: rgba(26, 23, 30, 0.8);
  border-color: rgba(212, 168, 83, 0.15);
}

.collapsible-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 500;
  color: #fff9ea;
}

.collapsible-title i {
  font-size: 12px;
  color: rgba(212, 168, 83, 0.6);
  transition: transform 0.2s ease;
}

.collapsible-title i.expanded {
  transform: rotate(90deg);
}

.prompt-reset-btn {
  padding: 4px;
  width: 26px;
  height: 26px;
  font-size: 13px;
  color: rgba(255, 249, 234, 0.5);
  background: transparent;
  border: none;
}

.prompt-reset-btn:hover {
  color: #fff;
  background: rgba(212, 168, 83, 0.15);
  border-radius: 6px;
}

.collapsible-body {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.collapsible-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 10px 14px;
  cursor: pointer;
  user-select: none;
  background: rgba(18, 16, 22, 0.5);
  border: 1px solid rgba(212, 168, 83, 0.08);
  border-radius: 8px;
  transition: all 0.2s ease;
}

.collapsible-header:hover {
  background: rgba(26, 23, 30, 0.8);
  border-color: rgba(212, 168, 83, 0.15);
}

.collapsible-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 500;
  color: #fff9ea;
}

.collapsible-title i {
  font-size: 12px;
  color: rgba(212, 168, 83, 0.6);
  transition: transform 0.2s ease;
}

.collapsible-title i.expanded {
  transform: rotate(90deg);
}

.prompt-reset-btn {
  padding: 4px;
  width: 26px;
  height: 26px;
  font-size: 13px;
  color: rgba(255, 249, 234, 0.5);
  background: transparent;
  border: none;
}

.prompt-reset-btn:hover {
  color: #fff;
  background: rgba(212, 168, 83, 0.15);
  border-radius: 6px;
}

.collapsible-body {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.setting-row-half {
  display: flex;
  gap: 14px;
}

.setting-row-half > .setting-item {
  flex: 1;
}

.setting-row-third {
  display: flex;
  gap: 12px;
}

.setting-row-third > .setting-item {
  flex: 1;
}

.setting-row-fourth {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}

.setting-row-fourth > .setting-item,
.setting-row-fourth > .checkbox-group {
  flex: 1;
}

.setting-section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: rgba(212, 168, 83, 0.75);
  letter-spacing: 0.5px;
  padding: 4px 0 2px;
  border-bottom: 1px solid rgba(212, 168, 83, 0.08);
  margin-top: 4px;
}

.setting-section-title i {
  font-size: 12px;
  opacity: 0.7;
}

.checkbox-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 4px;
}

.setting-item.checkbox.compact {
  font-size: 13px;
  gap: 6px;
}

.setting-item.checkbox.compact span {
  font-size: 13px;
}

.dark-input {
  width: 100%;
  border-radius: 8px;
  border: 1px solid rgba(212, 168, 83, 0.12);
  background: rgba(18, 16, 22, 0.6);
  color: #f1e4cc;
  padding: 10px 12px;
  transition: all 0.2s ease;
}

.dark-input:focus {
  outline: none;
  border-color: rgba(212, 168, 83, 0.35);
  background: rgba(26, 23, 30, 0.8);
  box-shadow: 0 0 0 3px rgba(212, 168, 83, 0.05);
}

.textarea {
  min-height: 150px;
  resize: vertical;
}

.prompt-template-input {
  min-height: 260px;
  line-height: 1.68;
}

.node-editor-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(10, 10, 16, 0.85);
  backdrop-filter: blur(12px);
}

.node-editor-modal {
  width: min(920px, calc(100vw - 32px));
  max-height: min(88vh, 980px);
  display: flex;
  flex-direction: column;
  border-radius: 20px;
  background: linear-gradient(180deg, rgba(23, 20, 24, 0.98), rgba(18, 17, 23, 0.98));
  border: 1px solid rgba(212, 168, 83, 0.28);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
  overflow: hidden;
}

.node-editor-modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 24px;
  border-bottom: 1px solid rgba(212, 168, 83, 0.18);
  background: rgba(212, 168, 83, 0.06);
}

.node-editor-modal-title h4 {
  margin: 0;
  color: #fcebc0;
  font-size: 18px;
  letter-spacing: 0.05em;
}

.node-editor-modal-title p {
  margin: 6px 0 0;
  color: rgba(255, 249, 234, 0.62);
  font-size: 12px;
}

.node-editor-modal-body {
  overflow: auto;
  padding: 24px;
}

.node-editor-modal-body::-webkit-scrollbar {
  width: 6px;
}

.node-editor-modal-body::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.03);
}

.node-editor-modal-body::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.24);
  border-radius: 999px;
}

.node-editor-modal-body::-webkit-scrollbar-thumb:hover {
  background: rgba(212, 168, 83, 0.38);
}

.node-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 14px;
  margin-top: 14px;
}

.edge-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 14px;
}

.node-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: left;
  border: 1px solid rgba(212, 168, 83, 0.08);
  border-radius: 12px;
  background: rgba(30, 26, 33, 0.4);
  padding: 12px;
  color: #e5dac1;
  cursor: pointer;
  transition: all 0.25s ease;
}

.node-card:hover {
  border-color: rgba(212, 168, 83, 0.25);
  background: rgba(45, 38, 45, 0.6);
  transform: translateY(-1px);
}

.node-card.active {
  border-color: rgba(212, 168, 83, 0.4);
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.08), rgba(30, 26, 33, 0.6));
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2), inset 0 0 0 1px rgba(212, 168, 83, 0.1);
  transform: translateY(-1px);
}

.node-card-title {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.node-card-title em {
  font-style: normal;
  color: rgba(243, 217, 149, 0.85);
  font-size: 12px;
}

.node-card-preview {
  color: rgba(255, 249, 234, 0.62);
  font-size: 12px;
  line-height: 1.5;
}

.edge-card {
  border: 1px solid rgba(212, 168, 83, 0.08);
  border-radius: 12px;
  padding: 12px;
  background: rgba(26, 23, 30, 0.5);
  transition: border-color 0.2s ease;
}

.edge-card:hover {
  border-color: rgba(212, 168, 83, 0.18);
}

.edge-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 10px;
}

.edge-row label {
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: rgba(255, 249, 234, 0.8);
  font-size: 12px;
}

.edge-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 4px;
}

.btn {
  padding: 10px 18px;
  border-radius: 10px;
  border: 1px solid rgba(212, 168, 83, 0.18);
  background: rgba(255, 255, 255, 0.05);
  color: #fff9ea;
  cursor: pointer;
  transition: 0.2s ease;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.btn:hover {
  transform: translateY(-1px);
}

.btn.primary {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.22), rgba(179, 127, 31, 0.18));
  color: #f6dfaa;
}

.btn.light {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.18), rgba(255, 255, 255, 0.08));
}

.btn.ghost {
  background: rgba(255, 255, 255, 0.03);
}

.btn.small {
  padding: 8px 14px;
  font-size: 12px;
}

.btn.tiny {
  padding: 6px 10px;
  font-size: 12px;
}

.icon-action-btn {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: 1px solid rgba(212, 168, 83, 0.18);
  background: rgba(255, 255, 255, 0.04);
  color: #f4e0ae;
  cursor: pointer;
}

.icon-action-btn.danger {
  color: #ffb5b5;
  border-color: rgba(255, 126, 126, 0.18);
}

.empty-mini-state {
  border: 1px dashed rgba(212, 168, 83, 0.16);
  border-radius: 12px;
  padding: 14px;
  color: rgba(255, 249, 234, 0.55);
  font-size: 12px;
  line-height: 1.7;
}

@media (max-width: 1180px) {
  .editor-shell {
    grid-template-columns: 1fr;
  }

  .runtime-grid,
  .edge-row {
    grid-template-columns: 1fr;
  }
}
</style>