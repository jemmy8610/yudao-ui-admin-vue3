import request from '@/config/axios'

export interface SignInConfigVO {
  id?: number
  day?: number
  point?: number
  experience?: number
  status?: number
}

// 查詢積分簽到規則列表
export const getSignInConfigList = async () => {
  return await request.get({ url: `/member/sign-in/config/list` })
}

// 查詢積分簽到規則詳情
export const getSignInConfig = async (id: number) => {
  return await request.get({ url: `/member/sign-in/config/get?id=` + id })
}

// 新增積分簽到規則
export const createSignInConfig = async (data: SignInConfigVO) => {
  return await request.post({ url: `/member/sign-in/config/create`, data })
}

// 修改積分簽到規則
export const updateSignInConfig = async (data: SignInConfigVO) => {
  return await request.put({ url: `/member/sign-in/config/update`, data })
}

// 刪除積分簽到規則
export const deleteSignInConfig = async (id: number) => {
  return await request.delete({ url: `/member/sign-in/config/delete?id=` + id })
}
