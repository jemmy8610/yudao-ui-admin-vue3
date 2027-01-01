<!-- 列印模板新增和編輯表單：只含基本資訊，版式與欄位繫結在設計器裡編輯，資料由呼叫方提供 -->
<script lang="ts" setup>
import type { AjPrintSaveReqVO } from '@/api/report/ajreport/print'
import type { FormInstance } from 'element-plus'

import { createPrint, getPrint, updatePrint } from '@/api/report/ajreport/print'

import { createBlankContent } from '../runtime/starter-templates'

defineOptions({ name: 'ReportAjPrintForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const isUpdate = ref(false) // 開啟時按入口編號確定，詳情未返回或載入失敗時仍按編輯處理
const title = computed(() => `${isUpdate.value ? '編輯' : '新增'}列印模板`)
const formLoading = ref(false)
const formData = ref<AjPrintSaveReqVO>({
  id: undefined,
  code: '',
  name: '',
  content: undefined,
  remark: '',
  version: undefined
})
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

/** 開啟彈窗 */
async function open(id?: number) {
  dialogVisible.value = true
  isUpdate.value = !!id
  resetForm()
  // 修改時，設定資料：帶回版本號；本彈窗只改基本資訊，版式、資料集在設計器裡改
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getPrint(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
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
    const data = formData.value
    if (isUpdate.value) {
      // 版式內容不回傳
      const { id, code, name, remark, version } = data
      await updatePrint({ id, code, name, remark, version })
      message.success('操作成功')
    } else {
      await createPrint(data)
      message.success('新增成功，可在列表點「設計」編輯版式')
    }
    dialogVisible.value = false
    // 傳送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表單 */
function resetForm() {
  formData.value = {
    id: undefined,
    code: '',
    name: '',
    content: JSON.stringify(createBlankContent(210, 297)), // 新增時生成 A4 空白畫布，紙張、版式在設計器裡編輯
    remark: '',
    version: undefined
  }
  formRef.value?.resetFields()
}

/** 供父元件開啟表單彈窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="620px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <ElFormItem label="模板編碼" prop="code">
        <ElInput
          v-model="formData.code"
          placeholder="字母、數字、下劃線、點、短橫線，建立後不可修改"
          :disabled="isUpdate"
        />
      </ElFormItem>
      <ElFormItem label="模板名稱" prop="name">
        <ElInput v-model="formData.name" placeholder="請輸入模板名稱" />
      </ElFormItem>
      <ElFormItem label="備註" prop="remark">
        <ElInput v-model="formData.remark" placeholder="請輸入備註" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">確 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
