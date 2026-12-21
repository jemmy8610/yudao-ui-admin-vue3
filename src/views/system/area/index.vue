<template>
  <doc-alert title="地區 & IP" url="https://doc.iocoder.cn/area-and-ip/" />

  <!-- 操作欄 -->
  <ContentWrap>
    <el-button type="primary" plain @click="openForm()">
      <Icon icon="ep:plus" class="mr-5px" /> IP 查詢
    </el-button>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <div style="width: 100%; height: 700px">
      <!-- AutoResizer 自動調節大小 -->
      <el-auto-resizer>
        <template #default="{ height, width }">
          <!-- Virtualized Table 虛擬化表格：高效能，解決表格在大資料量下的卡頓問題 -->
          <el-table-v2
            v-loading="loading"
            :columns="columns"
            :data="list"
            :width="width"
            :height="height"
            expand-column-key="id"
          />
        </template>
      </el-auto-resizer>
    </div>
  </ContentWrap>

  <!-- 表單彈窗：新增/修改 -->
  <AreaForm ref="formRef" />
</template>
<script setup lang="tsx">
import { Column } from 'element-plus'
import AreaForm from './AreaForm.vue'
import * as AreaApi from '@/api/system/area'

defineOptions({ name: 'SystemArea' })

// 表格的 column 欄位
const columns: Column[] = [
  {
    dataKey: 'id', // 需要渲染當前列的資料欄位
    title: '編號', // 顯示在單元格表頭的文字
    width: 400, // 當前列的寬度，必須設定
    fixed: true, // 是否固定列
    key: 'id' // 樹形展開對應的 key
  },
  {
    dataKey: 'name',
    title: '地名',
    width: 200
  }
]
const loading = ref(true) // 列表的載入中
const list = ref([]) // 表格的資料

/** 獲得資料列表 */
const getList = async () => {
  loading.value = true
  try {
    list.value = await AreaApi.getAreaTree()
  } finally {
    loading.value = false
  }
}

/** 新增/修改操作 */
const formRef = ref()
const openForm = () => {
  formRef.value.open()
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
