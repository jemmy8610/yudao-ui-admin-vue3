import request from '@/config/axios'

export interface SseConfigVO {
  sseEnabled: boolean // SSE 是否開啟
  ssePath?: string // SSE 介面路徑字首
  sseHeartbeatInterval?: number // SSE 心跳間隔，單位：毫秒
  sseRetryInterval?: number // SSE 重連間隔，單位：毫秒
  websocketEnabled: boolean // WebSocket 是否開啟
}

export interface SseDemoSendReqVO {
  toUserId?: number // 接收人編號，為空時傳送給所有管理員
  text: string // 訊息內容
}

// 獲得 SSE 配置
export const getSseConfig = async () => {
  return await request.get<SseConfigVO>({ url: '/infra/sse/get-config' })
}

// 傳送 SSE 演示訊息，返回事件編號
export const sendSseDemo = async (data: SseDemoSendReqVO) => {
  return await request.post<string>({ url: '/infra/sse/send-demo', data })
}

// 關閉 SSE 連線。SSE 介面與 WebSocket 一樣不帶 /admin-api 字首，所以 baseURL 使用 VITE_BASE_URL
export const closeSseConnection = async (connectionId: string, ssePath = '/infra/sse') => {
  return await request.post<boolean>({
    baseURL: import.meta.env.VITE_BASE_URL,
    url: `${ssePath}/close`,
    params: { connectionId }
  })
}
