// 座標點
export interface Point {
  x: number
  y: number
}

// 矩形
export interface Rect {
  // 左上角 X 軸座標
  left: number
  // 左上角 Y 軸座標
  top: number
  // 右下角 X 軸座標
  right: number
  // 右下角 Y 軸座標
  bottom: number
  // 矩形寬度
  width: number
  // 矩形高度
  height: number
}

/**
 * 判斷兩個矩形是否重疊
 * @param a 矩形 A
 * @param b 矩形 B
 */
export const isOverlap = (a: Rect, b: Rect): boolean => {
  return (
    a.left < b.left + b.width &&
    a.left + a.width > b.left &&
    a.top < b.top + b.height &&
    a.height + a.top > b.top
  )
}
/**
 * 檢查座標點是否在矩形內
 * @param hotArea 矩形
 * @param point 座標
 */
export const isContains = (hotArea: Rect, point: Point): boolean => {
  return (
    point.x >= hotArea.left &&
    point.x < hotArea.right &&
    point.y >= hotArea.top &&
    point.y < hotArea.bottom
  )
}

/**
 * 在兩個座標點中間，建立一個矩形
 *
 * 存在以下情況：
 * 1. 兩個座標點是同一個位置，只佔一個位置的正方形，寬高都為 1
 * 2. X 軸座標相同，只佔一行的矩形，高度為 1
 * 3. Y 軸座標相同，只佔一列的矩形，寬度為 1
 * 4. 多行多列的矩形
 *
 * @param a 座標點一
 * @param b 座標點二
 */
export const createRect = (a: Point, b: Point): Rect => {
  // 計算矩形的範圍
  const [left, left2] = [a.x, b.x].sort()
  const [top, top2] = [a.y, b.y].sort()
  const right = left2 + 1
  const bottom = top2 + 1
  const height = bottom - top
  const width = right - left

  return { left, right, top, bottom, height, width }
}
