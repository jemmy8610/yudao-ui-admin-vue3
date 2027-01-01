<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-form-item label="資料來源名稱" prop="name">
        <el-input v-model="formData.name" placeholder="請輸入引數名稱" />
      </el-form-item>
      <el-form-item label="資料來源連線" prop="url">
        <el-input v-model="formData.url" placeholder="請輸入資料來源連線" />
      </el-form-item>
      <el-form-item label="使用者名稱" prop="username">
        <el-input v-model="formData.username" placeholder="請輸入使用者名稱" />
      </el-form-item>
      <el-form-item label="密碼" prop="password">
        <el-input v-model="formData.password" placeholder="請輸入密碼" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import * as DataSourceConfigApi from '@/api/infra/dataSourceConfig'

defineOptions({ name: 'InfraDataSourceConfigForm' })

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const dialogTitle = ref('') // 彈窗的標題
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formType = ref('') // 表單的型別：create - 新增；update - 修改
const formData = ref<DataSourceConfigApi.DataSourceConfigVO>({
  id: undefined,
  name: '',
  url: '',
  username: '',
  password: ''
})
const formRules = reactive({
  name: [{ required: true, message: '資料來源名稱不能為空', trigger: 'blur' }],
  url: [{ required: true, message: '資料來源連線不能為空', trigger: 'blur' }],
  username: [{ required: true, message: '使用者名稱不能為空', trigger: 'blur' }],
  password: [{ required: true, message: '密碼不能為空', trigger: 'blur' }]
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
      formData.value = await DataSourceConfigApi.getDataSourceConfig(id)
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗

/** 提交表單 */
const emit = defineEmits(['success']) // 定義 success 事件，用於操作成功後的回撥
const submitForm = async () => {
  // 驗證表單
  if (!formRef) return
  const valid = await formRef.value.validate()
  if (!valid) return
  // 提交請求
  formLoading.value = true
  try {
    const data = formData.value as DataSourceConfigApi.DataSourceConfigVO
    if (formType.value === 'create') {
      await DataSourceConfigApi.createDataSourceConfig(data)
      message.success(t('common.createSuccess'))
    } else {
      await DataSourceConfigApi.updateDataSourceConfig(data)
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
    url: '',
    username: '',
    password: ''
  }
  formRef.value?.resetFields()
}
</script>
