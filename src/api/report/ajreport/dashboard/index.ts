import type {
  AjReportCopyReqVO,
  AjReportPageReqVO,
  AjReportRespVO,
  AjReportSaveReqVO
} from '../report'
import request from '@/config/axios'

import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** 大屏元件的值：內容由設計器決定，後端按 JSON 原樣存取 */
export interface AjDashboardWidgetValueVO {
  setup?: Record<string, any> // 元件配置
  data?: Record<string, any> // 資料繫結
  position?: Record<string, any> // 位置與尺寸
  collapse?: Record<string, any> // 摺疊分組裡的配置值
  [key: string]: any // 設計器自有的欄位，原樣儲存
}

/** 大屏元件 */
export interface AjDashboardWidgetVO {
  type: string // 元件編碼，如 widget-barchart
  value: AjDashboardWidgetValueVO // 元件的值
  options?: Record<string, any> // 元件的配置項定義
}

/** 大屏屬性 */
export interface AjDashboardVO {
  title?: string // 標題
  width?: number // 寬度，單位：畫素
  height?: number // 高度，單位：畫素
  backgroundColor?: string // 背景色
  backgroundImageUrl?: string // 背景圖地址
  presetLine?: string // 參考線
  refreshSeconds?: number // 自動重新整理間隔，單位：秒
  fitMode?: number // 適配方式，見 AJ_DASHBOARD_FIT_MODE；為空時按等比居中
}

/** 大屏設計內容：儲存請求的 content、詳情的 content 都是它的 JSON 串，後端原樣存取 */
export interface AjDashboardContentVO {
  dashboard: AjDashboardVO // 大屏屬性
  widgets: AjDashboardWidgetVO[] // 元件列表
}

/** 大屏設計 Response VO（讀設計、後臺預覽、匿名分享共用） */
export interface AjDashboardDesignRespVO {
  reportId?: number // 報表編號：報表不存在時為空，此時不能儲存
  reportCode?: string // 報表編碼
  version?: number // 報表版本號：報表存在時必返回，0 是合法值；報表不存在時為空
  content?: string // 設計內容 JSON 串（AjDashboardContentVO）；還沒儲存過設計時為空
}

/** 大屏儲存設計 Request VO */
export interface AjDashboardDesignReqVO {
  reportId: number // 取自設計詳情
  reportCode: string // 報表編碼
  version: number // 取自設計詳情或上次儲存的返回值
  content: string // 設計內容 JSON 串（AjDashboardContentVO），由設計器生成
}

/** 大屏圖表取數 Request VO */
export interface AjDashboardGetDataReqVO {
  chartType?: string // 圖表型別
  setCode: string // 資料集編碼
  reportCode?: string // 當前大屏編碼：登入態取數必帶，匿名分享不帶
  contextData?: Record<string, any> // 查詢引數
  chartProperties?: Record<string, string> // 圖表屬性：欄位名 -> 屬性，例如 xAxis-day
  times?: number[] // 時間軸的時間區間 [起點，終點]
  fieldMapping?: { field: string; alias: string }[] // 欄位顯示名對映：只在前端使用，不發給服務端
}

/** 取數結果：每行是欄位名到值的對映 */
export type AjDashboardDataRespVO = Record<string, any>[]

/** 表格分頁取數結果 */
export type AjDashboardDataPageRespVO = PageResult<Record<string, any>>

/** 查詢大屏分頁 */
export const getDashboardPage = async (params: AjReportPageReqVO) => {
  return await request.get<PageResult<AjReportRespVO>>({
    url: '/report/aj/dashboard/page',
    params
  })
}

/** 查詢大屏：基本資訊、可見範圍，不含設計內容 */
export const getDashboard = async (id: number) => {
  return await request.get<AjReportRespVO | null>({
    url: '/report/aj/dashboard/get',
    params: { id }
  })
}

/** 新增大屏 */
export const createDashboard = async (data: AjReportSaveReqVO) => {
  return await request.post<number>({ url: '/report/aj/dashboard/create', data })
}

/** 更新大屏：必須帶 version */
export const updateDashboard = async (data: AjReportSaveReqVO) => {
  return await request.put<boolean>({ url: '/report/aj/dashboard/update', data })
}

/** 刪除大屏，同時撤銷分享 */
export const deleteDashboard = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/aj/dashboard/delete', params: { id } })
}

/** 複製大屏：分享不復制 */
export const copyDashboard = async (data: AjReportCopyReqVO) => {
  return await request.post<number>({ url: '/report/aj/dashboard/copy', data })
}

/** 查詢大屏設計內容 */
export const getDashboardDesign = async (reportCode: string) => {
  return await request.get<AjDashboardDesignRespVO>({
    url: '/report/aj/dashboard/get-design',
    params: { reportCode }
  })
}

/** 儲存大屏設計：返回新的版本號 */
export const designDashboard = async (data: AjDashboardDesignReqVO) => {
  return await request.put<number>({ url: '/report/aj/dashboard/design', data })
}

/** 查詢大屏單個圖層的資料：silent 為 true 時由呼叫方提示錯誤 */
export const getDashboardData = async (data: AjDashboardGetDataReqVO, silent = false) => {
  return await request.post<AjDashboardDataRespVO>({
    url: '/report/aj/dashboard/get-data',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    silent
  })
}

/** 查詢大屏表格元件的資料分頁：contextData 帶 pageNo、pageSize */
export const getDashboardDataPage = async (data: AjDashboardGetDataReqVO, silent = false) => {
  return await request.post<AjDashboardDataPageRespVO>({
    url: '/report/aj/dashboard/get-data-page',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    silent
  })
}

/** 匯出大屏 ZIP */
export const exportDashboard = async (params: { reportCode: string; showDataSet: number }) => {
  return await request.download<Blob>({ url: '/report/aj/dashboard/export', params })
}

/** 匯入大屏 ZIP */
export const importDashboard = async (reportCode: string, file: File | Blob) => {
  const data = new FormData()
  data.append('reportCode', reportCode)
  data.append('file', file)
  return await request.upload({ url: '/report/aj/dashboard/import', data })
}
