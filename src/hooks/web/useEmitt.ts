import mitt from 'mitt'
import { getCurrentScope, onScopeDispose } from 'vue'

interface Option {
  name: string // 事件名稱
  callback: Fn // 回撥
}

const emitter = mitt()

export const useEmitt = (option?: Option) => {
  if (option) {
    emitter.on(option.name, option.callback)

    // 元件解除安裝或 effectScope 停止時只移除本次註冊的回撥，不影響其他監聽（含 useEventBus）
    if (getCurrentScope()) {
      onScopeDispose(() => {
        emitter.off(option.name, option.callback)
      })
    }
  }

  return {
    emitter
  }
}
