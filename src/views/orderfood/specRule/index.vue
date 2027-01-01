<template>
  <ContentWrap>
    <!-- 搜尋與操作工具列 -->
    <div class="flex flex-wrap items-center justify-between gap-12px">
      <el-form
        ref="queryFormRef"
        :model="queryParams"
        :inline="true"
        class="-mb-15px"
        @submit.prevent
      >
        <el-form-item label="規格名稱" prop="ruleName">
          <el-input
            v-model="queryParams.ruleName"
            placeholder="請輸入規格名稱"
            clearable
            class="!w-220px"
            @keyup.enter="handleQuery"
            @clear="handleQuery"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" plain @click="handleQuery">
            <Icon icon="ep:search" class="mr-5px" /> 搜尋
          </el-button>
          <el-button @click="resetQuery">
            <Icon icon="ep:refresh-left" class="mr-5px" /> 重設
          </el-button>
        </el-form-item>
      </el-form>

      <div class="flex items-center gap-8px">
        <el-button @click="getList">
          <Icon icon="ep:refresh" class="mr-5px" /> 重新整理
        </el-button>
        <el-button
          type="primary"
          @click="openForm('create')"
          v-hasPermi="['orderfood:spec-rule:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </div>
    </div>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" stripe>
      <el-table-column label="ID" prop="id" align="center" width="80" />
      <el-table-column label="規格名稱" prop="ruleName" min-width="160" />
      <el-table-column label="規格值" prop="ruleValue" min-width="320">
        <template #default="scope">
          <div
            v-for="(item, index) in scope.row.ruleValue || []"
            :key="index"
            class="leading-24px"
          >
            <span class="font-500 text-[var(--el-text-color-primary)]">{{ item.value }}</span>
            <span class="mx-4px text-[var(--el-text-color-secondary)]">:</span>
            <span class="text-[var(--el-text-color-regular)]">
              {{ (item.detail || []).join(',') }}
            </span>
          </div>
          <span v-if="!scope.row.ruleValue || scope.row.ruleValue.length === 0" class="text-gray-400">
            -
          </span>
        </template>
      </el-table-column>
      <el-table-column
        label="建立時間"
        prop="createTime"
        align="center"
        width="180"
        :formatter="dateFormatter"
      />
      <el-table-column label="操作" align="center" width="150" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="openForm('update', scope.row.id)"
            v-hasPermi="['orderfood:spec-rule:update']"
          >
            編輯
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['orderfood:spec-rule:delete']"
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

  <!-- 表單抽屜：新增/編輯 -->
  <SpecRuleForm ref="formRef" @success="getList" />
</template>

<script setup lang="ts">
import { dateFormatter } from '@/utils/formatTime'
import * as SpecRuleApi from '@/api/orderfood/specRule'
import SpecRuleForm from './SpecRuleForm.vue'

defineOptions({ name: 'OrderFoodSpecRule' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<SpecRuleApi.SpecRuleVO[]>([])
const queryFormRef = ref()
const queryParams = reactive<SpecRuleApi.SpecRulePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  ruleName: undefined
})

/** 查詢商品規格列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await SpecRuleApi.getSpecRulePage(queryParams)
    list.value = data.list || []
    total.value = data.total || 0
  } finally {
    loading.value = false
  }
}

/** 搜尋按鈕操作 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 重設搜尋條件 */
const resetQuery = () => {
  queryParams.ruleName = undefined
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 開啟新增/編輯抽屜 */
const formRef = ref()
const openForm = (type: 'create' | 'update', id?: number) => {
  formRef.value?.open(type, id)
}

/** 刪除商品規格 */
const handleDelete = async (id: number) => {
  try {
    await message.delConfirm()
    await SpecRuleApi.deleteSpecRule(id)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

onMounted(() => {
  getList()
})
</script>
