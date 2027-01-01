import download from '@/utils/download'
import { Table } from '@/components/Table'
import type { TableExpose } from '@/components/Table'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { TableInstance } from 'element-plus'
import {
  computed,
  getCurrentScope,
  nextTick,
  onScopeDispose,
  reactive,
  ref,
  unref,
  watch
} from 'vue'
import type { TableColumn, TableProps, TableSetPropsType } from '@/components/Table/src/types'
import { useI18n } from '@/hooks/web/useI18n'

interface ResponseType<T = any> {
  list: T[]
  total?: number
}

interface UseTableConfig<T = any> {
  getListApi: (option: any) => Promise<T>
  delListApi?: (option: any) => Promise<T>
  exportListApi?: (option: any) => Promise<T>
  // 返回資料格式配置
  response?: ResponseType
  // 預設傳遞的引數
  defaultParams?: Recordable
  props?: TableProps
}

interface TableObject<T = any> {
  pageSize: number
  currentPage: number
  total: number
  tableList: T[]
  params: any
  loading: boolean
  exportLoading: boolean
  currentRow: Nullable<T>
}

export const useTable = <T = any>(config?: UseTableConfig<T>) => {
  // 在函式內取得 i18n，支援先 import 本模組、再安裝 i18n / pinia
  const { t } = useI18n()

  const tableObject = reactive<TableObject<T>>({
    // 頁數
    pageSize: 10,
    // 目前頁
    currentPage: 1,
    // 總條數
    total: 10,
    // 表格資料
    tableList: [],
    // AxiosConfig 配置
    params: {
      ...(config?.defaultParams || {})
    },
    // 載入中
    loading: true,
    // 匯出載入中
    exportLoading: false,
    // 目前行的資料
    currentRow: null
  })

  // 列表請求代次：只有最新一次 getList 可寫入列表、總數及 loading，舊的慢請求不覆蓋新結果
  let listRequest = 0
  // 最近一次 getList 的 Promise：刪除後由頁碼 watch 發起的重新整理，供 delData 等待
  let listPromise: Promise<void> | undefined
  // 所在元件作用域是否已銷燬：銷燬後不再發起請求、不再寫入狀態
  let disposed = false
  // 所在元件作用域銷燬後作廢進行中的請求，晚到的響應不再回寫
  if (getCurrentScope()) {
    onScopeDispose(() => {
      disposed = true
      listRequest++
    })
  }

  const paramsObj = computed(() => {
    return {
      ...tableObject.params,
      pageSize: tableObject.pageSize,
      pageNo: tableObject.currentPage
    }
  })

  watch(
    () => tableObject.currentPage,
    () => {
      methods.getList()
    }
  )

  watch(
    () => tableObject.pageSize,
    () => {
      if (tableObject.currentPage === 1) {
        methods.getList()
      } else {
        // 目前頁不為1時，只重設為第1頁，由 currentPage 的 watch 負責請求，避免重複呼叫getList方法
        tableObject.currentPage = 1
      }
    }
  )

  // Table例項
  const tableRef = ref<typeof Table & TableExpose>()

  // ElTable例項
  const elTableRef = ref<TableInstance>()

  const register = (ref: typeof Table & TableExpose, elRef: TableInstance) => {
    tableRef.value = ref
    elTableRef.value = elRef
  }

  const getTable = async () => {
    await nextTick()
    const table = unref(tableRef)
    if (!table) {
      console.error('The table is not registered. Please use the register method to register')
    }
    return table
  }

  const delData = async (ids: string | number | string[] | number[]) => {
    // 去重後的刪除數量，重複 id 不重複刪除、不多算
    const uniqueIds: (string | number)[] =
      ids instanceof Array ? [...new Set<string | number>(ids)] : [ids]
    if (ids instanceof Array) {
      await Promise.all(
        uniqueIds.map(async (id: string | number) => {
          await (config?.delListApi && config?.delListApi(id))
        })
      )
    } else {
      await (config?.delListApi && config?.delListApi(ids))
    }
    // 刪除完成前元件已銷燬：不再提示成功、調整頁碼或重新整理
    if (disposed) return
    ElMessage.success(t('common.delSuccess'))

    // 刪除後目前頁超出總頁數時，收斂到刪除後的最後一頁
    const lastPage = Math.max(
      1,
      Math.ceil(Math.max(0, tableObject.total - uniqueIds.length) / tableObject.pageSize)
    )
    const targetPage = Math.min(tableObject.currentPage, lastPage)
    if (targetPage !== tableObject.currentPage) {
      // 頁碼變化由 currentPage 的 watch 發起重新整理，這裡只等待該次請求，避免重複請求
      tableObject.currentPage = targetPage
      await nextTick()
      await listPromise
    } else {
      await methods.getList()
    }
  }

  const methods = {
    getList: (): Promise<void> => {
      // 作用域銷燬後不再發起請求
      if (disposed) return Promise.resolve()
      const request = ++listRequest
      const run = async () => {
        tableObject.loading = true
        try {
          const res = await config?.getListApi(unref(paramsObj))
          // 已有更新的請求（或作用域已銷燬）時，丟棄本次結果
          if (res && request === listRequest) {
            tableObject.tableList = (res as unknown as ResponseType).list
            tableObject.total = (res as unknown as ResponseType).total ?? 0
          }
        } finally {
          // 舊請求結束（含失敗）不清除新請求的 loading
          if (request === listRequest) {
            tableObject.loading = false
          }
        }
      }
      listPromise = run()
      return listPromise
    },
    setProps: async (props: TableProps = {}) => {
      const table = await getTable()
      table?.setProps(props)
    },
    setColumn: async (columnProps: TableSetPropsType[]) => {
      const table = await getTable()
      table?.setColumn(columnProps)
    },
    // 新版 Table 暴露的列增刪方法：直接修改 Table 的源 columns 陣列
    addColumn: async (column: TableColumn, index?: number) => {
      const table = await getTable()
      table?.addColumn(column, index)
    },
    delColumn: async (field: string) => {
      const table = await getTable()
      table?.delColumn(field)
    },
    getSelections: async () => {
      const table = await getTable()
      return (table?.selections || []) as T[]
    },
    // 取得 ElTable 例項；未註冊時返回 undefined
    getElTableExpose: async () => {
      await getTable()
      return unref(elTableRef)
    },
    // 按目前頁碼與查詢引數重新取得資料
    refresh: (): Promise<void> => {
      return methods.getList()
    },
    // 與Search元件結合
    setSearchParams: (data: Recordable) => {
      tableObject.params = Object.assign(tableObject.params, {
        pageSize: tableObject.pageSize,
        pageNo: 1,
        ...data
      })
      // 頁碼不等於1時更新頁碼重新取得資料，頁碼等於1時重新取得資料
      if (tableObject.currentPage !== 1) {
        tableObject.currentPage = 1
      } else {
        methods.getList()
      }
    },
    // 刪除資料
    delList: async (
      ids: string | number | string[] | number[],
      multiple: boolean,
      message = true
    ) => {
      const tableRef = await getTable()
      if (multiple) {
        if (!tableRef?.selections.length) {
          ElMessage.warning(t('common.delNoData'))
          return
        }
      }
      if (message) {
        ElMessageBox.confirm(t('common.delMessage'), t('common.confirmTitle'), {
          confirmButtonText: t('common.ok'),
          cancelButtonText: t('common.cancel'),
          type: 'warning'
        }).then(async () => {
          await delData(ids)
        })
      } else {
        await delData(ids)
      }
    },
    // 匯出列表
    exportList: async (fileName: string) => {
      tableObject.exportLoading = true
      ElMessageBox.confirm(t('common.exportMessage'), t('common.confirmTitle'), {
        confirmButtonText: t('common.ok'),
        cancelButtonText: t('common.cancel'),
        type: 'warning'
      })
        .then(async () => {
          const res = await config?.exportListApi?.(unref(paramsObj) as unknown as T)
          if (res) {
            download.excel(res as unknown as Blob, fileName)
          }
        })
        .finally(() => {
          tableObject.exportLoading = false
        })
    }
  }

  config?.props && methods.setProps(config.props)

  return {
    register,
    elTableRef,
    tableObject,
    methods,
    // add by 芋艿：返回 tableMethods 屬性，和 tableObject 更統一
    tableMethods: methods
  }
}
