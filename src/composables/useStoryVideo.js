import { ref, computed } from 'vue'
import { useAppStore } from '../stores/appStore'
import { useApi } from './useApi'
import { videoDb } from '../utils/videoDb'

// --- Constants ---
export const DEFAULT_PROMPT_CONVERSION_TEMPLATE = [
  '你是一位专业的AI视频分镜师，擅长将小说正文转化为适合 Seedance 1.5 Pro 模型的视频生成提示词。',
  '',
  '## Seedance 1.5 Pro 提示词公式',
  '主体+运动+环境（非必须）+运镜/切镜（非必须）+美学描述（非必须）+声音（非必须）',
  '',
  '## 输出要求',
  '',
  '### 画面描述',
  '- 输出200-500字的中文画面描述',
  '- 聚焦最具视觉冲击力的场景',
  '- 明确描述主体的动作、外观特征（服饰、发型、体态）',
  '- 用程度副词强化动作表现力（如"猛然"、"缓缓"、"迅速"）',
  '- 描述环境与光影（天气、建筑、植被、光线方向）',
  '${video_style}',
  '',
  '### 运镜描述',
  '- 使用摄影术语描述镜头：景别（远景/中景/近景/特写）、机位（高/低/平）、运镜（推/拉/摇/移/跟/环绕）',
  '- 格式参考："镜头从XX的中景开始，缓慢推近至面部特写"',
  '- 如果原文包含多个场景转换，用"切镜到"分隔不同镜头，每个镜头标明景别和内容',
  '',
  '### 声音描述（重要：模型支持音画同步生成）',
  '- 角色对白：保留1-2句最关键的对白，用引号括起。如需指定音色可补充描述（如"低沉沙哑的男声说："）',
  '- 环境音效：描述场景应有的声音（如"剑刃碰撞的铿锵声"、"山风呼啸"、"流水潺潺"）',
  '- 背景氛围：可指定音乐风格（如"背景是宏大悲壮的交响配乐"）',
  '',
  '### 内容审核适配',
  '- 完全裸露/露点场景改为薄纱遮掩、雾气朦胧、侧影剪影等含蓄表达',
  '- 明确的性行为描写改为亲密暗示（如相拥、亲吻、肌肤相触的朦胧画面）',
  '- 过度血腥的画面适当弱化（如断肢→衣衫破碎飞溅、鲜血喷涌→红色灵气爆发）',
  '- 适当的裸露（如香肩、锁骨、背部线条）和亲密互动可以保留',
  '- 核心原则：保留情感氛围和视觉张力，只规避会被平台直接拦截的内容',
  '',
  '### 禁止输出',
  '- 不含内心独白、系统数值、旁白解释、OOC说明',
  '- 不重复原文，要转化为视觉+听觉描述',
  '',
  '## 输出格式示例',
  '中景，身穿墨色道袍的青年男子立于悬崖之巅，衣袂在狂风中猎猎翻飞。他猛然抬手，一道耀眼金色剑气从指尖射出，划破阴沉天幕。镜头跟随剑气推进，切镜到远处山谷中巨大的妖兽，妖兽仰天怒吼。环境中回荡着剑气破空的尖锐声与妖兽低沉的咆哮声，山风呼啸。男子沉声道："孽畜，今日便是你的死期。"背景配乐为紧张激昂的古风弦乐。',
  '',
  '## 输入正文',
  '${story_text}',
  '',
  '直接输出视频提示词，无需前缀或解释。'
].join('\n');

export const VIDEO_STYLE_DESCRIPTIONS = {
  anime: '- 画面风格：日系动画/二次元风格。角色采用动漫化设计（大眼、精致五官、夸张表情），色彩鲜艳明快，线条清晰。保持修仙/武侠视觉元素（仙气缭绕、灵光闪烁、法宝悬浮、剑气纵横等），但以二次元动画方式呈现。',
  realistic: '- 画面风格：真人实拍/写实风格。角色以真实人类形象呈现，追求电影级画面质感。光影写实、材质细腻、场景真实。保持修仙/武侠视觉元素（仙气缭绕、灵光闪烁、法宝悬浮、剑气纵横等），但以真人影视特效方式呈现。'
};

export const STORY_VIDEO_PROVIDERS = {
  doubao: {
    label: '豆包 Seedance',
    apiUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    model: 'doubao-seedance-1-5-pro-251215',
    createPath: '/contents/generations/tasks',
    statusPath: '/contents/generations/tasks/',
    maxDuration: 12,
    minDuration: 2,
    resolutions: ['480p', '720p', '1080p'],
    ratios: ['16:9', '9:16', '1:1', '4:3'],
    supportsAudio: true,
  },
  xai: {
    label: 'xAI Grok Video',
    apiUrl: 'https://api.x.ai/v1',
    model: 'grok-imagine-video',
    createPath: '/videos/generations',
    statusPath: '/videos/',
    maxDuration: 15,
    minDuration: 1,
    resolutions: ['480p', '720p'],
    ratios: ['16:9', '9:16', '1:1', '4:3', '3:4', '3:2', '2:3'],
    supportsAudio: false,
  },
  custom: {
    label: '自定义 (Custom)',
    apiUrl: '',
    model: '',
    createPath: '',
    statusPath: '',
    resolutions: ['480p', '720p', '1080p'],
    ratios: ['16:9', '9:16', '1:1', '4:3', '3:4', '3:2', '2:3'],
    supportsAudio: true,
  }
};

let pollingTimers = {};

export function useStoryVideo() {
  const store = useAppStore();
  const { callAI } = useApi();
  
  const config = computed(() => store.globalConfig.storyVideoConfig || {});
  const videoTasks = computed(() => store.storyVideoTasks || []);
  
  function getProviderConfig(cfg = null) {
    const c = cfg || config.value;
    if (c.provider === 'custom') {
       return {
          ...STORY_VIDEO_PROVIDERS.custom,
          model: c.customModel || 'custom',
       };
    }
    return STORY_VIDEO_PROVIDERS[c.provider] || STORY_VIDEO_PROVIDERS.doubao;
  }

  function getActiveApiKey(cfg = null) {
    const c = cfg || config.value;
    if (c.provider === 'xai') return c.xaiApiKey || '';
    return c.apiKey || '';
  }

  async function storyVideoFetch(url, options, cfg = null) {
    const c = cfg || config.value;
    if (c.useParentFetch && window.parent && window.parent !== window && window.parent.fetch) {
      return window.parent.fetch(url, options);
    }
    try {
      return await fetch(url, options);
    } catch (e) {
      if (/CORS|Failed to fetch|NetworkError|Cross-Origin/i.test(e.message) && window.parent && window.parent !== window && window.parent.fetch) {
        return window.parent.fetch(url, options);
      }
      throw e;
    }
  }

  async function createVideoTask(prompt, options = {}, configOverride = null) {
    const c = configOverride || config.value;
    const activeKey = getActiveApiKey(c);
    if (!activeKey) throw new Error('未配置 API Key');

    const prov = getProviderConfig(c);
    const apiUrl = prov.apiUrl;
    let body, endpoint;

    if (c.provider === 'xai') {
      body = {
        model: prov.model,
        prompt: prompt,
        duration: c.duration,
        aspect_ratio: c.ratio,
        resolution: c.resolution,
      };
      if (options.refImageUrls && options.refImageUrls.length > 0) {
        body.image_url = options.refImageUrls[0];
      }
      endpoint = `${apiUrl}${prov.createPath}`;
    } else {
      const content = [{ type: 'text', text: prompt }];
      if (options.refImageUrls && options.refImageUrls.length > 0) {
        for (const url of options.refImageUrls.slice(0, 4)) {
          content.push({ type: 'image_url', image_url: { url } });
        }
      }
      body = {
        model: prov.model,
        content,
        resolution: c.resolution,
        ratio: c.ratio,
        duration: c.duration,
      };
      if (c.generateAudio) body.generate_audio = true;
      endpoint = (c.provider === 'custom') ? c.customUrl : `${apiUrl}${prov.createPath}`;
    }

    const resp = await storyVideoFetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${activeKey}`
      },
      body: JSON.stringify(body)
    }, c);

    if (!resp.ok) {
      const errText = await resp.text().catch(() => resp.statusText);
      throw new Error(`API Error (${resp.status}): ${errText}`);
    }

    const data = await resp.json();
    const taskId = data.id || data.request_id;
    if (!taskId) throw new Error('API 返回缺少任务 ID');
    return { ...data, id: taskId };
  }

  async function queryVideoTaskStatus(apiTaskId, configOverride = null) {
    const c = configOverride || config.value;
    const prov = getProviderConfig(c);
    const activeKey = getActiveApiKey(c);
    
    let endpoint = `${prov.apiUrl}${prov.statusPath}${apiTaskId}`;
    if (c.provider === 'custom') {
        endpoint = c.customUrl + '/' + apiTaskId;
    }
    
    const resp = await storyVideoFetch(endpoint, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${activeKey}` }
    }, c);

    if (!resp.ok) {
      const errText = await resp.text().catch(() => resp.statusText);
      throw new Error(`Status Query Error (${resp.status}): ${errText}`);
    }

    return await resp.json();
  }

  function pollVideoTask(taskId, configOverride = null) {
    const c = configOverride || config.value;
    if (pollingTimers[taskId]) return;

    const interval = c.pollIntervalMs || 5000;
    
    const doPoll = async () => {
      try {
        const taskIndex = store.storyVideoTasks.findIndex(t => t.id === taskId);
        if (taskIndex === -1) {
          clearTimer(taskId);
          return;
        }
        
        const task = store.storyVideoTasks[taskIndex];
        const result = await queryVideoTaskStatus(task.apiTaskId, c);
        const status = extractTaskStatus(result, task.params?.provider || c.provider);
        
        store.storyVideoTasks[taskIndex].status = status;
        store.storyVideoTasks[taskIndex].updatedAt = Date.now();
        
        if (status === 'succeeded' || status === 'done') {
          const videoUrl = extractVideoUrl(result);
          store.storyVideoTasks[taskIndex].videoUrl = videoUrl;
          store.storyVideoTasks[taskIndex].status = 'succeeded';
          clearTimer(taskId);
          store.saveGame();
          
          if (c.cacheVideoBlob && videoUrl) {
             downloadAndCacheVideo(store.storyVideoTasks[taskIndex], c);
          }
          return;
        }
        
        if (['failed', 'expired', 'cancelled'].includes(status)) {
          store.storyVideoTasks[taskIndex].errorMessage = result.error?.message || result.reason || status;
          clearTimer(taskId);
          store.saveGame();
          return;
        }
        
        store.saveGame();
        pollingTimers[taskId] = setTimeout(doPoll, interval);
        
      } catch (e) {
        console.error(`[StoryVideo] Poll error for ${taskId}:`, e);
        pollingTimers[taskId] = setTimeout(doPoll, interval * 2);
      }
    };
    
    pollingTimers[taskId] = setTimeout(doPoll, interval);
  }

  function clearTimer(taskId) {
    if (pollingTimers[taskId]) {
      clearTimeout(pollingTimers[taskId]);
      delete pollingTimers[taskId];
    }
  }

  function extractTaskStatus(apiResult, provider) {
    if (apiResult.status) return apiResult.status;
    if (apiResult.data?.status) return apiResult.data.status;
    if (apiResult.result?.status) return apiResult.result.status;
    if (provider === 'xai' && apiResult.video?.url) return 'done';
    if (provider === 'doubao' && (apiResult.content?.video_url || apiResult.output?.video_url)) return 'succeeded';
    return 'pending';
  }

  function extractVideoUrl(apiResult) {
    if (apiResult.video?.url) return apiResult.video.url;
    if (apiResult.content?.video_url) return apiResult.content.video_url;
    if (apiResult.output?.video_url) return apiResult.output.video_url;
    if (apiResult.video_url) return apiResult.video_url;
    if (apiResult.data?.video_url) return apiResult.data.video_url;
    if (Array.isArray(apiResult.content)) {
      for (const item of apiResult.content) {
        if (item.type === 'video_url' && item.video_url?.url) return item.video_url.url;
      }
    }
    return null;
  }

  async function downloadAndCacheVideo(task, configOverride = null) {
    try {
      if (!task.videoUrl) return;
      
      let resp;
      try {
        resp = await fetch(task.videoUrl);
      } catch (e) {
        if (window.parent && window.parent.fetch) {
           resp = await window.parent.fetch('/proxy/' + encodeURIComponent(task.videoUrl));
        }
      }
      
      if (!resp || !resp.ok) throw new Error('Download failed');
      
      const blob = await resp.blob();
      await videoDb.saveBlob(task.id, blob, blob.type, blob.size);
      
      const idx = store.storyVideoTasks.findIndex(t => t.id === task.id);
      if (idx !== -1) {
        store.storyVideoTasks[idx].status = 'cached';
        store.storyVideoTasks[idx].videoBlobKey = task.id;
        store.saveGame();
      }
    } catch (e) {
      console.warn('[StoryVideo] Cache failed:', e);
    }
  }

  async function generateVideoForLayer(logIndex, logId, content, configOverride = null, options = {}) {
    const c = configOverride || config.value;
    const existing = store.storyVideoTasks.find(t => t.logIndex === logIndex && t.status !== 'failed');
    if (existing) return existing;

    let prompt = content;
    
    // 如果调用方已完成提示词转换 (如 MainGame 的 text_to_video 编排任务)，直接使用传入的 content
    if (options.skipPromptConversion) {
       // prompt 已经是处理好的视频提示词，直接使用
       prompt = content;
    } else if (c.promptLlmEnabled) {
       // Prompt Conversion Logic - 通过 LLM 将故事文本转换为视频提示词
       try {
          // 1. Prepare Template
          let template = c.promptConversionTemplate || DEFAULT_PROMPT_CONVERSION_TEMPLATE;
          const styleDesc = VIDEO_STYLE_DESCRIPTIONS[c.videoStyle] || VIDEO_STYLE_DESCRIPTIONS.anime;
          
          // Replace placeholders
          template = template.replace('${story_text}', content);
          template = template.replace('${video_style}', styleDesc);
          
          // 2. Determine LLM Config
          // Use specific config if available, otherwise fallback to main chat config
          let llmConfig = { ...store.currentApiConfig };
          
          // Apply videoApiPresetId if available
          if (store.globalConfig.videoApiPresetId) {
             const preset = store.globalConfig.apiPresets?.find(p => p.id === store.globalConfig.videoApiPresetId);
             if (preset) {
                // 兼容旧版预设结构
                if (preset.parameters && typeof preset.parameters === 'object') {
                  llmConfig = {
                    ...llmConfig,
                    ...preset.parameters
                  };
                }

                if (preset.data && typeof preset.data === 'object') {
                  const data = preset.data;
                  const provider = data.provider || llmConfig.provider || 'openai';
                  const providerConfig = data.providers?.[provider] || {};
                  llmConfig = {
                    ...llmConfig,
                    ...data,
                    provider,
                    // 兼容 providers[provider] 与扁平字段(data.url/key/model)
                    url: providerConfig.url || data.url || llmConfig.url || '',
                    key: providerConfig.key || data.key || llmConfig.key || '',
                    model: providerConfig.model || data.model || llmConfig.model || '',
                    useProxy: providerConfig.useProxy ?? data.useProxy ?? llmConfig.useProxy ?? false,
                    proxyUrl: providerConfig.proxyUrl || data.proxyUrl || llmConfig.proxyUrl || '',
                    proxyPassword: providerConfig.proxyPassword || data.proxyPassword || llmConfig.proxyPassword || ''
                  };
                }
             }
          }

          if (c.promptLlmApiUrl && c.promptLlmApiKey) {
             llmConfig.url = c.promptLlmApiUrl;
             llmConfig.key = c.promptLlmApiKey;
             llmConfig.model = c.promptLlmApiModel || llmConfig.model || 'gpt-3.5-turbo';
             // Clear proxy settings for custom prompt llm unless specifically needed (assuming direct connection for now)
             llmConfig.useProxy = false;
          }
          
          // 3. Call LLM (强制非流式，避免流式处理导致问题)
          const messages = [{ role: 'user', content: template }];
          const result = await callAI({
             ...llmConfig,
             stream: false,
             skipPromptBuild: true,
             max_tokens: 1000 // Ensure enough space for prompt generation
          }, messages);
          
          if (result && result.content) {
             prompt = result.content;
          }
       } catch (e) {
          console.warn('[StoryVideo] Prompt conversion failed, using fallback:', e);
          // Fallback: append style description directly
          const styleDesc = VIDEO_STYLE_DESCRIPTIONS[c.videoStyle] || VIDEO_STYLE_DESCRIPTIONS.anime;
          prompt = styleDesc + '\n' + content.substring(0, 500);
       }
    } else {
       // No LLM conversion, simple concatenation
       const styleDesc = VIDEO_STYLE_DESCRIPTIONS[c.videoStyle] || VIDEO_STYLE_DESCRIPTIONS.anime;
       prompt = styleDesc + '\n' + content.substring(0, 500);
    }

    const taskId = 'sv-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5);
    const taskRecord = {
      id: taskId,
      apiTaskId: '',
      logIndex,
      logId,
      status: 'pending',
      videoUrl: '',
      videoBlobKey: null,
      prompt,
      originalText: content.substring(0, 200),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      params: {
        provider: c.provider,
        ratio: c.ratio,
        duration: c.duration,
        resolution: c.resolution
      },
      errorMessage: ''
    };

    try {
      const apiResult = await createVideoTask(prompt, {}, c);
      taskRecord.apiTaskId = apiResult.id;
      taskRecord.status = apiResult.status || 'submitted';
    } catch (e) {
      taskRecord.status = 'failed';
      taskRecord.errorMessage = e.message;
    }

    store.storyVideoTasks.push(taskRecord);
    store.saveGame();

    if (taskRecord.status !== 'failed') {
      pollVideoTask(taskId, c);
    }
    
    return taskRecord;
  }

  async function getPlaybackUrl(task) {
    if (task.videoBlobKey) {
      const blobData = await videoDb.getBlob(task.videoBlobKey);
      if (blobData && blobData.blob) {
        return URL.createObjectURL(blobData.blob);
      }
    }
    return task.videoUrl;
  }

  function resumePolling() {
    store.storyVideoTasks.forEach(task => {
      if (['pending', 'submitted', 'queued', 'running'].includes(task.status)) {
        pollVideoTask(task.id);
      }
    });
  }

  async function generateTestVideo(configOverride = null) {
    // Use a unique negative index for test tasks
    const logIndex = -1 * Date.now();
    const content = "A cinematic shot of a golden compass floating in a mysterious library, magical atmosphere, 8k resolution, highly detailed.";
    return await generateVideoForLayer(logIndex, 'test-video', content, configOverride);
  }

  return {
    config,
    videoTasks,
    generateVideoForLayer,
    generateTestVideo,
    resumePolling,
    getPlaybackUrl,
    downloadAndCacheVideo
  };
}