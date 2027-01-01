import { watch } from 'vue'

import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'
import { toRowArray } from '@/views/report/ajreport/dashboard/components/core/charts/flow-chart-data'

/**
 * 桑基圖、矩形樹圖、樹圖、輪播圖片共用的取數：靜態、動態資料都整理成行陣列（見 toRowArray）交給 render。
 *
 * - 聯動收到的引數只儲存在元件執行時（同文字、圖片元件），不寫回 props：一次聯動只取一次數，不因改寫 props 再觸發監聽；
 * - 沒有選資料集（dynamicData 為空串、空物件）時不取數，按沒有資料顯示；
 * - 只在資料配置（data）變化時重新取數，樣式配置變化由元件自己重新整理 options。
 */
export const useFlowChartData = (
  props: { value?: Record<string, any>; ispreview: boolean },
  render: (rows: unknown[]) => void
) => {
  const {
    styleObj,
    optionsData,
    registerLinkageTarget,
    stopRefresh,
    startRefresh,
    queryEchartsData
  } = useWidget(props, { setOptionsData })

  const isStaticData = () => optionsData.value.dataType == 'staticData'

  // 聯動收到的取數引數：鍵為 contextData 的引數名
  const linkageContextData: Record<string, any> = {}

  /** 取數引數：配置的 dynamicData，contextData 疊加聯動收到的值（只覆蓋已有的鍵）；沒有資料集時為 undefined */
  const getDynamicData = () => {
    const dynamicData = optionsData.value.dynamicData
    if (!dynamicData?.setCode) {
      return undefined
    }
    const contextData = { ...dynamicData.contextData }
    Object.keys(linkageContextData).forEach((key) => {
      if (key in contextData) {
        contextData[key] = linkageContextData[key]
      }
    })
    return { ...dynamicData, contextData }
  }

  /** 取一次動態資料 */
  const fetchData = (params: NonNullable<ReturnType<typeof getDynamicData>>) => {
    queryEchartsData(params).then((res) => render(toRowArray(res)))
  }

  /** 取數並渲染；也是聯動目標收到訊息時的處理 */
  function setOptionsData(e?, paramsConfig?) {
    stopRefresh() // 先停掉上一次的定時任務，避免重複重新整理
    if (e && paramsConfig) {
      paramsConfig.forEach((conf) => {
        if (conf.targetKey) {
          linkageContextData[conf.targetKey] = e[conf.originKey]
        }
      })
    }
    if (isStaticData()) {
      render(toRowArray(optionsData.value.staticData))
      return
    }
    const params = getDynamicData()
    if (!params) {
      render([])
      return
    }
    fetchData(params)
    // 預覽時按重新整理時間定時取數（設計器裡只取一次），同 useWidget.loadDynamicData
    if (props.ispreview) {
      startRefresh(() => fetchData(params), optionsData.value.refreshTime)
    }
  }

  watch(
    () => props.value!.data,
    () => setOptionsData(),
    { deep: true }
  )

  return { styleObj, registerLinkageTarget, setOptionsData }
}
