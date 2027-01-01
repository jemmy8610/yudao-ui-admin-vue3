<!-- 系統角色選擇器：純下拉，前端過濾（支援 name / code） -->
<template>
  <el-select
    v-model="selectValue"
    :placeholder="placeholder"
    :disabled="disabled"
    :clearable="clearable"
    :multiple="multiple"
    filterable
    :filter-method="handleFilter"
    class="!w-1/1"
    @change="handleChange"
  >
    <el-option v-for="item in filteredList" :key="item.id" :label="item.name" :value="item.id">
      <div class="flex items-center gap-8px">
        <span>{{ item.name }}</span>
        <el-tag v-if="item.code" size="small" type="info" class="ml-4px">
          {{ item.code }}
        </el-tag>
      </div>
    </el-option>
  </el-select>
</template>

<script setup lang="ts">
import { getSimpleRoleList, RoleVO } from '@/api/system/role'

defineOptions({ name: 'RoleSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[]
    disabled?: boolean
    clearable?: boolean
    multiple?: boolean
    placeholder?: string
  }>(),
  {
    disabled: false,
    clearable: true,
    multiple: false,
    placeholder: '請選擇角色'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  change: [item: RoleVO | RoleVO[] | undefined]
}>()

const allList = ref<RoleVO[]>([])
const filteredList = ref<RoleVO[]>([])

const selectValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

/** 前端過濾（name + code） */
const handleFilter = (query: string) => {
  if (!query) {
    filteredList.value = allList.value
    return
  }
  const keyword = query.toLowerCase()
  filteredList.value = allList.value.filter(
    (item) =>
      item.name?.toLowerCase().includes(keyword) || item.code?.toLowerCase().includes(keyword)
  )
}

/** 選中變化 */
const handleChange = (val: number | number[] | undefined) => {
  if (Array.isArray(val)) {
    emit('change', allList.value.filter((o) => val.includes(o.id!)))
    return
  }
  const item = allList.value.find((o) => o.id === val)
  emit('change', item)
}

/** 載入角色列表 */
onMounted(async () => {
  allList.value = await getSimpleRoleList()
  filteredList.value = allList.value
})
</script>
