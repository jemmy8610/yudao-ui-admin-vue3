import type { InjectionKey, Ref } from 'vue'
import type { UploadRequestOptions } from 'element-plus'
import type {
  AjDashboardContentVO,
  AjDashboardDesignReqVO,
  AjDashboardDesignRespVO,
  AjDashboardWidgetVO
} from '@/api/report/ajreport/dashboard'

import { provide } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { cloneDeep, isPlainObject } from '@/utils'
import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import { openWindow } from '@/utils/window'
import {
  designDashboard,
  exportDashboard as exportDashboardApi,
  getDashboardDesign,
  importDashboard
} from '@/api/report/ajreport/dashboard'
import { DASHBOARD_REPORT_CODE_KEY } from '@/views/report/ajreport/dashboard/components/core/data/report-code-context'
import { parseDashboardContent } from '@/views/report/ajreport/dashboard/components/core/data/dashboard-content'
import { getToolByCode } from '@/views/report/ajreport/dashboard/designer/tools/index'
import { AJ_DASHBOARD_EXPORT_TYPE, AJ_DASHBOARD_FIT_MODE } from '@/utils/constants'
import {
  AJ_DASHBOARD_FIT_QUERY,
  isAjDashboardFitMode,
  toAjDashboardFitQuery
} from '@/views/report/ajreport/utils'

/**
 * 儲存前要先應用的面板修改：資料面板（dynamic-components.vue）改了資料集、引數、欄位用途但沒點「重新整理」時，
 * 由它在這裡登記，儲存時先按「重新整理」同樣回傳給元件，再儲存。
 * 返回 false 表示有修改但現在還不能應用（新選的資料集還在載入或載入失敗），這次不儲存
 */
export const PENDING_DATA_APPLIERS_KEY: InjectionKey<Set<() => boolean>> = Symbol(
  'ajDashboardPendingDataAppliers'
)

/**
 * 設計器的取數和持久化：開啟時取大屏詳情並按 name 把儲存的值填回元件配置，儲存、預覽、匯出 ZIP、匯入 ZIP。
 *
 * 首次取數由 index.vue 在有設計許可權時呼叫 getData。
 */
export const usePersist = (ctx: {
  widgets: Ref<any[]> // 畫布上的元件
  dashboard: Ref<Record<string, any>> // 大屏屬性（標題、寬高、背景、重新整理間隔）
  bigscreenWidth: Ref<number | string>
  bigscreenHeight: Ref<number | string>
  toolbarRef: Ref<any> // 頂部工具欄（designer-toolbar.vue），匯入後清空已選檔案
  screenOptions: Ref<Record<string, any>> // 本設計器的大屏根配置項，開啟、匯入時重建
  selectScreen: () => void // 右側面板切到大屏
  resetSelectionAfterWidgetsReplaced: () => void
  resetHistory: () => void // 首次載入後清空撤銷歷史，載入的大屏作為起點
}) => {
  const { widgets, dashboard, bigscreenWidth, bigscreenHeight } = ctx
  const message = useMessage()
  const router = useRouter()

  const reportCode = useRoute().query.reportCode as string
  const dataLoaded = ref(false) // 初始資料是否已取回；未取回前儲存會用空畫布覆蓋庫裡的元件
  const saving = ref(false) // 設計儲存中，防止重複提交
  // 報表編號、版本號（樂觀鎖）：取自詳情頂層的 reportId、version（從未儲存過設計時也有，version 可能是 0，0 是合法值），
  // 儲存必須帶，儲存成功後換成介面返回的新版本號；詳情沒有 reportId（報表不存在）或沒取回時為空，不允許儲存
  const reportId = ref<number | null>(null)
  const dashboardVersion = ref<number | null>(null)
  const pendingDataAppliers = new Set<() => boolean>()
  provide(PENDING_DATA_APPLIERS_KEY, pendingDataAppliers)
  // 元件登入態取數的請求體必須帶當前大屏的編碼，取自路由
  provide(DASHBOARD_REPORT_CODE_KEY, () => reportCode)

  /** 取大屏詳情，填回畫布和大屏屬性 */
  const getData = async () => {
    let data: AjDashboardDesignRespVO
    try {
      data = await getDashboardDesign(reportCode)
    } catch {
      return // 失敗時宿主請求封裝已提示，畫布保持原樣（首次載入失敗時 dataLoaded 仍為 false，擋住儲存）
    }
    // 設計內容按 content 解析；報表編號、版本號取詳情頂層
    const content = parseDashboardContent(data.content)
    if (content === undefined) {
      // 庫裡的內容讀不出：按載入失敗處理，畫布保持原樣且不允許儲存，避免用空畫布覆蓋已有內容
      dataLoaded.value = false
      message.error('大屏設計內容無法讀取，不能在設計器中開啟')
      return
    }
    widgets.value = initWidgetsData(content ? content.widgets : [])
    if (!dataLoaded.value) {
      // 首次載入：載入前的空畫布不留在歷史裡，這次載入（widgets 監聽隨後記錄）就是撤銷的起點；匯入後重新取數不清歷史
      ctx.resetHistory()
    }
    reportId.value = data.reportId ?? null
    dashboardVersion.value = data.version ?? null
    dashboard.value = initScreenData(content && content.dashboard)
    bigscreenWidth.value = dashboard.value.width
    bigscreenHeight.value = dashboard.value.height
    dataLoaded.value = true
  }

  /** 元件資料：按型別找到元件配置，把儲存的值填回去 */
  const initWidgetsData = (list: AjDashboardWidgetVO[]) => {
    const widgetsData: any[] = []
    for (let i = 0; i < list.length; i++) {
      const widget = list[i]
      const { setup, data, position } = { ...widget.value }
      const obj: any = {
        type: widget.type,
        value: { setup, data, position }
      }
      const tool = cloneDeep(getToolByCode(widget.type))
      if (!tool) {
        const content = '暫未提供該元件或該元件下線了，元件code: ' + widget.type
        if (import.meta.env.DEV) {
          message.error(content)
        }
        continue // 找不到就跳過，避免整個報表都載入不出來
      }
      obj.options = setDefaultWidgetConfigValue(widget.value, tool.options)
      obj.value.widgetId = obj.value.setup.widgetId
      // 編組：儲存在 setup.groupId，執行時放到 value.groupId（右側面板改配置會整體替換 setup，不能只存在 setup 裡）
      if (obj.value.setup.groupId) {
        obj.value.groupId = obj.value.setup.groupId
      }
      widgetsData.push(obj)
    }
    return widgetsData
  }

  /** 重寫預設資料 */
  const setDefaultWidgetConfigValue = (data, option) => {
    setConfigValue(data.setup, option.setup)
    setConfigValue(data.position, option.position)
    setConfigValue(data.data, option.data)
    return option
  }

  /** 按 name 把儲存的值寫進配置項（含摺疊分組裡的配置項） */
  const setConfigValue = (objValue, setup) => {
    Object.keys(objValue || {}).forEach((key) => {
      setup.forEach((item) => {
        if (isPlainObject(item) && key == item.name) {
          item.value = objValue[key]
        }
        if (Array.isArray(item)) {
          item.forEach((itemChild) => {
            itemChild.list.forEach((el) => {
              if (key == el.name) {
                el.value = objValue[key]
              }
            })
          })
        }
      })
    })
  }

  /**
   * 大屏資料：填回大屏配置項，右側面板切到大屏，返回大屏屬性（預設值固定）。
   * 配置項每次從預設配置深複製後再填：不改寫共享的 screenConfig，儲存的資料裡沒有的鍵（如背景圖）回到預設值，不沿用上一個大屏的
   * 重新整理間隔也要返回：只改元件、不動大屏面板時儲存仍帶原間隔；0 或預設為 0（不重新整理），與面板預設值一致
   */
  const initScreenData = (data) => {
    const optionScreen = cloneDeep(getToolByCode('screen')!.options)
    setConfigValue(data, optionScreen.setup)
    ctx.screenOptions.value = optionScreen
    ctx.selectScreen()
    return {
      backgroundColor: (data && data.backgroundColor) || (!data ? '#1e1e1e' : ''),
      backgroundImageUrl: (data && data.backgroundImageUrl) || '',
      height: (data && data.height) || '1080',
      refreshSeconds: (data && data.refreshSeconds) || 0,
      title: (data && data.title) || '',
      width: (data && data.width) || '1920',
      // 適配方式：新大屏還沒有儲存時按等比居中，與庫裡列預設值、大屏設定面板的預設值一致
      fitMode: isAjDashboardFitMode(data && data.fitMode)
        ? data.fitMode
        : AJ_DASHBOARD_FIT_MODE.CONTAIN
    }
  }

  /** 儲存 */
  const saveData = async () => {
    if (saving.value) {
      return // 上一次儲存還沒返回
    }
    if (!dataLoaded.value) {
      // 初始資料還沒取回（取數慢或失敗）：此時儲存會把庫裡已有的元件整體覆蓋掉
      message.warning('大屏資料尚未載入完成，請稍後再儲存')
      return
    }
    // 資料面板上未點「重新整理」的修改先寫回元件（同步完成），儲存的是面板上看到的定義；
    // 修改還不能應用時（新選的資料集還在載入或載入失敗）不儲存，不能把舊定義儲存後提示成功
    for (const apply of pendingDataAppliers) {
      if (!apply()) {
        message.warning(
          '資料面板新選的資料集還在載入或載入失敗，請等載入完成（或重新選擇資料集）後再儲存'
        )
        return
      }
    }
    if (reportId.value == null || dashboardVersion.value == null) {
      // 報表不存在（詳情沒有 reportId）：不能儲存，不會隱式建立報表
      message.error('大屏報表不存在或沒有載入成功，不能儲存')
      return
    }
    if (!widgets.value || widgets.value.length == 0) {
      message.error('請新增元件')
      return
    }
    const { title, width, height, backgroundColor, backgroundImageUrl, refreshSeconds, fitMode } = {
      ...dashboard.value
    }
    widgets.value.forEach((widget) => {
      widget.value.setup.widgetId = widget.value.widgetId
      widget.value.setup.widgetCode = widget.type
      // 編組隨 setup 儲存（無表結構變化），匯出、匯入 ZIP 同樣帶上；沒有編組時去掉，解除編組後不殘留
      if (widget.value.groupId) {
        widget.value.setup.groupId = widget.value.groupId
      } else {
        delete widget.value.setup.groupId
      }
    })
    // 完整的設計內容 {dashboard, widgets} 由這裡生成，後端原樣儲存，詳情原樣返回
    const content: AjDashboardContentVO = {
      dashboard: {
        title,
        width: Number(width),
        height: Number(height),
        backgroundColor,
        backgroundImageUrl,
        refreshSeconds,
        // 適配方式顯式帶上（後端不校驗、不兜底）：大屏資料載入時已補等比居中，這裡再擋住面板裡的異常值
        fitMode: isAjDashboardFitMode(fitMode) ? fitMode : AJ_DASHBOARD_FIT_MODE.CONTAIN
      },
      widgets: widgets.value
    }
    const screenData: AjDashboardDesignReqVO = {
      reportId: reportId.value,
      reportCode,
      version: dashboardVersion.value,
      content: JSON.stringify(content)
    }
    saving.value = true
    try {
      // 失敗時宿主請求封裝已彈出錯誤提示（取消的請求除外），這裡只在成功時提示
      // 版本衝突（別人已儲存、匯入，或在後臺改過基本資訊）時後端返回「資料已被他人修改，請重新整理後重試」，不更新本地版本號
      dashboardVersion.value = await designDashboard(screenData)
      message.success('儲存成功！')
    } catch {
      // 提示已由宿主請求封裝彈出
    } finally {
      saving.value = false
    }
  }

  /**
   * 預覽：新視窗開啟後臺預覽頁
   *
   * @param fit 不傳時按已儲存的大屏設定「適配方式」；傳適配方式（見 AJ_DASHBOARD_FIT_MODE）時檢視頁帶 ajDashboardFit
   *            （contain、width、height、fill），只覆蓋這次預覽、不儲存；true 同拉伸鋪滿（原「鋪滿預覽」）
   */
  const viewScreen = (fit?: boolean | number) => {
    const query = toAjDashboardFitQuery(fit === true ? AJ_DASHBOARD_FIT_MODE.FILL : fit)
    const routeUrl = router.resolve({
      path: '/report/aj/dashboard/viewer',
      query: query ? { reportCode, [AJ_DASHBOARD_FIT_QUERY]: query } : { reportCode }
    })
    openWindow(routeUrl.href)
  }

  /** 匯出 ZIP；showDataSet 取值見 AJ_DASHBOARD_EXPORT_TYPE */
  const exportDashboard = async (showDataSet: number) => {
    // 完整包附帶資料集定義，沒有資料集查詢許可權時說明原因，不發請求（後端同樣拒絕）
    if (
      showDataSet === AJ_DASHBOARD_EXPORT_TYPE.WITH_DATA_SET &&
      !checkPermi(['report:aj:data-set:query'])
    ) {
      message.warning(
        '匯出完整包會附帶資料集定義（SQL、指令碼），需要資料集查詢許可權，當前賬號沒有該許可權；可改用其他兩種匯出'
      )
      return
    }
    let res
    try {
      res = await exportDashboardApi({ reportCode, showDataSet })
    } catch {
      return // 失敗時宿主請求封裝已彈出提示
    }
    download.file(res, reportCode + '.zip')
  }

  /**
   * el-upload 的 http-request：POST /report/aj/dashboard/import，表單欄位 reportCode、file
   * 匯入按鈕和上傳控制元件在頂部工具欄 designer-toolbar.vue 裡，結束後透過它清空已選檔案
   */
  const handleUpload = async (options: UploadRequestOptions) => {
    let imported = false
    try {
      await importDashboard(reportCode, options.file)
      imported = true
    } catch {
      // 失敗時宿主請求封裝已彈出具體原因（如「匯入檔案不合法：缺少 dashboard.json」），這裡不再補彈。畫布保持原樣。
    }
    ctx.toolbarRef.value?.clearImportFiles()
    if (!imported) {
      return
    }
    await getData()
    ctx.resetSelectionAfterWidgetsReplaced() // 匯入前選中的元件已被換掉，清掉選中框
    message.success('匯入成功！')
  }

  return {
    reportCode,
    getData,
    saveData,
    viewScreen,
    exportDashboard,
    handleUpload
  }
}
