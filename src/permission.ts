import router, { isStaticRouteName } from './router'
import {
  consumeBootstrapTarget,
  setBootstrapTarget,
  withBootstrapFailureGuard
} from './router/bootstrapTarget'
import { createRouterMatcher, isNavigationFailure, NavigationFailureType } from 'vue-router'
import type { RouteLocationNormalized, RouteRecordRaw } from 'vue-router'
import { isRelogin } from '@/config/axios/service'
import { getAccessToken, removeToken } from '@/utils/auth'
import { deleteUserCache } from '@/hooks/web/useCache'
import { useTitle } from '@/hooks/web/useTitle'
import { useNProgress } from '@/hooks/web/useNProgress'
import { usePageLoading } from '@/hooks/web/usePageLoading'
import { useDictStoreWithOut } from '@/store/modules/dict'
import { getSessionEpoch, isCurrentSession, useUserStoreWithOut } from '@/store/modules/user'
import { usePermissionStoreWithOut } from '@/store/modules/permission'
import { isBackendTitle } from '@/utils/routeTitle'

const { start, done } = useNProgress()

const { loadStart, loadDone } = usePageLoading()

// 首次載入的結果：成功；失敗（已清理登入狀態）；過期（載入期間已登出，結果作廢，未改動任何狀態）
type BootstrapResult = 'success' | 'failed' | 'stale'

// 正在進行的首次載入（使用者資訊、生成選單路由、註冊動態路由）及其所屬會話。
// 只在同一會話內複用：登出後舊會話的載入仍可能在進行中，新會話不等待、不沿用它的結果
let bootstrapTask: { epoch: number; promise: Promise<BootstrapResult> } | undefined

// 收集輸入記錄（含各級子路由）的全部路由名
const collectRouteNames = (routes: RouteRecordRaw[], names: Set<string | symbol>) => {
  routes.forEach((route) => {
    if (route.name) names.add(route.name)
    if (route.children) collectRouteNames(route.children, names)
  })
}

// 在不影響 router 的臨時 matcher 中完整註冊整批動態路由（與之後實際註冊的是同一批記錄）：
// 路徑非法等會使 router.addRoute 註冊到一半時拋錯的問題在這裡暴露，此時 router 尚未改動。
// 同時檢查與初始靜態路由同名，避免 addRoute 覆蓋、刪除靜態路由（同名的動態路由按 vue-router 規則替換，不視為衝突）。
// 同名檢查遍歷輸入的全部原始記錄，而不是臨時 matcher 中最終保留的記錄：同名的父路由後註冊時會移除先註冊的父路由及其子路由，
// 被移除的子路由在 router 中註冊時仍會佔用其名稱，移除時再按名稱刪掉，與它同名的靜態路由也隨之失效
const validateRoutes = (routes: RouteRecordRaw[]): void => {
  const matcher = createRouterMatcher([], router.options)
  routes.forEach((route) => matcher.addRoute(route))
  const inputNames = new Set<string | symbol>()
  collectRouteNames(routes, inputNames)
  inputNames.forEach((name) => {
    if (isStaticRouteName(name)) {
      throw new Error(`動態路由與已註冊的路由同名：${String(name)}`)
    }
  })
}

// 首次載入，成功返回 success；失敗時清理登入狀態並返回 failed，由呼叫方跳轉登入頁（帶 redirect，重新登入後回到原目標）。
// 失敗處理在這裡只執行一次，並在 bootstrapTask 清空、下一次載入開始前完成，不會清掉之後載入的結果。
// 載入期間已登出（會話代號已變）時返回 stale：不寫入、不註冊、也不清理，避免清掉之後登入的使用者的登入狀態。
// 生成、註冊選單路由失敗時同樣跳轉登入頁，而不是拋錯停留：首次導航出錯會使 router.isReady() 拒絕，應用無法掛載
const bootstrap = async (epoch: number): Promise<BootstrapResult> => {
  const userStore = useUserStoreWithOut()
  const permissionStore = usePermissionStoreWithOut()
  isRelogin.show = true
  try {
    await userStore.setUserInfoAction()
  } catch {
    if (!isCurrentSession(epoch)) return 'stale'
    // 沒有使用者快取，且載入使用者資訊失敗時，清理本地登入狀態並跳轉登入頁，避免頁面一直 loading
    // 詳見 issue：https://gitee.com/yudaocode/yudao-ui-admin-vue3/issues/IBJ6SP
    removeToken()
    deleteUserCache()
    return 'failed'
  } finally {
    // 過期的載入不復位：新會話的載入可能正在進行，由它自己復位
    if (isCurrentSession(epoch)) isRelogin.show = false
  }
  // 寫入選單狀態前確認仍是目前會話；寫入之後再登出時，由 userStore.clearSession() 清空選單並重設路由
  if (!isCurrentSession(epoch)) return 'stale'
  const removeRoutes: (() => void)[] = []
  try {
    // 後端過濾選單
    await permissionStore.generateRoutes()
    if (!isCurrentSession(epoch)) return 'stale'
    // getAddRouters 每次讀取都會深複製，只讀取一次，保證預檢與註冊的是同一批記錄；
    // 與靜態路由一樣加上首次載入失敗時跳轉登入頁的守衛
    const routes = withBootstrapFailureGuard(
      permissionStore.getAddRouters as unknown as RouteRecordRaw[]
    )
    validateRoutes(routes)
    routes.forEach((route) => {
      removeRoutes.push(router.addRoute(route)) // 動態新增可存取路由表
    })
  } catch (error) {
    // 選單資料異常等導致生成、註冊失敗：撤銷本次已註冊的路由，清除使用者、選單狀態，避免被視為已載入。
    // 預檢失敗時 router 未改動；預檢透過後 addRoute 不會再因記錄本身拋錯，removeRoutes 僅作兜底
    console.error(error)
    removeRoutes.forEach((removeRoute) => removeRoute())
    if (!isCurrentSession(epoch)) return 'stale'
    permissionStore.$reset()
    userStore.resetState()
    removeToken()
    deleteUserCache()
    return 'failed'
  }
  return 'success'
}

// 路由不重定向白名單：未登入時按路徑放行；已登入時仍照常載入字典、使用者資訊和選單（如已登入訪問 /login 會回首頁）
const whiteList = [
  '/login',
  '/social-login',
  '/auth-redirect',
  '/bind',
  '/register',
  '/oauthLogin/gitee',
  '/pms/kb/document/share'
]

// 公開分享頁的靜態路由名：憑分享自身的訪問權杖開啟，與後台登入無關。無論是否有後台權杖都直接放行，
// 不載入後台字典、使用者資訊和選單，避免本地殘留的已失效後台權杖把訪客送去登入頁，或後台請求 401 彈出重新登入框擋住分享
const publicRouteNames = new Set<string | symbol>(['ReportAjShareLink'])

// 最近一次進入全域性前置守衛的目標路由，用於判斷出錯的導航是否仍是最新導航
let pendingTo: RouteLocationNormalized | undefined

// 路由載入前
router.beforeEach(async (to, from, next) => {
  pendingTo = to
  start()
  loadStart()
  if (to.name && publicRouteNames.has(to.name)) {
    next()
  } else if (getAccessToken()) {
    if (to.path === '/login') {
      next({ path: '/' })
    } else {
      const dictStore = useDictStoreWithOut()
      const userStore = useUserStoreWithOut()
      // 非同步載入字典
      // 另外，間接 issue：https://gitee.com/yudaocode/yudao-ui-admin-vue3/issues/ID9FLI
      if (!dictStore.getIsSetDict) {
        dictStore.setDictMap().then()
      }
      const epoch = getSessionEpoch()
      // 目前會話的載入進行中時，即使使用者資訊已寫入（選單路由尚未註冊），也等待同一次載入
      if (!userStore.getIsSetUser || bootstrapTask?.epoch === epoch) {
        const redirectPath = from.query.redirect
        // 修復跳轉時不帶引數的問題。與登入表單一致，只接受站內絕對路徑；相對、協議相對等無效值回退到目前目標
        const redirect =
          typeof redirectPath === 'string' &&
          redirectPath.startsWith('/') &&
          !redirectPath.startsWith('//')
            ? redirectPath
            : to.fullPath
        // 併發跳轉時，共用同一次載入，避免先後返回的成功、失敗結果互相覆蓋登入狀態
        if (!bootstrapTask || bootstrapTask.epoch !== epoch) {
          const promise: Promise<BootstrapResult> = bootstrap(epoch).finally(() => {
            if (bootstrapTask?.promise === promise) bootstrapTask = undefined
          })
          bootstrapTask = { epoch, promise }
        }
        const result = await bootstrapTask.promise
        // 不在這裡直接 next(目標)，而是放行後由路由記錄的 beforeEnter（失敗、過期時）或 beforeResolve 跳轉，見下方說明
        if (result === 'stale') {
          // 載入期間已登出：按跳轉時的目標重新進入守衛，由目前會話（未登入或新登入的使用者）決定去向。
          // 同樣延後到 Vue Router 的取消檢查之後：登出後已有新導航（如新使用者登入後的跳轉）時，本導航已被取代，
          // 不會再跳轉覆蓋新導航；沒有新導航（如首次載入期間登出）時照常跳轉，不中止導航，router.isReady() 仍能完成。
          // 按失敗目標登記，由 beforeEnter 提前取走，不先載入原目標的頁面元件
          setBootstrapTarget(to, redirect, true)
        } else if (result === 'failed') {
          setBootstrapTarget(to, `/login?redirect=${encodeURIComponent(redirect)}`, true)
        } else {
          // 動態路由註冊後按 URL 重新匹配，不沿用註冊前匹配到的路由名、引數；
          // 按 Vue Router 自身的規則解析，原樣保留無值、重複的 query 引數及已編碼的 hash
          const { path, query, hash } = router.resolve(redirect)
          setBootstrapTarget(to, { path, query, hash, replace: true }, false)
        }
        next()
      } else {
        next()
      }
    }
  } else {
    if (whiteList.some((path) => to.path === path || to.path.startsWith(`${path}/`))) {
      next()
    } else {
      next(`/login?redirect=${encodeURIComponent(to.fullPath)}`) // 否則全部重定向到登入頁
    }
  }
})

// 等待首次載入的導航在這裡才跳轉。若在 beforeEach 中直接 next(目標)，重定向先於 Vue Router 的取消檢查生效，
// 等待期間已被更新的導航（包括不經過 beforeEach 的重複導航）取代的舊導航會再次跳轉、覆蓋新導航。
// 放行 beforeEach 後，Vue Router 在每組守衛之後檢查導航是否已被取代：被取代的舊導航走不到這裡，以 cancelled 結束；
// 多個導航共用同一次載入時，只有最新的一個跳轉。跳轉後的導航沒有跳轉目標，不會重複跳轉。
// 載入失敗的目標通常已由路由記錄的 beforeEnter 提前取走（見 router/bootstrapTarget.ts），這裡處理載入成功、
// 以及沒有新進入的路由記錄（不執行 beforeEnter）時的失敗目標
router.beforeResolve((to) => consumeBootstrapTarget(to))

router.afterEach((to, _from, failure) => {
  // 舊導航被新導航取代（cancelled）時，若新導航已進入前置守衛，載入狀態由新導航結束，這裡不提前結束。
  // 其它失敗（中止、重複導航等）照常結束：重複導航不經過前置守衛，但它本身會取代進行中的導航
  if (isNavigationFailure(failure, NavigationFailureType.cancelled) && to !== pendingTo) return
  // 導航被中止、取消時，目前路由未變化，不更新標題
  if (!failure) {
    useTitle(to?.meta?.title as string, isBackendTitle(to?.meta))
  }
  done() // 結束Progress
  loadDone()
})

// 守衛拋錯、懶載入失敗時 Vue Router 不呼叫 afterEach，在這裡結束進度條和頁面載入狀態。
// 只處理最新導航的錯誤：被新導航取代後才出錯的舊導航不結束新導航的載入狀態。
// 動態匯入失敗的整頁重新整理由 router/index.ts 中先註冊的 onError 處理，這裡不影響
router.onError((_error, to) => {
  if (to !== pendingTo) return
  done()
  loadDone()
})
