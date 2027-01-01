/*
 * @Author: chengsl
 * @Date: 2023-02-24 09:40:13
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-03-24 14:01:08
 * @Description: 各聯動元件的引數配置 引數paramsKey的值具體封裝時再改
 */
import type { ComponentLinkage, LinkageParam, LinkageTarget } from './linkage-state'

import { useEventBus } from '@/hooks/event/useEventBus'

// 聯動事件走宿主的事件匯流排；事件名 bus_源編號_目標編號，只帶一個負載
const bus = useEventBus()

/** 聯動訊息：源元件按 paramsKey 取出的值，或按鈕、表單類元件主動傳送的當前資料 */
export type LinkageMessage = Record<string, any> | undefined

/** 元件作為聯動目標時，接收訊息的兩個方法（按需提供） */
export interface LinkageTargetHandlers {
  setOptionsData?: (e: LinkageMessage, paramsConfig: LinkageParam[]) => void
  setFormData?: (paramsConfig: LinkageParam[]) => void
}

/** 可作聯動源的元件及其傳送的引數鍵（code 對應元件 widgetCode） */
interface LinkageParamsConfigItem {
  name: string
  code: string
  paramsKey: string[]
}

const linkageParamsConfig: LinkageParamsConfigItem[] = [
  { name: '下拉框', code: 'widget-select', paramsKey: ['label', 'value'] },
  { name: '輸入框', code: 'widget-input', paramsKey: ['value'] },
  { name: '時間篩選器', code: 'widget-form-time', paramsKey: ['startTime', 'endTime'] },
  { name: '日曆', code: 'widget-calendar', paramsKey: ['date'] },
  { name: '柱圖', code: 'widget-barchart', paramsKey: ['name', 'value'] },
  { name: '柱圖-漸變色', code: 'widget-gradient-color-barchart', paramsKey: ['name', 'value'] },
  { name: '折線圖', code: 'widget-linechart', paramsKey: ['name', 'value'] },
  { name: '百分比圖', code: 'widgetPiePercentageChart', paramsKey: ['value'] },
  { name: '餅圖', code: 'widget-piechart', paramsKey: ['name', 'value'] },
  { name: '南丁格爾玫瑰圖', code: 'WidgetPieNightingaleRoseArea', paramsKey: ['name', 'value'] },
  // 按鈕傳送的鍵來自它要聯動的元件所需的引數
  { name: '按鈕', code: 'widget-button', paramsKey: [] }
]

/** 按元件編碼取聯動引數配置 */
export const getOneConfigByCode = (code: string) => {
  return linkageParamsConfig.find((item) => item.code === code)
}

/**
 * 源元件主動傳送（下拉框、輸入框、時間篩選器、日曆、按鈕）：同一份資料發給每個聯動目標
 *
 * @param linkageArr 本元件的聯動目標
 * @param currentData 傳送的資料
 */
export const sendLinkageMessage = (linkageArr: LinkageTarget[], currentData: LinkageMessage) => {
  linkageArr.forEach((item) => {
    bus.emit(`bus_${item.originId}_${item.targetId}`, currentData)
  })
}

/**
 * 源元件（圖表）被點選：按元件編碼配置的 paramsKey 從點選引數裡取值，沒配置的發 name、value
 *
 * @param linkageArr 本元件的聯動目標
 * @param widgetCode 本元件的 widgetCode
 * @param params ECharts 點選事件引數
 */
export const sendChartLinkageMessage = (
  linkageArr: LinkageTarget[],
  widgetCode: string,
  params: Record<string, any>
) => {
  linkageArr.forEach((item) => {
    let message: Record<string, any> = {}
    const widgetConfig = getOneConfigByCode(widgetCode)
    if (widgetConfig && widgetConfig.paramsKey.length) {
      // 動態載入各元件的引數來封裝
      widgetConfig.paramsKey.forEach((key) => {
        message[key] = params[key]
      })
    } else {
      message = {
        name: params.name,
        value: params.value
      }
    }
    bus.emit(`bus_${item.originId}_${item.targetId}`, message)
  })
}

/**
 * 圖表點選動作（setup.clickAction）：除聯動外，點選時可跳轉連結或在彈窗中開啟連結，只在預覽（後臺預覽、匿名分享）中執行。
 * 沒配置或為 none 時不執行，原有聯動不變
 */
export const CLICK_ACTION = { NONE: 'none', LINK: 'link', DIALOG: 'dialog' } as const

/** 點選動作的目標地址裡可代入的點選值：{name} 名稱（類目）、{value} 數值、{seriesName} 系列名 */
const CLICK_URL_PARAM_PATTERN = /\{(name|value|seriesName)\}/g

/**
 * 按配置的目標地址和點選引數生成要開啟的地址。
 * 佔位符替換為編碼後的點選值（沒有值時為空）；相對地址按當前頁面解析。
 * 只允許 http、https（含同站的相對路徑），其餘協議（javascript:、data: 等）或無法解析時返回空串，不開啟
 *
 * @param template 目標地址，如 /report/aj/share-link/xxx?region={name}
 * @param params ECharts 點選事件引數
 */
export const buildClickActionUrl = (template: unknown, params: Record<string, any>) => {
  if (typeof template !== 'string' || !template.trim()) {
    return ''
  }
  const text = template.trim().replace(CLICK_URL_PARAM_PATTERN, (_, key) => {
    const value = params[key]
    return value === null || value === undefined ? '' : encodeURIComponent(String(value))
  })
  let url: URL
  try {
    url = new URL(text, window.location.href)
  } catch {
    return ''
  }
  return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : ''
}

/**
 * 目標元件監聽發給本元件的聯動訊息（每個源只取第一條指向本元件的聯動）
 *
 * 須在元件的 setup 或 mounted 裡同步呼叫：監聽經 useEventBus 登記在元件自己的作用域上，元件解除安裝時只移除本元件的回撥
 *
 * @param setup 本元件的 setup（讀 widgetId、widgetCode）
 * @param allComponentLinkage 所有元件的聯動配置
 * @param handlers 本元件接收訊息的方法；按鈕還要用 setFormData 接收要校驗的引數
 */
export const listenLinkageMessage = (
  setup: Record<string, any>,
  allComponentLinkage: ComponentLinkage[],
  handlers: LinkageTargetHandlers
) => {
  if (!allComponentLinkage || !allComponentLinkage.length) {
    return
  }
  // 逐個源元件，找指向本元件的聯動
  allComponentLinkage.forEach((item) => {
    if (item.index === -1 || !item.linkageArr.length) {
      return
    }
    const target = item.linkageArr.find((obj) => obj.targetId === setup.widgetId)
    if (!target) {
      return
    }
    // 按鈕要拿到聯動引數，點選時校驗對應的表單是否已填
    if (setup.widgetCode === 'widget-button') {
      handlers.setFormData!(target.paramsConfig)
    }
    const eventName = `bus_${target.originId}_${target.targetId}`
    useEventBus({
      name: eventName,
      callback: (e) => {
        // 宿主的事件匯流排（mitt）逐個同步呼叫處理函式，一個目標拋錯會讓同一源的後續目標收不到訊息，所以每個目標自己兜底
        try {
          if (typeof handlers.setOptionsData === 'function') {
            handlers.setOptionsData(e, target.paramsConfig)
          }
        } catch (err) {
          console.error('聯動目標處理訊息失敗', eventName, err)
        }
      }
    })
  })
}
