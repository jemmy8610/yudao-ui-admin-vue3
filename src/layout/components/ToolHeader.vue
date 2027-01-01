<script lang="tsx">
import { defineComponent, computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import router from '@/router'
import { Message } from '@/layout/components/Message'
import { Collapse } from '@/layout/components/Collapse'
import { UserInfo } from '@/layout/components/UserInfo'
import { Screenfull } from '@/layout/components/Screenfull'
import { Breadcrumb } from '@/layout/components/Breadcrumb'
import { SizeDropdown } from '@/layout/components/SizeDropdown'
import { LocaleDropdown } from '@/layout/components/LocaleDropdown'
// import { LayoutSwitcher } from '@/layout/components/LayoutSwitcher'
import { ThemeSwitch } from '@/layout/components/ThemeSwitch'
import RouterSearch from '@/components/RouterSearch/index.vue'
import TenantVisit from '@/layout/components/TenantVisit/index.vue'
import { useSetting } from '@/layout/components/Setting'
import { useAppStore } from '@/store/modules/app'
import { useDesign } from '@/hooks/web/useDesign'
import { Icon } from '@/components/Icon'
import { checkPermi } from '@/utils/permission'
import { isHorizontalMenuLayout, isMixedNavLayout, isTwoColumnLayout } from '@/utils/layout'

const { getPrefixCls, variables } = useDesign()

const prefixCls = getPrefixCls('tool-header')

const appStore = useAppStore()

// 麵包屑
const breadcrumb = computed(() => appStore.getBreadcrumb)

// 摺疊圖示
const hamburger = computed(() => appStore.getHamburger)

// 全屏圖示
const screenfull = computed(() => appStore.getScreenfull)

// 搜尋圖片
const search = computed(() => appStore.search)

// 尺寸圖示
const size = computed(() => appStore.getSize)

// 佈局
const layout = computed(() => appStore.getLayout)

// 多語言圖示
const locale = computed(() => appStore.getLocale)

// 訊息圖示
const message = computed(() => appStore.getMessage)

// 是否隱藏全域性設定入口，僅 VITE_HIDE_GLOBAL_SETTING 為 'true' 時隱藏
const hideSetting = import.meta.env.VITE_HIDE_GLOBAL_SETTING === 'true'

// 是否是移動端
const mobile = computed(() => appStore.getMobile)

// 租戶切換許可權
const hasTenantVisitPermission = computed(
  () => import.meta.env.VITE_APP_TENANT_ENABLE === 'true' && checkPermi(['system:tenant:visit'])
)

export default defineComponent({
  name: 'ToolHeader',
  setup() {
    const { t } = useI18n()
    const { openSetting } = useSetting()
    const showSidebarControl = computed(
      () => !isHorizontalMenuLayout(layout.value) || isMixedNavLayout(layout.value)
    )
    const showBreadcrumb = computed(() => !isHorizontalMenuLayout(layout.value))

    // 暗黑模式快捷入口與設定抽屜共用 ThemeSwitch；全域性設定隱藏時或移動端不展示
    const showQuickActions = computed(() => !hideSetting && !mobile.value)

    // 按工具列實際可用寬度決定是否顯示快捷入口：左右兩組加上快捷入口放得下才顯示，
    // 否則快捷入口移出文件流並隱藏（仍走設定抽屜），不加重已有入口過多時的溢位
    const rootRef = ref<HTMLElement>()
    const leftRef = ref<HTMLElement>()
    const rightRef = ref<HTMLElement>()
    const quickRef = ref<HTMLElement>()
    const quickActionsFit = ref(false)

    // 元素內容不換行、不收縮時的寬度：空間不足時左右兩組會被 flex 壓縮（如麵包屑文字換行），實際寬度會低估所需空間；
    // 臨時設定後同步讀取並立即恢復，不產生可見變化
    const getContentWidth = (el: HTMLElement) => {
      const { flex, width } = el.style
      el.style.flex = 'none'
      el.style.width = 'max-content'
      const contentWidth = el.getBoundingClientRect().width
      el.style.flex = flex
      el.style.width = width
      return contentWidth
    }

    // 橫向選單“更多”按鈕寬度：Element Plus 預設左右 --el-menu-base-level-padding(20px) + 圖示 --el-menu-icon-width(24px) = 64px；
    // 實測到更寬時取較大值且只增不減，避免快捷入口顯示前後“更多”出現 / 消失導致判斷往復
    let moreReserve = 64

    // 彈性兄弟元素需保留的寬度：橫向選單保留左右內邊距 + 完整的“更多”按鈕，確保選單增強的“更多”入口始終完整可點；其它取 min-width
    const getSiblingReserve = (sibling: Element, minWidth: number) => {
      const menu = sibling.querySelector('.el-menu--horizontal')
      if (!menu) return minWidth
      const more = menu.querySelector(':scope > .el-sub-menu.el-sub-menu__hide-arrow')
      if (more) moreReserve = Math.max(moreReserve, more.getBoundingClientRect().width)
      const { paddingLeft, paddingRight } = getComputedStyle(sibling)
      return Math.max(minWidth, parseFloat(paddingLeft) + parseFloat(paddingRight) + moreReserve)
    }

    // 工具列按內容自適應寬度、與彈性橫向選單並排時（header-nav、mixed-nav、header-mixed-nav），自身寬度並非上限：
    // 可再佔用同一 flex 行中彈性兄弟元素超出保留寬度的部分（橫向選單 min-width 為 0，放不下的選單項由 ellipsis 收入“更多”）。
    // 快捷入口顯示後工具列變寬、彈性兄弟等量變窄，二者之和不變，判斷不會來回切換；
    // 工具列自身彈性撐滿（flex-1）或父元素非橫向 flex（classic 等）時不借用，仍以自身寬度為上限
    const getBorrowableWidth = (root: HTMLElement) => {
      const parent = root.parentElement
      if (!parent) return 0
      const { display, flexDirection } = getComputedStyle(parent)
      if (!display.endsWith('flex') || flexDirection !== 'row') return 0
      if (parseFloat(getComputedStyle(root).flexGrow) > 0) return 0
      let borrowable = 0
      Array.from(parent.children).forEach((sibling) => {
        if (sibling === root) return
        const { flexGrow, minWidth } = getComputedStyle(sibling)
        // min-width 為 auto 等非長度值時無法確定可讓出的寬度，不借用
        const min = parseFloat(minWidth)
        if (parseFloat(flexGrow) > 0 && !Number.isNaN(min)) {
          // 有符號累加：彈性兄弟已低於保留寬度時（如快捷入口顯示後視窗變窄），差額從可用寬度中扣除，
          // 使快捷入口在“更多”不完整前隱藏；隱藏後工具列讓回的寬度與選單增加的寬度等量，判斷仍不往復
          const reserve = getSiblingReserve(sibling, min)
          borrowable += sibling.getBoundingClientRect().width - reserve
        }
      })
      return borrowable
    }

    const updateQuickActionsFit = () => {
      const root = rootRef.value
      const right = rightRef.value
      const quick = quickRef.value
      if (!root || !right || !quick) return
      const { paddingLeft, paddingRight } = getComputedStyle(root)
      const available =
        root.clientWidth -
        parseFloat(paddingLeft) -
        parseFloat(paddingRight) +
        getBorrowableWidth(root)
      const leftWidth = leftRef.value ? getContentWidth(leftRef.value) : 0
      // 隱藏時快捷入口已移出文件流（不計入右側寬度），仍可測得自身寬度；顯示時從右側寬度中扣除，
      // 判斷結果與目前是否顯示無關，不會來回切換
      const quickWidth = getContentWidth(quick)
      const otherRightWidth = getContentWidth(right) - (quickActionsFit.value ? quickWidth : 0)
      // 0.5px 容差：顯示前後佈局取整的亞畫素差異不致改變判斷
      quickActionsFit.value = leftWidth + otherRightWidth + quickWidth <= available + 0.5
    }

    // 在下一幀更新，避免在 ResizeObserver 回撥中改變被觀察元素尺寸導致迴圈告警
    let frame = 0
    const scheduleUpdate = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(updateQuickActionsFit)
    }

    let observer: ResizeObserver | undefined
    const observeToolbar = () => {
      if (!observer) return
      observer.disconnect()
      if (!quickRef.value) {
        quickActionsFit.value = false
        return
      }
      // 觀察父元素：工具列按內容自適應寬度時，視窗縮放只改變父元素與彈性兄弟寬度，工具列自身尺寸不變
      const targets = [
        rootRef.value?.parentElement ?? undefined,
        rootRef.value,
        leftRef.value,
        rightRef.value,
        quickRef.value
      ]
      targets.forEach((el) => {
        if (el) observer?.observe(el)
      })
    }

    onMounted(() => {
      observer = new ResizeObserver(scheduleUpdate)
      observeToolbar()
    })

    watch([leftRef, rightRef, quickRef], observeToolbar, { flush: 'post' })

    onBeforeUnmount(() => {
      observer?.disconnect()
      observer = undefined
      cancelAnimationFrame(frame)
    })

    return () => (
      <div
        ref={rootRef}
        id={`${variables.namespace}-tool-header`}
        class={[
          prefixCls,
          'h-[var(--top-tool-height)] relative px-[var(--top-tool-p-x)] flex items-center justify-between',
          // 暗色底色：預設主題跟隨頭部色，已儲存自定義頭部色時為 --el-bg-color（由 app store 內聯）
          'dark:bg-[var(--top-tool-dark-bg-color)]'
        ]}
      >
        {showSidebarControl.value || showBreadcrumb.value ? (
          <div ref={leftRef} class="h-full flex items-center">
            {showSidebarControl.value && hamburger.value && !isTwoColumnLayout(layout.value) ? (
              <Collapse class="header-action" color="var(--top-header-text-color)"></Collapse>
            ) : undefined}
            {showBreadcrumb.value && breadcrumb.value ? (
              <Breadcrumb class="lt-md:hidden"></Breadcrumb>
            ) : undefined}
          </div>
        ) : undefined}
        <div ref={rightRef} class="h-full flex items-center">
          {hasTenantVisitPermission.value ? <TenantVisit /> : undefined}
          {/* 專案配置、IM 入口為原生 button，可鍵盤聚焦並帶可存取名稱 */}
          {hideSetting ? undefined : (
            <button
              type="button"
              class={['v-setting header-action', `${prefixCls}__action`]}
              title={t('setting.projectSetting')}
              aria-label={t('setting.projectSetting')}
              onClick={openSetting}
            >
              <Icon color="var(--top-header-text-color)" size={18} icon="ep:setting" />
            </button>
          )}
          {showQuickActions.value ? (
            <div
              ref={quickRef}
              class={[
                'h-full flex items-center',
                { [`${prefixCls}__quick--hidden`]: !quickActionsFit.value }
              ]}
            >
              {/* 佈局切換統一從設定抽屜進入
              <LayoutSwitcher
                class="header-action"
                color="var(--top-header-text-color)"
                available={quickActionsFit.value}
              ></LayoutSwitcher>
              */}
              <ThemeSwitch
                modelValue={appStore.getIsDark}
                {...{ 'onUpdate:modelValue': (value: boolean) => appStore.setIsDark(value) }}
                class={['header-action', `${prefixCls}__theme-switch`]}
              ></ThemeSwitch>
            </div>
          ) : undefined}
          {screenfull.value ? (
            <Screenfull class="header-action" color="var(--top-header-text-color)"></Screenfull>
          ) : undefined}
          {search.value ? (
            <RouterSearch isModal={false} color="var(--top-header-text-color)" />
          ) : undefined}
          {size.value ? (
            <SizeDropdown class="header-action" color="var(--top-header-text-color)"></SizeDropdown>
          ) : undefined}
          {locale.value ? (
            <LocaleDropdown
              class="header-action"
              color="var(--top-header-text-color)"
            ></LocaleDropdown>
          ) : undefined}
          {message.value ? (
            <Message class="header-action" color="var(--top-header-text-color)"></Message>
          ) : undefined}
          <UserInfo></UserInfo>
        </div>
      </div>
    )
  }
})
</script>

<style lang="scss" scoped>
$prefix-cls: #{$namespace}-tool-header;

.#{$prefix-cls} {
  transition: left var(--transition-time-02);

  // ElSwitch 自帶高度，撐滿工具列高度以與其它 header-action 操作項的懸停區域一致
  :deep(.#{$prefix-cls}__theme-switch.el-switch) {
    height: 100%;
  }

  // 空間不足時快捷入口移出文件流並隱藏（不可見、不可聚焦、不響應點選），保留自身寬度供測量能否再次顯示
  &__quick--hidden {
    position: absolute;
    top: 0;
    left: 0;
    pointer-events: none;
    visibility: hidden;
  }
}

// :where 不增加優先順序，只重設原生 button 預設樣式；高度、內邊距、hover 仍由 header-action 決定，保留 focus outline
:where(.#{$prefix-cls}__action) {
  padding: 0;
  font: inherit;
  color: inherit;
  background: transparent;
  border: 0;
}
</style>
