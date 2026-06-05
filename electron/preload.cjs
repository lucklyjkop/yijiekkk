/**
 * 异界转生录 — Electron Preload 脚本
 *
 * 通过 contextBridge 向渲染进程暴露最小必要的 Native API：
 *   - window.yishijieNative   : 平台标识 / 打开外链
 *   - window.yishijieUpdate   : OTA 资源热更新接口
 */

const { contextBridge, shell, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('yishijieNative', {
  // 平台标识，前端可通过 window.yishijieNative?.platform 判断是否在 Electron 内
  platform: 'electron',
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node
  },
  /**
   * 在系统默认浏览器中打开 URL
   * 注意：仅允许 http/https，本地文件不允许通过此通道打开
   */
  openExternal: async (url) => {
    if (typeof url !== 'string') return false
    if (!/^https?:\/\//i.test(url)) return false
    try {
      await shell.openExternal(url)
      return true
    } catch {
      return false
    }
  },
  exportFile: (opts) => ipcRenderer.invoke('yishijie-file:export', opts || {})
})

// ===== OTA 资源热更新桥（与 Capacitor 插件保持相同 API 形状） =====
contextBridge.exposeInMainWorld('yishijieUpdate', {
  platform: 'electron',
  getNativeVersion: () => ipcRenderer.invoke('yishijie-update:get-native-version'),
  getBundleVersion: () => ipcRenderer.invoke('yishijie-update:get-bundle-version'),
  download: (opts) => ipcRenderer.invoke('yishijie-update:download', opts || {}),
  install: (opts) => ipcRenderer.invoke('yishijie-update:install', opts || {}),
  relaunch: () => ipcRenderer.invoke('yishijie-update:relaunch'),
  /**
   * 注册下载进度回调，返回 unsubscribe 函数
   *   cb({ percent, downloaded, total, speed, eta })
   *   兼容旧的纯数字 percent 格式
   */
  onProgress: (cb) => {
    if (typeof cb !== 'function') return () => {}
    const handler = (_evt, data) => {
      try {
        if (typeof data === 'object' && data !== null) {
          cb(data)
        } else {
          // 兼容旧格式：纯数字 percent
          cb({ percent: Number(data) || 0, downloaded: 0, total: 0, speed: 0, eta: -1 })
        }
      } catch {}
    }
    ipcRenderer.on('yishijie-update:progress', handler)
    return () => {
      try { ipcRenderer.removeListener('yishijie-update:progress', handler) } catch {}
    }
  }
})
