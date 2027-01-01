/**
 * 大屏元件聯動的執行時狀態：只是記憶體裡的 Vue reactive，不持久化。
 * 聯動配置隨各元件的 setup.componentLinkage 儲存在大屏資料裡；檢視器載入大屏時逐個元件登記到這裡，設計器、檢視器解除安裝時清空。
 */

/** 聯動引數對映：源元件的 originKey -> 目標元件取數引數的 targetKey（元件 setup.componentLinkage 裡儲存的結構） */
export interface LinkageParam {
  originKey: string
  targetKey: string
}

/** 元件 setup.componentLinkage 裡儲存的一條聯動：widgetValue 形如「目標 widgetId-$-目標名稱-$-目標下標」 */
export interface SavedLinkage {
  widgetValue: string
  paramsConfig: LinkageParam[]
}

/** 一條聯動關係 */
export interface LinkageTarget {
  originId: string
  targetId: string
  targetName: string
  paramsConfig: LinkageParam[]
}

/** 一個源元件的全部聯動（按元件在大屏中的下標存放） */
export interface ComponentLinkage {
  index: number
  widgetId: string
  linkageArr: LinkageTarget[]
}

export const linkageState = reactive({
  allComponentLinkage: [] as ComponentLinkage[] // 所有元件之間的聯動配置
})

/** 登記一個源元件的聯動配置 */
export const setComponentLinkage = (params: {
  index?: number
  widgetId?: string
  linkageArr: SavedLinkage[]
}) => {
  const { index = -1, widgetId = '' } = params
  let linkageArr: LinkageTarget[]
  try {
    linkageArr = params.linkageArr.map((item) => {
      const arr = item.widgetValue.split('-$-')
      return {
        originId: widgetId,
        targetId: arr[0],
        targetName: arr[1],
        paramsConfig: item.paramsConfig
      }
    })
  } catch {
    linkageArr = [] // 相容異常錯誤導致頁面載入不出來
  }
  linkageState.allComponentLinkage[index] = {
    index: +index,
    widgetId,
    linkageArr
  }
}

/** 清空聯動配置（設計器、檢視器解除安裝時呼叫，避免串到下一次進入） */
export const resetLinkage = () => {
  linkageState.allComponentLinkage = []
}
