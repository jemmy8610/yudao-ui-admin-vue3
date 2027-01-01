/**
 * 大屏設計器用到的 AJ 字典（圖表屬性等），常量化。
 * 條目取自 AJ-Report 初始化 SQL 的 gaea_dict_item，同字典內按 sort 排序，形狀為：{ id: 字典項值, text: 字典項名稱, extend: 擴充套件項 }。
 */
interface DictItem {
  id: string
  text: string
  extend: string | null
}

export const CHART_PROPERTY_DICT: Record<string, DictItem[]> = {
  CHART_PROPERTIES: [
    { id: 'xAxis', text: 'x軸欄位', extend: null },
    // 時間軸-分：源字典沒有，按上游建議（I64MNA）補充，後端時間軸補全同步支援（AjDashboardTimeLineEnum.MINUTE）
    { id: 'xAxis-minute', text: '時間軸-分', extend: null },
    { id: 'xAxis-hour', text: '時間軸-時', extend: null },
    { id: 'xAxis-day', text: '時間軸-天', extend: null },
    { id: 'xAxis-month', text: '時間軸-月', extend: null },
    { id: 'xAxis-year', text: '時間軸-年', extend: null },
    { id: 'bar', text: '柱狀', extend: null },
    { id: 'line', text: '折線', extend: null },
    { id: 'name', text: '餅圖/儀表盤/氣泡地圖name', extend: null },
    { id: 'value', text: '餅圖/儀表盤/氣泡地圖value', extend: null },
    { id: 'text', text: '文字數字', extend: null },
    { id: 'yAxis', text: 'y軸欄位', extend: null }
  ],
  BAR_PROPERTIES: [
    { id: 'xAxis', text: 'x軸欄位', extend: null },
    { id: 'bar', text: '柱狀', extend: null }
  ],
  LINE_PROPERTIES: [
    { id: 'xAxis', text: 'x軸欄位', extend: null },
    { id: 'line', text: '折線', extend: null }
  ],
  BAR_LINE_PROPERTIES: [
    { id: 'xAxis', text: 'x軸欄位', extend: null },
    { id: 'xAxis-minute', text: 'x軸時間軸-分', extend: null },
    { id: 'xAxis-hour', text: 'x軸時間軸-時', extend: null },
    { id: 'xAxis-day', text: 'x軸時間軸-天', extend: null },
    { id: 'xAxis-month', text: 'x軸時間軸-月', extend: null },
    { id: 'xAxis-year', text: '時間軸-年', extend: null },
    { id: 'bar', text: '柱狀', extend: null },
    { id: 'line', text: '折線', extend: null }
  ],
  PIE_PROPERTIES: [
    { id: 'name', text: '名稱name', extend: null },
    { id: 'value', text: '數值value', extend: null }
  ],
  STACK_PROPERTIES: [
    { id: 'xAxis', text: 'x軸欄位', extend: null },
    { id: 'xAxis-minute', text: 'x軸時間軸-分', extend: null },
    { id: 'xAxis-hour', text: 'x軸時間軸-時', extend: null },
    { id: 'xAxis-day', text: 'x軸時間軸-天', extend: null },
    { id: 'xAxis-month', text: 'x軸時間軸-月', extend: null },
    { id: 'xAxis-year', text: '時間軸-年', extend: null },
    { id: 'yAxis', text: 'y軸欄位', extend: null },
    { id: 'bar', text: '柱狀', extend: null },
    { id: 'line', text: '折線', extend: null }
  ],
  STACK_MORESHOW_PROPERTIES: [
    { id: 'xAxis', text: 'x軸欄位', extend: null },
    { id: 'yAxis', text: 'y軸欄位', extend: null },
    { id: 'bar', text: '柱狀', extend: null },
    { id: 'display1', text: '顯示值1', extend: null },
    { id: 'display2', text: '顯示值2', extend: null }
  ],
  COORD_PROPERTIES: [
    { id: 'series', text: '資料', extend: null },
    { id: 'xAxis', text: 'X軸', extend: null },
    { id: 'yAxis', text: 'Y軸', extend: null }
  ],
  TEXT_PROPERTIES: [{ id: 'text', text: '文字數字', extend: null }],
  SELECT_PROPERTIES: [
    { id: 'label', text: '顯示值', extend: null },
    { id: 'value', text: '提交值', extend: null }
  ],
  RADAR_PROPERTIES: [
    { id: 'name', text: '名稱', extend: null },
    { id: 'radar', text: '雷達頂點', extend: null }
  ],
  MAP_PROPERTIES: [
    { id: 'name', text: '名稱name', extend: null },
    { id: 'value', text: '數值value', extend: null }
  ],
  MAP_V2_PROPERTIES: [
    { id: 'name', text: '地址名稱', extend: null },
    { id: 'longitude', text: '經度座標', extend: null },
    { id: 'latitude', text: '維度座標', extend: null },
    { id: 'value', text: '數值', extend: null }
  ],
  SOUTAR_PROPERTIES: [
    { id: 'source', text: '源端', extend: null },
    { id: 'target', text: '目標端', extend: null },
    { id: 'value', text: '數值', extend: null },
    // 路線圖起點、終點的經緯度：有效時優先於按源端、目標端名稱查內建座標（海外、自定義地點）
    { id: 'sourceLongitude', text: '源端經度', extend: null },
    { id: 'sourceLatitude', text: '源端緯度', extend: null },
    { id: 'targetLongitude', text: '目標端經度', extend: null },
    { id: 'targetLatitude', text: '目標端緯度', extend: null }
  ],
  SCATTER_PROPERTIES: [
    { id: 'xAxis', text: 'x軸欄位', extend: null },
    { id: 'scatter', text: '散點', extend: null }
  ],
  CALENDAR_PROPERTIES: [
    { id: 'date', text: '日期', extend: null },
    { id: 'data', text: '資料', extend: null }
  ],
  MONITOR_PROPERTIES: [
    { id: 'src', text: '影片地址', extend: null },
    { id: 'name', text: '影片名稱', extend: null }
  ],
  // 桑基圖、矩形樹圖：本專案補充，源字典沒有
  SANKEY_PROPERTIES: [
    { id: 'source', text: '源節點', extend: null },
    { id: 'target', text: '目標節點', extend: null },
    { id: 'value', text: '數值', extend: null }
  ],
  TREEMAP_PROPERTIES: [
    { id: 'path', text: '路徑（/ 分隔各級）', extend: null },
    { id: 'value', text: '數值', extend: null }
  ],
  // 樹圖：本專案補充，源字典沒有
  TREE_PROPERTIES: [
    { id: 'id', text: '節點編號', extend: null },
    { id: 'parent', text: '父節點編號（空或 0 為根）', extend: null },
    { id: 'name', text: '名稱（可不選，按編號顯示）', extend: null },
    { id: 'value', text: '數值（可不選）', extend: null }
  ],
  // 統計圖族：本專案補充，源字典沒有；用途名與靜態資料的鍵一致（見 core/charts/statChartData.ts）
  WATERFALL_PROPERTIES: [
    { id: 'name', text: '名稱', extend: null },
    { id: 'value', text: '數值（期初為餘額，其餘為增減）', extend: null },
    { id: 'type', text: '型別（期初 / 合計，可不選）', extend: null }
  ],
  GRAPH_PROPERTIES: [
    { id: 'source', text: '源節點', extend: null },
    { id: 'target', text: '目標節點（空為孤立節點）', extend: null },
    { id: 'value', text: '連線權重', extend: null },
    { id: 'category', text: '源節點分類', extend: null }
  ],
  BOXPLOT_PROPERTIES: [
    { id: 'name', text: '分類', extend: null },
    { id: 'value', text: '樣本值（按樣本計算四分位）', extend: null },
    { id: 'min', text: '最小值', extend: null },
    { id: 'q1', text: '下四分位 Q1', extend: null },
    { id: 'median', text: '中位數', extend: null },
    { id: 'q3', text: '上四分位 Q3', extend: null },
    { id: 'max', text: '最大值', extend: null }
  ],
  CANDLESTICK_PROPERTIES: [
    { id: 'name', text: '日期', extend: null },
    { id: 'open', text: '開盤', extend: null },
    { id: 'close', text: '收盤', extend: null },
    { id: 'low', text: '最低', extend: null },
    { id: 'high', text: '最高', extend: null }
  ],
  CALENDAR_HEATMAP_PROPERTIES: [
    { id: 'date', text: '日期', extend: null },
    { id: 'value', text: '數值', extend: null }
  ],
  PARALLEL_PROPERTIES: [
    { id: 'name', text: '折線名稱', extend: null },
    { id: 'axis', text: '座標軸（可多選，按欄位順序）', extend: null }
  ],
  THEME_RIVER_PROPERTIES: [
    { id: 'date', text: '日期', extend: null },
    { id: 'value', text: '數值', extend: null },
    { id: 'name', text: '主題', extend: null }
  ],
  POLAR_BAR_PROPERTIES: [
    { id: 'name', text: '名稱', extend: null },
    { id: 'value', text: '數值', extend: null }
  ],
  NOTIFICATION_PROPERTIES: [
    { id: 'title', text: '標題', extend: null },
    { id: 'message', text: '內容', extend: null },
    { id: 'type', text: '型別', extend: null }
  ]
}
