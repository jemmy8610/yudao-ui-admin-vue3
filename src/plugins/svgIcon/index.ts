import 'virtual:svg-icons-register'

import { addCollection, iconLoaded } from '@iconify/vue'
import { collections, offline } from 'virtual:offline-icons'
import epIcons from '@iconify/json/json/ep.json'
import faIcons from '@iconify/json/json/fa.json'
import faSolidIcons from '@iconify/json/json/fa-solid.json'

addCollection(epIcons)
addCollection(faIcons)
addCollection(faSolidIcons)

// 離線圖示（VITE_USE_ONLINE_ICON=false）：構建期按原始碼字面量與 VITE_OFFLINE_ICONS 生成的子集，
// 在首次渲染前同步註冊；線上模式下為空，圖示仍按需請求 Iconify API
collections.forEach((collection) => addCollection(collection))

// 是否為離線圖示模式
export const isOfflineIcon = offline

// 圖示資料是否已註冊（含別名）；離線模式下未註冊的圖示不能交給 IconifyIcon，否則會請求 Iconify API
export const isIconAvailable = (name?: string) => !!name && iconLoaded(name)

const warnedIcons = new Set<string>()

// 離線模式缺少圖示時，開發環境每個名稱只提示一次
export const warnUnavailableIcon = (name?: string) => {
  if (!import.meta.env.DEV || !name || warnedIcons.has(name)) return
  warnedIcons.add(name)
  console.warn(
    `[Icon] 離線圖示模式未包含圖示 "${name}"：請在原始碼中以字面量引用，或加入 VITE_OFFLINE_ICONS 後重新構建`
  )
}
