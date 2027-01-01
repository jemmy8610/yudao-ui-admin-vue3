import type {
  AjReportCopyReqVO,
  AjReportPageReqVO,
  AjReportRespVO,
  AjReportSaveReqVO
} from '../report'
import request from '@/config/axios'

import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** 資料包表設計 Response VO（Excel、Word、PDF 共用）：設計詳情是模板，預覽是填好資料的結果 */
export interface AjDocumentDesignRespVO {
  id?: number // 編號
  reportId?: number // 報表編號：還沒儲存過內容時也返回，儲存設計時帶回
  reportCode: string // 報表編碼
  reportName?: string // 報表名稱
  reportType?: string // 報表型別：excel、word、pdf
  setCodes?: string[] // 資料集編碼
  setParam?: string // 查詢引數 JSON：按資料集編碼分組，每組是引數名到引數值的對映；預覽返回本次實際使用的引數
  content?: string // Univer 快照 JSON
  version?: number // 版本號：始終返回，0 是合法值；儲存設計時帶回
  createTime?: Date // 建立時間
  updateTime?: Date // 更新時間
}

/** 資料包表儲存設計 Request VO */
export interface AjDocumentDesignReqVO {
  reportId: number // 取自設計詳情：報表刪除後同編碼重建時拒絕舊設計器儲存
  reportCode: string // 報表編碼
  setCodes: string[] // 資料集編碼：非空白、不含逗號，拼接後 ≤ 255 字元
  setParam: string // 查詢引數 JSON，≤ 1024 字元
  content: string // Univer 快照 JSON
  version: number // 取自設計詳情或上次儲存的返回值，0 是合法值
}

/** 資料包表預覽、匯出、列印 Request VO */
export interface AjDocumentPreviewReqVO {
  reportCode: string // 報表編碼
  setParam?: string // 查詢引數 JSON
  exportType?: string // 匯出型別：Excel 報表匯出必填，見 AJ_EXCEL_EXPORT_TYPE；Word、PDF 不傳
}

/** 資料包表匯入檔案 Response VO：轉換後的快照（未儲存）與提示 */
export interface AjDocumentImportRespVO {
  content: string // 轉換出的設計內容 JSON，未儲存
  fileName?: string // 只有 PDF 返回
  pageCount?: number // 只有 PDF 返回
  warnings: {
    code: string // 型別
    message: string // 說明
    count?: number // 個數
  }[] // 不保留、降級或去掉的內容
}

/** 查詢資料包表分頁 */
export const getDocumentPage = async (params: AjReportPageReqVO) => {
  return await request.get<PageResult<AjReportRespVO>>({
    url: '/report/aj/document/page',
    params
  })
}

/** 查詢資料包表：基本資訊、可見範圍，不含設計內容 */
export const getDocument = async (id: number) => {
  return await request.get<AjReportRespVO>({ url: '/report/aj/document/get', params: { id } })
}

/** 新增資料包表 */
export const createDocument = async (data: AjReportSaveReqVO) => {
  return await request.post<number>({ url: '/report/aj/document/create', data })
}

/** 更新資料包表：必須帶 version */
export const updateDocument = async (data: AjReportSaveReqVO) => {
  return await request.put<boolean>({ url: '/report/aj/document/update', data })
}

/** 刪除資料包表，同時撤銷分享 */
export const deleteDocument = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/aj/document/delete', params: { id } })
}

/** 批次刪除資料包表 */
export const deleteDocumentList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/report/aj/document/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 複製資料包表：分享不復制 */
export const copyDocument = async (data: AjReportCopyReqVO) => {
  return await request.post<number>({ url: '/report/aj/document/copy', data })
}

/** 查詢資料包表設計內容 */
export const getDocumentDesign = async (reportCode: string) => {
  return await request.get<AjDocumentDesignRespVO | null>({
    url: '/report/aj/document/get-design',
    params: { reportCode }
  })
}

/** 儲存資料包表設計：返回新的版本號 */
export const designDocument = async (data: AjDocumentDesignReqVO) => {
  // 設計器儲存後繼續編輯，下次儲存要帶這個版本號做併發校驗；不重新載入，避免重建畫布、丟失撤銷記錄和選區，
  // 也避免靜默讀到別人隨後儲存的版本、繞過沖突提示
  return await request.put<number>({ url: '/report/aj/document/design', data })
}

/** 預覽資料包表：PDF 報表只返回填好資料的快照，由瀏覽器生成 PDF */
export const previewDocument = async (data: AjDocumentPreviewReqVO) => {
  return await request.post<AjDocumentDesignRespVO>({
    url: '/report/aj/document/preview',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

/** 匯入檔案：只轉換成 type 對應的快照，不儲存 */
export const importDocument = async (type: string, file: File) => {
  const data = new FormData()
  data.append('file', file)
  // upload 返回整個響應體
  const res = await request.upload<{ data: AjDocumentImportRespVO }>({
    url: '/report/aj/document/import',
    params: { type },
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
  return res.data
}

/** 匯出資料包表：返回檔案流 */
export const exportDocument = async (data: AjDocumentPreviewReqVO) => {
  return (await request.postOriginal({
    url: '/report/aj/document/export',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    responseType: 'blob'
  })) as unknown as Blob
}

/**
 * 列印資料包表：目前只支援 Word 報表，返回 PDF 檔案流
 * 三類報表都由瀏覽器列印一份 PDF，只是來源不同：Excel 用匯出介面 exportType=pdf；PDF 報表直接列印瀏覽器生成的預覽；
 * Word 的匯出是 docx，只能走本介面排版成 PDF（只有 Word 處理類實現，其餘型別報「不支援列印」）
 */
export const printDocument = async (data: AjDocumentPreviewReqVO) => {
  return (await request.postOriginal({
    url: '/report/aj/document/print',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    responseType: 'blob'
  })) as unknown as Blob
}
