/**
 * 聚落生成器 - 灵感来自 Fantasy Map Generator
 * 在兴趣点位置生成程序化的村庄/城镇布局
 */

// 确定性随机数生成器
export function seededRandom(seed) {
  const x = Math.sin(seed * 9999) * 10000
  return x - Math.floor(x)
}

// 基于种子的随机整数
export function seededRandomInt(seed, min, max) {
  return Math.floor(seededRandom(seed) * (max - min + 1)) + min
}

// 聚落类型定义
export const SETTLEMENT_TYPES = {
  VILLAGE: {
    name: 'village',
    minBuildings: 8,
    maxBuildings: 25,
    hasWall: false,
    hasMarket: false,
    hasCastle: false,
    roadWidth: 2,
    buildingSizeRange: [4, 8],
    colors: {
      building: '#8B7355',
      roof: '#5C4033',
      road: '#C4A86C',
      ground: '#90A955'
    }
  },
  TOWN: {
    name: 'town',
    minBuildings: 30,
    maxBuildings: 80,
    hasWall: true,
    hasMarket: true,
    hasCastle: false,
    roadWidth: 3,
    buildingSizeRange: [5, 12],
    colors: {
      building: '#6B5B4F',
      roof: '#4A3728',
      road: '#B8A88A',
      ground: '#C8B89A',
      wall: '#5C5043'
    }
  },
  CITY: {
    name: 'city',
    minBuildings: 100,
    maxBuildings: 300,
    hasWall: true,
    hasMarket: true,
    hasCastle: true,
    roadWidth: 4,
    buildingSizeRange: [6, 15],
    colors: {
      building: '#5C5043',
      roof: '#3D352B',
      road: '#A09080',
      ground: '#B8A898',
      wall: '#4A4238',
      castle: '#3D352B'
    }
  },
  COASTAL: {
    name: 'coastal',
    minBuildings: 15,
    maxBuildings: 50,
    hasWall: false,
    hasMarket: true,
    hasCastle: false,
    hasDock: true,
    roadWidth: 2.5,
    buildingSizeRange: [4, 10],
    colors: {
      building: '#7A6B5A',
      roof: '#5A4A3A',
      road: '#D4C4A0',
      ground: '#E8D8B8',
      dock: '#6A5A4A'
    }
  },
  FOREST: {
    name: 'forest',
    minBuildings: 5,
    maxBuildings: 15,
    hasWall: false,
    hasMarket: false,
    hasCastle: false,
    scattered: true,
    roadWidth: 1.5,
    buildingSizeRange: [3, 6],
    colors: {
      building: '#5A6B4A',
      roof: '#3A4B2A',
      road: '#8A9A6A',
      ground: '#4A6A3A'
    }
  }
}

// 根据POI名称/描述推断聚落类型
export function inferSettlementType(poi) {
  const name = (poi.name || '').toLowerCase()
  const desc = (poi.description || '').toLowerCase()
  const combined = name + ' ' + desc

  if (combined.includes('都') || combined.includes('capital') || combined.includes('王城') || combined.includes('帝都')) {
    return SETTLEMENT_TYPES.CITY
  }
  if (combined.includes('城') || combined.includes('city') || combined.includes('大城')) {
    return SETTLEMENT_TYPES.CITY
  }
  if (combined.includes('港') || combined.includes('port') || combined.includes('海') || combined.includes('coast')) {
    return SETTLEMENT_TYPES.COASTAL
  }
  if (combined.includes('镇') || combined.includes('town')) {
    return SETTLEMENT_TYPES.TOWN
  }
  if (combined.includes('林') || combined.includes('forest') || combined.includes('精灵') || combined.includes('elf')) {
    return SETTLEMENT_TYPES.FOREST
  }
  if (combined.includes('村') || combined.includes('village') || combined.includes('庄')) {
    return SETTLEMENT_TYPES.VILLAGE
  }
  
  // 默认为城镇
  return SETTLEMENT_TYPES.TOWN
}

// 生成建筑物
function generateBuilding(seed, centerX, centerY, sizeRange, rotation = 0) {
  const width = seededRandomInt(seed, sizeRange[0], sizeRange[1])
  const height = seededRandomInt(seed + 1, sizeRange[0], sizeRange[1])
  const offsetX = (seededRandom(seed + 2) - 0.5) * 2
  const offsetY = (seededRandom(seed + 3) - 0.5) * 2
  
  return {
    x: centerX + offsetX,
    y: centerY + offsetY,
    width,
    height,
    rotation: rotation + (seededRandom(seed + 4) - 0.5) * 0.3,
    type: seededRandom(seed + 5) > 0.8 ? 'large' : 'normal'
  }
}

// 生成道路网络（放射状或网格状）
function generateRoads(seed, centerX, centerY, radius, type) {
  const roads = []
  
  if (type.name === 'city' || type.name === 'town') {
    // 放射状主干道
    const numMainRoads = seededRandomInt(seed, 4, 8)
    for (let i = 0; i < numMainRoads; i++) {
      const angle = (i / numMainRoads) * Math.PI * 2 + seededRandom(seed + i) * 0.2
      const length = radius * (0.8 + seededRandom(seed + i + 100) * 0.4)
      roads.push({
        type: 'main',
        points: [
          [centerX, centerY],
          [centerX + Math.cos(angle) * length, centerY + Math.sin(angle) * length]
        ]
      })
    }
    
    // 环形道路
    if (type.name === 'city') {
      const ringRadii = [radius * 0.4, radius * 0.7]
      ringRadii.forEach((r, idx) => {
        const ringPoints = []
        const segments = 24
        for (let i = 0; i <= segments; i++) {
          const angle = (i / segments) * Math.PI * 2
          ringPoints.push([
            centerX + Math.cos(angle) * r,
            centerY + Math.sin(angle) * r
          ])
        }
        roads.push({ type: 'ring', points: ringPoints })
      })
    }
  } else {
    // 简单的主道路
    const angle = seededRandom(seed) * Math.PI * 2
    roads.push({
      type: 'main',
      points: [
        [centerX - Math.cos(angle) * radius, centerY - Math.sin(angle) * radius],
        [centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius]
      ]
    })
    
    // 可能的分叉
    if (seededRandom(seed + 50) > 0.5) {
      const branchAngle = angle + Math.PI / 2
      roads.push({
        type: 'secondary',
        points: [
          [centerX, centerY],
          [centerX + Math.cos(branchAngle) * radius * 0.6, centerY + Math.sin(branchAngle) * radius * 0.6]
        ]
      })
    }
  }
  
  return roads
}

// 生成城墙
function generateWall(seed, centerX, centerY, radius, irregular = true) {
  const points = []
  const segments = 32
  
  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2
    let r = radius
    
    if (irregular) {
      // 添加不规则性
      r *= 0.9 + seededRandom(seed + i * 7) * 0.2
    }
    
    points.push([
      centerX + Math.cos(angle) * r,
      centerY + Math.sin(angle) * r
    ])
  }
  
  // 闭合
  points.push(points[0])
  
  // 生成城门位置
  const gates = []
  const numGates = seededRandomInt(seed + 100, 2, 4)
  for (let i = 0; i < numGates; i++) {
    const gateIndex = Math.floor((i / numGates) * segments + seededRandom(seed + i + 200) * 3)
    gates.push(gateIndex % segments)
  }
  
  return { points, gates }
}

// 主生成函数：生成完整聚落数据
export function generateSettlement(poi, scale = 1) {
  const seed = hashString(poi.name || 'default')
  const type = inferSettlementType(poi)
  
  // 计算聚落大小（基于缩放）
  const baseRadius = type.name === 'city' ? 80 : type.name === 'town' ? 50 : 30
  const radius = baseRadius * scale
  
  const centerX = poi.x
  const centerY = poi.y
  
  // 生成建筑数量
  const numBuildings = seededRandomInt(seed, type.minBuildings, type.maxBuildings)
  
  // 生成道路
  const roads = generateRoads(seed + 1000, centerX, centerY, radius, type)
  
  // 生成建筑物
  const buildings = []
  
  if (type.scattered) {
    // 分散布局（森林村庄）
    for (let i = 0; i < numBuildings; i++) {
      const angle = seededRandom(seed + i * 10) * Math.PI * 2
      const dist = radius * 0.3 + seededRandom(seed + i * 11) * radius * 0.6
      const bx = centerX + Math.cos(angle) * dist
      const by = centerY + Math.sin(angle) * dist
      buildings.push(generateBuilding(seed + i * 100, bx, by, type.buildingSizeRange, angle))
    }
  } else {
    // 沿道路分布
    roads.forEach((road, roadIdx) => {
      if (road.type === 'ring') return // 环形路不放建筑
      
      const buildingsPerRoad = Math.floor(numBuildings / roads.filter(r => r.type !== 'ring').length)
      
      for (let i = 0; i < buildingsPerRoad; i++) {
        const t = (i + 0.5) / buildingsPerRoad
        const roadPoints = road.points
        
        // 在道路点之间插值
        const idx = Math.floor(t * (roadPoints.length - 1))
        const localT = (t * (roadPoints.length - 1)) - idx
        const p1 = roadPoints[idx]
        const p2 = roadPoints[Math.min(idx + 1, roadPoints.length - 1)]
        
        const rx = p1[0] + (p2[0] - p1[0]) * localT
        const ry = p1[1] + (p2[1] - p1[1]) * localT
        
        // 道路两侧偏移
        const dx = p2[0] - p1[0]
        const dy = p2[1] - p1[1]
        const len = Math.sqrt(dx * dx + dy * dy) || 1
        const perpX = -dy / len
        const perpY = dx / len
        
        const side = seededRandom(seed + roadIdx * 1000 + i) > 0.5 ? 1 : -1
        const offset = type.buildingSizeRange[1] + seededRandom(seed + i * 50) * 10
        
        const bx = rx + perpX * offset * side
        const by = ry + perpY * offset * side
        
        buildings.push(generateBuilding(
          seed + roadIdx * 1000 + i * 100,
          bx, by,
          type.buildingSizeRange,
          Math.atan2(dy, dx)
        ))
      }
    })
  }
  
  // 生成城墙（如果有）
  let wall = null
  if (type.hasWall) {
    wall = generateWall(seed + 5000, centerX, centerY, radius * 1.1)
  }
  
  // 生成城堡（如果有）
  let castle = null
  if (type.hasCastle) {
    castle = {
      x: centerX,
      y: centerY - radius * 0.2,
      width: 25 * scale,
      height: 30 * scale,
      towers: [
        { x: -12, y: -15 },
        { x: 12, y: -15 },
        { x: -12, y: 15 },
        { x: 12, y: 15 }
      ]
    }
  }
  
  // 生成码头（如果是港口）
  let dock = null
  if (type.hasDock) {
    const dockAngle = seededRandom(seed + 6000) * Math.PI * 0.5 - Math.PI / 4
    dock = {
      x: centerX + Math.cos(dockAngle) * radius,
      y: centerY + Math.sin(dockAngle) * radius,
      length: 40 * scale,
      angle: dockAngle
    }
  }
  
  // 生成市场（如果有）
  let market = null
  if (type.hasMarket) {
    market = {
      x: centerX + (seededRandom(seed + 7000) - 0.5) * radius * 0.3,
      y: centerY + (seededRandom(seed + 7001) - 0.5) * radius * 0.3,
      radius: 15 * scale
    }
  }
  
  return {
    type,
    center: { x: centerX, y: centerY },
    radius,
    buildings,
    roads,
    wall,
    castle,
    dock,
    market,
    seed
  }
}

// 字符串哈希函数
function hashString(str) {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash
  }
  return Math.abs(hash)
}

// 生成树木群
export function generateTreeCluster(seed, centerX, centerY, radius, density = 0.5) {
  const trees = []
  const numTrees = Math.floor(radius * radius * density * 0.01)
  
  for (let i = 0; i < numTrees; i++) {
    const angle = seededRandom(seed + i * 13) * Math.PI * 2
    const dist = Math.sqrt(seededRandom(seed + i * 17)) * radius
    
    trees.push({
      x: centerX + Math.cos(angle) * dist,
      y: centerY + Math.sin(angle) * dist,
      size: 3 + seededRandom(seed + i * 19) * 4,
      type: seededRandom(seed + i * 23) > 0.7 ? 'pine' : 'deciduous'
    })
  }
  
  return trees
}
