<!--
 * @Author: Devli
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   qianlishi
 * @Last Modified time: 2022-3-14 14:04:24
 !-->
<script lang="ts" setup>
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'
import { looseEqual } from '@/views/report/ajreport/utils'

defineOptions({ name: 'WidgetText' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const {
  optionsSetup,
  optionsData,
  optionsStyle,
  registerLinkageTarget,
  stopRefresh,
  loadDynamicData
} = useWidget(props, { setOptionsData })

const currentDataValue = ref<any>(null) // 動態資料當前值，用於條件判斷
const dynamicText = ref<any>(null) // 動態資料取回的文字
const hasDynamicText = ref(false) // 是否已拿到動態文字；動態值本身可能就是 null，不能拿 dynamicText 判斷。配置變化時清掉，回到配置裡的文字，等重新取數

// 樣式只取配置（setup）和座標（position），座標在後、同名時優先，同原來的順序；不含資料（data），靜態資料裡的同名鍵不影響樣式
const transStyle = computed(() => ({ ...optionsSetup.value, ...optionsStyle.value }))

/** 當前資料來源是否為動態資料：只有動態資料才用取數結果（文字、條件判斷的值） */
const isDynamicData = computed(() => optionsData.value.dataType === 'dynamicData')

/** 拖入元件時 data.staticData 的初值（見 widget-text.ts）；已儲存的報表大多是這個值，按未配置處理 */
const DEFAULT_STATIC_DATA = '文字框'

/**
 * 生效的靜態資料：資料型別為靜態資料，且 staticData 不是 undefined、null、空串或初值時生效，0、false 照常顯示；
 * 不生效時為 undefined，仍顯示「文字內容」，只配置了文字內容的原報表不變。
 * 從 optionsData 取：objToOne 會把物件值拆散
 */
const staticData = computed(() => {
  const data = optionsData.value
  const value = data.staticData
  if (data.dataType !== 'staticData' || value === undefined || value === null) {
    return undefined
  }
  return value === '' || value === DEFAULT_STATIC_DATA ? undefined : value
})

/** 配置的文字：靜態資料生效時取它（物件、陣列按 JSON 文字），否則取「文字內容」；有拼接內容時追加在後面 */
const configText = computed(() => {
  const value = staticData.value
  const text =
    value === undefined
      ? transStyle.value.text
      : typeof value === 'object'
        ? JSON.stringify(value)
        : value
  return transStyle.value.joinText === '' || transStyle.value.joinText === undefined
    ? text
    : text + transStyle.value.joinText
})

const styleColor = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  color: transStyle.value.color,
  'font-weight': transStyle.value.fontWeight,
  // 當前資料來源是動態資料時才顯示取數結果；切到靜態後，切換前尚未返回的動態取數不覆蓋配置的文字
  text: isDynamicData.value && hasDynamicText.value ? dynamicText.value : configText.value,
  'font-size': transStyle.value.fontSize + 'px',
  'letter-spacing': transStyle.value.letterSpacing + 'em',
  background: transStyle.value.background,
  'text-align': transStyle.value.textAlign,
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px',
  whiteSpace: transStyle.value.whiteSpace ? 'pre-line' : 'normal',
  lineHeight: transStyle.value.lineHeight + 'px',
  borderColor: transStyle.value.borderColor,
  borderWidth: transStyle.value.borderWidth + 'px',
  borderStyle: transStyle.value.borderStyle,
  borderRadius: transStyle.value.borderRadius + 'px'
}))

/** 根據條件應用樣式 */
function getConditionalStyle() {
  const setup = optionsSetup.value || {}

  // 獲取資料值（可能是數字或字串）：動態資料取當前取數值，靜態資料取生效的靜態資料
  const value = isDynamicData.value ? currentDataValue.value : staticData.value

  // 如果未啟用條件樣式或無當前資料值，返回空物件
  if (!setup.useCondition || value === null || value === undefined) {
    return {}
  }
  const conditionValue = setup.conditionValue

  // 如果條件值為空，對於包含條件應特殊處理
  if (conditionValue === '' || conditionValue === undefined || conditionValue === null) {
    // 對於包含條件，空條件值不應該匹配任何內容
    if (setup.conditionOperator === 'includes') {
      return {}
    }
  }

  // 執行條件判斷
  let conditionMet = false

  switch (setup.conditionOperator) {
    case '>':
      conditionMet = Number(value) > Number(conditionValue)
      break
    case '<':
      conditionMet = Number(value) < Number(conditionValue)
      break
    case '=':
    case '==':
      conditionMet = looseEqual(value, conditionValue) // 使用非嚴格相等（同 ==）
      break
    case '>=':
      conditionMet = Number(value) >= Number(conditionValue)
      break
    case '<=':
      conditionMet = Number(value) <= Number(conditionValue)
      break
    case 'includes':
      // 確保非空條件，空字串不應該匹配任何內容
      conditionMet = conditionValue !== '' && String(value).includes(conditionValue)
      break
    default:
      conditionMet = false
  }

  // 如果條件滿足，應用條件樣式
  if (conditionMet) {
    return {
      color: setup.conditionTextColor || undefined,
      background: setup.conditionBgColor || undefined,
      'font-weight': setup.conditionFontWeight || undefined,
      'font-style': setup.conditionFontStyle || undefined
    }
  }

  return {}
}

// 合併基礎樣式和條件樣式
const computedStyleColor = computed(() => ({
  ...styleColor.value,
  ...getConditionalStyle()
}))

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

/** 資料解析；也是聯動目標收到訊息時的處理 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先幹掉上一次的定時任務，避免多跑
  if (e && paramsConfig) {
    paramsConfig.forEach((conf) => {
      if (conf.targetKey) {
        linkageContextData[conf.targetKey] = e[conf.originKey]
      }
    })
  }
  if (optionsData.value.dataType === 'dynamicData') {
    loadDynamicData(getDynamicData(), optionsData.value.refreshTime, (res) => {
      // 資料集無行時回到配置裡的文字，不保留上一次的結果：如聯動源清空後，按空條件查不到資料，不能仍顯示之前選中項的文字。
      // 同時避免 res[0] 為 undefined 拋 TypeError
      if (!res || res.length === 0) {
        currentDataValue.value = null
        hasDynamicText.value = false
        return
      }
      // 儲存當前資料值用於條件判斷
      currentDataValue.value = res[0].value
      dynamicText.value =
        optionsSetup.value.joinText === undefined || optionsSetup.value.joinText === ''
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
  <div class="wh-full overflow-hidden" :style="computedStyleColor">{{ styleColor.text }}</div>
</template>
