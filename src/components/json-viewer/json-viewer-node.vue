<!-- JsonViewer 的單個節點：物件、陣列遞迴渲染子節點 -->
<script lang="ts" setup>
import { useClipboard } from '@vueuse/core'

defineOptions({ name: 'JsonViewerNode' })

const props = withDefaults(
  defineProps<{
    value: any
    name?: number | string // 物件的鍵或陣列下標，根節點沒有
    depth: number
    expandDepth: number
    copyable?: boolean
    last?: boolean // 是否同級最後一個，最後一個不加逗號
  }>(),
  {
    name: undefined,
    copyable: false,
    last: true
  }
)

const { copy, copied } = useClipboard({ legacy: true })

const isArray = computed(() => Array.isArray(props.value))
const isComplex = computed(() => props.value !== null && typeof props.value === 'object')
const entries = computed<[number | string, any][]>(() => {
  if (!isComplex.value) {
    return []
  }
  return isArray.value
    ? (props.value as any[]).map((item, index) => [index, item])
    : Object.entries(props.value)
})
const brackets = computed(() => (isArray.value ? ['[', ']'] : ['{', '}']))
const open = ref(props.depth < props.expandDepth) // 是否展開子節點
const primitive = computed(() => {
  const value = props.value
  if (typeof value === 'string') {
    return {
      text: JSON.stringify(value),
      color: 'text-[var(--el-color-success)]'
    }
  }
  if (typeof value === 'number' || typeof value === 'bigint') {
    return {
      text: String(value),
      color: 'text-[var(--el-color-warning)]'
    }
  }
  if (typeof value === 'boolean') {
    return {
      text: String(value),
      color: 'text-[var(--el-color-primary)]'
    }
  }
  // null、undefined
  return { text: String(value), color: 'text-[var(--el-color-danger)]' }
}) // 基本型別的展示文字和顏色

/** 複製當前節點的 JSON */
function handleCopy() {
  copy(isComplex.value ? JSON.stringify(props.value, null, 2) : String(props.value))
}
</script>

<template>
  <div>
    <div class="group flex items-start">
      <span
        class="inline-flex w-16px h-22px shrink-0 items-center justify-center"
        :class="{ 'cursor-pointer': isComplex && entries.length }"
        @click="open = !open"
      >
        <Icon
          v-if="isComplex && entries.length"
          icon="ep:caret-right"
          :size="12"
          class="transition-transform"
          :class="{ 'rotate-90': open }"
        />
      </span>
      <span>
        <template v-if="name !== undefined">
          <span
            :class="
              typeof name === 'number'
                ? 'text-[var(--el-text-color-secondary)]'
                : 'text-[var(--el-color-primary-dark-2)]'
            "
          >
            {{ name }}
          </span>
          <span class="mr-4px">:</span>
        </template>
        <template v-if="isComplex">
          <span class="cursor-pointer" @click="open = !open">{{ brackets[0] }}</span>
          <template v-if="!open || !entries.length">
            <span
              v-if="entries.length"
              class="cursor-pointer text-[var(--el-text-color-secondary)]"
              @click="open = true"
            >
              …
            </span>
            <span>{{ brackets[1] }}{{ last ? '' : ',' }}</span>
            <span v-if="entries.length" class="ml-8px text-[var(--el-text-color-placeholder)]">
              // {{ entries.length }} items
            </span>
          </template>
        </template>
        <template v-else>
          <span :class="primitive.color" class="whitespace-pre-wrap">{{ primitive.text }}</span>
          <span>{{ last ? '' : ',' }}</span>
        </template>
      </span>
      <span
        v-if="copyable"
        class="invisible group-hover:visible ml-8px shrink-0 cursor-pointer text-12px text-[var(--el-color-primary)]"
        @click.stop="handleCopy"
      >
        {{ copied ? '已複製' : '複製' }}
      </span>
    </div>
    <template v-if="isComplex && open && entries.length">
      <div class="pl-16px">
        <JsonViewerNode
          v-for="([key, item], index) in entries"
          :key="key"
          :value="item"
          :name="key"
          :depth="depth + 1"
          :expand-depth="expandDepth"
          :copyable="copyable"
          :last="index === entries.length - 1"
        />
      </div>
      <div class="pl-16px">{{ brackets[1] }}{{ last ? '' : ',' }}</div>
    </template>
  </div>
</template>
