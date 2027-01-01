import request from '@/config/axios'

/** 自取訂單餐點明細 VO */
export interface PickupOrderItemVO {
  id: number
  orderId?: number
  productId?: number
  productName: string
  skuName?: string
  picUrl?: string
  price: number
  quantity: number
  /** 出餐狀態：0 待出餐、1 已出餐 */
  serveStatus: number
}

/** 自取訂單操作紀錄 VO */
export interface PickupOrderLogVO {
  id: number
  orderId: number
  content: string
  operator: string
  createTime?: string | Date | number
}

/** 自取訂單 VO */
export interface PickupOrderVO {
  id: number
  orderNo: string
  pickupCode: string
  storeName: string
  userId?: number
  userNickname?: string
  userMobile?: string
  totalPrice: number
  couponPrice: number
  pointPrice: number
  vipPrice: number
  payPrice: number
  refundPrice?: number
  /** 支付方式：1 微信支付、2 支付寶支付、3 餘額支付、4 現金支付 */
  payType?: number
  /** 支付狀態：0 未付款、1 已支付 */
  payStatus: number
  payTime?: string | Date | number
  paySerialNo?: string
  pickupTime?: string | Date | number
  /** 訂單狀態：0 未支付、10 備餐中、20 待取餐、30 已完成、40 退款中、50 已退款、60 已取消 */
  status: number
  remark?: string
  deskId?: number
  deskNumber?: string
  floorName?: string
  createTime?: string | Date | number
  items?: PickupOrderItemVO[]
  logs?: PickupOrderLogVO[]
}

/** 自取訂單分頁查詢引數 */
export interface PickupOrderPageReqVO extends PageParam {
  orderNo?: string
  userNickname?: string
  userMobile?: string
  deskId?: number
  payType?: number
  status?: number
  createTime?: string[]
}

/** 自取訂單即時概況查詢引數 */
export interface PickupOrderSummaryReqVO {
  payType?: number
  createTime?: string[]
}

/** 自取訂單即時概況 VO */
export interface PickupOrderSummaryVO {
  totalTurnover: number
  estimatedIncome: number
  validOrderCount: number
  refundAmount: number
}

/** 修改訂單備註引數 */
export interface PickupOrderRemarkReqVO {
  id: number
  remark: string
}

export type OrderTagType = 'primary' | 'success' | 'info' | 'warning' | 'danger'

/** 支付方式選項 */
export const PAY_TYPE_OPTIONS: { label: string; value: number }[] = [
  { label: '微信支付', value: 1 },
  { label: '支付寶支付', value: 2 },
  { label: '餘額支付', value: 3 },
  { label: '現金支付', value: 4 }
]

/** 訂單狀態顯示對照表 */
export const ORDER_STATUS_MAP: Record<number, { label: string; type: OrderTagType }> = {
  0: { label: '未支付', type: 'info' },
  10: { label: '備餐中', type: 'warning' },
  20: { label: '待取餐', type: 'primary' },
  30: { label: '已完成', type: 'success' },
  40: { label: '退款中', type: 'danger' },
  50: { label: '已退款', type: 'info' },
  60: { label: '已取消', type: 'info' }
}

/** 取得支付方式文字 */
export const getPayTypeLabel = (payType?: number | null): string => {
  const matched = PAY_TYPE_OPTIONS.find((item) => item.value === payType)
  return matched ? matched.label : '-'
}

/** 取得訂單狀態顯示設定 */
export const getOrderStatusMeta = (
  status?: number | null
): { label: string; type: OrderTagType } => {
  if (status === undefined || status === null) {
    return { label: '未知狀態', type: 'info' }
  }
  return ORDER_STATUS_MAP[status] || { label: `狀態(${status})`, type: 'info' }
}

/** 格式化金額（保留兩位小數） */
export const formatAmount = (amount?: number | string | null): string => {
  const num = Number(amount ?? 0)
  return Number.isFinite(num) ? num.toFixed(2) : '0.00'
}

// 查詢自取訂單分頁
export const getPickupOrderPage = async (params: PickupOrderPageReqVO) => {
  return await request.get<PageResult<PickupOrderVO[]>>({
    url: '/orderfood/pickup-order/page',
    params
  })
}

// 查詢自取訂單即時概況
export const getPickupOrderSummary = async (params?: PickupOrderSummaryReqVO) => {
  return await request.get<PickupOrderSummaryVO>({
    url: '/orderfood/pickup-order/summary',
    params
  })
}

// 查詢自取訂單詳情
export const getPickupOrder = async (id: number) => {
  return await request.get<PickupOrderVO>({
    url: '/orderfood/pickup-order/get?id=' + id
  })
}

// 查詢自取訂單操作紀錄
export const getPickupOrderLogs = async (orderId: number) => {
  return await request.get<PickupOrderLogVO[]>({
    url: '/orderfood/pickup-order/logs?orderId=' + orderId
  })
}

// 單品出餐
export const serveOrderItem = async (itemId: number) => {
  return await request.put({
    url: '/orderfood/pickup-order/serve-item?itemId=' + itemId
  })
}

// 整單出單（備餐完成轉為待取餐）
export const completePrepare = async (id: number) => {
  return await request.put({
    url: '/orderfood/pickup-order/complete-prepare?id=' + id
  })
}

// 核銷取餐（轉為已完成）
export const completePickup = async (id: number) => {
  return await request.put({
    url: '/orderfood/pickup-order/complete-pickup?id=' + id
  })
}

// 確認退款
export const confirmRefund = async (id: number) => {
  return await request.put({
    url: '/orderfood/pickup-order/confirm-refund?id=' + id
  })
}

// 修改訂單備註
export const updateOrderRemark = async (data: PickupOrderRemarkReqVO) => {
  return await request.put({
    url: '/orderfood/pickup-order/update-remark',
    data
  })
}

// 刪除自取訂單
export const deletePickupOrder = async (id: number) => {
  return await request.delete({
    url: '/orderfood/pickup-order/delete?id=' + id
  })
}
