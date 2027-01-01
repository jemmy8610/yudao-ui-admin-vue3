<!-- 尺寸寫在 DataV 元件根節點上（同 widgetDecoration）：DataV 只監聽自身根節點的 style 變化重新計算尺寸，
     寫在外層 div 上時，設計器裡拖動改變大小後邊框不跟隨 -->
<script lang="ts">
import { defineAsyncComponent } from 'vue'

// DataV 邊框/裝飾（@kjgl77/datav-vue3，Vue 3 版）只在用到時動態載入，不靜態匯入、不全域性註冊。
// 樣式 dist/style.css 隨同一次動態載入注入（其選擇器均以 .dv- 為字首）。
const asyncComponents = {}

/** 按 showtype 載入 DataV 邊框元件 */
function getDvComponent(showtype) {
  // showtype 形如 'dv-border-Box-3'，對應 datav-vue3 的具名匯出 BorderBox3
  const match = /(\d+)$/.exec(showtype || '')
  if (!match) {
    return null
  }
  const exportName = 'BorderBox' + match[1]
  if (!asyncComponents[exportName]) {
    asyncComponents[exportName] = defineAsyncComponent(async () => {
      const [mod] = await Promise.all([
        import('@kjgl77/datav-vue3'),
        import('@kjgl77/datav-vue3/dist/style.css')
      ])
      return mod[exportName]
    })
  }
  return asyncComponents[exportName]
}
</script>

<script lang="ts" setup>
defineOptions({ name: 'WidgetBorder' })

const props = withDefaults(
  defineProps<{
    value?: Record<string, any>
    ispreview?: boolean
    widgetIndex?: number // 當前元件，在工作區變數widgetInWorkbench中的索引
  }>(),
  {
    widgetIndex: 0
  }
)

const dvComponent = computed(() => getDvComponent(props.value!.setup.showtype))
const styleObj = computed(() => {
  const optionsStyle = props.value!.position // 樣式
  return {
    position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
    width: optionsStyle.width + 'px',
    height: optionsStyle.height + 'px',
    left: optionsStyle.left + 'px',
    top: optionsStyle.top + 'px'
  }
})
</script>

<template>
  <div>
    <component :is="dvComponent" :style="styleObj" />
  </div>
</template>
