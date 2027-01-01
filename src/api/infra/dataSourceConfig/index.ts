import request from '@/config/axios'

export interface DataSourceConfigVO {
  id: number | undefined
  name: string
  url: string
  username: string
  password: string
  createTime?: Date
}

// 新增資料來源設定
export const createDataSourceConfig = (data: DataSourceConfigVO) => {
  return request.post({ url: '/infra/data-source-config/create', data })
}

// 修改資料來源設定
export const updateDataSourceConfig = (data: DataSourceConfigVO) => {
  return request.put({ url: '/infra/data-source-config/update', data })
}

// 刪除資料來源設定
export const deleteDataSourceConfig = (id: number) => {
  return request.delete({ url: '/infra/data-source-config/delete?id=' + id })
}

// 批次刪除資料來源設定
export const deleteDataSourceConfigList = (ids: number[]) => {
  return request.delete({
    url: '/infra/data-source-config/delete-list',
    params: { ids: ids.join(',') }
  })
}

// 查詢資料來源設定詳情
export const getDataSourceConfig = (id: number) => {
  return request.get({ url: '/infra/data-source-config/get?id=' + id })
}

// 查詢資料來源設定列表
export const getDataSourceConfigList = () => {
  return request.get({ url: '/infra/data-source-config/list' })
}
