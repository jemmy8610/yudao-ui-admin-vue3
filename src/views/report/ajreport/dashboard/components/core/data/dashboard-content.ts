import type { AjDashboardContentVO, AjDashboardWidgetVO } from '@/api/report/ajreport/dashboard'
import { isPlainObject } from '@/utils'

/**
 * 解析大屏設計詳情的 content：設計器載入（designer/composables/usePersist.ts）、後臺預覽與匿名分享（viewer/index.vue）共用。
 * content 是設計器儲存時生成的 JSON 串 {dashboard, widgets}，後端原樣存取、不校驗欄位；報表編號、編碼、版本號等元資訊取詳情頂層，不在這裡。
 *
 * 元件值的 setup、data、position、collapse 預設時補空物件（匯入的 AJ-Report 檔案也可能不帶）：
 * 設計器、檢視器直接讀 value.setup.widgetId 等；元件、元件值上的其他欄位原樣保留
 *
 * @return 設計內容；還沒儲存過設計（content 為空）時返回 null；
 *         讀不出（不是 JSON、dashboard 不是物件、widgets 不是陣列或元件不是物件）時返回 undefined，由呼叫方按讀取失敗處理
 */
export function parseDashboardContent(
  content?: string | null
): AjDashboardContentVO | null | undefined {
  if (!content) {
    return null
  }
  let parsed: any
  try {
    parsed = JSON.parse(content)
  } catch {
    return undefined
  }
  if (
    !isPlainObject(parsed) ||
    !isPlainObject(parsed.dashboard) ||
    !Array.isArray(parsed.widgets) ||
    !parsed.widgets.every((widget) => isPlainObject(widget))
  ) {
    return undefined
  }
  return { dashboard: parsed.dashboard, widgets: parsed.widgets.map(normalizeWidget) }
}

/** 元件值的預設屬性補空物件，其餘原樣 */
const normalizeWidget = (widget: AjDashboardWidgetVO): AjDashboardWidgetVO => {
  const value = isPlainObject(widget.value) ? widget.value : {}
  return {
    ...widget,
    value: {
      ...value,
      setup: value.setup || {},
      data: value.data || {},
      position: value.position || {},
      collapse: value.collapse || {}
    }
  }
}
