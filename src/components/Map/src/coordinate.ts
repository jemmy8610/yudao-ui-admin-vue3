/**
 * 地圖座標系轉換工具
 *
 * BD09：百度地圖座標；GCJ02：國測局座標（微信、騰訊等）
 * 中國大陸範圍外百度、微信均使用 WGS84，座標保持不變
 * 引數統一先經度、後緯度
 */

/** 經緯度座標 */
export interface MapCoordinate {
  latitude: number // 緯度
  longitude: number // 經度
}

const X_PI = (Math.PI * 3000) / 180

/** 判斷座標是否位於中國大陸轉換範圍外 */
const isOutsideChina = (longitude: number, latitude: number) => {
  return longitude < 72.004 || longitude > 137.8347 || latitude < 0.8293 || latitude > 55.8271
}

/** 轉換為有限數字，空白和非數字返回 undefined */
const toFiniteNumber = (value: unknown) => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined
  }
  if (typeof value === 'string' && value.trim()) {
    const result = Number(value)
    return Number.isFinite(result) ? result : undefined
  }
  return undefined
}

/** 解析經緯度，任一值缺失或非有限數字時返回 undefined；0 是合法座標 */
export const toMapCoordinate = (
  longitude: unknown,
  latitude: unknown
): MapCoordinate | undefined => {
  const lng = toFiniteNumber(longitude)
  const lat = toFiniteNumber(latitude)
  if (lng === undefined || lat === undefined) {
    return undefined
  }
  return { longitude: lng, latitude: lat }
}

/** GCJ02 轉 BD09，中國大陸範圍外不偏移 */
export const gcj02ToBd09 = (longitude: number, latitude: number): MapCoordinate => {
  if (isOutsideChina(longitude, latitude)) {
    return { longitude, latitude }
  }
  const z = Math.hypot(longitude, latitude) + 2e-5 * Math.sin(latitude * X_PI)
  const theta = Math.atan2(latitude, longitude) + 3e-6 * Math.cos(longitude * X_PI)
  return {
    longitude: z * Math.cos(theta) + 0.0065,
    latitude: z * Math.sin(theta) + 0.006
  }
}

/** BD09 轉 GCJ02：先按公式近似反算，再用正算結果迭代校正；中國大陸範圍外不偏移 */
export const bd09ToGcj02 = (longitude: number, latitude: number): MapCoordinate => {
  if (isOutsideChina(longitude, latitude)) {
    return { longitude, latitude }
  }
  const x = longitude - 0.0065
  const y = latitude - 0.006
  const z = Math.hypot(x, y) - 2e-5 * Math.sin(y * X_PI)
  const theta = Math.atan2(y, x) - 3e-6 * Math.cos(x * X_PI)
  let result: MapCoordinate = {
    longitude: z * Math.cos(theta),
    latitude: z * Math.sin(theta)
  }
  for (let i = 0; i < 3; i++) {
    const bd09 = gcj02ToBd09(result.longitude, result.latitude)
    result = {
      longitude: result.longitude + longitude - bd09.longitude,
      latitude: result.latitude + latitude - bd09.latitude
    }
  }
  return result
}
