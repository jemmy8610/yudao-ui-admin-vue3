<script lang="ts">
import { defineAsyncComponent } from 'vue'

// DataV 邊框/裝飾（@kjgl77/datav-vue3，Vue 3 版）只在用到時動態載入，不靜態匯入、不全域性註冊。
// 樣式 dist/style.css 隨同一次動態載入注入（其選擇器均以 .dv- 為字首）。
const asyncComponents = {}

/** 按 showtype 載入 DataV 裝飾元件 */
function getDvComponent(showtype) {
  // showtype 形如 'dv-decoration-3'，對應 datav-vue3 的具名匯出 Decoration3
  const match = /(\d+)$/.exec(showtype || '')
  if (!match) {
    return null
  }
  const exportName = 'Decoration' + match[1]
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
defineOptions({ name: 'WidgetDecoration' })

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
