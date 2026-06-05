<template>
  <section class="battle-system" aria-label="战斗系统">
    <div class="battle-canvas">
    <div class="battle-top">
      <div class="round-banner-text">
        <span class="round-label">回合</span>
        <strong>{{ battleRound }}</strong>
      </div>
      <div class="phase-track">
        <span
          v-for="phase in phases"
          :key="phase.id"
          class="phase-node"
          :class="{ active: normalizedPhase === phase.id }"
        >
          <i></i>{{ phase.label }}
        </span>
      </div>
    </div>

    <div class="party-panel party-allies">
      <div class="party-title">我方</div>
      <div class="combatant-list">
        <article
          v-for="member in allies"
          :key="member.id"
          class="combatant-card ally"
          :class="[
            { active: member.id === selectedTargetId, defeated: member.defeated },
            combatantMotionClass(member.id)
          ]"
          :title="member.defeated ? `${member.name} 已无法行动` : member.name"
          @click="selectTarget(member.id)"
        >
          <div class="combatant-avatar">
            <img :src="resolveAvatar(member)" :alt="member.name" />
          </div>
          <div class="combatant-info">
            <div class="combatant-name-row">
              <span class="combatant-name">{{ member.name }}</span>
              <span class="combatant-level">Lv.{{ member.level }}</span>
            </div>
            <div class="stat-line hp">
              <span class="stat-fill" :style="{ width: `${member.hpPercent}%` }"></span>
              <b>{{ member.hp }}/{{ member.maxHp }}</b>
            </div>
            <div class="stat-line mp">
              <span class="stat-fill" :style="{ width: `${member.mpPercent}%` }"></span>
              <b>{{ member.mp }}/{{ member.maxMp }}</b>
            </div>
            <div class="status-slots">
              <span v-for="slot in member.statusSlots" :key="slot.key" :title="slot.name">
                <i :class="slot.icon"></i>
              </span>
            </div>
          </div>
        </article>
      </div>
    </div>

    <div class="party-panel party-enemies">
      <div class="party-title enemy">敌方</div>
      <div class="combatant-list">
        <article
          v-for="member in enemies"
          :key="member.id"
          class="combatant-card enemy"
          :class="[
            { active: member.id === selectedTargetId, defeated: member.defeated },
            combatantMotionClass(member.id)
          ]"
          :title="member.defeated ? `${member.name} 已无法行动` : member.name"
          @click="selectTarget(member.id)"
        >
          <div class="combatant-info">
            <div class="combatant-name-row">
              <span class="combatant-name">{{ member.name }}</span>
              <span class="combatant-level">Lv.{{ member.level }}</span>
            </div>
            <div class="stat-line hp">
              <span class="stat-fill" :style="{ width: `${member.hpPercent}%` }"></span>
              <b>{{ member.hp }}/{{ member.maxHp }}</b>
            </div>
            <div class="stat-line mp">
              <span class="stat-fill" :style="{ width: `${member.mpPercent}%` }"></span>
              <b>{{ member.mp }}/{{ member.maxMp }}</b>
            </div>
            <div class="status-slots">
              <span v-for="slot in member.statusSlots" :key="slot.key" :title="slot.name">
                <i :class="slot.icon"></i>
              </span>
            </div>
          </div>
          <div class="combatant-avatar">
            <img :src="resolveAvatar(member)" :alt="member.name" />
          </div>
        </article>
      </div>
    </div>

    <div class="battle-stage">
      <div class="arena-ring"></div>
      <div class="standee-row allies" :style="partyScaleStyle(allies.length)">
        <button
          v-for="member in allies"
          :key="member.id"
          type="button"
          class="standee-unit ally"
          :class="[
            { active: member.id === selectedTargetId, defeated: member.defeated },
            combatantMotionClass(member.id)
          ]"
          :disabled="member.defeated"
          :title="member.defeated ? `${member.name} 已无法行动` : member.name"
          @click="selectTarget(member.id)"
        >
          <img class="standee-img" :src="resolveStandee(member)" :alt="member.name" />
          <span class="standee-floaters" aria-hidden="true">
            <span
              v-for="floater in combatantFloatingNumbers(member.id)"
              :key="floater.id"
              class="standee-floater"
              :class="floater.kind"
              :style="{ '--float-index': floater.index }"
            >
              {{ floater.text }}
            </span>
          </span>
          <span class="standee-base"></span>
          <span class="standee-name">{{ member.name }}</span>
        </button>
      </div>
      <div class="standee-row enemies" :style="partyScaleStyle(enemies.length)">
        <button
          v-for="member in enemies"
          :key="member.id"
          type="button"
          class="standee-unit enemy"
          :class="[
            { active: member.id === selectedTargetId, defeated: member.defeated },
            combatantMotionClass(member.id)
          ]"
          :disabled="member.defeated"
          :title="member.defeated ? `${member.name} 已无法行动` : member.name"
          @click="selectTarget(member.id)"
        >
          <img class="standee-img" :src="resolveStandee(member)" :alt="member.name" />
          <span class="standee-floaters" aria-hidden="true">
            <span
              v-for="floater in combatantFloatingNumbers(member.id)"
              :key="floater.id"
              class="standee-floater"
              :class="floater.kind"
              :style="{ '--float-index': floater.index }"
            >
              {{ floater.text }}
            </span>
          </span>
          <span class="standee-base"></span>
          <span class="standee-name">{{ member.name }}</span>
        </button>
      </div>
    </div>

    <div v-if="normalizedProcessingItems.length" class="battle-processing-stack" aria-live="polite">
      <div
        v-for="item in normalizedProcessingItems"
        :key="item.id"
        class="battle-processing-status"
      >
        <span class="processing-sigil"></span>
        <div>
          <strong>{{ item.title }}</strong>
          <small>{{ item.text }}</small>
        </div>
      </div>
    </div>

    <transition name="battle-init-dialog">
      <div
        v-if="normalizedInitializationStatus"
        class="battle-init-dialog-overlay"
        :class="normalizedInitializationStatus.phase"
        role="status"
        aria-live="polite"
      >
        <section class="battle-init-dialog">
          <span class="battle-init-sigil" :class="{ spinning: normalizedInitializationStatus.phase === 'loading' }"></span>
          <header>
            <small>{{ normalizedInitializationStatus.phaseLabel }}</small>
            <h3>{{ normalizedInitializationStatus.title }}</h3>
            <p>{{ normalizedInitializationStatus.text }}</p>
          </header>
          <ol v-if="normalizedInitializationStatus.items.length" class="battle-init-summary">
            <li v-for="item in normalizedInitializationStatus.items" :key="item">
              <i class="fas fa-diamond"></i>
              <span>{{ item }}</span>
            </li>
          </ol>
          <div v-if="normalizedInitializationStatus.notes.length" class="battle-init-notes">
            <p v-for="note in normalizedInitializationStatus.notes" :key="note">{{ note }}</p>
          </div>
          <button
            v-if="normalizedInitializationStatus.dismissible"
            type="button"
            class="battle-init-confirm"
            @click="dismissInitializationStatus"
          >
            <i class="fas fa-check"></i>
            继续战斗
          </button>
        </section>
      </div>
    </transition>

    <transition-group name="battle-speech" tag="div" class="battle-speech-stack">
      <div
        v-for="bubble in normalizedSpeechBubbles"
        :key="bubble.id"
        class="battle-speech-bubble"
      >
        <strong>{{ bubble.actorName }}</strong>
        <p>{{ bubble.text }}</p>
        <small v-if="bubble.actionText">{{ bubble.actionText }}</small>
      </div>
    </transition-group>

    <div
      ref="skillDeckRef"
      class="skill-deck"
      aria-label="技能"
      @wheel="handleSkillWheel"
      @scroll="updateSkillScrollState"
    >
      <div class="deck-title">技能</div>
      <button
        v-for="(skill, index) in skills"
        :key="skill.id"
        type="button"
        class="skill-card"
        :class="{
          selected: skill.id === selectedSkillId,
          disabled: !canQueueSkill(skill)
        }"
        :disabled="!canQueueSkill(skill)"
        :title="`${skill.name}：消耗 ${skill.cost} 行动点 / ${skill.cost * 10} 魔力`"
        @click="selectSkill(skill.id)"
      >
        <img class="skill-frame-img" :src="assetUrl('skill-card-frame.png')" alt="" aria-hidden="true" />
        <span class="skill-hotkey">{{ index + 1 }}</span>
        <span class="skill-icon-slot">
          <img v-if="skill.iconUrl" :src="skill.iconUrl" :alt="skill.name" />
          <i v-else :class="skill.iconClass"></i>
        </span>
        <span class="skill-name">{{ skill.name }}</span>
        <span class="skill-cost">
          <i v-for="n in skill.cost" :key="n"></i>
        </span>
      </button>
    </div>

    <button
      type="button"
      class="skill-scroll-arrow skill-scroll-left"
      :class="{ active: canScrollSkillsLeft }"
      :disabled="!canScrollSkillsLeft"
      aria-label="向左滚动技能"
      @click="scrollSkillDeck(-1)"
    >
      <i></i><i></i>
    </button>

    <button
      type="button"
      class="skill-scroll-arrow skill-scroll-right"
      :class="{ active: canScrollSkillsRight }"
      :disabled="!canScrollSkillsRight"
      aria-label="向右滚动技能"
      @click="scrollSkillDeck(1)"
    >
      <i></i><i></i>
    </button>

    <button
      type="button"
      class="action-history-btn action-history-undo"
      :class="{ active: canUndoAction }"
      :disabled="!canUndoAction || busy"
      aria-label="撤销上一个行动"
      @click="undoQueuedAction"
    >
      <i class="fas fa-chevron-left"></i>
    </button>

    <button
      type="button"
      class="submit-action"
      :disabled="busy"
      @click="submitAction"
    >
      <img :src="assetUrl('submit-magic-circle.png')" alt="" aria-hidden="true" />
      <span>{{ busy ? '结算中' : '提交行动' }}</span>
    </button>

    <button
      type="button"
      class="action-history-btn action-history-redo"
      :class="{ active: canRedoAction }"
      :disabled="!canRedoAction || busy"
      aria-label="恢复上一个行动"
      @click="redoQueuedAction"
    >
      <i class="fas fa-chevron-right"></i>
    </button>

    <div class="action-panel">
      <div class="action-panel-content">
        <span>可用行动点</span>
        <div class="action-diamonds">
          <i
            v-for="n in actionPointMax"
            :key="n"
            :class="{ filled: n <= actionPointCurrent }"
          ></i>
        </div>
        <b>{{ actionPointCurrent }}/{{ actionPointMax }}</b>
      </div>
    </div>

    <aside v-if="queuedActions.length" class="queued-action-panel" aria-label="已选择行动">
      <h3>行动序列</h3>
      <ol>
        <li v-for="action in queuedActions" :key="action.id">
          <span>{{ action.actorName }} 对 {{ action.targetName }} 使用 {{ action.skillName }}</span>
          <b>-{{ action.cost }} / -{{ action.manaCost || action.cost * 10 }}MP</b>
        </li>
      </ol>
    </aside>

    <div class="battle-actions">
      <button type="button" @click="showLog = true"><i class="fas fa-book-open"></i> 战斗日志</button>
      <button type="button" @click="$emit('auto')"><i class="fas fa-hourglass-half"></i> 自动战斗</button>
      <button type="button" @click="$emit('retreat')"><i class="fas fa-flag"></i> 撤退</button>
    </div>

    <button
      type="button"
      class="battle-settings-trigger"
      title="战斗设置"
      aria-label="战斗设置"
      @click="showSettings = true"
    >
      <i class="fas fa-cog"></i>
    </button>

    <aside class="battle-log-inline">
      <img :src="assetUrl('battle-log-frame.png')" alt="" aria-hidden="true" />
      <div class="battle-log-content">
        <h3>战斗日志</h3>
        <ol>
          <li v-for="entry in logs" :key="entry.id" :class="entry.tone">
            <i :class="entry.icon"></i>
            <span>{{ entry.text }}</span>
          </li>
        </ol>
      </div>
    </aside>

      <div v-if="showLog" class="battle-log-modal" @click.self="showLog = false">
        <section class="battle-log-sheet">
          <button type="button" class="log-close" @click="showLog = false">
            <i class="fas fa-times"></i>
          </button>
          <h3>战斗日志</h3>
          <ol>
            <li v-for="entry in logs" :key="entry.id" :class="entry.tone">
              <i :class="entry.icon"></i>
              <span>{{ entry.text }}</span>
            </li>
          </ol>
        </section>
      </div>

      <div v-if="showSettings" class="battle-settings-modal" @click.self="closeBattleSettings">
        <section class="battle-settings-sheet" aria-label="战斗设置">
          <button type="button" class="settings-close" aria-label="关闭战斗设置" @click="closeBattleSettings">
            <i class="fas fa-times"></i>
          </button>

          <header class="settings-heading">
            <span>战术校准</span>
            <h3>战斗设置</h3>
          </header>

          <div class="settings-fields">
            <label class="setting-field">
              <span>初始化 API 预设</span>
              <select v-model="battleSettings.initializationApiPresetId">
                <option value="">跟随主 API 配置</option>
                <option
                  v-for="preset in apiPresetOptions"
                  :key="preset.id"
                  :value="preset.id"
                >
                  {{ presetLabel(preset) }}
                </option>
              </select>
            </label>

            <label class="setting-field">
              <span>行动 API 预设</span>
              <select v-model="battleSettings.actionApiPresetId">
                <option value="">跟随主 API 配置</option>
                <option
                  v-for="preset in apiPresetOptions"
                  :key="preset.id"
                  :value="preset.id"
                >
                  {{ presetLabel(preset) }}
                </option>
              </select>
            </label>

            <label class="setting-field">
              <span>结算 API 预设</span>
              <select v-model="battleSettings.settlementApiPresetId">
                <option value="">跟随主 API 配置</option>
                <option
                  v-for="preset in apiPresetOptions"
                  :key="preset.id"
                  :value="preset.id"
                >
                  {{ presetLabel(preset) }}
                </option>
              </select>
            </label>

            <label class="setting-field concurrency-field">
              <span>行动并发上限</span>
              <div class="concurrency-control">
                <button type="button" @click="setActionConcurrency(battleSettings.actionConcurrencyLimit - 1)">
                  <i class="fas fa-minus"></i>
                </button>
                <input
                  v-model.number="battleSettings.actionConcurrencyLimit"
                  type="number"
                  min="1"
                  max="12"
                  @change="setActionConcurrency(battleSettings.actionConcurrencyLimit)"
                />
                <button type="button" @click="setActionConcurrency(battleSettings.actionConcurrencyLimit + 1)">
                  <i class="fas fa-plus"></i>
                </button>
              </div>
            </label>
          </div>

          <div class="prompt-editor-stack">
            <details class="prompt-editor">
              <summary>
                <span>行动分配提示词</span>
                <i class="fas fa-chevron-down"></i>
              </summary>
              <textarea
                v-model="battleSettings.actionPrompt"
                rows="7"
                spellcheck="false"
              ></textarea>
              <button type="button" class="prompt-reset-btn" @click="resetPrompt('action')">
                <i class="fas fa-undo"></i>
                恢复默认
              </button>
            </details>

            <details class="prompt-editor">
              <summary>
                <span>行动结算提示词</span>
                <i class="fas fa-chevron-down"></i>
              </summary>
              <textarea
                v-model="battleSettings.settlementPrompt"
                rows="8"
                spellcheck="false"
              ></textarea>
              <button type="button" class="prompt-reset-btn" @click="resetPrompt('settlement')">
                <i class="fas fa-undo"></i>
                恢复默认
              </button>
            </details>
          </div>

          <p class="settings-note">
            初始化 API 会补齐在场角色、血量、魔力与技能行动点；行动 API 会为每名非玩家角色分配本轮行动并写入战斗日志；结算 API 汇总整轮行动后更新血量、魔力与状态。
          </p>

          <footer class="settings-footer">
            <button type="button" class="settings-reinit-btn" :disabled="busy" @click="requestReinitialize">
              <i class="fas fa-sync-alt"></i>
              重新初始化
            </button>
            <button type="button" @click="applyBattleSettings">
              <i class="fas fa-check"></i>
              应用设置
            </button>
          </footer>
        </section>
      </div>

      <div v-if="showActionComposer" class="battle-action-modal" @click.self="closeActionComposer">
        <section class="battle-action-sheet" aria-label="提交行动">
          <button type="button" class="log-close" aria-label="关闭行动提交" @click="closeActionComposer">
            <i class="fas fa-times"></i>
          </button>
          <header class="action-compose-heading">
            <span>本回合宣言</span>
            <h3>提交行动</h3>
          </header>
          <ol class="action-compose-list">
            <li v-for="action in queuedActions" :key="action.id">
              {{ action.actorName }} 对 {{ action.targetName }} 使用 {{ action.skillName }}
            </li>
            <li v-if="!queuedActions.length" class="empty-action">
              本回合不使用技能，等待行动点恢复。
            </li>
            <li v-if="customActionCost" class="custom-cost-note">
              自定义动作将额外消耗 1 点行动点。
            </li>
          </ol>
          <textarea
            v-model="customActionText"
            class="action-compose-input"
            placeholder="补充你的动作、台词或战术意图..."
            rows="4"
          ></textarea>
          <footer class="action-compose-footer">
            <button type="button" @click="closeActionComposer">返回</button>
            <button type="button" :disabled="!canConfirmAction" @click="confirmSubmitAction">
              <i class="fas fa-paper-plane"></i>
              发送
            </button>
          </footer>
        </section>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useAppStore } from '../stores/appStore'
import { getPlayerDetailSkillIcon } from '../utils/player-detail-skill-icons'
import defaultMalePortrait from '../assets/default_male_portrait.png'
import defaultFemalePortrait from '../assets/default_female_portrait.png'

const props = defineProps({
  battle: {
    type: Object,
    required: true
  },
  player: {
    type: Object,
    default: () => ({})
  },
  playerPortraitUrl: {
    type: String,
    default: ''
  },
  busy: {
    type: Boolean,
    default: false
  },
  settings: {
    type: Object,
    default: () => ({})
  },
  apiPresets: {
    type: Array,
    default: () => []
  },
  processingStatus: {
    type: Object,
    default: null
  },
  initializationStatus: {
    type: Object,
    default: null
  },
  speechBubble: {
    type: [Object, Array],
    default: null
  }
})

const emit = defineEmits(['submit', 'auto', 'retreat', 'settings-change', 'reinitialize', 'dismiss-initialization-status'])

const ASSET_BASE = '/ui/battle-dark-sanctuary'
const BATTLE_SETTINGS_STORAGE_KEY = 'yishijie-battle-system-settings'
const DEFAULT_ACTION_PROMPT = [
  '任务：你是战斗行动分配器。本次只为 user.actorState 这一名角色生成一个本轮行动。',
  '【当前战斗状态】\n{{state}}',
  '【变量快照】\n{{variables}}',
  '【玩家行动】\n{{playerActions}}',
  '【本轮已分配行动】\n{{historyActions}}',
  '【当前行动者 actorState】\n{{actorState}}',
  '【额外指令】\n{{instruction}}',
  '输出格式：只输出 <xd> 与 </xd> 包裹的一个合法 JSON 对象，不要 Markdown、不要代码块、不要解释、不要 <battle> 标签。',
  '正确输出形态：<xd>{"a":{...},"l":[...]}</xd>。标签外不能有任何文字。',
  'JSON Schema：{"a":{"aid":"行动者ID","an":"行动者名","tid":"目标ID","tn":"目标名","sk":"技能名或普通行动","say":"台词，可为空字符串","th":"内心想法，可为空字符串","act":"可见动作，必须具体","x":"一句完整行动描述"},"l":[{"t":"enemy|ally|info","x":"日志文本"}]}',
  '必填规则：a 必须存在；aid/an 必须等于 actorState；act 和 x 不能为空；tid/tn 必须来自 state 中仍有 HP 的合理目标，不能选择已倒下目标。',
  '行为规则：参考 state、variables、playerActions、historyActions 和 actorState；不要重复 historyActions 中刚发生过的同质行动；不要写结算结果、扣血数值、治疗数值或状态变化，只描述意图与动作。',
  '台词规则：say 只写角色真正说出口的话，没有就写 ""；th 写由当前互动触发的内心想法，没有就写 ""；不要把动作塞进 say。',
  '失败兜底：如果无法判断技能，就让 sk="普通行动"，act 写谨慎移动/防御/观察等合理动作，仍然必须返回完整 JSON。',
  '示例：<xd>{"a":{"aid":"dark_swordman","an":"黑暗魔剑士","tid":"player","tn":"吴","sk":"暗影斩","say":"到此为止。","th":"他的防御出现了空隙，必须趁现在压制。","act":"举剑突进，斩向吴的肩侧。","x":"黑暗魔剑士对吴使用暗影斩，举剑突进斩向吴的肩侧。"},"l":[{"t":"enemy","x":"黑暗魔剑士低吼一声，挥剑压近。"}]}</xd>'
].join('\n')
const DEFAULT_SETTLEMENT_PROMPT = [
  '任务：你是战斗结算器。根据当前 state 与本轮 roundActions，结算本轮后的完整战斗状态。',
  '【当前战斗状态】\n{{state}}',
  '【变量快照】\n{{variables}}',
  '【玩家补充行动描述】\n{{playerNote}}',
  '【本轮全部行动 roundActions】\n{{roundActions}}',
  '【额外指令】\n{{instruction}}',
  '输出格式：只输出 <xd> 与 </xd> 包裹的一个合法 JSON 对象，不要 Markdown、不要代码块、不要解释、不要 <battle> 标签。',
  '正确输出形态：<xd>{"bid":"...","r":2,...}</xd>。标签外不能有任何文字。',
  '顶层 Schema：{"bid":"战斗ID","r":下一回合数,"ph":"player|enemy|settlement|ended","pid":"玩家ID","ap":玩家行动点,"apMax":行动点上限,"a":[我方人物],"e":[敌方人物],"s":[玩家技能],"chg":[变化明细],"l":[日志]}',
  '人物 Schema：{"id":"角色ID","n":"姓名","lv":等级,"h":当前HP,"mhp":最大HP,"m":当前MP,"mmp":最大MP,"sx":"性别","img":"立绘URL或空","ava":"头像URL或空","st":["状态"]}。a/e 必须返回完整数组，不能只返回变化角色。',
  '技能 Schema：{"id":"技能ID","n":"技能名","d":"描述","ico":"图标或空","c":行动点消耗}。s 必须保留玩家可用技能，未知时沿用 state.skills。',
  '变化 Schema：{"tid":"目标ID","tn":"目标名","side":"ally|enemy","h":结算后HP,"m":结算后MP,"dh":HP变化,"dm":MP变化,"st":["结算后状态"],"x":"变化说明"}。所有 HP/MP/状态变化都必须写入 chg。',
  '数值规则：h/m 不能小于 0，不能超过 mhp/mmp；伤害 dh 为负数，治疗 dh 为正数；消耗 dm 为负数，恢复 dm 为正数。',
  '资源规则：玩家技能蓝耗按 c*10 扣除；玩家无行动/等待时额外回复 20 MP；进入玩家阶段时 ap 在当前剩余基础上回复 1，若无行动则回复 2，不能超过 apMax。',
  '一致性规则：a/e 中的 h/m/st 必须和 chg、l 完全一致；l 只写本轮结果，不要复述旧日志；不能编造未在 roundActions 中发生的行动。',
  '回合规则：若战斗未结束，ph 通常返回 "player" 且 r 至少为当前回合；敌方全灭 ph="ended"；玩家倒下 ph="ended"。',
  '示例：<xd>{"bid":"demo","r":2,"ph":"player","pid":"player","ap":3,"apMax":6,"a":[{"id":"player","n":"吴","lv":7,"h":82,"mhp":100,"m":30,"mmp":50,"sx":"male","img":"","ava":"","st":[]}],"e":[{"id":"dark_swordman","n":"黑暗魔剑士","lv":1,"h":45,"mhp":160,"m":60,"mmp":80,"sx":"male","img":"","ava":"","st":["流血"]}],"s":[],"chg":[{"tid":"player","tn":"吴","side":"ally","h":82,"m":30,"dh":-18,"dm":0,"st":[],"x":"吴受到18点伤害。"}],"l":[{"t":"damage","x":"吴受到18点伤害。"}]}</xd>'
].join('\n')
const defaultMaleStandee = `${ASSET_BASE}/default-male-standee.png`
const defaultFemaleStandee = `${ASSET_BASE}/default-female-standee.png`
const store = useAppStore()

const selectedSkillId = ref('')
const selectedTargetId = ref('')
const showLog = ref(false)
const showSettings = ref(false)
const showActionComposer = ref(false)
const customActionText = ref('')
const queuedActions = ref([])
const redoActions = ref([])
const skillDeckRef = ref(null)
const canScrollSkillsLeft = ref(false)
const canScrollSkillsRight = ref(false)
const combatantMotion = ref({})
const combatantFloaters = ref({})
const dismissedInitializationStatusId = ref('')
let previousCombatantVitals = new Map()
const combatantFloaterTimers = new Map()
let skillDeckResizeObserver = null

const phases = [
  { id: 'player', label: '我方行动' },
  { id: 'enemy', label: '敌方行动' },
  { id: 'settlement', label: '结算阶段' }
]

function assetUrl(fileName) {
  return `${ASSET_BASE}/${fileName}`
}

function clampNumber(value, fallback = 0) {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.max(0, Math.floor(number))
}

function clampRange(value, min, max, fallback = min) {
  const number = clampNumber(value, fallback)
  return Math.min(max, Math.max(min, number))
}

function normalizeBattleSettings(value = {}) {
  return {
    initializationApiPresetId: String(
      value?.initializationApiPresetId ??
      value?.initApiPresetId ??
      value?.initializeApiPresetId ??
      value?.battleInitApiPresetId ??
      ''
    ).trim(),
    actionApiPresetId: String(value?.actionApiPresetId ?? value?.actionPresetId ?? '').trim(),
    settlementApiPresetId: String(value?.settlementApiPresetId ?? value?.settlementPresetId ?? '').trim(),
    actionConcurrencyLimit: clampRange(value?.actionConcurrencyLimit ?? value?.concurrencyLimit, 1, 12, 2),
    actionPrompt: String(value?.actionPrompt || value?.actionInstruction || DEFAULT_ACTION_PROMPT).trim() || DEFAULT_ACTION_PROMPT,
    settlementPrompt: String(value?.settlementPrompt || value?.settlementInstruction || DEFAULT_SETTLEMENT_PROMPT).trim() || DEFAULT_SETTLEMENT_PROMPT
  }
}

function loadStoredBattleSettings() {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(BATTLE_SETTINGS_STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch (error) {
    return {}
  }
}

const battleSettings = ref(normalizeBattleSettings({
  ...loadStoredBattleSettings(),
  ...props.settings
}))
let lastEmittedSettingsJson = JSON.stringify(battleSettings.value)

const apiPresetOptions = computed(() => {
  const presets = props.apiPresets.length
    ? props.apiPresets
    : Array.isArray(store.globalConfig?.apiPresets)
      ? store.globalConfig.apiPresets
      : []
  return presets
    .filter(preset => preset && String(preset.id || '').trim())
    .map(preset => ({
      ...preset,
      id: String(preset.id).trim()
    }))
})

function presetLabel(preset) {
  return preset?.name || preset?.名称 || preset?.label || preset?.id || '未命名预设'
}

function emitBattleSettings() {
  const normalized = normalizeBattleSettings(battleSettings.value)
  const normalizedJson = JSON.stringify(normalized)
  if (normalizedJson === lastEmittedSettingsJson) return
  lastEmittedSettingsJson = normalizedJson
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(BATTLE_SETTINGS_STORAGE_KEY, JSON.stringify(normalized))
    } catch (error) {
      // Local storage can be unavailable in private windows; settings still work in memory.
    }
  }
  emit('settings-change', normalized)
}

function setActionConcurrency(value) {
  battleSettings.value.actionConcurrencyLimit = clampRange(value, 1, 12, 2)
}

function clearMissingPresetIds() {
  const validPresetIds = new Set(apiPresetOptions.value.map(preset => preset.id))
  if (battleSettings.value.initializationApiPresetId && !validPresetIds.has(battleSettings.value.initializationApiPresetId)) {
    battleSettings.value.initializationApiPresetId = ''
  }
  if (battleSettings.value.actionApiPresetId && !validPresetIds.has(battleSettings.value.actionApiPresetId)) {
    battleSettings.value.actionApiPresetId = ''
  }
  if (battleSettings.value.settlementApiPresetId && !validPresetIds.has(battleSettings.value.settlementApiPresetId)) {
    battleSettings.value.settlementApiPresetId = ''
  }
}

function closeBattleSettings() {
  clearMissingPresetIds()
  battleSettings.value = normalizeBattleSettings(battleSettings.value)
  emitBattleSettings()
  showSettings.value = false
}

function applyBattleSettings() {
  closeBattleSettings()
}

function resetPrompt(type) {
  if (type === 'settlement') {
    battleSettings.value.settlementPrompt = DEFAULT_SETTLEMENT_PROMPT
    return
  }
  battleSettings.value.actionPrompt = DEFAULT_ACTION_PROMPT
}

function requestReinitialize() {
  clearMissingPresetIds()
  battleSettings.value = normalizeBattleSettings(battleSettings.value)
  emitBattleSettings()
  showSettings.value = false
  emit('reinitialize', normalizeBattleSettings(battleSettings.value))
}

function normalizeName(value, fallback) {
  const text = String(value ?? '').trim()
  return text || fallback
}

function normalizeGender(value = '') {
  const text = String(value || '').trim().toLowerCase()
  if (['女', '女性', 'female', 'woman', 'girl'].includes(text)) return 'female'
  return 'male'
}

function firstNonEmpty(...values) {
  for (const value of values) {
    const text = String(value ?? '').trim()
    if (text) return text
  }
  return ''
}

function joinBattleBasePath(basePath, relativePath) {
  const cleanBase = String(basePath || '/').replace(/\/+$/, '')
  const cleanRelative = String(relativePath || '').replace(/^\/+/, '')
  return `${cleanBase || ''}/${cleanRelative}`.replace(/\/{2,}/g, '/')
}

const BATTLE_SKILL_ICON_BASE = joinBattleBasePath(import.meta.env.BASE_URL, 'skilltianfu')
const BATTLE_SKILL_ICON_FALLBACK_FILES = [
  'fa1.png', 'fa10.png', 'fa11.png', 'fa12.png', 'fa100.png', 'fa101.png',
  'fa102.png', 'fa103.png', 'fa104.png', 'fa105.png', 'fa106.png', 'fa107.png',
  'fa108.png', 'fa109.png', 'fa110.png', 'fa111.png', 'fa112.png', 'fa113.png',
  'fa114.png', 'fa115.png', 'fa116.png', 'fa120.png', 'fa1000.png', 'fa1001.png',
  'fa1002.png', 'fa1003.png', 'fa1004.png', 'fa1005.png', 'fa1006.png', 'fa1007.png',
  'fa1008.png', 'fa1009.png', 'fa1010.png', 'fa1011.png', 'fa1012.png', 'fa1013.png',
  'fa1014.png', 'fa1015.png', 'fa1016.png', 'fa1017.png', 'fa1018.png', 'fa1019.png',
  'fa1020.png', 'fa1021.png', 'fa1022.png', 'fa1023.png', 'fa1024.png', 'fa1025.png',
  'fa1026.png', 'fa1027.png', 'fa1028.png', 'fa1029.png', 'fa1030.png', 'fa1031.png',
  'fa1032.png', 'fa1033.png', 'fa1034.png', 'fa1035.png', 'fa1036.png', 'fa1037.png',
  'fa1038.png', 'fa1039.png', 'fa1040.png', 'fa1041.png', 'fa1042.png', 'fa1043.png',
  'fa1044.png', 'fa1045.png', 'fa1046.png', 'fa1047.png', 'fa1048.png', 'fa1049.png',
  'fa1050.png', 'fa1051.png', 'fa1052.png', 'fa1053.png', 'fa1054.png', 'fa1055.png',
  'fa1056.png', 'fa1057.png', 'fa1058.png', 'fa1059.png', 'fa1060.png', 'fa1061.png',
  'fa1062.png', 'fa1063.png', 'fa1064.png', 'fa1065.png', 'fa1066.png', 'fa1067.png',
  'fa1068.png', 'fa1069.png', 'fa1070.png', 'fa1071.png', 'fa1072.png', 'fa1073.png',
  'fa1074.png', 'fa1075.png', 'fa1076.png', 'fa1077.png', 'fa1078.png', 'fa1079.png',
  'fa1080.png'
]
const battleSkillFallbackIconUrls = BATTLE_SKILL_ICON_FALLBACK_FILES.map(fileName =>
  joinBattleBasePath(import.meta.env.BASE_URL, `skilltianfu/16x16/${fileName}`)
)

const BATTLE_SKILL_ICON_RULES = [
  {
    icon: `${BATTLE_SKILL_ICON_BASE}/Spells/healing_spell.png`,
    keywords: ['治疗', '治愈', '疗愈', '愈合', '恢复', '回复', '回春', '复苏', '圣疗', 'heal', 'cure', 'recovery']
  },
  {
    icon: `${BATTLE_SKILL_ICON_BASE}/Spells/ice_spell.png`,
    keywords: ['冰', '霜', '雪', '寒', '冻', '凛', '冻结', '霜冻', 'ice', 'frost', 'freeze', 'blizzard']
  },
  {
    icon: `${BATTLE_SKILL_ICON_BASE}/Buffs/ghost_form_(physical_damage_immunity).png`,
    keywords: ['暗影', '影', '潜行', '隐身', '闪避', '步法', '影步', '暗影步', 'shadow', 'stealth', 'ghost']
  },
  {
    icon: `${BATTLE_SKILL_ICON_BASE}/Spells/teleportation_spell.png`,
    keywords: ['瞬移', '传送', '闪现', '跃迁', '位移', '折跃', '穿梭', '闪步', 'blink', 'teleport', 'warp']
  },
  {
    icon: `${BATTLE_SKILL_ICON_BASE}/Buffs/attack_boost.png`,
    keywords: ['剑', '刀', '斩', '劈', '砍', '刺', '刃', '锋', '剑气', '裂光斩', 'slash', 'sword', 'blade', 'strike']
  },
  {
    icon: `${BATTLE_SKILL_ICON_BASE}/Spells/blinding_light_spell.png`,
    keywords: ['光', '辉', '圣', '耀', '净化', '光明', 'holy', 'light', 'purify']
  },
  {
    icon: `${BATTLE_SKILL_ICON_BASE}/Spells/fire_spell_2.png`,
    keywords: ['火', '炎', '焰', '燃', '爆炎', '烈火', 'fire', 'flame', 'blaze']
  },
  {
    icon: `${BATTLE_SKILL_ICON_BASE}/Spells/lightning_spell.png`,
    keywords: ['雷', '电', '霆', '闪电', '雷鸣', 'lightning', 'thunder', 'shock']
  },
  {
    icon: `${BATTLE_SKILL_ICON_BASE}/Spells/mana_replenish.png`,
    keywords: ['法力', '魔力', '回蓝', '冥想', '奥术', '魔导', 'mana', 'arcane', 'magic']
  },
  {
    icon: `${BATTLE_SKILL_ICON_BASE}/Spells/divine_protection_spell.png`,
    keywords: ['护盾', '护体', '屏障', '结界', '守护', '防御', 'shield', 'barrier', 'guard']
  },
  {
    icon: `${BATTLE_SKILL_ICON_BASE}/Spells/poison_dagger.png`,
    keywords: ['毒', '匕首', '暗杀', '背刺', 'poison', 'venom', 'dagger', 'assassin']
  }
]

function normalizeBattleSkillKeywordText(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[\s_\-—·•，。！？、：；"'`~()[\]（）【】《》<>]+/g, '')
}

function normalizeBattleSkillIconUrl(icon = '') {
  const raw = String(icon ?? '').trim().replace(/\\/g, '/')
  if (!raw) return ''
  if (/^https?:|^data:|^\//i.test(raw)) return raw
  if (/^(Buffs|Debuffs|Spells|16x16)\//i.test(raw)) {
    return joinBattleBasePath(BATTLE_SKILL_ICON_BASE, raw)
  }
  if (/\.(png|jpe?g|webp|gif|svg)(\?|#|$)/i.test(raw)) {
    return joinBattleBasePath(import.meta.env.BASE_URL, raw)
  }
  return ''
}

function resolveRuleBasedBattleSkillIcon(text = '') {
  const normalizedText = normalizeBattleSkillKeywordText(text)
  if (!normalizedText) return ''
  const matchedRule = BATTLE_SKILL_ICON_RULES.find(rule =>
    rule.keywords.some(keyword => normalizedText.includes(normalizeBattleSkillKeywordText(keyword)))
  )
  return matchedRule?.icon || ''
}

function getSeededBattleSkillIcon(seedName = '') {
  if (!battleSkillFallbackIconUrls.length) return ''
  let hash = 0
  const seed = String(seedName || 'skill')
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash)
  }
  return battleSkillFallbackIconUrls[Math.abs(hash) % battleSkillFallbackIconUrls.length]
}

function isIconClass(value = '') {
  return /\b(fas|far|fab|fa|mdi)\b|(?:^|\s)(fa-|mdi-)/.test(String(value || ''))
}

function resolveBattleSkillIcon(raw = {}, name = '') {
  const skillName = normalizeName(name || raw?.name || raw?.n || raw?.技能名称 || raw?.名称, '')
  return getPlayerDetailSkillIcon(skillName)
}

function normalizeStatusSlots(statuses = []) {
  const source = Array.isArray(statuses) ? statuses.slice(0, 4) : []
  const slots = source.map((status, index) => ({
    key: `${index}-${status?.id || status?.name || status?.名称 || 'status'}`,
    name: normalizeName(status?.name || status?.名称 || status, '状态'),
    icon: status?.iconClass || status?.icon || 'fas fa-sparkles'
  }))

  while (slots.length < 4) {
    slots.push({
      key: `empty-${slots.length}`,
      name: '空',
      icon: 'fas fa-diamond'
    })
  }
  return slots
}

function estimateSkillCost(raw = {}, index = 0) {
  const directCost = raw?.cost ?? raw?.c ?? raw?.ap ?? raw?.actionPointCost ?? raw?.行动点 ?? raw?.消耗
  if (directCost !== undefined && directCost !== null && directCost !== '') {
    return Math.min(6, Math.max(1, clampNumber(directCost, 1) || 1))
  }

  const text = [
    raw?.name,
    raw?.n,
    raw?.技能名称,
    raw?.名称,
    raw?.description,
    raw?.d,
    raw?.技能描述,
    raw?.描述,
    raw?.effect,
    raw?.效果
  ].map(value => String(value ?? '')).join(' ')
  const power = Number(raw?.power ?? raw?.威力 ?? raw?.damage ?? raw?.伤害 ?? raw?.level ?? raw?.等级)
  let score = 1

  if (/终极|禁咒|奥义|绝技|毁灭|星坠|陨星|爆裂|爆炎|群体|全体|复活|无敌/.test(text)) score += 3
  if (/高级|强力|重击|连击|爆|大|群|范围|治疗|护盾|结界|控制|束缚/.test(text)) score += 2
  if (/普通|基础|轻击|小|侦查|步法/.test(text)) score -= 1
  if (Number.isFinite(power)) score += power >= 100 ? 3 : power >= 60 ? 2 : power >= 30 ? 1 : 0
  if (index >= 6) score += 1

  return Math.min(6, Math.max(1, score))
}

function normalizeCombatant(raw, index, side) {
  const fallbackName = side === 'enemy' ? `敌人${index + 1}` : `队友${index + 1}`
  const maxHp = clampNumber(raw?.maxHp ?? raw?.mhp ?? raw?.hpMax ?? raw?.最大生命 ?? raw?.生命上限, 100) || 100
  const hp = Math.min(maxHp, clampNumber(raw?.hp ?? raw?.h ?? raw?.currentHp ?? raw?.生命 ?? raw?.血量, maxHp))
  const maxMp = clampNumber(raw?.maxMp ?? raw?.mmp ?? raw?.mpMax ?? raw?.最大魔力 ?? raw?.魔力上限, 50) || 50
  const mp = Math.min(maxMp, clampNumber(raw?.mp ?? raw?.m ?? raw?.currentMp ?? raw?.魔力 ?? raw?.法力, maxMp))
  const gender = normalizeGender(raw?.gender ?? raw?.sx ?? raw?.性别)
  const portraitUrl = firstNonEmpty(raw?.portraitUrl, raw?.avatarUrl, raw?.ava, raw?.头像URL, raw?.头像, raw?.portrait)
  const standeeUrl = firstNonEmpty(raw?.standeeUrl, raw?.imageUrl, raw?.img, raw?.立绘URL, raw?.形象URL, raw?.立绘, raw?.形象, raw?.characterImage, portraitUrl)

  return {
    id: String(raw?.id ?? raw?.i ?? raw?.name ?? raw?.n ?? raw?.名称 ?? `${side}-${index}`),
    side,
    name: normalizeName(raw?.name ?? raw?.n ?? raw?.名称 ?? raw?.姓名, fallbackName),
    level: clampNumber(raw?.level ?? raw?.lv ?? raw?.等级, 1) || 1,
    gender,
    hp,
    maxHp,
    mp,
    maxMp,
    defeated: hp <= 0,
    hpPercent: maxHp > 0 ? Math.max(0, Math.min(100, (hp / maxHp) * 100)) : 0,
    mpPercent: maxMp > 0 ? Math.max(0, Math.min(100, (mp / maxMp) * 100)) : 0,
    portraitUrl,
    standeeUrl,
    statusSlots: normalizeStatusSlots(raw?.statuses || raw?.st || raw?.状态 || raw?.buffs || [])
  }
}

function normalizeBattleSkillNameKey(value = '') {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, '')
}

function getPlayerBattleSkillNameSet() {
  const rawSkills = Array.isArray(props.player?.技能列表) || (props.player?.技能列表 && typeof props.player.技能列表 === 'object')
    ? props.player.技能列表
    : Array.isArray(props.player?.skills) || (props.player?.skills && typeof props.player.skills === 'object')
      ? props.player.skills
      : []
  const normalizedSource = Array.isArray(rawSkills)
    ? rawSkills
    : rawSkills && typeof rawSkills === 'object'
      ? Object.values(rawSkills)
      : []

  return new Set(normalizedSource
    .map(skill => normalizeBattleSkillNameKey(
      typeof skill === 'object'
        ? (skill?.技能名称 ?? skill?.name ?? skill?.名称 ?? skill?.n)
        : skill
    ))
    .filter(Boolean))
}

function normalizeSkill(raw, index) {
  const explicitIcon = firstNonEmpty(raw?.iconUrl, raw?.ico, raw?.icon, raw?.图标, raw?.图片, raw?.skillIcon, raw?.技能图标, raw?.图标URL, raw?.iconPath)
  const name = normalizeName(raw?.name ?? raw?.n ?? raw?.技能名称 ?? raw?.名称, `技能${index + 1}`)
  const iconUrl = resolveBattleSkillIcon(raw, name)
  const cost = estimateSkillCost(raw, index)
  return {
    id: String(raw?.id ?? raw?.i ?? raw?.name ?? raw?.n ?? raw?.技能名称 ?? `skill-${index}`),
    name,
    description: String(raw?.description ?? raw?.d ?? raw?.技能描述 ?? raw?.描述 ?? '').trim(),
    iconUrl,
    iconClass: !iconUrl && isIconClass(explicitIcon) ? explicitIcon : (raw?.iconClass || 'fas fa-wand-magic-sparkles'),
    cost
  }
}

const fallbackPlayerCombatant = computed(() => ({
  id: props.player?.id || props.battle?.playerId || 'player',
  name: props.player?.name || props.player?.姓名 || props.player?.名称 || '旅者',
  gender: props.player?.gender || props.player?.性别 || 'male',
  level: props.player?.level || props.player?.等级 || 1,
  hp: props.player?.hp || props.player?.生命 || 100,
  maxHp: props.player?.maxHp || props.player?.生命上限 || 100,
  mp: props.player?.mp || props.player?.魔力 || 50,
  maxMp: props.player?.maxMp || props.player?.魔力上限 || 50,
  portraitUrl: props.playerPortraitUrl,
  standeeUrl: props.player?.standeeUrl || props.player?.立绘 || props.player?.形象 || props.playerPortraitUrl || ''
}))

const allies = computed(() => {
  const rawAllies = Array.isArray(props.battle?.allies) ? props.battle.allies : []
  const list = rawAllies.length ? rawAllies : [fallbackPlayerCombatant.value]
  return list.map((item, index) => normalizeCombatant(item, index, 'ally'))
})

const enemies = computed(() => {
  const rawEnemies = Array.isArray(props.battle?.enemies) ? props.battle.enemies : []
  const list = rawEnemies.length ? rawEnemies : [{ name: '未知敌人', hp: 100, maxHp: 100, mp: 30, maxMp: 30 }]
  return list.map((item, index) => normalizeCombatant(item, index, 'enemy'))
})

const skills = computed(() => {
  const rawSkills = Array.isArray(props.battle?.skills) || (props.battle?.skills && typeof props.battle.skills === 'object')
    ? props.battle.skills
    : Array.isArray(props.player?.技能列表) || (props.player?.技能列表 && typeof props.player.技能列表 === 'object')
      ? props.player.技能列表
      : Array.isArray(props.player?.skills) || (props.player?.skills && typeof props.player.skills === 'object')
        ? props.player.skills
        : []

  const normalizedSource = Array.isArray(rawSkills)
    ? rawSkills
    : rawSkills && typeof rawSkills === 'object'
      ? Object.entries(rawSkills).map(([id, skill]) => (
          skill && typeof skill === 'object' ? { id, ...skill } : { id, name: String(skill || id) }
        ))
      : []

  const list = normalizedSource.length
    ? normalizedSource
    : [
        { id: 'attack', name: '普通攻击', cost: 1, iconClass: 'fas fa-sword' },
        { id: 'guard', name: '防御', cost: 1, iconClass: 'fas fa-shield-alt' }
      ]

  return list.map(normalizeSkill)
})

const logs = computed(() => {
  const rawLogs = Array.isArray(props.battle?.log) ? props.battle.log : []
  return rawLogs.map((entry, index) => {
    const text = typeof entry === 'string'
      ? entry
      : normalizeName(entry?.text ?? entry?.message ?? entry?.x ?? entry?.描述 ?? entry?.内容, '战斗继续...')
    const tone = typeof entry === 'object' ? String(entry?.tone || entry?.type || entry?.t || '').trim() : ''
    return {
      id: `${index}-${text}`,
      text,
      tone,
      icon: tone === 'damage'
        ? 'fas fa-diamond'
        : tone === 'heal'
          ? 'fas fa-plus-square'
          : 'fas fa-scroll'
    }
  })
})

const battleRound = computed(() => clampNumber(props.battle?.round, 1) || 1)
const normalizedProcessingItems = computed(() => {
  if (!props.processingStatus) return []
  const source = Array.isArray(props.processingStatus.items)
    ? props.processingStatus.items
    : [props.processingStatus]
  return source.map((item, index) => {
    const actorName = String(item?.actorName || '').trim()
    const text = String(item?.text || '').trim()
    const phase = normalizeBattlePhaseName(item?.phase || item?.kind || '')
    const title = phase === 'settlement'
      ? '战斗结算中'
      : actorName
        ? `${actorName} 行动中`
        : phase === 'enemy'
          ? '敌方行动中'
          : phase === 'player'
            ? '我方行动中'
            : '战斗处理中'
    return {
      id: item?.id || `${actorName || 'battle'}-${index}`,
      actorId: String(item?.actorId || '').trim(),
      phase,
      title,
      text: text || (actorName ? `正在等待「${actorName}」行动...` : '正在等待 AI 推演战斗...')
    }
  })
})
const processingActorIds = computed(() => new Set(
  normalizedProcessingItems.value
    .map(item => String(item?.actorId || '').trim())
    .filter(Boolean)
))

const normalizedInitializationStatus = computed(() => {
  const raw = props.initializationStatus
  if (!raw || typeof raw !== 'object') return null

  const phase = String(raw.phase || raw.status || 'loading').toLowerCase()
  const safePhase = phase.includes('error') || phase.includes('fail')
    ? 'error'
    : phase.includes('complete') || phase.includes('done') || phase.includes('success')
      ? 'complete'
      : 'loading'
  const id = String(raw.id || `${safePhase}-${raw.title || raw.text || ''}`)
  if (safePhase !== 'loading' && dismissedInitializationStatusId.value === id) return null

  const items = Array.isArray(raw.items)
    ? raw.items.map(item => String(item || '').trim()).filter(Boolean)
    : []
  const notes = Array.isArray(raw.notes)
    ? raw.notes.map(note => String(note || '').trim()).filter(Boolean)
    : []

  return {
    id,
    phase: safePhase,
    phaseLabel: safePhase === 'loading' ? '战术校准' : safePhase === 'error' ? '校准中断' : '校准结果',
    title: String(raw.title || (safePhase === 'loading' ? '战斗初始化' : safePhase === 'error' ? '初始化失败' : '初始化完成')).trim(),
    text: String(raw.text || (safePhase === 'loading' ? '正在初始化中....' : '本场战斗数据已完成校准。')).trim(),
    items,
    notes,
    dismissible: safePhase !== 'loading'
  }
})

const normalizedSpeechBubbles = computed(() => {
  if (!props.speechBubble) return []
  const source = Array.isArray(props.speechBubble) ? props.speechBubble : [props.speechBubble]
  return source
    .map((item, index) => {
      const text = String(item?.text || '').trim()
      if (!text) return null
      return {
        id: item?.id || `${text}-${index}`,
        actorName: String(item?.actorName || '角色').trim(),
        text,
        actionText: String(item?.actionText || item?.movement || item?.action || '').trim()
      }
    })
    .filter(Boolean)
})
function normalizeBattlePhaseName(value = '') {
  const raw = String(value || '').toLowerCase()
  if (raw.includes('settle') || raw.includes('结算')) return 'settlement'
  if (raw.includes('enemy') || raw.includes('敌')) return 'enemy'
  if (raw.includes('player') || raw.includes('ally') || raw.includes('我方') || raw.includes('玩家')) return 'player'
  return ''
}

const normalizedPhase = computed(() => {
  const processingPhase = normalizedProcessingItems.value
    .map(item => normalizeBattlePhaseName(item?.phase))
    .find(Boolean)
  if (processingPhase) return processingPhase
  return normalizeBattlePhaseName(props.battle?.phase || 'player') || 'player'
})

const actionPointMax = computed(() => Math.min(6, clampNumber(props.battle?.actionPointMax ?? props.battle?.maxActionPoints, 6) || 6))
const actionPointBase = computed(() => Math.min(actionPointMax.value, clampNumber(props.battle?.actionPoints ?? props.battle?.currentActionPoints, actionPointMax.value)))
const playerCombatant = computed(() => allies.value.find(member => member.id === (props.battle?.playerId || props.player?.id)) || allies.value[0] || {})
const queuedActionCost = computed(() => queuedActions.value.reduce((sum, action) => sum + (Number(action.cost) || 0), 0))
const queuedManaCost = computed(() => queuedActions.value.reduce((sum, action) => sum + (Number(action.manaCost) || ((Number(action.cost) || 0) * 10)), 0))
const actionPointCurrent = computed(() => Math.max(0, actionPointBase.value - queuedActionCost.value))
const playerManaBase = computed(() => Math.max(0, Number(playerCombatant.value?.mp) || 0))
const playerManaCurrent = computed(() => Math.max(0, playerManaBase.value - queuedManaCost.value))
const customActionCost = computed(() => customActionText.value.trim() ? 1 : 0)
const customManaCost = computed(() => customActionText.value.trim() ? 10 : 0)
const canConfirmAction = computed(() => !props.busy && customActionCost.value <= actionPointCurrent.value && customManaCost.value <= playerManaCurrent.value)

const selectedSkill = computed(() => skills.value.find(skill => skill.id === selectedSkillId.value) || null)
const allTargets = computed(() => [...allies.value, ...enemies.value])
const selectedTarget = computed(() => allTargets.value.find(target => target.id === selectedTargetId.value) || null)
const aliveEnemies = computed(() => enemies.value.filter(target => !target.defeated))
const aliveTargets = computed(() => allTargets.value.filter(target => !target.defeated))
const canUndoAction = computed(() => queuedActions.value.length > 0)
const canRedoAction = computed(() => {
  const restored = redoActions.value[redoActions.value.length - 1]
  if (!restored) return false
  return (Number(restored.cost) || 0) <= actionPointCurrent.value &&
    (Number(restored.manaCost) || ((Number(restored.cost) || 0) * 10)) <= playerManaCurrent.value
})

watch(
  [skills, enemies],
  () => {
    if (!selectedSkillId.value && skills.value[0]) selectedSkillId.value = skills.value[0].id
    if ((!selectedTargetId.value || selectedTarget.value?.defeated) && aliveEnemies.value[0]) selectedTargetId.value = aliveEnemies.value[0].id
    if ((!selectedTargetId.value || selectedTarget.value?.defeated) && !aliveEnemies.value[0] && aliveTargets.value[0]) selectedTargetId.value = aliveTargets.value[0].id
  },
  { immediate: true }
)

watch(
  () => `${props.battle?.battleId || ''}:${props.battle?.round || 1}`,
  () => {
    queuedActions.value = []
    redoActions.value = []
    customActionText.value = ''
    showActionComposer.value = false
  }
)

watch(
  () => props.settings,
  (nextSettings) => {
    const normalized = normalizeBattleSettings({
      ...battleSettings.value,
      ...(nextSettings || {})
    })
    if (JSON.stringify(normalized) !== JSON.stringify(battleSettings.value)) {
      battleSettings.value = normalized
      lastEmittedSettingsJson = JSON.stringify(normalized)
    }
  },
  { deep: true }
)

watch(
  battleSettings,
  () => {
    emitBattleSettings()
  },
  { deep: true }
)

watch(
  apiPresetOptions,
  () => {
    clearMissingPresetIds()
  },
  { immediate: true }
)

watch(
  skills,
  () => {
    scheduleSkillScrollStateUpdate()
  },
  { immediate: true }
)

watch(
  allTargets,
  (targets) => {
    const nextVitals = new Map()
    targets.forEach((target) => {
      const current = {
        hp: Number(target.hp) || 0,
        mp: Number(target.mp) || 0
      }
      const previous = previousCombatantVitals.get(target.id)
      nextVitals.set(target.id, current)
      if (!previous) return
      if (current.hp < previous.hp) {
        triggerCombatantMotion(target.id, 'motion-hit')
        triggerCombatantFloatingNumber(target.id, previous.hp - current.hp, 'hp-loss')
      }
      if (current.hp > previous.hp) {
        triggerCombatantMotion(target.id, 'motion-heal')
        triggerCombatantFloatingNumber(target.id, current.hp - previous.hp, 'hp-gain')
      }
      if (current.mp < previous.mp) {
        triggerCombatantMotion(target.id, 'motion-mana-spend')
        triggerCombatantFloatingNumber(target.id, previous.mp - current.mp, 'mp-loss')
      }
      if (current.mp > previous.mp) {
        triggerCombatantMotion(target.id, 'motion-mana-gain')
        triggerCombatantFloatingNumber(target.id, current.mp - previous.mp, 'mp-gain')
      }
    })
    previousCombatantVitals = nextVitals
  },
  { immediate: true, deep: true }
)

watch(
  processingActorIds,
  (nextIds, previousIds) => {
    if (!previousIds || previousIds.size === 0) return
    previousIds.forEach((id) => {
      if (!nextIds.has(id)) triggerCombatantMotion(id, 'motion-actioned')
    })
  },
  { flush: 'post' }
)

watch(
  () => props.initializationStatus?.id,
  (nextId) => {
    if (nextId && nextId !== dismissedInitializationStatusId.value) {
      dismissedInitializationStatusId.value = ''
    }
  }
)

function canQueueSkill(skill) {
  if (!skill || props.busy) return false
  if (!selectedTarget.value || selectedTarget.value.defeated) return false
  const cost = Number(skill.cost) || 0
  return cost <= actionPointCurrent.value && (cost * 10) <= playerManaCurrent.value
}

function buildQueuedAction(skill, target) {
  const actor = playerCombatant.value || {}
  const cost = Number(skill.cost) || 0
  return {
    id: `action-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    actorId: actor.id || props.battle?.playerId || 'player',
    actorName: actor.name || props.player?.name || props.player?.姓名 || '玩家',
    targetId: target.id,
    targetName: target.name,
    skillId: skill.id,
    skillName: skill.name,
    skill,
    target,
    cost,
    manaCost: cost * 10,
    text: `${actor.name || '玩家'} 对 ${target.name} 使用 ${skill.name}`
  }
}

function selectSkill(skillId) {
  const skill = skills.value.find(item => item.id === skillId)
  selectedSkillId.value = skillId
  if (!skill || !selectedTarget.value) return
  if (!canQueueSkill(skill)) {
    triggerCombatantMotion(selectedTarget.value.id, 'motion-deny')
    return
  }
  const shouldOpenComposer = queuedActions.value.length === 0
  queuedActions.value = [...queuedActions.value, buildQueuedAction(skill, selectedTarget.value)]
  redoActions.value = []
  if (shouldOpenComposer) {
    nextTick(() => {
      if (!props.busy && queuedActions.value.length > 0) showActionComposer.value = true
    })
  }
}

function selectTarget(targetId) {
  const target = allTargets.value.find(item => item.id === targetId)
  if (target?.defeated) return
  selectedTargetId.value = targetId
}

function undoQueuedAction() {
  if (!queuedActions.value.length) return
  const nextQueue = [...queuedActions.value]
  const removed = nextQueue.pop()
  queuedActions.value = nextQueue
  redoActions.value = [...redoActions.value, removed]
}

function redoQueuedAction() {
  if (!redoActions.value.length) return
  const restored = redoActions.value[redoActions.value.length - 1]
  const restoredCost = Number(restored?.cost) || 0
  const restoredManaCost = Number(restored?.manaCost) || (restoredCost * 10)
  if (!restored || restoredCost > actionPointCurrent.value || restoredManaCost > playerManaCurrent.value) return
  redoActions.value = redoActions.value.slice(0, -1)
  queuedActions.value = [...queuedActions.value, restored]
}

function closeActionComposer() {
  showActionComposer.value = false
}

function triggerCombatantFloatingNumber(id, amount, kind = 'hp-loss') {
  const safeAmount = Math.max(0, Math.floor(Number(amount) || 0))
  if (!id || safeAmount <= 0) return
  const isGain = kind.includes('gain')
  const floaterId = `float-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const current = Array.isArray(combatantFloaters.value[id])
    ? combatantFloaters.value[id]
    : []
  const next = [
    ...current.slice(-2),
    {
      id: floaterId,
      kind,
      text: `${isGain ? '+' : '-'}${safeAmount}`,
      index: Math.min(current.length, 2)
    }
  ].map((item, index) => ({ ...item, index }))
  combatantFloaters.value = {
    ...combatantFloaters.value,
    [id]: next
  }
  const timer = window.setTimeout(() => {
    const list = Array.isArray(combatantFloaters.value[id])
      ? combatantFloaters.value[id]
      : []
    const remaining = list.filter(item => item.id !== floaterId).map((item, index) => ({ ...item, index }))
    combatantFloaters.value = {
      ...combatantFloaters.value,
      [id]: remaining
    }
    combatantFloaterTimers.delete(floaterId)
  }, 1120)
  combatantFloaterTimers.set(floaterId, timer)
}

function combatantFloatingNumbers(id) {
  return Array.isArray(combatantFloaters.value[id]) ? combatantFloaters.value[id] : []
}

function triggerCombatantMotion(id, motionClass) {
  if (!id || !motionClass) return
  const currentClasses = Array.isArray(combatantMotion.value[id])
    ? combatantMotion.value[id]
    : String(combatantMotion.value[id] || '').split(/\s+/).filter(Boolean)
  combatantMotion.value = {
    ...combatantMotion.value,
    [id]: Array.from(new Set([...currentClasses, motionClass]))
  }
  const durationMap = {
    'motion-actioned': 680,
    'motion-hit': 560,
    'motion-heal': 720,
    'motion-mana-spend': 620,
    'motion-mana-gain': 720,
    'motion-deny': 420
  }
  window.setTimeout(() => {
    const current = Array.isArray(combatantMotion.value[id])
      ? combatantMotion.value[id]
      : String(combatantMotion.value[id] || '').split(/\s+/).filter(Boolean)
    if (!current.includes(motionClass)) return
    const remaining = current.filter(item => item !== motionClass)
    const next = { ...combatantMotion.value }
    if (remaining.length) {
      next[id] = remaining
    } else {
      delete next[id]
    }
    combatantMotion.value = next
  }, durationMap[motionClass] || 560)
}

function combatantMotionClass(id) {
  const transientClasses = Array.isArray(combatantMotion.value[id])
    ? combatantMotion.value[id].join(' ')
    : combatantMotion.value[id] || ''
  return [
    processingActorIds.value.has(String(id || '')) ? 'motion-waiting' : '',
    transientClasses
  ].filter(Boolean).join(' ')
}

function handleSkillWheel(event) {
  const deck = event.currentTarget
  if (!deck || deck.scrollWidth <= deck.clientWidth) return
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
  deck.scrollLeft += delta
  event.preventDefault()
  updateSkillScrollState()
}

function updateSkillScrollState() {
  const deck = skillDeckRef.value
  if (!deck) {
    canScrollSkillsLeft.value = false
    canScrollSkillsRight.value = false
    return
  }
  const maxScrollLeft = Math.max(0, deck.scrollWidth - deck.clientWidth)
  canScrollSkillsLeft.value = deck.scrollLeft > 2
  canScrollSkillsRight.value = deck.scrollLeft < maxScrollLeft - 2
}

function scheduleSkillScrollStateUpdate() {
  nextTick(() => {
    requestAnimationFrame(updateSkillScrollState)
  })
}

function scrollSkillDeck(direction) {
  const deck = skillDeckRef.value
  if (!deck) return
  const amount = Math.max(180, deck.clientWidth * 0.72)
  deck.scrollBy({
    left: amount * direction,
    behavior: 'smooth'
  })
  requestAnimationFrame(updateSkillScrollState)
  window.setTimeout(updateSkillScrollState, 260)
}

onMounted(() => {
  scheduleSkillScrollStateUpdate()
  window.addEventListener('resize', updateSkillScrollState)
  if (typeof ResizeObserver !== 'undefined' && skillDeckRef.value) {
    skillDeckResizeObserver = new ResizeObserver(updateSkillScrollState)
    skillDeckResizeObserver.observe(skillDeckRef.value)
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', updateSkillScrollState)
  combatantFloaterTimers.forEach(timer => window.clearTimeout(timer))
  combatantFloaterTimers.clear()
  if (skillDeckResizeObserver) {
    skillDeckResizeObserver.disconnect()
    skillDeckResizeObserver = null
  }
})

function resolveAvatar(member) {
  if (member.portraitUrl) return member.portraitUrl
  if (member.standeeUrl) return member.standeeUrl
  return member.gender === 'female' ? defaultFemalePortrait : defaultMalePortrait
}

function resolveStandee(member) {
  if (member.standeeUrl) return member.standeeUrl
  return member.gender === 'female' ? defaultFemaleStandee : defaultMaleStandee
}

function partyScaleStyle(count) {
  const safeCount = Math.max(1, Number(count) || 1)
  const scale = safeCount <= 2 ? 1 : safeCount === 3 ? 0.86 : 0.74
  return { '--party-scale': scale }
}

function dismissInitializationStatus() {
  const statusId = normalizedInitializationStatus.value?.id
  if (!statusId) return
  dismissedInitializationStatusId.value = statusId
  emit('dismiss-initialization-status', statusId)
}

function submitAction() {
  if (props.busy) return
  showActionComposer.value = true
}

function confirmSubmitAction() {
  if (!canConfirmAction.value) return
  const actions = queuedActions.value.map(action => ({
    actorId: action.actorId,
    actorName: action.actorName,
    targetId: action.targetId,
    targetName: action.targetName,
    skillId: action.skillId,
    skillName: action.skillName,
    skill: action.skill,
    target: action.target,
    cost: action.cost,
    manaCost: action.manaCost || ((Number(action.cost) || 0) * 10),
    description: action.text
  }))
  const actor = playerCombatant.value || {}
  const customText = customActionText.value.trim()
  if (customText) {
    actions.push({
      actorId: actor.id || props.battle?.playerId || 'player',
      actorName: actor.name || props.player?.name || props.player?.姓名 || '玩家',
      targetId: selectedTarget.value?.id || '',
      targetName: selectedTarget.value?.name || '战场',
      skillId: 'custom_action',
      skillName: '自定义动作',
      skill: { id: 'custom_action', name: '自定义动作', cost: 1 },
      target: selectedTarget.value || null,
      cost: 1,
      manaCost: 10,
      description: customText,
      isCustomAction: true
    })
  }
  if (actor.id || props.battle?.playerId) {
    triggerCombatantMotion(actor.id || props.battle?.playerId || 'player', 'motion-actioned')
  }
  const actionText = [
    ...actions.map(action => `${action.actorName} 对 ${action.targetName} 使用 ${action.skillName}`),
  ].filter(Boolean).join('\n') || `${actor.name || '玩家'} 等待行动点恢复`
  emit('submit', {
    skill: actions[0]?.skill || null,
    target: actions[0]?.target || null,
    actions,
    playerNote: customText,
    actionText,
    cost: queuedActionCost.value + customActionCost.value,
    manaCost: queuedManaCost.value + customManaCost.value,
    remainingActionPoints: actionPointCurrent.value - customActionCost.value,
    remainingMana: playerManaCurrent.value - customManaCost.value,
    noAction: !actions.length && !customText,
    settings: normalizeBattleSettings(battleSettings.value)
  })
  queuedActions.value = []
  redoActions.value = []
  customActionText.value = ''
  showActionComposer.value = false
}
</script>

<style scoped>
.battle-system {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 640px;
  overflow: hidden;
  color: #ead8a4;
  background:
    linear-gradient(180deg, rgba(8, 9, 12, 0.18), rgba(8, 9, 12, 0.74)),
    url('/ui/battle-dark-sanctuary/sanctuary-background.png') center / cover no-repeat;
  border: 1px solid rgba(191, 148, 76, 0.3);
  box-shadow: inset 0 0 80px rgba(0, 0, 0, 0.72);
  isolation: isolate;
}

.battle-system,
.battle-system *,
.battle-system *::before,
.battle-system *::after {
  box-sizing: border-box;
}

.battle-hud-border {
  display: none;
}

.battle-top {
  position: absolute;
  top: 0;
  left: 50%;
  width: min(430px, 36vw);
  transform: translateX(-50%);
  z-index: 10;
  text-align: center;
}

.round-banner-text {
  position: absolute;
  inset: 18% 26% auto;
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 8px;
  color: #f4d992;
  font-family: 'Cinzel', 'Noto Serif SC', serif;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.75);
}

.round-banner-text strong {
  font-size: clamp(28px, 3vw, 52px);
  line-height: 1;
}

.round-label {
  padding: 0;
  border: 0;
  font-size: 15px;
}

.phase-track {
  display: flex;
  justify-content: center;
  gap: clamp(16px, 2vw, 38px);
  transform: translateY(-24px);
  font-size: 13px;
  color: rgba(224, 207, 169, 0.52);
}

.phase-node {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.phase-node i {
  width: 10px;
  height: 10px;
  border: 1px solid rgba(224, 207, 169, 0.6);
  transform: rotate(45deg);
  background: rgba(0, 0, 0, 0.55);
}

.phase-node.active {
  color: #f2cf78;
}

.phase-node.active i {
  background: #f2cf78;
  box-shadow: 0 0 12px rgba(242, 207, 120, 0.75);
}

.party-panel {
  position: absolute;
  top: 42px;
  z-index: 9;
  width: min(360px, 26vw);
}

.party-allies { left: 26px; }
.party-enemies { right: 26px; }

.party-title {
  margin: 0 0 8px 10px;
  font-family: 'Cinzel', 'Noto Serif SC', serif;
  font-size: 18px;
  font-weight: 700;
  color: #d7bf82;
}

.party-title.enemy {
  text-align: right;
  color: #d78372;
  margin-right: 10px;
}

.combatant-list {
  max-height: min(420px, 46vh);
  overflow-y: auto;
  overflow-x: hidden;
  padding: 2px 8px 10px 2px;
  scrollbar-width: none;
  -ms-overflow-style: none;
  overscroll-behavior: contain;
}

.combatant-list::-webkit-scrollbar,
.skill-deck::-webkit-scrollbar {
  display: none;
}

.combatant-card {
  position: relative;
  min-height: 112px;
  margin-bottom: 8px;
  padding: 20px 22px;
  display: grid;
  grid-template-columns: 86px 1fr;
  gap: 12px;
  cursor: pointer;
  transition: transform 0.18s ease, filter 0.18s ease;
}

.combatant-card::before {
  content: '';
  position: absolute;
  left: 8px;
  top: 50%;
  z-index: 0;
  width: 104px;
  height: 104px;
  border-radius: 50%;
  background:
    radial-gradient(circle, rgba(238, 204, 126, 0.28), rgba(238, 204, 126, 0.08) 42%, transparent 68%);
  box-shadow: 0 0 22px rgba(218, 173, 86, 0);
  opacity: 0;
  pointer-events: none;
  transform: translateY(-50%) scale(0.82);
  transition:
    opacity 160ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 160ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.combatant-card.enemy {
  grid-template-columns: 1fr 86px;
}

.combatant-card.enemy::before {
  left: auto;
  right: 8px;
  background:
    radial-gradient(circle, rgba(211, 111, 86, 0.28), rgba(211, 111, 86, 0.08) 42%, transparent 68%);
}

.combatant-card:hover,
.combatant-card.active {
  transform: translateY(-1px);
  filter: drop-shadow(0 0 10px rgba(218, 173, 86, 0.45));
}

.combatant-card:hover::before,
.combatant-card.active::before {
  opacity: 1;
  transform: translateY(-50%) scale(1);
  box-shadow: 0 0 22px rgba(218, 173, 86, 0.22);
}

.combatant-card.enemy:hover::before,
.combatant-card.enemy.active::before {
  box-shadow: 0 0 22px rgba(211, 111, 86, 0.24);
}

.combatant-avatar,
.combatant-info {
  position: relative;
  z-index: 1;
}

.combatant-avatar {
  width: 78px;
  height: 78px;
  align-self: center;
  border-radius: 50%;
  overflow: hidden;
  border: 1px solid rgba(213, 170, 92, 0.5);
  background: rgba(0, 0, 0, 0.48);
  transition:
    border-color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 160ms cubic-bezier(0.22, 1, 0.36, 1),
    filter 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.combatant-card:hover .combatant-avatar,
.combatant-card.active .combatant-avatar {
  border-color: rgba(255, 224, 146, 0.9);
  box-shadow:
    0 0 0 1px rgba(255, 224, 146, 0.18),
    0 0 18px rgba(218, 173, 86, 0.36);
  filter: brightness(1.12);
}

.combatant-card.defeated {
  opacity: 0.62;
  filter: grayscale(0.75);
}

.combatant-card.defeated::before {
  opacity: 0;
}

.combatant-card.defeated .combatant-avatar::after {
  content: '×';
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: rgba(255, 67, 55, 0.95);
  font-family: Georgia, serif;
  font-size: 72px;
  line-height: 1;
  font-weight: 700;
  text-shadow: 0 0 10px rgba(255, 67, 55, 0.7), 0 2px 8px #000;
  background: rgba(0, 0, 0, 0.18);
}

.combatant-card.enemy:hover .combatant-avatar,
.combatant-card.enemy.active .combatant-avatar {
  border-color: rgba(220, 120, 96, 0.95);
  box-shadow:
    0 0 0 1px rgba(220, 120, 96, 0.18),
    0 0 18px rgba(211, 111, 86, 0.38);
}

.combatant-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.combatant-name-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
  font-weight: 700;
  color: #e7d4a4;
  transition:
    color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    text-shadow 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.combatant-card:hover .combatant-name-row,
.combatant-card.active .combatant-name-row {
  color: #fff1ba;
  text-shadow: 0 0 10px rgba(218, 173, 86, 0.42);
}

.combatant-card.enemy:hover .combatant-name-row,
.combatant-card.enemy.active .combatant-name-row {
  color: #ffd5c8;
  text-shadow: 0 0 10px rgba(211, 111, 86, 0.42);
}

.combatant-level {
  font-size: 12px;
  color: rgba(231, 212, 164, 0.72);
}

.stat-line {
  position: relative;
  height: 15px;
  margin-bottom: 6px;
  border: 1px solid rgba(218, 173, 86, 0.48);
  background: rgba(0, 0, 0, 0.72);
  overflow: hidden;
  transition:
    border-color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.combatant-card:hover .stat-line,
.combatant-card.active .stat-line {
  border-color: rgba(255, 224, 146, 0.72);
  box-shadow: 0 0 8px rgba(218, 173, 86, 0.16);
}

.combatant-card.enemy:hover .stat-line,
.combatant-card.enemy.active .stat-line {
  border-color: rgba(220, 120, 96, 0.62);
  box-shadow: 0 0 8px rgba(211, 111, 86, 0.14);
}

.stat-fill {
  position: absolute;
  inset: 1px auto 1px 1px;
  transition: width 0.24s ease;
}

.stat-line.hp .stat-fill {
  background: linear-gradient(90deg, #8a2f28, #d76557);
}

.stat-line.mp .stat-fill {
  background: linear-gradient(90deg, #1c4f87, #43a0e8);
}

.stat-line b {
  position: relative;
  z-index: 1;
  display: block;
  text-align: center;
  font-size: 11px;
  line-height: 13px;
  color: #f5e6c1;
  text-shadow: 0 1px 4px #000;
}

.status-slots {
  display: flex;
  gap: 5px;
  margin-top: 6px;
}

.status-slots span {
  width: 18px;
  height: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(218, 173, 86, 0.42);
  background: rgba(0, 0, 0, 0.55);
  color: #cda65e;
  font-size: 10px;
}

.battle-stage {
  position: absolute;
  inset: 130px 310px 188px;
  z-index: 3;
}

.arena-ring {
  position: absolute;
  left: 50%;
  bottom: 2%;
  width: min(640px, 70%);
  aspect-ratio: 1 / 0.28;
  transform: translateX(-50%);
  border-radius: 50%;
  border: 1px solid rgba(218, 173, 86, 0.36);
  box-shadow:
    0 0 36px rgba(218, 173, 86, 0.15),
    inset 0 0 36px rgba(218, 173, 86, 0.12);
}

.standee-row {
  position: absolute;
  bottom: 7%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: clamp(16px, 3vw, 44px);
  transform: scale(var(--party-scale, 1));
  transform-origin: bottom center;
}

.standee-row.allies {
  left: 0;
  width: 47%;
}

.standee-row.enemies {
  right: 0;
  width: 47%;
}

.standee-unit {
  position: relative;
  --battle-lunge-x: 12px;
  width: clamp(92px, 8vw, 156px);
  height: clamp(210px, 24vw, 360px);
  border: 0;
  padding: 0;
  background: transparent;
  cursor: pointer;
  filter: drop-shadow(0 18px 16px rgba(0, 0, 0, 0.72));
}

.standee-unit.enemy {
  --battle-lunge-x: -12px;
}

.standee-unit.defeated {
  cursor: default;
  opacity: 0.56;
  filter: grayscale(0.85) drop-shadow(0 18px 16px rgba(0, 0, 0, 0.72));
}

.standee-unit.defeated::after {
  content: '×';
  position: absolute;
  left: 50%;
  top: 38%;
  z-index: 4;
  transform: translate(-50%, -50%);
  color: rgba(255, 55, 45, 0.96);
  font-family: Georgia, serif;
  font-size: clamp(92px, 10vw, 178px);
  line-height: 1;
  font-weight: 700;
  text-shadow:
    0 0 10px rgba(255, 55, 45, 0.74),
    0 0 26px rgba(120, 0, 0, 0.62),
    0 3px 8px #000;
  pointer-events: none;
}

.standee-img {
  position: absolute;
  left: 50%;
  bottom: 22px;
  z-index: 2;
  width: 100%;
  height: calc(100% - 30px);
  object-fit: contain;
  transform: translateX(-50%);
  transition: transform 0.18s ease;
}

.standee-unit.enemy .standee-img {
  filter: sepia(0.1) saturate(1.15) drop-shadow(0 0 12px rgba(186, 64, 58, 0.45));
  transform: translateX(-50%) scaleX(-1);
}

.standee-unit.ally .standee-img {
  filter: drop-shadow(0 0 10px rgba(111, 151, 217, 0.32));
}

.standee-unit:hover .standee-img,
.standee-unit.active .standee-img {
  transform: translateX(-50%) translateY(-6px);
}

.standee-unit.defeated:hover .standee-img,
.standee-unit.defeated.active .standee-img {
  transform: translateX(-50%);
}

.standee-unit.enemy:hover .standee-img,
.standee-unit.enemy.active .standee-img {
  transform: translateX(-50%) translateY(-6px) scaleX(-1);
}

.standee-unit.enemy.defeated:hover .standee-img,
.standee-unit.enemy.defeated.active .standee-img {
  transform: translateX(-50%) scaleX(-1);
}

.standee-floaters {
  position: absolute;
  left: 50%;
  top: clamp(20px, 5.2vw, 64px);
  z-index: 5;
  width: 0;
  height: 0;
  pointer-events: none;
}

.standee-floater {
  position: absolute;
  left: 0;
  top: calc(var(--float-index, 0) * 22px);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 58px;
  padding: 2px 10px 4px;
  transform: translate(-50%, 0) rotate(-7deg) scale(0.72);
  color: #fff5ce;
  font-family: Georgia, 'Noto Serif SC', serif;
  font-size: clamp(22px, 2.3vw, 40px);
  font-weight: 900;
  line-height: 1;
  letter-spacing: 0;
  -webkit-text-stroke: 1px rgba(20, 14, 9, 0.92);
  text-shadow:
    2px 2px 0 rgba(20, 14, 9, 0.9),
    -1px -1px 0 rgba(20, 14, 9, 0.74),
    0 0 14px rgba(255, 233, 164, 0.46);
  opacity: 0;
  animation: battle-comic-number 1080ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

.standee-floater.hp-loss {
  color: #ff6559;
  text-shadow:
    2px 2px 0 rgba(24, 7, 6, 0.94),
    -1px -1px 0 rgba(24, 7, 6, 0.72),
    0 0 18px rgba(255, 79, 64, 0.62);
}

.standee-floater.hp-gain {
  color: #97f6a9;
  text-shadow:
    2px 2px 0 rgba(5, 22, 10, 0.94),
    -1px -1px 0 rgba(5, 22, 10, 0.72),
    0 0 18px rgba(126, 229, 155, 0.62);
}

.standee-floater.mp-loss {
  color: #73adff;
  text-shadow:
    2px 2px 0 rgba(4, 12, 26, 0.94),
    -1px -1px 0 rgba(4, 12, 26, 0.72),
    0 0 18px rgba(79, 150, 255, 0.62);
}

.standee-floater.mp-gain {
  color: #9fe8ff;
  text-shadow:
    2px 2px 0 rgba(3, 15, 24, 0.94),
    -1px -1px 0 rgba(3, 15, 24, 0.72),
    0 0 18px rgba(116, 215, 255, 0.68);
}

@keyframes battle-comic-number {
  0% {
    opacity: 0;
    transform: translate(-50%, 8px) rotate(-10deg) scale(0.62);
    filter: brightness(0.9);
  }
  14% {
    opacity: 1;
    transform: translate(-50%, -12px) rotate(6deg) scale(1.18);
    filter: brightness(1.22);
  }
  34% {
    opacity: 1;
    transform: translate(-50%, -24px) rotate(-4deg) scale(1);
    filter: brightness(1.08);
  }
  72% {
    opacity: 1;
    transform: translate(-50%, -48px) rotate(-2deg) scale(0.96);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -72px) rotate(4deg) scale(0.82);
    filter: brightness(1);
  }
}

.battle-processing-stack {
  position: absolute;
  left: 50%;
  top: 31%;
  z-index: 18;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column-reverse;
  gap: 8px;
  pointer-events: none;
}

.battle-processing-status {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  min-width: min(420px, 46vw);
  max-width: min(560px, 62vw);
  padding: 13px 18px;
  border: 1px solid rgba(229, 190, 108, 0.58);
  background:
    linear-gradient(120deg, rgba(12, 11, 12, 0.88), rgba(38, 28, 17, 0.72)),
    radial-gradient(circle at 30% 50%, rgba(238, 199, 104, 0.16), transparent 58%);
  color: #f1d68a;
  box-shadow: 0 18px 38px rgba(0, 0, 0, 0.42), inset 0 0 18px rgba(229, 190, 108, 0.08);
}

.processing-sigil {
  width: 18px;
  height: 18px;
  border: 2px solid rgba(235, 203, 131, 0.34);
  border-top-color: #f3d580;
  transform: rotate(45deg);
  animation: processing-sigil-spin 1.1s linear infinite;
  flex: 0 0 auto;
}

.battle-processing-status div {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.battle-processing-status strong {
  font-size: clamp(15px, 1.2vw, 19px);
  letter-spacing: 1px;
}

.battle-processing-status small {
  color: rgba(235, 216, 166, 0.82);
  font-size: clamp(12px, 0.95vw, 14px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.battle-speech-stack {
  position: absolute;
  left: 50%;
  top: 32%;
  z-index: 19;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transform: translateX(-50%);
  width: min(620px, 58vw);
  pointer-events: none;
}

.battle-speech-bubble {
  position: relative;
  width: 100%;
  padding: 16px 20px 18px;
  border: 1px solid rgba(229, 190, 108, 0.72);
  background:
    linear-gradient(145deg, rgba(18, 16, 14, 0.94), rgba(8, 8, 10, 0.9)),
    radial-gradient(circle at 18% 0%, rgba(229, 190, 108, 0.18), transparent 52%);
  color: #f6df9a;
  box-shadow: 0 24px 54px rgba(0, 0, 0, 0.5), inset 0 0 22px rgba(229, 190, 108, 0.08);
}

.battle-speech-bubble::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -10px;
  width: 18px;
  height: 18px;
  transform: translateX(-50%) rotate(45deg);
  border-right: 1px solid rgba(229, 190, 108, 0.72);
  border-bottom: 1px solid rgba(229, 190, 108, 0.72);
  background: rgba(12, 11, 10, 0.94);
}

.battle-speech-bubble strong {
  display: block;
  margin-bottom: 7px;
  color: #ffe49d;
  font-size: clamp(15px, 1.2vw, 19px);
  letter-spacing: 1px;
}

.battle-speech-bubble p {
  margin: 0;
  color: rgba(244, 225, 176, 0.94);
  font-size: clamp(14px, 1vw, 17px);
  line-height: 1.65;
}

.battle-speech-bubble small {
  display: block;
  margin-top: 8px;
  color: rgba(120, 180, 255, 0.92);
  font-size: clamp(12px, 0.86vw, 14px);
  line-height: 1.55;
  text-shadow: 0 0 10px rgba(49, 118, 204, 0.42);
}

.battle-speech-enter-active,
.battle-speech-leave-active {
  transition: opacity 220ms ease, transform 220ms ease;
}

.battle-speech-enter-from,
.battle-speech-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@keyframes processing-sigil-spin {
  to {
    transform: rotate(405deg);
  }
}

.standee-base {
  position: absolute;
  left: 50%;
  bottom: 2px;
  z-index: 1;
  width: 86%;
  height: 26px;
  transform: translateX(-50%);
  border-radius: 50%;
  border: 1px solid rgba(218, 173, 86, 0.52);
  background: radial-gradient(ellipse at center, rgba(218, 173, 86, 0.18), rgba(0, 0, 0, 0.15) 62%, transparent 72%);
  transition:
    border-color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    background 160ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.standee-unit:hover .standee-base,
.standee-unit.active .standee-base {
  border-color: rgba(255, 224, 146, 0.92);
  background: radial-gradient(ellipse at center, rgba(255, 220, 127, 0.34), rgba(0, 0, 0, 0.15) 62%, transparent 72%);
  box-shadow: 0 0 16px rgba(218, 173, 86, 0.42);
}

.standee-unit.enemy:hover .standee-base,
.standee-unit.enemy.active .standee-base {
  border-color: rgba(211, 111, 86, 0.92);
  background: radial-gradient(ellipse at center, rgba(211, 111, 86, 0.34), rgba(0, 0, 0, 0.15) 62%, transparent 72%);
  box-shadow: 0 0 16px rgba(211, 111, 86, 0.42);
}

.standee-name {
  position: absolute;
  left: 50%;
  bottom: -24px;
  z-index: 3;
  transform: translateX(-50%);
  min-width: 80px;
  color: #ead8a4;
  font-size: 13px;
  text-shadow: 0 2px 6px #000;
  transition:
    color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    text-shadow 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.standee-unit:hover .standee-name,
.standee-unit.active .standee-name {
  color: #fff1ba;
  text-shadow:
    0 2px 6px #000,
    0 0 10px rgba(218, 173, 86, 0.62);
}

.standee-unit.enemy:hover .standee-name,
.standee-unit.enemy.active .standee-name {
  color: #ffd1c2;
  text-shadow:
    0 2px 6px #000,
    0 0 10px rgba(211, 111, 86, 0.62);
}

.skill-deck {
  position: absolute;
  left: 24px;
  bottom: 26px;
  z-index: 10;
  display: flex;
  align-items: flex-end;
  gap: 8px;
  max-width: min(600px, 42vw);
  overflow-x: auto;
  overflow-y: hidden;
  flex-wrap: nowrap;
  padding-top: 12px;
  padding-bottom: 4px;
  margin-top: -12px;
  scrollbar-width: none;
  -ms-overflow-style: none;
  overscroll-behavior-x: contain;
  scroll-snap-type: x proximity;
}

.deck-title {
  position: absolute;
  left: 0;
  top: -28px;
  font-weight: 700;
  color: #d8bf7f;
}

.skill-card {
  position: relative;
  width: clamp(74px, 5.4vw, 98px);
  height: clamp(112px, 8.2vw, 146px);
  flex: 0 0 auto;
  border: 0;
  padding: 0;
  background: transparent;
  color: #ead8a4;
  cursor: pointer;
  transition: transform 0.16s ease, filter 0.16s ease;
  scroll-snap-align: start;
  isolation: isolate;
}

.skill-card.disabled {
  cursor: not-allowed;
  filter: grayscale(0.36) brightness(0.62);
  opacity: 0.62;
}

.skill-card::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 43%;
  z-index: 0;
  width: 74%;
  aspect-ratio: 1;
  border-radius: 999px;
  background:
    radial-gradient(circle, rgba(255, 229, 157, 0.3), rgba(218, 173, 86, 0.12) 42%, transparent 72%);
  box-shadow: 0 0 22px rgba(218, 173, 86, 0);
  opacity: 0;
  pointer-events: none;
  transform: translate(-50%, -50%) scale(0.78);
  transition:
    opacity 160ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 160ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.skill-card:hover,
.skill-card.selected {
  transform: translateY(-5px);
  filter: drop-shadow(0 0 10px rgba(218, 173, 86, 0.55));
}

.skill-card.disabled:hover {
  transform: none;
  filter: grayscale(0.36) brightness(0.62);
}

.skill-card:hover::before,
.skill-card.selected::before {
  opacity: 1;
  transform: translate(-50%, -50%) scale(1);
  box-shadow: 0 0 22px rgba(218, 173, 86, 0.32);
}

.skill-frame-img {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  object-fit: fill;
  transition: filter 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.skill-card:hover .skill-frame-img,
.skill-card.selected .skill-frame-img {
  filter: brightness(1.24) saturate(1.12);
}

.skill-hotkey {
  position: absolute;
  z-index: 2;
  top: 5px;
  left: 9px;
  font-weight: 700;
  transition:
    color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    text-shadow 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.skill-card:hover .skill-hotkey,
.skill-card.selected .skill-hotkey {
  color: #fff1ba;
  text-shadow:
    0 1px 4px #000,
    0 0 8px rgba(218, 173, 86, 0.64);
}

.skill-scroll-arrow {
  position: absolute;
  bottom: 76px;
  z-index: 12;
  display: grid;
  place-items: center;
  width: 52px;
  height: 74px;
  border: 0;
  background: transparent;
  color: rgba(117, 91, 51, 0.72);
  opacity: 0.42;
  pointer-events: none;
  cursor: default;
  filter: saturate(0.45);
  transition:
    color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 180ms cubic-bezier(0.22, 1, 0.36, 1),
    filter 180ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.skill-scroll-left {
  left: 4px;
  transform: rotate(180deg);
}

.skill-scroll-right {
  left: min(638px, 44.2vw);
}

.skill-scroll-arrow i {
  position: absolute;
  width: 24px;
  height: 24px;
  border-top: 5px solid currentColor;
  border-right: 5px solid currentColor;
  transform: rotate(45deg);
}

.skill-scroll-arrow i:first-child {
  margin-left: -16px;
}

.skill-scroll-arrow i:last-child {
  margin-left: 8px;
}

.skill-scroll-arrow.active {
  color: #caa15f;
  opacity: 0.98;
  pointer-events: auto;
  cursor: pointer;
  filter:
    saturate(1.1)
    drop-shadow(0 0 8px rgba(218, 173, 86, 0.55))
    drop-shadow(0 0 18px rgba(153, 111, 50, 0.38));
}

.skill-scroll-arrow.active:hover,
.skill-scroll-arrow.active:focus-visible {
  color: #f1cf7a;
  outline: none;
  filter:
    saturate(1.2)
    drop-shadow(0 0 10px rgba(245, 203, 113, 0.72))
    drop-shadow(0 0 22px rgba(192, 139, 57, 0.5));
}

.skill-scroll-right.active:hover,
.skill-scroll-right.active:focus-visible {
  transform: translateX(4px);
}

.skill-scroll-left.active:hover,
.skill-scroll-left.active:focus-visible {
  transform: rotate(180deg) translateX(4px);
}

.skill-icon-slot {
  position: absolute;
  z-index: 2;
  inset: 18% 14% 42%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.38);
  transition:
    background 160ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 160ms cubic-bezier(0.22, 1, 0.36, 1),
    filter 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.skill-card:hover .skill-icon-slot,
.skill-card.selected .skill-icon-slot {
  background:
    radial-gradient(circle, rgba(255, 224, 146, 0.18), rgba(0, 0, 0, 0.32) 66%);
  box-shadow:
    inset 0 0 16px rgba(218, 173, 86, 0.18),
    0 0 14px rgba(218, 173, 86, 0.22);
  filter: brightness(1.1);
}

.skill-icon-slot img {
  width: min(62%, 34px);
  height: min(62%, 34px);
  object-fit: contain;
  image-rendering: pixelated;
}

.skill-icon-slot i {
  font-size: 30px;
  color: #d8bf7f;
}

.skill-name {
  position: absolute;
  z-index: 2;
  left: 8px;
  right: 8px;
  bottom: 25px;
  font-size: 12px;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition:
    color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    text-shadow 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.skill-card:hover .skill-name,
.skill-card.selected .skill-name {
  color: #fff1ba;
  text-shadow:
    0 1px 4px #000,
    0 0 8px rgba(218, 173, 86, 0.54);
}

.skill-cost {
  position: absolute;
  z-index: 2;
  left: 12px;
  right: 12px;
  bottom: 11px;
  display: flex;
  justify-content: center;
  gap: 4px;
}

.skill-cost i,
.action-diamonds i {
  width: 9px;
  height: 9px;
  transform: rotate(45deg);
  border: 1px solid rgba(218, 173, 86, 0.65);
  background: rgba(58, 103, 151, 0.85);
  transition:
    border-color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    background 160ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.skill-card:hover .skill-cost i,
.skill-card.selected .skill-cost i {
  border-color: rgba(255, 224, 146, 0.9);
  background: rgba(79, 135, 190, 0.92);
  box-shadow: 0 0 7px rgba(218, 173, 86, 0.38);
}

.submit-action {
  position: absolute;
  left: 50%;
  bottom: -8px;
  z-index: 11;
  width: clamp(190px, 17vw, 270px);
  aspect-ratio: 1;
  transform: translateX(-50%);
  border: 0;
  background: transparent;
  color: #fff2bf;
  cursor: pointer;
  filter: drop-shadow(0 0 16px rgba(218, 173, 86, 0.32));
  transition:
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
    filter 220ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform, filter;
  isolation: isolate;
}

.submit-action::before,
.submit-action::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 50%;
  z-index: -1;
  width: 74%;
  aspect-ratio: 1;
  pointer-events: none;
  border-radius: 999px;
  transform: translate(-50%, -50%) scale(0.82);
  opacity: 0;
}

.submit-action::before {
  border: 1px solid rgba(255, 222, 149, 0.68);
  box-shadow:
    0 0 18px rgba(233, 179, 78, 0.42),
    inset 0 0 18px rgba(233, 179, 78, 0.24);
}

.submit-action::after {
  background:
    radial-gradient(circle, rgba(255, 231, 170, 0.26) 0 2px, transparent 3px),
    conic-gradient(from 0deg, transparent, rgba(255, 220, 136, 0.46), transparent 34%);
  filter: blur(0.2px);
  mix-blend-mode: screen;
}

.submit-action:disabled {
  cursor: not-allowed;
  filter: grayscale(0.55) brightness(0.65);
}

.submit-action:not(:disabled):hover,
.submit-action:not(:disabled):focus-visible {
  transform: translateX(-50%) translateY(-5px) scale(1.035);
  filter:
    drop-shadow(0 0 14px rgba(255, 228, 158, 0.54))
    drop-shadow(0 0 32px rgba(218, 173, 86, 0.34));
}

.submit-action:not(:disabled):hover::before,
.submit-action:not(:disabled):focus-visible::before {
  animation: submitHaloPulse 1.45s cubic-bezier(0.22, 1, 0.36, 1) infinite;
}

.submit-action:not(:disabled):hover::after,
.submit-action:not(:disabled):focus-visible::after {
  animation: submitSigilSpin 4s linear infinite;
  opacity: 0.86;
}

.submit-action:not(:disabled):active {
  transform: translateX(-50%) translateY(-1px) scale(0.985);
  filter: drop-shadow(0 0 12px rgba(255, 228, 158, 0.44));
}

.submit-action img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  transition:
    transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
    filter 260ms cubic-bezier(0.22, 1, 0.36, 1);
}

.submit-action:not(:disabled):hover img,
.submit-action:not(:disabled):focus-visible img {
  transform: rotate(5deg);
  filter: brightness(1.18) saturate(1.1);
}

.submit-action span {
  position: absolute;
  inset: 54% 0 auto;
  display: block;
  font-family: 'Cinzel', 'Noto Serif SC', serif;
  font-size: clamp(22px, 2.1vw, 34px);
  font-weight: 800;
  text-shadow: 0 2px 8px #000;
  transition:
    color 180ms cubic-bezier(0.22, 1, 0.36, 1),
    text-shadow 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.submit-action:not(:disabled):hover span,
.submit-action:not(:disabled):focus-visible span {
  color: #fff8d7;
  text-shadow:
    0 2px 8px #000,
    0 0 12px rgba(255, 230, 151, 0.85),
    0 0 24px rgba(218, 173, 86, 0.48);
}

@keyframes submitHaloPulse {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.76);
  }
  35% {
    opacity: 0.8;
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1.16);
  }
}

@keyframes submitSigilSpin {
  from {
    transform: translate(-50%, -50%) scale(0.96) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) scale(0.96) rotate(360deg);
  }
}

.action-panel {
  position: absolute;
  right: min(390px, 30vw);
  bottom: 48px;
  z-index: 10;
  width: clamp(190px, 15vw, 260px);
}

.action-panel-content {
  position: absolute;
  inset: 28% 14%;
  display: grid;
  align-content: center;
  gap: 5px;
  font-size: 12px;
}

.action-diamonds {
  display: flex;
  gap: 7px;
}

.action-diamonds i {
  background: rgba(0, 0, 0, 0.5);
}

.action-diamonds i.filled {
  background: #d8b96f;
  box-shadow: 0 0 8px rgba(216, 185, 111, 0.6);
}

.battle-actions {
  position: absolute;
  right: 34px;
  bottom: 204px;
  z-index: 10;
  display: flex;
  gap: 8px;
}

.battle-actions button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 0 14px;
  border: 1px solid rgba(218, 173, 86, 0.45);
  background: rgba(11, 12, 16, 0.72);
  color: #dfc994;
  cursor: pointer;
}

.battle-settings-trigger {
  position: absolute;
  right: 18px;
  bottom: 16px;
  z-index: 12;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border: 1px solid rgba(225, 178, 91, 0.66);
  background:
    radial-gradient(circle at 50% 32%, rgba(229, 195, 117, 0.22), transparent 56%),
    rgba(9, 10, 13, 0.82);
  color: #f0d68e;
  cursor: pointer;
  box-shadow:
    inset 0 0 18px rgba(232, 184, 91, 0.12),
    0 0 18px rgba(0, 0, 0, 0.48);
  transition:
    border-color 180ms ease,
    color 180ms ease,
    transform 180ms ease,
    box-shadow 180ms ease;
}

.action-history-btn {
  position: absolute;
  bottom: 34px;
  z-index: 13;
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border: 1px solid rgba(218, 173, 86, 0.38);
  background:
    radial-gradient(circle, rgba(218, 173, 86, 0.12), rgba(8, 9, 12, 0.78) 64%);
  color: rgba(216, 191, 127, 0.46);
  cursor: default;
  opacity: 0.55;
  transition:
    color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 160ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 160ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 160ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.action-history-btn.active {
  color: #f0d68e;
  border-color: rgba(236, 196, 104, 0.76);
  cursor: pointer;
  opacity: 1;
  box-shadow: 0 0 16px rgba(218, 173, 86, 0.22);
}

.action-history-btn.active:hover,
.action-history-btn.active:focus-visible {
  color: #fff0b8;
  transform: translateY(-2px);
  outline: none;
}

.action-history-undo {
  left: calc(50% - 170px);
}

.action-history-redo {
  left: calc(50% + 122px);
}

.queued-action-panel {
  position: absolute;
  left: 40.2%;
  bottom: 166px;
  z-index: 11;
  width: min(280px, 18vw);
  max-height: 128px;
  overflow: hidden;
  padding: 12px 14px;
  border: 1px solid rgba(218, 173, 86, 0.42);
  background: rgba(9, 10, 13, 0.72);
  box-shadow:
    inset 0 0 18px rgba(218, 173, 86, 0.06),
    0 12px 32px rgba(0, 0, 0, 0.36);
}

.queued-action-panel h3 {
  margin: 0 0 8px;
  color: #d8bf7f;
  font-size: 13px;
  font-weight: 800;
}

.queued-action-panel ol {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 5px;
  max-height: 86px;
  overflow-y: auto;
  scrollbar-width: none;
}

.queued-action-panel ol::-webkit-scrollbar {
  display: none;
}

.queued-action-panel li {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px;
  color: rgba(238, 219, 175, 0.88);
  font-size: 12px;
  line-height: 1.35;
}

.queued-action-panel b {
  color: #f0d68e;
}

.battle-settings-trigger::before,
.battle-settings-trigger::after {
  content: '';
  position: absolute;
  inset: 5px;
  border: 1px solid rgba(218, 173, 86, 0.28);
  pointer-events: none;
}

.battle-settings-trigger::after {
  inset: 15px;
  transform: rotate(45deg);
  border-color: rgba(246, 214, 139, 0.34);
}

.battle-settings-trigger:hover,
.battle-settings-trigger:focus-visible {
  color: #fff0b8;
  border-color: rgba(250, 215, 129, 0.95);
  transform: translateY(-2px);
  box-shadow:
    inset 0 0 24px rgba(240, 199, 108, 0.18),
    0 0 24px rgba(231, 188, 94, 0.28);
  outline: none;
}

.battle-settings-modal {
  position: absolute;
  inset: 0;
  z-index: 45;
  display: flex;
  align-items: center;
  justify-content: center;
  background:
    radial-gradient(circle at 50% 50%, rgba(188, 132, 58, 0.11), transparent 36%),
    rgba(0, 0, 0, 0.62);
  backdrop-filter: blur(3px);
}

.battle-settings-sheet {
  position: relative;
  width: min(620px, 88%);
  max-height: min(640px, 84%);
  overflow: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
  padding: 32px 38px 28px;
  border: 1px solid rgba(218, 173, 86, 0.58);
  background:
    linear-gradient(180deg, rgba(22, 20, 18, 0.96), rgba(10, 11, 14, 0.96)),
    radial-gradient(circle at 50% 0%, rgba(216, 172, 89, 0.18), transparent 52%);
  box-shadow:
    inset 0 0 0 1px rgba(255, 225, 156, 0.08),
    0 28px 90px rgba(0, 0, 0, 0.72);
}

.battle-settings-sheet::-webkit-scrollbar {
  display: none;
}

.battle-settings-sheet::before,
.battle-settings-sheet::after {
  content: '';
  position: absolute;
  left: 18px;
  right: 18px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(230, 187, 93, 0.7), transparent);
  pointer-events: none;
}

.battle-settings-sheet::before {
  top: 15px;
}

.battle-settings-sheet::after {
  bottom: 15px;
}

.settings-close {
  position: absolute;
  top: 12px;
  right: 14px;
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 0;
  background: transparent;
  color: rgba(232, 204, 145, 0.82);
  cursor: pointer;
}

.settings-heading {
  margin-bottom: 24px;
  text-align: center;
}

.settings-heading span {
  display: block;
  margin-bottom: 5px;
  color: rgba(232, 204, 145, 0.66);
  font-size: 12px;
  letter-spacing: 0.18em;
}

.settings-heading h3 {
  margin: 0;
  color: #ecd48c;
  font-family: 'Cinzel', 'Noto Serif SC', serif;
  font-size: 26px;
  font-weight: 800;
}

.settings-fields {
  display: grid;
  gap: 16px;
}

.setting-field {
  display: grid;
  gap: 8px;
}

.setting-field > span {
  color: rgba(236, 217, 163, 0.9);
  font-size: 14px;
  font-weight: 700;
}

.setting-field select,
.setting-field input {
  width: 100%;
  min-height: 42px;
  border: 1px solid rgba(218, 173, 86, 0.48);
  background:
    linear-gradient(180deg, rgba(18, 18, 20, 0.92), rgba(5, 6, 8, 0.92));
  color: #ead8a4;
  font-family: inherit;
  font-size: 14px;
  outline: none;
  box-shadow: inset 0 0 18px rgba(0, 0, 0, 0.45);
}

.setting-field select {
  padding: 0 14px;
}

.setting-field input {
  padding: 0;
  text-align: center;
}

.concurrency-control {
  display: grid;
  grid-template-columns: 42px minmax(76px, 1fr) 42px;
  gap: 8px;
}

.concurrency-control button,
.settings-footer button {
  border: 1px solid rgba(218, 173, 86, 0.58);
  background: rgba(12, 13, 16, 0.86);
  color: #e8cd84;
  cursor: pointer;
  transition:
    border-color 160ms ease,
    color 160ms ease,
    box-shadow 160ms ease,
    transform 160ms ease;
}

.concurrency-control button:hover,
.settings-footer button:hover {
  color: #fff0b8;
  border-color: rgba(250, 215, 129, 0.92);
  box-shadow: 0 0 18px rgba(229, 187, 94, 0.2);
}

.prompt-editor-stack {
  display: grid;
  gap: 10px;
  margin-top: 16px;
}

.prompt-editor {
  border: 1px solid rgba(218, 173, 86, 0.38);
  background: rgba(6, 7, 9, 0.42);
}

.prompt-editor summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  min-height: 42px;
  padding: 0 14px;
  color: rgba(236, 217, 163, 0.92);
  font-size: 14px;
  font-weight: 800;
  cursor: pointer;
  list-style: none;
}

.prompt-editor summary::-webkit-details-marker {
  display: none;
}

.prompt-editor summary i {
  transition: transform 180ms ease;
}

.prompt-editor[open] summary i {
  transform: rotate(180deg);
}

.prompt-editor textarea {
  width: calc(100% - 28px);
  margin: 0 14px 10px;
  min-height: 150px;
  resize: vertical;
  border: 1px solid rgba(218, 173, 86, 0.36);
  background: rgba(3, 4, 6, 0.78);
  color: #ead8a4;
  padding: 10px 12px;
  font-family: 'Noto Serif SC', serif;
  font-size: 12px;
  line-height: 1.65;
  outline: none;
  scrollbar-width: none;
}

.prompt-editor textarea::-webkit-scrollbar {
  display: none;
}

.prompt-reset-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin: 0 14px 14px;
  min-height: 32px;
  padding: 0 12px;
  border: 1px solid rgba(218, 173, 86, 0.44);
  background: rgba(14, 13, 12, 0.84);
  color: #dec37b;
  cursor: pointer;
}

.settings-note {
  margin: 18px 0 0;
  color: rgba(231, 215, 178, 0.74);
  font-size: 13px;
  line-height: 1.8;
}

.settings-footer {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 22px;
}

.settings-footer button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 38px;
  padding: 0 22px;
  font-weight: 800;
}

.settings-footer button:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}

.settings-reinit-btn {
  border-color: rgba(220, 120, 96, 0.52);
  color: #eab099;
}

.settings-reinit-btn:hover:not(:disabled) {
  border-color: rgba(237, 153, 124, 0.86);
  color: #ffd9c8;
  box-shadow: 0 0 18px rgba(220, 120, 96, 0.18);
}

.battle-log-inline {
  position: absolute;
  right: 26px;
  bottom: 16px;
  z-index: 9;
  width: min(340px, 25vw);
  height: 176px;
}

.battle-log-inline > img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: fill;
}

.battle-log-content {
  position: absolute;
  inset: 18px 22px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.battle-log-content h3,
.battle-log-sheet h3 {
  margin: 0 0 8px;
  text-align: center;
  color: #d8bf7f;
  font-family: 'Cinzel', 'Noto Serif SC', serif;
}

.battle-log-content ol,
.battle-log-sheet ol {
  list-style: none;
  margin: 0;
  padding: 0;
}

.battle-log-content ol {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.battle-log-content ol::-webkit-scrollbar,
.battle-log-sheet::-webkit-scrollbar {
  display: none;
}

.battle-log-content li,
.battle-log-sheet li {
  display: flex;
  gap: 8px;
  margin-bottom: 6px;
  color: rgba(238, 219, 175, 0.88);
  font-size: 12px;
  line-height: 1.45;
}

.battle-log-content li.damage,
.battle-log-sheet li.damage {
  color: #e58b7a;
}

.battle-log-content li.heal,
.battle-log-sheet li.heal {
  color: #8fcf9a;
}

.battle-log-modal {
  position: absolute;
  inset: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.58);
  backdrop-filter: blur(3px);
}

.battle-action-modal {
  position: absolute;
  inset: 0;
  z-index: 44;
  display: flex;
  align-items: center;
  justify-content: center;
  background:
    radial-gradient(circle at 50% 50%, rgba(188, 132, 58, 0.12), transparent 38%),
    rgba(0, 0, 0, 0.62);
  backdrop-filter: blur(3px);
}

.battle-init-dialog-overlay {
  position: absolute;
  inset: 0;
  z-index: 46;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background:
    radial-gradient(circle at 50% 48%, rgba(218, 173, 86, 0.16), transparent 36%),
    rgba(0, 0, 0, 0.42);
  backdrop-filter: blur(2px);
}

.battle-init-dialog {
  position: relative;
  width: min(560px, 88vw);
  max-height: min(620px, 86vh);
  overflow: auto;
  scrollbar-width: none;
  padding: 34px 40px 30px;
  border: 1px solid rgba(218, 173, 86, 0.64);
  background:
    linear-gradient(180deg, rgba(24, 21, 17, 0.96), rgba(8, 9, 12, 0.96)),
    radial-gradient(circle at 50% 0%, rgba(232, 196, 113, 0.18), transparent 52%);
  box-shadow:
    inset 0 0 0 1px rgba(255, 232, 167, 0.09),
    inset 0 0 34px rgba(218, 173, 86, 0.08),
    0 30px 88px rgba(0, 0, 0, 0.72);
  text-align: center;
}

.battle-init-dialog::-webkit-scrollbar {
  display: none;
}

.battle-init-dialog::before,
.battle-init-dialog::after {
  content: '';
  position: absolute;
  left: 26px;
  right: 26px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(238, 205, 126, 0.7), transparent);
}

.battle-init-dialog::before { top: 15px; }
.battle-init-dialog::after { bottom: 15px; }

.battle-init-sigil {
  display: block;
  width: 58px;
  height: 58px;
  margin: 0 auto 14px;
  border: 1px solid rgba(238, 205, 126, 0.62);
  border-radius: 50%;
  background:
    linear-gradient(45deg, transparent 46%, rgba(238, 205, 126, 0.86) 48%, rgba(238, 205, 126, 0.86) 52%, transparent 54%),
    linear-gradient(-45deg, transparent 46%, rgba(238, 205, 126, 0.48) 48%, rgba(238, 205, 126, 0.48) 52%, transparent 54%),
    radial-gradient(circle, rgba(238, 205, 126, 0.24), transparent 58%);
  box-shadow: 0 0 24px rgba(218, 173, 86, 0.34);
}

.battle-init-sigil.spinning {
  animation: processing-sigil-spin 1.2s linear infinite;
}

.battle-init-dialog header small {
  display: block;
  margin-bottom: 5px;
  color: rgba(232, 204, 145, 0.66);
  font-size: 12px;
}

.battle-init-dialog header h3 {
  margin: 0;
  color: #f0d58c;
  font-family: 'Cinzel', 'Noto Serif SC', serif;
  font-size: 28px;
  font-weight: 800;
}

.battle-init-dialog header p {
  margin: 10px auto 0;
  max-width: 420px;
  color: rgba(238, 219, 175, 0.86);
  font-size: 15px;
  line-height: 1.75;
}

.battle-init-summary {
  list-style: none;
  margin: 22px 0 0;
  padding: 14px 18px;
  display: grid;
  gap: 10px;
  border: 1px solid rgba(218, 173, 86, 0.32);
  background: rgba(4, 5, 7, 0.52);
  text-align: left;
}

.battle-init-summary li {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  color: rgba(238, 219, 175, 0.92);
  font-size: 14px;
  line-height: 1.5;
}

.battle-init-summary i {
  flex: 0 0 auto;
  color: #e7c56e;
  font-size: 9px;
  filter: drop-shadow(0 0 7px rgba(231, 197, 110, 0.55));
}

.battle-init-notes {
  margin-top: 14px;
  padding: 12px 14px;
  border: 1px solid rgba(133, 104, 59, 0.32);
  background: rgba(0, 0, 0, 0.24);
  text-align: left;
}

.battle-init-notes p {
  margin: 0 0 8px;
  color: rgba(238, 219, 175, 0.72);
  font-size: 13px;
  line-height: 1.65;
}

.battle-init-notes p:last-child {
  margin-bottom: 0;
}

.battle-init-confirm {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 126px;
  min-height: 38px;
  margin-top: 20px;
  padding: 0 18px;
  border: 1px solid rgba(218, 173, 86, 0.58);
  background: rgba(12, 13, 16, 0.86);
  color: #e8cd84;
  cursor: pointer;
}

.battle-init-confirm:hover {
  color: #fff0b8;
  border-color: rgba(250, 215, 129, 0.92);
  box-shadow: 0 0 18px rgba(229, 187, 94, 0.2);
}

.battle-init-dialog-overlay.error .battle-init-dialog {
  border-color: rgba(220, 120, 96, 0.72);
  box-shadow:
    inset 0 0 0 1px rgba(255, 194, 180, 0.08),
    0 30px 88px rgba(0, 0, 0, 0.72);
}

.battle-init-dialog-overlay.error .battle-init-sigil {
  border-color: rgba(220, 120, 96, 0.72);
  box-shadow: 0 0 24px rgba(220, 120, 96, 0.28);
}

.battle-init-dialog-enter-active,
.battle-init-dialog-leave-active {
  transition: opacity 180ms ease;
}

.battle-init-dialog-enter-active .battle-init-dialog,
.battle-init-dialog-leave-active .battle-init-dialog {
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease;
}

.battle-init-dialog-enter-from,
.battle-init-dialog-leave-to {
  opacity: 0;
}

.battle-init-dialog-enter-from .battle-init-dialog,
.battle-init-dialog-leave-to .battle-init-dialog {
  opacity: 0;
  transform: translateY(10px) scale(0.98);
}

.battle-action-sheet {
  position: relative;
  width: min(680px, 88%);
  padding: 34px 40px 30px;
  border: 1px solid rgba(218, 173, 86, 0.58);
  background:
    linear-gradient(180deg, rgba(22, 20, 18, 0.96), rgba(10, 11, 14, 0.96)),
    radial-gradient(circle at 50% 0%, rgba(216, 172, 89, 0.16), transparent 54%);
  box-shadow:
    inset 0 0 0 1px rgba(255, 225, 156, 0.08),
    0 28px 90px rgba(0, 0, 0, 0.72);
}

.action-compose-heading {
  margin-bottom: 18px;
  text-align: center;
}

.action-compose-heading span {
  display: block;
  margin-bottom: 5px;
  color: rgba(232, 204, 145, 0.66);
  font-size: 12px;
  letter-spacing: 0.18em;
}

.action-compose-heading h3 {
  margin: 0;
  color: #ecd48c;
  font-family: 'Cinzel', 'Noto Serif SC', serif;
  font-size: 26px;
  font-weight: 800;
}

.action-compose-list {
  list-style: none;
  margin: 0 0 16px;
  padding: 12px 16px;
  display: grid;
  gap: 8px;
  max-height: 160px;
  overflow-y: auto;
  border: 1px solid rgba(218, 173, 86, 0.35);
  background: rgba(5, 6, 8, 0.58);
  scrollbar-width: none;
}

.action-compose-list::-webkit-scrollbar {
  display: none;
}

.action-compose-list li {
  color: rgba(238, 219, 175, 0.92);
  font-size: 14px;
}

.action-compose-list li.empty-action,
.action-compose-list li.custom-cost-note {
  color: rgba(238, 219, 175, 0.68);
}

.action-compose-list li.custom-cost-note {
  color: #f0cf7f;
}

.action-compose-input {
  width: 100%;
  resize: vertical;
  min-height: 92px;
  border: 1px solid rgba(218, 173, 86, 0.46);
  background: rgba(4, 5, 7, 0.74);
  color: #ead8a4;
  padding: 12px 14px;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.7;
  outline: none;
}

.action-compose-input:focus {
  border-color: rgba(250, 215, 129, 0.82);
  box-shadow: 0 0 18px rgba(218, 173, 86, 0.18);
}

.action-compose-footer {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 18px;
}

.action-compose-footer button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 38px;
  min-width: 108px;
  padding: 0 18px;
  border: 1px solid rgba(218, 173, 86, 0.58);
  background: rgba(12, 13, 16, 0.86);
  color: #e8cd84;
  cursor: pointer;
}

.action-compose-footer button:hover:not(:disabled) {
  color: #fff0b8;
  border-color: rgba(250, 215, 129, 0.92);
  box-shadow: 0 0 18px rgba(229, 187, 94, 0.2);
}

.action-compose-footer button:disabled {
  opacity: 0.46;
  cursor: not-allowed;
}

.standee-unit::before {
  content: '';
  position: absolute;
  left: 50%;
  bottom: 8px;
  z-index: 0;
  width: 94%;
  min-height: 16px;
  height: 18%;
  max-height: 30px;
  pointer-events: none;
  opacity: 0;
  transform: translateX(-50%) scale(0.9) rotate(0deg);
  border-radius: 50%;
  transition: opacity 180ms cubic-bezier(0.22, 1, 0.36, 1), transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.combatant-card::after {
  content: '';
  position: absolute;
  inset: 8px;
  z-index: 0;
  pointer-events: none;
  opacity: 0;
  border-radius: 8px;
  transition: opacity 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.standee-unit.motion-waiting:not(.defeated)::before {
  opacity: 0.92;
  transform: translateX(-50%) scale(1);
  background:
    radial-gradient(ellipse at 50% 50%, transparent 0 42%, rgba(255, 232, 158, 0.86) 44% 47%, transparent 49% 56%, rgba(246, 212, 122, 0.36) 58% 61%, transparent 63%),
    repeating-conic-gradient(from 12deg, transparent 0deg 16deg, rgba(255, 232, 158, 0.42) 17deg 19deg, transparent 20deg 45deg);
  box-shadow: 0 0 16px rgba(246, 212, 122, 0.28), inset 0 0 14px rgba(246, 212, 122, 0.14);
  animation: battle-waiting-aura 1.28s cubic-bezier(0.22, 1, 0.36, 1) infinite alternate;
}

.standee-unit.motion-waiting:not(.defeated) .standee-base {
  animation: battle-waiting-base 1.28s cubic-bezier(0.22, 1, 0.36, 1) infinite alternate;
}

.combatant-card.motion-waiting {
  box-shadow: 0 0 0 1px rgba(246, 212, 122, 0.26), 0 0 18px rgba(246, 212, 122, 0.18);
}

.combatant-card.motion-waiting::after {
  opacity: 0.72;
  background: linear-gradient(110deg, transparent 18%, rgba(246, 212, 122, 0.16), transparent 82%);
  animation: battle-card-waiting 1.28s cubic-bezier(0.22, 1, 0.36, 1) infinite alternate;
}

.standee-unit.motion-actioned:not(.defeated) {
  animation: battle-action-lunge 620ms cubic-bezier(0.16, 1, 0.3, 1);
}

.standee-unit.motion-actioned:not(.defeated)::before,
.combatant-card.motion-actioned::after {
  opacity: 1;
  background:
    radial-gradient(ellipse at 50% 50%, transparent 0 36%, rgba(255, 226, 142, 0.82) 38% 42%, transparent 44% 56%, rgba(255, 226, 142, 0.34) 58% 61%, transparent 63%),
    repeating-conic-gradient(from 0deg, transparent 0deg 12deg, rgba(255, 226, 142, 0.42) 13deg 16deg, transparent 17deg 45deg);
  box-shadow: 0 0 28px rgba(255, 219, 128, 0.32);
  animation: battle-action-flare 620ms cubic-bezier(0.16, 1, 0.3, 1);
}

.standee-unit.motion-hit:not(.defeated),
.combatant-card.motion-hit {
  animation: battle-hit-shake 520ms cubic-bezier(0.22, 1, 0.36, 1);
}

.standee-unit.motion-hit:not(.defeated)::before,
.combatant-card.motion-hit::after {
  opacity: 1;
  background:
    radial-gradient(ellipse at 50% 50%, transparent 0 38%, rgba(255, 82, 66, 0.76) 40% 44%, transparent 46% 58%, rgba(255, 92, 76, 0.28) 60% 63%, transparent 65%),
    repeating-conic-gradient(from -10deg, transparent 0deg 18deg, rgba(255, 82, 66, 0.4) 19deg 22deg, transparent 23deg 60deg);
  box-shadow: 0 0 24px rgba(220, 72, 58, 0.52);
  animation: battle-hit-slash 520ms cubic-bezier(0.22, 1, 0.36, 1);
}

.standee-unit.motion-heal:not(.defeated)::before,
.combatant-card.motion-heal::after {
  opacity: 1;
  background:
    radial-gradient(ellipse at 50% 50%, transparent 0 36%, rgba(128, 232, 155, 0.74) 38% 42%, transparent 44% 56%, rgba(128, 232, 155, 0.3) 58% 61%, transparent 63%),
    repeating-conic-gradient(from 8deg, transparent 0deg 14deg, rgba(128, 232, 155, 0.36) 15deg 18deg, transparent 19deg 45deg);
  box-shadow: 0 0 30px rgba(126, 229, 155, 0.42);
  animation: battle-heal-rise 700ms cubic-bezier(0.16, 1, 0.3, 1);
}

.standee-unit.motion-heal:not(.defeated) .standee-img,
.combatant-card.motion-heal {
  animation: battle-heal-pulse 700ms cubic-bezier(0.16, 1, 0.3, 1);
}

.standee-unit.motion-mana-spend:not(.defeated)::before,
.combatant-card.motion-mana-spend::after {
  opacity: 1;
  background:
    radial-gradient(ellipse at 50% 50%, transparent 0 38%, rgba(66, 144, 255, 0.7) 40% 44%, transparent 46% 58%, rgba(66, 144, 255, 0.28) 60% 63%, transparent 65%),
    repeating-conic-gradient(from 18deg, transparent 0deg 16deg, rgba(66, 144, 255, 0.34) 17deg 20deg, transparent 21deg 50deg);
  box-shadow: 0 0 30px rgba(79, 150, 255, 0.36);
  animation: battle-mana-drain 600ms cubic-bezier(0.22, 1, 0.36, 1);
}

.standee-unit.motion-mana-spend:not(.defeated) .standee-img,
.combatant-card.motion-mana-spend {
  animation: battle-mana-dim 600ms cubic-bezier(0.22, 1, 0.36, 1);
}

.standee-unit.motion-mana-gain:not(.defeated)::before,
.combatant-card.motion-mana-gain::after {
  opacity: 1;
  background:
    radial-gradient(ellipse at 50% 50%, transparent 0 38%, rgba(116, 187, 255, 0.76) 40% 44%, transparent 46% 58%, rgba(116, 187, 255, 0.32) 60% 63%, transparent 65%),
    repeating-conic-gradient(from 18deg, transparent 0deg 14deg, rgba(116, 187, 255, 0.38) 15deg 18deg, transparent 19deg 48deg);
  box-shadow: 0 0 32px rgba(116, 187, 255, 0.42);
  animation: battle-mana-rise 700ms cubic-bezier(0.16, 1, 0.3, 1);
}

.standee-unit.motion-mana-gain:not(.defeated) .standee-img,
.combatant-card.motion-mana-gain {
  animation: battle-mana-brighten 700ms cubic-bezier(0.16, 1, 0.3, 1);
}

.standee-unit.motion-deny .standee-base,
.combatant-card.motion-deny {
  animation: battle-deny-pulse 360ms cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes battle-waiting-aura {
  from { opacity: 0.48; filter: brightness(0.92); transform: translateX(-50%) scale(0.96) rotate(-2deg); }
  to { opacity: 0.94; filter: brightness(1.14); transform: translateX(-50%) scale(1.04) rotate(2deg); }
}

@keyframes battle-waiting-base {
  from {
    border-color: rgba(218, 173, 86, 0.48);
    box-shadow: 0 0 8px rgba(218, 173, 86, 0.2);
  }
  to {
    border-color: rgba(255, 232, 164, 0.96);
    box-shadow: 0 0 22px rgba(255, 220, 127, 0.54), inset 0 0 16px rgba(255, 220, 127, 0.18);
  }
}

@keyframes battle-card-waiting {
  from { opacity: 0.22; }
  to { opacity: 0.72; }
}

@keyframes battle-action-lunge {
  0%, 100% { transform: translateX(0) translateY(0); }
  26% { transform: translateX(var(--battle-lunge-x, 12px)) translateY(-10px) scale(1.04); }
  62% { transform: translateX(calc(var(--battle-lunge-x, 12px) * -0.24)) translateY(1px) scale(0.99); }
}

@keyframes battle-action-flare {
  0% { opacity: 0; transform: translateX(-50%) scale(0.82); filter: brightness(0.9); }
  34% { opacity: 1; transform: translateX(-50%) scale(1.06); filter: brightness(1.22); }
  100% { opacity: 0; transform: translateX(-50%) scale(1.18); filter: brightness(1); }
}

@keyframes battle-hit-shake {
  0%, 100% { transform: translateX(0) translateY(0); filter: inherit; }
  18% { transform: translateX(-9px) translateY(-2px); filter: brightness(1.42) sepia(0.32) drop-shadow(0 0 16px rgba(220, 72, 58, 0.72)); }
  42% { transform: translateX(7px) translateY(1px); }
  68% { transform: translateX(-3px); }
}

@keyframes battle-hit-slash {
  0% { opacity: 0; transform: translateX(-50%) scale(0.82); }
  28% { opacity: 1; transform: translateX(-50%) scale(1.04); }
  100% { opacity: 0; transform: translateX(-50%) scale(1.16); }
}

@keyframes battle-heal-pulse {
  0%, 100% { filter: inherit; }
  35% { filter: brightness(1.35) drop-shadow(0 0 18px rgba(126, 229, 155, 0.72)); }
  70% { filter: brightness(1.1) drop-shadow(0 0 12px rgba(126, 229, 155, 0.42)); }
}

@keyframes battle-heal-rise {
  0% { opacity: 0; transform: translateX(-50%) scale(0.82); }
  35% { opacity: 1; transform: translateX(-50%) scale(1.04); }
  100% { opacity: 0; transform: translateX(-50%) scale(1.16); }
}

@keyframes battle-mana-drain {
  0% { opacity: 0; transform: translateX(-50%) scale(1.08); }
  38% { opacity: 1; transform: translateX(-50%) scale(0.96); }
  100% { opacity: 0; transform: translateX(-50%) scale(0.78); }
}

@keyframes battle-mana-dim {
  0%, 100% { filter: inherit; }
  42% { filter: brightness(0.72) saturate(0.78) drop-shadow(0 0 18px rgba(74, 142, 255, 0.58)); }
}

@keyframes battle-mana-rise {
  0% { opacity: 0; transform: translateX(-50%) scale(0.78); }
  42% { opacity: 1; transform: translateX(-50%) scale(1.04); }
  100% { opacity: 0; transform: translateX(-50%) scale(1.16); }
}

@keyframes battle-mana-brighten {
  0%, 100% { filter: inherit; }
  38% { filter: brightness(1.22) saturate(1.18) drop-shadow(0 0 18px rgba(116, 187, 255, 0.66)); }
}

@keyframes battle-deny-pulse {
  0%, 100% { box-shadow: inherit; }
  45% { box-shadow: 0 0 22px rgba(220, 72, 58, 0.62); }
}

.combatant-card.motion-actioned::after,
.combatant-card.motion-hit::after,
.combatant-card.motion-heal::after,
.combatant-card.motion-mana-spend::after,
.combatant-card.motion-mana-gain::after {
  transform: none;
  background: linear-gradient(110deg, transparent 18%, rgba(246, 212, 122, 0.16), transparent 82%);
  animation: battle-card-flash 560ms cubic-bezier(0.22, 1, 0.36, 1);
}

.combatant-card.motion-hit::after {
  background: linear-gradient(110deg, transparent 18%, rgba(255, 92, 76, 0.16), transparent 82%);
}

.combatant-card.motion-heal::after {
  background: linear-gradient(110deg, transparent 18%, rgba(128, 232, 155, 0.14), transparent 82%);
}

.combatant-card.motion-mana-spend::after,
.combatant-card.motion-mana-gain::after {
  background: linear-gradient(110deg, transparent 18%, rgba(116, 187, 255, 0.15), transparent 82%);
}

@keyframes battle-card-flash {
  0% { opacity: 0; filter: brightness(0.9); }
  34% { opacity: 1; filter: brightness(1.24); }
  100% { opacity: 0; filter: brightness(1); }
}

.battle-log-sheet {
  position: relative;
  width: min(720px, 86%);
  max-height: min(620px, 82%);
  overflow: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
  padding: 34px 42px;
  border: 1px solid rgba(218, 173, 86, 0.55);
  background: rgba(12, 13, 17, 0.94);
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.65);
}

.log-close {
  position: absolute;
  top: 10px;
  right: 12px;
  border: 0;
  background: transparent;
  color: #d8bf7f;
  cursor: pointer;
}

@media (max-width: 1200px) {
  .battle-system {
    min-height: 560px;
  }

  .party-panel {
    width: 280px;
  }

  .battle-stage {
    inset: 132px 230px 174px;
  }

  .battle-log-inline {
    display: none;
  }

  .battle-actions {
    right: 20px;
    bottom: 26px;
    flex-direction: column;
  }

  .battle-settings-trigger {
    right: 20px;
    bottom: 152px;
  }
}

@media (max-width: 900px) {
  .battle-system {
    min-height: 100%;
  }

  .battle-top {
    width: 78vw;
  }

  .phase-track {
    transform: translateY(-8px);
    gap: 12px;
    font-size: 11px;
  }

  .party-panel {
    top: 86px;
    width: calc(50% - 12px);
  }

  .party-allies { left: 8px; }
  .party-enemies { right: 8px; }

  .combatant-card {
    min-height: 78px;
    grid-template-columns: 46px 1fr;
    padding: 13px 12px;
    gap: 8px;
  }

  .combatant-card.enemy {
    grid-template-columns: 1fr 46px;
  }

  .combatant-avatar {
    width: 42px;
    height: 42px;
  }

  .battle-stage {
    inset: 240px 10px 190px;
  }

  .skill-deck {
    left: 8px;
    right: 8px;
    bottom: 76px;
    max-width: none;
    overflow-x: auto;
    padding-bottom: 2px;
  }

  .skill-scroll-left {
    left: 4px;
    bottom: 112px;
  }

  .skill-scroll-right {
    left: auto;
    right: 4px;
    bottom: 112px;
  }

  .submit-action {
    width: 148px;
    bottom: -18px;
  }

  .action-panel {
    right: 8px;
    bottom: 18px;
    width: 150px;
  }

  .battle-actions {
    left: 8px;
    right: auto;
    bottom: 18px;
    flex-direction: row;
  }

  .battle-actions button {
    min-height: 32px;
    padding: 0 9px;
    font-size: 12px;
  }
}

/* Locked 1920x1080 battle layout.
   All measurements below use the battle canvas as the coordinate system:
   1cqw = 19.2 design px, 1cqh = 10.8 design px. */
.battle-system {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 0;
  padding: 0;
  border: 0;
  background: #050609;
  box-shadow: none;
}

.battle-canvas {
  position: relative;
  width: min(100%, calc(100vh * 16 / 9));
  height: min(100%, calc(100vw * 9 / 16));
  overflow: hidden;
  color: #ead8a4;
  background:
    linear-gradient(180deg, rgba(8, 9, 12, 0.18), rgba(8, 9, 12, 0.74)),
    url('/ui/battle-dark-sanctuary/sanctuary-background.png') center / cover no-repeat;
  border: 1px solid rgba(191, 148, 76, 0.3);
  box-shadow: inset 0 0 80px rgba(0, 0, 0, 0.72);
  container-type: size;
  isolation: isolate;
}

.battle-canvas::before {
  content: '';
  position: absolute;
  inset: 1.45cqh 1.35cqw;
  z-index: 8;
  pointer-events: none;
  border: 1px solid rgba(218, 173, 86, 0.5);
  box-shadow:
    inset 0 0 0 1px rgba(246, 217, 135, 0.08),
    0 0 18px rgba(218, 173, 86, 0.12);
}

.battle-hud-border {
  display: none;
}

.battle-top {
  top: -0.4cqh;
  left: 50%;
  width: 22.4cqw;
  height: 13.2cqh;
  transform: translateX(-50%);
}

.round-banner-text {
  inset: auto;
  top: 2.2cqh;
  left: 50%;
  width: 6.6cqw;
  height: 3.6cqh;
  transform: translateX(-50%);
  gap: 0.34cqw;
  border-bottom: 1px solid rgba(218, 173, 86, 0.46);
}

.round-banner-text strong {
  font-size: 2.7cqw;
}

.round-label {
  padding: 0;
  font-size: 0.72cqw;
}

.phase-track {
  position: absolute;
  top: 9.5cqh;
  left: -3.9cqw;
  width: 30.2cqw;
  gap: 2.35cqw;
  transform: none;
  font-size: 0.72cqw;
}

.phase-node i {
  width: 0.63cqw;
  height: 0.63cqw;
}

.party-panel {
  top: 5.2cqh;
  width: 18.9cqw;
}

.party-allies {
  left: 3.05cqw;
}

.party-enemies {
  right: 3.05cqw;
}

.party-title {
  margin: 0 0 1.0cqh 0.4cqw;
  font-size: 1.04cqw;
  line-height: 1.1;
}

.party-title.enemy {
  margin-right: 0.4cqw;
}

.combatant-list {
  max-height: 44.5cqh;
  padding: 0.2cqh 0.42cqw 1.0cqh 0.1cqw;
}

.combatant-card {
  width: 18.7cqw;
  height: 11.9cqh;
  min-height: 0;
  margin-bottom: 2.5cqh;
  padding: 0;
  display: block;
  background: transparent;
}

.combatant-avatar {
  display: block;
  position: absolute;
  left: 1.42cqw;
  top: 2.35cqh;
  width: 4.15cqw;
  height: 7.36cqh;
}

.combatant-card.enemy .combatant-avatar {
  display: block;
  left: auto;
  right: 1.42cqw;
}

.combatant-info {
  position: absolute;
  top: 2.85cqh;
  left: 6.28cqw;
  right: 0.78cqw;
}

.combatant-card.enemy .combatant-info {
  left: 0.78cqw;
  right: 6.28cqw;
}

.combatant-name-row {
  margin-bottom: 0.64cqh;
  gap: 0.52cqw;
  font-size: 0.82cqw;
  line-height: 1.1;
}

.combatant-level {
  font-size: 0.62cqw;
}

.stat-line {
  height: 1.42cqh;
  margin-bottom: 0.54cqh;
}

.stat-line b {
  font-size: 0.62cqw;
  line-height: 1.25cqh;
}

.status-slots {
  gap: 0.36cqw;
  margin-top: 0.74cqh;
}

.status-slots span {
  width: 1.14cqw;
  height: 2.0cqh;
  font-size: 0.52cqw;
}

.battle-stage {
  inset: 15.0cqh 21.6cqw 18.2cqh;
}

.arena-ring {
  width: 33.4cqw;
}

.standee-row {
  bottom: 7%;
  gap: 2.0cqw;
}

.standee-unit {
  width: 7.4cqw;
  height: 31.0cqh;
}

.standee-img {
  bottom: 2.0cqh;
  height: calc(100% - 3cqh);
}

.standee-base {
  height: 2.4cqh;
}

.standee-name {
  bottom: -2.55cqh;
  min-width: 4.2cqw;
  font-size: 0.68cqw;
}

.skill-deck {
  left: 3.0cqw;
  bottom: 3.75cqh;
  width: 31.75cqw;
  max-width: 31.75cqw;
  gap: 0.52cqw;
  padding-top: 1.35cqh;
  padding-bottom: 0.35cqh;
  margin-top: -1.35cqh;
}

.skill-scroll-arrow {
  bottom: 8.3cqh;
  width: 2.7cqw;
  height: 6.85cqh;
}

.skill-scroll-left {
  left: 0.75cqw;
}

.skill-scroll-right {
  left: 35.45cqw;
}

.skill-scroll-arrow i {
  width: 1.25cqw;
  height: 2.22cqh;
  border-top-width: 0.26cqw;
  border-right-width: 0.26cqw;
}

.skill-scroll-arrow i:first-child {
  margin-left: -0.82cqw;
}

.skill-scroll-arrow i:last-child {
  margin-left: 0.42cqw;
}

.deck-title {
  top: -2.65cqh;
  font-size: 1.02cqw;
}

.skill-card {
  width: 4.75cqw;
  height: 12.8cqh;
}

.skill-hotkey {
  top: 0.55cqh;
  left: 0.64cqw;
  font-size: 0.86cqw;
}

.skill-icon-slot {
  inset: 2.95cqh 0.78cqw 5.2cqh;
}

.skill-icon-slot i {
  font-size: 1.65cqw;
}

.skill-name {
  left: 0.42cqw;
  right: 0.42cqw;
  bottom: 2.28cqh;
  font-size: 0.64cqw;
}

.skill-cost {
  left: 0.62cqw;
  right: 0.62cqw;
  bottom: 0.88cqh;
  gap: 0.22cqw;
}

.skill-cost i,
.action-diamonds i {
  width: 0.52cqw;
  height: 0.92cqh;
}

.submit-action {
  bottom: -2.4cqh;
  width: 13.0cqw;
}

.submit-action span {
  font-size: 1.72cqw;
}

.action-history-btn {
  bottom: 3.1cqh;
  width: 2.5cqw;
  height: 4.45cqh;
  font-size: 0.86cqw;
}

.action-history-undo {
  left: 42.3cqw;
}

.action-history-redo {
  left: 55.2cqw;
}

.queued-action-panel {
  left: 39.85cqw;
  bottom: 17.1cqh;
  width: 14.6cqw;
  max-height: 11.85cqh;
  padding: 1.1cqh 0.78cqw;
}

.queued-action-panel h3 {
  margin-bottom: 0.7cqh;
  font-size: 0.68cqw;
}

.queued-action-panel li {
  gap: 0.42cqw;
  font-size: 0.62cqw;
}

.action-panel {
  display: block;
  right: 22.4cqw;
  bottom: 5.7cqh;
  width: 10.7cqw;
  min-height: 5.2cqh;
  padding: 0;
  border: 0;
  background: transparent;
  box-shadow: none;
}

.action-panel-content {
  position: static;
  inset: auto;
  gap: 0.5cqh;
  font-size: 0.64cqw;
  color: #f0d791;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.95);
}

.action-diamonds {
  gap: 0.38cqw;
}

.battle-actions {
  right: 2.65cqw;
  bottom: 21.0cqh;
  gap: 0.45cqw;
}

.battle-actions button {
  min-height: 3.15cqh;
  padding: 0 0.72cqw;
  gap: 0.34cqw;
  font-size: 0.68cqw;
}

.battle-settings-trigger {
  right: 1.62cqw;
  bottom: 1.35cqh;
  width: 2.35cqw;
  height: 4.18cqh;
  font-size: 0.88cqw;
}

@media (prefers-reduced-motion: reduce) {
  .submit-action,
  .submit-action img,
  .submit-action span,
  .standee-unit,
  .combatant-card,
  .action-history-btn {
    transition-duration: 0.01ms;
  }

  .submit-action::before,
  .submit-action::after,
  .standee-unit::before,
  .standee-unit .standee-img,
  .standee-unit .standee-base,
  .standee-floater,
  .combatant-card::after,
  .standee-unit.motion-waiting,
  .standee-unit.motion-hit,
  .standee-unit.motion-heal,
  .standee-unit.motion-actioned,
  .standee-unit.motion-mana-spend,
  .standee-unit.motion-mana-gain,
  .standee-unit.motion-deny,
  .combatant-card.motion-waiting,
  .combatant-card.motion-hit,
  .combatant-card.motion-heal,
  .combatant-card.motion-actioned,
  .combatant-card.motion-mana-spend,
  .combatant-card.motion-mana-gain,
  .combatant-card.motion-deny {
    animation: none !important;
  }

  .submit-action:not(:disabled):hover,
  .submit-action:not(:disabled):focus-visible,
  .submit-action:not(:disabled):active {
    transform: translateX(-50%);
  }

  .standee-floater {
    opacity: 1;
    transform: translate(-50%, -28px) scale(1);
  }

  .submit-action:not(:disabled):hover::before,
  .submit-action:not(:disabled):focus-visible::before {
    opacity: 0.36;
    transform: translate(-50%, -50%) scale(1);
  }

  .submit-action:not(:disabled):hover img,
  .submit-action:not(:disabled):focus-visible img {
    transform: none;
  }
}

.battle-log-inline {
  right: 2.65cqw;
  bottom: 2.95cqh;
  width: 17.55cqw;
  height: 16.6cqh;
}

.battle-log-content {
  inset: 1.75cqh 1.22cqw 1.75cqh 2.65cqw;
}

.battle-log-content h3,
.battle-log-sheet h3 {
  margin-bottom: 0.7cqh;
  font-size: 1.05cqw;
}

.battle-log-content li,
.battle-log-sheet li {
  gap: 0.42cqw;
  margin-bottom: 0.45cqh;
  font-size: 0.62cqw;
  line-height: 1.32;
}

.battle-log-sheet {
  width: 37.5cqw;
  max-height: 57.4cqh;
  padding: 3.15cqh 2.18cqw;
}

.battle-action-sheet {
  width: 35.4cqw;
  padding: 3.15cqh 2.08cqw 2.78cqh;
}

.action-compose-heading {
  margin-bottom: 1.65cqh;
}

.action-compose-heading span {
  font-size: 0.62cqw;
}

.action-compose-heading h3 {
  font-size: 1.36cqw;
}

.action-compose-list {
  margin-bottom: 1.48cqh;
  padding: 1.1cqh 0.84cqw;
  max-height: 14.8cqh;
}

.action-compose-list li,
.action-compose-input {
  font-size: 0.73cqw;
}

.action-compose-input {
  min-height: 8.5cqh;
  padding: 1.1cqh 0.72cqw;
}

.action-compose-footer {
  gap: 0.62cqw;
  margin-top: 1.65cqh;
}

.action-compose-footer button {
  min-height: 3.52cqh;
  min-width: 5.6cqw;
  padding: 0 0.94cqw;
}

.battle-settings-sheet {
  width: 32.3cqw;
  max-height: 59.2cqh;
  padding: 2.96cqh 1.98cqw 2.6cqh;
}

.settings-heading {
  margin-bottom: 2.2cqh;
}

.settings-heading span {
  font-size: 0.62cqw;
}

.settings-heading h3 {
  font-size: 1.36cqw;
}

.settings-fields {
  gap: 1.48cqh;
}

.setting-field > span,
.setting-field select,
.setting-field input {
  font-size: 0.73cqw;
}

.setting-field select,
.setting-field input {
  min-height: 3.9cqh;
}

.concurrency-control {
  grid-template-columns: 2.18cqw minmax(4.3cqw, 1fr) 2.18cqw;
  gap: 0.42cqw;
}

.settings-note {
  margin-top: 1.65cqh;
  font-size: 0.68cqw;
}

.settings-footer {
  margin-top: 2.05cqh;
}

.settings-footer button {
  min-height: 3.52cqh;
  padding: 0 1.15cqw;
  gap: 0.42cqw;
  font-size: 0.72cqw;
}

@media (max-width: 720px), (orientation: portrait) {
  .battle-system {
    display: block;
    min-height: 0;
    height: 100%;
    overflow: hidden;
    background: #050609;
  }

  .battle-canvas {
    width: 100%;
    height: 100%;
    min-height: 0;
    border-left: 0;
    border-right: 0;
    background:
      linear-gradient(180deg, rgba(8, 9, 12, 0.08), rgba(8, 9, 12, 0.42) 48%, rgba(8, 9, 12, 0.82)),
      url('/ui/battle-dark-sanctuary/sanctuary-background.png') center / cover no-repeat;
  }

  .battle-canvas::before {
    inset: 8px;
    border-color: rgba(218, 173, 86, 0.34);
    box-shadow:
      inset 0 0 0 1px rgba(246, 217, 135, 0.05),
      0 0 12px rgba(218, 173, 86, 0.08);
  }

  .battle-top {
    top: 4px;
    width: min(92vw, 420px);
    height: 56px;
  }

  .round-banner-text {
    top: 4px;
    width: auto;
    height: auto;
    padding: 2px 18px 7px;
    gap: 7px;
  }

  .round-banner-text strong {
    font-size: 26px;
  }

  .round-label {
    font-size: 12px;
  }

  .phase-track {
    top: 40px;
    left: 50%;
    width: calc(100vw - 28px);
    transform: translateX(-50%);
    justify-content: center;
    gap: 12px;
    font-size: 11px;
    white-space: nowrap;
  }

  .phase-node i {
    width: 8px;
    height: 8px;
  }

  .party-panel {
    top: 68px;
    width: calc(50% - 12px);
  }

  .party-allies {
    left: 8px;
  }

  .party-enemies {
    right: 8px;
  }

  .party-title {
    margin: 0 0 6px 4px;
    font-size: 14px;
  }

  .party-title.enemy {
    margin-right: 4px;
  }

  .combatant-list {
    max-height: min(25vh, 190px);
    padding: 0 2px 8px;
    overscroll-behavior: contain;
  }

  .combatant-card {
    width: 100%;
    height: 58px;
    min-height: 58px;
    margin-bottom: 7px;
    display: grid;
    grid-template-columns: 36px minmax(0, 1fr);
    gap: 7px;
    padding: 8px;
    border: 1px solid rgba(218, 173, 86, 0.2);
    background:
      linear-gradient(135deg, rgba(17, 16, 16, 0.72), rgba(4, 5, 7, 0.46)),
      radial-gradient(circle at 20% 20%, rgba(218, 173, 86, 0.1), transparent 58%);
  }

  .combatant-card.enemy {
    grid-template-columns: minmax(0, 1fr) 36px;
  }

  .combatant-card::before {
    width: 46px;
    height: 46px;
    left: 4px;
  }

  .combatant-card.enemy::before {
    right: 4px;
  }

  .combatant-avatar,
  .combatant-card.enemy .combatant-avatar {
    position: relative;
    left: auto;
    right: auto;
    top: auto;
    width: 36px;
    height: 36px;
    align-self: center;
  }

  .combatant-info,
  .combatant-card.enemy .combatant-info {
    position: relative;
    top: auto;
    left: auto;
    right: auto;
    min-width: 0;
  }

  .combatant-name-row {
    margin-bottom: 4px;
    gap: 5px;
    font-size: 12px;
    line-height: 1;
  }

  .combatant-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .combatant-level {
    flex: 0 0 auto;
    font-size: 10px;
  }

  .stat-line {
    height: 8px;
    margin-bottom: 4px;
  }

  .stat-line b {
    display: none;
  }

  .status-slots {
    gap: 3px;
    margin-top: 0;
  }

  .status-slots span {
    width: 12px;
    height: 12px;
    font-size: 7px;
  }

  .battle-stage {
    inset: min(250px, 34vh) 10px 238px;
  }

  .arena-ring {
    bottom: 10%;
    width: min(78vw, 340px);
  }

  .standee-row {
    bottom: 12%;
    gap: 8px;
  }

  .standee-row.allies {
    left: 0;
    width: 48%;
  }

  .standee-row.enemies {
    right: 0;
    width: 48%;
  }

  .standee-unit {
    width: clamp(42px, 14vw, 72px);
    height: clamp(118px, 28vh, 210px);
  }

  .standee-img {
    bottom: 15px;
    height: calc(100% - 24px);
  }

  .standee-base {
    height: 14px;
  }

  .standee-name {
    bottom: -19px;
    min-width: 54px;
    max-width: 72px;
    font-size: 11px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .standee-floaters {
    top: 18px;
  }

  .standee-floater {
    min-width: 42px;
    padding: 2px 7px 3px;
    font-size: 22px;
  }

  .battle-processing-stack,
  .battle-speech-stack {
    top: 42%;
    width: calc(100vw - 28px);
  }

  .battle-processing-status {
    min-width: 0;
    width: 100%;
    max-width: none;
    padding: 12px 14px;
  }

  .battle-processing-status small {
    white-space: normal;
  }

  .battle-speech-bubble {
    padding: 13px 15px 15px;
  }

  .skill-deck {
    left: 10px;
    right: 10px;
    bottom: 92px;
    width: auto;
    max-width: none;
    gap: 8px;
    padding-top: 14px;
    padding-bottom: 3px;
    margin-top: -14px;
  }

  .deck-title {
    top: -18px;
    font-size: 13px;
  }

  .skill-card {
    width: 64px;
    height: 96px;
  }

  .skill-hotkey {
    top: 4px;
    left: 7px;
    font-size: 11px;
  }

  .skill-icon-slot {
    inset: 17px 9px 42px;
  }

  .skill-icon-slot i {
    font-size: 22px;
  }

  .skill-name {
    left: 6px;
    right: 6px;
    bottom: 22px;
    font-size: 11px;
  }

  .skill-cost {
    left: 8px;
    right: 8px;
    bottom: 9px;
    gap: 3px;
  }

  .skill-cost i,
  .action-diamonds i {
    width: 7px;
    height: 7px;
  }

  .skill-scroll-arrow {
    bottom: 122px;
    width: 42px;
    height: 58px;
  }

  .skill-scroll-left {
    left: 2px;
  }

  .skill-scroll-right {
    left: auto;
    right: 2px;
  }

  .skill-scroll-arrow i {
    width: 18px;
    height: 18px;
    border-top-width: 4px;
    border-right-width: 4px;
  }

  .submit-action {
    bottom: -14px;
    width: 122px;
  }

  .submit-action span {
    font-size: 18px;
  }

  .action-history-btn {
    bottom: 64px;
    width: 38px;
    height: 38px;
    font-size: 13px;
    background:
      radial-gradient(circle, rgba(218, 173, 86, 0.16), rgba(8, 9, 12, 0.9) 66%);
  }

  .action-history-undo {
    left: calc(50% - 104px);
  }

  .action-history-redo {
    left: calc(50% + 66px);
  }

  .action-panel {
    right: 8px;
    bottom: 14px;
    width: 78px;
    min-height: 46px;
  }

  .action-panel-content {
    gap: 3px;
    font-size: 10px;
    justify-items: center;
  }

  .action-panel-content > span {
    display: none;
  }

  .action-diamonds {
    display: grid;
    grid-template-columns: repeat(3, 7px);
    justify-content: center;
    gap: 5px 6px;
  }

  .queued-action-panel {
    left: 12px;
    right: 12px;
    bottom: 202px;
    width: auto;
    max-height: 74px;
    padding: 9px 11px;
  }

  .queued-action-panel h3 {
    margin-bottom: 5px;
    font-size: 12px;
  }

  .queued-action-panel li {
    font-size: 11px;
  }

  .battle-actions {
    left: 8px;
    right: auto;
    bottom: 16px;
    gap: 4px;
  }

  .battle-actions button {
    width: 38px;
    min-width: 38px;
    min-height: 42px;
    padding: 0;
    font-size: 0;
    justify-content: center;
    gap: 0;
    line-height: 1;
  }

  .battle-actions button i {
    display: block;
    width: 1em;
    height: 1em;
    font-size: 14px;
    line-height: 1;
    margin: 0;
  }

  .battle-settings-trigger {
    right: 10px;
    bottom: 66px;
    width: 44px;
    height: 44px;
    font-size: 15px;
  }

  .battle-log-inline {
    display: none;
  }

  .battle-log-modal,
  .battle-action-modal,
  .battle-settings-modal,
  .battle-init-dialog-overlay {
    position: absolute;
    inset: 0;
    align-items: flex-end;
    padding: 14px 12px calc(14px + env(safe-area-inset-bottom, 0px));
  }

  .battle-init-dialog-overlay {
    align-items: center;
  }

  .battle-log-sheet,
  .battle-action-sheet,
  .battle-settings-sheet,
  .battle-init-dialog {
    width: 100%;
    max-width: none;
    max-height: calc(100% - 24px);
    padding: 26px 18px 22px;
    overflow: auto;
  }

  .battle-init-dialog {
    padding: 28px 18px 24px;
  }

  .battle-init-sigil {
    width: 46px;
    height: 46px;
    margin-bottom: 10px;
  }

  .battle-init-dialog header h3,
  .settings-heading h3,
  .action-compose-heading h3 {
    font-size: 22px;
  }

  .battle-init-dialog header p {
    font-size: 14px;
    line-height: 1.65;
  }

  .battle-init-summary {
    margin-top: 18px;
    padding: 12px 14px;
  }

  .battle-init-summary li,
  .action-compose-list li,
  .action-compose-input,
  .setting-field > span,
  .setting-field select,
  .setting-field input {
    font-size: 14px;
  }

  .settings-fields {
    gap: 14px;
  }

  .setting-field select,
  .setting-field input,
  .concurrency-control button,
  .settings-footer button,
  .action-compose-footer button,
  .battle-init-confirm,
  .log-close,
  .settings-close {
    min-height: 44px;
  }

  .concurrency-control {
    grid-template-columns: 44px minmax(78px, 1fr) 44px;
    gap: 8px;
  }

  .settings-footer,
  .action-compose-footer {
    flex-wrap: wrap;
  }
}

@media (max-width: 360px) {
  .battle-actions {
    bottom: 12px;
    flex-direction: column-reverse;
  }

  .battle-actions button {
    width: 38px;
  }

  .action-history-undo {
    left: calc(50% - 96px);
  }

  .action-history-redo {
    left: calc(50% + 58px);
  }

  .action-panel {
    width: 72px;
  }
}

@media (max-height: 520px) and (max-width: 960px) {
  .battle-log-modal {
    align-items: center;
    justify-content: center;
    padding: 12px;
  }

  .battle-log-sheet {
    width: min(680px, calc(100vw - 24px));
    max-height: calc(100vh - 24px);
    padding: 24px 28px 22px;
    overflow: auto;
    background:
      linear-gradient(180deg, rgba(18, 17, 16, 0.96), rgba(7, 8, 11, 0.96)),
      radial-gradient(circle at 50% 0%, rgba(218, 173, 86, 0.14), transparent 58%);
  }

  .battle-log-sheet h3 {
    margin-bottom: 14px;
    font-size: 18px;
    line-height: 1.2;
  }

  .battle-log-sheet li {
    gap: 8px;
    margin-bottom: 8px;
    font-size: 13px;
    line-height: 1.55;
  }

  .battle-log-sheet li i {
    width: 14px;
    min-width: 14px;
    padding-top: 2px;
    text-align: center;
  }

  .log-close {
    top: 12px;
    right: 12px;
    width: 42px;
    height: 42px;
    display: grid;
    place-items: center;
    font-size: 16px;
  }
}

@container (max-width: 720px) {
  .battle-log-modal {
    align-items: center;
    justify-content: center;
    padding: 14px;
  }

  .battle-log-sheet {
    width: calc(100cqw - 28px);
    max-height: calc(100cqh - 28px);
    min-height: min(420px, 68cqh);
    padding: 30px 24px 26px;
    overflow: auto;
    background:
      linear-gradient(180deg, rgba(18, 17, 16, 0.97), rgba(7, 8, 11, 0.97)),
      radial-gradient(circle at 50% 0%, rgba(218, 173, 86, 0.16), transparent 58%);
  }

  .battle-log-sheet h3 {
    margin-bottom: 16px;
    font-size: 20px;
    line-height: 1.2;
  }

  .battle-log-sheet ol {
    display: grid;
    gap: 9px;
  }

  .battle-log-sheet li {
    gap: 9px;
    margin-bottom: 0;
    font-size: 14px;
    line-height: 1.65;
  }

  .battle-log-sheet li i {
    width: 15px;
    min-width: 15px;
    padding-top: 3px;
    text-align: center;
  }

  .log-close {
    top: 12px;
    right: 12px;
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    font-size: 16px;
  }
}
</style>
