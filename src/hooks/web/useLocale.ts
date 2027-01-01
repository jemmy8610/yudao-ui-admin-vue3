import { i18n } from '@/plugins/vueI18n'
import { useLocaleStoreWithOut } from '@/store/modules/locale'

const setI18nLanguage = (locale: LocaleType) => {
  const localeStore = useLocaleStoreWithOut()

  // i18n 固定為組合式例項（legacy: false），直接設定 locale
  i18n.global.locale.value = locale
  localeStore.setCurrentLocale({
    lang: locale
  })
  document.documentElement.lang = locale
}

export const useLocale = () => {
  // Switching the language will change the locale of useI18n
  // And submit to configuration modification
  // 語言包已在 setupI18n 中靜態註冊，切換時同步生效，無需網路載入
  const changeLocale = (locale: LocaleType) => {
    if (locale === useLocaleStoreWithOut().getCurrentLocale.lang) return
    setI18nLanguage(locale)
  }

  return {
    changeLocale
  }
}
