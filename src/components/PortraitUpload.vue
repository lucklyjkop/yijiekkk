<template>
  <div class="portrait-upload">
    <div 
      class="upload-area"
      :class="{ 'has-image': portraitUrl, 'dragging': isDragging }"
      @click="triggerFileInput"
      @dragover.prevent="handleDragOver"
      @dragleave.prevent="handleDragLeave"
      @drop.prevent="handleDrop"
    >
      <!-- 肖像预览 -->
      <div v-if="portraitUrl" class="portrait-preview">
        <img :src="portraitUrl" alt="冒险者肖像" />
        <div class="portrait-overlay">
          <button class="change-btn" @click.stop="triggerFileInput">
            <i class="fas fa-camera"></i>
            <span>更换</span>
          </button>
          <button class="remove-btn" @click.stop="removePortrait">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </div>
      
      <!-- 上传占位符 -->
      <div v-else class="upload-placeholder">
        <div class="upload-icon">
          <i class="fas fa-user-plus"></i>
        </div>
        <span class="upload-text">点击上传肖像</span>
        <span class="upload-hint">或拖拽图片到此处</span>
      </div>
      
      <!-- 装饰光晕 -->
      <div class="upload-glow"></div>
      
      <!-- 边框装饰 -->
      <div class="corner-deco corner-tl"></div>
      <div class="corner-deco corner-tr"></div>
      <div class="corner-deco corner-bl"></div>
      <div class="corner-deco corner-br"></div>
    </div>
    
    <!-- 隐藏的文件输入 -->
    <input 
      ref="fileInput"
      type="file"
      accept="image/*"
      class="hidden-input"
      @change="handleFileSelect"
    />
    
    <!-- 提示文字 -->
    <span class="upload-label">{{ label }}</span>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { db } from '../utils/db'
import { useDialog } from '../composables/useDialog'

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  portraitId: {
    type: String,
    default: ''
  },
  label: {
    type: String,
    default: '冒险者肖像'
  },
  maxSize: {
    type: Number,
    default: 2 * 1024 * 1024 // 2MB
  }
})

const emit = defineEmits(['update:modelValue', 'update:portraitId', 'change'])

const fileInput = ref(null)
const portraitUrl = ref('')
const isDragging = ref(false)
const currentPortraitId = ref('')
const dialog = useDialog()

// 监听外部传入的 portraitId 变化
watch(() => props.portraitId, async (newId) => {
  if (newId && newId !== currentPortraitId.value) {
    await loadPortrait(newId)
  }
}, { immediate: true })

// 加载已保存的肖像
async function loadPortrait(id) {
  try {
    const imageData = await db.getImage(id)
    if (imageData) {
      portraitUrl.value = imageData.data
      currentPortraitId.value = id
    }
  } catch (error) {
    console.error('加载肖像失败:', error)
  }
}

function triggerFileInput() {
  fileInput.value?.click()
}

function handleDragOver(e) {
  isDragging.value = true
}

function handleDragLeave(e) {
  isDragging.value = false
}

function handleDrop(e) {
  isDragging.value = false
  const files = e.dataTransfer?.files
  if (files && files.length > 0) {
    processFile(files[0])
  }
}

function handleFileSelect(e) {
  const files = e.target.files
  if (files && files.length > 0) {
    processFile(files[0])
  }
}

async function processFile(file) {
  // 验证文件类型
  if (!file.type.startsWith('image/')) {
    dialog.alert('请选择图片文件')
    return
  }
  
  // 验证文件大小
  if (file.size > props.maxSize) {
    dialog.alert(`图片大小不能超过 ${props.maxSize / 1024 / 1024}MB`)
    return
  }
  
  try {
    // 转换为 base64
    const base64 = await fileToBase64(file)
    
    // 压缩图片（如果需要）
    const compressedBase64 = await compressImage(base64, 400, 400)
    
    // 生成唯一 ID
    const id = 'portrait_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
    
    // 保存到 IndexedDB
    await db.saveImage(id, compressedBase64, 'portrait')
    
    // 更新显示
    portraitUrl.value = compressedBase64
    currentPortraitId.value = id
    
    // 触发事件
    emit('update:modelValue', compressedBase64)
    emit('update:portraitId', id)
    emit('change', { id, data: compressedBase64 })
    
  } catch (error) {
    console.error('处理图片失败:', error)
    dialog.alert('处理图片失败，请重试')
  }
  
  // 清空 input，以便可以重新选择同一文件
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

async function removePortrait() {
  if (currentPortraitId.value) {
    try {
      await db.deleteImage(currentPortraitId.value)
    } catch (error) {
      console.error('删除肖像失败:', error)
    }
  }
  
  portraitUrl.value = ''
  currentPortraitId.value = ''
  
  emit('update:modelValue', '')
  emit('update:portraitId', '')
  emit('change', null)
}

// 将文件转换为 base64
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

// 压缩图片
function compressImage(base64, maxWidth, maxHeight) {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      let width = img.width
      let height = img.height
      
      // 计算缩放比例
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height)
        width = Math.round(width * ratio)
        height = Math.round(height * ratio)
      }
      
      canvas.width = width
      canvas.height = height
      
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, width, height)
      
      // 转换为 base64，使用 JPEG 格式压缩
      resolve(canvas.toDataURL('image/jpeg', 0.8))
    }
    img.src = base64
  })
}
</script>

<style scoped>
.portrait-upload {
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-glow: rgba(212, 168, 83, 0.4);
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);
  --text-primary: #ffffff;
  --text-dim: rgba(255, 255, 255, 0.4);
  
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.upload-area {
  position: relative;
  width: 140px;
  height: 140px;
  border: 2px dashed var(--glass-border);
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  background: rgba(0, 0, 0, 0.3);
  overflow: hidden;
}

.upload-area:hover {
  border-color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.05);
}

.upload-area.dragging {
  border-color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1);
  transform: scale(1.02);
}

.upload-area.has-image {
  border-style: solid;
  border-color: var(--glass-border);
}

/* 角落装饰 */
.corner-deco {
  position: absolute;
  width: 16px;
  height: 16px;
  border-color: var(--gold-primary);
  border-style: solid;
  opacity: 0.5;
  transition: opacity 0.3s ease;
}

.upload-area:hover .corner-deco {
  opacity: 1;
}

.corner-tl { top: -1px; left: -1px; border-width: 2px 0 0 2px; border-radius: 16px 0 0 0; }
.corner-tr { top: -1px; right: -1px; border-width: 2px 2px 0 0; border-radius: 0 16px 0 0; }
.corner-bl { bottom: -1px; left: -1px; border-width: 0 0 2px 2px; border-radius: 0 0 0 16px; }
.corner-br { bottom: -1px; right: -1px; border-width: 0 2px 2px 0; border-radius: 0 0 16px 0; }

/* 上传占位符 */
.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 20px;
  z-index: 2;
}

.upload-icon {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  color: var(--text-dim);
  transition: all 0.3s ease;
}

.upload-area:hover .upload-icon {
  color: var(--gold-primary);
  transform: scale(1.1);
}

.upload-text {
  font-size: 13px;
  color: var(--text-dim);
  transition: color 0.3s ease;
}

.upload-area:hover .upload-text {
  color: var(--text-primary);
}

.upload-hint {
  font-size: 10px;
  color: var(--text-dim);
  opacity: 0.6;
}

/* 肖像预览 */
.portrait-preview {
  position: relative;
  width: 100%;
  height: 100%;
  z-index: 2;
}

.portrait-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 14px;
}

.portrait-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  opacity: 0;
  transition: opacity 0.3s ease;
  border-radius: 14px;
}

.upload-area:hover .portrait-overlay {
  opacity: 1;
}

.change-btn,
.remove-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: none;
  border-radius: 8px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.change-btn {
  background: var(--gold-primary);
  color: #0f0f1a;
}

.change-btn:hover {
  background: var(--gold-light);
  transform: scale(1.05);
}

.remove-btn {
  background: rgba(248, 113, 113, 0.8);
  color: white;
  padding: 8px 10px;
}

.remove-btn:hover {
  background: rgba(248, 113, 113, 1);
  transform: scale(1.05);
}

/* 装饰光晕 */
.upload-glow {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, var(--gold-glow) 0%, transparent 70%);
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
}

.upload-area:hover .upload-glow,
.upload-area.dragging .upload-glow {
  opacity: 0.3;
}

/* 隐藏的文件输入 */
.hidden-input {
  display: none;
}

/* 标签文字 */
.upload-label {
  font-size: 12px;
  color: var(--text-dim);
  letter-spacing: 1px;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .upload-area {
    width: 100px;
    height: 100px;
  }
  
  .upload-icon {
    font-size: 24px;
  }
  
  .upload-text {
    font-size: 11px;
  }
  
  .upload-hint {
    display: none;
  }
  
  .change-btn span {
    display: none;
  }
  
  .change-btn,
  .remove-btn {
    padding: 8px;
  }
}
</style>