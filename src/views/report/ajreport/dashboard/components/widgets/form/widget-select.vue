<script lang="ts" setup>
import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

import AnjiSelect from './anji-select.vue'

defineOptions({ name: 'WidgetSelect' })

const props = defineProps(widgetProps)
const {
  optionsSetup,
  optionsData,
  optionsStyle,
  emitLinkage,
  registerLinkageTarget,
  queryEchartsData,
  startRefresh,
  stopRefresh
} = useWidget(props, { setOptionsData })

const selectValue = ref('')
const options = ref<any>({})
const model = ref('1')

const styleObj = computed(() => ({
  position: props.ispreview ? 'absolute' : 'static',
  width: optionsStyle.value.width + 'px',
  height: optionsStyle.value.height + 'px',
  left: optionsStyle.value.left + 'px',
  top: optionsStyle.value.top + 'px',
  background: optionsSetup.value.select_background,
  color: optionsSetup.value.select_color
}))

const placeholder = computed(() => optionsSetup.value.select_text)

const EMPTY_LINKAGE_MESSAGE = { label: '', value: '' } // 清空時發給聯動目標的空值（下拉框傳送的鍵為 label、value）

/** 選中後向聯動目標傳送所選的選項；清空時傳送空值，下游（含收條件的按鈕）同步清掉 */
function change(val, item) {
  const cleared = val === undefined || val === null || val === ''
  emitLinkage(cleared ? EMPTY_LINKAGE_MESSAGE : item) // 聯動-源元件邏輯
}

// 聯動收到的取數引數，只儲存在本元件執行時：不寫回 props，避免觸發配置 watch 再取一次數；
// 之後配置變化、定時重新整理取數時繼續疊加最新的聯動條件
const linkageContextData: Record<string, any> = {}

/** 取數引數：配置的 dynamicData，contextData 疊加聯動收到的值（只覆蓋已有的鍵） */
function getDynamicData() {
  const dynamicData = optionsData.value.dynamicData
  if (!dynamicData) {
    return dynamicData
  }
  const contextData = { ...dynamicData.contextData }
  Object.keys(linkageContextData).forEach((key) => {
    if (key in contextData) {
      contextData[key] = linkageContextData[key]
    }
  })
  return { ...dynamicData, contextData }
}

/** 聯動目標：按源元件傳來的引數重新取選項，並清空已選的值 */
function setOptionsData(e, paramsConfig) {
  const data = optionsData.value
  if (data.dataType === 'staticData') {
    return
  }
  if (e && paramsConfig) {
    paramsConfig.forEach((conf) => {
      if (conf.targetKey) {
        linkageContextData[conf.targetKey] = e[conf.originKey]
      }
    })
  }
  stopRefresh()
  // 選項換了，原來選中的值不再有效；之前有選中值時同時通知下游清空
  const hadValue = selectValue.value !== '' && selectValue.value != null
  selectValue.value = ''
  if (hadValue) {
    emitLinkage(EMPTY_LINKAGE_MESSAGE)
  }
  dynamicDataFn(getDynamicData(), data.refreshTime)
}

/** 按配置取預設值、展示方式和選項 */
function setOptions() {
  selectValue.value = optionsSetup.value.defaultValue
  model.value = optionsSetup.value.model
  if (optionsData.value.dataType === 'staticData') {
    options.value = optionsData.value.staticData
  } else {
    dynamicDataFn(getDynamicData(), optionsData.value.refreshTime)
  }
}

/** 動態資料：預覽時立即取一次並按重新整理時間定時重新整理，設計器裡只取一次 */
function dynamicDataFn(val, refreshTime) {
  if (!val) {
    return
  }
  getEchartData(val)
  if (props.ispreview) {
    startRefresh(() => getEchartData(val), refreshTime)
  }
}

/** 查詢下拉選項 */
async function getEchartData(val) {
  options.value = await queryEchartsData(val)
}

watch(
  () => props.value,
  () => setOptions(),
  { deep: true }
)

/** 初始化 */
onMounted(() => {
  setOptions()
  registerLinkageTarget() // 聯動-目標元件邏輯
})
</script>

<template>
  <ElRadioGroup
    class="el-radio-button-custom"
    v-model="selectValue"
    size="default"
    :style="styleObj"
    @change="
      (val) =>
        change(
          val,
          options.find((item) => item.value === val)
        )
    "
    v-if="model === '2'"
  >
    <ElRadioButton v-for="item in options" :key="item.value" :value="item.value">
      {{ item.label }}
    </ElRadioButton>
  </ElRadioGroup>
  <anji-select
    v-else
    class="select"
    :style="styleObj"
    :placeholder="placeholder"
    v-model:value="selectValue"
    :localOptions="options"
    label="label"
    option="value"
    @change="change"
  />
</template>

<style scoped lang="scss">
.select {
  :deep(.el-select) {
    height: 100%;

    .el-select__wrapper {
      height: 100%;
      color: inherit;
      background: inherit;
    }

    .el-select__placeholder {
      font-family: sans-serif;
      font-size: 16px;
      font-weight: normal;
      color: inherit;
    }

    .el-select__selected-item {
      color: inherit;
    }
  }
}

.el-radio-button-custom {
  display: flex;
  flex-direction: row;

  :deep(.el-radio-button) {
    height: 100% !important;
    flex: 1;
  }

  :deep(.el-radio-button__inner) {
    display: flex;
    width: 100% !important;
    height: 100% !important;
    padding: 0 !important;
    font-size: 16px;
    color: inherit;
    background: inherit;
    flex-direction: row;
    align-items: center;
    justify-content: center;
  }

  :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
    color: #fff !important;
    background-color: #40a0ffb3 !important;
    border: 1px solid #fff !important;
  }
}
</style>
