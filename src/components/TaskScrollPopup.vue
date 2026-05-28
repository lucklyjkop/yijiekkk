<template>
  <div class="task-scroll-overlay" v-if="visible" ref="overlayRef" @click="handleOverlayClick">
    <div class="canvas-container" ref="canvasContainer" @mousedown="onMouseDown" @mousemove="onMouseMove" @mouseup="onMouseUp" @mouseleave="onMouseUp" @touchstart="onTouchStart" @touchmove="onTouchMove" @touchend="onTouchEnd"></div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import * as THREE from 'three'

const props = defineProps({
  visible: Boolean,
  task: Object
})

const emit = defineEmits(['close'])

const canvasContainer = ref(null)
const overlayRef = ref(null)

let scene, camera, renderer
let clothGeometry, clothMesh
let animationFrameId
let resizeObserver = null
let particles = [], constraints = []

// physics params
const DAMPING = 0.03
const DRAG = 1 - DAMPING
const MASS = 0.1
const restDistance = 0.25
const xSegs = 15
const ySegs = 20
const width = restDistance * xSegs
const height = restDistance * ySegs

let poleOffset = new THREE.Vector3(0, 0, 0)
let isDragging = false
let dragTarget = null
let pointerPos = new THREE.Vector2()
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

function initCloth() {
  particles = []
  constraints = []
  
  // Create particles
  for (let v = 0; v <= ySegs; v++) {
    for (let u = 0; u <= xSegs; u++) {
      particles.push(
        new Particle(
          (u / xSegs) * width - width / 2,
          (v / ySegs) * height - height / 2,
          0,
          MASS
        )
      )
    }
  }

  // Create constraints
  for (let v = 0; v < ySegs; v++) {
    for (let u = 0; u < xSegs; u++) {
      constraints.push([
        particles[index(u, v)],
        particles[index(u, v + 1)],
        restDistance
      ])
      constraints.push([
        particles[index(u, v)],
        particles[index(u + 1, v)],
        restDistance
      ])
    }
  }
  for (let u = 0; u < xSegs; u++) {
    constraints.push([
      particles[index(u, ySegs)],
      particles[index(u + 1, ySegs)],
      restDistance
    ])
  }
  for (let v = 0; v < ySegs; v++) {
    constraints.push([
      particles[index(xSegs, v)],
      particles[index(xSegs, v + 1)],
      restDistance
    ])
  }
}

function index(u, v) {
  return u + v * (xSegs + 1)
}

function satisfyConstraints(p1, p2, distance) {
  let diff = new THREE.Vector3().subVectors(p2.position, p1.position)
  let currentDist = diff.length()
  if (currentDist === 0) return
  let correction = diff.multiplyScalar(1 - distance / currentDist)
  let correctionHalf = correction.multiplyScalar(0.5)
  p1.position.add(correctionHalf)
  p2.position.sub(correctionHalf)
}

function simulate(time) {
  if (!time) return

  // Aerodynamics & Gravity
  const gravity = new THREE.Vector3(0, -9.8, 0).multiplyScalar(MASS)
  const windForce = new THREE.Vector3(Math.sin(time / 2000) * 0.1, Math.cos(time / 3000) * 0.05, Math.sin(time / 1000) * 0.2)
  
  for (let i = 0, il = particles.length; i < il; i++) {
    const particle = particles[i]
    particle.addForce(gravity)
    particle.addForce(windForce)
    particle.integrate(0.018 * 0.018)
  }

  // Constraints (iterate multiple times for stiffer cloth)
  for (let iter = 0; iter < 5; iter++) {
    for (let i = 0; i < constraints.length; i++) {
      satisfyConstraints(constraints[i][0], constraints[i][1], constraints[i][2])
    }

    // Pin top row (must be inside iteration to enforce strict pinning)
    for (let u = 0; u <= xSegs; u++) {
      const p = particles[index(u, ySegs)]
      p.position.copy(p.original).add(poleOffset)
      p.previous.copy(p.position)
    }
  }
}

function generateTexture(task) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const ctx = canvas.getContext('2d')

  // 1. 更贴近残破纸页的渐变/纯色底色，而不是单纯的浅色块
  const bgGradient = ctx.createLinearGradient(0, 0, 1024, 1024)
  bgGradient.addColorStop(0, '#dad2c9')
  bgGradient.addColorStop(0.5, '#d3c9be')
  bgGradient.addColorStop(1, '#cdc3b7')
  ctx.fillStyle = bgGradient
  ctx.fillRect(0, 0, 1024, 1024)

  // 2. 书页边缘的老化阴影/脏迹 (用径向渐变模拟)
  const edgeGradient = ctx.createRadialGradient(512, 512, 300, 512, 512, 700)
  edgeGradient.addColorStop(0, 'rgba(120, 100, 80, 0)')
  edgeGradient.addColorStop(1, 'rgba(100, 80, 60, 0.15)')
  ctx.fillStyle = edgeGradient
  ctx.fillRect(0, 0, 1024, 1024)

  // 3. 用更细碎的噪点模拟纸张纤维，并加入大块水渍感
  ctx.fillStyle = 'rgba(90, 70, 50, 0.18)'
  for (let i = 0; i < 45000; i++) { // 增加纤维密度
    const rX = Math.random() * 1024
    const rY = Math.random() * 1024
    const size = Math.random() > 0.6 ? 2 : 1
    ctx.fillRect(rX, rY, size, size)
  }
  
  // 添加纸张折痕效果 (贯穿整页的淡淡深色/浅色直线)
  ctx.lineWidth = 2
  for(let i=0; i<3; i++) {
      ctx.beginPath()
      const foldX = 200 + Math.random() * 600
      ctx.moveTo(foldX, 0)
      ctx.lineTo(foldX + (Math.random() * 20 - 10), 1024)
      
      // 暗面
      ctx.strokeStyle = 'rgba(60, 40, 20, 0.08)'
      ctx.stroke()
      
      // 亮面 (在暗面旁边模拟凸起)
      ctx.beginPath()
      ctx.moveTo(foldX + 2, 0)
      ctx.lineTo(foldX + 2 + (Math.random() * 20 - 10), 1024)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)'
      ctx.stroke()
  }
  
  // 模拟一些陈年水渍/污迹 (大面积、更深的晕染)
  for (let i = 0; i < 8; i++) {
    const sX = Math.random() * 1024
    const sY = Math.random() * 1024
    const sR = 80 + Math.random() * 200
    const stain = ctx.createRadialGradient(sX, sY, 0, sX, sY, sR)
    stain.addColorStop(0, 'rgba(100, 70, 40, 0.12)')
    stain.addColorStop(0.5, 'rgba(100, 70, 40, 0.05)')
    stain.addColorStop(1, 'rgba(100, 70, 40, 0)')
    ctx.fillStyle = stain
    ctx.beginPath()
    ctx.arc(sX, sY, sR, 0, Math.PI * 2)
    ctx.fill()
  }
  
  // 模拟纸页四周边缘深度烧焦和虫蛀痕迹
  ctx.fillStyle = 'rgba(40, 25, 15, 0.35)'
  for (let i = 0; i < 1024; i += 12) {
      // 左右边缘
      if(Math.random() > 0.4) {
          ctx.beginPath()
          ctx.arc(0, i, 5 + Math.random() * 25, 0, Math.PI * 2)
          ctx.arc(1024, i, 5 + Math.random() * 25, 0, Math.PI * 2)
          ctx.fill()
      }
      // 上下边缘
      if(Math.random() > 0.4) {
          ctx.beginPath()
          ctx.arc(i, 0, 5 + Math.random() * 25, 0, Math.PI * 2)
          ctx.arc(i, 1024, 5 + Math.random() * 25, 0, Math.PI * 2)
          ctx.fill()
      }
  }

  // 4. 增加残卷的装帧痕迹：残存的皮带/麻布装订条 (左侧)
  ctx.fillStyle = 'rgba(45, 30, 20, 0.8)' // 深褐色皮条
  for(let i = 100; i < 900; i += 250) {
      // 画一截粗糙的皮带
      ctx.beginPath()
      ctx.moveTo(0, i - 10)
      ctx.lineTo(45, i + 5)
      ctx.lineTo(40, i + 25)
      ctx.lineTo(0, i + 15)
      ctx.fill()
      
      // 皮带上的固定铜钉
      ctx.fillStyle = 'rgba(120, 90, 40, 0.9)'
      ctx.beginPath()
      ctx.arc(20, i + 5, 6, 0, Math.PI * 2)
      ctx.fill()
      // 铜钉高光
      ctx.fillStyle = 'rgba(255, 200, 100, 0.6)'
      ctx.beginPath()
      ctx.arc(18, i + 3, 2, 0, Math.PI * 2)
      ctx.fill()
      
      // 恢复皮带颜色为下一次循环准备
      ctx.fillStyle = 'rgba(45, 30, 20, 0.8)'
  }
  
  // Content
  if (task) {
    ctx.textAlign = 'center'
    
    // 5. 任务类型标签：模拟古籍的朱文印章，外框稍微破损，内部字体更有书法感
    ctx.fillStyle = 'rgba(139, 58, 58, 0.05)'
    ctx.fillRect(432, 70, 160, 60)
    
    // 绘制稍微不规则的印章框
    ctx.strokeStyle = '#8B3A3A'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(432, 70)
    ctx.lineTo(592, 72)
    ctx.lineTo(590, 130)
    ctx.lineTo(434, 128)
    ctx.closePath()
    ctx.stroke()
    
    // 内框
    ctx.lineWidth = 1
    ctx.strokeRect(438, 76, 148, 48)
    
    ctx.fillStyle = '#8B3A3A'
    ctx.font = 'bold 38px "KaiTi", "STKaiti", serif' // 印章字体更大更粗
    ctx.textBaseline = 'middle'
    // 添加文字阴影模拟墨迹晕染
    ctx.shadowColor = 'rgba(139, 58, 58, 0.4)'
    ctx.shadowBlur = 2
    ctx.fillText(task.任务类型 || '任务', 512, 102)
    ctx.shadowBlur = 0 // 重置阴影

    // 6. Title ("家族杂役")
    ctx.fillStyle = '#1a1410' // 更深邃的墨汁黑
    // 添加一点落笔的倾斜和厚重感
    ctx.font = 'normal 104px "KaiTi", "STKaiti", serif'
    
    // 多重阴影实现毛笔字的积墨和晕染感
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)'
    ctx.shadowBlur = 6
    ctx.shadowOffsetX = 2
    ctx.shadowOffsetY = 2
    ctx.fillText(task.任务名字 || '未知', 512, 230)
    
    // 叠一层清爽的本色，让字中心实，边缘虚
    ctx.shadowBlur = 0
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = 0
    ctx.fillStyle = '#2a221b'
    ctx.fillText(task.任务名字 || '未知', 512, 230)

    // 7. Divider (用毛笔皴擦感的枯笔线条代替波浪线)
    ctx.beginPath()
    ctx.moveTo(160, 330)
    let currentY = 330
    for(let x = 160; x < 864; x += 5) {
        currentY += (Math.random() - 0.5) * 2 // 随机轻微抖动
        ctx.lineTo(x, currentY)
    }
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(40, 30, 20, 0.7)' // 枯墨色
    ctx.stroke()
    
    // 在旁边再画一条若隐若现的辅助线增加层次
    ctx.beginPath()
    ctx.moveTo(160, 336)
    for(let x = 160; x < 864; x += 15) {
        if(Math.random() > 0.3) ctx.lineTo(x, 336 + (Math.random() - 0.5))
        else ctx.moveTo(x, 336 + (Math.random() - 0.5)) // 飞白断笔
    }
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgba(40, 30, 20, 0.3)'
    ctx.stroke()

    // 8. Content (正文：增加墨水轻微模糊感，错落有致)
    ctx.font = '54px "KaiTi", "STKaiti", serif'
    ctx.fillStyle = '#1f1914'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    const text = task.任务内容 || '无内容'
    const words = text.split('')
    let line = '      '
    let y = 390
    const contentMaxWidth = 820
    const startX = (1024 - contentMaxWidth) / 2 + 30
    
    ctx.shadowColor = 'rgba(0,0,0,0.15)'
    ctx.shadowBlur = 1.5
    
    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i]
      if (ctx.measureText(testLine).width > contentMaxWidth && i > 0) {
        ctx.fillText(line, startX, y)
        line = words[i]
        y += 90
      } else {
        line = testLine
      }
    }
    ctx.fillText(line, startX, y)
    ctx.shadowBlur = 0

    // 9. Reward Section (朱砂批注感)
    y += 160
    
    // 绘制随意的朱砂红圈标记
    ctx.strokeStyle = 'rgba(160, 40, 40, 0.8)'
    ctx.lineWidth = 4
    ctx.beginPath()
    // 画一个略扁的椭圆/随手画的圈
    ctx.ellipse(startX + 18, y + 22, 16, 12, Math.PI / 6, 0, Math.PI * 1.8)
    ctx.stroke()
    
    // 奖励标签
    ctx.fillStyle = '#3a2d20'
    ctx.font = 'bold 40px "KaiTi", "STKaiti", serif'
    ctx.fillText('任务报酬 ：', startX + 55, y)
    
    // 奖励内容 - 模拟极其显眼的狂草/大字朱砂批注
    y += 85
    ctx.fillStyle = '#b32424' // 更加刺眼和纯粹的朱砂红
    ctx.font = 'normal 72px "KaiTi", "STKaiti", serif'
    
    // 强烈的朱砂晕染
    ctx.shadowColor = 'rgba(179, 36, 36, 0.4)'
    ctx.shadowBlur = 8
    ctx.shadowOffsetX = 1
    ctx.shadowOffsetY = 1
    
    const rewardText = task.任务奖励 || '待确认'
    const rewardWords = rewardText.split('')
    let rLine = ''
    for (let i = 0; i < rewardWords.length; i++) {
        const testLine = rLine + rewardWords[i]
        if (ctx.measureText(testLine).width > (contentMaxWidth - 40) && i > 0) {
            ctx.fillText(rLine, startX + 40, y)
            rLine = rewardWords[i]
            y += 95
        } else {
            rLine = testLine
        }
    }
    ctx.fillText(rLine, startX + 40, y)
    ctx.shadowBlur = 0
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function getViewportRect() {
  const rect = overlayRef.value?.getBoundingClientRect()

  if (rect && rect.width > 0 && rect.height > 0) {
    return rect
  }

  return {
    left: 0,
    top: 0,
    width: window.innerWidth,
    height: window.innerHeight
  }
}

function getClientPoint(event) {
  if (event.touches?.length) {
    return {
      clientX: event.touches[0].clientX,
      clientY: event.touches[0].clientY
    }
  }

  if (event.changedTouches?.length) {
    return {
      clientX: event.changedTouches[0].clientX,
      clientY: event.changedTouches[0].clientY
    }
  }

  return {
    clientX: event.clientX,
    clientY: event.clientY
  }
}

function updatePointerFromEvent(event) {
  const { clientX, clientY } = getClientPoint(event)
  const rect = getViewportRect()
  const width = Math.max(rect.width, 1)
  const height = Math.max(rect.height, 1)

  pointerPos.x = ((clientX - rect.left) / width) * 2 - 1
  pointerPos.y = -((clientY - rect.top) / height) * 2 + 1
}

function applyViewport() {
  if (!camera || !renderer) return

  const rect = getViewportRect()
  const width = Math.max(rect.width, 1)
  const height = Math.max(rect.height, 1)

  camera.fov = 42
  camera.position.z = 12
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height)
}

function startResizeObserver() {
  if (typeof ResizeObserver !== 'function' || !overlayRef.value) return

  resizeObserver?.disconnect()
  resizeObserver = new ResizeObserver(() => {
    onWindowResize()
  })
  resizeObserver.observe(overlayRef.value)
}

function init() {
  if (!canvasContainer.value) return

  scene = new THREE.Scene()

  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
  camera.position.set(0, 0, 12)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  applyViewport()
  canvasContainer.value.appendChild(renderer.domElement)

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
  scene.add(ambientLight)

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.5)
  dirLight.position.set(5, 5, 10)
  scene.add(dirLight)

  initCloth()

  clothGeometry = new THREE.BufferGeometry()
  const positionAttribute = new THREE.BufferAttribute(new Float32Array((xSegs + 1) * (ySegs + 1) * 3), 3)
  const uvAttribute = new THREE.BufferAttribute(new Float32Array((xSegs + 1) * (ySegs + 1) * 2), 2)

  let index = 0
  for (let v = 0; v <= ySegs; v++) {
    for (let u = 0; u <= xSegs; u++) {
      uvAttribute.setXY(index, u / xSegs, v / ySegs)
      index++
    }
  }

  const indices = []
  for (let v = 0; v < ySegs; v++) {
    for (let u = 0; u < xSegs; u++) {
      indices.push(
        u + v * (xSegs + 1),
        u + 1 + v * (xSegs + 1),
        u + (v + 1) * (xSegs + 1),
        u + 1 + v * (xSegs + 1),
        u + 1 + (v + 1) * (xSegs + 1),
        u + (v + 1) * (xSegs + 1)
      )
    }
  }

  clothGeometry.setAttribute('position', positionAttribute)
  clothGeometry.setAttribute('uv', uvAttribute)
  clothGeometry.setIndex(indices)
  clothGeometry.computeVertexNormals()

  const texture = generateTexture(props.task)
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    side: THREE.DoubleSide,
    roughness: 0.8,
    metalness: 0.1
  })

  clothMesh = new THREE.Mesh(clothGeometry, material)
  scene.add(clothMesh)

  window.addEventListener('resize', onWindowResize)
  startResizeObserver()

  animate(0)
}

function onWindowResize() {
  applyViewport()
}

function getIntersect(event) {
  updatePointerFromEvent(event)

  raycaster.setFromCamera(pointerPos, camera)
  return raycaster.intersectObject(clothMesh)
}

function handleDown(event) {
  updatePointerFromEvent(event)
  previousPointerPos.copy(pointerPos)

  const intersects = getIntersect(event)
  if (intersects.length > 0) {
    isDragging = true
    isInteractionActive = true
    dragTarget = intersects[0].point
    
    // Apply initial "poke" force
    for (let i = 0; i < particles.length; i++) {
      const dist = particles[i].position.distanceTo(dragTarget)
      if (dist < 2.0) {
        // Push inwards slightly on click
        const force = new THREE.Vector3(0, 0, -50 * (1 - dist/2.0))
        particles[i].addForce(force)
      }
    }
  }
}

function handleOverlayClick(event) {
  // Only close if not currently dragging/interacting with the scroll
  if (!isInteractionActive) {
    closePopup()
  }
  isInteractionActive = false
}

let previousPointerPos = new THREE.Vector2()

function handleMove(event) {
  if (!isDragging) return

  updatePointerFromEvent(event)

  // Calculate drag velocity/direction
  const dragVelocity = new THREE.Vector2().subVectors(pointerPos, previousPointerPos)
  
  const intersects = getIntersect(event)
  if (intersects.length > 0) {
    const p = intersects[0].point
    
    // Create a stronger 3D force vector based on pointer movement
    const moveForce = new THREE.Vector3(dragVelocity.x * 200, dragVelocity.y * 200, Math.abs(dragVelocity.x) * 50)
    
    // Apply force to particles near the intersection
    for (let i = 0; i < particles.length; i++) {
      const dist = particles[i].position.distanceTo(p)
      if (dist < 2.5) { // Increased interaction radius
         // Calculate a falloff force based on distance
         const falloff = 1.0 - (dist / 2.5)
         const force = moveForce.clone().multiplyScalar(falloff * 25)
         particles[i].addForce(force)
      }
    }
    
    // 根据拖动方向微调卷轴基准点，但静止时仍回到屏幕中心
    poleOffset.x += (pointerPos.x * 2 - poleOffset.x) * 0.15
    poleOffset.y = pointerPos.y * 1.5
    // Add slight Z-axis rotation/pull
    poleOffset.z += (dragVelocity.y * -5 - poleOffset.z) * 0.1
  } else {
    // Smooth return to center if cursor leaves mesh while dragging
    poleOffset.x *= 0.9
    poleOffset.y *= 0.9
    poleOffset.z *= 0.9
  }
  
  previousPointerPos.copy(pointerPos)
}

function handleUp() {
  isDragging = false
  dragTarget = null
  
  // Smoothly return pole to center
  const interval = setInterval(() => {
    poleOffset.x *= 0.85
    poleOffset.y *= 0.85
    poleOffset.z *= 0.85
    
    if (Math.abs(poleOffset.x) < 0.01 && Math.abs(poleOffset.y) < 0.01 && Math.abs(poleOffset.z) < 0.01) {
       clearInterval(interval)
       poleOffset.set(0, 0, 0)
    }
  }, 16)
  
  setTimeout(() => {
    isInteractionActive = false
  }, 100)
}

function onMouseDown(e) { handleDown(e) }
function onMouseMove(e) { handleMove(e) }
function onMouseUp() { handleUp() }
function onTouchStart(e) { handleDown(e) }
function onTouchMove(e) { handleMove(e) }
function onTouchEnd() { handleUp() }

function animate(time) {
  if (!scene) return
  animationFrameId = requestAnimationFrame(animate)

  simulate(time)

  const positions = clothGeometry.attributes.position.array
  let idx = 0
  for (let i = 0; i < particles.length; i++) {
    positions[idx++] = particles[i].position.x
    positions[idx++] = particles[i].position.y
    positions[idx++] = particles[i].position.z
  }
  clothGeometry.attributes.position.needsUpdate = true
  clothGeometry.computeVertexNormals()

  renderer.render(scene, camera)
}

function closePopup() {
  emit('close')
}

function cleanup() {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
  }
  resizeObserver?.disconnect()
  resizeObserver = null
  if (renderer && renderer.domElement && canvasContainer.value) {
    canvasContainer.value.removeChild(renderer.domElement)
  }
  if (clothGeometry) clothGeometry.dispose()
  if (clothMesh && clothMesh.material) {
    if (clothMesh.material.map) clothMesh.material.map.dispose()
    clothMesh.material.dispose()
  }
  scene = null
  camera = null
  renderer = null
  window.removeEventListener('resize', onWindowResize)
}

watch(() => props.visible, async (newVal) => {
  if (newVal) {
    await nextTick()
    init()
  } else {
    cleanup()
  }
})

onMounted(() => {
  if (props.visible) {
    init()
  }
})

onBeforeUnmount(() => {
  cleanup()
})
</script>

<style scoped>
.task-scroll-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 20, 30, 0.88);
  z-index: 2100;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.canvas-container {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: none;
}

.canvas-container:active {
  cursor: grabbing;
}
</style>