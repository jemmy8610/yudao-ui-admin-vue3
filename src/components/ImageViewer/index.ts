import ImageViewer from './src/ImageViewer.vue'
import { isClient } from '@/utils/is'
import { createVNode, render } from 'vue'
import type { ImageViewerProps } from './src/types'

/**
 * 程式式開啟圖片預覽：每次呼叫各自管理容器與 VNode，關閉時解除安裝並移除容器，多個例項互不影響
 *
 * @returns 手動清理函式（冪等，可忽略）；SSR 環境返回 undefined
 */
export function createImageViewer(options: ImageViewerProps): (() => void) | undefined {
  if (!isClient) return
  const {
    urlList,
    initialIndex = 0,
    infinite = true,
    hideOnClickModal = false,
    teleported = false,
    zIndex = 2000,
    show = true
  } = options

  const propsData: Partial<ImageViewerProps> = {}
  const container = document.createElement('div')
  propsData.urlList = urlList
  propsData.initialIndex = initialIndex
  propsData.infinite = infinite
  propsData.hideOnClickModal = hideOnClickModal
  propsData.teleported = teleported
  propsData.zIndex = zIndex
  propsData.show = show

  let destroyed = false
  const destroy = () => {
    if (destroyed) return
    destroyed = true
    render(null, container)
    container.remove()
  }
  // 初始不顯示時沒有可關閉的預覽，不掛載，避免殘留 DOM
  if (!show) {
    destroyed = true
    return destroy
  }

  document.body.appendChild(container)
  // 只處理本次建立的例項：關閉（按鈕、ESC、點選遮罩）後解除安裝並移除自己的容器
  const vnode = createVNode(ImageViewer, { ...propsData, onClose: destroy })
  render(vnode, container)
  return destroy
}
