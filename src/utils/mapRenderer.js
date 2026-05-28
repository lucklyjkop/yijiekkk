/**
 * Fantasy Map Generator 风格地图渲染引擎
 * 参考: https://github.com/Azgaar/Fantasy-Map-Generator
 */

// ========== 常量配置 ==========
export const MAP_CONFIG = {
  // 边界生成
  RECURSION_DEPTH: 5,
  DISPLACEMENT_FACTOR: 0.35,
  COASTLINE_DETAIL: 6,
  
  // 地形密度
  TREE_DENSITY: 0.015,      // 树木密度
  MOUNTAIN_DENSITY: 0.008,  // 山峰密度
  
  // 颜色配置
  COLORS: {
    OCEAN_DEEP: '#1a3a4a',
    OCEAN_MID: '#2d5a6a',
    OCEAN_SHALLOW: '#4a8090',
    OCEAN_COAST: '#6aa0b0',
    LAND_DEFAULT: '#c4b896',
    FOREST_DARK: '#2d5a2d',
    FOREST_LIGHT: '#5a8a4a',
    MOUNTAIN_ROCK: '#6a5a4a',
    MOUNTAIN_SNOW: '#f0f0f0',
    DESERT_SAND: '#d4c090',
    BORDER_DARK: '#3a2a1a',
    BORDER_LIGHT: '#8a7a5a',
    LABEL_DARK: '#2a1a0a',
    LABEL_LIGHT: '#f5f0e0',
  }
}

// ========== 工具函数 ==========

/**
 * 确定性随机数生成器
 */
export function seededRandom(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

/**
 * 2D噪声函数
 */
export function noise2D(x, y, seed = 0) {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 47.123) * 43758.5453
  return (n - Math.floor(n)) * 2 - 1
}

/**
 * 分形噪声
 */
export function fractalNoise(x, y, octaves = 4, persistence = 0.5, scale = 0.01, seed = 0) {
  let total = 0
  let frequency = scale
  let amplitude = 1
  let maxValue = 0
  
  for (let i = 0; i < octaves; i++) {
    total += noise2D(x * frequency, y * frequency, seed + i * 1000) * amplitude
    maxValue += amplitude
    amplitude *= persistence
    frequency *= 2
  }
  
  return total / maxValue
}

/**
 * 十六进制颜色转RGB
 */
export function hexToRgb(hex) {
  if (!/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)) {
    return { r: 139, g: 119, b: 102 }
  }
  let c = hex.substring(1).split('')
  if (c.length === 3) {
    c = [c[0], c[0], c[1], c[1], c[2], c[2]]
  }
  c = '0x' + c.join('')
  return {
    r: (c >> 16) & 255,
    g: (c >> 8) & 255,
    b: c & 255
  }
}

/**
 * RGB转十六进制
 */
export function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(x => {
    const hex = Math.round(Math.max(0, Math.min(255, x))).toString(16)
    return hex.length === 1 ? '0' + hex : hex
  }).join('')
}

/**
 * 颜色插值
 */
export function lerpColor(color1, color2, t) {
  const c1 = hexToRgb(color1)
  const c2 = hexToRgb(color2)
  return rgbToHex(
    c1.r + (c2.r - c1.r) * t,
    c1.g + (c2.g - c1.g) * t,
    c1.b + (c2.b - c1.b) * t
  )
}

/**
 * 调整颜色亮度
 */
export function adjustBrightness(hex, factor) {
  const rgb = hexToRgb(hex)
  return rgbToHex(
    rgb.r * factor,
    rgb.g * factor,
    rgb.b * factor
  )
}

// ========== 边界生成算法 ==========

/**
 * 中点位移法生成自然边界
 */
export function midpointDisplacement(p1, p2, depth, seed, roughness = MAP_CONFIG.DISPLACEMENT_FACTOR) {
  if (depth === 0) {
    return [p2]
  }

  const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 }
  const dx = p2.x - p1.x
  const dy = p2.y - p1.y
  const len = Math.sqrt(dx * dx + dy * dy)

  if (len < 0.5) {
    return [p2]
  }

  // 垂直方向位移
  const displacement = (seededRandom(seed) - 0.5) * len * roughness
  const perpX = -dy / len
  const perpY = dx / len

  mid.x += perpX * displacement
  mid.y += perpY * displacement

  // 递归减少粗糙度
  const newRoughness = roughness * 0.65
  const left = midpointDisplacement(p1, mid, depth - 1, seed * 1.5 + 7, newRoughness)
  const right = midpointDisplacement(mid, p2, depth - 1, seed * 2.3 + 13, newRoughness)

  return [...left, ...right]
}

// 边界缓存
const boundaryCache = new Map()

/**
 * 生成自然边界点（带缓存）
 */
export function generateNaturalBoundary(points, seed = 1, depth = MAP_CONFIG.RECURSION_DEPTH) {
  if (!points || points.length < 2) return []

  const cacheKey = `${JSON.stringify(points)}_${seed}_${depth}`
  if (boundaryCache.has(cacheKey)) {
    return boundaryCache.get(cacheKey)
  }

  const detailedPoints = [{ x: points[0][0], y: points[0][1] }]

  for (let i = 0; i < points.length; i++) {
    const p1 = { x: points[i][0], y: points[i][1] }
    const p2 = { x: points[(i + 1) % points.length][0], y: points[(i + 1) % points.length][1] }

    // 确保共享边的一致性
    let segmentSeed
    if (p1.x < p2.x || (p1.x === p2.x && p1.y < p2.y)) {
      segmentSeed = seed + p1.x * 17 + p1.y * 31 + p2.x * 47 + p2.y * 61
    } else {
      segmentSeed = seed + p2.x * 17 + p2.y * 31 + p1.x * 47 + p1.y * 61
    }

    const subdivided = midpointDisplacement(p1, p2, depth, segmentSeed)
    detailedPoints.push(...subdivided)
  }

  const result = detailedPoints.map(p => [p.x, p.y])
  boundaryCache.set(cacheKey, result)
  
  return result
}

/**
 * 清除边界缓存
 */
export function clearBoundaryCache() {
  boundaryCache.clear()
}

// ========== 几何计算 ==========

/**
 * 获取多边形中心
 */
export function getPolygonCenter(points) {
  if (!points || points.length === 0) return { x: 0, y: 0 }
  let x = 0, y = 0
  points.forEach(p => {
    x += p[0]
    y += p[1]
  })
  return { x: x / points.length, y: y / points.length }
}

/**
 * 获取多边形边界框
 */
export function getPolygonBounds(points) {
  if (!points || points.length === 0) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0, width: 0, height: 0 }
  }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
  points.forEach(p => {
    minX = Math.min(minX, p[0])
    maxX = Math.max(maxX, p[0])
    minY = Math.min(minY, p[1])
    maxY = Math.max(maxY, p[1])
  })
  return { minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY }
}

/**
 * 计算多边形面积
 */
export function getPolygonArea(points) {
  if (!points || points.length < 3) return 0
  let area = 0
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    area += (points[j][0] + points[i][0]) * (points[j][1] - points[i][1])
  }
  return Math.abs(area / 2)
}

/**
 * 判断点是否在多边形内
 */
export function isPointInPolygon(point, polygon) {
  let x = point.x, y = point.y
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    let xi = polygon[i][0], yi = polygon[i][1]
    let xj = polygon[j][0], yj = polygon[j][1]
    let intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi
    if (intersect) inside = !inside
  }
  return inside
}

// ========== 地形图标生成 ==========

/**
 * 生成树木图标路径
 */
export function drawTreeIcon(ctx, x, y, size, color = '#2d5a2d', variation = 0) {
  const h = size * (0.8 + variation * 0.4)
  const w = size * (0.5 + variation * 0.2)
  
  ctx.save()
  ctx.translate(x, y)
  
  // 树干
  ctx.fillStyle = adjustBrightness('#4a3020', 0.8 + variation * 0.2)
  ctx.fillRect(-size * 0.08, 0, size * 0.16, h * 0.25)
  
  // 树冠（三层三角形）
  ctx.fillStyle = color
  
  // 底层
  ctx.beginPath()
  ctx.moveTo(0, -h * 0.1)
  ctx.lineTo(-w, h * 0.15)
  ctx.lineTo(w, h * 0.15)
  ctx.closePath()
  ctx.fill()
  
  // 中层
  ctx.fillStyle = adjustBrightness(color, 1.1)
  ctx.beginPath()
  ctx.moveTo(0, -h * 0.4)
  ctx.lineTo(-w * 0.8, h * 0)
  ctx.lineTo(w * 0.8, h * 0)
  ctx.closePath()
  ctx.fill()
  
  // 顶层
  ctx.fillStyle = adjustBrightness(color, 1.2)
  ctx.beginPath()
  ctx.moveTo(0, -h * 0.7)
  ctx.lineTo(-w * 0.6, -h * 0.2)
  ctx.lineTo(w * 0.6, -h * 0.2)
  ctx.closePath()
  ctx.fill()
  
  ctx.restore()
}

/**
 * 生成山峰图标
 */
export function drawMountainIcon(ctx, x, y, size, hasSnow = true, variation = 0) {
  const h = size * (1.2 + variation * 0.5)
  const w = size * (0.8 + variation * 0.3)
  
  ctx.save()
  ctx.translate(x, y)
  
  // 山体阴影面（左侧）
  ctx.fillStyle = '#5a4a3a'
  ctx.beginPath()
  ctx.moveTo(0, -h)
  ctx.lineTo(-w, h * 0.1)
  ctx.lineTo(0, h * 0.1)
  ctx.closePath()
  ctx.fill()
  
  // 山体亮面（右侧）
  ctx.fillStyle = '#8a7a6a'
  ctx.beginPath()
  ctx.moveTo(0, -h)
  ctx.lineTo(w, h * 0.1)
  ctx.lineTo(0, h * 0.1)
  ctx.closePath()
  ctx.fill()
  
  // 雪顶
  if (hasSnow) {
    ctx.fillStyle = '#f8f8f8'
    ctx.beginPath()
    ctx.moveTo(0, -h)
    ctx.lineTo(-w * 0.3, -h * 0.5)
    ctx.lineTo(w * 0.25, -h * 0.55)
    ctx.closePath()
    ctx.fill()
    
    // 雪线纹理
    ctx.strokeStyle = '#e0e0e0'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(-w * 0.25, -h * 0.55)
    ctx.lineTo(-w * 0.1, -h * 0.45)
    ctx.lineTo(w * 0.15, -h * 0.5)
    ctx.stroke()
  }
  
  // 山体纹理线
  ctx.strokeStyle = 'rgba(0,0,0,0.2)'
  ctx.lineWidth = 0.5
  for (let i = 0; i < 3; i++) {
    const ly = -h * (0.3 + i * 0.2)
    ctx.beginPath()
    ctx.moveTo(-w * (0.3 + i * 0.15), ly + h * 0.1)
    ctx.lineTo(0, ly)
    ctx.stroke()
  }
  
  ctx.restore()
}

/**
 * 绘制森林区域
 */
export function drawForestTexture(ctx, bounds, density = MAP_CONFIG.TREE_DENSITY, seed = 1) {
  const { minX, maxX, minY, maxY } = bounds
  const spacing = 1 / density
  
  for (let y = minY; y <= maxY; y += spacing) {
    for (let x = minX; x <= maxX; x += spacing) {
      // 添加随机偏移
      const offsetX = (seededRandom(x * 7 + y * 13 + seed) - 0.5) * spacing * 0.8
      const offsetY = (seededRandom(x * 11 + y * 17 + seed) - 0.5) * spacing * 0.8
      const tx = x + offsetX
      const ty = y + offsetY
      
      // 随机变化
      const variation = seededRandom(tx * 19 + ty * 23 + seed)
      const size = 8 + variation * 6
      
      // 颜色变化
      const colorVariation = seededRandom(tx * 29 + ty * 31 + seed)
      const treeColor = lerpColor('#1a4a1a', '#4a8a3a', colorVariation)
      
      drawTreeIcon(ctx, tx, ty, size, treeColor, variation)
    }
  }
}

/**
 * 绘制山脉区域
 */
export function drawMountainTexture(ctx, bounds, density = MAP_CONFIG.MOUNTAIN_DENSITY, seed = 1) {
  const { minX, maxX, minY, maxY } = bounds
  const spacing = 1 / density
  
  // 按行绘制，后面的行覆盖前面的
  for (let y = minY; y <= maxY; y += spacing) {
    const rowMountains = []
    
    for (let x = minX; x <= maxX; x += spacing) {
      const offsetX = (seededRandom(x * 7 + y * 13 + seed) - 0.5) * spacing * 0.6
      const offsetY = (seededRandom(x * 11 + y * 17 + seed) - 0.5) * spacing * 0.3
      const mx = x + offsetX
      const my = y + offsetY
      
      const variation = seededRandom(mx * 19 + my * 23 + seed)
      const size = 20 + variation * 25
      const hasSnow = variation > 0.3
      
      rowMountains.push({ x: mx, y: my, size, hasSnow, variation })
    }
    
    // 按x排序确保重叠正确
    rowMountains.sort((a, b) => a.x - b.x)
    rowMountains.forEach(m => {
      drawMountainIcon(ctx, m.x, m.y, m.size, m.hasSnow, m.variation)
    })
  }
}

// ========== 海洋渲染 ==========

/**
 * 绘制海洋背景
 */
export function drawOceanBackground(ctx, width, height, viewBounds) {
  const { minX, maxX, minY, maxY } = viewBounds
  const padding = 2000
  
  const bgLeft = Math.min(-padding, minX - padding)
  const bgTop = Math.min(-padding, minY - padding)
  const bgRight = Math.max(width + padding, maxX + padding)
  const bgBottom = Math.max(height + padding, maxY + padding)
  
  // 创建径向渐变
  const centerX = width / 2
  const centerY = height / 2
  const maxRadius = Math.max(bgRight - bgLeft, bgBottom - bgTop)
  
  const gradient = ctx.createRadialGradient(
    centerX, centerY, 0,
    centerX, centerY, maxRadius
  )
  gradient.addColorStop(0, '#4a7080')
  gradient.addColorStop(0.2, '#3d6070')
  gradient.addColorStop(0.4, '#2d4a5a')
  gradient.addColorStop(0.6, '#1e3a4a')
  gradient.addColorStop(0.8, '#142d3d')
  gradient.addColorStop(1, '#0a1f2d')
  
  ctx.fillStyle = gradient
  ctx.fillRect(bgLeft, bgTop, bgRight - bgLeft, bgBottom - bgTop)
  
  // 海洋波纹
  drawOceanWaves(ctx, bgLeft, bgTop, bgRight, bgBottom)
}

/**
 * 绘制海洋波纹
 */
export function drawOceanWaves(ctx, left, top, right, bottom) {
  ctx.save()
  
  // 大波浪
  ctx.strokeStyle = 'rgba(100, 160, 200, 0.06)'
  ctx.lineWidth = 1.5
  
  const waveSpacing = 100
  for (let y = Math.floor(top / waveSpacing) * waveSpacing; y <= bottom; y += waveSpacing) {
    ctx.beginPath()
    const offset = (y / waveSpacing) * 30
    for (let x = left; x <= right; x += 8) {
      const wave = Math.sin((x + offset) * 0.008) * 15 + Math.sin((x + offset) * 0.015) * 8
      if (x === left) {
        ctx.moveTo(x, y + wave)
      } else {
        ctx.lineTo(x, y + wave)
      }
    }
    ctx.stroke()
  }
  
  ctx.restore()
}

/**
 * 绘制海岸线效果
 */
export function drawCoastlineEffect(ctx, points, seed = 1, scale = 1) {
  if (!points || points.length < 3) return
  
  const detailedPoints = generateNaturalBoundary(points, seed, MAP_CONFIG.COASTLINE_DETAIL)
  if (detailedPoints.length < 3) return
  
  ctx.save()
  
  // 多层海岸线阴影（从外到内）
  const layers = [
    { offset: 30, color: 'rgba(30, 80, 120, 0.12)', width: 25 },
    { offset: 20, color: 'rgba(40, 100, 140, 0.18)', width: 18 },
    { offset: 12, color: 'rgba(60, 130, 170, 0.25)', width: 12 },
    { offset: 6, color: 'rgba(100, 170, 210, 0.35)', width: 6 },
    { offset: 2, color: 'rgba(150, 200, 230, 0.4)', width: 2 },
  ]
  
  layers.forEach(layer => {
    ctx.beginPath()
    ctx.moveTo(detailedPoints[0][0], detailedPoints[0][1])
    for (let i = 1; i < detailedPoints.length; i++) {
      ctx.lineTo(detailedPoints[i][0], detailedPoints[i][1])
    }
    ctx.closePath()
    ctx.strokeStyle = layer.color
    ctx.lineWidth = layer.width / scale
    ctx.lineJoin = 'round'
    ctx.stroke()
  })
  
  // 浪花效果
  ctx.beginPath()
  ctx.moveTo(detailedPoints[0][0], detailedPoints[0][1])
  for (let i = 1; i < detailedPoints.length; i++) {
    ctx.lineTo(detailedPoints[i][0], detailedPoints[i][1])
  }
  ctx.closePath()
  ctx.strokeStyle = 'rgba(220, 245, 255, 0.3)'
  ctx.lineWidth = 1.5 / scale
  ctx.setLineDash([3 / scale, 6 / scale])
  ctx.stroke()
  ctx.setLineDash([])
  
  ctx.restore()
}

// ========== 陆地渲染 ==========

/**
 * 绘制陆地填充
 */
export function drawLandFill(ctx, points, color, seed = 1, scale = 1) {
  if (!points || points.length < 3) return
  
  const detailedPoints = generateNaturalBoundary(points, seed)
  if (detailedPoints.length < 3) return
  
  const center = getPolygonCenter(points)
  const bounds = getPolygonBounds(points)
  const maxDim = Math.max(bounds.width, bounds.height)
  
  // 创建渐变
  const gradient = ctx.createRadialGradient(
    center.x - maxDim * 0.15, center.y - maxDim * 0.15, 0,
    center.x, center.y, maxDim * 0.7
  )
  
  const rgb = hexToRgb(color)
  gradient.addColorStop(0, `rgba(${rgb.r + 25}, ${rgb.g + 20}, ${rgb.b + 15}, 0.95)`)
  gradient.addColorStop(0.3, `rgba(${rgb.r + 8}, ${rgb.g + 6}, ${rgb.b + 4}, 0.92)`)
  gradient.addColorStop(0.6, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.88)`)
  gradient.addColorStop(1, `rgba(${Math.max(0, rgb.r - 15)}, ${Math.max(0, rgb.g - 12)}, ${Math.max(0, rgb.b - 8)}, 0.85)`)
  
  // 绘制填充
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(detailedPoints[0][0], detailedPoints[0][1])
  for (let i = 1; i < detailedPoints.length; i++) {
    ctx.lineTo(detailedPoints[i][0], detailedPoints[i][1])
  }
  ctx.closePath()
  ctx.fillStyle = gradient
  ctx.fill()
  
  // 添加细微纹理
  ctx.globalAlpha = 0.03
  ctx.fillStyle = '#000'
  for (let y = bounds.minY; y < bounds.maxY; y += 15) {
    for (let x = bounds.minX; x < bounds.maxX; x += 15) {
      if (seededRandom(x * 7 + y * 11 + seed) > 0.7) {
        ctx.fillRect(x, y, 1, 1)
      }
    }
  }
  ctx.globalAlpha = 1
  
  ctx.restore()
}

/**
 * 绘制区域边界
 */
export function drawRegionBorder(ctx, points, seed = 1, scale = 1, isMainRegion = true) {
  if (!points || points.length < 3) return
  
  const detailedPoints = generateNaturalBoundary(points, seed)
  if (detailedPoints.length < 3) return
  
  ctx.save()
  
  if (isMainRegion) {
    // 主区域边界 - 粗实线
    
    // 外层阴影
    ctx.beginPath()
    ctx.moveTo(detailedPoints[0][0], detailedPoints[0][1])
    for (let i = 1; i < detailedPoints.length; i++) {
      ctx.lineTo(detailedPoints[i][0], detailedPoints[i][1])
    }
    ctx.closePath()
    ctx.shadowColor = 'rgba(0, 0, 0, 0.3)'
    ctx.shadowBlur = 4 / scale
    ctx.strokeStyle = 'rgba(40, 25, 15, 0.6)'
    ctx.lineWidth = 4 / scale
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.stroke()
    ctx.shadowBlur = 0
    
    // 主边界线
    ctx.strokeStyle = '#5a4030'
    ctx.lineWidth = 2 / scale
    ctx.stroke()
    
    // 内层高光
    ctx.strokeStyle = 'rgba(180, 150, 100, 0.25)'
    ctx.lineWidth = 0.8 / scale
    ctx.stroke()
  } else {
    // 子区域边界 - 虚线
    ctx.beginPath()
    ctx.moveTo(detailedPoints[0][0], detailedPoints[0][1])
    for (let i = 1; i < detailedPoints.length; i++) {
      ctx.lineTo(detailedPoints[i][0], detailedPoints[i][1])
    }
    ctx.closePath()
    ctx.strokeStyle = 'rgba(80, 60, 40, 0.4)'
    ctx.lineWidth = 1.2 / scale
    ctx.setLineDash([6 / scale, 4 / scale])
    ctx.stroke()
    ctx.setLineDash([])
  }
  
  ctx.restore()
}

// ========== 标签渲染 ==========

/**
 * 绘制区域标签
 */
export function drawRegionLabel(ctx, text, x, y, scale = 1, isMain = true) {
  ctx.save()
  
  const fontSize = isMain ? 26 / scale : 13 / scale
  const fontFamily = "'ZCOOL XiaoWei', 'Noto Serif SC', 'Georgia', serif"
  
  ctx.font = `${isMain ? 'bold' : 'normal'} ${fontSize}px ${fontFamily}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  
  if (isMain) {
    // 主区域标签 - 带装饰
    
    // 文字光晕
    ctx.shadowColor = 'rgba(255, 250, 240, 0.9)'
    ctx.shadowBlur = 10 / scale
    ctx.fillStyle = 'rgba(255, 250, 240, 0.95)'
    ctx.fillText(text, x, y)
    ctx.fillText(text, x, y)
    ctx.shadowBlur = 0
    
    // 描边
    ctx.strokeStyle = 'rgba(50, 30, 15, 0.7)'
    ctx.lineWidth = 2.5 / scale
    ctx.strokeText(text, x, y)
    
    // 主体
    ctx.fillStyle = '#2d1810'
    ctx.fillText(text, x, y)
    
    // 装饰下划线
    const textWidth = ctx.measureText(text).width
    const lineY = y + fontSize * 0.55
    const lineWidth = textWidth * 0.75
    
    ctx.strokeStyle = 'rgba(139, 90, 43, 0.45)'
    ctx.lineWidth = 1.2 / scale
    ctx.beginPath()
    ctx.moveTo(x - lineWidth / 2, lineY)
    ctx.lineTo(x + lineWidth / 2, lineY)
    ctx.stroke()
    
    // 装饰点
    ctx.fillStyle = 'rgba(139, 90, 43, 0.5)'
    ctx.beginPath()
    ctx.arc(x - lineWidth / 2 - 3 / scale, lineY, 1.5 / scale, 0, Math.PI * 2)
    ctx.arc(x + lineWidth / 2 + 3 / scale, lineY, 1.5 / scale, 0, Math.PI * 2)
    ctx.fill()
  } else {
    // 子区域标签 - 简洁
    ctx.strokeStyle = 'rgba(255, 250, 240, 0.9)'
    ctx.lineWidth = 2.5 / scale
    ctx.strokeText(text, x, y)
    
    ctx.fillStyle = '#3d2518'
    ctx.fillText(text, x, y)
  }
  
  ctx.restore()
}

/**
 * 绘制兴趣点
 */
export function drawPOI(ctx, poi, scale = 1) {
  const { x, y, name } = poi
  const size = 8 / scale
  
  ctx.save()
  
  // 外圈光晕
  const glowGradient = ctx.createRadialGradient(x, y, size * 0.5, x, y, size * 2.5)
  glowGradient.addColorStop(0, 'rgba(255, 215, 100, 0.35)')
  glowGradient.addColorStop(0.5, 'rgba(255, 200, 80, 0.15)')
  glowGradient.addColorStop(1, 'rgba(255, 180, 60, 0)')
  
  ctx.fillStyle = glowGradient
  ctx.beginPath()
  ctx.arc(x, y, size * 2.5, 0, Math.PI * 2)
  ctx.fill()
  
  // 主圆点
  const poiGradient = ctx.createRadialGradient(
    x - size * 0.25, y - size * 0.25, 0,
    x, y, size
  )
  poiGradient.addColorStop(0, '#fff8e0')
  poiGradient.addColorStop(0.3, '#ffd54f')
  poiGradient.addColorStop(0.7, '#d4a020')
  poiGradient.addColorStop(1, '#8b6914')
  
  ctx.beginPath()
  ctx.arc(x, y, size, 0, Math.PI * 2)
  ctx.fillStyle = poiGradient
  ctx.fill()
  
  ctx.strokeStyle = '#5c4020'
  ctx.lineWidth = 1.5 / scale
  ctx.stroke()
  
  // 内部高光
  ctx.beginPath()
  ctx.arc(x - size * 0.2, y - size * 0.2, size * 0.3, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'
  ctx.fill()
  
  // 名称标签
  const labelFontSize = 10 / scale
  ctx.font = `${labelFontSize}px 'Noto Serif SC', Georgia, serif`
  ctx.textAlign = 'center'
  
  const labelY = y - size - 6 / scale
  const textWidth = ctx.measureText(name).width
  const padding = 5 / scale
  
  // 标签背景
  const bgX = x - textWidth / 2 - padding
  const bgY = labelY - labelFontSize / 2 - padding / 2
  const bgW = textWidth + padding * 2
  const bgH = labelFontSize + padding
  const radius = 2 / scale
  
  ctx.beginPath()
  ctx.moveTo(bgX + radius, bgY)
  ctx.lineTo(bgX + bgW - radius, bgY)
  ctx.quadraticCurveTo(bgX + bgW, bgY, bgX + bgW, bgY + radius)
  ctx.lineTo(bgX + bgW, bgY + bgH - radius)
  ctx.quadraticCurveTo(bgX + bgW, bgY + bgH, bgX + bgW - radius, bgY + bgH)
  ctx.lineTo(bgX + radius, bgY + bgH)
  ctx.quadraticCurveTo(bgX, bgY + bgH, bgX, bgY + bgH - radius)
  ctx.lineTo(bgX, bgY + radius)
  ctx.quadraticCurveTo(bgX, bgY, bgX + radius, bgY)
  ctx.closePath()
  
  ctx.fillStyle = 'rgba(30, 20, 10, 0.85)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(180, 150, 100, 0.35)'
  ctx.lineWidth = 0.8 / scale
  ctx.stroke()
  
  // 标签文字
  ctx.fillStyle = '#f5e8d0'
  ctx.textBaseline = 'middle'
  ctx.fillText(name, x, labelY)
  
  ctx.restore()
}

// ========== 装饰元素 ==========

/**
 * 绘制罗盘
 */
export function drawCompass(ctx, x, y, radius = 80) {
  ctx.save()
  ctx.translate(x, y)
  
  // 外圈
  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(139, 90, 43, 0.5)'
  ctx.lineWidth = 2.5
  ctx.stroke()
  
  // 内圈
  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.85, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(139, 90, 43, 0.35)'
  ctx.lineWidth = 1.2
  ctx.stroke()
  
  // 方向
  const directions = ['N', 'E', 'S', 'W']
  const angles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI]
  
  ctx.font = 'bold 14px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = 'rgba(139, 90, 43, 0.7)'
  
  directions.forEach((dir, i) => {
    const angle = angles[i]
    const dx = Math.cos(angle) * radius * 0.68
    const dy = Math.sin(angle) * radius * 0.68
    ctx.fillText(dir, dx, dy)
  })
  
  // 北指针
  ctx.fillStyle = 'rgba(180, 60, 40, 0.75)'
  ctx.beginPath()
  ctx.moveTo(0, -radius * 0.48)
  ctx.lineTo(-7, 0)
  ctx.lineTo(0, 8)
  ctx.lineTo(7, 0)
  ctx.closePath()
  ctx.fill()
  
  // 南指针
  ctx.fillStyle = 'rgba(139, 90, 43, 0.5)'
  ctx.beginPath()
  ctx.moveTo(0, radius * 0.48)
  ctx.lineTo(-7, 0)
  ctx.lineTo(0, -8)
  ctx.lineTo(7, 0)
  ctx.closePath()
  ctx.fill()
  
  // 中心点
  ctx.beginPath()
  ctx.arc(0, 0, 4, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(139, 90, 43, 0.8)'
  ctx.fill()
  
  ctx.restore()
}

// ========== 玩家/选择点 ==========

/**
 * 绘制选中点
 */
export function drawSelectedPoint(ctx, point, scale = 1, time = 0) {
  if (!point) return
  
  const { x, y } = point
  const pulse = (Math.sin(time * 3) + 1) / 2
  
  ctx.save()
  
  // 动态光环
  const radius = (22 + pulse * 12) / scale
  const glowGradient = ctx.createRadialGradient(x, y, 0, x, y, radius)
  glowGradient.addColorStop(0, `rgba(255, 180, 60, ${0.35 + pulse * 0.15})`)
  glowGradient.addColorStop(0.5, `rgba(255, 150, 40, ${0.15 + pulse * 0.08})`)
  glowGradient.addColorStop(1, 'rgba(255, 120, 20, 0)')
  
  ctx.fillStyle = glowGradient
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()
  
  // 十字准星
  const crossSize = 10 / scale
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 1.5 / scale
  ctx.beginPath()
  ctx.arc(x, y, crossSize, 0, Math.PI * 2)
  ctx.stroke()
  
  // 图钉
  drawPin(ctx, x, y, 14 / scale, '#e8a030', '#ffffff')
  
  ctx.restore()
}

/**
 * 绘制玩家位置
 */
export function drawPlayerPoint(ctx, point, scale = 1, time = 0) {
  if (!point) return
  
  const { x, y } = point
  const size = 15 / scale
  const pulse = (Math.sin(time * 2) + 1) / 2
  
  ctx.save()
  
  // 光环
  const glowRadius = size * (2.2 + pulse * 0.4)
  const glowGradient = ctx.createRadialGradient(x, y, size, x, y, glowRadius)
  glowGradient.addColorStop(0, 'rgba(74, 222, 128, 0.45)')
  glowGradient.addColorStop(0.5, 'rgba(74, 222, 128, 0.18)')
  glowGradient.addColorStop(1, 'rgba(74, 222, 128, 0)')
  
  ctx.fillStyle = glowGradient
  ctx.beginPath()
  ctx.arc(x, y, glowRadius, 0, Math.PI * 2)
  ctx.fill()
  
  // 主圆点
  const bgGradient = ctx.createRadialGradient(
    x - size * 0.25, y - size * 0.25, 0,
    x, y, size
  )
  bgGradient.addColorStop(0, '#6ee7a8')
  bgGradient.addColorStop(0.5, '#34d399')
  bgGradient.addColorStop(1, '#10b981')
  
  ctx.beginPath()
  ctx.arc(x, y, size, 0, Math.PI * 2)
  ctx.fillStyle = bgGradient
  ctx.fill()
  
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 2.5 / scale
  ctx.stroke()
  
  // 人物图标
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.arc(x, y - size * 0.22, size * 0.3, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(x, y + size * 0.25, size * 0.4, size * 0.3, 0, Math.PI, 0)
  ctx.fill()
  
  // 标签
  ctx.font = `bold ${10 / scale}px sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'bottom'
  ctx.fillStyle = '#fff'
  ctx.shadowColor = 'rgba(0, 0, 0, 0.7)'
  ctx.shadowBlur = 3 / scale
  ctx.fillText('YOU', x, y - size - 5 / scale)
  
  ctx.restore()
}

/**
 * 绘制图钉
 */
export function drawPin(ctx, x, y, size, color, strokeColor) {
  const pinWidth = size
  const pinHeight = size * 2.5
  
  ctx.save()
  ctx.translate(x, y)
  
  // 阴影
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)'
  ctx.shadowBlur = 5
  ctx.shadowOffsetX = 2
  ctx.shadowOffsetY = 2
  
  // 图钉主体
  ctx.fillStyle = color
  ctx.strokeStyle = strokeColor
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.bezierCurveTo(-pinWidth, -pinHeight * 0.6, -pinWidth * 0.7, -pinHeight, 0, -pinHeight)
  ctx.bezierCurveTo(pinWidth * 0.7, -pinHeight, pinWidth, -pinHeight * 0.6, 0, 0)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  
  // 内部高光
  ctx.shadowBlur = 0
  ctx.fillStyle = '#fff8e0'
  ctx.beginPath()
  ctx.arc(0, -pinHeight * 0.75, pinWidth * 0.28, 0, Math.PI * 2)
  ctx.fill()
  
  ctx.restore()
}
