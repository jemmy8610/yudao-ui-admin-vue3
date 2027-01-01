// command 呼叫時傳入目前選單項；不需要引數的處理函式同樣可用
export interface ContextMenuSchema {
  disabled?: boolean
  divided?: boolean
  icon?: string
  label: string
  command?: (item: ContextMenuSchema) => void
}

// 芋道原有的小寫名稱，保留為相容別名
export type contextMenuSchema = ContextMenuSchema
