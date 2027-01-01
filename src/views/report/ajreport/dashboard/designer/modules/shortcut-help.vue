<!--
  大屏設計器的快捷鍵幫助：列表來自 utils/shortcuts.ts 的 getShortcutHelp，與實際繫結的按鍵是同一份，按當前平臺顯示 ⌘ 或 Ctrl。
  由工具欄的「快捷鍵」按鈕或按 ? 開啟
-->
<script lang="ts" setup>
import { getShortcutHelp, isMacPlatform } from '../utils'

defineOptions({ name: 'AjShortcutHelp' })

defineProps<{
  modelValue?: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const mac = isMacPlatform()
const items = getShortcutHelp(mac)
</script>

<template>
  <ElDialog
    :model-value="modelValue"
    title="快捷鍵"
    width="560px"
    append-to-body
    @update:model-value="(value) => emit('update:modelValue', value)"
  >
    <div class="mb-8px text-12px text-[var(--el-text-color-secondary)]">
      當前平臺：{{ mac ? 'macOS（⌘ 為 Command 鍵）' : 'Windows / Linux' }}。
      在輸入框、下拉框裡輸入時，除儲存外的快捷鍵不生效。
    </div>
    <ElTable :data="items" size="small" border>
      <ElTableColumn prop="label" label="操作" width="150" />
      <ElTableColumn label="按鍵" width="190">
        <template #default="{ row }">
          <span class="font-mono">{{ row.keys }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn prop="note" label="說明" />
    </ElTable>
  </ElDialog>
</template>
