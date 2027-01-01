import { service } from './service'

import { config } from './config'
import {
  cancelAllRequest,
  cancelRequest,
  hasCallerCancellation,
  runCancellableRequest
} from './requestCancellation'

const { default_headers } = config

const request = (option: any) => {
  // requestKey 只用於取消登記，不傳給 axios
  const { headersType, headers, requestKey, ...otherOption } = option
  const send = (signal?: AbortSignal) =>
    service({
      ...otherOption,
      ...(signal ? { signal } : {}),
      headers: {
        'Content-Type': headersType || default_headers,
        ...headers
      }
    })
  // 呼叫方自行傳入 signal / cancelToken 時保持原樣，不納入 cancelRequest / cancelAllRequest 管理；
  // 取消鍵：傳入 requestKey 時按它登記，同一 url 的不同業務請求可分別取消；未傳時沿用 url
  return hasCallerCancellation(option)
    ? send()
    : runCancellableRequest(requestKey ?? option.url, send)
}
export default {
  get: async <T = any>(option: any) => {
    const res = await request({ method: 'GET', ...option })
    return res.data as unknown as T
  },
  post: async <T = any>(option: any) => {
    const res = await request({ method: 'POST', ...option })
    return res.data as unknown as T
  },
  postOriginal: async (option: any) => {
    const res = await request({ method: 'POST', ...option })
    return res
  },
  delete: async <T = any>(option: any) => {
    const res = await request({ method: 'DELETE', ...option })
    return res.data as unknown as T
  },
  put: async <T = any>(option: any) => {
    const res = await request({ method: 'PUT', ...option })
    return res.data as unknown as T
  },
  download: async <T = any>(option: any) => {
    const res = await request({ method: 'GET', responseType: 'blob', ...option })
    return res as unknown as Promise<T>
  },
  upload: async <T = any>(option: any) => {
    option.headersType = 'multipart/form-data'
    const res = await request({ method: 'POST', ...option })
    return res as unknown as Promise<T>
  },
  /**
   * 取消指定取消鍵下所有進行中的請求，同一取消鍵併發的請求一併取消：
   * 發起時傳了 requestKey 的請求按 requestKey 取消（不再按 url 匹配），未傳的按 url（與發起時傳入的 url 完全一致，不含 baseURL / params）取消。
   * 僅作用於透過本封裝發起、且未自行傳入 signal / cancelToken 的請求；空鍵、已結束的請求忽略。
   * 被取消的請求以 axios CanceledError 拒絕（axios.isCancel 為 true），不彈出錯誤提示；
   * 處於 401 重新整理權杖等待中的請求同樣立即拒絕，重新整理完成後不再重發
   */
  cancelRequest,
  /** 取消全部進行中的請求，範圍與 cancelRequest 相同 */
  cancelAllRequest
}
