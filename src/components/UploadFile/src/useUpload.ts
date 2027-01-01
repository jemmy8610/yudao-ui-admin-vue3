import * as FileApi from '@/api/infra/file'
import {
  UploadRawFile,
  UploadRequestOptions,
  UploadProgressEvent
} from 'element-plus/es/components/upload/src/upload'
import axios, { AxiosProgressEvent } from 'axios'

/**
 * 獲得上傳 URL
 */
export const getUploadUrl = (): string => {
  return import.meta.env.VITE_BASE_URL + import.meta.env.VITE_API_URL + '/infra/file/upload'
}

/**
 * @param directory 上傳目錄
 * @param waitForFileRecord 前端直連上傳時，等檔案資訊登記到後端（/infra/file/create）成功後才返回，登記失敗按上傳失敗處理；
 *                          上傳後馬上查檔案列表的呼叫方需要開啟。預設不等待，後端上傳模式不受影響
 */
export const useUpload = (
  directory?: string,
  { waitForFileRecord = false }: { waitForFileRecord?: boolean } = {}
) => {
  // 後端上傳地址
  const uploadUrl = getUploadUrl()
  // 是否使用前端直連上傳
  const isClientUpload = UPLOAD_TYPE.CLIENT === import.meta.env.VITE_UPLOAD_TYPE
  // 重寫ElUpload上傳方法
  const httpRequest = async (options: UploadRequestOptions) => {
    // 檔案上傳進度監聽
    const uploadProgressHandler = (evt: AxiosProgressEvent) => {
      const upEvt: UploadProgressEvent = Object.assign(evt.event)
      upEvt.percent = evt.progress ? evt.progress * 100 : 0
      options.onProgress?.(upEvt) // 觸發 el-upload 的 on-progress
    }

    // 模式一：前端上傳
    if (isClientUpload) {
      // 1.1 生成檔名稱
      const fileName = options.file.name || options.filename
      // 1.2 取得檔案預簽名地址
      const presignedInfo = await FileApi.getFilePresignedUrl(fileName, directory)
      // 1.3 上傳檔案（不能使用 ElUpload 的 ajaxUpload 方法的原因：其使用的是 FormData 上傳，Minio 不支援）
      return axios
        .put(presignedInfo.uploadUrl, options.file, {
          headers: {
            'Content-Type': options.file.type || 'application/octet-stream'
          },
          onUploadProgress: uploadProgressHandler
        })
        .then(async () => {
          // 1.4. 記錄檔案資訊到後端（預設非同步；waitForFileRecord 時等登記完成）
          const record = createFile(presignedInfo, options.file, fileName)
          if (waitForFileRecord) {
            await record
          }
          // 通知成功，資料格式保持與後端上傳的返回結果一致
          return { data: presignedInfo.url }
        })
    } else {
      // 模式二：後端上傳
      // 重寫 el-upload httpRequest 檔案上傳成功會走成功的鉤子，失敗走失敗的鉤子
      return new Promise((resolve, reject) => {
        FileApi.updateFile({ file: options.file, directory }, uploadProgressHandler)
          .then((res) => {
            if (res.code === 0) {
              resolve(res)
            } else {
              reject(res)
            }
          })
          .catch((res) => {
            reject(res)
          })
      })
    }
  }

  return {
    uploadUrl,
    httpRequest
  }
}

/**
 * 建立檔案資訊
 * @param vo 檔案預簽名資訊
 * @param file 檔案
 * @param fileName
 */
function createFile(vo: FileApi.FilePresignedUrlRespVO, file: UploadRawFile, fileName: string) {
  const fileVo = {
    configId: vo.configId,
    url: vo.url,
    path: vo.path,
    name: fileName,
    type: file.type || 'application/octet-stream',
    size: file.size
  }
  return FileApi.createFile(fileVo)
}

/**
 * 上傳型別
 */
enum UPLOAD_TYPE {
  // 客戶端直接上傳（只支援S3服務）
  CLIENT = 'client',
  // 客戶端傳送到後端上傳
  SERVER = 'server'
}
