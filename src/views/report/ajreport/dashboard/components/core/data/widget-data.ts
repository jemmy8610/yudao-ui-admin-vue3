/**
 * 大屏元件的取數與配置展平：匯出元件取數 queryEchartsData、表格分頁取數 queryEchartsDataPage（均含 URL 引數併入）和 objToOne。
 * 圖表資料整形在 charts/chartData.ts，styleObj、allComponentLinkage 由 widgets/useWidget.ts 提供。
 */
import type { LocationQuery } from 'vue-router'
import type {
  AjDashboardGetDataReqVO,
  AjDashboardDataPageRespVO,
  AjDashboardDataRespVO
} from '@/api/report/ajreport/dashboard'

import { omit } from 'lodash-es'

import { cloneDeep } from '@/utils'
import { AJ_DASHBOARD_FIT_QUERY } from '@/views/report/ajreport/utils'
import {
  getDashboardData,
  getDashboardDataPage,
  getDataAccessScope
} from '@/views/report/ajreport/dashboard/components/core/data/share-access'
import { analysisChartsData } from '@/views/report/ajreport/dashboard/components/core/charts/chart-data'
import {
  applyFieldMapping,
  renameChartData,
  resolveFieldRename
} from '@/views/report/ajreport/dashboard/components/core/data/field-mapping'

/** 圖表資料整形後的結果：結構由 chartType 決定，各元件按自己的型別讀取 */
export type ChartData = ReturnType<typeof analysisChartsData>

/** 把按分組巢狀的配置展平成一層（陣列當作值，不展開） */
export const objToOne = (obj: Record<string, any> | null | undefined): Record<string, any> => {
  const tmpData: Record<string, any> = {}
  for (const index in obj) {
    if (typeof obj[index] == 'object' && !Array.isArray(obj[index])) {
      Object.assign(tmpData, objToOne(obj[index])) // 這裡使用物件合併
    } else {
      tmpData[index] = obj[index]
    }
  }
  return tmpData
}

/** 判斷物件是否包含點 */
const isIncludePoints = (query: LocationQuery) => {
  return Object.keys(query).some((item) => item.indexOf('.') > -1)
}

/**
 * 將url引數解析到圖表引數中
 * 1. tenantCode=aaa
 * 2. [setCode].tenantCode=aaa
 * 判斷是否有點(.)
 *  a. 沒有 -> 把所有的引數全部給插入contextData（檢視器的縮放引數 ajDashboardFit 除外，它不是取數引數）
 *  b. 有 ->   點字首的值去匹配相同的值再把對應的值插入contextData
 *
 * URL 引數只作初始值：linkedKeys 裡的引數（已被聯動寫過，見 useWidget）併入 URL 引數後再換回取數引數裡的值，以聯動為準
 *
 * @param query 當前頁面路由的 query
 * @param linkedKeys 已被聯動寫過的引數名
 */
const toEchartsDataQueryParams = (
  params: AjDashboardGetDataReqVO,
  query: LocationQuery,
  linkedKeys?: ReadonlySet<string>
) => {
  const queryParams = cloneDeep(params)
  if (!isIncludePoints(query)) {
    queryParams.contextData = { ...queryParams.contextData, ...omit(query, AJ_DASHBOARD_FIT_QUERY) }
  } else {
    Object.keys(query).forEach((item) => {
      if (item.indexOf('.') > -1) {
        const obj: Record<string, unknown> = {}
        const key1 = item.split('.')[0]
        const key2 = item.split('.')[1]
        obj[key2] = query[item]
        if (queryParams.setCode == key1) {
          queryParams.contextData = { ...queryParams.contextData, ...obj }
        }
      }
    })
  }
  linkedKeys?.forEach((key) => {
    if (params.contextData && key in params.contextData) {
      queryParams.contextData![key] = params.contextData[key]
    }
  })
  return queryParams
}

// 進行中的取數：鍵為訪問身份、大屏編碼和完整的取數引數（資料集、引數、欄位用途、圖表型別等，即發給服務端的請求體）。
// 請求結束（成功或失敗）即移除，只合並同時發出的相同請求，不快取結果：之後的重新整理、聯動、失敗重試都會重新取數
const pendingDataRequests = new Map<string, Promise<AjDashboardDataRespVO>>()

/** 取數：同一訪問身份下，相同大屏、相同請求體的取數在進行中時共用這一次請求 */
const getSharedDashboardData = (queryParams: AjDashboardGetDataReqVO, reportCode?: string) => {
  // contextData 是按引數名取值的參數列，鍵的先後不影響服務端：鍵按名稱排序後再比較，值（含陣列的順序）原樣。
  // 欄位用途 chartProperties 等其餘部分按原順序比較：欄位順序決定系列順序
  const contextData = queryParams.contextData
  const sortedContextData =
    contextData &&
    Object.keys(contextData)
      .sort()
      .reduce<Record<string, any>>((result, name) => {
        result[name] = contextData[name]
        return result
      }, {})
  const key = JSON.stringify([
    getDataAccessScope(),
    reportCode || '',
    { ...queryParams, contextData: sortedContextData }
  ])
  let pending = pendingDataRequests.get(key)
  if (!pending) {
    pending = getDashboardData(queryParams, reportCode).finally(() => {
      pendingDataRequests.delete(key)
    })
    pendingDataRequests.set(key, pending)
  }
  return pending
}

/**
 * 查詢echarts 資料
 *
 * 取數失敗時不 resolve：管理端按大屏合併提示（shareAccess.ts），匿名分享由分享頁處理，元件保留上一次的資料。
 * 同時發出的相同請求只發一次（見 getSharedDashboardData），每個元件拿到各自的資料副本再按自己的配置整形
 * @param query 當前頁面路由的 query，按 toEchartsDataQueryParams 併入取數引數
 * @param linkedKeys 已被聯動寫過的引數名：這些引數不被 URL 裡的同名引數覆蓋
 * @param reportCode 當前這張大屏的編碼：登入態取數請求體必須帶（匿名分享不帶），也用於合併提示；
 *                   不傳時退回路由 query 裡的 reportCode
 */
export const queryEchartsData = (
  params: AjDashboardGetDataReqVO,
  query: LocationQuery,
  linkedKeys?: ReadonlySet<string>,
  reportCode?: string
) => {
  // 元件級欄位對映只在前端生效（見 data/fieldMapping.ts）：不發給服務端，也不參與合併在途請求，
  // 同一資料集、同樣引數的兩個元件各自改名時仍只取一次數
  const { fieldMapping, ...requestParams } = params
  const queryParams = toEchartsDataQueryParams(requestParams, query, linkedKeys)
  return new Promise<ChartData>(async (resolve) => {
    let data: AjDashboardDataRespVO
    try {
      data = await getSharedDashboardData(
        queryParams,
        reportCode || (query.reportCode as string | undefined)
      )
    } catch {
      return
    }
    // 共用的結果複製一份：表格等元件直接使用行資料，不能讓一個元件的修改影響其他元件
    // 先按原欄位名整形（順序與沒有對映時相同），再只把顯示的名字換成顯示名
    const rows = cloneDeep(data || [])
    const rename = resolveFieldRename(rows, params.chartProperties, fieldMapping)
    const analysisData = analysisChartsData(requestParams, rows)
    resolve(renameChartData(params.chartType, analysisData, rename))
  })
}

/**
 * 表格分頁取數：URL 引數同 queryEchartsData 併入，之後再寫入頁碼、每頁行數（URL 裡的同名引數不覆蓋分頁）。
 * 行資料不整形、不合併在途請求。失敗時原樣 reject（管理端已按 shareAccess.ts 提示），
 * 由表格保留已顯示的頁並顯示失敗原因：匿名分享沒有統一提示，業務錯誤不能在這裡吞掉
 */
export const queryEchartsDataPage = async (
  params: AjDashboardGetDataReqVO,
  query: LocationQuery,
  pageNo: number,
  pageSize: number,
  linkedKeys?: ReadonlySet<string>,
  reportCode?: string // 同 queryEchartsData
): Promise<AjDashboardDataPageRespVO> => {
  const { fieldMapping, ...requestParams } = params // 欄位對映不發給服務端，見 queryEchartsData
  const queryParams = toEchartsDataQueryParams(requestParams, query, linkedKeys)
  queryParams.contextData = { ...queryParams.contextData, pageNo, pageSize }
  const data = await getDashboardDataPage(
    queryParams,
    reportCode || (query.reportCode as string | undefined)
  )
  const list = Array.isArray(data?.list) ? data.list : []
  return {
    list: applyFieldMapping(list, params.chartProperties, fieldMapping).rows,
    total: Number(data?.total) || 0
  }
}
