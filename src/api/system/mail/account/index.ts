import request from '@/config/axios'

export interface MailAccountVO {
  id?: number
  mail: string
  username: string
  password: string
  host: string
  port: number
  sslEnable: boolean
  starttlsEnable: boolean
  timeout: number
}

// 查詢郵箱帳號列表
export const getMailAccountPage = async (params: PageParam) => {
  return await request.get({ url: '/system/mail-account/page', params })
}

// 查詢郵箱帳號詳情
export const getMailAccount = async (id: number) => {
  return await request.get({ url: '/system/mail-account/get?id=' + id })
}

// 新增郵箱帳號
export const createMailAccount = async (data: MailAccountVO) => {
  return await request.post({ url: '/system/mail-account/create', data })
}

// 修改郵箱帳號
export const updateMailAccount = async (data: MailAccountVO) => {
  return await request.put({ url: '/system/mail-account/update', data })
}

// 刪除郵箱帳號
export const deleteMailAccount = async (id: number) => {
  return await request.delete({ url: '/system/mail-account/delete?id=' + id })
}

// 批次刪除郵箱帳號
export const deleteMailAccountList = async (ids: number[]) => {
  return await request.delete({
    url: '/system/mail-account/delete-list',
    params: { ids: ids.join(',') }
  })
}

// 獲得郵箱帳號精簡列表
export const getSimpleMailAccountList = async () => {
  return request.get({ url: '/system/mail-account/simple-list' })
}
