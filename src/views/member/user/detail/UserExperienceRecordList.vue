<template>
  <ContentWrap>
    <!-- 搜尋工作列 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="業務型別" prop="bizType">
        <el-select
          v-model="queryParams.bizType"
          placeholder="請選擇業務型別"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MEMBER_EXPERIENCE_BIZ_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="標題" prop="title">
        <el-input
          v-model="queryParams.title"
          placeholder="請輸入標題"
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
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="編號" align="center" prop="id" width="150px" />
      <el-table-column
        label="獲得時間"
        align="center"
        prop="createTime"
        :formatter="dateFormatter"
      />
      <el-table-column label="經驗" align="center" prop="experience" width="150px">
        <template #default="scope">
          <el-tag v-if="scope.row.experience > 0" class="ml-2" type="success" effect="dark">
            +{{ scope.row.experience }}
          </el-tag>
          <el-tag v-else class="ml-2" type="danger" effect="dark">
            {{ scope.row.experience }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="總經驗" align="center" prop="totalExperience" width="150px">
        <template #default="scope">
          <el-tag class="ml-2" effect="dark">
            {{ scope.row.totalExperience }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="標題" align="center" prop="title" width="150px" />
      <el-table-column label="描述" align="center" prop="description" />
      <el-table-column label="業務編號" align="center" prop="bizId" width="150px" />
      <el-table-column label="業務型別" align="center" prop="bizType" width="150px">
        <!--   TODO 芋艿：此處應建立對應的字典 -->
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.MEMBER_EXPERIENCE_BIZ_TYPE" :value="scope.row.bizType" />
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
</template>

<script setup lang="ts">
import { dateFormatter } from '@/utils/formatTime'
import * as ExperienceRecordApi from '@/api/member/experience-record/index'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'UserExperienceRecordList' })

const loading = ref(true) // 列表的載入中
const total = ref(0) // 列表的總頁數
const list = ref<ExperienceRecordApi.ExperienceRecordVO[]>([]) // 列表的資料
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  userId: undefined as number | undefined,
  bizId: undefined as number | undefined,
  bizType: undefined as number | undefined,
  title: undefined as string | undefined,
  description: undefined as string | undefined,
  experience: undefined as number | undefined,
  totalExperience: undefined as number | undefined,
  createTime: []
})
const queryFormRef = ref() // 搜尋的表單
/** 查詢列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await ExperienceRecordApi.getExperienceRecordPage(queryParams)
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

const { userId } = defineProps({
  userId: {
    type: Number,
    required: true
  }
})
/** 初始化 **/
onMounted(() => {
  queryParams.userId = userId
  getList()
})
</script>
