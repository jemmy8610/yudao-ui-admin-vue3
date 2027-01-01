<!--
 * @Descripttion: 報表設計--報表管理
 * @Author: Devli
 * @Date: 2021-4-9 14:48:27
 * @LastEditors: qianlishi
 * @LastEditTime: 2022-05-17 17:38:44
-->
<script lang="ts" setup>
defineOptions({ name: 'ColorPicker' })

const props = withDefaults(
  defineProps<{
    value?: string
  }>(),
  {
    value: ''
  }
)
const emit = defineEmits<{
  'update:value': [colorValue: string]
  change: [colorValue: string]
}>()

const predefineColors = [
  '#ff4500',
  '#ff8c00',
  '#ffd700',
  '#90ee90',
  '#00ced1',
  '#1e90ff',
  '#c71585'
]
const colorValue = ref('')

watch(
  () => props.value,
  (val) => {
    colorValue.value = val || ''
  }
)

/** 輸入框回車或失焦、取色器選定後回傳 */
function changeColor(val) {
  colorValue.value = val || ''
  emit('update:value', colorValue.value)
  emit('change', colorValue.value)
}

/** 初始化 */
onMounted(() => {
  colorValue.value = props.value
})
</script>

<template>
  <ElInput
    clearable
    v-model="colorValue"
    placeholder="請輸入顏色"
    size="small"
    @change="changeColor"
  >
    <template #append>
      <ElColorPicker
        v-model="colorValue"
        :predefine="predefineColors"
        show-alpha
        size="small"
        @change="changeColor"
      />
    </template>
  </ElInput>
</template>
