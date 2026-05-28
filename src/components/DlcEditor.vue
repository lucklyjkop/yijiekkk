<template>
  <div class="dlc-editor-screen">
    <div class="background-layer">
      <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
      <div class="bg-gradient"></div>
      <div class="bg-overlay"></div>
    </div>

    <div class="main-content">
      <div class="header-section">
        <div class="header-main">
          <div class="header-icon">
            <i class="fas fa-feather-pointed"></i>
          </div>
          <div class="header-copy">
            <h2 class="page-title">{{ pack?.title || pack?.name || 'DLC 编辑' }}</h2>
            <p class="page-subtitle">DLC EDIT WORKSHOP</p>
            <div class="title-decoration">
              <span class="deco-line"></span>
              <span class="deco-diamond"></span>
              <span class="deco-line"></span>
            </div>
          </div>
        </div>

        <div class="header-actions">
          <button
            type="button"
            class="header-btn secondary"
            @click="handleBack"
            @mouseenter="soundManager.playHover()"
          >
            <i class="fas fa-arrow-left"></i>
            <span>返回</span>
          </button>
          <button
            type="button"
            class="header-btn ai-generate-btn"
            @click="showAiGenerator = true"
            @mouseenter="soundManager.playHover()"
          >
            <i class="fas fa-robot"></i>
            <span>AI 生成</span>
            <span class="ai-btn-glow"></span>
          </button>
          <button
            type="button"
            class="header-btn ai-review-btn"
            :disabled="!pack"
            @click="showAiReview = true"
            @mouseenter="pack ? soundManager.playHover() : null"
          >
            <i class="fas fa-wand-magic-sparkles"></i>
            <span>AI 自改</span>
            <span class="ai-btn-glow review-glow"></span>
          </button>
          <button
            type="button"
            class="header-btn"
            :disabled="isReadonly || isSaving"
            @click="handleSave"
            @mouseenter="!isReadonly && !isSaving ? soundManager.playHover() : null"
          >
            <i class="fas fa-save"></i>
            <span>{{ isSaving ? '保存中...' : '保存 DLC' }}</span>
          </button>
          <button
            type="button"
            class="header-btn primary"
            :disabled="isApplying"
            @click="handleApply"
            @mouseenter="!isApplying ? soundManager.playHover() : null"
          >
            <i class="fas fa-bolt"></i>
            <span>{{ isApplying ? '应用中...' : '保存并应用' }}</span>
          </button>
        </div>
      </div>

      <div class="editor-card">
        <div class="card-border"></div>
        <div class="card-frame">
          <div class="frame-corner corner-tl"></div>
          <div class="frame-corner corner-tr"></div>
          <div class="frame-corner corner-bl"></div>
          <div class="frame-corner corner-br"></div>
        </div>

        <div v-if="isLoading" class="empty-state">
          <i class="fas fa-feather"></i>
          <span>正在翻阅这本篇章设定书……</span>
        </div>

        <div v-else-if="!pack" class="empty-state">
          <i class="fas fa-book-dead"></i>
          <span>未找到对应 DLC。</span>
        </div>

        <div v-else class="editor-layout">
          <aside class="sidebar">
            <div class="sidebar-head">
              <div class="sidebar-title">编辑流程</div>
              <div class="sidebar-subtitle">沿用新游戏顺序</div>
            </div>

            <button
              v-for="section in sections"
              :key="section.id"
              type="button"
              class="section-tab"
              :class="{ active: activeSection === section.id }"
              @click="activeSection = section.id"
              @mouseenter="soundManager.playHover()"
            >
              <i :class="section.icon"></i>
              <div class="tab-copy">
                <span class="tab-title">{{ section.label }}</span>
                <span class="tab-desc">{{ section.desc }}</span>
              </div>
            </button>

            <div class="sidebar-status">
              <div class="status-row">
                <span>当前状态</span>
                <strong>{{ isCurrentActive ? '已应用' : '未应用' }}</strong>
              </div>
              <div class="status-row">
                <span>资源概览</span>
                <strong>{{ resourceSummary }}</strong>
              </div>
              <div class="status-row">
                <span>编辑权限</span>
                <strong>{{ isReadonly ? '只读' : '可编辑' }}</strong>
              </div>
            </div>
          </aside>

          <section class="content-area">
            <div class="meta-panel" @input.capture="markDirty" @change.capture="markDirty">
              <div class="meta-grid">
                <label class="field-card">
                  <span class="field-label">DLC 名称</span>
                  <input v-model="pack.name" class="text-input" :readonly="isReadonly" placeholder="例如：王朝余烬篇" />
                </label>
                <label class="field-card">
                  <span class="field-label">主标题</span>
                  <input v-model="pack.title" class="text-input" :readonly="isReadonly" placeholder="封面大标题" />
                </label>
                <label class="field-card">
                  <span class="field-label">副标题</span>
                  <input v-model="pack.subtitle" class="text-input" :readonly="isReadonly" placeholder="例如：ASHES OF EMPIRE" />
                </label>
                <label class="field-card">
                  <span class="field-label">作者</span>
                  <input v-model="pack.author" class="text-input" :readonly="isReadonly" placeholder="作者署名" />
                </label>
                <label class="field-card">
                  <span class="field-label">版本号</span>
                  <input v-model="pack.version" class="text-input" :readonly="isReadonly" placeholder="1.0.0" />
                </label>
                <label class="field-card">
                  <span class="field-label">封面强调色</span>
                  <input v-model="pack.cover.accent" class="text-input" :readonly="isReadonly" placeholder="#d4a853" />
                </label>
              </div>

              <div class="cover-upload-panel">
                <div class="cover-preview" :class="{ empty: !pack.cover?.image }">
                  <template v-if="pack.cover?.image">
                    <div class="cover-preview-blur" :style="{ backgroundImage: `url(${pack.cover.image})` }"></div>
                    <div class="cover-preview-image" :style="{ backgroundImage: `url(${pack.cover.image})` }"></div>
                    <div class="cover-preview-overlay"></div>
                  </template>
                  <div v-else class="cover-preview-empty">
                    <i class="fas fa-image"></i>
                    <span>未设置封面背景图</span>
                  </div>
                </div>

                <div class="cover-upload-actions">
                  <div class="cover-upload-note">
                    封面将优先使用这张背景图展示，并在书架页进行高斯模糊背景处理。图片文件需小于 5MB。
                  </div>
                  <div class="cover-upload-buttons">
                    <button type="button" class="section-btn" :disabled="isReadonly" @click="triggerCoverImagePick">
                      <i class="fas fa-image"></i>
                      <span>{{ pack.cover?.image ? '更换封面背景图' : '上传封面背景图' }}</span>
                    </button>
                    <button
                      type="button"
                      class="section-btn secondary"
                      :disabled="isReadonly || !pack.cover?.image"
                      @click="clearCoverImage"
                    >
                      <i class="fas fa-eraser"></i>
                      <span>清空背景图</span>
                    </button>
                  </div>
                  <input
                    ref="coverImageInputRef"
                    type="file"
                    accept="image/*"
                    style="display: none"
                    @change="handleCoverImageChange"
                  />
                </div>
              </div>

              <label class="field-card textarea-card">
                <span class="field-label">篇章简介</span>
                <textarea
                  v-model="pack.description"
                  class="text-area"
                  :readonly="isReadonly"
                  rows="3"
                  placeholder="描述这个 DLC 会把新游戏带向怎样的世界与规则。"
                ></textarea>
              </label>
            </div>

            <div class="section-panel" @input.capture="markDirty" @change.capture="markDirty">
              <Transition name="fade-slide" mode="out-in">
                <div v-if="activeSection === 'difficulty'" key="difficulty" class="section-view">
                  <div class="section-head">
                    <div>
                      <h3 class="section-title">难度模式</h3>
                      <p class="section-desc">开始新游戏时直接读取这里定义的难度、点数和经验倍率。</p>
                    </div>
                    <div class="section-actions">
                      <button
                        type="button"
                        class="section-btn"
                        :disabled="isReadonly"
                        @click="addDifficulty"
                        @mouseenter="!isReadonly ? soundManager.playHover() : null"
                      >
                        <i class="fas fa-plus"></i>
                        <span>新增难度</span>
                      </button>
                    </div>
                  </div>

                  <div class="editor-list">
                    <article
                      v-for="(difficulty, index) in pack.data.difficulties"
                      :key="difficulty.id || index"
                      class="editor-item"
                    >
                      <div class="item-toolbar">
                        <div class="item-toolbar-actions">
                          <button
                            type="button"
                            class="tiny-btn"
                            @click="toggleEditorItemCollapsed(difficulty)"
                          >
                            <i :class="isEditorItemCollapsed(difficulty) ? 'fas fa-chevron-down' : 'fas fa-chevron-up'"></i>
                            <span>{{ isEditorItemCollapsed(difficulty) ? '展开' : '收起' }}</span>
                          </button>
                          <span class="item-index">难度 {{ index + 1 }} · {{ difficulty.name || '未命名难度' }}</span>
                        </div>
                        <div class="item-toolbar-actions">
                          <button
                            type="button"
                            class="tiny-btn"
                            :disabled="isReadonly"
                            @click="setDifficultyAsDefault(index)"
                          >
                            <i class="fas fa-star"></i>
                            <span>{{ difficulty.isDefault ? '默认中' : '设为默认' }}</span>
                          </button>
                          <button
                            type="button"
                            class="tiny-btn danger"
                            :disabled="isReadonly || pack.data.difficulties.length <= 1"
                            @click="removeDifficulty(index)"
                          >
                            <i class="fas fa-trash"></i>
                            <span>删除</span>
                          </button>
                        </div>
                      </div>

                      <div v-if="!isEditorItemCollapsed(difficulty)" class="collapsible-body">
                        <div class="field-grid cols-4">
                          <label class="field-card">
                            <span class="field-label">ID</span>
                            <input v-model="difficulty.id" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">名称</span>
                            <input v-model="difficulty.name" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">点数</span>
                            <input v-model.number="difficulty.points" type="number" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">经验倍率</span>
                            <input v-model.number="difficulty.expMultiplier" type="number" step="0.1" class="text-input" :readonly="isReadonly" />
                          </label>
                        </div>

                        <div class="field-grid cols-2">
                          <label class="field-card">
                            <span class="field-label">排序值</span>
                            <input v-model.number="difficulty.order" type="number" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card toggle-card">
                            <span class="field-label">默认难度</span>
                            <button
                              type="button"
                              class="toggle-btn"
                              :class="{ active: difficulty.isDefault }"
                              :disabled="isReadonly"
                              @click="setDifficultyAsDefault(index)"
                            >
                              {{ difficulty.isDefault ? '已启用' : '点击设为默认' }}
                            </button>
                          </label>
                        </div>

                        <label class="field-card textarea-card">
                          <span class="field-label">说明</span>
                          <textarea v-model="difficulty.description" class="text-area" rows="2" :readonly="isReadonly"></textarea>
                        </label>
                      </div>
                    </article>
                  </div>
                </div>

                <div v-else-if="activeSection === 'era'" key="era" class="section-view">
                  <div class="section-head">
                    <div>
                      <h3 class="section-title">时代设定</h3>
                      <p class="section-desc">可从当前时代表导入，再按 DLC 世界观继续精修。</p>
                    </div>
                    <div class="section-actions">
                      <button type="button" class="section-btn" :disabled="isReadonly" @click="importCurrentEraPack">
                        <i class="fas fa-download"></i>
                        <span>导入当前时代表</span>
                      </button>
                      <button type="button" class="section-btn secondary" @click="$emit('open-era-manager')">
                        <i class="fas fa-books"></i>
                        <span>打开时代表管理</span>
                      </button>
                      <button type="button" class="section-btn" :disabled="isReadonly" @click="addEra">
                        <i class="fas fa-plus"></i>
                        <span>新增时代</span>
                      </button>
                    </div>
                  </div>

                  <div class="editor-list">
                    <article
                      v-for="(era, index) in pack.data.eras"
                      :key="era.id || index"
                      class="editor-item"
                    >
                      <div class="item-toolbar">
                        <div class="item-toolbar-actions">
                          <button
                            type="button"
                            class="tiny-btn"
                            @click="toggleEditorItemCollapsed(era)"
                          >
                            <i :class="isEditorItemCollapsed(era) ? 'fas fa-chevron-down' : 'fas fa-chevron-up'"></i>
                            <span>{{ isEditorItemCollapsed(era) ? '展开' : '收起' }}</span>
                          </button>
                          <span class="item-index">时代 {{ index + 1 }} · {{ era.name || '未命名时代' }} · {{ getEraTypeSummary(era) }} · {{ getEraPositionSummary(era) }}</span>
                        </div>
                        <button
                          type="button"
                          class="tiny-btn danger"
                          :disabled="isReadonly"
                          @click="removeEra(index)"
                        >
                          <i class="fas fa-trash"></i>
                          <span>删除</span>
                        </button>
                      </div>

                      <div v-if="!isEditorItemCollapsed(era)" class="collapsible-body">
                        <div class="field-grid cols-4">
                          <label class="field-card">
                            <span class="field-label">ID</span>
                            <input v-model="era.id" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">名称</span>
                            <input v-model="era.name" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">英文名</span>
                            <input v-model="era.nameEn" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">图标</span>
                            <input v-model="era.icon" class="text-input" :readonly="isReadonly" placeholder="fas fa-clock" />
                          </label>
                        </div>

                        <div class="field-grid cols-5">
                          <label class="field-card">
                            <span class="field-label">时期类型预设</span>
                            <select
                              v-model="era.typePreset"
                              class="text-input"
                              :disabled="isReadonly"
                              @change="syncEraDraft(era); markDirty()"
                            >
                              <option v-for="option in eraTypePresetOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
                            </select>
                          </label>
                          <label class="field-card">
                            <span class="field-label">自定义类型</span>
                            <input
                              v-model="era.customType"
                              class="text-input"
                              :readonly="isReadonly || era.typePreset !== 'custom'"
                              placeholder="例如：仙武纪元"
                              @input="syncEraDraft(era); markDirty()"
                            />
                          </label>
                          <label class="field-card">
                            <span class="field-label">类型中文</span>
                            <input v-model="era.typeName" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">显示位置</span>
                            <select
                              v-model="era.displayPosition"
                              class="text-input"
                              :disabled="isReadonly"
                              @change="syncEraDraft(era); markDirty()"
                            >
                              <option v-for="option in eraDisplayPositionOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
                            </select>
                          </label>
                          <label class="field-card">
                            <span class="field-label">一句话摘要</span>
                            <input v-model="era.brief" class="text-input" :readonly="isReadonly" />
                          </label>
                        </div>

                        <label class="field-card textarea-card">
                          <span class="field-label">时代描述</span>
                          <textarea v-model="era.description" class="text-area" rows="3" :readonly="isReadonly"></textarea>
                        </label>

                        <label class="field-card textarea-card">
                          <span class="field-label">时代效果</span>
                          <textarea v-model="era.effect" class="text-area" rows="2" :readonly="isReadonly"></textarea>
                        </label>

                        <label class="field-card textarea-card">
                          <span class="field-label">标签（每行一个）</span>
                          <textarea
                            v-model="era.traitsText"
                            class="text-area"
                            rows="3"
                            :readonly="isReadonly"
                            placeholder="魔力枯竭&#10;文明衰退"
                          ></textarea>
                        </label>
                      </div>
                    </article>

                    <div v-if="!pack.data.eras.length" class="mini-empty">
                      尚未导入任何时代。可从当前时代表导入，或手动新增。
                    </div>
                  </div>
                </div>

                <div v-else-if="activeSection === 'race'" key="race" class="section-view">
                  <div class="section-head">
                    <div>
                      <h3 class="section-title">种族设定</h3>
                      <p class="section-desc">支持直接编辑花费、成长倍率、基础生命法力与属性修正。</p>
                    </div>
                    <div class="section-actions">
                      <button type="button" class="section-btn" :disabled="isReadonly" @click="importCurrentRacePack">
                        <i class="fas fa-download"></i>
                        <span>导入当前种族包</span>
                      </button>
                      <button type="button" class="section-btn secondary" @click="$emit('open-race-manager')">
                        <i class="fas fa-dna"></i>
                        <span>打开种族包管理</span>
                      </button>
                      <button type="button" class="section-btn" :disabled="isReadonly" @click="addRace">
                        <i class="fas fa-plus"></i>
                        <span>新增种族</span>
                      </button>
                    </div>
                  </div>

                  <div class="editor-list">
                    <article
                      v-for="(race, index) in pack.data.races"
                      :key="race.id || index"
                      class="editor-item"
                    >
                      <div class="item-toolbar">
                        <div class="item-toolbar-actions">
                          <button
                            type="button"
                            class="tiny-btn"
                            @click="toggleEditorItemCollapsed(race)"
                          >
                            <i :class="isEditorItemCollapsed(race) ? 'fas fa-chevron-down' : 'fas fa-chevron-up'"></i>
                            <span>{{ isEditorItemCollapsed(race) ? '展开' : '收起' }}</span>
                          </button>
                          <span class="item-index">种族 {{ index + 1 }} · {{ race.name || '未命名种族' }}</span>
                        </div>
                        <button
                          type="button"
                          class="tiny-btn danger"
                          :disabled="isReadonly"
                          @click="removeRace(index)"
                        >
                          <i class="fas fa-trash"></i>
                          <span>删除</span>
                        </button>
                      </div>

                      <div v-if="!isEditorItemCollapsed(race)" class="collapsible-body">
                        <div class="field-grid cols-4">
                          <label class="field-card">
                            <span class="field-label">ID</span>
                            <input v-model="race.id" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">名称</span>
                            <input v-model="race.name" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">英文名</span>
                            <input v-model="race.nameEn" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">图标</span>
                            <input v-model="race.icon" class="text-input" :readonly="isReadonly" placeholder="fas fa-user" />
                          </label>
                        </div>

                        <div class="field-grid cols-5">
                          <label class="field-card">
                            <span class="field-label">点数消耗</span>
                            <input v-model.number="race.cost" type="number" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">成长倍率</span>
                            <input v-model.number="race.expMultiplier" type="number" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">基础生命</span>
                            <input v-model.number="race.baseHp" type="number" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">基础法力</span>
                            <input v-model.number="race.baseMp" type="number" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">封面强调图标</span>
                            <input v-model="race.coverIcon" class="text-input" :readonly="isReadonly" placeholder="可留空" />
                          </label>
                        </div>

                        <label class="field-card textarea-card">
                          <span class="field-label">种族简介</span>
                          <textarea v-model="race.description" class="text-area" rows="2" :readonly="isReadonly"></textarea>
                        </label>

                        <label class="field-card textarea-card">
                          <span class="field-label">种族效果</span>
                          <textarea v-model="race.effect" class="text-area" rows="2" :readonly="isReadonly"></textarea>
                        </label>

                        <label class="field-card textarea-card">
                          <span class="field-label">特性（每行一个，格式：名称|buff/debuff）</span>
                          <textarea
                            v-model="race.traitsText"
                            class="text-area"
                            rows="3"
                            :readonly="isReadonly"
                            placeholder="全能|buff&#10;体质脆弱|debuff"
                          ></textarea>
                        </label>

                        <div class="stat-grid">
                          <label v-for="stat in statKeys" :key="stat" class="field-card stat-field">
                            <span class="field-label">{{ stat }}</span>
                            <input v-model.number="race.statBonuses[stat]" type="number" class="text-input" :readonly="isReadonly" />
                          </label>
                        </div>
                      </div>
                    </article>

                    <div v-if="!pack.data.races.length" class="mini-empty">
                      尚未导入任何种族。可从当前种族包导入，或手动新增。
                    </div>
                  </div>
                </div>

                <div v-else-if="activeSection === 'talent'" key="talent" class="section-view">
                  <div class="section-head">
                    <div>
                      <h3 class="section-title">天赋设定</h3>
                      <p class="section-desc">支持导入当前天赋包，再按 DLC 主题继续增删与平衡。</p>
                    </div>
                    <div class="section-actions">
                      <button type="button" class="section-btn" :disabled="isReadonly" @click="importCurrentTalentPack">
                        <i class="fas fa-download"></i>
                        <span>导入当前天赋包</span>
                      </button>
                      <button type="button" class="section-btn secondary" @click="$emit('open-talent-manager')">
                        <i class="fas fa-gem"></i>
                        <span>打开天赋包管理</span>
                      </button>
                      <button type="button" class="section-btn" :disabled="isReadonly" @click="addTalent">
                        <i class="fas fa-plus"></i>
                        <span>新增天赋</span>
                      </button>
                    </div>
                  </div>

                  <div class="editor-list">
                    <article
                      v-for="(talent, index) in pack.data.talents"
                      :key="talent.id || index"
                      class="editor-item"
                    >
                      <div class="item-toolbar">
                        <div class="item-toolbar-actions">
                          <button
                            type="button"
                            class="tiny-btn"
                            @click="toggleEditorItemCollapsed(talent)"
                          >
                            <i :class="isEditorItemCollapsed(talent) ? 'fas fa-chevron-down' : 'fas fa-chevron-up'"></i>
                            <span>{{ isEditorItemCollapsed(talent) ? '展开' : '收起' }}</span>
                          </button>
                          <span class="item-index">天赋 {{ index + 1 }} · {{ talent.name || '未命名天赋' }}</span>
                        </div>
                        <button
                          type="button"
                          class="tiny-btn danger"
                          :disabled="isReadonly"
                          @click="removeTalent(index)"
                        >
                          <i class="fas fa-trash"></i>
                          <span>删除</span>
                        </button>
                      </div>

                      <div v-if="!isEditorItemCollapsed(talent)" class="collapsible-body">
                        <div class="field-grid cols-4">
                          <label class="field-card">
                            <span class="field-label">ID</span>
                            <input v-model="talent.id" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">名称</span>
                            <input v-model="talent.name" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">品质</span>
                            <select v-model="talent.rarity" class="text-input" :disabled="isReadonly">
                              <option v-for="rarity in rarityOptions" :key="rarity" :value="rarity">{{ rarity }}</option>
                            </select>
                          </label>
                          <label class="field-card">
                            <span class="field-label">图标</span>
                            <input v-model="talent.icon" class="text-input" :readonly="isReadonly" placeholder="fas fa-star" />
                          </label>
                        </div>

                        <label class="field-card textarea-card">
                          <span class="field-label">效果说明</span>
                          <textarea v-model="talent.effect" class="text-area" rows="2" :readonly="isReadonly"></textarea>
                        </label>

                        <label class="field-card textarea-card">
                          <span class="field-label">详细描述</span>
                          <textarea v-model="talent.description" class="text-area" rows="3" :readonly="isReadonly"></textarea>
                        </label>

                        <div class="stat-grid">
                          <label v-for="stat in statKeys" :key="stat" class="field-card stat-field">
                            <span class="field-label">{{ stat }}</span>
                            <input v-model.number="talent.statBonuses[stat]" type="number" class="text-input" :readonly="isReadonly" />
                          </label>
                        </div>
                      </div>
                    </article>

                    <div v-if="!pack.data.talents.length" class="mini-empty">
                      尚未导入任何天赋。可从当前天赋包导入，或手动新增。
                    </div>
                  </div>
                </div>

                <div v-else-if="activeSection === 'map'" key="map" class="section-view">
                  <div class="section-head">
                    <div>
                      <h3 class="section-title">地图与出生地</h3>
                      <p class="section-desc">地图深度编辑继续复用现有地图包管理器；在这里把当前地图包导入到 DLC 中。</p>
                    </div>
                    <div class="section-actions">
                      <button type="button" class="section-btn" :disabled="isReadonly" @click="importCurrentMapPack">
                        <i class="fas fa-download"></i>
                        <span>导入当前地图包</span>
                      </button>
                      <button type="button" class="section-btn secondary" @click="$emit('open-map-manager')">
                        <i class="fas fa-map"></i>
                        <span>打开地图包管理</span>
                      </button>
                    </div>
                  </div>

                  <div class="editor-item">
                    <div class="field-grid cols-2">
                      <label class="field-card">
                        <span class="field-label">地图包名称</span>
                        <input v-model="pack.data.mapPack.name" class="text-input" :readonly="isReadonly" />
                      </label>
                      <label class="field-card">
                        <span class="field-label">地图包 ID</span>
                        <input v-model="pack.data.mapPack.id" class="text-input" :readonly="isReadonly" />
                      </label>
                    </div>

                    <label class="field-card textarea-card">
                      <span class="field-label">地图描述</span>
                      <textarea v-model="pack.data.mapPack.description" class="text-area" rows="3" :readonly="isReadonly"></textarea>
                    </label>

                    <div class="map-summary-card">
                      <div class="summary-title">当前地图摘要</div>
                      <div class="summary-grid">
                        <div class="summary-item">
                          <span class="summary-label">主区域数</span>
                          <strong>{{ mapSummary.mainRegions }}</strong>
                        </div>
                        <div class="summary-item">
                          <span class="summary-label">子区域数</span>
                          <strong>{{ mapSummary.subRegions }}</strong>
                        </div>
                        <div class="summary-item">
                          <span class="summary-label">兴趣点数</span>
                          <strong>{{ mapSummary.pois }}</strong>
                        </div>
                        <div class="summary-item">
                          <span class="summary-label">地图状态</span>
                          <strong>{{ mapSummary.ready ? '已配置' : '未导入' }}</strong>
                        </div>
                      </div>

                      <button
                        type="button"
                        class="section-btn danger-inline"
                        :disabled="isReadonly"
                        @click="clearMapPack"
                      >
                        <i class="fas fa-eraser"></i>
                        <span>清空地图绑定</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div v-else-if="activeSection === 'variable'" key="variable" class="section-view">
                  <div class="section-head">
                    <div>
                      <h3 class="section-title">变量设计</h3>
                      <p class="section-desc">默认展示原版变量结构骨架；你可以在此基础上调整变量前端显示名、AI 输出字段名，以及与变量直接相关的前端业务标题。</p>
                    </div>
                    <div class="section-actions">
                      <button type="button" class="section-btn secondary" :disabled="isReadonly" @click="resetVariableDesign">
                        <i class="fas fa-rotate-left"></i>
                        <span>恢复原版变量结构</span>
                      </button>
                    </div>
                  </div>

                  <div class="overview-note">
                    <h4>变量结构规则</h4>
                    <ul>
                      <li>层级骨架继续参考原版模板，不建议擅自改动占位层级数量。</li>
                      <li>“前端显示名”决定界面展示文字；“AI 输出路径”决定提示词与 AI patch 路径别名。</li>
                      <li>“前端业务标题”仅影响界面标题显示，不参与 AI 输出路径与变量 patch 映射。</li>
                      <li>仅部分玩家核心状态字段支持“新档初始值”，用于控制新建存档时写入变量系统的默认值。</li>
                      <li>保存后，新建并应用该 DLC 时，变量系统会自动把别名路径映射回原版真字段。</li>
                    </ul>
                  </div>

                  <div
                    v-for="group in variableDesignGroups"
                    :key="group.key"
                    class="editor-item"
                    style="display: flex; flex-direction: column; gap: 14px;"
                  >
                    <div class="item-toolbar">
                      <div class="item-toolbar-actions">
                        <button
                          type="button"
                          class="tiny-btn"
                          @click="toggleVariableGroupCollapsed(group.key)"
                        >
                          <i :class="isVariableGroupCollapsed(group.key) ? 'fas fa-chevron-down' : 'fas fa-chevron-up'"></i>
                          <span>{{ isVariableGroupCollapsed(group.key) ? '展开' : '收起' }}</span>
                        </button>
                        <span class="item-index">{{ group.label }}</span>
                      </div>
                      <span class="item-index" style="opacity: 0.75;">{{ group.entries.length }} 项</span>
                    </div>

                    <div v-if="!isVariableGroupCollapsed(group.key)" class="collapsible-body">
                      <div
                        v-for="entry in group.entries"
                        :key="entry.id"
                        class="field-card"
                        style="display: flex; flex-direction: column; gap: 12px;"
                      >
                        <div style="display: flex; justify-content: space-between; gap: 12px; align-items: center; flex-wrap: wrap;">
                          <div style="display: flex; flex-direction: column; gap: 4px; min-width: 0;">
                            <strong style="font-size: 15px;">{{ entry.displayName || entry.aliasPath || entry.canonicalPath }}</strong>
                            <span class="field-label">
                              {{ entry.allowAliasPath === false ? '前端业务标题 · 仅影响界面显示' : `原版路径：${entry.canonicalPath}` }}
                            </span>
                          </div>
                          <label class="toggle-card" style="display: inline-flex; align-items: center; gap: 8px;">
                            <span class="field-label">{{ entry.allowAliasPath === false ? '启用自定义标题' : '启用别名' }}</span>
                            <input
                              v-model="entry.enabled"
                              type="checkbox"
                              :disabled="isReadonly"
                              @change="markDirty"
                            />
                          </label>
                        </div>

                        <div class="field-grid cols-2">
                          <label class="field-card">
                            <span class="field-label">{{ entry.allowAliasPath === false ? '前端标题显示名' : '前端显示名' }}</span>
                            <input
                              v-model="entry.displayName"
                              class="text-input"
                              :readonly="isReadonly"
                              :placeholder="entry.allowAliasPath === false ? '例如：资质总览' : '例如：境界'"
                            />
                          </label>
                          <label class="field-card">
                            <span class="field-label">AI 输出路径</span>
                            <input
                              v-if="entry.allowAliasPath !== false"
                              v-model="entry.aliasPath"
                              class="text-input"
                              :readonly="isReadonly"
                              placeholder="/player/境界"
                              @blur="normalizeVariableDesignDraft"
                            />
                            <input
                              v-else
                              class="text-input"
                              value="仅前端业务标题，不参与 AI 输出路径"
                              readonly
                            />
                          </label>
                        </div>

                        <label v-if="entry.supportsInitialValue" class="field-card">
                          <span class="field-label">{{ entry.initialValueType === 'number' ? '新档初始数值' : '新档初始文本' }}</span>
                          <input
                            v-if="entry.initialValueType === 'number'"
                            v-model.number="entry.initialValue"
                            type="number"
                            class="text-input"
                            :readonly="isReadonly"
                            :placeholder="getVariableInitialValuePlaceholder(entry)"
                            @blur="normalizeVariableDesignDraft"
                          />
                          <input
                            v-else
                            v-model="entry.initialValue"
                            class="text-input"
                            :readonly="isReadonly"
                            :placeholder="getVariableInitialValuePlaceholder(entry)"
                            @blur="normalizeVariableDesignDraft"
                          />
                        </label>

                        <label class="field-card textarea-card">
                          <span class="field-label">说明</span>
                          <textarea
                            v-model="entry.description"
                            class="text-area"
                            rows="2"
                            :readonly="isReadonly"
                            placeholder="这个字段在 DLC 世界观中的含义说明"
                          ></textarea>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div class="editor-item" style="display: flex; flex-direction: column; gap: 14px;">
                    <div class="item-toolbar">
                      <div class="item-toolbar-actions">
                        <button
                          type="button"
                          class="tiny-btn"
                          @click="variablePromptEditorCollapsed = !variablePromptEditorCollapsed"
                        >
                          <i :class="variablePromptEditorCollapsed ? 'fas fa-chevron-down' : 'fas fa-chevron-up'"></i>
                          <span>{{ variablePromptEditorCollapsed ? '展开' : '收起' }}</span>
                        </button>
                        <span class="item-index">变量系统提示词预设</span>
                      </div>
                      <span class="item-index" style="opacity: 0.75;">{{ pack.data.variablePromptPreset?.worldBooks?.length || 0 }} 条</span>
                    </div>

                    <div v-if="!variablePromptEditorCollapsed" class="collapsible-body">
                      <div class="field-grid cols-2">
                        <label class="field-card">
                          <span class="field-label">预设名称</span>
                          <input v-model="pack.data.variablePromptPreset.name" class="text-input" :readonly="isReadonly" />
                        </label>
                        <label class="field-card">
                          <span class="field-label">预设 ID</span>
                          <input v-model="pack.data.variablePromptPreset.id" class="text-input" :readonly="isReadonly" />
                        </label>
                      </div>

                      <label class="field-card textarea-card">
                        <span class="field-label">预设模板（可选）</span>
                        <textarea
                          v-model="pack.data.variablePromptPreset.promptTemplate"
                          class="text-area"
                          rows="2"
                          :readonly="isReadonly"
                          placeholder="可留空；默认主要通过 worldBooks 条目组织变量提示词。"
                        ></textarea>
                      </label>

                      <div class="overview-note">
                        <h4>可用占位符</h4>
                        <ul>
                          <li><code v-pre>{{STATUS}}</code>：当前变量快照</li>
                          <li><code v-pre>{{GEOGRAPHY}}</code>：当前地理信息</li>
                          <li><code v-pre>{{content3}}</code>：剧情原文</li>
                          <li><code v-pre>{{DLC_VARIABLE_STRUCTURE}}</code>：当前 DLC 变量结构速查</li>
                          <li><code v-pre>{{DLC_VARIABLE_ALIAS_OVERVIEW}}</code>：当前 DLC 别名总览</li>
                        </ul>
                      </div>

                      <div class="section-actions">
                        <button type="button" class="section-btn secondary" :disabled="isReadonly" @click="resetVariablePromptPreset">
                          <i class="fas fa-rotate-left"></i>
                          <span>恢复原版提示词</span>
                        </button>
                        <button type="button" class="section-btn secondary" :disabled="isReadonly" @click="importCurrentVariablePromptPreset">
                          <i class="fas fa-file-import"></i>
                          <span>导入当前已启用提示词预设</span>
                        </button>
                        <button type="button" class="section-btn" :disabled="isReadonly" @click="addVariablePromptBook">
                          <i class="fas fa-plus"></i>
                          <span>新增提示词条目</span>
                        </button>
                      </div>

                      <div class="editor-list">
                        <article
                          v-for="(book, index) in pack.data.variablePromptPreset.worldBooks"
                          :key="book.id || index"
                          class="editor-item"
                        >
                          <div class="item-toolbar">
                            <div class="item-toolbar-actions">
                              <button
                                type="button"
                                class="tiny-btn"
                                @click="toggleEditorItemCollapsed(book)"
                              >
                                <i :class="isEditorItemCollapsed(book) ? 'fas fa-chevron-down' : 'fas fa-chevron-up'"></i>
                                <span>{{ isEditorItemCollapsed(book) ? '展开' : '收起' }}</span>
                              </button>
                              <span class="item-index">条目 {{ index + 1 }} · {{ book.name || '未命名条目' }}</span>
                            </div>
                            <button
                              type="button"
                              class="tiny-btn danger"
                              :disabled="isReadonly"
                              @click="removeVariablePromptBook(index)"
                            >
                              <i class="fas fa-trash"></i>
                              <span>删除</span>
                            </button>
                          </div>

                          <div v-if="!isEditorItemCollapsed(book)" class="collapsible-body">
                            <div class="field-grid cols-4">
                              <label class="field-card">
                                <span class="field-label">ID</span>
                                <input v-model="book.id" class="text-input" :readonly="isReadonly" />
                              </label>
                              <label class="field-card">
                                <span class="field-label">名称</span>
                                <input v-model="book.name" class="text-input" :readonly="isReadonly" />
                              </label>
                              <label class="field-card">
                                <span class="field-label">角色</span>
                                <select v-model="book.role" class="text-input" :disabled="isReadonly">
                                  <option value="system">system</option>
                                  <option value="user">user</option>
                                  <option value="assistant">assistant</option>
                                </select>
                              </label>
                              <label class="field-card">
                                <span class="field-label">触发模式</span>
                                <select v-model="book.triggerMode" class="text-input" :disabled="isReadonly">
                                  <option value="blue">蓝灯（常驻）</option>
                                  <option value="green">绿灯（关键词）</option>
                                </select>
                              </label>
                            </div>

                            <div class="field-grid cols-2">
                              <label class="field-card">
                                <span class="field-label">触发深度</span>
                                <input v-model.number="book.depth" type="number" min="1" max="20" class="text-input" :readonly="isReadonly" />
                              </label>
                              <label class="field-card toggle-card">
                                <span class="field-label">启用状态</span>
                                <button
                                  type="button"
                                  class="toggle-btn"
                                  :class="{ active: book.enabled }"
                                  :disabled="isReadonly"
                                  @click="book.enabled = !book.enabled; markDirty()"
                                >
                                  {{ book.enabled ? '已启用' : '已停用' }}
                                </button>
                              </label>
                            </div>

                            <label class="field-card textarea-card">
                              <span class="field-label">关键词（每行一个，绿灯模式可用）</span>
                              <textarea
                                :value="formatPromptKeywords(book.keywords)"
                                class="text-area"
                                rows="2"
                                :readonly="isReadonly"
                                placeholder="战斗&#10;升级&#10;突破"
                                @input="updatePromptKeywords(book, $event.target.value)"
                              ></textarea>
                            </label>

                            <label class="field-card textarea-card">
                              <span class="field-label">提示词内容</span>
                              <textarea
                                v-model="book.content"
                                class="text-area"
                                rows="8"
                                :readonly="isReadonly"
                                placeholder="输入该条目的变量提示词内容"
                              ></textarea>
                            </label>
                          </div>
                        </article>

                        <div v-if="!pack.data.variablePromptPreset.worldBooks.length" class="mini-empty">
                          当前 DLC 尚未配置任何变量提示词条目。启用后会回退到默认变量系统提示词。
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div v-else-if="activeSection === 'worldbook'" key="worldbook" class="section-view">
                  <div class="section-head">
                    <div>
                      <h3 class="section-title">DLC 世界书</h3>
                      <p class="section-desc">这里维护的是“启用 DLC 后开始新游戏时临时接管”的世界书包。字段语义已与系统世界书设置保持一致，最终会按系统世界书结构落盘并参与同一套扫描逻辑。</p>
                    </div>
                    <div class="section-actions">
                      <button type="button" class="section-btn secondary" :disabled="isReadonly" @click="pack.data.worldBookPacks = []; markDirty()">
                        <i class="fas fa-rotate-left"></i>
                        <span>清空 DLC 世界书</span>
                      </button>
                      <button type="button" class="section-btn secondary" :disabled="isReadonly" @click="importCurrentWorldBookPacks">
                        <i class="fas fa-file-import"></i>
                        <span>导入当前已启用世界书</span>
                      </button>
                      <button type="button" class="section-btn" :disabled="isReadonly" @click="addWorldBookPack">
                        <i class="fas fa-plus"></i>
                        <span>新增世界书包</span>
                      </button>
                    </div>
                  </div>

                  <div class="overview-note">
                    <h4>应用方式</h4>
                    <ul>
                      <li>这里只影响“启用 DLC 后开始新游戏”的临时世界书上下文，不会永久覆盖全局世界书设置。</li>
                      <li>保存时会转成与 [`WorldBookSettings.vue`](src/components/WorldBookSettings.vue) 相同的世界书结构字段，并走同一套 Prompt 扫描入口。</li>
                      <li>若 DLC 世界书为空，则开始新游戏时继续沿用你当前已启用的世界书包。</li>
                      <li>读取带有 DLC 快照的存档时，也会按存档绑定的 DLC 世界书上下文恢复。</li>
                    </ul>
                  </div>

                  <div class="editor-item" style="display: flex; flex-direction: column; gap: 14px;">
                    <div class="item-toolbar">
                      <div class="item-toolbar-actions">
                        <button
                          type="button"
                          class="tiny-btn"
                          @click="worldBookEditorCollapsed = !worldBookEditorCollapsed"
                        >
                          <i :class="worldBookEditorCollapsed ? 'fas fa-chevron-down' : 'fas fa-chevron-up'"></i>
                          <span>{{ worldBookEditorCollapsed ? '展开' : '收起' }}</span>
                        </button>
                        <span class="item-index">DLC 世界书包</span>
                      </div>
                      <span class="item-index" style="opacity: 0.75;">{{ worldBookPackSummary.packs }} 包 / {{ worldBookPackSummary.entries }} 条</span>
                    </div>

                    <div v-if="!worldBookEditorCollapsed" class="collapsible-body">
                      <div class="editor-list">
                        <article
                          v-for="(worldBookPack, packIndex) in pack.data.worldBookPacks"
                          :key="worldBookPack.id || packIndex"
                          class="editor-item"
                        >
                          <div class="item-toolbar">
                            <div class="item-toolbar-actions">
                              <button
                                type="button"
                                class="tiny-btn"
                                @click="toggleEditorItemCollapsed(worldBookPack)"
                              >
                                <i :class="isEditorItemCollapsed(worldBookPack) ? 'fas fa-chevron-down' : 'fas fa-chevron-up'"></i>
                                <span>{{ isEditorItemCollapsed(worldBookPack) ? '展开' : '收起' }}</span>
                              </button>
                              <span class="item-index">世界书包 {{ packIndex + 1 }} · {{ worldBookPack.name || '未命名世界书' }}</span>
                            </div>
                            <div class="item-toolbar-actions">
                              <button
                                type="button"
                                class="tiny-btn"
                                :disabled="isReadonly"
                                @click="addWorldBookEntry(worldBookPack)"
                              >
                                <i class="fas fa-plus"></i>
                                <span>新增条目</span>
                              </button>
                              <button
                                type="button"
                                class="tiny-btn danger"
                                :disabled="isReadonly"
                                @click="removeWorldBookPack(packIndex)"
                              >
                                <i class="fas fa-trash"></i>
                                <span>删除世界书包</span>
                              </button>
                            </div>
                          </div>

                          <div v-if="!isEditorItemCollapsed(worldBookPack)" class="collapsible-body">
                            <div class="field-grid cols-2">
                              <label class="field-card">
                                <span class="field-label">世界书包名称</span>
                                <input v-model="worldBookPack.name" class="text-input" :readonly="isReadonly" />
                              </label>
                              <label class="field-card">
                                <span class="field-label">世界书包 ID</span>
                                <input v-model="worldBookPack.id" class="text-input" :readonly="isReadonly" />
                              </label>
                            </div>

                            <label class="field-card textarea-card">
                              <span class="field-label">描述</span>
                              <textarea v-model="worldBookPack.description" class="text-area" rows="2" :readonly="isReadonly"></textarea>
                            </label>

                            <div class="editor-list">
                              <article
                                v-for="(entry, entryIndex) in worldBookPack.entries"
                                :key="entry.uid || entryIndex"
                                class="editor-item"
                              >
                                <div class="item-toolbar">
                                  <div class="item-toolbar-actions">
                                    <div
                                      class="status-indicator"
                                      :class="{ active: entry.enabled }"
                                      :title="entry.enabled ? '点击禁用条目' : '点击启用条目'"
                                      @click.stop="entry.enabled = !entry.enabled; markDirty()"
                                    >
                                      <div class="status-dot"></div>
                                    </div>
                                    <button
                                      type="button"
                                      class="tiny-btn"
                                      @click="toggleEditorItemCollapsed(entry)"
                                    >
                                      <i :class="isEditorItemCollapsed(entry) ? 'fas fa-chevron-down' : 'fas fa-chevron-up'"></i>
                                      <span>{{ isEditorItemCollapsed(entry) ? '展开' : '收起' }}</span>
                                    </button>
                                    <input v-model="entry.comment" class="entry-name-input" placeholder="未命名条目" :readonly="isReadonly" />
                                  </div>
                                  <button
                                    type="button"
                                    class="tiny-btn danger"
                                    :disabled="isReadonly"
                                    @click="removeWorldBookEntry(worldBookPack, entryIndex)"
                                  >
                                    <i class="fas fa-trash"></i>
                                    <span>删除</span>
                                  </button>
                                </div>

                                <div v-if="!isEditorItemCollapsed(entry)" class="collapsible-body">
                                  <div class="form-group">
                                    <div class="group-label">主要关键字 (Key)</div>
                                    <textarea
                                      :value="toWorldBookKeywordText(entry.key)"
                                      class="text-area"
                                      placeholder="输入触发词，用换行分隔（留空则为常驻）"
                                      rows="1"
                                      :readonly="isReadonly"
                                      @input="updateWorldBookKeywordList(entry, 'key', $event.target.value)"
                                    ></textarea>
                                  </div>

                                  <div class="logic-section">
                                    <div class="logic-header">
                                      <span>逻辑与高级设置</span>
                                    </div>
                                    <div class="logic-content" style="display:block;">
                                      <div class="field-grid cols-2">
                                        <label class="field-card">
                                          <span class="field-label">逻辑关键字 (且/And)</span>
                                          <textarea :value="toWorldBookKeywordText(entry.keysecondary)" class="text-area" rows="1" :readonly="isReadonly" @input="updateWorldBookKeywordList(entry, 'keysecondary', $event.target.value)"></textarea>
                                        </label>
                                        <label class="field-card">
                                          <span class="field-label">排除关键字 (非/Not)</span>
                                          <textarea :value="toWorldBookKeywordText(entry.exclude_key)" class="text-area" rows="1" :readonly="isReadonly" @input="updateWorldBookKeywordList(entry, 'exclude_key', $event.target.value)"></textarea>
                                        </label>
                                      </div>

                                      <div class="field-grid cols-4">
                                        <label class="field-card">
                                          <span class="field-label">插入顺序 (Order)</span>
                                          <input v-model.number="entry.order" type="number" class="text-input" :readonly="isReadonly" />
                                        </label>
                                        <label class="field-card">
                                          <span class="field-label">位置 (Position)</span>
                                          <select v-model.number="entry.position" class="text-input" :disabled="isReadonly">
                                            <option :value="0">Before Char</option>
                                            <option :value="1">After Char</option>
                                            <option :value="4">@Depth</option>
                                          </select>
                                        </label>
                                        <label class="field-card">
                                          <span class="field-label">深度 (Depth)</span>
                                          <input v-model.number="entry.depth" type="number" class="text-input" :readonly="isReadonly" />
                                        </label>
                                        <label class="field-card">
                                          <span class="field-label">概率 (%)</span>
                                          <input v-model.number="entry.probability" type="number" min="0" max="100" class="text-input" :readonly="isReadonly" />
                                        </label>
                                      </div>

                                      <div class="field-grid cols-2">
                                        <label class="field-card toggle-card" @click.prevent="!isReadonly && (entry.constant = !entry.constant, markDirty())">
                                          <span class="field-label">强制常驻 (Constant)</span>
                                          <div class="switch-btn" :class="{ active: entry.constant, disabled: isReadonly }">
                                            <div class="switch-thumb"></div>
                                          </div>
                                        </label>
                                        <label class="field-card toggle-card" @click.prevent="!isReadonly && (entry.selective = !entry.selective, markDirty())">
                                          <span class="field-label">选择性 (Selective)</span>
                                          <div class="switch-btn" :class="{ active: entry.selective, disabled: isReadonly }">
                                            <div class="switch-thumb"></div>
                                          </div>
                                        </label>
                                      </div>

                                      <div class="field-grid cols-2">
                                        <label class="field-card toggle-card" @click.prevent="!isReadonly && (entry.excludeRecursion = !entry.excludeRecursion, markDirty())">
                                          <span class="field-label">不可递归 (Non-Recursable)</span>
                                          <div class="switch-btn" :class="{ active: entry.excludeRecursion, disabled: isReadonly }">
                                            <div class="switch-thumb"></div>
                                          </div>
                                        </label>
                                        <label class="field-card toggle-card" @click.prevent="!isReadonly && (entry.preventRecursion = !entry.preventRecursion, markDirty())">
                                          <span class="field-label">防止进一步递归 (Prevent Recursion)</span>
                                          <div class="switch-btn" :class="{ active: entry.preventRecursion, disabled: isReadonly }">
                                            <div class="switch-thumb"></div>
                                          </div>
                                        </label>
                                      </div>
                                    </div>
                                  </div>

                                  <label class="field-card textarea-card">
                                    <span class="field-label">内容 (Content)</span>
                                    <textarea v-model="entry.content" class="text-area" rows="6" :readonly="isReadonly"></textarea>
                                  </label>
                                </div>
                              </article>

                              <div v-if="!worldBookPack.entries?.length" class="mini-empty">
                                当前世界书包还没有条目，请点击“新增条目”补充内容。
                              </div>
                            </div>
                          </div>
                        </article>

                        <div v-if="!pack.data.worldBookPacks?.length" class="mini-empty">
                          当前 DLC 尚未配置任何世界书包。若留空，则开始新游戏时继续沿用当前全局已启用的世界书。
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div v-else-if="activeSection === 'preset'" key="preset" class="section-view">
                  <div class="section-head">
                    <div>
                      <h3 class="section-title">酒馆预设</h3>
                      <p class="section-desc">应用 DLC 后会自动切换为这里保存的酒馆预设，并同步接管提示词、生成参数与预设正则。</p>
                    </div>
                    <div class="section-actions">
                      <button type="button" class="section-btn secondary" :disabled="isReadonly" @click="clearDlcPresetPack">
                        <i class="fas fa-rotate-left"></i>
                        <span>清空 DLC 预设</span>
                      </button>
                      <button type="button" class="section-btn" :disabled="isReadonly" @click="importCurrentPresetPack">
                        <i class="fas fa-file-import"></i>
                        <span>导入当前启用酒馆预设</span>
                      </button>
                    </div>
                  </div>

                  <div class="overview-note">
                    <h4>接管规则</h4>
                    <ul>
                      <li>若当前 DLC 配置了酒馆预设，开始新游戏前会自动切换到这套预设。</li>
                      <li>预设中的生成参数会同步写入主 API 高级参数；离开 DLC 或返回开始页后，再恢复到进入 DLC 前的参数快照。</li>
                      <li>读取绑定 DLC 快照的存档时，也会一并恢复这套酒馆预设。</li>
                    </ul>
                  </div>

                  <div v-if="pack.data.presetPack" class="editor-item" style="display: flex; flex-direction: column; gap: 14px;">
                    <div class="field-grid cols-2">
                      <label class="field-card">
                        <span class="field-label">预设名称</span>
                        <input v-model="pack.data.presetPack.name" class="text-input" :readonly="isReadonly" />
                      </label>
                      <label class="field-card">
                        <span class="field-label">预设 ID</span>
                        <input v-model="pack.data.presetPack.id" class="text-input" :readonly="isReadonly" />
                      </label>
                    </div>

                    <div class="field-grid cols-5">
                      <label class="field-card">
                        <span class="field-label">Temperature</span>
                        <input v-model.number="pack.data.presetPack.parameters.temperature" type="number" step="0.1" class="text-input" :readonly="isReadonly" />
                      </label>
                      <label class="field-card">
                        <span class="field-label">Top P</span>
                        <input v-model.number="pack.data.presetPack.parameters.top_p" type="number" step="0.1" class="text-input" :readonly="isReadonly" />
                      </label>
                      <label class="field-card">
                        <span class="field-label">Top K</span>
                        <input v-model.number="pack.data.presetPack.parameters.top_k" type="number" class="text-input" :readonly="isReadonly" />
                      </label>
                      <label class="field-card">
                        <span class="field-label">Max Tokens</span>
                        <input v-model.number="pack.data.presetPack.parameters.max_tokens" type="number" class="text-input" :readonly="isReadonly" />
                      </label>
                      <label class="field-card">
                        <span class="field-label">Max Context</span>
                        <input v-model.number="pack.data.presetPack.parameters.max_context" type="number" class="text-input" :readonly="isReadonly" />
                      </label>
                    </div>

                    <div class="field-grid cols-3">
                      <label class="field-card">
                        <span class="field-label">重复惩罚</span>
                        <input v-model.number="pack.data.presetPack.parameters.repetition_penalty" type="number" step="0.1" class="text-input" :readonly="isReadonly" />
                      </label>
                      <label class="field-card">
                        <span class="field-label">频率惩罚</span>
                        <input v-model.number="pack.data.presetPack.parameters.frequency_penalty" type="number" step="0.1" class="text-input" :readonly="isReadonly" />
                      </label>
                      <label class="field-card">
                        <span class="field-label">存在惩罚</span>
                        <input v-model.number="pack.data.presetPack.parameters.presence_penalty" type="number" step="0.1" class="text-input" :readonly="isReadonly" />
                      </label>
                    </div>

                    <div class="overview-grid">
                      <div class="overview-card">
                        <span class="overview-label">提示词条目</span>
                        <strong>{{ pack.data.presetPack.prompts.length }}</strong>
                      </div>
                      <div class="overview-card">
                        <span class="overview-label">正则脚本</span>
                        <strong>{{ pack.data.presetPack.regex_scripts.length }}</strong>
                      </div>
                      <div class="overview-card">
                        <span class="overview-label">当前温度</span>
                        <strong>{{ pack.data.presetPack.parameters.temperature }}</strong>
                      </div>
                      <div class="overview-card">
                        <span class="overview-label">最大上下文</span>
                        <strong>{{ pack.data.presetPack.parameters.max_context }}</strong>
                      </div>
                    </div>

                    <div class="editor-item" style="display: flex; flex-direction: column; gap: 14px;">
                      <div class="item-toolbar">
                        <div class="item-toolbar-actions">
                          <span class="item-index">酒馆提示词条目</span>
                        </div>
                        <button type="button" class="tiny-btn" :disabled="isReadonly" @click="addDlcPresetPromptItem">
                          <i class="fas fa-plus"></i>
                          <span>新增提示词</span>
                        </button>
                      </div>

                      <div class="editor-list">
                        <article
                          v-for="(promptItem, index) in pack.data.presetPack.prompts"
                          :key="promptItem.identifier || index"
                          class="editor-item"
                        >
                          <div class="item-toolbar">
                            <div class="item-toolbar-actions">
                              <button
                                type="button"
                                class="tiny-btn"
                                @click="toggleEditorItemCollapsed(promptItem)"
                              >
                                <i :class="isEditorItemCollapsed(promptItem) ? 'fas fa-chevron-down' : 'fas fa-chevron-up'"></i>
                                <span>{{ isEditorItemCollapsed(promptItem) ? '展开' : '收起' }}</span>
                              </button>
                              <span class="item-index">提示词 {{ index + 1 }} · {{ promptItem.name || promptItem.identifier || '未命名提示词' }}</span>
                            </div>
                            <button
                              type="button"
                              class="tiny-btn danger"
                              :disabled="isReadonly"
                              @click="removeDlcPresetPromptItem(index)"
                            >
                              <i class="fas fa-trash"></i>
                              <span>删除</span>
                            </button>
                          </div>

                          <div v-if="!isEditorItemCollapsed(promptItem)" class="collapsible-body">
                            <div class="field-grid cols-4">
                              <label class="field-card">
                                <span class="field-label">名称</span>
                                <input v-model="promptItem.name" class="text-input" :readonly="isReadonly" />
                              </label>
                              <label class="field-card">
                                <span class="field-label">Identifier</span>
                                <input v-model="promptItem.identifier" class="text-input" :readonly="isReadonly" />
                              </label>
                              <label class="field-card">
                                <span class="field-label">角色</span>
                                <select v-model="promptItem.role" class="text-input" :disabled="isReadonly">
                                  <option value="system">system</option>
                                  <option value="user">user</option>
                                  <option value="assistant">assistant</option>
                                </select>
                              </label>
                              <label class="field-card toggle-card">
                                <span class="field-label">启用状态</span>
                                <button
                                  type="button"
                                  class="toggle-btn"
                                  :class="{ active: promptItem.enabled !== false }"
                                  :disabled="isReadonly"
                                  @click="promptItem.enabled = promptItem.enabled === false; markDirty()"
                                >
                                  {{ promptItem.enabled !== false ? '已启用' : '已停用' }}
                                </button>
                              </label>
                            </div>

                            <div class="field-grid cols-2">
                              <label class="field-card">
                                <span class="field-label">注入位置</span>
                                <input v-model.number="promptItem.injection_position" type="number" class="text-input" :readonly="isReadonly" />
                              </label>
                              <label class="field-card">
                                <span class="field-label">注入深度</span>
                                <input v-model.number="promptItem.injection_depth" type="number" class="text-input" :readonly="isReadonly" />
                              </label>
                            </div>

                            <label class="field-card textarea-card">
                              <span class="field-label">提示词内容</span>
                              <textarea
                                v-model="promptItem.content"
                                class="text-area"
                                rows="6"
                                :readonly="isReadonly"
                                placeholder="输入该条酒馆提示词内容"
                              ></textarea>
                            </label>
                          </div>
                        </article>

                        <div v-if="!pack.data.presetPack.prompts.length" class="mini-empty">
                          当前预设还没有提示词条目。
                        </div>
                      </div>
                    </div>

                    <div class="editor-item" style="display: flex; flex-direction: column; gap: 14px;">
                      <div class="item-toolbar">
                        <div class="item-toolbar-actions">
                          <span class="item-index">预设正则脚本</span>
                        </div>
                        <button type="button" class="tiny-btn" :disabled="isReadonly" @click="addDlcPresetRegexItem">
                          <i class="fas fa-plus"></i>
                          <span>新增正则</span>
                        </button>
                      </div>

                      <div class="editor-list">
                        <article
                          v-for="(regexItem, index) in pack.data.presetPack.regex_scripts"
                          :key="regexItem.id || index"
                          class="editor-item"
                        >
                          <div class="item-toolbar">
                            <div class="item-toolbar-actions">
                              <button
                                type="button"
                                class="tiny-btn"
                                @click="toggleEditorItemCollapsed(regexItem)"
                              >
                                <i :class="isEditorItemCollapsed(regexItem) ? 'fas fa-chevron-down' : 'fas fa-chevron-up'"></i>
                                <span>{{ isEditorItemCollapsed(regexItem) ? '展开' : '收起' }}</span>
                              </button>
                              <span class="item-index">正则 {{ index + 1 }} · {{ regexItem.scriptName || '未命名正则' }}</span>
                            </div>
                            <button
                              type="button"
                              class="tiny-btn danger"
                              :disabled="isReadonly"
                              @click="removeDlcPresetRegexItem(index)"
                            >
                              <i class="fas fa-trash"></i>
                              <span>删除</span>
                            </button>
                          </div>

                          <div v-if="!isEditorItemCollapsed(regexItem)" class="collapsible-body">
                            <div class="field-grid cols-2">
                              <label class="field-card">
                                <span class="field-label">脚本名称</span>
                                <input v-model="regexItem.scriptName" class="text-input" :readonly="isReadonly" />
                              </label>
                              <label class="field-card">
                                <span class="field-label">位置编号</span>
                                <input
                                  :value="formatDlcPresetRegexPlacement(regexItem.placement)"
                                  class="text-input"
                                  :readonly="isReadonly"
                                  placeholder="例如：1, 2, 3"
                                  @input="updateDlcPresetRegexPlacement(regexItem, $event.target.value)"
                                />
                              </label>
                            </div>

                            <div class="field-grid cols-4">
                              <label class="field-card toggle-card">
                                <span class="field-label">停用状态</span>
                                <button
                                  type="button"
                                  class="toggle-btn"
                                  :class="{ active: regexItem.disabled !== true }"
                                  :disabled="isReadonly"
                                  @click="regexItem.disabled = !(regexItem.disabled === true); markDirty()"
                                >
                                  {{ regexItem.disabled === true ? '已停用' : '已启用' }}
                                </button>
                              </label>
                              <label class="field-card toggle-card">
                                <span class="field-label">Markdown Only</span>
                                <button
                                  type="button"
                                  class="toggle-btn"
                                  :class="{ active: regexItem.markdownOnly === true }"
                                  :disabled="isReadonly"
                                  @click="regexItem.markdownOnly = !(regexItem.markdownOnly === true); markDirty()"
                                >
                                  {{ regexItem.markdownOnly === true ? '已开启' : '已关闭' }}
                                </button>
                              </label>
                              <label class="field-card toggle-card">
                                <span class="field-label">仅 Prompt</span>
                                <button
                                  type="button"
                                  class="toggle-btn"
                                  :class="{ active: regexItem.promptOnly === true }"
                                  :disabled="isReadonly"
                                  @click="regexItem.promptOnly = !(regexItem.promptOnly === true); markDirty()"
                                >
                                  {{ regexItem.promptOnly === true ? '已开启' : '已关闭' }}
                                </button>
                              </label>
                              <label class="field-card toggle-card">
                                <span class="field-label">编辑时运行</span>
                                <button
                                  type="button"
                                  class="toggle-btn"
                                  :class="{ active: regexItem.runOnEdit === true }"
                                  :disabled="isReadonly"
                                  @click="regexItem.runOnEdit = !(regexItem.runOnEdit === true); markDirty()"
                                >
                                  {{ regexItem.runOnEdit === true ? '已开启' : '已关闭' }}
                                </button>
                              </label>
                            </div>

                            <div class="field-grid cols-2">
                              <label class="field-card">
                                <span class="field-label">最小深度</span>
                                <input v-model.number="regexItem.minDepth" type="number" class="text-input" :readonly="isReadonly" />
                              </label>
                              <label class="field-card">
                                <span class="field-label">最大深度</span>
                                <input v-model.number="regexItem.maxDepth" type="number" class="text-input" :readonly="isReadonly" />
                              </label>
                            </div>

                            <label class="field-card textarea-card">
                              <span class="field-label">匹配表达式</span>
                              <textarea
                                v-model="regexItem.findRegex"
                                class="text-area"
                                rows="3"
                                :readonly="isReadonly"
                                placeholder="输入匹配正则"
                              ></textarea>
                            </label>

                            <label class="field-card textarea-card">
                              <span class="field-label">替换内容</span>
                              <textarea
                                v-model="regexItem.replaceString"
                                class="text-area"
                                rows="3"
                                :readonly="isReadonly"
                                placeholder="输入替换文本"
                              ></textarea>
                            </label>
                          </div>
                        </article>

                        <div v-if="!pack.data.presetPack.regex_scripts.length" class="mini-empty">
                          当前预设还没有正则脚本。
                        </div>
                      </div>
                    </div>
                  </div>

                  <div v-else class="mini-empty">
                    当前 DLC 尚未配置酒馆预设。可导入当前已启用的预设，让新游戏直接切换到对应的提示词与生成参数。
                  </div>
                </div>

                <div v-else-if="activeSection === 'prompt'" key="prompt" class="section-view">
                  <div class="section-head">
                    <div>
                      <h3 class="section-title">变量提示词预设</h3>
                      <p class="section-desc">应用 DLC 后会自动切换为这里定义的变量提示词预设，并自动把原版变量路径映射成当前 DLC 的变量别名。</p>
                    </div>
                    <div class="section-actions">
                      <button type="button" class="section-btn secondary" :disabled="isReadonly" @click="resetVariablePromptPreset">
                        <i class="fas fa-rotate-left"></i>
                        <span>恢复原版提示词</span>
                      </button>
                      <button type="button" class="section-btn secondary" :disabled="isReadonly" @click="importCurrentVariablePromptPreset">
                        <i class="fas fa-file-import"></i>
                        <span>导入当前已启用提示词预设</span>
                      </button>
                      <button type="button" class="section-btn" :disabled="isReadonly" @click="addVariablePromptBook">
                        <i class="fas fa-plus"></i>
                        <span>新增提示词条目</span>
                      </button>
                    </div>
                  </div>

                  <div class="editor-item" style="display: flex; flex-direction: column; gap: 14px;">
                    <div class="field-grid cols-2">
                      <label class="field-card">
                        <span class="field-label">预设名称</span>
                        <input v-model="pack.data.variablePromptPreset.name" class="text-input" :readonly="isReadonly" />
                      </label>
                      <label class="field-card">
                        <span class="field-label">预设 ID</span>
                        <input v-model="pack.data.variablePromptPreset.id" class="text-input" :readonly="isReadonly" />
                      </label>
                    </div>

                    <label class="field-card textarea-card">
                      <span class="field-label">预设模板（可选）</span>
                      <textarea
                        v-model="pack.data.variablePromptPreset.promptTemplate"
                        class="text-area"
                        rows="2"
                        :readonly="isReadonly"
                        placeholder="可留空；默认主要通过 worldBooks 条目组织变量提示词。"
                      ></textarea>
                    </label>

                    <div class="overview-note">
                      <h4>可用占位符</h4>
                      <ul>
                        <li><code v-pre>{{STATUS}}</code>：当前变量快照</li>
                        <li><code v-pre>{{GEOGRAPHY}}</code>：当前地理信息</li>
                        <li><code v-pre>{{content3}}</code>：剧情原文</li>
                        <li><code v-pre>{{DLC_VARIABLE_STRUCTURE}}</code>：当前 DLC 变量结构速查</li>
                        <li><code v-pre>{{DLC_VARIABLE_ALIAS_OVERVIEW}}</code>：当前 DLC 别名总览</li>
                      </ul>
                    </div>
                  </div>

                  <div class="editor-list">
                    <article
                      v-for="(book, index) in pack.data.variablePromptPreset.worldBooks"
                      :key="book.id || index"
                      class="editor-item"
                    >
                      <div class="item-toolbar">
                        <div class="item-toolbar-actions">
                          <button
                            type="button"
                            class="tiny-btn"
                            @click="toggleEditorItemCollapsed(book)"
                          >
                            <i :class="isEditorItemCollapsed(book) ? 'fas fa-chevron-down' : 'fas fa-chevron-up'"></i>
                            <span>{{ isEditorItemCollapsed(book) ? '展开' : '收起' }}</span>
                          </button>
                          <span class="item-index">条目 {{ index + 1 }} · {{ book.name || '未命名条目' }}</span>
                        </div>
                        <button
                          type="button"
                          class="tiny-btn danger"
                          :disabled="isReadonly"
                          @click="removeVariablePromptBook(index)"
                        >
                          <i class="fas fa-trash"></i>
                          <span>删除</span>
                        </button>
                      </div>

                      <div v-if="!isEditorItemCollapsed(book)" class="collapsible-body">
                        <div class="field-grid cols-4">
                          <label class="field-card">
                            <span class="field-label">ID</span>
                            <input v-model="book.id" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">名称</span>
                            <input v-model="book.name" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card">
                            <span class="field-label">角色</span>
                            <select v-model="book.role" class="text-input" :disabled="isReadonly">
                              <option value="system">system</option>
                              <option value="user">user</option>
                              <option value="assistant">assistant</option>
                            </select>
                          </label>
                          <label class="field-card">
                            <span class="field-label">触发模式</span>
                            <select v-model="book.triggerMode" class="text-input" :disabled="isReadonly">
                              <option value="blue">蓝灯（常驻）</option>
                              <option value="green">绿灯（关键词）</option>
                            </select>
                          </label>
                        </div>

                        <div class="field-grid cols-2">
                          <label class="field-card">
                            <span class="field-label">触发深度</span>
                            <input v-model.number="book.depth" type="number" min="1" max="20" class="text-input" :readonly="isReadonly" />
                          </label>
                          <label class="field-card toggle-card">
                            <span class="field-label">启用状态</span>
                            <button
                              type="button"
                              class="toggle-btn"
                              :class="{ active: book.enabled }"
                              :disabled="isReadonly"
                              @click="book.enabled = !book.enabled; markDirty()"
                            >
                              {{ book.enabled ? '已启用' : '已停用' }}
                            </button>
                          </label>
                        </div>

                        <label class="field-card textarea-card">
                          <span class="field-label">关键词（每行一个，绿灯模式可用）</span>
                          <textarea
                            :value="formatPromptKeywords(book.keywords)"
                            class="text-area"
                            rows="2"
                            :readonly="isReadonly"
                            placeholder="战斗&#10;升级&#10;突破"
                            @input="updatePromptKeywords(book, $event.target.value)"
                          ></textarea>
                        </label>

                        <label class="field-card textarea-card">
                          <span class="field-label">提示词内容</span>
                          <textarea
                            v-model="book.content"
                            class="text-area"
                            rows="8"
                            :readonly="isReadonly"
                            placeholder="输入该条目的变量提示词内容"
                          ></textarea>
                        </label>
                      </div>
                    </article>

                    <div v-if="!pack.data.variablePromptPreset.worldBooks.length" class="mini-empty">
                      当前 DLC 尚未配置任何变量提示词条目。启用后会回退到默认变量系统提示词。
                    </div>
                  </div>
                </div>

                <div v-else-if="activeSection === 'background'" key="background" class="section-view">
                  <div class="section-head">
                    <div>
                      <h3 class="section-title">背景自定义</h3>
                      <p class="section-desc">自定义开始页面背景图、标题图和游戏内背景图。应用 DLC 后立即生效。</p>
                    </div>
                  </div>

                  <!-- 开始页面 - 电脑端背景 -->
                  <div class="bg-design-block" :class="{ collapsed: bgBlockCollapsed.startDesktop }">
                    <div class="bg-design-header" @click="toggleBgBlock('startDesktop')">
                      <div class="bg-design-title-group">
                        <i class="fas fa-desktop"></i>
                        <div class="bg-design-title-text">
                          <h4 class="bg-design-title">开始页面 · 电脑端背景</h4>
                          <span class="bg-design-status" :class="{ active: pack.data.backgroundDesign?.startScreen?.desktopBg }">
                            {{ pack.data.backgroundDesign?.startScreen?.desktopBg ? '✦ 已配置' : '未配置' }}
                          </span>
                        </div>
                      </div>
                      <i class="fas bg-design-chevron" :class="bgBlockCollapsed.startDesktop ? 'fa-chevron-down' : 'fa-chevron-up'"></i>
                    </div>
                    <div v-if="!bgBlockCollapsed.startDesktop" class="bg-design-body">
                      <p class="bg-design-hint">推荐尺寸 1920×1080，图片需小于 5MB。留空则使用默认背景。</p>
                      <div class="bg-design-preview" :class="{ empty: !pack.data.backgroundDesign?.startScreen?.desktopBg }">
                        <template v-if="pack.data.backgroundDesign?.startScreen?.desktopBg">
                          <div class="bg-design-preview-blur" :style="{ backgroundImage: `url(${pack.data.backgroundDesign.startScreen.desktopBg})` }"></div>
                          <div class="bg-design-preview-image" :style="{ backgroundImage: `url(${pack.data.backgroundDesign.startScreen.desktopBg})` }"></div>
                          <div class="bg-design-preview-overlay"></div>
                          <span class="bg-design-preview-tag">电脑端</span>
                        </template>
                        <div v-else class="bg-design-preview-empty">
                          <i class="fas fa-desktop"></i>
                          <span>未设置电脑端开始页背景</span>
                        </div>
                      </div>
                      <div class="bg-design-actions">
                        <button type="button" class="section-btn" :disabled="isReadonly" @click.stop="triggerBgImagePick('startDesktop')">
                          <i class="fas fa-image"></i>
                          <span>{{ pack.data.backgroundDesign?.startScreen?.desktopBg ? '更换背景' : '上传背景' }}</span>
                        </button>
                        <button type="button" class="section-btn secondary" :disabled="isReadonly || !pack.data.backgroundDesign?.startScreen?.desktopBg" @click.stop="clearBgImage('startDesktop')">
                          <i class="fas fa-eraser"></i>
                          <span>清空</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <!-- 开始页面 - 手机端背景 -->
                  <div class="bg-design-block" :class="{ collapsed: bgBlockCollapsed.startMobile }">
                    <div class="bg-design-header" @click="toggleBgBlock('startMobile')">
                      <div class="bg-design-title-group">
                        <i class="fas fa-mobile-alt"></i>
                        <div class="bg-design-title-text">
                          <h4 class="bg-design-title">开始页面 · 手机端背景</h4>
                          <span class="bg-design-status" :class="{ active: pack.data.backgroundDesign?.startScreen?.mobileBg }">
                            {{ pack.data.backgroundDesign?.startScreen?.mobileBg ? '✦ 已配置' : '未配置 · 共用电脑端' }}
                          </span>
                        </div>
                      </div>
                      <i class="fas bg-design-chevron" :class="bgBlockCollapsed.startMobile ? 'fa-chevron-down' : 'fa-chevron-up'"></i>
                    </div>
                    <div v-if="!bgBlockCollapsed.startMobile" class="bg-design-body">
                      <p class="bg-design-hint">推荐竖版尺寸 1080×1920，图片需小于 5MB。留空则与电脑端共用同一张；若电脑端也为空则使用默认背景。</p>
                      <div class="bg-design-preview mobile-preview" :class="{ empty: !pack.data.backgroundDesign?.startScreen?.mobileBg }">
                        <template v-if="pack.data.backgroundDesign?.startScreen?.mobileBg">
                          <div class="bg-design-preview-blur" :style="{ backgroundImage: `url(${pack.data.backgroundDesign.startScreen.mobileBg})` }"></div>
                          <div class="bg-design-preview-image" :style="{ backgroundImage: `url(${pack.data.backgroundDesign.startScreen.mobileBg})` }"></div>
                          <div class="bg-design-preview-overlay"></div>
                          <span class="bg-design-preview-tag">手机端</span>
                        </template>
                        <div v-else class="bg-design-preview-empty">
                          <i class="fas fa-mobile-alt"></i>
                          <span>未设置 · 将与电脑端共用</span>
                        </div>
                      </div>
                      <div class="bg-design-actions">
                        <button type="button" class="section-btn" :disabled="isReadonly" @click.stop="triggerBgImagePick('startMobile')">
                          <i class="fas fa-image"></i>
                          <span>{{ pack.data.backgroundDesign?.startScreen?.mobileBg ? '更换背景' : '上传背景' }}</span>
                        </button>
                        <button type="button" class="section-btn secondary" :disabled="isReadonly || !pack.data.backgroundDesign?.startScreen?.mobileBg" @click.stop="clearBgImage('startMobile')">
                          <i class="fas fa-eraser"></i>
                          <span>清空</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <!-- 标题图 -->
                  <div class="bg-design-block" :class="{ collapsed: bgBlockCollapsed.titleImage }">
                    <div class="bg-design-header" @click="toggleBgBlock('titleImage')">
                      <div class="bg-design-title-group">
                        <i class="fas fa-heading"></i>
                        <div class="bg-design-title-text">
                          <h4 class="bg-design-title">开始页面 · 标题图</h4>
                          <span class="bg-design-status" :class="{ active: pack.data.backgroundDesign?.startScreen?.titleImage }">
                            {{ pack.data.backgroundDesign?.startScreen?.titleImage ? '✦ 已配置' : '未配置' }}
                          </span>
                        </div>
                      </div>
                      <i class="fas bg-design-chevron" :class="bgBlockCollapsed.titleImage ? 'fa-chevron-down' : 'fa-chevron-up'"></i>
                    </div>
                    <div v-if="!bgBlockCollapsed.titleImage" class="bg-design-body">
                      <p class="bg-design-hint">替换开始页面的「异界转生录」标题 Logo。推荐透明底 PNG，图片需小于 5MB。留空则使用默认标题。</p>
                      <div class="bg-design-preview title-preview" :class="{ empty: !pack.data.backgroundDesign?.startScreen?.titleImage }">
                        <template v-if="pack.data.backgroundDesign?.startScreen?.titleImage">
                          <div class="bg-design-preview-title-img">
                            <img :src="pack.data.backgroundDesign.startScreen.titleImage" alt="自定义标题" />
                          </div>
                          <span class="bg-design-preview-tag">标题图</span>
                        </template>
                        <div v-else class="bg-design-preview-empty">
                          <i class="fas fa-heading"></i>
                          <span>未设置自定义标题图</span>
                        </div>
                      </div>
                      <div class="bg-design-actions">
                        <button type="button" class="section-btn" :disabled="isReadonly" @click.stop="triggerBgImagePick('titleImage')">
                          <i class="fas fa-image"></i>
                          <span>{{ pack.data.backgroundDesign?.startScreen?.titleImage ? '更换标题图' : '上传标题图' }}</span>
                        </button>
                        <button type="button" class="section-btn secondary" :disabled="isReadonly || !pack.data.backgroundDesign?.startScreen?.titleImage" @click.stop="clearBgImage('titleImage')">
                          <i class="fas fa-eraser"></i>
                          <span>清空</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <!-- 游戏内背景 -->
                  <div class="bg-design-block" :class="{ collapsed: bgBlockCollapsed.inGame }">
                    <div class="bg-design-header" @click="toggleBgBlock('inGame')">
                      <div class="bg-design-title-group">
                        <i class="fas fa-gamepad"></i>
                        <div class="bg-design-title-text">
                          <h4 class="bg-design-title">游戏内背景</h4>
                          <span class="bg-design-status" :class="{ active: pack.data.backgroundDesign?.inGame?.backgroundImage }">
                            {{ pack.data.backgroundDesign?.inGame?.backgroundImage ? '✦ 已配置' : '未配置' }}
                          </span>
                        </div>
                      </div>
                      <i class="fas bg-design-chevron" :class="bgBlockCollapsed.inGame ? 'fa-chevron-down' : 'fa-chevron-up'"></i>
                    </div>
                    <div v-if="!bgBlockCollapsed.inGame" class="bg-design-body">
                      <p class="bg-design-hint">自定义游戏主界面（3D 书本场景）的背景图。推荐尺寸 1920×1080，图片需小于 5MB。留空则使用默认随机背景。</p>
                      <div class="bg-design-preview" :class="{ empty: !pack.data.backgroundDesign?.inGame?.backgroundImage }">
                        <template v-if="pack.data.backgroundDesign?.inGame?.backgroundImage">
                          <div class="bg-design-preview-blur" :style="{ backgroundImage: `url(${pack.data.backgroundDesign.inGame.backgroundImage})` }"></div>
                          <div class="bg-design-preview-image" :style="{ backgroundImage: `url(${pack.data.backgroundDesign.inGame.backgroundImage})` }"></div>
                          <div class="bg-design-preview-overlay"></div>
                          <span class="bg-design-preview-tag">游戏内</span>
                        </template>
                        <div v-else class="bg-design-preview-empty">
                          <i class="fas fa-gamepad"></i>
                          <span>未设置游戏内背景</span>
                        </div>
                      </div>
                      <div class="bg-design-actions">
                        <button type="button" class="section-btn" :disabled="isReadonly" @click.stop="triggerBgImagePick('inGame')">
                          <i class="fas fa-image"></i>
                          <span>{{ pack.data.backgroundDesign?.inGame?.backgroundImage ? '更换背景' : '上传背景' }}</span>
                        </button>
                        <button type="button" class="section-btn secondary" :disabled="isReadonly || !pack.data.backgroundDesign?.inGame?.backgroundImage" @click.stop="clearBgImage('inGame')">
                          <i class="fas fa-eraser"></i>
                          <span>清空</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <!-- 隐藏文件输入 -->
                  <input
                    ref="bgImageInputRef"
                    type="file"
                    accept="image/*"
                    style="display: none"
                    @change="handleBgImageChange"
                  />
                </div>

                <div v-else key="overview" class="section-view">
                  <div class="section-head">
                    <div>
                      <h3 class="section-title">总览与应用</h3>
                      <p class="section-desc">确认当前 DLC 的章节资源后，可直接保存并应用为新游戏入口。</p>
                    </div>
                  </div>

                  <div class="overview-grid">
                    <div class="overview-card">
                      <span class="overview-label">当前标题</span>
                      <strong>{{ pack.title || pack.name }}</strong>
                    </div>
                    <div class="overview-card">
                      <span class="overview-label">难度模式</span>
                      <strong>{{ pack.data.difficulties.length }}</strong>
                    </div>
                    <div class="overview-card">
                      <span class="overview-label">时代数量</span>
                      <strong>{{ pack.data.eras.length }}</strong>
                    </div>
                    <div class="overview-card">
                      <span class="overview-label">种族数量</span>
                      <strong>{{ pack.data.races.length }}</strong>
                    </div>
                    <div class="overview-card">
                      <span class="overview-label">天赋数量</span>
                      <strong>{{ pack.data.talents.length }}</strong>
                    </div>
                    <div class="overview-card">
                      <span class="overview-label">地图状态</span>
                      <strong>{{ mapSummary.ready ? '已配置' : '未导入' }}</strong>
                    </div>
                    <div class="overview-card">
                      <span class="overview-label">变量条目</span>
                      <strong>{{ pack.data.variableDesign?.entries?.length || 0 }}</strong>
                    </div>
                    <div class="overview-card">
                      <span class="overview-label">提示词条目</span>
                      <strong>{{ pack.data.variablePromptPreset?.worldBooks?.length || 0 }}</strong>
                    </div>
                    <div class="overview-card">
                      <span class="overview-label">背景自定义</span>
                      <strong>{{ bgDesignSummary }}</strong>
                    </div>
                  </div>

                  <div class="overview-note">
                    <h4>接管开始新游戏后的规则</h4>
                    <ul>
                      <li>一旦应用，点击"开始新游戏"将优先读取本 DLC 的难度数据。</li>
                      <li>时代、种族、天赋、地图会同步到运行期专用资源包，不污染你的常规默认包。</li>
                      <li>变量结构别名与 DLC 专属变量提示词也会随新档一起写入运行配置。</li>
                      <li>背景自定义会立即覆盖开始页面背景、标题图和游戏内背景（留空则使用默认）。</li>
                      <li>如果某一类资源为空，则回退到原版默认资源。</li>
                    </ul>
                  </div>

                  <div class="overview-actions">
                    <button type="button" class="header-btn" :disabled="isReadonly || isSaving" @click="handleSave">
                      <i class="fas fa-save"></i>
                      <span>先保存</span>
                    </button>
                    <button type="button" class="header-btn primary" :disabled="isApplying" @click="handleApply">
                      <i class="fas fa-bolt"></i>
                      <span>保存并应用到开始新游戏</span>
                    </button>
                  </div>
                </div>
              </Transition>
            </div>
          </section>
        </div>
      </div>
    </div>

    <!-- AI 生成弹窗 -->
    <DlcAiGeneratorModal
      :visible="showAiGenerator"
      :dlc-id="dlcId"
      @close="showAiGenerator = false"
      @generated="handleAiGenerated"
    />

    <!-- AI 自改弹窗 -->
    <DlcAiReviewModal
      :visible="showAiReview"
      :dlc-id="dlcId"
      @close="showAiReview = false"
      @updated="handleAiUpdated"
    />
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import { useDialog } from '../composables/useDialog'
import { useVariableSystem } from '../composables/useVariableSystem'
import {
  createDefaultDlcVariableDesign,
  createDefaultDlcVariablePromptPreset,
  createEmptyDlcPromptBook,
  groupDlcVariableEntriesBySection,
  normalizeDlcVariableDesign,
  normalizeDlcVariablePromptPreset
} from '../utils/dlc-variable-design'
import startBg from '../assets/start_bg.jpg'
import DlcAiGeneratorModal from './DlcAiGeneratorModal.vue'
import DlcAiReviewModal from './DlcAiReviewModal.vue'

const props = defineProps({
  dlcId: {
    type: String,
    required: true
  }
})

const emit = defineEmits(['back', 'open-era-manager', 'open-race-manager', 'open-talent-manager', 'open-map-manager'])

const store = useAppStore()
const dialog = useDialog()
const variableSystem = useVariableSystem()

const sections = [
  { id: 'difficulty', label: '难度', desc: '点数与倍率', icon: 'fas fa-sliders-h' },
  { id: 'era', label: '时代', desc: '世界年代', icon: 'fas fa-hourglass-half' },
  { id: 'race', label: '种族', desc: '角色出身', icon: 'fas fa-dragon' },
  { id: 'talent', label: '天赋', desc: '开局天赋池', icon: 'fas fa-sparkles' },
  { id: 'map', label: '地图', desc: '出生地地图', icon: 'fas fa-map-marked-alt' },
  { id: 'variable', label: '变量', desc: '结构与别名', icon: 'fas fa-code-branch' },
  { id: 'worldbook', label: '世界书', desc: '临时启用包', icon: 'fas fa-book-open' },
  { id: 'preset', label: '预设', desc: '酒馆预设', icon: 'fas fa-sliders-h' },
  { id: 'prompt', label: '提示词', desc: '变量预设', icon: 'fas fa-scroll' },
  { id: 'background', label: '背景', desc: '自定义背景与标题', icon: 'fas fa-palette' },
  { id: 'overview', label: '总览', desc: '保存与应用', icon: 'fas fa-check-double' }
]

const statKeys = ['力量', '敏捷', '体质', '智力', '魅力', '法力']
const rarityOptions = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic']

const activeSection = ref('difficulty')
const pack = ref(null)
const isLoading = ref(false)
const isSaving = ref(false)
const isApplying = ref(false)
const isDirty = ref(false)
const coverImageInputRef = ref(null)
const showAiGenerator = ref(false)
const showAiReview = ref(false)

const isReadonly = computed(() => pack.value?.editable === false)
const isCurrentActive = computed(() => String(store.activeDlcId || '') === String(pack.value?.id || ''))

const resourceSummary = computed(() => {
  const safePack = pack.value
  if (!safePack) return '未加载'
  return [
    `难度 ${safePack.data?.difficulties?.length || 0}`,
    `时代 ${safePack.data?.eras?.length || 0}`,
    `种族 ${safePack.data?.races?.length || 0}`,
    `天赋 ${safePack.data?.talents?.length || 0}`,
    `世界书 ${safePack.data?.worldBookPacks?.length || 0}`,
    `预设 ${safePack.data?.presetPack ? 1 : 0}`,
    `变量 ${safePack.data?.variableDesign?.entries?.length || 0}`,
    `提示词 ${safePack.data?.variablePromptPreset?.worldBooks?.length || 0}`
  ].join(' / ')
})

const bgDesignSummary = computed(() => {
  const bg = pack.value?.data?.backgroundDesign
  if (!bg) return '未配置'
  const items = []
  if (bg.startScreen?.desktopBg) items.push('电脑背景')
  if (bg.startScreen?.mobileBg) items.push('手机背景')
  if (bg.startScreen?.titleImage) items.push('标题图')
  if (bg.inGame?.backgroundImage) items.push('游戏内背景')
  return items.length ? items.join(' + ') : '未配置'
})

const worldBookPackSummary = computed(() => {
  const packs = Array.isArray(pack.value?.data?.worldBookPacks) ? pack.value.data.worldBookPacks : []
  const entries = packs.reduce((count, item) => count + (Array.isArray(item?.entries) ? item.entries.length : 0), 0)
  return {
    packs: packs.length,
    entries
  }
})

const variableDesignGroups = computed(() => {
  const entries = Array.isArray(pack.value?.data?.variableDesign?.entries)
    ? pack.value.data.variableDesign.entries
    : []

  const groups = []
  const groupMap = new Map()

  entries.forEach((entry) => {
    const groupKey = entry?.section || 'custom'
    if (!groupMap.has(groupKey)) {
      const group = {
        key: groupKey,
        label: entry?.sectionLabel || '未分类',
        entries: []
      }
      groupMap.set(groupKey, group)
      groups.push(group)
    }
    groupMap.get(groupKey).entries.push(entry)
  })

  return groups
})

const eraTypePresetOptions = [
  { value: 'low-magic', label: '低魔期', typeName: '低魔期' },
  { value: 'mid-magic', label: '中魔期', typeName: '中魔期' },
  { value: 'high-magic', label: '高魔期', typeName: '高魔期' },
  { value: 'other', label: '其它', typeName: '其它' },
  { value: 'custom', label: '自定义', typeName: '自定义' }
]

const eraDisplayPositionOptions = [
  { value: 'top', label: '上' },
  { value: 'middle', label: '中' },
  { value: 'bottom', label: '下' }
]

const variableGroupCollapseState = ref({})
const variablePromptEditorCollapsed = ref(true)
const worldBookEditorCollapsed = ref(true)

function isEditorItemCollapsed(item) {
  return item?._collapsed !== false
}

function toggleEditorItemCollapsed(item) {
  if (!item) return
  item._collapsed = !isEditorItemCollapsed(item)
}

function isVariableGroupCollapsed(groupKey) {
  return variableGroupCollapseState.value[groupKey] !== false
}

function toggleVariableGroupCollapsed(groupKey) {
  variableGroupCollapseState.value = {
    ...variableGroupCollapseState.value,
    [groupKey]: !isVariableGroupCollapsed(groupKey)
  }
}

function resetVariableGroupCollapseState() {
  const nextState = {}
  groupDlcVariableEntriesBySection(pack.value?.data?.variableDesign).forEach(group => {
    nextState[group.key] = true
  })
  variableGroupCollapseState.value = nextState
}

function getEraTypePresetFromValue(value = '') {
  const raw = String(value || '').trim()
  return ['low-magic', 'mid-magic', 'high-magic', 'other'].includes(raw) ? raw : 'custom'
}

function normalizeEraDisplayPosition(value = 'middle') {
  const raw = String(value || '').trim()
  return ['top', 'middle', 'bottom'].includes(raw) ? raw : 'middle'
}

function syncEraDraft(era) {
  if (!era || typeof era !== 'object') return
  const preset = getEraTypePresetFromValue(era.typePreset || era.type)
  era.typePreset = preset

  if (preset === 'custom') {
    era.customType = String(era.customType || era.type || '').trim()
    era.type = era.customType || 'custom-era'
    if (!String(era.typeName || '').trim()) {
      era.typeName = '自定义'
    }
  } else {
    era.type = preset
    const matched = eraTypePresetOptions.find(option => option.value === preset)
    if (!String(era.typeName || '').trim()) {
      era.typeName = matched?.typeName || ''
    }
  }

  era.displayPosition = normalizeEraDisplayPosition(era.displayPosition)
}

function getEraTypeSummary(era = {}) {
  const preset = getEraTypePresetFromValue(era.typePreset || era.type)
  if (preset === 'custom') {
    return String(era.customType || era.typeName || era.type || '自定义').trim() || '自定义'
  }
  return eraTypePresetOptions.find(option => option.value === preset)?.label || '未设定'
}

function getEraPositionSummary(era = {}) {
  const matched = eraDisplayPositionOptions.find(option => option.value === normalizeEraDisplayPosition(era.displayPosition))
  return matched?.label || '中'
}

function createDefaultVariablePromptPresetDraft() {
  const basePreset = Array.isArray(variableSystem.DEFAULT_PRESET_DATA)
    ? cloneDeep(variableSystem.DEFAULT_PRESET_DATA[0], null)
    : null
  return createDefaultDlcVariablePromptPreset(basePreset)
}

function normalizeDlcEditorWorldBookKeys(value) {
  if (Array.isArray(value)) {
    return value.map(item => String(item ?? '').trim()).filter(Boolean)
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n|[,，|｜]/)
      .map(item => item.trim())
      .filter(Boolean)
  }
  return []
}

function resolveDlcEditorWorldBookKeyAliases(...values) {
  for (const value of values) {
    const normalized = normalizeDlcEditorWorldBookKeys(value)
    if (normalized.length > 0) return normalized
  }
  return []
}

function createEmptyWorldBookEntry() {
  return {
    uid: `entry_${Date.now().toString(36)}`,
    comment: '新世界书条目',
    content: '',
    key: [],
    keysecondary: [],
    exclude_key: [],
    constant: false,
    selective: false,
    order: 100,
    position: 0,
    depth: 4,
    probability: 100,
    enabled: true,
    excludeRecursion: false,
    preventRecursion: false,
    _collapsed: true
  }
}

function createEmptyWorldBookPack() {
  return {
    id: `dlc_worldbook_${Date.now().toString(36)}`,
    name: '新世界书',
    description: '',
    entries: []
  }
}

function toWorldBookKeywordText(value = []) {
  return Array.isArray(value) ? value.join('\n') : ''
}

function updateWorldBookKeywordList(entry, field, value) {
  if (!entry || !field) return
  entry[field] = String(value || '')
    .split(/\r?\n|[,，|｜]/)
    .map(item => item.trim())
    .filter(Boolean)
  markDirty()
}

function addWorldBookPack() {
  if (isReadonly.value) return
  if (!Array.isArray(pack.value?.data?.worldBookPacks)) {
    pack.value.data.worldBookPacks = []
  }
  pack.value.data.worldBookPacks.push(createEmptyWorldBookPack())
  markDirty()
}

function removeWorldBookPack(index) {
  if (isReadonly.value) return
  pack.value.data.worldBookPacks.splice(index, 1)
  markDirty()
}

function addWorldBookEntry(worldBookPack) {
  if (isReadonly.value || !worldBookPack) return
  if (!Array.isArray(worldBookPack.entries)) {
    worldBookPack.entries = []
  }
  worldBookPack.entries.push(createEmptyWorldBookEntry())
  markDirty()
}

function removeWorldBookEntry(worldBookPack, entryIndex) {
  if (isReadonly.value || !worldBookPack || !Array.isArray(worldBookPack.entries)) return
  worldBookPack.entries.splice(entryIndex, 1)
  markDirty()
}

async function importCurrentVariablePromptPreset() {
  if (isReadonly.value) return

  const variableConfig = store.config?.variableSystem || {}
  const presets = Array.isArray(variableConfig.presets) ? variableConfig.presets : []
  const activePresetId = String(variableConfig.activePresetId || '').trim()
  const currentPreset = presets.find(item => String(item?.id || '').trim() === activePresetId) || presets[0] || null

  if (!currentPreset) {
    await dialog.alert('当前没有可导入的变量提示词预设，请先在变量系统设置中启用目标预设。', '导入失败')
    return
  }

  const importedPreset = cloneDeep(currentPreset, {}) || {}
  const importedId = String(importedPreset.id || '').trim()
  const importedName = String(importedPreset.name || '').trim()

  pack.value.data.variablePromptPreset = normalizeDlcVariablePromptPreset(
    {
      ...importedPreset,
      id: importedId ? (importedId.startsWith('dlc_') ? importedId : `dlc_${importedId}`) : `dlc_variable_preset_${Date.now().toString(36)}`,
      name: importedName ? (importedName.startsWith('DLC · ') ? importedName : `DLC · ${importedName}`) : 'DLC 变量提示词'
    },
    createDefaultVariablePromptPresetDraft()
  )
  markDirty()
}

async function importCurrentWorldBookPacks() {
  if (isReadonly.value) return
  const currentIds = await store.getCurrentWorldInfoPackIds()
  const importedPacks = (await Promise.all((currentIds || []).map(id => store.getWorldInfoPack(id)))).filter(Boolean)
  if (!importedPacks.length) {
    await dialog.alert('当前没有可导入的已启用世界书包，请先在世界书设置中启用目标世界书。', '导入失败')
    return
  }
  pack.value.data.worldBookPacks = importedPacks.map(item => ({
    id: String(item.id || `dlc_worldbook_${Date.now().toString(36)}`).trim(),
    name: String(item.name || '导入世界书').trim(),
    description: String(item.description || '').trim(),
    entries: Array.isArray(item.entries)
      ? item.entries.map(entry => ({
          uid: String(entry.uid || entry.id || `entry_${Date.now().toString(36)}`).trim(),
          comment: String(entry.comment || '').trim() || '未命名条目',
          content: String(entry.content ?? ''),
          key: resolveDlcEditorWorldBookKeyAliases(entry.key, entry.keys, entry.keywords, entry.keysStr),
          keysecondary: resolveDlcEditorWorldBookKeyAliases(entry.keysecondary, entry.secondary_keys, entry.secondaryKeys, entry.secondaryKeysStr),
          exclude_key: resolveDlcEditorWorldBookKeyAliases(entry.exclude_key, entry.excludeKeys, entry.exclude_keys, entry.excludeKeysStr),
          // 修复：严格按用户填写的 constant 字段保存，不再"无关键词+有内容就强制常驻"。
          // 旧逻辑会把"关键词模式但暂时没填关键词"的条目错误地转为常驻，
          // 导致世界书在使用时所有这类条目都被无条件全部注入，看起来跟常驻模式一样。
          constant: entry.constant === true,
          selective: entry.selective === true,
          order: Number(entry.order || 100) || 100,
          position: Number(entry.position || 0) || 0,
          depth: Number(entry.depth || 4) || 4,
          probability: Number(entry.probability || 100) || 100,
          enabled: entry.enabled !== false && entry.disable !== true,
          excludeRecursion: entry.excludeRecursion === true,
          preventRecursion: entry.preventRecursion === true,
          _collapsed: true
        }))
      : []
  }))
  markDirty()
}

function getVariableInitialValuePlaceholder(entry) {
  if (entry?.initialValueType === 'number') {
    const numericValue = Number(entry?.initialValue)
    return `例如：${Number.isFinite(numericValue) ? Math.trunc(numericValue) : 0}`
  }
  const fallbackText = String(entry?.initialValue ?? '').trim()
  return fallbackText ? `例如：${fallbackText}` : '例如：练气一层'
}

function normalizeVariableDesignDraft() {
  if (!pack.value?.data) return
  pack.value.data.variableDesign = normalizeDlcVariableDesign(pack.value.data.variableDesign)
  markDirty()
}

function normalizeVariablePromptPresetDraft() {
  if (!pack.value?.data) return
  pack.value.data.variablePromptPreset = normalizeDlcVariablePromptPreset(
    pack.value.data.variablePromptPreset,
    createDefaultVariablePromptPresetDraft()
  )
  markDirty()
}

function formatPromptKeywords(value = []) {
  return Array.isArray(value) ? value.join('\n') : ''
}

function updatePromptKeywords(book, value) {
  if (!book) return
  book.keywords = String(value || '')
    .split(/\r?\n/)
    .map(item => item.trim())
    .filter(Boolean)
  markDirty()
}

async function resetVariableDesign() {
  if (isReadonly.value) return
  const confirmed = await dialog.confirm('确定要把当前 DLC 的变量结构恢复为原版模板吗？')
  if (!confirmed) return
  pack.value.data.variableDesign = createDefaultDlcVariableDesign()
  resetVariableGroupCollapseState()
  markDirty()
}

async function resetVariablePromptPreset() {
  if (isReadonly.value) return
  const confirmed = await dialog.confirm('确定要把当前 DLC 的变量提示词恢复为原版默认预设吗？')
  if (!confirmed) return
  pack.value.data.variablePromptPreset = createDefaultVariablePromptPresetDraft()
  markDirty()
}

function addVariablePromptBook() {
  if (isReadonly.value) return
  if (!pack.value?.data?.variablePromptPreset) {
    pack.value.data.variablePromptPreset = createDefaultVariablePromptPresetDraft()
  }
  pack.value.data.variablePromptPreset.worldBooks.push(createEmptyDlcPromptBook())
  markDirty()
}

function removeVariablePromptBook(index) {
  if (isReadonly.value) return
  pack.value.data.variablePromptPreset.worldBooks.splice(index, 1)
  markDirty()
}

const mapSummary = computed(() => {
  const mapData = pack.value?.data?.mapPack?.mapData
  if (!mapData || typeof mapData !== 'object') {
    return { ready: false, mainRegions: 0, subRegions: 0, pois: 0 }
  }
  const mainRegions = Array.isArray(mapData.main_regions) ? mapData.main_regions.length : 0
  let subRegions = 0
  let pois = 0
  ;(mapData.main_regions || []).forEach(region => {
    const children = Array.isArray(region?.sub_regions) ? region.sub_regions : []
    subRegions += children.length
    children.forEach(child => {
      pois += Array.isArray(child?.pois) ? child.pois.length : 0
    })
    pois += Array.isArray(region?.pois) ? region.pois.length : 0
  })
  return {
    ready: true,
    mainRegions,
    subRegions,
    pois
  }
})

function cloneDeep(value, fallback = null) {
  try {
    return JSON.parse(JSON.stringify(value))
  } catch (error) {
    console.warn('深拷贝失败，将回退默认值:', error)
    return fallback
  }
}

function markDirty() {
  if (isReadonly.value) return
  isDirty.value = true
}

function triggerCoverImagePick() {
  if (isReadonly.value) return
  coverImageInputRef.value?.click()
}

async function handleCoverImageChange(event) {
  const file = event?.target?.files?.[0]
  if (!file) return

  try {
    if (!String(file.type || '').startsWith('image/')) {
      await dialog.alert('请选择图片文件。', '上传失败')
      return
    }

    if (Number(file.size || 0) > 5 * 1024 * 1024) {
      await dialog.alert('封面背景图片需小于 5MB。', '图片过大')
      return
    }

    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result || ''))
      reader.onerror = () => reject(new Error('读取图片失败'))
      reader.readAsDataURL(file)
    })

    if (!pack.value?.cover) {
      pack.value.cover = {}
    }
    pack.value.cover.image = dataUrl
    markDirty()
  } catch (error) {
    console.error('读取封面背景图片失败:', error)
    await dialog.alert(error?.message || '读取图片失败，请稍后再试。', '上传失败')
  } finally {
    if (event?.target) {
      event.target.value = ''
    }
  }
}

function clearCoverImage() {
  if (isReadonly.value || !pack.value?.cover?.image) return
  pack.value.cover.image = ''
  markDirty()
}

// --- 背景自定义图片上传 ---
const bgImageInputRef = ref(null)
const currentBgPickTarget = ref('')
const bgBlockCollapsed = ref({
  startDesktop: true,
  startMobile: true,
  titleImage: true,
  inGame: true
})

function toggleBgBlock(key) {
  bgBlockCollapsed.value[key] = !bgBlockCollapsed.value[key]
}

function triggerBgImagePick(target) {
  if (isReadonly.value) return
  currentBgPickTarget.value = target
  bgImageInputRef.value?.click()
}

async function handleBgImageChange(event) {
  const file = event?.target?.files?.[0]
  if (!file) return

  try {
    if (!String(file.type || '').startsWith('image/')) {
      await dialog.alert('请选择图片文件。', '上传失败')
      return
    }
    if (Number(file.size || 0) > 5 * 1024 * 1024) {
      await dialog.alert('背景图片需小于 5MB。', '图片过大')
      return
    }

    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result || ''))
      reader.onerror = () => reject(new Error('读取图片失败'))
      reader.readAsDataURL(file)
    })

    ensureBackgroundDesign()
    const target = currentBgPickTarget.value
    if (target === 'startDesktop') {
      pack.value.data.backgroundDesign.startScreen.desktopBg = dataUrl
    } else if (target === 'startMobile') {
      pack.value.data.backgroundDesign.startScreen.mobileBg = dataUrl
    } else if (target === 'titleImage') {
      pack.value.data.backgroundDesign.startScreen.titleImage = dataUrl
    } else if (target === 'inGame') {
      pack.value.data.backgroundDesign.inGame.backgroundImage = dataUrl
    }
    markDirty()
  } catch (error) {
    console.error('读取背景图片失败:', error)
    await dialog.alert(error?.message || '读取图片失败，请稍后再试。', '上传失败')
  } finally {
    if (event?.target) {
      event.target.value = ''
    }
    currentBgPickTarget.value = ''
  }
}

function clearBgImage(target) {
  if (isReadonly.value) return
  ensureBackgroundDesign()
  if (target === 'startDesktop') {
    pack.value.data.backgroundDesign.startScreen.desktopBg = ''
  } else if (target === 'startMobile') {
    pack.value.data.backgroundDesign.startScreen.mobileBg = ''
  } else if (target === 'titleImage') {
    pack.value.data.backgroundDesign.startScreen.titleImage = ''
  } else if (target === 'inGame') {
    pack.value.data.backgroundDesign.inGame.backgroundImage = ''
  }
  markDirty()
}

function ensureBackgroundDesign() {
  if (!pack.value?.data) return
  if (!pack.value.data.backgroundDesign || typeof pack.value.data.backgroundDesign !== 'object') {
    pack.value.data.backgroundDesign = {
      startScreen: { desktopBg: '', mobileBg: '', titleImage: '' },
      inGame: { backgroundImage: '' }
    }
  }
  if (!pack.value.data.backgroundDesign.startScreen || typeof pack.value.data.backgroundDesign.startScreen !== 'object') {
    pack.value.data.backgroundDesign.startScreen = { desktopBg: '', mobileBg: '', titleImage: '' }
  }
  if (!pack.value.data.backgroundDesign.inGame || typeof pack.value.data.backgroundDesign.inGame !== 'object') {
    pack.value.data.backgroundDesign.inGame = { backgroundImage: '' }
  }
}


function createNumberRecord(source = {}) {
  return statKeys.reduce((accumulator, key) => {
    accumulator[key] = Number(source?.[key] || 0) || 0
    return accumulator
  }, {})
}

function traitLinesToText(traits = []) {
  if (!Array.isArray(traits)) return ''
  return traits.map(item => {
    if (typeof item === 'string') return item
    if (item && typeof item === 'object') {
      return item.type ? `${item.name || ''}|${item.type}` : String(item.name || '')
    }
    return ''
  }).filter(Boolean).join('\n')
}

function parseSimpleLines(text = '') {
  return String(text || '')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
}

function parseRaceTraits(text = '') {
  return parseSimpleLines(text).map(line => {
    const [namePart, typePart] = line.split('|')
    const name = String(namePart || '').trim()
    const type = String(typePart || 'buff').trim() || 'buff'
    return { name, type }
  }).filter(item => item.name)
}

function toEditorEra(item = {}) {
  const rawType = String(item.type || 'mid-magic').trim() || 'mid-magic'
  const typePreset = getEraTypePresetFromValue(rawType)

  return {
    id: item.id || `era_${Date.now().toString(36)}`,
    name: item.name || '',
    nameEn: item.nameEn || '',
    icon: item.icon || 'fas fa-clock',
    type: rawType,
    typePreset,
    customType: typePreset === 'custom' ? rawType : '',
    typeName: item.typeName || '',
    displayPosition: normalizeEraDisplayPosition(item.displayPosition || item.position || 'middle'),
    brief: item.brief || '',
    description: item.description || '',
    effect: item.effect || '',
    traitsText: traitLinesToText(item.traits || []),
    _collapsed: item._collapsed === false ? false : true
  }
}

function toEditorRace(item = {}) {
  return {
    id: item.id || `race_${Date.now().toString(36)}`,
    name: item.name || '',
    nameEn: item.nameEn || '',
    icon: item.icon || 'fas fa-user',
    cost: Number(item.cost || 0) || 0,
    description: item.description || '',
    effect: item.effect || '',
    traitsText: traitLinesToText(item.traits || []),
    statBonuses: createNumberRecord(item.statBonuses),
    expMultiplier: Number(item.expMultiplier || 100) || 100,
    baseHp: Number(item.baseHp || 60) || 60,
    baseMp: Number(item.baseMp || 20) || 20,
    coverIcon: item.coverIcon || ''
  }
}

function toEditorTalent(item = {}) {
  return {
    id: item.id || `talent_${Date.now().toString(36)}`,
    name: item.name || '',
    rarity: item.rarity || 'common',
    icon: item.icon || 'fas fa-star',
    effect: item.effect || '',
    description: item.description || '',
    statBonuses: createNumberRecord(item.statBonuses)
  }
}

function toEditorPack(sourcePack) {
  const safeSource = sourcePack || store.createDlcPackDraft('未命名DLC')
  return {
    ...cloneDeep(safeSource, safeSource),
    cover: {
      theme: safeSource.cover?.theme || 'book',
      tilt: Number(safeSource.cover?.tilt || -8) || -8,
      accent: safeSource.cover?.accent || '#d4a853',
      emblem: safeSource.cover?.emblem || 'fas fa-book',
      image: safeSource.cover?.image || '',
      embossText: safeSource.cover?.embossText || safeSource.title || safeSource.name || ''
    },
    data: {
      difficulties: Array.isArray(safeSource.data?.difficulties)
        ? safeSource.data.difficulties.map(item => ({
          id: item.id || `difficulty_${Date.now().toString(36)}`,
          name: item.name || '',
          description: item.description || '',
          points: Number(item.points || 0) || 0,
          expMultiplier: Number(item.expMultiplier || 1) || 1,
          order: Number(item.order || 0) || 0,
          isDefault: item.isDefault === true
        }))
        : [],
      eras: Array.isArray(safeSource.data?.eras) ? safeSource.data.eras.map(toEditorEra) : [],
      races: Array.isArray(safeSource.data?.races) ? safeSource.data.races.map(toEditorRace) : [],
      talents: Array.isArray(safeSource.data?.talents) ? safeSource.data.talents.map(toEditorTalent) : [],
      mapPack: {
        id: safeSource.data?.mapPack?.id || 'default_map_pack',
        name: safeSource.data?.mapPack?.name || '异界转生录大世界地图',
        description: safeSource.data?.mapPack?.description || '',
        mapData: cloneDeep(safeSource.data?.mapPack?.mapData, null)
      },
      worldBookPacks: Array.isArray(safeSource.data?.worldBookPacks)
        ? safeSource.data.worldBookPacks.map(item => ({
            id: item?.id || `dlc_worldbook_${Date.now().toString(36)}`,
            name: item?.name || '未命名世界书',
            description: item?.description || '',
            entries: Array.isArray(item?.entries)
              ? item.entries.map(entry => ({
                  uid: entry?.uid || entry?.id || `entry_${Date.now().toString(36)}`,
                  comment: entry?.comment || '未命名条目',
                  content: entry?.content ?? '',
                  key: resolveDlcEditorWorldBookKeyAliases(entry?.key, entry?.keys, entry?.keywords, entry?.keysStr),
                  keysecondary: resolveDlcEditorWorldBookKeyAliases(entry?.keysecondary, entry?.secondary_keys, entry?.secondaryKeys, entry?.secondaryKeysStr),
                  exclude_key: resolveDlcEditorWorldBookKeyAliases(entry?.exclude_key, entry?.excludeKeys, entry?.exclude_keys, entry?.excludeKeysStr),
                  // 修复：严格按用户填写的 constant 字段保存，不再"无关键词+有内容就强制常驻"。
                  // 旧逻辑会让加载已有 DLC 包时把关键词条目集体错误识别为常驻。
                  constant: entry?.constant === true,
                  selective: entry?.selective === true,
                  order: Number(entry?.order || 100) || 100,
                  position: Number(entry?.position || 0) || 0,
                  depth: Number(entry?.depth || 4) || 4,
                  probability: Number(entry?.probability || 100) || 100,
                  enabled: entry?.enabled !== false,
                  excludeRecursion: entry?.excludeRecursion === true,
                  preventRecursion: entry?.preventRecursion === true,
                  _collapsed: entry?._collapsed === false ? false : true
                }))
              : []
          }))
        : [],
      presetPack: normalizeDlcPresetPackDraft(safeSource.data?.presetPack),
      variableDesign: normalizeDlcVariableDesign(safeSource.data?.variableDesign),
      variablePromptPreset: normalizeDlcVariablePromptPreset(
        safeSource.data?.variablePromptPreset,
        createDefaultVariablePromptPresetDraft()
      ),
      backgroundDesign: {
        startScreen: {
          desktopBg: String(safeSource.data?.backgroundDesign?.startScreen?.desktopBg || '').trim(),
          mobileBg: String(safeSource.data?.backgroundDesign?.startScreen?.mobileBg || '').trim(),
          titleImage: String(safeSource.data?.backgroundDesign?.startScreen?.titleImage || '').trim()
        },
        inGame: {
          backgroundImage: String(safeSource.data?.backgroundDesign?.inGame?.backgroundImage || '').trim()
        }
      },
      settings: {
        useOriginalFlow: safeSource.data?.settings?.useOriginalFlow === true,
        creationVisualPreset: safeSource.data?.settings?.creationVisualPreset || 'start-game',
        editorVisualPreset: safeSource.data?.settings?.editorVisualPreset || 'settings-panel'
      }
    }
  }
}

function createDifficultyItem() {
  const nextIndex = (pack.value?.data?.difficulties?.length || 0) + 1
  return {
    id: `difficulty_${Date.now().toString(36)}`,
    name: `新难度 ${nextIndex}`,
    description: '',
    points: 70,
    expMultiplier: 1,
    order: nextIndex * 10,
    isDefault: pack.value?.data?.difficulties?.length === 0
  }
}

function createEraItem() {
  return {
    id: `era_${Date.now().toString(36)}`,
    name: '新纪元',
    nameEn: 'NEW ERA',
    icon: 'fas fa-clock',
    type: 'mid-magic',
    typePreset: 'mid-magic',
    customType: '',
    typeName: '中魔期',
    displayPosition: 'middle',
    brief: '',
    description: '',
    effect: '',
    traitsText: '',
    _collapsed: true
  }
}

function createRaceItem() {
  return {
    id: `race_${Date.now().toString(36)}`,
    name: '新种族',
    nameEn: 'NEW RACE',
    icon: 'fas fa-user',
    cost: 0,
    description: '',
    effect: '',
    traitsText: '',
    statBonuses: createNumberRecord(),
    expMultiplier: 100,
    baseHp: 60,
    baseMp: 20,
    coverIcon: ''
  }
}

function createTalentItem() {
  return {
    id: `talent_${Date.now().toString(36)}`,
    name: '新天赋',
    rarity: 'common',
    icon: 'fas fa-star',
    effect: '',
    description: '',
    statBonuses: createNumberRecord()
  }
}

function createDefaultDlcPresetParameters() {
  return {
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
  }
}

function normalizeDlcPresetParameters(parameters = {}) {
  const defaults = createDefaultDlcPresetParameters()
  const safeParameters = parameters && typeof parameters === 'object' && !Array.isArray(parameters) ? parameters : {}
  const readNumber = (key, fallback) => {
    const numeric = Number(safeParameters[key])
    return Number.isFinite(numeric) ? numeric : fallback
  }

  return {
    temperature: readNumber('temperature', defaults.temperature),
    frequency_penalty: readNumber('frequency_penalty', defaults.frequency_penalty),
    presence_penalty: readNumber('presence_penalty', defaults.presence_penalty),
    top_p: readNumber('top_p', defaults.top_p),
    top_k: readNumber('top_k', defaults.top_k),
    top_a: readNumber('top_a', defaults.top_a),
    min_p: readNumber('min_p', defaults.min_p),
    repetition_penalty: readNumber('repetition_penalty', defaults.repetition_penalty),
    max_tokens: readNumber('max_tokens', defaults.max_tokens),
    max_context: readNumber('max_context', defaults.max_context)
  }
}

function createEmptyDlcPresetPrompt() {
  return {
    name: '新提示词',
    identifier: `custom_prompt_${Date.now().toString(36)}`,
    role: 'system',
    content: '',
    injection_position: 0,
    injection_depth: 0,
    enabled: true,
    _collapsed: true
  }
}

function createEmptyDlcPresetRegex() {
  return {
    id: `regex_${Date.now().toString(36)}`,
    scriptName: '新正则',
    findRegex: '',
    replaceString: '',
    trimStrings: [],
    placement: [2],
    disabled: false,
    markdownOnly: false,
    promptOnly: false,
    runOnEdit: false,
    substituteRegex: 0,
    minDepth: null,
    maxDepth: null,
    _collapsed: true
  }
}

function normalizeDlcPresetPackDraft(rawPack = null) {
  if (!rawPack || typeof rawPack !== 'object' || Array.isArray(rawPack)) {
    return null
  }

  const safePack = rawPack
  return {
    id: String(safePack.id || `dlc_preset_${Date.now().toString(36)}`).trim() || `dlc_preset_${Date.now().toString(36)}`,
    name: String(safePack.name || safePack.title || 'DLC 酒馆预设').trim() || 'DLC 酒馆预设',
    createdAt: Number(safePack.createdAt || 0) || 0,
    updatedAt: Number(safePack.updatedAt || 0) || 0,
    parameters: normalizeDlcPresetParameters(safePack.parameters),
    prompts: Array.isArray(safePack.prompts)
      ? safePack.prompts.map((prompt, index) => ({
          ...cloneDeep(prompt, prompt),
          name: String(prompt?.name || `Prompt ${index + 1}`).trim() || `Prompt ${index + 1}`,
          identifier: String(prompt?.identifier || `custom_prompt_${index + 1}`).trim() || `custom_prompt_${index + 1}`,
          role: String(prompt?.role || 'system').trim() || 'system',
          content: String(prompt?.content ?? ''),
          injection_position: Number(prompt?.injection_position ?? 0) || 0,
          injection_depth: Number(prompt?.injection_depth ?? 0) || 0,
          enabled: prompt?.enabled !== false,
          _collapsed: prompt?._collapsed === false ? false : true
        }))
      : [],
    regex_scripts: Array.isArray(safePack.regex_scripts)
      ? safePack.regex_scripts.map((script, index) => {
          const placement = Array.isArray(script?.placement)
            ? script.placement.map(value => Number(value)).filter(value => Number.isFinite(value))
            : []
          return {
            ...cloneDeep(script, script),
            id: String(script?.id || `regex_${index + 1}`).trim() || `regex_${index + 1}`,
            scriptName: String(script?.scriptName || `Regex ${index + 1}`).trim() || `Regex ${index + 1}`,
            findRegex: String(script?.findRegex ?? script?.regex ?? ''),
            replaceString: String(script?.replaceString ?? script?.replacement ?? ''),
            trimStrings: Array.isArray(script?.trimStrings) ? script.trimStrings : [],
            placement: placement.length ? [...new Set(placement)] : [2],
            disabled: script?.disabled === true,
            markdownOnly: script?.markdownOnly === true,
            promptOnly: script?.promptOnly === true,
            runOnEdit: script?.runOnEdit === true,
            substituteRegex: Number(script?.substituteRegex ?? 0) || 0,
            minDepth: script?.minDepth ?? null,
            maxDepth: script?.maxDepth ?? null,
            _collapsed: script?._collapsed === false ? false : true
          }
        })
      : []
  }
}

function createDefaultDlcPresetPackDraft(sourcePack = null) {
  return normalizeDlcPresetPackDraft(sourcePack || {
    id: `dlc_preset_${Date.now().toString(36)}`,
    name: 'DLC 酒馆预设',
    parameters: createDefaultDlcPresetParameters(),
    prompts: [],
    regex_scripts: []
  })
}

function formatDlcPresetRegexPlacement(value = []) {
  return Array.isArray(value) ? value.join(', ') : ''
}

function updateDlcPresetRegexPlacement(script, value) {
  if (!script) return
  const placements = String(value || '')
    .split(/[\s,，|｜]+/)
    .map(item => Number(item))
    .filter(item => Number.isFinite(item))
  script.placement = placements.length ? [...new Set(placements)] : [2]
  markDirty()
}

function clearDlcPresetPack() {
  if (isReadonly.value) return
  pack.value.data.presetPack = null
  markDirty()
}

function addDlcPresetPromptItem() {
  if (isReadonly.value) return
  if (!pack.value?.data?.presetPack) {
    pack.value.data.presetPack = createDefaultDlcPresetPackDraft()
  }
  pack.value.data.presetPack.prompts.push(createEmptyDlcPresetPrompt())
  markDirty()
}

function removeDlcPresetPromptItem(index) {
  if (isReadonly.value || !Array.isArray(pack.value?.data?.presetPack?.prompts)) return
  pack.value.data.presetPack.prompts.splice(index, 1)
  markDirty()
}

function addDlcPresetRegexItem() {
  if (isReadonly.value) return
  if (!pack.value?.data?.presetPack) {
    pack.value.data.presetPack = createDefaultDlcPresetPackDraft()
  }
  pack.value.data.presetPack.regex_scripts.push(createEmptyDlcPresetRegex())
  markDirty()
}

function removeDlcPresetRegexItem(index) {
  if (isReadonly.value || !Array.isArray(pack.value?.data?.presetPack?.regex_scripts)) return
  pack.value.data.presetPack.regex_scripts.splice(index, 1)
  markDirty()
}

function normalizeAgentEditorInput(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  const text = String(value).trim()
  return text || fallback
}

function resolveAgentEditorSectionKey(value = '') {
  const raw = normalizeAgentEditorInput(value, activeSection.value || 'difficulty').toLowerCase()
  const aliases = {
    difficulty: ['difficulty', 'difficulties', '难度', '难度模式'],
    era: ['era', 'eras', '时代', '时代设定'],
    race: ['race', 'races', '种族', '种族设定'],
    talent: ['talent', 'talents', '天赋', '天赋设定'],
    map: ['map', '地图', '地图与出生地', '地图包'],
    variable: ['variable', 'variables', '变量', '变量设计'],
    worldbook: ['worldbook', 'worldbooks', '世界书', '世界书包', '临时世界书'],
    preset: ['preset', 'presets', '预设', '酒馆预设', '酒馆提示词预设'],
    prompt: ['prompt', 'prompts', '提示词', '变量提示词', '变量提示词预设']
  }

  for (const [sectionKey, candidates] of Object.entries(aliases)) {
    if (candidates.some(candidate => candidate === raw || candidate.includes(raw) || raw.includes(candidate))) {
      return sectionKey
    }
  }

  return raw
}

function getAgentEditorCollection(sectionKey = '') {
  const normalizedSection = resolveAgentEditorSectionKey(sectionKey)
  switch (normalizedSection) {
    case 'difficulty':
      return pack.value?.data?.difficulties || []
    case 'era':
      return pack.value?.data?.eras || []
    case 'race':
      return pack.value?.data?.races || []
    case 'talent':
      return pack.value?.data?.talents || []
    case 'variable':
      return pack.value?.data?.variableDesign?.entries || []
    case 'worldbook':
      return pack.value?.data?.worldBookPacks || []
    case 'preset':
      return pack.value?.data?.presetPack ? [pack.value.data.presetPack] : []
    case 'prompt':
      return pack.value?.data?.variablePromptPreset?.worldBooks || []
    default:
      return null
  }
}

function getAgentEditorItemName(sectionKey = '', item = {}) {
  const normalizedSection = resolveAgentEditorSectionKey(sectionKey)
  if (normalizedSection === 'variable') {
    return normalizeAgentEditorInput(item?.displayName || item?.canonicalPath, '')
  }
  if (normalizedSection === 'worldbook') {
    return normalizeAgentEditorInput(item?.name || item?.id, '')
  }
  if (normalizedSection === 'preset') {
    return normalizeAgentEditorInput(item?.name || item?.id, '')
  }
  if (normalizedSection === 'prompt') {
    return normalizeAgentEditorInput(item?.name || item?.id, '')
  }
  return normalizeAgentEditorInput(item?.name || item?.id, '')
}

function buildAgentCurrentSectionItems(sectionKey = '') {
  const normalizedSection = resolveAgentEditorSectionKey(sectionKey)
  const collection = getAgentEditorCollection(normalizedSection)

  if (normalizedSection === 'map') {
    return [{
      id: pack.value?.data?.mapPack?.id || '',
      name: pack.value?.data?.mapPack?.name || '未命名地图包',
      description: pack.value?.data?.mapPack?.description || ''
    }]
  }

  if (!Array.isArray(collection)) return []

  return collection.slice(0, 20).map((item, index) => {
    let description = ''
    switch (normalizedSection) {
      case 'difficulty':
        description = `点数 ${item.points ?? 0} / 经验倍率 ${item.expMultiplier ?? 1}`
        break
      case 'era':
        description = item.brief || getEraTypeSummary(item) || ''
        break
      case 'race':
        description = `消耗 ${item.cost ?? 0} / 成长倍率 ${item.expMultiplier ?? 100}`
        break
      case 'talent':
        description = item.rarity || ''
        break
      case 'variable':
        description = item.canonicalPath || ''
        break
      case 'preset':
        description = `${Array.isArray(item.prompts) ? item.prompts.length : 0} 提示词 / ${Array.isArray(item.regex_scripts) ? item.regex_scripts.length : 0} 正则`
        break
      case 'prompt':
        description = item.triggerMode || ''
        break
      default:
        description = ''
        break
    }

    return {
      id: item?.id || `${normalizedSection}_${index}`,
      name: getAgentEditorItemName(normalizedSection, item),
      description
    }
  })
}

function resolveAgentEditorItemIndex(sectionKey = '', payload = {}) {
  const collection = getAgentEditorCollection(sectionKey)
  if (!Array.isArray(collection)) return -1

  const source = payload && typeof payload === 'object' ? payload : {}
  const numericCandidates = [source.itemIndex, source.index, source.entryIndex, source.bookIndex]
    .map(value => Number(value))
    .filter(value => Number.isInteger(value) && value >= 0)

  for (const index of numericCandidates) {
    if (index < collection.length) return index
  }

  const idCandidate = normalizeAgentEditorInput(source.itemId || source.id || source.entryId || source.bookId, '')
  if (idCandidate) {
    const idIndex = collection.findIndex(item => normalizeAgentEditorInput(item?.id, '') === idCandidate)
    if (idIndex >= 0) return idIndex
  }

  if (resolveAgentEditorSectionKey(sectionKey) === 'variable') {
    const canonicalPath = normalizeAgentEditorInput(source.canonicalPath || source.entryPath, '')
    if (canonicalPath) {
      const pathIndex = collection.findIndex(item => normalizeAgentEditorInput(item?.canonicalPath, '') === canonicalPath)
      if (pathIndex >= 0) return pathIndex
    }
  }

  const nameCandidate = normalizeAgentEditorInput(
    source.itemName ?? source.entryName ?? source.bookName ?? source.name ?? source.title ?? source.displayName,
    ''
  )
  if (!nameCandidate) return -1

  const exactIndex = collection.findIndex(item => getAgentEditorItemName(sectionKey, item) === nameCandidate)
  if (exactIndex >= 0) return exactIndex

  const lowered = nameCandidate.toLowerCase()
  return collection.findIndex(item => getAgentEditorItemName(sectionKey, item).toLowerCase().includes(lowered))
}

function applyStatBonuses(targetRecord, source = {}) {
  if (!targetRecord || typeof targetRecord !== 'object' || !source || typeof source !== 'object') return
  statKeys.forEach((key) => {
    if (source[key] !== undefined) {
      targetRecord[key] = Number(source[key] || 0) || 0
    }
  })
}

function applyEditorItemFields(sectionKey = '', item = null, fields = {}, context = {}) {
  if (!item || !fields || typeof fields !== 'object') return
  const normalizedSection = resolveAgentEditorSectionKey(sectionKey)

  switch (normalizedSection) {
    case 'difficulty':
      if (fields.id !== undefined) item.id = normalizeAgentEditorInput(fields.id, item.id)
      if (fields.name !== undefined) item.name = normalizeAgentEditorInput(fields.name, item.name)
      if (fields.description !== undefined) item.description = String(fields.description ?? '')
      if (fields.points !== undefined) item.points = Number(fields.points || 0) || 0
      if (fields.expMultiplier !== undefined) item.expMultiplier = Number(fields.expMultiplier || 0) || 0
      if (fields.order !== undefined) item.order = Number(fields.order || 0) || 0
      if (fields.isDefault === true) {
        setDifficultyAsDefault(context.index ?? 0)
      } else if (fields.isDefault === false) {
        item.isDefault = false
        ensureSingleDefaultDifficulty()
      }
      break
    case 'era':
      if (fields.id !== undefined) item.id = normalizeAgentEditorInput(fields.id, item.id)
      if (fields.name !== undefined) item.name = normalizeAgentEditorInput(fields.name, item.name)
      if (fields.nameEn !== undefined) item.nameEn = String(fields.nameEn ?? '')
      if (fields.icon !== undefined) item.icon = String(fields.icon ?? '')
      if (fields.typePreset !== undefined) item.typePreset = String(fields.typePreset ?? '')
      if (fields.customType !== undefined) item.customType = String(fields.customType ?? '')
      if (fields.typeName !== undefined) item.typeName = String(fields.typeName ?? '')
      if (fields.displayPosition !== undefined) item.displayPosition = String(fields.displayPosition ?? '')
      if (fields.brief !== undefined) item.brief = String(fields.brief ?? '')
      if (fields.description !== undefined) item.description = String(fields.description ?? '')
      if (fields.effect !== undefined) item.effect = String(fields.effect ?? '')
      if (fields.traitsText !== undefined) item.traitsText = String(fields.traitsText ?? '')
      syncEraDraft(item)
      break
    case 'race':
      if (fields.id !== undefined) item.id = normalizeAgentEditorInput(fields.id, item.id)
      if (fields.name !== undefined) item.name = normalizeAgentEditorInput(fields.name, item.name)
      if (fields.nameEn !== undefined) item.nameEn = String(fields.nameEn ?? '')
      if (fields.icon !== undefined) item.icon = String(fields.icon ?? '')
      if (fields.cost !== undefined) item.cost = Number(fields.cost || 0) || 0
      if (fields.description !== undefined) item.description = String(fields.description ?? '')
      if (fields.effect !== undefined) item.effect = String(fields.effect ?? '')
      if (fields.traitsText !== undefined) item.traitsText = String(fields.traitsText ?? '')
      if (fields.expMultiplier !== undefined) item.expMultiplier = Number(fields.expMultiplier || 0) || 0
      if (fields.baseHp !== undefined) item.baseHp = Number(fields.baseHp || 0) || 0
      if (fields.baseMp !== undefined) item.baseMp = Number(fields.baseMp || 0) || 0
      if (fields.coverIcon !== undefined) item.coverIcon = String(fields.coverIcon ?? '')
      if (fields.statBonuses) applyStatBonuses(item.statBonuses, fields.statBonuses)
      break
    case 'talent':
      if (fields.id !== undefined) item.id = normalizeAgentEditorInput(fields.id, item.id)
      if (fields.name !== undefined) item.name = normalizeAgentEditorInput(fields.name, item.name)
      if (fields.rarity !== undefined) item.rarity = String(fields.rarity ?? item.rarity)
      if (fields.icon !== undefined) item.icon = String(fields.icon ?? '')
      if (fields.effect !== undefined) item.effect = String(fields.effect ?? '')
      if (fields.description !== undefined) item.description = String(fields.description ?? '')
      if (fields.statBonuses) applyStatBonuses(item.statBonuses, fields.statBonuses)
      break
    case 'variable':
      if (fields.id !== undefined) item.id = normalizeAgentEditorInput(fields.id, item.id)
      if (fields.section !== undefined) item.section = normalizeAgentEditorInput(fields.section, item.section)
      if (fields.sectionLabel !== undefined) item.sectionLabel = String(fields.sectionLabel ?? '')
      if (fields.displayName !== undefined || fields.name !== undefined) item.displayName = normalizeAgentEditorInput(fields.displayName ?? fields.name, item.displayName)
      if (fields.canonicalPath !== undefined) item.canonicalPath = normalizeAgentEditorInput(fields.canonicalPath, item.canonicalPath)
      if (fields.aliasPath !== undefined && item.allowAliasPath !== false) item.aliasPath = normalizeAgentEditorInput(fields.aliasPath, item.aliasPath)
      if (fields.description !== undefined) item.description = String(fields.description ?? '')
      if (fields.enabled !== undefined) item.enabled = fields.enabled !== false
      break
    case 'preset':
      if (fields.id !== undefined) item.id = normalizeAgentEditorInput(fields.id, item.id)
      if (fields.name !== undefined) item.name = normalizeAgentEditorInput(fields.name, item.name)
      if (fields.parameters && typeof fields.parameters === 'object') {
        item.parameters = normalizeDlcPresetParameters({
          ...item.parameters,
          ...fields.parameters
        })
      }
      break
    case 'prompt':
      if (fields.id !== undefined) item.id = normalizeAgentEditorInput(fields.id, item.id)
      if (fields.name !== undefined) item.name = normalizeAgentEditorInput(fields.name, item.name)
      if (fields.role !== undefined) item.role = normalizeAgentEditorInput(fields.role, item.role || 'user')
      if (fields.triggerMode !== undefined) item.triggerMode = normalizeAgentEditorInput(fields.triggerMode, item.triggerMode || 'blue')
      if (fields.depth !== undefined) item.depth = Number(fields.depth || 0) || 0
      if (fields.enabled !== undefined) item.enabled = fields.enabled !== false
      if (fields.keywords !== undefined) {
        item.keywords = Array.isArray(fields.keywords)
          ? fields.keywords.map(value => String(value ?? '').trim()).filter(Boolean)
          : String(fields.keywords || '').split(/\r?\n|[,，|｜]/).map(value => value.trim()).filter(Boolean)
      }
      if (fields.content !== undefined) item.content = String(fields.content ?? '')
      break
    default:
      break
  }
}

function ensureSingleDefaultDifficulty() {
  if (!Array.isArray(pack.value?.data?.difficulties)) return
  if (!pack.value.data.difficulties.some(item => item.isDefault)) {
    if (pack.value.data.difficulties[0]) {
      pack.value.data.difficulties[0].isDefault = true
    }
  }
}

function setDifficultyAsDefault(index) {
  if (isReadonly.value) return
  pack.value.data.difficulties.forEach((item, itemIndex) => {
    item.isDefault = itemIndex === index
  })
  markDirty()
}

function addDifficulty() {
  if (isReadonly.value) return
  pack.value.data.difficulties.push(createDifficultyItem())
  ensureSingleDefaultDifficulty()
  markDirty()
}

function removeDifficulty(index) {
  if (isReadonly.value) return
  pack.value.data.difficulties.splice(index, 1)
  ensureSingleDefaultDifficulty()
  markDirty()
}

function addEra() {
  if (isReadonly.value) return
  pack.value.data.eras.push(createEraItem())
  markDirty()
}

function removeEra(index) {
  if (isReadonly.value) return
  pack.value.data.eras.splice(index, 1)
  markDirty()
}

function addRace() {
  if (isReadonly.value) return
  pack.value.data.races.push(createRaceItem())
  markDirty()
}

function removeRace(index) {
  if (isReadonly.value) return
  pack.value.data.races.splice(index, 1)
  markDirty()
}

function addTalent() {
  if (isReadonly.value) return
  pack.value.data.talents.push(createTalentItem())
  markDirty()
}

function removeTalent(index) {
  if (isReadonly.value) return
  pack.value.data.talents.splice(index, 1)
  markDirty()
}

function clearMapPack() {
  if (isReadonly.value) return
  pack.value.data.mapPack = {
    id: '',
    name: '',
    description: '',
    mapData: null
  }
  markDirty()
}

async function resolveCurrentEraPack() {
  const currentId = await store.getCurrentEraPackId()
  if (currentId) {
    const direct = await store.getEraPack(currentId)
    if (direct) return direct
  }
  const packs = await store.getEraPacks()
  return packs.find(item => item?.isDefault) || packs[0] || null
}

async function resolveCurrentRacePack() {
  const currentId = await store.getCurrentRacePackId()
  if (currentId) {
    const direct = await store.getRacePack(currentId)
    if (direct) return direct
  }

  const activeDlcPack = await store.getActiveDlcPack()
  if (Array.isArray(activeDlcPack?.data?.races) && activeDlcPack.data.races.length > 0) {
    return {
      id: String(activeDlcPack.id || 'active_dlc_race_pack'),
      name: activeDlcPack.name || activeDlcPack.title || '当前启用 DLC 种族包',
      description: '当前启用 DLC 中的种族数据。',
      races: cloneDlcCreationData(activeDlcPack.data.races, [])
    }
  }

  const packs = await store.getRacePacks()
  return packs.find(item => item?.isDefault) || packs[0] || null
}

async function resolveCurrentTalentPack() {
  const activeDlcPack = await store.getActiveDlcPack()
  if (Array.isArray(activeDlcPack?.data?.talents) && activeDlcPack.data.talents.length > 0) {
    return {
      id: String(activeDlcPack.id || 'active_dlc_talent_pack'),
      name: activeDlcPack.name || activeDlcPack.title || '当前启用 DLC 天赋包',
      description: '当前启用 DLC 中的天赋数据。',
      talents: cloneDlcCreationData(activeDlcPack.data.talents, [])
    }
  }

  const currentId = await store.getCurrentTalentPackId()
  const normalizedCurrentId = currentId === 'default_talent_pack' ? 'default_pack' : currentId

  if (normalizedCurrentId && normalizedCurrentId !== currentId) {
    await store.setCurrentTalentPackId(normalizedCurrentId)
  }

  if (normalizedCurrentId) {
    const direct = await store.getTalentPack(normalizedCurrentId)
    if (direct) return direct
  }

  const packs = await store.getTalentPacks()
  return packs.find(item => String(item?.id || '') === 'default_pack') || packs.find(item => item?.isDefault) || packs[0] || null
}

async function resolveCurrentMapPack() {
  const currentId = await store.getCurrentMapPackId()
  if (currentId) {
    const direct = await store.getMapPack(currentId)
    if (direct) return direct
  }
  const packs = await store.getMapPacks()
  return packs.find(item => item?.isDefault) || packs[0] || null
}

async function importCurrentEraPack() {
  if (isReadonly.value) return
  const currentPack = await resolveCurrentEraPack()
  if (!currentPack) {
    await dialog.alert('未找到可导入的时代表，请先在时代表管理器中准备数据。', '导入失败')
    return
  }
  pack.value.data.eras = (currentPack.eras || []).map(toEditorEra)
  markDirty()
}

async function importCurrentRacePack() {
  if (isReadonly.value) return
  const currentPack = await resolveCurrentRacePack()
  if (!currentPack) {
    await dialog.alert('未找到可导入的种族包，请先在种族包管理器中准备数据。', '导入失败')
    return
  }
  pack.value.data.races = (currentPack.races || []).map(toEditorRace)
  markDirty()
}

async function importCurrentTalentPack() {
  if (isReadonly.value) return
  const currentPack = await resolveCurrentTalentPack()
  if (!currentPack) {
    await dialog.alert('未找到可导入的天赋包，请先在天赋包管理器中准备数据。', '导入失败')
    return
  }
  pack.value.data.talents = (currentPack.talents || []).map(toEditorTalent)
  markDirty()
}

async function importCurrentMapPack() {
  if (isReadonly.value) return
  const currentPack = await resolveCurrentMapPack()
  if (!currentPack?.mapData) {
    await dialog.alert('未找到可导入的地图包，请先在地图包管理器中准备数据。', '导入失败')
    return
  }
  pack.value.data.mapPack = {
    id: currentPack.id || `map_${Date.now().toString(36)}`,
    name: currentPack.name || '导入地图包',
    description: currentPack.description || '',
    mapData: cloneDeep(currentPack.mapData, null)
  }
  markDirty()
}

async function importCurrentPresetPack() {
  if (isReadonly.value) return

  const currentPresetFromRuntime = store.currentPreset && typeof store.currentPreset === 'object'
    ? cloneDeep(store.currentPreset, null)
    : null

  const currentPresetIdFromConfig = String(store.globalConfig?.currentPresetId || '').trim()
  const currentPresetIdFromStorage = currentPresetIdFromConfig || String(await store.getCurrentPresetPackId() || '').trim()
  const currentPresetFromStorage = currentPresetIdFromStorage
    ? await store.getPresetPack(currentPresetIdFromStorage)
    : null

  const currentPack = currentPresetFromRuntime || currentPresetFromStorage

  if (!currentPack) {
    await dialog.alert('当前没有可导入的酒馆预设，请先在预设设置中启用目标预设。', '导入失败')
    return
  }

  const importedPack = cloneDeep(currentPack, {}) || {}
  const importedId = String(importedPack.id || '').trim()
  const importedName = String(importedPack.name || '').trim()

  pack.value.data.presetPack = createDefaultDlcPresetPackDraft({
    ...importedPack,
    id: importedId ? (importedId.startsWith('dlc_') ? importedId : `dlc_${importedId}`) : `dlc_preset_${Date.now().toString(36)}`,
    name: importedName ? (importedName.startsWith('DLC · ') ? importedName : `DLC · ${importedName}`) : 'DLC 酒馆预设'
  })
  markDirty()
}

function updateMetaForAgent(payload = {}) {
  if (!pack.value || isReadonly.value) {
    return { success: false, message: '当前 DLC 不可编辑。', state: getAgentState() }
  }

  const fields = payload?.fields && typeof payload.fields === 'object' ? payload.fields : payload
  if (fields.name !== undefined) pack.value.name = String(fields.name ?? '')
  if (fields.title !== undefined) pack.value.title = String(fields.title ?? '')
  if (fields.subtitle !== undefined) pack.value.subtitle = String(fields.subtitle ?? '')
  if (fields.author !== undefined) pack.value.author = String(fields.author ?? '')
  if (fields.version !== undefined) pack.value.version = String(fields.version ?? '')
  if (fields.description !== undefined) pack.value.description = String(fields.description ?? '')
  if (fields.coverAccent !== undefined) pack.value.cover.accent = String(fields.coverAccent ?? '')
  if (fields.coverEmblem !== undefined) pack.value.cover.emblem = String(fields.coverEmblem ?? '')
  if (fields.coverEmbossText !== undefined) pack.value.cover.embossText = String(fields.coverEmbossText ?? '')
  if (fields.coverImage !== undefined) pack.value.cover.image = String(fields.coverImage ?? '')

  markDirty()
  return { success: true, message: '已更新 DLC 顶部元数据。', state: getAgentState() }
}

function createItemForAgent(payload = {}) {
  if (!pack.value || isReadonly.value) {
    return { success: false, message: '当前 DLC 不可编辑。', state: getAgentState() }
  }

  const sectionKey = resolveAgentEditorSectionKey(payload.section || payload.targetSection || activeSection.value)
  const fields = payload?.fields && typeof payload.fields === 'object' ? payload.fields : payload
  activeSection.value = sectionKey

  let createdItem = null
  switch (sectionKey) {
    case 'difficulty':
      addDifficulty()
      createdItem = pack.value.data.difficulties.at(-1)
      break
    case 'era':
      addEra()
      createdItem = pack.value.data.eras.at(-1)
      break
    case 'race':
      addRace()
      createdItem = pack.value.data.races.at(-1)
      break
    case 'talent':
      addTalent()
      createdItem = pack.value.data.talents.at(-1)
      break
    case 'worldbook':
      addWorldBookPack()
      createdItem = pack.value.data.worldBookPacks.at(-1)
      break
    case 'preset':
      pack.value.data.presetPack = createDefaultDlcPresetPackDraft()
      createdItem = pack.value.data.presetPack
      break
    case 'prompt':
      addVariablePromptBook()
      createdItem = pack.value.data.variablePromptPreset.worldBooks.at(-1)
      break
    case 'variable': {
      const nextCanonicalPath = normalizeAgentEditorInput(fields.canonicalPath, `/custom/${Date.now().toString(36)}`)
      pack.value.data.variableDesign.entries.push({
        id: normalizeAgentEditorInput(fields.id, `custom_${Date.now().toString(36)}`),
        section: normalizeAgentEditorInput(fields.section, 'custom'),
        sectionLabel: normalizeAgentEditorInput(fields.sectionLabel, '自定义变量'),
        displayName: normalizeAgentEditorInput(fields.displayName ?? fields.name, '自定义字段'),
        canonicalPath: nextCanonicalPath,
        aliasPath: normalizeAgentEditorInput(fields.aliasPath, nextCanonicalPath),
        description: String(fields.description ?? ''),
        entryType: 'variable',
        allowAliasPath: true,
        enabled: fields.enabled !== false,
        order: pack.value.data.variableDesign.entries.length
      })
      normalizeVariableDesignDraft()
      createdItem = pack.value.data.variableDesign.entries.at(-1)
      break
    }
    default:
      return { success: false, message: '当前分段暂不支持新增条目。', state: getAgentState() }
  }

  if (createdItem) {
    applyEditorItemFields(sectionKey, createdItem, fields, { index: (getAgentEditorCollection(sectionKey)?.length || 1) - 1 })
    if (sectionKey === 'variable') {
      normalizeVariableDesignDraft()
    }
    markDirty()
  }

  return {
    success: true,
    message: `已在 ${sectionKey} 分段新增条目。`,
    state: getAgentState()
  }
}

function updateItemForAgent(payload = {}) {
  if (!pack.value || isReadonly.value) {
    return { success: false, message: '当前 DLC 不可编辑。', state: getAgentState() }
  }

  const sectionKey = resolveAgentEditorSectionKey(payload.section || payload.targetSection || activeSection.value)
  const fields = payload?.fields && typeof payload.fields === 'object' ? payload.fields : payload
  activeSection.value = sectionKey

  if (sectionKey === 'map') {
    if (fields.id !== undefined) pack.value.data.mapPack.id = String(fields.id ?? '')
    if (fields.name !== undefined) pack.value.data.mapPack.name = String(fields.name ?? '')
    if (fields.description !== undefined) pack.value.data.mapPack.description = String(fields.description ?? '')
    markDirty()
    return { success: true, message: '已更新地图分段字段。', state: getAgentState() }
  }

  if (sectionKey === 'worldbook' && (payload.scope === 'pack' || payload.target === 'pack' || payload.meta === true)) {
    const targetIndex = resolveAgentEditorItemIndex(sectionKey, payload)
    const collection = getAgentEditorCollection(sectionKey)
    if (!Array.isArray(collection) || targetIndex < 0 || targetIndex >= collection.length) {
      return { success: false, message: '未找到要修改的世界书包。', state: getAgentState() }
    }
    if (fields.name !== undefined) collection[targetIndex].name = String(fields.name ?? '')
    if (fields.id !== undefined) collection[targetIndex].id = String(fields.id ?? '')
    if (fields.description !== undefined) collection[targetIndex].description = String(fields.description ?? '')
    markDirty()
    return { success: true, message: '已更新世界书包信息。', state: getAgentState() }
  }

  if (sectionKey === 'preset') {
    if (!pack.value.data.presetPack) {
      pack.value.data.presetPack = createDefaultDlcPresetPackDraft()
    }
    if (fields.name !== undefined) pack.value.data.presetPack.name = String(fields.name ?? '')
    if (fields.id !== undefined) pack.value.data.presetPack.id = String(fields.id ?? '')
    if (fields.parameters && typeof fields.parameters === 'object') {
      pack.value.data.presetPack.parameters = normalizeDlcPresetParameters({
        ...pack.value.data.presetPack.parameters,
        ...fields.parameters
      })
    }
    markDirty()
    return { success: true, message: '已更新酒馆预设信息。', state: getAgentState() }
  }

  if (sectionKey === 'prompt' && (payload.scope === 'preset' || payload.target === 'preset' || payload.meta === true)) {
    if (fields.name !== undefined) pack.value.data.variablePromptPreset.name = String(fields.name ?? '')
    if (fields.id !== undefined) pack.value.data.variablePromptPreset.id = String(fields.id ?? '')
    if (fields.promptTemplate !== undefined) pack.value.data.variablePromptPreset.promptTemplate = String(fields.promptTemplate ?? '')
    normalizeVariablePromptPresetDraft()
    return { success: true, message: '已更新提示词预设信息。', state: getAgentState() }
  }

  const targetIndex = resolveAgentEditorItemIndex(sectionKey, payload)
  const collection = getAgentEditorCollection(sectionKey)
  if (!Array.isArray(collection) || targetIndex < 0 || targetIndex >= collection.length) {
    return { success: false, message: '未找到要修改的条目。', state: getAgentState() }
  }

  applyEditorItemFields(sectionKey, collection[targetIndex], fields, { index: targetIndex })

  if (sectionKey === 'variable') {
    normalizeVariableDesignDraft()
  } else if (sectionKey === 'prompt') {
    normalizeVariablePromptPresetDraft()
  } else {
    markDirty()
  }

  return { success: true, message: '已更新条目。', state: getAgentState() }
}

function deleteItemForAgent(payload = {}) {
  if (!pack.value || isReadonly.value) {
    return { success: false, message: '当前 DLC 不可编辑。', state: getAgentState() }
  }

  const sectionKey = resolveAgentEditorSectionKey(payload.section || payload.targetSection || activeSection.value)
  activeSection.value = sectionKey

  if (sectionKey === 'map') {
    clearMapPack()
    return { success: true, message: '已清空地图绑定。', state: getAgentState() }
  }

  const targetIndex = resolveAgentEditorItemIndex(sectionKey, payload)
  const collection = getAgentEditorCollection(sectionKey)
  if (!Array.isArray(collection) || targetIndex < 0 || targetIndex >= collection.length) {
    return { success: false, message: '未找到要删除的条目。', state: getAgentState() }
  }

  switch (sectionKey) {
    case 'difficulty':
      if (pack.value.data.difficulties.length <= 1) {
        return { success: false, message: '至少需要保留一个难度模式。', state: getAgentState() }
      }
      removeDifficulty(targetIndex)
      break
    case 'era':
      removeEra(targetIndex)
      break
    case 'race':
      removeRace(targetIndex)
      break
    case 'talent':
      removeTalent(targetIndex)
      break
    case 'worldbook':
      removeWorldBookPack(targetIndex)
      break
    case 'preset':
      clearDlcPresetPack()
      break
    case 'prompt':
      removeVariablePromptBook(targetIndex)
      break
    case 'variable':
      pack.value.data.variableDesign.entries.splice(targetIndex, 1)
      normalizeVariableDesignDraft()
      break
    default:
      return { success: false, message: '当前分段暂不支持删除条目。', state: getAgentState() }
  }

  return { success: true, message: '已删除条目。', state: getAgentState() }
}

async function importSectionForAgent(payload = {}) {
  if (!pack.value || isReadonly.value) {
    return { success: false, message: '当前 DLC 不可编辑。', state: getAgentState() }
  }

  const sectionKey = resolveAgentEditorSectionKey(payload.section || payload.targetSection || activeSection.value)
  activeSection.value = sectionKey

  switch (sectionKey) {
    case 'era':
      await importCurrentEraPack()
      break
    case 'race':
      await importCurrentRacePack()
      break
    case 'talent':
      await importCurrentTalentPack()
      break
    case 'map':
      await importCurrentMapPack()
      break
    case 'worldbook':
      await importCurrentWorldBookPacks()
      break
    case 'preset':
      await importCurrentPresetPack()
      break
    case 'prompt':
      await importCurrentVariablePromptPreset()
      break
    default:
      return { success: false, message: '当前分段不支持导入当前资源包。', state: getAgentState() }
  }

  return { success: true, message: `已导入 ${sectionKey} 分段资源。`, state: getAgentState() }
}

function resetSectionForAgent(payload = {}) {
  if (!pack.value || isReadonly.value) {
    return { success: false, message: '当前 DLC 不可编辑。', state: getAgentState() }
  }

  const sectionKey = resolveAgentEditorSectionKey(payload.section || payload.targetSection || activeSection.value)
  activeSection.value = sectionKey

  switch (sectionKey) {
    case 'variable':
      pack.value.data.variableDesign = createDefaultDlcVariableDesign()
      resetVariableGroupCollapseState()
      markDirty()
      break
    case 'worldbook':
      pack.value.data.worldBookPacks = []
      markDirty()
      break
    case 'preset':
      pack.value.data.presetPack = null
      markDirty()
      break
    case 'prompt':
      pack.value.data.variablePromptPreset = createDefaultVariablePromptPresetDraft()
      markDirty()
      break
    case 'map':
      clearMapPack()
      break
    default:
      return { success: false, message: '当前分段暂不支持重置。', state: getAgentState() }
  }

  return { success: true, message: `已重置 ${sectionKey} 分段。`, state: getAgentState() }
}

function toggleCollapseForAgent(payload = {}) {
  const sectionKey = resolveAgentEditorSectionKey(payload.section || payload.targetSection || activeSection.value)
  activeSection.value = sectionKey

  if (sectionKey === 'variable' && payload.groupKey) {
    toggleVariableGroupCollapsed(payload.groupKey)
    return { success: true, message: `已切换变量分组 ${payload.groupKey} 的折叠状态。`, state: getAgentState() }
  }

  if (payload.scope === 'prompt_editor') {
    variablePromptEditorCollapsed.value = !variablePromptEditorCollapsed.value
    return { success: true, message: '已切换变量提示词编辑区的折叠状态。', state: getAgentState() }
  }

  const collection = getAgentEditorCollection(sectionKey)
  const targetIndex = resolveAgentEditorItemIndex(sectionKey, payload)
  if (!Array.isArray(collection) || targetIndex < 0 || targetIndex >= collection.length) {
    return { success: false, message: '未找到要切换折叠状态的条目。', state: getAgentState() }
  }

  toggleEditorItemCollapsed(collection[targetIndex])
  return { success: true, message: '已切换条目折叠状态。', state: getAgentState() }
}

function buildPackPayload() {
  const safePack = cloneDeep(pack.value, pack.value)
  const normalizedPayload = {
    ...safePack,
    data: {
      ...safePack.data,
      difficulties: (safePack.data?.difficulties || []).map(item => ({
        id: String(item.id || '').trim() || `difficulty_${Date.now().toString(36)}`,
        name: String(item.name || '').trim() || '未命名难度',
        description: String(item.description || '').trim(),
        points: Number(item.points || 0) || 0,
        expMultiplier: Number(item.expMultiplier || 1) || 1,
        order: Number(item.order || 0) || 0,
        isDefault: item.isDefault === true
      })),
      eras: (safePack.data?.eras || []).map(item => ({
        id: String(item.id || '').trim() || `era_${Date.now().toString(36)}`,
        name: String(item.name || '').trim() || '未命名时代',
        nameEn: String(item.nameEn || '').trim(),
        icon: String(item.icon || 'fas fa-clock').trim(),
        type: String(
          (getEraTypePresetFromValue(item.typePreset || item.type) === 'custom'
            ? (item.customType || item.type)
            : (item.typePreset || item.type)) || 'mid-magic'
        ).trim() || 'mid-magic',
        typeName: String(item.typeName || '').trim(),
        displayPosition: normalizeEraDisplayPosition(item.displayPosition),
        brief: String(item.brief || '').trim(),
        description: String(item.description || '').trim(),
        effect: String(item.effect || '').trim(),
        traits: parseSimpleLines(item.traitsText)
      })),
      races: (safePack.data?.races || []).map(item => ({
        id: String(item.id || '').trim() || `race_${Date.now().toString(36)}`,
        name: String(item.name || '').trim() || '未命名种族',
        nameEn: String(item.nameEn || '').trim(),
        icon: String(item.icon || 'fas fa-user').trim(),
        cost: Number(item.cost || 0) || 0,
        description: String(item.description || '').trim(),
        effect: String(item.effect || '').trim(),
        traits: parseRaceTraits(item.traitsText),
        statBonuses: createNumberRecord(item.statBonuses),
        expMultiplier: Number(item.expMultiplier || 100) || 100,
        baseHp: Number(item.baseHp || 60) || 60,
        baseMp: Number(item.baseMp || 20) || 20,
        coverIcon: String(item.coverIcon || '').trim()
      })),
      talents: (safePack.data?.talents || []).map(item => ({
        id: String(item.id || '').trim() || `talent_${Date.now().toString(36)}`,
        name: String(item.name || '').trim() || '未命名天赋',
        rarity: String(item.rarity || 'common').trim() || 'common',
        icon: String(item.icon || 'fas fa-star').trim(),
        effect: String(item.effect || '').trim(),
        description: String(item.description || '').trim(),
        statBonuses: createNumberRecord(item.statBonuses)
      })),
      mapPack: {
        id: String(safePack.data?.mapPack?.id || '').trim(),
        name: String(safePack.data?.mapPack?.name || '').trim(),
        description: String(safePack.data?.mapPack?.description || '').trim(),
        mapData: cloneDeep(safePack.data?.mapPack?.mapData, null)
      },
      worldBookPacks: (safePack.data?.worldBookPacks || []).map(item => ({
        id: String(item?.id || '').trim() || `dlc_worldbook_${Date.now().toString(36)}`,
        name: String(item?.name || '').trim() || '未命名世界书',
        description: String(item?.description || '').trim(),
        entries: (item?.entries || []).map(entry => ({
          uid: String(entry?.uid || entry?.id || '').trim() || `entry_${Date.now().toString(36)}`,
          comment: String(entry?.comment || '').trim() || '未命名条目',
          content: String(entry?.content ?? ''),
          key: resolveDlcEditorWorldBookKeyAliases(entry?.key, entry?.keys, entry?.keywords, entry?.keysStr),
          keysecondary: resolveDlcEditorWorldBookKeyAliases(entry?.keysecondary, entry?.secondary_keys, entry?.secondaryKeys, entry?.secondaryKeysStr),
          exclude_key: resolveDlcEditorWorldBookKeyAliases(entry?.exclude_key, entry?.excludeKeys, entry?.exclude_keys, entry?.excludeKeysStr),
          // 修复：严格按用户填写的 constant 字段保存，不再"无关键词+有内容就强制常驻"。
          // 旧逻辑会让 DLC 包持久化时把关键词模式的条目误标记为常驻，
          // 进而在装回主世界书时把所有内容当成常驻全部注入。
          constant: entry?.constant === true,
          selective: entry?.selective === true,
          order: Number(entry?.order || 100) || 100,
          position: Number(entry?.position || 0) || 0,
          depth: Number(entry?.depth || 4) || 4,
          probability: Number(entry?.probability || 100) || 100,
          enabled: entry?.enabled !== false,
          excludeRecursion: entry?.excludeRecursion === true,
          preventRecursion: entry?.preventRecursion === true
        }))
      })),
      presetPack: normalizeDlcPresetPackDraft(safePack.data?.presetPack),
      variableDesign: normalizeDlcVariableDesign(safePack.data?.variableDesign),
      variablePromptPreset: normalizeDlcVariablePromptPreset(
        safePack.data?.variablePromptPreset,
        createDefaultVariablePromptPresetDraft()
      ),
      settings: {
        useOriginalFlow: false,
        creationVisualPreset: 'start-game',
        editorVisualPreset: 'settings-panel'
      }
    }
  }

  if (!normalizedPayload.data.difficulties.some(item => item.isDefault) && normalizedPayload.data.difficulties[0]) {
    normalizedPayload.data.difficulties[0].isDefault = true
  }

  return normalizedPayload
}

async function savePack({ applyAfterSave = false } = {}) {
  if (!pack.value) return false
  if (isReadonly.value && !applyAfterSave) {
    await dialog.alert('当前为内置原典 DLC，只支持查看与应用，不支持覆盖保存。', '只读模式')
    return false
  }

  if (typeof document !== 'undefined') {
    const activeElement = document.activeElement
    if (activeElement && typeof activeElement.blur === 'function') {
      activeElement.blur()
    }
  }
  await nextTick()

  const payload = buildPackPayload()
  if (payload.data.difficulties.length === 0) {
    await dialog.alert('至少需要保留一个难度模式。', '保存失败')
    activeSection.value = 'difficulty'
    return false
  }

  if (applyAfterSave) {
    isApplying.value = true
  } else {
    isSaving.value = true
  }

  try {
    let finalId = payload.id

    if (!isReadonly.value) {
      finalId = await store.saveDlcPack(payload)
      if (!finalId) {
        throw new Error('保存 DLC 失败')
      }
      pack.value = toEditorPack(await store.getDlcPack(finalId))
    }

    if (applyAfterSave) {
      const applyId = finalId || payload.id
      const applied = await store.setActiveDlcId(applyId)
      if (!applied) {
        throw new Error('应用 DLC 失败')
      }
      await dialog.alert(`《${pack.value?.name || payload.name}》已应用到开始新游戏入口。`, '应用完成')
    } else if (String(store.activeDlcId || '') === String(finalId || payload.id || '')) {
      await store.setActiveDlcId(finalId || payload.id)
    }

    isDirty.value = false
    return true
  } catch (error) {
    console.error('保存 DLC 编辑内容失败:', error)
    await dialog.alert(error?.message || '保存失败，请稍后再试。', '保存失败')
    return false
  } finally {
    isSaving.value = false
    isApplying.value = false
  }
}

async function handleSave() {
  soundManager.playClick()
  await savePack({ applyAfterSave: false })
}

async function handleApply() {
  soundManager.playClick()
  await savePack({ applyAfterSave: true })
}

async function handleBack() {
  if (isDirty.value) {
    const confirmed = await dialog.confirm('当前 DLC 尚未保存，确定要返回吗？')
    if (!confirmed) return
  }
  soundManager.playClick()
  emit('back')
}

async function loadPack() {
  isLoading.value = true
  try {
    const loadedPack = await store.getDlcPack(props.dlcId)
    pack.value = toEditorPack(loadedPack)
    resetVariableGroupCollapseState()
    isDirty.value = false
  } finally {
    isLoading.value = false
  }
}

function normalizeAgentEditorSectionText(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  const text = String(value).trim().toLowerCase()
  return text || fallback
}

function getAgentState() {
  const currentSectionMeta = sections.find(section => section.id === activeSection.value) || sections[0] || null
  return {
    activePanelId: `dlc.editor.${activeSection.value || 'difficulty'}`,
    activePanelLabel: currentSectionMeta ? `DLC 编辑工坊 · ${currentSectionMeta.label}` : 'DLC 编辑工坊',
    dlcId: String(pack.value?.id || props.dlcId || '').trim(),
    dlcName: String(pack.value?.name || pack.value?.title || '').trim(),
    currentSection: activeSection.value,
    currentSectionLabel: currentSectionMeta?.label || '',
    isReadonly: isReadonly.value,
    isDirty: isDirty.value,
    resourceSummary: resourceSummary.value,
    groups: [
      {
        label: '编辑分段',
        items: sections.map(section => ({
          id: section.id,
          name: section.label,
          description: section.desc
        }))
      },
      {
        label: '当前 DLC',
        items: pack.value ? [{
          id: pack.value.id,
          name: pack.value.name || pack.value.title || '未命名DLC',
          description: resourceSummary.value
        }] : []
      }
    ]
  }
}

function switchSectionForAgent(target = '') {
  const normalized = normalizeAgentEditorSectionText(target)
  if (!normalized) {
    return { success: false, message: '缺少要切换的编辑分段。', state: getAgentState() }
  }

  const targetSection = sections.find(section => {
    const candidates = [section.id, section.label, section.desc]
      .map(item => normalizeAgentEditorSectionText(item))
      .filter(Boolean)
    return candidates.some(candidate => candidate === normalized || candidate.includes(normalized) || normalized.includes(candidate))
  })

  if (!targetSection) {
    return { success: false, message: '未找到对应的 DLC 编辑分段。', state: getAgentState() }
  }

  activeSection.value = targetSection.id
  return {
    success: true,
    message: `已切换到 ${targetSection.label} 分段。`,
    sectionId: targetSection.id,
    state: getAgentState()
  }
}

async function saveForAgent() {
  const success = await savePack({ applyAfterSave: false })
  return {
    success,
    message: success ? `已保存 DLC《${pack.value?.name || props.dlcId || '未命名DLC'}》。` : '保存 DLC 失败。',
    state: getAgentState()
  }
}

async function applyForAgent() {
  const success = await savePack({ applyAfterSave: true })
  return {
    success,
    message: success ? `已保存并应用 DLC《${pack.value?.name || props.dlcId || '未命名DLC'}》。` : '保存并应用 DLC 失败。',
    state: getAgentState()
  }
}

function backForAgent(payload = {}) {
  if (isDirty.value && payload?.force !== true) {
    return { success: false, message: '当前 DLC 尚未保存；如需直接返回，请显式传入 force=true。', state: getAgentState() }
  }
  emit('back')
  return { success: true, message: '已返回 DLC 藏书阁。', state: getAgentState() }
}

defineExpose({
  getAgentState,
  switchSectionForAgent,
  updateMetaForAgent,
  createItemForAgent,
  updateItemForAgent,
  deleteItemForAgent,
  importSectionForAgent,
  resetSectionForAgent,
  toggleCollapseForAgent,
  saveForAgent,
  applyForAgent,
  backForAgent
})

async function handleAiGenerated(generatedPackId) {
  if (generatedPackId && generatedPackId !== props.dlcId) {
    // AI 生成了新的 DLC，需要通知父组件导航到新 DLC
    emit('back')
  } else {
    // 在当前 DLC 上生成，重新加载
    await loadPack()
  }
}

async function handleAiUpdated() {
  // AI 自改修改了数据，重新加载
  await loadPack()
}

onMounted(() => {
  loadPack()
})
</script>

<style scoped>
.entry-name-input {
  flex: 1;
  min-width: 180px;
  border: 1px solid rgba(212, 168, 83, 0.22);
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(18, 22, 36, 0.92), rgba(14, 17, 30, 0.96));
  color: rgba(255, 248, 230, 0.96);
  font-size: 16px;
  font-weight: 600;
  line-height: 1.2;
  padding: 12px 14px;
  outline: none;
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.02),
    0 10px 24px rgba(0, 0, 0, 0.16);
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.entry-name-input::placeholder {
  color: rgba(255, 255, 255, 0.32);
}

.entry-name-input:focus {
  border-color: rgba(212, 168, 83, 0.5);
  box-shadow:
    inset 0 0 0 1px rgba(212, 168, 83, 0.16),
    0 0 0 3px rgba(212, 168, 83, 0.12),
    0 14px 28px rgba(0, 0, 0, 0.22);
}

.status-indicator {
  width: 18px;
  height: 18px;
  border-radius: 999px;
  flex: 0 0 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,0.04);
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease, background 0.18s ease;
}

.status-indicator:hover {
  transform: scale(1.06);
  border-color: rgba(212, 168, 83, 0.36);
  box-shadow: 0 0 0 3px rgba(212, 168, 83, 0.08);
}

.status-indicator.active {
  background: rgba(77, 214, 132, 0.16);
  border-color: rgba(77, 214, 132, 0.5);
  box-shadow:
    inset 0 0 0 1px rgba(255,255,255,0.04),
    0 0 12px rgba(77, 214, 132, 0.18);
}

.status-dot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: rgba(255,255,255,0.42);
  transition: background 0.18s ease, box-shadow 0.18s ease;
}

.status-indicator.active .status-dot {
  background: #4dd684;
  box-shadow: 0 0 8px rgba(77, 214, 132, 0.46);
}

.logic-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.logic-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.06);
  color: rgba(255,255,255,0.84);
  font-weight: 600;
  letter-spacing: 0.04em;
}

.logic-content {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 14px;
  border-radius: 14px;
  background: rgba(0,0,0,0.14);
  border: 1px solid rgba(255,255,255,0.05);
}

.group-label {
  display: inline-block;
  margin-bottom: 8px;
  color: var(--p5-black, #111);
  font-size: 13px;
  font-weight: 900;
  letter-spacing: 0.05em;
  background: var(--p5-cream, #e6e1d6);
  padding: 2px 10px;
  border-radius: 8px;
  border: 1px solid rgba(17, 17, 17, 0.1);
}

.dlc-editor-screen {
  --p5-red: #d4a853;
  --p5-red-light: #e8c06a;
  --p5-black: #2a1f0e;
  --p5-white: #e8dfd0;
  --p5-cream: #d8cdb8;
  --p5-cream-dark: #c8bda8;
  --p5-accent: #d4a853;
  --p5-purple: #8b6e3e;
  --p5-blue: #a08040;
  --p5-shadow: 4px 4px 0px rgba(42,31,14,0.7);
  --p5-shadow-hover: 6px 6px 0px rgba(42,31,14,0.8);
  --p5-radius: 24px;
  --p5-radius-sm: 16px;
  --p5-radius-pill: 40px;
  --text-primary: #2a1f0e;
  --text-secondary: #6b5d45;
  --text-dim: #9a8c72;

  position: fixed;
  inset: 0;
  z-index: 115;
  overflow: hidden;
  color: var(--text-primary);
  font-family: 'Arial Black', 'Impact', 'Noto Sans SC', sans-serif;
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
  transform: scale(1.08);
  filter: blur(12px) brightness(0.4);
}

.bg-gradient {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 20% 10%, rgba(212, 168, 83, 0.2) 0%, transparent 40%),
    radial-gradient(circle at 80% 90%, rgba(139, 110, 62, 0.12) 0%, transparent 35%),
    linear-gradient(180deg, rgba(210, 200, 180, 0.88) 0%, rgba(210, 200, 180, 0.94) 100%);
}

.bg-overlay {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(var(--p5-cream-dark) 1.2px, transparent 1.2px);
  background-size: 16px 16px;
  opacity: 0.35;
}

.main-content {
  position: relative;
  z-index: 1;
  width: min(1660px, calc(100vw - 24px));
  height: calc(100vh - 24px);
  min-height: calc(100vh - 24px);
  margin: 12px auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.header-section {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 22px;
}

.header-main {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
}

.header-icon {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--p5-red);
  border: 3px solid var(--p5-black);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24px;
  box-shadow: var(--p5-shadow);
  transform: rotate(-5deg);
  transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.header-icon:hover {
  transform: rotate(5deg) scale(1.1);
}

.page-title {
  margin: 0;
  font-size: clamp(26px, 3vw, 38px);
  letter-spacing: 0.04em;
  color: var(--p5-black);
  background: var(--p5-black);
  color: #fff;
  padding: 6px 20px;
  border-radius: var(--p5-radius-pill);
  border: 3px solid var(--p5-black);
  box-shadow: var(--p5-shadow);
  transform: rotate(-1deg);
  display: inline-block;
}

.page-subtitle {
  margin: 10px 0 0;
  color: var(--p5-red);
  letter-spacing: 0.28em;
  font-size: 12px;
  font-weight: 900;
  text-transform: uppercase;
}

.title-decoration {
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.deco-line {
  width: 60px;
  height: 3px;
  background: var(--p5-red);
  border-radius: 2px;
}

.deco-diamond {
  width: 12px;
  height: 12px;
  transform: rotate(45deg);
  background: var(--p5-red);
  border: 2px solid var(--p5-black);
  box-shadow: 2px 2px 0 var(--p5-black);
}

.header-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

.header-btn,
.section-btn,
.tiny-btn,
.toggle-btn {
  border: 2px solid var(--p5-black);
  background: var(--p5-cream);
  color: var(--p5-black);
  border-radius: var(--p5-radius-sm);
  cursor: pointer;
  font-weight: 900;
  font-family: inherit;
  box-shadow: 3px 3px 0 var(--p5-black);
  transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.2s ease;
}

.header-btn:hover,
.section-btn:hover,
.tiny-btn:hover,
.toggle-btn:hover {
  transform: translateY(-2px) rotate(1deg);
  box-shadow: 5px 5px 0 var(--p5-black);
}

.header-btn:active,
.section-btn:active,
.tiny-btn:active,
.toggle-btn:active {
  transform: translateY(1px);
  box-shadow: 1px 1px 0 var(--p5-black);
}

.header-btn:disabled,
.section-btn:disabled,
.tiny-btn:disabled,
.toggle-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
  box-shadow: 2px 2px 0 #999;
  border-color: #999;
}

.header-btn {
  min-height: 44px;
  padding: 0 18px;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  font-size: 14px;
}

.header-btn.primary,
.section-btn.primary {
  background: var(--p5-red);
  color: #fff;
  box-shadow: 3px 3px 0 var(--p5-black);
}

.header-btn.primary:hover,
.section-btn.primary:hover {
  background: var(--p5-red-light);
}

.header-btn.secondary,
.section-btn.secondary {
  background: var(--p5-white);
  color: var(--p5-black);
}

/* ─── AI 按钮特殊样式 ─────────────────────────────── */
.header-btn.ai-generate-btn,
.header-btn.ai-review-btn {
  position: relative;
  overflow: hidden;
  z-index: 1;
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.header-btn.ai-generate-btn:active,
.header-btn.ai-review-btn:active {
  transform: scale(0.93) !important;
  transition-duration: 0.1s;
}

.header-btn.ai-generate-btn {
  background: linear-gradient(135deg, #d4a853 0%, #c8a040 50%, #b8903a 100%);
  color: var(--p5-black);
  border-color: #a08040;
  font-weight: 800;
  box-shadow: 3px 3px 0 rgba(42, 31, 14, 0.5);
}
.header-btn.ai-generate-btn:hover {
  background: linear-gradient(135deg, #e8c06a 0%, #d4a853 50%, #c8a040 100%);
  box-shadow: 4px 4px 0 rgba(42, 31, 14, 0.6), 0 0 20px rgba(212, 168, 83, 0.35);
  transform: translateY(-2px) scale(1.03);
}

.header-btn.ai-review-btn {
  background: linear-gradient(135deg, #c8a040 0%, #a08040 50%, #8b6e3e 100%);
  color: var(--p5-white);
  border-color: #6b5d45;
  font-weight: 800;
  box-shadow: 3px 3px 0 rgba(42, 31, 14, 0.5);
}
.header-btn.ai-review-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #d4a853 0%, #c8a040 50%, #a08040 100%);
  box-shadow: 4px 4px 0 rgba(42, 31, 14, 0.6), 0 0 20px rgba(160, 128, 64, 0.3);
  transform: translateY(-2px) scale(1.03);
}
.header-btn.ai-review-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  box-shadow: 2px 2px 0 rgba(42, 31, 14, 0.3);
}

.ai-btn-glow {
  position: absolute;
  inset: -3px;
  border-radius: inherit;
  z-index: -1;
  opacity: 0;
  transition: opacity 0.3s;
  pointer-events: none;
}
.header-btn.ai-generate-btn:hover .ai-btn-glow {
  opacity: 1;
  background: radial-gradient(circle, rgba(212, 168, 83, 0.4) 0%, transparent 70%);
  animation: cookieGlowPulse 1.5s ease-in-out infinite;
}
.header-btn.ai-review-btn:hover:not(:disabled) .ai-btn-glow.review-glow {
  opacity: 1;
  background: radial-gradient(circle, rgba(160, 128, 64, 0.35) 0%, transparent 70%);
  animation: cookieGlowPulse 1.5s ease-in-out infinite;
}

@keyframes cookieGlowPulse {
  0%, 100% { opacity: 0.4; transform: scale(1); }
  50% { opacity: 0.8; transform: scale(1.15); }
}

.header-btn.ai-generate-btn i,
.header-btn.ai-review-btn i {
  position: relative;
  z-index: 1;
}

.editor-card {
  position: relative;
  flex: 1;
  min-height: 0;
  border-radius: var(--p5-radius) var(--p5-radius) var(--p5-radius) 8px;
  overflow: hidden;
  background: var(--p5-cream);
  background-image: radial-gradient(var(--p5-cream-dark) 1px, transparent 1px);
  background-size: 12px 12px;
  border: 3px solid var(--p5-black);
  box-shadow: 6px 6px 0px rgba(17,17,17,0.7);
}

.card-border {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  /* P5 装饰：左上角红色圆形 */
}

.card-border::before {
  content: '';
  position: absolute;
  top: -30px;
  left: -30px;
  width: 100px;
  height: 100px;
  background: var(--p5-red);
  border-radius: 50%;
  opacity: 0.15;
  z-index: 0;
}

.card-border::after {
  content: '';
  position: absolute;
  bottom: -20px;
  right: -20px;
  width: 80px;
  height: 80px;
  background: var(--p5-purple);
  border-radius: 50%;
  opacity: 0.1;
  z-index: 0;
}

.card-frame {
  position: absolute;
  inset: 12px;
  pointer-events: none;
  border: 2px dashed rgba(17, 17, 17, 0.08);
  border-radius: 18px;
}

.frame-corner {
  display: none;
}

.editor-layout {
  position: relative;
  height: 100%;
  min-height: 0;
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 16px;
  padding: 18px;
}

.sidebar {
  border-radius: var(--p5-radius-sm);
  background: var(--p5-white);
  border: 2px solid var(--p5-black);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  scrollbar-width: thin;
  scrollbar-color: var(--p5-red) transparent;
  box-shadow: 3px 3px 0 var(--p5-black);
}

.sidebar::-webkit-scrollbar {
  width: 6px;
}

.sidebar::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--p5-red);
}

.sidebar-head {
  padding-bottom: 10px;
  border-bottom: 2px dashed rgba(17, 17, 17, 0.15);
}

.sidebar-title {
  font-size: 16px;
  font-weight: 900;
  letter-spacing: 0.08em;
  color: var(--p5-black);
  background: var(--p5-black);
  color: #fff;
  display: inline-block;
  padding: 4px 14px;
  border-radius: var(--p5-radius-pill);
  transform: rotate(-1deg);
}

.sidebar-subtitle {
  margin-top: 8px;
  font-size: 11px;
  color: var(--text-dim);
  font-weight: 700;
}

.section-tab {
  width: 100%;
  border: 2px solid var(--p5-black);
  border-radius: var(--p5-radius-sm);
  background: var(--p5-cream);
  padding: 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--p5-black);
  cursor: pointer;
  transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.2s ease, background 0.2s ease;
  text-align: left;
  font-family: inherit;
  font-weight: 700;
  box-shadow: 2px 2px 0 var(--p5-black);
}

.section-tab:hover {
  transform: translateX(4px) rotate(1deg);
  box-shadow: 3px 3px 0 var(--p5-black);
  background: var(--p5-white);
}

.section-tab.active {
  background: var(--p5-black);
  color: #fff;
  box-shadow: 3px 3px 0 var(--p5-red);
  transform: rotate(-1deg);
}

.section-tab i {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--p5-red);
  color: #fff;
  border-radius: 50%;
  font-size: 12px;
  border: 2px solid var(--p5-black);
  flex-shrink: 0;
}

.section-tab.active i {
  background: #fff;
  color: var(--p5-red);
}

.tab-copy {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.tab-title {
  font-size: 14px;
  font-weight: 900;
}

.tab-desc {
  font-size: 11px;
  color: var(--text-dim);
  font-weight: 600;
}

.section-tab.active .tab-desc {
  color: rgba(255,255,255,0.6);
}

.sidebar-status {
  margin-top: auto;
  padding: 12px;
  border: 2px solid var(--p5-black);
  border-radius: var(--p5-radius-sm);
  background: rgba(229, 46, 45, 0.06);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.status-row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 700;
}

.status-row strong {
  color: var(--p5-black);
}

.content-area {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow-x: hidden;
  overflow-y: auto;
  padding-right: 6px;
  scrollbar-width: thin;
  scrollbar-color: var(--p5-red) transparent;
}

.content-area::-webkit-scrollbar {
  width: 6px;
}

.content-area::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--p5-red);
}

.meta-panel,
.section-panel {
  border-radius: var(--p5-radius-sm);
  background: var(--p5-white);
  border: 2px solid var(--p5-black);
  box-shadow: 3px 3px 0 var(--p5-black);
}

.meta-panel {
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.cover-upload-panel {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(280px, 0.8fr);
  gap: 14px;
  align-items: stretch;
}

.cover-preview {
  position: relative;
  min-height: 220px;
  border-radius: var(--p5-radius-sm);
  overflow: hidden;
  background: var(--p5-cream-dark);
  border: 2px solid var(--p5-black);
  box-shadow: 3px 3px 0 var(--p5-black);
}

.cover-preview.empty {
  display: flex;
  align-items: center;
  justify-content: center;
}

.cover-preview-blur,
.cover-preview-image,
.cover-preview-overlay {
  position: absolute;
  inset: 0;
}

.cover-preview-blur {
  background-size: cover;
  background-position: center;
  filter: blur(18px);
  transform: scale(1.12);
  opacity: 0.9;
}

.cover-preview-image {
  background-size: cover;
  background-position: center;
  opacity: 0.82;
}

.cover-preview-overlay {
  background: linear-gradient(180deg, rgba(10, 12, 22, 0.12) 0%, rgba(10, 12, 22, 0.54) 100%);
}

.cover-preview-empty {
  position: relative;
  z-index: 1;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 700;
}

.cover-preview-empty i {
  font-size: 30px;
  color: var(--p5-red);
}

.cover-upload-actions {
  border-radius: var(--p5-radius-sm);
  padding: 16px;
  background: var(--p5-white);
  border: 2px solid var(--p5-black);
  box-shadow: 3px 3px 0 var(--p5-black);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
}

.cover-upload-note {
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.8;
  font-weight: 600;
}

.cover-upload-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

@media (max-width: 960px) {
  .cover-upload-panel {
    grid-template-columns: 1fr;
  }

  .cover-upload-buttons {
    flex-direction: column;
  }

  .cover-upload-buttons .section-btn {
    width: 100%;
    justify-content: center;
  }
}

/* --- 背景自定义 --- */
.bg-design-block {
  margin-bottom: 14px;
  border-radius: 14px;
  border: 2px solid var(--p5-black);
  background: var(--p5-white);
  overflow: hidden;
  box-shadow: 2px 2px 0 rgba(17, 17, 17, 0.2);
  transition: border-color 0.25s ease, box-shadow 0.25s ease;
}

.bg-design-block:hover {
  box-shadow: 3px 3px 0 rgba(17, 17, 17, 0.3);
}

.bg-design-block.collapsed {
  background: var(--p5-cream);
}

.bg-design-header {
  padding: 14px 18px;
  background: transparent;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  user-select: none;
  transition: background 0.2s ease;
}

.bg-design-header:hover {
  background: rgba(229, 46, 45, 0.04);
}

.bg-design-block.collapsed .bg-design-header {
  border-bottom: none;
}

.bg-design-block:not(.collapsed) .bg-design-header {
  border-bottom: 2px dashed rgba(17, 17, 17, 0.1);
}

.bg-design-chevron {
  font-size: 12px;
  color: var(--p5-red);
  flex-shrink: 0;
  transition: transform 0.25s ease, color 0.2s ease;
}

.bg-design-header:hover .bg-design-chevron {
  color: var(--p5-black);
}

.bg-design-title-group {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.bg-design-title-group > i {
  font-size: 14px;
  color: #fff;
  background: var(--p5-red);
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: 2px solid var(--p5-black);
  flex-shrink: 0;
}

.bg-design-title-text {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
  min-width: 0;
}

.bg-design-title {
  font-size: 14px;
  font-weight: 900;
  color: var(--p5-black);
  margin: 0;
  white-space: nowrap;
}

.bg-design-status {
  font-size: 11px;
  color: var(--text-dim);
  font-weight: 700;
  letter-spacing: 0.3px;
}

.bg-design-status.active {
  color: var(--p5-red);
  font-weight: 900;
}

.bg-design-body {
  padding: 0;
}

.bg-design-hint {
  font-size: 12px;
  color: var(--text-secondary);
  font-weight: 600;
  line-height: 1.6;
  margin: 0;
  padding: 12px 18px 0;
}

.bg-design-preview {
  position: relative;
  width: 100%;
  height: 200px;
  overflow: hidden;
  background: var(--p5-cream-dark);
  border-top: 2px solid rgba(17, 17, 17, 0.1);
}

.bg-design-preview.mobile-preview {
  max-width: 320px;
  height: 260px;
  margin: 0 auto;
  border-left: 2px solid rgba(17, 17, 17, 0.1);
  border-right: 2px solid rgba(17, 17, 17, 0.1);
}

.bg-design-preview.title-preview {
  height: 160px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--p5-cream-dark);
}

.bg-design-preview.empty {
  display: flex;
  align-items: center;
  justify-content: center;
}

.bg-design-preview-blur,
.bg-design-preview-image,
.bg-design-preview-overlay {
  position: absolute;
  inset: 0;
}

.bg-design-preview-blur {
  background-size: cover;
  background-position: center;
  filter: blur(18px) brightness(0.5);
  transform: scale(1.15);
}

.bg-design-preview-image {
  background-size: cover;
  background-position: center;
}

.bg-design-preview-overlay {
  background: linear-gradient(180deg, rgba(10, 12, 22, 0.1) 0%, rgba(10, 12, 22, 0.45) 100%);
}

.bg-design-preview-empty {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--text-dim);
}

.bg-design-preview-empty i {
  font-size: 28px;
  color: var(--p5-red);
  opacity: 0.5;
}

.bg-design-preview-empty span {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.bg-design-preview-tag {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
  background: var(--p5-red);
  color: #fff;
  font-size: 11px;
  font-weight: 900;
  padding: 4px 12px;
  border-radius: var(--p5-radius-pill);
  border: 2px solid var(--p5-black);
  letter-spacing: 1px;
  box-shadow: 2px 2px 0 var(--p5-black);
}

.bg-design-preview-title-img {
  position: relative;
  z-index: 1;
  max-width: 80%;
  max-height: 80%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bg-design-preview-title-img img {
  max-width: 100%;
  max-height: 120px;
  object-fit: contain;
  filter: drop-shadow(0 4px 16px rgba(212, 168, 83, 0.3));
}

.bg-design-actions {
  display: flex;
  gap: 10px;
  padding: 14px 20px;
  border-top: 2px dashed rgba(17, 17, 17, 0.1);
  background: transparent;
}

@media (max-width: 768px) {
  .bg-design-preview {
    height: 160px;
  }

  .bg-design-preview.mobile-preview {
    max-width: 100%;
    height: 200px;
  }

  .bg-design-actions {
    flex-direction: column;
  }

  .bg-design-actions .section-btn {
    width: 100%;
    justify-content: center;
  }
}

.meta-grid,
.field-grid,
.stat-grid,
.overview-grid {
  display: grid;
  gap: 12px;
}

.meta-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.field-grid.cols-2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.field-grid.cols-3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.field-grid.cols-4 {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.field-grid.cols-5 {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.stat-grid {
  grid-template-columns: repeat(6, minmax(0, 1fr));
}

.section-panel {
  flex: 0 0 auto;
  min-height: auto;
  overflow: visible;
}

.section-view {
  flex: 0 0 auto;
  min-height: auto;
  height: auto;
  overflow: visible;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.section-view::-webkit-scrollbar {
  width: 6px;
}

.section-view::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--p5-red);
}

.section-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.section-title {
  margin: 0;
  font-size: 20px;
  font-weight: 900;
  letter-spacing: 0.04em;
  color: var(--p5-black);
  position: relative;
  display: inline-block;
}

.section-title::after {
  content: '';
  position: absolute;
  bottom: -4px;
  left: 0;
  width: 100%;
  height: 3px;
  background: var(--p5-red);
  border-radius: 2px;
}

.section-desc {
  margin: 12px 0 0;
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.72;
  font-weight: 600;
}

.section-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

.section-btn {
  min-height: 40px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.section-btn.danger-inline {
  background: var(--p5-red);
  color: #fff;
  border-color: var(--p5-black);
}

.section-btn.danger-inline:hover {
  background: var(--p5-red-light);
}

.editor-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.editor-item {
  border-radius: var(--p5-radius-sm);
  padding: 16px;
  background: var(--p5-white);
  border: 2px solid var(--p5-black);
  box-shadow: 3px 3px 0 rgba(17, 17, 17, 0.3);
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.editor-item:hover {
  transform: translateY(-1px);
  box-shadow: 4px 4px 0 rgba(17, 17, 17, 0.4);
}

.item-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.item-toolbar-actions {
  display: flex;
  gap: 8px;
}

.item-index {
  color: var(--p5-black);
  font-size: 13px;
  font-weight: 900;
  letter-spacing: 0.08em;
  background: var(--p5-cream);
  padding: 2px 10px;
  border-radius: 10px;
  border: 1px solid rgba(17, 17, 17, 0.1);
}

.field-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-label {
  color: var(--p5-black);
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 0.04em;
  background: var(--p5-cream-dark);
  display: inline-block;
  padding: 2px 10px;
  border-radius: 10px;
  border: 1px solid rgba(17, 17, 17, 0.1);
}

.text-input,
.text-area {
  width: 100%;
  border: 2px solid var(--p5-black);
  border-radius: 12px;
  background: var(--p5-white);
  color: var(--p5-black);
  padding: 10px 14px;
  outline: none;
  font-family: 'Noto Sans SC', 'PingFang SC', sans-serif;
  font-weight: 600;
  font-size: 14px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
  box-sizing: border-box;
  box-shadow: 2px 2px 0 rgba(17, 17, 17, 0.15);
}

.text-input:focus,
.text-area:focus {
  border-color: var(--p5-red);
  box-shadow: 3px 3px 0 var(--p5-red);
}

.text-input[readonly],
.text-area[readonly] {
  opacity: 0.7;
  cursor: default;
  background: var(--p5-cream);
}

.text-area {
  resize: vertical;
  min-height: 72px;
}

.textarea-card {
  width: 100%;
}

.toggle-card {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  background: var(--p5-white);
  border: 2px solid var(--p5-black);
  border-radius: 12px;
  padding: 8px 16px;
  min-height: 46px;
  cursor: pointer;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
  box-shadow: 2px 2px 0 rgba(17, 17, 17, 0.15);
}

.toggle-card:hover {
  border-color: var(--p5-red);
  box-shadow: 3px 3px 0 var(--p5-red);
}

.toggle-card .field-label {
  margin: 0;
  cursor: pointer;
}

.switch-btn {
  width: 44px;
  height: 24px;
  border-radius: 12px;
  background: var(--p5-cream-dark);
  border: 2px solid var(--p5-black);
  position: relative;
  transition: all 0.3s ease;
  flex-shrink: 0;
}

.switch-btn.active {
  background: var(--p5-red);
  border-color: var(--p5-black);
}

.switch-btn.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.switch-thumb {
  position: absolute;
  top: 1px;
  left: 1px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--p5-black);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 1px 1px 0 rgba(0, 0, 0, 0.2);
}

.switch-btn.active .switch-thumb {
  left: 22px;
  background: #fff;
}

.toggle-btn {
  min-height: 44px;
  padding: 0 14px;
  justify-content: center;
  display: inline-flex;
  align-items: center;
}

.toggle-btn.active {
  background: var(--p5-black);
  color: #fff;
  box-shadow: 3px 3px 0 var(--p5-red);
}

.tiny-btn {
  min-height: 34px;
  padding: 0 12px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  border-radius: 12px;
}

.tiny-btn.danger {
  background: var(--p5-red);
  color: #fff;
  border-color: var(--p5-black);
}

.tiny-btn.danger:hover {
  background: var(--p5-red-light);
}

.stat-field {
  min-width: 0;
}

.map-summary-card,
.overview-note {
  border-radius: var(--p5-radius-sm);
  padding: 16px;
  background: var(--p5-white);
  border: 2px solid var(--p5-black);
  box-shadow: 3px 3px 0 rgba(17, 17, 17, 0.3);
}

.summary-title {
  font-size: 15px;
  font-weight: 900;
  color: var(--p5-black);
}

.summary-grid {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.summary-item,
.overview-card {
  border-radius: 12px;
  padding: 14px 12px;
  background: var(--p5-cream);
  border: 2px solid var(--p5-black);
  box-shadow: 2px 2px 0 rgba(17, 17, 17, 0.2);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.summary-label,
.overview-label {
  color: var(--text-dim);
  font-size: 12px;
  font-weight: 700;
}

.overview-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.overview-note h4 {
  margin: 0 0 10px;
  font-weight: 900;
  color: var(--p5-black);
}

.overview-note ul {
  margin: 0;
  padding-left: 18px;
  color: var(--text-secondary);
  line-height: 1.8;
  font-size: 13px;
  font-weight: 600;
}

.overview-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.empty-state,
.mini-empty {
  border-radius: var(--p5-radius-sm);
  border: 2px dashed rgba(17, 17, 17, 0.2);
  background: var(--p5-cream);
  color: var(--text-secondary);
  font-weight: 700;
}

@media (max-width: 960px) {
  .cover-upload-panel {
    grid-template-columns: 1fr;
  }

  .cover-upload-buttons {
    flex-direction: column;
  }

  .cover-upload-buttons .section-btn {
    width: 100%;
    justify-content: center;
  }
}

@media (max-width: 960px) {
  .cover-upload-panel {
    grid-template-columns: 1fr;
  }

  .cover-upload-buttons {
    flex-direction: column;
  }

  .cover-upload-buttons .section-btn {
    width: 100%;
    justify-content: center;
  }
}

.empty-state {
  position: relative;
  z-index: 1;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  flex-direction: column;
}

.empty-state i {
  font-size: 32px;
  color: var(--p5-red);
}

.mini-empty {
  padding: 20px;
  text-align: center;
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: opacity 0.24s ease, transform 0.24s ease;
}

.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@media (max-width: 1280px) {
  .editor-layout {
    grid-template-columns: 240px minmax(0, 1fr);
  }

  .meta-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .field-grid.cols-4,
  .field-grid.cols-5,
  .stat-grid,
  .summary-grid,
  .overview-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .main-content {
    width: calc(100vw - 16px);
    height: calc(100vh - 16px);
    margin: 8px auto;
  }

  .header-section,
  .section-head {
    flex-direction: column;
    align-items: stretch;
  }

  .header-actions {
    flex-direction: row;
    flex-wrap: nowrap;
    justify-content: space-between;
    gap: 8px;
    margin-top: 8px;
  }

  .header-btn {
    flex: 1;
    min-height: 40px;
    padding: 0 8px;
    justify-content: center;
    border-radius: 8px;
  }

  .header-btn span {
    display: none;
  }

  .header-btn i {
    font-size: 18px;
  }

  .section-actions,
  .overview-actions {
    justify-content: flex-start;
  }

  .editor-layout {
    grid-template-columns: 1fr;
  }

  .sidebar {
    max-height: 220px;
    overflow: auto;
  }

  .meta-grid,
  .field-grid.cols-2,
  .field-grid.cols-3,
  .field-grid.cols-4,
  .field-grid.cols-5,
  .stat-grid,
  .summary-grid,
  .overview-grid {
    grid-template-columns: 1fr;
  }

  .section-btn {
    width: 100%;
    justify-content: center;
  }
  
  .item-toolbar {
    flex-wrap: wrap;
  }
  
  .item-toolbar-actions {
    flex-wrap: wrap;
    width: 100%;
  }

  .item-toolbar-actions .tiny-btn {
    flex: 1;
    justify-content: center;
  }
}
</style>