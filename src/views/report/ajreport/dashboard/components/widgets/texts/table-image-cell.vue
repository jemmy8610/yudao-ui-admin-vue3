<!--
  表格元件 widgetTable 圖片列的單元格：值按可信地址規則（見 imageUrl.ts）顯示為圖片，在單元格內等比縮放。
  空值顯示「-」；地址不可信、載入失敗分別顯示文字，懸浮顯示原值。地址變化（翻頁、重新整理）後重新載入
-->
<script lang="ts" setup>
import { isEmptyImageValue, toTrustedImageUrl } from './image-url'

defineOptions({ name: 'TableImageCell' })

const props = withDefaults(
  defineProps<{
    value?: any
    alt?: string // 列名，作為圖片的替代文字
  }>(),
  {
    alt: ''
  }
)

const STATE_TEXT = { empty: '-', invalid: '圖片地址無效', failed: '圖片載入失敗' }

const failed = ref(false) // 當前地址載入失敗
const src = computed(() => toTrustedImageUrl(props.value))
const state = computed(() => {
  if (isEmptyImageValue(props.value)) {
    return 'empty'
  }
  if (!src.value) {
    return 'invalid'
  }
  return failed.value ? 'failed' : 'image'
})
const title = computed(() => (isEmptyImageValue(props.value) ? undefined : String(props.value)))

watch(src, () => {
  failed.value = false
})
</script>

<template>
  <span v-if="state !== 'image'" class="truncate opacity-60" :title="title">
    {{ STATE_TEXT[state] }}
  </span>
  <img
    v-else
    class="block max-h-full max-w-full object-contain"
    :src="src"
    :alt="alt"
    :title="title"
    loading="lazy"
    @error="failed = true"
  />
</template>
