import request from '@/config/axios'

export interface Demo02CategoryVO {
  id: number
  name: string
  parentId: number
}

// 查詢示例分類列表
export const getDemo02CategoryList = async (params?: any) => {
  return await request.get({ url: `/infra/demo02-category/list`, params })
}

// 查詢示例分類詳情
export const getDemo02Category = async (id: number) => {
  return await request.get({ url: `/infra/demo02-category/get?id=` + id })
}

// 新增示例分類
export const createDemo02Category = async (data: Demo02CategoryVO) => {
  return await request.post({ url: `/infra/demo02-category/create`, data })
}

// 修改示例分類
export const updateDemo02Category = async (data: Demo02CategoryVO) => {
  return await request.put({ url: `/infra/demo02-category/update`, data })
}

// 刪除示例分類
export const deleteDemo02Category = async (id: number) => {
  return await request.delete({ url: `/infra/demo02-category/delete?id=` + id })
}

// 匯出示例分類 Excel
export const exportDemo02Category = async (params) => {
  return await request.download({ url: `/infra/demo02-category/export-excel`, params })
}
