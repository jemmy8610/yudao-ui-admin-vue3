<!-- SQL、指令碼、JSON 編輯器：複用 AJ 報表專用的 AjMonacoEditor（Monaco），固定高度並加邊框；SQL 模式另接關鍵字、引數補全 -->
<script lang="ts" setup>
import type * as Monaco from 'monaco-editor/esm/vs/editor/editor.api'
import type { CodeEditorValidation } from '@/components/code-editor'
import type { MonacoLike, SqlParamHint } from '@/views/report/ajreport/utils'

import {
  AJ_EDITOR_MODE,
  bindSqlParamHints,
  registerSqlCompletion
} from '@/views/report/ajreport/utils'

import { AjMonacoEditor } from '../../components/aj-monaco-editor'

defineOptions({ name: 'ReportAjScriptEditor' })

const props = withDefaults(
  defineProps<{
    height?: string
    mode?: string // 編輯器模式，取 AJ_EDITOR_MODE
    readonly?: boolean
    paramHints?: SqlParamHint[] // SQL 引數補全：當前表單的引數和登入使用者變數，補全時現取
  }>(),
  {
    height: '240px',
    mode: AJ_EDITOR_MODE.SQL,
    readonly: false,
    paramHints: () => []
  }
)
const emit = defineEmits<{ validate: [result: CodeEditorValidation] }>()

const modelValue = defineModel<string>({ default: '' })

let monacoApi: MonacoLike | undefined
let modelUri: string | undefined
let sqlCompletion: { dispose(): void } | undefined
let unbindParamHints: (() => void) | undefined

/** SQL 模式時接上關鍵字、引數補全，其他模式釋放；引數按本編輯器的 model 登記，補全時讀取最新的 paramHints */
function syncSqlCompletion() {
  if (!monacoApi) {
    return
  }
  if (props.mode === AJ_EDITOR_MODE.SQL) {
    if (!sqlCompletion) {
      sqlCompletion = registerSqlCompletion(monacoApi)
    }
    if (modelUri && !unbindParamHints) {
      unbindParamHints = bindSqlParamHints(modelUri, () => props.paramHints)
    }
  } else {
    unbindParamHints?.()
    unbindParamHints = undefined
    sqlCompletion?.dispose()
    sqlCompletion = undefined
  }
}

/** 編輯器掛載後拿到 Monaco 名稱空間和 model，接上 SQL 補全 */
function handleReady(editor: Monaco.editor.IStandaloneCodeEditor, monaco: typeof Monaco) {
  monacoApi = monaco as unknown as MonacoLike
  modelUri = editor.getModel()?.uri.toString()
  syncSqlCompletion()
}

watch(() => props.mode, syncSqlCompletion)

/** 解除安裝 */
onBeforeUnmount(() => {
  unbindParamHints?.()
  unbindParamHints = undefined
  sqlCompletion?.dispose()
  sqlCompletion = undefined
})
</script>

<template>
  <div class="w-full" :style="{ height }">
    <AjMonacoEditor
      v-model:value="modelValue"
      :mode="mode"
      :readonly="readonly"
      bordered
      @validate="emit('validate', $event)"
      @ready="handleReady"
    />
  </div>
</template>
