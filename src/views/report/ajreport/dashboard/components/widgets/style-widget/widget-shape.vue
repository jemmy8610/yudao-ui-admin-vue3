<!--
  基礎圖形（上游 I4LRQA）：矩形、圓形（橢圓）、直線、箭頭，線型實線 / 虛線 / 點線，填充色、線條色可配置。
  SVG 按元件畫素尺寸畫（viewBox 同寬高），拉伸元件時線寬、虛線間隔不變形；直線、箭頭沿元件水平中線，用「角度」旋轉
-->
<script lang="ts" setup>
defineOptions({ name: 'WidgetShape' })

const props = withDefaults(
  defineProps<{
    value?: Record<string, any>
    ispreview?: boolean
    widgetIndex?: number
  }>(),
  {
    widgetIndex: 0
  }
)

const SHAPE_TYPES = ['rect', 'circle', 'line', 'arrow'] // 圖形型別：rect 矩形、circle 圓形、line 直線、arrow 箭頭；未知值按矩形
const DASH = { solid: undefined, dashed: [4, 3], dotted: [1, 2] } // 線型對應的 stroke-dasharray（按線寬的倍數）

/** 轉成不小於 min 的數字，否則取 fallback */
function toNumber(value: unknown, fallback: number, min = 0) {
  const n = Number(value)
  return Number.isFinite(n) && n >= min ? n : fallback
}

const size = computed(() => ({
  width: toNumber(props.value!.position.width, 200, 1),
  height: toNumber(props.value!.position.height, 120, 1)
}))

const shape = computed(() => {
  const setup = props.value!.setup || {}
  const type = SHAPE_TYPES.includes(setup.shapeType) ? setup.shapeType : 'rect'
  const isLine = type === 'line' || type === 'arrow'
  return {
    type,
    // 直線、箭頭沒有填充；矩形、圓形的填充色可設為透明（只要邊框）
    fill: isLine ? 'none' : setup.fillColor || 'transparent',
    stroke: setup.strokeColor || '#00BAFF',
    strokeWidth: toNumber(setup.strokeWidth, 2),
    lineStyle: setup.lineStyle in DASH ? setup.lineStyle : 'solid',
    radius: type === 'rect' ? toNumber(setup.borderRadius, 0) : 0,
    rotate: toNumber(setup.rotate, 0, -360),
    arrowBoth: !!setup.arrowBoth
  }
})

const inset = computed(() => shape.value.strokeWidth / 2) // 線條在圖形內側畫滿：邊框不被裁掉一半
const arrowSize = 4
const lineStart = computed(() =>
  shape.value.type === 'arrow' && shape.value.arrowBoth
    ? shape.value.strokeWidth * arrowSize * 0.8
    : 0
) // 直線、箭頭兩端留出箭頭長度，箭頭尖端不出元件
const lineEnd = computed(
  () =>
    size.value.width -
    (shape.value.type === 'arrow' ? shape.value.strokeWidth * arrowSize * 0.8 : 0)
)
const paint = computed(() => {
  const { fill, stroke, strokeWidth, lineStyle } = shape.value
  const dash = DASH[lineStyle]
  return {
    fill,
    stroke: strokeWidth > 0 ? stroke : 'none',
    'stroke-width': strokeWidth,
    'stroke-dasharray': dash ? dash.map((n) => n * Math.max(strokeWidth, 1)).join(' ') : undefined,
    'stroke-linecap': (lineStyle === 'dotted' ? 'round' : 'butt') as 'round' | 'butt'
  }
})
// 同一大屏可有多個箭頭：marker 的 id 按元件區分
const markerId = computed(
  () => 'aj-shape-arrow-' + (props.value!.setup?.widgetId || 'w' + props.widgetIndex)
)

const styleObj = computed(() => {
  const position = props.value!.position
  return {
    position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
    width: size.value.width + 'px',
    height: size.value.height + 'px',
    left: position.left + 'px',
    top: position.top + 'px'
  }
})
</script>

<template>
  <!-- 預覽裡不攔截滑鼠：圖形疊在圖表上時不擋住下面元件的點選、懸浮提示；設計器裡照常選中、拖動 -->
  <div :style="styleObj" :class="ispreview ? 'pointer-events-none' : ''" :data-shape="shape.type">
    <svg
      class="block overflow-visible"
      :width="size.width"
      :height="size.height"
      :viewBox="`0 0 ${size.width} ${size.height}`"
      :style="{ transform: `rotate(${shape.rotate}deg)` }"
    >
      <defs v-if="shape.type === 'arrow'">
        <!-- 箭頭大小隨線寬；顏色同線條色 -->
        <marker
          :id="markerId"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerUnits="strokeWidth"
          :markerWidth="arrowSize"
          :markerHeight="arrowSize"
          orient="auto-start-reverse"
        >
          <path d="M 0 0 L 10 5 L 0 10 z" :fill="shape.stroke" />
        </marker>
      </defs>
      <rect
        v-if="shape.type === 'rect'"
        :x="inset"
        :y="inset"
        :width="Math.max(size.width - shape.strokeWidth, 0)"
        :height="Math.max(size.height - shape.strokeWidth, 0)"
        :rx="shape.radius"
        :ry="shape.radius"
        v-bind="paint"
      />
      <ellipse
        v-else-if="shape.type === 'circle'"
        :cx="size.width / 2"
        :cy="size.height / 2"
        :rx="Math.max(size.width / 2 - inset, 0)"
        :ry="Math.max(size.height / 2 - inset, 0)"
        v-bind="paint"
      />
      <line
        v-else
        :x1="lineStart"
        :y1="size.height / 2"
        :x2="lineEnd"
        :y2="size.height / 2"
        v-bind="paint"
        fill="none"
        :marker-end="shape.type === 'arrow' ? `url(#${markerId})` : undefined"
        :marker-start="shape.type === 'arrow' && shape.arrowBoth ? `url(#${markerId})` : undefined"
      />
    </svg>
  </div>
</template>
