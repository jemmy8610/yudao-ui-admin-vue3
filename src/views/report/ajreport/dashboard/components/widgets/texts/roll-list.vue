<!--
  表格元件 widgetTable 的表體滾動：父元件在預設插槽裡渲染 <li> 列表（上迴圈時末尾追加前 vis 行的副本，下迴圈時開頭加上最後 vis 行的副本），
  本元件負責可視視窗（vis 行高）和 transform 動畫，解除安裝時清理定時器。
  options（widgetTable 傳入）：
    autoPlay  是否自動播放（isRoll）
    effect    top（上滾動，到底後回到開頭）/ topLoop（上迴圈滾動，無縫）/
              bottom（下滾動：從最後幾行開始向下滾，滾到開頭後回到最後幾行）/ bottomLoop（下迴圈滾動：從第一行開始，上一行從頂部進入，無縫）/
              smooth（連續平滑滾動：逐幀上移，末尾同上迴圈有前 vis 行的副本，滾到副本時無縫接回開頭）
    interTime 每次滾動的間隔毫秒，預設 2500
    delayTime 每次滾動動畫的時長毫秒，預設 500
    scroll    每次滾動的行數，預設 1
    speed     連續平滑滾動的速度（畫素/秒），預設 30；平滑滾動不用 interTime、delayTime、scroll
    vis       可視行數，預設 1
    idleEnd   行數不超過可視行數（不滾動）時，仍按滾動間隔發出 end；預設不發
    pauseOnHover 滑鼠懸停時暫停，預設 true（舊大屏沒有該項同此）；false 時懸停照常滾動
    fillShort 連續平滑滾動時行數不足一屏也滾動：父元件按行迴圈補足（見 widgetTable rollList），視窗固定 vis 行高；預設 false 同原來不滾動
  暫停與繼續：懸停（pauseOnHover）、標籤頁切到後臺（document.hidden）、父元件呼叫 pause() 時真實暫停——
    平滑滾動取消 requestAnimationFrame，繼續時從當前偏移、以新的時間起點接著滾，不補暫停期間的距離；
    其餘方式在暫停期間跳過間隔裡的這一步。根元素 data-roll-state 為 running / paused / idle，便於檢查
  事件 end：滾完一輪（迴圈滾動回到起點、上/下滾動顯示過最後/最前幾行之後），父元件據此在一輪結束時重新整理或翻頁
-->
<script lang="ts" setup>
defineOptions({ name: 'RollList' })

const props = withDefaults(
  defineProps<{
    options?: Record<string, any>
    count?: number // 原始列表行數（不含 loop 追加的副本）
    rowHeight?: string // 單行高度（CSS 值，如 50px）
  }>(),
  {
    options: () => ({}),
    count: 0,
    rowHeight: '50px'
  }
)

const emit = defineEmits<{ end: [] }>()

const list = ref<HTMLElement>()
const index = ref(0) // 當前頁序號
const offset = ref(0) // 當前 translateY 的畫素偏移（正數，向上）
const animating = ref(true)
const hover = ref(false)
const pageHidden = ref(typeof document !== 'undefined' && document.hidden)
const manualPaused = ref(false) // 父元件呼叫 pause()、resume()
let timer: ReturnType<typeof setInterval> | null = null
let snapTimer: ReturnType<typeof setTimeout> | null = null
let frame: number | null = null // 連續平滑滾動的 requestAnimationFrame

const vis = computed(() => Number(props.options.vis) || 1)
const step = computed(() => Number(props.options.scroll) || 1)
const interTime = computed(() => Number(props.options.interTime) || 2500)
const delayTime = computed(() => {
  const raw = props.options.delayTime
  const t = Number(raw)
  return raw === undefined || raw === null || raw === '' || !(t >= 0) ? 500 : t
})
const isLoop = computed(
  () => props.options.effect === 'topLoop' || props.options.effect === 'bottomLoop'
)
const isSmooth = computed(() => props.options.effect === 'smooth')
const speed = computed(() => {
  const value = Number(props.options.speed)
  return value > 0 ? value : 30
})
// 下滾動、下迴圈滾動：內容向下移動，上面的行從頂部進入
const isDown = computed(
  () => props.options.effect === 'bottom' || props.options.effect === 'bottomLoop'
)
let downPos = 0 // 下滾動、下迴圈滾動時視窗頂端的 li 序號
// 下迴圈滾動：上次發出 end 以來（或開始以來）滾過的行數，滿 count 行即每一行都經過了視窗，才算滾完一輪
let downMoved = 0
const fillShort = computed(
  () => isSmooth.value && !!props.options.fillShort && props.count > 0 && props.count <= vis.value
) // 平滑滾動且行數不足一屏時補足滾動（見 options.fillShort）
const canRoll = computed(
  () => !!props.options.autoPlay && (props.count > vis.value || fillShort.value)
)
const paused = computed(
  () =>
    (props.options.pauseOnHover !== false && hover.value) || pageHidden.value || manualPaused.value
) // 是否暫停：懸停（可關）、標籤頁在後臺、父元件暫停
const rollState = computed(() =>
  canRoll.value || idleEnd.value ? (paused.value ? 'paused' : 'running') : 'idle'
)
// 不滾動時仍按間隔發 end（見 options.idleEnd）：行數少於可視行數時一輪就是停留一個間隔
const idleEnd = computed(
  () => !!props.options.autoPlay && !!props.options.idleEnd && !canRoll.value && props.count > 0
)
const bdStyle = computed(() => ({
  height: `calc(${fillShort.value ? vis.value : Math.min(props.count || 1, vis.value)} * ${props.rowHeight})`
}))
const ulStyle = computed(() =>
  isSmooth.value
    ? { transform: `translate3d(0, ${-offset.value}px, 0)`, willChange: 'transform' }
    : {
        transform: `translateY(${-offset.value}px)`,
        transition: animating.value ? `transform ${delayTime.value}ms ease` : 'none'
      }
)

/** 停止滾動 */
function stop() {
  if (timer) {
    clearInterval(timer)
  }
  if (snapTimer) {
    clearTimeout(snapTimer)
  }
  if (frame !== null) {
    cancelAnimationFrame(frame)
  }
  timer = null
  snapTimer = null
  frame = null
}

/**
 * 連續平滑滾動：每幀按速度和實際經過的時間上移（單幀最多按 100ms 算，主執行緒卡頓後不跳一大段）；
 * 移到第 n 個 li（第 0 行的副本）的位置時減去這一段高度，畫面不變、接回開頭，併發出 end。
 * 暫停時（見 paused）取消幀回撥，繼續時重新呼叫，從當前偏移、以新的時間起點接著滾
 */
function startSmooth() {
  if (frame !== null) {
    cancelAnimationFrame(frame)
  }
  frame = null
  if (paused.value) {
    return
  }
  let last = performance.now()
  const step = (now: number) => {
    const elapsed = Math.min(Math.max(now - last, 0), 100)
    last = now
    const n = props.count
    const seam = (list.value?.children[n] as HTMLElement | undefined)?.offsetTop || 0
    let next = offset.value + (speed.value * elapsed) / 1000
    if (seam > 0 && next >= seam) {
      next -= seam
      emit('end')
    }
    offset.value = next
    frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
}

/** 暫停、繼續：平滑滾動停止、恢復幀回撥；其餘方式由 tick 按 paused 跳過 */
watch(paused, (value) => {
  if (!isSmooth.value || !running) {
    return
  }
  if (value) {
    if (frame !== null) {
      cancelAnimationFrame(frame)
    }
    frame = null
  } else {
    startSmooth()
  }
})

/** 記錄頁面是否在後臺 */
function handleVisibility() {
  pageHidden.value = document.hidden
}

/** 父元件暫停滾動（如外部控制），與懸停、後臺暫停疊加 */
function pause() {
  manualPaused.value = true
}

/** 父元件繼續滾動；仍在懸停或後臺時等它們結束 */
function resume() {
  manualPaused.value = false
}

/** 滾動到第 pos 個 li 的位置 */
function moveTo(pos: number) {
  const li = list.value && (list.value.children[pos] as HTMLElement | undefined)
  animating.value = true
  offset.value = li ? li.offsetTop : 0
}

/** 無動畫回到開頭 */
async function snapToStart() {
  animating.value = false
  offset.value = 0
  index.value = 0
  await nextTick()
  // 讀取佈局以強制重新整理樣式，避免恢復 transition 時把“跳回”也做成動畫
  if (list.value) {
    list.value.getBoundingClientRect()
  }
  animating.value = true
}

/**
 * 本步動畫結束（delayTime 後）再做接縫跳轉 jump，done 時發 end。
 * 等待期間 snapTimer 非空，tick 跳過（不推進、不重排），滾動間隔短於動畫時長時接縫和 end 也不會被下一步取消；
 * 等待中 stop（解除安裝）後不再發 end
 */
function afterAnimation(jump: (() => Promise<void>) | null, done: boolean) {
  const id = setTimeout(async () => {
    if (jump) {
      await jump()
    }
    if (snapTimer !== id) {
      return
    }
    snapTimer = null
    if (done) {
      emit('end')
    }
  }, delayTime.value)
  snapTimer = id
}

/** 無動畫地把視窗頂端放到第 pos 個 li */
async function jumpTo(pos: number) {
  animating.value = false
  downPos = pos
  const li = list.value && (list.value.children[pos] as HTMLElement | undefined)
  offset.value = li ? li.offsetTop : 0
  await nextTick()
  if (list.value) {
    list.value.getBoundingClientRect()
  }
  animating.value = true
}

/**
 * 起始位置：下迴圈滾動時開頭有最後 vis 行的副本（行數多於可視行數時父元件才加），視窗從第一行（第 vis 個 li）開始；
 * 下滾動且會滾動時從最後幾行開始；其餘從頂端開始
 */
function startPos() {
  const n = props.count
  if (isDown.value && isLoop.value && n > vis.value) {
    return vis.value
  }
  if (isDown.value && !isLoop.value && canRoll.value) {
    return n - vis.value
  }
  return 0
}

/** 下滾動、下迴圈滾動的一步 */
function tickDown() {
  const n = props.count
  if (isLoop.value) {
    const prev = downPos
    downPos = Math.max(0, downPos - step.value)
    moveTo(downPos)
    // 起始視窗是前 vis 行，第一次到環縫時只經過了最後 vis 行，中間的行還沒出現過：
    // 不按環縫、按滾過的行數判斷，滿 count 行（回到起始的前 vis 行）才發 end
    downMoved += prev - downPos
    const seam = downPos === 0
    const done = downMoved >= n
    if (done) {
      downMoved -= n
    }
    // 開頭的副本與最後 vis 行相同：動畫結束後無動畫地跳到對應的原行，實現無縫迴圈
    if (seam || done) {
      afterAnimation(seam ? () => jumpTo(n) : null, done)
    }
  } else if (downPos === 0) {
    emit('end') // 最前幾行已顯示過一個間隔，這一輪結束，回到最後幾行
    downPos = n - vis.value
    moveTo(downPos)
  } else {
    downPos = Math.max(0, downPos - step.value)
    moveTo(downPos)
  }
}

/** 滾動一步 */
function tick() {
  if (paused.value || snapTimer) {
    return // 暫停時（懸停、後臺、父元件暫停）跳過這一步；接縫跳轉、滾完 end 等本步動畫結束（見 afterAnimation）
  }
  const n = props.count
  if (isDown.value) {
    tickDown()
  } else if (isLoop.value) {
    index.value += 1
    let pos = index.value * step.value
    if (pos >= n) {
      pos = n // 第 n 個 li 是第 0 行的副本，滾到這裡視覺上與開頭一致
    }
    moveTo(pos)
    // 動畫結束後無動畫地跳回開頭，實現無縫迴圈；回到開頭即滾完一輪
    if (pos === n) {
      afterAnimation(snapToStart, true)
    }
  } else {
    const maxPos = n - vis.value
    const pages = Math.ceil(maxPos / step.value) + 1
    if (index.value === pages - 1) {
      emit('end') // 最後幾行已顯示過一個間隔，這一輪結束；之後照常回到開頭
    }
    index.value = (index.value + 1) % pages
    moveTo(Math.min(index.value * step.value, maxPos))
  }
}

let running = false // 已開始滾動（平滑滾動暫停後據此繼續）

/** 開始滾動 */
function start() {
  stop()
  if (idleEnd.value) {
    timer = setInterval(() => !paused.value && emit('end'), interTime.value)
    return
  }
  if (!canRoll.value) {
    return
  }
  running = true
  if (isSmooth.value) {
    startSmooth()
    return
  }
  timer = setInterval(tick, interTime.value)
}

/** 初始化 */
onMounted(async () => {
  document.addEventListener('visibilitychange', handleVisibility)
  const pos = startPos()
  if (pos) {
    await nextTick()
    await jumpTo(pos)
  }
  start()
})

/** 解除安裝 */
onBeforeUnmount(() => {
  running = false
  document.removeEventListener('visibilitychange', handleVisibility)
  stop()
})

defineExpose({ pause, resume })
</script>

<template>
  <div
    class="relative overflow-hidden"
    :data-roll-state="rollState"
    @mouseenter="hover = true"
    @mouseleave="hover = false"
  >
    <slot name="head"></slot>
    <div class="relative w-full overflow-hidden" :style="bdStyle">
      <ul ref="list" class="m-0 list-none p-0" :style="ulStyle">
        <slot></slot>
      </ul>
    </div>
  </div>
</template>
