<!-- 大屏預覽頁，也供匿名分享頁複用 -->
<!--
 * @Author: Devli
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   Raod
 * @Last Modified time: 2022-5-6 11:04:24
 *
 * 屬性（均可選，供匿名分享頁複用）：
 *   shareToken：分享訪問令牌；傳了就不做許可權檢查，建立時調 setShareAccessToken，解除安裝時 clearShareAccessToken，
 *               取數改走匿名介面（見 components/core/data/shareAccess.ts）
 *   reportCode：大屏編碼；不傳時取路由引數 reportCode。登入態取數的請求體必須帶它，透過 provide 交給元件取數層
 *   embedded：內嵌模式（看錶宿主頁用），預設 false；為 true 時根節點佔滿父容器，「拉伸鋪滿」按容器尺寸而不是視窗尺寸縮放
 * 適配方式：按大屏設定的 fitMode（1 等比居中、2 定寬滾動、3 定高滾動、4 拉伸鋪滿、5 寬度自適應，見 AJ_DASHBOARD_FIT_MODE），
 *   新大屏還沒有儲存時等比居中；後臺預覽、匿名分享共用本頁，顯示一致
 * 查詢引數（可選）：
 *   ajDashboardFit=contain|width|height|fill|fluid：只覆蓋本次檢視的適配方式，不儲存（原有的 ajDashboardFit=fill 照舊）
 !-->
<script lang="ts" setup>
import type { AjDashboardFitMode } from '@/utils/constants'

import { AJ_DASHBOARD_FIT_MODE } from '@/utils/constants'
import {
  getDashboard,
  setShareAccessToken,
  clearShareAccessToken
} from '@/views/report/ajreport/dashboard/components/core/data/share-access'
import { parseDashboardContent } from '@/views/report/ajreport/dashboard/components/core/data/dashboard-content'
import { DASHBOARD_REPORT_CODE_KEY } from '@/views/report/ajreport/dashboard/components/core/data/report-code-context'
import {
  resetLinkage,
  setComponentLinkage
} from '@/views/report/ajreport/dashboard/components/core/linkage/linkage-state'
import { checkPermi } from '@/utils/permission'
import {
  AJ_DASHBOARD_FIT_QUERY,
  isAjDashboardFitMode,
  parseAjDashboardFitQuery
} from '@/views/report/ajreport/utils'

import Widget from './modules/widget-view.vue'
import '../components/styles/iconfont.scss'

defineOptions({ name: 'AjDashboardViewer' })

const props = withDefaults(
  defineProps<{
    shareToken?: string
    reportCode?: string
    embedded?: boolean // 內嵌在宿主頁裡：拉伸鋪滿按容器尺寸縮放（根節點本來就佔滿父容器）
  }>(),
  {
    shareToken: '',
    reportCode: '',
    embedded: false
  }
)

const route = useRoute()

// 匿名分享訪問由令牌控制，不檢查登入許可權；否則需要 query 或 design 許可權
const hasPermission = props.shareToken
  ? true
  : checkPermi(['report:aj:dashboard:query', 'report:aj:dashboard:design'])
const viewerRef = ref<HTMLElement>() // 檢視區（根節點）：按它的寬、高縮放
const wrapStyle = ref<Record<string, string>>({}) // 畫布外層：按縮放後的尺寸佔位
const bigScreenStyle = ref<Record<string, any>>({})
const dashboard = ref<Record<string, any>>({})
const widgets = ref<any[]>([])
const renderKey = ref(0) // 定時重新整理時遞增，讓元件重新建立、重新取數
// 入場動畫（見 core/widgets/entrance.ts）：開啟大屏、切換大屏後的第一次渲染播放；定時重新整理重建元件時不播放。
// entrancePending 在開啟、切換時置位，第一次成功渲染元件時取走（取大屏失敗、稍後重試成功時仍算第一次）
const playEntrance = ref(false)
let entrancePending = true

/**
 * 當前的適配方式：查詢引數 ajDashboardFit 合法時以它為準（只本次檢視），否則按大屏儲存的 fitMode，都沒有時等比居中
 */
const fitMode = computed<AjDashboardFitMode>(() => {
  const query = parseAjDashboardFitQuery(route.query[AJ_DASHBOARD_FIT_QUERY])
  if (query) {
    return query
  }
  const saved = dashboard.value.fitMode
  return isAjDashboardFitMode(saved) ? saved : AJ_DASHBOARD_FIT_MODE.CONTAIN
})

/**
 * 檢視區的滾動方向：定寬滾動、寬度自適應只能上下滾，定高滾動只能左右滾，其餘不滾動。
 * 寬度自適應預留捲軸的位置：出現捲軸時可用寬度不變，元件座標不因此再改寫一次
 */
const viewerOverflowClass = computed(() => {
  if (fitMode.value === AJ_DASHBOARD_FIT_MODE.WIDTH) {
    return 'overflow-x-hidden overflow-y-auto'
  }
  if (fitMode.value === AJ_DASHBOARD_FIT_MODE.FLUID) {
    return 'overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable]'
  }
  if (fitMode.value === AJ_DASHBOARD_FIT_MODE.HEIGHT) {
    return 'overflow-x-auto overflow-y-hidden'
  }
  return 'overflow-hidden'
})

/** 大屏編碼：屬性優先，否則取路由引數 */
function getReportCode() {
  return props.reportCode || (route.query.reportCode as string)
}

// 元件登入態取數的請求體必須帶當前大屏的編碼（編碼可能來自 props 而不是路由）；匿名分享取數由令牌決定大屏，不帶
provide(DASHBOARD_REPORT_CODE_KEY, getReportCode)

/**
 * 元件的 key：定時重新整理時 renderKey 遞增，元件整體重建、重新取數。
 * 通知元件（有元件編號時）按當前大屏 + 元件編號保持例項，重新整理時只更新資料，已彈出的通知不重複彈出；
 * 切換大屏、離開頁面時照常解除安裝、清理
 */
function getWidgetKey(widget: Record<string, any>, index: number) {
  return widget.type === 'widget-notification' && widget.value?.widgetId
    ? `notification-${getReportCode()}-${widget.value.widgetId}`
    : `${renderKey.value}-${index}`
}

let refreshTimer: ReturnType<typeof setTimeout> | null = null
let resizeFrame: number | null = null // 視窗縮放：每幀最多重新計算一次縮放
let dashboardRequest: Promise<any> | null = null // 最近一次取大屏詳情的請求：只有它的結果渲染、安排定時重新整理；離開、解除安裝時置空

/**
 * 安排下一次定時重新整理：間隔取最近一次成功取到的大屏設定，未設定或不大於 0 時不重新整理。
 * 取數成功、失敗後都呼叫，失敗時按原間隔繼續重試，網路恢復後下一個週期自動恢復重新整理
 */
function scheduleRefresh() {
  if (refreshTimer) {
    clearTimeout(refreshTimer)
  }
  refreshTimer = null
  const seconds = Number(dashboard.value.refreshSeconds)
  if (seconds > 0) {
    refreshTimer = setTimeout(() => {
      getData()
    }, seconds * 1000)
  }
}

/** 取大屏詳情並渲染；設定了重新整理間隔時，到點再取一次 */
async function getData() {
  // 1. 取大屏詳情：匿名分享走令牌介面，後臺預覽按 reportCode 取
  const request = (dashboardRequest = getDashboard(getReportCode()))
  let data
  try {
    data = await request
  } catch {
    // 失敗時宿主請求封裝已提示，匿名分享由分享頁處理；頁面停在原狀態，已設定重新整理間隔的按原間隔重試
    if (request === dashboardRequest) {
      scheduleRefresh()
    }
    return
  }
  // 已解除安裝、或等待期間換了大屏（包括 A → B → A 時第一次 A 的遲到結果）：不是最近一次取數，丟棄
  if (request !== dashboardRequest) {
    return
  }
  // 設計內容按 content 解析（同設計器）；還沒儲存過設計、或內容讀不出時沒有內容，頁面同未設計
  const content = parseDashboardContent(data && data.content)
  if (!content) {
    scheduleRefresh()
    return
  }
  const value = content.dashboard
  dashboard.value = value

  // 2. 畫布樣式：設計尺寸，縮放見 setScale
  bigScreenStyle.value = {
    width: value.width + 'px',
    height: value.height + 'px',
    'background-color': value.backgroundColor,
    'background-image': 'url(' + value.backgroundImageUrl + ')',
    'background-position': '0% 0%',
    'background-size': '100% 100%',
    'background-repeat': 'initial',
    'background-attachment': 'initial',
    'background-origin': 'initial',
    'background-clip': 'initial',
    'transform-origin': '0 0'
  }

  // 3. 聯動配置：重新取數（定時重新整理）時先清掉舊的；舊元件的聯動監聽隨 renderKey 換新、舊元件解除安裝時各自移除
  resetLinkage()
  content.widgets.forEach((item: Record<string, any>, index) => {
    item.value.widgetId = item.value.setup.widgetId
    item.value.widgetCode = item.value.setup.widgetCode
    if (item.value.setup.componentLinkage && item.value.setup.componentLinkage.length) {
      setComponentLinkage({
        index,
        widgetId: item.value.widgetId,
        linkageArr: item.value.setup.componentLinkage
      })
    }
  })

  // 4. 渲染元件：renderKey 變化讓元件整體重建、重新取數
  playEntrance.value = entrancePending
  entrancePending = false
  widgets.value = content.widgets
  // renderKey 必須遞增：每次取數解析出的是新元件陣列，key 只用 index 時 Vue 複用舊例項，而元件只在 setup、onMounted 裡
  // 取數、登記聯動監聽（listenLinkageMessage 按登記時的聯動配置）、繫結圖表點選、啟動元件定時重新整理，複用就不會按新設計重新取數，
  // 聯動也停在舊配置。通知元件按元件編號保持例項（見 getWidgetKey）
  renderKey.value++
  // 換上新元件後再縮放：寬度自適應改寫的是新元件的座標，元件按改寫後的座標建立
  layoutRatio = 0
  setScale()

  // 5. 定時重新整理：原地重新取數，不整頁 reload（匿名分享頁的令牌只在記憶體裡，reload 會丟）
  scheduleRefresh()
}

/**
 * 視窗縮放：下一幀重新計算縮放比例，同一幀內的多次縮放只算一次。
 * 不用防抖：被嵌入內聯框架時，設計器裡連續拖動框架大小會不停觸發縮放，防抖要等停手後才跟上
 */
function onWindowResize() {
  if (resizeFrame !== null) {
    return
  }
  resizeFrame = requestAnimationFrame(() => {
    resizeFrame = null
    setScale()
  })
}

/**
 * 按當前尺寸和適配方式縮放，外層按縮放後的尺寸佔位（居中，空白為大屏背景色）：
 * 等比居中取檢視區寬、高兩個比例中較小的；定寬滾動按檢視區寬度、定高滾動按檢視區高度等比縮放，超出的方向滾動；
 * 拉伸鋪滿時寬、高分別鋪滿視窗；寬度自適應不縮放，畫布寬度為檢視區寬度，元件橫向座標按比例伸縮（見 layoutRatio）。
 * 定寬、定高、寬度自適應出現捲軸後檢視區的可用寬、高會變小，下一幀按出現捲軸後的尺寸再算一次（只補一次，不反覆）
 */
function setScale(settle = true) {
  const { width, height } = dashboard.value
  const viewer = viewerRef.value
  if (!width || !height || !viewer) {
    return
  }
  let scale: number
  let scaleY: number
  let canvasWidth = width
  switch (fitMode.value) {
    case AJ_DASHBOARD_FIT_MODE.FLUID:
      canvasWidth = viewer.clientWidth
      scale = 1
      scaleY = 1
      break
    case AJ_DASHBOARD_FIT_MODE.FILL:
      // 內嵌時鋪滿容器，全屏路由鋪滿視窗
      scale = (props.embedded ? viewer.clientWidth : window.innerWidth) / width
      scaleY = (props.embedded ? viewer.clientHeight : window.innerHeight) / height
      break
    case AJ_DASHBOARD_FIT_MODE.WIDTH:
      scale = viewer.clientWidth / width
      scaleY = scale
      break
    case AJ_DASHBOARD_FIT_MODE.HEIGHT:
      scale = viewer.clientHeight / height
      scaleY = scale
      break
    default:
      scale = Math.min(viewer.clientWidth / width, viewer.clientHeight / height)
      scaleY = scale
  }
  bigScreenStyle.value.width = canvasWidth + 'px'
  bigScreenStyle.value.transform = 'scale(' + scale + ',' + scaleY + ')'
  wrapStyle.value = { width: canvasWidth * scale + 'px', height: height * scaleY + 'px' }
  if (fitMode.value === AJ_DASHBOARD_FIT_MODE.FLUID) {
    const ratio = canvasWidth / width
    if (!layoutRatio) {
      layoutWidgets(ratio)
      layoutRatio = ratio
    }
    fluidScale.value = ratio / layoutRatio
  } else {
    if (layoutRatio) {
      layoutWidgets(1)
    }
    layoutRatio = 0
    fluidScale.value = 1
  }
  if (
    settle &&
    (fitMode.value === AJ_DASHBOARD_FIT_MODE.WIDTH ||
      fitMode.value === AJ_DASHBOARD_FIT_MODE.HEIGHT ||
      fitMode.value === AJ_DASHBOARD_FIT_MODE.FLUID)
  ) {
    requestAnimationFrame(() => setScale(false))
  }
}

// 寬度自適應前元件的左邊距、寬度（設計值），鍵為元件的座標物件；定時重新整理換上的新元件按新資料重新記
const designPositions = new WeakMap<Record<string, any>, { left: number; width: number }>()
// 寬度自適應：元件資料裡的左邊距、寬度已按這個比例改寫（0 為設計值）。換上元件時改寫，元件按它建立，
// 圖表、二維碼、形狀等用到座標寬度的都按實際寬度佈局；改寫元件資料會讓元件重新取數，所以之後視窗寬度變化不再改寫，
// 只按 fluidScale（當前比例 / 已改寫的比例）用樣式伸縮左邊距、寬度（見 WidgetView），下次換上元件時再按當前比例改寫
let layoutRatio = 0
const fluidScale = ref(1)

/** 按比例改寫元件的左邊距、寬度（ratio 為 1 時還原設計值）；上邊距、高度、字號不變 */
function layoutWidgets(ratio: number) {
  widgets.value.forEach((widget) => {
    const position = widget.value && widget.value.position
    if (!position) {
      return
    }
    let design = designPositions.get(position)
    if (!design) {
      design = { left: Number(position.left) || 0, width: Number(position.width) || 0 }
      designPositions.set(position, design)
    }
    position.left = design.left * ratio
    position.width = design.width * ratio
  })
}

/** 同一頁面改了查詢引數 ajDashboardFit（不重建頁面）：按新的適配方式重新縮放 */
watch(fitMode, () => nextTick(() => setScale()))

// 匿名分享：取數前切到令牌介面
if (props.shareToken) {
  setShareAccessToken(props.shareToken)
}

/**
 * 同一頁面換了大屏（路由引數 reportCode 變化時頁面不重建）：停掉舊大屏的定時重新整理、清掉舊畫布，取新大屏。
 * 離開頁面（路由先變、頁面後解除安裝）或引數裡去掉了 reportCode：同樣停重新整理、清畫布，丟棄進行中的取數，不發無效的取大屏請求
 */
watch(getReportCode, (reportCode) => {
  if (!hasPermission) {
    return
  }
  if (refreshTimer) {
    clearTimeout(refreshTimer)
  }
  refreshTimer = null
  dashboard.value = {}
  widgets.value = []
  entrancePending = true
  resetLinkage()
  if (!reportCode) {
    dashboardRequest = null
    return
  }
  getData()
})

/** 初始化 */
onMounted(() => {
  if (!hasPermission) {
    return
  }
  getData()
  window.addEventListener('resize', onWindowResize)
})

/** 解除安裝 */
onBeforeUnmount(() => {
  dashboardRequest = null // 解除安裝前發出的取數返回後，不再渲染、不再安排定時重新整理
  window.removeEventListener('resize', onWindowResize)
  if (resizeFrame !== null) {
    cancelAnimationFrame(resizeFrame)
  }
  if (refreshTimer) {
    clearTimeout(refreshTimer)
  }
  resizeFrame = null
  refreshTimer = null
  if (props.shareToken) {
    clearShareAccessToken()
  }
  resetLinkage()
})
</script>

<template>
  <!-- 畫布外層用 m-auto 居中：內容超出（定寬、定高滾動）時外邊距歸零，捲軸能到達畫布的每一邊 -->
  <div
    ref="viewerRef"
    class="aj-dashboard-viewer wh-full flex text-center"
    :class="viewerOverflowClass"
    :data-fit-mode="fitMode"
    :style="{ backgroundColor: dashboard.backgroundColor }"
  >
    <ElResult
      v-if="!hasPermission"
      class="w-full"
      icon="warning"
      title="無許可權"
      sub-title="當前賬號沒有檢視大屏的許可權（report:aj:dashboard:query）"
    />
    <!-- 外層按縮放後的尺寸佔位，內層保留設計尺寸、用 transform 縮放：避免按設計尺寸佔位產生捲軸和白邊 -->
    <div v-else class="m-auto shrink-0 overflow-hidden" :style="wrapStyle">
      <div :style="bigScreenStyle">
        <Widget
          v-for="(widget, index) in widgets"
          :key="getWidgetKey(widget, index)"
          v-model:value="widget.value"
          :index="index"
          :type="widget.type"
          :entrance="playEntrance"
          :fluid-scale="fluidScale"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
/* 檢視器是無佈局的獨立頁，宿主沒有給它設定字型時西文和數字會退回襯線體 */
.aj-dashboard-viewer {
  font-family:
    'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial,
    sans-serif;
}
</style>
