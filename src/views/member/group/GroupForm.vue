<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="600">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <el-form-item label="名稱" prop="name">
        <el-input v-model="formData.name" placeholder="請輸入名稱" />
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
      <el-form-item label="備註" prop="remark">
        <el-input v-model="formData.remark" type="textarea" placeholder="請輸入備註" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script setup lang="ts">
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import * as GroupApi from '@/api/member/group'
import { CommonStatusEnum } from '@/utils/constants'

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const dialogTitle = ref('') // 彈窗的標題
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formType = ref('') // 表單的型別：create - 新增；update - 修改
const formData = ref({
  id: undefined,
  name: undefined,
  remark: undefined,
  status: CommonStatusEnum.ENABLE
})
const formRules = reactive({
  name: [{ required: true, message: '名稱不能為空', trigger: 'blur' }],
  status: [{ required: true, message: '狀態不能為空', trigger: 'blur' }]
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
      formData.value = await GroupApi.getGroup(id)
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
    const data = formData.value as unknown as GroupApi.GroupVO
    if (formType.value === 'create') {
      await GroupApi.createGroup(data)
      message.success(t('common.createSuccess'))
    } else {
      await GroupApi.updateGroup(data)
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
    remark: undefined,
    status: CommonStatusEnum.ENABLE
  }
  formRef.value?.resetFields()
}
</script>
