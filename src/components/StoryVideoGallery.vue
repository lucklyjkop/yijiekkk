<template>
  <Transition name="fade">
    <div v-if="visible" class="gallery-overlay" @click.self="$emit('close')">
      <div class="gallery-modal">
        <div class="gallery-header">
          <div class="header-title">
             <i class="fas fa-images"></i>
             <span>视频画廊</span>
          </div>
          <button class="close-btn" @click="$emit('close')">
            <i class="fas fa-times"></i>
          </button>
        </div>
        <div class="gallery-body">
           <div v-if="videoTasks.length === 0" class="empty-hint">
              暂无视频记录
           </div>
           <div v-else class="video-grid">
              <div v-for="task in sortedTasks" :key="task.id" class="video-card">
                 <div class="card-status" :class="task.status">
                    <i :class="getStatusIcon(task.status)"></i>
                    {{ getStatusLabel(task.status) }}
                 </div>
                 <div class="card-content">
                    <div class="layer-label">{{ getTaskTitle(task) }}</div>
                    <div class="prompt-excerpt">{{ (task.originalText || '').substring(0, 50) }}...</div>
                 </div>
                 <div class="card-actions">
                    <button v-if="task.status === 'succeeded' || task.status === 'cached'" class="action-btn play" @click="playVideo(task)" title="播放">
                       <i class="fas fa-play"></i>
                    </button>
                    <button v-if="task.status === 'failed'" class="action-btn retry" @click="retryTask(task)" title="重试">
                       <i class="fas fa-redo"></i>
                    </button>
                    <button class="action-btn delete" @click="deleteTask(task)" title="删除">
                       <i class="fas fa-trash"></i>
                    </button>
                 </div>
              </div>
           </div>
        </div>
      </div>
      
      <!-- Internal Player -->
      <StoryVideoPlayer 
        :visible="showPlayer"
        :videoUrl="currentPlayerUrl"
        :title="currentPlayerTitle"
        :prompt="currentPlayerPrompt"
        @close="showPlayer = false"
      />
    </div>
  </Transition>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useStoryVideo } from '../composables/useStoryVideo'
import { useAppStore } from '../stores/appStore'
import StoryVideoPlayer from './StoryVideoPlayer.vue'
import { videoDb } from '../utils/videoDb'
import { useDialog } from '../composables/useDialog'

const props = defineProps({
  visible: Boolean
})

const emit = defineEmits(['close'])
const store = useAppStore()
const { videoTasks, getPlaybackUrl, generateVideoForLayer } = useStoryVideo()
const dialog = useDialog()

const showPlayer = ref(false)
const currentPlayerUrl = ref('')
const currentPlayerTitle = ref('')
const currentPlayerPrompt = ref('')

const sortedTasks = computed(() => {
  return [...videoTasks.value].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
})

function getStatusIcon(status) {
  if (status === 'succeeded' || status === 'cached') return 'fas fa-check-circle'
  if (status === 'failed') return 'fas fa-exclamation-circle'
  return 'fas fa-spinner fa-spin'
}

function getStatusLabel(status) {
  const map = {
    pending: '等待中',
    submitted: '已提交',
    queued: '排队中',
    running: '生成中',
    succeeded: '已完成',
    cached: '已缓存',
    failed: '失败',
    expired: '已过期',
    cancelled: '已取消'
  }
  return map[status] || status
}
function getTaskTitle(task) {
  if ((task.logIndex || 0) < 0) {
    const text = task.originalText || task.prompt || '';
    return text.substring(0, 10) + (text.length > 10 ? '...' : '');
  }
  return `第 ${(task.logIndex || 0) + 1} 层`;
}


async function playVideo(task) {
  const url = await getPlaybackUrl(task)
  if (url) {
    currentPlayerUrl.value = url
    currentPlayerTitle.value = getTaskTitle(task)
    currentPlayerPrompt.value = task.prompt
    showPlayer.value = true
  }
}

async function deleteTask(task) {
  const confirmed = await dialog.confirm('确定要删除此视频记录吗？')
  if (!confirmed) return
  
  // Delete blob
  if (task.videoBlobKey) {
     await videoDb.deleteBlob(task.videoBlobKey)
  }
  
  // Remove from store
  const idx = store.storyVideoTasks.findIndex(t => t.id === task.id)
  if (idx !== -1) {
     store.storyVideoTasks.splice(idx, 1)
     store.saveGame()
  }
}

async function retryTask(task) {
   const idx = store.storyVideoTasks.findIndex(t => t.id === task.id)
   if (idx !== -1) {
      store.storyVideoTasks.splice(idx, 1)
   }
   const currentConfig = store.globalConfig.storyVideoConfig;
   await generateVideoForLayer(task.logIndex, task.logId, task.originalText, currentConfig)
}
</script>

<style scoped>
.gallery-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1500;
  backdrop-filter: blur(5px);
}

.gallery-modal {
  width: 90%;
  max-width: 900px;
  height: 80vh;
  background: #1a1a1a;
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0,0,0,0.5);
}

.gallery-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  background: rgba(255, 255, 255, 0.05);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.header-title {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #d4a853;
  font-weight: bold;
  font-size: 18px;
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

.gallery-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  background: rgba(0, 0, 0, 0.2);
}

.empty-hint {
  text-align: center;
  color: #666;
  margin-top: 50px;
}

.video-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 15px;
}

.video-card {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: all 0.2s;
}

.video-card:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(212, 168, 83, 0.3);
}

.card-status {
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.card-status.succeeded, .card-status.cached { color: #4ade80; }
.card-status.failed { color: #f87171; }
.card-status.running, .card-status.pending { color: #60a5fa; }

.layer-label {
  color: #d4a853;
  font-weight: bold;
  font-size: 14px;
}

.prompt-excerpt {
  color: #aaa;
  font-size: 12px;
  height: 36px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.card-actions {
  display: flex;
  gap: 8px;
  margin-top: auto;
  justify-content: flex-end;
}

.action-btn {
  width: 28px;
  height: 28px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(0, 0, 0, 0.3);
  color: #ccc;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
}

.action-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.action-btn.play:hover { color: #4ade80; border-color: #4ade80; }
.action-btn.delete:hover { color: #f87171; border-color: #f87171; }
.action-btn.retry:hover { color: #60a5fa; border-color: #60a5fa; }

.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>