<!--
 * 一維碼：把一段文字畫成 CODE128 條碼，用宿主已安裝的 JsBarcode 畫成 SVG。
 * 資料同二維碼：靜態資料為一段文字；動態資料沿用文字元件的取數約定（chartType widget-text，欄位用途「文字數字」），取第一行。
 * 條碼按元件寬度鋪滿、條高隨元件高度，文字和留白隨之縮放（見 barcode.ts）。
 * 內容為空或有 CODE128 不支援的字元時清掉條碼、顯示提示，不報錯
 !-->
<script lang="ts" setup>
import JsBarcode from 'jsbarcode'

import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

import { toQrcodeText } from './qrcode'
import { fitBarHeight, isCode128Text } from './barcode'

defineOptions({ name: 'WidgetBarcode' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { optionsSetup, optionsData, optionsStyle, styleObj, stopRefresh, loadDynamicData } =
  useWidget(props)

const REF_BAR_HEIGHT = 100 // 先按這個條高畫一次，量出文字、留白佔的高度後再按元件高度畫

const svgRef = ref<SVGSVGElement>()
const dynamicValue = ref<unknown>(null) // 動態資料最近一次取到的值；只在資料型別為動態資料時顯示
const tip = ref('') // 不能畫條碼時的提示

/** 條碼內容：按當前資料型別取靜態文字或動態取數結果（字串原樣保留前導零），切到靜態後動態回撥寫入的值不顯示 */
const text = computed(() =>
  toQrcodeText(
    optionsData.value.dataType === 'dynamicData' ? dynamicValue.value : optionsData.value.staticData
  )
)

/** 傳給 JsBarcode 的配置：線條顏色、條碼底色、左右留白（掃碼要求的靜區；上下固定 4）、是否顯示文字、文字大小 */
const barcodeOptions = computed(() => {
  const setup = optionsSetup.value
  const margin = Number(setup.margin)
  const fontSize = Number(setup.fontSize)
  return {
    format: 'CODE128',
    width: 2,
    margin: Number.isFinite(margin) ? Math.min(Math.max(Math.trunc(margin), 0), 50) : 20,
    marginTop: 4,
    marginBottom: 4,
    displayValue: setup.displayValue !== false,
    fontSize: fontSize > 0 ? fontSize : 20,
    lineColor: setup.lineColor || '#000000',
    background: setup.barcodeBackground || '#FFFFFF'
  }
})

/** 畫條碼：每次先清空，內容為空、不支援或 JsBarcode 判定無效時不留上一次的條碼 */
function renderBarcode() {
  const svg = svgRef.value
  if (!svg) {
    return
  }
  svg.replaceChildren()
  if (!text.value) {
    tip.value = '暫無條碼內容'
    return
  }
  if (!isCode128Text(text.value)) {
    tip.value = '含有不支援的字元，條碼只支援英文、數字和常用符號'
    return
  }
  let valid = true
  const options = { ...barcodeOptions.value, valid: (result: boolean) => (valid = result) }
  JsBarcode(svg, text.value, { ...options, height: REF_BAR_HEIGHT })
  // 無效時 JsBarcode 只回撥不畫，上面已清空
  if (!valid) {
    tip.value = '無法生成條碼'
    return
  }
  const height = fitBarHeight(
    Number(optionsStyle.value.width),
    Number(optionsStyle.value.height),
    parseFloat(svg.getAttribute('width') || ''),
    parseFloat(svg.getAttribute('height') || ''),
    REF_BAR_HEIGHT
  )
  JsBarcode(svg, text.value, { ...options, height })
  tip.value = ''
}

watch([text, barcodeOptions, () => optionsStyle.value.width, () => optionsStyle.value.height], () =>
  renderBarcode()
)

/** 資料解析：靜態文字由 text 直接讀配置；動態資料立即取一次，預覽時按重新整理時間定時取數 */
function setOptionsData() {
  stopRefresh()
  const data = optionsData.value
  if (data.dataType !== 'dynamicData') {
    return
  }
  // 切到動態、還沒選資料集時沒有值，顯示空內容提示
  if (!data.dynamicData?.setCode) {
    dynamicValue.value = null
    return
  }
  // 文字取數結果為 [{ value }]（見 chartData.ts 的 textChartFn）；沒有行、未對映欄位時為空值
  loadDynamicData(data.dynamicData, Number(data.refreshTime) || 0, (res) => {
    dynamicValue.value = Array.isArray(res) && res.length > 0 ? res[0]?.value : null
  })
}

/** 只在資料配置變化時重新取數：設計器裡拖動、縮放（座標變化）不重複請求 */
watch(optionsData, () => setOptionsData(), { deep: true })

/** 初始化 */
onMounted(() => {
  renderBarcode()
  setOptionsData()
})
</script>

<template>
  <div class="flex items-center justify-center overflow-hidden" :style="styleObj">
    <svg v-show="!tip" ref="svgRef" class="block h-full w-full" />
    <span v-if="tip" class="px-8px text-center text-14px text-[#8a96a3]">{{ tip }}</span>
  </div>
</template>
