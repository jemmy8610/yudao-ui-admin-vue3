/**
 * 百度地圖 SDK 載入工具
 */

// 擴充套件 Window 介面以包含百度地圖 GL API
declare global {
  interface Window {
    BMapGL: any
  }
}

// 全域性回撥名稱
const CALLBACK_NAME = '__BAIDU_MAP_LOAD_CALLBACK__'

// SDK 載入狀態
let loadPromise: Promise<void> | null = null

/**
 * 載入百度地圖 GL SDK
 * @param timeout 超時時間（毫秒），預設 10000
 * @returns Promise<void>
 */
export const loadBaiduMapSdk = (timeout = 10000): Promise<void> => {
  // 已載入完成
  if (window.BMapGL) {
    return Promise.resolve()
  }

  // 正在載入中，返回同一個 Promise
  if (loadPromise) {
    return loadPromise
  }

  loadPromise = new Promise((resolve, reject) => {
    // 建立 script 標籤
    const script = document.createElement('script')

    // 只清理本次載入的監聽和回撥，避免舊 script 的回撥或錯誤干擾後續重試
    const cleanup = () => {
      clearTimeout(timeoutId)
      script.onerror = null
      if ((window as any)[CALLBACK_NAME] === handleLoad) {
        delete (window as any)[CALLBACK_NAME]
      }
    }
    const fail = (message: string) => {
      cleanup()
      script.remove()
      loadPromise = null
      reject(new Error(message))
    }
    const handleLoad = () => {
      cleanup()
      resolve()
    }

    const timeoutId = setTimeout(() => fail('百度地圖 SDK 載入超時'), timeout)

    // 全域性回撥
    ;(window as any)[CALLBACK_NAME] = handleLoad

    script.src = `https://api.map.baidu.com/api?v=1.0&type=webgl&ak=${
      import.meta.env.VITE_BAIDU_MAP_KEY
    }&callback=${CALLBACK_NAME}`
    script.onerror = () => fail('百度地圖 SDK 載入失敗')
    document.body.appendChild(script)
  })

  return loadPromise
}

/** 地圖預覽頁面載入失敗時發給父頁面的訊息型別 */
export const BAIDU_MAP_PREVIEW_ERROR = 'baidu-map-preview-error'

/**
 * 生成單點地圖只讀預覽頁面，作為 iframe 的 srcdoc 使用
 *
 * 頁面獨立載入 SDK 且從不呼叫 destroy；iframe 移除或重新導航時，由瀏覽器回收其中的指令碼、定時器、Worker 與 WebGL 上下文
 * @param longitude BD09 經度
 * @param latitude BD09 緯度
 * @param zoom 縮放層級
 * @param timeout SDK 載入超時時間（毫秒），預設 10000
 * @returns 頁面 HTML；Key 未配置或引數無效時返回空字串
 */
export const buildBaiduMapPreviewHtml = (
  longitude: number,
  latitude: number,
  zoom: number,
  timeout = 10000
): string => {
  const key = import.meta.env.VITE_BAIDU_MAP_KEY
  if (!key || ![longitude, latitude, zoom].every((value) => Number.isFinite(value))) {
    return ''
  }
  const sdkUrl = `https://api.map.baidu.com/api?v=1.0&amp;type=webgl&amp;ak=${encodeURIComponent(key)}&amp;callback=initMap`
  return [
    '<!doctype html><html><head><meta charset="utf-8">',
    '<style>html,body,#map{width:100%;height:100%;margin:0;overflow:hidden}</style>',
    '</head><body><div id="map"></div><script>',
    'var loaded = false;',
    `function fail() { if (!loaded) parent.postMessage({ type: '${BAIDU_MAP_PREVIEW_ERROR}' }, '*'); }`,
    'function initMap() {',
    "  var map = new BMapGL.Map('map');",
    '  map.disableDragging();',
    '  map.disableDoubleClickZoom();',
    '  map.disablePinchToZoom();',
    `  var point = new BMapGL.Point(${longitude}, ${latitude});`,
    '  map.addOverlay(new BMapGL.Marker(point));',
    `  map.centerAndZoom(point, ${zoom});`,
    '  loaded = true;',
    '}',
    `setTimeout(fail, ${timeout});`,
    `</script><script src="${sdkUrl}" onerror="fail()"></script>`,
    '</body></html>'
  ].join('\n')
}

/** 地圖 iframe 中 SDK 載入完成時發給父頁面的訊息型別 */
export const BAIDU_MAP_FRAME_READY = 'baidu-map-frame-ready'

/**
 * 生成只載入 SDK 的地圖頁面，作為 iframe 的 srcdoc 使用
 *
 * 父頁面透過 iframe.contentWindow.BMapGL 在頁面內的 #map 容器建立地圖；SDK 例項、定時器與 Worker 都屬於 iframe，移除 iframe 時由瀏覽器回收
 * @returns 頁面 HTML；Key 未配置時返回空字串
 */
export const buildBaiduMapFrameHtml = (): string => {
  const key = import.meta.env.VITE_BAIDU_MAP_KEY
  if (!key) {
    return ''
  }
  const sdkUrl = `https://api.map.baidu.com/api?v=1.0&amp;type=webgl&amp;ak=${encodeURIComponent(key)}&amp;callback=onSdkReady`
  return [
    '<!doctype html><html><head><meta charset="utf-8">',
    '<style>html,body,#map{width:100%;height:100%;margin:0;overflow:hidden}</style>',
    '</head><body><div id="map"></div><script>',
    `function onSdkReady() { parent.postMessage({ type: '${BAIDU_MAP_FRAME_READY}' }, '*'); }`,
    `</script><script src="${sdkUrl}"></script>`,
    '</body></html>'
  ].join('\n')
}
