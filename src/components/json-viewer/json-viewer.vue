<!-- 只讀的 JSON 樹：物件、陣列可以摺疊，展開層數由 expandDepth / expanded 控制 -->
<script lang="ts" setup>
import type { JsonViewerProps } from './types'

import JsonViewerNode from './json-viewer-node.vue'

defineOptions({ name: 'JsonViewer' })

const props = withDefaults(defineProps<JsonViewerProps>(), {
  expandDepth: 1,
  expanded: false,
  copyable: false,
  boxed: false
})

/** 解析 JSON 文字：超過 15 位的數字字面量（如較長的訂單號）按原文保留為字串，溢位的數字按非法處理 */
function parseJsonText(text: string) {
  const safeText = text.replace(
    /("(?:\\.|[^"\\])*")|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
    (match, quoted?: string, number?: string) => {
      if (quoted !== undefined || !number) {
        return match
      }
      if (!Number.isFinite(Number(number))) {
        throw new SyntaxError(`Bad number ${number}`)
      }
      return number.length > 15 ? `"${number}"` : number
    }
  )
  return JSON.parse(safeText)
}

const data = computed(() => {
  if (props.value === undefined) {
    return {}
  }
  if (typeof props.value !== 'string') {
    return props.value
  }
  try {
    return parseJsonText(props.value)
  } catch {
    return props.value
  }
}) // 字串按 JSON 文字解析，不是 JSON 時原樣展示；其它值原樣展示（null、0、false 不回退成 {}），未傳時展示 {}
</script>

<template>
  <div
    class="font-mono text-13px leading-22px break-all"
    :class="{
      'border border-solid border-[var(--el-border-color)] rounded-4px p-8px': props.boxed
    }"
  >
    <JsonViewerNode
      :value="data"
      :depth="0"
      :expand-depth="props.expanded ? Infinity : props.expandDepth"
      :copyable="props.copyable"
    />
  </div>
</template>
