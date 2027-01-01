/**
 * 統計圖族（瀑布、關係、箱線、K 線、日曆熱力、平行座標、主題河流、極座標柱）與旭日圖共用的 ECharts 配置片段：
 * 標題、提示語、配色、邊距、座標軸。配置項名稱與桑基圖、矩形樹圖一致（見 designer/tools/configure/flowCharts/common.ts），
 * 各元件只拼自己的 series
 */
import echarts from '@/plugins/echarts'

type Setup = Record<string, any>

/** 標題 */
export const buildTitle = (setup: Setup) => ({
  text: setup.text,
  show: setup.isShowTitle,
  left: setup.titleLeft,
  top: (setup.titleTop ?? 2) + '%',
  textStyle: { color: setup.textColor, fontSize: setup.textFontSize }
})

/** 提示語；formatter 返回的字串 ECharts 按 HTML 顯示，來自資料的文字須先經 encodeHTML */
export const buildTooltip = (setup: Setup, extra: Record<string, any> = {}) => ({
  trigger: 'item',
  show: setup.isShowTooltip,
  backgroundColor: setup.tooltipBackgroundColor,
  borderColor: setup.tooltipBackgroundColor,
  textStyle: { color: setup.tooltipColor, fontSize: setup.tooltipFontSize },
  confine: true,
  ...extra
})

/** 自定義配色 */
export const buildColors = (setup: Setup): string[] =>
  (setup.customColor || []).map((item) => item.color).filter((color) => !!color)

/** 邊距：圖表主體到元件邊緣的距離（px），grid、calendar、singleAxis、parallel 共用 */
export const buildMargin = (setup: Setup) => ({
  left: setup.marginLeft ?? 20,
  right: setup.marginRight ?? 20,
  top: setup.marginTop ?? 50,
  bottom: setup.marginBottom ?? 20
})

/** 座標軸文字、軸線、分隔線（統計圖族的「座標軸設定」分組） */
export const buildAxisStyle = (setup: Setup) => ({
  axisLabel: { color: setup.axisLabelColor || '#c0c4cc', fontSize: setup.axisFontSize || 12 },
  axisLine: { lineStyle: { color: setup.axisLineColor || '#5b6b7f' } },
  splitLine: {
    show: setup.isShowSplitLine !== false,
    lineStyle: { color: setup.splitLineColor || 'rgba(255,255,255,0.12)' }
  }
})

/** 文字轉義後拼進 HTML 提示 */
export const encodeHTML = (value: unknown) => echarts.format.encodeHTML(String(value ?? ''))

/** 數值顯示：保留原值，非數字為 -- */
export const formatValue = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? String(Number(value.toFixed(10))) : '--'
