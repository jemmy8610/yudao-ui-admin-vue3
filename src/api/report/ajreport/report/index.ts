import request from '@/config/axios'

/** 報表 Response VO（資料包表、大屏、列印模板列表共用） */
export interface AjReportRespVO {
  id: number // 編號
  code: string // 未刪除的報表中唯一，≤ 50 字元，建立後不可改
  name: string // 報表名稱
  groupName?: string // 分組
  type: string // 報表型別，見 AJ_REPORT_TYPE；建立後不可改
  picUrl?: string // 縮圖完整地址
  description?: string // 報表描述
  author?: string // 報表作者
  downloadCount?: number // 下載次數
  status?: number // 狀態，參見 CommonStatusEnum 列舉
  setCodes?: string[] // 關聯的資料集編碼；列印模板至多 1 個
  version?: number // 樂觀鎖版本號：修改時帶回，0 是合法值；基本資訊與設計內容共用
  createTime?: Date // 建立時間
  updateTime?: Date // 更新時間
  viewScope?: number // 可見範圍，見 AJ_VIEW_SCOPE；只在詳情返回
  viewUserIds?: number[] // 可見使用者編號；只在詳情返回
  viewRoleIds?: number[] // 可見角色編號；只在詳情返回
}

/** 報表新增/修改 Request VO（資料包表、大屏共用） */
export interface AjReportSaveReqVO {
  id?: number // 編號
  code: string // 未刪除的報表中唯一，≤ 50 字元，建立後不可改
  name: string // 報表名稱
  groupName?: string // 分組
  type: string // 報表型別，見 AJ_REPORT_TYPE；建立後不可改
  picUrl?: string // 縮圖完整地址
  description?: string // 報表描述
  author?: string // 報表作者
  status?: number // 狀態，參見 CommonStatusEnum 列舉
  version?: number // 樂觀鎖版本號：修改時帶回，0 是合法值
  viewScope?: number // 可見範圍，見 AJ_VIEW_SCOPE；修改時與兩個名單都不傳表示不修改可見範圍
  viewUserIds?: number[] // 可見使用者編號
  viewRoleIds?: number[] // 可見角色編號
}

/** 報表分頁 Request VO */
export interface AjReportPageReqVO extends PageParam {
  name?: string // 報表名稱，模糊匹配
  code?: string // 報表編碼，模糊匹配
  author?: string // 報表作者，模糊匹配
  type?: string // 報表型別，參見 AjReportTypeEnum 列舉
}

/** 報表複製 Request VO */
export interface AjReportCopyReqVO {
  id: number // 被複制的報表編號
  name: string // 新報表名稱
  code: string // 新報表編碼
}

/** 按編碼查詢報表：只返回 id、code、name、type、status */
export const getReportByCode = async (code: string, silent = false) => {
  // 列印模板、無許可權、不可見均按不存在拒絕；silent 為 true 時以 SilentRequestError 拒絕，由呼叫方提示
  return await request.get<AjReportRespVO>({
    url: '/report/aj/report/get-by-code',
    params: { code },
    silent
  })
}
