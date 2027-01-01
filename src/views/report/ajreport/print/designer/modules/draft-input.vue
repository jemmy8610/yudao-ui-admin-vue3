<!-- 屬性文字框：輸入只改本地草稿，失焦、回車或清空（change）時才提交；外部值變化（切換選中、撤銷）時同步草稿。
     只綁 :model-value 的 el-input 會在每次輸入後被重置回原值，改不動 -->
<script lang="ts" setup>
defineOptions({ name: 'PrintDraftInput', inheritAttrs: false })

const props = defineProps<{ value?: string | number | null }>()
const emit = defineEmits<{ change: [value: string] }>()

/** 轉成文字：null、undefined 為空串 */
function toText(value: unknown) {
  return value === undefined || value === null ? '' : String(value)
}

const draft = ref(toText(props.value))
watch(
  () => props.value,
  (value) => (draft.value = toText(value))
)
</script>

<template>
  <ElInput v-model="draft" v-bind="$attrs" @change="(text) => emit('change', text)" />
</template>
