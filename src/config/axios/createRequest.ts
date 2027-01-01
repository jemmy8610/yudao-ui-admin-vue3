/**
 * 與 UI 無關的通用 Axios 請求工廠
 *
 * 可選模組：只依賴 axios，不引入 Vue / store / router / Element Plus；未被匯入時不進入構建產物。
 * 請直接從 '@/config/axios/createRequest' 匯入，它不經 '@/config/axios' 再匯出。
 *
 * 與預設請求（'@/config/axios'）的區別：
 * 1. 不接入芋道的認證、租戶、加解密、重新整理權杖、業務碼與訊息提示；需要時由使用方透過 beforeRequest /
 *    transformResponse / onError 自行提供。
 * 2. 預設返回 response.data，而不是預設請求解包後的 data.data。
 * 3. 例項由 axios.create 建立，按 Axios 標準會繼承建立時 axios.defaults 中的配置（含 headers.common），
 *    不保證與全域性 headers 隔離。
 * 4. 取消登記按例項獨立：本例項的 cancelRequest / cancelAllRequest 與預設請求互不影響。
 *    呼叫方傳入的 signal 會聯動到本例項內部的 AbortController（僅限本例項，與預設請求的約定無關）。
 *
 * 等待 beforeRequest 期間也可取消，取消後立即拒絕且不傳送請求。
 * 等待期間按原始 config 的取消鍵登記、跟隨原始 signal；傳送前再按 beforeRequest 返回的 config 重新登記。
 * 配置 beforeRequest 時 getRequestKey 會對原始與返回的 config 各呼叫一次，應為純函式。
 */
import axios, {
  CanceledError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type CreateAxiosDefaults
} from 'axios'

type MaybePromise<Value> = Value | Promise<Value>

// 等待 value 完成；期間 signal 中止則立即以 CanceledError 拒絕，不再等待 value，其後的結果或異常被忽略
// （與預設請求 requestCancellation 的“取消即拒絕”一致）
const untilAborted = <Value>(value: MaybePromise<Value>, signal: AbortSignal) =>
  new Promise<Value>((resolve, reject) => {
    const onAbort = () => reject(new CanceledError())
    if (signal.aborted) onAbort()
    else signal.addEventListener('abort', onAbort, { once: true })
    Promise.resolve(value)
      .then(resolve, reject)
      .finally(() => signal.removeEventListener('abort', onAbort))
  })

export interface RequestConfig<Data = unknown> extends AxiosRequestConfig<Data> {
  /** 取消登記的鍵，只用於 cancelRequest，傳送前移除，不會傳給 axios */
  requestKey?: string
}

export interface CreateRequestOptions {
  axiosConfig?: CreateAxiosDefaults
  beforeRequest?: <Data>(config: RequestConfig<Data>) => MaybePromise<RequestConfig<Data>>
  transformResponse?: (response: AxiosResponse) => MaybePromise<unknown>
  /** 請求前置、傳送、響應轉換中的錯誤都會經過這裡（包括取消，可用 isCancel 區分），之後原樣丟擲 */
  onError?: (error: unknown) => MaybePromise<void>
  /** 未傳 requestKey 時生成取消鍵；預設不設定，取消鍵回退為 url。返回空串時只能被 cancelAllRequest 取消 */
  getRequestKey?: <Data>(config: RequestConfig<Data>) => string
}

export interface RequestClient {
  instance: AxiosInstance
  request: <Response = unknown, Data = unknown>(config: RequestConfig<Data>) => Promise<Response>
  get: <Response = unknown>(config: RequestConfig) => Promise<Response>
  post: <Response = unknown, Data = unknown>(config: RequestConfig<Data>) => Promise<Response>
  put: <Response = unknown, Data = unknown>(config: RequestConfig<Data>) => Promise<Response>
  delete: <Response = unknown, Data = unknown>(config: RequestConfig<Data>) => Promise<Response>
  cancelRequest: (key: string | readonly string[]) => void
  cancelAllRequest: () => void
}

export const createRequest = (options: CreateRequestOptions = {}): RequestClient => {
  const instance = axios.create(options.axiosConfig)
  const controllers = new Set<AbortController>()
  const controllersByKey = new Map<string, Set<AbortController>>()

  const track = (controller: AbortController, key: string) => {
    controllers.add(controller)
    if (!key) return
    const keyedControllers = controllersByKey.get(key) ?? new Set<AbortController>()
    keyedControllers.add(controller)
    controllersByKey.set(key, keyedControllers)
  }

  const untrack = (controller: AbortController, key: string) => {
    controllers.delete(controller)
    if (!key) return
    const keyedControllers = controllersByKey.get(key)
    keyedControllers?.delete(controller)
    if (keyedControllers?.size === 0) controllersByKey.delete(key)
  }

  // 取消鍵優先順序：requestKey > getRequestKey(config) > url > ''
  const resolveKey = <Data>(config: RequestConfig<Data>) =>
    config.requestKey ?? options.getRequestKey?.(config) ?? config.url ?? ''

  const request = async <Response = unknown, Data = unknown>(
    config: RequestConfig<Data>
  ): Promise<Response> => {
    const controller = new AbortController()
    let key = ''
    let externalSignal: AbortSignal | undefined
    let unfollow = () => {}

    // 把內部 controller 登記到取消鍵，並讓它跟隨呼叫方的 signal：已中止則立即中止，否則在其中止時跟隨中止。
    // 再次呼叫時先解除上一次的登記；signal 未變化時沿用原監聽，變化時改為跟隨新的 signal
    const bind = (nextKey: string, nextSignal: AbortSignal | undefined) => {
      untrack(controller, key)
      track(controller, nextKey)
      key = nextKey
      if (nextSignal === externalSignal) return
      unfollow()
      externalSignal = nextSignal
      unfollow = () => {}
      if (!nextSignal) return
      const abort = () => controller.abort(nextSignal.reason)
      if (nextSignal.aborted) {
        abort()
        return
      }
      nextSignal.addEventListener('abort', abort, { once: true })
      unfollow = () => nextSignal.removeEventListener('abort', abort)
    }
    const release = () => {
      unfollow()
      untrack(controller, key)
    }

    let prepared: RequestConfig<Data> = config
    if (options.beforeRequest) {
      // 等待 beforeRequest 期間也登記，否則期間的取消會被漏掉、請求仍會發出：
      // 等待期間按原始 config 解析的鍵登記並跟隨原始 signal，cancelRequest(該鍵) / cancelAllRequest / signal 中止
      // 會立即以 CanceledError 拒絕且不再傳送；beforeRequest 只呼叫一次，取消後其結果或異常被忽略
      bind(resolveKey(config), config.signal as AbortSignal | undefined)
      try {
        prepared = await untilAborted(options.beforeRequest(config), controller.signal)
      } catch (error) {
        release()
        await options.onError?.(error)
        throw error
      }
    }

    // 傳送階段按 beforeRequest 返回的 config 重新解析取消鍵、跟隨其 signal
    try {
      bind(resolveKey(prepared), prepared.signal as AbortSignal | undefined)
    } catch (error) {
      release()
      throw error
    }

    const axiosConfig = { ...prepared }
    delete axiosConfig.requestKey
    try {
      const response = await instance.request({ ...axiosConfig, signal: controller.signal })
      return (
        options.transformResponse ? await options.transformResponse(response) : response.data
      ) as Response
    } catch (error) {
      await options.onError?.(error)
      throw error
    } finally {
      release()
    }
  }

  const cancelRequest = (key: string | readonly string[]) => {
    const keys = Array.isArray(key) ? key : [key]
    keys.forEach((item) => {
      controllersByKey.get(item)?.forEach((controller) => controller.abort())
      controllersByKey.delete(item)
    })
  }

  const cancelAllRequest = () => {
    controllers.forEach((controller) => controller.abort())
    controllers.clear()
    controllersByKey.clear()
  }

  return {
    instance,
    request,
    get: (config) => request({ ...config, method: 'get' }),
    post: (config) => request({ ...config, method: 'post' }),
    put: (config) => request({ ...config, method: 'put' }),
    delete: (config) => request({ ...config, method: 'delete' }),
    cancelRequest,
    cancelAllRequest
  }
}

export type {
  AxiosError,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
  RawAxiosRequestHeaders
} from 'axios'
export { isCancel } from 'axios'
