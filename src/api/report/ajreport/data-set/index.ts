import request from '@/config/axios'

import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** 資料集查詢引數 */
export interface AjDataSetParam {
  id?: number // 編號；新增的引數為空
  name: string // 引數名，對應 SQL 裡的 ${引數名}
  description?: string // 引數描述
  type?: string // 引數型別
  sampleValue?: string // 示例值
  required: boolean // 是否必填
  validationScript?: string // 校驗指令碼（JS）
  sort?: number // 排序，儲存時按提交順序從 1 重新編號
}

/** 資料集資料轉換 */
export interface AjDataSetTransform {
  id?: number // 編號；新增的轉換為空
  type: string // 轉換型別，參見 AjDataSetTransformTypeEnum 列舉
  transformScript?: string // 轉換指令碼：js、javaBean 型別為指令碼，dict 型別為 AJ 欄位對映 JSON 字串
  sort?: number // 排序，儲存時按提交順序從 1 重新編號
  stage?: string // 執行階段，參見 AjDataSetTransformStageEnum 列舉
}

/** 資料集 Response VO（詳情含引數和轉換） */
export interface AjDataSetRespVO {
  id: number // 編號
  code: string // 資料集編碼
  name: string // 資料集名稱
  description?: string // 資料集描述
  type: string // 資料集型別，參見 AjDataSetTypeEnum 列舉
  sourceCode?: string // 資料來源編碼
  query?: string // 查詢內容：sql 型別為查詢 SQL，http 型別為 { apiUrl, method, header, body } 的 JSON
  sampleResult?: string // 結果樣例 JSON
  status?: number // 狀態，參見 CommonStatusEnum 列舉
  cacheTime?: number // 結果快取時長，單位：秒；0 或空不快取
  version?: number // 版本號，修改時帶回
  params?: AjDataSetParam[] // 查詢引數，僅詳情返回
  transforms?: AjDataSetTransform[] // 資料轉換，僅詳情返回
  createTime?: Date // 建立時間
  updateTime?: Date // 更新時間
}

/** 資料集新增/修改 Request VO */
export interface AjDataSetSaveReqVO {
  id?: number // 編號
  code: string // 未刪除的資料集中唯一，建立後不可改
  name: string // 資料集名稱
  description?: string // 資料集描述
  type: string // sql / http
  sourceCode?: string // SQL 型別必填
  query?: string // SQL 文字；HTTP 型別時為 { apiUrl, method, header, body } 的 JSON 字串
  sampleResult?: string // 結果樣例 JSON 字串，只保留第一行
  status?: number // 狀態，參見 CommonStatusEnum 列舉
  cacheTime?: number // 結果快取時長，單位：秒；0 或空不快取
  version?: number // 樂觀鎖版本號，修改時必須帶回
  params?: AjDataSetParam[] // 查詢引數：按編號比對，帶回原編號的修改，沒有編號的新增，未提交的刪除
  transforms?: AjDataSetTransform[] // 資料轉換：按編號比對，同查詢引數
}

/** 資料集分頁 Request VO */
export interface AjDataSetPageReqVO extends PageParam {
  code?: string // 資料集編碼，模糊匹配
  name?: string // 資料集名稱，模糊匹配
  sourceCode?: string // 資料來源編碼
  type?: string // 資料集型別，參見 AjDataSetTypeEnum 列舉
}

/** 資料集按編碼查詢 Response VO（設計器用，最少披露） */
export interface AjDataSetCodeRespVO {
  code: string // 資料集編碼
  name: string // 資料集名稱
  description?: string // 資料集描述
  type: string // 資料集型別，參見 AjDataSetTypeEnum 列舉
  sampleFields?: string[] // 樣例欄位：結果樣例第一行的欄位名
  dataSetParams?: {
    name: string // 引數名
    description?: string // 引數描述
    type?: string // 引數型別
    sampleValue?: string // 示例值
    required: boolean // 是否必填
  }[] // 查詢引數，不含校驗指令碼
}

/** 資料集測試預覽 Request VO */
export interface AjDataSetTestReqVO {
  id?: number // 修改已有資料集時傳入：沒有指令碼許可權、指令碼未改動時也能測試預覽
  type: string // 資料集型別，參見 AjDataSetTypeEnum 列舉
  sourceCode?: string // 資料來源編碼；http 型別不需要
  query?: string // 查詢內容：sql 型別為查詢 SQL，http 型別為請求資訊 JSON
  params: AjDataSetParam[] // 查詢引數
  transforms: AjDataSetTransform[] // 資料轉換
}

/** 資料集測試預覽 Response VO */
export interface AjDataSetTestRespVO extends PageResult<Record<string, any>> {
  columns?: string[] // SQL 結果集的列名，僅關係型資料來源返回，零行時也返回
}

/** 資料集引數校驗 Request VO：整行引數提交（同源），作為 JS 校驗規則 verification(data) 的入參 */
export interface AjDataSetParamVerifyReqVO {
  setCode?: string // 資料集編碼
  name?: string // 引數名
  description?: string // 引數描述
  type?: string // 引數型別
  sampleValue?: string // 示例值
  required?: boolean // 是否必填
  validationScript: string // 校驗指令碼（JS）
  sort?: number // 排序
}

/** 資料集複製 Request VO */
export interface AjDataSetCopyReqVO {
  id: number // 被複制的資料集編號
  code: string // 新資料集編碼
  name: string // 新資料集名稱
}

/** 資料集匯入 Response VO */
export interface AjDataSetImportRespVO {
  createCodes: string[] // 新建的資料集編碼
  existCodes: string[] // 編碼已存在、跳過的資料集編碼
}

/** 查詢資料集分頁 */
export const getDataSetPage = async (params: AjDataSetPageReqVO) => {
  return await request.get<PageResult<AjDataSetRespVO>>({
    url: '/report/aj/data-set/page',
    params
  })
}

/** 查詢資料集詳情（連同引數、轉換） */
export const getDataSet = async (id: number) => {
  return await request.get<AjDataSetRespVO>({ url: '/report/aj/data-set/get', params: { id } })
}

/** 新增資料集，返回 id */
export const createDataSet = async (data: AjDataSetSaveReqVO) => {
  return await request.post<number>({ url: '/report/aj/data-set/create', data })
}

/** 更新資料集 */
export const updateDataSet = async (data: AjDataSetSaveReqVO) => {
  return await request.put<boolean>({ url: '/report/aj/data-set/update', data })
}

/** 刪除資料集 */
export const deleteDataSet = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/aj/data-set/delete', params: { id } })
}

/** 批次刪除資料集 */
export const deleteDataSetList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/report/aj/data-set/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 複製資料集 */
export const copyDataSet = async (data: AjDataSetCopyReqVO) => {
  return await request.post<number>({ url: '/report/aj/data-set/copy', data })
}

/** 測試預覽：list 為取數結果行，total 只有分頁取數時有值，否則為 0 */
export const testDataSet = async (data: AjDataSetTestReqVO) => {
  return await request.post<AjDataSetTestRespVO>({
    url: '/report/aj/data-set/test',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

/** 校驗引數的 JS 規則；透過時返回校驗結果（真值或替換後的文字），不透過時返回空 */
export const verifyDataSetParam = async (data: AjDataSetParamVerifyReqVO) => {
  return await request.post<string | boolean | null>({
    url: '/report/aj/data-set/verify-param',
    data
  })
}

/** 查詢資料集精簡列表（僅開啟項）：只含 id、code、name、description、type */
export const getSimpleDataSetList = async () => {
  return await request.get<AjDataSetRespVO[]>({ url: '/report/aj/data-set/simple-list' })
}

/** 按編碼查詢資料集（設計器用） */
export const getDataSetByCode = async (setCode: string) => {
  return await request.get<AjDataSetCodeRespVO>({
    url: '/report/aj/data-set/get-by-code',
    params: { setCode }
  })
}

/** 匯出資料集定義（JSON，同大屏 ZIP 裡的 dataset.json），返回 Blob */
export const exportDataSet = async (ids: number[]) => {
  return await request.download<Blob>({
    url: '/report/aj/data-set/export',
    params: { ids: ids.join(',') }
  })
}

/** 匯入資料集定義（JSON），表單欄位 file；編碼已存在的跳過 */
export const importDataSet = async (file: File | Blob) => {
  const data = new FormData()
  data.append('file', file)
  return await request.upload<IResponse<AjDataSetImportRespVO>>({
    url: '/report/aj/data-set/import',
    data
  })
}
