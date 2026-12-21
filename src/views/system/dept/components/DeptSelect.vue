<template>
  <el-tree-select
    :model-value="modelValue"
    :data="deptTree"
    :props="defaultProps"
    :multiple="multiple"
    :disabled="disabled"
    :clearable="clearable"
    :filterable="filterable"
    :loading="loading"
    :placeholder="placeholder"
    check-strictly
    node-key="id"
    :render-after-expand="false"
    @update:model-value="handleChange"
  />
</template>

<script lang="ts" setup>
import { parseId, isIdType } from '@/utils/id'

import * as DeptApi from '@/api/system/dept'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'DeptSelect' })

withDefaults(
  defineProps<{
    modelValue?: number | number[]
    multiple?: boolean
    disabled?: boolean
    clearable?: boolean
    filterable?: boolean
    placeholder?: string
  }>(),
  {
    multiple: false,
    disabled: false,
    clearable: true,
    filterable: true,
    placeholder: '請選擇部門'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const deptTree = ref<Tree[]>([]) // 部門樹
const loading = ref(false) // 部門樹的載入中

/** 選中變化 */
const handleChange = (value: unknown) => {
  if (Array.isArray(value)) {
    emit('update:modelValue', value.map(parseId).filter(isIdType))
    return
  }
  emit('update:modelValue', parseId(value))
}

/** 獲得部門樹 */
const getDeptTree = async () => {
  loading.value = true
  try {
    deptTree.value = handleTree(await DeptApi.getSimpleDeptList())
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDeptTree()
})
</script>
