import type { AjDataSetCodeRespVO } from '../data-set'
import type { AjReportPageReqVO, AjReportRespVO } from '../report'
import request from '@/config/axios'

import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** 列印模板 Response VO */
export interface AjPrintRespVO {
  id: number // 編號
  code: string // 模板編碼：同租戶唯一，建立後不可改
  name: string // 模板名稱
  content?: string // 模板內容 JSON：paper 紙張、template HiPrint 模板；分頁列表不返回
  setCode?: string // 關聯的資料集編碼：只在儲存設計時修改
  remark?: string // 備註
  version?: number // 版本號
  createTime?: Date // 建立時間
  updateTime?: Date // 更新時間
}

/** 列印模板新增/修改 Request VO */
export interface AjPrintSaveReqVO {
  id?: number // 編號
  code: string // 模板編碼：同租戶唯一，建立後不可改
  name: string // 模板名稱
  content?: string // 模板內容 JSON：paper 紙張、template HiPrint 模板；新增時必填，修改時不使用
  setCode?: string // 關聯的資料集編碼：新增時為空不關聯；修改時不使用
  remark?: string // 備註
  version?: number // 版本號，修改時必填，取自詳情
}

/** 列印模板儲存設計 Request VO */
export interface AjPrintDesignReqVO {
  id: number // 編號
  content: string // 模板內容 JSON
  setCode?: string // 關聯的資料集編碼：不傳沿用原關聯，傳空串解除關聯
  version: number // 版本號：取自詳情或上次儲存設計的返回值
}

/** 列印模板複製 Request VO */
export interface AjPrintCopyReqVO {
  id: number // 源模板編號
  code: string // 新模板編碼
  name: string // 新模板名稱
}

/** 列印模板取數 Request VO */
export interface AjPrintDataReqVO {
  id: number // 模板編號
  version: number // 開啟時的版本號：模板已被修改時拒絕，提示重新開啟
  setParam?: string // 查詢引數 JSON：按資料集編碼分組，每組是引數名到引數值的對映
}

/** 查詢列印模板分頁：與大屏、文件共用列表的查詢條件、返回欄位；備註在 description */
export const getPrintPage = async (params: AjReportPageReqVO) => {
  return await request.get<PageResult<AjReportRespVO>>({
    url: '/report/aj/print/page',
    params
  })
}

/** 查詢列印模板 */
export const getPrint = async (id: number) => {
  return await request.get<AjPrintRespVO>({ url: '/report/aj/print/get', params: { id } })
}

/** 按編碼查詢列印模板：signal 中止時靜默取消，不彈錯誤 */
export const getPrintByCode = async (code: string, signal?: AbortSignal) => {
  return await request.get<AjPrintRespVO>({
    url: '/report/aj/print/get-by-code',
    params: { code },
    signal,
    silentCancel: true
  })
}

/** 新增列印模板 */
export const createPrint = async (data: AjPrintSaveReqVO) => {
  return await request.post<number>({ url: '/report/aj/print/create', data })
}

/** 更新列印模板：只改名稱、備註，必須帶 version */
export const updatePrint = async (data: AjPrintSaveReqVO) => {
  return await request.put<boolean>({ url: '/report/aj/print/update', data })
}

/** 儲存列印模板設計：返回新的版本號 */
export const designPrint = async (data: AjPrintDesignReqVO) => {
  return await request.put<number>({ url: '/report/aj/print/design', data })
}

/** 刪除列印模板 */
export const deletePrint = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/aj/print/delete', params: { id } })
}

/** 複製列印模板 */
export const copyPrint = async (data: AjPrintCopyReqVO) => {
  return await request.post<number>({ url: '/report/aj/print/copy', data })
}

/** 查詢列印模板關聯的資料集：未關聯或資料集已刪除時為空 */
export const getPrintDataSet = async (id: number) => {
  return await request.get<AjDataSetCodeRespVO | null>({
    url: '/report/aj/print/get-data-set',
    params: { id }
  })
}

/** 按列印模板關聯的資料集取數 */
export const getPrintData = async (data: AjPrintDataReqVO) => {
  return await request.post<Record<string, any>[]>({
    url: '/report/aj/print/data',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}
