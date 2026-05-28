/**
 * 统一原生壳判断工具
 *
 * 用途：
 *   - 网页版（Vercel/CF/GitHub Pages） → 全部返回 false
 *   - Electron EXE → isElectron() === true, isNativeShell() === true
 *   - Capacitor APK → isCapacitorApp() === true, isNativeShell() === true
 *
 * 多重判断保证可靠性：
 *   1. 构建期注入的 BUILD_TARGET（最可靠，编译时确定）
 *   2. 运行期暴露的 window.yishijieNative（Electron preload）
 *   3. 运行期暴露的 window.Capacitor.isNativePlatform()
 *   4. UA 字符串兜底
 */

/**
 * 是否运行在 Electron 桌面端
 */
export function isElectron() {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env?.BUILD_TARGET === 'electron') {
      return true
    }
    if (typeof window !== 'undefined') {
      if (window.yishijieNative?.platform === 'electron') return true
      const ua = window.navigator?.userAgent || ''
      if (/Electron/i.test(ua)) return true
    }
  } catch {}
  return false
}

/**
 * 是否运行在 Capacitor APK / iOS
 */
export function isCapacitorApp() {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env?.BUILD_TARGET === 'capacitor') {
      return true
    }
    if (typeof window !== 'undefined') {
      if (window.Capacitor?.isNativePlatform?.()) return true
    }
  } catch {}
  return false
}

/**
 * 是否运行在任意原生壳（Electron 或 Capacitor）
 */
export function isNativeShell() {
  return isElectron() || isCapacitorApp()
}

/**
 * 获取构建目标
 */
export function getBuildTarget() {
  try {
    return import.meta.env?.BUILD_TARGET || 'web'
  } catch {
    return 'web'
  }
}

/**
 * 获取平台名（用于 OTA 接口 ?platform= 参数）
 */
export function getOtaPlatform() {
  if (isElectron()) return 'electron'
  if (isCapacitorApp()) return 'capacitor'
  return 'web'
}