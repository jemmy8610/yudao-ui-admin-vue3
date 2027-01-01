/**
 * 由資料決定的圖片地址（表格的圖片列、圖片元件繫結資料集）的可信規則。
 *
 * 只接受兩種寫法：
 * 1. http://、https:// 開頭的完整地址（任意站點，如物件儲存）；
 * 2. 以單個 / 開頭的本站路徑（如宿主檔案服務返回的 /admin-api/infra/file/...）。
 *    // 開頭的協議相對地址（以及瀏覽器同樣按它解析的 /\ 開頭）不論指向哪個站點都不算本站路徑，不顯示；需要時寫完整的 http(s) 地址。
 * data:、blob:、javascript: 等其他協議、相對路徑、不帶協議的普通文字，或無法解析的值，一律不顯示。
 * 只作為 img 的 src 使用，不拼接任何標籤
 */

/** 值是否為空：null、undefined、空白字串 */
export const isEmptyImageValue = (value: unknown) =>
  value === null || value === undefined || (typeof value === 'string' && !value.trim())

const ABSOLUTE_URL_PATTERN = /^https?:\/\//i // http、https 完整地址
/** 本站路徑：單個 / 開頭；// 或 /\ 開頭是協議相對地址，不算 */
const SITE_PATH_PATTERN = /^\/(?![/\\])/

/**
 * 轉成可用於 img src 的地址：可信時返回解析後的完整地址，否則返回空串（規則見檔案頭）
 * @param value 資料裡的圖片地址（只認字串）
 */
export const toTrustedImageUrl = (value: unknown): string => {
  if (typeof value !== 'string') {
    return ''
  }
  const text = value.trim()
  const absolute = ABSOLUTE_URL_PATTERN.test(text)
  if (!absolute && !SITE_PATH_PATTERN.test(text)) {
    return ''
  }
  let url: URL
  try {
    url = new URL(text, window.location.href)
  } catch {
    return ''
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return ''
  }
  // 本站路徑除了寫法是單個 / 開頭，解析後還必須仍在本站；完整地址不做站點限制
  return absolute || url.origin === window.location.origin ? url.href : ''
}
