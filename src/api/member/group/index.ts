import request from '@/config/axios'

export interface GroupVO {
  id: number
  name: string
  remark: string
  status: number
}

// 查詢使用者分組列表
export const getGroupPage = async (params: any) => {
  return await request.get({ url: `/member/group/page`, params })
}

// 查詢使用者分組詳情
export const getGroup = async (id: number) => {
  return await request.get({ url: `/member/group/get?id=` + id })
}

// 新增使用者分組
export const createGroup = async (data: GroupVO) => {
  return await request.post({ url: `/member/group/create`, data })
}

// 查詢使用者分組 - 精簡資訊列表
export const getSimpleGroupList = async () => {
  return await request.get({ url: `/member/group/list-all-simple` })
}

// 修改使用者分組
export const updateGroup = async (data: GroupVO) => {
  return await request.put({ url: `/member/group/update`, data })
}

// 刪除使用者分組
export const deleteGroup = async (id: number) => {
  return await request.delete({ url: `/member/group/delete?id=` + id })
}
