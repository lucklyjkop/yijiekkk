<template>
  <div>
    <Transition name="settings">
    <div v-if="visible" class="variable-settings-screen">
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
            <i class="fas fa-hourglass-half"></i>
          </div>
          <h2 class="page-title">变量系统</h2>
          <p class="page-subtitle">VARIABLE SYSTEM</p>
          <div class="title-decoration">
            <span class="deco-line"></span>
            <span class="deco-diamond"></span>
            <span class="deco-line"></span>
          </div>
        </div>

        <div class="settings-container">
          <!-- 左侧：系统控制 -->
          <div class="settings-card control-section">
            <div class="card-glow"></div>
            <div class="card-border"></div>
            <div class="card-frame">
              <div class="frame-corner corner-tl"></div>
              <div class="frame-corner corner-tr"></div>
              <div class="frame-corner corner-bl"></div>
              <div class="frame-corner corner-br"></div>
            </div>

            <div class="section-header">
              <div class="section-icon"><i class="fas fa-cogs"></i></div>
              <span class="section-title">系统控制</span>
            </div>

            <div class="control-content">
              <div class="toggle-group">
                <div class="toggle-info">
                  <span class="toggle-title">启用变量系统</span>
                  <span class="toggle-desc">AI 将在回复后自动更新角色状态</span>
                </div>
                <button 
                  class="toggle-btn"
                  :class="{ active: localConfig.enabled }"
                  @click="toggleEnabled"
                >
                  <div class="toggle-thumb"></div>
                </button>
              </div>



              <div class="divider"></div>

              <!-- 导航菜单 -->
              <div class="nav-menu" :class="{ disabled: !localConfig.enabled }">
                <button 
                  class="nav-item-btn"
                  @click="activeTab = 'characters'"
                  :class="{ active: activeTab === 'characters' || activeTab === 'variables' || activeTab === 'character_detail' }"
                  :disabled="!localConfig.enabled"
                >
                  <i class="fas fa-database"></i>
                  <span>数据快照</span>
                  <i class="fas fa-chevron-right arrow"></i>
                </button>

                <button 
                  class="nav-item-btn"
                  @click="activeTab = 'prompts'"
                  :class="{ active: activeTab === 'prompts' }"
                  :disabled="!localConfig.enabled"
                >
                  <i class="fas fa-scroll"></i>
                  <span>提示词预设</span>
                  <i class="fas fa-chevron-right arrow"></i>
                </button>
              </div>
            </div>
          </div>

          <!-- 右侧：动态管理区域 -->
          <div class="settings-card variables-section">
            <div class="card-border"></div>
            <div class="card-frame">
              <div class="frame-corner corner-tl"></div>
              <div class="frame-corner corner-tr"></div>
              <div class="frame-corner corner-bl"></div>
              <div class="frame-corner corner-br"></div>
            </div>

            <!-- 模式 3: 数据快照系统 (简化版) -->
            <template v-if="activeTab === 'characters'">
              <div class="section-header">
                <div class="section-icon"><i class="fas fa-database"></i></div>
                <span class="section-title">数据快照</span>
                <button class="help-btn" @click="showSnapshotHelp = true" title="查看数据结构说明">
                  <i class="fas fa-question-circle"></i>
                </button>
                <div class="header-actions">
                  <button class="icon-btn" @click="refreshSnapshot" title="刷新数据">
                    <i class="fas fa-sync-alt"></i>
                  </button>
                  <button class="icon-btn" @click="exportSnapshot" title="导出快照">
                    <i class="fas fa-download"></i>
                  </button>
                  <button class="icon-btn" @click="importSnapshot" title="导入快照">
                    <i class="fas fa-upload"></i>
                  </button>
                </div>
              </div>

              <div class="variables-list-container snapshot-container">
                <!-- 分层快照列表 -->
                <div class="snapshot-layers">
                  <div class="layer-info">
                    <div class="layer-info-top">
                      <span class="info-label">历史快照 (显示 {{ displayedSnapshotCount }} / {{ snapshotLayers.length }} 层{{ snapshotLayers.length > 0 && snapshotLayers[0].isInitial ? '，含初始状态' : '' }})</span>
                      <div class="snapshot-range-select-wrapper" v-if="snapshotRangeOptions.length">
                        <select v-model="selectedSnapshotRange" class="snapshot-range-select">
                          <option
                            v-for="range in snapshotRangeOptions"
                            :key="range.value"
                            :value="range.value"
                          >
                            {{ range.label }}
                          </option>
                        </select>
                      </div>
                    </div>
                    <span class="info-hint">点击展开查看详情（最新一层即当前状态），可还原到任意层</span>
                  </div>
                  
                  <div v-if="snapshotLayers.length === 0" class="empty-tip small">
                    <i class="fas fa-inbox"></i>
                    <span>暂无历史快照</span>
                  </div>
                  
                  <div v-else class="layers-list">
                    <div 
                      v-for="layer in visibleSnapshotLayers" 
                      :key="layer.id" 
                      class="snapshot-layer-item"
                      :class="{ expanded: expandedLayerId === layer.id, initial: layer.isInitial }"
                    >
                      <div class="layer-header" @click="toggleLayerExpand(layer.id)">
                        <span class="layer-index" :class="{ initial: layer.isInitial }">{{ getLayerDisplayName(layer) }}</span>
                        <span class="layer-time">{{ formatLayerTime(layer.snapshotTime) }}</span>
                        <span class="layer-preview">{{ getLayerPreview(layer.snapshot) }}</span>
                        <div class="layer-actions">
                          <button
                            v-if="isLatestSnapshotLayer(layer)"
                            class="icon-btn small"
                            @click.stop="loadLatestLayerEditedSnapshot(layer)"
                            title="加载当前编辑内容"
                          >
                            <i class="fas fa-play"></i>
                          </button>
                          <button
                            v-else
                            class="icon-btn small"
                            @click.stop="restoreToLayer(layer)"
                            title="还原到此层"
                          >
                            <i class="fas fa-undo"></i>
                          </button>
                          <i class="fas" :class="expandedLayerId === layer.id ? 'fa-chevron-up' : 'fa-chevron-down'"></i>
                        </div>
                      </div>
                      <div v-if="expandedLayerId === layer.id" class="layer-content">
                        <textarea
                          class="json-textarea"
                          :class="{ readonly: !isLatestSnapshotLayer(layer) }"
                          v-model="layerEditTexts[layer.id]"
                          :readonly="!isLatestSnapshotLayer(layer)"
                          @input="onLayerEditInput(layer.id)"
                        ></textarea>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- 模式 4: 人物详情编辑 -->
            <template v-if="activeTab === 'character_detail' && selectedCharacter">
              <div class="section-header">
                <button class="icon-btn back-icon" @click="activeTab = 'characters'">
                  <i class="fas fa-arrow-left"></i>
                </button>
                <span class="section-title">人物详情</span>
                <div class="header-actions">
                  <button class="text-btn danger" v-if="!selectedCharacter.isPlayer" @click="deleteCurrentCharacter">
                    <i class="fas fa-trash-alt"></i> 删除
                  </button>
                  <button class="add-btn" @click="saveCharacterDetail">
                    <i class="fas fa-save"></i> 保存
                  </button>
                </div>
              </div>

              <div class="variables-list-container">
                <div class="detail-form">
                  <!-- 基础信息 -->
                  <div class="form-group-section">
                     <div class="section-label">基础档案</div>
                     <div class="form-row">
                        <div class="form-col">
                           <label>人物名字</label>
                           <input v-model="selectedCharacter.姓名" class="var-input" :disabled="selectedCharacter.isPlayer" />
                        </div>
                        <div class="form-col">
                           <label>种族</label>
                           <input v-model="selectedCharacter.种族" class="var-input" placeholder="例如：人类" />
                        </div>
                     </div>
                     <div class="form-row">
                        <div class="form-col">
                           <label>性别</label>
                           <input v-model="selectedCharacter.性别" class="var-input" placeholder="例如：女" />
                        </div>
                        <div class="form-col">
                           <label>年龄</label>
                           <input v-model.number="selectedCharacter.年龄" type="number" class="var-input" placeholder="例如：18" />
                        </div>
                        <div class="form-col">
                           <label>职业</label>
                           <input v-model="selectedCharacter.职业" class="var-input" placeholder="例如：法师" />
                        </div>
                     </div>
                     <div class="form-row" v-if="!selectedCharacter.isPlayer">
                        <div class="form-col">
                           <label>人物分类</label>
                           <select v-model="selectedCharacter.人物分类" class="var-input">
                              <option value="在场">在场</option>
                              <option value="离场">离场</option>
                              <option value="重点">重点</option>
                           </select>
                        </div>
                        <div class="form-col">
                           <label>冒险等级</label>
                           <input v-model="selectedCharacter.冒险等级" class="var-input" placeholder="例如：青铜 / Lv.10（骨干）" />
                        </div>
                     </div>
                  </div>

                  <!-- 种族详情 (仅NPC) -->
                  <div class="form-group-section" v-if="!selectedCharacter.isPlayer">
                     <div class="section-label">种族详情</div>
                     <div class="form-col full-width">
                        <label>种族描述</label>
                        <textarea v-model="selectedCharacter.种族描述" class="var-input text-area" placeholder="种族的详细描述..." rows="2"></textarea>
                     </div>
                     <div class="form-col full-width">
                        <label>种族效果</label>
                        <textarea v-model="selectedCharacter.种族效果" class="var-input text-area" placeholder="种族的特殊效果说明..." rows="2"></textarea>
                     </div>
                     <div class="form-col full-width">
                        <label>种族特性 (JSON格式)</label>
                        <textarea v-model="raceTraitsJson" class="var-input text-area code-input" placeholder='[{"name": "特性名", "type": "buff"}]' rows="2"></textarea>
                     </div>
                  </div>

                  <!-- 状态描述 (仅NPC) -->
                  <div class="form-group-section" v-if="!selectedCharacter.isPlayer">
                     <div class="section-label">状态与秘闻</div>
                     <div class="form-row">
                        <div class="form-col">
                           <label>性格</label>
                           <input v-model="selectedCharacter.性格" class="var-input" placeholder="例如：冷酷、果断" />
                        </div>
                        <div class="form-col">
                           <label>穿着</label>
                           <input v-model="selectedCharacter.穿着" class="var-input" placeholder="例如：黑色长袍" />
                        </div>
                     </div>
                     <div class="form-col full-width">
                        <label>外貌</label>
                        <textarea v-model="selectedCharacter.外貌" class="var-input text-area" placeholder="人物稳定外貌特征..." rows="2"></textarea>
                     </div>
                     <div class="form-col full-width">
                        <label>背景</label>
                        <textarea v-model="selectedCharacter.背景" class="var-input text-area" placeholder="人物背景与来历摘要..." rows="3"></textarea>
                     </div>
                     <div class="form-col full-width">
                        <label>性经验</label>
                        <textarea v-model="selectedCharacter.性经验" class="var-input text-area" placeholder="角色的成人向经历字段..." rows="2"></textarea>
                     </div>
                     <div class="form-col full-width">
                        <label>内心想法</label>
                        <textarea v-model="selectedCharacter.内心想法" class="var-input text-area" placeholder="人物当前的所思所想..." rows="2"></textarea>
                     </div>
                  </div>

                  <!-- 人物事迹 -->
                  <div class="form-group-section" v-if="!selectedCharacter.isPlayer">
                     <div class="section-label">人物事迹</div>
                     <div class="form-col full-width">
                        <label>人物事迹（每行一条简要经历）</label>
                        <textarea
                          v-model="characterDeedsText"
                          class="var-input text-area"
                          placeholder="例如：&#10;幼年被猎人收养&#10;在王都学习弓术"
                          rows="4"
                        ></textarea>
                     </div>
                  </div>

                  <!-- 行动与位置 -->
                  <div class="form-group-section" v-if="!selectedCharacter.isPlayer">
                     <div class="section-label">行动与位置</div>
                     <div class="form-row">
                        <div class="form-col">
                           <label>当前行动</label>
                           <input v-model="selectedCharacter.当前行动" class="var-input" placeholder="例如：巡逻、养伤、交涉" />
                        </div>
                        <div class="form-col">
                           <label>短期目标</label>
                           <input v-model="selectedCharacter.短期目标" class="var-input" placeholder="例如：追踪嫌犯" />
                        </div>
                     </div>
                     <div class="form-col full-width">
                        <label>长期目标</label>
                        <input v-model="selectedCharacter.长期目标" class="var-input" placeholder="例如：成为边境教团执事" />
                     </div>
                     <div class="form-row">
                        <div class="form-col">
                           <label>主疆域 region</label>
                           <input v-model="selectedCharacter.location.region" class="var-input" placeholder="例如：北境" />
                        </div>
                        <div class="form-col">
                           <label>下级区域 subRegion</label>
                           <input v-model="selectedCharacter.location.subRegion" class="var-input" placeholder="例如：霜松边线" />
                        </div>
                     </div>
                     <div class="form-row">
                        <div class="form-col">
                           <label>详细地点 detail</label>
                           <input v-model="selectedCharacter.location.detail" class="var-input" placeholder="例如：旧教团据点外墙" />
                        </div>
                        <div class="form-col">
                           <label>X 坐标</label>
                           <input v-model.number="selectedCharacter.location.coordinates.x" type="number" class="var-input" placeholder="0" />
                        </div>
                        <div class="form-col">
                           <label>Y 坐标</label>
                           <input v-model.number="selectedCharacter.location.coordinates.y" type="number" class="var-input" placeholder="0" />
                        </div>
                     </div>
                  </div>

                  <!-- 数值属性 -->
                  <div class="form-group-section">
                     <div class="section-label">
                        <span>属性数值</span>
                        <span class="sub-label">等级: Lv.</span>
                        <input v-model.number="selectedCharacter.等级" type="number" class="var-input small-input" />
                        <span class="sub-label">经验:</span>
                        <input v-model.number="selectedCharacter.经验" type="number" class="var-input small-input" />
                     </div>
                     
                     <div class="attributes-editor-grid">
                        <div v-for="(val, key) in selectedCharacter.属性" :key="key" class="attr-edit-item">
                           <span class="attr-key">{{ key }}</span>
                           <input v-model.number="selectedCharacter.属性[key]" type="number" class="var-input attr-val-input" />
                           <button class="delete-btn small" @click="delete selectedCharacter.属性[key]">
                              <i class="fas fa-times"></i>
                           </button>
                        </div>
                        <!-- 添加属性 -->
                        <div class="attr-add-item">
                           <input
                              ref="newAttrKeyInput"
                              class="var-input new-attr-input"
                              placeholder="新属性名"
                              @keyup.enter="$event.target.nextElementSibling.focus()"
                           />
                           <input
                              class="var-input new-attr-input"
                              placeholder="值"
                              type="number"
                              @keyup.enter="(e) => {
                                 const key = e.target.previousElementSibling.value.trim();
                                 const val = Number(e.target.value);
                                 if(key) {
                                    if(!selectedCharacter.属性) selectedCharacter.属性 = {};
                                    selectedCharacter.属性[key] = val;
                                    e.target.value = '';
                                    e.target.previousElementSibling.value = '';
                                    e.target.previousElementSibling.focus();
                                 }
                              }"
                           />
                           <button class="add-btn small" @click="(e) => {
                                 const valInput = e.currentTarget.previousElementSibling;
                                 const keyInput = valInput.previousElementSibling;
                                 const key = keyInput.value.trim();
                                 const val = Number(valInput.value);
                                 if(key) {
                                    if(!selectedCharacter.属性) selectedCharacter.属性 = {};
                                    selectedCharacter.属性[key] = val;
                                    valInput.value = '';
                                    keyInput.value = '';
                                    keyInput.focus();
                                 }
                           }">
                              <i class="fas fa-plus"></i>
                           </button>
                        </div>
                     </div>
                  </div>
                  
                  <!-- 物品与装备 -->
                  <div class="form-group-section" v-if="!selectedCharacter.isPlayer">
                     <div class="section-label">构筑与收藏</div>

                     <div class="form-col full-width">
                        <label>天赋 (JSON 数组)</label>
                        <textarea v-model="talentsJson" class="var-input text-area code-input" rows="4" placeholder='[{"天赋名称":"月辉感知","天赋品质":"稀有","天赋描述":"...","天赋效果":"..."}]'></textarea>
                     </div>

                     <div class="form-col full-width">
                        <label>技能列表 (JSON 数组)</label>
                        <textarea v-model="skillsJson" class="var-input text-area code-input" rows="5" placeholder='[{"技能名称":"月光疗术","技能类型":"主动","技能等级":2,"技能熟练度":48,"技能描述":"...","技能效果":"...","吟唱时间":"短"}]'></textarea>
                     </div>

                     <div class="form-col full-width">
                        <label>物品列表 (JSON 数组)</label>
                        <textarea v-model="itemsJson" class="var-input text-area code-input" rows="5" placeholder='[{"名称":"教团通行符","描述":"...","效果":"...","数量":1,"品质":"稀有","颜色":"#c0d7ff","类型":"重要物品","图标":"📜"}]'></textarea>
                     </div>

                     <div class="form-col full-width">
                        <label>装备列表 (JSON 对象)</label>
                        <textarea v-model="equipmentJson" class="var-input text-area code-input" rows="6" placeholder='{"main_hand":null,"off_hand":null,"head":null,"body":null,"neck":null}'></textarea>
                     </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- 模式 1: 变量管理 (玩家详情) -->
            <template v-if="activeTab === 'variables'">
              <div class="section-header">
                <button class="icon-btn back-icon" @click="activeTab = 'characters'">
                  <i class="fas fa-arrow-left"></i>
                </button>
                <span class="section-title">玩家变量 (Player)</span>
                <button class="help-btn" @click="showPlaceholderHelp = true" title="查看全局占位符说明">
                  <i class="fas fa-question-circle"></i>
                </button>
                <div class="header-actions">
                  <button class="text-btn" @click="restoreDefaultVariables" :disabled="!localConfig.enabled" title="恢复默认变量">
                    <i class="fas fa-undo"></i> 默认
                  </button>
                  <button class="add-btn" @click="addVariable" :disabled="!localConfig.enabled">
                    <i class="fas fa-plus"></i> 新增变量
                  </button>
                </div>
              </div>

              <div class="variables-list-container">
                <div v-if="!variables.length" class="empty-tip">
                  <i class="fas fa-inbox"></i>
                  <span>暂无变量，点击右上角添加</span>
                </div>
                
                <div v-else class="variables-list">
                  <div v-for="(v, index) in variables" :key="index" class="variable-item">
                    <div class="variable-header">
                      <input 
                        v-model="v.key" 
                        class="var-input key-input" 
                        placeholder="变量名 (如: HP)"
                        :disabled="!localConfig.enabled"
                      />
                      <span class="separator">:</span>
                      <input 
                        v-model="v.value" 
                        class="var-input value-input" 
                        placeholder="当前值"
                        :disabled="!localConfig.enabled"
                      />
                      <button class="delete-btn" @click="removeVariable(index)" :disabled="!localConfig.enabled">
                        <i class="fas fa-trash-alt"></i>
                      </button>
                    </div>
                    <div class="variable-desc-row">
                       <input 
                        v-model="v.desc" 
                        class="var-input desc-input" 
                        placeholder="描述 (可选，帮助AI理解)"
                        :disabled="!localConfig.enabled"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- 模式 2: 提示词预设管理 -->
            <template v-if="activeTab === 'prompts'">
              <!-- 2.1 预设列表视图 -->
              <div v-if="!editingPreset" class="preset-list-view">
                <div class="section-header">
                  <div class="section-icon"><i class="fas fa-folder-open"></i></div>
                  <span class="section-title">预设管理</span>
                  <div class="header-actions">
                    <button class="icon-btn" @click="importPreset" :disabled="!localConfig.enabled" title="导入预设">
                      <i class="fas fa-file-import"></i>
                    </button>
                    <button class="icon-btn" @click="exportPromptPresets" :disabled="!localConfig.enabled" title="导出所有预设">
                      <i class="fas fa-file-export"></i>
                    </button>
                    <button class="icon-btn delete-all" @click="deleteAllPromptEntries" :disabled="!localConfig.enabled" title="清空所有">
                      <i class="fas fa-trash-alt"></i>
                    </button>
                    <div class="divider-v"></div>
                     <button class="text-btn" @click="restoreDefaultPresets" :disabled="!localConfig.enabled" title="恢复默认">
                      <i class="fas fa-undo"></i> 默认
                    </button>
                    <button class="add-btn" @click="createNewPreset" :disabled="!localConfig.enabled">
                      <i class="fas fa-plus"></i> 创建预设
                    </button>
                  </div>
                </div>

                <div class="variables-list-container">
                  <div class="preset-list">
                    <div 
                      v-for="preset in localConfig.presets" 
                      :key="preset.id" 
                      class="preset-item"
                      :class="{ active: localConfig.activePresetId === preset.id }"
                    >
                      <div class="preset-info">
                        <span class="preset-name" v-if="!preset.isEditingName" @dblclick="startEditPresetName(preset)">{{ preset.name }}</span>
                        <input 
                          v-else
                          v-model="preset.name" 
                          class="var-input name-input"
                          @blur="finishEditPresetName(preset)"
                          @keyup.enter="finishEditPresetName(preset)"
                          autoFocus
                        />
                        <span class="preset-count">{{ preset.worldBooks?.length || 0 }} 个条目</span>
                      </div>
                      
                      <div class="preset-actions">
                         <button 
                          class="icon-action-btn check-btn" 
                          :class="{ active: localConfig.activePresetId === preset.id }"
                          @click="activatePreset(preset.id)"
                          title="使用此预设"
                        >
                          <i class="fas fa-check"></i>
                        </button>
                        <button 
                          class="icon-action-btn edit-btn" 
                          @click="editPreset(preset)"
                          title="编辑条目"
                        >
                          <i class="fas fa-edit"></i>
                        </button>
                        <button 
                          class="icon-action-btn export-btn" 
                          @click="exportPreset(preset)"
                          title="导出"
                        >
                          <i class="fas fa-file-export"></i>
                        </button>
                        <button 
                          class="icon-action-btn delete-btn" 
                          @click="deletePreset(preset.id)"
                          title="删除"
                          :disabled="localConfig.presets.length <= 1"
                        >
                          <i class="fas fa-trash-alt"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 2.2 条目编辑视图 -->
              <div v-else class="entry-edit-view">
                <div class="section-header">
                  <button class="icon-btn back-icon" @click="editingPreset = null">
                    <i class="fas fa-arrow-left"></i>
                  </button>
                  <span class="section-title">{{ editingPreset.name }}</span>
                  <div class="header-actions">
                    <button class="add-btn" @click="addBookEntry" :disabled="!localConfig.enabled">
                      <i class="fas fa-plus"></i> 新增条目
                    </button>
                  </div>
                </div>

                <div class="variables-list-container">
                  <div class="prompt-entries-list">
                    <div 
                      v-for="(book, index) in editingPreset.worldBooks" 
                      :key="book.id || index" 
                      class="prompt-entry-item"
                      :class="{ collapsed: book._collapsed }"
                    >
                      <!-- 条目头部 -->
                      <div class="entry-header">
                        <div class="entry-drag-handle"><i class="fas fa-grip-vertical"></i></div>
                        
                        <!-- 开关 -->
                        <div class="switch-wrapper">
                          <label class="switch">
                            <input type="checkbox" v-model="book.enabled">
                            <span class="slider round"></span>
                          </label>
                        </div>
                        
                        <div class="entry-title-wrapper">
                          <i
                            class="fas fa-lightbulb entry-icon"
                            :class="book.triggerMode === 'green' ? 'is-green' : 'is-blue'"
                          ></i>
                          <input
                            v-model="book.name"
                            class="entry-name-input"
                            placeholder="条目名称"
                          />
                        </div>
                        
                        <div class="entry-controls">
                          <button class="icon-btn" @click="moveEntry(index, -1)" :disabled="index === 0">
                            <i class="fas fa-arrow-up"></i>
                          </button>
                          <button class="icon-btn" @click="moveEntry(index, 1)" :disabled="index === editingPreset.worldBooks.length - 1">
                            <i class="fas fa-arrow-down"></i>
                          </button>
                          <button class="icon-btn" @click="openFullScreenEdit(book)" title="全屏编辑">
                            <i class="fas fa-expand-alt"></i>
                          </button>
                          <button class="icon-btn" @click="toggleCollapse(book)">
                            <i class="fas" :class="book._collapsed ? 'fa-angle-down' : 'fa-angle-up'"></i>
                          </button>
                          <button class="delete-btn" @click="removeBookEntry(index)">
                            <i class="fas fa-trash-alt"></i>
                          </button>
                        </div>
                      </div>
                      
                      <!-- 条目内容 (可折叠) -->
                      <div v-show="!book._collapsed" class="entry-content-area">
                         <div class="entry-trigger-panel">
                           <div class="entry-trigger-field">
                             <label class="entry-trigger-label">触发模式</label>
                             <select v-model="book.triggerMode" class="var-input entry-trigger-select">
                               <option v-for="option in triggerModeOptions" :key="option.value" :value="option.value">
                                 {{ option.label }}
                               </option>
                             </select>
                           </div>

                           <div v-if="book.triggerMode === 'green'" class="entry-trigger-field">
                             <label class="entry-trigger-label">绿灯关键词（每行 / 逗号分隔）</label>
                             <textarea
                               :value="formatTriggerKeywords(book.keywords)"
                               class="var-input prompt-textarea entry-trigger-keywords"
                               placeholder="例如：战斗, 受伤, 升级"
                               rows="3"
                               @input="updateTriggerKeywords(book, $event.target.value)"
                             ></textarea>
                           </div>
                         </div>

                         <textarea
                            v-model="book.content"
                            class="var-input prompt-textarea"
                            placeholder="输入系统指令内容..."
                            rows="4"
                          ></textarea>
                      </div>
                    </div>
                    
                    <div v-if="!editingPreset.worldBooks.length" class="empty-tip">
                      <span>暂无条目，请点击右上角添加</span>
                    </div>
                  </div>
                </div>
              </div>
              
              <!-- 隐藏的文件输入框 -->
              <input 
                type="file" 
                ref="importFileInput" 
                accept=".json" 
                style="display: none" 
                @change="handleImportFile"
              />
            </template>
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
      </div>
    </div>
  </Transition>
    
    <!-- 全屏编辑弹窗 -->
    <div v-if="fullScreenEditingBook" class="fullscreen-edit-overlay">
      <div class="fullscreen-edit-modal">
        <div class="fullscreen-header">
          <h3>编辑: {{ fullScreenEditingBook.name }}</h3>
          <button class="icon-btn" @click="closeFullScreenEdit">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="fullscreen-body">
          <textarea 
            v-model="fullScreenEditingBook.content" 
            class="fullscreen-textarea"
            placeholder="输入详细的 Prompt 内容..."
          ></textarea>
        </div>
        <div class="fullscreen-footer">
          <button class="action-btn next-btn" @click="closeFullScreenEdit">
            <span>完成</span>
            <i class="fas fa-check"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- 数据快照帮助弹窗 -->
    <Transition name="fade">
      <div v-if="showSnapshotHelp" class="placeholder-help-overlay" @click.self="showSnapshotHelp = false">
        <div class="placeholder-help-modal snapshot-help">
          <div class="card-border"></div>
          <div class="card-frame">
            <div class="frame-corner corner-tl"></div>
            <div class="frame-corner corner-tr"></div>
            <div class="frame-corner corner-bl"></div>
            <div class="frame-corner corner-br"></div>
          </div>

          <div class="help-modal-header">
            <div class="header-icon small">
              <i class="fas fa-database"></i>
            </div>
            <div class="help-title-group">
              <span class="help-title">全局变量说明</span>
              <span class="help-subtitle">GLOBAL VARIABLES</span>
            </div>
            <button class="close-btn" @click="showSnapshotHelp = false">
              <i class="fas fa-times"></i>
            </button>
          </div>
          
          <div class="help-modal-content">
            <div class="help-section">
              <h4 class="help-section-title">
                <div class="title-icon"><i class="fas fa-list"></i></div>
                <span>常用宏变量</span>
              </h4>
              <div class="table-list">
                <div class="table-item"><code v-pre>{{STATUS}}</code> - 完整变量系统快照 (JSON)</div>
                <div class="table-item"><code v-pre>{{contentN}}</code> - 最近 N 个对话块（含玩家输入与剧情输出，首轮可含初始人生历程，例如 <span v-pre>{{content3}}</span>）</div>
                <div class="table-item"><code v-pre>{{世界书名字}}</code> - 插入指定世界书的内容 (即使未启用)</div>
                <div class="table-item"><code v-pre>{{nuserinput}}</code> - 用户最新输入的内容</div>
                <div class="table-item"><code v-pre>{{GEOGRAPHY}}</code> - 当前地理信息</div>
              </div>
            </div>
            
            <div class="help-section">
              <h4 class="help-section-title">
                <div class="title-icon"><i class="fas fa-folder-tree"></i></div>
                <span>数据结构 (RFC 6902 兼容)</span>
              </h4>
              <div class="table-list">
                <div class="table-item"><code>player</code> - 玩家数据 (name, attributes, talents...)</div>
                <div class="table-item"><code>npcs</code> - NPC 数据 (name/race/level/favorability/thoughts/items/location)</div>
                <div class="table-item"><code>inventory</code> - 物品列表 [{ name, description, effect, count }]</div>
                <div class="table-item"><code>skills</code> - 技能列表 [{ 技能名称, 技能类型, 技能等级, 技能熟练度, 技能描述, 技能效果, 吟唱时间 }]</div>
                <div class="table-item"><code>player.quests</code> - 任务列表 [{ 任务名字, 任务类型, 任务内容, 任务奖励, 任务颜色 }]（兼容 <code>quest</code>/<code>任务</code>/<code>任务列表</code>）</div>
                <div class="table-item"><code>time</code> - 当前时间</div>
                <div class="table-item"><code>location</code> - 当前位置 { region, subRegion, detail, coordinates }</div>
              </div>
            </div>
            
            <div class="help-section">
              <h4 class="help-section-title">
                <div class="title-icon"><i class="fas fa-code"></i></div>
                <span>JSON Patch 示例</span>
              </h4>
              <div class="code-example">
                <code>[</code><br/>
                <code>  {"op":"replace","path":"/player/attributes/HP","value":80},</code><br/>
                <code>  {"op":"add","path":"/inventory/-","value":{"name":"药水","description":"恢复体力","effect":"HP+50","count":1}},</code><br/>
                <code>  {"op":"add","path":"/npcs/guide","value":{"name":"向导","race":"精灵","level":5}}</code><br/>
                <code>]</code>
              </div>
            </div>
            
            <div class="help-tip">
              <i class="fas fa-lightbulb"></i>
              <span>AI 使用 &lt;variables&gt;[...]&lt;/variables&gt; 标签输出 JSON Patch 操作来更新数据。</span>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 全局占位符帮助弹窗 -->
    <Transition name="fade">
      <div v-if="showPlaceholderHelp" class="placeholder-help-overlay" @click.self="showPlaceholderHelp = false">
        <div class="placeholder-help-modal">
          <!-- 装饰边框 -->
          <div class="card-border"></div>
          <div class="card-frame">
            <div class="frame-corner corner-tl"></div>
            <div class="frame-corner corner-tr"></div>
            <div class="frame-corner corner-bl"></div>
            <div class="frame-corner corner-br"></div>
          </div>

          <div class="help-modal-header">
            <div class="header-icon small">
              <i class="fas fa-info-circle"></i>
            </div>
            <div class="help-title-group">
              <span class="help-title">全局变量说明</span>
              <span class="help-subtitle">GLOBAL VARIABLES</span>
            </div>
            <div class="header-decoration-small">
              <span class="deco-line"></span>
              <span class="deco-diamond"></span>
              <span class="deco-line"></span>
            </div>
            <button class="close-btn" @click="showPlaceholderHelp = false">
              <i class="fas fa-times"></i>
            </button>
          </div>
          
          <div class="help-modal-content">
            <div class="help-section">
              <h4 class="help-section-title">
                <div class="title-icon"><i class="fas fa-id-card"></i></div>
                <span>角色状态信息</span>
              </h4>
              <div class="placeholder-list">
                <div class="placeholder-item compact">
                  <code class="placeholder-code" v-pre>{{STATUS}}</code>
                  <span class="placeholder-desc">包含 Player/NPCs/Inventory/Quests 等完整 JSON 快照</span>
                </div>
              </div>
            </div>
            
            <div class="help-section">
              <h4 class="help-section-title">
                <div class="title-icon"><i class="fas fa-keyboard"></i></div>
                <span>用户最新输入</span>
              </h4>
              <div class="placeholder-list">
                <div class="placeholder-item compact">
                  <code class="placeholder-code" v-pre>{{nuserinput}}</code>
                  <span class="placeholder-desc">获取用户最近一次的输入内容</span>
                </div>
              </div>
            </div>
            
            <div class="help-section">
              <h4 class="help-section-title">
                <div class="title-icon"><i class="fas fa-globe"></i></div>
                <span>当前地理信息</span>
              </h4>
              <div class="placeholder-list">
                <div class="placeholder-item compact">
                  <code class="placeholder-code" v-pre>{{GEOGRAPHY}}</code>
                  <span class="placeholder-desc">获取当前坐标与区域地理情况</span>
                </div>
              </div>
            </div>
            
            <div class="help-section">
              <h4 class="help-section-title">
                <div class="title-icon"><i class="fas fa-book"></i></div>
                <span>冒险纪行正文内容</span>
              </h4>
              <div class="placeholder-list">
                <div class="placeholder-item compact">
                  <code class="placeholder-code" v-pre>{{contentN}}</code>
                  <span class="placeholder-desc">最近的 N 个对话块（含玩家输入/剧情输出，首轮可含初始人生历程）</span>
                </div>
              </div>
            </div>
            
            <div class="help-tip">
              <i class="fas fa-lightbulb"></i>
              <span>提示：在变量更新提示词中使用这些占位符，系统会自动替换为对应的实际内容。</span>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, reactive, watch, computed, toRaw } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import { exportFile } from '../utils/export-file'
import { useDialog } from '../composables/useDialog'
import { useVariableSystem } from '../composables/useVariableSystem'
import { useNotification } from '../composables/useNotification'
import { normalizeWorldEventList } from '../utils/world-events'
import {
  getDlcVariableDisplayName,
  mapDlcVariablePath
} from '../utils/dlc-variable-design'
import startBg from '../assets/start_bg.jpg'
import { formatPresetKeywordsForTextarea, normalizePresetEntryForImport, normalizePresetKeywords } from '../utils/preset-trigger'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'save', 'open-docs'])
const store = useAppStore()
const dialog = useDialog()
const variableSystem = useVariableSystem()
const notification = useNotification()
const dlcVariableDesign = computed(() => store.config?.variableSystem?.dlcVariableDesign || null)

const localConfig = reactive({
  enabled: false,
  presets: [], // 预设列表
  activePresetId: null, // 当前激活的预设ID
  apiPresetId: null // API 预设 ID
})

const variables = ref([])
const activeTab = ref('variables') // 'variables' | 'prompts' | 'characters' | 'character_detail'
const editingPreset = ref(null)
const importFileInput = ref(null)
const fullScreenEditingBook = ref(null)
const showPlaceholderHelp = ref(false)
const selectedCharacter = ref(null) // 当前选中的人物（用于编辑）
const characterDeedsText = ref('')
const worldEvents = ref([])
const triggerModeOptions = [
  { value: 'blue', label: '蓝灯（常驻触发）' },
  { value: 'green', label: '绿灯（关键词触发）' }
]

// --- 数据快照系统 ---
const snapshotData = ref({}) // 完整的变量快照数据
const showSnapshotHelp = ref(false) // 显示快照帮助
const expandedLayerId = ref(null) // 当前展开的层ID
const layerEditTexts = reactive({}) // 历史快照编辑用的文本缓冲 { [layerId]: string }
const layerModified = reactive({}) // 快照是否被修改 { [layerId]: boolean }
const snapshotLayersVersion = ref(0) // 手动刷新触发器

function buildSnapshotLayers() {
  const layers = []
  
  // 1. 添加初始快照（第0层，不可删除）
  const initialSnapshot = store.gameGlobalVars.find(v => v.name === 'initialSnapshot')?.value
  const initialSnapshotTime = store.gameGlobalVars.find(v => v.name === 'initialSnapshotTime')?.value
  if (initialSnapshot) {
    layers.push({
      id: 'initial',
      msgIndex: -1, // 特殊标记，表示这是初始快照
      snapshot: initialSnapshot,
      snapshotTime: initialSnapshotTime || Date.now(),
      isInitial: true, // 标记为初始快照，不可删除
      content: '角色创建时的初始状态'
    })
  }
  
  // 2. 添加历史消息中的快照
  // 直接从 toRaw 底层读取最新数据，绕过 Vue proxy 缓存
  const rawVars = toRaw(store.gameGlobalVars)
  let runtimeStateValue = null
  for (let i = 0; i < rawVars.length; i++) {
    const entry = rawVars[i]
    if (entry && (entry.name === 'runtimeState' || toRaw(entry).name === 'runtimeState')) {
      runtimeStateValue = toRaw(entry).value || entry.value
      break
    }
  }
  if (runtimeStateValue?.storyHistory) {
    const history = runtimeStateValue.storyHistory
    history
      .filter(msg => msg.snapshot && msg.role === 'assistant')
      .forEach(msg => {
        layers.push({
          id: msg.id || layers.length,
          msgIndex: history.indexOf(msg),
          snapshot: msg.snapshot,
          snapshotTime: msg.snapshotTime || Date.now(),
          isInitial: false,
          content: msg.content?.substring(0, 50) + '...'
        })
      })
  }
  
  return layers
}

// 获取带快照的消息层列表
const snapshotLayers = computed(() => {
  // 依赖这两个响应式值来触发重算
  Number(store.runtimeStoryHistoryVersion || 0)
  Number(snapshotLayersVersion.value)
  return buildSnapshotLayers()
})

const SNAPSHOT_RANGE_SIZE = 20
const selectedSnapshotRange = ref('')
const snapshotLayersReversed = computed(() => [...snapshotLayers.value].reverse())

function getAgentState() {
  const activePanelIdMap = {
    variables: 'settings.variable.variables',
    prompts: 'settings.variable.prompts',
    characters: 'settings.variable.characters',
    character_detail: 'settings.variable.character_detail'
  }

  const groups = [
    {
      label: '变量系统页签',
      items: [
        { name: '变量列表', description: '查看与编辑全局变量' },
        { name: '提示词', description: '管理变量系统预设与提示词' },
        { name: '角色列表', description: '查看变量系统中的人物列表' }
      ]
    }
  ]

  if (activeTab.value === 'characters' && Array.isArray(snapshotData.value?.characters)) {
    groups.push({
      label: '角色列表',
      items: snapshotData.value.characters.slice(0, 12).map((item) => ({
        name: item?.姓名 || item?.name || item?.id || '未命名角色'
      }))
    })
  } else if (activeTab.value === 'character_detail' && selectedCharacter.value) {
    groups.push({
      label: '当前角色详情',
      items: [
        { name: selectedCharacter.value?.姓名 || selectedCharacter.value?.name || selectedCharacter.value?.id || '未命名角色', description: '当前正在编辑的人物详情' }
      ]
    })
  }

  return {
    activePanelId: activePanelIdMap[activeTab.value] || 'settings.variable.variables',
    activePanelLabel: activeTab.value === 'prompts'
      ? '变量系统-提示词页'
      : activeTab.value === 'characters'
        ? '变量系统-角色列表'
        : activeTab.value === 'character_detail'
          ? '变量系统-角色详情'
          : '变量系统-变量页',
    activeTab: activeTab.value,
    currentCharacterName: selectedCharacter.value?.姓名 || selectedCharacter.value?.name || '',
    groups
  }
}

function switchTabForAgent(tab = 'variables') {
  const text = String(tab || '').trim().toLowerCase()
  if (['prompts', 'prompt', '提示词'].includes(text)) {
    activeTab.value = 'prompts'
    return '已切换到变量系统-提示词页。'
  }
  if (['characters', 'character', 'roles', '角色', '人物'].includes(text)) {
    activeTab.value = 'characters'
    return '已切换到变量系统-角色列表。'
  }
  if (['character_detail', 'character-detail', 'detail', '详情', '角色详情', '人物详情'].includes(text)) {
    activeTab.value = 'character_detail'
    return '已切换到变量系统-角色详情。'
  }
  activeTab.value = 'variables'
  return '已切换到变量系统-变量页。'
}

defineExpose({
  getAgentState,
  switchTabForAgent,
  getSnapshotLayersForAgent: getAgentSnapshotLayersData,
  readSnapshotLayerForAgent,
  updateSnapshotLayerForAgent,
  patchSnapshotLayerForAgent,
  applyLatestSnapshotLayerForAgent
})

function buildSnapshotLayerSummaryText(layer, index, latestLayerId = snapshotLayers.value[snapshotLayers.value.length - 1]?.id || null) {
  const latestTag = layer.id === latestLayerId ? '（最新层）' : ''
  const initialTag = layer.isInitial ? '（初始）' : ''
  return `[${index}] ${getLayerDisplayName(layer)}${initialTag}${latestTag} | ${formatLayerTime(layer.snapshotTime)} | ${getLayerPreview(layer.snapshot)}`
}

function buildSnapshotLayerCandidate(layer, layerIndex, latestLayerId = snapshotLayers.value[snapshotLayers.value.length - 1]?.id || null) {
  return {
    layer,
    layerId: layer.id,
    layerIndex,
    displayName: getLayerDisplayName(layer),
    isInitial: layer.isInitial === true,
    isLatest: layer.id === latestLayerId,
    snapshotTime: layer.snapshotTime || null,
    preview: getLayerPreview(layer.snapshot),
    summaryText: buildSnapshotLayerSummaryText(layer, layerIndex, latestLayerId)
  }
}

function listSnapshotLayerCandidates() {
  const layers = snapshotLayers.value
  const latestLayerId = layers[layers.length - 1]?.id || null
  return layers.map((layer, index) => buildSnapshotLayerCandidate(layer, index, latestLayerId))
}

function formatSnapshotLayerCandidateList(candidates = [], limit = 12) {
  const list = Array.isArray(candidates) ? candidates : []
  const visibleLines = list.slice(0, limit).map(item => item.summaryText)
  if (list.length > limit) {
    visibleLines.push(`… 还有 ${list.length - limit} 层候选`)
  }
  return visibleLines.join('\n')
}

function getSnapshotLayerPatternText(value = '') {
  return String(value ?? '').trim()
}

function normalizeSnapshotLayerLocatorText(value = '') {
  return getSnapshotLayerPatternText(value).replace(/\s+/g, '')
}

function getSnapshotLayerContentText(layer = null) {
  try {
    return JSON.stringify(layer?.snapshot ?? null, null, 2)
  } catch (error) {
    return ''
  }
}

function createSnapshotLayerLocatorError(message = '', data = null) {
  const error = new Error(message || '变量快照层定位失败。')
  if (data && typeof data === 'object') {
    error.data = data
  }
  return error
}

function createSnapshotLayerRegex(pattern = '', fieldLabel = '正则') {
  const rawPattern = getSnapshotLayerPatternText(pattern)
  if (!rawPattern) return null
  try {
    const directPatternMatch = rawPattern.match(/^\/([\s\S]+)\/([a-z]*)$/i)
    const source = directPatternMatch ? directPatternMatch[1] : rawPattern
    const flags = directPatternMatch
      ? Array.from(new Set(`${directPatternMatch[2]}u`.split(''))).join('')
      : 'iu'
    return new RegExp(source, flags)
  } catch (error) {
    throw createSnapshotLayerLocatorError(
      `${fieldLabel} 无效：${rawPattern}`,
      {
        invalidPattern: rawPattern,
        reason: error?.message || ''
      }
    )
  }
}

function getAgentSnapshotLayersData() {
  const candidates = listSnapshotLayerCandidates()
  return {
    layers: candidates.map(({ layer, ...item }) => item),
    summaryText: candidates.map(item => item.summaryText).join('\n'),
    operationHint: '后续定位优先复用 layerId；也支持 layerIndex、displayName，以及 displayNamePattern / previewPattern / contentPattern 三类正则定位。正则命中多层时会返回候选层列表。'
  }
}

function resolveSnapshotLayerForAgent(payload = {}) {
  const layerId = String(payload?.layerId || '').trim()
  const displayName = String(payload?.displayName || '').trim()
  const layerIndex = Number.isInteger(Number(payload?.layerIndex)) ? Number(payload.layerIndex) : -1
  const displayNamePattern = getSnapshotLayerPatternText(payload?.displayNamePattern)
  const previewPattern = getSnapshotLayerPatternText(payload?.previewPattern)
  const contentPattern = getSnapshotLayerPatternText(payload?.contentPattern)
  const candidates = listSnapshotLayerCandidates()
  const latestCandidate = candidates[candidates.length - 1] || null

  if (layerId === 'latest') {
    if (!latestCandidate) {
      throw createSnapshotLayerLocatorError('当前没有可用的最新快照层。')
    }
    return {
      layer: latestCandidate.layer,
      layerIndex: latestCandidate.layerIndex,
      matchedBy: 'layerId',
      candidate: latestCandidate
    }
  }

  let resolvedCandidate = null
  let matchedBy = ''

  if (layerId) {
    resolvedCandidate = candidates.find(item => item.layerId === layerId) || null
    if (resolvedCandidate) {
      matchedBy = 'layerId'
    }
  }

  if (!resolvedCandidate && layerIndex >= 0 && layerIndex < candidates.length) {
    resolvedCandidate = candidates[layerIndex]
    matchedBy = 'layerIndex'
  }

  if (!resolvedCandidate && displayName) {
    const normalizedDisplayName = normalizeSnapshotLayerLocatorText(displayName)
    resolvedCandidate = candidates.find(item => (
      normalizeSnapshotLayerLocatorText(item.displayName) === normalizedDisplayName
    )) || null
    if (resolvedCandidate) {
      matchedBy = 'displayName'
    }
  }

  if (!resolvedCandidate && (displayNamePattern || previewPattern || contentPattern)) {
    let matchedCandidates = [...candidates]
    const appliedPatterns = []

    if (displayNamePattern) {
      const regex = createSnapshotLayerRegex(displayNamePattern, 'displayNamePattern')
      appliedPatterns.push(`displayNamePattern=/${displayNamePattern}/`)
      matchedCandidates = matchedCandidates.filter(item => regex.test(item.displayName))
    }

    if (previewPattern) {
      const regex = createSnapshotLayerRegex(previewPattern, 'previewPattern')
      appliedPatterns.push(`previewPattern=/${previewPattern}/`)
      matchedCandidates = matchedCandidates.filter(item => regex.test(item.preview))
    }

    if (contentPattern) {
      const regex = createSnapshotLayerRegex(contentPattern, 'contentPattern')
      appliedPatterns.push(`contentPattern=/${contentPattern}/`)
      matchedCandidates = matchedCandidates.filter(item => regex.test(getSnapshotLayerContentText(item.layer)))
    }

    if (matchedCandidates.length === 1) {
      resolvedCandidate = matchedCandidates[0]
      matchedBy = 'pattern'
    } else if (matchedCandidates.length > 1) {
      throw createSnapshotLayerLocatorError(
        `正则定位命中了多个快照层，请改用更精确的 layerId、layerIndex、displayName，或收窄正则条件。\n\n候选层如下：\n${formatSnapshotLayerCandidateList(matchedCandidates)}`,
        {
          candidateLayers: matchedCandidates.map(({ layer, ...item }) => item),
          appliedPatterns
        }
      )
    } else {
      throw createSnapshotLayerLocatorError(
        `未找到匹配的快照层。已尝试 ${appliedPatterns.join('，')}。请先读取变量快照层列表，再改用更精确的 layerId、layerIndex、displayName 或正则条件。`,
        {
          candidateLayers: candidates.map(({ layer, ...item }) => item),
          appliedPatterns
        }
      )
    }
  }

  if (!resolvedCandidate) {
    throw createSnapshotLayerLocatorError(
      '未找到目标快照层，请提供正确的 layerId、layerIndex、displayName，或使用 displayNamePattern / previewPattern / contentPattern。',
      {
        candidateLayers: candidates.map(({ layer, ...item }) => item)
      }
    )
  }

  return {
    layer: resolvedCandidate.layer,
    layerIndex: resolvedCandidate.layerIndex,
    matchedBy,
    candidate: resolvedCandidate
  }
}

async function readSnapshotLayerForAgent(payload = {}) {
  const { layer, layerIndex, matchedBy, candidate } = resolveSnapshotLayerForAgent(payload)
  return {
    layerId: layer.id,
    layerIndex,
    displayName: getLayerDisplayName(layer),
    isInitial: layer.isInitial === true,
    isLatest: isLatestSnapshotLayer(layer),
    snapshotTime: layer.snapshotTime || null,
    preview: candidate?.preview || getLayerPreview(layer.snapshot),
    matchedBy: matchedBy || '',
    summaryText: candidate?.summaryText || buildSnapshotLayerSummaryText(layer, layerIndex),
    snapshotJson: JSON.parse(JSON.stringify(layer.snapshot))
  }
}

async function updateSnapshotLayerForAgent(payload = {}) {
  const { layer } = resolveSnapshotLayerForAgent(payload)
  if (payload?.snapshotJson == null) {
    throw new Error('缺少 snapshotJson，无法整层覆盖快照。')
  }
  const nextSnapshot = JSON.parse(JSON.stringify(payload.snapshotJson))
  variableSystem.validateSnapshotRootShape(nextSnapshot)
  writeLayerSnapshot(layer, nextSnapshot)
  await store.saveGame()
  loadSnapshot()
  syncExpandedLayerEditorState()
  return {
    success: true,
    layerId: layer.id,
    isLatest: isLatestSnapshotLayer(layer),
    message: isLatestSnapshotLayer(layer) ? '最新层快照已整层更新。' : '历史层快照已整层更新。'
  }
}

async function patchSnapshotLayerForAgent(payload = {}) {
  const { layer } = resolveSnapshotLayerForAgent(payload)
  const path = String(payload?.path || '').trim()
  const operation = String(payload?.operation || 'set').trim().toLowerCase()
  if (!path.startsWith('/')) {
    throw new Error('path 必须使用 JSON Pointer 格式，并以 / 开头。')
  }
  const nextSnapshot = variableSystem.applySnapshotPathOperation(
    getLayerSnapshotClone(layer),
    path,
    operation,
    payload?.value
  )
  variableSystem.validateSnapshotRootShape(nextSnapshot)
  writeLayerSnapshot(layer, nextSnapshot)
  await store.saveGame()
  loadSnapshot()
  syncExpandedLayerEditorState()
  return {
    success: true,
    layerId: layer.id,
    isLatest: isLatestSnapshotLayer(layer),
    message: isLatestSnapshotLayer(layer)
      ? '最新层快照已按路径修改。'
      : '历史层快照已按路径修改。'
  }
}

async function applyLatestSnapshotLayerForAgent(payload = {}) {
  const { layer } = resolveSnapshotLayerForAgent({ ...payload, layerId: payload?.layerId || 'latest' })
  if (!isLatestSnapshotLayer(layer)) {
    throw new Error('只有最新层支持修改后直接加载。')
  }

  let nextSnapshot = null
  if (payload?.snapshotJson != null) {
    nextSnapshot = JSON.parse(JSON.stringify(payload.snapshotJson))
    variableSystem.validateSnapshotRootShape(nextSnapshot)
  } else {
    const path = String(payload?.path || '').trim()
    const operation = String(payload?.operation || 'set').trim().toLowerCase()
    if (!path.startsWith('/')) {
      throw new Error('path 必须使用 JSON Pointer 格式，并以 / 开头。')
    }
    nextSnapshot = variableSystem.applySnapshotPathOperation(
      getLayerSnapshotClone(layer),
      path,
      operation,
      payload?.value
    )
    variableSystem.validateSnapshotRootShape(nextSnapshot)
  }

  writeLayerSnapshot(layer, nextSnapshot)
  variableSystem.restoreSnapshot(nextSnapshot)
  await store.saveGame()
  loadSnapshot()
  syncExpandedLayerEditorState()
  dispatchAppliedSnapshotRuntimeEvent(nextSnapshot, 'latest_snapshot')
  return {
    success: true,
    layerId: layer.id,
    isLatest: true,
    message: '最新层快照已修改并加载为当前状态。'
  }
}

const snapshotRangeOptions = computed(() => {
  const totalLayers = snapshotLayers.value.length
  if (!totalLayers) return []

  const options = []
  for (let start = 1; start <= totalLayers; start += SNAPSHOT_RANGE_SIZE) {
    const end = Math.min(start + SNAPSHOT_RANGE_SIZE - 1, totalLayers)
    options.push({
      value: `${start}-${end}`,
      label: `${start}-${end}`,
      start,
      end
    })
  }
  return options
})

const visibleSnapshotLayers = computed(() => {
  if (!selectedSnapshotRange.value) return snapshotLayersReversed.value
  const selected = snapshotRangeOptions.value.find(opt => opt.value === selectedSnapshotRange.value)
  if (!selected) return snapshotLayersReversed.value

  return snapshotLayersReversed.value.filter(layer => {
    const layerOrder = snapshotLayers.value.indexOf(layer) + 1
    return layerOrder >= selected.start && layerOrder <= selected.end
  })
})

const displayedSnapshotCount = computed(() => visibleSnapshotLayers.value.length)

watch(snapshotRangeOptions, (options) => {
  if (!options.length) {
    selectedSnapshotRange.value = ''
    return
  }
  const exists = options.some(opt => opt.value === selectedSnapshotRange.value)
  if (!exists) {
    selectedSnapshotRange.value = options[options.length - 1].value
  }
}, { immediate: true })

function setLayerEditorState(layer, snapshot = layer?.snapshot) {
  if (!layer?.id) return
  layerEditTexts[layer.id] = formatJson(snapshot)
  layerModified[layer.id] = false
}

function ensureLayerEditorState(layer) {
  if (!layer?.id) return
  if (layerEditTexts[layer.id] == null) {
    setLayerEditorState(layer, layer.snapshot)
    return
  }
  if (layerModified[layer.id] == null) {
    layerModified[layer.id] = false
  }
}

function syncExpandedLayerEditorState() {
  if (!expandedLayerId.value) return
  const layer = snapshotLayers.value.find(item => item.id === expandedLayerId.value)
  if (!layer) return
  setLayerEditorState(layer, layer.snapshot)
}

function toggleLayerExpand(layerId) {
  if (expandedLayerId.value === layerId) {
    expandedLayerId.value = null
  } else {
    expandedLayerId.value = layerId
    const layer = snapshotLayers.value.find(l => l.id === layerId)
    if (layer) {
      ensureLayerEditorState(layer)
    }
  }
}

watch(visibleSnapshotLayers, (layers) => {
  if (expandedLayerId.value && !layers.some(layer => layer.id === expandedLayerId.value)) {
    expandedLayerId.value = null
  }
})

function getLayerDisplayName(layer) {
  if (!layer) return '未知层'
  if (layer.isInitial) return '初始状态'
  
  // 对于历史消息，计算其在所有 assistant 消息中的真实索引 (层数)
  const runtimeState = getRuntimeStateVar()
  const history = runtimeState?.storyHistory || []
  let realIndex = 0
  
  for (let i = 0; i <= layer.msgIndex; i++) {
    if (history[i]?.role === 'assistant') {
      realIndex++
    }
  }
  
  if (realIndex <= 0) return '历史层'
  return `第 ${realIndex} 层`
}

function formatLayerTime(timestamp) {
  if (!timestamp) return '未知时间'
  const date = new Date(timestamp)
  return `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`
}

function getSnapshotKeyByCanonicalPath(canonicalPath = '') {
  const mappedPath = mapDlcVariablePath(canonicalPath, dlcVariableDesign.value, 'toAlias')
  return String(mappedPath || canonicalPath)
    .split('/')
    .filter(Boolean)
    .at(-1) || ''
}

function getLayerPreview(snapshot) {
  if (!snapshot?.player) return '无数据'
  const attributeKey = getSnapshotKeyByCanonicalPath('/player/属性')
  const hpKey = getSnapshotKeyByCanonicalPath('/player/属性/HP')
  const mpKey = getSnapshotKeyByCanonicalPath('/player/属性/MP')
  const attrs = snapshot.player?.[attributeKey] || snapshot.player?.属性 || {}
  const hp = attrs?.[hpKey] ?? attrs?.HP ?? attrs?.hp ?? '?'
  const mp = attrs?.[mpKey] ?? attrs?.MP ?? attrs?.mp ?? '?'
  const hpLabel = getDlcVariableDisplayName(dlcVariableDesign.value, '/player/属性/HP', 'HP')
  const mpLabel = getDlcVariableDisplayName(dlcVariableDesign.value, '/player/属性/MP', 'MP')
  return `${hpLabel}:${hp} ${mpLabel}:${mp}`
}

// --- 计算属性 ---
const characterList = computed(() => {
  // 使用 useVariableSystem 中的新方法获取所有人物，包含玩家
  return variableSystem.getAllCharacters()
})

function stringifyJsonEditor(value, fallback) {
  try {
    return JSON.stringify(value ?? fallback, null, 2)
  } catch (e) {
    return JSON.stringify(fallback, null, 2)
  }
}

// 种族特性JSON编辑的计算属性
const raceTraitsJson = computed({
  get() {
    if (!selectedCharacter.value) return ''
    const traits = selectedCharacter.value.种族特性 || selectedCharacter.value.raceTraits || []
    return stringifyJsonEditor(Array.isArray(traits) ? traits : [], [])
  },
  set(val) {
    if (!selectedCharacter.value) return
    try {
      const parsed = JSON.parse(val)
      if (Array.isArray(parsed)) {
        selectedCharacter.value.种族特性 = parsed
      }
    } catch (e) {
      // 输入无效JSON时不更新
    }
  }
})

const talentsJson = computed({
  get() {
    if (!selectedCharacter.value) return '[]'
    return stringifyJsonEditor(selectedCharacter.value.天赋 || [], [])
  },
  set(val) {
    if (!selectedCharacter.value) return
    try {
      const parsed = JSON.parse(val)
      if (Array.isArray(parsed)) {
        selectedCharacter.value.天赋 = parsed
      }
    } catch (e) {
      // 输入无效JSON时不更新
    }
  }
})

const skillsJson = computed({
  get() {
    if (!selectedCharacter.value) return '[]'
    return stringifyJsonEditor(selectedCharacter.value.技能列表 || [], [])
  },
  set(val) {
    if (!selectedCharacter.value) return
    try {
      const parsed = JSON.parse(val)
      if (Array.isArray(parsed)) {
        selectedCharacter.value.技能列表 = parsed
      }
    } catch (e) {
      // 输入无效JSON时不更新
    }
  }
})

const itemsJson = computed({
  get() {
    if (!selectedCharacter.value) return '[]'
    return stringifyJsonEditor(selectedCharacter.value.物品列表 || [], [])
  },
  set(val) {
    if (!selectedCharacter.value) return
    try {
      const parsed = JSON.parse(val)
      if (Array.isArray(parsed)) {
        selectedCharacter.value.物品列表 = parsed
      }
    } catch (e) {
      // 输入无效JSON时不更新
    }
  }
})

const equipmentJson = computed({
  get() {
    if (!selectedCharacter.value) return '{}'
    return stringifyJsonEditor(selectedCharacter.value.装备列表 || {}, {})
  },
  set(val) {
    if (!selectedCharacter.value) return
    try {
      const parsed = JSON.parse(val)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        selectedCharacter.value.装备列表 = parsed
      }
    } catch (e) {
      // 输入无效JSON时不更新
    }
  }
})

function formatAttributes(attrs) {
  if (!attrs) return {}
  // 只展示前 8 个重要属性
  const importantKeys = ['HP', 'MP', '体质', '法力', '力量', '敏捷', '智力', '金币', '精神', '魅力']
  const result = {}
  let count = 0
  
  for (const key of importantKeys) {
    if (attrs[key] !== undefined) {
      result[key] = attrs[key]
      count++
    }
  }
  
  // 如果没凑够，补其他的
  if (count < 6) {
    for (const [key, val] of Object.entries(attrs)) {
      if (!result[key] && count < 8) {
        result[key] = val
        count++
      }
    }
  }
  
  return result
}

// 初始化
watch(() => props.visible, (newVal) => {
  if (newVal) {
    if (store.config.variableSystem) {
      localConfig.enabled = store.config.variableSystem.enabled
      localConfig.apiPresetId = store.config.variableSystem.apiPresetId || null
      
      // 加载预设
      if (store.config.variableSystem.presets && Array.isArray(store.config.variableSystem.presets)) {
        const loadedPresets = JSON.parse(JSON.stringify(store.config.variableSystem.presets))
        const migrated = migrateLegacyDefaultPresets(loadedPresets, store.config.variableSystem.activePresetId)

        localConfig.presets = migrated.presets
        localConfig.activePresetId = migrated.activePresetId

        // 确保所有加载的条目都有 _collapsed 属性且默认为 true
        localConfig.presets.forEach(preset => {
          if (preset.worldBooks) {
            preset.worldBooks.forEach(book => {
              if (book._collapsed === undefined) book._collapsed = true
            })
          }
        })

        // 将迁移结果写回运行时配置，避免同一会话中反复显示旧版本默认预设
        if (migrated.migrated) {
          store.config.variableSystem.presets = JSON.parse(JSON.stringify(localConfig.presets))
          store.config.variableSystem.activePresetId = localConfig.activePresetId
        }
      } else {
        // 初始化默认预设
        localConfig.presets = JSON.parse(JSON.stringify(variableSystem.DEFAULT_PRESET_DATA))
        localConfig.activePresetId = localConfig.presets[0].id
        
        // 尝试迁移旧数据
        if (store.config.variableSystem.promptEntries) {
          const oldEntries = store.config.variableSystem.promptEntries
          if (oldEntries.length > 0) {
             const migratedPreset = {
               id: generateId(),
               name: '迁移的配置',
               worldBooks: oldEntries.map(e => normalizePromptBook({
                 id: generateId(),
                 name: '自定义条目',
                 content: e.content,
                 enabled: e.enabled,
                 _collapsed: true
               }))
             }
             localConfig.presets.push(migratedPreset)
             localConfig.activePresetId = migratedPreset.id
          }
        }
      }
    }

    localConfig.presets = (localConfig.presets || []).map(preset => normalizePromptPreset(preset))
    if (!localConfig.activePresetId || !localConfig.presets.some(preset => preset.id === localConfig.activePresetId)) {
      localConfig.activePresetId = localConfig.presets[0]?.id || null
    }

    loadVariables()
    loadSnapshot() // 加载数据快照
    activeTab.value = 'characters' // 默认打开列表页
    editingPreset.value = null
    fullScreenEditingBook.value = null
  }
})

watch(() => store.runtimeStoryHistoryVersion, () => {
  if (!props.visible) return
  loadSnapshot()
  syncExpandedLayerEditorState()
})

function generateId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

function normalizePromptBook(book = {}, fallbackName = '变量条目') {
  return {
    ...normalizePresetEntryForImport(book, {
      id: book?.id || generateId(),
      fallbackName
    }),
    _collapsed: book?._collapsed === true
  }
}

function normalizePromptPreset(preset = {}, fallbackName = '变量预设') {
  return {
    ...preset,
    id: preset?.id || generateId(),
    name: String(preset?.name || fallbackName).trim() || fallbackName,
    worldBooks: Array.isArray(preset?.worldBooks)
      ? preset.worldBooks.map(book => normalizePromptBook(book))
      : []
  }
}

function formatTriggerKeywords(value) {
  return formatPresetKeywordsForTextarea(value)
}

function updateTriggerKeywords(book, value) {
  book.keywords = normalizePresetKeywords(value)
}

function normalizeStringList(value) {
  if (Array.isArray(value)) {
    return value
      .map(item => String(item ?? '').trim())
      .filter(Boolean)
  }

  if (typeof value === 'string') {
    return value
      .split(/\r?\n|[|｜]/)
      .map(item => item.trim())
      .filter(Boolean)
  }

  return []
}

function formatStringListForTextarea(value) {
  return normalizeStringList(value).join('\n')
}

const LEGACY_DEFAULT_PRESET_IDS = new Set(['default_isekai_preset_v7'])
const LEGACY_DEFAULT_PRESET_NAMES = new Set(['异界转生录默认变量提示词(JSON Patch版)'])

function cloneLatestDefaultPreset() {
  const latest = variableSystem.DEFAULT_PRESET_DATA?.[0]
  return latest ? JSON.parse(JSON.stringify(latest)) : null
}

function isBuiltinDefaultVariablePresetId(id) {
  const latest = variableSystem.DEFAULT_PRESET_DATA?.[0]
  return latest?.id && String(id || '') === String(latest.id)
}

function isLegacyDefaultPreset(preset) {
  if (!preset || typeof preset !== 'object') return false
  const id = String(preset.id || '')
  const name = String(preset.name || '')
  return LEGACY_DEFAULT_PRESET_IDS.has(id) || LEGACY_DEFAULT_PRESET_NAMES.has(name)
}

function migrateLegacyDefaultPresets(presets, activePresetId) {
  const latestDefault = cloneLatestDefaultPreset()
  let nextPresets = Array.isArray(presets) ? JSON.parse(JSON.stringify(presets)) : []
  let nextActivePresetId = activePresetId
  let migrated = false

  if (!latestDefault) {
    return {
      presets: nextPresets,
      activePresetId: nextActivePresetId,
      migrated
    }
  }

  let hasLatestDefault = false

  nextPresets = nextPresets
    .map(preset => {
      if (preset?.id === latestDefault.id) {
        if (hasLatestDefault) {
          migrated = true
          return null
        }
        hasLatestDefault = true
        if (
          preset?.builtin !== true ||
          String(preset?.builtinVersion || '') !== String(variableSystem.DEFAULT_VARIABLE_PROMPT_PRESET_VERSION || '')
        ) {
          migrated = true
          return cloneLatestDefaultPreset()
        }
        return preset
      }

      if (!isLegacyDefaultPreset(preset)) return preset

      migrated = true
      if (nextActivePresetId === preset.id) {
        nextActivePresetId = latestDefault.id
      }

      if (hasLatestDefault) {
        return null
      }

      hasLatestDefault = true
      return cloneLatestDefaultPreset()
    })
    .filter(Boolean)

  if (!hasLatestDefault) {
    nextPresets.unshift(cloneLatestDefaultPreset())
    migrated = true
  }

  if (nextPresets.length === 0) {
    nextPresets = [cloneLatestDefaultPreset()].filter(Boolean)
    if (nextPresets.length > 0) {
      nextActivePresetId = nextPresets[0].id
      migrated = true
    }
  }

  if (!nextActivePresetId || !nextPresets.some(p => p.id === nextActivePresetId)) {
    nextActivePresetId = nextPresets[0]?.id || null
  }

  return {
    presets: nextPresets,
    activePresetId: nextActivePresetId,
    migrated
  }
}

function loadVariables() {
  variables.value = variableSystem.getVariablesList()
}

// --- 数据快照系统方法 ---
function getInitialSnapshotVar() {
  return store.gameGlobalVars.find(v => v.name === 'initialSnapshot')
}

function getRuntimeStateVar() {
  // 直接从 toRaw 底层读取，绕过 Vue proxy 缓存问题
  const rawVars = toRaw(store.gameGlobalVars)
  for (let i = 0; i < rawVars.length; i++) {
    const entry = rawVars[i]
    const raw = toRaw(entry)
    if (raw && raw.name === 'runtimeState') {
      return raw.value || entry.value
    }
  }
  return undefined
}

function notifySnapshotLayersChanged() {
  if (typeof store.bumpRuntimeStoryHistoryVersion === 'function') {
    store.bumpRuntimeStoryHistoryVersion()
  }
}

function isLatestSnapshotLayer(layer) {
  if (!layer) return false
  const layers = snapshotLayers.value
  return layers.length > 0 && layers[layers.length - 1]?.id === layer.id
}

function getLayerSnapshotClone(layer) {
  return JSON.parse(JSON.stringify(layer?.snapshot || {}))
}

function writeLayerSnapshot(layer, snapshot) {
  const safeSnapshot = JSON.parse(JSON.stringify(snapshot))
  if (layer.isInitial) {
    const initialVar = getInitialSnapshotVar()
    if (initialVar) {
      initialVar.value = safeSnapshot
    }
    notifySnapshotLayersChanged()
    return
  }
  const runtimeState = getRuntimeStateVar()
  if (runtimeState?.storyHistory && layer.msgIndex >= 0) {
    runtimeState.storyHistory[layer.msgIndex].snapshot = safeSnapshot
    notifySnapshotLayersChanged()
  }
}

const VARIABLE_SNAPSHOT_RUNTIME_APPLIED_EVENT = 'yishijie-variable-snapshot-applied'

function dispatchAppliedSnapshotRuntimeEvent(snapshot = null, mode = 'latest_snapshot') {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(VARIABLE_SNAPSHOT_RUNTIME_APPLIED_EVENT, {
    detail: {
      mode,
      snapshot: snapshot && typeof snapshot === 'object'
        ? JSON.parse(JSON.stringify(snapshot))
        : null
    }
  }))
}

function loadSnapshot() {
  const state = typeof variableSystem.createAliasedSnapshot === 'function'
    ? variableSystem.createAliasedSnapshot()
    : variableSystem.createPromptSnapshot()
  snapshotData.value = JSON.parse(JSON.stringify(state))
  // 同时刷新快照层列表
  snapshotLayersVersion.value += 1
}

async function restoreToLayer(layer) {
  // 允许还原到初始快照
  const layerIdx = snapshotLayers.value.indexOf(layer)
  if (layerIdx < 0) {
    notification.error('定位快照层失败，请刷新后重试')
    return
  }

  // 当前选择区间可能导致展开层不可见，先收起避免状态错位
  if (expandedLayerId.value && !visibleSnapshotLayers.value.some(l => l.id === expandedLayerId.value)) {
    expandedLayerId.value = null
  }

  const totalLayers = snapshotLayers.value.length
  const layersToDelete = totalLayers - layerIdx - 1

  // 显示的层数：初始快照是第0层，所以消息快照从第1层开始
  const displayLayerNum = layerIdx
  const confirmMsg = layersToDelete > 0 
    ? `确定要还原到第 ${displayLayerNum} 层吗？之后的 ${layersToDelete} 层快照将被删除。`
    : '确定要还原到此层的变量状态吗？'
  
  const confirmed = await dialog.confirm(confirmMsg)
  if (confirmed) {
    soundManager.playConfirm()
    
    // 还原变量状态
    variableSystem.restoreSnapshot(layer.snapshot)
    
    // 删除该层之后的所有消息快照；若还原到初始层，则清空全部历史消息快照
    const runtimeState = store.gameGlobalVars.find(v => v.name === 'runtimeState')?.value
    if (runtimeState?.storyHistory) {
      const clearFromIndex = layer.isInitial ? 0 : layer.msgIndex + 1
      for (let i = clearFromIndex; i < runtimeState.storyHistory.length; i++) {
        delete runtimeState.storyHistory[i].snapshot
        delete runtimeState.storyHistory[i].snapshotTime
      }
      notifySnapshotLayersChanged()
    }
    
    loadSnapshot()
    syncExpandedLayerEditorState()
    await store.saveGame()
    dispatchAppliedSnapshotRuntimeEvent(layer.snapshot, 'runtime_state')
    notification.success(`已还原到第 ${displayLayerNum} 层，后续 ${layersToDelete} 层快照已删除`)
  }
}

function refreshSnapshot() {
  soundManager.playClick()
  loadSnapshot()
  syncExpandedLayerEditorState()
  notification.success('数据已刷新')
}

function formatJson(data) {
  try {
    return JSON.stringify(data, null, 2)
  } catch (e) {
    return '{}'
  }
}

function onLayerEditInput(layerId) {
  layerModified[layerId] = true
}

async function loadLatestLayerEditedSnapshot(layer) {
  if (!isLatestSnapshotLayer(layer)) {
    notification.warning('只有最新层支持加载当前编辑内容')
    return
  }
  ensureLayerEditorState(layer)
  return saveLayerChanges(layer, {
    loadAfterSave: true,
    successMessage: '当前快照已加载为当前状态'
  })
}

async function saveLayerChanges(layer, options = {}) {
  const { loadAfterSave = false, successMessage = '' } = options
  ensureLayerEditorState(layer)
  const jsonStr = layerEditTexts[layer.id]
  let parsed
  try {
    parsed = JSON.parse(jsonStr)
    variableSystem.validateSnapshotRootShape(parsed)
  } catch (e) {
    notification.error(`JSON 格式错误，请检查后重试：${e?.message || ''}`)
    return
  }
  
  soundManager.playConfirm()
  writeLayerSnapshot(layer, parsed)

  if (loadAfterSave) {
    variableSystem.restoreSnapshot(parsed)
  }
  
  await store.saveGame()
  loadSnapshot()
  const refreshedLayer = snapshotLayers.value.find(item => item.id === layer.id) || layer
  setLayerEditorState(refreshedLayer, refreshedLayer.snapshot)
  syncExpandedLayerEditorState()
  if (loadAfterSave) {
    dispatchAppliedSnapshotRuntimeEvent(parsed, 'latest_snapshot')
  }
  notification.success(successMessage || (loadAfterSave ? '最新层快照已保存并加载' : '历史快照已保存'))
}



async function exportSnapshot() {
  soundManager.playClick()
  const data = JSON.stringify(snapshotData.value, null, 2)
  await exportFile(blob, `variable_snapshot_${new Date().toISOString().slice(0, 10)}.json`, { title: 'Export JSON' })
}

function importSnapshot() {
  soundManager.playClick()
  // 创建隐藏的文件输入
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json'
  input.onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      const text = await file.text()
      const data = JSON.parse(text)

      // 导入后直接应用到变量系统（支持 DLC 别名快照自动还原到真源字段）
      variableSystem.restoreSnapshot(data)

      snapshotData.value = typeof variableSystem.createAliasedSnapshot === 'function'
        ? variableSystem.createAliasedSnapshot()
        : data
      await store.saveGame()
      loadSnapshot()
      syncExpandedLayerEditorState()
      dispatchAppliedSnapshotRuntimeEvent(data, 'latest_snapshot')
      notification.success('快照已导入并应用')
    } catch (err) {
      notification.error('导入失败：无效的 JSON 文件')
    }
  }
  input.click()
}

// --- 人物管理 ---
function openCharacterDetail(char) {
  soundManager.playClick()
  
  if (char.isPlayer) {
    // 如果是玩家，跳转到变量管理视图 (KeyValue 编辑)
    activeTab.value = 'variables'
    return
  }

  // 深拷贝以避免直接修改
  selectedCharacter.value = JSON.parse(JSON.stringify(char))
  selectedCharacter.value.年龄 = selectedCharacter.value.年龄 ?? selectedCharacter.value.age ?? null
  selectedCharacter.value.冒险等级 = selectedCharacter.value.冒险等级 ?? selectedCharacter.value.adventureRank ?? ''
  selectedCharacter.value.经验 = Number(selectedCharacter.value.经验 ?? selectedCharacter.value.exp ?? selectedCharacter.value.experience ?? 0) || 0
  selectedCharacter.value.人物分类 = selectedCharacter.value.人物分类 || selectedCharacter.value.category || '在场'
  selectedCharacter.value.背景 = selectedCharacter.value.背景 || selectedCharacter.value.background || ''
  selectedCharacter.value.外貌 = selectedCharacter.value.外貌 || selectedCharacter.value.appearance || ''
  selectedCharacter.value.性经验 = selectedCharacter.value.性经验 || selectedCharacter.value.sexualExperience || ''
  selectedCharacter.value.当前行动 = selectedCharacter.value.当前行动 || selectedCharacter.value.currentAction || ''
  selectedCharacter.value.短期目标 = selectedCharacter.value.短期目标 || selectedCharacter.value.shortTermGoal || ''
  selectedCharacter.value.长期目标 = selectedCharacter.value.长期目标 || selectedCharacter.value.longTermGoal || ''
  selectedCharacter.value.属性 = selectedCharacter.value.属性 || selectedCharacter.value.attributes || {}
  selectedCharacter.value.location = {
    region: selectedCharacter.value.location?.region || selectedCharacter.value.位置?.region || selectedCharacter.value.currentLocation?.region || '未知',
    subRegion: selectedCharacter.value.location?.subRegion || selectedCharacter.value.位置?.subRegion || selectedCharacter.value.currentLocation?.subRegion || '未知',
    detail: selectedCharacter.value.location?.detail || selectedCharacter.value.位置?.detail || selectedCharacter.value.currentLocation?.detail || '未知',
    coordinates: {
      x: Number(selectedCharacter.value.location?.coordinates?.x ?? selectedCharacter.value.位置?.coordinates?.x ?? selectedCharacter.value.currentLocation?.coordinates?.x ?? 0) || 0,
      y: Number(selectedCharacter.value.location?.coordinates?.y ?? selectedCharacter.value.位置?.coordinates?.y ?? selectedCharacter.value.currentLocation?.coordinates?.y ?? 0) || 0
    }
  }
  
  // 属性键名迁移 (English -> Chinese)
  const attrMap = {
    'strength': '力量',
    'agility': '敏捷',
    'vitality': '体质',
    'intelligence': '智力',
    'charisma': '魅力',
    'mana': '法力',
    'spirit': '精神',
    'luck': '幸运'
  }
  
  if (selectedCharacter.value.属性) {
    const attrs = selectedCharacter.value.属性
    Object.keys(attrs).forEach(k => {
      const lower = k.toLowerCase()
      // 如果存在英文键且对应的中文键不存在，则迁移
      if (attrMap[lower] && attrs[attrMap[lower]] === undefined) {
         attrs[attrMap[lower]] = attrs[k]
         delete attrs[k]
      }
    })
  }

  selectedCharacter.value.物品列表 = Array.isArray(selectedCharacter.value.物品列表)
    ? selectedCharacter.value.物品列表.map(item => {
        if (typeof item === 'string') return { 名称: item, 描述: '', 效果: '', 数量: 1, icon: 'fas fa-box' }
        return item
      })
    : Array.isArray(selectedCharacter.value.items)
      ? JSON.parse(JSON.stringify(selectedCharacter.value.items))
      : Array.isArray(selectedCharacter.value.inventory)
        ? JSON.parse(JSON.stringify(selectedCharacter.value.inventory))
        : []

  selectedCharacter.value.天赋 = Array.isArray(selectedCharacter.value.天赋)
    ? selectedCharacter.value.天赋.map(t => {
        if (typeof t === 'string') return { 天赋名称: t, 天赋品质: '普通', 天赋描述: '', 天赋效果: '' }
        return t
      })
    : Array.isArray(selectedCharacter.value.talents)
      ? JSON.parse(JSON.stringify(selectedCharacter.value.talents))
      : []

  selectedCharacter.value.技能列表 = Array.isArray(selectedCharacter.value.技能列表)
    ? selectedCharacter.value.技能列表.map(skill => {
        if (typeof skill === 'string') {
          return {
            技能名称: skill,
            技能类型: '主动',
            技能等级: 1,
            技能熟练度: 0,
            技能描述: '',
            技能效果: '',
            吟唱时间: '即时'
          }
        }
        return skill
      })
    : Array.isArray(selectedCharacter.value.skills)
      ? JSON.parse(JSON.stringify(selectedCharacter.value.skills))
      : []

  selectedCharacter.value.装备列表 = (
    selectedCharacter.value.装备列表 &&
    typeof selectedCharacter.value.装备列表 === 'object' &&
    !Array.isArray(selectedCharacter.value.装备列表)
  )
    ? JSON.parse(JSON.stringify(selectedCharacter.value.装备列表))
    : (
      selectedCharacter.value.equipment &&
      typeof selectedCharacter.value.equipment === 'object' &&
      !Array.isArray(selectedCharacter.value.equipment)
    )
      ? JSON.parse(JSON.stringify(selectedCharacter.value.equipment))
      : { main_hand: null, off_hand: null, head: null, body: null, neck: null }

  selectedCharacter.value.人物事迹 = normalizeStringList(
    selectedCharacter.value.人物事迹 ||
    selectedCharacter.value.characterDeeds ||
    selectedCharacter.value.deeds ||
    selectedCharacter.value.经历列表
  )
  characterDeedsText.value = formatStringListForTextarea(selectedCharacter.value.人物事迹)
  
  activeTab.value = 'character_detail'
}

async function saveCharacterDetail() {
  if (!selectedCharacter.value) return
  
  soundManager.playConfirm()
  const char = selectedCharacter.value

  if (!char.isPlayer) {
     char.年龄 = char.年龄 !== undefined && char.年龄 !== null && char.年龄 !== ''
       ? Number(char.年龄) || 0
       : char.年龄
     char.等级 = char.等级 !== undefined && char.等级 !== null && char.等级 !== ''
       ? Number(char.等级) || 1
       : char.等级
     char.经验 = char.经验 !== undefined && char.经验 !== null && char.经验 !== ''
       ? Math.max(0, Math.floor(Number(char.经验) || 0))
       : 0
     char.人物事迹 = normalizeStringList(characterDeedsText.value)
     char.location = {
       region: char.location?.region || '未知',
       subRegion: char.location?.subRegion || '未知',
       detail: char.location?.detail || '未知',
       coordinates: {
         x: Number(char.location?.coordinates?.x) || 0,
         y: Number(char.location?.coordinates?.y) || 0
       }
     }
     if (!Array.isArray(char.天赋)) char.天赋 = []
     if (!Array.isArray(char.技能列表)) char.技能列表 = []
     if (!Array.isArray(char.物品列表)) char.物品列表 = []
     if (!char.装备列表 || typeof char.装备列表 !== 'object' || Array.isArray(char.装备列表)) {
       char.装备列表 = { main_hand: null, off_hand: null, head: null, body: null, neck: null }
     }
  }
  
  if (char.isPlayer) {
     // 更新玩家数据
     const charDataVar = store.gameGlobalVars.find(v => v.name === 'characterData')
     if (charDataVar && charDataVar.value) {
        // 还原种族对象
        let raceVal = char.种族
        if (char._raceObject) {
           raceVal = { ...char._raceObject, name: char.种族 }
        }

        // 仅合并顶层字段，属性单独处理以免覆盖
        Object.assign(charDataVar.value, {
           name: char.姓名,
           job: char.职业,
           level: char.等级,
           race: raceVal,
           gender: char.性别,
           personality: char.性格,
           thoughts: char.内心想法,
           clothing: char.穿着,
           items: char.物品列表,
           equipment: char.装备列表,
           talents: char.天赋
        })
        // 合并属性
        if (!charDataVar.value.attributes) charDataVar.value.attributes = {}
        Object.assign(charDataVar.value.attributes, char.属性)
     }
     
     // 同步更新到新的变量系统 (Table 0)
     variableSystem.updateCharacterData(char.id || 'Player', char)
  } else {
     // 更新 NPC
     variableSystem.updateCharacterData(char.id, char)
  }
  
  await store.saveGame()
  activeTab.value = 'characters'
  selectedCharacter.value = null
  characterDeedsText.value = ''
}

async function deleteCurrentCharacter() {
  if (!selectedCharacter.value || selectedCharacter.value.isPlayer) return
  
  const confirmed = await dialog.confirm(`确定要删除人物 ${selectedCharacter.value.姓名} 吗？`)
  if (confirmed) {
     soundManager.playClick()
     variableSystem.deleteCharacter(selectedCharacter.value.id)
     activeTab.value = 'characters'
     selectedCharacter.value = null
     characterDeedsText.value = ''
  }
}

function addSurroundingCharacter() {
  soundManager.playClick()
  const newChar = {
    姓名: '新角色',
    种族: '人类',
    种族描述: '',
    种族特性: [],
    种族效果: '',
    性别: '未知',
    年龄: 18,
    职业: '平民',
    等级: 1,
    经验: 0,
    冒险等级: '无',
    人物分类: '在场',
    属性: {
      力量: 10,
      敏捷: 10,
      体质: 10,
      智力: 10,
      魅力: 10,
      法力: 10,
      HP: '50/50',
      MP: '20/20',
      好感度: 0,
      状态: '正常'
    },
    背景: '',
    性格: '',
    外貌: '',
    穿着: '',
    性经验: '',
    当前行动: '',
    短期目标: '',
    长期目标: '',
    内心想法: '',
    location: {
      region: '未知',
      subRegion: '未知',
      detail: '未知',
      coordinates: { x: 0, y: 0 }
    },
    物品列表: [],
    装备列表: { main_hand: null, off_hand: null, head: null, body: null, neck: null },
    天赋: [],
    技能列表: [],
    人物事迹: []
  }
  const newId = variableSystem.addCharacter(newChar)
  // 立即打开编辑
  // Refresh needed? getAllCharacters is computed but might need trigger if not reactive deep enough.
  // But addCharacter modifies state directly which is reactive in store.
  openCharacterDetail({ ...newChar, isPlayer: false, id: newId })
}

// 辅助函数：确保 items 是对象数组
function ensureItemObjects(items) {
  if (!Array.isArray(items)) return []
  // 如果包含字符串，转换为对象
  return items.map(item => {
     if (typeof item === 'string') {
        return { 名称: item, 描述: '', 效果: '' }
     }
     return item
  })
}

function addEmptyItem(char) {
   if (!char.物品列表) char.物品列表 = []
   char.物品列表.push({ 名称: '新物品', 描述: '物品描述', 效果: '', 数量: 1, icon: 'fas fa-box' })
}

function addEmptyTalent(char) {
   if (!char.天赋) char.天赋 = []
   char.天赋.push({ 名称: '新天赋', 描述: '天赋效果', 稀有度: 'common', icon: 'fas fa-star' })
}

function toggleEnabled() {
  soundManager.playClick()
  localConfig.enabled = !localConfig.enabled
}

// --- 变量列表操作 ---
function addVariable() {
  soundManager.playClick()
  variables.value.push({
    key: '',
    value: '',
    desc: '',
    source: 'custom'
  })
}

function removeVariable(index) {
  soundManager.playClick()
  variables.value.splice(index, 1)
}

async function restoreDefaultVariables() {
  const confirmed = await dialog.confirm('确定要重置为默认变量吗？这将覆盖当前的所有变量设置。')
  if (confirmed) {
    soundManager.playConfirm()
    variables.value = variableSystem.getDefaultVariables()
  }
}

// --- 预设管理 ---
function createNewPreset() {
  soundManager.playClick()
  const newPreset = normalizePromptPreset({
    id: generateId(),
    name: '新预设',
    worldBooks: [
      {
        id: generateId(),
        name: '基础配置',
        content: '请使用 JSON 格式输出变量更新。',
        enabled: true,
        triggerMode: 'blue',
        keywords: [],
        _collapsed: true
      }
    ]
  })
  localConfig.presets.push(newPreset)
  localConfig.activePresetId = newPreset.id
}

async function deletePreset(id) {
  if (localConfig.presets.length <= 1) return
  if (isBuiltinDefaultVariablePresetId(id)) {
    notification.info('内置默认变量预设会始终保留，可以直接编辑内容。')
    return
  }
  soundManager.playClick()
  const confirmed = await dialog.confirm('确定要删除此预设吗？')
  if (confirmed) {
    localConfig.presets = localConfig.presets.filter(p => p.id !== id)
    if (localConfig.activePresetId === id) {
      localConfig.activePresetId = localConfig.presets[0].id
    }
  }
}

function activatePreset(id) {
  soundManager.playClick()
  localConfig.activePresetId = id
}

function editPreset(preset) {
  soundManager.playClick()
  editingPreset.value = preset
}

function startEditPresetName(preset) {
  preset.isEditingName = true
}

function finishEditPresetName(preset) {
  preset.isEditingName = false
  if (!preset.name.trim()) preset.name = '未命名预设'
}

async function restoreDefaultPresets() {
  const confirmed = await dialog.confirm('确定要恢复至默认空白配置吗？这将清空当前列表并加载默认预设。')
  if (confirmed) {
    soundManager.playConfirm()
    localConfig.presets = JSON.parse(JSON.stringify(variableSystem.DEFAULT_PRESET_DATA)).map(preset => normalizePromptPreset(preset))
    localConfig.activePresetId = localConfig.presets[0].id
    editingPreset.value = null
  }
}

async function exportPreset(preset) {
  soundManager.playClick()

  if (!preset || !Array.isArray(preset.worldBooks)) {
    notification.error('导出失败：预设数据无效')
    return
  }

  try {
    const presetToExport = JSON.parse(JSON.stringify(preset))
    delete presetToExport.isEditingName

    if (Array.isArray(presetToExport.worldBooks)) {
      presetToExport.worldBooks.forEach(book => {
        if (book && typeof book === 'object') {
          delete book._collapsed
        }
      })
    }

    // 与导入逻辑保持一致：导出为预设数组
    const data = JSON.stringify([presetToExport], null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const safeName = (presetToExport.name || 'preset').replace(/[\\/:*?"<>|]/g, '_').trim() || 'preset'
    await exportFile(blob, `variable_preset_${safeName}_${new Date().toISOString().slice(0, 10)}.json`, {
      title: 'Export variable preset'
    })
  } catch (err) {
    console.error(err)
    notification.error('导出失败：请稍后重试')
  }
}

async function exportPromptPresets() {
  soundManager.playClick()
  const data = JSON.stringify(localConfig.presets, null, 2)
  await exportFile(blob, `variable_presets_${new Date().toISOString().slice(0, 10)}.json`, { title: 'Export JSON' })
}

function importPreset() {
  soundManager.playClick()
  if (!importFileInput.value) {
    notification.error('导入失败：文件选择器未初始化')
    return
  }
  importFileInput.value.click()
}

function handleImportFile(event) {
  const file = event.target.files[0]
  if (!file) return
  
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result)
      if (Array.isArray(imported)) {
        let addedCount = 0

        imported.forEach(p => {
          if (Array.isArray(p?.worldBooks)) {
             const preset = normalizePromptPreset({
               ...JSON.parse(JSON.stringify(p)),
               id: generateId(),
               name: !p?.name || !String(p.name).trim() ? '导入预设' : p.name
             })
             preset.worldBooks = preset.worldBooks.map(wb => ({
               ...wb,
               _collapsed: true
             }))
             localConfig.presets.push(preset)
             addedCount++
          }
        })
        
        if (addedCount > 0) {
           soundManager.playSuccess()
           localConfig.activePresetId = localConfig.presets[localConfig.presets.length - 1].id
        } else {
           dialog.alert('导入失败：未找到有效的预设数据')
           soundManager.playError()
        }
      } else {
        dialog.alert('导入失败：文件格式不正确 (需要数组格式)')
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

async function deleteAllPromptEntries() {
  if (editingPreset.value) {
    const confirmed = await dialog.confirm('确定要清空此预设的所有条目吗？')
    if (!confirmed) return

    soundManager.playClick()
    editingPreset.value.worldBooks = []
    return
  }

  // 预设列表页的“清空所有”
  const confirmed = await dialog.confirm('确定要清空所有预设吗？系统将保留一个空白预设。')
  if (!confirmed) return

  soundManager.playClick()
  const latestDefault = cloneLatestDefaultPreset()
  const emptyPreset = {
    id: generateId(),
    name: '默认预设',
    worldBooks: []
  }

  localConfig.presets = [latestDefault, emptyPreset].filter(Boolean).map(preset => normalizePromptPreset(preset))
  localConfig.activePresetId = latestDefault?.id || emptyPreset.id
  editingPreset.value = null
}

// --- 条目操作 ---
function addBookEntry() {
  if (!editingPreset.value) return
  soundManager.playClick()
  editingPreset.value.worldBooks.push({
    id: generateId(),
    name: '新条目',
    content: '',
    enabled: true,
    triggerMode: 'blue',
    keywords: [],
    _collapsed: false // 新建时默认展开以便编辑
  })
}

function removeBookEntry(index) {
  if (!editingPreset.value) return
  soundManager.playClick()
  editingPreset.value.worldBooks.splice(index, 1)
}

function moveEntry(index, direction) {
  if (!editingPreset.value) return
  const list = editingPreset.value.worldBooks
  const newIndex = index + direction
  if (newIndex >= 0 && newIndex < list.length) {
    const item = list[index]
    list.splice(index, 1)
    list.splice(newIndex, 0, item)
  }
}

function toggleCollapse(book) {
  book._collapsed = !book._collapsed
}

// --- 全屏编辑 ---
function openFullScreenEdit(book) {
  soundManager.playClick()
  fullScreenEditingBook.value = book
}

function closeFullScreenEdit() {
  soundManager.playClick()
  fullScreenEditingBook.value = null
}

// --- 通用 ---
function openDocs() {
  soundManager.playClick()
  emit('open-docs')
}

function handleClose() {
  soundManager.playClick()
  emit('close')
}

async function handleSave() {
  soundManager.playConfirm()
  
  if (!store.config.variableSystem) {
    store.config.variableSystem = {}
  }
  store.config.variableSystem.enabled = localConfig.enabled
  
  // 清理临时属性
  const presetsToSave = JSON.parse(JSON.stringify(localConfig.presets))
  presetsToSave.forEach(p => {
    delete p.isEditingName
    // _collapsed 属性可以选择不保存，或者保存以便恢复状态。这里保存它。
  })

  store.config.variableSystem.presets = presetsToSave
  store.config.variableSystem.activePresetId = localConfig.activePresetId
  store.config.variableSystem.apiPresetId = localConfig.apiPresetId
  
  // 仅在“玩家变量”页签下才回写 variables 列表。
  // 避免在“数据快照”页点击保存时，用旧 variables 缓存覆盖玩家当前状态。
  if (activeTab.value === 'variables') {
    variableSystem.saveVariablesList(variables.value)
  }
  
  await store.saveGame()
  emit('save')
  emit('close')
}
</script>

<style scoped>
/* 继承原有样式 */
.variable-settings-screen {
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
  height: 85vh;
  display: flex;
  flex-direction: column;
  padding: 20px 20px 10px;
}

/* 标题 */
.header-section {
  text-align: center;
  margin-bottom: 20px;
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

/* 容器 */
.settings-container {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 20px;
  flex: 1;
  min-height: 0;
  margin-bottom: 20px;
}

.settings-card {
  position: relative;
  background: var(--glass-bg);
  border-radius: 12px;
  backdrop-filter: blur(10px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--glass-border);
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

.section-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 15px;
  border-bottom: 1px solid rgba(255,255,255,0.05);
}

.section-icon {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gold-primary);
}

.section-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

/* 让 header-actions 在右侧 */
.section-header .header-actions {
  margin-left: auto;
}

/* 左侧控制 */
.control-content {
  padding: 20px;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.toggle-group {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.toggle-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.toggle-title {
  font-size: 14px;
  color: var(--text-primary);
}

.toggle-desc {
  font-size: 11px;
  color: var(--text-dim);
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

.divider {
  height: 1px;
  background: rgba(255,255,255,0.05);
  margin: 20px 0;
}

.input-group.disabled {
  opacity: 0.5;
  pointer-events: none;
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
}

.text-input,
.text-area-input {
  width: 100%;
  background: rgba(0,0,0,0.3);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 6px;
  padding: 8px 12px;
  color: var(--text-primary);
  font-size: 13px;
  font-family: inherit;
}

.text-area-input {
  resize: vertical;
  min-height: 80px;
}

.text-input:focus,
.text-area-input:focus {
  border-color: var(--gold-primary);
  outline: none;
  background: rgba(0,0,0,0.5);
}

.input-hint {
  font-size: 11px;
  color: var(--text-dim);
  margin-top: 6px;
}

.manage-btn {
  width: 100%;
  padding: 10px;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 6px;
  color: var(--text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s;
  font-size: 13px;
}

.manage-btn:hover {
  background: rgba(255,255,255,0.1);
  color: var(--text-primary);
}

.manage-btn.active {
  background: rgba(212, 168, 83, 0.2);
  border-color: var(--gold-primary);
  color: var(--gold-light);
}

.doc-link {
  margin-top: auto;
  text-align: center;
}

.link-btn {
  color: var(--gold-primary);
  background: transparent;
  border: none;
  text-decoration: none;
  font-size: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 0.2s;
  cursor: pointer;
  width: 100%;
  padding: 6px;
}

.link-btn:hover {
  text-shadow: 0 0 10px var(--gold-glow);
}

.link-btn.active {
  font-weight: bold;
  text-decoration: underline;
}

/* 导航菜单样式 */
.nav-menu {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.nav-menu.disabled {
  opacity: 0.5;
  pointer-events: none;
}

.nav-item-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 15px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;
  font-size: 14px;
}

.nav-item-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text-primary);
  transform: translateX(2px);
}

.nav-item-btn.active {
  background: rgba(212, 168, 83, 0.15);
  border-color: var(--gold-primary);
  color: var(--gold-light);
  box-shadow: 0 0 15px rgba(212, 168, 83, 0.1);
}

.nav-item-btn i:first-child {
  width: 20px;
  text-align: center;
  color: var(--gold-primary);
  opacity: 0.8;
}

.nav-item-btn .arrow {
  margin-left: auto;
  font-size: 10px;
  opacity: 0.5;
  transition: transform 0.2s;
}

.nav-item-btn.active .arrow {
  opacity: 1;
  transform: translateX(2px);
  color: var(--gold-primary);
}

/* 人物列表样式 */
.character-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.character-card {
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  padding: 15px;
  transition: all 0.2s;
}

.character-card:hover {
  background: rgba(0, 0, 0, 0.3);
  border-color: rgba(212, 168, 83, 0.3);
}

.character-card.clickable {
  cursor: pointer;
}

.card-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-dim);
  opacity: 0;
  transition: all 0.2s;
  width: 24px;
}

.character-card:hover .card-arrow {
  opacity: 1;
  transform: translateX(5px);
  color: var(--gold-primary);
}

.player-tag, .npc-tag {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: bold;
  margin-left: 8px;
}

.player-tag {
  background: var(--gold-primary);
  color: #000;
}

.npc-tag {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-secondary);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

/* 详情表单样式 */
.detail-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-bottom: 20px;
}

.form-group-section {
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  padding: 15px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-label {
  font-size: 12px;
  color: var(--gold-primary);
  text-transform: uppercase;
  letter-spacing: 1px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  padding-bottom: 8px;
  margin-bottom: 4px;
  display: flex;
  align-items: center;
}

.sub-label {
  margin-left: 15px;
  color: var(--text-dim);
  font-size: 11px;
  margin-right: 5px;
}

.small-input {
  width: 60px;
  padding: 2px 5px;
  text-align: center;
}

.form-row {
  display: flex;
  gap: 15px;
}

.form-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-col.full-width {
  width: 100%;
}

.form-col label {
  font-size: 11px;
  color: var(--text-dim);
}

.attributes-editor-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 10px;
}

.attr-edit-item {
  display: flex;
  align-items: center;
  gap: 5px;
  background: rgba(255, 255, 255, 0.03);
  padding: 5px 8px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.attr-key {
  font-size: 12px;
  color: var(--text-secondary);
  width: 40px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.attr-val-input {
  flex: 1;
  min-width: 0;
  text-align: right;
  color: var(--gold-light);
  padding: 2px 5px;
}

.attr-add-item {
  display: flex;
  align-items: center;
  gap: 5px;
  background: rgba(255, 255, 255, 0.05);
  padding: 5px;
  border-radius: 4px;
  border: 1px dashed rgba(255, 255, 255, 0.2);
}

.new-attr-input {
  width: 50%;
  padding: 2px 5px;
  font-size: 11px;
}

.add-btn.small, .delete-btn.small {
  width: 20px;
  height: 20px;
  padding: 0;
  font-size: 10px;
}

/* 物品编辑器样式 */
.items-list-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: rgba(0,0,0,0.1);
  padding: 8px;
  border-radius: 6px;
}

.empty-sub-tip {
  font-size: 11px;
  color: var(--text-dim);
  text-align: center;
  padding: 10px;
}

.item-edit-row {
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.05);
  border-radius: 4px;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.item-main-row {
  display: flex;
  gap: 6px;
  align-items: center;
}

.item-name {
  flex: 1;
  font-weight: 500;
  color: var(--gold-light);
}

.item-detail-row {
  display: flex;
  gap: 6px;
}

.item-desc, .item-effect {
  flex: 1;
  font-size: 11px;
  padding: 3px 6px;
  background: rgba(0,0,0,0.2);
}

.char-header {
  display: flex;
  gap: 15px;
  margin-bottom: 15px;
}

.char-avatar {
  width: 50px;
  height: 50px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: var(--text-dim);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.char-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
}

.char-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  gap: 8px;
}

.player-tag {
  font-size: 10px;
  padding: 2px 6px;
  background: var(--gold-primary);
  color: #000;
  border-radius: 4px;
  font-weight: bold;
}

.char-meta {
  font-size: 12px;
  color: var(--text-dim);
  display: flex;
  align-items: center;
  gap: 6px;
}

.char-attributes {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 6px;
  padding: 10px;
}

.attr-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.attr-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.attr-label {
  font-size: 10px;
  color: var(--text-dim);
}

.attr-value {
  font-size: 13px;
  color: var(--gold-light);
  font-family: 'Consolas', monospace;
}

.count-badge {
  background: rgba(255, 255, 255, 0.1);
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 11px;
  color: var(--text-secondary);
}

/* 右侧列表区域 */
.variables-list-container {
  flex: 1;
  overflow-y: auto;
  padding: 10px;
  min-height: 0; /* 重要：防止flex子项溢出 */
}

.entry-edit-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.preset-list-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.header-actions {
  display: flex;
  gap: 8px;
  align-items: center;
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

.text-btn.danger:hover {
  color: #f87171;
}

.add-btn {
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  color: var(--gold-primary);
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 6px;
}

.add-btn:hover:not(:disabled) {
  background: rgba(212, 168, 83, 0.2);
}

.add-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.icon-btn {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: var(--text-secondary);
  width: 28px;
  height: 28px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}

.icon-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
}

.icon-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.back-icon {
  margin-right: 10px;
}

.variables-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.variable-item {
  background: rgba(0,0,0,0.2);
  border-radius: 6px;
  padding: 10px;
  border: 1px solid rgba(255,255,255,0.05);
}

.variable-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.separator {
  color: var(--text-dim);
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

.var-input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.key-input {
  flex: 1;
  color: var(--gold-light);
  font-weight: 500;
}

.value-input {
  flex: 1;
  text-align: right;
}

.delete-btn {
  background: transparent;
  border: none;
  color: #f87171;
  cursor: pointer;
  padding: 4px;
  opacity: 0.6;
  transition: all 0.2s;
}

.delete-btn:hover:not(:disabled) {
  opacity: 1;
  background: rgba(248, 113, 113, 0.1);
  border-radius: 4px;
}

.delete-btn:disabled {
  opacity: 0.2;
  cursor: not-allowed;
}

.desc-input {
  width: 100%;
  font-size: 11px;
  color: var(--text-dim);
  border-color: transparent;
  background: transparent;
  padding: 0 4px;
}

.desc-input:focus {
  border-color: rgba(255,255,255,0.1);
  background: rgba(0,0,0,0.2);
}

/* 预设列表样式 */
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
  background: rgba(255, 255, 255, 0.06);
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

.name-input {
  width: 100%;
  max-width: 200px;
}

.preset-count {
  font-size: 11px;
  color: var(--text-dim);
}

.preset-actions {
  display: flex;
  align-items: center;
  gap: 6px;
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

.restore-area {
  display: flex;
  justify-content: flex-end;
  padding-top: 10px;
  border-top: 1px solid rgba(255,255,255,0.05);
}

/* 提示词预设列表 */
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

.entry-content-area {
  padding: 0;
  border-top: 1px dashed rgba(255,255,255,0.05);
}

.switch {
  position: relative;
  display: inline-block;
  width: 36px;
  height: 20px;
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
  background-color: rgba(255,255,255,0.1);
  transition: .4s;
}

.slider:before {
  position: absolute;
  content: "";
  height: 16px;
  width: 16px;
  left: 2px;
  bottom: 2px;
  background-color: white;
  transition: .4s;
}

input:checked + .slider {
  background-color: #22c55e;
}

input:checked + .slider:before {
  transform: translateX(16px);
}

.slider.round {
  border-radius: 20px;
}

.slider.round:before {
  border-radius: 50%;
}

.entry-controls {
  display: flex;
  gap: 4px;
}

.icon-toggle-btn {
  background: transparent;
  border: none;
  color: var(--text-dim);
  cursor: pointer;
  padding: 4px;
  opacity: 0.6;
  transition: all 0.2s;
}

.icon-toggle-btn.active {
  color: var(--gold-primary);
  opacity: 1;
}

.icon-toggle-btn:hover {
  opacity: 1;
}

.empty-tip {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--text-dim);
  gap: 15px;
  opacity: 0.5;
  min-height: 200px;
}

.empty-tip i {
  font-size: 32px;
}

/* 全屏编辑弹窗 */
.fullscreen-edit-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.9);
  z-index: 300;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(5px);
  animation: fade-in 0.2s ease;
}

.fullscreen-edit-modal {
  width: 90%;
  height: 90%;
  background: #1a1b26;
  border: 1px solid var(--gold-primary);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 0 50px rgba(0,0,0,0.8);
}

.fullscreen-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  border-bottom: 1px solid rgba(255,255,255,0.1);
  background: rgba(0,0,0,0.2);
}

.fullscreen-header h3 {
  color: var(--gold-primary);
  font-size: 18px;
  margin: 0;
}

.fullscreen-body {
  flex: 1;
  padding: 0;
  overflow: hidden;
}

.fullscreen-textarea {
  width: 100%;
  height: 100%;
  background: transparent;
  border: none;
  padding: 20px;
  color: #e0e0e0;
  font-family: 'Consolas', monospace;
  font-size: 14px;
  line-height: 1.6;
  resize: none;
  outline: none;
}

.fullscreen-footer {
  padding: 15px 20px;
  border-top: 1px solid rgba(255,255,255,0.1);
  background: rgba(0,0,0,0.2);
  display: flex;
  justify-content: flex-end;
}

/* 底部按钮 */
.action-bar {
  margin-top: 20px;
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

@keyframes fade-in {
  from { opacity: 0; transform: scale(0.98); }
  to { opacity: 1; transform: scale(1); }
}

/* 响应式 */
@media (max-width: 768px) {
  .main-content {
    height: 90vh;
    padding: 10px;
  }

  .settings-container {
    grid-template-columns: 1fr;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
  }
  
  .control-section {
    flex: 0 0 auto;
    max-height: 40vh;
    overflow-y: auto;
  }
  
  .variables-section {
    flex: 1;
    min-height: 400px;
    display: flex;
    flex-direction: column;
  }
  
  .fullscreen-edit-modal {
    width: 100%;
    height: 100%;
    border-radius: 0;
    border: none;
  }

  .action-bar {
    padding: 0 10px;
    flex-shrink: 0;
  }
}

/* 帮助按钮样式 */
.help-btn {
  background: transparent;
  border: 1px solid rgba(212, 168, 83, 0.3);
  color: var(--gold-primary);
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-left: 8px;
  font-size: 12px;
}

.help-btn:hover {
  background: rgba(212, 168, 83, 0.2);
  border-color: var(--gold-primary);
  transform: scale(1.1);
}

/* 占位符帮助弹窗样式 */
.placeholder-help-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.placeholder-help-modal {
  background: linear-gradient(135deg, #161621 0%, #0f0f1a 100%);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 12px;
  width: 90%;
  max-width: 500px;
  max-height: 80vh;
  overflow: hidden;
  box-shadow: 
    0 30px 80px rgba(0, 0, 0, 0.7),
    0 0 30px rgba(212, 168, 83, 0.1);
  position: relative;
  display: flex;
  flex-direction: column;
}

.help-modal-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px 20px 10px;
  position: relative;
  background: linear-gradient(180deg, rgba(212, 168, 83, 0.05) 0%, transparent 100%);
}

.header-icon.small {
  width: 32px;
  height: 32px;
  font-size: 16px;
  margin-bottom: 8px;
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gold-primary);
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.2);
}

.help-title-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  margin-bottom: 8px;
}

.help-title {
  color: var(--text-primary);
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 1px;
  text-shadow: 0 2px 4px rgba(0,0,0,0.5);
}

.help-subtitle {
  font-size: 10px;
  color: var(--text-dim);
  letter-spacing: 2px;
  text-transform: uppercase;
}

.header-decoration-small {
  display: flex;
  align-items: center;
  gap: 8px;
  opacity: 0.6;
}

.header-decoration-small .deco-line {
  width: 20px;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--gold-primary));
}

.header-decoration-small .deco-line:last-child {
  background: linear-gradient(90deg, var(--gold-primary), transparent);
}

.header-decoration-small .deco-diamond {
  width: 4px;
  height: 4px;
  background: var(--gold-primary);
  transform: rotate(45deg);
}

.help-modal-header .close-btn {
  position: absolute;
  top: 15px;
  right: 15px;
  background: transparent;
  border: none;
  color: var(--text-dim);
  font-size: 16px;
  cursor: pointer;
  transition: all 0.3s ease;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
}

.help-modal-header .close-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
  transform: rotate(90deg);
}

.help-modal-content {
  padding: 10px 24px 24px;
  overflow-y: auto;
  flex: 1;
}

.help-section {
  margin-bottom: 16px;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 8px;
  padding: 12px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.help-section:last-of-type {
  margin-bottom: 16px;
}

.help-section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 600;
  margin: 0 0 10px 0;
  padding-bottom: 8px;
  border-bottom: 1px dashed rgba(255, 255, 255, 0.1);
}

.title-icon {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(212, 168, 83, 0.1);
  border-radius: 4px;
  color: var(--gold-primary);
  font-size: 11px;
}

.placeholder-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.placeholder-item.compact {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.03);
  transition: all 0.2s ease;
}

.placeholder-item.compact:hover {
  background: rgba(0, 0, 0, 0.3);
  border-color: rgba(212, 168, 83, 0.15);
}

.placeholder-code {
  background: rgba(0, 0, 0, 0.3);
  color: var(--gold-light);
  padding: 3px 8px;
  border-radius: 4px;
  font-family: 'Consolas', monospace;
  font-size: 12px;
  border: 1px solid rgba(212, 168, 83, 0.2);
  min-width: 90px;
  text-align: center;
}

.placeholder-desc {
  color: var(--text-dim);
  font-size: 12px;
  line-height: 1.4;
  flex: 1;
}

.help-tip {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: rgba(212, 168, 83, 0.08);
  border: 1px solid rgba(212, 168, 83, 0.15);
  border-radius: 8px;
  margin-top: 8px;
}

.help-tip i {
  color: var(--gold-primary);
  font-size: 14px;
}

.help-tip span {
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 1.5;
}

/* fade 动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 数据快照系统样式 */
.snapshot-container {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px;
}

.snapshot-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.snapshot-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  color: var(--text-dim);
  cursor: pointer;
  transition: all 0.2s;
  font-size: 12px;
}

.snapshot-tab:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text-secondary);
}

.snapshot-tab.active {
  background: rgba(212, 168, 83, 0.15);
  border-color: var(--gold-primary);
  color: var(--gold-light);
}

.snapshot-tab i {
  font-size: 11px;
}

.tab-count {
  background: rgba(255, 255, 255, 0.1);
  padding: 1px 6px;
  border-radius: 10px;
  font-size: 10px;
}

.snapshot-tab.active .tab-count {
  background: rgba(212, 168, 83, 0.3);
}

.snapshot-content {
  flex: 1;
  overflow-y: auto;
  min-height: 0;
}

.table-editor {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.table-toolbar {
  display: flex;
  gap: 10px;
  align-items: center;
}

.toolbar-label {
  font-size: 12px;
  color: var(--text-dim);
  flex: 1;
}

.search-input {
  flex: 1;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  padding: 6px 12px;
  color: var(--text-primary);
  font-size: 12px;
}

.search-input:focus {
  border-color: var(--gold-primary);
  outline: none;
}

.entries-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.entry-card {
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 6px;
  overflow: hidden;
  transition: all 0.2s;
}

.entry-card:hover {
  border-color: rgba(255, 255, 255, 0.1);
}

.entry-card.expanded {
  border-color: rgba(212, 168, 83, 0.3);
}

.entry-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  cursor: pointer;
  transition: background 0.2s;
}

.entry-header:hover {
  background: rgba(255, 255, 255, 0.03);
}

.entry-id {
  font-family: 'Consolas', monospace;
  font-size: 11px;
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1);
  padding: 2px 8px;
  border-radius: 4px;
  min-width: 60px;
}

.entry-name {
  flex: 1;
  font-size: 13px;
  color: var(--text-primary);
  font-weight: 500;
}

.entry-type-badge {
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-dim);
}

.entry-type-badge.player {
  background: var(--gold-primary);
  color: #000;
}

.entry-type-badge.npc {
  background: rgba(100, 180, 255, 0.2);
  color: #64b4ff;
}

.entry-type-badge.item {
  background: rgba(100, 255, 150, 0.15);
  color: #7dff9a;
}

.expand-icon {
  color: var(--text-dim);
  transition: transform 0.2s;
  font-size: 11px;
}

.entry-card.expanded .expand-icon {
  transform: rotate(180deg);
}

.entry-body {
  padding: 0 12px 12px;
  border-top: 1px dashed rgba(255, 255, 255, 0.05);
}

.json-editor-wrapper {
  margin-top: 10px;
}

.json-textarea {
  width: 100%;
  background: rgba(0, 0, 0, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  padding: 10px;
  color: #a0d0a0;
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 11px;
  line-height: 1.5;
  resize: vertical;
  min-height: 100px;
}

.json-textarea:focus {
  border-color: var(--gold-primary);
  outline: none;
}

.json-textarea.large {
  min-height: 200px;
}

.simple-json-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.editor-label {
  font-size: 12px;
  color: var(--text-dim);
}

.entry-card.compact {
  padding: 8px 12px;
}

.event-row {
  display: flex;
  gap: 8px;
  align-items: center;
}

.event-date {
  width: 120px;
  font-size: 11px;
}

.event-location {
  width: 100px;
  font-size: 11px;
}

.event-desc {
  flex: 1;
  font-size: 11px;
}

.icon-btn.small {
  width: 24px;
  height: 24px;
  font-size: 11px;
}

.icon-btn.small.danger {
  color: #f87171;
  border-color: rgba(248, 113, 113, 0.3);
}

.icon-btn.small.danger:hover {
  background: rgba(248, 113, 113, 0.2);
}

.empty-tip.small {
  min-height: 100px;
  font-size: 12px;
}

.json-textarea.readonly {
  color: rgba(160, 208, 160, 0.7);
  background: rgba(0, 0, 0, 0.28);
  border-color: rgba(255, 255, 255, 0.06);
  cursor: default;
}

.json-textarea.readonly:focus {
  border-color: rgba(255, 255, 255, 0.08);
}

/* 快照帮助弹窗样式 */
.snapshot-help .table-list,
.snapshot-help .field-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.snapshot-help .table-item,
.snapshot-help .field-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--text-secondary);
  padding: 4px 8px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 4px;
}

.snapshot-help .table-item code,
.snapshot-help .field-item code {
  background: rgba(212, 168, 83, 0.15);
  color: var(--gold-light);
  padding: 1px 6px;
  border-radius: 3px;
  font-family: 'Consolas', monospace;
  font-size: 11px;
  min-width: 30px;
  text-align: center;
}

/* 代码示例样式 */
.code-example {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  padding: 12px;
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 11px;
  line-height: 1.6;
  color: #a0d0a0;
  overflow-x: auto;
}

.code-example code {
  background: transparent;
  padding: 0;
  color: inherit;
}

/* 简化版全量 JSON 编辑器 */
.snapshot-full-editor {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
}

.editor-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-label {
  font-size: 14px;
  color: var(--gold-light);
  font-weight: 500;
}

.info-hint {
  font-size: 11px;
  color: var(--text-dim);
}

.json-textarea.full {
  flex: 1;
  width: 100%;
  min-height: 400px;
  background: rgba(0, 0, 0, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 16px;
  color: #a0d0a0;
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 12px;
  line-height: 1.5;
  resize: vertical;
}

.json-textarea.full:focus {
  border-color: var(--gold-primary);
  outline: none;
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.1);
}

/* 分层快照样式 */
.snapshot-layers {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.layer-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.layer-info-top {
  display: flex;
  align-items: center;
  gap: 12px;
}

.snapshot-range-select-wrapper {
  margin-left: auto;
}

.snapshot-range-select {
  background: rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 6px;
  color: var(--text-secondary);
  font-size: 12px;
  padding: 4px 8px;
  min-width: 96px;
}

.snapshot-range-select:focus {
  outline: none;
  border-color: rgba(212, 168, 83, 0.5);
  color: var(--text-primary);
}

.snapshot-range-select option {
  background: #1a1b26;
}

.layers-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.snapshot-layer-item {
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  overflow: hidden;
  transition: all 0.2s;
}

.snapshot-layer-item.initial {
  border-color: rgba(100, 200, 100, 0.3);
  background: rgba(100, 200, 100, 0.05);
}

.layer-index.initial {
  color: #7dff9a;
  font-weight: 600;
  min-width: 70px;
}

.snapshot-layer-item:hover {
  border-color: rgba(212, 168, 83, 0.3);
}

.snapshot-layer-item.expanded {
  border-color: var(--gold-primary);
}

.layer-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  cursor: pointer;
  transition: background 0.2s;
}

.layer-header:hover {
  background: rgba(255, 255, 255, 0.03);
}

.layer-index {
  font-size: 12px;
  font-weight: 600;
  color: var(--gold-primary);
  min-width: 50px;
}

.layer-time {
  font-size: 11px;
  color: var(--text-dim);
  min-width: 80px;
}

.layer-preview {
  flex: 1;
  font-size: 11px;
  color: var(--text-secondary);
  font-family: 'Consolas', monospace;
}

.layer-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.layer-content {
  padding: 0 12px 12px;
  border-top: 1px dashed rgba(255, 255, 255, 0.05);
}

.layer-content .json-textarea {
  min-height: 150px;
  max-height: 250px;
}

/* 代码输入框样式 */
.code-input {
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 11px;
  background: rgba(0, 0, 0, 0.3);
  white-space: pre;
  tab-size: 2;
}
</style>
