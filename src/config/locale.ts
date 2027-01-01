// 語言登入檔：支援的語言、顯示名稱、i18n 語言包與 Element Plus 語言物件的唯一來源。
// 新增語言時在這裡登記；全域性 LocaleType 由此推導，useTimeAgo 等按語言配置的詞表會在型別檢查時提示補齊
// 支援的語言包體積很小，靜態引入後切換語言無需再按需載入 chunk（避免載入失敗觸發整頁重新整理、丟失未儲存的輸入）
import zhCNMessages from '@/locales/zh-CN'
import enMessages from '@/locales/en'
import zhTWElement from 'element-plus/es/locale/lang/zh-tw'
import enElement from 'element-plus/es/locale/lang/en'

export const localeRegistry = {
  'zh-CN': {
    label: '繁體中文',
    messages: zhCNMessages,
    elementLocale: zhTWElement
  },
  en: {
    label: 'English',
    messages: enMessages,
    elementLocale: enElement
  }
} as const

export type LocaleCode = keyof typeof localeRegistry

// 預設語言，也是 i18n 缺失文案時的回退語言
export const DEFAULT_LOCALE: LocaleCode = 'zh-CN'

// 只認登入檔自身登記的語言：`in` 會沿原型鏈把 'toString'、'constructor' 等判為合法；
// 非字串（null、數字、物件等）與原型鏈上的鍵一律返回 false
export const isLocale = (value: unknown): value is LocaleCode =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(localeRegistry, value)

export const localeOptions = (Object.keys(localeRegistry) as LocaleCode[]).map((value) => ({
  value,
  label: localeRegistry[value].label
}))

export const localeMessages = Object.fromEntries(
  (Object.keys(localeRegistry) as LocaleCode[]).map((locale) => [
    locale,
    localeRegistry[locale].messages
  ])
)
