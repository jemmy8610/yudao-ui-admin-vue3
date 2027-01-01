<!-- 地圖只讀預覽元件：基於百度地圖 GL 展示單個 BD09 座標點，進入視口時建立、離開視口時移除 -->
<template>
  <div ref="containerRef" class="relative overflow-hidden">
    <iframe
      v-if="visible && previewHtml"
      :key="previewHtml"
      ref="frameRef"
      :srcdoc="previewHtml"
      class="pointer-events-none block h-full w-full border-0"
      tabindex="-1"
      title="地圖預覽"
    ></iframe>
    <div
      v-if="loadFailed"
      class="absolute inset-0 flex items-center justify-center bg-[var(--el-fill-color-light)] text-12px text-[var(--el-text-color-secondary)]"
    >
      地圖載入失敗
    </div>
  </div>
</template>

<script lang="ts" setup>
import { BAIDU_MAP_PREVIEW_ERROR, buildBaiduMapPreviewHtml } from './utils'

defineOptions({ name: 'MapView' })

const props = withDefaults(
  defineProps<{
    latitude: number // BD09 緯度
    longitude: number // BD09 經度
    zoom?: number // 縮放層級
  }>(),
  {
    zoom: 15
  }
)

const containerRef = ref<HTMLElement>() // 預覽容器
const frameRef = ref<HTMLIFrameElement>() // 預覽 iframe
const visible = ref(false) // 是否在視口內
const frameFailed = ref(false) // 預覽頁面是否上報載入失敗
let observer: IntersectionObserver | undefined // 視口觀察器

/**
 * 預覽頁面（iframe srcdoc）
 *
 * 百度 GL SDK 的 destroy 會延遲清空例項，並清理同頁其他地圖共用的樣式與全域性狀態，仍在排隊的瓦片回撥隨後讀取已清空的配置而拋錯，
 * 公開 API 沒有可等待的完成時機。因此每個預覽執行在獨立 iframe 中且不呼叫 destroy，離開視口或座標變化時移除、重建 iframe
 */
const previewHtml = computed(() =>
  buildBaiduMapPreviewHtml(props.longitude, props.latitude, props.zoom)
)
const loadFailed = computed(() => !previewHtml.value || frameFailed.value)

/** 接收預覽頁面的載入失敗訊息，只處理目前 iframe 發出的訊息 */
const handleMessage = (event: MessageEvent) => {
  const frameWindow = frameRef.value?.contentWindow
  if (frameWindow && event.source === frameWindow && event.data?.type === BAIDU_MAP_PREVIEW_ERROR) {
    frameFailed.value = true
  }
}

// 重新進入視口或座標變化時會建立新的預覽頁面，清除上一次的失敗狀態
watch([visible, previewHtml], () => {
  frameFailed.value = false
})

onMounted(() => {
  window.addEventListener('message', handleMessage)
  const container = containerRef.value
  if (!container) {
    return
  }
  if (typeof IntersectionObserver === 'undefined') {
    visible.value = true
    return
  }
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        visible.value = entry.isIntersecting
      }
    },
    { rootMargin: '100px' }
  )
  observer.observe(container)
})

onBeforeUnmount(() => {
  window.removeEventListener('message', handleMessage)
  observer?.disconnect()
  observer = undefined
})
</script>
