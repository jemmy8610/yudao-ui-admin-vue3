<!-- 基於 ruoyi-vue3 的 Pagination 重構，核心是簡化無用的屬性，並使用 ts 重寫 -->
<template>
  <el-pagination
    v-show="total > 0"
    v-model:current-page="currentPage"
    v-model:page-size="pageSize"
    :background="true"
    :page-sizes="[10, 20, 30, 50, 100]"
    :pager-count="pagerCount"
    :total="total"
    :small="isSmall"
    class="float-right mb-15px mt-15px"
    layout="total, sizes, prev, pager, next, jumper"
    @size-change="handleSizeChange"
    @current-change="handleCurrentChange"
  />
</template>
<script lang="ts" setup>
import { computed, watchEffect } from 'vue'
import { useAppStore } from '@/store/modules/app'

defineOptions({ name: 'Pagination' })

// 此處解決了當全域性size為small的時候分頁元件樣式太大的問題
const appStore = useAppStore()
const layoutCurrentSize = computed(() => appStore.currentSize)
const isSmall = ref<boolean>(layoutCurrentSize.value === 'small')
watchEffect(() => {
  isSmall.value = layoutCurrentSize.value === 'small'
})

const props = defineProps({
  // 總條目數
  total: {
    required: true,
    type: Number
  },
  // 目前頁數：pageNo
  page: {
    type: Number,
    default: 1
  },
  // 每頁顯示條目個數：pageSize
  limit: {
    type: Number,
    default: 20
  },
  // 設定最大頁碼按鈕數。 頁碼按鈕的數量，當總頁數超過該值時會摺疊
  // 移動端頁碼按鈕的數量端預設值 5
  pagerCount: {
    type: Number,
    default: document.body.clientWidth < 992 ? 5 : 7
  }
})

const emit = defineEmits(['update:page', 'update:limit', 'pagination'])
const currentPage = computed({
  get() {
    return props.page
  },
  set(val) {
    // 觸發 update:page 事件，更新 limit 屬性，從而更新 pageNo
    emit('update:page', val)
  }
})
const pageSize = computed({
  get() {
    return props.limit
  },
  set(val) {
    // 觸發 update:limit 事件，更新 limit 屬性，從而更新 pageSize
    emit('update:limit', val)
  }
})
const handleSizeChange = (val) => {
  // 如果修改後超過最大頁面，強制跳轉到第 1 頁
  if (currentPage.value * val > props.total) {
    currentPage.value = 1
  }
  // 觸發 pagination 事件，重新載入列表
  emit('pagination', { page: currentPage.value, limit: val })
}
const handleCurrentChange = (val) => {
  // 觸發 pagination 事件，重新載入列表
  emit('pagination', { page: val, limit: pageSize.value })
}
</script>
