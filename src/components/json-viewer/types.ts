/** JsonViewer 的屬性 */
export interface JsonViewerProps {
  value: any // 要展示的資料；字串按 JSON 文字解析（超過 15 位的數字保留原文），不是 JSON 時原樣展示
  expandDepth?: number // 預設展開的層數，根節點為第 0 層
  expanded?: boolean // 是否預設展開全部，優先於 expandDepth
  copyable?: boolean // 是否顯示覆制按鈕
  boxed?: boolean // 是否顯示邊框
}
