<template>
  <Teleport to="body">
    <Transition name="gift-modal">
      <div v-if="visible" class="gift-modal-overlay" @click.self="$emit('close')">
        <div class="gift-modal-panel">
          <!-- 头部 -->
          <header class="gift-modal-header">
            <h3 class="gift-modal-title">
              <i class="fas fa-gift"></i>
              赠礼
            </h3>
            <button class="gift-modal-close" @click="$emit('close')" title="关闭">
              <i class="fas fa-times"></i>
            </button>
          </header>

          <!-- @目标提示 -->
          <div v-if="mentionTarget" class="gift-target-bar">
            <span class="gift-target-label">赠送对象：</span>
            <span class="gift-target-name">@{{ mentionTarget.player_name }}</span>
            <button class="gift-target-clear" @click="$emit('clearMention')" title="取消指定">
              <i class="fas fa-times-circle"></i>
            </button>
          </div>
          <div v-else class="gift-target-bar gift-target-all">
            <span class="gift-target-label">赠送对象：</span>
            <span class="gift-target-name">所有人</span>
          </div>

          <!-- 标签页 -->
          <div class="gift-tabs">
            <button
              v-for="tab in tabs"
              :key="tab.key"
              class="gift-tab"
              :class="{ active: activeTab === tab.key }"
              @click="activeTab = tab.key"
            >
              <i :class="tab.icon"></i>
              <span>{{ tab.label }}</span>
              <span v-if="getTabCount(tab.key) > 0" class="gift-tab-count">{{ getTabCount(tab.key) }}</span>
            </button>
          </div>

          <!-- 物品列表 -->
          <div class="gift-list-area">
            <!-- 背包物品 -->
            <template v-if="activeTab === 'item'">
              <div v-if="inventoryItems.length === 0" class="gift-empty">
                <i class="fas fa-box-open"></i>
                <p>背包空空如也</p>
              </div>
              <div v-else class="gift-grid">
                <button
                  v-for="(item, idx) in inventoryItems"
                  :key="'item-' + idx"
                  class="gift-item-card"
                  :class="{ selected: selectedGift?.type === 'item' && selectedGift?.index === idx }"
                  @click="selectGift('item', idx, item)"
                >
                  <div class="gift-item-icon">
                    <i v-if="getGiftIconType(getGiftItemIcon(item)) === 'class'" :class="getGiftItemIcon(item)"></i>
                    <img v-else-if="getGiftIconType(getGiftItemIcon(item)) === 'url'" :src="getGiftItemIcon(item)" class="gift-icon-img" />
                    <span v-else class="gift-icon-emoji">{{ getGiftItemIcon(item) }}</span>
                  </div>
                  <div class="gift-item-name">{{ getItemName(item) }}</div>
                  <div v-if="getItemDetail(item)" class="gift-item-detail">{{ getItemDetail(item) }}</div>
                </button>
              </div>
            </template>

            <!-- 天赋 -->
            <template v-if="activeTab === 'talent'">
              <div v-if="talents.length === 0" class="gift-empty">
                <i class="fas fa-star"></i>
                <p>暂无天赋</p>
              </div>
              <div v-else class="gift-grid">
                <button
                  v-for="(talent, idx) in talents"
                  :key="'talent-' + idx"
                  class="gift-item-card"
                  :class="{ selected: selectedGift?.type === 'talent' && selectedGift?.index === idx }"
                  @click="selectGift('talent', idx, talent)"
                >
                  <div class="gift-item-icon talent-icon">
                    <i v-if="getGiftIconType(getGiftTalentIcon(talent)) === 'class'" :class="getGiftTalentIcon(talent)"></i>
                    <img v-else-if="getGiftIconType(getGiftTalentIcon(talent)) === 'url'" :src="getGiftTalentIcon(talent)" class="gift-icon-img" />
                    <span v-else class="gift-icon-emoji">{{ getGiftTalentIcon(talent) }}</span>
                  </div>
                  <div class="gift-item-name">{{ getTalentName(talent) }}</div>
                </button>
              </div>
            </template>

            <!-- 技能 -->
            <template v-if="activeTab === 'skill'">
              <div v-if="skills.length === 0" class="gift-empty">
                <i class="fas fa-bolt"></i>
                <p>暂无技能</p>
              </div>
              <div v-else class="gift-grid">
                <button
                  v-for="(skill, idx) in skills"
                  :key="'skill-' + idx"
                  class="gift-item-card"
                  :class="{ selected: selectedGift?.type === 'skill' && selectedGift?.index === idx }"
                  @click="selectGift('skill', idx, skill)"
                >
                  <div class="gift-item-icon skill-icon">
                    <i v-if="getGiftIconType(getGiftSkillIcon(skill)) === 'class'" :class="getGiftSkillIcon(skill)"></i>
                    <img v-else-if="getGiftIconType(getGiftSkillIcon(skill)) === 'url'" :src="getGiftSkillIcon(skill)" class="gift-icon-img" />
                    <span v-else class="gift-icon-emoji">{{ getGiftSkillIcon(skill) }}</span>
                  </div>
                  <div class="gift-item-name">{{ getSkillName(skill) }}</div>
                </button>
              </div>
            </template>

            <!-- 人物（在场/离场/重点） -->
            <template v-if="activeTab === 'npc'">
              <div v-if="allNpcs.length === 0" class="gift-empty">
                <i class="fas fa-users"></i>
                <p>暂无人物</p>
              </div>
              <template v-else>
                <!-- 在场 -->
                <div v-if="npcsByCategory['在场'].length > 0" class="gift-npc-section">
                  <div class="gift-npc-section-title">
                    <i class="fas fa-eye"></i> 在场
                    <span class="gift-npc-section-count">{{ npcsByCategory['在场'].length }}</span>
                  </div>
                  <div class="gift-grid">
                    <button
                      v-for="(npc, idx) in npcsByCategory['在场']"
                      :key="'npc-present-' + idx"
                      class="gift-item-card npc-card"
                      :class="{ selected: selectedGift?.type === 'npc' && selectedGift?.npcId === npc.id }"
                      @click="selectNpc(npc)"
                    >
                      <div class="gift-item-icon npc-icon npc-present"><i class="fas fa-user"></i></div>
                      <div class="gift-item-name">{{ npc.displayName }}</div>
                      <div v-if="npc.job" class="gift-item-detail">{{ npc.job }}</div>
                    </button>
                  </div>
                </div>
                <!-- 重点 -->
                <div v-if="npcsByCategory['重点'].length > 0" class="gift-npc-section">
                  <div class="gift-npc-section-title">
                    <i class="fas fa-star"></i> 重点
                    <span class="gift-npc-section-count">{{ npcsByCategory['重点'].length }}</span>
                  </div>
                  <div class="gift-grid">
                    <button
                      v-for="(npc, idx) in npcsByCategory['重点']"
                      :key="'npc-important-' + idx"
                      class="gift-item-card npc-card"
                      :class="{ selected: selectedGift?.type === 'npc' && selectedGift?.npcId === npc.id }"
                      @click="selectNpc(npc)"
                    >
                      <div class="gift-item-icon npc-icon npc-important"><i class="fas fa-star"></i></div>
                      <div class="gift-item-name">{{ npc.displayName }}</div>
                      <div v-if="npc.job" class="gift-item-detail">{{ npc.job }}</div>
                    </button>
                  </div>
                </div>
                <!-- 离场 -->
                <div v-if="npcsByCategory['离场'].length > 0" class="gift-npc-section">
                  <div class="gift-npc-section-title">
                    <i class="fas fa-eye-slash"></i> 离场
                    <span class="gift-npc-section-count">{{ npcsByCategory['离场'].length }}</span>
                  </div>
                  <div class="gift-grid">
                    <button
                      v-for="(npc, idx) in npcsByCategory['离场']"
                      :key="'npc-absent-' + idx"
                      class="gift-item-card npc-card npc-absent-card"
                      :class="{ selected: selectedGift?.type === 'npc' && selectedGift?.npcId === npc.id }"
                      @click="selectNpc(npc)"
                    >
                      <div class="gift-item-icon npc-icon npc-absent"><i class="fas fa-user-slash"></i></div>
                      <div class="gift-item-name">{{ npc.displayName }}</div>
                      <div v-if="npc.job" class="gift-item-detail">{{ npc.job }}</div>
                    </button>
                  </div>
                </div>
              </template>
            </template>
          </div>

          <!-- 字数提示 + 确认栏 -->
          <div v-if="selectedGift && giftDataOverLimit" class="gift-overlimit-warn">
            <i class="fas fa-exclamation-triangle"></i>
            该赠品数据超出9000字限制（当前{{ giftDataLength }}字），请选择较简单的赠品
          </div>
          <footer v-if="selectedGift" class="gift-confirm-bar">
            <div class="gift-confirm-info">
              <span class="gift-confirm-label">已选：</span>
              <span class="gift-confirm-name">{{ selectedGift.displayName }}</span>
              <span class="gift-data-size">{{ giftDataLength }}/9000字</span>
            </div>
            <button
              class="gift-confirm-btn"
              :disabled="sending || giftDataOverLimit"
              @click="confirmSend"
            >
              <i class="fas fa-paper-plane"></i>
              {{ sending ? '赠送中…' : '确认赠送' }}
            </button>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useAppStore } from '@/stores/appStore'

const props = defineProps({
  visible: Boolean,
  mentionTarget: Object
})

const emit = defineEmits(['close', 'send', 'clearMention'])

const appStore = useAppStore()
const activeTab = ref('item')
const selectedGift = ref(null)
const sending = ref(false)

const tabs = [
  { key: 'item', label: '背包', icon: 'fas fa-cube' },
  { key: 'talent', label: '天赋', icon: 'fas fa-star' },
  { key: 'skill', label: '技能', icon: 'fas fa-bolt' },
  { key: 'npc', label: '人物', icon: 'fas fa-user' }
]

function getVariableState() {
  try {
    const vars = appStore.gameGlobalVars || []
    const stateVar = vars.find(v => v.name === 'variableSystemState')
    return stateVar?.value || {}
  } catch (_) {
    return {}
  }
}

const inventoryItems = computed(() => {
  const state = getVariableState()
  const player = state?.player || {}
  const items = player.inventory || player.items || player.物品列表 || player.物品 || player.背包
  return Array.isArray(items) ? items.filter(Boolean) : []
})

const talents = computed(() => {
  const state = getVariableState()
  const player = state?.player || {}
  const t = player.天赋 || player.talents
  return Array.isArray(t) ? t.filter(Boolean) : []
})

const skills = computed(() => {
  const state = getVariableState()
  const player = state?.player || {}
  const s = player.技能列表 || player.skills
  return Array.isArray(s) ? s.filter(Boolean) : []
})

// 所有 NPC 分类
const allNpcs = computed(() => {
  const state = getVariableState()
  const npcs = state?.npcs || {}
  const result = []
  for (const [id, npc] of Object.entries(npcs)) {
    if (!npc || typeof npc !== 'object') continue
    const category = npc.人物分类 || npc.category || '在场'
    result.push({
      id,
      displayName: npc.姓名 || npc.name || id,
      job: npc.职业 || npc.job || '',
      category,
      data: JSON.parse(JSON.stringify(npc))
    })
  }
  return result
})

const npcsByCategory = computed(() => {
  const groups = { '在场': [], '离场': [], '重点': [] }
  for (const npc of allNpcs.value) {
    const cat = npc.category
    if (groups[cat]) {
      groups[cat].push(npc)
    } else {
      groups['在场'].push(npc) // 未知分类归到在场
    }
  }
  return groups
})

// 1000字限制
const giftDataLength = computed(() => {
  if (!selectedGift.value) return 0
  try {
    return JSON.stringify(selectedGift.value.data).length
  } catch (_) {
    return 0
  }
})

const giftDataOverLimit = computed(() => giftDataLength.value > 9000)

function getTabCount(key) {
  if (key === 'item') return inventoryItems.value.length
  if (key === 'talent') return talents.value.length
  if (key === 'skill') return skills.value.length
  if (key === 'npc') return allNpcs.value.length
  return 0
}

function getItemName(item) {
  if (typeof item === 'string') return item
  return item?.名称 || item?.name || item?.物品名 || item?.itemName || '未知物品'
}

function getItemDetail(item) {
  if (typeof item === 'string') return ''
  return item?.描述 || item?.description || item?.效果 || item?.effect || ''
}

function getTalentName(talent) {
  if (typeof talent === 'string') return talent
  return talent?.天赋名称 || talent?.名称 || talent?.name || talent?.天赋名 || '未知天赋'
}

function getSkillName(skill) {
  if (typeof skill === 'string') return skill
  return skill?.技能名称 || skill?.名称 || skill?.name || skill?.技能名 || '未知技能'
}

// ── 图标解析系统 ──

function joinGiftBasePath(basePath, relativePath) {
  const normalizedBase = String(basePath || '/').replace(/\/+$/, '')
  const normalizedRelative = String(relativePath || '').replace(/^\/+/, '')
  return normalizedBase ? `${normalizedBase}/${normalizedRelative}` : `/${normalizedRelative}`
}

const GIFT_SKILL_ICON_BASE = joinGiftBasePath(import.meta.env.BASE_URL, 'skilltianfu')

const GIFT_SKILL_ICON_FALLBACK_FILES = [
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

const giftSkillIconUrls = GIFT_SKILL_ICON_FALLBACK_FILES
  .map(f => joinGiftBasePath(import.meta.env.BASE_URL, `skilltianfu/16x16/${f}`))
  .filter(Boolean)

const GIFT_SKILL_ICON_RULES = [
  { icon: `${GIFT_SKILL_ICON_BASE}/Spells/fire_spell_2.png`, anyOf: ['火', '炎', '焰', '灼', '燃', '熔', '业火', '火球', '烈火', 'fire', 'flame', 'inferno', 'blaze'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Spells/ice_spell.png`, anyOf: ['冰', '霜', '冻', '寒', '雪', '极寒', 'ice', 'frost', 'freeze', 'blizzard'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Spells/lightning_spell.png`, anyOf: ['雷', '电', '霆', '霹雳', '闪电', 'lightning', 'thunder', 'volt', 'shock'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Spells/healing_spell.png`, anyOf: ['治疗', '治愈', '疗愈', '回复', '复苏', '圣疗', 'heal', 'healing', 'cure', 'recovery'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Spells/divine_protection_spell.png`, anyOf: ['护盾', '屏障', '结界', '守护', '圣盾', '壁垒', 'shield', 'barrier', 'guard', 'protection'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Spells/blinding_light_spell.png`, anyOf: ['圣光', '神圣', '净化', '审判', '光明', '辉光', 'holy', 'light', 'purify', 'judgement'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Spells/summoning_spell.png`, anyOf: ['召唤', '唤灵', '唤兽', '通灵', '使魔', '英灵', 'summon', 'summoning', 'necromancy'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Spells/water_spell.png`, anyOf: ['水流', '潮汐', '海浪', '激流', 'water', 'tidal', 'wave', 'aqua'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Spells/thorn_vine_spell.png`, anyOf: ['荆棘', '藤蔓', '自然', '木灵', '森罗', 'thorn', 'vine', 'nature', 'root'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Spells/teleportation_spell.png`, anyOf: ['瞬移', '传送', '闪现', '跃迁', '空间', 'teleport', 'blink', 'warp', 'phase'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Debuffs/poisoned.png`, anyOf: ['毒', '剧毒', '毒液', '腐毒', '瘴气', 'poison', 'venom', 'toxic'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Spells/mana_replenish.png`, anyOf: ['魔力', '法力', '奥术', '秘法', '魔导', 'arcane', 'mana', 'magic', 'sorcery'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Buffs/attack_boost.png`, anyOf: ['剑', '刀', '斩', '拳', '斧', '锤', '格斗', '武技', '奥义', 'sword', 'blade', 'slash', 'melee', 'martial', 'axe', 'hammer'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Buffs/critical_boost.png`, anyOf: ['弓', '箭', '射击', '狙击', '远射', '弩', 'bow', 'arrow', 'ranged', 'shot', 'snipe'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Buffs/ghost_form_(physical_damage_immunity).png`, anyOf: ['潜行', '隐匿', '隐身', '暗影', '影步', '影遁', 'stealth', 'shadow', 'cloak', 'vanish', 'invisible'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Spells/poison_dagger.png`, anyOf: ['刺杀', '暗杀', '背刺', '匕首', '飞刀', '暗器', 'assassin', 'backstab', 'dagger', 'stab'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Buffs/swiftness.png`, anyOf: ['疾风', '加速', '闪避', '风行', '神行', '轻身', 'swift', 'haste', 'dash', 'wind'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Buffs/magic_amplification.png`, anyOf: ['强化', '附魔', '狂暴', '觉醒', '爆发', '蓄力', 'amplify', 'empower', 'enchant', 'berserk'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Buffs/defense_boost.png`, anyOf: ['防御', '格挡', '招架', '护甲', '坚守', 'block', 'parry', 'defense'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Spells/counterspell.png`, anyOf: ['反制', '反击', '反射', '弹反', '格反', '破招', 'counter', 'riposte'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Buffs/regeneration.png`, anyOf: ['再生', '复原', '自愈', 'regen', 'regeneration'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Buffs/attack_speed_boost.png`, anyOf: ['连击', '速射', '快剑', '急袭', '连斩', 'rapid', 'multi'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Debuffs/stunned.png`, anyOf: ['眩晕', '击晕', '震慑', 'stun', 'stunned'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Debuffs/bleeding.png`, anyOf: ['流血', '割裂', '撕裂', '出血', 'bleed', 'bleeding'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Debuffs/cursed_(disarmed+silenced).png`, anyOf: ['诅咒', '厄运', '咒杀', 'curse', 'hex'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Buffs/lucky_boost.png`, anyOf: ['幸运', '祝福', '鸿运', 'luck', 'lucky'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Spells/poison_dagger.png`, anyOf: ['枪', '矛', '戟', '突刺', '穿刺', '贯穿', 'spear', 'lance', 'pike', 'thrust', 'impale'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Buffs/glow.png`, anyOf: ['光环', '辉耀', '闪耀', 'aura', 'glow'] },
  { icon: `${GIFT_SKILL_ICON_BASE}/Debuffs/on_fire_(burning).png`, anyOf: ['燃烧', '灼烧', '点燃', 'burn', 'burning', 'ignite'] },
]

function normalizeGiftKeywordText(text = '') {
  return String(text).toLowerCase().replace(/[\s_\-—·•:：,，.。!！?？/\\()（）[\]【】「」『』"'`~]+/g, '')
}

function resolveGiftRuleIcon(name) {
  const t = normalizeGiftKeywordText(name)
  if (!t) return ''
  const rule = GIFT_SKILL_ICON_RULES.find(r => r.anyOf?.some(kw => t.includes(normalizeGiftKeywordText(kw))))
  return rule?.icon || ''
}

function getGiftSeededRandomIcon(name) {
  if (!giftSkillIconUrls.length) return ''
  if (!name) return giftSkillIconUrls[0]
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return giftSkillIconUrls[Math.abs(hash) % giftSkillIconUrls.length]
}

function getDefaultItemIcon(type) {
  const t = String(type ?? '').toLowerCase()
  if (t.includes('武器') || t.includes('weapon') || t.includes('剑') || t.includes('刀')) return 'fas fa-khanda'
  if (t.includes('弓') || t.includes('弩')) return 'fas fa-bullseye'
  if (t.includes('杖') || t.includes('staff')) return 'fas fa-wand-magic-sparkles'
  if (t.includes('消耗') || t.includes('药') || t.includes('potion')) return 'fas fa-flask'
  if (t.includes('甲') || t.includes('armor') || t.includes('衣') || t.includes('袍')) return 'fas fa-shirt'
  if (t.includes('饰') || t.includes('ring') || t.includes('accessory') || t.includes('戒') || t.includes('项链')) return 'fas fa-gem'
  if (t.includes('盾') || t.includes('shield')) return 'fas fa-shield-halved'
  if (t.includes('书') || t.includes('book') || t.includes('卷')) return 'fas fa-book'
  if (t.includes('食') || t.includes('food')) return 'fas fa-utensils'
  if (t.includes('材料') || t.includes('material')) return 'fas fa-gem'
  if (t.includes('头') || t.includes('head') || t.includes('帽') || t.includes('helm')) return 'fas fa-helmet-safety'
  if (t.includes('重要') || t.includes('key') || t.includes('钥匙')) return 'fas fa-key'
  return 'fas fa-cube'
}

function isGiftIconClass(icon) {
  if (!icon) return true
  const s = String(icon)
  return s.startsWith('fas ') || s.startsWith('fab ') || s.startsWith('far ') || s.includes('fa-') || s.includes('mdi-')
}

function isGiftIconUrl(icon) {
  if (!icon) return false
  const s = String(icon)
  return s.startsWith('http://') || s.startsWith('https://') || s.startsWith('data:') || s.startsWith('/') || s.startsWith('./') || s.includes('skilltianfu')
}

function getGiftIconType(icon) {
  if (!icon) return 'class'
  if (isGiftIconClass(icon)) return 'class'
  if (isGiftIconUrl(icon)) return 'url'
  return 'emoji'
}

function getGiftItemIcon(item) {
  if (typeof item === 'string') return 'fas fa-cube'
  return item?.icon || item?.图标 || getDefaultItemIcon(item?.type || item?.类型 || '杂物')
}

function getGiftTalentIcon(talent) {
  if (typeof talent === 'string') return resolveGiftRuleIcon(talent) || getGiftSeededRandomIcon(talent) || 'fas fa-star'
  const icon = talent?.icon || talent?.图标 || ''
  if (icon) return icon
  const name = getTalentName(talent)
  return resolveGiftRuleIcon(name) || getGiftSeededRandomIcon(name) || 'fas fa-star'
}

function getGiftSkillIcon(skill) {
  if (typeof skill === 'string') return resolveGiftRuleIcon(skill) || getGiftSeededRandomIcon(skill) || 'fas fa-bolt'
  const icon = skill?.icon || skill?.图标 || ''
  if (icon) return icon
  const name = getSkillName(skill)
  return resolveGiftRuleIcon(name) || getGiftSeededRandomIcon(name) || 'fas fa-bolt'
}

function selectGift(type, index, rawData) {
  let displayName = ''
  let data = rawData

  if (type === 'item') {
    displayName = getItemName(rawData)
    data = typeof rawData === 'string' ? rawData : JSON.parse(JSON.stringify(rawData))
  } else if (type === 'talent') {
    displayName = getTalentName(rawData)
    data = typeof rawData === 'string' ? rawData : JSON.parse(JSON.stringify(rawData))
  } else if (type === 'skill') {
    displayName = getSkillName(rawData)
    data = typeof rawData === 'string' ? rawData : JSON.parse(JSON.stringify(rawData))
  }

  if (selectedGift.value?.type === type && selectedGift.value?.index === index) {
    selectedGift.value = null
    return
  }

  selectedGift.value = { type, index, data, displayName }
}

function selectNpc(npc) {
  if (selectedGift.value?.type === 'npc' && selectedGift.value?.npcId === npc.id) {
    selectedGift.value = null
    return
  }
  selectedGift.value = {
    type: 'npc',
    npcId: npc.id,
    data: npc.data,
    displayName: npc.displayName
  }
}

async function confirmSend() {
  if (!selectedGift.value || sending.value || giftDataOverLimit.value) return
  sending.value = true

  emit('send', {
    giftType: selectedGift.value.type,
    giftData: selectedGift.value.data,
    giftDisplayName: selectedGift.value.displayName,
    targetUserId: props.mentionTarget?.user_id || null,
    targetPlayerName: props.mentionTarget?.player_name || null
  })

  setTimeout(() => {
    sending.value = false
    selectedGift.value = null
  }, 500)
}
</script>

<style scoped>
/* ── 核心动画 ── */
@keyframes p5-slide-in {
  0% { transform: translateY(50px) scale(0.9) rotate(-2deg); opacity: 0; }
  60% { transform: translateY(-5px) scale(1.02) rotate(1deg); opacity: 1; }
  100% { transform: translateY(0) scale(1) rotate(0); opacity: 1; }
}

@keyframes p5-glitch {
  0% { clip-path: polygon(0 2%, 100% 2%, 100% 5%, 0 5%); }
  20% { clip-path: polygon(0 15%, 100% 15%, 100% 15%, 0 15%); }
  40% { clip-path: polygon(0 10%, 100% 10%, 100% 20%, 0 20%); }
  60% { clip-path: polygon(0 1%, 100% 1%, 100% 2%, 0 2%); }
  80% { clip-path: polygon(0 33%, 100% 33%, 100% 33%, 0 33%); }
  100% { clip-path: polygon(0 44%, 100% 44%, 100% 44%, 0 44%); }
}

@keyframes flash-red {
  0% { box-shadow: 0 0 10px rgba(220, 20, 60, 0.4); }
  50% { box-shadow: 0 0 30px rgba(220, 20, 60, 0.8); }
  100% { box-shadow: 0 0 10px rgba(220, 20, 60, 0.4); }
}

@keyframes p5-bg-scroll {
  0% { background-position: 0 0; }
  100% { background-position: 40px 40px; }
}

/* ── 基础覆盖层 ── */
.gift-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(4px);
  /* 动态点阵背景 */
  background-image: radial-gradient(rgba(220, 20, 60, 0.15) 1px, transparent 1px);
  background-size: 20px 20px;
}

/* ── 主面板：P5 圆润风格 ── */
.gift-modal-panel {
  width: 90%;
  max-width: 500px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  position: relative;
  background-color: #e6e1d6; /* 柔和的米灰色，降低亮度不刺眼 */
  background-image: radial-gradient(#d0c9bb 1.5px, transparent 1.5px); /* 增加波普点阵底纹丰富细节 */
  background-size: 14px 14px;
  color: #111;
  border-radius: 28px 28px 28px 8px; /* 圆润大圆角 */
  border: 3px solid #111;
  box-shadow: 8px 8px 0px rgba(17,17,17,0.8);
  font-family: 'Arial Black', 'Impact', sans-serif;
  overflow: hidden;
}

/* 左上角红色装饰圆块 */
.gift-modal-panel::before {
  content: '';
  position: absolute;
  top: -20px; left: -20px;
  width: 120px; height: 120px;
  background: #dc143c;
  border-radius: 50%;
  z-index: 0;
  pointer-events: none;
}

/* ── 头部 ── */
.gift-modal-header {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px 12px;
  background: transparent;
  border-bottom: 2px dashed rgba(17,17,17,0.2);
}

.gift-modal-title {
  font-size: 20px;
  font-weight: 900;
  color: #fff;
  margin: 0;
  background: #111;
  padding: 6px 18px;
  border-radius: 20px;
  border: 2px solid #111;
  box-shadow: 2px 2px 0 #dc143c;
  transform: rotate(-2deg);
  display: flex;
  align-items: center;
  letter-spacing: 2px;
}

.gift-modal-title i {
  margin-right: 8px;
  font-size: 20px;
  color: #dc143c;
}

/* P5风格圆润错位按钮 */
.gift-modal-close {
  background: #dc143c;
  border: 2px solid #111;
  color: #fff;
  font-size: 20px;
  font-weight: 900;
  cursor: pointer;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transform: rotate(5deg);
  box-shadow: 2px 2px 0 #111;
  transition: all 0.2s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}

.gift-modal-close:hover {
  background: #111;
  color: #fff;
  transform: rotate(-10deg) scale(1.15);
  box-shadow: 3px 3px 0 #dc143c;
}

/* ── @目标栏：P5风格圆润对话框提示 ── */
.gift-target-bar {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 8px 20px;
  margin: 12px 16px 0;
  background: #fff;
  color: #111;
  font-size: 14px;
  font-weight: 900;
  border: 2px solid #111;
  border-radius: 20px;
  box-shadow: 2px 2px 0 rgba(0,0,0,0.2);
  transform: rotate(1deg);
  position: relative;
  align-self: flex-start;
  z-index: 2;
}

.gift-target-bar::after { display: none; }

.gift-target-label {
  color: #666;
}
.gift-target-name {
  color: #dc143c;
  font-size: 16px;
  letter-spacing: 1px;
}
.gift-target-all {
  background: #333;
  color: #fff;
}
.gift-target-all .gift-target-name {
  color: #fff;
}

.gift-target-clear {
  background: #000;
  border: none;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  padding: 4px;
  margin-left: auto;
  clip-path: circle(50% at 50% 50%);
  transition: background 0.2s;
}

.gift-target-clear:hover {
  background: #dc143c;
}

/* ── 标签页：P5 圆润块状 ── */
.gift-tabs {
  display: flex;
  gap: 8px;
  padding: 16px 20px;
  background: transparent;
  position: relative;
  z-index: 2;
}

.gift-tab {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 4px;
  border: 2px solid #111;
  border-radius: 16px;
  background: #eee;
  color: #555;
  font-family: 'Arial Black', "Noto Serif SC", sans-serif;
  font-size: 13px;
  font-weight: 900;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  position: relative;
  box-shadow: 2px 2px 0 #111;
}

.gift-tab::before { display: none; }

.gift-tab:hover {
  background: #fff;
  color: #111;
  transform: translateY(-2px);
  box-shadow: 4px 4px 0 #111;
}

.gift-tab.active {
  background: #111;
  color: #fff;
  transform: translateY(-2px) scale(1.05);
  box-shadow: 4px 4px 0 #dc143c;
  border-color: #111;
}

.gift-tab-count {
  font-size: 10px;
  background: rgba(0,0,0,0.3);
  color: inherit;
  padding: 2px 6px;
  border-radius: 10px;
  text-align: center;
  font-family: monospace;
}

.gift-tab.active .gift-tab-count {
  background: rgba(0,0,0,0.15);
}

/* ── 物品列表区 ── */
.gift-list-area {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 20px;
  scrollbar-width: thin;
  scrollbar-color: rgba(212, 168, 83, 0.4) transparent;
  position: relative;
}

/* 自定义滚动条 */
.gift-list-area::-webkit-scrollbar { width: 6px; }
.gift-list-area::-webkit-scrollbar-track { background: transparent; }
.gift-list-area::-webkit-scrollbar-thumb { background: rgba(212, 168, 83, 0.4); border-radius: 3px; }
.gift-list-area::-webkit-scrollbar-thumb:hover { background: rgba(212, 168, 83, 0.6); }


.gift-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 60px 20px;
  color: rgba(232, 224, 208, 0.2);
  font-size: 15px;
  font-weight: bold;
  letter-spacing: 2px;
  text-transform: uppercase;
}

.gift-empty i {
  font-size: 48px;
  opacity: 0.5;
  filter: drop-shadow(0 4px 8px rgba(0,0,0,0.5));
}

.gift-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 12px;
}

/* NPC 分区标题 */
.gift-npc-section { margin-bottom: 20px; }

.gift-npc-section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: bold;
  color: #d4a853;
  margin-bottom: 12px;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(212,168,83,0.2);
  letter-spacing: 1px;
}

.gift-npc-section-count {
  font-size: 11px;
  background: rgba(212, 168, 83, 0.15);
  padding: 2px 8px;
  border-radius: 12px;
  color: #ffda75;
}

/* ── 卡片设计：脱离常规框框的美化 ── */
.gift-item-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 18px 12px;
  background: #222;
  color: #eee;
  font-family: 'Arial Black', "Noto Serif SC", sans-serif;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  text-align: center;
  min-height: 100px;
  position: relative;
  /* 动态不规则圆角 */
  border-radius: 12px 30px 12px 30px;
  border: 2px solid #333;
  overflow: visible;
  /* 去除原来的 clip-path 防止切除阴影和溢出元素 */
}

/* 右下角装饰斑点 */
.gift-item-card::after {
  content: '';
  position: absolute;
  bottom: -6px; right: -6px;
  width: 20px; height: 20px;
  background-image: radial-gradient(#dc143c 2px, transparent 2px);
  background-size: 6px 6px;
  opacity: 0;
  transition: 0.3s;
  pointer-events: none;
  z-index: -1;
}

.gift-item-card:hover {
  background: #fff;
  color: #111;
  border-color: #111;
  transform: translateY(-4px) rotate(-1deg) scale(1.02);
  box-shadow: 4px 4px 0px rgba(220, 20, 60, 0.8);
  border-radius: 30px 12px 30px 12px; /* hover 时反转圆角 */
}

.gift-item-card:hover::after {
  opacity: 1;
  transform: translate(10px, 10px);
}

.gift-item-card.selected {
  background: #dc143c;
  color: #fff;
  border-color: #111;
  transform: translateY(-2px) scale(1.05) rotate(2deg);
  box-shadow: 6px 6px 0px rgba(17, 17, 17, 0.9);
  border-radius: 20px;
}

.npc-absent-card {
  opacity: 0.6;
  filter: grayscale(1);
  border-style: dashed;
}

.npc-absent-card:hover {
  filter: grayscale(0.2);
  opacity: 0.9;
}

/* 图标容器：异形背景 */
.gift-item-icon {
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #111;
  color: #fff;
  font-size: 18px;
  border-radius: 50%;
  margin-bottom: 6px;
  border: 2px solid transparent;
  transition: all 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55);
  box-shadow: 2px 2px 0 rgba(0,0,0,0.3);
}

.gift-item-icon i {
  filter: drop-shadow(0 2px 2px rgba(0,0,0,0.5));
  transition: transform 0.3s;
}

.gift-icon-img {
  width: 26px;
  height: 26px;
  object-fit: contain;
  image-rendering: pixelated;
  filter: drop-shadow(0 2px 2px rgba(0,0,0,0.5));
  transition: transform 0.3s;
}

.gift-icon-emoji {
  font-size: 22px;
  line-height: 1;
  font-style: normal;
  filter: drop-shadow(0 2px 2px rgba(0,0,0,0.5));
  transition: transform 0.3s;
}

.gift-item-card:hover .gift-item-icon {
  transform: scale(1.1) translateY(-5px);
  background: #dc143c;
  border-color: #111;
  box-shadow: 3px 3px 0 #111;
}

.gift-item-card.selected .gift-item-icon {
  background: #fff;
  color: #dc143c;
  border-color: #111;
  box-shadow: inset 2px 2px 0 rgba(0,0,0,0.1);
  transform: scale(1.2);
}
.gift-item-card.selected .gift-item-icon i {
  transform: rotate(15deg);
}

/* 根据类型提供微调的图标色彩基础 */
.gift-item-icon.talent-icon { background: #442266; color: #cc88ff; }
.gift-item-icon.skill-icon { background: #114466; color: #66ccff; }
.gift-item-icon.npc-icon.npc-present { background: #225533; color: #88ffaa; }
.gift-item-icon.npc-icon.npc-important { background: #664411; color: #ffcc55; }
.gift-item-icon.npc-icon.npc-absent { background: #333; color: #888; }

.gift-item-name {
  font-weight: 900;
  line-height: 1.2;
  word-break: break-all;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  text-shadow: 1px 1px 0 rgba(0,0,0,0.5);
  letter-spacing: 0.5px;
}

.gift-item-card:hover .gift-item-name {
  text-shadow: none;
}
.gift-item-card.selected .gift-item-name {
  text-shadow: 1px 1px 0 rgba(0,0,0,0.2);
}

.gift-item-detail {
  font-size: 11px;
  color: #999;
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
  font-family: sans-serif;
  font-weight: bold;
}
.gift-item-card:hover .gift-item-detail {
  color: #555;
}
.gift-item-card.selected .gift-item-detail {
  color: rgba(255,255,255,0.8);
}

/* 超限提示 */
.gift-overlimit-warn {
  padding: 6px 16px;
  font-size: 11px;
  color: #cc665a;
  background: rgba(204, 102, 90, 0.08);
  border-top: 1px solid rgba(204, 102, 90, 0.15);
  display: flex;
  align-items: center;
  gap: 5px;
}

.gift-confirm-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  border-top: 1px solid rgba(212, 168, 83, 0.15);
  background: rgba(212, 168, 83, 0.04);
}

.gift-confirm-info {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  min-width: 0;
}

.gift-confirm-label { color: rgba(232, 224, 208, 0.5); flex-shrink: 0; }
.gift-confirm-name { color: #d4a853; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gift-data-size { font-size: 10px; color: rgba(232, 224, 208, 0.35); flex-shrink: 0; margin-left: 4px; }

.gift-confirm-btn {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 20px;
  border: 2px solid #111;
  border-radius: 20px;
  background: #dc143c;
  color: #fff;
  font-family: "Arial Black", "Noto Serif SC", sans-serif;
  font-size: 14px;
  font-weight: 900;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  box-shadow: 2px 2px 0 #111;
  transform: rotate(-1deg);
  text-transform: uppercase;
}

.gift-confirm-btn:hover:not(:disabled) {
  background: #ff2a55;
  transform: scale(1.05) rotate(1deg);
  box-shadow: 4px 4px 0 #111;
}

.gift-confirm-btn:active:not(:disabled) {
  transform: scale(0.95);
  box-shadow: 0 0 0 #111;
}

.gift-confirm-btn:disabled {
  background: #555;
  color: #999;
  border-color: #333;
  box-shadow: none;
  cursor: not-allowed;
  transform: none;
}

.gift-modal-enter-active { transition: opacity 0.25s ease; }
.gift-modal-leave-active { transition: opacity 0.2s ease; }
.gift-modal-enter-from, .gift-modal-leave-to { opacity: 0; }
.gift-modal-enter-active .gift-modal-panel { animation: gift-slide-up 0.3s ease; }
@keyframes gift-slide-up {
  from { transform: translateY(20px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
</style>