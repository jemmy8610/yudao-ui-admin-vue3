<template>
  <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
    <el-table-column label="地址編號" align="center" prop="id" width="150px" />
    <el-table-column label="收件人名稱" align="center" prop="name" width="150px" />
    <el-table-column label="手機號碼" align="center" prop="mobile" width="150px" />
    <el-table-column label="所在地區" align="center" prop="areaName" width="150px" />
    <el-table-column label="收件詳細地址" align="center" prop="detailAddress" />
    <el-table-column label="是否預設" align="center" prop="defaultStatus" width="150px">
      <template #default="scope">
        <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="Number(scope.row.defaultStatus)" />
      </template>
    </el-table-column>
    <el-table-column
      label="建立時間"
      align="center"
      prop="createTime"
      :formatter="dateFormatter"
      width="180px"
    />
  </el-table>
</template>
<script lang="ts" setup>
import { DICT_TYPE } from '@/utils/dict'
import { dateFormatter } from '@/utils/formatTime'
import * as AddressApi from '@/api/member/address'

const { userId }: { userId: number } = defineProps({
  userId: {
    type: Number,
    required: true
  }
})

const loading = ref(true) // 列表的載入中
const list = ref([]) // 列表的資料

/** 查詢列表 */
const getList = async () => {
  loading.value = true
  try {
    list.value = await AddressApi.getAddressList({ userId })
  } finally {
    loading.value = false
  }
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>

<style scoped lang="scss"></style>
