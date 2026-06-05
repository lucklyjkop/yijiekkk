const VARIABLE_STRUCTURE_DEFINITIONS = [
  // === 时间与环境 ===
  {
    id: 'time',
    section: 'global',
    sectionLabel: '时间与环境',
    displayName: '时间',
    canonicalPath: '/time',
    description: '当前游戏内时间'
  },
  {
    id: 'weather',
    section: 'global',
    sectionLabel: '时间与环境',
    displayName: '天气',
    canonicalPath: '/state/天气',
    description: '当前天气状态'
  },
  {
    id: 'world_events',
    section: 'global',
    sectionLabel: '时间与环境',
    displayName: '世界大事',
    canonicalPath: '/state/世界大事',
    description: '当前仍需追踪的重大世界事件列表'
  },
  {
    id: 'player_location',
    section: 'global',
    sectionLabel: '时间与环境',
    displayName: '玩家位置',
    canonicalPath: '/player/location',
    description: '玩家实时位置对象'
  },
  {
    id: 'player_location_region',
    section: 'global',
    sectionLabel: '时间与环境',
    displayName: '主疆域',
    canonicalPath: '/player/location/region',
    description: '玩家所在主疆域'
  },
  {
    id: 'player_location_sub_region',
    section: 'global',
    sectionLabel: '时间与环境',
    displayName: '下级区域',
    canonicalPath: '/player/location/subRegion',
    description: '玩家所在下级区域'
  },
  {
    id: 'player_location_detail',
    section: 'global',
    sectionLabel: '时间与环境',
    displayName: '详细位置',
    canonicalPath: '/player/location/detail',
    description: '玩家当前详细地点'
  },
  {
    id: 'player_location_coordinates',
    section: 'global',
    sectionLabel: '时间与环境',
    displayName: '位置坐标',
    canonicalPath: '/player/location/coordinates',
    description: '玩家当前位置坐标对象'
  },
  {
    id: 'player_location_x',
    section: 'global',
    sectionLabel: '时间与环境',
    displayName: '坐标X',
    canonicalPath: '/player/location/coordinates/x',
    description: '玩家位置横坐标'
  },
  {
    id: 'player_location_y',
    section: 'global',
    sectionLabel: '时间与环境',
    displayName: '坐标Y',
    canonicalPath: '/player/location/coordinates/y',
    description: '玩家位置纵坐标'
  },
  {
    id: 'minimap_title',
    section: 'global',
    sectionLabel: '时间与环境',
    displayName: '小地图标题',
    canonicalPath: '/minimap_title',
    description: '小地图区域名称'
  },
  {
    id: 'minimap_type',
    section: 'global',
    sectionLabel: '时间与环境',
    displayName: '小地图类型',
    canonicalPath: '/minimap_type',
    description: '小地图风格类型'
  },
  {
    id: 'minimap_data',
    section: 'global',
    sectionLabel: '时间与环境',
    displayName: '小地图数据',
    canonicalPath: '/minimap_data',
    description: '小地图 terrain / elements 数据对象'
  },
  {
    id: 'surrounding_events',
    section: 'global',
    sectionLabel: '时间与环境',
    displayName: '周边事件',
    canonicalPath: '/surrounding_events',
    description: '当前附近可观察到的事件列表'
  },

  // === 玩家核心状态 ===
  {
    id: 'player_name',
    section: 'player_core',
    sectionLabel: '玩家核心状态',
    displayName: '姓名',
    canonicalPath: '/player/姓名',
    description: '玩家姓名'
  },
  {
    id: 'player_gender',
    section: 'player_core',
    sectionLabel: '玩家核心状态',
    displayName: '性别',
    canonicalPath: '/player/性别',
    description: '玩家性别'
  },
  {
    id: 'player_age',
    section: 'player_core',
    sectionLabel: '玩家核心状态',
    displayName: '年龄',
    canonicalPath: '/player/年龄',
    description: '玩家年龄'
  },
  {
    id: 'player_job',
    section: 'player_core',
    sectionLabel: '玩家核心状态',
    displayName: '职业',
    canonicalPath: '/player/职业',
    description: '玩家职业',
    supportsInitialValue: true,
    initialValueType: 'string',
    initialValue: '冒险者'
  },
  {
    id: 'player_level',
    section: 'player_core',
    sectionLabel: '玩家核心状态',
    displayName: '等级',
    canonicalPath: '/player/等级',
    description: '玩家数值等级',
    supportsInitialValue: true,
    initialValueType: 'number',
    initialValue: 1
  },
  {
    id: 'player_exp',
    section: 'player_core',
    sectionLabel: '玩家核心状态',
    displayName: '经验',
    canonicalPath: '/player/经验',
    description: '玩家经验值',
    supportsInitialValue: true,
    initialValueType: 'number',
    initialValue: 0
  },
  {
    id: 'player_rank',
    section: 'player_core',
    sectionLabel: '玩家核心状态',
    displayName: '冒险等级',
    canonicalPath: '/player/冒险等级',
    description: '玩家头衔或评定等级',
    supportsInitialValue: true,
    initialValueType: 'string',
    initialValue: '无'
  },
  {
    id: 'player_kills',
    section: 'player_core',
    sectionLabel: '玩家核心状态',
    displayName: '击杀数',
    canonicalPath: '/player/击杀数',
    description: '玩家累计击杀数',
    supportsInitialValue: true,
    initialValueType: 'number',
    initialValue: 0
  },
  {
    id: 'player_gold',
    section: 'player_core',
    sectionLabel: '玩家核心状态',
    displayName: '金币',
    canonicalPath: '/player/金币',
    description: '玩家当前金币',
    supportsInitialValue: true,
    initialValueType: 'number',
    initialValue: 0
  },
  {
    id: 'player_background',
    section: 'player_core',
    sectionLabel: '玩家核心状态',
    displayName: '背景',
    canonicalPath: '/player/背景',
    description: '玩家背景摘要'
  },
  {
    id: 'player_personality',
    section: 'player_core',
    sectionLabel: '玩家核心状态',
    displayName: '性格',
    canonicalPath: '/player/性格',
    description: '玩家稳定性格'
  },
  {
    id: 'player_available_attribute_points',
    section: 'player_core',
    sectionLabel: '玩家核心状态',
    displayName: '可用属性点',
    canonicalPath: '/player/可用属性点',
    description: '玩家当前可分配属性点',
    supportsInitialValue: true,
    initialValueType: 'number',
    initialValue: 0
  },
  {
    id: 'player_hp',
    section: 'player_core',
    sectionLabel: '玩家核心状态',
    displayName: '血量',
    canonicalPath: '/player/属性/HP',
    description: '玩家生命值（当前/最大）'
  },
  {
    id: 'player_mp',
    section: 'player_core',
    sectionLabel: '玩家核心状态',
    displayName: '魔力',
    canonicalPath: '/player/属性/MP',
    description: '玩家法力值（当前/最大）'
  },

  // === 玩家属性 ===
  {
    id: 'player_attr_strength',
    section: 'player_attributes',
    sectionLabel: '玩家基础属性',
    displayName: '力量',
    canonicalPath: '/player/属性/力量',
    description: '影响近战输出与负重'
  },
  {
    id: 'player_attr_agility',
    section: 'player_attributes',
    sectionLabel: '玩家基础属性',
    displayName: '敏捷',
    canonicalPath: '/player/属性/敏捷',
    description: '影响速度与闪避'
  },
  {
    id: 'player_attr_vitality',
    section: 'player_attributes',
    sectionLabel: '玩家基础属性',
    displayName: '体质',
    canonicalPath: '/player/属性/体质',
    description: '影响耐久与生存能力'
  },
  {
    id: 'player_attr_intelligence',
    section: 'player_attributes',
    sectionLabel: '玩家基础属性',
    displayName: '智力',
    canonicalPath: '/player/属性/智力',
    description: '影响学习与法术推演'
  },
  {
    id: 'player_attr_charisma',
    section: 'player_attributes',
    sectionLabel: '玩家基础属性',
    displayName: '魅力',
    canonicalPath: '/player/属性/魅力',
    description: '影响社交影响力'
  },
  {
    id: 'player_attr_mind',
    section: 'player_attributes',
    sectionLabel: '玩家基础属性',
    displayName: '法力',
    canonicalPath: '/player/属性/法力',
    description: '影响魔力基础潜能'
  },
  {
    id: 'player_attr_luck',
    section: 'player_attributes',
    sectionLabel: '玩家基础属性',
    displayName: '幸运',
    canonicalPath: '/player/属性/幸运',
    description: '影响概率性事件偏向'
  },

  // === 玩家种族 ===
  {
    id: 'player_race',
    section: 'player_race',
    sectionLabel: '玩家种族信息',
    displayName: '种族',
    canonicalPath: '/player/种族',
    description: '玩家当前种族'
  },
  {
    id: 'player_race_description',
    section: 'player_race',
    sectionLabel: '玩家种族信息',
    displayName: '种族描述',
    canonicalPath: '/player/种族描述',
    description: '玩家种族外显特征与文化定位'
  },
  {
    id: 'player_race_traits',
    section: 'player_race',
    sectionLabel: '玩家种族信息',
    displayName: '种族特性',
    canonicalPath: '/player/种族特性',
    description: '玩家种族特性列表'
  },
  {
    id: 'player_race_effect',
    section: 'player_race',
    sectionLabel: '玩家种族信息',
    displayName: '种族效果',
    canonicalPath: '/player/种族效果',
    description: '玩家种族效果说明'
  },

  // === 玩家背包 / 技能 / 装备 ===
  {
    id: 'player_inventory',
    section: 'player_resources',
    sectionLabel: '玩家背包与构筑',
    displayName: '背包',
    canonicalPath: '/player/inventory',
    description: '玩家背包列表'
  },
  {
    id: 'player_inventory_add',
    section: 'player_resources',
    sectionLabel: '玩家背包与构筑',
    displayName: '新增背包物品',
    canonicalPath: '/player/inventory/-',
    description: '向背包尾部新增物品'
  },
  {
    id: 'player_equipment',
    section: 'player_resources',
    sectionLabel: '玩家背包与构筑',
    displayName: '装备列表',
    canonicalPath: '/player/装备列表',
    description: '玩家已装备槽位对象'
  },
  {
    id: 'player_equipment_main_hand',
    section: 'player_resources',
    sectionLabel: '玩家背包与构筑',
    displayName: '主手',
    canonicalPath: '/player/装备列表/main_hand',
    description: '主手装备槽'
  },
  {
    id: 'player_equipment_off_hand',
    section: 'player_resources',
    sectionLabel: '玩家背包与构筑',
    displayName: '副手',
    canonicalPath: '/player/装备列表/off_hand',
    description: '副手装备槽'
  },
  {
    id: 'player_equipment_head',
    section: 'player_resources',
    sectionLabel: '玩家背包与构筑',
    displayName: '头部',
    canonicalPath: '/player/装备列表/head',
    description: '头部装备槽'
  },
  {
    id: 'player_equipment_body',
    section: 'player_resources',
    sectionLabel: '玩家背包与构筑',
    displayName: '身体',
    canonicalPath: '/player/装备列表/body',
    description: '身体装备槽'
  },
  {
    id: 'player_equipment_neck',
    section: 'player_resources',
    sectionLabel: '玩家背包与构筑',
    displayName: '饰品',
    canonicalPath: '/player/装备列表/neck',
    description: '颈部饰品槽'
  },
  {
    id: 'player_skills',
    section: 'player_resources',
    sectionLabel: '玩家背包与构筑',
    displayName: '技能列表',
    canonicalPath: '/player/技能列表',
    description: '玩家技能列表'
  },
  {
    id: 'player_skills_add',
    section: 'player_resources',
    sectionLabel: '玩家背包与构筑',
    displayName: '新增技能',
    canonicalPath: '/player/技能列表/-',
    description: '向技能列表新增技能'
  },
  {
    id: 'player_talents',
    section: 'player_resources',
    sectionLabel: '玩家背包与构筑',
    displayName: '天赋',
    canonicalPath: '/player/天赋',
    description: '玩家天赋列表'
  },

  // === NPC 主结构 ===
  {
    id: 'npc_root',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: 'NPC根对象',
    canonicalPath: '/npcs/[NPC_ID]',
    description: 'NPC 主对象根节点'
  },
  {
    id: 'npc_name',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '姓名',
    canonicalPath: '/npcs/[NPC_ID]/姓名',
    description: 'NPC 对外识别名'
  },
  {
    id: 'npc_gender',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '性别',
    canonicalPath: '/npcs/[NPC_ID]/性别',
    description: 'NPC 性别'
  },
  {
    id: 'npc_age',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '年龄',
    canonicalPath: '/npcs/[NPC_ID]/年龄',
    description: 'NPC 年龄'
  },
  {
    id: 'npc_race',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '种族',
    canonicalPath: '/npcs/[NPC_ID]/种族',
    description: 'NPC 种族'
  },
  {
    id: 'npc_race_description',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '种族描述',
    canonicalPath: '/npcs/[NPC_ID]/种族描述',
    description: 'NPC 种族描述'
  },
  {
    id: 'npc_race_traits',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '种族特性',
    canonicalPath: '/npcs/[NPC_ID]/种族特性',
    description: 'NPC 种族特性列表'
  },
  {
    id: 'npc_race_effect',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '种族效果',
    canonicalPath: '/npcs/[NPC_ID]/种族效果',
    description: 'NPC 种族效果说明'
  },
  {
    id: 'npc_job',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '职业',
    canonicalPath: '/npcs/[NPC_ID]/职业',
    description: 'NPC 当前职业'
  },
  {
    id: 'npc_level',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '等级',
    canonicalPath: '/npcs/[NPC_ID]/等级',
    description: 'NPC 数值等级'
  },
  {
    id: 'npc_exp',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '经验',
    canonicalPath: '/npcs/[NPC_ID]/经验',
    description: 'NPC 当前经验值'
  },
  {
    id: 'npc_rank',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '冒险等级',
    canonicalPath: '/npcs/[NPC_ID]/冒险等级',
    description: 'NPC 头衔或评定等级'
  },
  {
    id: 'npc_category',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '人物分类',
    canonicalPath: '/npcs/[NPC_ID]/人物分类',
    description: 'NPC 当前在场 / 离场 / 重点分类'
  },
  {
    id: 'npc_background',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '背景',
    canonicalPath: '/npcs/[NPC_ID]/背景',
    description: 'NPC 背景摘要'
  },
  {
    id: 'npc_character_deeds',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '人物事迹',
    canonicalPath: '/npcs/[NPC_ID]/人物事迹',
    description: 'NPC 人物事迹列表'
  },
  {
    id: 'npc_character_deeds_add',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '新增人物事迹',
    canonicalPath: '/npcs/[NPC_ID]/人物事迹/-',
    description: '向人物事迹列表末尾新增条目'
  },
  {
    id: 'npc_character_deeds_index',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '人物事迹索引',
    canonicalPath: '/npcs/[NPC_ID]/人物事迹/[index]',
    description: '按索引修改或删除人物事迹'
  },
  {
    id: 'npc_personality',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '性格',
    canonicalPath: '/npcs/[NPC_ID]/性格',
    description: 'NPC 稳定性格'
  },
  {
    id: 'npc_clothing',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '穿着',
    canonicalPath: '/npcs/[NPC_ID]/穿着',
    description: 'NPC 当前服饰装束'
  },
  {
    id: 'npc_appearance',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '外貌',
    canonicalPath: '/npcs/[NPC_ID]/外貌',
    description: 'NPC 固有外貌特征'
  },
  {
    id: 'npc_sexual_experience',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '性经验',
    canonicalPath: '/npcs/[NPC_ID]/性经验',
    description: 'NPC 成人向经历字段'
  },
  {
    id: 'npc_current_action',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '当前行动',
    canonicalPath: '/npcs/[NPC_ID]/当前行动',
    description: 'NPC 当前正在执行的行为'
  },
  {
    id: 'npc_short_goal',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '短期目标',
    canonicalPath: '/npcs/[NPC_ID]/短期目标',
    description: 'NPC 当前短期目标'
  },
  {
    id: 'npc_long_goal',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '长期目标',
    canonicalPath: '/npcs/[NPC_ID]/长期目标',
    description: 'NPC 长期目标'
  },
  {
    id: 'npc_thoughts',
    section: 'npc_core',
    sectionLabel: 'NPC 主结构',
    displayName: '内心想法',
    canonicalPath: '/npcs/[NPC_ID]/内心想法',
    description: 'NPC 当前内在心理活动'
  },

  // === NPC 位置 ===
  {
    id: 'npc_location',
    section: 'npc_location',
    sectionLabel: 'NPC 位置',
    displayName: '位置',
    canonicalPath: '/npcs/[NPC_ID]/location',
    description: 'NPC 位置对象'
  },
  {
    id: 'npc_location_region',
    section: 'npc_location',
    sectionLabel: 'NPC 位置',
    displayName: '主疆域',
    canonicalPath: '/npcs/[NPC_ID]/location/region',
    description: 'NPC 所在主疆域'
  },
  {
    id: 'npc_location_sub_region',
    section: 'npc_location',
    sectionLabel: 'NPC 位置',
    displayName: '下级区域',
    canonicalPath: '/npcs/[NPC_ID]/location/subRegion',
    description: 'NPC 所在下级区域'
  },
  {
    id: 'npc_location_detail',
    section: 'npc_location',
    sectionLabel: 'NPC 位置',
    displayName: '详细位置',
    canonicalPath: '/npcs/[NPC_ID]/location/detail',
    description: 'NPC 当前详细位置'
  },
  {
    id: 'npc_location_coordinates',
    section: 'npc_location',
    sectionLabel: 'NPC 位置',
    displayName: '位置坐标',
    canonicalPath: '/npcs/[NPC_ID]/location/coordinates',
    description: 'NPC 位置坐标对象'
  },
  {
    id: 'npc_location_x',
    section: 'npc_location',
    sectionLabel: 'NPC 位置',
    displayName: '坐标X',
    canonicalPath: '/npcs/[NPC_ID]/location/coordinates/x',
    description: 'NPC 位置横坐标'
  },
  {
    id: 'npc_location_y',
    section: 'npc_location',
    sectionLabel: 'NPC 位置',
    displayName: '坐标Y',
    canonicalPath: '/npcs/[NPC_ID]/location/coordinates/y',
    description: 'NPC 位置纵坐标'
  },

  // === NPC 属性 ===
  {
    id: 'npc_attr_favor',
    section: 'npc_attributes',
    sectionLabel: 'NPC 属性',
    displayName: '好感度',
    canonicalPath: '/npcs/[NPC_ID]/属性/好感度',
    description: 'NPC 对玩家的好感度'
  },
  {
    id: 'npc_attr_status',
    section: 'npc_attributes',
    sectionLabel: 'NPC 属性',
    displayName: '状态',
    canonicalPath: '/npcs/[NPC_ID]/属性/状态',
    description: 'NPC 当前状态'
  },
  {
    id: 'npc_attr_strength',
    section: 'npc_attributes',
    sectionLabel: 'NPC 属性',
    displayName: '力量',
    canonicalPath: '/npcs/[NPC_ID]/属性/力量',
    description: 'NPC 力量'
  },
  {
    id: 'npc_attr_agility',
    section: 'npc_attributes',
    sectionLabel: 'NPC 属性',
    displayName: '敏捷',
    canonicalPath: '/npcs/[NPC_ID]/属性/敏捷',
    description: 'NPC 敏捷'
  },
  {
    id: 'npc_attr_vitality',
    section: 'npc_attributes',
    sectionLabel: 'NPC 属性',
    displayName: '体质',
    canonicalPath: '/npcs/[NPC_ID]/属性/体质',
    description: 'NPC 体质'
  },
  {
    id: 'npc_attr_intelligence',
    section: 'npc_attributes',
    sectionLabel: 'NPC 属性',
    displayName: '智力',
    canonicalPath: '/npcs/[NPC_ID]/属性/智力',
    description: 'NPC 智力'
  },
  {
    id: 'npc_attr_charisma',
    section: 'npc_attributes',
    sectionLabel: 'NPC 属性',
    displayName: '魅力',
    canonicalPath: '/npcs/[NPC_ID]/属性/魅力',
    description: 'NPC 魅力'
  },
  {
    id: 'npc_attr_mind',
    section: 'npc_attributes',
    sectionLabel: 'NPC 属性',
    displayName: '法力',
    canonicalPath: '/npcs/[NPC_ID]/属性/法力',
    description: 'NPC 法力'
  },
  {
    id: 'npc_attr_hp',
    section: 'npc_attributes',
    sectionLabel: 'NPC 属性',
    displayName: '血量',
    canonicalPath: '/npcs/[NPC_ID]/属性/HP',
    description: 'NPC 生命值（当前/最大）'
  },
  {
    id: 'npc_attr_mp',
    section: 'npc_attributes',
    sectionLabel: 'NPC 属性',
    displayName: '魔力',
    canonicalPath: '/npcs/[NPC_ID]/属性/MP',
    description: 'NPC 法力值（当前/最大）'
  },

  // === NPC 构筑 ===
  {
    id: 'npc_talents',
    section: 'npc_build',
    sectionLabel: 'NPC 构筑',
    displayName: '天赋',
    canonicalPath: '/npcs/[NPC_ID]/天赋',
    description: 'NPC 天赋列表'
  },
  {
    id: 'npc_talents_add',
    section: 'npc_build',
    sectionLabel: 'NPC 构筑',
    displayName: '新增天赋',
    canonicalPath: '/npcs/[NPC_ID]/天赋/-',
    description: '向天赋列表新增条目'
  },
  {
    id: 'npc_skills',
    section: 'npc_build',
    sectionLabel: 'NPC 构筑',
    displayName: '技能列表',
    canonicalPath: '/npcs/[NPC_ID]/技能列表',
    description: 'NPC 技能列表'
  },
  {
    id: 'npc_skills_add',
    section: 'npc_build',
    sectionLabel: 'NPC 构筑',
    displayName: '新增技能',
    canonicalPath: '/npcs/[NPC_ID]/技能列表/-',
    description: '向技能列表新增条目'
  },
  {
    id: 'npc_items',
    section: 'npc_build',
    sectionLabel: 'NPC 构筑',
    displayName: '物品列表',
    canonicalPath: '/npcs/[NPC_ID]/物品列表',
    description: 'NPC 持有物品列表'
  },
  {
    id: 'npc_items_add',
    section: 'npc_build',
    sectionLabel: 'NPC 构筑',
    displayName: '新增物品',
    canonicalPath: '/npcs/[NPC_ID]/物品列表/-',
    description: '向物品列表新增条目'
  },
  {
    id: 'npc_equipment',
    section: 'npc_build',
    sectionLabel: 'NPC 构筑',
    displayName: '装备列表',
    canonicalPath: '/npcs/[NPC_ID]/装备列表',
    description: 'NPC 已装备槽位对象'
  },
  {
    id: 'npc_equipment_main_hand',
    section: 'npc_build',
    sectionLabel: 'NPC 构筑',
    displayName: '主手',
    canonicalPath: '/npcs/[NPC_ID]/装备列表/main_hand',
    description: 'NPC 主手装备槽'
  },
  {
    id: 'npc_equipment_off_hand',
    section: 'npc_build',
    sectionLabel: 'NPC 构筑',
    displayName: '副手',
    canonicalPath: '/npcs/[NPC_ID]/装备列表/off_hand',
    description: 'NPC 副手装备槽'
  },
  {
    id: 'npc_equipment_head',
    section: 'npc_build',
    sectionLabel: 'NPC 构筑',
    displayName: '头部',
    canonicalPath: '/npcs/[NPC_ID]/装备列表/head',
    description: 'NPC 头部装备槽'
  },
  {
    id: 'npc_equipment_body',
    section: 'npc_build',
    sectionLabel: 'NPC 构筑',
    displayName: '身体',
    canonicalPath: '/npcs/[NPC_ID]/装备列表/body',
    description: 'NPC 身体装备槽'
  },
  {
    id: 'npc_equipment_neck',
    section: 'npc_build',
    sectionLabel: 'NPC 构筑',
    displayName: '饰品',
    canonicalPath: '/npcs/[NPC_ID]/装备列表/neck',
    description: 'NPC 颈部饰品槽'
  },

  // === 前端业务标题 ===
  {
    id: 'ui_attribute_allocation_title',
    section: 'ui_titles',
    sectionLabel: '前端业务标题',
    displayName: '属性分配',
    canonicalPath: '/ui/角色创建/属性分配标题',
    description: '角色创建界面的属性分配分区标题',
    entryType: 'ui_label',
    allowAliasPath: false
  },
  {
    id: 'ui_remaining_points_title',
    section: 'ui_titles',
    sectionLabel: '前端业务标题',
    displayName: '剩余点数',
    canonicalPath: '/ui/通用/剩余点数标题',
    description: '属性分配区域中的剩余点数字段标题',
    entryType: 'ui_label',
    allowAliasPath: false
  },
  {
    id: 'ui_attribute_radar_title',
    section: 'ui_titles',
    sectionLabel: '前端业务标题',
    displayName: '能力图谱',
    canonicalPath: '/ui/通用/能力图谱标题',
    description: '属性雷达图组件顶部标题',
    entryType: 'ui_label',
    allowAliasPath: false
  },
  {
    id: 'ui_base_attributes_title',
    section: 'ui_titles',
    sectionLabel: '前端业务标题',
    displayName: '基础属性',
    canonicalPath: '/ui/角色卡/基础属性标题',
    description: '玩家信息面板中的基础属性分区标题',
    entryType: 'ui_label',
    allowAliasPath: false
  },
  {
    id: 'ui_owned_gold_title',
    section: 'ui_titles',
    sectionLabel: '前端业务标题',
    displayName: '持有金币',
    canonicalPath: '/ui/角色卡/持有金币标题',
    description: '玩家信息面板底部金币统计标题',
    entryType: 'ui_label',
    allowAliasPath: false
  },
  {
    id: 'ui_attribute_overview_title',
    section: 'ui_titles',
    sectionLabel: '前端业务标题',
    displayName: '属性总览',
    canonicalPath: '/ui/成长总结/属性总览标题',
    description: '成长总结页中的属性总览分区标题',
    entryType: 'ui_label',
    allowAliasPath: false
  },
  {
    id: 'ui_base_profile_title',
    section: 'ui_titles',
    sectionLabel: '前端业务标题',
    displayName: '基础档案',
    canonicalPath: '/ui/角色卡/基础档案标题',
    description: '玩家信息面板中的基础档案分区标题',
    entryType: 'ui_label',
    allowAliasPath: false
  },
  {
    id: 'ui_kill_count_title',
    section: 'ui_titles',
    sectionLabel: '前端业务标题',
    displayName: '讨伐数',
    canonicalPath: '/ui/角色卡/讨伐数标题',
    description: '玩家信息面板底部讨伐统计标题',
    entryType: 'ui_label',
    allowAliasPath: false
  },
  {
    id: 'ui_npc_attributes_title',
    section: 'ui_titles',
    sectionLabel: '前端业务标题',
    displayName: '属性',
    canonicalPath: '/ui/NPC详情/属性分区标题',
    description: 'NPC 详情页属性分区标题',
    entryType: 'ui_label',
    allowAliasPath: false
  },
  {
    id: 'ui_npc_info_title',
    section: 'ui_titles',
    sectionLabel: '前端业务标题',
    displayName: '信息',
    canonicalPath: '/ui/NPC详情/信息分区标题',
    description: 'NPC 详情页信息分区标题',
    entryType: 'ui_label',
    allowAliasPath: false
  },
  {
    id: 'ui_npc_base_profile_title',
    section: 'ui_titles',
    sectionLabel: '前端业务标题',
    displayName: '基础档案',
    canonicalPath: '/ui/NPC详情/基础档案标题',
    description: 'NPC 详情页基础档案标题',
    entryType: 'ui_label',
    allowAliasPath: false
  },
  {
    id: 'ui_npc_title_label',
    section: 'ui_titles',
    sectionLabel: '前端业务标题',
    displayName: '称号',
    canonicalPath: '/ui/NPC互动/称号标题',
    description: 'NPC 互动页中的称号字段标题',
    entryType: 'ui_label',
    allowAliasPath: false
  }
]

function cloneData(value, fallback = null) {
  if (value === undefined) return fallback
  try {
    return JSON.parse(JSON.stringify(value))
  } catch (error) {
    console.warn('[DlcVariableDesign] 克隆数据失败，将回退原值:', error)
    return fallback ?? value
  }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function normalizeText(value, fallback = '') {
  const text = String(value ?? '').trim()
  return text || fallback
}

function splitPath(path = '') {
  return String(path || '')
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .map(part => part.trim())
    .filter(Boolean)
}

function normalizePath(path = '') {
  const segments = splitPath(path)
  return segments.length ? `/${segments.join('/')}` : ''
}

function isTemplatePlaceholder(segment = '') {
  return /^\[[^\]]+\]$/.test(String(segment || '').trim())
}

function getLeafSegment(path = '') {
  const segments = splitPath(path)
  return segments[segments.length - 1] || ''
}

function normalizeAliasLeafSegment(value = '', fallback = '') {
  const text = String(value ?? '')
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .replace(/\//g, '／')
  return text || fallback
}

function buildDisplayDrivenAliasPath(entry = null) {
  if (!entry) return ''
  const canonicalPath = normalizePath(entry.canonicalPath)
  const canonicalSegments = splitPath(canonicalPath)
  if (!canonicalSegments.length) return canonicalPath

  const currentLeaf = canonicalSegments[canonicalSegments.length - 1]
  if (isTemplatePlaceholder(currentLeaf)) return canonicalPath
  if (normalizeText(entry.entryType, 'variable') === 'ui_label') return canonicalPath

  const displayLeaf = normalizeAliasLeafSegment(entry.displayName, currentLeaf)
  if (!displayLeaf || displayLeaf === currentLeaf) return canonicalPath

  const nextSegments = [...canonicalSegments]
  nextSegments[nextSegments.length - 1] = displayLeaf
  return normalizePath(nextSegments.join('/'))
}

function ensureCompatibleAliasPath(canonicalPath = '', aliasPath = '') {
  const canonicalSegments = splitPath(canonicalPath)
  const aliasSegments = splitPath(aliasPath || canonicalPath)

  if (!canonicalSegments.length) return ''
  if (canonicalSegments.length !== aliasSegments.length) {
    return normalizePath(canonicalPath)
  }

  for (let index = 0; index < canonicalSegments.length; index += 1) {
    const canonicalSegment = canonicalSegments[index]
    const aliasSegment = aliasSegments[index]
    if (isTemplatePlaceholder(canonicalSegment) !== isTemplatePlaceholder(aliasSegment)) {
      return normalizePath(canonicalPath)
    }
  }

  return normalizePath(aliasSegments.join('/'))
}

function normalizeInitialValueType(value = '', fallback = '') {
  const normalized = normalizeText(value, fallback)
  if (normalized === 'number' || normalized === 'string') {
    return normalized
  }
  if (fallback === 'number' || fallback === 'string') {
    return fallback
  }
  return ''
}

function normalizeVariableInitialValue(value, fallbackValue, type = '') {
  const normalizedType = normalizeInitialValueType(type, '')
  if (normalizedType === 'number') {
    const source = value === undefined || value === null || value === '' ? fallbackValue : value
    const numericValue = Number(source)
    if (Number.isFinite(numericValue)) {
      return Math.trunc(numericValue)
    }
    const fallbackNumericValue = Number(fallbackValue)
    return Number.isFinite(fallbackNumericValue) ? Math.trunc(fallbackNumericValue) : 0
  }
  if (normalizedType === 'string') {
    const source = value === undefined || value === null ? fallbackValue : value
    return String(source ?? '').trim()
  }
  return value === undefined ? fallbackValue : value
}

function createDefaultEntry(definition, order) {
  const supportsInitialValue = definition.supportsInitialValue === true
  const initialValueType = supportsInitialValue
    ? normalizeInitialValueType(definition.initialValueType, '')
    : ''

  return {
    id: definition.id,
    section: definition.section,
    sectionLabel: definition.sectionLabel,
    displayName: definition.displayName,
    canonicalPath: normalizePath(definition.canonicalPath),
    aliasPath: normalizePath(definition.canonicalPath),
    description: definition.description || '',
    entryType: normalizeText(definition.entryType, 'variable'),
    allowAliasPath: definition.allowAliasPath !== false,
    supportsInitialValue,
    initialValueType,
    initialValue: supportsInitialValue
      ? normalizeVariableInitialValue(definition.initialValue, undefined, initialValueType)
      : undefined,
    enabled: true,
    order
  }
}

export function createDefaultDlcVariableDesign() {
  return {
    version: 1,
    entries: VARIABLE_STRUCTURE_DEFINITIONS.map((definition, index) => createDefaultEntry(definition, index))
  }
}

function normalizeEntry(rawEntry, fallbackEntry, order) {
  const merged = {
    ...(fallbackEntry || {}),
    ...(isPlainObject(rawEntry) ? rawEntry : {})
  }

  const canonicalPath = normalizePath(merged.canonicalPath || fallbackEntry?.canonicalPath || '')
  const fallbackDisplayName = fallbackEntry?.displayName || getLeafSegment(canonicalPath) || '未命名变量'
  const allowAliasPath = merged.allowAliasPath !== false
  const aliasPath = allowAliasPath
    ? ensureCompatibleAliasPath(canonicalPath, merged.aliasPath || canonicalPath)
    : canonicalPath
  const supportsInitialValue = fallbackEntry?.supportsInitialValue === true || merged.supportsInitialValue === true
  const initialValueType = supportsInitialValue
    ? normalizeInitialValueType(
        merged.initialValueType,
        fallbackEntry?.initialValueType || (typeof merged.initialValue === 'number' ? 'number' : 'string')
      )
    : ''
  const initialValue = supportsInitialValue
    ? normalizeVariableInitialValue(merged.initialValue, fallbackEntry?.initialValue, initialValueType)
    : undefined

  return {
    id: normalizeText(merged.id, fallbackEntry?.id || `entry_${order}`),
    section: normalizeText(merged.section, fallbackEntry?.section || 'custom'),
    sectionLabel: normalizeText(merged.sectionLabel, fallbackEntry?.sectionLabel || '自定义变量'),
    displayName: normalizeText(merged.displayName, fallbackDisplayName),
    canonicalPath,
    aliasPath,
    description: normalizeText(merged.description, fallbackEntry?.description || ''),
    entryType: normalizeText(merged.entryType, fallbackEntry?.entryType || 'variable'),
    allowAliasPath,
    supportsInitialValue,
    initialValueType,
    initialValue,
    enabled: merged.enabled !== false,
    order: Number.isFinite(Number(merged.order)) ? Number(merged.order) : order
  }
}

export function normalizeDlcVariableDesign(rawDesign = null) {
  const defaultDesign = createDefaultDlcVariableDesign()
  const rawEntries = Array.isArray(rawDesign?.entries)
    ? rawDesign.entries
    : (Array.isArray(rawDesign) ? rawDesign : [])

  const usedRawIndexes = new Set()
  const mergedEntries = defaultDesign.entries.map((fallbackEntry, index) => {
    const rawIndex = rawEntries.findIndex(entry => (
      normalizeText(entry?.id) === fallbackEntry.id ||
      normalizePath(entry?.canonicalPath) === fallbackEntry.canonicalPath
    ))
    if (rawIndex >= 0) usedRawIndexes.add(rawIndex)
    return normalizeEntry(rawIndex >= 0 ? rawEntries[rawIndex] : null, fallbackEntry, index)
  })

  rawEntries.forEach((entry, rawIndex) => {
    if (usedRawIndexes.has(rawIndex)) return
    const canonicalPath = normalizePath(entry?.canonicalPath)
    if (!canonicalPath) return
    mergedEntries.push(normalizeEntry(entry, {
      id: normalizeText(entry?.id, `custom_${rawIndex}`),
      section: normalizeText(entry?.section, 'custom'),
      sectionLabel: normalizeText(entry?.sectionLabel, '自定义变量'),
      displayName: normalizeText(entry?.displayName, getLeafSegment(canonicalPath) || '自定义字段'),
      canonicalPath,
      aliasPath: canonicalPath,
      description: normalizeText(entry?.description, ''),
      entryType: normalizeText(entry?.entryType, 'variable'),
      allowAliasPath: entry?.allowAliasPath !== false,
      enabled: entry?.enabled !== false,
      order: defaultDesign.entries.length + rawIndex
    }, defaultDesign.entries.length + rawIndex))
  })

  mergedEntries.sort((left, right) => Number(left.order || 0) - Number(right.order || 0))

  return {
    version: 1,
    entries: mergedEntries
  }
}

export function getDlcVariableDesignEntries(design = null) {
  return normalizeDlcVariableDesign(design).entries
}

export function findDlcVariableEntry(design = null, canonicalPath = '') {
  const normalizedCanonicalPath = normalizePath(canonicalPath)
  if (!normalizedCanonicalPath) return null
  return getDlcVariableDesignEntries(design).find(entry => entry.canonicalPath === normalizedCanonicalPath) || null
}

export function getEffectiveAliasPath(entry = null) {
  if (!entry) return ''
  const canonicalPath = normalizePath(entry.canonicalPath)
  if (entry.allowAliasPath === false) {
    return canonicalPath
  }
  if (entry.enabled === false) {
    return canonicalPath
  }

  const normalizedAliasPath = ensureCompatibleAliasPath(canonicalPath, entry.aliasPath || canonicalPath)
  if (normalizedAliasPath && normalizedAliasPath !== canonicalPath) {
    return normalizedAliasPath
  }

  return buildDisplayDrivenAliasPath(entry) || canonicalPath
}

export function getDlcVariableDisplayName(design = null, canonicalPath = '', fallback = '') {
  const entry = findDlcVariableEntry(design, canonicalPath)
  if (!entry) return fallback || getLeafSegment(canonicalPath) || ''

  const canonicalLeaf = getLeafSegment(entry.canonicalPath) || getLeafSegment(canonicalPath) || ''
  const aliasLeaf = getLeafSegment(getEffectiveAliasPath(entry)) || ''

  if (entry.allowAliasPath === false || entry.entryType === 'ui_label') {
    return entry.enabled === false
      ? (fallback || canonicalLeaf)
      : (entry.displayName || fallback || canonicalLeaf)
  }

  if (entry.enabled === false) {
    return entry.displayName || fallback || canonicalLeaf
  }

  if (aliasLeaf && aliasLeaf !== canonicalLeaf) {
    return aliasLeaf
  }

  return entry.displayName || aliasLeaf || fallback || canonicalLeaf
}

function getDlcPathAliasEntries(design = null) {
  return getDlcVariableDesignEntries(design).filter(entry => entry?.allowAliasPath !== false)
}

export const DLC_UI_LABEL_PATHS = Object.freeze({
  ATTRIBUTE_ALLOCATION: '/ui/角色创建/属性分配标题',
  REMAINING_POINTS: '/ui/通用/剩余点数标题',
  ATTRIBUTE_RADAR: '/ui/通用/能力图谱标题',
  BASE_ATTRIBUTES: '/ui/角色卡/基础属性标题',
  OWNED_GOLD: '/ui/角色卡/持有金币标题',
  ATTRIBUTE_OVERVIEW: '/ui/成长总结/属性总览标题',
  BASE_PROFILE: '/ui/角色卡/基础档案标题',
  KILL_COUNT: '/ui/角色卡/讨伐数标题',
  NPC_ATTRIBUTES: '/ui/NPC详情/属性分区标题',
  NPC_INFO: '/ui/NPC详情/信息分区标题',
  NPC_BASE_PROFILE: '/ui/NPC详情/基础档案标题',
  NPC_TITLE: '/ui/NPC互动/称号标题'
})

export function getDlcUiLabel(design = null, canonicalPath = '', fallback = '') {
  return getDlcVariableDisplayName(design, canonicalPath, fallback) || fallback || ''
}

const PLAYER_ATTRIBUTE_CANONICAL_PATHS = Object.freeze({
  力量: '/player/属性/力量',
  敏捷: '/player/属性/敏捷',
  体质: '/player/属性/体质',
  智力: '/player/属性/智力',
  魅力: '/player/属性/魅力',
  法力: '/player/属性/法力'
})

const PLAYER_ATTRIBUTE_LEGACY_ALIASES = Object.freeze({
  力量: ['力量', 'strength'],
  敏捷: ['敏捷', 'agility'],
  体质: ['体质', '生命', 'hp', 'HP', 'vitality', 'constitution'],
  智力: ['智力', 'intelligence'],
  魅力: ['魅力', 'charisma'],
  法力: ['法力', '魔力', 'mana', 'mp', 'MP', 'magic']
})

export const PLAYER_ATTRIBUTE_KEYS = Object.freeze(Object.keys(PLAYER_ATTRIBUTE_CANONICAL_PATHS))

export function getPlayerAttributeCanonicalPath(key = '') {
  return PLAYER_ATTRIBUTE_CANONICAL_PATHS[normalizeText(key, '')] || ''
}

export function getPlayerAttributeDisplayName(design = null, key = '', fallback = key) {
  const canonicalPath = getPlayerAttributeCanonicalPath(key)
  if (!canonicalPath) return fallback || key || ''
  return getDlcVariableDisplayName(design, canonicalPath, fallback || key) || fallback || key || ''
}

export function getPlayerAttributeLabelCandidates(design = null, key = '') {
  const normalizedKey = normalizeText(key, '')
  const canonicalPath = getPlayerAttributeCanonicalPath(normalizedKey)
  if (!canonicalPath) return []

  const entry = findDlcVariableEntry(design, canonicalPath)
  const labels = new Set([
    normalizedKey,
    ...(PLAYER_ATTRIBUTE_LEGACY_ALIASES[normalizedKey] || [])
  ])

  if (entry) {
    labels.add(entry.displayName || '')
    labels.add(getLeafSegment(getEffectiveAliasPath(entry)) || '')
  }

  return Array.from(labels)
    .map(label => normalizeText(label, ''))
    .filter(Boolean)
}

export function resolvePlayerAttributeKey(design = null, rawName = '') {
  const normalized = normalizeText(rawName, '')
  if (!normalized) return null

  const lowered = normalized.toLowerCase()
  for (const key of PLAYER_ATTRIBUTE_KEYS) {
    const candidates = getPlayerAttributeLabelCandidates(design, key)
    if (candidates.includes(normalized)) {
      return key
    }
    if (candidates.some(candidate => candidate.toLowerCase() === lowered)) {
      return key
    }
  }

  return null
}

function matchTemplatePrefix(actualPath = '', templatePath = '') {
  const actualSegments = splitPath(actualPath)
  const templateSegments = splitPath(templatePath)
  if (actualSegments.length < templateSegments.length) return null

  const placeholderValues = []
  for (let index = 0; index < templateSegments.length; index += 1) {
    const actualSegment = actualSegments[index]
    const templateSegment = templateSegments[index]
    if (isTemplatePlaceholder(templateSegment)) {
      placeholderValues.push(actualSegment)
      continue
    }
    if (actualSegment !== templateSegment) {
      return null
    }
  }

  return {
    placeholderValues,
    restSegments: actualSegments.slice(templateSegments.length)
  }
}

function buildSegmentsFromTemplate(templatePath = '', placeholderValues = []) {
  let placeholderIndex = 0
  return splitPath(templatePath).map(segment => {
    if (!isTemplatePlaceholder(segment)) return segment
    const value = placeholderValues[placeholderIndex]
    placeholderIndex += 1
    return value ?? segment
  })
}

export function mapDlcVariablePath(path = '', design = null, direction = 'toCanonical') {
  const normalizedPath = normalizePath(path)
  if (!normalizedPath) return normalizedPath

  const mappings = getDlcPathAliasEntries(design)
    .map(entry => {
      const fromPath = direction === 'toCanonical'
        ? getEffectiveAliasPath(entry)
        : normalizePath(entry.canonicalPath)
      const toPath = direction === 'toCanonical'
        ? normalizePath(entry.canonicalPath)
        : getEffectiveAliasPath(entry)

      return {
        fromPath,
        toPath,
        fromSegments: splitPath(fromPath),
        toSegments: splitPath(toPath)
      }
    })
    .sort((left, right) => right.fromSegments.length - left.fromSegments.length)

  for (const mapping of mappings) {
    const matched = matchTemplatePrefix(normalizedPath, mapping.fromPath)
    if (!matched) continue

    const rebuiltSegments = [
      ...buildSegmentsFromTemplate(mapping.toPath, matched.placeholderValues),
      ...matched.restSegments
    ]
    return rebuiltSegments.length ? `/${rebuiltSegments.join('/')}` : normalizedPath
  }

  return normalizedPath
}

function normalizeKeywords(value) {
  if (Array.isArray(value)) {
    return value.map(item => String(item ?? '').trim()).filter(Boolean)
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n|[,，|｜]/)
      .map(item => item.trim())
      .filter(Boolean)
  }
  return []
}

function normalizePromptBook(rawBook = {}, fallbackBook = {}, index = 0) {
  const base = {
    id: fallbackBook.id || `book_${index}`,
    name: fallbackBook.name || `条目 ${index + 1}`,
    content: fallbackBook.content || '',
    enabled: fallbackBook.enabled !== false,
    triggerMode: fallbackBook.triggerMode || 'blue',
    depth: Number(fallbackBook.depth ?? 5) || 5,
    role: fallbackBook.role || 'user',
    keywords: normalizeKeywords(fallbackBook.keywords)
  }

  const source = isPlainObject(rawBook) ? rawBook : {}
  return {
    ...base,
    ...source,
    id: normalizeText(source.id, base.id),
    name: normalizeText(source.name, base.name),
    content: String(source.content ?? base.content ?? ''),
    enabled: source.enabled !== false,
    triggerMode: normalizeText(source.triggerMode, base.triggerMode),
    depth: Number.isFinite(Number(source.depth)) ? Number(source.depth) : base.depth,
    role: normalizeText(source.role, base.role),
    keywords: normalizeKeywords(source.keywords ?? base.keywords)
  }
}

export function normalizeDlcVariablePromptPreset(rawPreset = null, fallbackPreset = null) {
  const basePreset = isPlainObject(fallbackPreset) ? fallbackPreset : {}
  const sourcePreset = isPlainObject(rawPreset) ? rawPreset : {}

  const worldBooksSource = Array.isArray(sourcePreset.worldBooks)
    ? sourcePreset.worldBooks
    : (Array.isArray(basePreset.worldBooks) ? basePreset.worldBooks : [])

  const sourceId = normalizeText(sourcePreset.id, '')
  const baseId = normalizeText(basePreset.id, '')
  const sourceName = normalizeText(sourcePreset.name, '')
  const baseName = normalizeText(basePreset.name, '')

  const normalizedId = sourceId
    ? ((sourceId === baseId && !sourceId.startsWith('dlc_')) ? `dlc_${sourceId}` : sourceId)
    : ((baseId && baseId.startsWith('dlc_')) ? baseId : `dlc_${baseId || 'variable_preset'}`)

  const normalizedName = sourceName
    ? ((sourceId === baseId && !sourceName.startsWith('DLC · ')) ? `DLC · ${sourceName}` : sourceName)
    : ((baseName && baseName.startsWith('DLC · ')) ? baseName : (baseName ? `DLC · ${baseName}` : 'DLC 变量提示词'))

  return {
    id: normalizedId,
    name: normalizedName,
    promptTemplate: String(sourcePreset.promptTemplate ?? basePreset.promptTemplate ?? ''),
    worldBooks: worldBooksSource
      .map((book, index) => normalizePromptBook(
        Array.isArray(sourcePreset.worldBooks) ? sourcePreset.worldBooks[index] : book,
        book,
        index
      ))
      .filter(book => (
        normalizeText(book?.id, '') !== 'dlc_variable_design_meta' &&
        normalizeText(book?.name, '') !== 'DLC 变量设计说明'
      ))
  }
}

export function createDefaultDlcVariablePromptPreset(basePreset = null) {
  return normalizeDlcVariablePromptPreset(cloneData(basePreset, null), basePreset)
}

function buildChangedAliasEntries(design = null) {
  return getDlcPathAliasEntries(design).filter(entry => getEffectiveAliasPath(entry) !== entry.canonicalPath)
}

export function buildDlcVariableAliasOverview(design = null) {
  const changedEntries = buildChangedAliasEntries(design)
  if (!changedEntries.length) {
    return '【DLC 变量别名说明】\n当前未对原版变量路径做任何别名改写。'
  }

  return [
    '【DLC 变量别名说明】',
    '以下路径在当前 DLC 中已从原版字段改写为别名字段；AI 输出、快照展示与前端显示应优先遵循当前别名：',
    ...changedEntries.map(entry => `- ${entry.displayName || getLeafSegment(entry.canonicalPath)}：${entry.canonicalPath} → ${getEffectiveAliasPath(entry)}`)
  ].join('\n')
}

export function buildDlcVariableStructureReferenceText(design = null) {
  const entries = getDlcPathAliasEntries(design)
  const groupMap = new Map()

  entries.forEach(entry => {
    const sectionLabel = entry.sectionLabel || '未分类'
    if (!groupMap.has(sectionLabel)) {
      groupMap.set(sectionLabel, [])
    }
    groupMap.get(sectionLabel).push(entry)
  })

  const lines = ['【DLC 变量结构速查】']
  groupMap.forEach((groupEntries, sectionLabel) => {
    lines.push(`\n### ${sectionLabel}`)
    groupEntries.forEach(entry => {
      const effectiveAliasPath = getEffectiveAliasPath(entry)
      const suffix = effectiveAliasPath === entry.canonicalPath
        ? ''
        : `（原版：${entry.canonicalPath}）`
      lines.push(`- ${entry.displayName || getLeafSegment(effectiveAliasPath)}：${effectiveAliasPath}${suffix}`)
    })
  })

  return lines.join('\n')
}

export function transformPromptTextWithDlcVariableDesign(text = '', design = null) {
  let nextText = String(text ?? '')
  if (!nextText) return ''

  nextText = nextText
    .replace(/\{\{DLC_VARIABLE_STRUCTURE\}\}/g, buildDlcVariableStructureReferenceText(design))
    .replace(/\{\{DLC_VARIABLE_ALIAS_OVERVIEW\}\}/g, buildDlcVariableAliasOverview(design))

  const mappings = getDlcPathAliasEntries(design)
    .map(entry => ({
      from: entry.canonicalPath,
      to: getEffectiveAliasPath(entry)
    }))
    .filter(mapping => mapping.from && mapping.to && mapping.from !== mapping.to)
    .sort((left, right) => right.from.length - left.from.length)

  mappings.forEach(mapping => {
    nextText = nextText.split(mapping.from).join(mapping.to)
  })

  return nextText
}

export function buildResolvedDlcVariablePromptPreset(rawPreset = null, design = null, fallbackPreset = null) {
  const normalizedPreset = normalizeDlcVariablePromptPreset(rawPreset, fallbackPreset)
  const resolvedWorldBooks = normalizedPreset.worldBooks.map(book => ({
    ...book,
    content: transformPromptTextWithDlcVariableDesign(book.content, design)
  }))

  return {
    ...normalizedPreset,
    worldBooks: resolvedWorldBooks
  }
}

function matchTemplatePath(actualPath = '', templatePath = '') {
  const actualSegments = splitPath(actualPath)
  const templateSegments = splitPath(templatePath)
  if (actualSegments.length !== templateSegments.length) return false

  for (let index = 0; index < templateSegments.length; index += 1) {
    const templateSegment = templateSegments[index]
    if (isTemplatePlaceholder(templateSegment)) continue
    if (templateSegment !== actualSegments[index]) return false
  }

  return true
}

function resolveAliasedKey(entries, parentCanonicalPath = '', key = '') {
  let matchedEntry = null

  entries.forEach(entry => {
    const canonicalSegments = splitPath(entry.canonicalPath)
    if (!canonicalSegments.length) return

    const leafKey = canonicalSegments[canonicalSegments.length - 1]
    if (isTemplatePlaceholder(leafKey) || leafKey !== key) return

    const parentTemplate = canonicalSegments.length > 1
      ? `/${canonicalSegments.slice(0, -1).join('/')}`
      : ''

    if (!matchTemplatePath(parentCanonicalPath, parentTemplate)) return

    if (!matchedEntry || canonicalSegments.length > splitPath(matchedEntry.canonicalPath).length) {
      matchedEntry = entry
    }
  })

  if (!matchedEntry) return key
  const aliasLeaf = getLeafSegment(getEffectiveAliasPath(matchedEntry))
  return aliasLeaf || key
}

export function createAliasedVariableSnapshot(snapshot = null, design = null) {
  const entries = getDlcPathAliasEntries(design)
  const safeSnapshot = cloneData(snapshot, snapshot)

  const walk = (node, currentCanonicalPath = '') => {
    if (Array.isArray(node)) {
      return node.map(item => walk(item, currentCanonicalPath))
    }

    if (!node || typeof node !== 'object') {
      return node
    }

    const nextObject = {}
    Object.entries(node).forEach(([key, value]) => {
      const aliasKey = resolveAliasedKey(entries, currentCanonicalPath, key)
      const nextCanonicalPath = currentCanonicalPath ? `${currentCanonicalPath}/${key}` : `/${key}`
      nextObject[aliasKey] = walk(value, nextCanonicalPath)
    })

    return nextObject
  }

  return walk(safeSnapshot, '')
}

export function restoreCanonicalVariableSnapshot(snapshot = null, design = null) {
  const safeSnapshot = cloneData(snapshot, snapshot)

  // 始终通过 normalizeDlcVariableDesign 获取映射；即使 design 为空，
  // 也会回退到默认变量结构设计，从而兼容根级时间等默认别名路径。
  const aliasEntries = getDlcPathAliasEntries(design)
  const cachedMappings = aliasEntries
    .map(entry => {
      const fromPath = getEffectiveAliasPath(entry)
      const toPath = normalizePath(entry.canonicalPath)
      return {
        fromPath,
        toPath,
        fromSegments: splitPath(fromPath),
        toSegments: splitPath(toPath)
      }
    })
    .sort((left, right) => right.fromSegments.length - left.fromSegments.length)

  // 如果没有任何有效别名映射条目，也直接短路返回
  if (cachedMappings.length === 0) {
    return safeSnapshot
  }

  // 使用预构建的映射表执行快速路径转换
  const mapPathFast = (aliasPath) => {
    const normalizedPath = normalizePath(aliasPath)
    if (!normalizedPath) return normalizedPath

    for (const mapping of cachedMappings) {
      const matched = matchTemplatePrefix(normalizedPath, mapping.fromPath)
      if (!matched) continue

      const rebuiltSegments = [
        ...buildSegmentsFromTemplate(mapping.toPath, matched.placeholderValues),
        ...matched.restSegments
      ]
      return rebuiltSegments.length ? `/${rebuiltSegments.join('/')}` : normalizedPath
    }

    return normalizedPath
  }

  const walk = (node, currentAliasPath = '') => {
    if (Array.isArray(node)) {
      return node.map(item => walk(item, currentAliasPath))
    }

    if (!node || typeof node !== 'object') {
      return node
    }

    const nextObject = {}
    Object.entries(node).forEach(([key, value]) => {
      const nextAliasPath = currentAliasPath ? `${currentAliasPath}/${key}` : `/${key}`
      const canonicalPath = mapPathFast(nextAliasPath)
      const canonicalKey = getLeafSegment(canonicalPath) || key
      nextObject[canonicalKey] = walk(value, nextAliasPath)
    })

    return nextObject
  }

  return walk(safeSnapshot, '')
}

export function groupDlcVariableEntriesBySection(design = null) {
  const groups = []
  const groupMap = new Map()

  getDlcVariableDesignEntries(design).forEach(entry => {
    const sectionKey = entry.section || 'custom'
    if (!groupMap.has(sectionKey)) {
      const group = {
        key: sectionKey,
        label: entry.sectionLabel || '未分类',
        entries: []
      }
      groupMap.set(sectionKey, group)
      groups.push(group)
    }
    groupMap.get(sectionKey).entries.push(entry)
  })

  return groups
}

export function createEmptyDlcPromptBook() {
  return {
    id: `dlc_book_${Date.now().toString(36)}`,
    name: '新提示词条目',
    content: '',
    enabled: true,
    triggerMode: 'blue',
    depth: 5,
    role: 'user',
    keywords: []
  }
}

export const DEFAULT_DLC_VARIABLE_STRUCTURE_DEFINITIONS = cloneData(VARIABLE_STRUCTURE_DEFINITIONS, [])
