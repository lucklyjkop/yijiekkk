function joinBasePath(basePath, relativePath) {
  const normalizedBase = String(basePath || '/').replace(/\/+$/, '')
  const normalizedRelative = String(relativePath || '').replace(/^\/+/, '')
  return normalizedBase ? `${normalizedBase}/${normalizedRelative}` : `/${normalizedRelative}`
}

const SKILL_ICON_PUBLIC_BASE = joinBasePath(import.meta.env.BASE_URL, 'skilltianfu')

const STEALTH_MOBILITY_SKILL_KEYWORDS = [
  '潜行', '潜伏', '潜藏', '潜踪', '隐匿', '隐身', '隐遁', '匿形', '遁形', '遁影',
  '暗影', '幽影', '影遁', '影步', '影闪', '影舞', '月影', '夜影', '黑雾', '烟幕',
  '迷踪', '迷影', '无影', '无声', '无踪', '鬼步', '鬼影', '幻步', '残影', '诡步',
  '诡行', '幽步', '幽遁', '虚化', '虚步', '灵体', '幽魂', '夜行', '潜伏者', '隐秘行动',
  '隐杀', '匿踪', '魅影', '影化', '雾化', 'stealth', 'shadow', 'cloak', 'vanish', 'ghost',
  'phaseout', 'shroud', 'stalker', 'fadeout', 'invisible'
]

const ASSASSIN_KILL_SKILL_KEYWORDS = [
  '刺客', '刺杀号', '刺杀', '绝杀', '暗杀', '暗杀号', '暗刃', '暗刺', '影刺', '影杀号',
  '袭杀', '袭刺', '背刺', '偷袭', '伏击', '夜袭', '割喉', '封喉', '断喉', '灭口',
  '索命', '取命', '瞬杀', '秒杀', '绝命', '绝命刺', '断命', '致命刺', '毒刃', '毒刺',
  '血刺', '飞刀', '暗器', '袖剑', '匕首', '短匕', '双匕', '手里剑', '苦无', '投刀',
  '投刃', '影袭', '绝影刺', '追命刺', '绝息', 'knife', 'dagger', 'assassin', 'backstab', 'ambush',
  'stab', 'execute', 'finisher', 'silentkill', 'cutthroat'
]

const MELEE_WEAPON_SKILL_KEYWORDS = [
  '剑', '剑技', '剑术', '剑法', '剑势', '剑式', '剑招', '剑舞', '剑气', '剑芒',
  '剑意', '剑心', '剑魂', '剑岚', '剑罡', '剑阵', '剑诀', '御剑', '飞剑', '拔剑',
  '拔刀斩', '居合', '居合斩', '快剑', '迅剑', '重剑', '大剑', '巨剑', '双剑', '短剑',
  '长剑', '细剑', '魔剑', '圣剑', '黑剑', '光剑', '符剑', '灵剑', '一刀流', '二刀流',
  '刀', '刀技', '刀术', '刀法', '刀势', '刀式', '刀招', '刀意', '刀气', '刀芒',
  '刀舞', '刀岚', '刀罡', '霸刀', '狂刀', '血刀', '魔刀', '太刀', '短刀', '长刀',
  '双刀', '连刀', '拔刀', '斩', '斩击', '斩杀', '横斩', '纵斩', '连斩', '二连斩',
  '三连斩', '十字斩', '月牙斩', '回旋斩', '裂空斩', '破空斩', '断空斩', '裂地斩', '断岳斩', '弧光斩',
  '燕返', '一闪', '闪斩', '刃闪', '刃舞', '刃风', '刃牙', '武技', '武艺', '武斗',
  '战技', '奥义', '秘剑', '秘刀', '流派技', '绝技', '斧', '斧技', '斧术', '斧法',
  '战斧', '巨斧', '断头斧', '锤', '锤技', '锤术', '战锤', '重锤', '大锤', '镰',
  '镰刀', '镰技', '镰术', '拳', '拳技', '拳术', '拳法', '拳斗', '掌', '掌法',
  '掌击', '爪', '爪技', '爪击', '腿技', '腿法', '踢技', '膝击', '肘击', '格斗',
  '搏击', '体术', '武斗术', '百裂拳', '碎骨拳', '铁拳', '冲拳', '崩拳', '寸拳', '裂爪',
  '斗殴', '近战', '白刃', '兵刃', '武斗家', '武者', '斗士', '剑豪', '刀客', '刃击',
  'sword', 'blade', 'slash', 'slashing', 'katana', 'saber', 'rapier', 'greatsword', 'dualblade', 'fist',
  'punch', 'kick', 'melee', 'martial', 'claw', 'axe', 'hammer', 'scythe'
]

const PIERCE_WEAPON_SKILL_KEYWORDS = [
  '枪', '枪技', '枪术', '枪法', '枪势', '枪式', '枪招', '枪意', '枪芒', '枪舞',
  '枪阵', '长枪', '短枪', '战枪', '骑枪', '龙枪', '圣枪', '魔枪', '影枪', '破军枪',
  '回马枪', '突击枪', '突刺', '刺击', '穿刺', '贯穿', '穿透', '破甲', '破盾', '穿心',
  '透骨', '矛', '矛技', '矛术', '矛法', '战矛', '长矛', '短矛', '投矛', '标枪',
  '戟', '戟技', '戟法', '方天画戟', '三叉戟', '叉击', '鱼叉', '穿云刺', '螺旋枪', '贯日枪',
  '穿杨刺', '破军刺', '夺命枪', '飞矛', '冲锋枪术', '捅刺', '枪舞术', '矛舞术', 'pierce', 'thrust',
  'impale', 'spear', 'lance', 'pike', 'halberd', 'trident', 'javelin'
]

const RANGED_WEAPON_SKILL_KEYWORDS = [
  '弓', '弓技', '弓术', '弓法', '弓势', '弓式', '箭', '箭技', '箭术', '箭法',
  '箭雨', '箭阵', '箭幕', '箭网', '箭舞', '箭矢', '连射', '散射', '速射', '齐射',
  '齐发', '贯射', '穿杨', '追踪箭', '追风箭', '破甲箭', '爆裂箭', '蓄力射击', '精准射击', '远射',
  '狙击', '狙杀', '点射', '射击', '扫射', '重射', '穿云箭', '流星箭', '多重射击', '弩',
  '弩箭', '弩炮', '重弩', '轻弩', '连弩', '火铳', '火枪', '铳击', '步枪', '手炮',
  '枪械', '炮击', '弹幕', '子弹', '飞矢', '猎杀号', '鹰眼', '百步穿杨', '弓骑', '长弓',
  '短弓', '追猎', '远程', '弹射', '暴风箭', '破魔箭', '裂空箭', 'bow', 'archery', 'arrow',
  'volley', 'barrage', 'multishot', 'ranged', 'shot', 'shoot', 'snipe', 'sniper', 'crossbow', 'bolt',
  'rifle', 'gunshot', 'marksman'
]

const SKILL_ICON_FALLBACK_FILES = [
  'fa1.png', 'fa10.png', 'fa11.png', 'fa12.png', 'fa100.png',
  'fa101.png', 'fa102.png', 'fa103.png', 'fa104.png', 'fa105.png',
  'fa106.png', 'fa107.png', 'fa108.png', 'fa109.png', 'fa110.png',
  'fa111.png', 'fa112.png', 'fa113.png', 'fa114.png', 'fa115.png',
  'fa116.png', 'fa120.png', 'fa1000.png', 'fa1001.png', 'fa1002.png',
  'fa1003.png', 'fa1004.png', 'fa1005.png', 'fa1006.png', 'fa1007.png',
  'fa1008.png', 'fa1009.png', 'fa1010.png', 'fa1011.png', 'fa1012.png',
  'fa1013.png', 'fa1014.png', 'fa1015.png', 'fa1016.png', 'fa1017.png',
  'fa1018.png', 'fa1019.png', 'fa1020.png', 'fa1021.png', 'fa1022.png',
  'fa1023.png', 'fa1024.png', 'fa1025.png', 'fa1026.png', 'fa1027.png',
  'fa1028.png', 'fa1029.png', 'fa1030.png', 'fa1031.png', 'fa1032.png',
  'fa1033.png', 'fa1034.png', 'fa1035.png', 'fa1036.png', 'fa1037.png',
  'fa1038.png', 'fa1039.png', 'fa1040.png', 'fa1041.png', 'fa1042.png',
  'fa1043.png', 'fa1044.png', 'fa1045.png', 'fa1046.png', 'fa1047.png',
  'fa1048.png', 'fa1049.png', 'fa1050.png', 'fa1051.png', 'fa1052.png',
  'fa1053.png', 'fa1054.png', 'fa1055.png', 'fa1056.png', 'fa1057.png',
  'fa1058.png', 'fa1059.png', 'fa1060.png', 'fa1061.png', 'fa1062.png',
  'fa1063.png', 'fa1064.png', 'fa1065.png', 'fa1066.png', 'fa1067.png',
  'fa1068.png', 'fa1069.png', 'fa1070.png', 'fa1071.png', 'fa1072.png',
  'fa1073.png', 'fa1074.png', 'fa1075.png', 'fa1076.png', 'fa1077.png',
  'fa1078.png', 'fa1079.png', 'fa1080.png'
]

const skillIconUrls = SKILL_ICON_FALLBACK_FILES
  .map(fileName => joinBasePath(import.meta.env.BASE_URL, `skilltianfu/16x16/${fileName}`))
  .filter(Boolean)

const SKILL_ICON_RULES = [
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/summoning_spell.png`,
    allOf: [['亡灵', '召唤'], ['元素', '召唤'], ['契约', '召唤'], ['魔物', '召唤']],
    anyOf: ['召唤', '召来', '通灵', '唤灵', '唤兽', '唤魔', '式神', '使魔', '英灵', '契灵', '傀儡术', '魔偶', 'summon', 'summoning', 'necromancy']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/teleportation_spell.png`,
    allOf: [['空间', '转移'], ['瞬', '步'], ['闪', '现']],
    anyOf: ['瞬移', '传送', '闪现', '跃迁', '位移', '折跃', '穿梭', '遁空', '相位', '空间魔法', '闪步', '瞬步', 'teleport', 'blink', 'warp', 'phase']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/thorn_vine_spell.png`,
    allOf: [['荆', '棘'], ['藤', '蔓'], ['自然', '缠绕']],
    anyOf: ['荆棘', '藤蔓', '树藤', '缠绕', '根须', '自然', '木灵', '森罗', '花藤', '蔓生', 'thorn', 'vine', 'nature', 'root']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/lightning_spell.png`,
    allOf: [['雷', '枪'], ['雷', '击'], ['电', '闪']],
    anyOf: ['雷', '电', '霆', '霹雳', '落雷', '雷暴', '雷鸣', '轰雷', '闪电', 'lightning', 'thunder', 'volt', 'shock']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/ice_spell.png`,
    allOf: [['寒', '冰'], ['冰', '枪'], ['冰', '锥'], ['霜', '冻']],
    anyOf: ['冰', '霜', '冻', '寒', '雪', '凝结', '零度', '极寒', 'ice', 'frost', 'freeze', 'blizzard']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/water_spell.png`,
    allOf: [['水', '流'], ['潮', '汐'], ['海', '浪']],
    anyOf: ['水流', '潮汐', '海浪', '激流', '浪潮', '海啸', '水枪', '水刃', '涌泉', 'water', 'tidal', 'wave', 'aqua']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/on_fire_(burning).png`,
    anyOf: ['燃烧', '灼烧', '点燃', '焚身', 'burn', 'burning', 'ignite']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/fire_spell_2.png`,
    allOf: [['火', '球'], ['炎', '爆'], ['爆', '炎'], ['烈', '焰']],
    anyOf: ['火', '炎', '焰', '灼', '燃', '熔', '爆炎', '炎爆', '赤焰', '业火', '火球', '烈火', 'fire', 'flame', 'inferno', 'blaze']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/healing_spell.png`,
    allOf: [['圣', '疗'], ['神', '愈']],
    anyOf: ['治疗', '治愈', '疗愈', '愈合', '回复', '回春', '复苏', '圣疗', '医治', 'heal', 'healing', 'cure', 'recovery']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/regeneration.png`,
    anyOf: ['再生', '复原', '自愈', '生息', 'regen', 'regeneration']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/mana_replenish.png`,
    anyOf: ['法力', '魔力', '回蓝', '冥想', '魔能', '蓝量', '奥术', '秘法', '魔导', 'arcane', 'mana', 'magic', 'sorcery']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/divine_protection_spell.png`,
    anyOf: ['护盾', '护体', '屏障', '结界', '庇护', '守护', '神佑', '圣盾', '护佑', '壁垒', '铁壁', '金钟', 'shield', 'barrier', 'guard', 'protection']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/defense_boost.png`,
    anyOf: ['防御强化', '守势', '格挡', '招架', '御守', '坚守', '护甲强化', 'block', 'parry', 'defense']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/blinding_light_spell.png`,
    allOf: [['圣', '光'], ['光', '耀'], ['神', '圣'], ['光', '明']],
    anyOf: ['圣光', '神圣', '净化', '审判', '耀光', '光耀', '光明', '辉光', '圣裁', 'holy', 'light', 'purify', 'judgement']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/blinded.png`,
    anyOf: ['致盲', '失明', '炫目', 'blind', 'blinding']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/cursed_(disarmed+silenced).png`,
    anyOf: ['诅咒', '厄运', '咒杀', 'curse', 'cursed', 'hex']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/glow.png`,
    anyOf: ['光环', '辉耀', '闪耀', 'aura', 'glow']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/poisoned.png`,
    anyOf: ['中毒', '毒', '剧毒', '毒雾', '毒液', '腐毒', '蛇毒', '瘴气', 'poison', 'venom', 'toxic']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/poison_dagger.png`,
    allOf: [['毒', '刃'], ['毒', '刺'], ['暗', '杀'], ['背', '刺']],
    anyOf: ASSASSIN_KILL_SKILL_KEYWORDS
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/bleeding.png`,
    anyOf: ['流血', '割裂', '撕裂', '出血', '血刃', '血斩', 'bleed', 'bleeding', 'rend']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/stunned.png`,
    anyOf: ['眩晕', '击晕', '震慑', '昏迷', '闷击', 'stun', 'stunned']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/paralyzed.png`,
    anyOf: ['麻痹', '感电', '瘫痪', 'paralyze', 'paralysis']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/silenced.png`,
    anyOf: ['沉默', '封口', '禁言', 'silence', 'silenced']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/slowed.png`,
    anyOf: ['减速', '迟缓', '缓速', '缓行', 'slow', 'slowed']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/confused.png`,
    anyOf: ['混乱', '迷乱', '魅惑', '惑乱', 'confuse', 'confused', 'charm']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/sleeping.png`,
    anyOf: ['睡眠', '沉睡', '催眠', 'sleep', 'sleeping', 'hypnosis']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Debuffs/disarmed.png`,
    anyOf: ['缴械', '卸武', 'disarm', 'disarmed']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/counterspell.png`,
    anyOf: ['反制', '反击', '反射', '弹反', '格反', '回击', '截击', '破招', 'counter', 'counterspell', 'riposte']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/attack_speed_boost.png`,
    anyOf: ['连击', '速射', '快剑', '迅斩', '急袭', '狂袭', '多重射击', '连射', '疾斩', 'attack speed', 'rapid', 'multi shot']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/critical_boost.png`,
    anyOf: ['暴击', '会心', '致命', '必杀', '穿杨', '爆头', 'critical', 'crit', 'fatal']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/swiftness.png`,
    anyOf: ['迅捷', '疾风', '风行', '风步', '加速', '闪避', '轻身', '神行', '疾走', '风刃', '风暴', 'swift', 'haste', 'dash', 'wind']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/magic_amplification.png`,
    anyOf: ['增幅', '强化', '赋能', '附魔', '魔化', '狂暴', '战吼', '爆发', '专注', '蓄力', '觉醒', '超载', 'amplify', 'empower', 'enchant', 'berserk']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/knockback_boost.png`,
    anyOf: ['击退', '震飞', '冲撞', 'knockback', 'bash']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/knockback_resistance.png`,
    anyOf: ['霸体', '抗击退', '稳固', '不动如山', 'tenacity', 'steadfast']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/lucky_boost.png`,
    anyOf: ['幸运', '祝福', '鸿运', 'luck', 'lucky']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/element_boost.png`,
    anyOf: ['元素强化', '属性强化', '元素附着', '元素共鸣', 'element', 'elemental']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/negative_status_resistance.png`,
    anyOf: ['净心', '抗性', '免疫', '耐性', '抗咒', 'resistance', 'immune', 'immunity']
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/ghost_form_(physical_damage_immunity).png`,
    anyOf: STEALTH_MOBILITY_SKILL_KEYWORDS
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/attack_boost.png`,
    anyOf: MELEE_WEAPON_SKILL_KEYWORDS
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Spells/poison_dagger.png`,
    anyOf: PIERCE_WEAPON_SKILL_KEYWORDS
  },
  {
    icon: `${SKILL_ICON_PUBLIC_BASE}/Buffs/critical_boost.png`,
    anyOf: RANGED_WEAPON_SKILL_KEYWORDS
  }
]

function normalizeSkillKeywordText(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[\s_\-—·•:：,，.。!！?？/\\()（）[\]【】「」『』"'`~]+/g, '')
}

function matchesAnyKeyword(normalizedText, keywords = []) {
  return keywords.some(keyword => normalizedText.includes(normalizeSkillKeywordText(keyword)))
}

function matchesAllKeywordGroup(normalizedText, groups = []) {
  return groups.some(group => group.every(keyword => normalizedText.includes(normalizeSkillKeywordText(keyword))))
}

function resolveRuleBasedSkillIcon(seedName) {
  const normalizedText = normalizeSkillKeywordText(seedName)
  if (!normalizedText) return ''

  const matchedRule = SKILL_ICON_RULES.find(rule => {
    if (matchesAllKeywordGroup(normalizedText, rule.allOf)) return true
    if (matchesAnyKeyword(normalizedText, rule.anyOf)) return true
    return false
  })

  return matchedRule?.icon || ''
}

const getSeededRandomSkillIcon = (seedName) => {
  if (!skillIconUrls.length) return ''
  if (!seedName) return skillIconUrls[0]

  let hash = 0
  for (let i = 0; i < seedName.length; i++) {
    hash = seedName.charCodeAt(i) + ((hash << 5) - hash)
  }

  return skillIconUrls[Math.abs(hash) % skillIconUrls.length]
}

const getRandomSkillIcon = (seedName) => {
  return resolveRuleBasedSkillIcon(seedName) || getSeededRandomSkillIcon(seedName)
}

export { getRandomSkillIcon as getPlayerDetailSkillIcon }

