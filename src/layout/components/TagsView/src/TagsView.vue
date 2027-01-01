<script lang="ts" setup>
import { computed, nextTick, ref, unref, watch } from 'vue'
import type { RouteLocationNormalizedLoaded, RouteLocationRaw } from 'vue-router'
import { useRouter } from 'vue-router'
import { usePermissionStore } from '@/store/modules/permission'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { useAppStore } from '@/store/modules/app'
import { useI18n } from '@/hooks/web/useI18n'
import { filterAffixTags } from './helper'
import { ContextMenu, ContextMenuExpose } from '@/layout/components/ContextMenu'
import type { ContextMenuSchema } from '@/layout/components/ContextMenu'
import { useDesign } from '@/hooks/web/useDesign'
import { useTemplateRefsList } from '@vueuse/core'
import { ElScrollbar } from 'element-plus'
import { useTagsView } from '@/hooks/web/useTagsView'
import { getRouteTitle } from '@/utils/routeTitle'
import { cloneDeep } from 'lodash-es'

defineOptions({ name: 'TagsView' })

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('tags-view')

const { t } = useI18n()

const { currentRoute, push, hasRoute } = useRouter()

const { closeAll, closeLeft, closeRight, closeOther, closeCurrent, refreshPage } = useTagsView()

const permissionStore = usePermissionStore()

const routers = computed(() => permissionStore.getRouters)

const tagsViewStore = useTagsViewStore()

const visitedViews = computed(() => tagsViewStore.getVisitedViews)

const affixTagArr = ref<RouteLocationNormalizedLoaded[]>([])

// 目前路由對應的 tag（按 fullPath 匹配，保留同一路徑不同 query 的多例項）：工具列的重新整理與“更多”操作以它為準，
// 不受右鍵其它 tag 的影響；目前頁不顯示 tag（noTagsView）時為 undefined
const activeTag = computed(() =>
  unref(visitedViews).find((v) => v.fullPath === unref(currentRoute).fullPath)
)

const setSelectTag = tagsViewStore.setSelectedTag

const appStore = useAppStore()

const tagsViewImmerse = computed(() => appStore.getTagsViewImmerse)

const tagsViewIcon = computed(() => appStore.getTagsViewIcon)

// 初始化tag
const initTags = () => {
  affixTagArr.value = filterAffixTags(unref(routers))
  for (const tag of unref(affixTagArr)) {
    // Must have tag name
    if (tag.name) {
      tagsViewStore.addVisitedView(cloneDeep(tag))
    }
  }
}

// 新增tag
const addTags = () => {
  const { name, meta } = unref(currentRoute)
  if (name) {
    setSelectTag(unref(currentRoute))
    // 重新整理用的臨時 Redirect 頁不加 tag，也不重算快取：避免把重新整理時剛刪除的目標頁快取在同一次渲染內加回，
    // 到達目標頁後再由 addView 重建快取
    if (name === 'Redirect' && meta?.noTagsView) return
    tagsViewStore.addView(unref(currentRoute))
  }
}

// 關閉選中的tag：非目前頁的 tag 直接關閉；目前頁的 tag 先離開目前頁（見 leaveClosingView），成功後才關閉，
// 跳轉被守衛拒絕、被其它導航取代或出錯時保留 tag 與快取。固定 tag 不關閉也不跳轉
const closeSelectedTag = async (view: RouteLocationNormalizedLoaded) => {
  if (view?.meta?.affix) return
  if (isActive(view) && !(await leaveClosingView([view], view))) return
  // 無需跳轉而仍停留在該頁時保留其 tag（原邏輯為刪除後由 toLastView 重新新增）
  if (!isActive(view)) {
    closeCurrent(view)
  }
}

// tag 對應的路由仍註冊在 router 中：tag 帶路由名，路由已被移除時按 tag 跳轉會在 push 內同步丟擲 MATCHER_NOT_FOUND，
// 因此只把仍註冊的 tag 作為關閉後的跳轉目標，已移除的 tag 保留在原處
const isRegisteredView = (view: RouteLocationNormalizedLoaded) => {
  return !view.name || hasRoute(view.name)
}

// 跳轉結果與 push 一致；push 同步丟擲的錯誤也轉為失敗（返回 true），由呼叫方保留 tag 與快取
const tryPush = async (to: RouteLocationRaw) => {
  try {
    return await push(to)
  } catch {
    return true
  }
}

// 去最後一個
const toLastView = () => {
  const visitedViews = tagsViewStore.getVisitedViews
  const latestView = visitedViews.filter(isRegisteredView).slice(-1)[0]
  if (latestView) {
    tryPush(latestView)
  } else {
    const firstRoute = permissionStore.getAddRouters[0]
    // 動態路由尚未生成、沒有首個路由時無處可去，不跳轉
    if (!firstRoute) return
    if (
      unref(currentRoute).path === firstRoute.path ||
      unref(currentRoute).path === firstRoute.redirect
    ) {
      addTags()
      return
    }
    // You can set another route
    tryPush(firstRoute.path)
  }
}

// 目前頁的 tag 將被關閉時，先跳轉到關閉後應顯示的頁面：
// 關閉單個 tag（傳入 adjacentTo）時為其右側最近的、剩餘且路由仍註冊的 tag，沒有時為左側最近的；
// 批次關閉時與 toLastView 一致，為剩餘且路由仍註冊的 tag 的最後一個。
// 都沒有時為首個路由；沒有剩餘且已在首個路由時不跳轉，返回 true 並由呼叫方保留目前頁的 tag。
// 跳轉成功且已離開目前頁返回 true；被守衛拒絕、被其它導航取代或出錯返回 false，呼叫方不關閉任何 tag
const leaveClosingView = async (
  closing: RouteLocationNormalizedLoaded[],
  adjacentTo?: RouteLocationNormalizedLoaded
) => {
  const { path, fullPath } = unref(currentRoute)
  const views = unref(visitedViews)
  const isTarget = (v: RouteLocationNormalizedLoaded) =>
    !closing.some((item) => item.fullPath === v.fullPath) && isRegisteredView(v)
  const index = adjacentTo ? views.findIndex((v) => v.fullPath === adjacentTo.fullPath) : -1
  const latestView =
    index > -1
      ? views.slice(index + 1).find(isTarget) || views.slice(0, index).reverse().find(isTarget)
      : views.filter(isTarget).slice(-1)[0]
  const firstRoute = permissionStore.getAddRouters[0]
  // 沒有可跳轉的 tag，也沒有首個路由（動態路由尚未生成）時無處可去，按跳轉失敗處理
  if (!latestView && !firstRoute) return false
  if (!latestView && (path === firstRoute.path || path === firstRoute.redirect)) {
    return true
  }
  const failure = await tryPush(latestView || firstRoute.path)
  return !failure && unref(currentRoute).fullPath !== fullPath
}

// 關閉全部：目前頁的 tag 不在關閉範圍內時沿用原邏輯（先關閉再 toLastView）；
// 否則先離開目前頁，成功後只關閉操作開始時可關閉的 tag（不含跳轉後所在頁），避免刪除跳轉期間新增的 tag；
// 跳轉被拒絕、取代或出錯時保留全部 tag 與快取
const closeAllTags = async () => {
  const closing = getClosableViews(undefined, 'all')
  if (!closing.some((v) => isActive(v))) {
    closeAll(() => {
      toLastView()
    })
    return
  }
  if (!(await leaveClosingView(closing))) return
  closing.filter((v) => !isActive(v)).forEach((v) => closeCurrent(v))
}

type CloseRange = 'left' | 'right' | 'other' | 'all'

// 對應範圍內可關閉（非固定）的 tag，範圍與 store 的批次刪除一致：
// left / right 為 view 左側 / 右側，other 為 view 以外，all 為全部
const getClosableViews = (view: RouteLocationNormalizedLoaded | undefined, range: CloseRange) => {
  const views = unref(visitedViews)
  const index = view ? views.findIndex((v) => v.fullPath === view.fullPath) : -1
  return views.filter((v, i) => {
    if (v?.meta?.affix) return false
    if (range === 'all') return true
    if (range === 'other') return v.fullPath !== view?.fullPath
    if (index < 0) return false
    return range === 'left' ? i < index : i > index
  })
}

const hasClosableView = (view: RouteLocationNormalizedLoaded | undefined, range: CloseRange) => {
  return getClosableViews(view, range).length > 0
}

// 批次關閉（其它 / 左側 / 右側）以觸發操作的 tag 為基準：右鍵選單為所屬 tag，工具列為目前頁的 tag。
// 目前頁的 tag 會被關閉時，先跳轉到基準 tag，跳轉成功且最終路由不在關閉範圍內才關閉；
// 跳轉被守衛拒絕、被其它導航取代或出錯時不關閉，保留目前頁的 tag 與快取。
// 目前頁沒有 tag 或其 tag 不在關閉範圍內時直接關閉，不導航
const closeTagsAround = async (
  range: Exclude<CloseRange, 'all'>,
  close: (callback?: Fn, view?: RouteLocationNormalizedLoaded) => void,
  anchor: RouteLocationNormalizedLoaded | undefined
) => {
  const isClosing = (fullPath: string) => {
    return getClosableViews(anchor, range).some((v) => v.fullPath === fullPath)
  }
  if (anchor && isClosing(unref(currentRoute).fullPath)) {
    const failure = await tryPush(anchor)
    if (failure || isClosing(unref(currentRoute).fullPath)) return
  }
  close(undefined, anchor)
}

// 關閉其它
const closeOthersTags = (view?: RouteLocationNormalizedLoaded) => {
  closeTagsAround('other', closeOther, view)
}

// 重新載入
const refreshSelectedTag = async (view?: RouteLocationNormalizedLoaded) => {
  refreshPage(view)
}

// 關閉左側
const closeLeftTags = (view?: RouteLocationNormalizedLoaded) => {
  closeTagsAround('left', closeLeft, view)
}

// 關閉右側
const closeRightTags = (view?: RouteLocationNormalizedLoaded) => {
  closeTagsAround('right', closeRight, view)
}

// 右鍵選單與工具列“更多”選單共用：view 為右鍵所屬 tag，或工具列的目前頁 tag（activeTag）。
// 工具列傳入 fromToolbar：目前頁沒有 tag（view 為 undefined）時重新整理仍重新整理目前路由，
// 關閉 / 左側 / 右側 / 其它禁用，關閉全部按是否還有可關閉的 tag 判斷
const createContextMenu = (
  view?: RouteLocationNormalizedLoaded,
  fromToolbar = false
): ContextMenuSchema[] => [
  {
    icon: 'ep:refresh',
    label: 'common.reload',
    disabled: !fromToolbar && !view?.name,
    command: () => {
      refreshSelectedTag(view)
    }
  },
  {
    icon: 'ep:close',
    label: 'common.closeTab',
    disabled: !view || !!view.meta?.affix,
    command: () => {
      if (view) closeSelectedTag(view)
    }
  },
  {
    divided: true,
    icon: 'ep:d-arrow-left',
    label: 'common.closeTheLeftTab',
    disabled: !hasClosableView(view, 'left'),
    command: () => {
      closeLeftTags(view)
    }
  },
  {
    icon: 'ep:d-arrow-right',
    label: 'common.closeTheRightTab',
    disabled: !hasClosableView(view, 'right'),
    command: () => {
      closeRightTags(view)
    }
  },
  {
    divided: true,
    icon: 'ep:discount',
    label: 'common.closeOther',
    disabled: !view || !hasClosableView(view, 'other'),
    command: () => {
      closeOthersTags(view)
    }
  },
  {
    icon: 'ep:minus',
    label: 'common.closeAll',
    disabled: !hasClosableView(view, 'all'),
    command: () => {
      closeAllTags()
    }
  }
]

// 根元素：只在本元件內查詢目前 tag（不使用 document 全域性 class 查詢）
const tagsViewRef = ref<HTMLElement>()

// elscroll 例項
const scrollbarRef = ref<ComponentRef<typeof ElScrollbar>>()

const getScrollWrap = () => unref(scrollbarRef)?.wrapRef as HTMLElement | undefined

// 系統開啟“減少動態效果”時立即滾動
const getScrollBehavior = (): ScrollBehavior => {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
}

// 左右按鈕：只滾動標籤欄橫向滾動容器
const scrollTags = (left: number) => {
  getScrollWrap()?.scrollBy({ left, behavior: getScrollBehavior() })
}

// 滾動到目前 tag：按可見性取“最近”位置，已完整可見時不滾動；
// 只滾動標籤欄橫向滾動容器，不連帶滾動外層頁面
const moveToCurrentTag = async () => {
  await nextTick()
  const wrap$ = getScrollWrap()
  const active$ = unref(tagsViewRef)?.querySelector<HTMLElement>(`.${prefixCls}__item.is-active`)
  if (!wrap$ || !active$) return
  const wrapRect = wrap$.getBoundingClientRect()
  const activeRect = active$.getBoundingClientRect()
  const offset =
    activeRect.left < wrapRect.left
      ? activeRect.left - wrapRect.left
      : activeRect.right > wrapRect.right
        ? activeRect.right - wrapRect.right
        : 0
  if (!offset) return
  wrap$.scrollBy({ left: offset, behavior: getScrollBehavior() })
}

// 是否是目前tag
const isActive = (route: RouteLocationNormalizedLoaded): boolean => {
  return route.fullPath === unref(currentRoute).fullPath
}

// tag 展示標題：後端選單原文不翻譯（getRouteTitle），同一路徑同名標題的多例項帶序號字尾
const getTagTitle = (route: RouteLocationNormalizedLoaded): string => {
  const title = getRouteTitle(route?.meta)
  return route?.meta?.titleSuffix ? `${title} (${route.meta.titleSuffix})` : title
}

// 未扁平的路由樹中，各路由名所在分支由自身向上最近的非空圖示（沒有時為 ''）；同名出現多次、分支不唯一的記為 null。
// 動態路由註冊時三級及以上會被扁平，route.matched 缺少中間目錄，因此按原樹計算；路由樹變化時才重新遍歷
const branchIconMap = computed(() => {
  const map = new Map<string, string | null>()
  const walk = (routes: AppRouteRecordRaw[], parentIcon: string) => {
    for (const route of routes) {
      const icon = route.meta?.icon || parentIcon
      const name = route.name
      if (typeof name === 'string' && name) {
        map.set(name, map.has(name) ? null : icon)
      }
      if (route.children?.length) walk(route.children, icon)
    }
  }
  walk(unref(routers), '')
  return map
})

// tag 圖示：取自身到祖先最近的非空圖示。已註冊的路由按原樹中唯一分支查詢；
// 查不到唯一分支時按實際 matched 由近到遠查詢，最後回退 meta.icon。沒有 matched 的固定 tag 沿用自身圖示
const getTagIcon = (route: RouteLocationNormalizedLoaded): string | undefined => {
  if (!route?.matched) return route?.meta?.icon
  const name = typeof route.name === 'string' && hasRoute(route.name) ? route.name : undefined
  const branchIcon = name ? unref(branchIconMap).get(name) : undefined
  if (typeof branchIcon === 'string') return branchIcon || undefined
  return (
    [...route.matched].reverse().find((record) => record.meta?.icon)?.meta?.icon || route.meta?.icon
  )
}

// 所有右鍵選單元件的元素
const itemRefs = useTemplateRefsList<ComponentRef<typeof ContextMenu & ContextMenuExpose>>()

// 右鍵選單開啟時關閉其它 tag 的選單（同一時刻只顯示一個右鍵選單）。選單命令與禁用狀態直接取所屬 tag，
// 不改寫選中的 tag：selectedTag 始終為目前路由，供 setTitle 等按目前頁定位
const visibleChange = (visible: boolean, tagItem: RouteLocationNormalizedLoaded) => {
  if (!visible) return
  for (const v of unref(itemRefs)) {
    if (tagItem.fullPath !== v.tagItem.fullPath) {
      v.elDropdownMenuRef?.handleClose()
    }
  }
}

// 正文連結點選：路由已被移除時阻止預設行為，不走可能殘留的舊 href；否則由 RouterLink 的 navigate 導航
// （帶修飾鍵時交給瀏覽器）
const onLinkClick = (
  e: MouseEvent,
  item: RouteLocationNormalizedLoaded,
  navigate: (e?: MouseEvent) => unknown
) => {
  if (isRegisteredView(item)) {
    navigate(e)
  } else {
    e.preventDefault()
  }
}

const closeTabOnMouseMidClick = (e: MouseEvent, item: RouteLocationNormalizedLoaded) => {
  // 中鍵：button === 1
  if (e.button === 1) {
    e.preventDefault()
    e.stopPropagation()
    closeSelectedTag(item)
  }
}

onBeforeMount(() => {
  initTags()
  addTags()
})

watch(
  () => currentRoute.value,
  () => {
    addTags()
    moveToCurrentTag()
  }
)
</script>

<template>
  <!-- 根節點的定位、寬度由佈局（useRenderLayout）按選單佈局傳入的工具類控制，這裡只用同級工具類，
    不在 scoped 樣式中宣告 position / width，避免壓過佈局傳入的 absolute、fixed 與 w-[calc()] -->
  <div
    ref="tagsViewRef"
    :id="prefixCls"
    :class="prefixCls"
    class="relative w-full flex bg-[#fff] dark:bg-[var(--el-bg-color)]"
  >
    <button
      :aria-label="t('common.scrollTagsLeft')"
      :title="t('common.scrollTagsLeft')"
      :class="[
        `${prefixCls}__tool`,
        tagsViewImmerse ? `${prefixCls}__tool--immerse` : `${prefixCls}__tool--first`
      ]"
      type="button"
      @click="scrollTags(-200)"
    >
      <Icon icon="ep:d-arrow-left" />
    </button>
    <div :class="`${prefixCls}__viewport`">
      <ElScrollbar ref="scrollbarRef" :class="`${prefixCls}__scrollbar`">
        <div :class="[`${prefixCls}__list`, tagsViewImmerse ? `${prefixCls}__list--immerse` : '']">
          <ContextMenu
            v-for="item in visitedViews"
            :key="item.fullPath"
            :ref="itemRefs.set"
            :class="[
              `${prefixCls}__item`,
              tagsViewImmerse ? `${prefixCls}__item--immerse` : '',
              item?.meta?.affix ? `${prefixCls}__item--affix` : '',
              {
                'is-active': isActive(item)
              }
            ]"
            :schema="createContextMenu(item)"
            :tag-item="item"
            @auxclick="closeTabOnMouseMidClick($event, item)"
            @visible-change="visibleChange"
          >
            <div :class="`${prefixCls}__item-body`">
              <!-- 連結目標統一用 fullPath：路由已被移除時按名稱解析會拋錯，fullPath 解析不拋錯；
                只有路由仍註冊才帶 href。Enter 的 keydown 不冒泡到 ContextMenu 觸發器，由連結原生啟用觸發 click -->
              <router-link v-slot="{ href, navigate }" :to="item.fullPath" custom>
                <a
                  :aria-current="isActive(item) ? 'page' : undefined"
                  :class="`${prefixCls}__link`"
                  :href="isRegisteredView(item) ? href : undefined"
                  @click="onLinkClick($event, item, navigate)"
                  @keydown.enter.stop
                >
                  <Icon
                    v-if="tagsViewIcon && getTagIcon(item)"
                    :icon="getTagIcon(item)"
                    :size="13"
                  />
                  <span>{{ getTagTitle(item) }}</span>
                </a>
              </router-link>
              <!-- 固定標籤不渲染關閉按鈕。Enter/Space 的 keydown 不冒泡到 ContextMenu 觸發器
                （其會 preventDefault 並開啟選單），由按鈕原生啟用觸發一次 click -->
              <button
                v-if="!item?.meta?.affix"
                type="button"
                :class="`${prefixCls}__close`"
                :aria-label="`${t('common.closeTab')}: ${getTagTitle(item)}`"
                @click.prevent.stop="closeSelectedTag(item)"
                @keydown.enter.space.stop
              >
                <Icon :size="13" icon="ep:close" />
              </button>
            </div>
          </ContextMenu>
        </div>
      </ElScrollbar>
    </div>
    <button
      :aria-label="t('common.scrollTagsRight')"
      :title="t('common.scrollTagsRight')"
      :class="[`${prefixCls}__tool`, tagsViewImmerse ? `${prefixCls}__tool--immerse` : '']"
      type="button"
      @click="scrollTags(200)"
    >
      <Icon icon="ep:d-arrow-right" />
    </button>
    <button
      :aria-label="t('common.reload')"
      :title="t('common.reload')"
      :class="[`${prefixCls}__tool`, tagsViewImmerse ? `${prefixCls}__tool--immerse` : '']"
      type="button"
      @click="refreshSelectedTag(activeTag)"
    >
      <Icon icon="ep:refresh-right" />
    </button>
    <!-- 工具列“更多”作用於目前頁的 tag（activeTag）：目前頁沒有 tag 時，
      重新整理仍重新整理目前路由，關閉 / 左側 / 右側 / 其它禁用，關閉全部可用 -->
    <ContextMenu :schema="createContextMenu(activeTag, true)" trigger="click">
      <!-- 觸發器保持非 button 元素：ElDropdown 已為觸發器提供 role=button / tabindex 及 Enter、Space 開啟，
        這裡補可存取名稱 -->
      <span
        :aria-label="t('common.moreTabActions')"
        :title="t('common.moreTabActions')"
        :class="[`${prefixCls}__tool`, tagsViewImmerse ? `${prefixCls}__tool--immerse` : '']"
      >
        <Icon icon="ep:menu" />
      </span>
    </ContextMenu>
  </div>
</template>

<style lang="scss" scoped>
$prefix-cls: #{$namespace}-tags-view;

.#{$prefix-cls} {
  :deep(.#{$elNamespace}-scrollbar__view) {
    height: 100%;
  }

  &__viewport {
    flex: 1;
    min-width: 0;
    overflow: hidden;
  }

  &__scrollbar {
    height: 100%;
  }

  &__list {
    display: flex;
    height: var(--tags-view-height);
    padding: 3px 4px;
    box-sizing: border-box;
    gap: 4px;
  }

  // 沉浸式標籤彼此疊放，貼齊標籤欄
  &__list--immerse {
    padding: 0;
    gap: 0;
  }

  // 工具列按鈕：顏色、懸停與鍵盤聚焦全部由樣式控制
  &__tool {
    display: grid;
    flex: none;
    width: var(--tags-view-height);
    height: var(--tags-view-height);
    padding: 0;
    margin: 0;
    font: inherit;
    color: var(--el-text-color-placeholder);
    cursor: pointer;
    background: transparent;
    border: 0;
    border-left: 1px solid var(--layout-border-color);
    box-sizing: border-box;
    transition:
      color 160ms ease,
      background-color 160ms ease;
    place-items: center;

    &:hover,
    &:focus-visible {
      color: var(--el-color-primary);
      background: var(--el-fill-color-light);
      outline: none;
    }

    &--first {
      border-right: 1px solid var(--layout-border-color);
      border-left: 0;
    }

    &--immerse {
      border: 0;
    }
  }

  &__item {
    position: relative;
    flex: none;
    height: 100%;
    font-size: 12px;
    cursor: pointer;
    box-sizing: border-box;
  }

  &__item-body,
  &__link {
    display: flex;
    height: 100%;
    align-items: center;
  }

  &__link {
    padding: 0 12px;
    color: inherit;
    text-decoration: none;
    white-space: nowrap;
    gap: 5px;

    &:focus-visible {
      outline: 2px solid var(--el-color-primary-light-7);
      outline-offset: -2px;
    }
  }

  // 可關閉標籤的文字右側緊鄰關閉按鈕（沉浸式的關閉按鈕懸浮，不適用）
  &__item:not(.#{$prefix-cls}__item--affix):not(.#{$prefix-cls}__item--immerse)
    .#{$prefix-cls}__link {
    padding-right: 4px;
  }

  // 關閉按鈕：未懸停時透明且不響應滑鼠，但仍可 Tab 聚焦
  &__close {
    display: grid;
    width: 24px;
    height: 100%;
    padding: 0;
    color: inherit;
    pointer-events: none;
    cursor: pointer;
    background: transparent;
    border: 0;
    opacity: 0;
    transition:
      color 160ms ease,
      opacity 160ms ease;
    place-items: center;

    &:hover,
    &:focus-visible {
      color: var(--el-color-danger);
      outline: none;
    }
  }

  &__item:hover .#{$prefix-cls}__close,
  &__close:focus-visible {
    pointer-events: auto;
    opacity: 1;
  }

  // 普通（非沉浸）標籤：圓角卡片，選中為主色淺底 + 主色字，選中的可關閉標籤常顯關閉按鈕
  &__item:not(.#{$prefix-cls}__item--immerse) {
    overflow: hidden;
    color: var(--el-text-color-regular);
    border: 1px solid var(--layout-border-color);
    border-radius: 8px;
    transition:
      color 160ms ease,
      background-color 160ms ease,
      border-color 160ms ease;

    &:hover,
    &:focus-within {
      color: var(--el-color-primary);
    }

    &.is-active {
      font-weight: 600;
      color: var(--el-color-primary);
      background-color: var(--el-color-primary-light-9);
      border-color: var(--el-color-primary-light-7);

      .#{$prefix-cls}__close {
        pointer-events: auto;
        opacity: 1;
      }
    }
  }

  // 沉浸式標籤：梯形遮罩、相鄰標籤疊放，選中與懸停為主色底白字；關閉按鈕懸浮在右側，不佔文字寬度
  &__item--immerse {
    top: 2px;
    height: calc(100% - 3px);
    padding-right: 35px;
    margin: 0 -10px;
    border: none;
    -webkit-mask-box-image: url("data:image/svg+xml,%3Csvg width='68' height='34' viewBox='0 0 68 34' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath fill-rule='evenodd' clip-rule='evenodd' d='m27,0c-7.99582,0 -11.95105,0.00205 -12,12l0,6c0,8.284 -0.48549,16.49691 -8.76949,16.49691l54.37857,-0.11145c-8.284,0 -8.60908,-8.10146 -8.60908,-16.38546l0,-6c0.11145,-12.08445 -4.38441,-12 -12,-12l-13,0z' fill='%23409eff'/%3E%3C/svg%3E")
      12 27 15;

    .#{$prefix-cls}__link {
      padding: 0 0 0 35px;
    }

    .#{$prefix-cls}__close {
      position: absolute;
      top: 50%;
      right: 20px;
      width: auto;
      height: auto;
      transform: translate(0, -50%);

      // 主色底上保持白色前景，鍵盤聚焦以描邊提示
      &:hover,
      &:focus-visible {
        color: inherit;
      }

      &:focus-visible {
        outline: 1px solid currentcolor;
        outline-offset: 1px;
      }
    }

    &.is-active,
    &:hover {
      color: var(--el-color-white);
      background-color: var(--el-color-primary);
    }
  }
}

// 暗色下普通選中標籤前景改用正文主色：主色淺底（light-9）在暗色為深色色階，主色字對比不足
.dark .#{$prefix-cls}__item:not(.#{$prefix-cls}__item--immerse).is-active {
  color: var(--el-text-color-primary);
}
</style>
