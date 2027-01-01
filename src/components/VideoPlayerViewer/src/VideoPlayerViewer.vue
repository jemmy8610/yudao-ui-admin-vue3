<script setup lang="ts">
// 直接引用元件檔案，避免與 VideoPlayer/index.ts 形成迴圈匯入
import VideoPlayer from '@/components/VideoPlayer/src/VideoPlayer.vue'
import { ElOverlay } from 'element-plus'
import { ref, nextTick } from 'vue'
import { Icon } from '@/components/Icon'

const props = defineProps({
  show: {
    type: Boolean,
    default: false
  },
  url: {
    type: String,
    required: true
  },
  poster: {
    type: String,
    default: ''
  },
  id: {
    type: String,
    default: ''
  }
})

// 關閉後通知建立方解除安裝元件並移除容器，自身不直接操作 DOM
const emit = defineEmits<{
  close: []
}>()

const visible = ref(props.show)

// 冪等：背景、內層容器、關閉按鈕可能先後觸發，只處理第一次
const close = async () => {
  if (!visible.value) return
  visible.value = false
  await nextTick()
  emit('close')
}
</script>
<template>
  <ElOverlay v-show="visible" @click="close">
    <div class="w-full h-full flex justify-center items-center relative" @click="close">
      <div
        role="button"
        tabindex="0"
        title="關閉"
        aria-label="關閉"
        class="w-44px h-44px color-[#fff] bg-[var(--el-text-color-regular)] rounded-full border-[#fff] flex justify-center items-center cursor-pointer absolute top-40px right-40px"
        @click.stop="close"
        @keydown.enter.prevent="close"
        @keydown.space.prevent="close"
      >
        <Icon icon="ep:close" :size="24" />
      </div>
      <!-- 點選影片區域（播放、進度條等）不關閉彈層 -->
      <div @click.stop>
        <VideoPlayer :url="url" :poster="poster" />
      </div>
    </div>
  </ElOverlay>
</template>
