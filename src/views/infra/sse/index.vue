<template>
  <doc-alert title="SSE 實時推送" url="https://doc.iocoder.cn/sse/" />

  <!-- 狀態列 -->
  <el-card shadow="never" class="mb-12px">
    <div class="grid grid-cols-5 gap-16px">
      <div v-for="item in statusItems" :key="item.label">
        <div class="text-12px text-[var(--el-text-color-secondary)]">{{ item.label }}</div>
        <div class="mt-8px truncate text-15px font-medium" :class="item.class">{{
          item.value
        }}</div>
      </div>
    </div>
  </el-card>

  <el-row :gutter="12">
    <!-- 左側：連線管理、傳送測試事件 -->
    <el-col :span="10">
      <el-card shadow="never" class="h-full">
        <template #header>
          <div class="flex items-center justify-between">
            <span class="flex items-center gap-8px font-medium">
              <span class="h-8px w-8px rounded-full" :class="statusMeta.dot"></span>
              連線與傳送（SSE 下行 · HTTP 上行）
            </span>
            <el-tag :type="statusMeta.tag" effect="plain">{{ statusMeta.text }}</el-tag>
          </div>
        </template>
        <el-form label-width="84px" label-position="left">
          <el-form-item label="服務地址">
            <el-input :model-value="maskedServer" readonly />
          </el-form-item>
          <el-form-item label="客戶端編號">
            <el-input :model-value="clientId" readonly />
          </el-form-item>
          <el-form-item label="連線編號">
            <el-input :model-value="connectionId || '連線後由服務端分配'" readonly />
          </el-form-item>
        </el-form>
        <!-- 連線操作：左側狀態說明，右側操作按鈕 -->
        <div
          class="flex items-center justify-between gap-12px rounded-4px bg-[var(--el-fill-color-light)] px-12px py-8px"
        >
          <span class="text-13px text-[var(--el-text-color-secondary)]">{{ statusMeta.hint }}</span>
          <div class="flex shrink-0">
            <el-button
              type="primary"
              :disabled="!!source"
              :loading="status === 'CONNECTING'"
              @click="connect"
            >
              <Icon v-if="status !== 'CONNECTING'" icon="ep:link" class="mr-5px" /> 開啟連線
            </el-button>
            <el-button type="danger" plain :disabled="!source" @click="disconnect">
              <Icon icon="ep:close" class="mr-5px" /> 關閉連線
            </el-button>
          </div>
        </div>

        <el-divider content-position="left">傳送測試事件（HTTP 上行）</el-divider>
        <el-form label-width="84px" label-position="left">
          <el-form-item label="接收人">
            <el-select v-model="toUserId" clearable placeholder="所有人（群發）" class="w-full">
              <el-option
                v-for="user in userList"
                :key="user.id"
                :label="user.nickname"
                :value="user.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="事件型別">
            <el-input :model-value="DEMO_EVENT" readonly />
          </el-form-item>
          <el-form-item label="內容">
            <el-input
              v-model="sendText"
              type="textarea"
              :rows="3"
              maxlength="500"
              show-word-limit
              placeholder="SSE 沒有上行通道，透過 HTTP 介面釋出測試事件"
            />
          </el-form-item>
        </el-form>
        <el-button
          type="primary"
          class="w-full"
          :disabled="!connected || !sendText"
          :loading="sending"
          v-hasPermi="['infra:sse:send']"
          @click="sendDemo"
        >
          <Icon icon="ep:promotion" class="mr-5px" /> 傳送測試事件
        </el-button>
        <div class="mt-12px text-12px leading-20px text-[var(--el-text-color-secondary)]">
          服務端以 messageType 作為 event 名下發；心跳使用註解幀 : ping，瀏覽器不會觸發事件； 斷線後
          EventSource 按 retry 自動重連，主動關閉後不再重連。
        </div>
      </el-card>
    </el-col>

    <!-- 右側：事件流 -->
    <el-col :span="14">
      <el-card shadow="never" class="h-full">
        <template #header>
          <div class="flex items-center justify-between">
            <span class="font-medium">事件流</span>
            <div class="flex items-center gap-8px">
              <el-radio-group v-model="filter" size="small">
                <el-radio-button value="all">全部</el-radio-button>
                <el-radio-button value="business">業務</el-radio-button>
                <el-radio-button value="system">系統</el-radio-button>
              </el-radio-group>
              <el-button size="small" @click="events = []">清空</el-button>
            </div>
          </div>
        </template>
        <div class="mb-8px text-12px text-[var(--el-text-color-secondary)]">
          業務事件 {{ businessCount }} · 系統事件 {{ events.length - businessCount }}
        </div>
        <el-empty
          v-if="filteredEvents.length === 0"
          :image-size="96"
          :description="connected ? '已連線，等待服務端推送事件' : '尚未連線，請先點選「開啟連線」'"
        />
        <el-table v-else :data="filteredEvents" size="small" max-height="520">
          <el-table-column label="時間" prop="time" width="90" />
          <el-table-column label="事件" width="140">
            <template #default="{ row }">
              <el-tag size="small" :type="getEventTagType(row.kind)">{{ row.kind }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="eventId" prop="eventId" width="150" show-overflow-tooltip />
          <el-table-column label="內容" min-width="200">
            <template #default="{ row }">
              <span class="whitespace-pre-wrap break-all">{{ row.text }}</span>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </el-col>
  </el-row>
</template>

<script lang="ts" setup>
import { getRefreshToken } from '@/utils/auth'
import * as SseApi from '@/api/infra/sse'
import * as UserApi from '@/api/system/user'

defineOptions({ name: 'InfraSse' })

/** 演示事件型別 */
const DEMO_EVENT = 'demo-sse-test'
/** 需要訂閱的業務事件：服務端使用 messageType 作為 SSE 的 event 名，必須按名稱訂閱，onmessage 收不到 */
const BUSINESS_EVENTS = [DEMO_EVENT, 'notice-push']
/** 系統事件：連線、關閉、異常 */
const SYSTEM_EVENTS = ['connected', 'close', 'error']

type SseEventItem = { id: string; kind: string; time: string; eventId: string; text: string }
type SseStatus = 'CLOSED' | 'CONNECTING' | 'OPEN' | 'RECONNECTING'

const message = useMessage() // 訊息彈窗

const ssePath = ref('/infra/sse') // SSE 介面路徑字首
const heartbeatInterval = ref(25000) // 心跳間隔，單位：毫秒
const retryInterval = ref(5000) // 重連間隔，單位：毫秒

const status = ref<SseStatus>('CLOSED') // 連線狀態
const connected = computed(() => status.value === 'OPEN')
const connectionId = ref('') // 服務端分配的連線編號，用於主動關閉
const openedAt = ref<number>() // 本次連線建立的時間
const reconnectCount = ref(0) // 自動重連次數
const now = ref(Date.now()) // 目前時間，用於計算連線時長
let timer: ReturnType<typeof setInterval> | undefined

/** 客戶端編號：每個頁籤一個，儲存在 sessionStorage，同一頁籤重連時服務端替換舊連線 */
const CLIENT_ID_KEY = 'yudao.sse.client-id'
const getClientId = () => {
  let id = sessionStorage.getItem(CLIENT_ID_KEY)
  if (!id || !/^[\w-]{1,64}$/.test(id)) {
    id = `web-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    sessionStorage.setItem(CLIENT_ID_KEY, id)
  }
  return id
}
const clientId = getClientId()

const refreshToken = getRefreshToken() // 與 WebSocket 一樣使用 refreshToken：EventSource 無法方便的重新整理訪問權杖
const server = computed(
  () =>
    `${import.meta.env.VITE_BASE_URL}${ssePath.value}/connect?clientId=${clientId}&token=${encodeURIComponent(refreshToken)}`
)
/** 展示用的服務地址：權杖只保留首尾 4 位 */
const maskedServer = computed(() => {
  const token = refreshToken || ''
  const masked = token.length > 8 ? `${token.slice(0, 4)}****${token.slice(-4)}` : '****'
  return server.value.replace(encodeURIComponent(token), masked)
})

/** 連線狀態的展示：文案、標籤顏色、圓點顏色、操作提示 */
const statusMeta = computed(() => {
  switch (status.value) {
    case 'OPEN':
      return {
        text: '已連線',
        tag: 'success' as const,
        dot: 'bg-[var(--el-color-success)]',
        hint: '連線已建立，可以傳送測試事件'
      }
    case 'CONNECTING':
      return {
        text: '連線中',
        tag: 'warning' as const,
        dot: 'bg-[var(--el-color-warning)]',
        hint: '正在建立連線…'
      }
    case 'RECONNECTING':
      return {
        text: '重連中',
        tag: 'warning' as const,
        dot: 'bg-[var(--el-color-warning)]',
        hint: '連線中斷，EventSource 正在自動重連…'
      }
    default:
      return {
        text: '未連線',
        tag: 'info' as const,
        dot: 'bg-[var(--el-text-color-placeholder)]',
        hint: '連線未建立，開啟連線後才能接收事件'
      }
  }
})

/** 連線時長，格式 HH:mm:ss */
const duration = computed(() => {
  if (!connected.value || !openedAt.value) {
    return '-'
  }
  const seconds = Math.max(0, Math.floor((now.value - openedAt.value) / 1000))
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`
})

/** 狀態列 */
const statusItems = computed(() => [
  {
    label: '連線狀態',
    value: `${statusMeta.value.text} ${status.value}`,
    class: connected.value
      ? 'text-[var(--el-color-success)]'
      : status.value === 'CLOSED'
        ? 'text-[var(--el-text-color-secondary)]'
        : 'text-[var(--el-color-warning)]'
  },
  { label: '協議 / 方向', value: 'HTTP · 服務端單向推送', class: '' },
  { label: '心跳', value: `註解幀 : ping · 每 ${heartbeatInterval.value / 1000}s`, class: '' },
  {
    label: '自動重連',
    value: `retry ${retryInterval.value / 1000}s · 已重連 ${reconnectCount.value} 次`,
    class: ''
  },
  { label: '已連線時長', value: duration.value, class: '' }
])

/** 事件流 */
const events = ref<SseEventItem[]>([]) // 最新的在前
const filter = ref<'all' | 'business' | 'system'>('all')
const businessCount = computed(
  () => events.value.filter((item) => !SYSTEM_EVENTS.includes(item.kind)).length
)
const filteredEvents = computed(() => {
  if (filter.value === 'business') {
    return events.value.filter((item) => !SYSTEM_EVENTS.includes(item.kind))
  }
  if (filter.value === 'system') {
    return events.value.filter((item) => SYSTEM_EVENTS.includes(item.kind))
  }
  return events.value
})
const append = (kind: string, text: string, eventId = '') => {
  events.value.unshift({
    id: `${Date.now()}-${Math.random()}`,
    kind,
    time: new Date().toLocaleTimeString(),
    eventId,
    text
  })
}

/** 事件標籤的顏色 */
const getEventTagType = (kind: string) => {
  if (kind === 'error' || kind === 'close') {
    return 'danger'
  }
  if (kind === 'connected') {
    return 'success'
  }
  return 'primary'
}

/** 解析 JSON，失敗時返回 undefined */
const parseJson = (text?: string) => {
  try {
    return text ? JSON.parse(text) : undefined
  } catch {
    return undefined
  }
}

/** 處理 connected 事件 */
const handleConnected = (event: MessageEvent) => {
  const data = parseJson(event.data) || {}
  connectionId.value = data.connectionId || ''
  append('connected', `連線成功，connectionId：${connectionId.value}`)
}

/** 處理 close 事件：reconnect=false 時（TOKEN_INVALID、REPLACED、CLIENT_CLOSE）停止重連 */
const handleClose = (event: MessageEvent) => {
  const data = parseJson(event.data) || {}
  append('close', `${data.message || data.reason}（${data.reason}）`)
  if (data.reconnect === false) {
    closeSource()
  }
}

/** 處理業務事件：data 與 WebSocket 一致，為 {type, content, eventId, timestamp} */
const receivedEventIds: string[] = [] // 最近收到的 eventId
const handleBusinessEvent = (event: MessageEvent) => {
  const data = parseJson(event.data)
  if (!data) {
    append(event.type, event.data, event.lastEventId)
    return
  }
  // 前端兜底去重：重連後服務端的連線級去重快取會清空
  const eventId = data.eventId || event.lastEventId
  if (eventId) {
    if (receivedEventIds.includes(eventId)) {
      return
    }
    receivedEventIds.push(eventId)
    if (receivedEventIds.length > 256) {
      receivedEventIds.shift()
    }
  }
  const content = parseJson(data.content) || {}
  let text = data.content
  if (data.type === DEMO_EVENT) {
    text = `【${content.single ? '單發' : '群發'}】使用者編號(${content.fromUserId})：${content.text}`
  } else if (data.type === 'notice-push') {
    text = `【系統通知】：${content.title}`
  }
  append(event.type, text, eventId)
}

/** 關閉本地的 EventSource，停止自動重連 */
const source = shallowRef<EventSource>()
const closeSource = () => {
  source.value?.close()
  source.value = undefined
  status.value = 'CLOSED'
  connectionId.value = ''
  openedAt.value = undefined
}

/** 開啟連線 */
const connect = () => {
  closeSource()
  reconnectCount.value = 0
  status.value = 'CONNECTING'
  const eventSource = new EventSource(server.value)
  source.value = eventSource
  eventSource.onopen = () => {
    if (status.value === 'RECONNECTING') {
      reconnectCount.value++
    }
    status.value = 'OPEN'
    openedAt.value = Date.now()
  }
  eventSource.addEventListener('connected', (event) => handleConnected(event as MessageEvent))
  eventSource.addEventListener('close', (event) => handleClose(event as MessageEvent))
  BUSINESS_EVENTS.forEach((name) =>
    eventSource.addEventListener(name, (event) => handleBusinessEvent(event as MessageEvent))
  )
  eventSource.onmessage = handleBusinessEvent // 未指定 event 名的訊息
  eventSource.onerror = () => {
    if (source.value !== eventSource) {
      return
    }
    // 非 200 響應（例如說權杖失效、SSE 未開啟）時，瀏覽器不會再重連
    if (eventSource.readyState === EventSource.CLOSED) {
      closeSource()
      append('error', '連線失敗，請檢查登入狀態，或確認已配置 yudao.sse.enable=true')
      return
    }
    status.value = 'RECONNECTING'
    openedAt.value = undefined
    append('error', `連線中斷，EventSource 將在 ${retryInterval.value / 1000}s 後自動重連`)
  }
}

/** 關閉連線：先關閉本地連線，再通知服務端釋放 */
const disconnect = async () => {
  const id = connectionId.value
  closeSource()
  if (id) {
    await SseApi.closeSseConnection(id, ssePath.value).catch(() => undefined)
  }
  append('close', '已主動關閉連線')
}

/** 傳送測試事件 */
const sendText = ref('hello sse') // 傳送內容
const toUserId = ref<number>() // 接收人，為空時群發
const sending = ref(false)
const sendDemo = async () => {
  sending.value = true
  try {
    const eventId = await SseApi.sendSseDemo({ text: sendText.value, toUserId: toUserId.value })
    message.success(`傳送成功，事件編號：${eventId}`)
  } finally {
    sending.value = false
  }
}

/** 初始化：讀取 SSE 配置、使用者列表 */
const userList = ref<UserApi.UserVO[]>([])
onMounted(async () => {
  timer = setInterval(() => (now.value = Date.now()), 1000)
  const config = await SseApi.getSseConfig()
  ssePath.value = config?.ssePath || '/infra/sse'
  heartbeatInterval.value = config?.sseHeartbeatInterval || 25000
  retryInterval.value = config?.sseRetryInterval || 5000
  userList.value = await UserApi.getSimpleUserList()
})

onUnmounted(() => {
  clearInterval(timer)
  const id = connectionId.value
  closeSource()
  if (id) {
    SseApi.closeSseConnection(id, ssePath.value).catch(() => undefined)
  }
})
</script>
