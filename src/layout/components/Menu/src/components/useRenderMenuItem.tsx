import { ElSubMenu, ElMenuItem } from 'element-plus'
import { hasOneShowingChild } from '../helper'
import { isUrl } from '@/utils/is'
import { useRenderMenuTitle } from './useRenderMenuTitle'
import { pathResolve } from '@/utils/routerHelper'
import { resolveDynamicPath } from '@/utils/routeParams'

export const useRenderMenuItem = () => {
  const { renderMenuTitle } = useRenderMenuTitle()

  const renderMenuItem = (routers: AppRouteRecordRaw[] = [], parentPath = '/') => {
    return routers
      .filter((v) => !v.meta?.hidden)
      .map((v) => {
        const meta = v.meta ?? {}
        const children = v.children || []
        const { oneShowingChild, onlyOneChild } = hasOneShowingChild(children, v)
        const fullPath = isUrl(v.path) ? v.path : pathResolve(parentPath, v.path)
        const resolvedFullPath = isUrl(fullPath)
          ? fullPath
          : resolveDynamicPath(fullPath, meta.params as Record<string, any>)
        const onlyOneChildPath = onlyOneChild
          ? pathResolve(fullPath, onlyOneChild.path)
          : resolvedFullPath
        const resolvedOnlyOneChildPath = isUrl(onlyOneChildPath)
          ? onlyOneChildPath
          : resolveDynamicPath(
              onlyOneChildPath,
              (onlyOneChild?.meta?.params || meta.params) as Record<string, any>
            )

        // 收為單項時以子級 meta 為準，新建物件，不修改路由：
        // 子級未配置圖示（空串/null/undefined）則回退父級圖示；
        // 子級未設定標題（undefined）時，標題與 titleSource 一起取父級，避免標題與其來源錯配
        // （如父級後端原文標記套到子級的語言 key 上）；子級顯式空標題保持為空
        const childMeta = onlyOneChild?.meta ?? {}
        const onlyOneChildMeta = onlyOneChild
          ? {
              ...childMeta,
              ...(childMeta.title === undefined
                ? { title: meta.title, titleSource: meta.titleSource }
                : {}),
              icon: childMeta.icon || meta.icon
            }
          : meta

        if (
          !children.length ||
          (oneShowingChild &&
            (!onlyOneChild?.children || onlyOneChild?.noShowingChildren) &&
            !meta?.alwaysShow)
        ) {
          return (
            <ElMenuItem index={resolvedOnlyOneChildPath}>
              {{
                default: () => renderMenuTitle(onlyOneChildMeta)
              }}
            </ElMenuItem>
          )
        } else {
          // teleported：各級子選單彈層都掛載到 body，避免多級彈層被上級彈層的滾動區域裁切
          return (
            <ElSubMenu index={resolvedFullPath} teleported>
              {{
                title: () => renderMenuTitle(meta),
                default: () => renderMenuItem(children, resolvedFullPath)
              }}
            </ElSubMenu>
          )
        }
      })
  }

  return {
    renderMenuItem
  }
}
