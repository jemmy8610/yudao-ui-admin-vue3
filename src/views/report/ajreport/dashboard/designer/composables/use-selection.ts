import type { Ref } from 'vue'

import { computed, nextTick, onBeforeUnmount, shallowRef } from 'vue'

/**
 * 設計器畫布上的選中：點選、Ctrl 多選、框選多選、多選後整體拖動，以及 widgets 整體替換後清掉選中。
 * 編組（元件 value.groupId 相同、且同組至少兩個）：點選、圖層點選、Ctrl 多選、框選都按整組選中。
 *
 * 整組拖動（選中裡含編組時）集中在這裡的 startGroupDrag：按下的元件自己不移動（WidgetShell 的 externalMove），
 * 滑鼠移動、鬆開都在 document 上處理，拖出工作區也照常跟隨、結束，成員不會錯開；組裡有位置鎖定的成員時不拖動，只選中。
 * 拖動期間（含鬆手時同步座標配置的那次重新整理）groupDragging 為 true，index.vue 暫停撤銷記錄；鬆手後由 onGroupDragEnd 同步座標配置，
 * 並單獨記一次撤銷（不與前後的修改合併）。
 * 未編組的多選仍按原來的方式整體拖動（startMulDrag、mulWidgetMove）
 *
 * 畫布上的元件例項來自 index.vue 的 v-for 模板引用（widget-shell.vue），讀它暴露的 value（位置、groupId）、setActive，以及 $el（根節點）。
 */
export const useSelection = (ctx: {
  widgets: Ref<any[]> // 畫布上的元件
  widgetRefs: Ref<any[]> // 畫布上的元件例項（widget-shell.vue）
  grade: Ref<boolean> // 是否顯示網格
  delayRun: (fn: () => void, ms: number) => void // 解除安裝時會清理的延時執行
  getWorkbenchPoint: (clientX: number, clientY: number) => { x: number; y: number }
  selectWidget: (index: number) => void // 右側面板切到該元件
  selectScreen: () => void // 右側面板切到大屏
  onGroupDragEnd: (values: Record<string, any>[]) => void // 整組拖動結束，引數為移動過的元件 value
}) => {
  const { widgets, widgetRefs, grade, delayRun, getWorkbenchPoint } = ctx

  const selectedWidgets = ref<any[]>([]) // 多選元件集合
  const selectFlag = ref(false) // 選擇標識
  const boxSelectFlag = ref(false) // 框選標識
  const rect = shallowRef<HTMLElement | null>(null) // 框選矩形物件

  let moveTimes = 0 // 滑鼠移動次數
  let downX = 0 // 移動開始X座標
  let downY = 0 // 移動開始Y座標
  let downX2 = 0 // 移動結束X座標
  let downY2 = 0 // 移動結束Y座標
  let openMulDrag = false // 批次拖拽開關
  let moveWidgets: Record<string, { left: number; top: number }> = {} // 記錄移動的元件的起始left和top屬性

  const getWorkbench = () => document.getElementById('workbench')!

  /** 同組的元件例項（含自己）；沒有編組、或同組只剩自己時為空陣列，按單個元件處理 */
  const getGroupMembers = (widget): any[] => {
    const groupId = widget && widget.value && widget.value.groupId
    if (!groupId) {
      return []
    }
    const members = widgetRefs.value.filter((w) => w.value.groupId === groupId)
    return members.length >= 2 ? members : []
  }

  /** 選中整組：啟用組內全部元件，右側面板切到點選的元件 */
  const selectGroup = (members: any[], index: number) => {
    selectedWidgets.value = [...members]
    boxSelectFlag.value = false
    for (let i = 0; i < widgetRefs.value.length; i++) {
      widgetRefs.value[i].setActive(members.includes(widgetRefs.value[i]))
    }
    ctx.selectWidget(index)
    grade.value = true
  }

  /** 每個編組的成員數（按元件資料），渲染時判斷是否編組成員用 */
  const groupSizes = computed(() => {
    const sizes = new Map<string, number>()
    widgets.value.forEach((w) => {
      const groupId = w.value.groupId
      if (groupId) {
        sizes.set(groupId, (sizes.get(groupId) || 0) + 1)
      }
    })
    return sizes
  })

  /** 是否編組成員（同組至少兩個） */
  const isGroupedValue = (value): boolean =>
    !!value && !!value.groupId && (groupSizes.value.get(value.groupId) || 0) >= 2

  /** 當前選中裡是否有編組成員：有時選中的元件都由整組拖動移動 */
  const selectionHasGroup = computed(() =>
    selectedWidgets.value.some((sw) => isGroupedValue(sw.value))
  )

  /**
   * 該元件的拖動是否由整組拖動接管（index.vue 傳給 WidgetShell 的 externalMove）：編組成員，以及選中裡有編組時的全部選中元件。
   * 按下滑鼠時元件自己不移動、不單獨寫回位置，避免和其他成員錯開
   */
  const isGroupDragTarget = (value): boolean =>
    isGroupedValue(value) ||
    (selectionHasGroup.value && selectedWidgets.value.some((sw) => sw.value === value))

  const groupDragging = ref(false) // 整組拖動中（已經移動過）：index.vue 據此暫停撤銷記錄
  let finishGroupDrag: (() => void) | null = null // 進行中的整組拖動的結束處理

  /**
   * 開始整體拖動選中的元件（選中裡含編組時）。只響應左鍵；選中的元件（編組成員或組外的）有任一位置鎖定時整次不拖動，保留選中。
   * 移動按畫布座標的位移整體平移，鬆手（含在視窗外鬆開後再移動滑鼠）結束
   */
  const startGroupDrag = (event: MouseEvent) => {
    finishGroupDrag?.()
    openMulDrag = false
    if (event.button !== 0) {
      return
    }
    const members = [...selectedWidgets.value] // 按下的元件也在其中
    if (members.some((w) => !!w.value.position.disabled)) {
      return
    }
    const origin = getWorkbenchPoint(event.clientX, event.clientY)
    const starts = members.map((w) => ({
      value: w.value,
      left: Number(w.value.position.left) || 0,
      top: Number(w.value.position.top) || 0
    }))
    let moved = false
    const onMove = (ev: MouseEvent) => {
      if ((ev.buttons & 1) === 0) {
        finish() // 在視窗外鬆開、沒收到 mouseup：按已鬆手結束，不再跟隨滑鼠
        return
      }
      const point = getWorkbenchPoint(ev.clientX, ev.clientY)
      const dx = point.x - origin.x
      const dy = point.y - origin.y
      if (!moved) {
        if (dx === 0 && dy === 0) {
          return
        }
        moved = true
        groupDragging.value = true
      }
      starts.forEach((item) => {
        item.value.position.left = Number((item.left + dx).toFixed(2))
        item.value.position.top = Number((item.top + dy).toFixed(2))
      })
    }
    const finish = () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', finish)
      finishGroupDrag = null
      if (!moved) {
        return
      }
      ctx.onGroupDragEnd(starts.map((item) => item.value))
      // 鬆手時同步座標配置引起的 widgets 監聽在這次重新整理裡執行，仍按拖動中跳過記錄（快照由 onGroupDragEnd 單獨記）；重新整理後再結束拖動狀態
      nextTick(() => {
        groupDragging.value = false
      })
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', finish)
    finishGroupDrag = finish
  }
  onBeforeUnmount(() => finishGroupDrag?.())

  /** 開始整體拖動：記下全部元件的起始位置和滑鼠位置，之後按滑鼠位移移動選中的元件 */
  const startMulDrag = (event) => {
    openMulDrag = true
    moveWidgets = {}
    for (let i = 0; i < widgetRefs.value.length; i++) {
      const widget = {
        left: widgetRefs.value[i].value.position.left,
        top: widgetRefs.value[i].value.position.top
      }
      moveWidgets[widgetRefs.value[i].value.widgetId] = widget
    }
    calculateMousePosition(event, true)
  }

  /** 點選畫布上的元件（也用於圖層欄點選，此時 event 不是元件根元素上的事件） */
  const widgetsClick = (event, index: number) => {
    //判斷是否按住了Ctrl按鈕，表示Ctrl多選
    let eventWidget: any = null
    // 按根元素在元件例項裡找到被點選的元件；從圖層欄點選（currentTarget 不是元件根元素）或查不到時為 null，走單選定位
    if (event && event.currentTarget) {
      eventWidget = widgetRefs.value.find((w) => w.$el === event.currentTarget) || null
    }
    if (eventWidget != null) {
      const group = getGroupMembers(eventWidget)
      if (event.ctrlKey) {
        // Ctrl 左鍵選中或取消選中；編組的整組選中或取消
        if (selectedWidgets.value.includes(eventWidget)) {
          if (group.length > 0) {
            selectedWidgets.value = selectedWidgets.value.filter((w) => !group.includes(w))
            delayRun(() => {
              group.forEach((w) => w.setActive(false))
            }, 200) // 延時設定，防止效果被覆蓋
            return
          }
          selectedWidgets.value = selectedWidgets.value.filter((w) => w !== eventWidget)
          widgetRefs.value.forEach((w) => {
            if (eventWidget.value.widgetId === w.value.widgetId) {
              delayRun(() => {
                widgetRefs.value[index].setActive(false)
              }, 200) // 延時設定，防止效果被覆蓋
            }
          })
          return
        }
        if (group.length > 0) {
          group.forEach((w) => {
            if (!selectedWidgets.value.includes(w)) {
              selectedWidgets.value.push(w)
            }
            w.setActive(true)
          })
          return
        }
        widgetsClickAndCtrl(event, index)
        return
      }
      if (!selectedWidgets.value.includes(eventWidget) && group.length > 0) {
        // 點到未選中的編組：選中整組，下面直接整體拖動
        selectGroup(group, index)
      }
      if (selectedWidgets.value.includes(eventWidget)) {
        // 右鍵選單、批次拖拽時；選中裡有編組時整組拖動（按下的元件自己不移動，見 isGroupDragTarget）
        if (isGroupDragTarget(eventWidget.value)) {
          startGroupDrag(event)
        } else {
          startMulDrag(event)
        }
        return
      }
    }
    // 圖層欄點選、複製後定位：編組的同樣選中整組
    const group = getGroupMembers(widgetRefs.value[index])
    if (group.length > 0) {
      selectGroup(group, index)
      return
    }
    widgetsClickFocus(index)
  }

  /** 單選：只啟用這一個元件，右側面板切到它 */
  const widgetsClickFocus = (index: number) => {
    selectedWidgets.value = [] //單選的時候需要清空
    selectedWidgets.value.push(widgetRefs.value[index]) // 保證單選的元件也在集合裡，不需要按 Ctrl
    for (let i = 0; i < widgetRefs.value.length; i++) {
      widgetRefs.value[i].setActive(i == index)
    }
    ctx.selectWidget(index)
    grade.value = true
  }

  /**
   * Ctrl 滑鼠點選：把該元件加入多選集合
   *
   * 第一個引數沒有用到；拖入元件後的呼叫（index.vue 的 dragEnd）只傳了一個引數，index 為空，不會選中，這是原有行為
   */
  const widgetsClickAndCtrl = (_event, index?: number) => {
    for (let i = 0; i < widgetRefs.value.length; i++) {
      if (i === index && !selectedWidgets.value.includes(widgetRefs.value[i])) {
        selectedWidgets.value.push(widgetRefs.value[i]) //選中的新增到集合
      }
    }
  }

  /** 取消畫布上所有元件的啟用框 */
  const handleMouseDown = () => {
    for (let i = 0; i < widgetRefs.value.length; i++) {
      widgetRefs.value[i].setActive(false)
    }
  }

  /** 計算滑鼠座標 */
  const calculateMousePosition = (event, isStart: boolean) => {
    const { x, y } = getWorkbenchPoint(event.clientX, event.clientY)
    if (isStart) {
      downX = x
      downY = y
    } else {
      downX2 = x
      downY2 = y
    }
  }

  /** 畫布空白處按下滑鼠：開始框選 */
  const handleCanvasMouseDown = (event) => {
    moveTimes = 0
    selectedWidgets.value = []
    openMulDrag = false
    selectFlag.value = true
    boxSelectFlag.value = false //框選標誌
    // 滑鼠位置
    calculateMousePosition(event, true)

    if (rect.value != null) {
      getWorkbench().removeChild(rect.value)
      rect.value = null
    }
  }

  /** 滑鼠移動：畫框選矩形，或多選後整體拖動 */
  const handleCanvasMouseMove = (event) => {
    // 點選元件後再點選大屏時，偶爾會觸發一次 mousemove 而誤生成 rect，所以用 moveTimes 計數，移動多次才算框選
    if (selectFlag.value && selectedWidgets.value.length <= 1 && moveTimes >= 1) {
      if (rect.value === null) {
        // 框選矩形在移動時才建立，不在 handleCanvasMouseDown 裡建立：單純點選也會觸發 mousedown，提前建立會留下多餘的 rect
        const div = document.createElement('div')
        div.style.cssText =
          'position:absolute; width:0px; height:0px; font-size:0px; margin:0px; border: 1px dashed #0099FF; background-color: #C3D5ED'
        div.id = 'selectedDiv'
        div.style.left = downX + 'px'
        div.style.top = downY + 'px'
        // 下面不帶 px 的賦值瀏覽器會忽略（值為 0 時除外），不影響位置
        div.style.left = String(downX)
        div.style.top = String(downY)
        rect.value = div
      }
      const div = rect.value
      getWorkbench().appendChild(div)
      calculateMousePosition(event, false)

      if (div.style.display === 'none') {
        div.style.display = ''
      }
      div.style.left = Math.min(downX, downX2) + 'px'
      div.style.top = Math.min(downY, downY2) + 'px'
      div.style.width = Math.abs(downX - downX2) + 'px'
      div.style.height = Math.abs(downY - downY2) + 'px'
      if (downX2 < downX && downY2 < downY) {
        div.style.left = String(downX2)
        div.style.top = String(downY2)
      }
      if (downX2 > downX2 && downY2 < downY) {
        div.style.left = String(downX)
        div.style.top = String(downY2)
      }
      if (downX2 < downX && downY2 > downY) {
        div.style.left = String(downX2)
        div.style.top = String(downY)
      }
      if (downX2 > downX2 && downY2 > downY) {
        div.style.left = String(downX)
        div.style.top = String(downY)
      }
    }
    if (openMulDrag) {
      mulWidgetMove(event)
    }
    moveTimes++
  }

  /** 批次拖拽移動 */
  const mulWidgetMove = (event) => {
    if (openMulDrag && selectedWidgets.value.length >= 2) {
      calculateMousePosition(event, false)
      delayRun(() => {
        selectedWidgets.value.forEach((sw) => {
          for (let i = 0; i < widgetRefs.value.length; i++) {
            const widget = widgetRefs.value[i]
            if (sw.value.widgetId === widget.value.widgetId) {
              widget.value.position.left =
                moveWidgets[widget.value.widgetId].left + (downX2 - downX)
              widget.value.position.top = moveWidgets[widget.value.widgetId].top + (downY2 - downY)
            }
          }
        })
      }, 50)
    }
  }

  /** 滑鼠鬆開：結束框選或整體拖動 */
  const handleCanvasMouseUp = (event) => {
    if (selectFlag.value && selectedWidgets.value.length === 0 && rect.value !== null) {
      calculateMousePosition(event, false)

      //計算選擇框內的元件
      for (let i = 0; i < widgetRefs.value.length; i++) {
        //判斷元件是否在選擇框內
        const widget = widgetRefs.value[i]
        if (intersection(widget)) {
          selectedWidgets.value.push(widget)
          widget.setActive(true)
        }
      }
      // 框到編組裡的元件時，補上同組的其他元件
      selectedWidgets.value.slice().forEach((widget) => {
        getGroupMembers(widget).forEach((member) => {
          if (!selectedWidgets.value.includes(member)) {
            selectedWidgets.value.push(member)
            member.setActive(true)
          }
        })
      })
      selectFlag.value = false
      boxSelectFlag.value = true //框選結束的時候
    }
    if (rect.value) {
      getWorkbench().removeChild(rect.value)
      rect.value = null
    }
    if (openMulDrag) {
      mulWidgetMove(event)
      openMulDrag = false
    }
  }

  /** 判斷矩形框與元件是否相交 */
  const intersection = (widget) => {
    const { left, top, width, height } = widget.value.position
    return (
      ((left - downX) * (left - downX2) < 0 ||
        (left + width - downX) * (left + width - downX2) < 0) &&
      ((top - downY) * (top - downY2) < 0 || (top + height - downY) * (top + height - downY2) < 0)
    )
  }

  /**
   * widgets 整體被換掉（匯入、撤銷、重做）或刪除元件後，原來的選中狀態和右側配置面板還指向舊物件：
   * 面板仍顯示舊元件的配置，改值會按舊下標寫到換進來的新元件上。統一回到大屏配置、清掉選中框
   */
  const resetSelectionAfterWidgetsReplaced = () => {
    selectedWidgets.value = []
    boxSelectFlag.value = false
    nextTick(() => {
      handleMouseDown() // 取消畫布上所有元件的選中框
      ctx.selectScreen() // 右側面板切到大屏配置
    })
  }

  return {
    selectedWidgets,
    selectFlag,
    boxSelectFlag,
    rect,
    groupDragging,
    getGroupMembers,
    isGroupDragTarget,
    widgetsClick,
    widgetsClickFocus,
    widgetsClickAndCtrl,
    handleMouseDown,
    handleCanvasMouseDown,
    handleCanvasMouseMove,
    handleCanvasMouseUp,
    resetSelectionAfterWidgetsReplaced
  }
}
