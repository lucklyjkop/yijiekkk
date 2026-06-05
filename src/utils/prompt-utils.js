import { useAppStore } from '../stores/appStore'
import { useVariableSystem } from '../composables/useVariableSystem'
import { defaultMapData } from './mapData'
import { formatWorldEventsSummary } from './world-events'
import { getDlcVariableDisplayName, restoreCanonicalVariableSnapshot } from './dlc-variable-design'
import { shouldSuppressCharacterWorldBookEntry } from './npc-worldbook'
import {
  compareWorldInfoEntriesBySendOrder,
  scanWorldInfo as runWorldInfoScan,
  world_info_logic as engine_world_info_logic,
  world_info_position as engine_world_info_position
} from './world-info-engine'

function getActivePromptVariableDesign() {
  try {
    const store = useAppStore()
    return store?.config?.variableSystem?.dlcVariableDesign || null
  } catch (error) {
    return null
  }
}

function getPromptFieldDisplayName(canonicalPath, fallback = '') {
  return getDlcVariableDisplayName(getActivePromptVariableDesign(), canonicalPath, fallback) || fallback
}

function normalizePromptSnapshotState(state = null) {
  try {
    return restoreCanonicalVariableSnapshot(state, getActivePromptVariableDesign())
  } catch (error) {
    console.warn('[VariableSnapshot] 恢复 DLC canonical 快照失败，将回退原始快照。', error)
    return state
  }
}

// --- 常量与枚举（从 world-info-engine 重导出，保持外部 import 兼容） ---

export const world_info_logic = engine_world_info_logic;
export const world_info_position = engine_world_info_position;

// --- 工具函数 ---

function escapeRegex(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function normalizeChatMessageRole(role, allowSystem = true) {
  const normalized = typeof role === 'string' ? role.trim().toLowerCase() : ''
  if (normalized === 'assistant' || normalized === 'user') return normalized
  if (allowSystem && normalized === 'system') return normalized
  return ''
}

function normalizeChatMessageContent(content) {
  if (content == null) return ''
  if (typeof content === 'string') return content
  if (typeof content === 'number' || typeof content === 'boolean') return String(content)
  if (Array.isArray(content)) {
    return content
      .map((item) => normalizeChatMessageContent(item))
      .filter(Boolean)
      .join('\n')
  }
  if (typeof content === 'object') {
    if (typeof content.text === 'string') return content.text
    if (typeof content.content === 'string') return content.content
    try {
      return JSON.stringify(content)
    } catch (error) {
      return String(content)
    }
  }
  return String(content)
}

export function normalizeChatMessageSequence(messages = [], options = {}) {
  const safeMessages = Array.isArray(messages) ? messages : []
  const allowSystem = options.allowSystem !== false
  const mergeSeparator = typeof options.mergeSeparator === 'string' ? options.mergeSeparator : '\n\n'
  const dropEmpty = options.dropEmpty !== false
  const source = typeof options.source === 'string' ? options.source : 'unknown'
  const enforceAlternating = options.enforceAlternating === true
  const lateSystemLabel = typeof options.lateSystemLabel === 'string' && options.lateSystemLabel.trim()
    ? options.lateSystemLabel.trim()
    : '【系统补充】'
  const leadingUserPlaceholder = typeof options.leadingUserPlaceholder === 'string' && options.leadingUserPlaceholder.trim()
    ? options.leadingUserPlaceholder.trim()
    : '请继续。'
  const normalizedMessages = []
  const stats = {
    source,
    originalCount: safeMessages.length,
    filteredRoleCount: 0,
    filteredEmptyCount: 0,
    mergedPairCount: 0,
    convertedLateSystemCount: 0,
    prependedUserCount: 0
  }

  let hasConversationRole = false

  for (const item of safeMessages) {
    let role = normalizeChatMessageRole(item?.role, allowSystem)
    if (!role) {
      stats.filteredRoleCount += 1
      continue
    }

    let content = normalizeChatMessageContent(item?.content).replace(/\r\n/g, '\n').trim()
    if (dropEmpty && !content) {
      stats.filteredEmptyCount += 1
      continue
    }

    if (enforceAlternating && role === 'system' && hasConversationRole) {
      role = 'user'
      content = `${lateSystemLabel}\n${content}`.trim()
      stats.convertedLateSystemCount += 1
    }

    if (role !== 'system') {
      hasConversationRole = true
    }

    const previous = normalizedMessages[normalizedMessages.length - 1]
    if (previous && previous.role === role) {
      previous.content = `${previous.content}${mergeSeparator}${content}`.trim()
      stats.mergedPairCount += 1
      continue
    }

    normalizedMessages.push({ role, content })
  }

  let finalMessages = normalizedMessages

  if (enforceAlternating) {
    finalMessages = []
    let hasFinalConversationRole = false

    for (const item of normalizedMessages) {
      if (item.role === 'assistant' && !hasFinalConversationRole) {
        finalMessages.push({
          role: 'user',
          content: leadingUserPlaceholder
        })
        stats.prependedUserCount += 1
        hasFinalConversationRole = true
      }

      const previous = finalMessages[finalMessages.length - 1]
      if (previous && previous.role === item.role) {
        previous.content = `${previous.content}${mergeSeparator}${item.content}`.trim()
        stats.mergedPairCount += 1
        if (item.role !== 'system') {
          hasFinalConversationRole = true
        }
        continue
      }

      finalMessages.push({ role: item.role, content: item.content })
      if (item.role !== 'system') {
        hasFinalConversationRole = true
      }
    }
  }

  return {
    messages: finalMessages,
    changed:
      finalMessages.length !== safeMessages.length ||
      stats.filteredRoleCount > 0 ||
      stats.filteredEmptyCount > 0 ||
      stats.mergedPairCount > 0 ||
      stats.convertedLateSystemCount > 0 ||
      stats.prependedUserCount > 0,
    stats
  }
}

/**
 * 简单的 Token 估算器
 * 用于计算上下文预算。SillyTavern 使用 GPT Tokenizer，这里使用字符数启发式算法。
 * 中文/CJK 字符通常占 2-3 tokens (bytes) 但在 GPT tokenizer 中可能更少或更多。
 * 这里采用保守估计：平均 2.5 字符 = 1 Token。
 */
export function estimateTokens(text) {
    if (!text) return 0;
    return Math.ceil(text.length / 2.5);
}

function unwrapPromptRenderableQuotedContent(rawContent) {
    let text = String(rawContent ?? '');
    let previous = null;

    while (text !== previous) {
        previous = text;
        const trimmed = text.trim();

        if (
            (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
            (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
            (trimmed.startsWith('`') && trimmed.endsWith('`'))
        ) {
            text = trimmed.slice(1, -1);
            continue;
        }

        break;
    }

    return text;
}

export function normalizePromptStoryContent(content) {
    if (content == null) return '';
    let text = unwrapPromptRenderableQuotedContent(String(content));

    if (text.includes('```')) {
        text = text.replace(/^\s*```(?:[a-zA-Z0-9_+-]+)?[ \t]*(?:\r?\n)?/i, '');
        text = text.replace(/(?:\r?\n)?[ \t]*```[ \t]*\s*$/i, '');
        text = text.replace(/^[ \t]*```(?:[a-zA-Z0-9_+-]+)?[ \t]*$/gim, '');
        text = text.replace(/^```(?:[a-zA-Z0-9_+-]+)?(?:\r?\n)/gim, '');
        text = text.replace(/```\s*$/g, '');
        text = text.replace(/^\s*```/g, '');
    }

    const contentMatches = Array.from(text.matchAll(/<content\b[^>]*>([\s\S]*?)<\/content>/gi));
    if (contentMatches.length > 0) {
        text = contentMatches
            .map(match => String(match[1] ?? '').trim())
            .filter(Boolean)
            .join('\n\n');
    }

    text = text
        .replace(/<branches\b[^>]*>[\s\S]*?<\/branches>/gi, '')
        .replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi, '')
        .replace(/<\/?content\b[^>]*>/gi, '');

    return text.trim();
}

function resolvePromptHistoryRole(message = {}) {
    const rawRole = typeof message?.role === 'string' ? message.role.toLowerCase() : '';
    if (rawRole === 'assistant' || rawRole === 'user') return rawRole;

    const rawType = typeof message?.type === 'string' ? message.type.toLowerCase() : '';
    if (rawType === 'action' || rawType === 'user') return 'user';
    if (rawType === 'narration' || rawType === 'dialogue' || rawType === 'assistant') return 'assistant';

    return '';
}

function normalizePromptHistoryBlock(message = {}) {
    const role = resolvePromptHistoryRole(message);
    if (!role || typeof message?.content !== 'string') return null;

    const rawContent = message.content;
    if (!rawContent || rawContent === '...' || rawContent === '...retrieving...') return null;

    const content = (role === 'assistant' || message?.isInitial)
        ? normalizePromptStoryContent(rawContent)
        : String(rawContent).trim();

    if (!content) return null;

    return {
        role,
        content,
        isInitial: Boolean(message?.isInitial)
    };
}

export function buildPromptHistoryBlocks(sourceHistory = [], options = {}) {
    const {
        includeInitial = true,
        regexScripts = null,
        promptOnlyScripts = null
    } = options || {};
    const shouldPrepareHistory = (Array.isArray(promptOnlyScripts) && promptOnlyScripts.length > 0) ||
        (Array.isArray(regexScripts) && regexScripts.length > 0);
    const historySource = shouldPrepareHistory
        ? preprocessPromptOnlyChatHistory(
            sourceHistory,
            Array.isArray(promptOnlyScripts) && promptOnlyScripts.length > 0 ? promptOnlyScripts : regexScripts
        ).history
        : (Array.isArray(sourceHistory) ? sourceHistory : []);
    const normalizedBlocks = historySource
        .map(normalizePromptHistoryBlock)
        .filter(Boolean);

    const regularBlocks = normalizedBlocks.filter(block => !block.isInitial);
    if (!includeInitial) {
        return regularBlocks;
    }

    const initialBlocks = normalizedBlocks.filter(block => block.isInitial);
    return [...initialBlocks, ...regularBlocks];
}

export function getPromptHistoryText(sourceHistory = [], layerCount = 1, options = {}) {
    const safeCount = Math.max(1, Number(layerCount) || 1);
    const blocks = buildPromptHistoryBlocks(sourceHistory, options);

    return blocks
        .slice(-safeCount)
        .map(block => block.content)
        .filter(Boolean)
        .join('\n\n---\n\n');
}

/**
 * 把"预设风格"（findRegex/replaceString）的正则脚本对象，归一化成
 * processRegexScripts 期望的格式（regex/replacement，placement 数组）。
 * 主要用于 globalConfig.globalRegexScripts 与 presetPack.regex_scripts 这两类。
 *
 * 暴露给外部（如 useApi.js Output 链路），让"全局正则"也能参与 AI 输出后处理。
 */
export function normalizePresetStyleRegex(s) {
    return {
        scriptName: s?.scriptName,
        regex: s?.findRegex
            ? (s.findRegex.startsWith('/') ? s.findRegex : `/${s.findRegex}/g`)
            : (s?.regex || ''),
        replacement: s?.replaceString ?? s?.replacement ?? '',
        placement: normalizeRegexPlacement(s?.placement),
        disabled: parseRegexBool(s?.disabled),
        markdownOnly: parseRegexBool(s?.markdownOnly),
        promptOnly: parseRegexBool(s?.promptOnly),
        minDepth: s?.minDepth,
        maxDepth: s?.maxDepth
    };
}

export function resolvePromptRegexScripts(options = {}) {
    const safeOptions = options && typeof options === 'object' && !Array.isArray(options)
        ? options
        : {};
    if (Array.isArray(safeOptions.regexScripts)) {
        return safeOptions.regexScripts;
    }

    const store = useAppStore();
    const globalRegexScripts = store.globalConfig?.regexScripts || [];

    const globalPresetStyleRegexScripts = (store.globalConfig?.globalRegexScripts || [])
        .filter(s => !parseRegexBool(s?.disabled))
        .map(normalizePresetStyleRegex);

    const activePreset = safeOptions.presetPack || store.currentPreset;
    const presetPromptRegexScripts = (activePreset?.regex_scripts || [])
        .filter(s => !parseRegexBool(s?.disabled))
        .map(normalizePresetStyleRegex);

    return [...globalRegexScripts, ...globalPresetStyleRegexScripts, ...presetPromptRegexScripts];
}

export function getPromptOnlyRegexScripts(regexScripts = []) {
    const scripts = Array.isArray(regexScripts) ? regexScripts : [];
    return scripts.filter(s => parseRegexBool(s?.promptOnly));
}

// --- 宏处理引擎 ---

export class MacroEngine {
    constructor(contextData = {}, chatHistory = [], worldInfoPacks = [], runtimeOptions = {}) {
        this.context = {};
        this.chatHistory = Array.isArray(chatHistory) ? chatHistory : [];
        this.worldInfoPacks = worldInfoPacks;
        this.runtimeOptions = runtimeOptions && typeof runtimeOptions === 'object' && !Array.isArray(runtimeOptions)
            ? runtimeOptions
            : {};
        const promptHistoryScripts = (Array.isArray(this.runtimeOptions.promptOnlyScripts) && this.runtimeOptions.promptOnlyScripts.length > 0)
            ? this.runtimeOptions.promptOnlyScripts
            : (Array.isArray(this.runtimeOptions.regexScripts) ? this.runtimeOptions.regexScripts : null);
        this.promptHistory = promptHistoryScripts
            ? preprocessPromptOnlyChatHistory(this.chatHistory, promptHistoryScripts).history
            : this.chatHistory;
        this.updateContext(contextData);
    }

    get variables() {
        const store = useAppStore();
        // 统一变量存储：优先使用 variables（中文变量系统），其次 macroVars（兼容旧代码）
        const vars = {};
        Object.assign(vars, store.macroVars || {});
        Object.assign(vars, store.variables || {});
        // 转换所有 key 为小写
        return Object.fromEntries(Object.entries(vars).map(([k, v]) => [k.toLowerCase(), v]));
    }

    get globalVariables() {
        const store = useAppStore();
        if (!store.globalConfig.globalVars) store.globalConfig.globalVars = {};
        return store.globalConfig.globalVars;
    }

    setVariable(key, value) {
        const store = useAppStore();
        // 统一存储到 variables（中文变量系统）
        if (!store.variables) store.variables = {};
        store.variables[key.toLowerCase()] = String(value);
        console.log(`[宏变量] 设置变量: ${key.toLowerCase()} = ${value}`);
    }

    setGlobalVariable(key, value) {
        const store = useAppStore();
        if (!store.globalConfig.globalVars) store.globalConfig.globalVars = {};
        store.globalConfig.globalVars[key.toLowerCase()] = String(value);
        store.saveGlobalData();
    }

    getVariable(key) {
        const lowerKey = key.toLowerCase();
        if (this.variables[lowerKey] !== undefined) {
            return this.variables[lowerKey];
        }
        if (this.globalVariables[lowerKey] !== undefined) {
            return this.globalVariables[lowerKey];
        }
        if (this.context[lowerKey] !== undefined) {
            return this.context[lowerKey];
        }

        const contentMatch = lowerKey.match(/^content(\d+)$/i);
        if (contentMatch) {
            return getPromptHistoryText(this.promptHistory, Number(contentMatch[1]));
        }
        
        // 检查是否匹配世界书名称 (Case-insensitive)
        if (this.worldInfoPacks && this.worldInfoPacks.length > 0) {
            const pack = this.worldInfoPacks.find(p => p.name && p.name.toLowerCase() === lowerKey);
            if (pack) {
                // 动态扫描该世界书
                // 注意：这里可能会有递归风险，但 process 会处理深度限制
                const activated = scanWorldInfo(
                    this.promptHistory,
                    pack,
                    this.context['lastusermessage'] || '',
                    { surroundingNpcNames: this.runtimeOptions.surroundingNpcNames || [] }
                );
                if (activated.length > 0) {
                    return activated.map(e => e.content).join('\n\n');
                }
                return ''; // 如果没有触发条目，返回空字符串
            }
        }

        return undefined;
    }

    updateContext(data) {
        for (const [key, value] of Object.entries(data)) {
            if (value !== undefined && value !== null) {
                this.context[key.toLowerCase()] = String(value);
            }
        }
    }

    process(text) {
        if (!text) return '';

        let currentText = text;
        // 清除注释
        currentText = currentText.replace(/{{\s*\/\/[\s\S]*?}}/g, '');

        const MAX_DEPTH = 10;
        let depth = 0;
        let hasChanges = true;

        while (hasChanges && depth < MAX_DEPTH) {
            hasChanges = false;
            const previousText = currentText;

            // setvar
            currentText = currentText.replace(/{{\s*setvar::(.*?)::([\s\S]*?)\s*}}/gi, (_, key, val) => {
                this.setVariable(key.trim(), val);
                hasChanges = true;
                return '';
            });

            // setglobalvar
            currentText = currentText.replace(/{{\s*setglobalvar::(.*?)::([\s\S]*?)\s*}}/gi, (_, key, val) => {
                this.setGlobalVariable(key.trim(), val);
                hasChanges = true;
                return '';
            });

            // addvar / incvar / decvar
            currentText = currentText.replace(/{{\s*(addvar|incvar|decvar)::(.*?)(?:::(.*?))?\s*}}/gi, (_, op, key, val) => {
                key = key.trim();
                let currentVal = Number(this.variables[key.toLowerCase()]) || 0;
                let increment = 1;
                
                if (op.toLowerCase() === 'addvar') {
                    increment = Number(val) || 0;
                    // String concatenation check
                    const rawVal = this.variables[key.toLowerCase()];
                    // undefined counts as 0 for arithmetic, so it IS a valid number context if undefined
                    const isVarNum = rawVal === undefined || !isNaN(Number(rawVal));
                    const isIncNum = !isNaN(Number(val));
                    
                    if (!isVarNum || !isIncNum) {
                        // String concatenation
                        this.setVariable(key, (rawVal || '') + (val || ''));
                        hasChanges = true;
                        return '';
                    }
                }
                
                if (op.toLowerCase() === 'decvar') increment = -1;
                
                this.setVariable(key, currentVal + increment);
                hasChanges = true;
                return '';
            });

            // addglobalvar / incglobalvar / decglobalvar
            currentText = currentText.replace(/{{\s*(addglobalvar|incglobalvar|decglobalvar)::(.*?)(?:::(.*?))?\s*}}/gi, (_, op, key, val) => {
                key = key.trim();
                let currentVal = Number(this.globalVariables[key.toLowerCase()]) || 0;
                let increment = 1;
                
                if (op.toLowerCase() === 'addglobalvar') {
                    increment = Number(val) || 0;
                    const rawVal = this.globalVariables[key.toLowerCase()];
                    const isVarNum = rawVal === undefined || !isNaN(Number(rawVal));
                    const isIncNum = !isNaN(Number(val));
                    if (!isVarNum || !isIncNum) {
                        this.setGlobalVariable(key, (rawVal || '') + (val || ''));
                        hasChanges = true;
                        return '';
                    }
                }
                
                if (op.toLowerCase() === 'decglobalvar') increment = -1;
                
                this.setGlobalVariable(key, currentVal + increment);
                hasChanges = true;
                return '';
            });

            // flushvar / flushglobalvar
            currentText = currentText.replace(/{{\s*(flushvar|flushglobalvar)::(.*?)\s*}}/gi, (_, op, key) => {
                key = key.trim().toLowerCase();
                if (op.toLowerCase() === 'flushvar') {
                    const store = useAppStore();
                    if (store.macroVars) delete store.macroVars[key];
                } else {
                    const store = useAppStore();
                    if (store.globalConfig.globalVars) {
                        delete store.globalConfig.globalVars[key];
                        store.saveGlobalData();
                    }
                }
                hasChanges = true;
                return '';
            });

            // getvar
            currentText = currentText.replace(/{{\s*getvar::(.*?)\s*}}/gi, (match, key) => {
                const val = this.getVariable(key.trim());
                if (val !== undefined) {
                    hasChanges = true;
                    return val;
                }
                hasChanges = true;
                return '';
            });

            // getglobalvar
            currentText = currentText.replace(/{{\s*getglobalvar::(.*?)\s*}}/gi, (match, key) => {
                const lowerKey = key.trim().toLowerCase();
                if (this.globalVariables[lowerKey] !== undefined) {
                    hasChanges = true;
                    return this.globalVariables[lowerKey];
                }
                hasChanges = true;
                return '';
            });

            // random
            currentText = currentText.replace(/{{\s*random::([\s\S]*?)\s*}}/gi, (_, content) => {
                let options = [];
                if (content.indexOf('::') > -1) {
                    options = content.split('::');
                } else {
                    options = content.split(',');
                }
                
                if (options.length > 0) {
                    hasChanges = true;
                    return options[Math.floor(Math.random() * options.length)].trim();
                }
                return '';
            });
            
            // roll
            currentText = currentText.replace(/{{\s*roll\s*(.*?)\s*}}/gi, (match, expression) => {
                 // Support XdY+Z, XdY-Z, XdY
                 const diceRegex = /^(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?$/i;
                 const m = expression.trim().match(diceRegex);
                 
                 if (m) {
                     const count = parseInt(m[1]);
                     const sides = parseInt(m[2]);
                     const op = m[3];
                     const modifier = m[4] ? parseInt(m[4]) : 0;
                     
                     let result = 0;
                     for (let i = 0; i < count; i++) {
                         result += Math.floor(Math.random() * sides) + 1;
                     }
                     
                     if (op === '+') result += modifier;
                     if (op === '-') result -= modifier;
                     
                     hasChanges = true;
                     return result.toString();
                 }
                 return match;
            });
            
            // #if
            currentText = currentText.replace(/{{\s*#if::(.*?)::([\s\S]*?)::([\s\S]*?)\s*}}/gi, (_, condition, trueText, falseText) => {
                let condVal = condition.trim();
                const val = this.getVariable(condVal);
                if (val !== undefined) condVal = val;
                
                const isTrue = condVal && condVal.toLowerCase() !== 'false' && condVal !== '0' && condVal !== '';
                hasChanges = true;
                return isTrue ? trueText : falseText;
            });

            // Generic macros
            // 支持中文、日文等 Unicode 变量名（如 {{世界书名字}}）
            // 但排除带命令语法的宏（例如 {{setvar::x::y}}）
            currentText = currentText.replace(/{{\s*([^{}\s:]+)\s*}}/g, (match, key) => {
                if (/^(setvar|getvar|setglobalvar|getglobalvar|addvar|incvar|decvar|addglobalvar|incglobalvar|decglobalvar|flushvar|flushglobalvar|random|#if)$/i.test(key)) return match;
                const val = this.getVariable(key);
                if (val !== undefined) {
                    hasChanges = true;
                    return val;
                }
                hasChanges = true;
                return '';
            });

            if (currentText !== previousText) hasChanges = true;
            depth++;
        }

        return currentText;
    }
}

// --- World Info 扫描入口（重构版，委托到 ./world-info-engine） ---
//
// 旧版的内嵌扫描器存在以下严重问题：
//  1. normalize 阶段会把"内容非空但无关键词"的条目自动转 constant，
//     导致关键词模式实际等价常驻；
//  2. 关键词匹配在中文场景下被 \W 误判全词，导致中文关键词命中率降低；
//  3. selectiveLogic 与酒馆行为存在偏差；
//  4. 递归扫描没有 excludeRecursion 二轮跳过；
//  5. 分组互斥不支持 useGroupScoring/groupWeight。
// 新版统一在 ./world-info-engine.js 实现，对齐 SillyTavern world-info.js
// 核心行为，详见该文件顶部说明。这里仅做一层薄包装，保持外部签名兼容。

export function scanWorldInfo(chatHistory, worldInfoPack, globalScanData = '', runtimeOptions = {}) {
    return runWorldInfoScan(chatHistory, worldInfoPack, globalScanData, runtimeOptions);
}

// --- Prompt 构建器 ---

export function preprocessPromptOnlyChatHistory(chatHistory = [], promptOnlyScripts = []) {
    const safeHistory = Array.isArray(chatHistory) ? chatHistory : [];
    const scripts = getPromptOnlyRegexScripts(promptOnlyScripts);
    const historyLen = safeHistory.length;
    let promptOnlyChangedCount = 0;
    const promptOnlyChangedSamples = [];

    const history = safeHistory.map((message, index) => {
        const normalizedMessage = (message && typeof message === 'object' && !Array.isArray(message))
            ? { ...message }
            : {
                role: 'user',
                content: message == null ? '' : String(message)
            };
        const role = normalizedMessage.role === 'assistant'
            ? 'assistant'
            : (normalizedMessage.role === 'user' ? 'user' : '');

        if (!role) return normalizedMessage;

        const before = normalizedMessage.content == null ? '' : String(normalizedMessage.content);
        if (scripts.length === 0) {
            normalizedMessage.content = before;
            return normalizedMessage;
        }

        const placement = role === 'assistant' ? 2 : 1;
        const depth = historyLen - 1 - index;
        const after = processRegexScripts(before, scripts, placement, depth);

        if (after !== before) {
            promptOnlyChangedCount += 1;
            if (promptOnlyChangedSamples.length < 3) {
                promptOnlyChangedSamples.push({
                    index,
                    role,
                    depth,
                    before: before.slice(0, 120),
                    after: String(after).slice(0, 120)
                });
            }
        }

        normalizedMessage.content = after;
        return normalizedMessage;
    });

    return {
        history,
        promptOnlyChangedCount,
        promptOnlyChangedSamples
    };
}

function normalizeStoryBookRuntimeState(storyPack = null) {
    const graph = storyPack && typeof storyPack === 'object' && storyPack.storyGraph && typeof storyPack.storyGraph === 'object'
        ? storyPack.storyGraph
        : {};
    const nodes = Array.isArray(graph.nodes) ? graph.nodes : [];
    const edges = Array.isArray(graph.edges) ? graph.edges : [];
    const runtime = graph.runtime && typeof graph.runtime === 'object' ? graph.runtime : {};
    const settings = graph.settings && typeof graph.settings === 'object' ? graph.settings : {};

    return {
        packId: String(storyPack?.id || '').trim(),
        packName: String(storyPack?.name || '未命名剧情书').trim() || '未命名剧情书',
        nodes,
        edges,
        rootNodeId: String(graph.rootNodeId || nodes[0]?.id || '').trim(),
        runtime: {
            currentNodeId: String(runtime.currentNodeId || graph.rootNodeId || nodes[0]?.id || '').trim(),
            visitedNodeIds: Array.isArray(runtime.visitedNodeIds)
                ? [...new Set(runtime.visitedNodeIds.map(id => String(id || '').trim()).filter(Boolean))]
                : [],
            lastInjectedNodeIds: Array.isArray(runtime.lastInjectedNodeIds)
                ? [...new Set(runtime.lastInjectedNodeIds.map(id => String(id || '').trim()).filter(Boolean))]
                : [],
            lastEvaluatedAt: Number(runtime.lastEvaluatedAt) || 0,
            evaluationTurnCounter: Number(runtime.evaluationTurnCounter) || 0
        },
        settings: {
            apiPresetId: settings.apiPresetId || null,
            judgmentApiPresetId: settings.judgmentApiPresetId || null,
            expandApiPresetId: settings.expandApiPresetId || null,
            sendSourceCount: Number(settings.sendSourceCount) || 6,
            judgeInterval: Number(settings.judgeInterval) || 2,
            expandInterval: Number(settings.expandInterval) || 0,
            autoExpandEnabled: settings.autoExpandEnabled === true,
            spoilerGuardEnabled: settings.spoilerGuardEnabled !== false
        }
    };
}

function getStoryBookNodeLabel(node = {}) {
    const role = String(node?.nodeRole || 'main').trim();
    if (role === 'start') return '起点';
    if (role === 'branch_side' || role === 'side') return '分支支线';
    if (role === 'branch_main') return '分支主线';
    if (role === 'ending') return '终点';
    return '主线';
}

function buildStoryBookPromptBlock(storyPack = null) {
    if (!storyPack || typeof storyPack !== 'object') return '';
    const normalized = normalizeStoryBookRuntimeState(storyPack);
    if (!normalized.packId || normalized.nodes.length === 0) return '';

    const nodeMap = new Map(normalized.nodes.map(node => [String(node.id || '').trim(), node]));
    const currentNode = nodeMap.get(normalized.runtime.currentNodeId) || nodeMap.get(normalized.rootNodeId) || normalized.nodes[0];
    if (!currentNode) return '';

    const visitedNodeIds = new Set(normalized.runtime.visitedNodeIds);
    const spoilerGuardEnabled = normalized.settings.spoilerGuardEnabled === true;
    const outgoingEdges = normalized.edges.filter(edge => String(edge.from || '').trim() === String(currentNode.id || '').trim());

    const nextNodes = outgoingEdges
        .map(edge => {
            const target = nodeMap.get(String(edge.to || '').trim());
            if (!target) return null;
            return {
                edge,
                node: target
            };
        })
        .filter(Boolean)
        .slice(0, 3);

    const currentNodeContent = String(currentNode.content || '').trim() || '暂无剧情节点内容。';

    const nextNodeLines = nextNodes.map(({ edge, node }, index) => {
        const choiceText = String(edge.choiceText || '').trim();
        const prefix = choiceText ? `可选推进 ${index + 1}（${choiceText}）` : `可选推进 ${index + 1}`;
        const detail = `${prefix}：${node.title || '未命名节点'}\n${String(node.content || '').trim() || '暂无内容'}`;
        return detail;
    });

    return [
        '[剧情书运行时上下文]',
        `当前剧情书：${normalized.packName}`,
        '',
        '【当前剧情节点】',
        `节点名称：${currentNode.title || '未命名节点'}`,
        `节点类型：${getStoryBookNodeLabel(currentNode)}`,
        currentNodeContent,
        '',
        '【下一步可能推进节点】',
        nextNodeLines.length > 0 ? nextNodeLines.join('\n\n') : '暂无可推进节点。'
    ].join('\n');
}

export function buildChatMessages(chatHistory, context, params = {}) {
    const {
        charName,
        userName,
        worldInfoPack,
        presetPack,
        characterCard,
        userPersona,
        worldInfoPacks = [], // 所有世界书包 (用于宏扩展)
        mapData,
        mapPackName,
        compiledNarrativeContext = '',
        currentStoryBookPack = null
    } = context;

    const regexScripts = resolvePromptRegexScripts({
        regexScripts: context.regexScripts,
        presetPack
    });

    const normalizedChatHistory = Array.isArray(chatHistory) ? chatHistory : [];
    const promptOnlyRegexScripts = getPromptOnlyRegexScripts(regexScripts);
    const nonPromptOnlyRegexScripts = Array.isArray(regexScripts)
        ? regexScripts.filter(s => !parseRegexBool(s?.promptOnly))
        : [];
    const {
        history: promptReadyHistory,
        promptOnlyChangedCount,
        promptOnlyChangedSamples
    } = preprocessPromptOnlyChatHistory(normalizedChatHistory, promptOnlyRegexScripts);

    const maxContext = params.maxContext || 8192;
    const maxResponse = params.maxResponse || 500;
    const contextBudget = maxContext - maxResponse;

    // 1. 初始化宏引擎
    const macroEngine = new MacroEngine({
        'user': userName,
        'char': charName,
        'name': userName,
        'player': userName,
        'description': characterCard?.description,
        'personality': characterCard?.personality,
        'scenario': characterCard?.scenario,
        'mes_example': characterCard?.mes_example,
        'persona_description': userPersona,
        'persona': userPersona,
    }, promptReadyHistory, worldInfoPacks, {
        surroundingNpcNames: Array.isArray(context.surroundingNpcNames) ? context.surroundingNpcNames : []
    });

    // 2. 获取最近的输入用于 Context 更新
    let lastUserMessage = '';
    for (let i = promptReadyHistory.length - 1; i >= 0; i--) {
        if (promptReadyHistory[i].role === 'user') {
            lastUserMessage = promptReadyHistory[i].content;
            break;
        }
    }
    macroEngine.updateContext({
        'lastusermessage': lastUserMessage,
        'lastmessage': lastUserMessage,
        'input': lastUserMessage,
        'original': lastUserMessage,
        'nuserinput': lastUserMessage,
    });

    // contentN 现通过 MacroEngine 按聊天历史动态解析，无需预计算固定层数。

    // 3. 扫描世界书
    const activeWI = scanWorldInfo(promptReadyHistory, worldInfoPack, lastUserMessage, {
        surroundingNpcNames: Array.isArray(context.surroundingNpcNames) ? context.surroundingNpcNames : []
    });

    // 4. 处理 World Info 并分配位置
    const wiBefore = [];  // Position 0: Before Char
    const wiAfter = [];   // Position 1+: After Char
    const depthItems = []; // Position 4: At Depth
    
    // 重新排序：Order 小 -> 大，以便 join 后 Order 大的在下方
    activeWI.sort(compareWorldInfoEntriesBySendOrder);

    for (const entry of activeWI) {
        const content = macroEngine.process(entry.content);
        const position = entry.position !== undefined ? entry.position : (entry.insertion_position || 0);
        
        if (position === world_info_position.atDepth || (entry.constant && position === world_info_position.atDepth)) {
            depthItems.push({
                content,
                depth: entry.depth || 2,
                role: entry.role === 1 ? 'user' : (entry.role === 2 ? 'assistant' : 'system')
            });
        } else if (position === 0) {
            // 仅 Position 0 归入 Before
            wiBefore.push(content);
        } else {
            // 其他所有位置 (After, ANTop, ANBottom 等) 归入 After
            // 因为这些通常期望在 Character Definition 之后
            wiAfter.push(content);
        }
    }

    const wiBeforeBlock = wiBefore.join('\n\n');
    const wiAfterBlock = wiAfter.join('\n\n');

    macroEngine.updateContext({
        'world_info': wiBeforeBlock + (wiBeforeBlock && wiAfterBlock ? '\n\n' : '') + wiAfterBlock,
        'world_info_before': wiBeforeBlock,
        'world_info_after': wiAfterBlock,
    });

    // 5. 准备基础组件
    const components = {
        'charDescription': characterCard?.description || '', 
        'charPersonality': characterCard?.personality || '', 
        'scenario': characterCard?.scenario || '',         
        'personaDescription': userPersona || '',             
        'worldInfoBefore': wiBeforeBlock,                    
        'worldInfoAfter': wiAfterBlock,                      
        'dialogueExamples': characterCard?.mes_example || '',
        'chatHistory': 'CHAT_HISTORY_MARKER',                
        // 兼容旧版命名
        'char_description': characterCard?.description || '',
        'char_personality': characterCard?.personality || '',
        'world_info_before': wiBeforeBlock,
        'world_info_after': wiAfterBlock,
        'example_messages': characterCard?.mes_example || '',
        'chat_history': 'CHAT_HISTORY_MARKER',
    };

    // 5.5 组装热态常驻层与整理后的上下文记忆层
    let compiledNarrativeContextBlock = typeof compiledNarrativeContext === 'string'
        ? compiledNarrativeContext.trim()
        : '';
    const compiledNarrativeMeta = context.compiledNarrativeMeta && typeof context.compiledNarrativeMeta === 'object'
        ? context.compiledNarrativeMeta
        : {};
    const organizedContextMemory = typeof context.organizedContextMemory === 'string'
        ? context.organizedContextMemory.trim()
        : '';
    const retrievedMemories = Array.isArray(context.retrievedMemories) ? context.retrievedMemories : [];
    const keywordStrongHitMemories = Array.isArray(context.keywordStrongHitMemories)
        ? context.keywordStrongHitMemories.filter(item => item && typeof item === 'object')
        : retrievedMemories.filter(item => item && item.keywordStrongHit === true);
    let memoryRecallBlock = '';

    const buildKeywordStrongHitBlock = (memories = []) => {
        const safeMemories = (Array.isArray(memories) ? memories : [])
            .filter(item => item && typeof item === 'object')
            .slice(0, 6);
        if (safeMemories.length === 0) return '';

        const lines = safeMemories.map((memory) => {
            const title = memory?.title ? `「${memory.title}」` : '';
            const content = memory?.content || memory?.summary || memory?.excerpt || memory?.fact || memory?.title || '';
            return `- [关键词精准匹配] ${title}${content ? ` ${content}` : ''}`.trim();
        }).filter(Boolean);

        return lines.length > 0
            ? `【关键词精准匹配】\n${lines.join('\n')}`
            : '';
    };

    const prependSectionToOrganizedMemoryBlock = (baseText = '', prependSection = '') => {
        const rawText = String(baseText || '').trim();
        const prefixText = String(prependSection || '').trim();
        if (!prefixText) return rawText;
        if (!rawText) return `[整理后的上下文记忆]\n\n${prefixText}`;

        const hasOrganizedMemoryHeader =
            rawText.startsWith('[整理后的上下文记忆]') ||
            rawText.startsWith('【整理后的上下文记忆】');
        if (hasOrganizedMemoryHeader) {
            const firstLineEnd = rawText.indexOf('\n');
            if (firstLineEnd < 0) {
                return `${rawText}\n\n${prefixText}`.trim();
            }
            const header = rawText.slice(0, firstLineEnd).trim();
            const body = rawText.slice(firstLineEnd).trim();
            return `${header}\n\n${prefixText}${body ? `\n\n${body}` : ''}`.trim();
        }

        return `[整理后的上下文记忆]\n\n${prefixText}\n\n${rawText}`.trim();
    };

    const keywordStrongHitBlock = buildKeywordStrongHitBlock(keywordStrongHitMemories);

    if (organizedContextMemory) {
        const baseMemoryRecallBlock = /^[\[\【]/.test(organizedContextMemory)
            ? organizedContextMemory
            : `[整理后的上下文记忆]\n\n${organizedContextMemory}`;
        memoryRecallBlock = prependSectionToOrganizedMemoryBlock(baseMemoryRecallBlock, keywordStrongHitBlock);
    } else if (retrievedMemories.length > 0) {
        const typeLabelMap = {
            task: '当前任务 / 承诺',
            thread: '活跃线程',
            relationship: '人物关系',
            relation: '人物关系',
            clue: '关键线索',
            item: '关键物品 / 能力',
            location: '地点变化',
            world: '世界状态',
            event: '历史事件',
            archive: '远历史归档',
            status: '持续状态',
            state: '持续状态',
            vector: '长程事实',
            other: '其他事实'
        };
        const typeOrder = ['task', 'thread', 'relationship', 'relation', 'clue', 'item', 'location', 'world', 'event', 'archive', 'status', 'state', 'vector', 'other'];
        const grouped = new Map();

        retrievedMemories.forEach(memory => {
            const type = typeLabelMap[memory?.type]
                ? memory.type
                : (typeLabelMap[memory?.kind] ? memory.kind : 'other');
            if (!grouped.has(type)) grouped.set(type, []);
            grouped.get(type).push(memory);
        });

        const memorySections = typeOrder
            .filter(type => grouped.has(type) && grouped.get(type).length > 0)
            .map(type => {
                const lines = grouped.get(type).map(memory => {
                    const resolvedMode = memory?.resolvedMode || memory?.requestedMode || '';
                    const title = memory?.title ? `「${memory.title}」` : '';
                    const content = memory?.content || memory?.summary || memory?.excerpt || memory?.fact || memory?.title || '';
                    return `- ${title}${resolvedMode ? ` [${resolvedMode}] ` : ' '}${content}`.trim();
                });
                return `【${typeLabelMap[type]}】\n${lines.join('\n')}`;
            });

        const coldMetaLines = [];
        if (compiledNarrativeMeta.queryRewriteUsed) {
            coldMetaLines.push('对象查询改写：已启用');
        }
        if (compiledNarrativeMeta.semanticRetrieveUsed) {
            coldMetaLines.push('语义检索：已启用');
        }
        if (compiledNarrativeMeta.vectorRecallTriggered) {
            coldMetaLines.push('冷态召回：本轮触发');
        }
        if (compiledNarrativeMeta.retrievePlannerUsed) {
            coldMetaLines.push('上下文记忆整理：已启用');
        } else if (compiledNarrativeMeta.retrievePlannerFallback) {
            coldMetaLines.push('上下文记忆整理：已回退本地策略');
        }

        memoryRecallBlock = prependSectionToOrganizedMemoryBlock(
            `[整理后的上下文记忆]\n${coldMetaLines.length > 0 ? `${coldMetaLines.join('｜')}\n\n` : ''}${memorySections.join('\n\n')}`,
            keywordStrongHitBlock
        );
    }

    function splitCompiledNarrativeContextBlocks(compiledText = '') {
        const rawText = String(compiledText || '').trim();
        if (!rawText) {
            return {
                hotBlock: '',
                queryBlock: '',
                archiveBlock: ''
            };
        }

        const normalizedText = rawText.replace(/^\[叙事运行时上下文\]\s*/u, '').trim();
        const queryLayerMatch = normalizedText.match(/【查询扩展层】[\s\S]*$/u);
        const hotBlockBody = queryLayerMatch
            ? normalizedText.slice(0, queryLayerMatch.index).trim()
            : normalizedText;
        const queryLayerBody = queryLayerMatch
            ? String(queryLayerMatch[0] || '').trim()
            : '';

        if (!queryLayerBody) {
            return {
                hotBlock: hotBlockBody ? `[叙事运行时上下文]\n\n${hotBlockBody}` : rawText,
                queryBlock: '',
                archiveBlock: ''
            };
        }

        return {
            hotBlock: hotBlockBody ? `[叙事运行时上下文]\n\n${hotBlockBody}` : '',
            queryBlock: queryLayerBody,
            archiveBlock: ''
        };
    }

    function normalizeDynamicMemoryText(value = '') {
        return String(value || '')
            .toLowerCase()
            .replace(/[「」【】\[\]\(\)（）:：｜|,，。；;、\-\s]/g, '');
    }

    function dedupeDynamicMemoryBlock(primaryText = '', secondaryText = '') {
        const primaryNormalized = normalizeDynamicMemoryText(primaryText);
        if (!secondaryText || !primaryNormalized) return String(secondaryText || '').trim();

        const filteredLines = String(secondaryText || '')
            .split('\n')
            .filter((line) => {
                const trimmed = line.trim();
                if (!trimmed.startsWith('-')) return true;
                const normalized = normalizeDynamicMemoryText(trimmed.replace(/^\-\s*/, ''));
                if (!normalized) return true;
                return !primaryNormalized.includes(normalized);
            });

        return filteredLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
    }

    function stripTrailingDynamicMemoryHeading(text = '') {
        let normalized = String(text || '').replace(/\n{3,}/g, '\n\n').trim();
        while (normalized) {
            const lines = normalized.split('\n');
            const lastLine = String(lines[lines.length - 1] || '').trim();
            if (!/^[【\[][^】\]\n]+[】\]]$/u.test(lastLine)) {
                break;
            }
            lines.pop();
            normalized = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
        }
        return normalized;
    }

    function trimDynamicMemoryBlock(text = '', tokenBudget = 0) {
        const source = String(text || '').trim();
        if (!source) return '';
        if (Number(tokenBudget) === -1) return source;
        if (tokenBudget <= 0) return '';
        if (estimateTokens(source) <= tokenBudget) return source;

        const lines = source.split('\n');
        const kept = [];
        let usedTokens = 0;

        for (const line of lines) {
            const currentLine = String(line || '').trimEnd();
            if (!currentLine && kept.length > 0 && kept[kept.length - 1] === '') continue;

            const lineTokens = estimateTokens(currentLine) + 1;
            if (kept.length === 0 || usedTokens + lineTokens <= tokenBudget) {
                kept.push(currentLine);
                usedTokens += lineTokens;
                continue;
            }

            break;
        }

        let trimmed = kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
        while (trimmed && estimateTokens(trimmed) > tokenBudget && kept.length > 1) {
            kept.pop();
            trimmed = kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
        }

        const cleaned = stripTrailingDynamicMemoryHeading(trimmed);
        if (cleaned) return cleaned;

        const sourceLines = source.split('\n');
        const firstHeadingLine = String(sourceLines[0] || '').trimEnd();
        const firstContentLine = sourceLines.find((line, index) => index > 0 && String(line || '').trim());
        if (/^[【\[][^】\]\n]+[】\]]$/u.test(firstHeadingLine) && firstContentLine) {
            return `${firstHeadingLine}\n${String(firstContentLine).trimEnd()}`.trim();
        }

        return cleaned;
    }

    // 6. 获取 Preset Prompts 序列
    let promptsList = presetPack?.prompts || [];
    if (promptsList.length === 0) {
        promptsList = [
            { identifier: 'worldInfoBefore', enabled: true },
            { identifier: 'charDescription', enabled: true },
            { identifier: 'charPersonality', enabled: true },
            { identifier: 'scenario', enabled: true },
            { identifier: 'worldInfoAfter', enabled: true },
            { identifier: 'personaDescription', enabled: true },
            { identifier: 'dialogueExamples', enabled: true },
            { identifier: 'chatHistory', enabled: true }
        ];
    }

    // 7. 计算固定 Prompt 消耗
    const fixedPrompts = [];
    const chatHistoryDepthItems = [...depthItems];
    let fixedTokens = 0;

    for (const prompt of promptsList) {
        if (!prompt.enabled) continue;
        
        // 检查是否是 Chat History 条目（需要包含 name 检查以兼容不同格式的预设）
        const isChatHistoryEntry = prompt.identifier === 'chatHistory' || 
                                   prompt.identifier === 'chat_history' || 
                                   (prompt.name && prompt.name.toLowerCase() === 'chat history');
        if (isChatHistoryEntry) continue;

        // 移除预设的 Depth Injection 处理，改为按顺序发送
        /*
        if (prompt.injection_depth > 0) {
            let rawContent = prompt.content;
            if (components[prompt.identifier]) {
                rawContent = components[prompt.identifier];
            }
            const processed = macroEngine.process(rawContent || '');
            if (processed.trim()) {
                chatHistoryDepthItems.push({
                    content: processed,
                    depth: prompt.injection_depth,
                    role: prompt.role || 'system'
                });
            }
            continue;
        }
        */

        let rawContent = prompt.content;
        if (components[prompt.identifier] !== undefined) {
            rawContent = components[prompt.identifier];
        }

        const processed = macroEngine.process(rawContent || '');
        if (processed.trim()) {
            fixedPrompts.push({
                role: prompt.role || 'system',
                content: processed,
                identifier: prompt.identifier
            });
            fixedTokens += estimateTokens(processed);
        }
    }

    // 8. 预算检查
    memoryRecallBlock = dedupeDynamicMemoryBlock(compiledNarrativeContextBlock, memoryRecallBlock);

    const rawCompiledNarrativeBlocks = splitCompiledNarrativeContextBlocks(compiledNarrativeContextBlock);
    const prioritizeOrganizedContextMemory = Boolean(organizedContextMemory);
    const dynamicMemoryBudgetBase = Math.max(
        0,
        Math.min(
            prioritizeOrganizedContextMemory ? 2200 : 720,
            Math.floor((contextBudget - fixedTokens) * (prioritizeOrganizedContextMemory ? 0.78 : 0.42))
        )
    );
    const compiledNarrativeMemoryBudget = compiledNarrativeContextBlock
        ? (
            prioritizeOrganizedContextMemory
                ? Math.max(120, Math.min(260, Math.floor(dynamicMemoryBudgetBase * 0.2)))
                : Math.max(220, Math.min(520, Math.floor(dynamicMemoryBudgetBase * 0.72)))
        )
        : 0;
    const coldMemoryBudget = memoryRecallBlock
        ? (
            prioritizeOrganizedContextMemory
                ? -1
                : Math.max(100, Math.min(280, Math.floor(dynamicMemoryBudgetBase * 0.38)))
        )
        : 0;

    const allocateCompiledNarrativeBudgets = (blocks = {}, totalBudget = 0) => {
        const hasHot = Boolean(String(blocks?.hotBlock || '').trim());
        const hasQuery = Boolean(String(blocks?.queryBlock || '').trim());
        const hasArchive = Boolean(String(blocks?.archiveBlock || '').trim());

        const budgets = {
            hotBlock: 0,
            queryBlock: 0,
            archiveBlock: 0
        };
        const activeKeys = [
            hasHot ? 'hotBlock' : '',
            hasQuery ? 'queryBlock' : '',
            hasArchive ? 'archiveBlock' : ''
        ].filter(Boolean);

        if (activeKeys.length === 0 || totalBudget <= 0) {
            return budgets;
        }

        if (activeKeys.length === 1) {
            budgets[activeKeys[0]] = totalBudget;
            return budgets;
        }

        let weightMap = {};
        if (hasHot && hasQuery && hasArchive) {
            weightMap = {
                hotBlock: 0.34,
                queryBlock: 0.24,
                archiveBlock: 0.42
            };
        } else if (hasHot && hasQuery) {
            weightMap = {
                hotBlock: 0.58,
                queryBlock: 0.42
            };
        } else if (hasHot && hasArchive) {
            weightMap = {
                hotBlock: 0.42,
                archiveBlock: 0.58
            };
        } else {
            weightMap = {
                queryBlock: 0.44,
                archiveBlock: 0.56
            };
        }

        const keys = Object.keys(weightMap);
        let remaining = totalBudget;

        keys.forEach((key, index) => {
            if (index === keys.length - 1) {
                budgets[key] = Math.max(1, remaining);
                return;
            }
            const reservedForRemaining = keys.length - index - 1;
            const targetBudget = Math.max(24, Math.floor(totalBudget * weightMap[key]));
            const safeBudget = Math.min(
                Math.max(1, remaining - reservedForRemaining),
                targetBudget
            );
            budgets[key] = safeBudget;
            remaining -= safeBudget;
        });

        return budgets;
    };

    const compiledNarrativeBudgets = allocateCompiledNarrativeBudgets(
        rawCompiledNarrativeBlocks,
        compiledNarrativeMemoryBudget
    );

    const hotNarrativeBlock = trimDynamicMemoryBlock(
        rawCompiledNarrativeBlocks.hotBlock,
        compiledNarrativeBudgets.hotBlock
    );
    const rawQueryExpansionBlock = String(rawCompiledNarrativeBlocks.queryBlock || '').trim();
    const queryContainsArchiveSection = /【远历史补充】/u.test(rawQueryExpansionBlock);
    let queryExpansionBlock = queryContainsArchiveSection
        ? rawQueryExpansionBlock
        : trimDynamicMemoryBlock(
            rawCompiledNarrativeBlocks.queryBlock,
            compiledNarrativeBudgets.queryBlock
        );
    let archiveExpansionBlock = trimDynamicMemoryBlock(
        rawCompiledNarrativeBlocks.archiveBlock,
        compiledNarrativeBudgets.archiveBlock
    );

    if (archiveExpansionBlock) {
        queryExpansionBlock = [
            archiveExpansionBlock,
            queryExpansionBlock
        ].filter(Boolean).join('\n\n').trim();
        archiveExpansionBlock = '';
    }

    compiledNarrativeContextBlock = [
        hotNarrativeBlock,
        queryExpansionBlock
    ].filter(Boolean).join('\n\n').trim();
    memoryRecallBlock = trimDynamicMemoryBlock(memoryRecallBlock, coldMemoryBudget);
    const storyBookPromptBlock = buildStoryBookPromptBlock(currentStoryBookPack);

    const reservedDynamicMemoryTokens =
        estimateTokens(compiledNarrativeContextBlock || '') +
        estimateTokens(memoryRecallBlock || '');

    let remainingBudget = contextBudget - fixedTokens - reservedDynamicMemoryTokens;
    if (remainingBudget < 0) remainingBudget = 0;

    const finalMessages = [];
    let systemPromptBuffer = [];

    const flushSystemPrompt = () => {
        if (systemPromptBuffer.length > 0) {
            finalMessages.push({
                role: 'system',
                content: systemPromptBuffer.join('\n\n')
            });
            systemPromptBuffer = [];
        }
    };

    // 9. 处理聊天记录
    const chatMessagesToInclude = [];
    let currentChatTokens = 0;
    
    // 预处理历史记录：
    // 1. 原始 chatHistory 先应用仅 Prompt 正则，保证历史宏、世界书扫描与最终发送内容一致
    // 2. 再应用宏
    // 3. 最后仅补跑非 promptOnly 的 Prompt 侧正则（带深度检查）
    // 注意：chatHistory 是按时间顺序排列的 (0=最旧, len-1=最新)
    // 但深度通常是从最新消息开始计算 (0=最新)
    const historyLen = promptReadyHistory.length;
    const promptOnlyScriptCount = promptOnlyRegexScripts.length;
    const nonPromptOnlyScriptCount = nonPromptOnlyRegexScripts.length;
    const markdownOnlyScriptCount = Array.isArray(regexScripts)
        ? regexScripts.filter(s => parseRegexBool(s?.markdownOnly)).length
        : 0;
    let postMacroRegexChangedCount = 0;
    const postMacroRegexChangedSamples = [];
    
    const processedHistory = promptReadyHistory.map((m, index) => {
        let content = macroEngine.process(m.content);
        const beforePostMacroRegexContent = content;
        
        // 计算深度 (最新消息深度为 0)
        const depth = historyLen - 1 - index;
        
        if (nonPromptOnlyRegexScripts.length > 0) {
            const placement = m.role === 'user' ? 1 : (m.role === 'assistant' ? 2 : 0);
            if (placement !== 0) {
                content = processRegexScripts(content, nonPromptOnlyRegexScripts, placement, depth);
            }
        }

        if (content !== beforePostMacroRegexContent) {
            postMacroRegexChangedCount += 1;
            if (postMacroRegexChangedSamples.length < 3) {
                postMacroRegexChangedSamples.push({
                    index,
                    role: m?.role,
                    depth,
                    before: String(beforePostMacroRegexContent || '').slice(0, 120),
                    after: String(content || '').slice(0, 120)
                });
            }
        }
        
        return {
            ...m,
            content
        };
    });

    for (let i = processedHistory.length - 1; i >= 0; i--) {
        const msg = processedHistory[i];
        const msgTokens = estimateTokens(msg.content) + 5; 
        
        if (chatMessagesToInclude.length === 0 || currentChatTokens + msgTokens <= remainingBudget) {
            chatMessagesToInclude.unshift(msg);
            currentChatTokens += msgTokens;
        } else {
            break;
        }
    }

    // 10. 处理 Depth Injection
    chatHistoryDepthItems.sort((a, b) => a.depth - b.depth);

    for (const item of chatHistoryDepthItems) {
        let targetIndex = chatMessagesToInclude.length - item.depth;
        if (targetIndex < 0) targetIndex = 0;
        
        chatMessagesToInclude.splice(targetIndex, 0, {
            role: item.role,
            content: item.content
        });
    }

    // 10.3 注入整理后的上下文记忆层（位于查询扩展层下方）
    if (memoryRecallBlock) {
        chatMessagesToInclude.unshift({
            role: 'system',
            content: memoryRecallBlock
        });
    }

    // 10.4 注入查询扩展层（位于整理后的上下文记忆上方）
    if (queryExpansionBlock) {
        chatMessagesToInclude.unshift({
            role: 'system',
            content: queryExpansionBlock
        });
    }

    // 10.5 注入远历史补充（位于查询扩展层上方）
    if (archiveExpansionBlock) {
        chatMessagesToInclude.unshift({
            role: 'system',
            content: archiveExpansionBlock
        });
    }

    // 10.6 注入热态常驻层与剧情书运行态（插入到最新玩家输入上方）
    const lastMsgIndex = chatMessagesToInclude.length - 1;
    const insertBeforeLatestUser = (block) => {
        if (!block || !String(block.content || '').trim()) return;
        if (lastMsgIndex >= 0 && chatMessagesToInclude[lastMsgIndex].role === 'user') {
            chatMessagesToInclude.splice(lastMsgIndex, 0, block);
        } else {
            chatMessagesToInclude.push(block);
        }
    };

    if (hotNarrativeBlock) {
        insertBeforeLatestUser({
            role: 'system',
            content: hotNarrativeBlock
        });
    }

    if (storyBookPromptBlock) {
        insertBeforeLatestUser({
            role: 'system',
            content: storyBookPromptBlock
        });
    }

    // 10.7 注入世界地理信息（放在 Chat History 顶部）
    const store = useAppStore();
    const policy = store.config.worldGeoPolicy || 'normal';
    chatMessagesToInclude.unshift({
        role: 'system',
        content: formatWorldGeoToonInfo({ mapData, mapPackName, policy })
    });

    // 10.5 注入变量系统快照 (作为聊天历史的一部分)
    try {
        const store = useAppStore();
        if (store.config.variableSystem?.enabled) {
            const { createPromptSnapshot, createSnapshot, getSystemState } = useVariableSystem();
            const state = typeof createPromptSnapshot === 'function'
                ? createPromptSnapshot()
                : (typeof createSnapshot === 'function' ? createSnapshot() : getSystemState());
            if (state && state.player) {
                const snapshot = formatToonSnapshot(state);
                if (snapshot.trim()) {
                    chatMessagesToInclude.push({
                        role: 'system',
                        content: `[当前世界信息]\n${snapshot}`
                    });
                }
            }
        }
    } catch (e) {
        console.warn('Failed to inject variable snapshot:', e);
    }

    const normalizedChatMessagesResult = normalizeChatMessageSequence(chatMessagesToInclude, {
        source: 'buildChatMessages.chatHistorySegment',
        enforceAlternating: true
    });
    const normalizedChatMessagesToInclude = normalizedChatMessagesResult.messages;

    // 11. 最终组装
    let historyInserted = false;
    for (const prompt of promptsList) {
        if (!prompt.enabled) continue;

        // 优先检查是否是 Chat History，防止因误设 depth 而被跳过 (Depth Injection 处理逻辑会跳过 depth > 0 的项)
        // 但 Chat History 本身不应该被视为普通的 Depth Injection Item，它是一个特殊的容器
        const isChatHistory = prompt.identifier === 'chatHistory' || 
                              prompt.identifier === 'chat_history' || 
                              (prompt.name && prompt.name.toLowerCase() === 'chat history');

        if (isChatHistory) {
            flushSystemPrompt();
            
            // 处理 Chat History 条目的自定义内容（如果有的话）
            // 用户可能在 Chat History 条目中添加了包装内容，如 "<history>" 标签
            if (prompt.content && prompt.content.trim()) {
                const processedContent = macroEngine.process(prompt.content);
                if (processedContent.trim()) {
                    // 将 Chat History 条目的内容作为 system 消息插入
                    finalMessages.push({
                        role: prompt.role || 'system',
                        content: processedContent
                    });
                }
            }
            
            finalMessages.push(...normalizedChatMessagesToInclude);
            historyInserted = true;
            continue;
        }

        // if (prompt.injection_depth > 0) continue;

        const preCalc = fixedPrompts.find(p => p.identifier === prompt.identifier);
        if (preCalc) {
            if (preCalc.role === 'system') {
                systemPromptBuffer.push(preCalc.content);
            } else {
                flushSystemPrompt();
                finalMessages.push({ role: preCalc.role, content: preCalc.content });
            }
        }
    }

    flushSystemPrompt();

    if (!historyInserted) {
        finalMessages.push(...normalizedChatMessagesToInclude);
    }

    const normalizedFinalResult = normalizeChatMessageSequence(finalMessages, {
        source: 'buildChatMessages',
        enforceAlternating: true
    });

    return normalizedFinalResult.messages;
}

// --- 正则脚本处理引擎 ---

/**
 * 处理正则脚本替换
 * @param {string} text - 原始文本
 * @param {Array} scripts - 脚本配置数组
 * @param {string} placement - 当前处理位置: 'Input' | 'Output'
 * @returns {string} - 处理后的文本
 */
function parseRegexDepthLimit(value) {
    if (value === undefined || value === null || value === '') return null;
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return null;
    return Math.max(0, Math.floor(parsed));
}

function isRegexDepthAllowed(depth, script) {
    const minDepth = parseRegexDepthLimit(script?.minDepth);
    const maxDepth = parseRegexDepthLimit(script?.maxDepth);
    const hasDepthLimit = minDepth !== null || maxDepth !== null;

    // 未提供 depth 的上下文（如输出流实时处理）中，
    // 仅允许“未设置深度限制”的脚本执行；
    // 设置了 min/maxDepth 的脚本必须在有 depth 的场景下才会生效。
    if (depth === null || depth === undefined) {
        return !hasDepthLimit;
    }

    // 语义说明：
    // - minDepth = x: 跳过最近 x 层，x 层之后开始生效（depth >= x）
    // - maxDepth = y: 仅在最近 y 层内生效（depth < y）
    if (minDepth !== null && depth < minDepth) return false;
    if (maxDepth !== null && depth >= maxDepth) return false;

    return true;
}

function parseRegexBool(value) {
    if (typeof value === 'string') {
        const normalized = value.trim().toLowerCase();
        if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
        if (['false', '0', 'no', 'off', ''].includes(normalized)) return false;
    }
    return Boolean(value);
}

function normalizeRegexPlacement(placement) {
    const source = Array.isArray(placement) ? placement : (placement == null ? [] : [placement]);
    return source
        .map(item => {
            const raw = typeof item === 'string' ? item.trim() : item;
            if (raw === 0 || raw === '0' || raw === 1 || raw === '1' || raw === 'Input') return 1;
            if (raw === 2 || raw === '2' || raw === 'Output') return 2;
            if (raw === 3 || raw === '3' || raw === 'Slash') return 3;
            return null;
        })
        .filter(v => v !== null);
}

export function processRegexScripts(text, scripts, placement, depth = null) {
    if (!text || !scripts || scripts.length === 0) return text;
    
    let processedText = text;
    const normPlacement = normalizeRegexPlacement(placement)[0];
    
    for (const script of scripts) {
        // 0. 检查深度限制 (仅当提供了 depth 时检查)
        if (!isRegexDepthAllowed(depth, script)) continue;

        // 1. 检查开关
        if (parseRegexBool(script.disabled)) continue;
        
        // 2. 检查 markdownOnly / promptOnly
        // placement !== undefined 代表这是构建 Prompt 发给 AI 的阶段 (Prompt 生成)
        // placement === undefined 代表这是前端界面显示阶段 (Markdown 渲染)
        const isMarkdownOnly = parseRegexBool(script.markdownOnly);
        const isPromptOnly = parseRegexBool(script.promptOnly);
        
        const isPromptGen = placement !== undefined;
        const isMarkdownGen = placement === undefined;

        if (
            // 都不勾选：两端都运行
            (!isMarkdownOnly && !isPromptOnly) ||
            // 同时开启 markdownOnly 和 promptOnly：既显示又修改 chatHistory，两端都运行
            (isMarkdownOnly && isPromptOnly) ||
            // 仅勾选 Markdown：只在 Markdown 显示阶段运行
            (isMarkdownOnly && !isPromptOnly && isMarkdownGen) ||
            // 仅勾选 Prompt：只在 Prompt 发送阶段运行
            (isPromptOnly && !isMarkdownOnly && isPromptGen)
        ) {
            // 继续执行后续逻辑
        } else {
            // 否则跳过该脚本
            continue;
        }

        // 3. 检查 placement (只有在提供 placement 的情况下才检查)
        if (placement !== undefined) {
            const placements = normalizeRegexPlacement(script.placement);
            // ST 的配置中，0 也是有效的 placement，且 0 对应 Input，1 对应 Input
            // 我们在 normalizeRegexPlacement 中将 Input/1/0 都转成了 1
            if (placements.length > 0 && !placements.includes(normPlacement)) continue;
        }

        try {
            let re;
            let replacement = script.replacement || script.replaceString || '';
            
            // 处理 \n, \t 等转义字符
            replacement = replacement.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\r/g, '\r');

            let pattern = script.regex || script.findRegex;
            if (!pattern) continue;

            let flags = 'g';
            const match = pattern.match(/^\/(.+)\/([a-z]*)$/);
            if (match) {
                pattern = match[1];
                flags = match[2];
            }

            // 确保包含 g flag，并清理非法字符防止崩溃
            flags = flags.replace(/[^gimsuyv]/gi, '');
            if (!flags.includes('g')) flags += 'g';

            re = new RegExp(pattern, flags);
            
            // 3. 执行替换
            processedText = processedText.replace(re, replacement);
        } catch (e) {
            console.warn(`Regex script error [${script.scriptName}]:`, e);
        }
    }
    
    return processedText;
}

function getRegionBounds(points = []) {
    if (!Array.isArray(points) || points.length === 0) return null;
    const xs = points.map(p => Number(p?.[0])).filter(Number.isFinite);
    const ys = points.map(p => Number(p?.[1])).filter(Number.isFinite);
    if (!xs.length || !ys.length) return null;
    return {
        minX: Math.min(...xs),
        maxX: Math.max(...xs),
        minY: Math.min(...ys),
        maxY: Math.max(...ys)
    };
}

function pointInPolygon(point, polygon = []) {
    if (!point || !Array.isArray(polygon) || polygon.length < 3) return false;
    const x = Number(point.x);
    const y = Number(point.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;

    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const xi = Number(polygon[i]?.[0]);
        const yi = Number(polygon[i]?.[1]);
        const xj = Number(polygon[j]?.[0]);
        const yj = Number(polygon[j]?.[1]);
        if (![xi, yi, xj, yj].every(Number.isFinite)) continue;

        const intersects = ((yi > y) !== (yj > y))
            && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-9) + xi);
        if (intersects) inside = !inside;
    }
    return inside;
}

function formatBounds(bounds) {
    if (!bounds) return 'X[?, ?], Y[?, ?]';
    return `X[${Math.round(bounds.minX)}, ${Math.round(bounds.maxX)}], Y[${Math.round(bounds.minY)}, ${Math.round(bounds.maxY)}]`;
}

export function formatWorldGeoToonInfo(options = {}) {
    const mapData = options.mapData || defaultMapData;
    const policy = options.policy || 'normal';

    const mainRegions = mapData?.main_regions || [];
    const subRegions = mapData?.sub_regions || [];
    const pois = mapData?.points_of_interest || [];

    const { getSystemState } = useVariableSystem();
    const state = getSystemState?.() || {};
    const loc = state?.location || {};

    const rx = Number(loc?.coordinates?.x);
    const ry = Number(loc?.coordinates?.y);
    const hasCoords = Number.isFinite(rx) && Number.isFinite(ry)
        && !(rx === 0 && ry === 0 && loc?.region === '未知' && loc?.subRegion === '未知');
    const point = hasCoords ? { x: rx, y: ry } : null;

    let currentMain = null;
    let currentSub = null;

    if (point) {
        currentMain = mainRegions.find(r => pointInPolygon(point, r?.points)) || null;
        currentSub = subRegions.find(r => pointInPolygon(point, r?.points)) || null;
    }

    if (!currentMain && loc?.region && loc.region !== '未知') {
        currentMain = mainRegions.find(r => r?.name === loc.region) || null;
    }
    if (!currentSub && loc?.subRegion && loc.subRegion !== '未知') {
        currentSub = subRegions.find(r => r?.name === loc.subRegion) || null;
    }
    if (!currentMain && currentSub?.main_region) {
        currentMain = mainRegions.find(r => r?.name === currentSub.main_region) || null;
    }

    const locationName = currentMain
        ? `${currentMain.name}${currentSub ? '/' + currentSub.name : ''}`
        : (loc?.detail && loc.detail !== '未知' ? loc.detail : '未知区域');

    const lines = [];
    lines.push('');
    lines.push('### 【世界地理信息：地图坐标动态解析（当前疆域详细信息）】');
    const coordsStr = point ? `(${Math.round(point.x)}, ${Math.round(point.y)})` : '未知';
    lines.push(`当前坐标: ${coordsStr} | 所在区域: ${locationName}`);
    lines.push('当前地理比例尺，每个坐标之间的距离比例为1：100km，');
    lines.push('');

    // Precalculate POI distances
    const allPoisWithDist = pois.map(p => {
        const dx = point ? Number(p?.x) - point.x : 0;
        const dy = point ? Number(p?.y) - point.y : 0;
        const distance = point && Number.isFinite(dx) && Number.isFinite(dy)
            ? Math.sqrt(dx * dx + dy * dy)
            : Number.POSITIVE_INFINITY;
        const subPriority = currentSub && p?.sub_region === currentSub.name ? 0 : 1;
        return { ...p, __distance: distance, __subPriority: subPriority };
    });

    if (policy === 'minimal') {
        const nearPois = allPoisWithDist.filter(p => p.__distance <= 1000).sort((a,b) => a.__distance - b.__distance);
        if (nearPois.length > 0) {
            lines.push('包含兴趣点(1000km内):');
            nearPois.forEach(poi => {
                const x = Math.round(Number(poi.x) || 0);
                const y = Math.round(Number(poi.y) || 0);
                lines.push(' - ' + poi.name + ' (' + x + ',' + y + ')');
            });
        }
    } else if (policy === 'full') {
        lines.push('【所有主疆域及下辖区域】');
        mainRegions.forEach(main => {
            const mainBounds = getRegionBounds(main.points);
            lines.push('- ' + main.name + ' (坐标范围: ' + formatBounds(mainBounds) + ')');
            
            // 主疆域直属兴趣点
            const mainPois = allPoisWithDist.filter(p => p?.main_region === main.name && !p?.sub_region);
            if (mainPois.length > 0) {
                lines.push('  包含兴趣点:');
                mainPois.forEach(poi => {
                    const x = Math.round(Number(poi.x) || 0);
                    const y = Math.round(Number(poi.y) || 0);
                    lines.push('  - ' + poi.name + ' (' + x + ',' + y + ')');
                });
            }

            const childSubs = subRegions.filter(s => s?.main_region === main.name);
            if (childSubs.length > 0) {
                lines.push('  下辖区域:');
                childSubs.forEach(sub => {
                    const bounds = getRegionBounds(sub.points);
                    lines.push('  * ' + sub.name + ' (坐标范围: ' + formatBounds(bounds) + ')');
                    
                    // 下级区域直属兴趣点
                    const subPois = allPoisWithDist.filter(p => p?.sub_region === sub.name);
                    if (subPois.length > 0) {
                        lines.push('    包含兴趣点:');
                        subPois.forEach(poi => {
                            const x = Math.round(Number(poi.x) || 0);
                            const y = Math.round(Number(poi.y) || 0);
                            lines.push('    - ' + poi.name + ' (' + x + ',' + y + ')');
                        });
                    }
                });
            }
        });
    } else {
        if (currentMain) {
            const mainBounds = getRegionBounds(currentMain.points);
            lines.push('【当前主疆域】' + currentMain.name + ' (坐标范围: ' + formatBounds(mainBounds) + ')');

            // 主疆域直属兴趣点
            const mainPois = allPoisWithDist.filter(p => p?.main_region === currentMain.name && !p?.sub_region);
            if (mainPois.length > 0) {
                lines.push('  包含兴趣点:');
                mainPois.forEach(poi => {
                    const x = Math.round(Number(poi.x) || 0);
                    const y = Math.round(Number(poi.y) || 0);
                    lines.push('  - ' + poi.name + ' (' + x + ',' + y + ')');
                });
            }

            const childSubs = subRegions.filter(s => s?.main_region === currentMain.name);
            if (childSubs.length > 0) {
                lines.push('  下辖区域:');
                childSubs.forEach(sub => {
                    const bounds = getRegionBounds(sub.points);
                    const isCurrent = currentSub?.name === sub.name;
                    lines.push('  ' + (isCurrent ? '★' : '*') + ' ' + sub.name + ' (坐标范围: ' + formatBounds(bounds) + ')' + (isCurrent ? ' [当前所在]' : ''));
                    
                    // 下级区域直属兴趣点
                    const subPois = allPoisWithDist.filter(p => p?.sub_region === sub.name);
                    if (subPois.length > 0) {
                        lines.push('    包含兴趣点:');
                        subPois.forEach(poi => {
                            const x = Math.round(Number(poi.x) || 0);
                            const y = Math.round(Number(poi.y) || 0);
                            lines.push('    - ' + poi.name + ' (' + x + ',' + y + ')');
                        });
                    }
                });
            }
        } else {
            lines.push('【当前主疆域】未匹配（当前坐标未落入任何主疆域多边形）');
        }
    }

    return lines.join('\n');
}

function isStructuredObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function getStructuredObject(...candidates) {
    for (const candidate of candidates) {
        if (isStructuredObject(candidate)) return candidate;
    }
    return {};
}

function getListCandidates(...candidates) {
    for (const candidate of candidates) {
        if (Array.isArray(candidate)) {
            return candidate.filter(item => item !== null && item !== undefined);
        }
    }
    return [];
}

function safeEntries(value) {
    return isStructuredObject(value) ? Object.entries(value) : [];
}

function pickDefined(...values) {
    for (const value of values) {
        if (value !== undefined && value !== null && value !== '') {
            return value;
        }
    }
    return undefined;
}

function normalizeText(value, fallback = '') {
    if (value === undefined || value === null) return fallback;
    const text = String(value).replace(/\s+/g, ' ').trim();
    return text || fallback;
}

function extractNamedValue(value, keys = ['name', '名称']) {
    if (typeof value === 'string') return value.trim();
    if (!isStructuredObject(value)) return '';
    for (const key of keys) {
        const text = normalizeText(value[key]);
        if (text) return text;
    }
    return '';
}

function buildMinimalCharacterFallback(char, type, options = {}) {
    const safeChar = isStructuredObject(char) ? char : {};
    const isPlayer = type === 'Player';
    const label = isPlayer ? '你' : 'NPC';
    const fallbackName = isPlayer ? '未知' : normalizeText(options?.npcId, '未知');
    const name = normalizeText(pickDefined(safeChar.姓名, safeChar.name), fallbackName);

    if (!isPlayer && /（已离场）$/.test(name)) {
        return formatDepartedCharacterBlock({
            ...safeChar,
            姓名: name.replace(/（已离场）$/, '').trim() || fallbackName
        }, options);
    }

    const level = pickDefined(safeChar.等级, safeChar.level) ?? '?';
    const job = normalizeText(pickDefined(safeChar.职业, safeChar.job), '数据异常');

    return [
        `> 人物: [${label}] ${name} | Lv.${level} | ${job}`,
        '> 备注: 该角色存在异常字段，已降级输出。'
    ];
}

function formatSurroundingEventsBlock(state = {}) {
    const candidates = [state.surrounding_events, state.surroundingEvents, state.周边事件];
    const events = candidates.find(Array.isArray) || [];

    if (events.length === 0) {
        return ['> 周边事件: 无'];
    }

    const lines = ['> 周边事件:'];
    events.forEach((eventItem, index) => {
        const isObject = isStructuredObject(eventItem);
        const title = isObject
            ? (eventItem.title || eventItem.事件标题 || `事件${index + 1}`)
            : `事件${index + 1}`;
        const contentRaw = isObject
            ? (eventItem.content || eventItem.事件内容 || eventItem.event || eventItem.description || eventItem.描述 || '')
            : String(eventItem ?? '');
        const location = isObject
            ? (eventItem.location || eventItem.事件发生位置 || eventItem.地点 || '')
            : '';

        const eventContent = normalizeToonText(contentRaw);

        let line = `  - ${title}`;
        if (location) line += ` @${location}`;
        if (eventContent) line += ` | ${eventContent}`;
        lines.push(line);
    });

    return lines;
}

function normalizeToonText(text) {
    const compact = String(text ?? '').replace(/\s+/g, ' ').trim();
    return compact || '';
}

function shortenToonText(text, max = 60) {
    return normalizeToonText(text);
}

function normalizeNpcCategoryText(value) {
    const text = normalizeText(value, '在场');
    return ['在场', '离场', '重点'].includes(text) ? text : '在场';
}

function getNpcCategoryText(char) {
    if (!isStructuredObject(char)) return '在场';
    return normalizeNpcCategoryText(
        pickDefined(char.人物分类, char.在场状态, char.登场状态, char.category, char.presenceState)
    );
}

function formatLocationToon(location) {
    if (!location) return '';
    if (typeof location === 'string') {
        const text = location.trim();
        return text || '';
    }
    if (typeof location !== 'object') return '';

    const region = location.region || location.主疆域 || location.mainRegion || '未知';
    const subRegion = location.subRegion || location.下级区域 || location.subregion || '未知';
    const detail = location.detail || location.详细位置 || location.poi || '未知';

    const coords = location.coordinates || location.coords || location.坐标 || {
        x: location.x,
        y: location.y
    };
    const x = Number(coords?.x);
    const y = Number(coords?.y);
    const hasXY = Number.isFinite(x) && Number.isFinite(y);

    const allUnknown = String(region) === '未知' && String(subRegion) === '未知' && String(detail) === '未知';
    if (allUnknown && !hasXY) return '';

    let text = `${region}/${subRegion}/${detail}`;
    if (hasXY) {
        text += ` @(${Math.round(x)},${Math.round(y)})`;
    }
    return text;
}

function normalizeChronicleItems(value) {
    if (Array.isArray(value)) {
        return value
            .map(item => normalizeText(item))
            .filter(Boolean);
    }

    if (typeof value === 'string') {
        return value
            .split(/\r?\n|[|｜]/)
            .map(item => normalizeText(item))
            .filter(Boolean);
    }

    return [];
}

function getSnapshotWorldEvents(state = {}) {
    const candidates = [
        state?.state?.世界大事,
        state?.state?.worldEvents,
        state?.世界大事,
        state?.worldEvents
    ];

    for (const candidate of candidates) {
        if (Array.isArray(candidate)) return candidate;
    }

    return [];
}

function formatWorldEventSnapshotTags(value) {
    if (Array.isArray(value)) {
        const text = value
            .map(tag => normalizeText(
                isStructuredObject(tag)
                    ? extractNamedValue(tag, ['name', 'label', '名称', '标签'])
                    : tag
            ))
            .filter(Boolean)
            .join('/');

        return text || '无';
    }

    if (typeof value === 'string') {
        return normalizeText(value, '无');
    }

    return '无';
}

function formatWorldEventSnapshotBlock(event, index) {
    const safeEvent = isStructuredObject(event) ? event : {};
    const name = normalizeText(
        pickDefined(
            safeEvent.name,
            safeEvent.title,
            safeEvent.eventName,
            safeEvent.label,
            safeEvent.名称,
            safeEvent.事件名称
        ),
        `未命名事件${index + 1}`
    );
    const icon = normalizeText(pickDefined(safeEvent.icon, safeEvent.图标), '⚡');
    const content = normalizeText(
        pickDefined(
            safeEvent.content,
            safeEvent.description,
            safeEvent.eventContent,
            safeEvent.desc,
            safeEvent.内容,
            safeEvent.事件内容,
            safeEvent.描述
        ),
        '暂无内容'
    );
    const areaText = [
        normalizeText(pickDefined(safeEvent.region, safeEvent.mainRegion, safeEvent.主疆域)),
        normalizeText(pickDefined(safeEvent.subRegion, safeEvent.sub_region, safeEvent.下级区域)),
        normalizeText(pickDefined(safeEvent.detail, safeEvent.locationDetail, safeEvent.poi, safeEvent.详细地点, safeEvent.地点))
    ].filter(Boolean).join(' / ') || '未知区域';
    const coordinates = (
        isStructuredObject(safeEvent.coordinates) ? safeEvent.coordinates
            : isStructuredObject(safeEvent.坐标) ? safeEvent.坐标
            : null
    );
    const coordX = Number(pickDefined(coordinates?.x, safeEvent.x, safeEvent.X));
    const coordY = Number(pickDefined(coordinates?.y, safeEvent.y, safeEvent.Y));
    const coordText = Number.isFinite(coordX) && Number.isFinite(coordY)
        ? `(${Math.round(coordX)}, ${Math.round(coordY)})`
        : '未知坐标';
    const status = normalizeText(pickDefined(safeEvent.status, safeEvent.状态), 'ongoing');
    const importance = normalizeText(
        pickDefined(safeEvent.importance, safeEvent.importanceLevel, safeEvent.重要度),
        'major'
    );
    const tagText = formatWorldEventSnapshotTags(
        pickDefined(
            safeEvent.tags,
            safeEvent.tagList,
            safeEvent.labels,
            safeEvent.标签,
            safeEvent.标签列表
        )
    );

    return [
        `> 世界大事[${index + 1}]: ${icon} ${name} | 状态:${status} | 重要度:${importance}`,
        `  区域: ${areaText}`,
        `  坐标: ${coordText}`,
        `  标签: ${tagText}`,
        `  内容: ${shortenToonText(content, 80)}`
    ];
}

function formatWorldEventsSnapshotBlock(state = {}) {
    const events = getSnapshotWorldEvents(state).filter(event => event !== undefined && event !== null);
    const lines = ['## 世界大事'];

    if (events.length === 0) {
        lines.push('> 世界大事: 暂无');
        return lines;
    }

    events.forEach((event, index) => {
        lines.push(...formatWorldEventSnapshotBlock(event, index));
    });

    return lines;
}

function formatDepartedCharacterBlock(char, options = {}) {
    const safeChar = isStructuredObject(char) ? char : {};
    const fallbackName = normalizeText(options?.npcId, '未知NPC');
    const name = normalizeText(
        pickDefined(safeChar.姓名, safeChar.name),
        fallbackName
    ).replace(/（已离场）$/, '').trim() || fallbackName;
    const chronicleItems = normalizeChronicleItems(
        pickDefined(safeChar.人物事迹, safeChar.characterDeeds, safeChar.deeds, safeChar.经历列表)
    );
    const latestChronicles = chronicleItems.slice(-3);

    return [
        `> 人物: ${name}`,
        `> 人物最新三条事迹: ${latestChronicles.length > 0
            ? latestChronicles.map((item, index) => `${index + 1}.${shortenToonText(item, 48)}`).join(' | ')
            : '暂无'}`
    ];
}

function formatToonSnapshot(state) {
    const canonicalState = normalizePromptSnapshotState(state);
    if (!isStructuredObject(canonicalState) || canonicalState.player === undefined || canonicalState.player === null) return '';
    const lines = [];
    const presentNpcEntries = [];
    const departedNpcEntries = [];
    
    lines.push('### 【世界状态快照】');
    
    const time = canonicalState.time || '未知时间';
    const loc = formatLocationToon(canonicalState.location) || '未知地点';
    
    lines.push(`> 时间地点: ${time}/${loc}`);
    
    lines.push('> 格式说明: 以下数据采用TOON格式: 空格分隔键值, 换行分隔对象, 缩进表示层级。');
    lines.push('> 注意: [属性]栏显示的是角色的基础面板数值(不含临时Buff加成)。');
    lines.push(...formatSurroundingEventsBlock(canonicalState));
    lines.push(...formatWorldEventsSnapshotBlock(canonicalState));
    
    const p = canonicalState.player;
    try {
        lines.push(...formatCharacterBlock(p, 'Player', { fallbackLocation: canonicalState.location }));
    } catch (error) {
        console.warn('[VariableSnapshot] Failed to format player block, using fallback:', error);
        lines.push(...buildMinimalCharacterFallback(p, 'Player', { fallbackLocation: canonicalState.location }));
    }

    for (const [id, npc] of safeEntries(canonicalState.npcs)) {
        if (!isStructuredObject(npc)) {
            console.warn('[VariableSnapshot] NPC block is malformed, using fallback:', {
                npcId: id,
                value: npc
            });
            presentNpcEntries.push([id, npc]);
            continue;
        }

        const npcCategory = getNpcCategoryText(npc);
        if (npcCategory === '离场') {
            departedNpcEntries.push([id, npc]);
        } else {
            presentNpcEntries.push([id, npc]);
        }
    }

    for (const [id, npc] of presentNpcEntries) {
        try {
            lines.push(...formatCharacterBlock(npc, 'NPC', { npcId: id }));
        } catch (error) {
            console.warn(`[VariableSnapshot] Failed to format NPC block "${id}", using fallback:`, error);
            lines.push(...buildMinimalCharacterFallback(npc, 'NPC', { npcId: id }));
        }
    }

    if (departedNpcEntries.length > 0) {
        lines.push('## 离场人物(指已经不在正文剧情的人物，如果需要重新引入剧情，请先提前使用 /npcs/[NPC_ID]/人物分类（字符串），将人物分类设置为在场，之后再下一次再引入正文)');
        for (const [id, npc] of departedNpcEntries) {
            try {
                lines.push(...formatDepartedCharacterBlock(npc, { npcId: id }));
            } catch (error) {
                console.warn(`[VariableSnapshot] Failed to format departed NPC block "${id}", using fallback:`, error);
                lines.push(...formatDepartedCharacterBlock({}, { npcId: id }));
            }
        }
    }

    return lines.join('\n');
}

function formatCharacterBlock(char, type, options = {}) {
    try {
        if (!isStructuredObject(char)) {
            console.warn('[VariableSnapshot] Character block is malformed, using fallback:', {
                type,
                npcId: options?.npcId,
                value: char
            });
            return buildMinimalCharacterFallback(char, type, options);
        }

        const lines = [];
        const isPlayer = type === 'Player';
        const label = isPlayer ? '你' : 'NPC';
        
        const name = normalizeText(pickDefined(char.姓名, char.name), '未知');
        const npcCategory = !isPlayer ? getNpcCategoryText(char) : '在场';
        const isDepartedNpc = !isPlayer && (npcCategory === '离场' || /（已离场）$/.test(name));
        if (isDepartedNpc) {
            return formatDepartedCharacterBlock(char, options);
        }

        const transGender = (g) => {
            const raw = normalizeText(g, '未知');
            const map = { 'male': '男性', 'female': '女性', 'other': '其他' };
            return map[raw.toLowerCase()] || raw;
        };
        const gender = transGender(pickDefined(char.性别, char.gender));
        const age = pickDefined(char.年龄, char.age);
        const level = pickDefined(char.等级, char.level) ?? 1;
        const exp = pickDefined(char.经验, char.exp) ?? 0;
        const adventureRank = normalizeText(pickDefined(char.冒险等级, char.adventureRank));
        const job = normalizeText(pickDefined(char.职业, char.job), '无业');
        const basePath = isPlayer ? '/player' : '/npcs/[NPC_ID]';
        const levelLabel = getPromptFieldDisplayName(`${basePath}/等级`, '等级');
        const expLabel = getPromptFieldDisplayName(`${basePath}/经验`, '经验');
        const adventureRankLabel = getPromptFieldDisplayName(`${basePath}/冒险等级`, '冒险等级');
        const jobLabel = getPromptFieldDisplayName(`${basePath}/职业`, '职业');
        const raceLabelText = getPromptFieldDisplayName(`${basePath}/种族`, '种族');
        const raceTraitsLabel = getPromptFieldDisplayName(`${basePath}/种族特性`, '种族特性');
        const raceEffectLabel = getPromptFieldDisplayName(`${basePath}/种族效果`, '种族效果');
        const locationLabel = getPromptFieldDisplayName(isPlayer ? '/player/location' : '/npcs/[NPC_ID]/location', '位置');
        const ageLabel = getPromptFieldDisplayName(`${basePath}/年龄`, '年龄');
        const profileLabel = getPromptFieldDisplayName(`${basePath}/背景`, '档案');
        
        const headlineParts = [
            `[${label}] ${name}`,
            gender,
            age !== undefined && age !== null && age !== '' ? `${ageLabel}:${age}岁` : '',
            `${levelLabel}:${level}`,
            adventureRank ? `${adventureRankLabel}:${adventureRank}` : '',
            `${expLabel}:${exp}`,
            `${jobLabel}:${job}`
        ].filter(Boolean);
        const charLine = `> 人物: ${headlineParts.join(' | ')}`;
        lines.push(charLine);
        if (!isPlayer && npcCategory === '重点') lines.push('> 分类: 重点人物');
        
        const raceName = normalizeText(pickDefined(char.种族, char.race), '未知');
        const raceDesc = normalizeText(pickDefined(char.种族描述, char.raceDescription));
        const raceTraitList = getListCandidates(char.种族特性, char.raceTraits);
        const raceTraits = raceTraitList
            .map(trait => extractNamedValue(trait, ['name', '名称', 'title', '标签']))
            .filter(Boolean)
            .join(',');
        const raceEffect = normalizeText(pickDefined(char.种族效果, char.raceEffect));
        
        let raceLine = `> ${raceLabelText}: ${raceName}`;
        if (raceDesc) raceLine += ` | ${raceDesc}`;
        if (raceTraits) raceLine += ` | ${raceTraitsLabel}:${raceTraits}`;
        if (raceEffect) raceLine += ` | ${raceEffectLabel}:${raceEffect}`;
        lines.push(raceLine);

        const attrs = getStructuredObject(char.属性, char.attributes);
        const statusItems = [];
        const hp = pickDefined(attrs.HP, attrs.hp);
        const mp = pickDefined(attrs.MP, attrs.mp);
        const hpLabel = getPromptFieldDisplayName(`${basePath}/属性/HP`, 'HP');
        const mpLabel = getPromptFieldDisplayName(`${basePath}/属性/MP`, 'MP');
        if (hp !== undefined) statusItems.push(`${hpLabel}:${hp}`);
        if (mp !== undefined) statusItems.push(`${mpLabel}:${mp}`);

        for (const [k, v] of safeEntries(attrs)) {
            if (['HP', 'MP', 'hp', 'mp'].includes(k)) continue;
            if (typeof v === 'string' && v.includes('/')) {
                statusItems.push(`${k}:${v}`);
            }
        }

        if (!isPlayer) {
            const favor = pickDefined(attrs.好感度, attrs.favorability);
            const stateValue = pickDefined(attrs.状态, attrs.state);
            const favorLabel = getPromptFieldDisplayName('/npcs/[NPC_ID]/属性/好感度', '好感度');
            const stateLabel = getPromptFieldDisplayName('/npcs/[NPC_ID]/属性/状态', '状态');
            if (favor !== undefined) statusItems.push(`${favorLabel}:${favor}`);
            if (stateValue !== undefined) statusItems.push(`${stateLabel}:${stateValue}`);
        }

        if (statusItems.length > 0) lines.push(`> 状态: ${statusItems.join(', ')}`);

        const fallbackLocation = options.fallbackLocation || null;
        const rawLocation = pickDefined(
            char.location,
            char.位置,
            char.currentLocation,
            char.当前位置,
            isPlayer ? fallbackLocation : null
        );
        const locText = formatLocationToon(rawLocation);
        if (locText) lines.push(`> ${locationLabel}: ${locText}`);

        if (!isPlayer) {
            const npcProfileItems = [];
            const npcCategoryLabel = getPromptFieldDisplayName('/npcs/[NPC_ID]/人物分类', '人物分类');
            if (age !== undefined && age !== null && age !== '') npcProfileItems.push(`${ageLabel}:${age}`);
            if (adventureRank) npcProfileItems.push(`${adventureRankLabel}:${adventureRank}`);
            if (npcCategory) npcProfileItems.push(`${npcCategoryLabel}:${npcCategory}`);
            if (npcProfileItems.length > 0) lines.push(`> ${profileLabel}: ${npcProfileItems.join(', ')}`);
        }

        if (!isPlayer) {
            const chronicleItems = normalizeChronicleItems(
                pickDefined(char.人物事迹, char.characterDeeds, char.deeds, char.经历列表)
            );
            if (chronicleItems.length > 0) {
                const chronicleLabel = getPromptFieldDisplayName('/npcs/[NPC_ID]/人物事迹', '人物事迹');
                const chronicleText = chronicleItems
                    .map((item, index) => `${index + 1}.${shortenToonText(item, 36)}`)
                    .join(' | ');
                lines.push(`> ${chronicleLabel}: ${chronicleText}`);
            }
        }

        if (isPlayer) {
            const profileItems = [];
            const age = pickDefined(char.年龄, char.age);
            const lifespanLabel = getPromptFieldDisplayName('/player/寿命', '寿命');
            const goldLabel = getPromptFieldDisplayName('/player/金币', '金币');
            const spiritStoneLabel = getPromptFieldDisplayName('/player/灵石', '灵石');
            const moralityLabel = getPromptFieldDisplayName('/player/善恶', '善恶');
            if (age !== undefined) profileItems.push(`${ageLabel}:${age}`);
            if (char.寿命 !== undefined) profileItems.push(`${lifespanLabel}:${char.寿命}`);
            if (char.金币 !== undefined) profileItems.push(`${goldLabel}:${char.金币}`);
            if (char.灵石 !== undefined) profileItems.push(`${spiritStoneLabel}:${char.灵石}`);
            if (char.善恶 !== undefined) profileItems.push(`${moralityLabel}:${char.善恶}`);
            if (profileItems.length > 0) lines.push(`> ${profileLabel}: ${profileItems.join(', ')}`);
        }

        if (!isPlayer) {
            const secretItems = [];
            const personality = normalizeText(pickDefined(char.性格, char.personality));
            const clothing = normalizeText(pickDefined(char.穿着, char.clothing, char.attire));
            const appearance = normalizeText(pickDefined(char.外貌, char.appearance));
            const currentAction = normalizeText(pickDefined(char.当前行动, char.currentAction));
            const shortTermGoal = normalizeText(pickDefined(char.短期目标, char.shortTermGoal));
            const longTermGoal = normalizeText(pickDefined(char.长期目标, char.longTermGoal));
            const thoughts = normalizeText(pickDefined(char.内心想法, char.thoughts));
            const background = normalizeText(pickDefined(char.背景, char.background));
            const sexualExperience = normalizeText(pickDefined(char.性经验, char.sexualExperience));

            if (personality) secretItems.push(`${getPromptFieldDisplayName('/npcs/[NPC_ID]/性格', '性格')}:${shortenToonText(personality, 28)}`);
            if (appearance) secretItems.push(`${getPromptFieldDisplayName('/npcs/[NPC_ID]/外貌', '外貌')}:${shortenToonText(appearance, 28)}`);
            if (clothing) secretItems.push(`${getPromptFieldDisplayName('/npcs/[NPC_ID]/穿着', '穿着')}:${shortenToonText(clothing, 24)}`);
            if (currentAction) secretItems.push(`${getPromptFieldDisplayName('/npcs/[NPC_ID]/当前行动', '当前行动')}:${shortenToonText(currentAction, 30)}`);
            if (shortTermGoal) secretItems.push(`${getPromptFieldDisplayName('/npcs/[NPC_ID]/短期目标', '短期目标')}:${shortenToonText(shortTermGoal, 30)}`);
            if (longTermGoal) secretItems.push(`${getPromptFieldDisplayName('/npcs/[NPC_ID]/长期目标', '长期目标')}:${shortenToonText(longTermGoal, 30)}`);
            if (thoughts) secretItems.push(`${getPromptFieldDisplayName('/npcs/[NPC_ID]/内心想法', '内心想法')}:${shortenToonText(thoughts, 40)}`);
            if (background) secretItems.push(`${getPromptFieldDisplayName('/npcs/[NPC_ID]/背景', '背景')}:${shortenToonText(background, 40)}`);
            if (sexualExperience) secretItems.push(`${getPromptFieldDisplayName('/npcs/[NPC_ID]/性经验', '性经验')}:${shortenToonText(sexualExperience, 24)}`);

            if (secretItems.length > 0) lines.push(`> 秘闻: ${secretItems.join(' | ')}`);
        }

        const attrItems = [];
        for (const [k, v] of safeEntries(attrs)) {
            if (['HP', 'MP', 'hp', 'mp', '好感度', '状态', 'favorability', 'state'].includes(k)) continue;
            if (typeof v === 'string' && v.includes('/')) continue;
            if (v === undefined || v === null) continue;
            if (isStructuredObject(v) || Array.isArray(v)) continue;
            const attrLabel = getPromptFieldDisplayName(`${basePath}/属性/${k}`, k);
            attrItems.push(`${attrLabel}:${v}`);
        }
        if (attrItems.length > 0) lines.push(`> ${getPromptFieldDisplayName(`${basePath}/属性`, '属性')}: ${attrItems.join(', ')}`);

        const skills = getListCandidates(char.技能列表, char.skills);
        if (skills.length > 0) {
            const skillStrs = skills.map(skill => {
                if (typeof skill === 'string') return skill.trim();
                if (!isStructuredObject(skill)) return '';
                const n = normalizeText(pickDefined(skill.技能名称, skill.name));
                if (!n) return '';
                const d = normalizeToonText(pickDefined(skill.技能描述, skill.description));
                return d ? `${n}[${d}]` : n;
            }).filter(Boolean);
            if (skillStrs.length > 0) lines.push(`> 技能: ${skillStrs.join(' | ')}`);
        }

        const equipmentItems = [];
        const inventoryItems = [];
        
        const equip = getStructuredObject(char.equipment, char.装备列表);
        for (const [slot, item] of safeEntries(equip)) {
            if (typeof item === 'string') {
                const text = item.trim();
                if (text) equipmentItems.push(text);
                continue;
            }
            if (isStructuredObject(item)) {
                equipmentItems.push({ ...item, _isEquipped: true, _slot: slot });
            }
        }
        
        const inventory = pickDefined(char.items, char.inventory, char.物品列表);
        if (Array.isArray(inventory)) {
            inventory.forEach(item => {
                if (typeof item === 'string') {
                    const text = item.trim();
                    if (text) inventoryItems.push(text);
                    return;
                }
                if (isStructuredObject(item)) {
                    inventoryItems.push({ ...item, _isEquipped: false });
                }
            });
        } else if (isStructuredObject(inventory)) {
            Object.values(inventory).forEach(item => {
                if (typeof item === 'string') {
                    const text = item.trim();
                    if (text) inventoryItems.push(text);
                    return;
                }
                if (isStructuredObject(item)) {
                    inventoryItems.push({ ...item, _isEquipped: false });
                }
            });
        }

        const formatItem = (item) => {
            if (typeof item === 'string') return item;
            if (!isStructuredObject(item)) return '';
            
            const n = normalizeText(pickDefined(item.名称, item.name), '');
            if (!n) return '';

            const countRaw = pickDefined(item.数量, item.count);
            const quality = normalizeText(pickDefined(item.品质, item.quality, item.rarity));
            const desc = normalizeText(pickDefined(item.描述, item.description, item.desc));
            const stats = pickDefined(item.效果, item.statBonuses, item.stats);
            
            const details = [];
            if (quality) details.push(quality);
            if (desc) details.push(normalizeToonText(desc));

            if (typeof stats === 'string' && normalizeText(stats)) {
                details.push(normalizeText(stats));
            } else if (Array.isArray(stats)) {
                const statText = stats.map(v => normalizeText(v)).filter(Boolean).join(',');
                if (statText) details.push(statText);
            } else if (isStructuredObject(stats)) {
                const statText = Object.entries(stats).map(([k, v]) => `${k}${Number(v) > 0 ? '+' : ''}${v}`).join(',');
                if (statText) details.push(statText);
            }
            
            let str = n;
            if (details.length > 0) str += ` [${details.join(', ')}]`;

            if (countRaw !== undefined && countRaw !== null && countRaw !== '' && countRaw !== 1 && countRaw !== '1') {
                const numericCount = Number(countRaw);
                const displayCount = Number.isFinite(numericCount) ? numericCount : String(countRaw);
                str += ` x${displayCount}`;
            }
            
            return str;
        };

        if (inventoryItems.length > 0) {
            const itemStrs = inventoryItems.map(formatItem).filter(Boolean);
            if (itemStrs.length > 0) lines.push(`> 物品: ${itemStrs.join(' | ')}`);
        }

        if (equipmentItems.length > 0) {
            const equipStrs = equipmentItems.map(formatItem).filter(Boolean);
            if (equipStrs.length > 0) lines.push(`> 装备: ${equipStrs.join(' | ')}`);
        }

        const talents = getListCandidates(char.天赋, char.talents);

        const formatTalent = (talent) => {
            if (!talent) return '';
            if (typeof talent === 'string') return talent.trim();
            if (!isStructuredObject(talent)) return '';

            const name = normalizeText(pickDefined(talent.天赋名称, talent.name), '');
            if (!name) return '';

            const quality = normalizeText(pickDefined(talent.天赋品质, talent.quality, talent.rarity));
            const description = normalizeText(pickDefined(talent.天赋描述, talent.description, talent.desc));
            const effect = normalizeText(pickDefined(talent.天赋效果, talent.effect));
            const statBonuses = pickDefined(talent.属性加成, talent.statBonuses, talent.stats);

            const details = [];
            if (quality) details.push(quality);

            if (description) details.push(`描述:${shortenToonText(description, 28)}`);
            if (effect) details.push(`效果:${shortenToonText(effect, 28)}`);

            if (statBonuses) {
                let bonusText = '';
                if (typeof statBonuses === 'string') {
                    bonusText = shortenToonText(statBonuses, 24);
                } else if (Array.isArray(statBonuses)) {
                    bonusText = statBonuses.map(v => {
                        if (typeof v === 'string') return v;
                        if (isStructuredObject(v)) {
                            const key = v.key || v.name || v.属性 || '';
                            const value = v.value ?? v.amount ?? '';
                            if (key && value !== '') {
                                const num = Number(value);
                                const signed = Number.isFinite(num) && num > 0 ? `+${value}` : `${value}`;
                                return `${key}${signed}`;
                            }
                            return key || String(value || '');
                        }
                        return String(v ?? '');
                    }).filter(Boolean).join(',');
                } else if (isStructuredObject(statBonuses)) {
                    bonusText = Object.entries(statBonuses)
                        .map(([k, v]) => {
                            const num = Number(v);
                            const signed = Number.isFinite(num) && num > 0 ? `+${v}` : `${v}`;
                            return `${k}${signed}`;
                        })
                        .join(',');
                }

                if (bonusText) details.push(`加成:${bonusText}`);
            }

            return details.length > 0 ? `${name}[${details.join(', ')}]` : name;
        };

        if (talents.length > 0) {
            const talentStrs = talents.map(formatTalent).filter(Boolean);
            if (talentStrs.length > 0) lines.push(`> 天赋: ${talentStrs.join(' | ')}`);
        }
        
        if (Array.isArray(char.buffs) && char.buffs.length > 0) {
            const buffStrs = char.buffs.map(buff => {
                if (typeof buff === 'string') return buff.trim();
                if (!isStructuredObject(buff)) return '';
                const name = normalizeText(pickDefined(buff.name, buff.名称), '');
                if (!name) return '';
                const desc = normalizeText(pickDefined(buff.desc, buff.description, buff.描述));
                return desc ? `${name}(${desc})` : name;
            }).filter(Boolean);

            if (buffStrs.length > 0) lines.push(`> BUFF: ${buffStrs.join(' ')}`);
        }

        return lines;
    } catch (error) {
        console.warn('[VariableSnapshot] Failed to format character block, using fallback:', {
            type,
            npcId: options?.npcId,
            error
        });
        return buildMinimalCharacterFallback(char, type, options);
    }
}
