<template>
  <div class="radar-container" :class="themeClass">
    <!-- 标题 -->
    <div class="radar-header">
      <div class="header-deco left"></div>
      <div class="title-wrapper">
        <span class="title-text">{{ radarTitle }}</span>
        <span class="title-en">STATS</span>
      </div>
      <div class="header-deco right"></div>
    </div>
    
    <div class="radar-content" ref="radarContent">
      <svg
        :width="svgSize"
        :height="svgSize"
        :viewBox="`0 0 ${svgSize} ${svgSize}`"
        class="radar-svg"
      >
        <!-- 定义渐变和滤镜 -->
        <defs>
          <!-- 雷达图填充渐变 -->
          <radialGradient id="radarFillGradient" cx="50%" cy="50%" r="50%">
            <stop offset="0%" :stop-color="isDark ? 'rgba(212, 168, 83, 0.6)' : 'rgba(198, 166, 100, 0.6)'" />
            <stop offset="70%" :stop-color="isDark ? 'rgba(212, 168, 83, 0.2)' : 'rgba(198, 166, 100, 0.2)'" />
            <stop offset="100%" :stop-color="isDark ? 'rgba(212, 168, 83, 0.05)' : 'rgba(198, 166, 100, 0.05)'" />
          </radialGradient>
          
          <!-- 外发光滤镜 -->
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>

          <!-- 强力发光 -->
          <filter id="strong-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
            <feComposite in="coloredBlur" in2="SourceGraphic" operator="over"/>
            <feMerge>
               <feMergeNode in="coloredBlur"/>
               <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        <!-- 背景装饰圆环 -->
        <circle
          :cx="center"
          :cy="center"
          :r="radius + 25"
          class="radar-outer-ring"
        />
        <circle
          :cx="center"
          :cy="center"
          :r="radius + 22"
          class="radar-outer-ring-inner"
        />

        <!-- 背景魔法阵纹理 (简化版) -->
        <g class="magic-circle" :style="{ transformOrigin: `${center}px ${center}px` }">
           <path 
             v-for="i in 3" 
             :key="'magic-' + i"
             :d="getTrianglePath(i)" 
             fill="none" 
             class="magic-path"
             stroke-width="1"
           />
        </g>

        <!-- 背景网格 -->
        <g class="radar-grid">
          <!-- 轴线 -->
          <line
            v-for="(attr, index) in attributes"
            :key="'axis-' + index"
            :x1="center"
            :y1="center"
            :x2="getAxisEndX(index)"
            :y2="getAxisEndY(index)"
            class="axis-line"
          />
          
          <!-- 同心多边形网格 -->
          <polygon
            v-for="level in gridLevels"
            :key="'grid-' + level"
            :points="getHexagonPoints(level / gridLevels)"
            class="grid-polygon"
            :class="{ 'grid-outer': level === gridLevels }"
          />
        </g>

        <!-- 数据区域 -->
        <g class="data-layer">
          <!-- 填充区域 -->
          <polygon
            :points="getDataPoints()"
            class="data-area"
            fill="url(#radarFillGradient)"
          />
          <!-- 描边 -->
          <polygon
            :points="getDataPoints()"
            class="data-border"
            filter="url(#glow)"
          />
          
          <!-- 连接线高亮 -->
           <line
            v-for="(attr, index) in attributes"
            :key="'connector-' + index"
            :x1="center"
            :y1="center"
            :x2="getDataPointX(index)"
            :y2="getDataPointY(index)"
            class="connector-line"
            :stroke="getAttributeColor(attr.key)"
          />
        </g>

        <!-- 数据点 -->
        <g class="points-layer">
          <circle
            v-for="(attr, index) in attributes"
            :key="'point-' + index"
            :cx="getDataPointX(index)"
            :cy="getDataPointY(index)"
            r="4"
            class="data-point"
            :fill="getAttributeColor(attr.key)"
            filter="url(#strong-glow)"
          />
        </g>

        <!-- 属性标签 -->
        <g class="labels">
          <g
            v-for="(attr, index) in attributes"
            :key="'label-' + index"
            class="label-group"
            @mouseenter="hoverAttr = attr.key"
            @mouseleave="hoverAttr = null"
          >
            <!-- 连接线 -->
            <line 
              :x1="getLabelLineStartX(index)" 
              :y1="getLabelLineStartY(index)" 
              :x2="getLabelX(index)" 
              :y2="getLabelY(index)" 
              class="label-connector"
              :class="{ active: hoverAttr === attr.key }"
            />

            <!-- 属性图标背景容器 -->
            <foreignObject
              :x="getLabelX(index) - 15"
              :y="getLabelY(index) - 15"
              width="30"
              height="30"
            >
              <div class="label-icon-container" :class="[attr.key, { active: hoverAttr === attr.key }]">
                <span class="label-char">{{ getIconChar(attr.key) }}</span>
              </div>
            </foreignObject>
            
            <!-- 属性名称 (悬浮显示或一直显示) -->
            <text
              :x="getLabelX(index)"
              :y="getLabelY(index) + 26"
              class="label-text"
              :class="[attr.key, { active: hoverAttr === attr.key }]"
              text-anchor="middle"
            >
              {{ attr.name }}
            </text>
            
             <!-- 属性数值 -->
            <text
              :x="getLabelX(index)"
              :y="getLabelY(index) - 20"
              class="label-value"
              :class="[attr.key, { active: hoverAttr === attr.key }]"
              text-anchor="middle"
            >
              {{ props.modelValue[attr.key] || 0 }}
            </text>
          </g>
        </g>
      </svg>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useAppStore } from '../stores/appStore'
import {
  DLC_UI_LABEL_PATHS,
  getDlcUiLabel,
  getPlayerAttributeDisplayName,
  PLAYER_ATTRIBUTE_KEYS
} from '../utils/dlc-variable-design'

const store = useAppStore()

// 判断是否为深色模式（根据全局配置）
const isDark = computed(() => store.globalConfig.theme?.adventureTheme === 'dark')
const themeClass = computed(() => isDark.value ? 'dark-theme' : 'light-theme')

const props = defineProps({
  modelValue: {
    type: Object,
    required: true,
    default: () => ({
      '力量': 0,
      '敏捷': 0,
      '体质': 0,
      '智力': 0,
      '魅力': 0,
      '法力': 0
    })
  },
  maxValue: {
    type: Number,
    default: 100
  },
  size: {
    type: Number,
    default: 160
  },
  dlcVariableDesign: {
    type: [Object, Array],
    default: undefined
  }
})

const hoverAttr = ref(null)
const dlcVariableDesign = computed(() => (
  props.dlcVariableDesign !== undefined
    ? props.dlcVariableDesign
    : (store.config?.variableSystem?.dlcVariableDesign || null)
))
const radarTitle = computed(() => getDlcUiLabel(
  dlcVariableDesign.value,
  DLC_UI_LABEL_PATHS.ATTRIBUTE_RADAR,
  '能力图谱'
))

const attributeVisualConfig = {
  '力量': { color: '#ef4444', char: '力' },
  '敏捷': { color: '#22c55e', char: '敏' },
  '体质': { color: '#ec4899', char: '体' },
  '智力': { color: '#3b82f6', char: '智' },
  '魅力': { color: '#f97316', char: '魅' },
  '法力': { color: '#a855f7', char: '法' }
}

const attributes = computed(() => PLAYER_ATTRIBUTE_KEYS.map(key => {
  const displayName = getPlayerAttributeDisplayName(dlcVariableDesign.value, key, key)
  return {
    key,
    name: displayName,
    color: attributeVisualConfig[key]?.color || '#ffffff',
    char: displayName?.trim()?.charAt(0) || attributeVisualConfig[key]?.char || ''
  }
}))

function getIconChar(key) {
  const attr = attributes.value.find(item => item.key === key)
  return attr ? attr.char : ''
}

function getAttributeColor(key) {
  const attr = attributes.value.find(item => item.key === key)
  return attr ? attr.color : '#ffffff'
}

const gridLevels = 5
// 增加SVG尺寸以容纳外围标签和装饰
const padding = 50 
const svgSize = computed(() => props.size + padding * 2)
const center = computed(() => svgSize.value / 2)
const radius = computed(() => props.size * 0.45) // 稍微调大一点半径比例

function getAngle(index) {
  // 从顶部开始，顺时针方向
  return (index * 2 * Math.PI / 6) - Math.PI / 2
}

function getAxisEndX(index) {
  return center.value + radius.value * Math.cos(getAngle(index))
}

function getAxisEndY(index) {
  return center.value + radius.value * Math.sin(getAngle(index))
}

function getHexagonPoints(scale) {
  const points = []
  for (let i = 0; i < 6; i++) {
    const angle = getAngle(i)
    const x = center.value + radius.value * scale * Math.cos(angle)
    const y = center.value + radius.value * scale * Math.sin(angle)
    points.push(`${x},${y}`)
  }
  return points.join(' ')
}

function getTrianglePath(index) {
  // 生成装饰性三角形路径
  const r = radius.value + 10
  const points = []
  const offsetAngle = (index * Math.PI) / 3 // 旋转偏移
  
  for (let i = 0; i < 3; i++) {
    const angle = offsetAngle + (i * 2 * Math.PI / 3) - Math.PI / 2
    const x = center.value + r * Math.cos(angle)
    const y = center.value + r * Math.sin(angle)
    points.push(`${i === 0 ? 'M' : 'L'} ${x} ${y}`)
  }
  points.push('Z')
  return points.join(' ')
}

function getDataPoints() {
  const points = []
  for (let i = 0; i < 6; i++) {
    const attr = attributes.value[i]
    const value = props.modelValue[attr.key] || 0
    const scale = Math.max(0.05, Math.min(value / props.maxValue, 1)) // 保持最小显示以便能看到形状
    const angle = getAngle(i)
    const x = center.value + radius.value * scale * Math.cos(angle)
    const y = center.value + radius.value * scale * Math.sin(angle)
    points.push(`${x},${y}`)
  }
  return points.join(' ')
}

function getDataPointX(index) {
  const attr = attributes.value[index]
  const value = props.modelValue[attr.key] || 0
  const scale = Math.max(0.05, Math.min(value / props.maxValue, 1))
  return center.value + radius.value * scale * Math.cos(getAngle(index))
}

function getDataPointY(index) {
  const attr = attributes.value[index]
  const value = props.modelValue[attr.key] || 0
  const scale = Math.max(0.05, Math.min(value / props.maxValue, 1))
  return center.value + radius.value * scale * Math.sin(getAngle(index))
}

function getLabelX(index) {
  const labelRadius = radius.value + 28
  return center.value + labelRadius * Math.cos(getAngle(index))
}

function getLabelY(index) {
  const labelRadius = radius.value + 28
  return center.value + labelRadius * Math.sin(getAngle(index))
}

function getLabelLineStartX(index) {
  const startRadius = radius.value + 5
  return center.value + startRadius * Math.cos(getAngle(index))
}

function getLabelLineStartY(index) {
  const startRadius = radius.value + 5
  return center.value + startRadius * Math.sin(getAngle(index))
}
</script>

<style scoped>
/* 主题变量定义 */
.radar-container {
  /* 默认（亮色/羊皮纸）主题 */
  --radar-bg: transparent;
  --radar-axis: rgba(61, 52, 43, 0.2); /* 墨色-淡 */
  --radar-grid: rgba(61, 52, 43, 0.1);
  --radar-grid-strong: rgba(198, 166, 100, 0.6); /* 金色 */
  --radar-text: #3d342b; /* 墨色-深 */
  --radar-text-secondary: #5e5044; /* 墨色-中 */
  --radar-accent: #c6a664; /* 金色装饰 */
  --radar-label-bg: #f3e5ce; /* 背景色 */
  --radar-label-border: rgba(61, 52, 43, 0.3);
  --radar-magic-stroke: rgba(198, 166, 100, 0.3);
}

.radar-container.dark-theme {
  /* 深色主题 */
  --radar-axis: rgba(255, 255, 255, 0.1);
  --radar-grid: rgba(255, 255, 255, 0.05);
  --radar-grid-strong: rgba(212, 168, 83, 0.3);
  --radar-text: #dcd3c9;
  --radar-text-secondary: #a89f91;
  --radar-accent: #d4a853;
  --radar-label-bg: rgba(15, 15, 26, 0.8);
  --radar-label-border: rgba(255, 255, 255, 0.1);
  --radar-magic-stroke: rgba(212, 168, 83, 0.1);
}

.radar-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  position: relative;
}

/* 标题样式 */
.radar-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  width: 100%;
}

.title-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1;
}

.title-text {
  font-size: 14px;
  color: var(--radar-accent);
  letter-spacing: 4px;
  font-weight: 600;
  text-shadow: 0 0 10px rgba(212, 168, 83, 0.2);
}

.title-en {
  font-size: 8px;
  color: var(--radar-text-secondary);
  letter-spacing: 2px;
  margin-top: 2px;
  opacity: 0.8;
}

.header-deco {
  height: 1px;
  flex: 1;
  max-width: 40px;
  background: linear-gradient(90deg, transparent, var(--radar-accent));
  opacity: 0.6;
}

.header-deco.right {
  background: linear-gradient(90deg, var(--radar-accent), transparent);
}

/* SVG 内容 */
.radar-content {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
}

.radar-svg {
  overflow: visible;
}

/* 背景圆环 */
.radar-outer-ring {
  fill: none;
  stroke: var(--radar-grid-strong);
  stroke-width: 1;
  stroke-dasharray: 10, 5;
  opacity: 0.5;
}

.radar-outer-ring-inner {
  fill: none;
  stroke: var(--radar-magic-stroke);
  stroke-width: 4;
}

/* 魔法阵动画 */
.magic-circle {
  animation: rotate 60s linear infinite;
}

.magic-path {
  stroke: var(--radar-magic-stroke);
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 网格线 */
.grid-polygon {
  fill: none;
  stroke: var(--radar-grid);
  stroke-width: 1;
}

.grid-polygon.grid-outer {
  stroke: var(--radar-grid-strong);
  stroke-width: 1.5;
}

.axis-line {
  stroke: var(--radar-axis);
  stroke-width: 1;
  stroke-dasharray: 2, 2;
}

/* 数据区域 */
.data-area {
  transition: all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
  opacity: 0.8;
}

.data-border {
  fill: none;
  stroke: var(--radar-accent);
  stroke-width: 2;
  stroke-linejoin: round;
  transition: all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.connector-line {
  stroke-width: 1;
  opacity: 0.3;
  transition: all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

/* 数据点 */
.data-point {
  transition: all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
  cursor: pointer;
}

/* 标签样式 */
.label-connector {
  stroke: var(--radar-axis);
  stroke-width: 1;
  transition: all 0.3s ease;
}

.label-connector.active {
  stroke: var(--radar-accent);
}

.label-icon-container {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: var(--radar-label-bg);
  border: 1px solid var(--radar-label-border);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  box-shadow: 0 2px 5px rgba(0,0,0,0.1);
}

.label-icon-container.active {
  transform: scale(1.1);
  border-color: currentColor;
  box-shadow: 0 0 10px currentColor;
}

.label-char {
  font-size: 12px;
  font-weight: 700;
  color: var(--radar-text-secondary);
}

/* 保持属性颜色不变 */
.label-icon-container.力量 { color: #ef4444; }
.label-icon-container.敏捷 { color: #22c55e; }
.label-icon-container.体质 { color: #ec4899; }
.label-icon-container.智力 { color: #3b82f6; }
.label-icon-container.魅力 { color: #f97316; }
.label-icon-container.法力 { color: #a855f7; }

.label-icon-container.力量 .label-char { color: #ef4444; }
.label-icon-container.敏捷 .label-char { color: #22c55e; }
.label-icon-container.体质 .label-char { color: #ec4899; }
.label-icon-container.智力 .label-char { color: #3b82f6; }
.label-icon-container.魅力 .label-char { color: #f97316; }
.label-icon-container.法力 .label-char { color: #a855f7; }

.label-text {
  font-size: 10px;
  fill: var(--radar-text-secondary);
  font-weight: 600;
  transition: all 0.3s ease;
  pointer-events: none;
}

.label-text.active {
  fill: var(--radar-text);
  font-weight: 800;
  font-size: 11px;
}

.label-value {
  font-size: 10px;
  fill: var(--radar-text-secondary);
  font-weight: 400;
  transition: all 0.3s ease;
  pointer-events: none;
  opacity: 0;
}

.label-value.active {
  opacity: 1;
  fill: var(--radar-accent);
  font-weight: 700;
  transform: translateY(-2px);
}
</style>