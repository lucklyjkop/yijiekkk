
import { ref } from 'vue'
import { useAppStore } from '../stores/appStore'
import { useApi } from './useApi'
import { useStoryImage } from './useStoryImage'
import { useVariableSystem } from './useVariableSystem'
import { useNotification } from './useNotification'
import { MacroEngine, getPromptHistoryText, preprocessPromptOnlyChatHistory, resolvePromptRegexScripts } from '../utils/prompt-utils'
import { useDialog } from './useDialog'

export const DEFAULT_PORTRAIT_PROMPT_TEMPLATE = `你是一名专精于 NovelAI 4.5 动漫风格图像生成的 AI 图像提示词专家。
你的任务是将下方角色信息转化为高质量的英文 NovelAI 标签，用于生成单人角色画像。

【角色信息】
{{characterToon}}

【NovelAI 4.5 标签规则】
1. 使用逗号 + 空格分隔的英文标签（booru 风格），如 \`1girl, long silver hair, golden eyes\`。
2. 标签顺序很重要，越靠前权重越高。把主体标签和质量标签放最前。
3. 描述要具体：服饰/饰品拆分为颜色 + 材质 + 款式。
4. 肤色：仅在角色有显著肤色（pale / tan / dark）时显式标注；普通白皙肤色不要加 \`pale skin\`。
5. 头发：长度 + 颜色 + 发型 + 装饰。眼睛：颜色 + 状态/神情；双色瞳用 \`heterochromia\`。
6. 非人特征用专属标签：\`elf ears\`、\`pointed ears\`、\`demon horns\`、\`animal ears\`、\`tail\`、\`wings\`。普通人留空。
7. 构图：portrait / upper body / cowboy shot / full body 中选一个；可加视角 from side / from above。
8. 光照氛围 1–3 个：cinematic lighting / volumetric lighting / backlighting / bloom / bokeh。
9. 权重强调最多 1–2 处：使用 \`weight::tag::\` 数值语法（如 \`1.2::detailed eyes::\`）。
10. 质量标签必含：best quality, masterpiece, very aesthetic, amazing quality, highres, absurdres, extremely detailed。
11. 始终单人：必含 \`solo\` 与单一主体标签（\`1girl\` / \`1boy\` / \`1other\`）。

【输出格式（任选其一）】
- 推荐：返回 JSON 对象，字段如下方 Schema。
- 兼容：直接输出一段逗号分隔的英文 tag（不需要 JSON）也可以被正确解析。
- 任何输出都必须是英文 tag，禁止中文/日文 tag。
- 不要解释、不要 markdown 代码块外的多余文字。
- 总 tag 量约 60–160 词，避免重复。

【JSON Schema】
{
  "quality": "质量标签",
  "subject": "人数 + solo + 构图 + 姿势 + 视线",
  "hair": "头发长度 + 颜色 + 发型 + 装饰",
  "eyes": "瞳色 + 形态 + 神情",
  "face": "面部特征/表情/年龄感（必要时含肤色）",
  "race_features": "非人特征；普通人填 \"\"",
  "clothing": "服装拆分（颜色/材质/款式）",
  "accessories": "手持物/武器/首饰",
  "background": "场景 + 光照 + 氛围"
}

【JSON 示例】
{"quality":"best quality, masterpiece, very aesthetic, amazing quality, highres, absurdres, extremely detailed","subject":"1girl, solo, portrait, upper body, looking at viewer, standing","hair":"long silver hair, side braid, hair flower","eyes":"golden eyes, detailed eyes, gentle gaze","face":"soft smile, youthful, pointed chin","race_features":"elf ears, pointed ears","clothing":"white flowing robe, gold embroidery, leather corset, long sleeves","accessories":"crystal pendant necklace, holding wooden staff","background":"forest clearing, dappled sunlight, cinematic lighting, bokeh, blurry background"}

【纯文本示例（无 JSON 时也可这样输出）】
best quality, masterpiece, very aesthetic, amazing quality, highres, absurdres, extremely detailed, 1girl, solo, portrait, upper body, looking at viewer, long silver hair, side braid, golden eyes, detailed eyes, soft smile, elf ears, pointed ears, white flowing robe, gold embroidery, crystal pendant necklace, holding wooden staff, forest clearing, dappled sunlight, cinematic lighting, bokeh`

export function useCharacterPortrait() {
  const store = useAppStore()
  const api = useApi()
  const storyImage = useStoryImage()
  const variableSystem = useVariableSystem()
  const notification = useNotification()

  const generatingCharacters = ref(new Set())

  function isPortraitGenEnabled() {
    const cfg = store.globalConfig.storyImageConfig || {}
    return cfg.characterPortraitEnabled === true
  }

  function isPortraitAutoUpdateEnabled() {
    const cfg = store.globalConfig.storyImageConfig || {}
    return isPortraitGenEnabled() && cfg.characterPortraitAutoUpdateEnabled === true
  }

  function isNpcCharacterId(charId) {
    return charId !== 'Player' && charId !== 'player'
  }

  function getPromptTemplate() {
    const cfg = store.globalConfig.storyImageConfig || {}
    return cfg.characterPortraitPromptTemplate || DEFAULT_PORTRAIT_PROMPT_TEMPLATE
  }

  function getApiConfig(presetId) {
    let apiConfig = { ...store.currentApiConfig }
    if (!presetId) return apiConfig
    const preset = store.globalConfig.apiPresets?.find(p => p.id === presetId)
    if (!preset) return apiConfig
    if (preset.parameters && typeof preset.parameters === 'object') {
      apiConfig = { ...apiConfig, ...preset.parameters }
    }
    if (!preset.data || typeof preset.data !== 'object') return apiConfig
    const data = preset.data
    const provider = data.provider || apiConfig.provider || 'openai'
    const providerConfig = data.providers?.[provider] || {}
    return {
      ...apiConfig,
      ...data,
      provider,
      url: providerConfig.url || data.url || apiConfig.url || '',
      useProxy: providerConfig.useProxy ?? data.useProxy ?? apiConfig.useProxy ?? false,
      proxyUrl: providerConfig.proxyUrl || data.proxyUrl || apiConfig.proxyUrl || '',
      proxyPassword: providerConfig.proxyPassword || data.proxyPassword || apiConfig.proxyPassword || '',
      key: providerConfig.key || data.key || apiConfig.key || '',
      model: providerConfig.model || data.model || apiConfig.model || '',
      stream: data.stream !== undefined ? data.stream : (apiConfig.stream !== undefined ? apiConfig.stream : true),
      context_size: data.context_size ?? apiConfig.context_size ?? 8192,
      max_tokens: data.max_tokens ?? apiConfig.max_tokens ?? 500,
      temperature: data.temperature !== undefined ? data.temperature : (apiConfig.temperature !== undefined ? apiConfig.temperature : 0.7),
      top_p: data.top_p !== undefined ? data.top_p : (apiConfig.top_p !== undefined ? apiConfig.top_p : 1.0),
      frequency_penalty: data.frequency_penalty ?? apiConfig.frequency_penalty ?? 0,
      presence_penalty: data.presence_penalty ?? apiConfig.presence_penalty ?? 0,
      top_k: data.top_k ?? apiConfig.top_k ?? 0,
      web_search: data.web_search === true ? true : apiConfig.web_search === true,
      reasoning_effort: data.reasoning_effort ?? apiConfig.reasoning_effort
    }
  }

  function getChatHistory() {
    const vars = store.gameGlobalVars || []
    const chatHistory = vars.find(v => v.name === 'chatHistory')?.value
    return Array.isArray(chatHistory) ? chatHistory : []
  }

  function isPortraitToonObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
  }

  function pickPortraitToonDefined(...values) {
    for (const value of values) {
      if (value !== undefined && value !== null && value !== '') return value
    }
    return undefined
  }

  function normalizePortraitToonText(value, fallback = '') {
    if (value === undefined || value === null) return fallback
    const text = String(value).replace(/\s+/g, ' ').trim()
    return text || fallback
  }

  function getPortraitToonArray(...candidates) {
    for (const candidate of candidates) {
      if (Array.isArray(candidate)) return candidate.filter(item => item !== null && item !== undefined)
    }
    return []
  }

  function extractPortraitToonLabel(value, keys = ['name', '名称']) {
    if (typeof value === 'string') return value.trim()
    if (!isPortraitToonObject(value)) return ''
    for (const key of keys) {
      const text = normalizePortraitToonText(value[key])
      if (text) return text
    }
    return ''
  }

  function buildCharacterToonFallback(charId, char) {
    const isPlayer = charId === 'Player' || charId === 'player'
    const label = isPlayer ? '你' : 'NPC'
    const safeChar = isPortraitToonObject(char) ? char : {}
    const fallbackName = isPlayer ? '未知' : normalizePortraitToonText(charId, '未知')
    const name = normalizePortraitToonText(pickPortraitToonDefined(safeChar.姓名, safeChar.name), fallbackName)
    const job = normalizePortraitToonText(pickPortraitToonDefined(safeChar.职业, safeChar.job), '数据异常')
    const level = pickPortraitToonDefined(safeChar.等级, safeChar.level) ?? '?'
    return [
      `姓名: [${label}] ${name}`,
      `职业: ${job}`,
      `等级: ${level}`,
      '备注: 角色数据存在异常字段，已降级输出。'
    ].join('\n')
  }

  function buildCharacterToon(charId, charData = null) {
    const state = variableSystem.getSystemState()
    let char = charData
    if (!char) {
      if (charId === 'Player' || charId === 'player') char = state.player
      else char = state.npcs?.[charId]
    }
    if (!char) return '（角色数据不存在）'
    if (!isPortraitToonObject(char)) return buildCharacterToonFallback(charId, char)

    try {
      const lines = []
      const isPlayer = charId === 'Player' || charId === 'player'
      const label = isPlayer ? '你' : 'NPC'
      const name = normalizePortraitToonText(pickPortraitToonDefined(char.姓名, char.name), '未知')
      const gender = normalizePortraitToonText(pickPortraitToonDefined(char.性别, char.gender), '未知')
      const race = normalizePortraitToonText(pickPortraitToonDefined(char.种族, char.race), '未知')
      const raceDesc = normalizePortraitToonText(pickPortraitToonDefined(char.种族描述, char.raceDescription))
      const job = normalizePortraitToonText(pickPortraitToonDefined(char.职业, char.job), '无业')
      const level = pickPortraitToonDefined(char.等级, char.level) ?? 1
      const personality = normalizePortraitToonText(pickPortraitToonDefined(char.性格, char.personality))
      const clothing = normalizePortraitToonText(pickPortraitToonDefined(char.穿着, char.clothing, char.attire))
      const appearance = normalizePortraitToonText(pickPortraitToonDefined(char.外貌, char.appearance))
      const background = normalizePortraitToonText(pickPortraitToonDefined(char.背景, char.background))
      const age = pickPortraitToonDefined(char.年龄, char.age)
      lines.push(`姓名: [${label}] ${name}`)
      lines.push(`性别: ${gender}`)
      lines.push(`种族: ${race}`)
      if (raceDesc) lines.push(`种族描述: ${raceDesc}`)
      lines.push(`职业: ${job}`)
      lines.push(`等级: ${level}`)
      if (age !== undefined) lines.push(`年龄: ${age}`)
      if (personality) lines.push(`性格: ${personality}`)
      if (appearance) lines.push(`外貌: ${appearance}`)
      if (clothing) lines.push(`穿着: ${clothing}`)
      if (background) lines.push(`背景: ${background}`)
      const talents = getPortraitToonArray(char.天赋, char.talents)
      if (talents.length > 0) {
        const s = talents.map(t => extractPortraitToonLabel(t, ['天赋名称', 'name', '名称'])).filter(Boolean).join(', ')
        if (s) lines.push(`天赋: ${s}`)
      }
      const skills = getPortraitToonArray(char.技能列表, char.skills)
      if (skills.length > 0) {
        const s = skills.map(t => extractPortraitToonLabel(t, ['技能名称', 'name', '名称'])).filter(Boolean).join(', ')
        if (s) lines.push(`技能: ${s}`)
      }
      const inventory = pickPortraitToonDefined(char.items, char.inventory, char.物品列表)
      const invItems = []
      if (Array.isArray(inventory)) {
        inventory.forEach(item => { const n = extractPortraitToonLabel(item); if (n) invItems.push(n) })
      } else if (isPortraitToonObject(inventory)) {
        for (const val of Object.values(inventory)) { const n = extractPortraitToonLabel(val); if (n) invItems.push(n) }
      }
      if (invItems.length > 0) lines.push(`物品: ${invItems.join(', ')}`)
      const equips = isPortraitToonObject(char.equipment) ? char.equipment : (isPortraitToonObject(char.装备列表) ? char.装备列表 : {})
      const equipStrs = []
      for (const item of Object.values(equips)) { const n = extractPortraitToonLabel(item); if (n) equipStrs.push(n) }
      if (equipStrs.length > 0) lines.push(`装备: ${equipStrs.join(', ')}`)
      return lines.join('\n')
    } catch (error) {
      console.warn('[CharacterPortrait] Failed to build character TOON, using fallback:', { charId, error })
      return buildCharacterToonFallback(charId, char)
    }
  }

  async function generateImagePrompt(charId, charData = null, isManual = false) {
    const template = getPromptTemplate()
    const characterToon = buildCharacterToon(charId, charData)
    const chatHistory = getChatHistory()
    const promptReadyHistory = preprocessPromptOnlyChatHistory(chatHistory, resolvePromptRegexScripts()).history
    let lastUserMessage = ''
    for (let i = promptReadyHistory.length - 1; i >= 0; i--) {
      if (promptReadyHistory[i].role === 'user') { lastUserMessage = promptReadyHistory[i].content; break }
    }
    const macroEngine = new MacroEngine({
      'lastusermessage': lastUserMessage,
      'lastmessage': lastUserMessage,
      'input': lastUserMessage,
      'original': lastUserMessage,
      'nuserinput': lastUserMessage,
      'charactertoon': characterToon,
      'latestcontent': getPromptHistoryText(promptReadyHistory, 3)
    }, promptReadyHistory)
    const prompt = macroEngine.process(template)
    console.log('[CharacterPortrait] ====== 自动画像生成：发送给 LLM API 的完整内容 ======')
    console.log(prompt)
    console.log('====================================================================')

    let promptValue = prompt
    if (isManual) {
      promptValue = await useDialog().prompt(`发送给 AI 的提示词（可修改）：`, prompt)
      if (promptValue === null) throw new Error('用户取消了画像生成')
    }
    const cfg = store.globalConfig.storyImageConfig || {}
    const baseApiConfig = getApiConfig(cfg.characterPortraitApiPresetId)
    const apiConfig = { ...baseApiConfig, skipPromptBuild: true, stream: false, max_tokens: 500, temperature: 0.7 }
    const result = await api.callAI(apiConfig, [{ role: 'user', content: promptValue }])
    if (!result?.content) throw new Error('LLM 未返回有效的图像提示词')
    return parsePortraitPromptResponse(result.content)
  }

  function tryParseJSON(text) {
    try {
      const obj = JSON.parse(text)
      return (obj && typeof obj === 'object') ? obj : null
    } catch {
      return null
    }
  }

  /**
   * 解析 LLM 返回的画像提示词响应（多级容错）
   * 1) 直接 JSON  2) 去 markdown 后 JSON  3) 正则抽 JSON 块
   * 4) "字段名: 值" 风格纯文本  5) 任意纯文本兜底（抽取英文 tag）
   */
  function parsePortraitPromptResponse(raw) {
    const trimmed = (raw || '').trim()
    if (!trimmed) throw new Error('LLM 返回内容为空')

    let jsonObj = tryParseJSON(trimmed)
    if (!jsonObj) {
      const stripped = trimmed.replace(/^```(?:json|text)?\s*\n?/i, '').replace(/\n?\s*```\s*$/i, '').trim()
      jsonObj = tryParseJSON(stripped)
    }
    if (!jsonObj) {
      const jsonMatch = trimmed.match(/\{[\s\S]*\}/)
      if (jsonMatch) jsonObj = tryParseJSON(jsonMatch[0])
    }
    if (jsonObj && typeof jsonObj === 'object' && !Array.isArray(jsonObj)) {
      const result = joinPortraitFields(jsonObj)
      if (result) {
        console.log('[CharacterPortrait] JSON 解析成功')
        return result
      }
    }

    const fieldMap = parseFieldStyleText(trimmed)
    if (fieldMap) {
      const result = joinPortraitFields(fieldMap)
      if (result) {
        console.log('[CharacterPortrait] 字段风格纯文本解析成功')
        return result
      }
    }

    console.warn('[CharacterPortrait] 无 JSON / 字段结构，降级为纯文本 tag 抽取模式')
    const fallback = extractTagsFromPlainText(trimmed)
    if (!fallback) throw new Error('无法从 LLM 返回内容中提取有效的图像提示词')
    return fallback
  }

  function joinPortraitFields(obj) {
    const fieldOrder = ['quality', 'subject', 'hair', 'eyes', 'face', 'race_features', 'clothing', 'accessories', 'background']
    const tagSet = new Set()
    const parts = []
    const pushValue = (val) => {
      if (typeof val !== 'string') return
      const t = val.trim()
      if (!t) return
      const dedup = t.split(/[,，]/).map(x => x.trim()).filter(x => {
        if (!x) return false
        const k = x.toLowerCase()
        if (tagSet.has(k)) return false
        tagSet.add(k)
        return true
      })
      if (dedup.length) parts.push(dedup.join(', '))
    }
    for (const key of fieldOrder) pushValue(obj[key])
    for (const [key, value] of Object.entries(obj)) {
      if (!fieldOrder.includes(key)) pushValue(value)
    }
    return parts.join(', ')
  }

  function parseFieldStyleText(text) {
    const knownFields = new Set(['quality', 'subject', 'hair', 'eyes', 'face', 'race_features', 'clothing', 'accessories', 'background'])
    const aliasMap = {
      '质量': 'quality', '主体': 'subject', '头发': 'hair', '眼睛': 'eyes',
      '面部': 'face', '脸部': 'face', '种族': 'race_features', '种族特征': 'race_features',
      '服装': 'clothing', '服饰': 'clothing', '配饰': 'accessories', '饰品': 'accessories', '背景': 'background'
    }
    const cleanText = text.replace(/```[\s\S]*?```/g, ' ')
    const lines = cleanText.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    const result = {}
    let matched = 0
    const lineRegex = /^[\s\-\*\d\.\)\(\[\]【】]*\**\s*([A-Za-z_\u4e00-\u9fa5][A-Za-z0-9 _\u4e00-\u9fa5]*?)\s*\**\s*[】\]]?\s*[:：\-—]\s*(.+?)\s*$/

    for (const line of lines) {
      const m = line.match(lineRegex)
      if (!m) continue
      const rawKey = m[1].trim()
      const value = m[2].trim().replace(/^["'`]+|["'`]+$/g, '')
      if (!value) continue
      let key = rawKey.toLowerCase().replace(/\s+/g, '_')
      if (aliasMap[rawKey]) key = aliasMap[rawKey]
      if (knownFields.has(key)) {
        result[key] = result[key] ? `${result[key]}, ${value}` : value
        matched++
      }
    }
    return matched >= 2 ? result : null
  }

  /**
   * 从任意纯文本中抽取英文 NovelAI tag 字符串
   * - 去代码块/引号/常见前缀
   * - 按逗号 / 换行 / 顿号 / 分号拆分
   * - 过滤中文为主或过长的 token，去重后重新拼接
   * - 若缺失质量标签则自动补齐
   */
  function extractTagsFromPlainText(text) {
    let work = String(text || '')
    work = work.replace(/```[\s\S]*?```/g, ' ')
    work = work.replace(/^```[\s\S]*?\n/, '').replace(/\n```$/, '')
    work = work.replace(/^["'`]+|["'`]+$/g, '')
    work = work.replace(/^(?:Here(?:'s| is)\s+(?:the\s+)?(?:prompt|tags|output)\s*[:：]?\s*|以下\s*是?.*?[:：]\s*|提示词\s*[:：]\s*|输出\s*[:：]\s*|结果\s*[:：]\s*)/i, '')

    const rawTokens = work
      .split(/[,，;；\n\r、]+/)
      .map(t => t.trim())
      .map(t => t.replace(/^[\s\-\*\d\.\)\(\[\]【】>]+/, '').trim())
      .map(t => t.replace(/^["'`]+|["'`]+$/g, '').trim())
      .map(t => t.replace(/[。！？?!]+$/g, '').trim())
      .filter(Boolean)

    const tagSet = new Set()
    const result = []
    for (const token of rawTokens) {
      if (!token) continue
      const chineseChars = (token.match(/[\u4e00-\u9fa5]/g) || []).length
      if (chineseChars > 0 && chineseChars / token.length > 0.3) continue
      if (token.length > 80) continue
      if (!/[A-Za-z0-9]/.test(token)) continue
      const key = token.toLowerCase()
      if (tagSet.has(key)) continue
      tagSet.add(key)
      result.push(token)
    }
    if (!result.length) return ''
    const joined = result.join(', ')
    if (!/best\s+quality|masterpiece/i.test(joined)) {
      return `best quality, masterpiece, very aesthetic, amazing quality, highres, absurdres, extremely detailed, ${joined}`
    }
    return joined
  }

  async function generatePortraitImage(imagePrompt, charName = '', onStatusChange = null) {
    return storyImage.enqueueImageTask(async () => {
      const imageConfig = store.globalConfig.storyImageConfig || {}
      const result = await storyImage.generateConfiguredImage(imagePrompt, { width: 832, height: 1216 }, imageConfig)
      if (!result?.blob) throw new Error('图像生成失败，未返回有效数据')
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(new Error('Blob 转换 DataURL 失败'))
        reader.readAsDataURL(result.blob)
      })
      try {
        await storyImage.saveExternalImageToGallery(dataUrl, {
          category: 'character',
          characterName: charName || '未知NPC',
          source: 'ai_generate',
          prompt: result.prompt || imagePrompt,
          negativePrompt: result.negativePrompt || ''
        })
      } catch (e) {
        console.warn('[CharacterPortrait] 保存到画廊失败:', e)
      }
      return dataUrl
    }, onStatusChange)
  }

  async function generateCharacterPortrait(charId, charData = null, options = {}) {
    const { onProgress, isManual = true } = options
    if (generatingCharacters.value.has(charId)) {
      return { success: false, error: '该角色正在生成画像中，请等待...' }
    }
    generatingCharacters.value.add(charId)
    try {
      if (onProgress) onProgress('generating_prompt', '正在分析角色特征...')
      const imagePrompt = await generateImagePrompt(charId, charData, isManual)
      console.log('[CharacterPortrait] 生成的图像提示词:', imagePrompt)

      const state = variableSystem.getSystemState()
      let charObj = charData
      if (!charObj) {
        charObj = (charId === 'Player' || charId === 'player') ? state.player : state.npcs?.[charId]
      }
      const charName = charObj?.姓名 || charObj?.name || charId

      const portraitUrl = await generatePortraitImage(imagePrompt, charName, (status) => {
        if (status === 'queued') { if (onProgress) onProgress('queued', '排队等待生图中...') }
        else if (status === 'generating') { if (onProgress) onProgress('generating_image', '正在生成画像...') }
      })

      if (onProgress) onProgress('applying', '正在应用画像...')
      variableSystem.updateCharacterData(charId, { portraitUrl })
      if (onProgress) onProgress('done', '画像生成完成')
      notification.success(`角色画像生成成功`)
      return { success: true, portraitUrl, imagePrompt }
    } catch (e) {
      console.error('[CharacterPortrait] 生成失败:', e)
      const errorMsg = e.message || '画像生成失败'
      if (onProgress) onProgress('error', errorMsg)
      notification.error(`画像生成失败: ${errorMsg}`)
      return { success: false, error: errorMsg }
    } finally {
      generatingCharacters.value.delete(charId)
    }
  }

  function isGenerating(charId) {
    return generatingCharacters.value.has(charId)
  }

  async function autoGeneratePortrait(charId, charData = null, options = {}) {
    const { requireAutoUpdate = false } = options
    if (!isNpcCharacterId(charId)) return
    if (!isPortraitGenEnabled()) return
    if (requireAutoUpdate && !isPortraitAutoUpdateEnabled()) return

    const state = variableSystem.getSystemState()
    if (!charData) charData = state.npcs?.[charId]
    if (!charData || typeof charData !== 'object') return

    const imageConfig = store.globalConfig.storyImageConfig || {}
    const imageConfigError = storyImage.getGenerationConfigError(imageConfig)
    if (imageConfigError) {
      console.warn('[CharacterPortrait] 生图配置不完整，跳过自动生成:', imageConfigError)
      return
    }
    const baseApiConfig = getApiConfig(imageConfig.characterPortraitApiPresetId)
    if (!baseApiConfig.url || !baseApiConfig.key) {
      console.warn('[CharacterPortrait] 主 API 未配置，跳过自动生成')
      return
    }

    generateCharacterPortrait(charId, charData, { isManual: false }).catch(e => {
      console.error(
        requireAutoUpdate
          ? '[CharacterPortrait] 自动更新画像失败:'
          : '[CharacterPortrait] 自动生成画像失败:',
        e
      )
    })
  }

  return {
    isPortraitGenEnabled,
    isPortraitAutoUpdateEnabled,
    getPromptTemplate,
    buildCharacterToon,
    generateImagePrompt,
    generatePortraitImage,
    generateCharacterPortrait,
    isGenerating,
    autoGeneratePortrait,
    generatingCharacters,
    DEFAULT_PORTRAIT_PROMPT_TEMPLATE
  }
}