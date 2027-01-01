<script lang="ts" setup>
import { createImageViewer } from '@/components/ImageViewer'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

import { toTrustedImageUrl } from './image-url'

defineOptions({ name: 'WidgetImage' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const {
  objToOne,
  optionsData,
  registerLinkageTarget,
  stopRefresh,
  startRefresh,
  queryEchartsData
} = useWidget(props, { setOptionsData })

// 樣式只取配置（setup）和座標（position），同原來展平後的取值；不含資料（data），資料集引數、欄位名不會混進樣式
const transStyle = computed(() =>
  objToOne({ setup: props.value!.setup, position: props.value!.position })
)

// ========== 圖片地址：靜態為「圖片地址」配置；動態取資料集第一行對映欄位的值 ==========

const dynamicValue = ref<unknown>() // 動態資料取回的地址（原值）
const dynamicFailed = ref(false) // 動態地址載入失敗
const isDynamicData = computed(() => optionsData.value.dataType === 'dynamicData')
/** 生效的動態地址：只用可信地址（見 imageUrl.ts）；為空、不可信、載入失敗時為空串 */
const dynamicUrl = computed(() =>
  isDynamicData.value && !dynamicFailed.value ? toTrustedImageUrl(dynamicValue.value) : ''
)
/** 顯示的圖片：動態地址可用時用它，否則退回「圖片地址」配置的預設圖（靜態資料、舊大屏同原來） */
const imageUrl = computed(() => dynamicUrl.value || transStyle.value.imageAdress)
/** 動態地址載入失敗：退回預設圖；預設圖本身失敗時同原來，不處理 */
function handleImageError() {
  if (dynamicUrl.value) {
    dynamicFailed.value = true
  }
}

/**
 * 點選放大：配置開啟（setup.clickZoom，預設關閉，舊大屏沒有該項也按關閉）、有圖片地址，且在預覽（後臺預覽、匿名分享）中才生效；
 * 設計器裡點選仍用於選中、拖動。放大用宿主的圖片預覽，點遮罩、關閉按鈕或 Esc 關閉
 */
const zoomable = computed(
  () => props.ispreview && !asBackground.value && !!transStyle.value.clickZoom && !!imageUrl.value
)
/** 放大按鈕的可訪問名稱：帶上圖層名稱，同一大屏有多張圖片時可區分 */
const zoomLabel = computed(() => '放大檢視' + (transStyle.value.layerName || '圖片'))
let closeViewer: (() => void) | undefined // 當前開啟的放大預覽，元件解除安裝（離開頁面、定時重新整理重建）時一併關閉

/** 放大預覽圖片 */
function handleZoom() {
  if (!zoomable.value) {
    return
  }
  closeViewer?.()
  closeViewer = createImageViewer({
    urlList: [imageUrl.value],
    hideOnClickModal: true,
    zIndex: 9999
  })
}

/**
 * 作為大屏背景（setup.asBackground，預設關閉）：預覽、匿名分享裡鋪滿畫布，z-index -1 墊在其他元件下面。
 * 畫布（檢視器的縮放層）有 transform，是自己的層疊上下文和定位參照：-1 層畫在畫布背景之上、其他元件之下，
 * 寬高 100% 即大屏設計尺寸。設計器裡同普通圖片，按座標顯示
 */
const asBackground = computed(() => props.ispreview && !!transStyle.value.asBackground)
const backgroundStyle = {
  left: '0',
  top: '0',
  right: 'auto',
  width: '100%',
  height: '100%',
  zIndex: -1
}

const styleColor = computed(() => ({
  ...baseStyle.value,
  ...(asBackground.value ? backgroundStyle : {})
}))
const baseStyle = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  background: transStyle.value.background,
  'text-align': transStyle.value.textAlign,
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px'
}))
const imgStyle = computed(() => ({
  'border-radius': transStyle.value.borderRadius + 'px',
  opacity: transStyle.value.transparency / 100,
  animation: transStyle.value.startRotate
    ? 'ajreport-turn ' + (101 - transStyle.value.rotationSpeed) / 10 + 's linear infinite'
    : 'none'
}))

// 聯動收到的取數引數，只儲存在本元件執行時（同文字元件）：不寫回 props，之後定時重新整理繼續疊加
const linkageContextData: Record<string, any> = {}

/** 取數引數：配置的 dynamicData，contextData 疊加聯動收到的值（只覆蓋已有的鍵）；沒有選資料集時為 undefined，不取數 */
function getDynamicData() {
  const dynamicData = optionsData.value.dynamicData
  if (!dynamicData?.setCode) {
    return undefined
  }
  const contextData = { ...dynamicData.contextData }
  Object.keys(linkageContextData).forEach((key) => {
    if (key in contextData) {
      contextData[key] = linkageContextData[key]
    }
  })
  return { ...dynamicData, contextData }
}

/** 取一次動態地址 */
function fetchData(params: NonNullable<ReturnType<typeof getDynamicData>>) {
  queryEchartsData(params).then((res: any) => {
    // 對映的是標量欄位（同文字元件），取第一行；沒有行時為空，顯示預設圖
    dynamicValue.value = res && res.length ? res[0].value : undefined
    dynamicFailed.value = false
  })
}

/** 取數；也是聯動目標收到訊息時的處理。靜態資料不取數 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh()
  if (e && paramsConfig) {
    paramsConfig.forEach((conf) => {
      if (conf.targetKey) {
        linkageContextData[conf.targetKey] = e[conf.originKey]
      }
    })
  }
  // 靜態資料、沒有選資料集時不取數，顯示預設圖
  const params = isDynamicData.value ? getDynamicData() : undefined
  if (!params) {
    dynamicValue.value = undefined
    return
  }
  fetchData(params)
  // 預覽時按重新整理時間定時取數（設計器裡只取一次），同 useWidget.loadDynamicData
  if (props.ispreview) {
    startRefresh(() => fetchData(params), optionsData.value.refreshTime)
  }
}

/** 只在資料配置變化時重新取數；樣式（旋轉、透明度等）變化不取數 */
watch(
  () => props.value!.data,
  () => setOptionsData(),
  { deep: true }
)

/** 解除安裝 */
onBeforeUnmount(() => closeViewer?.())

/** 初始化 */
onMounted(() => {
  registerLinkageTarget() // 聯動-目標元件邏輯
  setOptionsData()
})
</script>

<template>
  <div class="wh-full overflow-hidden" :style="styleColor" :data-background="asBackground || null">
    <!-- 可放大時包一層原生按鈕：可 Tab 聚焦，Enter、Space 開啟，讀屏讀出按鈕名稱；其餘情況與原來一樣只有圖片 -->
    <button
      v-if="zoomable"
      type="button"
      class="block wh-full cursor-zoom-in border-0 bg-transparent p-0"
      :aria-label="zoomLabel"
      :title="zoomLabel"
      @click="handleZoom"
    >
      <img
        class="wh-full"
        :class="transStyle.startRotate ? 'startImg' : ''"
        :style="imgStyle"
        :src="imageUrl"
        alt=""
        @error="handleImageError"
      />
    </button>
    <img
      v-else
      class="wh-full"
      :class="transStyle.startRotate ? 'startImg' : ''"
      :style="imgStyle"
      :src="imageUrl"
      alt=""
      @error="handleImageError"
    />
  </div>
</template>

<style scoped lang="scss">
.startImg {
  animation: ajreport-turn 1s linear infinite;
}
</style>

<!-- keyframes 不能 scoped（inline style 引用其名稱），使用帶字首的唯一名稱避免汙染宿主 -->
<style lang="scss">
@keyframes ajreport-turn {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}
</style>
