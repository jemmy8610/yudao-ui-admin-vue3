import { getCurrentScope, onScopeDispose, ref } from 'vue'

// 與上游 @/hooks/web/useClipboard 同名同返回結構：copy / text / copied / isSupported
// 只有真正寫入成功才更新 text、copied；業務頁面原有的 @vueuse/core useClipboard 不受影響

interface UseClipboardOptions {
  // 複製成功後 copied 保持為 true 的毫秒數
  copiedDuring?: number
}

const hasClipboardApi = (): boolean => {
  return typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function'
}

const hasLegacyCopy = (): boolean => {
  return typeof document !== 'undefined' && typeof document.execCommand === 'function'
}

// 優先使用 Clipboard API，拒絕或異常時返回 false
const writeByClipboardApi = async (value: string): Promise<boolean> => {
  if (!hasClipboardApi()) return false
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    return false
  }
}

// 非安全上下文（如內網 http）兜底：臨時 textarea + execCommand，以其返回值判斷是否成功
const writeByExecCommand = (value: string): boolean => {
  if (!hasLegacyCopy() || !document.body) return false
  // 記錄原焦點與選區，複製後恢復
  const activeElement = document.activeElement as HTMLElement | null
  const selection = document.getSelection()
  const ranges: Range[] = []
  if (selection) {
    for (let i = 0; i < selection.rangeCount; i++) {
      ranges.push(selection.getRangeAt(i))
    }
  }

  const textarea = document.createElement('textarea')
  textarea.value = value
  textarea.setAttribute('readonly', '')
  textarea.setAttribute('aria-hidden', 'true')
  textarea.style.position = 'fixed'
  textarea.style.top = '0'
  textarea.style.left = '0'
  textarea.style.opacity = '0'
  textarea.style.pointerEvents = 'none'
  try {
    document.body.appendChild(textarea)
    textarea.select()
    return document.execCommand('copy') === true
  } catch {
    return false
  } finally {
    textarea.remove()
    if (selection) {
      selection.removeAllRanges()
      ranges.forEach((range) => selection.addRange(range))
    }
    if (activeElement && activeElement !== document.body && document.contains(activeElement)) {
      activeElement.focus?.({ preventScroll: true })
    }
  }
}

const useClipboard = (options: UseClipboardOptions = {}) => {
  const { copiedDuring = 1500 } = options

  const text = ref('')
  const copied = ref(false)
  const isSupported = ref(hasClipboardApi() || hasLegacyCopy())

  let timer: ReturnType<typeof setTimeout> | undefined
  // 連續複製時，只讓最後一次呼叫更新狀態
  let copyId = 0

  const clearTimer = () => {
    if (timer !== undefined) {
      clearTimeout(timer)
      timer = undefined
    }
  }

  const copy = async (value: string): Promise<boolean> => {
    const id = ++copyId
    const str = String(value ?? '')
    let success = await writeByClipboardApi(str)
    // 失效的非同步請求不能再啟動一次新的舊版複製；已發出的系統 Clipboard API 無法撤回。
    if (id !== copyId) return success
    if (!success) success = writeByExecCommand(str)
    if (id !== copyId) return success

    clearTimer()
    if (!success) {
      copied.value = false
      return false
    }
    text.value = str
    copied.value = true
    timer = setTimeout(() => {
      copied.value = false
      timer = undefined
    }, copiedDuring)
    return true
  }

  // 元件解除安裝 / effect scope 銷燬時清理計時器，並讓未完成的複製不再更新狀態
  if (getCurrentScope()) {
    onScopeDispose(() => {
      copyId++
      clearTimer()
    })
  }

  return { copy, text, copied, isSupported }
}

export { useClipboard }
