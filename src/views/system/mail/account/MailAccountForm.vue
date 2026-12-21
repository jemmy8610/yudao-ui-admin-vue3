<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="150px"
    >
      <el-form-item label="郵箱" prop="mail">
        <el-input v-model="formData.mail" placeholder="請輸入郵箱" />
      </el-form-item>
      <el-form-item label="使用者名稱" prop="username">
        <el-input v-model="formData.username" placeholder="請輸入使用者名稱" />
      </el-form-item>
      <el-form-item label="密碼" prop="password">
        <el-input
          v-model="formData.password"
          placeholder="請輸入密碼"
          type="password"
          show-password
        />
      </el-form-item>
      <el-form-item label="SMTP 伺服器域名" prop="host">
        <el-input v-model="formData.host" placeholder="請輸入 SMTP 伺服器域名" />
      </el-form-item>
      <el-form-item label="SMTP 伺服器埠" prop="port">
        <el-input-number
          v-model="formData.port"
          placeholder="請輸入 SMTP 伺服器埠"
          :min="1"
          :max="65535"
        />
      </el-form-item>
      <el-form-item label="是否開啟 SSL">
        <el-radio-group v-model="formData.sslEnable">
          <el-radio
            v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
            :key="String(dict.value)"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="是否開啟 STARTTLS">
        <el-radio-group v-model="formData.starttlsEnable">
          <el-radio
            v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
            :key="String(dict.value)"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="SMTP 讀取超時" prop="timeout">
        <el-input-number v-model="formData.timeout" :min="0" :max="65535" />
        <span class="ml-10px text-gray-400">單位：毫秒，0 表示不限制</span>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE, getBoolDictOptions } from '@/utils/dict'
import * as MailAccountApi from '@/api/system/mail/account'

defineOptions({ name: 'SystemMailAccountForm' })

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const dialogTitle = ref('') // 彈窗的標題
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formType = ref('') // 表單的型別：create - 新增；update - 修改
const formData = ref<MailAccountApi.MailAccountVO>({
  id: undefined,
  mail: '',
  username: '',
  password: '',
  host: '',
  port: 465,
  sslEnable: true,
  starttlsEnable: false,
  timeout: 0
})
const formRules = reactive({
  mail: [
    { required: true, message: '郵箱不能為空', trigger: 'blur' },
    { type: 'email', message: '請輸入正確的郵箱格式', trigger: ['blur', 'change'] }
  ],
  username: [{ required: true, message: '使用者名稱不能為空', trigger: 'blur' }],
  password: [{ required: true, message: '密碼不能為空', trigger: 'blur' }],
  host: [{ required: true, message: 'SMTP 伺服器域名不能為空', trigger: 'blur' }],
  port: [{ required: true, message: 'SMTP 伺服器埠不能為空', trigger: 'blur' }],
  sslEnable: [{ required: true, message: '是否開啟 SSL 不能為空', trigger: 'blur' }],
  starttlsEnable: [{ required: true, message: '是否開啟 STARTTLS 不能為空', trigger: 'blur' }],
  timeout: [{ required: true, message: 'SMTP 讀取超時不能為空', trigger: 'blur' }]
})
const formRef = ref() // 表單 Ref

/** 開啟彈窗 */
const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  // 修改時，設定資料
  if (id) {
    formLoading.value = true
    try {
      formData.value = await MailAccountApi.getMailAccount(id)
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗

/** 提交表單 */
const emit = defineEmits(['success']) // 定義 success 事件，用於操作成功後的回撥
const submitForm = async () => {
  // 校驗表單
  if (!formRef) return
  const valid = await formRef.value.validate()
  if (!valid) return
  // 提交請求
  formLoading.value = true
  try {
    const data = formData.value
    if (formType.value === 'create') {
      await MailAccountApi.createMailAccount(data)
      message.success(t('common.createSuccess'))
    } else {
      await MailAccountApi.updateMailAccount(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 傳送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表單 */
const resetForm = () => {
  formData.value = {
    id: undefined,
    mail: '',
    username: '',
    password: '',
    host: '',
    port: 465,
    sslEnable: true,
    starttlsEnable: false,
    timeout: 0
  }
  formRef.value?.resetFields()
}
</script>
