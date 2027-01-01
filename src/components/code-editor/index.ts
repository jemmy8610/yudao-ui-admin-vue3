/**
 * 編輯器模式（CodeMirror 5 的 mode / MIME）：其中 JAVA、SQL、TS、XML 供程式碼生成預覽按檔案型別著色。
 * 未載入的模式按純文字顯示
 */
export enum MODE {
  HTML = 'htmlmixed',
  JAVA = 'text/x-java',
  JS = 'javascript',
  JSON = 'application/json',
  SQL = 'text/x-sql',
  TS = 'text/typescript',
  XML = 'application/xml'
}

/** CodeEditor 的屬性 */
export interface CodeEditorProps {
  mode?: string
  value?: string // 編輯的文字；JSON 模式也是文字，呼叫方校驗透過後再解析成物件、陣列
  readonly?: boolean
  bordered?: boolean
  autoFormat?: boolean // JSON 模式下格式化外部傳入的值；只調整空白，會改變內容（如大整數）時保留原文
}

/** JSON 模式的校驗結果 */
export interface CodeEditorValidation {
  valid: boolean
  message?: string // JSON.parse 的實際錯誤資訊
}
