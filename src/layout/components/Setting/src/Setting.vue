<script lang="ts" setup>
import { ElMessage } from 'element-plus'
import { useClipboard } from '@vueuse/core'

import { CACHE_KEY, useCache } from '@/hooks/web/useCache'

import { setCssVar } from '@/utils'
import { useAppStore } from '@/store/modules/app'
import { ThemeSwitch } from '@/layout/components/ThemeSwitch'
import ColorRadioPicker from './components/ColorRadioPicker.vue'
import InterfaceDisplay from './components/InterfaceDisplay.vue'
import LayoutRadioPicker from './components/LayoutRadioPicker.vue'
import { isHeaderNavLayout } from '@/utils/layout'
import { useSetting } from './useSetting'

defineOptions({ name: 'Setting' })

const { t } = useI18n()
const appStore = useAppStore()
const layout = computed(() => appStore.getLayout)
const { drawerVisible } = useSetting()

// 主題色相關
const systemTheme = ref(appStore.getTheme.elColorPrimary)

// 顯式選擇主色：主色記為已自定義；已自定義選單色時按新主色重新推導選單選中色（原行為），
// 未自定義選單色時預設選單選中色由 var.css 隨主色變化，不把選單記為自定義
const setSystemTheme = (color: string) => {
  setCssVar('--el-color-primary', color)
  appStore.setTheme({ elColorPrimary: color })
  const leftMenuBgColor = appStore.getTheme.leftMenuBgColor
  if (appStore.getCustomThemeParts.includes('menu') && leftMenuBgColor) {
    setMenuTheme(leftMenuBgColor)
  }
}

// 頭部 / 選單色塊只回顯使用者顯式選過的顏色；未自定義時不選中任何色塊（預設顏色隨明暗變化）
// 頭部主題相關
const headerTheme = ref(
  appStore.getCustomThemeParts.includes('header') ? appStore.getTheme.topHeaderBgColor || '' : ''
)

// 頭部、選單主題計算統一由 app store 提供，這裡轉調，便於其它頁面複用
const setHeaderTheme = (color: string) => {
  appStore.setHeaderTheme(color)
}

// 選單主題相關
const menuTheme = ref(
  appStore.getCustomThemeParts.includes('menu') ? appStore.getTheme.leftMenuBgColor || '' : ''
)

const setMenuTheme = (color: string) => {
  appStore.setMenuTheme(color)
}

// 掛載、切換佈局不再自動寫入頭部 / 選單顏色（只有顯式選色才改主題），
// 頂部導航佈局下選單跟隨頭部色由 app store 的 setLayout / setCssVarTheme 渲染

// 複製
const copyConfig = async () => {
  const { copy, copied, isSupported } = useClipboard({
    legacy: true,
    source: `
      // 麵包屑
      breadcrumb: ${appStore.getBreadcrumb},
      // 麵包屑圖示
      breadcrumbIcon: ${appStore.getBreadcrumbIcon},
      // 摺疊圖示
      hamburger: ${appStore.getHamburger},
      // 全屏圖示
      screenfull: ${appStore.getScreenfull},
      // 尺寸圖示
      size: ${appStore.getSize},
      // 多語言圖示
      locale: ${appStore.getLocale},
      // 訊息圖示
      message: ${appStore.getMessage},
      // IM 即時通訊圖示
      im: ${appStore.getIm},
      // 頁籤
      tagsView: ${appStore.getTagsView},
      // 頁籤
      tagsViewImmerse: ${appStore.getTagsViewImmerse},
      // 頁籤圖示
      tagsViewIcon: ${appStore.getTagsViewIcon},
      // logo
      logo: ${appStore.getLogo},
      // 選單手風琴
      uniqueOpened: ${appStore.getUniqueOpened},
      // 固定header
      fixedHeader: ${appStore.getFixedHeader},
      // 頁尾
      footer: ${appStore.getFooter},
      // 灰色模式
      greyMode: ${appStore.getGreyMode},
      // layout佈局
      layout: '${appStore.getLayout}',
      // 暗黑模式
      isDark: ${appStore.getIsDark},
      // 元件尺寸
      currentSize: '${appStore.getCurrentSize}',
      // 主題相關
      theme: {
        // 主題色
        elColorPrimary: '${appStore.getTheme.elColorPrimary}',
        // 左側選單邊框顏色
        leftMenuBorderColor: '${appStore.getTheme.leftMenuBorderColor}',
        // 左側選單背景顏色
        leftMenuBgColor: '${appStore.getTheme.leftMenuBgColor}',
        // 左側選單淺色背景顏色
        leftMenuBgLightColor: '${appStore.getTheme.leftMenuBgLightColor}',
        // 左側選單選中背景顏色
        leftMenuBgActiveColor: '${appStore.getTheme.leftMenuBgActiveColor}',
        // 左側選單收起選中背景顏色
        leftMenuCollapseBgActiveColor: '${appStore.getTheme.leftMenuCollapseBgActiveColor}',
        // 左側選單字型顏色
        leftMenuTextColor: '${appStore.getTheme.leftMenuTextColor}',
        // 左側選單選中字型顏色
        leftMenuTextActiveColor: '${appStore.getTheme.leftMenuTextActiveColor}',
        // logo字型顏色
        logoTitleTextColor: '${appStore.getTheme.logoTitleTextColor}',
        // logo邊框顏色
        logoBorderColor: '${appStore.getTheme.logoBorderColor}',
        // 頭部背景顏色
        topHeaderBgColor: '${appStore.getTheme.topHeaderBgColor}',
        // 頭部字型顏色
        topHeaderTextColor: '${appStore.getTheme.topHeaderTextColor}',
        // 頭部懸停顏色
        topHeaderHoverColor: '${appStore.getTheme.topHeaderHoverColor}',
        // 頭部邊框顏色
        topToolBorderColor: '${appStore.getTheme.topToolBorderColor}'
      }
    `
  })
  if (!isSupported) {
    ElMessage.error(t('setting.copyFailed'))
  } else {
    await copy()
    if (unref(copied)) {
      ElMessage.success(t('setting.copySuccess'))
    }
  }
}

// 清空快取
const clear = () => {
  const { wsCache } = useCache()
  wsCache.delete(CACHE_KEY.LAYOUT)
  wsCache.delete(CACHE_KEY.THEME)
  wsCache.delete(CACHE_KEY.THEME_CUSTOM_PARTS)
  wsCache.delete(CACHE_KEY.IS_DARK)
  wsCache.delete(CACHE_KEY.CURRENT_SIZE)
  wsCache.delete(CACHE_KEY.FIXED_MENU)
  wsCache.delete(CACHE_KEY.COLLAPSE)
  window.location.reload()
}
</script>

<template>
  <ElDrawer v-model="drawerVisible" :z-index="4000" direction="rtl" size="350px">
    <template #header>
      <span class="text-16px font-700">{{ t('setting.projectSetting') }}</span>
    </template>

    <div class="text-center">
      <!-- 主題 -->
      <ElDivider>{{ t('setting.theme') }}</ElDivider>
      <ThemeSwitch
        :model-value="appStore.getIsDark"
        @update:model-value="appStore.setIsDark($event)"
      />

      <!-- 佈局 -->
      <ElDivider>{{ t('setting.layout') }}</ElDivider>
      <LayoutRadioPicker />

      <!-- 系統主題 -->
      <ElDivider>{{ t('setting.systemTheme') }}</ElDivider>
      <ColorRadioPicker
        v-model="systemTheme"
        :schema="[
          '#409eff',
          '#5b5bd6',
          '#009688',
          '#536dfe',
          '#ff5c93',
          '#ee4f12',
          '#0096c7',
          '#9c27b0',
          '#ff9800'
        ]"
        @change="setSystemTheme"
      />

      <!-- 頭部主題 -->
      <ElDivider>{{ t('setting.headerTheme') }}</ElDivider>
      <ColorRadioPicker
        v-model="headerTheme"
        :schema="[
          '#fff',
          '#151515',
          '#5172dc',
          '#e74c3c',
          '#24292e',
          '#394664',
          '#009688',
          '#383f45'
        ]"
        @change="setHeaderTheme"
      />

      <!-- 選單主題 -->
      <template v-if="!isHeaderNavLayout(layout)">
        <ElDivider>{{ t('setting.menuTheme') }}</ElDivider>
        <ColorRadioPicker
          v-model="menuTheme"
          :schema="[
            '#fff',
            '#001529',
            '#212121',
            '#273352',
            '#191b24',
            '#383f45',
            '#001628',
            '#344058'
          ]"
          @change="setMenuTheme"
        />
      </template>
    </div>

    <!-- 介面顯示 -->
    <ElDivider>{{ t('setting.interfaceDisplay') }}</ElDivider>
    <InterfaceDisplay />

    <ElDivider />
    <div>
      <el-button class="w-full" type="primary" @click="copyConfig">
        {{ t('setting.copy') }}
      </el-button>
    </div>
    <div class="mt-5px">
      <el-button class="w-full" type="danger" @click="clear">
        {{ t('setting.clearAndReset') }}
      </el-button>
    </div>
  </ElDrawer>
</template>
