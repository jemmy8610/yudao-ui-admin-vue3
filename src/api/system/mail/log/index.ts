import request from '@/config/axios'

export interface MailLogVO {
  id: number
  userId: number
  userType: number
  toMails: string[]
  ccMails?: string[]
  bccMails?: string[]
  accountId: number
  fromMail: string
  templateId: number
  templateCode: string
  templateNickname: string
  templateTitle: string
  templateContent: string
  templateParams: string
  sendStatus: number
  createTime: Date
  sendTime: Date
  sendMessageId: string
  sendException: string
}

// 查詢郵件日誌列表
export const getMailLogPage = async (params: PageParam) => {
  return await request.get({ url: '/system/mail-log/page', params })
}

// 查詢郵件日誌詳情
export const getMailLog = async (id: number) => {
  return await request.get({ url: '/system/mail-log/get?id=' + id })
}
