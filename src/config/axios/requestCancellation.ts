import axios, { CanceledError } from 'axios'
import type { InternalAxiosRequestConfig } from 'axios'

/**
 * request 封裝的請求取消能力（cancelRequest / cancelAllRequest）
 *
 * 只登記透過 request 封裝發起、且呼叫方沒有自行傳入 signal / cancelToken 的請求；
 * 呼叫方自管的取消方式保持原樣，不登記、不受 cancelRequest / cancelAllRequest 影響。
 * 按取消鍵登記：呼叫方傳入 requestKey 時為 requestKey，否則為 url。
 * 不做自動取消或去重：同一取消鍵併發的多個請求各自登記，按該鍵取消時一併取消。
 */

// 取消鍵（requestKey，或呼叫方傳入的原始 option.url，未拼接 baseURL / params）-> 進行中請求的控制器
const pendingRequests = new Map<string, Set<AbortController>>()
// 本能力建立的 signal，用於識別"被本能力主動取消"的錯誤
const managedSignals = new WeakSet<AbortSignal>()

/** 呼叫方是否自行管理取消（傳入了 signal 或 cancelToken） */
export const hasCallerCancellation = (option: Recordable): boolean => {
  return option?.signal != null || option?.cancelToken != null
}

/**
 * 登記併發起一個可取消請求，返回的 Promise 與 send 的結果一致。
 * 取消時立即以 axios CanceledError 拒絕（axios.isCancel 判定為 true），不等待 401 重新整理權杖、佇列回放結束；
 * signal 已中止，之後的重新整理回放在 axios 傳送前即被拒絕，不會再發出原請求。
 * 無論成功、失敗或取消，結束後都會登出登記並移除監聽。
 */
export const runCancellableRequest = <T>(
  cancelKey: unknown,
  send: (signal: AbortSignal) => Promise<T>
): Promise<T> => {
  // 取消鍵為空（未傳、空字串、非字串）時登記在 '' 下：不能按鍵取消，僅 cancelAllRequest 生效
  const key = typeof cancelKey === 'string' ? cancelKey : ''
  const controller = new AbortController()
  const { signal } = controller
  managedSignals.add(signal)
  let controllers = pendingRequests.get(key)
  if (!controllers) {
    controllers = new Set()
    pendingRequests.set(key, controllers)
  }
  controllers.add(controller)

  let onAbort: () => void = () => {}
  const canceled = new Promise<never>((_, reject) => {
    onAbort = () => reject(new CanceledError())
    signal.addEventListener('abort', onAbort, { once: true })
  })
  let sending: Promise<T>
  try {
    sending = send(signal)
  } catch (error) {
    // 請求構建階段的同步異常同樣走清理流程
    sending = Promise.reject(error)
  }
  // race 同時訂閱兩個 Promise，落敗一方之後的拒絕也已被處理，不會產生 unhandled rejection
  return Promise.race([sending, canceled]).finally(() => {
    signal.removeEventListener('abort', onAbort)
    const current = pendingRequests.get(key)
    if (current) {
      current.delete(controller)
      if (current.size === 0) pendingRequests.delete(key)
    }
  })
}

/** 中止指定取消鍵（requestKey，未傳時為 url）下所有進行中的登記請求；空鍵忽略，已結束的請求不再登記，重複取消無副作用 */
export const cancelRequest = (cancelKey: string | string[]) => {
  const keys = Array.isArray(cancelKey) ? cancelKey : [cancelKey]
  for (const key of keys) {
    if (typeof key !== 'string' || key === '') continue
    const controllers = pendingRequests.get(key)
    if (!controllers) continue
    for (const controller of [...controllers]) controller.abort()
  }
}

/** 中止全部進行中的登記請求（含取消鍵為空的請求） */
export const cancelAllRequest = () => {
  for (const controllers of [...pendingRequests.values()]) {
    for (const controller of [...controllers]) controller.abort()
  }
}

/** 在非同步響應處理繼續後複核自己的取消狀態，避免已取消的請求繼續彈出業務錯誤提示 */
export const throwIfRequestCanceled = (config: InternalAxiosRequestConfig) => {
  const signal = config.signal as AbortSignal | undefined
  if (signal?.aborted && managedSignals.has(signal)) {
    const error = new CanceledError()
    error.config = config
    throw error
  }
}

/** 是否為本能力建立、且已被 cancelRequest / cancelAllRequest 中止的請求錯誤；呼叫方自管 signal 的取消不在此列 */
export const isCanceledByRequestCancellation = (error: unknown): boolean => {
  if (!axios.isCancel(error)) return false
  const signal = (error as CanceledError<unknown>).config?.signal
  return !!signal && managedSignals.has(signal as AbortSignal) && !!signal.aborted
}
