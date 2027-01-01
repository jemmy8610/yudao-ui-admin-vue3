/**
 * 桑基圖（widget-sankey）、矩形樹圖（widget-treemap）的資料整形，都是不依賴元件例項的純函式。
 * 靜態資料直接是這裡的行；動態資料由 chartData.ts 按欄位用途換成同名的行後再整形，兩邊規則一致。
 */
import { jsonValueToString } from '@/views/report/ajreport/utils'

/** 桑基圖的一行：源節點、目標節點、數值 */
export interface SankeyRow {
  source?: unknown
  target?: unknown
  value?: unknown
}

/** 桑基圖的一條邊 */
export interface SankeyLink {
  source: string
  target: string
  value: number
}

/** 矩形樹圖的一行：路徑（各級名稱用分隔符連線）、數值 */
export interface TreemapRow {
  path?: unknown
  value?: unknown
}

/** 矩形樹圖的一個節點 */
export interface TreemapNode {
  name: string
  value: number
  children?: TreemapNode[]
}

/** 名稱：轉成字串並去掉首尾空格；null、undefined 為空串（統計圖族 statChartData.ts 同口徑複用） */
export const toName = (value: unknown) =>
  value === null || value === undefined ? '' : jsonValueToString(value).trim()

/** 數值：只認數字和數字字串（含 0、"0"）；空串、布林、陣列、物件等為 NaN（statChartData.ts 同口徑複用） */
export const toNumber = (value: unknown) => {
  if (typeof value === 'number') {
    return value
  }
  if (typeof value === 'string' && value.trim()) {
    return Number(value)
  }
  return NaN
}

/**
 * 靜態資料（編輯框裡可能是 JSON 字串）或動態資料 → 行陣列。
 * 空串、無法解析的文字、解析後不是陣列（如 JSON 數字、物件）以及其他非陣列值都按沒有資料
 */
export const toRowArray = (value: unknown): unknown[] => {
  let rows = value
  if (typeof value === 'string') {
    try {
      rows = JSON.parse(value)
    } catch {
      return []
    }
  }
  return Array.isArray(rows) ? rows : []
}

/** 數值是否可用：有限且不為負 */
const isValidValue = (value: number) => Number.isFinite(value) && value >= 0

/**
 * 桑基圖的節點和邊
 *
 * 1. 源、目標為空，或數值不是不小於 0 的數字的行忽略；
 * 2. 重複邊：同一源、目標的多行數值相加，合成一條邊，位置按第一次出現；
 * 3. ECharts 桑基圖要求無環：自環、加入後會形成環的邊按出現順序跳過，放進 dropped；
 * 4. 節點按保留的邊裡第一次出現的順序。
 *
 * @param rows 靜態資料或按欄位用途轉換後的動態資料
 */
export function buildSankeyData(rows: SankeyRow[] | null | undefined) {
  const merged = new Map<string, SankeyLink>()
  for (const row of rows || []) {
    const source = toName(row?.source)
    const target = toName(row?.target)
    const value = toNumber(row?.value)
    if (!source || !target || !isValidValue(value)) {
      continue
    }
    const key = JSON.stringify([source, target])
    const link = merged.get(key)
    if (link) {
      link.value += value
    } else {
      merged.set(key, { source, target, value })
    }
  }

  const next = new Map<string, string[]>() // 已加入的邊：源 → 目標列表
  /** 已加入的邊裡，from 能否走到 to */
  const reachable = (from: string, to: string) => {
    const stack = [from]
    const visited = new Set<string>()
    while (stack.length) {
      const name = stack.pop()!
      if (name === to) {
        return true
      }
      if (visited.has(name)) {
        continue
      }
      visited.add(name)
      stack.push(...(next.get(name) || []))
    }
    return false
  }
  const links: SankeyLink[] = []
  const dropped: SankeyLink[] = []
  const nodeNames: string[] = []
  const nodeSet = new Set<string>()
  const addNode = (name: string) => {
    if (!nodeSet.has(name)) {
      nodeSet.add(name)
      nodeNames.push(name)
    }
  }
  for (const link of merged.values()) {
    if (link.source === link.target || reachable(link.target, link.source)) {
      dropped.push(link)
      continue
    }
    next.set(link.source, [...(next.get(link.source) || []), link.target])
    links.push(link)
    addNode(link.source)
    addNode(link.target)
  }
  return { nodes: nodeNames.map((name) => ({ name })), links, dropped }
}

export const TREEMAP_PATH_SEPARATOR = '/' // 矩形樹圖路徑的預設分隔符

/**
 * 矩形樹圖的層級資料
 *
 * 1. 路徑按分隔符拆成各級名稱，去掉首尾空格和空段（如「華東//上海」同「華東/上海」）；沒有有效段的行忽略；
 * 2. 數值不是不小於 0 的數字的行忽略；同一路徑的多行相加；
 * 3. 每個節點的數值 = 本路徑自身的數值 + 全部子節點之和（父路徑既有自身數值又有子路徑時都計入）；
 * 4. 同級按第一次出現的順序；顯示時的排序由元件的「排序」配置交給 ECharts。
 *
 * @param rows 靜態資料或按欄位用途轉換後的動態資料
 * @param separator 路徑分隔符
 */
export function buildTreemapData(
  rows: TreemapRow[] | null | undefined,
  separator = TREEMAP_PATH_SEPARATOR
): TreemapNode[] {
  interface Draft {
    name: string
    own: number
    children: Map<string, Draft>
  }
  const root: Draft = { name: '', own: 0, children: new Map() }
  for (const row of rows || []) {
    const names = toName(row?.path)
      .split(separator)
      .map((name) => name.trim())
      .filter((name) => name)
    const value = toNumber(row?.value)
    if (!names.length || !isValidValue(value)) {
      continue
    }
    let node = root
    for (const name of names) {
      let child = node.children.get(name)
      if (!child) {
        child = { name, own: 0, children: new Map() }
        node.children.set(name, child)
      }
      node = child
    }
    node.own += value
  }
  const toNode = (draft: Draft): TreemapNode => {
    const children = [...draft.children.values()].map(toNode)
    const value = children.reduce((sum, child) => sum + child.value, draft.own)
    return children.length ? { name: draft.name, value, children } : { name: draft.name, value }
  }
  return [...root.children.values()].map(toNode)
}
