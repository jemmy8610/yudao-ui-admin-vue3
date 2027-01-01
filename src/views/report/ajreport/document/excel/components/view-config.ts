/**
 * Excel 檢視設定（工作簿快照 custom 裡的 ajViewConfig）的讀寫，以及檢視器收起空白區域時的有內容範圍計算
 */
/** 查詢引數的顯示設定（上游跟進 UP-F01）；沒有設定的引數按文字框顯示，標籤為引數名 */
export interface AjExcelParamConfig {
  label?: string // 中文顯示名
  type?: string // 控制元件型別，取值見 utils/constants.ts 的 AJ_EXCEL_PARAM_TYPE
  multiple?: boolean // 下拉多選：值用英文逗號拼接後提交，與 SQL 的 in (${引數}) 配合
  dictType?: string // 字典下拉：預覽時後端按宿主字典填入 options（只取開啟的），匿名分享同樣可用
  options?: { label: string; value: string }[] // 固定選項；配了 dictType 時由後端覆蓋
  defaultValue?: string // 預設值：設計器儲存時寫入 setParam，覆蓋資料集的示例值
}

/**
 * Excel 專屬的檢視設定：設計器儲存在工作簿快照 custom 的 ajViewConfig 鍵，隨 content 往返，
 * 管理端預覽、匿名分享、匯出都讀同一份（同後端 AjUniverSnapshotUtil#KEY_CUSTOM_VIEW_CONFIG）；沒有該鍵時與舊報表行為一致
 */
export interface AjExcelViewConfig {
  params?: Record<string, Record<string, AjExcelParamConfig>> // { 資料集編碼: { 引數名: 設定 } }
  pageOrientation?: string // 匯出、列印的 A4 紙張方向，取值見 utils/constants.ts 的 AJ_EXCEL_PAGE_ORIENTATION（上游跟進 UP-F03）；不設定時同舊報表
  hideHeaders?: boolean // 檢視器隱藏行號、列標（上游跟進 UP-F04）
  hideBlank?: boolean // 檢視器收起內容區域以外的空白行列（上游跟進 UP-F04）
  pagination?: AjExcelPaginationConfig // 檢視器展示分頁（上游跟進 AF.23）；後端不讀，匯出、列印仍是完整工作簿
}

/**
 * 檢視器的展示分頁（上游跟進 AF.23）：只在瀏覽器裡把一個工作表按行切頁顯示，服務端仍返回完整的預覽快照
 */
export interface AjExcelPaginationConfig {
  enabled?: boolean
  sheetId?: string // 分頁的工作表編號；為空或找不到時為第一個可見的工作表
  headerRows?: number // 表頭行數：從第 1 行起這些行每頁重複顯示，預設 1
  pageSize?: number // 每頁行數（不含表頭），預設見 AJ_EXCEL_PAGE_SIZES[0]
}

export const VIEW_CONFIG_KEY = 'ajViewConfig' // 檢視設定在快照 custom 裡的鍵，同後端 AjUniverSnapshotUtil#KEY_CUSTOM_VIEW_CONFIG

export const RESOURCE_DRAWING = 'SHEET_DRAWING_PLUGIN' // 繪圖資源的名稱，同後端 AjUniverSnapshotUtil#RESOURCE_DRAWING

/** 解析報表內容（Univer 工作簿快照的 JSON 字串）；為空、不是物件時返回 null */
export const parseSnapshot = (content?: string | null): Record<string, any> | null => {
  if (!content) {
    return null
  }
  const value = JSON.parse(content)
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('報表內容不是 Univer 工作簿快照')
  }
  return value
}

/** 快照裡的檢視設定；沒有時返回 undefined */
export const getViewConfig = (
  snapshot?: Record<string, any> | null
): AjExcelViewConfig | undefined => {
  const config = snapshot?.custom?.[VIEW_CONFIG_KEY]
  return config && typeof config === 'object' ? config : undefined
}

/** 把檢視設定寫進快照；沒有設定項時去掉該鍵，同沒有設定過的報表 */
export const setViewConfig = (snapshot: Record<string, any>, config: AjExcelViewConfig) => {
  snapshot.custom = snapshot.custom ?? {}
  if (config && Object.keys(config).length > 0) {
    snapshot.custom[VIEW_CONFIG_KEY] = config
  } else {
    delete snapshot.custom[VIEW_CONFIG_KEY]
  }
}

export const RESOURCE_CONDITIONAL_FORMATTING = 'SHEET_CONDITIONAL_FORMATTING_PLUGIN' // 條件格式外掛在快照 resources 裡的名稱：{ 工作表編號: 規則[] }，規則的 ranges 是行列號

/**
 * 快照裡的工作表（按 sheetOrder），檢視設定的展示分頁選擇用（上游跟進 AF.23）。
 * 含已隱藏的工作表，hidden 標記出來，由使用方決定是否列出（展示分頁只在可見的工作表裡選，見 sheetPagination#resolvePagedSheetId）
 */
export const listSheets = (
  snapshot?: Record<string, any> | null
): { id: string; name: string; hidden: boolean }[] =>
  ((snapshot?.sheetOrder ?? []) as string[])
    .filter((id) => snapshot?.sheets?.[id])
    .map((id) => ({
      id,
      name: snapshot!.sheets[id].name || id,
      // Univer 的 hidden 是 BooleanNumber（0、1），舊快照可能是布林值
      hidden: !!snapshot!.sheets[id].hidden
    }))

/** 快照裡各工作表的繪圖項（圖片、圖表）：{ 工作表編號: 繪圖項[] } */
export const getDrawings = (snapshot: Record<string, any>): Record<string, any[]> => {
  const resource = (snapshot.resources ?? []).find((item: any) => item?.name === RESOURCE_DRAWING)
  if (!resource?.data) {
    return {}
  }
  try {
    const drawings = JSON.parse(resource.data) ?? {}
    return Object.fromEntries(
      Object.entries<any>(drawings).map(([sheetId, value]) => [
        sheetId,
        Object.values<any>(value?.data ?? {})
      ])
    )
  } catch {
    return {}
  }
}

/**
 * 工作表有內容的行數、列數（上游跟進 UP-F04）：單元格（含只有樣式的空白單元格）、合併、圖片與圖表佔到的最大行列；
 * 都沒有時返回 null，檢視器不改工作表大小
 */
export const getUsedSize = (
  sheet: any,
  drawings: any[]
): { rowCount: number; columnCount: number } | null => {
  let maxRow = -1
  let maxColumn = -1
  const mark = (row: any, column: any) => {
    const r = Number(row)
    const c = Number(column)
    if (Number.isFinite(r) && r > maxRow) {
      maxRow = r
    }
    if (Number.isFinite(c) && c > maxColumn) {
      maxColumn = c
    }
  }
  for (const [row, cells] of Object.entries<any>(sheet?.cellData ?? {})) {
    for (const [column, cell] of Object.entries<any>(cells ?? {})) {
      if (cell && Object.keys(cell).length > 0) {
        mark(row, column)
      }
    }
  }
  for (const merge of sheet?.mergeData ?? []) {
    mark(merge?.endRow, merge?.endColumn)
  }
  for (const drawing of drawings) {
    // 終點錨點：所在的格；格內偏移為 0 時剛好到上一格為止
    const to = (drawing?.sheetTransform ?? drawing?.axisAlignSheetTransform)?.to
    if (!to) {
      continue
    }
    mark(
      Number(to.rowOffset) > 0 ? to.row : to.row - 1,
      Number(to.columnOffset) > 0 ? to.column : to.column - 1
    )
  }
  return maxRow < 0 || maxColumn < 0 ? null : { rowCount: maxRow + 1, columnCount: maxColumn + 1 }
}

/**
 * 收起空白（檢視設定 hideBlank）：把每個工作表的行列數收到有內容的範圍，隻影響檢視，匯出仍是完整工作簿。
 * 在副本上改，返回新的快照
 */
export const trimBlank = (snapshot: Record<string, any>): Record<string, any> => {
  const result = JSON.parse(JSON.stringify(snapshot))
  const drawings = getDrawings(result)
  for (const [sheetId, sheet] of Object.entries<any>(result.sheets ?? {})) {
    const size = getUsedSize(sheet, drawings[sheetId] ?? [])
    if (size) {
      Object.assign(sheet, size)
    }
  }
  return result
}
