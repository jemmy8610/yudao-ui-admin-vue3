import type { AxiosRequestConfig } from 'axios'
import type {
  AjDashboardGetDataReqVO,
  AjDashboardDataPageRespVO,
  AjDashboardDataRespVO,
  AjDashboardDesignRespVO
} from '../dashboard'
import axios from 'axios'

import { config } from '@/config/axios/config'

import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** 分享資訊 Response VO：只有渲染入口需要的欄位 */
export interface AjShareInfoRespVO {
  reportType: string // 報表型別：screen、excel、word、pdf、print
  reportName: string // 報表名稱
  passwordRequired: boolean // 是否需要分享碼
}

/** 分享碼校驗 Response VO：訪問令牌 */
export interface AjShareVerifyRespVO {
  accessToken: string // 訪問令牌
  expiresIn: number // 有效秒數
}

/** 匿名資料包表 Response VO：只含可公開的欄位，不含編號、版本號、審計欄位 */
export interface AjShareDocumentRespVO {
  reportName?: string // 報表名稱
  reportType?: string // 報表型別：excel、word、pdf
  reportCode?: string // 僅 Excel 報表
  setCodes?: string[] // 資料集編碼：僅 Excel 報表
  setParam?: string // 查詢引數 JSON：僅 Excel 報表，返回時才顯示查詢表單
  content?: string // 報表快照 JSON：Excel 為工作簿快照，Word、PDF 只在預覽時返回
}

/** 匿名資料包表預覽、匯出、列印 Request VO：報表與資料範圍以庫裡儲存的為準 */
export interface AjShareDocumentReqVO {
  setParam?: string // 查詢引數 JSON
  exportType?: string // 匯出型別：Excel 報表匯出必填，見 AJ_EXCEL_EXPORT_TYPE；Word、PDF 不傳
}

/** 匿名列印模板 Response VO：不含模板編號、版本號 */
export interface AjSharePrintRespVO {
  reportName?: string // 模板名稱
  reportType?: string // 固定 print
  content?: string // 模板 JSON：{ paper, template }
  dataSetBound?: boolean // 是否關聯了資料集：false 時不需要取數
}

/** 匿名列印取數 Request VO：資料集以庫裡儲存的關聯為準 */
export interface AjSharePrintReqVO {
  setParam?: string // 查詢引數 JSON：只接受資料集宣告過的引數
}

/** 匿名分享介面錯誤：code 為後端業務碼，沒有收到應答時為 NETWORK_ERROR */
export class AjShareAccessApiError extends Error {
  code: number | string

  constructor(code: number | string, message: string) {
    super(message)
    this.name = 'AjShareAccessApiError'
    this.code = code
  }
}

export const NETWORK_ERROR_CODE = 'NETWORK_ERROR'

/** 匿名請求客戶端：不帶登入令牌和租戶頭，遇到 401 不彈重新登入、不跳登入頁 */
const accessClient = axios.create({
  baseURL: config.base_url,
  timeout: AJ_DATA_REQUEST_TIMEOUT,
  withCredentials: false
})

/** 取出統一返回的 data，業務碼不是 0 或 200 時丟擲 AjShareAccessApiError */
const unwrap = <T>(body: any): T => {
  if (!body || typeof body !== 'object') {
    throw new AjShareAccessApiError('NO_RESPONSE', '分享連結已失效或訪問出錯')
  }
  if (body.code !== 0 && body.code !== 200) {
    throw new AjShareAccessApiError(body.code, body.msg || '分享連結已失效或訪問出錯')
  }
  return body.data as T
}

/** 發出請求：HTTP 層失敗時轉成 AjShareAccessApiError，優先用後端的錯誤碼和提示 */
const request = async (option: AxiosRequestConfig) => {
  try {
    return await accessClient.request(option)
  } catch (error: any) {
    const status = error?.response?.status
    throw new AjShareAccessApiError(
      error?.response?.data?.code ?? (status ? status : NETWORK_ERROR_CODE),
      error?.response?.data?.msg || (status === 401 ? '分享連結已失效' : '網路異常，請稍後重試')
    )
  }
}

/** 發出請求並取出統一返回的 data */
const send = async <T>(option: AxiosRequestConfig) => {
  return unwrap<T>((await request(option)).data)
}

/** 取檔案流：失敗時後端返回 JSON，按統一返回解析出錯誤 */
const receiveFile = async (option: AxiosRequestConfig) => {
  const response = await request({ ...option, responseType: 'blob' })
  const blob = response.data as Blob
  if (!blob.type.includes('application/json')) {
    return blob
  }
  let body: any
  try {
    body = JSON.parse(await blob.text())
  } catch {
    body = null
  }
  unwrap(body)
  throw new AjShareAccessApiError('NO_RESPONSE', '分享連結已失效或訪問出錯')
}

/** 訪問令牌放在請求頭 Aj-Share-Token 裡 */
const withToken = (shareToken: string) => ({ 'Aj-Share-Token': shareToken })

/** 查詢分享基本資訊：不存在、已禁用、已過期時統一返回連結已失效 */
export const getShareAccessInfo = async (code: string) => {
  return await send<AjShareInfoRespVO>({
    method: 'GET',
    url: '/report/aj/share-access/get',
    params: { code }
  })
}

/** 校驗分享碼，換取訪問令牌：沒有分享碼時 password 傳空串 */
export const verifyShareAccess = async (code: string, password?: string) => {
  return await send<AjShareVerifyRespVO>({
    method: 'POST',
    url: '/report/aj/share-access/verify',
    data: { code, password: password || '' }
  })
}

/** 查詢大屏設計內容（匿名）：報表不存在時返回空物件 */
export const getShareDashboard = async (shareToken: string) => {
  return await send<AjDashboardDesignRespVO>({
    method: 'GET',
    url: '/report/aj/share-access/dashboard',
    headers: withToken(shareToken)
  })
}

/** 查詢大屏單個圖層的資料（匿名）：資料集必須是該大屏已儲存元件引用的 */
export const getShareDashboardData = async (shareToken: string, data: AjDashboardGetDataReqVO) => {
  return await send<AjDashboardDataRespVO>({
    method: 'POST',
    url: '/report/aj/share-access/dashboard-data',
    data,
    headers: withToken(shareToken)
  })
}

/** 查詢大屏表格元件的資料分頁（匿名）：contextData 帶 pageNo、pageSize */
export const getShareDashboardDataPage = async (
  shareToken: string,
  data: AjDashboardGetDataReqVO
) => {
  return await send<AjDashboardDataPageRespVO>({
    method: 'POST',
    url: '/report/aj/share-access/dashboard-data-page',
    data,
    headers: withToken(shareToken)
  })
}

/** 查詢資料包表（匿名）：還沒儲存過內容時返回空 */
export const getShareDocument = async (shareToken: string) => {
  return await send<AjShareDocumentRespVO | null>({
    method: 'GET',
    url: '/report/aj/share-access/document',
    headers: withToken(shareToken)
  })
}

/** 預覽資料包表（匿名） */
export const previewShareDocument = async (shareToken: string, data: AjShareDocumentReqVO) => {
  return await send<AjShareDocumentRespVO>({
    method: 'POST',
    url: '/report/aj/share-access/document-preview',
    data,
    headers: withToken(shareToken)
  })
}

/** 匯出資料包表（匿名）：返回檔案流 */
export const exportShareDocument = async (shareToken: string, data: AjShareDocumentReqVO) => {
  return await receiveFile({
    method: 'POST',
    url: '/report/aj/share-access/document-export',
    data,
    headers: withToken(shareToken)
  })
}

/** 列印資料包表（匿名）：目前只支援 Word 報表，返回 PDF 檔案流 */
export const printShareDocument = async (shareToken: string, data: AjShareDocumentReqVO) => {
  return await receiveFile({
    method: 'POST',
    url: '/report/aj/share-access/document-print',
    data,
    headers: withToken(shareToken)
  })
}

/** 查詢列印模板（匿名） */
export const getSharePrint = async (shareToken: string) => {
  return await send<AjSharePrintRespVO | null>({
    method: 'GET',
    url: '/report/aj/share-access/print',
    headers: withToken(shareToken)
  })
}

/** 按列印模板關聯的資料集取數（匿名）：沒有關聯資料集時返回空陣列 */
export const getSharePrintData = async (shareToken: string, data: AjSharePrintReqVO = {}) => {
  return await send<Record<string, any>[]>({
    method: 'POST',
    url: '/report/aj/share-access/print-data',
    data,
    headers: withToken(shareToken)
  })
}
