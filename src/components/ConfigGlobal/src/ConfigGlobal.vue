<script setup lang="ts">
import { provide, computed, watch, onMounted } from 'vue'
import type { PropType } from 'vue'
import { ComponentSize, ElConfigProvider } from 'element-plus'
import { useLocaleStore } from '@/store/modules/locale'
import { useWindowSize } from '@vueuse/core'
import { useAppStore } from '@/store/modules/app'
import { setCssVar } from '@/utils'
import { useDesign } from '@/hooks/web/useDesign'
import { normalizeLayout } from '@/utils/layout'

const { variables } = useDesign()

const appStore = useAppStore()

// 原生執行時 props 宣告，保留尺寸取值的執行時驗證與預設 default；props 仍 provide 給 configGlobal 使用方
const props = defineProps({
  size: {
    type: String as PropType<ComponentSize>,
    default: 'default',
    validator: (v: string) => ['default', 'small', 'large'].includes(v)
  }
})

provide('configGlobal', props)

// 初始化所有主題色
onMounted(() => {
  appStore.setCssVarTheme()
})

const { width } = useWindowSize()

// 監聽視窗變化
watch(
  () => width.value,
  (width: number) => {
    if (width < 768) {
      // 只在從桌面進入移動端時收起選單；已處於移動端時寬度再變化，保留使用者展開的選單
      if (!appStore.getMobile) {
        appStore.setMobile(true)
        appStore.setCollapse(true)
      }
      setCssVar('--left-menu-min-width', '0')
      normalizeLayout(appStore.getLayout) !== 'sidebar-nav'
        ? appStore.setLayout('sidebar-nav')
        : undefined
    } else {
      if (appStore.getMobile) {
        appStore.setMobile(false)
        // 移動端強制的 sidebar-nav 未寫快取，回到桌面端恢復使用者選擇的佈局
        appStore.restoreLayout()
      }
      // 桌面端去掉移動端寫入的內聯值，回落 var.css 的摺疊寬度（72px），尺寸只在 var.css 維護
      document.documentElement.style.removeProperty('--left-menu-min-width')
    }
  },
  {
    immediate: true
  }
)

// 多語言相關
const localeStore = useLocaleStore()

const currentLocale = computed(() => localeStore.currentLocale)
</script>

<template>
  <ElConfigProvider
    :namespace="variables.elNamespace"
    :locale="currentLocale.elLocale"
    :message="{ max: 5 }"
    :size="size"
  >
    <slot></slot>
  </ElConfigProvider>
</template>
