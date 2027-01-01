// Element Plus 全量樣式：僅 VITE_USE_ALL_ELEMENT_PLUS_STYLE=true 時引入，否則為空模組；需早於專案樣式
import 'virtual:element-plus-style'

// 引入unocss css
import 'virtual:uno.css'

// 匯入全域性的svg圖示
import '@/plugins/svgIcon'

// 初始化多語言
import { setupI18n } from '@/plugins/vueI18n'

// 引入狀態管理
import { setupStore } from '@/store'

// 全域性元件
import { setupGlobCom } from '@/components'

// 引入 element-plus
import { setupElementPlus } from '@/plugins/elementPlus'

// 引入全域性樣式
import '@/styles/index.scss'

// 路由
import router, { setupRouter } from '@/router'

// 指令
import { setupAuth, setupMountedFocus } from '@/directives'

import { createApp } from 'vue'

import App from './App.vue'

import './permission'

import '@/plugins/tongji' // 百度統計
import Logger from '@/utils/Logger'

import VueDOMPurifyHTML from 'vue-dompurify-html' // 解決v-html 的安全隱患

import print from 'vue3-print-nb' // 列印外掛

// 處理 Vite 預載入模組失敗（如重新構建後 chunk 雜湊變化），自動重新整理頁面
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  window.location.reload()
})

// 建立例項
const setupAll = async () => {
  const app = createApp(App)

  setupI18n(app)

  setupStore(app)

  setupGlobCom(app)

  setupElementPlus(app)

  // form-create 改為在使用表單的頁面按需安裝（見 @/plugins/formCreate 的 useFormCreate），
  // 這裡提前宣告它全域性 mixin 中的 formCreateInject 屬性，避免已渲染過的元件將其透傳為 DOM 屬性
  // type: null、default: undefined 與原外掛 props: ['formCreateInject'] 一致，接受任意型別
  app.mixin({ props: { formCreateInject: { type: null, default: undefined } } })

  setupRouter(app)

  // directives 指令
  setupAuth(app)
  setupMountedFocus(app)

  await router.isReady()

  app.use(VueDOMPurifyHTML)

  // 列印
  app.use(print)

  app.mount('#app')
}

setupAll()

Logger.prettyPrimary(`歡迎使用`, import.meta.env.VITE_APP_TITLE)
