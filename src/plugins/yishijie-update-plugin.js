/**
 * 异界转生录 — Capacitor OTA 插件 JS 桥
 *
 * 把 Java 侧的 YishiJieUpdate 插件（@CapacitorPlugin(name="YishiJieUpdate")）
 * 适配成与 Electron preload 一致的 window.yishijieUpdate 形状：
 *
 *   window.yishijieUpdate = {
 *     platform: 'capacitor',
 *     getNativeVersion()      → Promise<string>
 *     getBundleVersion()      → Promise<string>
 *     download(opts)          → Promise<void>
 *     install(opts)           → Promise<void>
 *     relaunch()              → Promise<{ ok, requiresManual? }>
 *     onProgress(cb)          → unsubscribe
 *   }
 *
 * 这样上层 useAppUpdate.js 不需要区分平台，统一调 window.yishijieUpdate。
 *
 * 仅在 Capacitor 原生壳运行时才注册（网页版/Electron 不会执行到这里）。
 */

import { isCapacitorApp } from '../utils/native-shell'

let installed = false

export async function installYishiJieUpdatePlugin() {
  if (installed) return
  if (!isCapacitorApp()) return
  if (typeof window === 'undefined') return

  let registerPlugin
  try {
    const mod = await import('@capacitor/core')
    registerPlugin = mod.registerPlugin
  } catch (e) {
    console.warn('[OTA] 加载 @capacitor/core 失败:', e)
    return
  }

  if (typeof registerPlugin !== 'function') return

  const native = registerPlugin('YishiJieUpdate')

  /**
   * Java 端返回 { version: string }，统一拍平成纯字符串
   */
  async function getNativeVersion() {
    try {
      const r = await native.getNativeVersion()
      return String(r?.version || '0.0.0')
    } catch {
      return '0.0.0'
    }
  }

  async function getBundleVersion() {
    try {
      const r = await native.getBundleVersion()
      return String(r?.version || '0.0.0')
    } catch {
      return '0.0.0'
    }
  }

  /**
   * 下载（Java 端阻塞，全部完成后 resolve）
   */
  async function download(opts) {
    return native.download(opts || {})
  }

  /**
   * 安装（解压 + 写 current.json）
   */
  async function install(opts) {
    return native.install(opts || {})
  }

  /**
   * APK 上的"重启"实际是 finishAffinity，需要用户手动重新打开
   */
  async function relaunch() {
    return native.relaunch()
  }

  /**
   * 注册下载进度监听，返回 unsubscribe
   *   Java 端事件: "yishijie-update:progress" payload { percent, downloaded, total, speed, eta }
   */
  function onProgress(cb) {
    if (typeof cb !== 'function') return () => {}
    let listener = null
    let cancelled = false

    native.addListener('yishijie-update:progress', (data) => {
      if (cancelled) return
      try {
        cb({
          percent: Number(data?.percent) || 0,
          downloaded: Number(data?.downloaded) || 0,
          total: Number(data?.total) || 0,
          speed: Number(data?.speed) || 0,
          eta: Number(data?.eta) >= 0 ? Number(data.eta) : -1
        })
      } catch {}
    }).then((handle) => {
      listener = handle
      if (cancelled && listener?.remove) {
        try { listener.remove() } catch {}
      }
    }).catch(() => {})

    return () => {
      cancelled = true
      if (listener?.remove) {
        try { listener.remove() } catch {}
      }
    }
  }

  window.yishijieUpdate = {
    platform: 'capacitor',
    getNativeVersion,
    getBundleVersion,
    download,
    install,
    relaunch,
    onProgress
  }

  installed = true
  console.log('[OTA] YishiJieUpdate 插件桥已注入 → window.yishijieUpdate')
}