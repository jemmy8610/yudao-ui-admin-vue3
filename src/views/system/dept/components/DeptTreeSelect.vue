<!--
  部門樹選擇元件（通用複用）

  功能：搜尋輸入框 + 部門樹，支援點選同一節點取消選中
  Props:
    filterPlaceholder — 搜尋輸入框佔位文字（預設 '請輸入部門名稱'）
  Events:
    node-click(deptId: number | undefined) — 點選節點後觸發，取消選中時傳 undefined
  Expose:
    reset() — 清空選中狀態（供外部重置按鈕呼叫）
-->
<template>
  <div class="h-full">
    <el-input v-model="filterText" class="p-[15px]" clearable :placeholder="filterPlaceholder">
      <template #prefix>
        <Icon icon="ep:search" />
      </template>
    </el-input>
    <el-scrollbar class="!h-[calc(100%-32px-30px)]">
      <el-tree
        ref="treeRef"
        :data="deptList"
        :expand-on-click-node="false"
        :filter-node-method="filterNode"
        :props="defaultProps"
        default-expand-all
        highlight-current
        node-key="id"
        @node-click="handleNodeClick"
      />
    </el-scrollbar>
  </div>
</template>

<script setup lang="ts">
import { ElTree } from 'element-plus'
import * as DeptApi from '@/api/system/dept'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'DeptTreeSelect' })

withDefaults(
  defineProps<{
    filterPlaceholder?: string // 搜尋輸入框佔位文字
  }>(),
  {
    filterPlaceholder: '請輸入部門名稱'
  }
)

const emit = defineEmits<{
  'node-click': [deptId: number | undefined]
}>()

const filterText = ref('') // 過濾關鍵字
const deptList = ref<Tree[]>([]) // 部門樹資料
const treeRef = ref<InstanceType<typeof ElTree>>() // 樹 Ref
let currentNodeId: number | null = null // 當前選中的節點 ID

/** 載入部門樹 */
const loadTree = async () => {
  const res = await DeptApi.getSimpleDeptList()
  deptList.value = handleTree(res)
}

/** 基於名字過濾 */
const filterNode = (name: string, data: Tree) => {
  if (!name) return true
  return data.name.includes(name)
}

/** 監聽過濾關鍵字 */
watch(filterText, (val) => {
  treeRef.value?.filter(val)
})

/** 處理節點點選：支援點選同一節點取消選中 */
const handleNodeClick = (row: { [key: string]: any }) => {
  if (currentNodeId === row.id) {
    // 再次點選同一節點 → 取消選中
    treeRef.value?.setCurrentKey(undefined)
    currentNodeId = null
    emit('node-click', undefined)
  } else {
    // 選中新節點
    currentNodeId = row.id
    emit('node-click', row.id)
  }
}

/** 清空選中狀態（供外部重置按鈕呼叫） */
const reset = () => {
  currentNodeId = null
  filterText.value = ''
  treeRef.value?.setCurrentKey(undefined)
}

const setCurrent = (deptId: number) => {
  treeRef.value?.setCurrentKey(deptId)
}

defineExpose({ reset, setCurrent })

/** 初始化 */
onMounted(async () => {
  await loadTree()
})
</script>
