import { defineAsyncComponent } from 'vue'

/**
 * AJ 報表專用的程式碼編輯器（Monaco）：編輯器渲染時才載入 Monaco 和 worker，呼叫方按普通元件匯入。
 * 單獨成目錄：資料集、大屏從這裡匯入，不經 components/index.ts 連帶打包 ReportCard、ViewScopeFormItems 等元件
 */
export const AjMonacoEditor = defineAsyncComponent(() => import('../monaco-editor.vue'))
