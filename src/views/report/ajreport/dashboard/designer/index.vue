<!-- 大屏設計器 -->
<!--
 * @Author: Devli
 * @Date: 2021-3-19 10:23:27
 * @LastEditors: qianlishi
 * @LastEditTime: 2023-03-17 17:38:44
-->
<script lang="ts" setup>
import type { HistoryItem, ShortcutAction } from './utils'

import { resetLinkage } from '@/views/report/ajreport/dashboard/components/core/linkage/linkage-state'

import { widgetTools, getToolByCode } from './tools/index'
import Widget from './modules/widget-shell.vue'
import DynamicForm from './modules/setting/dynamic-form.vue'

import RulerTool from '@/views/report/ajreport/dashboard/designer/modules/ruler-tool.vue' // 大屏設計頁面的標尺

import ContentMenu from './modules/content-menu.vue'

import { checkPermi } from '@/utils/permission'
import { cloneDeep, isEmpty, isPlainObject } from '@/utils'

import DesignerToolbar from './modules/designer-toolbar.vue'
import DesignerSidebar from './modules/designer-sidebar.vue'
import ShortcutHelp from './modules/shortcut-help.vue'
import { useSelection } from './composables/use-selection'
import { useLayer } from './composables/use-layer'
import { usePersist } from './composables/use-persist'
import { useSnap } from './composables/use-snap'
import { useShortcuts } from './composables/use-shortcuts'
import '../components/styles/iconfont.scss'
import '../components/styles/designer.scss'

// 選中、圖層（含編組）與撤銷重做、取數與儲存、吸附對齊、快捷鍵分別在 composables 下的 useSelection、useLayer、usePersist、useSnap、useShortcuts；
// 本檔案保留佈局與縮放、標尺、從工具欄拖入、右側配置面板
defineOptions({ name: 'AjDashboardDesigner' })

// 進入設計器需要 report:aj:dashboard:design 許可權，沒有許可權顯示提示，不取數
const hasDesignPermission = checkPermi(['report:aj:dashboard:design'])

// 網頁寬度、中間區的高度（網頁高度）：視窗大小或瀏覽器縮放（50%、125%、175% 等）變化時重新讀取，
// 否則中間區、右側配置欄按開啟時的尺寸佔位，預設縮放比例也不跟著變
const bodyWidth = ref(document.body.clientWidth)
const middleHeight = ref(document.body.clientHeight)
const widthLeftForTools = 200 // 左側工具欄寬度
const widthLeftForToolsHideButton = 15 // 左側工具欄摺疊按鈕寬度
const widthLeftForOptions = 300 // 右側屬性配置區
const widthPaddingTools = 18
const sizeRange = [20, 40, 60, 80, 100, 150, 200, 300, 400] // 縮放百分比

const toolIsShow = ref(true) // 左側工具欄是否顯示
const grade = ref(false) // 是否顯示網格
const layerWidget = ref<any[]>([]) // 圖層欄
const bigscreenWidth = ref<number | string>(1920) // 大屏設計的大小
const bigscreenHeight = ref<number | string>(1080)
const dashboard = ref<Record<string, any>>({}) // 大屏屬性
const widgets = ref<any[]>([]) // 工作區中拖放的元件
const widgetIndex = ref(0) // 當前啟用元件
/**
 * 資料面板所屬的元件：按元件 widgetId（缺失時按下標）。選中其他元件時資料面板隨之重建，
 * 上一個元件未點「重新整理」的修改、進行中的資料集請求不會留到新元件的面板上，儲存時也不會寫進新元件。
 * 同一元件拖動、縮放、再次點選後不重建、不重新回顯（見 showWidgetOptions），面板上的修改保留
 */
const dataPanelOwner = computed(() => {
  const widget = widgets.value[widgetIndex.value]
  return widget ? widget.value.widgetId || 'index-' + widgetIndex.value : ''
})
// 當前啟用元件右側配置屬性
const widgetOptions = ref<Record<string, any>>({
  setup: [], // 配置
  data: [], // 資料
  position: [] // 座標
})
// 大屏根配置項（右側「大屏設定」）：本設計器自己的一份，開啟、匯入大屏時由 usePersist 從預設配置深複製重建；
// 不直接用 tools 裡的 screenConfig，那是模組級共享物件，改寫後會帶到下一個開啟的大屏
const screenOptions = ref<Record<string, any>>(cloneDeep(getToolByCode('screen')!.options))
const activeName = ref('first')
const scaleNum = ref<number | string>(0) // 當前縮放百分比的值
const currentSizeRangeIndex = ref(-1) // 當前是哪個縮放比分比
const widgetParamsConfig = ref<any[]>([]) // 各元件動態資料集的引數配置情況

let timers: ReturnType<typeof setTimeout>[] = [] // 延時任務的定時器，解除安裝時清理
let screenCode = '' // 大屏的標記：為 screen 時右側面板編輯的是大屏屬性
let dragWidgetCode = '' // 從工具欄拖拽的元件code
let currentWidgetTotal = 0 // 開始拖入時畫布上的元件數

const toolbarRef = ref<InstanceType<typeof DesignerToolbar>>() // 頂部工具欄
const rulerToolRef = ref<InstanceType<typeof RulerTool>>() // 標尺
const widgetRefs = ref<InstanceType<typeof Widget>[]>([]) // 畫布上的元件例項（modules/widget-shell.vue）
const optionsPanelRef = ref<HTMLElement>() // 右側配置面板
const workbenchContainerRef = ref<HTMLElement>() // 畫布滾動區：空格拖動、⌘/Ctrl + 滾輪縮放
const shortcutHelpVisible = ref(false) // 快捷鍵幫助
const historyItems = ref<HistoryItem[]>([]) // 操作歷史面板的列表

// ========== 佈局與縮放 ==========

const middleWidth = computed(() => {
  let widthLeftAndRight = 0
  if (toolIsShow.value) {
    widthLeftAndRight += widthLeftForTools // 左側工具欄寬度
  }
  widthLeftAndRight += widthLeftForToolsHideButton // 左側工具欄摺疊按鈕寬度
  widthLeftAndRight += widthLeftForOptions // 右側配置欄寬度
  return bodyWidth.value - widthLeftAndRight
}) // 左側摺疊切換時，動態計算中間區的寬度

const bigscreenScaleInWorkbench = computed(() => {
  const widthScale = (middleWidth.value - widthPaddingTools) / +bigscreenWidth.value
  const heightScale = (middleHeight.value - widthPaddingTools) / +bigscreenHeight.value
  return Math.min(widthScale, heightScale)
}) // 設計臺按大屏的縮放比例

/**
 * 當前生效的縮放比例：預設檔位按設計臺自適應，其餘按 sizeRange 檔位。
 * 畫布變換、外層佔位、拖動縮放步長、拖入和框選的落點換算共用，避免放大縮小後拖動與滑鼠不同步、滾動不到邊
 */
const currentScale = computed(() =>
  currentSizeRangeIndex.value === defaultSize.value.index
    ? bigscreenScaleInWorkbench.value
    : sizeRange[currentSizeRangeIndex.value] / 100
)

const step = computed(() => 1 / currentScale.value) // 拖動元件的步長：縮放後滑鼠移動 1px 對應的畫布畫素

const defaultSize = computed(() => {
  const obj: { index: number; size: number | string } = {
    index: -1,
    size: '50'
  }
  sizeRange.some((item, index) => {
    if (item <= 100 * bigscreenScaleInWorkbench.value) {
      obj.index = index
      obj.size = 100 * bigscreenScaleInWorkbench.value
    }
  })
  if (obj.index === -1) {
    obj.index = 0
    obj.size = sizeRange[0]
  }
  return obj
}) // 初始的縮放百分比 和 下標

/**
 * 縮放
 *
 * @param num 0 縮小 1 放大 2 預設比例；檔位見 sizeRange
 */
function setSize(num: number) {
  switch (num) {
    case 0:
      if (currentSizeRangeIndex.value !== 0) {
        currentSizeRangeIndex.value -= 1
      }
      break
    case 1:
      if (currentSizeRangeIndex.value !== 8) {
        currentSizeRangeIndex.value += 1
      }
      break
    case 2:
      currentSizeRangeIndex.value = defaultSize.value.index
  }
  scaleNum.value =
    currentSizeRangeIndex.value === defaultSize.value.index
      ? defaultSize.value.size
      : sizeRange[currentSizeRangeIndex.value]
}

/** 初始化 修正外掛樣式：按大屏尺寸重寫標尺刻度 */
function initVueRulerTool() {
  if (!rulerToolRef.value) {
    return
  }
  const vueRulerToolDom = rulerToolRef.value.$el // 操作面板 標尺元件（modules/ruler-tool.vue）
  const contentDom = vueRulerToolDom.querySelector('.vue-ruler-content')
  const vueRulerX = vueRulerToolDom.querySelector('.vue-ruler-h') // 橫向標尺
  const vueRulerY = vueRulerToolDom.querySelector('.vue-ruler-v') // 縱向標尺
  contentDom.style.width = '100%'
  contentDom.style.height = '100%'

  let xHtmlContent = ''
  let yHtmlContent = ''
  let currentNum = 0
  while (currentNum < +bigscreenWidth.value) {
    xHtmlContent += `<span class="n" style="left: ${currentNum + 2}px;">${currentNum}</span>`
    currentNum += 50
  }
  currentNum = 0
  while (currentNum < +bigscreenHeight.value) {
    yHtmlContent += `<span class="n" style="top: ${currentNum + 2}px;">${currentNum}</span>`
    currentNum += 50
  }
  vueRulerX.innerHTML = xHtmlContent
  vueRulerY.innerHTML = yHtmlContent
}

/** 螢幕座標（clientX、clientY）換算成畫布座標：減去畫布左上角，再除以當前縮放比例。拖入元件和框選共用 */
function getWorkbenchPoint(clientX: number, clientY: number) {
  const workbench = document.getElementById('workbench')
  const { top, left } = workbench ? workbench.getBoundingClientRect() : { top: 0, left: 0 }
  return { x: (clientX - left) / currentScale.value, y: (clientY - top) / currentScale.value }
}

/** 延時執行，並記錄定時器以便解除安裝時清理 */
function delayRun(fn: () => void, ms: number) {
  const id = setTimeout(() => {
    timers = timers.filter((t) => t !== id)
    fn()
  }, ms)
  timers.push(id)
}

// ========== 選中、圖層、取數與儲存 ==========

const selection = useSelection({
  widgets,
  widgetRefs,
  grade,
  delayRun,
  getWorkbenchPoint,
  selectWidget: (index) => setOptionsOnClickWidget(index),
  selectScreen: () => setOptionsOnClickScreen(),
  onGroupDragEnd: (values) => handleGroupDragEnd(values)
})
const {
  selectedWidgets,
  groupDragging,
  isGroupDragTarget,
  selectFlag,
  boxSelectFlag,
  widgetsClick,
  widgetsClickAndCtrl,
  handleMouseDown,
  handleCanvasMouseDown,
  handleCanvasMouseMove,
  handleCanvasMouseUp
} = selection

const {
  revoke,
  styleObj,
  visibleContentMenu,
  handleUndo,
  handleRedo,
  jumpHistory,
  hasSelection,
  copySelection,
  deleteSelection,
  setSelectionLocked,
  rightClick,
  handleLayerSort,
  deleteLayer,
  lockLayer,
  unlockLayer,
  copyLayer,
  moveLayerToTop,
  moveLayerToBottom,
  moveLayerUp,
  moveLayerDown,
  alignment,
  groupLayer,
  ungroupLayer
} = useLayer({
  widgets,
  widgetIndex,
  widgetRefs,
  selection,
  layerClick: (event, index) => layerClick(event, index)
})

const { snapEnabled, snapLines, toggleSnap, clearSnapLines, snapWidgetMove, getSnapLineStyle } =
  useSnap({
    widgets,
    selectedWidgets,
    bigscreenWidth,
    bigscreenHeight,
    currentScale
  })

const { getData, saveData, viewScreen, exportDashboard, handleUpload } = usePersist({
  widgets,
  dashboard,
  bigscreenWidth,
  bigscreenHeight,
  toolbarRef,
  screenOptions,
  selectScreen: () => setOptionsOnClickScreen(),
  resetSelectionAfterWidgetsReplaced: selection.resetSelectionAfterWidgetsReplaced,
  resetHistory: () => revoke.reset()
})

// ========== 操作歷史與快捷鍵 ==========

/** 重新整理操作歷史面板的列表（撤銷棧每次記錄後、開啟面板時） */
function refreshHistory() {
  historyItems.value = revoke.list()
}

/** 操作歷史：跳到某一步；換上快照後的記錄（widgets 監聽）完成後再重新整理列表 */
function handleHistoryJump(index: number) {
  jumpHistory(index)
}

/** 取消選中：清掉選中框，右側面板回到大屏設定 */
function clearSelection() {
  selectedWidgets.value = []
  boxSelectFlag.value = false
  visibleContentMenu.value = false
  selection.handleMouseDown()
  setOptionsOnClickScreen()
}

const message = useMessage()

/** 執行快捷鍵動作（清單見 utils/shortcuts.ts）；作用於選中的元件，沒有選中時複製、刪除、鎖定不做任何事 */
async function runShortcut(action: ShortcutAction) {
  switch (action) {
    case 'save': {
      // 右側面板里正在編輯的輸入框先失焦，按原有的失焦提交寫回元件，再儲存
      const active = document.activeElement
      if (active instanceof HTMLElement && active !== document.body) {
        active.blur()
      }
      await nextTick()
      saveData()
      break
    }
    case 'undo':
      handleUndo()
      break
    case 'redo':
      handleRedo()
      break
    case 'duplicate':
      copySelection()
      break
    case 'delete': {
      if (!hasSelection()) {
        return
      }
      try {
        await message.confirm('是否刪除所選圖層?', '提示')
      } catch {
        return
      }
      if (deleteSelection()) {
        message.success('刪除成功!')
      }
      break
    }
    case 'lock':
    case 'unlock': {
      const count = setSelectionLocked(action === 'lock')
      if (count) {
        message.success(`已${action === 'lock' ? '鎖定' : '解鎖'} ${count} 個元件`)
      }
      break
    }
    case 'selectNone':
      clearSelection()
      break
    case 'help':
      shortcutHelpVisible.value = true
      break
  }
}

const { spaceHeld, panning } = useShortcuts({
  enabled: hasDesignPermission,
  container: workbenchContainerRef,
  run: runShortcut,
  zoom: (direction) => setSize(direction > 0 ? 1 : 0)
})

// ========== 圖層欄 ==========

/** 按畫布元件生成圖層欄 */
function getLayerData(val) {
  const layerWidgetArr: any[] = []
  for (let i = 0; i < val.length; i++) {
    const obj: any = { key: 'item' + i } // 圖層拖拽列表的 item-key
    const myItem = getToolByCode(val[i].type)! // 畫布上只有已知型別：取數時找不到配置的元件已跳過
    obj.icon = myItem.icon
    obj.code = myItem.code // 元件型別code
    obj.widgetId = val[i].value.widgetId || '' // 唯一id
    obj.groupId = val[i].value.groupId || '' // 編組 id，圖層欄按它標出同組
    if (val[i].value.paramsKeys) {
      obj.paramsKeys = val[i].value.paramsKeys
    }
    const options = val[i].options['setup']
    options.forEach((el) => {
      if (el.name == 'layerName') {
        obj.label = el.value
      }
    })
    layerWidgetArr.push(obj)
  }
  layerWidget.value = layerWidgetArr
}

/** 返回每個元件的動態資料集引數配置情況 */
function handlerdynamicDataParamsConfig(val) {
  widgetParamsConfig.value = val.map((item) => item.value.data)
}

/**
 * 按下畫布上的元件：先讓右側配置面板裡的輸入框失焦，再切換選中。
 * 這裡阻止了預設行為，輸入框不會自己失焦，要等面板換成新元件後才失焦提交，沒提交的輸入（如圖片地址）會落到新元件上；
 * 先失焦則按原有的失焦提交同步寫回當前元件。只處理配置面板裡的焦點，畫布上元件的焦點（方向鍵微調）不受影響
 */
function handleWidgetMousedown(event: MouseEvent, index: number) {
  const active = document.activeElement
  if (active instanceof HTMLElement && optionsPanelRef.value?.contains(active)) {
    active.blur()
  }
  widgetsClick(event, index)
}

/** 點選圖層：選中對應的元件 */
function layerClick(event, index: number) {
  widgetIndex.value = index
  widgetsClick(event, index)
}

// ========== 從工具欄拖入 ==========

/** 開始從工具欄拖入元件 */
function dragStart(widgetCode: string) {
  dragWidgetCode = widgetCode
  currentWidgetTotal = widgets.value.length // 開始拖入時畫布上的元件數
}

/** 拖入結束：確實新增了元件時設定編號並選中 */
function dragEnd() {
  // 新增元件後右側配置要同步更新，否則當前選中的元件沒更新會導致配置錯亂；
  // 拖到畫布之外不會新增元件，所以要先判斷是否真的新增了
  nextTick(() => {
    if (widgets.value.length === currentWidgetTotal + 1) {
      // 確實新增了一個元件到操作面板上
      const uuid = Number(Math.random().toString().substr(2)).toString(36)
      widgets.value[currentWidgetTotal].value.widgetId = uuid
      layerWidget.value[currentWidgetTotal].widgetId = uuid
      widgets.value[currentWidgetTotal].value.widgetCode = dragWidgetCode
      const index = widgets.value.length - 1
      widgetIndex.value = index
      widgetsClickAndCtrl(index) // 選中當前新增的元件（不傳事件引數，實際不會加入多選集合）
      grade.value = false // 去除網格線
    }
    dragWidgetCode = '' // 本次拖入結束：之後從瀏覽器外拖進來的內容不會當成上一次的元件
  })
}

/** 畫布上的拖動經過：工具欄的元件顯示為可放下，其他來源（瀏覽器外的檔案、連結、文字）顯示為不可放下 */
function dragOver(evt: DragEvent) {
  evt.preventDefault()
  evt.stopPropagation()
  evt.dataTransfer!.dropEffect = dragWidgetCode ? 'copy' : 'none'
}

/** 拖動一個元件放到工作區中去，在拖動結束時，放到工作區對應的座標點上去 */
function widgetOnDragged(evt: DragEvent) {
  // 阻止瀏覽器對放下內容的預設處理：拖入的連結、檔案會被開啟（如在新標籤頁開啟連結）
  evt.preventDefault()
  const widgetType = dragWidgetCode
  // 只接受從工具欄拖入的元件；瀏覽器外拖進來的內容（沒有工具欄的拖動編碼）不處理
  const tool = widgetType ? getToolByCode(widgetType) : undefined
  if (!tool) {
    return
  }

  // 獲取結束座標（螢幕座標換算成畫布座標）
  const { x, y } = getWorkbenchPoint(evt.clientX, evt.clientY)

  // 複製一個元件
  const widgetJson = {
    type: widgetType,
    value: {
      setup: {},
      data: {},
      position: {
        width: 0,
        height: 0,
        left: 0,
        top: 0,
        zIndex: 0
      }
    },
    options: tool.options
  }
  // 處理預設值
  const widgetJsonValue = getWidgetConfigValue(widgetJson)

  widgetJsonValue.value.position.left = x - widgetJsonValue.value.position.width / 2
  widgetJsonValue.value.position.top = y - widgetJsonValue.value.position.height / 2

  // 將選中的複製元件，放到工作區中去
  widgets.value.push(cloneDeep(widgetJsonValue))
  // 啟用新元件的配置屬性
  setOptionsOnClickWidget(widgets.value.length - 1)
}

/** 按元件配置項填充預設值 */
function getWidgetConfigValue(widgetJson) {
  setWidgetConfigValue(widgetJson.options.setup, widgetJson.value.setup)
  setWidgetConfigValue(widgetJson.options.position, widgetJson.value.position)
  setWidgetConfigValue(widgetJson.options.data, widgetJson.value.data)
  return widgetJson
}

/** 把配置項的預設值寫進元件的值（含摺疊分組裡的配置項） */
function setWidgetConfigValue(config, configValue) {
  // 迴圈遍歷前非空判斷
  if (config) {
    config.forEach((item) => {
      if (isPlainObject(item)) {
        configValue[item.name] = item.value
      }
      if (Array.isArray(item)) {
        item.forEach((itemChild) => {
          itemChild.list.forEach((ev) => {
            configValue[ev.name] = ev.value
          })
        })
      }
    })
  }
}

// ========== 右側配置面板 ==========

/** 如果是點選大屏設計器中的底層，載入大屏底層屬性 */
function setOptionsOnClickScreen() {
  if (selectedWidgets.value.length > 0 && boxSelectFlag.value) {
    // 框選結束後點選大屏底層，保留框選的選中，不切到大屏屬性
    return
  }
  selectFlag.value = false
  boxSelectFlag.value = false
  selectedWidgets.value = []
  screenCode = 'screen'
  // 選中不同的元件 右側都顯示第一欄
  activeName.value = 'first'
  widgetOptions.value = screenOptions.value
}

/** 右側面板當前資料面板所屬的元件；顯示大屏屬性時為空 */
function currentDataPanelOwner() {
  return screenCode == 'screen' ? '' : dataPanelOwner.value
}

/**
 * 右側面板換成元件 index 的配置項（深複製）。資料面板仍屬於同一元件時（拖動、縮放、再次點選該元件），
 * 沿用面板當前的資料配置項：資料面板不重新回顯，面板上未點「重新整理」的修改保留到儲存。換元件、從大屏屬性切回時整份換新
 *
 * @param index 元件下標（呼叫前已切到 widgetIndex）
 * @param previousOwner 切換前資料面板所屬的元件，見 currentDataPanelOwner
 */
function showWidgetOptions(index: number, previousOwner: string) {
  const options = cloneDeep(widgets.value[index]['options'])
  if (previousOwner && previousOwner === dataPanelOwner.value) {
    options.data = widgetOptions.value.data
  }
  widgetOptions.value = options
}

/** 如果是點選某個元件，獲取該元件的配置項；拖動、縮放元件後傳入的是新位置 */
function setOptionsOnClickWidget(obj) {
  const previousOwner = currentDataPanelOwner()
  screenCode = ''
  if (typeof obj == 'number') {
    // 先把當前元件下標切到新元件，再換右側表單的配置項：
    // Element Plus 的開關等控制元件在掛載時可能補發 change，下標還是舊的話，新元件的預設值會被寫到上一個元件上
    widgetIndex.value = obj
    showWidgetOptions(obj, previousOwner)
    return
  }
  if (obj.index < 0 || obj.index >= widgets.value.length) {
    return
  }
  widgetIndex.value = obj.index
  // 只合入新的位置、尺寸：保留鎖定標記（disabled）等其餘座標屬性，不隨拖動、縮放、方向鍵微調丟掉
  widgets.value[obj.index].value.position = { ...widgets.value[obj.index].value.position, ...obj }
  widgets.value[obj.index].options.position.forEach((el) => {
    for (const key in obj) {
      if (el.name == key) {
        el.value = obj[key]
      }
    }
  })
  showWidgetOptions(obj.index, previousOwner)
}

/** 把元件當前的位置寫回它的座標配置項（options.position），右側「座標」面板與之後的改值都以它為準 */
function syncPositionOptions(widget) {
  const position = widget.value.position
  widget.options.position.forEach((el) => {
    if (el.name in position) {
      el.value = position[el.name]
    }
  })
}

/**
 * 整組拖動結束：移動過的元件同步座標配置，右側面板換成當前元件同步後的配置，
 * 否則再改寬度等座標項時，面板裡舊的左邊距、上邊距會把元件寫回拖動前的位置。
 * 撤銷記錄：同步引起的 widgets 監聽仍在拖動狀態裡、不記錄；這裡在重新整理後單獨記一條，不與前後的修改合併
 */
function handleGroupDragEnd(values: Record<string, any>[]) {
  widgets.value.forEach((widget) => {
    if (values.includes(widget.value)) {
      syncPositionOptions(widget)
    }
  })
  if (screenCode !== 'screen' && widgets.value[widgetIndex.value]) {
    showWidgetOptions(widgetIndex.value, currentDataPanelOwner())
  }
  nextTick(() => {
    revoke.push(widgets.value, true)
    refreshHistory()
  })
}

/** 將當前選中的元件，右側屬性值更新 */
function widgetValueChanged(key: string, val) {
  if (screenCode == 'screen') {
    const newSetup: any[] = []
    dashboard.value = cloneDeep(val)
    if (bigscreenWidth.value != dashboard.value.width) {
      bigscreenWidth.value = dashboard.value.width
    }
    if (bigscreenHeight.value != dashboard.value.height) {
      bigscreenHeight.value = dashboard.value.height
    }
    widgetOptions.value.setup.forEach((el) => {
      if (el.name == 'width') {
        el.value = bigscreenWidth.value
      } else if (el.name == 'height') {
        el.value = bigscreenHeight.value
      } else if (dashboard.value.hasOwnProperty(el.name)) {
        el['value'] = dashboard.value[el.name]
      }
      newSetup.push(el)
    })
    widgetOptions.value.setup = newSetup
  } else {
    for (let i = 0; i < widgets.value.length; i++) {
      if (widgetIndex.value == i) {
        // 座標面板只有位置、尺寸：合入原座標，保留鎖定標記（disabled）
        widgets.value[i].value[key] =
          key === 'position'
            ? { ...widgets.value[i].value.position, ...cloneDeep(val) }
            : cloneDeep(val)
        setDefaultValue(widgets.value[i].options[key], val)
      }
    }
  }
}

/** 把右側表單的值同步回元件的配置項，下次開啟面板時回顯 */
function setDefaultValue(options, val) {
  for (let i = 0; i < options.length; i++) {
    if (isPlainObject(options[i])) {
      for (const k in val) {
        if (options[i].name == k) {
          options[i].value = val[k]
        }
      }
    } else if (Array.isArray(options[i])) {
      for (let j = 0; j < options[i].length; j++) {
        const list = options[i][j].list
        for (let z = 0; z < list.length; z++) {
          for (const k in val) {
            if (list[z].name == k) {
              list[z].value = val[k]
            }
          }
        }
      }
    }
  }
}

// ========== 監聽與生命週期 ==========

watch(
  defaultSize,
  (val) => {
    currentSizeRangeIndex.value = val.index
    scaleNum.value = val.size
  },
  { immediate: true }
)
watch(bigscreenWidth, () => initVueRulerTool())
watch(bigscreenHeight, () => initVueRulerTool())
watch(
  widgets,
  (val) => {
    getLayerData(val)
    handlerdynamicDataParamsConfig(val)
    // 整組拖動中（含鬆手同步座標配置的那次重新整理）不記錄：整次拖動由 handleGroupDragEnd 單獨記一條
    if (groupDragging.value) {
      return
    }
    // 記錄撤銷重做的歷史（含可讀說明，見 utils/revoke.ts），並重新整理操作歷史面板
    nextTick(() => {
      revoke.push(widgets.value)
      refreshHistory()
    })
  },
  { deep: true }
)

/** window 上的 mouseup：鬆開滑鼠時去掉網格、吸附參考線 */
function handleWindowMouseup() {
  grade.value = false
  clearSnapLines()
}

/** window 上的 resize（含瀏覽器縮放）：重新讀取網頁寬高，中間區和預設縮放比例隨之更新 */
function handleWindowResize() {
  bodyWidth.value = document.body.clientWidth
  middleHeight.value = document.body.clientHeight
}

// 沒有設計許可權時不取數
if (hasDesignPermission) {
  getData()
}

/** 初始化 */
onMounted(() => {
  if (!hasDesignPermission) {
    return
  }
  widgets.value = []
  window.addEventListener('mouseup', handleWindowMouseup)
  window.addEventListener('resize', handleWindowResize)
  nextTick(() => {
    initVueRulerTool() // 初始化 修正外掛樣式
  })
})

/** 解除安裝 */
onBeforeUnmount(() => {
  window.removeEventListener('mouseup', handleWindowMouseup)
  window.removeEventListener('resize', handleWindowResize)
  timers.forEach((id) => clearTimeout(id))
  timers = []
  const rect = selection.rect.value
  if (rect && rect.parentNode) {
    rect.parentNode.removeChild(rect)
  }
  selection.rect.value = null
  resetLinkage()
})
</script>

<template>
  <div class="layout aj-dashboard-designer box-border flex w-full h-full overflow-hidden">
    <ElResult
      v-if="!hasDesignPermission"
      class="w-full"
      icon="warning"
      title="無許可權"
      sub-title="當前賬號沒有大屏設計許可權（report:aj:dashboard:design）"
    />
    <template v-else>
      <DesignerSidebar
        v-if="toolIsShow"
        v-model:layer-widget="layerWidget"
        :width="widthLeftForTools"
        :widget-tools="widgetTools"
        :widget-index="widgetIndex"
        @drag-start="dragStart"
        @drag-end="dragEnd"
        @layer-sort="handleLayerSort"
        @layer-click="layerClick"
      />

      <div
        class="layout-left-fold flex h-full pt-[26%] overflow-hidden text-12px cursor-pointer bg-[#242a30]"
        :style="{ width: widthLeftForToolsHideButton + 'px' }"
        @click="toolIsShow = !toolIsShow"
      >
        <Icon icon="ep:arrow-right" :size="18" />
      </div>

      <div
        class="layout-middle relative box-border items-center h-full text-center align-middle bg-[#242a30] border border-solid border-[#242a30]"
        :style="{ width: middleWidth + 'px', height: middleHeight + 'px' }"
      >
        <DesignerToolbar
          ref="toolbarRef"
          :current-size-range-index="currentSizeRangeIndex"
          :default-size-index="defaultSize.index"
          :scale-num="scaleNum"
          :import-request="handleUpload"
          :snap-enabled="snapEnabled"
          :history-items="historyItems"
          @save="saveData"
          @preview="viewScreen"
          @undo="handleUndo"
          @redo="handleRedo"
          @toggle-snap="toggleSnap"
          @set-size="setSize"
          @export="exportDashboard"
          @history-open="refreshHistory"
          @history-jump="handleHistoryJump"
          @shortcut-help="shortcutHelpVisible = true"
        />
        <!-- 中間操作內容  主體：高度扣掉 40px 工具欄，畫布超出時在這裡橫縱滾動；按住空格時可拖動平移（見 useShortcuts） -->
        <div
          ref="workbenchContainerRef"
          class="workbench-container relative box-border p-0 m-0 h-[calc(100%-40px)] overflow-auto origin-top-left"
          :class="{ 'is-space-pan': spaceHeld || panning, 'is-space-panning': panning }"
          @mousedown="handleMouseDown"
        >
          <!-- 外層按當前生效的縮放比例佔位，放大後捲軸能到畫布四邊 -->
          <div
            :style="{
              width: (+bigscreenWidth + 18) * currentScale + 'px',
              height: (+bigscreenHeight + 18) * currentScale + 'px'
            }"
            class="vue-ruler-tool-wrap"
          >
            <!-- 大屏設計頁面的標尺外掛 -->
            <RulerTool
              ref="rulerToolRef"
              v-model="dashboard.presetLine"
              class="vueRuler"
              :step-length="50"
              :parent="true"
              :position="'relative'"
              :is-scale-revise="true"
              v-model:visible="dashboard.presetLineVisible"
              :style="{
                width: +bigscreenWidth + 18 + 'px',
                height: +bigscreenHeight + 18 + 'px',
                transform: `scale(${currentScale})`,
                transformOrigin: '0 0'
              }"
            >
              <div
                id="workbench"
                class="relative p-0 m-0 select-none bg-[#1e1e1e] origin-top-left"
                :style="{
                  width: bigscreenWidth + 'px',
                  height: bigscreenHeight + 'px',
                  'background-color': dashboard.backgroundColor,
                  'background-image': 'url(' + dashboard.backgroundImageUrl + ')',
                  'background-position': '0% 0%',
                  'background-size': '100% 100%',
                  'background-repeat': 'initial',
                  'background-attachment': 'initial',
                  'background-origin': 'initial',
                  'background-clip': 'initial'
                }"
                @click.self="setOptionsOnClickScreen"
                @drop="widgetOnDragged($event)"
                @dragover="dragOver($event)"
                @mousedown.self="handleCanvasMouseDown($event)"
                @mouseup="handleCanvasMouseUp($event)"
                @mousemove="handleCanvasMouseMove($event)"
              >
                <div v-if="grade" class="bg-grid"></div>
                <Widget
                  ref="widgetRefs"
                  v-for="(widget, index) in widgets"
                  :key="index"
                  v-model:value="widget.value"
                  :index="index"
                  :step="step"
                  :snap="snapEnabled ? snapWidgetMove : undefined"
                  :external-move="isGroupDragTarget(widget.value)"
                  :type="widget.type"
                  :bigscreen="{ bigscreenWidth, bigscreenHeight }"
                  @on-activated="setOptionsOnClickWidget"
                  @contextmenu.prevent="rightClick($event, index)"
                  @mousedown.prevent="handleWidgetMousedown($event, index)"
                  @mouseup.prevent="grade = false"
                />
                <!-- 吸附對齊的參考線：畫布座標，蓋在元件（啟用時 z-index 9999）之上，不擋滑鼠 -->
                <div
                  v-for="line in snapLines"
                  :key="line.axis"
                  class="pointer-events-none absolute z-10000 bg-[#f56c6c]"
                  :style="getSnapLineStyle(line)"
                ></div>
              </div>
            </RulerTool>
          </div>
        </div>
      </div>

      <div
        ref="optionsPanelRef"
        class="inline-block h-full"
        :style="{ width: widthLeftForOptions + 'px' }"
      >
        <ElTabs v-model="activeName" type="border-card" :stretch="true">
          <ElTabPane
            v-if="!isEmpty(widgetOptions.setup) || !isEmpty(widgetOptions.collapse)"
            name="first"
            label="配置"
          >
            <DynamicForm
              :options="widgetOptions.setup"
              :layer-widget="layerWidget"
              :widget-index="widgetIndex"
              :widget-params-config="widgetParamsConfig"
              @on-changed="(val) => widgetValueChanged('setup', val)"
            />
          </ElTabPane>
          <ElTabPane v-if="!isEmpty(widgetOptions.data)" name="second" label="資料">
            <!-- 資料面板按元件重建（見 dataPanelOwner）：面板上未點「重新整理」的修改只屬於這個元件 -->
            <DynamicForm
              :key="dataPanelOwner"
              :options="widgetOptions.data"
              @on-changed="(val) => widgetValueChanged('data', val)"
            />
          </ElTabPane>
          <ElTabPane v-if="!isEmpty(widgetOptions.position)" name="third" label="座標">
            <DynamicForm
              :options="widgetOptions.position"
              @on-changed="(val) => widgetValueChanged('position', val)"
            />
          </ElTabPane>
        </ElTabs>
      </div>

      <ContentMenu
        v-model:visible="visibleContentMenu"
        :style-obj="styleObj"
        @delete-layer="deleteLayer"
        @lock-layer="lockLayer"
        @unlock-layer="unlockLayer"
        @copy-layer="copyLayer"
        @move-layer-to-top="moveLayerToTop"
        @move-layer-to-bottom="moveLayerToBottom"
        @move-layer-up="moveLayerUp"
        @move-layer-down="moveLayerDown"
        @alignment="alignment"
        @group-layer="groupLayer"
        @ungroup-layer="ungroupLayer"
      />
      <ShortcutHelp v-model="shortcutHelpVisible" />
    </template>
  </div>
</template>
