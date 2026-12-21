<template>
  <Dialog v-model="dialogVisible" title="測試">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="140px"
    >
      <el-form-item label="模板內容" prop="content">
        <Editor :model-value="formData.content" height="150px" readonly />
      </el-form-item>
      <el-form-item label="收件郵箱" prop="toMails">
        <el-input-tag
          v-model="formData.toMails"
          placeholder="請輸入收件郵箱，多個郵箱用回車分隔"
          class="!w-full"
        />
      </el-form-item>
      <el-form-item label="抄送郵箱" prop="ccMails">
        <el-input-tag
          v-model="formData.ccMails"
          placeholder="請輸入抄送郵箱，多個郵箱用回車分隔"
          class="!w-full"
        />
      </el-form-item>
      <el-form-item label="密送郵箱" prop="bccMails">
        <el-input-tag
          v-model="formData.bccMails"
          placeholder="請輸入密送郵箱，多個郵箱用回車分隔"
          class="!w-full"
        />
      </el-form-item>
      <el-form-item
        v-for="param in formData.params"
        :key="param"
        :label="'引數 {' + param + '}'"
        :prop="'templateParams.' + param"
      >
        <el-input
          v-model="formData.templateParams[param]"
          :placeholder="'請輸入 ' + param + ' 引數'"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import * as MailTemplateApi from '@/api/system/mail/template'

defineOptions({ name: 'SystemMailTemplateSendForm' })

const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formData = ref({
  content: '',
  params: {},
  toMails: [],
  ccMails: [],
  bccMails: [],
  templateCode: '',
  templateParams: new Map()
})
const formRules = reactive({
  templateCode: [{ required: true, message: '模版編號不能為空', trigger: 'blur' }],
  templateParams: {}
})
const formRef = ref() // 表單 Ref

/** 開啟彈窗 */
const open = async (id: number) => {
  dialogVisible.value = true
  resetForm()
  // 設定資料
  formLoading.value = true
  try {
    const data = await MailTemplateApi.getMailTemplate(id)
    // 設定動態表單
    formData.value.content = data.content
    formData.value.params = data.params
    formData.value.templateCode = data.code
    formData.value.templateParams = data.params.reduce((obj, item) => {
      obj[item] = '' // 給每個動態屬性賦值，避免無法讀取
      return obj
    }, {})
    formRules.templateParams = data.params.reduce((obj, item) => {
      obj[item] = { required: true, message: '引數 ' + item + ' 不能為空', trigger: 'blur' }
      return obj
    }, {})
  } finally {
    formLoading.value = false
  }
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗

/** 提交表單 */
const submitForm = async () => {
  // 校驗表單
  if (!formRef) return
  const valid = await formRef.value.validate()
  if (!valid) return
  // 提交請求
  formLoading.value = true
  try {
    const data = formData.value as MailTemplateApi.MailSendReqVO
    const logId = await MailTemplateApi.sendMail(data)
    if (logId) {
      message.success('提交傳送成功！傳送結果，見傳送日誌編號：' + logId)
    }
    dialogVisible.value = false
  } finally {
    formLoading.value = false
  }
}

/** 重置表單 */
const resetForm = () => {
  formData.value = {
    content: '',
    params: {},
    toMails: [],
    ccMails: [],
    bccMails: [],
    templateCode: '',
    templateParams: new Map()
  }
  formRules.templateParams = {}
  formRef.value?.resetFields()
}
</script>
