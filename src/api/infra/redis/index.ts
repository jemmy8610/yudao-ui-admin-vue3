import request from '@/config/axios'

/**
 * 取得redis 監控資訊
 */
export const getCache = () => {
  return request.get({ url: '/infra/redis/get-monitor-info' })
}
