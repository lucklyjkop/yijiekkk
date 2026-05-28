<template>
  <div class="intro-container" :class="{ 'fade-out': isFading }">
    <!-- 启动引导页 - 单向门 -->
    <div v-if="!hasStarted" class="start-screen" @click="handleStart">
      <div class="door-scene" :class="{ 'scene-active': isOpening }">
        <!-- 光线溢出效果（照亮周围环境） -->
        <div class="light-spill"></div>
        
        <!-- 门框（固定）-->
        <div class="door-frame-outer">
          <!-- 3D 门框内壁 -->
          <div class="frame-face frame-top"></div>
          <div class="frame-face frame-right"></div>
          <div class="frame-face frame-left"></div>
          <div class="frame-face frame-bottom"></div>

          <!-- 门缝漏光（门未开时闪烁） -->
          <div class="gap-light-container" :class="{ 'stop-flicker': isOpening }">
            <div class="gap-light light-top"></div>
            <div class="gap-light light-right"></div>
            <div class="gap-light light-bottom"></div>
            <div class="gap-light light-left"></div>
          </div>

          <!-- 门背后的光（只在门框范围内显示） -->
          <div class="door-light-source"></div>
          
          <!-- 门板（旋转容器） -->
          <div class="door-panel">
            <div class="door-face door-front">
              <div class="door-handle"></div>
              <div class="door-decoration"></div>
            </div>
            <div class="door-face door-back"></div>
            <div class="door-face door-left"></div>
            <div class="door-face door-right"></div>
            <div class="door-face door-top"></div>
            <div class="door-face door-bottom"></div>
          </div>
        </div>
        
        <!-- 光线射线效果 -->
        <div class="light-rays"></div>
      </div>
      
      <div class="start-hint" :class="{ 'fade-hint': isOpening }">
        <div class="hint-glow"></div>
      </div>
    </div>

    <!-- Logo 动画页 -->
    <div v-else class="logo-scene">
      <div class="light-explosion"></div>
      
      <div class="logo-wrapper">
        <div class="deco-line line-left">
          <div class="line-glow"></div>
        </div>
        <div class="logo-text-container">
          <span
            v-for="(char, index) in text"
            :key="index"
            class="char"
            :style="{ animationDelay: (0.5 + index * 0.1) + 's' }"
          >
            {{ char }}
          </span>
        </div>
        <div class="deco-line line-right">
          <div class="line-glow"></div>
        </div>
      </div>
      
      <div class="logo-subtitle">
        <span class="sub-deco">✦</span>
        <span class="sub-text">ADVENTURE BEGINS</span>
        <span class="sub-deco">✦</span>
      </div>
      
      <div class="logo-border-box">
        <div class="border-corner tl"></div>
        <div class="border-corner tr"></div>
        <div class="border-corner bl"></div>
        <div class="border-corner br"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { soundManager } from '../utils/sound'

const text = 'LUCKLYJKOP'.split('')
const emit = defineEmits(['finish'])
const isFading = ref(false)
const hasStarted = ref(false)
const isOpening = ref(false)

function handleStart() {
  if (isOpening.value) return
  
  isOpening.value = true
  soundManager.init()
  soundManager.playClick()
  
  // 请求全屏
  requestFullscreen()
  
  // 开门动画持续时间后切换到文字
  setTimeout(() => {
    hasStarted.value = true
    playLogoAnimation()
  }, 1500)
}

function requestFullscreen() {
  const elem = document.documentElement
  
  if (elem.requestFullscreen) {
    elem.requestFullscreen().catch(() => {
      // 用户拒绝或浏览器不支持，静默处理
    })
  } else if (elem.webkitRequestFullscreen) {
    // Safari
    elem.webkitRequestFullscreen()
  } else if (elem.msRequestFullscreen) {
    // IE/Edge
    elem.msRequestFullscreen()
  }
}

function playLogoAnimation() {
  // 播放文字音效
  text.forEach((_, index) => {
    setTimeout(() => {
      if (!isFading.value) {
        soundManager.playIntroChar()
      }
    }, 500 + index * 100)
  })

  // 动画结束后淡出
  setTimeout(() => {
    if (!isFading.value) {
      startFadeOut()
    }
  }, 3500)
}

function startFadeOut() {
  isFading.value = true
  setTimeout(() => {
    emit('finish')
  }, 800)
}
</script>

<style scoped>
.intro-container {
  position: fixed;
  inset: 0;
  background: #000;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  transition: opacity 0.8s ease;
  overflow: hidden;
}

.intro-container.fade-out {
  opacity: 0;
  pointer-events: none;
}

/* 单向门场景 */
.door-scene {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  perspective: 1200px;
  overflow: hidden;
  background: #000;
}

/* 门框（固定容器） */
.door-frame-outer {
  position: relative;
  width: 320px;
  height: 520px;
  z-index: 10;
  background: transparent;
  perspective: 1000px;
  transform-style: preserve-3d;
  box-shadow: 0 0 80px rgba(0,0,0,1);
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 3D 门框内壁 */
.frame-face {
  position: absolute;
  background: #080808;
  border: 1px solid #1a1a1a;
  box-shadow: inset 0 0 20px rgba(0,0,0,0.8);
}

.frame-top {
  width: 100%;
  height: 40px;
  top: 0;
  transform-origin: top;
  transform: rotateX(-90deg);
  z-index: 2;
}

.frame-bottom {
  width: 100%;
  height: 40px;
  bottom: 0;
  transform-origin: bottom;
  transform: rotateX(90deg);
  z-index: 2;
}

.frame-left {
  width: 40px;
  height: 100%;
  left: 0;
  transform-origin: left;
  transform: rotateY(90deg);
  z-index: 2;
}

.frame-right {
  width: 40px;
  height: 100%;
  right: 0;
  transform-origin: right;
  transform: rotateY(-90deg);
  z-index: 2;
}

/* 门缝漏光效果 */
.gap-light-container {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
}

.gap-light {
  position: absolute;
  background: rgba(255, 255, 255, 0.8);
  box-shadow: 0 0 15px rgba(255, 255, 255, 0.6), 0 0 30px rgba(255, 215, 0, 0.4);
  opacity: 0;
  animation: lightFlicker 3s infinite alternate;
}

.stop-flicker .gap-light {
  animation: none;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.light-left {
  left: 0;
  top: 2%;
  bottom: 2%;
  width: 2px;
  transform: translateX(-1px);
}

.light-right {
  right: 0;
  top: 2%;
  bottom: 2%;
  width: 2px;
  transform: translateX(1px);
}

.light-top {
  top: 0;
  left: 2%;
  right: 2%;
  height: 2px;
  transform: translateY(-1px);
}

.light-bottom {
  bottom: 0;
  left: 2%;
  right: 2%;
  height: 2px;
  transform: translateY(1px);
}

@keyframes lightFlicker {
  0%, 100% { opacity: 0.1; filter: blur(2px); }
  10% { opacity: 0.3; filter: blur(3px); }
  20% { opacity: 0.1; filter: blur(2px); }
  30% { opacity: 0.6; filter: blur(4px); box-shadow: 0 0 25px rgba(255, 255, 255, 0.9); }
  35% { opacity: 0.2; }
  40% { opacity: 0.4; }
  50% { opacity: 0.1; }
  60% { opacity: 0.5; filter: blur(3px); }
  70% { opacity: 0.2; }
  80% { opacity: 0.4; }
  90% { opacity: 0.1; }
}

/* 门背后的光（隐藏在门板后） */
.door-light-source {
  position: absolute;
  inset: 10px; /* 稍微缩小，藏在门框内 */
  background: #fff;
  z-index: 1;
  box-shadow: inset 0 0 50px rgba(255, 255, 255, 0.8);
  transform: translateZ(-20px); /* 推远一点 */
}

/* 门板（旋转容器） */
.door-panel {
  position: absolute;
  inset: 4px; /* 给门缝留出空间 */
  transform-style: preserve-3d;
  transform-origin: right center; /* 右侧为轴 */
  transition: transform 2.5s cubic-bezier(0.2, 0.8, 0.2, 1);
  z-index: 5;
}

/* 门板各个面通用样式 */
.door-face {
  position: absolute;
  backface-visibility: visible;
  background: #1a1a1a;
  border: 1px solid #000;
}

/* 正面 */
.door-front {
  width: 100%;
  height: 100%;
  transform: translateZ(10px);
  background: linear-gradient(135deg, #222 0%, #111 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 背面 */
.door-back {
  width: 100%;
  height: 100%;
  transform: rotateY(180deg) translateZ(10px);
  background: #0f0f0f;
}

/* 左侧面 (开门时可见的厚度面) */
.door-left {
  width: 20px;
  height: 100%;
  left: -10px;
  transform: rotateY(-90deg);
  background: #111;
  border-right: 1px solid #333;
}

/* 右侧面 (轴侧) */
.door-right {
  width: 20px;
  height: 100%;
  right: -10px;
  transform: rotateY(90deg);
  background: #000;
}

/* 顶面 */
.door-top {
  width: 100%;
  height: 20px;
  top: -10px;
  transform: rotateX(90deg);
  background: #111;
}

/* 底面 */
.door-bottom {
  width: 100%;
  height: 20px;
  bottom: -10px;
  transform: rotateX(-90deg);
  background: #111;
}

/* 门把手 */
.door-handle {
  position: absolute;
  left: 20px;
  top: 50%;
  transform: translateY(-50%) translateZ(2px);
  width: 12px;
  height: 80px;
  background: linear-gradient(90deg, #444, #222);
  border-radius: 2px;
  box-shadow: -2px 2px 4px rgba(0,0,0,0.8);
  transition: all 0.3s ease;
}

/* 门上的装饰凹凸感 */
.door-decoration {
  position: absolute;
  top: 40px;
  bottom: 40px;
  left: 40px;
  right: 40px;
  border: 2px solid #000;
  box-shadow: 
    inset 2px 2px 2px rgba(0,0,0,0.8),
    inset -1px -1px 1px rgba(255,255,255,0.05);
  background: linear-gradient(135deg, #1d1d1d 0%, #151515 100%);
}

.start-screen:hover .door-handle {
  background: linear-gradient(90deg, #555, #333);
  box-shadow: 0 0 10px rgba(255, 255, 255, 0.1), -2px 2px 4px rgba(0,0,0,0.8);
}

/* 光线溢出效果 */
.light-spill {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 400px;
  height: 600px;
  background: radial-gradient(ellipse at center, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) 70%);
  opacity: 0;
  z-index: 5;
  pointer-events: none;
  transition: opacity 1s ease, width 2s ease, height 2s ease;
}

.scene-active .light-spill {
  opacity: 1;
  width: 100vw;
  height: 100vh;
}

/* 光线射线效果 */
.light-rays {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 320px;
  height: 520px;
  background:
    linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.1) 50%, transparent 100%),
    linear-gradient(45deg, transparent 40%, rgba(255,255,255,0.05) 50%, transparent 60%),
    linear-gradient(-45deg, transparent 40%, rgba(255,255,255,0.05) 50%, transparent 60%);
  opacity: 0;
  z-index: 6;
  pointer-events: none;
  transition: opacity 0.5s ease 0.3s, transform 2s ease;
}

.scene-active .light-rays {
  opacity: 1;
  transform: translate(-50%, -50%) scale(3);
}

/* 开门动画 */
.scene-active .door-panel {
  /* 向后推开 (负角度 + perspective) */
  transform: perspective(1200px) rotateY(-100deg);
}

/* 门背后的光在开门时变亮 */
.scene-active .door-light-source {
  box-shadow: inset 0 0 100px rgba(255, 255, 255, 1), 0 0 100px rgba(255, 255, 255, 0.8);
}

/* 提示文字 */
.start-hint {
  position: absolute;
  bottom: 15%;
  z-index: 20;
  display: flex;
  flex-direction: column;
  align-items: center;
  transition: opacity 0.5s ease;
}

.fade-hint {
  opacity: 0;
  pointer-events: none;
}

/* 光爆效果 */
.light-explosion {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 100vw;
  height: 100vh;
  background: radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(255,255,255,0) 70%);
  opacity: 0;
  animation: explosion 1s ease-out forwards;
  pointer-events: none;
  z-index: 4;
}

@keyframes explosion {
  0% { opacity: 1; transform: translate(-50%, -50%) scale(0.1); }
  100% { opacity: 0; transform: translate(-50%, -50%) scale(2); }
}

/* Logo 样式 */
.logo-scene {
  position: relative;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
}

.logo-wrapper {
  display: flex;
  align-items: center;
  gap: 32px;
  position: relative;
  z-index: 2;
}

.deco-line {
  height: 1px;
  width: 120px;
  background: linear-gradient(90deg, transparent, #d4a853, transparent);
  opacity: 0;
  position: relative;
  animation: fadeInLine 1.5s ease forwards 0.8s;
}

.line-glow {
  position: absolute;
  top: 50%;
  left: 0;
  width: 100%;
  height: 2px;
  background: inherit;
  filter: blur(2px);
  transform: translateY(-50%);
}

@keyframes fadeInLine {
  from { opacity: 0; width: 0; }
  to { opacity: 0.8; width: 120px; }
}

.logo-text-container {
  display: flex;
  gap: 8px;
}

.char {
  display: inline-block;
  font-family: "Cinzel", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  font-size: 72px;
  font-weight: 400;
  letter-spacing: 6px;
  opacity: 0;
  transform: translateY(20px) scale(0.9);
  animation: charIn 1.2s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  
  /* 优化后的金色渐变 */
  color: #fff; /* 回退颜色 */
  background: linear-gradient(180deg, #ffffff 0%, #f0d89a 40%, #d4a853 80%, #9a7a3a 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  
  /* 更精致的阴影和发光 */
  text-shadow: 0 0 30px rgba(212, 168, 83, 0.3);
  filter: drop-shadow(0 0 10px rgba(212, 168, 83, 0.4));
}

.logo-subtitle {
  display: flex;
  align-items: center;
  gap: 16px;
  font-family: 'Cinzel', serif;
  font-size: 14px;
  letter-spacing: 8px;
  color: #a88d58;
  text-transform: uppercase;
  opacity: 0;
  transform: translateY(10px);
  animation: subTitleIn 1.5s ease forwards 1.8s;
}

.sub-deco {
  color: #d4a853;
  font-size: 10px;
  opacity: 0.6;
}

/* 边框盒子 */
.logo-border-box {
  position: absolute;
  top: -40px;
  bottom: -40px;
  left: -60px;
  right: -60px;
  pointer-events: none;
  opacity: 0;
  animation: borderIn 2s ease forwards 1.2s;
}

@keyframes borderIn {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}

.border-corner {
  position: absolute;
  width: 20px;
  height: 20px;
  border: 1px solid #d4a853;
  transition: all 0.3s ease;
}

.tl { top: 0; left: 0; border-right: none; border-bottom: none; }
.tr { top: 0; right: 0; border-left: none; border-bottom: none; }
.bl { bottom: 0; left: 0; border-right: none; border-top: none; }
.br { bottom: 0; right: 0; border-left: none; border-top: none; }

@keyframes charIn {
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes subTitleIn {
  to {
    opacity: 0.8;
    transform: translateY(0);
  }
}

/* ===== 移动端响应式适配 ===== */
@media (max-width: 768px) {
  .logo-wrapper {
    gap: 16px;
  }
  
  .deco-line {
    width: 60px;
  }
  
  @keyframes fadeInLine {
    from { opacity: 0; width: 0; }
    to { opacity: 0.8; width: 60px; }
  }
  
  .logo-text-container {
    gap: 4px;
  }
  
  .char {
    font-size: 42px;
    letter-spacing: 3px;
  }
  
  .logo-subtitle {
    font-size: 11px;
    letter-spacing: 4px;
    gap: 10px;
  }
  
  .sub-deco {
    font-size: 8px;
  }
  
  .logo-border-box {
    top: -25px;
    bottom: -25px;
    left: -30px;
    right: -30px;
  }
  
  .border-corner {
    width: 14px;
    height: 14px;
  }
}

/* 超小屏幕适配 (iPhone SE 等) */
@media (max-width: 375px) {
  .logo-wrapper {
    gap: 10px;
  }
  
  .deco-line {
    width: 40px;
  }
  
  @keyframes fadeInLine {
    from { opacity: 0; width: 0; }
    to { opacity: 0.8; width: 40px; }
  }
  
  .logo-text-container {
    gap: 2px;
  }
  
  .char {
    font-size: 32px;
    letter-spacing: 2px;
  }
  
  .logo-subtitle {
    font-size: 9px;
    letter-spacing: 3px;
    gap: 8px;
  }
  
  .sub-deco {
    font-size: 7px;
  }
  
  .logo-border-box {
    top: -20px;
    bottom: -20px;
    left: -20px;
    right: -20px;
  }
  
  .border-corner {
    width: 12px;
    height: 12px;
  }
}

/* 中等屏幕适配 (大手机/小平板) */
@media (min-width: 376px) and (max-width: 480px) {
  .logo-wrapper {
    gap: 14px;
  }
  
  .deco-line {
    width: 50px;
  }
  
  @keyframes fadeInLine {
    from { opacity: 0; width: 0; }
    to { opacity: 0.8; width: 50px; }
  }
  
  .logo-text-container {
    gap: 3px;
  }
  
  .char {
    font-size: 36px;
    letter-spacing: 2px;
  }
  
  .logo-subtitle {
    font-size: 10px;
    letter-spacing: 4px;
    gap: 8px;
  }
}
</style>