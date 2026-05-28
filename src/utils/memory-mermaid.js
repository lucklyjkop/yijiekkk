const TAB_LABELS = {
  scene: '场景',
  threads: '线程',
  states: '状态',
  relations: '关系',
  relationNetwork: '关系网',
  events: '事件',
  entities: '实体',
  archives: '归档',
  vector: '向量',
  summary: '摘要',
  mutations: '变更',
  checkpoints: '检查点',
  logs: '日志'
}

const TAB_LIMITS = {
  threads: 10,
  states: 14,
  relations: 12,
  relationNetwork: 12,
  events: 10,
  entities: 10,
  archives: 8,
  vector: 10,
  summary: 8,
  mutations: 14,
  checkpoints: 14,
  logs: 7
}

const CLASS_TYPE_LABELS = {
  center: '总览',
  scene: '场景',
  thread: '线程',
  state: '状态',
  relation: '关系',
  event: '事件',
  entity: '实体',
  archive: '归档',
  vector: '向量',
  summary: '摘要',
  mutation: '变更',
  checkpoint: '检查点',
  log: '日志',
  accent: '筛选',
  muted: '补充信息'
}

function normalizeText(value) {
  if (Array.isArray(value)) {
    return value
      .map(item => normalizeText(item))
      .filter(Boolean)
      .join('、')
  }
  if (value == null) return ''
  return String(value).replace(/\s+/g, ' ').trim()
}

function truncateText(value, maxLength = 36) {
  const text = normalizeText(value)
  if (!text) return ''
  if (!Number.isFinite(Number(maxLength)) || maxLength <= 0 || text.length <= maxLength) return text
  return `${text.slice(0, Math.max(1, Math.floor(maxLength)))}…`
}

function sanitizeMermaidText(value, maxLength = 36) {
  return truncateText(value, maxLength)
    .replace(/"/g, '＂')
    .replace(/'/g, '＇')
    .replace(/\[/g, '［')
    .replace(/\]/g, '］')
    .replace(/\(/g, '（')
    .replace(/\)/g, '）')
    .replace(/\{/g, '｛')
    .replace(/\}/g, '｝')
    .replace(/</g, '‹')
    .replace(/>/g, '›')
    .replace(/\|/g, '｜')
    .replace(/`/g, '｀')
    .replace(/;/g, '；')
}

function formatShortDateTime(value) {
  const timestamp = Number(value)
  if (!Number.isFinite(timestamp) || timestamp <= 0) return '—'
  const date = new Date(timestamp)
  const pad = (num) => String(num).padStart(2, '0')
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function formatRange(start, end) {
  const safeStart = Number.isFinite(Number(start)) ? Math.floor(Number(start)) + 1 : null
  const safeEnd = Number.isFinite(Number(end)) ? Math.floor(Number(end)) + 1 : safeStart
  if (safeStart == null && safeEnd == null) return '—'
  if (safeStart === safeEnd) return String(safeStart ?? safeEnd)
  return `${safeStart ?? '?'}-${safeEnd ?? '?'}`
}

function takeItems(source = [], limit = 6) {
  const items = Array.isArray(source) ? source.filter(Boolean) : []
  const safeLimit = Math.max(0, Math.floor(Number(limit) || 0))
  return {
    items: safeLimit > 0 ? items.slice(0, safeLimit) : [],
    remaining: Math.max(0, items.length - safeLimit),
    total: items.length
  }
}

function createIdFactory() {
  let counter = 0
  return (prefix = 'node') => {
    const safePrefix = String(prefix || 'node')
      .replace(/[^a-zA-Z0-9_]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '') || 'node'
    const id = `${safePrefix}_${counter}`
    counter += 1
    return id
  }
}

function createDetailFields(entries = []) {
  if (!Array.isArray(entries)) return []
  return entries
    .map((entry) => {
      if (!Array.isArray(entry) || entry.length < 2) return null
      const [label, value] = entry
      const safeLabel = normalizeText(label)
      const safeValue = normalizeText(value)
      if (!safeLabel || !safeValue) return null
      return { label: safeLabel, value: safeValue }
    })
    .filter(Boolean)
}

function createNodeDetail({
  title = '',
  typeLabel = '',
  summary = '',
  fields = [],
  rawLabel = '',
  className = ''
} = {}) {
  const safeFields = Array.isArray(fields)
    ? fields
      .map((field) => {
        if (!field || typeof field !== 'object') return null
        const label = normalizeText(field.label)
        const value = normalizeText(field.value)
        if (!label || !value) return null
        return { label, value }
      })
      .filter(Boolean)
    : []

  const safeRawLabel = normalizeText(rawLabel)
  const safeSummary = normalizeText(summary)
  const fallbackTypeLabel = CLASS_TYPE_LABELS[className] || '节点'
  const fallbackTitle = safeFields[0]?.label || safeRawLabel || '节点详情'
  const fallbackSummary = safeFields[0]?.value || safeRawLabel || '暂无详细内容'

  return {
    title: normalizeText(title) || fallbackTitle,
    typeLabel: normalizeText(typeLabel) || fallbackTypeLabel,
    summary: safeSummary || fallbackSummary,
    fields: safeFields,
    rawLabel: safeRawLabel
  }
}

function createFallbackNodeDetail(label, className = 'muted', detail = null) {
  const safeLabel = normalizeText(label) || '—'
  const parts = safeLabel.split('｜')
  const head = normalizeText(parts.shift()) || safeLabel
  const body = normalizeText(parts.join('｜'))
  const fallbackFields = body
    ? [{ label: head, value: body }]
    : [{ label: '内容', value: safeLabel }]

  if (detail && typeof detail === 'object') {
    return createNodeDetail({
      ...detail,
      fields: Array.isArray(detail.fields) && detail.fields.length > 0 ? detail.fields : fallbackFields,
      rawLabel: detail.rawLabel || safeLabel,
      className
    })
  }

  return createNodeDetail({
    title: head,
    typeLabel: CLASS_TYPE_LABELS[className] || '节点',
    summary: body || safeLabel,
    fields: fallbackFields,
    rawLabel: safeLabel,
    className
  })
}

function buildInfoNodeDetail(nodeTitle, value, className = 'muted') {
  const content = normalizeText(value)
  return createNodeDetail({
    title: normalizeText(nodeTitle) || '字段详情',
    typeLabel: CLASS_TYPE_LABELS[className] || '补充信息',
    summary: content || '暂无内容',
    fields: createDetailFields([
      ['字段', nodeTitle],
      ['内容', content]
    ]),
    rawLabel: `${normalizeText(nodeTitle)}｜${content}`,
    className
  })
}

function buildCollectionNodeDetail(title, item, className = 'muted') {
  const content = normalizeText(item)
  return createNodeDetail({
    title: normalizeText(title) || '条目详情',
    typeLabel: CLASS_TYPE_LABELS[className] || '条目',
    summary: content || '暂无内容',
    fields: createDetailFields([
      ['分类', title],
      ['内容', content]
    ]),
    rawLabel: `${normalizeText(title)}｜${content}`,
    className
  })
}

function buildTruncatedNodeDetail(title, remaining) {
  return createNodeDetail({
    title: normalizeText(title) || '截断提示',
    typeLabel: '截断提示',
    summary: `当前图谱仍有 ${remaining} 项未展开，可通过搜索或后续扩展继续查看。`,
    fields: createDetailFields([
      ['分类', title],
      ['未展开数量', remaining]
    ])
  })
}

function createGraphBuilder(direction = 'LR') {
  const lines = [
    `flowchart ${direction}`,
    'classDef center fill:#27190f,stroke:#d4a853,stroke-width:2px,color:#fff4d1;',
    'classDef scene fill:#1b2740,stroke:#8cc6ff,stroke-width:1.6px,color:#eef7ff;',
    'classDef thread fill:#2a2038,stroke:#c6a8ff,stroke-width:1.5px,color:#f1e9ff;',
    'classDef state fill:#133128,stroke:#7be0c0,stroke-width:1.5px,color:#e7fff8;',
    'classDef relation fill:#3a2417,stroke:#ffb36d,stroke-width:1.5px,color:#fff0df;',
    'classDef event fill:#341a25,stroke:#ff95b2,stroke-width:1.5px,color:#ffe8f1;',
    'classDef entity fill:#1d2540,stroke:#8ab8ff,stroke-width:1.5px,color:#edf4ff;',
    'classDef archive fill:#262833,stroke:#9ca7d8,stroke-width:1.5px,color:#edf0ff;',
    'classDef vector fill:#143243,stroke:#63d3e4,stroke-width:1.5px,color:#e9fcff;',
    'classDef summary fill:#2f2535,stroke:#f4d06f,stroke-width:1.5px,color:#fff7dc;',
    'classDef mutation fill:#302614,stroke:#ffd166,stroke-width:1.5px,color:#fff7db;',
    'classDef checkpoint fill:#172d37,stroke:#8ac6ff,stroke-width:1.5px,color:#ebf9ff;',
    'classDef log fill:#1d2b30,stroke:#7be0c0,stroke-width:1.5px,color:#ecfffb;',
    'classDef accent fill:#332816,stroke:#d4a853,stroke-width:1.4px,color:#fff0c8;',
    'classDef muted fill:#151925,stroke:#596273,stroke-width:1.1px,color:#d2dae8,stroke-dasharray:5 3;'
  ]
  const classLines = []
  const nodeDetails = {}

  function addNode(id, label, className = 'muted', shape = 'rect', detail = null) {
    const safeLabel = sanitizeMermaidText(label, 72) || '—'
    if (shape === 'round') {
      lines.push(`${id}("${safeLabel}")`)
    } else if (shape === 'stadium') {
      lines.push(`${id}(["${safeLabel}"])`)
    } else {
      lines.push(`${id}["${safeLabel}"]`)
    }
    if (className) {
      classLines.push(`class ${id} ${className};`)
    }
    nodeDetails[id] = createFallbackNodeDetail(label, className, detail)
    return id
  }

  function addEdge(from, to, label = '', dotted = false) {
    if (!from || !to) return
    const safeLabel = sanitizeMermaidText(label, 56)
    if (dotted) {
      lines.push(safeLabel ? `${from} -. "${safeLabel}" .-> ${to}` : `${from} -.-> ${to}`)
      return
    }
    lines.push(safeLabel ? `${from} -- "${safeLabel}" --> ${to}` : `${from} --> ${to}`)
  }

  function getNodeDetail(id) {
    return id ? (nodeDetails[id] || null) : null
  }

  function getResult() {
    return {
      definition: [...lines, ...classLines].join('\n'),
      nodeDetails
    }
  }

  return {
    addNode,
    addEdge,
    getNodeDetail,
    getResult
  }
}

function addInfoNode(graph, makeId, parentId, nodeTitle, value, className = 'muted', edgeLabel = '', maxLength = 40) {
  const text = sanitizeMermaidText(value, maxLength)
  if (!text) return null
  const nodeId = makeId(nodeTitle)
  const parentDetail = typeof graph.getNodeDetail === 'function' ? graph.getNodeDetail(parentId) : null
  graph.addNode(
    nodeId,
    `${sanitizeMermaidText(nodeTitle, 18)}｜${text}`,
    className,
    'rect',
    parentDetail || buildInfoNodeDetail(nodeTitle, value, className)
  )
  graph.addEdge(parentId, nodeId, edgeLabel || nodeTitle, className === 'muted')
  return nodeId
}

function addCollectionNodes(graph, makeId, parentId, items, {
  title = '条目',
  className = 'muted',
  edgeLabel = '',
  maxItems = 4,
  maxLength = 28
} = {}) {
  const { items: safeItems, remaining } = takeItems(items, maxItems)
  const parentDetail = typeof graph.getNodeDetail === 'function' ? graph.getNodeDetail(parentId) : null

  safeItems.forEach((item) => {
    const nodeId = makeId(title)
    graph.addNode(
      nodeId,
      `${sanitizeMermaidText(title, 18)}｜${sanitizeMermaidText(item, maxLength)}`,
      className,
      'rect',
      parentDetail || buildCollectionNodeDetail(title, item, className)
    )
    graph.addEdge(parentId, nodeId, edgeLabel || title, className === 'muted')
  })

  if (remaining > 0) {
    const moreId = makeId(`${title}_more`)
    graph.addNode(
      moreId,
      `${sanitizeMermaidText(title, 18)}｜还有 ${remaining} 项`,
      'muted',
      'rect',
      parentDetail || buildTruncatedNodeDetail(title, remaining)
    )
    graph.addEdge(parentId, moreId, '截断', true)
  }
}

function attachQueryNode(graph, makeId, rootId, query) {
  const text = sanitizeMermaidText(query, 24)
  if (!text) return
  const queryId = makeId('query')
  graph.addNode(
    queryId,
    `过滤条件｜${text}`,
    'accent',
    'rect',
    createNodeDetail({
      title: '当前筛选条件',
      typeLabel: '筛选',
      summary: normalizeText(query),
      fields: createDetailFields([
        ['筛选内容', query]
      ])
    })
  )
  graph.addEdge(queryId, rootId, '筛选')
}

function buildEmptyGraph(tabKey, query = '') {
  const graph = createGraphBuilder('LR')
  const makeId = createIdFactory()
  const tabLabel = TAB_LABELS[tabKey] || '图谱'
  const emptySummary = query
    ? `未找到与 ${sanitizeMermaidText(query, 24)} 匹配的数据`
    : `当前暂无${tabLabel}数据`

  const rootId = graph.addNode(
    makeId('root'),
    `${tabLabel}视图`,
    'center',
    'round',
    createNodeDetail({
      title: `${tabLabel}记忆图谱`,
      typeLabel: '空状态',
      summary: emptySummary,
      fields: createDetailFields([
        ['当前标签', tabLabel],
        ['筛选条件', query || '未设置']
      ])
    })
  )

  const emptyId = graph.addNode(
    makeId('empty'),
    emptySummary,
    'muted',
    'rect',
    createNodeDetail({
      title: '空状态',
      typeLabel: tabLabel,
      summary: emptySummary,
      fields: createDetailFields([
        ['当前标签', tabLabel],
        ['筛选条件', query || '未设置']
      ])
    })
  )

  graph.addEdge(rootId, emptyId, '空状态', true)
  attachQueryNode(graph, makeId, rootId, query)
  return graph.getResult()
}

function buildSceneGraph(sceneAnchor, query = '') {
  if (!sceneAnchor || typeof sceneAnchor !== 'object') return buildEmptyGraph('scene', query)
  const graph = createGraphBuilder('LR')
  const makeId = createIdFactory()

  const rootId = graph.addNode(
    makeId('scene_root'),
    '当前场景锚点',
    'center',
    'round',
    createNodeDetail({
      title: '场景记忆图谱',
      typeLabel: '总览',
      summary: '展示当前运行态的场景锚点、目标、风险与在场实体。',
      fields: createDetailFields([
        ['地点', sceneAnchor.locationLabel || '未记录'],
        ['时间', sceneAnchor.timeLabel || '未记录'],
        ['在场实体', normalizeText(sceneAnchor.presentEntities) || '未记录'],
        ['筛选条件', query || '未设置']
      ])
    })
  )

  const anchorId = graph.addNode(
    makeId('scene_anchor'),
    `场景｜${sanitizeMermaidText(sceneAnchor.locationLabel || sceneAnchor.timeLabel || '当前锚点', 48)}`,
    'scene',
    'rect',
    createNodeDetail({
      title: normalizeText(sceneAnchor.locationLabel || sceneAnchor.timeLabel || '当前场景锚点'),
      typeLabel: '场景锚点',
      summary: normalizeText(
        sceneAnchor.recentChange
        || sceneAnchor.conversationFocus
        || sceneAnchor.immediateGoal
        || sceneAnchor.immediateRisk
        || '当前场景上下文'
      ),
      fields: createDetailFields([
        ['时间', sceneAnchor.timeLabel || '未记录'],
        ['地点', sceneAnchor.locationLabel || '未记录'],
        ['当前目标', sceneAnchor.immediateGoal || '未记录'],
        ['当前风险', sceneAnchor.immediateRisk || '未记录'],
        ['对话焦点', sceneAnchor.conversationFocus || '未记录'],
        ['最近变化', sceneAnchor.recentChange || '未记录'],
        ['在场实体', normalizeText(sceneAnchor.presentEntities) || '未记录']
      ])
    })
  )

  graph.addEdge(rootId, anchorId, '锚定')
  addInfoNode(graph, makeId, anchorId, '时间', sceneAnchor.timeLabel, 'scene')
  addInfoNode(graph, makeId, anchorId, '地点', sceneAnchor.locationLabel, 'scene')
  addInfoNode(graph, makeId, anchorId, '目标', sceneAnchor.immediateGoal, 'thread')
  addInfoNode(graph, makeId, anchorId, '风险', sceneAnchor.immediateRisk, 'relation')
  addInfoNode(graph, makeId, anchorId, '对话焦点', sceneAnchor.conversationFocus, 'summary')
  addInfoNode(graph, makeId, anchorId, '最近变化', sceneAnchor.recentChange, 'event')
  addCollectionNodes(graph, makeId, anchorId, sceneAnchor.presentEntities, {
    title: '在场实体',
    className: 'entity',
    edgeLabel: '在场',
    maxItems: 8,
    maxLength: 26
  })
  attachQueryNode(graph, makeId, rootId, query)
  return graph.getResult()
}

function buildThreadsGraph(threads, query = '') {
  const { items, remaining, total } = takeItems(threads, TAB_LIMITS.threads)
  if (total === 0) return buildEmptyGraph('threads', query)

  const graph = createGraphBuilder('LR')
  const makeId = createIdFactory()
  const rootId = graph.addNode(
    makeId('threads_root'),
    '活跃线程图谱',
    'center',
    'round',
    createNodeDetail({
      title: '活跃线程图谱',
      typeLabel: '总览',
      summary: `当前展示 ${items.length} 条线程，合计命中 ${total} 条。`,
      fields: createDetailFields([
        ['展示条数', items.length],
        ['总条数', total],
        ['未展开条数', remaining],
        ['筛选条件', query || '未设置']
      ])
    })
  )

  items.forEach((thread, index) => {
    const threadId = makeId('thread')
    const title = thread?.title || thread?.id || `线程${index + 1}`
    const status = thread?.status || 'unknown'
    const priority = Number.isFinite(Number(thread?.priority)) ? `P${Number(thread.priority)}` : 'P?'
    graph.addNode(
      threadId,
      `${sanitizeMermaidText(title, 30)}｜${status} ${priority}`,
      'thread',
      'rect',
      createNodeDetail({
        title,
        typeLabel: '活跃线程',
        summary: normalizeText(thread?.summary || thread?.goal || thread?.blockingReason || `${status} ${priority}`),
        fields: createDetailFields([
          ['状态', status],
          ['优先级', priority],
          ['摘要', thread?.summary || thread?.goal || '未记录'],
          ['阻塞原因', thread?.blockingReason || '未记录'],
          ['截止时间', thread?.deadline || '未记录'],
          ['来源区间', `#${formatRange(thread?.sourceStartIndex, thread?.sourceEndIndex)}`],
          ['关联实体', normalizeText(thread?.relatedEntities) || '未记录'],
          ['关联地点', normalizeText(thread?.relatedLocations) || '未记录']
        ])
      })
    )
    graph.addEdge(rootId, threadId, `#${index + 1}`)
    addInfoNode(graph, makeId, threadId, '摘要', thread?.summary || thread?.goal, 'summary', '概览', 46)
    addInfoNode(graph, makeId, threadId, '阻塞', thread?.blockingReason, 'relation', '阻塞', 34)
    addInfoNode(graph, makeId, threadId, '截止', thread?.deadline, 'accent', '截止', 24)
    addInfoNode(
      graph,
      makeId,
      threadId,
      '来源',
      `#${formatRange(thread?.sourceStartIndex, thread?.sourceEndIndex)}`,
      'muted',
      '来源',
      28
    )
    addCollectionNodes(graph, makeId, threadId, thread?.relatedEntities, {
      title: '关联实体',
      className: 'entity',
      edgeLabel: '关联',
      maxItems: 4
    })
    addCollectionNodes(graph, makeId, threadId, thread?.relatedLocations, {
      title: '关联地点',
      className: 'scene',
      edgeLabel: '地点',
      maxItems: 3
    })
  })

  if (remaining > 0) {
    const moreId = graph.addNode(
      makeId('threads_more'),
      `线程截断｜另有 ${remaining} 条未展开`,
      'muted',
      'rect',
      buildTruncatedNodeDetail('线程', remaining)
    )
    graph.addEdge(rootId, moreId, '截断', true)
  }

  attachQueryNode(graph, makeId, rootId, query)
  return graph.getResult()
}

function buildStatesGraph(states, query = '') {
  const { items, remaining, total } = takeItems(states, TAB_LIMITS.states)
  if (total === 0) return buildEmptyGraph('states', query)

  const graph = createGraphBuilder('LR')
  const makeId = createIdFactory()
  const rootId = graph.addNode(
    makeId('states_root'),
    '状态槽图谱',
    'center',
    'round',
    createNodeDetail({
      title: '状态槽图谱',
      typeLabel: '总览',
      summary: `当前展示 ${items.length} 个状态槽，合计命中 ${total} 个。`,
      fields: createDetailFields([
        ['展示条数', items.length],
        ['总条数', total],
        ['未展开条数', remaining],
        ['筛选条件', query || '未设置']
      ])
    })
  )

  const scopeMap = new Map()

  items.forEach((slot, index) => {
    const scopeKey = `${slot?.scopeType || 'unknown'}:${slot?.scopeId || 'unknown'}`
    let scopeId = scopeMap.get(scopeKey)
    if (!scopeId) {
      scopeId = makeId('scope')
      graph.addNode(
        scopeId,
        `作用域｜${sanitizeMermaidText(`${slot?.scopeType || 'unknown'} / ${slot?.scopeId || 'unknown'}`, 44)}`,
        'scene',
        'rect',
        createNodeDetail({
          title: normalizeText(slot?.scopeId || slot?.scopeType || '作用域'),
          typeLabel: '作用域',
          summary: `${normalizeText(slot?.scopeType || 'unknown')} / ${normalizeText(slot?.scopeId || 'unknown')}`,
          fields: createDetailFields([
            ['作用域类型', slot?.scopeType || 'unknown'],
            ['作用域标识', slot?.scopeId || 'unknown']
          ])
        })
      )
      graph.addEdge(rootId, scopeId, '作用域')
      scopeMap.set(scopeKey, scopeId)
    }

    const slotId = makeId('slot')
    graph.addNode(
      slotId,
      `${sanitizeMermaidText(slot?.slotType || `状态${index + 1}`, 24)}｜${sanitizeMermaidText(slot?.status || 'active', 16)}`,
      'state',
      'rect',
      createNodeDetail({
        title: normalizeText(slot?.slotType || `状态槽${index + 1}`),
        typeLabel: '状态槽',
        summary: normalizeText(slot?.value || slot?.summary || slot?.status || 'active'),
        fields: createDetailFields([
          ['状态类型', slot?.slotType || `状态${index + 1}`],
          ['状态值', slot?.value || slot?.summary || '未记录'],
          ['状态标记', slot?.status || 'active'],
          ['作用域', `${slot?.scopeType || 'unknown'} / ${slot?.scopeId || 'unknown'}`],
          ['来源区间', `#${formatRange(slot?.sourceStartIndex, slot?.sourceEndIndex)}`],
          ['更新时间', formatShortDateTime(slot?.updatedAt)]
        ])
      })
    )
    graph.addEdge(scopeId, slotId, '状态槽')
    addInfoNode(graph, makeId, slotId, '值', slot?.value || slot?.summary, 'summary', '当前值', 44)
    addInfoNode(graph, makeId, slotId, '来源', `#${formatRange(slot?.sourceStartIndex, slot?.sourceEndIndex)}`, 'muted', '来源', 24)
    addInfoNode(graph, makeId, slotId, '更新', formatShortDateTime(slot?.updatedAt), 'muted', '更新时间', 24)
  })

  if (remaining > 0) {
    const moreId = graph.addNode(
      makeId('states_more'),
      `状态截断｜另有 ${remaining} 项未展开`,
      'muted',
      'rect',
      buildTruncatedNodeDetail('状态', remaining)
    )
    graph.addEdge(rootId, moreId, '截断', true)
  }

  attachQueryNode(graph, makeId, rootId, query)
  return graph.getResult()
}

function buildRelationsGraph(relations, query = '') {
  const { items, remaining, total } = takeItems(relations, TAB_LIMITS.relations)
  if (total === 0) return buildEmptyGraph('relations', query)

  const graph = createGraphBuilder('LR')
  const makeId = createIdFactory()
  const rootId = graph.addNode(
    makeId('relations_root'),
    '关系边图谱',
    'center',
    'round',
    createNodeDetail({
      title: '关系边图谱',
      typeLabel: '总览',
      summary: `当前展示 ${items.length} 条关系边，合计命中 ${total} 条。`,
      fields: createDetailFields([
        ['展示条数', items.length],
        ['总条数', total],
        ['未展开条数', remaining],
        ['筛选条件', query || '未设置']
      ])
    })
  )

  const entityMap = new Map()

  const ensureEntityNode = (entityName) => {
    const rawName = normalizeText(entityName || '未知实体') || '未知实体'
    const key = sanitizeMermaidText(rawName, 28)
    if (entityMap.has(key)) return entityMap.get(key)
    const nodeId = makeId('entity')
    graph.addNode(
      nodeId,
      `实体｜${key}`,
      'entity',
      'rect',
      createNodeDetail({
        title: rawName,
        typeLabel: '实体节点',
        summary: rawName,
        fields: createDetailFields([
          ['实体名称', rawName]
        ])
      })
    )
    graph.addEdge(rootId, nodeId, '实体')
    entityMap.set(key, nodeId)
    return nodeId
  }

  items.forEach((relation, index) => {
    const sourceId = ensureEntityNode(relation?.sourceEntityId)
    const targetId = ensureEntityNode(relation?.targetEntityId)
    const relationId = makeId('relation')
    graph.addNode(
      relationId,
      `${sanitizeMermaidText(relation?.relationType || '关系', 22)}｜${sanitizeMermaidText(relation?.status || 'active', 16)}`,
      'relation',
      'rect',
      createNodeDetail({
        title: normalizeText(relation?.relationType || `关系边${index + 1}`),
        typeLabel: '关系边',
        summary: normalizeText(relation?.summary || relation?.stance || relation?.status || 'active'),
        fields: createDetailFields([
          ['源实体', relation?.sourceEntityId || '未知实体'],
          ['目标实体', relation?.targetEntityId || '未知实体'],
          ['关系类型', relation?.relationType || '关系'],
          ['状态', relation?.status || 'active'],
          ['摘要', relation?.summary || relation?.stance || '未记录'],
          ['强度', relation?.strength ?? '—'],
          ['来源区间', `#${formatRange(relation?.sourceStartIndex, relation?.sourceEndIndex)}`]
        ])
      })
    )
    graph.addEdge(sourceId, relationId, '发出')
    graph.addEdge(relationId, targetId, '指向')
    addInfoNode(graph, makeId, relationId, '摘要', relation?.summary || relation?.stance, 'summary', '说明', 42)
    addInfoNode(graph, makeId, relationId, '强度', relation?.strength ?? '—', 'accent', '强度', 18)
    addInfoNode(graph, makeId, relationId, '来源', `#${formatRange(relation?.sourceStartIndex, relation?.sourceEndIndex)}`, 'muted', '来源', 24)
  })

  if (remaining > 0) {
    const moreId = graph.addNode(
      makeId('relations_more'),
      `关系截断｜另有 ${remaining} 条未展开`,
      'muted',
      'rect',
      buildTruncatedNodeDetail('关系', remaining)
    )
    graph.addEdge(rootId, moreId, '截断', true)
  }

  attachQueryNode(graph, makeId, rootId, query)
  return graph.getResult()
}

function buildRelationNetworkGraph(relationNetwork, query = '') {
  const { items, remaining, total } = takeItems(relationNetwork, TAB_LIMITS.relationNetwork)
  if (total === 0) return buildEmptyGraph('relationNetwork', query)

  const graph = createGraphBuilder('TB')
  const makeId = createIdFactory()
  const entityMap = new Map()
  const entityRelationMap = new Map()

  const pushEntityRelation = (entityName, relation, counterpartName) => {
    const name = normalizeText(entityName || '未知人物') || '未知人物'
    const counterpart = normalizeText(counterpartName || '未知人物') || '未知人物'
    if (!entityRelationMap.has(name)) entityRelationMap.set(name, [])
    entityRelationMap.get(name).push({
      counterpart,
      relationType: normalizeText(relation?.relationType || '关系') || '关系',
      summary: normalizeText(relation?.summary || '') || '未记录',
      strength: relation?.strength ?? '—',
      status: normalizeText(relation?.status || 'active') || 'active',
      range: `#${formatRange(relation?.sourceStartIndex, relation?.sourceEndIndex)}`
    })
  }

  items.forEach((relation) => {
    pushEntityRelation(relation?.sourceEntityId, relation, relation?.targetEntityId)
    pushEntityRelation(relation?.targetEntityId, relation, relation?.sourceEntityId)
  })

  const ensureEntityNode = (entityName) => {
    const rawName = normalizeText(entityName || '未知人物') || '未知人物'
    if (entityMap.has(rawName)) return entityMap.get(rawName)

    const relationDetails = Array.isArray(entityRelationMap.get(rawName)) ? entityRelationMap.get(rawName) : []
    const fields = [
      ['人物名称', rawName],
      ['关系数量', relationDetails.length]
    ]
    relationDetails.slice(0, 6).forEach((detail, index) => {
      fields.push([
        `关系${index + 1}`,
        `${detail.counterpart}｜${detail.relationType}${detail.summary ? `｜${detail.summary}` : ''}`
      ])
    })

    const nodeId = makeId('relation_network_entity')
    graph.addNode(
      nodeId,
      rawName,
      'entity',
      'round',
      createNodeDetail({
        title: rawName,
        typeLabel: '人物节点',
        summary: relationDetails.length > 0
          ? `${relationDetails[0].counterpart}｜${relationDetails[0].relationType}${relationDetails[0].summary ? `｜${relationDetails[0].summary}` : ''}`
          : rawName,
        fields: createDetailFields(fields)
      })
    )
    entityMap.set(rawName, nodeId)
    return nodeId
  }

  items.forEach((relation, index) => {
    const sourceName = normalizeText(relation?.sourceEntityId || '未知人物') || '未知人物'
    const targetName = normalizeText(relation?.targetEntityId || '未知人物') || '未知人物'
    const sourceId = ensureEntityNode(sourceName)
    const targetId = ensureEntityNode(targetName)

    const edgeLabel = sanitizeMermaidText(
      [
        normalizeText(relation?.relationType || '关系'),
        normalizeText(relation?.summary || '')
      ].filter(Boolean).join('｜'),
      28
    )

    graph.addEdge(sourceId, targetId, edgeLabel || `关系#${index + 1}`)

    addInfoNode(
      graph,
      makeId,
      sourceId,
      `${targetName}关系`,
      `${normalizeText(relation?.relationType || '关系')}｜${normalizeText(relation?.summary || '未记录')}｜强度 ${relation?.strength ?? '—'}｜状态 ${normalizeText(relation?.status || 'active')}`,
      'relation',
      '关系详情',
      48
    )
  })

  if (remaining > 0) {
    const moreId = graph.addNode(
      makeId('relation_network_more'),
      `关系网截断｜另有 ${remaining} 组未展开`,
      'muted',
      'rect',
      buildTruncatedNodeDetail('关系网', remaining)
    )
  }

  const entityNodeIds = [...entityMap.values()]
  if (query && entityNodeIds.length > 0) {
    attachQueryNode(graph, makeId, entityNodeIds[0], query)
  }
  return graph.getResult()
}

function buildEventsGraph(events, query = '') {
  const { items, remaining, total } = takeItems(events, TAB_LIMITS.events)
  if (total === 0) return buildEmptyGraph('events', query)

  const graph = createGraphBuilder('LR')
  const makeId = createIdFactory()
  const rootId = graph.addNode(
    makeId('events_root'),
    '事件卡图谱',
    'center',
    'round',
    createNodeDetail({
      title: '事件卡图谱',
      typeLabel: '总览',
      summary: `当前展示 ${items.length} 条事件卡，合计命中 ${total} 条。`,
      fields: createDetailFields([
        ['展示条数', items.length],
        ['总条数', total],
        ['未展开条数', remaining],
        ['筛选条件', query || '未设置']
      ])
    })
  )

  items.forEach((eventItem, index) => {
    const eventId = makeId('event')
    graph.addNode(
      eventId,
      `${sanitizeMermaidText(eventItem?.title || `事件${index + 1}`, 28)}｜${sanitizeMermaidText(eventItem?.status || 'hot', 16)}`,
      'event',
      'rect',
      createNodeDetail({
        title: normalizeText(eventItem?.title || `事件${index + 1}`),
        typeLabel: '事件卡',
        summary: normalizeText(eventItem?.summary || eventItem?.status || 'hot'),
        fields: createDetailFields([
          ['状态', eventItem?.status || 'hot'],
          ['摘要', eventItem?.summary || '未记录'],
          ['重要度', eventItem?.importance ?? 0],
          ['时间标签', normalizeText(eventItem?.timeLabels) || '未记录'],
          ['来源区间', `#${formatRange(eventItem?.sourceStartIndex, eventItem?.sourceEndIndex)}`],
          ['涉及实体', normalizeText(eventItem?.entityRefs) || '未记录'],
          ['相关地点', normalizeText(eventItem?.locationRefs) || '未记录'],
          ['线程引用', normalizeText(eventItem?.threadRefs) || '未记录']
        ])
      })
    )
    graph.addEdge(rootId, eventId, `#${index + 1}`)
    addInfoNode(graph, makeId, eventId, '摘要', eventItem?.summary, 'summary', '摘要', 46)
    addInfoNode(graph, makeId, eventId, '重要度', eventItem?.importance ?? 0, 'accent', '重要度', 18)
    addInfoNode(graph, makeId, eventId, '时间标签', normalizeText(eventItem?.timeLabels), 'scene', '时间', 32)
    addInfoNode(
      graph,
      makeId,
      eventId,
      '来源',
      `#${formatRange(eventItem?.sourceStartIndex, eventItem?.sourceEndIndex)}`,
      'muted',
      '来源',
      24
    )
    addCollectionNodes(graph, makeId, eventId, eventItem?.entityRefs, {
      title: '涉及实体',
      className: 'entity',
      edgeLabel: '实体',
      maxItems: 4
    })
    addCollectionNodes(graph, makeId, eventId, eventItem?.locationRefs, {
      title: '相关地点',
      className: 'scene',
      edgeLabel: '地点',
      maxItems: 3
    })
    addCollectionNodes(graph, makeId, eventId, eventItem?.threadRefs, {
      title: '线程引用',
      className: 'thread',
      edgeLabel: '线程',
      maxItems: 3
    })
  })

  if (remaining > 0) {
    const moreId = graph.addNode(
      makeId('events_more'),
      `事件截断｜另有 ${remaining} 条未展开`,
      'muted',
      'rect',
      buildTruncatedNodeDetail('事件', remaining)
    )
    graph.addEdge(rootId, moreId, '截断', true)
  }

  attachQueryNode(graph, makeId, rootId, query)
  return graph.getResult()
}

function buildEntitiesGraph(entities, query = '') {
  const { items, remaining, total } = takeItems(entities, TAB_LIMITS.entities)
  if (total === 0) return buildEmptyGraph('entities', query)

  const graph = createGraphBuilder('LR')
  const makeId = createIdFactory()
  const rootId = graph.addNode(
    makeId('entities_root'),
    '实体档案图谱',
    'center',
    'round',
    createNodeDetail({
      title: '实体档案图谱',
      typeLabel: '总览',
      summary: `当前展示 ${items.length} 份实体档案，合计命中 ${total} 份。`,
      fields: createDetailFields([
        ['展示条数', items.length],
        ['总条数', total],
        ['未展开条数', remaining],
        ['筛选条件', query || '未设置']
      ])
    })
  )

  items.forEach((entity, index) => {
    const entityId = makeId('entity_card')
    graph.addNode(
      entityId,
      `${sanitizeMermaidText(entity?.name || `实体${index + 1}`, 28)}｜${sanitizeMermaidText(entity?.entityType || 'unknown', 16)}`,
      'entity',
      'rect',
      createNodeDetail({
        title: normalizeText(entity?.name || `实体${index + 1}`),
        typeLabel: '实体档案',
        summary: normalizeText(entity?.currentStance || entity?.entityType || '实体档案'),
        fields: createDetailFields([
          ['实体类型', entity?.entityType || 'unknown'],
          ['当前立场', entity?.currentStance || '未记录'],
          ['别名', normalizeText(entity?.aliases) || '未记录'],
          ['当前状态', normalizeText(entity?.currentStatus) || '未记录'],
          ['稳定事实', normalizeText(entity?.stableFacts) || '未记录'],
          ['关联线程', normalizeText(entity?.relatedThreads) || '未记录'],
          ['关联事件', normalizeText(entity?.relatedEvents) || '未记录']
        ])
      })
    )
    graph.addEdge(rootId, entityId, `#${index + 1}`)
    addInfoNode(graph, makeId, entityId, '立场', entity?.currentStance, 'relation', '立场', 26)
    addCollectionNodes(graph, makeId, entityId, entity?.currentStatus, {
      title: '当前状态',
      className: 'state',
      edgeLabel: '状态',
      maxItems: 4
    })
    addCollectionNodes(graph, makeId, entityId, entity?.stableFacts, {
      title: '稳定事实',
      className: 'summary',
      edgeLabel: '事实',
      maxItems: 4,
      maxLength: 24
    })
    addCollectionNodes(graph, makeId, entityId, entity?.relatedThreads, {
      title: '关联线程',
      className: 'thread',
      edgeLabel: '线程',
      maxItems: 3
    })
    addCollectionNodes(graph, makeId, entityId, entity?.relatedEvents, {
      title: '关联事件',
      className: 'event',
      edgeLabel: '事件',
      maxItems: 3
    })
  })

  if (remaining > 0) {
    const moreId = graph.addNode(
      makeId('entities_more'),
      `实体截断｜另有 ${remaining} 份档案未展开`,
      'muted',
      'rect',
      buildTruncatedNodeDetail('实体', remaining)
    )
    graph.addEdge(rootId, moreId, '截断', true)
  }

  attachQueryNode(graph, makeId, rootId, query)
  return graph.getResult()
}

function buildArchivesGraph(archives, query = '') {
  const { items, remaining, total } = takeItems(archives, TAB_LIMITS.archives)
  if (total === 0) return buildEmptyGraph('archives', query)

  const graph = createGraphBuilder('LR')
  const makeId = createIdFactory()
  const rootId = graph.addNode(
    makeId('archives_root'),
    '归档图谱',
    'center',
    'round',
    createNodeDetail({
      title: '归档图谱',
      typeLabel: '总览',
      summary: `当前展示 ${items.length} 条归档，合计命中 ${total} 条。`,
      fields: createDetailFields([
        ['展示条数', items.length],
        ['总条数', total],
        ['未展开条数', remaining],
        ['筛选条件', query || '未设置']
      ])
    })
  )

  items.forEach((archive, index) => {
    const archiveId = makeId('archive')
    graph.addNode(
      archiveId,
      `${sanitizeMermaidText(archive?.title || archive?.arcTitle || `归档${index + 1}`, 30)}｜${sanitizeMermaidText(archive?.timeSpan || '无时间跨度', 18)}`,
      'archive',
      'rect',
      createNodeDetail({
        title: normalizeText(archive?.title || archive?.arcTitle || `归档${index + 1}`),
        typeLabel: '归档条目',
        summary: normalizeText(archive?.summary || archive?.timeSpan || '归档条目'),
        fields: createDetailFields([
          ['时间跨度', archive?.timeSpan || '未记录'],
          ['摘要', archive?.summary || '未记录'],
          ['关键词', normalizeText(archive?.keywords) || '未记录'],
          ['实体引用', normalizeText(archive?.entityRefs) || '未记录']
        ])
      })
    )
    graph.addEdge(rootId, archiveId, `#${index + 1}`)
    addInfoNode(graph, makeId, archiveId, '摘要', archive?.summary, 'summary', '摘要', 44)
    addCollectionNodes(graph, makeId, archiveId, archive?.keywords, {
      title: '关键词',
      className: 'summary',
      edgeLabel: '关键词',
      maxItems: 5,
      maxLength: 20
    })
    addCollectionNodes(graph, makeId, archiveId, archive?.entityRefs, {
      title: '实体引用',
      className: 'entity',
      edgeLabel: '实体',
      maxItems: 3
    })
  })

  if (remaining > 0) {
    const moreId = graph.addNode(
      makeId('archives_more'),
      `归档截断｜另有 ${remaining} 项未展开`,
      'muted',
      'rect',
      buildTruncatedNodeDetail('归档', remaining)
    )
    graph.addEdge(rootId, moreId, '截断', true)
  }

  attachQueryNode(graph, makeId, rootId, query)
  return graph.getResult()
}

function buildVectorGraph(vectorMemories, query = '') {
  const { items, remaining, total } = takeItems(vectorMemories, TAB_LIMITS.vector)
  if (total === 0) return buildEmptyGraph('vector', query)

  const graph = createGraphBuilder('LR')
  const makeId = createIdFactory()
  const rootId = graph.addNode(
    makeId('vector_root'),
    '长程向量事实图谱',
    'center',
    'round',
    createNodeDetail({
      title: '长程向量事实图谱',
      typeLabel: '总览',
      summary: `当前展示 ${items.length} 条向量事实，合计命中 ${total} 条。`,
      fields: createDetailFields([
        ['展示条数', items.length],
        ['总条数', total],
        ['未展开条数', remaining],
        ['筛选条件', query || '未设置']
      ])
    })
  )

  items.forEach((item, index) => {
    const vectorId = makeId('vector')
    graph.addNode(
      vectorId,
      `${sanitizeMermaidText(item?.title || item?.fact || `向量${index + 1}`, 28)}｜${sanitizeMermaidText(item?.primaryType || item?.type || 'other', 18)}`,
      'vector',
      'rect',
      createNodeDetail({
        title: normalizeText(item?.title || item?.fact || `向量${index + 1}`),
        typeLabel: '向量事实',
        summary: normalizeText(item?.fact || item?.summary || '向量事实'),
        fields: createDetailFields([
          ['主类型', item?.primaryType || item?.type || 'other'],
          ['事实', item?.fact || item?.title || '未记录'],
          ['摘要', item?.summary || '未记录'],
          ['重要度', item?.importance ?? '—'],
          ['来源区间', `#${formatRange(item?.sourceStartIndex, item?.sourceEndIndex)}`],
          ['实体', normalizeText(item?.entities) || '未记录'],
          ['关键词', normalizeText(item?.keywords) || '未记录']
        ])
      })
    )
    graph.addEdge(rootId, vectorId, `#${index + 1}`)
    addInfoNode(graph, makeId, vectorId, '事实', item?.fact || item?.title, 'summary', '事实', 42)
    addInfoNode(graph, makeId, vectorId, '摘要', item?.summary, 'summary', '摘要', 36)
    addInfoNode(graph, makeId, vectorId, '重要度', item?.importance ?? '—', 'accent', '重要度', 18)
    addInfoNode(graph, makeId, vectorId, '区间', `#${formatRange(item?.sourceStartIndex, item?.sourceEndIndex)}`, 'muted', '区间', 24)
    addCollectionNodes(graph, makeId, vectorId, item?.entities, {
      title: '实体',
      className: 'entity',
      edgeLabel: '实体',
      maxItems: 4
    })
    addCollectionNodes(graph, makeId, vectorId, item?.keywords, {
      title: '关键词',
      className: 'summary',
      edgeLabel: '关键词',
      maxItems: 4,
      maxLength: 20
    })
  })

  if (remaining > 0) {
    const moreId = graph.addNode(
      makeId('vector_more'),
      `向量截断｜另有 ${remaining} 条事实未展开`,
      'muted',
      'rect',
      buildTruncatedNodeDetail('向量', remaining)
    )
    graph.addEdge(rootId, moreId, '截断', true)
  }

  attachQueryNode(graph, makeId, rootId, query)
  return graph.getResult()
}

function buildSummaryGraph(summaryHistory, lastRetrievePlan, query = '') {
  const { items, remaining, total } = takeItems(summaryHistory, TAB_LIMITS.summary)
  if (total === 0 && !lastRetrievePlan) return buildEmptyGraph('summary', query)

  const graph = createGraphBuilder('TB')
  const makeId = createIdFactory()
  const rootId = graph.addNode(
    makeId('summary_root'),
    '摘要与规划图谱',
    'center',
    'round',
    createNodeDetail({
      title: '摘要与规划图谱',
      typeLabel: '总览',
      summary: `当前展示 ${items.length} 条摘要历史${lastRetrievePlan ? '，并附带 1 条检索规划。' : '。'}`,
      fields: createDetailFields([
        ['摘要历史条数', items.length],
        ['摘要历史总数', total],
        ['未展开条数', remaining],
        ['检索规划', lastRetrievePlan ? '有' : '无'],
        ['筛选条件', query || '未设置']
      ])
    })
  )

  let previousId = rootId
  items.forEach((record, index) => {
    const recordId = makeId('summary_record')
    graph.addNode(
      recordId,
      `摘要批次#${index + 1}｜${sanitizeMermaidText(formatShortDateTime(record?.savedAt), 18)}`,
      'summary',
      'rect',
      createNodeDetail({
        title: `摘要批次 #${index + 1}`,
        typeLabel: '摘要历史',
        summary: normalizeText(
          `状态：${record?.status === 'error' ? '失败' : '成功'}｜源范围：#${formatRange(record?.sourceStartIndex, record?.sourceEndIndex)}`
        ),
        fields: createDetailFields([
          ['保存时间', formatShortDateTime(record?.savedAt)],
          ['执行状态', record?.status === 'error' ? '失败' : '成功'],
          ['源范围', `#${formatRange(record?.sourceStartIndex, record?.sourceEndIndex)}`],
          ['其他角色记忆数', record?.applyResult?.otherCharacterCount || record?.applyResult?.eventCount || 0],
          ['玩家记忆数', record?.applyResult?.playerCount || record?.applyResult?.archiveCount || 0],
          ['物件记忆数', record?.applyResult?.itemCount || record?.applyResult?.vectorCount || 0]
        ])
      })
    )
    graph.addEdge(previousId, recordId, index === 0 ? '最新历史' : '继续回看')
    previousId = recordId
    addInfoNode(graph, makeId, recordId, '状态', record?.status === 'error' ? '失败' : '成功', 'accent', '执行状态', 12)
    addInfoNode(graph, makeId, recordId, '源范围', `#${formatRange(record?.sourceStartIndex, record?.sourceEndIndex)}`, 'muted', '源范围', 24)
    addInfoNode(
      graph,
      makeId,
      recordId,
      '摘要计数',
      `其他角色 ${record?.applyResult?.otherCharacterCount || record?.applyResult?.eventCount || 0}｜玩家 ${record?.applyResult?.playerCount || record?.applyResult?.archiveCount || 0}｜物件 ${record?.applyResult?.itemCount || record?.applyResult?.vectorCount || 0}`,
      'summary',
      '统计',
      42
    )
  })

  if (remaining > 0) {
    const moreId = graph.addNode(
      makeId('summary_more'),
      `摘要历史截断｜仍有 ${remaining} 条记录未展开`,
      'muted',
      'rect',
      buildTruncatedNodeDetail('摘要历史', remaining)
    )
    graph.addEdge(previousId, moreId, '历史截断', true)
  }

  if (lastRetrievePlan) {
    const planId = makeId('retrieve_plan')
    graph.addNode(
      planId,
      `检索规划｜${sanitizeMermaidText(formatShortDateTime(lastRetrievePlan?.plannedAt), 18)}`,
      'summary',
      'rect',
      createNodeDetail({
        title: '发送前检索规划',
        typeLabel: '检索规划',
        summary: normalizeText(lastRetrievePlan?.strategy || '当前检索规划'),
        fields: createDetailFields([
          ['规划时间', formatShortDateTime(lastRetrievePlan?.plannedAt)],
          ['候选数', lastRetrievePlan?.candidates?.length ?? 0],
          ['选中标题', normalizeText(lastRetrievePlan?.selectedTitles) || '未记录'],
          ['选中模式', normalizeText(lastRetrievePlan?.selectedModes) || '未记录'],
          ['策略', lastRetrievePlan?.strategy || '未记录']
        ])
      })
    )
    graph.addEdge(rootId, planId, '规划')
    addInfoNode(graph, makeId, planId, '候选数', lastRetrievePlan?.candidates?.length ?? 0, 'accent', '候选', 12)
    addInfoNode(graph, makeId, planId, '标题', normalizeText(lastRetrievePlan?.selectedTitles), 'summary', '选中标题', 38)
    addInfoNode(graph, makeId, planId, '模式', normalizeText(lastRetrievePlan?.selectedModes), 'summary', '选中模式', 28)
    addInfoNode(graph, makeId, planId, '策略', lastRetrievePlan?.strategy, 'relation', '策略', 24)
  }

  attachQueryNode(graph, makeId, rootId, query)
  return graph.getResult()
}

function buildMutationsGraph(mutations, query = '') {
  const { items, remaining, total } = takeItems(mutations, TAB_LIMITS.mutations)
  if (total === 0) return buildEmptyGraph('mutations', query)

  const graph = createGraphBuilder('TB')
  const makeId = createIdFactory()
  const rootId = graph.addNode(
    makeId('mutations_root'),
    'Mutation 时间线',
    'center',
    'round',
    createNodeDetail({
      title: 'Mutation 时间线',
      typeLabel: '总览',
      summary: `当前展示 ${items.length} 条 Mutation 记录，合计命中 ${total} 条。`,
      fields: createDetailFields([
        ['展示条数', items.length],
        ['总条数', total],
        ['未展开条数', remaining],
        ['筛选条件', query || '未设置']
      ])
    })
  )

  let previousId = rootId
  items.forEach((mutation, index) => {
    const mutationId = makeId('mutation')
    graph.addNode(
      mutationId,
      `${sanitizeMermaidText(mutation?.type || `Mutation${index + 1}`, 28)}｜${sanitizeMermaidText(formatShortDateTime(mutation?.createdAt), 18)}`,
      'mutation',
      'rect',
      createNodeDetail({
        title: normalizeText(mutation?.type || `Mutation${index + 1}`),
        typeLabel: 'Mutation',
        summary: normalizeText(`创建于 ${formatShortDateTime(mutation?.createdAt)}`),
        fields: createDetailFields([
          ['创建时间', formatShortDateTime(mutation?.createdAt)],
          ['影响区间', `#${formatRange(mutation?.sourceStartIndex, mutation?.sourceEndIndex)}`],
          ['写入数', mutation?.appliedCount ?? 0],
          ['游标', mutation?.lastIngestCursor ?? '—']
        ])
      })
    )
    graph.addEdge(previousId, mutationId, index === 0 ? '最新' : '后续')
    previousId = mutationId
    addInfoNode(
      graph,
      makeId,
      mutationId,
      '区间',
      `#${formatRange(mutation?.sourceStartIndex, mutation?.sourceEndIndex)}`,
      'muted',
      '区间',
      24
    )
    addInfoNode(graph, makeId, mutationId, '写入数', mutation?.appliedCount ?? 0, 'accent', 'applied', 18)
    addInfoNode(graph, makeId, mutationId, '游标', mutation?.lastIngestCursor ?? '—', 'summary', 'cursor', 18)
  })

  if (remaining > 0) {
    const moreId = graph.addNode(
      makeId('mutations_more'),
      `Mutation 截断｜仍有 ${remaining} 条未展开`,
      'muted',
      'rect',
      buildTruncatedNodeDetail('Mutation', remaining)
    )
    graph.addEdge(previousId, moreId, '截断', true)
  }

  attachQueryNode(graph, makeId, rootId, query)
  return graph.getResult()
}

function buildCheckpointsGraph(checkpoints, query = '') {
  const { items, remaining, total } = takeItems(checkpoints, TAB_LIMITS.checkpoints)
  if (total === 0) return buildEmptyGraph('checkpoints', query)

  const graph = createGraphBuilder('TB')
  const makeId = createIdFactory()
  const rootId = graph.addNode(
    makeId('checkpoints_root'),
    'Checkpoint 时间线',
    'center',
    'round',
    createNodeDetail({
      title: 'Checkpoint 时间线',
      typeLabel: '总览',
      summary: `当前展示 ${items.length} 个 Checkpoint，合计命中 ${total} 个。`,
      fields: createDetailFields([
        ['展示条数', items.length],
        ['总条数', total],
        ['未展开条数', remaining],
        ['筛选条件', query || '未设置']
      ])
    })
  )

  let previousId = rootId
  items.forEach((checkpoint, index) => {
    const checkpointId = makeId('checkpoint')
    graph.addNode(
      checkpointId,
      `${sanitizeMermaidText(checkpoint?.id || `Checkpoint${index + 1}`, 32)}｜${sanitizeMermaidText(formatShortDateTime(checkpoint?.createdAt), 18)}`,
      'checkpoint',
      'rect',
      createNodeDetail({
        title: normalizeText(checkpoint?.id || `Checkpoint${index + 1}`),
        typeLabel: 'Checkpoint',
        summary: normalizeText(`创建于 ${formatShortDateTime(checkpoint?.createdAt)}`),
        fields: createDetailFields([
          ['创建时间', formatShortDateTime(checkpoint?.createdAt)],
          ['游标', checkpoint?.lastIngestCursor ?? 0],
          ['线程数', checkpoint?.activeThreadCount ?? 0],
          ['事件数', checkpoint?.eventCount ?? 0],
          ['实体数', checkpoint?.entityCount ?? 0]
        ])
      })
    )
    graph.addEdge(previousId, checkpointId, index === 0 ? '最新' : '回溯')
    previousId = checkpointId
    addInfoNode(graph, makeId, checkpointId, '游标', checkpoint?.lastIngestCursor ?? 0, 'accent', 'cursor', 18)
    addInfoNode(
      graph,
      makeId,
      checkpointId,
      '对象计数',
      `线程 ${checkpoint?.activeThreadCount ?? 0}｜事件 ${checkpoint?.eventCount ?? 0}｜实体 ${checkpoint?.entityCount ?? 0}`,
      'summary',
      '对象',
      38
    )
  })

  if (remaining > 0) {
    const moreId = graph.addNode(
      makeId('checkpoints_more'),
      `Checkpoint 截断｜仍有 ${remaining} 条未展开`,
      'muted',
      'rect',
      buildTruncatedNodeDetail('Checkpoint', remaining)
    )
    graph.addEdge(previousId, moreId, '截断', true)
  }

  attachQueryNode(graph, makeId, rootId, query)
  return graph.getResult()
}

function formatLogBrief(log) {
  if (!log || typeof log !== 'object') return ''
  const parts = []
  if (log.kind) parts.push(`[${log.kind}]`)
  if (log.mode) parts.push(`mode=${log.mode}`)
  if (Number.isFinite(Number(log.sourceStartIndex)) || Number.isFinite(Number(log.sourceEndIndex))) {
    parts.push(`#${formatRange(log.sourceStartIndex, log.sourceEndIndex)}`)
  }
  if (Number.isFinite(Number(log.appliedCount))) parts.push(`applied=${Number(log.appliedCount)}`)
  if (typeof log.message === 'string' && log.message.trim()) parts.push(log.message.trim())
  if (Array.isArray(log.dropReasons) && log.dropReasons.length > 0) parts.push(`drop=${log.dropReasons.join('、')}`)
  return parts.join(' ｜ ')
}

function buildLogsGraph(writeLogs, retrieveLogs, compileLogs, query = '') {
  const safeWriteLogs = Array.isArray(writeLogs) ? writeLogs : []
  const safeRetrieveLogs = Array.isArray(retrieveLogs) ? retrieveLogs : []
  const safeCompileLogs = Array.isArray(compileLogs) ? compileLogs : []
  const totalCount = safeWriteLogs.length + safeRetrieveLogs.length + safeCompileLogs.length

  if (totalCount === 0) return buildEmptyGraph('logs', query)

  const graph = createGraphBuilder('LR')
  const makeId = createIdFactory()
  const rootId = graph.addNode(
    makeId('logs_root'),
    '调试日志图谱',
    'center',
    'round',
    createNodeDetail({
      title: '调试日志图谱',
      typeLabel: '总览',
      summary: `当前命中 ${totalCount} 条日志，按写入 / 召回 / 编译分组展示。`,
      fields: createDetailFields([
        ['写入日志', safeWriteLogs.length],
        ['召回日志', safeRetrieveLogs.length],
        ['编译日志', safeCompileLogs.length],
        ['筛选条件', query || '未设置']
      ])
    })
  )

  const logGroups = [
    { key: 'write', label: '写入日志', className: 'log', items: safeWriteLogs },
    { key: 'retrieve', label: '召回日志', className: 'log', items: safeRetrieveLogs },
    { key: 'compile', label: '编译日志', className: 'log', items: safeCompileLogs }
  ]

  logGroups.forEach((group) => {
    const groupId = makeId(group.key)
    graph.addNode(
      groupId,
      `${group.label}｜${group.items.length} 条`,
      group.className,
      'rect',
      createNodeDetail({
        title: group.label,
        typeLabel: '日志分组',
        summary: `${group.label}当前命中 ${group.items.length} 条。`,
        fields: createDetailFields([
          ['分组名称', group.label],
          ['日志数量', group.items.length]
        ])
      })
    )
    graph.addEdge(rootId, groupId, group.label)

    const { items, remaining } = takeItems(group.items, TAB_LIMITS.logs)
    items.forEach((logItem, index) => {
      const logId = makeId(`${group.key}_item`)
      graph.addNode(
        logId,
        sanitizeMermaidText(formatLogBrief(logItem) || `${group.label}${index + 1}`, 60),
        group.className,
        'rect',
        createNodeDetail({
          title: `${group.label} #${index + 1}`,
          typeLabel: '日志条目',
          summary: normalizeText(logItem?.message || formatLogBrief(logItem) || `${group.label}${index + 1}`),
          fields: createDetailFields([
            ['日志类型', logItem?.kind || '未记录'],
            ['运行模式', logItem?.mode || '未记录'],
            ['来源区间', `#${formatRange(logItem?.sourceStartIndex, logItem?.sourceEndIndex)}`],
            ['写入数', logItem?.appliedCount ?? '—'],
            ['消息', logItem?.message || '未记录'],
            ['丢弃原因', normalizeText(logItem?.dropReasons) || '未记录']
          ])
        })
      )
      graph.addEdge(groupId, logId, `#${index + 1}`, true)
    })

    if (remaining > 0) {
      const moreId = makeId(`${group.key}_more`)
      graph.addNode(
        moreId,
        `日志截断｜还有 ${remaining} 条`,
        'muted',
        'rect',
        buildTruncatedNodeDetail(group.label, remaining)
      )
      graph.addEdge(groupId, moreId, '截断', true)
    }
  })

  attachQueryNode(graph, makeId, rootId, query)
  return graph.getResult()
}

export function buildMemoryRuntimeGraphPayload({
  tabKey = 'scene',
  query = '',
  sceneAnchor = null,
  threads = [],
  states = [],
  relations = [],
  relationNetwork = [],
  events = [],
  entities = [],
  archives = [],
  vectorMemories = [],
  summaryHistory = [],
  lastRetrievePlan = null,
  mutations = [],
  checkpoints = [],
  writeLogs = [],
  retrieveLogs = [],
  compileLogs = []
} = {}) {
  switch (tabKey) {
    case 'scene':
      return buildSceneGraph(sceneAnchor, query)
    case 'threads':
      return buildThreadsGraph(threads, query)
    case 'states':
      return buildStatesGraph(states, query)
    case 'relations':
      return buildRelationsGraph(relations, query)
    case 'relationNetwork':
      return buildRelationNetworkGraph(relationNetwork, query)
    case 'events':
      return buildEventsGraph(events, query)
    case 'entities':
      return buildEntitiesGraph(entities, query)
    case 'archives':
      return buildArchivesGraph(archives, query)
    case 'vector':
      return buildVectorGraph(vectorMemories, query)
    case 'summary':
      return buildSummaryGraph(summaryHistory, lastRetrievePlan, query)
    case 'mutations':
      return buildMutationsGraph(mutations, query)
    case 'checkpoints':
      return buildCheckpointsGraph(checkpoints, query)
    case 'logs':
      return buildLogsGraph(writeLogs, retrieveLogs, compileLogs, query)
    default:
      return buildEmptyGraph(tabKey, query)
  }
}

export function buildMemoryRuntimeMermaidGraph(options = {}) {
  return buildMemoryRuntimeGraphPayload(options).definition
}

export { TAB_LABELS }