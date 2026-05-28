function normalizeString(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  const text = String(value).trim()
  return text || fallback
}

function normalizeMatchText(value) {
  return normalizeString(value, '')
    .toLowerCase()
    .replace(/[`"'“”‘’]/g, '')
    .replace(/\s+/g, '')
}

function uniqueStrings(list = []) {
  return [...new Set((Array.isArray(list) ? list : []).map((item) => normalizeString(item, '')).filter(Boolean))]
}

function createNavigationTarget(id, config = {}) {
  const label = normalizeString(config.label, id)
  const aliases = uniqueStrings([
    label,
    ...(Array.isArray(config.aliases) ? config.aliases : [])
  ])
  const avoidTargets = uniqueStrings(config.avoidTargets || [])
  const matchTerms = uniqueStrings(config.matchTerms || aliases)
  const avoidTerms = uniqueStrings(config.avoidTerms || avoidTargets)

  return {
    id: normalizeString(id, ''),
    label,
    description: normalizeString(config.description, ''),
    categoryKey: normalizeString(config.categoryKey, 'misc'),
    categoryLabel: normalizeString(config.categoryLabel, '其他页面'),
    layer: normalizeString(config.layer, 'page'),
    entryView: normalizeString(config.entryView, ''),
    legacyActionType: normalizeString(config.legacyActionType, ''),
    aliases,
    avoidTargets,
    matchTerms,
    avoidTerms,
    requiresLogin: config.requiresLogin === true,
    tags: uniqueStrings(config.tags || [])
  }
}

export const AGENT_NAVIGATION_TARGETS = [
  createNavigationTarget('start.home', {
    label: '开始界面',
    categoryKey: 'start',
    categoryLabel: '开始页体系',
    layer: 'page',
    entryView: 'start',
    description: '游戏启动后的主标题页面，可从这里进入新游戏、继续游戏、系统设置、账号与公告相关入口。',
    aliases: ['开始页', '开始页面', '主标题', '标题页', '标题界面', '首页', '主界面'],
    avoidTargets: ['系统设置', '公告中心', '登录弹窗', '账户档案', '创意工坊'],
    tags: ['start', 'home']
  }),
  createNavigationTarget('start.settings', {
    label: '开始页系统设置',
    categoryKey: 'start',
    categoryLabel: '开始页体系',
    layer: 'modal',
    entryView: 'start',
    description: '开始界面里打开的系统设置弹窗，用于进入主 API、音效、世界书、预设、主题与文生图等设置。',
    aliases: ['开始页设置', '标题页设置', '开始页系统设置', '主标题设置', '标题界面设置'],
    avoidTargets: ['预设设置', '提示词查看器', '世界地图'],
    tags: ['start', 'settings']
  }),
  createNavigationTarget('start.contact', {
    label: '联系我们',
    categoryKey: 'start',
    categoryLabel: '开始页体系',
    layer: 'modal',
    entryView: 'start',
    description: '开始界面的联系我们面板，包含 Discord 社区与支持链接。',
    aliases: ['联系页面', '联系面板', '联系我们页面', '联系我们面板', '支持页面'],
    avoidTargets: ['公告中心', '账户档案'],
    tags: ['start', 'contact']
  }),
  createNavigationTarget('start.announcement.menu', {
    label: '公告中心菜单',
    categoryKey: 'start',
    categoryLabel: '开始页体系',
    layer: 'modal',
    entryView: 'start',
    description: '公告中心主菜单，里面可继续进入最新公告、创意工坊与 Agent 助手设置。',
    aliases: ['公告中心', '公告菜单', '游戏中心', '公告首页'],
    avoidTargets: ['最新公告详情', '创意工坊', 'Agent 助手设置'],
    tags: ['start', 'announcement']
  }),
  createNavigationTarget('start.announcement.updates', {
    label: '最新公告',
    categoryKey: 'start',
    categoryLabel: '开始页体系',
    layer: 'subview',
    entryView: 'start',
    description: '公告中心中的版本公告与更新日志详情页。',
    aliases: ['公告页', '公告详情', '最新公告页面', '更新日志', '版本公告'],
    avoidTargets: ['公告中心菜单', '创意工坊'],
    tags: ['start', 'announcement', 'updates']
  }),
  createNavigationTarget('start.announcement.agent_settings', {
    label: '公告中心 Agent 设置',
    categoryKey: 'start',
    categoryLabel: '开始页体系',
    layer: 'subview',
    entryView: 'start',
    description: '公告中心中的 Agent 助手设置页，用于调整开始页圣女与游戏内助手的基础配置。',
    aliases: ['公告里的agent设置', '开始页agent设置', '公告中心agent页', 'agent助手设置', '圣女设置页'],
    avoidTargets: ['任务页', '答疑页', '系统设置'],
    tags: ['start', 'announcement', 'agent']
  }),
  createNavigationTarget('start.login', {
    label: '登录弹窗',
    categoryKey: 'account',
    categoryLabel: '账号体系',
    layer: 'modal',
    entryView: 'start',
    description: '开始界面的账号登录/注册弹窗默认登录态页面。',
    aliases: ['登录页', '登录页面', '登录弹窗', '账号登录', '账号页面'],
    avoidTargets: ['注册页', '忘记密码', '账户档案'],
    tags: ['start', 'login']
  }),
  createNavigationTarget('start.login.register', {
    label: '注册页',
    categoryKey: 'account',
    categoryLabel: '账号体系',
    layer: 'subview',
    entryView: 'start',
    description: '登录弹窗中的注册模式，需要邮箱验证码和隐私协议确认。',
    aliases: ['注册页面', '注册模式', '账号注册', '注册弹窗'],
    avoidTargets: ['登录页', '忘记密码', '隐私协议'],
    tags: ['start', 'login', 'register']
  }),
  createNavigationTarget('start.login.forgot_password', {
    label: '忘记密码页',
    categoryKey: 'account',
    categoryLabel: '账号体系',
    layer: 'subview',
    entryView: 'start',
    description: '登录弹窗中的找回密码/重置密码模式。',
    aliases: ['忘记密码', '重置密码', '找回密码', '密码重置页面'],
    avoidTargets: ['登录页', '注册页'],
    tags: ['start', 'login', 'forgot']
  }),
  createNavigationTarget('start.login.privacy', {
    label: '隐私协议弹窗',
    categoryKey: 'account',
    categoryLabel: '账号体系',
    layer: 'modal',
    entryView: 'start',
    description: '注册流程中打开的隐私与服务协议弹窗。',
    aliases: ['隐私协议', '用户协议', '服务协议', '隐私与服务协议'],
    avoidTargets: ['注册页', '登录页'],
    tags: ['start', 'login', 'privacy']
  }),
  createNavigationTarget('start.account.profile', {
    label: '账户档案',
    categoryKey: 'account',
    categoryLabel: '账号体系',
    layer: 'modal',
    entryView: 'start',
    description: '账户档案页的个人信息标签，包含头像、昵称、默认人设与游玩时长。',
    aliases: ['账户页', '账号档案', '账户档案页', '个人信息页', '账户资料'],
    avoidTargets: ['好友页', '装扮商店'],
    requiresLogin: true,
    tags: ['start', 'account', 'profile']
  }),
  createNavigationTarget('start.account.friends.hub', {
    label: '好友中心',
    categoryKey: 'account',
    categoryLabel: '账号体系',
    layer: 'subview',
    entryView: 'start',
    description: '账户档案中的好友中心总览页，可进入搜索、收到的申请、发出的申请、好友列表与聊天。',
    aliases: ['好友页', '异录好友', '好友中心', '通讯录', '好友总览'],
    avoidTargets: ['好友搜索', '好友聊天', '新申请'],
    requiresLogin: true,
    tags: ['start', 'account', 'friends']
  }),
  createNavigationTarget('start.account.friends.search', {
    label: '好友搜索',
    categoryKey: 'account',
    categoryLabel: '账号体系',
    layer: 'subview',
    entryView: 'start',
    description: '账户档案中的好友搜索页，可按 UID 或名称搜索联系人。',
    aliases: ['搜索好友', '好友搜索页', '联系人搜索', '搜索联系人'],
    avoidTargets: ['好友中心', '好友聊天'],
    requiresLogin: true,
    tags: ['start', 'account', 'friends', 'search']
  }),
  createNavigationTarget('start.account.friends.incoming', {
    label: '收到的好友申请',
    categoryKey: 'account',
    categoryLabel: '账号体系',
    layer: 'subview',
    entryView: 'start',
    description: '账户档案中的收到申请页，用于处理别人发来的好友申请。',
    aliases: ['收到的申请', '新申请', '待处理好友申请', '入站好友申请'],
    avoidTargets: ['发出的申请', '好友聊天'],
    requiresLogin: true,
    tags: ['start', 'account', 'friends', 'incoming']
  }),
  createNavigationTarget('start.account.friends.outgoing', {
    label: '发出的好友申请',
    categoryKey: 'account',
    categoryLabel: '账号体系',
    layer: 'subview',
    entryView: 'start',
    description: '账户档案中的发出申请页，用于查看自己正在等待回应的好友申请。',
    aliases: ['发出的申请', '我的申请', '已发送申请', '出站好友申请'],
    avoidTargets: ['收到的申请', '好友聊天'],
    requiresLogin: true,
    tags: ['start', 'account', 'friends', 'outgoing']
  }),
  createNavigationTarget('start.account.friends.list', {
    label: '好友列表',
    categoryKey: 'account',
    categoryLabel: '账号体系',
    layer: 'subview',
    entryView: 'start',
    description: '账户档案中的好友列表页，可查看已添加好友并进入聊天。',
    aliases: ['我的好友', '好友列表', '通讯录列表'],
    avoidTargets: ['好友搜索', '好友聊天'],
    requiresLogin: true,
    tags: ['start', 'account', 'friends', 'list']
  }),
  createNavigationTarget('start.account.friends.chat', {
    label: '好友聊天',
    categoryKey: 'account',
    categoryLabel: '账号体系',
    layer: 'subview',
    entryView: 'start',
    description: '账户档案中的好友传音聊天页，只显示单个好友会话。',
    aliases: ['聊天页', '好友聊天页', '传音聊天', '私聊页面'],
    avoidTargets: ['好友中心', '好友搜索', '账户资料'],
    requiresLogin: true,
    tags: ['start', 'account', 'friends', 'chat']
  }),
  createNavigationTarget('start.workshop.market', {
    label: '创意工坊市场',
    categoryKey: 'workshop',
    categoryLabel: '工坊体系',
    layer: 'modal',
    entryView: 'start',
    description: '创意工坊默认浏览页，用于搜索、筛选、预览和导入玩家作品。',
    aliases: ['创意工坊', '工坊页', '工坊市场', '浏览工坊', '工坊首页'],
    avoidTargets: ['我的作品', '上传作品', '作品预览'],
    requiresLogin: true,
    tags: ['start', 'workshop', 'market']
  }),
  createNavigationTarget('start.workshop.my_items', {
    label: '我的作品',
    categoryKey: 'workshop',
    categoryLabel: '工坊体系',
    layer: 'subview',
    entryView: 'start',
    description: '创意工坊中的我的作品页，用于管理自己上传的资源。',
    aliases: ['我的作品页', '我上传的作品', '工坊我的作品'],
    avoidTargets: ['创意工坊市场', '上传作品', '作品预览'],
    requiresLogin: true,
    tags: ['start', 'workshop', 'my_items']
  }),
  createNavigationTarget('start.workshop.upload', {
    label: '上传作品弹窗',
    categoryKey: 'workshop',
    categoryLabel: '工坊体系',
    layer: 'modal',
    entryView: 'start',
    description: '创意工坊中的上传/修改作品弹窗，用于选择资源、填写标题分类并上传。',
    aliases: ['上传作品', '发布作品', '上传弹窗', '工坊上传窗口'],
    avoidTargets: ['创意工坊市场', '作品预览'],
    requiresLogin: true,
    tags: ['start', 'workshop', 'upload']
  }),
  createNavigationTarget('start.workshop.preview', {
    label: '作品预览',
    categoryKey: 'workshop',
    categoryLabel: '工坊体系',
    layer: 'modal',
    entryView: 'start',
    description: '创意工坊中的作品预览弹窗，用于查看资源详情并导入。',
    aliases: ['预览作品', '作品预览页', '工坊预览', '资源预览'],
    avoidTargets: ['上传作品', '我的作品'],
    requiresLogin: true,
    tags: ['start', 'workshop', 'preview']
  }),
  createNavigationTarget('start.cosmetics.avatar_frame', {
    label: '装扮商店-头像框',
    categoryKey: 'cosmetics',
    categoryLabel: '装扮商店',
    layer: 'modal',
    entryView: 'start',
    description: '装扮商店中的头像框页签。',
    aliases: ['装扮商店', '头像框商店', '商店头像框', '装扮页'],
    avoidTargets: ['动态头像', '聊天气泡', '我的装扮'],
    requiresLogin: true,
    tags: ['start', 'cosmetics', 'avatar_frame']
  }),
  createNavigationTarget('start.cosmetics.avatar', {
    label: '装扮商店-动态头像',
    categoryKey: 'cosmetics',
    categoryLabel: '装扮商店',
    layer: 'subview',
    entryView: 'start',
    description: '装扮商店中的动态头像页签。',
    aliases: ['动态头像商店', '商店动态头像', '头像商店'],
    avoidTargets: ['头像框', '聊天气泡', '我的装扮'],
    requiresLogin: true,
    tags: ['start', 'cosmetics', 'avatar']
  }),
  createNavigationTarget('start.cosmetics.chat_bubble', {
    label: '装扮商店-聊天气泡',
    categoryKey: 'cosmetics',
    categoryLabel: '装扮商店',
    layer: 'subview',
    entryView: 'start',
    description: '装扮商店中的聊天气泡页签。',
    aliases: ['聊天气泡商店', '商店聊天气泡', '气泡商店'],
    avoidTargets: ['头像框', '动态头像', '我的装扮'],
    requiresLogin: true,
    tags: ['start', 'cosmetics', 'chat_bubble']
  }),
  createNavigationTarget('start.cosmetics.my_cosmetics', {
    label: '装扮商店-我的装扮',
    categoryKey: 'cosmetics',
    categoryLabel: '装扮商店',
    layer: 'subview',
    entryView: 'start',
    description: '装扮商店中的我的装扮页签，用于装备或卸下已拥有的装扮。',
    aliases: ['我的装扮', '已拥有装扮', '装备页', '装扮背包'],
    avoidTargets: ['头像框', '动态头像', '聊天气泡'],
    requiresLogin: true,
    tags: ['start', 'cosmetics', 'my_items']
  }),
  createNavigationTarget('start.dlc.library', {
    label: 'DLC 藏书阁',
    categoryKey: 'start',
    categoryLabel: '开始页体系',
    layer: 'page',
    entryView: 'dlc-library',
    description: '开始界面的 DLC 藏书阁页面，可读取书架列表、创建、删除、导入、导出、应用和进入编辑。',
    aliases: ['dlc藏书阁', 'dlc书架', 'dlc页面', 'dlc管理', '篇章书架'],
    avoidTargets: ['DLC 编辑工坊', '开始界面', '创意工坊'],
    tags: ['start', 'dlc', 'library']
  }),
  createNavigationTarget('start.dlc.editor', {
    label: 'DLC 编辑工坊',
    categoryKey: 'start',
    categoryLabel: '开始页体系',
    layer: 'page',
    entryView: 'dlc-editor',
    description: 'DLC 的编辑工坊页面，用于查看和编辑当前选中的 DLC。',
    aliases: ['dlc编辑器', 'dlc编辑工坊', '篇章编辑器', 'dlc工坊'],
    avoidTargets: ['DLC 藏书阁', '开始界面'],
    tags: ['start', 'dlc', 'editor']
  }),
  createNavigationTarget('start.dlc.library', {
    label: 'DLC 藏书阁',
    categoryKey: 'start',
    categoryLabel: '开始页体系',
    layer: 'page',
    entryView: 'dlc-library',
    description: '开始界面的 DLC 藏书阁页面，可读取书架列表、创建、删除、导入、导出、应用和进入编辑。',
    aliases: ['dlc藏书阁', 'dlc书架', 'dlc页面', 'dlc管理', '篇章书架'],
    avoidTargets: ['DLC 编辑工坊', '开始界面', '创意工坊'],
    tags: ['start', 'dlc', 'library']
  }),
  createNavigationTarget('start.dlc.editor', {
    label: 'DLC 编辑工坊',
    categoryKey: 'start',
    categoryLabel: '开始页体系',
    layer: 'page',
    entryView: 'dlc-editor',
    description: 'DLC 的编辑工坊页面，用于查看和编辑当前选中的 DLC。',
    aliases: ['dlc编辑器', 'dlc编辑工坊', '篇章编辑器', 'dlc工坊'],
    avoidTargets: ['DLC 藏书阁', '开始界面'],
    tags: ['start', 'dlc', 'editor']
  }),
  createNavigationTarget('save.selection', {
    label: '存档选择',
    categoryKey: 'save',
    categoryLabel: '存档体系',
    layer: 'page',
    entryView: 'save-selection',
    description: '继续游戏时的存档选择页，可读取、删除、导入、导出并同步云存档。',
    aliases: ['存档页', '存档页面', '读档页', '读取存档', '选择存档'],
    avoidTargets: ['开始界面', '新建游戏'],
    tags: ['save', 'selection']
  }),
  createNavigationTarget('create.difficulty', {
    label: '难度选择',
    categoryKey: 'create',
    categoryLabel: '创建流程',
    layer: 'page',
    entryView: 'difficulty-select',
    description: '新游戏创建流程的难度选择页。',
    legacyActionType: 'open_new_game_creation',
    aliases: ['难度页', '难度页面', '新建游戏难度'],
    tags: ['create', 'difficulty']
  }),
  createNavigationTarget('create.character', {
    label: '角色登记',
    categoryKey: 'create',
    categoryLabel: '创建流程',
    layer: 'page',
    entryView: 'character-registration',
    description: '新游戏创建流程的角色登记页。',
    aliases: ['角色页', '角色注册', '角色信息页'],
    tags: ['create', 'character']
  }),
  createNavigationTarget('create.era', {
    label: '时代选择',
    categoryKey: 'create',
    categoryLabel: '创建流程',
    layer: 'page',
    entryView: 'era-selection',
    description: '新游戏创建流程的时代选择页。',
    aliases: ['时代页', '时代页面'],
    tags: ['create', 'era']
  }),
  createNavigationTarget('create.race', {
    label: '种族选择',
    categoryKey: 'create',
    categoryLabel: '创建流程',
    layer: 'page',
    entryView: 'race-selection',
    description: '新游戏创建流程的种族选择页。',
    aliases: ['种族页', '种族页面'],
    tags: ['create', 'race']
  }),
  createNavigationTarget('create.talent', {
    label: '天赋选择',
    categoryKey: 'create',
    categoryLabel: '创建流程',
    layer: 'page',
    entryView: 'talent-selection',
    description: '新游戏创建流程的天赋选择页。',
    aliases: ['天赋页', '天赋页面'],
    tags: ['create', 'talent']
  }),
  createNavigationTarget('create.birthplace', {
    label: '出生地选择',
    categoryKey: 'create',
    categoryLabel: '创建流程',
    layer: 'page',
    entryView: 'birthplace-selection',
    description: '新游戏创建流程的出生地选择页。',
    aliases: ['出生地页', '出生地页面'],
    tags: ['create', 'birthplace']
  }),
  createNavigationTarget('create.experience_mode', {
    label: '经历模式选择',
    categoryKey: 'create',
    categoryLabel: '创建流程',
    layer: 'page',
    entryView: 'experience-mode-selection',
    description: '新游戏创建流程的经历模式选择页。',
    aliases: ['经历模式页', '人生经历模式', '经历选择'],
    tags: ['create', 'experience_mode']
  }),
  createNavigationTarget('create.birth_init', {
    label: '出生初始化',
    categoryKey: 'create',
    categoryLabel: '创建流程',
    layer: 'page',
    entryView: 'birth-initialization',
    description: '个人经历模式下的出生初始化页。',
    aliases: ['出生初始化页', '人生故事页', '个人经历页'],
    tags: ['create', 'birth_init']
  }),
  createNavigationTarget('create.generated_experience', {
    label: '生成经历编辑',
    categoryKey: 'create',
    categoryLabel: '创建流程',
    layer: 'page',
    entryView: 'generated-experience-editor',
    description: 'AI 生成经历模式下的经历编辑页。',
    aliases: ['生成经历页', '生成经历编辑页', 'ai人生经历页'],
    tags: ['create', 'generated_experience']
  }),
  createNavigationTarget('create.era.pack_manager', {
    label: '时代选择-时代表管理',
    categoryKey: 'create',
    categoryLabel: '创建流程',
    layer: 'modal',
    entryView: 'era-selection',
    description: '时代选择页中打开的时代表管理弹窗，用于切换、导入、编辑时代包。',
    aliases: ['时代包管理', '时代选择时代表管理', '创建流程时代表管理', '时代选择里的时代表管理'],
    avoidTargets: ['主游戏时代表管理', '全局时代表管理'],
    tags: ['create', 'era', 'pack_manager']
  }),
  createNavigationTarget('create.race.pack_manager', {
    label: '种族选择-种族包管理',
    categoryKey: 'create',
    categoryLabel: '创建流程',
    layer: 'modal',
    entryView: 'race-selection',
    description: '种族选择页中的种族包管理弹窗，可切换、导出、编辑和删除种族包。',
    aliases: ['种族包管理', '种族选择种族包管理', '创建流程种族包管理'],
    avoidTargets: ['种族包全局管理', '种族详情'],
    tags: ['create', 'race', 'pack_manager']
  }),
  createNavigationTarget('create.race.pack_editor', {
    label: '种族选择-种族包编辑',
    categoryKey: 'create',
    categoryLabel: '创建流程',
    layer: 'modal',
    entryView: 'race-selection',
    description: '种族选择页中的种族包编辑器，用于新建或修改种族包信息。',
    aliases: ['种族包编辑', '编辑种族包', '新建种族包', '种族包编辑器'],
    avoidTargets: ['种族编辑', '种族详情'],
    tags: ['create', 'race', 'pack_editor']
  }),
  createNavigationTarget('create.talent.pack_manager', {
    label: '天赋选择-天赋包管理',
    categoryKey: 'create',
    categoryLabel: '创建流程',
    layer: 'modal',
    entryView: 'talent-selection',
    description: '天赋选择页中的天赋包管理弹窗，可切换、导出、编辑和删除天赋包。',
    aliases: ['天赋包管理', '天赋选择天赋包管理', '创建流程天赋包管理'],
    avoidTargets: ['天赋详情', '技能页'],
    tags: ['create', 'talent', 'pack_manager']
  }),
  createNavigationTarget('create.talent.pack_editor', {
    label: '天赋选择-天赋包编辑',
    categoryKey: 'create',
    categoryLabel: '创建流程',
    layer: 'modal',
    entryView: 'talent-selection',
    description: '天赋选择页中的天赋包编辑器，用于新建或修改天赋包信息。',
    aliases: ['天赋包编辑', '编辑天赋包', '新建天赋包', '天赋包编辑器'],
    avoidTargets: ['天赋编辑', '天赋详情'],
    tags: ['create', 'talent', 'pack_editor']
  }),
  createNavigationTarget('create.birthplace.map_manager', {
    label: '出生地选择-地图包管理',
    categoryKey: 'create',
    categoryLabel: '创建流程',
    layer: 'modal',
    entryView: 'birthplace-selection',
    description: '出生地选择页中的地图包管理弹窗，用于切换地图包后重新选择出生地。',
    aliases: ['出生地地图包管理', '出生地地图管理', '出生地选择地图包', '创建流程地图包管理'],
    avoidTargets: ['世界地图', '地图包全局管理'],
    tags: ['create', 'birthplace', 'map_manager']
  }),
  createNavigationTarget('game.main', {
    label: '主游戏界面',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'page',
    entryView: 'game-main',
    description: '进入存档后看到的主游戏界面。',
    aliases: ['游戏主页', '游戏主界面', '游戏运行页', '正文主界面'],
    avoidTargets: ['提示词查看器', '世界地图', '记忆系统', '变量系统'],
    tags: ['game', 'main']
  }),
  createNavigationTarget('game.prompt_viewer', {
    label: '提示词查看器',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'modal',
    entryView: 'game-main',
    legacyActionType: 'open_prompt_viewer',
    description: '游戏内左上角提示词查看器，用于查看当前运行提示词，不是预设设置。',
    aliases: ['提示词页', '提示词页面', '查看提示词', '当前提示词', '运行提示词', 'api提示词', 'prompt页面'],
    avoidTargets: ['预设设置', '提示词模板', '预设包'],
    tags: ['game', 'prompt']
  }),
  createNavigationTarget('game.world_map', {
    label: '世界地图',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'modal',
    entryView: 'game-main',
    legacyActionType: 'open_world_map',
    description: '游戏内右上角世界地图，用于查看当前存档地图，不是地图包管理。',
    aliases: ['世界地图页', '地图页', '当前地图', '地图界面'],
    avoidTargets: ['地图包管理', '地图包', '资源包'],
    tags: ['game', 'map']
  }),
  createNavigationTarget('game.memory', {
    label: '记忆系统',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'modal',
    entryView: 'game-main',
    legacyActionType: 'open_memory_settings',
    description: '游戏内记忆系统面板。',
    aliases: ['记忆页', '记忆面板', '记忆系统页'],
    tags: ['game', 'memory']
  }),
  createNavigationTarget('game.variable', {
    label: '变量系统',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'modal',
    entryView: 'game-main',
    legacyActionType: 'open_variable_settings',
    description: '游戏内变量系统面板。',
    aliases: ['变量页', '变量面板', '变量系统页'],
    tags: ['game', 'variable']
  }),
  createNavigationTarget('game.story_editor', {
    label: '正文编辑器',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'modal',
    entryView: 'game-main',
    legacyActionType: 'open_story_editor',
    description: '游戏内正文编辑器，用于定位并编辑某条正文消息。',
    aliases: ['正文编辑', '编辑正文', '消息编辑器', '修改正文页面'],
    tags: ['game', 'story_editor']
  }),
  createNavigationTarget('game.adventure_book', {
    label: '冒险纪行',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'subview',
    entryView: 'game-main',
    description: '主游戏界面中央书本展开后的冒险纪行主内容页，是玩家面板、人物详情与正文列表的上层入口。',
    aliases: ['书页', '书本页面', '冒险书', '主书页', '纪行页面'],
    avoidTargets: ['玩家面板', '人物详情', '正文编辑器'],
    tags: ['game', 'book']
  }),
  createNavigationTarget('game.player_sheet.attributes', {
    label: '玩家面板-能力',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'subview',
    entryView: 'game-main',
    description: '冒险纪行中的玩家面板能力页，用于查看角色属性与基础信息。',
    aliases: ['玩家面板', '玩家属性页', '角色能力页', '主角属性'],
    avoidTargets: ['人物详情', '人物背包'],
    tags: ['game', 'player_sheet', 'attributes']
  }),
  createNavigationTarget('game.player_sheet.inventory', {
    label: '玩家面板-道具',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'subview',
    entryView: 'game-main',
    description: '冒险纪行中的玩家面板道具页。',
    aliases: ['玩家背包', '玩家道具', '主角背包', '玩家物品页'],
    avoidTargets: ['人物详情背包', '装备页'],
    tags: ['game', 'player_sheet', 'inventory']
  }),
  createNavigationTarget('game.player_sheet.talents', {
    label: '玩家面板-技能',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'subview',
    entryView: 'game-main',
    description: '冒险纪行中的玩家面板技能/赋能页。',
    aliases: ['玩家技能页', '主角技能', '玩家赋能', '玩家天赋页'],
    avoidTargets: ['人物详情赋能', '装备页'],
    tags: ['game', 'player_sheet', 'talents']
  }),
  createNavigationTarget('game.player_sheet.equipment', {
    label: '玩家面板-装备',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'subview',
    entryView: 'game-main',
    description: '冒险纪行中的玩家面板装备页。',
    aliases: ['玩家装备页', '主角装备', '玩家穿戴'],
    avoidTargets: ['人物详情装备', '玩家设置页'],
    tags: ['game', 'player_sheet', 'equipment']
  }),
  createNavigationTarget('game.player_sheet.settings', {
    label: '玩家面板-设置',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'subview',
    entryView: 'game-main',
    description: '冒险纪行中的玩家面板设置页。',
    aliases: ['玩家设置页', '主角设置', '角色设置页'],
    avoidTargets: ['人物详情设置', '系统设置'],
    tags: ['game', 'player_sheet', 'settings']
  }),
  createNavigationTarget('game.character_detail.attributes', {
    label: '人物详情-能力',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'subview',
    entryView: 'game-main',
    description: '冒险纪行中的人物详情能力页，用于查看指定角色/NPC 的属性与基础资料。',
    aliases: ['人物详情', '角色详情', 'npc详情', '人物属性页'],
    avoidTargets: ['玩家面板', '人物背包'],
    tags: ['game', 'character_detail', 'attributes']
  }),
  createNavigationTarget('game.character_detail.inventory', {
    label: '人物详情-背包',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'subview',
    entryView: 'game-main',
    description: '冒险纪行中的人物详情背包页。',
    aliases: ['人物背包', '角色背包', 'npc背包', '人物物品页'],
    avoidTargets: ['玩家背包', '人物装备页'],
    tags: ['game', 'character_detail', 'inventory']
  }),
  createNavigationTarget('game.character_detail.talents', {
    label: '人物详情-赋能',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'subview',
    entryView: 'game-main',
    description: '冒险纪行中的人物详情赋能页。',
    aliases: ['人物赋能', '角色赋能', 'npc技能页', '人物天赋页'],
    avoidTargets: ['玩家技能页', '人物装备页'],
    tags: ['game', 'character_detail', 'talents']
  }),
  createNavigationTarget('game.character_detail.equipment', {
    label: '人物详情-装备',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'subview',
    entryView: 'game-main',
    description: '冒险纪行中的人物详情装备页。',
    aliases: ['人物装备页', '角色装备', 'npc装备', '人物穿戴'],
    avoidTargets: ['玩家装备页', '人物设置页'],
    tags: ['game', 'character_detail', 'equipment']
  }),
  createNavigationTarget('game.character_detail.secrets', {
    label: '人物详情-秘闻',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'subview',
    entryView: 'game-main',
    description: '冒险纪行中的人物详情秘闻页，用于查看角色秘密、经历与相关隐藏信息。',
    aliases: ['人物秘闻', '角色秘闻', 'npc秘闻', '人物秘密页'],
    avoidTargets: ['玩家设置页', '人物设置页'],
    tags: ['game', 'character_detail', 'secrets']
  }),
  createNavigationTarget('game.character_detail.settings', {
    label: '人物详情-设置',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'subview',
    entryView: 'game-main',
    description: '冒险纪行中的人物详情设置页。',
    aliases: ['人物设置页', '角色设置页', 'npc设置'],
    avoidTargets: ['玩家设置页', '系统设置'],
    tags: ['game', 'character_detail', 'settings']
  }),
  createNavigationTarget('settings.home', {
    label: '系统设置大厅',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'page',
    entryView: 'settings',
    legacyActionType: 'open_settings',
    description: '系统设置的首页大厅。',
    aliases: ['设置页', '设置大厅', '系统设置'],
    avoidTargets: ['主 API 设置', '预设设置', '文生图设置'],
    tags: ['settings', 'home']
  }),
  createNavigationTarget('settings.api.provider', {
    label: '主 API 设置',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'settings',
    legacyActionType: 'open_api_settings',
    description: '系统设置中的主 API 配置页。',
    aliases: ['api设置', '主api设置', '模型设置', '接口设置'],
    avoidTargets: ['任务编排', '任务调度'],
    tags: ['settings', 'api']
  }),
  createNavigationTarget('settings.api.task_order', {
    label: '任务编排',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'settings',
    legacyActionType: 'open_task_order',
    description: '主 API 设置里的任务编排子页。',
    aliases: ['执行顺序', '调用顺序', '任务顺序', '任务编排页'],
    avoidTargets: ['任务调度', '主 API 设置'],
    tags: ['settings', 'api', 'task_order']
  }),
  createNavigationTarget('settings.api.task_run', {
    label: '任务调度',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'settings',
    legacyActionType: 'open_task_run_settings',
    description: '主 API 设置里的任务调度子页。',
    aliases: ['任务运行', '运行设置', '任务调度页'],
    avoidTargets: ['任务编排', '主 API 设置'],
    tags: ['settings', 'api', 'task_run']
  }),
  createNavigationTarget('settings.sound', {
    label: '音效设置',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'settings',
    legacyActionType: 'open_sound_settings',
    description: '系统设置中的音效设置页。',
    aliases: ['声音设置', '音量设置', 'bgm设置'],
    tags: ['settings', 'sound']
  }),
  createNavigationTarget('settings.worldbook.list', {
    label: '世界书设置',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'settings',
    legacyActionType: 'open_worldbook_settings',
    description: '系统设置中的世界书设置列表页。',
    aliases: ['世界书页', '世界书设置页', '世界书列表'],
    avoidTargets: ['世界书条目详情'],
    tags: ['settings', 'worldbook']
  }),
  createNavigationTarget('settings.worldbook.detail', {
    label: '世界书条目详情',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'settings',
    description: '世界书设置中的单个包/条目详情视图。',
    aliases: ['世界书详情', '世界书条目页', '世界书编辑页'],
    avoidTargets: ['世界书设置列表'],
    tags: ['settings', 'worldbook', 'detail']
  }),
  createNavigationTarget('settings.preset.prompts', {
    label: '预设设置',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'settings',
    legacyActionType: 'open_preset_settings',
    description: '系统设置中的预设设置页，用于管理预设模板与参数，不是运行提示词查看器。',
    aliases: ['预设页', '预设页面', '预设设置页', '提示词模板', '预设模板'],
    avoidTargets: ['提示词查看器', '运行提示词'],
    tags: ['settings', 'preset', 'prompts']
  }),
  createNavigationTarget('settings.preset.regex', {
    label: '预设 Regex 页',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'settings',
    description: '预设设置中的 Regex/脚本标签页。',
    aliases: ['预设regex', '正则设置', '预设脚本页'],
    avoidTargets: ['预设提示词页'],
    tags: ['settings', 'preset', 'regex']
  }),
  createNavigationTarget('settings.theme', {
    label: '主题设置',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'settings',
    legacyActionType: 'open_theme_settings',
    description: '系统设置中的主题设置页。',
    aliases: ['主题页', '主题页面', '界面主题'],
    tags: ['settings', 'theme']
  }),
  createNavigationTarget('settings.image_gen', {
    label: '文生图设置',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'settings',
    legacyActionType: 'open_image_gen_settings',
    description: '系统设置中的文生图设置页。',
    aliases: ['生图设置', '图片生成设置', '图像生成设置'],
    tags: ['settings', 'image_gen']
  }),
  createNavigationTarget('settings.image_gen.gallery', {
    label: '文生图设置-图片画廊',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'modal',
    entryView: 'settings',
    description: '文生图设置中的图片画廊，用于查看已生成图片任务。',
    aliases: ['图片画廊', '生图画廊', '文生图画廊', '生成图片列表'],
    avoidTargets: ['图片全屏预览', '文生图设置主页'],
    tags: ['settings', 'image_gen', 'gallery']
  }),
  createNavigationTarget('settings.image_gen.preview', {
    label: '文生图设置-全屏预览',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'modal',
    entryView: 'settings',
    description: '文生图设置中的图片全屏预览。',
    aliases: ['图片预览', '全屏预览', '查看大图', '预览大图'],
    avoidTargets: ['图片画廊', '文生图设置主页'],
    tags: ['settings', 'image_gen', 'preview']
  }),
  createNavigationTarget('game.npc_interaction.dialog', {
    label: '人物互动',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'modal',
    entryView: 'game-main',
    description: '人物详情中打开的人物互动主弹窗，可翻页查看互动记录并继续交流。',
    aliases: ['人物互动', 'npc互动', '互动页', '和角色互动', '互动弹窗'],
    avoidTargets: ['人物详情', '互动日志', '互动提示词'],
    tags: ['game', 'npc_interaction', 'dialog']
  }),
  createNavigationTarget('game.npc_interaction.prompts', {
    label: '人物互动-提示词设置',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'subview',
    entryView: 'game-main',
    description: '人物互动设置中的提示词页，用于管理 NPC 互动预设与配置。',
    aliases: ['互动提示词', 'npc互动提示词', '人物互动设置', '互动预设'],
    avoidTargets: ['互动日志', '人物详情'],
    tags: ['game', 'npc_interaction', 'prompts']
  }),
  createNavigationTarget('game.npc_interaction.logs', {
    label: '人物互动-日志',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'subview',
    entryView: 'game-main',
    description: '人物互动设置中的日志页，用于查看互动日志与人物事迹提炼。',
    aliases: ['互动日志', 'npc互动日志', '人物互动记录', '互动记录页'],
    avoidTargets: ['互动提示词', '人物详情'],
    tags: ['game', 'npc_interaction', 'logs']
  }),
  createNavigationTarget('game.npc_interaction.chronicle_range', {
    label: '人物互动-提炼范围',
    categoryKey: 'game',
    categoryLabel: '游戏运行界面',
    layer: 'modal',
    entryView: 'game-main',
    description: '人物互动设置中的提炼范围弹窗，用于选择日志区间并提炼人物事迹。',
    aliases: ['互动提炼范围', '人物事迹提炼范围', '互动日志提炼', '提炼范围弹窗'],
    avoidTargets: ['互动日志', '互动提示词'],
    tags: ['game', 'npc_interaction', 'chronicle_range']
  }),
  createNavigationTarget('settings.variable.variables', {
    label: '变量系统-变量页',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'game-main',
    legacyActionType: 'open_variable_settings',
    description: '变量系统中的变量列表页。',
    aliases: ['变量系统页', '变量页', '变量列表'],
    avoidTargets: ['变量提示词', '角色详情'],
    tags: ['settings', 'variable']
  }),
  createNavigationTarget('settings.variable.prompts', {
    label: '变量系统-提示词页',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'game-main',
    description: '变量系统中的提示词/预设页。',
    aliases: ['变量提示词', '变量预设页', '变量系统提示词'],
    avoidTargets: ['变量列表', '预设设置'],
    tags: ['settings', 'variable', 'prompts']
  }),
  createNavigationTarget('settings.variable.characters', {
    label: '变量系统-角色列表',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'game-main',
    description: '变量系统中的角色列表页。',
    aliases: ['变量角色页', '角色列表页', '变量人物页'],
    avoidTargets: ['角色详情'],
    tags: ['settings', 'variable', 'characters']
  }),
  createNavigationTarget('settings.variable.character_detail', {
    label: '变量系统-角色详情',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'game-main',
    description: '变量系统中的单个角色详情编辑页。',
    aliases: ['变量角色详情', '角色详情页', '人物详情页'],
    avoidTargets: ['角色列表'],
    tags: ['settings', 'variable', 'character_detail']
  }),
  createNavigationTarget('settings.memory', {
    label: '记忆系统设置',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'game-main',
    legacyActionType: 'open_memory_settings',
    description: '游戏内记忆系统设置页。',
    aliases: ['记忆设置', '记忆页', '记忆系统页'],
    tags: ['settings', 'memory']
  }),
  createNavigationTarget('settings.memory.prompt_vars', {
    label: '记忆系统-提示词变量说明',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'game-main',
    description: '记忆系统中的提示词变量说明弹窗。',
    aliases: ['记忆变量说明', '记忆提示词变量', '提示词变量说明'],
    avoidTargets: ['记忆系统设置'],
    tags: ['settings', 'memory', 'prompt_vars']
  }),
  createNavigationTarget('settings.memory.manual_merge', {
    label: '记忆系统-手动合并',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'game-main',
    description: '记忆系统中的手动合并弹窗。',
    aliases: ['手动合并记忆', '记忆手动合并'],
    avoidTargets: ['记忆系统设置'],
    tags: ['settings', 'memory', 'manual_merge']
  }),
  createNavigationTarget('settings.world_map.view', {
    label: '世界地图视图',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'game-main',
    legacyActionType: 'open_world_map',
    description: '游戏内世界地图默认视图。',
    aliases: ['世界地图', '地图视图', '地图页'],
    avoidTargets: ['世界演化设置', '地图包管理'],
    tags: ['settings', 'world_map']
  }),
  createNavigationTarget('settings.world_map.evolution', {
    label: '世界演化设置',
    categoryKey: 'settings',
    categoryLabel: '系统设置',
    layer: 'subview',
    entryView: 'game-main',
    description: '世界地图中的世界演化设置页。',
    aliases: ['世界演化', '地图演化设置', '世界演化设置页'],
    avoidTargets: ['世界地图视图'],
    tags: ['settings', 'world_map', 'evolution']
  }),
  createNavigationTarget('manager.era.list', {
    label: '时代表管理',
    categoryKey: 'manager',
    categoryLabel: '管理器',
    layer: 'page',
    entryView: 'game-main',
    legacyActionType: 'open_era_manager',
    description: '时代表管理器页面。',
    aliases: ['时代表页', '时代管理', '时代包管理'],
    tags: ['manager', 'era']
  }),
  createNavigationTarget('manager.era.create_pack', {
    label: '创建时代表',
    categoryKey: 'manager',
    categoryLabel: '管理器',
    layer: 'modal',
    entryView: 'game-main',
    description: '时代表管理中的创建时代表弹窗。',
    aliases: ['新建时代表', '创建时代包'],
    tags: ['manager', 'era', 'create_pack']
  }),
  createNavigationTarget('manager.era.edit_entry', {
    label: '编辑时代条目',
    categoryKey: 'manager',
    categoryLabel: '管理器',
    layer: 'modal',
    entryView: 'game-main',
    description: '时代表管理中的时代条目编辑弹窗。',
    aliases: ['添加时代条目', '编辑时代', '时代编辑页'],
    tags: ['manager', 'era', 'edit_entry']
  }),
  createNavigationTarget('manager.era.ai_generate', {
    label: 'AI生成时代',
    categoryKey: 'manager',
    categoryLabel: '管理器',
    layer: 'modal',
    entryView: 'game-main',
    description: '时代表管理中的 AI 生成时代弹窗。',
    aliases: ['ai时代生成', '生成时代'],
    tags: ['manager', 'era', 'ai_generate']
  }),
  createNavigationTarget('manager.era.delete_confirm', {
    label: '删除时代表确认',
    categoryKey: 'manager',
    categoryLabel: '管理器',
    layer: 'modal',
    entryView: 'game-main',
    description: '时代表管理中的删除确认弹窗。',
    aliases: ['删除时代表', '时代删除确认'],
    tags: ['manager', 'era', 'delete_confirm']
  }),
  createNavigationTarget('manager.map.list', {
    label: '地图包管理',
    categoryKey: 'manager',
    categoryLabel: '管理器',
    layer: 'page',
    entryView: 'game-main',
    legacyActionType: 'open_map_manager',
    description: '地图包管理器页面，用于导入或编辑地图包，不是当前世界地图。',
    aliases: ['地图包页', '地图包管理页', '地图资源包管理'],
    avoidTargets: ['世界地图'],
    tags: ['manager', 'map']
  }),
  createNavigationTarget('manager.map.create_pack', {
    label: '创建地图包',
    categoryKey: 'manager',
    categoryLabel: '管理器',
    layer: 'modal',
    entryView: 'game-main',
    description: '地图包管理中的创建地图包弹窗。',
    aliases: ['新建地图包'],
    tags: ['manager', 'map', 'create_pack']
  }),
  createNavigationTarget('manager.map.edit_main_region', {
    label: '编辑主区域',
    categoryKey: 'manager',
    categoryLabel: '管理器',
    layer: 'modal',
    entryView: 'game-main',
    description: '地图包管理中的主区域编辑弹窗。',
    aliases: ['主区域编辑', '编辑大陆'],
    tags: ['manager', 'map', 'edit_main_region']
  }),
  createNavigationTarget('manager.map.edit_sub_region', {
    label: '编辑子区域',
    categoryKey: 'manager',
    categoryLabel: '管理器',
    layer: 'modal',
    entryView: 'game-main',
    description: '地图包管理中的子区域编辑弹窗。',
    aliases: ['子区域编辑', '编辑区域'],
    tags: ['manager', 'map', 'edit_sub_region']
  }),
  createNavigationTarget('manager.map.edit_poi', {
    label: '编辑兴趣点',
    categoryKey: 'manager',
    categoryLabel: '管理器',
    layer: 'modal',
    entryView: 'game-main',
    description: '地图包管理中的兴趣点编辑弹窗。',
    aliases: ['兴趣点编辑', 'poi编辑'],
    tags: ['manager', 'map', 'edit_poi']
  }),
  createNavigationTarget('manager.map.ai_generate', {
    label: 'AI生成地图',
    categoryKey: 'manager',
    categoryLabel: '管理器',
    layer: 'modal',
    entryView: 'game-main',
    description: '地图包管理中的 AI 生成地图弹窗。',
    aliases: ['ai地图生成', '生成地图'],
    tags: ['manager', 'map', 'ai_generate']
  }),
  createNavigationTarget('manager.map.delete_confirm', {
    label: '删除地图包确认',
    categoryKey: 'manager',
    categoryLabel: '管理器',
    layer: 'modal',
    entryView: 'game-main',
    description: '地图包管理中的删除确认弹窗。',
    aliases: ['删除地图包', '地图包删除确认'],
    tags: ['manager', 'map', 'delete_confirm']
  }),
  createNavigationTarget('manager.race.list', {
    label: '种族包管理',
    categoryKey: 'manager',
    categoryLabel: '管理器',
    layer: 'page',
    entryView: 'game-main',
    legacyActionType: 'open_race_manager',
    description: '种族包管理器页面。',
    aliases: ['种族管理', '种族包页', '种族包管理页'],
    tags: ['manager', 'race']
  }),
  createNavigationTarget('manager.race.edit_entry', {
    label: '编辑种族',
    categoryKey: 'manager',
    categoryLabel: '管理器',
    layer: 'modal',
    entryView: 'game-main',
    description: '种族包管理中的种族编辑弹窗。',
    aliases: ['添加种族', '种族编辑页'],
    tags: ['manager', 'race', 'edit_entry']
  })
]

const AGENT_NAVIGATION_TARGET_MAP = new Map(
  AGENT_NAVIGATION_TARGETS.map((item) => [item.id, item])
)

export function getAgentNavigationTarget(targetId = '') {
  const id = normalizeString(targetId, '')
  return AGENT_NAVIGATION_TARGET_MAP.get(id) || null
}

export function listAgentNavigationTargets(options = {}) {
  const categoryKey = normalizeString(options.categoryKey, '')
  const entryView = normalizeString(options.entryView, '')
  const layer = normalizeString(options.layer, '')

  return AGENT_NAVIGATION_TARGETS.filter((item) => {
    if (categoryKey && item.categoryKey !== categoryKey) return false
    if (entryView && item.entryView !== entryView) return false
    if (layer && item.layer !== layer) return false
    return true
  })
}

export function getAgentNavigationCatalogText(options = {}) {
  return listAgentNavigationTargets(options)
    .map((item) => {
      const avoidText = item.avoidTargets.length > 0 ? ` | 不要与 ${item.avoidTargets.join('、')} 混淆` : ''
      return `- ${item.id} | ${item.label} | ${item.categoryLabel} | ${item.description}${avoidText}`
    })
    .join('\n')
}

export function findAgentNavigationTargetsByText(input = '', options = {}) {
  const text = normalizeMatchText(input)
  if (!text) return []

  return listAgentNavigationTargets(options)
    .map((item) => {
      const positiveScore = item.matchTerms.reduce((score, term) => {
        const normalized = normalizeMatchText(term)
        if (!normalized) return score
        if (text === normalized) return score + 6
        if (text.includes(normalized)) return score + 3
        if (normalized.includes(text) && text.length >= 2) return score + 1
        return score
      }, 0)

      const negativeMatched = item.avoidTerms.some((term) => {
        const normalized = normalizeMatchText(term)
        return normalized && text.includes(normalized)
      })

      return {
        ...item,
        score: negativeMatched ? 0 : positiveScore
      }
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
}