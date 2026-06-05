<template>
  <Transition name="float-ball-fade">
    <div
      v-if="visible"
      class="update-float-ball"
      :style="ballStyle"
      @pointerdown="onPointerDown"
      @click="onClick"
    >
      <svg class="progress-ring" viewBox="0 0 48 48">
        <circle class="ring-bg" cx="24" cy="24" r="20" />
        <circle
          class="ring-fill"
          cx="24" cy="24" r="20"
          :stroke-dasharray="circumference"
          :stroke-dashoffset="dashOffset"
        />
      </svg>
      <div class="ball-icon">
        <i v-if="phase === 'applying'" class="fas fa-circle-notch fa-spin"></i>
        <i v-else-if="phase === 'done'" class="fas fa-check"></i>
        <i v-else-if="phase === 'error'" class="fas fa-exclamation"></i>
        <i v-else class="fas fa-download"></i>
      </div>
      <span v-if="phase === 'downloading'" class="ball-percent">{{ progress }}%</span>
      <span v-if="downloadCount > 0" class="ball-download-count">
        {{ downloadCountText }}
      </span>
    </div>
  </Transition>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  visible: { type: Boolean, default: false },
  progress: { type: Number, default: 0 },
  phase: { type: String, default: 'downloading' },
  downloadCount: { type: Number, default: 0 }
})

const emit = defineEmits(['click'])

const R = 20
const circumference = 2 * Math.PI * R
const dashOffset = computed(() => {
  const p = Math.max(0, Math.min(100, props.progress))
  return circumference * (1 - p / 100)
})

const downloadCountText = computed(() => `${Math.max(0, Number(props.downloadCount) || 0)}人下载中`)

// 拖拽支持
const posX = ref(null)
const posY = ref(null)
let dragging = false
let startX = 0, startY = 0, origX = 0, origY = 0

const ballStyle = computed(() => {
  if (posX.value !== null && posY.value !== null) {
    return { left: posX.value + 'px', top: posY.value + 'px', right: 'auto', bottom: 'auto' }
  }
  return {}
})

function onPointerDown(e) {
  dragging = false
  startX = e.clientX
  startY = e.clientY
  const el = e.currentTarget
  const rect = el.getBoundingClientRect()
  origX = rect.left
  origY = rect.top
  
  const onMove = (ev) => {
    const dx = ev.clientX - startX
    const dy = ev.clientY - startY
    if (!dragging && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
      dragging = true
    }
    if (dragging) {
      posX.value = Math.max(0, Math.min(window.innerWidth - 56, origX + dx))
      posY.value = Math.max(0, Math.min(window.innerHeight - 56, origY + dy))
    }
  }
  const onUp = () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
}

function onClick() {
  if (!dragging) {
    emit('click')
  }
  dragging = false
}
</script>

<style scoped>
.update-float-ball {
  position: fixed;
  right: 16px;
  bottom: 100px;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: rgba(20, 18, 15, 0.85);
  border: 2px solid rgba(212, 168, 83, 0.6);
  box-shadow: 0 4px 16px rgba(0,0,0,0.3), 0 0 20px rgba(212, 168, 83, 0.15);
  z-index: 210;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  user-select: none;
  touch-action: none;
  transition: box-shadow 0.2s, border-color 0.2s;
}

.update-float-ball:active {
  border-color: rgba(212, 168, 83, 0.9);
  box-shadow: 0 4px 16px rgba(0,0,0,0.3), 0 0 30px rgba(212, 168, 83, 0.3);
}

.progress-ring {
  position: absolute;
  inset: -2px;
  width: calc(100% + 4px);
  height: calc(100% + 4px);
  transform: rotate(-90deg);
}

.ring-bg {
  fill: none;
  stroke: rgba(255, 255, 255, 0.08);
  stroke-width: 3;
}

.ring-fill {
  fill: none;
  stroke: #d4a853;
  stroke-width: 3;
  stroke-linecap: round;
  transition: stroke-dashoffset 0.3s ease;
}

.ball-icon {
  font-size: 16px;
  color: #d4a853;
  z-index: 1;
}

.ball-percent {
  position: absolute;
  bottom: -18px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 10px;
  color: #d4a853;
  background: rgba(20, 18, 15, 0.8);
  padding: 1px 6px;
  border-radius: 8px;
  white-space: nowrap;
  font-family: 'Courier New', monospace;
  border: 1px solid rgba(212, 168, 83, 0.3);
}

.ball-download-count {
  position: absolute;
  left: 50%;
  bottom: -40px;
  transform: translateX(-50%);
  min-width: 68px;
  padding: 3px 8px;
  border-radius: 10px;
  border: 1px solid rgba(64, 196, 144, 0.35);
  background: rgba(13, 24, 20, 0.88);
  color: #8ee6bd;
  font-size: 10px;
  line-height: 1;
  white-space: nowrap;
  text-align: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.24);
}

.float-ball-fade-enter-active,
.float-ball-fade-leave-active {
  transition: all 0.3s ease;
}
.float-ball-fade-enter-from {
  opacity: 0;
  transform: scale(0.5);
}
.float-ball-fade-leave-to {
  opacity: 0;
  transform: scale(0.5);
}
</style>
