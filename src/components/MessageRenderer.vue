<template>
  <div class="message-renderer">
    <iframe
      v-if="renderedResult.type === 'iframe'"
      class="message-renderer-iframe"
      :srcdoc="iframeSrcDoc"
      sandbox="allow-same-origin allow-scripts"
      loading="lazy"
    ></iframe>
    <div
      v-else
      class="message-html-content"
      v-html="renderedResult.content"
    ></div>
  </div>
</template>

<script setup>
import { computed, shallowRef, watch } from 'vue'
import { useAppStore } from '../stores/appStore'
import { createIframeSrcDoc, parseContent } from '../utils/markdown'
import { getEnabledTextColorizationRules } from '../utils/text-colorization'

const props = defineProps({
  content: {
    type: String,
    required: true,
    default: ''
  },
  isStreaming: {
    type: Boolean,
    default: false
  }
})

const store = useAppStore()

function buildFastHash(text) {
  let hash = 2166136261
  const source = typeof text === 'string' ? text : String(text ?? '')
  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36)
}

const activeTextColorizationRules = computed(() => {
  return getEnabledTextColorizationRules(store.globalConfig.theme || {})
})

const activeTextColorizationRulesSignature = computed(() => {
  return activeTextColorizationRules.value
    .map(rule => `${rule.startMarker}|${rule.endMarker}|${rule.color}|${rule.enabled !== false ? 1 : 0}`)
    .join(';;')
})

const renderedResultState = shallowRef({ type: 'html', content: '' })
let lastRenderKey = ''

watch(
  [
    () => props.content,
    () => props.isStreaming,
    activeTextColorizationRulesSignature
  ],
  ([content, isStreaming, rulesSignature]) => {
    const text = content == null ? '' : String(content)
    const nextKey = `${isStreaming ? 1 : 0}|||${text.length}:${buildFastHash(text)}|||${rulesSignature}`

    if (nextKey === lastRenderKey) return
    lastRenderKey = nextKey

    renderedResultState.value = parseContent(text, {
      isStreaming,
      textColorizationRules: activeTextColorizationRules.value
    })
  },
  { immediate: true }
)

const renderedResult = computed(() => renderedResultState.value)

const iframeSrcDoc = computed(() => {
  if (renderedResult.value.type !== 'iframe') return ''
  return createIframeSrcDoc(renderedResult.value.content)
})
</script>

<style scoped>
.message-renderer {
  word-break: break-word;
  overflow-wrap: break-word;
  font-size: 1rem;
  line-height: 1.8;
}

.message-html-content :deep(*) {
  word-break: break-word;
  overflow-wrap: break-word;
}

.message-html-content :deep(p) {
  margin: 0 0 0.85em;
}

.message-html-content :deep(p:last-child) {
  margin-bottom: 0;
}

.message-html-content :deep(.text-colorized-fragment) {
  white-space: pre-wrap;
  font-weight: 600;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.16);
}

.message-renderer-iframe {
  width: 100%;
  min-height: 360px;
  border: none;
  background: transparent;
}
</style>
