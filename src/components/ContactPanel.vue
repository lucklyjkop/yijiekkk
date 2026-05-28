<template>
  <Transition name="contact">
    <div v-if="visible" class="contact-screen">
      <!-- 背景层 -->
      <div class="background-layer">
        <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
        <div class="bg-gradient"></div>
        <div class="bg-overlay"></div>
      </div>

      <div class="main-content">
        <div class="header-section">
          <h2 class="page-title">联系我们</h2>
          <div class="title-decoration"></div>
          <p class="page-subtitle">欢迎加入交流社群，获取最新动态与项目支持方式</p>
        </div>

        <div class="contact-container">
          <div
            v-for="item in contactItems"
            :key="item.key"
            class="contact-card"
            @click="openLink(item.link)"
            @mouseenter="soundManager.playHover()"
          >
            <div class="card-glow"></div>
            <div class="card-border"></div>

            <div class="card-frame">
              <div class="frame-corner corner-tl"></div>
              <div class="frame-corner corner-tr"></div>
              <div class="frame-corner corner-bl"></div>
              <div class="frame-corner corner-br"></div>
              <div class="frame-line frame-line-top"></div>
              <div class="frame-line frame-line-bottom"></div>
            </div>

            <div class="card-content">
              <div class="contact-icon">
                <i :class="item.icon"></i>
              </div>

              <div class="contact-info">
                <h3 class="contact-name">{{ item.name }}</h3>
                <span class="contact-name-en">{{ item.nameEn }}</span>
              </div>

              <div class="contact-desc">
                <p>{{ item.desc }}</p>
              </div>

              <div class="contact-status">
                <i class="fas fa-arrow-up-right-from-square"></i>
                {{ item.status }}
              </div>
            </div>
          </div>
        </div>

        <div class="action-bar">
          <button class="action-btn back-btn" @click="handleClose" @mouseenter="soundManager.playHover()">
            <i class="fas fa-arrow-left"></i>
            <span>返回</span>
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { soundManager } from '../utils/sound'
import startBg from '../assets/start_bg.jpg'

defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close'])

const contactItems = [
  {
    key: 'discord',
    name: 'DC群聊',
    nameEn: 'DISCORD COMMUNITY',
    icon: 'fab fa-discord',
    desc: '加入 Discord 社区，获取最新公告、玩法讨论与卡包分享。',
    status: '立即加入',
    link: 'https://discord.gg/DdUnPKM7Dq'
  },
  {
    key: 'support',
    name: '支持一下',
    nameEn: 'SUPPORT US',
    icon: 'fas fa-heart',
    desc: '请作者喝杯咖啡 ☕',
    status: '点击支持',
    link: 'https://afdian.com/a/lucklyjkop'
  }
]

function handleClose() {
  soundManager.playClick()
  emit('close')
}

function openLink(url) {
  soundManager.playClick()
  window.open(url, '_blank', 'noopener,noreferrer')
}
</script>

<style scoped>
.contact-screen {
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-glow: rgba(212, 168, 83, 0.4);
  --bg-dark: #0f0f1a;
  --text-primary: #ffffff;
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-dim: rgba(255, 255, 255, 0.4);
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);

  position: fixed;
  inset: 0;
  background: var(--bg-dark);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 110;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  overflow: hidden;
}

.background-layer {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.bg-image {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  filter: blur(4px);
  transform: scale(1.1);
}

.bg-gradient {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, transparent 0%, var(--bg-dark) 100%);
}

.bg-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 15, 26, 0.85);
}

.main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 1200px;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
}

.header-section {
  text-align: center;
  margin-bottom: 42px;
}

.page-title {
  font-size: 36px;
  color: var(--text-primary);
  margin: 0 0 16px;
  letter-spacing: 4px;
  font-weight: 300;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
}

.title-decoration {
  width: 60px;
  height: 3px;
  background: var(--gold-primary);
  margin: 0 auto 14px;
  box-shadow: 0 0 10px var(--gold-glow);
}

.page-subtitle {
  margin: 0;
  color: var(--text-dim);
  font-size: 14px;
  letter-spacing: 1px;
}

.contact-container {
  display: flex;
  justify-content: center;
  gap: 24px;
  width: 100%;
  flex-wrap: wrap;
  perspective: 1000px;
}

.contact-card {
  position: relative;
  width: 260px;
  height: 320px;
  background: var(--glass-bg);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  overflow: hidden;
  backdrop-filter: blur(10px);
}

.contact-card:hover {
  transform: translateY(-10px);
  background: rgba(255, 255, 255, 0.08);
  box-shadow: 0 15px 30px rgba(0, 0, 0, 0.3);
}

.card-border {
  position: absolute;
  inset: 0;
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  transition: all 0.3s ease;
}

.contact-card:hover .card-border {
  border-color: rgba(212, 168, 83, 0.5);
  box-shadow: inset 0 0 20px rgba(212, 168, 83, 0.1);
}

.card-frame {
  position: absolute;
  inset: 8px;
  pointer-events: none;
  z-index: 1;
  opacity: 0.3;
  transition: opacity 0.3s;
}

.contact-card:hover .card-frame {
  opacity: 0.8;
}

.frame-corner {
  position: absolute;
  width: 10px;
  height: 10px;
}

.frame-corner::before,
.frame-corner::after {
  content: '';
  position: absolute;
  background: var(--gold-primary);
}

.corner-tl {
  top: 0;
  left: 0;
}

.corner-tl::before {
  top: 0;
  left: 0;
  width: 10px;
  height: 1px;
}

.corner-tl::after {
  top: 0;
  left: 0;
  width: 1px;
  height: 10px;
}

.corner-tr {
  top: 0;
  right: 0;
}

.corner-tr::before {
  top: 0;
  right: 0;
  width: 10px;
  height: 1px;
}

.corner-tr::after {
  top: 0;
  right: 0;
  width: 1px;
  height: 10px;
}

.corner-bl {
  bottom: 0;
  left: 0;
}

.corner-bl::before {
  bottom: 0;
  left: 0;
  width: 10px;
  height: 1px;
}

.corner-bl::after {
  bottom: 0;
  left: 0;
  width: 1px;
  height: 10px;
}

.corner-br {
  bottom: 0;
  right: 0;
}

.corner-br::before {
  bottom: 0;
  right: 0;
  width: 10px;
  height: 1px;
}

.corner-br::after {
  bottom: 0;
  right: 0;
  width: 1px;
  height: 10px;
}

.frame-line {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: 40%;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--gold-primary), transparent);
  opacity: 0.5;
}

.frame-line-top {
  top: 0;
}

.frame-line-bottom {
  bottom: 0;
}

.card-content {
  position: relative;
  z-index: 2;
  height: 100%;
  padding: 30px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.contact-icon {
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  color: var(--text-dim);
  margin-bottom: 24px;
  transition: all 0.3s ease;
}

.contact-card:hover .contact-icon {
  color: var(--gold-primary);
  transform: scale(1.1);
  text-shadow: 0 0 15px var(--gold-glow);
}

.contact-info {
  margin-bottom: 20px;
}

.contact-name {
  font-size: 20px;
  color: var(--text-secondary);
  margin: 0 0 4px;
  font-weight: 500;
  transition: color 0.3s ease;
}

.contact-card:hover .contact-name {
  color: var(--text-primary);
}

.contact-name-en {
  font-size: 10px;
  color: var(--text-dim);
  letter-spacing: 2px;
  text-transform: uppercase;
}

.contact-desc {
  flex: 1;
  font-size: 12px;
  color: var(--text-dim);
  line-height: 1.6;
  opacity: 0.75;
  margin-bottom: 15px;
}

.contact-card:hover .contact-desc {
  opacity: 1;
  color: var(--text-secondary);
}

.contact-status {
  font-size: 12px;
  padding: 4px 12px;
  border-radius: 20px;
  color: var(--gold-light);
  border: 1px solid rgba(212, 168, 83, 0.3);
  background: rgba(212, 168, 83, 0.1);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.action-bar {
  margin-top: 56px;
  display: flex;
  justify-content: center;
}

.action-btn {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 32px;
  background: transparent;
  border: none;
  font-size: 16px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.3s ease;
  overflow: hidden;
  border-radius: 4px;
}

.back-btn:hover {
  color: var(--text-primary);
  transform: translateX(-4px);
}

.contact-enter-active,
.contact-leave-active {
  transition: opacity 0.4s ease;
}

.contact-enter-from,
.contact-leave-to {
  opacity: 0;
}

@media (max-width: 768px) {
  .main-content {
    padding: 24px 16px;
  }

  .header-section {
    margin-bottom: 24px;
  }

  .page-title {
    font-size: 30px;
    letter-spacing: 2px;
  }

  .page-subtitle {
    font-size: 12px;
  }

  .contact-container {
    flex-direction: column;
    align-items: center;
    width: 100%;
    height: 62vh;
    overflow-y: auto;
    padding-bottom: 12px;
    gap: 12px;
    flex-wrap: nowrap;
  }

  .contact-card {
    width: 100%;
    max-width: 340px;
    height: 100px;
    flex-shrink: 0;
  }

  .card-content {
    flex-direction: row;
    align-items: center;
    text-align: left;
    gap: 15px;
    padding: 0 20px;
    width: 100%;
  }

  .contact-icon {
    margin: 0;
    width: 40px;
    height: 40px;
    font-size: 20px;
  }

  .contact-info {
    flex: 1;
    margin: 0;
  }

  .contact-name {
    font-size: 16px;
  }

  .contact-desc {
    display: none;
  }

  .contact-status {
    font-size: 10px;
    padding: 2px 8px;
  }

  .action-bar {
    margin-top: 30px;
  }
}
</style>
