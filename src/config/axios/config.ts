const config: {
  base_url: string
  result_code: number | string
  default_headers: AxiosHeaders
  request_timeout: number
} = {
  /**
   * api請求基礎路徑
   */
  base_url: import.meta.env.VITE_BASE_URL + import.meta.env.VITE_API_URL,
  /**
   * 介面成功返回狀態碼
   */
  result_code: 200,

  /**
   * 介面請求超時時間
   */
  request_timeout: 30000,

  /**
   * 預設介面請求型別
   * 可選值：application/x-www-form-urlencoded multipart/form-data
   */
  default_headers: 'application/json'
}

export { config }
