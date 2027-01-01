<script lang="tsx">
import {
  ElButton,
  ElTable,
  ElTableColumn,
  ElPagination,
  ElImage,
  ElEmpty,
  ElCard
} from 'element-plus'
import type { ComponentSize, ElTooltipProps, TableInstance } from 'element-plus'
import { defineComponent, PropType, ref, computed, unref, watch, onMounted } from 'vue'
import type { CSSProperties, VNode } from 'vue'
import { DEFAULT_FILTER_COLUMN, getColumnKey, normalizeColumnFixed, setIndex } from './helper'
import type {
  ColumnPreference,
  TableProps,
  TableColumn,
  Pagination,
  TableSetProps,
  TableSlotDefault
} from './types'
import { set, get } from 'lodash-es'
import { getSlot } from '@/utils/tsxHelper'
import TableActions from './components/TableActions.vue'
import { Icon } from '@/components/Icon'
import { DictTag } from '@/components/DictTag'

export default defineComponent({
  name: 'Table',
  props: {
    pageSize: { type: Number, default: 10 },
    currentPage: { type: Number, default: 1 },
    // 是否多選（芋道原有能力，源列中已有 selection 列時不重複生成）
    selection: { type: Boolean, default: false },
    // 是否展開行（芋道原有能力，使用 expand 插槽；源列中已有 expand 列時不重複生成）
    expand: { type: Boolean, default: false },
    // 是否展示表格的工具列
    showAction: { type: Boolean, default: false },
    // 是否所有的超出隱藏，優先順序低於schema中的showOverflowTooltip,
    showOverflowTooltip: { type: Boolean, default: true },
    // 表頭
    columns: {
      type: Array as PropType<TableColumn[]>,
      default: () => []
    },
    // 列設定“還原”使用的預設列；未傳時使用源列定義
    defaultColumns: {
      type: Array as PropType<TableColumn[]>,
      default: undefined
    },
    // 是否展示分頁
    pagination: {
      type: Object as PropType<Pagination>,
      default: (): Pagination | undefined => undefined
    },
    // 僅對 type=selection 的列有效，型別為 Boolean，為 true 則會在資料更新之後保留之前選中的資料（需指定 row-key）
    reserveSelection: { type: Boolean, default: false },
    // 載入狀態
    loading: { type: Boolean, default: false },
    // 是否疊加索引
    reserveIndex: { type: Boolean, default: false },
    // 對齊方式（芋道預設 center）
    align: {
      type: String,
      default: 'center',
      validator: (v: string) => ['left', 'center', 'right'].includes(v)
    },
    // 表頭對齊方式（芋道預設 center）
    headerAlign: {
      type: String,
      default: 'center',
      validator: (v: string) => ['left', 'center', 'right'].includes(v)
    },
    data: {
      type: Array as PropType<Recordable[]>,
      default: () => []
    },
    // 圖片自動預覽欄位陣列
    imagePreview: {
      type: Array as PropType<string[]>,
      default: () => []
    },
    // 影片自動預覽欄位陣列
    videoPreview: {
      type: Array as PropType<string[]>,
      default: () => []
    },
    height: { type: [Number, String] },
    maxHeight: { type: [Number, String] },
    stripe: { type: Boolean, default: false },
    border: { type: Boolean, default: true },
    size: {
      type: String as PropType<ComponentSize>,
      validator: (v: ComponentSize) => ['default', 'small', 'large'].includes(v)
    },
    fit: { type: Boolean, default: true },
    showHeader: { type: Boolean, default: true },
    highlightCurrentRow: { type: Boolean, default: false },
    currentRowKey: { type: [Number, String] },
    // row-class-name, 型別為 (row: Recordable, rowIndex: number) => string | string
    rowClassName: {
      type: [Function, String] as PropType<(row: Recordable, rowIndex: number) => string | string>,
      default: ''
    },
    rowStyle: {
      type: [Function, Object] as PropType<
        (row: Recordable, rowIndex: number) => Recordable | CSSProperties
      >,
      default: undefined
    },
    cellClassName: {
      type: [Function, String] as PropType<
        (row: Recordable, column: any, rowIndex: number) => string | string
      >,
      default: ''
    },
    cellStyle: {
      type: [Function, Object] as PropType<
        (row: Recordable, column: any, rowIndex: number) => Recordable | CSSProperties
      >,
      default: undefined
    },
    headerRowClassName: {
      type: [Function, String] as PropType<(row: Recordable, rowIndex: number) => string | string>,
      default: ''
    },
    headerRowStyle: {
      type: [Function, Object] as PropType<
        (row: Recordable, rowIndex: number) => Recordable | CSSProperties
      >,
      default: undefined
    },
    headerCellClassName: {
      type: [Function, String] as PropType<
        (row: Recordable, column: any, rowIndex: number) => string | string
      >,
      default: ''
    },
    headerCellStyle: {
      type: [Function, Object] as PropType<
        (row: Recordable, column: any, rowIndex: number) => Recordable | CSSProperties
      >,
      default: undefined
    },
    // 與 ElTable 一致，支援字串和函式（函式返回 string / number）
    rowKey: {
      type: [String, Function] as PropType<string | ((row: Recordable) => string | number)>,
      default: 'id'
    },
    // 未傳時交給 ElementPlus 的國際化預設文案
    emptyText: { type: String },
    defaultExpandAll: { type: Boolean, default: false },
    expandRowKeys: {
      type: Array as PropType<string[]>,
      default: undefined
    },
    defaultSort: {
      type: Object as PropType<{ prop: string; order: string }>,
      default: () => ({})
    },
    tooltipEffect: {
      type: String as PropType<'dark' | 'light'>,
      default: 'dark'
    },
    tooltipOptions: {
      type: Object as PropType<
        Pick<
          ElTooltipProps,
          | 'effect'
          | 'enterable'
          | 'hideAfter'
          | 'offset'
          | 'placement'
          | 'popperClass'
          | 'popperOptions'
          | 'showAfter'
          | 'showArrow'
        >
      >,
      default: () => ({
        enterable: true,
        placement: 'top',
        showArrow: true,
        hideAfter: 200,
        popperOptions: { strategy: 'fixed' }
      })
    },
    showSummary: { type: Boolean, default: false },
    // 未傳時交給 ElementPlus 的國際化預設文案
    sumText: { type: String },
    summaryMethod: {
      type: Function as PropType<(param: { columns: any[]; data: any[] }) => any[]>,
      default: undefined
    },
    spanMethod: {
      type: Function as PropType<
        (param: { row: any; column: any; rowIndex: number; columnIndex: number }) => any[]
      >,
      default: undefined
    },
    selectOnIndeterminate: { type: Boolean, default: true },
    indent: { type: Number, default: 16 },
    lazy: { type: Boolean, default: false },
    load: {
      type: Function as PropType<(row: Recordable, treeNode: any, resolve: Function) => void>,
      default: undefined
    },
    treeProps: {
      type: Object as PropType<{ hasChildren?: string; children?: string; label?: string }>,
      default: () => ({ hasChildren: 'hasChildren', children: 'children', label: 'label' })
    },
    tableLayout: {
      type: String as PropType<'auto' | 'fixed'>,
      default: 'fixed'
    },
    scrollbarAlwaysOn: { type: Boolean, default: false },
    flexible: { type: Boolean, default: false },
    // 自定義內容
    customContent: { type: Boolean, default: false },
    cardBodyStyle: {
      type: Object as PropType<CSSProperties>,
      default: () => ({})
    },
    cardBodyClass: {
      type: String as PropType<string>,
      default: ''
    },
    cardWrapStyle: {
      type: Object as PropType<CSSProperties>,
      default: () => ({})
    },
    cardWrapClass: {
      type: String as PropType<string>,
      default: ''
    }
  },
  emits: ['update:pageSize', 'update:currentPage', 'register', 'refresh', 'selection-change'],
  setup(props, { attrs, emit, slots, expose }) {
    const elTableRef = ref<TableInstance>()

    // 註冊：第二個引數為實際的 ElTable 例項，與芋道 useTable 的 register 一致
    onMounted(() => {
      const tableRef = unref(elTableRef)
      emit('register', tableRef?.$parent, elTableRef.value)
    })

    const pageSizeRef = ref(props.pageSize)

    const currentPageRef = ref(props.currentPage)

    // useTable傳入的props
    const outsideProps = ref<TableProps>({})

    const mergeProps = ref<TableProps>({})

    const getProps = computed(() => {
      const propsObj = { ...props }
      Object.assign(propsObj, unref(mergeProps))
      return propsObj
    })

    const setProps = (props: TableProps = {}) => {
      mergeProps.value = Object.assign(unref(mergeProps), props)
      outsideProps.value = { ...props } as any
    }

    const setColumn = (columnProps: TableSetProps[], columnsChildren?: TableColumn[]) => {
      const { columns } = unref(getProps)
      for (const v of columnsChildren || columns) {
        for (const item of columnProps) {
          if (v.field === item.field) {
            set(v, item.path, item.value)
            // 偏好只屬於頂層列：遞迴子列時不同步，避免同 key 的子列誤改頂層列偏好
            if (!columnsChildren) syncColumnPreference(v, item)
          } else if (v.children?.length) {
            setColumn(columnProps, v.children)
          }
        }
      }
    }

    const addColumn = (column: TableColumn, index?: number) => {
      const { columns } = unref(getProps)
      if (index !== void 0) {
        columns.splice(index, 0, column)
      } else {
        columns.push(column)
      }
    }

    const delColumn = (field: string) => {
      const { columns } = unref(getProps)
      const index = columns.findIndex((item) => item.field === field)
      if (index > -1) {
        columns.splice(index, 1)
      }
    }

    const refresh = () => {
      emit('refresh')
    }

    const changSize = (size: ComponentSize) => {
      setProps({ size })
    }

    // 列設定中使用者確認的偏好（按順序），只疊加在渲染列上，不寫回源列
    const columnPreferences = ref<ColumnPreference[]>([])

    const confirmSetColumn = (preferences: ColumnPreference[]) => {
      columnPreferences.value = preferences
    }

    // setColumn 顯式修改 hidden / fixed 時，同步該列已有的偏好，避免被偏好值壓住；
    // 沒有偏好時不建立，其他屬性、其他列的偏好和排序都保持不變
    const syncColumnPreference = (column: TableColumn, item: TableSetProps) => {
      if (item.path !== 'hidden' && item.path !== 'fixed') return
      const key = getColumnKey(column)
      const preferences = unref(columnPreferences)
      if (!preferences.some((preference) => preference.key === key)) return
      columnPreferences.value = preferences.map((preference) => {
        if (preference.key !== key) return preference
        return item.path === 'hidden'
          ? { ...preference, hidden: !!item.value }
          : { ...preference, fixed: normalizeColumnFixed(item.value) }
      })
    }

    // 源列：setColumn / addColumn / delColumn 修改的就是這份列（既有可變 API）
    const sourceColumns = computed<TableColumn[]>(() => unref(getProps).columns || [])

    // 列設定“還原”的預設值：優先 defaultColumns，否則使用源列定義（不是疊加偏好後的渲染列）
    const restoreColumns = computed<TableColumn[]>(() => {
      const { defaultColumns } = unref(getProps)
      return defaultColumns?.length ? defaultColumns : unref(sourceColumns)
    })

    // selection / expand 等特殊列不參與列設定
    const isSettingColumn = (column: TableColumn) =>
      !(column.type && DEFAULT_FILTER_COLUMN.includes(column.type))

    // 渲染列 = 源列 + 使用者偏好：
    // 1. 未設定偏好時完全按源順序
    // 2. 有偏好的普通列按偏好順序排列，並套用 hidden / fixed（淺複製，不修改源列）
    // 3. 特殊列和尚未設定偏好的新列，按源列中的下標插回，例如 addColumn(column, 0) 仍在最前
    // 4. 已刪除列的偏好直接忽略
    const renderedColumns = computed<TableColumn[]>(() => {
      const columns = unref(sourceColumns)
      const preferences = unref(columnPreferences)
      if (!preferences.length) return columns
      const preferenceMap = new Map<string, { order: number; preference: ColumnPreference }>()
      preferences.forEach((preference, order) => {
        if (!preferenceMap.has(preference.key)) {
          preferenceMap.set(preference.key, { order, preference })
        }
      })
      const ordered: { order: number; column: TableColumn }[] = []
      const rest: { index: number; column: TableColumn }[] = []
      columns.forEach((column, index) => {
        const matched =
          column && isSettingColumn(column) ? preferenceMap.get(getColumnKey(column)) : undefined
        if (matched) {
          ordered.push({
            order: matched.order,
            column: {
              ...column,
              hidden: matched.preference.hidden,
              fixed: normalizeColumnFixed(matched.preference.fixed)
            }
          })
        } else {
          rest.push({ index, column })
        }
      })
      const result = ordered.sort((a, b) => a.order - b.order).map((item) => item.column)
      rest.forEach(({ index, column }) => {
        result.splice(Math.min(index, result.length), 0, column)
      })
      return result
    })

    // 多選：內部先更新 selections，再執行 setProps 配置的回撥，最後向範本監聽 emit 一次
    const selections = ref<Recordable[]>([])

    // 支援單個函式或函式陣列
    const callHandlers = (handler: unknown, ...args: unknown[]) => {
      const list = Array.isArray(handler) ? handler : [handler]
      list.forEach((fn) => {
        if (typeof fn === 'function') fn(...args)
      })
    }

    const selectionChange = (selection: Recordable[]) => {
      selections.value = selection
      const mergedProps = unref(getProps) as Recordable
      const camelHandler = mergedProps.onSelectionChange
      const kebabHandler = mergedProps['onSelection-change']
      callHandlers(camelHandler, selection)
      if (kebabHandler !== camelHandler) callHandlers(kebabHandler, selection)
      emit('selection-change', selection)
    }

    expose({
      setProps,
      setColumn,
      delColumn,
      addColumn,
      selections,
      elTableRef
    })

    const pagination = computed(() => {
      // 預設分頁外觀：無背景、含 40 條/頁，桌面總數在右側；
      // 視窗小於 992 時仍收窄頁碼數並保留總數在前的佈局，避免目前頁被擠出右浮動容器左側
      // 呼叫方傳入的 pagination 優先
      const isSmallScreen = document.body.clientWidth < 992
      return Object.assign(
        {
          small: false,
          background: false,
          pagerCount: isSmallScreen ? 5 : 7,
          layout: isSmallScreen
            ? 'total, sizes, prev, pager, next, jumper'
            : 'sizes, prev, pager, next, jumper, ->, total',
          pageSizes: [10, 20, 30, 40, 50, 100],
          disabled: false,
          hideOnSinglePage: false,
          total: 10
        },
        unref(getProps).pagination
      )
    })

    watch(
      () => unref(getProps).pageSize,
      (val: number) => {
        pageSizeRef.value = val
      }
    )

    watch(
      () => unref(getProps).currentPage,
      (val: number) => {
        currentPageRef.value = val
      }
    )

    watch(
      () => pageSizeRef.value,
      (val: number) => {
        emit('update:pageSize', val)
      }
    )

    watch(
      () => currentPageRef.value,
      (val: number) => {
        emit('update:currentPage', val)
      }
    )

    // 元件自用、不能透傳給 ElTable 的屬性
    const OMIT_BIND_KEYS = [
      'columns',
      'data',
      'align',
      'headerAlign',
      'selection',
      'expand',
      'showAction',
      'pagination',
      'pageSize',
      'currentPage',
      'reserveIndex',
      'reserveSelection',
      'loading',
      'imagePreview',
      'videoPreview',
      'defaultColumns',
      'customContent',
      'cardBodyStyle',
      'cardBodyClass',
      'cardWrapStyle',
      'cardWrapClass',
      // 由內部 selectionChange 統一呼叫，不能透傳給 ElTable，否則會被內部監聽覆蓋或重複觸發
      'onSelectionChange',
      'onSelection-change'
    ]

    // attrs 不是響應式物件，因此在 render 中呼叫；setProps 合併的屬性同樣生效
    const getBindValue = () => {
      const bindValue: Recordable = { ...attrs, ...unref(getProps) }
      OMIT_BIND_KEYS.forEach((key) => delete bindValue[key])
      return bindValue
    }

    // 欄位是否配置了圖片 / 影片預覽
    const isPreviewField = (field: string) => {
      const { imagePreview = [], videoPreview = [] } = unref(getProps)
      return imagePreview.includes(field) || videoPreview.includes(field)
    }

    // 普通列（含巢狀子列）的插槽。判斷插槽 / 函式是否存在，不用結果做 || 回退，formatter 返回 0、false、'' 也原樣顯示：
    // 內容：column.slots.default > 舊 slots[field] > formatter > dictType 字典標籤 > 圖片/影片預覽 > get(row, field)
    // dictType：交給現有 DictTag 渲染，0 / false / 陣列 / 逗號分隔字串均可；null / undefined / '' 不渲染標籤
    // 表頭：column.slots.header > 舊 slots[`${field}-header`]，都沒有時由 ElTableColumn 顯示 label
    const getColumnSlots = (v: TableColumn) => {
      const children = v.children
      const columnSlots: Recordable = {
        default: (...args: any[]) => {
          if (children && children.length) return renderTreeTableColumn(children)
          const data = args[0] as TableSlotDefault
          if (v.slots?.default) return v.slots.default(...args)
          if (v.field && slots[v.field]) return getSlot(slots, v.field, data)
          const value = get(data?.row, v.field)
          if (typeof v.formatter === 'function') {
            return v.formatter(data.row, data.column, value, data.$index)
          }
          if (v.dictType) {
            if (value === undefined || value === null || value === '') return null
            return <DictTag type={v.dictType} value={value} />
          }
          if (isPreviewField(v.field)) return renderPreview(value, v.field)
          return value
        }
      }
      const headerSlotName = `${v.field}-header`
      if (v.slots?.header) {
        const header = v.slots.header
        columnSlots.header = (...args: any[]) => header(...args)
      } else if (v.field && slots[headerSlotName]) {
        columnSlots.header = (...args: any[]) => getSlot(slots, headerSlotName, args[0])
      }
      return columnSlots
    }

    // 普通列：children / slots / dictType / dictClass 不作為 ElTableColumn 屬性透傳
    const renderNormalColumn = (v: TableColumn) => {
      const { align, headerAlign, showOverflowTooltip } = unref(getProps)
      const columnProps: Recordable = { ...v }
      delete columnProps.children
      delete columnProps.slots
      delete columnProps.dictType
      delete columnProps.dictClass
      return (
        <ElTableColumn
          key={getColumnKey(v)}
          showOverflowTooltip={showOverflowTooltip}
          align={align}
          headerAlign={headerAlign}
          {...columnProps}
          prop={v.field}
        >
          {getColumnSlots(v)}
        </ElTableColumn>
      )
    }

    const renderTreeTableColumn = (columnsChildren: TableColumn[]): (VNode | null)[] =>
      columnsChildren.map((v) => (!v || v.hidden ? null : renderNormalColumn(v)))

    // 影片播放器在點選預覽時才動態載入，不增加普通表格的初始負擔
    const openVideoViewer = async (url: string) => {
      const { createVideoViewer } = await import('@/components/VideoPlayer')
      createVideoViewer({ url })
    }

    const renderPreview = (url: string, field: string) => {
      const { imagePreview = [], videoPreview = [] } = unref(getProps)
      return (
        <div class="flex items-center">
          {imagePreview.includes(field) ? (
            <ElImage
              src={url}
              fit="cover"
              class="w-[100%]"
              lazy
              preview-src-list={[url]}
              preview-teleported
            />
          ) : videoPreview.includes(field) ? (
            <ElButton type="primary" onClick={() => openVideoViewer(url)}>
              {{
                icon: () => <Icon icon="ep:video-play" />,
                default: () => '預覽'
              }}
            </ElButton>
          ) : null}
        </div>
      )
    }

    // 多選列：布林 selection 屬性和源列中的 type=selection 共用
    const renderSelectionColumn = (v: TableColumn = { field: '', type: 'selection' }) => {
      const { reserveSelection, align, headerAlign } = unref(getProps)
      return (
        <ElTableColumn
          key={getColumnKey(v)}
          type="selection"
          reserveSelection={v.reserveSelection ?? reserveSelection}
          align={v.align || align}
          headerAlign={v.headerAlign || headerAlign}
          selectable={v.selectable}
          fixed={v.fixed}
          width={v.width ?? '50'}
        ></ElTableColumn>
      )
    }

    // 展開列：內容優先 column.slots.default，其次芋道原有的 expand 插槽
    const renderExpandColumn = (v: TableColumn = { field: '', type: 'expand' }) => {
      const { align, headerAlign } = unref(getProps)
      return (
        <ElTableColumn
          key={getColumnKey(v)}
          type="expand"
          align={v.align || align}
          headerAlign={v.headerAlign || headerAlign}
          fixed={v.fixed}
          width={v.width}
        >
          {{
            default: (data: TableSlotDefault) =>
              v.slots?.default ? v.slots.default(data) : getSlot(slots, 'expand', data)
          }}
        </ElTableColumn>
      )
    }

    // 序號列：index 為 0 也視為顯式配置
    const renderIndexColumn = (v: TableColumn) => {
      const { reserveIndex, pageSize, currentPage, align, headerAlign } = unref(getProps)
      return (
        <ElTableColumn
          key={getColumnKey(v)}
          type="index"
          index={
            v.index !== undefined && v.index !== null
              ? v.index
              : (index: number) => setIndex(reserveIndex, index, pageSize, currentPage)
          }
          align={v.align || align}
          headerAlign={v.headerAlign || headerAlign}
          label={v.label}
          fixed={v.fixed}
          width={v.width ?? '65px'}
        ></ElTableColumn>
      )
    }

    const renderTableColumn = (columnsChildren?: TableColumn[]) => {
      const { selection, expand } = unref(getProps)
      const columns = columnsChildren || unref(renderedColumns)

      // 布林 selection / expand 只在源列中沒有同型別列時生成，避免重複
      const prefix: VNode[] = []
      if (!columnsChildren) {
        if (expand && !columns.some((v) => v?.type === 'expand')) {
          prefix.push(renderExpandColumn())
        }
        if (selection && !columns.some((v) => v?.type === 'selection')) {
          prefix.push(renderSelectionColumn())
        }
      }

      const list = columns.map((v) => {
        if (!v || v.hidden) return null
        if (v.type === 'index') return renderIndexColumn(v)
        if (v.type === 'selection') return renderSelectionColumn(v)
        if (v.type === 'expand') return renderExpandColumn(v)
        return renderNormalColumn(v)
      })
      return [...prefix, ...list]
    }

    return () => {
      // 只按插槽是否存在決定是否建立，避免為了判斷而提前呼叫插槽
      const tableSlots: Recordable = {}
      if (slots.empty) {
        tableSlots['empty'] = (...args: any[]) => getSlot(slots, 'empty', args[0])
      }
      if (slots.append) {
        tableSlots['append'] = (...args: any[]) => getSlot(slots, 'append', args[0])
      }

      return (
        <div v-loading={unref(getProps).loading}>
          {unref(getProps).customContent ? (
            <div class="flex flex-wrap">
              {unref(getProps)?.data?.length ? (
                unref(getProps)?.data.map((item) => {
                  const cardSlots: Recordable = {
                    default: () => {
                      return getSlot(slots, 'content', item)
                    }
                  }
                  if (slots['content-header']) {
                    cardSlots['header'] = () => {
                      return getSlot(slots, 'content-header', item)
                    }
                  }
                  if (slots['content-footer']) {
                    cardSlots['footer'] = () => {
                      return getSlot(slots, 'content-footer', item)
                    }
                  }
                  return (
                    <ElCard
                      shadow="hover"
                      class={unref(getProps).cardWrapClass}
                      style={unref(getProps).cardWrapStyle}
                      bodyClass={unref(getProps).cardBodyClass}
                      bodyStyle={unref(getProps).cardBodyStyle}
                    >
                      {cardSlots}
                    </ElCard>
                  )
                })
              ) : (
                <div class="flex flex-1 justify-center">
                  <ElEmpty description="暫無資料" />
                </div>
              )}
            </div>
          ) : (
            <>
              {unref(getProps).showAction && !unref(getProps).customContent ? (
                <TableActions
                  columns={unref(renderedColumns)}
                  defaultColumns={unref(restoreColumns)}
                  onChangSize={changSize}
                  onRefresh={refresh}
                  onConfirm={confirmSetColumn}
                />
              ) : null}
              <ElTable
                ref={elTableRef}
                data={unref(getProps).data}
                {...getBindValue()}
                onSelection-change={selectionChange}
              >
                {{
                  default: () => renderTableColumn(),
                  ...tableSlots
                }}
              </ElTable>
            </>
          )}
          {unref(getProps).pagination ? (
            // update by 芋艿：保持和 Pagination 元件一致
            <ElPagination
              v-model:pageSize={pageSizeRef.value}
              v-model:currentPage={currentPageRef.value}
              class="float-right mb-15px mt-15px"
              {...unref(pagination)}
            ></ElPagination>
          ) : undefined}
        </div>
      )
    }
  }
})
</script>
<style lang="scss" scoped>
:deep(.el-button.is-text) {
  padding: 8px 4px;
  margin-left: 0;
}

:deep(.el-button.is-link) {
  padding: 8px 4px;
  margin-left: 0;
}
</style>
