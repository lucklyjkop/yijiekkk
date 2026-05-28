<template>
  <Transition name="modal-fade">
    <div v-if="visible" class="privacy-overlay" @click.self="handleClose">
      <div class="settings-card privacy-modal">
        <div class="card-border"></div>
        <div class="card-frame">
          <div class="frame-corner corner-tl"></div>
          <div class="frame-corner corner-tr"></div>
          <div class="frame-corner corner-bl"></div>
          <div class="frame-corner corner-br"></div>
        </div>

        <div class="panel-content">
          <div class="header-section">
            <div class="header-icon">
              <i class="fas fa-shield-alt"></i>
            </div>
            <h2 class="page-title">隐私与服务协议</h2>
            <p class="page-subtitle">PRIVACY & SERVICE POLICY</p>
            <div class="title-decoration">
              <span class="deco-line"></span>
              <span class="deco-diamond"></span>
              <span class="deco-line"></span>
            </div>
          </div>

          <div class="content-scroll-area" ref="scrollArea" @scroll="handleScroll">
            <div class="privacy-text">
              <h3>《异录》用户隐私及服务协议</h3>
              <p>欢迎您注册并使用《异录》！为了更好地为您提供服务，请您仔细阅读以下内容：</p>
              
              <h4>1. 账号注册与安全</h4>
              <p>当您注册账号时，我们需要收集您的邮箱地址以进行身份验证和账号找回。请您妥善保管您的账号密码，不要将其分享给他人。因个人保管不善导致的账号损失，由用户自行承担。</p>

              <h4>2. 云存档服务</h4>
              <p>为了保证您的游戏进度跨设备同步，我们将自动或手动备份您的游戏存档数据至我们的云服务器。这些数据仅用于游戏进度恢复，绝不用于其他商业用途，且会进行加密存储。</p>

              <h4>3. 创意工坊与用户生成内容</h4>
              <p>当您在创意工坊上传、分享角色、剧本、预设等内容时，即视为您同意授权我们在平台内展示、分发这些内容。请确保您上传的内容不违反相关法律法规，不侵犯他人的合法权益（包括但不限于版权、肖像权等）。一旦发现违规内容，我们有权随时下架并对违规账号进行处理。</p>

              <h4>4. 隐私保护</h4>
              <p>我们非常重视您的个人隐私。我们不会在未经您授权的情况下，将您的邮箱、存档数据等隐私信息泄露给任何第三方机构。</p>

              <h4>5. 协议修改</h4>
              <p>我们保留随时修改本协议的权利。修改后的协议将在本页面更新，若您继续使用我们的服务，即表示您接受修改后的协议。</p>
              
              <p class="bottom-hint" v-if="!scrolledToBottom">请滑动至底部以同意协议...</p>
            </div>
          </div>

          <div class="action-bar">
            <button class="action-btn back-btn" @click="handleClose" @mouseenter="soundManager.playHover()">
              <i class="fas fa-times"></i>
              <span>取消</span>
            </button>
            <button
              class="action-btn next-btn"
              :class="{ 'disabled': !canAgree }"
              @click="handleAgree"
              @mouseenter="canAgree && soundManager.playHover()"
            >
              <span>{{ agreeButtonText }}</span>
              <i class="fas fa-check"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, computed, watch, nextTick, onUnmounted } from 'vue'
import { soundManager } from '../utils/sound'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'agree'])

const scrollArea = ref(null)
const timeElapsed = ref(false)
const scrolledToBottom = ref(false)
const countdown = ref(5)
let timer = null

const canAgree = computed(() => {
  return timeElapsed.value && scrolledToBottom.value
})

const agreeButtonText = computed(() => {
  if (!timeElapsed.value) {
    return `请阅读 (${countdown.value}s)`
  }
  if (!scrolledToBottom.value) {
    return '请滑至底部'
  }
  return '同意并继续'
})

watch(() => props.visible, (newVal) => {
  if (newVal) {
    timeElapsed.value = false
    scrolledToBottom.value = false
    countdown.value = 5
    
    if (timer) clearInterval(timer)
    timer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        timeElapsed.value = true
        clearInterval(timer)
      }
    }, 1000)
    
    // Check if content is small enough to not need scrolling
    nextTick(() => {
      if (scrollArea.value) {
        // Reset scroll
        scrollArea.value.scrollTop = 0
        if (scrollArea.value.scrollHeight <= scrollArea.value.clientHeight + 10) {
          scrolledToBottom.value = true
        }
      }
    })
  } else {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  }
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

const handleScroll = (e) => {
  const target = e.target
  if (target.scrollHeight - target.scrollTop <= target.clientHeight + 20) {
    scrolledToBottom.value = true
  }
}

const handleClose = () => {
  soundManager.playClick()
  emit('close')
}

const handleAgree = () => {
  if (!canAgree.value) {
    if (!scrolledToBottom.value) {
       soundManager.playError()
    }
    return
  }
  soundManager.playSuccess()
  emit('agree')
}

function getAgentState() {
  return {
    activePanelId: 'start.login.privacy',
    activePanelLabel: '隐私协议弹窗',
    canAgree: canAgree.value === true,
    countdown: countdown.value,
    scrolledToBottom: scrolledToBottom.value === true,
    groups: [
      {
        label: '协议操作',
        items: [
          { name: '取消', description: '关闭协议弹窗并返回注册页' },
          { name: canAgree.value ? '同意并继续' : agreeButtonText.value, description: '阅读完成后同意协议' }
        ]
      }
    ]
  }
}

defineExpose({
  getAgentState
})
</script>

<style scoped>
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.3s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.privacy-overlay {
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
  z-index: 600; /* Higher than login modal */
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.settings-card {
  position: relative;
  background: rgba(20, 18, 28, 0.95);
  border-radius: 12px;
  backdrop-filter: blur(10px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.7), 0 0 20px rgba(212, 168, 83, 0.1);
  width: 100%;
  max-width: 600px;
  max-height: 85vh;
}

.card-border {
  position: absolute;
  inset: 0;
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  pointer-events: none;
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

.panel-content {
  display: flex;
  flex-direction: column;
  padding: 30px 24px;
  height: 100%;
  max-height: 85vh;
}

.header-section {
  text-align: center;
  margin-bottom: 20px;
  flex-shrink: 0;
}

.header-icon {
  width: 44px;
  height: 44px;
  margin: 0 auto 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 50%;
  box-shadow: 0 0 15px var(--gold-glow);
}

.page-title {
  font-size: 20px;
  color: var(--text-primary);
  margin: 0 0 5px;
  letter-spacing: 2px;
  font-weight: 300;
}

.page-subtitle {
  font-size: 10px;
  color: var(--text-dim);
  letter-spacing: 3px;
  margin-bottom: 10px;
  text-transform: uppercase;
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

.content-scroll-area {
  flex: 1;
  overflow-y: auto;
  padding: 15px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  margin-bottom: 20px;
  
  /* Custom Scrollbar */
  scrollbar-width: thin;
  scrollbar-color: var(--gold-primary) rgba(255, 255, 255, 0.05);
}

.content-scroll-area::-webkit-scrollbar {
  width: 6px;
}

.content-scroll-area::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 3px;
}

.content-scroll-area::-webkit-scrollbar-thumb {
  background: var(--gold-primary);
  border-radius: 3px;
}

.privacy-text {
  color: var(--text-secondary);
  line-height: 1.6;
  font-size: 14px;
}

.privacy-text h3 {
  color: var(--gold-light);
  font-size: 16px;
  margin: 0 0 15px 0;
  text-align: center;
}

.privacy-text h4 {
  color: var(--text-primary);
  font-size: 14px;
  margin: 20px 0 10px 0;
  border-left: 3px solid var(--gold-primary);
  padding-left: 10px;
}

.privacy-text p {
  margin: 0 0 10px 0;
  text-align: justify;
}

.bottom-hint {
  text-align: center;
  color: var(--gold-primary) !important;
  font-style: italic;
  margin-top: 30px !important;
  opacity: 0.8;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { opacity: 0.5; }
  50% { opacity: 1; }
  100% { opacity: 0.5; }
}

.action-bar {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 30px;
  flex-shrink: 0;
}

.action-btn {
  background: transparent;
  border: none;
  padding: 10px 20px;
  font-size: 15px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s;
  color: var(--text-secondary);
  opacity: 0.8;
}

.action-btn:hover {
  opacity: 1;
  color: var(--text-primary);
  text-shadow: 0 0 10px rgba(255,255,255,0.3);
}

.next-btn {
  color: var(--gold-primary);
  font-weight: 600;
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 8px;
}

.next-btn:hover:not(.disabled) {
  color: #0f0f1a;
  background: linear-gradient(135deg, #d4a853 0%, #9a7a3a 100%);
  text-shadow: none;
  box-shadow: 0 0 15px var(--gold-glow);
}

.next-btn.disabled {
  opacity: 0.5;
  cursor: not-allowed;
  filter: grayscale(0.8);
  background: rgba(255, 255, 255, 0.05);
  border-color: rgba(255, 255, 255, 0.1);
  color: var(--text-dim);
}

/* 移动端适配 */
@media (max-width: 480px) {
  .settings-card {
    max-width: 95%;
  }
  
  .panel-content {
    padding: 24px 16px;
  }
}
</style>