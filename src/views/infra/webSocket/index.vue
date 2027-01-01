<template>
  <doc-alert title="WebSocket 實時通訊" url="https://doc.iocoder.cn/websocket/" />

  <!-- 狀態列 -->
  <el-card shadow="never" class="mb-12px">
    <div class="grid grid-cols-5 gap-16px">
      <div v-for="item in statusItems" :key="item.label">
        <div class="text-12px text-[var(--el-text-color-secondary)]">{{ item.label }}</div>
        <div class="mt-8px truncate text-15px font-medium" :class="item.class">
          {{ item.value }}
        </div>
      </div>
    </div>
  </el-card>

  <el-row :gutter="12">
    <!-- 左側：連線管理、傳送訊息 -->
    <el-col :span="10">
      <el-card shadow="never" class="h-full">
        <template #header>
          <div class="flex items-center justify-between">
            <span class="flex items-center gap-8px font-medium">
              <span class="h-8px w-8px rounded-full" :class="statusMeta.dot"></span>
              連線與傳送（WebSocket 雙向）
            </span>
            <el-tag :type="statusMeta.tag" effect="plain">{{ statusMeta.text }}</el-tag>
          </div>
        </template>
        <el-form label-width="84px" label-position="left">
          <el-form-item label="服務地址">
            <el-input :model-value="maskedServer" readonly />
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
              :disabled="status !== 'CLOSED'"
              :loading="status === 'CONNECTING'"
              @click="open"
            >
              <Icon v-if="status !== 'CONNECTING'" icon="ep:link" class="mr-5px" /> 開啟連線
            </el-button>
            <el-button type="danger" plain :disabled="status === 'CLOSED'" @click="handleClose">
              <Icon icon="ep:close" class="mr-5px" /> 關閉連線
            </el-button>
          </div>
        </div>

        <el-divider content-position="left">傳送訊息（WebSocket 上行）</el-divider>
        <el-form label-width="84px" label-position="left">
          <el-form-item label="接收人">
            <el-select v-model="sendUserId" clearable placeholder="所有人（群發）" class="w-full">
              <el-option
                v-for="user in userList"
                :key="user.id"
                :label="user.nickname"
                :value="user.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="訊息型別">
            <el-input :model-value="SEND_TYPE" readonly />
          </el-form-item>
          <el-form-item label="內容">
            <el-input
              v-model="sendText"
              type="textarea"
              :rows="3"
              maxlength="500"
              show-word-limit
              placeholder="請輸入你要傳送的訊息"
            />
          </el-form-item>
        </el-form>
        <div
          class="mb-12px rounded-4px bg-[var(--el-fill-color-light)] p-10px font-mono text-12px leading-18px text-[var(--el-text-color-regular)]"
        >
          <div class="mb-4px text-[var(--el-text-color-secondary)]">上行幀預覽</div>
          <div class="break-all">{{ framePreview }}</div>
        </div>
        <el-button
          type="primary"
          class="w-full"
          :disabled="!isOpen || !sendText"
          @click="handleSend"
        >
          <Icon icon="ep:promotion" class="mr-5px" /> 傳送訊息
        </el-button>
        <div class="mt-12px text-12px leading-20px text-[var(--el-text-color-secondary)]">
          客戶端定時傳送 ping，服務端回覆 pong；連線異常斷開時自動重連，主動關閉後不再重連。
        </div>
      </el-card>
    </el-col>

    <!-- 右側：訊息記錄 -->
    <el-col :span="14">
      <el-card shadow="never" class="h-full">
        <template #header>
          <div class="flex items-center justify-between">
            <span class="font-medium">訊息記錄</span>
            <div class="flex items-center gap-8px">
              <el-radio-group v-model="filter" size="small">
                <el-radio-button value="all">全部</el-radio-button>
                <el-radio-button value="receive">接收</el-radio-button>
                <el-radio-button value="send">傳送</el-radio-button>
                <el-radio-button value="system">系統</el-radio-button>
              </el-radio-group>
              <el-button size="small" @click="messageList = []">清空</el-button>
            </div>
          </div>
        </template>
        <div class="mb-8px text-12px text-[var(--el-text-color-secondary)]">
          接收 {{ countOf('receive') }} · 傳送 {{ countOf('send') }} · 系統 {{ countOf('system') }}
        </div>
        <el-empty
          v-if="filteredMessages.length === 0"
          :image-size="96"
          :description="isOpen ? '已連線，等待訊息' : '尚未連線，請先點選「開啟連線」'"
        />
        <el-table v-else :data="filteredMessages" size="small" max-height="520">
          <el-table-column label="時間" width="90">
            <template #default="{ row }">{{ formatDate(row.time, 'HH:mm:ss') }}</template>
          </el-table-column>
          <el-table-column label="方向" width="80">
            <template #default="{ row }">
              <el-tag size="small" :type="DIRECTION_META[row.direction].tag">
                {{ DIRECTION_META[row.direction].text }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="型別" prop="type" width="170" show-overflow-tooltip />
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
import { formatDate } from '@/utils/formatTime'
import { useWebSocket } from '@vueuse/core'
import { getRefreshToken } from '@/utils/auth'
import * as UserApi from '@/api/system/user'

defineOptions({ name: 'InfraWebSocket' })

/** 上行訊息型別 */
const SEND_TYPE = 'demo-message-send'

type Direction = 'receive' | 'send' | 'system'
type MessageItem = { id: string; time: number; direction: Direction; type: string; text: string }
const DIRECTION_META = {
  receive: { text: '接收', tag: 'success' as const },
  send: { text: '傳送', tag: 'primary' as const },
  system: { text: '系統', tag: 'info' as const }
}

const message = useMessage() // 訊息彈窗

const refreshToken = getRefreshToken() // 使用 refreshToken 的原因：WebSocket 無法方便的重新整理訪問權杖
const server =
  (import.meta.env.VITE_BASE_URL + '/infra/ws').replace('http', 'ws') + '?token=' + refreshToken // WebSocket 服務地址
/** 展示用的服務地址：權杖只保留首尾 4 位 */
const maskedServer = computed(() => {
  const token = refreshToken || ''
  const masked = token.length > 8 ? `${token.slice(0, 4)}****${token.slice(-4)}` : '****'
  return token ? server.replace(token, masked) : server
})

/** 發起 WebSocket 連線 */
const { status, data, send, close, open } = useWebSocket(server, {
  autoReconnect: true,
  heartbeat: true
})
const isOpen = computed(() => status.value === 'OPEN') // WebSocket 連線是否開啟

/** 連線狀態的展示：文案、標籤顏色、圓點顏色、操作提示 */
const statusMeta = computed(() => {
  switch (status.value) {
    case 'OPEN':
      return {
        text: '已連線',
        tag: 'success' as const,
        dot: 'bg-[var(--el-color-success)]',
        hint: '連線已建立，可以傳送訊息'
      }
    case 'CONNECTING':
      return {
        text: '連線中',
        tag: 'warning' as const,
        dot: 'bg-[var(--el-color-warning)]',
        hint: '正在建立連線…'
      }
    default:
      return {
        text: '未連線',
        tag: 'info' as const,
        dot: 'bg-[var(--el-text-color-placeholder)]',
        hint: '連線未建立，開啟連線後才能傳送訊息'
      }
  }
})

/** 連線時長、最近心跳 */
const openedAt = ref<number>() // 本次連線建立的時間
const lastPongAt = ref<number>() // 最近一次收到 pong 的時間
const now = ref(Date.now()) // 目前時間，用於計算連線時長
let timer: ReturnType<typeof setInterval> | undefined
const duration = computed(() => {
  if (!isOpen.value || !openedAt.value) {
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
    class: isOpen.value
      ? 'text-[var(--el-color-success)]'
      : status.value === 'CLOSED'
        ? 'text-[var(--el-text-color-secondary)]'
        : 'text-[var(--el-color-warning)]'
  },
  { label: '協議 / 方向', value: 'ws:// · 雙向（全雙工）', class: '' },
  {
    label: '心跳',
    value: `ping → pong · 最近 ${lastPongAt.value ? formatDate(new Date(lastPongAt.value), 'HH:mm:ss') : '-'}`,
    class: ''
  },
  { label: '自動重連', value: '異常斷開後自動重連', class: '' },
  { label: '已連線時長', value: duration.value, class: '' }
])

/** 訊息記錄 */
const messageList = ref<MessageItem[]>([]) // 最新的在前
const filter = ref<'all' | Direction>('all')
const filteredMessages = computed(() =>
  filter.value === 'all'
    ? messageList.value
    : messageList.value.filter((item) => item.direction === filter.value)
)
const countOf = (direction: Direction) =>
  messageList.value.filter((item) => item.direction === direction).length
const append = (direction: Direction, type: string, text: string) => {
  messageList.value.unshift({
    id: `${Date.now()}-${Math.random()}`,
    time: Date.now(),
    direction,
    type,
    text
  })
}

/** 監聽連線狀態，記錄系統訊息 */
watch(
  status,
  (value, oldValue) => {
    if (value === 'OPEN') {
      openedAt.value = Date.now()
      append('system', 'open', '連線成功')
    } else if (value === 'CLOSED' && oldValue) {
      openedAt.value = undefined
      append('system', 'close', '連線已關閉')
    }
  },
  { immediate: true }
)

/** 監聽接收到的資料 */
watchEffect(() => {
  if (!data.value) {
    return
  }
  try {
    // 1. 收到心跳
    if (data.value === 'pong') {
      lastPongAt.value = Date.now()
      return
    }

    // 2.1 解析 type 訊息型別
    const jsonMessage = JSON.parse(data.value)
    const type = jsonMessage.type
    const content = JSON.parse(jsonMessage.content)
    if (!type) {
      message.error('未知的訊息型別：' + data.value)
      return
    }
    // 2.2 訊息型別：demo-message-receive
    if (type === 'demo-message-receive') {
      const single = content.single
      append(
        'receive',
        type,
        `【${single ? '單發' : '群發'}】使用者編號(${content.fromUserId})：${content.text}`
      )
      return
    }
    // 2.3 訊息型別：notice-push
    if (type === 'notice-push') {
      append('receive', type, `【系統通知】：${content.title}`)
      return
    }
    message.error('未處理訊息：' + data.value)
  } catch (error) {
    message.error('處理訊息發生異常：' + data.value)
    console.error(error)
  }
})

/** 傳送訊息 */
const sendText = ref('') // 傳送內容
const sendUserId = ref<number>() // 接收人，為空時群發
const buildFrame = () =>
  JSON.stringify({
    type: SEND_TYPE,
    // 先 JSON 化 message 訊息內容，再 JSON 化整個訊息
    content: JSON.stringify({ text: sendText.value, toUserId: sendUserId.value ?? '' })
  })
const framePreview = computed(() => buildFrame())
const handleSend = () => {
  send(buildFrame())
  append('send', SEND_TYPE, sendText.value)
  sendText.value = ''
}

/** 主動關閉連線 */
const handleClose = () => {
  close()
  // useWebSocket 主動 close 時會先清空內部連線，onclose 不再回寫狀態，這裡手動同步為 CLOSED，以便再次開啟連線
  status.value = 'CLOSED'
}

/** 初始化 **/
const userList = ref<UserApi.UserVO[]>([]) // 使用者列表
onMounted(async () => {
  timer = setInterval(() => (now.value = Date.now()), 1000)
  // 取得使用者列表
  userList.value = await UserApi.getSimpleUserList()
})

onUnmounted(() => clearInterval(timer))
</script>
