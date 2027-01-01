/**
 * 影片元件（widgetVideo）的 HLS 直播流（.m3u8，上游 I41XNA）播放。
 * 一律按需動態載入宿主已有的 video.js 8，由其內建的 http-streaming（VHS）選擇播放方式：
 * - 非 Safari（Chrome、Edge、Firefox）且支援 MSE 時用 MSE 播放（VHS 預設 overrideNative）。
 *   不能只看 canPlayType：新版 Chrome 對 application/vnd.apple.mpegurl 也返回非空，但原生播放實測 MediaError 4、不前進
 * - Safari、iOS，或沒有 MSE 時，退回 video.js 的原生 HLS（Html5 tech 直接播 .m3u8）
 * 只在大屏裡真的出現 .m3u8 地址時才下載 video.js，不進首屏。
 * FLV（.flv，監控影片元件 widgetVideoMonitor）仍由 mpegts.js 播放，不經過這裡。
 * RTSP 瀏覽器不能直接播放，需要流媒體服務轉成 HLS / HTTP-FLV / WebRTC 後填轉換後的地址
 */

/** 地址是否為 HLS 播放列表：第一個 ? 或 # 之前的路徑以 .m3u8 結尾（忽略查詢引數和錨點） */
export const isHlsUrl = (url: unknown): url is string =>
  typeof url === 'string' && /^[^?#]*\.m3u8(?:[?#]|$)/i.test(url.trim())

/** 播放引數：同影片元件的「迴圈播放」「自動播放(靜音)」 */
export interface HlsOptions {
  loop?: boolean
  autoplay?: boolean
  onMode?: (mode: 'mse' | 'native') => void // 開始載入時回報實際播放方式：mse（VHS）或 native（瀏覽器原生），便於排查和驗收
}

/**
 * 在 host 裡建立播放器播放 HLS 地址，返回銷燬函式（換地址、元件解除安裝時呼叫）。
 * video.js 會改寫所掛元素的 DOM，這裡在 host 內自建 video 元素交給它，不碰 Vue 管理的節點
 *
 * @param host 播放器容器（Vue 只渲染這個空容器）
 * @param url .m3u8 地址
 * @param options 迴圈、自動播放
 */
export const mountHlsPlayer = async (
  host: HTMLElement,
  url: string,
  options: HlsOptions
): Promise<() => void> => {
  const [mod] = await Promise.all([import('video.js'), import('video.js/dist/video-js.css')])
  const videojs = mod.default
  const video = document.createElement('video')
  video.className = 'video-js'
  video.playsInline = true
  host.appendChild(video)
  const player = videojs(video, {
    controls: true,
    autoplay: options.autoplay ? 'muted' : false, // 瀏覽器只允許靜音自動播放，同原來的影片元件
    loop: !!options.loop,
    muted: !!options.autoplay,
    liveui: true,
    fill: true,
    sources: [{ src: url, type: 'application/x-mpegURL' }]
  })
  // VHS 接管時 tech 上有 vhs（MSE），否則為 Html5 tech 原生播放
  player.on('loadstart', () => options.onMode?.((player.tech(true) as any)?.vhs ? 'mse' : 'native'))
  return () => player.dispose()
}
