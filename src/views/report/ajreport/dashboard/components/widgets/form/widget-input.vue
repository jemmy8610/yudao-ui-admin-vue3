<script lang="ts" setup>
import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

/**
 * 輸入框。
 *
 * 走「元件聯動」機制（同下拉框）：按 change（回車或失去焦點）向配置的目標元件發 {value: 輸入內容, label: 輸入內容}，
 * 目標元件按「引數對映」重新取數。
 */
defineOptions({ name: 'WidgetInput' })

const props = defineProps(widgetProps)
const { optionsSetup, optionsStyle, allComponentLinkage, emitLinkage } = useWidget(props)

const inputValue = ref('')

const styleObj = computed(() => {
  const fontSize = Number(optionsSetup.value.fontSize)
  return {
    position: props.ispreview ? 'absolute' : 'static',
    width: optionsStyle.value.width + 'px',
    height: optionsStyle.value.height + 'px',
    left: optionsStyle.value.left + 'px',
    top: optionsStyle.value.top + 'px',
    background: optionsSetup.value.select_background,
    color: optionsSetup.value.select_color,
    fontSize: (fontSize > 0 ? fontSize : 16) + 'px'
  }
})

const placeholder = computed(() => {
  const text = optionsSetup.value.placeholder
  return text === undefined || text === null ? '請輸入內容' : text
})

/** 預設值轉成輸入框的文字 */
function toInputText(val) {
  return val === undefined || val === null ? '' : String(val)
}

/** 回車或失去焦點：有聯動配置時向目標元件傳送 {value, label} */
function change(val) {
  // 聯動-源元件邏輯；設計器裡沒有聯動配置（只在檢視器/分享頁注入），此時只是普通輸入
  const linkage = allComponentLinkage.value && allComponentLinkage.value[props.widgetIndex]
  if (!linkage || !linkage.linkageArr || !linkage.linkageArr.length) {
    return
  }
  emitLinkage({ value: val, label: val })
}

/** 預設值變化時同步到輸入框（設計器裡改配置立即可見） */
watch(
  () => optionsSetup.value.defaultValue,
  (val) => {
    inputValue.value = toInputText(val)
  }
)

/** 初始化 */
onMounted(() => {
  inputValue.value = toInputText(optionsSetup.value.defaultValue)
})
</script>

<template>
  <ElInput
    class="widget-input"
    :style="styleObj"
    v-model="inputValue"
    :placeholder="placeholder"
    @change="change"
  />
</template>

<style scoped lang="scss">
.widget-input {
  :deep(.el-input__wrapper) {
    height: 100%;
    color: inherit;
    background: inherit;
  }

  :deep(.el-input__inner) {
    height: 100%;
    font-size: inherit;
    color: inherit;

    &::placeholder {
      color: inherit;
      opacity: 0.6;
    }
  }
}
</style>
