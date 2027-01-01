import { useTimeAgo as useTimeAgoCore, UseTimeAgoMessages } from '@vueuse/core'
import { useLocaleStoreWithOut } from '@/store/modules/locale'

// 按語言登入檔的全部語言配置詞表：登入檔新增語言而這裡未補齊時，型別檢查會報錯
const TIME_AGO_MESSAGE_MAP: Record<LocaleType, UseTimeAgoMessages> = {
  'zh-CN': {
    justNow: '剛剛',
    invalid: '無效時間',
    past: (n) => (n.match(/\d/) ? `${n}前` : n),
    future: (n) => (n.match(/\d/) ? `${n}後` : n),
    month: (n, past) => (n === 1 ? (past ? '上個月' : '下個月') : `${n} 個月`),
    year: (n, past) => (n === 1 ? (past ? '去年' : '明年') : `${n} 年`),
    day: (n, past) => (n === 1 ? (past ? '昨天' : '明天') : `${n} 天`),
    week: (n, past) => (n === 1 ? (past ? '上週' : '下週') : `${n} 週`),
    hour: (n) => `${n} 小時`,
    minute: (n) => `${n} 分鐘`,
    second: (n) => `${n} 秒`
  },
  en: {
    justNow: 'just now',
    invalid: 'Invalid Date',
    past: (n) => (n.match(/\d/) ? `${n} ago` : n),
    future: (n) => (n.match(/\d/) ? `in ${n}` : n),
    month: (n, past) =>
      n === 1 ? (past ? 'last month' : 'next month') : `${n} month${n > 1 ? 's' : ''}`,
    year: (n, past) =>
      n === 1 ? (past ? 'last year' : 'next year') : `${n} year${n > 1 ? 's' : ''}`,
    day: (n, past) => (n === 1 ? (past ? 'yesterday' : 'tomorrow') : `${n} day${n > 1 ? 's' : ''}`),
    week: (n, past) =>
      n === 1 ? (past ? 'last week' : 'next week') : `${n} week${n > 1 ? 's' : ''}`,
    hour: (n) => `${n} hour${n > 1 ? 's' : ''}`,
    minute: (n) => `${n} minute${n > 1 ? 's' : ''}`,
    second: (n) => `${n} second${n > 1 ? 's' : ''}`
  }
}

export const useTimeAgo = (time: Date | number | string) => {
  const localeStore = useLocaleStoreWithOut()

  // 詞表隨無重新整理語言切換：VueUse 的 messages 不接受 ref，這裡用 getter，
  // 由其內部 computed 每次格式化時讀取目前語言並建立依賴，共用同一時鐘
  const timeAgo = useTimeAgoCore(time, {
    get messages() {
      return TIME_AGO_MESSAGE_MAP[localeStore.getCurrentLocale.lang]
    }
  })

  return timeAgo
}
