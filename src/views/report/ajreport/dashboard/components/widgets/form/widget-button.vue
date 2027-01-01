<!--
 * @Author: lide1202@hotmail.com
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   lide1202@hotmail.com
 * @Last Modified time: 2021-3-13 11:04:24
 !-->
<script lang="ts" setup>
import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetButton' })

const props = defineProps(widgetProps)
const { emitLinkage, registerLinkageTarget, objToOne } = useWidget(props, {
  setOptionsData,
  setFormData
})
const message = useMessage()

const formData = reactive<Record<string, any>>({}) // 要提交的參數列單

const transStyle = computed(() => objToOne(props.value))
const styleColor = computed(() => ({
  position: props.ispreview ? 'relative' : 'static',
  color: transStyle.value.color,
  text: transStyle.value.text || '按鈕',
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px',
  borderRadius: transStyle.value.isBorderRadius ? transStyle.value.borderRadius + 'px' : '0px',
  'text-align': transStyle.value.textAlign,
  'font-weight': transStyle.value.fontWeight || '600',
  'font-size': transStyle.value.fontSize + 'px' || '12px',
  'letter-spacing': transStyle.value.letterSpacing + 'em',
  'background-color': transStyle.value.backgroundColor || 'rgba(115,170,229,.5)',
  display:
    transStyle.value.hideLayer === undefined
      ? 'block'
      : transStyle.value.hideLayer
        ? 'none'
        : 'block'
}))

/** 被配成聯動目標時，登記要提交的引數（初始為空，即必填）；沒選按鈕引數的對映行不登記 */
function setFormData(paramConfig) {
  paramConfig.forEach((item) => {
    if (item.targetKey) {
      formData[item.targetKey] = ''
    }
  })
}

/** 條件是否缺失：null、undefined、空串算缺失，0、false 是有效值 */
function isMissing(value) {
  return value === null || value === undefined || value === ''
}

/** 點選：引數都填了才向聯動目標傳送整個表單 */
function click() {
  if (Object.keys(formData).some((key) => isMissing(formData[key]))) {
    message.error('請填寫所有必填欄位')
    return
  }
  // 傳送當前表單的副本；目標按各自的引數對映（按鈕引數 → 目標引數）取值
  emitLinkage({ ...formData }) // 聯動-源元件邏輯
}

/**
 * 聯動目標：把源元件傳來的值記到表單裡（按鈕引數）。只存在本元件，不寫回 props；
 * 源元件清空時傳來空值或 undefined，表單同步清空，點選時攔住
 */
function setOptionsData(e, paramsConfig) {
  paramsConfig.forEach((conf) => {
    if (conf.targetKey) {
      formData[conf.targetKey] = e ? e[conf.originKey] : undefined
    }
  })
  //這裡，button按鈕是要透過【按鈕】聯動觸發其他元件，本身沒有要展示的動態資料，所以無需執行 dynamicDataFn
}

/** 初始化 */
onMounted(() => {
  registerLinkageTarget() // 聯動-目標元件邏輯
})
</script>

<template>
  <div class="button">
    <ElButton
      :style="{
        position: styleColor.position,
        width: styleColor.width,
        height: styleColor.height,
        left: styleColor.left,
        right: styleColor.right,
        top: styleColor.top,
        color: styleColor.color,
        borderRadius: styleColor.borderRadius,
        'line-height': styleColor['line-height'],
        'text-align': styleColor['text-align'],
        'font-weight': styleColor['font-weight'],
        'font-size': styleColor['font-size'],
        'letter-spacing': styleColor['letter-spacing'],
        'background-color': styleColor['background-color'],
        display: styleColor.display
      }"
      @click="click"
    >
      {{ styleColor.text }}
    </ElButton>
  </div>
</template>
