<!-- AJ 報表專用的程式碼編輯器（Monaco）：只引入編輯器核心、sql / javascript / java 基礎高亮和一個 editor worker，經 aj-monaco-editor 非同步載入 -->
<script lang="ts" setup>
import type { CodeEditorProps, CodeEditorValidation } from '@/components/code-editor'

import * as monaco from 'monaco-editor/esm/vs/editor/editor.api'
// 編輯器核心功能貢獻（補全、查詢、剪貼簿、括號匹配等）；不含任何語言服務
import 'monaco-editor/esm/vs/editor/editor.all.js'
import 'monaco-editor/esm/vs/basic-languages/sql/sql.contribution'
import 'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution'
import 'monaco-editor/esm/vs/basic-languages/java/java.contribution'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'

import { useAppStore } from '@/store/modules/app'

import { AJ_EDITOR_MODE } from '@/views/report/ajreport/utils'

defineOptions({ name: 'ReportAjMonacoEditor' })

// 只配基礎的 editor worker；宿主其他地方已經配置過 MonacoEnvironment 時不覆蓋
if (!self.MonacoEnvironment) {
  self.MonacoEnvironment = { getWorker: () => new EditorWorker() }
}

const props = withDefaults(defineProps<Omit<CodeEditorProps, 'autoFormat'>>(), {
  mode: AJ_EDITOR_MODE.JSON,
  value: '',
  readonly: false,
  bordered: false
})
const emit = defineEmits<{
  'update:value': [value: string]
  change: [value: string]
  validate: [result: CodeEditorValidation]
  ready: [editor: monaco.editor.IStandaloneCodeEditor, monacoApi: typeof monaco]
}>()

const MARKER_OWNER = 'aj-monaco-editor-json' // JSON 錯誤標記的歸屬，只清除本元件設定的標記

const appStore = useAppStore()
const containerRef = ref<HTMLElement>()

let editor: monaco.editor.IStandaloneCodeEditor | undefined
let applyingExternalValue = false // 外部賦值時不回寫 update:value
let lastValidation: CodeEditorValidation | undefined // 上次通知的校驗結果，結果不變時不重複通知

/** 編輯器模式到 Monaco 語言 id：JSON 沒有引入語言服務，借用 javascript 的語法高亮 */
function getMonacoLanguage() {
  return props.mode === AJ_EDITOR_MODE.JSON ? AJ_EDITOR_MODE.JAVASCRIPT : props.mode
}

/** 按明暗主題取 Monaco 主題 */
function getTheme() {
  return appStore.getIsDark ? 'vs-dark' : 'vs'
}

/** 從 JSON.parse 的錯誤資訊裡取出錯位置（Chrome 帶 position，Firefox 帶 line / column），取不到時標在末尾 */
function getErrorPosition(model: monaco.editor.ITextModel, text: string, errorMessage: string) {
  const lineColumn = /line (\d+) column (\d+)/.exec(errorMessage)
  if (lineColumn) {
    return {
      lineNumber: Number(lineColumn[1]),
      column: Number(lineColumn[2])
    }
  }
  const position = /position (\d+)/.exec(errorMessage)
  return model.getPositionAt(position ? Number(position[1]) : text.length)
}

/** json 模式：校驗當前文字，在編輯器中標出錯誤位置，校驗結果有變化時通知呼叫方；其他模式清除標記 */
function validateJson() {
  const model = editor?.getModel()
  if (!model) {
    return
  }
  if (props.mode !== AJ_EDITOR_MODE.JSON) {
    monaco.editor.setModelMarkers(model, MARKER_OWNER, [])
    lastValidation = undefined
    return
  }
  const text = model.getValue()
  let result: CodeEditorValidation = { valid: true }
  const markers: monaco.editor.IMarkerData[] = []
  if (!text.trim()) {
    result = { valid: false, message: 'JSON 內容不能為空' }
  } else {
    try {
      JSON.parse(text)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      result = { valid: false, message }
      const { lineNumber, column } = getErrorPosition(model, text, message)
      markers.push({
        severity: monaco.MarkerSeverity.Error,
        message,
        startLineNumber: lineNumber,
        startColumn: column,
        endLineNumber: lineNumber,
        endColumn: column + 1
      })
    }
  }
  monaco.editor.setModelMarkers(model, MARKER_OWNER, markers)
  if (lastValidation?.valid !== result.valid || lastValidation?.message !== result.message) {
    lastValidation = result
    emit('validate', result)
  }
}

watch(
  () => props.value,
  (value) => {
    if (!editor || editor.getValue() === value) {
      return
    }
    applyingExternalValue = true
    try {
      editor.setValue(value)
    } finally {
      applyingExternalValue = false
    }
  }
)

watch(
  () => props.readonly,
  (readOnly) => editor?.updateOptions({ readOnly })
)

watch(
  () => props.mode,
  () => {
    const model = editor?.getModel()
    if (model) {
      monaco.editor.setModelLanguage(model, getMonacoLanguage())
    }
    validateJson()
  }
)

/** 跟隨宿主亮/暗主題（Monaco 的主題是全域性的） */
watch(
  () => appStore.getIsDark,
  () => monaco.editor.setTheme(getTheme())
)

/** 初始化 */
onMounted(() => {
  if (!containerRef.value) {
    return
  }
  editor = monaco.editor.create(containerRef.value, {
    value: props.value,
    language: getMonacoLanguage(),
    theme: getTheme(),
    readOnly: props.readonly,
    automaticLayout: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    tabSize: 2,
    fontSize: 13,
    lineNumbers: 'on'
  })
  editor.onDidChangeModelContent(() => {
    validateJson()
    if (applyingExternalValue) {
      return
    }
    const value = editor!.getValue()
    emit('update:value', value)
    emit('change', value)
  })
  validateJson()
  emit('ready', editor, monaco)
})

/** 解除安裝 */
onBeforeUnmount(() => {
  const model = editor?.getModel()
  editor?.dispose()
  model?.dispose()
  editor = undefined
})
</script>

<template>
  <!-- Esc 用來關閉編輯器內的補全提示，不能冒泡到外層彈窗，否則會關掉彈窗並丟失未儲存的內容 -->
  <div
    class="relative w-full h-full"
    :class="{ 'border border-solid border-[var(--el-border-color)] rounded-4px': bordered }"
    @keydown.esc.stop
  >
    <div ref="containerRef" class="w-full h-full"></div>
  </div>
</template>

<style lang="scss">
/*
 * Monaco 自帶的樣式裡有一個全域性的 @keyframes progress（進度條動畫，編輯器裡用不到），
 * 會覆蓋 Element Plus el-progress 條紋動畫同名的 keyframes。這裡在 Monaco 樣式之後恢復 Element Plus 的定義。
 * keyframes 不能寫在 scoped 裡（會被改名），所以單獨一個非 scoped 塊。
 */
@keyframes progress {
  0% {
    background-position: 0 0;
  }

  100% {
    background-position: 32px 0;
  }
}
</style>
