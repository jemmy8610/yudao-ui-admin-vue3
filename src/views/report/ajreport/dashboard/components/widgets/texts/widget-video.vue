<script lang="ts" setup>
import { objToOne } from '@/views/report/ajreport/dashboard/components/core/data/widget-data'

import { isHlsUrl, mountHlsPlayer } from './hls-player'

defineOptions({ name: 'WidgetVideo' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()

const transStyle = computed(() => objToOne(props.value))
const styleColor = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px',
  videoAdress: transStyle.value.videoAdress,
  loop: transStyle.value.isLoop,
  autoplay: transStyle.value.autoplay
}))
const boxStyle = computed(() => {
  const { position, width, height, left, top, right } = styleColor.value
  return { position, width, height, left, top, right }
}) // HLS 容器的位置、尺寸（同 video 標籤）

// ========== HLS 直播流 ==========

const hls = computed(() => isHlsUrl(transStyle.value.videoAdress))
/** 播放方式：videojs 載入中，mse / native 為 video.js 實際所用（見 hlsPlayer.ts）；便於排查和驗收 */
const hlsMode = ref('')
const hlsHost = ref<HTMLElement>()
let disposeHls: (() => void) | undefined
let mountSeq = 0 // 換地址、解除安裝後，之前還在載入的播放器建立完立即銷燬

/** 銷燬 HLS 播放器 */
function unmountHls() {
  mountSeq++
  disposeHls?.()
  disposeHls = undefined
}

/** 建立 HLS 播放器 */
async function mountHls() {
  unmountHls()
  if (!hls.value || !hlsHost.value) {
    return
  }
  const seq = mountSeq
  const host = hlsHost.value
  hlsMode.value = 'videojs'
  try {
    const dispose = await mountHlsPlayer(host, transStyle.value.videoAdress.trim(), {
      loop: !!styleColor.value.loop,
      autoplay: !!styleColor.value.autoplay,
      onMode: (mode) => seq === mountSeq && (hlsMode.value = mode)
    })
    if (seq !== mountSeq) {
      dispose()
      return
    }
    disposeHls = dispose
  } catch (err) {
    console.error('[大屏影片] HLS 播放器載入失敗', err)
  }
}

/** 地址、迴圈、自動播放真的變化時才重建播放器（拖動位置、改尺寸不重建）；v-if 切換後等容器渲染出來 */
watch(
  () =>
    JSON.stringify([
      transStyle.value.videoAdress,
      !!styleColor.value.loop,
      !!styleColor.value.autoplay
    ]),
  () => nextTick(mountHls)
)

/** 初始化 */
onMounted(mountHls)

/** 解除安裝 */
onBeforeUnmount(unmountHls)
</script>

<template>
  <!-- HLS 直播流（.m3u8）：播放器建在這個空容器裡（見 hlsPlayer.ts）；其餘地址同原來用 video 標籤 -->
  <div
    v-if="hls"
    ref="hlsHost"
    class="block overflow-hidden bg-black wh-full"
    :style="boxStyle"
    :data-hls-mode="hlsMode"
  ></div>
  <video
    v-else
    class="block wh-full"
    :style="styleColor"
    :src="styleColor.videoAdress"
    controls
    :loop="styleColor.loop"
    :autoplay="styleColor.autoplay"
    :muted="styleColor.autoplay"
  >
    您的瀏覽器不支援 video 標籤。
  </video>
</template>
