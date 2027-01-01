<template>
  <el-select
    :model-value="modelValue"
    :placeholder="placeholder"
    :disabled="disabled"
    :loading="loading"
    class="w-full"
    filterable
    clearable
    @update:model-value="handleChange"
  >
    <el-option
      v-for="template in templateList"
      :key="template.id"
      :label="`${template.name}（${template.code}）`"
      :value="template.code"
    />
  </el-select>
</template>

<script setup lang="ts">
import { getSimpleMailTemplateList, type MailTemplateSimpleVO } from '@/api/system/mail/template'

/** 郵件範本下拉選擇器 */
defineOptions({ name: 'MailTemplateSelect' })

withDefaults(
  defineProps<{
    disabled?: boolean
    modelValue?: string
    placeholder?: string
  }>(),
  {
    disabled: false,
    modelValue: undefined,
    placeholder: '請選擇郵件範本'
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', value?: string): void
  (e: 'change', value?: string): void
}>()

const loading = ref(false)
const templateList = ref<MailTemplateSimpleVO[]>([])

const handleChange = (value?: string) => {
  emit('update:modelValue', value)
  emit('change', value)
}

const getTemplateList = async () => {
  try {
    loading.value = true
    templateList.value = (await getSimpleMailTemplateList()) || []
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  getTemplateList()
})
</script>
