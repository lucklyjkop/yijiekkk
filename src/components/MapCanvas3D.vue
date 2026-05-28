<template>
  <div class="map-wrapper">
    <div 
      ref="containerRef"
      class="map-container-3d"
      @mousedown="handleMouseDown"
      @mousemove="handleMouseMove"
      @mouseup="handleMouseUp"
      @mouseleave="handleMouseLeave"
      @wheel.prevent="handleWheel"
      @touchstart="handleTouchStart"
      @touchmove="handleTouchMove"
      @touchend="handleTouchEnd"
    >
      <!-- WebGL 画布 -->
      <canvas ref="canvasRef" class="map-canvas-3d"></canvas>
      <!-- CSS2D 标签层 (由 Three.js 管理) -->
      <div ref="labelContainerRef" class="label-container"></div>
    </div>
    
    <!-- 时间控制器 -->
    <div class="time-control" @mousedown.stop @touchstart.stop>
      <button class="time-btn" @click="toggleTimePanel" :title="timeMode === 'realtime' ? '当前：跟随现实时间' : `当前：${selectedHour}:00`">
        <i class="fas fa-clock"></i>
        <span class="time-display">{{ timeDisplayText }}</span>
      </button>
      
      <Transition name="fade">
        <div class="time-panel" v-if="showTimePanel">
          <div class="time-panel-header">
            <span>时间设置</span>
            <button class="close-time-panel" @click="showTimePanel = false">
              <i class="fas fa-times"></i>
            </button>
          </div>
          <div class="time-options">
            <button 
              class="time-option" 
              :class="{ active: timeMode === 'realtime' }"
              @click="setTimeMode('realtime')"
            >
              <i class="fas fa-sync-alt"></i>
              <span>跟随现实</span>
            </button>
            <div class="time-slider-container">
              <input 
                type="range" 
                min="0" 
                max="24" 
        step="1" 
                v-model.number="selectedHour"
                @input="setTimeMode('manual')"
                class="time-slider"
              />
              <div class="time-labels">
                <span>0:00</span>
                <span>6:00</span>
                <span>12:00</span>
                <span>18:00</span>
                <span>24:00</span>
              </div>
            </div>
            <div class="time-presets">
              <button v-for="h in [0, 6, 12, 18]" :key="h" 
                class="preset-btn" 
                :class="{ active: timeMode === 'manual' && selectedHour === h }"
                @click="setManualTime(h)"
              >
                {{ h === 0 ? '午夜' : h === 6 ? '日出' : h === 12 ? '正午' : '日落' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </div>
    
    <!-- UI 控制层 (绝对定位) -->
    <div class="zoom-controls" v-if="showZoomControls" @mousedown.stop @touchstart.stop>
      <button class="zoom-btn" @click="zoomIn" title="放大">
        <i class="fas fa-plus"></i>
      </button>
      <div class="zoom-level">{{ Math.round(zoomLevel * 100) }}%</div>
      <button class="zoom-btn" @click="zoomOut" title="缩小">
        <i class="fas fa-minus"></i>
      </button>
      <button class="zoom-btn reset-btn" @click="resetView" title="重置视图">
        <i class="fas fa-compress-arrows-alt"></i>
      </button>
      
      <!-- 视图模式切换 -->
      <button 
        class="zoom-btn view-mode-btn" 
        @click="toggleViewMode" 
        :title="viewMode === 'rotate' ? '当前：旋转模式 (点击切换为平移)' : '当前：平移模式 (点击切换为旋转)'"
      >
        <i :class="viewMode === 'rotate' ? 'fas fa-sync-alt' : 'fas fa-arrows-alt'"></i>
      </button>
      
      <button v-if="showSettingsControl" class="zoom-btn settings-btn" @click="$emit('settings-click')" title="地图设置">
        <i class="fas fa-cog"></i>
      </button>
    </div>

    <div class="scale-ruler" v-if="showScaleRuler">
      <div class="ruler-line"></div>
      <span class="ruler-text">{{ scaleRulerText }}</span>
    </div>

    <div class="coord-display" v-if="showCoordinates && hoveredPosition">
      <i class="fas fa-crosshairs"></i>
      <span>{{ Math.round(hoveredPosition.x) }}, {{ Math.round(hoveredPosition.y) }}</span>
    </div>
    
    <!-- 悬浮提示 -->
    <div 
      class="hover-tooltip" 
      v-if="hoveredRegion && viewMode === 'pan'"
      :style="hoverTooltipStyle"
    >
      <div class="tooltip-name">{{ hoveredRegion.name }}</div>
    </div>
    
    <!-- 加载进度指示器 -->
    <Transition name="fade">
      <div class="loading-overlay" v-if="isLoading">
        <div class="loading-content">
          <div class="loading-spinner"></div>
          <div class="loading-text">正在生成地形...</div>
          <div class="loading-progress">
            <div class="loading-progress-bar" :style="{ width: loadingProgress + '%' }"></div>
          </div>
          <div class="loading-percent">{{ loadingProgress }}%</div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, computed, nextTick, shallowRef } from 'vue'
import { useNotification } from '../composables/useNotification'
import * as THREE from 'three'
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js'
import { createNoise2D } from 'simplex-noise'

const props = defineProps({
  mapData: { type: Object, required: true },
  selectedPoint: { type: Object, default: null },
  selectedLabel: { type: String, default: '' },
  selectedPopupData: { type: Object, default: null },
  playerPoint: { type: Object, default: null },
  npcs: { type: Object, default: () => ({}) },
  worldEvents: { type: Array, default: () => [] },
  showZoomControls: { type: Boolean, default: true },
  showScaleRuler: { type: Boolean, default: true },
  showCoordinates: { type: Boolean, default: true },
  showSettingsControl: { type: Boolean, default: false },
  minZoom: { type: Number, default: 0.2 },
  maxZoom: { type: Number, default: 4 },
  initialZoom: { type: Number, default: 0.8 }
})

const emit = defineEmits(['click', 'select-region', 'hover-region', 'settings-click', 'selected-popup-confirm', 'selected-popup-close'])

const { showNotification } = useNotification()

// Refs
const containerRef = ref(null)
const canvasRef = ref(null)
const labelContainerRef = ref(null)

// Three.js 核心对象
const scene = shallowRef(null)
const camera = shallowRef(null)
const renderer = shallowRef(null)
const labelRenderer = shallowRef(null)
const raycaster = shallowRef(null)
const mouse = ref(new THREE.Vector2())

// 场景对象组
const mapGroup = shallowRef(null)
const terrainGroup = shallowRef(null) // 地形网格
const staticGroup = shallowRef(null)  // 静态物体 (城镇, 边界线, 标签)
const dynamicGroup = shallowRef(null) // 动态物体 (玩家标记, 选中标记)

const lightsGroup = shallowRef(null)

// 缓存场景对象引用（避免每帧查找）
const oceanMesh = shallowRef(null)
const starsMesh = shallowRef(null)
const poiColliderMesh = shallowRef(null)

const ambientLight = shallowRef(null)
const mainDirectionalLight = shallowRef(null)

// 时间控制
const showTimePanel = ref(false)
const timeMode = ref('realtime') // 'realtime' | 'manual'
const selectedHour = ref(12)

const timeDisplayText = computed(() => {
  if (timeMode.value === 'realtime') {
    const now = new Date()
    return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
  }
  return `${selectedHour.value}:00`
})

function toggleTimePanel() {
  showTimePanel.value = !showTimePanel.value
}

function setTimeMode(mode) {
  timeMode.value = mode
  updateDayNightCycleManual()
}

function setManualTime(hour) {
  selectedHour.value = hour
  timeMode.value = 'manual'
  updateDayNightCycleManual()
}

// 噪声生成器
const seedPRNG = (seed) => {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}
// 使用固定种子初始化噪声生成器，确保每次打开地图地形一致
const noise2D = createNoise2D(seedPRNG(1337))

// 状态
const zoomLevel = ref(props.initialZoom)
const viewMode = ref('rotate') // 'rotate' | 'pan'
const isDragging = ref(false)
const touchCount = ref(0)
const lastPinchDistance = ref(0)
const touchStartTime = ref(0)
const touchStartPos = ref({ x: 0, y: 0 })
const dragStartPos = ref({ x: 0, y: 0 })

// 摄像机/视角控制
const rotation = ref({ x: -0.6, y: 0 }) // 俯仰角, 旋转角
const targetRotation = ref({ x: -0.6, y: 0 })
const panOffset = ref({ x: 0, z: 0 })
const targetPan = ref({ x: 0, z: 0 })

// 交互反馈
const hoveredRegion = ref(null)
const hoveredPosition = ref(null)
const hoverScreenPos = ref({ x: 0, y: 0 })

// 缓存
const isLoading = ref(false)
const loadingProgress = ref(0)
let loadingAbortController = null

const dayNightInterval = ref(null)
let animationFrameId = null
let resizeObserver = null
let initRetryFrameId = null
let staticMapUpdateFrameId = null
let dynamicMarkersUpdateFrameId = null
let hasInitialized = false
let lastRenderTimestamp = 0
const MIN_CONTAINER_SIZE = 64
const TARGET_RENDER_INTERVAL = 1000 / 40
const MAX_TERRAIN_HEIGHT_CACHE_SIZE = 4096
const regionHeights = new Map() // 缓存区域中心高度
const terrainHeightCache = new Map()

// === 性能优化：标签LOD + 视锥剔除 ===
// lodLabels 存储 { label, parentGroup, isAttached, lodLevel, worldX, worldY, worldZ }
// 隐藏的标签会从场景图中物理移除，确保 CSS2DRenderer 不遍历它们
let lodLabels = []
const LOD_ZOOM_THRESHOLDS = { poi: 1.0, sub: 0.5 } // zoom >= 阈值时显示对应层级
const _frustum = new THREE.Frustum()
const _projScreenMatrix = new THREE.Matrix4()
const _labelWorldPos = new THREE.Vector3()
let lastLodZoom = -1

// === 性能优化：空闲降帧 ===
let isUserInteracting = false
let idleTimeoutId = null
const IDLE_TIMEOUT_MS = 2000

// === 性能优化：getTerrainHeight 复用对象 ===
const _terrainOrigin = new THREE.Vector3()
const _terrainDir = new THREE.Vector3(0, -1, 0)

// 计算属性
const scaleRulerText = computed(() => {
  const rulerLengthPx = 100
  const rulerLengthMeters = (rulerLengthPx * 15) / zoomLevel.value
  return `${Math.round(rulerLengthMeters)} km`
})

const hoverTooltipStyle = computed(() => ({
  left: `${hoverScreenPos.value.x + 15}px`,
  top: `${hoverScreenPos.value.y - 15}px`
}))

function normalizeCoordValue(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return ''
  return Math.round(num * 10) / 10
}

function buildPointSignature(point) {
  if (!point) return ''
  return `${normalizeCoordValue(point.x)},${normalizeCoordValue(point.y)}`
}

const dynamicMarkersSignature = computed(() => {
  const npcSignature = Object.entries(props.npcs || {})
    .map(([npcId, npc]) => {
      const point = npc?.location?.coordinates || npc?.地点?.coordinates || npc?.coordinates
      const x = normalizeCoordValue(point?.x)
      const y = normalizeCoordValue(point?.y)
      if (x === '' || y === '') return ''
      return `${npcId}:${x},${y}:${getNPCDisplayName(npc, npcId)}`
    })
    .filter(Boolean)
    .sort()
    .join('|')

  const worldEventSignature = (Array.isArray(props.worldEvents) ? props.worldEvents : [])
    .map((worldEvent, index) => {
      const coords = worldEvent?.coordinates || worldEvent?.coords || {}
      const x = normalizeCoordValue(coords.x)
      const y = normalizeCoordValue(coords.y)
      if (x === '' || y === '') return ''
      return `${worldEvent?.id || index}:${x},${y}:${worldEvent?.name || ''}:${worldEvent?.icon || ''}`
    })
    .filter(Boolean)
    .sort()
    .join('|')

  return [
    buildPointSignature(props.playerPoint),
    buildPointSignature(props.selectedPoint),
    typeof props.selectedLabel === 'string' ? props.selectedLabel.trim() : '',
    npcSignature,
    worldEventSignature
  ].join('||')
})

// 种子随机数生成器 (保证城镇生成一致性)
class SeededRandom {
  constructor(seed) {
    this.seed = seed % 2147483647
    if (this.seed <= 0) this.seed += 2147483646
  }
  next() {
    this.seed = (this.seed * 16807) % 2147483647
    return (this.seed - 1) / 2147483646
  }
  range(min, max) {
    return min + this.next() * (max - min)
  }
}

// ========== 初始化 ==========

function initThreeJS() {
  if (hasInitialized) return false

  const container = containerRef.value
  if (!container) return false
  
  const width = container.clientWidth
  const height = container.clientHeight
  if (width < MIN_CONTAINER_SIZE || height < MIN_CONTAINER_SIZE) return false

  hasInitialized = true

  // 1. 场景
  scene.value = new THREE.Scene()
  scene.value.background = new THREE.Color(0x0f1724)
  scene.value.fog = new THREE.FogExp2(0x0f1724, 0.00012)

  // 2. 相机
  camera.value = new THREE.PerspectiveCamera(45, width / height, 10, 15000)
  
  // 3. WebGL 渲染器 - 优化抗锯齿
  renderer.value = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: window.devicePixelRatio < 2, // 高DPI屏幕不需要抗锯齿
    alpha: false, // 不需要透明背景
    logarithmicDepthBuffer: false, // 关闭对数深度缓冲，提升性能
    powerPreference: 'high-performance'
  })
  renderer.value.setSize(width, height)
  renderer.value.setPixelRatio(Math.min(window.devicePixelRatio, 2)) // 限制最大像素比为2
  renderer.value.shadowMap.enabled = true
  renderer.value.shadowMap.type = THREE.PCFShadowMap // 使用更快的阴影类型
  renderer.value.toneMapping = THREE.ACESFilmicToneMapping
  renderer.value.toneMappingExposure = 1.2

  // 4. CSS2D 渲染器
  labelRenderer.value = new CSS2DRenderer()
  labelRenderer.value.setSize(width, height)
  labelRenderer.value.domElement.style.position = 'absolute'
  labelRenderer.value.domElement.style.top = '0px'
  labelRenderer.value.domElement.style.pointerEvents = 'auto'
  labelContainerRef.value.appendChild(labelRenderer.value.domElement)

  // 5. 交互工具
  raycaster.value = new THREE.Raycaster()

  // 6. 场景图结构
  mapGroup.value = new THREE.Group()
  terrainGroup.value = new THREE.Group()
  staticGroup.value = new THREE.Group()
  dynamicGroup.value = new THREE.Group()
  lightsGroup.value = new THREE.Group()
  
  mapGroup.value.add(terrainGroup.value)
  mapGroup.value.add(staticGroup.value)
  mapGroup.value.add(dynamicGroup.value)
  scene.value.add(mapGroup.value)
  scene.value.add(lightsGroup.value)

  // 7. 环境
  setupLights()
  setupOcean()
  setupStars()

  // 8. 创建内容
  // 异步创建地图内容
  createStaticMapContentAsync()

  // 初始化视角到玩家位置
  if (props.playerPoint) {
    focusOnPlayer()
  }

  // 9. 启动循环
  animate()
  return true
}

function initWhenContainerReady() {
  if (hasInitialized) return

  const container = containerRef.value
  if (!container) return

  if (container.clientWidth < MIN_CONTAINER_SIZE || container.clientHeight < MIN_CONTAINER_SIZE) {
    if (initRetryFrameId !== null) return
    initRetryFrameId = requestAnimationFrame(() => {
      initRetryFrameId = null
      initWhenContainerReady()
    })
    return
  }

  initThreeJS()
}

function setupLights() {
  ambientLight.value = new THREE.AmbientLight(0x405060, 1.0)
  lightsGroup.value.add(ambientLight.value)

  mainDirectionalLight.value = new THREE.DirectionalLight(0xddeeff, 1.5)
  mainDirectionalLight.value.position.set(1000, 2000, 1500)
  mainDirectionalLight.value.castShadow = true
  mainDirectionalLight.value.shadow.mapSize.width = 2048  // 降低阴影贴图分辨率
  mainDirectionalLight.value.shadow.mapSize.height = 2048
  mainDirectionalLight.value.shadow.camera.near = 100
  mainDirectionalLight.value.shadow.camera.far = 8000
  mainDirectionalLight.value.shadow.bias = -0.0003
  mainDirectionalLight.value.shadow.normalBias = 0.02
  const d = 5000
  mainDirectionalLight.value.shadow.camera.left = -d
  mainDirectionalLight.value.shadow.camera.right = d
  mainDirectionalLight.value.shadow.camera.top = d
  mainDirectionalLight.value.shadow.camera.bottom = -d
  lightsGroup.value.add(mainDirectionalLight.value)

  const fillLight = new THREE.DirectionalLight(0xffaa55, 0.4)
  fillLight.position.set(-1000, 500, -1000)
  lightsGroup.value.add(fillLight)
  
  // 半球光，增加环境感
  const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x3d5c5c, 0.4)
  lightsGroup.value.add(hemiLight)

  updateDayNightCycleManual()
}

function updateDayNightCycleManual() {
  let hours
  if (timeMode.value === 'realtime') {
    const now = new Date()
    hours = now.getHours() + now.getMinutes() / 60
  } else {
    hours = selectedHour.value
  }
  
  applyTimeOfDay(hours)
}

function applyTimeOfDay(hours) {
  let intensity = 1.0
  let color = new THREE.Color(0xddeeff)
  let ambientColor = new THREE.Color(0x405060)
  let ambientIntensity = 1.0
  let bgColor = new THREE.Color(0x0f1724)

  if (hours >= 5 && hours < 7) {
    // 黎明
    const t = (hours - 5) / 2
    intensity = 0.4 + t * 0.8
    color.setHSL(0.08, 0.6, 0.7 + t * 0.2)
    ambientColor.setHSL(0.08, 0.3, 0.2 + t * 0.3)
    ambientIntensity = 0.6 + t * 0.4
    bgColor.setHSL(0.6, 0.4, 0.05 + t * 0.1)
  } else if (hours >= 7 && hours < 17) {
    // 白天
    const t = Math.sin((hours - 7) / 10 * Math.PI)
    intensity = 1.2 + t * 0.4
    color.setHSL(0.15, 0.1, 0.95)
    ambientColor.setHSL(0.55, 0.15, 0.65 + t * 0.15)
    ambientIntensity = 1.0 + t * 0.2
    bgColor.setHSL(0.58, 0.5, 0.15 + t * 0.15)
  } else if (hours >= 17 && hours < 19) {
    // 黄昏
    const t = (hours - 17) / 2
    intensity = 1.2 - t * 0.6
    color.setHSL(0.05, 0.7, 0.6 - t * 0.2)
    ambientColor.setHSL(0.05, 0.4, 0.4 - t * 0.2)
    ambientIntensity = 1.0 - t * 0.3
    bgColor.setHSL(0.02, 0.5, 0.12 - t * 0.05)
  } else {
    // 夜晚
    intensity = 0.3
    color.setHSL(0.65, 0.5, 0.3)
    ambientColor.setHSL(0.65, 0.3, 0.12)
    ambientIntensity = 0.5
    bgColor.setHSL(0.65, 0.4, 0.02)
  }

  if (mainDirectionalLight.value) {
    mainDirectionalLight.value.intensity = intensity
    mainDirectionalLight.value.color.copy(color)
  }
  if (ambientLight.value) {
    ambientLight.value.color.copy(ambientColor)
    ambientLight.value.intensity = ambientIntensity
  }
  if (scene.value) {
    scene.value.background.copy(bgColor)
    scene.value.fog.color.copy(bgColor)
  }
}

function setupOcean() {
  // 海洋 - 降低分辨率提升性能 (80x80 -> 40x40)
  const geometry = new THREE.PlaneGeometry(40000, 40000, 40, 40)
  const positions = geometry.attributes.position.array
  
  // 初始波浪 - 降低振幅
  for(let i=0; i<positions.length; i+=3) {
    const x = positions[i]
    const y = positions[i+1]
    const wave1 = Math.sin(x*0.001) * 8
    const wave2 = Math.cos(y*0.001) * 8
    const wave3 = Math.sin(x*0.005 + y*0.005) * 3
    positions[i+2] = wave1 + wave2 + wave3
  }
  geometry.computeVertexNormals()

  const material = new THREE.MeshStandardMaterial({
    color: 0x1a8ccc,
    emissive: 0x001525,
    roughness: 0.1,
    metalness: 0.6,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide
  })

  const ocean = new THREE.Mesh(geometry, material)
  ocean.rotation.x = -Math.PI / 2
  ocean.position.y = -50 // 降低海平面位置，防止穿模
  ocean.receiveShadow = true
  scene.value.add(ocean)
  oceanMesh.value = ocean // 缓存引用
  
  // 深海底层
  const deepOcean = new THREE.Mesh(
    new THREE.PlaneGeometry(40000, 40000),
    new THREE.MeshBasicMaterial({ color: 0x010305 })
  )
  deepOcean.rotation.x = -Math.PI / 2
  deepOcean.position.y = -300
  scene.value.add(deepOcean)
}

function setupStars() {
  const geo = new THREE.BufferGeometry()
  const count = 2000
  const pos = new Float32Array(count * 3)
  for(let i=0; i<count*3; i+=3) {
    pos[i] = (Math.random()-0.5) * 25000
    pos[i+1] = Math.random() * 6000 + 1500
    pos[i+2] = (Math.random()-0.5) * 25000
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const mat = new THREE.PointsMaterial({ 
    color: 0xffffff, 
    size: 1.5, 
    sizeAttenuation: false, 
    transparent: true, 
    opacity: 0.9 
  })
  const stars = new THREE.Points(geo, mat)
  scene.value.add(stars)
  starsMesh.value = stars // 缓存引用
}

// ========== 地图内容管理 ==========

// 异步创建地图内容，避免阻塞主线程
async function createStaticMapContentAsync() {
  if (!props.mapData) return

  // 取消之前的加载任务
  if (loadingAbortController) {
    loadingAbortController.abort()
  }
  loadingAbortController = new AbortController()
  const signal = loadingAbortController.signal

  isLoading.value = true
  loadingProgress.value = 0

  // 先清理未挂载到场景的LOD标签（clearGroup只清理已挂载的）
  for (const entry of lodLabels) {
    if (!entry.isAttached && entry.label) {
      // 未挂载的标签需要手动移除DOM元素
      if (entry.label.element && entry.label.element.parentNode) {
        entry.label.element.parentNode.removeChild(entry.label.element)
      }
    }
  }
  lodLabels.length = 0
  
  clearGroup(terrainGroup.value)
  clearGroup(staticGroup.value)
  
  poiColliderMesh.value = null
  
  regionHeights.clear()

  const mapW = props.mapData?.width || 5000
  const mapH = props.mapData?.height || 3500
  const offX = -mapW / 2
  const offZ = -mapH / 2

  const mainRegions = props.mapData.main_regions || []
  const subRegions = props.mapData.sub_regions || []
  const pois = props.mapData.points_of_interest || []
  
  // 重新计算总任务数：地形 + 边界 + POI收集 + 建筑批量创建
  const totalTasks = mainRegions.length + subRegions.length + 2 // +2 for POI collection and instancing
  let completedTasks = 0

  const updateProgress = () => {
    completedTasks++
    loadingProgress.value = Math.round((completedTasks / totalTasks) * 100)
  }

  // 分批处理函数 - 每帧处理一批
  const processInBatches = async (items, processor, batchSize = 1) => {
    for (let i = 0; i < items.length; i += batchSize) {
      if (signal.aborted) throw new Error('Aborted')
      
      const batch = items.slice(i, i + batchSize)
      batch.forEach(processor)
      updateProgress()
      
      // 让出主线程
      await new Promise(resolve => requestAnimationFrame(resolve))
    }
  }

  try {
    // 1. 分批生成地形 (最耗时)
    await processInBatches(mainRegions, (region) => createRegionTerrain(region, offX, offZ), 1)

    // 2. 分批生成子区域边界
    await processInBatches(subRegions, (region) => createSubRegionBorder(region, offX, offZ), 3)

    // 3. 收集所有 POI 建筑数据（不创建mesh，只计算位置）
    if (signal.aborted) throw new Error('Aborted')
    const buildingData = collectAllBuildingData(pois, offX, offZ)
    updateProgress()
    
    await new Promise(resolve => requestAnimationFrame(resolve))
    
    // 4. 使用 InstancedMesh 批量创建所有建筑
    if (signal.aborted) throw new Error('Aborted')
    createBuildingsInstanced(buildingData, pois, offX, offZ)
    updateProgress()

    // 5. 更新动态标记
    updateDynamicMarkers()
    
    // 6. 立即执行标签LOD+视野剔除（确保初始状态就只显示视野内的标签）
    updateLabelVisibility()
    
    isLoading.value = false
    loadingProgress.value = 100
  } catch (e) {
    if (e.message !== 'Aborted') {
      console.error('Map loading error:', e)
      showNotification('地图加载出错', 'error')
    }
    isLoading.value = false
  }
}

// ========== 城镇类型和建筑模板系统 ==========

// 城镇类型定义
const TOWN_TYPES = {
  // 普通村庄 - 小型、分散
  village: {
    buildingColor: 0x8d6e63,  // 棕色木屋
    roofColor: 0x5d4037,      // 深棕屋顶
    keywords: ['村', '庄', '屯', '寨', '营'],
    layouts: [
      // 散落式
      [
        { dx: 0, dz: 0, size: 10, height: 12 },
        { dx: -18, dz: 5, size: 8, height: 10 },
        { dx: 15, dz: -8, size: 9, height: 11 },
        { dx: 5, dz: 18, size: 7, height: 9 },
      ],
      // 围合式
      [
        { dx: 0, dz: 0, size: 11, height: 14 },
        { dx: -15, dz: -10, size: 8, height: 10 },
        { dx: 15, dz: -10, size: 8, height: 10 },
        { dx: -10, dz: 15, size: 7, height: 9 },
        { dx: 10, dz: 15, size: 7, height: 9 },
      ],
    ]
  },
  
  // 城镇/城市 - 密集、高大
  city: {
    buildingColor: 0x9e9e9e,  // 石灰色
    roofColor: 0x607d8b,      // 青灰色
    keywords: ['城', '都', '京', '府'],
    layouts: [
      // 中心广场式
      [
        { dx: 0, dz: 0, size: 16, height: 28 },  // 中心大建筑
        { dx: -22, dz: 0, size: 12, height: 20 },
        { dx: 22, dz: 0, size: 12, height: 20 },
        { dx: 0, dz: -22, size: 11, height: 18 },
        { dx: 0, dz: 22, size: 11, height: 18 },
        { dx: -18, dz: -18, size: 10, height: 16 },
        { dx: 18, dz: -18, size: 10, height: 16 },
        { dx: -18, dz: 18, size: 10, height: 16 },
        { dx: 18, dz: 18, size: 10, height: 16 },
      ],
    ]
  },
  
  // 要塞/关隘 - 方正、高墙
  fortress: {
    buildingColor: 0x78909c,  // 蓝灰色石头
    roofColor: 0x455a64,      // 深蓝灰
    keywords: ['关', '塞', '堡', '垒', '隘', '门', '台'],
    layouts: [
      // 方形要塞
      [
        { dx: 0, dz: 0, size: 18, height: 30 },  // 主塔
        { dx: -25, dz: -25, size: 10, height: 22 }, // 角楼
        { dx: 25, dz: -25, size: 10, height: 22 },
        { dx: -25, dz: 25, size: 10, height: 22 },
        { dx: 25, dz: 25, size: 10, height: 22 },
        { dx: 0, dz: -28, size: 14, height: 18 },  // 城门楼
      ],
    ]
  },
  
  // 港口/码头 - 靠水、仓库
  port: {
    buildingColor: 0xa1887f,  // 浅棕色
    roofColor: 0x6d4c41,      // 红棕色
    keywords: ['港', '码头', '渡', '津', '浦', '湾'],
    layouts: [
      // 沿岸式
      [
        { dx: 0, dz: 0, size: 14, height: 16 },
        { dx: -25, dz: 5, size: 16, height: 12 },  // 仓库（宽矮）
        { dx: 25, dz: 5, size: 16, height: 12 },
        { dx: -12, dz: -18, size: 10, height: 14 },
        { dx: 12, dz: -18, size: 10, height: 14 },
      ],
    ]
  },
  
  // 神殿/宗教场所 - 高塔、庄严
  temple: {
    buildingColor: 0xfff8e1,  // 米白色
    roofColor: 0xffc107,      // 金色
    keywords: ['殿', '庙', '寺', '观', '祠', '坛', '塔'],
    layouts: [
      // 对称式
      [
        { dx: 0, dz: 0, size: 14, height: 35 },  // 主殿/塔
        { dx: -20, dz: 15, size: 10, height: 18 },
        { dx: 20, dz: 15, size: 10, height: 18 },
        { dx: 0, dz: 25, size: 12, height: 14 },
      ],
    ]
  },
  
  // 酒庄/农场 - 田园风
  farm: {
    buildingColor: 0xbcaaa4,  // 浅灰棕
    roofColor: 0x8d6e63,      // 棕色
    keywords: ['庄', '园', '坊', '场', '酒', '农', '牧'],
    layouts: [
      [
        { dx: 0, dz: 0, size: 14, height: 14 },  // 主屋
        { dx: -22, dz: 0, size: 18, height: 10 }, // 谷仓（大而矮）
        { dx: 18, dz: -12, size: 8, height: 10 },
        { dx: 18, dz: 12, size: 8, height: 10 },
      ],
    ]
  },
  
  // 默认 - 普通定居点
  default: {
    buildingColor: 0x8d6e63,
    roofColor: 0x5d4037,
    keywords: [],
    layouts: [
      [
        { dx: 0, dz: 0, size: 11, height: 15 },
        { dx: -16, dz: 8, size: 9, height: 12 },
        { dx: 16, dz: -6, size: 9, height: 12 },
        { dx: 0, dz: -16, size: 8, height: 11 },
      ],
    ]
  }
}

// 根据 POI 名称判断城镇类型
function getTownType(poiName) {
  for (const [type, config] of Object.entries(TOWN_TYPES)) {
    if (type === 'default') continue
    for (const keyword of config.keywords) {
      if (poiName.includes(keyword)) {
        return type
      }
    }
  }
  return 'default'
}

// 收集所有建筑物数据 - 使用预定义模板，每个POI只查询一次地形高度
function collectAllBuildingData(pois, offX, offZ) {
  // 按城镇类型分组存储建筑数据
  const buildingsByType = {}
  const roofsByType = {}
  const poiHeights = new Map() // 缓存每个POI的地形高度
  
  // 初始化每种类型的数组
  for (const type of Object.keys(TOWN_TYPES)) {
    buildingsByType[type] = []
    roofsByType[type] = []
  }
  
  for (let p = 0; p < pois.length; p++) {
    const poi = pois[p]
    const x = poi.x + offX
    const z = poi.y + offZ
    
    // 每个POI只查询一次中心点地形高度
    const baseY = getTerrainHeight(x, z)
    poiHeights.set(poi, { x, z, y: baseY }) // 缓存位置和高度
    
    if (baseY <= 0) continue // 跳过水下的POI
    
    // 根据POI名称判断城镇类型
    const townType = getTownType(poi.name)
    const typeConfig = TOWN_TYPES[townType]
    
    // 选择该类型的一个布局模板
    const layouts = typeConfig.layouts
    const layoutIndex = stringHash(poi.name) % layouts.length
    const template = layouts[layoutIndex]
    
    // 根据POI名称计算一个旋转角度，让村庄朝向有变化
    const rotAngle = (stringHash(poi.name + 'rot') % 360) * Math.PI / 180
    const cos = Math.cos(rotAngle)
    const sin = Math.sin(rotAngle)
    
    // 应用模板中的每个建筑
    for (const b of template) {
      // 旋转偏移
      const rdx = b.dx * cos - b.dz * sin
      const rdz = b.dx * sin + b.dz * cos
      
      buildingsByType[townType].push({
        x: x + rdx,
        y: baseY + b.height / 2,
        z: z + rdz,
        size: b.size,
        height: b.height
      })
      
      roofsByType[townType].push({
        x: x + rdx,
        y: baseY + b.height + b.size * 0.25,
        z: z + rdz,
        size: b.size
      })
    }
  }
  
  return { buildingsByType, roofsByType, poiHeights }
}

// 使用 InstancedMesh 批量创建建筑物
function createBuildingsInstanced(data, pois, offX, offZ) {
  const { buildingsByType, roofsByType, poiHeights } = data
  
  // 共享的碰撞体几何体和材质（避免重复创建）
  const colliderGeo = new THREE.CylinderGeometry(20, 20, 60, 6)
  const colliderMat = new THREE.MeshBasicMaterial({ visible: false })
  
  // 共享的几何体
  const houseGeo = new THREE.BoxGeometry(1, 1, 1)
  const roofGeo = new THREE.ConeGeometry(0.8, 0.5, 4)
  
  // 复用的矩阵变量
  const position = new THREE.Vector3()
  const quaternion = new THREE.Quaternion()
  const roofQuaternion = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4)
  const scale = new THREE.Vector3()
  const matrix = new THREE.Matrix4()
  
  // 为每种城镇类型创建 InstancedMesh
  for (const [type, typeConfig] of Object.entries(TOWN_TYPES)) {
    const buildings = buildingsByType[type]
    const roofs = roofsByType[type]
    
    if (buildings && buildings.length > 0) {
      // 创建该类型的房屋 InstancedMesh
      const houseMat = new THREE.MeshStandardMaterial({ color: typeConfig.buildingColor })
      const houseMesh = new THREE.InstancedMesh(houseGeo, houseMat, buildings.length)
      houseMesh.castShadow = true
      houseMesh.receiveShadow = true
      
      buildings.forEach((b, i) => {
        position.set(b.x, b.y, b.z)
        scale.set(b.size, b.height, b.size)
        matrix.compose(position, quaternion, scale)
        houseMesh.setMatrixAt(i, matrix)
      })
      houseMesh.instanceMatrix.needsUpdate = true
      staticGroup.value.add(houseMesh)
    }
    
    if (roofs && roofs.length > 0) {
      // 创建该类型的屋顶 InstancedMesh
      const roofMat = new THREE.MeshStandardMaterial({ color: typeConfig.roofColor })
      const roofMesh = new THREE.InstancedMesh(roofGeo, roofMat, roofs.length)
      roofMesh.castShadow = true
      
      roofs.forEach((r, i) => {
        position.set(r.x, r.y, r.z)
        scale.set(r.size, r.size, r.size)
        matrix.compose(position, roofQuaternion, scale)
        roofMesh.setMatrixAt(i, matrix)
      })
      roofMesh.instanceMatrix.needsUpdate = true
      staticGroup.value.add(roofMesh)
    }
  }
  
  // 收集有效 POI 并使用 InstancedMesh 合并所有碰撞体（减少 draw call）
  const validPois = []
  for (let i = 0; i < pois.length; i++) {
    const cached = poiHeights.get(pois[i])
    if (cached && cached.y > 0) validPois.push({ poi: pois[i], ...cached })
  }
  
  if (validPois.length > 0) {
    // 单个 InstancedMesh 替代 N 个独立碰撞体 mesh
    const colliderInstancedMesh = new THREE.InstancedMesh(colliderGeo, colliderMat, validPois.length)
    colliderInstancedMesh.userData = { type: 'poi-colliders', poiDataArray: [] }
    
    const cPos = new THREE.Vector3()
    const cQuat = new THREE.Quaternion()
    const cScl = new THREE.Vector3(1, 1, 1)
    const cMat = new THREE.Matrix4()
    
    for (let i = 0; i < validPois.length; i++) {
      const { poi, x, z, y } = validPois[i]
      cPos.set(x, y + 30, z)
      cMat.compose(cPos, cQuat, cScl)
      colliderInstancedMesh.setMatrixAt(i, cMat)
      colliderInstancedMesh.userData.poiDataArray.push(poi)
    }
    colliderInstancedMesh.instanceMatrix.needsUpdate = true
    staticGroup.value.add(colliderInstancedMesh)
    poiColliderMesh.value = colliderInstancedMesh
    
    // 为每个有效 POI 创建标签
    for (const { poi, x, z, y } of validPois) {
      createCSSLabel(poi.name, x, y + 55, z, 'poi-label', staticGroup.value)
    }
  }
}

// 保留同步版本供 watch 使用（但实际调用异步版本）
function createStaticMapContent() {
  createStaticMapContentAsync()
}

function updateDynamicMarkers() {
  clearGroup(dynamicGroup.value)
  
  const mapW = props.mapData?.width || 5000
  const mapH = props.mapData?.height || 3500
  const offX = -mapW / 2
  const offZ = -mapH / 2

  if (props.playerPoint) createPlayerMarker(props.playerPoint, offX, offZ)
  if (props.selectedPoint) createSelectedMarker(props.selectedPoint, offX, offZ, props.selectedPopupData)

  // 渲染 NPC
  if (props.npcs) {
    Object.entries(props.npcs).forEach(([npcId, npc]) => {
      if (npc?.location?.coordinates || npc?.地点?.coordinates || npc?.coordinates) {
        createNPCMarker(npcId, npc, offX, offZ)
      }
    })
  }

  // 渲染世界事件
  if (Array.isArray(props.worldEvents)) {
    props.worldEvents.forEach((worldEvent, index) => {
      createWorldEventMarker(worldEvent, index, offX, offZ)
    })
  }
}

// 生成单个区域的地形 - 优化边界平滑
function createRegionTerrain(region, offX, offZ) {
  if (!region.points || region.points.length < 3) return

  const polygon = region.points.map(p => new THREE.Vector2(p[0] + offX, -(p[1] + offZ)))
  const bounds = getBounds(polygon)
  const width = bounds.maxX - bounds.minX
  const height = bounds.maxY - bounds.minY
  
  // 动态分辨率 - 根据区域大小调整，大区域用较低分辨率
  const area = width * height
  const resolution = area > 2000000 ? 20 : area > 500000 ? 15 : 10
  const segW = Math.max(20, Math.min(80, Math.floor(width / resolution)))
  const segH = Math.max(20, Math.min(80, Math.floor(height / resolution)))
  
  const geometry = new THREE.BufferGeometry()
  const vertices = []
  const colors = []
  const indices = []
  const vertexData = [] // 存储每个顶点的状态
  
  // 颜色定义 - 预创建，避免在循环中创建
  const cBeach = new THREE.Color(0xddd4a8)
  const cGrass = new THREE.Color(0x6b9c52)
  const cForest = new THREE.Color(0x3d6830)
  const cRock = new THREE.Color(0x787878)
  const cSnow = new THREE.Color(0xf8f8f8)
  const tempColor = new THREE.Color() // 临时颜色对象，复用
  const point2D = new THREE.Vector2() // 复用的2D点

  for (let z = 0; z <= segH; z++) {
    for (let x = 0; x <= segW; x++) {
      const u = x / segW
      const v = z / segH
      const wx = bounds.minX + u * width
      const wz = -(bounds.minY + v * height)
      
      point2D.set(wx, -wz)
      const isInside = isPointInPolygon(point2D, polygon)
      
      // 只对内部点计算边缘距离（优化：外部点不需要）
      let edgeDist = 0
      if (isInside) {
        edgeDist = getDistToEdge(point2D, polygon)
      }
      
      let wy = -80 // 默认在海平面以下
      tempColor.setHex(0x1a5080)
      let r = tempColor.r, g = tempColor.g, b = tempColor.b
      
      if (isInside) {
        
        // 计算边缘衰减因子 - 使用更平滑的过渡
        const coastWidth = 120
        let edgeFactor = 1
        if (edgeDist < coastWidth) {
          // 使用平滑的三次曲线
          const t = edgeDist / coastWidth
          edgeFactor = t * t * (3 - 2 * t) // smoothstep
        }
        
        // 计算地形高度
        let h = noise2D(wx * 0.0008, wz * 0.0008) * 60
        h += noise2D(wx * 0.003, wz * 0.003) * 25
        h += noise2D(wx * 0.012, wz * 0.012) * 8
        
        // 山脉
        const mount = noise2D(wx * 0.0003 + 100, wz * 0.0003 + 100)
        if (mount > 0.15) h += (mount - 0.15) * 450
        
        // 应用边缘衰减
        const baseHeight = Math.max(5, h + 40)
        // 让边缘平滑过渡到海平面以下 (-50是海平面，这里过渡到-55)
        wy = -55 + (baseHeight + 55) * edgeFactor
        
        // 根据高度着色
        if (wy < 10) {
          tempColor.copy(cBeach).lerp(cGrass, Math.max(0, (wy - 3) / 7))
        } else if (wy < 60) {
          tempColor.copy(cGrass).lerp(cForest, (wy - 10) / 50)
        } else if (wy < 150) {
          tempColor.copy(cForest).lerp(cRock, (wy - 60) / 90)
        } else if (wy < 300) {
          tempColor.copy(cRock).lerp(cSnow, (wy - 150) / 150)
        } else {
          tempColor.copy(cSnow)
        }
        
        // 添加颜色变化
        const colorNoise = noise2D(wx * 0.01, wz * 0.01) * 0.06
        tempColor.offsetHSL(0, colorNoise * 0.05, colorNoise * 0.03)
        
        r = tempColor.r
        g = tempColor.g
        b = tempColor.b
      }

      vertices.push(wx, wy, wz)
      colors.push(r, g, b)
      vertexData.push({ isInside, edgeDist })
    }
  }

  for (let z = 0; z < segH; z++) {
    for (let x = 0; x < segW; x++) {
      const a = x + (segW + 1) * z
      const b = x + (segW + 1) * (z + 1)
      const c = (x + 1) + (segW + 1) * (z + 1)
      const d = (x + 1) + (segW + 1) * z

      // 只渲染至少有一个顶点在区域内的面
      const hasInsideVertex = vertexData[a].isInside || vertexData[b].isInside || 
                               vertexData[c].isInside || vertexData[d].isInside
      if (!hasInsideVertex) continue

      indices.push(a, b, d)
      indices.push(b, c, d)
    }
  }

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()

  // 平滑着色
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.05,
    side: THREE.DoubleSide,
    flatShading: false // 使用平滑着色
  })

  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.userData = { type: 'region', data: region }
  
  terrainGroup.value.add(mesh)

  const center = getCenter(polygon)
  const h = getTerrainHeight(center.x, -center.y)
  createCSSLabel(region.name, center.x, h + 60, -center.y, 'region-main', staticGroup.value)
}

function createSubRegionBorder(region, offX, offZ) {
  const points = []
  region.points.forEach(p => {
    const x = p[0] + offX
    const z = p[1] + offZ
    const y = getTerrainHeight(x, z) + 10
    points.push(new THREE.Vector3(x, y, z))
  })
  points.push(points[0].clone())
  
  const geo = new THREE.BufferGeometry().setFromPoints(points)
  const mat = new THREE.LineDashedMaterial({
    color: 0xffaa00,
    dashSize: 25,
    gapSize: 12,
    opacity: 0.7,
    transparent: true,
    linewidth: 2
  })
  const line = new THREE.Line(geo, mat)
  line.computeLineDistances()
  staticGroup.value.add(line)

  const polygon = region.points.map(p => new THREE.Vector2(p[0] + offX, -(p[1] + offZ)))
  const center = getCenter(polygon)
  const h = getTerrainHeight(center.x, -center.y)
  createCSSLabel(region.name, center.x, h + 35, -center.y, 'region-sub', staticGroup.value)
}

function focusOnPlayer() {
  if (!props.playerPoint || !props.mapData) return
  
  const mapW = props.mapData?.width || 5000
  const mapH = props.mapData?.height || 3500
  const offX = -mapW / 2
  const offZ = -mapH / 2
  
  const x = props.playerPoint.x + offX
  const z = props.playerPoint.y + offZ
  
  targetPan.value = { x, z }
  panOffset.value = { x, z }
  zoomLevel.value = 2.0
}

function createPlayerMarker(point, offX, offZ) {
  const x = point.x + offX
  const z = point.y + offZ
  const y = getTerrainHeight(x, z) + 18

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(10, 24, 24),
    new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x228844, emissiveIntensity: 0.5 })
  )
  sphere.position.set(x, y, z)
  sphere.userData = { type: 'player' }
  dynamicGroup.value.add(sphere)

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(12, 16, 32),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.set(x, y - 12, z)
  dynamicGroup.value.add(ring)

  createCSSLabel('YOU', x, y + 25, z, 'player-label', dynamicGroup.value)
}

function getNPCDisplayName(npc, fallbackId = '') {
  const rawName = npc?.name ?? npc?.姓名 ?? npc?.称呼 ?? npc?.昵称
  if (typeof rawName === 'string' && rawName.trim()) return rawName.trim()
  return fallbackId || 'NPC'
}

function createNPCMarker(npcId, npc, offX, offZ) {
  const point = npc?.location?.coordinates || npc?.地点?.coordinates || npc?.coordinates
  if (!point) return

  const px = Number(point.x)
  const py = Number(point.y)
  if (!Number.isFinite(px) || !Number.isFinite(py)) return

  const x = px + offX
  const z = py + offZ
  const y = getTerrainHeight(x, z) + 15
  const displayName = getNPCDisplayName(npc, npcId)

  // NPC 使用不同颜色的球体 (比如蓝色)
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(8, 20, 20),
    new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x1d4ed8, emissiveIntensity: 0.5 })
  )
  sphere.position.set(x, y, z)
  sphere.userData = { type: 'npc', id: npcId, name: displayName }
  dynamicGroup.value.add(sphere)

  // 名字标签
  const div = document.createElement('div')
  div.className = 'map-label npc-label'
  div.textContent = displayName
  const label = new CSS2DObject(div)
  label.position.set(x, y + 20, z)
  dynamicGroup.value.add(label)
}

function createWorldEventMarker(worldEvent, index, offX, offZ) {
  if (!worldEvent || typeof worldEvent !== 'object') return

  const coords = worldEvent.coordinates || worldEvent.coords || {}
  const px = Number(coords.x)
  const py = Number(coords.y)
  if (!Number.isFinite(px) || !Number.isFinite(py)) return

  const x = px + offX
  const z = py + offZ
  const y = getTerrainHeight(x, z) + 18
  const icon = typeof worldEvent.icon === 'string' && worldEvent.icon.trim() ? worldEvent.icon.trim() : '⚡'
  const name = typeof worldEvent.name === 'string' && worldEvent.name.trim() ? worldEvent.name.trim() : `世界事件${index + 1}`

  const anchor = new THREE.Mesh(
    new THREE.SphereGeometry(11, 18, 18),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.001,
      depthWrite: false
    })
  )
  anchor.position.set(x, y, z)
  anchor.userData = { type: 'world_event', data: worldEvent }
  dynamicGroup.value.add(anchor)

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(12, 16, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.52
    })
  )
  halo.rotation.x = -Math.PI / 2
  halo.position.set(x, y - 10, z)
  halo.userData = { type: 'world_event', data: worldEvent }
  dynamicGroup.value.add(halo)

  const emojiDiv = document.createElement('div')
  emojiDiv.className = 'map-label world-event-emoji-marker'
  emojiDiv.textContent = icon
  const emojiLabel = new CSS2DObject(emojiDiv)
  emojiLabel.position.set(x, y + 10, z)
  dynamicGroup.value.add(emojiLabel)

  const nameDiv = document.createElement('div')
  nameDiv.className = 'map-label world-event-label'
  nameDiv.textContent = name
  const nameLabel = new CSS2DObject(nameDiv)
  nameLabel.position.set(x, y + 30, z)
  dynamicGroup.value.add(nameLabel)
}

function createSelectedMarker(point, offX, offZ, popupData = null) {
  const x = point.x + offX
  const z = point.y + offZ
  const y = getTerrainHeight(x, z) + 25

  const group = new THREE.Group()
  
  // 外环
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(12, 1.5, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xff4400, emissiveIntensity: 0.4 })
  )
  ring.rotation.x = Math.PI / 2
  ring.position.y = 5
  group.add(ring)

  // 核心光柱
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(2, 0, 30, 8),
    new THREE.MeshStandardMaterial({ color: 0xffdd00, emissive: 0xffaa00, emissiveIntensity: 0.8 })
  )
  core.position.y = 20
  group.add(core)

  // 顶部球体
  const top = new THREE.Mesh(
    new THREE.SphereGeometry(6, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xff8800, emissiveIntensity: 0.6 })
  )
  top.position.y = 35
  group.add(top)

  if (popupData) {
    createSelectedPopupLabel(group, popupData)
  }
  
  group.position.set(x, y, z)
  group.userData = { type: 'selected', animate: true, baseY: y }
  dynamicGroup.value.add(group)
}

function createSelectedPopupSection(labelText, sectionData, extraClass = '') {
  if (!sectionData || (!sectionData.name && !sectionData.description)) return null

  const section = document.createElement('div')
  section.className = `birthplace-popup-section${extraClass ? ` ${extraClass}` : ''}`

  const label = document.createElement('span')
  label.className = 'birthplace-popup-section-label'
  label.textContent = labelText
  section.appendChild(label)

  const name = document.createElement('strong')
  name.className = 'birthplace-popup-section-name'
  name.textContent = String(sectionData.name || '未知地点')
  section.appendChild(name)

  const desc = document.createElement('p')
  desc.className = 'birthplace-popup-section-desc'
  desc.textContent = String(sectionData.description || '这处地点仍被雾辉笼罩，尚待命运为你揭晓更多细节。')
  section.appendChild(desc)

  return section
}

function createSelectedPopupLabel(group, popupData) {
  if (!popupData || typeof popupData !== 'object') return

  const anchor = document.createElement('div')
  anchor.className = 'map-label birthplace-popup-anchor'

  const card = document.createElement('div')
  card.className = 'birthplace-popup-card'
  anchor.appendChild(card)

  const head = document.createElement('div')
  head.className = 'birthplace-popup-head'
  card.appendChild(head)

  const emblem = document.createElement('div')
  emblem.className = 'birthplace-popup-emblem'
  const emblemIcon = document.createElement('i')
  emblemIcon.className = 'fas fa-location-dot'
  emblem.appendChild(emblemIcon)
  head.appendChild(emblem)

  const titleGroup = document.createElement('div')
  titleGroup.className = 'birthplace-popup-title-group'
  head.appendChild(titleGroup)

  const kicker = document.createElement('span')
  kicker.className = 'birthplace-popup-kicker'
  kicker.textContent = '命运落点'
  titleGroup.appendChild(kicker)

  const title = document.createElement('h3')
  title.textContent = String(popupData.title || '未知地点')
  titleGroup.appendChild(title)

  const subtitle = document.createElement('p')
  subtitle.className = 'birthplace-popup-subtitle'
  subtitle.textContent = String(popupData.subtitle || '')
  titleGroup.appendChild(subtitle)

  const closeBtn = document.createElement('button')
  closeBtn.type = 'button'
  closeBtn.className = 'birthplace-popup-close'
  const closeIcon = document.createElement('i')
  closeIcon.className = 'fas fa-times'
  closeBtn.appendChild(closeIcon)
  closeBtn.addEventListener('click', (event) => {
    event.preventDefault()
    event.stopPropagation()
    emit('selected-popup-close')
  })
  head.appendChild(closeBtn)

  const coords = document.createElement('div')
  coords.className = 'birthplace-popup-coords'
  const coordsIcon = document.createElement('i')
  coordsIcon.className = 'fas fa-crosshairs'
  coords.appendChild(coordsIcon)
  const coordsText = document.createElement('span')
  coordsText.textContent = `坐标 ${String(popupData.coordinates || '')}`
  coords.appendChild(coordsText)
  card.appendChild(coords)

  const body = document.createElement('div')
  body.className = 'birthplace-popup-body'
  const mainSection = createSelectedPopupSection('主疆域', popupData.mainRegion)
  const subSection = createSelectedPopupSection('下级区域', popupData.subRegion)
  const poiSection = createSelectedPopupSection('兴趣点', popupData.poi, 'is-poi')
  if (mainSection) body.appendChild(mainSection)
  if (subSection) body.appendChild(subSection)
  if (poiSection) body.appendChild(poiSection)
  card.appendChild(body)

  const actions = document.createElement('div')
  actions.className = 'birthplace-popup-actions'
  const confirmBtn = document.createElement('button')
  confirmBtn.type = 'button'
  confirmBtn.className = 'birthplace-popup-confirm'
  const confirmIcon = document.createElement('i')
  confirmIcon.className = 'fas fa-check'
  confirmBtn.appendChild(confirmIcon)
  const confirmText = document.createElement('span')
  confirmText.textContent = String(popupData.confirmLabel || '确认在此降生')
  confirmBtn.appendChild(confirmText)
  confirmBtn.addEventListener('click', (event) => {
    event.preventDefault()
    event.stopPropagation()
    emit('selected-popup-confirm')
  })
  actions.appendChild(confirmBtn)
  card.appendChild(actions)

  const tail = document.createElement('div')
  tail.className = 'birthplace-popup-tail'
  anchor.appendChild(tail)

  const label = new CSS2DObject(anchor)
  label.position.set(0, 44, 0)
  group.add(label)
}

function createCSSLabel(text, x, y, z, className, group) {
  const div = document.createElement('div')
  div.className = `map-label ${className}`
  div.textContent = text
  
  const label = new CSS2DObject(div)
  label.position.set(x, y, z)
  
  // LOD 层级分配：数值越高需要越大zoom才显示
  // -1 = 始终可见(动态标签), 0 = 主区域, 1 = 子区域, 2 = POI地点
  let lodLevel = -1
  if (className === 'poi-label') lodLevel = 2
  else if (className === 'region-sub') lodLevel = 1
  else if (className === 'region-main') lodLevel = 0
  
  // 参与LOD管理的标签：先不添加到场景，由 updateLabelVisibility 控制
  if (lodLevel >= 0) {
    lodLabels.push({
      label,
      parentGroup: group,
      isAttached: false,
      lodLevel,
      worldX: x,
      worldY: y,
      worldZ: z
    })
    // 初始不添加到场景（等updateLabelVisibility决定是否显示）
  } else {
    // 动态标签（玩家、NPC等）直接添加
    group.add(label)
  }
}

function getTerrainHeight(x, z) {
  if (!raycaster.value || !terrainGroup.value) return 0

  // 使用缓存 — 四舍五入到整数坐标作为缓存键
  const cacheKey = (Math.round(x) << 16) ^ Math.round(z)
  const cached = terrainHeightCache.get(cacheKey)
  if (cached !== undefined) return cached

  // 复用 Vector3 对象，避免每次创建临时对象
  _terrainOrigin.set(x, 5000, z)
  raycaster.value.set(_terrainOrigin, _terrainDir)
  const intersects = raycaster.value.intersectObjects(terrainGroup.value.children)
  const height = intersects.length > 0 ? intersects[0].point.y : 0
  
  // 写入缓存（限制缓存大小）
  if (terrainHeightCache.size >= MAX_TERRAIN_HEIGHT_CACHE_SIZE) {
    const keys = Array.from(terrainHeightCache.keys())
    for (let i = 0; i < keys.length / 2; i++) {
      terrainHeightCache.delete(keys[i])
    }
  }
  terrainHeightCache.set(cacheKey, height)
  
  return height
}

// 工具函数
function getBounds(points) {
  let minX=Infinity, maxX=-Infinity, minY=Infinity, maxY=-Infinity
  points.forEach(p => {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x)
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y)
  })
  return { minX, maxX, minY, maxY }
}

function getCenter(points) {
  let x=0, y=0
  points.forEach(p => { x+=p.x; y+=p.y })
  return { x: x/points.length, y: y/points.length }
}

function isPointInPolygon(p, polygon) {
  let inside = false
  for (let i=0, j=polygon.length-1; i<polygon.length; j=i++) {
    if ((polygon[i].y > p.y) !== (polygon[j].y > p.y) &&
        p.x < (polygon[j].x - polygon[i].x) * (p.y - polygon[i].y) / (polygon[j].y - polygon[i].y) + polygon[i].x) {
      inside = !inside
    }
  }
  return inside
}

function getDistToEdge(p, polygon) {
  let minDist = Infinity
  const len = polygon.length
  for(let i=0; i<len; i++) {
    const p1 = polygon[i]
    const p2 = polygon[(i+1)%len]
    const d = distToSegmentSquared(p, p1, p2)
    if (d < minDist) minDist = d
    // 早期退出：如果已经非常接近边缘，不需要继续检查
    if (minDist < 100) break
  }
  return Math.sqrt(minDist)
}

// 优化版本：避免创建临时对象
function distToSegmentSquared(p, v, w) {
  const dx = w.x - v.x
  const dy = w.y - v.y
  const l2 = dx * dx + dy * dy
  if (l2 === 0) return p.distanceToSquared(v)
  let t = ((p.x - v.x) * dx + (p.y - v.y) * dy) / l2
  t = Math.max(0, Math.min(1, t))
  // 直接计算距离平方，避免创建临时 Vector2
  const projX = v.x + t * dx
  const projY = v.y + t * dy
  const diffX = p.x - projX
  const diffY = p.y - projY
  return diffX * diffX + diffY * diffY
}

function stringHash(str) {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

function disposeObjectDeep(obj) {
  if (!obj) return

  obj.traverse((child) => {
    if (child.geometry?.dispose) {
      child.geometry.dispose()
    }
    if (child.material) {
      if (Array.isArray(child.material)) child.material.forEach(m => m?.dispose?.())
      else child.material.dispose?.()
    }
    if (child.element?.parentNode) {
      child.element.parentNode.removeChild(child.element)
    }
  })

  if (obj.parent) {
    obj.parent.remove(obj)
  }
}

function clearGroup(group) {
  if (!group) return
  while (group.children.length > 0) {
    const obj = group.children[0]
    disposeObjectDeep(obj)
  }
}

// === 性能优化：标签距离剔除 + LOD + 屏幕空间剔除（物理 add/remove） ===
// 核心策略：
// 1. 距离剔除：以相机注视点为中心，只显示一定半径内的地点标签
//    - POI标签的可见半径随zoom缩放：zoom越大看得越远
//    - 确保即使全地图在屏幕内，也只显示附近的地点
// 2. LOD层级：缩小时隐藏 POI/子区域标签，只保留大区域名
// 3. 屏幕空间剔除：即使在距离内，屏幕外的标签也不显示
// 4. 数量上限：同时显示的POI标签数量有硬性限制，防止密集区域卡顿
const MAX_VISIBLE_POI_LABELS = 40   // 同时显示的POI标签数量上限
const POI_BASE_RADIUS = 600         // POI标签的基准可见距离（zoom=1时）
const SUB_BASE_RADIUS = 1200        // 子区域标签的基准可见距离

function updateLabelVisibility() {
  if (!camera.value || lodLabels.length === 0) return
  
  const zoom = zoomLevel.value
  
  // 确定当前zoom下最大可见LOD层级
  let maxVisibleLod = 0
  if (zoom >= LOD_ZOOM_THRESHOLDS.poi) maxVisibleLod = 2
  else if (zoom >= LOD_ZOOM_THRESHOLDS.sub) maxVisibleLod = 1
  
  // 相机注视点（视野中心的世界坐标）
  const centerX = panOffset.value.x
  const centerZ = panOffset.value.z
  
  // 距离可见半径随zoom缩放
  // zoom越大（放大） → 看到越多地点；zoom越小（缩小） → 只看到最近的
  const poiRadius = POI_BASE_RADIUS * zoom
  const subRadius = SUB_BASE_RADIUS * zoom
  const poiRadiusSq = poiRadius * poiRadius
  const subRadiusSq = subRadius * subRadius
  
  // 确保相机世界矩阵是最新的
  camera.value.updateMatrixWorld()
  
  // 屏幕边界 margin
  const SCREEN_MARGIN = 0.15
  
  // 第一轮：计算每个标签的距离和可见性条件，收集候选POI
  const poiCandidates = [] // { index, distSq }
  
  for (let i = 0; i < lodLabels.length; i++) {
    const entry = lodLabels[i]
    if (!entry || !entry.label) continue
    
    const { lodLevel, worldX, worldZ } = entry
    
    // LOD层级过滤
    if (lodLevel > maxVisibleLod) {
      if (entry.isAttached) {
        entry.parentGroup.remove(entry.label)
        entry.isAttached = false
      }
      continue
    }
    
    // 距离剔除：计算到视野中心的平面距离
    const dx = worldX - centerX
    const dz = worldZ - centerZ
    const distSq = dx * dx + dz * dz
    
    // 根据标签类型选择对应的距离阈值
    let radiusSq
    if (lodLevel === 0) {
      radiusSq = Infinity // 主区域标签始终不受距离限制
    } else if (lodLevel === 1) {
      radiusSq = subRadiusSq
    } else {
      radiusSq = poiRadiusSq
    }
    
    if (distSq > radiusSq) {
      // 超出距离 — 隐藏
      if (entry.isAttached) {
        entry.parentGroup.remove(entry.label)
        entry.isAttached = false
      }
      continue
    }
    
    // POI标签需要额外的数量限制，先收集候选
    if (lodLevel === 2) {
      poiCandidates.push({ index: i, distSq })
    } else {
      // 主区域/子区域标签：通过距离检查后，再做屏幕空间检查
      _labelWorldPos.set(entry.worldX, entry.worldY, entry.worldZ)
      _labelWorldPos.project(camera.value)
      const onScreen = _labelWorldPos.z >= 0 && _labelWorldPos.z <= 1 &&
                       _labelWorldPos.x >= (-1 - SCREEN_MARGIN) && _labelWorldPos.x <= (1 + SCREEN_MARGIN) &&
                       _labelWorldPos.y >= (-1 - SCREEN_MARGIN) && _labelWorldPos.y <= (1 + SCREEN_MARGIN)
      
      if (onScreen) {
        if (!entry.isAttached) { entry.parentGroup.add(entry.label); entry.isAttached = true }
      } else {
        if (entry.isAttached) { entry.parentGroup.remove(entry.label); entry.isAttached = false }
      }
    }
  }
  
  // 第二轮：POI标签按距离排序，只显示最近的 MAX_VISIBLE_POI_LABELS 个
  poiCandidates.sort((a, b) => a.distSq - b.distSq)
  
  for (let j = 0; j < poiCandidates.length; j++) {
    const { index } = poiCandidates[j]
    const entry = lodLabels[index]
    
    if (j < MAX_VISIBLE_POI_LABELS) {
      // 在数量限制内 — 再做屏幕空间检查
      _labelWorldPos.set(entry.worldX, entry.worldY, entry.worldZ)
      _labelWorldPos.project(camera.value)
      const onScreen = _labelWorldPos.z >= 0 && _labelWorldPos.z <= 1 &&
                       _labelWorldPos.x >= (-1 - SCREEN_MARGIN) && _labelWorldPos.x <= (1 + SCREEN_MARGIN) &&
                       _labelWorldPos.y >= (-1 - SCREEN_MARGIN) && _labelWorldPos.y <= (1 + SCREEN_MARGIN)
      
      if (onScreen) {
        if (!entry.isAttached) { entry.parentGroup.add(entry.label); entry.isAttached = true }
      } else {
        if (entry.isAttached) { entry.parentGroup.remove(entry.label); entry.isAttached = false }
      }
    } else {
      // 超出数量上限 — 隐藏
      if (entry.isAttached) { entry.parentGroup.remove(entry.label); entry.isAttached = false }
    }
  }
  
  lastLodZoom = zoom
}

// === 性能优化：交互状态追踪 ===
function markInteraction() {
  isUserInteracting = true
  if (idleTimeoutId) clearTimeout(idleTimeoutId)
  idleTimeoutId = setTimeout(() => { isUserInteracting = false }, IDLE_TIMEOUT_MS)
}

function worldPointToMapCoords(point) {
  const mapW = props.mapData?.width || 5000
  const mapH = props.mapData?.height || 3500
  const offX = -mapW / 2
  const offZ = -mapH / 2

  return {
    x: point.x - offX,
    y: point.z - offZ
  }
}

function getPoiRegionInfo(poi) {
  const mainRegion = (props.mapData?.main_regions || []).find(r => r.name === poi?.main_region) || null
  const subRegion = (props.mapData?.sub_regions || []).find(r => r.name === poi?.sub_region) || null
  return { mainRegion, subRegion }
}

function isInteractiveOverlayTarget(target) {
  return target instanceof Element && Boolean(target.closest('.birthplace-popup-anchor'))
}

// ========== 动画与交互 ==========

let frameCount = 0 // 帧计数器，用于降低某些动画的更新频率

function animate() {
  frameCount++
  animationFrameId = requestAnimationFrame(animate)
  
  // === 空闲降帧优化 ===
  const cameraMoving = Math.abs(targetRotation.value.x - rotation.value.x) > 0.001 ||
                       Math.abs(targetRotation.value.y - rotation.value.y) > 0.001 ||
                       Math.abs(targetPan.value.x - panOffset.value.x) > 0.5 ||
                       Math.abs(targetPan.value.z - panOffset.value.z) > 0.5
  const needsFullFPS = isUserInteracting || cameraMoving
  
  if (!needsFullFPS) {
    const now = performance.now()
    if (now - lastRenderTimestamp < 66) return // 空闲时约15fps
    lastRenderTimestamp = now
  } else {
    lastRenderTimestamp = performance.now()
  }
  
  // 实时模式下定期更新光照
  if (timeMode.value === 'realtime' && Math.random() < 0.005) {
    updateDayNightCycleManual()
  }
  
  const dist = 3000 / zoomLevel.value
  
  rotation.value.x += (targetRotation.value.x - rotation.value.x) * 0.1
  rotation.value.y += (targetRotation.value.y - rotation.value.y) * 0.1
  
  panOffset.value.x += (targetPan.value.x - panOffset.value.x) * 0.1
  panOffset.value.z += (targetPan.value.z - panOffset.value.z) * 0.1

  if (camera.value) {
    const theta = rotation.value.y
    const phi = Math.max(-Math.PI/2 + 0.2, Math.min(-0.2, rotation.value.x))
    
    const y = -dist * Math.sin(phi)
    const r = dist * Math.cos(phi)
    const relX = r * Math.sin(theta)
    const relZ = r * Math.cos(theta)
    
    camera.value.position.set(
      panOffset.value.x + relX,
      y,
      panOffset.value.z + relZ
    )
    camera.value.lookAt(panOffset.value.x, 0, panOffset.value.z)
  }

  const time = Date.now() * 0.001
  dynamicGroup.value?.children?.forEach(obj => {
    if (obj.userData.animate && obj.userData.type === 'selected') {
      obj.position.y = obj.userData.baseY + Math.sin(time * 2) * 6
    }
  })

  // 海浪动画 - 每5帧更新一次（海洋已降到40x40分辨率）
  if (oceanMesh.value && frameCount % 5 === 0) {
    const positions = oceanMesh.value.geometry.attributes.position.array
    const len = positions.length
    for(let i=0; i<len; i+=3) {
      positions[i+2] = Math.sin(positions[i]*0.001 + time*0.4) * 6 +
                       Math.cos(positions[i+1]*0.001 + time*0.3) * 6
    }
    oceanMesh.value.geometry.attributes.position.needsUpdate = true
  }
  
  // 星星闪烁 - 每10帧更新一次
  if (starsMesh.value && frameCount % 10 === 0) {
    starsMesh.value.material.opacity = 0.7 + Math.sin(time * 0.5) * 0.2
  }

  if (!renderer.value || !labelRenderer.value || !scene.value || !camera.value) return

  // === 标签LOD + 视锥剔除 — 每3帧更新一次 ===
  if (frameCount % 3 === 0) {
    updateLabelVisibility()
  }

  renderer.value.render(scene.value, camera.value)
  
  // === labelRenderer 降频 — 每2帧渲染一次标签位置 ===
  if (frameCount % 2 === 0 || needsFullFPS) {
    labelRenderer.value.render(scene.value, camera.value)
  }
}

function handleMouseDown(e) {
  if (!containerRef.value || isInteractiveOverlayTarget(e?.target)) return
  isDragging.value = false
  dragStartPos.value = { x: e.clientX, y: e.clientY }
  markInteraction()
}

function handleMouseMove(e) {
  if (!containerRef.value || isInteractiveOverlayTarget(e?.target)) return
  const rect = containerRef.value.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return
  hoverScreenPos.value = { x: e.clientX - rect.left, y: e.clientY - rect.top }
  mouse.value.x = (hoverScreenPos.value.x / rect.width) * 2 - 1
  mouse.value.y = -(hoverScreenPos.value.y / rect.height) * 2 + 1

  if (e.buttons === 1) {
    const dx = e.clientX - dragStartPos.value.x
    const dy = e.clientY - dragStartPos.value.y
    
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
      isDragging.value = true
      const speed = 0.005
      if (viewMode.value === 'rotate') {
        targetRotation.value.y -= dx * speed
        targetRotation.value.x = Math.max(-1.5, Math.min(-0.1, targetRotation.value.x - dy * speed))
      } else {
        const theta = rotation.value.y
        const moveSpeed = 4 / zoomLevel.value
        const cos = Math.cos(theta)
        const sin = Math.sin(theta)
        targetPan.value.x -= (dx * cos + dy * sin) * moveSpeed
        targetPan.value.z -= (-dx * sin + dy * cos) * moveSpeed
      }
      dragStartPos.value = { x: e.clientX, y: e.clientY }
    }
  } else {
    checkIntersection()
  }
}

function handleMouseUp(e) {
  if (!containerRef.value) return
  if (isInteractiveOverlayTarget(e?.target)) {
    isDragging.value = false
    return
  }
  if (!isDragging.value) handleClick()
  isDragging.value = false
}

function handleWheel(e) {
  if (isInteractiveOverlayTarget(e?.target)) return
  const delta = e.deltaY > 0 ? 0.9 : 1.1
  zoomLevel.value = Math.max(props.minZoom, Math.min(props.maxZoom, zoomLevel.value * delta))
  markInteraction()
}

function handleMouseLeave() {
  if (!containerRef.value) return
  isDragging.value = false
  hoveredRegion.value = null
}

function handleTouchStart(e) {
  if (!containerRef.value || e.touches.length === 0) return
  if (isInteractiveOverlayTarget(e?.target)) {
    isDragging.value = false
    touchCount.value = 0
    lastPinchDistance.value = 0
    return
  }

  if (e.cancelable) {
    e.preventDefault()
  }

  isDragging.value = false
  markInteraction()
  touchCount.value = e.touches.length
  touchStartTime.value = Date.now()
  
  if (e.touches.length === 1) {
    // 单指：记录起始位置用于拖动和点击检测
    const touch = e.touches[0]
    dragStartPos.value = { x: touch.clientX, y: touch.clientY }
    touchStartPos.value = { x: touch.clientX, y: touch.clientY }
    
    // 更新 mouse 坐标用于后续点击检测
    const rect = containerRef.value.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    mouse.value.x = ((touch.clientX - rect.left) / rect.width) * 2 - 1
    mouse.value.y = -((touch.clientY - rect.top) / rect.height) * 2 + 1
  } else if (e.touches.length === 2) {
    // 双指：记录初始距离用于缩放
    const dx = e.touches[1].clientX - e.touches[0].clientX
    const dy = e.touches[1].clientY - e.touches[0].clientY
    lastPinchDistance.value = Math.sqrt(dx * dx + dy * dy)
  }
}

function handleTouchMove(e) {
  if (!containerRef.value || e.touches.length === 0) return
  if (isInteractiveOverlayTarget(e?.target)) return

  if (e.cancelable) {
    e.preventDefault()
  }
  
  if (e.touches.length === 2) {
    // 双指缩放
    const dx = e.touches[1].clientX - e.touches[0].clientX
    const dy = e.touches[1].clientY - e.touches[0].clientY
    const distance = Math.sqrt(dx * dx + dy * dy)
    
    if (lastPinchDistance.value > 0) {
      const ratio = distance / lastPinchDistance.value
      const newZoom = zoomLevel.value * ratio
      zoomLevel.value = Math.max(props.minZoom, Math.min(props.maxZoom, newZoom))
    }
    lastPinchDistance.value = distance
    isDragging.value = true // 标记为拖动，防止触发点击
    return
  }
  
  if (e.touches.length === 1) {
    // 单指拖动
    const touchEvent = {
      clientX: e.touches[0].clientX,
      clientY: e.touches[0].clientY,
      buttons: 1,
      target: e.target
    }
    handleMouseMove(touchEvent)
  }
}

function handleTouchEnd(e) {
  if (!containerRef.value) return
  if (isInteractiveOverlayTarget(e?.target)) {
    isDragging.value = false
    touchCount.value = 0
    lastPinchDistance.value = 0
    return
  }
  
  // 如果还有手指在屏幕上（从双指变单指），重置状态
  if (e.touches.length > 0) {
    lastPinchDistance.value = 0
    dragStartPos.value = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    return
  }
  
  // 所有手指都离开了
  lastPinchDistance.value = 0
  
  // 判断是否为轻触（短时间、小距离移动 = 点击）
  if (!isDragging.value && touchCount.value === 1) {
    const elapsed = Date.now() - touchStartTime.value
    const changedTouch = e.changedTouches[0]
    if (changedTouch && elapsed < 300) {
      const dx = changedTouch.clientX - touchStartPos.value.x
      const dy = changedTouch.clientY - touchStartPos.value.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < 15) {
        // 更新 mouse 坐标并执行点击
        const rect = containerRef.value.getBoundingClientRect()
        if (rect.width <= 0 || rect.height <= 0) return
        mouse.value.x = ((changedTouch.clientX - rect.left) / rect.width) * 2 - 1
        mouse.value.y = -((changedTouch.clientY - rect.top) / rect.height) * 2 + 1
        handleClick()
      }
    }
  }
  
  isDragging.value = false
  touchCount.value = 0
}

function checkIntersection() {
  if (!raycaster.value || !camera.value || !terrainGroup.value) {
    hoveredRegion.value = null
    hoveredPosition.value = null
    return
  }

  raycaster.value.setFromCamera(mouse.value, camera.value)
  const terrainIntersects = raycaster.value.intersectObjects(terrainGroup.value.children)
  if (terrainIntersects.length > 0) {
    const hit = terrainIntersects[0]
    hoveredPosition.value = worldPointToMapCoords(hit.point)
    hoveredRegion.value = hit.object.userData.data
    emit('hover-region', { region: hoveredRegion.value })
  } else {
    hoveredRegion.value = null
    hoveredPosition.value = null
  }
}

function handleClick() {
  if (!raycaster.value || !camera.value || !dynamicGroup.value || !staticGroup.value || !terrainGroup.value) {
    return
  }

  raycaster.value.setFromCamera(mouse.value, camera.value)

  const rect = containerRef.value?.getBoundingClientRect?.()
  const screenPos = rect
    ? {
        x: ((mouse.value.x + 1) / 2) * rect.width,
        y: ((1 - mouse.value.y) / 2) * rect.height
      }
    : null

  console.debug('[WorldMapDebug.handleClick] click begin', {
    mouse: { x: mouse.value.x, y: mouse.value.y },
    dynamicChildren: dynamicGroup.value?.children?.length || 0,
    staticChildren: staticGroup.value?.children?.length || 0,
    terrainChildren: terrainGroup.value?.children?.length || 0
  })

  const dynamicIntersects = raycaster.value.intersectObjects(dynamicGroup.value.children, true)
  for (const hit of dynamicIntersects) {
    let obj = hit.object
    while (obj && !obj.userData.type) obj = obj.parent

    if (obj && obj.userData.type === 'world_event') {
      const worldEvent = obj.userData.data || {}
      const fallbackPos = worldPointToMapCoords(hit.point)
      const eventPos = {
        x: Number.isFinite(Number(worldEvent?.coordinates?.x)) ? Number(worldEvent.coordinates.x) : fallbackPos.x,
        y: Number.isFinite(Number(worldEvent?.coordinates?.y)) ? Number(worldEvent.coordinates.y) : fallbackPos.y
      }

      const payload = {
        worldEvent,
        worldPos: eventPos,
        locationString: worldEvent.name || '世界事件',
        screenPos
      }

      console.debug('[WorldMapDebug.handleClick] emitting world event payload:', payload, {
        rawWorldEvent: worldEvent,
        hitPoint: hit.point
      })

      emit('click', payload)
      return
    }
  }

  const poiIntersects = raycaster.value.intersectObjects(staticGroup.value.children)
  for (let hit of poiIntersects) {
    let obj = hit.object
    
    // InstancedMesh 碰撞体 — 通过 instanceId 查找 POI 数据
    if (obj.userData?.type === 'poi-colliders' && hit.instanceId !== undefined) {
      const poi = obj.userData.poiDataArray?.[hit.instanceId]
      if (!poi) continue
      const fallbackPos = worldPointToMapCoords(hit.point)
      const poiPos = {
        x: typeof poi.x === 'number' ? poi.x : fallbackPos.x,
        y: typeof poi.y === 'number' ? poi.y : fallbackPos.y
      }
      const { mainRegion, subRegion } = getPoiRegionInfo(poi)
      const payload = {
        poi,
        mainRegion,
        subRegion,
        worldPos: poiPos,
        locationString: poi.name || '未知兴趣点',
        screenPos
      }
      console.debug('[WorldMapDebug.handleClick] emitting poi payload:', payload, {
        rawPoi: poi,
        hitPoint: hit.point
      })
      emit('click', payload)
      return
    }
    
    // 向后兼容：独立碰撞体 mesh
    while(obj && !obj.userData.type) obj = obj.parent
    if (obj && obj.userData.type === 'poi') {
      const poi = obj.userData.data || {}
      const fallbackPos = worldPointToMapCoords(hit.point)
      const poiPos = {
        x: typeof poi.x === 'number' ? poi.x : fallbackPos.x,
        y: typeof poi.y === 'number' ? poi.y : fallbackPos.y
      }
      const { mainRegion, subRegion } = getPoiRegionInfo(poi)

      const payload = {
        poi,
        mainRegion,
        subRegion,
        worldPos: poiPos,
        locationString: poi.name || '未知兴趣点',
        screenPos
      }

      console.debug('[WorldMapDebug.handleClick] emitting poi payload:', payload, {
        rawPoi: poi,
        hitPoint: hit.point
      })

      emit('click', payload)

      return
    }
  }
  const terrainIntersects = raycaster.value.intersectObjects(terrainGroup.value.children)
  if (terrainIntersects.length > 0) {
    const hit = terrainIntersects[0]
    const region = hit.object.userData.data

    const mapPos = worldPointToMapCoords(hit.point)

    emit('click', {
      mainRegion: region,
      worldPos: mapPos,
      locationString: region.name,
      screenPos
    })
  }
}

function zoomIn() { zoomLevel.value = Math.min(props.maxZoom, zoomLevel.value * 1.2) }
function zoomOut() { zoomLevel.value = Math.max(props.minZoom, zoomLevel.value / 1.2) }
function resetView() {
  zoomLevel.value = props.initialZoom
  targetRotation.value = { x: -0.6, y: 0 }
  targetPan.value = { x: 0, z: 0 }
  viewMode.value = 'rotate'
}
function toggleViewMode() { viewMode.value = viewMode.value === 'rotate' ? 'pan' : 'rotate' }
function centerOn(x, y) { targetPan.value = { x, z: y } }
defineExpose({ centerOn, resetView })

onMounted(() => {
  nextTick(() => {
    if (containerRef.value) {
      resizeObserver = new ResizeObserver(() => {
        const w = containerRef.value?.clientWidth || 0
        const h = containerRef.value?.clientHeight || 0

        if (!hasInitialized) {
          if (w >= MIN_CONTAINER_SIZE && h >= MIN_CONTAINER_SIZE) {
            initWhenContainerReady()
          }
          return
        }

        if (renderer.value && camera.value && labelRenderer.value && w > 0 && h > 0) {
          camera.value.aspect = w / h
          camera.value.updateProjectionMatrix()
          renderer.value.setSize(w, h)
          labelRenderer.value.setSize(w, h)
        }
      })
      resizeObserver.observe(containerRef.value)
    }

    initWhenContainerReady()
  })
})

onUnmounted(() => {
  cancelAnimationFrame(animationFrameId)
  if (initRetryFrameId !== null) {
    cancelAnimationFrame(initRetryFrameId)
    initRetryFrameId = null
  }
  if (loadingAbortController) {
    loadingAbortController.abort()
    loadingAbortController = null
  }
  if (idleTimeoutId) {
    clearTimeout(idleTimeoutId)
    idleTimeoutId = null
  }
  if (resizeObserver) resizeObserver.disconnect()
  if (renderer.value) renderer.value.dispose()
  // 清理未挂载的LOD标签DOM元素
  for (const entry of lodLabels) {
    if (!entry.isAttached && entry.label?.element?.parentNode) {
      entry.label.element.parentNode.removeChild(entry.label.element)
    }
  }
  lodLabels.length = 0
  clearGroup(mapGroup.value)
  terrainHeightCache.clear()
  hasInitialized = false
})

watch(() => props.mapData, () => { if (scene.value) { createStaticMapContent(); updateDynamicMarkers() } }, { deep: true })
watch(() => props.selectedPoint, () => { if (scene.value) updateDynamicMarkers() }, { deep: true })
watch(() => props.selectedPopupData, () => { if (scene.value) updateDynamicMarkers() }, { deep: true })
watch(() => props.npcs, () => { if (scene.value) updateDynamicMarkers() }, { deep: true })
watch(() => props.worldEvents, () => { if (scene.value) updateDynamicMarkers() }, { deep: true })
watch(() => props.playerPoint, (newVal) => {
  if (scene.value) {
    updateDynamicMarkers()
    if (newVal) focusOnPlayer()
  }
}, { deep: true })
</script>

<style scoped>
.map-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  background: #0f1724;
  overflow: hidden;
  z-index: 1;
}
.map-container-3d {
  width: 100%;
  height: 100%;
  touch-action: none;
  cursor: grab;
}
.map-container-3d:active {
  cursor: grabbing;
}
.map-canvas-3d {
  display: block;
  width: 100%;
  height: 100%;
}
.label-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: hidden;
}

/* 时间控制器样式 */
.time-control {
  position: absolute;
  top: 60px;
  left: 20px;
  z-index: 15;
}

.time-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  background: rgba(20, 30, 45, 0.9);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 20px;
  color: #e8d9a8;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.3s;
}

.time-btn:hover {
  background: rgba(30, 45, 65, 0.95);
  border-color: rgba(232, 217, 168, 0.4);
}

.time-btn i {
  font-size: 14px;
  color: #e8d9a8;
}

.time-display {
  font-family: 'Consolas', monospace;
  font-weight: 600;
}

.time-panel {
  position: absolute;
  top: 45px;
  left: 0;
  width: 280px;
  background: rgba(15, 23, 36, 0.98);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(232, 217, 168, 0.2);
  border-radius: 12px;
  padding: 0;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
  overflow: hidden;
}

.time-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: rgba(232, 217, 168, 0.08);
  border-bottom: 1px solid rgba(232, 217, 168, 0.1);
  color: #e8d9a8;
  font-size: 14px;
  font-weight: 600;
}

.close-time-panel {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  padding: 4px;
  transition: color 0.2s;
}

.close-time-panel:hover {
  color: #e8d9a8;
}

.time-options {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.time-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255);
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.8);
  cursor: pointer;
  font-size: 13px;
  transition: all 0.2s;
}

.time-option:hover {
  background: rgba(255, 255, 255, 0.1);
}

.time-option.active {
  background: rgba(232, 217, 168, 0.15);
  border-color: rgba(232, 217, 168, 0.4);
  color: #e8d9a8;
}

.time-option i {
  font-size: 14px;
}

.time-slider-container {
  padding: 8px 0;
}

.time-slider {
  width: 100%;
  height: 6px;
  -webkit-appearance: none;
  appearance: none;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
  outline: none;
  cursor: pointer;
}

.time-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 18px;
  background: #e8d9a8;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
  transition: transform 0.2s;
}

.time-slider::-webkit-slider-thumb:hover {
  transform: scale(1.15);
}

.time-labels {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.4);
}

.time-presets {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.preset-btn {
  padding: 8px 4px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
}

.preset-btn:hover {
  background: rgba(255, 255, 255, 0.1);
}

.preset-btn.active {
  background: rgba(232, 217, 168, 0.2);
  border-color: rgba(232, 217, 168, 0.5);
  color: #e8d9a8;
}

:deep(.map-label) {
  color: #fff;
  font-family: 'Noto Serif SC', serif;
  text-shadow: 0 2px 4px rgba(0,0,0,0.8);
  pointer-events: none;
  white-space: nowrap;
  user-select: none;
}
:deep(.region-main) {
  font-size: 24px;
  font-weight: bold;
  color: #f0e6d0;
  transform: translate(-50%, -50%);
}
:deep(.region-sub) {
  font-size: 14px;
  color: #d4c4b0;
  opacity: 0.8;
  transform: translate(-50%, -50%);
}
:deep(.poi-label) {
  font-size: 12px;
  font-weight: 600;
  color: #f5e6ba;
  letter-spacing: 0.04em;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 0;
  text-shadow:
    0 2px 4px rgba(0,0,0,0.95),
    0 0 10px rgba(0,0,0,0.55);
  filter: drop-shadow(0 1px 4px rgba(0,0,0,0.35));
  transform: translate(-50%, -120%);
}
:deep(.player-label) {
  font-size: 12px;
  font-weight: bold;
  color: #4ade80;
  text-shadow: 0 0 5px #000;
  transform: translate(-50%, -100%);
}
:deep(.npc-label) {
  font-size: 11px;
  color: #bfdbfe;
  background: rgba(30, 58, 138, 0.78);
  padding: 3px 8px;
  border-radius: 6px;
  border: 1px solid rgba(147, 197, 253, 0.35);
  text-shadow: 0 1px 2px rgba(0,0,0,0.8);
  transform: translate(-50%, -110%);
}
:deep(.world-event-emoji-marker) {
  font-size: 24px;
  line-height: 1;
  text-shadow:
    0 0 10px rgba(0, 0, 0, 0.9),
    0 0 18px rgba(251, 191, 36, 0.35);
  transform: translate(-50%, -125%);
  filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.45));
}

:deep(.world-event-label) {
  font-size: 11px;
  color: #fff3c4;
  background: rgba(101, 67, 33, 0.82);
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid rgba(251, 191, 36, 0.45);
  text-shadow: 0 1px 2px rgba(0,0,0,0.85);
  box-shadow: 0 2px 8px rgba(0,0,0,0.25);
  transform: translate(-50%, -112%);
}

:deep(.birthplace-popup-anchor) {
  pointer-events: auto;
  transform: translate(-50%, -100%);
  user-select: none;
}

:deep(.birthplace-popup-card) {
  width: min(320px, 42vw);
  pointer-events: auto;
  padding: 14px 14px 12px;
  border-radius: 16px;
  background:
    linear-gradient(180deg,
      rgba(45, 36, 26, 0.82) 0%,
      rgba(32, 25, 18, 0.88) 100%
    );
  border: 1px solid rgba(212, 168, 83, 0.22);
  box-shadow:
    0 12px 32px rgba(0, 0, 0, 0.35),
    0 0 1px rgba(240, 216, 154, 0.12),
    inset 0 1px 0 rgba(255, 245, 220, 0.06);
  backdrop-filter: blur(16px) saturate(1.2);
}

:deep(.birthplace-popup-head) {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(212, 168, 83, 0.12);
}

:deep(.birthplace-popup-emblem) {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #e8c565;
  font-size: 14px;
  background: rgba(212, 168, 83, 0.12);
  border: 1px solid rgba(212, 168, 83, 0.18);
}

:deep(.birthplace-popup-title-group) {
  min-width: 0;
}

:deep(.birthplace-popup-kicker) {
  display: block;
  margin-bottom: 2px;
  font-size: 9px;
  letter-spacing: 0.2em;
  color: rgba(232, 197, 101, 0.78);
  text-transform: uppercase;
}

:deep(.birthplace-popup-title-group h3) {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.25;
  color: #f0e0c0;
  white-space: normal;
  overflow-wrap: anywhere;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
}

:deep(.birthplace-popup-subtitle) {
  margin: 3px 0 0;
  font-size: 11px;
  line-height: 1.4;
  color: rgba(224, 210, 180, 0.6);
  white-space: normal;
  overflow-wrap: anywhere;
}

:deep(.birthplace-popup-close) {
  width: 26px;
  height: 26px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: rgba(224, 210, 180, 0.5);
  cursor: pointer;
  pointer-events: auto;
  font-size: 12px;
  transition: color 0.2s ease, background 0.2s ease;
}

:deep(.birthplace-popup-close:hover) {
  background: rgba(212, 168, 83, 0.12);
  color: #f0e0c0;
}

:deep(.birthplace-popup-coords) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.18);
  color: rgba(224, 210, 180, 0.65);
  font-size: 11px;
  border: none;
}

:deep(.birthplace-popup-coords i) {
  color: rgba(232, 197, 101, 0.7);
  font-size: 10px;
}

:deep(.birthplace-popup-body) {
  display: grid;
  gap: 6px;
}

:deep(.birthplace-popup-section) {
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.03);
  border: none;
  border-left: 2px solid rgba(212, 168, 83, 0.2);
}

:deep(.birthplace-popup-section.is-poi) {
  border-left-color: rgba(245, 178, 50, 0.35);
  background: rgba(245, 178, 50, 0.04);
}

:deep(.birthplace-popup-section-label) {
  display: block;
  margin-bottom: 3px;
  font-size: 9px;
  letter-spacing: 0.18em;
  color: rgba(232, 197, 101, 0.68);
  text-transform: uppercase;
}

:deep(.birthplace-popup-section-name) {
  display: block;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  color: #ede0c8;
  white-space: normal;
  overflow-wrap: anywhere;
}

:deep(.birthplace-popup-section-desc) {
  margin: 3px 0 0;
  font-size: 11px;
  line-height: 1.55;
  color: rgba(224, 210, 180, 0.58);
  white-space: normal;
  overflow-wrap: anywhere;
}

:deep(.birthplace-popup-actions) {
  margin-top: 10px;
}

:deep(.birthplace-popup-confirm) {
  width: 100%;
  min-height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1px solid rgba(212, 168, 83, 0.35);
  border-radius: 10px;
  cursor: pointer;
  pointer-events: auto;
  color: #f0e0c0;
  background:
    linear-gradient(135deg,
      rgba(212, 168, 83, 0.18) 0%,
      rgba(180, 140, 60, 0.12) 100%
    );
  box-shadow: none;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.04em;
  transition: all 0.2s ease;
}

:deep(.birthplace-popup-confirm:hover) {
  background:
    linear-gradient(135deg,
      rgba(212, 168, 83, 0.28) 0%,
      rgba(180, 140, 60, 0.2) 100%
    );
  border-color: rgba(212, 168, 83, 0.5);
  box-shadow: 0 4px 16px rgba(212, 168, 83, 0.15);
  transform: none;
}

:deep(.birthplace-popup-tail) {
  width: 20px;
  height: 20px;
  margin: -1px auto 0;
  position: relative;
  pointer-events: none;
}

:deep(.birthplace-popup-tail::before) {
  content: '';
  position: absolute;
  left: 50%;
  top: 0;
  width: 2px;
  height: 20px;
  transform: translateX(-50%);
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(212, 168, 83, 0.4) 0%, rgba(212, 168, 83, 0.08) 100%);
}

:deep(.birthplace-popup-tail::after) {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -3px;
  width: 6px;
  height: 6px;
  transform: translateX(-50%);
  border-radius: 50%;
  background: rgba(212, 168, 83, 0.5);
  box-shadow: 0 0 6px rgba(212, 168, 83, 0.3);
}
.zoom-controls {
  position: absolute;
  right: 20px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  gap: 8px;
  z-index: 10;
}
.zoom-btn {
  width: 40px;
  height: 40px;
  background: rgba(30, 40, 50, 0.8);
  backdrop-filter: blur(4px);
  border: 1px solid rgba(255,255,255,0.2);
  border-radius: 50%;
  color: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}
.zoom-btn:hover {
  background: rgba(50, 60, 70, 0.9);
  transform: scale(1.1);
}
.view-mode-btn i {
  transition: transform 0.3s;
}
.view-mode-btn:hover i {
  transform: rotate(180deg);
}
.zoom-level {
  text-align: center;
  font-size: 12px;
  color: #ccc;
  padding: 4px;
}
.scale-ruler {
  position: absolute;
  bottom: 20px;
  left: 20px;
  color: rgba(255,255,255,0.7);
  font-size: 12px;
}
.ruler-line {
  width: 100px;
  height: 1px;
  background: rgba(255,255,255,0.5);
  margin-bottom: 4px;
  position: relative;
}
.ruler-line::before, .ruler-line::after {
  content: '';
  position: absolute;
  top: -3px;
  width: 1px;
  height: 7px;
  background: rgba(255,255,255,0.5);
}
.ruler-line::before { left: 0; }
.ruler-line::after { right: 0; }
.coord-display {
  position: absolute;
  top: 20px;
  left: 20px;
  color: rgba(255,255,255,0.6);
  font-size: 12px;
  background: rgba(0,0,0,0.3);
  padding: 4px 8px;
  border-radius: 4px;
  display: flex;
  gap: 6px;
  align-items: center;
}
.hover-tooltip {
  position: absolute;
  background: rgba(0,0,0,0.8);
  color: #fff;
  padding: 6px 10px;
  border-radius: 4px;
  font-size: 14px;
  pointer-events: none;
  transform: translate(10px, -50%);
  border: 1px solid rgba(255,255,255,0.2);
  white-space: nowrap;
}

/* 加载进度指示器 */
.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(15, 23, 36, 0.85);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.loading-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.loading-spinner {
  width: 48px;
  height: 48px;
  border: 3px solid rgba(232, 217, 168, 0.2);
  border-top-color: #e8d9a8;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading-text {
  color: #e8d9a8;
  font-size: 16px;
  font-family: 'Noto Serif SC', serif;
}

.loading-progress {
  width: 200px;
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  overflow: hidden;
}

.loading-progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #e8d9a8, #d4a574);
  border-radius: 2px;
  transition: width 0.15s ease-out;
}

.loading-percent {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  font-family: 'Consolas', monospace;
}

/* 动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s, transform 0.2s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

@media (max-width: 768px) {
  .zoom-controls { right: 10px; }
  .zoom-btn { width: 32px; height: 32px; }
  :deep(.region-main) { font-size: 16px; }
  .time-control { top: 50px; left: 10px; }
  .time-panel { width: 260px; }
}
</style>