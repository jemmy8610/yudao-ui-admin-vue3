import request from '@/config/axios'

export interface TagVO {
  id: number
  name: string
}

// 查詢會員標籤列表
export const getMemberTagPage = async (params: any) => {
  return await request.get({ url: `/member/tag/page`, params })
}

// 查詢會員標籤詳情
export const getMemberTag = async (id: number) => {
  return await request.get({ url: `/member/tag/get?id=` + id })
}

// 查詢會員標籤 - 精簡資訊列表
export const getSimpleTagList = async () => {
  return await request.get({ url: `/member/tag/list-all-simple` })
}

// 新增會員標籤
export const createMemberTag = async (data: TagVO) => {
  return await request.post({ url: `/member/tag/create`, data })
}

// 修改會員標籤
export const updateMemberTag = async (data: TagVO) => {
  return await request.put({ url: `/member/tag/update`, data })
}

// 刪除會員標籤
export const deleteMemberTag = async (id: number) => {
  return await request.delete({ url: `/member/tag/delete?id=` + id })
}
