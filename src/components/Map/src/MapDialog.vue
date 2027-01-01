<!-- 地圖選擇彈窗元件：基於百度地圖 GL 實現 -->
<template>
  <Dialog
    title="百度地圖"
    v-model="dialogVisible"
    @opened="handleDialogOpened"
    @closed="handleDialogClosed"
  >
    <div class="w-full">
      <!-- 第一行：位置搜尋 -->
      <el-form label-width="80px">
        <el-form-item label="定位位置">
          <el-select
            class="w-full"
            v-model="state.address"
            clearable
            filterable
            remote
            reserve-keyword
            placeholder="可輸入地址查詢經緯度"
            :remote-method="autoSearch"
            @change="handleAddressSelect"
            :loading="state.loading"
          >
            <el-option
              v-for="item in state.mapAddressOptions"
              :key="item.value"
              :label="item.name"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <!-- 第二行：座標顯示 -->
        <el-form-item label="目前座標">
          <div class="flex items-center gap-4">
            <span>經度: {{ state.longitude || '-' }}</span>
            <span>緯度: {{ state.latitude || '-' }}</span>
          </div>
        </el-form-item>
      </el-form>
      <!-- 第三行：地圖 -->
      <iframe
        v-if="state.mapContainerReady && mapFrameHtml"
        ref="mapFrameRef"
        :srcdoc="mapFrameHtml"
        class="block w-full h-[400px] mt-[10px] border-0"
        title="百度地圖"
      ></iframe>
      <div v-else class="w-full h-[400px] mt-[10px] flex items-center justify-center">
        <span class="text-gray-400">地圖載入中...</span>
      </div>
    </div>
    <template #footer>
      <el-button @click="handleConfirm" type="primary">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { BAIDU_MAP_FRAME_READY, buildBaiduMapFrameHtml } from './utils'

const emits = defineEmits(['confirm'])

const dialogVisible = ref(false)
const mapFrameRef = ref<HTMLIFrameElement>() // 地圖 iframe
const mapFrameHtml = buildBaiduMapFrameHtml() // 地圖 iframe 頁面
let mapApi: any = null // 目前地圖 iframe 中的百度地圖 GL 名稱空間，所有 SDK 物件都由它建立
const state = reactive({
  lonLat: '', // 經緯度字串，格式為 "經度,緯度"
  address: '', // 地址資訊
  loading: false, // 地址搜尋載入狀態
  latitude: '', // 緯度
  longitude: '', // 經度
  map: null as any, // 百度地圖例項
  mapAddressOptions: [] as any[], // 地址搜尋選項
  mapMarker: null as any, // 地圖示記點
  geocoder: null as any, // 地理編碼器例項
  mapContainerReady: false // 地圖容器是否準備好
})

// 初始經緯度（開啟彈窗時傳入）
const initLongitude = ref<number | undefined>()
const initLatitude = ref<number | undefined>()

/** 開啟彈窗 */
const open = (longitude?: number, latitude?: number) => {
  initLongitude.value = longitude
  initLatitude.value = latitude
  state.longitude = Number.isFinite(longitude) ? String(longitude) : ''
  state.latitude = Number.isFinite(latitude) ? String(latitude) : ''
  state.address = ''
  state.mapAddressOptions = []
  dialogVisible.value = true
}

defineExpose({ open })

/**
 * 彈窗開啟後顯示地圖 iframe，iframe 中的 SDK 載入完成後由 handleFrameMessage 初始化地圖
 *
 * 百度 GL SDK 的 destroy 會延遲清空例項並清理頁面級共享樣式，仍在排隊的回撥隨後讀取已清空的資料而拋錯，公開 API 沒有可等待的完成時機；
 * 因此地圖與 SDK 執行在獨立 iframe 中，關閉彈窗時移除 iframe，由瀏覽器回收其中的例項、定時器與 Worker，不呼叫 destroy
 */
const handleDialogOpened = () => {
  state.mapContainerReady = true
}

/** 彈窗關閉後移除地圖 iframe */
const handleDialogClosed = () => {
  state.map = null
  state.mapMarker = null
  state.geocoder = null
  state.loading = false
  state.mapContainerReady = false
  mapApi = null
}

/** 地圖 iframe 的 SDK 載入完成後初始化地圖，只處理目前 iframe 發出的訊息 */
const handleFrameMessage = (event: MessageEvent) => {
  const frameWindow = mapFrameRef.value?.contentWindow as any
  if (
    !frameWindow ||
    event.source !== frameWindow ||
    event.data?.type !== BAIDU_MAP_FRAME_READY ||
    state.map
  ) {
    return
  }
  const container = frameWindow.document.querySelector('#map')
  if (!container) {
    return
  }
  mapApi = frameWindow.BMapGL
  initMapInstance(container)
}

onMounted(() => {
  window.addEventListener('message', handleFrameMessage)
})

onBeforeUnmount(() => {
  window.removeEventListener('message', handleFrameMessage)
})

/** 初始化地圖例項 */
const initMapInstance = (container: HTMLElement) => {
  // 初始化地圖和地理編碼器
  initMap(container)
  initGeocoder()

  // 監聽地圖點選事件
  state.map.addEventListener('click', (e: any) => {
    const point = e.latlng
    state.lonLat = point.lng + ',' + point.lat
    regeoCode(state.lonLat)
  })

  // 如果有初始經緯度，載入標記點
  if (Number.isFinite(initLongitude.value) && Number.isFinite(initLatitude.value)) {
    const lonLat = `${initLongitude.value},${initLatitude.value}`
    regeoCode(lonLat)
  }
}

/** 初始化地圖 */
const initMap = (container: HTMLElement) => {
  state.map = new mapApi.Map(container)
  state.map.centerAndZoom(new mapApi.Point(116.404, 39.915), 11)
  state.map.enableScrollWheelZoom()
  state.map.disableDoubleClickZoom()

  state.map.addControl(new mapApi.NavigationControl())
  state.map.addControl(new mapApi.ScaleControl())
  state.map.addControl(new mapApi.ZoomControl())
}

/** 初始化地理編碼器 */
const initGeocoder = () => {
  state.geocoder = new mapApi.Geocoder()
}

/** 搜尋地址 */
const autoSearch = (queryValue: string) => {
  if (!queryValue || !mapApi) {
    state.mapAddressOptions = []
    return
  }

  state.loading = true

  // noinspection JSUnusedGlobalSymbols
  const localSearch = new mapApi.LocalSearch(state.map, {
    onSearchComplete: (results: any) => {
      state.loading = false
      const temp: any[] = []

      if (results && results._pois) {
        results._pois.forEach((p: any) => {
          const point = p.point
          if (point && Number.isFinite(point.lng) && Number.isFinite(point.lat)) {
            temp.push({
              name: p.title,
              value: point.lng + ',' + point.lat
            })
          }
        })
      }

      state.mapAddressOptions = temp
    }
  })

  localSearch.search(queryValue)
}

/** 處理地址選擇 */
const handleAddressSelect = (value: string) => {
  if (value) {
    regeoCode(value)
  }
}

/** 新增標記點 */
const setMarker = (lnglat: string[]) => {
  if (!lnglat) {
    return
  }

  if (state.mapMarker !== null) {
    state.map.removeOverlay(state.mapMarker)
  }

  const point = new mapApi.Point(lnglat[0], lnglat[1])
  state.mapMarker = new mapApi.Marker(point)

  state.map.addOverlay(state.mapMarker)
  state.map.centerAndZoom(point, 16)
}

/** 經緯度轉地址、新增標記點 */
const regeoCode = (lonLat: string) => {
  if (!lonLat) {
    return
  }
  const lnglat = lonLat.split(',')
  if (lnglat.length !== 2) {
    return
  }

  state.longitude = lnglat[0]
  state.latitude = lnglat[1]
  const point = new mapApi.Point(lnglat[0], lnglat[1])
  state.map.centerAndZoom(point, 16)

  setMarker(lnglat)
  getAddress(lnglat)
}

/** 根據經緯度取得地址資訊 */
const getAddress = (lnglat: string[]) => {
  const point = new mapApi.Point(lnglat[0], lnglat[1])
  state.geocoder.getLocation(point, (result: any) => {
    if (result && result.address) {
      state.address = result.address
    }
  })
}

/** 確認選擇 */
const handleConfirm = () => {
  if (state.longitude && state.latitude) {
    emits('confirm', {
      longitude: state.longitude,
      latitude: state.latitude,
      address: state.address
    })
  }
  dialogVisible.value = false
}
</script>
