<template>
  <Transition name="modal-fade">
    <div v-if="visible" class="login-overlay" @click.self="handleClose">
      <div class="settings-card login-modal">
        <div class="card-border"></div>
        <div class="card-frame">
          <div class="frame-corner corner-tl"></div>
          <div class="frame-corner corner-tr"></div>
          <div class="frame-corner corner-bl"></div>
          <div class="frame-corner corner-br"></div>
        </div>

        <div class="panel-content">
          <!-- 标题区域 -->
          <div class="header-section">
            <div class="header-icon">
              <i class="fas fa-user-circle"></i>
            </div>
            <h2 class="page-title">账号登录 / 注册</h2>
            <p class="page-subtitle">ACCOUNT LOGIN / REGISTER</p>
            <div class="title-decoration">
              <span class="deco-line"></span>
              <span class="deco-diamond"></span>
              <span class="deco-line"></span>
            </div>
          </div>

          <div class="login-form">
            <!-- 提示信息 -->
            <div class="info-banner">
              <i class="fas fa-info-circle"></i>
              <span>{{ infoBannerText }}</span>
            </div>

            <!-- 登录/注册切换 -->
            <div class="mode-switch">
              <button
                type="button"
                class="mode-btn"
                :class="{ active: mode === 'login' || mode === 'forgot' }"
                @click="switchMode('login')"
                @mouseenter="soundManager.playHover()"
              >
                登录
              </button>
              <button
                type="button"
                class="mode-btn"
                :class="{ active: mode === 'register' }"
                @click="switchMode('register')"
                @mouseenter="soundManager.playHover()"
              >
                注册
              </button>
            </div>

            <!-- 邮箱输入框 -->
            <div class="form-group">
              <label class="form-label">
                <i class="fas fa-envelope"></i>
                <span>邮箱地址</span>
              </label>
              <div class="input-wrapper">
                <input
                  v-model="email"
                  type="email"
                  class="form-input"
                  placeholder="请输入您的邮箱地址"
                  :disabled="isLoading"
                  @keyup.enter="mode === 'login' ? handleSubmit() : handleSendCode()"
                />
              </div>
            </div>

            <!-- 注册模式：验证码 -->
            <div v-if="mode === 'register' || mode === 'forgot'" class="form-group">
              <label class="form-label">
                <i class="fas fa-key"></i>
                <span>验证码</span>
              </label>
              <div class="code-input-wrapper">
                <input
                  v-model="code"
                  type="text"
                  class="form-input code-input"
                  placeholder="6位验证码"
                  maxlength="6"
                  :disabled="isLoading"
                  @keyup.enter="handleSubmit"
                />
                <button
                  type="button"
                  class="send-code-btn"
                  :class="{ 'disabled': !canSendCode }"
                  @click="handleSendCode"
                  @mouseenter="canSendCode && soundManager.playHover()"
                >
                  {{ countdown > 0 ? `${countdown}s 后重试` : (isSendingCode ? '发送中...' : '获取验证码') }}
                </button>
              </div>
            </div>

            <!-- 密码输入框 -->
            <div class="form-group">
              <label class="form-label">
                <i class="fas fa-lock"></i>
                <span>{{ passwordLabelText }}</span>
              </label>
              <div class="input-wrapper">
                <input
                  v-model="password"
                  type="password"
                  class="form-input"
                  :placeholder="passwordPlaceholderText"
                  :disabled="isLoading"
                  @keyup.enter="handleSubmit"
                />
              </div>
            </div>

            <div v-if="mode === 'login'" class="forgot-password-row">
              <button
                type="button"
                class="forgot-password-btn"
                :disabled="isLoading"
                @click="switchMode('forgot')"
                @mouseenter="!isLoading && soundManager.playHover()"
              >
                忘记密码
              </button>
            </div>

            <!-- 注册模式：确认密码 -->
            <div v-if="mode === 'register' || mode === 'forgot'" class="form-group">
              <label class="form-label">
                <i class="fas fa-check-circle"></i>
                <span>确认密码</span>
              </label>
              <div class="input-wrapper">
                <input
                  v-model="confirmPassword"
                  type="password"
                  class="form-input"
                  placeholder="请再次输入密码"
                  :disabled="isLoading"
                  @keyup.enter="handleSubmit"
                />
              </div>
            </div>

            <!-- 错误提示 -->
            <div v-if="errorMessage" class="error-message">
              <i class="fas fa-exclamation-triangle"></i>
              {{ errorMessage }}
            </div>
            
            <!-- 成功提示 -->
            <div v-if="successMessage" class="success-message">
              <i class="fas fa-check-circle"></i>
              {{ successMessage }}
            </div>

            <!-- 隐私协议 (仅注册) -->
            <div v-if="mode === 'register'" class="privacy-agreement-checkbox">
              <label class="checkbox-container" @click.prevent="openPrivacyAgreement">
                <input type="checkbox" :checked="isPrivacyAgreed" readonly>
                <span class="checkmark"></span>
                <span class="agreement-text">
                  我已阅读并同意 <a href="#" class="privacy-link" @click.stop.prevent="openPrivacyAgreement">《用户隐私及服务协议》</a>
                </span>
              </label>
            </div>
          </div>

          <!-- 底部操作栏 -->
          <div class="action-bar">
            <button class="action-btn back-btn" @click="handleClose" @mouseenter="soundManager.playHover()">
              <i class="fas fa-times"></i>
              <span>取消</span>
            </button>
            <button
              class="action-btn next-btn"
              :class="{ 'disabled': !canSubmit || isLoading }"
              @click="handleSubmit"
              @mouseenter="canSubmit && !isLoading && soundManager.playHover()"
            >
              <span>{{ submitButtonText }}</span>
              <i :class="submitIconClass"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>

  <!-- 隐私协议弹窗 -->
  <PrivacyAgreement
    :visible="showPrivacyAgreement"
    @close="closePrivacyAgreement"
    @agree="handlePrivacyAgreed"
  />
</template>

<script setup>
import { ref, computed, onUnmounted } from 'vue'
import { soundManager } from '../utils/sound'
import PrivacyAgreement from './PrivacyAgreement.vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'login-success'])

const mode = ref('login') // login | register | forgot
const email = ref('')
const code = ref('')
const password = ref('')
const confirmPassword = ref('')
const countdown = ref(0)
const isLoading = ref(false)
const isSendingCode = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
let timer = null

const showPrivacyAgreement = ref(false)
const isPrivacyAgreed = ref(false)

// API 基础地址（指向正式服务器域名）
const API_BASE_URL = 'https://api.yijzsl.online/api'

// 简单的邮箱格式校验
const isValidEmail = computed(() => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)
})

const infoBannerText = computed(() => {
  if (mode.value === 'register') {
    return '注册需要邮箱验证码并设置密码。'
  }
  if (mode.value === 'forgot') {
    return '重置密码需要邮箱验证码，请设置并确认新密码。'
  }
  return '登录无需验证码，请输入邮箱和密码。'
})

const passwordLabelText = computed(() => {
  return mode.value === 'forgot' ? '新密码' : '密码'
})

const passwordPlaceholderText = computed(() => {
  if (mode.value === 'login') {
    return '请输入账号密码'
  }
  if (mode.value === 'forgot') {
    return '请输入至少6位新密码'
  }
  return '请设置至少6位密码'
})

const codePurpose = computed(() => {
  return mode.value === 'forgot' ? 'reset-password' : 'register'
})

const canSendCode = computed(() => {
  return ['register', 'forgot'].includes(mode.value) &&
    isValidEmail.value &&
    countdown.value <= 0 &&
    !isLoading.value &&
    !isSendingCode.value
})

const canSubmit = computed(() => {
  if (!isValidEmail.value) return false

  if (mode.value === 'login') {
    return password.value.length >= 6
  }

  if (mode.value === 'register') {
    return code.value.length === 6 &&
      password.value.length >= 6 &&
      confirmPassword.value === password.value &&
      isPrivacyAgreed.value
  }

  return code.value.length === 6 &&
    password.value.length >= 6 &&
    confirmPassword.value === password.value
})

const submitButtonText = computed(() => {
  if (isLoading.value) {
    if (mode.value === 'register') return '注册中...'
    if (mode.value === 'forgot') return '重置中...'
    return '登录中...'
  }

  if (mode.value === 'register') return '立即注册'
  if (mode.value === 'forgot') return '确认重置'
  return '立即登录'
})

const submitIconClass = computed(() => {
  if (isLoading.value) return 'fas fa-spinner fa-spin'
  if (mode.value === 'register') return 'fas fa-user-plus'
  if (mode.value === 'forgot') return 'fas fa-unlock-alt'
  return 'fas fa-sign-in-alt'
})

// 清理定时器
onUnmounted(() => {
  if (timer) clearInterval(timer)
})

function resetStatus() {
  errorMessage.value = ''
  successMessage.value = ''
}

function clearCountdown() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  countdown.value = 0
}

function switchToLoginState(message = '') {
  mode.value = 'login'
  clearCountdown()
  code.value = ''
  password.value = ''
  confirmPassword.value = ''
  isPrivacyAgreed.value = false
  errorMessage.value = ''
  successMessage.value = message
}

// 关闭弹窗
function handleClose() {
  soundManager.playClick()
  resetStatus()
  clearCountdown()
  mode.value = 'login'
  code.value = ''
  password.value = ''
  confirmPassword.value = ''
  isPrivacyAgreed.value = false
  emit('close')
}

function switchMode(nextMode) {
  if (mode.value === nextMode || isLoading.value) return
  soundManager.playClick()

  mode.value = nextMode
  resetStatus()
  clearCountdown()
  code.value = ''
  password.value = ''
  confirmPassword.value = ''
  isPrivacyAgreed.value = false
}

// 发送验证码（注册/重置密码共用）
async function handleSendCode() {
  if (!canSendCode.value) {
    if (!isValidEmail.value && email.value) {
      errorMessage.value = '请输入有效的邮箱地址'
      soundManager.playError()
    }
    return
  }

  soundManager.playClick()
  resetStatus()
  isSendingCode.value = true

  try {
    const response = await fetch(`${API_BASE_URL}/auth/send-code`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: email.value,
        purpose: codePurpose.value
      })
    })

    const data = await response.json()

    if (data.success) {
      successMessage.value = '验证码发送成功，请前往邮箱查看'
      soundManager.playSuccess()

      clearCountdown()
      countdown.value = 60
      timer = setInterval(() => {
        countdown.value--
        if (countdown.value <= 0) {
          clearCountdown()
        }
      }, 1000)
    } else {
      throw new Error(data.message || '发送失败')
    }
  } catch (error) {
    console.error('发送验证码错误:', error)
    if (mode.value === 'register' && error.message.includes('已注册')) {
      errorMessage.value = '您的账号已注册，请直接登录'
    } else if (mode.value === 'forgot' && (error.message.includes('未注册') || error.message.includes('不存在'))) {
      errorMessage.value = '该邮箱尚未注册，请先注册账号'
    } else if (error.message.includes('管理员')) {
      errorMessage.value = '管理员账号请使用后台登录'
    } else {
      errorMessage.value = error.message || '网络连接失败，请检查后端服务是否启动'
    }
    soundManager.playError()
  } finally {
    isSendingCode.value = false
  }
}

async function handleSubmit() {
  if (isLoading.value) return
  if (mode.value === 'login') {
    await handlePasswordLogin()
  } else if (mode.value === 'register') {
    await handleRegister()
  } else {
    await handleResetPassword()
  }
}

// 登录：账号 + 密码
async function handlePasswordLogin() {
  if (!canSubmit.value) {
    if (!isValidEmail.value) errorMessage.value = '请输入有效的邮箱地址'
    else errorMessage.value = '请输入至少6位密码'
    soundManager.playError()
    return
  }

  soundManager.playClick()
  resetStatus()
  isLoading.value = true

  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: email.value,
        password: password.value
      })
    })

    const data = await response.json()

    if (data.success) {
      soundManager.playSuccess()
      successMessage.value = '登录成功！'

      localStorage.setItem('yishijie_token', data.token)
      localStorage.setItem('yishijie_user', JSON.stringify(data.user))
      
      // 同步更新 store 中的 token 和游玩时长
      import('../stores/appStore').then(module => {
        const store = module.useAppStore()
        store.token = data.token
        if (data.user && data.user.play_time !== undefined) {
          store.setPlayTime(data.user.play_time)
        }
      }).catch(e => console.error(e))

      setTimeout(() => {
        emit('login-success', data.user)
        handleClose()
      }, 1000)
    } else {
      throw new Error(data.message || '登录失败')
    }
  } catch (error) {
    console.error('登录错误:', error)
    // 根据拦截报错判断如果是被封禁
    if (error.message.includes('封禁')) {
        errorMessage.value = error.message;
    } else {
        errorMessage.value = error.message || '网络连接失败'
    }
    soundManager.playError()
  } finally {
    isLoading.value = false
  }
}

// 注册：邮箱 + 验证码 + 设置密码
async function handleRegister() {
  if (!isValidEmail.value) {
    errorMessage.value = '请输入有效的邮箱地址'
    soundManager.playError()
    return
  }
  if (code.value.length !== 6) {
    errorMessage.value = '请输入6位验证码'
    soundManager.playError()
    return
  }
  if (password.value.length < 6) {
    errorMessage.value = '密码长度不能少于6位'
    soundManager.playError()
    return
  }
  if (confirmPassword.value !== password.value) {
    errorMessage.value = '两次输入的密码不一致'
    soundManager.playError()
    return
  }
  if (!isPrivacyAgreed.value) {
    errorMessage.value = '请阅读并同意《用户隐私及服务协议》'
    soundManager.playError()
    return
  }

  soundManager.playClick()
  resetStatus()
  isLoading.value = true

  try {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: email.value,
        code: code.value,
        password: password.value
      })
    })

    const data = await response.json()

    if (data.success) {
      soundManager.playSuccess()
      switchToLoginState('注册成功，请使用账号密码登录')
    } else {
      throw new Error(data.message || '注册失败')
    }
  } catch (error) {
    console.error('注册错误:', error)
    errorMessage.value = error.message || '网络连接失败'
    soundManager.playError()
  } finally {
    isLoading.value = false
  }
}

async function handleResetPassword() {
  if (!isValidEmail.value) {
    errorMessage.value = '请输入有效的邮箱地址'
    soundManager.playError()
    return
  }
  if (code.value.length !== 6) {
    errorMessage.value = '请输入6位验证码'
    soundManager.playError()
    return
  }
  if (password.value.length < 6) {
    errorMessage.value = '密码长度不能少于6位'
    soundManager.playError()
    return
  }
  if (confirmPassword.value !== password.value) {
    errorMessage.value = '两次输入的密码不一致'
    soundManager.playError()
    return
  }

  soundManager.playClick()
  resetStatus()
  isLoading.value = true

  try {
    const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: email.value,
        code: code.value,
        password: password.value
      })
    })

    const data = await response.json()

    if (data.success) {
      soundManager.playSuccess()
      switchToLoginState('密码重置成功，请重新登录')
    } else {
      throw new Error(data.message || '密码重置失败')
    }
  } catch (error) {
    console.error('重置密码错误:', error)
    errorMessage.value = error.message || '网络连接失败'
    soundManager.playError()
  } finally {
    isLoading.value = false
  }
}

// 隐私协议处理
function openPrivacyAgreement() {
  soundManager.playClick()
  showPrivacyAgreement.value = true
}

function closePrivacyAgreement() {
  showPrivacyAgreement.value = false
}

function handlePrivacyAgreed() {
  isPrivacyAgreed.value = true
  showPrivacyAgreement.value = false
  errorMessage.value = '' // 如果之前有未同意协议的错误提示，此时清除
}

function getAgentState() {
  const modeKey = mode.value === 'forgot' ? 'forgot_password' : mode.value
  const modeLabelMap = {
    login: '登录页',
    register: '注册页',
    forgot_password: '忘记密码页'
  }

  return {
    activePanelId: showPrivacyAgreement.value ? 'start.login.privacy' : `start.login.${modeKey}`,
    activePanelLabel: showPrivacyAgreement.value ? '隐私协议弹窗' : (modeLabelMap[modeKey] || '登录弹窗'),
    mode: modeKey,
    showPrivacyAgreement: showPrivacyAgreement.value === true,
    groups: [
      {
        label: '账号模式',
        items: [
          { name: '登录', description: '使用邮箱和密码登录' },
          { name: '注册', description: '使用邮箱验证码注册账号' },
          { name: '忘记密码', description: '重置已有账号密码' }
        ]
      }
    ]
  }
}

function switchModeForAgent(nextMode = 'login') {
  const normalized = String(nextMode || '').trim().toLowerCase()
  const modeMap = {
    login: 'login',
    sign_in: 'login',
    register: 'register',
    signup: 'register',
    sign_up: 'register',
    forgot: 'forgot',
    forgot_password: 'forgot',
    reset_password: 'forgot'
  }
  const targetMode = modeMap[normalized] || 'login'
  switchMode(targetMode)
  return `已切换到${targetMode === 'register' ? '注册页' : targetMode === 'forgot' ? '忘记密码页' : '登录页'}。`
}

function openPrivacyAgreementForAgent() {
  if (mode.value !== 'register') {
    switchMode('register')
  }
  showPrivacyAgreement.value = true
  return '已打开隐私协议弹窗。'
}

defineExpose({
  getAgentState,
  switchModeForAgent,
  openPrivacyAgreementForAgent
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

.login-overlay {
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
  z-index: 500;
  background: rgba(0, 0, 0, 0.7);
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
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.7);
  width: 100%;
  max-width: 420px;
  max-height: 90vh;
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
  padding: 30px 24px;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.panel-content::-webkit-scrollbar {
  width: 0;
  height: 0;
  display: none;
}

.header-section {
  text-align: center;
  margin-bottom: 24px;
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

.login-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.info-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  background: rgba(59, 130, 246, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.3);
  border-radius: 8px;
  color: #93c5fd;
  font-size: 12px;
}

.mode-switch {
  display: flex;
  gap: 8px;
  padding: 4px;
  background: rgba(0, 0, 0, 0.25);
  border: 1px solid rgba(212, 168, 83, 0.2);
  border-radius: 10px;
}

.mode-btn {
  flex: 1;
  padding: 8px 0;
  background: transparent;
  border: 1px solid transparent;
  color: rgba(255, 255, 255, 0.7);
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.mode-btn:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.06);
}

.mode-btn.active {
  color: #0f0f1a;
  background: linear-gradient(135deg, #d4a853 0%, #9a7a3a 100%);
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.25);
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #f0d89a;
  letter-spacing: 0.5px;
}

.form-label i {
  color: #d4a853;
  font-size: 12px;
}

.input-wrapper {
  position: relative;
  width: 100%;
}

.code-input-wrapper {
  display: flex;
  gap: 12px;
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: #fff;
  font-size: 14px;
  transition: all 0.2s ease;
  font-family: inherit;
}

.form-input:focus {
  outline: none;
  border-color: #d4a853;
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.2);
  background: rgba(0, 0, 0, 0.4);
}

.form-input::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.form-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.code-input {
  flex: 1;
  text-align: center;
  letter-spacing: 4px;
  font-weight: bold;
  font-size: 16px;
}

.send-code-btn {
  padding: 0 16px;
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 10px;
  color: #f0d89a;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  min-width: 110px;
}

.send-code-btn:hover:not(.disabled) {
  background: rgba(212, 168, 83, 0.2);
  border-color: #d4a853;
  box-shadow: 0 0 15px rgba(212, 168, 83, 0.2);
}

.send-code-btn.disabled {
  opacity: 0.5;
  cursor: not-allowed;
  filter: grayscale(0.8);
}

.forgot-password-row {
  margin-top: -10px;
  display: flex;
  justify-content: flex-end;
}

.forgot-password-btn {
  padding: 0;
  background: transparent;
  border: none;
  color: var(--gold-primary);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.4px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.forgot-password-btn:hover:not(:disabled) {
  color: var(--gold-light);
  text-shadow: 0 0 8px var(--gold-glow);
}

.forgot-password-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.error-message, .success-message {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 13px;
  animation: slideIn 0.3s ease;
}

.error-message {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #fca5a5;
}

.success-message {
  background: rgba(34, 197, 94, 0.1);
  border: 1px solid rgba(34, 197, 94, 0.3);
  color: #86efac;
}

@keyframes slideIn {
  from { opacity: 0; transform: translateY(-5px); }
  to { opacity: 1; transform: translateY(0); }
}

.action-bar {
  margin-top: 24px;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 30px;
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

/* 隐私协议多选框样式 */
.privacy-agreement-checkbox {
  margin-top: -10px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.checkbox-container {
  display: flex;
  align-items: center;
  position: relative;
  padding-left: 25px;
  cursor: pointer;
  font-size: 13px;
  user-select: none;
  color: var(--text-secondary);
}

.checkbox-container input {
  position: absolute;
  opacity: 0;
  cursor: pointer;
  height: 0;
  width: 0;
}

.checkmark {
  position: absolute;
  top: 50%;
  left: 0;
  transform: translateY(-50%);
  height: 16px;
  width: 16px;
  background-color: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 4px;
  transition: all 0.2s;
}

.checkbox-container:hover input ~ .checkmark {
  border-color: var(--gold-primary);
  box-shadow: 0 0 5px var(--gold-glow);
}

.checkbox-container input:checked ~ .checkmark {
  background-color: var(--gold-primary);
  border-color: var(--gold-primary);
}

.checkmark:after {
  content: "";
  position: absolute;
  display: none;
}

.checkbox-container input:checked ~ .checkmark:after {
  display: block;
}

.checkbox-container .checkmark:after {
  left: 5px;
  top: 2px;
  width: 4px;
  height: 8px;
  border: solid #0f0f1a;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}

.agreement-text {
  margin-left: 5px;
}

.privacy-link {
  color: var(--gold-primary);
  text-decoration: none;
  font-weight: 600;
  transition: all 0.2s;
}

.privacy-link:hover {
  color: var(--gold-light);
  text-shadow: 0 0 5px var(--gold-glow);
  text-decoration: underline;
}

.next-btn {
  color: var(--gold-primary);
  font-weight: 600;
}

.next-btn:hover:not(.disabled) {
  color: var(--gold-light);
  text-shadow: 0 0 10px var(--gold-glow);
}

.next-btn.disabled {
  opacity: 0.5;
  cursor: not-allowed;
  filter: grayscale(0.8);
}

/* 移动端适配 */
@media (max-width: 480px) {
  .settings-card {
    max-width: 95%;
    max-height: 95vh;
  }
  
  .panel-content {
    padding: 20px 16px;
  }

  .login-form {
    gap: 12px;
  }

  .header-section {
    margin-bottom: 16px;
  }

  .action-bar {
    margin-top: 16px;
  }
  
  .code-input-wrapper {
    flex-direction: column;
    gap: 8px;
  }
  
  .send-code-btn {
    padding: 10px;
    width: 100%;
  }
}
</style>