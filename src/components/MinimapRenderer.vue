<template>
  <div 
    class="minimap-wrapper" 
    ref="wrapperRef"
    @mousedown="startDrag"
    @mousemove="onDrag"
    @mouseup="stopDrag"
    @mouseleave="stopDrag"
    @wheel.prevent="onWheel"
    @touchstart.prevent="onTouchStart"
    @touchmove.prevent="onTouchMove"
    @touchend="onTouchEnd"
  >
    <!-- 地图画布 -->
    <canvas ref="canvasRef" class="minimap-canvas"></canvas>
    
    <!-- 纸张纹理覆盖层 -->
    <div class="paper-overlay"></div>
    
    <!-- 控制提示 -->
    <div class="controls-hint" v-if="showHint">
      滚轮缩放 · 拖拽移动
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, nextTick } from 'vue';

const props = defineProps({
  // 新的数据结构: { terrain: string[], elements: object[] }
  mapData: { 
    type: Object, 
    default: () => null
  },
  // 兼容旧的纯字符串格式
  gridStr: {
    type: String,
    default: "*\"*\"^\"*\"*\n*F\"\",\"\"F*\n\"\".F~F.\"\"\n\"F.,P,.F\"\n\"\".F~F.\"\"\n*F\"\",\"\"F*\n*\"*\"*\"*\"*"
  },
  theme: { type: String, default: 'forest' },
  showHint: { type: Boolean, default: true },
  zoom: { type: Number, default: 1.0 }
});

const canvasRef = ref(null);
const wrapperRef = ref(null);

// 视图状态
const scale = ref(props.zoom);
const offsetX = ref(0);
const offsetY = ref(0);
const isDragging = ref(false);
const lastMouseX = ref(0);
const lastMouseY = ref(0);

// 图块调色板 (字符 -> 类型/底色/细节色)
const TILE_PALETTE = {
  // --- 自然地形 ---
  '"': { type: 'grass', bg: '#567d46', fg: '#6a9256', name: '草地' },
  '.': { type: 'dirt', bg: '#e6d6ad', fg: '#d9c59a', name: '空地' },
  '*': { type: 'tree', bg: '#567d46', fg: '#2d4c1e', name: '树林' },
  '^': { type: 'mountain', bg: '#5d4037', fg: '#3e2723', name: '山岩' },
  '~': { type: 'water_deep', bg: '#1e88e5', fg: '#42a5f5', name: '深水' },
  ',': { type: 'water_shallow', bg: '#90caf9', fg: '#e3f2fd', name: '浅水' },
  s: { type: 'sand', bg: '#fbc02d', fg: '#fff176', name: '沙漠' },
  l: { type: 'lava', bg: '#d84315', fg: '#ff8a65', name: '熔岩' },
  i: { type: 'ice', bg: '#b2ebf2', fg: '#ffffff', name: '冰面' },
  d: { type: 'mud', bg: '#5d4037', fg: '#4e342e', name: '土地' },
  m: { type: 'swamp', bg: '#556b2f', fg: '#8fbc8f', name: '沼泽' },
  F: { type: 'flowers', bg: '#567d46', fg: '#ff69b4', name: '花丛' },
  W: { type: 'snow', bg: '#f0f8ff', fg: '#ffffff', name: '雪地' },
  C: { type: 'cracked_land', bg: '#bcaaa4', fg: '#8d6e63', name: '龟裂地' },
  J: { type: 'jungle', bg: '#2e7d32', fg: '#1b5e20', name: '密林' },
  K: { type: 'crystal', bg: '#e1bee7', fg: '#8e24aa', name: '水晶' },
  P: { type: 'poison_swamp', bg: '#4a148c', fg: '#ab47bc', name: '毒沼' },
  A: { type: 'ash_land', bg: '#37474f', fg: '#263238', name: '焦土' },
  O: { type: 'spring', bg: '#4dd0e1', fg: '#ffffff', name: '灵泉' },
  U: { type: 'cave_floor', bg: '#607d8b', fg: '#455a64', name: '洞穴地面' },
  w: { type: 'waterfall', bg: '#42a5f5', fg: '#e3f2fd', name: '瀑布' },
  v: { type: 'spirit_vein', bg: '#5d4037', fg: '#ffeb3b', name: '灵脉' },
  y: { type: 'herb_garden', bg: '#558b2f', fg: '#cddc39', name: '药田' },
  k: { type: 'mineral_vein', bg: '#4e342e', fg: '#b0bec5', name: '矿脉' },
  E: { type: 'battlefield', bg: '#795548', fg: '#424242', name: '古战场' },

  // --- 建筑/区域 ---
  z: { type: 'seal', bg: 'rgba(0,0,0,0)', fg: '#f44336', name: '禁制', overlay: true },
  Z: { type: 'sect_hall', bg: '#795548', fg: '#ffcc80', name: '宗门大殿' },
  Y: { type: 'training_ground', bg: '#e6d6ad', fg: '#a1887f', name: '演武场' },
  a: { type: 'alchemy_room', bg: '#6d4c41', fg: '#ff7043', name: '丹房' },
  h: { type: 'refining_room', bg: '#6d4c41', fg: '#738ffe', name: '器室' },
  p: { type: 'pagoda', bg: '#8d6e63', fg: '#ffab40', name: '宝塔' },
  u: { type: 'cushion', bg: '#8d6e63', fg: '#d7ccc8', name: '蒲团' },
  j: { type: 'sword_grave', bg: '#616161', fg: '#bdbdbd', name: '剑冢' },

  // --- 结构组件 ---
  '#': { type: 'wall_stone', bg: '#424242', fg: '#616161', name: '石墙' },
  '+': { type: 'wall_wood', bg: '#5d4037', fg: '#3e2723', name: '木墙' },
  '=': { type: 'road_stone', bg: '#9e9e9e', fg: '#bdbdbd', name: '石板路' },
  _: { type: 'floor_wood', bg: '#8d6e63', fg: '#6d4c41', name: '木地板' },
  c: { type: 'carpet', bg: '#b71c1c', fg: '#d32f2f', name: '红毯' },
  D: { type: 'door', bg: '#6d4c41', fg: '#4e342e', name: '门' },
  '%': { type: 'window', bg: '#6d4c41', fg: '#f0e68c', name: '窗户' },
  '>': { type: 'stairs_down', bg: '#6d4c41', fg: '#a1887f', name: '楼梯(下)' },
  '<': { type: 'stairs_up', bg: '#8d6e63', fg: '#a1887f', name: '楼梯(上)' },
  H: { type: 'bridge', bg: '#a1887f', fg: '#5d4037', name: '桥' },
  '|': { type: 'pillar', bg: '#757575', fg: '#424242', name: '石柱' },
  $: { type: 'altar', bg: '#78522e', fg: '#ffd700', name: '祭坛' },
  T: { type: 'throne', bg: '#ffd700', fg: '#c62828', name: '王座' },
  B: { type: 'bed', bg: '#a1887f', fg: '#ffffff', name: '床' },
  t: { type: 'table', bg: '#8d6e63', fg: '#5d4037', name: '桌子' },
  L: { type: 'bookshelf', bg: '#6d4c41', fg: '#f5e4c4', name: '书架' },
  G: { type: 'grate', bg: '#616161', fg: '#212121', name: '铁栏' },
  f: { type: 'torch', bg: 'rgba(0,0,0,0)', fg: '#ffa726', name: '光源', overlay: true },

  // --- 交互物件 ---
  X: { type: 'chest', bg: '#6d4c41', fg: '#ffd700', name: '宝箱' },
  '@': { type: 'web', bg: 'rgba(0,0,0,0)', fg: '#ffffff', name: '蛛网', overlay: true },
  x: { type: 'pitfall', bg: '#212121', fg: '#000000', name: '陷坑' },
  '!': { type: 'trap', bg: 'rgba(0,0,0,0)', fg: '#f44336', name: '陷阱', overlay: true },
  M: { type: 'portal', bg: '#512da8', fg: '#d1c4e9', name: '传送门' },
  o: { type: 'switch', bg: '#757575', fg: '#e0e0e0', name: '开关' },
  r: { type: 'rubble', bg: '#9e9e9e', fg: '#616161', name: '碎石' },
  b: { type: 'bones', bg: '#a1887f', fg: '#f5f5f5', name: '骸骨' },
  '0': { type: 'void', bg: 'transparent', fg: '#000000', name: '虚空' },
  ' ': { type: 'void', bg: 'transparent', fg: '#000000', name: '虚空' }
};

// 图例定义（兼容旧符号）
const legend = {
  ...TILE_PALETTE,
  '(': { ...TILE_PALETTE['"'], name: '草地' },
  ')': { ...TILE_PALETTE['*'], type: 'forest', name: '森林' },
  g: { ...TILE_PALETTE['"'], name: '草地' },
  n: { ...TILE_PALETTE['.'], name: '空地' },
  S: { type: 'statue', bg: '#8d8d8d', fg: '#d7ccc8', overlay: true, name: '雕像' },
  '?': { type: 'unknown', bg: '#616161', fg: '#eceff1', overlay: true, name: '未知符号' }
};

const colors = {
  player: '#c0392b',
  enemy: '#2c3e50',
  scenery: '#2e7d32'
};

// 核心渲染逻辑
const renderMap = () => {
  const canvas = canvasRef.value;
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  
  // 1. 解析数据
  let rows = [];
  let elements = [];
  
  if (props.mapData && props.mapData.terrain && Array.isArray(props.mapData.terrain)) {
    rows = props.mapData.terrain;
    elements = props.mapData.elements || [];
  } else {
    // 降级兼容
    rows = props.gridStr.trim().split('\n');
  }
  
  const mapHeight = rows.length;
  const mapWidth = rows.reduce((max, row) => Math.max(max, row.length), 0);
  
  if (mapWidth === 0 || mapHeight === 0) return;

  // 2. 自动适应画布大小
  const wrapper = wrapperRef.value;
  const containerWidth = wrapper.clientWidth || 300;
  const containerHeight = wrapper.clientHeight || 200;
  
  const dpr = window.devicePixelRatio || 1;
  canvas.width = containerWidth * dpr;
  canvas.height = containerHeight * dpr;
  
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, containerWidth, containerHeight);

  ctx.save();
  ctx.translate(containerWidth / 2 + offsetX.value, containerHeight / 2 + offsetY.value);
  ctx.scale(scale.value, scale.value);

  // 计算每个格子的大小
  const baseTileSize = Math.min(containerWidth / mapWidth, containerHeight / mapHeight) * 0.85;
  // 计算地图左上角在画布坐标系中的位置 (居中)
  const startX = -(mapWidth * baseTileSize) / 2;
  const startY = -(mapHeight * baseTileSize) / 2;

  // 3. 绘制 Terrain (地形层)
  rows.forEach((row, y) => {
    const paddedRow = row.padEnd(mapWidth, ' ');
    [...paddedRow].forEach((char, x) => {
      const px = startX + x * baseTileSize;
      const py = startY + y * baseTileSize;
      
      let tileInfo = legend[char];
      
      // 如果字符未定义，检查是否是特殊 Emoji 或其他
      if (!tileInfo) {
         // 如果不是空格，尝试作为默认地面渲染，并在上面画字符
         if (char.trim() !== '') {
           const fallbackBase = legend['.'] || { type: 'dirt', bg: '#e6d6ad', fg: '#d9c59a' };
           tileInfo = { ...fallbackBase, type: 'unknown_char', char };
         } else {
           return; // 空格跳过
         }
      }
      
      if (tileInfo.type === 'void') return;

      // 绘制背景 (如果是叠加物，先画底层)
      if (tileInfo.overlay) {
        const bgType = (props.theme === 'indoor' || props.theme === 'dungeon') ? '_' : '.';
        drawTileBase(ctx, px, py, baseTileSize, legend[bgType] || legend['.']);
      }
      
      drawTileBase(ctx, px, py, baseTileSize, tileInfo);
      drawTileDetail(ctx, px, py, baseTileSize, tileInfo, tileInfo.char || char);
    });
  });
  
  // 4. 绘制 Elements (实体层)
  // 坐标系：elements 使用 0-100 的百分比坐标 (coords: [x, y])
  // x=0, y=0 对应 map 左上角; x=100, y=100 对应 map 右下角
  if (elements.length > 0) {
     elements.forEach(el => {
       if (!el.coords || el.coords.length < 2) return;
       
       const [pctX, pctY] = el.coords;
       // 转换百分比到像素坐标 (相对于 startX, startY)
       // 地图总宽度 = mapWidth * baseTileSize
       // 地图总高度 = mapHeight * baseTileSize
       const elX = startX + (pctX / 100) * (mapWidth * baseTileSize);
       const elY = startY + (pctY / 100) * (mapHeight * baseTileSize);
       
       // 居中绘制：elX, elY 是中心点
       // 这里的 baseTileSize 可以作为实体的参考大小
       drawElement(ctx, elX, elY, baseTileSize, el);
     });
  }
  
  ctx.restore();
};

// 绘制图块底色
const drawTileBase = (ctx, x, y, size, info) => {
  const bg = info?.bg;
  if (!bg || bg === 'transparent' || bg === 'rgba(0,0,0,0)') return;

  ctx.fillStyle = bg;
  ctx.fillRect(x, y, size + 0.5, size + 0.5); // +0.5 防止缝隙

  // 轻微立体明暗，避免纯色方块感
  const shade = ctx.createLinearGradient(x, y, x, y + size);
  shade.addColorStop(0, 'rgba(255,255,255,0.08)');
  shade.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = shade;
  ctx.fillRect(x, y, size + 0.5, size + 0.5);
};

const drawCharGlyph = (ctx, char, cx, cy, size, color = 'rgba(255,255,255,0.85)') => {
  if (!char || !String(char).trim()) return;
  ctx.font = `${Math.max(8, size * 0.72)}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(String(char), cx, cy + size * 0.03);
};

// 绘制图块细节
const drawTileDetail = (ctx, x, y, size, info, char) => {
  const cx = x + size / 2;
  const cy = y + size / 2;
  const p = size * 0.1;
  const type = info?.type || 'unknown_char';
  const fg = info?.fg || 'rgba(255,255,255,0.35)';

  ctx.save();

  switch (type) {
    case 'grass':
    case 'jungle':
    case 'tree':
    case 'forest':
    case 'herb_garden': {
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.arc(x + size * 0.26, y + size * 0.3, size * 0.11, 0, Math.PI * 2);
      ctx.arc(x + size * 0.62, y + size * 0.52, size * 0.14, 0, Math.PI * 2);
      ctx.arc(x + size * 0.78, y + size * 0.26, size * 0.08, 0, Math.PI * 2);
      ctx.fill();

      if (type === 'tree' || type === 'forest' || type === 'jungle') {
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = '#2d4c1e';
        ctx.fillRect(cx - size * 0.04, cy + size * 0.02, size * 0.08, size * 0.18);
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'flowers':
    case 'flower': {
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.85;
      [[-0.16, -0.02], [-0.02, -0.14], [0.12, -0.02], [-0.02, 0.1]].forEach(([ox, oy]) => {
        ctx.beginPath();
        ctx.arc(cx + size * ox, cy + size * oy, size * 0.07, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = 'rgba(255,255,180,0.95)';
      ctx.beginPath();
      ctx.arc(cx - size * 0.02, cy - size * 0.02, size * 0.045, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }

    case 'water_deep':
    case 'water_shallow':
    case 'spring':
    case 'waterfall': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = Math.max(1, size * 0.07);
      for (let i = 0; i < 2; i++) {
        const yWave = y + size * (0.35 + i * 0.26);
        ctx.beginPath();
        ctx.moveTo(x + p, yWave);
        ctx.quadraticCurveTo(cx, yWave - p * 0.9, x + size - p, yWave);
        ctx.stroke();
      }
      if (type === 'waterfall') {
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = fg;
        ctx.fillRect(cx - size * 0.06, y + size * 0.2, size * 0.12, size * 0.6);
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'swamp':
    case 'poison_swamp': {
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.58;
      [0.24, 0.5, 0.74].forEach((ratio, idx) => {
        ctx.beginPath();
        ctx.arc(x + size * ratio, y + size * (0.62 - idx * 0.1), size * (0.05 + idx * 0.02), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      break;
    }

    case 'lava': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = Math.max(1.2, size * 0.09);
      ctx.beginPath();
      ctx.moveTo(x + size * 0.12, y + size * 0.72);
      ctx.lineTo(x + size * 0.32, y + size * 0.36);
      ctx.lineTo(x + size * 0.52, y + size * 0.68);
      ctx.lineTo(x + size * 0.78, y + size * 0.28);
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }

    case 'sand': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = Math.max(0.8, size * 0.04);
      [0.28, 0.5, 0.72].forEach((ry) => {
        const yy = y + size * ry;
        ctx.beginPath();
        ctx.moveTo(x + size * 0.12, yy);
        ctx.quadraticCurveTo(cx, yy - size * 0.06, x + size * 0.88, yy);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      break;
    }

    case 'ice':
    case 'snow': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.62;
      ctx.lineWidth = Math.max(1, size * 0.05);
      ctx.beginPath();
      ctx.moveTo(cx, y + size * 0.18);
      ctx.lineTo(cx, y + size * 0.82);
      ctx.moveTo(x + size * 0.2, cy);
      ctx.lineTo(x + size * 0.8, cy);
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }

    case 'cracked_land': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.58;
      ctx.lineWidth = Math.max(1, size * 0.06);
      ctx.beginPath();
      ctx.moveTo(x + size * 0.2, y + size * 0.7);
      ctx.lineTo(x + size * 0.42, y + size * 0.5);
      ctx.lineTo(x + size * 0.58, y + size * 0.68);
      ctx.lineTo(x + size * 0.82, y + size * 0.36);
      ctx.moveTo(x + size * 0.38, y + size * 0.48);
      ctx.lineTo(x + size * 0.3, y + size * 0.24);
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }

    case 'dirt':
    case 'mud':
    case 'ash_land':
    case 'cave_floor':
    case 'battlefield': {
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.2;
      [[0.2, 0.22], [0.42, 0.6], [0.68, 0.34], [0.8, 0.78], [0.3, 0.8]].forEach(([rx, ry]) => {
        ctx.fillRect(x + size * rx, y + size * ry, Math.max(1, size * 0.08), Math.max(1, size * 0.08));
      });
      if (type === 'battlefield') {
        ctx.strokeStyle = fg;
        ctx.globalAlpha = 0.4;
        ctx.lineWidth = Math.max(1, size * 0.05);
        ctx.beginPath();
        ctx.moveTo(x + size * 0.26, y + size * 0.28);
        ctx.lineTo(x + size * 0.74, y + size * 0.74);
        ctx.moveTo(x + size * 0.74, y + size * 0.28);
        ctx.lineTo(x + size * 0.26, y + size * 0.74);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'wall_stone':
    case 'mountain':
    case 'wall': {
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(x, y, size, size * 0.12);
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(x, y + size * 0.82, size, size * 0.18);

      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = Math.max(0.8, size * 0.045);
      ctx.strokeRect(x + size * 0.16, y + size * 0.18, size * 0.68, size * 0.62);
      if (type === 'mountain') {
        ctx.beginPath();
        ctx.moveTo(cx, y + size * 0.2);
        ctx.lineTo(x + size * 0.25, y + size * 0.72);
        ctx.lineTo(x + size * 0.75, y + size * 0.72);
        ctx.closePath();
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'wall_wood':
    case 'floor_wood':
    case 'wood_floor':
    case 'bridge':
    case 'bookshelf':
    case 'table': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = Math.max(0.8, size * 0.05);
      [0.24, 0.5, 0.76].forEach((rx) => {
        const xx = x + size * rx;
        ctx.beginPath();
        ctx.moveTo(xx, y + size * 0.12);
        ctx.lineTo(xx, y + size * 0.88);
        ctx.stroke();
      });
      if (type === 'table') {
        ctx.globalAlpha = 0.6;
        ctx.strokeRect(x + size * 0.22, y + size * 0.28, size * 0.56, size * 0.32);
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'carpet': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = Math.max(0.8, size * 0.045);
      [0.26, 0.5, 0.74].forEach((ry) => {
        const yy = y + size * ry;
        ctx.beginPath();
        ctx.moveTo(x + size * 0.16, yy);
        ctx.lineTo(x + size * 0.84, yy);
        ctx.stroke();
      });
      ctx.strokeRect(x + size * 0.16, y + size * 0.16, size * 0.68, size * 0.68);
      ctx.globalAlpha = 1;
      break;
    }

    case 'road_stone':
    case 'stone_path': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = Math.max(0.8, size * 0.045);
      ctx.strokeRect(x + size * 0.12, y + size * 0.12, size * 0.76, size * 0.76);
      ctx.strokeRect(x + size * 0.34, y + size * 0.34, size * 0.32, size * 0.32);
      ctx.globalAlpha = 1;
      break;
    }

    case 'stairs_down':
    case 'stairs_up': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = Math.max(1, size * 0.06);
      [0.28, 0.46, 0.64].forEach((ry) => {
        const yy = y + size * ry;
        ctx.beginPath();
        ctx.moveTo(x + size * 0.2, yy);
        ctx.lineTo(x + size * 0.8, yy);
        ctx.stroke();
      });
      ctx.beginPath();
      if (type === 'stairs_up') {
        ctx.moveTo(cx, y + size * 0.2);
        ctx.lineTo(x + size * 0.36, y + size * 0.34);
        ctx.lineTo(x + size * 0.64, y + size * 0.34);
      } else {
        ctx.moveTo(cx, y + size * 0.8);
        ctx.lineTo(x + size * 0.36, y + size * 0.66);
        ctx.lineTo(x + size * 0.64, y + size * 0.66);
      }
      ctx.closePath();
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.7;
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }

    case 'door': {
      ctx.fillStyle = '#3e2723';
      ctx.globalAlpha = 0.9;
      ctx.fillRect(x + size * 0.24, y + size * 0.18, size * 0.52, size * 0.64);
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(x + size * 0.66, cy, size * 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }

    case 'window': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = Math.max(1, size * 0.05);
      ctx.strokeRect(x + size * 0.22, y + size * 0.22, size * 0.56, size * 0.56);
      ctx.beginPath();
      ctx.moveTo(cx, y + size * 0.22);
      ctx.lineTo(cx, y + size * 0.78);
      ctx.moveTo(x + size * 0.22, cy);
      ctx.lineTo(x + size * 0.78, cy);
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }

    case 'pillar':
    case 'statue': {
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(cx - size * 0.08, cy - size * 0.08, size * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }

    case 'grate': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.62;
      ctx.lineWidth = Math.max(0.8, size * 0.05);
      [0.3, 0.5, 0.7].forEach((r) => {
        const xx = x + size * r;
        const yy = y + size * r;
        ctx.beginPath();
        ctx.moveTo(xx, y + size * 0.18);
        ctx.lineTo(xx, y + size * 0.82);
        ctx.moveTo(x + size * 0.18, yy);
        ctx.lineTo(x + size * 0.82, yy);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      break;
    }

    case 'altar': {
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.75;
      ctx.fillRect(x + size * 0.24, y + size * 0.56, size * 0.52, size * 0.18);
      ctx.fillRect(x + size * 0.34, y + size * 0.34, size * 0.32, size * 0.16);
      ctx.globalAlpha = 1;
      break;
    }

    case 'throne': {
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.82;
      ctx.fillRect(x + size * 0.28, y + size * 0.5, size * 0.44, size * 0.24);
      ctx.fillRect(x + size * 0.34, y + size * 0.24, size * 0.32, size * 0.28);
      ctx.globalAlpha = 1;
      break;
    }

    case 'bed': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = Math.max(1, size * 0.05);
      ctx.strokeRect(x + size * 0.18, y + size * 0.24, size * 0.64, size * 0.52);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(x + size * 0.2, y + size * 0.26, size * 0.2, size * 0.14);
      ctx.globalAlpha = 1;
      break;
    }

    case 'chest': {
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.7;
      ctx.fillRect(x + size * 0.22, y + size * 0.34, size * 0.56, size * 0.34);
      ctx.globalAlpha = 0.95;
      ctx.fillRect(x + size * 0.46, y + size * 0.46, size * 0.08, size * 0.1);
      ctx.globalAlpha = 1;
      break;
    }

    case 'portal': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.86;
      ctx.lineWidth = Math.max(1, size * 0.055);
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - size * 0.08, cy);
      ctx.lineTo(cx + size * 0.08, cy);
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }

    case 'switch': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = Math.max(1, size * 0.05);
      ctx.strokeRect(x + size * 0.28, y + size * 0.36, size * 0.44, size * 0.28);
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(cx + size * 0.1, cy, size * 0.07, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }

    case 'rubble':
    case 'bones': {
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.55;
      [[0.28, 0.66, 0.12], [0.54, 0.56, 0.1], [0.7, 0.72, 0.09]].forEach(([rx, ry, rr]) => {
        ctx.beginPath();
        ctx.arc(x + size * rx, y + size * ry, size * rr, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      break;
    }

    case 'pitfall': {
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }

    case 'web': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.82;
      ctx.lineWidth = Math.max(0.8, size * 0.045);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * size * 0.32, cy + Math.sin(a) * size * 0.32);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }

    case 'trap': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = Math.max(1, size * 0.06);
      ctx.beginPath();
      ctx.moveTo(cx, y + size * 0.2);
      ctx.lineTo(x + size * 0.22, y + size * 0.78);
      ctx.lineTo(x + size * 0.78, y + size * 0.78);
      ctx.closePath();
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }

    case 'seal': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = Math.max(1, size * 0.05);
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + size * 0.3, y + size * 0.3);
      ctx.lineTo(x + size * 0.7, y + size * 0.7);
      ctx.moveTo(x + size * 0.7, y + size * 0.3);
      ctx.lineTo(x + size * 0.3, y + size * 0.7);
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }

    case 'torch': {
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(cx, y + size * 0.2);
      ctx.lineTo(x + size * 0.58, y + size * 0.44);
      ctx.lineTo(x + size * 0.42, y + size * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(cx - size * 0.03, y + size * 0.44, size * 0.06, size * 0.28);
      ctx.globalAlpha = 1;
      break;
    }

    case 'sect_hall': {
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.moveTo(cx, y + size * 0.18);
      ctx.lineTo(x + size * 0.2, y + size * 0.44);
      ctx.lineTo(x + size * 0.8, y + size * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(x + size * 0.28, y + size * 0.46, size * 0.44, size * 0.26);
      ctx.globalAlpha = 1;
      break;
    }

    case 'pagoda': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = Math.max(1, size * 0.05);
      [0.28, 0.46, 0.64].forEach((ry, i) => {
        const w = size * (0.56 - i * 0.1);
        ctx.beginPath();
        ctx.moveTo(cx - w / 2, y + size * ry);
        ctx.lineTo(cx + w / 2, y + size * ry);
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(cx, y + size * 0.18);
      ctx.lineTo(cx, y + size * 0.76);
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }

    case 'training_ground': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = Math.max(1, size * 0.05);
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, y + size * 0.24);
      ctx.lineTo(cx, y + size * 0.76);
      ctx.moveTo(x + size * 0.24, cy);
      ctx.lineTo(x + size * 0.76, cy);
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }

    case 'alchemy_room': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = Math.max(1, size * 0.05);
      ctx.beginPath();
      ctx.arc(cx, y + size * 0.56, size * 0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - size * 0.08, y + size * 0.3);
      ctx.lineTo(cx - size * 0.08, y + size * 0.44);
      ctx.lineTo(cx + size * 0.08, y + size * 0.44);
      ctx.lineTo(cx + size * 0.08, y + size * 0.3);
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }

    case 'refining_room':
    case 'sword_grave': {
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = Math.max(1.1, size * 0.055);
      ctx.beginPath();
      ctx.moveTo(x + size * 0.28, y + size * 0.72);
      ctx.lineTo(x + size * 0.72, y + size * 0.28);
      ctx.moveTo(x + size * 0.62, y + size * 0.72);
      ctx.lineTo(x + size * 0.36, y + size * 0.46);
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }

    case 'cushion': {
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy, size * 0.28, size * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }

    case 'mineral_vein':
    case 'spirit_vein':
    case 'crystal': {
      ctx.strokeStyle = fg;
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.82;
      ctx.lineWidth = Math.max(1, size * 0.05);
      ctx.beginPath();
      ctx.moveTo(cx, y + size * 0.2);
      ctx.lineTo(x + size * 0.72, cy);
      ctx.lineTo(cx, y + size * 0.8);
      ctx.lineTo(x + size * 0.28, cy);
      ctx.closePath();
      ctx.stroke();
      if (type === 'spirit_vein') {
        ctx.beginPath();
        ctx.moveTo(x + size * 0.2, cy);
        ctx.lineTo(x + size * 0.4, y + size * 0.38);
        ctx.lineTo(x + size * 0.6, y + size * 0.62);
        ctx.lineTo(x + size * 0.8, y + size * 0.3);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'unknown_char':
    case 'unknown':
    default: {
      drawCharGlyph(ctx, char, cx, cy, size, info?.fg || 'rgba(255,255,255,0.82)');
      break;
    }
  }

  ctx.restore();
};

const fitLabelText = (ctx, text, maxWidth) => {
  const raw = String(text || '').trim();
  if (!raw) return '';
  if (ctx.measureText(raw).width <= maxWidth) return raw;

  let clipped = raw;
  while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}…`;
};

// 绘制独立实体
const drawElement = (ctx, cx, cy, baseSize, el) => {
  ctx.save();
  
  // 实体大小可以稍微比格子大一点，或者根据类型调整
  const size = baseSize * 1.05;
  
  // 1. 绘制图标 (FontAwesome 或 Emoji)
  let iconDrawn = false;
  if (el.icon) {
    // 如果包含 'fa-'，说明是 FontAwesome 类名，Canvas 无法直接渲染类名
    // 这种情况下回退到绘制形状
    if (el.icon.includes('fa-')) {
       drawShapeByType(ctx, cx, cy, size, el);
       iconDrawn = true;
    } else {
      // 假设是 Emoji 或其他字符
      ctx.font = `${size * 0.8}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.icon, cx, cy + size * 0.1);
      iconDrawn = true;
    }
  } 
  
  if (!iconDrawn) {
    // 没有图标，根据 Type 绘制默认形状
    drawShapeByType(ctx, cx, cy, size, el);
  }
  
  // 2. 绘制名称 (Tooltip 风格，可选，或者鼠标悬停时显示)
  if (el.name) {
    const fontSize = Math.max(6, Math.min(9, size * 0.2));
    const maxLabelWidth = Math.max(36, size * 1.15);
    ctx.font = `600 ${fontSize}px "Microsoft YaHei", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const label = fitLabelText(ctx, el.name, maxLabelWidth);
    const textY = cy + size * 1.08;

    const textWidth = Math.min(ctx.measureText(label).width, maxLabelWidth);
    const bgPadX = 4;
    const bgPadY = 2;
    const bgW = textWidth + bgPadX * 2;
    const bgH = fontSize + bgPadY * 2;
    const bgX = cx - bgW / 2;
    const bgY = textY - bgH / 2;

    // 轻薄标签底色，增强可读性但不遮挡图标
    ctx.fillStyle = 'rgba(246, 236, 214, 0.72)';
    ctx.strokeStyle = 'rgba(70, 56, 40, 0.25)';
    ctx.lineWidth = 0.8;
    ctx.fillRect(bgX, bgY, bgW, bgH);
    ctx.strokeRect(bgX, bgY, bgW, bgH);

    ctx.fillStyle = 'rgba(52, 43, 34, 0.92)';
    ctx.fillText(label, cx, textY);
  }
  
  ctx.restore();
};

const drawShapeByType = (ctx, cx, cy, size, el) => {
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 3;
  
  if (el.type === 'player') {
    // 红色箭头/三角形
    ctx.fillStyle = el.color || colors.player;
    ctx.beginPath();
    ctx.moveTo(cx, cy - size/3);
    ctx.lineTo(cx - size/3, cy + size/3);
    ctx.lineTo(cx + size/3, cy + size/3);
    ctx.closePath();
    ctx.fill();
    // 头部白点
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx, cy - size/6, size/10, 0, Math.PI*2); ctx.fill();
    
  } else if (el.type === 'enemy') {
    // 黑色圆形 + 红眼
    ctx.fillStyle = el.color || colors.enemy;
    ctx.beginPath(); ctx.arc(cx, cy, size/3, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath(); ctx.arc(cx, cy, size/6, 0, Math.PI*2); ctx.fill();
    
  } else if (el.type === 'scenery' || el.type === 'npc') {
    // 绿色/白色菱形
    ctx.fillStyle = el.color || (el.type === 'scenery' ? colors.scenery : '#fff');
    ctx.beginPath();
    ctx.moveTo(cx, cy - size/3);
    ctx.lineTo(cx + size/3, cy);
    ctx.lineTo(cx, cy + size/3);
    ctx.lineTo(cx - size/3, cy);
    ctx.closePath();
    ctx.fill();
    
  } else {
    // 默认圆形
    ctx.fillStyle = el.color || '#fff';
    ctx.beginPath(); ctx.arc(cx, cy, size/4, 0, Math.PI*2); ctx.fill();
  }
  
  ctx.shadowBlur = 0;
};

// 交互事件
const startDrag = (e) => {
  isDragging.value = true;
  lastMouseX.value = e.clientX;
  lastMouseY.value = e.clientY;
};

const stopDrag = () => {
  isDragging.value = false;
};

const onDrag = (e) => {
  if (!isDragging.value) return;
  offsetX.value += e.clientX - lastMouseX.value;
  offsetY.value += e.clientY - lastMouseY.value;
  lastMouseX.value = e.clientX;
  lastMouseY.value = e.clientY;
  renderMap();
};

const onWheel = (e) => {
  const delta = e.deltaY > 0 ? 0.9 : 1.1;
  const newScale = scale.value * delta;
  if (newScale >= 0.5 && newScale <= 5.0) {
    scale.value = newScale;
    renderMap();
  }
};

// 触摸事件
let lastTouchPinchDist = 0;

const onTouchStart = (e) => {
  if (e.touches.length === 1) {
    isDragging.value = true;
    lastMouseX.value = e.touches[0].clientX;
    lastMouseY.value = e.touches[0].clientY;
  } else if (e.touches.length === 2) {
    isDragging.value = false;
    const dx = e.touches[1].clientX - e.touches[0].clientX;
    const dy = e.touches[1].clientY - e.touches[0].clientY;
    lastTouchPinchDist = Math.sqrt(dx * dx + dy * dy);
  }
};

const onTouchMove = (e) => {
  if (e.touches.length === 2) {
    // 双指缩放
    const dx = e.touches[1].clientX - e.touches[0].clientX;
    const dy = e.touches[1].clientY - e.touches[0].clientY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (lastTouchPinchDist > 0) {
      const ratio = distance / lastTouchPinchDist;
      const newScale = scale.value * ratio;
      if (newScale >= 0.5 && newScale <= 5.0) {
        scale.value = newScale;
        renderMap();
      }
    }
    lastTouchPinchDist = distance;
    return;
  }
  
  if (e.touches.length === 1 && isDragging.value) {
    // 单指拖动
    const touch = e.touches[0];
    offsetX.value += touch.clientX - lastMouseX.value;
    offsetY.value += touch.clientY - lastMouseY.value;
    lastMouseX.value = touch.clientX;
    lastMouseY.value = touch.clientY;
    renderMap();
  }
};

const onTouchEnd = () => {
  isDragging.value = false;
  lastTouchPinchDist = 0;
};

onMounted(() => {
  renderMap();
  window.addEventListener('resize', renderMap);
});

watch(() => [props.gridStr, props.mapData, props.theme], () => {
  nextTick(renderMap);
}, { deep: true });
watch(() => props.zoom, (newZoom) => {
  if (newZoom !== scale.value) {
    scale.value = newZoom;
    renderMap();
  }
});
</script>

<style scoped>
.minimap-wrapper {
  width: 100%;
  height: 100%;
  touch-action: none;
  position: relative;
  overflow: hidden;
  cursor: grab;
  /* 默认底色改为透明，允许不规则形状透出下层纸张纹理 */
  background: transparent;
  user-select: none;
}

.minimap-wrapper:active {
  cursor: grabbing;
}

.minimap-canvas {
  width: 100%;
  height: 100%;
  display: block;
}

/* 纸张纹理 - 仅作为装饰叠加，不作为底色 */
.paper-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  background: 
    radial-gradient(circle, transparent 50%, rgba(139, 69, 19, 0.1) 150%);
  opacity: 0.3;
  box-shadow: inset 0 0 20px rgba(92, 77, 56, 0.2);
}

.controls-hint {
  position: absolute;
  bottom: 5px;
  right: 5px;
  font-size: 10px;
  color: rgba(92, 77, 56, 0.6);
  pointer-events: none;
  background: rgba(255,255,255,0.4);
  padding: 2px 4px;
  border-radius: 2px;
}
</style>