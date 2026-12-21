<!--
  系統使用者選擇器 V2：只讀輸入框 + 點選彈窗選擇

  對齊 MdVendorSelect 架構模式

  互動：顯示為只讀 el-input，點選開啟彈窗進行選擇
  Props:
    modelValue  — 繫結的使用者 ID（v-model）
    defaultCurrentUser — 預設選中當前使用者
    multiple    — 預設 false
    disabled    — 是否禁用
    disabledIds — 禁用的使用者 ID
    clearable   — 是否允許清空（滑鼠懸停時顯示清除圖示）
    placeholder — 佔位文字
    deptId      — 部門 ID
  Events:
    update:modelValue — v-model 更新
    change(item | items)      — 選中使用者變化時觸發，傳遞完整 UserVO（清空時為 undefined | []）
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
    <el-tooltip :disabled="selectedItems.length === 0" placement="top" :show-after="500">
      <template #content>
        <div v-if="selectedItems.length > 0" class="flex gap-[10px]">
          <div v-for="selectedItem in selectedItems" :key="selectedItem.id" class="leading-6">
            <div>使用者名稱：{{ selectedItem.username }}</div>
            <div>使用者暱稱：{{ selectedItem.nickname }}</div>
            <div>部門：{{ (selectedItem as any).deptName || '-' }}</div>
            <div>手機號碼：{{ selectedItem.mobile || '-' }}</div>
          </div>
        </div>
      </template>
      <el-input
        :model-value="displayLabel"
        :placeholder="placeholder"
        :disabled="disabled"
        readonly
        :suffix-icon="suffixIcon"
        :class="disabled ? 'is-select-disabled' : 'is-select-clickable'"
      />
    </el-tooltip>
  </div>
  <!-- 彈窗必須放在 div 外部，否則彈窗內的點選事件會冒泡到 div 觸發 handleClick -->
  <!-- Dialog append-to-body 即可-->
  <UserSelectDialogV2
    ref="dialogRef"
    :multiple="multiple"
    :deptId="deptId"
    @selected="handleSelected"
  />
</template>

<script setup lang="ts">
import * as UserApi from '@/api/system/user'
import { Search, CircleClose } from '@element-plus/icons-vue'
import UserSelectDialogV2 from './UserSelectDialogV2.vue'
import { useUserStoreWithOut } from '@/store/modules/user'

// 元件有兩個根節點（div + Dialog），Vue 不會自動繼承 attrs；
// 手動透傳到外層 div，確保父元件傳入的 class / style 等生效
const attrs = useAttrs()

defineOptions({ name: 'UserSelectV2', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[] // 繫結的使用者 ID
    defaultCurrentUser?: boolean // 預設選中當前使用者
    multiple?: boolean // 是否多選
    disabled?: boolean // 是否禁用
    disabledIds?: number[] // 禁用的使用者 ID
    clearable?: boolean // 是否允許清空
    placeholder?: string // 佔位文字
    deptId?: number // 部門 ID
  }>(),
  {
    defaultCurrentUser: false,
    disabled: false,
    clearable: true,
    placeholder: '請選擇使用者'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  change: [item: UserApi.UserVO | UserApi.UserVO[] | undefined]
}>()

const dialogRef = ref() // 彈窗 Ref
const hovering = ref(false) // 滑鼠是否懸停

// ==================== 名稱回顯 ====================
const selectedItems = ref<UserApi.UserVO[]>([]) // 當前選中的使用者

/** 輸入框顯示文字：展示使用者暱稱，保持簡潔 */
const displayLabel = computed(() => {
  return selectedItems.value.map((item) => item.nickname || item.username).join('、')
})

/** 是否顯示清除圖示 */
const showClear = computed(() => {
  return props.clearable && !props.disabled && hovering.value && props.modelValue != null
})

/** 字尾圖示：懸停且有值時顯示清除，否則顯示搜尋 */
const suffixIcon = computed(() => {
  return showClear.value ? CircleClose : Search
})

/** 根據 ID 查詢使用者資訊（用於編輯回顯） */
const resolveItemById = async (id: number | number[] | undefined) => {
  if (id === null || id === undefined) {
    selectedItems.value = []
    return
  }
  const ids: number[] = Array.isArray(id) ? id : [id]
  if (
    selectedItems.value.length === ids.length &&
    selectedItems.value.every((item) => ids.includes(item.id))
  ) {
    return
  }
  try {
    selectedItems.value = await UserApi.getUserList(ids)
  } catch (e) {
    console.error('[UserSelectV2] resolveItemById failed:', e)
  }
}

/** 監聽 modelValue 變化，觸發回顯 */
watch(
  () => props.modelValue,
  (val) => {
    resolveItemById(val)
  },
  { deep: true, immediate: true }
)

// ==================== 點選互動 ====================

/** 點選元件：清除或開啟彈窗 */
const handleClick = (e: MouseEvent) => {
  if (props.disabled) {
    return
  }
  // 點選清除圖示：清空選中
  const target = e.target as HTMLElement
  if (showClear.value && target.closest('.el-input__suffix')) {
    e.stopPropagation()
    selectedItems.value = []
    if (props.multiple) {
      emit('update:modelValue', [])
      emit('change', [])
    } else {
      emit('update:modelValue', undefined)
      emit('change', undefined)
    }
    return
  }
  // 開啟彈窗，傳入當前選中 ID 用於預選高亮
  const selectedIds = props.multiple
    ? props.modelValue || []
    : props.modelValue !== null && props.modelValue !== undefined
      ? [props.modelValue]
      : []
  dialogRef.value.open(selectedIds, props.disabledIds)
}

/** 彈窗選中回撥 */
const handleSelected = (rows: UserApi.UserVO[]) => {
  if (!rows || rows.length === 0) {
    return
  }
  selectedItems.value = rows
  if (props.multiple) {
    emit(
      'update:modelValue',
      rows.map((item) => item.id)
    )
    emit('change', rows)
  } else {
    const item = rows[0]
    emit('update:modelValue', item.id)
    emit('change', item)
  }
}

/** 檢查是否有有效的預設值 */
const hasValidPresetValue = (): boolean => {
  const value = props.modelValue as any
  if (value === undefined || value === null || value === '') {
    return false
  }
  if (Array.isArray(value)) {
    return value.length > 0
  }
  return true
}

onMounted(() => {
  /** 預設選中當前使用者 */
  if (props.defaultCurrentUser && !hasValidPresetValue()) {
    const userStore = useUserStoreWithOut()
    const user = userStore.getUser
    const currentUserId = user?.id
    if (currentUserId) {
      if (props.multiple) {
        emit('update:modelValue', [currentUserId])
      } else {
        emit('update:modelValue', currentUserId)
      }
    }
  }
})
</script>

<style lang="scss" scoped>
/* :deep 用於穿透 el-input 內部元素的 cursor 樣式，UnoCSS 無法直接處理元件內部 DOM */
.is-select-clickable {
  :deep(.el-input__wrapper),
  :deep(.el-input__inner) {
    cursor: pointer;
  }
}

.is-select-disabled {
  :deep(.el-input__wrapper),
  :deep(.el-input__inner) {
    cursor: not-allowed;
  }
}
</style>
