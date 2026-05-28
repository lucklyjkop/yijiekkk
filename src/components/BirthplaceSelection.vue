<template>
  <div class="birthplace-screen">
    <!-- 背景层 -->
    <div class="background-layer">
      <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
      <div class="bg-gradient"></div>
      <div class="bg-overlay"></div>
      <!-- 星光粒子效果 -->
      <div class="particles">
        <div v-for="i in 20" :key="i" class="particle" :style="getParticleStyle(i)"></div>
      </div>
    </div>

    <div class="main-content">
      <!-- 标题区域 -->
      <div class="header-section">
        <h2 class="page-title">选择出生地</h2>
        <div class="title-decoration"></div>
        <!-- 地图包选择器 -->
        <div class="map-pack-selector" @click="openMapPackManager">
          <i class="fas fa-globe-asia"></i>
          <span class="current-pack-name">{{ currentMapPackName }}</span>
          <i class="fas fa-chevron-down"></i>
        </div>
      </div>

      <!-- 地图区域 -->
      <div class="map-section">
        <div class="map-wrapper" ref="mapWrapperRef">
          <MapCanvas3D
            ref="mapCanvasRef"
            :mapData="worldMapData"
            :selectedPoint="selectedPoint"
            :selectedLabel="selectedRegionInfo?.poi?.name || selectedRegionInfo?.locationString?.split('|').slice(-1)[0] || ''"
            :selectedPopupData="selectedPopupData"
            :showZoomControls="true"
            :showScaleRuler="true"
            :showCoordinates="true"
            :initialZoom="0.48"
            @click="handleMapClick"
            @hover-region="handleHoverRegion"
            @selected-popup-confirm="confirmSelection"
            @selected-popup-close="dismissSelectionPopup"
          />
          
          <!-- 地图装饰边框 -->
          <div class="map-border-decor">
            <div class="corner corner-tl"></div>
            <div class="corner corner-tr"></div>
            <div class="corner corner-bl"></div>
            <div class="corner corner-br"></div>
          </div>

          <!-- 地图图例 -->
          <div class="map-legend" v-if="legendRegions.length > 0">
            <div class="legend-title">
              <i class="fas fa-map"></i>
              大陆图例
            </div>
            <div class="legend-items">
              <div
                class="legend-item"
                v-for="region in legendRegions"
                :key="region.name"
              >
                <div class="legend-color" :style="{ background: region.color }"></div>
                <span>{{ region.name }}</span>
              </div>
            </div>
          </div>

        </div>

      </div>

      <!-- 底部操作栏 -->
      <div class="action-bar">
        <button class="action-btn back-btn" @click="handleBack" @mouseenter="soundManager.playHover()">
          <i class="fas fa-arrow-left"></i>
          <span>返回</span>
        </button>
      </div>
    </div>

    <!-- 地图包管理弹窗 -->
    <MapPackManager
      ref="mapPackManagerRef"
      :visible="showMapPackManager"
      @close="showMapPackManager = false"
      @select="handleMapPackSelected"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, computed, nextTick } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import MapCanvas3D from './MapCanvas3D.vue'
import MapPackManager from './MapPackManager.vue'
import startBg from '../assets/start_bg.jpg'
import { defaultMapData } from '../utils/mapData'

const props = defineProps({
  totalPoints: {
    type: Number,
    required: true
  },
  characterData: {
    type: Object,
    required: true
  },
  talentData: {
    type: Object,
    required: true
  },
  initialData: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['back', 'next'])

const store = useAppStore()

// Refs
const mapCanvasRef = ref(null)
const mapWrapperRef = ref(null)

// 状态
const selectedPoint = ref(props.initialData?.selectedPoint || null)
const selectedRegionInfo = ref(props.initialData?.regionInfo || null)
const showMapPackManager = ref(false)
const currentMapPack = ref(null)
const mapPackManagerRef = ref(null)
const mapPacks = ref([])
const showSelectionPopup = ref(Boolean(props.initialData?.regionInfo))
const selectionPopupAnchor = ref(null)

// 计算属性
const currentMapPackName = computed(() => {
  return currentMapPack.value?.name || '异界转生录大世界地图'
})
// 图例显示的区域列表（最多显示5个，支持滚动）
const legendRegions = computed(() => {
  return worldMapData.value?.main_regions || []
})

const selectedLocationName = computed(() => {
  const regionInfo = selectedRegionInfo.value
  return regionInfo?.poi?.name
    || regionInfo?.locationString?.split('|').filter(Boolean).slice(-1)[0]
    || (selectedPoint.value ? `坐标 ${formatCoords(selectedPoint.value)}` : '尚未选择出生地')
})

const selectedLocationPath = computed(() => {
  const locationText = String(
    selectedRegionInfo.value?.finalLocation
    || selectedRegionInfo.value?.locationString
    || ''
  ).trim()

  if (locationText) {
    return locationText.split('|').filter(Boolean).join(' / ')
  }

  return selectedPoint.value ? `定位：${formatCoords(selectedPoint.value)}` : '等待命运在地图上落笔'
})

const selectedPopupData = computed(() => {
  if (!showSelectionPopup.value || !selectedPoint.value || !selectedRegionInfo.value) {
    return null
  }

  return {
    title: selectedLocationName.value,
    subtitle: selectedLocationPath.value,
    coordinates: formatCoords(selectedPoint.value),
    mainRegion: selectedRegionInfo.value?.mainRegion || null,
    subRegion: selectedRegionInfo.value?.subRegion || null,
    poi: selectedRegionInfo.value?.poi || null,
    confirmLabel: '确认在此降生'
  }
})

function clampPopupValue(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

const selectionPopupStyle = computed(() => {
  const wrapper = mapWrapperRef.value
  if (!wrapper) return {}

  const wrapperWidth = wrapper.clientWidth || 0
  const wrapperHeight = wrapper.clientHeight || 0
  const popupWidth = Math.min(392, Math.max(280, wrapperWidth - 24))
  const sectionCount = [
    selectedRegionInfo.value?.mainRegion,
    selectedRegionInfo.value?.subRegion,
    selectedRegionInfo.value?.poi
  ].filter(Boolean).length

  const popupHeight = 190 + sectionCount * 88
  const margin = 18
  const anchorX = Number.isFinite(Number(selectionPopupAnchor.value?.x))
    ? Number(selectionPopupAnchor.value.x)
    : wrapperWidth / 2
  const anchorY = Number.isFinite(Number(selectionPopupAnchor.value?.y))
    ? Number(selectionPopupAnchor.value.y)
    : wrapperHeight * 0.72

  const left = clampPopupValue(
    anchorX - popupWidth / 2,
    margin,
    Math.max(margin, wrapperWidth - popupWidth - margin)
  )
  const top = clampPopupValue(
    anchorY - popupHeight - 40,
    margin,
    Math.max(margin, wrapperHeight - popupHeight - 34)
  )
  const pointerLeft = clampPopupValue(anchorX - left, 46, popupWidth - 46)

  return {
    left: `${left}px`,
    top: `${top}px`,
    width: `${popupWidth}px`,
    '--pointer-left': `${pointerLeft}px`
  }
})

// 当前使用的地图数据
const worldMapData = ref(defaultMapData)

const builtInDefaultMapPack = {
  id: 'default_map_pack',
  name: '异界转生录大世界地图',
  description: '异界转生录缝合大世界默认出生地地图。',
  isDefault: true,
  mapData: JSON.parse(JSON.stringify(defaultMapData))
}

// 方法
function getParticleStyle(index) {
  const random = (min, max) => Math.random() * (max - min) + min
  return {
    left: `${random(0, 100)}%`,
    top: `${random(0, 100)}%`,
    animationDelay: `${random(0, 5)}s`,
    animationDuration: `${random(3, 6)}s`
  }
}

function formatCoords(point) {
  if (!point) return ''
  return `(${Math.round(point.x)}, ${Math.round(point.y)})`
}

function handleMapClick(data) {
  soundManager.playClick()

  selectedPoint.value = {
    x: data.worldPos.x,
    y: data.worldPos.y
  }

  selectedRegionInfo.value = {
    mainRegion: data.mainRegion,
    subRegion: data.subRegion,
    poi: data.poi,
    locationString: data.locationString,
    finalLocation: data.finalLocation
  }

  updateSelectionPopupAnchor(data.screenPos)
}

function updateSelectionPopupAnchor(screenPos = null) {
  const wrapper = mapWrapperRef.value
  const fallbackX = wrapper?.clientWidth ? wrapper.clientWidth / 2 : 180
  const fallbackY = wrapper?.clientHeight ? wrapper.clientHeight * 0.72 : 260

  selectionPopupAnchor.value = {
    x: Number.isFinite(Number(screenPos?.x)) ? Number(screenPos.x) : fallbackX,
    y: Number.isFinite(Number(screenPos?.y)) ? Number(screenPos.y) : fallbackY
  }
  showSelectionPopup.value = true
}

function dismissSelectionPopup() {
  showSelectionPopup.value = false
}

function handleHoverRegion(regionInfo) {
  // 可以用于显示悬停提示
}

function confirmSelection() {
  if (!selectedPoint.value) return
  showSelectionPopup.value = false
  handleNext()
}

function handleBack() {
  soundManager.playClick()
  emit('back', {
    selectedPoint: selectedPoint.value,
    regionInfo: selectedRegionInfo.value
  })
}

function handleNext(options = {}) {
  if (!selectedPoint.value) {
    soundManager.playError()
    return
  }

  if (!options.skipSound) {
    soundManager.playConfirm()
  }

  emit('next', {
    birthplace: {
      point: selectedPoint.value,
      regionInfo: selectedRegionInfo.value,
      locationString: selectedRegionInfo.value?.finalLocation || `未知之地|${Math.round(selectedPoint.value.x)},${Math.round(selectedPoint.value.y)}`,
      mapPackId: currentMapPack.value?.id || null,
      mapPackName: currentMapPack.value?.name || '',
      mapSnapshot: {
        mapPackId: currentMapPack.value?.id || null,
        mapPackName: currentMapPack.value?.name || '',
        mapData: currentMapPack.value?.mapData ? JSON.parse(JSON.stringify(currentMapPack.value.mapData)) : JSON.parse(JSON.stringify(worldMapData.value)),
        source: 'birthplaceSelection',
        capturedAt: Date.now()
      }
    },
    remainingPoints: props.totalPoints
  })
}

function cloneBirthplaceAgentData(value) {
  return value ? JSON.parse(JSON.stringify(value)) : null
}

function getAgentPoiList() {
  return Array.isArray(worldMapData.value?.points_of_interest) ? worldMapData.value.points_of_interest : []
}

function getTownLikePoiList() {
  const poiList = getAgentPoiList()
  const townLike = poiList.filter((poi) => /[村城都镇港]/.test(String(poi?.name || '')))
  return townLike.length > 0 ? townLike : poiList
}

function buildRegionInfoFromPoi(poi) {
  if (!poi || typeof poi !== 'object') return null

  const mainRegion = Array.isArray(worldMapData.value?.main_regions)
    ? worldMapData.value.main_regions.find((item) => item?.name === poi.main_region) || null
    : null

  const subRegion = Array.isArray(worldMapData.value?.sub_regions)
    ? worldMapData.value.sub_regions.find((item) => item?.name === poi.sub_region && item?.main_region === poi.main_region)
      || worldMapData.value.sub_regions.find((item) => item?.name === poi.sub_region)
      || null
    : null

  const pathParts = [mainRegion?.name, subRegion?.name, poi.name].filter(Boolean)
  const locationText = pathParts.join('|')

  return {
    mainRegion: cloneBirthplaceAgentData(mainRegion),
    subRegion: cloneBirthplaceAgentData(subRegion),
    poi: cloneBirthplaceAgentData(poi),
    locationString: locationText,
    finalLocation: locationText
  }
}

function getAvailableBirthplacesForAgent() {
  return getAgentPoiList().map((poi) => ({
    name: poi.name,
    x: poi.x,
    y: poi.y,
    mainRegion: poi.main_region || '',
    subRegion: poi.sub_region || '',
    description: poi.description || '',
    townLike: /[村城都镇港]/.test(String(poi?.name || ''))
  }))
}

function getAgentState() {
  const birthplaces = getAvailableBirthplacesForAgent()
  const mapPackManagerState = mapPackManagerRef.value?.getAgentState?.() || null

  let activePanelId = 'create.birthplace'
  let activePanelLabel = '出生地选择'
  let groups = [
    {
      label: '可选出生地',
      items: birthplaces.map((item) => ({
        name: item.name,
        description: item.region || item.location || item.description || ''
      }))
    }
  ]

  if (showMapPackManager.value) {
    activePanelId = 'create.birthplace.map_manager'
    activePanelLabel = '出生地选择-地图包管理'
    groups = Array.isArray(mapPackManagerState?.groups) && mapPackManagerState.groups.length > 0
      ? mapPackManagerState.groups
      : groups
  }

  return {
    activePanelId,
    activePanelLabel,
    selectedPoint: selectedPoint.value ? { ...selectedPoint.value } : null,
    selectedLocation: selectedRegionInfo.value?.finalLocation || selectedRegionInfo.value?.locationString || '',
    mapPackId: currentMapPack.value?.id || null,
    mapPackName: currentMapPack.value?.name || '',
    birthplaces,
    mapPackManagerState,
    groups
  }
}

function setSelectedBirthplaceForAgent(payload = {}) {
  const point = payload?.point
  if (!point || !Number.isFinite(Number(point.x)) || !Number.isFinite(Number(point.y))) {
    return { success: false, message: '缺少有效的出生地点坐标。', state: getAgentState() }
  }

  selectedPoint.value = {
    x: Number(point.x),
    y: Number(point.y)
  }

  if (payload.regionInfo && typeof payload.regionInfo === 'object') {
    selectedRegionInfo.value = JSON.parse(JSON.stringify(payload.regionInfo))
  }

  updateSelectionPopupAnchor()
  return { success: true, state: getAgentState() }
}

function selectBirthplaceByNameForAgent(identifier) {
  const text = String(identifier ?? '').trim().toLowerCase()
  if (!text) {
    return { success: false, message: '缺少出生地点名称。', state: getAgentState() }
  }

  const poi = getAgentPoiList().find((item) => (
    String(item?.name || '').trim().toLowerCase() === text ||
    String(item?.name || '').trim().toLowerCase().includes(text)
  ))

  if (!poi) {
    return { success: false, message: '未找到对应的出生地点。', state: getAgentState() }
  }

  return setSelectedBirthplaceForAgent({
    point: { x: poi.x, y: poi.y },
    regionInfo: buildRegionInfoFromPoi(poi)
  })
}

function selectRandomTownForAgent() {
  const poiList = getTownLikePoiList()
  if (poiList.length === 0) {
    return { success: false, message: '当前地图中没有可用的城镇或村落。', state: getAgentState() }
  }

  const target = poiList[Math.floor(Math.random() * poiList.length)]
  return selectBirthplaceByNameForAgent(target.name)
}

function submitForAgent() {
  if (!selectedPoint.value) {
    return { success: false, message: '尚未选择出生地。', state: getAgentState() }
  }

  handleNext()
  return { success: true, state: getAgentState() }
}

defineExpose({
  getAgentState,
  getAvailableBirthplacesForAgent,
  openMapPackManagerForAgent,
  setSelectedBirthplaceForAgent,
  selectBirthplaceByNameForAgent,
  selectRandomTownForAgent,
  confirmSelection,
  submitForAgent
})

// 地图包管理相关方法
function openMapPackManager() {
  soundManager.playClick()
  showMapPackManager.value = true
}

async function openMapPackManagerForAgent() {
  showMapPackManager.value = true
  await nextTick()
  return '已打开出生地选择页的地图包管理弹窗。'
}

function handleMapPackSelected(pack) {
  if (pack && pack.mapData) {
    currentMapPack.value = pack
    worldMapData.value = pack.mapData
    
    // 切换地图后清除选择
    selectedPoint.value = null
    selectedRegionInfo.value = null
    showSelectionPopup.value = false
    selectionPopupAnchor.value = null
    
    // 重新居中地图
    if (mapCanvasRef.value) {
      mapCanvasRef.value.resetView()
    }
  }
}

// 加载地图包
async function loadMapPacks() {
  const loadedPacks = await store.getMapPacks()
  const packs = Array.isArray(loadedPacks) ? loadedPacks : []
  const defaultPack = JSON.parse(JSON.stringify(builtInDefaultMapPack))

  try {
    await store.saveMapPack(JSON.parse(JSON.stringify(defaultPack)))
  } catch (error) {
    console.warn('写入默认出生地地图包失败，继续使用异界转生录默认地图:', error)
  }

  const normalizedPacks = packs.filter(Boolean)
  const defaultIndex = normalizedPacks.findIndex(pack => pack?.id === 'default_map_pack')

  if (defaultIndex >= 0) {
    normalizedPacks[defaultIndex] = defaultPack
  } else {
    normalizedPacks.unshift(defaultPack)
  }

  mapPacks.value = normalizedPacks

  try {
    await store.setCurrentMapPackId('default_map_pack')
  } catch (error) {
    console.warn('强制切换默认地图包失败:', error)
  }

  currentMapPack.value = defaultPack
  worldMapData.value = defaultPack.mapData
}

// 生命周期
onMounted(() => {
  loadMapPacks()
})
</script>

<style scoped>
.birthplace-screen {
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-dark: #9a7a3a;
  --gold-glow: rgba(212, 168, 83, 0.4);
  --bg-dark: #0f0f1a;
  --bg-secondary: #16162a;
  --text-primary: #ffffff;
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-dim: rgba(255, 255, 255, 0.4);
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);
  
  position: fixed;
  inset: 0;
  background: var(--bg-dark);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  overflow: hidden;
}

/* 背景层 */
.background-layer {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.bg-image {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  filter: blur(8px);
  transform: scale(1.1);
  opacity: 0.3;
}

.bg-gradient {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, transparent 0%, var(--bg-dark) 100%);
}

.bg-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 15, 26, 0.85);
}

/* 粒子效果 */
.particles {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.particle {
  position: absolute;
  width: 4px;
  height: 4px;
  background: var(--gold-primary);
  border-radius: 50%;
  opacity: 0;
  animation: particle-float 5s ease-in-out infinite;
}

@keyframes particle-float {
  0%, 100% {
    opacity: 0;
    transform: translateY(0) scale(0.5);
  }
  50% {
    opacity: 0.6;
    transform: translateY(-30px) scale(1);
  }
}

/* 主内容 */
.main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 1400px;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 30px 40px;
}

/* 标题区域 */
.header-section {
  text-align: center;
  margin-bottom: 20px;
  flex-shrink: 0;
}

.page-title {
  font-size: 32px;
  color: var(--text-primary);
  margin: 0 0 12px;
  letter-spacing: 4px;
  font-weight: 300;
  text-shadow: 0 2px 10px rgba(0,0,0,0.5);
}

.title-decoration {
  width: 60px;
  height: 3px;
  background: var(--gold-primary);
  margin: 0 auto 10px;
  box-shadow: 0 0 10px var(--gold-glow);
}

.page-subtitle {
  font-size: 11px;
  color: var(--text-dim);
  letter-spacing: 3px;
  margin: 0;
}

/* 地图包选择器 */
.map-pack-selector {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  padding: 10px 18px;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.15) 0%, rgba(212, 168, 83, 0.08) 100%);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 25px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.map-pack-selector:hover {
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.25) 0%, rgba(212, 168, 83, 0.15) 100%);
  border-color: rgba(212, 168, 83, 0.5);
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(212, 168, 83, 0.2);
}

.map-pack-selector i:first-child {
  color: var(--gold-primary);
  font-size: 14px;
}

.current-pack-name {
  font-size: 13px;
  color: var(--gold-light);
  font-weight: 500;
}

.map-pack-selector i:last-child {
  color: var(--gold-primary);
  font-size: 10px;
  opacity: 0.7;
  transition: transform 0.2s;
}

.map-pack-selector:hover i:last-child {
  transform: translateY(2px);
}

/* 地图区域 */
.map-section {
  flex: 1;
  display: flex;
  gap: 0;
  min-height: 0;
}

.map-wrapper {
  flex: 1;
  position: relative;
  min-height: clamp(560px, 72vh, 860px);
  border-radius: 20px;
  overflow: hidden;
  background: linear-gradient(135deg, rgba(20, 20, 35, 0.92) 0%, rgba(15, 15, 25, 0.98) 100%);
  border: 1px solid rgba(212, 168, 83, 0.24);
  box-shadow:
    0 18px 52px rgba(0, 0, 0, 0.55),
    inset 0 1px 0 rgba(255, 255, 255, 0.05);
}

/* 地图装饰边框 */
.map-border-decor {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 5;
}

.corner {
  position: absolute;
  width: 30px;
  height: 30px;
  border-color: var(--gold-primary);
  border-style: solid;
  opacity: 0.6;
}

.corner-tl {
  top: 8px;
  left: 8px;
  border-width: 2px 0 0 2px;
}

.corner-tr {
  top: 8px;
  right: 8px;
  border-width: 2px 2px 0 0;
}

.corner-bl {
  bottom: 8px;
  left: 8px;
  border-width: 0 0 2px 2px;
}

.corner-br {
  bottom: 8px;
  right: 8px;
  border-width: 0 2px 2px 0;
}

/* 地图图例 */
.map-legend {
  position: absolute;
  top: 20px;
  right: 20px;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(212, 168, 83, 0.2);
  border-radius: 12px;
  padding: 12px 16px;
  z-index: 15;
  max-height: 220px;
  display: flex;
  flex-direction: column;
}

.legend-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--gold-primary);
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  flex-shrink: 0;
}

.legend-items {
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow-y: auto;
  flex: 1;
  min-height: 0;
  /* 隐藏滚动条但保留滚动功能 */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE/Edge */
}

.legend-items::-webkit-scrollbar {
  display: none; /* Chrome/Safari/Opera */
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  color: var(--text-secondary);
  flex-shrink: 0;
}

.legend-color {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  flex-shrink: 0;
}

/* 信息面板 - 羊皮纸卷轴风格 */
.info-panel {
  width: 340px;
  flex-shrink: 0;
  position: relative;
  display: flex;
  flex-direction: column;
  transition: all 0.4s ease;
}

/* 卷轴装饰 */
.scroll-decor {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 5;
}

.scroll-rod {
  position: absolute;
  left: 10px;
  right: 10px;
  height: 24px;
  display: flex;
  align-items: center;
}

.top-rod {
  top: -4px;
}

.bottom-rod {
  bottom: -4px;
}

.rod-body {
  flex: 1;
  height: 12px;
  background: linear-gradient(180deg,
    #8b6914 0%,
    #d4a853 20%,
    #f0d89a 50%,
    #d4a853 80%,
    #8b6914 100%
  );
  border-radius: 6px;
  box-shadow:
    0 2px 4px rgba(0, 0, 0, 0.3),
    inset 0 1px 2px rgba(255, 255, 255, 0.3);
}

.rod-end {
  width: 28px;
  height: 24px;
  background: linear-gradient(180deg,
    #6b4f12 0%,
    #d4a853 30%,
    #f0d89a 50%,
    #d4a853 70%,
    #6b4f12 100%
  );
  border-radius: 4px;
  box-shadow:
    0 3px 6px rgba(0, 0, 0, 0.4),
    inset 0 1px 2px rgba(255, 255, 255, 0.3);
  position: relative;
}

.rod-end::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 8px;
  height: 8px;
  background: radial-gradient(circle, #f0d89a 0%, #9a7a3a 100%);
  border-radius: 50%;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.3);
}

.rod-end.left {
  margin-right: -4px;
}

.rod-end.right {
  margin-left: -4px;
}

/* 羊皮纸内容区域 */
.parchment-content {
  position: relative;
  flex: 1;
  margin: 12px 0;
  padding: 24px 20px;
  background: linear-gradient(180deg,
    rgba(62, 48, 32, 0.98) 0%,
    rgba(52, 40, 28, 0.98) 20%,
    rgba(48, 36, 24, 0.98) 50%,
    rgba(52, 40, 28, 0.98) 80%,
    rgba(62, 48, 32, 0.98) 100%
  );
  border-left: 3px solid rgba(139, 105, 20, 0.6);
  border-right: 3px solid rgba(139, 105, 20, 0.6);
  box-shadow:
    inset 0 0 60px rgba(0, 0, 0, 0.4),
    inset 0 0 20px rgba(212, 168, 83, 0.1),
    4px 0 15px rgba(0, 0, 0, 0.3),
    -4px 0 15px rgba(0, 0, 0, 0.3);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

/* 羊皮纸纹理 */
.parchment-texture {
  position: absolute;
  inset: 0;
  background-image:
    url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
  opacity: 0.03;
  pointer-events: none;
}

/* L型装饰角 */
.parchment-corner {
  position: absolute;
  width: 24px;
  height: 24px;
  z-index: 2;
}

.parchment-corner::before,
.parchment-corner::after {
  content: '';
  position: absolute;
  background: linear-gradient(90deg, var(--gold-primary), var(--gold-light));
  box-shadow: 0 0 8px rgba(212, 168, 83, 0.4);
}

.parchment-corner.corner-tl { top: 8px; left: 8px; }
.parchment-corner.corner-tl::before { top: 0; left: 0; width: 24px; height: 2px; }
.parchment-corner.corner-tl::after { top: 0; left: 0; width: 2px; height: 24px; }

.parchment-corner.corner-tr { top: 8px; right: 8px; }
.parchment-corner.corner-tr::before { top: 0; right: 0; width: 24px; height: 2px; }
.parchment-corner.corner-tr::after { top: 0; right: 0; width: 2px; height: 24px; }

.parchment-corner.corner-bl { bottom: 8px; left: 8px; }
.parchment-corner.corner-bl::before { bottom: 0; left: 0; width: 24px; height: 2px; }
.parchment-corner.corner-bl::after { bottom: 0; left: 0; width: 2px; height: 24px; }

.parchment-corner.corner-br { bottom: 8px; right: 8px; }
.parchment-corner.corner-br::before { bottom: 0; right: 0; width: 24px; height: 2px; }
.parchment-corner.corner-br::after { bottom: 0; right: 0; width: 2px; height: 24px; }

/* 选中信息 */
.selection-info {
  display: flex;
  flex-direction: column;
  height: 100%;
  position: relative;
  z-index: 1;
}

/* 头部区域 */
.info-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding-bottom: 20px;
  margin-bottom: 16px;
  border-bottom: 1px solid rgba(212, 168, 83, 0.25);
}

/* 头部徽章 */
.header-emblem {
  position: relative;
  width: 64px;
  height: 64px;
  margin-bottom: 14px;
}

.emblem-ring {
  position: absolute;
  inset: 0;
  border: 2px solid var(--gold-primary);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.2) 0%, rgba(62, 48, 32, 0.9) 100%);
  box-shadow:
    0 4px 12px rgba(0, 0, 0, 0.4),
    inset 0 2px 6px rgba(212, 168, 83, 0.2);
}

.emblem-inner {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(212, 168, 83, 0.3) 0%, rgba(62, 48, 32, 0.8) 100%);
  border: 1px solid rgba(212, 168, 83, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gold-primary);
  font-size: 18px;
  text-shadow: 0 0 10px var(--gold-glow);
}

.emblem-rays {
  position: absolute;
  inset: -8px;
  animation: emblem-rotate 20s linear infinite;
}

@keyframes emblem-rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.emblem-rays .ray {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 2px;
  height: 8px;
  background: linear-gradient(180deg, var(--gold-primary) 0%, transparent 100%);
  transform-origin: center -24px;
  opacity: 0.5;
}

.emblem-rays .ray:nth-child(1) { transform: rotate(0deg); }
.emblem-rays .ray:nth-child(2) { transform: rotate(45deg); }
.emblem-rays .ray:nth-child(3) { transform: rotate(90deg); }
.emblem-rays .ray:nth-child(4) { transform: rotate(135deg); }
.emblem-rays .ray:nth-child(5) { transform: rotate(180deg); }
.emblem-rays .ray:nth-child(6) { transform: rotate(225deg); }
.emblem-rays .ray:nth-child(7) { transform: rotate(270deg); }
.emblem-rays .ray:nth-child(8) { transform: rotate(315deg); }

.location-title {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.location-title h3 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: var(--gold-light);
  letter-spacing: 2px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
}

.title-underline {
  width: 80px;
  height: 2px;
  margin: 10px 0;
  background: linear-gradient(90deg, transparent, var(--gold-primary), transparent);
}

.coords {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-dim);
  background: rgba(0, 0, 0, 0.3);
  padding: 5px 12px;
  border-radius: 12px;
  border: 1px solid rgba(212, 168, 83, 0.15);
}

.coords i {
  font-size: 10px;
  color: var(--gold-primary);
}

/* 信息主体 */
.info-body {
  flex: 1;
  overflow-y: auto;
  padding-right: 4px;
}

.info-body::-webkit-scrollbar {
  width: 4px;
}

.info-body::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 2px;
}

.info-body::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, var(--gold-primary) 0%, var(--gold-dark) 100%);
  border-radius: 2px;
}

/* 信息区块 */
.info-section {
  margin-bottom: 14px;
  position: relative;
}

.info-section:last-child {
  margin-bottom: 0;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.section-icon {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.25) 0%, rgba(212, 168, 83, 0.1) 100%);
  border: 1px solid rgba(212, 168, 83, 0.35);
  border-radius: 6px;
  color: var(--gold-primary);
  font-size: 12px;
  flex-shrink: 0;
}

.section-icon.star-icon {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.3) 0%, rgba(245, 158, 11, 0.1) 100%);
  border-color: rgba(245, 158, 11, 0.4);
  color: #f59e0b;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--gold-light);
  letter-spacing: 1px;
}

.section-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, rgba(212, 168, 83, 0.3) 0%, transparent 100%);
}

.section-body {
  padding: 12px 14px;
  background: linear-gradient(135deg, rgba(0, 0, 0, 0.25) 0%, rgba(0, 0, 0, 0.15) 100%);
  border-radius: 8px;
  border: 1px solid rgba(212, 168, 83, 0.1);
  position: relative;
}

.section-body::before {
  content: '';
  position: absolute;
  left: 0;
  top: 10px;
  bottom: 10px;
  width: 2px;
  background: linear-gradient(180deg, transparent, var(--gold-primary), transparent);
  opacity: 0.5;
}

.section-content {
  margin: 0;
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.7;
  padding-left: 10px;
}

.poi-section .section-body {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(0, 0, 0, 0.15) 100%);
  border-color: rgba(245, 158, 11, 0.15);
}

.poi-section .section-body::before {
  background: linear-gradient(180deg, transparent, #f59e0b, transparent);
}

/* 操作区域 */
.action-area {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid rgba(212, 168, 83, 0.2);
}

/* 确认按钮 - 精美设计 */
.confirm-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 16px 24px;
  background: linear-gradient(135deg,
    rgba(212, 168, 83, 0.9) 0%,
    rgba(154, 122, 58, 0.9) 50%,
    rgba(212, 168, 83, 0.9) 100%
  );
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  overflow: hidden;
}

.confirm-btn:hover {
  transform: translateY(-3px);
  box-shadow:
    0 10px 30px rgba(212, 168, 83, 0.4),
    0 0 20px rgba(212, 168, 83, 0.3);
}

.confirm-btn:active {
  transform: translateY(-1px);
}

.btn-border {
  position: absolute;
  inset: 3px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 5px;
  pointer-events: none;
}

.btn-corner {
  position: absolute;
  width: 8px;
  height: 8px;
  border-color: rgba(255, 255, 255, 0.6);
  border-style: solid;
}

.btn-corner-tl { top: -1px; left: -1px; border-width: 2px 0 0 2px; }
.btn-corner-tr { top: -1px; right: -1px; border-width: 2px 2px 0 0; }
.btn-corner-bl { bottom: -1px; left: -1px; border-width: 0 0 2px 2px; }
.btn-corner-br { bottom: -1px; right: -1px; border-width: 0 2px 2px 0; }

.btn-content {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--bg-dark);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 2px;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.3);
}

.btn-content i {
  font-size: 14px;
}

.btn-shine {
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg,
    transparent 0%,
    rgba(255, 255, 255, 0.4) 50%,
    transparent 100%
  );
  transition: left 0.6s ease;
}

.confirm-btn:hover .btn-shine {
  left: 100%;
}

.btn-glow {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, rgba(255, 255, 255, 0.1) 0%, transparent 70%);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.confirm-btn:hover .btn-glow {
  opacity: 1;
}

/* 空选择状态 */
.empty-selection {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 20px;
  text-align: center;
  position: relative;
  z-index: 1;
}

/* 罗盘徽章 */
.empty-emblem {
  position: relative;
  width: 100px;
  height: 100px;
  margin-bottom: 24px;
}

.compass-ring {
  position: absolute;
  inset: 0;
  border: 3px solid var(--gold-primary);
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(62, 48, 32, 0.9) 0%, rgba(42, 32, 22, 0.9) 100%);
  box-shadow:
    0 6px 20px rgba(0, 0, 0, 0.5),
    inset 0 3px 10px rgba(212, 168, 83, 0.2);
}

.compass-marks {
  position: absolute;
  inset: 0;
}

.compass-marks .mark {
  position: absolute;
  font-size: 10px;
  font-weight: 700;
  color: var(--gold-primary);
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.mark.north { top: 8px; left: 50%; transform: translateX(-50%); }
.mark.south { bottom: 8px; left: 50%; transform: translateX(-50%); }
.mark.east { right: 8px; top: 50%; transform: translateY(-50%); }
.mark.west { left: 8px; top: 50%; transform: translateY(-50%); }

.compass-needle {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) rotate(-30deg);
  width: 6px;
  height: 60px;
  animation: needle-wobble 4s ease-in-out infinite;
}

@keyframes needle-wobble {
  0%, 100% { transform: translate(-50%, -50%) rotate(-30deg); }
  50% { transform: translate(-50%, -50%) rotate(-25deg); }
}

.needle-north {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 3px solid transparent;
  border-right: 3px solid transparent;
  border-bottom: 28px solid #ef4444;
  filter: drop-shadow(0 0 4px rgba(239, 68, 68, 0.5));
}

.needle-south {
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 3px solid transparent;
  border-right: 3px solid transparent;
  border-top: 28px solid var(--text-dim);
}

.compass-center {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 24px;
  height: 24px;
  background: radial-gradient(circle, var(--gold-light) 0%, var(--gold-dark) 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
  z-index: 5;
}

.compass-center i {
  font-size: 10px;
  color: var(--bg-dark);
}

.empty-emblem .pulse-ring {
  position: absolute;
  inset: -12px;
  border: 2px solid rgba(212, 168, 83, 0.4);
  border-radius: 50%;
  animation: pulse-ring 2.5s ease-out infinite;
}

.empty-emblem .pulse-ring.delay {
  animation-delay: 1.25s;
}

@keyframes pulse-ring {
  0% {
    transform: scale(0.9);
    opacity: 0.8;
  }
  100% {
    transform: scale(1.4);
    opacity: 0;
  }
}

.empty-text {
  margin: 0 0 24px;
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.6;
}

/* 提示区域 */
.tips {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: center;
}

.tip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  background: rgba(0, 0, 0, 0.25);
  border: 1px solid rgba(212, 168, 83, 0.15);
  border-radius: 20px;
  font-size: 11px;
  color: var(--text-dim);
  transition: all 0.3s ease;
}

.tip:hover {
  border-color: rgba(212, 168, 83, 0.3);
  background: rgba(212, 168, 83, 0.1);
}

.tip-icon {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(212, 168, 83, 0.15);
  border-radius: 50%;
}

.tip-icon i {
  font-size: 9px;
  color: var(--gold-primary);
}

/* 底部操作栏 */
.action-bar {
  margin-top: 20px;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-shrink: 0;
}

.action-btn {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 32px;
  background: transparent;
  border: none;
  font-size: 16px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.3s ease;
  overflow: hidden;
  border-radius: 4px;
  flex-shrink: 0;
}

.back-btn:hover {
  color: var(--text-primary);
  transform: translateX(-4px);
}

.selection-popup-shell {
  position: absolute;
  z-index: 18;
  pointer-events: none;
}

.selection-popup-shadow {
  position: absolute;
  top: 18px;
  left: 20px;
  right: 20px;
  bottom: -14px;
  background: radial-gradient(circle, rgba(0, 0, 0, 0.42) 0%, transparent 72%);
  filter: blur(14px);
  opacity: 0.75;
}

.selection-popup-card {
  position: relative;
  pointer-events: auto;
  padding: 18px 18px 16px;
  border-radius: 22px;
  background: linear-gradient(180deg, rgba(70, 52, 36, 0.98) 0%, rgba(42, 31, 21, 0.98) 100%);
  border: 1px solid rgba(212, 168, 83, 0.34);
  box-shadow:
    0 24px 44px rgba(0, 0, 0, 0.48),
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    inset 0 0 0 1px rgba(255, 232, 190, 0.05);
  backdrop-filter: blur(14px);
  transform: perspective(1200px) rotateX(11deg);
  transform-origin: bottom center;
  animation: selection-popup-rise 0.22s ease-out;
}

.selection-popup-card::before {
  content: '';
  position: absolute;
  inset: 7px;
  border-radius: 16px;
  border: 1px solid rgba(240, 216, 154, 0.12);
  pointer-events: none;
}

@keyframes selection-popup-rise {
  from {
    opacity: 0;
    transform: perspective(1200px) translateY(14px) rotateX(18deg) scale(0.96);
  }
  to {
    opacity: 1;
    transform: perspective(1200px) rotateX(11deg) scale(1);
  }
}

.selection-popup-head {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: start;
  gap: 12px;
  margin-bottom: 12px;
}

.selection-popup-emblem {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--gold-primary);
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.2) 0%, rgba(212, 168, 83, 0.05) 100%);
  border: 1px solid rgba(212, 168, 83, 0.28);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.selection-popup-emblem i {
  font-size: 18px;
}

.selection-popup-title-group {
  min-width: 0;
}

.selection-popup-kicker {
  display: block;
  margin-bottom: 4px;
  font-size: 11px;
  color: var(--gold-primary);
  letter-spacing: 3px;
  opacity: 0.92;
}

.selection-popup-title-group h3 {
  margin: 0;
  font-size: 22px;
  line-height: 1.2;
  color: #fff5dc;
  overflow-wrap: anywhere;
}

.selection-popup-subtitle {
  margin: 6px 0 0;
  font-size: 12px;
  color: rgba(255, 241, 218, 0.7);
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.selection-popup-close {
  width: 34px;
  height: 34px;
  border: none;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 245, 220, 0.82);
  cursor: pointer;
  transition: transform 0.2s ease, background 0.2s ease, color 0.2s ease;
}

.selection-popup-close:hover {
  transform: translateY(-1px);
  background: rgba(212, 168, 83, 0.16);
  color: #fff5dc;
}

.selection-popup-coords {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  padding: 8px 12px;
  border-radius: 999px;
  color: rgba(255, 241, 218, 0.82);
  background: rgba(0, 0, 0, 0.22);
  border: 1px solid rgba(212, 168, 83, 0.14);
  font-size: 12px;
}

.selection-popup-coords i {
  color: var(--gold-primary);
  font-size: 11px;
}

.selection-popup-body {
  display: grid;
  gap: 10px;
}

.selection-popup-section {
  padding: 12px 14px;
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.045) 0%, rgba(0, 0, 0, 0.16) 100%);
  border: 1px solid rgba(212, 168, 83, 0.12);
}

.selection-popup-section.is-poi {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(0, 0, 0, 0.16) 100%);
  border-color: rgba(245, 158, 11, 0.2);
}

.selection-popup-section-label {
  display: block;
  margin-bottom: 6px;
  font-size: 11px;
  color: var(--gold-primary);
  letter-spacing: 2px;
}

.selection-popup-section-name {
  display: block;
  font-size: 16px;
  color: #fff3d0;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.selection-popup-section-desc {
  margin: 6px 0 0;
  font-size: 12px;
  color: rgba(255, 245, 230, 0.76);
  line-height: 1.7;
  overflow-wrap: anywhere;
}

.selection-popup-actions {
  margin-top: 14px;
}

.selection-popup-confirm {
  width: 100%;
  min-height: 46px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border: none;
  border-radius: 14px;
  cursor: pointer;
  color: #1a1208;
  background: linear-gradient(135deg, #f1cf79 0%, #d9a94e 54%, #f0d89a 100%);
  box-shadow:
    0 10px 24px rgba(212, 168, 83, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.28);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 1px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.selection-popup-confirm:hover {
  transform: translateY(-2px);
  box-shadow:
    0 14px 28px rgba(212, 168, 83, 0.34),
    inset 0 1px 0 rgba(255, 255, 255, 0.28);
}

.selection-popup-tail {
  position: absolute;
  left: var(--pointer-left, 50%);
  bottom: -30px;
  width: 34px;
  height: 42px;
  transform: translateX(-50%);
  pointer-events: none;
}

.selection-popup-tail::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 0;
  width: 4px;
  height: 24px;
  border-radius: 999px;
  transform: translateX(-50%);
  background: linear-gradient(180deg, rgba(240, 216, 154, 0.95) 0%, rgba(212, 168, 83, 0.28) 100%);
  box-shadow: 0 0 12px rgba(212, 168, 83, 0.28);
}

.selection-popup-tail::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: 0;
  width: 18px;
  height: 18px;
  transform: translateX(-50%) rotate(45deg);
  border-radius: 4px;
  background: linear-gradient(135deg, rgba(240, 216, 154, 0.95) 0%, rgba(212, 168, 83, 0.82) 100%);
  box-shadow: 0 0 12px rgba(212, 168, 83, 0.3);
}

@media (max-width: 1200px) {
  .selection-popup-card {
    transform: perspective(1200px) rotateX(8deg);
  }
}

/* 响应式适配 */
@media (max-width: 1200px) {
  .map-section {
    flex-direction: column;
  }

  .info-panel {
    width: 100%;
  }
  
  .parchment-content {
    max-height: none;
    padding: 20px 16px;
  }
  
  .scroll-rod {
    left: 20px;
    right: 20px;
  }

  .map-wrapper {
    min-height: 420px;
  }

  .map-legend {
    top: 10px;
    right: 10px;
    padding: 10px 12px;
  }

  .legend-title {
    font-size: 11px;
    margin-bottom: 8px;
  }

  .legend-item {
    font-size: 10px;
  }
  
  .info-header {
    flex-direction: row;
    align-items: center;
    text-align: left;
    padding-bottom: 14px;
    margin-bottom: 14px;
  }
  
  .header-emblem {
    width: 48px;
    height: 48px;
    margin-bottom: 0;
    margin-right: 14px;
    flex-shrink: 0;
  }
  
  .emblem-inner {
    width: 32px;
    height: 32px;
  }
  
  .emblem-inner i {
    font-size: 14px;
  }
  
  .emblem-rays {
    display: none;
  }
  
  .location-title {
    align-items: flex-start;
    flex: 1;
  }
  
  .location-title h3 {
    font-size: 18px;
    margin-bottom: 4px;
  }
  
  .title-underline {
    margin: 6px 0;
    width: 60px;
  }
  
  .info-body {
    display: flex;
    flex-direction: column;
    gap: 12px;
    overflow-y: auto;
    overflow-x: visible;
    padding-right: 4px;
    max-height: 180px;
  }
  
  .info-section {
    min-width: unset;
    flex-shrink: 0;
    margin-bottom: 0;
  }
  
  .action-area {
    margin-top: 14px;
    padding-top: 14px;
  }
}

@media (max-width: 768px) {
  .main-content {
    padding: 20px 16px;
  }

  .page-title {
    font-size: 24px;
  }

  .map-section {
    gap: 12px;
  }

  .map-wrapper {
    min-height: 320px;
    flex: 1;
  }
  
  .parchment-content {
    padding: 16px 14px;
  }
  
  .scroll-rod {
    height: 20px;
  }
  
  .rod-body {
    height: 10px;
  }
  
  .rod-end {
    width: 24px;
    height: 20px;
  }
  
  .rod-end::before {
    width: 6px;
    height: 6px;
  }
  
  /* 手机端信息面板优化 - 更紧凑的布局 */
  .info-header {
    padding-bottom: 12px;
    margin-bottom: 12px;
    gap: 12px;
  }
  
  .header-emblem {
    width: 44px;
    height: 44px;
    margin-right: 0;
  }
  
  .emblem-ring {
    border-width: 2px;
  }
  
  .emblem-inner {
    width: 30px;
    height: 30px;
  }
  
  .emblem-inner i {
    font-size: 13px;
  }
  
  .location-title h3 {
    font-size: 17px;
    font-weight: 700;
    color: var(--gold-light);
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
  }
  
  .title-underline {
    margin: 5px 0;
    width: 50px;
    height: 1px;
  }
  
  .coords {
    padding: 4px 10px;
    font-size: 11px;
  }
  
  .info-body {
    max-height: 140px;
    gap: 10px;
  }
  
  .section-header {
    margin-bottom: 6px;
  }
  
  .section-icon {
    width: 24px;
    height: 24px;
    font-size: 10px;
  }
  
  .section-title {
    font-size: 13px;
    font-weight: 600;
  }
  
  .section-body {
    padding: 10px 12px;
  }
  
  .section-content {
    font-size: 13px;
    line-height: 1.6;
    color: var(--text-primary);
    opacity: 0.9;
  }
  
  .confirm-btn {
    padding: 14px 20px;
  }
  
  .btn-content {
    font-size: 15px;
    letter-spacing: 1px;
  }
  
  .empty-emblem {
    width: 70px;
    height: 70px;
    margin-bottom: 16px;
  }
  
  .compass-ring {
    border-width: 2px;
  }
  
  .compass-marks .mark {
    font-size: 8px;
  }
  
  .compass-needle {
    height: 44px;
  }
  
  .needle-north {
    border-bottom-width: 20px;
  }
  
  .needle-south {
    border-top-width: 20px;
  }
  
  .compass-center {
    width: 18px;
    height: 18px;
  }
  
  .compass-center i {
    font-size: 8px;
  }
  
  .empty-text {
    font-size: 13px;
    margin-bottom: 14px;
  }

  .action-bar {
    width: 100%;
    justify-content: space-between;
    padding: 0 10px;
    margin-top: 16px;
  }

  .map-legend {
    display: none;
  }
  
  .tips {
    gap: 8px;
  }
  
  .tip {
    padding: 6px 10px;
    font-size: 10px;
  }
  
  .tip-icon {
    width: 18px;
    height: 18px;
  }
  
  .tip-icon i {
    font-size: 8px;
  }
}

@media (max-width: 480px) {
  .main-content {
    padding: 16px 12px;
  }
  
  .header-section {
    margin-bottom: 12px;
  }
  
  .page-title {
    font-size: 20px;
    letter-spacing: 2px;
  }
  
  .title-decoration {
    width: 40px;
    height: 2px;
    margin-bottom: 8px;
  }
  
  .map-pack-selector {
    padding: 8px 14px;
    gap: 8px;
  }
  
  .current-pack-name {
    font-size: 12px;
  }

  .map-wrapper {
    min-height: 220px;
    border-radius: 12px;
  }
  
  .corner {
    width: 20px;
    height: 20px;
  }
  
  .parchment-content {
    margin: 10px 0;
    padding: 14px 12px;
  }
  
  .scroll-rod {
    left: 12px;
    right: 12px;
    height: 18px;
  }
  
  .rod-body {
    height: 8px;
    border-radius: 4px;
  }
  
  .rod-end {
    width: 20px;
    height: 18px;
    border-radius: 3px;
  }
  
  .rod-end::before {
    width: 5px;
    height: 5px;
  }
  
  .parchment-corner {
    width: 16px;
    height: 16px;
  }
  
  .parchment-corner::before,
  .parchment-corner::after {
    box-shadow: 0 0 4px rgba(212, 168, 83, 0.3);
  }
  
  .parchment-corner.corner-tl::before,
  .parchment-corner.corner-tr::before,
  .parchment-corner.corner-bl::before,
  .parchment-corner.corner-br::before {
    width: 16px;
  }
  
  .parchment-corner.corner-tl::after,
  .parchment-corner.corner-tr::after,
  .parchment-corner.corner-bl::after,
  .parchment-corner.corner-br::after {
    height: 16px;
  }
  
  /* 手机端更紧凑的信息展示 */
  .info-header {
    padding-bottom: 10px;
    margin-bottom: 10px;
    gap: 10px;
  }
  
  .header-emblem {
    width: 40px;
    height: 40px;
  }
  
  .emblem-inner {
    width: 26px;
    height: 26px;
  }
  
  .emblem-inner i {
    font-size: 12px;
  }
  
  .location-title h3 {
    font-size: 16px;
  }
  
  .title-underline {
    margin: 4px 0;
    width: 40px;
  }
  
  .coords {
    padding: 3px 8px;
    font-size: 10px;
    border-radius: 10px;
  }
  
  .coords i {
    font-size: 8px;
  }
  
  .info-body {
    max-height: 120px;
    gap: 8px;
  }
  
  .section-header {
    gap: 8px;
  }
  
  .section-icon {
    width: 22px;
    height: 22px;
    font-size: 9px;
    border-radius: 5px;
  }
  
  .section-title {
    font-size: 12px;
  }
  
  .section-body {
    padding: 8px 10px;
    border-radius: 6px;
  }
  
  .section-body::before {
    width: 2px;
    top: 8px;
    bottom: 8px;
  }
  
  .section-content {
    font-size: 12px;
    line-height: 1.55;
    padding-left: 8px;
  }
  
  .action-area {
    margin-top: 12px;
    padding-top: 12px;
  }
  
  .confirm-btn {
    padding: 12px 16px;
    border-radius: 6px;
  }
  
  .btn-border {
    inset: 2px;
    border-radius: 4px;
  }
  
  .btn-corner {
    width: 6px;
    height: 6px;
  }
  
  .btn-content {
    font-size: 14px;
    gap: 8px;
  }
  
  .btn-content i {
    font-size: 12px;
  }
  
  /* 空状态优化 */
  .empty-emblem {
    width: 60px;
    height: 60px;
    margin-bottom: 14px;
  }
  
  .compass-needle {
    height: 38px;
  }
  
  .needle-north {
    border-bottom-width: 17px;
  }
  
  .needle-south {
    border-top-width: 17px;
  }
  
  .compass-center {
    width: 16px;
    height: 16px;
  }
  
  .compass-center i {
    font-size: 7px;
  }
  
  .empty-emblem .pulse-ring {
    inset: -8px;
  }
  
  .empty-text {
    font-size: 12px;
    margin-bottom: 12px;
    padding: 0 10px;
  }

  .tips {
    display: none;
  }
  
  /* 底部操作栏 */
  .action-bar {
    margin-top: 12px;
    gap: 20px;
  }
  
  .action-btn {
    padding: 10px 20px;
    font-size: 14px;
    gap: 8px;
  }
  
  .next-btn {
    font-size: 16px;
  }
}

/* 超小屏幕优化 */
@media (max-width: 375px) {
  .main-content {
    padding: 12px 10px;
  }
  
  .page-title {
    font-size: 18px;
  }
  
  .map-wrapper {
    min-height: 200px;
  }
  
  .parchment-content {
    padding: 12px 10px;
  }
  
  .scroll-rod {
    left: 10px;
    right: 10px;
    height: 16px;
  }
  
  .rod-end {
    width: 18px;
    height: 16px;
  }
  
  .header-emblem {
    width: 36px;
    height: 36px;
  }
  
  .emblem-inner {
    width: 24px;
    height: 24px;
  }
  
  .emblem-inner i {
    font-size: 10px;
  }
  
  .location-title h3 {
    font-size: 15px;
  }
  
  .info-body {
    max-height: 100px;
  }
  
  .section-content {
    font-size: 11px;
  }
  
  .confirm-btn {
    padding: 10px 14px;
  }
  
  .btn-content {
    font-size: 13px;
  }
}
</style>