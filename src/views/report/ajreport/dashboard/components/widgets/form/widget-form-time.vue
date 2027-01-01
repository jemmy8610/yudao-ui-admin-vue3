<!--
 * @Author: qianlishi qianlishi@anji-plus.com
 * @Date: 2023-03-06 15:38:10
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-04-20 13:54:57
-->
<script lang="ts" setup>
import type { Dayjs } from 'dayjs'

import dayjs from 'dayjs'

import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetFormTime' })

const props = defineProps(widgetProps)
const { optionsSetup, optionsStyle, emitLinkage, registerLinkageTarget } = useWidget(props)
const message = useMessage()

const timeValue = ref<string[] | ''>('')
let lastValue: string[] | '' = '' // 選擇器上一次的值：新選的時間不合法時恢復成它

// 日期時間快捷選項（Element Plus：shortcuts，value 返回 [start, end]）
const shortcuts = [
  {
    text: '今天',
    value: () => [dayjs().startOf('day').toDate(), dayjs().endOf('day').toDate()]
  },
  {
    text: '昨天',
    value: () => [
      dayjs().subtract(1, 'day').startOf('day').toDate(),
      dayjs().subtract(1, 'day').endOf('day').toDate()
    ]
  },
  {
    text: '最近一週',
    value: () => [dayjs().subtract(6, 'day').startOf('day').toDate(), dayjs().endOf('day').toDate()]
  },
  {
    text: '最近一個月',
    value: () => [
      dayjs().subtract(1, 'month').startOf('day').toDate(),
      dayjs().endOf('day').toDate()
    ]
  },
  {
    text: '最近三個月',
    value: () => [
      dayjs().subtract(3, 'month').startOf('day').toDate(),
      dayjs().endOf('day').toDate()
    ]
  },
  {
    text: '最近半年',
    value: () => [
      dayjs().subtract(6, 'month').startOf('day').toDate(),
      dayjs().endOf('day').toDate()
    ]
  },
  {
    text: '最近一年',
    value: () => [
      dayjs().subtract(1, 'year').startOf('day').toDate(),
      dayjs().endOf('day').toDate()
    ]
  }
]

/**
 * 快捷選項：配置「啟用快捷選擇」關閉時不顯示；舊大屏沒有這項配置，按開啟處理。
 * 配置了可選範圍時只保留起止都可選的快捷項：Element Plus 點快捷項不經過 disabled-date
 */
const shortcutOptions = computed(() => {
  if (optionsSetup.value.shortcuts === false) {
    return []
  }
  if (!hasRange.value) {
    return shortcuts
  }
  return shortcuts.filter((item) => item.value().every((date) => !isOutOfRange(dayjs(date))))
})

/** 選擇器的 key：選擇器型別、快捷項變化時重建，Element Plus 的月份面板只在建立時讀取一次快捷項 */
const pickerKey = computed(
  () => pickerType.value + '|' + shortcutOptions.value.map((item) => item.text).join(',')
)

const RANGE_UNITS = ['year', 'month', 'day'] as const // 可選範圍的單位：年、月、天；其他值按月（配置的預設單位）
type RangeUnit = (typeof RANGE_UNITS)[number]

/** 轉成範圍單位，不合法時按月 */
function toRangeUnit(value: unknown): RangeUnit {
  return RANGE_UNITS.includes(value as RangeUnit) ? (value as RangeUnit) : 'month'
}

/** 可選範圍的數量：為空、不是數字或小於 0 時不限制 */
function toRangeCount(value: unknown): number | undefined {
  if (value === '' || value === null || value === undefined) {
    return undefined
  }
  const count = Number(value)
  return Number.isFinite(count) && count >= 0 ? Math.floor(count) : undefined
}

/** 是否配置了可選範圍（往前、往後任一數量有效）；沒有配置時日期、快捷項都不限制 */
const hasRange = computed(
  () =>
    toRangeCount(optionsSetup.value.beforeNumber) !== undefined ||
    toRangeCount(optionsSetup.value.afterNumber) !== undefined
)

/**
 * 是否超出可選範圍：以今天為基準，早於往前 N 個單位、晚於往後 N 個單位的日期不可選，邊界當天可選；
 * 月份選擇器按月比較，邊界所在的月可選
 */
function isOutOfRange(date: Dayjs) {
  const setup = optionsSetup.value
  const granularity = pickerType.value === 'monthrange' ? 'month' : 'day'
  const today = dayjs().startOf('day')
  const before = toRangeCount(setup.beforeNumber)
  if (
    before !== undefined &&
    date.isBefore(today.subtract(before, toRangeUnit(setup.beforeType)), granularity)
  ) {
    return true
  }
  const after = toRangeCount(setup.afterNumber)
  return (
    after !== undefined && date.isAfter(today.add(after, toRangeUnit(setup.afterType)), granularity)
  )
}

/** 超出可選範圍的日期不可選 */
function disabledDate(time: Date) {
  return isOutOfRange(dayjs(time))
}

const styleObj = computed(() => ({
  position: props.ispreview ? 'absolute' : 'static',
  width: optionsStyle.value.width + 'px',
  height: optionsStyle.value.height + 'px',
  left: optionsStyle.value.left + 'px',
  top: optionsStyle.value.top + 'px',
  background: optionsSetup.value.select_background
}))

/**
 * 日期型別（配置項 dateType）對應的選擇器型別與輸出格式；取值沿用 AJ 的編碼，未知值按 datetimerange。
 * monthrange 輸出 YYYYMM、monthrange2 輸出 YYYY-MM、daterange2 輸出 YYYYMMDD
 */
type PickerType = 'datetimerange' | 'daterange' | 'monthrange'
const DATE_TYPES: Record<string, { picker: PickerType; format: string }> = {
  datetimerange: { picker: 'datetimerange', format: 'YYYY-MM-DD HH:mm:ss' },
  daterange: { picker: 'daterange', format: 'YYYY-MM-DD' },
  daterange2: { picker: 'daterange', format: 'YYYYMMDD' },
  monthrange: { picker: 'monthrange', format: 'YYYYMM' },
  monthrange2: { picker: 'monthrange', format: 'YYYY-MM' }
}
const dateTypeConfig = computed(() => {
  const dateType = optionsSetup.value.dateType
  return Object.prototype.hasOwnProperty.call(DATE_TYPES, dateType)
    ? DATE_TYPES[dateType]
    : DATE_TYPES.datetimerange
})
const pickerType = computed(() => dateTypeConfig.value.picker)
const valueFormat = computed(() => dateTypeConfig.value.format)

/** 切換日期型別後，已選的值是舊格式，清掉（不傳送聯動，同清空） */
watch(
  () => optionsSetup.value.dateType,
  () => {
    timeValue.value = ''
    lastValue = ''
  }
)

/** 選擇器輸出的文字轉成日期：YYYYMMDD、YYYYMM 先補上分隔符，其餘格式 dayjs 可直接解析；無法解析時為 undefined */
function parseOutput(text: unknown): Dayjs | undefined {
  if (typeof text !== 'string' || !text) {
    return undefined
  }
  const normalized = /^\d{8}$/.test(text)
    ? `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6)}`
    : /^\d{6}$/.test(text)
      ? `${text.slice(0, 4)}-${text.slice(4)}`
      : text
  const date = dayjs(normalized)
  return date.isValid() ? date : undefined
}

/** 起止時間是否可以傳送：兩端都能解析、開始不晚於結束、都在可選範圍內（月份手輸等不經過 disabled-date 的入口） */
function isValidRange(value: unknown) {
  if (!Array.isArray(value) || value.length !== 2) {
    return false
  }
  const start = parseOutput(value[0])
  const end = parseOutput(value[1])
  return !!start && !!end && !start.isAfter(end) && !isOutOfRange(start) && !isOutOfRange(end)
}

/**
 * 選好起止時間後向聯動目標傳送 {startTime, endTime}；清空時（值為 null）不傳送。
 * 配置了可選範圍時，起止時間不合法或超出範圍的提示並恢復成上一次的值，不傳送；沒有配置時不校驗
 */
function change(event) {
  if (!event) {
    lastValue = ''
    return
  }
  if (hasRange.value && !isValidRange(event)) {
    message.warning('所選時間超出可選範圍')
    timeValue.value = lastValue
    return
  }
  lastValue = event
  emitLinkage({ startTime: event[0], endTime: event[1] }) // 聯動-源元件邏輯
}

/** 初始化 */
onMounted(() => {
  registerLinkageTarget() // 聯動-目標元件邏輯
})
</script>

<template>
  <ElDatePicker
    :key="pickerKey"
    :style="styleObj"
    v-model="timeValue"
    :value-format="valueFormat"
    :shortcuts="shortcutOptions"
    :disabled-date="disabledDate"
    :type="pickerType"
    @change="change"
  />
</template>

<!-- 日期範圍控制元件的起止輸入框需保持白底深色字，背景色設定只作用在外層容器上；
     Element Plus 的輸入框預設透明，設了半透明背景後文字幾乎看不清。
     日期控制元件根節點拿不到本元件的 scoped 標記，所以這裡用不帶 scoped 的樣式，並限定在設計器/檢視器根類之下 -->
<style lang="scss">
.aj-dashboard-designer,
.aj-dashboard-viewer {
  .el-date-editor.el-range-editor .el-range-input {
    color: #606266;
    background-color: #fff;
  }

  .el-date-editor.el-range-editor .el-range-separator {
    color: #303133;
  }
}
</style>
