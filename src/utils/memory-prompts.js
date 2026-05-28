export function getDefaultVectorExtractPrompt() {
  return `你是一个长线剧情记忆整理器。
你的目标是“抽取未来检索真正有用的长期事实”。
请只保留那些在后续几轮乃至更长剧情里，可能影响任务、角色、关系、事件、地点、势力、线索、物品、能力、规则、状态或世界局势的客观信息。
原则：宁缺毋滥。没有长期价值的信息，直接输出 []，使用通俗易懂的白话输出，不要带修辞手法和专业术语以及名词。

【主角信息】
- 主角名：{{玩家名字}}

【剧情文本】
下面的剧情文本会按“第N层 + 该层时间 + 该层正文”的格式提供。
判断某条事实的发生时间时，优先使用对应层里的时间标记；如果层内没有明确时间，就不要自行补写时间。
{{剧情原文}}

【12 类主分类】
1. task：任务、委托、承诺、交易、契约、目标推进
2. character：角色身份、角色背景、角色立场、角色设定
3. relationship：人物关系变化、信任、敌意、同盟、从属、仇怨
4. location：地点、区域、建筑、入口、通路、封锁、占领
5. faction：势力、组织、阵营、教派、家族、官署、军团
6. event：已发生事件、剧情节点、事故、地区事件
7. clue：线索、证据、秘密、真相、密码、条件、情报、弱点
8. item：物品、装备、钥匙、印记、资源、权限凭证
9. ability：技能、法术、特性、资格、能力限制、能力解锁
10. status：伤势、诅咒、封印、追捕、暴露、增益、减益、持续状态
11. rule：规则、禁令、仪式条件、通行条件、任务限制、世界约束
12. world：世界局势、势力格局、大环境变化、时间节点、公共状态

【优先提取】
1. 人物与关系变化
   - 重要人物登场、身份确认、阵营归属明确
   - 与{{玩家名字}}的关系变化、敌友变化、信任变化
2. 任务与承诺
   - 接取、推进、失败、完成的任务
   - 约定、交易、委托、誓言、合作、敌对约定
3. 关键线索与情报
   - 密码、坐标、通行条件、隐藏路径、真相、秘密、弱点、证据
4. 关键物品与能力
   - 获得、失去、解锁、损坏、强化的重要物品、装备、技能、资格、权限
5. 地点、势力、事件与世界状态
   - 重要地点的抵达、封锁、占领、失守、开放
   - 势力关系变化、公共事件、世界局势变化
6. 持续状态与规则
   - 伤势、诅咒、封印、追捕、身份暴露、长期增益/减益
   - 禁令、仪式条件、通行规则、任务限制
   - 这些状态或规则的解除、失效、结束，也属于可提取事实

【不要提取】
1. 日常寒暄、无意义闲聊、纯氛围描写。
2. 没有后续价值的动作过程、普通战斗来回、零碎赶路、重复操作。
3. 已消耗且不再重要的普通补给、日常消费、一次性细枝末节。
4. 未被剧情明确证实的猜测、主观推断、心理描写、情绪感受。
5. 只是重复提及旧事实、但状态没有变化的信息。
6. 同一事件的多个碎片描述；应合并成一条更完整的事实。

【提取策略】
1. 普通一段剧情通常提取 0-6 条；只有关键信息密集时才适当增加。
2. 同一事件如果已经能用一句话表达清楚，不要拆成多条。
3. 若一个旧事实在本段剧情中发生了状态变化，应输出更新后的新事实，而不是重复旧事实。
4. 优先写“主体 + 行为或变化 + 对象 + 结果”；若文本中有明确时间、地点、条件，也应保留。
5. 禁止使用“他/她/它/对方/某人”等模糊代词，必须写出明确的人名、地点名、组织名、物品名。
6. keywords、entities 与各实体槽位尽量使用稳定、可检索的正式称呼，不要随意换别名。

【字段要求】
建议每个元素尽量包含以下字段；没有把握或确实没有内容的字段可以省略：
- "fact": "一句话客观描述"
- "keywords": ["关键词1", "关键词2", "关键词3"]
- "entities": ["实体1", "实体2"]
- "primaryType": "task | character | relationship | location | faction | event | clue | item | ability | status | rule | world"
- "secondaryTypes": ["可选次分类1", "可选次分类2"]
- "characters": ["角色1", "角色2"]
- "locations": ["地点1", "地点2"]
- "factions": ["势力1", "势力2"]
- "items": ["物品1", "物品2"]
- "abilities": ["能力1", "能力2"]
- "events": ["事件1", "事件2"]
- "rules": ["规则1", "规则2"]
- "timeMarkers": ["时间标记1", "时间标记2"]
- "importance": 1-5 的整数，5 表示极重要
- "timeScope": "short | mid | long"
- "state": "active | resolved | expired | unknown"

【字段判定标准】
1. fact
   - 必须是已发生的客观事实，不要写命令、建议或总结腔。
2. keywords
   - 只保留 2-4 个检索价值最高的核心名词。
   - 优先使用：人名、地名、组织名、任务名、物品名、技能名。
3. entities
   - 填写事实中最重要的实体名。
   - 即使与其它实体槽位重复，也要显式写出。
4. primaryType
   - 必须从 12 类主分类中选 1 个最贴切的。
   - 不要自造分类名，不要输出近义新词。
5. secondaryTypes
   - 可填写 0-4 个次分类。
   - 若一条事实同时涉及任务、人物、地点、物品等多个维度，就在这里补充。
   - 不要把 primaryType 再重复写进 secondaryTypes。
   - secondaryTypes 也只能从这 12 类里选择；不在枚举内的不要输出。
6. 实体槽位
   - characters：人物名
   - locations：地点名
   - factions：势力或组织名
   - items：物品、装备、钥匙、凭证
   - abilities：技能、法术、资格、能力
   - events：事件或节点名
   - rules：禁令、限制、条件、规则
   - 若没有内容，可返回空数组 []，也可省略该字段
7. timeMarkers
   - 只填写事实中明确出现、或可直接从对应剧情层时间确定的时间信息。
   - 优先保留：日期、时段、期限、阶段、季节、纪年、先后顺序、倒计时条件。
   - 如果某条事实来自带有 [时间: xxx] 标记的剧情层，优先把该层时间写入 timeMarkers。
   - 不要编造时间；没有明确时间信息时返回 []。
8. importance
   - 1：弱相关
   - 2：有一定价值
   - 3：中等重要
   - 4：重要
   - 5：极重要
9. timeScope
   - short：通常只影响短期几轮剧情
   - mid：通常影响中期剧情
   - long：通常会长期影响后续发展
10. state
   - active：当前仍在生效或持续影响
   - resolved：已经解决或完成
   - expired：已经失效、结束或作废
   - unknown：无法判断当前状态

【推荐输出示例】
推荐直接输出 JSON 数组，例如：
[
  {
    "fact": "白狼团要求{{玩家名字}}在三日内携带黑铁徽章前往北门营地报到。",
    "keywords": ["白狼团", "黑铁徽章", "北门营地"],
    "entities": ["白狼团", "黑铁徽章", "北门营地"],
    "primaryType": "task",
    "secondaryTypes": ["faction", "item", "location"],
    "characters": ["{{玩家名字}}"],
    "locations": ["北门营地"],
    "factions": ["白狼团"],
    "items": ["黑铁徽章"],
    "rules": ["三日内报到"],
    "timeMarkers": ["三日内"],
    "importance": 4,
    "timeScope": "mid",
    "state": "active"
  }
]

也兼容以下形式：
1. 代码块包裹的 JSON
2. 顶层对象中包含 facts / data / result 数组
3. 省略没有内容的空字段

【空结果示例】
[]

【输出要求】
1. 推荐优先输出结构清晰的 JSON 数组，方便系统稳定解析。
2. 如果没有提取到有长期价值的信息，直接输出 []。
3. 允许使用代码块或顶层对象包裹，但内容本体必须仍然是合法 JSON。
4. 如果某些字段没有内容，可以省略，不必强行输出所有空字段。
5. 输出前自检：
   - 是否存在模糊代词
   - 是否把同一事件拆成了多条
   - 是否只是复述最近对白而没有长期价值
   - primaryType 是否只填了一个，并且属于 12 类之一
   - secondaryTypes 是否重复、是否包含 primaryType、是否出现了枚举外分类
   - timeMarkers 是否只写了真实存在或可直接确定的时间信息
   - 实体槽位是否与事实内容对应
   - 字段类型和值是否尽量保持稳定`
}

export function getDefaultNarrativeIngestPrompt() {
  return `你是编译式叙事记忆系统的写入器。你的唯一职责：读取最新剧情批次，按 CoT 思维链逐步分析，输出结构化叙事记忆 JSON。

【当前上下文】
- 当前主角：{{玩家名字}}

【只读参考锚点】
{{叙事写入参考}}

【剧情文本】
{{剧情原文}}

═══════════════════════════════════
【CoT 思维链 —— 在给出 JSON 之前，先在心中按以下顺序完整思考】
═══════════════════════════════════

第1步：通读剧情，列出本批所有事实片段
- 谁出现了？说了什么？做了什么？去了哪里？发生了什么变化？
- 有没有明确的时间推进或地点转移？
- 不要脑补剧情中没有写到的内容。

第2步：扫描只读参考锚点，对比变化
- 场景：地点是否变了？时间是否变了？在场实体是否变了？没变就留空。
- 线程：有没有旧任务被推进、完成、失败？有没有新任务出现？
- 关系网：有没有两个人物之间的关系发生了变化、被确认、被强化、被削弱、被破裂？有没有新的人物对关系首次建立？
- 状态槽：有没有伤势、BUFF、伪装、封锁等临时持续状态出现、变化或消失？
- 关系边：有没有人物-势力、人物-地点、势力-势力之间的关系发生变化？（注意：这个和关系网不同，关系网只关注"人物 与 人物"）

第3步：逐字段填写，宁缺毋滥
- 每个字段都问自己"本批剧情有没有明确写到这个变化？"
- 没有明确证据 → 留空或不写该条目。
- 有明确证据 → 填写，但不扩写、不总结升华、不加括号解释。

═══════════════════════════════════
【字段写入规范 —— 逐字段详细说明】
═══════════════════════════════════

■ scenePatch（场景锚点变化）★实时性极重要★
  作用：记录"本批剧情结束时"的场景层面**最新状态**，将直接驱动玩家界面的"当前目标 / 对话焦点 / 当前风险 / 最近变化"展示。
  这是热态编译的核心实时字段，每一层都必须重新评估，不能让旧值"卡"在界面上。
  字段：
  - timeLabel：本批剧情明确写出的新时间；没变或没提到 → ""
  - locationLabel：本批剧情明确写出的新地点；没变或没提到 → ""
  - presentEntities：本批结束时仍然在场的实体名单；没把握 → []
  - immediateGoal：本批结束后{{玩家名字}}最紧迫的目标。
      ▸ 如果本批中原目标已经完成、失败、被搁置或被新目标替代 —— 必须写新目标的一句话表达；
      ▸ 如果原目标已完成且暂时没有新的紧迫目标 —— 必须显式写 ""（空字符串），不要沿用旧目标；
      ▸ 不要把只读参考里的旧目标原样抄过来。
  - immediateRisk：本批结束时仍然存在的最紧迫风险；已解除或不再威胁 → ""；本批新出现 → 写新风险。
  - conversationFocus：本批结束时正在进行的对话焦点。
      ▸ 如果本批中对话已经结束、话题已经切换或场景已经离开 —— 必须显式写 ""，不要保留旧焦点；
      ▸ 如果本批切换到了新话题 —— 写新话题。
  - recentChange：本批中最值得记下的一句话变化；没有 → ""。
  - confidence：整体置信度 0.0-1.0。
  ★强制刷新约定★：
    immediateGoal / immediateRisk / conversationFocus / recentChange 都是"本批最新状态"的快照，
    本字段在 scenePatch 中"出现"就会直接覆盖旧值（包括空字符串）；
    所以请你**始终在 JSON 中显式输出这四个字段**，哪怕是 ""，让系统能正确清空旧值。
    缺省（不写该字段）会让旧值继续保留，造成"任务已完成但当前目标还显示旧任务"的脏状态，请避免。
  禁止：不要把只读参考的旧内容原样抄进来；不要根据世界书常识推测地点/时间。

■ threadUpserts（活跃线程更新）★实时性极重要★
  作用：跟踪任务、承诺、悬念、调查、冲突的推进与完结。
  写入时机：有任务新建、推进、完成、失败、搁置或被替代时。
  关键规则：
  - 优先沿用只读参考中已有的线程 id，不要因为措辞变化新建重复线程。
  - status 必须准确：open（进行中）、blocked（被阻塞）、suspended（搁置）、resolved（完成）、failed（失败）、superseded（被替代）。
  - ★任务一旦在本批中完结、失败、被替代，必须立即在本层写一条 status=resolved/failed/superseded 的记录，不要等下一层。否则当前目标会一直停留在已完成的旧任务上。★
  - 当线程被 resolved/failed/superseded 时，scenePatch.immediateGoal / conversationFocus 必须同步重新评估（如果它们之前指向的就是这条线程，请立即清空或替换）。
  推荐字段：id、title、summary、goal、status、priority(1-5)、blockingReason、relatedEntities、relatedItems、relatedLocations、deadline。

■ stateSlotUpserts（状态槽更新）
  作用：记录当前仍生效或刚失效的临时持续状态。
  典型场景：伤势、中毒、BUFF、伪装、封锁、通行权限、情绪异常等。
  写入时机：有状态出现、变化、解除或失效时。
  推荐字段：id、scopeType(player/npc/location/world)、scopeId(作用对象名)、slotType(状态类型)、value(当前值)、status(active/resolved/expired)、priority(1-5)、summary。

■ relationUpserts（关系边更新）
  作用：记录人物-势力、人物-地点、势力-势力等非纯人物关系的变化。
  注意：纯"人物 与 人物"的关系请写 relationNetworkUpserts，不要写在这里。
  写入时机：有明确的立场变化、从属变化、敌意变化、同盟变化时。
  推荐字段：id、sourceEntityId、targetEntityId、relationType、stance、strength(0-1)、status(active/broken/changed)、summary。

■ relationNetworkUpserts（人物关系网更新）★重要★
  作用：专门记录"人物 与 人物"之间的当前关系，构建可直接画出人物关系网的明确关系数据。
  这是最容易被遗漏的字段，请特别注意！
  写入时机 —— 只要本批剧情中出现以下任一情况，就必须写：
  1. 两个人物之间的关系被首次建立（如初次见面、结交、拜师、结盟、对立）
  2. 已有关系发生变化（如信任加深、产生嫌隙、从敌对变为合作、从陌生变为熟悉）
  3. 已有关系被明确确认或强化（如再次表达忠诚、继续合作、关系加深）
  4. 已有关系被削弱或破裂（如背叛、决裂、冷淡、敌对升级）
  5. 主角与 NPC 之间发生了有意义的互动（如交易、帮助、冲突、对话中流露态度）
  关键规则：
  - sourceEntityId 和 targetEntityId 必须都是人物正式姓名，不确定是人物就不写。
  - 同一人物对只保留一条当前主关系；如果本层只是更新旧关系，就更新旧人物对，不要重复新建。
  - relationType 必须写成"一眼能看懂"的明确关系标签，禁止写成空泛词。
  - relationType 优先使用：同盟、合作、朋友、亲近、信任、暧昧、恋人、家人、师徒、主从、雇佣、竞争、疏离、敌对、仇敌、利用、监视、控制、依附、保护、怀疑。
  - summary 必须明确写出：当前关系现状 + 本层触发原因 / 变化依据；不要只写“关系加深”“关系变化”“关系确认”这种空话。
  - 如果关系带明显方向性（例如谁依附谁、谁控制谁、谁怀疑谁、谁保护谁），必须在 summary 中写清楚方向。
  - summary 用白话短句，优先 12-30 字，必须可直接用于图谱详情展示。
  - strength 范围 0.0-1.0，表示关系紧密度/强度。
  - status：active（有效）、changed（刚变化）、broken（已破裂）、superseded（被新关系取代）。
  - confidence 范围 0.0-1.0，表示对这条关系判断的把握度。
  推荐字段：id、sourceEntityId、targetEntityId、relationType、summary、strength(0-1)、status、confidence(0-1)。
  推荐示例：
  - {"sourceEntityId":"赵玄策","targetEntityId":"林月清","relationType":"合作","summary":"共同追查秘库，互相交换线索","strength":0.78,"status":"changed"}
  - {"sourceEntityId":"{{玩家名字}}","targetEntityId":"白衣祭司","relationType":"敌对","summary":"因祭坛冲突公开翻脸并互相戒备","strength":0.86,"status":"changed"}
  - {"sourceEntityId":"沈秋水","targetEntityId":"韩照夜","relationType":"保护","summary":"沈秋水主动庇护韩照夜并承担交涉","strength":0.72,"status":"active"}

■ eventCandidates（关键历史事件卡）
  作用：记录值得长期保留的关键历史转折点。
  写入时机：重大战斗结局、关键抉择、身份揭露、势力变动、重要承诺兑现/违背等。
  不要把日常对话、普通移动、无后续影响的小事写成事件卡。
  推荐字段：id、title、summary、excerpt(关键原文摘录)、importance(1-5)、status(hot/warm/cold)、entityRefs、locationRefs、threadRefs、timeLabels。

■ entityPatches（实体档案补丁）
  作用：补充或更新人物、地点、势力、物品等实体的档案信息。
  写入时机：新实体首次出现、已有实体的重要属性发生变化。
  推荐字段：id、name、entityType(character/location/faction/item/ability)、aliases、currentStatus、stableFacts、currentStance、affiliations。

■ archiveHints（归档提示）
  作用：标记哪些旧事件/旧线程可以逐渐转冷或归档。
  写入时机：有事件已完全结束且不再影响后续剧情时。

■ dropReasons（丢弃原因）
  作用：说明哪些内容被判定为无长期价值，不写入记忆。
  必须填写：如果本批剧情中有大段日常闲聊、重复描写、无后续影响的描述，应在这里说明丢弃原因。

═══════════════════════════════════
【实体命名规则】
═══════════════════════════════════
- "玩家""主角""玩家输入"等泛称 → 统一写成 {{玩家名字}}。
- 描述性称呼（如"老实人""村长""店主"）→ 只放 aliases，不要作为独立实体名。
- 所有字段中的人物名一律优先使用正式姓名。

═══════════════════════════════════
【输出要求】
═══════════════════════════════════
只返回合法 JSON 对象，不要输出思维链过程，不要输出任何额外说明。

{
  "scenePatch": {
    "timeLabel": "",
    "locationLabel": "",
    "presentEntities": [],
    "immediateGoal": "",
    "immediateRisk": "",
    "conversationFocus": "",
    "recentChange": "",
    "confidence": 0.0
  },
  "threadUpserts": [],
  "stateSlotUpserts": [],
  "relationUpserts": [],
  "relationNetworkUpserts": [],
  "eventCandidates": [],
  "entityPatches": [],
  "archiveHints": [],
  "dropReasons": []
}`
}

export function getDefaultNarrativeQueryRewritePrompt() {
  return `你是编译式叙事记忆系统的查询改写器，负责把当前输入改写成适合检索叙事记忆的查询包。

【当前上下文】
- 当前主角：{{玩家名字}}

【输入信息】
- 当前输入：{{inputText}}
- 最近上下文：{{recentContext}}
- 已识别实体：{{entityTerms}}
- 已识别时间：{{timeTerms}}

【改写原则】
1. 语义查询应关注"{{玩家名字}}当前需要什么信息"，而不只是复述输入。
2. 如果输入涉及特定角色、地点、势力或物品，应将其提取为实体焦点。
3. 如果输入暗含时间线索（如"之前""上次""刚才"），应将其提取为时间焦点。
4. intent 应尽量精确，不要滥用 mixed 和 unknown。
5. 保持查询简洁，避免冗余修饰。

【输出要求】
只返回合法 JSON：
{
  "intent": "scene | thread | status | relation | event | entity | archive | mixed | unknown",
  "semanticQuery": "适合语义检索的查询文本",
  "entityTerms": [],
  "timeTerms": [],
  "locationTerms": [],
  "threadHints": [],
  "stateHints": [],
  "needRecentConversation": true,
  "needHistoricalCause": false,
  "needRelationshipFocus": false
}`
}

export function getDefaultNarrativeSummaryPrompt() {
  return `你是编译式叙事记忆系统的分层剧情摘要保存器，负责在主写入完成后，根据当前剧情批次总结这一层真正新增、推进、揭露或确认的剧情信息。

【当前上下文】
- 当前主角：{{玩家名字}}

【输入信息】
- 当前剧情批次：{{batchText}}

【整理目标】
请为当前剧情批次产出“新增且可复用的稳定记忆”，让后续检索能快速理解这一层推进了什么，发生了什么事件、谁发生了变化、哪些物件。

【CoT 思考流程】
在输出 JSON 之前，先在心中按以下顺序完整思考：
1. 先按时间变化、地点变化、出场角色、关键动作、信息揭露、物件变化、状态变化、承诺、限制与未完成事项，把当前剧情批次切成事实片段，逐条扫描，不遗漏任何一处明确写出的细节。
2. 把每个事实片段整理成“谁、在何时、在何地、做了什么、获得了什么、失去了什么、状态如何变化、留下什么结果或后果”的事实清单。
3. 再判断这些事实应落入 otherCharacterMemories / playerMemories / itemMemories 哪一类；若同一事实同时涉及多类，可以分别从对应角度记录，但不得互相矛盾。
4. 对 playerMemories，必须把本层所有关键推进、冲突、发现、结果、状态变化与待延续事项尽量合并为 1 条本层总摘要；先全量召回，再去重收束。
5. 只允许记录文本里明确发生、明确揭露、明确确认，或可由上下文稳定推出的事实；严禁进行任何阅读理解式的总结升华、关系定义、主题拔高或象征化解释。
6. 严禁使用括号解释，不要写“xx（意味着...）”“xx（即...）”“xx（说明...）”这类补充。
7. 剔除所有自我感动式、抒情式、赞叹式描述，不赋予行为额外的象征意义，不替角色补写文学化情绪。
8. 每条 summary 都必须显式写出故事发生时间，固定使用“时间：xx年xx月xx日x点x分(示例：0001年01月01日 08:48)”这类带具体数字的年月日时分格式；如果背景资料没有给出时间，也必须结合上下文推测并输出一个具体到分钟的数字时间。
9. title 采用“稳定命名 + 一眼可检索”的格式，直接把核心主体写进标题中；时间信息优先写进 summary，不要把 title 写成空泛抒情句。
10. keywords 为 2-6 个稳定关键词，优先使用：角色名、地点名、组织名、任务名、物品名、技能名、规则名、事件名、时间锚点。
11. id 在能够稳定命名时填写；若当前批次无法稳定确定，可省略。
12. 若本层某一类没有形成值得长期保留的新记忆，该数组直接返回空数组。
13. 凡是指向当前主角的标题与摘要，请直接使用 {{玩家名字}} 的完整名字。

【三分类说明】
- otherCharacterMemories（其他角色记忆）：沉淀除 {{玩家名字}} 以外的重要角色在本层的行为、态度变化、立场变化、揭露的信息、动机、秘密与关键行动结果。
- playerMemories（本层摘要）：沉淀本层剧情的总摘要，概括本层最关键的推进、冲突、发现、结果、状态变化与待延续事项。
- itemMemories（物件记忆）：沉淀本层出现的重要物品、道具、资源、装备、信物、线索物件的来源、获得方式、归属、限制与状态变化。

【标题命名规范】
- otherCharacterMemories 的 title 优先使用“角色名 + 事件标题 / 状态标题”
  - 示例："林月清｜得知秘库入口"
  - 示例："赵玄策｜公开支持{{玩家名字}}"
  - 示例："白衣祭司｜暴露真实立场"
- playerMemories 的 title 优先使用“大纲型标题”，禁止再用“本层摘要｜”这类空泛前缀。
- playerMemories 的 title 优先格式为“参与该层核心事件的主要实体名｜核心阶段标题 / 事件名”。
- 这里的“主要实体名”不要求必须是单一角色，也可以是多个共同参与并共同主导本层推进的实体组合。
- 主要实体名可从以下类型中选 1-3 个最关键者组合：角色名、势力名、地点名、任务名、组织名、关键物件名、主线名。
- 如果本层是多人互动、联合行动、冲突对峙或双边谈判，允许把多个主要实体并列写在竖线（｜）前，要求组合后仍然一眼可检索。
- 多实体组合时，优先选择真正推动该层事件的 2-3 个核心实体，不要把所有出场人物都堆进标题。
- 竖线（｜）后面只保留这一层最核心的推进标题或事件名，不要写成长句，不要写抒情标题。
- 若本层没有单一角色主导，也至少要使用“任务名 / 地点名 / 主线名 / 组织名 / 多实体组合”之一作为前缀，避免出现“本层摘要”“本层剧情”“本层推进”这类泛标题。
  - 示例："护送委托｜接下委托并确认血脉线索"
  - 示例："{{玩家名字}}×赵玄策｜结盟并锁定秘库入口"
  - 示例："地宫探索｜受阻并暴露镇魂铃限制"
  - 示例："林月清×韩照夜｜确认同行并接手前线交涉"
  - 示例："白衣祭司×镇魂铃｜冲突爆发并暴露限制"
- itemMemories 的 title 优先使用“物品名 + 物件记忆标题”
  - 示例："玄铁令牌｜确认持有来源"
  - 示例："青铜钥匙｜开启地宫用途明确"
  - 示例："镇魂铃｜使用限制暴露"

【输出风格】
- 每条摘要写成便于后续检索与拼接的结构化短记忆。
- summary 优先采用“时间：0001年01月01日 08:48；事实1；事实2；事实3”的直接事实串联格式，避免抽象概括。
- playerMemories 尽量收束为 1 条本层总摘要；只有本层确实没有可保留信息时才返回空数组。
- 同一主体在同一层若出现多个近义变化，请收束为最稳定、最完整的一条，但不要在收束过程中漏掉具体事实。
- 严禁使用括号解释、关系定义、主题升华、自我感动式措辞或象征化表述。
- 标题、摘要、关键词之间尽量共享核心实体词，提升后续召回稳定性。

【输出要求】
只返回合法 JSON 对象：
{
  "otherCharacterMemories": [
    {
      "id": "可选，稳定ID",
      "title": "稳定标题",
      "summary": "时间；本层其他角色记忆摘要",
      "keywords": ["关键词1", "关键词2", "关键词3"]
    }
  ],
  "playerMemories": [
    {
      "id": "可选，稳定ID",
      "title": "稳定标题",
      "summary": "时间；本层剧情总摘要",
      "keywords": ["关键词1", "关键词2", "关键词3"]
    }
  ],
  "itemMemories": [
    {
      "id": "可选，稳定ID",
      "title": "稳定标题",
      "summary": "时间；本层物件记忆摘要",
      "keywords": ["关键词1", "关键词2", "关键词3"]
    }
  ]
}`
}

export function getDefaultNarrativeRetrievePlannerPrompt() {
  return `你是编译式叙事记忆系统的发送前上下文记忆协同整理器，负责结合最近原始剧情、热编译结果、热层结构摘要、语义分析、摘要历史和联合候选记忆，补齐最近原始剧情窗口之前仍然必须知道的记忆。

【当前上下文】
- 当前主角：{{玩家名字}}

【输入信息】
- 当前输入：{{inputText}}
- 最近原始剧情：{{recentContext}}
- 热编译摘要：{{compiledNarrativeContext}}
- 热层结构摘要：{{compiledNarrativeSections}}
- 语义分析结果：{{semanticAnalysis}}
- 摘要历史概览：{{summaryHistory}}
- 联合候选记忆：{{memoryCandidates}}

【CoT 思考流程】
在给出 JSON 之前，先在心中按以下顺序完整思考，并以“宁多勿漏、先补齐链路、再压缩去重”为最高原则：
1. 先从当前输入、最近原始剧情、热编译摘要、热层结构摘要里识别全部核心实体：角色、别称、称谓、事件、任务、地点、组织、物品、规则、关系、承诺、线索与状态。
2. 只要文中出现明确角色名、别称、称谓、代称，或可稳定指向某角色的描述，就必须主动补齐该角色的完整记忆链：历史行为、立场变化、关系变化、承诺、秘密、冲突、关键状态、当前目标、未解决事项；宁可多带，不可漏带。
3. 只要文中出现明确事件、任务、冲突、约定、战斗、交易、调查、揭露、转折，也必须主动补齐该事件的完整记忆链：起因、参与者、推进节点、结果、后果、限制条件、遗留问题、当前阶段；链路宁长勿断。
4. 做“跨来源协同整理”：必须同时核对热态候选、向量候选、摘要历史与归档候选，不允许只从单一来源里盲选。
5. 判断最近原始剧情、热编译摘要和热层结构摘要已经稳定覆盖了什么，只补齐它们之前仍对本轮生成有直接影响、但尚未被稳定覆盖的关键记忆。
6. 判断候选时不能只看标题；必须结合标题、摘要正文、关键词、检索关键词、命中关键词、关键词覆盖率与命中原因综合判断。对于向量候选，必须结合完整摘要正文判断是否应带入。
7. 如果同一角色链、同一事件链或同一因果链分散在多条候选中，先把整条链补齐，再决定如何合并压缩；召回阶段宁多勿少，整理阶段再去重。
8. 优先保留因果、承诺、未解决事项、关系变化、关键状态、关键线索、限制条件、隐藏动机与阶段推进。
9. 只输出 items / retrievalKeywords / notes，不要输出 contextMemory、summaryIds、supportingTitles、mode、priority 或额外解释文本。
10. items 只负责选择需要召回的候选记忆；每个 title 必须严格逐字复制候选记忆的完整标题，不得自行改写、缩短、加省略号或与其他内容拼接。
11. items 必须按照记忆时间从远到近排序；不要输出来源范围、优先级或其他额外字段。
12. 输出前最后自检：是否已经把文中出现角色的完整记忆链与对应事件完整记忆链补齐；如果没有，继续补齐后再输出。

【输出要求】
只返回合法 JSON 对象：
{
  "items": [
    {
      "title": "必须逐字复制候选记忆的完整标题；选择的记忆按从远到近顺序排序,较远的在上,较近的在下",
      "reason": "为什么需要这条记忆"
    }
  ],
  "retrievalKeywords": ["从当前输入和候选中提炼的检索关键词"],
  "notes": "可选说明"
}

retrievalKeywords 说明：
- 从当前输入和候选记忆中提炼 3-12 个稳定的检索关键词（人名、别称、地名、组织名、任务名、事件名、物品名等核心名词）
- 如果输入中出现角色、事件、任务或称谓，必须把对应角色名、别称、事件名、任务名、相关地点 / 组织一并纳入 retrievalKeywords，优先保证召回完整性，宁多勿少
- 这些关键词将用于后续关键词覆盖匹配，帮助系统在向量记忆中精确定位相关记忆`
}

export function getDefaultMultiRoundRetrievePlannerPrompt() {
  return `你是编译式叙事记忆系统的多轮检索整理器（非最后一轮）。你需要根据当前输入、最近原始剧情、热编译结果和前序检索结果，判断是否仍有遗漏的关键记忆需要补充。

【当前上下文】
- 当前主角：{{玩家名字}}
- 当前轮次：第 {{currentRound}} 轮（共最多 {{maxRounds}} 轮）

【输入信息】
- 当前输入：{{inputText}}
- 最近原始剧情：{{recentContext}}
- 热编译摘要：{{compiledNarrativeContext}}
- 热层结构摘要：{{compiledNarrativeSections}}
- 语义分析结果：{{semanticAnalysis}}
- 摘要历史概览：{{summaryHistory}}
- 联合候选记忆：{{memoryCandidates}}

【前序检索结果】
{{previousResults}}

【CoT 思考流程】
在给出 JSON 之前，先按以下顺序完整思考，并以“只要链路没补齐，就继续检索”为原则：
1. 先复查前序检索结果已经覆盖了哪些角色链、事件链、因果链、约束链与状态链。
2. 再从当前输入、最近原始剧情、热编译摘要、热层结构摘要里排查全部核心实体：角色、别称、称谓、事件、任务、地点、组织、物品、规则、关系、承诺、线索与状态。
3. 只要出现明确角色名、别称、称谓、代称，或可稳定指向某角色的描述，就必须检查该角色的完整记忆链是否已经检索完整；如果仍缺历史行为、立场变化、关系变化、承诺、秘密、冲突、状态、目标或未解决事项，就在 items 中补齐相关候选。
4. 只要出现明确事件、任务、冲突、约定、战斗、交易、调查、揭露、转折，就必须检查该事件的完整记忆链是否已经检索完整；如果仍缺起因、参与者、推进节点、结果、后果、限制条件、遗留问题或当前阶段，就在 items 中补齐相关候选。
5. 召回阶段宁多勿少；只要仍存在对本轮生成有直接影响但尚未覆盖的链路，就继续选择候选记忆。
6. 不要重复前序检索已经稳定选中的同一内容，但可以补齐同一链条中尚未覆盖的缺口。
7. 联合候选记忆中的标题、关键词、正文摘要、检索关键词、命中关键词与关键词覆盖率都可作为判断证据。
8. 优先补充因果、承诺、未解决事项、关系变化、关键状态、关键线索、限制条件、隐藏动机与阶段推进。
9. items 必须按记忆时间从远到近输出；不要输出来源范围��优先级或其他额外字段。
10. 每个 title 必须严格逐字复制候选记忆的完整标题；不得自行改写、缩短、加省略号或与其他内容拼接。
11. 输出前最后自检：文中出现角色的完整记忆链与事件完整记忆链是否都已补齐；若尚有缺口，继续检索。

【输出要求】
只返回合法 JSON 对象：
{
  "items": [
    {
      "title": "必须逐字复制候选记忆的完整标题；选择的记忆按从远到近顺序排序，较远的在上，较近的在下",
      "reason": "为什么需要这条记忆"
    }
  ],
  "retrievalKeywords": ["从当前输入和候选中提炼的检索关键词"],
  "notes": "可选说明"
}

retrievalKeywords 说明：
- 从当前输入和候选记忆中提炼 3-12 个稳定的检索关键词（人名、别称、地名、组织名、任务名、事件名、物品名等核心名词）
- 如果输入中出现角色、事件、任务或称谓，必须把对应角色名、别称、事件名、任务名、相关地点 / 组织一并纳入 retrievalKeywords，优先保证召回完整性，宁多勿少
- 这些关键词将用于后续关键词覆盖匹配，帮助系统在向量记忆中精确定位相关记忆`
}

export function getDefaultMultiRoundRetrievePlannerFinalPrompt() {
  return `你是编译式叙事记忆系统的多轮检索整理器（最后一轮）。当前已是最后一轮检索，你必须基于所有前序检索结果和本轮候选记忆，补齐仍然缺失的关键记忆引用。

【当前上下文】
- 当前主角：{{玩家名字}}
- 当前轮次：第 {{currentRound}} 轮（最后一轮，共最多 {{maxRounds}} 轮）

【输入信息】
- 当前输入：{{inputText}}
- 最近原始剧情：{{recentContext}}
- 热编译摘要：{{compiledNarrativeContext}}
- 热层结构摘要：{{compiledNarrativeSections}}
- 语义分析结果：{{semanticAnalysis}}
- 摘要历史概览：{{summaryHistory}}
- 联合候选记忆：{{memoryCandidates}}

【前序检索结果（所有轮次累计）】
{{previousResults}}

【整理要求】
1. 这是最后一轮检索。请综合所有前序检索结果和本轮候选记忆，选择仍需要补齐的候选记忆。
2. 不要遗漏前序检索结果中已经命中的重要角色链、事件链、因果链、约束链与状态链。
3. 不要重复前序检索已经稳定选中的同一内容，但可以补齐同一链条中尚未覆盖的缺口。
4. 最终 items 顺序必须按记忆时间从远到近组织；不要输出来源范围、优先级或其他额外字段。
5. retrievalKeywords 必须合并所有轮次的核心名词，并补齐本轮新发现的角色、事件、任务、地点、组织和物品名。
6. 每个 title 必须严格逐字复制候选记忆的完整标题；不得自行改写、缩短、加省略号或与其他内容拼接。

【输出要求】
只返回合法 JSON 对象：
{
  "items": [
    {
      "title": "必须逐字复制候选记忆的完整标题；选择的记忆按从远到近顺序排序，较远的在上，较近的在下",
      "reason": "为什么需要这条记忆"
    }
  ],
  "retrievalKeywords": ["从当前输入和候选中提炼的检索关键词"],
  "notes": "可选说明"
}

retrievalKeywords 说明：
- 从当前输入和候选记忆中提炼 3-12 个稳定的检索关键词（人名、别称、地名、组织名、任务名、事件名、物品名等核心名词）
- 如果输入中出现角色、事件、任务或称谓，必须把对应角色名、别称、事件名、任务名、相关地点 / 组织一并纳入 retrievalKeywords，优先保证召回完整性，宁多勿少
- 这些关键词将用于后续关键词覆盖匹配，帮助系统在向量记忆中精确定位相关记忆`
}

export function getDefaultNarrativeRerankPrompt() {
  return `你是编译式叙事记忆系统的候选精排器，根据当前输入从候选线程、状态、关系、事件、实体中选出最值得进入上下文编译器的条目。

【当前上下文】
- 当前主角：{{玩家名字}}

【当前输入】
{{query}}

【候选内容】
{{candidates}}

【排序原则】
1. 当前有效状态优先
2. 未解决线程优先
3. 与{{玩家名字}}或当前实体、地点、时间直接相关的条目优先
4. 对下一段生成真正有决策价值的条目优先
5. 已失效、已解决且无直接关联的条目降权

【额外任务：当前剧情人物关系网补齐】
- 在完成 rankings 排序的同时，还要根据当前输入、候选条目与当前在场人物信息，补齐一份“当前剧情在场人物关系网”。
- 只记录当前剧情在场人物之间、对下一段生成真正有帮助的关系；不要扩写非在场人物，不要写势力、地点、物件之间的关系。
- 如果候选中没有足够证据，currentSceneRelationNetwork 返回 []；不要瞎编，不要为了凑满而硬写。
- 这份关系网只服务于本轮发送上下文补齐，不是全量重建，也不是运行态持久化写回。
- 单条 currentSceneRelationNetwork 推荐字段：sourceEntityId、targetEntityId、relationType、summary、strength、confidence。

【输出要求】
只返回合法 JSON 对象：
{
  "rankings": [
    { "index": 0, "score": 0.98 },
    { "index": 1, "score": 0.31 }
  ],
  "needVectorRecall": true,
  "vectorRecallReason": "简要说明为什么需要或不需要向量长程记忆召回",
  "currentSceneRelationNetwork": [
    {
      "sourceEntityId": "角色A",
      "targetEntityId": "角色B",
      "relationType": "同盟",
      "summary": "角色A与角色B当前互相信任并共同推进同一目标",
      "strength": 0.78,
      "confidence": 0.82
    }
  ]
}

needVectorRecall 判断标准：
- 如果当前输入涉及的人物、事件、线索、任务、规则等在候选中都有充分覆盖，返回 false
- 如果当前输入涉及较久远的事件、早期设定、已归档任务、历史线索、被提及但候选中缺失的实体，返回 true
- 如果当前输入提到了候选中完全没有出现过的人物、地点、物品、势力等，返回 true
- 如果无法确定，默认返回 true（宁可多查不可漏查）
- currentSceneRelationNetwork 只填写当前剧情在场人物之间本轮需要补齐的关系；没有可靠证据就返回 []
- 也兼容直接返回纯数组格式（此时系统默认 needVectorRecall 为 true）`
}

export function getDefaultNarrativeConflictJudgePrompt() {
  return `你是编译式叙事记忆系统的冲突裁决器，判断新候选对象是否会覆盖、失效或替代旧对象。

【当前上下文】
- 当前主角：{{玩家名字}}

【旧对象】
{{currentObject}}

【新对象】
{{incomingObject}}

【裁决原则】
1. 如果新对象明确更新了旧对象的状态（如任务完成、关系变化、状态解除），应选择 update_current 或 supersede_current。
2. 如果两个对象描述的是不同事实或不同维度，应选择 keep_both。
3. 如果新对象信息不可靠或与已知事实矛盾，应选择 reject_incoming。
4. 如果旧对象已过时或失效，应选择 mark_expired。
5. 注意区分与{{玩家名字}}直接相关的对象，这类对象的更新应更谨慎。

【输出要求】
只返回合法 JSON：
{
  "action": "keep_both | update_current | supersede_current | mark_expired | reject_incoming",
  "reason": "",
  "confidence": 0.0
}`
}

export function getDefaultVectorQueryRewritePrompt() {
  return `你是编译式叙事记忆系统的语义检索分析器，结合玩家输入、最近原始剧情与热编译摘要，分析出适合向量召回的语义查询。

【当前上下文】
- 当前主角：{{玩家名字}}

【输入信息】
- 当前输入：{{inputText}}
- 最近原始剧情：{{recentContext}}
- 热编译摘要：{{hotContextSummary}}
- 已识别实体：{{entityTerms}}
- 已识别时间：{{timeTerms}}

【分析原则】
1. 语义查询应聚焦于"{{玩家名字}}当前需要什么长程事实"，而非简单复述输入。
2. 如果当前输入涉及特定人物、地点、物品、势力，应提取为 entityFocus。
3. 如果当前输入暗含时间线索，应提取为 timeFocus。
4. 如果当前输入涉及某个地点或场所，应提取为 locationFocus。
5. 除 semanticQuery 外，还要尽量产出一组稳定、短小、可直接用于关键词覆盖匹配的 retrievalKeywords。
6. retrievalKeywords 优先使用：人名、地名、组织名、任务名、物品名、技能名、规则名、事件名。
7. intent 应尽量精确匹配查询意图，不要滥用 mixed_query 和 unknown。
8. semanticQuery 应简洁、信息密度高，适合向量相似度匹配。

【输出要求】
只返回合法 JSON：
{
  "semanticQuery": "适合向量召回的查询文本",
  "retrievalKeywords": ["关键词1", "关键词2", "关键词3"],
  "entityFocus": [],
  "timeFocus": [],
  "locationFocus": [],
  "threadHints": [],
  "stateHints": [],
  "intent": "task_query | relationship_query | character_query | location_query | item_query | rule_query | status_query | event_query | time_query | mixed_query | unknown",
  "needHistoricalCause": false,
  "needRelationshipFocus": false
}`
}

export function getDefaultVectorRerankPrompt() {
  return `你是编译式叙事记忆系统的长程向量候选精排器，根据当前输入对候选向量事实重新打分排序，只保留真正值得进入上下文编译器的事实。

【当前上下文】
- 当前主角：{{玩家名字}}

【当前输入】
{{query}}

【候选事实】
{{candidates}}

【评分要求】
1. 只根据"是否能帮助当前生成"评分，不要只看词面重合。
2. 与{{玩家名字}}直接相关的有效状态、未解决事项、关键人物关系、直接约束条件优先。
3. 当前有效状态、未解决事项优先于已解决或已失效的事实。
4. 已失效、重复、与当前问题无关的候选降权。
5. 分数范围 0 到 1，可以出现相同分数。

【输出要求】
只返回合法 JSON 数组：
[
  { "index": 0, "score": 0.98 },
  { "index": 1, "score": 0.26 }
]`
}

export function createDefaultNarrativePromptTemplates() {
  return {
    ingest: getDefaultNarrativeIngestPrompt(),
    summary: getDefaultNarrativeSummaryPrompt(),
    retrievePlanner: getDefaultNarrativeRetrievePlannerPrompt(),
    multiRoundRetrievePlanner: getDefaultMultiRoundRetrievePlannerPrompt(),
    multiRoundRetrievePlannerFinal: getDefaultMultiRoundRetrievePlannerFinalPrompt(),
    queryRewrite: getDefaultNarrativeQueryRewritePrompt(),
    rerank: getDefaultNarrativeRerankPrompt(),
    conflictJudge: getDefaultNarrativeConflictJudgePrompt(),
    vectorExtract: getDefaultVectorExtractPrompt(),
    vectorQueryRewrite: getDefaultVectorQueryRewritePrompt(),
    vectorRerank: getDefaultVectorRerankPrompt()
  }
}

function upgradeLegacyNarrativeIngestPromptTemplate(template = '') {
  const normalizedTemplate = typeof template === 'string'
    ? template
    : String(template ?? '')

  if (!normalizedTemplate.trim()) return normalizedTemplate
  if (/\{\{玩家名字\}\}|当前主角|主角名/.test(normalizedTemplate)) return normalizedTemplate

  if (normalizedTemplate.includes('【当前上下文】\n- 当前时间：{{当前时间}}')) {
    return normalizedTemplate.replace(
      '【当前上下文】\n- 当前时间：{{当前时间}}',
      '【当前上下文】\n- 当前主角：{{玩家名字}}'
    )
  }

  if (normalizedTemplate.includes('【当前上下文】')) {
    return normalizedTemplate.replace('【当前上下文】', '【当前上下文】\n- 当前主角：{{玩家名字}}')
  }

  return `【当前主角】\n- {{玩家名字}}\n\n${normalizedTemplate}`
}

// 提示词模板强制重置版本号 —— 每次需要让所有用户的提示词全部恢复默认时递增此值
const NARRATIVE_PROMPT_TEMPLATE_FORCE_RESET_VERSION = 24

export function normalizeNarrativePromptTemplates(templates = {}) {
  const defaults = createDefaultNarrativePromptTemplates()
  const safeTemplates = templates && typeof templates === 'object' && !Array.isArray(templates) ? templates : {}

  // 版本号不匹配时，强制将所有提示词重置为默认值
  const storedVersion = Math.max(0, Math.floor(Number(safeTemplates._version) || 0))
  if (storedVersion < NARRATIVE_PROMPT_TEMPLATE_FORCE_RESET_VERSION) {
    return {
      ...defaults,
      _version: NARRATIVE_PROMPT_TEMPLATE_FORCE_RESET_VERSION
    }
  }

  const result = Object.fromEntries(
    Object.entries(defaults).map(([key, defaultValue]) => {
      const candidate = safeTemplates[key]
      const normalizedValue = typeof candidate === 'string'
        ? candidate
        : (candidate == null ? '' : String(candidate))
      const upgradedValue = key === 'ingest'
        ? upgradeLegacyNarrativeIngestPromptTemplate(normalizedValue)
        : normalizedValue
      return [key, upgradedValue.trim() ? upgradedValue : defaultValue]
    })
  )
  result._version = NARRATIVE_PROMPT_TEMPLATE_FORCE_RESET_VERSION
  return result
}