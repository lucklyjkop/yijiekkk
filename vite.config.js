import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

function ensureTrailingSlash(path) {
  if (!path) return '/'
  return path.endsWith('/') ? path : `${path}/`
}

/**
 * 当前构建目标。来自环境变量 BUILD_TARGET：
 *   - 'web'       : 网页版（默认，与原行为一致，不影响 Vercel/CF/GitHub Pages 部署）
 *   - 'electron'  : Electron 桌面端（file:// 协议加载，需相对路径）
 *   - 'capacitor' : Capacitor Android（file:// 协议加载，需相对路径）
 */
const BUILD_TARGET = process.env.BUILD_TARGET || 'web'
const IS_NATIVE = BUILD_TARGET === 'electron' || BUILD_TARGET === 'capacitor'

function resolveBase() {
  // 原生壳（Electron/Capacitor）必须用相对路径，因为是 file:// 加载
  if (IS_NATIVE) {
    return './'
  }

  const explicitBase = process.env.VITE_BASE_PATH || process.env.BASE_PATH
  if (explicitBase) {
    return ensureTrailingSlash(explicitBase)
  }

  const isVercel = Boolean(process.env.VERCEL)
  const isCloudflarePages = Boolean(process.env.CF_PAGES)
  const isGitHubPages =
    process.env.GITHUB_ACTIONS === 'true' || process.env.GITHUB_PAGES === 'true'
  const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1]

  if (isVercel || isCloudflarePages) {
    return '/'
  }

  if (isGitHubPages && repoName) {
    return `/${repoName}/`
  }

  return '/'
}

function resolveOutDir() {
  // 网页版输出 dist/（保持原行为，Vercel 等仍使用 dist）
  // Electron 输出 dist-electron/，Capacitor 输出 dist-capacitor/
  // 三者物理隔离，互不影响
  if (BUILD_TARGET === 'electron') return 'dist-electron'
  if (BUILD_TARGET === 'capacitor') return 'dist-capacitor'
  return 'dist'
}

export default defineConfig({
  base: resolveBase(),
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  // 通过 define 把 BUILD_TARGET 注入到客户端代码（import.meta.env.BUILD_TARGET）
  define: {
    'import.meta.env.BUILD_TARGET': JSON.stringify(BUILD_TARGET),
    'import.meta.env.IS_NATIVE': JSON.stringify(IS_NATIVE)
  },
  build: {
    outDir: resolveOutDir()
  }
})
