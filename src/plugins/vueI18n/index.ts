import type { App } from 'vue'
import { createI18n } from 'vue-i18n'
import { useLocaleStoreWithOut } from '@/store/modules/locale'
// 語言包與預設語言取自語言登入檔；語言包仍為靜態引入，切換語言無需載入 chunk
import { DEFAULT_LOCALE, localeMessages } from '@/config/locale'

const createAppI18n = (locale: LocaleType) =>
  createI18n({
    legacy: false,
    locale,
    // 目前語言缺失的文案回退到預設語言顯示，而不是顯示原始 key
    fallbackLocale: DEFAULT_LOCALE,
    messages: localeMessages,
    missingWarn: false,
    // 回退到預設語言時不告警
    fallbackWarn: false
  })

// 組合式 i18n 例項，供 @/hooks/web/useI18n、useLocale 在元件外使用
export let i18n: ReturnType<typeof createAppI18n>

// 語言包為靜態引入，安裝過程無非同步步驟，同步執行
export const setupI18n = (app: App<Element>) => {
  const localeStore = useLocaleStoreWithOut()
  const lang = localeStore.getCurrentLocale.lang

  // 寫回規範化後的語言：快取值不受支援時 store 已回退預設語言，這裡同步快取與 Element Plus 語言物件
  localeStore.setCurrentLocale({ lang })
  document.documentElement.lang = lang

  i18n = createAppI18n(lang)
  app.use(i18n)
}
