<template>
  <Dialog v-model="dialogVisible" title="人員選擇" width="800">
    <el-row class="gap2" v-loading="formLoading">
      <el-col :span="6">
        <ContentWrap class="h-1/1">
          <el-tree
            ref="treeRef"
            :data="deptTree"
            :expand-on-click-node="false"
            :props="defaultProps"
            default-expand-all
            highlight-current
            node-key="id"
            @node-click="handleNodeClick"
          />
        </ContentWrap>
      </el-col>
      <el-col :span="17">
        <el-transfer
          v-model="selectedUserIdList"
          :titles="['未選', '已選']"
          filterable
          filter-placeholder="搜尋成員"
          :data="transferUserList"
          :props="{ label: 'nickname', key: 'id' }"
        />
      </el-col>
    </el-row>
    <template #footer>
      <el-button
        :disabled="formLoading || !selectedUserIdList?.length"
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
import * as UserApi from '@/api/system/user'

defineOptions({ name: 'UserSelectForm' })
const emit = defineEmits<{
  confirm: [id: any, userList: any[]]
}>()
const { t } = useI18n() // 國際
const message = useMessage() // 訊息彈窗
const deptTree = ref<Tree[]>([]) // 部門樹形結構化
const deptList = ref<any[]>([]) // 儲存扁平化的部門列表資料
const userList = ref<UserApi.UserVO[]>([]) // 所有使用者列表
const filteredUserList = ref<UserApi.UserVO[]>([]) // 目前部門過濾後的使用者列表
const selectedUserIdList: any = ref([]) // 選中的使用者列表
const dialogVisible = ref(false) // 彈窗的是否展示
const formLoading = ref(false) // 表單的載入中
const activityId = ref()

/** 計算屬性：合併已選擇的使用者和目前部門過濾後的使用者 */
const transferUserList = computed(() => {
  // 1.1 取得所有已選擇的使用者
  const selectedUsers = userList.value.filter((user: any) =>
    selectedUserIdList.value.includes(user.id)
  )

  // 1.2 取得目前部門過濾後的未選擇使用者
  const filteredUnselectedUsers = filteredUserList.value.filter(
    (user: any) => !selectedUserIdList.value.includes(user.id)
  )

  // 2. 合併並去重
  return [...selectedUsers, ...filteredUnselectedUsers]
})

/** 開啟彈窗 */
const open = async (id: number, selectedList?: any[]) => {
  activityId.value = id
  resetForm()

  // 載入部門、使用者列表
  const deptData = await DeptApi.getSimpleDeptList()
  deptList.value = deptData // 儲存扁平結構的部門資料
  deptTree.value = handleTree(deptData) // 轉換成樹形結構
  userList.value = await UserApi.getSimpleUserList()

  // 初始狀態下，過濾列表等於所有使用者列表
  filteredUserList.value = [...userList.value]
  selectedUserIdList.value = selectedList?.map((item: any) => item.id) || []
  dialogVisible.value = true
}

/** 取得指定部門及其所有子部門的ID列表 */
const getChildDeptIds = (deptId: number, deptList: any[]): number[] => {
  const ids = [deptId]
  const children = deptList.filter((dept) => dept.parentId === deptId)
  children.forEach((child) => {
    ids.push(...getChildDeptIds(child.id, deptList))
  })
  return ids
}

/** 取得部門過濾後的使用者列表 */
const filterUserList = async (deptId?: number) => {
  formLoading.value = true
  try {
    if (!deptId) {
      // 如果沒有選擇部門，顯示所有使用者
      filteredUserList.value = [...userList.value]
      return
    }

    // 直接使用已儲存的部門列表資料進行過濾
    const deptIds = getChildDeptIds(deptId, deptList.value)

    // 過濾出這些部門下的使用者
    filteredUserList.value = userList.value.filter((user) => deptIds.includes(user.deptId))
  } finally {
    formLoading.value = false
  }
}

/** 提交選擇 */
const submitForm = async () => {
  try {
    message.success(t('common.updateSuccess'))
    dialogVisible.value = false
    // 從所有使用者列表中篩選出已選擇的使用者
    const emitUserList = userList.value.filter((user: any) =>
      selectedUserIdList.value.includes(user.id)
    )
    // 傳送操作成功的事件
    emit('confirm', activityId.value, emitUserList)
  } finally {
  }
}

/** 重設表單 */
const resetForm = () => {
  deptTree.value = []
  deptList.value = []
  userList.value = []
  filteredUserList.value = []
  selectedUserIdList.value = []
}

/** 處理部門被點選 */
const handleNodeClick = (row: { [key: string]: any }) => {
  filterUserList(row.id)
}

defineExpose({ open }) // 提供 open 方法，用於開啟彈窗
</script>

<style lang="scss" scoped>
:deep() {
  .el-transfer {
    display: flex;
  }

  .el-transfer__buttons {
    display: flex !important;
    flex-direction: column-reverse;
    justify-content: center;
    gap: 20px;

    .el-transfer__button:nth-child(2) {
      margin: 0;
    }
  }
}
</style>
