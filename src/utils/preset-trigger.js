export const PRESET_TRIGGER_MODE_BLUE = 'blue'
export const PRESET_TRIGGER_MODE_GREEN = 'green'

function normalizeText(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  const text = String(value).trim()
  return text || fallback
}

export function normalizePresetTriggerMode(value, fallback = PRESET_TRIGGER_MODE_BLUE) {
  const text = normalizeText(value, '').toLowerCase()

  if (
    text === PRESET_TRIGGER_MODE_GREEN ||
    text === 'keyword' ||
    text === 'keywords' ||
    text === '关键词' ||
    text === '绿灯'
  ) {
    return PRESET_TRIGGER_MODE_GREEN
  }

  if (
    text === PRESET_TRIGGER_MODE_BLUE ||
    text === 'always' ||
    text === 'persistent' ||
    text === '常驻' ||
    text === '蓝灯'
  ) {
    return PRESET_TRIGGER_MODE_BLUE
  }

  return fallback
}

export function normalizePresetKeywords(value) {
  if (Array.isArray(value)) {
    return value
      .map(item => normalizeText(item, ''))
      .filter(Boolean)
  }

  if (typeof value === 'string') {
    return value
      .split(/\r?\n|[,，|｜]/)
      .map(item => item.trim())
      .filter(Boolean)
  }

  return []
}

export function isPresetEntryEnabled(entry = {}) {
  if (!entry || typeof entry !== 'object') return true
  if (entry.enabled !== undefined) return entry.enabled !== false
  if (entry.active !== undefined) return entry.active !== false
  return true
}

export function normalizePresetEntryTriggerFields(entry = {}) {
  return {
    triggerMode: normalizePresetTriggerMode(entry?.triggerMode),
    keywords: normalizePresetKeywords(entry?.keywords)
  }
}

export function normalizePresetEntryForImport(entry = {}, options = {}) {
  const {
    id,
    fallbackName = '导入条目',
    contentKey = 'content'
  } = options

  const normalizedTriggerFields = normalizePresetEntryTriggerFields(entry)
  const nextEntry = {
    ...entry,
    ...(id ? { id } : {}),
    name: normalizeText(entry?.name, fallbackName),
    [contentKey]: normalizeText(entry?.[contentKey], ''),
    enabled: isPresetEntryEnabled(entry),
    ...normalizedTriggerFields
  }

  if (nextEntry.active !== undefined) {
    delete nextEntry.active
  }

  return nextEntry
}

export function formatPresetKeywordsForTextarea(value) {
  return normalizePresetKeywords(value).join('\n')
}

export function matchesPresetKeywords(keywords, sourceText = '') {
  const normalizedKeywords = normalizePresetKeywords(keywords)
  if (normalizedKeywords.length === 0) return false

  const haystack = String(sourceText ?? '').toLowerCase()
  if (!haystack.trim()) return false

  return normalizedKeywords.some(keyword => haystack.includes(String(keyword).toLowerCase()))
}

export function shouldTriggerPresetEntry(entry = {}, sourceText = '') {
  if (!isPresetEntryEnabled(entry)) return false

  const triggerMode = normalizePresetTriggerMode(entry?.triggerMode)
  if (triggerMode === PRESET_TRIGGER_MODE_BLUE) {
    return true
  }

  return matchesPresetKeywords(entry?.keywords, sourceText)
}

export function filterTriggeredPresetEntries(entries = [], sourceText = '') {
  return (Array.isArray(entries) ? entries : [])
    .filter(entry => shouldTriggerPresetEntry(entry, sourceText))
    .map(entry => ({
      ...entry,
      enabled: isPresetEntryEnabled(entry),
      ...normalizePresetEntryTriggerFields(entry)
    }))
}