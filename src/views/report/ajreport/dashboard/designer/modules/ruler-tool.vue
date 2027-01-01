<!--
 * @Descripttion: 替代 vue-ruler-tool：上、左標尺 + 從標尺拖出的水平/垂直輔助線
 *   屬性：v-model（modelValue，輔助線陣列 [{ type: 'h' | 'v', site }]）、visible（可 v-model:visible）、position、isHotKey、
 *        isScaleRevise、contentLayout、parent、stepLength
 *   插槽：default（被標尺包裹的內容）
 *   行為對齊 vue-ruler-tool 1.2.4：從標尺按下滑鼠拖出輔助線；拖動已有輔助線；拖回標尺區域刪除；按 R 鍵顯示、隱藏標尺。
 *   說明：刻度數字由本元件用 innerHTML 寫入（設計器的 initVueRulerTool 也會按大屏尺寸重寫），
 *   不用 v-for 渲染，避免和外部重寫 DOM 衝突。
-->
<script lang="ts" setup>
import { isTextEditingTarget } from '../utils'
defineOptions({ name: 'RulerTool' })

const props = defineProps({
  // 規定元素的定位型別
  position: {
    type: String as PropType<'absolute' | 'fixed' | 'relative' | 'static' | 'inherit'>,
    default: 'relative',
    validator: (val: string) =>
      ['absolute', 'fixed', 'relative', 'static', 'inherit'].indexOf(val) !== -1
  },
  // 熱鍵開關
  isHotKey: {
    type: Boolean,
    default: true
  },
  // 刻度修正（根據 content 進行刻度重置）
  isScaleRevise: {
    type: Boolean,
    default: false
  },
  // 預置參考線：{ type: 'h', site: 50 }, { type: 'v', site: 180 }
  modelValue: {
    type: Array as PropType<any[]>,
    default: () => []
  },
  // 內容部分佈局
  contentLayout: {
    type: Object,
    default: () => ({ top: 0, left: 0 })
  },
  // 以父元素的大小作為標尺大小
  parent: {
    type: Boolean,
    default: false
  },
  visible: {
    type: Boolean,
    default: true
  },
  // 步長
  stepLength: {
    type: Number,
    default: 50,
    validator: (val: number) => val % 10 === 0
  }
})
const emit = defineEmits<{
  'update:modelValue': [cloneList: any]
  'update:visible': [rulerToggle: boolean]
}>()

const SIZE = 17 // 標尺寬（高）度，輔助線位置要加上它
const R_KEY_CODE = 82 // 快捷鍵 R：顯示、隱藏標尺

const wrapperRef = ref<HTMLElement>()
const horizontalRulerRef = ref<HTMLElement>()
const verticalRulerRef = ref<HTMLElement>()
const contentRef = ref<HTMLElement>()

const leftTop = ref(18) // 內容左上填充
const windowWidth = ref(0) // 視窗寬度
const windowHeight = ref(0) // 視窗高度
const isDrag = ref(false)
const horizontalDottedLeft = ref(-999) // 水平虛線位置
const verticalDottedTop = ref(-999) // 垂直虛線位置
const rulerToggle = ref(true) // 標尺輔助線顯示開關

// 以下不參與渲染
let xScale: { id: number }[] = [] // 水平刻度
let yScale: { id: number }[] = [] // 垂直刻度
let topSpacing = 0 // 標尺與視窗上間距
let leftSpacing = 0 // 標尺與視窗左間距
let dragFlag = '' // 拖動開始標記，可能值 x（從水平標尺開始拖動）、y（從垂直標尺開始拖動）、h、v（拖動已有的線）
let rulerWidth = 0 // 垂直標尺的寬度
let rulerHeight = 0 // 水平標尺的高度
let dragLineId = '' // 被移動線的 ID

const wrapperStyle = computed(() => ({
  width: windowWidth.value + 'px',
  height: windowHeight.value + 'px',
  position: props.position
}))

const contentStyle = computed(() => ({
  left: props.contentLayout.left + 'px',
  top: props.contentLayout.top + 'px',
  padding: leftTop.value + 'px 0px 0px ' + leftTop.value + 'px'
}))

const lineList = computed(() => {
  let hCount = 0
  let vCount = 0
  return (props.modelValue || []).map((item) => {
    const isH = item.type === 'h'
    return {
      id: `${item.type}_${isH ? hCount++ : vCount++}`,
      type: item.type,
      title: item.site.toFixed(2) + 'px',
      [isH ? 'top' : 'left']: item.site / (props.stepLength / 50) + SIZE
    }
  })
})

watch(
  () => props.visible,
  (visible) => {
    rulerToggle.value = visible
  },
  { immediate: true }
)

/** 初始化標尺 */
function init() {
  box()
  scaleCalc()
  renderScale()
}

/** 視窗尺寸變化時重新生成標尺 */
function windowResize() {
  xScale = []
  yScale = []
  init()
}

/** 把刻度數字寫進上、左標尺（innerHTML：外部也會重寫這兩個節點） */
function renderScale() {
  const h = horizontalRulerRef.value
  const v = verticalRulerRef.value
  if (h) {
    h.innerHTML = xScale
      .map((item, index) => `<span class="n" style="left: ${index * 50 + 2}px;">${item.id}</span>`)
      .join('')
  }
  if (v) {
    v.innerHTML = yScale
      .map((item, index) => `<span class="n" style="top: ${index * 50 + 2}px;">${item.id}</span>`)
      .join('')
  }
}

/** 參考線的位置樣式 */
function getLineStyle({ type, top, left }: { type: string; top?: number; left?: number }) {
  return type === 'h' ? { top: top + 'px' } : { left: left + 'px' }
}

/** 拖動參考線 */
function handleDragLine({ type, id }) {
  return type === 'h' ? dragHorizontalLine(id) : dragVerticalLine(id)
}

/** 獲取視窗寬與高 */
function box() {
  if (props.isScaleRevise) {
    // 根據內容部分進行刻度修正
    const content = contentRef.value!
    getCalcRevise(xScale, content.offsetLeft)
    getCalcRevise(yScale, content.offsetTop)
  }
  if (props.parent) {
    const style = window.getComputedStyle(wrapperRef.value!.parentNode as Element, null)
    windowWidth.value = parseInt(style.getPropertyValue('width'), 10)
    windowHeight.value = parseInt(style.getPropertyValue('height'), 10)
  } else {
    windowWidth.value = document.documentElement.clientWidth - leftSpacing
    windowHeight.value = document.documentElement.clientHeight - topSpacing
  }
  rulerWidth = verticalRulerRef.value!.clientWidth
  rulerHeight = horizontalRulerRef.value!.clientHeight
  setSpacing()
}

/** 記錄標尺相對頁面的偏移 */
function setSpacing() {
  const h = horizontalRulerRef.value
  const v = verticalRulerRef.value
  if (!h || !v) {
    return
  }
  topSpacing = h.getBoundingClientRect().y
  leftSpacing = v.getBoundingClientRect().x
}

/** 計算刻度 */
function scaleCalc() {
  getCalc(xScale, windowWidth.value)
  getCalc(yScale, windowHeight.value)
}

/** 獲取刻度方法 */
function getCalc(array, length) {
  for (let i = 0; i < (length * props.stepLength) / 50; i += props.stepLength) {
    if (i % props.stepLength === 0) {
      array.push({ id: i })
    }
  }
}

/** 獲取矯正刻度方法 */
function getCalcRevise(array, length) {
  for (let i = 0; i < length; i += 1) {
    if (i % props.stepLength === 0 && i + props.stepLength <= length) {
      array.push({ id: i })
    }
  }
}

/** 生成一個參考線 */
function newLine(val) {
  isDrag.value = true
  dragFlag = val
}

/** 虛線移動 */
function dottedLineMove(event: MouseEvent) {
  if (!isDrag.value) {
    return
  }
  setSpacing()
  switch (dragFlag) {
    case 'x':
    case 'h':
      verticalDottedTop.value = event.pageY - topSpacing
      break
    case 'y':
    case 'v':
      horizontalDottedLeft.value = event.pageX - leftSpacing
      break
    default:
      break
  }
}

/** 虛線鬆開 */
function dottedLineUp(event: MouseEvent) {
  setSpacing()
  if (isDrag.value) {
    isDrag.value = false
    const cloneList = JSON.parse(JSON.stringify(props.modelValue || []))
    switch (dragFlag) {
      case 'x':
        cloneList.push({
          type: 'h',
          site: (event.pageY - topSpacing - SIZE) * (props.stepLength / 50)
        })
        emit('update:modelValue', cloneList)
        break
      case 'y':
        cloneList.push({
          type: 'v',
          site: (event.pageX - leftSpacing - SIZE) * (props.stepLength / 50)
        })
        emit('update:modelValue', cloneList)
        break
      case 'h':
        dragCalc(cloneList, event.pageY, topSpacing, rulerHeight, 'h')
        emit('update:modelValue', cloneList)
        break
      case 'v':
        dragCalc(cloneList, event.pageX, leftSpacing, rulerWidth, 'v')
        emit('update:modelValue', cloneList)
        break
      default:
        break
    }
    verticalDottedTop.value = horizontalDottedLeft.value = -10
  }
}

/** 拖動已有的線：拖回標尺區域則移到不可見位置（等於刪除），否則更新位置 */
function dragCalc(list, page, spacing, ruler, type) {
  let index
  lineList.value.forEach((item, i) => {
    if (item.id === dragLineId) {
      index = i
    }
  })
  if (index === undefined) {
    return
  }
  if (page - spacing < ruler) {
    list.splice(index, 1, {
      type,
      site: -600
    })
  } else {
    list.splice(index, 1, {
      type,
      site: (page - spacing - SIZE) * (props.stepLength / 50)
    })
  }
}

/** 水平標尺處按下滑鼠 */
function horizontalDragRuler() {
  newLine('x')
}

/** 垂直標尺處按下滑鼠 */
function verticalDragRuler() {
  newLine('y')
}

/** 水平線處按下滑鼠 */
function dragHorizontalLine(id) {
  isDrag.value = true
  dragFlag = 'h'
  dragLineId = id
}

/** 垂直線處按下滑鼠 */
function dragVerticalLine(id) {
  isDrag.value = true
  dragFlag = 'v'
  dragLineId = id
}

/**
 * 鍵盤事件：R 鍵顯示、隱藏標尺（在輸入框裡打字、輸入法組字、帶修飾鍵時不觸發）。
 * 選中元件後焦點在它的隱藏輸入框上（方向鍵微呼叫），按畫布處理，R 照常生效（判斷見 utils/shortcuts.ts）
 */
function keyboard(event: KeyboardEvent) {
  if (!props.isHotKey) {
    return
  }
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) {
    return
  }
  if (isTextEditingTarget(event.target)) {
    return
  }
  if (event.keyCode === R_KEY_CODE) {
    rulerToggle.value = !rulerToggle.value
    emit('update:visible', rulerToggle.value)
    leftTop.value = rulerToggle.value ? 18 : 0
  }
}

/** 初始化 */
onMounted(() => {
  document.addEventListener('mousemove', dottedLineMove, false)
  document.addEventListener('mouseup', dottedLineUp, false)
  document.addEventListener('keyup', keyboard, false)
  init()
  window.addEventListener('resize', windowResize, false)
})

/** 解除安裝 */
onBeforeUnmount(() => {
  document.removeEventListener('mousemove', dottedLineMove, false)
  document.removeEventListener('mouseup', dottedLineUp, false)
  document.removeEventListener('keyup', keyboard, false)
  window.removeEventListener('resize', windowResize, false)
})
</script>

<template>
  <div ref="wrapperRef" :style="wrapperStyle" class="vue-ruler-wrapper" @selectstart.prevent>
    <section v-show="rulerToggle">
      <div ref="horizontalRulerRef" class="vue-ruler-h" @mousedown.stop="horizontalDragRuler"></div>
      <div ref="verticalRulerRef" class="vue-ruler-v" @mousedown.stop="verticalDragRuler"></div>
      <div :style="{ top: verticalDottedTop + 'px' }" class="vue-ruler-ref-dot-h"></div>
      <div :style="{ left: horizontalDottedLeft + 'px' }" class="vue-ruler-ref-dot-v"></div>
      <div
        v-for="item in lineList"
        :key="item.id"
        :title="item.title"
        :style="getLineStyle(item)"
        :class="`vue-ruler-ref-line-${item.type}`"
        @mousedown="handleDragLine(item)"
      ></div>
    </section>
    <div ref="contentRef" class="vue-ruler-content" :style="contentStyle">
      <slot></slot>
    </div>
    <div v-show="isDrag" class="vue-ruler-content-mask"></div>
  </div>
</template>

<style lang="scss">
.aj-dashboard-designer {
  .vue-ruler {
    &-wrapper {
      top: 0;
      left: 0;
      z-index: 999;
      overflow: hidden;
      user-select: none;
    }

    &-h,
    &-v,
    &-ref-line-v,
    &-ref-line-h,
    &-ref-dot-h,
    &-ref-dot-v {
      position: absolute;
      top: 0;
      left: 0;
      z-index: 999;
      overflow: hidden;
    }

    &-h {
      left: 18px;
      width: 100%;
      height: 18px;
      background: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADIAAAASCAMAAAAuTX21AAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAAlQTFRFMzMzAAAA////BqjYlAAAACNJREFUeNpiYCAdMDKRCka1jGoBA2JZZGshiaCXFpIBQIABAAplBkCmQpujAAAAAElFTkSuQmCC')
        repeat-x; /* ./image/ruler_h.png */

      opacity: 0.6;
    }

    &-v {
      top: 18px;
      width: 18px;
      height: 100%;
      background: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABIAAAAyCAMAAABmvHtTAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAAlQTFRFMzMzAAAA////BqjYlAAAACBJREFUeNpiYGBEBwwMTGiAakI0NX7U9aOuHyGuBwgwAH6bBkAR6jkzAAAAAElFTkSuQmCC')
        repeat-y; /* ./image/ruler_v.png */

      opacity: 0.6;
    }

    &-v .n,
    &-h .n {
      position: absolute;
      font:
        10px/1 Arial,
        sans-serif;
      color: #333;
      cursor: default;
    }

    &-v .n {
      left: 3px;
      width: 8px;
      overflow-wrap: break-word;
    }

    &-h .n {
      top: 1px;
    }

    &-ref-line-v,
    &-ref-line-h,
    &-ref-dot-h,
    &-ref-dot-v {
      z-index: 998;
    }

    &-ref-line-h {
      width: 100%;
      height: 3px;
      cursor: n-resize; /* url(./image/cur_move_h.cur), move */
      background: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAABCAMAAADU3h9xAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAAZQTFRFSv//AAAAH8VRuAAAAA5JREFUeNpiYIACgAADAAAJAAE0lmO3AAAAAElFTkSuQmCC')
        repeat-x left center; /* ./image/line_h.png */
    }

    &-ref-line-v {
      width: 3px;
      height: 100%;
      _height: 9999px;
      cursor: w-resize; /* url(./image/cur_move_v.cur), move */
      background: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAICAMAAAAPxGVzAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAAZQTFRFSv//AAAAH8VRuAAAAA5JREFUeNpiYEAFAAEGAAAQAAGePof9AAAAAElFTkSuQmCC')
        repeat-y center top; /* ./image/line_v.png */
    }

    &-ref-dot-h {
      top: -10px;
      width: 100%;
      height: 3px;
      cursor: n-resize; /* url(./image/cur_move_h.cur), move */
      background: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAMAAABFaP0WAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAAZQTFRFf39/////F3PnHQAAAAJ0Uk5T/wDltzBKAAAAEElEQVR42mJgYGRgZAQIMAAADQAExkizYQAAAABJRU5ErkJggg==')
        repeat-x left 1px; /* ./image/line_dot.png */
    }

    &-ref-dot-v {
      left: -10px;
      width: 3px;
      height: 100%;
      _height: 9999px;
      cursor: w-resize; /* url(./image/cur_move_v.cur), move */
      background: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAMAAABFaP0WAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAAZQTFRFf39/////F3PnHQAAAAJ0Uk5T/wDltzBKAAAAEElEQVR42mJgYGRgZAQIMAAADQAExkizYQAAAABJRU5ErkJggg==')
        repeat-y 1px top; /* ./image/line_dot.png */
    }

    &-content {
      position: absolute;
      z-index: 997;
    }

    &-content-mask {
      position: absolute;
      z-index: 998;
      width: 100%;
      height: 100%;
      background: transparent;
    }
  }
}
</style>
