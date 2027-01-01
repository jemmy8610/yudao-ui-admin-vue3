/**
 * SQL 關鍵字補全，移植自 AJ 源 report-ui/src/views/resultset/components/util/sql-completion.js；
 * 另加資料集引數補全（源沒有）：輸入 $ 或 ${ 時提示當前表單的引數和登入使用者變數，插入後端支援的 ${引數名}。
 *
 * 這裡不直接 import 'monaco-editor'，而是由呼叫方把 monaco 名稱空間傳進來，只依賴下面幾個最小結構型別。接入 Monaco 編輯器時：
 *   const disposable = registerSqlCompletion(monaco)                      // 編輯器掛載時
 *   const unbind = bindSqlParamHints(model.uri.toString(), () => hints)  // 需要引數提示的編輯器
 *   unbind(); disposable.dispose()                                       // 編輯器解除安裝時
 */

const SQL_HINTS = [
  'SELECT',
  'INSERT',
  'DELETE',
  'UPDATE',
  'CREATE TABLE',
  'DROP TABLE',
  'ALTER TABLE',
  'CREATE VIEW',
  'DROP VIEW',
  'CREATE INDEX',
  'DROP INDEX',
  'CREATE PROCEDURE',
  'DROP PROCEDURE',
  'CREATE TRIGGER',
  'DROP TRIGGER',
  'CREATE SCHEMA',
  'DROP SCHEMA',
  'CREATE DOMAIN',
  'ALTER DOMAIN',
  'DROP DOMAIN',
  'GRANT',
  'DENY',
  'REVOKE',
  'COMMIT',
  'ROLLBACK',
  'SET TRANSACTION',
  'DECLARE',
  'EXPLAN',
  'OPEN',
  'FETCH',
  'CLOSE',
  'PREPARE',
  'EXECUTE',
  'DESCRIBE',
  'FROM',
  'ORDER BY'
]

/**
 * 引數提示的種類，對應後端 AjSqlTemplate 的規則：
 * value：普通引數，繫結為 ? 引數值，不改變語句結構；
 * fragment：型別為 sql 的引數，校驗指令碼返回的文字作為 SQL 片段拼入，只有指令碼許可權能配置；
 * login：登入使用者變數，取數時由服務端寫入，請求引數不能改寫
 */
export type SqlParamHintKind = 'value' | 'fragment' | 'login'

/** 引數提示 */
export interface SqlParamHint {
  name: string
  kind: SqlParamHintKind
  description?: string // 引數描述，顯示在補全項右側
  usage?: string // 寫法說明，顯示在補全項的詳情裡；為空時按 kind 給出預設說明
}

const PARAM_KIND_DETAIL: Record<SqlParamHintKind, string> = {
  value: '值引數',
  fragment: 'SQL 片段 · 需指令碼許可權',
  login: '登入使用者 · 服務端寫入'
}

const PARAM_KIND_USAGE: Record<SqlParamHintKind, string> = {
  value: "按值繫結（?），不改變語句結構。字串寫 '${名}'，數字、in 列表寫 ${名}",
  fragment:
    '引數型別為 sql 時，校驗指令碼返回的文字作為 SQL 片段拼入，只有指令碼許可權能配置；沒有校驗指令碼時仍按值繫結。寫在引號外：${名}',
  login:
    "取數時由服務端按當前登入使用者寫入；匿名分享時為 NULL，單獨寫 ${名}、'${名}'、in (${名}) 時比較不成立；與其他文字混寫在引號裡時為文字 null"
}

/** monaco 裡用到的最小結構 */
export interface SqlCompletionTextModel {
  uri?: { toString(): string }
  getValue(): string
  getValueInRange(range: {
    startLineNumber: number
    startColumn: number
    endLineNumber: number
    endColumn: number
  }): string
}

export interface SqlCompletionRange {
  startLineNumber: number
  startColumn: number
  endLineNumber: number
  endColumn: number
}

export interface SqlCompletionItem {
  label: string | { label: string; detail?: string; description?: string }
  kind: number
  documentation: string
  insertText: string
  detail?: string
  filterText?: string
  sortText?: string
  range?: SqlCompletionRange
}

export interface SqlCompletionProvider {
  triggerCharacters?: string[]
  provideCompletionItems(
    model: SqlCompletionTextModel,
    position: { lineNumber: number; column: number }
  ): { suggestions: SqlCompletionItem[] }
}

export interface MonacoLike {
  languages: {
    CompletionItemKind: {
      Keyword: number
      Text: number
      Variable: number
      Constant: number
      Snippet: number
    }
    registerCompletionItemProvider(
      languageId: string,
      provider: SqlCompletionProvider
    ): { dispose(): void }
  }
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** 引數提示的來源，按編輯器 model 的 uri 登記；補全時現取，參數列格的增刪改即時生效 */
const paramHintSources = new Map<string, () => SqlParamHint[]>()

/**
 * 給一個編輯器登記引數提示的來源
 *
 * @param modelUri 編輯器 model 的 uri
 * @param getHints 引數提示，補全時呼叫
 * @return 取消登記
 */
export const bindSqlParamHints = (modelUri: string, getHints: () => SqlParamHint[]) => {
  paramHintSources.set(modelUri, getHints)
  return () => {
    if (paramHintSources.get(modelUri) === getHints) {
      paramHintSources.delete(modelUri)
    }
  }
}

/** 引數名的字元：字母（含中文等各語言文字）、組合標記（如天城文的母音符號、分解寫法的重音）、數字、_ . -；後端 ${} 裡的引數名不限字元，這裡只用於補全識別 */
const PARAM_NAME = /^[\p{L}\p{M}\p{N}_.-]+$/u

/** 引數提示去重：同名時登入使用者變數優先（取數時服務端的值覆蓋同名引數），其餘保留第一個 */
const dedupeParamHints = (hints: SqlParamHint[]) => {
  const map = new Map<string, SqlParamHint>()
  for (const hint of hints) {
    const name = hint.name?.trim()
    if (!name || !PARAM_NAME.test(name)) {
      continue
    }
    const exists = map.get(name)
    if (!exists || (hint.kind === 'login' && exists.kind !== 'login')) {
      map.set(name, { ...hint, name })
    }
  }
  return Array.from(map.values())
}

/**
 * 構建引數補全項：插入 ${引數名}；range 為空時用 Monaco 預設的單詞範圍
 */
export const buildParamSuggestions = (
  kinds: MonacoLike['languages']['CompletionItemKind'],
  hints: SqlParamHint[],
  range?: SqlCompletionRange
): SqlCompletionItem[] => {
  const kindOf: Record<SqlParamHintKind, number> = {
    value: kinds.Variable,
    fragment: kinds.Snippet,
    login: kinds.Constant
  }
  // 排序：登入使用者變數在後，值引數、SQL 片段按表單順序
  return dedupeParamHints(hints).map((hint, index) => {
    const text = '${' + hint.name + '}'
    return {
      label: {
        label: text,
        detail: ' ' + PARAM_KIND_DETAIL[hint.kind],
        description: hint.description
      },
      kind: kindOf[hint.kind],
      detail: PARAM_KIND_DETAIL[hint.kind],
      documentation: hint.usage || PARAM_KIND_USAGE[hint.kind],
      insertText: text,
      filterText: text,
      sortText: (hint.kind === 'login' ? '1' : '0') + String(index).padStart(4, '0'),
      range
    }
  })
}

/** 游標前的引數輸入：$ 或 ${ 開頭、後面是引數名的字元（如 ${訂） */
const PARAM_PREFIX = /\$\{?[\p{L}\p{M}\p{N}_.-]*$/u

/** 建立補全提供器；getExtraHints 可返回額外的補全詞（如表名、欄位名） */
export const createSqlCompleter = (
  kinds: MonacoLike['languages']['CompletionItemKind'],
  getExtraHints: (model: SqlCompletionTextModel) => string[] = () => []
): SqlCompletionProvider => {
  const createSuggestions = (model: SqlCompletionTextModel, textUntilPosition: string) => {
    const text = model.getValue()
    const normalized = textUntilPosition.replace(/[*[\]@$()]/g, '').replace(/(\s+|\.)/g, ' ')
    const arr = normalized.split(/[\s;]/)
    const activeStr = arr[arr.length - 1]
    const len = activeStr.length
    const activeRegExp = escapeRegExp(activeStr)
    const match = text.match(new RegExp('([^\\w]|^)' + activeRegExp + '\\w*', 'gim'))
    const textHints = !match
      ? []
      : match.map((ele) => {
          const search = ele.search(new RegExp(activeRegExp, 'gim'))
          return ele.substring(search)
        })
    const mergeHints = Array.from(new Set([...SQL_HINTS, ...textHints, ...getExtraHints(model)]))
      .sort()
      .filter((ele) => {
        // 與源一致：唯一匹配項就是當前輸入本身，或單字元詞，不再提示
        if ((match && match.length === 1 && ele === activeStr) || ele.length === 1) {
          return false
        }
        return !!activeStr.match(new RegExp(escapeRegExp(ele.substring(0, len)), 'gim'))
      })
    return mergeHints.map((ele) => ({
      label: ele,
      kind: SQL_HINTS.includes(ele) ? kinds.Keyword : kinds.Text,
      documentation: ele,
      insertText: ele
    }))
  }
  return {
    triggerCharacters: ['$', '{'],
    provideCompletionItems(model, position) {
      const textUntilPosition = model.getValueInRange({
        startLineNumber: position.lineNumber,
        startColumn: 1,
        endLineNumber: position.lineNumber,
        endColumn: position.column
      })
      const getParamHints = model.uri ? paramHintSources.get(model.uri.toString()) : undefined
      const paramHints = getParamHints ? getParamHints() : []
      // 1. 正在輸入引數（$ 或 ${ 開頭）：只提示引數，替換已輸入的部分；自動補出的右括號一併替換
      const paramPrefix = PARAM_PREFIX.exec(textUntilPosition)
      if (paramPrefix) {
        const nextChar = model.getValueInRange({
          startLineNumber: position.lineNumber,
          startColumn: position.column,
          endLineNumber: position.lineNumber,
          endColumn: position.column + 1
        })
        const range = {
          startLineNumber: position.lineNumber,
          startColumn: position.column - paramPrefix[0].length,
          endLineNumber: position.lineNumber,
          endColumn: position.column + (nextChar === '}' ? 1 : 0)
        }
        return {
          suggestions: buildParamSuggestions(kinds, paramHints, range)
        }
      }
      // 2. 其他位置：同源的關鍵字、文字提示，加上引數
      return {
        suggestions: [
          ...createSuggestions(model, textUntilPosition),
          ...buildParamSuggestions(kinds, paramHints)
        ]
      }
    }
  }
}

// Monaco 的補全提供器是全域性註冊的，同一個頁面只註冊一次，按引用計數在最後一個編輯器解除安裝時 dispose
let registered: { dispose(): void } | null = null
let refCount = 0

/** 給 Monaco 的 sql 語言註冊補全；返回的 disposable 在編輯器解除安裝時呼叫 */
export const registerSqlCompletion = (monaco: MonacoLike): { dispose(): void } => {
  if (!registered) {
    registered = monaco.languages.registerCompletionItemProvider(
      'sql',
      createSqlCompleter(monaco.languages.CompletionItemKind)
    )
  }
  refCount++
  let disposed = false
  return {
    dispose() {
      if (disposed) {
        return
      }
      disposed = true
      refCount--
      if (refCount <= 0 && registered) {
        registered.dispose()
        registered = null
        refCount = 0
      }
    }
  }
}
