import request from '@/config/axios'

// 檔案預簽名地址 Response VO
export interface FilePresignedUrlRespVO {
  // 檔案設定編號
  configId: number
  // 檔案上傳 URL
  uploadUrl: string
  // 檔案 URL
  url: string
  // 檔案路徑
  path: string
}

// 查詢檔案列表
export const getFilePage = (params: PageParam) => {
  return request.get({ url: '/infra/file/page', params })
}

// 刪除檔案
export const deleteFile = (id: number) => {
  return request.delete({ url: '/infra/file/delete?id=' + id })
}

// 批次刪除檔案
export const deleteFileList = (ids: number[]) => {
  return request.delete({ url: '/infra/file/delete-list', params: { ids: ids.join(',') } })
}

// 取得檔案預簽名地址
export const getFilePresignedUrl = (name: string, directory?: string) => {
  return request.get<FilePresignedUrlRespVO>({
    url: '/infra/file/presigned-url',
    params: { name, directory }
  })
}

// 建立檔案
export const createFile = (data: any) => {
  return request.post({ url: '/infra/file/create', data })
}

// 上傳檔案
export const updateFile = (data: any, onUploadProgress?: Function) => {
  return request.upload({ url: '/infra/file/upload', data, onUploadProgress })
}
