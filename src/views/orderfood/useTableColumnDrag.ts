import { nextTick, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import { useDraggable, type UseDraggableReturn } from 'vue-draggable-plus'

export interface TableColumnOption {
  key: string
  label: string
  prop?: string
  align?: 'left' | 'center' | 'right'
  width?: number | string
  minWidth?: number | string
  sortable?: boolean | 'custom'
  showOverflowTooltip?: boolean
}

export interface UseTableColumnDragOptions<T extends TableColumnOption> {
  tableWrapRef: Ref<HTMLElement | null | undefined>
  defaultColumns: T[]
  storageKey: string
  onAfterReinit?: () => void
}

const restoreColumns = <T extends TableColumnOption>(
  defaultColumns: T[],
  storageKey: string
): T[] => {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return [...defaultColumns]
    const savedKeys = JSON.parse(raw)
    if (!Array.isArray(savedKeys)) return [...defaultColumns]
    const colMap = new Map(defaultColumns.map((col) => [col.key, col]))
    const ordered: T[] = []
    const used = new Set<string>()
    for (const key of savedKeys) {
      if (typeof key === 'string' && colMap.has(key) && !used.has(key)) {
        ordered.push(colMap.get(key)!)
        used.add(key)
      }
    }
    for (const col of defaultColumns) {
      if (!used.has(col.key)) {
        ordered.push(col)
      }
    }
    return ordered
  } catch {
    return [...defaultColumns]
  }
}

const persistColumnOrder = (storageKey: string, keys: string[]) => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(keys))
  } catch {
    // 忽略瀏覽器儲存空間限制
  }
}

/**
 * Element Plus 表格表頭拖曳調整欄位順序
 * 拖曳完成後更新 columns、寫入 localStorage、遞增 tableKey 並於 nextTick 重新繫結
 */
export function useTableColumnDrag<T extends TableColumnOption>(
  options: UseTableColumnDragOptions<T>
) {
  const { tableWrapRef, defaultColumns, storageKey, onAfterReinit } = options
  const columns = ref<T[]>(restoreColumns(defaultColumns, storageKey)) as Ref<T[]>
  const tableKey = ref(0)
  let dragController: UseDraggableReturn | null = null

  const destroyColumnDrag = () => {
    dragController?.destroy()
    dragController = null
  }

  const initColumnDrag = () => {
    destroyColumnDrag()
    const headerRow = tableWrapRef.value?.querySelector<HTMLElement>(
      '.el-table__header-wrapper thead tr'
    )
    if (!headerRow) return

    const headerRowRef = ref<HTMLElement | null>(headerRow)
    dragController = useDraggable(headerRowRef, {
      immediate: false,
      animation: 150,
      draggable: 'th.col-draggable',
      ghostClass: 'col-drag-ghost',
      chosenClass: 'col-drag-chosen',
      onMove: (evt) => {
        return evt.related?.classList.contains('col-draggable') ?? false
      },
      onEnd: async (evt) => {
        const oldIndex = evt.oldDraggableIndex ?? evt.oldIndex
        const newIndex = evt.newDraggableIndex ?? evt.newIndex
        if (
          oldIndex === undefined ||
          newIndex === undefined ||
          oldIndex === newIndex ||
          oldIndex < 0 ||
          newIndex < 0 ||
          oldIndex >= columns.value.length ||
          newIndex >= columns.value.length
        ) {
          return
        }
        const next = [...columns.value]
        const [moved] = next.splice(oldIndex, 1)
        if (!moved) return
        next.splice(newIndex, 0, moved)
        columns.value = next
        persistColumnOrder(
          storageKey,
          next.map((col) => col.key)
        )
        tableKey.value += 1
        await nextTick()
        initColumnDrag()
        onAfterReinit?.()
      }
    })
    dragController.start()
  }

  onMounted(async () => {
    await nextTick()
    initColumnDrag()
  })

  onBeforeUnmount(() => {
    destroyColumnDrag()
  })

  return {
    columns,
    tableKey,
    initColumnDrag,
    destroyColumnDrag
  }
}

export interface UseTableRowDragOptions<T> {
  tableWrapRef: Ref<HTMLElement | null | undefined>
  list: Ref<T[]>
  onReorder: (newList: T[]) => void | Promise<void>
  handle?: string
}

/**
 * Element Plus 表格資料列拖曳排序
 * 繫結於 .el-table__body-wrapper tbody，透過指定拖曳手把調整列順序
 */
export function useTableRowDrag<T>(options: UseTableRowDragOptions<T>) {
  const { tableWrapRef, list, onReorder, handle = '.row-drag-handle' } = options
  let dragController: UseDraggableReturn | null = null

  const destroyRowDrag = () => {
    dragController?.destroy()
    dragController = null
  }

  const initRowDrag = () => {
    destroyRowDrag()
    const tbody = tableWrapRef.value?.querySelector<HTMLElement>('.el-table__body-wrapper tbody')
    if (!tbody) return

    const tbodyRef = ref<HTMLElement | null>(tbody)
    dragController = useDraggable(tbodyRef, list, {
      immediate: false,
      animation: 150,
      handle,
      ghostClass: 'row-drag-ghost',
      chosenClass: 'row-drag-chosen',
      onUpdate: async () => {
        await nextTick()
        await onReorder([...list.value])
      }
    })
    dragController.start()
  }

  onMounted(async () => {
    await nextTick()
    initRowDrag()
  })

  onBeforeUnmount(() => {
    destroyRowDrag()
  })

  return {
    initRowDrag,
    destroyRowDrag
  }
}
