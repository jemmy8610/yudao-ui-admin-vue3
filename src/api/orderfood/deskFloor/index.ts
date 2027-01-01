import request from '@/config/axios'

export interface DeskFloorVO {
  id?: number
  storeName: string
  name: string
  sortOrder: number
  status: number
  deskCount?: number
  createTime?: Date | string | number
}

export interface DeskFloorSummaryVO {
  hasActiveFloors: boolean
  floors: DeskFloorVO[]
  unassignedDeskCount: number
}

export const getDeskFloorList = async (params?: {
  storeName?: string
  status?: number
}): Promise<DeskFloorVO[]> => {
  return await request.get({ url: '/orderfood/desk-floor/list', params })
}

export const getDeskFloorSummary = async (storeName?: string): Promise<DeskFloorSummaryVO> => {
  return await request.get({
    url: '/orderfood/desk-floor/summary',
    params: storeName ? { storeName } : undefined
  })
}

export const createDeskFloor = async (data: DeskFloorVO): Promise<number> => {
  return await request.post({ url: '/orderfood/desk-floor/create', data })
}

export const updateDeskFloor = async (data: DeskFloorVO): Promise<boolean> => {
  return await request.put({ url: '/orderfood/desk-floor/update', data })
}

export const deleteDeskFloor = async (id: number): Promise<boolean> => {
  return await request.delete({ url: '/orderfood/desk-floor/delete?id=' + id })
}
