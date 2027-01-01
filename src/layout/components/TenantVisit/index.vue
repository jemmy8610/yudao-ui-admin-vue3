<template>
  <div>
    <el-select
      filterable
      placeholder="請選擇租戶"
      class="!w-180px"
      v-model="value"
      @change="handleChange"
      clearable
    >
      <el-option v-for="item in tenants" :key="item.id" :label="item.name" :value="item.id" />
    </el-select>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted } from 'vue'
import * as TenantApi from '@/api/system/tenant'
import { getVisitTenantId, setVisitTenantId } from '@/utils/auth'
import { useMessage } from '@/hooks/web/useMessage'
import { useTagsView } from '@/hooks/web/useTagsView'

const message = useMessage() // 訊息彈窗
const tagsView = useTagsView() // 頁籤操作

const value = ref(getVisitTenantId()) // 目前選中的租戶 ID
const tenants = ref<any[]>([]) // 租戶列表

const handleChange = (id: number) => {
  // 設定訪問租戶 ID
  setVisitTenantId(id)
  // 關閉其他頁籤，只保留目前頁
  tagsView.closeOther()
  // 重新整理目前頁面
  tagsView.refreshPage()
  // 提示切換成功
  const tenant = tenants.value.find((item) => item.id === id)
  if (tenant) {
    message.success(`切換目前租戶為: ${tenant.name}`)
  }
}

onMounted(async () => {
  tenants.value = await TenantApi.getTenantList()
})
</script>
