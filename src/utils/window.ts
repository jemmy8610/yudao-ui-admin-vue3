interface OpenWindowOptions {
  noopener?: boolean
  noreferrer?: boolean
  target?: '_blank' | '_parent' | '_self' | '_top' | (string & {})
}

/**
 * 新視窗開啟URL。
 *
 * @param url - 需要開啟的網址。
 * @param options - 開啟視窗的選項。
 */
export function openWindow(url: string, options: OpenWindowOptions = {}): void {
  // 解構並設定預設值
  const { noopener = true, noreferrer = true, target = '_blank' } = options

  // 基於選項建立特性字串
  const features = [noopener && 'noopener=yes', noreferrer && 'noreferrer=yes']
    .filter(Boolean)
    .join(',')

  // 開啟視窗
  window.open(url, target, features)
}
