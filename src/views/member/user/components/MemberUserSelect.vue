<!--
  會員選擇器：只讀輸入框 + 點選彈窗選擇

  Props:
    modelValue  — 繫結的會員 ID（v-model）
    multiple    — 是否多選
    disabled    — 是否禁用
    clearable   — 是否允許清空
    placeholder — 佔位文字
  Events:
    update:modelValue — v-model 更新
  Expose:
    reset() — 清空已選會員
-->
<template>
  <div
    v-bind="attrs"
    class="w-full"
    :class="disabled ? 'cursor-not-allowed' : 'cursor-pointer'"
    @click="handleClick"
    @mouseenter="hovering = true"
    @mouseleave="hovering = false"
  >
    <el-input
      :model-value="displayLabel"
      :placeholder="placeholder"
      :disabled="disabled"
      readonly
      :suffix-icon="suffixIcon"
    />
  </div>
  <!-- 彈窗放在輸入框外，避免彈窗點選事件觸發選擇器 -->
  <MemberUserSelectDialog ref="dialogRef" :multiple="multiple" @selected="handleSelected" />
</template>

<script setup lang="ts">
import { CircleClose, Search } from '@element-plus/icons-vue'
import * as MemberApi from '@/api/member/user'
import MemberUserSelectDialog from './MemberUserSelectDialog.vue'

defineOptions({ name: 'MemberUserSelect', inheritAttrs: false })

const attrs = useAttrs()
const props = withDefaults(
  defineProps<{
    modelValue?: number | number[] // 繫結的會員 ID
    multiple?: boolean // 是否多選
    disabled?: boolean // 是否禁用
    clearable?: boolean // 是否允許清空
    placeholder?: string // 佔位文字
  }>(),
  {
    disabled: false,
    clearable: true,
    placeholder: '請選擇會員'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const dialogRef = ref() // 彈窗 Ref
const hovering = ref(false) // 滑鼠是否懸停

// ==================== 名稱回顯 ====================
const selectedItems = ref<MemberApi.UserVO[]>([]) // 目前選中的會員
let requestId = 0

/** 目前選中的會員編號 */
const selectedIds = computed(() => {
  if (props.modelValue == null) {
    return []
  }
  return Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
})

/** 輸入框顯示文字 */
const displayLabel = computed(() => {
  return selectedIds.value
    .map((id) => selectedItems.value.find((item) => item.id === id)?.nickname || `會員 ${id}`)
    .join('、')
})

/** 是否顯示清除圖示 */
const showClear = computed(() => {
  return props.clearable && !props.disabled && hovering.value && selectedIds.value.length > 0
})

/** 字尾圖示 */
const suffixIcon = computed(() => {
  return showClear.value ? CircleClose : Search
})

/** 根據編號查詢會員資訊（用於編輯回顯） */
const resolveItemById = async (ids: number[]) => {
  const current = ++requestId
  if (ids.length === 0) {
    selectedItems.value = []
    return
  }
  // 已全部快取時，按目前編號同步快取，剔除已移除的會員，避免開啟彈窗時仍勾選
  const cachedItems = ids
    .map((id) => selectedItems.value.find((item) => item.id === id))
    .filter((item): item is MemberApi.UserVO => !!item)
  if (cachedItems.length === ids.length) {
    selectedItems.value = cachedItems
    return
  }
  try {
    const rows = await MemberApi.getUserSelectList(ids)
    if (current === requestId) {
      selectedItems.value = rows
    }
  } catch (e) {
    console.error('[MemberUserSelect] resolveItemById failed:', e)
  }
}

/** 監聽 modelValue 變化，觸發回顯 */
watch(selectedIds, (ids) => resolveItemById(ids), { immediate: true })

// ==================== 點選互動 ====================

/** 點選元件：清除或開啟彈窗 */
const handleClick = async (e: MouseEvent) => {
  if (props.disabled) {
    return
  }
  const target = e.target as HTMLElement
  if (showClear.value && target.closest('.el-input__suffix')) {
    e.stopPropagation()
    reset()
    return
  }
  await resolveItemById(selectedIds.value)
  dialogRef.value?.open(selectedItems.value)
}

/** 接收選中的會員 */
const handleSelected = (rows: MemberApi.UserVO[]) => {
  if (rows.length === 0) {
    return
  }
  selectedItems.value = rows
  emit('update:modelValue', props.multiple ? rows.map((item) => item.id!) : rows[0].id)
}

/** 重設選擇 */
const reset = () => {
  requestId++
  selectedItems.value = []
  emit('update:modelValue', props.multiple ? [] : undefined)
}
defineExpose({ reset }) // 提供 reset 方法
</script>
