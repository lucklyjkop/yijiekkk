import { ref } from 'vue'

const dialogVisible = ref(false)
const dialogType = ref('alert')
const dialogTitle = ref('提示')
const dialogMessage = ref('')
const dialogInputValue = ref('')
const dialogResolver = ref(null)
const dialogMeta = ref({})

function normalizeDialogOptions(type, options = null) {
  if (type !== 'alert') return {}

  // 兼容历史两参数调用：dialog.alert(message, 'legacy-second-arg')
  // 第二参数为字符串时保持旧行为（忽略），避免影响现有页面文案含义。
  if (typeof options === 'string') {
    return {}
  }

  if (options && typeof options === 'object') {
    return { ...options }
  }

  return {}
}

export function useDialog() {
  function showDialog(type, msg, defaultValue = '', options = null) {
    return new Promise((resolve) => {
      const normalizedOptions = normalizeDialogOptions(type, options)
      const fallbackTitle = type === 'alert' ? '提示' : (type === 'confirm' ? '确认' : '输入')

      dialogType.value = type
      dialogTitle.value = String(normalizedOptions.title || fallbackTitle)
      dialogMessage.value = String(msg ?? '')
      dialogInputValue.value = defaultValue
      dialogMeta.value = normalizedOptions
      dialogVisible.value = true
      dialogResolver.value = resolve
    })
  }

  function handleOk() {
    dialogVisible.value = false
    if (dialogType.value === 'prompt') {
      dialogResolver.value?.(dialogInputValue.value)
    } else {
      dialogResolver.value?.(true)
    }
    dialogResolver.value = null
    dialogMeta.value = {}
  }

  function handleCancel() {
    dialogVisible.value = false
    if (dialogType.value === 'prompt') {
      dialogResolver.value?.(null)
    } else {
      dialogResolver.value?.(false)
    }
    dialogResolver.value = null
    dialogMeta.value = {}
  }

  const alert = (msg, options = null) => showDialog('alert', msg, '', options)
  const confirm = (msg) => showDialog('confirm', msg)
  const prompt = (msg, def = '') => showDialog('prompt', msg, def)

  return {
    dialogVisible,
    dialogType,
    dialogTitle,
    dialogMessage,
    dialogInputValue,
    dialogMeta,
    handleOk,
    handleCancel,
    alert,
    confirm,
    prompt
  }
}
