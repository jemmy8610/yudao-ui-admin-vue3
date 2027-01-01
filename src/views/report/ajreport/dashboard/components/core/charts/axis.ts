/**
 * 座標軸配置換算：座標軸圖表元件共用，按倉庫固定的 ECharts 6.1.0 語義，把配置面板裡的值換算成 ECharts 能正確處理的取值。
 * 1) min/max：axisLimit、applyAxisLimit；
 * 2) 類目軸標籤間隔：axisLabelInterval；
 * 3) Y 軸標籤固定寬度：axisLabelWidth、applyYAxisLabelWidth。
 */

// ========== 座標軸 min/max ==========

/**
 * 座標軸 min/max 取值：13 個座標軸圖表元件共用，按倉庫固定的 ECharts 6.1.0 語義換算配置面板裡的值。
 *
 * ECharts 6 的解析（實測見 output/ajreport-p2/dashboard/e6/opus/probe-axis.log）：
 * 1) 類目軸：字串只按類目名查詢（找不到即整張圖畫空），數字按序號（四捨五入）；
 * 2) 數值軸：數字和數字字串都可用，空串、非數字整張圖畫空；
 * 3) 'dataMin' 只能用於 min、'dataMax' 只能用於 max，放反了同樣畫空。
 * 這裡只把有效的值交給 ECharts，其餘回到自動範圍（null），不會因為配置或動態資料變化而清空繪圖。
 *
 * @param v 配置面板裡的最小值或最大值（輸入框儲存的字串；老資料可能是數字）
 * @param side 這是 min 還是 max
 * @param categories 類目軸當前的類目（軸的 data）；不傳表示數值軸
 * @returns 傳給 ECharts 的 min / max；null 表示自動
 */
export function axisLimit(
  v: string | number | null | undefined,
  side: 'min' | 'max',
  categories?: readonly unknown[]
): string | number | null {
  if (v === null || v === undefined || String(v).trim() === '') {
    return null
  }
  if (v === 'dataMin' || v === 'dataMax') {
    return v === (side === 'min' ? 'dataMin' : 'dataMax') ? v : null
  }
  if (!categories) {
    return Number.isFinite(Number(v)) ? v : null
  }
  // 類目軸：優先按真實類目名，取它的序號；找不到再把數字（含數字字串）當序號，須是範圍內的整數（0 合法）
  const index = categories.findIndex((item) => String(item) === String(v))
  if (index !== -1) {
    return index
  }
  const ordinal = Number(v)
  return Number.isInteger(ordinal) && ordinal >= 0 && ordinal < categories.length ? ordinal : null
}

/**
 * 按軸最終的型別和資料設定 min/max：元件在資料函式里寫入類目、型別之後呼叫（靜態資料、動態重新整理、聯動都會重算）
 * @param axis 圖表 option 的 xAxis / yAxis（type 為 'category' 時用它的 data 作類目）
 * @param min 配置面板裡的最小值
 * @param max 配置面板裡的最大值
 */
export function applyAxisLimit(
  axis: { type?: string; data?: unknown[]; min?: unknown; max?: unknown },
  min: string | number | null | undefined,
  max: string | number | null | undefined
) {
  const categories = axis.type === 'category' ? axis.data || [] : undefined
  axis.min = axisLimit(min, 'min', categories)
  axis.max = axisLimit(max, 'max', categories)
}

// ========== 類目軸標籤間隔 ==========

/**
 * 類目軸標籤間隔（各圖表「X軸設定 / Y軸設定 - 數值間隔」）：按倉庫固定的 ECharts 6.1.0 語義換算配置面板裡的值。
 *
 * ECharts 6 的解析：axisLabel.interval 為 null、undefined 或 'auto' 時按標籤寬度自動隔開，不重疊；
 * 其餘值按數字處理，空串當 0 顯示全部標籤（資料點多時文字重疊），數字字串參與加法變成字串拼接，間隔不對。
 * 配置項的預設值是空串，輸入框清空後又是 null，兩者顯示不同；這裡統一為：留空自動間隔，填數字按該數字間隔（0 顯示全部）。
 *
 * @param v 配置面板裡的間隔（輸入框儲存的數字；預設、老資料可能是空串或數字字串）
 * @returns 傳給 ECharts 的 axisLabel.interval：非負整數，或 'auto'
 */
export function axisLabelInterval(v: string | number | null | undefined): number | 'auto' {
  if (v === null || v === undefined || String(v).trim() === '') {
    return 'auto'
  }
  const interval = Number(v)
  return Number.isInteger(interval) && interval >= 0 ? interval : 'auto'
}

// ========== Y 軸標籤固定寬度 ==========

//
// Y 軸標籤固定寬度（柱狀圖、折線圖的「Y軸設定 - 標籤寬度」）：多個圖表並排時，繪圖區左邊（Y 軸在右側時為右邊）對齊，
// 不隨標籤文字長短變化。沒配置時不改 grid，舊大屏顯示不變。
//
// 宿主 Echart（not-merge=auto）對同一 options 物件的更新按 ECharts 合併：沒寫的屬性沿用上一次的值，
// 所以切換時要顯式寫出新值（containLabel: false；清空時標籤寬度、截斷還原為 ECharts 預設），不能靠刪除或省略。
//
// ECharts 6.1.0 的 containLabel 按標籤文字估算寬度（axisLabel.width、對齊方式都不參與），所以配置了寬度時改用：
// 繪圖區該側按「邊距 + 偏移 + 標籤寬度 + 標籤與軸的間距」定位，標籤超寬截斷；
// 其餘方向用 outerBounds（邊距）+ outerBoundsContain: 'axisLabel' 收進軸標籤，效果同原來的 containLabel。

const AXIS_LABEL_MARGIN = 8 // ECharts axisLabel.margin 的預設值：標籤與軸線的間距

/**
 * 配置面板裡的標籤寬度（輸入框儲存的字串；數字也接受）
 * @returns 正數為畫素寬度；空、非數字、0 或負數為 null（自適應）
 */
export function axisLabelWidth(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || String(v).trim() === '') {
    return null
  }
  const width = Number(v)
  return Number.isFinite(width) && width > 0 ? width : null
}

/**
 * 按 Y 軸標籤寬度調整 grid 和 yAxis；須在 grid（含 containLabel）和 yAxis 都設定好之後呼叫
 * @param grid 圖表 option 的 grid：left/right/top/bottom 為畫素邊距
 * @param yAxis 圖表 option 的 yAxis（單個）
 * @param width 配置面板裡的標籤寬度
 */
export function applyYAxisLabelWidth(
  grid: Record<string, any>,
  yAxis: Record<string, any>,
  width: unknown
) {
  const labelWidth = axisLabelWidth(width as string | number | null | undefined)
  if (labelWidth === null) {
    // 同一圖表由固定寬度改為留空：顯式還原（ECharts 預設不限寬、不截斷）；grid 由呼叫方照舊寫 containLabel: true，outerBounds 不生效
    yAxis.axisLabel = { ...yAxis.axisLabel, width: null, overflow: 'none' }
    return
  }
  const side = yAxis.position === 'right' ? 'right' : 'left'
  yAxis.axisLabel = { ...yAxis.axisLabel, width: labelWidth, overflow: 'truncate' }
  const bounds = {
    left: Number(grid.left) || 0,
    right: Number(grid.right) || 0,
    top: Number(grid.top) || 0,
    bottom: Number(grid.bottom) || 0
  }
  // 寫 false 而不是刪除：合併時刪除的屬性會沿用之前的 containLabel: true，而它優先於 outerBounds
  grid.containLabel = false
  grid.outerBoundsMode = 'auto'
  // Y 軸這一側已按固定寬度留好位置；ECharts 截斷文字是估算的，截斷後可能比寬度多出幾個畫素，
  // 這一側的 outerBounds 放寬一個標籤寬度，避免因此挪動繪圖區（其餘三邊照常兜底）
  grid.outerBounds = { ...bounds, [side]: bounds[side] - labelWidth }
  grid.outerBoundsContain = 'axisLabel'
  grid[side] = bounds[side] + (Number(yAxis.offset) || 0) + labelWidth + AXIS_LABEL_MARGIN
}
