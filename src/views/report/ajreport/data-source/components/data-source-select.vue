<!-- 資料來源選擇器：下拉只列開啟、且型別可用的資料來源，值為資料來源編碼；寬度由使用方透過 class 指定 -->
<script setup lang="ts">
import type { AjDataSourceRespVO } from '@/api/report/ajreport/data-source'
import { getSimpleDataSourceList } from '@/api/report/ajreport/data-source'

defineOptions({ name: 'ReportAjDataSourceSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: string
    disabled?: boolean
    clearable?: boolean
    placeholder?: string
  }>(),
  {
    disabled: false,
    clearable: false,
    placeholder: '請選擇資料來源'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: string | undefined]
  load: [list: AjDataSourceRespVO[]] // 下拉載入完成，回傳精簡列表（含 type），使用方不必重複請求
}>()

const list = ref<AjDataSourceRespVO[]>([]) // 資料來源下拉（僅開啟項）

const selectValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

/** 格式化選中值 */
function format(value?: string) {
  const id = arguments.length > 0 ? value : props.modelValue
  const item = list.value.find((option) => option.code === id)
  return item ? `${item.name}[${item.code}]` : ''
}

/** 載入資料來源列表；已繫結的資料來源被關閉時不在下拉中，選擇框直接顯示其編碼 */
onMounted(async () => {
  list.value = await getSimpleDataSourceList()
  emit('load', list.value)
})

/** 供父元件獲取選項的顯示文字 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-model="selectValue"
    :placeholder="placeholder"
    :disabled="disabled"
    :clearable="clearable"
    filterable
  >
    <ElOption
      v-for="item in list"
      :key="item.code"
      :label="`${item.name}[${item.code}]`"
      :value="item.code"
    />
  </ElSelect>
</template>
