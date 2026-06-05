import { createApp } from 'vue'
import { createPinia } from 'pinia'

const AUTH_LOCAL_RESET_VERSION_KEY = 'auth_local_reset_version'
const AUTH_LOCAL_RESET_NOTICE_KEY = 'auth_local_reset_notice_pending'
const AUTH_LOCAL_RESET_VERSION = '2026-02-28-reset-1'

function applyAuthLocalResetGate() {
  try {
    const currentVersion = localStorage.getItem(AUTH_LOCAL_RESET_VERSION_KEY)
    if (currentVersion === AUTH_LOCAL_RESET_VERSION) return

    localStorage.removeItem('yishijie_token')
    localStorage.removeItem('yishijie_user')
    localStorage.setItem(AUTH_LOCAL_RESET_VERSION_KEY, AUTH_LOCAL_RESET_VERSION)
    localStorage.setItem(AUTH_LOCAL_RESET_NOTICE_KEY, '1')
  } catch (error) {
    console.warn('[AuthReset] 本地账号记录清理失败:', error)
  }
}

applyAuthLocalResetGate()

const GLOBAL_INSTALL_PROMPT_KEY = '__yishijieDeferredPrompt'
const GLOBAL_INSTALL_LISTENER_BOUND_KEY = '__yishijieInstallPromptListenersBound'
const INSTALL_AVAILABLE_EVENT = 'yishijie:install-available'
const INSTALL_CLEARED_EVENT = 'yishijie:install-cleared'
const PWA_INSTALLED_STORAGE_KEY = 'yishijie_pwa_installed'
const GLOBAL_BROWSER_ERROR_STORE_KEY = '__yishijieBrowserErrorStore'
const GLOBAL_BROWSER_ERROR_LISTENER_BOUND_KEY = '__yishijieBrowserErrorListenerBound'
const GLOBAL_BROWSER_ERROR_READER_KEY = '__yishijieAgentGetRecentBrowserErrors'
const GLOBAL_BROWSER_ERROR_EVENT = 'yishijie:browser-error-updated'
const MAX_BROWSER_ERROR_ENTRIES = 30

function updateDeferredInstallPrompt(promptEvent = null) {
  if (typeof window === 'undefined') return
  window[GLOBAL_INSTALL_PROMPT_KEY] = promptEvent
}

function dispatchInstallPromptEvent(eventName, promptEvent = null) {
  if (typeof window === 'undefined') return
  updateDeferredInstallPrompt(promptEvent)
  window.dispatchEvent(new CustomEvent(eventName, {
    detail: { promptEvent }
  }))
}

function markPwaInstalled() {
  if (typeof localStorage === 'undefined') return

  try {
    localStorage.setItem(PWA_INSTALLED_STORAGE_KEY, '1')
  } catch (error) {
    console.warn('[PWA] 记录已安装状态失败:', error)
  }
}

function bindInstallPromptListeners() {
  if (typeof window === 'undefined') return
  if (window[GLOBAL_INSTALL_LISTENER_BOUND_KEY]) return

  window[GLOBAL_INSTALL_LISTENER_BOUND_KEY] = true

  if (typeof window[GLOBAL_INSTALL_PROMPT_KEY] === 'undefined') {
    window[GLOBAL_INSTALL_PROMPT_KEY] = null
  }

  // 在 Electron / Capacitor 等原生壳内不绑定 PWA 安装事件，
  // 因为本身已经是"安装好的应用"，不应弹"添加到桌面"提示
  const buildTarget = import.meta.env?.BUILD_TARGET
  if (buildTarget === 'electron' || buildTarget === 'capacitor') {
    return
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    dispatchInstallPromptEvent(INSTALL_AVAILABLE_EVENT, event)
  })

  window.addEventListener('appinstalled', () => {
    markPwaInstalled()
    dispatchInstallPromptEvent(INSTALL_CLEARED_EVENT, null)
  })
}

function normalizeBrowserErrorText(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  if (value instanceof Error) {
    return String(value.message || value.name || fallback).trim() || fallback
  }
  if (typeof value === 'string') {
    return value.trim() || fallback
  }
  try {
    return JSON.stringify(value)
  } catch (error) {
    return String(value)
  }
}

function normalizeBrowserErrorStack(value) {
  if (!value) return ''
  if (value instanceof Error) {
    return String(value.stack || value.message || '').trim()
  }
  if (typeof value === 'string') {
    return value.trim()
  }
  if (typeof value === 'object' && value.stack) {
    return String(value.stack).trim()
  }
  return ''
}

function getBrowserErrorStore() {
  if (typeof window === 'undefined') {
    return { entries: [], lastSignature: '', lastAt: 0 }
  }

  const existing = window[GLOBAL_BROWSER_ERROR_STORE_KEY]
  if (existing && typeof existing === 'object') {
    if (!Array.isArray(existing.entries)) existing.entries = []
    if (typeof existing.lastSignature !== 'string') existing.lastSignature = ''
    if (!Number.isFinite(existing.lastAt)) existing.lastAt = 0
    return existing
  }

  window[GLOBAL_BROWSER_ERROR_STORE_KEY] = {
    entries: [],
    lastSignature: '',
    lastAt: 0
  }
  return window[GLOBAL_BROWSER_ERROR_STORE_KEY]
}

function getRecentBrowserErrors(limit = null) {
  const store = getBrowserErrorStore()
  const entries = Array.isArray(store.entries) ? [...store.entries] : []
  const numericLimit = Math.floor(Number(limit))
  return Number.isFinite(numericLimit) && numericLimit > 0
    ? entries.slice(0, numericLimit)
    : entries
}

function dispatchBrowserErrorEntriesUpdated() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(GLOBAL_BROWSER_ERROR_EVENT, {
    detail: {
      entries: getRecentBrowserErrors()
    }
  }))
}

function pushBrowserErrorEntry(entry = {}) {
  if (typeof window === 'undefined') return null

  const store = getBrowserErrorStore()
  const createdAt = Date.now()
  const nextEntry = {
    id: entry.id || `browser_error_${createdAt}_${Math.random().toString(36).slice(2, 8)}`,
    type: normalizeBrowserErrorText(entry.type, 'runtime_error'),
    message: normalizeBrowserErrorText(entry.message, '捕获到浏览器运行时错误'),
    stack: normalizeBrowserErrorStack(entry.stack).slice(0, 1600),
    source: normalizeBrowserErrorText(entry.source, ''),
    filename: normalizeBrowserErrorText(entry.filename, ''),
    lineno: Number.isFinite(Number(entry.lineno)) ? Number(entry.lineno) : 0,
    colno: Number.isFinite(Number(entry.colno)) ? Number(entry.colno) : 0,
    info: normalizeBrowserErrorText(entry.info, ''),
    componentName: normalizeBrowserErrorText(entry.componentName, ''),
    createdAt
  }

  const signature = [
    nextEntry.type,
    nextEntry.message,
    nextEntry.filename,
    nextEntry.lineno,
    nextEntry.colno,
    nextEntry.info,
    nextEntry.componentName
  ].join('|')

  if (signature && store.lastSignature === signature && createdAt - store.lastAt < 800) {
    return nextEntry
  }

  store.lastSignature = signature
  store.lastAt = createdAt
  store.entries = [nextEntry, ...getRecentBrowserErrors()].slice(0, MAX_BROWSER_ERROR_ENTRIES)

  dispatchBrowserErrorEntriesUpdated()
  return nextEntry
}

function bindBrowserErrorMonitor(app) {
  if (typeof window === 'undefined') return

  window[GLOBAL_BROWSER_ERROR_READER_KEY] = getRecentBrowserErrors

  if (window[GLOBAL_BROWSER_ERROR_LISTENER_BOUND_KEY]) return
  window[GLOBAL_BROWSER_ERROR_LISTENER_BOUND_KEY] = true

  window.addEventListener('error', (event) => {
    const resourceUrl = event?.target?.src || event?.target?.href || ''
    const resourceTag = event?.target?.tagName || ''
    const isResourceError = !event?.message && Boolean(resourceUrl)

    pushBrowserErrorEntry({
      type: isResourceError ? 'resource_error' : 'window_error',
      message: isResourceError
        ? `资源加载失败：${resourceTag || '未知资源'}`
        : normalizeBrowserErrorText(event?.message || event?.error, '捕获到未处理错误'),
      stack: event?.error,
      source: resourceUrl || event?.filename || '',
      filename: event?.filename || resourceUrl || '',
      lineno: event?.lineno,
      colno: event?.colno
    })
  }, true)

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event?.reason
    pushBrowserErrorEntry({
      type: 'unhandledrejection',
      message: normalizeBrowserErrorText(reason, '捕获到未处理 Promise 拒绝'),
      stack: reason
    })
  })

  const previousErrorHandler = app?.config?.errorHandler
  app.config.errorHandler = (error, instance, info) => {
    pushBrowserErrorEntry({
      type: 'vue_error',
      message: normalizeBrowserErrorText(error, '捕获到 Vue 运行时错误'),
      stack: error,
      info: normalizeBrowserErrorText(info, ''),
      componentName: normalizeBrowserErrorText(instance?.type?.name || instance?.type?.__name || '', '')
    })

    if (typeof previousErrorHandler === 'function') {
      previousErrorHandler(error, instance, info)
      return
    }

    console.error(error)
  }
}

function applyNativeShellBodyClass() {
  if (typeof document === 'undefined') return
  try {
    const buildTarget = import.meta.env?.BUILD_TARGET
    if (buildTarget === 'electron') {
      document.documentElement.classList.add('is-native', 'is-native-electron')
      document.body && document.body.classList.add('is-native', 'is-native-electron')
    } else if (buildTarget === 'capacitor') {
      // Capacitor 目前只发 Android（iOS 暂未启用），统一加 is-native-android
      document.documentElement.classList.add('is-native', 'is-native-android', 'is-native-capacitor')
      document.body && document.body.classList.add('is-native', 'is-native-android', 'is-native-capacitor')
    }
  } catch (error) {
    console.warn('[NativeShell] 标记 body class 失败:', error)
  }
}

async function bootstrap() {
  const isBattlePreview = new URLSearchParams(window.location.search).has('battlePreview')
  const { default: App } = isBattlePreview
    ? await import('./components/BattlePreview.vue')
    : await import('./App.vue')
  const app = createApp(App)
  const pinia = createPinia()

  bindBrowserErrorMonitor(app)
  applyNativeShellBodyClass()

  // 在 Capacitor APK 内：注册 OTA 插件桥（暴露 window.yishijieUpdate）
  if (import.meta.env?.BUILD_TARGET === 'capacitor') {
    try {
      const { installYishiJieUpdatePlugin } = await import('./plugins/yishijie-update-plugin.js')
      await installYishiJieUpdatePlugin()
    } catch (e) {
      console.warn('[OTA] 注册 Capacitor 插件桥失败:', e)
    }
  }

  app.use(pinia)
  app.mount('#app')
}

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return

  // 在 Electron / Capacitor 原生壳内不注册 Service Worker，避免与原生缓存机制冲突
  // 网页版（默认）行为完全不变
  const buildTarget = import.meta.env.BUILD_TARGET
  if (buildTarget === 'electron' || buildTarget === 'capacitor') {
    console.log('[SW] Skipped registration in native shell:', buildTarget)
    return
  }

  try {
    const basePath = import.meta.env.BASE_URL || '/'
    const registration = await navigator.serviceWorker.register(`${basePath}sw.js`)
    console.log('SW registered: ', registration)

    // 检测 Service Worker 更新：当有新版本资源可用时通知前端
    if (registration.waiting) {
      // 已有等待中的新 SW
      window.dispatchEvent(new CustomEvent('yishijie:sw-update-available'))
    }

    registration.addEventListener('updatefound', () => {
      const newWorker = registration.installing
      if (!newWorker) return

      newWorker.addEventListener('statechange', () => {
        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
          // 新 SW 已安装但还未激活，说明有更新可用
          window.dispatchEvent(new CustomEvent('yishijie:sw-update-available'))
        }
      })
    })
  } catch (registrationError) {
    console.log('SW registration failed: ', registrationError)
  }
}

bindInstallPromptListeners()
bootstrap()
registerServiceWorker()
