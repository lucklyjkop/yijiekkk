<template>
  <div ref="containerRef" class="map3d-container">
    <!-- Loading overlay -->
    <div v-if="isLoading" class="loading-overlay">
      <div class="loading-spinner"></div>
      <span>地图生成中...</span>
    </div>
    
    <!-- UI Controls -->
    <div class="map-controls" v-if="showControls">
      <button class="control-btn" @click="resetCamera" title="重置视角">
        <i class="fas fa-sync-alt"></i>
      </button>
      <button class="control-btn" @click="toggleAutoRotate" :class="{ active: autoRotate }" title="自动旋转">
        <i class="fas fa-redo"></i>
      </button>
      <button class="control-btn" @click="toggleLabels" :class="{ active: showLabels }" title="显示标签">
        <i class="fas fa-tag"></i>
      </button>
      <button v-if="showSettingsControl" class="control-btn" @click="$emit('settings-click')" title="地图设置">
        <i class="fas fa-cog"></i>
      </button>
    </div>

    <!-- Location Info -->
    <div class="location-tooltip" v-if="hoveredLocation" :style="tooltipStyle">
      <div class="tooltip-header">
        <i class="fas fa-map-marker-alt"></i>
        <span>{{ hoveredLocation.name }}</span>
      </div>
      <div class="tooltip-body" v-if="hoveredLocation.description">
        {{ hoveredLocation.description }}
      </div>
    </div>

    <!-- Coordinate Display -->
    <div class="coord-display" v-if="showCoordinates && mouseWorldPos">
      <i class="fas fa-crosshairs"></i>
      <span>{{ Math.round(mouseWorldPos.x) }}, {{ Math.round(mouseWorldPos.y) }}</span>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, computed, nextTick } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

const props = defineProps({
  mapData: {
    type: Object,
    required: true
  },
  playerPoint: {
    type: Object,
    default: null
  },
  selectedPoint: {
    type: Object,
    default: null
  },
  showControls: {
    type: Boolean,
    default: true
  },
  showCoordinates: {
    type: Boolean,
    default: true
  },
  showSettingsControl: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['click', 'settings-click', 'hover-region'])

// Refs
const containerRef = ref(null)
const isLoading = ref(true)
const autoRotate = ref(false)
const showLabels = ref(true)
const hoveredLocation = ref(null)
const tooltipStyle = ref({})
const mouseWorldPos = ref(null)

// Three.js objects
let scene, camera, renderer, controls
let animationFrameId = null
let regionMeshes = []
let poiMeshes = []
let labelSprites = []
let playerMarker = null
let selectedMarker = null
let gridHelper = null
let glowParticles = null

// Constants
const SCALE_FACTOR = 0.01 // Convert map coords to 3D world
const TERRAIN_HEIGHT = 2
const POI_HEIGHT = 8
const GRID_SIZE = 100
const GRID_DIVISIONS = 50

// Color palette
const COLORS = {
  background: 0x0a1628,
  grid: 0x1a4a6e,
  gridCenter: 0x2d7ab8,
  terrain: 0x1a8a6e,
  terrainEdge: 0x0d5a4a,
  terrainGlow: 0x00ffaa,
  poi: 0x00aaff,
  poiGlow: 0x44ddff,
  player: 0x44ff88,
  selected: 0xffaa00,
  ocean: 0x0a2a4a,
  text: 0xffffff
}

// Initialize Three.js scene
function initScene() {
  const container = containerRef.value
  if (!container) return

  // Scene
  scene = new THREE.Scene()
  scene.background = new THREE.Color(COLORS.background)
  scene.fog = new THREE.FogExp2(COLORS.background, 0.008)

  // Camera
  const aspect = container.clientWidth / container.clientHeight
  camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 1000)
  camera.position.set(0, 50, 60)
  camera.lookAt(0, 0, 0)

  // Renderer
  renderer = new THREE.WebGLRenderer({ 
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  })
  renderer.setSize(container.clientWidth, container.clientHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.2
  container.appendChild(renderer.domElement)

  // Controls
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.05
  controls.maxPolarAngle = Math.PI / 2.2
  controls.minDistance = 20
  controls.maxDistance = 150
  controls.autoRotate = autoRotate.value
  controls.autoRotateSpeed = 0.5

  // Lights
  setupLights()

  // Grid
  createGrid()

  // Particles
  createParticles()

  // Event listeners
  renderer.domElement.addEventListener('mousemove', onMouseMove)
  renderer.domElement.addEventListener('click', onMouseClick)
  renderer.domElement.addEventListener('touchstart', onTouchStart, { passive: false })
  renderer.domElement.addEventListener('touchend', onTouchEnd)
  
  // 禁用浏览器默认触摸行为，让 OrbitControls 处理
  renderer.domElement.style.touchAction = 'none'
  window.addEventListener('resize', onWindowResize)
}

function setupLights() {
  // Ambient light
  const ambientLight = new THREE.AmbientLight(0x334455, 0.4)
  scene.add(ambientLight)

  // Main directional light
  const mainLight = new THREE.DirectionalLight(0xffffff, 1)
  mainLight.position.set(30, 50, 30)
  mainLight.castShadow = true
  mainLight.shadow.mapSize.width = 2048
  mainLight.shadow.mapSize.height = 2048
  mainLight.shadow.camera.near = 10
  mainLight.shadow.camera.far = 200
  mainLight.shadow.camera.left = -50
  mainLight.shadow.camera.right = 50
  mainLight.shadow.camera.top = 50
  mainLight.shadow.camera.bottom = -50
  scene.add(mainLight)

  // Rim light (cyan glow)
  const rimLight = new THREE.DirectionalLight(0x00ffff, 0.5)
  rimLight.position.set(-20, 30, -20)
  scene.add(rimLight)

  // Bottom glow
  const bottomLight = new THREE.PointLight(0x0088ff, 0.8, 100)
  bottomLight.position.set(0, -10, 0)
  scene.add(bottomLight)
}

function createGrid() {
  // Custom shader grid for sci-fi effect
  const gridGeometry = new THREE.PlaneGeometry(GRID_SIZE * 2, GRID_SIZE * 2, GRID_DIVISIONS, GRID_DIVISIONS)
  
  const gridMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor1: { value: new THREE.Color(COLORS.grid) },
      uColor2: { value: new THREE.Color(COLORS.gridCenter) },
      uOpacity: { value: 0.6 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vPosition;
      void main() {
        vUv = uv;
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor1;
      uniform vec3 uColor2;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vPosition;
      
      void main() {
        // Grid lines
        vec2 grid = abs(fract(vPosition.xz * 0.1 - 0.5) - 0.5) / fwidth(vPosition.xz * 0.1);
        float line = min(grid.x, grid.y);
        float gridAlpha = 1.0 - min(line, 1.0);
        
        // Radial gradient
        float dist = length(vPosition.xz) / 80.0;
        vec3 color = mix(uColor2, uColor1, dist);
        
        // Pulse effect
        float pulse = sin(uTime * 2.0 - dist * 5.0) * 0.5 + 0.5;
        color += pulse * 0.1;
        
        // Fade at edges
        float fade = 1.0 - smoothstep(0.4, 0.5, length(vUv - 0.5));
        
        gl_FragColor = vec4(color, gridAlpha * uOpacity * fade);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false
  })

  gridHelper = new THREE.Mesh(gridGeometry, gridMaterial)
  gridHelper.rotation.x = -Math.PI / 2
  gridHelper.position.y = -0.5
  scene.add(gridHelper)

  // Circular rings
  for (let i = 1; i <= 3; i++) {
    const ringGeometry = new THREE.RingGeometry(i * 20 - 0.2, i * 20, 64)
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: COLORS.gridCenter,
      transparent: true,
      opacity: 0.3 / i,
      side: THREE.DoubleSide
    })
    const ring = new THREE.Mesh(ringGeometry, ringMaterial)
    ring.rotation.x = -Math.PI / 2
    ring.position.y = -0.4
    scene.add(ring)
  }
}

function createParticles() {
  const particleCount = 500
  const geometry = new THREE.BufferGeometry()
  const positions = new Float32Array(particleCount * 3)
  const colors = new Float32Array(particleCount * 3)
  const sizes = new Float32Array(particleCount)

  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 150
    positions[i * 3 + 1] = Math.random() * 30 + 5
    positions[i * 3 + 2] = (Math.random() - 0.5) * 150

    const color = new THREE.Color()
    color.setHSL(0.5 + Math.random() * 0.2, 0.8, 0.6)
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b

    sizes[i] = Math.random() * 2 + 0.5
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: renderer.getPixelRatio() }
    },
    vertexShader: `
      uniform float uTime;
      uniform float uPixelRatio;
      attribute float aSize;
      attribute vec3 aColor;
      varying vec3 vColor;
      
      void main() {
        vColor = aColor;
        vec3 pos = position;
        pos.y += sin(uTime + position.x * 0.5) * 0.5;
        pos.x += cos(uTime * 0.5 + position.z * 0.3) * 0.3;
        
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = aSize * uPixelRatio * (50.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      
      void main() {
        float dist = length(gl_PointCoord - 0.5);
        if (dist > 0.5) discard;
        
        float alpha = 1.0 - smoothstep(0.2, 0.5, dist);
        gl_FragColor = vec4(vColor, alpha * 0.6);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })

  glowParticles = new THREE.Points(geometry, material)
  scene.add(glowParticles)
}

// Build map from data
function buildMap() {
  if (!props.mapData) return
  
  clearMap()
  
  const mapData = props.mapData
  const width = mapData?.width || 5000
  const height = mapData?.height || 3500
  
  // Calculate center offset
  const centerX = width / 2 * SCALE_FACTOR
  const centerZ = height / 2 * SCALE_FACTOR

  // Create main regions (as 3D terrain)
  if (mapData.main_regions) {
    mapData.main_regions.forEach((region, index) => {
      createRegionMesh(region, centerX, centerZ, index)
    })
  }

  // Create sub regions (slightly elevated)
  if (mapData.sub_regions) {
    mapData.sub_regions.forEach((region, index) => {
      createSubRegionMesh(region, centerX, centerZ, index)
    })
  }

  // Create POI markers
  if (mapData.points_of_interest) {
    mapData.points_of_interest.forEach((poi, index) => {
      createPOIMarker(poi, centerX, centerZ, index)
    })
  }

  // Create player marker
  if (props.playerPoint) {
    createPlayerMarker(props.playerPoint, centerX, centerZ)
  }

  // Create selected point marker
  if (props.selectedPoint) {
    createSelectedMarker(props.selectedPoint, centerX, centerZ)
  }

  isLoading.value = false
}

function createRegionMesh(region, centerX, centerZ, index) {
  if (!region.points || region.points.length < 3) return

  // Convert points to 3D shape
  const shape = new THREE.Shape()
  region.points.forEach((point, i) => {
    const x = point[0] * SCALE_FACTOR - centerX
    const z = point[1] * SCALE_FACTOR - centerZ
    if (i === 0) {
      shape.moveTo(x, -z)
    } else {
      shape.lineTo(x, -z)
    }
  })
  shape.closePath()

  // Extrude settings for 3D terrain
  const extrudeSettings = {
    steps: 1,
    depth: TERRAIN_HEIGHT + Math.random() * 1,
    bevelEnabled: true,
    bevelThickness: 0.3,
    bevelSize: 0.3,
    bevelSegments: 3
  }

  const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings)
  geometry.rotateX(-Math.PI / 2)

  // Custom terrain material with glow edges
  const baseColor = region.color ? new THREE.Color(region.color) : new THREE.Color(COLORS.terrain)
  
  const material = new THREE.MeshStandardMaterial({
    color: baseColor,
    metalness: 0.3,
    roughness: 0.7,
    flatShading: false,
    transparent: true,
    opacity: 0.9
  })

  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.y = 0
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.userData = { type: 'region', data: region }
  
  scene.add(mesh)
  regionMeshes.push(mesh)

  // Add edge glow
  createEdgeGlow(region.points, centerX, centerZ, TERRAIN_HEIGHT + 0.5)

  // Add label
  if (showLabels.value) {
    createLabel(region.name, getRegionCenter(region.points, centerX, centerZ), TERRAIN_HEIGHT + 2)
  }
}

function createSubRegionMesh(region, centerX, centerZ, index) {
  if (!region.points || region.points.length < 3) return

  const shape = new THREE.Shape()
  region.points.forEach((point, i) => {
    const x = point[0] * SCALE_FACTOR - centerX
    const z = point[1] * SCALE_FACTOR - centerZ
    if (i === 0) {
      shape.moveTo(x, -z)
    } else {
      shape.lineTo(x, -z)
    }
  })
  shape.closePath()

  const extrudeSettings = {
    steps: 1,
    depth: 0.8,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.1,
    bevelSegments: 2
  }

  const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings)
  geometry.rotateX(-Math.PI / 2)

  const baseColor = region.color ? new THREE.Color(region.color) : new THREE.Color(0x4a8068)
  
  const material = new THREE.MeshStandardMaterial({
    color: baseColor,
    metalness: 0.4,
    roughness: 0.6,
    transparent: true,
    opacity: 0.85
  })

  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.y = TERRAIN_HEIGHT + 0.1
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.userData = { type: 'subregion', data: region }
  
  scene.add(mesh)
  regionMeshes.push(mesh)
}

function createEdgeGlow(points, centerX, centerZ, height) {
  const linePoints = []
  points.forEach(point => {
    const x = point[0] * SCALE_FACTOR - centerX
    const z = -(point[1] * SCALE_FACTOR - centerZ)
    linePoints.push(new THREE.Vector3(x, height, z))
  })
  // Close the loop
  if (linePoints.length > 0) {
    linePoints.push(linePoints[0].clone())
  }

  const curve = new THREE.CatmullRomCurve3(linePoints, true)
  const tubeGeometry = new THREE.TubeGeometry(curve, 100, 0.15, 8, true)
  
  const glowMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(COLORS.terrainGlow) }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      
      void main() {
        float glow = sin(vUv.x * 20.0 - uTime * 3.0) * 0.5 + 0.5;
        float alpha = 0.3 + glow * 0.4;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })

  const glowTube = new THREE.Mesh(tubeGeometry, glowMaterial)
  scene.add(glowTube)
  regionMeshes.push(glowTube)
}

function createPOIMarker(poi, centerX, centerZ, index) {
  const x = poi.x * SCALE_FACTOR - centerX
  const z = -(poi.y * SCALE_FACTOR - centerZ)

  // Create glowing pillar
  const pillarHeight = POI_HEIGHT + Math.random() * 4
  const pillarGeometry = new THREE.CylinderGeometry(0.3, 0.5, pillarHeight, 8)
  
  const pillarMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(COLORS.poi) },
      uGlowColor: { value: new THREE.Color(COLORS.poiGlow) }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vPosition;
      void main() {
        vUv = uv;
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uGlowColor;
      varying vec2 vUv;
      varying vec3 vPosition;
      
      void main() {
        float gradient = vUv.y;
        vec3 color = mix(uColor, uGlowColor, gradient);
        
        // Pulse effect
        float pulse = sin(uTime * 3.0 + vPosition.y) * 0.5 + 0.5;
        color += pulse * 0.2;
        
        // Edge glow
        float edge = 1.0 - abs(vUv.x - 0.5) * 2.0;
        float alpha = 0.7 + edge * 0.3;
        
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide
  })

  const pillar = new THREE.Mesh(pillarGeometry, pillarMaterial)
  pillar.position.set(x, TERRAIN_HEIGHT + pillarHeight / 2, z)
  pillar.userData = { type: 'poi', data: poi }
  scene.add(pillar)
  poiMeshes.push(pillar)

  // Add top sphere
  const sphereGeometry = new THREE.SphereGeometry(0.6, 16, 16)
  const sphereMaterial = new THREE.MeshStandardMaterial({
    color: COLORS.poiGlow,
    emissive: COLORS.poi,
    emissiveIntensity: 0.8,
    metalness: 0.8,
    roughness: 0.2
  })
  const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial)
  sphere.position.set(x, TERRAIN_HEIGHT + pillarHeight + 0.6, z)
  sphere.userData = { type: 'poi', data: poi }
  scene.add(sphere)
  poiMeshes.push(sphere)

  // Add point light at top
  const poiLight = new THREE.PointLight(COLORS.poiGlow, 0.5, 10)
  poiLight.position.copy(sphere.position)
  scene.add(poiLight)

  // Add label if enabled
  if (showLabels.value) {
    createLabel(poi.name, new THREE.Vector3(x, TERRAIN_HEIGHT + pillarHeight + 2, z), 0, 0.8)
  }
}

function createPlayerMarker(point, centerX, centerZ) {
  if (playerMarker) {
    scene.remove(playerMarker)
    playerMarker = null
  }

  const x = point.x * SCALE_FACTOR - centerX
  const z = -(point.y * SCALE_FACTOR - centerZ)

  // Create player marker group
  playerMarker = new THREE.Group()

  // Glowing ring at base
  const ringGeometry = new THREE.RingGeometry(1, 1.5, 32)
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: COLORS.player,
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide
  })
  const ring = new THREE.Mesh(ringGeometry, ringMaterial)
  ring.rotation.x = -Math.PI / 2
  ring.position.y = TERRAIN_HEIGHT + 0.1
  playerMarker.add(ring)

  // Vertical beam
  const beamGeometry = new THREE.CylinderGeometry(0.3, 0.8, 15, 8, 1, true)
  const beamMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(COLORS.player) }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      
      void main() {
        float alpha = (1.0 - vUv.y) * 0.6;
        alpha *= sin(vUv.y * 10.0 - uTime * 5.0) * 0.3 + 0.7;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })
  const beam = new THREE.Mesh(beamGeometry, beamMaterial)
  beam.position.y = TERRAIN_HEIGHT + 7.5
  playerMarker.add(beam)

  // Player icon (diamond shape)
  const iconGeometry = new THREE.OctahedronGeometry(0.8, 0)
  const iconMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: COLORS.player,
    emissiveIntensity: 1,
    metalness: 0.9,
    roughness: 0.1
  })
  const icon = new THREE.Mesh(iconGeometry, iconMaterial)
  icon.position.y = TERRAIN_HEIGHT + 3
  icon.rotation.y = Math.PI / 4
  playerMarker.add(icon)

  playerMarker.position.set(x, 0, z)
  scene.add(playerMarker)

  // Add "YOU" label
  createLabel('你的位置', new THREE.Vector3(x, TERRAIN_HEIGHT + 5, z), 0, 1, COLORS.player)
}

function createSelectedMarker(point, centerX, centerZ) {
  if (selectedMarker) {
    scene.remove(selectedMarker)
    selectedMarker = null
  }

  const x = point.x * SCALE_FACTOR - centerX
  const z = -(point.y * SCALE_FACTOR - centerZ)

  selectedMarker = new THREE.Group()

  // Pulsing ring
  const ringGeometry = new THREE.RingGeometry(1.2, 1.8, 32)
  const ringMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(COLORS.selected) }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      
      void main() {
        float pulse = sin(uTime * 4.0) * 0.5 + 0.5;
        float alpha = 0.5 + pulse * 0.5;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false
  })
  const ring = new THREE.Mesh(ringGeometry, ringMaterial)
  ring.rotation.x = -Math.PI / 2
  ring.position.y = TERRAIN_HEIGHT + 0.2
  selectedMarker.add(ring)

  // Pin marker
  const pinGeometry = new THREE.ConeGeometry(0.5, 2, 8)
  const pinMaterial = new THREE.MeshStandardMaterial({
    color: COLORS.selected,
    emissive: COLORS.selected,
    emissiveIntensity: 0.5,
    metalness: 0.7,
    roughness: 0.3
  })
  const pin = new THREE.Mesh(pinGeometry, pinMaterial)
  pin.position.y = TERRAIN_HEIGHT + 3
  pin.rotation.x = Math.PI
  selectedMarker.add(pin)

  selectedMarker.position.set(x, 0, z)
  scene.add(selectedMarker)
}

function createLabel(text, position, yOffset = 0, scale = 1, color = COLORS.text) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  canvas.width = 512
  canvas.height = 128

  // Background
  context.fillStyle = 'rgba(10, 22, 40, 0.8)'
  context.roundRect(0, 0, canvas.width, canvas.height, 20)
  context.fill()

  // Border
  context.strokeStyle = `#${color.toString(16).padStart(6, '0')}`
  context.lineWidth = 3
  context.roundRect(2, 2, canvas.width - 4, canvas.height - 4, 18)
  context.stroke()

  // Text
  context.fillStyle = '#ffffff'
  context.font = 'bold 48px "Microsoft YaHei", sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(text, canvas.width / 2, canvas.height / 2)

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true

  const spriteMaterial = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false
  })
  const sprite = new THREE.Sprite(spriteMaterial)
  sprite.position.copy(position)
  sprite.position.y += yOffset
  sprite.scale.set(8 * scale, 2 * scale, 1)
  
  scene.add(sprite)
  labelSprites.push(sprite)
}

function getRegionCenter(points, centerX, centerZ) {
  let sumX = 0, sumZ = 0
  points.forEach(point => {
    sumX += point[0] * SCALE_FACTOR - centerX
    sumZ += point[1] * SCALE_FACTOR - centerZ
  })
  return new THREE.Vector3(
    sumX / points.length,
    TERRAIN_HEIGHT,
    -sumZ / points.length
  )
}

function clearMap() {
  regionMeshes.forEach(mesh => {
    scene.remove(mesh)
    if (mesh.geometry) mesh.geometry.dispose()
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach(m => m.dispose())
      } else {
        mesh.material.dispose()
      }
    }
  })
  regionMeshes = []

  poiMeshes.forEach(mesh => {
    scene.remove(mesh)
    if (mesh.geometry) mesh.geometry.dispose()
    if (mesh.material) mesh.material.dispose()
  })
  poiMeshes = []

  labelSprites.forEach(sprite => {
    scene.remove(sprite)
    if (sprite.material.map) sprite.material.map.dispose()
    sprite.material.dispose()
  })
  labelSprites = []

  if (playerMarker) {
    scene.remove(playerMarker)
    playerMarker = null
  }

  if (selectedMarker) {
    scene.remove(selectedMarker)
    selectedMarker = null
  }
}

// Animation loop
let clock = new THREE.Clock()

function animate() {
  animationFrameId = requestAnimationFrame(animate)
  
  const elapsedTime = clock.getElapsedTime()

  // Update controls
  if (controls) {
    controls.update()
  }

  // Update grid shader
  if (gridHelper && gridHelper.material.uniforms) {
    gridHelper.material.uniforms.uTime.value = elapsedTime
  }

  // Update particles
  if (glowParticles && glowParticles.material.uniforms) {
    glowParticles.material.uniforms.uTime.value = elapsedTime
  }

  // Update POI materials
  poiMeshes.forEach(mesh => {
    if (mesh.material.uniforms) {
      mesh.material.uniforms.uTime.value = elapsedTime
    }
  })

  // Update region edge glows
  regionMeshes.forEach(mesh => {
    if (mesh.material.uniforms && mesh.material.uniforms.uTime) {
      mesh.material.uniforms.uTime.value = elapsedTime
    }
  })

  // Update player marker
  if (playerMarker) {
    playerMarker.children.forEach(child => {
      if (child.material && child.material.uniforms) {
        child.material.uniforms.uTime.value = elapsedTime
      }
    })
    // Rotate player icon
    if (playerMarker.children[2]) {
      playerMarker.children[2].rotation.y += 0.02
    }
  }

  // Update selected marker
  if (selectedMarker) {
    selectedMarker.children.forEach(child => {
      if (child.material && child.material.uniforms) {
        child.material.uniforms.uTime.value = elapsedTime
      }
    })
    // Bobbing animation
    if (selectedMarker.children[1]) {
      selectedMarker.children[1].position.y = TERRAIN_HEIGHT + 3 + Math.sin(elapsedTime * 3) * 0.3
    }
  }

  // Render
  if (renderer && scene && camera) {
    renderer.render(scene, camera)
  }
}

// Event handlers
function onMouseMove(event) {
  const rect = renderer.domElement.getBoundingClientRect()
  const mouse = new THREE.Vector2(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1
  )

  const raycaster = new THREE.Raycaster()
  raycaster.setFromCamera(mouse, camera)

  // Update world position for coordinate display
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TERRAIN_HEIGHT)
  const intersection = new THREE.Vector3()
  raycaster.ray.intersectPlane(plane, intersection)
  
  if (intersection) {
    const mapData = props.mapData
    const centerX = (mapData?.width || 5000) / 2 * SCALE_FACTOR
    const centerZ = (mapData?.height || 3500) / 2 * SCALE_FACTOR
    mouseWorldPos.value = {
      x: (intersection.x + centerX) / SCALE_FACTOR,
      y: (-intersection.z + centerZ) / SCALE_FACTOR
    }
  }

  // Check for hover on POIs and regions
  const allMeshes = [...poiMeshes, ...regionMeshes.filter(m => m.userData.type)]
  const intersects = raycaster.intersectObjects(allMeshes)

  if (intersects.length > 0) {
    const object = intersects[0].object
    if (object.userData.data) {
      hoveredLocation.value = object.userData.data
      tooltipStyle.value = {
        left: event.clientX + 15 + 'px',
        top: event.clientY + 15 + 'px'
      }
      
      // Highlight effect
      if (object.material.emissive) {
        object.material.emissiveIntensity = 1.5
      }
    }
  } else {
    hoveredLocation.value = null
    
    // Reset highlights
    poiMeshes.forEach(mesh => {
      if (mesh.material.emissiveIntensity) {
        mesh.material.emissiveIntensity = 0.8
      }
    })
  }
}

function onMouseClick(event) {
  const rect = renderer.domElement.getBoundingClientRect()
  const mouse = new THREE.Vector2(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1
  )

  const raycaster = new THREE.Raycaster()
  raycaster.setFromCamera(mouse, camera)

  // Get world position
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TERRAIN_HEIGHT)
  const intersection = new THREE.Vector3()
  raycaster.ray.intersectPlane(plane, intersection)

  if (intersection && mouseWorldPos.value) {
    const clickData = {
      worldPos: { x: mouseWorldPos.value.x, y: mouseWorldPos.value.y },
      mainRegion: null,
      subRegion: null,
      poi: null,
      locationString: '未知之地'
    }

    // Check if clicked on a POI
    const poiIntersects = raycaster.intersectObjects(poiMeshes)
    if (poiIntersects.length > 0 && poiIntersects[0].object.userData.data) {
      clickData.poi = poiIntersects[0].object.userData.data
      clickData.locationString = clickData.poi.name
    }

    // Check if clicked on a region
    const regionIntersects = raycaster.intersectObjects(regionMeshes.filter(m => m.userData.type))
    if (regionIntersects.length > 0) {
      const regionData = regionIntersects[0].object.userData.data
      if (regionIntersects[0].object.userData.type === 'region') {
        clickData.mainRegion = regionData
        clickData.locationString = regionData.name
      } else if (regionIntersects[0].object.userData.type === 'subregion') {
        clickData.subRegion = regionData
        clickData.locationString = regionData.name
      }
    }

    emit('click', clickData)
  }
}

// Touch event handlers for POI clicking
let touchStartData = { x: 0, y: 0, time: 0 }

function onTouchStart(event) {
  if (event.touches.length === 1) {
    touchStartData = {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
      time: Date.now()
    }
  }
}

function onTouchEnd(event) {
  if (event.changedTouches.length === 1) {
    const touch = event.changedTouches[0]
    const elapsed = Date.now() - touchStartData.time
    const dx = touch.clientX - touchStartData.x
    const dy = touch.clientY - touchStartData.y
    const dist = Math.sqrt(dx * dx + dy * dy)
    
    // 短时间小距离 = 轻触点击
    if (elapsed < 300 && dist < 15) {
      const rect = renderer.domElement.getBoundingClientRect()
      const mouse = new THREE.Vector2(
        ((touch.clientX - rect.left) / rect.width) * 2 - 1,
        -((touch.clientY - rect.top) / rect.height) * 2 + 1
      )
      
      // 模拟点击事件进行 raycasting
      const fakeEvent = {
        clientX: touch.clientX,
        clientY: touch.clientY
      }
      onMouseClick(fakeEvent)
    }
  }
}

function onWindowResize() {
  const container = containerRef.value
  if (!container || !camera || !renderer) return

  camera.aspect = container.clientWidth / container.clientHeight
  camera.updateProjectionMatrix()
  renderer.setSize(container.clientWidth, container.clientHeight)
}

// Control methods
function resetCamera() {
  if (camera && controls) {
    camera.position.set(0, 50, 60)
    controls.target.set(0, 0, 0)
    controls.update()
  }
}

function toggleAutoRotate() {
  autoRotate.value = !autoRotate.value
  if (controls) {
    controls.autoRotate = autoRotate.value
  }
}

function toggleLabels() {
  showLabels.value = !showLabels.value
  labelSprites.forEach(sprite => {
    sprite.visible = showLabels.value
  })
}

function centerOn(worldX, worldY) {
  if (!camera || !controls || !props.mapData) return
  
  const centerX = (props.mapData.width || 5000) / 2 * SCALE_FACTOR
  const centerZ = (props.mapData.height || 3500) / 2 * SCALE_FACTOR
  
  const x = worldX * SCALE_FACTOR - centerX
  const z = -(worldY * SCALE_FACTOR - centerZ)
  
  controls.target.set(x, TERRAIN_HEIGHT, z)
  camera.position.set(x, 40, z + 40)
  controls.update()
}

// Expose methods
defineExpose({
  centerOn,
  resetCamera,
  toggleAutoRotate,
  toggleLabels
})

// Lifecycle
onMounted(() => {
  nextTick(() => {
    initScene()
    buildMap()
    animate()
  })
})

onUnmounted(() => {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
  }
  
  window.removeEventListener('resize', onWindowResize)
  
  if (renderer) {
    renderer.domElement.removeEventListener('mousemove', onMouseMove)
    renderer.domElement.removeEventListener('click', onMouseClick)
    renderer.domElement.removeEventListener('touchstart', onTouchStart)
    renderer.domElement.removeEventListener('touchend', onTouchEnd)
    renderer.dispose()
  }
  
  clearMap()
  
  if (gridHelper) {
    scene.remove(gridHelper)
    gridHelper.geometry.dispose()
    gridHelper.material.dispose()
  }
  
  if (glowParticles) {
    scene.remove(glowParticles)
    glowParticles.geometry.dispose()
    glowParticles.material.dispose()
  }
})

// Watchers
watch(() => props.mapData, () => {
  if (scene) {
    buildMap()
  }
}, { deep: true })

watch(() => props.playerPoint, () => {
  if (scene && props.mapData) {
    const centerX = (props.mapData.width || 5000) / 2 * SCALE_FACTOR
    const centerZ = (props.mapData.height || 3500) / 2 * SCALE_FACTOR
    if (props.playerPoint) {
      createPlayerMarker(props.playerPoint, centerX, centerZ)
    }
  }
}, { deep: true })

watch(() => props.selectedPoint, () => {
  if (scene && props.mapData) {
    const centerX = (props.mapData.width || 5000) / 2 * SCALE_FACTOR
    const centerZ = (props.mapData.height || 3500) / 2 * SCALE_FACTOR
    if (props.selectedPoint) {
      createSelectedMarker(props.selectedPoint, centerX, centerZ)
    } else if (selectedMarker) {
      scene.remove(selectedMarker)
      selectedMarker = null
    }
  }
}, { deep: true })
</script>

<style scoped>
.map3d-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #0a1628;
}

.loading-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(10, 22, 40, 0.95);
  z-index: 100;
  gap: 20px;
  color: #00aaff;
  font-size: 16px;
  letter-spacing: 2px;
}

.loading-spinner {
  width: 60px;
  height: 60px;
  border: 3px solid rgba(0, 170, 255, 0.2);
  border-top-color: #00aaff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.map-controls {
  position: absolute;
  top: 20px;
  right: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  z-index: 50;
}

.control-btn {
  width: 44px;
  height: 44px;
  background: rgba(10, 30, 60, 0.85);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(0, 170, 255, 0.4);
  border-radius: 8px;
  color: #00aaff;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 
    0 4px 15px rgba(0, 0, 0, 0.4),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.control-btn:hover {
  background: rgba(0, 170, 255, 0.2);
  border-color: #00aaff;
  transform: translateY(-2px);
  box-shadow: 
    0 6px 20px rgba(0, 170, 255, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.2);
}

.control-btn.active {
  background: rgba(0, 170, 255, 0.3);
  border-color: #44ddff;
  color: #44ddff;
}

.location-tooltip {
  position: fixed;
  background: rgba(10, 30, 60, 0.95);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(0, 170, 255, 0.5);
  border-radius: 10px;
  padding: 12px 16px;
  max-width: 280px;
  z-index: 200;
  pointer-events: none;
  box-shadow: 
    0 10px 40px rgba(0, 0, 0, 0.5),
    0 0 20px rgba(0, 170, 255, 0.2);
}

.tooltip-header {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #44ddff;
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 8px;
}

.tooltip-header i {
  font-size: 14px;
}

.tooltip-body {
  color: rgba(255, 255, 255, 0.8);
  font-size: 13px;
  line-height: 1.5;
}

.coord-display {
  position: absolute;
  bottom: 20px;
  left: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  background: rgba(10, 30, 60, 0.85);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(0, 170, 255, 0.3);
  border-radius: 20px;
  color: #00aaff;
  font-size: 13px;
  font-family: 'Consolas', monospace;
  z-index: 50;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
}

.coord-display i {
  font-size: 12px;
  opacity: 0.8;
}

/* Mobile adjustments */
@media (max-width: 768px) {
  .map-controls {
    top: 10px;
    right: 10px;
  }
  
  .control-btn {
    width: 40px;
    height: 40px;
    font-size: 14px;
  }
  
  .coord-display {
    bottom: 10px;
    left: 10px;
    padding: 8px 12px;
    font-size: 12px;
  }
}
</style>