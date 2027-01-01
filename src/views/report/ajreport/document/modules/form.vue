<!-- 資料包表新增和編輯表單：Excel、Word、PDF 共用，基本資訊和可見範圍，設計內容在各型別設計器裡 -->
<script lang="ts" setup>
import type { AjReportSaveReqVO } from '@/api/report/ajreport/report'
import type { FormInstance } from 'element-plus'

import { UploadImg as ImageUpload } from '@/components/UploadFile'
import { createDocument, getDocument, updateDocument } from '@/api/report/ajreport/document'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'
import {
  AJ_CODE_PATTERN,
  AJ_DOCUMENT_TYPES,
  AJ_REPORT_TYPE,
  AJ_VIEW_SCOPE,
  CommonStatusEnum,
  DICT_TYPE
} from '@/utils/constants'

import { ViewScopeFormItems } from '../../components'

defineOptions({ name: 'ReportAjDocumentForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const isUpdate = ref(false) // 開啟時按入口編號確定，詳情未返回或載入失敗時仍按編輯處理
const title = computed(() => `${isUpdate.value ? '編輯' : '新增'}報表`)
const formLoading = ref(false)
const typeOptions = computed(() =>
  getStringDictOptions(DICT_TYPE.REPORT_AJ_REPORT_TYPE).filter((dict) =>
    AJ_DOCUMENT_TYPES.includes(dict.value)
  )
) // 型別下拉：只列 Excel、Word、PDF（字典裡還有大屏）

/** 建立表單初始資料 */
function createFormData(): AjReportSaveReqVO {
  return {
    id: undefined,
    code: '',
    name: '',
    groupName: '', // 分組暫不在表單展示，留空
    type: AJ_REPORT_TYPE.EXCEL,
    picUrl: '',
    description: '',
    author: '',
    status: CommonStatusEnum.ENABLE,
    version: undefined,
    viewScope: AJ_VIEW_SCOPE.ALL, // 新建預設全部可見
    viewUserIds: [],
    viewRoleIds: []
  }
}

const formData = ref<AjReportSaveReqVO>(createFormData())
const formRules = reactive({
  name: [
    { required: true, message: '請輸入報表名稱', trigger: 'blur' },
    { max: 100, message: '不超過100個字元', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '請輸入報表編碼', trigger: 'blur' },
    { max: 50, message: '不超過50個字元', trigger: 'blur' },
    { pattern: AJ_CODE_PATTERN, message: '英文字母、數字或下劃線', trigger: 'blur' }
  ],
  type: [{ required: true, message: '請選擇報表型別', trigger: 'change' }],
  author: [{ max: 512, message: '不超過512個字元', trigger: 'blur' }],
  description: [{ max: 255, message: '不超過255個字元', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 開啟彈窗 */
async function open(id?: number) {
  dialogVisible.value = true
  isUpdate.value = !!id
  resetForm()
  // 修改時，設定資料
  if (id) {
    formLoading.value = true
    try {
      const detail = await getDocument(id)
      if (!detail) {
        message.error('報表不存在')
        dialogVisible.value = false
        return
      }
      formData.value = detail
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
    // 可見範圍：選「全部」時不帶使用者、角色
    const specified = formData.value.viewScope === AJ_VIEW_SCOPE.SPECIFIED
    const data: AjReportSaveReqVO = {
      ...formData.value,
      viewUserIds: specified ? formData.value.viewUserIds : [],
      viewRoleIds: specified ? formData.value.viewRoleIds : []
    }
    if (isUpdate.value) {
      await updateDocument(data)
    } else {
      await createDocument(data)
    }
    message.success('操作成功')
    dialogVisible.value = false
    // 傳送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表單 */
function resetForm() {
  formData.value = createFormData()
  formRef.value?.resetFields()
}

/** 供父元件開啟表單彈窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="640">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElFormItem label="報表名稱" prop="name">
        <ElInput v-model="formData.name" placeholder="請輸入報表名稱" />
      </ElFormItem>
      <ElFormItem label="報表編碼" prop="code">
        <ElInput v-model="formData.code" :disabled="isUpdate" placeholder="唯一標識" />
      </ElFormItem>
      <ElFormItem label="報表型別" prop="type">
        <ElSelect
          v-model="formData.type"
          :disabled="isUpdate"
          placeholder="請選擇報表型別"
          class="!w-full"
        >
          <ElOption
            v-for="dict in typeOptions"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="製作人" prop="author">
        <ElInput v-model="formData.author" placeholder="請輸入製作人" />
      </ElFormItem>
      <ElFormItem label="描述" prop="description">
        <ElInput
          v-model="formData.description"
          type="textarea"
          :autosize="{ minRows: 2, maxRows: 4 }"
          placeholder="請輸入描述"
        />
      </ElFormItem>
      <ElFormItem label="狀態" prop="status">
        <ElRadioGroup v-model="formData.status">
          <ElRadio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="縮圖" prop="picUrl">
        <ImageUpload v-model="formData.picUrl" height="120px" width="200px" />
      </ElFormItem>
      <!-- 可見範圍：有更新許可權、能開啟這張報表的人都可以改 -->
      <ViewScopeFormItems
        v-model:view-scope="formData.viewScope"
        v-model:view-user-ids="formData.viewUserIds"
        v-model:view-role-ids="formData.viewRoleIds"
      />
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">確 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
