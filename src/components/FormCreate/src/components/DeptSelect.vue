<!-- 部門選擇器 - 樹形結構顯示 -->
<template>
  <el-tree-select
    v-model="selectedValue"
    class="w-1/1"
    :data="deptTree"
    :props="treeProps"
    :multiple="multiple"
    :disabled="disabled"
    :placeholder="placeholder || '請選擇部門'"
    :check-strictly="true"
    :filterable="true"
    :filter-node-method="filterNode"
    :clearable="true"
    :render-after-expand="false"
    node-key="id"
    @change="handleChange"
  />
</template>

<script lang="ts" setup>
import { isIdType, parseId } from '@/utils/id'

import { handleTree } from '@/utils/tree'
import { getSimpleDeptList, type DeptVO } from '@/api/system/dept'
import { useUserStoreWithOut } from '@/store/modules/user'

defineOptions({ name: 'DeptSelect' })

// 接受父元件引數
interface Props {
  modelValue?: number | string | number[] | string[]
  multiple?: boolean
  returnType?: 'id' | 'name'
  defaultCurrentDept?: boolean
  disabled?: boolean
  placeholder?: string
  formCreateInject?: any
}

const props = withDefaults(defineProps<Props>(), {
  multiple: false,
  returnType: 'id',
  defaultCurrentDept: false,
  disabled: false,
  placeholder: ''
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: number | string | number[] | string[] | undefined): void
}>()

// 樹形選擇器配置
const treeProps = {
  label: 'name',
  value: 'id',
  children: 'children'
}

// 部門樹形資料
const deptTree = ref<any[]>([])
// 原始部門列表（用於 returnType='name' 時查詢名稱）
const deptList = ref<DeptVO[]>([])
// 目前選中值
const selectedValue = ref<number | string | number[] | string[] | undefined>()

// 載入部門樹形資料
const loadDeptTree = async () => {
  try {
    const data = await getSimpleDeptList()
    deptList.value = data
    deptTree.value = handleTree(data)
  } catch (error) {
    console.warn('載入部門資料失敗:', error)
    deptTree.value = []
  }
}

// 根據 ID 取得部門名稱
const getDeptNameById = (id?: number): string | undefined => {
  const dept = deptList.value.find((item) => item.id === id)
  return dept?.name
}

// 根據名稱取得部門 ID
const getDeptIdByName = (name: string): number | undefined => {
  const dept = deptList.value.find((item) => item.name === name)
  return dept?.id
}

// 處理選中值變化
const handleChange = (value: number | number[] | undefined) => {
  if (value === undefined || value === null) {
    emit('update:modelValue', props.multiple ? [] : undefined)
    return
  }

  // 根據 returnType 決定返回值型別
  if (props.returnType === 'name') {
    if (props.multiple && Array.isArray(value)) {
      const names = value.map((id) => getDeptNameById(id)).filter(Boolean) as string[]
      emit('update:modelValue', names)
    } else if (!props.multiple && isIdType(value)) {
      const name = getDeptNameById(parseId(value))
      emit('update:modelValue', name)
    }
  } else {
    emit('update:modelValue', value)
  }
}

// 樹節點過濾方法（支援搜尋過濾）
const filterNode = (value: string, data: any) => {
  if (!value) return true
  return data.name.includes(value)
}

// 監聽 modelValue 變化，同步到內部選中值
watch(
  () => props.modelValue,
  (newValue) => {
    if (newValue === undefined || newValue === null) {
      selectedValue.value = props.multiple ? [] : undefined
      return
    }

    // 如果 returnType 是 'name'，需要將名稱轉換為 ID 用於樹選擇器顯示
    if (props.returnType === 'name') {
      if (props.multiple && Array.isArray(newValue)) {
        const ids = (newValue as string[])
          .map((name) => getDeptIdByName(name))
          .filter(Boolean) as number[]
        selectedValue.value = ids
      } else if (!props.multiple && typeof newValue === 'string') {
        const id = getDeptIdByName(newValue)
        selectedValue.value = id
      }
    } else {
      selectedValue.value = newValue as number | number[]
    }
  },
  { immediate: true }
)

// 檢查是否有有效的預設值
const hasValidPresetValue = (): boolean => {
  const value = props.modelValue
  if (value === undefined || value === null || value === '') {
    return false
  }
  if (Array.isArray(value)) {
    return value.length > 0
  }
  return true
}

// 是否處於表單設計器中：FcDesigner 會向其內部元件 provide('designer')，執行時表單無此注入
const designerCtx = inject('designer', null)

// 設定預設值（目前使用者部門）
const setDefaultValue = () => {
  // 僅當 defaultCurrentDept 為 true 時處理
  if (!props.defaultCurrentDept) return

  // 表單設計器中不設定動態預設值：否則 emit 出去的值會被設計器雙向繫結回寫到 rule.value，
  // 隨表單設計持久化後，執行時其他使用者會拿到這個被汙染的固定值，導致預設部門不再跟隨目前登入使用者。
  // 僅在「執行時」才設定. 不過會導致表單設計器預覽時，無法看到預設值
  if (designerCtx !== null) return

  // 已有預設值則保留（優先順序高於預設目前部門）：用於審批迴顯時保留發起人填寫的真實值
  if (hasValidPresetValue()) return

  // 取得目前使用者的部門 ID
  const userStore = useUserStoreWithOut()
  const user = userStore.getUser
  const deptId = user?.deptId

  // 處理 deptId 為空或 0 的邊界情況
  if (!deptId || deptId === 0) return

  // 根據多選模式決定預設值格式
  const defaultValue = props.multiple ? [deptId] : deptId
  emit('update:modelValue', defaultValue)
}

// 元件掛載時載入資料並設定預設值
onMounted(async () => {
  await loadDeptTree()
  // 資料載入完成後設定預設值
  setDefaultValue()
})
</script>
