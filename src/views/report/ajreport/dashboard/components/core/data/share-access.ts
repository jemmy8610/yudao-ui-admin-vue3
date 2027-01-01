/**
 * 大屏檢視器（後臺預覽、匿名分享共用）的取詳情與元件取數：
 * 有分享令牌時走匿名介面（請求頭 Aj-Share-Token，不帶登入令牌和租戶頭，遇 401 不跳登入頁），否則走管理端介面。
 * 返回值、失敗時丟擲的錯誤與宿主介面相同；管理端元件取數例外：以請求選項 silent 呼叫，交給呼叫方提示的錯誤
 * （SilentRequestError）由這裡合併提示後原樣丟擲。
 */
import type { AjDashboardGetDataReqVO } from '@/api/report/ajreport/dashboard'

import { ElNotification } from 'element-plus'

import { SilentRequestError } from '@/config/axios/service'
import { getAccessToken, getTenantId, getVisitTenantId } from '@/utils/auth'
import {
  getDashboardData as getDashboardDataApi,
  getDashboardDataPage as getDashboardDataPageApi,
  getDashboardDesign
} from '@/api/report/ajreport/dashboard'
import {
  getShareDashboard,
  getShareDashboardData,
  getShareDashboardDataPage
} from '@/api/report/ajreport/share/access'
import { AJ_SHARE_LINK_INVALID_CODE } from '@/utils/constants'

/** 匿名分享請求被服務端拒絕（令牌失效、分享撤銷或過期）時的回撥，引數為原請求錯誤 */
export type ShareAccessRejectedHandler = (error: unknown) => void

let shareAccessToken = '' // 當前的分享訪問令牌，為空時走管理端介面
let shareAccessRejectedHandler: ShareAccessRejectedHandler | null = null // 分享被服務端拒絕時的回撥，由分享頁註冊

/** 設定分享訪問令牌：之後的詳情、取數改走匿名介面 */
export function setShareAccessToken(token?: string | null) {
  shareAccessToken = token || ''
}

/** 清除分享訪問令牌，恢復走管理端介面 */
export function clearShareAccessToken() {
  shareAccessToken = ''
}

/** 註冊分享失效的回撥：令牌失效、分享撤銷或過期時立即通知分享頁，不等下一次續期；傳 null 取消 */
export function setShareAccessRejectedHandler(handler: ShareAccessRejectedHandler | null) {
  shareAccessRejectedHandler = typeof handler === 'function' ? handler : null
}

/**
 * 呼叫匿名介面：被服務端拒絕（令牌失效、分享撤銷或過期）時通知分享頁，再原樣丟擲
 *
 * 只在拒絕的是當前令牌時通知：續期前發出、續期後才返回的舊請求不再觸發
 */
const callShare = async <T>(token: string, fn: () => Promise<T>): Promise<T> => {
  try {
    return await fn()
  } catch (error) {
    const code = String((error as { code?: unknown } | null)?.code)
    if (
      (code === AJ_SHARE_LINK_INVALID_CODE || code === '401') &&
      token === shareAccessToken &&
      shareAccessRejectedHandler
    ) {
      try {
        shareAccessRejectedHandler(error)
      } catch (handlerError) {
        console.error('分享失效處理失敗', handlerError)
      }
    }
    throw error
  }
}

/**
 * 當前取數的訪問身份：匿名分享為分享令牌，管理端為登入令牌、租戶、訪問租戶（與宿主請求頭的來源相同）。
 * 只有身份相同的取數才能共用同一個在途請求（見 widgetData.ts），不跨匿名與登入、跨租戶或續期前後的令牌共享結果
 */
export function getDataAccessScope() {
  if (shareAccessToken) {
    return ['share', shareAccessToken]
  }
  return ['admin', getAccessToken() || '', getTenantId() || '', getVisitTenantId() || '']
}

/** 獲得大屏設計 */
export function getDashboard(reportCode: string) {
  const token = shareAccessToken
  if (token) {
    return callShare(token, () => getShareDashboard(token))
  }
  return getDashboardDesign(reportCode)
}

/** 管理端取數的請求體帶上當前大屏的編碼；匿名分享分支不呼叫 */
const withReportCode = (data: AjDashboardGetDataReqVO, reportCode?: string) =>
  reportCode ? { ...data, reportCode } : data

const DATA_ERROR_MERGE_MS = 3000 // 取數失敗提示的合併時長（毫秒）：同一大屏、同樣的錯誤只提示一次
const dataErrorShownAt = new Map<string, number>() // key 為「大屏編碼 + 錯誤文字」，value 為提示時間

/**
 * 提示管理端取數失敗：多個元件同時取數失敗時（各自發請求），同一大屏、同樣的錯誤只保留第一次提示，不同錯誤分別提示。
 * 只處理宿主交給呼叫方提示的 SilentRequestError；901、解密失敗等宿主已提示的錯誤，以及 401 登出、請求取消，不在這裡提示
 */
const notifyDataError = (reportCode: string | undefined, error: unknown) => {
  if (!(error instanceof SilentRequestError) || !error.message) {
    return
  }
  const now = Date.now()
  dataErrorShownAt.forEach((time, key) => {
    if (now - time >= DATA_ERROR_MERGE_MS) {
      dataErrorShownAt.delete(key)
    }
  })
  const key = (reportCode || '') + '\n' + error.message
  if (dataErrorShownAt.has(key)) {
    return
  }
  dataErrorShownAt.set(key, now)
  // 與宿主請求封裝的業務錯誤提示一致
  ElNotification.error({ title: error.message })
}

/**
 * 獲得元件資料
 *
 * 管理端取數失敗不由宿主逐個提示，按大屏合併後提示（見 notifyDataError），再原樣丟擲；匿名分享不變
 * @param reportCode 當前大屏的編碼：管理端取數的請求體必須帶它（後端按它校驗大屏的檢視許可權和可見範圍，不帶會被拒絕），
 *                   也用於合併提示；匿名分享取數由令牌決定大屏，不帶
 */
export function getDashboardData(data: AjDashboardGetDataReqVO, reportCode?: string) {
  const token = shareAccessToken
  if (token) {
    return callShare(token, () => getShareDashboardData(token, data))
  }
  return getDashboardDataApi(withReportCode(data, reportCode), true).catch((error) => {
    notifyDataError(reportCode, error)
    throw error
  })
}

/**
 * 獲得表格的一頁資料：contextData 帶 pageNo、pageSize，返回當前頁的行和全部行數；失敗的提示同 getDashboardData
 * @param reportCode 當前大屏的編碼，含義同 getDashboardData
 */
export function getDashboardDataPage(data: AjDashboardGetDataReqVO, reportCode?: string) {
  const token = shareAccessToken
  if (token) {
    return callShare(token, () => getShareDashboardDataPage(token, data))
  }
  return getDashboardDataPageApi(withReportCode(data, reportCode), true).catch((error) => {
    notifyDataError(reportCode, error)
    throw error
  })
}
