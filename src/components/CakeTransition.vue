<template>
  <Teleport to="body">
    <div v-if="visible" class="cake-transition-overlay" :class="{ 'is-finishing': finishing }">
      <!-- 背景层：渐变 + 散落糖果点 -->
      <div class="cake-bg">
        <div class="bg-gradient"></div>
        <div class="bg-stripes"></div>
        <div class="bg-dots"></div>
      </div>

      <!-- 漂浮装饰：糖果、奶油爱心、樱桃 -->
      <div class="floating-deco" aria-hidden="true">
        <div v-for="n in 14" :key="'d'+n" class="deco-item" :class="`d-${n}`">
          <i :class="decoIcon(n)"></i>
        </div>
      </div>

      <!-- 顶部漫画标语 -->
      <div class="top-banner">
        <span class="banner-text">YUM! · 创意工坊</span>
        <span class="banner-sub">CREATIVE WORKSHOP INCOMING</span>
      </div>

      <!-- 蛋糕舞台（果冻摇晃） -->
      <div class="cake-stage" :style="{ '--bite-stage': biteStage }">
        <!-- 蛋糕底盘 -->
        <div class="cake-plate">
          <div class="plate-shine"></div>
        </div>

        <!-- 蛋糕主体（SVG）-->
        <div class="cake-wrap" :class="`bite-${biteStage}`">
          <svg class="cake-svg" viewBox="0 0 320 280" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <!-- 各层渐变 -->
              <linearGradient id="cake-cream" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#FFF6E8"/>
                <stop offset="100%" stop-color="#FFD9C0"/>
              </linearGradient>
              <linearGradient id="cake-strawberry" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#FF9CB6"/>
                <stop offset="100%" stop-color="#E5547A"/>
              </linearGradient>
              <linearGradient id="cake-choco" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#8B5A3A"/>
                <stop offset="100%" stop-color="#5C3520"/>
              </linearGradient>
              <linearGradient id="cake-sponge" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#FFE8B0"/>
                <stop offset="100%" stop-color="#F5C76E"/>
              </linearGradient>

              <!-- 啃咬遮罩：用 mask 把 4 个圆形咬痕从蛋糕上挖掉 -->
              <mask id="bite-mask">
                <rect x="0" y="0" width="320" height="280" fill="white"/>
                <!-- 4 处咬痕，按 biteStage 显示（CSS 控制） -->
                <circle class="bite bite-1" cx="46" cy="160" r="0" fill="black"/>
                <circle class="bite bite-2" cx="278" cy="120" r="0" fill="black"/>
                <circle class="bite bite-3" cx="80" cy="80" r="0" fill="black"/>
                <circle class="bite bite-4" cx="240" cy="200" r="0" fill="black"/>
              </mask>
            </defs>

            <!-- 蛋糕主体（应用咬痕遮罩） -->
            <g mask="url(#bite-mask)" class="cake-body">
              <!-- 底层：巧克力（圆角矩形） -->
              <rect x="20" y="170" width="280" height="80" rx="18" fill="url(#cake-choco)"/>
              <!-- 底层奶油花边 -->
              <path d="M20,180 Q40,168 60,180 T100,180 T140,180 T180,180 T220,180 T260,180 T300,180 L300,170 L20,170 Z" fill="#FFF1E0"/>

              <!-- 中层：海绵蛋糕 -->
              <rect x="44" y="100" width="232" height="74" rx="16" fill="url(#cake-sponge)"/>
              <path d="M44,108 Q60,96 76,108 T108,108 T140,108 T172,108 T204,108 T236,108 T276,108 L276,100 L44,100 Z" fill="#FFF1E0"/>
              <!-- 草莓夹心 -->
              <rect x="44" y="138" width="232" height="6" fill="#E5547A" opacity="0.85"/>

              <!-- 顶层：草莓奶油 -->
              <rect x="72" y="44" width="176" height="60" rx="14" fill="url(#cake-strawberry)"/>
              <path d="M72,52 Q88,40 104,52 T136,52 T168,52 T200,52 T240,52 L240,44 L72,44 Z" fill="#FFF1E0"/>

              <!-- 奶油尖顶（5朵小山） -->
              <g class="cream-tops" fill="#FFF6E8" stroke="#1a1410" stroke-width="2.4" stroke-linejoin="round">
                <path d="M88,44 Q92,28 96,44 Z"/>
                <path d="M124,44 Q128,24 132,44 Z"/>
                <path d="M160,44 Q164,20 168,44 Z"/>
                <path d="M196,44 Q200,24 204,44 Z"/>
                <path d="M232,44 Q236,28 240,44 Z"/>
              </g>

              <!-- 顶部樱桃 -->
              <g class="cherry">
                <circle cx="160" cy="22" r="11" fill="#D8253B" stroke="#1a1410" stroke-width="2.4"/>
                <circle cx="156" cy="18" r="3" fill="#FF8FA0" opacity="0.85"/>
                <path d="M160,11 Q164,2 174,1" fill="none" stroke="#3A6B2A" stroke-width="2.4" stroke-linecap="round"/>
                <path d="M168,4 Q174,0 182,4 Q176,8 168,4 Z" fill="#5BB840" stroke="#1a1410" stroke-width="1.8"/>
              </g>

              <!-- 彩色糖针 -->
              <g class="sprinkles">
                <rect x="92" y="68" width="6" height="2.5" rx="1.2" fill="#FFD32A" transform="rotate(20 95 69)"/>
                <rect x="118" y="76" width="6" height="2.5" rx="1.2" fill="#0984E3" transform="rotate(-15 121 77)"/>
                <rect x="148" y="70" width="6" height="2.5" rx="1.2" fill="#7E3AC1" transform="rotate(35 151 71)"/>
                <rect x="180" y="78" width="6" height="2.5" rx="1.2" fill="#1DD1A1" transform="rotate(-25 183 79)"/>
                <rect x="210" y="68" width="6" height="2.5" rx="1.2" fill="#FF5783" transform="rotate(45 213 69)"/>
                <rect x="100" y="124" width="6" height="2.5" rx="1.2" fill="#FFD32A" transform="rotate(-10 103 125)"/>
                <rect x="200" y="128" width="6" height="2.5" rx="1.2" fill="#0984E3" transform="rotate(15 203 129)"/>
                <rect x="156" y="130" width="6" height="2.5" rx="1.2" fill="#FF5783" transform="rotate(-30 159 131)"/>
              </g>

              <!-- 描边层（统一黑边） -->
              <g fill="none" stroke="#1a1410" stroke-width="3.2" stroke-linejoin="round">
                <rect x="20" y="170" width="280" height="80" rx="18"/>
                <rect x="44" y="100" width="232" height="74" rx="16"/>
                <rect x="72" y="44" width="176" height="60" rx="14"/>
              </g>
            </g>

            <!-- 咬痕高光（咬痕里露出的"内馅" + 不规则齿痕） -->
            <g class="bite-fillings" pointer-events="none">
              <g class="bite-filling f-1">
                <circle cx="46" cy="160" r="22" fill="#FFE8B0"/>
                <path d="M30,160 q4,-6 10,-2 q4,4 10,-2 q6,-4 12,2 q4,4 10,-2"
                      fill="none" stroke="#E5547A" stroke-width="3" stroke-linecap="round"/>
              </g>
              <g class="bite-filling f-2">
                <circle cx="278" cy="120" r="22" fill="#FFD9C0"/>
                <path d="M260,120 q4,-6 10,-2 q4,4 10,-2 q6,-4 12,2"
                      fill="none" stroke="#8B5A3A" stroke-width="3" stroke-linecap="round"/>
              </g>
              <g class="bite-filling f-3">
                <circle cx="80" cy="80" r="20" fill="#FF9CB6"/>
                <path d="M64,82 q4,-6 10,-2 q4,4 10,-2 q6,-4 12,2"
                      fill="none" stroke="#FFF1E0" stroke-width="3" stroke-linecap="round"/>
              </g>
              <g class="bite-filling f-4">
                <circle cx="240" cy="200" r="22" fill="#FFE8B0"/>
                <path d="M222,200 q4,-6 10,-2 q4,4 10,-2 q6,-4 12,2"
                      fill="none" stroke="#5C3520" stroke-width="3" stroke-linecap="round"/>
              </g>
            </g>
          </svg>

          <!-- 蛋糕屑（每咬一口飞出）-->
          <div v-for="n in 4" :key="'crumbs'+n" class="crumb-burst" :class="`burst-${n}`" :data-active="biteStage >= n">
            <span v-for="i in 6" :key="i" class="crumb" :class="`c-${i}`"></span>
          </div>
        </div>

        <!-- 漫画风咬痕"咔嚓"特效字 -->
        <div class="bite-fx" :class="`fx-${biteStage}`">
          <span v-if="biteStage === 1" class="fx-text fx-pos-1">CHOMP!</span>
          <span v-if="biteStage === 2" class="fx-text fx-pos-2">YUM!</span>
          <span v-if="biteStage === 3" class="fx-text fx-pos-3">NOM!</span>
          <span v-if="biteStage === 4" class="fx-text fx-pos-4">DELICIOUS!</span>
        </div>

        <!-- 进度小蜡烛 -->
        <div class="progress-candles">
          <span v-for="i in 4" :key="'c'+i" class="candle" :class="{ on: biteStage >= i }">
            <span class="flame"></span>
            <span class="stick"></span>
          </span>
        </div>
      </div>

      <!-- 底部加载条 -->
      <div class="bottom-loader">
        <div class="loader-track">
          <div class="loader-fill" :style="{ width: progressWidth }"></div>
        </div>
        <span class="loader-text">PREPARING WORKSHOP · 烹饪中…</span>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'

const props = defineProps({
  visible: { type: Boolean, default: false },
  /** 咬几口（默认 4 口）*/
  bites: { type: Number, default: 4 },
  /** 每口间隔毫秒 */
  biteInterval: { type: Number, default: 360 },
  /** 最后停留时间（咬完到 done） */
  finishHold: { type: Number, default: 380 }
})

const emit = defineEmits(['done'])

const biteStage = ref(0)
const finishing = ref(false)
let timers = []

function clearTimers() {
  timers.forEach(t => clearTimeout(t))
  timers = []
}

function runSequence() {
  clearTimers()
  biteStage.value = 0
  finishing.value = false

  // 启动延迟（让蛋糕先弹出现 + 摇晃 1 拍）
  const startDelay = 320

  for (let i = 1; i <= props.bites; i++) {
    timers.push(setTimeout(() => {
      biteStage.value = i
    }, startDelay + (i - 1) * props.biteInterval))
  }

  // 最后阶段
  const totalBiteTime = startDelay + (props.bites - 1) * props.biteInterval + props.finishHold
  timers.push(setTimeout(() => {
    finishing.value = true
  }, totalBiteTime))

  timers.push(setTimeout(() => {
    emit('done')
  }, totalBiteTime + 480))
}

watch(() => props.visible, (v) => {
  if (v) runSequence()
  else {
    clearTimers()
    biteStage.value = 0
    finishing.value = false
  }
}, { immediate: true })

onBeforeUnmount(clearTimers)

import { computed } from 'vue'
const progressWidth = computed(() => {
  const pct = Math.min(100, (biteStage.value / props.bites) * 100)
  return `${pct}%`
})

function decoIcon(n) {
  const icons = [
    'fas fa-heart', 'fas fa-star', 'fas fa-cookie-bite', 'fas fa-ice-cream',
    'fas fa-candy-cane', 'fas fa-lemon', 'fas fa-apple-alt', 'fas fa-cookie',
    'fas fa-stroopwafel', 'fas fa-mug-hot', 'fas fa-pepper-hot', 'fas fa-carrot',
    'fas fa-egg', 'fas fa-fish'
  ]
  return icons[(n - 1) % icons.length]
}
</script>

<style scoped>
/* ========== 全屏遮罩 ========== */
.cake-transition-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  pointer-events: all;
  font-family: 'Arial Black', 'Impact', 'Noto Sans SC', sans-serif;
  overflow: hidden;
  animation: overlay-in 0.32s ease-out forwards;
  /* 关键：用 clip-path 从中心圆形扩散/收缩，模拟"被吃完后镜头拉开"的揭幕效果 */
  clip-path: circle(150% at 50% 50%);
}
.cake-transition-overlay.is-finishing {
  animation: overlay-circle-close 0.7s cubic-bezier(0.76, 0, 0.24, 1) forwards;
  pointer-events: none;
}
@keyframes overlay-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
/* 退场：从中心圆形收缩，露出底下的工坊页面（被吃完的最后一口往中间汇聚） */
@keyframes overlay-circle-close {
  0% {
    clip-path: circle(150% at 50% 50%);
    opacity: 1;
  }
  60% {
    clip-path: circle(40% at 50% 50%);
    opacity: 1;
  }
  100% {
    clip-path: circle(0% at 50% 50%);
    opacity: 0.6;
  }
}

/* ========== 背景 ========== */
.cake-bg { position: absolute; inset: 0; z-index: 0; overflow: hidden; }
.bg-gradient {
  position: absolute; inset: 0;
  background:
    radial-gradient(ellipse at 50% 40%, #FFE2EE 0%, #FFC2D5 40%, #F5A8C4 100%);
}
.bg-stripes {
  position: absolute; inset: -10%;
  background: repeating-linear-gradient(
    -22deg,
    transparent 0 28px,
    rgba(255,255,255,0.18) 28px 56px
  );
  opacity: 0.6;
  animation: stripes-slide 8s linear infinite;
}
@keyframes stripes-slide {
  to { transform: translateX(56px); }
}
.bg-dots {
  position: absolute; inset: 0;
  background-image: radial-gradient(rgba(255,255,255,0.5) 2px, transparent 2px);
  background-size: 22px 22px;
  opacity: 0.55;
}

/* ========== 漂浮装饰 ========== */
.floating-deco { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
.deco-item {
  position: absolute;
  font-size: 22px;
  opacity: 0.85;
  filter: drop-shadow(2px 2px 0 rgba(0,0,0,0.18));
  animation: deco-float 4.5s ease-in-out infinite;
}
.deco-item i { display: block; }
.deco-item.d-1 { top: 8%; left: 10%; color: #FF5783; animation-delay: 0s; }
.deco-item.d-2 { top: 12%; right: 14%; color: #FFD32A; animation-delay: 0.4s; font-size: 28px; }
.deco-item.d-3 { top: 22%; left: 6%; color: #FFF; animation-delay: 0.8s; }
.deco-item.d-4 { top: 32%; right: 8%; color: #7E3AC1; animation-delay: 1.2s; font-size: 26px; }
.deco-item.d-5 { top: 60%; left: 4%; color: #1DD1A1; animation-delay: 0.2s; }
.deco-item.d-6 { top: 70%; right: 10%; color: #FF5783; animation-delay: 0.6s; font-size: 24px; }
.deco-item.d-7 { top: 80%; left: 14%; color: #FFD32A; animation-delay: 1s; }
.deco-item.d-8 { top: 86%; right: 18%; color: #0984E3; animation-delay: 0.5s; font-size: 26px; }
.deco-item.d-9 { top: 4%; left: 42%; color: #FF5783; animation-delay: 0.9s; }
.deco-item.d-10 { top: 90%; left: 46%; color: #7E3AC1; animation-delay: 1.4s; font-size: 24px; }
.deco-item.d-11 { top: 18%; left: 30%; color: #FFD32A; animation-delay: 0.3s; }
.deco-item.d-12 { top: 26%; right: 30%; color: #1DD1A1; animation-delay: 0.7s; }
.deco-item.d-13 { top: 70%; left: 26%; color: #FF5783; animation-delay: 1.1s; }
.deco-item.d-14 { top: 78%; right: 28%; color: #FFD32A; animation-delay: 0.1s; }
@keyframes deco-float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  25% { transform: translateY(-12px) rotate(8deg); }
  50% { transform: translateY(-4px) rotate(-6deg); }
  75% { transform: translateY(-16px) rotate(10deg); }
}

/* ========== 顶部 banner ========== */
.top-banner {
  position: relative;
  z-index: 4;
  margin-top: 6vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  animation: banner-pop 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
  transform: translateY(-20px) scale(0.8);
  opacity: 0;
}
.banner-text {
  background: #1a1410;
  color: #FFE8B0;
  font-size: 28px;
  font-weight: 900;
  letter-spacing: 3px;
  padding: 10px 28px;
  border-radius: 40px;
  border: 4px solid #1a1410;
  box-shadow: 5px 5px 0 #FFD32A, 8px 8px 0 #1a1410;
  transform: rotate(-2deg);
  text-shadow: 2px 2px 0 #FF5783;
}
.banner-sub {
  background: #FFD32A;
  color: #1a1410;
  font-size: 11px;
  letter-spacing: 4px;
  padding: 3px 14px;
  border-radius: 16px;
  border: 2.5px solid #1a1410;
  box-shadow: 2.5px 2.5px 0 #1a1410;
  font-weight: 900;
  transform: rotate(2deg);
}
@keyframes banner-pop {
  to { transform: translateY(0) scale(1); opacity: 1; }
}

/* ========== 蛋糕舞台 ========== */
.cake-stage {
  position: relative;
  z-index: 3;
  margin-top: 32px;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: min(420px, 80vw);
}

/* 蛋糕底盘 */
.cake-plate {
  position: absolute;
  bottom: -34px;
  width: 360px;
  max-width: 92%;
  height: 36px;
  background: radial-gradient(ellipse at 50% 0%, #FFF6E8 0%, #E8D9C0 70%, #B89E7A 100%);
  border: 4px solid #1a1410;
  border-radius: 50%;
  box-shadow: 0 6px 0 #1a1410, 0 18px 30px rgba(0,0,0,0.35);
  z-index: 1;
}
.plate-shine {
  position: absolute;
  top: 4px; left: 14%;
  width: 30%; height: 6px;
  background: rgba(255,255,255,0.7);
  border-radius: 50%;
}

/* 蛋糕主体（果冻摇晃 + 进入弹跳） */
.cake-wrap {
  position: relative;
  width: 320px;
  max-width: 88%;
  filter: drop-shadow(6px 8px 0 #1a1410) drop-shadow(0 14px 24px rgba(0,0,0,0.18));
  transform-origin: 50% 100%;
  animation:
    cake-enter 0.55s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards,
    cake-jelly 1.6s ease-in-out infinite 0.6s;
  z-index: 2;
}
@keyframes cake-enter {
  0% { transform: translateY(80px) scale(0.4) rotate(-12deg); opacity: 0; }
  60% { transform: translateY(-14px) scale(1.06) rotate(2deg); opacity: 1; }
  100% { transform: translateY(0) scale(1) rotate(0deg); opacity: 1; }
}

/* 果冻摇晃 ── 关键：横向挤压 + 垂直反挤压模拟弹性 */
@keyframes cake-jelly {
  0%, 100% { transform: scale(1, 1) skewX(0deg); }
  20% { transform: scale(1.04, 0.94) skewX(-1deg); }
  40% { transform: scale(0.96, 1.05) skewX(1deg); }
  60% { transform: scale(1.03, 0.96) skewX(-0.6deg); }
  80% { transform: scale(0.98, 1.02) skewX(0.4deg); }
}

/* 每被咬一口，强化果冻反应 */
.cake-wrap.bite-1 { animation: cake-enter 0.55s forwards, cake-bite-shake 0.45s cubic-bezier(0.36, 0, 0.66, -0.56) 0s 1, cake-jelly 1.6s ease-in-out infinite 0.6s; }
.cake-wrap.bite-2 { animation: cake-bite-shake 0.45s cubic-bezier(0.36, 0, 0.66, -0.56) 0s 1, cake-jelly 1.6s ease-in-out infinite 0.5s; }
.cake-wrap.bite-3 { animation: cake-bite-shake 0.45s cubic-bezier(0.36, 0, 0.66, -0.56) 0s 1, cake-jelly 1.6s ease-in-out infinite 0.5s; }
.cake-wrap.bite-4 { animation: cake-bite-shake 0.55s cubic-bezier(0.36, 0, 0.66, -0.56) 0s 1, cake-jelly 1.4s ease-in-out infinite 0.55s; }

@keyframes cake-bite-shake {
  0% { transform: scale(1, 1); }
  18% { transform: scale(1.14, 0.82) translateY(2px) rotate(-2deg); }
  36% { transform: scale(0.86, 1.16) translateY(-6px) rotate(2deg); }
  54% { transform: scale(1.08, 0.92) translateY(0) rotate(-1deg); }
  72% { transform: scale(0.96, 1.04) rotate(0.6deg); }
  100% { transform: scale(1, 1) rotate(0deg); }
}

.cake-svg { width: 100%; display: block; overflow: visible; }

/* 咬痕动画：每个 stage 显示对应数量的圆形 */
.cake-svg .bite { transition: r 0.34s cubic-bezier(0.34, 1.56, 0.64, 1); }
.cake-wrap.bite-1 .cake-svg .bite-1,
.cake-wrap.bite-2 .cake-svg .bite-1, .cake-wrap.bite-2 .cake-svg .bite-2,
.cake-wrap.bite-3 .cake-svg .bite-1, .cake-wrap.bite-3 .cake-svg .bite-2, .cake-wrap.bite-3 .cake-svg .bite-3,
.cake-wrap.bite-4 .cake-svg .bite { r: 32; }
.cake-wrap.bite-4 .cake-svg .bite-4 { r: 38; }

/* 咬痕"内馅"渐显 */
.bite-fillings g { opacity: 0; transition: opacity 0.32s ease 0.06s, transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1); transform-origin: center; transform: scale(0.4); }
.cake-wrap.bite-1 .f-1,
.cake-wrap.bite-2 .f-1, .cake-wrap.bite-2 .f-2,
.cake-wrap.bite-3 .f-1, .cake-wrap.bite-3 .f-2, .cake-wrap.bite-3 .f-3,
.cake-wrap.bite-4 .bite-filling { opacity: 1; transform: scale(1); }

/* ========== 蛋糕屑爆发 ========== */
.crumb-burst {
  position: absolute;
  width: 1px; height: 1px;
  pointer-events: none;
  opacity: 0;
}
.crumb-burst.burst-1 { top: 56%; left: 14%; }
.crumb-burst.burst-2 { top: 42%; right: 10%; }
.crumb-burst.burst-3 { top: 28%; left: 22%; }
.crumb-burst.burst-4 { top: 70%; right: 22%; }
.crumb-burst[data-active="true"] {
  opacity: 1;
  animation: burst-fade 0.6s ease-out forwards;
}
@keyframes burst-fade {
  0% { opacity: 1; }
  100% { opacity: 0; }
}
.crumb {
  position: absolute;
  width: 8px; height: 8px;
  border-radius: 2px;
  background: #FFE8B0;
  border: 1.5px solid #1a1410;
  top: 0; left: 0;
  --tx: 0px; --ty: 0px; --rot: 0deg;
}
.crumb-burst[data-active="true"] .crumb {
  animation: crumb-fly 0.6s cubic-bezier(0.36, 0, 0.66, -0.20) forwards;
}
.crumb.c-1 { background: #FFE8B0; --tx: -28px; --ty: -34px; --rot: 120deg; }
.crumb.c-2 { background: #FF9CB6; --tx: 30px; --ty: -28px; --rot: -100deg; }
.crumb.c-3 { background: #8B5A3A; --tx: -14px; --ty: -42px; --rot: 200deg; }
.crumb.c-4 { background: #FFD32A; --tx: 22px; --ty: -38px; --rot: -180deg; width: 6px; height: 6px; border-radius: 50%; }
.crumb.c-5 { background: #E5547A; --tx: -36px; --ty: -22px; --rot: 90deg; width: 5px; height: 5px; border-radius: 50%; }
.crumb.c-6 { background: #FFF6E8; --tx: 36px; --ty: -16px; --rot: -140deg; }

@keyframes crumb-fly {
  0% { transform: translate(0, 0) rotate(0deg) scale(0.4); opacity: 1; }
  60% { opacity: 1; }
  100% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) scale(1); opacity: 0; }
}

/* ========== 漫画字效 CHOMP/YUM ========== */
.bite-fx { position: absolute; inset: 0; pointer-events: none; }
.fx-text {
  position: absolute;
  font-size: 38px;
  font-weight: 900;
  font-family: 'Arial Black', 'Impact', sans-serif;
  color: #FFD32A;
  text-shadow:
    -3px -3px 0 #1a1410, 3px -3px 0 #1a1410,
    -3px 3px 0 #1a1410, 3px 3px 0 #1a1410,
    6px 6px 0 #FF5783;
  letter-spacing: 1.5px;
  white-space: nowrap;
  animation: fx-pop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
  transform-origin: center;
}
.fx-pos-1 { top: 56%; left: 6%; transform: rotate(-15deg); }
.fx-pos-2 { top: 38%; right: 4%; transform: rotate(12deg); }
.fx-pos-3 { top: 22%; left: 14%; transform: rotate(-8deg); }
.fx-pos-4 { top: 72%; right: 12%; transform: rotate(8deg); font-size: 44px; color: #FF5783; text-shadow:
    -3px -3px 0 #1a1410, 3px -3px 0 #1a1410,
    -3px 3px 0 #1a1410, 3px 3px 0 #1a1410,
    6px 6px 0 #FFD32A; }
@keyframes fx-pop {
  0% { transform: scale(0.2) rotate(var(--r, 0deg)); opacity: 0; }
  35% { transform: scale(1.25) rotate(var(--r, 0deg)); opacity: 1; }
  60% { transform: scale(0.95) rotate(var(--r, 0deg)); opacity: 1; }
  100% { transform: scale(1) rotate(var(--r, 0deg)); opacity: 0; }
}
.fx-pos-1 { --r: -15deg; }
.fx-pos-2 { --r: 12deg; }
.fx-pos-3 { --r: -8deg; }
.fx-pos-4 { --r: 8deg; }

/* ========== 进度蜡烛 ========== */
.progress-candles {
  position: relative;
  margin-top: 60px;
  display: flex;
  gap: 14px;
  z-index: 4;
}
.candle {
  position: relative;
  width: 14px;
  height: 32px;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.candle .stick {
  width: 14px; height: 24px;
  background: repeating-linear-gradient(0deg, #FF5783 0 6px, #FFF 6px 12px);
  border: 2.5px solid #1a1410;
  border-radius: 4px;
  margin-top: auto;
}
.candle .flame {
  width: 8px; height: 12px;
  background: radial-gradient(ellipse at 50% 80%, #FFD32A 0%, #FF8800 60%, transparent 100%);
  border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
  margin-bottom: -2px;
  opacity: 0;
  transform: scale(0);
  transition: opacity 0.24s ease, transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.candle.on .flame {
  opacity: 1;
  transform: scale(1);
  animation: flame-flicker 0.8s ease-in-out infinite;
}
@keyframes flame-flicker {
  0%, 100% { transform: scale(1) rotate(-2deg); }
  50% { transform: scale(1.12, 0.94) rotate(2deg); }
}

/* ========== 底部加载条 ========== */
.bottom-loader {
  position: absolute;
  bottom: 8vh;
  left: 50%;
  transform: translateX(-50%);
  z-index: 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: min(380px, 80vw);
}
.loader-track {
  width: 100%;
  height: 14px;
  background: #FFF;
  border: 3px solid #1a1410;
  border-radius: 20px;
  box-shadow: 3px 3px 0 #1a1410;
  overflow: hidden;
  position: relative;
}
.loader-fill {
  height: 100%;
  background: linear-gradient(90deg, #FFD32A, #FF5783, #7E3AC1);
  background-size: 200% 100%;
  border-radius: 20px;
  transition: width 0.36s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  animation: loader-shine 1.4s linear infinite;
  box-shadow: inset 0 -3px 0 rgba(0,0,0,0.18), inset 0 2px 0 rgba(255,255,255,0.4);
}
@keyframes loader-shine {
  0% { background-position: 0% 50%; }
  100% { background-position: 200% 50%; }
}
.loader-text {
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 3px;
  color: #1a1410;
  text-shadow: 1.5px 1.5px 0 #FFF;
  text-transform: uppercase;
}

/* ========== 退场动画 ========== */
.is-finishing .cake-wrap {
  animation: cake-eaten 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) forwards !important;
}
@keyframes cake-eaten {
  0% { transform: scale(1) rotate(0deg); opacity: 1; }
  40% { transform: scale(1.16) rotate(4deg); opacity: 1; }
  100% { transform: scale(0.6) rotate(-8deg) translateY(20px); opacity: 0; }
}
.is-finishing .top-banner,
.is-finishing .bottom-loader,
.is-finishing .progress-candles,
.is-finishing .floating-deco,
.is-finishing .cake-plate {
  animation: misc-fade 0.35s ease-out forwards;
}
@keyframes misc-fade {
  to { opacity: 0; transform: translateY(14px) scale(0.92); }
}

/* ========== 移动端适配 ========== */
@media (max-width: 480px) {
  .banner-text { font-size: 22px; padding: 8px 20px; }
  .banner-sub { font-size: 9px; padding: 2px 10px; }
  .cake-wrap { width: 260px; }
  .fx-text { font-size: 30px; }
  .fx-pos-4 { font-size: 36px; }
}

/* ========== 减少动画偏好 ========== */
@media (prefers-reduced-motion: reduce) {
  .cake-wrap,
  .cake-wrap.bite-1, .cake-wrap.bite-2, .cake-wrap.bite-3, .cake-wrap.bite-4 {
    animation: cake-enter 0.4s forwards !important;
  }
  .deco-item, .bg-stripes, .candle.on .flame, .loader-fill { animation: none !important; }
}
</style>