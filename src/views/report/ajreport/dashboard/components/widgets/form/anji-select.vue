<!--
  AJ-Report components/AnjiPlus/anji-select.vue 的最小移植，僅保留 widgetSelect 用到的“本地選項”能力：
  value（v-model:value）、placeholder、localOptions、label、option、clearable。
  遠端資料（url / dictCode）、多選、allowCreate 等 widgetSelect 沒用到的能力未移植。
-->
<script lang="ts" setup>
defineOptions({ name: 'AnjiSelect' })

const props = withDefaults(
  defineProps<{
    value?: any
    placeholder?: any
    label?: string
    option?: string
    localOptions?: any
    clearable?: boolean
  }>(),
  {
    label: 'text',
    option: 'id',
    clearable: true
  }
)
const emit = defineEmits<{
  'update:value': [value: any]
  change: [value: any, optionItem: unknown]
}>()

const options = computed(() => props.localOptions)
const selectValue = ref<string | null>(null)

watch(
  () => props.value,
  (val) => {
    selectValue.value = val != null ? val + '' : ''
  },
  { immediate: true }
)

/** 選中後回傳值，並帶上對應的選項 */
function change(value) {
  emit('update:value', value)
  // 根據當前值，找出對應的選項
  const optionItem = Object.values(options.value || {}).find(
    (item: any) => item[props.option] == value
  )
  emit('change', value, optionItem)
}

/** 根據使用者配置的label，生成對應的標籤 */
function getItemLabel(item, label: string) {
  if (label.indexOf('${') < 0) {
    return item[label]
  }
  const reg = /\$\{[a-zA-Z0-9]*\}/g
  const list = label.match(reg)!
  let result = label
  for (let i = 0; i < list.length; i++) {
    const sub = list[i]
    const key = sub.replace('${', '').replace('}', '')
    result = result.replace(sub, item[key])
  }
  return result
}
</script>

<template>
  <div>
    <ElSelect
      v-model="selectValue"
      :clearable="clearable"
      filterable
      class="filter-item !w-full"
      :placeholder="placeholder"
      @change="change"
    >
      <ElOption
        v-for="(item, index) in options"
        :key="index"
        :label="getItemLabel(item, label)"
        :value="item[option] + ''"
      />
    </ElSelect>
  </div>
</template>
