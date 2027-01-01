const OPENABLE_PROTOCOLS = new Set(['http:', 'https:', 'blob:'])

/** 判斷 URL 是否允許在新視窗開啟 */
export function isOpenableUrl(url?: string | null): boolean {
  if (!url) {
    return false
  }
  try {
    const parsed = new URL(url, window.location.origin)
    return OPENABLE_PROTOCOLS.has(parsed.protocol)
  } catch {
    return false
  }
}

/** 安全開啟 URL */
export function openSafeUrl(url?: string | null): void {
  if (!url || !isOpenableUrl(url)) {
    return
  }
  window.open(url, '_blank', 'noopener,noreferrer')
}

/**
 * 在新視窗開啟非同步取得的地址：點選時同步開啟空白視窗，避免瀏覽器攔截非同步彈窗；
 * 取得失敗或地址不允許開啟時關閉該視窗
 */
export async function openAsyncUrlWindow(getUrl: () => Promise<string>): Promise<void> {
  const newWindow = window.open('', '_blank')
  try {
    const url = await getUrl()
    if (!isOpenableUrl(url)) {
      newWindow?.close()
      return
    }
    if (!newWindow) {
      openSafeUrl(url)
      return
    }
    newWindow.opener = null
    newWindow.location.href = url
  } catch (error) {
    newWindow?.close()
    throw error
  }
}
