import request from '@/config/axios'

/** 分享 Response VO：任何介面都不返回分享碼，只返回 passwordEnabled */
export interface AjShareRespVO {
  id: number // 編號
  code: string // 分享編碼
  validDays: number // 有效天數：0 永久，見 DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS
  expireTime?: Date // 過期時間：永久有效時為空
  url: string // 分享連結：應用內路徑，前端按當前站點和部署路徑補全為完整地址
  reportCode: string // 報表編碼
  reportName: string // 報表名稱
  reportType?: string // 報表型別：列印模板為 print
  passwordEnabled: boolean // 是否設定了分享碼
  createTime?: Date // 建立時間
  updateTime?: Date // 更新時間（建立或最近一次延期）
}

/** 分享分頁 Request VO */
export interface AjSharePageReqVO extends PageParam {
  code?: string // 分享編碼
  reportCode?: string // 報表編碼，模糊匹配
  reportName?: string // 報表名稱，模糊匹配
  validDays?: number // 有效天數，見 DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS
}

/** 分享建立 Request VO */
export interface AjShareCreateReqVO {
  reportCode: string // 報表編碼
  validDays: number // 有效天數：0 永久，見 DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS
  passwordEnabled: boolean // 是否設定分享碼
  password?: string // 自定義分享碼：開啟分享碼時生效，4 ~ 10 位字母或數字，區分大小寫；不填時隨機生成 4 位
}

/** 分享建立 Response VO */
export interface AjShareCreateRespVO {
  code: string // 分享編碼
  url: string // 分享連結：應用內路徑，前端按當前站點和部署路徑補全為完整地址
  password?: string // 分享碼：只在建立時返回一次，沒有設定時為空
  expireTime?: Date // 過期時間：永久有效時為空
}

/** 分享延期 Request VO */
export interface AjShareDelayReqVO {
  id: number // 分享編號
  validDays: number // 延期天數：正數在原過期時間上順延，0 改為永久有效
}

/** 新增分享 */
export const createShare = async (data: AjShareCreateReqVO) => {
  return await request.post<AjShareCreateRespVO>({ url: '/report/aj/share/create', data })
}

/** 查詢分享分頁 */
export const getSharePage = async (params: AjSharePageReqVO) => {
  return await request.get<PageResult<AjShareRespVO>>({ url: '/report/aj/share/page', params })
}

/** 延期分享 */
export const delayShare = async (data: AjShareDelayReqVO) => {
  return await request.put<boolean>({ url: '/report/aj/share/delay', data })
}

/** 刪除分享 */
export const deleteShare = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/aj/share/delete', params: { id } })
}

/** 批次刪除分享 */
export const deleteShareList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/report/aj/share/delete-list',
    params: { ids: ids.join(',') }
  })
}
