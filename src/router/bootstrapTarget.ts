import type {
  NavigationGuardWithThis,
  RouteLocationNormalized,
  RouteLocationRaw,
  RouteRecordRaw
} from 'vue-router'

// 等待首次載入（使用者資訊、選單路由）的導航在載入結束後要跳轉的目標，按導航的目標路由物件區分。
// failed 為 true 表示載入失敗、跳轉登入頁，否則為載入成功後回到原目標
const bootstrapTargets = new WeakMap<
  RouteLocationNormalized,
  { location: RouteLocationRaw; failed: boolean }
>()

export const setBootstrapTarget = (
  to: RouteLocationNormalized,
  location: RouteLocationRaw,
  failed: boolean
) => {
  bootstrapTargets.set(to, { location, failed })
}

// 取出並移除導航的跳轉目標；onlyFailed 時只取載入失敗的目標，載入成功的目標留給 beforeResolve
export const consumeBootstrapTarget = (
  to: RouteLocationNormalized,
  onlyFailed = false
): RouteLocationRaw | undefined => {
  const target = bootstrapTargets.get(to)
  if (!target || (onlyFailed && !target.failed)) return
  bootstrapTargets.delete(to)
  return target.location
}

// 載入失敗時儘早跳轉登入頁：路由記錄的 beforeEnter 在 Vue Router 對 beforeEach 等守衛的取消檢查之後、
// 載入目標頁面元件之前執行，已被新導航取代的舊導航走不到這裡；也不會先載入原目標的懶載入頁面，
// 避免該頁面載入失敗時中斷跳轉、丟失登入頁的 redirect。沒有新進入的路由記錄時由 beforeResolve 跳轉
const bootstrapFailureGuard: NavigationGuardWithThis<undefined> = (to) => {
  return consumeBootstrapTarget(to, true)
}

// 為路由及其各級子路由加上 bootstrapFailureGuard，排在原有 beforeEnter 之前，原有守衛保持不變。
// 返回新的路由物件，不修改傳入的路由（靜態路由模組還用於生成選單）
export const withBootstrapFailureGuard = (routes: RouteRecordRaw[]): RouteRecordRaw[] => {
  return routes.map((route) => {
    const { beforeEnter, children } = route
    const guards = beforeEnter ? (Array.isArray(beforeEnter) ? beforeEnter : [beforeEnter]) : []
    return {
      ...route,
      beforeEnter: [bootstrapFailureGuard, ...guards],
      ...(children ? { children: withBootstrapFailureGuard(children) } : {})
    } as RouteRecordRaw
  })
}
