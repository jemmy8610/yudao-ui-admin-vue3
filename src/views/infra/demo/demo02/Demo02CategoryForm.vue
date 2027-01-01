<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <el-form-item label="名字" prop="name">
        <el-input v-model="formData.name" placeholder="請輸入名字" />
      </el-form-item>
      <el-form-item label="父級編號" prop="parentId">
        <el-tree-select
          v-model="formData.parentId"
          :data="demo02CategoryTree"
          :props="defaultProps"
          check-strictly
          default-expand-all
          placeholder="請選擇父級編號"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script setup lang="ts">
import * as Demo02CategoryApi from '@/api/infra/demo/demo02'
import { defaultProps, handleTree } from '@/utils/tree'

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const dialogTitle = ref('') // 彈窗的標題
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formType = ref('') // 表單的型別：create - 新增；update - 修改
const formData = ref({
  id: undefined,
  name: undefined,
  parentId: undefined
})
const formRules = reactive({
  name: [{ required: true, message: '名字不能為空', trigger: 'blur' }],
  parentId: [{ required: true, message: '父級編號不能為空', trigger: 'blur' }]
})
const formRef = ref() // 表單 Ref
const demo02CategoryTree = ref() // 樹形結構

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
      formData.value = await Demo02CategoryApi.getDemo02Category(id)
    } finally {
      formLoading.value = false
    }
  }
  await getDemo02CategoryTree()
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗

/** 提交表單 */
const emit = defineEmits(['success']) // 定義 success 事件，用於操作成功後的回撥
const submitForm = async () => {
  // 驗證表單
  await formRef.value.validate()
  // 提交請求
  formLoading.value = true
  try {
    const data = formData.value as unknown as Demo02CategoryApi.Demo02CategoryVO
    if (formType.value === 'create') {
      await Demo02CategoryApi.createDemo02Category(data)
      message.success(t('common.createSuccess'))
    } else {
      await Demo02CategoryApi.updateDemo02Category(data)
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
    parentId: undefined
  }
  formRef.value?.resetFields()
}

/** 獲得示例分類樹 */
const getDemo02CategoryTree = async () => {
  demo02CategoryTree.value = []
  const data = await Demo02CategoryApi.getDemo02CategoryList()
  const root: Tree = { id: 0, name: '頂級示例分類', children: [] }
  root.children = handleTree(data, 'id', 'parentId')
  demo02CategoryTree.value.push(root)
}
</script>
