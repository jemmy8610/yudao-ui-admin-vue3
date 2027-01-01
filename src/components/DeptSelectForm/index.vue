<template>
  <Dialog v-model="dialogVisible" title="部門選擇" width="600">
    <el-row v-loading="formLoading">
      <el-col :span="24">
        <ContentWrap class="h-1/1">
          <el-tree
            ref="treeRef"
            :data="deptTree"
            :props="defaultProps"
            show-checkbox
            :check-strictly="checkStrictly"
            check-on-click-node
            default-expand-all
            highlight-current
            node-key="id"
            @check="handleCheck"
          />
        </ContentWrap>
      </el-col>
    </el-row>
    <template #footer>
      <el-button
        :disabled="formLoading || !selectedDeptIds?.length"
        type="primary"
        @click="submitForm"
      >
        確 定
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<script lang="ts" setup>
import { defaultProps, handleTree } from '@/utils/tree'
import * as DeptApi from '@/api/system/dept'

defineOptions({ name: 'DeptSelectForm' })

const emit = defineEmits<{
  confirm: [deptList: any[]]
}>()

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const props = defineProps({
  // 是否嚴格的遵循父子不互相關聯
  checkStrictly: {
    type: Boolean,
    default: false
  },
  // 是否支援多選
  multiple: {
    type: Boolean,
    default: true
  }
})

const treeRef = ref()
const deptTree = ref<Tree[]>([]) // 部門樹形結構
const selectedDeptIds = ref<number[]>([]) // 選中的部門 ID 列表
const dialogVisible = ref(false) // 彈窗的是否展示
const formLoading = ref(false) // 表單的載入中

/** 開啟彈窗 */
const open = async (selectedList?: DeptApi.DeptVO[]) => {
  resetForm()
  formLoading.value = true
  try {
    // 載入部門列表
    const deptData = await DeptApi.getSimpleDeptList()
    deptTree.value = handleTree(deptData)
  } finally {
    formLoading.value = false
  }
  dialogVisible.value = true
  // 設定已選擇的部門
  if (selectedList?.length) {
    await nextTick()
    const selectedIds = selectedList
      .map((dept) => dept.id)
      .filter((id): id is number => id !== undefined)
    selectedDeptIds.value = selectedIds
    treeRef.value?.setCheckedKeys(selectedIds)
  }
}

/** 處理選中狀態變化 */
const handleCheck = (_data: any, _checked: any) => {
  selectedDeptIds.value = treeRef.value.getCheckedKeys()
  if (!props.multiple && selectedDeptIds.value.length > 1) {
    // 單選模式下，只保留最後選擇的節點
    const lastSelectedId = selectedDeptIds.value[selectedDeptIds.value.length - 1]
    selectedDeptIds.value = [lastSelectedId]
    treeRef.value.setCheckedKeys([lastSelectedId])
  }
}

/** 提交選擇 */
const submitForm = async () => {
  try {
    // 取得選中的完整部門資料
    const checkedNodes = treeRef.value.getCheckedNodes()
    message.success(t('common.updateSuccess'))
    dialogVisible.value = false
    emit('confirm', checkedNodes)
  } finally {
  }
}

/** 重設表單 */
const resetForm = () => {
  deptTree.value = []
  selectedDeptIds.value = []
  if (treeRef.value) {
    treeRef.value.setCheckedKeys([])
  }
}

defineExpose({ open }) // 提供 open 方法，用於開啟彈窗
</script>
