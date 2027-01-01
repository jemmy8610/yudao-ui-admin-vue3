import request from '@/config/axios'

import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** 資料來源 Response VO */
export interface AjDataSourceRespVO {
  id?: number // 編號，精簡列表不返回
  code: string // 資料來源編碼
  name: string // 資料來源名稱
  description?: string // 資料來源描述
  type: string // 資料來源型別，參見 AjDataSourceTypeEnum 列舉
  config?: string // 連線配置 JSON 字串，分頁不返回
  status?: number // 狀態，參見 CommonStatusEnum 列舉
  createTime?: Date // 建立時間
  updateTime?: Date // 更新時間
  version?: number // 版本號，修改時帶回
}

/** 資料來源新增/修改 Request VO */
export interface AjDataSourceSaveReqVO {
  id?: number // 編號
  code: string // 資料來源編碼，唯一，建立後不可改
  name: string // 資料來源名稱
  description?: string // 資料來源描述
  type: string // 資料來源型別，取值見 type-list 的 type，建立後不可改
  config?: string // 連線配置 JSON 字串
  status?: number // 狀態，參見 CommonStatusEnum 列舉
  version?: number // 樂觀鎖版本號，修改時必須帶回
}

/** 資料來源分頁 Request VO */
export interface AjDataSourcePageReqVO extends PageParam {
  code?: string // 資料來源編碼，模糊匹配
  name?: string // 資料來源名稱，模糊匹配
  type?: string // 資料來源型別，參見 AjDataSourceTypeEnum 列舉
}

/** 資料來源測試連線 Request VO：同 AJ-Report，只按提交的型別、配置測試；口令按提交的值測試（同 infra 資料來源，不讀庫裡的口令） */
export interface AjDataSourceTestReqVO {
  type: string // 資料來源型別，參見 AjDataSourceTypeEnum 列舉
  config: string // 連線配置 JSON 字串
}

/** 資料來源型別的連線表單 Response VO：前端只按 type 取 fields；型別下拉、名稱、排序、啟用取宿主字典 report_aj_data_source_type */
export interface AjDataSourceTypeRespVO {
  type: string // 資料來源型別，參見 AjDataSourceTypeEnum 列舉
  fields: {
    name: string // 在 config 裡的鍵名
    label: string // 顯示名
    required: boolean // 是否必填
    placeholder?: string // 輸入提示
    inputType?: string // 輸入框型別：text、password、textarea
    options?: Array<{ label: string; value: string }> // 下拉選項
    defaultValue?: string // 預設值
  }[] // 連線表單的欄位
}

/** 查詢資料來源分頁 */
export const getDataSourcePage = async (params: AjDataSourcePageReqVO) => {
  return await request.get<PageResult<AjDataSourceRespVO>>({
    url: '/report/aj/data-source/page',
    params
  })
}

/** 查詢資料來源 */
export const getDataSource = async (id: number) => {
  return await request.get<AjDataSourceRespVO | null>({
    url: '/report/aj/data-source/get',
    params: { id }
  })
}

/** 新增資料來源，返回 id */
export const createDataSource = async (data: AjDataSourceSaveReqVO) => {
  return await request.post<number>({ url: '/report/aj/data-source/create', data })
}

/** 更新資料來源 */
export const updateDataSource = async (data: AjDataSourceSaveReqVO) => {
  return await request.put<boolean>({ url: '/report/aj/data-source/update', data })
}

/** 刪除資料來源 */
export const deleteDataSource = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/aj/data-source/delete', params: { id } })
}

/** 批次刪除資料來源 */
export const deleteDataSourceList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/report/aj/data-source/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 查詢資料來源精簡列表：只返回開啟、且型別可用（字典 report_aj_data_source_type 已啟用）的資料來源，只含 code、name、type */
export const getSimpleDataSourceList = async () => {
  return await request.get<AjDataSourceRespVO[]>({ url: '/report/aj/data-source/simple-list' })
}

/** 測試資料來源連線：失敗時介面返回錯誤碼並由 axios 封裝彈出提示 */
export const testDataSourceConnection = async (data: AjDataSourceTestReqVO) => {
  return await request.post<boolean>({
    url: '/report/aj/data-source/test-connection',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

/** 查詢各資料來源型別的連線表單定義：返回後端列舉的全部型別，不讀字典 */
export const getDataSourceTypeList = async () => {
  return await request.get<AjDataSourceTypeRespVO[]>({ url: '/report/aj/data-source/type-list' })
}
