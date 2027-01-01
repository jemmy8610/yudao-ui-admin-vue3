<template>
  <!-- 溫馨提示 -->
  <el-alert :closable="false" class="mb-15px" show-icon title="溫馨提示" type="warning">
    <template #default>
      <div class="text-13px leading-6">
        <span class="mr-16px">
          <strong>出餐：</strong>單品出餐請於「訂單詳情」內操作，僅標記該品項已出餐，不改變整筆訂單狀態。
        </span>
        <span class="mr-16px">
          <strong>出單：</strong>將訂單內全部餐點標記為已出餐，並轉為「待取餐」狀態。
        </span>
        <span>
          <strong>核銷取餐：</strong>顧客到店憑取餐號取餐後執行核銷，完成訂單。
        </span>
      </div>
    </template>
  </el-alert>

  <ContentWrap>
    <!-- 頂部檢視頁籤 -->
    <el-tabs v-model="activeTab" @tab-change="handleTabChange">
      <!-- 全部訂單 -->
      <el-tab-pane label="全部訂單" name="all">
        <!-- 狀態篩選膠囊 + 搜尋與工具列 -->
        <div class="mb-16px flex flex-wrap items-center justify-between gap-12px">
          <el-radio-group v-model="statusFilter" @change="handleStatusChange">
            <el-radio-button value="ALL">全部</el-radio-button>
            <el-radio-button :value="0">未支付</el-radio-button>
            <el-radio-button :value="10">備餐中</el-radio-button>
            <el-radio-button :value="20">待取餐</el-radio-button>
            <el-radio-button :value="30">已完成</el-radio-button>
            <el-radio-button :value="40">退款單</el-radio-button>
            <el-radio-button :value="60">已取消</el-radio-button>
          </el-radio-group>

          <div class="flex flex-wrap items-center gap-8px">
            <el-input
              v-model="queryParams.orderNo"
              class="!w-240px"
              clearable
              placeholder="請輸入訂單號"
              @clear="handleQuery"
              @keyup.enter="handleQuery"
            >
              <template #append>
                <el-button @click="handleQuery">
                  <Icon icon="ep:search" />
                </el-button>
              </template>
            </el-input>

            <el-badge :hidden="advancedFilterCount === 0" :value="advancedFilterCount">
              <el-button @click="filterDialogVisible = true">
                <Icon class="mr-5px" icon="ep:filter" />
                進階篩選
              </el-button>
            </el-badge>

            <el-button @click="getList">
              <Icon class="mr-5px" icon="ep:refresh" />
              重新整理
            </el-button>
          </div>
        </div>

        <!-- 訂單表格 -->
        <el-table v-loading="loading" :data="list" :stripe="true" border>
          <el-table-column align="center" label="ID" prop="id" width="76" />
          <el-table-column align="center" label="門店" prop="storeName" width="110" />
          <el-table-column align="center" label="取餐號" prop="pickupCode" width="100">
            <template #default="{ row }">
              <el-tag
                v-if="row.pickupCode"
                class="!font-bold"
                effect="dark"
                size="default"
                type="primary"
              >
                {{ row.pickupCode }}
              </el-tag>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column
            label="訂單號"
            min-width="180"
            prop="orderNo"
            show-overflow-tooltip
          />
          <el-table-column label="買家" min-width="165">
            <template #default="{ row }">
              <div class="flex flex-col text-13px leading-5">
                <span class="font-medium text-[var(--el-text-color-primary)]">
                  {{ row.userNickname || '匿名顧客' }}
                </span>
                <span class="text-12px text-gray-500">ID：{{ row.userId ?? '-' }}</span>
                <span v-if="row.userMobile" class="text-12px text-gray-500">
                  {{ row.userMobile }}
                </span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="商品資訊" min-width="260">
            <template #default="{ row }">
              <div v-if="row.items && row.items.length > 0" class="flex flex-col gap-4px py-4px">
                <div
                  v-for="item in row.items"
                  :key="item.id"
                  class="flex items-center justify-between gap-8px text-13px leading-5"
                >
                  <span class="truncate text-[var(--el-text-color-primary)]">
                    {{ item.productName }}
                    <span v-if="item.skuName" class="text-12px text-gray-500">
                      - {{ item.skuName }}
                    </span>
                  </span>
                  <span class="flex-shrink-0 text-12px text-gray-600">
                    ${{ formatAmount(item.price) }} × {{ item.quantity }}
                  </span>
                </div>
              </div>
              <span v-else class="text-gray-400">-</span>
            </template>
          </el-table-column>
          <el-table-column align="right" label="實際支付" width="105">
            <template #default="{ row }">
              <span class="font-semibold text-[var(--el-color-danger)]">
                ${{ formatAmount(row.payPrice) }}
              </span>
            </template>
          </el-table-column>
          <el-table-column align="center" label="支付方式" width="105">
            <template #default="{ row }">
              {{ getPayTypeLabel(row.payType) }}
            </template>
          </el-table-column>
          <el-table-column
            :formatter="dateFormatter"
            align="center"
            label="預約取餐時間"
            prop="pickupTime"
            width="165"
          />
          <el-table-column
            :formatter="dateFormatter"
            align="center"
            label="支付時間"
            prop="payTime"
            width="165"
          />
          <el-table-column align="center" label="訂單狀態" prop="status" width="100">
            <template #default="{ row }">
              <el-tag :type="getOrderStatusMeta(row.status).type" size="small">
                {{ getOrderStatusMeta(row.status).label }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column
            :formatter="dateFormatter"
            align="center"
            label="建立時間"
            prop="createTime"
            width="165"
          />
          <el-table-column align="center" fixed="right" label="操作" width="215">
            <template #default="{ row }">
              <div class="flex flex-wrap items-center justify-center gap-6px">
                <el-button link type="primary" @click="openDetail(row.id)">詳情</el-button>
                <el-button
                  v-if="row.status === 10"
                  v-hasPermi="['orderfood:pickup-order:update']"
                  link
                  type="warning"
                  @click="handleCompletePrepare(row)"
                >
                  出單
                </el-button>
                <el-button
                  v-if="row.status === 20"
                  v-hasPermi="['orderfood:pickup-order:update']"
                  link
                  type="success"
                  @click="handleCompletePickup(row)"
                >
                  核銷取餐
                </el-button>
                <el-button
                  v-if="row.status === 40"
                  v-hasPermi="['orderfood:pickup-order:refund']"
                  link
                  type="danger"
                  @click="handleConfirmRefund(row)"
                >
                  確認退款
                </el-button>

                <el-dropdown @command="(command) => handleMoreCommand(command, row)">
                  <el-button link type="primary">
                    更多
                    <Icon class="ml-2px" icon="ep:arrow-down" />
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="logs">
                        <Icon class="mr-5px" icon="ep:document" />
                        訂單紀錄
                      </el-dropdown-item>
                      <el-dropdown-item
                        v-if="checkPermi(['orderfood:pickup-order:update'])"
                        command="remark"
                      >
                        <Icon class="mr-5px" icon="ep:edit-pen" />
                        訂單備註
                      </el-dropdown-item>
                      <el-dropdown-item
                        v-if="checkPermi(['orderfood:pickup-order:delete'])"
                        command="delete"
                        divided
                      >
                        <span class="flex items-center text-[var(--el-color-danger)]">
                          <Icon class="mr-5px" icon="ep:delete" />
                          刪除訂單
                        </span>
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
            </template>
          </el-table-column>
        </el-table>

        <!-- 分頁 -->
        <Pagination
          v-model:limit="queryParams.pageSize"
          v-model:page="queryParams.pageNo"
          :total="total"
          @pagination="getList"
        />
      </el-tab-pane>

      <!-- 即時概況 -->
      <el-tab-pane label="即時概況" name="overview">
        <!-- 概況篩選列 -->
        <el-form :inline="true" :model="summaryQuery" class="mb-16px">
          <el-form-item label="支付方式">
            <el-select
              v-model="summaryQuery.payType"
              class="!w-180px"
              clearable
              placeholder="全部支付方式"
              @change="getSummary"
            >
              <el-option
                v-for="item in PAY_TYPE_OPTIONS"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="時間區間">
            <el-date-picker
              v-model="summaryQuery.createTime"
              :default-time="DEFAULT_TIME_RANGE"
              :shortcuts="defaultShortcuts"
              class="!w-360px"
              end-placeholder="結束日期"
              start-placeholder="開始日期"
              type="daterange"
              value-format="YYYY-MM-DD HH:mm:ss"
              @change="getSummary"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="getSummary">
              <Icon class="mr-5px" icon="ep:refresh" />
              重新整理
            </el-button>
            <el-button @click="resetSummaryQuery">
              <Icon class="mr-5px" icon="ep:refresh-left" />
              重設
            </el-button>
          </el-form-item>
        </el-form>

        <!-- 4 張 KPI 統計卡片 -->
        <el-row v-loading="summaryLoading" :gutter="16">
          <el-col v-for="card in summaryCards" :key="card.key" :lg="6" :md="12" :sm="12" :xs="24">
            <div class="kpi-card mb-16px">
              <div class="flex items-start justify-between">
                <div class="flex items-center gap-6px text-14px text-gray-500">
                  <span>{{ card.title }}</span>
                  <el-tooltip :content="card.tooltip" placement="top">
                    <span class="inline-flex cursor-pointer items-center text-gray-400">
                      <Icon :size="15" icon="ep:question-filled" />
                    </span>
                  </el-tooltip>
                </div>
                <div :class="card.iconClass" class="kpi-icon-box">
                  <Icon :icon="card.icon" :size="20" />
                </div>
              </div>
              <div class="mt-14px text-28px font-bold text-[var(--el-text-color-primary)]">
                {{ card.formattedValue }}
              </div>
              <div class="mt-6px text-12px text-gray-400">
                {{ card.subLabel }}
              </div>
            </div>
          </el-col>
        </el-row>
      </el-tab-pane>
    </el-tabs>
  </ContentWrap>

  <!-- 進階篩選彈窗 -->
  <Dialog v-model="filterDialogVisible" title="進階篩選" width="520px">
    <el-form :model="queryParams" label-position="top">
      <el-form-item label="訂單號">
        <el-input v-model="queryParams.orderNo" clearable placeholder="請輸入訂單號" />
      </el-form-item>
      <el-form-item label="買家電話">
        <el-input v-model="queryParams.userMobile" clearable placeholder="請輸入買家電話" />
      </el-form-item>
      <el-form-item label="支付方式">
        <el-select
          v-model="queryParams.payType"
          class="!w-full"
          clearable
          placeholder="全部支付方式"
        >
          <el-option
            v-for="item in PAY_TYPE_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="建立時間">
        <el-date-picker
          v-model="queryParams.createTime"
          :default-time="DEFAULT_TIME_RANGE"
          :shortcuts="defaultShortcuts"
          class="!w-full"
          end-placeholder="結束日期"
          start-placeholder="開始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="flex justify-end gap-10px">
        <el-button @click="resetAdvancedFilter">重 置</el-button>
        <el-button type="primary" @click="applyAdvancedFilter">搜 尋</el-button>
      </div>
    </template>
  </Dialog>

  <!-- 訂單詳情彈窗 -->
  <OrderDetailDrawer ref="detailDrawerRef" @success="handleOrderMutated" />
  <!-- 訂單紀錄彈窗 -->
  <OrderLogDialog ref="logDialogRef" />
  <!-- 訂單備註彈窗 -->
  <OrderRemarkDialog ref="remarkDialogRef" @success="getList" />
</template>

<script lang="ts" setup>
import type { TabPaneName } from 'element-plus'
import { DEFAULT_TIME_RANGE, dateFormatter, defaultShortcuts } from '@/utils/formatTime'
import { checkPermi } from '@/utils/permission'
import * as PickupOrderApi from '@/api/orderfood/pickupOrder'
import OrderDetailDrawer from './OrderDetailDrawer.vue'
import OrderLogDialog from './OrderLogDialog.vue'
import OrderRemarkDialog from './OrderRemarkDialog.vue'

const { PAY_TYPE_OPTIONS, formatAmount, getOrderStatusMeta, getPayTypeLabel } = PickupOrderApi

defineOptions({ name: 'OrderFoodPickupOrder' })

const message = useMessage()

// 頂部頁籤：全部訂單 / 即時概況
const activeTab = ref<'all' | 'overview'>('all')

// ===== 全部訂單狀態 =====
const loading = ref(false)
const total = ref(0)
const list = ref<PickupOrderApi.PickupOrderVO[]>([])
const statusFilter = ref<'ALL' | number>('ALL')
const filterDialogVisible = ref(false)

const queryParams = reactive<PickupOrderApi.PickupOrderPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  orderNo: undefined,
  userMobile: undefined,
  payType: undefined,
  status: undefined,
  createTime: []
})

// 進階篩選已填條件數量
const advancedFilterCount = computed(() => {
  let count = 0
  if (queryParams.userMobile) count++
  if (queryParams.payType !== undefined && queryParams.payType !== null) count++
  if (queryParams.createTime && queryParams.createTime.length === 2) count++
  return count
})

/** 查詢訂單分頁列表 */
const getList = async () => {
  loading.value = true
  try {
    const params: PickupOrderApi.PickupOrderPageReqVO = {
      pageNo: queryParams.pageNo,
      pageSize: queryParams.pageSize,
      orderNo: queryParams.orderNo?.trim() || undefined,
      userMobile: queryParams.userMobile?.trim() || undefined,
      payType: queryParams.payType,
      status: statusFilter.value === 'ALL' ? undefined : statusFilter.value,
      createTime:
        queryParams.createTime && queryParams.createTime.length === 2
          ? queryParams.createTime
          : undefined
    }
    const data = await PickupOrderApi.getPickupOrderPage(params)
    list.value = data.list || []
    total.value = data.total || 0
  } finally {
    loading.value = false
  }
}

/** 搜尋 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 狀態切換 */
const handleStatusChange = () => {
  queryParams.pageNo = 1
  getList()
}

/** 套用進階篩選 */
const applyAdvancedFilter = () => {
  filterDialogVisible.value = false
  handleQuery()
}

/** 重設進階篩選 */
const resetAdvancedFilter = () => {
  queryParams.orderNo = undefined
  queryParams.userMobile = undefined
  queryParams.payType = undefined
  queryParams.createTime = []
  filterDialogVisible.value = false
  handleQuery()
}

// ===== 即時概況狀態 =====
const summaryLoading = ref(false)
const summaryLoaded = ref(false)
const summaryQuery = reactive<PickupOrderApi.PickupOrderSummaryReqVO>({
  payType: undefined,
  createTime: []
})

const summaryData = ref<PickupOrderApi.PickupOrderSummaryVO>({
  totalTurnover: 0,
  estimatedIncome: 0,
  validOrderCount: 0,
  refundAmount: 0
})

/** 查詢即時概況 */
const getSummary = async () => {
  summaryLoading.value = true
  try {
    const params: PickupOrderApi.PickupOrderSummaryReqVO = {
      payType: summaryQuery.payType,
      createTime:
        summaryQuery.createTime && summaryQuery.createTime.length === 2
          ? summaryQuery.createTime
          : undefined
    }
    const data = await PickupOrderApi.getPickupOrderSummary(params)
    summaryData.value = {
      totalTurnover: Number(data?.totalTurnover ?? 0),
      estimatedIncome: Number(data?.estimatedIncome ?? 0),
      validOrderCount: Number(data?.validOrderCount ?? 0),
      refundAmount: Number(data?.refundAmount ?? 0)
    }
    summaryLoaded.value = true
  } finally {
    summaryLoading.value = false
  }
}

/** 重設即時概況篩選 */
const resetSummaryQuery = () => {
  summaryQuery.payType = undefined
  summaryQuery.createTime = []
  getSummary()
}

const summaryCards = computed(() => [
  {
    key: 'totalTurnover',
    title: '營業總額',
    tooltip: '所選條件內所有已支付自取訂單的實際支付總金額',
    icon: 'ep:money',
    iconClass: 'bg-blue-50 text-blue-600',
    formattedValue: `$${formatAmount(summaryData.value.totalTurnover)}`,
    subLabel: '含所有已支付訂單金額'
  },
  {
    key: 'estimatedIncome',
    title: '預計收入',
    tooltip: '營業總額扣除已退款金額後的預估淨收入',
    icon: 'ep:wallet',
    iconClass: 'bg-green-50 text-green-600',
    formattedValue: `$${formatAmount(summaryData.value.estimatedIncome)}`,
    subLabel: '營業總額 − 退款金額'
  },
  {
    key: 'validOrderCount',
    title: '有效訂單數',
    tooltip: '所選條件內狀態為備餐中、待取餐及已完成的訂單總筆數',
    icon: 'ep:tickets',
    iconClass: 'bg-orange-50 text-orange-500',
    formattedValue: `${summaryData.value.validOrderCount} 筆`,
    subLabel: '備餐中 / 待取餐 / 已完成'
  },
  {
    key: 'refundAmount',
    title: '退款金額',
    tooltip: '所選條件內已完成退款（已退款狀態）的退款總金額',
    icon: 'ep:refresh-left',
    iconClass: 'bg-red-50 text-red-500',
    formattedValue: `$${formatAmount(summaryData.value.refundAmount)}`,
    subLabel: '已確認退款累計金額'
  }
])

/** 頁籤切換 */
const handleTabChange = (tabName: TabPaneName) => {
  if (tabName === 'overview') {
    getSummary()
  } else {
    getList()
  }
}

// ===== 子彈窗 / 抽屜引用 =====
const detailDrawerRef = ref<InstanceType<typeof OrderDetailDrawer>>()
const logDialogRef = ref<InstanceType<typeof OrderLogDialog>>()
const remarkDialogRef = ref<InstanceType<typeof OrderRemarkDialog>>()

/** 開啟訂單詳情 */
const openDetail = (id: number) => {
  detailDrawerRef.value?.open(id)
}

/** 整單出單 */
const handleCompletePrepare = async (row: PickupOrderApi.PickupOrderVO) => {
  try {
    await message.confirm(
      `確定將訂單「${row.orderNo}」（取餐號 ${row.pickupCode || '-'}）全部餐點出餐並轉為待取餐嗎？`
    )
    await PickupOrderApi.completePrepare(row.id)
    message.success('出單成功，訂單已轉為待取餐')
    await handleOrderMutated()
  } catch {
    // 使用者取消操作或請求失敗
  }
}

/** 核銷取餐 */
const handleCompletePickup = async (row: PickupOrderApi.PickupOrderVO) => {
  try {
    await message.confirm(
      `確定核銷取餐號「${row.pickupCode || '-'}」（訂單 ${row.orderNo}）並完成訂單嗎？`
    )
    await PickupOrderApi.completePickup(row.id)
    message.success('核銷取餐成功，訂單已完成')
    await handleOrderMutated()
  } catch {
    // 使用者取消操作或請求失敗
  }
}

/** 確認退款 */
const handleConfirmRefund = async (row: PickupOrderApi.PickupOrderVO) => {
  try {
    await message.confirm(
      `確定同意訂單「${row.orderNo}」退款 $${formatAmount(row.payPrice)} 嗎？`
    )
    await PickupOrderApi.confirmRefund(row.id)
    message.success('已確認退款')
    await handleOrderMutated()
  } catch {
    // 使用者取消操作或請求失敗
  }
}

/** 刪除訂單 */
const handleDelete = async (row: PickupOrderApi.PickupOrderVO) => {
  try {
    await message.delConfirm(`確定要刪除訂單「${row.orderNo}」嗎？刪除後將無法恢復。`)
    await PickupOrderApi.deletePickupOrder(row.id)
    message.success('刪除成功')
    await handleOrderMutated()
  } catch {
    // 使用者取消操作或請求失敗
  }
}

/** 更多下拉操作 */
const handleMoreCommand = (command: string, row: PickupOrderApi.PickupOrderVO) => {
  switch (command) {
    case 'logs':
      logDialogRef.value?.open(row.id, row.orderNo)
      break
    case 'remark':
      remarkDialogRef.value?.open({
        id: row.id,
        orderNo: row.orderNo,
        remark: row.remark
      })
      break
    case 'delete':
      handleDelete(row)
      break
    default:
      break
  }
}

/** 訂單狀態異動後同步重新整理列表（及已載入的概況） */
const handleOrderMutated = async () => {
  await getList()
  if (summaryLoaded.value) {
    await getSummary()
  }
}

onMounted(() => {
  getList()
})
</script>

<style lang="scss" scoped>
.kpi-card {
  padding: 20px;
  background-color: var(--el-bg-color-overlay);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  transition: box-shadow 0.2s ease;

  &:hover {
    box-shadow: 0 4px 12px rgb(0 0 0 / 6%);
  }
}

.kpi-icon-box {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 8px;
}
</style>
