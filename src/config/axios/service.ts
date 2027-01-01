import axios, { AxiosError, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios'

import { ElMessage, ElMessageBox, ElNotification } from 'element-plus'
import qs from 'qs'
import { config } from '@/config/axios/config'
import {
  getAccessToken,
  getRefreshToken,
  getTenantId,
  getVisitTenantId,
  removeToken,
  setToken
} from '@/utils/auth'
import errorCode from './errorCode'
import { isCanceledByRequestCancellation, throwIfRequestCanceled } from './requestCancellation'

import router, { resetRouter } from '@/router'
import { deleteUserCache } from '@/hooks/web/useCache'
import { ApiEncrypt } from '@/utils/encrypt'

const tenantEnable = import.meta.env.VITE_APP_TENANT_ENABLE
const { result_code, base_url, request_timeout } = config

// 需要忽略的提示。忽略後，自動 Promise.reject('error')
const ignoreMsgs = [
  '無效的重新整理權杖', // 重新整理權杖被刪除時，不用提示
  '重新整理權杖已過期' // 使用重新整理權杖，重新整理取得新的訪問權杖時，結果因為過期失敗，此時需要忽略。否則，會導致繼續 401，無法跳轉到登出介面
]
// 是否顯示重新登入
export const isRelogin = { show: false }
/**
 * 請求選項 silent 為 true 時，業務錯誤、500、網路與 HTTP 錯誤不彈出提示，改以要提示的文字拒絕（SilentRequestError），由呼叫方自行提示；
 * 預設 false。401 重新整理權杖與登出、忽略的提示、901、空響應與解密失敗、請求取消的處理不變（仍由這裡提示或原樣拒絕）
 */
const isSilent = (config?: object) => (config as Recordable | undefined)?.silent === true

/** 請求選項 silent 為 true 時、交給呼叫方提示的錯誤；message 為本應提示的文字 */
export class SilentRequestError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SilentRequestError'
  }
}
// Axios 無感知重新整理權杖，參考 https://www.dashingdog.cn/article/11 與 https://segmentfault.com/a/1190000020210980 實現
// 請求佇列
let requestList: any[] = []
// 是否正在重新整理中
let isRefreshToken = false
// 請求白名單，無須 token 的介面
const whiteList: string[] = ['/login', '/refresh-token']

// 建立axios例項
const service: AxiosInstance = axios.create({
  baseURL: base_url, // api 的 base_url
  timeout: request_timeout, // 請求超時時間
  withCredentials: false, // 禁用 Cookie 等資訊
  // 自定義引數序列化函式
  paramsSerializer: (params) => {
    return qs.stringify(params, { allowDots: true })
  }
})

// request攔截器
service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // 是否需要設定訪問租戶；該配置僅供前端請求攔截器使用，Axios 不會傳送值為 false 的請求頭
    const isVisitTenant = config.headers.get('isVisitTenant') !== false
    if (isVisitTenant) {
      config.headers.delete('isVisitTenant')
    } else {
      // 保留 false，重新整理權杖後重新發起的請求複用同一個 config，仍不設定訪問租戶
      config.headers.delete('visit-tenant-id')
    }
    // 是否需要設定 token；命中白名單的介面（如 /login）不帶 token
    let isToken = (config!.headers || {}).isToken !== false
    if (isToken && whiteList.some((v) => config.url?.includes(v))) {
      isToken = false
    }
    if (getAccessToken() && isToken) {
      config.headers.Authorization = 'Bearer ' + getAccessToken() // 讓每個請求攜帶自定義 token
    }
    // 設定租戶
    if (tenantEnable && tenantEnable === 'true') {
      const tenantId = getTenantId()
      if (tenantId) config.headers['tenant-id'] = tenantId
      // 只有登入時，才設定 visit-tenant-id 訪問租戶
      const visitTenantId = getVisitTenantId()
      if (config.headers.Authorization && visitTenantId && isVisitTenant) {
        config.headers['visit-tenant-id'] = visitTenantId
      }
    }
    const method = config.method?.toUpperCase()
    // 防止 GET 請求快取
    if (method === 'GET') {
      config.headers['Cache-Control'] = 'no-cache'
      config.headers['Pragma'] = 'no-cache'
    }
    // 自定義引數序列化函式
    else if (method === 'POST') {
      const contentType = config.headers['Content-Type'] || config.headers['content-type']
      if (contentType === 'application/x-www-form-urlencoded') {
        if (config.data && typeof config.data !== 'string') {
          config.data = qs.stringify(config.data)
        }
      }
    }
    // 是否 API 加密
    if ((config!.headers || {}).isEncrypt && !(config!.headers || {}).isEncrypted) {
      try {
        // 加密請求資料
        if (config.data) {
          config.data = ApiEncrypt.encryptRequest(config.data)
          // 設定加密標識頭
          config.headers[ApiEncrypt.getEncryptHeader()] = 'true'
        }
      } catch (error) {
        console.error('請求資料加密失敗:', error)
        throw error
      }
    }
    return config
  },
  (error: AxiosError) => {
    // Do something with request error
    console.log(error) // for debug
    return Promise.reject(error)
  }
)

// response 攔截器
service.interceptors.response.use(
  async (response: AxiosResponse<any>) => {
    let { data } = response
    const config = response.config
    const { t } = useI18n()
    // 本處理函式主動丟擲的錯誤不會進入下方的錯誤攔截器：與其一樣提示後再丟擲，被取消的請求不提示
    const withMessage = (error: Error) => {
      // 取消優先：等待（如解析錯誤 blob）期間請求已被取消時不提示，不當作普通錯誤。
      // request 封裝登記的取消改拋取消錯誤（沿用 throwIfRequestCanceled）；
      // 呼叫方自管的 signal / cancelToken 已取消時原樣丟擲、不提示
      throwIfRequestCanceled(config)
      if (config.signal?.aborted || config.cancelToken?.reason) {
        return error
      }
      if (!axios.isCancel(error)) {
        ElMessage.error(error.message || t('sys.api.errorMessage'))
      }
      return error
    }
    throwIfRequestCanceled(config)
    if (!data) {
      // 返回“[HTTP]請求沒有返回值”;
      throw withMessage(new Error())
    }

    // 檢查是否需要解密響應資料
    const encryptHeader = ApiEncrypt.getEncryptHeader()
    const isEncryptResponse =
      response.headers[encryptHeader] === 'true' ||
      response.headers[encryptHeader.toLowerCase()] === 'true'
    if (isEncryptResponse && typeof data === 'string') {
      try {
        // 解密響應資料
        data = ApiEncrypt.decryptResponse(data)
      } catch (error) {
        console.error('響應資料解密失敗:', error)
        throw withMessage(new Error('響應資料解密失敗: ' + (error as Error).message))
      }
    }

    // 未設定狀態碼則預設成功狀態
    // 二進位制資料則直接返回，例如說 Excel 匯出。按請求配置的 responseType 判斷，
    // 不依賴 XHR 物件；配置未設定時回退讀取 XHR 的 responseType
    const responseType = config.responseType || response.request?.responseType
    if (responseType === 'blob' || responseType === 'arraybuffer') {
      // 注意：如果匯出的響應為 json，說明可能失敗了，不直接返回進行下載
      if (response.data.type !== 'application/json') {
        return response.data
      }
      try {
        data = await new Response(response.data).json()
      } catch (error) {
        throw withMessage(error as Error)
      }
      throwIfRequestCanceled(config)
    }
    const code = data.code ?? result_code
    // 取得錯誤資訊
    const msg = data.msg || errorCode[code] || errorCode['default']
    if (ignoreMsgs.indexOf(msg) !== -1) {
      // 如果是忽略的錯誤碼，直接返回 msg 異常
      return Promise.reject(msg)
    } else if (code === 401) {
      // 如果未認證，並且未進行重新整理權杖，說明可能是訪問權杖過期了
      if (!isRefreshToken) {
        // 1. 如果取得不到重新整理權杖，則只能執行登出操作。不進入重新整理狀態，否則之後的 401 請求會一直排隊等待
        if (!getRefreshToken()) {
          return handleAuthorized()
        }
        isRefreshToken = true
        // 2. 進行重新整理訪問權杖
        try {
          const refreshTokenRes = await refreshToken()
          // 2.1 重新整理成功，則回放佇列的請求 + 目前請求
          setToken((await refreshTokenRes).data.data)
          config.headers!.Authorization = 'Bearer ' + getAccessToken()
          requestList.forEach((cb: any) => {
            cb()
          })
          requestList = []
          if ((config!.headers || {}).isEncrypt) {
            ;(config!.headers || {}).isEncrypted = true
          }
          return service(config)
        } catch (e) {
          // 為什麼需要 catch 異常呢？重新整理失敗時，請求因為 Promise.reject 觸發異常。
          // 2.2 重新整理失敗，只回放佇列的請求
          requestList.forEach((cb: any) => {
            cb()
          })
          // 提示是否要登出。即不回放目前請求！不然會形成遞迴
          return handleAuthorized()
        } finally {
          requestList = []
          isRefreshToken = false
        }
      } else {
        // 新增到佇列，等待重新整理取得到新的權杖
        return new Promise((resolve) => {
          requestList.push(() => {
            config.headers!.Authorization = 'Bearer ' + getAccessToken() // 讓每個請求攜帶自定義token 請根據實際情況自行修改
            // 回放時請求體已是首次傳送的密文，標記已加密，避免請求攔截器二次加密
            if ((config!.headers || {}).isEncrypt) {
              ;(config!.headers || {}).isEncrypted = true
            }
            resolve(service(config))
          })
        })
      }
    } else if (code === 500) {
      if (isSilent(config)) {
        return Promise.reject(new SilentRequestError(t('sys.api.errMsg500')))
      }
      ElMessage.error(t('sys.api.errMsg500'))
      return Promise.reject(new Error(msg))
    } else if (code === 901) {
      ElMessage.error({
        offset: 300,
        dangerouslyUseHTMLString: true,
        message:
          '<div>' +
          t('sys.api.errMsg901') +
          '</div>' +
          '<div> &nbsp; </div>' +
          '<div>參考 https://doc.iocoder.cn/ 教程</div>' +
          '<div> &nbsp; </div>' +
          '<div>5 分鐘搭建本地環境</div>'
      })
      return Promise.reject(new Error(msg))
    } else if (code !== 0 && code !== 200) {
      if (msg === '無效的重新整理權杖') {
        // hard coding：忽略這個提示，直接登出
        console.log(msg)
        return handleAuthorized()
      } else if (isSilent(config)) {
        return Promise.reject(new SilentRequestError(msg))
      } else {
        ElNotification.error({ title: msg })
      }
      return Promise.reject('error')
    } else {
      return data
    }
  },
  (error: AxiosError) => {
    // request.cancelRequest / cancelAllRequest 主動取消的請求（含重新整理權杖後的回放）不提示，原樣拒絕；呼叫方自管 signal 的取消仍按原邏輯提示
    // 請求選項 silentCancel 為 true 時，呼叫方自管 signal 的取消同樣不提示（預設 false）
    if (
      isCanceledByRequestCancellation(error) ||
      (axios.isCancel(error) && (error.config as Recordable | undefined)?.silentCancel === true)
    ) {
      return Promise.reject(error)
    }
    console.log('err' + error) // for debug
    let { message } = error
    const { t } = useI18n()
    if (message === 'Network Error') {
      message = t('sys.api.errorMessage')
    } else if (message.includes('timeout')) {
      message = t('sys.api.apiTimeoutMessage')
    } else if (message.includes('Request failed with status code')) {
      message = t('sys.api.apiRequestFailed') + message.substr(message.length - 3)
    }
    if (isSilent(error.config)) {
      // 取消仍原樣拒絕，呼叫方可按 axios.isCancel 識別
      return Promise.reject(axios.isCancel(error) ? error : new SilentRequestError(message))
    }
    ElMessage.error(message)
    return Promise.reject(error)
  }
)

const refreshToken = async () => {
  // tenant-id 只隨本次重新整理請求傳送，不寫入 axios.defaults：避免遺留到之後的裸 axios 請求和新建的 axios 例項
  // （如 createRequest 建立的通用例項會按 Axios 標準繼承全域性 defaults）
  return await axios.post(
    base_url + '/system/auth/refresh-token?refreshToken=' + getRefreshToken(),
    undefined,
    { headers: { 'tenant-id': getTenantId() } }
  )
}
// 登入類頁面（帳號登入、第三方登入回撥）：未認證時不彈出重新登入提示
const loginPagePaths = ['/login', '/social-login']

const handleAuthorized = () => {
  const { t } = useI18n()
  // 按目前路由判斷是否在登入頁，不按地址包含 login 判斷，避免 /system/login-log 等業務頁被誤判而不提示
  if (!isRelogin.show && !loginPagePaths.includes(router.currentRoute.value.path)) {
    isRelogin.show = true
    ElMessageBox.confirm(t('sys.api.timeoutMessage'), t('common.confirmTitle'), {
      showCancelButton: false,
      closeOnClickModal: false,
      showClose: false,
      closeOnPressEscape: false,
      confirmButtonText: t('login.relogin'),
      type: 'warning'
    }).then(() => {
      resetRouter() // 重設靜態路由表
      deleteUserCache() // 刪除使用者快取
      removeToken()
      isRelogin.show = false
      // 幹掉token後再走一次路由讓它過router.beforeEach的驗證
      window.location.href = window.location.href
    })
  }
  return Promise.reject(t('sys.api.timeoutMessage'))
}
export { service }
