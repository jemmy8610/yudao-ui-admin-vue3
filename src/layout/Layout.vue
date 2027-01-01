<script lang="tsx">
import { computed, defineComponent, unref } from 'vue'
import { useAppStore } from '@/store/modules/app'
import { Backtop } from '@/components/Backtop'
import { Setting } from '@/layout/components/Setting'
import { useRenderLayout } from './components/useRenderLayout'
import { useDesign } from '@/hooks/web/useDesign'
import { getLayoutRenderMode } from '@/utils/layout'

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('layout')

const appStore = useAppStore()

// 是否是移動端
const mobile = computed(() => appStore.getMobile)

// 選單摺疊
const collapse = computed(() => appStore.getCollapse)

const layout = computed(() => appStore.getLayout)

// 是否隱藏全域性設定，僅 VITE_HIDE_GLOBAL_SETTING 為 'true' 時隱藏
const hideSetting = import.meta.env.VITE_HIDE_GLOBAL_SETTING === 'true'

const handleClickOutside = () => {
  appStore.setCollapse(true)
}

const renderLayout = () => {
  const { renderClassic, renderTopLeft, renderTop, renderCutMenu } = useRenderLayout()
  switch (getLayoutRenderMode(unref(layout))) {
    case 'classic':
      return renderClassic()
    case 'topLeft':
      return renderTopLeft()
    case 'top':
      return renderTop()
    case 'cutMenu':
      return renderCutMenu()
    default:
      break
  }
}

export default defineComponent({
  name: 'Layout',
  setup() {
    const { t } = useI18n()

    return () => (
      <section
        class={[
          prefixCls,
          `${prefixCls}__${layout.value}`,
          `${prefixCls}__${getLayoutRenderMode(layout.value)}`,
          'w-[100%] h-[100%] relative'
        ]}
      >
        {/* 移動端遮罩用原生 button，可鍵盤聚焦並帶可存取名稱 */}
        {mobile.value && !collapse.value ? (
          <button
            aria-label={t('layout.closeNavigation')}
            class={[
              `${prefixCls}__mask`,
              'absolute left-0 top-0 z-99 h-full w-full bg-[var(--el-color-black)] opacity-30'
            ]}
            type="button"
            onClick={handleClickOutside}
          ></button>
        ) : undefined}

        {renderLayout()}

        <Backtop></Backtop>

        {hideSetting ? undefined : <Setting></Setting>}
      </section>
    )
  }
})
</script>

<style lang="scss" scoped>
$prefix-cls: #{$namespace}-layout;

.#{$prefix-cls} {
  background-color: var(--app-content-bg-color);

  // 只重設原生 button 預設盒模型，層級仍由上面的 class 決定；
  // 遮罩外觀：半透明深色 + 輕度背景模糊（用背景色透明度代替 opacity，焦點框不被淡化）
  &__mask {
    padding: 0;
    margin: 0;
    background-color: rgb(15 23 42 / 45%);
    border: 0;
    opacity: 1;
    appearance: none;
    backdrop-filter: blur(2px);

    // 遮罩鋪滿且 html/body overflow: hidden，原生焦點框改為內縮才不被裁掉
    &:focus-visible {
      outline-offset: -4px;
    }
  }

  // 頂欄（header-nav / header-sidebar-nav / mixed-nav / sidebar-mixed-nav / header-mixed-nav）：
  // 浮於下方選單與內容之上，以殼層陰影區分；尺寸、背景色仍由原 class 與主題變數決定
  &__topbar {
    z-index: 20;
    box-shadow: var(--layout-shadow);
  }

  // sidebar-nav 的頂部工具列 + 標籤欄容器（固定頭部時浮於內容之上）
  &__toolbar {
    box-shadow: var(--layout-shadow);
  }

  // 移動端展開的側欄抽屜陰影，寬度不變
  &__sidebar--mobile-open {
    box-shadow: 20px 0 50px rgb(15 23 42 / 25%);
  }
}
</style>
