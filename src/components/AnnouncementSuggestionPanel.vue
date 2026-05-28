<template>
  <div class="suggestion-page">
    <!-- 错误/成功提示 -->
    <div v-if="loadError" class="sg-toast is-error">
      <i class="fas fa-exclamation-circle"></i>
      <span>{{ loadError }}</span>
    </div>

    <!-- 未登录 -->
    <div v-if="!isLoggedIn" class="sg-section">
      <div class="sg-empty-state">
        <img :src="letterIcon" alt="" class="sg-empty-icon" />
        <div class="sg-empty-title">登录后才可提交建议</div>
        <div class="sg-empty-desc">请先在开始界面完成账号登录，之后即可在这里提交建议并查看管理员回信。</div>
      </div>
    </div>

    <template v-else>
      <!-- 顶部刷新栏 — 始终可见 -->
      <div class="sg-refresh-bar">
        <span class="sg-refresh-hint">提交建议后可点击刷新查看最新处理进度</span>
        <button type="button" class="sg-refresh-btn" :disabled="isLoading" @click="refreshSuggestionState">
          <i class="fas" :class="isLoading ? 'fa-spinner fa-spin' : 'fa-sync-alt'" style="font-size:11px"></i>
          <span>{{ isLoading ? '同步中…' : '刷新建议状态' }}</span>
        </button>
      </div>

      <!-- 已有建议时显示记录 -->
      <div v-if="displaySuggestion" class="sg-section">
        <div class="sg-section-header">
          <span class="sg-section-title">建议记录</span>
          <span class="sg-badge" :class="`is-${statusMeta.key}`">{{ statusMeta.label }}</span>
        </div>
        <div class="sg-record-meta">
          <span>#{{ displaySuggestion.id }}</span>
          <span>{{ formatDateTime(displaySuggestion.submitted_at || displaySuggestion.created_at) }}</span>
        </div>
        <div class="sg-record-content">{{ displaySuggestion.content }}</div>
        <div v-if="displaySuggestion.attachments?.length" class="sg-record-thumbs">
          <button v-for="item in displaySuggestion.attachments" :key="item.id" type="button" class="sg-mini-thumb" @click="openImage(item.file_url)">
            <img :src="getApiUrl(item.file_url)" :alt="item.file_name || ''" />
          </button>
        </div>
      </div>

      <!-- 输入区 -->
      <div class="sg-section sg-compose-section" :class="{ 'is-locked': hasActiveSuggestion }">
        <div class="sg-section-header">
          <div class="sg-section-title-row">
            <img :src="pencilIcon" alt="" class="sg-title-icon" />
            <span class="sg-section-title">{{ hasActiveSuggestion ? '等待管理员处理' : '写下你的建议' }}</span>
          </div>
          <span class="sg-char-count">{{ hasActiveSuggestion ? (displaySuggestion?.content?.length || 0) : draftContent.length }} / 3000</span>
        </div>

        <!-- 编辑态 -->
        <template v-if="!hasActiveSuggestion">
          <textarea
            v-model="draftContent"
            class="sg-input"
            placeholder="请描述你的功能建议、体验问题或优化想法…"
            maxlength="3000"
            :disabled="isSubmitting"
            @paste="handlePasteImages"
          ></textarea>

          <!-- 图片+发送 合成一行 -->
          <div
            class="sg-bottom-bar"
            @dragenter.prevent="handleDragEnter"
            @dragover.prevent="handleDragOver"
            @dragleave.prevent="handleDragLeave"
            @drop.prevent="handleDrop"
            :class="{ 'is-dragging': isDragging }"
          >
            <input ref="fileInputRef" type="file" class="hidden-input" accept="image/png,image/jpeg,image/jpg,image/webp,image/gif,image/bmp" multiple @change="handleFileChange" />

            <div class="sg-bottom-left">
              <!-- 已选图片缩略图 -->
              <div v-for="item in pendingImages" :key="item.id" class="sg-attach-thumb">
                <img :src="item.previewUrl" :alt="item.file.name" />
                <button type="button" class="sg-attach-rm" @click="removePendingImage(item.id)">×</button>
              </div>
              <!-- 添加图片按钮 -->
              <button v-if="pendingImages.length < 3" type="button" class="sg-attach-add" :disabled="isSubmitting" @click="triggerFilePicker">
                <i class="fas fa-image" style="font-size:14px"></i>
              </button>
              <span class="sg-attach-hint">图片 {{ pendingImages.length }}/3</span>
            </div>

            <button type="button" class="sg-submit-btn" :disabled="!canSubmit" @click="submitSuggestion">
              <i class="fas" :class="isSubmitting ? 'fa-spinner fa-spin' : 'fa-paper-plane'" style="font-size:12px"></i>
              <span>{{ isSubmitting ? '发送中' : '发送建议' }}</span>
            </button>
          </div>
        </template>

        <!-- 锁定态：只读显示 -->
        <div v-else class="sg-locked-content">{{ displaySuggestion?.content || '' }}</div>
      </div>

      <!-- 提示信息 -->
      <div v-if="formMessage" class="sg-toast" :class="`is-${formMessage.type}`">
        <i class="fas" :class="formMessage.type === 'error' ? 'fa-exclamation-circle' : 'fa-check-circle'"></i>
        <span>{{ formMessage.text }}</span>
      </div>

      <!-- 信封 + 回信 -->
      <div class="sg-section">
        <button type="button" class="sg-envelope-row" :class="{ 'has-reply': hasReply }" @click="toggleReplyPanel">
          <img :src="letterIcon" alt="" class="sg-envelope-icon" />
          <span class="sg-envelope-label">{{ hasReply ? '查看管理员回信' : '管理员尚未回信' }}</span>
          <span v-if="hasUnreadReply" class="sg-unread-dot"></span>
          <i class="fas fa-chevron-down sg-chevron" :class="{ open: showReplyPanel }"></i>
        </button>

        <Transition name="sg-slide">
          <div v-if="showReplyPanel" class="sg-reply-panel">
            <template v-if="hasReply">
              <div class="sg-reply-time">{{ formatDateTime(displaySuggestion?.replied_at || displaySuggestion?.updated_at) }}</div>
              <div class="sg-reply-text">{{ displaySuggestion?.admin_reply }}</div>
            </template>
            <div v-else class="sg-reply-empty">暂无回信，请等待管理员处理。</div>
          </div>
        </Transition>
      </div>

      <!-- 流程进度 — 横向 -->
      <div class="sg-section sg-flow-section">
        <div class="sg-section-header">
          <span class="sg-section-title">消息进度</span>
        </div>
        <div class="sg-flow">
          <template v-for="(step, i) in flowSteps" :key="step.key">
            <div class="sg-flow-node" :class="`is-${step.state}`">
              <div class="sg-flow-dot"></div>
              <div class="sg-flow-label">{{ step.label }}</div>
            </div>
            <div v-if="i < flowSteps.length - 1" class="sg-flow-line" :class="{ done: step.state === 'done' }"></div>
          </template>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { soundManager } from '../utils/sound'

const props = defineProps({ visible: { type: Boolean, default: false } })

const API_BASE_URL = 'https://api.yijzsl.online/api'
const MAX_IMAGE_COUNT = 3
const MAX_IMAGE_SIZE = 2 * 1024 * 1024
const ACCEPTED_IMAGE_TYPES = new Set(['image/png','image/jpeg','image/jpg','image/webp','image/gif','image/bmp'])

const pencilIcon = '/Icons_Essential/v1.2/Icons/Pencil.png'
const letterIcon = '/Icons_Essential/v1.2/Icons/Letter.png'

const fileInputRef = ref(null)
const isLoading = ref(false)
const isSubmitting = ref(false)
const isDragging = ref(false)
const loadError = ref('')
const formMessage = ref(null)
const draftContent = ref('')
const pendingImages = ref([])
const activeSuggestion = ref(null)
const latestSuggestion = ref(null)
const showReplyPanel = ref(false)

const isLoggedIn = computed(() => Boolean(getAuthToken()))
const displaySuggestion = computed(() => activeSuggestion.value || latestSuggestion.value || null)
const hasActiveSuggestion = computed(() => Boolean(activeSuggestion.value))
const hasReply = computed(() => Boolean(String(displaySuggestion.value?.admin_reply || '').trim()))
const hasUnreadReply = computed(() => Boolean(hasReply.value && !displaySuggestion.value?.admin_reply_read_at))
const currentResolution = computed(() => {
  const e = String(displaySuggestion.value?.resolution || '').trim().toLowerCase()
  if (e === 'accepted' || e === 'rejected') return e
  const s = String(displaySuggestion.value?.status || '').trim().toLowerCase()
  if (s === 'accepted' || s === 'rejected') return s
  return ''
})
const canSubmit = computed(() => isLoggedIn.value && !hasActiveSuggestion.value && String(draftContent.value||'').trim().length > 0 && pendingImages.value.length <= MAX_IMAGE_COUNT && !isSubmitting.value)

const statusMeta = computed(() => {
  const s = String(displaySuggestion.value?.status || '').trim().toLowerCase()
  const r = currentResolution.value
  if (s === 'submitted') return { key: 'submitted', label: '已发送' }
  if (s === 'mailed') return { key: 'mailed', label: '已转交' }
  if (s === 'processing') return { key: 'processing', label: '受理中' }
  if (s === 'accepted') return { key: 'accepted', label: '已采纳' }
  if (s === 'rejected') return { key: 'rejected', label: '已拒绝' }
  if (s === 'replied') return { key: r === 'accepted' ? 'accepted' : r === 'rejected' ? 'rejected' : 'replied', label: r === 'accepted' ? '已回信（采纳）' : r === 'rejected' ? '已回信（拒绝）' : '已回信' }
  return { key: 'idle', label: '未提交' }
})

const flowSteps = computed(() => {
  const s = String(displaySuggestion.value?.status || '').trim().toLowerCase()
  const r = currentResolution.value
  const aim = { submitted:0, mailed:1, processing:2, accepted:3, rejected:3, replied:4 }
  const ai = Object.prototype.hasOwnProperty.call(aim, s) ? aim[s] : -1
  return [
    { key:'submitted', label:'发送' },
    { key:'mailed', label:'转交邮箱' },
    { key:'processing', label:'受理' },
    { key:'resolved', label: r==='accepted'?'采纳': r==='rejected'?'拒绝':'采纳/拒绝' },
    { key:'replied', label:'回信' }
  ].map((step, i) => {
    let state = 'pending'
    if (i < ai) state = 'done'
    if (i === ai) state = s === 'rejected' && i === 3 ? 'rejected' : 'active'
    if (s === 'replied' && i <= 4) state = i === 4 ? 'active' : (r === 'rejected' && i === 3 ? 'rejected' : 'done')
    if (s === 'accepted' && i === 3) state = 'active'
    return { ...step, state }
  })
})

watch(() => props.visible, v => { if (v) refreshSuggestionState(); else showReplyPanel.value = false }, { immediate: true })
onBeforeUnmount(() => clearPendingImages())

function getAuthToken() { return localStorage.getItem('yishijie_token') || '' }
function getApiUrl(p) { if (!p) return ''; if (String(p).startsWith('http')) return p; return `${API_BASE_URL.replace(/\/api$/,'')}${p}` }
function setFormMessage(t, txt) { formMessage.value = { type: t, text: txt }; if (t === 'error') soundManager.playError(); else if (t === 'success') soundManager.playSuccess() }
function clearFormMessage() { formMessage.value = null }
function applyPayload(d) { activeSuggestion.value = d?.activeSuggestion || null; latestSuggestion.value = d?.latestSuggestion || null; if (activeSuggestion.value) { draftContent.value = ''; clearPendingImages() } }

async function refreshSuggestionState() {
  if (!isLoggedIn.value) { activeSuggestion.value = null; latestSuggestion.value = null; loadError.value = ''; return }
  isLoading.value = true; loadError.value = ''
  try { const r = await fetch(`${API_BASE_URL}/suggestions/current`, { headers: { Authorization: `Bearer ${getAuthToken()}` } }); const d = await r.json(); if (!r.ok||!d?.success) throw new Error(d?.message||'同步失败'); applyPayload(d.data) }
  catch (e) { loadError.value = e.message || '同步失败' }
  finally { isLoading.value = false }
}

function triggerFilePicker() { if (!hasActiveSuggestion.value && !isSubmitting.value) fileInputRef.value?.click() }
function handleFileChange(e) { appendPendingImages(Array.from(e?.target?.files||[])); if (e?.target) e.target.value = '' }
function handlePasteImages(e) { if (hasActiveSuggestion.value||isSubmitting.value) return; const f = Array.from(e?.clipboardData?.items||[]).filter(i=>i.kind==='file').map(i=>i.getAsFile()).filter(Boolean); if (f.length) appendPendingImages(f) }
function handleDragEnter() { if (!hasActiveSuggestion.value) isDragging.value = true }
function handleDragOver() { if (!hasActiveSuggestion.value) isDragging.value = true }
function handleDragLeave(e) { if (!e?.currentTarget?.contains?.(e.relatedTarget)) isDragging.value = false }
function handleDrop(e) { isDragging.value = false; if (!hasActiveSuggestion.value && !isSubmitting.value) appendPendingImages(Array.from(e?.dataTransfer?.files||[])) }

function appendPendingImages(files) {
  clearFormMessage(); if (!files?.length) return
  if (pendingImages.value.length >= MAX_IMAGE_COUNT) { setFormMessage('error','最多 3 张图片'); return }
  for (const f of files) {
    if (!f) continue; if (!ACCEPTED_IMAGE_TYPES.has(String(f.type||'').toLowerCase())) { setFormMessage('error','仅支持常见图片格式'); continue }
    if (f.size > MAX_IMAGE_SIZE) { setFormMessage('error',`「${f.name}」超过 2MB`); continue }
    if (pendingImages.value.length >= MAX_IMAGE_COUNT) { setFormMessage('error','最多 3 张图片'); break }
    pendingImages.value.push({ id:`${Date.now()}-${Math.random()}`, file:f, previewUrl: URL.createObjectURL(f) })
  }
}
function removePendingImage(id) { const i = pendingImages.value.findIndex(x=>x.id===id); if (i>=0) { const [rm] = pendingImages.value.splice(i,1); if (rm?.previewUrl) URL.revokeObjectURL(rm.previewUrl) } }
function clearPendingImages() { pendingImages.value.forEach(x => { if (x?.previewUrl) URL.revokeObjectURL(x.previewUrl) }); pendingImages.value = [] }
function formatDateTime(v) { if (!v) return '-'; const d = new Date(v); if (Number.isNaN(d.getTime())) return String(v); return d.toLocaleString('zh-CN',{hour12:false,month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}) }
function openImage(u) { const url = getApiUrl(u); if (url) window.open(url,'_blank','noopener') }

async function submitSuggestion() {
  if (!canSubmit.value) return; isSubmitting.value = true; clearFormMessage()
  try {
    const fd = new FormData(); fd.append('content', String(draftContent.value||'').trim())
    pendingImages.value.forEach(x => fd.append('images', x.file, x.file.name))
    const r = await fetch(`${API_BASE_URL}/suggestions/submit`, { method:'POST', headers:{Authorization:`Bearer ${getAuthToken()}`}, body:fd })
    const d = await r.json(); if (!r.ok||!d?.success) throw new Error(d?.message||'发送失败')
    applyPayload(d.data); draftContent.value = ''; clearPendingImages(); showReplyPanel.value = false; setFormMessage('success', d.message||'建议已发送')
  } catch (e) { setFormMessage('error', e.message||'发送失败') }
  finally { isSubmitting.value = false }
}

async function toggleReplyPanel() {
  showReplyPanel.value = !showReplyPanel.value
  if (!showReplyPanel.value || !hasUnreadReply.value || !displaySuggestion.value?.id) return
  try {
    const r = await fetch(`${API_BASE_URL}/suggestions/${displaySuggestion.value.id}/read-reply`, { method:'POST', headers:{Authorization:`Bearer ${getAuthToken()}`} })
    const d = await r.json(); if (r.ok && d?.success) applyPayload(d.data)
  } catch(e) { /* silent */ }
}
</script>

<style scoped>
.suggestion-page { display: flex; flex-direction: column; gap: 20px; }
.hidden-input { display: none; }

/* ===== 刷新栏 ===== */
.sg-refresh-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  background: rgba(212, 168, 83, 0.04);
  border-radius: 8px;
  border: 1px solid rgba(212, 168, 83, 0.08);
}

.sg-refresh-hint {
  font-size: 12px;
  color: rgba(255, 244, 220, 0.4);
  flex: 1;
  min-width: 0;
}

.sg-refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border: 1px solid rgba(212, 168, 83, 0.2);
  border-radius: 6px;
  background: rgba(212, 168, 83, 0.08);
  color: #f0d89a;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: 0.2s;
  flex-shrink: 0;
  white-space: nowrap;
}

.sg-refresh-btn:hover:not(:disabled) {
  background: rgba(212, 168, 83, 0.16);
  border-color: rgba(212, 168, 83, 0.35);
}

.sg-refresh-btn:disabled {
  opacity: 0.4;
  cursor: default;
}

/* ===== 通用 section ===== */
.sg-section {
  position: relative;
  padding: 16px 18px;
  background: rgba(0, 0, 0, 0.18);
  border-radius: 10px;
  border: 1px solid rgba(212, 168, 83, 0.15);
  box-shadow: inset 0 0 20px rgba(0, 0, 0, 0.2), 0 4px 12px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.sg-section::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(212, 168, 83, 0.3), transparent);
}

.sg-section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.sg-section-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--gold-primary, #d4a853);
  letter-spacing: 0.5px;
}

.sg-section-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sg-title-icon {
  width: 18px;
  height: 18px;
  image-rendering: pixelated;
  opacity: 0.65;
}

.sg-char-count {
  font-size: 11px;
  color: rgba(255, 244, 220, 0.3);
  font-variant-numeric: tabular-nums;
}

/* ===== Toast ===== */
.sg-toast {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 14px;
  border-radius: 8px;
  font-size: 12px;
}

.sg-toast.is-error { background: rgba(220,80,80,0.08); color: #ffb0b0; }
.sg-toast.is-success { background: rgba(80,200,120,0.08); color: #b0ffd0; }

/* ===== 空状态 ===== */
.sg-empty-state {
  text-align: center;
  padding: 24px 0;
}

.sg-empty-icon {
  width: 36px;
  height: 36px;
  image-rendering: pixelated;
  opacity: 0.4;
  margin-bottom: 14px;
}

.sg-empty-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--gold-primary, #d4a853);
  margin-bottom: 8px;
}

.sg-empty-desc {
  font-size: 13px;
  line-height: 1.8;
  color: rgba(255, 244, 220, 0.5);
  max-width: 360px;
  margin: 0 auto;
}

/* ===== 建议记录 ===== */
.sg-record-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 11px;
  color: rgba(255, 244, 220, 0.35);
  margin-bottom: 10px;
}

.sg-text-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: rgba(212, 168, 83, 0.6);
  font-size: 11px;
  cursor: pointer;
  transition: 0.15s;
}

.sg-text-btn:hover:not(:disabled) { color: var(--gold-primary, #d4a853); }
.sg-text-btn:disabled { opacity: 0.4; cursor: default; }

.sg-badge {
  padding: 3px 9px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
}

.sg-badge.is-submitted { background: rgba(212,168,83,0.12); color: #f0d89a; }
.sg-badge.is-mailed { background: rgba(124,180,255,0.1); color: #cfe1ff; }
.sg-badge.is-processing { background: rgba(114,211,178,0.1); color: #d8fff1; }
.sg-badge.is-accepted { background: rgba(95,216,150,0.1); color: #dbffe9; }
.sg-badge.is-rejected { background: rgba(235,121,121,0.1); color: #ffdcdc; }
.sg-badge.is-replied { background: rgba(178,146,255,0.1); color: #e8dcff; }
.sg-badge.is-idle { background: rgba(255,255,255,0.05); color: rgba(255,244,220,0.4); }

.sg-record-content {
  color: rgba(255, 244, 220, 0.78);
  font-size: 13px;
  line-height: 1.85;
  white-space: pre-wrap;
  word-break: break-word;
}

.sg-record-thumbs {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}

.sg-mini-thumb {
  width: 52px;
  height: 52px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid rgba(212,168,83,0.1);
  cursor: pointer;
  padding: 0;
  background: rgba(0,0,0,0.2);
  transition: 0.15s;
}

.sg-mini-thumb:hover { border-color: rgba(212,168,83,0.3); transform: scale(1.06); }
.sg-mini-thumb img { display: block; width: 100%; height: 100%; object-fit: cover; }

/* ===== 输入区 ===== */
.sg-compose-section.is-locked { opacity: 0.8; }

.sg-input {
  width: 100%;
  min-height: 110px;
  max-height: 240px;
  border-radius: 8px;
  border: 1px solid rgba(212,168,83,0.1);
  background: rgba(0,0,0,0.12);
  color: rgba(255,244,220,0.88);
  padding: 12px 14px;
  resize: vertical;
  outline: none;
  font-size: 13px;
  line-height: 1.8;
  box-sizing: border-box;
  transition: border-color 0.2s;
}

.sg-input:focus { border-color: rgba(212,168,83,0.28); }

.sg-locked-content {
  color: rgba(255,244,220,0.65);
  font-size: 13px;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-word;
  padding: 12px 14px;
  background: rgba(0,0,0,0.08);
  border-radius: 8px;
  border: 1px solid rgba(212,168,83,0.06);
}

/* ===== 底部工具栏 — 图片+发送 ===== */
.sg-bottom-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px dashed rgba(212,168,83,0.08);
  background: rgba(0,0,0,0.06);
  transition: 0.2s;
}

.sg-bottom-bar.is-dragging {
  border-color: rgba(212,168,83,0.35);
  background: rgba(212,168,83,0.04);
}

.sg-bottom-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
  flex-wrap: wrap;
}

.sg-attach-thumb {
  position: relative;
  width: 42px;
  height: 42px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid rgba(212,168,83,0.12);
  background: rgba(0,0,0,0.2);
  flex-shrink: 0;
}

.sg-attach-thumb img { display: block; width: 100%; height: 100%; object-fit: cover; }

.sg-attach-rm {
  position: absolute;
  top: 1px;
  right: 1px;
  width: 16px;
  height: 16px;
  border: none;
  border-radius: 50%;
  background: rgba(0,0,0,0.75);
  color: #fff;
  font-size: 11px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.sg-attach-add {
  width: 42px;
  height: 42px;
  border-radius: 6px;
  border: 1px dashed rgba(212,168,83,0.15);
  background: transparent;
  color: rgba(212,168,83,0.45);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: 0.15s;
  flex-shrink: 0;
}

.sg-attach-add:hover:not(:disabled) { border-color: rgba(212,168,83,0.35); color: rgba(212,168,83,0.8); }
.sg-attach-add:disabled { opacity: 0.3; cursor: default; }

.sg-attach-hint {
  font-size: 11px;
  color: rgba(255,244,220,0.25);
  white-space: nowrap;
}

.sg-submit-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: 1px solid rgba(212,168,83,0.2);
  border-radius: 6px;
  background: rgba(212,168,83,0.1);
  color: #f0d89a;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: 0.2s;
  flex-shrink: 0;
  white-space: nowrap;
}

.sg-submit-btn:hover:not(:disabled) { background: rgba(212,168,83,0.18); border-color: rgba(212,168,83,0.35); }
.sg-submit-btn:disabled { opacity: 0.3; cursor: default; }

/* ===== 信封 ===== */
.sg-envelope-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  text-align: left;
  color: inherit;
}

.sg-envelope-icon {
  width: 22px;
  height: 22px;
  image-rendering: pixelated;
  opacity: 0.4;
  flex-shrink: 0;
}

.sg-envelope-row.has-reply .sg-envelope-icon { opacity: 0.75; filter: drop-shadow(0 0 5px rgba(212,168,83,0.25)); }

.sg-envelope-label {
  flex: 1;
  font-size: 13px;
  color: rgba(255,244,220,0.6);
  font-weight: 500;
}

.sg-envelope-row.has-reply .sg-envelope-label { color: var(--gold-primary, #d4a853); }

.sg-unread-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #ffb44c;
  box-shadow: 0 0 6px rgba(255,180,76,0.5);
  flex-shrink: 0;
}

.sg-chevron {
  font-size: 10px;
  color: rgba(255,244,220,0.2);
  transition: transform 0.2s;
  flex-shrink: 0;
}

.sg-chevron.open { transform: rotate(180deg); }

/* ===== 回信内容 ===== */
.sg-reply-panel {
  margin-top: 12px;
  padding: 12px 14px;
  border-radius: 8px;
  background: rgba(0,0,0,0.12);
  border: 1px solid rgba(212,168,83,0.06);
}

.sg-reply-time {
  font-size: 11px;
  color: rgba(255,244,220,0.3);
  margin-bottom: 8px;
}

.sg-reply-text {
  white-space: pre-wrap;
  word-break: break-word;
  color: rgba(255,244,220,0.8);
  line-height: 1.85;
  font-size: 13px;
}

.sg-reply-empty {
  color: rgba(255,244,220,0.35);
  font-size: 13px;
}

/* ===== 流程进度 ===== */
.sg-flow-section { padding-bottom: 20px; }

.sg-flow {
  display: flex;
  align-items: flex-start;
  gap: 0;
}

.sg-flow-node {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.sg-flow-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: rgba(255,255,255,0.1);
  border: 2px solid rgba(255,255,255,0.06);
}

.sg-flow-label {
  font-size: 10px;
  color: rgba(255,244,220,0.3);
  text-align: center;
  white-space: nowrap;
}

.sg-flow-line {
  flex: 1;
  height: 2px;
  background: rgba(255,255,255,0.06);
  margin-top: 5px;
  min-width: 16px;
}

.sg-flow-line.done { background: rgba(212,168,83,0.2); }

.sg-flow-node.is-done .sg-flow-dot { background: rgba(212,168,83,0.45); border-color: rgba(212,168,83,0.2); }
.sg-flow-node.is-done .sg-flow-label { color: rgba(212,168,83,0.55); }

.sg-flow-node.is-active .sg-flow-dot { background: #d4a853; border-color: rgba(212,168,83,0.35); box-shadow: 0 0 8px rgba(212,168,83,0.3); }
.sg-flow-node.is-active .sg-flow-label { color: #f0d89a; font-weight: 600; }

.sg-flow-node.is-rejected .sg-flow-dot { background: #d06060; border-color: rgba(208,96,96,0.25); box-shadow: 0 0 8px rgba(208,96,96,0.2); }
.sg-flow-node.is-rejected .sg-flow-label { color: #ffc0c0; }

/* ===== 动画 ===== */
.sg-slide-enter-active, .sg-slide-leave-active { transition: all 0.2s ease; }
.sg-slide-enter-from, .sg-slide-leave-to { opacity: 0; transform: translateY(-4px); }

/* ===== 响应式 ===== */
@media (max-width: 768px) {
  .sg-bottom-bar { flex-direction: column; align-items: stretch; }
  .sg-submit-btn { justify-content: center; }
  .sg-section-header { flex-wrap: wrap; gap: 8px; }
  .sg-flow { flex-wrap: wrap; gap: 4px; }
}
</style>