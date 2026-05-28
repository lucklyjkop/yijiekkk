<template>
  <Transition name="settings">
    <div class="account-settings-screen" :class="{ 'dark-mode': isDarkMode }">
      <!-- 背景层 -->
      <div class="background-layer">
        <div class="bg-gradient"></div>
        <div class="bg-overlay"></div>
      </div>

      <div class="main-content editor-content">
        <!-- 标题区域 -->
        <div class="header-section">
          <div class="header-icon">
            <i class="fas fa-scroll"></i>
          </div>
          <h2 class="page-title">{{ isNew ? '创建剧本' : '编辑剧本' }}</h2>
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
            <div class="account-tab-bar">
              <button
                class="account-tab-btn"
                :class="{ active: currentTab === 'basic' }"
                @click="switchTab('basic')"
              >
                <i class="fas fa-info-circle"></i>
                <span>基础与规则</span>
              </button>
              <button
                class="account-tab-btn"
                :class="{ active: currentTab === 'clues' }"
                @click="switchTab('clues')"
              >
                <i class="fas fa-search"></i>
                <span>关键线索</span>
              </button>
              <button
                class="account-tab-btn"
                :class="{ active: currentTab === 'characters' }"
                @click="switchTab('characters')"
              >
                <i class="fas fa-user-friends"></i>
                <span>预设人物卡</span>
              </button>
              <button
                class="account-tab-btn"
                :class="{ active: currentTab === 'regex' }"
                @click="switchTab('regex')"
              >
                <i class="fas fa-code"></i>
                <span>联机正则</span>
              </button>
              <button
                v-if="isHistoricalScenario"
                class="account-tab-btn"
                :class="{ active: currentTab === 'runtime' }"
                @click="switchTab('runtime')"
              >
                <i class="fas fa-history"></i>
                <span>历史运行态</span>
              </button>
            </div>

            <!-- 基础设定与规则 -->
            <div v-if="currentTab === 'basic'" class="tab-content basic-view">
              <div class="form-group">
                <label>跑团模式</label>
                <div class="mode-toggle-group">
                  <button
                    type="button"
                    class="mode-toggle-btn"
                    :class="{ active: formData.playMode === SCENARIO_PLAY_MODE_DEFAULT }"
                    @click="switchScenarioPlayMode(SCENARIO_PLAY_MODE_DEFAULT)"
                  >
                    <i class="fas fa-scroll"></i>
                    <span>默认跑团</span>
                  </button>
                  <button
                    type="button"
                    class="mode-toggle-btn"
                    :class="{ active: formData.playMode === SCENARIO_PLAY_MODE_IMMERSIVE }"
                    @click="switchScenarioPlayMode(SCENARIO_PLAY_MODE_IMMERSIVE)"
                  >
                    <i class="fas fa-mask"></i>
                    <span>沉浸扮演</span>
                  </button>
                </div>
                <p class="field-tip">注：自由模式（创建房间不选择剧本）会强制回退为默认跑团，禁止使用沉浸扮演。</p>
              </div>

              <div class="form-group">
                <label>剧本名称 <span class="required-star">*</span></label>
                <input type="text" v-model="formData.name" class="text-input" placeholder="输入剧本名称" />
              </div>
              <div class="form-row">
                <div class="form-group half-width">
                  <label>联机人数 <span class="required-star">*</span></label>
                  <select v-model.number="formData.playerCount" class="text-input select-input">
                    <option value="2">2 人</option>
                    <option value="3">3 人</option>
                    <option value="4">4 人</option>
                  </select>
                </div>
                <div class="form-group half-width">
                  <label>主要检定骰子</label>
                  <select v-model.number="formData.diceType" class="text-input select-input">
                    <option value="20">D20 (类 DND 规则)</option>
                    <option value="100">D100 (类 COC 规则)</option>
                    <option value="6">D6 (简易规则)</option>
                    <option value="0">无骰子</option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label>背景故事 (Context) <span class="required-star">*</span></label>
                <textarea v-model="formData.background" class="text-input prompt-textarea" placeholder="描述剧本的世界观、开场情景等..."></textarea>
              </div>
              <div class="form-group">
                <label>特殊规则说明</label>
                <textarea v-model="formData.specialRules" class="text-input prompt-textarea" placeholder="如果该剧本有特殊的机制或规则要求，请在这里说明..."></textarea>
              </div>
              <div class="form-group">
                <div class="action-bar-small prompt-mode-action-bar">
                  <span class="action-title">剧本 DM 提示词（可选）</span>
                  <div class="prompt-mode-actions">
                    <button
                      type="button"
                      class="add-btn prompt-mode-btn"
                      :class="{ active: promptEditMode === DM_PROMPT_EDIT_MODE_DEFAULT }"
                      @click="switchPromptEditMode(DM_PROMPT_EDIT_MODE_DEFAULT)"
                    >
                      默认跑团
                    </button>
                    <button
                      type="button"
                      class="add-btn prompt-mode-btn"
                      :class="{ active: promptEditMode === DM_PROMPT_EDIT_MODE_IMMERSIVE }"
                      @click="switchPromptEditMode(DM_PROMPT_EDIT_MODE_IMMERSIVE)"
                    >
                      沉浸扮演
                    </button>
                    <button class="add-btn" @click="restoreDefaultDmPrompt"><i class="fas fa-undo"></i> 恢复当前模式默认提示词</button>
                  </div>
                </div>
                <textarea
                  v-model="currentEditingDmPrompt"
                  class="text-input prompt-textarea dm-prompt-textarea"
                  :placeholder="currentDmPromptPlaceholder"
                ></textarea>
                <p class="field-tip">当前编辑：{{ currentDmPromptModeLabel }}。联机中加载优先级：房间缓存 > 剧本DM提示词 > 系统默认提示词。</p>
              </div>
            </div>

            <!-- 关键线索 -->
            <div v-if="currentTab === 'clues'" class="tab-content clues-view">
              <div class="action-bar-small">
                <span>预设一些只有 DM 知道的背景知识和秘密。</span>
                <button class="add-btn" @click="addClue"><i class="fas fa-plus"></i> 添加线索</button>
              </div>
              
              <p class="clue-global-help">
                说明：可填写关键词触发（如：血月, 密室），也可填写 if 条件（如：if 林宇.HP < 30 或 if HP < 30）。
                关键词匹配“当前输入 + 最近2条剧情上下文”；关键词与 if 同时填写时需同时满足（AND）。留空表示始终发送。
              </p>

              <div class="clue-list">
                <div v-if="formData.clues.length === 0" class="empty-state-small">暂无关键线索</div>
                <div v-for="(clue, index) in formData.clues" :key="clue.id" class="clue-item" :class="{ expanded: expandedClueIndex === index }">
                  <div class="clue-header collapsible-header" @click="toggleClueExpand(index)">
                    <div class="collapsible-title">
                      <span>{{ clue.name || '未命名线索' }}</span>
                    </div>
                    <div class="collapsible-actions">
                      <button class="icon-btn delete" @click.stop="removeClue(index)" title="删除"><i class="fas fa-trash"></i></button>
                    </div>
                  </div>
                  <div class="clue-body collapsible-body" v-if="expandedClueIndex === index">
                    <div class="form-group" style="margin-bottom: 10px;">
                      <input type="text" v-model="clue.name" class="text-input clue-name" placeholder="线索名称" />
                    </div>
                    <input
                      type="text"
                      v-model="clue.triggerCondition"
                      class="text-input clue-trigger"
                      placeholder="触发条件（关键词/if 语法），留空则始终发送"
                    />
                    <p class="clue-trigger-desc">
                      示例：血月, 密室 ｜ if 林宇.HP < 30 ｜ if HP < 30（不写角色名=任一角色满足）
                    </p>
                    <textarea v-model="clue.content" class="text-input clue-content" placeholder="线索具体内容..."></textarea>
                  </div>
                </div>
              </div>
            </div>

            <!-- 预设人物卡 -->
            <div v-if="currentTab === 'characters'" class="tab-content characters-view">
              <div class="action-bar-small">
                <span>需提供不少于联机人数 ({{ formData.playerCount }}人) 的预设人物卡 <span class="required-star">*</span></span>
                <button class="add-btn" @click="addCharacter"><i class="fas fa-plus"></i> 添加人物卡 ({{ formData.pregenCharacters.length }} / 最低{{ formData.playerCount }})</button>
              </div>

              <div class="character-list">
                <div v-if="formData.pregenCharacters.length === 0" class="empty-state-small">暂无预设人物卡</div>
                
                <!-- 人物卡手风琴效果 -->
                <div v-for="(char, index) in formData.pregenCharacters" :key="char.id" class="char-item" :class="{ expanded: expandedCharIndex === index }">
                  <div class="char-header" @click="toggleCharExpand(index)">
                    <div class="char-title">
                      <i class="fas fa-user"></i>
                      <span>{{ char.name || '未命名角色' }}</span>
                      <span class="char-subtitle" v-if="char.race || char.class">({{ char.race }} {{ char.class }})</span>
                    </div>
                    <div class="char-actions">
                      <button class="icon-btn delete" @click.stop="removeCharacter(index)" title="删除"><i class="fas fa-trash"></i></button>
                      <i class="fas fa-chevron-down expand-icon"></i>
                    </div>
                  </div>
                  
                  <div class="char-body" v-if="expandedCharIndex === index">
                    <div class="form-row">
                      <div class="form-group">
                        <label>姓名</label>
                        <input type="text" v-model="char.name" class="text-input" placeholder="角色姓名" />
                      </div>
                      <div class="form-group">
                        <label>种族</label>
                        <input type="text" v-model="char.race" class="text-input" placeholder="如：人类、精灵" />
                      </div>
                      <div class="form-group">
                        <label>职业</label>
                        <input type="text" v-model="char.class" class="text-input" placeholder="如：战士、法师" />
                      </div>
                    </div>
                    <div class="form-row">
                      <div class="form-group half-width">
                        <label>HP (当前 / 最大)</label>
                        <div style="display: flex; align-items: center; gap: 10px;">
                          <input type="number" v-model="char.hp" class="text-input" style="width: 80px;" />
                          <span>/</span>
                          <input type="number" v-model="char.maxHp" class="text-input" style="width: 80px;" />
                        </div>
                      </div>
                      <div class="form-group half-width">
                        <label>MP (当前 / 最大)</label>
                        <div style="display: flex; align-items: center; gap: 10px;">
                          <input type="number" v-model="char.mp" class="text-input" style="width: 80px;" />
                          <span>/</span>
                          <input type="number" v-model="char.maxMp" class="text-input" style="width: 80px;" />
                        </div>
                      </div>
                    </div>

                    <div class="form-group">
                      <div class="action-bar-small portrait-action-bar">
                        <label>角色形象 (联机显示)</label>
                        <div class="portrait-action-buttons">
                          <label class="add-btn portrait-upload-btn">
                            <i class="fas fa-image"></i> 选择形象
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/jpg,image/webp"
                              class="portrait-file-input"
                              @change="onCharacterPortraitChange($event, char)"
                            />
                          </label>
                          <button
                            class="add-btn portrait-clear-btn"
                            type="button"
                            @click.stop="clearCharacterPortrait(char)"
                            :disabled="!hasCharacterPortrait(char)"
                          >
                            <i class="fas fa-trash"></i> 清除形象
                          </button>
                        </div>
                      </div>

                      <div class="portrait-preview-box" :class="{ empty: !getCharacterPortraitPreviewUrl(char) }">
                        <img
                          v-if="getCharacterPortraitPreviewUrl(char)"
                          :src="getCharacterPortraitPreviewUrl(char)"
                          class="portrait-preview-image"
                          alt="角色形象预览"
                        />
                        <div v-else class="portrait-empty-state">
                          <i class="fas fa-user-circle"></i>
                          <span>未设置角色形象</span>
                        </div>
                      </div>

                      <p class="portrait-tip">
                        支持 PNG / JPG / WebP，且单图必须小于 5MB。此处仅本地预览，房主开房后会自动上传到联机临时形象库。
                      </p>
                      <p v-if="char.portraitFileName" class="portrait-meta">
                        当前文件：{{ char.portraitFileName }}（{{ formatPortraitFileSize(char.portraitSize) }}）
                      </p>
                    </div>

                    <div class="form-group">
                      <div class="action-bar-small">
                        <label>其他属性 (自定义)</label>
                        <button class="add-btn" @click.stop="addCustomStat(char)"><i class="fas fa-plus"></i> 添加属性</button>
                      </div>
                      <div class="custom-stats-grid">
                        <div v-if="!char.customStats || char.customStats.length === 0" class="empty-state-small" style="padding: 10px 0;">暂无自定义属性</div>
                        <div v-for="(stat, sIdx) in char.customStats" :key="sIdx" class="stat-row">
                          <input type="text" v-model="stat.name" class="text-input" placeholder="属性名 (如:力量)" />
                          <input type="text" v-model="stat.value" class="text-input" placeholder="属性值 (如:16)" />
                          <button class="icon-btn delete" @click.stop="removeCustomStat(char, sIdx)"><i class="fas fa-trash"></i></button>
                        </div>
                      </div>
                    </div>

                    <div class="form-group">
                      <div class="action-bar-small">
                        <label>角色变量 (开局注入)</label>
                        <button class="add-btn" @click.stop="addCharacterVariable(char)"><i class="fas fa-plus"></i> 添加变量</button>
                      </div>
                      <div class="custom-stats-grid">
                        <div v-if="!char.variables || char.variables.length === 0" class="empty-state-small" style="padding: 10px 0;">暂无变量</div>
                        <div v-for="(variable, vIdx) in char.variables" :key="vIdx" class="stat-row">
                          <input type="text" v-model="variable.name" class="text-input" placeholder="变量名 (如:理智值)" />
                          <input type="text" v-model="variable.value" class="text-input" placeholder="变量值 (如:75)" />
                          <button class="icon-btn delete" @click.stop="removeCharacterVariable(char, vIdx)"><i class="fas fa-trash"></i></button>
                        </div>
                      </div>
                    </div>

                    <div class="form-group">
                      <div class="action-bar-small">
                        <label>技能列表</label>
                        <button class="add-btn" @click.stop="addSkill(char)"><i class="fas fa-plus"></i> 添加技能</button>
                      </div>
                      <div class="skills-list">
                        <div v-if="!char.skills || char.skills.length === 0" class="empty-state-small" style="padding: 10px 0;">暂无技能</div>
                        <div v-for="(skill, kIdx) in char.skills" :key="kIdx" class="skill-item-card" :class="{ expanded: expandedSkillIndex === kIdx }">
                          <div class="skill-header collapsible-header" @click="toggleSkillExpand(kIdx)">
                            <div class="collapsible-title">
                              <span>{{ skill.name || '未命名技能' }}</span>
                            </div>
                            <div class="collapsible-actions">
                              <button class="icon-btn delete" @click.stop="removeSkill(char, kIdx)" title="删除"><i class="fas fa-trash"></i></button>
                            </div>
                          </div>
                          <div class="skill-body collapsible-body" v-if="expandedSkillIndex === kIdx">
                            <div class="form-group" style="margin-bottom: 10px;">
                              <input type="text" v-model="skill.name" class="text-input skill-name" placeholder="技能名字" />
                            </div>
                            <div class="form-row" style="margin-bottom: 10px;">
                              <div class="form-group half-width" style="margin-bottom: 0;">
                                <input type="text" v-model="skill.cost" class="text-input" placeholder="技能消耗 (如: 5 MP)" />
                              </div>
                              <div class="form-group half-width" style="margin-bottom: 0;">
                                <input type="text" v-model="skill.condition" class="text-input" placeholder="释放条件 (如: 仅战斗中)" />
                              </div>
                            </div>
                            <textarea v-model="skill.description" class="text-input prompt-textarea-small" placeholder="技能描述..."></textarea>
                            <textarea v-model="skill.effect" class="text-input prompt-textarea-small" placeholder="技能效果..."></textarea>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div class="form-group">
                      <label>公开背景 (其他玩家可见)</label>
                      <textarea v-model="char.background" class="text-input prompt-textarea" placeholder="角色的公开背景故事..."></textarea>
                    </div>
                    <div class="form-group">
                      <label>隐藏秘密 (仅本人和DM可见)</label>
                      <textarea v-model="char.secret" class="text-input prompt-textarea" placeholder="角色不可告人的秘密或私人目标..."></textarea>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 联机正则 -->
            <div v-if="currentTab === 'regex'" class="tab-content regex-view">
              <div class="action-bar-small">
                <span>正则表达式可用于替换玩家或DM消息中的特定文本（只影响显示）</span>
                <div style="display: flex; gap: 10px;">
                  <button class="add-btn" @click="importRegexScripts"><i class="fas fa-file-import"></i> 导入配置</button>
                  <button class="add-btn" @click="exportRegexScripts"><i class="fas fa-file-export"></i> 导出配置</button>
                  <button class="add-btn" @click="addRegexScript"><i class="fas fa-plus"></i> 添加正则</button>
                </div>
              </div>

              <div class="regex-list">
                <div v-if="formData.regex_scripts.length === 0" class="empty-state-small">暂无正则脚本</div>
                <div v-for="(script, index) in formData.regex_scripts" :key="script.id || index" class="regex-item" :class="{ expanded: expandedRegexIndex === index }">
                  <div class="regex-header collapsible-header" @click="toggleRegexExpand(index)">
                    <div class="collapsible-title">
                      <span>{{ script.scriptName || '未命名正则' }}</span>
                    </div>
                    <div class="collapsible-actions">
                      <label class="checkbox-label" @click.stop style="display: flex; align-items: center; gap: 5px; cursor: pointer; color: var(--text-secondary); font-size: 13px;">
                        <input type="checkbox" v-model="script.disabled" :true-value="false" :false-value="true" style="margin: 0;" />
                        <span>启用</span>
                      </label>
                      <button class="icon-btn delete" @click.stop="removeRegexScript(index)" title="删除"><i class="fas fa-trash"></i></button>
                    </div>
                  </div>
                  <div class="regex-body collapsible-body" v-if="expandedRegexIndex === index">
                    <div class="form-group" style="margin-bottom: 10px;">
                      <input type="text" v-model="script.scriptName" class="text-input regex-name" placeholder="脚本名称" />
                    </div>
                    <div class="form-row" style="margin-bottom: 10px;">
                      <div class="form-group half-width" style="margin-bottom: 0;">
                        <label>匹配正则 (支持 $1 等捕获组)</label>
                        <input type="text" v-model="script.findRegex" class="text-input" placeholder="如：(\d+)点伤害" />
                      </div>
                      <div class="form-group half-width" style="margin-bottom: 0;">
                        <label>替换为 (支持 &#123;&#123;变量名&#125;&#125; 或 &#123;&#123;角色名.变量名&#125;&#125;)</label>
                        <input type="text" v-model="script.replaceString" class="text-input" placeholder="如：<span class='dmg'>$1点伤害</span>" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              <div class="regex-debug-panel">
                <div class="action-bar-small">
                  <label>正则测试沙盒</label>
                </div>
                <textarea v-model="regexTestInput" class="text-input prompt-textarea-small" placeholder="输入测试文本..."></textarea>
                <div style="margin: 10px 0;">
                  <button class="add-btn" @click="runRegexTest"><i class="fas fa-play"></i> 运行测试</button>
                </div>
                <div v-if="regexTestOutput" class="regex-test-output">
                  <label>渲染结果预览 (HTML标签无样式时看不出变化)：</label>
                  <div class="output-content" v-html="regexTestOutput"></div>
                  <label style="margin-top: 10px;">Raw文本 (真实输出的字符串)：</label>
                  <div class="output-content raw-output">{{ regexTestOutput }}</div>
                </div>
              </div>
            </div>

            <!-- 历史运行态 -->
            <div v-if="currentTab === 'runtime'" class="tab-content runtime-view">
              <div class="action-bar-small">
                <span>历史剧本可编辑剧情记录与按角色卡绑定变量</span>
                <button class="add-btn" @click="addRuntimeStoryMessage">
                  <i class="fas fa-plus"></i> 添加剧情记录
                </button>
              </div>

              <div class="runtime-block">
                <label>历史剧情记录</label>
                <div class="runtime-story-list">
                  <div v-if="formData.runtimeState.storyMessages.length === 0" class="empty-state-small">暂无历史剧情</div>
                  <div v-for="(msg, index) in formData.runtimeState.storyMessages" :key="msg.id || index" class="runtime-story-item">
                    <div class="runtime-story-head">
                      <select v-model="msg.role" class="text-input select-input runtime-role-select">
                        <option value="system">DM</option>
                        <option value="player">玩家</option>
                      </select>
                      <input type="text" v-model="msg.authorName" class="text-input" placeholder="作者名" />
                      <button class="icon-btn delete" @click="removeRuntimeStoryMessage(index)">
                        <i class="fas fa-trash"></i>
                      </button>
                    </div>
                    <textarea
                      v-model="msg.content"
                      class="text-input prompt-textarea-small runtime-story-content"
                      placeholder="填写该条历史剧情内容..."
                    ></textarea>
                  </div>
                </div>
              </div>

              <div class="runtime-block">
                <div class="action-bar-small">
                  <label>按角色卡绑定变量</label>
                  <button class="add-btn" @click="addRuntimeCharacterVariableGroup">
                    <i class="fas fa-plus"></i> 添加角色变量组
                  </button>
                </div>
                <div class="runtime-charvar-list">
                  <div v-if="runtimeCharacterVarEntries.length === 0" class="empty-state-small">暂无角色变量组</div>
                  <div v-for="(entry, eIdx) in runtimeCharacterVarEntries" :key="`${entry.charId || 'empty'}_${eIdx}`" class="runtime-charvar-item">
                    <div class="runtime-charvar-head">
                      <input type="text" v-model="entry.charId" class="text-input" placeholder="角色ID (必填)" />
                      <input type="text" v-model="entry.charName" class="text-input" placeholder="角色名 (可选)" />
                      <button class="icon-btn delete" @click="removeRuntimeCharacterVariableGroup(eIdx)">
                        <i class="fas fa-trash"></i>
                      </button>
                    </div>
                    <div v-if="entry.pairs.length === 0" class="empty-state-small" style="padding: 10px 0;">暂无变量</div>
                    <div v-for="(pair, pIdx) in entry.pairs" :key="pIdx" class="stat-row">
                      <input type="text" v-model="pair.key" class="text-input" placeholder="变量名 (如 HP)" />
                      <input type="text" v-model="pair.value" class="text-input" placeholder="变量值 (如 18/20)" />
                      <button class="icon-btn delete" @click="removeRuntimeVarPair(entry, pIdx)">
                        <i class="fas fa-trash"></i>
                      </button>
                    </div>
                    <button class="add-btn" @click="addRuntimeVarPair(entry)">
                      <i class="fas fa-plus"></i> 添加变量
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 底部操作栏 -->
        <div class="action-bar">
          <div class="left-actions">
            <button class="action-btn back-btn" @click="close" @mouseenter="playHover">
              <i class="fas fa-times"></i>
              <span>取消</span>
            </button>
          </div>
          <div class="right-actions">
            <button class="primary-btn save-btn" @click="save" @mouseenter="playHover">
              <i class="fas fa-save"></i>
              <span>保存剧本</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { soundManager } from '../utils/sound'
import { useDialog } from '../composables/useDialog'
import { useAppStore } from '../stores/appStore'
import { db } from '../utils/db'

const props = defineProps({
  scenario: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['close', 'save'])
const dialog = useDialog()
const appStore = useAppStore()

const isDarkMode = computed(() => appStore.globalConfig.theme?.adventureTheme === 'dark')

const DEFAULT_SCENARIO_DM_PROMPT = `你是一个专业的 TRPG 跑团 DM（地下城主）。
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

const DEFAULT_SCENARIO_IMMERSIVE_DM_PROMPT = `你是一个专业的 TRPG 跑团 DM（地下城主），当前为【沉浸扮演模式】。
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

const SCENARIO_PLAY_MODE_DEFAULT = 'default_trpg'
const SCENARIO_PLAY_MODE_IMMERSIVE = 'immersive_roleplay'

const DM_PROMPT_EDIT_MODE_DEFAULT = 'default'
const DM_PROMPT_EDIT_MODE_IMMERSIVE = 'immersive'

function normalizeScenarioPlayMode(playMode) {
  return playMode === SCENARIO_PLAY_MODE_IMMERSIVE
    ? SCENARIO_PLAY_MODE_IMMERSIVE
    : SCENARIO_PLAY_MODE_DEFAULT
}

function createDefaultDmPrompts() {
  return {
    default: ensureScenarioPromptContainsClues(DEFAULT_SCENARIO_DM_PROMPT),
    immersive: ensureScenarioPromptContainsClues(DEFAULT_SCENARIO_IMMERSIVE_DM_PROMPT)
  }
}

function ensureDmPromptsShape(dmPrompts, legacyDmPrompt = '') {
  const source = dmPrompts && typeof dmPrompts === 'object' ? dmPrompts : {}
  const defaults = createDefaultDmPrompts()

  let defaultPrompt = typeof source.default === 'string' ? source.default : ''
  if (!defaultPrompt.trim() && typeof legacyDmPrompt === 'string') {
    defaultPrompt = legacyDmPrompt
  }
  defaultPrompt = defaultPrompt.trim()
    ? ensureScenarioPromptContainsClues(defaultPrompt)
    : defaults.default

  let immersivePrompt = typeof source.immersive === 'string' ? source.immersive : ''
  immersivePrompt = immersivePrompt.trim()
    ? ensureScenarioPromptContainsClues(immersivePrompt)
    : defaults.immersive

  return {
    default: defaultPrompt,
    immersive: immersivePrompt
  }
}

const currentTab = ref('basic')
const isNew = ref(true)
const expandedCharIndex = ref(-1)
const expandedClueIndex = ref(-1)
const expandedSkillIndex = ref(-1)
const expandedRegexIndex = ref(-1)

const regexTestInput = ref('')
const regexTestOutput = ref('')

const promptEditMode = ref(DM_PROMPT_EDIT_MODE_DEFAULT)

const currentEditingDmPrompt = computed({
  get() {
    const normalizedPrompts = ensureDmPromptsShape(formData.value.dmPrompts, formData.value.dmPrompt)
    if (formData.value.dmPrompts !== normalizedPrompts) {
      formData.value.dmPrompts = normalizedPrompts
    }
    return promptEditMode.value === DM_PROMPT_EDIT_MODE_IMMERSIVE
      ? normalizedPrompts.immersive
      : normalizedPrompts.default
  },
  set(nextValue) {
    const normalizedPrompts = ensureDmPromptsShape(formData.value.dmPrompts, formData.value.dmPrompt)
    if (promptEditMode.value === DM_PROMPT_EDIT_MODE_IMMERSIVE) {
      normalizedPrompts.immersive = String(nextValue ?? '')
    } else {
      normalizedPrompts.default = String(nextValue ?? '')
    }
    formData.value.dmPrompts = normalizedPrompts
    formData.value.dmPrompt = normalizedPrompts.default
  }
})

const currentDmPromptPlaceholder = computed(() => (
  promptEditMode.value === DM_PROMPT_EDIT_MODE_IMMERSIVE
    ? '输入沉浸扮演模式 DM 提示词（要求输出 contentPublic / characterViews / varPatch / nextTurn）'
    : '输入默认跑团模式 DM 提示词'
))

const currentDmPromptModeLabel = computed(() => (
  promptEditMode.value === DM_PROMPT_EDIT_MODE_IMMERSIVE ? '沉浸扮演' : '默认跑团'
))

function importRegexScripts() {
  playClick()
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json'
  input.onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      const text = await file.text()
      const data = JSON.parse(text)
      if (Array.isArray(data)) {
        formData.value.regex_scripts = data.map(s => ({
          id: s.id || 'regex_' + Date.now() + Math.random().toString(36).substr(2, 9),
          scriptName: s.scriptName || s.name || '',
          findRegex: s.findRegex || s.regex || '',
          replaceString: s.replaceString || s.replacement || '',
          disabled: !!s.disabled
        }))
        dialog.alert('正则配置导入成功')
      } else {
        throw new Error('格式不正确')
      }
    } catch (err) {
      console.error(err)
      dialog.alert('导入失败，请检查文件格式')
    }
  }
  input.click()
}

function exportRegexScripts() {
  playClick()
  const data = formData.value.regex_scripts || []
  if (data.length === 0) {
    dialog.alert('暂无正则配置可导出')
    return
  }
  const jsonText = JSON.stringify(data, null, 2)
  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${formData.value.name || '剧本'}_正则配置.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

const formData = ref({
  id: '',
  name: '',
  playerCount: 4,
  background: '',
  diceType: 20,
  specialRules: '',
  playMode: SCENARIO_PLAY_MODE_DEFAULT,
  dmPrompt: DEFAULT_SCENARIO_DM_PROMPT,
  dmPrompts: createDefaultDmPrompts(),
  clues: [],
  pregenCharacters: [],
  regex_scripts: [],
  runtimeState: {
    storyMessages: [],
    playerVariables: {},
    characterVariables: {},
    updatedAt: Date.now(),
    lastRoomName: '',
    lastRoomId: null
  }
})

const runtimeCharacterVarEntries = ref([])

const isHistoricalScenario = computed(() => !!formData.value?.isHistorical)
const shouldValidatePregenCharacters = computed(() => true)

const MAX_PORTRAIT_FILE_BYTES = 5 * 1024 * 1024
const ALLOWED_PORTRAIT_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp'])
const localPortraitPreviewMap = ref({})

function createScenarioPortraitAssetId(charId = '') {
  const safeCharId = String(charId || 'char').trim() || 'char'
  const cryptoApi = typeof globalThis !== 'undefined' ? globalThis.crypto : null
  const randomPart = cryptoApi && typeof cryptoApi.randomUUID === 'function'
    ? cryptoApi.randomUUID()
    : Math.random().toString(36).slice(2, 10)
  return `scenario_char_portrait_${safeCharId}_${Date.now()}_${randomPart}`
}

function ensureCharacterPortraitShape(char = {}) {
  if (!char || typeof char !== 'object') return

  char.portrait = typeof char.portrait === 'string' ? char.portrait.trim() : ''
  char.portraitLocalId = typeof char.portraitLocalId === 'string' ? char.portraitLocalId.trim() : ''
  char.portraitFileName = typeof char.portraitFileName === 'string' ? char.portraitFileName.trim() : ''
  char.portraitMime = typeof char.portraitMime === 'string' ? char.portraitMime.trim().toLowerCase() : ''
  char.portraitSize = Number.isFinite(Number(char.portraitSize)) ? Number(char.portraitSize) : 0
  const updatedAt = Number(char.portraitUpdatedAt)
  char.portraitUpdatedAt = Number.isFinite(updatedAt) && updatedAt > 0 ? updatedAt : null
}

function revokePortraitPreviewUrl(url = '') {
  const safeUrl = String(url || '').trim()
  if (!safeUrl || !safeUrl.startsWith('blob:')) return
  try {
    URL.revokeObjectURL(safeUrl)
  } catch (error) {
    console.warn('[ScenarioEditor] 释放角色形象预览 URL 失败:', error)
  }
}

function replacePortraitPreviewUrl(charId, nextUrl = '') {
  const safeCharId = String(charId || '').trim()
  if (!safeCharId) return

  const currentUrl = String(localPortraitPreviewMap.value[safeCharId] || '').trim()
  if (currentUrl && currentUrl !== nextUrl) {
    revokePortraitPreviewUrl(currentUrl)
  }

  const nextMap = { ...localPortraitPreviewMap.value }
  if (nextUrl) {
    nextMap[safeCharId] = nextUrl
  } else {
    delete nextMap[safeCharId]
  }
  localPortraitPreviewMap.value = nextMap
}

function clearAllPortraitPreviewUrls() {
  Object.values(localPortraitPreviewMap.value || {}).forEach((url) => {
    revokePortraitPreviewUrl(url)
  })
  localPortraitPreviewMap.value = {}
}

function normalizeStoredPortraitToPreviewUrl(record) {
  const data = record?.data
  if (!data) return ''

  if (data instanceof Blob) {
    return URL.createObjectURL(data)
  }

  if (typeof data === 'string') {
    return data.trim()
  }

  return ''
}

function getCharacterPortraitPreviewUrl(char) {
  const charId = String(char?.id || '').trim()
  if (charId && localPortraitPreviewMap.value[charId]) {
    return localPortraitPreviewMap.value[charId]
  }
  return String(char?.portrait || '').trim()
}

function hasCharacterPortrait(char) {
  return !!getCharacterPortraitPreviewUrl(char) || !!String(char?.portraitLocalId || '').trim()
}

function formatPortraitFileSize(bytes) {
  const safeBytes = Number(bytes)
  if (!Number.isFinite(safeBytes) || safeBytes <= 0) return '0 KB'
  if (safeBytes < 1024) return `${safeBytes} B`
  if (safeBytes < 1024 * 1024) return `${(safeBytes / 1024).toFixed(1)} KB`
  return `${(safeBytes / (1024 * 1024)).toFixed(2)} MB`
}

async function restoreCharacterPortraitPreview(char) {
  ensureCharacterPortraitShape(char)
  const charId = String(char?.id || '').trim()
  if (!charId) return

  const portraitLocalId = String(char?.portraitLocalId || '').trim()
  if (!portraitLocalId) {
    replacePortraitPreviewUrl(charId, '')
    return
  }

  try {
    const portraitRecord = await db.getImage(portraitLocalId)
    if (!portraitRecord) {
      replacePortraitPreviewUrl(charId, '')
      return
    }
    replacePortraitPreviewUrl(charId, normalizeStoredPortraitToPreviewUrl(portraitRecord))
  } catch (error) {
    console.warn('[ScenarioEditor] 恢复角色形象缓存失败:', error)
    replacePortraitPreviewUrl(charId, '')
  }
}

async function restoreAllCharacterPortraitPreviews() {
  const characters = Array.isArray(formData.value?.pregenCharacters) ? formData.value.pregenCharacters : []
  for (const char of characters) {
    await restoreCharacterPortraitPreview(char)
  }
}

async function clearCharacterPortrait(char, options = {}) {
  ensureCharacterPortraitShape(char)
  const removeAsset = options.removeAsset !== false
  const charId = String(char?.id || '').trim()
  const portraitLocalId = String(char?.portraitLocalId || '').trim()

  if (removeAsset && portraitLocalId) {
    try {
      await db.deleteImage(portraitLocalId)
    } catch (error) {
      console.warn('[ScenarioEditor] 删除角色形象缓存失败:', error)
    }
  }

  if (charId) {
    replacePortraitPreviewUrl(charId, '')
  }

  char.portrait = ''
  char.portraitLocalId = ''
  char.portraitFileName = ''
  char.portraitMime = ''
  char.portraitSize = 0
  char.portraitUpdatedAt = null
}

function validatePortraitFile(file, charName = '') {
  const targetLabel = charName ? `角色「${charName}」` : '当前角色'
  if (!file) return `${targetLabel}未选择形象文件。`

  const safeType = String(file.type || '').trim().toLowerCase()
  if (!ALLOWED_PORTRAIT_MIME_TYPES.has(safeType)) {
    return `${targetLabel}形象格式不支持，请选择 PNG / JPG / WebP。`
  }

  const safeSize = Number(file.size || 0)
  if (!Number.isFinite(safeSize) || safeSize <= 0) {
    return `${targetLabel}形象文件无效，请重新选择。`
  }
  if (safeSize >= MAX_PORTRAIT_FILE_BYTES) {
    return `${targetLabel}形象文件必须小于 5MB。`
  }

  return ''
}

async function onCharacterPortraitChange(event, char) {
  const input = event?.target
  const file = input?.files?.[0]
  if (!file) return

  ensureCharacterPortraitShape(char)
  const validationMessage = validatePortraitFile(file, char?.name)
  if (validationMessage) {
    dialog.alert(validationMessage)
    if (input) input.value = ''
    return
  }

  const charId = String(char?.id || '').trim()
  if (!charId) {
    dialog.alert('角色ID缺失，请重新添加角色后再上传形象。')
    if (input) input.value = ''
    return
  }

  const previousLocalId = String(char?.portraitLocalId || '').trim()
  const nextLocalId = createScenarioPortraitAssetId(charId)

  try {
    await db.saveImage(nextLocalId, file, 'scenario_character_portrait')
    if (previousLocalId && previousLocalId !== nextLocalId) {
      try {
        await db.deleteImage(previousLocalId)
      } catch (deleteError) {
        console.warn('[ScenarioEditor] 清理旧角色形象缓存失败:', deleteError)
      }
    }

    replacePortraitPreviewUrl(charId, URL.createObjectURL(file))
    char.portrait = ''
    char.portraitLocalId = nextLocalId
    char.portraitFileName = String(file.name || '').trim()
    char.portraitMime = String(file.type || '').trim().toLowerCase()
    char.portraitSize = Number(file.size || 0)
    char.portraitUpdatedAt = Date.now()
  } catch (error) {
    console.error('[ScenarioEditor] 保存角色形象失败:', error)
    dialog.alert('角色形象保存失败，请稍后重试。')
  } finally {
    if (input) input.value = ''
  }
}

function ensureScenarioPromptContainsClues(promptText) {
  const text = String(promptText ?? '')
  if (!text.trim()) return text
  if (text.includes('{{scenarioClues}}')) return text

  if (text.includes('特殊规则：{{scenarioRules}}')) {
    return text.replace(
      '特殊规则：{{scenarioRules}}',
      '特殊规则：{{scenarioRules}}\n关键线索：{{scenarioClues}}'
    )
  }

  if (text.includes('{{scenarioRules}}')) {
    return text.replace('{{scenarioRules}}', '{{scenarioRules}}\n关键线索：{{scenarioClues}}')
  }

  return `${text}\n关键线索：{{scenarioClues}}`
}

function normalizeScenarioClues(clues = []) {
  if (!Array.isArray(clues)) return []

  const now = Date.now()
  return clues.map((clue, index) => ({
    id: clue?.id || `clue_${now}_${index}`,
    name: String(clue?.name || '').trim(),
    triggerCondition: String(clue?.triggerCondition ?? clue?.condition ?? clue?.trigger ?? '').trim(),
    content: String(clue?.content || '')
  }))
}

function createEmptyRuntimeState() {
  return {
    storyMessages: [],
    playerVariables: {},
    characterVariables: {},
    updatedAt: Date.now(),
    lastRoomName: '',
    lastRoomId: null
  }
}

function ensureRuntimeStateShape(runtimeState) {
  const safeRuntime = runtimeState && typeof runtimeState === 'object' ? runtimeState : {}
  return {
    ...createEmptyRuntimeState(),
    ...safeRuntime,
    storyMessages: Array.isArray(safeRuntime.storyMessages) ? safeRuntime.storyMessages : [],
    playerVariables: safeRuntime.playerVariables && typeof safeRuntime.playerVariables === 'object'
      ? safeRuntime.playerVariables
      : {},
    characterVariables: safeRuntime.characterVariables && typeof safeRuntime.characterVariables === 'object'
      ? safeRuntime.characterVariables
      : {}
  }
}

function normalizeRuntimeStoryMessage(msg, index = 0) {
  const role = msg?.role === 'player' ? 'player' : 'system'
  const content = String(msg?.content ?? '').trim()
  return {
    id: msg?.id || `history_msg_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 8)}`,
    roomId: msg?.roomId || null,
    role,
    authorId: msg?.authorId || (role === 'system' ? 'DM' : ''),
    authorName: msg?.authorName || (role === 'system' ? 'DM' : '玩家'),
    content,
    timestamp: Number(msg?.timestamp || Date.now())
  }
}

function normalizeCharacterVariablesList(rawVariables, { strict = false, charIndex = -1 } = {}) {
  const source = Array.isArray(rawVariables)
    ? rawVariables
    : (rawVariables && typeof rawVariables === 'object'
      ? Object.entries(rawVariables).map(([name, value]) => ({ name, value }))
      : [])

  const normalized = []
  const seenNames = new Set()

  for (const item of source) {
    const name = String(item?.name ?? item?.key ?? '').trim()
    const value = item?.value ?? ''
    const normalizedValue = value === null || value === undefined ? '' : String(value)
    const hasAnyInput = !!name || normalizedValue.trim().length > 0

    if (!name) {
      if (strict && hasAnyInput) {
        return {
          list: normalized,
          error: `第 ${charIndex + 1} 张人物卡存在“变量名为空”的条目，请修正后再保存。`
        }
      }
      continue
    }

    if (seenNames.has(name)) continue
    seenNames.add(name)
    normalized.push({ name, value: normalizedValue })
  }

  return { list: normalized, error: null }
}

function rebuildRuntimeCharacterVarEntries() {
  const runtimeState = ensureRuntimeStateShape(formData.value?.runtimeState)
  formData.value.runtimeState = runtimeState

  const pregenCharacters = Array.isArray(formData.value?.pregenCharacters)
    ? formData.value.pregenCharacters
    : []

  runtimeCharacterVarEntries.value = Object.entries(runtimeState.characterVariables).map(([charId, varMap]) => {
    const matchedChar = pregenCharacters.find(char => String(char?.id) === String(charId))
    const pairs = varMap && typeof varMap === 'object'
      ? Object.entries(varMap).map(([key, value]) => ({
          key,
          value: value === null || value === undefined ? '' : String(value)
        }))
      : []

    return {
      charId: String(charId || ''),
      charName: matchedChar?.name || '',
      pairs
    }
  })
}

function serializeRuntimeCharacterVarEntries() {
  const result = {}
  runtimeCharacterVarEntries.value.forEach((entry) => {
    const charId = String(entry?.charId ?? '').trim()
    if (!charId) return

    const pairs = Array.isArray(entry?.pairs) ? entry.pairs : []
    const varMap = {}
    pairs.forEach((pair) => {
      const key = String(pair?.key ?? '').trim()
      if (!key) return
      varMap[key] = pair?.value ?? ''
    })

    result[charId] = varMap
  })

  return result
}

onMounted(async () => {
  if (props.scenario) {
    isNew.value = false
    const parsed = JSON.parse(JSON.stringify(props.scenario))
    // 兼容旧数据
    if (!parsed.playerCount) parsed.playerCount = 4
    parsed.clues = normalizeScenarioClues(parsed.clues)
    if (!Array.isArray(parsed.pregenCharacters)) parsed.pregenCharacters = []
    if (!Array.isArray(parsed.regex_scripts)) parsed.regex_scripts = []
    parsed.runtimeState = ensureRuntimeStateShape(parsed.runtimeState)
    parsed.playMode = normalizeScenarioPlayMode(parsed.playMode)
    parsed.dmPrompts = ensureDmPromptsShape(parsed.dmPrompts, parsed.dmPrompt)
    parsed.dmPrompt = parsed.dmPrompts.default

    parsed.pregenCharacters.forEach(c => {
      if (c.hp === undefined) c.hp = 10
      if (c.maxHp === undefined) c.maxHp = 10
      if (c.mp === undefined) c.mp = 10
      if (c.maxMp === undefined) c.maxMp = 10
      if (!c.customStats) c.customStats = []
      if (!c.skills) c.skills = []
      c.variables = normalizeCharacterVariablesList(c.variables ?? c.characterVariables).list
      ensureCharacterPortraitShape(c)
    })

    if (parsed.isHistorical && !parsed.historyMode) {
      parsed.historyMode = parsed.pregenCharacters.length > 0 ? 'scripted' : 'free'
    }

    formData.value = parsed
  } else {
    isNew.value = true
    formData.value.id = 'scenario_' + Date.now()
    formData.value.playMode = SCENARIO_PLAY_MODE_DEFAULT
    formData.value.runtimeState = createEmptyRuntimeState()
    formData.value.dmPrompts = createDefaultDmPrompts()
    formData.value.dmPrompt = formData.value.dmPrompts.default
  }

  promptEditMode.value = formData.value.playMode === SCENARIO_PLAY_MODE_IMMERSIVE
    ? DM_PROMPT_EDIT_MODE_IMMERSIVE
    : DM_PROMPT_EDIT_MODE_DEFAULT

  rebuildRuntimeCharacterVarEntries()
  await restoreAllCharacterPortraitPreviews()
})

onUnmounted(() => {
  clearAllPortraitPreviewUrls()
})

function switchTab(tab) {
  playClick()
  currentTab.value = tab
}

function switchScenarioPlayMode(playMode) {
  playClick()
  const normalizedMode = normalizeScenarioPlayMode(playMode)
  formData.value.playMode = normalizedMode
  formData.value.dmPrompts = ensureDmPromptsShape(formData.value.dmPrompts, formData.value.dmPrompt)
  formData.value.dmPrompt = formData.value.dmPrompts.default
  promptEditMode.value = normalizedMode === SCENARIO_PLAY_MODE_IMMERSIVE
    ? DM_PROMPT_EDIT_MODE_IMMERSIVE
    : DM_PROMPT_EDIT_MODE_DEFAULT
}

function switchPromptEditMode(mode) {
  playClick()
  promptEditMode.value = mode === DM_PROMPT_EDIT_MODE_IMMERSIVE
    ? DM_PROMPT_EDIT_MODE_IMMERSIVE
    : DM_PROMPT_EDIT_MODE_DEFAULT
}

function addRegexScript() {
  playClick()
  formData.value.regex_scripts.push({
    id: 'regex_' + Date.now(),
    scriptName: '',
    findRegex: '',
    replaceString: '',
    disabled: false
  })
  expandedRegexIndex.value = formData.value.regex_scripts.length - 1
}

function removeRegexScript(index) {
  playClick()
  formData.value.regex_scripts.splice(index, 1)
}

function runRegexTest() {
  playClick()
  let processed = regexTestInput.value || ''
  
  const activeScripts = (formData.value.regex_scripts || []).filter(s => !s.disabled)
  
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

        // 在编辑器测试沙盒中，变量做简单的假数据替换展示
        rep = rep.replace(/\{\{([^}]+)\}\}/g, (m, varPath) => {
          return `[变量:${varPath.trim()}]`
        })

        return rep
      })
    } catch (e) {
      console.warn('正则执行失败', script.findRegex, e)
    }
  }
  
  regexTestOutput.value = processed
}

function addClue() {
  playClick()
  formData.value.clues.push({
    id: 'clue_' + Date.now(),
    name: '',
    triggerCondition: '',
    content: ''
  })
  expandedClueIndex.value = formData.value.clues.length - 1
}

function removeClue(index) {
  playClick()
  formData.value.clues.splice(index, 1)
}

function addCharacter() {
  playClick()

  formData.value.pregenCharacters.push({
    id: 'char_' + Date.now(),
    name: '',
    race: '',
    class: '',
    hp: 10,
    maxHp: 10,
    mp: 10,
    maxMp: 10,
    customStats: [],
    variables: [],
    skills: [],
    portrait: '',
    portraitLocalId: '',
    portraitFileName: '',
    portraitMime: '',
    portraitSize: 0,
    portraitUpdatedAt: null,
    background: '',
    secret: ''
  })
  expandedCharIndex.value = formData.value.pregenCharacters.length - 1
}

function addCustomStat(char) {
  playClick()
  if (!char.customStats) char.customStats = []
  char.customStats.push({ name: '', value: '' })
}

function removeCustomStat(char, index) {
  playClick()
  char.customStats.splice(index, 1)
}

function addCharacterVariable(char) {
  playClick()
  if (!Array.isArray(char.variables)) char.variables = []
  char.variables.push({ name: '', value: '' })
}

function removeCharacterVariable(char, index) {
  playClick()
  if (!Array.isArray(char.variables)) return
  char.variables.splice(index, 1)
}

function addSkill(char) {
  playClick()
  if (!char.skills) char.skills = []
  char.skills.push({
    name: '',
    cost: '',
    condition: '',
    description: '',
    effect: ''
  })
  expandedSkillIndex.value = char.skills.length - 1
}

function removeSkill(char, index) {
  playClick()
  char.skills.splice(index, 1)
}

async function removeCharacter(index) {
  playClick()
  const targetChar = formData.value.pregenCharacters[index]
  if (targetChar) {
    await clearCharacterPortrait(targetChar, { removeAsset: true })
  }
  formData.value.pregenCharacters.splice(index, 1)
  if (expandedCharIndex.value === index) {
    expandedCharIndex.value = -1
  }
}

function toggleCharExpand(index) {
  playClick()
  if (expandedCharIndex.value === index) {
    expandedCharIndex.value = -1
  } else {
    expandedCharIndex.value = index
    expandedSkillIndex.value = -1 // 重置技能展开状态
  }
}

function toggleClueExpand(index) {
  playClick()
  expandedClueIndex.value = expandedClueIndex.value === index ? -1 : index
}

function toggleSkillExpand(index) {
  playClick()
  expandedSkillIndex.value = expandedSkillIndex.value === index ? -1 : index
}

function toggleRegexExpand(index) {
  playClick()
  expandedRegexIndex.value = expandedRegexIndex.value === index ? -1 : index
}

function addRuntimeStoryMessage() {
  playClick()
  formData.value.runtimeState = ensureRuntimeStateShape(formData.value.runtimeState)
  formData.value.runtimeState.storyMessages.push(normalizeRuntimeStoryMessage({
    role: 'system',
    authorName: 'DM',
    content: ''
  }, formData.value.runtimeState.storyMessages.length))
}

function removeRuntimeStoryMessage(index) {
  playClick()
  formData.value.runtimeState = ensureRuntimeStateShape(formData.value.runtimeState)
  formData.value.runtimeState.storyMessages.splice(index, 1)
}

function addRuntimeCharacterVariableGroup() {
  playClick()
  const pregenCharacters = Array.isArray(formData.value.pregenCharacters) ? formData.value.pregenCharacters : []
  const usedCharIds = new Set(
    runtimeCharacterVarEntries.value
      .map(entry => String(entry?.charId ?? '').trim())
      .filter(Boolean)
  )

  const candidate = pregenCharacters.find(char => !usedCharIds.has(String(char?.id ?? '').trim()))

  runtimeCharacterVarEntries.value.push({
    charId: candidate?.id || '',
    charName: candidate?.name || '',
    pairs: []
  })
}

function removeRuntimeCharacterVariableGroup(index) {
  playClick()
  runtimeCharacterVarEntries.value.splice(index, 1)
}

function addRuntimeVarPair(entry) {
  playClick()
  if (!entry.pairs) entry.pairs = []
  entry.pairs.push({ key: '', value: '' })
}

function removeRuntimeVarPair(entry, index) {
  playClick()
  if (!entry?.pairs) return
  entry.pairs.splice(index, 1)
}

function restoreDefaultDmPrompt() {
  playClick()
  // 首先获取当前的提示词状态，而不是依赖于可能带有回退逻辑的 ensureDmPromptsShape
  const currentPrompts = {
    default: formData.value.dmPrompts?.default || formData.value.dmPrompt || '',
    immersive: formData.value.dmPrompts?.immersive || ''
  }

  if (promptEditMode.value === DM_PROMPT_EDIT_MODE_IMMERSIVE) {
    currentPrompts.immersive = ensureScenarioPromptContainsClues(DEFAULT_SCENARIO_IMMERSIVE_DM_PROMPT)
  } else {
    currentPrompts.default = ensureScenarioPromptContainsClues(DEFAULT_SCENARIO_DM_PROMPT)
  }
  
  // 创建一个新对象以触发 Vue 的深度响应式更新
  formData.value.dmPrompts = { ...currentPrompts }
  formData.value.dmPrompt = currentPrompts.default
}

function playHover() {
  soundManager.playHover()
}

function playClick() {
  soundManager.playClick()
}

function close() {
  playClick()
  emit('close')
}

function save() {
  playClick()
  if (!formData.value.name.trim()) {
    dialog.alert('请填写剧本名称')
    return
  }
  if (!formData.value.background.trim()) {
    dialog.alert('请填写背景故事 (Context)')
    return
  }
  if (shouldValidatePregenCharacters.value && formData.value.pregenCharacters.length < formData.value.playerCount) {
    dialog.alert(`人物卡数量 (${formData.value.pregenCharacters.length}) 不能少于设定的联机人数 (${formData.value.playerCount})`)
    return
  }
  // 校验人物卡基本信息
  if (shouldValidatePregenCharacters.value) {
    for (let i = 0; i < formData.value.pregenCharacters.length; i++) {
      const char = formData.value.pregenCharacters[i]
      if (!char.name.trim()) {
        dialog.alert(`第 ${i + 1} 张人物卡未填写姓名`)
        return
      }
    }
  }

  const payload = JSON.parse(JSON.stringify(formData.value))
  payload.clues = normalizeScenarioClues(payload.clues)
  payload.pregenCharacters = Array.isArray(payload.pregenCharacters) ? payload.pregenCharacters : []
  
  payload.regex_scripts = Array.isArray(payload.regex_scripts) ? payload.regex_scripts : []
  for (let i = 0; i < payload.regex_scripts.length; i++) {
    const s = payload.regex_scripts[i]
    if (!s.scriptName.trim()) s.scriptName = `正则 ${i + 1}`
    if (!s.findRegex.trim()) {
      dialog.alert(`第 ${i + 1} 个正则脚本缺少匹配正则`)
      return
    }
  }
  payload.playMode = normalizeScenarioPlayMode(payload.playMode)
  payload.dmPrompts = ensureDmPromptsShape(payload.dmPrompts, payload.dmPrompt)
  payload.dmPrompt = payload.dmPrompts.default

  for (let i = 0; i < payload.pregenCharacters.length; i++) {
    const char = payload.pregenCharacters[i] || {}
    const normalizedVariablesResult = normalizeCharacterVariablesList(
      char.variables ?? char.characterVariables,
      { strict: true, charIndex: i }
    )

    if (normalizedVariablesResult.error) {
      dialog.alert(normalizedVariablesResult.error)
      return
    }

    char.variables = normalizedVariablesResult.list
    ensureCharacterPortraitShape(char)

    const charLabel = String(char.name || '').trim() || `第 ${i + 1} 张人物卡`
    const portraitMime = String(char.portraitMime || '').trim().toLowerCase()
    if (portraitMime && !ALLOWED_PORTRAIT_MIME_TYPES.has(portraitMime)) {
      dialog.alert(`角色「${charLabel}」形象格式不支持，请重新上传 PNG / JPG / WebP。`)
      return
    }

    if (Number(char.portraitSize || 0) >= MAX_PORTRAIT_FILE_BYTES) {
      dialog.alert(`角色「${charLabel}」形象文件必须小于 5MB。`)
      return
    }

    const normalizedPortrait = String(char.portrait || '').trim()
    if (normalizedPortrait.startsWith('data:') || normalizedPortrait.startsWith('blob:')) {
      char.portrait = ''
    } else {
      char.portrait = normalizedPortrait
    }

    if (!char.portraitLocalId) {
      char.portraitFileName = ''
      char.portraitMime = ''
      char.portraitSize = 0
      char.portraitUpdatedAt = null
    }
  }

  payload.runtimeState = ensureRuntimeStateShape(payload.runtimeState)
  payload.runtimeState.storyMessages = payload.runtimeState.storyMessages
    .map((msg, index) => normalizeRuntimeStoryMessage(msg, index))
    .filter(msg => !!msg.content)

  payload.runtimeState.characterVariables = serializeRuntimeCharacterVarEntries()
  if (!payload.runtimeState.playerVariables || typeof payload.runtimeState.playerVariables !== 'object') {
    payload.runtimeState.playerVariables = {}
  }

  payload.runtimeState.updatedAt = Date.now()
  payload.updatedAt = Date.now()

  if (payload.isHistorical) {
    payload.historyTag = payload.historyTag || '历史剧本'
    payload.historyMode = payload.historyMode || (payload.pregenCharacters.length > 0 ? 'scripted' : 'free')
  }

  emit('save', payload)
}
</script>

<style scoped>
.account-settings-screen {
  --gold-primary: #20c997;
  --gold-light: #3abf9e;
  --gold-glow: rgba(32, 201, 151, 0.4);
  --bg-dark: #ecf2ee;
  --text-primary: #1f2e28;
  --text-secondary: #555;
  --text-dim: rgba(31, 46, 40, 0.6);
  --glass-bg: #fff;
  --glass-border: #1f2e28;
  
  position: fixed;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 600; /* 高于 MultiplayerHub */
  font-family: 'Helvetica Neue', Helvetica, Arial, 'Noto Sans SC', sans-serif;
}

.background-layer {
  position: absolute;
  inset: 0;
}

.bg-overlay {
  position: absolute;
  inset: 0;
  background: rgba(236, 242, 238, 0.85);
  backdrop-filter: blur(10px);
}

.main-content.editor-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 800px;
  display: flex;
  flex-direction: column;
  padding: 20px;
  height: 95vh;
}

.header-section {
  text-align: center;
  margin-bottom: 20px;
  flex-shrink: 0;
}

.header-icon {
  width: 60px;
  height: 60px;
  margin: 0 auto 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  color: #fff;
  background: var(--gold-primary);
  border: 3px solid var(--glass-border);
  border-radius: 12px;
  box-shadow: 4px 4px 0 var(--glass-border);
}

.page-title {
  position: relative;
  font-size: 32px;
  color: var(--text-primary);
  margin: 0 0 8px;
  letter-spacing: 4px;
  font-weight: 900;
  text-transform: uppercase;
  display: inline-block;
  text-shadow: 2px 2px 0px rgba(255, 255, 255, 0.8);
}

.title-decoration {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
}

.deco-line {
  width: 60px;
  height: 2px;
  background: var(--text-dim);
  opacity: 0.3;
}

.deco-line:last-child { background: var(--text-dim); }

.deco-diamond {
  width: 10px;
  height: 10px;
  background: var(--gold-primary);
  transform: rotate(45deg);
  box-shadow: 0 0 8px var(--gold-glow);
}

.settings-card {
  position: relative;
  background: #f7f9f8;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex: 1;
  min-height: 0;
  border: 3px solid var(--glass-border);
  box-shadow: 4px 4px 0 rgba(31, 46, 40, 0.1);
}

.card-border, .card-frame {
  display: none;
}

.panel-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

.account-tab-bar {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
  padding: 0;
  border-bottom: 3px solid var(--glass-border);
}

.account-tab-btn {
  flex: 1;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  border: 3px solid transparent;
  border-bottom: none;
  border-radius: 8px 8px 0 0;
  background: transparent;
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 900;
  cursor: pointer;
  transition: all 0.25s ease;
}

.account-tab-btn i {
  color: inherit;
  font-size: 12px;
}

.account-tab-btn:hover {
  color: var(--text-primary);
  background: rgba(255,255,255,0.5);
}

.account-tab-btn.active {
  color: var(--text-primary);
  background: #fff;
  border-color: var(--glass-border);
  margin-bottom: -3px;
  border-bottom: 3px solid #fff;
}

.account-tab-btn.active i {
  color: var(--gold-primary);
}

.form-group {
  margin-bottom: 20px;
}

.form-row {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
}

.form-row .form-group {
  margin-bottom: 0;
  flex: 1;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 900;
}

.required-star {
  color: #e74c3c;
  margin-left: 4px;
}

.text-input {
  width: 100%;
  background: #fff;
  border: 2px solid var(--glass-border);
  color: var(--text-primary);
  padding: 12px 15px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: bold;
  transition: all 0.3s ease;
  box-sizing: border-box;
}

.text-input:focus {
  outline: none;
  border-color: var(--gold-primary);
  box-shadow: 2px 2px 0 var(--glass-border);
}

.prompt-textarea {
  min-height: 120px;
  resize: vertical;
  line-height: 1.6;
}

.prompt-textarea-small {
  min-height: 60px;
  resize: vertical;
  margin-bottom: 10px;
}
.prompt-textarea-small:last-child {
  margin-bottom: 0;
}

.dm-prompt-textarea {
  min-height: 220px;
}

.field-tip {
  margin: 8px 0 0;
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.6;
  font-weight: bold;
}

.mode-toggle-group {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.mode-toggle-btn {
  flex: 1;
  min-width: 140px;
  background: #fff;
  border: 2px solid var(--glass-border);
  color: var(--text-primary);
  padding: 10px 14px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.25s ease;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 900;
  box-shadow: 2px 2px 0 var(--glass-border);
}

.mode-toggle-btn:hover {
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 var(--glass-border);
}

.mode-toggle-btn.active {
  background: #e8f8f2;
  border-color: var(--gold-primary);
  color: #0f5f4a;
}

.prompt-mode-action-bar {
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}

.prompt-mode-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
}

.prompt-mode-btn.active {
  background: var(--gold-primary);
  color: #fff;
  border-color: var(--gold-primary);
  box-shadow: 3px 3px 0 var(--glass-border);
}

.select-input option {
  background: #fff;
  color: var(--text-primary);
}

/* 线索 & 角色区的小操作栏 */
.action-bar-small {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: bold;
}

.add-btn {
  background: #fff;
  border: 2px solid var(--glass-border);
  color: var(--text-primary);
  padding: 6px 14px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 13px;
  font-weight: 900;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  box-shadow: 2px 2px 0 var(--glass-border);
}

.add-btn:hover:not(:disabled) {
  background: var(--gold-primary);
  color: #fff;
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 var(--glass-border);
}

.add-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  filter: grayscale(1);
}

.empty-state-small {
  text-align: center;
  padding: 30px 0;
  color: var(--text-secondary);
  font-size: 14px;
  background: #f7f9f8;
  border-radius: 8px;
  border: 2px dashed var(--glass-border);
  font-weight: bold;
}

.clue-global-help {
  margin: 0 0 12px;
  padding: 10px 12px;
  font-size: 12px;
  line-height: 1.6;
  color: #e67e22;
  border: 2px dashed #f39c12;
  border-radius: 8px;
  background: #fdfae6;
  font-weight: bold;
}

/* 通用折叠项样式 */
.collapsible-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  cursor: pointer;
  background: #f7f9f8;
  border-radius: 8px;
  transition: background 0.2s;
}

.collapsible-header:hover {
  background: #eefaf6;
}

.collapsible-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 15px;
  color: var(--text-primary);
  font-weight: 900;
}

.collapsible-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.collapsible-body {
  padding: 15px;
  border-top: 2px solid var(--glass-border);
}

/* 线索项 */
.clue-item {
  background: #fff;
  border: 2px solid var(--glass-border);
  border-radius: 8px;
  margin-bottom: 15px;
  overflow: hidden;
  transition: all 0.3s ease;
  box-shadow: 2px 2px 0 rgba(31, 46, 40, 0.1);
}

.clue-item:hover {
  border-color: var(--gold-primary);
  transform: translateY(-2px);
  box-shadow: 4px 4px 0 var(--gold-primary);
}

.clue-item.expanded {
  border-color: var(--gold-primary);
}

.clue-header {
  border-radius: 0;
}

.clue-name {
  flex: 1;
}

.clue-trigger {
  margin-bottom: 8px;
}

.clue-trigger-desc {
  margin: 0 0 10px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--text-secondary);
}

/* 人物卡项 */
.char-item {
  background: #fff;
  border: 2px solid var(--glass-border);
  border-radius: 8px;
  margin-bottom: 15px;
  overflow: hidden;
  transition: all 0.3s ease;
  box-shadow: 2px 2px 0 rgba(31, 46, 40, 0.1);
}

.char-item:hover {
  border-color: var(--gold-primary);
  transform: translateY(-2px);
  box-shadow: 4px 4px 0 var(--gold-primary);
}

.char-item.expanded {
  border-color: var(--gold-primary);
}

.char-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  cursor: pointer;
  background: #f7f9f8;
}

.char-header:hover {
  background: #eefaf6;
}

.char-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 15px;
  color: var(--text-primary);
  font-weight: 900;
}

.char-subtitle {
  color: var(--text-dim);
  font-size: 13px;
}

.char-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.expand-icon {
  color: var(--text-dim);
  transition: transform 0.3s;
}

.char-item.expanded .expand-icon {
  transform: rotate(180deg);
}

.char-body {
  padding: 15px;
  border-top: 2px solid var(--glass-border);
}

.portrait-action-bar {
  align-items: flex-start;
  gap: 12px;
}

.portrait-action-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.portrait-upload-btn {
  position: relative;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.portrait-file-input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}

.portrait-clear-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.portrait-clear-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.portrait-preview-box {
  position: relative;
  width: 124px;
  height: 124px;
  border-radius: 50%;
  overflow: hidden;
  border: 2px solid var(--glass-border);
  background: #f7f9f8;
  display: flex;
  align-items: center;
  justify-content: center;
}

.portrait-preview-box.empty {
  border-style: dashed;
  background: #f7f9f8;
}

.portrait-preview-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.portrait-empty-state {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  font-size: 11px;
  letter-spacing: 0.4px;
  text-align: center;
  line-height: 1.3;
  padding: 10px;
  font-weight: bold;
}

.portrait-empty-state i {
  font-size: 30px;
  color: var(--text-dim);
}

.portrait-tip {
  margin: 8px 0 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.portrait-meta {
  margin: 6px 0 0;
  font-size: 12px;
  color: #e67e22;
  font-weight: bold;
}

.icon-btn {
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  padding: 5px;
  transition: color 0.2s;
}

.icon-btn:hover.delete {
  color: #f56c6c;
}

.stat-row {
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
  align-items: center;
}

.skill-item-card {
  background: #fff;
  border: 2px dashed var(--glass-border);
  border-radius: 8px;
  margin-bottom: 15px;
  overflow: hidden;
  transition: all 0.3s ease;
}

.skill-item-card:hover {
  border-color: var(--gold-primary);
}

.skill-item-card.expanded {
  border-style: solid;
  border-color: var(--gold-primary);
}

.skill-header {
  border-radius: 0;
}

.skill-name {
  flex: 1;
  font-weight: bold;
  color: var(--gold-light);
}

/* 正则脚本 */
.regex-debug-panel {
  margin-top: 20px;
  padding: 15px;
  background: #f7f9f8;
  border: 2px dashed var(--glass-border);
  border-radius: 8px;
}
.regex-test-output {
  margin-top: 15px;
}
.regex-test-output label {
  display: block;
  margin-bottom: 8px;
  color: var(--text-primary);
  font-size: 13px;
  font-weight: bold;
}
.regex-test-output .output-content {
  padding: 12px;
  background: #fff;
  border: 2px solid var(--glass-border);
  border-radius: 6px;
  min-height: 40px;
  color: var(--text-primary);
  font-size: 14px;
  line-height: 1.5;
  word-break: break-word;
}
.regex-test-output .output-content.raw-output {
  font-family: monospace;
  white-space: pre-wrap;
  color: #e67e22;
  background: #fdfae6;
  font-weight: bold;
}

.regex-item {
  background: #fff;
  border: 2px solid var(--glass-border);
  border-radius: 8px;
  margin-bottom: 15px;
  overflow: hidden;
  transition: all 0.3s ease;
  box-shadow: 2px 2px 0 rgba(31, 46, 40, 0.1);
}

.regex-item:hover {
  border-color: var(--gold-primary);
  transform: translateY(-2px);
  box-shadow: 4px 4px 0 var(--gold-primary);
}

.regex-item.expanded {
  border-color: var(--gold-primary);
}

.regex-header {
  border-radius: 0;
}

.regex-name {
  flex: 1;
}

/* 历史运行态 */
.runtime-block {
  margin-bottom: 20px;
  padding: 14px;
  border: 2px solid var(--glass-border);
  border-radius: 8px;
  background: #fff;
}

.runtime-block > label {
  display: block;
  margin-bottom: 10px;
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 900;
}

.runtime-story-list,
.runtime-charvar-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.runtime-story-item,
.runtime-charvar-item {
  border: 2px solid var(--glass-border);
  border-radius: 8px;
  background: #f7f9f8;
  padding: 10px;
}

.runtime-story-head,
.runtime-charvar-head {
  display: grid;
  grid-template-columns: 120px 1fr auto;
  gap: 10px;
  margin-bottom: 10px;
  align-items: center;
}

.runtime-role-select {
  min-width: 110px;
}

.runtime-story-content {
  margin-bottom: 0;
}

/* 底部操作栏 */
.action-bar {
  margin-top: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 20px;
}

.action-btn {
  background: #fff;
  border: 2px solid var(--glass-border);
  padding: 10px 20px;
  font-size: 14px;
  font-weight: bold;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 12px;
  transition: all 0.3s;
  color: var(--text-primary);
  border-radius: 6px;
  box-shadow: 2px 2px 0 var(--glass-border);
}

.action-btn:hover {
  background: #e74c3c;
  color: #fff;
  border-color: #e74c3c;
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 var(--glass-border);
}

.primary-btn {
  background: var(--gold-primary);
  color: #fff;
  border: 2px solid var(--glass-border);
  padding: 12px 30px;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 900;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  transition: all 0.3s ease;
  box-shadow: 4px 4px 0 var(--glass-border);
}

.primary-btn:hover {
  transform: translate(-2px, -2px);
  box-shadow: 6px 6px 0 var(--glass-border);
  background: #18b385;
}

/* 动画 */
.settings-enter-active,
.settings-leave-active {
  transition: opacity 0.3s ease;
}

.settings-enter-from,
.settings-leave-to {
  opacity: 0;
}

.settings-enter-active .main-content,
.settings-leave-active .main-content {
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.settings-enter-from .main-content,
.settings-leave-to .main-content {
  transform: scale(0.95);
}

@media (max-width: 768px) {
  .account-settings-screen {
    padding-bottom: env(safe-area-inset-bottom, 0px);
  }

  .main-content.editor-content {
    height: 100vh;
    height: 100dvh;
    max-height: 100dvh;
    padding: 0 0 calc(env(safe-area-inset-bottom, 0px) + 8px);
    max-width: 100%;
  }

  .action-bar {
    margin-top: 10px;
    padding: 0 14px calc(env(safe-area-inset-bottom, 0px) + 4px);
    flex-shrink: 0;
  }

  .settings-card {
    border-radius: 20px 20px 0 0;
    border-bottom: none;
    border-left: none;
    border-right: none;
  }
  
  .card-border {
    border-radius: 20px 20px 0 0;
    border-bottom: none;
    border-left: none;
    border-right: none;
  }

  .panel-content {
    padding: 20px 15px;
  }
  
  .form-row {
    flex-direction: column;
    gap: 0;
  }

  .portrait-action-bar {
    flex-direction: column;
    align-items: stretch;
  }

  .portrait-action-buttons {
    width: 100%;
  }

  .portrait-upload-btn,
  .portrait-clear-btn {
    flex: 1;
    justify-content: center;
  }

  .portrait-preview-box {
    width: 104px;
    height: 104px;
  }
}

/* ===== 黑夜模式 ===== */
.account-settings-screen.dark-mode {
  --gold-primary: #2dd4a8;
  --gold-light: #5aecc8;
  --gold-glow: rgba(45, 212, 168, 0.35);
  --bg-dark: #0f1115;
  --text-primary: #e0e4e8;
  --text-secondary: rgba(224, 228, 232, 0.65);
  --text-dim: rgba(224, 228, 232, 0.4);
  --glass-bg: rgba(18, 22, 30, 0.95);
  --glass-border: rgba(255, 255, 255, 0.18);
}

.dark-mode .bg-overlay {
  background: rgba(12, 14, 20, 0.92);
}

.dark-mode .page-title {
  color: var(--text-primary);
  text-shadow: none;
}

.dark-mode .header-icon {
  background: var(--gold-primary);
  border-color: var(--glass-border);
  box-shadow: 0 0 16px var(--gold-glow);
}

.dark-mode .settings-card {
  background: rgba(20, 24, 32, 0.95);
  border-color: var(--glass-border);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
}

.dark-mode .account-tab-bar {
  border-bottom-color: var(--glass-border);
}

.dark-mode .account-tab-btn {
  color: var(--text-secondary);
}

.dark-mode .account-tab-btn:hover {
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.06);
}

.dark-mode .account-tab-btn.active {
  color: var(--text-primary);
  background: rgba(20, 24, 32, 0.95);
  border-color: var(--glass-border);
  border-bottom-color: rgba(20, 24, 32, 0.95);
}

.dark-mode .form-group label {
  color: var(--text-primary);
}

.dark-mode .text-input {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--glass-border);
  color: var(--text-primary);
}

.dark-mode .text-input:focus {
  border-color: var(--gold-primary);
  box-shadow: 0 0 8px var(--gold-glow);
}

.dark-mode .select-input option {
  background: #1a1e28;
  color: var(--text-primary);
}

.dark-mode .field-tip {
  color: var(--text-dim);
}

.dark-mode .action-bar-small {
  color: var(--text-secondary);
}

.dark-mode .add-btn {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--glass-border);
  color: var(--text-primary);
  box-shadow: none;
}

.dark-mode .add-btn:hover:not(:disabled) {
  background: var(--gold-primary);
  color: #0f1115;
  box-shadow: 0 0 8px var(--gold-glow);
}

.dark-mode .mode-toggle-btn {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--glass-border);
  color: var(--text-primary);
  box-shadow: none;
}

.dark-mode .mode-toggle-btn:hover {
  background: rgba(45, 212, 168, 0.08);
  box-shadow: 0 0 8px var(--gold-glow);
}

.dark-mode .mode-toggle-btn.active {
  background: rgba(45, 212, 168, 0.2);
  border-color: var(--gold-primary);
  color: var(--text-primary);
}

.dark-mode .prompt-mode-btn.active {
  color: #0f1115;
  box-shadow: 0 0 8px var(--gold-glow);
}

.dark-mode .empty-state-small {
  color: var(--text-dim);
  background: rgba(30, 35, 45, 0.5);
  border-color: var(--glass-border);
}

.dark-mode .clue-global-help {
  color: #ffb347;
  border-color: rgba(243, 156, 18, 0.4);
  background: rgba(100, 70, 20, 0.15);
}

/* 折叠项 */
.dark-mode .collapsible-header {
  background: rgba(30, 35, 45, 0.7);
}

.dark-mode .collapsible-header:hover {
  background: rgba(45, 212, 168, 0.06);
}

.dark-mode .collapsible-title {
  color: var(--text-primary);
}

.dark-mode .collapsible-body {
  border-top-color: var(--glass-border);
}

/* 线索项 */
.dark-mode .clue-item {
  background: rgba(25, 30, 40, 0.85);
  border-color: var(--glass-border);
  box-shadow: none;
}

.dark-mode .clue-item:hover {
  border-color: var(--gold-primary);
  box-shadow: 0 0 12px var(--gold-glow);
}

.dark-mode .clue-trigger-desc {
  color: var(--text-dim);
}

/* 人物卡项 */
.dark-mode .char-item {
  background: rgba(25, 30, 40, 0.85);
  border-color: var(--glass-border);
  box-shadow: none;
}

.dark-mode .char-item:hover {
  border-color: var(--gold-primary);
  box-shadow: 0 0 12px var(--gold-glow);
}

.dark-mode .char-header {
  background: rgba(30, 35, 45, 0.7);
}

.dark-mode .char-header:hover {
  background: rgba(45, 212, 168, 0.06);
}

.dark-mode .char-title {
  color: var(--text-primary);
}

.dark-mode .char-subtitle {
  color: var(--text-dim);
}

.dark-mode .char-body {
  border-top-color: var(--glass-border);
}

.dark-mode .expand-icon {
  color: var(--text-dim);
}

/* 肖像 */
.dark-mode .portrait-preview-box {
  border-color: var(--glass-border);
  background: rgba(30, 35, 45, 0.8);
}

.dark-mode .portrait-preview-box.empty {
  background: rgba(30, 35, 45, 0.5);
}

.dark-mode .portrait-empty-state {
  color: var(--text-dim);
}

.dark-mode .portrait-tip {
  color: var(--text-dim);
}

.dark-mode .portrait-meta {
  color: #ffb347;
}

/* 技能项 */
.dark-mode .skill-item-card {
  background: rgba(25, 30, 40, 0.85);
  border-color: var(--glass-border);
}

.dark-mode .skill-item-card:hover {
  border-color: var(--gold-primary);
}

.dark-mode .skill-name {
  color: var(--gold-light);
}

/* 正则脚本 */
.dark-mode .regex-item {
  background: rgba(25, 30, 40, 0.85);
  border-color: var(--glass-border);
  box-shadow: none;
}

.dark-mode .regex-item:hover {
  border-color: var(--gold-primary);
  box-shadow: 0 0 12px var(--gold-glow);
}

.dark-mode .regex-debug-panel {
  background: rgba(30, 35, 45, 0.5);
  border-color: var(--glass-border);
}

.dark-mode .regex-test-output .output-content {
  background: rgba(30, 35, 45, 0.8);
  border-color: var(--glass-border);
  color: var(--text-primary);
}

.dark-mode .regex-test-output .output-content.raw-output {
  color: #ffb347;
  background: rgba(100, 70, 20, 0.12);
}

/* 历史运行态 */
.dark-mode .runtime-block {
  border-color: var(--glass-border);
  background: rgba(25, 30, 40, 0.85);
}

.dark-mode .runtime-block > label {
  color: var(--text-primary);
}

.dark-mode .runtime-story-item,
.dark-mode .runtime-charvar-item {
  border-color: var(--glass-border);
  background: rgba(30, 35, 45, 0.7);
}

/* 底部操作栏 */
.dark-mode .action-btn {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--glass-border);
  color: var(--text-primary);
  box-shadow: none;
}

.dark-mode .action-btn:hover {
  background: #e74c3c;
  color: #fff;
  border-color: #e74c3c;
  box-shadow: 0 0 8px rgba(231, 76, 60, 0.3);
}

.dark-mode .primary-btn {
  background: var(--gold-primary);
  color: #0f1115;
  border-color: var(--glass-border);
  box-shadow: 0 0 16px var(--gold-glow);
}

.dark-mode .primary-btn:hover {
  background: var(--gold-light);
  box-shadow: 0 0 24px var(--gold-glow);
}

.dark-mode .icon-btn {
  color: var(--text-dim);
}

.dark-mode .icon-btn:hover.delete {
  color: #ff6b6b;
}

.dark-mode .deco-line {
  background: var(--text-dim);
}
</style>