<script lang="ts" setup>
import { formatDate } from '@/utils/formatTime'
import * as NotifyMessageApi from '@/api/system/notify/message'
import { useUserStoreWithOut } from '@/store/modules/user'

defineOptions({ name: 'Message' })

withDefaults(defineProps<{ color?: string }>(), { color: '' })

const { t } = useI18n()
const { push } = useRouter()
const userStore = useUserStoreWithOut()
const activeName = ref('notice')
const unreadCount = ref(0) // 未讀訊息數量
const list = ref<any[]>([]) // 訊息列表
let unreadCountTimer: ReturnType<typeof setInterval> | undefined

// 獲得訊息列表
const getList = async () => {
  list.value = await NotifyMessageApi.getUnreadNotifyMessageList()
  // 強制設定 unreadCount 為 0，避免小紅點因為輪詢太慢，不消除
  unreadCount.value = 0
}

// 獲得未讀訊息數
const getUnreadCount = async () => {
  NotifyMessageApi.getUnreadNotifyMessageCount().then((data) => {
    unreadCount.value = data
  })
}

// 跳轉我的站內信
const goMyList = () => {
  push({
    name: 'MyNotifyMessage'
  })
}

// ========== 初始化 =========
onMounted(() => {
  // 首次載入小紅點
  getUnreadCount()
  // 輪詢重新整理小紅點
  unreadCountTimer = setInterval(
    () => {
      if (userStore.getIsSetUser) {
        getUnreadCount()
      } else {
        unreadCount.value = 0
      }
    },
    1000 * 60 * 2
  )
})

onBeforeUnmount(() => {
  if (unreadCountTimer) {
    clearInterval(unreadCountTimer)
    unreadCountTimer = undefined
  }
})
</script>
<template>
  <div class="message">
    <!-- 彈層開始開啟（before-enter）時重新整理列表：滑鼠點選與鍵盤 Enter / Space 開啟均只請求一次 -->
    <ElPopover :width="400" placement="bottom" trigger="click" @before-enter="getList">
      <template #reference>
        <!-- 原生 button 作為觸發器，可鍵盤聚焦並帶可存取名稱 -->
        <button :aria-label="t('layout.message')" class="message-trigger" type="button">
          <ElBadge :is-dot="unreadCount > 0" class="item">
            <Icon :size="18" class="cursor-pointer" icon="ep:bell" :color="color" />
          </ElBadge>
        </button>
      </template>
      <ElTabs v-model="activeName">
        <ElTabPane label="我的站內信" name="notice">
          <el-scrollbar class="message-list">
            <template v-for="item in list" :key="item.id">
              <div class="message-item">
                <img alt="" class="message-icon" src="@/assets/imgs/avatar.gif" />
                <div class="message-content">
                  <span class="message-title">
                    {{ item.templateNickname }}：{{ item.templateContent }}
                  </span>
                  <span class="message-date">
                    {{ formatDate(item.createTime) }}
                  </span>
                </div>
              </div>
            </template>
          </el-scrollbar>
        </ElTabPane>
      </ElTabs>
      <!-- 更多 -->
      <div style="margin-top: 10px; text-align: right">
        <el-button type="primary" @click="goMyList">
          <Icon icon="ep:view" class="mr-1px" /> 檢視全部
        </el-button>
      </div>
    </ElPopover>
  </div>
</template>
<style lang="scss" scoped>
// 鈴鐺對齊修復：
// DOM 鏈路 div.message > ElPopover > ElBadge(inline-block) > Icon
// 預設 ElBadge 是 inline-block，在父 flex 容器裡按 baseline 對齊，導致圖示比其他 ElIcon 視覺偏下 1-2px
// 解法：讓 .message 本身變 flex-center 容器，且穿透設定內部 .el-badge 也為 flex-center
// 這樣從父到子整條鏈路都走幾何中心對齊，不再受 inline-block baseline 影響
.message {
  display: flex;
  align-items: center;
  height: 100%;

  :deep(.el-badge) {
    display: flex;
    align-items: center;
  }
}

// 觸發器原生 button：重設預設樣式並沿用 flex 居中，保留 focus outline
:where(.message-trigger) {
  display: flex;
  padding: 0;
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: transparent;
  border: 0;
  align-items: center;
}

.message-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 260px;
  line-height: 45px;
}

.message-list {
  display: flex;
  height: 400px;
  flex-direction: column;

  .message-item {
    display: flex;
    align-items: center;
    padding: 20px 0;
    border-bottom: 1px solid var(--el-border-color-light);

    &:last-child {
      border: none;
    }

    .message-icon {
      width: 40px;
      height: 40px;
      margin: 0 20px 0 5px;
    }

    .message-content {
      display: flex;
      flex-direction: column;

      .message-title {
        margin-bottom: 5px;
      }

      .message-date {
        font-size: 12px;
        color: var(--el-text-color-secondary);
      }
    }
  }
}
</style>
