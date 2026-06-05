import { isCapacitorApp, isElectron } from './native-shell'

const DEFAULT_MIME_TYPE = 'application/octet-stream'

function sanitizeFileName(fileName) {
  const text = String(fileName || 'export.dat')
    .replace(/[\\/:*?"<>|]/g, '_')
    .trim()
  return text || 'export.dat'
}

function inferMimeType(fileName, fallback = DEFAULT_MIME_TYPE) {
  const lower = String(fileName || '').toLowerCase()
  if (lower.endsWith('.json')) return 'application/json;charset=utf-8'
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.svg')) return 'image/svg+xml;charset=utf-8'
  if (lower.endsWith('.txt')) return 'text/plain;charset=utf-8'
  return fallback || DEFAULT_MIME_TYPE
}

function downloadBlobInBrowser(blob, fileName) {
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(objectUrl)
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(reader.error || new Error('读取导出内容失败'))
    reader.readAsDataURL(blob)
  })
}

function stripDataUrlPrefix(dataUrl) {
  const text = String(dataUrl || '')
  const commaIndex = text.indexOf(',')
  return commaIndex >= 0 ? text.slice(commaIndex + 1) : text
}

async function tryExportWithElectron(blob, fileName, mimeType) {
  const bridge = typeof window !== 'undefined' ? window.yishijieNative : null
  if (!bridge?.exportFile || !isElectron()) return false

  const dataUrl = await blobToDataUrl(blob)
  const result = await bridge.exportFile({
    fileName,
    mimeType,
    base64Content: stripDataUrlPrefix(dataUrl)
  })

  if (result?.success) return true
  if (result?.canceled) return true
  throw new Error(result?.message || '保存导出文件失败')
}

async function tryExportWithCapacitor(blob, fileName, mimeType, title) {
  const cap = typeof window !== 'undefined' ? window.Capacitor : null
  const plugin = cap?.Plugins?.YishiJieFileExport
  if (!plugin?.shareFile || !isCapacitorApp()) return false

  const dataUrl = await blobToDataUrl(blob)
  const result = await plugin.shareFile({
    fileName,
    mimeType,
    title: title || '分享导出文件',
    base64Content: stripDataUrlPrefix(dataUrl)
  })

  if (result?.success) return true
  throw new Error(result?.message || '分享导出文件失败')
}

export async function exportFile(blob, fileName, options = {}) {
  if (!(blob instanceof Blob)) {
    throw new Error('导出内容必须是 Blob')
  }

  const safeFileName = sanitizeFileName(fileName)
  const mimeType = options.mimeType || blob.type || inferMimeType(safeFileName)
  const title = options.title || `分享 ${safeFileName}`

  if (await tryExportWithCapacitor(blob, safeFileName, mimeType, title)) return
  if (await tryExportWithElectron(blob, safeFileName, mimeType)) return

  downloadBlobInBrowser(blob, safeFileName)
}

export function createJsonExportBlob(data) {
  return new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8'
  })
}
