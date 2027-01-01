<!-- UReport2 設計器、預覽彈窗 -->
<script lang="ts" setup>
import { getRefreshToken, getTenantId } from '@/utils/auth'

defineOptions({ name: 'UReportFrame' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const frameType = ref<'design' | 'preview'>('design') // 彈窗的型別：design - 新建、設計；preview - 預覽
const src = ref('') // iframe 地址

const FILE_PREFIX = 'db:' // 資料庫儲存的模板名稱字首，取值見 UReport2DatabaseReportProvider.PREFIX

/**
 * 構建 UReport2 頁面地址
 *
 * 1. token、tenantId：UReport2 會透傳給頁面內的後續請求。使用 getRefreshToken() 方法，而不使用 getAccessToken() 方法的原因：iframe 內無法方便的重新整理訪問令牌
 * 2. _u：模板檔案。儲存字首不編碼，模板名稱按入口編碼不同的次數；新建時不傳遞，開啟空白模板
 *    - designer 設計器：編碼兩次。設計器頁面讀取位址列中未解碼的 _u，載入模板時再經表單提交編碼一次，隨後 Servlet 解碼一次、ReportUtils 解碼兩次
 *    - preview 預覽頁：編碼三次。Servlet 解碼一次後，BaseServletAction.decode 再解碼兩次；預覽頁內的分頁、列印、匯出請求，直接複用位址列中的 _u
 */
function buildSrc(path: 'designer' | 'preview', name?: string) {
  const params = new URLSearchParams({ token: getRefreshToken() || '' })
  const tenantId = getTenantId()
  if (tenantId) {
    params.set('tenantId', String(tenantId))
  }
  let url = import.meta.env.VITE_BASE_URL + '/ureport/' + path + '?' + params.toString()
  if (name) {
    let fileName = encodeURIComponent(encodeURIComponent(name))
    if (path === 'preview') {
      fileName = encodeURIComponent(fileName) // 預覽頁多編碼一次，原因見上方說明
    }
    url += '&_u=' + FILE_PREFIX + fileName
  }
  return url
}

/** 開啟彈窗 */
function open(type: 'design' | 'preview', name?: string) {
  frameType.value = type
  if (type === 'preview') {
    dialogTitle.value = '預覽：' + name
    src.value = buildSrc('preview', name)
  } else {
    dialogTitle.value = name ? '設計：' + name : '新建報表'
    src.value = buildSrc('designer', name)
  }
  dialogVisible.value = true
}

/** 關閉彈窗：設計器中未儲存的內容會丟失，所以需要二次確認；關閉後重新整理列表，展示設計器中儲存的模板 */
async function handleBeforeClose(done: () => void) {
  if (frameType.value === 'design') {
    try {
      await message.confirm('關閉後，設計器中未儲存的內容將丟失，是否確認關閉？')
    } catch {
      return
    }
  }
  done()
  src.value = ''
  if (frameType.value === 'design') {
    emit('success')
  }
}

/** 供父元件開啟彈窗 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    :fullscreen="false"
    :default-fullscreen="true"
    :before-close="handleBeforeClose"
  >
    <iframe
      v-if="src"
      :src="src"
      class="block h-[calc(100vh-110px)] w-full border-none"
      allowfullscreen="true"
    ></iframe>
  </Dialog>
</template>
