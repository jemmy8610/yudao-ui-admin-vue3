import { getCurrentScope, onScopeDispose, ref, unref } from 'vue'

export interface ScrollToParams {
  el: HTMLElement
  to: number
  position: string
  duration?: number
  callback?: () => void
}

const easeInOutQuad = (t: number, b: number, c: number, d: number) => {
  t /= d / 2
  if (t < 1) {
    return (c / 2) * t * t + b
  }
  t--
  return (-c / 2) * (t * (t - 2) - 1) + b
}
const move = (el: HTMLElement, position: string, amount: number) => {
  el[position] = amount
}

export function useScrollTo({
  el,
  position = 'scrollLeft',
  to,
  duration = 500,
  callback
}: ScrollToParams) {
  const isActiveRef = ref(false)
  // 每幀推進 20ms，節奏與緩動不變
  const increment = 20
  let start = 0
  let change = 0
  let currentTime = 0
  // 同一時刻只保留一個待執行的動畫幀
  let frameId: number | undefined

  function cancelFrame() {
    if (frameId !== undefined) {
      cancelAnimationFrame(frameId)
      frameId = undefined
    }
  }

  // 完成：精確落在 to，先結束狀態再回撥，回撥內可再次 start
  function finish() {
    move(el, position, to)
    isActiveRef.value = false
    if (callback) {
      callback()
    }
  }

  function animateScroll() {
    frameId = undefined
    if (!unref(isActiveRef)) {
      return
    }
    currentTime += increment
    if (currentTime >= duration) {
      finish()
      return
    }
    move(el, position, easeInOutQuad(currentTime, start, change, duration))
    frameId = requestAnimationFrame(animateScroll)
  }

  // 開始：取消上一輪動畫，從目前位置重新計算並重設進度；duration <= 0 時直接完成
  function run() {
    cancelFrame()
    start = el[position]
    change = to - start
    currentTime = 0
    isActiveRef.value = true
    if (duration <= 0) {
      finish()
      return
    }
    animateScroll()
  }

  function stop() {
    cancelFrame()
    isActiveRef.value = false
  }

  // 在元件 / effectScope 內使用時，銷燬時停止動畫；作用域外呼叫不受影響
  if (getCurrentScope()) {
    onScopeDispose(stop)
  }

  return { start: run, stop }
}
