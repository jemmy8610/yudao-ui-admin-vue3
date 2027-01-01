<!--
 * 二維碼：把一段文字或連結畫成二維碼，複用宿主的 Qrcode 元件（components/Qrcode）。
 * 靜態資料為一段文字；動態資料沿用文字元件的取數約定（chartType widget-text，欄位用途「文字數字」），取第一行。
 * 二維碼按元件寬、高中較小的一邊畫成正方形並居中；顏色換算見 qrcode.ts。內容為空、過長或顏色無效時顯示提示，不報錯
 !-->
<script lang="ts" setup>
import type { QRCodeErrorCorrectionLevel } from 'qrcode'
import { Qrcode } from '@/components/Qrcode'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

import { toQrcodeColor, toQrcodeText } from './qrcode'

defineOptions({ name: 'WidgetQrcode' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { optionsSetup, optionsData, optionsStyle, styleObj, stopRefresh, loadDynamicData } =
  useWidget(props)

const ERROR_LEVELS: QRCodeErrorCorrectionLevel[] = ['L', 'M', 'Q', 'H'] // 容錯級別：auto 時由宿主 Qrcode 按內容長度自動選擇

const dynamicValue = ref<unknown>(null) // 動態資料最近一次取到的值；只在資料型別為動態資料時顯示
const failed = ref(false) // 生成失敗（內容超出二維碼容量、顏色無效等）

/** 二維碼內容：按當前資料型別取靜態文字或動態取數結果，切到靜態後動態回撥寫入的值不顯示 */
const text = computed(() =>
  toQrcodeText(
    optionsData.value.dataType === 'dynamicData' ? dynamicValue.value : optionsData.value.staticData
  )
)

const size = computed(() =>
  Math.max(
    Math.floor(
      Math.min(Number(optionsStyle.value.width) || 0, Number(optionsStyle.value.height) || 0)
    ),
    16
  )
) // 二維碼邊長：元件寬、高中較小的一邊，至少 16

const qrOptions = computed(() => {
  const setup = optionsSetup.value
  const margin = Number(setup.margin)
  const level = ERROR_LEVELS.find((item) => item === setup.errorLevel)
  return {
    margin: Number.isFinite(margin) ? Math.min(Math.max(Math.trunc(margin), 0), 10) : 1,
    color: {
      dark: toQrcodeColor(setup.foreground, '#000000ff'),
      light: toQrcodeColor(setup.qrBackground, '#ffffffff')
    },
    ...(level ? { errorCorrectionLevel: level } : {})
  }
}) // 傳給 qrcode 庫的配置：前景色、底色、留白（模組數）、容錯級別

/** 內容、配置變化後重新嘗試生成 */
watch([text, qrOptions], () => {
  failed.value = false
})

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
onMounted(setOptionsData)
</script>

<template>
  <div class="flex items-center justify-center overflow-hidden" :style="styleObj">
    <Qrcode
      v-if="text && !failed"
      :text="text"
      :width="size"
      :options="qrOptions"
      @error="failed = true"
    />
    <span v-else class="px-8px text-center text-14px text-[#8a96a3]">
      {{ failed ? '內容過長或配置無效，無法生成二維碼' : '暫無二維碼內容' }}
    </span>
  </div>
</template>
