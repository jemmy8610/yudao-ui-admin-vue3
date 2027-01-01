<!--
 * 查詢引數的一個控制元件（上游跟進 UP-F01、AF.01、AF.02）：Excel 檢視器（含匿名分享）共用。
 * 按檢視設定的控制元件型別顯示日期、日期時間、下拉（字典或固定選項，可多選）、數字或文字；沒有設定時為文字框，同舊報表。
 * 值的格式不變：日期為 YYYY-MM-DD、日期時間為 YYYY-MM-DD HH:mm:ss；數字框的值仍是文字（0 原樣提交），
 * 多選為陣列，由呼叫方按英文逗號拼接後提交
 !-->
<script lang="ts" setup>
import type { AjExcelParamConfig } from '../../components/view-config'
import { AJ_EXCEL_PARAM_TYPE } from '@/utils/constants'

defineOptions({ name: 'AjQueryParamField' })

defineProps({
  modelValue: {
    // null（模板已有的 NULL、清空的日期）、undefined 不做型別檢查
    type: [String, Number, Array] as PropType<any>,
    default: undefined
  },
  config: {
    type: Object as PropType<AjExcelParamConfig | undefined>,
    default: undefined
  },
  size: {
    type: String as PropType<'' | 'default' | 'small' | 'large'>,
    default: 'default'
  },
  widthClass: {
    type: String,
    default: '!w-full'
  },
  placeholder: {
    type: String,
    default: ''
  }
})

const emit = defineEmits<{ 'update:modelValue': [value: any] }>()
</script>

<template>
  <ElDatePicker
    v-if="
      config?.type === AJ_EXCEL_PARAM_TYPE.DATE || config?.type === AJ_EXCEL_PARAM_TYPE.DATETIME
    "
    :model-value="modelValue"
    :class="widthClass"
    :type="config.type"
    :value-format="config.type === AJ_EXCEL_PARAM_TYPE.DATE ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss'"
    :size="size"
    :placeholder="placeholder"
    @update:model-value="emit('update:modelValue', $event)"
  />
  <ElSelect
    v-else-if="config?.type === AJ_EXCEL_PARAM_TYPE.SELECT && config.options"
    :model-value="modelValue"
    :class="widthClass"
    :multiple="!!config.multiple"
    :size="size"
    :placeholder="placeholder"
    collapse-tags
    clearable
    filterable
    @update:model-value="emit('update:modelValue', $event)"
  >
    <ElOption
      v-for="option in config.options"
      :key="option.value"
      :label="option.label"
      :value="option.value"
    />
  </ElSelect>
  <ElInput
    v-else
    :model-value="modelValue"
    :class="widthClass"
    :type="config?.type === AJ_EXCEL_PARAM_TYPE.NUMBER ? 'number' : 'text'"
    :size="size"
    :placeholder="placeholder"
    clearable
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>
