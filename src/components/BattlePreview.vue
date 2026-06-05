<template>
  <main class="battle-preview">
    <BattleSystem
      :battle="sampleBattle"
      :player="samplePlayer"
      player-portrait-url="/ui/battle-dark-sanctuary/default-male-standee.png"
      :settings="battleSettings"
      :api-presets="store.globalConfig?.apiPresets || []"
      @submit="handleSubmit"
      @auto="handleAuto"
      @retreat="handleRetreat"
      @settings-change="handleSettingsChange"
    />
  </main>
</template>

<script setup>
import { ref } from 'vue'
import BattleSystem from './BattleSystem.vue'
import { useAppStore } from '../stores/appStore'

const store = useAppStore()

const samplePlayer = {
  id: 'player',
  name: '吴',
  gender: 'male',
  level: 15,
  hp: 120,
  maxHp: 225,
  mp: 450,
  maxMp: 500
}

const battleSettings = ref({
  actionApiPresetId: '',
  settlementApiPresetId: '',
  actionConcurrencyLimit: 3
})

const sampleSkillIcons = [
  '/Icons_Essential/v1.2/Icons/Hammer.png',
  '/Icons_Essential/v1.2/Icons/PotionRed.png',
  '/Icons_Essential/v1.2/Icons/Skull.png',
  '/Icons_Essential/v1.2/Icons/Flower.png',
  '/Icons_Essential/v1.2/Icons/Chili.png',
  '/Icons_Essential/v1.2/Icons/Medicine.png',
  '/Icons_Essential/v1.2/Icons/Lightbulb.png',
  '/Icons_Essential/v1.2/Icons/Scissors.png'
]

function randomSkillIcon(index) {
  const offset = Math.floor(Math.random() * sampleSkillIcons.length)
  return sampleSkillIcons[(index + offset) % sampleSkillIcons.length]
}

const sampleBattle = ref({
  battleId: 'preview-dark-sanctuary',
  round: 1,
  roundTotal: 5,
  phase: 'player',
  playerId: 'player',
  actionPoints: 4,
  actionPointMax: 6,
  allies: [
    {
      id: 'player',
      name: '吴',
      gender: 'male',
      level: 15,
      hp: 120,
      maxHp: 225,
      mp: 450,
      maxMp: 500,
      statuses: [{ name: '锋锐' }, { name: '专注' }, { name: '护盾' }]
    },
    {
      id: 'ally-1',
      name: '奕青',
      gender: 'female',
      level: 15,
      hp: 168,
      maxHp: 210,
      mp: 380,
      maxMp: 480,
      statuses: [{ name: '回春' }, { name: '疾行' }]
    },
    {
      id: 'ally-2',
      name: '巴麻美',
      gender: 'female',
      level: 15,
      hp: 95,
      maxHp: 180,
      mp: 520,
      maxMp: 650,
      statuses: [{ name: '祈愿' }, { name: '护盾' }]
    },
    {
      id: 'ally-3',
      name: '莉娅',
      gender: 'female',
      level: 14,
      hp: 142,
      maxHp: 190,
      mp: 260,
      maxMp: 360,
      statuses: [{ name: '祝福' }, { name: '专注' }]
    },
    {
      id: 'ally-4',
      name: '青岚',
      gender: 'male',
      level: 13,
      hp: 188,
      maxHp: 230,
      mp: 150,
      maxMp: 220,
      statuses: [{ name: '护盾' }]
    }
  ],
  enemies: [
    {
      id: 'enemy-1',
      name: '黑暗魔剑士',
      gender: 'male',
      level: 16,
      hp: 280,
      maxHp: 320,
      mp: 120,
      maxMp: 180,
      statuses: [{ name: '燃烧' }, { name: '压迫' }]
    },
    {
      id: 'enemy-2',
      name: '深渊魔侍',
      gender: 'male',
      level: 16,
      hp: 180,
      maxHp: 200,
      mp: 200,
      maxMp: 240,
      statuses: [{ name: '暗蚀' }, { name: '狂热' }]
    },
    {
      id: 'enemy-3',
      name: '影铠骑士',
      gender: 'male',
      level: 15,
      hp: 210,
      maxHp: 260,
      mp: 90,
      maxMp: 140,
      statuses: [{ name: '压迫' }]
    },
    {
      id: 'enemy-4',
      name: '黑焰术士',
      gender: 'female',
      level: 15,
      hp: 130,
      maxHp: 180,
      mp: 300,
      maxMp: 360,
      statuses: [{ name: '燃烧' }, { name: '暗蚀' }]
    }
  ],
  skills: [
    { id: 'slash', name: '裂光斩', cost: 2 },
    { id: 'frost', name: '霜霜剑气', cost: 3 },
    { id: 'heal', name: '回春术', cost: 2 },
    { id: 'shadow', name: '暗影步', cost: 2 },
    { id: 'fire', name: '炎爆术', cost: 4 },
    { id: 'guard', name: '守护结界', cost: 2 },
    { id: 'bind', name: '终极束缚', cost: 3 },
    { id: 'cleanse', name: '净魂祷言', cost: 2 },
    { id: 'meteor', name: '星坠火雨', cost: 5 }
  ].map((skill, index) => ({
    ...skill,
    iconUrl: randomSkillIcon(index)
  })),
  log: [
    { tone: 'info', text: '回合 1 开始！' },
    { tone: 'player', text: '吴 准备使用【裂光斩】。' },
    { tone: 'damage', text: '黑暗魔剑士 受到 68 点伤害。' },
    { tone: 'ally', text: '奕青 使用了【霜霜剑气】。' },
    { tone: 'damage', text: '深渊魔侍 受到 54 点伤害。' },
    { tone: 'heal', text: '巴麻美 使用了【回春术】，恢复 45 点生命值。' },
    { tone: 'info', text: '影铠骑士 举盾进入防御姿态。' },
    { tone: 'damage', text: '青岚 受到 22 点反击伤害。' },
    { tone: 'player', text: '莉娅 准备释放【净魂祷言】。' },
    { tone: 'heal', text: '吴 恢复 18 点生命值。' },
    { tone: 'info', text: '黑焰术士 开始聚集暗色火焰。' },
    { tone: 'damage', text: '黑焰术士 受到 31 点伤害。' },
    { tone: 'ally', text: '青岚 使用了【守护结界】。' },
    { tone: 'info', text: '我方全体获得 1 层护盾。' },
    { tone: 'damage', text: '深渊魔侍 追加受到 17 点灼伤。' },
    { tone: 'info', text: '回合 1 行动记录结束。' }
  ]
})

function appendLog(text) {
  sampleBattle.value = {
    ...sampleBattle.value,
    log: [...sampleBattle.value.log, { tone: 'info', text }]
  }
}

function handleSubmit(action) {
  const actions = Array.isArray(action.actions) ? action.actions : [action]
  sampleBattle.value = {
    ...sampleBattle.value,
    actionPoints: action.remainingActionPoints ?? Math.max(0, sampleBattle.value.actionPoints - (action.cost || 0)),
    log: [
      ...sampleBattle.value.log,
      ...actions.map(item => ({ tone: 'player', text: `预览提交：${item.actorName || '玩家'} 对 ${item.targetName || '目标'} 使用 ${item.skillName || item.skill?.name || '行动'}` })),
      ...(action.playerNote ? [{ tone: 'info', text: `补充：${action.playerNote}` }] : [])
    ]
  }
}

function handleAuto() {
  appendLog('预览：自动战斗已触发。')
}

function handleRetreat() {
  appendLog('预览：尝试撤退。')
}

function handleSettingsChange(settings) {
  battleSettings.value = settings
}
</script>

<style scoped>
:global(html),
:global(body),
:global(#app) {
  width: 100%;
  height: 100%;
  margin: 0;
  overflow: hidden;
}

.battle-preview {
  width: 100vw;
  height: 100vh;
  margin: 0;
  background: #050609;
  overflow: hidden;
}
</style>
