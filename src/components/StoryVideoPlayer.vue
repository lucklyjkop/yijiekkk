<template>
  <Transition name="fade">
    <div v-if="visible" class="player-overlay" @click.self="$emit('close')">
      <div class="player-modal">
        <div class="player-header">
          <div class="header-title">
             <i class="fas fa-film"></i>
             <span>{{ title }}</span>
          </div>
          <button class="close-btn" @click="$emit('close')">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="player-body">
          <video 
            ref="videoRef"
            :src="videoUrl" 
            controls 
            autoplay 
            playsinline
            class="video-element"
          ></video>
        </div>
        <div class="player-footer">
           <p class="prompt-text">{{ prompt }}</p>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  visible: Boolean,
  videoUrl: String,
  title: String,
  prompt: String
})

const emit = defineEmits(['close'])
const videoRef = ref(null)

watch(() => props.visible, (val) => {
  if (!val && videoRef.value) {
    videoRef.value.pause()
  }
})
</script>

<style scoped>
.player-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  backdrop-filter: blur(5px);
}

.player-modal {
  width: 90%;
  max-width: 1000px;
  background: #1a1a1a;
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0,0,0,0.5);
}

.player-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 15px;
  background: rgba(255, 255, 255, 0.05);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.header-title {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #d4a853;
  font-weight: bold;
}

.close-btn {
  background: transparent;
  border: none;
  color: #fff;
  cursor: pointer;
  font-size: 18px;
  opacity: 0.7;
}
.close-btn:hover { opacity: 1; }

.player-body {
  background: #000;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 300px;
}

.video-element {
  max-width: 100%;
  max-height: 70vh;
}

.player-footer {
  padding: 15px;
  background: rgba(20, 20, 20, 0.95);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.prompt-text {
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  max-height: 60px;
  overflow-y: auto;
  margin: 0;
  font-family: monospace;
}

.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>