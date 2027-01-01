// 輪播圖的渲染常量：渲染元件 widgetSlider.vue 和元件配置 designer/tools/configure/texts/widget-slider.ts 共用

export const SLIDER_IMAGE_COUNT = 6 // 圖片槽位個數（image1 ~ imageN）

// 本地預設圖片（public/ajreport/slider/ 下，隨前端釋出，不走外鏈）
const BASE = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/')
export const SLIDER_DEFAULT_IMAGES = [
  `${BASE}ajreport/slider/default-1.svg`,
  `${BASE}ajreport/slider/default-2.svg`
]

export const SLIDER_DEFAULT_INTERVAL = 2500 // 預設輪播時間（毫秒，同 superslide 的 interTime 預設值）
