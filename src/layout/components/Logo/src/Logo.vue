<script lang="ts" setup>
import { computed, unref } from 'vue'
import { useAppStore } from '@/store/modules/app'
import { useDesign } from '@/hooks/web/useDesign'
import { getLayoutRenderMode, isHeaderNavLayout } from '@/utils/layout'

defineOptions({ name: 'Logo' })

const props = withDefaults(
  defineProps<{
    // 緊湊模式：只顯示圖片、隱藏標題；預設 false，標題按佈局與摺疊規則顯示
    compact?: boolean
  }>(),
  { compact: false }
)

const { getPrefixCls } = useDesign()

// 頂欄（非 classic 渲染模式）中的 Logo 加 `${prefixCls}--header` 修飾類，判斷按芋道佈局
const prefixCls = getPrefixCls('logo')

const appStore = useAppStore()

const title = computed(() => appStore.getTitle)

const layout = computed(() => appStore.getLayout)

const collapse = computed(() => appStore.getCollapse)

// 標題顯隱只由目前佈局與摺疊狀態決定：頂部 Logo（非 classic）始終顯示，
// 側欄 Logo（classic）隨摺疊隱藏；不依賴掛載時機與切換歷史；compact 時始終隱藏
const show = computed(
  () => !props.compact && (getLayoutRenderMode(unref(layout)) !== 'classic' || !unref(collapse))
)
</script>

<template>
  <div>
    <!-- 標題隱藏（compact 或側欄摺疊）時連結僅剩圖片，以 aria-label 保留可存取名稱 -->
    <router-link
      :aria-label="title"
      :class="[
        prefixCls,
        getLayoutRenderMode(layout) !== 'classic' ? `${prefixCls}--header` : '',
        'flex !h-[var(--logo-height)] min-w-0 items-center cursor-pointer px-10px relative decoration-none overflow-hidden'
      ]"
      to="/"
    >
      <!-- 圖片 38px、左右內距 10px；標題空間不足時省略，頂欄讓位給選單“更多”入口 -->
      <img class="h-38px w-38px flex-none" src="@/assets/imgs/logo.png" />
      <div
        v-if="show"
        :class="[
          'ml-10px min-w-0 truncate text-15px font-600 tracking-[-0.01em]',
          {
            'text-[var(--logo-title-text-color)]': getLayoutRenderMode(layout) === 'classic',
            'text-[var(--top-header-text-color)]':
              getLayoutRenderMode(layout) === 'topLeft' ||
              isHeaderNavLayout(layout) ||
              getLayoutRenderMode(layout) === 'cutMenu'
          }
        ]"
      >
        {{ title }}
      </div>
    </router-link>
  </div>
</template>
