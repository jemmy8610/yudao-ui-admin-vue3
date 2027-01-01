<template>
  <doc-alert title="會員等級、積分、簽到" url="https://doc.iocoder.cn/member/level/" />

  <ContentWrap>
    <!-- 搜尋工作列 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="等級名稱" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="請輸入等級名稱"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="狀態" prop="status">
        <el-select v-model="queryParams.status" placeholder="請選擇狀態" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜尋</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重設</el-button>
        <el-button type="primary" @click="openForm('create')" v-hasPermi="['member:level:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="編號" align="center" prop="id" min-width="60" />
      <el-table-column label="等級圖示" align="center" prop="icon" min-width="80">
        <template #default="scope">
          <el-image
            :src="scope.row.icon"
            class="h-30px w-30px"
            :preview-src-list="[scope.row.icon]"
          />
        </template>
      </el-table-column>
      <el-table-column label="等級背景圖" align="center" prop="backgroundUrl" min-width="100">
        <template #default="scope">
          <el-image
            :src="scope.row.backgroundUrl"
            class="h-30px w-30px"
            :preview-src-list="[scope.row.backgroundUrl]"
          />
        </template>
      </el-table-column>
      <el-table-column label="等級名稱" align="center" prop="name" min-width="100" />
      <el-table-column label="等級" align="center" prop="level" min-width="60" />
      <el-table-column label="升級經驗" align="center" prop="experience" min-width="80" />
      <el-table-column label="享受折扣(%)" align="center" prop="discountPercent" min-width="110" />
      <el-table-column label="狀態" align="center" prop="status" min-width="70">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="建立時間"
        align="center"
        prop="createTime"
        :formatter="dateFormatter"
        min-width="170"
      />
      <el-table-column label="操作" align="center" min-width="110px" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="openForm('update', scope.row.id)"
            v-hasPermi="['member:level:update']"
          >
            編輯
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['member:level:delete']"
          >
            刪除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </ContentWrap>

  <!-- 表單彈窗：新增/修改 -->
  <LevelForm ref="formRef" @success="getList" />
</template>

<script setup lang="ts">
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { dateFormatter } from '@/utils/formatTime'
import * as LevelApi from '@/api/member/level'
import LevelForm from './LevelForm.vue'

/** 會員等級管理 **/
defineOptions({ name: 'MemberLevel' })

const message = useMessage() // 訊息彈窗
const { t } = useI18n() // 國際化

const loading = ref(true) // 列表的載入中
const list = ref([]) // 列表的資料
const queryParams = reactive({
  name: null,
  status: null
})
const queryFormRef = ref() // 搜尋的表單

/** 查詢列表 */
const getList = async () => {
  loading.value = true
  try {
    list.value = await LevelApi.getLevelList(queryParams)
  } finally {
    loading.value = false
  }
}

/** 搜尋按鈕操作 */
const handleQuery = () => {
  getList()
}

/** 重設按鈕操作 */
const resetQuery = () => {
  queryFormRef.value.resetFields()
  handleQuery()
}

/** 新增/修改操作 */
const formRef = ref()
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id)
}

/** 刪除按鈕操作 */
const handleDelete = async (id: number) => {
  try {
    // 刪除的二次確認
    await message.delConfirm()
    // 發起刪除
    await LevelApi.deleteLevel(id)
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
