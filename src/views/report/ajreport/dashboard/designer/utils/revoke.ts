/**
  撤銷重做功能
 * @Author: eyas66
 * @Mail: 33955341@qq.com
 * @Date: 2021-12-13 10:09:23
 * @Last Modified by:   eyas66
 * @Last Modified time: 2021-12-13 10:09:23
 *
 * 每條記錄除快照外帶一句可讀的說明（如「新增 柱狀圖」「移動 文字框」），由與上一條記錄的差異得出，
 * 供設計器的「操作歷史」面板列出並跳轉（見 list、goTo）；撤銷、重做、合併的規則不變
 */

/** 快照裡一個元件的摘要：只用於比較兩條記錄的差異、生成說明 */
interface WidgetSummary {
  id: string
  name: string
  position: string
  size: string
  locked: boolean
  setup: string
  data: string
  groupId: string
}

/** 一條歷史記錄 */
interface HistoryEntry {
  snapshot: string
  label: string // 可讀說明
  time: number // 記錄時間（毫秒）
  summary: WidgetSummary[]
}

/** 歷史面板的一行 */
export interface HistoryItem {
  index: number // 在全部記錄裡的位置，傳給 goTo
  label: string
  time: number
  state: 'past' | 'current' | 'future' // past 已做（可撤銷到）、current 當前、future 已撤銷（可重做到）
}

/** 元件的顯示名稱：圖層名稱，沒有時用元件型別 */
const widgetName = (widget: any) =>
  String(widget?.value?.setup?.layerName || widget?.type || '元件').trim() || '元件'

/** 記錄 → 各元件的摘要 */
const summarize = (record: unknown): WidgetSummary[] =>
  (Array.isArray(record) ? record : []).map((widget: any, index) => {
    const value = widget?.value || {}
    const position = value.position || {}
    return {
      id: String(value.widgetId || `#${index}`),
      name: widgetName(widget),
      position: `${position.left},${position.top}`,
      size: `${position.width},${position.height}`,
      locked: !!position.disabled,
      setup: JSON.stringify(value.setup ?? null),
      data: JSON.stringify(value.data ?? null),
      groupId: String(value.groupId || '')
    }
  })

/** 多個元件時只說個數 */
const describe = (verb: string, names: string[]) =>
  names.length === 1 ? `${verb} ${names[0]}` : `${verb} ${names.length} 個元件`

/**
 * 兩條記錄的差異 → 說明。先看增刪，再看圖層順序，最後看各元件改了什麼；
 * 同一步裡多種修改時按「鎖定 / 編組 / 縮放 / 移動 / 配置 / 資料」取最先命中的一種
 */
export const describeChange = (before: WidgetSummary[] | null, after: WidgetSummary[]) => {
  if (!before) {
    return '開啟大屏'
  }
  const beforeIds = new Set(before.map((item) => item.id))
  const afterIds = new Set(after.map((item) => item.id))
  const added = after.filter((item) => !beforeIds.has(item.id))
  const removed = before.filter((item) => !afterIds.has(item.id))
  if (added.length && !removed.length) {
    return describe(
      '新增',
      added.map((item) => item.name)
    )
  }
  if (removed.length && !added.length) {
    return describe(
      '刪除',
      removed.map((item) => item.name)
    )
  }
  if (added.length && removed.length) {
    return '替換元件'
  }
  const order = (list: WidgetSummary[]) => list.map((item) => item.id).join('|')
  if (order(before) !== order(after)) {
    return '調整圖層順序'
  }
  const beforeMap = new Map(before.map((item) => [item.id, item]))
  const changed = (key: keyof WidgetSummary) =>
    after.filter((item) => beforeMap.get(item.id)![key] !== item[key]).map((item) => item.name)
  const locked = after.filter((item) => beforeMap.get(item.id)!.locked !== item.locked)
  if (locked.length) {
    return describe(
      locked[0].locked ? '鎖定' : '解鎖',
      locked.map((item) => item.name)
    )
  }
  const grouped = changed('groupId')
  if (grouped.length) {
    return after.some((item) => item.groupId && beforeMap.get(item.id)!.groupId !== item.groupId)
      ? describe('編組', grouped)
      : describe('解除編組', grouped)
  }
  const resized = changed('size')
  if (resized.length) {
    return describe('縮放', resized)
  }
  const moved = changed('position')
  if (moved.length) {
    return describe('移動', moved)
  }
  const setup = changed('setup')
  if (setup.length) {
    return describe('修改配置', setup)
  }
  const data = changed('data')
  if (data.length) {
    return describe('修改資料', data)
  }
  return '更新'
}

export class Revoke {
  // 歷史記錄
  recordList: HistoryEntry[] = []

  // 撤銷記錄，用於重做
  redoList: HistoryEntry[] = []

  // 當前記錄用currentRecord變數暫時儲存，當使用者修改時，再存放到recordList
  currentRecord: HistoryEntry | null = null

  // 撤銷、重做、跳轉後要恢復成當前記錄的那一條：設計器換上快照後緊接著的一次 push 認領它，保留原說明和時間
  private restoring: HistoryEntry | null = null

  // 上次插入資料時間
  time = 0

  static readonly MAX = 2000 // 最多保留的記錄數（不含當前記錄），超過時丟棄最早的

  /** 新記錄的說明：與上一條已入棧的記錄比較 */
  private entryOf(snapshot: string, record: unknown): HistoryEntry {
    const summary = summarize(record)
    const previous = this.recordList[this.recordList.length - 1]
    return {
      snapshot,
      label: describeChange(previous ? previous.summary : null, summary),
      time: Date.now(),
      summary
    }
  }

  /**
   * 插入歷史記錄；與上次間隔小於 100ms 時只替換當前記錄並返回 false。與當前記錄相同的快照不插入。
   * separate 為 true 時（設計器整組拖動鬆手）作為獨立的一步：不與前一次合併，下一次插入也不與它合併。
   * 撤銷、重做、跳轉之後的第一次修改總是新的一步（新分支）：不與跳轉前的修改合併，並清掉舊的可重做記錄
   */
  push(record: unknown, separate = false): boolean {
    const nowTime = Date.now()
    const snapshot = JSON.stringify(record)
    // 撤銷、重做、跳轉換上的快照：認領要恢復的那條記錄（說明、時間不變），不算新的修改。
    // 設計器換上快照後若順帶補齊了欄位（快照與記錄不完全一致），按補齊後的快照認領，仍保留原說明、時間和可重做記錄
    if (this.restoring) {
      const restoring = this.restoring
      this.restoring = null
      if (!this.currentRecord) {
        this.currentRecord =
          restoring.snapshot === snapshot
            ? restoring
            : { ...restoring, snapshot, summary: summarize(record) }
        return false
      }
    }
    // 與當前記錄相同（如深度監聽重複觸發）：不是新的修改，不插入，也不清掉可重做記錄
    if (this.currentRecord && snapshot === this.currentRecord.snapshot) {
      return false
    }
    // 防止重複新增：間隔小於 100ms 時只替換當前記錄（說明按合併後的結果重算）
    if (!separate && this.time + 100 > nowTime) {
      this.currentRecord = this.entryOf(snapshot, record)
      return false
    }

    this.time = separate ? 0 : nowTime

    // 判斷之前是否已經存在 currentRecord 記錄，有則儲存到 recordList
    if (this.currentRecord) {
      this.recordList.push(this.currentRecord)
      // 增加記錄後清空重做記錄
      this.redoList.splice(0, this.redoList.length)
    }

    this.currentRecord = this.entryOf(snapshot, record)

    // 超過上限時刪除最早的
    if (this.recordList.length > Revoke.MAX) {
      this.recordList.shift()
    }

    return true
  }

  /**
   * 清空歷史：下一次 push 的記錄作為起點（不可再撤銷到它之前）。
   * 設計器首次載入大屏時呼叫，載入前的空畫布不進歷史，否則它是否成為一條記錄取決於載入快慢（100ms 合併）
   */
  reset(): void {
    this.recordList = []
    this.redoList = []
    this.currentRecord = null
    this.restoring = null
    this.time = 0
  }

  /** 全部記錄，從舊到新：已做的、當前、已撤銷的 */
  private all(): HistoryEntry[] {
    return [
      ...this.recordList,
      ...(this.currentRecord ? [this.currentRecord] : []),
      ...this.redoList.slice().reverse()
    ]
  }

  /** 歷史面板的列表，從舊到新 */
  list(): HistoryItem[] {
    const past = this.recordList.length
    const hasCurrent = !!this.currentRecord
    return this.all().map((entry, index) => ({
      index,
      label: entry.label,
      time: entry.time,
      state: index < past ? 'past' : index === past && hasCurrent ? 'current' : 'future'
    }))
  }

  /**
   * 跳到第 index 條記錄（list 裡的位置），返回它的快照；越界、就是當前記錄或當前記錄尚未生成時返回 false。
   * 之前的記錄可再撤銷，之後的記錄可再重做；設計器換上快照後的那次 push 恢復它為當前記錄
   */
  goTo(index: number): unknown[] | false {
    if (!this.currentRecord) {
      return false
    }
    const all = this.all()
    if (index < 0 || index >= all.length || all[index] === this.currentRecord) {
      return false
    }
    const target = all[index]
    this.recordList = all.slice(0, index)
    this.redoList = all.slice(index + 1).reverse()
    this.currentRecord = null
    this.restoring = target
    // 跳轉前 100ms 內的修改不再與之後的修改合併：跳轉後的第一次修改從恢復的記錄另起一步，清掉舊的可重做記錄
    this.time = 0
    return JSON.parse(target.snapshot)
  }

  /** 撤銷：返回上一條記錄，沒有可撤銷的記錄時返回 false */
  undo(): unknown[] | false {
    // 起點（載入的大屏）在 currentRecord 裡，第一次修改後 recordList 才有記錄；為空時沒有可撤銷的記錄
    if (this.recordList.length === 0 || !this.currentRecord) {
      return false
    }
    return this.goTo(this.recordList.length - 1)
  }

  /** 重做：返回最近撤銷的記錄，沒有時返回 false */
  redo(): unknown[] | false {
    // 沒有重做記錄
    if (this.redoList.length === 0 || !this.currentRecord) {
      return false
    }
    return this.goTo(this.recordList.length + 1)
  }

  /** 是否可撤銷、可重做（工具欄按鈕狀態） */
  canUndo(): boolean {
    return this.recordList.length > 0 && !!this.currentRecord
  }

  canRedo(): boolean {
    return this.redoList.length > 0 && !!this.currentRecord
  }
}
