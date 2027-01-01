<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="1120px" scroll max-height="68vh">
    <el-tabs v-model="activeTab">
      <el-tab-pane label="全部訂單" name="all">
        <!-- 1:1 對應參考站相關訂單篩選條件 -->
        <div class="mb-12px flex flex-col gap-10px">
          <div class="flex flex-wrap items-center gap-8px">
            <span class="text-13px text-gray-600">訂單狀態：</span>
            <el-radio-group v-model="statusFilter" size="small" @change="handleQuery">
              <el-radio-button value="ALL">全部</el-radio-button>
              <el-radio-button :value="0">未支付</el-radio-button>
              <el-radio-button :value="10">備餐中</el-radio-button>
              <el-radio-button :value="20">待取餐</el-radio-button>
              <el-radio-button :value="30">已完成</el-radio-button>
              <el-radio-button :value="40">退款單</el-radio-button>
              <el-radio-button :value="60">已取消</el-radio-button>
            </el-radio-group>
          </div>

          <div class="flex flex-wrap items-center gap-8px">
            <span class="text-13px text-gray-600">支付方式：</span>
            <el-radio-group v-model="payTypeFilter" size="small" @change="handleQuery">
              <el-radio-button value="ALL">全部</el-radio-button>
              <el-radio-button
                v-for="item in PAY_TYPE_OPTIONS"
                :key="item.value"
                :value="item.value"
              >
                {{ item.label }}
              </el-radio-button>
            </el-radio-group>
          </div>

          <el-form :inline="true" :model="queryParams" class="-mb-14px" @submit.prevent>
            <el-form-item label="訂單號">
              <el-input
                v-model="queryParams.orderNo"
                placeholder="請輸入訂單號"
                clearable
                class="!w-180px"
                @keyup.enter="handleQuery"
              />
            </el-form-item>
            <el-form-item label="買家暱稱">
              <el-input
                v-model="queryParams.userNickname"
                placeholder="請輸入買家暱稱"
                clearable
                class="!w-160px"
                @keyup.enter="handleQuery"
              />
            </el-form-item>
            <el-form-item label="買家電話">
              <el-input
                v-model="queryParams.userMobile"
                placeholder="請輸入買家電話"
                clearable
                class="!w-160px"
                @keyup.enter="handleQuery"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" plain @click="handleQuery">
                <Icon icon="ep:search" class="mr-4px" /> 搜尋
              </el-button>
              <el-button @click="resetQuery">
                <Icon icon="ep:refresh-left" class="mr-4px" /> 重設
              </el-button>
            </el-form-item>
          </el-form>
        </div>

        <el-table v-loading="loading" :data="list" stripe border>
          <el-table-column label="ID" prop="id" align="center" width="76" />
          <el-table-column label="門店" prop="storeName" align="center" width="100" />
          <el-table-column label="桌號 / 樓層" align="center" width="120">
            <template #default="{ row }">
              <span>{{ row.deskNumber || currentDesk?.number || '-' }}</span>
              <span v-if="row.floorName" class="ml-4px text-12px text-gray-500">
                ({{ row.floorName }})
              </span>
            </template>
          </el-table-column>
          <el-table-column
            label="訂單號"
            prop="orderNo"
            align="center"
            min-width="165"
            show-overflow-tooltip
          />
          <el-table-column label="買家資訊" min-width="140">
            <template #default="{ row }">
              <div class="text-13px leading-5">
                <div>{{ row.userNickname || '訪客' }}</div>
                <div class="text-12px text-gray-500">{{ row.userMobile || '-' }}</div>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="商品資訊" min-width="200">
            <template #default="{ row }">
              <div v-if="row.items?.length" class="flex flex-col gap-2px text-12px">
                <div v-for="item in row.items" :key="item.id" class="truncate">
                  {{ item.productName }} × {{ item.quantity }}
                </div>
              </div>
              <span v-else class="text-gray-400">-</span>
            </template>
          </el-table-column>
          <el-table-column label="實際支付" align="center" width="100">
            <template #default="{ row }">
              <span>${{ formatAmount(row.payPrice) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="支付方式" align="center" width="100">
            <template #default="{ row }">
              <span>{{ getPayTypeLabel(row.payType) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="支付時間" align="center" width="160">
            <template #default="{ row }">
              <span>{{ row.payTime ? formatDate(row.payTime) : '-' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="訂單狀態" align="center" width="95">
            <template #default="{ row }">
              <el-tag :type="getOrderStatusMeta(row.status).type" size="small">
                {{ getOrderStatusMeta(row.status).label }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="新增時間" align="center" width="160">
            <template #default="{ row }">
              <span>{{ formatDate(row.createTime) }}</span>
            </template>
          </el-table-column>
        </el-table>

        <Pagination
          :total="total"
          v-model:page="queryParams.pageNo"
          v-model:limit="queryParams.pageSize"
          @pagination="getList"
        />
      </el-tab-pane>
    </el-tabs>

    <template #footer>
      <el-button @click="dialogVisible = false">關 閉</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { formatDate } from '@/utils/formatTime'
import type { DeskVO } from '@/api/orderfood/desk'
import {
  formatAmount,
  getOrderStatusMeta,
  getPayTypeLabel,
  getPickupOrderPage,
  PAY_TYPE_OPTIONS,
  type PickupOrderPageReqVO,
  type PickupOrderVO
} from '@/api/orderfood/pickupOrder'

defineOptions({ name: 'OrderFoodDeskOrderDialog' })

const dialogVisible = ref(false)
const activeTab = ref('all')
const loading = ref(false)
const total = ref(0)
const list = ref<PickupOrderVO[]>([])
const currentDesk = ref<DeskVO | null>(null)
const statusFilter = ref<'ALL' | number>('ALL')
const payTypeFilter = ref<'ALL' | number>('ALL')

const queryParams = reactive<PickupOrderPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  deskId: undefined,
  orderNo: undefined,
  userNickname: undefined,
  userMobile: undefined,
  payType: undefined,
  status: undefined
})

const dialogTitle = computed(() =>
  currentDesk.value ? `相關訂單 - ${currentDesk.value.number}（${currentDesk.value.storeName}）` : '訂單'
)

const getList = async () => {
  if (!queryParams.deskId) return
  loading.value = true
  try {
    queryParams.status = statusFilter.value === 'ALL' ? undefined : statusFilter.value
    queryParams.payType = payTypeFilter.value === 'ALL' ? undefined : payTypeFilter.value
    const data = await getPickupOrderPage(queryParams)
    list.value = data.list || []
    total.value = data.total || 0
  } finally {
    loading.value = false
  }
}

const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

const resetQuery = () => {
  statusFilter.value = 'ALL'
  payTypeFilter.value = 'ALL'
  queryParams.orderNo = undefined
  queryParams.userNickname = undefined
  queryParams.userMobile = undefined
  handleQuery()
}

const open = async (desk: DeskVO) => {
  currentDesk.value = desk
  dialogVisible.value = true
  statusFilter.value = 'ALL'
  payTypeFilter.value = 'ALL'
  queryParams.pageNo = 1
  queryParams.deskId = desk.id
  queryParams.orderNo = undefined
  queryParams.userNickname = undefined
  queryParams.userMobile = undefined
  await getList()
}
defineExpose({ open })
</script>
