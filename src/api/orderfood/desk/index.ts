import request from '@/config/axios'

export interface DeskVO {
  id?: number
  storeName: string
  categoryId?: number
  categoryName?: string
  floorId?: number
  floorName?: string
  number: string
  name: string
  picUrl?: string
  remark?: string
  orderCount?: number
  consumeAmount?: number
  lastOrderTime?: Date | string | number | null
  status: number
  createTime?: Date | string | number
}

export interface DeskPageReqVO extends PageParam {
  storeName?: string
  categoryId?: number
  floorId?: number
  unassignedFloorOnly?: boolean
  number?: string
  status?: number
}

export interface DeskBatchCreateReqVO {
  storeName: string
  floorId?: number
  prefix: string
  startNumber: number | undefined
  endNumber: number | undefined
  remark?: string
  status: number
}

export interface DeskBatchAssignFloorReqVO {
  storeName: string
  floorId: number
  deskIds?: number[]
  assignAllUnassigned?: boolean
}

export interface DeskImportRespVO {
  createNumbers: string[]
  failureReasons: Record<string, string>
}

export const getDeskPage = async (params: DeskPageReqVO): Promise<PageResult<DeskVO[]>> => {
  return await request.get({ url: '/orderfood/desk/page', params })
}

export const getDesk = async (id: number): Promise<DeskVO> => {
  return await request.get({ url: '/orderfood/desk/get?id=' + id })
}

export const createDesk = async (data: DeskVO): Promise<number> => {
  return await request.post({ url: '/orderfood/desk/create', data })
}

export const batchCreateDesks = async (data: DeskBatchCreateReqVO): Promise<number> => {
  return await request.post({ url: '/orderfood/desk/batch-create', data })
}

export const updateDesk = async (data: DeskVO): Promise<boolean> => {
  return await request.put({ url: '/orderfood/desk/update', data })
}

export const batchAssignDeskFloor = async (data: DeskBatchAssignFloorReqVO): Promise<number> => {
  return await request.put({ url: '/orderfood/desk/batch-assign-floor', data })
}

export const deleteDesk = async (id: number): Promise<boolean> => {
  return await request.delete({ url: '/orderfood/desk/delete?id=' + id })
}

export const exportDeskExcel = async (params: DeskPageReqVO) => {
  return await request.download({ url: '/orderfood/desk/export-excel', params })
}

export const downloadDeskImportTemplate = async () => {
  return await request.download({ url: '/orderfood/desk/get-import-template' })
}

export const importDesks = async (file: File): Promise<DeskImportRespVO> => {
  const formData = new FormData()
  formData.append('file', file)
  return await request.upload({ url: '/orderfood/desk/import', data: formData })
}
