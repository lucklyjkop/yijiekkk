/**
 * Capacitor Native HTTP Helper
 *
 * 用途：在 Capacitor APK 中绕过 WebView 的 CORS / 混合内容限制，使用原生 HTTP 客户端发起请求。
 *
 * 背景：
 *   - APK 启动时 WebView origin 是 `https://localhost`（androidScheme=https）
 *   - 直接 fetch NAI（image.novelai.net）会因 CORS 失败
 *   - 直接 fetch 本地 ComfyUI（http://...）会因 mixed content 失败
 *   - 全局启用 CapacitorHttp 会破坏 SSE 流式响应（聊天 AI 依赖流）
 *
 * 设计：
 *   - 仅用于「无需流式」的请求（NAI 生图、ComfyUI prompt/history/view、模型列表等）
 *   - 自动检测平台，非 APK 时退回普通 fetch（保持 PC 网页端一致行为）
 *   - 返回标准 Response 对象，调用侧无感知
 */

import { Capacitor, CapacitorHttp } from '@capacitor/core'

/**
 * 是否运行在 Capacitor 原生环境
 */
export function isCapacitorNative() {
  try {
    return Boolean(Capacitor?.isNativePlatform?.())
  } catch {
    return false
  }
}

/**
 * 是否为 APK / iOS 环境（兼容旧版判断）
 */
export function isCapacitorApp() {
  if (isCapacitorNative()) return true
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env?.BUILD_TARGET === 'capacitor') {
      return true
    }
  } catch {}
  return false
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize)
    binary += String.fromCharCode.apply(null, chunk)
  }
  return btoa(binary)
}

function base64ToUint8Array(base64) {
  const binary = atob(base64)
  const len = binary.length
  const bytes = new Uint8Array(len)
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

async function normalizeRequestBody(body) {
  if (body == null) return { data: undefined, hint: 'none' }

  if (typeof body === 'string') {
    return { data: body, hint: 'text' }
  }

  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    const obj = {}
    body.forEach((value, key) => { obj[key] = value })
    return { data: obj, hint: 'form' }
  }

  if (typeof Blob !== 'undefined' && body instanceof Blob) {
    const buffer = await body.arrayBuffer()
    return { data: arrayBufferToBase64(buffer), hint: 'binary' }
  }

  if (body instanceof ArrayBuffer || (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView(body))) {
    const buffer = body instanceof ArrayBuffer ? body : body.buffer
    return { data: arrayBufferToBase64(buffer), hint: 'binary' }
  }

  // 默认认为是 JSON
  return { data: body, hint: 'json' }
}

/**
 * 把 CapacitorHttp 响应包装成 Web Fetch Response
 */
function wrapAsResponse(httpResp, requestUrl, responseType) {
  const status = Number(httpResp?.status) || 0
  const headers = httpResp?.headers || {}
  const contentType = String(
    headers['content-type'] || headers['Content-Type'] || ''
  ).toLowerCase()

  let bodyData = httpResp?.data
  let blob

  if (responseType === 'blob') {
    if (typeof bodyData === 'string') {
      try {
        const bytes = base64ToUint8Array(bodyData)
        blob = new Blob([bytes], { type: contentType || 'application/octet-stream' })
      } catch {
        blob = new Blob([bodyData], { type: contentType || 'text/plain' })
      }
    } else if (bodyData instanceof Blob) {
      blob = bodyData
    } else if (bodyData instanceof ArrayBuffer) {
      blob = new Blob([bodyData], { type: contentType || 'application/octet-stream' })
    } else if (bodyData && typeof bodyData === 'object') {
      blob = new Blob([JSON.stringify(bodyData)], { type: contentType || 'application/json' })
    } else {
      blob = new Blob([], { type: contentType || 'application/octet-stream' })
    }
  } else if (typeof bodyData === 'string') {
    blob = new Blob([bodyData], { type: contentType || 'text/plain' })
  } else if (bodyData && typeof bodyData === 'object') {
    blob = new Blob([JSON.stringify(bodyData)], { type: 'application/json' })
  } else {
    blob = new Blob([bodyData == null ? '' : String(bodyData)], { type: contentType || 'text/plain' })
  }

  const headersObj = new Headers()
  Object.entries(headers).forEach(([k, v]) => {
    try { headersObj.set(k, String(v)) } catch {}
  })
  if (!headersObj.has('content-type') && contentType) {
    try { headersObj.set('content-type', contentType) } catch {}
  }

  const response = new Response(blob, {
    status,
    statusText: status >= 200 && status < 300 ? 'OK' : 'Error',
    headers: headersObj
  })

  try {
    Object.defineProperty(response, 'url', { value: requestUrl })
  } catch {}

  return response
}

/**
 * 原生 fetch：在 Capacitor 原生环境下使用 CapacitorHttp 绕过 CORS / 混合内容；
 * 其他环境退回标准 fetch。
 *
 * @param {string} url
 * @param {RequestInit & { responseType?: 'text'|'json'|'blob'|'arraybuffer' }} init
 * @returns {Promise<Response>}
 */
export async function nativeFetch(url, init = {}) {
  if (!isCapacitorNative() || !CapacitorHttp) {
    // PC 网页端 / Electron 端：保持原行为
    return fetch(url, init)
  }

  const method = String(init.method || 'GET').toUpperCase()
  const headers = {}
  if (init.headers) {
    if (typeof Headers !== 'undefined' && init.headers instanceof Headers) {
      init.headers.forEach((v, k) => { headers[k] = v })
    } else if (Array.isArray(init.headers)) {
      init.headers.forEach(([k, v]) => { headers[k] = v })
    } else if (typeof init.headers === 'object') {
      Object.assign(headers, init.headers)
    }
  }

  const { data, hint } = await normalizeRequestBody(init.body)
  if (hint === 'binary' && !headers['Content-Type'] && !headers['content-type']) {
    headers['Content-Type'] = 'application/octet-stream'
  }

  let responseType = init.responseType
  if (!responseType) {
    if (/(?:generate-image|\/view\?|\.png|\.jpg|\.jpeg|\.webp|\.zip|\/audio\/)/i.test(url)) {
      responseType = 'blob'
    }
  }

  const options = {
    url,
    method,
    headers,
    data,
    connectTimeout: 60000,
    readTimeout: 180000
  }

  if (responseType === 'blob' || responseType === 'arraybuffer') {
    options.responseType = 'blob'
    responseType = 'blob'
  } else if (responseType === 'text') {
    options.responseType = 'text'
  } else if (responseType === 'json') {
    options.responseType = 'json'
  }

  try {
    const httpResp = await CapacitorHttp.request(options)
    return wrapAsResponse(httpResp, url, responseType)
  } catch (e) {
    const err = new TypeError(`Network request failed: ${e?.message || e}`)
    err.cause = e
    throw err
  }
}

export default nativeFetch