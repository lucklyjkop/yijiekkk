<template>
  <Transition name="ai-modal">
    <div v-if="visible" class="ai-modal-overlay" @click.self="handleOverlayClick">
      <div class="ai-modal-container review-modal">
        <!-- 浮动装饰 -->
        <div class="floating-crumbs">
          <span v-for="i in 8" :key="i" class="crumb" :style="getCrumbStyle(i)"></span>
        </div>

        <!-- 标题栏 -->
        <header class="ai-modal-header">
          <div class="ai-header-left">
            <div class="ai-header-icon jelly-hover">
              <i class="fas fa-wand-magic-sparkles"></i>
              <span class="icon-sparkle s1">✦</span>
              <span class="icon-sparkle s2">✧</span>
            </div>
            <div class="ai-header-text">
              <h3 class="ai-header-title">AI 品控审查</h3>
              <p class="ai-header-subtitle">AI · DLC · QUALITY CHECK</p>
            </div>
          </div>
          <button type="button" class="ai-close-btn jelly-hover" @click="handleClose">
            <i class="fas fa-times"></i>
          </button>
        </header>

        <!-- 审查进行中 -->
        <div v-if="reviewer.isReviewing.value" class="ai-modal-body">
          <!-- 进度条 -->
          <div class="review-progress-section jelly-in">
            <div class="review-progress-header">
              <span class="review-progress-label">
                <span class="phase-emoji">🔍</span>
                正在审查：{{ reviewer.currentSection.value?.label || '...' }}
              </span>
              <span class="review-progress-count">
                {{ reviewer.currentSectionIndex.value + 1 }} / {{ reviewer.REVIEW_SECTIONS.length }}
              </span>
            </div>
            <div class="review-progress-bar">
              <div class="review-progress-fill" :style="{ width: reviewer.reviewProgress.value + '%' }">
                <span class="progress-shimmer"></span>
              </div>
            </div>
          </div>

          <!-- 流式输出 -->
          <div class="review-stream-section jelly-in" style="animation-delay: 0.1s" ref="reviewStreamRef">
            <div class="review-stream-header">
              <span>🤖</span>
              <span>AI 审查输出</span>
            </div>
            <pre class="review-stream-text">{{ reviewer.streamingText.value || '正在品鉴中...' }}<span class="stream-cursor">▊</span></pre>
          </div>

          <!-- 审查日志 -->
          <div class="review-log-section">
            <div
              v-for="(log, idx) in reviewer.reviewLog.value"
              :key="idx"
              class="review-log-item"
              :class="log.status"
            >
              <div class="log-icon">
                <span v-if="log.status === 'ok'">✅</span>
                <span v-else-if="log.status === 'has_issues'">⚠️</span>
                <span v-else-if="log.status === 'error'">❌</span>
                <span v-else>⏳</span>
              </div>
              <span class="log-label">{{ log.label }}</span>
              <span v-if="log.status === 'ok'" class="log-status ok">完美</span>
              <span v-else-if="log.status === 'has_issues'" class="log-status warn">
                {{ log.issueCount }} 个问题
              </span>
              <span v-else-if="log.status === 'error'" class="log-status err">{{ log.error || '失败' }}</span>
              <span v-else class="log-status reviewing">审查中...</span>
            </div>
          </div>

          <div class="review-actions">
            <button type="button" class="ai-btn danger jelly-hover" @click="reviewer.cancelReview()">
              <i class="fas fa-stop"></i>
              <span>取消审查</span>
            </button>
          </div>
        </div>

        <!-- 审查完成 / 问题展示 -->
        <div v-else class="ai-modal-body">
          <!-- 审查前状态 -->
          <div v-if="!reviewer.isComplete.value && reviewer.totalIssues.value === 0" class="review-start-section">
            <div class="review-start-icon jelly-in">🧪</div>
            <h4 class="jelly-in" style="animation-delay:0.1s">AI 品控审查</h4>
            <p class="jelly-in" style="animation-delay:0.2s">AI 将逐一品鉴 DLC 的每个部分，检查数据一致性、数值平衡性和文案质量，并提出修改建议。</p>
            <div class="review-start-actions jelly-in" style="animation-delay:0.3s">
              <button type="button" class="ai-btn secondary jelly-hover" @click="handleClose">
                <i class="fas fa-times"></i>
                <span>取消</span>
              </button>
              <button type="button" class="ai-btn primary jelly-hover cookie-ready" @click="handleStartReview">
                <span class="btn-cookie">🍪</span>
                <span>开始品控</span>
              </button>
            </div>
          </div>

          <!-- 审查结果 -->
          <div v-else class="review-results-section">
            <!-- 总览 -->
            <div class="review-summary-card jelly-in">
              <div class="summary-stat">
                <div class="stat-icon">{{ reviewer.totalIssues.value > 0 ? '🔧' : '🏆' }}</div>
                <div class="stat-number" :class="reviewer.totalIssues.value > 0 ? 'has-issues' : 'no-issues'">
                  {{ reviewer.totalIssues.value }}
                </div>
                <div class="stat-label">发现问题</div>
              </div>
              <div class="summary-stat">
                <div class="stat-icon">✅</div>
                <div class="stat-number applied">{{ reviewer.appliedIssues.value }}</div>
                <div class="stat-label">已修正</div>
              </div>
              <div class="summary-stat">
                <div class="stat-icon">📋</div>
                <div class="stat-number pending">{{ reviewer.pendingIssues.value }}</div>
                <div class="stat-label">待处理</div>
              </div>
            </div>

            <!-- 无问题 -->
            <div v-if="reviewer.totalIssues.value === 0" class="review-no-issues jelly-in" style="animation-delay:0.15s">
              <div class="no-issues-icon">🎉</div>
              <h4>品控通过！</h4>
              <p>AI 未发现明显问题，这批曲奇质量上乘。</p>
            </div>

            <!-- 问题列表 -->
            <div v-else class="review-issues-list">
              <div
                v-for="(issue, idx) in reviewer.issues.value"
                :key="idx"
                class="review-issue-card jelly-in"
                :style="{ animationDelay: (idx * 0.08) + 's' }"
                :class="{
                  applied: issue.applied,
                  skipped: issue.skipped,
                  error: issue.severity === 'error',
                  warning: issue.severity === 'warning',
                  suggestion: issue.severity === 'suggestion'
                }"
              >
                <div class="issue-header">
                  <div class="issue-severity">
                    <span v-if="issue.severity === 'error'">🚨</span>
                    <span v-else-if="issue.severity === 'warning'">⚠️</span>
                    <span v-else>💡</span>
                    <span>{{ getSeverityLabel(issue.severity) }}</span>
                  </div>
                  <div class="issue-section-badge">
                    {{ getSectionLabel(issue.sectionId) }}
                  </div>
                  <div v-if="issue.applied" class="issue-status-badge applied">
                    ✅ 已修正
                  </div>
                  <div v-else-if="issue.skipped" class="issue-status-badge skipped">
                    ⏭ 已跳过
                  </div>
                </div>

                <div class="issue-body">
                  <div v-if="issue.field" class="issue-field">
                    <i class="fas fa-code"></i>
                    <code>{{ issue.field }}</code>
                  </div>
                  <p class="issue-problem">{{ issue.problem }}</p>
                  <p v-if="issue.suggestion" class="issue-suggestion">
                    <span>→</span>
                    {{ issue.suggestion }}
                  </p>

                  <div v-if="issue.currentValue !== undefined && issue.suggestedValue !== undefined" class="issue-diff">
                    <div class="diff-current">
                      <span class="diff-label">当前值</span>
                      <code>{{ formatValue(issue.currentValue) }}</code>
                    </div>
                    <div class="diff-arrow">→</div>
                    <div class="diff-suggested">
                      <span class="diff-label">建议值</span>
                      <code>{{ formatValue(issue.suggestedValue) }}</code>
                    </div>
                  </div>
                </div>

                <div v-if="!issue.applied && !issue.skipped" class="issue-actions">
                  <button type="button" class="issue-btn apply jelly-hover" @click="reviewer.applyFix(idx)">
                    <span>🔧</span>
                    <span>修正</span>
                  </button>
                  <button type="button" class="issue-btn skip jelly-hover" @click="reviewer.skipFix(idx)">
                    <span>⏭</span>
                    <span>跳过</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- 批量操作 -->
            <div v-if="reviewer.pendingIssues.value > 0" class="review-batch-actions jelly-in">
              <button type="button" class="ai-btn primary jelly-hover" @click="handleApplyAll">
                <span>🔧</span>
                <span>全部修正 ({{ reviewer.pendingIssues.value }})</span>
              </button>
              <button type="button" class="ai-btn secondary jelly-hover" @click="reviewer.skipAllFixes()">
                <span>⏭</span>
                <span>全部跳过</span>
              </button>
            </div>

            <div class="review-finish-actions jelly-in">
              <button type="button" class="ai-btn secondary jelly-hover" @click="handleStartReview">
                <i class="fas fa-rotate"></i>
                <span>重新审查</span>
              </button>
              <button type="button" class="ai-btn primary jelly-hover" @click="handleClose">
                <i class="fas fa-check"></i>
                <span>完成</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 全局错误 -->
        <div v-if="reviewer.globalError.value" class="ai-global-error jelly-in">
          <span>⚠️</span>
          <span>{{ reviewer.globalError.value }}</span>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import { useDlcAiReviewer } from '../composables/useDlcAiReviewer'

const props = defineProps({
  visible: { type: Boolean, default: false },
  dlcId: { type: String, required: true }
})

const emit = defineEmits(['close', 'updated'])

const reviewer = useDlcAiReviewer()
const reviewStreamRef = ref(null)

const SECTION_LABELS = {
  meta: '基本信息', difficulty: '难度模式', era: '时代设定',
  race: '种族设定', talent: '天赋设定', map: '地图设定',
  worldbook: '世界书', prompt: '变量提示词'
}

function getSectionLabel(id) { return SECTION_LABELS[id] || id }
function getSeverityLabel(s) {
  return s === 'error' ? '错误' : s === 'warning' ? '警告' : '建议'
}
function formatValue(v) {
  if (v === null || v === undefined) return 'null'
  return typeof v === 'object' ? JSON.stringify(v) : String(v)
}

function getCrumbStyle(i) {
  const size = 3 + Math.random() * 5
  return {
    width: size + 'px', height: size + 'px',
    left: Math.random() * 100 + '%', top: Math.random() * 100 + '%',
    animationDelay: (Math.random() * 8) + 's',
    animationDuration: (6 + Math.random() * 10) + 's',
    opacity: 0.12 + Math.random() * 0.18
  }
}

watch(() => reviewer.streamingText.value, async () => {
  await nextTick()
  if (reviewStreamRef.value) reviewStreamRef.value.scrollTop = reviewStreamRef.value.scrollHeight
})

function handleStartReview() {
  if (!props.dlcId) return
  reviewer.startReview(props.dlcId)
}

async function handleApplyAll() {
  await reviewer.applyAllFixes()
  emit('updated')
}

function handleClose() {
  if (reviewer.isReviewing.value) reviewer.cancelReview()
  if (reviewer.appliedIssues.value > 0) emit('updated')
  emit('close')
}

function handleOverlayClick() {
  if (!reviewer.isReviewing.value) handleClose()
}
</script>

<style scoped>
/* ─── 果冻效果 ──────────────────────────────────── */
.jelly-hover {
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.jelly-hover:hover { transform: scale(1.05); }
.jelly-hover:active { transform: scale(0.95); transition-duration: 0.1s; }

.jelly-in {
  animation: jellyBounceIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
@keyframes jellyBounceIn {
  0% { opacity: 0; transform: scale(0.6) translateY(15px); }
  50% { transform: scale(1.06) translateY(-3px); }
  70% { transform: scale(0.97) translateY(1px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}

/* ─── 覆盖层 ──────────────────────────────────────── */
.ai-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(42, 31, 14, 0.55);
  backdrop-filter: blur(10px);
  padding: 20px;
}

.ai-modal-container.review-modal {
  position: relative;
  width: 100%;
  max-width: 720px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(165deg, #faf3e6 0%, #f0e8d5 30%, #e8dfc8 70%, #ddd4bd 100%);
  border: 3px solid #2a1f0e;
  border-radius: 28px;
  box-shadow:
    6px 6px 0 rgba(42, 31, 14, 0.6),
    0 20px 60px rgba(42, 31, 14, 0.25),
    inset 0 2px 0 rgba(255, 255, 255, 0.4);
  overflow: hidden;
}

/* ─── 浮动碎片 ──────────────────────────────────── */
.floating-crumbs {
  position: absolute; inset: 0;
  pointer-events: none; overflow: hidden; z-index: 0;
}
.crumb {
  position: absolute; border-radius: 50%;
  background: #d4a853;
  animation: crumbFloat linear infinite;
}
@keyframes crumbFloat {
  0% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-20px) rotate(180deg); }
  100% { transform: translateY(0) rotate(360deg); }
}

/* ─── 标题栏 ──────────────────────────────────────── */
.ai-modal-header {
  position: relative; z-index: 1;
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px 22px;
  background: linear-gradient(135deg, #2a1f0e, #3d2f1a);
  border-bottom: 3px solid #2a1f0e;
}
.ai-header-left { display: flex; align-items: center; gap: 14px; }
.ai-header-icon {
  position: relative;
  width: 46px; height: 46px;
  display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, #d4a853, #e8c06a);
  border-radius: 14px; font-size: 20px; color: #2a1f0e;
  border: 2px solid rgba(255,255,255,0.2);
  box-shadow: 0 4px 12px rgba(212, 168, 83, 0.4);
}
.icon-sparkle {
  position: absolute; font-size: 10px; color: #ffeaa7;
  animation: sparkleFloat 2s ease-in-out infinite;
}
.icon-sparkle.s1 { top: -4px; right: -2px; }
.icon-sparkle.s2 { bottom: -2px; left: -3px; animation-delay: 0.7s; }
@keyframes sparkleFloat {
  0%, 100% { opacity: 0.3; transform: scale(0.8) translateY(0); }
  50% { opacity: 1; transform: scale(1.2) translateY(-4px); }
}
.ai-header-title {
  margin: 0; font-size: 18px; font-weight: 800;
  color: #ffeaa7; letter-spacing: 1px;
  text-shadow: 0 1px 3px rgba(0,0,0,0.3);
}
.ai-header-subtitle {
  margin: 3px 0 0; font-size: 10px;
  color: rgba(255, 234, 167, 0.45); letter-spacing: 3px;
}
.ai-close-btn {
  width: 38px; height: 38px;
  border: 2px solid rgba(255,255,255,0.15);
  background: rgba(255,255,255,0.08);
  border-radius: 12px; color: rgba(255,234,167,0.6);
  font-size: 14px; cursor: pointer;
}
.ai-close-btn:hover {
  background: rgba(255,80,80,0.2);
  border-color: rgba(255,80,80,0.3); color: #ff6b6b;
}

/* ─── 内容区 ──────────────────────────────────────── */
.ai-modal-body {
  position: relative; z-index: 1;
  flex: 1; overflow-y: auto; padding: 24px;
  display: flex; flex-direction: column; gap: 18px;
}

/* ─── 进度条 ──────────────────────────────────────── */
.review-progress-section { display: flex; flex-direction: column; gap: 8px; }
.review-progress-header {
  display: flex; justify-content: space-between; align-items: center; font-size: 14px;
}
.review-progress-label {
  color: #2a1f0e; display: flex; align-items: center; gap: 8px; font-weight: 700;
}
.review-progress-count { color: #6b5d45; font-weight: 600; }
.review-progress-bar {
  height: 8px; background: rgba(42, 31, 14, 0.1);
  border-radius: 4px; overflow: hidden;
  border: 1px solid rgba(42, 31, 14, 0.15);
}
.review-progress-fill {
  height: 100%; position: relative; overflow: hidden;
  background: linear-gradient(90deg, #d4a853, #e8c06a, #f0d080);
  border-radius: 4px; transition: width 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.progress-shimmer {
  position: absolute; inset: 0;
  background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.4) 50%, transparent 100%);
  animation: shimmer 1.5s ease-in-out infinite;
}
@keyframes shimmer {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

/* ─── 流式输出 ─────────────────────────────────────── */
.review-stream-section {
  background: rgba(255, 255, 255, 0.5);
  border-radius: 16px;
  border: 2px solid rgba(42, 31, 14, 0.1);
  max-height: 180px; overflow-y: auto;
}
.review-stream-header {
  padding: 10px 14px; font-size: 13px; color: #6b5d45; font-weight: 600;
  display: flex; align-items: center; gap: 8px;
  border-bottom: 1px solid rgba(42, 31, 14, 0.06);
}
.review-stream-text {
  margin: 0; padding: 12px 14px;
  font-size: 11px; line-height: 1.65; color: #4a3d2a;
  white-space: pre-wrap; word-break: break-all;
  font-family: 'Cascadia Code', 'Fira Code', monospace;
}
.stream-cursor { color: #d4a853; animation: cursorBlink 0.8s step-end infinite; }
@keyframes cursorBlink { 0%, 50% { opacity: 1; } 51%, 100% { opacity: 0; } }

/* ─── 审查日志 ─────────────────────────────────────── */
.review-log-section { display: flex; flex-direction: column; gap: 4px; }
.review-log-item {
  display: flex; align-items: center; gap: 10px;
  padding: 8px 14px; border-radius: 10px;
  background: rgba(255, 255, 255, 0.3); font-size: 13px;
  border: 1px solid transparent;
  animation: itemSlideIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.review-log-item.ok { border-color: rgba(34, 197, 94, 0.15); }
.review-log-item.has_issues { border-color: rgba(212, 168, 83, 0.2); }
.review-log-item.error { border-color: rgba(220, 60, 60, 0.15); }
@keyframes itemSlideIn {
  0% { opacity: 0; transform: translateX(-10px); }
  100% { opacity: 1; transform: translateX(0); }
}

.log-icon { font-size: 16px; flex-shrink: 0; }
.log-label { color: #2a1f0e; flex: 1; font-weight: 600; }
.log-status {
  font-size: 11px; padding: 3px 10px; border-radius: 8px; font-weight: 700;
  border: 1px solid;
}
.log-status.ok { background: rgba(34, 197, 94, 0.08); color: #166534; border-color: rgba(34, 197, 94, 0.2); }
.log-status.warn { background: rgba(212, 168, 83, 0.1); color: #92400e; border-color: rgba(212, 168, 83, 0.2); }
.log-status.err { background: rgba(220, 60, 60, 0.06); color: #b91c1c; border-color: rgba(220, 60, 60, 0.15); }
.log-status.reviewing { background: rgba(212, 168, 83, 0.08); color: #a08040; border-color: rgba(212, 168, 83, 0.15); }

/* ─── 审查前状态 ───────────────────────────────────── */
.review-start-section {
  display: flex; flex-direction: column; align-items: center;
  gap: 14px; padding: 30px 20px; text-align: center;
}
.review-start-icon { font-size: 56px; }
.review-start-section h4 { margin: 0; font-size: 20px; color: #2a1f0e; font-weight: 900; }
.review-start-section p {
  margin: 0; font-size: 14px; color: #6b5d45; max-width: 440px; line-height: 1.6;
}
.review-start-actions { display: flex; gap: 12px; padding-top: 8px; }

/* ─── 总览卡片 ──────────────────────────────────────── */
.review-summary-card {
  display: flex; justify-content: center; gap: 32px;
  padding: 20px; background: rgba(255, 255, 255, 0.4);
  border-radius: 18px; border: 2px solid rgba(42, 31, 14, 0.08);
}
.summary-stat { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.stat-icon { font-size: 24px; }
.stat-number { font-size: 32px; font-weight: 900; color: #2a1f0e; }
.stat-number.has-issues { color: #d97706; }
.stat-number.no-issues { color: #16a34a; }
.stat-number.applied { color: #16a34a; }
.stat-number.pending { color: #a08040; }
.stat-label { font-size: 12px; color: #6b5d45; font-weight: 600; }

/* ─── 无问题 ───────────────────────────────────────── */
.review-no-issues {
  display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 24px;
}
.no-issues-icon { font-size: 56px; }
.review-no-issues h4 { margin: 0; font-size: 20px; color: #2a1f0e; font-weight: 900; }
.review-no-issues p { margin: 0; font-size: 13px; color: #6b5d45; }

/* ─── 问题列表 ──────────────────────────────────────── */
.review-issues-list { display: flex; flex-direction: column; gap: 12px; }

.review-issue-card {
  background: rgba(255, 255, 255, 0.45);
  border-radius: 16px; border: 2px solid rgba(42, 31, 14, 0.1);
  overflow: hidden; transition: all 0.3s;
}
.review-issue-card.applied { opacity: 0.5; border-color: rgba(34, 197, 94, 0.25); }
.review-issue-card.skipped { opacity: 0.35; }
.review-issue-card.error { border-left: 4px solid rgba(220, 60, 60, 0.5); }
.review-issue-card.warning { border-left: 4px solid rgba(212, 168, 83, 0.5); }
.review-issue-card.suggestion { border-left: 4px solid rgba(59, 130, 246, 0.4); }

.issue-header {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 14px; background: rgba(0, 0, 0, 0.03);
  border-bottom: 1px solid rgba(42, 31, 14, 0.06);
}
.issue-severity {
  display: flex; align-items: center; gap: 6px;
  font-size: 12px; font-weight: 700; color: #2a1f0e;
}
.issue-section-badge {
  font-size: 10px; padding: 2px 8px; border-radius: 8px;
  background: rgba(212, 168, 83, 0.12); color: #6b5d45;
  margin-left: auto; font-weight: 600;
  border: 1px solid rgba(212, 168, 83, 0.2);
}
.issue-status-badge {
  font-size: 10px; padding: 3px 8px; border-radius: 8px;
  font-weight: 700;
}
.issue-status-badge.applied { background: rgba(34, 197, 94, 0.1); color: #166534; }
.issue-status-badge.skipped { background: rgba(42, 31, 14, 0.05); color: #9a8c72; }

.issue-body { padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
.issue-field {
  display: flex; align-items: center; gap: 6px;
  font-size: 11px; color: #9a8c72;
}
.issue-field code {
  background: rgba(42, 31, 14, 0.06); padding: 2px 6px;
  border-radius: 6px; font-family: 'Cascadia Code', monospace; font-size: 11px;
}
.issue-problem { margin: 0; font-size: 13px; color: #2a1f0e; line-height: 1.55; }
.issue-suggestion {
  margin: 0; font-size: 12px; color: #a08040;
  display: flex; align-items: flex-start; gap: 6px; line-height: 1.55;
}

.issue-diff {
  display: flex; align-items: center; gap: 12px;
  padding: 10px 14px; background: rgba(42, 31, 14, 0.04);
  border-radius: 10px;
}
.diff-current, .diff-suggested {
  display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 0;
}
.diff-label { font-size: 10px; color: #9a8c72; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; }
.diff-current code {
  color: #b91c1c; background: rgba(220, 60, 60, 0.06);
  padding: 4px 8px; border-radius: 6px; font-size: 12px;
  font-family: 'Cascadia Code', monospace; word-break: break-all;
}
.diff-suggested code {
  color: #166534; background: rgba(34, 197, 94, 0.06);
  padding: 4px 8px; border-radius: 6px; font-size: 12px;
  font-family: 'Cascadia Code', monospace; word-break: break-all;
}
.diff-arrow { color: #9a8c72; font-size: 16px; flex-shrink: 0; font-weight: 800; }

.issue-actions { display: flex; gap: 8px; padding: 8px 14px 14px; }
.issue-btn {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 7px 16px; border: 2px solid #2a1f0e;
  border-radius: 10px; font-size: 12px; font-weight: 700;
  cursor: pointer; font-family: inherit;
  box-shadow: 2px 2px 0 rgba(42, 31, 14, 0.4);
}
.issue-btn:active { box-shadow: 0 0 0; transform: translate(2px, 2px) scale(0.97) !important; }
.issue-btn.apply { background: linear-gradient(135deg, #d4a853, #e8c06a); color: #2a1f0e; }
.issue-btn.apply:hover { background: linear-gradient(135deg, #e8c06a, #f0d080); }
.issue-btn.skip { background: #e8dfd0; color: #6b5d45; }
.issue-btn.skip:hover { background: #f0e8d5; }

/* ─── 批量操作 ──────────────────────────────────────── */
.review-batch-actions { display: flex; justify-content: center; gap: 12px; padding: 8px 0; }
.review-finish-actions { display: flex; justify-content: center; gap: 12px; padding-top: 8px; }
.review-actions { display: flex; justify-content: center; gap: 12px; }

/* ─── 按钮 ─────────────────────────────────────────── */
.ai-btn {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 11px 22px; border: 2px solid #2a1f0e;
  border-radius: 14px; font-size: 14px; font-weight: 700;
  cursor: pointer; font-family: inherit;
  box-shadow: 3px 3px 0 rgba(42, 31, 14, 0.5);
  transition: all 0.2s;
}
.ai-btn:active { box-shadow: 1px 1px 0 rgba(42, 31, 14, 0.5); transform: translate(2px, 2px) scale(0.97) !important; }
.ai-btn.primary { background: linear-gradient(135deg, #d4a853, #e8c06a); color: #2a1f0e; }
.ai-btn.primary:hover { background: linear-gradient(135deg, #e8c06a, #f0d080); box-shadow: 4px 4px 0 rgba(42, 31, 14, 0.6); }
.ai-btn.primary.cookie-ready { animation: cookieReady 1.5s ease-in-out infinite; }
@keyframes cookieReady {
  0%, 100% { box-shadow: 3px 3px 0 rgba(42, 31, 14, 0.5); }
  50% { box-shadow: 3px 3px 0 rgba(42, 31, 14, 0.5), 0 0 20px rgba(212, 168, 83, 0.4); }
}
.btn-cookie { font-size: 18px; display: inline-block; animation: btnSpin 3s linear infinite; }
@keyframes btnSpin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
.ai-btn.secondary { background: #e8dfd0; color: #2a1f0e; }
.ai-btn.secondary:hover { background: #f0e8d5; }
.ai-btn.danger { background: rgba(220, 60, 60, 0.1); color: #b91c1c; border-color: rgba(185, 28, 28, 0.3); }
.ai-btn.danger:hover { background: rgba(220, 60, 60, 0.18); }

/* ─── 全局错误 ──────────────────────────────────────── */
.ai-global-error {
  display: flex; align-items: center; gap: 10px;
  padding: 12px 24px; background: rgba(220, 60, 60, 0.08);
  border-top: 2px solid rgba(220, 60, 60, 0.15);
  font-size: 13px; color: #b91c1c;
}

/* ─── 动画 ──────────────────────────────────────────── */
.ai-modal-enter-active { transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1); }
.ai-modal-leave-active { transition: all 0.25s ease-in; }
.ai-modal-enter-from { opacity: 0; }
.ai-modal-enter-from .ai-modal-container { transform: scale(0.7) rotate(-3deg); opacity: 0; }
.ai-modal-leave-to { opacity: 0; }
.ai-modal-leave-to .ai-modal-container { transform: scale(0.9) rotate(2deg); opacity: 0; }

/* ─── 滚动条 ──────────────────────────────────────── */
.ai-modal-body::-webkit-scrollbar,
.review-stream-section::-webkit-scrollbar { width: 6px; }
.ai-modal-body::-webkit-scrollbar-track,
.review-stream-section::-webkit-scrollbar-track { background: transparent; }
.ai-modal-body::-webkit-scrollbar-thumb,
.review-stream-section::-webkit-scrollbar-thumb { background: rgba(212, 168, 83, 0.3); border-radius: 3px; }

/* ─── 移动端 ────────────────────────────────────────── */
@media (max-width: 640px) {
  .ai-modal-overlay { padding: 10px; }
  .ai-modal-container.review-modal { max-height: 95vh; border-radius: 20px; }
  .ai-modal-header { padding: 12px 16px; }
  .ai-modal-body { padding: 16px; }
  .review-summary-card { gap: 16px; padding: 14px; }
  .issue-diff { flex-direction: column; }
  .diff-arrow { transform: rotate(90deg); }
}
</style>