import type { PropType, Ref } from 'vue'
import type { ECharts } from 'echarts'
import type { AjDashboardGetDataReqVO } from '@/api/report/ajreport/dashboard'
import type { ComponentLinkage, LinkageParam } from '../linkage/linkage-state'
import type { LinkageMessage, LinkageTargetHandlers } from '../linkage/linkage-logic'

import { computed, inject, onBeforeUnmount, watch } from 'vue'
import { useRoute } from 'vue-router'

import { openWindow } from '@/utils/window'

import { linkageState } from '../linkage/linkage-state'
import {
  objToOne,
  queryEchartsData as queryData,
  queryEchartsDataPage as queryDataPage
} from '../data/widget-data'
import { DASHBOARD_REPORT_CODE_KEY } from '../data/report-code-context'
import {
  buildClickActionUrl,
  CLICK_ACTION,
  listenLinkageMessage,
  sendChartLinkageMessage,
  sendLinkageMessage
} from '../linkage/linkage-logic'

/**
 * 大屏渲染元件的公共骨架（取數和 objToOne 來自 data/widgetData.ts）。
 *
 * 提供：拆開的 value（optionsSetup、optionsData、optionsStyle）、外層容器樣式、全部聯動配置、取數、
 * 動態資料的定時重新整理（解除安裝時清理），以及聯動源（含圖表點選及點選動作）、聯動目標的註冊。
 *
 * 聯動的傳送、監聽在 linkage/linkageLogic.ts，這裡按呼叫時的 props 和聯動配置顯式傳參。
 */

/** 兩個殼（designer/modules/widget-shell.vue、viewer/modules/widget-view.vue）傳給每個渲染元件的三個屬性 */
export const widgetProps = {
  value: Object as PropType<Record<string, any>>,
  ispreview: Boolean,
  // 當前元件，在工作區變數widgetInWorkbench中的索引
  widgetIndex: {
    type: Number,
    default: 0
  }
}

/** 大屏元件公共邏輯：樣式、聯動、取數與定時重新整理 */
export const useWidget = (
  // 文字、表格等只作聯動目標的元件沒有 widgetIndex 屬性（只有聯動源用到它），按可選接收
  props: { value?: Record<string, any>; ispreview: boolean; widgetIndex?: number },
  handlers: LinkageTargetHandlers = {}
) => {
  const route = useRoute()
  // 當前大屏的編碼：設計器、檢視器提供（檢視器的編碼可能來自 props 而不是路由）；沒有提供時退回路由 query
  const getInjectedReportCode = inject(DASHBOARD_REPORT_CODE_KEY, undefined)
  const currentReportCode = () =>
    getInjectedReportCode?.() || (route.query.reportCode as string | undefined)

  const optionsSetup = computed(() => props.value!.setup || {}) // 配置
  const optionsData = computed(() => props.value!.data || {}) // 資料
  const optionsStyle = computed(() => props.value!.position || {}) // 座標
  /** 外層容器樣式；圖表族共用，背景等欄位不同的元件各自定義 */
  const styleObj = computed(() => ({
    position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
    width: optionsStyle.value.width + 'px',
    height: optionsStyle.value.height + 'px',
    left: optionsStyle.value.left + 'px',
    top: optionsStyle.value.top + 'px',
    background: optionsSetup.value.background
  }))
  /** 所有元件的聯動配置 */
  const allComponentLinkage = computed<ComponentLinkage[]>(() => linkageState.allComponentLinkage)

  /** 本元件儲存了聯動配置（setup.componentLinkage）才作聯動源 */
  const hasLinkageConfig = () =>
    !!(optionsSetup.value.componentLinkage && optionsSetup.value.componentLinkage.length)
  /** 本元件的聯動目標：傳送時按元件下標現取 */
  const getLinkageTargets = () => allComponentLinkage.value[props.widgetIndex!].linkageArr

  // 本元件是否正在傳送聯動訊息。事件匯流排同步呼叫，互為聯動的元件（A↔B）會在傳送過程中把級聯訊息傳回來：
  // 如 A 選中後發給 B，B 清空已選值再發空值給 A。傳送期間忽略傳回自己的訊息，保留髮起方的選擇
  let sendingLinkage = false

  /** 聯動-源元件：向配置的目標元件傳送 currentData */
  const emitLinkage = (currentData: LinkageMessage) => {
    if (!hasLinkageConfig()) {
      return
    }
    sendingLinkage = true
    try {
      sendLinkageMessage(getLinkageTargets(), currentData)
    } finally {
      sendingLinkage = false
    }
  }

  /** 本元件配置了點選動作（跳轉連結、彈窗）；只在預覽（後臺預覽、匿名分享）中執行，設計器裡點選不跳轉 */
  const hasClickAction = () =>
    props.ispreview &&
    (optionsSetup.value.clickAction === CLICK_ACTION.LINK ||
      optionsSetup.value.clickAction === CLICK_ACTION.DIALOG)

  /** 點選動作「彈窗」要開啟的地址；為空時彈窗關閉。由元件模板裡的 ClickActionDialog 顯示 */
  const clickDialogUrl = ref('')

  /**
   * 執行點選動作：按 setup.clickUrl 代入點選值生成地址（見 buildClickActionUrl），地址無效時不執行。
   * 跳轉按 setup.clickJumpMode 在本視窗或新視窗開啟（同超連結元件的跳轉方式），彈窗在本頁彈窗裡開啟
   */
  const runClickAction = (params: Record<string, any>) => {
    const setup = optionsSetup.value
    const url = buildClickActionUrl(setup.clickUrl, params)
    if (!url) {
      console.warn('點選動作的目標地址無效，只支援 http、https 或本站路徑', setup.clickUrl)
      return
    }
    if (setup.clickAction === CLICK_ACTION.DIALOG) {
      clickDialogUrl.value = url
    } else if (setup.clickJumpMode === 'self') {
      window.location.assign(url)
    } else {
      openWindow(url)
    }
  }

  /**
   * 聯動-源元件（圖表）：宿主 Echart 的例項就緒後繫結點選，點選時向配置的目標傳送聯動，再執行配置的點選動作。
   * 例項非同步建立、詞雲等還會重建例項（舊例項由 Echart 銷燬），所以每個新例項繫結一次；解除安裝後為 null。
   * 須在 onMounted 裡呼叫，監聽隨元件解除安裝停止
   */
  const registerChartLinkage = (chartRef: Ref<{ chart?: ECharts | null } | null | undefined>) => {
    if (!hasLinkageConfig() && !hasClickAction()) {
      return
    }
    watch(
      () => chartRef.value && chartRef.value.chart,
      (chart) =>
        chart &&
        chart.on('click', (params) => {
          if (hasLinkageConfig()) {
            sendChartLinkageMessage(getLinkageTargets(), props.value!.widgetCode, params)
          }
          if (hasClickAction()) {
            runClickAction(params as Record<string, any>)
          }
        }),
      { immediate: true }
    )
  }

  // 聯動已寫過的取數引數名。URL 引數只作初始值：某個引數一旦被聯動寫過（含清空），之後取數不再用 URL 裡的同名引數覆蓋它，
  // 否則 URL 帶了同名引數時聯動永遠不生效（如 ?q=99 時選下拉框後文字仍按 99 取數）
  const linkedKeys = new Set<string>()

  /** 記下這條聯動訊息寫入的引數：只記取數引數 contextData 裡已有的鍵（各元件都只覆蓋已有的鍵） */
  const markLinkedKeys = (e: LinkageMessage, paramsConfig: LinkageParam[]) => {
    const contextData = optionsData.value.dynamicData?.contextData
    if (!e || !contextData || !paramsConfig) {
      return
    }
    paramsConfig.forEach((conf) => {
      if (conf.targetKey && conf.targetKey in contextData) {
        linkedKeys.add(conf.targetKey)
      }
    })
  }

  /** 聯動-目標元件：須在 setup 或 onMounted 裡同步呼叫，監聽隨元件解除安裝移除 */
  const registerLinkageTarget = () => {
    const { setOptionsData } = handlers
    listenLinkageMessage(props.value!.setup, allComponentLinkage.value, {
      ...handlers,
      // 本元件傳送過程中同步傳回的級聯訊息不處理（見 sendingLinkage）
      setOptionsData:
        setOptionsData &&
        ((e, paramsConfig) => {
          if (sendingLinkage) {
            return
          }
          markLinkedKeys(e, paramsConfig)
          setOptionsData(e, paramsConfig)
        })
    })
  }

  /** 元件取數：併入當前頁面的 URL 引數（聯動寫過的引數以聯動為準），失敗時不返回（保留上一次的資料） */
  const queryEchartsData = (params: AjDashboardGetDataReqVO) =>
    queryData(params, route.query, linkedKeys, currentReportCode())
  /** 表格分頁取數：同上併入 URL 引數，再寫入頁碼、每頁行數；返回當前頁的行和全部行數，失敗時 reject */
  const queryEchartsDataPage = (
    params: AjDashboardGetDataReqVO,
    pageNo: number,
    pageSize: number
  ) => queryDataPage(params, route.query, pageNo, pageSize, linkedKeys, currentReportCode())

  // 動態資料的定時重新整理；同一時刻只保留一個，解除安裝時清理。
  // 重新整理間隔不是正數（0、負數、未配置）時只停掉舊的、不再定時：setInterval 按 0 處理會連續取數
  let refreshTimer: ReturnType<typeof setInterval> | undefined
  const stopRefresh = () => {
    if (refreshTimer) {
      clearInterval(refreshTimer)
      refreshTimer = undefined
    }
  }
  const startRefresh = (fn: () => void, refreshTime: number) => {
    stopRefresh()
    if (!(refreshTime > 0)) {
      return
    }
    refreshTimer = setInterval(fn, refreshTime)
  }
  onBeforeUnmount(stopRefresh)

  /**
   * 聯動目標收到訊息：按引數對映把源元件的值寫進取數引數 contextData（只寫已有的鍵），返回 dynamicData。
   * 滾動文字、表格、日曆、監控影片共用；文字、下拉框、按鈕在元件內各自儲存聯動引數，不回寫 props
   */
  const mapLinkageParams = (e: LinkageMessage, paramsConfig: LinkageParam[]) => {
    const data = optionsData.value
    data.dynamicData = data.dynamicData || {} // 相容 dynamicData 為空
    const dynamicData = data.dynamicData
    if (e && data.dataType !== 'staticData' && Object.keys(dynamicData.contextData || {}).length) {
      const keyArr = Object.keys(dynamicData.contextData)
      paramsConfig.forEach((conf) => {
        if (keyArr.includes(conf.targetKey)) {
          dynamicData.contextData[conf.targetKey] = e[conf.originKey]
        }
      })
    }
    return dynamicData
  }

  /** 動態資料：立即取一次；預覽時再按 refreshTime 定時重新整理（設計器裡只取一次） */
  // onData 收到的是 data/widgetData.ts 的 ChartData，結構由 chartType 決定、各元件按自己的型別讀取，所以引數放寬為 any
  const loadDynamicData = (
    params: AjDashboardGetDataReqVO | undefined,
    refreshTime: number,
    onData: (res: any) => void
  ) => {
    if (!params) {
      return
    }
    const fetchData = () => queryEchartsData(params).then(onData)
    fetchData()
    if (props.ispreview) {
      startRefresh(fetchData, refreshTime)
    }
  }

  return {
    optionsSetup,
    optionsData,
    optionsStyle,
    styleObj,
    allComponentLinkage,
    emitLinkage,
    registerChartLinkage,
    clickDialogUrl,
    registerLinkageTarget,
    queryEchartsData,
    queryEchartsDataPage,
    objToOne,
    startRefresh,
    stopRefresh,
    mapLinkageParams,
    loadDynamicData
  }
}
