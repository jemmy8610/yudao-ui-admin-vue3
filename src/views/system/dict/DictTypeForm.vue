<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="字典名稱" prop="name">
        <el-input v-model="formData.name" placeholder="請輸入字典名稱" />
      </el-form-item>
      <el-form-item label="字典型別" prop="type">
        <el-input
          v-model="formData.type"
          :disabled="typeof formData.id !== 'undefined'"
          placeholder="請輸入引數名稱"
        />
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
        <el-input v-model="formData.remark" placeholder="請輸入內容" type="textarea" />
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
import * as DictTypeApi from '@/api/system/dict/dict.type'
import { CommonStatusEnum } from '@/utils/constants'

defineOptions({ name: 'SystemDictTypeForm' })

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const dialogTitle = ref('') // 彈窗的標題
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formType = ref('') // 表單的型別：create - 新增；update - 修改
const formData = ref<DictTypeApi.DictTypeVO>({
  id: undefined,
  name: '',
  type: '',
  status: CommonStatusEnum.ENABLE,
  remark: ''
})
const formRules = reactive({
  name: [{ required: true, message: '字典名稱不能為空', trigger: 'blur' }],
  type: [{ required: true, message: '字典型別不能為空', trigger: 'blur' }],
  status: [{ required: true, message: '狀態不能為空', trigger: 'change' }]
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
      formData.value = await DictTypeApi.getDictType(id)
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
      await DictTypeApi.createDictType(data)
      message.success(t('common.createSuccess'))
    } else {
      await DictTypeApi.updateDictType(data)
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
    type: '',
    name: '',
    status: CommonStatusEnum.ENABLE,
    remark: ''
  }
  formRef.value?.resetFields()
}
</script>
