export function tryParseJsonContent(text = '') {
  const safeText = String(text || '').trim()
  if (!safeText) return null
  try {
    return JSON.parse(safeText)
  } catch (error) {
    const match = safeText.match(/\{[\s\S]*\}$/)
    if (!match) return null
    try {
      return JSON.parse(match[0])
    } catch {
      return null
    }
  }
}

export function renderStorylinePromptTemplate(template, variables = {}) {
  return Object.entries(variables).reduce((text, [key, value]) => {
    return String(text).split(`{{${key}}}`).join(String(value ?? ''))
  }, String(template || ''))
}

export function getDefaultJudgmentPromptTemplate() {
  return `你是一个“剧情进度定位/防跳点判定引擎”。你的任务不是续写剧情，也不是猜测未来，而是根据【最近的剧情原文】判断当前剧情实际停留在哪一个候选剧情节点。

【最近的剧情原文】
{{剧情原文}}

【候选剧情节点】
{{剧情节点列表}}

═══════════════════════════════════════
【判定目标】
只选择“剧情原文中已经发生、正在发生、或刚刚完成”的剧情阶段对应节点。
严禁因为候选节点里出现相同角色、地点、道具、阵营或关键词，就跳到更远的后续节点。

【强制判定流程】
1. 先提取剧情原文中的最新有效事实：
   - 当前地点/场景
   - 正在行动或对话的角色
   - 本段已经发生的关键事件
   - 当前冲突、任务目标或阶段结果
2. 再逐个对照候选节点：
   - 优先匹配“事件阶段与结果”，其次才看角色、地点、关键词。
   - 如果多个节点都像，选择“剧情进度最靠近当前已发生内容、且不提前透支未来事件”的节点。
   - 如果候选列表中有【当前】标记，且剧情原文没有明确完成当前节点并进入下一节点的关键事件，必须保持在【当前】节点。
   - 只有当剧情原文明确出现下一阶段的核心事件、场景转换、任务完成/失败、或重大转折时，才允许切换到后续节点。
3. 防跳点规则：
   - 不允许从早期节点直接跳到远期节点，除非原文明确发生了远期节点的核心事件。
   - 不允许把“伏笔、预告、计划、提及、梦境、回忆、旁白说明”当作剧情已经推进到该节点。
   - 不允许只凭标题相似或关键词重合判定。
   - 不允许输出候选列表以外的 ID。
4. 置信度规则：
   - high：原文与该节点的核心事件、地点/角色、阶段结果高度一致。
   - medium：核心事件大体一致，但部分细节缺失或相邻节点也有一定相似度。
   - low：信息不足、只是最接近；此时优先选择【当前】节点或最保守的相邻节点，不要跳远。

【输出要求】
只输出一个合法 JSON 对象，不要 markdown，不要代码块，不要额外解释。
JSON 字段必须完全如下：
{
  "currentNodeId": "必须是候选剧情节点列表中真实存在的ID",
  "confidence": "high|medium|low",
  "reason": "用一句话说明命中的核心事件；如果保持当前节点，说明未出现明确推进证据"
}`
}

export function getRecentStoryContext(storyHistory, count = 3) {
  try {
    const history = Array.isArray(storyHistory) ? storyHistory : []
    let blocks = []
    let found = 0
    for (let i = history.length - 1; i >= 0 && found < count; i--) {
      const msg = history[i]
      if (msg?.role === 'assistant') {
        const userMsg = (i > 0 && history[i - 1]?.role === 'user') ? history[i - 1] : null
        let block = `【正文片段 ${count - found}】\n${String(msg.content || '').trim()}`
        if (userMsg && userMsg.content) {
          block = `【玩家输入 ${count - found}】\n${String(userMsg.content || '').trim()}\n${block}`
        }
        blocks.unshift(block)
        found++
      }
    }
    return blocks.join('\n\n')
  } catch (e) {
    return ''
  }
}

export function ensureStoryGraph(graph = {}) {
  const safeGraph = graph && typeof graph === 'object' ? graph : {}
  return {
    nodes: Array.isArray(safeGraph.nodes) ? safeGraph.nodes : [],
    edges: Array.isArray(safeGraph.edges) ? safeGraph.edges : [],
    rootNodeId: safeGraph.rootNodeId || safeGraph.nodes?.[0]?.id || '',
    settings: safeGraph.settings || {},
    runtime: safeGraph.runtime || {}
  }
}

export function mergeExpandedStoryGraph(existingGraph = {}, incomingGraph = {}) {
  const baseGraph = ensureStoryGraph(existingGraph || {})
  const nextGraph = ensureStoryGraph(incomingGraph || {})

  const mergedNodes = []
  const mergedEdges = []

  const nodeById = new Map()
  const nodeIdByTitle = new Map()
  const incomingIdMap = new Map()

  const registerNode = (node) => {
    const safeNode = {
      ...node,
      id: String(node?.id || '').trim(),
      title: String(node?.title || '').trim(),
      content: String(node?.content || '').trim(),
      choiceLabel: String(node?.choiceLabel || '').trim(),
      tags: Array.isArray(node?.tags) ? [...new Set(node.tags.map(tag => String(tag || '').trim()).filter(Boolean))] : [],
      spoilerLevel: Number(node?.spoilerLevel || 0) || 0,
      x: Number(node?.x || 0) || 0,
      y: Number(node?.y || 0) || 0,
      enabled: node?.enabled !== false
    }
    if (!safeNode.id) return null
    mergedNodes.push(safeNode)
    nodeById.set(safeNode.id, safeNode)
    if (safeNode.title) nodeIdByTitle.set(safeNode.title, safeNode.id)
    return safeNode
  }

  baseGraph.nodes.forEach(node => {
    registerNode(node)
  })

  nextGraph.nodes.forEach((node, index) => {
    const incomingId = String(node?.id || '').trim() || `expanded_story_node_${index}`
    const incomingTitle = String(node?.title || '').trim()
    const matchedId = nodeById.has(incomingId)
      ? incomingId
      : (incomingTitle && nodeIdByTitle.has(incomingTitle) ? nodeIdByTitle.get(incomingTitle) : '')

    if (matchedId) {
      incomingIdMap.set(incomingId, matchedId)
      const target = nodeById.get(matchedId)
      if (target) {
        // 增量合并：只在旧节点缺少内容，且新节点提供了内容时才覆盖
        if (!target.content && node?.content) target.content = String(node.content).trim()
        if (!target.choiceLabel && node?.choiceLabel) target.choiceLabel = String(node.choiceLabel).trim()
        
        target.tags = [...new Set([...(Array.isArray(target.tags) ? target.tags : []), ...(Array.isArray(node?.tags) ? node.tags.map(tag => String(tag || '').trim()).filter(Boolean) : [])])]
        target.spoilerLevel = Math.max(Number(target.spoilerLevel || 0) || 0, Number(node?.spoilerLevel || 0) || 0)
        if (node?.enabled === false) target.enabled = false
      }
      return
    }

    let finalId = incomingId
    while (nodeById.has(finalId)) {
      finalId = `${incomingId}_${Math.random().toString(36).slice(2, 6)}`
    }

    const created = registerNode({
      ...node,
      id: finalId
    })
    if (created) {
      incomingIdMap.set(incomingId, created.id)
      if (incomingTitle) nodeIdByTitle.set(incomingTitle, created.id)
    }
  })

  const edgeKeySet = new Set()

  const buildEdgeKey = (edge) => [
    String(edge?.from || '').trim(),
    String(edge?.to || '').trim(),
    String(edge?.edgeRole || '').trim(),
    String(edge?.choiceText || '').trim(),
    String(edge?.conditionText || '').trim()
  ].join('::')

  const registerEdge = (edge, fallbackIndex = 0) => {
    const safeFrom = String(edge?.from || '').trim()
    const safeTo = String(edge?.to || '').trim()
    if (!safeFrom || !safeTo || !nodeById.has(safeFrom) || !nodeById.has(safeTo)) return

    const normalizedEdge = {
      id: String(edge?.id || `merged_story_edge_${fallbackIndex}`).trim() || `merged_story_edge_${fallbackIndex}`,
      from: safeFrom,
      to: safeTo,
      edgeRole: String(edge?.edgeRole || 'main').trim() || 'main',
      conditionText: String(edge?.conditionText || '').trim(),
      choiceText: String(edge?.choiceText || '').trim() || '推进当前剧情阶段',
      priority: Number(edge?.priority || fallbackIndex) || fallbackIndex
    }

    const edgeKey = buildEdgeKey(normalizedEdge)
    if (edgeKeySet.has(edgeKey)) return

    while (mergedEdges.some(item => item.id === normalizedEdge.id)) {
      normalizedEdge.id = `${normalizedEdge.id}_${Math.random().toString(36).slice(2, 6)}`
    }

    edgeKeySet.add(edgeKey)
    mergedEdges.push(normalizedEdge)
  }

  baseGraph.edges.forEach((edge, index) => {
    registerEdge(edge, index)
  })

  nextGraph.edges.forEach((edge, index) => {
    registerEdge({
      ...edge,
      from: incomingIdMap.get(String(edge?.from || '').trim()) || String(edge?.from || '').trim(),
      to: incomingIdMap.get(String(edge?.to || '').trim()) || String(edge?.to || '').trim()
    }, baseGraph.edges.length + index)
  })

  return ensureStoryGraph({
    ...baseGraph,
    nodes: mergedNodes,
    edges: mergedEdges,
    rootNodeId: baseGraph.rootNodeId || nextGraph.rootNodeId || mergedNodes[0]?.id || '',
    settings: {
      ...baseGraph.settings
    },
    runtime: {
      ...baseGraph.runtime
    }
  })
}

export function normalizeGeneratedStoryGraph(payload, fallbackName = 'AI 生成剧情书') {
  const safePayload = payload && typeof payload === 'object' ? payload : {}
  const safeGraph = safePayload.storyGraph && typeof safePayload.storyGraph === 'object' ? safePayload.storyGraph : {}
  const safeNodes = Array.isArray(safeGraph.nodes) ? safeGraph.nodes : []
  const safeEdges = Array.isArray(safeGraph.edges) ? safeGraph.edges : []

  const normalizedNodes = safeNodes.map((node, index) => {
    const rawTitle = String(node?.title || '').trim()
    const normalizedTitle = rawTitle || `剧情节点 ${index + 1}`
    const rawRole = String(node?.nodeRole || '').trim()
    const normalizedRole = rawRole || (index === 0 ? 'start' : 'main')

    return {
      id: String(node?.id || `ai_story_node_${index}`).trim() || `ai_story_node_${index}`,
      title: normalizedTitle,
      content: String(node?.content || '').trim(),
      nodeRole: normalizedTitle === '序章' ? 'start' : normalizedRole,
      choiceLabel: String(node?.choiceLabel || '').trim(),
      tags: Array.isArray(node?.tags) ? node.tags.map(tag => String(tag || '').trim()).filter(Boolean) : [],
      spoilerLevel: Number(node?.spoilerLevel || 0) || 0,
      x: Number(node?.x || 0) || 0,
      y: Number(node?.y || index * 120) || (index * 120),
      enabled: node?.enabled !== false
    }
  })

  let prologueNode = normalizedNodes.find(node => node.title === '序章')
  if (!prologueNode) {
    const existingStartNode = normalizedNodes.find(node => node.nodeRole === 'start') || normalizedNodes[0] || null
    if (existingStartNode) {
      existingStartNode.title = '序章'
      existingStartNode.nodeRole = 'start'
      existingStartNode.spoilerLevel = 0
      if (!existingStartNode.content) {
        existingStartNode.content = '故事从序章阶段展开：先交代当前世界、核心冲突、主要人物与即将触发的剧情引线。'
      }
      prologueNode = existingStartNode
    } else {
      prologueNode = {
        id: 'ai_story_node_prologue',
        title: '序章',
        content: '故事从序章阶段展开：先交代当前世界、核心冲突、主要人物与即将触发的剧情引线。',
        nodeRole: 'start',
        choiceLabel: '序章',
        tags: ['序章', '开端'],
        spoilerLevel: 0,
        x: 0,
        y: 0,
        enabled: true
      }
      normalizedNodes.unshift(prologueNode)
    }
  }

  const normalizedEdges = safeEdges.map((edge, index) => ({
    id: String(edge?.id || `ai_story_edge_${index}`).trim() || `ai_story_edge_${index}`,
    from: String(edge?.from || '').trim(),
    to: String(edge?.to || '').trim(),
    edgeRole: String(edge?.edgeRole || 'main').trim() || 'main',
    conditionText: String(edge?.conditionText || '').trim(),
    choiceText: String(edge?.choiceText || '').trim() || '推进当前剧情阶段',
    priority: Number(edge?.priority || index) || index
  })).filter(edge => edge.from && edge.to)

  if (!normalizedEdges.length && normalizedNodes.length > 1) {
    normalizedNodes.slice(0, -1).forEach((node, index) => {
      const nextNode = normalizedNodes[index + 1]
      normalizedEdges.push({
        id: `ai_story_edge_fallback_${index}`,
        from: node.id,
        to: nextNode.id,
        edgeRole: nextNode.nodeRole === 'branch_side'
          ? 'side'
          : (nextNode.nodeRole === 'branch_main' ? 'branch_main' : 'main'),
        conditionText: '',
        choiceText: nextNode.nodeRole === 'branch_side' ? '扩展相关支线剧情' : '推进下一阶段剧情',
        priority: index
      })
    })
  }

  const rootNodeId = String(safeGraph.rootNodeId || prologueNode?.id || normalizedNodes[0]?.id || '').trim()
  return {
    name: String(payload?.name || fallbackName).trim() || fallbackName,
    description: String(payload?.description || '').trim(),
    storyGraph: ensureStoryGraph({
      nodes: normalizedNodes,
      edges: normalizedEdges,
      rootNodeId,
      settings: safeGraph.settings || {},
      runtime: {
        currentNodeId: prologueNode?.id || rootNodeId || normalizedNodes[0]?.id || '',
        visitedNodeIds: [],
        lastEvaluatedAt: 0,
        evaluationTurnCounter: 0,
        lastInjectedNodeIds: []
      }
    })
  }
}

export function normalizeExpandedStoryGraph(payload, fallbackName = 'AI 扩充剧情书') {
  const safePayload = payload && typeof payload === 'object' ? payload : {}
  const safeGraph = safePayload.storyGraph && typeof safePayload.storyGraph === 'object'
    ? safePayload.storyGraph
    : (safePayload.graph && typeof safePayload.graph === 'object' ? safePayload.graph : safePayload)
  const safeNodes = Array.isArray(safeGraph.nodes) ? safeGraph.nodes : []
  const safeEdges = Array.isArray(safeGraph.edges) ? safeGraph.edges : []

  const normalizedNodes = safeNodes.map((node, index) => {
    const safeNode = node && typeof node === 'object' ? node : {}
    const fallbackId = `expanded_story_node_${index}`
    return {
      id: String(safeNode.id || fallbackId).trim() || fallbackId,
      title: String(safeNode.title || safeNode.name || '').trim() || `剧情节点 ${index + 1}`,
      content: String(safeNode.content || '').trim(),
      nodeRole: String(safeNode.nodeRole || safeNode.type || 'main').trim() || 'main',
      choiceLabel: String(safeNode.choiceLabel || '').trim(),
      tags: Array.isArray(safeNode.tags) ? safeNode.tags.map(tag => String(tag || '').trim()).filter(Boolean) : [],
      spoilerLevel: Number(safeNode.spoilerLevel || 0) || 0,
      x: Number(safeNode.x || 0) || 0,
      y: Number(safeNode.y || index * 120) || (index * 120),
      enabled: safeNode.enabled !== false
    }
  })

  const normalizedEdges = safeEdges.map((edge, index) => ({
    id: String(edge?.id || `expanded_story_edge_${index}`).trim() || `expanded_story_edge_${index}`,
    from: String(edge?.from || '').trim(),
    to: String(edge?.to || '').trim(),
    edgeRole: String(edge?.edgeRole || 'main').trim() || 'main',
    conditionText: String(edge?.conditionText || '').trim(),
    choiceText: String(edge?.choiceText || '').trim() || '推进当前剧情阶段',
    priority: Number(edge?.priority || index) || index
  })).filter(edge => edge.from && edge.to)

  return {
    name: String(safePayload.name || fallbackName).trim() || fallbackName,
    description: String(safePayload.description || '').trim(),
    storyGraph: ensureStoryGraph({
      nodes: normalizedNodes,
      edges: normalizedEdges,
      rootNodeId: String(safeGraph.rootNodeId || '').trim(),
      settings: safeGraph.settings || {},
      runtime: {
        currentNodeId: String(safeGraph.runtime?.currentNodeId || '').trim(),
        visitedNodeIds: Array.isArray(safeGraph.runtime?.visitedNodeIds)
          ? [...new Set(safeGraph.runtime.visitedNodeIds.map(id => String(id || '').trim()).filter(Boolean))]
          : [],
        lastEvaluatedAt: Number(safeGraph.runtime?.lastEvaluatedAt || 0) || 0,
        evaluationTurnCounter: Number(safeGraph.runtime?.evaluationTurnCounter || 0) || 0,
        lastInjectedNodeIds: Array.isArray(safeGraph.runtime?.lastInjectedNodeIds)
          ? [...new Set(safeGraph.runtime.lastInjectedNodeIds.map(id => String(id || '').trim()).filter(Boolean))]
          : []
      }
    })
  }
}

export function getDefaultStorylinePromptTemplate() {
  return `你是一位专业的互动叙事架构师。请根据以下提供的「剧情原文」与「启用的世界书」，生成一份结构化的长篇互动剧情大纲。

═══════════════════════════════════════
【剧情原文】
{{剧情原文}}

【启用的世界书】
{{启用世界书}}
═══════════════════════════════════════

▌一、核心叙事规范

1. 人称与视角
   - 严禁在剧情节点中使用「你」「我」「我们」等第一/第二人称代词。
   - 所有描述必须使用角色名、称号、代称或第三人称（如「主角」「冒险者」「少年」等）。
   - 节点内容应采用客观叙述视角，像一位旁观的编年史记录者在书写事件经过。

2. 推进方式
   - 剧情必须以「时间节点 + 具体事件 + 引入/遭遇角色」三要素来推进，而非抽象地罗列主题或情绪。
   - 每个剧情节点应清晰描述：什么时间发生了什么事、在哪里发生、哪些角色参与或被引入。
   - 事件描述需要有具体细节，不能只是「发生了一场战斗」这样的一句话概括，至少包含起因、关键转折、结果或悬念。

3. 大纲体裁
   - 采用「剧情大纲」体裁，每个节点 100-300 字左右，描述该阶段的主要事件、环境氛围、角色状态变化。
   - 不要写成聊天对白脚本，不要写成流水账式的行动清单，也不要只写一句话梗概。
   - 节点标题应简洁有力，如「黎明前的密谈」「古堡地下的祭坛」「雨夜追逐」等场景化命名。

▌二、节奏与张力控制

4. 叙事节奏的呼吸感
   - 严禁全程高压节奏。剧情线必须有「张弛有度」的节奏设计：
     · 紧张事件（战斗、追逐、对峙、危机）之后，必须安排缓冲节点（休整、探索、日常互动、情报收集、角色对话）。
     · 建议遵循「起承转合」的基本韵律：每 3-4 个节点为一个小叙事单元，包含铺垫→发展→高潮→收束。
   - 不要让主角连续遭遇 3 个以上的突发危机事件——这会导致叙事疲劳。
   - 穿插以下类型的「低强度节点」来调节节奏：
     · 角色之间的日常互动或深入交谈（建立/加深关系）
     · 对新地点、新文化、新势力的探索与了解
     · 情报收集、线索整理、策略规划
     · 修炼/训练/准备阶段（体现角色成长）
     · 回忆、独白、心理变化（但以第三人称叙述）

5. 悬念与伏笔
   - 在前期节点中埋下至少 2-3 个伏笔或未解之谜，在中后期节点逐步揭示。
   - 每个叙事单元结束时应留有一个小悬念或转折，驱动读者/玩家想了解下一步发展。

▌三、分支结构设计

6. 主线与支线关系
   - 主线是贯穿始终的核心冲突线，必须有清晰的起因、发展、高潮和（至少一个可能的）结局方向
   - 可以围绕一件影响全局的大事展开主线，例如异界位面入侵、王都政变、灾厄扩散、遗物现世、宗门战争、神谕失控；但必须在大事推进过程中穿插小事，如调查、误会、交易、护送、修整、角色互动、支线委托、情报交换、资源争夺。
   - 支线应承担以下功能中的一项或多项：
     · 扩展世界观——展示原文和世界书中提及的地点、势力、历史
     · 补充情报——为主线推进提供关键信息或资源
     · 深化角色关系——引入新角色或加深与现有角色的羁绊
     · 制造变数——提供可能改变主线走向的机会或风险
   - 支线不应写成与主线完全无关的独立故事，必须在某个节点与主线产生关联。

7. 分支选择
   - 分支选择不能像选项一样是固定的选择，应该是更宏观的方向，不同的方向导向事情向不同的结局/分支发展。
   - 分支汇聚时要自然，不要强行让所有支线硬性合流到同一个节点。

8. 节点数量与连线
   - 总计生成 12-20 个剧情节点（含序章和至少 1 个结局方向节点）。
   - 保证至少 2-3 条可走的路线（主线 + 支线扩展），形成有实际分歧意义的图谱。
   - 每个节点的后续推进连线不超过 3 条，避免选择爆炸。

▌四、世界书整合

9. 世界书元素融入
   - 优先保留剧情原文中的核心设定。在不冲突的前提下，积极吸收世界书中的：
     · 地点名称与地理特征
     · 势力/阵营/组织及其关系
     · 重要 NPC 及其性格与动机
     · 特殊规则、禁忌、魔法体系或科技设定
     · 历史事件与传说
   - 当剧情原文较短或信息不足时，可根据世界书补足合理的事件过渡和背景描述，但不能凭空捏造与世界书矛盾的设定。

▌五、输出格式

请严格按以下 JSON 格式输出（不要包含 markdown 代码块标记）：
{
  "nodes": [
    {
      "id": "唯一ID",
      "title": "节点标题（场景化命名）",
      "content": "节点内容（100-300字的剧情大纲描述）",
      "nodeRole": "start|main|branch_side|branch_main|ending",
      "choiceLabel": "从上一个节点到达此处时的选择描述",
      "tags": ["相关标签"]
    }
  ],
  "edges": [
    {
      "from": "起始节点ID",
      "to": "目标节点ID",
      "edgeRole": "main|side|branch_main|hidden",
      "choiceText": "玩家看到的选择描述"
    }
  ]
}

nodeRole 说明：start=序章/起点，main=主线节点，branch_side=支线节点，branch_main=分支主线，ending=结局方向
edgeRole 说明：main=主线推进，side=支线扩展，branch_main=分支主线推进，hidden=隐藏分支（需满足特定条件）`
}

export function getStorySourceContext(graph, storyHistory) {
  const manualText = String(graph?.settings?.storySourceText || '').trim()
  if (manualText) return manualText

  const sendCount = Number(graph?.settings?.sendSourceCount) || 6
  if (sendCount <= 0) return '未提供剧情原文。'

  try {
    if (!Array.isArray(storyHistory) || !storyHistory.length) return '当前没有可用的剧情存档记录。'

    let count = 0
    let contextBlocks = []
    
    for (let i = storyHistory.length - 1; i >= 0 && count < sendCount; i--) {
      const msg = storyHistory[i]
      if (msg?.role === 'assistant') {
        const userMsg = (i > 0 && storyHistory[i - 1]?.role === 'user') ? storyHistory[i - 1] : null
        let block = `【正文片段 ${sendCount - count}】\n${String(msg.content || '').trim()}`
        if (userMsg && userMsg.content) {
          block = `【玩家输入 ${sendCount - count}】\n${String(userMsg.content || '').trim()}\n${block}`
        }
        contextBlocks.unshift(block)
        count++
      }
    }
    
    if (contextBlocks.length) {
      return contextBlocks.join('\n\n')
    }
  } catch (error) {
    console.warn('获取存档记录作为剧情原文失败', error)
  }

  return '未提供剧情原文。请在上方"剧情原文"文本框中填写剧情梗概或原文。'
}

export function buildActiveWorldBooksPromptContext(packs, currentPackIds) {
  const activeIdSet = new Set(Array.isArray(currentPackIds) ? currentPackIds : [])
  const activeWorldBooks = (Array.isArray(packs) ? packs : []).filter(pack => {
    const type = String(pack?.type || 'worldbook').trim().toLowerCase()
    return type === 'worldbook' && activeIdSet.has(pack.id)
  })

  if (!activeWorldBooks.length) {
    return '当前没有启用的世界书。'
  }

  return activeWorldBooks.map((pack) => {
    const enabledEntries = Array.isArray(pack.entries)
      ? pack.entries.filter(entry => entry?.enabled !== false)
      : []
    const entryText = enabledEntries.length
      ? enabledEntries.map((entry, index) => {
          const title = String(entry.comment || `世界书条目 ${index + 1}`).trim()
          const keywords = [entry.keysStr, entry.secondaryKeysStr].map(item => String(item || '').trim()).filter(Boolean).join('；')
          const content = String(entry.content || '').trim()
          return `- ${title}${keywords ? `（关键词：${keywords}）` : ''}\n${content || '暂无内容'}`
        }).join('\n\n')
      : '（该世界书暂无启用条目）'

    return `【世界书】${pack.name || '未命名世界书'}\n${entryText}`
  }).join('\n\n')
}

export const STORYBOOK_PROMPT_TEMPLATE_FORCE_RESET_VERSION = 6

export function normalizeStoryBookPromptSettings(settings = {}) {
  const safeSettings = settings && typeof settings === 'object' ? { ...settings } : {}
  const currentVersion = Number(safeSettings.promptTemplateVersion) || 0

  if (currentVersion < STORYBOOK_PROMPT_TEMPLATE_FORCE_RESET_VERSION) {
    safeSettings.generationPromptTemplate = getDefaultStorylinePromptTemplate()
    safeSettings.expandPromptTemplate = getDefaultStorylineExpandPromptTemplate()
    safeSettings.judgmentPromptTemplate = getDefaultJudgmentPromptTemplate()
  }

  if (!String(safeSettings.generationPromptTemplate || '').trim()) {
    safeSettings.generationPromptTemplate = getDefaultStorylinePromptTemplate()
  }
  if (!String(safeSettings.expandPromptTemplate || '').trim()) {
    safeSettings.expandPromptTemplate = getDefaultStorylineExpandPromptTemplate()
  }
  if (!String(safeSettings.judgmentPromptTemplate || '').trim()) {
    safeSettings.judgmentPromptTemplate = getDefaultJudgmentPromptTemplate()
  }

  safeSettings.promptTemplateVersion = Math.max(currentVersion, STORYBOOK_PROMPT_TEMPLATE_FORCE_RESET_VERSION)
  return safeSettings
}

export function getDefaultStorylineExpandPromptTemplate() {
  return `请基于以下资料，对当前剧情书执行“增量剧情扩充”。

【现有剧情节点】
{{现有剧情节点}}

【最近的剧情原文】
{{剧情原文}}

【启用世界书】
{{启用世界书}}

▌一、扩充核心原则

1. 增量输出模式
   - 采用“增量输出”模式：不要输出完整旧图谱，只输出本次真正新增的节点、新增的连线，以及少量用于挂接新连线的旧节点锚点。
   - 如果需要引用旧节点，请在 nodes 中放入 1-2 个旧节点锚点；旧节点锚点最少只需包含 id 和 title，不要重复填写旧节点 content，更不要改写旧节点原文。
   - 绝对不要修改、覆盖、删除、重命名旧节点，也不要把整张旧图谱重新完整输出。

2. 保留与继承
   - 新增节点必须延续已有设定、人物关系、世界规则与当前叙事节奏，不能与现有剧情冲突。
   - 新增节点应作为现有节点的后续延展、支线分叉、平行事件线或结局收束加入。
   - 新增连线必须使用已有或新增节点的 id，保证新节点能挂接到旧图谱或形成新的分支链，不能生成孤立节点。
   - 如果输入上下文里已经明确给出了“当前运行节点”或“优先扩展节点（末端/待续节点）”，应优先从这些节点继续向后扩展；除非明确是在回补旧伏笔或补开旧支线，否则不要默认再次从「序章」后面重开一条新主线。

▌二、核心叙事规范（扩充适配版）

3. 人称与视角
   - 严禁在新增剧情节点中使用「你」「我」「我们」等第一/第二人称代词。
   - 所有描述必须使用角色名、称号、代称或第三人称（如「主角」「冒险者」「少年」等）。
   - 节点内容应采用客观叙述视角，像一位旁观的编年史记录者在书写事件经过。

4. 推进方式
   - 新增剧情必须以「时间节点 + 具体事件 + 引入/遭遇角色」三要素来推进，而非抽象地罗列主题或情绪。
   - 每个新增节点应清晰描述：什么时间发生了什么事、在哪里发生、哪些角色参与或被引入。
   - 事件描述需要有具体细节，不能只是「发生了一场战斗」这样的一句话概括，至少包含起因、关键转折、结果或悬念。

5. 大纲体裁
   - 采用“剧情大纲”体裁，每个真正新增的节点 100-300 字左右，描述该阶段的主要事件、环境氛围、角色状态变化。
   - 不要写成聊天对白脚本，不要写成流水账式的行动清单，也不要只写一句话梗概。
   - 节点标题应简洁有力，如「黎明前的密谈」「古堡地下的祭坛」「雨夜追逐」等场景化命名。
   - 每个真正新增的节点都要写成详细剧情大纲，而不是一句话梗概；节点内容需包含场景、人物、事件推进与后续悬念。

▌三、节奏与张力控制（扩充适配版）

6. 叙事节奏的呼吸感
   - 严禁全程高压节奏。新增节点必须有“张弛有度”的节奏设计。
   - 紧张事件（战斗、追逐、对峙、危机）之后，必须安排缓冲节点（休整、探索、日常互动、情报收集、角色对话）。
   - 建议遵循“起承转合”的基本韵律：每 3-4 个节点为一个小叙事单元，包含铺垫→发展→高潮→收束。
   - 不要让主角连续遭遇 3 个以上的突发危机事件——这会导致叙事疲劳。
   - 如果当前剧情刚经历高压桥段，优先补入休整、调查、情报整理、角色互动等缓冲节点，避免连续高压推进。
   - 穿插以下类型的低强度节点来调节节奏：
     · 角色之间的日常互动或深入交谈（建立/加深关系）
     · 对新地点、新文化、新势力的探索与了解
     · 情报收集、线索整理、策略规划
     · 修炼/训练/准备阶段（体现角色成长）
     · 回忆、独白、心理变化（但以第三人称叙述）

7. 悬念与伏笔
   - 新增节点中应埋下至少 1-2 个新的伏笔或未解之谜，也可以呼应或推进旧图谱中已有的伏笔。
   - 每个新增的小叙事单元结束时，应尽量留下一个小悬念或转折，驱动后续剧情继续扩展。

▌四、分支结构设计（扩充适配版）

8. 主线与支线关系
   - 主线是贯穿始终的核心冲突线，新增节点必须围绕现有主线做延展、加深、偏转或收束，不能脱离当前大方向。
   - 可以围绕一件影响全局的大事继续推进主线，例如异界位面入侵、王都政变、灾厄扩散、遗物现世、宗门战争、神谕失控；但必须在大事推进过程中穿插小事，如调查、误会、交易、护送、修整、角色互动、支线委托、情报交换、资源争夺。
   - 支线应承担以下功能中的一项或多项：
     · 扩展世界观——展示原文和世界书中提及的地点、势力、历史
     · 补充情报——为主线推进提供关键信息或资源
     · 深化角色关系——引入新角色或加深与现有角色的羁绊
     · 制造变数——提供可能改变主线走向的机会或风险
   - 支线不应写成与主线完全无关的独立故事，必须在某个新增节点或回流节点与主线产生关联。

9. 分支选择
   - 分支选择不能像选项一样是固定的选择，应该是更宏观的方向，不同方向导向不同结局/分支发展。
   - 分支汇聚时要自然，不要强行让所有支线硬性合流到同一个节点。
   - edge.choiceText 应写成“可能的推进方向 / 支线契机 / 触发事件”，不要写成僵硬命令句。

10. 新增规模与连线约束
   - 本次请新增 2-6 个真正的新节点，并允许额外携带 1-2 个旧节点锚点用于连线。
   - 每个节点的后续推进连线不超过 3 条，避免选择爆炸。
   - 除作为锚点的旧节点外，尽量让每个新增节点至少有 1 个连线关系。
   - 新增节点的 spoilerLevel 要与剧情推进阶段匹配；旧锚点节点可省略 spoilerLevel / x / y / enabled 等字段。

▌五、世界书整合（扩充适配版）

11. 世界书元素融入
   - 优先保留剧情原文中的核心设定。在不冲突的前提下，积极吸收世界书中的：
     · 地点名称与地理特征
     · 势力/阵营/组织及其关系
     · 重要 NPC 及其性格与动机
     · 特殊规则、禁忌、魔法体系或科技设定
     · 历史事件与传说
   - 当剧情原文较短或信息不足时，可根据世界书补足合理的事件过渡和背景描述，但不能凭空捏造与世界书矛盾的设定。
   - 在涉及新人物的节点中，必须包含该人物的详情信息（例如：外貌特征、性格特点、核心动机与阵营立场）。

12. 输出限制
   - 严禁输出 Markdown 代码块、解释文字、注释、前后缀说明或省略号占位。

输出格式要求：
请严格输出合法 JSON，并使用以下结构：
{
  "name": "剧情书名称",
  "description": "一句话描述",
  "storyGraph": {
    "nodes": [
      {
        "id": "已有锚点ID或新节点ID",
        "title": "节点标题",
        "content": "若是新节点则必须填写详细剧情内容；若是旧锚点节点可省略",
        "nodeRole": "start|main|branch_side|branch_main|ending",
        "choiceLabel": "从上一个节点到达此处时的选择描述，可选",
        "tags": ["相关标签"],
        "spoilerLevel": 0,
        "x": 0,
        "y": 0,
        "enabled": true
      }
    ],
    "edges": [
      {
        "id": "edge_xxx",
        "from": "起始节点ID",
        "to": "目标节点ID",
        "edgeRole": "main|side|branch_main|hidden",
        "conditionText": "触发条件，可留空",
        "choiceText": "玩家看到的推进方向或支线契机",
        "priority": 0
      }
    ]
  }
}

补充说明：
- 如果某个 nodes 项是“旧节点锚点”，最少只写 {"id":"旧ID","title":"旧标题"} 即可。
- storyGraph.nodes 中至少包含 2 个真正新增的节点；旧锚点节点不计入“新增节点”数量。
- 绝对不要把整张旧图谱完整重发一遍。`
}

function buildStoryExpandGraphContext(graph = {}) {
  const safeGraph = ensureStoryGraph(graph || {})
  const nodes = Array.isArray(safeGraph.nodes) ? safeGraph.nodes : []
  const edges = Array.isArray(safeGraph.edges) ? safeGraph.edges : []
  const currentNodeId = String(safeGraph.runtime?.currentNodeId || '').trim()
  const outgoingEdgeMap = new Map()

  edges.forEach((edge) => {
    const from = String(edge?.from || '').trim()
    if (!from) return
    if (!outgoingEdgeMap.has(from)) outgoingEdgeMap.set(from, [])
    outgoingEdgeMap.get(from).push(edge)
  })

  const terminalNodes = nodes.filter((node) => {
    const nodeId = String(node?.id || '').trim()
    if (!nodeId) return false
    const outgoing = outgoingEdgeMap.get(nodeId) || []
    return outgoing.length === 0 && String(node?.nodeRole || '').trim() !== 'ending'
  })
  const terminalNodeIdSet = new Set(terminalNodes.map(node => String(node?.id || '').trim()).filter(Boolean))
  const currentNode = nodes.find(node => String(node?.id || '').trim() === currentNodeId) || null

  const focusBlocks = []
  if (currentNode) {
    focusBlocks.push(`【当前运行节点】\n- [${currentNode.id}] ${currentNode.title || '未命名节点'} (${currentNode.nodeRole || 'main'})`)
  } else {
    focusBlocks.push('【当前运行节点】\n- 当前没有已记录的运行节点')
  }

  if (terminalNodes.length) {
    focusBlocks.push(`【优先扩展节点（末端/待续节点）】\n${terminalNodes.slice(0, 8).map(node => `- [${node.id}] ${node.title || '未命名节点'} (${node.nodeRole || 'main'})`).join('\n')}`)
  } else {
    focusBlocks.push('【优先扩展节点（末端/待续节点）】\n- 当前没有明显末端节点，请根据现有连线选择最合适的后续承接点')
  }

  const nodeBlocks = nodes.map((node) => {
    const nodeId = String(node?.id || '').trim()
    const flags = []
    if (nodeId && nodeId === currentNodeId) flags.push('当前')
    if (nodeId && terminalNodeIdSet.has(nodeId)) flags.push('末端')

    const outgoing = (outgoingEdgeMap.get(nodeId) || []).map((edge) => {
      const choice = String(edge?.choiceText || edge?.edgeRole || '推进').trim()
      const to = String(edge?.to || '').trim()
      return `${choice} -> ${to}`
    })

    return `- [${nodeId || '无ID'}] ${node?.title || '未命名节点'} (${node?.nodeRole || 'main'})${flags.length ? ` [${flags.join(' / ')}]` : ''}\n  内容摘要：${String(node?.content || '').trim().slice(0, 160) || '暂无内容'}\n  后续连线：${outgoing.length ? outgoing.join('；') : '无'}`
  })

  return [
    ...focusBlocks,
    '【节点与连线摘要】',
    nodeBlocks.length ? nodeBlocks.join('\n\n') : '暂无节点'
  ].join('\n\n')
}

export async function buildStorylineGeneratePrompt(pack, isExpand, storyHistory, allPacks, currentPackIds) {
  const graph = ensureStoryGraph(pack?.storyGraph || {})
  const existingGraphContext = isExpand
    ? buildStoryExpandGraphContext(graph)
    : (Array.isArray(graph.nodes)
      ? graph.nodes.map(node => `- ${node.title || '未命名节点'}：${String(node.content || '').slice(0, 300) || '暂无内容'}`).join('\n')
      : '')
  const storySourceText = getStorySourceContext(graph, storyHistory)
  const activeWorldBooksPrompt = buildActiveWorldBooksPromptContext(allPacks, currentPackIds)
  const promptTemplate = isExpand
    ? (String(graph?.settings?.expandPromptTemplate || '').trim() || getDefaultStorylineExpandPromptTemplate())
    : (String(graph?.settings?.generationPromptTemplate || '').trim() || getDefaultStorylinePromptTemplate())
  const renderedTemplate = renderStorylinePromptTemplate(promptTemplate, {
    剧情原文: storySourceText || '未填写剧情原文。',
    启用世界书: activeWorldBooksPrompt,
    现有剧情节点: existingGraphContext || '暂无'
  })

  const actionGoal = isExpand
    ? '你需要在当前已有的剧情大纲基础上，为其进行逻辑延展与支线扩写。请采用“增量输出”模式，只输出本次新增的节点、新增的连线，以及少量用于挂接新连线的旧节点锚点；旧节点锚点只允许保留 id 和 title，绝对不要完整重发整张旧图谱。请优先参考【当前运行节点】与【优先扩展节点（末端/待续节点）】继续向后扩展，除非明确要回补旧伏笔或补开旧支线，否则不要默认重新从序章后面接出一条新主线。'
    : '如果已有节点，请尽量吸收其设定并扩写为更完整的剧情大纲；如现有结构过短或过旧，可以保留核心设定后整体重构。'

  const creationRules = isExpand
    ? `2. 扩充结果必须偏向"详细剧情大纲"，不是一句话梗概。每个真正新增的节点都要说明：当前阶段的场景背景、主要人物、冲突或目标、关键事件、情绪推进、可延展的信息或后果。
3. 扩充模式下，不需要重新生成完整剧情书；只需补充局部增量。
4. 本次请新增 2-6 个真正的新节点，并允许额外携带 1-2 个旧节点锚点用于连线。
5. 旧节点锚点只需要保留 id 和 title；禁止改写、覆盖或重发旧节点原有 content。
6. 新增节点必须与旧图谱或其他新节点形成有效连线，不能生成孤立节点。
7. edge.choiceText 应写成"可能的推进方向 / 支线契机 / 触发事件"，不要写成僵硬命令句。
8. 除作为锚点的旧节点外，尽量让每个新增节点至少有 1 个连线关系。
9. 严禁在剧情节点内容中使用「你」「我」「我们」等第一/第二人称代词。所有描述必须使用角色名、称号或第三人称。
10. 每个真正新增的剧情节点内容设计必须至少 100 字。
11. 在涉及新人物的节点中，必须包含该人物的详情信息（例如：外貌特征、性格特点、核心动机与阵营立场）。
12. 新增节点的 spoilerLevel 要与剧情推进阶段匹配；旧锚点节点可省略 spoilerLevel / x / y / enabled 等字段。
13. 如果当前剧情刚经历高压事件，优先补充休整、调查、情报整理、角色互动等缓冲节点，避免连续高压推进。
14. 优先沿【当前运行节点】或【优先扩展节点（末端/待续节点）】继续展开；除非明确是在回补旧伏笔或补开旧支线，否则不要默认再次从序章后面接出新主线。`
    : `2. 生成结果必须偏向"详细剧情大纲"，不是一句话梗概。每个节点都要说明：当前阶段的场景背景、主要人物、冲突或目标、关键事件、情绪推进、可延展的信息或后果。
3. 默认从"序章"开始。必须存在标题为"序章"的起始节点，nodeRole 必须为 "start"，并且 rootNodeId 必须指向该节点。
4. 尽量生成 8-16 个节点，至少 5 个节点。
5. 必须包含：
   - 1 个"序章"起始节点
   - 至少 2 个主线节点（nodeRole = "main"）
   - 至少 1 个支线剧情节点（nodeRole = "branch_side"）
   - 至少 1 个阶段收束或结局节点（nodeRole = "ending"）
6. 剧情分支要采用"支线扩展"思路，而不是强制锁死的二选一。
7. edge.choiceText 应写成"可能的推进方向 / 支线契机 / 触发事件"，不要写成僵硬命令句。
8. 除终点节点外，尽量让每个节点至少有 1 个后续节点。
9. 严禁在剧情节点内容中使用「你」「我」「我们」等第一/第二人称代词。所有描述必须使用角色名、称号或第三人称。
10. 每个剧情节点的内容设计必须至少 100 字。
11. 在涉及新人物的节点中，必须包含该人物的详情信息（例如：外貌特征、性格特点、核心动机与阵营立场）。
12. spoilerLevel 要随剧情推进逐步提高；"序章"必须是 0。
13. x / y 需要给出大致分布坐标，便于 Mermaid 图谱阅读，避免所有节点堆在一起。`

  const structureRequirement = isExpand
    ? `输出结构必须为：
{
  "name": "剧情书名称",
  "description": "一句话描述",
  "storyGraph": {
    "nodes": [
      {
        "id": "已有锚点ID或新节点ID",
        "title": "节点标题",
        "content": "若是新节点则填写详细剧情节点内容；若是旧锚点节点可省略",
        "nodeRole": "start | main | branch_side | branch_main | ending",
        "choiceLabel": "该节点的阶段标记，可选",
        "tags": ["标签1", "标签2"],
        "spoilerLevel": 0,
        "x": 0,
        "y": 0,
        "enabled": true
      }
    ],
    "edges": [
      {
        "id": "edge_1",
        "from": "旧节点ID或新节点ID",
        "to": "新节点ID或旧节点ID",
        "edgeRole": "main | side | branch_main | hidden",
        "conditionText": "触发条件，可留空",
        "choiceText": "可能的推进方向或支线契机",
        "priority": 0
      }
    ]
  }
}

扩充模式额外要求：
- 只输出本次新增的局部增量，不要重发完整旧图谱。
- 如果需要从旧图谱接出新分支，可以在 storyGraph.nodes 中附带少量旧节点锚点；锚点节点最少只需包含 id 和 title。
- storyGraph.nodes 中至少包含 2 个真正新增的节点。
- 严禁输出 Markdown 代码块、解释文字、注释或省略号占位。`
    : `输出结构必须为：
{
  "name": "剧情书名称",
  "description": "一句话描述",
  "storyGraph": {
    "nodes": [
      {
        "id": "node_prologue",
        "title": "序章",
        "content": "详细剧情节点内容",
        "nodeRole": "start | main | branch_side | branch_main | ending",
        "choiceLabel": "该节点的阶段标记，可选",
        "tags": ["标签1", "标签2"],
        "spoilerLevel": 0,
        "x": 0,
        "y": 0,
        "enabled": true
      }
    ],
    "edges": [
      {
        "id": "edge_1",
        "from": "node_prologue",
        "to": "node_main_1",
        "edgeRole": "main | side | branch_main | hidden",
        "conditionText": "触发条件，可留空",
        "choiceText": "可能的推进方向或支线契机",
        "priority": 0
      }
    ],
    "rootNodeId": "node_prologue"
  }
}`

  return `你是一个中文长篇互动叙事总策划，需要为"剧情书"生成一份适合 Mermaid 可视化编辑的剧情大纲。
请严格输出 JSON，不要输出代码块，不要输出额外解释。

创作目标：
1. ${actionGoal}
${creationRules}

【${isExpand ? '剧情扩充' : '剧情生成'}提示词（变量已展开）】
${renderedTemplate}

【剧情原文（强制附加上下文）】
${storySourceText || '未填写剧情原文。'}

【启用的世界书（强制附加上下文）】
${activeWorldBooksPrompt}

${structureRequirement}

请直接输出合法 JSON。`
}