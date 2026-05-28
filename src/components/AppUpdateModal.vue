<template>
  <Transition name="install-guide-fade">
    <div v-if="visible" class="install-guide-mask">
      <div class="gs-prompt">
        <div class="gs-prompt-border">
          <div class="gs-corner-tl"></div>
          <div class="gs-corner-tr"></div>
          <div class="gs-corner-bl"></div>
          <div class="gs-corner-br"></div>
        </div>

        <div class="gs-prompt-inner">
          <!-- 头部 -->
          <div class="gs-prompt-header">
            <div class="gs-prompt-avatar-wrapper">
              <div class="gs-avatar-ring"></div>
              <img :src="maidenAvatar" alt="圣女引导" class="gs-prompt-avatar" />
            </div>
            <div class="gs-prompt-title-group">
              <span class="gs-prompt-subtitle">HOLY MAIDEN NOTICE</span>
              <h3 class="gs-prompt-title">{{ headerTitle }}</h3>
              <div class="gs-prompt-divider">
                <span class="gs-div-line"></span>
                <span class="gs-div-diamond"></span>
                <span class="gs-div-line"></span>
              </div>
            </div>
          </div>

          <!-- ====== 状态 1：发现新版（待用户确认） ====== -->
          <div v-if="phase === 'available'" class="gs-prompt-body">
            <!-- 整包升级：显示简化提示 -->
            <template v-if="isNativeUpdate">
              <p class="gs-prompt-desc">
                当前需要进行客户端更新，<br />
                请下载最新版客户端进行更新。
              </p>

              <div class="gs-prompt-status is-ready">
                <i class="fas fa-info-circle"></i>
                <span>点击下方按钮将跳转到下载页面。</span>
              </div>
            </template>

            <!-- 资源热更新：显示完整信息 -->
            <template v-else>
              <p class="gs-prompt-desc">
                圣女观察到新的篇章已经抵达。<br />
                是否需要现在更新？
              </p>

              <div class="ota-meta-block">
                <div class="ota-meta-row">
                  <span class="ota-meta-label">最新版本</span>
                  <span class="ota-meta-value version-tag">{{ versionLabel }}</span>
                </div>
                <div v-if="info?.size" class="ota-meta-row">
                  <span class="ota-meta-label">下载大小</span>
                  <span class="ota-meta-value">{{ formatSize(info.size) }}</span>
                </div>
                <div v-if="updateTypeLabel" class="ota-meta-row">
                  <span class="ota-meta-label">更新类型</span>
                  <span class="ota-meta-value">{{ updateTypeLabel }}</span>
                </div>
              </div>

              <div v-if="info?.changelog" class="ota-changelog-block">
                <div class="ota-changelog-title">
                  <i class="fas fa-scroll"></i>
                  <span>更新日志</span>
                </div>
                <pre class="ota-changelog-content">{{ info.changelog }}</pre>
              </div>

              <div class="gs-prompt-status is-ready">
                <i class="fas fa-info-circle"></i>
                <span>{{ readyHint }}</span>
              </div>
            </template>
          </div>

          <!-- ====== 状态 2：下载中 ====== -->
          <div v-else-if="phase === 'downloading'" class="gs-prompt-body">
            <p class="gs-prompt-desc">
              正在为你下载最新篇章…<br />
              请保持网络畅通。
            </p>
            <div class="ota-progress-block">
              <div class="ota-progress-bar">
                <div
                  class="ota-progress-fill"
                  :style="{ width: (progressPercent >= 0 ? progressPercent : 0) + '%' }"
                ></div>
              </div>
              <div class="ota-progress-text">
                <span>{{ progressPercent >= 0 ? progressPercent + '%' : '下载中…' }}</span>
                <span v-if="info?.size">
                  {{ formatSize(realDownloadedBytes) }} / {{ formatSize(info.size) }}
                </span>
              </div>
              <div v-if="speedText || etaText" class="ota-progress-detail">
                <span v-if="speedText" class="ota-speed">{{ speedText }}</span>
                <span v-if="etaText" class="ota-eta">{{ etaText }}</span>
              </div>
            </div>
          </div>

          <!-- ====== 状态 3：应用中（解压） ====== -->
          <div v-else-if="phase === 'applying'" class="gs-prompt-body">
            <p class="gs-prompt-desc">
              正在应用更新，请稍候…
            </p>
            <div class="ota-progress-block">
              <div class="ota-spinner"><i class="fas fa-circle-notch fa-spin"></i></div>
            </div>
          </div>

          <!-- ====== 状态 4：完成（提示重启） ====== -->
          <div v-else-if="phase === 'done'" class="gs-prompt-body">
            <p class="gs-prompt-desc">
              更新已经下载完成！<br />
              {{ doneHint }}
            </p>
            <div class="gs-prompt-status is-ready">
              <i class="fas fa-check-circle"></i>
              <span>新版本将在重启后生效。</span>
            </div>
          </div>

          <!-- ====== 状态 5：错误 ====== -->
          <div v-else-if="phase === 'error'" class="gs-prompt-body">
            <p class="gs-prompt-desc">
              更新失败，请稍后再试。
            </p>
            <div class="gs-prompt-status is-error">
              <i class="fas fa-exclamation-triangle"></i>
              <span>{{ lastError || '未知错误' }}</span>
            </div>
          </div>

          <!-- ====== 按钮 ====== -->
          <div class="gs-prompt-actions">
            <!-- 状态 1：取消 / 下载 -->
            <template v-if="phase === 'available'">
              <button
                v-if="!info?.forced"
                type="button"
                class="gs-btn gs-btn-deny"
                @click="onSkip"
              >
                <span class="gs-btn-text">取消</span>
              </button>
              <button
                v-if="isNativeUpdate"
                type="button"
                class="gs-btn gs-btn-accept"
                @click="onGoToDownloadPage"
              >
                <i class="fas fa-external-link-alt"></i>
                <span class="gs-btn-text">前往下载</span>
              </button>
              <button
                v-else
                type="button"
                class="gs-btn gs-btn-accept"
                @click="onApply"
              >
                <i class="fas fa-download"></i>
                <span class="gs-btn-text">{{ acceptLabel }}</span>
              </button>
            </template>

            <!-- 状态 2-3：下载/应用中 → 后台下载按钮 -->
            <template v-else-if="phase === 'downloading' || phase === 'applying'">
              <button type="button" class="gs-btn gs-btn-deny" @click="onBackground">
                <i class="fas fa-window-minimize"></i>
                <span class="gs-btn-text">后台下载</span>
              </button>
            </template>

            <!-- 状态 4：完成 → 立即重启 / 稍后再说 -->
            <template v-else-if="phase === 'done'">
              <button type="button" class="gs-btn gs-btn-deny" @click="onLater">
                <span class="gs-btn-text">{{ laterLabel }}</span>
              </button>
              <button
                v-if="canRelaunch"
                type="button"
                class="gs-btn gs-btn-accept"
                @click="onRestart"
              >
                <i class="fas fa-redo"></i>
                <span class="gs-btn-text">立即重启</span>
              </button>
            </template>

            <!-- 状态 5：错误 → 关闭 / 重试 -->
            <template v-else-if="phase === 'error'">
              <button type="button" class="gs-btn gs-btn-deny" @click="onSkip">
                <span class="gs-btn-text">关闭</span>
              </button>
              <button type="button" class="gs-btn gs-btn-accept" @click="onApply">
                <i class="fas fa-redo"></i>
                <span class="gs-btn-text">重试</span>
              </button>
            </template>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { computed } from 'vue'
import maidenAvatar from '../assets/holy_maiden_chibi_transparent.png'
import { soundManager } from '../utils/sound'

const props = defineProps({
  visible: { type: Boolean, default: false },
  phase: {
    type: String,
    default: 'available',
    validator: (v) => ['available', 'downloading', 'applying', 'done', 'error', 'idle'].includes(v)
  },
  info: { type: Object, default: null },
  progress: { type: Number, default: 0 },
  speed: { type: Number, default: 0 },
  eta: { type: Number, default: -1 },
  downloadedSize: { type: Number, default: 0 },
  lastError: { type: String, default: '' },
  isElectron: { type: Boolean, default: false },
  isCapacitorApp: { type: Boolean, default: false }
})

const emit = defineEmits(['skip', 'apply', 'restart', 'later', 'background'])

const headerTitle = computed(() => {
  switch (props.phase) {
    case 'downloading': return '正在下载更新…'
    case 'applying': return '正在应用更新…'
    case 'done': return '更新已下载，重启后生效'
    case 'error': return '更新出现问题'
    default: return '有更新可下载，是否需要更新？'
  }
})

const versionLabel = computed(() => {
  if (!props.info) return ''
  const latest = props.info.latestBundleVersion || props.info.latestNativeVersion || ''
  const cur = props.info.currentBundleVersion || ''
  if (cur && latest) return `v${latest}（当前 v${cur}）`
  if (latest) return `v${latest}`
  return ''
})

const isNativeUpdate = computed(() => props.info?.type === 'native')

const NATIVE_UPDATE_DOWNLOAD_URL = 'https://discord.com/channels/1134557553011998840/1466037119926407340'

const updateTypeLabel = computed(() => {
  if (!props.info?.type) return ''
  if (props.info.type === 'bundle') return '资源热更新（无需重新安装）'
  if (props.info.type === 'native') return '客户端更新（需下载新安装包）'
  return ''
})

const readyHint = computed(() => {
  if (props.isCapacitorApp) {
    return '点击下载后，更新将在后台完成；下载结束后请按提示手动重启应用。'
  }
  return '点击下载后，更新将在后台完成；下载结束后可立即重启应用。'
})

const acceptLabel = computed(() => {
  return '下载'
})

const doneHint = computed(() => {
  if (canRelaunch.value) return '点击"立即重启"应用新版本，或选择"稍后重启"。'
  return '请手动关闭应用并重新打开，新版本将自动生效。'
})

const laterLabel = computed(() => {
  return props.canRelaunch ? '稍后重启' : '我知道了'
})

const canRelaunch = computed(() => props.isElectron)

const progressPercent = computed(() => {
  return Math.max(0, Math.min(100, Math.floor(Number(props.progress) || 0)))
})

const realDownloadedBytes = computed(() => {
  // 优先使用真实的已下载字节数
  if (props.downloadedSize > 0) return props.downloadedSize
  if (!props.info?.size) return 0
  return Math.floor((props.info.size * progressPercent.value) / 100)
})

const speedText = computed(() => {
  const s = Number(props.speed) || 0
  if (s <= 0) return ''
  if (s >= 1024 * 1024) return `${(s / 1024 / 1024).toFixed(1)} MB/s`
  if (s >= 1024) return `${(s / 1024).toFixed(0)} KB/s`
  return `${s.toFixed(0)} B/s`
})

const etaText = computed(() => {
  const e = Number(props.eta)
  if (!Number.isFinite(e) || e < 0) return ''
  if (e < 60) return `剩余 ${e}秒`
  if (e < 3600) return `剩余 ${Math.floor(e / 60)}分${e % 60}秒`
  return `剩余 ${Math.floor(e / 3600)}时${Math.floor((e % 3600) / 60)}分`
})

function formatSize(bytes) {
  const n = Number(bytes) || 0
  if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(2)} MB`
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${n} B`
}

function onSkip() {
  soundManager.playClick()
  emit('skip')
}

function onApply() {
  soundManager.playConfirm()
  emit('apply')
}

function onGoToDownloadPage() {
  soundManager.playConfirm()
  try {
    if (window.yishijieNative?.openExternal) {
      window.yishijieNative.openExternal(NATIVE_UPDATE_DOWNLOAD_URL)
    } else {
      window.open(NATIVE_UPDATE_DOWNLOAD_URL, '_blank')
    }
  } catch {
    window.open(NATIVE_UPDATE_DOWNLOAD_URL, '_blank')
  }
}

function onBackground() {
  soundManager.playClick()
  emit('background')
}

function onRestart() {
  soundManager.playConfirm()
  emit('restart')
}

function onLater() {
  soundManager.playClick()
  emit('later')
}
</script>

<style scoped>
/* ===== 复用 StartScreen 的 P5 风格美化 ===== */
.install-guide-fade-enter-active,
.install-guide-fade-leave-active {
  transition: opacity 0.3s ease;
}
.install-guide-fade-enter-from,
.install-guide-fade-leave-to {
  opacity: 0;
}

.install-guide-mask {
  position: fixed;
  inset: 0;
  z-index: 220;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(20, 22, 28, 0.7);
  backdrop-filter: blur(8px);
}

.gs-prompt {
  position: relative;
  width: min(540px, 92vw);
  background: #eae5d9;
  border-radius: 4px;
  box-shadow:
    0 24px 48px rgba(0, 0, 0, 0.4),
    inset 0 0 0 1px rgba(255, 255, 255, 0.6);
  padding: 6px;
  animation: gsPromptPop 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.gs-prompt-border {
  position: absolute;
  inset: 6px;
  border: 1px solid rgba(198, 175, 126, 0.5);
  pointer-events: none;
  z-index: 10;
}

.gs-corner-tl, .gs-corner-tr, .gs-corner-bl, .gs-corner-br {
  position: absolute;
  width: 12px;
  height: 12px;
  border: 2px solid #c6af7e;
}
.gs-corner-tl { top: -2px; left: -2px; border-right: none; border-bottom: none; }
.gs-corner-tr { top: -2px; right: -2px; border-left: none; border-bottom: none; }
.gs-corner-bl { bottom: -2px; left: -2px; border-right: none; border-top: none; }
.gs-corner-br { bottom: -2px; right: -2px; border-left: none; border-top: none; }

.gs-prompt-inner {
  background: #f4f1ea;
  border: 1px solid rgba(255,255,255,0.8);
  height: 100%;
  padding: 0 0 24px;
  display: flex;
  flex-direction: column;
  position: relative;
}

.gs-prompt-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: -46px;
  margin-bottom: 16px;
}

.gs-prompt-avatar-wrapper {
  position: relative;
  width: 92px;
  height: 92px;
  border-radius: 50%;
  padding: 4px;
  background: #f4f1ea;
  box-shadow: 0 4px 16px rgba(0,0,0,0.12);
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
}

.gs-avatar-ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid #d4a853;
  border-top-color: #f2d89a;
  border-bottom-color: #a87f2e;
  animation: avatarRingSpin 8s linear infinite;
}
@keyframes avatarRingSpin {
  to { transform: rotate(360deg); }
}

.gs-prompt-avatar {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  background: #ebdcc3;
  border: 2px solid #f4f1ea;
}

.gs-prompt-title-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 12px;
}

.gs-prompt-subtitle {
  font-size: 12px;
  color: #a89f8b;
  letter-spacing: 4px;
  margin-bottom: 6px;
}

.gs-prompt-title {
  margin: 0;
  font-size: 22px;
  color: #3b4354;
  font-weight: bold;
  letter-spacing: 1px;
  text-align: center;
  padding: 0 24px;
}

.gs-prompt-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  width: 180px;
}
.gs-div-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, #d4a853, transparent);
}
.gs-div-diamond {
  width: 6px;
  height: 6px;
  background: #d4a853;
  transform: rotate(45deg);
}

.gs-prompt-body {
  padding: 0 32px;
}

.gs-prompt-desc {
  font-size: 15px;
  color: #5c6473;
  line-height: 1.7;
  text-align: center;
  margin: 0 0 16px;
}

.gs-prompt-status {
  padding: 12px 16px;
  background: rgba(220, 214, 202, 0.4);
  border-radius: 4px;
  font-size: 13px;
  color: #7a8290;
  display: flex;
  gap: 12px;
  align-items: flex-start;
  margin-bottom: 24px;
  margin-top: 12px;
}

.gs-prompt-status.is-ready {
  background: rgba(123, 193, 134, 0.08);
}
.gs-prompt-status.is-error {
  background: rgba(220, 80, 80, 0.08);
  color: #a04040;
}

.gs-prompt-status i {
  margin-top: 2px;
  font-size: 16px;
  color: #bba681;
}
.gs-prompt-status.is-ready i {
  color: #7bc186;
}
.gs-prompt-status.is-error i {
  color: #d44e4e;
}

/* ===== OTA 专用元素 ===== */
.ota-meta-block {
  background: rgba(220, 214, 202, 0.35);
  border-radius: 4px;
  padding: 14px 16px;
  margin: 0 0 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ota-meta-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
}
.ota-meta-label {
  color: #a89f8b;
  letter-spacing: 1px;
}
.ota-meta-value {
  color: #3b4354;
  font-weight: 600;
}
.version-tag {
  font-family: 'Courier New', Consolas, monospace;
  background: rgba(220, 168, 79, 0.12);
  padding: 2px 8px;
  border-radius: 3px;
  color: #b88734;
}

.ota-changelog-block {
  background: rgba(244, 241, 234, 0.8);
  border: 1px solid rgba(198, 175, 126, 0.25);
  border-radius: 4px;
  padding: 12px 14px;
  margin-bottom: 16px;
  max-height: 140px;
  overflow-y: auto;
}
.ota-changelog-title {
  font-size: 12px;
  color: #a89f8b;
  letter-spacing: 2px;
  margin-bottom: 6px;
  display: flex;
  gap: 6px;
  align-items: center;
}
.ota-changelog-title i {
  color: #c6af7e;
}
.ota-changelog-content {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-size: 13px;
  color: #5c6473;
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.7;
  margin: 0;
}

.ota-progress-block {
  margin: 16px 0 24px;
}
.ota-progress-bar {
  height: 16px;
  background: rgba(220, 214, 202, 0.5);
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid rgba(198, 175, 126, 0.3);
  margin-bottom: 8px;
}
.ota-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #dca84f 0%, #f2d89a 50%, #dca84f 100%);
  background-size: 200% 100%;
  transition: width 0.3s ease;
  animation: otaProgressShine 2s linear infinite;
}
@keyframes otaProgressShine {
  0% { background-position: 200% 0; }
  100% { background-position: 0 0; }
}
.ota-progress-text {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: #7a8290;
  font-family: 'Courier New', Consolas, monospace;
}
.ota-progress-detail {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #a89f8b;
  margin-top: 4px;
}
.ota-speed {
  font-family: 'Courier New', Consolas, monospace;
}
.ota-eta {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}
.ota-spinner {
  text-align: center;
  font-size: 32px;
  color: #d4a853;
  padding: 20px 0;
}

/* ===== 按钮（沿用 StartScreen 美化） ===== */
.gs-prompt-actions {
  display: flex;
  gap: 16px;
  padding: 0 32px;
}

.gs-btn {
  flex: 1;
  height: 48px;
  border-radius: 4px;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s;
  border: none;
  position: relative;
  overflow: hidden;
}

.gs-btn::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 1px solid rgba(255,255,255,0.2);
  pointer-events: none;
}

.gs-btn:active:not(:disabled) {
  transform: scale(0.97);
}

.gs-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.gs-btn-deny {
  background: #d4cfc5;
  color: #5c6473;
  box-shadow: 0 4px 0 #b8b3aa;
}
.gs-btn-deny:hover:not(:disabled) {
  background: #ded9d0;
}
.gs-btn-deny:active:not(:disabled) {
  box-shadow: 0 0 0 #b8b3aa;
  transform: translateY(4px);
}

.gs-btn-accept {
  background: #dca84f;
  color: #ffffff;
  text-shadow: 0 1px 2px rgba(0,0,0,0.3);
  box-shadow: 0 4px 0 #b88734;
}
.gs-btn-accept:hover:not(:disabled) {
  background: #e6b868;
}
.gs-btn-accept:active:not(:disabled) {
  box-shadow: 0 0 0 #b88734;
  transform: translateY(4px);
}

@keyframes gsPromptPop {
  0% {
    opacity: 0;
    transform: scale(0.95) translateY(10px);
  }
  100% {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

@media (max-width: 640px) {
  .gs-prompt-title { font-size: 18px; }
  .gs-prompt-body { padding: 0 20px; }
  .gs-prompt-actions { padding: 0 20px; gap: 12px; }
  .gs-btn { height: 44px; font-size: 15px; }
  .gs-prompt-avatar-wrapper { width: 76px; height: 76px; }
  .gs-prompt-header { margin-top: -38px; }
}
</style>