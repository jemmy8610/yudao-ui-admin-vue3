<template>
  <doc-alert title="上傳下載" url="https://doc.iocoder.cn/file/" />
  <!-- 搜尋 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="檔案路徑" prop="path">
        <el-input
          v-model="queryParams.path"
          placeholder="請輸入檔案路徑"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="檔案型別" prop="type" width="80">
        <el-input
          v-model="queryParams.type"
          placeholder="請輸入檔案型別"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="建立時間" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="開始日期"
          end-placeholder="結束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜尋</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重設</el-button>
        <el-button type="primary" plain @click="openForm">
          <Icon icon="ep:upload" class="mr-5px" /> 上傳檔案
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['infra:file:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批次刪除
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <el-table-column type="selection" width="55" />
      <el-table-column label="檔名" align="center" prop="name" :show-overflow-tooltip="true" />
      <el-table-column label="檔案路徑" align="center" prop="path" :show-overflow-tooltip="true" />
      <el-table-column label="URL" align="center" prop="url" :show-overflow-tooltip="true" />
      <el-table-column
        label="檔案大小"
        align="center"
        prop="size"
        width="120"
        :formatter="fileSizeFormatter"
      />
      <el-table-column label="檔案型別" align="center" prop="type" width="180px" />
      <el-table-column label="檔案內容" align="center" prop="url" width="130px">
        <template #default="{ row }">
          <!-- 圖片保留縮圖，點選與其他檔案一樣在統一彈窗中預覽 -->
          <el-image
            v-if="row.type?.includes('image')"
            class="h-80px w-80px cursor-pointer"
            lazy
            :src="row.url"
            fit="cover"
            @click="openPreview(row)"
          />
          <template v-else>
            <el-link type="primary" :underline="false" @click="openPreview(row)">預覽</el-link>
            <el-link
              class="ml-12px"
              type="primary"
              download
              :href="row.url"
              :underline="false"
              target="_blank"
            >
              下載
            </el-link>
          </template>
        </template>
      </el-table-column>
      <el-table-column
        label="上傳時間"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateFormatter"
      />
      <el-table-column label="操作" align="center">
        <template #default="scope">
          <el-button link type="primary" @click="copyToClipboard(scope.row.url)">
            複製連結
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['infra:file:delete']"
          >
            刪除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分頁 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 表單彈窗：新增/修改 -->
  <FileForm ref="formRef" @success="getList" />
  <!-- 檔案預覽彈窗 -->
  <FilePreviewDialog ref="previewRef" />
</template>
<script lang="ts" setup>
import { fileSizeFormatter } from '@/utils'
import { dateFormatter } from '@/utils/formatTime'
import * as FileApi from '@/api/infra/file'
import FileForm from './FileForm.vue'
import { FilePreviewDialog } from '@/components/FilePreview'
import { useClipboard } from '@vueuse/core'

defineOptions({ name: 'InfraFile' })

const message = useMessage() // 訊息彈窗
const { t } = useI18n() // 國際化

const loading = ref(true) // 列表的載入中
const total = ref(0) // 列表的總頁數
const list = ref([]) // 列表的資料
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  type: undefined,
  path: undefined,
  createTime: []
})
const queryFormRef = ref() // 搜尋的表單

/** 查詢列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await FileApi.getFilePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜尋按鈕操作 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 重設按鈕操作 */
const resetQuery = () => {
  queryFormRef.value.resetFields()
  handleQuery()
}

/** 新增/修改操作 */
const formRef = ref()
const openForm = () => {
  formRef.value.open()
}

/** 預覽操作：檔名用於識別型別，type 為 MIME，由預覽元件轉換為副檔名 */
const previewRef = ref<InstanceType<typeof FilePreviewDialog>>()
const openPreview = (row: { url: string; name: string; type?: string }) => {
  previewRef.value?.open({
    url: row.url,
    fileName: row.name,
    fileType: row.type,
    downloadable: true
  })
}

/** 複製到剪貼簿方法 */
const copyToClipboard = async (text: string) => {
  const { copy, copied, isSupported } = useClipboard({ legacy: true, source: text })
  if (!isSupported) {
    message.error(t('common.copyError'))
    return
  }
  await copy()
  if (unref(copied)) {
    message.success(t('common.copySuccess'))
  }
}

/** 刪除按鈕操作 */
const handleDelete = async (id: number) => {
  try {
    // 刪除的二次確認
    await message.delConfirm()
    // 發起刪除
    await FileApi.deleteFile(id)
    message.success(t('common.delSuccess'))
    // 重新整理列表
    await getList()
  } catch {}
}

/** 批次刪除按鈕操作 */
const checkedIds = ref<number[]>([])
const handleRowCheckboxChange = (rows) => {
  checkedIds.value = rows.map((row) => row.id)
}

const handleDeleteBatch = async () => {
  try {
    // 刪除的二次確認
    await message.delConfirm()
    // 發起批次刪除
    await FileApi.deleteFileList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    // 重新整理列表
    await getList()
  } catch {}
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
