import type { RawAxiosRequestHeaders } from 'axios'
export {}
declare global {
  interface Fn<T = any> {
    (...arg: T[]): T
  }

  type Nullable<T> = T | null

  type ElRef<T extends HTMLElement = HTMLDivElement> = Nullable<T>

  type Recordable<T = any, K = string> = Record<K extends null | undefined ? string : K, T>

  type ComponentRef<T extends abstract new (...args: any) => any> = InstanceType<T>

  // 支援的語言由 src/config/locale.ts 語言登入檔推導
  type LocaleType = import('@/config/locale').LocaleCode

  declare type TimeoutHandle = ReturnType<typeof setTimeout>
  declare type IntervalHandle = ReturnType<typeof setInterval>

  const _hmt: any[]

  interface Window {
    _hmt?: any[]
    bpmnInstances?: any
  }

  type SummaryMethodProps<T extends Recordable = Recordable> = Parameters<
    import('element-plus').SummaryMethod<T>
  >[0]

  type AxiosHeaders =
    'application/json' | 'application/x-www-form-urlencoded' | 'multipart/form-data'

  type AxiosMethod = 'get' | 'post' | 'delete' | 'put' | 'GET' | 'POST' | 'DELETE' | 'PUT'

  type AxiosResponseType = 'arraybuffer' | 'blob' | 'document' | 'json' | 'text' | 'stream'

  interface AxiosConfig {
    params?: any
    data?: any
    url?: string
    method?: AxiosMethod
    headers?: RawAxiosRequestHeaders
    headersType?: string
    responseType?: AxiosResponseType
  }

  interface IResponse<T = any> {
    code: string
    data: T extends any ? T : T & any
  }

  interface PageParam {
    pageSize?: number
    pageNo?: number
  }

  interface Tree {
    id: number
    name: string
    children?: Tree[] | any[]
  }
  // 分頁資料公共返回
  interface PageResult<T> {
    list: T // 資料
    total: number // 總量
  }
}
