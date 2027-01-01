import router from '@/router'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { getRawRoute } from '@/utils/routerHelper'
import { defineStore } from 'pinia'
import { store } from '../index'
import { findIndex } from '@/utils'
import { useUserStoreWithOut } from './user'

export interface TagsViewState {
  visitedViews: RouteLocationNormalizedLoaded[]
  cachedViews: Set<string>
  selectedTag?: RouteLocationNormalizedLoaded
}

export const useTagsViewStore = defineStore('tagsView', {
  state: (): TagsViewState => ({
    visitedViews: [],
    cachedViews: new Set(),
    selectedTag: undefined
  }),
  getters: {
    getVisitedViews(): RouteLocationNormalizedLoaded[] {
      return this.visitedViews
    },
    getCachedViews(): string[] {
      return Array.from(this.cachedViews)
    },
    getSelectedTag(): RouteLocationNormalizedLoaded | undefined {
      return this.selectedTag
    }
  },
  actions: {
    // 新增快取和tag
    addView(view: RouteLocationNormalizedLoaded): void {
      this.addVisitedView(view)
      this.addCachedView()
    },
    // 新增tag
    addVisitedView(view: RouteLocationNormalizedLoaded) {
      if (this.visitedViews.some((v) => v.fullPath === view.fullPath)) return
      if (view.meta?.noTagsView) return
      const visitedView = Object.assign({}, view, { title: view.meta?.title || 'no-name' })

      if (visitedView.meta) {
        const titleSuffixList: string[] = []
        this.visitedViews.forEach((v) => {
          if (v.path === visitedView.path && v.meta?.title === visitedView.meta?.title) {
            titleSuffixList.push(v.meta?.titleSuffix || '1')
          }
        })
        if (titleSuffixList.length) {
          let titleSuffix = 1
          while (titleSuffixList.includes(`${titleSuffix}`)) {
            titleSuffix += 1
          }
          visitedView.meta.titleSuffix = titleSuffix === 1 ? undefined : `${titleSuffix}`
        }
      }

      this.visitedViews.push(visitedView)
    },
    // 新增快取
    addCachedView() {
      const cacheMap: Set<string> = new Set()
      for (const v of this.visitedViews) {
        const item = getRawRoute(v)
        // 空路由項（null / undefined）直接跳過，避免讀取 meta、name 時報錯
        if (!item) {
          continue
        }
        const needCache = !item.meta?.noCache
        if (!needCache) {
          continue
        }
        // 無名稱（undefined / 空字串，如兜底 404 路由）的路由無法被 KeepAlive 按名稱匹配，不加入快取列表
        const name = item.name
        if (typeof name !== 'string' || !name) {
          continue
        }
        cacheMap.add(name)
      }
      if (Array.from(this.cachedViews).sort().toString() === Array.from(cacheMap).sort().toString())
        return
      this.cachedViews = cacheMap
    },
    // 刪除某個
    delView(view: RouteLocationNormalizedLoaded) {
      this.delVisitedView(view)
      this.addCachedView()
    },
    // 刪除tag
    delVisitedView(view: RouteLocationNormalizedLoaded) {
      for (const [i, v] of this.visitedViews.entries()) {
        if (v.fullPath === view.fullPath) {
          this.visitedViews.splice(i, 1)
          break
        }
      }
    },
    // 刪除快取（按路由名）：傳入 view 時刪除該頁的快取，未傳入時刪除目前路由的快取
    delCachedView(view?: RouteLocationNormalizedLoaded) {
      const route = view || router.currentRoute.value
      const index = findIndex<string>(this.getCachedViews, (v) => v === route.name)
      // 需要註解，解決“頁籤重新整理無效”。相關案例：https://github.com/yudaocode/yudao-ui-admin-vue3/issues/180
      // for (const v of this.visitedViews) {
      //   if (v.name === route.name) {
      //     return
      //   }
      // }
      if (index > -1) {
        this.cachedViews.delete(this.getCachedViews[index])
      }
    },
    // view 的路由名是否只對應一個快取例項：AppView 的 KeepAlive 以 meta.viewKey || fullPath 為 key、
    // 按路由名 include，同名多個例項（如同一路徑不同 query）時按名刪除快取會一併清掉其它例項
    isSingleCachedInstance(view: RouteLocationNormalizedLoaded): boolean {
      const keys = new Set<string>([view.meta?.viewKey || view.fullPath])
      for (const v of this.visitedViews) {
        const item = getRawRoute(v)
        if (!item || item.meta?.noCache || item.name !== view.name) {
          continue
        }
        keys.add(v.meta?.viewKey || v.fullPath)
      }
      return keys.size === 1
    },
    // 刪除所有快取和tag
    delAllViews() {
      this.delAllVisitedViews()
      this.addCachedView()
    },
    // 刪除所有tag
    delAllVisitedViews() {
      const userStore = useUserStoreWithOut()

      // const affixTags = this.visitedViews.filter((tag) => tag.meta.affix)
      // 使用 isSetUser 判斷登入態：resetState 後 user 仍是非空物件，不能用 getUser 判斷
      this.visitedViews = userStore.getIsSetUser
        ? this.visitedViews.filter((tag) => tag?.meta?.affix)
        : []
    },
    // 刪除其他
    delOthersViews(view: RouteLocationNormalizedLoaded) {
      this.delOthersVisitedViews(view)
      this.addCachedView()
    },
    // 刪除其他tag
    delOthersVisitedViews(view: RouteLocationNormalizedLoaded) {
      this.visitedViews = this.visitedViews.filter((v) => {
        return v?.meta?.affix || v.fullPath === view.fullPath
      })
    },
    // 刪除左側
    delLeftViews(view: RouteLocationNormalizedLoaded) {
      const index = findIndex<RouteLocationNormalizedLoaded>(
        this.visitedViews,
        (v) => v.fullPath === view.fullPath
      )
      if (index > -1) {
        this.visitedViews = this.visitedViews.filter((v, i) => {
          return v?.meta?.affix || v.fullPath === view.fullPath || i > index
        })
        this.addCachedView()
      }
    },
    // 刪除右側
    delRightViews(view: RouteLocationNormalizedLoaded) {
      const index = findIndex<RouteLocationNormalizedLoaded>(
        this.visitedViews,
        (v) => v.fullPath === view.fullPath
      )
      if (index > -1) {
        this.visitedViews = this.visitedViews.filter((v, i) => {
          return v?.meta?.affix || v.fullPath === view.fullPath || i < index
        })
        this.addCachedView()
      }
    },
    // 設定目前選中的 tag
    setSelectedTag(tag: RouteLocationNormalizedLoaded) {
      this.selectedTag = tag
    },
    // 設定 tag 標題：顯式傳入 path（含空字串）時修改該 path 的第一個 tag；
    // 未傳入（undefined / null）時修改目前選中的 tag，沒有選中的 tag 則不修改
    setTitle(title: string, path?: string) {
      const selectedTag = this.selectedTag
      if (path == null && !selectedTag) return
      const isTarget = (v: RouteLocationNormalizedLoaded) => {
        if (path != null) return v.path === path
        // 芋道同一路徑、不同 query 的頁面各自成 tag，目前 tag 按 fullPath 定位；沒有 fullPath 的自建 tag 回退按 path
        return selectedTag?.fullPath
          ? v.fullPath === selectedTag.fullPath
          : v.path === selectedTag?.path
      }
      for (const v of this.visitedViews) {
        if (isTarget(v)) {
          v.meta.title = title
          // 沿用歷史契約：setTitle 的標題與靜態路由一樣經 t 展示，不再沿用後端選單原文標記
          v.meta.titleSource = undefined
          break
        }
      }
    }
  },
  persist: false
})

export const useTagsViewStoreWithOut = () => {
  return useTagsViewStore(store)
}
