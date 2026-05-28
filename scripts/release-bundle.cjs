#!/usr/bin/env node
/**
 * 异界转生录 — OTA 发版脚本
 *
 * 用法：
 *   node scripts/release-bundle.cjs --platform=electron --version=4.3.1 --min-native=4.3.0
 *   node scripts/release-bundle.cjs --platform=capacitor --version=4.3.1 --min-native=4.3.0
 *   node scripts/release-bundle.cjs --platform=both --version=4.3.1 [--changelog="修复 ABC ..."]
 *
 * 行为：
 *   1. 调用对应构建（vite build:electron / build:capacitor）
 *   2. 把构建产物（dist-electron / dist-capacitor）打成 zip
 *   3. 计算 SHA256，复制到 yishijie-api/releases/<platform>/<version>.zip
 *   4. 更新 yishijie-api/releases/manifest.json
 *
 * 参数：
 *   --platform        electron | capacitor | both
 *   --version         新的 bundle 版本号（如 4.3.1）
 *   --latest-native   可选，最新原生壳版本号（如 4.3.2）
 *   --min-native      可选，最低需要的原生壳版本（用户原生壳 < 此版本将被引导整包升级）
 *   --changelog       可选，本次更新日志
 *   --forced          可选，是否强制更新
 *   --skip-build      可选，跳过构建（直接用现有 dist）
 *
 * 产物（按平台）：
 *   yishijie-api/releases/
 *     electron/4.3.1.zip
 *     electron/4.3.1.sha256
 *     capacitor/4.3.1.zip
 *     capacitor/4.3.1.sha256
 *     manifest.json
 */

const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const { execSync } = require('node:child_process')

const PROJECT_ROOT = path.resolve(__dirname, '..')
const RELEASE_ROOT = path.join(PROJECT_ROOT, 'yishijie-api', 'releases')

// ===================== 参数解析 =====================
function parseArgs() {
  const args = {
    platform: 'both',
    version: '',
    latestNative: '',
    minNative: '',
    changelog: '',
    forced: false,
    skipBuild: false,
    nativeDownloadUrl: ''
  }
  for (const argv of process.argv.slice(2)) {
    if (argv.startsWith('--platform=')) args.platform = argv.split('=')[1]
    else if (argv.startsWith('--version=')) args.version = argv.split('=')[1]
    else if (argv.startsWith('--latest-native=')) args.latestNative = argv.split('=')[1]
    else if (argv.startsWith('--min-native=')) args.minNative = argv.split('=')[1]
    else if (argv.startsWith('--changelog=')) args.changelog = argv.split('=').slice(1).join('=')
    else if (argv === '--forced') args.forced = true
    else if (argv === '--skip-build') args.skipBuild = true
    else if (argv.startsWith('--native-download=')) args.nativeDownloadUrl = argv.split('=').slice(1).join('=')
  }
  if (!args.version) {
    console.error('错误：缺少 --version 参数')
    process.exit(1)
  }
  if (!['electron', 'capacitor', 'both'].includes(args.platform)) {
    console.error('错误：--platform 必须是 electron | capacitor | both')
    process.exit(1)
  }
  return args
}

// ===================== 工具 =====================
function ensureDir(p) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true })
}

function sha256OfFile(filePath) {
  const hash = crypto.createHash('sha256')
  const data = fs.readFileSync(filePath)
  hash.update(data)
  return hash.digest('hex')
}

function fileSize(p) {
  return fs.statSync(p).size
}

/**
 * 用 jszip 把目录 → zip 文件
 */
async function zipDirectory(srcDir, zipPath) {
  let JSZip
  try {
    JSZip = require('jszip')
  } catch (e) {
    console.error('错误：未安装 jszip，请先 npm install jszip')
    process.exit(1)
  }

  const zip = new JSZip()

  function addToZip(folder, baseDir) {
    const items = fs.readdirSync(folder)
    for (const name of items) {
      const full = path.join(folder, name)
      const rel = path.relative(baseDir, full).split(path.sep).join('/')
      const st = fs.statSync(full)
      if (st.isDirectory()) {
        addToZip(full, baseDir)
      } else {
        const data = fs.readFileSync(full)
        zip.file(rel, data, { date: st.mtime })
      }
    }
  }

  addToZip(srcDir, srcDir)

  const buf = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 }
  })
  fs.writeFileSync(zipPath, buf)
}

/**
 * 调用 npm 构建
 */
function runBuild(platform) {
  const script = platform === 'electron' ? 'build:electron' : 'build:capacitor'
  console.log(`> 执行 npm run ${script}`)
  execSync(`npm run ${script}`, { cwd: PROJECT_ROOT, stdio: 'inherit' })
}

function getDistDir(platform) {
  return platform === 'electron'
    ? path.join(PROJECT_ROOT, 'dist-electron')
    : path.join(PROJECT_ROOT, 'dist-capacitor')
}

/**
 * 读取现有 manifest，没有则用模板
 */
function loadManifest() {
  const file = path.join(RELEASE_ROOT, 'manifest.json')
  if (fs.existsSync(file)) {
    try {
      return JSON.parse(fs.readFileSync(file, 'utf8'))
    } catch (e) {
      console.warn('警告：现有 manifest.json 解析失败，将重新生成')
    }
  }
  return {
    schemaVersion: 1,
    updatedAt: 0,
    electron: {
      latestNativeVersion: '4.3.0',
      latestBundleVersion: '4.3.0',
      minNativeVersion: '4.3.0',
      patchUrl: '',
      patchChecksum: '',
      patchSize: 0,
      nativeDownloadUrl: '',
      changelog: '',
      forced: false
    },
    capacitor: {
      latestNativeVersion: '4.3.0',
      latestBundleVersion: '4.3.0',
      minNativeVersion: '4.3.0',
      patchUrl: '',
      patchChecksum: '',
      patchSize: 0,
      nativeDownloadUrl: '',
      changelog: '',
      forced: false
    }
  }
}

function saveManifest(manifest) {
  const file = path.join(RELEASE_ROOT, 'manifest.json')
  manifest.updatedAt = Date.now()
  fs.writeFileSync(file, JSON.stringify(manifest, null, 2), 'utf8')
}

// ===================== 主流程 =====================
async function processOnePlatform(platform, args, manifest) {
  console.log('\n========================================')
  console.log(`>> 处理平台: ${platform}`)
  console.log('========================================')

  if (!args.skipBuild) {
    runBuild(platform)
  } else {
    console.log('> 跳过构建（使用现有 dist 产物）')
  }

  const distDir = getDistDir(platform)
  if (!fs.existsSync(distDir)) {
    throw new Error(`构建产物目录不存在: ${distDir}`)
  }

  const platformReleaseDir = path.join(RELEASE_ROOT, platform)
  ensureDir(platformReleaseDir)

  const zipName = `${args.version}.zip`
  const zipPath = path.join(platformReleaseDir, zipName)

  console.log(`> 打包 ${distDir} → ${zipPath}`)
  await zipDirectory(distDir, zipPath)

  const checksum = sha256OfFile(zipPath)
  const size = fileSize(zipPath)
  fs.writeFileSync(`${zipPath}.sha256`, checksum, 'utf8')

  console.log(`  ✓ SHA256: ${checksum}`)
  console.log(`  ✓ 大小:   ${(size / 1024 / 1024).toFixed(2)} MB`)

  // 更新 manifest 中对应平台
  const baseUrl = `https://api.yijzsl.online/releases/${platform}/${zipName}`
  const patchUrl = `${baseUrl}?v=${encodeURIComponent(args.version)}&sha=${checksum.slice(0, 16)}`
  manifest[platform] = {
    ...(manifest[platform] || {}),
    latestNativeVersion: args.latestNative || manifest[platform]?.latestNativeVersion || args.version,
    latestBundleVersion: args.version,
    minNativeVersion: args.minNative || manifest[platform]?.minNativeVersion || args.version,
    patchUrl,
    patchChecksum: checksum,
    patchSize: size,
    nativeDownloadUrl: args.nativeDownloadUrl || manifest[platform]?.nativeDownloadUrl || '',
    changelog: args.changelog || manifest[platform]?.changelog || '',
    forced: args.forced || false,
    publishedAt: new Date().toISOString()
  }
}

async function main() {
  const args = parseArgs()

  ensureDir(RELEASE_ROOT)
  const manifest = loadManifest()

  const platforms = args.platform === 'both'
    ? ['electron', 'capacitor']
    : [args.platform]

  for (const p of platforms) {
    await processOnePlatform(p, args, manifest)
  }

  saveManifest(manifest)
  console.log('\n========================================')
  console.log('  发版完成 ✓')
  console.log('========================================')
  console.log(`  manifest: ${path.join(RELEASE_ROOT, 'manifest.json')}`)
  console.log(`  下一步: 上传 yishijie-api/releases/ 目录到服务器，重启 API 服务`)
}

main().catch((e) => {
  console.error('\n[FATAL] 发版失败:', e?.message || e)
  process.exit(1)
})