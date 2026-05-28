// 音效管理器
class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.volume = 0.5; // 0-1 音效音量
    this.bgmVolume = 0.1; // 0-1 BGM音量（默认10%）
    this.oscillators = new Map();
    
    // BGM相关
    this.bgmAudio = null;
    this.bgmEnabled = true;
    this.bgmLoaded = false;
    this.bgmPlaying = false;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
  }

  setVolume(volume) {
    // volume: 0-100
    this.volume = Math.max(0, Math.min(1, volume / 100));
  }

  setBgmEnabled(enabled) {
    this.bgmEnabled = enabled;
    if (this.bgmAudio) {
      if (enabled && !this.bgmPlaying) {
        this.playBgm();
      } else if (!enabled && this.bgmPlaying) {
        this.pauseBgm();
      }
    }
  }

  setBgmVolume(volume) {
    // volume: 0-100
    this.bgmVolume = Math.max(0, Math.min(1, volume / 100));
    if (this.bgmAudio) {
      this.bgmAudio.volume = this.bgmVolume;
    }
  }

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      // 创建主增益节点用于音量控制
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this.masterGain.gain.value = this.volume;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    // 更新音量
    if (this.masterGain) {
      this.masterGain.gain.value = this.volume;
    }
  }

  // 获取输出节点（应用音量控制）
  getOutput() {
    return this.masterGain || this.ctx.destination;
  }

  // BGM相关方法
  async loadBgm(url) {
    try {
      if (this.bgmAudio) {
        this.bgmAudio.pause();
        this.bgmAudio.src = '';
        this.bgmAudio = null;
        this.bgmLoaded = false;
      }
      
      // 创建音频元素
      this.bgmAudio = new Audio();
      this.bgmAudio.loop = true;
      this.bgmAudio.volume = this.bgmVolume;
      this.bgmAudio.preload = 'auto';
      
      // 返回一个Promise，等待音频可以播放
      return new Promise((resolve) => {
        // 成功加载
        this.bgmAudio.addEventListener('canplaythrough', () => {
          this.bgmLoaded = true;
          console.log('BGM loaded successfully');
          resolve(true);
        }, { once: true });
        
        // 加载错误
        this.bgmAudio.addEventListener('error', (e) => {
          console.warn('BGM load error:', e.target.error?.message || 'Unknown error');
          this.bgmLoaded = false;
          resolve(false);
        }, { once: true });
        
        // 循环播放保障
        this.bgmAudio.addEventListener('ended', () => {
          if (this.bgmEnabled && this.bgmPlaying) {
            this.bgmAudio.currentTime = 0;
            this.bgmAudio.play().catch(() => {});
          }
        });
        
        // 设置源并开始加载
        this.bgmAudio.src = url;
        this.bgmAudio.load();
        
        // 超时处理 - 5秒后如果还没加载完成，返回false
        setTimeout(() => {
          if (!this.bgmLoaded) {
            console.warn('BGM load timeout');
            resolve(false);
          }
        }, 5000);
      });
    } catch (error) {
      console.error('Failed to load BGM:', error);
      return false;
    }
  }

  async playBgm() {
    if (!this.bgmAudio || !this.bgmEnabled) return false;
    
    try {
      this.bgmAudio.volume = this.bgmVolume;
      await this.bgmAudio.play();
      this.bgmPlaying = true;
      return true;
    } catch (error) {
      console.error('Failed to play BGM:', error);
      return false;
    }
  }

  pauseBgm() {
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmPlaying = false;
    }
  }

  stopBgm() {
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio.currentTime = 0;
      this.bgmPlaying = false;
    }
  }

  // 淡入BGM
  async fadeInBgm(duration = 2000) {
    if (!this.bgmAudio || !this.bgmEnabled || !this.bgmLoaded) {
      console.warn('BGM not ready for fadeIn');
      return false;
    }
    
    const targetVolume = this.bgmVolume;
    this.bgmAudio.volume = 0;
    
    try {
      // 确保从头开始播放
      this.bgmAudio.currentTime = 0;
      await this.bgmAudio.play();
      this.bgmPlaying = true;
    } catch (error) {
      console.warn('Failed to play BGM (user interaction may be required):', error.message);
      return false;
    }
    
    const startTime = Date.now();
    const fadeInterval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(1, elapsed / duration);
      
      if (this.bgmAudio) {
        this.bgmAudio.volume = targetVolume * progress;
      }
      
      if (progress >= 1) {
        clearInterval(fadeInterval);
      }
    }, 50);
    
    return true;
  }

  // 淡出BGM
  fadeOutBgm(duration = 1000) {
    if (!this.bgmAudio || !this.bgmPlaying) return;
    
    const startVolume = this.bgmAudio.volume;
    const startTime = Date.now();
    
    const fadeInterval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(1, elapsed / duration);
      this.bgmAudio.volume = startVolume * (1 - progress);
      
      if (progress >= 1) {
        clearInterval(fadeInterval);
        this.pauseBgm();
        this.bgmAudio.volume = this.bgmVolume; // 恢复原音量设置
      }
    }, 50);
  }

  playClick() {
    if (!this.enabled) return;
    this.init();
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.connect(gain);
    gain.connect(this.getOutput());
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(400, this.ctx.currentTime + 0.1);
    
    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  }

  playConfirm() {
    if (!this.enabled) return;
    this.init();
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.connect(gain);
    gain.connect(this.getOutput());
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(1200, this.ctx.currentTime + 0.1);
    
    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.2);
  }

  playCancel() {
    if (!this.enabled) return;
    this.init();
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.connect(gain);
    gain.connect(this.getOutput());
    
    osc.type = 'square';
    osc.frequency.setValueAtTime(300, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(150, this.ctx.currentTime + 0.15);
    
    gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  }

  playSuccess() {
    if (!this.enabled) return;
    this.init();
    
    const now = this.ctx.currentTime;
    const output = this.getOutput();
    
    // Arpeggio C-E-G
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.connect(gain);
      gain.connect(output);
      
      osc.type = 'sine';
      osc.frequency.value = freq;
      
      gain.gain.setValueAtTime(0, now + i * 0.1);
      gain.gain.linearRampToValueAtTime(0.1, now + i * 0.1 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.1 + 0.3);
      
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.3);
    });
  }

  playError() {
    if (!this.enabled) return;
    this.init();
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.connect(gain);
    gain.connect(this.getOutput());
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(100, this.ctx.currentTime + 0.2);
    
    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.3);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.3);
  }

  playClose() {
    if (!this.enabled) return;
    this.init();
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.connect(gain);
    gain.connect(this.getOutput());
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, this.ctx.currentTime + 0.15);
    
    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  }

  playMapOpen() {
    if (!this.enabled) return;
    this.init();
    
    // 模拟纸张展开/地图打开的声音
    const bufferSize = this.ctx.sampleRate * 0.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    // 生成粉红噪音
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + (0.02 * white)) / 1.02;
      lastOut = data[i];
      data[i] *= 3.5; 
    }
    
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    
    // 带通滤波模拟纸张摩擦
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 800;
    filter.Q.value = 0.5;
    
    const gain = this.ctx.createGain();
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutput());
    
    // 音量包络：快速淡入淡出
    gain.gain.setValueAtTime(0, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.3, this.ctx.currentTime + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.4);
    
    noise.start();
  }

  playPageTurn() {
    if (!this.enabled) return;
    this.init();
    
    const bufferSize = this.ctx.sampleRate * 0.3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1000;
    
    const gain = this.ctx.createGain();
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutput());
    
    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.2);
    
    noise.start();
  }

  playDragStart() {
    if (!this.enabled) return;
    this.init();
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.connect(gain);
    gain.connect(this.getOutput());
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(200, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(300, this.ctx.currentTime + 0.2);
    
    gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.1, this.ctx.currentTime + 0.1);
    
    osc.start();
    this.oscillators.set('drag', { osc, gain });
  }

  playDragMove(velocity = 1) {
    if (!this.enabled || !this.oscillators.has('drag')) return;
    const { osc, gain } = this.oscillators.get('drag');
    
    // 根据速度调整音调和音量
    const targetFreq = 300 + Math.min(velocity * 10, 200);
    const targetGain = 0.05 + Math.min(velocity * 0.005, 0.1);
    
    osc.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.1);
    gain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.1);
  }

  playDragEnd() {
    if (!this.enabled) return;
    
    if (this.oscillators.has('drag')) {
      const { osc, gain } = this.oscillators.get('drag');
      gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
      osc.stop(this.ctx.currentTime + 0.1);
      this.oscillators.delete('drag');
    }

    // 放置音效
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.connect(gain);
    gain.connect(this.getOutput());
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.15);
    
    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  }

  playInteraction() {
    if (!this.enabled) return;
    this.init();
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.connect(gain);
    gain.connect(this.getOutput());
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(800, this.ctx.currentTime + 0.3);
    
    gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.2, this.ctx.currentTime + 0.15);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.3);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.3);
  }
  
  playHover() {
    if (!this.enabled) return;
    this.init();
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.connect(gain);
    gain.connect(this.getOutput());
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, this.ctx.currentTime);
    
    gain.gain.setValueAtTime(0.02, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  }

  playIntroChar() {
    if (!this.enabled) return;
    this.init();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.connect(gain);
    gain.connect(this.getOutput());

    // 模拟可爱的说话音效 (高音短促)
    osc.type = 'triangle';
    // 稍微随机化频率，模拟不同的音节
    const baseFreq = 800 + Math.random() * 300;
    osc.frequency.setValueAtTime(baseFreq, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.8, this.ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.08);
  }

  // 播放角色说话音效 (根据文本长度和角色ID生成独特音色)
  playDifficultySelect() {
    if (!this.enabled) return;
    this.init();
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.connect(gain);
    gain.connect(this.getOutput());
    
    // 沉重的打击感 + 回响
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(100, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, this.ctx.currentTime + 0.3);
    
    gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.4);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.4);
    
    // 添加高频泛音
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.connect(gain2);
    gain2.connect(this.getOutput());
    
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(200, this.ctx.currentTime);
    osc2.frequency.linearRampToValueAtTime(400, this.ctx.currentTime + 0.1);
    
    gain2.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain2.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.3);
    
    osc2.start();
    osc2.stop(this.ctx.currentTime + 0.3);
  }

  playDoorOpen() {
    if (!this.enabled) return;
    this.init();
    
    // 模拟沉重大门开启的声音 (低频摩擦 + 混响感)
    const duration = 1.5;
    const now = this.ctx.currentTime;
    
    // 低频隆隆声
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.getOutput());
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(60, now);
    osc.frequency.linearRampToValueAtTime(40, now + duration);
    
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.5);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
    
    osc.start();
    osc.stop(now + duration);
    
    // 摩擦的高频噪音 (使用调制)
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    const modOsc = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    
    modOsc.connect(modGain);
    modGain.connect(osc2.frequency);
    osc2.connect(gain2);
    gain2.connect(this.getOutput());
    
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(100, now);
    
    modOsc.type = 'sawtooth';
    modOsc.frequency.setValueAtTime(20, now);
    modGain.gain.setValueAtTime(500, now);
    
    gain2.gain.setValueAtTime(0, now);
    gain2.gain.linearRampToValueAtTime(0.05, now + 0.2);
    gain2.gain.exponentialRampToValueAtTime(0.01, now + duration * 0.8);
    
    osc2.start();
    modOsc.start();
    osc2.stop(now + duration);
    modOsc.stop(now + duration);
  }

  playActorSpeech(text, actorId) {
    if (!this.enabled || !text) return;
    this.init();

    const output = this.getOutput();

    // 根据 actorId 生成唯一的音调基准 (简单的哈希)
    let hash = 0;
    for (let i = 0; i < actorId.length; i++) {
      hash = actorId.charCodeAt(i) + ((hash << 5) - hash);
    }
    // 将 hash 映射到 400Hz - 1200Hz 范围
    const basePitch = 400 + (Math.abs(hash) % 800);
    
    // 根据文本长度决定播放时长，但限制最大时长
    const duration = Math.min(text.length * 0.05, 1.5);
    // 模拟说话的音节数量
    const syllables = Math.min(text.length, 15);

    const now = this.ctx.currentTime;

    for (let i = 0; i < syllables; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.connect(gain);
      gain.connect(output);

      // 随机波形增加音色差异
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';

      // 每一个音节的频率在基准音调附近波动
      const pitchVar = (Math.random() - 0.5) * 200;
      const freq = basePitch + pitchVar;

      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.8, now + i * 0.08 + 0.05);

      // 音量包络
      gain.gain.setValueAtTime(0, now + i * 0.08);
      gain.gain.linearRampToValueAtTime(0.05, now + i * 0.08 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.06);

      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.06);
    }
  }

  // 全息/魔法面板打开音效
  playHologramOpen() {
    if (!this.enabled) return;
    this.init();
    const now = this.ctx.currentTime;
    
    // 高频扫描声 + 低频嗡鸣
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.getOutput());
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.3);
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
    
    osc.start(now);
    osc.stop(now + 0.4);
  }

  // 全息/魔法面板关闭音效
  playHologramClose() {
    if (!this.enabled) return;
    this.init();
    const now = this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.getOutput());
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.2);
    
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    
    osc.start(now);
    osc.stop(now + 0.2);
  }

  // 标签切换音效
  playTabSwitch() {
    if (!this.enabled) return;
    this.init();
    const now = this.ctx.currentTime;
    
    // 清脆的短音
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.getOutput());
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1200, now);
    
    gain.gain.setValueAtTime(0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    
    osc.start(now);
    osc.stop(now + 0.05);
  }
}

export const soundManager = new SoundManager();
