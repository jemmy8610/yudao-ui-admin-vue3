/**
 * 表格元件（widgetTable）的樹形行、樹圖（widgetTree）的節點：按「節點編號欄位」「父節點欄位」把平鋪的行排成先序展開的樹。
 * 規則沿用已評審的可行性樣例（table-tree-feasibility.md、front-run/tree/candidate.mjs）：
 * - 兩個欄位都配置了才開啟；鍵統一轉成去首尾空格的字串比較，6 與 '6' 是同一節點
 * - 父節點為 null、undefined、空串或 0 時為根（0 是芋道表的根約定，如 system_dept.parent_id）
 * - 根和兄弟保持資料集原順序，不另排序（需要排序由 SQL 控制）
 * - 缺父的行升為根；自指當根；從任何根都到不了的環，取環上按輸入順序的第一個節點斷開當根，
 *   掛在環下的節點（不在環上）隨子樹顯示、不升為根；都不丟行、不死迴圈
 * - 重複編號：首次出現的行擁有這個鍵，子節點只掛在它下面；後出現的按自己的父節點掛成葉子
 */
import { jsonValueToString } from '@/views/report/ajreport/utils'

/** 樹形配置：節點編號欄位、父節點欄位 */
export interface TableTreeConfig {
  idKey: string
  parentKey: string
}

/** 異常型別：缺編號、重複編號、缺父、環（含自指） */
export type TableTreeIssue = 'empty-id' | 'duplicate-id' | 'missing-parent' | 'cycle'

/** 先序展開後的一行 */
export interface TableTreeRow {
  row: any
  key: string
  depth: number
  rootIndex: number // 所屬根的序號（從 0 起），按根分頁用
  hasChildren: boolean
  issue?: TableTreeIssue
}

const ROOT_PARENT_VALUES = new Set(['', '0']) // 父節點為這些值時視為根

const toKey = (value: unknown) =>
  value === null || value === undefined ? '' : jsonValueToString(value).trim()

/** 按配置取樹形設定：兩個欄位都填了才開啟，否則為 undefined（舊大屏沒有這兩項，按平鋪顯示） */
export const getTableTreeConfig = (setup: Record<string, any>): TableTreeConfig | undefined => {
  const idKey = toKey(setup.treeIdKey)
  const parentKey = toKey(setup.treeParentKey)
  return idKey && parentKey ? { idKey, parentKey } : undefined
}

interface TreeNode {
  row: any
  key: string
  parent: string
  children: TreeNode[]
  issue?: TableTreeIssue
}

/**
 * 平鋪行 → 先序展開的樹形行，並彙總異常
 *
 * @param rows 資料集的行
 * @param config 樹形配置
 */
export const buildTreeRows = (
  rows: any[],
  config: TableTreeConfig
): { rows: TableTreeRow[]; issues: TableTreeIssue[] } => {
  const nodes: TreeNode[] = (rows || []).map((row) => ({
    row,
    key: toKey(row?.[config.idKey]),
    parent: toKey(row?.[config.parentKey]),
    children: []
  }))
  const owner = new Map<string, TreeNode>()
  const issues: TableTreeIssue[] = []
  const mark = (node: TreeNode, issue: TableTreeIssue) => {
    node.issue = issue
    issues.push(issue)
  }
  for (const node of nodes) {
    if (!node.key) {
      mark(node, 'empty-id')
    } else if (owner.has(node.key)) {
      mark(node, 'duplicate-id')
    } else {
      owner.set(node.key, node)
    }
  }
  const roots: TreeNode[] = []
  for (const node of nodes) {
    if (ROOT_PARENT_VALUES.has(node.parent)) {
      roots.push(node)
    } else if (node.parent === node.key) {
      mark(node, 'cycle')
      roots.push(node)
    } else if (!owner.has(node.parent)) {
      mark(node, 'missing-parent')
      roots.push(node)
    } else {
      owner.get(node.parent)!.children.push(node)
    }
  }
  const out: TableTreeRow[] = []
  const visited = new Set<TreeNode>()
  // 用棧代替遞迴：層級很深時不會爆棧
  const walk = (root: TreeNode, rootIndex: number) => {
    const stack: { node: TreeNode; depth: number }[] = [{ node: root, depth: 0 }]
    while (stack.length) {
      const { node, depth } = stack.pop()!
      if (visited.has(node)) {
        continue
      }
      visited.add(node)
      out.push({
        row: node.row,
        key: node.key,
        depth,
        rootIndex,
        // 只算會顯示在它下面的子節點：環斷開處指回根的那條邊不算（否則環尾節點有展開圖示、摺疊卻沒有內容）
        hasChildren: node.children.some((child) => !visited.has(child)),
        ...(node.issue ? { issue: node.issue } : {})
      })
      for (let i = node.children.length - 1; i >= 0; i--) {
        stack.push({ node: node.children[i], depth: depth + 1 })
      }
    }
  }
  let rootIndex = 0
  for (const root of roots) walk(root, rootIndex++)
  // 從任何根都到不了的節點：要麼在環上，要麼掛在環下（如 C→A、A→B、B→A 裡的 C）。
  // 沿父節點找到它上方的環，取環上按輸入順序的第一個節點斷開當根，環下的節點隨它的子樹顯示，不升為根
  const order = new Map<TreeNode, number>()
  nodes.forEach((node, i) => order.set(node, i))
  for (const node of nodes) {
    if (visited.has(node)) {
      continue
    }
    const breakAt = firstOnCycle(node, owner, order)
    mark(breakAt, 'cycle')
    walk(breakAt, rootIndex++)
  }
  return { rows: out, issues }
}

/**
 * 從任何根都到不了的節點 start 向上找環：沿父節點（編號的首次出現行）走到重複經過的節點即在環上，
 * 返回環上輸入順序最靠前的節點。到不了根的節點父節點一定存在（缺父、根已在前面處理），這裡不會走出資料
 */
const firstOnCycle = (
  start: TreeNode,
  owner: Map<string, TreeNode>,
  order: Map<TreeNode, number>
) => {
  const seen = new Set<TreeNode>()
  let node = start
  while (!seen.has(node)) {
    seen.add(node)
    const parent = owner.get(node.parent)
    if (!parent) {
      return start // 防禦：資料不符合上面的前提時同原來，從 start 斷開
    }
    node = parent
  }
  // node 在環上：繞環一圈取輸入順序最靠前的
  let first = node
  for (let cur = owner.get(node.parent)!; cur !== node; cur = owner.get(cur.parent)!) {
    if (order.get(cur)! < order.get(first)!) {
      first = cur
    }
  }
  return first
}

/** 按摺疊狀態過濾：摺疊節點的子孫不顯示，兄弟和後續根照常顯示 */
export const visibleTreeRows = (treeRows: TableTreeRow[], collapsedKeys: ReadonlySet<string>) => {
  const result: TableTreeRow[] = []
  let hideBelow = Infinity
  for (const item of treeRows) {
    if (item.depth > hideBelow) {
      continue
    }
    hideBelow = Infinity
    result.push(item)
    if (item.hasChildren && collapsedKeys.has(item.key)) {
      hideBelow = item.depth
    }
  }
  return result
}

/**
 * 先序展開的樹形行 → 巢狀節點（樹圖用）：每行掛到上一層最近出現的節點下，根和兄弟保持原順序
 *
 * @param treeRows buildTreeRows 的結果
 * @param toNode 一行轉成節點（不含 children）
 */
export const nestTreeRows = <T extends { children?: T[] }>(
  treeRows: TableTreeRow[],
  toNode: (item: TableTreeRow) => T
): T[] => {
  const roots: T[] = []
  const path: T[] = [] // 當前行的各級祖先，下標即層級
  for (const item of treeRows) {
    const node = toNode(item)
    path.length = item.depth
    if (item.depth === 0) {
      roots.push(node)
    } else {
      const parent = path[item.depth - 1]
      parent.children = parent.children || []
      parent.children.push(node)
    }
    path.push(node)
  }
  return roots
}

/** 按根分頁（靜態資料）：一個根連同整棵子樹在同一頁；total 為根的個數 */
export const pageTreeByRoots = (treeRows: TableTreeRow[], pageNo: number, pageSize: number) => {
  const total = treeRows.reduce((max, item) => Math.max(max, item.rootIndex + 1), 0)
  const from = (pageNo - 1) * pageSize
  return {
    total,
    rows: treeRows.filter((item) => item.rootIndex >= from && item.rootIndex < from + pageSize)
  }
}

/** 異常彙總文字，如「缺父 1 行、環 3 處、重複編號 1 個」；沒有異常時為空串 */
export const describeTreeIssues = (issues: TableTreeIssue[]) => {
  const count = (type: TableTreeIssue) => issues.filter((issue) => issue === type).length
  const parts: [number, string][] = [
    [count('missing-parent'), '缺父 {n} 行'],
    [count('cycle'), '環 {n} 處'],
    [count('duplicate-id'), '重複編號 {n} 個'],
    [count('empty-id'), '缺編號 {n} 行']
  ]
  return parts
    .filter(([n]) => n > 0)
    .map(([n, text]) => text.replace('{n}', String(n)))
    .join('、')
}
