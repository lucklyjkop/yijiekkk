/**
 * 异界转生录 — Electron 主进程
 *
 * 注意：本文件仅在 Electron 桌面端运行，不会影响网页版。
 * 网页版（Vercel/CloudFlare Pages/GitHub Pages）走的是 vite build → dist/，
 * 而 Electron 走的是 vite build (BUILD_TARGET=electron) → dist-electron/，物理隔离。
 */

const { app, BrowserWindow, shell, Menu, dialog } = require('electron')
const path = require('node:path')
const otaUpdate = require('./ota-update.cjs')

// 单实例锁：防止用户重复打开
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
  process.exit(0)
}

const isDev = process.env.NODE_ENV === 'development'
const APP_TITLE = '异界转生录'

/** @type {BrowserWindow | null} */
let mainWindow = null

/**
 * 创建主窗口
 */
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 640,
    title: APP_TITLE,
    backgroundColor: '#1a1410',
    show: false, // 等内容加载完再显示，避免白屏
    autoHideMenuBar: true, // 隐藏菜单栏（Alt 键可临时显示）
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false, // 允许 preload 使用部分 Node API
      webSecurity: true,
      // Electron 内访问外部资源（云端 API、Socket.IO）需要这些
      allowRunningInsecureContent: false,
      experimentalFeatures: false
    }
  })

  // 加载页面
  if (isDev) {
    // 开发模式：连本地 vite dev server（如果用户启动了 npm run dev）
    const devUrl = process.env.ELECTRON_DEV_URL || 'http://localhost:5173'
    mainWindow.loadURL(devUrl).catch(() => {
      // 如果 dev server 没起，回退到 dist-electron
      mainWindow.loadFile(path.join(__dirname, '..', 'dist-electron', 'index.html'))
    })
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    // 生产模式：优先加载 OTA 热更新包，没有则回退到内置 dist-electron
    const fallbackIndex = path.join(__dirname, '..', 'dist-electron', 'index.html')
    const indexPath = otaUpdate.resolveLoadIndexPath(fallbackIndex)
    mainWindow.loadFile(indexPath)
  }

  // 内容加载完成后再显示，防止白屏
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
    mainWindow?.focus()
  })

  // 所有外链（target="_blank" 或 window.open）都用系统默认浏览器打开，不在窗口内打开
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  // 拦截窗口内导航：如果跳转到外站，转交系统浏览器
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const currentUrl = mainWindow?.webContents.getURL() || ''
    const currentOrigin = safeOrigin(currentUrl)
    const targetOrigin = safeOrigin(url)
    if (currentOrigin && targetOrigin && currentOrigin !== targetOrigin) {
      event.preventDefault()
      shell.openExternal(url)
    }
  })

  // 渲染进程崩溃 / 失去响应时给用户一个提示，而不是悄无声息地白屏
  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    console.error('[Electron] 渲染进程异常:', details)
    if (!mainWindow || mainWindow.isDestroyed()) return
    dialog.showMessageBoxSync(mainWindow, {
      type: 'error',
      title: '应用异常',
      message: '应用渲染进程意外终止，建议重启。',
      detail: `原因: ${details.reason}`,
      buttons: ['好的']
    })
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

/**
 * 安全提取 URL 的 origin（解析失败返回 null）
 */
function safeOrigin(url) {
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

// 应用启动
app.whenReady().then(() => {
  // 中文用户界面友好的系统菜单（macOS 才会用，Windows 默认隐藏菜单栏）
  Menu.setApplicationMenu(null)

  // 注册 OTA 资源热更新 IPC handler
  try {
    otaUpdate.registerOtaIpc()
  } catch (e) {
    console.warn('[Electron] 注册 OTA IPC 失败:', e?.message || e)
  }

  createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

// 第二个实例启动时，激活已有窗口
app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  }
})

// 所有窗口关闭时退出（macOS 除外）
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// 关闭硬件加速兜底（如果用户机器 GPU 异常可通过环境变量禁用）
if (process.env.YISHIJIE_DISABLE_GPU === '1') {
  app.disableHardwareAcceleration()
}