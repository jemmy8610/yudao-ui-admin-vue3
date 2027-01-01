<template>
  <ElDialog v-if="isModal" v-model="showSearch" :show-close="false" :title="t('layout.menuSearch')">
    <el-select
      filterable
      :reserve-keyword="false"
      remote
      :placeholder="t('layout.menuSearchPlaceholder')"
      :remote-method="remoteMethod"
      style="width: 100%"
      @change="handleChange"
    >
      <el-option
        v-for="item in options"
        :key="item.value"
        :label="item.label"
        :value="item.value"
      />
    </el-select>
  </ElDialog>
  <div v-else class="header-action" @click.stop="setTopSearch(!showTopSearch)">
    <!-- 原生 button 便於鍵盤聚焦與讀屏；不單獨繫結點選，啟用後冒泡到外層統一切換，只切換一次 -->
    <button
      :aria-expanded="showTopSearch"
      :aria-label="t('layout.menuSearch')"
      class="router-search-trigger"
      type="button"
    >
      <Icon icon="ep:search" :color="color" />
    </button>
    <el-select
      ref="topSelectRef"
      @click.stop
      filterable
      :reserve-keyword="false"
      remote
      :placeholder="t('layout.menuSearchPlaceholder')"
      :remote-method="remoteMethod"
      class="overflow-hidden transition-all-600"
      :class="showTopSearch ? '!w-220px ml2' : '!w-0'"
      @change="handleChange"
    >
      <el-option
        v-for="item in options"
        :key="item.value"
        :label="item.label"
        :value="item.value"
      />
    </el-select>
  </div>
</template>

<script lang="ts" setup>
import type { RouteRecordNormalized } from 'vue-router'
import { getRouteTitle } from '@/utils/routeTitle'
import { createRouteLocation, resolveDynamicPath } from '@/utils/routeParams'
import { isUrl } from '@/utils/is'

const props = defineProps({
  isModal: {
    type: Boolean,
    default: true
  },
  color: { type: String, default: '' }
})

const { t } = useI18n()
const router = useRouter() // 路由物件
const showSearch = ref(false) // 是否顯示彈框
const showTopSearch = ref(false) // 是否顯示頂部搜尋框
const topSelectRef = ref() // 頂部搜尋框
const keyword = ref('') // 使用者輸入的值
// 路由錶快照：router.getRoutes() 不是響應式，動態路由在本元件建立後註冊，登出、重新登入時也會撤銷、重新註冊；
// 每次開啟搜尋和每次輸入回撥時重新讀取，相同關鍵詞也能拿到最新路由
const routes = shallowRef<RouteRecordNormalized[]>([])
const refreshRoutes = () => {
  routes.value = router.getRoutes()
}

// 可搜尋的路由：有標題；不是隻做重定向的目錄；動態引數可由選單引數（meta.params）補齊；
// 隱藏路由只有 canTo 時可搜尋（與選單一致），登入、錯誤頁等隱藏路由不出現
const isSearchable = (route: RouteRecordNormalized): boolean => {
  const { meta } = route
  if (!meta?.title || route.redirect) return false
  if (meta.hidden && !meta.canTo) return false
  return !resolveDynamicPath(route.path, meta.params as Record<string, any> | undefined).includes(
    ':'
  )
}

const options = computed(() => {
  // 提示選項
  if (!keyword.value) {
    return []
  }
  // 從路由錶快照篩選；按原始標題（靜態路由的語言 key，相容原有搜尋）、展示標題（靜態路由翻譯後、後端選單原文）及路徑搜尋，
  // 按展示標題顯示（切換語言時隨之更新）
  const list = routes.value
    .filter(isSearchable)
    .map((item) => ({ item, title: getRouteTitle(item.meta) }))
    .filter(({ item, title }) => {
      return (
        String(item.meta.title ?? '').indexOf(keyword.value) > -1 ||
        title.indexOf(keyword.value) > -1 ||
        item.path.indexOf(keyword.value) > -1
      )
    })
  return list.map(({ item, title }) => {
    return {
      label: `${title}${item.path}`,
      value: item.path
    }
  })
})

function remoteMethod(data: string) {
  refreshRoutes()
  keyword.value = data
}

// 與選單點選一致：外鏈選單新視窗開啟；站內路由帶上選單配置的 query、hash、params
function handleChange(path: string) {
  hiddenSearch()
  hiddenTopSearch()
  const route = router.getRoutes().find((item) => item.path === path)
  if (!route) return
  const link = route.meta?.link
  if (typeof link === 'string') {
    window.open(link)
    return
  }
  if (isUrl(route.path)) {
    window.open(route.path)
    return
  }
  const name = typeof route.name === 'string' ? route.name : undefined
  router.push(createRouteLocation(route.path, route.meta, name))
}

function hiddenSearch() {
  showSearch.value = false
}

function hiddenTopSearch() {
  showTopSearch.value = false
}

// 頂部搜尋框展開時聚焦輸入，可直接鍵入
function setTopSearch(visible: boolean) {
  showTopSearch.value = visible
  if (visible) {
    nextTick(() => topSelectRef.value?.focus())
  }
}

// 開啟搜尋時重新整理路由快照（彈框：Ctrl+K、openSearch；頂欄：點選圖示、openSearch）
watch([showSearch, showTopSearch], ([modalVisible, topVisible]) => {
  if (modalVisible || topVisible) refreshRoutes()
})

function openSearch() {
  if (props.isModal) {
    showSearch.value = true
  } else {
    setTopSearch(true)
  }
}

onMounted(() => {
  window.addEventListener('keydown', listenKey)
  window.addEventListener('click', hiddenTopSearch)
})

onUnmounted(() => {
  window.removeEventListener('keydown', listenKey)
  window.removeEventListener('click', hiddenTopSearch)
})

// 監聽 ctrl + k：只由彈框模式的例項（App.vue 中的全域性搜尋）響應，切換彈框；
// 頂欄模式（ToolHeader 中 isModal=false）不響應，避免同一快捷鍵同時開啟兩個搜尋
function listenKey(event: KeyboardEvent) {
  if (!props.isModal) return
  if ((event.ctrlKey || event.metaKey) && event.key?.toLowerCase() === 'k') {
    // 阻止觸發瀏覽器預設事件
    event.preventDefault()
    showSearch.value = !showSearch.value
  }
}

defineExpose({
  openSearch
})
</script>

<style lang="scss" scoped>
// :where 不增加優先順序，只重設原生 button 預設樣式，圖示仍在外層 header-action 中居中，保留 focus outline
:where(.router-search-trigger) {
  display: inline-flex;
  padding: 0;
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: transparent;
  border: 0;
  align-items: center;
}
</style>
