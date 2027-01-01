<script lang="ts" setup>
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetMarquee' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const {
  optionsSetup,
  optionsData,
  objToOne,
  registerLinkageTarget,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })

const dynamicText = ref<any>(null) // 動態資料取回的文字
const hasDynamicText = ref(false) // 是否已拿到動態文字；動態值本身可能就是 null，不能拿 dynamicText 判斷。配置變化時清掉，回到配置裡的文字，等重新取數

const transStyle = computed(() => objToOne(props.value))
const styleColor = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  color: transStyle.value.color,
  'font-weight': transStyle.value.fontWeight,
  text: hasDynamicText.value
    ? dynamicText.value
    : transStyle.value.joinText === ''
      ? transStyle.value.text
      : transStyle.value.text + transStyle.value.joinText,
  'font-size': transStyle.value.fontSize + 'px',
  'letter-spacing': transStyle.value.letterSpacing + 'em',
  background: transStyle.value.background,
  'text-align': transStyle.value.textAlign,
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px',
  // 模板讀 direction，但配置裡沒有這一項，保持 undefined，即 marquee 預設的向左滾動
  direction: undefined,
  marqueeSet: transStyle.value.marqueeSet,
  styleColor: transStyle.value.marqueeQuit
}))

/** 資料解析；也是聯動目標收到訊息時的處理 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先幹掉上一次的定時任務，避免多跑
  const dynamicData = mapLinkageParams(e, paramsConfig)
  if (optionsData.value.dataType === 'dynamicData') {
    loadDynamicData(dynamicData, optionsData.value.refreshTime, (res) => {
      // 資料集無行（或欄位對映尚未完成）時不處理，避免 res[0] 為 undefined 拋 TypeError
      if (!res || res.length === 0) {
        return
      }
      dynamicText.value =
        optionsSetup.value.joinText === ''
          ? res[0].value
          : res[0].value + optionsSetup.value.joinText
      hasDynamicText.value = true
    })
  }
}

watch(
  () => props.value,
  () => {
    hasDynamicText.value = false
    setOptionsData()
  },
  { deep: true }
)

/** 初始化 */
onMounted(() => {
  registerLinkageTarget() // 聯動-目標元件邏輯
  setOptionsData()
})
</script>

<template>
  <div class="wh-full overflow-hidden" :style="styleColor">
    <component :is="'marquee'" behavior="" :direction="styleColor.direction">
      {{ styleColor.text }}
    </component>
  </div>
</template>
