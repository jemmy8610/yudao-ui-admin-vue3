import request from '@/config/axios'

export interface LevelVO {
  id: number
  name: string
  experience: number
  value: number
  discountPercent: number
  icon: string
  bgUrl: string
  status: number
}

// 查詢會員等級列表
export const getLevelList = async (params) => {
  return await request.get({ url: `/member/level/list`, params })
}

// 查詢會員等級詳情
export const getLevel = async (id: number) => {
  return await request.get({ url: `/member/level/get?id=` + id })
}

// 查詢會員等級 - 精簡資訊列表
export const getSimpleLevelList = async () => {
  return await request.get({ url: `/member/level/list-all-simple` })
}

// 新增會員等級
export const createLevel = async (data: LevelVO) => {
  return await request.post({ url: `/member/level/create`, data })
}

// 修改會員等級
export const updateLevel = async (data: LevelVO) => {
  return await request.put({ url: `/member/level/update`, data })
}

// 刪除會員等級
export const deleteLevel = async (id: number) => {
  return await request.delete({ url: `/member/level/delete?id=` + id })
}
