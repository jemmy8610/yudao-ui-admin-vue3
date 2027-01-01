/**
 * 通用入場動效：每個元件的「入場動畫」配置（setup.entranceType、entranceDuration、entranceDelay、entranceLoop），
 * 由檢視器（後臺預覽、匿名分享共用）和設計器套在元件根元素上（class + style 透傳），動畫本身是 CSS 關鍵幀（見 styles/entrance.scss）。
 *
 * 何時播放：
 * - 檢視器：開啟大屏（含切換大屏）後第一次渲染時播放一次；定時重新整理重建元件時不再播放，避免每次重新整理整屏閃一遍。
 *   開啟「迴圈播放」的元件一直往復播放，重新整理後照常
 * - 設計器：改入場動畫配置時播放一次作為預覽（迴圈也只播一遍），開啟、拖動、縮放時不播放
 * 系統開啟「減少動態效果」（prefers-reduced-motion: reduce）時不播放，元件直接顯示。
 * 舊大屏、新元件預設為無動畫，顯示與原來相同
 */
import type { WidgetOptionGroup } from '@/views/report/ajreport/dashboard/designer/tools/types'
import '../../styles/entrance.scss'

export const AJ_ENTRANCE_OPTIONS = [
  { code: 'none', name: '無' },
  { code: 'fade', name: '淡入' },
  { code: 'zoom', name: '放大進入' },
  { code: 'bounce', name: '彈跳放大' },
  { code: 'slide-up', name: '自下而上' },
  { code: 'slide-down', name: '自上而下' },
  { code: 'slide-left', name: '自右向左' },
  { code: 'slide-right', name: '自左向右' }
] // 動畫型別：code 與關鍵幀 aj-entrance-<code> 對應

const ENTRANCE_CODES = new Set(
  AJ_ENTRANCE_OPTIONS.map((item) => item.code).filter((code) => code !== 'none')
)

export const AJ_ENTRANCE_DURATION = 800 // 預設時長、時長與延遲的取值範圍（毫秒）
const MIN_DURATION = 100
const MAX_DURATION = 10000
const MAX_DELAY = 60000

/** 配置面板的「入場動畫」分組；每個元件定義在 widgetDefinitions 裡統一追加 */
export const entranceGroup = (): WidgetOptionGroup => ({
  name: '入場動畫',
  list: [
    {
      type: 'el-select',
      label: '動畫效果',
      name: 'entranceType',
      required: false,
      selectOptions: AJ_ENTRANCE_OPTIONS,
      value: 'none'
    },
    {
      type: 'el-input-number',
      label: '時長(毫秒)',
      name: 'entranceDuration',
      required: false,
      value: AJ_ENTRANCE_DURATION,
      options: { min: MIN_DURATION, max: MAX_DURATION }
    },
    {
      type: 'el-input-number',
      label: '延遲(毫秒)',
      name: 'entranceDelay',
      required: false,
      value: 0,
      options: { min: 0, max: MAX_DELAY }
    },
    // 迴圈：入場效果往復播放（進入、退回、再進入），適合需要持續吸引注意的元件
    { type: 'el-switch', label: '迴圈播放', name: 'entranceLoop', required: false, value: false }
  ]
})

/** 轉成數字並限制在 min～max 之間，空值或非數字時取 fallback */
const clamp = (value: unknown, min: number, max: number, fallback: number) => {
  const num = Number(value)
  if (value === '' || value === null || value === undefined || !Number.isFinite(num)) {
    return fallback
  }
  return Math.min(Math.max(num, min), max)
}

/** 儲存的入場配置（不合法的型別按無動畫） */
export interface AjEntranceConfig {
  type: string
  duration: number
  delay: number
  loop: boolean
}

/** 讀取元件的入場動畫配置，型別不合法時為 null */
export const getEntranceConfig = (setup?: Record<string, any> | null): AjEntranceConfig | null => {
  const type = setup?.entranceType
  if (typeof type !== 'string' || !ENTRANCE_CODES.has(type)) {
    return null
  }
  return {
    type,
    duration: clamp(setup!.entranceDuration, MIN_DURATION, MAX_DURATION, AJ_ENTRANCE_DURATION),
    delay: clamp(setup!.entranceDelay, 0, MAX_DELAY, 0),
    loop: setup!.entranceLoop === true
  }
}

/**
 * 套在元件根元素上的 class 和 style；不播放時返回空物件（不加任何屬性，元件與原來相同）。
 * once：只播一遍（設計器預覽），迴圈配置也忽略
 */
export const getEntranceBinding = (
  config: AjEntranceConfig | null,
  play: boolean,
  once = false
): { class?: string[]; style?: Record<string, string> } => {
  if (!config || !play) {
    return {}
  }
  const loop = config.loop && !once
  return {
    class: ['aj-entrance', `aj-entrance-${config.type}`],
    style: {
      animationDuration: `${config.duration}ms`,
      animationDelay: `${config.delay}ms`,
      animationIterationCount: loop ? 'infinite' : '1',
      animationDirection: loop ? 'alternate' : 'normal'
    }
  }
}
