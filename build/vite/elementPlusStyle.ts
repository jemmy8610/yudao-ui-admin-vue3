import type { Plugin } from 'vite'

// Element Plus 全量樣式：
// 僅 VITE_USE_ALL_ELEMENT_PLUS_STYLE=true 時，virtual:element-plus-style 引入 element-plus/dist/index.css，
// 並由 createVitePlugins 關閉元件/API 自動匯入的按需樣式及 unplugin-element-plus；其它取值輸出空模組，保持原有按需樣式。
// src/main.ts 首行靜態引入該模組，使全量樣式早於專案樣式插入，專案對 Element Plus 的覆蓋樣式照常生效

const VIRTUAL_ID = 'virtual:element-plus-style'
const RESOLVED_VIRTUAL_ID = '\0' + VIRTUAL_ID

/** 是否啟用 Element Plus 全量樣式，僅取值嚴格為 'true' 時啟用 */
export const isAllElementPlusStyle = (env: Record<string, string> = {}) =>
  env.VITE_USE_ALL_ELEMENT_PLUS_STYLE === 'true'

export const createElementPlusStylePlugin = (env: Record<string, string> = {}): Plugin => {
  const enabled = isAllElementPlusStyle(env)
  return {
    name: 'yudao:element-plus-style',
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_VIRTUAL_ID : undefined
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_ID) return
      return enabled ? "import 'element-plus/dist/index.css'\n" : 'export {}\n'
    }
  }
}
