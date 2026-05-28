<template>
  <Transition name="popup-fade">
    <div v-if="visible" class="api-loading-popup fantasy-theme" :class="{ 'is-disabled': disabled }" @click="$emit('cancel')">
      <div class="popup-content">
        <div class="loading-icon-container">
          <div class="carriage-icon">
            <i class="fas fa-horse-head horse"></i>
            <i class="fas fa-dharmachakra wheel"></i>
            <div class="dust-particles"></div>
          </div>
        </div>
        <div class="text-container">
          <span class="popup-text">{{ text }}</span>
        </div>
        <button class="close-btn" @click.stop="$emit('cancel')">
          <i class="fas fa-times"></i>
        </button>
      </div>
      <div class="progress-bar">
        <div class="progress-fill"></div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
defineProps({
  visible: Boolean,
  text: {
    type: String,
    default: '正在处理...'
  },
  disabled: {
    type: Boolean,
    default: false
  }
})

defineEmits(['cancel'])
</script>

<style scoped>
.api-loading-popup {
  position: relative;
  min-width: 200px;
  cursor: pointer;
  overflow: hidden;
  transition: opacity 0.24s ease, transform 0.24s ease;
  margin-bottom: 10px;
  pointer-events: auto;
  contain: layout paint;
}

.api-loading-popup.is-disabled {
  opacity: 0.55;
  filter: grayscale(0.78);
}

/* Fantasy Theme Styles */
.api-loading-popup.fantasy-theme {
  background: #f3e5ce url('https://www.transparenttextures.com/patterns/cream-paper.png');
  border: 2px solid #8c7356;
  border-radius: 8px;
  box-shadow: 
    0 10px 25px rgba(0, 0, 0, 0.5),
    inset 0 0 20px rgba(139, 115, 85, 0.1);
}

.popup-content {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
}

.loading-icon-container {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(198, 166, 100, 0.2);
  border-radius: 50%;
  border: 1px dashed #c6a664;
}

.carriage-icon {
  position: relative;
  width: 24px;
  height: 24px;
}

.horse {
  position: absolute;
  top: 0;
  left: 0;
  font-size: 18px;
  color: #8d5524;
  animation: gallop 0.6s ease-in-out infinite alternate;
  z-index: 2;
}

.wheel {
  position: absolute;
  bottom: -2px;
  right: -2px;
  font-size: 12px;
  color: #5e5044;
  animation: spin 1s linear infinite;
  z-index: 1;
}

.dust-particles {
  position: absolute;
  bottom: 0;
  left: -10px;
  width: 100%;
  height: 2px;
  background: transparent;
}

.dust-particles::after {
  content: '...';
  position: absolute;
  right: 0;
  color: #c6a664;
  font-size: 10px;
  animation: dust 1s infinite linear;
  opacity: 0;
}

.text-container {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.popup-title {
  font-size: 10px;
  color: #8c7356;
  font-weight: bold;
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: 2px;
}

.popup-text {
  font-size: 14px;
  color: #3d342b;
  font-family: 'Noto Serif SC', serif;
  font-weight: bold;
}

.close-btn {
  background: transparent;
  border: none;
  color: #8c7356;
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  opacity: 0.6;
}

.close-btn:hover {
  color: #a63d40;
  opacity: 1;
  transform: rotate(90deg);
}

.progress-bar {
  height: 3px;
  background: rgba(140, 115, 86, 0.1);
  width: 100%;
  margin-top: -3px; /* Pull up to overlay bottom border slightly */
}

.progress-fill {
  height: 100%;
  background: #c6a664;
  width: 100%;
  animation: progress-indeterminate 1.5s infinite linear;
  transform-origin: left;
}

.api-loading-popup.is-disabled .progress-fill {
  background: rgba(140, 115, 86, 0.45);
  animation: none;
}

.api-loading-popup.is-disabled .horse,
.api-loading-popup.is-disabled .wheel,
.api-loading-popup.is-disabled .dust-particles::after {
  animation-play-state: paused;
}

@keyframes progress-indeterminate {
  0% { transform: scaleX(0); }
  50% { transform: scaleX(0.5); }
  100% { transform: scaleX(1); transform-origin: right; }
}

@keyframes gallop {
  0% { transform: translateY(0) rotate(0deg); }
  100% { transform: translateY(-3px) rotate(-5deg); }
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@keyframes dust {
  0% { transform: translateX(0); opacity: 0.8; }
  100% { transform: translateX(-10px); opacity: 0; }
}

@media (max-width: 768px) {
  .api-loading-popup {
    min-width: 172px;
    width: auto;
    margin-bottom: 8px;
  }

  .api-loading-popup.is-disabled {
    filter: none;
  }

  .horse {
    animation-duration: 1s;
  }

  .wheel {
    animation-duration: 1.8s;
  }

  .dust-particles::after {
    animation: none;
    opacity: 0.35;
  }

  .progress-fill {
    animation-duration: 2.2s;
  }
}

.popup-fade-enter-active,
.popup-fade-leave-active {
  transition: opacity 0.24s ease, transform 0.24s ease;
}

.popup-fade-enter-from,
.popup-fade-leave-to {
  opacity: 0;
  transform: translateX(12px);
}
</style>