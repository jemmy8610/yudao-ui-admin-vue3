<!--
  會員彈窗選擇器（支援單選/多選）

  Props:
    multiple — true 多選（checkbox），false 單選（radio）
  Events:
    selected(rows: UserVO[]) — 確認選擇後觸發
  Expose:
    open(rows: UserVO[]) — 開啟彈窗並回顯選中項
-->
<template>
  <Dialog v-model="dialogVisible" title="選擇會員" width="900px" append-to-body>
    <!-- 搜尋 -->
    <ContentWrap>
      <el-form :model="queryParams" :inline="true" class="-mb-15px" label-width="85px">
        <el-form-item label="會員暱稱">
          <el-input
            v-model="queryParams.nickname"
            placeholder="請輸入會員暱稱"
            clearable
            class="!w-220px"
            @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item label="會員編號">
          <el-input-number v-model="queryParams.id" :min="1" :controls="false" class="!w-220px" />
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
    <!-- 列表 -->
    <ContentWrap>
      <el-table
        v-loading="loading"
        :data="list"
        :stripe="true"
        :show-overflow-tooltip="true"
        row-key="id"
        :highlight-current-row="!multiple"
        @row-click="handleRowClick"
        @row-dblclick="handleRowDblClick"
      >
        <el-table-column width="55" align="center">
          <template v-if="multiple" #header>
            <el-checkbox
              :model-value="allSelected"
              :indeterminate="partSelected"
              @change="(checked) => togglePage(checked === true)"
            />
          </template>
          <template #default="{ row }">
            <el-checkbox
              v-if="multiple"
              :model-value="selectedRows.has(row.id!)"
              @change="(checked) => toggleRow(row, checked === true)"
            />
            <el-radio
              v-else
              :model-value="selectedRadioId"
              :value="row.id"
              @change="() => selectRow(row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="會員編號" align="center" prop="id" width="120" />
        <el-table-column label="頭像" align="center" width="70">
          <template #default="{ row }">
            <el-avatar :src="row.avatar" :size="32" />
          </template>
        </el-table-column>
        <el-table-column label="會員暱稱" prop="nickname" min-width="150" />
      </el-table>
      <Pagination
        :total="total"
        v-model:page="queryParams.pageNo"
        v-model:limit="queryParams.pageSize"
        @pagination="getList"
      />
    </ContentWrap>
    <template #footer>
      <span v-if="multiple" class="mr-12px text-sm text-[var(--el-text-color-secondary)]"
        >已選 {{ selectedRows.size }} 位</span
      >
      <el-button type="primary" @click="confirmSelect">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script setup lang="ts">
import * as MemberApi from '@/api/member/user'

defineOptions({ name: 'MemberUserSelectDialog' })

const props = defineProps<{
  multiple?: boolean // true 多選，false 單選
}>()
const emit = defineEmits<{
  selected: [rows: MemberApi.UserVO[]]
}>()
const message = useMessage()
const dialogVisible = ref(false) // 彈窗是否展示
const loading = ref(false) // 列表載入中
const list = ref<MemberApi.UserVO[]>([]) // 會員列表
const total = ref(0) // 總條數

// ==================== 選中狀態 ====================
const selectedRows = ref(new Map<number, MemberApi.UserVO>()) // 跨頁選中的會員
const selectedRadioId = computed(() => selectedRows.value.keys().next().value)
const allSelected = computed(() => {
  return list.value.length > 0 && list.value.every((row) => selectedRows.value.has(row.id!))
})
const partSelected = computed(() => {
  return !allSelected.value && list.value.some((row) => selectedRows.value.has(row.id!))
})

// ==================== 會員查詢 ====================
const queryParams = reactive({
  pageNo: 1, // 頁碼
  pageSize: 10, // 每頁條數
  id: undefined as number | undefined, // 會員編號
  nickname: undefined as string | undefined // 會員暱稱
})
let requestId = 0

/** 查詢會員列表 */
const getList = async () => {
  const current = ++requestId
  loading.value = true
  try {
    const data = await MemberApi.getUserSelectPage(queryParams)
    if (current !== requestId) return
    list.value = data.list
    total.value = data.total
  } finally {
    if (current === requestId) loading.value = false
  }
}

/** 搜尋按鈕操作 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 重設按鈕操作 */
const resetQuery = () => {
  queryParams.nickname = undefined
  queryParams.id = undefined
  handleQuery()
}

/** 選擇一位會員 */
const selectRow = (row: MemberApi.UserVO) => {
  selectedRows.value = new Map([[row.id!, row]])
}

/** 勾選一位會員 */
const toggleRow = (row: MemberApi.UserVO, checked: boolean) => {
  if (checked) {
    selectedRows.value.set(row.id!, row)
  } else {
    selectedRows.value.delete(row.id!)
  }
}

/** 勾選目前頁會員 */
const togglePage = (checked: boolean) => {
  list.value.forEach((row) => toggleRow(row, checked))
}

/** 點選表格行 */
const handleRowClick = (row: MemberApi.UserVO) => {
  if (!props.multiple) {
    selectRow(row)
  }
}

/** 雙擊表格行 */
const handleRowDblClick = (row: MemberApi.UserVO) => {
  if (props.multiple) {
    toggleRow(row, !selectedRows.value.has(row.id!))
    return
  }
  selectRow(row)
  confirmSelect()
}

/** 確認選擇 */
const confirmSelect = () => {
  if (!selectedRows.value.size) {
    message.warning('請選擇會員')
    return
  }
  emit('selected', Array.from(selectedRows.value.values()))
  dialogVisible.value = false
}

/** 開啟彈窗 */
const open = (rows: MemberApi.UserVO[] = []) => {
  selectedRows.value = new Map(rows.map((row) => [row.id!, row]))
  queryParams.nickname = undefined
  queryParams.id = undefined
  queryParams.pageNo = 1
  dialogVisible.value = true
  getList()
}
defineExpose({ open }) // 提供 open 方法
</script>
