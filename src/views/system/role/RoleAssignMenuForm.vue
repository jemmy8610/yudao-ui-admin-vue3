<template>
  <Dialog v-model="dialogVisible" title="選單許可權">
    <el-form ref="formRef" v-loading="formLoading" :model="formData" label-width="80px">
      <el-form-item label="角色名稱">
        <el-tag>{{ formData.name }}</el-tag>
      </el-form-item>
      <el-form-item label="角色標識">
        <el-tag>{{ formData.code }}</el-tag>
      </el-form-item>
      <el-form-item label="選單許可權">
        <el-card class="w-full h-400px !overflow-y-scroll" shadow="never">
          <template #header>
            全選/全不選:
            <el-switch
              v-model="treeNodeAll"
              active-text="是"
              inactive-text="否"
              inline-prompt
              @change="handleCheckedTreeNodeAll"
            />
            全部展開/摺疊:
            <el-switch
              v-model="menuExpand"
              active-text="展開"
              inactive-text="摺疊"
              inline-prompt
              @change="handleCheckedTreeExpand"
            />
          </template>
          <el-tree
            ref="treeRef"
            :data="menuOptions"
            :props="defaultProps"
            empty-text="載入中，請稍候"
            node-key="id"
            show-checkbox
          />
        </el-card>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import { defaultProps, handleTree } from '@/utils/tree'
import * as RoleApi from '@/api/system/role'
import * as MenuApi from '@/api/system/menu'
import * as PermissionApi from '@/api/system/permission'

defineOptions({ name: 'SystemRoleAssignMenuForm' })

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formData = reactive({
  id: undefined as number | undefined,
  name: '',
  code: '',
  menuIds: []
})
const formRef = ref() // 表單 Ref
const menuOptions = ref<any[]>([]) // 選單樹形結構
const menuExpand = ref(false) // 展開/摺疊
const treeRef = ref() // 選單樹元件 Ref
const treeNodeAll = ref(false) // 全選/全不選

/** 開啟彈窗 */
const open = async (row: RoleApi.RoleVO) => {
  dialogVisible.value = true
  resetForm()
  // 設定資料
  formData.id = row.id
  formData.name = row.name
  formData.code = row.code
  formLoading.value = true
  try {
    // 載入 Menu 列表。注意，必須放在前面，不然下面 setChecked 沒資料節點
    menuOptions.value = handleTree(await MenuApi.getSimpleMenusList())
    formData.menuIds = await PermissionApi.getRoleMenuList(row.id)
    // 設定選中
    formData.menuIds.forEach((menuId: number) => {
      treeRef.value.setChecked(menuId, true, false)
    })
  } finally {
    formLoading.value = false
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
    const data = {
      roleId: formData.id!,
      menuIds: [
        ...(treeRef.value.getCheckedKeys(false) as unknown as Array<number>), // 獲得當前選中節點
        ...(treeRef.value.getHalfCheckedKeys() as unknown as Array<number>) // 獲得半選中的父節點
      ]
    }
    await PermissionApi.assignRoleMenu(data)
    message.success(t('common.updateSuccess'))
    dialogVisible.value = false
    // 傳送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表單 */
const resetForm = () => {
  // 重置選項
  treeNodeAll.value = false
  menuExpand.value = false
  // 重置表單
  Object.assign(formData, {
    id: undefined,
    name: '',
    code: '',
    menuIds: []
  })
  treeRef.value?.setCheckedNodes([])
  formRef.value?.resetFields()
}

/** 全選/全不選 */
const handleCheckedTreeNodeAll = () => {
  treeRef.value.setCheckedNodes(treeNodeAll.value ? menuOptions.value : [])
}

/** 展開/摺疊全部 */
const handleCheckedTreeExpand = () => {
  const nodes = treeRef.value?.store.nodesMap
  for (let node in nodes) {
    if (nodes[node].expanded === menuExpand.value) {
      continue
    }
    nodes[node].expanded = menuExpand.value
  }
}
</script>
