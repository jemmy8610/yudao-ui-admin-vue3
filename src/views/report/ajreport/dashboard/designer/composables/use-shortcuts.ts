import type { Ref } from 'vue'
import type { ShortcutAction } from '../utils'

import { onBeforeUnmount } from 'vue'

import { hasOpenOverlay, isMacPlatform, isTextEditingTarget, matchShortcut } from '../utils'

/**
 * 設計器的鍵盤快捷鍵、空格拖動畫布、⌘/Ctrl + 滾輪縮放畫布。按鍵清單與作用域見 utils/shortcuts.ts。
 *
 * - 文字輸入、輸入法組字、開啟彈窗時不響應（儲存除外，見 shortcuts.ts）；
 * - 按住滑鼠（拖動、縮放元件或框選進行中）時不執行改動畫布的動作，鬆開後照常：不會在拖動中途撤銷、刪除，打亂拖動的結果；
 * - 空格拖動畫布：按住空格時在畫布區按下左鍵只平移畫布（在捕獲階段攔下，元件不會被選中或拖動），鬆開空格恢復；
 *   焦點在文字輸入裡時空格照常輸入；
 * - 監聽掛在 window 上，解除安裝時移除
 */
export const useShortcuts = (ctx: {
  enabled: boolean // 有設計許可權時才繫結
  container: Ref<HTMLElement | undefined> // 畫布滾動區（.workbench-container）
  run: (action: ShortcutAction) => void // 快捷鍵動作
  zoom: (direction: 1 | -1) => void // 縮放畫布一檔：1 放大、-1 縮小
}) => {
  const mac = isMacPlatform()
  const spaceHeld = ref(false) // 按住空格：畫布區顯示抓手，按下左鍵平移
  const panning = ref(false) // 正在空格拖動畫布
  let pointerDown = false // 滑鼠按著（拖動、縮放元件或框選中）
  let lastZoom = 0 // 滾輪縮放節流

  /** 改動畫布的動作：按住滑鼠時不執行 */
  const EDIT_ACTIONS = new Set<ShortcutAction>([
    'undo',
    'redo',
    'duplicate',
    'delete',
    'lock',
    'unlock'
  ])

  /**
   * 焦點是否在畫布上（頁面主體、畫布區內、或選中元件後的隱藏輸入框）：空格只在這時用於拖動畫布，
   * 焦點在工具欄按鈕、面板控制元件上時空格保留原來的點選、切換作用
   */
  const isCanvasFocus = (target: EventTarget | null) =>
    !(target instanceof HTMLElement) ||
    target === document.body ||
    target === document.documentElement ||
    target.classList.contains('avue-draggable-focus') ||
    !!ctx.container.value?.contains(target)

  const onKeydown = (event: KeyboardEvent) => {
    if (event.isComposing || event.keyCode === 229) {
      return // 輸入法組字中
    }
    const inText = isTextEditingTarget(event.target)
    if (event.code === 'Space' || event.key === ' ') {
      if (inText || !isCanvasFocus(event.target) || hasOpenOverlay()) {
        return
      }
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return
      }
      event.preventDefault() // 不滾動頁面、不觸發按鈕
      spaceHeld.value = true
      return
    }
    const shortcut = matchShortcut(event, mac)
    if (!shortcut) {
      return
    }
    if (inText && !shortcut.allowInText) {
      return
    }
    if (hasOpenOverlay()) {
      return
    }
    if (pointerDown && EDIT_ACTIONS.has(shortcut.action)) {
      event.preventDefault()
      return
    }
    event.preventDefault()
    event.stopPropagation()
    if (event.repeat && shortcut.action !== 'undo' && shortcut.action !== 'redo') {
      return
    }
    ctx.run(shortcut.action)
  }

  const onKeyup = (event: KeyboardEvent) => {
    if (event.code === 'Space' || event.key === ' ') {
      spaceHeld.value = false
    }
  }

  const onPointerDown = () => {
    pointerDown = true
  }
  const onPointerUp = () => {
    pointerDown = false
  }
  /** 切走視窗時鬆開的按鍵、滑鼠收不到：一律復位 */
  const onWindowBlur = () => {
    pointerDown = false
    spaceHeld.value = false
  }

  /** 畫布區按下（捕獲階段）：按住空格時改為平移畫布，元件、框選都收不到這次按下 */
  const onContainerMousedown = (event: MouseEvent) => {
    const container = ctx.container.value
    if (!spaceHeld.value || event.button !== 0 || !container) {
      return
    }
    event.preventDefault()
    event.stopImmediatePropagation()
    panning.value = true
    const startX = event.clientX
    const startY = event.clientY
    const startLeft = container.scrollLeft
    const startTop = container.scrollTop
    const onMove = (ev: MouseEvent) => {
      if ((ev.buttons & 1) === 0) {
        onUp()
        return
      }
      container.scrollLeft = startLeft - (ev.clientX - startX)
      container.scrollTop = startTop - (ev.clientY - startY)
    }
    const onUp = () => {
      panning.value = false
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  /** ⌘/Ctrl + 滾輪（含觸控板雙指縮放）：按檔位縮放畫布，不縮放整個網頁 */
  const onWheel = (event: WheelEvent) => {
    if (!(event.ctrlKey || event.metaKey) || event.deltaY === 0) {
      return
    }
    event.preventDefault()
    const now = Date.now()
    if (now - lastZoom < 150) {
      return
    }
    lastZoom = now
    ctx.zoom(event.deltaY < 0 ? 1 : -1)
  }

  let boundContainer: HTMLElement | undefined
  onMounted(() => {
    if (!ctx.enabled) {
      return
    }
    window.addEventListener('keydown', onKeydown)
    window.addEventListener('keyup', onKeyup)
    window.addEventListener('mousedown', onPointerDown, true)
    window.addEventListener('mouseup', onPointerUp, true)
    window.addEventListener('blur', onWindowBlur)
    boundContainer = ctx.container.value
    boundContainer?.addEventListener('mousedown', onContainerMousedown, true)
    boundContainer?.addEventListener('wheel', onWheel, { passive: false })
  })
  onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKeydown)
    window.removeEventListener('keyup', onKeyup)
    window.removeEventListener('mousedown', onPointerDown, true)
    window.removeEventListener('mouseup', onPointerUp, true)
    window.removeEventListener('blur', onWindowBlur)
    boundContainer?.removeEventListener('mousedown', onContainerMousedown, true)
    boundContainer?.removeEventListener('wheel', onWheel)
    boundContainer = undefined
  })

  return { mac, spaceHeld, panning }
}
