<template>
  <Transition name="fade">
    <div v-if="dialogVisible" class="dialog-overlay" @click="handleOverlayClick">
      <div class="dialog-modal" :class="`variant-${dialogVariant}`" @click.stop>
        <div class="modal-frame">
          <div class="frame-corner corner-tl"></div>
          <div class="frame-corner corner-tr"></div>
          <div class="frame-corner corner-bl"></div>
          <div class="frame-corner corner-br"></div>
        </div>

        <div class="dialog-header">
          <div class="dialog-title-row">
            <span class="dialog-icon" v-if="dialogIconClass">
              <i :class="dialogIconClass"></i>
            </span>
            <h3>{{ dialogTitle }}</h3>
          </div>
          <p v-if="dialogSubtitle" class="dialog-subtitle">{{ dialogSubtitle }}</p>
        </div>

        <div class="dialog-body">
          <p>{{ dialogMessage }}</p>
          <textarea
            v-if="dialogType === 'prompt' && isMultilinePrompt"
            v-model="dialogInputValue"
            ref="inputRef"
            class="dialog-textarea custom-scroll"
            @keyup.ctrl.enter="handleOk"
          ></textarea>
          <input
            v-else-if="dialogType === 'prompt'"
            v-model="dialogInputValue"
            ref="inputRef"
            class="dialog-input"
            @keyup.enter="handleOk"
          />
        </div>

        <div class="dialog-footer">
          <button
            v-if="dialogType !== 'alert'"
            class="dialog-btn cancel"
            @click="handleCancel"
            @mouseenter="soundManager.playHover()"
          >
            取消
          </button>
          <button
            class="dialog-btn confirm"
            @click="handleOk"
            @mouseenter="soundManager.playHover()"
          >
            确定
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, watch, nextTick, computed } from 'vue'
import { useDialog } from '../composables/useDialog'
import { soundManager } from '../utils/sound'

const {
  dialogVisible,
  dialogType,
  dialogTitle,
  dialogMessage,
  dialogInputValue,
  dialogMeta,
  handleOk: originalHandleOk,
  handleCancel: originalHandleCancel
} = useDialog()

const dialogVariant = computed(() => {
  const variant = String(dialogMeta.value?.variant || '').trim()
  return variant || 'default'
})

const dialogSubtitle = computed(() => {
  return String(dialogMeta.value?.subtitle || '').trim()
})

const dialogIconClass = computed(() => {
  if (dialogVariant.value === 'room-closed') return 'fas fa-door-closed'
  if (dialogType.value === 'confirm') return 'fas fa-circle-question'
  if (dialogType.value === 'prompt') return 'fas fa-pen'
  return 'fas fa-circle-info'
})

const isMultilinePrompt = computed(() => {
  if (dialogType.value !== 'prompt') return false
  const val = dialogInputValue.value
  return typeof val === 'string' && (val.length > 50 || val.includes('\n'))
})

const inputRef = ref(null)

function handleOverlayClick() {
  if (dialogType.value === 'alert') {
    handleOk()
  } else {
    handleCancel()
  }
}

function handleOk() {
  soundManager.playConfirm()
  originalHandleOk()
}

function handleCancel() {
  soundManager.playClick()
  originalHandleCancel()
}

watch(dialogVisible, async (val) => {
  if (val && dialogType.value === 'prompt') {
    await nextTick()
    inputRef.value?.focus()
  }
})
</script>

<style scoped>
.dialog-overlay {
  position: fixed;
  inset: 0;
  background: rgba(8, 12, 11, 0.65);
  backdrop-filter: blur(6px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 2000;
}

.dialog-modal {
  width: 90%;
  max-width: 400px;
  background: #14120f;
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 12px;
  padding: 24px;
  position: relative;
  box-shadow: 0 0 30px rgba(0, 0, 0, 0.8), inset 0 0 20px rgba(0, 0, 0, 0.5);
  transition: max-width 0.3s ease;
}

.dialog-modal:has(.dialog-textarea) {
  max-width: 600px;
}

.modal-frame {
  position: absolute;
  inset: 6px;
  pointer-events: none;
}

.frame-corner {
  position: absolute;
  width: 12px;
  height: 12px;
  border-color: #d4a853;
  border-style: solid;
  opacity: 0.6;
}

.corner-tl { top: 0; left: 0; border-width: 2px 0 0 2px; }
.corner-tr { top: 0; right: 0; border-width: 2px 2px 0 0; }
.corner-bl { bottom: 0; left: 0; border-width: 0 0 2px 2px; }
.corner-br { bottom: 0; right: 0; border-width: 0 2px 2px 0; }

.dialog-header {
  margin-bottom: 14px;
}

.dialog-title-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.dialog-icon {
  width: 26px;
  height: 26px;
  border-radius: 999px;
  border: 1px solid rgba(212, 168, 83, 0.45);
  background: rgba(212, 168, 83, 0.12);
  color: #f0d89a;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.dialog-header h3 {
  color: #f0d89a;
  font-size: 18px;
  margin: 0;
  text-align: center;
  letter-spacing: 1px;
}

.dialog-subtitle {
  margin: 8px 0 0;
  text-align: center;
  font-size: 12px;
  color: rgba(224, 224, 224, 0.72);
  letter-spacing: 0.4px;
}

.dialog-body {
  margin-bottom: 24px;
  text-align: center;
}

.dialog-body p {
  color: #e0e0e0;
  font-size: 15px;
  line-height: 1.6;
}

.dialog-input,
.dialog-textarea {
  width: 100%;
  margin-top: 16px;
  padding: 10px;
  background: rgba(0, 0, 0, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  color: #f0d89a;
  outline: none;
  font-family: inherit;
  transition: all 0.25s;
}

.dialog-textarea {
  min-height: 150px;
  max-height: 300px;
  resize: vertical;
  line-height: 1.5;
}

.dialog-input:focus,
.dialog-textarea:focus {
  border-color: #d4a853;
  background: rgba(0, 0, 0, 0.58);
  box-shadow: 0 0 12px rgba(212, 168, 83, 0.16);
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 16px;
}

.dialog-btn {
  padding: 8px 24px;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.dialog-btn.cancel {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: rgba(255, 255, 255, 0.72);
}

.dialog-btn.cancel:hover {
  border-color: rgba(255, 255, 255, 0.34);
  color: rgba(255, 255, 255, 0.95);
  background: rgba(255, 255, 255, 0.07);
}

.dialog-btn.confirm {
  background: rgba(212, 168, 83, 0.12);
  border: 1px solid rgba(212, 168, 83, 0.58);
  color: #d4a853;
}

.dialog-btn.confirm:hover {
  background: rgba(212, 168, 83, 0.22);
  box-shadow: 0 0 15px rgba(212, 168, 83, 0.2);
  color: #f0d89a;
}

/* 房主关闭房间提醒：浅色薄荷主题 + 头尾黑线 */
.dialog-modal.variant-room-closed {
  max-width: 460px;
  background: linear-gradient(180deg, rgba(244, 249, 246, 0.98) 0%, rgba(233, 243, 237, 0.98) 100%);
  border: 1px solid rgba(45, 90, 77, 0.45);
  box-shadow: 0 18px 42px rgba(17, 39, 32, 0.25), inset 0 0 0 1px rgba(255, 255, 255, 0.75);
}

.dialog-modal.variant-room-closed::before,
.dialog-modal.variant-room-closed::after {
  content: '';
  position: absolute;
  left: 22px;
  right: 22px;
  height: 2px;
  background: #1e2f29;
  opacity: 0.86;
  pointer-events: none;
}

.dialog-modal.variant-room-closed::before {
  top: 12px;
}

.dialog-modal.variant-room-closed::after {
  bottom: 12px;
}

.dialog-modal.variant-room-closed .modal-frame {
  display: none;
}

.dialog-modal.variant-room-closed .dialog-icon {
  background: rgba(40, 150, 118, 0.16);
  border-color: rgba(37, 124, 99, 0.45);
  color: #1d6f57;
}

.dialog-modal.variant-room-closed .dialog-header h3 {
  color: #20372f;
}

.dialog-modal.variant-room-closed .dialog-subtitle {
  color: #4b655c;
}

.dialog-modal.variant-room-closed .dialog-body p {
  color: #2e463e;
  font-weight: 600;
}

.dialog-modal.variant-room-closed .dialog-btn.confirm {
  background: linear-gradient(135deg, #20bb8e, #15956f);
  border: 1px solid #117859;
  color: #f4fffb;
  box-shadow: 0 8px 16px rgba(21, 120, 89, 0.24);
}

.dialog-modal.variant-room-closed .dialog-btn.confirm:hover {
  background: linear-gradient(135deg, #23c596, #16a076);
  box-shadow: 0 12px 20px rgba(21, 120, 89, 0.3);
  color: #ffffff;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>