<template>
  <div class="era-screen" ref="screenRef">
    <!-- 背景层 -->
    <div class="background-layer">
      <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
      <div class="bg-gradient"></div>
      <div class="bg-overlay"></div>
      <!-- 星尘粒子 -->
      <div class="particles">
        <div v-for="i in 30" :key="i" class="particle" :style="getParticleStyle(i)"></div>
      </div>
    </div>

    <!-- 标题区域 -->
    <div class="header-section">
      <h2 class="page-title">时代制定</h2>
      <div class="title-decoration"></div>
      <p class="page-subtitle">TIMELINE OF ERAS</p>
      
      <!-- 时代表选择器 -->
      <div class="era-pack-selector" @click="openPackManager">
        <i class="fas fa-hourglass-half"></i>
        <span class="pack-name">{{ currentEraPack?.name || '加载中...' }}</span>
        <span class="pack-count">({{ currentEras.length }}个时代)</span>
        <i class="fas fa-cog pack-settings"></i>
      </div>
    </div>

    <!-- 属性点显示 -->
    <div class="points-display">
      <div class="points-icon">
        <i class="fas fa-star"></i>
      </div>
      <div class="points-info">
        <span class="points-label">剩余属性点</span>
        <span class="points-value">{{ totalPoints }}</span>
      </div>
      <div class="era-hint">
        <i class="fas fa-info-circle"></i>
        <span>选择时代不消耗点数</span>
      </div>
    </div>

    <!-- 时间线容器 - 可拖动 -->
    <div 
      class="timeline-viewport"
      ref="viewportRef"
      @mousedown="startDrag"
      @mousemove="onDrag"
      @mouseup="endDrag"
      @mouseleave="endDrag"
      @touchstart="startDrag"
      @touchmove="onDrag"
      @touchend="endDrag"
      @wheel="onWheel"
    >
      <div 
        class="timeline-container"
        :style="{ transform: `translateX(${offsetX}px)` }"
        ref="timelineRef"
      >
        <!-- 时间线主轴 -->
        <div class="timeline-axis">
          <div class="axis-line"></div>
          <div class="axis-glow"></div>
        </div>

        <!-- 时代分支 - 动态生成 -->
        <div class="era-branches" :style="{ '--branch-count': eraTypeGroups.length }">
          <div
            v-for="(group, groupIndex) in eraTypeGroups"
            :key="group.type"
            class="era-branch dynamic-branch"
            :class="getBranchPositionClass(groupIndex)"
            :style="{
              '--branch-color': group.color,
              '--branch-index': groupIndex
            }"
          >
            <div class="branch-header">
              <div class="branch-icon" :style="{ background: `color-mix(in srgb, ${group.color} 20%, transparent)`, color: group.color }">
                <i :class="group.icon || 'fas fa-clock'"></i>
              </div>
              <span class="branch-label">{{ group.typeName }}</span>
              <span class="branch-sublabel">{{ group.typeEn || group.type.toUpperCase() }}</span>
            </div>
            <div class="branch-line" :style="{ background: `linear-gradient(90deg, transparent, color-mix(in srgb, ${group.color} 30%, transparent) 5%, color-mix(in srgb, ${group.color} 30%, transparent) 95%, transparent)` }"></div>
            <div class="branch-nodes">
              <div
                v-for="(era, index) in group.eras"
                :key="era.id"
                class="era-node"
                :class="{
                  'selected': selectedEra === era.id,
                  'hovered': hoveredEra === era.id
                }"
                :style="{ '--node-index': index, '--era-color': era.typeColor || group.color }"
                @click="selectEra(era, $event)"
                @mouseenter="hoverEra(era)"
                @mouseleave="unhoverEra"
              >
                <div class="node-connector" :style="{ background: `linear-gradient(180deg, ${era.typeColor || group.color}, transparent)` }"></div>
                <div class="node-point">
                  <div class="node-ring"></div>
                  <div class="node-core">
                    <i :class="era.icon"></i>
                  </div>
                </div>
                <div class="node-card">
                  <h4 class="node-name">{{ era.name }}</h4>
                  <span class="node-name-en">{{ era.nameEn }}</span>
                  <p class="node-brief">{{ era.brief }}</p>
                  <div class="node-traits">
                    <span
                      v-for="trait in (era.traits || []).slice(0, 2)"
                      :key="trait"
                      class="node-trait"
                      :style="{ color: era.typeColor || group.color, borderColor: `color-mix(in srgb, ${era.typeColor || group.color} 30%, transparent)` }"
                    >
                      {{ trait }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 时间刻度 -->
        <div class="timeline-scale">
          <div class="scale-mark" v-for="i in 5" :key="i" :style="{ left: `${i * 20}%` }">
            <div class="scale-line"></div>
          </div>
        </div>
      </div>

      <!-- 拖动提示 -->
      <div class="drag-hint" :class="{ 'hidden': isDragging || hasInteracted }">
        <i class="fas fa-arrows-alt-h"></i>
        <span>拖动浏览时间线</span>
      </div>

      <!-- 滚动指示器 -->
      <div class="scroll-indicators">
        <button 
          class="scroll-btn left" 
          @click="scrollLeft"
          :class="{ 'disabled': offsetX >= 0 }"
        >
          <i class="fas fa-chevron-left"></i>
        </button>
        <button 
          class="scroll-btn right" 
          @click="scrollRight"
          :class="{ 'disabled': offsetX <= minOffset }"
        >
          <i class="fas fa-chevron-right"></i>
        </button>
      </div>
    </div>

    <!-- 时代详情浮动窗口 -->
    <Teleport to="body">
      <Transition name="popup-window">
        <div
          v-if="showEraPopup && popupEraData"
          class="era-popup-overlay"
          @click.self="closeEraPopup"
        >
          <div
            class="era-popup-window"
            :style="popupStyle"
            ref="popupRef"
          >
            <!-- 窗口标题栏 -->
            <div
              class="popup-titlebar"
              @mousedown="startPopupDrag"
              :style="{ '--panel-color': popupEraData.typeColor || getDefaultTypeColor(popupEraData.type) }"
            >
              <div class="titlebar-left">
                <div class="titlebar-icon">
                  <i :class="popupEraData.icon"></i>
                </div>
                <div class="titlebar-title">
                  <span class="title-main">{{ popupEraData.name }}</span>
                  <span class="title-sub">{{ popupEraData.nameEn }}</span>
                </div>
              </div>
              <div class="titlebar-right">
                <div class="era-type-badge" :style="{ background: `color-mix(in srgb, ${popupEraData.typeColor || getDefaultTypeColor(popupEraData.type)} 20%, transparent)`, color: popupEraData.typeColor || getDefaultTypeColor(popupEraData.type), borderColor: `color-mix(in srgb, ${popupEraData.typeColor || getDefaultTypeColor(popupEraData.type)} 40%, transparent)` }">
                  {{ popupEraData.typeName }}
                </div>
                <button class="popup-close-btn" @click="closeEraPopup" @mouseenter="soundManager.playHover()">
                  <i class="fas fa-times"></i>
                </button>
              </div>
            </div>
            
            <!-- 窗口内容 -->
            <div class="popup-content" :style="{ '--panel-color': popupEraData.typeColor || getDefaultTypeColor(popupEraData.type) }">
              <!-- 装饰性背景 -->
              <div class="popup-bg-decor">
                <div class="decor-circle circle-1"></div>
                <div class="decor-circle circle-2"></div>
                <div class="decor-lines"></div>
              </div>
              
              <!-- 时代图标大展示 -->
              <div class="popup-era-icon">
                <div class="icon-ring">
                  <div class="icon-glow"></div>
                  <i :class="popupEraData.icon"></i>
                </div>
              </div>
              
              <!-- 描述区域 -->
              <div class="popup-description-section">
                <div class="section-header">
                  <i class="fas fa-scroll"></i>
                  <span>时代背景</span>
                </div>
                <p class="popup-description">{{ popupEraData.description }}</p>
              </div>
              
              <!-- 时代特征 -->
              <div class="popup-traits-section">
                <div class="section-header">
                  <i class="fas fa-tags"></i>
                  <span>时代特征</span>
                </div>
                <div class="popup-traits">
                  <span
                    v-for="(trait, index) in popupEraData.traits"
                    :key="trait"
                    class="popup-trait"
                    :style="{ animationDelay: `${index * 0.1}s` }"
                  >
                    <i class="fas fa-diamond trait-icon"></i>
                    {{ trait }}
                  </span>
                </div>
              </div>
              
              <!-- 时代效果 -->
              <div class="popup-effect-section">
                <div class="section-header">
                  <i class="fas fa-magic"></i>
                  <span>时代影响</span>
                </div>
                <div class="popup-effect">
                  <div class="effect-icon-wrap">
                    <i class="fas fa-bolt"></i>
                  </div>
                  <p class="effect-text">{{ popupEraData.effect }}</p>
                </div>
              </div>
            </div>
            
            <!-- 窗口底部操作区 -->
            <div class="popup-footer">
              <button class="popup-action-btn select-btn" @click="confirmSelectEra" @mouseenter="soundManager.playHover()">
                <i class="fas fa-check"></i>
                <span>选择此时代</span>
                <div class="btn-shine"></div>
              </button>
            </div>
            
            <!-- 窗口边框装饰 -->
            <div class="popup-border-decor">
              <div class="border-corner corner-tl"></div>
              <div class="border-corner corner-tr"></div>
              <div class="border-corner corner-bl"></div>
              <div class="border-corner corner-br"></div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- 底部操作栏 -->
    <div class="action-bar">
      <button class="action-btn back-btn" @click="handleBack" @mouseenter="soundManager.playHover()">
        <i class="fas fa-arrow-left"></i>
        <span>返回</span>
      </button>

      <button 
        class="action-btn next-btn" 
        :class="{ 'disabled': !selectedEra }"
        @click="handleNext"
        @mouseenter="selectedEra && soundManager.playHover()"
      >
        <span>下一步</span>
        <i class="fas fa-arrow-right"></i>
        <div class="btn-glow"></div>
      </button>
    </div>
    
    <!-- 时代表管理弹窗 -->
    <EraPackManager
      ref="packManagerRef"
      :visible="showPackManager"
      @close="showPackManager = false"
      @select="handlePackSelect"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import EraPackManager from './EraPackManager.vue'
import startBg from '../assets/start_bg.jpg'

const props = defineProps({
  totalPoints: {
    type: Number,
    required: true
  },
  characterData: {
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

// 使用初始值恢复之前的选择
const selectedEra = ref(props.initialData?.selectedEra || null)
const hoveredEra = ref(null)

// 弹窗相关状态
const showEraPopup = ref(false)
const popupEraData = ref(null)
const popupRef = ref(null)
const popupPosition = ref({ x: 0, y: 0 })
const isPopupDragging = ref(false)
const popupDragStart = ref({ x: 0, y: 0 })
const popupDragOffset = ref({ x: 0, y: 0 })

// 时代表管理
const showPackManager = ref(false)
const currentEraPack = ref(null)
const currentEras = ref([])
const packManagerRef = ref(null)

// 拖动相关状态
const viewportRef = ref(null)
const timelineRef = ref(null)
const screenRef = ref(null)
const offsetX = ref(0)
const isDragging = ref(false)
const startX = ref(0)
const startOffset = ref(0)
const hasInteracted = ref(false)
const minOffset = ref(-800)

// 物理效果状态
const velocity = ref(0)
const lastX = ref(0)
const lastTime = ref(0)
let animationFrameId = null

// 默认时代表数据（内嵌备用）
const defaultEras = [
  // 低魔期 (4个)
  {
    id: 'era_dark_age',
    name: '黑暗纪元',
    nameEn: 'DARK AGE',
    icon: 'fas fa-moon',
    type: 'low-magic',
    typeName: '低魔期',
    brief: '魔力枯竭，文明衰退',
    description: '这是一个魔力几乎完全枯竭的时代。古老的魔法阵不再运转，曾经繁荣的魔法文明只剩下断壁残垣。人们依靠原始的工具和技艺艰难求生，魔法成为了传说中的神话。',
    effect: '魔法使用极为困难，但物理技能和生存技能获得加成。魔法物品极其稀有且珍贵。',
    traits: ['魔力枯竭', '文明衰退', '生存艰难', '魔法稀有']
  },
  {
    id: 'era_iron_dawn',
    name: '铁血黎明',
    nameEn: 'IRON DAWN',
    icon: 'fas fa-hammer',
    type: 'low-magic',
    typeName: '低魔期',
    brief: '工业萌芽，钢铁时代',
    description: '魔力虽然稀薄，但人类凭借智慧开启了另一条道路。巨大的炼铁炉日夜不息，蒸汽机器开始取代人力。这是一个用钢铁和齿轮创造奇迹的时代。',
    effect: '工程和锻造技能大幅提升，可以制作精密的机械装置。魔法被蒸汽科技所取代。',
    traits: ['蒸汽动力', '机械文明', '工业革命', '科技萌芽']
  },
  {
    id: 'era_twilight',
    name: '薄暮时分',
    nameEn: 'TWILIGHT ERA',
    icon: 'fas fa-sun',
    type: 'low-magic',
    typeName: '低魔期',
    brief: '魔力衰退，旧日黄昏',
    description: '曾经辉煌的魔法文明正在缓慢消逝。魔力如同夕阳般渐渐暗淡，老一辈的法师们竭力维护着最后的魔法传承，但新生代中能够感知魔力的人越来越少。',
    effect: '魔法虽然衰弱但仍可使用，古老的魔法知识和遗迹中可能藏有强大的力量。',
    traits: ['文明转型', '魔法遗产', '传承断裂', '智慧延续']
  },
  {
    id: 'era_sealed',
    name: '封印之世',
    nameEn: 'SEALED WORLD',
    icon: 'fas fa-lock',
    type: 'low-magic',
    typeName: '低魔期',
    brief: '魔法禁止，秩序统治',
    description: '为了结束魔法带来的战乱，世界各国联合起来封印了所有魔力节点。魔法被视为禁忌，魔法师被猎杀。在铁与血的秩序下，人们过着没有魔法的平静生活。',
    effect: '公开使用魔法将招来猎杀，但暗中仍有魔法传承者。非魔法战斗技能获得显著提升。',
    traits: ['魔法禁令', '秩序社会', '地下传承', '世俗权力']
  },
  // 中魔期 (4个)
  {
    id: 'era_awakening',
    name: '觉醒之时',
    nameEn: 'AWAKENING',
    icon: 'fas fa-eye',
    type: 'mid-magic',
    typeName: '中魔期',
    brief: '魔力复苏，百家争鸣',
    description: '沉睡千年的魔力开始苏醒，越来越多的人觉醒了魔法天赋。各种魔法流派如雨后春笋般涌现，学院、公会、教团争相招募新人。这是一个充满机遇的时代。',
    effect: '学习魔法更加容易，各种魔法流派可供选择。但魔法力量整体处于较低水平。',
    traits: ['魔力复苏', '百家争鸣', '机遇遍地', '竞争激烈']
  },
  {
    id: 'era_balance',
    name: '均衡之世',
    nameEn: 'EQUILIBRIUM',
    icon: 'fas fa-balance-scale',
    type: 'mid-magic',
    typeName: '中魔期',
    brief: '魔武并重，和平共处',
    description: '魔法与武技达到了完美的平衡。剑士与法师相互尊重，魔法骑士成为时代的宠儿。战争虽然存在，但各国都遵守着不使用毁灭性魔法的协定。',
    effect: '魔法和物理战斗都可以正常发展，可以尝试魔武双修的道路。',
    traits: ['魔武平衡', '和平协定', '多元发展', '稳定秩序']
  },
  {
    id: 'era_exploration',
    name: '探索纪元',
    nameEn: 'EXPLORATION',
    icon: 'fas fa-compass',
    type: 'mid-magic',
    typeName: '中魔期',
    brief: '大航海时代，魔法引航',
    description: '凭借魔法指南针和风元素魔法，冒险家们开始探索未知的海域和大陆。新发现的魔法材料和古老遗迹吸引着无数人踏上征途。这是冒险者的黄金时代。',
    effect: '探索和发现技能获得加成，可能发现稀有的魔法材料和遗迹。',
    traits: ['航海探险', '遗迹发现', '冒险精神', '未知世界']
  },
  {
    id: 'era_commerce',
    name: '商贸盛世',
    nameEn: 'GOLDEN TRADE',
    icon: 'fas fa-coins',
    type: 'mid-magic',
    typeName: '中魔期',
    brief: '魔法商业，繁荣发展',
    description: '魔法与商业完美结合，传送阵连接各大城市，魔法物品成为日常商品。商会的影响力甚至超过了部分国家。金币在这个时代拥有至高的力量。',
    effect: '商业和交易技能获得加成，更容易获得金钱和魔法物品，但一切都需要代价。',
    traits: ['商贸繁荣', '魔法商品', '财富至上', '商会势力']
  },
  // 高魔期 (4个)
  {
    id: 'era_glory',
    name: '荣光时代',
    nameEn: 'GLORY AGE',
    icon: 'fas fa-crown',
    type: 'high-magic',
    typeName: '高魔期',
    brief: '魔法鼎盛，文明巅峰',
    description: '这是魔法文明的黄金时代。浮空城点缀天际，魔法塔遍布大陆。高阶法师们能够呼风唤雨、移山填海。每个人都或多或少拥有魔法天赋。',
    effect: '魔法学习速度大幅提升，可以接触到高阶魔法。但竞争也异常激烈。',
    traits: ['魔法鼎盛', '文明巅峰', '人人魔法', '激烈竞争']
  },
  {
    id: 'era_divine',
    name: '神圣纪元',
    nameEn: 'DIVINE ERA',
    icon: 'fas fa-church',
    type: 'high-magic',
    typeName: '高魔期',
    brief: '神降世间，信仰为力',
    description: '众神在这个时代频繁显现神迹，神殿遍布各地。信仰的力量可以转化为神圣魔法，虔诚的信徒能够获得神明的祝福。神官和圣骑士是这个时代的主角。',
    effect: '神圣魔法和信仰之力极为强大，选择信仰可以获得神明的庇护和力量。',
    traits: ['神迹显现', '信仰为力', '神殿遍布', '圣光普照']
  },
  {
    id: 'era_chaos',
    name: '混沌时代',
    nameEn: 'CHAOS ERA',
    icon: 'fas fa-fire-alt',
    type: 'high-magic',
    typeName: '高魔期',
    brief: '魔力失控，群雄逐鹿',
    description: '过于充沛的魔力开始失控，魔潮频繁爆发，魔兽泛滥成灾。各大势力为了争夺魔力资源大打出手，强者为尊的法则在这个时代体现得淋漓尽致。',
    effect: '可以快速获得强大力量，但危险无处不在。战斗技能和生存能力至关重要。',
    traits: ['魔力失控', '群雄逐鹿', '危机四伏', '强者为尊']
  },
  {
    id: 'era_apocalypse',
    name: '末世黄昏',
    nameEn: 'APOCALYPSE',
    icon: 'fas fa-meteor',
    type: 'high-magic',
    typeName: '高魔期',
    brief: '毁灭将至，最后辉煌',
    description: '预言中的末日即将降临，外位面的入侵者已经撕开了世界的裂缝。英雄们正在进行最后的抵抗，每个人都可能成为拯救世界的关键。这是最好的时代，也是最坏的时代。',
    effect: '可以获得极其强大的力量和史诗级任务，但生存的难度也是最高的。',
    traits: ['末日预言', '英雄时代', '最终决战', '命运抉择']
  }
]

// 动态分组时代 - 根据时期类型自动分组
const eraTypeGroups = computed(() => {
  const groups = {}
  
  // 收集所有唯一的时期类型
  currentEras.value.forEach(era => {
    const type = era.type || 'unknown'
    if (!groups[type]) {
      groups[type] = {
        type: type,
        typeName: era.typeName || type,
        typeEn: getTypeEnglishName(type),
        color: era.typeColor || getDefaultTypeColor(type),
        icon: getTypeIcon(type),
        eras: []
      }
    }
    groups[type].eras.push(era)
  })
  
  // 转换为数组并按类型排序
  return Object.values(groups).sort((a, b) => {
    // 按照时期类型顺序排序（可自定义）
    const order = { 'low-magic': 1, 'mid-magic': 2, 'high-magic': 3 }
    const orderA = order[a.type] || 99
    const orderB = order[b.type] || 99
    return orderA - orderB
  })
})

// 获取时期类型的英文名称
function getTypeEnglishName(type) {
  const names = {
    'low-magic': 'LOW MAGIC ERA',
    'mid-magic': 'MID MAGIC ERA',
    'high-magic': 'HIGH MAGIC ERA'
  }
  return names[type] || type.toUpperCase().replace(/-/g, ' ')
}

// 获取时期类型的默认颜色
function getDefaultTypeColor(type) {
  const colors = {
    'low-magic': '#6b9bd1',
    'mid-magic': '#7dd87d',
    'high-magic': '#e07be0'
  }
  return colors[type] || '#d4a853'
}

// 获取时期类型的默认图标
function getTypeIcon(type) {
  const icons = {
    'low-magic': 'fas fa-snowflake',
    'mid-magic': 'fas fa-balance-scale',
    'high-magic': 'fas fa-fire-alt'
  }
  return icons[type] || 'fas fa-clock'
}

// 获取分支位置类名
function getBranchPositionClass(index) {
  const total = eraTypeGroups.value.length
  if (total === 1) return 'branch-center'
  if (total === 2) {
    return index === 0 ? 'branch-top' : 'branch-bottom'
  }
  if (total === 3) {
    if (index === 0) return 'branch-top'
    if (index === 1) return 'branch-center'
    return 'branch-bottom'
  }
  // 更多分支时均匀分布
  return `branch-position-${index}`
}

// 保留向后兼容的计算属性
const lowMagicEras = computed(() => currentEras.value.filter(e => e.type === 'low-magic'))
const midMagicEras = computed(() => currentEras.value.filter(e => e.type === 'mid-magic'))
const highMagicEras = computed(() => currentEras.value.filter(e => e.type === 'high-magic'))

// 获取选中的时代数据
const selectedEraData = computed(() => {
  return currentEras.value.find(e => e.id === selectedEra.value)
})

// 弹窗样式计算 - 响应式居中显示
const popupStyle = computed(() => {
  const isMobile = window.innerWidth <= 480
  
  if (isMobile) {
    // 移动端：使用固定定位，不使用transform居中
    return {
      left: '10px',
      right: '10px',
      top: '50%',
      transform: 'translateY(-50%)',
      width: 'calc(100vw - 20px)',
      maxHeight: '90vh'
    }
  }
  
  // 桌面端：使用transform居中
  return {
    left: '50%',
    top: '50%',
    transform: 'translate(-50%, -50%)'
  }
})

// 加载时代表
async function loadEraPack() {
  try {
    // 获取当前选中的时代表ID
    let packId = await store.getCurrentEraPackId()
    if (!packId) {
      packId = 'default_era_pack'
    }
    
    // 获取时代表
    let pack = await store.getEraPack(packId)
    
    if (!pack) {
      // 如果没有找到，使用默认时代表
      pack = {
        id: 'default_era_pack',
        name: '异界转生录时代表',
        description: '默认时代表',
        isDefault: true,
        eras: defaultEras
      }
    }
    
    currentEraPack.value = pack
    currentEras.value = pack.eras || defaultEras
    
    // 如果之前选择的时代不在当前时代表中，清空选择
    if (selectedEra.value && !currentEras.value.find(e => e.id === selectedEra.value)) {
      selectedEra.value = null
    }
  } catch (e) {
    console.error('加载时代表失败:', e)
    // 使用默认时代数据
    currentEraPack.value = {
      id: 'default_era_pack',
      name: '异界转生录时代表',
      isDefault: true,
      eras: defaultEras
    }
    currentEras.value = defaultEras
  }
}

function openPackManager() {
  soundManager.playClick()
  showPackManager.value = true
}

async function openPackManagerForAgent() {
  showPackManager.value = true
  await nextTick()
  return '已打开时代选择页的时代表管理弹窗。'
}

function handlePackSelect(pack) {
  if (pack) {
    currentEraPack.value = pack
    currentEras.value = pack.eras || []
    // 清空之前的选择
    selectedEra.value = null
    // 重新计算最小偏移量
    setTimeout(calculateMinOffset, 100)
  }
}

// 粒子样式
function getParticleStyle(i) {
  const size = 2 + Math.random() * 3
  return {
    width: `${size}px`,
    height: `${size}px`,
    left: `${Math.random() * 100}%`,
    top: `${Math.random() * 100}%`,
    animationDelay: `${Math.random() * 5}s`,
    animationDuration: `${3 + Math.random() * 4}s`
  }
}

// 拖动处理
function startDrag(e) {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
    animationFrameId = null
  }
  isDragging.value = true
  hasInteracted.value = true
  const clientX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX
  startX.value = clientX
  startOffset.value = offsetX.value
  
  lastX.value = clientX
  lastTime.value = performance.now()
  velocity.value = 0
}

function onDrag(e) {
  if (!isDragging.value) return
  e.preventDefault()
  const clientX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX
  const currentTime = performance.now()
  
  // 计算速度
  const dt = currentTime - lastTime.value
  if (dt > 0) {
    // 平滑速度，避免突变
    const currentVelocity = (clientX - lastX.value) / dt
    velocity.value = velocity.value * 0.4 + currentVelocity * 0.6
  }
  
  lastX.value = clientX
  lastTime.value = currentTime

  const diff = clientX - startX.value
  let newOffset = startOffset.value + diff
  
  // 增加阻尼效果：如果在边界外，拖动变得困难
  if (newOffset > 0) {
    newOffset = newOffset * 0.3
  } else if (newOffset < minOffset.value) {
    const overflow = newOffset - minOffset.value
    newOffset = minOffset.value + overflow * 0.3
  }
  
  offsetX.value = newOffset
}

function endDrag() {
  if (!isDragging.value) return
  isDragging.value = false
  
  // 开始惯性滚动
  startInertia()
}

function startInertia() {
  const friction = 0.95 // 摩擦力
  const bounceFriction = 0.8 // 边界反弹阻尼
  const springStiffness = 0.05 // 边界回弹刚度
  
  function animate() {
    let currentOffset = offsetX.value
    let currentVelocity = velocity.value * 16 // 转换为每帧的位移估计
    
    // 边界回弹物理
    if (currentOffset > 0) {
      const springForce = -currentOffset * springStiffness
      currentVelocity += springForce
      currentVelocity *= bounceFriction
    } else if (currentOffset < minOffset.value) {
      const springForce = (minOffset.value - currentOffset) * springStiffness
      currentVelocity += springForce
      currentVelocity *= bounceFriction
    } else {
      // 正常摩擦力
      currentVelocity *= friction
    }
    
    // 更新速度
    velocity.value = currentVelocity / 16
    
    // 更新位置
    currentOffset += currentVelocity
    offsetX.value = currentOffset
    
    // 停止条件
    if (Math.abs(currentVelocity) > 0.1 || currentOffset > 0 || currentOffset < minOffset.value) {
      // 如果还在越界状态但速度极小，平滑归位
      if (Math.abs(currentVelocity) < 0.1) {
        if (currentOffset > 0) {
           offsetX.value -= currentOffset * 0.1
           if (offsetX.value < 0.5) offsetX.value = 0
        } else if (currentOffset < minOffset.value) {
           offsetX.value += (minOffset.value - currentOffset) * 0.1
           if (offsetX.value > minOffset.value - 0.5) offsetX.value = minOffset.value
        }
      }
      animationFrameId = requestAnimationFrame(animate)
    } else {
      // 完美停下
      if (currentOffset > 0) offsetX.value = 0
      else if (currentOffset < minOffset.value) offsetX.value = minOffset.value
      velocity.value = 0
    }
  }
  
  animationFrameId = requestAnimationFrame(animate)
}

function onWheel(e) {
  e.preventDefault()
  hasInteracted.value = true
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
    animationFrameId = null
  }
  let newOffset = offsetX.value - e.deltaY
  newOffset = Math.min(0, Math.max(minOffset.value, newOffset))
  offsetX.value = newOffset
}

function scrollLeft() {
  soundManager.playClick()
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
    animationFrameId = null
  }
  offsetX.value = Math.min(0, offsetX.value + 300)
}

function scrollRight() {
  soundManager.playClick()
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
    animationFrameId = null
  }
  offsetX.value = Math.max(minOffset.value, offsetX.value - 300)
}

// 时代选择 - 打开弹窗
function selectEra(era, event) {
  soundManager.playClick()
  
  // 直接使用屏幕居中定位，确保弹窗始终完全可见
  const windowWidth = window.innerWidth
  const windowHeight = window.innerHeight
  const popupWidth = Math.min(440, windowWidth - 40) // 最大宽度440，但要留出边距
  const popupMaxHeight = windowHeight * 0.85 // 最大高度85%屏幕高度
  
  // 居中定位
  const x = (windowWidth - popupWidth) / 2
  const y = Math.max(20, (windowHeight - popupMaxHeight) / 2)
  
  popupPosition.value = { x, y }
  popupEraData.value = era
  showEraPopup.value = true
}

// 关闭弹窗
function closeEraPopup() {
  soundManager.playClose()
  showEraPopup.value = false
  popupEraData.value = null
}

// 确认选择时代
function confirmSelectEra() {
  if (popupEraData.value) {
    soundManager.playConfirm()
    selectedEra.value = popupEraData.value.id
    showEraPopup.value = false
    popupEraData.value = null
  }
}

// 弹窗拖动
function startPopupDrag(e) {
  if (e.target.closest('.popup-close-btn')) return
  
  isPopupDragging.value = true
  popupDragStart.value = {
    x: e.clientX - popupPosition.value.x,
    y: e.clientY - popupPosition.value.y
  }
  
  document.addEventListener('mousemove', onPopupDrag)
  document.addEventListener('mouseup', endPopupDrag)
}

function onPopupDrag(e) {
  if (!isPopupDragging.value) return
  
  const windowWidth = window.innerWidth
  const windowHeight = window.innerHeight
  const popupWidth = Math.min(440, windowWidth - 40)
  const margin = 10
  
  let x = e.clientX - popupDragStart.value.x
  let y = e.clientY - popupDragStart.value.y
  
  // 边界限制 - 只限制不超出屏幕，不限制具体高度
  if (x < margin) x = margin
  if (x + popupWidth > windowWidth - margin) x = windowWidth - popupWidth - margin
  if (y < margin) y = margin
  // 底部只要标题栏可见即可拖动
  const maxY = windowHeight - 60
  if (y > maxY) y = maxY
  
  popupPosition.value = { x, y }
}

function endPopupDrag() {
  isPopupDragging.value = false
  document.removeEventListener('mousemove', onPopupDrag)
  document.removeEventListener('mouseup', endPopupDrag)
}

function hoverEra(era) {
  soundManager.playHover()
  hoveredEra.value = era.id
}

function unhoverEra() {
  hoveredEra.value = null
}

function handleBack() {
  soundManager.playClick()
  emit('back', {
    selectedEra: selectedEra.value
  })
}

function handleNext() {
  if (selectedEra.value) {
    soundManager.playConfirm()
    const era = currentEras.value.find(e => e.id === selectedEra.value)
    emit('next', {
      era: era,
      eraPackId: currentEraPack.value?.id,
      eraPackName: currentEraPack.value?.name,
      remainingPoints: props.totalPoints
    })
  }
}

function getAgentState() {
  const eras = currentEras.value.map(era => ({
    id: era.id,
    name: era.name,
    nameEn: era.nameEn,
    type: era.type,
    typeName: era.typeName
  }))
  const packManagerState = packManagerRef.value?.getAgentState?.() || null

  let activePanelId = 'create.era'
  let activePanelLabel = '时代选择'
  let groups = [
    {
      label: '可选时代',
      items: eras.map((era) => ({
        id: era.id,
        name: era.name || era.nameEn || '未命名时代',
        description: era.typeName || era.type || ''
      }))
    }
  ]

  if (showPackManager.value) {
    activePanelId = 'create.era.pack_manager'
    activePanelLabel = '时代选择-时代表管理'
    groups = Array.isArray(packManagerState?.groups) && packManagerState.groups.length > 0
      ? packManagerState.groups
      : groups
  }

  return {
    activePanelId,
    activePanelLabel,
    selectedEra: selectedEra.value,
    currentEraPackId: currentEraPack.value?.id || null,
    currentEraPackName: currentEraPack.value?.name || '',
    eras,
    packManagerState,
    groups
  }
}

function findEraForAgent(identifier) {
  const text = String(identifier ?? '').trim().toLowerCase()
  if (!text) return null

  return currentEras.value.find(era => (
    String(era.id || '').trim().toLowerCase() === text ||
    String(era.name || '').trim().toLowerCase() === text ||
    String(era.nameEn || '').trim().toLowerCase() === text
  )) || null
}

function selectEraForAgent(identifier) {
  const target = typeof identifier === 'object' && identifier
    ? identifier
    : findEraForAgent(identifier)

  if (!target) {
    return { success: false, message: '未找到对应的时代。', state: getAgentState() }
  }

  selectedEra.value = target.id
  popupEraData.value = null
  showEraPopup.value = false

  return { success: true, era: target, state: getAgentState() }
}

function submitForAgent() {
  if (!selectedEra.value) {
    return { success: false, message: '尚未选择时代。', state: getAgentState() }
  }

  handleNext()
  return { success: true, state: getAgentState() }
}

defineExpose({
  getAgentState,
  openPackManagerForAgent,
  selectEraForAgent,
  submitForAgent
})

// 计算最小偏移量
function calculateMinOffset() {
  if (timelineRef.value && viewportRef.value) {
    const timelineWidth = timelineRef.value.scrollWidth
    const viewportWidth = viewportRef.value.clientWidth
    minOffset.value = Math.min(0, viewportWidth - timelineWidth - 100)
  }
}

onMounted(async () => {
  await loadEraPack()
  calculateMinOffset()
  window.addEventListener('resize', calculateMinOffset)
})

onUnmounted(() => {
  window.removeEventListener('resize', calculateMinOffset)
})
</script>

<style scoped>
.era-screen {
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
  
  /* 时代类型颜色 */
  --low-magic-color: #6b9bd1;
  --low-magic-bg: rgba(107, 155, 209, 0.15);
  --low-magic-glow: rgba(107, 155, 209, 0.4);
  --mid-magic-color: #7dd87d;
  --mid-magic-bg: rgba(125, 216, 125, 0.15);
  --mid-magic-glow: rgba(125, 216, 125, 0.4);
  --high-magic-color: #e07be0;
  --high-magic-bg: rgba(224, 123, 224, 0.15);
  --high-magic-glow: rgba(224, 123, 224, 0.4);
  
  position: fixed;
  inset: 0;
  background: var(--bg-dark);
  display: flex;
  flex-direction: column;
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
  filter: blur(6px);
  transform: scale(1.1);
  opacity: 0.6;
}

.bg-gradient {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, transparent 0%, var(--bg-dark) 100%);
}

.bg-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 15, 26, 0.8);
}

/* 粒子效果 */
.particles {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.particle {
  position: absolute;
  background: var(--gold-primary);
  border-radius: 50%;
  opacity: 0;
  animation: particleFloat 5s ease-in-out infinite;
}

@keyframes particleFloat {
  0%, 100% {
    opacity: 0;
    transform: translateY(0) scale(0);
  }
  50% {
    opacity: 0.6;
    transform: translateY(-30px) scale(1);
  }
}

/* 标题区域 */
.header-section {
  position: relative;
  z-index: 10;
  text-align: center;
  padding: 30px 20px 15px;
}

.page-title {
  font-size: 32px;
  color: var(--text-primary);
  margin: 0 0 12px;
  letter-spacing: 6px;
  font-weight: 300;
  text-shadow: 0 2px 20px rgba(0,0,0,0.5);
}

.title-decoration {
  width: 80px;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--gold-primary), transparent);
  margin: 0 auto 10px;
  box-shadow: 0 0 15px var(--gold-glow);
}

.page-subtitle {
  font-size: 11px;
  color: var(--text-dim);
  letter-spacing: 4px;
  margin: 0;
}

/* 时代表选择器 */
.era-pack-selector {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
  padding: 10px 20px;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 25px;
  cursor: pointer;
  transition: all 0.3s ease;
  backdrop-filter: blur(10px);
}

.era-pack-selector:hover {
  border-color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1);
  box-shadow: 0 0 20px rgba(212, 168, 83, 0.2);
}

.era-pack-selector i:first-child {
  color: var(--gold-primary);
  font-size: 16px;
}

.era-pack-selector .pack-name {
  color: var(--gold-light);
  font-size: 14px;
  font-weight: 500;
}

.era-pack-selector .pack-count {
  color: var(--text-dim);
  font-size: 12px;
}

.era-pack-selector .pack-settings {
  color: var(--text-dim);
  font-size: 14px;
  margin-left: 4px;
  transition: all 0.3s ease;
}

.era-pack-selector:hover .pack-settings {
  color: var(--gold-primary);
  transform: rotate(90deg);
}

/* 属性点显示 */
.points-display {
  position: relative;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 10px 24px;
  margin: 0 auto 20px;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 30px;
  backdrop-filter: blur(10px);
}

.points-icon {
  color: var(--gold-primary);
  font-size: 16px;
}

.points-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.points-label {
  font-size: 12px;
  color: var(--text-dim);
}

.points-value {
  font-size: 20px;
  font-weight: 700;
  color: var(--gold-light);
}

.era-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: 12px;
  padding-left: 12px;
  border-left: 1px solid var(--glass-border);
  font-size: 11px;
  color: var(--mid-magic-color);
}

/* 时间线视口 */
.timeline-viewport {
  position: relative;
  z-index: 10;
  flex: 1;
  overflow: hidden;
  cursor: grab;
  user-select: none;
}

.timeline-viewport:active {
  cursor: grabbing;
}

.timeline-container {
  position: relative;
  height: 100%;
  min-width: 1600px;
  padding: 20px 100px;
  transition: transform 0.1s ease-out;
}

/* 时间线主轴 */
.timeline-axis {
  position: absolute;
  left: 50px;
  right: 50px;
  top: 50%;
  transform: translateY(-50%);
  height: 4px;
}

.axis-line {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, 
    transparent,
    var(--gold-dark) 10%,
    var(--gold-primary) 50%,
    var(--gold-dark) 90%,
    transparent
  );
  border-radius: 2px;
}

.axis-glow {
  position: absolute;
  inset: -4px;
  background: linear-gradient(90deg, 
    transparent,
    var(--gold-glow) 10%,
    var(--gold-glow) 90%,
    transparent
  );
  filter: blur(8px);
  opacity: 0.5;
}

/* 时代分支 */
.era-branches {
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 30px 0;
}

.era-branch {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  --branch-color: #d4a853;
}

/* 动态分支定位 */
.dynamic-branch.branch-top {
  justify-content: flex-start;
}

.dynamic-branch.branch-center {
  justify-content: center;
}

.dynamic-branch.branch-bottom {
  justify-content: flex-end;
}

/* 保留向后兼容 */
.low-magic-branch {
  justify-content: flex-start;
  --branch-color: #6b9bd1;
}

.mid-magic-branch {
  justify-content: center;
  --branch-color: #7dd87d;
}

.high-magic-branch {
  justify-content: flex-end;
  --branch-color: #e07be0;
}

/* 分支头部 */
.branch-header {
  position: absolute;
  left: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 16px;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 20px;
  backdrop-filter: blur(10px);
}

.low-magic-branch .branch-header {
  top: 0;
}

.mid-magic-branch .branch-header {
  top: 50%;
  transform: translateY(-50%);
}

.high-magic-branch .branch-header {
  bottom: 0;
}

.branch-icon {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-size: 14px;
}

/* 动态分支图标样式通过内联style设置 */

.branch-label {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.branch-sublabel {
  font-size: 9px;
  color: var(--text-dim);
  letter-spacing: 1px;
}

/* 分支线 */
.branch-line {
  position: absolute;
  left: 150px;
  right: 50px;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--glass-border) 5%, var(--glass-border) 95%, transparent);
}

/* 动态分支线位置 */
.dynamic-branch.branch-top .branch-line {
  top: 20px;
}

.dynamic-branch.branch-center .branch-line {
  top: 50%;
  transform: translateY(-50%);
}

.dynamic-branch.branch-bottom .branch-line {
  bottom: 20px;
}

/* 分支节点 */
.branch-nodes {
  position: absolute;
  left: 200px;
  right: 50px;
  display: flex;
  gap: 40px;
}

/* 动态分支节点位置 */
.dynamic-branch.branch-top .branch-nodes {
  top: -10px;
}

.dynamic-branch.branch-center .branch-nodes {
  top: 50%;
  transform: translateY(-50%);
}

.dynamic-branch.branch-bottom .branch-nodes {
  bottom: -10px;
}

/* 时代节点 */
.era-node {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease;
}

.era-node:active {
  transform: scale(0.9);
  transition: transform 0.1s ease;
}

.era-node:hover {
  transform: translateY(-5px);
}

.low-magic-branch .era-node {
  flex-direction: column;
}

.high-magic-branch .era-node {
  flex-direction: column-reverse;
}

/* 节点连接线 */
.node-connector {
  width: 2px;
  height: 30px;
  background: var(--glass-border);
  transition: all 0.3s ease;
}

/* 动态分支连接线 - 样式通过内联style设置 */
.dynamic-branch.branch-center .node-connector {
  display: none;
}

.era-node:hover .node-connector,
.era-node.selected .node-connector {
  height: 40px;
}

/* 节点点 */
.node-point {
  position: relative;
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.node-ring {
  position: absolute;
  inset: 0;
  border: 2px solid var(--glass-border);
  border-radius: 50%;
  transition: all 0.3s ease;
}

/* 动态分支节点环样式 */
.dynamic-branch .era-node:hover .node-ring,
.dynamic-branch .era-node.selected .node-ring {
  border-color: var(--era-color, var(--branch-color));
  box-shadow: 0 0 20px color-mix(in srgb, var(--era-color, var(--branch-color)) 40%, transparent);
}

.node-core {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--glass-bg);
  border-radius: 50%;
  font-size: 16px;
  color: var(--text-secondary);
  transition: all 0.3s ease;
}

/* 动态分支节点核心样式 */
.dynamic-branch .era-node:hover .node-core,
.dynamic-branch .era-node.selected .node-core {
  background: color-mix(in srgb, var(--era-color, var(--branch-color)) 15%, transparent);
  color: var(--era-color, var(--branch-color));
}

.era-node.selected .node-point {
  transform: scale(1.15);
}

/* 节点卡片 */
.node-card {
  position: absolute;
  width: 160px;
  padding: 12px;
  background: rgba(20, 20, 35, 0.95);
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  backdrop-filter: blur(10px);
  opacity: 0;
  transform: translateY(10px);
  pointer-events: none;
  transition: all 0.3s ease;
  z-index: 100;
}

/* 动态分支卡片位置 */
.dynamic-branch.branch-top .node-card,
.dynamic-branch.branch-center .node-card {
  top: 100%;
  margin-top: 10px;
}

.dynamic-branch.branch-bottom .node-card {
  bottom: 100%;
  margin-bottom: 10px;
  transform: translateY(-10px);
}

.era-node:hover .node-card {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
}

/* 动态分支卡片悬停样式 */
.dynamic-branch .era-node:hover .node-card {
  border-color: color-mix(in srgb, var(--era-color, var(--branch-color)) 40%, transparent);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5), 0 0 20px color-mix(in srgb, var(--era-color, var(--branch-color)) 40%, transparent);
}

.dynamic-branch.branch-bottom .era-node:hover .node-card {
  box-shadow: 0 -10px 40px rgba(0, 0, 0, 0.5), 0 0 20px color-mix(in srgb, var(--era-color, var(--branch-color)) 40%, transparent);
}

.node-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 2px;
}

.node-name-en {
  font-size: 8px;
  color: var(--text-dim);
  letter-spacing: 1px;
}

.node-brief {
  font-size: 11px;
  color: var(--text-secondary);
  margin: 8px 0;
  line-height: 1.4;
}

.node-traits {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.node-trait {
  font-size: 9px;
  padding: 2px 6px;
  border-radius: 8px;
  background: var(--glass-bg);
  color: var(--text-dim);
  border: 1px solid var(--glass-border);
}

/* 动态分支节点特性样式 - 通过内联style设置 */

/* 时间刻度 */
.timeline-scale {
  position: absolute;
  left: 100px;
  right: 100px;
  top: 50%;
  height: 20px;
  transform: translateY(-50%);
  pointer-events: none;
}

.scale-mark {
  position: absolute;
  transform: translateX(-50%);
}

.scale-line {
  width: 1px;
  height: 10px;
  background: var(--glass-border);
}

/* 拖动提示 */
.drag-hint {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 20px;
  font-size: 12px;
  color: var(--text-dim);
  animation: hintPulse 2s ease-in-out infinite;
  transition: opacity 0.3s ease;
}

.drag-hint.hidden {
  opacity: 0;
  pointer-events: none;
}

@keyframes hintPulse {
  0%, 100% { opacity: 0.6; }
  50% { opacity: 1; }
}

/* 滚动指示器 */
.scroll-indicators {
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  transform: translateY(-50%);
  display: flex;
  justify-content: space-between;
  padding: 0 10px;
  pointer-events: none;
}

.scroll-btn {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid var(--glass-border);
  border-radius: 50%;
  color: var(--text-secondary);
  font-size: 14px;
  cursor: pointer;
  pointer-events: auto;
  transition: all 0.3s ease;
}

.scroll-btn:hover:not(.disabled) {
  background: var(--glass-bg);
  border-color: var(--gold-primary);
  color: var(--gold-primary);
}

.scroll-btn.disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

/* ==================== 时代详情浮动窗口 ==================== */
.era-popup-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
}

.era-popup-window {
  position: fixed;
  width: min(440px, calc(100vw - 40px));
  max-height: min(600px, calc(100vh - 40px));
  background: linear-gradient(180deg, #2a2438 0%, #1e1a2d 100%);
  border-radius: 16px;
  box-shadow:
    0 25px 80px rgba(0, 0, 0, 0.7),
    0 10px 30px rgba(0, 0, 0, 0.5),
    0 0 60px rgba(212, 168, 83, 0.15),
    inset 0 1px 0 rgba(255, 255, 255, 0.15);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  border: 1px solid rgba(212, 168, 83, 0.3);
}

/* 窗口标题栏 */
.popup-titlebar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 18px;
  background: linear-gradient(180deg, #3a3248 0%, #2a2438 100%);
  border-bottom: 1px solid rgba(212, 168, 83, 0.25);
  cursor: grab;
  user-select: none;
}

.popup-titlebar:active {
  cursor: grabbing;
}

.titlebar-left {
  display: flex;
  align-items: center;
  gap: 14px;
}

.titlebar-icon {
  width: 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  font-size: 18px;
  background: color-mix(in srgb, var(--panel-color, #d4a853) 25%, #2a2438);
  color: var(--panel-color, #d4a853);
  box-shadow:
    0 0 20px color-mix(in srgb, var(--panel-color, #d4a853) 40%, transparent),
    inset 0 0 10px color-mix(in srgb, var(--panel-color, #d4a853) 20%, transparent);
  border: 1px solid color-mix(in srgb, var(--panel-color, #d4a853) 40%, transparent);
}

.titlebar-title {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.title-main {
  font-size: 18px;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 1px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

.title-sub {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.5);
  letter-spacing: 2px;
  font-weight: 500;
}

.titlebar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.era-type-badge {
  padding: 6px 14px;
  border-radius: 14px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.5px;
  border: 1px solid;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
}

.popup-close-btn {
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.popup-close-btn:hover {
  background: rgba(239, 68, 68, 0.25);
  border-color: rgba(239, 68, 68, 0.5);
  color: #ff6b6b;
  transform: scale(1.08);
}

/* 窗口内容区 */
.popup-content {
  position: relative;
  flex: 1;
  padding: 24px;
  overflow-y: auto;
  overflow-x: hidden;
  background: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.1) 100%);
}

.popup-content::-webkit-scrollbar {
  width: 5px;
}

.popup-content::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.03);
  border-radius: 3px;
}

.popup-content::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.4);
  border-radius: 3px;
}

.popup-content::-webkit-scrollbar-thumb:hover {
  background: rgba(212, 168, 83, 0.6);
}

/* 装饰性背景 */
.popup-bg-decor {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.decor-circle {
  position: absolute;
  border-radius: 50%;
  opacity: 0.2;
}

.decor-circle.circle-1 {
  width: 220px;
  height: 220px;
  top: -60px;
  right: -60px;
  background: radial-gradient(circle, var(--panel-color, #d4a853) 0%, transparent 65%);
}

.decor-circle.circle-2 {
  width: 160px;
  height: 160px;
  bottom: 40px;
  left: -40px;
  background: radial-gradient(circle, var(--panel-color, #d4a853) 0%, transparent 65%);
}

.decor-lines {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px);
  background-size: 35px 35px;
  mask-image: radial-gradient(ellipse at center, black 0%, transparent 75%);
}

/* 时代大图标 */
.popup-era-icon {
  display: flex;
  justify-content: center;
  margin-bottom: 24px;
}

.icon-ring {
  position: relative;
  width: 90px;
  height: 90px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: color-mix(in srgb, var(--panel-color, #d4a853) 15%, #2a2438);
  border: 3px solid color-mix(in srgb, var(--panel-color, #d4a853) 50%, transparent);
  box-shadow:
    0 0 30px color-mix(in srgb, var(--panel-color, #d4a853) 35%, transparent),
    inset 0 0 20px color-mix(in srgb, var(--panel-color, #d4a853) 15%, transparent);
}

.icon-ring i {
  font-size: 36px;
  color: var(--panel-color, #d4a853);
  z-index: 1;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
}

.icon-glow {
  position: absolute;
  inset: -15px;
  border-radius: 50%;
  background: radial-gradient(circle, color-mix(in srgb, var(--panel-color, #d4a853) 35%, transparent) 0%, transparent 65%);
  animation: iconPulse 2s ease-in-out infinite;
}

@keyframes iconPulse {
  0%, 100% { transform: scale(1); opacity: 0.6; }
  50% { transform: scale(1.15); opacity: 0.9; }
}

/* 内容区域通用样式 */
.section-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  font-size: 13px;
  font-weight: 700;
  color: #f0d89a;
  text-transform: uppercase;
  letter-spacing: 1.5px;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}

.section-header i {
  font-size: 12px;
  opacity: 0.9;
}

/* 描述区域 */
.popup-description-section {
  margin-bottom: 22px;
}

.popup-description {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
  line-height: 1.8;
  margin: 0;
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 12px;
  box-shadow: inset 0 0 20px rgba(0, 0, 0, 0.1);
}

/* 特征区域 */
.popup-traits-section {
  margin-bottom: 22px;
}

.popup-traits {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.popup-trait {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  background: color-mix(in srgb, var(--panel-color, #d4a853) 18%, #2a2438);
  border: 1px solid color-mix(in srgb, var(--panel-color, #d4a853) 40%, transparent);
  border-radius: 22px;
  font-size: 12px;
  font-weight: 600;
  color: var(--panel-color, #d4a853);
  animation: traitFadeIn 0.3s ease forwards;
  opacity: 0;
  transform: translateY(5px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

@keyframes traitFadeIn {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.trait-icon {
  font-size: 7px;
  opacity: 0.8;
}

/* 效果区域 */
.popup-effect-section {
  margin-bottom: 10px;
}

.popup-effect {
  display: flex;
  gap: 14px;
  padding: 16px;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.12) 0%, rgba(212, 168, 83, 0.05) 100%);
  border: 1px solid rgba(212, 168, 83, 0.25);
  border-radius: 14px;
  box-shadow: inset 0 0 20px rgba(0, 0, 0, 0.1);
}

.effect-icon-wrap {
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(212, 168, 83, 0.2);
  border-radius: 12px;
  color: #f0d89a;
  font-size: 16px;
  box-shadow: 0 0 15px rgba(212, 168, 83, 0.25);
}

.effect-text {
  flex: 1;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.85);
  line-height: 1.7;
  margin: 0;
}

/* 窗口底部 */
.popup-footer {
  padding: 18px 24px;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.15) 0%, rgba(0, 0, 0, 0.25) 100%);
  border-top: 1px solid rgba(212, 168, 83, 0.2);
  display: flex;
  justify-content: center;
}

.popup-action-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 14px 40px;
  border: none;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 1px;
  cursor: pointer;
  overflow: hidden;
  transition: all 0.3s ease;
}

.popup-action-btn.select-btn {
  background: linear-gradient(135deg, #f0d89a 0%, #d4a853 50%, #c49a43 100%);
  color: #1a1520;
  box-shadow:
    0 4px 20px rgba(212, 168, 83, 0.4),
    0 0 30px rgba(212, 168, 83, 0.2),
    inset 0 1px 0 rgba(255, 255, 255, 0.3);
  text-shadow: 0 1px 1px rgba(255, 255, 255, 0.2);
}

.popup-action-btn.select-btn:hover {
  transform: translateY(-3px);
  box-shadow:
    0 8px 30px rgba(212, 168, 83, 0.5),
    0 0 40px rgba(212, 168, 83, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.4);
}

.popup-action-btn.select-btn:active {
  transform: translateY(-1px);
}

.btn-shine {
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.4), transparent);
  transition: left 0.6s ease;
}

.popup-action-btn:hover .btn-shine {
  left: 100%;
}

/* 窗口边框装饰 */
.popup-border-decor {
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: 16px;
}

.border-corner {
  position: absolute;
  width: 24px;
  height: 24px;
  border: 2px solid #f0d89a;
  opacity: 0.7;
}

.border-corner.corner-tl {
  top: -1px;
  left: -1px;
  border-right: none;
  border-bottom: none;
  border-radius: 16px 0 0 0;
}

.border-corner.corner-tr {
  top: -1px;
  right: -1px;
  border-left: none;
  border-bottom: none;
  border-radius: 0 16px 0 0;
}

.border-corner.corner-bl {
  bottom: -1px;
  left: -1px;
  border-right: none;
  border-top: none;
  border-radius: 0 0 0 16px;
}

.border-corner.corner-br {
  bottom: -1px;
  right: -1px;
  border-left: none;
  border-top: none;
  border-radius: 0 0 16px 0;
}

/* 弹窗动画 */
.popup-window-enter-active,
.popup-window-leave-active {
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.popup-window-enter-from,
.popup-window-leave-to {
  opacity: 0;
}

.popup-window-enter-from .era-popup-window,
.popup-window-leave-to .era-popup-window {
  transform: translate(-50%, -50%) scale(0.9);
  opacity: 0;
}

@media (max-width: 480px) {
  .popup-window-enter-from .era-popup-window,
  .popup-window-leave-to .era-popup-window {
    transform: translateY(-50%) scale(0.9);
    opacity: 0;
  }
}

/* 移动端适配 */
@media (max-width: 480px) {
  .era-popup-window {
    width: calc(100vw - 20px) !important;
    max-height: 85vh !important;
    left: 10px !important;
    right: 10px !important;
    top: 50% !important;
    transform: translateY(-50%) !important;
    margin: 0 !important;
  }
  
  .popup-titlebar {
    padding: 14px 16px;
  }
  
  .titlebar-icon {
    width: 36px;
    height: 36px;
    font-size: 16px;
  }
  
  .title-main {
    font-size: 16px;
  }
  
  .popup-content {
    padding: 18px;
  }
  
  .icon-ring {
    width: 70px;
    height: 70px;
  }
  
  .icon-ring i {
    font-size: 28px;
  }
  
  .popup-description {
    font-size: 13px;
    padding: 12px 14px;
  }
  
  .popup-trait {
    padding: 6px 12px;
    font-size: 11px;
  }
  
  .popup-effect {
    padding: 14px;
  }
  
  .effect-icon-wrap {
    width: 36px;
    height: 36px;
    font-size: 14px;
  }
  
  .effect-text {
    font-size: 12px;
  }
  
  .popup-footer {
    padding: 16px 18px;
  }
  
  .popup-action-btn {
    padding: 12px 32px;
    font-size: 14px;
  }
}

/* 底部操作栏 */
.action-bar {
  position: relative;
  z-index: 20;
  display: flex;
  justify-content: center;
  gap: 40px;
  padding: 20px;
}

.action-btn {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 28px;
  background: transparent;
  border: none;
  font-size: 15px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.3s ease;
  border-radius: 4px;
}

.back-btn:hover {
  color: var(--text-primary);
  transform: translateX(-4px);
}

.next-btn {
  font-weight: 600;
  color: var(--gold-primary);
  letter-spacing: 1px;
}

.next-btn::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 2px;
  background: var(--gold-primary);
  transform: scaleX(0);
  transform-origin: right;
  transition: transform 0.3s ease;
}

.next-btn:not(.disabled):hover::after {
  transform: scaleX(1);
  transform-origin: left;
}

.next-btn.disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.next-btn:not(.disabled):hover {
  text-shadow: 0 0 15px var(--gold-glow);
  transform: translateX(4px);
}

/* 详情面板动画 */
.detail-slide-enter-active,
.detail-slide-leave-active {
  transition: all 0.3s ease;
}

.detail-slide-enter-from,
.detail-slide-leave-to {
  opacity: 0;
  transform: translateY(20px);
}

/* 移动端适配 */
@media (max-width: 768px) {
  .header-section {
    padding: 20px 15px 10px;
  }

  .page-title {
    font-size: 24px;
    letter-spacing: 4px;
  }

  .points-display {
    flex-wrap: wrap;
    padding: 8px 16px;
  }

  .era-hint {
    width: 100%;
    justify-content: center;
    margin-left: 0;
    padding-left: 0;
    border-left: none;
    margin-top: 6px;
  }

  .timeline-container {
    min-width: 1200px;
    padding: 10px 50px;
  }

  .branch-header {
    padding: 6px 12px;
  }

  .branch-icon {
    width: 28px;
    height: 28px;
    font-size: 12px;
  }

  .branch-label {
    font-size: 12px;
  }

  .node-point {
    width: 40px;
    height: 40px;
  }

  .node-core {
    width: 30px;
    height: 30px;
    font-size: 14px;
  }

  .node-card {
    width: 140px;
    padding: 10px;
  }

  .selected-era-panel {
    margin: 0 10px;
    padding: 12px 16px;
  }

  .panel-icon {
    width: 36px;
    height: 36px;
    font-size: 16px;
  }

  .panel-title h3 {
    font-size: 16px;
  }

  .action-bar {
    padding: 15px;
    gap: 30px;
  }

  .action-btn {
    padding: 10px 20px;
    font-size: 14px;
  }
}

@media (max-width: 480px) {
  .branch-nodes {
    gap: 25px;
    left: 120px;
  }

  .scroll-btn {
    width: 32px;
    height: 32px;
    font-size: 12px;
  }
}
</style>