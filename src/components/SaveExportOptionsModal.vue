
<template>
  <Transition name="fade">
    <div v-if="visible" class="export-modal-overlay" @click.self="handleCancel">
      <div class="export-modal">
        <div class="modal-header">
          <h3 class="modal-title">导出存档</h3>
          <p class="modal-subtitle">
            <i class="fas fa-bookmark"></i>
            {{ saveName || '当前存档' }}
          </p>
        </div>

        <div class="modal-body">
          <p class="modal-hint">
            勾选需要一并导出的内容（默认仅导出存档本身）
          </p>

          <div class="quick-actions">
            <button class="quick-btn" @click="selectAll">
              <i class="fas fa-check-square"></i>
              全选
            </button>
            <button class="quick-btn" @click="clearAll">
              <i class="far fa-square"></i>
              全不选
            </button>
          </div>

          <div class="options-list">
            <label
              v-for="opt in optionDefs"
              :key="opt.key"
              class="option-item"
              :class="{ checked: options[opt.key] }"
            >
              <input
                type="checkbox"
                v-model="options[opt.key]"
                class="option-checkbox"
              />
              <span class="check-icon">
                <i :class="options[opt.key] ? 'fas fa-check-square' : 'far fa-square'"></i>
              </span>
              <div class="option-content">
                <div class="option-title">
                  <i :class="opt.icon"></i>
                  {{ opt.label }}
                </div>
                <div class="option-desc" v-if="opt.desc">{{ opt.desc }}</div>
              </div>
            </label>
          </div>

          <Transition name="warn">
            <div v-if="options.apis" class="api-warning">
              <i class="fas fa-exclamation-triangle"></i>
              <div class="warning-content">
                <strong>风险提示：</strong>
                导出 API 配置会将主对话 API、文生图、文生视频的 URL 与 API Key
                以<b>明文</b>形式写入 JSON 文件。
                请妥善保管该文件，<b>不要分享给他人</b>。
              </div>
            </div>
          </Transition>
        </div>

        <div class="modal-footer">
          <button class="btn btn-secondary" @click="handleCancel">
            <i class="fas fa-times"></i>
            取消
          </button>
          <button class="btn btn-primary" @click="handleConfirm">
            <i class="fas fa-file-export"></i>
            确认导出
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, watch } from 'vue'
import { soundManager } from '../utils/sound'

const props = defineProps({
  visible: { type: Boolean, default: false },
  saveName: { type: String, default: '' }
})

const emit = defineEmits(['close', 'confirm'])

const optionDefs = [
  {
    key: 'presets',
    label: '预设（全部）',
    icon: 'fas fa-cogs',
    desc: '导出所有提示词预设包'
  },
  {
    key: 'worldBooks',
    label: '世界书（全部）',
    icon: 'fas fa-book',
    desc: '导出所有世界书与剧情书包'
  },
  {
    key: 'apiPresets',
    label: 'API 预设（全部）',
    icon: 'fas fa-list',
    desc: '导出所有 API 配置预设'
  },
  {
    key: 'apis',
    label: 'API（全部）',
    icon: 'fas fa-key',
    desc: '主对话 / 文生图 / 文生视频 的 URL 与密钥'
  },
  {
    key: 'imageGenSettings',
    label: '文生图设置',
    icon: 'fas fa-image',
    desc: '文生图 / 文生视频的模型、采样、提示词模板（不含密钥）'
  },
  {
    key: 'gallery',
    label: '图库（全部）',
    icon: 'fas fa-photo-video',
    desc: '导出全部图片与视频，文件可能较大'
  }
]

const createDefaultOptions = () => ({
  presets: false,
  worldBooks: false,
  apiPresets: false,
  apis: false,
  imageGenSettings: false,
  gallery: false
})

const options = ref(createDefaultOptions())

watch(
  () => props.visible,
  (val) => {
    if (val) {
      options.value = createDefaultOptions()
    }
  }
)

function selectAll() {
  soundManager.playClick()
  Object.keys(options.value).forEach((k) => {
    options.value[k] = true
  })
}

function clearAll() {
  soundManager.playClick()
  Object.keys(options.value).forEach((k) => {
    options.value[k] = false
  })
}

function handleCancel() {
  soundManager.playClick()
  emit('close')
}

function handleConfirm() {
  soundManager.playConfirm()
  emit('confirm', { ...options.value })
}
</script>

<style scoped>
.export-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 15, 26, 0.75);
  backdrop-filter: blur(4px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 200;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.export-modal {
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-glow: rgba(212, 168, 83, 0.4);
  --bg-panel: #1a1a2e;
  --text-primary: #ffffff;
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-dim: rgba(255, 255, 255, 0.4);
  --glass-border: rgba(255, 255, 255, 0.1);
  --warn-color: #f59e0b;

  width: 100%;
  max-width: 540px;
  max-height: 90vh;
  background: var(--bg-panel);
  border: 1px solid var(--glass-border);
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.modal-header {
  padding: 24px 28px 16px;
  border-bottom: 1px solid var(--glass-border);
  background: linear-gradient(
    135deg,
    rgba(212, 168, 83, 0.08) 0%,
    transparent 100%
  );
}

.modal-title {
  margin: 0 0 6px;
  font-size: 22px;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: 1px;
}

.modal-subtitle {
  margin: 0;
  font-size: 13px;
  color: var(--gold-light);
  display: flex;
  align-items: center;
  gap: 6px;
}

.modal-body {
  padding: 20px 28px;
  overflow-y: auto;
  flex: 1;
}

.modal-hint {
  margin: 0 0 14px;
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.6;
}

.quick-actions {
  display: flex;
  gap: 10px;
  margin-bottom: 14px;
}

.quick-btn {
  padding: 6px 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--glass-border);
  border-radius: 6px;
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.quick-btn:hover {
  color: var(--gold-light);
  border-color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1);
}

.options-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.option-item {
  position: relative;
  padding: 12px 14px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--glass-border);
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  transition: all 0.25s ease;
  user-select: none;
}

.option-item:hover {
  background: rgba(212, 168, 83, 0.06);
  border-color: rgba(212, 168, 83, 0.3);
}

.option-item.checked {
  background: rgba(212, 168, 83, 0.1);
  border-color: var(--gold-primary);
  box-shadow: 0 0 12px rgba(212, 168, 83, 0.15);
}

.option-checkbox {
  display: none;
}

.check-icon {
  font-size: 18px;
  color: var(--text-dim);
  flex-shrink: 0;
  margin-top: 2px;
  transition: color 0.2s ease;
}

.option-item.checked .check-icon {
  color: var(--gold-primary);
}

.option-content {
  flex: 1;
  min-width: 0;
}

.option-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  gap: 8px;
}

.option-title i {
  color: var(--gold-primary);
  font-size: 13px;
  width: 16px;
  text-align: center;
}

.option-desc {
  margin-top: 4px;
  font-size: 12px;
  color: var(--text-dim);
  line-height: 1.5;
}

.api-warning {
  margin-top: 14px;
  padding: 12px 14px;
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.4);
  border-radius: 10px;
  display: flex;
  gap: 10px;
  align-items: flex-start;
  color: #fde68a;
  font-size: 12.5px;
  line-height: 1.6;
}

.api-warning > i {
  color: var(--warn-color);
  font-size: 18px;
  flex-shrink: 0;
  margin-top: 1px;
}

.api-warning b {
  color: var(--warn-color);
}

.warning-content {
  flex: 1;
}

.modal-footer {
  padding: 16px 28px 22px;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  border-top: 1px solid var(--glass-border);
  background: rgba(0, 0, 0, 0.2);
}

.btn {
  padding: 9px 20px;
  border: 1px solid transparent;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.25s ease;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: inherit;
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.04);
  border-color: var(--glass-border);
  color: var(--text-secondary);
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text-primary);
}

.btn-primary {
  background: linear-gradient(135deg, var(--gold-primary) 0%, #b8923f 100%);
  color: #1a1a2e;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(212, 168, 83, 0.3);
}

.btn-primary:hover {
  filter: brightness(1.1);
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(212, 168, 83, 0.45);
}

.btn-primary:active {
  transform: translateY(0);
}

/* 滚动条美化 */
.modal-body::-webkit-scrollbar {
  width: 6px;
}

.modal-body::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.3);
  border-radius: 3px;
}

.modal-body::-webkit-scrollbar-thumb:hover {
  background: rgba(212, 168, 83, 0.5);
}

/* 过渡动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}

.fade-enter-active .export-modal,
.fade-leave-active .export-modal {
  transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.25s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.fade-enter-from .export-modal,
.fade-leave-to .export-modal {
  transform: scale(0.95) translateY(10px);
  opacity: 0;
}

.warn-enter-active,
.warn-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease, max-height 0.3s ease;
  overflow: hidden;
}

.warn-enter-from,
.warn-leave-to {
  opacity: 0;
  transform: translateY(-4px);
  max-height: 0;
  margin-top: 0;
  padding-top: 0;
  padding-bottom: 0;
}

.warn-enter-to,
.warn-leave-from {
  max-height: 200px;
}

/* 移动端适配 */
@media (max-width: 600px) {
  .export-modal {
    max-width: 100%;
    max-height: 95vh;
    border-radius: 12px;
  }

  .modal-header {
    padding: 18px 20px 14px;
  }

  .modal-title {
    font-size: 18px;
  }

  .modal-body {
    padding: 16px 20px;
  }

  .modal-footer {
    padding: 14px 20px 18px;
    flex-direction: column-reverse;
  }

  .btn {
    width: 100%;
    justify-content: center;
  }

  .option-item {
    padding: 10px 12px;
  }

  .option-title {
    font-size: 13px;
  }

  .option-desc {
    font-size: 11.5px;
  }
}
</style>