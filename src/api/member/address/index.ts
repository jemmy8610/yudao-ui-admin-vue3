import request from '@/config/axios'

export interface AddressVO {
  id: number
  name: string
  mobile: string
  areaId: number
  detailAddress: string
  defaultStatus: boolean
}

// 查詢使用者收件地址列表
export const getAddressList = async (params) => {
  return await request.get({ url: `/member/address/list`, params })
}
