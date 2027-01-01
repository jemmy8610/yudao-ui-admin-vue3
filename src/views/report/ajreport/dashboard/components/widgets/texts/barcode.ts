/**
 * 一維碼元件（widgetBarcode.vue）的內容校驗與尺寸換算，都是不依賴元件例項的純函式。
 * 取到的值轉成條碼內容沿用二維碼的 toQrcodeText（見 qrcode.ts）
 */

/**
 * CODE128 能編碼的可列印字元：空格到 ~（英文、數字和常用符號）。
 * JsBarcode 的 CODE128 還接受 \x00-\x1F 控制字元和 \xC8-\xD3（È、É 等，內部當作功能碼），掃出來不是原文，這裡不收
 */
const CODE128_TEXT = /^[\x20-\x7e]+$/

/** 內容是否能畫成 CODE128 條碼 */
export const isCode128Text = (text: string): boolean => CODE128_TEXT.test(text)

/**
 * 條碼按元件寬度鋪滿時的條高：先按參考條高畫一次得到 SVG 的寬、高，按元件寬度縮放後，
 * 元件高度扣掉文字、留白佔的高度即為條高（單位同 SVG，縮放前）；至少 10，元件太扁時條碼按高度縮小
 *
 * @param boxWidth  元件寬度
 * @param boxHeight 元件高度
 * @param svgWidth  按參考條高畫出的 SVG 寬度
 * @param svgHeight 按參考條高畫出的 SVG 高度
 * @param refBarHeight 參考條高
 */
export const fitBarHeight = (
  boxWidth: number,
  boxHeight: number,
  svgWidth: number,
  svgHeight: number,
  refBarHeight: number
): number => {
  if (!(boxWidth > 0) || !(boxHeight > 0) || !(svgWidth > 0)) {
    return refBarHeight
  }
  return Math.max(Math.floor((boxHeight * svgWidth) / boxWidth - (svgHeight - refBarHeight)), 10)
}
