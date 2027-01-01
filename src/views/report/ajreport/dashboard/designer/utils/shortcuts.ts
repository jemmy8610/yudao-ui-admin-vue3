/**
 * 大屏設計器的快捷鍵清單：按鍵繫結（useShortcuts.ts）和「快捷鍵」幫助（shortcut-help.vue）共用這一份，
 * 幫助裡顯示的按鍵就是實際繫結的按鍵，按平臺顯示 ⌘ 或 Ctrl。
 *
 * 作用域：只在設計器頁面、焦點不在文字輸入（輸入框、文字域、下拉框、可編輯區域）裡、沒有開啟彈窗時響應；
 * 輸入法組字中（isComposing）一律不響應。畫布上選中元件後獲得焦點的隱藏輸入框（.avue-draggable-focus，方向鍵微呼叫）算畫布，不算文字輸入。
 * 儲存（⌘/Ctrl + S）在文字輸入裡也響應：先讓輸入框失焦提交，再儲存。
 */

/** 可繫結的動作 */
export type ShortcutAction =
  'save' | 'undo' | 'redo' | 'duplicate' | 'delete' | 'lock' | 'unlock' | 'selectNone' | 'help'

/** 幫助裡的一行 */
export interface ShortcutHelpItem {
  label: string
  keys: string
  note?: string // 補充說明：作用物件、前提
}

interface ShortcutDef {
  action: ShortcutAction
  label: string
  note?: string
  keys: (mac: boolean) => string // 幫助裡顯示的按鍵
  match: (event: KeyboardEvent, mac: boolean) => boolean
  allowInText?: boolean // 在文字輸入裡也響應
}

/** 是否 macOS：⌘ 作修飾鍵 */
export const isMacPlatform = () => {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } }
  const platform = nav.userAgentData?.platform || nav.platform || nav.userAgent || ''
  return /mac|iphone|ipad|ipod/i.test(platform)
}

/** 修飾鍵：macOS 為 ⌘（且不按 Ctrl），其他平臺為 Ctrl（且不按 ⌘）；Alt 都不能按 */
const mod = (event: KeyboardEvent, mac: boolean) =>
  !event.altKey && (mac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey)

/** 不帶任何修飾鍵（Shift 除外由呼叫方判斷） */
const plain = (event: KeyboardEvent) => !event.ctrlKey && !event.metaKey && !event.altKey

const key = (event: KeyboardEvent) => (event.key || '').toLowerCase()

const modName = (mac: boolean) => (mac ? '⌘' : 'Ctrl')

const SHORTCUTS: ShortcutDef[] = [
  {
    action: 'save',
    label: '儲存大屏',
    keys: (mac) => `${modName(mac)} + S`,
    match: (e, mac) => mod(e, mac) && !e.shiftKey && key(e) === 's',
    allowInText: true
  },
  {
    action: 'undo',
    label: '撤銷',
    keys: (mac) => `${modName(mac)} + Z`,
    match: (e, mac) => mod(e, mac) && !e.shiftKey && key(e) === 'z'
  },
  {
    action: 'redo',
    label: '重做',
    keys: (mac) => (mac ? '⌘ + Shift + Z' : 'Ctrl + Shift + Z 或 Ctrl + Y'),
    match: (e, mac) =>
      mod(e, mac) && ((e.shiftKey && key(e) === 'z') || (!mac && !e.shiftKey && key(e) === 'y'))
  },
  {
    action: 'duplicate',
    label: '複製選中元件',
    note: '副本向右下偏移；多選時一起復制',
    keys: (mac) => `${modName(mac)} + D`,
    match: (e, mac) => mod(e, mac) && !e.shiftKey && key(e) === 'd'
  },
  {
    action: 'delete',
    label: '刪除選中元件',
    note: '刪除前確認，可撤銷',
    keys: (mac) => (mac ? '⌫ 或 ⌦' : 'Delete 或 Backspace'),
    match: (e) => plain(e) && !e.shiftKey && (e.key === 'Delete' || e.key === 'Backspace')
  },
  {
    action: 'lock',
    label: '鎖定選中元件',
    note: '鎖定後不能拖動',
    keys: (mac) => `${modName(mac)} + L`,
    match: (e, mac) => mod(e, mac) && !e.shiftKey && key(e) === 'l'
  },
  {
    action: 'unlock',
    label: '解鎖選中元件',
    keys: (mac) => `${modName(mac)} + Shift + L`,
    match: (e, mac) => mod(e, mac) && e.shiftKey && key(e) === 'l'
  },
  {
    action: 'selectNone',
    label: '取消選中',
    note: '右側面板回到大屏設定',
    keys: () => 'Esc',
    match: (e) => plain(e) && e.key === 'Escape'
  },
  {
    action: 'help',
    label: '快捷鍵幫助',
    keys: () => '?（Shift + /）',
    match: (e) => plain(e) && e.key === '?'
  }
]

const OTHER_HELP: ((mac: boolean) => ShortcutHelpItem)[] = [
  () => ({ label: '微調位置', keys: '↑ ↓ ← →', note: '選中單個元件後，每次 1 畫素' }),
  (mac) => ({ label: '縮放畫布', keys: `${modName(mac)} + 滾輪`, note: '按工具欄的縮放檔位' }),
  () => ({ label: '拖動畫布', keys: '按住空格 + 拖動滑鼠左鍵', note: '畫布超出可視區時平移' }),
  () => ({ label: '多選', keys: 'Ctrl + 點選', note: '或在畫布空白處拖出選框' }),
  () => ({ label: '顯示 / 隱藏標尺', keys: 'R' })
] // 只在幫助裡列出的操作：滑鼠配合、原有按鍵，沒有鍵盤動作

/** 按鍵 → 動作；沒有匹配時為 undefined */
export const matchShortcut = (event: KeyboardEvent, mac: boolean) =>
  SHORTCUTS.find((item) => item.match(event, mac))

/** 幫助列表：鍵盤快捷鍵在前，其餘操作在後 */
export const getShortcutHelp = (mac: boolean): ShortcutHelpItem[] => [
  ...SHORTCUTS.map((item) => ({ label: item.label, keys: item.keys(mac), note: item.note })),
  ...OTHER_HELP.map((item) => item(mac))
]

const NON_TEXT_INPUT_TYPES = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'range',
  'color',
  'file',
  'image'
]) // 不當作文字輸入的 input 型別（按鍵對它們沒有編輯含義）

/**
 * 按鍵目標是否在編輯文字：輸入框、文字域、下拉框、可編輯區域。
 * 畫布元件的隱藏輸入框（.avue-draggable-focus）不算：它只為接收方向鍵，選中元件後焦點就在它上面
 */
export const isTextEditingTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  if (target.classList.contains('avue-draggable-focus')) {
    return false
  }
  if (target.isContentEditable) {
    return true
  }
  const tag = target.tagName
  if (tag === 'TEXTAREA' || tag === 'SELECT') {
    return true
  }
  if (tag === 'INPUT') {
    return !NON_TEXT_INPUT_TYPES.has((target as HTMLInputElement).type)
  }
  return false
}

/** 是否開啟著 Element Plus 的彈窗、抽屜、訊息確認框（遮罩可見） */
export const hasOpenOverlay = () =>
  Array.from(document.querySelectorAll('.el-overlay')).some(
    (el) => (el as HTMLElement).getClientRects().length > 0
  )
