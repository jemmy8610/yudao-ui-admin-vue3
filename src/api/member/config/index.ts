import request from '@/config/axios'

export interface ConfigVO {
  id?: number
  pointTradeDeductEnable: boolean
  pointTradeDeductUnitPrice: number
  pointTradeDeductMaxPrice: number
  pointTradeGivePoint: number
}

// 查詢積分設定詳情
export const getConfig = async () => {
  return await request.get<ConfigVO>({ url: `/member/config/get` })
}

// 新增修改積分設定
export const saveConfig = async (data: ConfigVO) => {
  return await request.put({ url: `/member/config/save`, data })
}
