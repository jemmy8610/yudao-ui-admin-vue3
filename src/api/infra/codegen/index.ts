import request from '@/config/axios'

export type CodegenTableVO = {
  id: number
  tableId: number
  isParentMenuIdValid: boolean
  dataSourceConfigId: number
  scene: number
  tableName: string
  tableComment: string
  remark: string
  moduleName: string
  businessName: string
  className: string
  classComment: string
  author: string
  createTime: Date
  updateTime: Date
  templateType: number
  parentMenuId: number
}

export type CodegenTableSaveReqVO = CodegenTableVO & {
  frontType?: number | null
  genPath?: string
  genType?: string
  masterTableId?: number
  subJoinColumnId?: number
  subJoinMany?: boolean
  treeParentColumnId?: number
  treeNameColumnId?: number
}

export const createEmptyCodegenTableSaveReqVO = (): CodegenTableSaveReqVO => ({
  id: 0,
  tableId: 0,
  isParentMenuIdValid: false,
  dataSourceConfigId: 0,
  scene: 0,
  tableName: '',
  tableComment: '',
  remark: '',
  moduleName: '',
  businessName: '',
  className: '',
  classComment: '',
  author: '',
  createTime: new Date(),
  updateTime: new Date(),
  templateType: 0,
  parentMenuId: 0,
  frontType: null,
  genPath: '',
  genType: '',
  masterTableId: undefined,
  subJoinColumnId: undefined,
  subJoinMany: undefined,
  treeParentColumnId: undefined,
  treeNameColumnId: undefined
})

export type CodegenColumnVO = {
  id: number
  tableId: number
  columnName: string
  dataType: string
  columnComment: string
  nullable: number
  primaryKey: number
  ordinalPosition: number
  javaType: string
  javaField: string
  dictType: string
  example: string
  createOperation: number
  updateOperation: number
  listOperation: number
  listOperationCondition: string
  listOperationResult: number
  htmlType: string
}

export type DatabaseTableVO = {
  name: string
  comment: string
}

export type CodegenPreviewVO = {
  filePath: string
  code: string
}

export type CodegenUpdateReqVO = {
  table: CodegenTableSaveReqVO
  columns: CodegenColumnVO[]
}

// 查詢列表程式碼產生表定義
export const getCodegenTableList = (dataSourceConfigId: number) => {
  return request.get({ url: '/infra/codegen/table/list?dataSourceConfigId=' + dataSourceConfigId })
}

// 查詢列表程式碼產生表定義
export const getCodegenTablePage = (params: PageParam) => {
  return request.get({ url: '/infra/codegen/table/page', params })
}

// 查詢詳情程式碼產生表定義
export const getCodegenTable = (id: number) => {
  return request.get<CodegenUpdateReqVO>({ url: '/infra/codegen/detail?tableId=' + id })
}

// 修改程式碼產生表定義
export const updateCodegenTable = (data: CodegenUpdateReqVO) => {
  return request.put({ url: '/infra/codegen/update', data })
}

// 基於資料庫的表結構，同步資料庫的表和欄位定義
export const syncCodegenFromDB = (id: number) => {
  return request.put({ url: '/infra/codegen/sync-from-db?tableId=' + id })
}

// 預覽生成程式碼
export const previewCodegen = (id: number) => {
  return request.get({ url: '/infra/codegen/preview?tableId=' + id })
}

// 下載生成程式碼
export const downloadCodegen = (id: number) => {
  return request.download({ url: '/infra/codegen/download?tableId=' + id })
}

// 獲得表定義
export const getSchemaTableList = (params) => {
  return request.get({ url: '/infra/codegen/db/table/list', params })
}

// 基於資料庫的表結構，建立程式碼產生器的表定義
export const createCodegenList = (data) => {
  return request.post({ url: '/infra/codegen/create-list', data })
}

// 刪除程式碼產生表定義
export const deleteCodegenTable = (id: number) => {
  return request.delete({ url: '/infra/codegen/delete?tableId=' + id })
}

// 批次刪除程式碼產生表定義
export const deleteCodegenTableList = (ids: number[]) => {
  return request.delete({ url: '/infra/codegen/delete-list', params: { tableIds: ids.join(',') } })
}
