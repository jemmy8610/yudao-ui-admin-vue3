<script lang="ts" setup>
import type { EChartsOption } from 'echarts'
import echarts from '@/plugins/echarts'
import { debounce } from 'lodash-es'
import { useAppStore } from '@/store/modules/app'
import { isString } from '@/utils/is'
import { useDesign } from '@/hooks/web/useDesign'

import 'echarts/lib/component/markPoint'
import 'echarts/lib/component/markLine'
import 'echarts/lib/component/markArea'

defineOptions({ name: 'EChart' })

const { getPrefixCls, variables } = useDesign()

const prefixCls = getPrefixCls('echart')

const appStore = useAppStore()

// props 使用 withDefaults + 型別宣告；介面保持芋道 options / width / height / notMerge
const props = withDefaults(
  defineProps<{
    options: EChartsOption
    // 預設鋪滿容器，flex 等父容器中不會因無內容而寬度為 0
    width?: number | string
    // 預設高度 300，數字按 px 處理
    height?: number | string
    // 預設整體替換配置（notMerge=true），配置更新時圖例選中、區域縮放等互動狀態重設為配置初值；
    // 顯式傳 false 時按 ECharts 普通合併，保留已有元件與互動狀態；
    // 傳 'auto' 時按 options 物件判斷：換了一個物件就整體替換，同一個物件內部修改則合併
    notMerge?: boolean | 'auto'
    // 固定的 ECharts 主題名（如 'default'）：不隨後台明暗切換，也不注入 darkMode；不傳時跟隨明暗
    theme?: string
  }>(),
  { width: '100%', height: 300, notMerge: true }
)

const isDark = computed(() => appStore.getIsDark)

const darkMode = computed(() => {
  const echartTheme: boolean | string = unref(isDark) ? true : 'auto'

  return echartTheme
})

// ECharts 內建主題：暗色 'dark'、淺色 'default'；指定了固定主題時用固定主題
const echartThemeName = computed(() => props.theme ?? (unref(isDark) ? 'dark' : 'default'))

// 淺複製後再設定 darkMode，不原地修改父元件傳入的 options；固定主題時不注入 darkMode
// 背景預設透明，呼叫方設定了背景時以呼叫方為準
const options = computed(() => {
  const option = (
    props.theme === undefined
      ? { ...props.options, darkMode: unref(darkMode) }
      : { ...props.options }
  ) as EChartsOption
  if (option.backgroundColor === undefined) {
    option.backgroundColor = 'transparent'
  }
  return option
})

const elRef = ref<ElRef>()

let echartRef: Nullable<echarts.ECharts> = null
// 對外暴露的目前例項：非同步建立（延後初始化、詞雲擴充套件載入），詞雲重建時會更換，解除安裝後為 null
const chartInstance = shallowRef<Nullable<echarts.ECharts>>(null)

// notMerge='auto' 時據此判斷本次是否換了 options 物件
let lastSourceOptions: EChartsOption | undefined
// 本次更新是否整體替換配置
const resolveNotMerge = () => {
  const source = toRaw(props.options)
  const replaced = source !== lastSourceOptions
  lastSourceOptions = source
  return props.notMerge === 'auto' ? replaced : props.notMerge
}

const contentEl = ref<Element>()

// 觀察圖表容器自身尺寸
let resizeObserver: ResizeObserver | undefined

const styles = computed(() => {
  const width = isString(props.width) ? props.width : `${props.width}px`
  const height = isString(props.height) ? props.height : `${props.height}px`

  return {
    width,
    height
  }
})

/** 是否使用詞雲：詞雲擴充套件按需載入，需在 setOption 之前完成註冊 */
const hasWordCloud = (options: EChartsOption) => {
  // 相容標準配置層級：頂層、baseOption、timeline 的 options、media[].option
  const layers: any[] = [
    options,
    options.baseOption,
    ...(options.options || []),
    ...(options.media || []).map((item) => item?.option)
  ]
  return layers.some((layer) => {
    const series = Array.isArray(layer?.series) ? layer.series : [layer?.series]
    return series.some((item: any) => item?.type === 'wordCloud')
  })
}

// 元件是否已解除安裝、配置更新序號：等待詞雲擴充套件載入期間，以最新配置為準
let isUnmounted = false
let updateId = 0
// 目前例項是否在詞雲擴充套件載入之後建立
let wordCloudReady = false
// 目前例項使用的 ECharts 主題
let chartThemeName: string | undefined

// 本元件傳給 ECharts 的配置累計結果（未補預設值與主題樣式）：ECharts setTheme 只按首次 setOption 的配置重建，
// 之後合並進來的系列、座標軸等會丟失，切換主題時據此重建。timeline、media 與 ECharts 一樣整體替換
interface MergedOption {
  base: Recordable
  timeline?: any[]
  media?: any[]
}
let mergedOption: MergedOption | undefined

const { clone, merge } = echarts.util

const toOptionList = (value: any): any[] => {
  if (value == null) {
    return []
  }
  return Array.isArray(value) ? value : [value]
}

// 與 ECharts 一致：id、name 只按字串或數字比較
const toOptionKey = (value: any) =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : undefined

// 同一類元件的合併，對映規則與 ECharts 普通合併相同：先按 id；再按 name（新配置未指定 id）；
// 其餘按順序放入第一個未匹配的已有元件，指定了 id 卻未匹配的新配置追加在末尾
const mergeComponentOptions = (existing: any[], incoming: any[]) => {
  const result = existing.slice()
  const matched: boolean[] = []
  const pending = incoming.filter((item) => item !== null && typeof item === 'object')
  const findUnmatched = (predicate: (item: any) => boolean) =>
    result.findIndex((item, index) => !matched[index] && predicate(item))
  const assign = (index: number, item: Recordable) => {
    const target = result[index]
    // 子型別（如系列 type）改變時 ECharts 新建元件，不保留舊配置
    const sameType = item.type == null || target?.type == null || item.type === target.type
    result[index] = target && sameType ? merge(target, item, true) : clone(item)
    matched[index] = true
  }
  const mapBy = (findIndex: (item: Recordable) => number) => {
    for (let i = 0; i < pending.length; i++) {
      const index = findIndex(pending[i])
      if (index >= 0) {
        assign(index, pending[i])
        pending.splice(i--, 1)
      }
    }
  }
  mapBy((item) => {
    const id = toOptionKey(item.id)
    return id === undefined ? -1 : findUnmatched((cur) => toOptionKey(cur?.id) === id)
  })
  mapBy((item) => {
    const name = toOptionKey(item.name)
    if (name === undefined || toOptionKey(item.id) !== undefined) {
      return -1
    }
    return findUnmatched((cur) => toOptionKey(cur?.name) === name)
  })
  pending.forEach((item) => {
    const index = toOptionKey(item.id) === undefined ? findUnmatched(() => true) : -1
    if (index >= 0) {
      assign(index, item)
    } else {
      matched[result.length] = true
      result.push(clone(item))
    }
  })
  return result
}

// 記錄一次 setOption：替換（notMerge 或新例項）時直接覆蓋；合併時元件按上面的規則合併，
// 其餘配置（color、textStyle 等）與 ECharts 一樣深合併
const recordOption = (option: EChartsOption, replace: boolean) => {
  const { baseOption, options: timeline, media, ...rootOption } = option as Recordable
  const base: Recordable = baseOption ? { ...baseOption } : rootOption
  // 與 ECharts 一致：宣告瞭 baseOption 時，根上的 timeline 作為其 timeline
  if (baseOption && base.timeline == null) {
    base.timeline = rootOption.timeline
  }
  if (replace || !mergedOption) {
    mergedOption = { base: clone(base), timeline: clone(timeline), media: clone(media) }
    return
  }
  const target = mergedOption.base
  Object.keys(base).forEach((key) => {
    const value = base[key]
    if (value == null) {
      return
    }
    if (echarts.ComponentModel.hasClass(key)) {
      target[key] = mergeComponentOptions(toOptionList(target[key]), toOptionList(value))
    } else {
      target[key] = target[key] == null ? clone(value) : merge(target[key], value, true)
    }
  })
  if (timeline?.length) {
    mergedOption.timeline = clone(timeline)
  }
  if (media?.length) {
    mergedOption.media = clone(media)
  }
}

const getMergedOption = ({ base, timeline, media }: MergedOption) => {
  if (timeline?.length || media?.length) {
    return { baseOption: base, options: timeline, media } as EChartsOption
  }
  return base as EChartsOption
}

const initChart = async () => {
  // 延後初始化期間元件可能已解除安裝
  if (isUnmounted || !unref(elRef) || !props.options) {
    return
  }
  if (hasWordCloud(unref(options))) {
    await import('echarts-wordcloud')
    // 載入期間元件可能已解除安裝
    if (isUnmounted || !unref(elRef) || echartRef) {
      return
    }
    wordCloudReady = true
  }
  chartThemeName = unref(echartThemeName)
  echartRef = echarts.init(unref(elRef) as HTMLElement, chartThemeName)
  chartInstance.value = echartRef
  lastSourceOptions = toRaw(props.options)
  recordOption(unref(options), true)
  echartRef?.setOption(unref(options), true)
}

// ECharts 例項建立時就固定了已註冊的資料處理、視覺階段，詞雲擴充套件載入前建立的例項畫不出詞雲：
// 在首次設定詞雲配置之前重建例項；合併模式下先還原舊例項已合併的配置
const reinitForWordCloud = (notMerge: boolean) => {
  const oldOption = notMerge ? undefined : echartRef?.getOption()
  echartRef?.dispose()
  chartThemeName = unref(echartThemeName)
  echartRef = echarts.init(unref(elRef) as HTMLElement, chartThemeName)
  chartInstance.value = echartRef
  wordCloudReady = true
  oldOption && echartRef.setOption(oldOption)
}

// 圖例選中、區域縮放與視覺對映篩選的執行時狀態（只讀取這些項，不回灌其它配置，避免帶入舊主題的預設樣式）
const getInteractionState = (chart: echarts.ECharts) => {
  const option = chart.getOption() as Recordable
  const toArray = (value: any): any[] => (Array.isArray(value) ? value : [])
  return {
    legendSelected: toArray(option.legend).map(
      (legend) => ({ ...(legend?.selected || {}) }) as Record<string, boolean>
    ),
    dataZoom: toArray(option.dataZoom).map((item) => ({ start: item?.start, end: item?.end })),
    // 連續型為 range 區間，分段型為各段的 selected
    visualMap: toArray(option.visualMap).map((item) => ({
      type: item?.type as string | undefined,
      range: Array.isArray(item?.range) ? (item.range.slice() as number[]) : undefined,
      selected: item?.selected ? ({ ...item.selected } as Record<string, boolean>) : undefined
    }))
  }
}

// 主題重建會把圖例選中、區域縮放、視覺對映篩選重設為配置初值：按切換前的狀態恢復，只派發有差異的項
const restoreInteractionState = (
  chart: echarts.ECharts,
  state: ReturnType<typeof getInteractionState>
) => {
  const current = getInteractionState(chart)
  state.legendSelected.forEach((selected, legendIndex) => {
    Object.keys(selected).forEach((name) => {
      // 未記錄的圖例項預設為選中
      if ((current.legendSelected[legendIndex]?.[name] ?? true) === selected[name]) {
        return
      }
      chart.dispatchAction({
        type: selected[name] ? 'legendSelect' : 'legendUnSelect',
        name,
        legendIndex
      })
    })
  })
  state.dataZoom.forEach(({ start, end }, dataZoomIndex) => {
    const range = current.dataZoom[dataZoomIndex]
    if (start === undefined || end === undefined || !range) {
      return
    }
    if (range.start !== start || range.end !== end) {
      chart.dispatchAction({ type: 'dataZoom', dataZoomIndex, start, end })
    }
  })
  state.visualMap.forEach(({ type, range, selected }, visualMapIndex) => {
    const visualMap = current.visualMap[visualMapIndex]
    if (!visualMap || visualMap.type !== type) {
      return
    }
    if (type === 'piecewise') {
      const isChanged = (key: string) => (visualMap.selected?.[key] ?? true) !== selected?.[key]
      if (selected && Object.keys(selected).some(isChanged)) {
        chart.dispatchAction({ type: 'selectDataRange', visualMapIndex, selected })
      }
      return
    }
    if (range && (range[0] !== visualMap.range?.[0] || range[1] !== visualMap.range?.[1])) {
      chart.dispatchAction({ type: 'selectDataRange', visualMapIndex, selected: range })
    }
  })
}

// 明暗切換：保留例項，用 ECharts 原生 setTheme 切換內建主題。
// setTheme 只按首次 setOption 的配置重建，先以累計配置不合並地重設（延遲渲染），使重建依據完整，
// 再切換主題，只渲染一次；最後恢復互動狀態
const switchTheme = (chart: echarts.ECharts, themeName: string) => {
  const state = getInteractionState(chart)
  if (mergedOption) {
    chart.setOption(getMergedOption(mergedOption), { notMerge: true, lazyUpdate: true })
  }
  chart.setTheme(themeName)
  chartThemeName = themeName
  restoreInteractionState(chart, state)
}

watch(
  () => options.value,
  async (options) => {
    // 在等待詞雲擴充套件之前確定：等待期間父元件可能又換了 options 物件
    const notMerge = resolveNotMerge()
    if (echartRef) {
      const id = ++updateId
      if (hasWordCloud(options)) {
        await import('echarts-wordcloud')
        // 載入期間元件可能已解除安裝，或已有更新的配置
        if (isUnmounted || id !== updateId) {
          return
        }
        if (!wordCloudReady) {
          reinitForWordCloud(notMerge)
        }
      }
      recordOption(options, notMerge)
      // 明暗切換同時改變 darkMode，必然經過這裡：累計配置已含本次配置，直接按新主題重建並恢復互動狀態，
      // 不再另行合併一次，否則 ECharts 會把未指定 selected 的分段型視覺對映重設為全選
      const themeName = unref(echartThemeName)
      if (echartRef && chartThemeName !== themeName) {
        switchTheme(echartRef, themeName)
      } else {
        echartRef?.setOption(options, notMerge)
      }
      echartRef?.resize()
    }
  },
  {
    deep: true
  }
)

const resizeHandler = debounce(() => {
  if (echartRef) {
    echartRef.resize()
  }
}, 100)

const contentResizeHandler = async (e: TransitionEvent) => {
  if (e.propertyName === 'width') {
    resizeHandler()
  }
}

onMounted(() => {
  // Dialog 等 v-show 容器在子元件 mounted 之後才顯示，延後到本輪更新完成再初始化，避免畫布寬度為 0
  nextTick(initChart)

  window.addEventListener('resize', resizeHandler)

  contentEl.value = document.getElementsByClassName(`${variables.namespace}-layout-content`)[0]
  unref(contentEl) &&
    (unref(contentEl) as Element).addEventListener('transitionend', contentResizeHandler)

  // 父容器寬高變化等非視窗觸發的尺寸調整；不支援 ResizeObserver 時仍依賴上面的監聽
  if (typeof ResizeObserver !== 'undefined' && unref(elRef)) {
    resizeObserver = new ResizeObserver(() => resizeHandler())
    resizeObserver.observe(unref(elRef) as HTMLElement)
  }
})

onBeforeUnmount(() => {
  isUnmounted = true
  // 作廢等待詞雲擴充套件載入中的配置更新
  updateId++
  window.removeEventListener('resize', resizeHandler)
  resizeObserver?.disconnect()
  resizeObserver = undefined
  resizeHandler.cancel()
  unref(contentEl) &&
    (unref(contentEl) as Element).removeEventListener('transitionend', contentResizeHandler)
  // 銷燬例項，避免解除安裝後的例項與事件監聽殘留
  echartRef?.dispose()
  echartRef = null
  chartInstance.value = null
})

// 目前例項（只讀，取到的是 ECharts 原始例項）：供呼叫方繫結事件（如 click），例項就緒或更換時會變化
defineExpose({ chart: computed(() => chartInstance.value) })

onActivated(() => {
  if (echartRef) {
    requestAnimationFrame(() => echartRef?.resize())
  }
})
</script>

<template>
  <div ref="elRef" :class="[$attrs.class, prefixCls]" :style="styles"></div>
</template>
