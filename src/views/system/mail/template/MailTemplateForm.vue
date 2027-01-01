<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" :width="800">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="140px"
    >
      <el-form-item label="信箱帳號" prop="accountId">
        <el-select v-model="formData.accountId" placeholder="請選擇信箱帳號">
          <el-option
            v-for="account in accountList"
            :key="account.id"
            :label="account.mail"
            :value="account.id!"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="範本編碼" prop="code">
        <el-input v-model="formData.code" placeholder="請輸入範本編碼" />
      </el-form-item>
      <el-form-item label="範本名稱" prop="name">
        <el-input v-model="formData.name" placeholder="請輸入範本名稱" />
      </el-form-item>
      <el-form-item label="傳送人名稱" prop="nickname">
        <el-input v-model="formData.nickname" placeholder="請輸入傳送人名稱" />
      </el-form-item>
      <el-form-item label="範本標題" prop="title">
        <el-input v-model="formData.title" placeholder="請輸入範本標題" />
      </el-form-item>
      <el-form-item label="範本內容" prop="content">
        <Editor v-model="formData.content" height="200px" />
      </el-form-item>
      <el-form-item label="開啟狀態" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import * as MailTemplateApi from '@/api/system/mail/template'
import * as MailAccountApi from '@/api/system/mail/account'
import { CommonStatusEnum } from '@/utils/constants'

defineOptions({ name: 'SystemMailTemplateForm' })

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const dialogTitle = ref('') // 彈窗的標題
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formType = ref('') // 表單的型別：create - 新增；update - 修改
const formData = ref({
  id: undefined,
  name: '',
  code: '',
  accountId: undefined,
  nickname: '',
  title: '',
  content: '',
  status: CommonStatusEnum.ENABLE
})
const formRules = reactive({
  accountId: [{ required: true, message: '信箱帳號不能為空', trigger: 'change' }],
  code: [{ required: true, message: '範本編碼不能為空', trigger: 'blur' }],
  name: [{ required: true, message: '範本名稱不能為空', trigger: 'blur' }],
  title: [{ required: true, message: '範本標題不能為空', trigger: 'blur' }],
  content: [{ required: true, message: '範本內容不能為空', trigger: 'blur' }],
  status: [{ required: true, message: '開啟狀態不能為空', trigger: 'blur' }]
})
const formRef = ref() // 表單 Ref
const accountList = ref<MailAccountApi.MailAccountVO[]>([]) // 信箱帳號列表

const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  // 修改時，設定資料
  if (id) {
    formLoading.value = true
    try {
      formData.value = await MailTemplateApi.getMailTemplate(id)
    } finally {
      formLoading.value = false
    }
  }
  // 載入信箱帳號列表
  accountList.value = await MailAccountApi.getSimpleMailAccountList()
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗

/** 提交表單 */
const emit = defineEmits(['success']) // 定義 success 事件，用於操作成功後的回撥
const submitForm = async () => {
  // 驗證表單
  if (!formRef) return
  const valid = await formRef.value.validate()
  if (!valid) return
  formLoading.value = true
  try {
    const data = formData.value as unknown as MailTemplateApi.MailTemplateVO
    if (formType.value === 'create') {
      await MailTemplateApi.createMailTemplate(data)
      message.success(t('common.createSuccess'))
    } else {
      await MailTemplateApi.updateMailTemplate(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 傳送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重設表單 */
const resetForm = () => {
  formData.value = {
    id: undefined,
    name: '',
    code: '',
    accountId: undefined,
    nickname: '',
    title: '',
    content: '',
    status: CommonStatusEnum.ENABLE
  }
  formRef.value?.resetFields()
}
</script>
