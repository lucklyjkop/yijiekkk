const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
const DLC_PNG_TEXT_KEY = 'yishijie-dlc-pack'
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
  gradient.addColorStop(0, '#121420')
  gradient.addColorStop(0.42, '#1f2236')
  gradient.addColorStop(1, accent)
  return gradient
}

function createOverlayGradient(context, width, height) {
  const gradient = context.createLinearGradient(0, 0, 0, height)
  gradient.addColorStop(0, 'rgba(8, 10, 18, 0.18)')
  gradient.addColorStop(0.55, 'rgba(8, 10, 18, 0.34)')
  gradient.addColorStop(1, 'rgba(8, 10, 18, 0.84)')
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

function getSummaryItems(pack = {}) {
  const safePack = pack && typeof pack === 'object' ? pack : {}
  const safeData = safePack.data && typeof safePack.data === 'object' ? safePack.data : {}
  return [
    { label: '难度', value: numberOrZero(safeData.difficulties?.length) || '0' },
    { label: '时代', value: numberOrZero(safeData.eras?.length) || '0' },
    { label: '种族', value: numberOrZero(safeData.races?.length) || '0' },
    { label: '天赋', value: numberOrZero(safeData.talents?.length) || '0' },
    { label: '地图', value: clampText(safeData.mapPack?.name, '默认') }
  ]
}

function canRenderCoverImage(imageUrl = '') {
  const source = clampText(imageUrl, '')
  if (!source) return false
  if (source.startsWith('data:') || source.startsWith('blob:')) return true

  try {
    const url = new URL(source, window.location.href)
    return url.origin === window.location.origin
  } catch (error) {
    return false
  }
}

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    if (!String(source).startsWith('data:') && !String(source).startsWith('blob:')) {
      image.crossOrigin = 'anonymous'
    }
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('封面图片加载失败。'))
    image.src = source
  })
}

function drawCoverImage(context, image, x, y, width, height) {
  const sourceRatio = image.width / image.height
  const targetRatio = width / height

  let drawWidth = width
  let drawHeight = height
  let offsetX = x
  let offsetY = y

  if (sourceRatio > targetRatio) {
    drawHeight = height
    drawWidth = height * sourceRatio
    offsetX = x - (drawWidth - width) / 2
  } else {
    drawWidth = width
    drawHeight = width / sourceRatio
    offsetY = y - (drawHeight - height) / 2
  }

  context.save()
  drawRoundedRectPath(context, x, y, width, height, 26)
  context.clip()
  context.drawImage(image, offsetX, offsetY, drawWidth, drawHeight)
  context.restore()
}

async function canvasToPngBlob(canvas) {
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

async function renderPosterBlob(pack = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = 1148
  canvas.height = 576
  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('浏览器当前无法创建导出画布。')
  }

  context.translate(-66, -72)

  const accent = clampText(pack?.cover?.accent, DEFAULT_ACCENT)
  const title = clampText(pack?.title || pack?.name, '未命名 DLC')
  const version = clampText(pack?.version, '1.0.0')
  const author = clampText(pack?.author, '玩家自制')
  const subtitle = clampText(pack?.subtitle, 'DLC DATA PNG')
  const description = clampText(pack?.description, '这个 PNG 文件中嵌入了完整 DLC 数据，可直接在异世界 DLC 藏书阁中再次导入。')
  const summaryItems = getSummaryItems(pack)

  context.save()
  drawRoundedRectPath(context, 66, 72, 1148, 576, 34)
  context.clip()

  context.fillStyle = createLinearGradient(context, EXPORT_WIDTH, EXPORT_HEIGHT, accent)
  context.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT)

  context.fillStyle = createOverlayGradient(context, EXPORT_WIDTH, EXPORT_HEIGHT)
  context.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT)

  context.save()
  context.globalAlpha = 0.18
  for (let index = 0; index < 9; index += 1) {
    context.beginPath()
    context.fillStyle = index % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(240,216,154,0.12)'
    context.arc(
      180 + index * 118,
      120 + (index % 3) * 170,
      110 + (index % 4) * 18,
      0,
      Math.PI * 2
    )
    context.fill()
  }
  context.restore()

  context.fillStyle = 'rgba(10, 12, 20, 0.42)'
  context.fillRect(66, 72, 1148, 576)
  context.restore()

  strokeRoundedRect(context, 66, 72, 1148, 576, 34, 'rgba(240, 216, 154, 0.24)', 1.5)

  const coverX = 818
  const coverY = 106
  const coverWidth = 344
  const coverHeight = 476
  fillRoundedRect(context, coverX, coverY, coverWidth, coverHeight, 26, 'rgba(255,255,255,0.04)')
  strokeRoundedRect(context, coverX, coverY, coverWidth, coverHeight, 26, 'rgba(255,255,255,0.14)', 1)

  if (canRenderCoverImage(pack?.cover?.image)) {
    try {
      const image = await loadImage(pack.cover.image)
      drawCoverImage(context, image, coverX, coverY, coverWidth, coverHeight)
      fillRoundedRect(context, coverX, coverY, coverWidth, coverHeight, 26, 'rgba(12, 14, 22, 0.18)')
    } catch (error) {
      const fallbackGradient = context.createLinearGradient(coverX, coverY, coverX, coverY + coverHeight)
      fallbackGradient.addColorStop(0, accent)
      fallbackGradient.addColorStop(1, '#151827')
      fillRoundedRect(context, coverX, coverY, coverWidth, coverHeight, 26, fallbackGradient)
    }
  } else {
    const coverGradient = context.createLinearGradient(coverX, coverY, coverX, coverY + coverHeight)
    coverGradient.addColorStop(0, `${accent}`)
    coverGradient.addColorStop(1, '#151827')
    fillRoundedRect(context, coverX, coverY, coverWidth, coverHeight, 26, coverGradient)
  }

  fillRoundedRect(context, coverX + 24, coverY + 24, 112, 36, 18, 'rgba(12, 16, 28, 0.42)')
  strokeRoundedRect(context, coverX + 24, coverY + 24, 112, 36, 18, 'rgba(240, 216, 154, 0.32)', 1)
  context.fillStyle = '#f0d89a'
  context.font = '600 15px "Microsoft YaHei", sans-serif'
  context.fillText('DATA PNG', coverX + 46, coverY + 47)

  context.fillStyle = '#ffffff'
  context.font = '700 58px "Microsoft YaHei", sans-serif'
  const titleLines = splitTextIntoLines(context, title, 640, 3)
  titleLines.forEach((line, index) => {
    context.fillText(line, 118, 182 + index * 72)
  })

  const subtitleY = 182 + Math.max(titleLines.length - 1, 0) * 72 + 42
  context.fillStyle = '#f0d89a'
  context.font = '600 18px "Microsoft YaHei", sans-serif'
  context.fillText(subtitle || 'DLC DATA PNG', 120, subtitleY)

  fillRoundedRect(context, 118, subtitleY + 26, 148, 38, 19, 'rgba(240, 216, 154, 0.12)')
  strokeRoundedRect(context, 118, subtitleY + 26, 148, 38, 19, 'rgba(240, 216, 154, 0.26)', 1)
  context.fillStyle = '#ffffff'
  context.font = '500 16px "Microsoft YaHei", sans-serif'
  context.fillText(`版本  v${version}`, 138, subtitleY + 51)

  fillRoundedRect(context, 284, subtitleY + 26, 186, 38, 19, 'rgba(255, 255, 255, 0.08)')
  strokeRoundedRect(context, 284, subtitleY + 26, 186, 38, 19, 'rgba(255, 255, 255, 0.18)', 1)
  context.fillText(`作者  ${author}`, 304, subtitleY + 51)

  context.fillStyle = 'rgba(255,255,255,0.8)'
  context.font = '400 22px "Microsoft YaHei", sans-serif'
  const descriptionLines = splitTextIntoLines(context, description, 620, 4)
  descriptionLines.forEach((line, index) => {
    context.fillText(line, 120, subtitleY + 124 + index * 34)
  })

  const chipStartY = 448
  let chipX = 118
  let chipY = chipStartY
  summaryItems.forEach((item, index) => {
    const label = clampText(item.label, '字段')
    const value = clampText(item.value, '0')
    const chipText = `${label} · ${value}`
    context.font = '500 18px "Microsoft YaHei", sans-serif'
    const textWidth = context.measureText(chipText).width
    const chipWidth = Math.max(120, textWidth + 34)

    if (chipX + chipWidth > 742) {
      chipX = 118
      chipY += 58
    }

    fillRoundedRect(context, chipX, chipY, chipWidth, 40, 20, 'rgba(18, 22, 34, 0.62)')
    strokeRoundedRect(context, chipX, chipY, chipWidth, 40, 20, 'rgba(240, 216, 154, 0.22)', 1)
    context.fillStyle = '#f5e3b0'
    context.fillText(chipText, chipX + 17, chipY + 26)
    chipX += chipWidth + 12

    if (index === summaryItems.length - 1) {
      chipX = 118
    }
  })

  context.fillStyle = 'rgba(255,255,255,0.66)'
  context.font = '400 15px "Microsoft YaHei", sans-serif'
  context.fillText('该 PNG 内嵌完整 DLC 数据，可直接在 DLC 藏书阁中再次导入。', 118, 616)

  return await canvasToPngBlob(canvas)
}

export async function createDlcDataPngBlob(pack, exportedPayload) {
  if (!exportedPayload || typeof exportedPayload !== 'object') {
    throw new Error('缺少可写入 PNG 的 DLC 导出数据。')
  }

  const posterBlob = await renderPosterBlob(pack)
  const posterBytes = new Uint8Array(await posterBlob.arrayBuffer())
  const payloadText = utf8ToBase64(JSON.stringify(exportedPayload))
  const chunkBytes = createTextChunk(DLC_PNG_TEXT_KEY, payloadText)
  const mergedBytes = insertChunkBeforeIend(posterBytes, chunkBytes)
  return new Blob([mergedBytes], { type: 'image/png' })
}

export async function extractDlcPackFromPng(input) {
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
        if (keyword === DLC_PNG_TEXT_KEY) {
          const payloadBase64 = bytesToAsciiString(chunkData.subarray(separatorIndex + 1))
          const jsonText = base64ToUtf8(payloadBase64)
          const parsed = JSON.parse(jsonText)
          if (!parsed || typeof parsed !== 'object') {
            throw new Error('PNG 中的 DLC 数据不是有效对象。')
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

  throw new Error('未在 PNG 中找到可导入的 DLC 数据。')
}

export function isDlcPngFile(file) {
  const fileName = clampText(file?.name, '').toLowerCase()
  return file?.type === 'image/png' || fileName.endsWith('.png')
}

export function getDlcExportFileName(packName = 'dlc', extension = 'json') {
  const safeName = clampText(packName, 'dlc').replace(/[\\/:*?"<>|]/g, '_')
  const normalizedExtension = clampText(extension, 'json').replace(/^\./, '')
  return `${safeName}.${normalizedExtension}`
}