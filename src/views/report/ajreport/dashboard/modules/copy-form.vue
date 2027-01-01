<script lang="ts" setup>
import type { AjReportCopyReqVO, AjReportRespVO } from '@/api/report/ajreport/report'
import type { FormInstance } from 'element-plus'

import { copyDashboard } from '@/api/report/ajreport/dashboard'
import { AJ_CODE_PATTERN } from '@/utils/constants'

defineOptions({ name: 'ReportAjDashboardCopyForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<AjReportCopyReqVO>({ id: 0, name: '', code: '' })
const formRules = reactive({
  name: [
    { required: true, message: '請輸入報表名稱', trigger: 'blur' },
    { max: 100, message: '不超過100個字元', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '請輸入報表編碼', trigger: 'blur' },
    { max: 50, message: '不超過50個字元', trigger: 'blur' },
    { pattern: AJ_CODE_PATTERN, message: '英文字母、數字或下劃線', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()

/** 開啟彈窗：新編碼預設為「原編碼_copy」，可以改；不截斷，超過 50 個字元時按表單規則提示 */
async function open(row: AjReportRespVO) {
  formData.value = { id: row.id!, name: row.name, code: `${row.code}_copy` }
  dialogVisible.value = true
  await nextTick()
  formRef.value?.clearValidate()
}

/** 提交表單 */
async function submitForm() {
  // 校驗表單
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交請求
    await copyDashboard(formData.value)
    message.success('複製成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父元件開啟表單彈窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="大屏--複製" width="480" :fullscreen="false">
    <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="100px">
      <ElFormItem label="報表名稱" prop="name">
        <ElInput v-model="formData.name" placeholder="請輸入報表名稱" />
      </ElFormItem>
      <ElFormItem label="報表編碼" prop="code">
        <ElInput v-model="formData.code" placeholder="請輸入報表編碼" />
      </ElFormItem>
      <div class="pl-100px text-12px text-[var(--el-text-color-secondary)]">
        複製基本資訊、可見範圍和設計內容，不復制分享
      </div>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">保 存</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
