<script lang="ts" setup>
import type { AjFieldMappingItem } from '@/views/report/ajreport/dashboard/components/core/data/field-mapping'

import { getDataSetByCode, getSimpleDataSetList } from '@/api/report/ajreport/data-set'
import { CHART_PROPERTY_DICT } from '@/views/report/ajreport/dashboard/designer/utils'
import { PENDING_DATA_APPLIERS_KEY } from '@/views/report/ajreport/dashboard/designer/composables/use-persist'
import {
  FIELD_MAPPING_CHART_TYPES,
  normalizeFieldMapping
} from '@/views/report/ajreport/dashboard/components/core/data/field-mapping'
import { cloneDeep } from '@/utils'

defineOptions({ name: 'DynamicComponents' })

const props = defineProps({
  chartType: String,
  dictKey: String,
  formData: [Object, String] as PropType<any>
})
const emit = defineEmits<{
  'update:formData': [value: Record<string, any>]
  change: [value: Record<string, any>]
}>()

const dataSetValue = ref('')
const dataSet = ref<any[]>([])
const userNameList = ref<any[]>([])
const sampleFields = ref<string[]>([]) // 樣例欄位：結果樣例第一行的欄位名，供選擇圖表屬性
const chartProperties = ref<Record<string, any>>({})
// 元件級欄位顯示名（原欄位名 → 顯示名），點「重新整理」時隨取數配置儲存為 dynamicData.fieldMapping；用陣列存，欄位名為 constructor 等也不受原型影響
const fieldAliases = ref<AjFieldMappingItem[]>([])
const showFieldMapping = computed(() => FIELD_MAPPING_CHART_TYPES.has(props.chartType || '')) // 圖上會顯示欄位名的元件才提供欄位顯示名（見 FIELD_MAPPING_CHART_TYPES）
// 正在按當前元件的配置回顯（等資料集列表、引數、欄位返回）：期間面板還不屬於當前元件，「重新整理」和換資料集不可用
const echoing = ref(false)
// 面板上引數、欄位、欄位用途所屬的資料集編碼：同一元件換資料集後，新資料集的引數和欄位回填前（或取失敗時）與選中的不一致，
// 「重新整理」不可用，不會把新資料集和上一個資料集的欄位對映一起提交
const loadedSetCode = ref('')
// 使用者在面板上改了資料集、引數或欄位用途、還沒點「重新整理」：儲存大屏時先按「重新整理」同樣回傳（見 applyPending）。
// 回顯時清除，回顯不算修改
const dirty = ref(false)

const setCode = computed(() => {
  let code = ''
  dataSet.value.forEach((el) => {
    if (el.id == dataSetValue.value) {
      code = el.code
    }
  })
  return code
}) // 當前選中資料集的編碼

/** 載入資料集精簡列表 */
async function loadDataSet() {
  try {
    dataSet.value = await getSimpleDataSetList()
  } catch {
    // 失敗時宿主請求封裝已提示，下拉框保持原樣
  }
}

/** 選擇資料集，載入它的引數和欄位 */
async function selectDataSet() {
  // 宿主按 setCode 取資料集（get-by-code 只返回最少欄位：引數、欄位名集合）
  const owner = props.formData
  const code = setCode.value
  let data
  try {
    data = await getDataSetByCode(code)
  } catch {
    return // 失敗時宿主請求封裝已提示，引數和欄位保持原樣（仍屬於原資料集，「重新整理」不可用，重選資料集即可）
  }
  // 返回前已選中其他元件、或本元件又換了資料集：結果不屬於當前面板，丟棄，由當前元件、當前資料集的請求回填
  if (owner !== props.formData || code !== setCode.value) {
    return
  }
  userNameList.value = data.dataSetParams || []
  sampleFields.value = data.sampleFields || []
  // 欄位用途：新資料集裡仍有的同名欄位保留，沒有的清理；下拉顯示直接讀取數、儲存用的 chartProperties（見 getProperty）。
  // 以 chartProperties 為準：顯式清空的欄位已從中刪除，切換後仍為空；
  // 只取原始物件的自有鍵：繼承的 constructor 等不算對映，響應式代理讀 hasOwnProperty 會拿到 Vue 的方法
  const current = toRaw(chartProperties.value)
  const properties = {}
  sampleFields.value.forEach((field) => {
    if (Object.prototype.hasOwnProperty.call(current, field)) {
      properties[field] = current[field]
    }
  })
  chartProperties.value = properties
  // 欄位顯示名同理：新資料集裡仍有的欄位保留
  fieldAliases.value = fieldAliases.value.filter((item) => sampleFields.value.includes(item.field))
  loadedSetCode.value = code
}

/** 使用者在下拉框裡換了資料集 */
function handleDataSetChange() {
  dirty.value = true
  selectDataSet()
}

/** 點「重新整理」：把資料集、引數和欄位用途回傳 */
function saveDataBtn() {
  dirty.value = false
  const contextData = {}
  for (let i = 0; i < userNameList.value.length; i++) {
    // 引數值沿用原來去掉首尾空格的約定，只在提交時去一次；數字、布林等非字串原樣
    const sampleValue = userNameList.value[i].sampleValue
    contextData[userNameList.value[i].name] =
      typeof sampleValue === 'string' ? sampleValue.trim() : sampleValue
  }
  const value: Record<string, any> = {
    chartType: props.chartType,
    setCode: setCode.value,
    // 普通的欄位字典（複製原始物件），並標記不再被父級轉成響應式：欄位名恰為 hasOwnProperty 時，
    // 經響應式代理讀取、序列化會拿到 Vue 的方法，重新整理、儲存的 JSON 裡該欄位會丟失
    chartProperties: markRaw({ ...toRaw(chartProperties.value) }),
    contextData
  }
  // 欄位顯示名：有對映時才寫，沒有對映的元件儲存的結構與原來相同
  const fieldMapping = showFieldMapping.value ? normalizeFieldMapping(fieldAliases.value) : []
  if (fieldMapping.length) {
    value.fieldMapping = fieldMapping
  }
  emit('update:formData', value)
  emit('change', value)
}

/**
 * 欄位用途下拉的顯示值：只讀 chartProperties 的自有鍵。欄位名恰為 constructor 時不讀到繼承的函式；
 * 恰為 hasOwnProperty 時響應式代理返回的是 Vue 的方法，故讀原始物件，用 in 讓模板跟隨該欄位的增刪改
 */
function getProperty(field: string) {
  const current = toRaw(chartProperties.value)
  return field in chartProperties.value && Object.prototype.hasOwnProperty.call(current, field)
    ? current[field]
    : undefined
}

/**
 * 標量取數（chartType widget-text：文字、跑馬燈、翻牌器、二維碼、儀表盤）只顯示一個欄位：多個對映時取數按最後一個生效，
 * 面板上卻同時顯示多個，所以選了另一個欄位就替換舊對映。已儲存的多對映照舊回顯、按原口徑取數，重新選擇後才變為單個
 */
const isSingleField = computed(() => props.chartType === 'widget-text')

/** 設定欄位的圖表用途 */
function selectParams(val, key) {
  dirty.value = true
  if (!val) {
    delete chartProperties.value[key]
  } else if (isSingleField.value) {
    chartProperties.value = { [key]: val }
  } else {
    chartProperties.value[key] = val
  }
}

/** 欄位顯示名輸入框的值 */
function getAlias(field: string) {
  return fieldAliases.value.find((item) => item.field === field)?.alias || ''
}

/** 改欄位顯示名：清空時去掉這條對映（按原欄位名顯示） */
function setAlias(field: string, alias: string) {
  dirty.value = true
  const rest = fieldAliases.value.filter((item) => item.field !== field)
  fieldAliases.value = alias ? [...rest, { field, alias }] : rest
}

/** 欄位用途的字典型別 */
function getDictKey() {
  return props.dictKey == null ? 'CHART_PROPERTIES' : props.dictKey
}

/** 欄位用途下拉：配置裡 dictKey 指定的那組圖表屬性，沒配用 CHART_PROPERTIES；組名不存在時為空 */
const dictOptions = computed(() => CHART_PROPERTY_DICT[getDictKey()] || [])

/**
 * 資料集回顯：選中元件（或該元件重新整理後）按它儲存的配置重建面板。
 * 先同步清掉面板上的資料集、引數、欄位和欄位用途，再等列表、引數返回：否則等待期間面板仍是上一個元件的，
 * 此時點「重新整理」會把上一個元件的資料集和欄位對映寫進當前元件、帶進取數請求。
 * 等待返回後若已選中其他元件（props.formData 換了），本次回顯屬於原元件，不再寫面板，由新元件的回顯接管
 */
async function echoDataSet(val) {
  const code = val?.setCode
  dataSetValue.value = ''
  userNameList.value = []
  sampleFields.value = []
  chartProperties.value = {}
  fieldAliases.value = []
  loadedSetCode.value = ''
  dirty.value = false
  echoing.value = true
  try {
    await loadDataSet()
    if (val !== props.formData) {
      return
    }

    // 初始無配置、資料集已被刪除或停用：保持上面清空的狀態，重新選資料集後不串用其他元件的；
    // 同一元件換資料集仍按同名欄位保留，見 selectDataSet
    const target = code ? dataSet.value.filter((el) => code == el.code)[0] : undefined
    if (!target) {
      return
    }
    dataSetValue.value = target.id

    await selectDataSet()
    if (val !== props.formData) {
      return
    }
    echoDynamicData(val)
  } finally {
    if (val === props.formData) {
      echoing.value = false
    }
  }
}

/** 回顯動態資料配置 */
function echoDynamicData(val) {
  // 舊資料、剛選資料集未點「重新整理」時，contextData、chartProperties 可能不存在
  // 複製原始物件：經響應式代理讀欄位，欄位名恰為 hasOwnProperty 時拿到的是 Vue 的方法
  const properties = cloneDeep(toRaw(val.chartProperties)) || {}
  const contextData = val.contextData || {}
  chartProperties.value = properties
  // 欄位顯示名：只回顯當前資料集裡有的欄位
  fieldAliases.value = normalizeFieldMapping(val.fieldMapping).filter((item) =>
    sampleFields.value.includes(item.field)
  )
  if (userNameList.value.length > 0) {
    for (let i = 0; i < userNameList.value.length; i++) {
      const item = userNameList.value[i]
      //處理預設值：已儲存的值（包括 0、false、空串）覆蓋，未儲存的保留資料集引數的預設值
      if (item.name in contextData) {
        userNameList.value[i].sampleValue = contextData[item.name]
      }
    }
  }
  // 欄位用途的下拉直接讀上面儲存的 chartProperties（見 getProperty），不殘留其他元件、其他資料集的選擇
}

watch(
  () => props.formData,
  (val) => {
    echoDataSet(val)
  },
  { deep: true }
)

/**
 * 儲存大屏前呼叫：面板上有未點「重新整理」的修改時按「重新整理」同樣回傳，儲存的就是面板上看到的定義。
 * 有修改但「重新整理」不可用時（回顯中、新選資料集的引數和欄位還沒回填或取失敗）不回傳，返回 false，由儲存提示並中止；
 * 沒有修改、或已回傳時返回 true。面板隨元件重建（見設計器 dataPanelOwner），回傳的修改只屬於當前元件
 */
function applyPending(): boolean {
  if (!dirty.value) {
    return true
  }
  if (echoing.value || !setCode.value || setCode.value !== loadedSetCode.value) {
    return false
  }
  saveDataBtn()
  return true
}

const pendingDataAppliers = inject(PENDING_DATA_APPLIERS_KEY, undefined)

/** 初始化 */
onMounted(() => {
  pendingDataAppliers?.add(applyPending)
  loadDataSet()
  echoDataSet(props.formData)
})

/** 解除安裝 */
onBeforeUnmount(() => {
  pendingDataAppliers?.delete(applyPending)
})
</script>

<template>
  <div>
    <ElForm label-width="100px" label-position="left" @submit.prevent>
      <ElFormItem label="資料集">
        <ElSelect
          size="small"
          v-model="dataSetValue"
          filterable
          placeholder="請選擇"
          :disabled="echoing"
          @change="handleDataSetChange"
        >
          <ElOption v-for="item in dataSet" :key="item.code" :label="item.name" :value="item.id" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem v-for="(item, index) in userNameList" :key="index" :label="item.name">
        <!-- 輸入時不 trim（末尾的空格會被吞掉、無法輸入「A B」），點「重新整理」時再去掉首尾空格 -->
        <ElInput v-model="item.sampleValue" size="small" @input="dirty = true" />
      </ElFormItem>
      <ElFormItem v-for="item in sampleFields" :key="item" :label="item">
        <ElSelect
          :model-value="getProperty(item)"
          size="small"
          clearable
          placeholder="請選擇"
          @change="selectParams($event, item)"
        >
          <ElOption
            v-for="dict in dictOptions"
            :key="dict.id"
            :label="dict.text"
            :value="dict.id"
          />
        </ElSelect>
      </ElFormItem>
      <!-- 元件級欄位對映：只給本元件改顯示名（系列名、頂點名、軸名），不改資料集、不影響其他元件；選哪些欄位仍按上面的欄位用途 -->
      <template v-if="showFieldMapping && sampleFields.length">
        <div class="mb-6px mt-2px text-12px leading-18px text-[#8a96a3]">
          欄位顯示名（僅本元件，留空為原欄位名）
        </div>
        <ElFormItem v-for="item in sampleFields" :key="'alias-' + item" :label="item">
          <ElInput
            :model-value="getAlias(item)"
            size="small"
            clearable
            :placeholder="'預設：' + item"
            @update:model-value="(value) => setAlias(item, value)"
          />
        </ElFormItem>
      </template>
      <ElButton
        class="!w-full"
        type="primary"
        plain
        size="small"
        :disabled="echoing || setCode !== loadedSetCode"
        @click="saveDataBtn"
      >
        重新整理
      </ElButton>
    </ElForm>
  </div>
</template>
