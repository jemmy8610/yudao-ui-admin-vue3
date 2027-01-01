<script lang="ts" setup>
import type { UploadInstance, UploadRequestOptions } from 'element-plus'
import { getFilePage } from '@/api/infra/file'
import { useUpload } from '@/components/UploadFile/src/useUpload'

defineOptions({ name: 'ImageSelect' })

const props = withDefaults(
  defineProps<{
    value?: string
    multiple?: boolean // 多圖位（如輪播圖）時為 true：可勾選多張，提交時按勾選順序發出 select-multiple，由表單從當前圖片位起依次填入；為 false 時只選一張
  }>(),
  {
    value: '',
    multiple: false
  }
)
const emit = defineEmits<{
  'update:value': [url: any]
  change: [url: any]
  'select-multiple': [value: any[]]
}>()

const columns = [
  {
    label: '',
    field: 'id',
    primaryKey: true, // 根據主鍵查詢詳情或者根據主鍵刪除時, 主鍵的
    tableHide: true // 表格中不顯示
  },
  {
    label: '圖片縮圖', // 列名稱，必填
    field: 'url', // 欄位名，必填
    columnType: 'imgPreview' // 圖片     不設定預設text
  }
] // 表格列：圖片縮圖（id 列不顯示）

const message = useMessage()
const imgUrl = ref('')
const isShow = ref(false)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10
})
const currentRow = ref<any>(null) // 表格中當前選中的記錄
const checkedRows = ref<any[]>([]) // 多圖位時勾選的記錄，按勾選順序
const records = ref<any[]>([]) // 介面返回的記錄列表
const total = ref(0) // 介面返回的總條數
const uploadRef = ref<UploadInstance>()

watch(
  () => props.value,
  (val) => {
    imgUrl.value = val || ''
  },
  { immediate: true }
)

/** 回傳選中的地址 */
function emitValue(url) {
  emit('update:value', url)
  emit('change', url)
}

/** 開啟圖片選擇彈窗 */
function openFileDialog() {
  isShow.value = true
  handleQueryPageList()
}

/** 頁碼改變 */
function handleCurrentChange(pageNo) {
  queryParams.pageNo = pageNo
  handleQueryPageList()
}

/** 每頁size改變時 */
function handleSizeChange(val) {
  queryParams.pageNo = 1
  queryParams.pageSize = val
  handleQueryPageList()
}

/** 列表查詢：宿主檔案服務的圖片分頁 */
async function handleQueryPageList() {
  let data
  try {
    data = await getFilePage({
      pageNo: queryParams.pageNo,
      pageSize: queryParams.pageSize,
      type: 'image' // 只查圖片；分頁引數型別 PageParam 裡沒有這一項
    } as PageParam)
  } catch {
    return // 失敗時宿主請求封裝已提示，列表保持原樣
  }
  records.value = data.list
  total.value = data.total
}

/** el-upload 的 http-request：上傳走宿主檔案服務，成功後重新整理列表 */
async function handleUploadRequest(options: UploadRequestOptions) {
  let uploaded = false
  try {
    // 上傳後馬上重新整理檔案列表：前端直連上傳時要等檔案登記完成，否則新圖還不在列表裡
    await useUpload(undefined, { waitForFileRecord: true }).httpRequest(options.file)
    uploaded = true
  } catch (error: any) {
    message.error(error?.message || '上傳失敗！')
  }
  // 清除 el-upload 元件中的檔案
  uploadRef.value?.clearFiles()
  if (uploaded) {
    // 觸發查詢按鈕
    handleQueryPageList()
  }
}

/** 記錄當前行 */
function handleCurrentRowChange(row) {
  currentRow.value = row
}

/** 記錄勾選的圖片 */
function handleSelectionChange(rows) {
  checkedRows.value = rows
}

/** 雙擊：只選這一張填入當前圖片位（多圖位時也不帶上已勾選的） */
function handleSelectionDblclick(row) {
  currentRow.value = row
  submitCurrentRow()
}

/** 提交：多圖位且勾選了圖片時按勾選順序整體回傳，否則按當前行選一張 */
function submitSelect() {
  if (props.multiple && checkedRows.value.length > 0) {
    emit(
      'select-multiple',
      checkedRows.value.map((row) => row.url)
    )
    closeDialog()
    return
  }
  submitCurrentRow()
}

/** 選當前行這一張，填入當前圖片位 */
function submitCurrentRow() {
  if (!currentRow.value) {
    message.warning('請選擇圖片')
    return
  }
  imgUrl.value = currentRow.value.url
  emitValue(currentRow.value.url)
  closeDialog()
}

/** 輸入過程中：去掉首尾空格（同原來的 v-model.trim），只更新表單值，不觸發 change（元件在提交時才重新整理） */
function inputUrl(val: string) {
  imgUrl.value = (val || '').trim()
  emit('update:value', imgUrl.value)
}

/** 提交輸入的圖片地址 */
function changeInput(val) {
  imgUrl.value = (val || '').trim()
  emitValue(imgUrl.value)
}

/** 彈窗關閉之前需要執行的邏輯 */
function closeDialog() {
  records.value = []
  total.value = 0
  isShow.value = false
  currentRow.value = null
  checkedRows.value = []
}
</script>

<template>
  <div>
    <!-- 輸入時同步回表單值（同表單裡的文字輸入框），失焦、回車時再提交：切換元件後輸入框隨表單值換成新元件的地址 -->
    <ElInput
      clearable
      :model-value="imgUrl"
      size="small"
      @update:model-value="inputUrl"
      @change="changeInput"
    >
      <template #append>
        <i class="iconfont iconfolder-o" @click="openFileDialog"></i>
      </template>
    </ElInput>
    <ElDialog
      title="圖片選擇"
      width="60%"
      :close-on-click-modal="false"
      v-model="isShow"
      :before-close="closeDialog"
      :append-to-body="true"
      class="image-select-dialog"
    >
      <div v-if="isShow">
        <div class="mb-20px">
          <!-- 可一次選多張，每張分別走宿主檔案服務上傳 -->
          <ElUpload
            ref="uploadRef"
            accept="image/*"
            multiple
            :http-request="handleUploadRequest"
            :show-file-list="false"
            class="inline-block mr-12px align-top"
          >
            <ElButton type="primary"> <Icon icon="ep:upload" />檔案上傳 </ElButton>
          </ElUpload>
          <ElButton type="primary" @click="submitSelect">提交</ElButton>
          <ElButton @click="closeDialog">取消</ElButton>
          <span v-if="multiple" class="ml-12px text-12px text-[#c0c4cc]">
            勾選多張時，從當前圖片位起按勾選順序依次填入後面的圖片位
          </span>
        </div>

        <div>
          <div>
            <ElTable
              :data="records"
              border
              row-key="id"
              highlight-current-row
              @row-dblclick="handleSelectionDblclick"
              @current-change="handleCurrentRowChange"
              @selection-change="handleSelectionChange"
            >
              <!-- 多圖位（如輪播圖）才可勾選多張；翻頁後保留已勾選的 -->
              <ElTableColumn v-if="multiple" type="selection" width="50" reserve-selection />
              <ElTableColumn label="序號" width="80" align="center">
                <template #default="scope">
                  {{ (queryParams.pageNo - 1) * queryParams.pageSize + scope.$index + 1 }}
                </template>
              </ElTableColumn>

              <template v-for="(item, index) in columns" :key="index">
                <ElTableColumn
                  v-if="item.tableHide != true && item.columnType != 'expand'"
                  :prop="item.field"
                  :label="item.label"
                  :min-width="110"
                  align="center"
                >
                  <template #default="scope">
                    <div v-if="item.columnType === 'imgPreview'">
                      <ElImage
                        class="w-120px h-80px"
                        fit="contain"
                        :src="scope.row[item.field]"
                        :preview-src-list="[scope.row[item.field]]"
                        preview-teleported
                      />
                    </div>
                    <span v-else>{{ scope.row[item.field] }}</span>
                  </template>
                </ElTableColumn>
              </template>
            </ElTable>

            <div class="mt-20px text-right">
              <ElPagination
                v-show="total > 0"
                background
                v-model:current-page="queryParams.pageNo"
                :page-sizes="[10, 20, 30, 50]"
                :page-size="queryParams.pageSize"
                layout="total, sizes, prev, pager, next, jumper"
                :total="total"
                @size-change="handleSizeChange"
                @current-change="handleCurrentChange"
              />
            </div>
          </div>
        </div>
      </div>
    </ElDialog>
  </div>
</template>

<style lang="scss">
/* 彈窗掛在 body 下（append-to-body），樣式限定在彈窗自己的類名下 */
.image-select-dialog {
  /* 與原版一致：深色彈窗、藍色標題欄 */
  --el-dialog-padding-primary: 0px;
  --el-bg-color: #1b1e25;
  --el-fill-color-blank: #1b1e25;
  --el-text-color-primary: #c0c4cc;
  --el-text-color-regular: #c0c4cc;
  --el-border-color-lighter: #2b3a52;
  --el-table-bg-color: transparent;
  --el-table-tr-bg-color: transparent;
  --el-table-header-bg-color: transparent;
  --el-table-row-hover-bg-color: #263445;
  --el-table-border-color: #2b3a52;
  --el-table-header-text-color: #c0c4cc;

  padding: 0;
  background: #1b1e25;

  .el-dialog__header {
    padding: 16px;
    margin-right: 0;
    background-color: rgb(48 77 167);
  }

  .el-dialog__title {
    color: #fff;
  }

  .el-dialog__headerbtn .el-dialog__close {
    color: #fff;
  }

  .el-dialog__body {
    max-height: calc(90vh - 120px);
    padding: 20px;
    overflow-y: auto;
  }

  /* 表格當前行 */
  .el-table__body tr.current-row > td.el-table__cell {
    color: #fff !important;
    background-color: #409eff !important;
  }
}
</style>
