import request from '@/config/axios'
import type { SpecItemVO } from '@/api/orderfood/specRule'

export type { SpecItemVO }

export interface ProductVO {
  id?: number
  storeName?: string
  name: string
  categoryId?: number
  categoryName?: string
  picUrl: string
  sliderPicUrls?: string[]
  introduction?: string
  description?: string
  price?: number
  costPrice?: number
  marketPrice?: number
  specType: number
  specItems?: SpecItemVO[]
  giveIntegral?: number
  sort?: number
  status: number
  createTime?: Date | string | number
}

export interface ProductPageReqVO extends PageParam {
  name?: string
  storeName?: string
  categoryId?: number
  status?: number
}

export interface ProductStatusUpdateReqVO {
  id: number
  status: number
}

// 查詢商品分頁列表
export const getProductPage = async (
  params: ProductPageReqVO
): Promise<PageResult<ProductVO[]>> => {
  return await request.get({ url: '/orderfood/product/page', params })
}

// 查詢商品詳情
export const getProduct = async (id: number): Promise<ProductVO> => {
  return await request.get({ url: '/orderfood/product/get?id=' + id })
}

// 新增商品
export const createProduct = async (data: ProductVO): Promise<number> => {
  return await request.post({ url: '/orderfood/product/create', data })
}

// 修改商品
export const updateProduct = async (data: ProductVO): Promise<boolean> => {
  return await request.put({ url: '/orderfood/product/update', data })
}

// 更新商品上下架狀態
export const updateProductStatus = async (data: ProductStatusUpdateReqVO): Promise<boolean> => {
  return await request.put({ url: '/orderfood/product/update-status', data })
}

// 刪除商品
export const deleteProduct = async (id: number): Promise<boolean> => {
  return await request.delete({ url: '/orderfood/product/delete?id=' + id })
}
