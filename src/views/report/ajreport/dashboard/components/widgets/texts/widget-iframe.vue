<script lang="ts" setup>
import { objToOne } from '@/views/report/ajreport/dashboard/components/core/data/widget-data'

defineOptions({ name: 'WidgetIframe' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const route = useRoute()

const currentIframeIndex = ref(0)
const processedUrl = ref('')
let switchTimer: ReturnType<typeof setInterval> | null = null

const transStyle = computed(() => objToOne(props.value))
// 容器樣式 - 分離樣式屬性
const containerStyle = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px'
}))
// iframe樣式
const iframeStyle = {
  width: '100%',
  height: '100%',
  border: 'none'
}
const iframeUrls = computed<any[]>(() => transStyle.value.iframeUrls || [])
const hasIframes = computed(() => iframeUrls.value.length > 0)
const hasMultipleUrls = computed(() => iframeUrls.value.length > 1)
// 當前顯示的iframe地址
const currentIframeUrl = computed(() => {
  if (!hasIframes.value || currentIframeIndex.value >= iframeUrls.value.length) {
    return ''
  }
  return iframeUrls.value[currentIframeIndex.value].url
})
const transitionName = computed(() => {
  const effect = transStyle.value.transitionEffect
  if (!effect || effect === 'none') {
    return ''
  }
  return effect
}) // 按配置的動畫效果取 transition 名稱

/** 地址裡的 {key} 換成當前頁面 URL 上的同名引數 */
function toGetUrl(url) {
  if (!url || (url.indexOf('{') < 0 && url.indexOf('}') < 0)) {
    return url
  }
  const reg = /{[a-zA-Z0-9]*\}/g
  const list = url.match(reg)
  if (!list) {
    return url
  }
  let result = url
  const query = route.query
  for (let i = 0; i < list.length; i++) {
    const sub = list[i]
    const key = sub.replace('{', '').replace('}', '')
    result = result.replace(sub, query[key] || '')
  }
  return result
}

/** 更新處理後的URL */
function updateUrl() {
  processedUrl.value = currentIframeUrl.value ? toGetUrl(currentIframeUrl.value) : ''
}

/** 切換到指定的iframe */
function switchToIframe(index) {
  if (index === currentIframeIndex.value || index >= iframeUrls.value.length) {
    return
  }
  currentIframeIndex.value = index
}

/** 清除自動切換定時器 */
function clearSwitchTimer() {
  if (switchTimer) {
    clearInterval(switchTimer)
    switchTimer = null
  }
}

/** 設定自動切換 */
function setupAutoSwitch() {
  clearSwitchTimer()
  const interval = transStyle.value.autoSwitchInterval
  if (interval && interval > 0 && iframeUrls.value.length > 1) {
    switchTimer = setInterval(() => {
      currentIframeIndex.value = (currentIframeIndex.value + 1) % iframeUrls.value.length
    }, interval * 1000)
  }
}

watch(
  () => props.value,
  () => {
    // 如果配置變化，重新設定自動切換
    setupAutoSwitch()
    // 更新處理後的URL
    updateUrl()
    // 當iframe列表變更時，確保當前索引在有效範圍內
    if (hasIframes.value && currentIframeIndex.value >= iframeUrls.value.length) {
      currentIframeIndex.value = 0
    }
  },
  { deep: true }
)
watch(currentIframeUrl, () => updateUrl())

/** 初始化 */
onMounted(() => {
  setupAutoSwitch()
  updateUrl()
})

/** 解除安裝 */
onBeforeUnmount(() => {
  // 元件銷燬前清除定時器
  clearSwitchTimer()
})
</script>

<template>
  <div class="relative h-full w-full overflow-hidden" :style="containerStyle">
    <transition :name="transitionName">
      <iframe
        v-if="hasIframes"
        :ref="`iframe-${currentIframeIndex}`"
        :key="`iframe-${currentIframeIndex}`"
        :style="iframeStyle"
        :src="processedUrl"
        width="100%"
        height="100%"
        class="absolute left-0 top-0 h-full w-full border-none"
      ></iframe>
    </transition>

    <!-- 有多個地址時顯示切換圓點 -->
    <div
      v-if="hasMultipleUrls"
      class="absolute bottom-10px left-1/2 z-10 flex gap-8px -translate-x-1/2"
    >
      <div
        v-for="(iframe, index) in iframeUrls"
        :key="index"
        class="h-10px w-10px cursor-pointer rounded-full transition-all duration-300"
        :class="
          currentIframeIndex === index
            ? 'bg-white shadow-[0_0_5px_rgb(255_255_255/80%)]'
            : 'bg-[rgb(255_255_255/50%)]'
        "
        @click="switchToIframe(index)"
        :title="iframe.name || `地址${index + 1}`"
      >
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
/* 切換效果：<transition> 按配置的 transitionEffect 使用下面其中一組類名 */

/* 淡入淡出 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 滑動 */
.slide-enter-active,
.slide-leave-active {
  transition: transform 0.5s;
}

.slide-enter-from {
  transform: translateX(100%);
}

.slide-leave-to {
  transform: translateX(-100%);
}

/* 縮放 */
.zoom-enter-active,
.zoom-leave-active {
  transition:
    transform 0.5s,
    opacity 0.5s;
}

.zoom-enter-from {
  opacity: 0;
  transform: scale(0.8);
}

.zoom-leave-to {
  opacity: 0;
  transform: scale(1.2);
}
</style>
