<template>
  <Transition name="modal">
    <div v-if="visible" class="modal-overlay">
      <div class="modal-container">
        <!-- 头部 -->
        <div class="modal-header">
          <div class="header-title">
            <i class="fas fa-code"></i>
            <span>正则脚本设置</span>
          </div>
          <button class="close-btn" @click="handleClose" @mouseenter="soundManager.playHover()">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <!-- 内容区域 -->
        <div class="modal-content">
          <!-- 左侧列表 -->
          <div class="script-list-panel">
            <div class="panel-header">
              <span>脚本列表</span>
              <button class="add-btn" @click="createNewScript" @mouseenter="soundManager.playHover()">
                <i class="fas fa-plus"></i> 新建
              </button>
            </div>
            
            <div class="script-list">
              <div 
                v-for="(script, index) in scripts" 
                :key="script.id" 
                class="script-item"
                :class="{ active: currentScriptId === script.id }"
                @click="selectScript(script.id)"
                @mouseenter="soundManager.playHover()"
              >
                <div class="item-status" @click.stop="toggleScript(script)">
                  <div class="toggle-dot" :class="{ on: !script.disabled }"></div>
                </div>
                <div class="item-info">
                  <span class="item-name">{{ script.scriptName || '未命名脚本' }}</span>
                  <div class="item-tags">
                    <span class="tag" :class="script.placement">{{ script.placement === 'Input' ? '输入' : '输出' }}</span>
                    <span class="tag regex">{{ getRegexPreview(script.regex) }}</span>
                  </div>
                </div>
                <div class="item-actions">
                   <button class="icon-btn" @click.stop="moveScript(index, -1)" :disabled="index === 0" title="上移">
                     <i class="fas fa-chevron-up"></i>
                   </button>
                   <button class="icon-btn" @click.stop="moveScript(index, 1)" :disabled="index === scripts.length - 1" title="下移">
                     <i class="fas fa-chevron-down"></i>
                   </button>
                   <button class="icon-btn delete" @click.stop="deleteScript(index)" title="删除">
                     <i class="fas fa-trash-alt"></i>
                   </button>
                </div>
              </div>

              <div v-if="scripts.length === 0" class="empty-list">
                <i class="fas fa-scroll"></i>
                <p>暂无正则脚本</p>
              </div>
            </div>
          </div>

          <!-- 右侧编辑区 -->
          <div class="script-editor-panel">
            <div v-if="currentScript" class="editor-container">
              <div class="form-group">
                <label>脚本名称</label>
                <input 
                  v-model="currentScript.scriptName" 
                  type="text" 
                  placeholder="例如：清理思维链"
                  class="input-field"
                >
              </div>

              <div class="form-row">
                <div class="form-group half">
                  <label>生效位置</label>
                  <div class="radio-group">
                    <label class="radio-label" :class="{ active: currentScript.placement === 'Input' }">
                      <input type="radio" value="Input" v-model="currentScript.placement">
                      <span>输入 (发送前)</span>
                    </label>
                    <label class="radio-label" :class="{ active: currentScript.placement === 'Output' }">
                      <input type="radio" value="Output" v-model="currentScript.placement">
                      <span>输出 (接收后)</span>
                    </label>
                  </div>
                </div>
                
                <div class="form-group half">
                  <label>状态</label>
                  <div class="switch-control" :class="{ active: !currentScript.disabled }" @click="currentScript.disabled = !currentScript.disabled">
                    <div class="switch-handle"></div>
                    <span>{{ currentScript.disabled ? '已禁用' : '已启用' }}</span>
                  </div>
                </div>
              </div>

              <div class="form-group">
                <label>正则表达式 (Regex)</label>
                <div class="input-wrapper">
                  <span class="prefix">/</span>
                  <input 
                    v-model="regexBody" 
                    type="text" 
                    placeholder="例如：^(\d+)"
                    class="input-field regex-input"
                    @input="updateRegex"
                  >
                  <span class="suffix">/</span>
                  <input 
                    v-model="regexFlags" 
                    type="text" 
                    placeholder="g"
                    class="input-field flags-input"
                    @input="updateRegex"
                  >
                </div>
                <p class="help-text">支持标准 JS 正则语法。输入 Input 时处理用户消息，Output 时处理 AI 回复。</p>
              </div>

              <div class="form-group full-height">
                <label>替换内容 (Replacement)</label>
                <textarea 
                  v-model="currentScript.replacement" 
                  placeholder="替换后的文本，支持 $1, $2 等捕获组。支持 \n 换行。"
                  class="textarea-field"
                ></textarea>
              </div>
            </div>

            <div v-else class="empty-editor">
              <div class="empty-icon">
                <i class="fas fa-pencil-alt"></i>
              </div>
              <p>选择或创建一个脚本开始编辑</p>
            </div>
          </div>
        </div>

        <!-- 底部按钮 -->
        <div class="modal-footer">
          <button class="btn primary-btn" @click="saveAll" @mouseenter="soundManager.playHover()">
            <i class="fas fa-save"></i> 保存全部
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'save'])
const store = useAppStore()

// 本地状态副本，避免直接修改 Store
const scripts = ref([])
const currentScriptId = ref(null)

// 计算当前选中的脚本对象
const currentScript = computed(() => {
  return scripts.value.find(s => s.id === currentScriptId.value)
})

// 拆分正则字符串为 body 和 flags
const regexBody = ref('')
const regexFlags = ref('')

// 监听 visible 变化，初始化数据
watch(() => props.visible, (newVal) => {
  if (newVal) {
    // 深拷贝 Store 中的脚本数据
    scripts.value = JSON.parse(JSON.stringify(store.globalConfig.regexScripts || []))
    if (scripts.value.length > 0) {
      selectScript(scripts.value[0].id)
    } else {
      currentScriptId.value = null
    }
  }
})

// 监听选中脚本变化，解析正则
watch(currentScript, (newScript) => {
  if (newScript) {
    const match = newScript.regex.match(/^\/(.+)\/([a-z]*)$/)
    if (match) {
      regexBody.value = match[1]
      regexFlags.value = match[2]
    } else {
      regexBody.value = newScript.regex
      regexFlags.value = 'g'
    }
  }
})

function handleClose() {
  soundManager.playClick()
  emit('close')
}

function createNewScript() {
  soundManager.playClick()
  const newId = 'script_' + Date.now()
  scripts.value.push({
    id: newId,
    scriptName: '新建脚本',
    regex: '',
    replacement: '',
    placement: 'Output',
    disabled: false
  })
  selectScript(newId)
}

function selectScript(id) {
  currentScriptId.value = id
}

function toggleScript(script) {
  script.disabled = !script.disabled
  soundManager.playClick()
}

function deleteScript(index) {
  soundManager.playClick()
  const deletedId = scripts.value[index].id
  scripts.value.splice(index, 1)
  if (currentScriptId.value === deletedId) {
    currentScriptId.value = scripts.value.length > 0 ? scripts.value[0].id : null
  }
}

function moveScript(index, direction) {
  const targetIndex = index + direction
  if (targetIndex >= 0 && targetIndex < scripts.value.length) {
    const temp = scripts.value[index]
    scripts.value[index] = scripts.value[targetIndex]
    scripts.value[targetIndex] = temp
    soundManager.playClick()
  }
}

function updateRegex() {
  if (currentScript.value) {
    currentScript.value.regex = `/${regexBody.value}/${regexFlags.value}`
  }
}

function getRegexPreview(regex) {
  if (!regex) return 'Empty'
  if (regex.length > 20) return regex.substring(0, 20) + '...'
  return regex
}

async function saveAll() {
  soundManager.playSuccess()
  store.globalConfig.regexScripts = JSON.parse(JSON.stringify(scripts.value))
  await store.saveGlobalData()
  emit('save')
  emit('close')
}
</script>

<style scoped>
/* 弹窗基础样式 */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(5px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 200;
}

.modal-container {
  width: 90%;
  max-width: 900px;
  height: 80vh;
  background: #1a1a24;
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 12px;
  box-shadow: 0 0 30px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  color: #e0e0e0;
  overflow: hidden;
}

/* 头部 */
.modal-header {
  padding: 15px 20px;
  background: rgba(0, 0, 0, 0.3);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 18px;
  color: #d4a853;
  font-weight: bold;
}

.close-btn {
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  font-size: 20px;
  cursor: pointer;
  transition: color 0.3s;
}

.close-btn:hover {
  color: #fff;
}

/* 内容区布局 */
.modal-content {
  flex: 1;
  display: flex;
  overflow: hidden;
}

/* 左侧列表面板 */
.script-list-panel {
  width: 300px;
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  flex-direction: column;
  background: rgba(0, 0, 0, 0.2);
}

.panel-header {
  padding: 15px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  font-size: 14px;
  color: rgba(255, 255, 255, 0.7);
}

.add-btn {
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  color: #d4a853;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.add-btn:hover {
  background: rgba(212, 168, 83, 0.2);
}

.script-list {
  flex: 1;
  overflow-y: auto;
  padding: 10px;
}

.script-item {
  display: flex;
  align-items: center;
  padding: 10px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 6px;
  margin-bottom: 8px;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all 0.2s;
}

.script-item:hover {
  background: rgba(255, 255, 255, 0.05);
}

.script-item.active {
  background: rgba(212, 168, 83, 0.05);
  border-color: rgba(212, 168, 83, 0.3);
}

.item-status {
  padding: 5px;
  cursor: pointer;
}

.toggle-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #555;
  transition: background 0.3s;
}

.toggle-dot.on {
  background: #4ade80;
  box-shadow: 0 0 5px rgba(74, 222, 128, 0.5);
}

.item-info {
  flex: 1;
  margin-left: 10px;
  overflow: hidden;
}

.item-name {
  display: block;
  font-size: 14px;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-tags {
  display: flex;
  gap: 5px;
}

.tag {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.6);
}

.tag.Input {
  background: rgba(59, 130, 246, 0.2);
  color: #93c5fd;
}

.tag.Output {
  background: rgba(16, 185, 129, 0.2);
  color: #6ee7b7;
}

.tag.regex {
  font-family: monospace;
  max-width: 80px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-actions {
  display: flex;
  gap: 2px;
  opacity: 0;
  transition: opacity 0.2s;
}

.script-item:hover .item-actions {
  opacity: 1;
}

.icon-btn {
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.4);
  width: 24px;
  height: 24px;
  cursor: pointer;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.icon-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.icon-btn.delete:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #f87171;
}

.empty-list {
  text-align: center;
  color: rgba(255, 255, 255, 0.3);
  margin-top: 50px;
}

.empty-list i {
  font-size: 30px;
  margin-bottom: 10px;
}

/* 右侧编辑面板 */
.script-editor-panel {
  flex: 1;
  padding: 20px;
  background: rgba(0, 0, 0, 0.1);
}

.editor-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group.half {
  flex: 1;
}

.form-group.full-height {
  flex: 1;
}

.form-row {
  display: flex;
  gap: 20px;
}

label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  text-transform: uppercase;
  letter-spacing: 1px;
}

.input-field {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 10px;
  border-radius: 4px;
  color: #fff;
  font-size: 14px;
}

.input-field:focus {
  border-color: #d4a853;
  outline: none;
}

.radio-group {
  display: flex;
  gap: 15px;
  background: rgba(0, 0, 0, 0.3);
  padding: 8px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.radio-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.6);
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.2s;
}

.radio-label:hover {
  color: #fff;
}

.radio-label.active {
  color: #d4a853;
  background: rgba(212, 168, 83, 0.1);
}

.radio-label input {
  display: none;
}

.switch-control {
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(0, 0, 0, 0.3);
  padding: 8px 12px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  cursor: pointer;
  height: 40px;
}

.switch-handle {
  width: 36px;
  height: 20px;
  background: #333;
  border-radius: 10px;
  position: relative;
  transition: background 0.3s;
}

.switch-handle::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  background: #fff;
  border-radius: 50%;
  transition: transform 0.3s;
}

.switch-control.active .switch-handle {
  background: #4ade80;
}

.switch-control.active .switch-handle::after {
  transform: translateX(16px);
}

.input-wrapper {
  display: flex;
  align-items: center;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  padding: 0 10px;
}

.regex-input {
  flex: 1;
  border: none;
  background: transparent;
  font-family: monospace;
  color: #e0e0e0;
}

.flags-input {
  width: 50px;
  border: none;
  background: transparent;
  border-left: 1px solid rgba(255, 255, 255, 0.1);
  font-family: monospace;
  color: #d4a853;
  text-align: center;
}

.prefix, .suffix {
  color: rgba(255, 255, 255, 0.4);
  font-family: monospace;
  font-size: 16px;
}

.help-text {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
  margin-top: 4px;
}

.textarea-field {
  flex: 1;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 10px;
  border-radius: 4px;
  color: #fff;
  font-size: 14px;
  font-family: monospace;
  resize: none;
}

.textarea-field:focus {
  border-color: #d4a853;
  outline: none;
}

.empty-editor {
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: rgba(255, 255, 255, 0.3);
}

.empty-icon {
  font-size: 40px;
  margin-bottom: 20px;
}

/* 底部 */
.modal-footer {
  padding: 15px 20px;
  background: rgba(0, 0, 0, 0.3);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  justify-content: flex-end;
}

.primary-btn {
  background: #d4a853;
  color: #0f0f1a;
  border: none;
  padding: 8px 20px;
  border-radius: 4px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 8px;
}

.primary-btn:hover {
  background: #f0d89a;
  transform: translateY(-2px);
}

/* 动画 */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .modal-container,
.modal-leave-active .modal-container {
  transition: transform 0.3s cubic-bezier(0.19, 1, 0.22, 1);
}

.modal-enter-from .modal-container,
.modal-leave-to .modal-container {
  transform: scale(0.95) translateY(10px);
}
</style>