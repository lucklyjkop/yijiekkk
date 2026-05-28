const DEFAULT_TIMESTAMP_PREFIX = 'we'
const SHORT_WORLD_EVENT_ID_REGEX = /^we_[a-z0-9]{6,12}$/i

export const DEFAULT_WORLD_EVENT_ICON = '⚡'
export const DEFAULT_WORLD_EVENT_STATUS = 'ongoing'
export const DEFAULT_WORLD_EVENT_IMPORTANCE = 'major'
export const DEFAULT_WORLD_EVENT_MAX_COUNT = 60

function cloneData(value) {
  return JSON.parse(JSON.stringify(value))
}

function normalizeText(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  const text = String(value).replace(/\s+/g, ' ').trim()
  return text || fallback
}

function normalizeComparableText(value) {
  return normalizeText(value, '')
    .toLowerCase()
    .replace(/[\s"'`~!！?？,，.。:：;；/\\|｜\-—_·•（）()\[\]【】{}<>]+/g, '')
}

function normalizeInteger(value, fallback = 0) {
  const num = Number(value)
  if (!Number.isFinite(num)) return fallback
  return Math.round(num)
}

function normalizeTimestamp(value, fallback) {
  const num = Number(value)
  if (!Number.isFinite(num) || num <= 0) return fallback
  return Math.floor(num)
}

function shortenText(value, max = 60) {
  const text = normalizeText(value)
  if (!text) return ''
  return text.length > max ? `${text.slice(0, max)}...` : text
}

function hashText(value = '') {
  const source = normalizeText(value, '')
  let hash = 2166136261

  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }

  return Math.abs(hash >>> 0).toString(36)
}

function normalizeWorldEventId(value, seed = '') {
  const raw = normalizeText(value, '')
  if (raw) {
    if (SHORT_WORLD_EVENT_ID_REGEX.test(raw)) return raw.toLowerCase()
    return generateWorldEventId(raw)
  }
  return generateWorldEventId(seed)
}

function normalizeTags(value) {
  if (Array.isArray(value)) {
    return value
      .map(item => normalizeText(
        typeof item === 'object' && item !== null
          ? item.name ?? item.label ?? item.名称 ?? item.标签
          : item
      ))
      .filter(Boolean)
  }

  if (typeof value === 'string') {
    return value
      .split(/[,，、|｜/\r?\n]/)
      .map(item => normalizeText(item))
      .filter(Boolean)
  }

  return []
}

export function generateWorldEventId(seed = '') {
  const normalizedSeed = normalizeText(seed, '')
  if (normalizedSeed) {
    return `${DEFAULT_TIMESTAMP_PREFIX}_${hashText(normalizedSeed).slice(0, 8)}`
  }
  return `${DEFAULT_TIMESTAMP_PREFIX}_${Math.random().toString(36).slice(2, 8)}`
}

export function normalizeWorldEventCoordinates(value) {
  if (Array.isArray(value) && value.length >= 2) {
    const x = Number(value[0])
    const y = Number(value[1])
    if (Number.isFinite(x) && Number.isFinite(y)) {
      return { x: Math.round(x), y: Math.round(y) }
    }
  }

  const source = value && typeof value === 'object' ? value : {}
  const x = Number(
    source.x ??
    source.lng ??
    source.lon ??
    source.longitude ??
    source.X
  )
  const y = Number(
    source.y ??
    source.lat ??
    source.latitude ??
    source.Y
  )

  if (!Number.isFinite(x) || !Number.isFinite(y)) return null

  return {
    x: Math.round(x),
    y: Math.round(y)
  }
}

function buildWorldEventNameKey(event) {
  return normalizeText(event?.name, '').toLowerCase()
}

function buildWorldEventLooseNameKey(event) {
  return normalizeComparableText(event?.name)
}

function buildWorldEventAreaKey(event) {
  return [
    normalizeComparableText(event?.region),
    normalizeComparableText(event?.subRegion),
    normalizeComparableText(event?.detail)
  ].join('|')
}

function buildWorldEventRegionKey(event) {
  return [
    normalizeComparableText(event?.region),
    normalizeComparableText(event?.subRegion)
  ].join('|')
}

function isWorldEventContentSimilar(left, right) {
  const a = normalizeComparableText(left)
  const b = normalizeComparableText(right)
  if (!a || !b) return false
  if (a === b) return true

  const shorter = a.length <= b.length ? a : b
  const longer = shorter === a ? b : a
  if (shorter.length < 8) return false

  if (longer.includes(shorter) || shorter.includes(longer)) return true

  const prefix = shorter.slice(0, Math.min(shorter.length, 18))
  return prefix.length >= 8 && longer.includes(prefix)
}

function buildWorldEventLocationSignature(event) {
  const region = normalizeText(event?.region, '').toLowerCase()
  const subRegion = normalizeText(event?.subRegion, '').toLowerCase()
  const detail = normalizeText(event?.detail, '').toLowerCase()
  const x = Number(event?.coordinates?.x)
  const y = Number(event?.coordinates?.y)
  return `${region}|${subRegion}|${detail}|${Number.isFinite(x) ? x : '?'}|${Number.isFinite(y) ? y : '?'}`
}

function buildWorldEventMergeKey(event) {
  const x = Number(event?.coordinates?.x)
  const y = Number(event?.coordinates?.y)
  return `${normalizeText(event?.name)}@${Number.isFinite(x) ? x : '?'}:${Number.isFinite(y) ? y : '?'}`
}

export function normalizeWorldEvent(value, index = 0) {
  if (!value || typeof value !== 'object') return null

  const coordinates = normalizeWorldEventCoordinates(
    value.coordinates ||
    value.coords ||
    value.position ||
    value.locationCoordinates ||
    value.坐标 ||
    value.坐标点 ||
    {
      x: value.x,
      y: value.y
    }
  )

  const name = normalizeText(
    value.name ||
    value.title ||
    value.eventName ||
    value.label ||
    value.名称 ||
    value.事件名称,
    ''
  )

  const content = normalizeText(
    value.content ||
    value.description ||
    value.eventContent ||
    value.desc ||
    value.内容 ||
    value.事件内容 ||
    value.描述,
    ''
  )

  if (!name || !content || !coordinates) return null

  const now = Date.now()
  const createdAt = normalizeTimestamp(
    value.createdAt ??
    value.created_at ??
    value.创建时间,
    now
  )
  const updatedAt = normalizeTimestamp(
    value.updatedAt ??
    value.updated_at ??
    value.更新时间,
    now
  )

  const iconText = normalizeText(
    value.icon ||
    value.图标,
    DEFAULT_WORLD_EVENT_ICON
  )
  const icon = iconText.length <= 8 ? iconText : DEFAULT_WORLD_EVENT_ICON

  const tags = Array.from(new Set(normalizeTags(
    value.tags ||
    value.tagList ||
    value.labels ||
    value.标签 ||
    value.标签列表
  )))

  return {
    id: normalizeWorldEventId(
      value.id ||
      value.eventId ||
      value.event_id ||
      value.事件ID,
      [
        name,
        normalizeText(value.region || value.mainRegion || value.主疆域, ''),
        normalizeText(value.subRegion || value.sub_region || value.下级区域, ''),
        normalizeText(value.detail || value.locationDetail || value.poi || value.详细地点 || value.地点, ''),
        Number.isFinite(coordinates?.x) ? coordinates.x : '?',
        Number.isFinite(coordinates?.y) ? coordinates.y : '?',
        index
      ].join('|')
    ),
    name,
    content,
    icon,
    region: normalizeText(
      value.region ||
      value.mainRegion ||
      value.主疆域,
      ''
    ),
    subRegion: normalizeText(
      value.subRegion ||
      value.sub_region ||
      value.下级区域,
      ''
    ),
    detail: normalizeText(
      value.detail ||
      value.locationDetail ||
      value.poi ||
      value.详细地点 ||
      value.地点,
      ''
    ),
    coordinates,
    status: normalizeText(
      value.status ||
      value.state ||
      value.状态,
      DEFAULT_WORLD_EVENT_STATUS
    ),
    tags,
    importance: normalizeText(
      value.importance ||
      value.priority ||
      value.重要度,
      DEFAULT_WORLD_EVENT_IMPORTANCE
    ),
    createdAt,
    updatedAt
  }
}

function normalizeWorldEventSource(value) {
  if (Array.isArray(value)) return value
  if (Array.isArray(value?.worldEvents)) return value.worldEvents
  if (Array.isArray(value?.世界大事)) return value.世界大事
  if (value && typeof value === 'object') return [value]
  return []
}

export function normalizeWorldEventList(value, options = {}) {
  const maxEvents = Math.max(1, Math.floor(Number(options.maxEvents) || DEFAULT_WORLD_EVENT_MAX_COUNT))
  const normalized = normalizeWorldEventSource(value)
    .map((item, index) => normalizeWorldEvent(item, index))
    .filter(Boolean)

  const deduped = new Map()
  normalized.forEach((event) => {
    const key = buildWorldEventMergeKey(event)
    deduped.set(key, event)
  })

  return Array.from(deduped.values())
    .sort((left, right) => Number(right.updatedAt || 0) - Number(left.updatedAt || 0))
    .slice(0, maxEvents)
}

function isArrayIndexSegment(value) {
  const raw = String(value ?? '').trim()
  if (raw === '-') return true
  if (!raw) return false
  const index = Math.floor(Number(raw))
  return Number.isInteger(index) && index >= 0 && String(index) === raw
}

function applyNestedDraftOperation(target, pathParts = [], operation = 'replace', value = undefined) {
  if (!target || pathParts.length === 0) return

  const [key, ...rest] = pathParts
  const nextValue = value === undefined ? undefined : cloneData(value)

  if (Array.isArray(target)) {
    const index = key === '-' ? target.length : Math.floor(Number(key))
    if (!Number.isInteger(index) || index < 0) return

    if (rest.length === 0) {
      if (operation === 'add') {
        if (key === '-') {
          target.push(nextValue)
        } else {
          target.splice(index, 0, nextValue)
        }
      } else if (operation === 'replace') {
        if (index < target.length) {
          target[index] = nextValue
        }
      } else if (operation === 'remove') {
        if (index < target.length) {
          target.splice(index, 1)
        }
      }
      return
    }

    if (index >= target.length || target[index] == null || typeof target[index] !== 'object') {
      target[index] = isArrayIndexSegment(rest[0]) ? [] : {}
    }

    applyNestedDraftOperation(target[index], rest, operation, value)
    return
  }

  if (rest.length === 0) {
    if (operation === 'remove') {
      delete target[key]
    } else {
      target[key] = nextValue
    }
    return
  }

  if (target[key] == null || typeof target[key] !== 'object') {
    target[key] = isArrayIndexSegment(rest[0]) ? [] : {}
  }

  applyNestedDraftOperation(target[key], rest, operation, value)
}

export function resolveWorldEventSelectorIndex(events = [], selector = '') {
  const raw = normalizeText(selector, '')
  if (!raw) return -1

  const numericIndex = Math.floor(Number(raw))
  if (Number.isInteger(numericIndex) && numericIndex >= 0 && numericIndex < events.length && String(numericIndex) === raw) {
    return numericIndex
  }

  const lowerRaw = raw.toLowerCase()
  const idSelector = lowerRaw.startsWith('id:') ? raw.slice(3) : raw
  const idIndex = events.findIndex(item => normalizeText(item?.id, '') === idSelector)
  if (idIndex !== -1) return idIndex

  const nameSelector = lowerRaw.startsWith('name:') ? raw.slice(5) : raw
  const nameIndex = events.findIndex(item => normalizeText(item?.name, '') === nameSelector)
  if (nameIndex !== -1) return nameIndex

  const caseInsensitiveIndex = events.findIndex(
    item => normalizeText(item?.name, '').toLowerCase() === nameSelector.toLowerCase()
  )
  if (caseInsensitiveIndex !== -1) return caseInsensitiveIndex

  return -1
}

export function extractWorldEventOperationTarget(path = '') {
  const pathParts = String(path || '').split('/').filter(Boolean)
  const rootKey = String(pathParts[0] || '').toLowerCase()
  const stateKey = String(pathParts[1] || '').toLowerCase()

  if (
    (pathParts[0] === '世界大事' || rootKey === 'worldevents') &&
    pathParts.length >= 2
  ) {
    return {
      selector: pathParts[1],
      remainingPath: pathParts.slice(2)
    }
  }

  if (
    rootKey === 'state' &&
    (pathParts[1] === '世界大事' || stateKey === 'worldevents') &&
    pathParts.length >= 3
  ) {
    return {
      selector: pathParts[2],
      remainingPath: pathParts.slice(3)
    }
  }

  return null
}

export function applyWorldEventPatchOperation(events = [], operation = {}) {
  if (!Array.isArray(events) || !operation || typeof operation !== 'object') return false

  const opType = normalizeText(operation.op, '')
  if (!['add', 'replace', 'remove'].includes(opType)) return false

  const target = extractWorldEventOperationTarget(operation.path)
  if (!target?.selector) return false

  const selector = target.selector
  const remainingPath = target.remainingPath
  const now = Date.now()

  if (selector === '-' && opType === 'add' && remainingPath.length === 0) {
    const normalized = normalizeWorldEvent(operation.value, events.length)
    if (!normalized) return false
    normalized.updatedAt = now
    events.push(normalized)
    return true
  }

  if (selector === '-') return false

  const targetIndex = resolveWorldEventSelectorIndex(events, selector)
  if (targetIndex === -1) {
    if ((opType === 'add' || opType === 'replace') && remainingPath.length === 0) {
      const normalized = normalizeWorldEvent(operation.value, events.length)
      if (!normalized) return false
      normalized.updatedAt = now
      events.push(normalized)
      return true
    }
    return false
  }

  if (remainingPath.length === 0) {
    if (opType === 'remove') {
      events.splice(targetIndex, 1)
      return true
    }

    const currentEvent = events[targetIndex]
    const candidate = (
      operation.value && typeof operation.value === 'object' && !Array.isArray(operation.value)
    )
      ? { ...currentEvent, ...cloneData(operation.value) }
      : operation.value

    const normalized = normalizeWorldEvent(candidate, targetIndex)
    if (!normalized) return false

    normalized.id = currentEvent?.id || normalized.id
    normalized.createdAt = currentEvent?.createdAt || normalized.createdAt
    normalized.updatedAt = now
    events[targetIndex] = normalized
    return true
  }

  const currentEvent = events[targetIndex]
  const draft = cloneData(currentEvent)
  applyNestedDraftOperation(draft, remainingPath, opType, operation.value)

  const normalized = normalizeWorldEvent(draft, targetIndex)
  if (!normalized) return false

  normalized.id = currentEvent?.id || normalized.id
  normalized.createdAt = currentEvent?.createdAt || normalized.createdAt
  normalized.updatedAt = now
  events[targetIndex] = normalized
  return true
}

export function findMatchingWorldEvent(existingEvents = [], incomingEvent = {}) {
  const normalizedExisting = normalizeWorldEventList(existingEvents)
  const incoming = normalizeWorldEvent(incomingEvent)
  if (!incoming) return null

  const incomingId = normalizeText(incoming.id, '')
  if (incomingId) {
    const matchedById = normalizedExisting.find(item => normalizeText(item?.id, '') === incomingId)
    if (matchedById) return matchedById
  }

  const incomingNameKey = buildWorldEventNameKey(incoming)
  if (incomingNameKey) {
    const matchedByName = normalizedExisting.find(item => buildWorldEventNameKey(item) === incomingNameKey)
    if (matchedByName) return matchedByName
  }

  const incomingLooseNameKey = buildWorldEventLooseNameKey(incoming)
  if (incomingLooseNameKey) {
    const matchedByLooseName = normalizedExisting.find(item => buildWorldEventLooseNameKey(item) === incomingLooseNameKey)
    if (matchedByLooseName) return matchedByLooseName
  }

  const incomingLocationSignature = buildWorldEventLocationSignature(incoming)
  if (incomingLocationSignature) {
    const matchedByLocation = normalizedExisting.find(item => buildWorldEventLocationSignature(item) === incomingLocationSignature)
    if (matchedByLocation) return matchedByLocation
  }

  const incomingAreaKey = buildWorldEventAreaKey(incoming)
  if (incomingAreaKey) {
    const matchedByAreaAndContent = normalizedExisting.find(item => (
      buildWorldEventAreaKey(item) === incomingAreaKey &&
      isWorldEventContentSimilar(item?.content, incoming?.content)
    ))
    if (matchedByAreaAndContent) return matchedByAreaAndContent
  }

  const incomingRegionKey = buildWorldEventRegionKey(incoming)
  if (incomingRegionKey && incomingLooseNameKey) {
    const matchedByRegionAndLooseName = normalizedExisting.find(item => (
      buildWorldEventRegionKey(item) === incomingRegionKey &&
      buildWorldEventLooseNameKey(item) === incomingLooseNameKey
    ))
    if (matchedByRegionAndLooseName) return matchedByRegionAndLooseName
  }

  return null
}

export function mergeWorldEventLists(existingEvents = [], incomingEvents = [], options = {}) {
  const maxEvents = Math.max(1, Math.floor(Number(options.maxEvents) || DEFAULT_WORLD_EVENT_MAX_COUNT))
  const preserveUnmentioned = options.preserveUnmentioned !== false
  const normalizedExisting = normalizeWorldEventList(existingEvents, { maxEvents })
  const normalizedIncoming = normalizeWorldEventList(incomingEvents, { maxEvents })

  if (normalizedIncoming.length === 0) {
    return preserveUnmentioned ? normalizedExisting.slice(0, maxEvents) : []
  }

  const mergedMap = new Map()
  const matchedExistingIds = new Set()

  normalizedIncoming.forEach((event) => {
    const previous = findMatchingWorldEvent(normalizedExisting, event)
    const mergedEvent = {
      ...(previous || {}),
      ...event,
      id: previous?.id || event.id,
      createdAt: previous?.createdAt || event.createdAt,
      updatedAt: Date.now()
    }
    mergedMap.set(buildWorldEventMergeKey(mergedEvent), mergedEvent)
    if (previous?.id) {
      matchedExistingIds.add(previous.id)
    }
  })

  if (preserveUnmentioned) {
    normalizedExisting.forEach((event) => {
      if (event?.id && matchedExistingIds.has(event.id)) return
      const mergeKey = buildWorldEventMergeKey(event)
      if (!mergedMap.has(mergeKey)) {
        mergedMap.set(mergeKey, event)
      }
    })
  }

  return Array.from(mergedMap.values())
    .sort((left, right) => Number(right.updatedAt || 0) - Number(left.updatedAt || 0))
    .slice(0, maxEvents)
}

export function upsertWorldEventList(existingEvents = [], event, options = {}) {
  return mergeWorldEventLists(existingEvents, [event], options)
}

export function deleteWorldEventById(existingEvents = [], targetId = '') {
  const normalizedId = normalizeText(targetId, '')
  if (!normalizedId) return normalizeWorldEventList(existingEvents)

  return normalizeWorldEventList(existingEvents).filter(
    item => normalizeText(item?.id, '') !== normalizedId
  )
}

export function formatWorldEventLocationText(event = {}) {
  const areaText = [event.region, event.subRegion, event.detail].filter(Boolean).join(' / ') || '未知区域'
  const x = Number(event?.coordinates?.x)
  const y = Number(event?.coordinates?.y)
  const coordText = Number.isFinite(x) && Number.isFinite(y)
    ? `(${x}, ${y})`
    : '(未知坐标)'
  return `${areaText} ${coordText}`.trim()
}

export function formatWorldEventsSummary(events = [], options = {}) {
  const {
    emptyText = '无',
    maxItems = 12,
    maxContentLength = 40
  } = options

  const normalized = normalizeWorldEventList(events).slice(0, maxItems)
  if (normalized.length === 0) return emptyText

  return normalized.map((event, index) => {
    const content = shortenText(event.content, maxContentLength)
    const locationText = [event.region, event.subRegion, event.detail].filter(Boolean).join('/')
    const metaParts = []
    if (locationText) metaParts.push(locationText)
    if (event.tags?.length) metaParts.push(`标签:${event.tags.join('/')}`)
    const metaText = metaParts.length > 0 ? ` | ${metaParts.join(' | ')}` : ''
    return `${index + 1}. ${event.icon} ${event.name}${metaText}${content ? ` | ${content}` : ''}`
  }).join('\n')
}

export function formatWorldEventsForPrompt(events = [], options = {}) {
  const {
    emptyText = '当前暂无已记录的世界事件。',
    maxItems = DEFAULT_WORLD_EVENT_MAX_COUNT,
    includeId = false
  } = options

  const normalized = normalizeWorldEventList(events, { maxEvents: maxItems })
  if (normalized.length === 0) return emptyText

  return normalized.map((event, index) => {
    const coordText = Number.isFinite(event?.coordinates?.x) && Number.isFinite(event?.coordinates?.y)
      ? `(${event.coordinates.x}, ${event.coordinates.y})`
      : '(未知坐标)'
    const areaText = [event.region, event.subRegion, event.detail].filter(Boolean).join(' / ') || '未知区域'
    const tagText = event.tags.length > 0 ? event.tags.join(' / ') : '无'
    const lines = [
      `- [${index}] ${event.icon || DEFAULT_WORLD_EVENT_ICON} ${event.name}`,
      `  内容: ${event.content}`,
      `  区域: ${areaText}`,
      `  坐标: ${coordText}`,
      `  状态: ${event.status || DEFAULT_WORLD_EVENT_STATUS}`,
      `  标签: ${tagText}`,
      `  重要度: ${event.importance || DEFAULT_WORLD_EVENT_IMPORTANCE}`
    ]
    if (includeId && event.id) {
      lines.splice(1, 0, `  内部标识: ${event.id}`)
    }
    return lines.join('\n')
  }).join('\n')
}

export function cloneWorldEvents(events = []) {
  return cloneData(normalizeWorldEventList(events))
}