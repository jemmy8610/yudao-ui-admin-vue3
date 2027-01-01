<!-- 報表檢視頁 -->
<script lang="ts" setup>
import type { Component } from 'vue'
import type { AjReportRespVO } from '@/api/report/ajreport/report'

import { useAppStore } from '@/store/modules/app'
import { getReportByCode } from '@/api/report/ajreport/report'
import { AJ_REPORT_TYPE } from '@/utils/constants'

/**
 * 看錶宿主頁：業務選單掛載的看錶頁（路由查詢引數 reportCode）。
 * 先用 getReportByCode 取報表型別（列印模板的編碼按不存在處理），再用對應型別的檢視器渲染；
 * 檢視器加 key（型別 + 編碼），編碼變化時重建，晚到的舊請求結果丟棄。
 */
defineOptions({ name: 'ReportAjReport' })

const viewers: Record<string, Component> = {
  [AJ_REPORT_TYPE.DASHBOARD]: defineAsyncComponent(() => import('../dashboard/viewer/index.vue')),
  [AJ_REPORT_TYPE.EXCEL]: defineAsyncComponent(() => import('../document/excel/viewer/index.vue')),
  [AJ_REPORT_TYPE.WORD]: defineAsyncComponent(() => import('../document/word/viewer/index.vue')),
  [AJ_REPORT_TYPE.PDF]: defineAsyncComponent(() => import('../document/pdf/viewer/index.vue'))
} // 各檢視器體積大，按型別非同步載入

const route = useRoute()
const appStore = useAppStore()

const loading = ref(false)
const errorMessage = ref('')
const report = ref<AjReportRespVO>()

const reportCode = computed(() => {
  const code = route.query.reportCode
  return String(Array.isArray(code) ? code[0] || '' : code || '').trim()
})
const viewerComponent = computed(() => (report.value ? viewers[report.value.type] : undefined))
const viewerKey = computed(() => `${report.value?.type}:${report.value?.code}`)

/**
 * 容器高度：視口高度減去頂部工具欄、標籤欄、頁尾（顯示時）和內容區上下內邊距，
 * 變數同 layout/components/AppView.vue
 */
const hostHeight = computed(
  () =>
    `calc(100vh - var(--top-tool-height) - var(--tags-view-height) - ${
      appStore.getFooter ? 'var(--app-footer-height) - ' : ''
    }2 * var(--app-content-padding))`
)

/** 按編碼取報表型別 */
async function load(code: string) {
  report.value = undefined
  errorMessage.value = ''
  if (!code) {
    loading.value = false
    errorMessage.value = '缺少報表編碼（reportCode）'
    return
  }
  loading.value = true
  try {
    const result = await getReportByCode(code, true)
    if (!result) {
      errorMessage.value = '報表不存在或沒有檢視許可權'
    } else if (!viewers[result.type]) {
      errorMessage.value = `暫不支援檢視該型別的報表（${result.type}）`
    } else {
      report.value = result
    }
  } catch (error: any) {
    errorMessage.value = error?.message || '報表不存在或沒有檢視許可權'
  } finally {
    loading.value = false
  }
}

watch(reportCode, (code) => load(code), { immediate: true })
</script>

<template>
  <!-- 看錶宿主頁：按報表編碼取型別，再渲染對應型別的檢視器（內嵌模式）。容器高度按佈局的 CSS 變數計算 -->
  <div class="overflow-hidden bg-white" :style="{ height: hostHeight }" v-loading="loading">
    <ElEmpty
      v-if="!loading && errorMessage"
      class="h-full"
      :description="errorMessage || '報表不存在或沒有檢視許可權'"
    />
    <component
      :is="viewerComponent"
      v-else-if="viewerComponent && report"
      :key="viewerKey"
      :report-code="report.code"
      embedded
    />
  </div>
</template>
