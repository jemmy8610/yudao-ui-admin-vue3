<!--
 * Excel 設計器右側的圖表設定（上游跟進 AF.24）：原圖表外掛的設定面板換引擎後重做。
 * 常用項做成表單（型別、資料區域、標題行列、轉置、系列順序、標題、圖例、提示、座標軸）；
 * 其餘設定項（各項的字型、位置偏移、座標軸刻度與網格、系列樣式等）在「高階設定」裡按原結構編輯，能力不減。
 * 圖表設定的結構不變（見 components/excelChart.ts），本面板只改其中的值，每次修改把完整的新設定交給設計器。
 !-->
<script lang="ts" setup>
import {
  AJ_EXCEL_CHART_TYPES,
  changeChartType,
  refreshChartOptions
} from '../../components/excel-chart'

defineOptions({ name: 'AjExcelChartPanel' })

const props = defineProps<{
  options: Record<string, any> // 圖表設定 chartOptions
}>()

const emit = defineEmits<{
  change: [options: Record<string, any>] // 設定有修改：完整的新設定
  'use-selection': [] // 把表格裡當前選中的區域設為資料區域
  remove: []
}>()

const message = useMessage()

const POSITIONS = [
  { value: 'left-top', label: '左上' },
  { value: 'center-top', label: '頂部居中' },
  { value: 'right-top', label: '右上' },
  { value: 'left-middle', label: '左側居中' },
  { value: 'right-middle', label: '右側居中' },
  { value: 'left-bottom', label: '左下' },
  { value: 'center-bottom', label: '底部居中' },
  { value: 'right-bottom', label: '右下' }
] // 標題、圖例的位置：水平與垂直方向的組合

/** 深複製：圖表設定是純 JSON，改副本後整體交給設計器，不改 props */
function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

const form = computed(() => {
  const config = props.options.defaultOption ?? {}
  return {
    title: config.title ?? {},
    subtitle: config.subtitle ?? {},
    legend: config.legend ?? {},
    tooltip: config.tooltip ?? {},
    axis: config.axis ?? {}
  }
}) // 表單讀的設定：缺的部分補空物件，免得模板裡逐層判空

// 標題、副標題的輸入框：用本地的值承接鍵入（只傳 model-value 不接收更新的話，輸入框每次鍵入後都會被重置回原值），
// 每次鍵入都寫回圖表，不等失焦，儲存時圖表裡已是最新的文字；圖表設定從外部變化（換了圖表、高階設定）時同步過來
const titleText = ref('')
const subtitleText = ref('')
watch(
  () => [form.value.title.text, form.value.subtitle.text],
  ([title, subtitle]) => {
    titleText.value = title ?? ''
    subtitleText.value = subtitle ?? ''
  },
  { immediate: true }
)

const isPie = computed(() => String(props.options.chartAllType || '').split('|')[1] === 'pie')

const seriesNames = computed<string[]>(() => {
  const labels: any[] = props.options.chartDataCache?.label ?? []
  const order = props.options.chartDataSeriesOrder
  if (!order || order.length !== labels.length) {
    return labels.map(String)
  }
  const result: string[] = []
  labels.forEach((label, index) => (result[order[index]] = String(label)))
  return result
}) // 按顯示順序排好的系列名

/** 改頂層設定後重新生成系列 */
function update(changes: Record<string, any>) {
  emit('change', refreshChartOptions({ ...clone(props.options), ...changes }))
}

/** 換圖表型別或樣式：各系列按新型別的預設樣式重建 */
function changeType(chartAllType: string) {
  emit('change', changeChartType(props.options, chartAllType))
}

/** 開關標題行、標題列：開時標題佔第一行（列） */
function changeTitle(key: 'rangeRowCheck' | 'rangeColCheck', exits: boolean) {
  update({ [key]: { exits, range: [0, 0] } })
}

/** 把排在 position 位的系列上移或下移一位 */
function moveSeries(position: number, step: number) {
  const count = seriesNames.value.length
  const target = position + step
  if (target < 0 || target >= count) {
    return
  }
  const current = props.options.chartDataSeriesOrder
  const order: Record<string, number> = { length: count }
  for (let i = 0; i < count; i++) order[i] = current && current.length === count ? current[i] : i
  for (let i = 0; i < count; i++) {
    if (order[i] === position) {
      order[i] = target
    } else if (order[i] === target) {
      order[i] = position
    }
  }
  update({ chartDataSeriesOrder: order })
}

/** 改 defaultOption 裡的一組設定 */
function patch(key: string, changes: Record<string, any>) {
  const options = clone(props.options)
  options.defaultOption = options.defaultOption ?? {}
  options.defaultOption[key] = { ...(options.defaultOption[key] ?? {}), ...changes }
  emit('change', refreshChartOptions(options))
}

/** 改一條座標軸（xAxisDown、yAxisLeft 等）的設定 */
function patchAxis(key: string, changes: Record<string, any>) {
  const options = clone(props.options)
  options.defaultOption = options.defaultOption ?? {}
  options.defaultOption.axis = options.defaultOption.axis ?? {}
  options.defaultOption.axis[key] = { ...(options.defaultOption.axis[key] ?? {}), ...changes }
  emit('change', refreshChartOptions(options))
}

const advancedVisible = ref(false)
const advancedText = ref('')

/** 開啟高階設定：把 defaultOption 格式化成 JSON 文字編輯 */
function openAdvanced() {
  const config = clone(props.options.defaultOption ?? {})
  // 由資料區域生成的部分不放進來
  delete config.seriesData
  advancedText.value = JSON.stringify(config, null, 2)
  advancedVisible.value = true
}

/** 應用高階設定：校驗是 JSON 物件後整體替換 defaultOption，再按資料區域重新生成系列 */
function applyAdvanced() {
  // 1. 解析並校驗
  let config: Record<string, any>
  try {
    config = JSON.parse(advancedText.value)
  } catch {
    message.error('不是合法的 JSON')
    return
  }
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    message.error('高階設定必須是 JSON 物件')
    return
  }
  // 2. 替換設定並重新生成系列
  const options = clone(props.options)
  options.defaultOption = config
  emit('change', refreshChartOptions(options))
  advancedVisible.value = false
}
</script>

<template>
  <ElForm :model="form" label-width="78px" class="aj-excel-chart-panel">
    <ElFormItem label="圖表型別">
      <ElSelect :model-value="options.chartAllType" class="!w-full" @change="changeType">
        <ElOptionGroup v-for="group in AJ_EXCEL_CHART_TYPES" :key="group.type" :label="group.name">
          <ElOption
            v-for="item in group.styles"
            :key="item.style"
            :label="item.name"
            :value="`echarts|${group.type}|${item.style}`"
          />
        </ElOptionGroup>
      </ElSelect>
    </ElFormItem>
    <ElFormItem label="資料區域">
      <ElInput :model-value="options.rangeTxt" readonly />
      <ElTooltip content="把表格裡當前選中的區域設為資料區域" placement="top">
        <ElButton class="mt-6px" size="small" @click="emit('use-selection')">取當前選區</ElButton>
      </ElTooltip>
    </ElFormItem>
    <!-- 匯入的顯式系列（seriesRefs）：系列名、分類按各系列的引用，標題行列與方向固定 -->
    <template v-if="!options.seriesRefs">
      <ElFormItem label="標題行">
        <ElSwitch
          :model-value="!!options.rangeRowCheck?.exits"
          @change="(value) => changeTitle('rangeRowCheck', !!value)"
        />
        <span class="ml-8px text-12px text-[var(--el-text-color-secondary)]">首行是系列名</span>
      </ElFormItem>
      <ElFormItem label="標題列">
        <ElSwitch
          :model-value="!!options.rangeColCheck?.exits"
          @change="(value) => changeTitle('rangeColCheck', !!value)"
        />
        <span class="ml-8px text-12px text-[var(--el-text-color-secondary)]">首列是分類名</span>
      </ElFormItem>
      <ElFormItem label="轉置">
        <ElSwitch
          :model-value="!!options.rangeConfigCheck"
          @change="(value) => update({ rangeConfigCheck: !!value })"
        />
        <span class="ml-8px text-12px text-[var(--el-text-color-secondary)]">按行出系列</span>
      </ElFormItem>
    </template>
    <ElFormItem v-if="seriesNames.length > 1" label="系列順序">
      <div class="w-full">
        <div
          v-for="(name, position) in seriesNames"
          :key="position"
          class="flex items-center leading-26px"
        >
          <span class="min-w-0 flex-auto truncate">{{ name }}</span>
          <ElButton link :disabled="position === 0" @click="moveSeries(position, -1)">
            <Icon icon="ep:top" />
          </ElButton>
          <ElButton
            link
            :disabled="position === seriesNames.length - 1"
            @click="moveSeries(position, 1)"
          >
            <Icon icon="ep:bottom" />
          </ElButton>
        </div>
      </div>
    </ElFormItem>
    <ElDivider class="!my-8px" />
    <ElFormItem label="標題">
      <ElSwitch
        :model-value="!!form.title.show"
        @change="(value) => patch('title', { show: !!value })"
      />
    </ElFormItem>
    <ElFormItem v-if="form.title.show" label="標題文字">
      <ElInput v-model="titleText" @input="(value: string) => patch('title', { text: value })" />
    </ElFormItem>
    <ElFormItem v-if="form.title.show" label="副標題">
      <ElInput
        v-model="subtitleText"
        @input="(value: string) => patch('subtitle', { text: value, show: !!value })"
      />
    </ElFormItem>
    <ElFormItem label="圖例">
      <ElSwitch
        :model-value="form.legend.show !== false"
        @change="(value) => patch('legend', { show: !!value })"
      />
    </ElFormItem>
    <ElFormItem v-if="form.legend.show !== false" label="圖例位置">
      <ElSelect
        :model-value="form.legend.position?.value"
        class="!w-full"
        @change="
          (value: string) => patch('legend', { position: { ...form.legend.position, value } })
        "
      >
        <ElOption
          v-for="item in POSITIONS"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </ElSelect>
    </ElFormItem>
    <ElFormItem v-if="form.legend.show !== false" label="圖例方向">
      <ElRadioGroup
        :model-value="form.legend.position?.direction || 'horizontal'"
        @change="
          (value) => patch('legend', { position: { ...form.legend.position, direction: value } })
        "
      >
        <ElRadio value="horizontal">橫排</ElRadio>
        <ElRadio value="vertical">豎排</ElRadio>
      </ElRadioGroup>
    </ElFormItem>
    <ElFormItem label="提示">
      <ElSwitch
        :model-value="form.tooltip.show !== false"
        @change="(value) => patch('tooltip', { show: !!value })"
      />
    </ElFormItem>
    <template v-if="!isPie">
      <ElFormItem label="橫軸">
        <ElSwitch
          :model-value="form.axis.xAxisDown?.show !== false"
          @change="(value) => patchAxis('xAxisDown', { show: !!value })"
        />
        <ElCheckbox
          class="ml-12px"
          :model-value="!!form.axis.xAxisDown?.netLine?.show"
          @change="
            (value) =>
              patchAxis('xAxisDown', {
                netLine: { ...form.axis.xAxisDown?.netLine, show: !!value }
              })
          "
        >
          網格線
        </ElCheckbox>
      </ElFormItem>
      <ElFormItem label="縱軸">
        <ElSwitch
          :model-value="form.axis.yAxisLeft?.show !== false"
          @change="(value) => patchAxis('yAxisLeft', { show: !!value })"
        />
        <ElCheckbox
          class="ml-12px"
          :model-value="!!form.axis.yAxisLeft?.netLine?.show"
          @change="
            (value) =>
              patchAxis('yAxisLeft', {
                netLine: { ...form.axis.yAxisLeft?.netLine, show: !!value }
              })
          "
        >
          網格線
        </ElCheckbox>
      </ElFormItem>
    </template>
    <ElFormItem label=" ">
      <ElButton @click="openAdvanced">高階設定</ElButton>
      <ElPopconfirm title="確定刪除這個圖表嗎？" @confirm="emit('remove')">
        <template #reference>
          <ElButton type="danger" plain>刪除圖表</ElButton>
        </template>
      </ElPopconfirm>
    </ElFormItem>

    <ElDialog v-model="advancedVisible" title="圖表高階設定" width="720px" append-to-body>
      <div class="mb-8px text-12px leading-18px text-[var(--el-text-color-secondary)]">
        這裡是圖表的全部設定項（標題、圖例、提示、座標軸、各系列的樣式），結構與原圖表設定一致。系列的資料由資料區域生成，改這裡的
        data 不生效。
      </div>
      <ElInput v-model="advancedText" type="textarea" :rows="22" spellcheck="false" />
      <template #footer>
        <ElButton @click="advancedVisible = false">取 消</ElButton>
        <ElButton type="primary" @click="applyAdvanced">確 定</ElButton>
      </template>
    </ElDialog>
  </ElForm>
</template>
