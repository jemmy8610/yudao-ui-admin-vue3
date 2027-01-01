import type { Ref } from 'vue'
import type { DraggablePayload } from '../modules/draggable-resizable.vue'

/** 參考線：axis 為 x 時是豎線（畫布橫座標 pos），為 y 時是橫線（畫布縱座標 pos） */
export interface SnapLine {
  axis: 'x' | 'y'
  pos: number
}

const SNAP_DISTANCE = 6 // 吸附距離（螢幕畫素），按當前縮放換算成畫布畫素

/**
 * 在 targets 裡找離 sources 最近、且不超過 threshold 的一對，返回要補的偏移和對齊到的目標線；沒有時返回 null
 *
 * @param sources 拖動元件的左（上）邊、中線、右（下）邊
 * @param targets 畫布和其他元件的邊、中線
 */
const findSnap = (sources: number[], targets: number[], threshold: number) => {
  let best: { offset: number; target: number } | null = null
  for (const source of sources) {
    for (const target of targets) {
      const offset = target - source
      if (Math.abs(offset) <= threshold && (!best || Math.abs(offset) < Math.abs(best.offset))) {
        best = { offset, target }
      }
    }
  }
  return best
}

/**
 * 設計器的拖動吸附對齊：單個元件拖動時，左右邊、中線靠近畫布或其他元件的左右邊、中線（上下同理）就吸附過去，並顯示參考線。
 *
 * 開關預設關閉，只在本次開啟設計器時有效：已有大屏照常拖動，不會因為吸附而產生意外的座標變化。
 * 只作用於滑鼠拖動單個元件（DraggableResizable 的拖動）；多選、編組整體拖動、縮放手柄、方向鍵微調都不吸附。
 * 座標都是畫布座標（未乘縮放），鬆手後的位置照常經 blur 寫回元件、進入撤銷記錄
 */
export const useSnap = (ctx: {
  widgets: Ref<any[]> // 畫布上的元件
  selectedWidgets: Ref<any[]> // 當前選中的元件例項（多於一個時是整體拖動，不吸附）
  bigscreenWidth: Ref<number | string>
  bigscreenHeight: Ref<number | string>
  currentScale: Ref<number> // 當前生效的縮放比例
}) => {
  const snapEnabled = ref(false) // 吸附開關，預設關閉
  const snapLines = ref<SnapLine[]>([]) // 當前顯示的參考線

  /** 去掉參考線：鬆開滑鼠、關閉吸附時呼叫 */
  const clearSnapLines = () => {
    if (snapLines.value.length > 0) {
      snapLines.value = []
    }
  }

  /** 切換吸附開關 */
  const toggleSnap = () => {
    snapEnabled.value = !snapEnabled.value
    clearSnapLines()
  }

  /** 拖動中的吸附：傳給 DraggableResizable 的 snap，rect 為未吸附的位置 */
  const snapWidgetMove = (rect: DraggablePayload) => {
    if (ctx.selectedWidgets.value.length >= 2) {
      // 多選、編組整體拖動：各元件由 useSelection 按同一位移移動，這裡不改，避免被點的元件和其他元件錯開
      clearSnapLines()
      return {
        left: rect.left,
        top: rect.top
      }
    }
    const width = Number(ctx.bigscreenWidth.value) || 0
    const height = Number(ctx.bigscreenHeight.value) || 0
    const xTargets = [0, width / 2, width]
    const yTargets = [0, height / 2, height]
    ctx.widgets.value.forEach((widget, i) => {
      if (i === Number(rect.index)) {
        return
      }
      const position = widget.value.position
      const left = Number(position.left) || 0
      const top = Number(position.top) || 0
      const w = Number(position.width) || 0
      const h = Number(position.height) || 0
      xTargets.push(left, left + w / 2, left + w)
      yTargets.push(top, top + h / 2, top + h)
    })
    const threshold = SNAP_DISTANCE / ctx.currentScale.value
    const x = findSnap(
      [rect.left, rect.left + rect.width / 2, rect.left + rect.width],
      xTargets,
      threshold
    )
    const y = findSnap(
      [rect.top, rect.top + rect.height / 2, rect.top + rect.height],
      yTargets,
      threshold
    )
    const lines: SnapLine[] = []
    if (x) {
      lines.push({ axis: 'x', pos: x.target })
    }
    if (y) {
      lines.push({ axis: 'y', pos: y.target })
    }
    snapLines.value = lines
    return {
      left: rect.left + (x ? x.offset : 0),
      top: rect.top + (y ? y.offset : 0)
    }
  }

  /** 參考線的樣式：貫穿畫布，線寬按縮放換算成 1 個螢幕畫素 */
  const getSnapLineStyle = (line: SnapLine) => {
    const size = 1 / ctx.currentScale.value + 'px'
    return line.axis === 'x'
      ? { left: line.pos + 'px', top: 0, width: size, height: ctx.bigscreenHeight.value + 'px' }
      : { left: 0, top: line.pos + 'px', width: ctx.bigscreenWidth.value + 'px', height: size }
  }

  return {
    snapEnabled,
    snapLines,
    toggleSnap,
    clearSnapLines,
    snapWidgetMove,
    getSnapLineStyle
  }
}
