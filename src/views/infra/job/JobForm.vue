<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <el-form-item label="任務名稱" prop="name">
        <el-input v-model="formData.name" placeholder="請輸入任務名稱" />
      </el-form-item>
      <el-form-item label="處理器的名字" prop="handlerName">
        <el-input
          :readonly="formData.id !== undefined"
          v-model="formData.handlerName"
          placeholder="請輸入處理器的名字"
        />
      </el-form-item>
      <el-form-item label="處理器的引數" prop="handlerParam">
        <el-input v-model="formData.handlerParam" placeholder="請輸入處理器的引數" />
      </el-form-item>
      <el-form-item label="CRON 表示式" prop="cronExpression">
        <crontab v-model="formData.cronExpression" />
      </el-form-item>
      <el-form-item label="重試次數" prop="retryCount">
        <el-input
          v-model="formData.retryCount"
          placeholder="請輸入重試次數。設定為 0 時，不進行重試"
        />
      </el-form-item>
      <el-form-item label="重試間隔" prop="retryInterval">
        <el-input
          v-model="formData.retryInterval"
          placeholder="請輸入重試間隔，單位：毫秒。設定為 0 時，無需間隔"
        />
      </el-form-item>
      <el-form-item label="監控超時時間" prop="monitorTimeout">
        <el-input v-model="formData.monitorTimeout" placeholder="請輸入監控超時時間，單位：毫秒" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" @click="submitForm" :loading="formLoading">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import * as JobApi from '@/api/infra/job'

defineOptions({ name: 'JobForm' })

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const dialogTitle = ref('') // 彈窗的標題
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formType = ref('') // 表單的型別：create - 新增；update - 修改
const formData = ref({
  id: undefined,
  name: '',
  handlerName: '',
  handlerParam: '',
  cronExpression: '',
  retryCount: undefined,
  retryInterval: undefined,
  monitorTimeout: undefined
})
const formRules = reactive({
  name: [{ required: true, message: '任務名稱不能為空', trigger: 'blur' }],
  handlerName: [{ required: true, message: '處理器的名字不能為空', trigger: 'blur' }],
  cronExpression: [{ required: true, message: 'CRON 表示式不能為空', trigger: 'blur' }],
  retryCount: [{ required: true, message: '重試次數不能為空', trigger: 'blur' }],
  retryInterval: [{ required: true, message: '重試間隔不能為空', trigger: 'blur' }]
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
      formData.value = await JobApi.getJob(id)
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗

/** 提交按鈕 */
const emit = defineEmits(['success']) // 定義 success 事件，用於操作成功後的回撥
const submitForm = async () => {
  // 驗證表單
  if (!formRef) return
  const valid = await formRef.value.validate()
  if (!valid) return
  // 提交請求
  formLoading.value = true
  try {
    const data = formData.value as unknown as JobApi.JobVO
    if (formType.value === 'create') {
      await JobApi.createJob(data)
      message.success(t('common.createSuccess'))
    } else {
      await JobApi.updateJob(data)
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
    handlerName: '',
    handlerParam: '',
    cronExpression: '',
    retryCount: undefined,
    retryInterval: undefined,
    monitorTimeout: undefined
  }
  formRef.value?.resetFields()
}
</script>
