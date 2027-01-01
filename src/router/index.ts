import type { App } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import { createRouter, createWebHistory } from 'vue-router'
import remainingRouter from './modules/remaining'
import { withBootstrapFailureGuard } from './bootstrapTarget'
import { restoreSocialRoute } from '@/utils/social'

// 使用 createWebHashHistory 時，需要先還原第三方登入回撥的目標路由，詳見 buildSocialRedirectUri() 說明
restoreSocialRoute()

// 建立路由例項
const router = createRouter({
  history: createWebHistory(import.meta.env.VITE_BASE_PATH), // createWebHashHistory URL帶#，createWebHistory URL不帶#
  strict: true,
  // 首次載入失敗時跳轉登入頁的守衛，見 bootstrapTarget.ts
  routes: withBootstrapFailureGuard(remainingRouter as RouteRecordRaw[]),
  scrollBehavior: () => {
    // 新開標籤時、返回標籤時，捲軸回到頂部，否則會保留上次標籤的滾動位置。
    const scrollbarWrap = document.querySelector('.v-layout-content-scrollbar .el-scrollbar__wrap')
    if (scrollbarWrap) {
      // scrollbarWrap.scrollTo({ left: 0, top: 0, behavior: 'auto' })
      scrollbarWrap.scrollTop = 0
    }
    return { left: 0, top: 0 }
  }
})

// 處理動態匯入失敗（如重新構建後 chunk 雜湊變化），自動跳轉到目標頁面
router.onError((error, to) => {
  // 守衛可能丟擲字串等非 Error 值，先確認 message 為字串，避免本處理器拋錯而中斷後續 onError 處理器
  const message = error?.message
  if (typeof message !== 'string') return
  if (
    message.includes('Failed to fetch dynamically imported module') ||
    message.includes('Importing a module script failed')
  ) {
    window.location.assign(to.fullPath)
  }
})

// 建立路由例項時註冊的全部靜態路由（登入、SSO、第三方登入、分享頁、業務詳情頁等）的路由名，重設時保留
const staticRouteNames = new Set(router.getRoutes().map((route) => route.name))

// 是否為初始靜態路由名：動態路由不能與之同名，否則 addRoute 會覆蓋、刪除靜態路由
export const isStaticRouteName = (name: string | symbol): boolean => staticRouteNames.has(name)

// 重設為初始靜態路由表：只移除之後動態註冊的路由
export const resetRouter = (): void => {
  router.getRoutes().forEach((route) => {
    const { name } = route
    if (name && !staticRouteNames.has(name)) {
      router.hasRoute(name) && router.removeRoute(name)
    }
  })
}

export const setupRouter = (app: App<Element>) => {
  app.use(router)
}

export default router
