<template>
  <Dialog v-model="dialogVisible" title="修改使用者積分" width="600">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-form-item label="使用者編號" prop="id">
        <el-input v-model="formData.id" class="!w-240px" disabled />
      </el-form-item>
      <el-form-item label="使用者暱稱" prop="nickname">
        <el-input v-model="formData.nickname" class="!w-240px" disabled />
      </el-form-item>
      <el-form-item label="變動前積分" prop="point">
        <el-input-number v-model="formData.point" class="!w-240px" disabled />
      </el-form-item>
      <el-form-item label="變動型別" prop="changeType">
        <el-radio-group v-model="formData.changeType">
          <el-radio :value="1">增加</el-radio>
          <el-radio :value="-1">減少</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="變動積分" prop="changePoint">
        <el-input-number v-model="formData.changePoint" :min="0" :precision="0" class="!w-240px" />
      </el-form-item>
      <el-form-item label="變動後積分">
        <el-input-number v-model="pointResult" class="!w-240px" disabled />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import * as UserApi from '@/api/member/user'

/** 修改使用者積分表單 */
defineOptions({ name: 'UpdatePointForm' })

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formData = ref({
  id: undefined as number | undefined,
  nickname: undefined as string | undefined,
  point: 0,
  changePoint: 0,
  changeType: 1
})
const formRules = reactive({
  changePoint: [{ required: true, message: '變動積分不能為空', trigger: 'blur' }]
})
const formRef = ref() // 表單 Ref

/** 開啟彈窗 */
const open = async (id?: number) => {
  dialogVisible.value = true
  resetForm()
  // 修改時，設定資料
  if (id) {
    formLoading.value = true
    try {
      const user = await UserApi.getUser(id)
      formData.value = {
        id: user.id,
        nickname: user.nickname,
        point: user.point!,
        changeType: 1, // 預設增加積分
        changePoint: 0 // 變動積分預設0
      }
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

  if (formData.value.changePoint < 1) {
    message.error('變動積分不能小於 1')
    return
  }
  if (pointResult.value < 0) {
    message.error('變動後的積分不能小於 0')
    return
  }

  // 提交請求
  formLoading.value = true
  try {
    const data: UserApi.UserPointUpdateReqVO = {
      id: formData.value.id!,
      point: formData.value.changePoint * formData.value.changeType
    }
    await UserApi.updateUserPoint(data)
    // 傳送操作成功的事件
    message.success(t('common.updateSuccess'))
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重設表單 */
const resetForm = () => {
  formData.value = {
    id: undefined,
    nickname: undefined,
    point: 0,
    changePoint: 0,
    changeType: 1
  }
  formRef.value?.resetFields()
}

/** 變動後的積分 */
const pointResult = computed(
  () => formData.value.point + formData.value.changePoint * formData.value.changeType
)
</script>
