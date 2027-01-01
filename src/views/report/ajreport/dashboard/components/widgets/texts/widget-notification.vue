<!--
 * 通知：預覽、分享時彈出宿主的通知（ElNotification），設計器裡只顯示配置預覽、不彈出。
 * 參考上游 AJ-Report PR !31（通知，開發中），資料為 [{ title, message, type }]：靜態資料，或資料集按欄位用途對映。
 * 標題、內容一律按純文字顯示；定時重新整理時只彈出新出現的通知，與上一輪相同的不再彈出
 !-->
<script lang="ts" setup>
import type { NotificationHandle, NotificationType } from 'element-plus'

import { ElNotification } from 'element-plus'

import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetNotification' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { optionsSetup, optionsData, stopRefresh, loadDynamicData } = useWidget(props)

/** 一條通知 */
interface NotificationItem {
  title: string
  message: string
  type: NotificationType
}

const NOTIFICATION_TYPES: NotificationType[] = ['success', 'warning', 'info', 'error']
const NOTIFICATION_POSITIONS = ['top-right', 'top-left', 'bottom-right', 'bottom-left'] as const
const MIN_REFRESH_TIME = 1000 // 動態資料的最短重新整理間隔（毫秒），避免誤配成 0 時頻繁取數

const items = ref<NotificationItem[]>([]) // 當前資料的通知
let shownKeys = new Set<string>() // 已彈出、且仍在當前資料裡的通知
const handles = new Set<NotificationHandle>() // 未關閉的通知，解除安裝時關閉
let unmounted = false // 已解除安裝：解除安裝前發出、之後才返回的取數結果不再彈出通知

/** 轉成文字：null、undefined 為空串 */
function toText(value: unknown) {
  return value === undefined || value === null ? '' : String(value)
}

/** 一行資料轉成通知：型別不合法時取配置的預設型別 */
function toItem(row: Record<string, any>): NotificationItem {
  const type = toText(row?.type) as NotificationType
  const defaultType = optionsSetup.value.notifyType as NotificationType
  return {
    title: toText(row?.title),
    message: toText(row?.message),
    type: NOTIFICATION_TYPES.includes(type)
      ? type
      : NOTIFICATION_TYPES.includes(defaultType)
        ? defaultType
        : 'info'
  }
}

/** 靜態資料：[{ title, message, type }]，可以是 JSON 文字；單個物件按一條處理，格式不對時沒有通知 */
function parseStaticData(value: unknown): Record<string, any>[] {
  let data = value
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data)
    } catch {
      return []
    }
  }
  if (Array.isArray(data)) {
    return data
  }
  return data && typeof data === 'object' ? [data as Record<string, any>] : []
}

/** 動態資料：資料集的行原樣返回（見 chartData.ts），按欄位用途（欄位名 -> title、message、type）對映 */
function mapDynamicRows(rows: unknown): Record<string, any>[] {
  const properties: Record<string, string> = optionsData.value.dynamicData?.chartProperties || {}
  return (Array.isArray(rows) ? rows : []).map((row) => {
    const obj: Record<string, any> = {}
    for (const field in properties) {
      obj[properties[field]] = row?.[field]
    }
    return obj
  })
}

/**
 * 通知掛載的位置：有容器元素全屏（HTML Fullscreen API）時掛到全屏元素裡，否則同預設掛到 body。
 * 全屏時只顯示全屏元素內的內容；整頁全屏（html）時 body 仍可見，影片等元素全屏時內部不能顯示，都按預設
 */
function getAppendTo(): HTMLElement | undefined {
  const el = document.fullscreenElement
  if (!(el instanceof HTMLElement) || el === document.documentElement) {
    return undefined
  }
  return el instanceof HTMLMediaElement || el instanceof HTMLIFrameElement ? undefined : el
}

/** 停留時間（毫秒）：清空（null、空串）或不合法時為預設 4500，顯式 0 表示不自動關閉 */
function getDuration(value: unknown) {
  const duration = value === null || value === undefined || value === '' ? NaN : Number(value)
  return duration >= 0 ? duration : 4500
}

/** 彈出一條通知：標題、內容按純文字顯示 */
function notify(item: NotificationItem) {
  const setup = optionsSetup.value
  const handle = ElNotification({
    title: item.title,
    message: item.message,
    type: item.type,
    duration: getDuration(setup.duration),
    position: NOTIFICATION_POSITIONS.includes(setup.position) ? setup.position : 'top-right',
    appendTo: getAppendTo(),
    onClose: () => handles.delete(handle)
  })
  handles.add(handle)
}

/**
 * 彈出新出現的通知：上一輪已彈出、這一輪仍在的不再彈出；同一輪裡相同的只彈一條。
 * 每輪最多彈出 maxCount 條，超出的留到下一輪
 */
function notifyNewItems() {
  const maxCount = Number(optionsSetup.value.maxCount) > 0 ? Number(optionsSetup.value.maxCount) : 5
  const nextKeys = new Set<string>()
  let count = 0
  for (const item of items.value) {
    const key = JSON.stringify([item.title, item.message, item.type])
    if (shownKeys.has(key) || nextKeys.has(key)) {
      nextKeys.add(key)
      continue
    }
    if (count >= maxCount) {
      continue
    }
    count++
    nextKeys.add(key)
    notify(item)
  }
  shownKeys = nextKeys
}

/** 設定通知資料：預覽、分享時彈出新出現的通知；設計器只更新配置預覽 */
function setItems(rows: Record<string, any>[]) {
  if (unmounted) {
    return
  }
  items.value = rows.map(toItem).filter((item) => item.title || item.message)
  if (props.ispreview) {
    notifyNewItems()
  }
}

/** 資料解析：靜態資料直接使用；動態資料立即取一次，預覽時按重新整理時間定時取數 */
function setOptionsData() {
  stopRefresh()
  const data = optionsData.value
  if (data.dataType === 'dynamicData') {
    // 切到動態、還沒選資料集時，清掉靜態資料的預覽
    if (!data.dynamicData?.setCode) {
      setItems([])
      return
    }
    const refreshTime = Math.max(Number(data.refreshTime) || 0, MIN_REFRESH_TIME)
    loadDynamicData(data.dynamicData, refreshTime, (res) => setItems(mapDynamicRows(res)))
  } else {
    setItems(parseStaticData(data.staticData))
  }
}

watch(
  () => props.value,
  () => setOptionsData(),
  { deep: true }
)

/** 初始化 */
onMounted(setOptionsData)

/** 解除安裝 */
onBeforeUnmount(() => {
  // 離開預覽、分享頁面時，關閉仍在顯示的通知（定時取數由 useWidget 清理）；之後返回的取數結果不再彈出
  unmounted = true
  handles.forEach((handle) => handle.close())
  handles.clear()
})
</script>

<template>
  <div v-if="!ispreview" class="wh-full overflow-hidden notification-preview">
    <div v-if="items.length === 0" class="notification-empty">通知：暫無資料</div>
    <div
      v-for="(item, index) in items"
      :key="index"
      class="notification-item"
      :class="'is-' + item.type"
    >
      <div class="notification-title">{{ item.title }}</div>
      <div class="notification-message">{{ item.message }}</div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.notification-preview {
  padding: 6px;
  font-size: 12px;
  color: #fff;
  background: rgb(0 0 0 / 25%);
  border: 1px dashed rgb(255 255 255 / 40%);
  box-sizing: border-box;
}

.notification-empty {
  color: rgb(255 255 255 / 60%);
}

.notification-item {
  padding: 4px 6px;
  margin-bottom: 4px;
  border-left: 3px solid #909399;

  &.is-success {
    border-left-color: #67c23a;
  }

  &.is-warning {
    border-left-color: #e6a23c;
  }

  &.is-error {
    border-left-color: #f56c6c;
  }
}

.notification-title {
  font-weight: bold;
}

.notification-message {
  word-break: break-all;
  white-space: pre-line;
}
</style>
