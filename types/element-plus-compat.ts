/**
 * element-plus/es 型別入口相容：ElTableColumn 預設行型別為 any；ElTable 可直接繫結原始值陣列（目前僅用於型別解析）
 *
 * element-plus 2.14 的 ElTableColumn 為 <T extends DefaultRow = DefaultRow> 泛型元件，未顯式泛型的列
 * 插槽 row 為 DefaultRow，不能直接傳給業務 VO 引數。這裡由 typeof ElTableColumn<T> 派生出同一呼叫簽名，
 * Props / Slots 均來自 element-plus 自身，只把預設 T 改為 any；靜態成員（install 等）保留，
 * 其餘具名匯出與預設匯出原樣轉出。
 *
 * ElTable 的 data 受 T extends DefaultRow 約束，string[] 等原始值陣列無法直接繫結。這裡在 element-plus 原泛型簽名
 * （保持第一位，物件行推斷與顯式泛型不變）之後追加一個非泛型簽名：僅當 data 為 string / number 陣列時匹配，
 * 其餘屬性仍按 element-plus 定義驗證。
 *
 * 已驗證範圍：
 * - 未顯式泛型的列：插槽 row / column 與函式型列屬性的行引數放寬為 any
 * - <!-- @vue-generic {VO} --> 顯式泛型仍按 VO 驗證欄位與引數；元件屬性與普通 API 引數檢查不變
 * - 列上已指定 VO 引數的 formatter 時，T 仍可推斷；更復雜的泛型推斷情形不作保證
 * - ElTable 原始值簽名為新增，待驗證：物件表格屬性錯誤在兩個簽名都不匹配時報 TS2769（No overload matches）
 *
 * 維護注意：
 * - 由 tsconfig.json paths 精確對映 'element-plus/es'，auto-components.d.ts 經此宣告範本元件；
 *   顯式 import 'element-plus' 根入口與深路徑不經過本檔案，保持 element-plus 原型別
 * - 目前僅用於型別解析：Vite 未開啟 resolve.tsconfigPaths，執行時仍解析真實 element-plus/es；
 *   未來若啟用 tsconfigPaths，須重新驗證執行時匯入與打包影響
 * - 升級 element-plus 後需複核本檔案無型別錯誤，並確認顯式泛型與預設列行為不變
 */
import type { ElTable as EpElTable, ElTableColumn as EpElTableColumn } from 'element-plus'

export * from 'element-plus'
export { default } from 'element-plus'

/** 與 element-plus 內部 DefaultRow 相同的約束 */
type TableRow = Record<PropertyKey, any>

/** element-plus 原始列元件按行型別 T 例項化後的型別 */
type EpTableColumn<T extends TableRow> = typeof EpElTableColumn<T>

/** 原始列元件的靜態成員（install 等），不含呼叫簽名 */
type EpTableColumnStatics = Pick<typeof EpElTableColumn, keyof typeof EpElTableColumn>

/** 與原始列元件相同的泛型呼叫簽名，僅預設行型別為 any */
type TableColumnWithAnyDefaultRow = <T extends TableRow = any>(
  props: Parameters<EpTableColumn<T>>[0],
  ctx?: Parameters<EpTableColumn<T>>[1],
  exposed?: Parameters<EpTableColumn<T>>[2],
  setup?: Parameters<EpTableColumn<T>>[3]
) => ReturnType<EpTableColumn<T>>

export declare const ElTableColumn: TableColumnWithAnyDefaultRow & EpTableColumnStatics

/** 表格可直接繫結的原始值行型別（如 string[] 列表） */
type TablePrimitiveRow = string | number

/** element-plus 原始表格按物件行例項化後的型別 */
type EpTableWithObjectRow = typeof EpElTable<TableRow>

/** element-plus 原始表格屬性 */
type EpTableProps = Parameters<EpTableWithObjectRow>[0]

/** 去掉 data 的表格屬性：鍵重對映保留已知屬性，避免被 vue-tsc 屬性兜底的索引簽名吞掉 */
type TablePropsWithoutData = {
  [K in keyof EpTableProps as K extends 'data' ? never : K]: EpTableProps[K]
}

/** 原始值資料的追加呼叫簽名：僅 data 為 string / number 陣列時匹配 */
type TableWithPrimitiveData = (
  props: TablePropsWithoutData & { data: TablePrimitiveRow[] },
  ctx?: Parameters<EpTableWithObjectRow>[1],
  exposed?: Parameters<EpTableWithObjectRow>[2],
  setup?: Parameters<EpTableWithObjectRow>[3]
) => ReturnType<EpTableWithObjectRow>

export declare const ElTable: typeof EpElTable & TableWithPrimitiveData
