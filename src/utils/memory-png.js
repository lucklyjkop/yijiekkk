const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
const MEMORY_PNG_TEXT_KEY = 'yishijie-memory-runtime-pack'
const EXPORT_WIDTH = 1280
const EXPORT_HEIGHT = 720
const DEFAULT_ACCENT = '#d4a853'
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

function clampText(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  const text = String(value).trim()
  return text || fallback
}

function numberOrZero(value) {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : 0
}

function bytesToAsciiString(bytes) {
  let result = ''
  const chunkSize = 0x8000
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const chunk = bytes.subarray(offset, offset + chunkSize)
    result += String.fromCharCode(...chunk)
  }
  return result
}

function utf8ToBase64(text) {
  const bytes = textEncoder.encode(String(text ?? ''))
  return btoa(bytesToAsciiString(bytes))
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
  const crcInput = concatUint8Arrays(typeBytes, dataBytes)
  writeUint32(chunk, 8 + dataBytes.length, crc32(crcInput))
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
    const type = bytesToAsciiString(pngBytes.subarray(offset + 4, offset + 8))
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

function drawRoundedRectPath(context, x, y, width, height, radius) {
  const safeRadius = Math.min(radius, width / 2, height / 2)
  context.beginPath()
  context.moveTo(x + safeRadius, y)
  context.arcTo(x + width, y, x + width, y + height, safeRadius)
  context.arcTo(x + width, y + height, x, y + height, safeRadius)
  context.arcTo(x, y + height, x, y, safeRadius)
  context.arcTo(x, y, x + width, y, safeRadius)
  context.closePath()
}

function fillRoundedRect(context, x, y, width, height, radius, fillStyle) {
  context.save()
  drawRoundedRectPath(context, x, y, width, height, radius)
  context.fillStyle = fillStyle
  context.fill()
  context.restore()
}

function strokeRoundedRect(context, x, y, width, height, radius, strokeStyle, lineWidth = 1) {
  context.save()
  drawRoundedRectPath(context, x, y, width, height, radius)
  context.strokeStyle = strokeStyle
  context.lineWidth = lineWidth
  context.stroke()
  context.restore()
}

function createLinearGradient(context, width, height, accent) {
  const gradient = context.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, '#141822')
  gradient.addColorStop(0.46, '#232131')
  gradient.addColorStop(1, accent)
  return gradient
}

function createOverlayGradient(context, width, height) {
  const gradient = context.createLinearGradient(0, 0, 0, height)
  gradient.addColorStop(0, 'rgba(10, 12, 18, 0.18)')
  gradient.addColorStop(0.55, 'rgba(10, 12, 18, 0.38)')
  gradient.addColorStop(1, 'rgba(10, 12, 18, 0.84)')
  return gradient
}

function splitTextIntoLines(context, text, maxWidth, maxLines = 4) {
  const normalized = clampText(text, '').replace(/\s+/g, ' ').trim()
  if (!normalized) return []

  const chars = Array.from(normalized)
  const lines = []
  let currentLine = ''

  chars.forEach((char) => {
    const nextLine = currentLine + char
    if (context.measureText(nextLine).width <= maxWidth || !currentLine) {
      currentLine = nextLine
      return
    }

    lines.push(currentLine)
    currentLine = char
  })

  if (currentLine) {
    lines.push(currentLine)
  }

  if (lines.length <= maxLines) return lines

  const truncated = lines.slice(0, maxLines)
  let lastLine = truncated[maxLines - 1]
  while (lastLine.length > 1 && context.measureText(`${lastLine}…`).width > maxWidth) {
    lastLine = lastLine.slice(0, -1)
  }
  truncated[maxLines - 1] = `${lastLine}…`
  return truncated
}

function formatDateTime(value) {
  const timestamp = Number(value)
  if (!Number.isFinite(timestamp) || timestamp <= 0) return '未记录'
  return new Date(timestamp).toLocaleString('zh-CN', { hour12: false })
}

function collectSummaryItems(memoryPack = {}) {
  const runtime = memoryPack?.runtime && typeof memoryPack.runtime === 'object' ? memoryPack.runtime : {}
  const memoryRuntime = runtime.memoryRuntime && typeof runtime.memoryRuntime === 'object'
    ? runtime.memoryRuntime
    : {}

  const sceneCount = memoryRuntime.sceneAnchor ? 1 : 0
  const threadCount = numberOrZero(memoryRuntime.activeThreads?.length)
  const stateCount = numberOrZero(memoryRuntime.stateSlots?.length)
  const relationCount = numberOrZero(memoryRuntime.relationEdges?.length)
  const eventCount = numberOrZero(memoryRuntime.eventCards?.length)
  const entityCount = numberOrZero(memoryRuntime.entityCards?.length)
  const archiveCount = numberOrZero(memoryRuntime.archiveCards?.length)
  const vectorCount = numberOrZero(runtime.vectorMemory?.length)
  const summaryCount = numberOrZero(memoryRuntime.summarySaveHistory?.length)
  const logCount = numberOrZero(memoryRuntime.writeDebugLogs?.length)
    + numberOrZero(memoryRuntime.retrieveDebugLogs?.length)
    + numberOrZero(memoryRuntime.compileDebugLogs?.length)

  return [
    { label: '场景', value: String(sceneCount) },
    { label: '线程', value: String(threadCount) },
    { label: '状态', value: String(stateCount) },
    { label: '关系', value: String(relationCount) },
    { label: '事件', value: String(eventCount) },
    { label: '实体', value: String(entityCount) },
    { label: '归档', value: String(archiveCount) },
    { label: '向量', value: String(vectorCount) },
    { label: '摘要', value: String(summaryCount) },
    { label: '日志', value: String(logCount) }
  ]
}

function canvasToPngBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('生成 PNG 文件失败。'))
        return
      }
      resolve(blob)
    }, 'image/png')
  })
}

async function renderPosterBlob(memoryPack = {}) {
  const contentW = 1132
  const contentH = 572
  const canvas = document.createElement('canvas')
  canvas.width = contentW
  canvas.height = contentH
  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('浏览器当前无法创建导出画布。')
  }

  const title = clampText(memoryPack?.meta?.title, '记忆运行态')
  const subtitle = 'MEMORY DATA PNG'
  const description = clampText(
    memoryPack?.meta?.description,
    '这个 PNG 文件中嵌入了当前存档的完整记忆运行态、向量事实、摘要历史与调试日志，可在异世界记忆系统中重新导入恢复。'
  )
  const saveName = clampText(memoryPack?.meta?.saveName, '当前存档')
  const exportedAt = formatDateTime(memoryPack?.meta?.exportedAt)
  const accent = clampText(memoryPack?.meta?.accent, DEFAULT_ACCENT)
  const summaryItems = collectSummaryItems(memoryPack)

  // 直接以内容区尺寸绘制，不再留外层边距
  context.save()
  drawRoundedRectPath(context, 0, 0, contentW, contentH, 32)
  context.clip()

  context.fillStyle = createLinearGradient(context, contentW, contentH, accent)
  context.fillRect(0, 0, contentW, contentH)

  context.fillStyle = createOverlayGradient(context, contentW, contentH)
  context.fillRect(0, 0, contentW, contentH)

  context.save()
  context.globalAlpha = 0.18
  for (let index = 0; index < 10; index += 1) {
    context.beginPath()
    context.fillStyle = index % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(240,216,154,0.11)'
    context.arc(
      66 + index * 118,
      36 + (index % 4) * 150,
      96 + (index % 5) * 16,
      0,
      Math.PI * 2
    )
    context.fill()
  }
  context.restore()

  context.fillStyle = 'rgba(16, 18, 28, 0.54)'
  context.fillRect(0, 0, contentW, contentH)
  context.restore()

  strokeRoundedRect(context, 0, 0, contentW, contentH, 32, 'rgba(240, 216, 154, 0.22)', 1.5)

  fillRoundedRect(context, 26, 34, 224, 42, 21, 'rgba(18, 22, 34, 0.72)')
  strokeRoundedRect(context, 26, 34, 224, 42, 21, 'rgba(240, 216, 154, 0.28)', 1)
  context.fillStyle = '#f0d89a'
  context.font = '600 18px "Microsoft YaHei", sans-serif'
  context.fillText('MEMORY DATA PNG', 54, 62)

  context.fillStyle = '#ffffff'
  context.font = '700 60px "Microsoft YaHei", sans-serif'
  const titleLines = splitTextIntoLines(context, title, 660, 3)
  titleLines.forEach((line, index) => {
    context.fillText(line, 28, 154 + index * 72)
  })

  const subtitleY = 154 + Math.max(titleLines.length - 1, 0) * 72 + 36
  context.fillStyle = '#f0d89a'
  context.font = '600 19px "Microsoft YaHei", sans-serif'
  context.fillText(subtitle, 30, subtitleY)

  fillRoundedRect(context, 26, subtitleY + 24, 302, 42, 21, 'rgba(255,255,255,0.06)')
  strokeRoundedRect(context, 26, subtitleY + 24, 302, 42, 21, 'rgba(255,255,255,0.14)', 1)
  context.fillStyle = '#ffffff'
  context.font = '500 17px "Microsoft YaHei", sans-serif'
  context.fillText(`存档  ${saveName}`, 48, subtitleY + 51)

  fillRoundedRect(context, 344, subtitleY + 24, 430, 42, 21, 'rgba(212,168,83,0.12)')
  strokeRoundedRect(context, 344, subtitleY + 24, 430, 42, 21, 'rgba(212,168,83,0.28)', 1)
  context.fillText(`导出时间  ${exportedAt}`, 366, subtitleY + 51)

  context.fillStyle = 'rgba(255,255,255,0.82)'
  context.font = '400 22px "Microsoft YaHei", sans-serif'
  const descriptionLines = splitTextIntoLines(context, description, 734, 4)
  descriptionLines.forEach((line, index) => {
    context.fillText(line, 30, subtitleY + 128 + index * 34)
  })

  fillRoundedRect(context, 788, 32, 306, 460, 26, 'rgba(255,255,255,0.05)')
  strokeRoundedRect(context, 788, 32, 306, 460, 26, 'rgba(255,255,255,0.14)', 1)

  fillRoundedRect(context, 812, 58, 124, 34, 17, 'rgba(12,16,28,0.45)')
  strokeRoundedRect(context, 812, 58, 124, 34, 17, 'rgba(240,216,154,0.24)', 1)
  context.fillStyle = '#f0d89a'
  context.font = '600 14px "Microsoft YaHei", sans-serif'
  context.fillText('运行态记忆包', 842, 80)

  context.fillStyle = '#ffffff'
  context.font = '700 32px "Microsoft YaHei", sans-serif'
  context.fillText('当前记忆概览', 814, 140)

  const saveNameLines = splitTextIntoLines(context, `存档：${saveName}`, 236, 3)
  context.fillStyle = 'rgba(255,255,255,0.74)'
  context.font = '400 16px "Microsoft YaHei", sans-serif'
  saveNameLines.forEach((line, index) => {
    context.fillText(line, 814, 178 + index * 24)
  })

  let chipX = 814
  let chipY = 244
  summaryItems.forEach((item) => {
    const chipText = `${clampText(item.label, '字段')} · ${clampText(item.value, '0')}`
    context.font = '500 17px "Microsoft YaHei", sans-serif'
    const chipWidth = Math.max(102, context.measureText(chipText).width + 32)
    if (chipX + chipWidth > 1064) {
      chipX = 814
      chipY += 54
    }

    fillRoundedRect(context, chipX, chipY, chipWidth, 38, 19, 'rgba(18,22,34,0.66)')
    strokeRoundedRect(context, chipX, chipY, chipWidth, 38, 19, 'rgba(240,216,154,0.22)', 1)
    context.fillStyle = '#f5e3b0'
    context.fillText(chipText, chipX + 16, chipY + 25)
    chipX += chipWidth + 10
  })

  context.fillStyle = 'rgba(255,255,255,0.65)'
  context.font = '400 15px "Microsoft YaHei", sans-serif'
  context.fillText('该 PNG 内嵌完整记忆运行态，可直接在记忆系统设置页再次导入。', 28, 536)

  return await canvasToPngBlob(canvas)
}

export async function createMemoryDataPngBlob(memoryPack) {
  if (!memoryPack || typeof memoryPack !== 'object') {
    throw new Error('缺少可写入 PNG 的记忆包数据。')
  }

  const posterBlob = await renderPosterBlob(memoryPack)
  const posterBytes = new Uint8Array(await posterBlob.arrayBuffer())
  const payloadText = utf8ToBase64(JSON.stringify(memoryPack))
  const chunkBytes = createTextChunk(MEMORY_PNG_TEXT_KEY, payloadText)
  const mergedBytes = insertChunkBeforeIend(posterBytes, chunkBytes)
  return new Blob([mergedBytes], { type: 'image/png' })
}

export async function extractMemoryPackFromPng(input) {
  const pngBytes = await readInputBytes(input)
  if (!isPngBytes(pngBytes)) {
    throw new Error('文件不是有效的 PNG 格式。')
  }

  let offset = PNG_SIGNATURE.length
  while (offset + 12 <= pngBytes.length) {
    const dataLength = readUint32(pngBytes, offset)
    const type = bytesToAsciiString(pngBytes.subarray(offset + 4, offset + 8))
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
        const keyword = bytesToAsciiString(chunkData.subarray(0, separatorIndex))
        if (keyword === MEMORY_PNG_TEXT_KEY) {
          const payloadBase64 = bytesToAsciiString(chunkData.subarray(separatorIndex + 1))
          const jsonText = base64ToUtf8(payloadBase64)
          const parsed = JSON.parse(jsonText)
          if (!parsed || typeof parsed !== 'object') {
            throw new Error('PNG 中的记忆包数据不是有效对象。')
          }
          return parsed
        }
      }
    }

    if (type === 'IEND') {
      break
    }

    offset = nextOffset
  }

  throw new Error('未在 PNG 中找到可导入的记忆包数据。')
}

export function isMemoryPngFile(file) {
  const fileName = clampText(file?.name, '').toLowerCase()
  return file?.type === 'image/png' || fileName.endsWith('.png')
}

export function getMemoryExportFileName(baseName = 'memory_runtime', extension = 'json') {
  const safeName = clampText(baseName, 'memory_runtime').replace(/[\\/:*?"<>|]/g, '_')
  const normalizedExtension = clampText(extension, 'json').replace(/^\./, '')
  return `${safeName}.${normalizedExtension}`
}