<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="130px"
    >
      <el-form-item label="配置名" prop="name">
        <el-input v-model="formData.name" placeholder="請輸入配置名" />
      </el-form-item>
      <el-form-item label="備註" prop="remark">
        <el-input v-model="formData.remark" placeholder="請輸入備註" />
      </el-form-item>
      <el-form-item label="儲存器" prop="storage">
        <el-select
          v-model="formData.storage"
          :disabled="formData.id !== undefined"
          placeholder="請選擇儲存器"
        >
          <el-option
            v-for="dict in getDictOptions(DICT_TYPE.INFRA_FILE_STORAGE)"
            :key="dict.value"
            :label="dict.label"
            :value="parseInt(dict.value)"
          />
        </el-select>
      </el-form-item>
      <!-- DB -->
      <!-- Local / FTP / SFTP -->
      <el-form-item
        v-if="formData.storage >= 10 && formData.storage <= 12"
        label="基礎路徑"
        prop="config.basePath"
      >
        <el-input v-model="formData.config.basePath" placeholder="請輸入基礎路徑" />
      </el-form-item>
      <el-form-item
        v-if="formData.storage >= 11 && formData.storage <= 12"
        label="主機地址"
        prop="config.host"
      >
        <el-input v-model="formData.config.host" placeholder="請輸入主機地址" />
      </el-form-item>
      <el-form-item
        v-if="formData.storage >= 11 && formData.storage <= 12"
        label="主機埠"
        prop="config.port"
      >
        <el-input-number v-model="formData.config.port" :min="0" placeholder="請輸入主機埠" />
      </el-form-item>
      <el-form-item
        v-if="formData.storage >= 11 && formData.storage <= 12"
        label="使用者名稱"
        prop="config.username"
      >
        <el-input v-model="formData.config.username" placeholder="請輸入密碼" />
      </el-form-item>
      <el-form-item
        v-if="formData.storage >= 11 && formData.storage <= 12"
        label="密碼"
        prop="config.password"
      >
        <el-input v-model="formData.config.password" placeholder="請輸入密碼" />
      </el-form-item>
      <el-form-item v-if="formData.storage === 11" label="連線模式" prop="config.mode">
        <el-radio-group v-model="formData.config.mode">
          <el-radio key="Active" value="Active">主動模式</el-radio>
          <el-radio key="Passive" value="Passive">被動模式</el-radio>
        </el-radio-group>
      </el-form-item>
      <!-- S3 -->
      <el-form-item v-if="formData.storage === 20" label="節點地址" prop="config.endpoint">
        <el-input v-model="formData.config.endpoint" placeholder="請輸入節點地址" />
      </el-form-item>
      <el-form-item v-if="formData.storage === 20" label="儲存 bucket" prop="config.bucket">
        <el-input v-model="formData.config.bucket" placeholder="請輸入 bucket" />
      </el-form-item>
      <el-form-item v-if="formData.storage === 20" label="accessKey" prop="config.accessKey">
        <el-input v-model="formData.config.accessKey" placeholder="請輸入 accessKey" />
      </el-form-item>
      <el-form-item v-if="formData.storage === 20" label="accessSecret" prop="config.accessSecret">
        <el-input v-model="formData.config.accessSecret" placeholder="請輸入 accessSecret" />
      </el-form-item>
      <el-form-item
        v-if="formData.storage === 20"
        label="是否 Path Style"
        prop="config.enablePathStyleAccess"
      >
        <el-radio-group v-model="formData.config.enablePathStyleAccess">
          <el-radio key="true" :value="true">啟用</el-radio>
          <el-radio key="false" :value="false">禁用</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item
        v-if="formData.storage === 20"
        label="公開訪問"
        prop="config.enablePublicAccess"
      >
        <el-radio-group v-model="formData.config.enablePublicAccess">
          <el-radio key="true" :value="true">公開</el-radio>
          <el-radio key="false" :value="false">私有</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="formData.storage === 20" label="區域">
        <!-- 選填，無需引數驗證 -->
        <el-input v-model="formData.config.region" placeholder="請填寫區域，一般僅 AWS 需要填寫" />
      </el-form-item>
      <!-- 通用 -->
      <el-form-item v-if="formData.storage === 20" label="自定義域名">
        <!-- 無需引數驗證，所以去掉 prop -->
        <el-input v-model="formData.config.domain" placeholder="請輸入自定義域名" />
      </el-form-item>
      <el-form-item v-else-if="formData.storage" label="自定義域名" prop="config.domain">
        <el-input v-model="formData.config.domain" placeholder="請輸入自定義域名" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE, getDictOptions } from '@/utils/dict'
import * as FileConfigApi from '@/api/infra/fileConfig'
import { FormRules } from 'element-plus'

defineOptions({ name: 'InfraFileConfigForm' })

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const dialogTitle = ref('') // 彈窗的標題
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formType = ref('') // 表單的型別：create - 新增；update - 修改
const formData = ref({
  id: undefined,
  name: '',
  storage: 0,
  remark: '',
  config: {} as FileConfigApi.FileClientConfig
})
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '配置名不能為空', trigger: 'blur' }],
  storage: [{ required: true, message: '儲存器不能為空', trigger: 'change' }],
  config: {
    basePath: [{ required: true, message: '基礎路徑不能為空', trigger: 'blur' }],
    host: [{ required: true, message: '主機地址不能為空', trigger: 'blur' }],
    port: [{ required: true, message: '主機埠不能為空', trigger: 'blur' }],
    username: [{ required: true, message: '使用者名稱不能為空', trigger: 'blur' }],
    password: [{ required: true, message: '密碼不能為空', trigger: 'blur' }],
    mode: [{ required: true, message: '連線模式不能為空', trigger: 'change' }],
    endpoint: [{ required: true, message: '節點地址不能為空', trigger: 'blur' }],
    bucket: [{ required: true, message: '儲存 bucket 不能為空', trigger: 'blur' }],
    accessKey: [{ required: true, message: 'accessKey 不能為空', trigger: 'blur' }],
    accessSecret: [{ required: true, message: 'accessSecret 不能為空', trigger: 'blur' }],
    enablePathStyleAccess: [
      { required: true, message: '是否 PathStyle 訪問不能為空', trigger: 'change' }
    ],
    enablePublicAccess: [{ required: true, message: '公開訪問設定不能為空', trigger: 'change' }],
    domain: [{ required: true, message: '自定義域名不能為空', trigger: 'blur' }]
  } as FormRules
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
      formData.value = await FileConfigApi.getFileConfig(id)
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
    const data = formData.value as unknown as FileConfigApi.FileConfigVO
    if (formType.value === 'create') {
      await FileConfigApi.createFileConfig(data)
      message.success(t('common.createSuccess'))
    } else {
      await FileConfigApi.updateFileConfig(data)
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
    storage: undefined!,
    remark: '',
    config: {} as FileConfigApi.FileClientConfig
  }
  formRef.value?.resetFields()
}
</script>
