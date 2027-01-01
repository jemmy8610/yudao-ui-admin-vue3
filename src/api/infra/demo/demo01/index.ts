import request from '@/config/axios'
import type { Dayjs } from 'dayjs'

/** 示例聯絡人資訊 */
export interface Demo01Contact {
  id: number // 編號
  name?: string // 名字
  sex?: number // 性別
  birthday?: string | Dayjs // 出生年
  description?: string // 簡介
  avatar: string // 頭像
}

// 示例聯絡人 API
export const Demo01ContactApi = {
  // 查詢示例聯絡人分頁
  getDemo01ContactPage: async (params: any) => {
    return await request.get({ url: `/infra/demo01-contact/page`, params })
  },

  // 查詢示例聯絡人詳情
  getDemo01Contact: async (id: number) => {
    return await request.get({ url: `/infra/demo01-contact/get?id=` + id })
  },

  // 新增示例聯絡人
  createDemo01Contact: async (data: Demo01Contact) => {
    return await request.post({ url: `/infra/demo01-contact/create`, data })
  },

  // 修改示例聯絡人
  updateDemo01Contact: async (data: Demo01Contact) => {
    return await request.put({ url: `/infra/demo01-contact/update`, data })
  },

  // 刪除示例聯絡人
  deleteDemo01Contact: async (id: number) => {
    return await request.delete({ url: `/infra/demo01-contact/delete?id=` + id })
  },

  /** 批次刪除示例聯絡人 */
  deleteDemo01ContactList: async (ids: number[]) => {
    return await request.delete({ url: `/infra/demo01-contact/delete-list?ids=${ids.join(',')}` })
  },

  // 匯出示例聯絡人 Excel
  exportDemo01Contact: async (params) => {
    return await request.download({ url: `/infra/demo01-contact/export-excel`, params })
  }
}
