import request from '@/config/axios'

export interface DeskCategoryVO {
  id?: number
  storeName: string
  name: string
  peopleCount?: number
  sort: number
  status: number
  createTime?: Date | string | number
}

export interface DeskCategoryPageReqVO extends PageParam {
  storeName?: string
  name?: string
  status?: number
}

export const getDeskCategoryPage = async (
  params: DeskCategoryPageReqVO
): Promise<PageResult<DeskCategoryVO[]>> => {
  return await request.get({ url: '/orderfood/desk-category/page', params })
}

export const getSimpleDeskCategoryList = async (storeName?: string): Promise<DeskCategoryVO[]> => {
  return await request.get({
    url: '/orderfood/desk-category/list-all-simple',
    params: storeName ? { storeName } : undefined
  })
}

export const getDeskCategory = async (id: number): Promise<DeskCategoryVO> => {
  return await request.get({ url: '/orderfood/desk-category/get?id=' + id })
}

export const createDeskCategory = async (data: DeskCategoryVO): Promise<number> => {
  return await request.post({ url: '/orderfood/desk-category/create', data })
}

export const updateDeskCategory = async (data: DeskCategoryVO): Promise<boolean> => {
  return await request.put({ url: '/orderfood/desk-category/update', data })
}

export const deleteDeskCategory = async (id: number): Promise<boolean> => {
  return await request.delete({ url: '/orderfood/desk-category/delete?id=' + id })
}

export const exportDeskCategoryExcel = async (params: DeskCategoryPageReqVO) => {
  return await request.download({ url: '/orderfood/desk-category/export-excel', params })
}
