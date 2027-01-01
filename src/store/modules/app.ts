import { CACHE_KEY, useCache } from '@/hooks/web/useCache'
import { ElementPlusSize } from '@/types/elementPlus'
import { LayoutType } from '@/types/layout'
import { ThemeTypes } from '@/types/theme'
import { humpToUnderline, setCssVar } from '@/utils'
import { colorIsDark, getCssColorVariable, hexToRGB, lighten, mix } from '@/utils/color'
import { isHeaderNavLayout, normalizeLayout } from '@/utils/layout'
import { useCssVar } from '@vueuse/core'
import { ElMessage } from 'element-plus'
import { defineStore } from 'pinia'
import { store } from '../index'

const { wsCache } = useCache()

/**
 * 主題分為主色、選單、頭部三部分：使用者顯式設定過的部分（customThemeParts）按已儲存顏色以內聯變數渲染；
 * 未設定的部分不寫內聯，由 var.css 按明暗提供預設值
 */
export type ThemePart = 'primary' | 'menu' | 'header'

const THEME_PARTS: ThemePart[] = ['primary', 'menu', 'header']

const THEME_PART_KEYS: Record<ThemePart, string[]> = {
  primary: ['elColorPrimary'],
  menu: [
    'leftMenuBorderColor',
    'leftMenuBgColor',
    'leftMenuBgLightColor',
    'leftMenuBgActiveColor',
    'leftMenuCollapseBgActiveColor',
    'leftMenuTextColor',
    'leftMenuTextActiveColor',
    'logoTitleTextColor',
    'logoBorderColor'
  ],
  header: ['topHeaderBgColor', 'topHeaderTextColor', 'topHeaderHoverColor', 'topToolBorderColor']
}

const getThemePart = (key: string): ThemePart | undefined =>
  THEME_PARTS.find((part) => THEME_PART_KEYS[part].includes(key))

const PRIMARY_LEVEL_VARS = [
  '--el-color-primary-light-3',
  '--el-color-primary-light-5',
  '--el-color-primary-light-7',
  '--el-color-primary-light-8',
  '--el-color-primary-light-9',
  '--el-color-primary-dark-2'
]

const removeCssVar = (prop: string) => {
  document.documentElement.style.removeProperty(prop)
}

/**
 * 已自定義的主題部分：無 THEME 快取為全新預設（忽略殘留標記）；
 * 有 THEME 快取時只認合法標記，標記缺失或異常一律視為全部自定義，不按顏色推斷使用者意圖
 */
const resolveCustomThemeParts = (): ThemePart[] => {
  if (!wsCache.get(CACHE_KEY.THEME)) {
    return []
  }
  const parts = wsCache.get(CACHE_KEY.THEME_CUSTOM_PARTS)
  if (Array.isArray(parts) && parts.every((part) => THEME_PARTS.includes(part))) {
    return THEME_PARTS.filter((part) => parts.includes(part))
  }
  return [...THEME_PARTS]
}

// 按選單背景色推導選單主題（原 setMenuTheme 規則，由 Setting 移入）
const getMenuThemeByColor = (color: string): Recordable => {
  const primaryColor = useCssVar('--el-color-primary', document.documentElement)
  const isDarkColor = colorIsDark(color)
  return {
    // 左側選單邊框顏色
    leftMenuBorderColor: isDarkColor ? 'inherit' : '#eee',
    // 左側選單背景顏色
    leftMenuBgColor: color,
    // 左側選單淺色背景顏色
    leftMenuBgLightColor: isDarkColor ? lighten(color!, 6) : color,
    // 左側選單選中背景顏色
    leftMenuBgActiveColor: isDarkColor
      ? 'var(--el-color-primary)'
      : hexToRGB(primaryColor.value || '#409eff', 0.1),
    // 左側選單收起選中背景顏色
    leftMenuCollapseBgActiveColor: isDarkColor
      ? 'var(--el-color-primary)'
      : hexToRGB(primaryColor.value || '#409eff', 0.1),
    // 左側選單字型顏色
    leftMenuTextColor: isDarkColor ? '#bfcbd9' : '#333',
    // 左側選單選中字型顏色
    leftMenuTextActiveColor: isDarkColor ? '#fff' : 'var(--el-color-primary)',
    // logo字型顏色
    // 淺色選單取上游淺色 Logo 標題色，避免繼承暗色模式正文淺色字後在白底上不可讀
    logoTitleTextColor: isDarkColor ? '#fff' : '#172033',
    // logo邊框顏色
    logoBorderColor: isDarkColor ? color : '#eee'
  }
}

// 按頭部背景色推導頭部主題（原 setHeaderTheme 規則）
const getHeaderThemeByColor = (color: string): Recordable => {
  const isDarkColor = colorIsDark(color)
  return {
    topHeaderBgColor: color,
    topHeaderTextColor: isDarkColor ? '#fff' : 'inherit',
    topHeaderHoverColor: isDarkColor ? lighten(color!, 6) : '#f6f6f6',
    topToolBorderColor: isDarkColor ? color : '#eee'
  }
}

interface AppState {
  breadcrumb: boolean
  breadcrumbIcon: boolean
  collapse: boolean
  uniqueOpened: boolean
  hamburger: boolean
  screenfull: boolean
  search: boolean
  size: boolean
  locale: boolean
  message: boolean
  im: boolean
  tagsView: boolean
  tagsViewImmerse: boolean
  tagsViewIcon: boolean
  logo: boolean
  fixedHeader: boolean
  greyMode: boolean
  pageLoading: boolean
  layout: LayoutType
  title: string
  isDark: boolean
  currentSize: ElementPlusSize
  sizeMap: ElementPlusSize[]
  mobile: boolean
  footer: boolean
  theme: ThemeTypes
  customThemeParts: ThemePart[]
  fixedMenu: boolean
}

export const useAppStore = defineStore('app', {
  state: (): AppState => {
    return {
      sizeMap: ['default', 'large', 'small'],
      mobile: false, // 是否是移動端
      title: import.meta.env.VITE_APP_TITLE, // 標題
      pageLoading: false, // 路由跳轉loading

      breadcrumb: true, // 麵包屑
      breadcrumbIcon: true, // 麵包屑圖示
      // 摺疊選單：重新整理後恢復桌面端上次的摺疊狀態，只認布林 true
      collapse: wsCache.get(CACHE_KEY.COLLAPSE) === true,
      uniqueOpened: false, // 是否只保持一個子選單的展開
      hamburger: true, // 摺疊圖示
      screenfull: true, // 全屏圖示
      search: true, // 搜尋圖示
      size: true, // 尺寸圖示
      locale: true, // 多語言圖示
      message: true, // 訊息圖示
      im: true, //IM即時通訊圖示
      tagsView: true, // 頁籤
      tagsViewImmerse: false, // 頁籤沉浸
      tagsViewIcon: true, // 是否顯示標籤圖示
      logo: true, // logo
      fixedHeader: true, // 固定toolheader
      footer: true, // 顯示頁尾
      greyMode: false, // 是否開始灰色模式，用於特殊悼念日
      fixedMenu: wsCache.get(CACHE_KEY.FIXED_MENU) || false, // 是否固定選單

      layout: normalizeLayout(wsCache.get(CACHE_KEY.LAYOUT)), // layout佈局
      isDark: wsCache.get(CACHE_KEY.IS_DARK) || false, // 是否是暗黑模式
      currentSize: wsCache.get(CACHE_KEY.CURRENT_SIZE) || 'default', // 元件尺寸
      // 已顯式自定義的主題部分（見 resolveCustomThemeParts），只有顯式設定主題時才會增加
      customThemeParts: resolveCustomThemeParts(),
      // 已儲存的主題快取原樣使用；僅無快取時採用預設主題物件（僅作展示與複製，未自定義的部分不按它渲染）：
      // 主色 #409eff + 淺色選單（選中背景為主色 10%，Logo 標題 #172033）
      theme: wsCache.get(CACHE_KEY.THEME) || {
        // 主題色
        elColorPrimary: '#409eff',
        // 左側選單邊框顏色
        leftMenuBorderColor: '#eee',
        // 左側選單背景顏色
        leftMenuBgColor: '#fff',
        // 左側選單淺色背景顏色
        leftMenuBgLightColor: '#fff',
        // 左側選單選中背景顏色
        leftMenuBgActiveColor: 'RGBA(64,158,255,0.1)',
        // 左側選單收起選中背景顏色
        leftMenuCollapseBgActiveColor: 'RGBA(64,158,255,0.1)',
        // 左側選單字型顏色
        leftMenuTextColor: '#333',
        // 左側選單選中字型顏色
        leftMenuTextActiveColor: 'var(--el-color-primary)',
        // logo字型顏色
        logoTitleTextColor: '#172033',
        // logo邊框顏色
        logoBorderColor: '#eee',
        // 頭部背景顏色
        topHeaderBgColor: '#fff',
        // 頭部字型顏色（與 var.css 淺色預設一致）
        topHeaderTextColor: '#526077',
        // 頭部懸停顏色
        topHeaderHoverColor: '#f4f5fb',
        // 頭部邊框顏色
        topToolBorderColor: '#eee'
      }
    }
  },
  getters: {
    getBreadcrumb(): boolean {
      return this.breadcrumb
    },
    getBreadcrumbIcon(): boolean {
      return this.breadcrumbIcon
    },
    getCollapse(): boolean {
      return this.collapse
    },
    getUniqueOpened(): boolean {
      return this.uniqueOpened
    },
    getHamburger(): boolean {
      return this.hamburger
    },
    getScreenfull(): boolean {
      return this.screenfull
    },
    getSize(): boolean {
      return this.size
    },
    getLocale(): boolean {
      return this.locale
    },
    getMessage(): boolean {
      return this.message
    },
    getIm(): boolean {
      return this.im
    },
    getTagsView(): boolean {
      return this.tagsView
    },
    getTagsViewImmerse(): boolean {
      return this.tagsViewImmerse
    },
    getTagsViewIcon(): boolean {
      return this.tagsViewIcon
    },
    getLogo(): boolean {
      return this.logo
    },
    getFixedHeader(): boolean {
      return this.fixedHeader
    },
    getGreyMode(): boolean {
      return this.greyMode
    },
    getFixedMenu(): boolean {
      return this.fixedMenu
    },
    getPageLoading(): boolean {
      return this.pageLoading
    },
    getLayout(): LayoutType {
      return this.layout
    },
    getTitle(): string {
      return this.title
    },
    getIsDark(): boolean {
      return this.isDark
    },
    getCurrentSize(): ElementPlusSize {
      return this.currentSize
    },
    getSizeMap(): ElementPlusSize[] {
      return this.sizeMap
    },
    getMobile(): boolean {
      return this.mobile
    },
    getTheme(): ThemeTypes {
      return this.theme
    },
    getCustomThemeParts(): ThemePart[] {
      return this.customThemeParts
    },
    getFooter(): boolean {
      return this.footer
    }
  },
  actions: {
    setPrimaryLight() {
      if (this.customThemeParts.includes('primary') && this.theme.elColorPrimary) {
        const elColorPrimary = this.theme.elColorPrimary
        // 與 Element Plus 一致：light-* 明色混白、暗色混暗色背景 #141414；dark-2 明色混黑、暗色混白
        const lightBase = this.isDark ? '#141414' : '#ffffff'
        const darkBase = this.isDark ? '#ffffff' : '#000000'
        const lightList = [3, 5, 7, 8, 9]
        lightList.forEach((v) => {
          setCssVar(`--el-color-primary-light-${v}`, mix(lightBase, elColorPrimary, v / 10))
        })
        setCssVar(`--el-color-primary-dark-2`, mix(darkBase, elColorPrimary, 0.2))
      } else {
        // 未自定義主色：主色及色階由 var.css 按明暗提供
        removeCssVar('--el-color-primary')
        PRIMARY_LEVEL_VARS.forEach(removeCssVar)
      }
      this.setAllColorRgbVars()
    },

    // 處理element自帶的主題色和輔助色的-rgb切換主題變化，如：--el-color-primary-rgb
    setAllColorRgbVars() {
      // 需要處理的顏色型別列表
      const colorTypes = ['primary', 'success', 'warning', 'danger', 'error', 'info']

      colorTypes.forEach((type) => {
        // 取得目前顏色值
        const colorValue = getCssColorVariable(`--el-color-${type}`)
        if (colorValue) {
          // 轉換為rgba並提取RGB部分
          const rgbaString = hexToRGB(colorValue, 1)
          const rgbValues = rgbaString.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i)
          if (rgbValues) {
            const [, r, g, b] = rgbValues
            // 設定對應的RGB變數
            setCssVar(`--el-color-${type}-rgb`, `${r}, ${g}, ${b}`)
          }
        }
      })
    },
    setBreadcrumb(breadcrumb: boolean) {
      this.breadcrumb = breadcrumb
    },
    setBreadcrumbIcon(breadcrumbIcon: boolean) {
      this.breadcrumbIcon = breadcrumbIcon
    },
    setCollapse(collapse: boolean) {
      this.collapse = collapse
      // 移動端的自動收起、抽屜開合不寫入快取，避免回到桌面端重新整理後沿用移動端狀態
      if (!this.mobile) {
        wsCache.set(CACHE_KEY.COLLAPSE, collapse)
      }
    },
    setUniqueOpened(uniqueOpened: boolean) {
      this.uniqueOpened = uniqueOpened
    },
    setHamburger(hamburger: boolean) {
      this.hamburger = hamburger
    },
    setScreenfull(screenfull: boolean) {
      this.screenfull = screenfull
    },
    setSize(size: boolean) {
      this.size = size
    },
    setLocale(locale: boolean) {
      this.locale = locale
    },
    setMessage(message: boolean) {
      this.message = message
    },
    setIm(im: boolean) {
      this.im = im
    },
    setTagsView(tagsView: boolean) {
      this.tagsView = tagsView
    },
    setTagsViewImmerse(tagsViewImmerse: boolean) {
      this.tagsViewImmerse = tagsViewImmerse
    },
    setTagsViewIcon(tagsViewIcon: boolean) {
      this.tagsViewIcon = tagsViewIcon
    },
    setLogo(logo: boolean) {
      this.logo = logo
    },
    setFixedHeader(fixedHeader: boolean) {
      this.fixedHeader = fixedHeader
    },
    setGreyMode(greyMode: boolean) {
      this.greyMode = greyMode
    },
    setFixedMenu(fixedMenu: boolean) {
      wsCache.set(CACHE_KEY.FIXED_MENU, fixedMenu)
      this.fixedMenu = fixedMenu
    },
    setPageLoading(pageLoading: boolean) {
      this.pageLoading = pageLoading
    },
    setLayout(layout: LayoutType) {
      const normalizedLayout = normalizeLayout(layout)
      if (this.mobile && normalizedLayout !== 'sidebar-nav') {
        ElMessage.warning('移動端模式下不支援切換其他佈局')
        return
      }
      this.layout = normalizedLayout
      // 移動端強制的 sidebar-nav 只用於顯示，不寫入快取，回到桌面端由 restoreLayout 恢復使用者選擇的佈局
      if (!this.mobile) {
        wsCache.set(CACHE_KEY.LAYOUT, this.layout)
      }
      // 頂部導航佈局的選單跟隨頭部色顯示：只重新渲染，不改已儲存的主題
      this.setCssVarTheme()
    },
    // 從移動端回到桌面端時，恢復快取中使用者選擇的佈局
    restoreLayout() {
      const layout = normalizeLayout(wsCache.get(CACHE_KEY.LAYOUT))
      if (layout !== this.layout) {
        this.layout = layout
        this.setCssVarTheme()
      }
    },
    setTitle(title: string) {
      this.title = title
    },
    setIsDark(isDark: boolean) {
      this.isDark = isDark
      if (this.isDark) {
        document.documentElement.classList.add('dark')
        document.documentElement.classList.remove('light')
      } else {
        document.documentElement.classList.add('light')
        document.documentElement.classList.remove('dark')
      }
      wsCache.set(CACHE_KEY.IS_DARK, this.isDark)
      this.setPrimaryLight()
    },
    setCurrentSize(currentSize: ElementPlusSize) {
      this.currentSize = currentSize
      wsCache.set(CACHE_KEY.CURRENT_SIZE, this.currentSize)
    },
    setMobile(mobile: boolean) {
      this.mobile = mobile
    },
    // 顯式設定主題（設定抽屜選色或外部直接呼叫）：合併並持久化，傳入鍵所屬部分記為已自定義，隨後渲染
    setTheme(theme: ThemeTypes) {
      this.theme = Object.assign(this.theme, theme)
      Object.keys(theme).forEach((key) => {
        const part = getThemePart(key)
        if (part && !this.customThemeParts.includes(part)) {
          this.customThemeParts.push(part)
        }
      })
      wsCache.set(CACHE_KEY.THEME, this.theme)
      wsCache.set(CACHE_KEY.THEME_CUSTOM_PARTS, this.customThemeParts)
      this.setCssVarTheme()
    },
    // 按已儲存主題渲染 CSS 變數；載入、切換佈局、明暗切換等自動路徑只走這裡，不寫快取、不改主題物件。
    // 已自定義部分寫內聯變數，未自定義部分移除內聯由 var.css 提供；頂部導航佈局下選單顯示跟隨頭部色
    setCssVarTheme() {
      const isCustom = (part: ThemePart) => this.customThemeParts.includes(part)
      // 先渲染主色，選單推導選中色時讀取的是目前生效主色
      if (isCustom('primary') && this.theme.elColorPrimary) {
        setCssVar('--el-color-primary', this.theme.elColorPrimary)
      }
      this.setPrimaryLight()
      const headerColor = isCustom('header') ? this.theme.topHeaderBgColor : undefined
      let menuTheme: Recordable | undefined
      if (isHeaderNavLayout(this.layout)) {
        menuTheme = headerColor ? getMenuThemeByColor(headerColor) : undefined
      } else {
        menuTheme = isCustom('menu') ? this.theme : undefined
      }
      for (const key in this.theme) {
        const part = getThemePart(key)
        const prop = `--${humpToUnderline(key)}`
        if (part === 'menu') {
          menuTheme ? setCssVar(prop, menuTheme[key]) : removeCssVar(prop)
        } else if (!part || isCustom(part)) {
          setCssVar(prop, this.theme[key])
        } else {
          removeCssVar(prop)
        }
      }
      // 已自定義頭部色時暗色工具列保持原 --el-bg-color 底色；預設主題跟隨頭部色（var.css）
      if (isCustom('header')) {
        setCssVar('--top-tool-dark-bg-color', 'var(--el-bg-color)')
      } else {
        removeCssVar('--top-tool-dark-bg-color')
      }
    },
    // 按頭部背景色設定頭部主題（顯式選色，由 Setting 移入）；
    // 頂部導航佈局下選單顯示跟隨頭部色由 setCssVarTheme 渲染，不改寫已儲存的選單色
    setHeaderTheme(color: string) {
      this.setTheme(getHeaderThemeByColor(color))
    },
    // 按選單背景色設定選單主題（顯式選色，由 Setting 移入）
    setMenuTheme(color: string) {
      this.setTheme(getMenuThemeByColor(color))
    },
    setFooter(footer: boolean) {
      this.footer = footer
    }
  },
  persist: false
})

export const useAppStoreWithOut = () => {
  return useAppStore(store)
}
