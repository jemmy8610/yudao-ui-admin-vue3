import type { NProgressOptions } from 'nprogress'
import NProgress from 'nprogress'
import 'nprogress/nprogress.css'

export const useNProgress = () => {
  NProgress.configure({ showSpinner: false } as NProgressOptions)

  // 進度條主題色只由 styles/index.scss 的 #nprogress 規則（var(--el-color-primary) !important）負責，
  // 隨主題色切換自動生效，這裡不再寫內聯顏色
  const start = () => {
    NProgress.start()
  }

  const done = () => {
    NProgress.done()
  }

  return {
    start,
    done
  }
}
