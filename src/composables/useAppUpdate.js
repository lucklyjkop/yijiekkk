/**
 * 异界转生录 — OTA 资源热更新 Composable
 *
 * 设计：
 *   - 网页版：永远不检查（return null），由 Service Worker 自动管理缓存
 *   - Electron / Capacitor 原生壳：启动时调用 checkForUpdate()
 *     → 后端返回 { hasUpdate, type: 'bundle'|'native', downloadUrl, checksum, ... }
 *     → 用户点"下载" → 调用原生层 IPC（window.yishijieUpdate）下载 + 校验 + 解压
 *     → 提示重启（Electron 立即重启，APK 提示用户手动重启）
 *
 * 原生层 API 契约（Electron preload + Capacitor 插件 都暴露在 window.yishijieUpdate）：
 *   getBundleVersion()     → Promise<string>     当前已加载的资源包版本
 *   getNativeVersion()     → Promise<string>     原生壳版本（package.json#version 或 BuildConfig.VERSION_NAME）
 *   download(opts)         → Promise<void>       下载 patch.zip 并校验
 *   install(opts)          → Promise<void>       解压并切换 current
 *   relaunch()             → Promise<void>       重启 App（APK 上可能仅 finish Activity）
 *   onProgress(cb)         → () => void          注册下载进度回调，返回 unsubscribe
 *
 * 跳过策略：
 *   - "取消"按钮 = 本次启动忽略（sessionStorage 记一下，不持久）
 *   - 强制更新（forced=true）忽略"取消"按钮
 */

import { ref, readonly, computed } from 'vue'
import { isNativeShell, getOtaPlatform, isElectron, isCapacitorApp } from '../utils/native-shell'

/**
 * 给 fetch 套一个超时 signal（8s 默认）
 */
function makeTimeoutSignal(timeoutMs = 8000) {
  if (typeof AbortController === 'undefined') return undefined
  const ctrl = new AbortController()
  setTimeout(() => {
    try { ctrl.abort() } catch {}
  }, timeoutMs)
  return ctrl.signal
}

const API_BASE = 'https://api.yijzsl.online'
const SKIP_SESSION_KEY = 'yishijie_ota_skip_until'

// 客户端节流：避免短时间内反复打回源
// - LAST_CHECK_KEY_BASE: 上次"成功检查（且无更新）"时间戳（localStorage）
//   ⚠ 节流键带 bundle 版本号 → 每次升级 bundle 旧键自然失效，新版本能立刻收到推送
//   ⚠ 仅在服务器返回 hasUpdate=false 时才写入，避免"已知有更新但未应用"被误锁
// - LAST_BACKOFF_KEY: 上次"失败"时间戳，触发指数退避
const LAST_CHECK_KEY_BASE = 'yishijie_ota_last_check_at'
const LAST_BACKOFF_KEY = 'yishijie_ota_backoff_until'
const CHECK_INTERVAL_MS = 60 * 60 * 1000  // 1h（之前 24h 太长会拖累用户收到推送）
const STARTUP_JITTER_MIN_MS = 800              // 启动随机延迟下限：避开冷启动并发
const STARTUP_JITTER_MAX_MS = 4500             // 上限
const ERROR_BACKOFF_BASE_MS = 5 * 60 * 1000    // 失败 → 5min 退避起步
const ERROR_BACKOFF_MAX_MS = 60 * 60 * 1000    // 失败 → 最长 1h

// 单例状态（多个组件共用）
const hasUpdate = ref(false)
const updateInfo = ref(null)
const isChecking = ref(false)
const isDownloading = ref(false)
const downloadProgress = ref(0)
const downloadSpeed = ref(0)      // bytes/s
const downloadEta = ref(-1)       // 秒，-1 = 未知
const downloadedBytes = ref(0)    // 已下载字节
const isApplying = ref(false)
const isApplied = ref(false)
const lastError = ref('')
const isBackgroundDownload = ref(false) // 后台下载模式
const activeDownloadCount = ref(0)

const phase = computed(() => {
  if (isApplied.value) return 'done'
  if (isApplying.value) return 'applying'
  if (isDownloading.value) return 'downloading'
  // 有错误时优先显示 error（即使 hasUpdate 仍为 true）
  if (lastError.value && hasUpdate.value) return 'error'
  if (hasUpdate.value) return 'available'
  if (isChecking.value) return 'checking'
  return 'idle'
})

let progressUnsubscribe = null
let downloadPresenceSessionId = ''
let downloadPresenceTimer = null

function createDownloadPresenceSessionId() {
  if (downloadPresenceSessionId) return downloadPresenceSessionId
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      downloadPresenceSessionId = `ota_${crypto.randomUUID().replace(/-/g, '')}`
      return downloadPresenceSessionId
    }
  } catch {}
  downloadPresenceSessionId = `ota_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`
  return downloadPresenceSessionId
}

async function reportDownloadPresence() {
  if (!updateInfo.value) return
  try {
    const resp = await fetch(`${API_BASE}/api/online/download-presence`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        sessionId: createDownloadPresenceSessionId(),
        platform: getOtaPlatform(),
        version: updateInfo.value.latestBundleVersion || updateInfo.value.latestNativeVersion || ''
      }),
      signal: makeTimeoutSignal(5000)
    })
    if (!resp.ok) return
    const data = await resp.json()
    activeDownloadCount.value = Math.max(0, Number(data?.activeDownloadCount || 0))
  } catch {
    // 下载人数只是展示信息，失败不影响更新流程。
  }
}

function startDownloadPresenceTracking() {
  reportDownloadPresence()
  if (downloadPresenceTimer) clearInterval(downloadPresenceTimer)
  downloadPresenceTimer = setInterval(reportDownloadPresence, 15000)
}

async function stopDownloadPresenceTracking() {
  if (downloadPresenceTimer) {
    clearInterval(downloadPresenceTimer)
    downloadPresenceTimer = null
  }

  const sessionId = downloadPresenceSessionId
  downloadPresenceSessionId = ''
  if (!sessionId) return

  try {
    const resp = await fetch(`${API_BASE}/api/online/download-presence/leave`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ sessionId }),
      keepalive: true
    })
    if (!resp.ok) return
    const data = await resp.json()
    activeDownloadCount.value = Math.max(0, Number(data?.activeDownloadCount || 0))
  } catch {
    activeDownloadCount.value = 0
  }
}

/**
 * 安全读取原生层注入的 window.yishijieUpdate
 */
function getNativeUpdateBridge() {
  if (typeof window === 'undefined') return null
  const bridge = window.yishijieUpdate
  if (!bridge || typeof bridge !== 'object') return null
  return bridge
}

/**
 * 读取/写入"本次启动忽略"标记
 */
function isSkippedThisSession(version) {
  try {
    const skip = sessionStorage.getItem(SKIP_SESSION_KEY)
    return skip && skip === String(version)
  } catch {
    return false
  }
}

function markSkippedThisSession(version) {
  try {
    sessionStorage.setItem(SKIP_SESSION_KEY, String(version))
  } catch {}
}

/**
 * 节流键：把当前 bundle/native 版本号编入 key，
 * 每次升级（无论是 OTA 还是整包重装）旧键自然失效，新版本能立刻收到推送。
 */
function getCheckKey(bundle, native) {
  const b = String(bundle || '').replace(/[^\w.\-]/g, '_') || '0'
  const n = String(native || '').replace(/[^\w.\-]/g, '_') || '0'
  return `${LAST_CHECK_KEY_BASE}::${b}::${n}`
}

/**
 * 1h 内最近一次"成功检查（且无更新）"是否仍有效
 *   - silent=true 时，命中节流直接返回 null，不再发请求
 *   - 用户主动点击"检查更新"按钮（silent=false）总是重发
 *   - 仅在 hasUpdate=false 时才写入，hasUpdate=true 时不写 → 用户重启后能再次看到弹窗
 */
function isWithinCheckInterval(bundle, native) {
  try {
    const key = getCheckKey(bundle, native)
    const last = Number(localStorage.getItem(key) || 0)
    if (!Number.isFinite(last) || last <= 0) return false
    return (Date.now() - last) < CHECK_INTERVAL_MS
  } catch {
    return false
  }
}

function markCheckSuccess(bundle, native) {
  try {
    const key = getCheckKey(bundle, native)
    localStorage.setItem(key, String(Date.now()))
    // 顺手清掉旧的不带版本号的全局键（升级路径兼容）
    localStorage.removeItem(LAST_CHECK_KEY_BASE)
  } catch {}
}

/**
 * 失败退避：连续失败 → 不再立刻重试，避免雪崩
 */
function isInBackoff() {
  try {
    const until = Number(localStorage.getItem(LAST_BACKOFF_KEY) || 0)
    return Number.isFinite(until) && Date.now() < until
  } catch {
    return false
  }
}

function applyErrorBackoff() {
  try {
    const cur = Number(localStorage.getItem(LAST_BACKOFF_KEY) || 0)
    const now = Date.now()
    let nextDelay = ERROR_BACKOFF_BASE_MS
    if (Number.isFinite(cur) && cur > now) {
      // 指数退避，但夹到上限
      nextDelay = Math.min((cur - now) * 2, ERROR_BACKOFF_MAX_MS)
    }
    localStorage.setItem(LAST_BACKOFF_KEY, String(now + nextDelay))
  } catch {}
}

function clearBackoff() {
  try { localStorage.removeItem(LAST_BACKOFF_KEY) } catch {}
}

/**
 * 启动随机延迟（仅冷启动那一次调用，平滑突发流量）
 */
export function jitterDelay(min = STARTUP_JITTER_MIN_MS, max = STARTUP_JITTER_MAX_MS) {
  const ms = Math.floor(min + Math.random() * Math.max(0, max - min))
  return new Promise((r) => setTimeout(r, ms))
}

/**
 * 取得当前 native 版本（package.json 注入或原生层提供）
 */
async function fetchNativeVersion() {
  const bridge = getNativeUpdateBridge()
  if (bridge?.getNativeVersion) {
    try {
      const v = await bridge.getNativeVersion()
      if (v) return String(v)
    } catch {}
  }
  // 兜底：从构建注入读取
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_APP_VERSION) {
      return String(import.meta.env.VITE_APP_VERSION)
    }
  } catch {}
  return '0.0.0'
}

/**
 * 取得当前 bundle 版本（OTA 后实际加载的资源版本）
 */
async function fetchBundleVersion() {
  const bridge = getNativeUpdateBridge()
  if (bridge?.getBundleVersion) {
    try {
      const v = await bridge.getBundleVersion()
      if (v) return String(v)
    } catch {}
  }
  return await fetchNativeVersion()
}

export function useAppUpdate() {
  /**
   * 检查更新
   * @returns {Promise<null|object>} 后端返回的 update info；非原生壳直接 null
   */
  async function checkForUpdate({ silent = false } = {}) {
    if (!isNativeShell()) return null
    if (isChecking.value) return updateInfo.value
    // 如果正在下载或安装中，不重复检查
    if (isDownloading.value || isApplying.value) return updateInfo.value
    // 如果已经应用了更新且是 silent 模式，不再检查（避免重复弹窗）
    // 但 silent=false（用户手动检查）时允许通过
    if (isApplied.value && silent) return updateInfo.value

    isChecking.value = true
    lastError.value = ''

    try {
      const platform = getOtaPlatform()
      const native = await fetchNativeVersion()
      const bundle = await fetchBundleVersion()

      // ===== 客户端节流（仅 silent 模式生效）=====
      // - 1h 内已成功且无更新 → 跳过回源
      // - 在错误退避窗口内 → 跳过
      // - 节流键带 bundle/native 版本号，升级后立刻失效
      // 用户主动调（silent=false）始终发出
      if (silent) {
        if (isInBackoff()) {
          return null
        }
        if (isWithinCheckInterval(bundle, native)) {
          return null
        }
      }

      const url = `${API_BASE}/api/version/check?platform=${encodeURIComponent(platform)}&native=${encodeURIComponent(native)}&bundle=${encodeURIComponent(bundle)}`

      const resp = await fetch(url, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        // 给 fetch 加 8s 超时（AbortController），避免慢服务卡死前端
        signal: makeTimeoutSignal(8000)
      })

      if (resp.status === 429) {
        // 限流：标记错误退避，但不抛错
        applyErrorBackoff()
        throw new Error('rate_limited')
      }
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`)
      }

      const data = await resp.json()

      // 成功响应 → 清除退避；
      // 仅 hasUpdate=false 才写入"最近成功检查"标记，否则用户重启后还能看到弹窗
      clearBackoff()
      if (!data?.hasUpdate) {
        markCheckSuccess(bundle, native)
      }

      if (data?.hasUpdate) {
        const skipKey = data.latestBundleVersion || data.latestNativeVersion
        if (!data.forced && isSkippedThisSession(skipKey)) {
          // 用户本次启动已选过"取消"
          hasUpdate.value = false
          updateInfo.value = null
          return null
        }
        hasUpdate.value = true
        updateInfo.value = {
          ...data,
          currentNativeVersion: native,
          currentBundleVersion: bundle
        }
        return updateInfo.value
      }

      hasUpdate.value = false
      updateInfo.value = null
      return null
    } catch (e) {
      if (!silent) console.warn('[OTA] 检查更新失败:', e)
      lastError.value = e?.message || '检查更新失败'
      hasUpdate.value = false
      updateInfo.value = null
      // 失败 → 应用退避，避免下次启动立刻又回源
      if (silent) applyErrorBackoff()
      return null
    } finally {
      isChecking.value = false
    }
  }

  /**
   * 清除错误状态，允许重新下载
   */
  function clearError() {
    lastError.value = ''
  }

  /**
   * 用户点"下载" → 触发原生层下载 + 校验 + 解压
   *
   * 对于 native 类型更新（minNativeVersion 不够）：跳浏览器去下载新整包
   * 对于 bundle 类型更新：原生层 IPC 处理
   */
  async function applyUpdate() {
    if (!updateInfo.value) return { ok: false, message: '没有可用更新' }
    // 重试时清除上一次的错误
    lastError.value = ''

    const info = updateInfo.value

    // 原生层升级：跳浏览器
    if (info.type === 'native') {
      try {
        const dlUrl = info.downloadUrl
        if (!dlUrl) throw new Error('没有提供下载链���')
        if (window.yishijieNative?.openExternal) {
          await window.yishijieNative.openExternal(dlUrl)
        } else {
          window.open(dlUrl, '_blank')
        }
        return { ok: true, type: 'native' }
      } catch (e) {
        lastError.value = e?.message || '打开下载链接失败'
        return { ok: false, message: lastError.value }
      }
    }

    // 资源热更
    const bridge = getNativeUpdateBridge()
    if (!bridge || typeof bridge.download !== 'function' || typeof bridge.install !== 'function') {
      lastError.value = '当前壳未实现 OTA 接口，请下载新整包'
      return { ok: false, message: lastError.value }
    }

    isDownloading.value = true
    downloadProgress.value = 0
    downloadSpeed.value = 0
    downloadEta.value = -1
    downloadedBytes.value = 0
    isApplied.value = false
    lastError.value = ''
    startDownloadPresenceTracking()

    // 注册进度回调（支持新旧两种格式）
    if (typeof bridge.onProgress === 'function') {
      try {
        if (progressUnsubscribe) progressUnsubscribe()
        progressUnsubscribe = bridge.onProgress((data) => {
          if (typeof data === 'object' && data !== null) {
            // 新格式：{ percent, downloaded, total, speed, eta }
            const pct = Math.max(0, Math.min(100, Math.floor(Number(data.percent) || 0)))
            downloadProgress.value = pct
            downloadSpeed.value = Number(data.speed) || 0
            downloadEta.value = Number(data.eta) >= 0 ? Number(data.eta) : -1
            downloadedBytes.value = Number(data.downloaded) || 0
          } else {
            // 旧格式：纯数字
            const pct = Math.max(0, Math.min(100, Math.floor(Number(data) || 0)))
            downloadProgress.value = pct
          }
        }) || null
      } catch {}
    }

    try {
      await bridge.download({
        url: info.downloadUrl,
        checksum: info.checksum || '',
        version: info.latestBundleVersion,
        size: info.size || 0
      })

      isDownloading.value = false
      isApplying.value = true

      await bridge.install({
        version: info.latestBundleVersion
      })

      isApplying.value = false
      isApplied.value = true
      stopDownloadPresenceTracking()
      // 安装成功后清除 hasUpdate，防止状态机混乱
      hasUpdate.value = false
      // 清除当前版本的节流键，让重启后能立刻检查新版本
      try {
        const newBundle = info.latestBundleVersion || ''
        const curNative = info.currentNativeVersion || ''
        if (newBundle) {
          const key = `${LAST_CHECK_KEY_BASE}::${newBundle.replace(/[^\w.\-]/g, '_')}::${curNative.replace(/[^\w.\-]/g, '_')}`
          localStorage.removeItem(key)
        }
      } catch {}
      return { ok: true, type: 'bundle', needsRestart: true }
    } catch (e) {
      console.error('[OTA] 应用更新失败:', e)
      // 设置 error 前先清除下载/应用中状态，确保 phase 计算正确走到 'error'
      isDownloading.value = false
      isApplying.value = false
      stopDownloadPresenceTracking()
      lastError.value = e?.message || '更新失败'
      // hasUpdate 保持 true，配合 lastError 让 phase 进入 'error'
      return { ok: false, message: lastError.value }
    } finally {
      if (progressUnsubscribe) {
        try { progressUnsubscribe() } catch {}
        progressUnsubscribe = null
      }
    }
  }

  /**
   * 立即重启（Electron）/ 提示用户手动重启（APK）
   */
  async function restartApp() {
    const bridge = getNativeUpdateBridge()
    if (!bridge?.relaunch) return { ok: false, message: '当前壳不支持重启' }
    try {
      await bridge.relaunch()
      return { ok: true }
    } catch (e) {
      return { ok: false, message: e?.message || '重启失败' }
    }
  }

  /**
   * 用户点"取消" → 本次启动忽略
   */
  function skipUpdate() {
    if (updateInfo.value && !updateInfo.value.forced) {
      const v = updateInfo.value.latestBundleVersion || updateInfo.value.latestNativeVersion
      markSkippedThisSession(v)
    }
    hasUpdate.value = false
    updateInfo.value = null
  }

  /**
   * 关闭更新对话框（不写 skip 标记，与"已应用更新点关闭"配合）
   */
  function dismissUpdate() {
    stopDownloadPresenceTracking()
    hasUpdate.value = false
    updateInfo.value = null
    isApplied.value = false
    isDownloading.value = false
    isApplying.value = false
    downloadProgress.value = 0
    downloadSpeed.value = 0
    downloadEta.value = -1
    downloadedBytes.value = 0
    lastError.value = ''
  }

  /**
   * 切换到后台下载模式（隐藏弹窗，显示悬浮球）
   */
  function goBackgroundDownload() {
    isBackgroundDownload.value = true
  }

  /**
   * 从后台模式恢复到前台弹窗
   */
  function bringToForeground() {
    isBackgroundDownload.value = false
  }

  return {
    // 状态
    hasUpdate: readonly(hasUpdate),
    updateInfo: readonly(updateInfo),
    isChecking: readonly(isChecking),
    isDownloading: readonly(isDownloading),
    downloadProgress: readonly(downloadProgress),
    downloadSpeed: readonly(downloadSpeed),
    downloadEta: readonly(downloadEta),
    downloadedBytes: readonly(downloadedBytes),
    activeDownloadCount: readonly(activeDownloadCount),
    isApplying: readonly(isApplying),
    isApplied: readonly(isApplied),
    lastError: readonly(lastError),
    isBackgroundDownload: readonly(isBackgroundDownload),
    phase,

    // 平台判断
    isElectron: isElectron(),
    isCapacitorApp: isCapacitorApp(),
    isNativeShell: isNativeShell(),

    // 方法
    checkForUpdate,
    applyUpdate,
    restartApp,
    skipUpdate,
    dismissUpdate,
    clearError,
    goBackgroundDownload,
    bringToForeground
  }
}
