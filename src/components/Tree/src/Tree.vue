<script lang="ts" setup>
import { computed, CSSProperties, onBeforeUnmount, ref } from 'vue'
import { ElTree } from 'element-plus'

defineOptions({ name: 'Tree' })

interface TreeProps {
  data: any[]
  treeProps?: Record<string, any>
  width?: string
  height?: string
}

const props = defineProps<TreeProps>()

const emit = defineEmits<{
  (e: 'node-click', nodeData: any): void
  (e: 'node-expand', nodeData: any): void
  (e: 'node-collapse', nodeData: any): void
}>()

const treeContainer = ref<HTMLElement | null>(null)
const showTreeMenu = ref(false)
const contextNode = ref<any>(null)

const menuStyle = ref<CSSProperties>({})

const defaultWidth = '300px'
const defaultHeight = '400px'

// 關閉選單，同時移除本元件註冊在 document 上的監聽
const closeTreeMenu = () => {
  showTreeMenu.value = false
  document.removeEventListener('click', closeTreeMenu)
  document.removeEventListener('contextmenu', closeTreeMenu)
}

// 右鍵選單事件處理函式
// ElTree 存在 node-contextmenu 監聽時會阻止該次右鍵事件冒泡，因此開啟選單的這次右鍵不會觸發 document 上的關閉監聽
const openTreeMenu = (event: MouseEvent, data: any) => {
  contextNode.value = data
  const container = treeContainer.value
  if (!container) return

  const containerRect = container.getBoundingClientRect()
  const nodeRect = (event.target as HTMLElement).getBoundingClientRect()

  // 計算選單相對於父容器定位的座標（加上容器滾動距離）
  const top = nodeRect.top - containerRect.top + container.scrollTop
  const left = nodeRect.left - containerRect.left + container.scrollLeft

  menuStyle.value = {
    position: 'absolute',
    top: `${top + 20}px`,
    left: `${left + 20}px`
  }

  showTreeMenu.value = true

  // 點選其他地方或再次右鍵關閉選單
  document.addEventListener('click', closeTreeMenu)
  document.addEventListener('contextmenu', closeTreeMenu)
}

// 節點點選事件
const handleNodeClick = (data: any) => {
  emit('node-click', data)
  closeTreeMenu()
}

// 節點展開事件
const handleNodeExpand = (data: any) => {
  emit('node-expand', data)
  closeTreeMenu()
}

// 節點關閉事件
const handleNodeCollapse = (data: any) => {
  emit('node-collapse', data)
  closeTreeMenu()
}

// 計算容器樣式，寬高隨 props 變化
const containerStyle = computed<CSSProperties>(() => ({
  position: 'relative',
  overflow: 'auto',
  width: props.width ?? defaultWidth,
  height: props.height ?? defaultHeight
}))

// 選單開啟期間解除安裝時，移除 document 上的監聽
onBeforeUnmount(() => {
  document.removeEventListener('click', closeTreeMenu)
  document.removeEventListener('contextmenu', closeTreeMenu)
})
</script>

<template>
  <div ref="treeContainer" :style="containerStyle" class="tree-container">
    <ElTree
      v-bind="treeProps"
      :data="data"
      @node-click="handleNodeClick"
      @node-expand="handleNodeExpand"
      @node-collapse="handleNodeCollapse"
      @node-contextmenu="openTreeMenu"
    >
      <template #default="{ node }">
        <!-- 如果使用者提供了 render-node slot，則渲染使用者的內容 -->
        <template v-if="$slots['render-node']">
          <slot :node="node" name="render-node"></slot>
        </template>
        <!-- 否則使用預設節點顯示（node.label） -->
        <template v-else>
          <span>{{ node.label }}</span>
        </template>
      </template>
    </ElTree>
    <div v-show="showTreeMenu" :style="menuStyle" class="treeMenu">
      <!-- 使用者透過 context-menu slot 來自定義選單內容 -->
      <slot :data="contextNode" :node="contextNode" name="context-menu">
        <div style="padding: 8px">未定義選單</div>
      </slot>
    </div>
    <slot></slot>
  </div>
</template>

<style lang="scss" scoped>
.treeMenu {
  position: absolute;
  padding: 5px;
  font-size: 14px;
  color: var(--el-text-color-regular);
  background-color: var(--el-bg-color-overlay);
  border: 1px solid var(--el-border-color-light);
  border-radius: 5px;
  box-shadow: var(--el-box-shadow-light);

  &::after {
    position: absolute;

    /* 將箭頭向上移動到選單外部 */
    top: -6px;
    left: 50%;
    border-right: 6px solid transparent;
    border-bottom: 6px solid var(--el-border-color-light);

    /* 建立一個向上的箭頭 */
    border-left: 6px solid transparent;
    content: '';
    transform: translateX(-50%);
  }
}
</style>
