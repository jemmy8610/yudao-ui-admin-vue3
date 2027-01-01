<script setup lang="ts">
/**
 * Word 文件容器（Univer docs + yudao-univer，yudao-univer 接入 Y5）：設計器、後臺預覽、匿名分享三個入口共用。
 *
 * 文件執行時是外接資源包的 docs 入口，首次用到時才下載（見 univerDocs.ts）；本元件只透過它暴露的介面操作文件，
 * 宿主的包裡沒有 Univer。元件解除安裝、重建文件時銷燬 Univer 例項。
 * 檢視（view）顯示的是服務端按查詢引數填好資料的文件快照，瀏覽器不取數、不填數；設計器（edit）讀寫帶明細行配置的模板快照。
 */
import type {
  AjWordRowLoop,
  AjWordSelection,
  UniverDocHandle,
  UniverDocMountOptions
} from './univer-docs'

import { loadUniverDocsRuntime } from './univer-docs'

defineOptions({ name: 'AjUniverDoc' })

const emit = defineEmits<{
  ready: []
  error: [error: Error]
  selection: [selection: AjWordSelection] // 游標、選區變化（設計器）
}>()

const containerRef = ref<HTMLElement>()
const loading = ref(false)
const errorMessage = ref('')

let handle: UniverDocHandle | null = null
// 當前文件掛載的節點：每次建立各用一個子節點，銷燬時連同節點一起移除
let mountElement: HTMLElement | null = null
// 元件是否已解除安裝：解除安裝後才完成的建立直接銷燬
let destroyed = false

/** 在元件內顯示載入失敗的提示並通知宿主；返回統一成 Error 的失敗原因，由呼叫方繼續丟擲 */
function fail(error: unknown) {
  const failure = error instanceof Error ? error : new Error(String(error))
  errorMessage.value = failure.message
  emit('error', failure)
  return failure
}

/** 銷燬當前文件 */
async function destroy() {
  const current = handle
  handle = null
  if (current) {
    try {
      current.dispose()
    } catch (error) {
      console.warn('[AjUniverDoc] 銷燬文件失敗', error)
    }
  }
  mountElement?.remove()
  mountElement = null
}

/**
 * 建立文件
 *
 * @param snapshot Univer 文件快照；為空時新建空文件
 * @param options mode 為 edit（設計器）或 view（只讀檢視）
 */
async function create(
  snapshot: Record<string, any> | null,
  options: Pick<UniverDocMountOptions, 'mode'> = {}
) {
  await destroy()
  loading.value = true
  errorMessage.value = ''
  try {
    // 1. 載入外接執行時的 docs 入口（首次下載，之後複用）
    const runtime = await loadUniverDocsRuntime()
    if (destroyed || !containerRef.value) {
      return
    }
    // 2. 掛到新的子節點上建立文件；建立失敗時移除節點
    const element = document.createElement('div')
    element.style.cssText = 'width:100%;height:100%'
    containerRef.value.appendChild(element)
    mountElement = element
    let created: UniverDocHandle
    try {
      created = await runtime.mountDocument(element, snapshot, {
        ...options,
        onSelection: (selection) => emit('selection', selection)
      })
    } catch (error) {
      element.remove()
      throw error
    }
    // 3. 建立期間已離開頁面：解除安裝時的銷燬拿不到這個例項，在這裡銷燬
    if (destroyed) {
      created.dispose()
      element.remove()
      return
    }
    handle = created
    emit('ready')
  } catch (error) {
    throw fail(error)
  } finally {
    loading.value = false
  }
}

/** 文件尚未建立（或已銷燬）時拋錯 */
function requireHandle() {
  if (!handle) {
    throw new Error('Word 文件尚未就緒')
  }
  return handle
}

/** 當前文件的快照（設計器儲存用，帶明細行配置） */
function getSnapshot() {
  return requireHandle().save()
}

/** 在游標處插入文字（欄位佔位符） */
function insertText(text: string) {
  return requireHandle().insertText(text)
}

/** 游標所在的表格行 */
function getActiveRow() {
  return handle?.getActiveRow() ?? null
}

/** 設定表格行的明細迴圈 */
function setRowLoop(tableId: string, rowIndex: number, config: AjWordRowLoop | null) {
  return requireHandle().setRowLoop(tableId, rowIndex, config)
}

/** 全部明細行配置 */
function getRowLoops() {
  return handle?.getRowLoops() ?? {}
}

/** 文件是否已掛載 */
function isReady() {
  return !!handle
}

/** 解除安裝 */
onBeforeUnmount(() => {
  destroyed = true
  destroy()
})

defineExpose({
  create,
  destroy,
  getSnapshot,
  insertText,
  getActiveRow,
  setRowLoop,
  getRowLoops,
  isReady
})
</script>

<template>
  <div v-loading="loading" class="relative wh-full">
    <!-- 文件直接掛在宿主頁面裡：執行時的樣式都帶 univer- 字首，不影響宿主 -->
    <div ref="containerRef" class="aj-univer-doc wh-full"></div>
    <ElAlert
      v-if="errorMessage"
      class="absolute left-16px right-16px top-16px z-10 !w-auto"
      type="error"
      show-icon
      :closable="false"
      :title="errorMessage"
    />
  </div>
</template>
