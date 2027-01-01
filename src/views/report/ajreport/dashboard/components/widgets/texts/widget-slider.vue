<script lang="ts" setup>
import {
  SLIDER_IMAGE_COUNT,
  SLIDER_DEFAULT_IMAGES,
  SLIDER_DEFAULT_INTERVAL
} from '@/views/report/ajreport/dashboard/components/widgets/texts/slider-defaults'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import { toTrustedImageUrl } from './image-url'

defineOptions({ name: 'WidgetSlider' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()

const list = ref<HTMLElement>()
const pos = ref(0) // 當前 ul 的位置（迴圈時 pos === slides.length 表示末尾的第 0 張副本）
const animating = ref(true)
const hover = ref(false)
let timer: ReturnType<typeof setInterval> | null = null
let snapTimer: ReturnType<typeof setTimeout> | undefined

const setup = computed(() => (props.value && props.value.setup) || {})
const position = computed(() => (props.value && props.value.position) || {})
// 動態資料的圖片：每行對映欄位的值，只保留可信地址（見 imageUrl.ts），按資料集順序
const dynamicSlides = ref<string[]>([])
const { registerLinkageTarget, setOptionsData } = useFlowChartData(props, (rows) => {
  dynamicSlides.value = rows
    .map((row: any) => toTrustedImageUrl(row && row.value))
    .filter((src) => src)
})
// 圖片列表：動態資料有可用地址時用它；否則按槽位順序取非空地址，全部為空時回退到本地預設圖
const slides = computed(() => {
  if (dynamicSlides.value.length) {
    return dynamicSlides.value
  }
  const result: string[] = []
  for (let i = 1; i <= SLIDER_IMAGE_COUNT; i++) {
    const src = setup.value['image' + i]
    if (typeof src === 'string' && src.trim()) {
      result.push(src.trim())
    }
  }
  return result.length ? result : SLIDER_DEFAULT_IMAGES
})
const slidesKey = computed(() => slides.value.join('|'))
const isVertical = computed(() => setup.value.tabDirection === 'vertical')
const selectorMode = computed(() => {
  const mode = setup.value.tabSelector
  return mode === 'dot' || mode === 'none' ? mode : 'number'
})
// 自動切換間隔（毫秒），最小 500
const interTime = computed(() => {
  const t = Number(setup.value.tabTime)
  return Number.isFinite(t) && t > 0 ? Math.max(500, t) : SLIDER_DEFAULT_INTERVAL
})
const delayTime = computed(() => Math.min(500, interTime.value / 2)) // 切換動畫時長（毫秒）
const isLoop = true // 固定迴圈輪播
const boxStyle = computed(() => {
  const p = position.value
  return {
    position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
    left: (Number(p.left) || 0) + 'px',
    top: (Number(p.top) || 0) + 'px',
    width: (Number(p.width) || 450) + 'px',
    height: (Number(p.height) || 230) + 'px',
    display: setup.value.hideLayer ? 'none' : 'block'
  }
})
// 迴圈時末尾追加第 0 張的副本，滾到副本後無動畫跳回開頭，實現無縫迴圈
const renderSlides = computed(() =>
  isLoop && slides.value.length > 1 ? slides.value.concat(slides.value[0]) : slides.value
)
const current = computed(() => (slides.value.length ? pos.value % slides.value.length : 0))
const ulStyle = computed(() => {
  const count = renderSlides.value.length || 1
  const transition = animating.value ? `transform ${delayTime.value}ms ease` : 'none'
  if (isVertical.value) {
    return {
      width: '100%',
      height: `${count * 100}%`,
      flexDirection: 'column' as const,
      transform: `translateY(${(-pos.value * 100) / count}%)`,
      transition
    }
  }
  return {
    width: `${count * 100}%`,
    height: '100%',
    transform: `translateX(${(-pos.value * 100) / count}%)`,
    transition
  }
})
const liStyle = computed(() => {
  const size = `${100 / (renderSlides.value.length || 1)}%`
  return isVertical.value ? { width: '100%', height: size } : { width: size, height: '100%' }
})

/** 停止自動輪播 */
function stopAuto() {
  if (timer) {
    clearInterval(timer)
  }
  timer = null
}

/** 開始自動輪播 */
function startAuto() {
  stopAuto()
  if (slides.value.length < 2) {
    return
  }
  timer = setInterval(() => {
    if (!hover.value) {
      next()
    }
  }, interTime.value)
}

/** 無動畫地跳到某個位置 */
async function jump(target: number) {
  animating.value = false
  pos.value = target
  await nextTick()
  // 讀取佈局以強制重新整理樣式，避免恢復 transition 時把“跳轉”也做成動畫
  if (list.value) {
    list.value.getBoundingClientRect()
  }
  animating.value = true
}

/** 滾動到指定位置 */
function go(target: number) {
  clearTimeout(snapTimer)
  animating.value = true
  pos.value = target
  // 滾到了末尾的副本：動畫結束後無動畫地跳回第 0 張
  if (isLoop && target >= slides.value.length) {
    snapTimer = setTimeout(() => jump(0), delayTime.value)
  }
}

/** 回到第一張並重新開始輪播 */
async function reset() {
  stopAuto()
  clearTimeout(snapTimer)
  await jump(0)
  startAuto()
}

/** 切換到下一張 */
function next() {
  const n = slides.value.length
  if (n < 2) {
    return
  }
  if (isLoop) {
    if (pos.value >= n) {
      return // 正在滾向副本，等待跳回
    }
    go(pos.value + 1)
  } else {
    go((pos.value + 1) % n)
  }
}

/** 切換到上一張 */
async function prev() {
  const n = slides.value.length
  if (n < 2) {
    return
  }
  if (pos.value <= 0) {
    if (isLoop) {
      await jump(n) // 先無動畫跳到末尾副本，再向前滾到最後一張
      go(n - 1)
    } else {
      go(n - 1)
    }
  } else {
    go(pos.value - 1)
  }
}

/** 切換到指定的一張 */
function goTo(index: number) {
  return go(index)
}

/** 配置變化（圖片列表、方向、輪播時間）：回到第一張並按新引數重新計時 */
watch(slidesKey, () => reset())
watch(isVertical, () => reset())
watch(interTime, () => startAuto())

setOptionsData()

/** 初始化 */
onMounted(() => {
  registerLinkageTarget() // 聯動-目標元件邏輯
  startAuto()
})

/** 解除安裝 */
onBeforeUnmount(() => {
  stopAuto()
  clearTimeout(snapTimer)
})
</script>

<template>
  <!-- 圖片輪播：選擇器（數字 / 圓點）、左右切換按鈕、自動播放、迴圈；圖片來自配置的槽位或資料集，方向、選擇器、輪播時間來自配置 -->
  <div
    class="slideBox relative overflow-hidden"
    :style="boxStyle"
    @mouseenter="hover = true"
    @mouseleave="hover = false"
  >
    <div class="relative z-0 h-full">
      <ul ref="list" class="m-0 flex list-none p-0" :style="ulStyle">
        <li v-for="(src, index) in renderSlides" :key="index" class="flex-none" :style="liStyle">
          <img :src="src" alt="" draggable="false" class="block h-full w-full object-cover" />
        </li>
      </ul>
    </div>
    <!-- 選擇器（數字 15px 方塊 / 圓點 10px / 不顯示）：當前頁紅底白字 -->
    <div
      v-if="selectorMode !== 'none'"
      class="absolute bottom-5px right-5px z-1 overflow-hidden"
      :class="selectorMode === 'dot' ? 'h-10px' : 'h-15px'"
    >
      <ul class="float-left overflow-hidden">
        <li
          v-for="(_src, index) in slides"
          :key="index"
          class="float-left !mr-2px cursor-pointer text-center leading-14px"
          :class="[
            selectorMode === 'dot' ? 'h-10px w-10px rounded-[50%]' : 'h-15px w-15px',
            current === index ? 'bg-[#f00] text-white' : 'bg-white'
          ]"
          @click="goTo(index)"
        >
          <template v-if="selectorMode === 'number'">{{ index + 1 }}</template>
        </li>
      </ul>
    </div>
    <a class="prev" :class="{ vertical: isVertical }" href="#" @click.prevent="prev"></a>
    <a class="next" :class="{ vertical: isVertical }" href="#" @click.prevent="next"></a>
  </div>
</template>

<style scoped lang="scss">
/* 前後切換按鈕：base64 雪碧圖，按 background-position 取左右箭頭；垂直輪播時旋轉並改到上下居中，作為一組保留在樣式裡 */
.slideBox .prev,
.slideBox .next {
  position: absolute;
  top: 50%;
  left: 3%;
  display: block;
  width: 32px;
  height: 40px;
  margin-top: -25px;
  background: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAOsAAAAgCAMAAADE+3+QAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAyJpVFh0WE1MOmNvbS5hZG9iZS54bXAAAAAAADw/eHBhY2tldCBiZWdpbj0i77u/IiBpZD0iVzVNME1wQ2VoaUh6cmVTek5UY3prYzlkIj8+IDx4OnhtcG1ldGEgeG1sbnM6eD0iYWRvYmU6bnM6bWV0YS8iIHg6eG1wdGs9IkFkb2JlIFhNUCBDb3JlIDUuMy1jMDExIDY2LjE0NTY2MSwgMjAxMi8wMi8wNi0xNDo1NjoyNyAgICAgICAgIj4gPHJkZjpSREYgeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIj4gPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9IiIgeG1sbnM6eG1wPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvIiB4bWxuczp4bXBNTT0iaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyIgeG1sbnM6c3RSZWY9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9zVHlwZS9SZXNvdXJjZVJlZiMiIHhtcDpDcmVhdG9yVG9vbD0iQWRvYmUgUGhvdG9zaG9wIENTNiAoV2luZG93cykiIHhtcE1NOkluc3RhbmNlSUQ9InhtcC5paWQ6MkYyNjE4RUVDRjgxMTFFMjk1ODhDQkIzNDg3MjdGNUEiIHhtcE1NOkRvY3VtZW50SUQ9InhtcC5kaWQ6MkYyNjE4RUZDRjgxMTFFMjk1ODhDQkIzNDg3MjdGNUEiPiA8eG1wTU06RGVyaXZlZEZyb20gc3RSZWY6aW5zdGFuY2VJRD0ieG1wLmlpZDoyRjI2MThFQ0NGODExMUUyOTU4OENCQjM0ODcyN0Y1QSIgc3RSZWY6ZG9jdW1lbnRJRD0ieG1wLmRpZDoyRjI2MThFRENGODExMUUyOTU4OENCQjM0ODcyN0Y1QSIvPiA8L3JkZjpEZXNjcmlwdGlvbj4gPC9yZGY6UkRGPiA8L3g6eG1wbWV0YT4gPD94cGFja2V0IGVuZD0iciI/PmLDzTcAAAAJUExURcHBwf///////wCiYf4AAAADdFJOU///ANfKDUEAAACjSURBVHja5JnRDUQhDMNM9h/6STfCgeKPsIBjhGgpnHPy7wLyYLUicC5IPJGtJfi5ngsSL1Q7AYgsW8QTV7YJJ6psFU1M2S6YiLJlLPFk21CiydaRaOT+7mKxhYOERDcuCBy+cheiJHBqHEYGqZzPug6d4aG7aajmDPUSQz3iUO8/9KYbeqsPzWCGZmtDM9OhWfjSH8fY31UuSMkT2UqET4ABAHo9NyVXKF5RAAAAAElFTkSuQmCC') -110px
    5px no-repeat;
  opacity: 0.5;
}

.slideBox .next {
  right: 3%;
  left: auto;
  background-position: 8px 5px;
}

.slideBox .prev:hover,
.slideBox .next:hover {
  opacity: 1;
}

/* 垂直輪播：箭頭轉 90 度，上一張在頂部中間、下一張在底部中間 */
.slideBox .prev.vertical,
.slideBox .next.vertical {
  left: 50%;
  margin-top: 0;
  margin-left: -16px;
  transform: rotate(90deg);
}

.slideBox .prev.vertical {
  top: 3%;
}

.slideBox .next.vertical {
  top: auto;
  right: auto;
  bottom: 3%;
}
</style>
