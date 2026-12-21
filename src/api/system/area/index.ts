import request from '@/config/axios'

// 獲得地區樹
export const getAreaTree = async () => {
  return await request.get({ url: '/system/area/tree' })
}

// 獲得 IP 對應的地區名
export const getAreaByIp = async (ip: string) => {
  return await request.get({ url: '/system/area/get-by-ip?ip=' + ip })
}
