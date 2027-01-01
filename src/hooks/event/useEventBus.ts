import { getCurrentScope, onScopeDispose } from 'vue'
import { useEmitt } from '@/hooks/web/useEmitt'

interface Option {
  name: string // 事件名稱
  callback: Fn // 回撥
}

/**
 * 事件匯流排（與上游 useEventBus 寫法一致）
 * 與 useEmitt 共用同一個 mitt 例項，兩種寫法註冊/觸發的事件互通
 */
export const useEventBus = (option?: Option) => {
  const { emitter } = useEmitt()

  if (option) {
    emitter.on(option.name, option.callback)

    // 元件解除安裝或 effectScope 停止時只移除本次註冊的回撥，不影響其他元件對同名事件的監聽
    if (getCurrentScope()) {
      onScopeDispose(() => {
        emitter.off(option.name, option.callback)
      })
    }
  }

  return {
    on: emitter.on,
    off: emitter.off,
    emit: emitter.emit,
    all: emitter.all
  }
}
