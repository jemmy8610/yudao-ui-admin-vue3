import request from '@/config/axios'

export interface CategoryVO {
  id?: number
  name: string
  storeName?: string
  picUrl?: string
  sort?: number
  status?: number
  description?: string
  createTime?: Date | string | number
}

export interface CategoryPageReqVO extends PageParam {
  name?: string
  storeName?: string
  status?: number
}

export interface CategoryStatusUpdateReqVO {
  id: number
  status: number
}

export interface CategorySortItemVO {
  id: number
  sort: number
}

// 查詢商品分類分頁列表
export const getCategoryPage = async (
  params: CategoryPageReqVO
): Promise<PageResult<CategoryVO[]>> => {
  return await request.get({ url: '/orderfood/category/page', params })
}

// 取得所有啟用中的商品分類精簡列表
export const getSimpleCategoryList = async (): Promise<CategoryVO[]> => {
  return await request.get({ url: '/orderfood/category/list-all-simple' })
}

// 取得所屬門店名稱列表
export const getStoreNameList = async (): Promise<string[]> => {
  return await request.get({ url: '/orderfood/category/store-list' })
}

// 查詢商品分類詳情
export const getCategory = async (id: number): Promise<CategoryVO> => {
  return await request.get({ url: '/orderfood/category/get?id=' + id })
}

// 新增商品分類
export const createCategory = async (data: CategoryVO): Promise<number> => {
  return await request.post({ url: '/orderfood/category/create', data })
}

// 修改商品分類
export const updateCategory = async (data: CategoryVO): Promise<boolean> => {
  return await request.put({ url: '/orderfood/category/update', data })
}

// 更新商品分類開啟狀態
export const updateCategoryStatus = async (data: CategoryStatusUpdateReqVO): Promise<boolean> => {
  return await request.put({ url: '/orderfood/category/update-status', data })
}

// 批次更新商品分類排序
export const updateCategorySort = async (items: CategorySortItemVO[]): Promise<boolean> => {
  return await request.put({ url: '/orderfood/category/update-sort', data: { items } })
}

// 刪除商品分類
export const deleteCategory = async (id: number): Promise<boolean> => {
  return await request.delete({ url: '/orderfood/category/delete?id=' + id })
}
