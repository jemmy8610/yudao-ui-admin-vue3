<script lang="ts" setup>
/**
 * AJ 報表的列表卡片：大屏、資料包表、列印模板三個列表共用同一種卡片結構。
 * 只管外觀：封面（圖片或圖示）、名稱、編碼、勾選框；標籤、補充資訊、操作按鈕由父頁面用插槽放進來，
 * 許可權、跳轉、彈窗都在父頁面
 */
defineOptions({ name: 'ReportAjReportCard' })

const props = defineProps<{
  title: string // 名稱
  code?: string // 編碼
  icon: string // 沒有封面圖、封面圖載入失敗時顯示的圖示
  coverUrl?: string // 封面圖地址
  checkable?: boolean // 是否顯示勾選框（批次操作用）
  checked?: boolean // 是否已勾選
}>()

const emit = defineEmits<{ 'update:checked': [value: boolean] }>()

const coverFailed = ref(false) // 封面圖載入失敗：換回圖示；地址變了重新嘗試
watch(
  () => props.coverUrl,
  () => (coverFailed.value = false)
)
</script>

<template>
  <div
    class="flex flex-col overflow-hidden border rounded-6px border-solid bg-[var(--el-bg-color)] transition-shadow duration-200 hover:[box-shadow:var(--el-box-shadow-light)]"
    :class="
      checked ? 'border-[var(--el-color-primary)]' : 'border-[var(--el-border-color-lighter)]'
    "
  >
    <!-- 封面：有封面圖時顯示圖片，沒有或載入失敗時顯示圖示 -->
    <div
      class="relative h-140px flex items-center justify-center bg-[var(--el-fill-color-light)] text-[var(--el-text-color-placeholder)]"
    >
      <img
        v-if="coverUrl && !coverFailed"
        class="h-full w-full object-cover"
        :src="coverUrl"
        :alt="title"
        loading="lazy"
        @error="coverFailed = true"
      />
      <Icon v-else :icon="icon" :size="48" />
      <ElCheckbox
        v-if="checkable"
        class="!absolute left-10px top-4px"
        :model-value="checked"
        :aria-label="`選擇 ${title}`"
        @update:model-value="(value) => emit('update:checked', !!value)"
      />
    </div>
    <!-- 資訊 -->
    <div class="min-w-0 flex-1 px-14px py-10px">
      <div class="flex items-center gap-8px">
        <div
          class="min-w-0 flex-1 truncate text-15px text-[var(--el-text-color-primary)]"
          :title="title"
        >
          {{ title }}
        </div>
        <slot name="tags"></slot>
      </div>
      <div
        v-if="code"
        class="mt-4px truncate text-12px text-[var(--el-text-color-secondary)]"
        :title="code"
      >
        {{ code }}
      </div>
      <div class="mt-4px text-12px text-[var(--el-text-color-secondary)] leading-18px">
        <slot></slot>
      </div>
    </div>
    <!-- 操作：由父頁面按許可權放按鈕；一個都沒有時不佔位 -->
    <div
      class="report-card__actions flex items-center justify-around border-t border-t-solid border-t-[var(--el-border-color-lighter)] px-8px py-6px"
    >
      <slot name="actions"></slot>
    </div>
  </div>
</template>

<style scoped>
.report-card__actions:empty {
  display: none;
}
</style>
