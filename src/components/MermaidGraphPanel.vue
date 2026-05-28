<template>
  <div class="mermaid-panel">
    <div
      ref="viewportRef"
      class="graph-viewport"
      :class="{ dragging: isDragging, loading: isRendering, pinching: isPinching }"
      @wheel.prevent="handleWheel"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
      @pointercancel="handlePointerUp"
      @pointerleave="handlePointerUp"
    >
      <div class="graph-backdrop"></div>

      <div class="viewport-toolbar" @pointerdown.stop @click.stop>
        <button class="toolbar-btn" type="button" @click="zoomIn" title="放大">
          <i class="fas fa-magnifying-glass-plus"></i>
        </button>
        <button class="toolbar-btn" type="button" @click="resetView" title="归位">
          <i class="fas fa-arrows-rotate"></i>
        </button>
        <button class="toolbar-btn" type="button" @click="zoomOut" title="缩小">
          <i class="fas fa-magnifying-glass-minus"></i>
        </button>
        <span class="zoom-badge">{{ zoomPercent }}</span>
        <button class="toolbar-btn toolbar-btn-edit" type="button" @click="handleEditButtonClick" :title="editButtonTitle">
          <i class="fas fa-pen"></i>
        </button>
      </div>

      <div
        ref="stageRef"
        class="graph-stage"
        :style="stageStyle"
      >
        <div
          ref="graphRef"
          class="graph-surface"
          :class="{ ready: renderReady, error: Boolean(renderError) }"
          :style="surfaceStyle"
        ></div>
        <div
          v-if="highlightMarkerStyle"
          class="graph-current-node-marker"
          :style="highlightMarkerStyle"
          :title="highlightMarkerTitle"
          aria-hidden="true"
        >
          <i class="fas fa-arrow-pointer"></i>
        </div>
      </div>

      <div v-if="isRendering" class="graph-overlay">
        <div class="overlay-card">
          <i class="fas fa-spinner fa-spin"></i>
          <span>正在编译记忆图谱…</span>
        </div>
      </div>

      <div v-else-if="renderError" class="graph-overlay">
        <div class="overlay-card error">
          <i class="fas fa-triangle-exclamation"></i>
          <div class="overlay-text">
            <strong>图谱渲染失败</strong>
            <small>{{ renderError }}</small>
          </div>
          <button class="overlay-action" type="button" @click="renderGraph">重新渲染</button>
        </div>
      </div>

      <div v-else-if="!renderReady" class="graph-overlay">
        <div class="overlay-card">
          <i class="fas fa-diagram-project"></i>
          <span>当前暂无可显示图谱</span>
        </div>
      </div>

      <div class="graph-hint">
        <span><i class="fas fa-hand"></i> 拖动查看</span>
        <span><i class="fas fa-expand"></i> 滚轮双指缩放</span>
        <span><i class="fas fa-pen"></i> 点击打开编辑</span>
      </div>

      <div
        v-if="activeNodeDetail"
        class="graph-detail-overlay"
        @click.stop="handleOverlayClick"
        @pointerdown.stop
        @pointermove.stop
        @pointerup.stop
        @pointercancel.stop
        @wheel.prevent.stop
      >
        <div
          class="canvas-container"
          ref="canvasContainer"
          @click.stop
          @pointerdown.stop
          @pointermove.stop
          @pointerup.stop
          @pointercancel.stop
          @mousedown="onMouseDown"
          @mousemove="onMouseMove"
          @mouseup="onMouseUp"
          @mouseleave="onMouseUp"
          @touchstart="onTouchStart"
          @touchmove="onTouchMove"
          @touchend="onTouchEnd"
        ></div>
        
        <button
          class="graph-detail-close-3d"
          type="button"
          title="关闭详情"
          @pointerdown.stop
          @click.stop="closeNodeDetail"
        >
          <i class="fas fa-xmark"></i>
        </button>

        <div v-if="texScrollInfo.scrollable" class="scroll-hint-bar">
          <i class="fas fa-arrows-up-down"></i>
          <span>上下拖动查看更多</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import * as THREE from 'three'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, shallowRef } from 'vue'

const props = defineProps({
  graphDefinition: {
    type: String,
    default: ''
  },
  nodeDetails: {
    type: Object,
    default: () => ({})
  },
  title: {
    type: String,
    default: ''
  },
  subtitle: {
    type: String,
    default: ''
  },
  editButtonTitle: {
    type: String,
    default: '编辑当前分类原始内容'
  },
  highlightNodeId: {
    type: String,
    default: ''
  },
  highlightMarkerTitle: {
    type: String,
    default: '当前节点'
  }
})

const emit = defineEmits(['edit-raw'])

const MOBILE_BREAKPOINT = 760
const MERMAID_VENDOR_SCRIPT_URL = `${String(import.meta.env.BASE_URL || '/').replace(/\/?$/, '/')}vendor/mermaid.min.js`

function getMermaidRuntime() {
  const runtime = window.mermaid || globalThis.mermaid || globalThis.__esbuild_esm_mermaid?.default
  if (!runtime) return null
  if (typeof runtime.initialize !== 'function') return null
  if (typeof runtime.render !== 'function') return null
  return runtime
}

function loadMermaidRuntime() {
  const runtime = getMermaidRuntime()
  if (runtime) return Promise.resolve(runtime)
  if (mermaidLoadPromise) return mermaidLoadPromise

  mermaidLoadPromise = new Promise((resolve, reject) => {
    const resolveRuntime = () => {
      const loadedRuntime = getMermaidRuntime()
      if (loadedRuntime) {
        resolve(loadedRuntime)
        return
      }
      reject(new Error('Mermaid 运行时已加载，但未找到可用的全局对象'))
    }

    const handleError = () => {
      reject(new Error(`Mermaid 运行时加载失败：${MERMAID_VENDOR_SCRIPT_URL}`))
    }

    const existingScript = document.querySelector('script[data-mermaid-runtime="vendor"]')
    if (existingScript) {
      existingScript.addEventListener('load', resolveRuntime, { once: true })
      existingScript.addEventListener('error', handleError, { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = MERMAID_VENDOR_SCRIPT_URL
    script.async = true
    script.defer = true
    script.dataset.mermaidRuntime = 'vendor'
    script.addEventListener('load', resolveRuntime, { once: true })
    script.addEventListener('error', handleError, { once: true })
    document.head.appendChild(script)
  }).catch((error) => {
    mermaidLoadPromise = null
    throw error
  })

  return mermaidLoadPromise
}

const viewportRef = ref(null)
const stageRef = ref(null)
const graphRef = ref(null)
const canvasContainer = ref(null)
const isMobileView = ref(window.innerWidth <= MOBILE_BREAKPOINT)

let mobileMediaQuery = null
let mobileMediaHandler = null
let mermaidLoadPromise = null

const isRendering = ref(false)
const renderError = ref('')
const renderReady = ref(false)

const scale = ref(1)
const translateX = ref(0)
const translateY = ref(0)

const graphSize = ref({ width: 0, height: 0 })
const selectedNodeId = ref('')
const highlightMarkerStyle = ref(null)
const pointerState = ref({
  active: false,
  pointerId: null,
  startX: 0,
  startY: 0,
  originX: 0,
  originY: 0,
  dragged: false,
  nodeKey: ''
})
const pinchState = ref({
  active: false,
  startDistance: 0,
  startScale: 1,
  worldX: 0,
  worldY: 0
})

const SURFACE_PADDING = 40
const MIN_SCALE = 0.45
const MAX_SCALE = 4.2
const STEP_SCALE = 1.18
const DEFAULT_FOCUS_SCALE = 0.68
const INITIAL_SCALE_CAP = 1.18
const DRAG_THRESHOLD = 5

let mermaidInitialized = false
let resizeObserver = null
let renderToken = 0
let suppressNodeClickUntil = 0
const interactiveNodeElements = new Map()
const activePointers = new Map()

const zoomPercent = computed(() => `${Math.round(scale.value * 100)}%`)
const isDragging = computed(() => pointerState.value.active && !pinchState.value.active)
const isPinching = computed(() => pinchState.value.active)
const scaledGraphWidth = computed(() => graphSize.value.width * scale.value)
const scaledGraphHeight = computed(() => graphSize.value.height * scale.value)
const stageWidth = computed(() => Math.max(360, scaledGraphWidth.value + SURFACE_PADDING * 2))
const stageHeight = computed(() => Math.max(260, scaledGraphHeight.value + SURFACE_PADDING * 2))
const activeNodeDetail = computed(() => null)

// --- 3D Cloth Physics State ---
let scene, camera, renderer
let clothGeometry, clothMesh
let animationFrameId
let resizeObserver3d = null
let particles = [], constraints = []

const DAMPING = 0.03
const DRAG = 1 - DAMPING
const MASS = 0.1
const xSegs = 24
const ySegs = 18
let clothWidth = 8
let clothHeight = 6

let poleOffset = new THREE.Vector3(0, 0, 0)
let isDragging3D = false
let dragTarget = null
let pointerPos = new THREE.Vector2()
let previousPointerPos = new THREE.Vector2()
let raycaster = new THREE.Raycaster()
let isInteractionActive = false

class Particle {
  constructor(x, y, z, mass) {
    this.position = new THREE.Vector3(x, y, z)
    this.previous = new THREE.Vector3(x, y, z)
    this.original = new THREE.Vector3(x, y, z)
    this.a = new THREE.Vector3(0, 0, 0)
    this.mass = mass
    this.invMass = 1 / mass
    this.tmp = new THREE.Vector3()
    this.tmp2 = new THREE.Vector3()
  }

  addForce(force) {
    this.a.add(this.tmp2.copy(force).multiplyScalar(this.invMass))
  }

  integrate(timesq) {
    const newPos = this.tmp.subVectors(this.position, this.previous)
    newPos.multiplyScalar(DRAG).add(this.position)
    newPos.add(this.a.multiplyScalar(timesq))

    this.tmp = this.previous
    this.previous = this.position
    this.position = newPos
    this.a.set(0, 0, 0)
  }
}

function clothIndex(u, v) {
  return u + v * (xSegs + 1)
}

function initCloth() {
  // Size cloth to fill viewport
  const rect = get3DViewportRect()
  const aspect = Math.max(rect.width, 1) / Math.max(rect.height, 1)
  clothHeight = 7.5
  clothWidth = clothHeight * aspect
  
  const restDist = clothWidth / xSegs

  particles = []
  constraints = []
  for (let v = 0; v <= ySegs; v++) {
    for (let u = 0; u <= xSegs; u++) {
      particles.push(new Particle((u / xSegs) * clothWidth - clothWidth / 2, (v / ySegs) * clothHeight - clothHeight / 2, 0, MASS))
    }
  }
  const restDistX = clothWidth / xSegs
  const restDistY = clothHeight / ySegs
  for (let v = 0; v < ySegs; v++) {
    for (let u = 0; u < xSegs; u++) {
      constraints.push([particles[clothIndex(u, v)], particles[clothIndex(u, v + 1)], restDistY])
      constraints.push([particles[clothIndex(u, v)], particles[clothIndex(u + 1, v)], restDistX])
    }
  }
  for (let u = 0; u < xSegs; u++) {
    constraints.push([particles[clothIndex(u, ySegs)], particles[clothIndex(u + 1, ySegs)], restDistX])
  }
  for (let v = 0; v < ySegs; v++) {
    constraints.push([particles[clothIndex(xSegs, v)], particles[clothIndex(xSegs, v + 1)], restDistY])
  }
}

function satisfyConstraints(p1, p2, distance) {
  const diff = new THREE.Vector3().subVectors(p2.position, p1.position)
  const currentDist = diff.length()
  if (currentDist === 0) return
  const correction = diff.multiplyScalar(1 - distance / currentDist)
  const correctionHalf = correction.multiplyScalar(0.5)
  p1.position.add(correctionHalf)
  p2.position.sub(correctionHalf)
}

function simulate(time) {
  if (!time) return
  // No gravity or wind - cloth stays flat, only reacts to drag
  for (let i = 0; i < particles.length; i++) {
    // Gentle damping to return to rest position
    const p = particles[i]
    const toOriginal = new THREE.Vector3().subVectors(p.original, p.position).multiplyScalar(0.02)
    p.addForce(toOriginal.multiplyScalar(p.mass))
    p.integrate(0.018 * 0.018)
  }
  for (let iter = 0; iter < 5; iter++) {
    for (let i = 0; i < constraints.length; i++) {
      satisfyConstraints(constraints[i][0], constraints[i][1], constraints[i][2])
    }
    // Pin all four edges
    for (let u = 0; u <= xSegs; u++) {
      // Top edge
      const pt = particles[clothIndex(u, ySegs)]
      pt.position.copy(pt.original)
      pt.previous.copy(pt.position)
      // Bottom edge
      const pb = particles[clothIndex(u, 0)]
      pb.position.copy(pb.original)
      pb.previous.copy(pb.position)
    }
    for (let v = 0; v <= ySegs; v++) {
      // Left edge
      const pl = particles[clothIndex(0, v)]
      pl.position.copy(pl.original)
      pl.previous.copy(pl.position)
      // Right edge
      const pr = particles[clothIndex(xSegs, v)]
      pr.position.copy(pr.original)
      pr.previous.copy(pr.position)
    }
  }
}

// --- Texture scroll state ---
const texScrollInfo = ref({ scrollable: false, maxScroll: 0, repeatY: 1, viewportH: 0, canvasH: 0 })
let currentTexScroll = 0

function generateTexture(nodeDetail) {
  const rect = get3DViewportRect()
  const aspect = Math.max(rect.width, 1) / Math.max(rect.height, 1)
  const mobile = isMobileView.value
  const S = mobile ? 2.2 : 1 // font scale for mobile readability

  const W = 2048
  const viewportH = Math.round(W / aspect)

  // --- Measurement pass (iOS layout metrics) ---
  const measureCanvas = document.createElement('canvas')
  measureCanvas.width = W
  measureCanvas.height = 100
  const mCtx = measureCanvas.getContext('2d')
  const fontFamily = '"PingFang SC", "SF Pro Display", "Helvetica Neue", "Microsoft YaHei", sans-serif'
  const pad = Math.round(W * 0.06)
  const contentW = W - pad * 2

  const titleFontSize = Math.round(72 * S)
  const summaryFontSize = Math.round(38 * S)
  const fieldLabelFontSize = Math.round(36 * S)
  const fieldValueFontSize = Math.round(36 * S)
  const fieldLabelLineH = Math.round(52 * S)
  const fieldValueLineH = Math.round(52 * S)

  let contentBottom = 0
  if (nodeDetail) {
    const badgeFS = Math.round(26 * S)
    const badgePadY = Math.round(8 * S)
    const badgeH = badgeFS + badgePadY * 2
    const badgeY = Math.round(48 * S)

    // Title
    let ty = badgeY + badgeH + Math.round(24 * S)
    const titleLineH = Math.round(titleFontSize * 1.2)
    mCtx.font = `700 ${titleFontSize}px ${fontFamily}`
    const titleText = nodeDetail.title || '未知'
    let tLine = ''
    for (const ch of titleText) {
      const test = tLine + ch
      if (mCtx.measureText(test).width > contentW) { tLine = ch; ty += titleLineH } else { tLine = test }
    }
    ty += titleLineH

    // Separator + summary
    let y = ty + Math.round(20 * S) + Math.round(32 * S)
    const sLineH = Math.round(summaryFontSize * 1.65)
    mCtx.font = `400 ${summaryFontSize}px ${fontFamily}`
    const summaryText = nodeDetail.summary || '暂无可展示的节点内容。'
    let sLine = ''
    for (const ch of summaryText) {
      const test = sLine + ch
      if (mCtx.measureText(test).width > contentW) { sLine = ch; y += sLineH } else { sLine = test }
    }
    y += sLineH

    // Fields card
    if (nodeDetail.fields?.length) {
      y += Math.round(40 * S)
      const cardPad = Math.round(28 * S)
      const fieldInnerW = contentW - cardPad * 2
      y += cardPad // top padding

      for (let fi = 0; fi < nodeDetail.fields.length; fi++) {
        const f = nodeDetail.fields[fi]
        y += Math.round(fieldLabelLineH * 0.85)
        mCtx.font = `400 ${fieldValueFontSize}px ${fontFamily}`
        let fl = ''
        for (const ch of String(f.value)) {
          const test = fl + ch
          if (mCtx.measureText(test).width > fieldInnerW) { fl = ch; y += fieldValueLineH } else { fl = test }
        }
        y += fieldValueLineH + Math.round(8 * S)
        if (fi < nodeDetail.fields.length - 1) y += Math.round(24 * S)
      }
      y += cardPad // bottom padding
    }

    contentBottom = y + Math.round(60 * S)
  }

  const H = Math.max(viewportH, contentBottom)

  // --- Render pass (iOS-inspired clean design) ---
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // Pure white background
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)

  // Content
  if (nodeDetail) {
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'

    // ── Type label: small uppercase pill ──
    const typeText = nodeDetail.typeLabel || '节点详情'
    const badgeFS = Math.round(26 * S)
    ctx.font = `600 ${badgeFS}px ${fontFamily}`
    const typeMW = ctx.measureText(typeText).width
    const badgePadX = Math.round(20 * S)
    const badgePadY = Math.round(8 * S)
    const badgeH = badgeFS + badgePadY * 2
    const badgeW = typeMW + badgePadX * 2
    const badgeY = Math.round(48 * S)
    const badgeR = Math.round(badgeH / 2)
    // Subtle gray pill background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.05)'
    ctx.beginPath()
    ctx.roundRect(pad, badgeY, badgeW, badgeH, badgeR)
    ctx.fill()
    ctx.fillStyle = '#6e6e73'
    ctx.fillText(typeText, pad + badgePadX, badgeY + badgePadY)

    // ── Title: large bold black ──
    const titleY = badgeY + badgeH + Math.round(24 * S)
    ctx.fillStyle = '#1d1d1f'
    ctx.font = `700 ${titleFontSize}px ${fontFamily}`
    // Word-wrap title
    const titleText = nodeDetail.title || '未知'
    let tLine = ''
    let ty = titleY
    const titleLineH = Math.round(titleFontSize * 1.2)
    for (const ch of titleText) {
      const test = tLine + ch
      if (ctx.measureText(test).width > contentW) { ctx.fillText(tLine, pad, ty); tLine = ch; ty += titleLineH } else { tLine = test }
    }
    ctx.fillText(tLine, pad, ty)
    ty += titleLineH

    // ── Hairline separator ──
    const sepY = ty + Math.round(20 * S)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)'
    ctx.fillRect(pad, sepY, contentW, Math.round(1 * S))

    // ── Summary text ──
    let y = sepY + Math.round(32 * S)
    ctx.font = `400 ${summaryFontSize}px ${fontFamily}`
    ctx.fillStyle = '#424245'
    const summaryText = nodeDetail.summary || '暂无可展示的节点内容。'
    let sLine = ''
    const sLineH = Math.round(summaryFontSize * 1.65)
    for (const ch of summaryText) {
      const test = sLine + ch
      if (ctx.measureText(test).width > contentW) { ctx.fillText(sLine, pad, y); sLine = ch; y += sLineH } else { sLine = test }
    }
    ctx.fillText(sLine, pad, y)
    y += sLineH

    // ── Fields: grouped card style ──
    if (nodeDetail.fields?.length) {
      y += Math.round(40 * S)
      const cardPad = Math.round(28 * S)
      const cardRadius = Math.round(18 * S)
      const fieldInnerW = contentW - cardPad * 2

      // Card background
      const cardTop = y
      // Pre-calculate card height
      let cardContentH = 0
      const tempCanvas = document.createElement('canvas')
      tempCanvas.width = W
      tempCanvas.height = 100
      const tCtx = tempCanvas.getContext('2d')
      for (let fi = 0; fi < nodeDetail.fields.length; fi++) {
        const f = nodeDetail.fields[fi]
        cardContentH += fieldLabelLineH
        tCtx.font = `400 ${fieldValueFontSize}px ${fontFamily}`
        let fl = ''
        for (const ch of String(f.value)) {
          const test = fl + ch
          if (tCtx.measureText(test).width > fieldInnerW) { fl = ch; cardContentH += fieldValueLineH } else { fl = test }
        }
        cardContentH += fieldValueLineH + Math.round(8 * S) // value last line + gap before separator
        if (fi < nodeDetail.fields.length - 1) cardContentH += Math.round(24 * S) // inter-field gap
      }
      const cardH = cardContentH + cardPad * 2

      // Draw card background
      ctx.fillStyle = '#f5f5f7'
      ctx.beginPath()
      ctx.roundRect(pad, cardTop, contentW, cardH, cardRadius)
      ctx.fill()

      let fy = cardTop + cardPad
      for (let fi = 0; fi < nodeDetail.fields.length; fi++) {
        const field = nodeDetail.fields[fi]

        // Field label - secondary gray
        ctx.fillStyle = '#86868b'
        ctx.font = `500 ${Math.round(fieldLabelFontSize * 0.85)}px ${fontFamily}`
        ctx.fillText(field.label, pad + cardPad, fy)
        fy += Math.round(fieldLabelLineH * 0.85)

        // Field value - primary dark
        ctx.fillStyle = '#1d1d1f'
        ctx.font = `400 ${fieldValueFontSize}px ${fontFamily}`
        let fLine = ''
        for (const ch of String(field.value)) {
          const test = fLine + ch
          if (ctx.measureText(test).width > fieldInnerW) { ctx.fillText(fLine, pad + cardPad, fy); fLine = ch; fy += fieldValueLineH } else { fLine = test }
        }
        ctx.fillText(fLine, pad + cardPad, fy)
        fy += fieldValueLineH + Math.round(8 * S)

        // Hairline between fields (not after last)
        if (fi < nodeDetail.fields.length - 1) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.06)'
          ctx.fillRect(pad + cardPad, fy, fieldInnerW, Math.round(1 * S))
          fy += Math.round(24 * S)
        }
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace

  // Configure UV scroll if content exceeds viewport
  const repeatY = Math.min(1, viewportH / H)
  const scrollable = H > viewportH + 10
  if (scrollable) {
    texture.wrapS = THREE.ClampToEdgeWrapping
    texture.wrapT = THREE.ClampToEdgeWrapping
    texture.repeat.set(1, repeatY)
    texture.offset.set(0, 1 - repeatY) // start from top
  }

  currentTexScroll = 0
  texScrollInfo.value = {
    scrollable,
    maxScroll: scrollable ? (1 - repeatY) : 0,
    repeatY,
    viewportH,
    canvasH: H
  }

  return texture
}

function get3DViewportRect() {
  const rect =
    canvasContainer.value?.parentElement?.getBoundingClientRect?.()
    || viewportRef.value?.getBoundingClientRect?.()
  if (rect && rect.width > 0 && rect.height > 0) return rect
  return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
}

function update3DPointerFromEvent(event) {
  let clientX, clientY
  if (event.touches?.length) { clientX = event.touches[0].clientX; clientY = event.touches[0].clientY }
  else if (event.changedTouches?.length) { clientX = event.changedTouches[0].clientX; clientY = event.changedTouches[0].clientY }
  else { clientX = event.clientX; clientY = event.clientY }
  const rect = get3DViewportRect()
  pointerPos.x = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1
  pointerPos.y = -((clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1
}

function apply3DViewport() {
  if (!camera || !renderer) return
  const rect = get3DViewportRect()
  const w = Math.max(rect.width, 1)
  const h = Math.max(rect.height, 1)
  const camZ = 5
  // FOV to exactly fit cloth height
  const fov = 2 * Math.atan((clothHeight / 2) / camZ) * (180 / Math.PI) * 1.02
  camera.fov = fov
  camera.position.z = camZ
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
}

function init3D() {
  if (!canvasContainer.value) return
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
  camera.position.set(0, 0, 5)
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  apply3DViewport()
  canvasContainer.value.appendChild(renderer.domElement)
  scene.add(new THREE.AmbientLight(0xffffff, 0.6))
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.5)
  dirLight.position.set(5, 5, 10)
  scene.add(dirLight)
  initCloth()
  clothGeometry = new THREE.BufferGeometry()
  const posAttr = new THREE.BufferAttribute(new Float32Array((xSegs + 1) * (ySegs + 1) * 3), 3)
  const uvAttr = new THREE.BufferAttribute(new Float32Array((xSegs + 1) * (ySegs + 1) * 2), 2)
  let idx = 0
  for (let v = 0; v <= ySegs; v++) { for (let u = 0; u <= xSegs; u++) { uvAttr.setXY(idx, u / xSegs, v / ySegs); idx++ } }
  const indices = []
  for (let v = 0; v < ySegs; v++) { for (let u = 0; u < xSegs; u++) { indices.push(u + v * (xSegs + 1), u + 1 + v * (xSegs + 1), u + (v + 1) * (xSegs + 1), u + 1 + v * (xSegs + 1), u + 1 + (v + 1) * (xSegs + 1), u + (v + 1) * (xSegs + 1)) } }
  clothGeometry.setAttribute('position', posAttr)
  clothGeometry.setAttribute('uv', uvAttr)
  clothGeometry.setIndex(indices)
  clothGeometry.computeVertexNormals()
  const texture = generateTexture(activeNodeDetail.value)
  clothMesh = new THREE.Mesh(clothGeometry, new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: 0.8, metalness: 0.1 }))
  scene.add(clothMesh)
  window.addEventListener('resize', apply3DViewport)
  if (typeof ResizeObserver === 'function') { resizeObserver3d = new ResizeObserver(() => apply3DViewport()); resizeObserver3d.observe(canvasContainer.value) }
  animate3D(0)
}

function handleOverlayClick() {
  if (!isInteractionActive) { closeNodeDetail() }
  isInteractionActive = false
}

function getIntersect(event) {
  if (!camera || (!camera.isPerspectiveCamera && !camera.isOrthographicCamera)) return []
  update3DPointerFromEvent(event)
  raycaster.setFromCamera(pointerPos, camera)
  return raycaster.intersectObject(clothMesh)
}

// Scroll mode tracking for smooth UV scrolling
let isScrollMode = false
let scrollVelocity = 0
let scrollMomentumId = null
let lastRawY = 0

function getRawY(event) {
  if (event.touches?.length) return event.touches[0].clientY
  if (event.changedTouches?.length) return event.changedTouches[0].clientY
  return event.clientY
}

function applyTexScroll(delta) {
  const info = texScrollInfo.value
  if (!info.scrollable || !clothMesh?.material?.map) return
  currentTexScroll = Math.max(0, Math.min(info.maxScroll, currentTexScroll - delta))
  clothMesh.material.map.offset.y = 1 - info.repeatY - currentTexScroll
}

function stopScrollMomentum() {
  if (scrollMomentumId) { cancelAnimationFrame(scrollMomentumId); scrollMomentumId = null }
  scrollVelocity = 0
}

function handleDown(event) {
  stopScrollMomentum()
  lastRawY = getRawY(event)
  isScrollMode = false

  update3DPointerFromEvent(event)
  previousPointerPos.copy(pointerPos)
  const intersects = getIntersect(event)
  if (intersects.length > 0) {
    isDragging3D = true; isInteractionActive = true; dragTarget = intersects[0].point
    for (let i = 0; i < particles.length; i++) {
      const dist = particles[i].position.distanceTo(dragTarget)
      if (dist < 2.0) particles[i].addForce(new THREE.Vector3(0, 0, -50 * (1 - dist / 2.0)))
    }
  }
}

function handleMove(event) {
  if (!isDragging3D) return

  const rawY = getRawY(event)
  const rawDeltaY = rawY - lastRawY
  lastRawY = rawY

  const info = texScrollInfo.value

  // Lock into scroll mode once vertical movement dominates and content is scrollable
  if (!isScrollMode && info.scrollable) {
    update3DPointerFromEvent(event)
    const dv = new THREE.Vector2().subVectors(pointerPos, previousPointerPos)
    if (Math.abs(dv.y) > Math.abs(dv.x) * 0.4 && Math.abs(rawDeltaY) > 2) {
      isScrollMode = true
    }
  }

  if (isScrollMode) {
    // Direct pixel-to-UV mapping: fast, no raycasting
    const rect = get3DViewportRect()
    const pixelToUV = info.maxScroll / Math.max(rect.height, 1)
    const uvDelta = rawDeltaY * pixelToUV * 1.5
    applyTexScroll(uvDelta)
    scrollVelocity = uvDelta
    isInteractionActive = true
    return
  }

  // Normal cloth physics drag
  update3DPointerFromEvent(event)
  const dv = new THREE.Vector2().subVectors(pointerPos, previousPointerPos)
  const intersects = getIntersect(event)
  if (intersects.length > 0) {
    const p = intersects[0].point
    const mf = new THREE.Vector3(dv.x * 200, dv.y * 200, Math.abs(dv.x) * 50)
    for (let i = 0; i < particles.length; i++) {
      const dist = particles[i].position.distanceTo(p)
      if (dist < 2.5) particles[i].addForce(mf.clone().multiplyScalar((1 - dist / 2.5) * 25))
    }
    poleOffset.x += (pointerPos.x * 2 - poleOffset.x) * 0.15
    poleOffset.y = pointerPos.y * 1.5
    poleOffset.z += (dv.y * -5 - poleOffset.z) * 0.1
  } else { poleOffset.x *= 0.9; poleOffset.y *= 0.9; poleOffset.z *= 0.9 }
  previousPointerPos.copy(pointerPos)
}

function handleUp() {
  isDragging3D = false; dragTarget = null

  // Scroll momentum (inertia)
  if (isScrollMode && Math.abs(scrollVelocity) > 0.0002) {
    let vel = scrollVelocity
    const tick = () => {
      vel *= 0.92
      if (Math.abs(vel) < 0.0001) { scrollMomentumId = null; return }
      applyTexScroll(vel)
      scrollMomentumId = requestAnimationFrame(tick)
    }
    scrollMomentumId = requestAnimationFrame(tick)
  }

  isScrollMode = false

  const interval = setInterval(() => {
    poleOffset.x *= 0.85; poleOffset.y *= 0.85; poleOffset.z *= 0.85
    if (Math.abs(poleOffset.x) < 0.01 && Math.abs(poleOffset.y) < 0.01 && Math.abs(poleOffset.z) < 0.01) { clearInterval(interval); poleOffset.set(0, 0, 0) }
  }, 16)
  setTimeout(() => { isInteractionActive = false }, 100)
}

function onMouseDown(e) { e.preventDefault(); e.stopPropagation(); handleDown(e) }
function onMouseMove(e) { e.preventDefault(); e.stopPropagation(); handleMove(e) }
function onMouseUp(e) { e.preventDefault(); e.stopPropagation(); handleUp() }
function onTouchStart(e) { e.preventDefault(); e.stopPropagation(); handleDown(e) }
function onTouchMove(e) { e.preventDefault(); e.stopPropagation(); handleMove(e) }
function onTouchEnd(e) { e.preventDefault(); e.stopPropagation(); handleUp() }

function animate3D(time) {
  if (!scene) return
  animationFrameId = requestAnimationFrame(animate3D)
  simulate(time)
  const positions = clothGeometry.attributes.position.array
  let idx = 0
  for (let i = 0; i < particles.length; i++) { positions[idx++] = particles[i].position.x; positions[idx++] = particles[i].position.y; positions[idx++] = particles[i].position.z }
  clothGeometry.attributes.position.needsUpdate = true
  clothGeometry.computeVertexNormals()
  renderer.render(scene, camera)
}

function cleanup3D() {
  stopScrollMomentum()
  isScrollMode = false
  if (animationFrameId) cancelAnimationFrame(animationFrameId)
  animationFrameId = null
  resizeObserver3d?.disconnect()
  resizeObserver3d = null
  if (renderer && renderer.domElement && canvasContainer.value) {
    try { canvasContainer.value.removeChild(renderer.domElement) } catch (e) { /* ignore */ }
  }
  if (clothGeometry) { clothGeometry.dispose(); clothGeometry = null }
  if (clothMesh && clothMesh.material) {
    if (clothMesh.material.map) clothMesh.material.map.dispose()
    clothMesh.material.dispose()
    clothMesh = null
  }
  if (renderer) { renderer.dispose(); renderer = null }
  scene = null
  camera = null
  window.removeEventListener('resize', apply3DViewport)
}

watch(activeNodeDetail, async (newVal) => {
  if (newVal) { await nextTick(); init3D() } else { cleanup3D() }
})

const stageStyle = computed(() => ({
  transform: `translate(${translateX.value}px, ${translateY.value}px)`,
  width: `${stageWidth.value}px`,
  height: `${stageHeight.value}px`
}))

const surfaceStyle = computed(() => ({
  width: `${stageWidth.value}px`,
  height: `${stageHeight.value}px`,
  '--graph-width': `${graphSize.value.width}px`,
  '--graph-height': `${graphSize.value.height}px`,
  '--graph-scale': String(scale.value),
  '--surface-padding': `${SURFACE_PADDING}px`
}))

async function ensureMermaidInitialized() {
  const mermaidRuntime = await loadMermaidRuntime()
  if (mermaidInitialized) return mermaidRuntime
  mermaidRuntime.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    deterministicIds: false,
    fontFamily: '"Noto Sans SC", "Microsoft YaHei", "PingFang SC", sans-serif',
    flowchart: {
      htmlLabels: false,
      curve: 'basis'
    },
    themeVariables: {
      background: 'transparent',
      primaryColor: '#27190f',
      primaryTextColor: '#fff4d1',
      primaryBorderColor: '#d4a853',
      lineColor: '#c9a15a',
      tertiaryColor: '#161a26',
      clusterBkg: 'rgba(18, 22, 34, 0.82)',
      clusterBorder: '#5e6b82',
      fontSize: '15px'
    }
  })
  mermaidInitialized = true
  return mermaidRuntime
}

function clampScale(nextScale) {
  return Math.max(MIN_SCALE, Math.min(MAX_SCALE, Number(nextScale) || 1))
}

function getViewportMetrics() {
  const el = viewportRef.value
  if (!el) {
    return {
      width: 0,
      height: 0,
      left: 0,
      top: 0
    }
  }
  const rect = el.getBoundingClientRect()
  return {
    width: rect.width,
    height: rect.height,
    left: rect.left,
    top: rect.top
  }
}

function getGraphMetrics() {
  const graphEl = graphRef.value
  const svgEl = graphEl?.querySelector('svg')
  if (!svgEl) return { width: 0, height: 0 }

  const widthAttr = Number(svgEl.getAttribute('width'))
  const heightAttr = Number(svgEl.getAttribute('height'))
  if (Number.isFinite(widthAttr) && widthAttr > 0 && Number.isFinite(heightAttr) && heightAttr > 0) {
    return { width: widthAttr, height: heightAttr }
  }

  const viewBox = svgEl.viewBox?.baseVal
  if (viewBox && viewBox.width > 0 && viewBox.height > 0) {
    return { width: viewBox.width, height: viewBox.height }
  }

  const rect = svgEl.getBBox?.()
  if (rect && rect.width > 0 && rect.height > 0) {
    return { width: rect.width, height: rect.height }
  }

  const domRect = svgEl.getBoundingClientRect()
  return {
    width: domRect.width || 0,
    height: domRect.height || 0
  }
}

function setView(nextScale, nextX, nextY) {
  scale.value = clampScale(nextScale)
  translateX.value = Number.isFinite(Number(nextX)) ? Number(nextX) : 0
  translateY.value = Number.isFinite(Number(nextY)) ? Number(nextY) : 0
}

function fitGraphToViewport() {
  const viewport = getViewportMetrics()
  const size = graphSize.value
  if (!viewport.width || !viewport.height || !size.width || !size.height) {
    setView(1, 24, 24)
    return
  }

  const widthRatio = (viewport.width - SURFACE_PADDING * 2 - 24) / size.width
  const heightRatio = (viewport.height - SURFACE_PADDING * 2 - 72) / size.height
  const fitScale = clampScale(Math.min(widthRatio, heightRatio, INITIAL_SCALE_CAP))
  const nextScale = clampScale(Math.min(
    INITIAL_SCALE_CAP,
    Math.max(fitScale, DEFAULT_FOCUS_SCALE, fitScale * 1.32)
  ))
  const totalWidth = size.width * nextScale + SURFACE_PADDING * 2
  const totalHeight = size.height * nextScale + SURFACE_PADDING * 2
  const nextX = (viewport.width - totalWidth) / 2
  const nextY = (viewport.height - totalHeight) / 2
  setView(nextScale, nextX, nextY)
}

function zoomBy(factor, originX = null, originY = null) {
  const viewport = getViewportMetrics()
  if (!viewport.width || !viewport.height) return

  const centerX = originX ?? (viewport.width / 2)
  const centerY = originY ?? (viewport.height / 2)
  const previousScale = scale.value
  const nextScale = clampScale(previousScale * factor)

  if (Math.abs(nextScale - previousScale) < 0.0001) return

  const worldX = (centerX - translateX.value - SURFACE_PADDING) / previousScale
  const worldY = (centerY - translateY.value - SURFACE_PADDING) / previousScale
  const nextX = centerX - SURFACE_PADDING - worldX * nextScale
  const nextY = centerY - SURFACE_PADDING - worldY * nextScale

  setView(nextScale, nextX, nextY)
}

function zoomIn() {
  zoomBy(STEP_SCALE)
}

function zoomOut() {
  zoomBy(1 / STEP_SCALE)
}

function resetView() {
  fitGraphToViewport()
}

function handleEditButtonClick() {
  emit('edit-raw', selectedNodeId.value || '')
}

function getNodeKeyFromDomId(domId = '') {
  const safeDomId = String(domId || '').trim()
  if (!safeDomId) return ''

  if (props.nodeDetails?.[safeDomId]) return safeDomId

  const dataId = safeDomId.replace(/^flowchart-/, '').replace(/-\d+$/, '')
  if (props.nodeDetails?.[dataId]) return dataId

  return ''
}

function getNodeKeyFromTarget(target) {
  const nodeEl = target?.closest?.('g.node')
  if (!nodeEl) return ''
  return nodeEl.getAttribute('data-node-key')
    || getNodeKeyFromDomId(nodeEl.getAttribute('data-id') || nodeEl.id)
}

function syncSelectedNodeHighlight() {
  interactiveNodeElements.forEach((nodeEl, nodeId) => {
    nodeEl.classList.toggle('active-node', nodeId === selectedNodeId.value)
  })
}

function clearHighlightMarker() {
  highlightMarkerStyle.value = null
}

function syncHighlightMarker() {
  const nodeId = String(props.highlightNodeId || '').trim()
  if (!nodeId || !renderReady.value) {
    clearHighlightMarker()
    return
  }

  const stageEl = stageRef.value
  const nodeEl = interactiveNodeElements.get(nodeId)
  if (!stageEl || !nodeEl) {
    clearHighlightMarker()
    return
  }

  const stageRect = stageEl.getBoundingClientRect()
  const nodeRect = nodeEl.getBoundingClientRect()
  if (!stageRect.width || !stageRect.height || !nodeRect.width || !nodeRect.height) {
    clearHighlightMarker()
    return
  }

  const markerLeft = Math.max(
    14,
    nodeRect.left - stageRect.left + Math.min(nodeRect.width * 0.18, 22)
  )
  const markerTop = Math.max(
    14,
    nodeRect.top - stageRect.top + Math.min(nodeRect.height * 0.18, 18)
  )

  highlightMarkerStyle.value = {
    left: `${markerLeft}px`,
    top: `${markerTop}px`
  }
}

function openNodeDetail(nodeId = '') {
  if (!nodeId || !props.nodeDetails?.[nodeId]) return
  selectedNodeId.value = nodeId
  syncSelectedNodeHighlight()
  emit('edit-raw', nodeId)
}

function refreshInteractiveNodes() {
  interactiveNodeElements.clear()

  const svgEl = graphRef.value?.querySelector('svg')
  if (!svgEl) {
    selectedNodeId.value = ''
    clearHighlightMarker()
    return
  }

  svgEl.querySelectorAll('g.node').forEach((nodeEl) => {
    const rawNodeId = getNodeKeyFromDomId(nodeEl.getAttribute('data-id') || nodeEl.id)
    if (!rawNodeId || !props.nodeDetails?.[rawNodeId]) {
      nodeEl.classList.remove('interactive-node', 'active-node')
      nodeEl.removeAttribute('data-node-key')
      return
    }

    nodeEl.classList.add('interactive-node')
    nodeEl.setAttribute('data-node-key', rawNodeId)
    nodeEl.style.pointerEvents = 'auto'
    interactiveNodeElements.set(rawNodeId, nodeEl)
  })

  if (selectedNodeId.value && !props.nodeDetails?.[selectedNodeId.value]) {
    selectedNodeId.value = ''
  }
  syncSelectedNodeHighlight()
  syncHighlightMarker()
}

function closeNodeDetail() {
  cleanup3D()
  selectedNodeId.value = ''
  syncSelectedNodeHighlight()
}

function resetPointerState() {
  pointerState.value = {
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    originX: translateX.value,
    originY: translateY.value,
    dragged: false,
    nodeKey: ''
  }
}

function resetPinchState() {
  pinchState.value = {
    active: false,
    startDistance: 0,
    startScale: scale.value,
    worldX: 0,
    worldY: 0
  }
}

function getFirstTwoPointers() {
  return Array.from(activePointers.values()).slice(0, 2)
}

function startPinchGesture() {
  const viewport = getViewportMetrics()
  const [firstPointer, secondPointer] = getFirstTwoPointers()
  if (!viewport.width || !viewport.height || !firstPointer || !secondPointer) return

  const centerX = ((firstPointer.clientX + secondPointer.clientX) / 2) - viewport.left
  const centerY = ((firstPointer.clientY + secondPointer.clientY) / 2) - viewport.top
  const startDistance = Math.max(
    1,
    Math.hypot(
      secondPointer.clientX - firstPointer.clientX,
      secondPointer.clientY - firstPointer.clientY
    )
  )

  pinchState.value = {
    active: true,
    startDistance,
    startScale: scale.value,
    worldX: (centerX - translateX.value - SURFACE_PADDING) / scale.value,
    worldY: (centerY - translateY.value - SURFACE_PADDING) / scale.value
  }

  pointerState.value.dragged = true
  pointerState.value.nodeKey = ''
  suppressNodeClickUntil = Date.now() + 220
}

function updatePinchGesture() {
  if (!pinchState.value.active) return
  const viewport = getViewportMetrics()
  const [firstPointer, secondPointer] = getFirstTwoPointers()
  if (!viewport.width || !viewport.height || !firstPointer || !secondPointer) return

  const centerX = ((firstPointer.clientX + secondPointer.clientX) / 2) - viewport.left
  const centerY = ((firstPointer.clientY + secondPointer.clientY) / 2) - viewport.top
  const distance = Math.max(
    1,
    Math.hypot(
      secondPointer.clientX - firstPointer.clientX,
      secondPointer.clientY - firstPointer.clientY
    )
  )
  const ratio = distance / pinchState.value.startDistance
  const nextScale = clampScale(pinchState.value.startScale * ratio)
  const nextX = centerX - SURFACE_PADDING - pinchState.value.worldX * nextScale
  const nextY = centerY - SURFACE_PADDING - pinchState.value.worldY * nextScale

  setView(nextScale, nextX, nextY)
}

async function renderGraph() {
  const graphText = String(props.graphDefinition || '').trim()
  renderToken += 1
  const currentToken = renderToken

  if (!graphText) {
    renderReady.value = false
    renderError.value = ''
    isRendering.value = false
    graphSize.value = { width: 0, height: 0 }
    selectedNodeId.value = ''
    clearHighlightMarker()
    interactiveNodeElements.clear()
    activePointers.clear()
    resetPointerState()
    resetPinchState()
    if (graphRef.value) graphRef.value.innerHTML = ''
    return
  }

  isRendering.value = true
  renderReady.value = false
  renderError.value = ''

  try {
    const mermaidRuntime = await ensureMermaidInitialized()
    const result = await mermaidRuntime.render(`memory-mermaid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, graphText)
    if (currentToken !== renderToken) return

    if (graphRef.value) {
      graphRef.value.innerHTML = result?.svg || ''
    }

    await nextTick()
    await new Promise(resolve => requestAnimationFrame(resolve))

    if (graphRef.value) {
      const svgEl = graphRef.value.querySelector('svg')
      if (svgEl) {
        svgEl.removeAttribute('width')
        svgEl.removeAttribute('height')
        svgEl.style.maxWidth = 'none'
        svgEl.style.maxHeight = 'none'
        svgEl.style.overflow = 'visible'
        svgEl.style.display = 'block'
        svgEl.setAttribute('preserveAspectRatio', 'xMinYMin meet')
      }
    }

    graphSize.value = getGraphMetrics()
    fitGraphToViewport()
    renderReady.value = true

    await nextTick()
    refreshInteractiveNodes()
  } catch (error) {
    if (currentToken !== renderToken) return
    renderError.value = error?.message || '未知渲染错误'
    renderReady.value = false
    selectedNodeId.value = ''
    clearHighlightMarker()
    interactiveNodeElements.clear()
    activePointers.clear()
    resetPointerState()
    resetPinchState()
    if (graphRef.value) graphRef.value.innerHTML = ''
  } finally {
    if (currentToken === renderToken) {
      isRendering.value = false
    }
  }
}

function handleWheel(event) {
  if (activeNodeDetail.value) return
  if (!renderReady.value) return
  const viewport = getViewportMetrics()
  const pointerX = event.clientX - viewport.left
  const pointerY = event.clientY - viewport.top
  const factor = event.deltaY < 0 ? STEP_SCALE : (1 / STEP_SCALE)
  zoomBy(factor, pointerX, pointerY)
}

function handlePointerDown(event) {
  if (activeNodeDetail.value) return
  if (!renderReady.value) return
  if (event.pointerType === 'mouse' && event.button !== 0) return

  activePointers.set(event.pointerId, {
    pointerId: event.pointerId,
    clientX: event.clientX,
    clientY: event.clientY
  })

  if (viewportRef.value?.setPointerCapture) {
    try {
      viewportRef.value.setPointerCapture(event.pointerId)
    } catch (error) {
      // ignore
    }
  }

  if (activePointers.size >= 2) {
    startPinchGesture()
    return
  }

  pointerState.value = {
    active: true,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    originX: translateX.value,
    originY: translateY.value,
    dragged: false,
    nodeKey: getNodeKeyFromTarget(event.target)
  }
}

function handlePointerMove(event) {
  if (activeNodeDetail.value) return
  if (!activePointers.has(event.pointerId)) return

  activePointers.set(event.pointerId, {
    pointerId: event.pointerId,
    clientX: event.clientX,
    clientY: event.clientY
  })

  if (activePointers.size >= 2) {
    if (!pinchState.value.active) {
      startPinchGesture()
    }
    updatePinchGesture()
    return
  }

  if (!pointerState.value.active || pointerState.value.pointerId !== event.pointerId) return

  const deltaX = event.clientX - pointerState.value.startX
  const deltaY = event.clientY - pointerState.value.startY

  if (!pointerState.value.dragged && Math.hypot(deltaX, deltaY) >= DRAG_THRESHOLD) {
    pointerState.value.dragged = true
  }

  translateX.value = pointerState.value.originX + deltaX
  translateY.value = pointerState.value.originY + deltaY
}

function handlePointerUp(event) {
  if (activeNodeDetail.value) return
  const hadPointer = activePointers.has(event.pointerId)
  const wasPinching = pinchState.value.active

  if (viewportRef.value?.releasePointerCapture) {
    try {
      viewportRef.value.releasePointerCapture(event.pointerId)
    } catch (error) {
      // ignore
    }
  }

  if (hadPointer) {
    activePointers.delete(event.pointerId)
  }

  if (wasPinching) {
    resetPinchState()
    if (activePointers.size >= 2) {
      startPinchGesture()
      return
    }
    if (activePointers.size === 1) {
      const remainingPointer = Array.from(activePointers.values())[0]
      pointerState.value = {
        active: true,
        pointerId: remainingPointer.pointerId,
        startX: remainingPointer.clientX,
        startY: remainingPointer.clientY,
        originX: translateX.value,
        originY: translateY.value,
        dragged: true,
        nodeKey: ''
      }
      suppressNodeClickUntil = Date.now() + 220
      return
    }
    resetPointerState()
    return
  }

  if (!pointerState.value.active || pointerState.value.pointerId !== event.pointerId) {
    if (!activePointers.size) {
      resetPointerState()
    }
    return
  }

  const didDrag = pointerState.value.dragged
  const nodeKey = pointerState.value.nodeKey
  resetPointerState()

  if (didDrag) {
    suppressNodeClickUntil = Date.now() + 180
    return
  }

  if (nodeKey && Date.now() >= suppressNodeClickUntil) {
    openNodeDetail(nodeKey)
  }
}

function handleWindowKeydown(event) {
  if (event.key === 'Escape' && activeNodeDetail.value) {
    closeNodeDetail()
  }
}

watch(
  () => props.graphDefinition,
  () => {
    renderGraph()
  },
  { immediate: true }
)

watch(
  () => props.nodeDetails,
  () => {
    nextTick(() => {
      refreshInteractiveNodes()
    })
  },
  { deep: true }
)

watch(
  () => props.highlightNodeId,
  () => {
    nextTick(() => {
      requestAnimationFrame(() => {
        syncHighlightMarker()
      })
    })
  }
)

watch(scale, () => {
  nextTick(() => {
    requestAnimationFrame(() => {
      syncHighlightMarker()
    })
  })
})

onMounted(() => {
  resizeObserver = new ResizeObserver(() => {
    if (renderReady.value) {
      fitGraphToViewport()
    }
  })

  if (viewportRef.value) {
    resizeObserver.observe(viewportRef.value)
  }

  // Mobile detection via matchMedia
  if (typeof window.matchMedia === 'function') {
    mobileMediaQuery = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`)
    isMobileView.value = mobileMediaQuery.matches
    mobileMediaHandler = (e) => { isMobileView.value = e.matches }
    if (mobileMediaQuery.addEventListener) {
      mobileMediaQuery.addEventListener('change', mobileMediaHandler)
    } else if (mobileMediaQuery.addListener) {
      mobileMediaQuery.addListener(mobileMediaHandler)
    }
  }

  window.addEventListener('keydown', handleWindowKeydown)

  nextTick(() => {
    renderGraph()
  })
})

onBeforeUnmount(() => {
  cleanup3D()
  resizeObserver?.disconnect?.()
  resizeObserver = null
  activePointers.clear()
  interactiveNodeElements.clear()
  window.removeEventListener('keydown', handleWindowKeydown)
  if (mobileMediaQuery && mobileMediaHandler) {
    try {
      if (mobileMediaQuery.removeEventListener) {
        mobileMediaQuery.removeEventListener('change', mobileMediaHandler)
      } else if (mobileMediaQuery.removeListener) {
        mobileMediaQuery.removeListener(mobileMediaHandler)
      }
    } catch(e) { /* ignore */ }
    mobileMediaQuery = null
    mobileMediaHandler = null
  }
})
</script>

<style scoped>
.mermaid-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 620px;
}

.viewport-toolbar {
  position: absolute;
  top: 14px;
  right: 14px;
  z-index: 5;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 16px;
  border: 1px solid rgba(212, 168, 83, 0.16);
  background:
    linear-gradient(135deg, rgba(212, 168, 83, 0.08), rgba(120, 135, 255, 0.04)),
    rgba(17, 20, 30, 0.66);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.03),
    0 10px 24px rgba(0, 0, 0, 0.22);
  backdrop-filter: blur(10px);
}

.toolbar-btn {
  width: 34px;
  height: 34px;
  border: 1px solid rgba(212, 168, 83, 0.2);
  border-radius: 10px;
  background: rgba(22, 24, 35, 0.66);
  color: #f4d894;
  cursor: pointer;
  transition: transform 0.18s ease, border-color 0.18s ease, background 0.18s ease, color 0.18s ease;
}

.toolbar-btn:hover {
  transform: translateY(-1px);
  border-color: rgba(212, 168, 83, 0.42);
  background: rgba(38, 31, 20, 0.82);
  color: #fff3c6;
}

.toolbar-btn-edit {
  color: #ffe7b3;
}

.toolbar-btn-edit:hover {
  color: #fff7d8;
}

.zoom-badge {
  min-width: 58px;
  padding: 7px 10px;
  border-radius: 999px;
  background: rgba(212, 168, 83, 0.12);
  border: 1px solid rgba(212, 168, 83, 0.22);
  color: #ffe8af;
  font-size: 12px;
  font-weight: 700;
  text-align: center;
}

.graph-viewport {
  position: relative;
  min-height: 620px;
  height: min(74vh, 860px);
  overflow: hidden;
  border-radius: 18px;
  border: 1px solid rgba(212, 168, 83, 0.16);
  background:
    radial-gradient(circle at top center, rgba(212, 168, 83, 0.12), transparent 32%),
    radial-gradient(circle at 20% 15%, rgba(255, 255, 255, 0.05), transparent 22%),
    linear-gradient(180deg, rgba(13, 16, 26, 0.96), rgba(21, 16, 25, 0.98));
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.025),
    inset 0 40px 80px rgba(255, 255, 255, 0.015),
    0 18px 40px rgba(0, 0, 0, 0.24);
  cursor: grab;
  touch-action: none;
  isolation: isolate;
}

.graph-viewport.dragging,
.graph-viewport.pinching {
  cursor: grabbing;
}

.graph-viewport.loading {
  cursor: progress;
}

.graph-backdrop {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image:
    linear-gradient(rgba(212, 168, 83, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(212, 168, 83, 0.05) 1px, transparent 1px);
  background-size: 40px 40px;
  mask-image: radial-gradient(circle at center, rgba(0, 0, 0, 0.95), transparent 92%);
}

.graph-stage {
  position: absolute;
  left: 0;
  top: 0;
  will-change: transform;
}

.graph-current-node-marker {
  position: absolute;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 999px;
  color: #ffffff;
  pointer-events: none;
  background:
    radial-gradient(circle at 30% 28%, rgba(255, 255, 255, 0.42), rgba(255, 255, 255, 0.09) 55%, rgba(255, 255, 255, 0.02) 100%),
    rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.24);
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.08),
    0 0 18px rgba(255, 255, 255, 0.26),
    0 10px 18px rgba(0, 0, 0, 0.26);
  transform: translate(-70%, -82%);
  backdrop-filter: blur(4px);
  animation: current-node-pointer-glow 2.1s ease-in-out infinite;
}

.graph-current-node-marker i {
  font-size: 16px;
  transform: rotate(-14deg);
  filter: drop-shadow(0 0 10px rgba(255, 255, 255, 0.58));
}

@keyframes current-node-pointer-glow {
  0%, 100% {
    box-shadow:
      0 0 0 1px rgba(255, 255, 255, 0.08),
      0 0 14px rgba(255, 255, 255, 0.18),
      0 10px 18px rgba(0, 0, 0, 0.22);
  }
  50% {
    box-shadow:
      0 0 0 1px rgba(255, 255, 255, 0.14),
      0 0 24px rgba(255, 255, 255, 0.34),
      0 12px 22px rgba(0, 0, 0, 0.3);
  }
}

.graph-surface {
  box-sizing: border-box;
  min-width: 360px;
  min-height: 260px;
  padding: var(--surface-padding, 40px);
  user-select: none;
}

.graph-surface :deep(svg) {
  display: block;
  width: calc(var(--graph-width, 0px) * var(--graph-scale, 1));
  height: calc(var(--graph-height, 0px) * var(--graph-scale, 1));
  max-width: none !important;
  max-height: none !important;
  overflow: visible;
  shape-rendering: geometricPrecision;
  text-rendering: geometricPrecision;
  image-rendering: optimizeQuality;
  filter:
    drop-shadow(0 16px 24px rgba(0, 0, 0, 0.22))
    drop-shadow(0 0 18px rgba(212, 168, 83, 0.08));
}

.graph-surface :deep(.edgeLabel),
.graph-surface :deep(.label),
.graph-surface :deep(foreignObject),
.graph-surface :deep(text),
.graph-surface :deep(tspan) {
  font-family: "Noto Sans SC", "Microsoft YaHei", "PingFang SC", sans-serif !important;
}

.graph-surface.ready :deep(svg) {
  opacity: 1;
}

.graph-surface :deep(g.node.interactive-node) {
  cursor: pointer;
  pointer-events: auto;
  transition: filter 0.18s ease;
}

.graph-surface :deep(g.node.interactive-node:hover) {
  filter:
    drop-shadow(0 0 14px rgba(255, 220, 150, 0.2))
    drop-shadow(0 0 22px rgba(212, 168, 83, 0.16));
}

.graph-surface :deep(g.node.interactive-node.active-node) {
  filter:
    drop-shadow(0 0 18px rgba(255, 227, 163, 0.28))
    drop-shadow(0 0 28px rgba(212, 168, 83, 0.2));
}

.graph-surface :deep(g.node.interactive-node.active-node rect),
.graph-surface :deep(g.node.interactive-node.active-node circle),
.graph-surface :deep(g.node.interactive-node.active-node ellipse),
.graph-surface :deep(g.node.interactive-node.active-node polygon),
.graph-surface :deep(g.node.interactive-node.active-node path) {
  stroke: #ffe2a0 !important;
  stroke-width: 2.35px !important;
}

.graph-surface :deep(g.node.interactive-node.active-node text),
.graph-surface :deep(g.node.interactive-node.active-node tspan) {
  fill: #fff8e0 !important;
  font-weight: 700 !important;
}

.graph-overlay {
  position: absolute;
  inset: 0;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(8, 10, 16, 0.24);
  backdrop-filter: blur(2px);
}

.overlay-card {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  max-width: min(520px, 92%);
  padding: 14px 18px;
  border-radius: 14px;
  border: 1px solid rgba(212, 168, 83, 0.2);
  background: rgba(22, 24, 35, 0.9);
  color: #fff4d3;
  box-shadow: 0 16px 30px rgba(0, 0, 0, 0.24);
}

.overlay-card.error {
  align-items: flex-start;
  border-color: rgba(255, 142, 142, 0.24);
  color: #ffd8d8;
}

.overlay-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.overlay-text strong {
  font-size: 14px;
  font-weight: 700;
}

.overlay-text small {
  color: rgba(255, 255, 255, 0.66);
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}

.overlay-action {
  border: 1px solid rgba(212, 168, 83, 0.22);
  border-radius: 10px;
  background: rgba(212, 168, 83, 0.12);
  color: #fff0c6;
  padding: 8px 12px;
  cursor: pointer;
  flex-shrink: 0;
}

.graph-hint {
  position: absolute;
  left: 16px;
  bottom: 14px;
  z-index: 3;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  pointer-events: none;
}

.graph-hint span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(14, 17, 27, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.68);
  font-size: 11px;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.16);
}

.graph-detail-overlay {
  position: absolute;
  inset: 0;
  z-index: 8;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(20px) saturate(1.8);
  -webkit-backdrop-filter: blur(20px) saturate(1.8);
  overflow: hidden;
  border-radius: inherit;
  contain: layout paint size;
}

.canvas-container {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  overflow: hidden;
  border-radius: inherit;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-user-drag: none;
  z-index: 9;
}

.canvas-container:active {
  cursor: grabbing;
}

.graph-detail-close-3d {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 10;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 0.5px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(12px) saturate(1.5);
  -webkit-backdrop-filter: blur(12px) saturate(1.5);
  color: rgba(255, 255, 255, 0.9);
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}

.graph-detail-close-3d:hover {
  background: rgba(255, 255, 255, 0.25);
  color: #fff;
}

.graph-detail-close-3d:active {
  transform: scale(0.92);
  background: rgba(255, 255, 255, 0.3);
}

@media (max-width: 760px) {
  .graph-viewport {
    min-height: 520px;
    height: 62vh;
  }

  .viewport-toolbar {
    top: 10px;
    right: 10px;
    padding: 6px 8px;
    gap: 6px;
  }

  .toolbar-btn {
    width: 32px;
    height: 32px;
  }

  .zoom-badge {
    min-width: 52px;
    padding: 6px 8px;
    font-size: 11px;
  }

  .graph-hint {
    left: 10px;
    right: 10px;
    bottom: 10px;
  }

  .graph-detail-close-3d {
    top: 10px;
    right: 10px;
    width: 32px;
    height: 32px;
    font-size: 14px;
  }
}

/* ── 滚动提示（iOS 风格磨砂药丸） ── */
.scroll-hint-bar {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 11;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 16px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.18);
  backdrop-filter: blur(12px) saturate(1.5);
  -webkit-backdrop-filter: blur(12px) saturate(1.5);
  border: 0.5px solid rgba(255, 255, 255, 0.25);
  color: rgba(255, 255, 255, 0.9);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.2px;
  pointer-events: none;
  animation: scrollHintFade 3s ease-in-out infinite;
}

@keyframes scrollHintFade {
  0%, 100% { opacity: 0.8; }
  50% { opacity: 0.4; }
}
</style>