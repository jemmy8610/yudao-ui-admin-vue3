<template>
  <div ref="jsonEditorContainer" class="json-editor" :style="{ height }"></div>
</template>
<script setup lang="ts">
import { useVModel } from '@vueuse/core'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import JSONEditor, { JSONEditorMode, JSONEditorOptions } from 'jsoneditor'
import 'jsoneditor/dist/jsoneditor.min.css'
import { JsonEditorEmits, JsonEditorExpose, JsonEditorProps } from '../types'

/** 基於 https://github.com/josdejong/jsoneditor 二次封裝元件，提供 JSON 編輯器功能。 */
defineOptions({ name: 'JsonEditor' })

const props = withDefaults(defineProps<JsonEditorProps>(), {
  mode: 'view' as JSONEditorMode,
  height: '400px',
  showModeSelection: false,
  showNavigationBar: false,
  showStatusBar: false,
  showMainMenuBar: true
})

const emits = defineEmits<JsonEditorEmits>()
const jsonObj = useVModel(props, 'modelValue', emits) as Ref<any>
const jsonEditorContainer = ref<HTMLElement | null>(null)
let jsonEditor: JSONEditor | null = null

// 高度跟隨 props 變化
const height = computed(() => props.height)

// 讀取編輯器目前 JSON；code / text 模式下文字草稿無法解析（如輸入到一半）時 valid 為 false
const readEditorJson = (): { valid: boolean; value?: any } => {
  try {
    return { valid: true, value: jsonEditor?.get() }
  } catch {
    return { valid: false }
  }
}

// v-model 未設值（undefined、''）時沿用 SDK 的空物件初值；false / 0 / null 為合法 JSON，原樣使用
const getModelJson = () => {
  return jsonObj.value === undefined || jsonObj.value === '' ? {} : jsonObj.value
}

// 編輯器本次寫回 v-model 的 JSON 文字（僅在同一輪更新內有效）：其回聲到達時不再回寫編輯器，避免覆蓋其後輸入的（可能無效的）草稿
let pendingEchoJson: string | undefined

// 初始化JSONEditor
const initJsonEditor = () => {
  if (!jsonEditorContainer.value) return

  // 合併預設配置和使用者自定義配置
  const options: JSONEditorOptions = {
    mode: props.mode,
    modes: props.showModeSelection
      ? (['tree', 'code', 'form', 'text', 'view', 'preview'] as JSONEditorMode[])
      : undefined,
    navigationBar: props.showNavigationBar,
    statusBar: props.showStatusBar,
    mainMenuBar: props.showMainMenuBar,
    onChange: () => {
      // 草稿暫時無效時不寫回 v-model、不觸發 change，保留最近一次有效值
      const current = readEditorJson()
      if (!current.valid) return
      const echoJson = JSON.stringify(current.value)
      pendingEchoJson = echoJson
      jsonObj.value = current.value
      // 回聲只在本次寫回觸發的同一輪更新中有效：父級未採納（如受控忽略）時隨後清除，不吞掉之後真實的父級賦值
      nextTick(() => {
        if (pendingEchoJson === echoJson) pendingEchoJson = undefined
      })
      emits('change', current.value)
    },
    onValidationError: (errors: any) => {
      emits('error', errors)
    },
    ...props.options
  } as JSONEditorOptions

  // 建立JSONEditor例項
  jsonEditor = new JSONEditor(jsonEditorContainer.value, options)

  // 設定初始值：false / 0 / null 也是合法 JSON；undefined、'' 保持 SDK 空初值
  if (jsonObj.value !== undefined && jsonObj.value !== '') {
    jsonEditor.set(jsonObj.value)
  }

  if (props.mode === 'view') {
    jsonEditor?.expandAll() // 預設展開全部
  }
}

// 監聽資料變化
watch(
  () => jsonObj.value,
  (newValue) => {
    if (!jsonEditor) return

    // 編輯器自身寫回的回聲（只消費一次）：編輯器已是該值或之後又有更新的草稿，不回寫
    const newJson = JSON.stringify(newValue)
    const isEcho = pendingEchoJson !== undefined && newJson === pendingEchoJson
    pendingEchoJson = undefined
    if (isEcho) return

    try {
      // 防止無限迴圈更新：內容相同時不更新；目前草稿無效時以父級值覆蓋（如取消編輯時重設）
      const current = readEditorJson()
      if (!current.valid || JSON.stringify(current.value) !== newJson) {
        jsonEditor.update(newValue)
      }
    } catch (error) {
      console.error('JSON更新失敗:', error)
    }
  },
  { deep: true }
)

// 監聽模式變化
watch(
  () => props.mode,
  (newMode) => {
    if (!jsonEditor) return
    try {
      try {
        jsonEditor.setMode(newMode)
      } catch (error) {
        // SDK 切換前需解析目前文字；草稿無效時先恢復為 v-model 最近一次有效值（空值為空物件）再切換，
        // 避免父級切回只讀（view）時停留在可編輯模式
        if (readEditorJson().valid) throw error
        jsonEditor.set(getModelJson())
        jsonEditor.setMode(newMode)
      }
      if (newMode === 'view') {
        jsonEditor.expandAll() // 與初始化一致，view 模式預設展開全部
      }
    } catch (error) {
      console.error('切換模式失敗:', error)
    }
  }
)

// 生命週期鉤子
onMounted(() => {
  initJsonEditor()
})

onBeforeUnmount(() => {
  if (jsonEditor) {
    jsonEditor.destroy()
    jsonEditor = null
  }
})

// 暴露方法
defineExpose<JsonEditorExpose>({
  // 取得編輯器例項，以便可以呼叫更多JSONEditor的原生方法
  getEditor: () => jsonEditor
})
</script>

<style lang="scss" scoped>
/* 隱藏 Ace 編輯器的 powered by ace 標記 */
:deep(.jsoneditor-menu) {
  /* 隱藏 powered by ace 標記 */
  .jsoneditor-poweredBy {
    display: none !important;
  }
}
</style>
