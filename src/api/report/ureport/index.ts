import request from '@/config/axios'

/** UReport2 報表模板 Response VO */
export interface UReport2FileRespVO {
  id: number // 編號
  name: string // 模板名稱，不包含儲存字首
  createTime: Date // 建立時間
  updateTime: Date // 更新時間
}

/** UReport2 報表模板分頁 Request VO */
export interface UReport2FilePageReqVO extends PageParam {
  name?: string // 模板名稱，模糊匹配
}

// UReport2 的設計器、預覽頁使用登入租戶，所以列表、刪除也不設定 visit-tenant-id 訪問租戶，保持一致
const headers = { isVisitTenant: false }

/** 查詢 UReport2 報表模板分頁 */
export const getUReportFilePage = async (params: UReport2FilePageReqVO) => {
  return await request.get<PageResult<UReport2FileRespVO>>({
    url: '/report/ureport2/file/page',
    params,
    headers
  })
}

/** 刪除 UReport2 報表模板 */
export const deleteUReportFile = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/ureport2/file/delete?id=' + id, headers })
}
