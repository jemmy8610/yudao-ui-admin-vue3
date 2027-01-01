module.exports = {
  printWidth: 100, // 每行程式碼長度（預設80）
  tabWidth: 2, // 每個tab相當於多少個空格（預設2）ab進行縮排（預設false）
  useTabs: false, // 是否使用tab
  semi: false, // 宣告結尾使用分號(預設true)
  vueIndentScriptAndStyle: false,
  singleQuote: true, // 使用單引號（預設false）
  quoteProps: 'as-needed',
  bracketSpacing: true, // 物件字面量的大括號間使用空格（預設true）
  trailingComma: 'none', // 多行使用拖尾逗號（預設none）
  jsxSingleQuote: false,
  // 箭頭函式引數括號 預設avoid 可選 avoid| always
  // avoid 能省略括號的時候就省略 例如x => x
  // always 總是有括號
  arrowParens: 'always',
  insertPragma: false,
  requirePragma: false,
  proseWrap: 'never',
  htmlWhitespaceSensitivity: 'strict',
  endOfLine: 'auto',
  rangeStart: 0
}
