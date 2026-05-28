<template>
  <Transition name="fade">
    <div v-if="visible" class="workflow-editor-overlay" @click.self="emit('close')">
      <div class="workflow-editor-dialog">
        <div class="workflow-editor-header">
          <div>
            <div class="workflow-editor-title">ComfyUI 可视化编辑</div>
            <div class="workflow-editor-subtitle">{{ editorUrl }}</div>
          </div>
          <button class="workflow-editor-close" @click="emit('close')">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="workflow-editor-body">
          <div class="workflow-editor-main">
            <div class="workflow-editor-toolbar">
              <button class="toolbar-btn" @click="reloadIframe">
                <i class="fas fa-rotate-right"></i>
                <span>重新加载</span>
              </button>
              <button class="toolbar-btn" @click="sendWorkflowToIframe()" :disabled="!hasWorkflowPayload || !iframeLoaded">
                <i class="fas fa-paper-plane"></i>
                <span>向编辑器发送当前工作流</span>
              </button>
            </div>

            <div v-if="syncMessage" class="workflow-sync-status" :class="`is-${syncState}`">
              <i class="fas" :class="syncIconClass"></i>
              <span>{{ syncMessage }}</span>
            </div>

            <iframe
              ref="editorFrame"
              class="workflow-editor-frame"
              :key="iframeKey"
              :src="editorUrl"
              allow="clipboard-read; clipboard-write"
              @load="handleIframeLoad"
            ></iframe>

            <p class="workflow-editor-hint">
              {{ editorHintText }}
            </p>
          </div>

          <div class="workflow-editor-side">
            <div class="side-card">
              <div class="side-card-header">
                <span>{{ currentWorkflowTitle }}</span>
                <button class="side-action-btn" @click="copyCurrentWorkflow">
                  <i class="fas fa-copy"></i>
                  <span>复制</span>
                </button>
              </div>
              <textarea
                class="workflow-json-textarea readonly"
                :value="workflowText"
                readonly
              ></textarea>
            </div>

            <div class="side-card">
              <div class="side-card-header">
                <span>回写 JSON</span>
                <div class="side-card-actions">
                  <button class="side-action-btn" @click="fillEditableFromCurrent">
                    <i class="fas fa-arrow-down"></i>
                    <span>填入当前</span>
                  </button>
                  <button class="side-action-btn" @click="editableJsonText = ''">
                    <i class="fas fa-eraser"></i>
                    <span>清空</span>
                  </button>
                </div>
              </div>
              <textarea
                v-model="editableJsonText"
                class="workflow-json-textarea"
                placeholder="把 ComfyUI 导出的标准工作流 JSON 或 API Prompt JSON 粘贴到这里，然后点击“应用回写”"
              ></textarea>
              <button class="apply-json-btn" @click="handleApplyJson" :disabled="!editableJsonText.trim()">
                <i class="fas fa-check"></i>
                <span>应用回写</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  comfyUrl: {
    type: String,
    default: 'http://localhost:8188'
  },
  workflowText: {
    type: String,
    default: ''
  },
  workflowPayload: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['close', 'apply-json'])

const editorFrame = ref(null)
const iframeKey = ref(0)
const editableJsonText = ref('')
const iframeLoaded = ref(false)
const syncState = ref('idle')
const syncMessage = ref('')

const editorUrl = computed(() => {
  return String(props.comfyUrl || 'http://localhost:8188').trim().replace(/\/$/, '') || 'http://localhost:8188'
})

const hasWorkflowPayload = computed(() => {
  return Boolean(props.workflowPayload && typeof props.workflowPayload === 'object')
})

const currentWorkflowTitle = computed(() => {
  if (hasWorkflowPayload.value) return '当前标准工作流 JSON'
  if (String(props.workflowText || '').trim()) return '当前 API Prompt JSON'
  return '当前工作流 JSON'
})

const syncIconClass = computed(() => {
  switch (syncState.value) {
    case 'success':
      return 'fa-circle-check'
    case 'warning':
      return 'fa-triangle-exclamation'
    case 'info':
      return 'fa-circle-info'
    default:
      return 'fa-wand-magic-sparkles'
  }
})

const editorHintText = computed(() => {
  if (!String(props.workflowText || '').trim()) {
    return '当前还没有可用的工作流数据。请先在文生图设置中导入或应用 ComfyUI 工作流。'
  }

  if (!hasWorkflowPayload.value) {
    return '当前导入的是 API Prompt JSON：它可以直接执行，但 ComfyUI 原生可视化编辑器无法稳定还原成图形节点。右侧显示的是当前 API Prompt，可在回写区手动编辑 JSON，或重新导入标准工作流 JSON 后再进行可视化编辑。'
  }

  return '该区域直接加载 ComfyUI 原生前端。若当前环境允许访问编辑器内部实例，窗口会在加载后自动尝试同步右侧这份标准工作流；若原生前端未响应自动同步，点击“向编辑器发送当前工作流”后会得到明确提示，并可改用右侧 JSON 手动导入。'
})

watch(() => props.visible, (visible) => {
  if (visible) {
    editableJsonText.value = props.workflowText || ''
    iframeLoaded.value = false

    if (!String(props.workflowText || '').trim()) {
      setSyncFeedback('info', '当前还没有可同步的工作流数据。')
    } else if (hasWorkflowPayload.value) {
      setSyncFeedback('info', '编辑器加载完成后将尝试自动同步当前标准工作流。')
    } else {
      setSyncFeedback('warning', '当前导入的是 API Prompt JSON，只能手动编辑 JSON，无法直接同步到可视化编辑器。')
    }
    return
  }

  iframeLoaded.value = false
  setSyncFeedback('idle', '')
})

function setSyncFeedback(state = 'idle', message = '') {
  syncState.value = state
  syncMessage.value = message
}

function reloadIframe() {
  iframeLoaded.value = false
  if (hasWorkflowPayload.value) {
    setSyncFeedback('info', '正在重新加载 ComfyUI 编辑器，加载后会再次尝试同步当前标准工作流。')
  } else if (String(props.workflowText || '').trim()) {
    setSyncFeedback('warning', '当前导入的是 API Prompt JSON，重新加载后仍需手动编辑或重新导入标准工作流。')
  } else {
    setSyncFeedback('info', '正在重新加载 ComfyUI 编辑器。')
  }
  iframeKey.value += 1
}

async function copyText(text) {
  const safeText = String(text || '')
  if (!safeText) return
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(safeText)
    return
  }

  const textarea = document.createElement('textarea')
  textarea.value = safeText
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  document.execCommand('copy')
  document.body.removeChild(textarea)
}

function copyCurrentWorkflow() {
  copyText(props.workflowText).catch((error) => {
    console.error('复制工作流 JSON 失败:', error)
  })
}

function fillEditableFromCurrent() {
  editableJsonText.value = props.workflowText || ''
}

function hasSameOriginEditorAccess(targetWindow) {
  if (!targetWindow) return false
  try {
    void targetWindow.location.href
    return true
  } catch {
    return false
  }
}

async function tryLoadWorkflowThroughEditorInstance(targetWindow, workflowPayload) {
  if (!hasSameOriginEditorAccess(targetWindow) || !workflowPayload || typeof workflowPayload !== 'object') {
    return false
  }

  const seen = new Set()
  const candidates = [
    targetWindow.app,
    targetWindow.window?.app,
    targetWindow.ComfyApp?.app,
    targetWindow.__COMFY_APP__,
    targetWindow.comfyApp,
    targetWindow
  ].filter(Boolean)

  for (const candidate of candidates) {
    if (seen.has(candidate)) continue
    seen.add(candidate)

    if (typeof candidate?.loadGraphData === 'function') {
      await candidate.loadGraphData(workflowPayload)
      return true
    }
  }

  return false
}

async function sendWorkflowToIframe(options = {}) {
  const { mode = 'manual', allowClipboardFallback = mode === 'manual' } = options

  if (!hasWorkflowPayload.value) {
    setSyncFeedback('warning', '当前导入的是 API Prompt JSON，无法直接同步到 ComfyUI 可视化编辑器。请先导入标准工作流 JSON。')
    return false
  }

  const targetWindow = editorFrame.value?.contentWindow
  if (!targetWindow) {
    setSyncFeedback('warning', 'ComfyUI 编辑器还未加载完成，请稍后重试。')
    return false
  }

  try {
    const loaded = await tryLoadWorkflowThroughEditorInstance(targetWindow, props.workflowPayload)
    if (loaded) {
      setSyncFeedback('success', mode === 'auto' ? '已自动同步当前标准工作流到编辑器。' : '已同步当前标准工作流到编辑器。')
      return true
    }
  } catch (error) {
    console.warn('向 ComfyUI 编辑器加载工作流失败，将回退为消息发送提示:', error)
  }

  targetWindow.postMessage({
    type: 'yishijie:comfyui-workflow-import',
    payload: props.workflowPayload
  }, '*')

  if (allowClipboardFallback) {
    try {
      await copyText(props.workflowText)
      setSyncFeedback('warning', '当前 ComfyUI 原生前端未响应自动导入，已将当前标准工作流 JSON 复制到剪贴板。请在左侧编辑器中粘贴或手动导入。')
    } catch (error) {
      console.error('复制工作流 JSON 失败:', error)
      setSyncFeedback('warning', '当前 ComfyUI 原生前端未响应自动导入，请使用右侧当前标准工作流 JSON 手动导入。')
    }
    return false
  }

  setSyncFeedback('info', '已尝试向当前 ComfyUI 前端发送同步请求；若左侧工作流未变化，可点击“向编辑器发送当前工作流”获取手动导入提示。')
  return false
}

function handleApplyJson() {
  emit('apply-json', editableJsonText.value)
}

async function handleIframeLoad() {
  iframeLoaded.value = true

  if (!props.visible) return

  if (!String(props.workflowText || '').trim()) {
    setSyncFeedback('info', '当前还没有可同步的工作流数据。')
    return
  }

  if (!hasWorkflowPayload.value) {
    setSyncFeedback('warning', '当前导入的是 API Prompt JSON，只能在右侧手动编辑 JSON，无法直接还原到可视化编辑器。')
    return
  }

  await sendWorkflowToIframe({ mode: 'auto', allowClipboardFallback: false })
}

function handleWindowMessage(event) {
  const data = event?.data
  if (!data || typeof data !== 'object') return

  if (data.type === 'yishijie:comfyui-workflow-export' && data.payload) {
    setSyncFeedback('success', '已从 ComfyUI 编辑器接收当前工作流，可直接应用回写。')
    emit('apply-json', JSON.stringify(data.payload, null, 2))
  }
}

onMounted(() => {
  window.addEventListener('message', handleWindowMessage)
})

onBeforeUnmount(() => {
  window.removeEventListener('message', handleWindowMessage)
})
</script>

<style scoped>
.workflow-editor-overlay {
  position: fixed;
  inset: 0;
  z-index: 260;
  background: rgba(8, 10, 20, 0.72);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.workflow-editor-dialog {
  width: min(1500px, 96vw);
  height: min(900px, 92vh);
  background: linear-gradient(180deg, rgba(28, 24, 44, 0.96), rgba(16, 18, 32, 0.98));
  border: 1px solid rgba(212, 168, 83, 0.32);
  border-radius: 18px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.workflow-editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 22px;
  border-bottom: 1px solid rgba(212, 168, 83, 0.18);
  background: rgba(255, 255, 255, 0.03);
}

.workflow-editor-title {
  font-size: 18px;
  color: #f4e2b4;
  font-weight: 600;
}

.workflow-editor-subtitle {
  margin-top: 4px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.58);
}

.workflow-editor-close {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.05);
  color: #fff;
  cursor: pointer;
}

.workflow-editor-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(360px, 0.9fr);
  gap: 16px;
  padding: 16px;
}

.workflow-editor-main,
.workflow-editor-side {
  min-height: 0;
}

.workflow-editor-main {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.workflow-editor-toolbar {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.toolbar-btn,
.side-action-btn,
.apply-json-btn {
  border: 1px solid rgba(212, 168, 83, 0.24);
  background: rgba(212, 168, 83, 0.08);
  color: #f0d89a;
  border-radius: 10px;
  padding: 9px 12px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: background 0.2s, border-color 0.2s;
}

.toolbar-btn:hover:not(:disabled),
.side-action-btn:hover:not(:disabled),
.apply-json-btn:hover:not(:disabled) {
  background: rgba(212, 168, 83, 0.16);
  border-color: rgba(212, 168, 83, 0.4);
}

.toolbar-btn:disabled,
.side-action-btn:disabled,
.apply-json-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.workflow-sync-status {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid rgba(130, 172, 224, 0.22);
  background: rgba(72, 102, 156, 0.12);
  color: rgba(232, 241, 255, 0.92);
  font-size: 12px;
  line-height: 1.55;
}

.workflow-sync-status.is-success {
  border-color: rgba(109, 196, 147, 0.24);
  background: rgba(53, 119, 84, 0.16);
  color: #dff7e8;
}

.workflow-sync-status.is-warning {
  border-color: rgba(212, 168, 83, 0.28);
  background: rgba(130, 92, 18, 0.18);
  color: #f5dfab;
}

.workflow-sync-status.is-info {
  border-color: rgba(130, 172, 224, 0.22);
  background: rgba(72, 102, 156, 0.12);
  color: rgba(232, 241, 255, 0.92);
}

.workflow-editor-frame {
  flex: 1;
  min-height: 0;
  width: 100%;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  background: #10131f;
}

.workflow-editor-hint {
  margin: 0;
  font-size: 12px;
  line-height: 1.55;
  color: rgba(255, 255, 255, 0.64);
}

.workflow-editor-side {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.side-card {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.side-card:first-child {
  flex: 0 0 38%;
}

.side-card:last-child {
  flex: 1;
}

.side-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: #f4e2b4;
  font-size: 13px;
}

.side-card-actions {
  display: flex;
  gap: 8px;
}

.workflow-json-textarea {
  flex: 1;
  min-height: 0;
  width: 100%;
  resize: none;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(3, 6, 14, 0.56);
  color: #f5f1e8;
  padding: 12px;
  line-height: 1.55;
  font-size: 12px;
  font-family: 'Consolas', 'JetBrains Mono', monospace;
}

.workflow-json-textarea.readonly {
  color: rgba(255, 255, 255, 0.8);
}

.apply-json-btn {
  align-self: flex-end;
}

@media (max-width: 1100px) {
  .workflow-editor-body {
    grid-template-columns: 1fr;
  }

  .workflow-editor-side {
    flex-direction: row;
  }

  .side-card {
    flex: 1;
  }
}

@media (max-width: 768px) {
  .workflow-editor-overlay {
    padding: 10px;
  }

  .workflow-editor-dialog {
    width: 100%;
    height: 100%;
    border-radius: 14px;
  }

  .workflow-editor-side {
    flex-direction: column;
  }
}
</style>