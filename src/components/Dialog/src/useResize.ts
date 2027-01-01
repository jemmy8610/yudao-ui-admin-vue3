import { useDesign } from '@/hooks/web/useDesign'

export interface UseResizeOptions {
  // 最小寬度（px）
  minWidth: () => number
  // 最小內容高度（px）
  minHeight: () => number
  // 寬度變化：拖拽中實時回撥
  onWidthChange: (width: number) => void
  // 內容高度變化：拖拽中實時回撥
  onHeightChange: (height: number) => void
}

// 距離對話方塊邊緣多少畫素內可以拖拽調整尺寸
const EDGE_SIZE = 8

// 內容區最大高度需要給標題欄、底部按鈕及上下邊距預留的空間
const RESERVED_HEIGHT = 165

const CURSOR_MAP: Record<string, string> = {
  left: 'ew-resize',
  right: 'ew-resize',
  top: 'ns-resize',
  bottom: 'ns-resize',
  'top-left': 'nwse-resize',
  'bottom-right': 'nwse-resize',
  'top-right': 'nesw-resize',
  'bottom-left': 'nesw-resize'
}

/**
 * 對話方塊拖拽調整尺寸
 *
 * 不註冊全域性指令、不使用 MutationObserver；由呼叫方在對話方塊開啟後 attach 到自己的 .el-dialog 元素，
 * 關閉、解除安裝時 detach。document 上的 mousemove / mouseup 只在拖拽期間透過 addEventListener 新增，
 * 不覆蓋 document.onmousemove / onmouseup。全屏時不響應拖拽，也不寫入寬高內聯樣式
 */
export const useResize = (options: UseResizeOptions) => {
  const { variables } = useDesign()
  const elNamespace = variables.elNamespace

  let cleanup: (() => void) | undefined

  const detach = () => {
    cleanup?.()
    cleanup = undefined
  }

  const attach = (dialogEl: HTMLElement) => {
    detach()

    let direction = ''
    let stopResizing: (() => void) | undefined

    const isFullscreen = () => dialogEl.classList.contains('is-fullscreen')

    // 內容區高度：Dialog 開啟 scroll 時由 ElScrollbar 承載
    const getContentHeight = () => {
      const scrollbar = dialogEl.querySelector<HTMLElement>(
        `.${elNamespace}-dialog__body .${elNamespace}-scrollbar`
      )
      return scrollbar?.offsetHeight ?? 0
    }

    // 滑鼠所在邊緣：top / bottom / left / right 及四角組合，不在邊緣時為 ''
    const getDirection = (e: MouseEvent) => {
      const rect = dialogEl.getBoundingClientRect()
      let vertical = ''
      if (e.clientY - rect.top <= EDGE_SIZE) vertical = 'top'
      else if (rect.bottom - e.clientY <= EDGE_SIZE) vertical = 'bottom'
      let horizontal = ''
      if (e.clientX - rect.left <= EDGE_SIZE) horizontal = 'left'
      else if (rect.right - e.clientX <= EDGE_SIZE) horizontal = 'right'
      return [vertical, horizontal].filter(Boolean).join('-')
    }

    const handleMouseMove = (e: MouseEvent) => {
      // 拖拽中保持目前方向與游標
      if (stopResizing) return
      direction = isFullscreen() ? '' : getDirection(e)
      dialogEl.style.cursor = CURSOR_MAP[direction] || ''
    }

    const handleMouseLeave = () => {
      if (stopResizing) return
      direction = ''
      dialogEl.style.cursor = ''
    }

    // 捕獲階段處理：位於邊緣時阻止事件繼續傳到標題欄，避免同時觸發 ElDialog 的拖動
    const handleMouseDown = (e: MouseEvent) => {
      if (!direction || e.button !== 0 || isFullscreen()) return
      e.preventDefault()
      e.stopPropagation()

      const startX = e.clientX
      const startY = e.clientY
      const startWidth = dialogEl.offsetWidth
      const startHeight = getContentHeight()
      const currentDirection = direction

      const handleResizing = (event: MouseEvent) => {
        // 拖拽中切換為全屏時停止
        if (isFullscreen()) {
          stopResizing?.()
          return
        }
        const dx = event.clientX - startX
        const dy = event.clientY - startY
        // 對話方塊水平居中，左右兩側同時變化，寬度按位移的 2 倍計算
        if (currentDirection.includes('left') || currentDirection.includes('right')) {
          const delta = currentDirection.includes('right') ? dx * 2 : -dx * 2
          const maxWidth = window.innerWidth
          const width = Math.min(maxWidth, Math.max(options.minWidth(), startWidth + delta))
          options.onWidthChange(Math.round(width))
        }
        if (
          startHeight &&
          (currentDirection.includes('top') || currentDirection.includes('bottom'))
        ) {
          const delta = currentDirection.includes('bottom') ? dy : -dy
          const maxHeight = Math.max(options.minHeight(), window.innerHeight - RESERVED_HEIGHT)
          const height = Math.min(maxHeight, Math.max(options.minHeight(), startHeight + delta))
          options.onHeightChange(Math.round(height))
        }
      }

      const handleMouseUp = () => stopResizing?.()
      stopResizing = () => {
        document.removeEventListener('mousemove', handleResizing)
        document.removeEventListener('mouseup', handleMouseUp)
        stopResizing = undefined
      }

      document.addEventListener('mousemove', handleResizing)
      document.addEventListener('mouseup', handleMouseUp)
    }

    dialogEl.addEventListener('mousemove', handleMouseMove)
    dialogEl.addEventListener('mouseleave', handleMouseLeave)
    dialogEl.addEventListener('mousedown', handleMouseDown, true)

    cleanup = () => {
      stopResizing?.()
      dialogEl.removeEventListener('mousemove', handleMouseMove)
      dialogEl.removeEventListener('mouseleave', handleMouseLeave)
      dialogEl.removeEventListener('mousedown', handleMouseDown, true)
      dialogEl.style.cursor = ''
    }
  }

  return {
    attach,
    detach
  }
}
