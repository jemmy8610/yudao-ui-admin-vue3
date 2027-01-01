<!-- 報表分享訪問頁 -->
<script lang="ts" setup>
import type { AjShareInfoRespVO, AjShareVerifyRespVO } from '@/api/report/ajreport/share/access'

import {
  NETWORK_ERROR_CODE,
  getShareAccessInfo,
  getShareDashboard,
  getShareDocument,
  getSharePrint,
  verifyShareAccess
} from '@/api/report/ajreport/share/access'
import { AJ_REPORT_TYPE } from '@/utils/constants'
import {
  AJ_SHARE_TOKEN_MAX_RETRY,
  getShareTokenRefreshDelay,
  getShareTokenRetryDelay
} from '@/views/report/ajreport/utils'

import {
  setShareAccessToken,
  setShareAccessRejectedHandler
} from '../../dashboard/components/core/data/share-access'

defineOptions({ name: 'ReportAjShareLink' })

// 各檢視器體積大，只在透過校驗後按型別載入
const DashboardViewer = defineAsyncComponent(() => import('../../dashboard/viewer/index.vue'))
const ExcelViewer = defineAsyncComponent(() => import('../../document/excel/viewer/index.vue'))
const WordViewer = defineAsyncComponent(() => import('../../document/word/viewer/index.vue'))
const PdfViewer = defineAsyncComponent(() => import('../../document/pdf/viewer/index.vue'))
const PrintViewer = defineAsyncComponent(() => import('../../print/viewer/index.vue'))

const route = useRoute()
const message = useMessage()

const STORAGE_KEY_PREFIX = 'ajreport:share-access:' // 訪問令牌的 sessionStorage 鍵字首；只存短時令牌和到期時刻，不存分享碼
const state = ref<'loading' | 'invalid' | 'password' | 'ready'>('loading') // 頁面狀態：載入中、失效、輸分享碼、展示報表
const errorMessage = ref('分享連結已失效') // 失效頁的說明
const passwordNotice = ref('') // 回到輸碼頁時的說明，例如「訪問時間已到」
const info = ref<AjShareInfoRespVO>() // 分享資訊：報表名稱、型別、是否需要分享碼
const password = ref('') // 只儲存在記憶體裡，用於令牌到期前續期；重新整理頁面後不保留
const verifying = ref(false)
const accessToken = ref('') // 當前訪問令牌，傳給檢視器
const viewerKey = ref(0) // 大屏檢視器的 key：重新校驗後重建
let tokenExpiresAt = 0 // 當前訪問令牌的到期時刻（毫秒）
let refreshTimer: ReturnType<typeof setTimeout> | undefined // 續期定時器
let retryCount = 0 // 本次續期遇到臨時錯誤後已重試的次數，換到新令牌後清零
let disposed = false // 頁面已離開：之後返回的請求不再替換令牌、安排續期

const shareCode = computed(() => String(route.params.shareCode || '')) // 分享編碼，取自路由
const isDashboard = computed(() => info.value?.reportType === AJ_REPORT_TYPE.DASHBOARD)
const canRenew = computed(() => !info.value?.passwordRequired || !!password.value) // 能自動續期：沒有分享碼的分享，或頁面記憶體裡還有本次輸入的分享碼

// ========== 令牌的 sessionStorage 暫存（重新整理頁面時在令牌有效期內免輸分享碼） ==========

/** 當前分享在 sessionStorage 裡的鍵 */
function storageKey() {
  return STORAGE_KEY_PREFIX + shareCode.value
}

/** 暫存當前訪問令牌和到期時刻 */
function saveStoredToken() {
  try {
    sessionStorage.setItem(
      storageKey(),
      JSON.stringify({ accessToken: accessToken.value, expiresAt: tokenExpiresAt })
    )
  } catch {
    // 儲存不可用（隱私模式等）時只是重新整理後要重新輸入分享碼
  }
}

/** 讀取暫存的訪問令牌；沒有或內容損壞時返回 undefined */
function loadStoredToken(): { accessToken: string; expiresAt: number } | undefined {
  try {
    const stored = JSON.parse(sessionStorage.getItem(storageKey()) || 'null')
    if (stored && typeof stored.accessToken === 'string' && Number(stored.expiresAt) > 0) {
      return {
        accessToken: stored.accessToken,
        expiresAt: Number(stored.expiresAt)
      }
    }
  } catch {
    // 內容損壞按沒有處理
  }
  return undefined
}

/** 清除暫存的訪問令牌 */
function clearStoredToken() {
  try {
    sessionStorage.removeItem(storageKey())
  } catch {
    // ignore
  }
}

// ========== 狀態切換 ==========

/** 取消續期定時器 */
function clearRefreshTimer() {
  if (refreshTimer) {
    clearTimeout(refreshTimer)
    refreshTimer = undefined
  }
}

/** 切到失效頁並彈出提示（形式同原版的「分享連結已失效」提示，另有常駐頁面和「重新訪問」入口） */
function showInvalid(msg?: string, silent = false) {
  clearRefreshTimer()
  clearStoredToken()
  errorMessage.value = msg || '分享連結已失效'
  state.value = 'invalid'
  if (!silent) {
    message.error(errorMessage.value)
  }
}

/** 回到輸分享碼頁：令牌到期且頁面內沒有分享碼可用於續期時 */
function backToPassword(notice: string) {
  clearRefreshTimer()
  clearStoredToken()
  accessToken.value = ''
  password.value = ''
  passwordNotice.value = notice
  state.value = 'password'
}

/** 是否臨時錯誤（網路錯誤、5xx）：令牌未到期時稍後重試，不切失效頁 */
function isTransientError(error: any) {
  const code = error?.code
  return code === NETWORK_ERROR_CODE || (typeof code === 'number' && code >= 500 && code < 600)
}

// ========== 令牌與續期 ==========

/** 使用新的訪問令牌：暫存、交給大屏檢視器，並安排下次續期 */
function applyToken(token: AjShareVerifyRespVO) {
  if (disposed) {
    return
  }
  retryCount = 0
  accessToken.value = token.accessToken
  tokenExpiresAt = Date.now() + token.expiresIn * 1000
  saveStoredToken()
  // 大屏檢視器透過 dashboard/components/core/api 持有令牌，直接替換，不重建元件
  if (isDashboard.value) {
    setShareAccessToken(token.accessToken)
  }
  scheduleRefresh()
}

/**
 * 重新校驗並換取新的訪問令牌；分享被撤銷、過期或被鎖定時切到失效頁並丟擲錯誤
 *
 * @param silent 為 true 時不彈提示：由 Excel 檢視器呼叫，它會把丟擲的錯誤自己提示出來，避免彈兩次
 */
async function renewAccessToken(silent: boolean) {
  if (!canRenew.value) {
    // 重新整理頁面後恢復的令牌沒有分享碼可用於續期：到期就回到輸碼頁
    const notice = '訪問時間已到，請重新輸入分享碼'
    backToPassword(notice)
    throw new Error(notice)
  }
  try {
    const token = await verifyShareAccess(shareCode.value, password.value)
    applyToken(token)
    return token.accessToken
  } catch (error: any) {
    if (disposed) {
      throw error
    }
    if (isTransientError(error) && scheduleRetry()) {
      // 網路抖動：令牌還沒到期，過一會兒再試（有次數上限），不切失效頁
      throw error
    }
    showInvalid(error?.message, silent)
    throw error
  }
}

/** 傳給 Excel、Word、PDF、列印模板檢視器：請求遇「連結已失效」時先靜默換令牌 */
function refreshAccessToken() {
  return renewAccessToken(true)
}

let rejectedHandling: Promise<void> | undefined // 正在處理的「取數被拒」，同一時刻只處理一次

/**
 * 大屏檢視器的取數被服務端拒絕（令牌失效、分享撤銷或過期）：立即重新校驗，不等下一次續期。
 * 分享仍可用則換新令牌繼續；已撤銷、已過期則切到失效頁。同一時刻多個元件被拒只處理一次。
 */
function handleViewerRejected() {
  if (state.value !== 'ready' || rejectedHandling) {
    return
  }
  rejectedHandling = (async () => {
    if (canRenew.value) {
      await renewAccessToken(false)
      return
    }
    // 重新整理頁面後恢復的令牌沒有分享碼可用於續期：先確認分享本身是否還有效
    try {
      await getShareAccessInfo(shareCode.value)
    } catch (error: any) {
      if (!isTransientError(error)) {
        showInvalid(error?.message)
      }
      return
    }
    backToPassword('訪問已失效，請重新輸入分享碼')
  })()
    .catch(() => {})
    .finally(() => {
      rejectedHandling = undefined
    })
}

/**
 * 續期遇到臨時錯誤：令牌到期前隔一會兒重試，最多 AJ_SHARE_TOKEN_MAX_RETRY 次
 *
 * @return 是否安排了重試；令牌已到期或次數用完時返回 false，由呼叫方切失效頁
 */
function scheduleRetry() {
  const delay = getShareTokenRetryDelay(tokenExpiresAt - Date.now())
  if (disposed || delay < 0 || retryCount >= AJ_SHARE_TOKEN_MAX_RETRY) {
    return false
  }
  retryCount++
  clearRefreshTimer()
  refreshTimer = setTimeout(() => {
    renewAccessToken(false).catch(() => {})
  }, delay)
  return true
}

/** 令牌到期前續期：訪問令牌有效期短，長時間停留的大屏需要換新令牌；按實際剩餘時間安排，剩餘再短也在到期前續期 */
function scheduleRefresh() {
  clearRefreshTimer()
  if (disposed) {
    return
  }
  const remainMs = tokenExpiresAt - Date.now()
  // 沒有分享碼可用於續期：到期時回到輸碼頁
  const delay = canRenew.value ? getShareTokenRefreshDelay(remainMs) : Math.max(0, remainMs)
  refreshTimer = setTimeout(() => {
    renewAccessToken(false).catch(() => {})
  }, delay)
}

/** 校驗分享碼（沒有設定分享碼的分享傳空）並進入檢視器 */
async function verify() {
  const token = await verifyShareAccess(shareCode.value, password.value)
  viewerKey.value++
  state.value = 'ready'
  applyToken(token)
}

/** 重新整理頁面後：sessionStorage 裡的令牌仍有效時直接進入檢視器；服務端不認（已撤銷、已失效）則丟棄 */
async function tryRestore(): Promise<boolean> {
  const stored = loadStoredToken()
  if (!stored) {
    return false
  }
  const remainMs = stored.expiresAt - Date.now()
  if (remainMs < 5000) {
    clearStoredToken()
    return false
  }
  try {
    // 先用令牌取一次報表，確認服務端仍認可，再渲染檢視器
    if (isDashboard.value) {
      await getShareDashboard(stored.accessToken)
    } else if (info.value?.reportType === AJ_REPORT_TYPE.PRINT) {
      await getSharePrint(stored.accessToken)
    } else {
      // Excel、Word、PDF 報表共用資料包表的匿名介面
      await getShareDocument(stored.accessToken)
    }
  } catch {
    clearStoredToken()
    return false
  }
  if (disposed) {
    return true
  }
  accessToken.value = stored.accessToken
  tokenExpiresAt = stored.expiresAt
  if (isDashboard.value) {
    setShareAccessToken(stored.accessToken)
  }
  viewerKey.value++
  state.value = 'ready'
  scheduleRefresh()
  return true
}

/** 輸分享碼頁點「檢視報表」 */
async function handleVerify() {
  // 按回車時表單提交會觸發一次，防止重複提交（每次輸錯都會計入鎖定次數）
  if (verifying.value) {
    return
  }
  if (!password.value) {
    message.warning('請輸入分享碼')
    return
  }
  verifying.value = true
  try {
    await verify()
    passwordNotice.value = ''
  } catch (error: any) {
    message.error(error?.message || '分享碼輸入不正確')
  } finally {
    verifying.value = false
  }
}

/** 進入分享：取分享資訊，按需恢復令牌、輸分享碼或直接校驗 */
async function init() {
  if (!shareCode.value) {
    state.value = 'invalid'
    return
  }
  state.value = 'loading'
  try {
    info.value = await getShareAccessInfo(shareCode.value)
    if (info.value.reportName) {
      document.title = info.value.reportName
    }
    if (info.value.passwordRequired) {
      if (await tryRestore()) {
        return
      }
      if (password.value) {
        // 失效頁點「重新訪問」：頁面記憶體裡還有本次輸入的分享碼，不必重輸
        await verify()
        return
      }
      state.value = 'password'
      return
    }
    await verify()
  } catch (error: any) {
    showInvalid(error?.message)
  }
}

/** 初始化 */
onMounted(() => {
  setShareAccessRejectedHandler(handleViewerRejected)
  init()
})

/** 離開頁面：停止續期（進行中的續期返回後也不再安排），解除大屏取數被拒的回撥 */
onBeforeUnmount(() => {
  disposed = true
  clearRefreshTimer()
  setShareAccessRejectedHandler(null)
})
</script>

<template>
  <div class="h-100vh w-100vw overflow-hidden bg-[var(--el-bg-color-page)]">
    <!-- 載入中 -->
    <div
      v-if="state === 'loading'"
      class="flex wh-full items-center justify-center"
      v-loading="true"
    ></div>

    <!-- 連結失效或出錯 -->
    <div v-else-if="state === 'invalid'" class="flex wh-full items-center justify-center">
      <ElResult icon="warning" title="連結無法訪問" :sub-title="errorMessage">
        <template #extra>
          <ElButton type="primary" @click="init">重新訪問</ElButton>
        </template>
      </ElResult>
    </div>

    <!-- 輸入分享碼 -->
    <div v-else-if="state === 'password'" class="flex wh-full items-center justify-center">
      <ElCard class="w-360px" shadow="never">
        <div class="mb-20px text-center text-18px font-600 text-[var(--el-text-color-primary)]">
          {{ info?.reportName || '報表分享' }}
        </div>
        <ElAlert
          v-if="passwordNotice"
          class="mb-12px"
          type="warning"
          :closable="false"
          show-icon
          :title="passwordNotice"
        />
        <ElForm @submit.prevent="handleVerify">
          <ElFormItem label="分享碼">
            <ElInput v-model="password" maxlength="10" placeholder="請輸入分享碼" clearable />
          </ElFormItem>
          <ElButton type="primary" class="w-full" :loading="verifying" @click="handleVerify">
            檢視報表
          </ElButton>
        </ElForm>
      </ElCard>
    </div>

    <!-- 報表內容：按報表型別渲染大屏、Word、PDF 報表、列印模板或 Excel 檢視器 -->
    <template v-else-if="state === 'ready'">
      <DashboardViewer
        v-if="info?.reportType === AJ_REPORT_TYPE.DASHBOARD"
        :key="viewerKey"
        :share-token="accessToken"
      />
      <WordViewer
        v-else-if="info?.reportType === AJ_REPORT_TYPE.WORD"
        :share-token="accessToken"
        :file-name="info?.reportName"
        :refresh-token="refreshAccessToken"
      />
      <PdfViewer
        v-else-if="info?.reportType === AJ_REPORT_TYPE.PDF"
        :share-token="accessToken"
        :file-name="info?.reportName"
        :refresh-token="refreshAccessToken"
      />
      <PrintViewer
        v-else-if="info?.reportType === AJ_REPORT_TYPE.PRINT"
        :share-token="accessToken"
        :file-name="info?.reportName"
        :refresh-token="refreshAccessToken"
      />
      <ExcelViewer
        v-else
        :share-token="accessToken"
        :file-name="info?.reportName"
        :refresh-token="refreshAccessToken"
      />
    </template>
  </div>
</template>
