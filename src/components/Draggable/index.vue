<template>
  <el-text type="info" size="small"> 拖動左上角的小圓點可對其排序 </el-text>
  <VueDraggable
    :list="formData"
    :force-fallback="false"
    :animation="200"
    handle=".drag-icon"
    class="m-t-8px"
    item-key="index"
  >
    <template #item="{ element, index }">
      <div
        class="mb-4px flex flex-col gap-4px border border-gray-2 border-rounded rounded border-solid p-8px"
      >
        <!-- 操作按鈕區 -->
        <div
          class="m--8px m-b-4px flex flex-row items-center justify-between p-8px"
          style="background-color: var(--app-content-bg-color)"
        >
          <el-tooltip content="拖動排序">
            <Icon
              icon="ic:round-drag-indicator"
              class="drag-icon cursor-move"
              style="color: #8a909c"
            />
          </el-tooltip>
          <el-tooltip content="刪除">
            <Icon
              icon="ep:delete"
              class="cursor-pointer text-red-5"
              v-if="formData.length > min"
              @click="handleDelete(index)"
            />
          </el-tooltip>
        </div>
        <!-- 內容區 -->
        <slot :element="element" :index="index"></slot>
      </div>
    </template>
  </VueDraggable>
  <el-tooltip :disabled="limit < 1" :content="`最多新增${limit}個`">
    <el-button
      type="primary"
      plain
      class="m-t-4px w-full"
      :disabled="limit > 0 && formData.length >= limit"
      @click="handleAdd"
    >
      <Icon icon="ep:plus" /><span>新增</span>
    </el-button>
  </el-tooltip>
</template>

<script setup lang="ts">
// 拖拽元件
import VueDraggable from 'vuedraggable'
import { useVModel } from '@vueuse/core'
import type { PropType } from 'vue'
import { cloneDeep } from 'lodash-es'

// 拖拽元件封裝
defineOptions({ name: 'Draggable' })

// 定義屬性
const props = defineProps({
  // 繫結值
  modelValue: { type: Array as PropType<any[]>, required: true },
  // 空的元素：點選新增按鈕時，建立元素並新增到列表；預設為空物件
  emptyItem: { type: null, default: () => ({}) },
  // 數量限制：預設為0，表示不限制
  limit: { type: Number, default: 0 },
  // 最小數量：預設為1
  min: { type: Number, default: 1 }
})
// 定義事件
const emit = defineEmits(['update:modelValue'])
const formData = useVModel(props, 'modelValue', emit)

// 處理新增
const handleAdd = () => formData.value.push(cloneDeep(props.emptyItem || {}))
// 處理刪除
const handleDelete = (index: number) => formData.value.splice(index, 1)
</script>

<style scoped lang="scss"></style>
