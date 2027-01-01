<script lang="ts" setup>
defineOptions({ name: 'IFrame' })

const props = defineProps({
  src: { type: String, default: '' }
})
const loading = ref(true)
const frameRef = ref<HTMLIFrameElement | null>(null)
/** 載入完成：透過範本的 @load 繫結，在 iframe 建立時就註冊，不會錯過載入事件 */
const handleLoad = () => {
  loading.value = false
}
onBeforeUnmount(() => {
  if (!frameRef.value) return
  frameRef.value.src = 'about:blank'
})
watch(
  () => props.src,
  () => {
    loading.value = true
  }
)
</script>
<template>
  <div
    v-loading="loading"
    class="w-full h-[calc(100vh-var(--top-tool-height)-var(--tags-view-height)-var(--app-content-padding)-var(--app-content-padding)-2px)]"
  >
    <iframe
      ref="frameRef"
      :src="props.src"
      @load="handleLoad"
      frameborder="0"
      scrolling="auto"
      height="100%"
      width="100%"
      allowfullscreen="true"
      webkitallowfullscreen="true"
      mozallowfullscreen="true"
    ></iframe>
  </div>
</template>
