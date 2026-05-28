/**
 * 异界转生录 — Electron OTA 资源热更新（主进程实现）
 *
 * 职责：
 *   1. 启动时检查 OTA 目录中是否有 current.json（指向最新可用 bundle）
 *   2. 提供 IPC：getBundleVersion / getNativeVersion / download / install / relaunch
 *   3. 下载 patch.zip → SHA256 校验 → 解压到 ota-bundles/<version>/
 *   4. 切换 current.json，下次重启即生效
 *
 * 目录结构（userData/ota-bundles）：
 *   ota-bundles/
 *     current.json              { version: "4.3.1", path: "4.3.1" }
 *     4.3.1/                    解压后的整个 web 目录（含 index.html, assets/）
 *       index.html
 *       assets/
 *     4.3.0.tmp/                下载中临时目录（下载完成后被删除）
 */

const { app, ipcMain, BrowserWindow } = require('electron')
const path = require('node:path')
const fs = require('node:fs')
const fsp = require('node:fs/promises')
const https = require('node:https')
const http = require('node:http')
const crypto = require('node:crypto')

const NATIVE_VERSION = require('../package.json').version
const OTA_DIR_NAME = 'ota-bundles'
const CURRENT_FILE = 'current.json'

let JSZipLib = null
function getJSZip() {
  if (!JSZipLib) {
    try {
      JSZipLib = require('jszip')
    } catch (primaryError) {
      try {
        JSZipLib = require('./vendor/jszip.min.cjs')
      } catch (vendorError) {
        console.error('[OTA] jszip 加载失败（npm 模块）:', primaryError)
        console.error('[OTA] jszip 加载失败（vendor 兜底）:', vendorError)
        throw new Error('jszip 模块未安装，且 vendor 兜底文件不可用')
      }
    }
  }
  return JSZipLib
}

function compareVersion(a, b) {
  const pa = String(a || '0.0.0').split(/[.\-]/).map((s) => {
    const n = Number.parseInt(s, 10)
    return Number.isFinite(n) ? n : 0
  })
  const pb = String(b || '0.0.0').split(/[.\-]/).map((s) => {
    const n = Number.parseInt(s, 10)
    return Number.isFinite(n) ? n : 0
  })
  const len = Math.max(pa.length, pb.length)
  for (let i = 0; i < len; i += 1) {
    const va = pa[i] || 0
    const vb = pb[i] || 0
    if (va !== vb) return va - vb
  }
  return 0
}

/**
 * 取得 OTA 根目录
 */
function getOtaRootDir() {
  return path.join(app.getPath('userData'), OTA_DIR_NAME)
}

/**
 * 取得 current.json 路径
 */
function getCurrentManifestPath() {
  return path.join(getOtaRootDir(), CURRENT_FILE)
}

/**
 * 读取当前激活的 bundle 信息
 *   - 如果不存在 → null（使用内置 dist-electron）
 *   - 如果存在但目录已损坏 → 自动清理并返回 null
 */
function readCurrentBundle() {
  try {
    const manifestPath = getCurrentManifestPath()
    if (!fs.existsSync(manifestPath)) return null
    const raw = fs.readFileSync(manifestPath, 'utf8')
    const data = JSON.parse(raw)
    if (!data?.version || !data?.path) return null

    const bundleVersion = String(data.version)
    const bundleDir = path.isAbsolute(data.path)
      ? data.path
      : path.join(getOtaRootDir(), data.path)

    const indexPath = path.join(bundleDir, 'index.html')
    if (!fs.existsSync(indexPath)) {
      console.warn('[OTA] current.json 指向的目录无效，回退到内置版本')
      try { fs.unlinkSync(manifestPath) } catch {}
      return null
    }
    if (compareVersion(bundleVersion, NATIVE_VERSION) < 0) {
      console.log(`[OTA] 检测到旧 OTA bundle v${bundleVersion} 低于当前原生壳 v${NATIVE_VERSION}，已回退到内置版本`)
      try { fs.unlinkSync(manifestPath) } catch {}
      return null
    }
    return { version: bundleVersion, dir: bundleDir, indexPath }
  } catch (e) {
    console.warn('[OTA] 读取 current.json 失败:', e?.message || e)
    return null
  }
}

/**
 * 写入 current.json
 */
function writeCurrentBundle(version, relativePath) {
  const root = getOtaRootDir()
  if (!fs.existsSync(root)) fs.mkdirSync(root, { recursive: true })
  const data = { version: String(version), path: String(relativePath), updatedAt: Date.now() }
  fs.writeFileSync(getCurrentManifestPath(), JSON.stringify(data, null, 2), 'utf8')
}

/**
 * 计算文件 SHA256（hex）
 */
function sha256OfFile(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256')
    const stream = fs.createReadStream(filePath)
    stream.on('data', (chunk) => hash.update(chunk))
    stream.on('end', () => resolve(hash.digest('hex')))
    stream.on('error', reject)
  })
}

/**
 * 下载文件到指定路径，支持 https/http，自动跟随 30x 重定向
 * 超时 5 分钟（大文件友好），并携带速度/ETA 信息回调
 */
function downloadFile(url, destPath, onProgress, redirectCount = 0) {
  if (redirectCount > 5) {
    return Promise.reject(new Error('重定向次数过多'))
  }
  return new Promise((resolve, reject) => {
    const parsed = new URL(url)
    const lib = parsed.protocol === 'http:' ? http : https
    const req = lib.get(url, (resp) => {
      // 跟随重定向
      if (resp.statusCode && resp.statusCode >= 300 && resp.statusCode < 400 && resp.headers.location) {
        resp.resume()
        const next = new URL(resp.headers.location, url).toString()
        downloadFile(next, destPath, onProgress, redirectCount + 1).then(resolve, reject)
        return
      }
      if (resp.statusCode !== 200) {
        resp.resume()
        reject(new Error(`HTTP ${resp.statusCode}`))
        return
      }

      const totalBytes = Number(resp.headers['content-length'] || 0)
      let downloadedBytes = 0
      const startTime = Date.now()
      let lastProgressTime = startTime
      const out = fs.createWriteStream(destPath)

      resp.on('data', (chunk) => {
        downloadedBytes += chunk.length
        if (onProgress) {
          const now = Date.now()
          // 节流：至少间隔 200ms 发一次进度
          if (now - lastProgressTime < 200 && downloadedBytes < totalBytes) return
          lastProgressTime = now

          const pct = totalBytes > 0
            ? Math.floor((downloadedBytes / totalBytes) * 100)
            : -1 // 未知总大小时用 -1
          const elapsed = (now - startTime) / 1000
          const speed = elapsed > 0 ? downloadedBytes / elapsed : 0 // bytes/s
          const eta = (speed > 0 && totalBytes > 0)
            ? Math.ceil((totalBytes - downloadedBytes) / speed)
            : -1
          try { onProgress(pct, downloadedBytes, totalBytes, speed, eta) } catch {}
        }
      })

      resp.pipe(out)
      out.on('finish', () => {
        out.close(() => resolve({ size: downloadedBytes, total: totalBytes }))
      })
      out.on('error', (err) => {
        try { fs.unlinkSync(destPath) } catch {}
        reject(err)
      })
    })

    req.on('error', reject)
    // 5 分钟超时（大文件 + 慢速网络友好）
    req.setTimeout(5 * 60 * 1000, () => {
      req.destroy(new Error('下载超时（超过5分钟无响应）'))
    })
  })
}

/**
 * 解压 zip 到目录
 */
async function extractZip(zipPath, destDir) {
  const JSZip = getJSZip()
  const buf = await fsp.readFile(zipPath)
  const zip = await JSZip.loadAsync(buf)
  const entries = Object.keys(zip.files)

  for (const name of entries) {
    const file = zip.files[name]
    const safeName = name.replace(/^[\\/]+/, '').replace(/\\/g, '/')
    const targetPath = path.resolve(destDir, safeName)

    // 防止 zip slip
    if (!targetPath.startsWith(path.resolve(destDir))) {
      throw new Error(`非法的 zip 路径: ${name}`)
    }

    if (file.dir) {
      await fsp.mkdir(targetPath, { recursive: true })
      continue
    }
    await fsp.mkdir(path.dirname(targetPath), { recursive: true })
    const content = await file.async('nodebuffer')
    await fsp.writeFile(targetPath, content)
  }
}

/**
 * 递归删除目录（兼容老版本 Node）
 */
async function rmrf(p) {
  try {
    if (fs.rmSync) {
      fs.rmSync(p, { recursive: true, force: true })
    } else {
      await fsp.rm(p, { recursive: true, force: true })
    }
  } catch {}
}

/**
 * IPC 状态：当前正在下载的任务
 */
const state = {
  downloading: false,
  downloadedZipPath: null,
  pendingVersion: null
}

/**
 * 注册所有 IPC handler
 */
function registerOtaIpc() {
  ipcMain.handle('yishijie-update:get-native-version', async () => {
    return NATIVE_VERSION
  })

  ipcMain.handle('yishijie-update:get-bundle-version', async () => {
    const cur = readCurrentBundle()
    if (cur?.version) return cur.version
    return NATIVE_VERSION
  })

  ipcMain.handle('yishijie-update:download', async (event, opts = {}) => {
    if (state.downloading) throw new Error('已有下载任务在进行中')
    const { url, checksum = '', version } = opts
    if (!url || !version) throw new Error('参数缺失：url 或 version')

    state.downloading = true
    state.pendingVersion = String(version)

    const root = getOtaRootDir()
    if (!fs.existsSync(root)) fs.mkdirSync(root, { recursive: true })

    const zipPath = path.join(root, `download-${Date.now()}.zip`)
    state.downloadedZipPath = zipPath

    const senderWindow = BrowserWindow.fromWebContents(event.sender)

    try {
      await downloadFile(url, zipPath, (pct, downloaded, total, speed, eta) => {
        if (senderWindow && !senderWindow.isDestroyed()) {
          senderWindow.webContents.send('yishijie-update:progress', {
            percent: pct,
            downloaded,
            total,
            speed,
            eta
          })
        }
      })

      // 校验
      if (checksum) {
        const actual = await sha256OfFile(zipPath)
        if (actual.toLowerCase() !== String(checksum).toLowerCase()) {
          throw new Error(`校验失败：SHA256 不匹配 (期望: ${checksum}, 实际: ${actual})`)
        }
      }

      return { ok: true, zipPath }
    } catch (e) {
      try { fs.unlinkSync(zipPath) } catch {}
      state.downloadedZipPath = null
      throw e
    } finally {
      state.downloading = false
    }
  })

  ipcMain.handle('yishijie-update:install', async (_event, opts = {}) => {
    const { version } = opts
    if (!version) throw new Error('参数缺失：version')
    if (!state.downloadedZipPath || !fs.existsSync(state.downloadedZipPath)) {
      throw new Error('未找到已下载的 zip')
    }

    const root = getOtaRootDir()
    const targetDir = path.join(root, String(version))
    const tmpDir = path.join(root, `${version}.tmp.${Date.now()}`)

    try {
      // 解压到临时目录
      await fsp.mkdir(tmpDir, { recursive: true })
      await extractZip(state.downloadedZipPath, tmpDir)

      // 校验：解压后必须有 index.html
      let indexHtml = path.join(tmpDir, 'index.html')
      if (!fs.existsSync(indexHtml)) {
        // 兼容 zip 内套了一层目录的情况
        const subdirs = (await fsp.readdir(tmpDir)).filter((n) => {
          try { return fs.statSync(path.join(tmpDir, n)).isDirectory() } catch { return false }
        })
        if (subdirs.length === 1) {
          const inner = path.join(tmpDir, subdirs[0])
          if (fs.existsSync(path.join(inner, 'index.html'))) {
            // 把内层提到外层
            const moved = path.join(root, `${version}.flat.${Date.now()}`)
            await fsp.rename(inner, moved)
            await rmrf(tmpDir)
            await fsp.rename(moved, tmpDir)
            indexHtml = path.join(tmpDir, 'index.html')
          }
        }
        if (!fs.existsSync(indexHtml)) {
          throw new Error('zip 内未找到 index.html')
        }
      }

      // 清理已存在的目标目录后重命名
      if (fs.existsSync(targetDir)) await rmrf(targetDir)
      await fsp.rename(tmpDir, targetDir)

      // 写 current.json
      writeCurrentBundle(version, String(version))

      // 删除 zip
      try { fs.unlinkSync(state.downloadedZipPath) } catch {}
      state.downloadedZipPath = null
      state.pendingVersion = null

      // 清理旧版本（保留最近 2 个）
      cleanupOldBundles(String(version)).catch(() => {})

      return { ok: true, dir: targetDir }
    } catch (e) {
      try { await rmrf(tmpDir) } catch {}
      throw e
    }
  })

  ipcMain.handle('yishijie-update:relaunch', async () => {
    setTimeout(() => {
      app.relaunch()
      app.exit(0)
    }, 200)
    return { ok: true }
  })
}

/**
 * 清理旧 bundle，仅保留 current + 最新一个旧版本
 */
async function cleanupOldBundles(currentVersion) {
  try {
    const root = getOtaRootDir()
    const entries = await fsp.readdir(root)
    const dirs = []
    for (const name of entries) {
      if (name === CURRENT_FILE) continue
      const full = path.join(root, name)
      try {
        const st = await fsp.stat(full)
        if (st.isDirectory()) dirs.push({ name, mtime: st.mtimeMs })
      } catch {}
    }
    dirs.sort((a, b) => b.mtime - a.mtime)

    // 跳过 current
    const keep = new Set([currentVersion])
    let kept = 0
    for (const d of dirs) {
      if (d.name === currentVersion) continue
      if (kept < 1) {
        keep.add(d.name)
        kept++
      } else {
        await rmrf(path.join(root, d.name))
      }
    }
  } catch (e) {
    console.warn('[OTA] 清理旧版本失败:', e?.message || e)
  }
}

/**
 * 主进程加载页面前调用：返回应当加载的 index.html 路径
 */
function resolveLoadIndexPath(fallbackPath) {
  const cur = readCurrentBundle()
  if (cur) {
    console.log(`[OTA] 加载 OTA bundle v${cur.version}: ${cur.indexPath}`)
    return cur.indexPath
  }
  return fallbackPath
}

module.exports = {
  registerOtaIpc,
  resolveLoadIndexPath,
  readCurrentBundle,
  NATIVE_VERSION
}