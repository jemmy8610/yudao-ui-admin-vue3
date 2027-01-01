<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="50%">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="租戶名" prop="name">
        <el-input v-model="formData.name" placeholder="請輸入租戶名" />
      </el-form-item>
      <el-form-item label="租戶套餐" prop="packageId">
        <el-select v-model="formData.packageId" clearable placeholder="請選擇租戶套餐">
          <el-option
            v-for="item in packageList"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="聯絡人" prop="contactName">
        <el-input v-model="formData.contactName" placeholder="請輸入聯絡人" />
      </el-form-item>
      <el-form-item label="聯絡手機" prop="contactMobile">
        <el-input v-model="formData.contactMobile" placeholder="請輸入聯絡手機" />
      </el-form-item>
      <el-form-item v-if="formData.id === undefined" label="使用者名稱" prop="username">
        <el-input v-model="formData.username" placeholder="請輸入使用者名稱" />
      </el-form-item>
      <el-form-item v-if="formData.id === undefined" label="使用者密碼" prop="password">
        <el-input
          v-model="formData.password"
          placeholder="請輸入使用者密碼"
          show-password
          type="password"
        />
      </el-form-item>
      <el-form-item label="帳號額度" prop="accountCount">
        <el-input-number
          v-model="formData.accountCount"
          :min="0"
          controls-position="right"
          placeholder="請輸入帳號額度"
        />
      </el-form-item>
      <el-form-item label="過期時間" prop="expireTime">
        <el-date-picker
          v-model="formData.expireTime"
          clearable
          placeholder="請選擇過期時間"
          type="date"
          value-format="x"
        />
      </el-form-item>
      <el-form-item label="繫結域名" prop="websites">
        <el-input-tag
          v-model="formData.websites"
          placeholder="請輸入繫結域名，按回車新增"
          class="w-full"
        />
      </el-form-item>
      <el-form-item label="租戶狀態" prop="status">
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
import * as TenantApi from '@/api/system/tenant'
import { CommonStatusEnum } from '@/utils/constants'
import * as TenantPackageApi from '@/api/system/tenantPackage'

defineOptions({ name: 'SystemTenantForm' })

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗
const dialogVisible = ref(false) // 彈窗的是否展示
const dialogTitle = ref('') // 彈窗的標題
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formType = ref('') // 表單的型別：create - 新增；update - 修改
const formData = ref({
  id: undefined,
  name: undefined,
  packageId: undefined,
  contactName: undefined,
  contactMobile: undefined,
  accountCount: undefined,
  expireTime: undefined,
  websites: [],
  status: CommonStatusEnum.ENABLE,
  // 新增專屬
  username: undefined,
  password: undefined
})
const formRules = reactive({
  name: [{ required: true, message: '租戶名不能為空', trigger: 'blur' }],
  packageId: [{ required: true, message: '租戶套餐不能為空', trigger: 'blur' }],
  contactName: [{ required: true, message: '聯絡人不能為空', trigger: 'blur' }],
  status: [{ required: true, message: '租戶狀態不能為空', trigger: 'blur' }],
  accountCount: [{ required: true, message: '帳號額度不能為空', trigger: 'blur' }],
  expireTime: [{ required: true, message: '過期時間不能為空', trigger: 'blur' }],
  username: [{ required: true, message: '使用者名稱不能為空', trigger: 'blur' }],
  password: [{ required: true, message: '使用者密碼不能為空', trigger: 'blur' }]
})
const formRef = ref() // 表單 Ref
const packageList = ref([] as TenantPackageApi.TenantPackageVO[]) // 租戶套餐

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
      formData.value = await TenantApi.getTenant(id)
    } finally {
      formLoading.value = false
    }
  }
  // 載入套餐列表
  packageList.value = await TenantPackageApi.getTenantPackageList()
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
    const data = formData.value as unknown as TenantApi.TenantVO
    if (formType.value === 'create') {
      await TenantApi.createTenant(data)
      message.success(t('common.createSuccess'))
    } else {
      await TenantApi.updateTenant(data)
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
    name: undefined,
    packageId: undefined,
    contactName: undefined,
    contactMobile: undefined,
    accountCount: undefined,
    expireTime: undefined,
    websites: [],
    status: CommonStatusEnum.ENABLE,
    username: undefined,
    password: undefined
  }
  formRef.value?.resetFields()
}
</script>
