import { detectComfyWorkflowPayload, summarizeComfyWorkflow } from './comfyui-workflow'

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
const CUSTOM_COMFY_WORKFLOW_TEXT_KEY = 'yishijie-comfyui-workflow'
const COMFY_PROMPT_TEXT_KEY = 'prompt'
const COMFY_WORKFLOW_TEXT_KEY = 'workflow'
const EXPORT_WIDTH = 1280
const EXPORT_HEIGHT = 720

const textEncoder = new TextEncoder()
const textDecoder = new TextDecoder()

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let index = 0; index < 256; index += 1) {
    let crc = index
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc & 1) === 1 ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1)
    }
    table[index] = crc >>> 0
  }
  return table
})()

function safeTrim(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  const text = String(value).trim()
  return text || fallback
}

function cloneSerializable(value, fallback = null) {
  if (value === undefined) return fallback
  try {
    return JSON.parse(JSON.stringify(value))
  } catch (error) {
    console.warn('克隆 ComfyUI PNG 数据失败，将回退到原值:', error)
    return fallback ?? value
  }
}

function bytesToLatin1String(bytes) {
  let result = ''
  const chunkSize = 0x8000
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    result += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize))
  }
  return result
}

function utf8BytesToString(bytes) {
  try {
    return textDecoder.decode(bytes)
  } catch {
    return bytesToLatin1String(bytes)
  }
}

function utf8ToBase64(text) {
  const bytes = textEncoder.encode(String(text ?? ''))
  return btoa(bytesToLatin1String(bytes))
}

function base64ToUtf8(base64Text) {
  const binary = atob(String(base64Text ?? ''))
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return textDecoder.decode(bytes)
}

function readUint32(bytes, offset) {
  return (
    ((bytes[offset] << 24) >>> 0) +
    ((bytes[offset + 1] << 16) >>> 0) +
    ((bytes[offset + 2] << 8) >>> 0) +
    (bytes[offset + 3] >>> 0)
  ) >>> 0
}

function writeUint32(bytes, offset, value) {
  bytes[offset] = (value >>> 24) & 0xff
  bytes[offset + 1] = (value >>> 16) & 0xff
  bytes[offset + 2] = (value >>> 8) & 0xff
  bytes[offset + 3] = value & 0xff
}

function crc32(bytes) {
  let crc = 0xffffffff
  for (let index = 0; index < bytes.length; index += 1) {
    crc = CRC32_TABLE[(crc ^ bytes[index]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function concatUint8Arrays(...arrays) {
  const totalLength = arrays.reduce((sum, item) => sum + item.length, 0)
  const merged = new Uint8Array(totalLength)
  let offset = 0
  arrays.forEach((item) => {
    merged.set(item, offset)
    offset += item.length
  })
  return merged
}

function isPngBytes(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < PNG_SIGNATURE.length) return false
  for (let index = 0; index < PNG_SIGNATURE.length; index += 1) {
    if (bytes[index] !== PNG_SIGNATURE[index]) {
      return false
    }
  }
  return true
}

function createPngChunk(type, dataBytes) {
  const typeBytes = textEncoder.encode(type)
  const chunk = new Uint8Array(12 + dataBytes.length)
  writeUint32(chunk, 0, dataBytes.length)
  chunk.set(typeBytes, 4)
  chunk.set(dataBytes, 8)
  writeUint32(chunk, 8 + dataBytes.length, crc32(concatUint8Arrays(typeBytes, dataBytes)))
  return chunk
}

function createTextChunk(keyword, text) {
  const keywordBytes = textEncoder.encode(keyword)
  const textBytes = textEncoder.encode(text)
  const dataBytes = new Uint8Array(keywordBytes.length + 1 + textBytes.length)
  dataBytes.set(keywordBytes, 0)
  dataBytes[keywordBytes.length] = 0
  dataBytes.set(textBytes, keywordBytes.length + 1)
  return createPngChunk('tEXt', dataBytes)
}

function insertChunkBeforeIend(pngBytes, chunkBytes) {
  if (!isPngBytes(pngBytes)) {
    throw new Error('无效的 PNG 文件头。')
  }

  let offset = PNG_SIGNATURE.length
  while (offset + 12 <= pngBytes.length) {
    const dataLength = readUint32(pngBytes, offset)
    const type = bytesToLatin1String(pngBytes.subarray(offset + 4, offset + 8))
    const nextOffset = offset + 12 + dataLength

    if (nextOffset > pngBytes.length) {
      throw new Error('PNG 数据不完整。')
    }

    if (type === 'IEND') {
      return concatUint8Arrays(
        pngBytes.subarray(0, offset),
        chunkBytes,
        pngBytes.subarray(offset)
      )
    }

    offset = nextOffset
  }

  throw new Error('PNG 中缺少 IEND 结束块。')
}

async function readInputBytes(input) {
  if (input instanceof Uint8Array) return input
  if (input instanceof ArrayBuffer) return new Uint8Array(input)
  if (input && typeof input.arrayBuffer === 'function') {
    return new Uint8Array(await input.arrayBuffer())
  }
  throw new Error('不支持的 PNG 输入类型。')
}

async function canvasToPngBlob(canvas) {
  return await new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob)
        return
      }
      reject(new Error('导出工作流 PNG 失败'))
    }, 'image/png')
  })
}

async function renderPosterBlob(workflowPayload = {}, options = {}) {
  const canvas = document.createElement('canvas')
  // Export without outer padding
  canvas.width = 1120
  canvas.height = 410
  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('无法创建 PNG 画布上下文')
  }

  // Shift drawing area since we shrunk the canvas
  context.translate(-80, -200)

  const detected = detectComfyWorkflowPayload(workflowPayload)
  const summary = summarizeComfyWorkflow(workflowPayload)
  const title = safeTrim(options.title, 'ComfyUI 工作流')

  const bgGradient = context.createLinearGradient(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT)
  bgGradient.addColorStop(0, '#121726')
  bgGradient.addColorStop(0.5, '#1a2340')
  bgGradient.addColorStop(1, '#5f4b8b')
  
  context.save()
  context.beginPath()
  context.rect(80, 200, 1120, 410)
  context.clip()

  context.fillStyle = bgGradient
  context.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT)

  context.fillStyle = 'rgba(255,255,255,0.08)'
  for (let index = 0; index < 14; index += 1) {
    context.beginPath()
    context.arc(
      80 + (index * 93) % EXPORT_WIDTH,
      90 + (index * 67) % EXPORT_HEIGHT,
      26 + (index % 4) * 12,
      0,
      Math.PI * 2
    )
    context.fill()
  }

  context.fillStyle = 'rgba(10, 14, 28, 0.42)'
  context.fillRect(80, 200, 1120, 410)
  
  context.restore()

  context.strokeStyle = 'rgba(255,255,255,0.16)'
  context.lineWidth = 2
  context.strokeRect(80, 200, 1120, 410)

  // Title and source are now drawn inside the card
  context.fillStyle = '#f8ecd0'
  context.font = '700 32px "Microsoft YaHei", sans-serif'
  context.fillText(title, 120, 250)

  context.fillStyle = '#ffffff'
  context.font = '600 24px "Microsoft YaHei", sans-serif'
  context.fillText(`格式：${summary.formatLabel}`, 120, 310)
  context.fillText(`节点数：${summary.nodeCount}`, 120, 350)
  context.fillText(`采样节点：${summary.samplerCount}`, 120, 390)

  context.fillStyle = 'rgba(255,255,255,0.72)'
  context.font = '400 20px "Microsoft YaHei", sans-serif'
  context.fillText(`可执行 API Prompt：${detected.apiPrompt ? '是' : '否'}`, 120, 440)
  context.fillText(`可视化工作流：${detected.workflow ? '是' : '否'}`, 120, 480)

  context.fillStyle = '#f6d995'
  context.font = '600 24px "Microsoft YaHei", sans-serif'
  context.fillText('主要节点', 650, 250)

  context.fillStyle = 'rgba(255,255,255,0.84)'
  context.font = '400 20px "Microsoft YaHei", sans-serif'
  const classLines = summary.topClassTypes.length
    ? summary.topClassTypes.map(([classType, count]) => `${classType} ×${count}`)
    : ['未解析到节点摘要']

  classLines.slice(0, 8).forEach((line, index) => {
    context.fillText(`• ${line}`, 650, 290 + index * 38)
  })

  context.fillStyle = 'rgba(255,255,255,0.62)'
  context.font = '400 16px "Microsoft YaHei", sans-serif'
  context.fillText('该 PNG 内嵌 ComfyUI 工作流元数据，可在本项目中重新导入恢复。', 120, 580)

  return await canvasToPngBlob(canvas)
}

function parseEmbeddedJson(text, label = '工作流元数据') {
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error(`${label} 解析失败: ${error.message}`)
  }
}

function parseTextChunks(pngBytes) {
  const chunks = new Map()
  let offset = PNG_SIGNATURE.length

  while (offset + 12 <= pngBytes.length) {
    const dataLength = readUint32(pngBytes, offset)
    const type = bytesToLatin1String(pngBytes.subarray(offset + 4, offset + 8))
    const dataStart = offset + 8
    const dataEnd = dataStart + dataLength
    const nextOffset = dataEnd + 4

    if (nextOffset > pngBytes.length) {
      throw new Error('PNG 数据块结构损坏。')
    }

    if (type === 'tEXt') {
      const chunkData = pngBytes.subarray(dataStart, dataEnd)
      const separatorIndex = chunkData.indexOf(0)
      if (separatorIndex > 0) {
        const keyword = bytesToLatin1String(chunkData.subarray(0, separatorIndex))
        const text = utf8BytesToString(chunkData.subarray(separatorIndex + 1))
        chunks.set(keyword, text)
      }
    }

    if (type === 'IEND') {
      break
    }

    offset = nextOffset
  }

  return chunks
}

export async function extractComfyWorkflowFromPng(input) {
  const pngBytes = await readInputBytes(input)
  if (!isPngBytes(pngBytes)) {
    throw new Error('文件不是有效的 PNG 格式。')
  }

  const textChunks = parseTextChunks(pngBytes)

  if (textChunks.has(CUSTOM_COMFY_WORKFLOW_TEXT_KEY)) {
    const encodedText = textChunks.get(CUSTOM_COMFY_WORKFLOW_TEXT_KEY)
    const payload = parseEmbeddedJson(base64ToUtf8(encodedText), 'PNG 自定义工作流元数据')
    const detected = detectComfyWorkflowPayload(payload)
    return {
      workflow: detected.workflow || null,
      prompt: detected.apiPrompt || null,
      meta: cloneSerializable(payload?.meta, {})
    }
  }

  const promptText = textChunks.get(COMFY_PROMPT_TEXT_KEY)
  const workflowText = textChunks.get(COMFY_WORKFLOW_TEXT_KEY)

  if (!promptText && !workflowText) {
    throw new Error('未在 PNG 中找到可恢复的 ComfyUI 工作流元数据。')
  }

  const payload = {}
  if (workflowText) {
    payload.workflow = parseEmbeddedJson(workflowText, 'PNG workflow 元数据')
  }
  if (promptText) {
    payload.prompt = parseEmbeddedJson(promptText, 'PNG prompt 元数据')
  }

  const detected = detectComfyWorkflowPayload(payload)
  return {
    workflow: detected.workflow || null,
    prompt: detected.apiPrompt || null,
    meta: {}
  }
}

export async function createComfyWorkflowDataPngBlob(workflowPayload, options = {}) {
  const detected = detectComfyWorkflowPayload(workflowPayload)
  const meta = cloneSerializable(workflowPayload?.meta, {})
  const payload = {
    workflow: detected.workflow || null,
    prompt: detected.apiPrompt || null,
    meta: {
      ...meta,
      exportedAt: Date.now(),
      source: safeTrim(options.source, meta?.source || 'png_export')
    }
  }

  const posterBlob = await renderPosterBlob(payload, {
    title: options.title || safeTrim(meta?.fileName, 'ComfyUI 工作流'),
    sourceLabel: options.sourceLabel || safeTrim(meta?.source, 'PNG 导出')
  })
  const posterBytes = new Uint8Array(await posterBlob.arrayBuffer())

  const chunkBytesList = [
    createTextChunk(
      CUSTOM_COMFY_WORKFLOW_TEXT_KEY,
      utf8ToBase64(JSON.stringify(payload))
    )
  ]

  if (payload.prompt) {
    chunkBytesList.push(createTextChunk(COMFY_PROMPT_TEXT_KEY, JSON.stringify(payload.prompt)))
  }

  if (payload.workflow) {
    chunkBytesList.push(createTextChunk(COMFY_WORKFLOW_TEXT_KEY, JSON.stringify(payload.workflow)))
  }

  const mergedBytes = chunkBytesList.reduce(
    (currentBytes, chunkBytes) => insertChunkBeforeIend(currentBytes, chunkBytes),
    posterBytes
  )

  return new Blob([mergedBytes], { type: 'image/png' })
}