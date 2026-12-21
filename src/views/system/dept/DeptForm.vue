<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="上級部門" prop="parentId">
        <el-tree-select
          v-model="formData.parentId"
          :data="deptTree"
          :props="defaultProps"
          check-strictly
          default-expand-all
          placeholder="請選擇上級部門"
          value-key="deptId"
        />
      </el-form-item>
      <el-form-item label="部門名稱" prop="name">
        <el-input v-model="formData.name" placeholder="請輸入部門名稱" />
      </el-form-item>
      <el-form-item label="顯示排序" prop="sort">
        <el-input-number v-model="formData.sort" :min="0" controls-position="right" />
      </el-form-item>
      <el-form-item label="負責人" prop="leaderUserId">
        <el-select v-model="formData.leaderUserId" clearable placeholder="請輸入負責人">
          <el-option
            v-for="item in userList"
            :key="item.id"
            :label="item.nickname"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="聯絡電話" prop="phone">
        <el-input v-model="formData.phone" maxlength="11" placeholder="請輸入聯絡電話" />
      </el-form-item>
      <el-form-item label="郵箱" prop="email">
        <el-input v-model="formData.email" maxlength="50" placeholder="請輸入郵箱" />
      </el-form-item>
      <el-form-item label="狀態" prop="status">
        <el-select v-model="formData.status" clearable placeholder="請選擇狀態">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" @click="submitForm">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { defaultProps, handleTree } from '@/utils/tree'
import * as DeptApi from '@/api/system/dept'
import * as UserApi from '@/api/system/user'
import { CommonStatusEnum } from '@/utils/constants'
import { FormRules } from 'element-plus'

defineOptions({ name: 'SystemDeptForm' })

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const dialogTitle = ref('') // 彈窗的標題
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formType = ref('') // 表單的型別：create - 新增；update - 修改
const formData = ref({
  id: undefined,
  title: '',
  parentId: undefined,
  name: undefined,
  sort: undefined,
  leaderUserId: undefined,
  phone: undefined,
  email: undefined,
  status: CommonStatusEnum.ENABLE
})
const formRules = reactive<FormRules>({
  parentId: [{ required: true, message: '上級部門不能為空', trigger: 'blur' }],
  name: [{ required: true, message: '部門名稱不能為空', trigger: 'blur' }],
  sort: [{ required: true, message: '顯示排序不能為空', trigger: 'blur' }],
  email: [{ type: 'email', message: '請輸入正確的郵箱地址', trigger: ['blur', 'change'] }],
  phone: [{ pattern: /^1[3-9]\d{9}$/, message: '請輸入正確的手機號碼', trigger: 'blur' }],
  status: [{ required: true, message: '狀態不能為空', trigger: 'blur' }]
})
const formRef = ref() // 表單 Ref
const deptTree = ref() // 樹形結構
const userList = ref<UserApi.UserVO[]>([]) // 使用者列表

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
      formData.value = await DeptApi.getDept(id)
    } finally {
      formLoading.value = false
    }
  }
  // 獲得使用者列表
  userList.value = await UserApi.getSimpleUserList()
  // 獲得部門樹
  await getTree()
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
    const data = formData.value as unknown as DeptApi.DeptVO
    if (formType.value === 'create') {
      await DeptApi.createDept(data)
      message.success(t('common.createSuccess'))
    } else {
      await DeptApi.updateDept(data)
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
    title: '',
    parentId: undefined,
    name: undefined,
    sort: undefined,
    leaderUserId: undefined,
    phone: undefined,
    email: undefined,
    status: CommonStatusEnum.ENABLE
  }
  formRef.value?.resetFields()
}

/** 獲得部門樹 */
const getTree = async () => {
  deptTree.value = []
  const data = await DeptApi.getSimpleDeptList()
  // 無資料（初始化）或能訪問頂層部門時才顯示"頂級部門"，後端已對受限使用者過濾
  if (data.length === 0 || data.some((d) => d.parentId === 0)) {
    const dept: Tree = { id: 0, name: '頂級部門', children: [] }
    dept.children = handleTree(data)
    deptTree.value.push(dept)
  } else {
    deptTree.value = handleTree(data)
  }
}
</script>
