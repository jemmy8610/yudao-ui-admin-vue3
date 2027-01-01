import type { Ref } from 'vue'
import type { useSelection } from './use-selection'

import { markRaw, nextTick } from 'vue'

import { cloneDeep } from '@/utils'
import { Revoke } from '@/views/report/ajreport/dashboard/designer/utils'

/** 右鍵選單的對齊方式 */
export type LayerAlign =
  'left' | 'right' | 'horizontal_center' | 'top' | 'bottom' | 'vertical_center'

/**
 * 設計器的圖層操作：右鍵選單（刪除、鎖定、複製、置頂置底、上下移、對齊、編組、解除編組）、圖層欄拖動排序、撤銷重做、
 * 操作歷史跳轉，以及快捷鍵用的「對選中元件」複製、刪除、鎖定（見 useShortcuts）。
 *
 * 撤銷記錄在這裡建立；往裡記錄（widgets 變化時 push）的監聽在 index.vue。
 * 編組只是給成員元件記同一個 value.groupId（儲存時寫進 setup.groupId，見 usePersist），不巢狀、不改變成員的位置、層級和渲染；
 * 整組選中、整體拖動見 useSelection
 */
export const useLayer = (ctx: {
  widgets: Ref<any[]> // 畫布上的元件
  widgetIndex: Ref<number> // 當前選中元件的下標
  widgetRefs: Ref<any[]> // 畫布上的元件例項（widget-shell.vue）
  selection: ReturnType<typeof useSelection>
  layerClick: (event, index: number) => void // 按圖層點選的方式選中元件
}) => {
  const { widgets, widgetIndex, widgetRefs, selection } = ctx
  const { selectedWidgets, boxSelectFlag } = selection
  const message = useMessage()

  const revoke = markRaw(new Revoke()) // 處理歷史記錄
  const styleObj = ref<Record<string, any>>({ left: 0, top: 0 }) // 右鍵選單的位置和是否顯示
  const visibleContentMenu = ref(false)

  let rightClickIndex = -1
  let rightClickWidget: any = null

  /** 撤銷 */
  const handleUndo = () => {
    const record = revoke.undo()
    if (!record) {
      return false
    }
    widgets.value = record
    selection.resetSelectionAfterWidgetsReplaced()
  }

  /** 恢復 */
  const handleRedo = () => {
    const record = revoke.redo()
    if (!record) {
      return false
    }
    widgets.value = record
    selection.resetSelectionAfterWidgetsReplaced()
  }

  /** 操作歷史：跳到第 index 步（見 Revoke.goTo），同撤銷重做一樣換上快照、清掉選中 */
  const jumpHistory = (index: number) => {
    const record = revoke.goTo(index)
    if (!record) {
      return false
    }
    widgets.value = record
    selection.resetSelectionAfterWidgetsReplaced()
  }

  // ========== 快捷鍵：作用於當前選中的元件（見 useShortcuts） ==========

  /** 當前選中的元件在 widgets 裡的下標，按畫布順序 */
  const getSelectedIndexes = () =>
    selectedWidgets.value
      .map((sw) => widgets.value.findIndex((w) => w.value === sw.value))
      .filter((index) => index >= 0)
      .sort((a, b) => a - b)

  /** 有沒有選中的元件 */
  const hasSelection = () => getSelectedIndexes().length > 0

  /** 複製選中的元件：單選同右鍵「複製圖層」，多選同多選複製 */
  const copySelection = () => {
    const indexes = getSelectedIndexes()
    if (!indexes.length) {
      return false
    }
    rightClickIndex = indexes[0]
    rightClickWidget = widgets.value[indexes[0]]
    copyLayer()
    return true
  }

  /** 刪除選中的元件（呼叫方已確認）：同右鍵刪除，刪除後清掉選中、右側面板回到大屏設定 */
  const deleteSelection = () => {
    const values = new Set(getSelectedIndexes().map((index) => widgets.value[index].value))
    if (!values.size) {
      return false
    }
    widgets.value = widgets.value.filter((w) => !values.has(w.value))
    pruneGroups()
    selection.resetSelectionAfterWidgetsReplaced()
    return true
  }

  /** 鎖定、解鎖選中的元件；返回改動的個數 */
  const setSelectionLocked = (locked: boolean) => {
    let count = 0
    getSelectedIndexes().forEach((index) => {
      const position = widgets.value[index].value.position
      if (!!position.disabled !== locked) {
        position.disabled = locked
        count++
      }
    })
    return count
  }

  /** 右鍵：記下右鍵的元件，按單選、多選顯示對應的選單項 */
  const rightClick = (event: MouseEvent, index: number) => {
    rightClickIndex = index
    rightClickWidget = widgets.value[index]
    const left = event.clientX
    const top = event.clientY
    if (left || top) {
      styleObj.value = {
        left: left + 'px',
        top: top + 'px',
        display: 'block'
      }
    }
    // 多選、單選時展示各自的選單項
    document.getElementsByName('singleSelect').forEach((e) => {
      e.style.display = selectedWidgets.value.length >= 2 ? 'none' : 'block'
    })
    document.getElementsByName('mulSelect').forEach((e) => {
      e.style.display = selectedWidgets.value.length >= 2 ? 'block' : 'none'
    })
    // 解除編組：右鍵的元件或選中的元件裡有編組時顯示
    document.getElementsByName('grouped').forEach((e) => {
      e.style.display = getSelectedGroupIds().size > 0 ? 'block' : 'none'
    })
    visibleContentMenu.value = true
    return false
  }

  /** 圖層欄拖動排序後，畫布上的元件按同樣的兩個下標互換（不是插入到新位置，原有行為） */
  const handleLayerSort = (evt) => {
    evt.preventDefault()
    const arr = widgets.value
    arr[evt.oldIndex] = arr.splice(evt.newIndex, 1, arr[evt.oldIndex])[0]
  }

  /**
   * 刪除：右鍵的元件，以及多選中的元件。
   * 刪除後下標整體前移，右側面板若還是被刪元件的配置，再改值會按舊下標寫到相鄰元件上；
   * 所以同撤銷重做一樣清掉選中、右側面板回到大屏配置（畫布刪空時同樣回到大屏配置）
   */
  const deleteLayer = () => {
    widgets.value.splice(rightClickIndex, 1)
    selectedWidgets.value.forEach((sw) => {
      widgets.value = widgets.value.filter((w) => w.value.widgetId !== sw.value.widgetId)
    })
    pruneGroups()
    selection.resetSelectionAfterWidgetsReplaced()
  }

  /** 同組只剩一個元件（其餘被刪除）時，去掉它的 groupId */
  const pruneGroups = () => {
    const counts = new Map<string, number>()
    widgets.value.forEach((w) => {
      const groupId = w.value.groupId
      if (groupId) {
        counts.set(groupId, (counts.get(groupId) || 0) + 1)
      }
    })
    widgets.value.forEach((w) => {
      if (w.value.groupId && counts.get(w.value.groupId)! < 2) {
        delete w.value.groupId
      }
    })
  }

  /** 右鍵的元件和選中的元件所在的編組 */
  const getSelectedGroupIds = () => {
    const groupIds = new Set<string>()
    const rightClickGroupId = rightClickWidget && rightClickWidget.value.groupId
    if (rightClickGroupId) {
      groupIds.add(rightClickGroupId)
    }
    selectedWidgets.value.forEach((sw) => {
      if (sw.value.groupId) {
        groupIds.add(sw.value.groupId)
      }
    })
    return groupIds
  }

  /** 編組：選中的元件（至少兩個）記同一個新的 groupId；原來分屬其他編組的併入新組，不巢狀 */
  const groupLayer = () => {
    if (selectedWidgets.value.length <= 1) {
      message.error('請至少選擇兩個元件編組')
      return
    }
    const groupId = newWidgetId()
    selectedWidgets.value.forEach((sw) => {
      sw.value.groupId = groupId
    })
    pruneGroups() // 原編組裡沒被選中的元件只剩一個時，去掉它的 groupId
    message.success('已編組，點選組內任一元件可整組選中、拖動')
  }

  /** 解除編組：右鍵的元件和選中的元件所在編組全部解散，元件保持原位置、原層級 */
  const ungroupLayer = () => {
    const groupIds = getSelectedGroupIds()
    if (groupIds.size === 0) {
      message.warning('所選元件沒有編組')
      return
    }
    widgets.value.forEach((w) => {
      if (groupIds.has(w.value.groupId)) {
        delete w.value.groupId
      }
    })
    message.success('已解除編組')
  }

  /** 鎖定 */
  const lockLayer = () => {
    const obj = widgets.value[rightClickIndex]
    obj.value.position['disabled'] = true
  }

  /** 解除鎖定 */
  const unlockLayer = () => {
    const obj = widgets.value[rightClickIndex]
    obj.value.position['disabled'] = false
  }

  /** 複製元件用的新 widgetId */
  const newWidgetId = () => Number(Math.random().toString().substr(2)).toString(36)

  /** 複製：單選時複製右鍵的元件，多選時複製全部選中的元件；複製出的元件不加入原編組 */
  const copyLayer = () => {
    if (selectedWidgets.value.length === 1) {
      // 單選複製
      const obj = cloneDeep(widgets.value[rightClickIndex])
      obj.value.position.top += 40 // 複製的元素向右下角偏移一點
      obj.value.position.left += 40
      obj.value.widgetId = newWidgetId()
      delete obj.value.groupId
      widgets.value.splice(widgets.value.length, 0, obj)
      nextTick(() => {
        const index = widgets.value.length - 1
        ctx.layerClick(null, index) // 複製後定位到最新的元件；event 傳 null，按單選定位
        // 選中不經滑鼠按下，新元件的隱藏輸入框拿不到焦點，方向鍵不響應；這裡補上（鎖定的副本不處理）
        widgetRefs.value[index]?.focusKeyboard()
      })
      return
    }
    // 多選複製
    selection.handleMouseDown()
    const copied: any[] = []
    widgets.value.forEach((c) => {
      selectedWidgets.value.forEach((d) => {
        if (c.value.widgetId === d.value.widgetId) {
          copied.push(c)
        }
      })
    })
    selectedWidgets.value = []
    // 同一編組複製出兩個及以上時，副本編成新組（新的 groupId）；只複製出一個的不編組
    const groupCounts = new Map<string, number>()
    copied.forEach((c) => {
      const groupId = c.value.groupId
      if (groupId) {
        groupCounts.set(groupId, (groupCounts.get(groupId) || 0) + 1)
      }
    })
    const newGroupIds = new Map<string, string>()
    copied.forEach((sw) => {
      const newSw = cloneDeep(sw)
      newSw.value.position.left += 100
      newSw.value.widgetId = newWidgetId()
      const groupId = sw.value.groupId
      if (groupId && groupCounts.get(groupId)! >= 2) {
        if (!newGroupIds.has(groupId)) {
          newGroupIds.set(groupId, newWidgetId())
        }
        newSw.value.groupId = newGroupIds.get(groupId)
      } else {
        delete newSw.value.groupId
      }
      widgets.value.push(newSw)
      nextTick(() => {
        widgetRefs.value.forEach((select) => {
          if (select.value.widgetId === newSw.value.widgetId) {
            nextTick(() => {
              select.setActive(true)
              selectedWidgets.value.push(select)
            })
          }
        })
      })
    })
  }

  /** 層級調整後，重新選中右鍵的元件 */
  const focusRightClickWidget = () => {
    widgetIndex.value = widgets.value.indexOf(rightClickWidget)
    selection.widgetsClickFocus(widgetIndex.value)
  }

  /** 置頂 */
  const moveLayerToTop = () => {
    if (rightClickIndex + 1 < widgets.value.length) {
      const temp = widgets.value.splice(rightClickIndex, 1)[0]
      widgets.value.push(temp)
    }
    focusRightClickWidget()
  }

  /** 置底 */
  const moveLayerToBottom = () => {
    if (rightClickIndex != 0) {
      widgets.value.unshift(widgets.value.splice(rightClickIndex, 1)[0])
    }
    focusRightClickWidget()
  }

  /** 上移一層 */
  const moveLayerUp = () => {
    if (rightClickIndex != 0) {
      widgets.value[rightClickIndex] = widgets.value.splice(
        rightClickIndex - 1,
        1,
        widgets.value[rightClickIndex]
      )[0]
    } else {
      widgets.value.push(widgets.value.shift())
    }
    focusRightClickWidget()
  }

  /** 下移一層 */
  const moveLayerDown = () => {
    if (rightClickIndex != widgets.value.length - 1) {
      widgets.value[rightClickIndex] = widgets.value.splice(
        rightClickIndex + 1,
        1,
        widgets.value[rightClickIndex]
      )[0]
    } else {
      widgets.value.unshift(widgets.value.splice(rightClickIndex, 1)[0])
    }
    focusRightClickWidget()
  }

  /** 對齊：框選時以最上、最左的元件為準，Ctrl 多選時以第一個選中的元件為準 */
  const alignment = (align: LayerAlign) => {
    if (selectedWidgets.value.length <= 1) {
      message.error('請至少選擇兩個元件對齊')
      return
    }
    let topWidget = selectedWidgets.value[0] // 最上元件（左右對齊使用）
    let leftWidget = selectedWidgets.value[0] // 最左元件（上下對齊使用）
    let minTop = selectedWidgets.value[0].value.position.top
    let minLeft = selectedWidgets.value[0].value.position.left
    // 框選時以最上、最左的元件為準；Ctrl 多選時以第一個選中的元件為準；組合多選按框選邏輯
    if (boxSelectFlag.value) {
      for (let i = 0; i < selectedWidgets.value.length; i++) {
        const widget = selectedWidgets.value[i]
        if (minTop > widget.value.position.top) {
          minTop = widget.value.position.top
          topWidget = widget
        }
        if (minLeft > widget.value.position.left) {
          minLeft = widget.value.position.left
          leftWidget = widget
        }
      }
    }
    const topPosition = topWidget.value.position
    const leftPosition = leftWidget.value.position
    for (let i = 0; i < selectedWidgets.value.length; i++) {
      const widget = selectedWidgets.value[i]
      widgetRefs.value.forEach((w) => {
        if (w.value.widgetId === widget.value.widgetId) {
          w.setActive(false)
        }
      })
      widgets.value.forEach((w) => {
        if (w.value.widgetId !== widget.value.widgetId) {
          return
        }
        const position = w.value.position
        switch (align) {
          case 'left': //左對齊
            position.left = topPosition.left
            break
          case 'right': //右對齊
            position.left = topPosition.left + topPosition.width - position.width
            break
          case 'horizontal_center': //左右居中對齊
            position.left = topPosition.left + topPosition.width / 2 - position.width / 2
            break
          case 'top': //上對齊
            position.top = leftPosition.top
            break
          case 'bottom': //下對齊
            position.top = leftPosition.top + leftPosition.height - position.height
            break
          case 'vertical_center': //上下居中對齊
            position.top = leftPosition.top + leftPosition.height / 2 - position.height / 2
            break
        }
      })
    }
    selectedWidgets.value = []
    if (selection.rect.value) {
      document.getElementById('workbench')!.removeChild(selection.rect.value)
    }
    boxSelectFlag.value = false
  }

  return {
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
  }
}
