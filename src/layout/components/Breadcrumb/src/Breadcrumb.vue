<script lang="tsx">
import { ElBreadcrumb, ElBreadcrumbItem } from 'element-plus'
import { ref, watch, computed, unref, defineComponent } from 'vue'
import { useRouter } from 'vue-router'
import { usePermissionStore } from '@/store/modules/permission'
import { filterBreadcrumb } from './helper'
import { filter, treeToList } from '@/utils/tree'
import type { RouteLocationNormalizedLoaded, RouteMeta } from 'vue-router'

import { Icon } from '@/components/Icon'
import { useAppStore } from '@/store/modules/app'
import { useDesign } from '@/hooks/web/useDesign'
import { getRouteTitle, isBackendTitle } from '@/utils/routeTitle'

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('breadcrumb')

const appStore = useAppStore()

// 麵包屑圖示
const breadcrumbIcon = computed(() => appStore.getBreadcrumbIcon)

// 原始標題相同（且同為後端原文或同為語言 key）才算同名；空標題不參與
const isSameTitle = (a: AppRouteRecordRaw, b: AppRouteRecordRaw) =>
  !!a.meta?.title &&
  a.meta.title === b.meta?.title &&
  isBackendTitle(a.meta) === isBackendTitle(b.meta)

// 是否有可點選的跳轉目標（與麵包屑可點選規則一致）
const hasRedirect = (v: AppRouteRecordRaw) => !!v.redirect && v.redirect !== 'noredirect'

// redirect 是否就指向下一級（字串路徑，或只含 path / name 的物件）
const redirectsTo = (v: AppRouteRecordRaw, target: AppRouteRecordRaw) => {
  const redirect = v.redirect
  if (typeof redirect === 'string') return redirect === target.path
  if (redirect && typeof redirect === 'object') {
    // 帶 query / hash / params 等其它欄位（即使為空值）視為獨立的導航目的，不算重合
    if (Object.keys(redirect).some((key) => key !== 'path' && key !== 'name')) return false
    // 與 vue-router 解析順序一致：name 非空時按 name 跳轉（忽略 path），否則才按 path
    if ('name' in redirect && redirect.name) return redirect.name === target.name
    return 'path' in redirect && redirect.path === target.path
  }
  return false
}

// 相鄰同名層級只顯示一次：去掉前一項，最後一項始終保留。
// 不做無條件去重：前一項有指向其它位置的跳轉時保留，避免丟失祖先導航
const removeDuplicateParents = (list: AppRouteRecordRaw[]) =>
  list.filter((v, index) => {
    const next = list[index + 1]
    if (!next || !isSameTitle(v, next)) return true
    return hasRedirect(v) && !redirectsTo(v, next)
  })

export default defineComponent({
  name: 'Breadcrumb',
  setup() {
    const { currentRoute } = useRouter()

    const levelList = ref<AppRouteRecordRaw[]>([])

    const permissionStore = usePermissionStore()

    const menuRouters = computed(() => {
      const routers = permissionStore.getRouters
      return filterBreadcrumb(routers)
    })

    const getBreadcrumb = () => {
      const currentPath = currentRoute.value.matched.slice(-1)[0].path

      levelList.value = filter<AppRouteRecordRaw>(unref(menuRouters), (node: AppRouteRecordRaw) => {
        return node.path === currentPath
      })
    }

    const renderBreadcrumb = () => {
      // meta.breadcrumb 為 false 的路由不在麵包屑中顯示
      const breadcrumbList = removeDuplicateParents(
        treeToList<AppRouteRecordRaw[]>(unref(levelList)).filter(
          (v) => v.meta?.breadcrumb !== false
        )
      )
      return breadcrumbList.map((v, index) => {
        // 僅非最後一項且配置了 redirect 的路由可點選；其餘不設定 to，
        // 避免顯示為連結、點選時跳到丟失 query 的目前路徑
        const canNavigate =
          index < breadcrumbList.length - 1 && !!v.redirect && v.redirect !== 'noredirect'
        // 路由未配置 meta 或 title 時回退為空
        const meta = (v.meta ?? {}) as RouteMeta
        const title = getRouteTitle(meta)
        // 渲染結構：key 在 name 缺失時回退 path；圖示（右間距 5px）與標題直接作為 __inner（已是 flex 居中）的子節點
        return (
          <ElBreadcrumbItem
            to={canNavigate ? { path: v.path } : undefined}
            key={String(v.name ?? v.path)}
          >
            {meta.icon && breadcrumbIcon.value ? (
              <>
                <Icon icon={meta.icon} class="mr-[5px]"></Icon>
                {title}
              </>
            ) : (
              title
            )}
          </ElBreadcrumbItem>
        )
      })
    }

    watch(
      () => currentRoute.value,
      (route: RouteLocationNormalizedLoaded) => {
        if (route.path.startsWith('/redirect/')) {
          return
        }
        getBreadcrumb()
      },
      {
        immediate: true
      }
    )

    // 麵包屑不再做切換動畫，路由變化時直接顯示
    return () => (
      <ElBreadcrumb separator="/" class={`${prefixCls} flex items-center h-full ml-[10px]`}>
        {renderBreadcrumb()}
      </ElBreadcrumb>
    )
  }
})
</script>

<style lang="scss" scoped>
$prefix-cls: #{$elNamespace}-breadcrumb;

.#{$prefix-cls} {
  :deep(.#{$prefix-cls}__item) {
    display: flex;
    .#{$prefix-cls}__inner {
      display: flex;
      align-items: center;
      color: var(--top-header-text-color);

      &:hover {
        color: var(--el-color-primary);
      }
    }
  }

  :deep(.#{$prefix-cls}__item):not(:last-child) {
    .#{$prefix-cls}__inner {
      color: var(--top-header-text-color);

      &:hover {
        color: var(--el-color-primary);
      }
    }
  }

  :deep(.#{$prefix-cls}__item):last-child {
    .#{$prefix-cls}__inner {
      color: var(--el-text-color-placeholder);

      &:hover {
        color: var(--el-text-color-placeholder);
      }
    }
  }
}
</style>
