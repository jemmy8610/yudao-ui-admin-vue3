import type { RouteRecordRaw } from 'vue-router'
import { defineComponent } from 'vue'

/**
* redirect: noredirect        當設定 noredirect 的時候該路由在麵包屑導航中不可被點選
* name:'router-name'          設定路由的名字，一定要填寫不然使用<keep-alive>時會出現各種問題
* meta : {
    hidden: true              當設定 true 的時候該路由不會再側邊欄出現 如404，login等頁面(預設 false)

    alwaysShow: true          當你一個路由下面的 children 宣告的路由大於1個時，自動會變成巢狀的模式，
                              只有一個時，會將那個子路由當做根路由顯示在側邊欄，
                              若你想不管路由下面的 children 宣告的個數都顯示你的根路由，
                              你可以設定 alwaysShow: true，這樣它就會忽略之前定義的規則，
                              一直顯示根路由(預設 false)

    title: 'title'            設定該路由在側邊欄和麵包屑中展示的名字

    titleSuffix: '2'          當 path 和 title 重複時的字尾或備註

    icon: 'svg-name'          設定該路由的圖示

    noCache: true             如果設定為true，則不會被 <keep-alive> 快取(預設 false)

    viewKey: 'view-name'      設定穩定的頁面例項標識，路由地址變化時複用同一個元件例項

    breadcrumb: false         如果設定為false，則不會在breadcrumb麵包屑中顯示(預設 true)

    affix: true               如果設定為true，則會一直固定在tag項中(預設 false)

    noTagsView: true          如果設定為true，則不會出現在tag中(預設 false)

    activeMenu: '/home'  顯示高亮的路由路徑

    followAuth: '/home'  跟隨哪個路由進行許可權過濾

    canTo: true               設定為true即使hidden為true，也依然可以進行路由跳轉(預設 false)
  }
**/
interface RouteMetaCustom extends Record<string | number | symbol, unknown> {
  hidden?: boolean
  alwaysShow?: boolean
  title?: string
  titleSuffix?: string
  icon?: string
  noCache?: boolean
  viewKey?: string
  breadcrumb?: boolean
  affix?: boolean
  activeMenu?: string
  noTagsView?: boolean
  followAuth?: string
  canTo?: boolean
  hash?: string
  iframeSrc?: string
  link?: string
  params?: Recordable
  query?: Recordable
}

declare module 'vue-router' {
  interface RouteMeta extends RouteMetaCustom {}
}

type Component<T = any> =
  ReturnType<typeof defineComponent> | (() => Promise<typeof import('*.vue')>) | (() => Promise<T>)

// RouteRecordRaw 為聯合型別，Omit 後 component/children 仍為 vue-router 的型別，
// 與下方自定義的 component（含 string）、children（自定義記錄陣列）不相容，需一併排除
declare global {
  interface AppRouteRecordRaw extends Omit<RouteRecordRaw, 'meta' | 'component' | 'children'> {
    name: string
    meta: RouteMetaCustom
    component?: Component | string
    children?: AppRouteRecordRaw[]
    props?: Recordable
    fullPath?: string
    keepAlive?: boolean
  }

  interface AppCustomRouteRecordRaw extends Omit<
    RouteRecordRaw,
    'meta' | 'component' | 'children'
  > {
    icon: any
    name: string
    meta: RouteMetaCustom
    component: string
    componentName?: string
    id?: number | string
    path: string
    redirect?: string
    children?: AppCustomRouteRecordRaw[]
    keepAlive?: boolean
    visible?: boolean
    parentId?: number
    alwaysShow?: boolean
  }
}
