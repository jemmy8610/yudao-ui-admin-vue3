import request from '@/config/axios'

export interface NotifyTemplateVO {
  id?: number
  name: string
  nickname: string
  code: string
  content: string
  type?: number
  params: string
  status: number
  remark: string
}

export interface NotifySendReqVO {
  userId: number | null
  templateCode: string
  templateParams: Map<String, Object>
}

export interface NotifyTemplateSimpleVO {
  id: number
  name: string
  code: string
}

// 查詢站內信模板精簡列表
export const getSimpleNotifyTemplateList = async () => {
  return await request.get({ url: '/system/notify-template/simple-list' })
}

// 查詢站內信模板列表
export const getNotifyTemplatePage = async (params: PageParam) => {
  return await request.get({ url: '/system/notify-template/page', params })
}

// 查詢站內信模板詳情
export const getNotifyTemplate = async (id: number) => {
  return await request.get({ url: '/system/notify-template/get?id=' + id })
}

// 新增站內信模板
export const createNotifyTemplate = async (data: NotifyTemplateVO) => {
  return await request.post({ url: '/system/notify-template/create', data })
}

// 修改站內信模板
export const updateNotifyTemplate = async (data: NotifyTemplateVO) => {
  return await request.put({ url: '/system/notify-template/update', data })
}

// 刪除站內信模板
export const deleteNotifyTemplate = async (id: number) => {
  return await request.delete({ url: '/system/notify-template/delete?id=' + id })
}

// 批次刪除站內信模板
export const deleteNotifyTemplateList = async (ids: number[]) => {
  return await request.delete({
    url: '/system/notify-template/delete-list',
    params: { ids: ids.join(',') }
  })
}

// 傳送站內信
export const sendNotify = (data: NotifySendReqVO) => {
  return request.post({ url: '/system/notify-template/send-notify', data })
}
