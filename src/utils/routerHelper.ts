import type { RouteLocationNormalized, RouteMeta, Router, RouteRecordNormalized } from 'vue-router'
import { defineComponent, h } from 'vue'
import { createRouter, createWebHashHistory, RouteRecordRaw, RouterView } from 'vue-router'
import { isUrl } from '@/utils/is'
import { BACKEND_TITLE_SOURCE } from '@/utils/routeTitle'
import { cloneDeep, omit } from 'lodash-es'
import {
  getDynamicPathParamNames,
  getExternalRoutePath,
  parseExternalRouteLocation,
  splitDynamicRouteParams,
  splitRoutePath
} from '@/utils/routeParams'

// AJ 報表的設計器、檢視器、匿名分享頁走 remaining.ts 的靜態路由，它們內部的近百個元件不會作為選單頁面被解析；
// 排除後不進入這張按路徑查詢頁面的對映表，避免首屏入口隨之變大
const modules = import.meta.glob([
  '../views/**/*.{vue,tsx}',
  '!../views/report/ajreport/dashboard/{designer,viewer,components}/**',
  '!../views/report/ajreport/excel/{designer,viewer,components}/**',
  '!../views/report/ajreport/share/link/**'
])

/**
 * 按檢視路徑（相對 src/views，可帶前導 /、可帶副檔名）查詢元件模組的鍵：
 * 先精確匹配 .vue、.tsx 檔案，未命中再按原有的包含規則匹配。
 * 精確優先，避免 oa/leave/index 這類路徑先命中字尾相同的 bpm/oa/leave/index.vue
 */
const resolveViewModuleKey = (
  viewPath: string,
  modulesKeys: string[] = Object.keys(modules)
): string | undefined => {
  const normalizedPath = viewPath.replace(/^\/+/, '')
  const exactKey = [
    `../views/${normalizedPath}`,
    `../views/${normalizedPath}.vue`,
    `../views/${normalizedPath}.tsx`
  ].find((key) => key in modules)
  return exactKey ?? modulesKeys.find((key) => key.includes(viewPath))
}

/**
 * 註冊一個非同步元件
 * @param componentPath 例:/bpm/oa/leave/detail
 */
export const registerComponent = (componentPath: string) => {
  const key = resolveViewModuleKey(componentPath)
  if (key) {
    // 使用非同步元件的方式來動態載入元件
    // @ts-ignore
    return defineAsyncComponent(modules[key])
  }
}
/* Layout */
export const Layout = () => import('@/layout/Layout.vue')

// 巢狀動態目錄只需要透傳子路由；不能再次渲染完整 Layout，否則內容區會重複出現頂部欄和側邊欄。
// vue-router 5 對 component 更嚴格，這裡必須返回帶 render 的真實元件，不能只返回 { name: 'ParentLayout' }。
const ParentLayout = defineComponent({
  name: 'ParentLayout',
  setup() {
    return () => h(RouterView)
  }
})

export const getParentLayout = () => ParentLayout

export const IFrameView = () => import('@/views/IFrame/index.vue')

// 按照路由中meta下的rank等級升序來排序路由
export const ascending = (arr: any[]) => {
  arr.forEach((v) => {
    if (v?.meta?.rank === null) v.meta.rank = undefined
    if (v?.meta?.rank === 0) {
      if (v.name !== 'home' && v.path !== '/') {
        console.warn('rank only the home page can be 0')
      }
    }
  })
  return arr.sort((a: { meta: { rank: number } }, b: { meta: { rank: number } }) => {
    return a?.meta?.rank - b?.meta?.rank
  })
}

export const getRawRoute = (route: RouteLocationNormalized): RouteLocationNormalized => {
  if (!route) return route
  const { matched, ...opt } = route
  return {
    ...opt,
    matched: (matched
      ? matched.map((item) => ({
          meta: item.meta,
          name: item.name,
          path: item.path
        }))
      : undefined) as RouteRecordNormalized[]
  }
}

/**
 * 查詢後端選單對應的檢視元件：後端傳了 component 時按 component 匹配（精確路徑優先，未命中再模糊包含），
 * 未傳時按 path 匹配（模糊包含，規則同原邏輯）。
 * 找不到時輸出診斷，仍返回 undefined，不阻斷路由註冊與登入；
 * 構建時去除 console（VITE_DROP_CONSOLE）的環境看不到該日誌
 */
const findViewComponent = (route: AppCustomRouteRecordRaw, modulesRoutesKeys: string[]) => {
  const key = route?.component
    ? resolveViewModuleKey(route.component, modulesRoutesKeys)
    : modulesRoutesKeys.find((ev) => ev.includes(route.path))
  if (!key) {
    const component = route.component || '未配置，按 path 匹配'
    console.error(
      `[選單路由] 未找到選單「${route.name}」的檢視元件（path: ${route.path}，component: ${component}），` +
        '請在 src/views 下建立對應的 .vue 或 .tsx 檔案'
    )
    return undefined
  }
  return modules[key]
}

// 後端控制路由生成
export const generateRoute = (routes: AppCustomRouteRecordRaw[]): AppRouteRecordRaw[] => {
  const res: AppRouteRecordRaw[] = []
  const modulesRoutesKeys = Object.keys(modules)
  for (const route of routes) {
    const componentRoute = splitRoutePath(route.component)
    const pathRoute = isUrl(route.path)
      ? parseExternalRouteLocation(route.path)
      : splitRoutePath(route.path)
    if (componentRoute.path) {
      route.component = componentRoute.path
    }
    if (pathRoute.path) {
      route.path = pathRoute.path
    }
    // 1. 生成 meta 選單後設資料
    const meta = {
      title: route.name,
      // 標記 title 為後端選單原文，展示時不按語言 key 翻譯（見 getRouteTitle）
      titleSource: BACKEND_TITLE_SOURCE,
      icon: route.icon,
      hidden: !route.visible,
      noCache: !route.keepAlive,
      alwaysShow:
        route.children &&
        route.children.length > 0 &&
        (route.alwaysShow !== undefined ? route.alwaysShow : true)
    } as any
    // 後端 MenuDO.component 或 path 可透過 ?/# 攜帶選單引數，對齊 vben 的 meta.query/hash/params 行為。
    const routeQuery = {
      ...((route.meta?.query as Record<string, any> | undefined) || {}),
      ...(pathRoute.query || {}),
      ...(componentRoute.query || {})
    }
    const routeParams = splitDynamicRouteParams(pathRoute.path || route.path, routeQuery)
    const metaParams = {
      ...((route.meta?.params as Record<string, any> | undefined) || {}),
      ...(routeParams.params || {})
    }
    if (routeParams.query) {
      meta.query = routeParams.query
    }
    if (Object.keys(metaParams).length) {
      meta.params = metaParams
    }
    if (route.meta?.hash || pathRoute.hash || componentRoute.hash) {
      meta.hash = componentRoute.hash || pathRoute.hash || route.meta.hash
    }

    // 2. 生成 data（AppRouteRecordRaw）
    // 路由地址轉首字母大寫駝峰，作為路由名稱，適配keepAlive
    let data: AppRouteRecordRaw = {
      path: route.path,
      name:
        route.componentName && route.componentName.length > 0
          ? route.componentName
          : toCamelCase(route.path, true),
      redirect: route.redirect,
      meta: meta
    }
    //處理頂級非目錄路由
    if (!route.children && Number(route.parentId) === 0 && route.component) {
      data.component = Layout
      data.meta = {
        hidden: meta.hidden
      }
      data.name = toCamelCase(route.path, true) + 'Parent'
      data.redirect = ''
      meta.alwaysShow = true
      const childrenData: AppRouteRecordRaw = {
        path: '',
        name:
          route.componentName && route.componentName.length > 0
            ? route.componentName
            : toCamelCase(route.path, true),
        redirect: route.redirect,
        meta: meta
      }
      childrenData.component = findViewComponent(route, modulesRoutesKeys)
      data.children = [childrenData]
    } else {
      // 目錄
      if (route.children?.length) {
        // 頂級目錄承載後台整體框架；非頂級目錄只作為 router-view 佔位，避免多級選單巢狀 Layout。
        data.component = Number(route.parentId) === 0 ? Layout : getParentLayout()
        data.redirect = getRedirect(route.path, route.children)
        // 外鏈
      } else if (isUrl(route.path)) {
        const externalPath = getExternalRoutePath(route.id, data.name)
        const externalChild = {
          ...data,
          path: '',
          component: IFrameView,
          meta: {
            ...meta,
            iframeSrc: pathRoute.path,
            ...(pathRoute.iframe ? {} : { link: route.path })
          }
        } as AppRouteRecordRaw
        data = {
          path: externalPath,
          name: `${data.name}ExternalParent`,
          component: Layout,
          meta: {
            ...meta,
            ...(pathRoute.iframe ? { iframeSrc: pathRoute.path } : { link: route.path })
          },
          children: [externalChild]
        } as AppRouteRecordRaw
        // 選單
      } else {
        // 對後端傳component元件路徑和不傳做相容（如果後端傳component元件路徑，那麼path可以隨便寫，如果不傳，component元件路徑會根path保持一致）
        data.component = findViewComponent(route, modulesRoutesKeys)
      }
      if (route.children) {
        data.children = generateRoute(route.children)
        // Vue Router 要求路由 name 全域性唯一；後端選單可能生成父子同名，例如 /mall/trade/delivery/express。
        // 父級只有一個同名預設頁時才摺疊；存在兄弟節點時必須保留子選單，例如商城裝修下的裝修範本。
        const sameNameChild = findDescendantRouteByName(data.children, data.name)
        if (sameNameChild) {
          data.name = `${data.name}Parent`
          if (
            data.children.length === 1 &&
            data.children[0] === sameNameChild &&
            !sameNameChild.children?.length &&
            sameNameChild.component
          ) {
            // 只有單一預設頁才摺疊到父路由，避免父子同名且不影響多子選單展示。
            const remainingChildren = removeDescendantRoute(data.children, sameNameChild)
            data.component = sameNameChild.component
            data.redirect = sameNameChild.redirect
            data.children = remainingChildren
            data.meta = {
              ...data.meta,
              alwaysShow: remainingChildren.length > 0 ? data.meta.alwaysShow : false
            }
          }
        }
        // getRedirect 遇到 children 預設 / null 的葉子（後端葉子的常見形態）時不生成 redirect；
        // 此時對絕對路徑、可見且無 query / params / hash 的目錄，按已生成的子路由補充預設跳轉
        if (
          data.redirect === undefined &&
          data.children?.length &&
          data.path.startsWith('/') &&
          isPlainRouteMeta(data.meta)
        ) {
          data.redirect = getDefaultRedirect(data.path, data.children)
        }
      }
    }
    res.push(data as AppRouteRecordRaw)
  }
  return res
}

/**
 * 在已生成的子路由樹裡查詢第一個同名後代路由。
 *
 * vue-router 5 要求 name 全域性唯一；後端選單可能生成“父目錄”和“預設子頁面”同名的結構。
 * 呼叫方會用返回的同名葉子節點做摺疊處理，所以這裡返回原始節點引用，供 removeDescendantRoute 精確移除。
 */
const findDescendantRouteByName = (
  routes: AppRouteRecordRaw[] | undefined,
  name: string
): AppRouteRecordRaw | undefined => {
  for (const route of routes || []) {
    if (route.name === name) {
      return route
    }
    const child = findDescendantRouteByName(route.children, name)
    if (child) {
      return child
    }
  }
}

/**
 * 從路由樹中移除指定節點，並保留其它兄弟節點和子樹。
 *
 * target 來自 findDescendantRouteByName，和 routes 屬於同一棵物件樹，因此可以用引用相等精確定位。
 * 不按 name 刪除，是為了避免誤刪其它層級裡可能同名但不應該摺疊的節點。
 */
const removeDescendantRoute = (
  routes: AppRouteRecordRaw[] | undefined,
  target: AppRouteRecordRaw
): AppRouteRecordRaw[] => {
  return (routes || []).flatMap((route) => {
    if (route === target) {
      return []
    }
    if (!route.children?.length) {
      return [route]
    }
    return [
      {
        ...route,
        children: removeDescendantRoute(route.children, target)
      }
    ]
  })
}

export const getRedirect = (parentPath: string, children: AppCustomRouteRecordRaw[]) => {
  if (!children || children.length == 0) {
    return parentPath
  }
  const path = generateRoutePath(parentPath, children[0].path)
  // 遞迴子節點
  if (children[0].children) return getRedirect(path, children[0].children)
}

/**
 * 目錄的預設跳轉（getRedirect 未生成時使用），基於 generateRoute 已生成的子路由沿首個子路由向下查詢。
 *
 * 只有葉子是生成後實際存在的靜態頁面才返回其完整路徑，否則返回 undefined，保持選單等使用方原有的 fallback：
 * 每層須可見、為站內相對路徑（外鏈已生成為絕對路徑的獨立父路由），meta 中無 query / params / hash
 * （包含 path / component 攜帶的 ?、#）；葉子須有頁面元件、無顯式 redirect，完整路徑無動態引數。
 * 同名摺疊後的節點（children 為 []，meta 沿用父目錄、不含原子節點的 hidden / query / hash）不作為預設跳轉，
 * 後端 children 預設 / null 的普通葉子生成後沒有 children
 */
const getDefaultRedirect = (
  parentPath: string,
  children: AppRouteRecordRaw[] | undefined
): string | undefined => {
  const child = children?.[0]
  if (
    !child ||
    !child.path ||
    child.path.startsWith('/') ||
    isUrl(child.path) ||
    !isPlainRouteMeta(child.meta)
  ) {
    return undefined
  }
  const path = generateRoutePath(parentPath, child.path)
  if (child.children?.length) {
    return getDefaultRedirect(path, child.children)
  }
  if (
    child.children ||
    !child.component ||
    child.redirect ||
    getDynamicPathParamNames(path).length
  ) {
    return undefined
  }
  return path
}

// 可見，且無 query / params / hash（包含 path / component 攜帶的 ?、#）
const isPlainRouteMeta = (meta?: RouteMeta) => {
  return !meta?.hidden && !meta?.query && !meta?.params && !meta?.hash
}
const generateRoutePath = (parentPath: string, path: string) => {
  // 與 pathResolve 一致：以 / 開頭的子路由由 vue-router 按絕對路徑註冊，預設跳轉不拼接父路徑
  if (path.startsWith('/')) {
    return path
  }
  if (parentPath.endsWith('/')) {
    parentPath = parentPath.slice(0, -1) // 移除預設的 /
  }
  if (!path.startsWith('/')) {
    path = '/' + path
  }
  return parentPath + path
}
export const pathResolve = (parentPath: string, path: string) => {
  if (isUrl(path)) return path
  if (!path) return parentPath // 修復 path 為空時返回 parentPath，避免拼接出錯 https://t.zsxq.com/QVr6b
  // 以 / 開頭的子路由由 vue-router 按絕對路徑註冊，不拼接父路徑，選單索引、麵包屑等與註冊路徑一致；
  // 不做 trim：註冊路徑保留原始空白，選單側單獨 trim 會與註冊路徑不一致
  if (path.startsWith('/')) return path.replace(/\/+/g, '/')
  return `${parentPath}/${path}`.replace(/\/+/g, '/')
}

// 路由降級
export const flatMultiLevelRoutes = (routes: AppRouteRecordRaw[]) => {
  const modules: AppRouteRecordRaw[] = cloneDeep(routes)
  for (let index = 0; index < modules.length; index++) {
    const route = modules[index]
    if (!isMultipleRoute(route)) {
      continue
    }
    promoteRouteLevel(route)
  }
  return modules
}

// 層級是否大於2
const isMultipleRoute = (route: AppRouteRecordRaw) => {
  if (!route || !Reflect.has(route, 'children') || !route.children?.length) {
    return false
  }

  const children = route.children

  let flag = false
  for (let index = 0; index < children.length; index++) {
    const child = children[index]
    if (child.children?.length) {
      flag = true
      break
    }
  }
  return flag
}

// 生成二級路由
const promoteRouteLevel = (route: AppRouteRecordRaw) => {
  let router: Router | null = createRouter({
    routes: [route as RouteRecordRaw],
    history: createWebHashHistory()
  })

  const routes = router.getRoutes()
  addToChildren(routes, route.children || [], route)
  router = null

  route.children = route.children?.map((item) => omit(item, 'children'))
}

// 新增所有子選單
const addToChildren = (
  routes: RouteRecordNormalized[],
  children: AppRouteRecordRaw[],
  routeModule: AppRouteRecordRaw
) => {
  for (let index = 0; index < children.length; index++) {
    const child = children[index]
    const route = routes.find((item) => item.name === child.name)
    if (!route) {
      continue
    }
    routeModule.children = routeModule.children || []
    if (!routeModule.children.find((item) => item.name === route.name)) {
      routeModule.children?.push(route as unknown as AppRouteRecordRaw)
    }
    if (child.children?.length) {
      addToChildren(routes, child.children, routeModule)
    }
  }
}
const toCamelCase = (str: string, upperCaseFirst: boolean) => {
  str = (str || '')
    .replace(/-(.)/g, function (group1: string) {
      return group1.toUpperCase()
    })
    .replaceAll('-', '')

  if (upperCaseFirst && str) {
    str = str.charAt(0).toUpperCase() + str.slice(1)
  }

  return str
}
