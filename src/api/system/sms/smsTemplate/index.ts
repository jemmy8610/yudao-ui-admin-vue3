import request from '@/config/axios'

export interface SmsTemplateVO {
  id?: number
  type?: number
  status: number
  code: string
  name: string
  content: string
  remark: string
  apiTemplateId: string
  channelId?: number
  channelCode?: string
  params?: string[]
  createTime?: Date
}

export interface SendSmsReqVO {
  mobile: string
  templateCode: string
  templateParams: Map<String, Object>
}

export interface SmsTemplateSimpleVO {
  id: number
  name: string
  code: string
}

// 查詢簡訊範本精簡列表
export const getSimpleSmsTemplateList = () => {
  return request.get({ url: '/system/sms-template/simple-list' })
}
// 查詢簡訊範本列表
export const getSmsTemplatePage = (params: PageParam) => {
  return request.get({ url: '/system/sms-template/page', params })
}

// 查詢簡訊範本詳情
export const getSmsTemplate = (id: number) => {
  return request.get({ url: '/system/sms-template/get?id=' + id })
}

// 新增簡訊範本
export const createSmsTemplate = (data: SmsTemplateVO) => {
  return request.post({ url: '/system/sms-template/create', data })
}

// 修改簡訊範本
export const updateSmsTemplate = (data: SmsTemplateVO) => {
  return request.put({ url: '/system/sms-template/update', data })
}

// 刪除簡訊範本
export const deleteSmsTemplate = (id: number) => {
  return request.delete({ url: '/system/sms-template/delete?id=' + id })
}

// 批次刪除簡訊範本
export const deleteSmsTemplateList = (ids: number[]) => {
  return request.delete({ url: '/system/sms-template/delete-list', params: { ids: ids.join(',') } })
}

// 匯出簡訊範本
export const exportSmsTemplate = (params) => {
  return request.download({
    url: '/system/sms-template/export-excel',
    params
  })
}

// 傳送簡訊
export const sendSms = (data: SendSmsReqVO) => {
  return request.post({ url: '/system/sms-template/send-sms', data })
}
