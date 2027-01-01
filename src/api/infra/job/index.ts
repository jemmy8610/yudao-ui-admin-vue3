import request from '@/config/axios'

export interface JobVO {
  id: number
  name: string
  status: number
  handlerName: string
  handlerParam: string
  cronExpression: string
  retryCount: number
  retryInterval: number
  monitorTimeout: number
  createTime: Date
}

// 任務列表
export const getJobPage = (params: PageParam) => {
  return request.get({ url: '/infra/job/page', params })
}

// 任務詳情
export const getJob = (id: number) => {
  return request.get({ url: '/infra/job/get?id=' + id })
}

// 新增任務
export const createJob = (data: JobVO) => {
  return request.post({ url: '/infra/job/create', data })
}

// 修改排程任務排程
export const updateJob = (data: JobVO) => {
  return request.put({ url: '/infra/job/update', data })
}

// 刪除排程任務排程
export const deleteJob = (id: number) => {
  return request.delete({ url: '/infra/job/delete?id=' + id })
}

// 批次刪除排程任務排程
export const deleteJobList = (ids: number[]) => {
  return request.delete({ url: '/infra/job/delete-list', params: { ids: ids.join(',') } })
}

// 匯出排程任務排程
export const exportJob = (params) => {
  return request.download({ url: '/infra/job/export-excel', params })
}

// 任務狀態修改
export const updateJobStatus = (id: number, status: number) => {
  const params = {
    id,
    status
  }
  return request.put({ url: '/infra/job/update-status', params })
}

// 排程任務立即執行一次
export const runJob = (id: number) => {
  return request.put({ url: '/infra/job/trigger?id=' + id })
}

// 獲得排程任務的下 n 次執行時間
export const getJobNextTimes = (id: number) => {
  return request.get({ url: '/infra/job/get_next_times?id=' + id })
}

// 同步排程任務到 Quartz
export const syncJob = () => {
  return request.post({ url: '/infra/job/sync' })
}
