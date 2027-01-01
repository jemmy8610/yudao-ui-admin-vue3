<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" max-height="500px" scroll>
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="160px"
    >
      <el-form-item label="客戶端編號" prop="secret">
        <el-input v-model="formData.clientId" placeholder="請輸入客戶端編號" />
      </el-form-item>
      <el-form-item label="客戶端金鑰" prop="secret">
        <el-input v-model="formData.secret" placeholder="請輸入客戶端金鑰" />
      </el-form-item>
      <el-form-item label="應用名" prop="name">
        <el-input v-model="formData.name" placeholder="請輸入應用名" />
      </el-form-item>
      <el-form-item label="應用圖示">
        <UploadImg v-model="formData.logo" :limit="1" />
      </el-form-item>
      <el-form-item label="應用描述">
        <el-input v-model="formData.description" placeholder="請輸入應用名" type="textarea" />
      </el-form-item>
      <el-form-item label="狀態" prop="status">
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
      <el-form-item label="訪問權杖的有效期" prop="accessTokenValiditySeconds">
        <el-input-number v-model="formData.accessTokenValiditySeconds" placeholder="單位：秒" />
      </el-form-item>
      <el-form-item label="重新整理權杖的有效期" prop="refreshTokenValiditySeconds">
        <el-input-number v-model="formData.refreshTokenValiditySeconds" placeholder="單位：秒" />
      </el-form-item>
      <el-form-item label="授權型別" prop="authorizedGrantTypes">
        <el-select
          v-model="formData.authorizedGrantTypes"
          filterable
          multiple
          placeholder="請輸入授權型別"
          class="w-full"
        >
          <el-option
            v-for="dict in getDictOptions(DICT_TYPE.SYSTEM_OAUTH2_GRANT_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="授權範圍" prop="scopes">
        <el-input-tag
          v-model="formData.scopes"
          placeholder="輸入授權範圍後按回車確認"
          class="w-full"
        />
      </el-form-item>
      <el-form-item label="自動授權範圍" prop="autoApproveScopes">
        <el-select
          v-model="formData.autoApproveScopes"
          filterable
          multiple
          placeholder="請選擇自動授權範圍"
          class="w-full"
        >
          <el-option v-for="scope in formData.scopes" :key="scope" :label="scope" :value="scope" />
        </el-select>
      </el-form-item>
      <el-form-item label="可重定向的 URI 地址" prop="redirectUris">
        <el-input-tag
          v-model="formData.redirectUris"
          placeholder="輸入可重定向的 URI 地址後按回車確認"
          class="w-full"
        />
      </el-form-item>
      <el-form-item label="許可權" prop="authorities">
        <el-input-tag
          v-model="formData.authorities"
          placeholder="輸入許可權後按回車確認"
          class="w-full"
        />
      </el-form-item>
      <el-form-item label="資源" prop="resourceIds">
        <el-input-tag
          v-model="formData.resourceIds"
          placeholder="輸入資源後按回車確認"
          class="w-full"
        />
      </el-form-item>
      <el-form-item label="附加資訊" prop="additionalInformation">
        <el-input
          v-model="formData.additionalInformation"
          placeholder="請輸入附加資訊，JSON 格式資料"
          type="textarea"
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
import { DICT_TYPE, getDictOptions, getIntDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import * as ClientApi from '@/api/system/oauth2/client'

defineOptions({ name: 'SystemOAuth2ClientForm' })

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const dialogTitle = ref('') // 彈窗的標題
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formType = ref('') // 表單的型別：create - 新增；update - 修改
const formData = ref({
  id: undefined,
  clientId: undefined,
  secret: undefined,
  name: undefined,
  logo: undefined,
  description: undefined,
  status: CommonStatusEnum.ENABLE,
  accessTokenValiditySeconds: 30 * 60,
  refreshTokenValiditySeconds: 30 * 24 * 60,
  redirectUris: [],
  authorizedGrantTypes: [],
  scopes: [],
  autoApproveScopes: [],
  authorities: [],
  resourceIds: [],
  additionalInformation: undefined
})
const formRules = reactive({
  clientId: [{ required: true, message: '客戶端編號不能為空', trigger: 'blur' }],
  secret: [{ required: true, message: '客戶端金鑰不能為空', trigger: 'blur' }],
  name: [{ required: true, message: '應用名不能為空', trigger: 'blur' }],
  logo: [{ required: true, message: '應用圖示不能為空', trigger: 'blur' }],
  status: [{ required: true, message: '狀態不能為空', trigger: 'blur' }],
  accessTokenValiditySeconds: [
    { required: true, message: '訪問權杖的有效期不能為空', trigger: 'blur' }
  ],
  refreshTokenValiditySeconds: [
    { required: true, message: '重新整理權杖的有效期不能為空', trigger: 'blur' }
  ],
  redirectUris: [{ required: true, message: '可重定向的 URI 地址不能為空', trigger: 'blur' }],
  authorizedGrantTypes: [{ required: true, message: '授權型別不能為空', trigger: 'blur' }]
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
      formData.value = await ClientApi.getOAuth2Client(id)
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
    const data = formData.value as unknown as ClientApi.OAuth2ClientVO
    if (formType.value === 'create') {
      await ClientApi.createOAuth2Client(data)
      message.success(t('common.createSuccess'))
    } else {
      await ClientApi.updateOAuth2Client(data)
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
    clientId: undefined,
    secret: undefined,
    name: undefined,
    logo: undefined,
    description: undefined,
    status: CommonStatusEnum.ENABLE,
    accessTokenValiditySeconds: 30 * 60,
    refreshTokenValiditySeconds: 30 * 24 * 60,
    redirectUris: [],
    authorizedGrantTypes: [],
    scopes: [],
    autoApproveScopes: [],
    authorities: [],
    resourceIds: [],
    additionalInformation: undefined
  }
  formRef.value?.resetFields()
}
</script>
