import request from '@/config/axios'

export interface TenantPackageVO {
  id: number
  name: string
  status: number
  remark: string
  creator: string
  updater: string
  updateTime: string
  menuIds: number[]
  createTime: Date
}

// 查詢租戶套餐列表
export const getTenantPackagePage = (params: PageParam) => {
  return request.get({ url: '/system/tenant-package/page', params })
}

// 獲得租戶
export const getTenantPackage = (id: number) => {
  return request.get({ url: '/system/tenant-package/get?id=' + id })
}

// 新增租戶套餐
export const createTenantPackage = (data: TenantPackageVO) => {
  return request.post({ url: '/system/tenant-package/create', data })
}

// 修改租戶套餐
export const updateTenantPackage = (data: TenantPackageVO) => {
  return request.put({ url: '/system/tenant-package/update', data })
}

// 刪除租戶套餐
export const deleteTenantPackage = (id: number) => {
  return request.delete({ url: '/system/tenant-package/delete?id=' + id })
}

// 批次刪除租戶套餐
export const deleteTenantPackageList = (ids: number[]) => {
  return request.delete({
    url: '/system/tenant-package/delete-list',
    params: { ids: ids.join(',') }
  })
}

// 取得租戶套餐精簡資訊列表
export const getTenantPackageList = () => {
  return request.get({ url: '/system/tenant-package/simple-list' })
}
