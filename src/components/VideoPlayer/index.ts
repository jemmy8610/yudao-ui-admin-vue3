import { createVNode, render } from 'vue'
import VideoPlayer from './src/VideoPlayer.vue'
import { isClient } from '@/utils/is'
import { VideoPlayerViewer } from '@/components/VideoPlayerViewer'
import { toAnyString } from '@/utils'

export { VideoPlayer }

/**
 * 開啟影片預覽彈層
 *
 * 由這裡建立容器和 VNode，並負責清理：Viewer 關閉時 emit close，
 * 這裡先 render(null) 解除安裝元件（觸發播放器 destroy），再移除容器 DOM。
 * 返回的 destroy 可重複呼叫，只生效一次。
 */
export function createVideoViewer(options: { url: string; poster?: string; show?: boolean }) {
  if (!isClient) return
  const { url, poster } = options

  const container = document.createElement('div')
  const id = toAnyString()
  container.id = id

  let destroyed = false
  const destroy = () => {
    if (destroyed) return
    destroyed = true
    render(null, container)
    container.remove()
  }

  document.body.appendChild(container)
  const vnode = createVNode(VideoPlayerViewer, {
    url,
    poster,
    show: true,
    id,
    onClose: destroy
  })
  render(vnode, container)
  return destroy
}
