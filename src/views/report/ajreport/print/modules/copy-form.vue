<!-- 複製列印模板：版式內容同源，使用新編碼、新名稱 -->
<script lang="ts" setup>
import type { AjReportRespVO } from '@/api/report/ajreport/report'
import type { FormInstance } from 'element-plus'

import { copyPrint } from '@/api/report/ajreport/print'

defineOptions({ name: 'ReportAjPrintCopyForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const sourceName = ref('')
const formData = ref({ id: 0, code: '', name: '' })
const formRules = reactive({
  code: [
    { required: true, message: '模板編碼不能為空', trigger: 'blur' },
    {
      pattern: /^[A-Za-z0-9_.-]+$/,
      message: '只能包含字母、數字、下劃線、點、短橫線',
      trigger: 'blur'
    },
    { max: 50, message: '長度不能超過 50', trigger: 'blur' }
  ],
  name: [
    { required: true, message: '模板名稱不能為空', trigger: 'blur' },
    { max: 100, message: '長度不能超過 100', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()

/** 開啟彈窗：row 是列印分頁的列表行（共用 AjReportRespVO），只用編號、編碼、名稱 */
function open(row: AjReportRespVO) {
  dialogVisible.value = true
  sourceName.value = `${row.name}（${row.code}）`
  formData.value = { id: row.id!, code: `${row.code}_copy`, name: `${row.name}（副本）` }
}

/** 提交表單 */
async function submitForm() {
  // 校驗表單
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交請求
  formLoading.value = true
  try {
    await copyPrint(formData.value)
    message.success('複製成功')
    dialogVisible.value = false
    // 傳送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父元件開啟表單彈窗 */
defineExpose({ open })
</script>

<template>
  <Dialog title="複製列印模板" v-model="dialogVisible" width="520px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="90px"
      v-loading="formLoading"
    >
      <ElFormItem label="源模板">
        <span>{{ sourceName }}</span>
      </ElFormItem>
      <ElFormItem label="新編碼" prop="code">
        <ElInput v-model="formData.code" placeholder="字母、數字、下劃線、點、短橫線" />
      </ElFormItem>
      <ElFormItem label="新名稱" prop="name">
        <ElInput v-model="formData.name" placeholder="請輸入新名稱" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">確 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
