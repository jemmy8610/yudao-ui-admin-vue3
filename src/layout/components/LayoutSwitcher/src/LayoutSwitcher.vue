<script lang="ts" setup>
import { useEventListener } from '@vueuse/core'
import { useAppStore } from '@/store/modules/app'
import { useDesign } from '@/hooks/web/useDesign'
import { normalizeLayout } from '@/utils/layout'
import type { VbenLayoutType } from '@/types/layout'
import LayoutRadioPicker from '@/layout/components/Setting/src/components/LayoutRadioPicker.vue'

// 頂部工具列快捷切換頁面佈局：
// 複用設定抽屜的 6 種佈局選項與 appStore.setLayout（含快取、移動端限制），不引入上游 4 種佈局
// 外部屬性（如工具列的 header-action）落到原生觸發按鈕上，使整個懸停區域都可點選開啟彈層
defineOptions({ name: 'LayoutSwitcher', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    color?: string
    // 所在工具列是否有空間顯示本入口；由 ToolHeader 的寬度檢測傳入，空間不足時入口被隱藏
    available?: boolean
  }>(),
  { color: '', available: true }
)

const { t } = useI18n()

const { getPrefixCls, variables } = useDesign()

const prefixCls = getPrefixCls('layout-switcher')

const appStore = useAppStore()

// 與設定抽屜 LayoutRadioPicker 的文案一致
const layoutLabels: Record<VbenLayoutType, string> = {
  'sidebar-nav': 'setting.vertical',
  'sidebar-mixed-nav': 'setting.twoColumn',
  'header-nav': 'setting.horizontal',
  'header-sidebar-nav': 'setting.headerSidebarNav',
  'mixed-nav': 'setting.mixedMenu',
  'header-mixed-nav': 'setting.headerTwoColumn'
}

const currentLabel = computed(() => t(layoutLabels[normalizeLayout(appStore.getLayout)]))

const visible = ref(false)

const triggerRef = ref<HTMLButtonElement>()

const panelRef = ref<HTMLElement>()

// 彈層開啟後焦點移到目前佈局選項，鍵盤可直接 Tab 選擇
const focusActiveOption = () => {
  panelRef.value?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.focus()
}

const close = () => {
  visible.value = false
  triggerRef.value?.focus()
}

const isVisible = (el: HTMLElement | null): el is HTMLElement =>
  !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'

// 選擇佈局後的焦點恢復：切換到不同渲染模式會重建工具列，本元件與原觸發器隨之解除安裝，焦點落到 body；
// 同一渲染模式複用工具列時，快捷入口可能在稍後的寬度檢測（ResizeObserver → 下一幀）中才被隱藏，焦點同樣落到 body。
// 逐幀檢查滿 RESTORE_FOCUS_MAX_FRAMES 幀後結束（不依賴本例項存活）：
// - 焦點已被使用者移到其它控制元件則立即停止，不搶焦點；
// - 觸發器連續 2 幀可見時聚焦它（已在其上則不動），之後繼續觀察遲到的隱藏；
//   已恢復後觸發器仍可見而焦點回到 body，視為使用者主動移開，停止；
// - 到期時觸發器不可見且焦點丟失（或仍停在已隱藏的觸發器上），回到工具列中可見的專案配置按鈕
const RESTORE_FOCUS_MAX_FRAMES = 30
const restoreFocusAfterLayoutChange = () => {
  const toolHeader = `#${variables.namespace}-tool-header`
  const triggerSelector = `${toolHeader} .${prefixCls}__trigger`
  let frames = 0
  let visibleFrames = 0
  let restored = false
  const check = () => {
    const active = document.activeElement
    const focusLost = !active || active === document.body
    const onTrigger = !!active?.matches(triggerSelector)
    if (!focusLost && !onTrigger) return
    const trigger = document.querySelector<HTMLElement>(triggerSelector)
    const triggerVisible = isVisible(trigger)
    if (focusLost && restored && triggerVisible) return
    // 觸發器被隱藏後焦點丟失並非使用者操作：清除已恢復標記，若稍後重新可見則再次恢復
    if (!triggerVisible) restored = false
    visibleFrames = triggerVisible ? visibleFrames + 1 : 0
    if (visibleFrames >= 2 && isVisible(trigger)) {
      if (active !== trigger) trigger.focus()
      restored = true
    }
    if (++frames >= RESTORE_FOCUS_MAX_FRAMES) {
      if (!triggerVisible) {
        const setting = document.querySelector<HTMLElement>(
          `${toolHeader} button.${variables.namespace}-setting`
        )
        if (isVisible(setting)) setting.focus()
      }
      return
    }
    requestAnimationFrame(check)
  }
  requestAnimationFrame(check)
}

// 點選任一佈局選項（含目前佈局）後關閉彈層
const onPanelClick = (event: MouseEvent) => {
  if ((event.target as HTMLElement | null)?.closest('button')) {
    close()
    restoreFocusAfterLayoutChange()
  }
}

// 視窗尺寸變化時關閉彈層：工具列空間不足時觸發器會被自動隱藏，避免彈層懸空
useEventListener(window, 'resize', () => {
  visible.value = false
})

// 非視窗尺寸引起的空間不足（如路由切換後麵包屑變長）同樣會隱藏入口：此時關閉彈層；
// 焦點原在彈層面板或觸發器上時回到工具列中可見的專案配置按鈕，焦點在其它控制元件上則不動。重新有空間時入口照常可用
watch(
  () => props.available,
  (available) => {
    if (available || !visible.value) return
    const active = document.activeElement
    const hadFocus = !!active && (!!panelRef.value?.contains(active) || triggerRef.value === active)
    visible.value = false
    if (!hadFocus) return
    const setting = document.querySelector<HTMLElement>(
      `#${variables.namespace}-tool-header button.${variables.namespace}-setting`
    )
    if (isVisible(setting)) setting.focus()
  }
)
</script>

<template>
  <div :class="prefixCls">
    <!-- role="dialog"：Element Plus 僅在非 tooltip 角色時由觸發器輸出 aria-expanded / aria-haspopup / aria-controls
         （預設 tooltip 角色會把觸發器上自定義的 aria-expanded 合併為空）；title 作為彈層標題併成為對話方塊的可存取名稱 -->
    <ElPopover
      v-model:visible="visible"
      :title="t('layout.layoutTitle')"
      :width="300"
      placement="bottom"
      role="dialog"
      trigger="click"
      @after-enter="focusActiveOption"
    >
      <template #reference>
        <!-- 原生 button 作為觸發器，可鍵盤聚焦並帶可存取名稱 -->
        <button
          ref="triggerRef"
          v-bind="$attrs"
          :aria-label="t('layout.switchLayout')"
          :class="`${prefixCls}__trigger`"
          :style="{ color }"
          :title="t('layout.switchLayout')"
          type="button"
        >
          <Icon :color="color" :size="18" icon="mdi:view-quilt-outline" />
          <!-- 寬屏顯示目前佈局名稱；較窄桌面只保留圖示，避免工具列擁擠 -->
          <span class="ml-6px text-13px lt-xl:hidden">{{ currentLabel }}</span>
        </button>
      </template>
      <div ref="panelRef" @click="onPanelClick" @keydown.esc.stop="close">
        <div class="mb-12px text-12px text-[var(--el-text-color-secondary)]">
          {{ t('layout.layoutHint') }}
        </div>
        <LayoutRadioPicker />
      </div>
    </ElPopover>
  </div>
</template>

<style lang="scss" scoped>
$prefix-cls: #{$namespace}-layout-switcher;

.#{$prefix-cls} {
  display: flex;
  height: 100%;
  align-items: center;
}

// 觸發器原生 button：重設預設樣式並沿用 flex 居中，保留 focus outline
:where(.#{$prefix-cls}__trigger) {
  display: flex;
  padding: 0;
  font: inherit;
  color: inherit;
  white-space: nowrap;
  cursor: pointer;
  background: transparent;
  border: 0;
  align-items: center;
}
</style>
