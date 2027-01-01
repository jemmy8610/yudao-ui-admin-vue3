<!-- 設計器 JSON 配置項（靜態資料等）的編輯器：能解析成 JSON 時才回寫物件、陣列，非法草稿保留文字並顯示解析錯誤 -->
<script lang="ts" setup>
import type { CodeEditorValidation } from '@/components/code-editor'

import { AJ_EDITOR_MODE } from '@/views/report/ajreport/utils'

import { AjMonacoEditor } from '../../../../components/aj-monaco-editor'

defineOptions({ name: 'ReportAjDashboardJsonCodeEditor' })

const props = withDefaults(
  defineProps<{
    height?: string // 編輯區高度
    mode?: string // view 只讀，其他可編輯
    modelValue?: unknown
  }>(),
  {
    height: '400px',
    mode: 'view',
    modelValue: undefined
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: unknown]
  validate: [result: CodeEditorValidation]
}>()

/** 當前值轉成編輯文字；未設值時同原來的編輯器從空物件開始 */
function stringify(value: unknown) {
  try {
    return JSON.stringify(value === undefined || value === '' ? {} : value, null, 2)
  } catch {
    return ''
  }
}

const text = ref(stringify(props.modelValue)) // 編輯中的 JSON 文字
const error = ref('') // 編輯文字的 JSON 解析錯誤
let lastEmitted: unknown // 最近一次回寫的值，用於識別自己回寫引起的變化

/** 編輯文字變化：合法時回寫解析後的值 */
function handleChange(value: string) {
  try {
    lastEmitted = JSON.parse(value)
  } catch {
    return // 輸入中途不是合法 JSON：不回寫
  }
  emit('update:modelValue', lastEmitted)
}

/** 記錄並轉出校驗結果 */
function handleValidate(result: CodeEditorValidation) {
  error.value = result.valid ? '' : result.message!
  emit('validate', result)
}

/** 外部改了值（不是本編輯器回寫的）時重新顯示；父級是響應式物件時讀回的是回寫值的代理，按原始值比較 */
watch(
  () => props.modelValue,
  (value) => {
    if (toRaw(value) !== lastEmitted) {
      text.value = stringify(value)
    }
  },
  { deep: true }
)
</script>

<template>
  <div>
    <div :style="{ height }">
      <AjMonacoEditor
        v-model:value="text"
        :mode="AJ_EDITOR_MODE.JSON"
        :readonly="mode === 'view'"
        bordered
        @change="handleChange"
        @validate="handleValidate"
      />
    </div>
    <div v-if="error" class="mt-4px text-12px text-[var(--el-color-danger)]">
      JSON 格式錯誤：{{ error }}
    </div>
  </div>
</template>
