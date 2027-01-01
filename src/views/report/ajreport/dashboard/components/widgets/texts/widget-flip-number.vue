<!--
 * 數字翻牌器：顯示一個數值，數值變化時變化的那幾位做一次翻牌動畫（CSS 3D 旋轉，首次顯示不翻）。
 * 參考競品 DataReport 的 FlipNumber（數值變化觸發翻牌，千分位和前字尾），按 AJ 現有元件結構自行實現：
 * 靜態資料為一個數值；動態資料沿用文字元件的取數約定（chartType widget-text，欄位用途「文字數字」），取第一行。
 * 格式化見 flipNumber.ts：支援小數位數、千分位、前字尾；空值、非數字顯示 --
 !-->
<script lang="ts" setup>
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

import { FLIP_NUMBER_EMPTY, formatFlipNumber, toFlipDecimals } from './flip-number'

defineOptions({ name: 'WidgetFlipNumber' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { optionsSetup, optionsData, styleObj, stopRefresh, loadDynamicData } = useWidget(props)

const ALIGN_MAP: Record<string, string> = {
  left: 'flex-start',
  center: 'center',
  right: 'flex-end'
}

const dynamicValue = ref<unknown>(null) // 動態資料最近一次取到的值；只在資料型別為動態資料時顯示

/** 當前顯示的原始值（未格式化）：按當前資料型別取靜態數值或動態取數結果，切到靜態後動態回撥寫入的值不顯示 */
const displayValue = computed(() =>
  optionsData.value.dataType === 'dynamicData' ? dynamicValue.value : optionsData.value.staticData
)

const text = computed(() =>
  formatFlipNumber(displayValue.value, {
    decimals: toFlipDecimals(optionsSetup.value.decimals),
    thousands: optionsSetup.value.thousands !== false
  })
) // 格式化後的數值文字（不含前字尾）

const chars = computed(() => text.value.split('')) // 拆成單個字元，數字放進翻牌，負號、逗號、小數點不加牌

const prefix = computed(() => optionsSetup.value.prefix || '') // 字首
const suffix = computed(() => optionsSetup.value.suffix || '') // 字尾
const accessibleText = computed(() => prefix.value + text.value + suffix.value) // 給輔助技術讀的完整數值：字首 + 數值 + 字尾

function isDigit(char: string) {
  return char >= '0' && char <= '9'
}

/**
 * 本次要翻牌的位置（從右往左的位置，同 v-for 的 key）。在渲染前（watch 預設 pre）按新舊文字算出，其餘位置的 Transition 關掉 CSS、直接替換：
 * 只在上一次已顯示有效數值、本次數值有變化時，對新舊都是數字且不同的位翻牌；首個有效值、空值佔位、負號逗號等符號不翻
 */
const flipKeys = ref(new Set<number>())
watch([displayValue, text], ([value, next], [prevValue, prev]) => {
  const keys = new Set<number>()
  if (prev !== FLIP_NUMBER_EMPTY && next !== FLIP_NUMBER_EMPTY && value !== prevValue) {
    for (let key = 1; key <= next.length; key++) {
      const nextChar = next[next.length - key]
      const prevChar = prev[prev.length - key]
      if (
        prevChar !== undefined &&
        nextChar !== prevChar &&
        isDigit(nextChar) &&
        isDigit(prevChar)
      ) {
        keys.add(key)
      }
    }
  }
  flipKeys.value = keys
})

/** 外層：useWidget 的容器樣式（預覽時絕對定位），再加字號、顏色、對齊 */
const boxStyle = computed(() => {
  const setup = optionsSetup.value
  return {
    ...styleObj.value,
    color: setup.color,
    fontSize: (Number(setup.fontSize) || 48) + 'px',
    fontWeight: setup.fontWeight,
    justifyContent: ALIGN_MAP[setup.textAlign] || 'center'
  }
})

const cardStyle = computed(() => ({ background: optionsSetup.value.cardBackground })) // 每張牌的背景

/** 資料解析：靜態數值由 displayValue 直接讀配置；動態資料立即取一次，預覽時按重新整理時間定時取數 */
function setOptionsData() {
  stopRefresh()
  const data = optionsData.value
  if (data.dataType !== 'dynamicData') {
    return
  }
  // 切到動態、還沒選資料集時沒有值，顯示空值佔位
  if (!data.dynamicData?.setCode) {
    dynamicValue.value = null
    return
  }
  // 文字取數結果為 [{ value }]（見 chartData.ts 的 textChartFn）；沒有行、未對映欄位時為空值
  loadDynamicData(data.dynamicData, Number(data.refreshTime) || 0, (res) => {
    dynamicValue.value = Array.isArray(res) && res.length > 0 ? res[0]?.value : null
  })
}

watch(
  () => props.value,
  () => setOptionsData(),
  { deep: true }
)

/** 初始化 */
onMounted(setOptionsData)
</script>

<template>
  <div class="flip-number" :style="boxStyle">
    <!-- 輔助技術只讀這一份完整數值；下面的前字尾、翻牌是裝飾 -->
    <span class="flip-number__sr">{{ accessibleText }}</span>
    <span v-if="prefix" class="flip-number__affix" aria-hidden="true">{{ prefix }}</span>
    <!-- 按從右往左的位置作 key：位數變化時個位、十位……仍對應同一張牌，只翻變了的位 -->
    <span
      v-for="(char, index) in chars"
      :key="chars.length - index"
      :class="isDigit(char) ? 'flip-number__card' : 'flip-number__symbol'"
      :style="isDigit(char) ? cardStyle : undefined"
      aria-hidden="true"
    >
      <Transition name="flip-number" :css="flipKeys.has(chars.length - index)">
        <span :key="char" class="flip-number__char">{{ char }}</span>
      </Transition>
    </span>
    <span v-if="suffix" class="flip-number__affix" aria-hidden="true">{{ suffix }}</span>
  </div>
</template>

<style scoped lang="scss">
.flip-number {
  display: flex;
  align-items: center;
  gap: 0.05em;
  width: 100%;
  height: 100%;
  overflow: hidden;
  line-height: 1.2;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  box-sizing: border-box;
}

.flip-number__affix {
  font-size: 0.6em;
}

// 只給輔助技術讀，不佔位、不可見
.flip-number__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.flip-number__card,
.flip-number__symbol {
  position: relative;
  display: inline-flex;
  justify-content: center;
  perspective: 4em;
}

// 牌寬按數字字寬收緊：預設 48px、520px 寬時 1,234,567.89元 約 400px，留有餘量
.flip-number__card {
  min-width: 0.7em;
  padding: 0.04em 0.06em;
  border-radius: 0.1em;
  box-shadow: inset 0 -1px 0 rgb(0 0 0 / 35%);
}

.flip-number__char {
  display: inline-block;
  backface-visibility: hidden;
}

// 翻牌：舊值向上翻走、新值從下方翻入；舊值離開期間絕對定位疊在新值上，牌寬不跳
.flip-number-enter-active,
.flip-number-leave-active {
  transition:
    transform 0.45s ease,
    opacity 0.45s ease;
}

.flip-number-leave-active {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.flip-number-enter-from {
  opacity: 0;
  transform: rotateX(-90deg);
}

.flip-number-leave-to {
  opacity: 0;
  transform: rotateX(90deg);
}

@media (prefers-reduced-motion: reduce) {
  .flip-number-enter-active,
  .flip-number-leave-active {
    transition: none;
  }
}
</style>
