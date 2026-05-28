
/**
 * 存档导出附加内容（Bundle）工具
 *
 * 用于在导出存档 JSON 时一并打包：预设/世界书/API预设/API/文生图设置/图库
 * 以及在导入时按 ID 合并回当前设备。
 *
 * 设计思路：
 * - "API（全部）" 与 "文生图设置" 拆分：前者只导出 providers 中的敏感字段
 *   （url/key/proxy 等），后者导出 storyImageConfig/storyVideoConfig 的非敏感字段
 *   （model、采样、模板等）。两个开关都可独立勾选，互不冲突。
 * - 合并策略：按 ID 合并 —— 同 ID 覆盖、新 ID 追加（IndexedDB put 天然 upsert）。
 * - 导入 imageGenSettings 时会先暂存当前敏感字段，避免被 stripSensitive 后的空值覆盖。
 */

import { db } from './db'

const BUNDLE_SENSITIVE_API_KEYS = ['url', 'key', 'apiKey', 'secretKey', 'proxyUrl', 'proxyPassword']

/**
 * 从 providers 中只挑出敏感字段
 */
function pickSensitiveProviders(config) {
  const providers = config && typeof config === 'object' ? config.providers : null
  if (!providers || typeof providers !== 'object') return { providers: {} }
  const result = { providers: {} }
  for (const [name, p] of Object.entries(providers)) {
    if (!p || typeof p !== 'object') continue
    const picked = {}
    for (const k of BUNDLE_SENSITIVE_API_KEYS) {
      if (p[k] !== undefined) picked[k] = p[k]
    }
    if (Object.keys(picked).length > 0) result.providers[name] = picked
  }
  return result
}

/**
 * 深拷贝 config，并将 providers 中所有敏感字段清空
 */
function stripSensitiveProviders(config) {
  if (!config || typeof config !== 'object') return null
  const cloned = JSON.parse(JSON.stringify(config))
  const providers = cloned.providers
  if (providers && typeof providers === 'object') {
    for (const p of Object.values(providers)) {
      if (!p || typeof p !== 'object') continue
      for (const k of BUNDLE_SENSITIVE_API_KEYS) {
        if (k in p) p[k] = ''
      }
    }
  }
  return cloned
}

/**
 * 将敏感字段从 sourceProviders 合并到 targetConfig.providers
 * 仅在 src[k] 非空时才覆盖
 */
function mergeProviderSensitive(targetConfig, sourceProviders) {
  if (!targetConfig || typeof targetConfig !== 'object') return
  if (!sourceProviders || typeof sourceProviders !== 'object') return
  if (!targetConfig.providers || typeof targetConfig.providers !== 'object') {
    targetConfig.providers = {}
  }
  for (const [name, src] of Object.entries(sourceProviders)) {
    if (!src || typeof src !== 'object') continue
    const dst = targetConfig.providers[name] && typeof targetConfig.providers[name] === 'object'
      ? targetConfig.providers[name]
      : {}
    for (const k of BUNDLE_SENSITIVE_API_KEYS) {
      if (src[k] !== undefined && src[k] !== '' && src[k] !== null) {
        dst[k] = src[k]
      }
    }
    targetConfig.providers[name] = dst
  }
}

/**
 * Blob → base64 字符串（去 data:xxx;base64, 前缀）
 */
function blobToBundleBase64(blob) {
  return new Promise((resolve, reject) => {
    try {
      const reader = new FileReader()
      reader.onload = () => {
        const dataUrl = String(reader.result || '')
        const idx = dataUrl.indexOf(',')
        resolve(idx >= 0 ? dataUrl.slice(idx + 1) : '')
      }
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    } catch (e) {
      reject(e)
    }
  })
}

/**
 * base64 → Blob
 */
function bundleBase64ToBlob(base64, mimeType) {
  try {
    const byteString = atob(String(base64 || ''))
    const buf = new Uint8Array(byteString.length)
    for (let i = 0; i < byteString.length; i++) buf[i] = byteString.charCodeAt(i)
    return new Blob([buf], { type: mimeType || 'application/octet-stream' })
  } catch (e) {
    console.error('[Bundle] base64 转 Blob 失败:', e)
    return null
  }
}

/**
 * 构建导出附加内容 Bundle
 * @param {Object} globalConfig - appStore.globalConfig.value 引用
 * @param {Object} options - 用户勾选项
 * @returns {Promise<Object|null>} bundle，全部未勾选返回 null
 */
export async function buildExportBundle(globalConfig, options = {}) {
  const flags = {
    presets: !!options.presets,
    worldBooks: !!options.worldBooks,
    apiPresets: !!options.apiPresets,
    apis: !!options.apis,
    imageGenSettings: !!options.imageGenSettings,
    gallery: !!options.gallery
  }

  if (!Object.values(flags).some(Boolean)) return null

  const bundle = { exportedFlags: flags }

  try {
    if (flags.presets) {
      const packs = (await db.getAllPresetPacks()) || []
      bundle.presets = JSON.parse(JSON.stringify(packs))
    }

    if (flags.worldBooks) {
      const packs = (await db.getAllWorldInfoPacks()) || []
      bundle.worldBooks = JSON.parse(JSON.stringify(packs))
    }

    if (flags.apiPresets) {
      bundle.apiPresets = JSON.parse(JSON.stringify(globalConfig.apiPresets || []))
    }

    if (flags.apis) {
      bundle.apis = {
        mainApi: JSON.parse(JSON.stringify(globalConfig.mainApi || {})),
        storyImage: pickSensitiveProviders(globalConfig.storyImageConfig),
        storyVideo: pickSensitiveProviders(globalConfig.storyVideoConfig)
      }
    }

    if (flags.imageGenSettings) {
      bundle.imageGenSettings = {
        storyImageConfig: stripSensitiveProviders(globalConfig.storyImageConfig),
        storyVideoConfig: stripSensitiveProviders(globalConfig.storyVideoConfig)
      }
    }

    if (flags.gallery) {
      const { imageDb } = await import('./imageDb')
      const { videoDb } = await import('./videoDb')

      const [rawImages, rawVideos] = await Promise.all([
        imageDb.getAllBlobs().catch(() => []),
        videoDb.getAllBlobs().catch(() => [])
      ])

      const transferImages = []
      for (const item of rawImages || []) {
        if (!item || !item.blob) continue
        try {
          const blobBase64 = await blobToBundleBase64(item.blob)
          transferImages.push({
            key: item.key,
            mimeType: item.mimeType || 'image/png',
            size: item.size || (item.blob && item.blob.size) || 0,
            createdAt: item.createdAt || Date.now(),
            blobBase64
          })
        } catch (e) {
          console.warn('[Bundle] 跳过无法序列化的图片:', item?.key, e)
        }
      }

      const transferVideos = []
      for (const item of rawVideos || []) {
        if (!item || !item.blob) continue
        try {
          const blobBase64 = await blobToBundleBase64(item.blob)
          transferVideos.push({
            key: item.key,
            mimeType: item.mimeType || 'video/mp4',
            size: item.size || (item.blob && item.blob.size) || 0,
            createdAt: item.createdAt || Date.now(),
            blobBase64
          })
        } catch (e) {
          console.warn('[Bundle] 跳过无法序列化的视频:', item?.key, e)
        }
      }

      bundle.gallery = { images: transferImages, videos: transferVideos }
    }
  } catch (e) {
    console.error('[Bundle] 构建导出 Bundle 失败:', e)
  }

  return bundle
}

/**
 * 把 Bundle 导入回当前设备
 * @param {Object} globalConfig - appStore.globalConfig.value 引用（会被原地修改）
 * @param {Object} bundle
 * @param {Object} helpers - { normalizeMainApiConfig, normalizeStoryImageConfig }
 * @returns {Promise<Object>} 统计信息
 */
export async function importExportBundle(globalConfig, bundle, helpers = {}) {
  const stats = {
    presets: 0,
    worldBooks: 0,
    apiPresets: 0,
    apis: false,
    imageGenSettings: false,
    images: 0,
    videos: 0,
    skipped: 0
  }

  if (!bundle || typeof bundle !== 'object') return stats

  // 1. 预设包
  if (Array.isArray(bundle.presets)) {
    for (const pack of bundle.presets) {
      if (!pack || typeof pack !== 'object' || !pack.id) {
        stats.skipped++
        continue
      }
      try {
        await db.savePresetPack(JSON.parse(JSON.stringify(pack)))
        stats.presets++
      } catch (e) {
        console.warn('[Bundle] 导入预设包失败:', pack.id, e)
        stats.skipped++
      }
    }
  }

  // 2. 世界书包
  if (Array.isArray(bundle.worldBooks)) {
    for (const pack of bundle.worldBooks) {
      if (!pack || typeof pack !== 'object' || !pack.id) {
        stats.skipped++
        continue
      }
      try {
        await db.saveWorldInfoPack(JSON.parse(JSON.stringify(pack)))
        stats.worldBooks++
      } catch (e) {
        console.warn('[Bundle] 导入世界书包失败:', pack.id, e)
        stats.skipped++
      }
    }
  }

  // 3. API 预设：按 ID 合并到 globalConfig.apiPresets
  if (Array.isArray(bundle.apiPresets)) {
    const currentList = Array.isArray(globalConfig.apiPresets)
      ? globalConfig.apiPresets
      : []
    const map = new Map()
    for (const item of currentList) {
      if (item && item.id) map.set(item.id, item)
    }
    for (const item of bundle.apiPresets) {
      if (!item || typeof item !== 'object' || !item.id) {
        stats.skipped++
        continue
      }
      map.set(item.id, JSON.parse(JSON.stringify(item)))
      stats.apiPresets++
    }
    globalConfig.apiPresets = Array.from(map.values())
  }

  // 4. imageGenSettings：先暂存当前敏感字段，写入设置后再合并回去
  //    这样即使 stripSensitive 后的空值也不会覆盖现有的真实 key
  if (bundle.imageGenSettings && typeof bundle.imageGenSettings === 'object') {
    const preservedImage = pickSensitiveProviders(globalConfig.storyImageConfig)
    const preservedVideo = pickSensitiveProviders(globalConfig.storyVideoConfig)

    const incomingImage = bundle.imageGenSettings.storyImageConfig
    if (incomingImage && typeof incomingImage === 'object') {
      const merged = { ...(globalConfig.storyImageConfig || {}), ...incomingImage }
      // providers 字段需要深合并（保留 incoming 的 model/host 等非敏感字段）
      if (incomingImage.providers && typeof incomingImage.providers === 'object') {
        const mergedProviders = { ...(globalConfig.storyImageConfig?.providers || {}) }
        for (const [name, p] of Object.entries(incomingImage.providers)) {
          if (!p || typeof p !== 'object') continue
          mergedProviders[name] = { ...(mergedProviders[name] || {}), ...p }
        }
        merged.providers = mergedProviders
      }
      globalConfig.storyImageConfig = helpers.normalizeStoryImageConfig
        ? helpers.normalizeStoryImageConfig(merged)
        : merged
    }

    const incomingVideo = bundle.imageGenSettings.storyVideoConfig
    if (incomingVideo && typeof incomingVideo === 'object') {
      const merged = { ...(globalConfig.storyVideoConfig || {}), ...incomingVideo }
      if (incomingVideo.providers && typeof incomingVideo.providers === 'object') {
        const mergedProviders = { ...(globalConfig.storyVideoConfig?.providers || {}) }
        for (const [name, p] of Object.entries(incomingVideo.providers)) {
          if (!p || typeof p !== 'object') continue
          mergedProviders[name] = { ...(mergedProviders[name] || {}), ...p }
        }
        merged.providers = mergedProviders
      }
      globalConfig.storyVideoConfig = merged
    }

    // 把暂存的敏感字段还原回去（避免被 stripSensitive 后的空字符串覆盖）
    mergeProviderSensitive(globalConfig.storyImageConfig, preservedImage.providers)
    mergeProviderSensitive(globalConfig.storyVideoConfig, preservedVideo.providers)

    stats.imageGenSettings = true
  }

  // 5. APIs：把敏感字段写回当前 mainApi/storyImageConfig/storyVideoConfig
  //    放在 imageGenSettings 之后处理，确保 bundle 中的最新 key 一定生效
  if (bundle.apis && typeof bundle.apis === 'object') {
    if (bundle.apis.mainApi && typeof bundle.apis.mainApi === 'object') {
      const current = globalConfig.mainApi || {}
      const incoming = bundle.apis.mainApi
      const mergedProviders = { ...(current.providers || {}) }
      if (incoming.providers && typeof incoming.providers === 'object') {
        for (const [name, p] of Object.entries(incoming.providers)) {
          if (!p || typeof p !== 'object') continue
          mergedProviders[name] = { ...(mergedProviders[name] || {}), ...p }
        }
      }
      const merged = { ...current, ...incoming, providers: mergedProviders }
      globalConfig.mainApi = helpers.normalizeMainApiConfig
        ? helpers.normalizeMainApiConfig(merged)
        : merged
      stats.apis = true
    }
    if (bundle.apis.storyImage?.providers) {
      mergeProviderSensitive(globalConfig.storyImageConfig, bundle.apis.storyImage.providers)
      stats.apis = true
    }
    if (bundle.apis.storyVideo?.providers) {
      mergeProviderSensitive(globalConfig.storyVideoConfig, bundle.apis.storyVideo.providers)
      stats.apis = true
    }
  }

  // 6. 图库：还原 Blob 写入 imageDb / videoDb
  if (bundle.gallery && typeof bundle.gallery === 'object') {
    const { imageDb } = await import('./imageDb')
    const { videoDb } = await import('./videoDb')

    if (Array.isArray(bundle.gallery.images)) {
      for (const item of bundle.gallery.images) {
        if (!item || !item.key || !item.blobBase64) {
          stats.skipped++
          continue
        }
        try {
          const blob = bundleBase64ToBlob(item.blobBase64, item.mimeType)
          if (!blob) {
            stats.skipped++
            continue
          }
          await imageDb.saveBlob(
            item.key,
            blob,
            item.mimeType || 'image/png',
            item.size || blob.size
          )
          stats.images++
        } catch (e) {
          console.warn('[Bundle] 导入图片失败:', item.key, e)
          stats.skipped++
        }
      }
    }

    if (Array.isArray(bundle.gallery.videos)) {
      for (const item of bundle.gallery.videos) {
        if (!item || !item.key || !item.blobBase64) {
          stats.skipped++
          continue
        }
        try {
          const blob = bundleBase64ToBlob(item.blobBase64, item.mimeType)
          if (!blob) {
            stats.skipped++
            continue
          }
          await videoDb.saveBlob(
            item.key,
            blob,
            item.mimeType || 'video/mp4',
            item.size || blob.size
          )
          stats.videos++
        } catch (e) {
          console.warn('[Bundle] 导入视频失败:', item.key, e)
          stats.skipped++
        }
      }
    }
  }

  return stats
}