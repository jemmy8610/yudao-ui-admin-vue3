import { useAppStore } from '@/store/modules/app'
import { getCurrentScope, onScopeDispose, watch } from 'vue'

const domSymbol = Symbol('watermark-dom')
// 區域性水印的例項序號，用於生成互不衝突的節點 id
let localWatermarkSeed = 0

/**
 * 水印
 *
 * appendEl 預設為 document.body：全域性水印，沿用固定的節點 id，尺寸鋪滿頁面（專案配置中的水印即為此種）。
 * 傳入其它容器時為區域性水印：使用獨立的節點 id，尺寸取容器大小，只增刪該容器內本例項的節點，不影響全域性水印；
 * 在元件內呼叫時，元件解除安裝會一併清除區域性水印。容器需自行設定 position: relative 與 overflow: hidden。
 */
export function useWatermark(appendEl: HTMLElement | null = document.body) {
  let func: Fn = () => {}
  const isGlobal = appendEl === document.body
  const id = isGlobal ? domSymbol.toString() : `watermark-dom-${++localWatermarkSeed}`
  const appStore = useAppStore()
  let watermarkStr = ''

  // 移除水印節點：只移除 appendEl 下的節點，避免誤刪其它容器中的同 id 節點
  const removeWatermark = () => {
    const domId = document.getElementById(id)
    if (domId && appendEl && domId.parentNode === appendEl) {
      appendEl.removeChild(domId)
    }
  }
  // 清除水印：同時清空水印文字，主題切換、視窗縮放後不再重新生成
  const clear = () => {
    watermarkStr = ''
    removeWatermark()
    window.removeEventListener('resize', func)
  }
  const createWatermark = (str: string) => {
    removeWatermark()

    const can = document.createElement('canvas')
    can.width = 300
    can.height = 240

    const cans = can.getContext('2d')
    if (cans) {
      cans.rotate((-20 * Math.PI) / 120)
      cans.font = '15px Vedana'
      cans.fillStyle = appStore.getIsDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.15)'
      cans.textAlign = 'left'
      cans.textBaseline = 'middle'
      cans.fillText(str, can.width / 20, can.height)
    }

    const div = document.createElement('div')
    div.id = id
    div.style.pointerEvents = 'none'
    div.style.top = '0px'
    div.style.left = '0px'
    div.style.position = 'absolute'
    div.style.zIndex = '100000000'
    const width = isGlobal ? document.documentElement.clientWidth : appendEl?.clientWidth || 0
    const height = isGlobal ? document.documentElement.clientHeight : appendEl?.clientHeight || 0
    div.style.width = width + 'px'
    div.style.height = height + 'px'
    div.style.background = 'url(' + can.toDataURL('image/png') + ') left top repeat'
    const el = appendEl
    el && el.appendChild(div)
    return id
  }

  function setWatermark(str: string) {
    watermarkStr = str
    createWatermark(str)
    // 替換上一次的監聽，避免重複註冊
    window.removeEventListener('resize', func)
    func = () => {
      createWatermark(str)
    }
    window.addEventListener('resize', func)
  }

  // 監聽主題變化
  watch(
    () => appStore.getIsDark,
    () => {
      if (watermarkStr) {
        createWatermark(watermarkStr)
      }
    }
  )

  // 區域性水印隨所在元件解除安裝清除；全域性水印保持原有生命週期，不隨呼叫元件解除安裝清除
  if (!isGlobal && getCurrentScope()) {
    onScopeDispose(clear)
  }

  return { setWatermark, clear }
}
