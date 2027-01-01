<!-- 圖表點選動作「彈窗」：在本頁彈窗裡用 iframe 開啟地址；地址由 useWidget 的 clickDialogUrl 給出，已限定為 http、https -->
<script lang="ts" setup>
import { Dialog } from '@/components/Dialog'

defineOptions({ name: 'ClickActionDialog' })

withDefaults(
  defineProps<{
    url?: string
  }>(),
  {
    url: ''
  }
)
const emit = defineEmits(['update:url'])
</script>

<template>
  <Dialog
    :model-value="!!url"
    title="詳情"
    width="70%"
    append-to-body
    @update:model-value="emit('update:url', '')"
  >
    <iframe :src="url" class="h-60vh w-full border-none"></iframe>
  </Dialog>
</template>
