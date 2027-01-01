import type { Router } from 'vue-router'
import type { SqlParamHint } from './sql-completion'
import type { AjDashboardFitMode } from '@/utils/constants'
import {
  AJ_DOCUMENT_TYPES,
  AJ_PERMISSION,
  AJ_REPORT_TYPE,
  AJ_TRANSFORM_TYPE
} from '@/utils/constants'

/**
 * AJ-Report 一期頁面用到的常量。
 *
 * 資料集型別、資料轉換型別、報表型別、分享有效期的下拉和展示走宿主字典（DICT_TYPE.REPORT_AJ_DATA_SET_TYPE 等），
 * 這裡只保留頁面分支判斷用到的取值；其餘選項不是列舉字典，保留為前端常量。
 */

/** MongoDB 資料集的查詢配置示例：只讀 find，引數寫在引號裡，整體是 ${引數} 時按引數值的型別繫結 */
export const AJ_MONGODB_QUERY_EXAMPLE = `{
  "collection": "orders",
  "filter": { "status": "\${status}" },
  "projection": { "_id": 0 },
  "sort": { "createTime": -1 },
  "limit": 100
}`
export const AJ_REDIS_QUERY_EXAMPLE = `{
  "dataType": "hash",
  "key": "report:sales:\${month}"
}` // Redis 資料集的查詢配置示例：dataType 為 string、list、hash、set、zset，按單個 key 只讀
/**
 * AjMonacoEditor 的模式（Monaco 語言 id）：JSON 按 JSON.parse 校驗，用於測試預覽的結果；
 * MongoDB、Redis 的查詢配置可能是 AJ 的寬鬆寫法（單引號、鍵不帶引號、${引數}），用 JAVASCRIPT 只做語法高亮、不校驗
 */
export const AJ_EDITOR_MODE = {
  SQL: 'sql',
  JSON: 'json',
  JAVASCRIPT: 'javascript',
  JAVA: 'java',
  TEXT: 'plaintext'
} as const
export const AJ_SCRIPT_TRANSFORM_EDITOR: Record<string, { mode: string; title: string }> = {
  [AJ_TRANSFORM_TYPE.JS]: { mode: AJ_EDITOR_MODE.JAVASCRIPT, title: 'JS 指令碼' },
  [AJ_TRANSFORM_TYPE.GROOVY]: { mode: AJ_EDITOR_MODE.JAVA, title: 'Java 指令碼' }
} // 指令碼轉換的編輯器模式、彈窗標題（Groovy 按 Java 編輯，同源）

/**
 * 引數資料型別（源字典 RULE_PARAM_TYPE，源裡只有 int；頁面允許手工輸入其他型別）
 * sql：校驗指令碼的返回值作為 SQL 片段拼入（如按引數返回 where 條件），其餘型別的引數值只作為繫結值，見後端 AjSqlTemplate；
 * 帶校驗規則的引數改為或改離 sql 需要指令碼許可權（後端校驗）
 */
export const AJ_PARAM_TYPE_OPTIONS = [
  { label: 'int', value: 'int' },
  { label: 'sql（指令碼返回 SQL 片段）', value: 'sql' }
]

/**
 * 登入使用者變數：SQL 資料集取數時由服務端寫入當前管理後臺登入使用者；
 * 請求引數、引數示例值、前置處理都不能改寫。匿名分享時編號、賬號、暱稱為空（NULL），角色為空列表；
 * 引號裡只寫一個登入使用者變數（如 '${loginUsername}'）時整個引號為 NULL，與其他文字混寫（如 '%${loginUsername}%'）時同普通引數為文字 null
 */
export const AJ_LOGIN_PARAM_HINTS: SqlParamHint[] = [
  {
    name: 'loginUserId',
    kind: 'login',
    description: '登入使用者編號',
    usage: '登入使用者編號（數字），寫 ${loginUserId}'
  },
  {
    name: 'loginUsername',
    kind: 'login',
    description: '登入使用者賬號',
    usage: "登入使用者賬號，寫 '${loginUsername}'，引號裡不要混寫其他文字；匿名分享時為 NULL"
  },
  {
    name: 'loginNickname',
    kind: 'login',
    description: '登入使用者暱稱',
    usage: "登入使用者暱稱，寫 '${loginNickname}'，引號裡不要混寫其他文字；匿名分享時為 NULL"
  },
  {
    name: 'loginRoleCodes',
    kind: 'login',
    description: '登入使用者角色標識',
    usage: '已開啟角色的標識列表，寫 in (${loginRoleCodes})；沒有角色時為 in (NULL)'
  }
]

export const AJ_HTTP_METHOD_OPTIONS = [
  { label: 'GET', value: 'GET' },
  { label: 'POST', value: 'POST' },
  { label: 'PUT', value: 'PUT' },
  { label: 'DELETE', value: 'DELETE' }
] // HTTP 資料集的請求方法（同源下拉提供 GET、POST、PUT、DELETE；後端按 HttpMethod 接受其他方法，例如匯入的定義）

/**
 * 大屏檢視器的適配方式（大屏設定「適配方式」fitMode，儲存在大屏上，後臺預覽、匿名分享都按它顯示）：
 * 1 等比居中（預設，庫裡列預設值）：寬高同比縮放，整屏完整顯示在視窗內；
 * 2 定寬滾動：按視窗寬度縮放，高度超出時上下滾動；
 * 3 定高滾動：按視窗高度縮放，寬度超出時左右滾動；
 * 4 拉伸鋪滿：寬、高分別縮放鋪滿視窗（可能拉伸）；
 * 5 寬度自適應：不縮放，元件的左邊距、寬度按視窗寬度同比伸縮，上邊距、高度和字號保持設計值，高度超出時上下滾動。
 * 查詢引數 ajDashboardFit 取 contain、width、height、fill、fluid 之一時只覆蓋本次檢視、不儲存（原有的 ajDashboardFit=fill 照舊），
 * 查詢引數沿用文字，不隨儲存值改成數字；ajDashboardFit 不併入元件取數引數，業務自己的 fit 等引數照常併入
 */
export const AJ_DASHBOARD_FIT_QUERY = 'ajDashboardFit'
export const AJ_DASHBOARD_FIT_OPTIONS: {
  code: AjDashboardFitMode
  query: string
  name: string
  tip: string
}[] = [
  { code: 1, query: 'contain', name: '等比居中', tip: '寬高同比縮放，整屏完整顯示在視窗內' },
  { code: 2, query: 'width', name: '定寬滾動', tip: '按視窗寬度縮放，高度超出時上下滾動' },
  { code: 3, query: 'height', name: '定高滾動', tip: '按視窗高度縮放，寬度超出時左右滾動' },
  { code: 4, query: 'fill', name: '拉伸鋪滿', tip: '寬、高分別鋪滿視窗，可能拉伸' },
  {
    code: 5,
    query: 'fluid',
    name: '寬度自適應',
    tip: '元件寬度隨視窗伸縮，高度和字號不變，高度超出時上下滾動'
  }
] // 適配方式的選項（大屏設定、設計器預覽下拉共用）；query 是查詢引數 ajDashboardFit 的取值
/** 是否合法的適配方式；不合法（含空值、新大屏還沒有儲存）時呼叫方按等比居中處理 */
export const isAjDashboardFitMode = (value: unknown): value is AjDashboardFitMode =>
  AJ_DASHBOARD_FIT_OPTIONS.some((option) => option.code === value)

/** 查詢引數 ajDashboardFit 的取值轉適配方式；不認識時返回 undefined */
export const parseAjDashboardFitQuery = (value: unknown): AjDashboardFitMode | undefined =>
  AJ_DASHBOARD_FIT_OPTIONS.find((option) => option.query === value)?.code

/** 適配方式轉查詢引數 ajDashboardFit 的取值；不合法時返回 undefined */
export const toAjDashboardFitQuery = (mode: unknown): string | undefined =>
  AJ_DASHBOARD_FIT_OPTIONS.find((option) => option.code === mode)?.query

export const AJ_EXCEL_PAGE_SIZES = [50, 20, 100, 200, 500] // Excel 檢視設定：展示分頁的每頁行數選項，第一個為預設（上游跟進 AF.23）

/** Excel 檢視設定：匯出、列印的 A4 紙張方向 */
export const AJ_EXCEL_PAGE_ORIENTATION = {
  PORTRAIT: 'portrait',
  LANDSCAPE: 'landscape'
} as const

/**
 * 分享訪問令牌的續期延遲（毫秒）：按實際剩餘時間提前續期，剩餘再短也在到期前發出。
 * 提前量為剩餘時間的 20%，限制在 1 ~ 60 秒；且至少等剩餘時間的一半，避免臨近到期時連續請求
 *
 * @param remainMs 令牌剩餘毫秒數；不大於 0 時立即續期（服務端會判斷是否已失效）
 */
export const getShareTokenRefreshDelay = (remainMs: number) => {
  if (!(remainMs > 0)) {
    return 0
  }
  const lead = Math.min(60 * 1000, Math.max(1000, Math.floor(remainMs * 0.2)))
  return Math.max(remainMs - lead, Math.floor(remainMs / 2))
}

export const AJ_SHARE_TOKEN_MAX_RETRY = 3 // 續期遇到臨時錯誤時最多重試的次數

/**
 * 續期遇到臨時錯誤時的重試延遲（毫秒）：令牌到期前重試，間隔取剩餘時間的一半、最多 15 秒
 *
 * @param remainMs 令牌剩餘毫秒數
 * @return 令牌已到期時返回 -1，表示不再重試
 */
export const getShareTokenRetryDelay = (remainMs: number) => {
  if (!(remainMs > 0)) {
    return -1
  }
  return Math.min(15 * 1000, Math.floor(remainMs / 2))
}

/**
 * 分享連結轉當前站點的完整地址：後端只存應用內路徑 /report/aj/share-link/{編碼}，
 * 按當前 Vue Router 的部署路徑（VITE_BASE_PATH）解析，換域名、子路徑部署後複製出的地址隨之變化
 */
export const resolveShareUrl = (router: Router, url: string | undefined) => {
  return url ? window.location.origin + router.resolve(url).href : ''
}

/** 按報表型別取檢視、設計、分享的許可權碼（Excel、Word、PDF 歸文件域，大屏歸大屏域，列印模板歸列印域） */
export const getReportPermission = (
  reportType: string | undefined,
  action: 'query' | 'design' | 'share'
): string => {
  if (reportType && AJ_DOCUMENT_TYPES.includes(reportType)) {
    return AJ_PERMISSION.DOCUMENT[action]
  }
  if (reportType === AJ_REPORT_TYPE.PRINT) {
    return AJ_PERMISSION.PRINT[action]
  }
  return AJ_PERMISSION.DASHBOARD[action]
}

/**
 * 預覽、設計頁面的路由路徑（路由由宿主靜態路由提供）。
 * 列印模板的預覽、設計器路由用 id 作查詢引數（不是 reportCode），見 print/index.vue 的 handleOpenPage
 */
export const getReportPagePath = (reportType: string | undefined, page: 'viewer' | 'designer') => {
  if (reportType === AJ_REPORT_TYPE.PRINT) {
    return `/report/aj/print/${page}`
  }
  // 資料包表（Excel、Word、PDF）的頁面都在 /report/aj/document 下，按型別分子路徑
  if (reportType && AJ_DOCUMENT_TYPES.includes(reportType)) {
    return `/report/aj/document/${reportType}/${page}`
  }
  return `/report/aj/dashboard/${page}`
}

export const AJ_VALIDATION_RULE_TEMPLATE = `function verification(data){\n\t//自定義指令碼內容\n\t//可返回true/false單純校驗鍵入的data正確性\n\t//可返回文字，實時替換,比如當前時間等\n\t//return "2099-01-01 00:00:00";\n\treturn true;\n}` // JS 引數校驗規則的初始模板（同源）

export const AJ_JS_TRANSFORM_TEMPLATE = `function dataTransform(data){\n\t//自定義指令碼內容\n\treturn data;\n}` // JS 資料轉換指令碼的初始模板（同源）

export const AJ_GROOVY_TRANSFORM_TEMPLATE = `package com;

import com.alibaba.fastjson2.JSONObject;
import cn.iocoder.yudao.module.report.framework.ajreport.core.script.AjGroovyHandler;

import java.util.List;

public class DemoGroovyHandler implements AjGroovyHandler {

    @Override
    public List<JSONObject> transform(List<JSONObject> data) {

        return data;
    }
}` // Groovy（java 指令碼）資料轉換指令碼的初始模板：實現後端的 AjGroovyHandler，資料行為 Fastjson2 的 JSONObject，其餘同源

/** 表格是否開啟分頁 */
export const isAjPageEnabled = (value: unknown): boolean =>
  value === true || value === 1 || value === 'true' || value === '1'
