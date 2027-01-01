<template>
  <Dialog title="修改使用者等級" v-model="dialogVisible" width="600">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <el-form-item label="使用者編號" prop="id">
        <el-input v-model="formData.id" placeholder="請輸入使用者暱稱" class="!w-240px" disabled />
      </el-form-item>
      <el-form-item label="使用者暱稱" prop="nickname">
        <el-input
          v-model="formData.nickname"
          placeholder="請輸入使用者暱稱"
          class="!w-240px"
          disabled
        />
      </el-form-item>
      <el-form-item label="使用者等級" prop="levelId">
        <MemberLevelSelect v-model="formData.levelId" />
      </el-form-item>
      <el-form-item label="修改原因" prop="reason">
        <el-input type="textarea" v-model="formData.reason" placeholder="請輸入修改原因" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script setup lang="ts">
import * as UserApi from '@/api/member/user'
import MemberLevelSelect from '@/views/member/level/components/MemberLevelSelect.vue'

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formData = ref({
  id: undefined as number | undefined,
  nickname: undefined as string | undefined,
  levelId: undefined as number | undefined,
  reason: undefined as string | undefined
})
const formRules = reactive({
  reason: [{ required: true, message: '修改原因不能為空', trigger: 'blur' }]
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
        levelId: undefined,
        reason: undefined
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
  // 提交請求
  formLoading.value = true
  try {
    const data: UserApi.UserLevelUpdateReqVO = {
      id: formData.value.id!,
      levelId: formData.value.levelId!,
      reason: formData.value.reason!
    }
    await UserApi.updateUserLevel(data)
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
    levelId: undefined,
    reason: undefined
  }
  formRef.value?.resetFields()
}
</script>
