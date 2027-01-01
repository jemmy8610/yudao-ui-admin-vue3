<!--
  系統使用者彈窗選擇器（V2，支援單選/多選）

  對齊 MdVendorSelectDialog 架構模式 + userSelect 左側部門樹
  搜尋欄位 & 展示欄位：使用者名稱、使用者暱稱、部門、手機號碼

  Props:
    multiple — true 多選（checkbox），false 單選（radio）；預設 true
    deptId   — 部門 ID
  Events:
    selected(rows: UserVO[]) — 確認選擇後觸發，單選時陣列長度為 1
  Expose:
    open(selectedIds?: number[]) — 開啟彈窗，可傳入已選 ID 用於預選高亮
-->
<template>
  <Dialog :title="title" v-model="dialogVisible" width="80%" align-center append-to-body>
    <el-row class="h-[calc(100vh-196px)]" :gutter="15">
      <!-- 左側部門樹 -->
      <el-col class="h-full" :span="5" :xs="24">
        <ContentWrap class="h-full" :body-style="{ height: '100%', '--el-card-padding': '0px' }">
          <DeptTreeSelect ref="deptTreeRef" @node-click="handleDeptNodeClick" />
        </ContentWrap>
      </el-col>
      <!-- 右側：搜尋表單 + 使用者表格 -->
      <el-col class="h-full overflow-auto" :span="19" :xs="24">
        <ContentWrap>
          <el-form class="-mb-[15px]" :inline="true" :model="queryParams" label-width="72px">
            <el-form-item label="使用者名稱">
              <el-input
                v-model="queryParams.username"
                placeholder="請輸入使用者名稱"
                clearable
                @keyup.enter="handleQuery"
                class="!w-240px"
              />
            </el-form-item>
            <el-form-item label="使用者暱稱">
              <el-input
                v-model="queryParams.nickname"
                placeholder="請輸入使用者暱稱"
                clearable
                @keyup.enter="handleQuery"
                class="!w-240px"
              />
            </el-form-item>
            <el-form-item label="手機號碼">
              <el-input
                v-model="queryParams.mobile"
                placeholder="請輸入手機號碼"
                clearable
                @keyup.enter="handleQuery"
                class="!w-240px"
              />
            </el-form-item>
            <el-form-item label="狀態">
              <el-select
                v-model="queryParams.status"
                placeholder="請選擇狀態"
                clearable
                class="!w-240px"
              >
                <el-option
                  v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button @click="handleQuery">
                <Icon icon="ep:search" class="mr-5px" /> 搜尋
              </el-button>
              <el-button @click="resetQuery">
                <Icon icon="ep:refresh" class="mr-5px" /> 重設
              </el-button>
            </el-form-item>
          </el-form>
        </ContentWrap>
        <!-- 資料表格：單選 radio / 多選 checkbox 統一在一個 table 內 -->
        <ContentWrap
          class="h-[calc(100%-var(--content-wrap-padding,10px)*2-var(--content-wrap-margin,15px)*2-32px*2-3px*2-2px)] !mb-0"
          :body-style="{ height: '100%', padding: 'var(--content-wrap-padding,10px)' }"
        >
          <el-table
            ref="tableRef"
            class="!h-[calc(100%-32px-30px+var(--content-wrap-padding,10px))]"
            v-loading="loading"
            :data="list"
            :stripe="true"
            :show-overflow-tooltip="true"
            row-key="id"
            :highlight-current-row="!multiple"
            @selection-change="handleSelectionChange"
            @row-click="handleRowClick"
            @row-dblclick="handleRowDblClick"
          >
            <!-- 多選：checkbox（reserve-selection 保證跨頁勾選不丟失） -->
            <el-table-column
              v-if="multiple"
              type="selection"
              :selectable="selectable"
              :reserve-selection="true"
              width="50"
              align="center"
            />
            <!-- 單選：radio -->
            <el-table-column v-else width="50" align="center">
              <template #default="{ row }">
                <el-radio
                  v-model="selectedRadioId"
                  :value="row.id"
                  class="radio-no-label"
                  :disabled="row.disabled"
                  @change="handleRadioChange(row)"
                />
              </template>
            </el-table-column>
            <el-table-column label="使用者編號" align="center" prop="id" width="150" />
            <el-table-column label="使用者名稱" align="center" prop="username" width="150" />
            <el-table-column label="使用者暱稱" align="left" prop="nickname" min-width="150" />
            <el-table-column label="部門" align="center" prop="deptName" width="150" />
            <el-table-column label="手機號碼" align="center" prop="mobile" width="130" />
            <el-table-column label="狀態" align="center" prop="status" width="80">
              <template #default="scope">
                <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
              </template>
            </el-table-column>
            <el-table-column
              label="建立時間"
              align="center"
              prop="createTime"
              :formatter="dateFormatter"
              width="180"
            />
          </el-table>
          <Pagination
            :total="total"
            v-model:page="queryParams.pageNo"
            v-model:limit="queryParams.pageSize"
            @pagination="getList"
          />
        </ContentWrap>
      </el-col>
    </el-row>
    <template #footer>
      <el-button type="primary" @click="confirmSelect">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import * as UserApi from '@/api/system/user'
import DeptTreeSelect from '@/views/system/dept/components/DeptTreeSelect.vue'
import { dateFormatter } from '@/utils/formatTime'

defineOptions({ name: 'UserSelectDialogV2' })

type UserSelectRow = UserApi.UserVO & {
  disabled?: boolean
}

const props = withDefaults(
  defineProps<{
    title?: string
    multiple?: boolean // true 多選（checkbox），false 單選（radio）
    deptId?: number // 部門 ID
  }>(),
  {
    title: '人員選擇',
    multiple: true
  }
)

const message = useMessage()
const emit = defineEmits<{
  selected: [rows: UserApi.UserVO[], activityId?: any]
}>()

const dialogVisible = ref(false) // 彈窗是否展示
const loading = ref(false) // 列表載入中
const list = ref<UserSelectRow[]>([]) // 使用者列表
const total = ref(0) // 總條數
const activityId = ref()

// ==================== 部門樹 ====================
const deptTreeRef = ref() // 部門樹 Ref

/** 部門節點點選 */
const handleDeptNodeClick = (deptId: number | undefined) => {
  queryParams.deptId = deptId
  handleQuery()
}

// ==================== 選中狀態 ====================
const tableRef = ref() // 表格 Ref
const selectedRows = ref<UserSelectRow[]>([]) // 多選模式：選中行
const selectedRadioId = ref<number>() // 單選模式：選中 ID
const currentRadioRow = ref<UserSelectRow>() // 單選模式：選中行物件
const preSelectedIds = ref<number[]>([]) // 開啟彈窗時傳入的已選 ID
const preDisabledIds = ref<number[]>([]) // 開啟彈窗時傳入的禁選 ID

/** 多選：是否可以選中 */
const selectable = (row: UserSelectRow) => {
  return !preDisabledIds.value.includes(row.id)
}

/** 多選：checkbox 變化 */
const handleSelectionChange = (rows: UserSelectRow[]) => {
  if (props.multiple) {
    selectedRows.value = rows
  }
}

/** 單選：radio 變化 */
const handleRadioChange = (row: UserSelectRow) => {
  currentRadioRow.value = row
}

/** 單擊行：單選模式下點選整行即選中（降低操作成本），多選不處理（避免和 dblclick 衝突） */
const handleRowClick = (row: UserSelectRow) => {
  if (row.disabled) {
    return
  }
  if (props.multiple) {
    return
  }
  selectedRadioId.value = row.id
  currentRadioRow.value = row
}

/** 雙擊行：多選模式切換勾選，單選模式直接確認 */
const handleRowDblClick = (row: UserSelectRow) => {
  if (row.disabled) {
    return
  }
  if (props.multiple) {
    tableRef.value?.toggleRowSelection(row)
    return
  }
  selectedRadioId.value = row.id
  currentRadioRow.value = row
  confirmSelect()
}

// ==================== 使用者查詢 ====================
const queryParams = reactive({
  pageNo: 1, // 頁碼
  pageSize: 10, // 每頁條數
  username: undefined as string | undefined, // 使用者名稱
  nickname: undefined as string | undefined, // 使用者暱稱
  mobile: undefined as string | undefined, // 手機號碼
  status: CommonStatusEnum.ENABLE as number | undefined, // 狀態：預設只查啟用
  deptId: undefined as number | undefined // 部門 ID（從左側樹選擇）
})

/** 查詢使用者列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await UserApi.getUserPage(queryParams)
    list.value = data.list
    total.value = data.total
    list.value.forEach((row) => {
      row.disabled = preDisabledIds.value.includes(row.id)
    })
    await nextTick()
    applyPreSelection()
  } finally {
    loading.value = false
  }
}

/** 恢復預選狀態（目前頁可見範圍內） */
const applyPreSelection = () => {
  if (preSelectedIds.value.length === 0) {
    return
  }
  if (props.multiple) {
    const table = tableRef.value
    if (!table) {
      return
    }
    list.value.forEach((row) => {
      if (preSelectedIds.value.includes(row.id)) {
        table.toggleRowSelection(row, true)
      }
    })
  } else {
    const match = list.value.find((row) => preSelectedIds.value.includes(row.id))
    if (match) {
      selectedRadioId.value = match.id
      currentRadioRow.value = match
    }
  }
}

/** 搜尋按鈕操作 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 重設查詢條件 */
const resetQuery = () => {
  queryParams.username = undefined
  queryParams.mobile = undefined
  queryParams.status = CommonStatusEnum.ENABLE
  queryParams.deptId = undefined
  // 清空部門樹選中
  deptTreeRef.value?.reset()
  handleQuery()
}

/** 確認選擇 */
const confirmSelect = () => {
  if (props.multiple) {
    if (selectedRows.value.length === 0) {
      message.warning('請至少選擇一條資料')
      return
    }
    emit('selected', selectedRows.value, activityId.value)
  } else {
    if (!currentRadioRow.value) {
      message.warning('請選擇一條資料')
      return
    }
    emit('selected', [currentRadioRow.value], activityId.value)
  }
  dialogVisible.value = false
}

// ==================== 開啟彈窗 ====================

/** 開啟彈窗，可傳入已選 ID 用於預選高亮 */
const open = async (selectedIds?: number[], disabledIds?: number[], _activityId?: any) => {
  preDisabledIds.value = disabledIds ?? []
  activityId.value = _activityId
  dialogVisible.value = true
  // 重設查詢條件 + 頁碼，避免二次開啟繼承上次過濾上下文
  queryParams.username = undefined
  queryParams.mobile = undefined
  queryParams.status = CommonStatusEnum.ENABLE
  queryParams.deptId = props.deptId
  queryParams.pageNo = 1
  // 清空上一次的選中狀態
  selectedRows.value = []
  selectedRadioId.value = undefined
  currentRadioRow.value = undefined
  preSelectedIds.value = (selectedIds ?? []).filter((id) => !preDisabledIds.value.includes(id))
  // 清空部門樹選中 + 多選模式清空跨頁快取的勾選
  await nextTick()
  deptTreeRef.value?.reset()
  tableRef.value?.clearSelection()
  await getList()
  if (queryParams.deptId) {
    deptTreeRef.value?.setCurrent(queryParams.deptId)
  }
}
defineExpose({ open })
</script>

<style lang="scss" scoped>
/* 隱藏 radio 的 label 文字，只保留圓圈 */
.radio-no-label {
  :deep(.el-radio__label) {
    display: none;
  }
}
</style>
