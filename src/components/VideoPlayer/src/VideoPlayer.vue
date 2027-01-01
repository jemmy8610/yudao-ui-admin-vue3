<script setup lang="ts">
import Player from 'xgplayer'
import { ref, unref, onMounted, watch, onBeforeUnmount } from 'vue'
import 'xgplayer/dist/index.min.css'

const props = defineProps({
  url: {
    type: String,
    required: true
  },
  poster: {
    type: String,
    default: ''
  }
})

const playerRef = ref<Player>()

const videoEl = ref<HTMLDivElement>()

const intiPlayer = () => {
  if (!unref(videoEl)) return
  playerRef.value = new Player({
    autoplay: false,
    ...props,
    el: unref(videoEl)
  })
}

onMounted(() => {
  intiPlayer()
})

// setConfig 只更新配置，不會切換實際影片源 / 封面，所以變化時再顯式設定 player.src / player.poster
watch(
  () => props.url,
  (url) => {
    const player = unref(playerRef)
    if (!player) return
    player.setConfig({ url })
    player.src = url
  }
)

watch(
  () => props.poster,
  (poster) => {
    const player = unref(playerRef)
    if (!player) return
    player.setConfig({ poster })
    player.poster = poster
  }
)

// 銷燬後清空引用，之後的回撥不會再訪問已銷燬的播放器
onBeforeUnmount(() => {
  unref(playerRef)?.destroy()
  playerRef.value = undefined
})

defineExpose({
  playerExpose: () => unref(playerRef)
})
</script>

<template>
  <div ref="videoEl"></div>
</template>
