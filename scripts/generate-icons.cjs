/**
 * 生成 Windows 应用图标 (build/icon.ico) 与 Capacitor 图标源图 (resources/icon.png, resources/splash.png)
 *
 * 用法：node scripts/generate-icons.cjs
 *
 * 该脚本仅在打包时使用，不影响网页版构建。
 *
 * 关键点：NSIS 要求 ICO 内每帧不超过 256x256，且必须包含多种小尺寸（16/24/32/48/64/128/256），
 * 因此先用 sharp 把源图缩放到 7 个标准尺寸，再用 png-to-ico 合并。
 */
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const sharp = require('sharp')
const pngToIcoModule = require('png-to-ico')
const pngToIco = pngToIcoModule.default || pngToIcoModule

const ROOT = path.resolve(__dirname, '..')
const SRC_PNG = path.join(ROOT, 'public', 'pwa-icon-512.png')
const BUILD_DIR = path.join(ROOT, 'build')
const RESOURCES_DIR = path.join(ROOT, 'resources')

// NSIS 安装器与 Windows 任务栏需要的标准 ICO 帧尺寸
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256]

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
}

async function buildMultiSizeIco(srcPath, destPath) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yishijie-ico-'))
  try {
    // 用 sharp 把源图缩放到每个标准尺寸
    const tmpFiles = []
    for (const size of ICO_SIZES) {
      const tmpFile = path.join(tmpDir, `icon-${size}.png`)
      await sharp(srcPath)
        .resize(size, size, { fit: 'cover', kernel: sharp.kernel.lanczos3 })
        .png({ compressionLevel: 9 })
        .toFile(tmpFile)
      tmpFiles.push(tmpFile)
    }
    // 合并成多帧 ICO
    const buf = await pngToIco(tmpFiles)
    fs.writeFileSync(destPath, buf)
  } finally {
    // 清理临时目录
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true })
    } catch {}
  }
}

async function main() {
  if (!fs.existsSync(SRC_PNG)) {
    console.error(`[icons] 找不到源图: ${SRC_PNG}`)
    process.exit(1)
  }

  ensureDir(BUILD_DIR)
  ensureDir(RESOURCES_DIR)

  // 1) Windows ICO（多分辨率，16~256 七帧）
  const icoPath = path.join(BUILD_DIR, 'icon.ico')
  await buildMultiSizeIco(SRC_PNG, icoPath)
  console.log(`[icons] ✅ ${icoPath}`)

  // 2) 同时生成一份 256x256 PNG 给 Linux/Mac 备用
  const pngPath = path.join(BUILD_DIR, 'icon.png')
  await sharp(SRC_PNG)
    .resize(256, 256, { fit: 'cover' })
    .png({ compressionLevel: 9 })
    .toFile(pngPath)
  console.log(`[icons] ✅ ${pngPath}`)

  // 3) Capacitor 图标源图（1024x1024）
  const capIconPath = path.join(RESOURCES_DIR, 'icon.png')
  await sharp(SRC_PNG)
    .resize(1024, 1024, { fit: 'cover' })
    .png({ compressionLevel: 9 })
    .toFile(capIconPath)
  console.log(`[icons] ✅ ${capIconPath}`)

  // 4) Capacitor 启动页（建议 2732x2732，居中带主题背景色）
  const capSplashPath = path.join(RESOURCES_DIR, 'splash.png')
  // 创建一张 2732x2732 的深棕背景，把图标缩到 1024 居中
  const iconBuffer = await sharp(SRC_PNG)
    .resize(1024, 1024, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer()
  await sharp({
    create: {
      width: 2732,
      height: 2732,
      channels: 4,
      background: { r: 0x1a, g: 0x14, b: 0x10, alpha: 1 } // 与 manifest.json 的 background_color 一致
    }
  })
    .composite([{ input: iconBuffer, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile(capSplashPath)
  console.log(`[icons] ✅ ${capSplashPath}`)

  console.log('[icons] 全部生成完成')
}

main().catch((err) => {
  console.error('[icons] 生成失败:', err)
  process.exit(1)
})