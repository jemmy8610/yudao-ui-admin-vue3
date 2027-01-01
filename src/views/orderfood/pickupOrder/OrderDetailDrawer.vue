<template>
  <Dialog v-model="dialogVisible" title="訂單詳情" width="900px" scroll max-height="70vh">
    <div v-loading="loading" class="pickup-detail-body">
      <!-- 訂單進度 -->
      <div class="detail-section">
        <div class="section-header">
          <span class="section-title">訂單進度</span>
          <el-tag
            v-if="detail.status === 40 || detail.status === 50 || detail.status === 60"
            :type="detail.status === 40 ? 'danger' : 'info'"
            effect="dark"
            size="small"
          >
            {{ detail.status === 40 ? '退款中' : detail.status === 50 ? '已退款' : '已取消' }}
          </el-tag>
        </div>

        <el-alert
          v-if="detail.status === 40 || detail.status === 50 || detail.status === 60"
          :closable="false"
          :title="
            detail.status === 40
              ? '此訂單目前處於退款審核中，請確認是否進行退款處理。'
              : detail.status === 50
                ? `此訂單已完成退款，退款金額：$${formatAmount(detail.refundPrice ?? detail.payPrice)}`
                : '此訂單已取消。'
          "
          :type="detail.status === 40 ? 'error' : 'info'"
          class="mb-14px"
          show-icon
        />

        <el-steps :active="progressActiveStep" align-center finish-status="success">
          <el-step title="1 下單" />
          <el-step title="2 備餐" />
          <el-step title="3 出餐" />
          <el-step title="4 待取" />
          <el-step title="5 完成" />
        </el-steps>
      </div>

      <!-- 基本資訊 -->
      <div class="detail-section">
        <div class="section-header">
          <span class="section-title">基本資訊</span>
        </div>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="訂單號">
            <span class="font-medium">{{ detail.orderNo || '-' }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="買家">
            <div class="flex flex-col leading-5">
              <span>
                {{ detail.userNickname || '匿名顧客' }}
                <span v-if="detail.userId !== undefined" class="ml-4px text-12px text-gray-500">
                  ID：{{ detail.userId }}
                </span>
              </span>
              <span v-if="detail.userMobile" class="text-12px text-gray-500">
                {{ detail.userMobile }}
              </span>
            </div>
          </el-descriptions-item>
          <el-descriptions-item label="商品總價">
            ${{ formatAmount(detail.totalPrice) }}
          </el-descriptions-item>
          <el-descriptions-item label="優惠券金額">
            -${{ formatAmount(detail.couponPrice) }}
          </el-descriptions-item>
          <el-descriptions-item label="積分折抵">
            -${{ formatAmount(detail.pointPrice) }}
          </el-descriptions-item>
          <el-descriptions-item label="會員折扣">
            -${{ formatAmount(detail.vipPrice) }}
          </el-descriptions-item>
          <el-descriptions-item label="實際支付">
            <span class="text-15px font-bold text-[var(--el-color-danger)]">
              ${{ formatAmount(detail.payPrice) }}
            </span>
          </el-descriptions-item>
          <el-descriptions-item label="建立時間">
            {{ formatNullableDate(detail.createTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="支付方式">
            {{ getPayTypeLabel(detail.payType) }}
          </el-descriptions-item>
          <el-descriptions-item label="訂單型別">
            <el-tag effect="plain" size="small">自取</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="取餐號">
            <el-tag v-if="detail.pickupCode" effect="dark" size="small" type="primary">
              {{ detail.pickupCode }}
            </el-tag>
            <span v-else>-</span>
          </el-descriptions-item>
          <el-descriptions-item label="訂單狀態">
            <el-tag :type="statusMeta.type" size="small">
              {{ statusMeta.label }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item :span="2" label="訂單備註">
            {{ detail.remark || '無' }}
          </el-descriptions-item>
        </el-descriptions>
      </div>

      <!-- 門店資訊 -->
      <div class="detail-section">
        <div class="section-header">
          <span class="section-title">門店資訊</span>
        </div>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="門店名稱">
            {{ detail.storeName || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="預約取餐時間">
            {{ formatNullableDate(detail.pickupTime) }}
          </el-descriptions-item>
        </el-descriptions>
      </div>

      <!-- 餐點明細 -->
      <div class="detail-section">
        <div class="section-header">
          <span class="section-title">餐點明細</span>
          <span class="text-12px text-gray-500">
            已出餐 {{ servedItemCount }} / {{ orderItems.length }} 項
          </span>
        </div>
        <el-table :data="orderItems" border stripe>
          <el-table-column label="商品" min-width="240">
            <template #default="{ row }">
              <div class="flex items-center gap-10px">
                <el-image
                  v-if="row.picUrl"
                  :preview-src-list="[row.picUrl]"
                  :src="row.picUrl"
                  class="h-48px w-48px flex-shrink-0 rounded-4px"
                  fit="cover"
                  preview-teleported
                />
                <div
                  v-else
                  class="h-48px w-48px flex flex-shrink-0 items-center justify-center rounded-4px bg-[var(--el-fill-color-light)] text-gray-400"
                >
                  <Icon icon="ep:picture" />
                </div>
                <div class="min-w-0 flex flex-col">
                  <span class="truncate font-medium text-[var(--el-text-color-primary)]">
                    {{ row.productName }}
                  </span>
                  <span class="mt-2px text-12px text-gray-500">
                    規格：{{ row.skuName || '預設規格' }}
                  </span>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column align="center" label="數量" width="80">
            <template #default="{ row }">× {{ row.quantity }}</template>
          </el-table-column>
          <el-table-column align="right" label="價格" width="100">
            <template #default="{ row }">${{ formatAmount(row.price) }}</template>
          </el-table-column>
          <el-table-column align="center" label="出餐狀態" width="100">
            <template #default="{ row }">
              <el-tag :type="row.serveStatus === 1 ? 'success' : 'warning'" size="small">
                {{ row.serveStatus === 1 ? '已出餐' : '待出餐' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column align="center" label="操作" width="90">
            <template #default="{ row }">
              <el-button
                v-if="row.serveStatus === 0 && detail.status === 10"
                v-hasPermi="['orderfood:pickup-order:update']"
                :loading="servingItemId === row.id"
                link
                type="primary"
                @click="handleServeItem(row)"
              >
                出餐
              </el-button>
              <span v-else class="text-12px text-gray-400">-</span>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 付款資訊 -->
      <div class="detail-section">
        <div class="section-header">
          <span class="section-title">付款資訊</span>
        </div>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="應付款金額">
            <span class="font-semibold">${{ formatAmount(detail.payPrice) }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="支付方式">
            {{ getPayTypeLabel(detail.payType) }}
          </el-descriptions-item>
          <el-descriptions-item label="支付流水號">
            {{ detail.paySerialNo || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="支付狀態">
            <el-tag :type="detail.payStatus === 1 ? 'success' : 'info'" size="small">
              {{ detail.payStatus === 1 ? '已支付' : '未付款' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item :span="2" label="支付時間">
            {{ formatNullableDate(detail.payTime) }}
          </el-descriptions-item>
        </el-descriptions>
      </div>
    </div>

    <template #footer>
      <div class="flex items-center justify-end gap-10px">
        <el-button
          v-if="detail.status === 10"
          v-hasPermi="['orderfood:pickup-order:update']"
          :loading="actionLoading"
          type="warning"
          @click="handleCompletePrepare"
        >
          <Icon class="mr-4px" icon="ep:dish" />
          出單
        </el-button>
        <el-button
          v-if="detail.status === 20"
          v-hasPermi="['orderfood:pickup-order:update']"
          :loading="actionLoading"
          type="success"
          @click="handleCompletePickup"
        >
          <Icon class="mr-4px" icon="ep:circle-check" />
          核銷取餐
        </el-button>
        <el-button type="primary" plain @click="openPrintPreview">
          <Icon class="mr-4px" icon="ep:printer" />
          列印小票
        </el-button>
        <el-button @click="dialogVisible = false">關 閉</el-button>
      </div>
    </template>
  </Dialog>

  <!-- 小票列印預覽彈窗 -->
  <Dialog v-model="printDialogVisible" title="小票列印預覽" width="400px">
    <div class="receipt-preview">
      <div class="receipt-store">{{ detail.storeName || '總店' }}</div>
      <div class="receipt-subtitle">自取點餐小票</div>
      <div class="receipt-divider"></div>

      <div class="receipt-pickup-box">
        <div class="receipt-pickup-label">取餐號</div>
        <div class="receipt-pickup-code">{{ detail.pickupCode || '-' }}</div>
      </div>

      <div class="receipt-divider"></div>
      <div class="receipt-meta">
        <div>訂單號：{{ detail.orderNo || '-' }}</div>
        <div>下單時間：{{ formatNullableDate(detail.createTime) }}</div>
        <div>預約取餐：{{ formatNullableDate(detail.pickupTime) }}</div>
        <div>買家：{{ detail.userNickname || '匿名顧客' }} {{ detail.userMobile || '' }}</div>
      </div>

      <div class="receipt-divider"></div>
      <div class="receipt-items-header">
        <span>品項</span>
        <span>數量 / 小計</span>
      </div>
      <div v-for="item in orderItems" :key="item.id" class="receipt-item-row">
        <div class="receipt-item-name">
          <div>{{ item.productName }}</div>
          <div v-if="item.skuName" class="receipt-item-sku">{{ item.skuName }}</div>
        </div>
        <div class="receipt-item-qty">
          ×{{ item.quantity }}　${{ formatAmount(Number(item.price) * Number(item.quantity)) }}
        </div>
      </div>

      <div class="receipt-divider"></div>
      <div class="receipt-summary">
        <div class="receipt-summary-row">
          <span>商品總價</span>
          <span>${{ formatAmount(detail.totalPrice) }}</span>
        </div>
        <div v-if="Number(detail.couponPrice) > 0" class="receipt-summary-row">
          <span>優惠券折抵</span>
          <span>-${{ formatAmount(detail.couponPrice) }}</span>
        </div>
        <div v-if="Number(detail.pointPrice) > 0" class="receipt-summary-row">
          <span>積分折抵</span>
          <span>-${{ formatAmount(detail.pointPrice) }}</span>
        </div>
        <div v-if="Number(detail.vipPrice) > 0" class="receipt-summary-row">
          <span>會員折扣</span>
          <span>-${{ formatAmount(detail.vipPrice) }}</span>
        </div>
        <div class="receipt-summary-row receipt-summary-total">
          <span>實際支付</span>
          <span>${{ formatAmount(detail.payPrice) }}</span>
        </div>
        <div class="receipt-summary-row">
          <span>支付方式</span>
          <span>{{ getPayTypeLabel(detail.payType) }}</span>
        </div>
      </div>

      <template v-if="detail.remark">
        <div class="receipt-divider"></div>
        <div class="receipt-remark">備註：{{ detail.remark }}</div>
      </template>

      <div class="receipt-divider"></div>
      <div class="receipt-footer">感謝您的光臨，請憑取餐號至櫃檯取餐</div>
    </div>

    <template #footer>
      <el-button type="primary" @click="handlePrintReceipt">
        <Icon class="mr-4px" icon="ep:printer" />
        立即列印
      </el-button>
      <el-button @click="printDialogVisible = false">關 閉</el-button>
    </template>
  </Dialog>
</template>

<script lang="ts" setup>
import { formatNullableDate } from '@/utils/formatTime'
import * as PickupOrderApi from '@/api/orderfood/pickupOrder'

const { formatAmount, getOrderStatusMeta, getPayTypeLabel } = PickupOrderApi

defineOptions({ name: 'OrderFoodPickupOrderDetailDrawer' })

const message = useMessage()
const emit = defineEmits(['success'])

const dialogVisible = ref(false)
const loading = ref(false)
const actionLoading = ref(false)
const servingItemId = ref<number | null>(null)
const printDialogVisible = ref(false)

const detail = ref<Partial<PickupOrderApi.PickupOrderVO>>({})

const orderItems = computed(() => detail.value.items || [])

const servedItemCount = computed(
  () => orderItems.value.filter((item) => item.serveStatus === 1).length
)

const statusMeta = computed(() => getOrderStatusMeta(detail.value.status))

/**
 * 訂單進度步驟：
 * 1 下單 -> 2 備餐 -> 3 出餐 -> 4 待取 -> 5 完成
 */
const progressActiveStep = computed(() => {
  const status = detail.value.status
  if (status === undefined || status === null) return 0
  if (status === 0) return 1
  if (status === 10) {
    const items = orderItems.value
    if (items.length > 0 && items.every((item) => item.serveStatus === 1)) {
      return 3
    }
    return 2
  }
  if (status === 20) return 4
  if (status === 30) return 5
  // 退款中 / 已退款：依付款與出餐情形顯示已到達階段
  if (status === 40 || status === 50) {
    if (detail.value.payStatus !== 1) return 1
    if (orderItems.value.length > 0 && orderItems.value.every((item) => item.serveStatus === 1)) {
      return 3
    }
    return 2
  }
  return 1
})

/** 載入訂單詳情 */
const loadDetail = async (orderId: number) => {
  loading.value = true
  try {
    detail.value = await PickupOrderApi.getPickupOrder(orderId)
  } finally {
    loading.value = false
  }
}

/** 開啟彈窗 */
const open = async (orderId: number) => {
  dialogVisible.value = true
  detail.value = {}
  await loadDetail(orderId)
}

/** 單品出餐 */
const handleServeItem = async (item: PickupOrderApi.PickupOrderItemVO) => {
  try {
    await message.confirm(`確定要將餐點「${item.productName}」標記為已出餐嗎？`)
    servingItemId.value = item.id
    await PickupOrderApi.serveOrderItem(item.id)
    message.success(`餐點「${item.productName}」已出餐`)
    if (detail.value.id) {
      await loadDetail(detail.value.id)
    }
    emit('success')
  } catch {
    // 使用者取消操作或請求失敗
  } finally {
    servingItemId.value = null
  }
}

/** 整單出單 */
const handleCompletePrepare = async () => {
  if (!detail.value.id) return
  try {
    await message.confirm('確定完成全部餐點出餐，並將此訂單轉為「待取餐」狀態嗎？')
    actionLoading.value = true
    await PickupOrderApi.completePrepare(detail.value.id)
    message.success('出單成功，訂單已轉為待取餐')
    await loadDetail(detail.value.id)
    emit('success')
  } catch {
    // 使用者取消操作或請求失敗
  } finally {
    actionLoading.value = false
  }
}

/** 核銷取餐 */
const handleCompletePickup = async () => {
  if (!detail.value.id) return
  try {
    await message.confirm(
      `確定顧客已憑取餐號「${detail.value.pickupCode || '-'}」完成取餐核銷嗎？`
    )
    actionLoading.value = true
    await PickupOrderApi.completePickup(detail.value.id)
    message.success('核銷取餐成功，訂單已完成')
    await loadDetail(detail.value.id)
    emit('success')
  } catch {
    // 使用者取消操作或請求失敗
  } finally {
    actionLoading.value = false
  }
}

/** 開啟小票列印預覽 */
const openPrintPreview = () => {
  printDialogVisible.value = true
}

/** HTML 跳脫，避免小票列印內容注入 */
const escapeHtml = (value: unknown): string => {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** 透過隱藏 iframe 列印乾淨小票 */
const handlePrintReceipt = () => {
  const itemsHtml = orderItems.value
    .map((item) => {
      const subtotal = formatAmount(Number(item.price) * Number(item.quantity))
      const skuHtml = item.skuName ? `<div class="sku">${escapeHtml(item.skuName)}</div>` : ''
      return `
        <div class="item-row">
          <div class="item-name">
            <div>${escapeHtml(item.productName)}</div>
            ${skuHtml}
          </div>
          <div class="item-qty">×${escapeHtml(item.quantity)} $${escapeHtml(subtotal)}</div>
        </div>
      `
    })
    .join('')

  const discountRows = [
    Number(detail.value.couponPrice) > 0
      ? `<div class="sum-row"><span>優惠券折抵</span><span>-$${escapeHtml(formatAmount(detail.value.couponPrice))}</span></div>`
      : '',
    Number(detail.value.pointPrice) > 0
      ? `<div class="sum-row"><span>積分折抵</span><span>-$${escapeHtml(formatAmount(detail.value.pointPrice))}</span></div>`
      : '',
    Number(detail.value.vipPrice) > 0
      ? `<div class="sum-row"><span>會員折扣</span><span>-$${escapeHtml(formatAmount(detail.value.vipPrice))}</span></div>`
      : ''
  ].join('')

  const remarkHtml = detail.value.remark
    ? `<div class="divider"></div><div class="remark">備註：${escapeHtml(detail.value.remark)}</div>`
    : ''

  const receiptHtml = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <title>自取點餐小票 - ${escapeHtml(detail.value.pickupCode || detail.value.orderNo || '')}</title>
  <style>
    @page { margin: 6mm; }
    body {
      font-family: "Microsoft JhengHei", "PingFang TC", sans-serif;
      width: 280px;
      margin: 0 auto;
      color: #111;
      font-size: 12px;
      line-height: 1.5;
    }
    .store { text-align: center; font-size: 16px; font-weight: 700; }
    .subtitle { text-align: center; font-size: 12px; color: #555; margin-top: 2px; }
    .divider { border-top: 1px dashed #333; margin: 10px 0; }
    .pickup { text-align: center; padding: 4px 0; }
    .pickup-label { font-size: 12px; color: #555; }
    .pickup-code { font-size: 28px; font-weight: 800; letter-spacing: 2px; }
    .meta div { margin: 2px 0; word-break: break-all; }
    .item-header, .item-row, .sum-row {
      display: flex;
      justify-content: space-between;
      gap: 8px;
    }
    .item-header { font-weight: 700; margin-bottom: 6px; }
    .item-row { margin-bottom: 6px; }
    .item-name { flex: 1; }
    .sku { font-size: 11px; color: #555; }
    .item-qty { white-space: nowrap; }
    .sum-row { margin: 3px 0; }
    .sum-total { font-size: 14px; font-weight: 700; margin-top: 6px; }
    .remark { word-break: break-word; }
    .footer { text-align: center; font-size: 11px; color: #555; margin-top: 6px; }
  </style>
</head>
<body>
  <div class="store">${escapeHtml(detail.value.storeName || '總店')}</div>
  <div class="subtitle">自取點餐小票</div>
  <div class="divider"></div>
  <div class="pickup">
    <div class="pickup-label">取餐號</div>
    <div class="pickup-code">${escapeHtml(detail.value.pickupCode || '-')}</div>
  </div>
  <div class="divider"></div>
  <div class="meta">
    <div>訂單號：${escapeHtml(detail.value.orderNo || '-')}</div>
    <div>下單時間：${escapeHtml(formatNullableDate(detail.value.createTime))}</div>
    <div>預約取餐：${escapeHtml(formatNullableDate(detail.value.pickupTime))}</div>
    <div>買家：${escapeHtml(detail.value.userNickname || '匿名顧客')} ${escapeHtml(detail.value.userMobile || '')}</div>
  </div>
  <div class="divider"></div>
  <div class="item-header"><span>品項</span><span>數量 / 小計</span></div>
  ${itemsHtml}
  <div class="divider"></div>
  <div class="sum-row"><span>商品總價</span><span>$${escapeHtml(formatAmount(detail.value.totalPrice))}</span></div>
  ${discountRows}
  <div class="sum-row sum-total"><span>實際支付</span><span>$${escapeHtml(formatAmount(detail.value.payPrice))}</span></div>
  <div class="sum-row"><span>支付方式</span><span>${escapeHtml(getPayTypeLabel(detail.value.payType))}</span></div>
  ${remarkHtml}
  <div class="divider"></div>
  <div class="footer">感謝您的光臨，請憑取餐號至櫃檯取餐</div>
</body>
</html>`

  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe)
    window.print()
    return
  }

  doc.open()
  doc.write(receiptHtml)
  doc.close()

  const cleanup = () => {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe)
    }
  }

  iframe.contentWindow.onafterprint = cleanup
  setTimeout(() => {
    iframe.contentWindow?.focus()
    iframe.contentWindow?.print()
    setTimeout(cleanup, 1500)
  }, 150)
}

defineExpose({ open })
</script>

<style lang="scss" scoped>
.pickup-detail-body {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-right: 4px;
}

.detail-section {
  display: flex;
  flex-direction: column;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.section-title {
  position: relative;
  padding-left: 10px;
  font-size: 15px;
  font-weight: 600;
  color: var(--el-text-color-primary);

  &::before {
    position: absolute;
    top: 3px;
    left: 0;
    width: 3px;
    height: 15px;
    background-color: var(--el-color-primary);
    border-radius: 2px;
    content: '';
  }
}

.receipt-preview {
  padding: 16px;
  font-size: 13px;
  line-height: 1.6;
  color: #1f2937;
  background-color: #fffdf8;
  border: 1px dashed #d1d5db;
  border-radius: 6px;
}

.receipt-store {
  font-size: 16px;
  font-weight: 700;
  text-align: center;
}

.receipt-subtitle {
  margin-top: 2px;
  font-size: 12px;
  color: #6b7280;
  text-align: center;
}

.receipt-divider {
  margin: 10px 0;
  border-top: 1px dashed #9ca3af;
}

.receipt-pickup-box {
  padding: 4px 0;
  text-align: center;
}

.receipt-pickup-label {
  font-size: 12px;
  color: #6b7280;
}

.receipt-pickup-code {
  font-size: 28px;
  font-weight: 800;
  letter-spacing: 2px;
  color: #111827;
}

.receipt-meta {
  font-size: 12px;
  word-break: break-all;
}

.receipt-items-header,
.receipt-item-row,
.receipt-summary-row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.receipt-items-header {
  margin-bottom: 6px;
  font-weight: 600;
}

.receipt-item-row {
  margin-bottom: 6px;
}

.receipt-item-name {
  flex: 1;
  min-width: 0;
}

.receipt-item-sku {
  font-size: 11px;
  color: #6b7280;
}

.receipt-item-qty {
  white-space: nowrap;
}

.receipt-summary-total {
  margin-top: 4px;
  font-size: 14px;
  font-weight: 700;
}

.receipt-remark {
  font-size: 12px;
  word-break: break-word;
}

.receipt-footer {
  font-size: 12px;
  color: #6b7280;
  text-align: center;
}
</style>
