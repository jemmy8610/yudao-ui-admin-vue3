import { resolve } from 'path'
import Vue from '@vitejs/plugin-vue'
import VueJsx from '@vitejs/plugin-vue-jsx'
import VueI18nPlugin from '@intlify/unplugin-vue-i18n/vite'
// @ts-ignore
import ElementPlus from 'unplugin-element-plus/vite'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import viteCompression from 'vite-plugin-compression'
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons-ng'
import UnoCSS from 'unocss/vite'
import { visualizer } from 'rollup-plugin-visualizer'
import type { PluginOption } from 'vite'
import { createOfflineIconsPlugin } from './offlineIcons'
import { createElementPlusStylePlugin, isAllElementPlusStyle } from './elementPlusStyle'
import { createUrlCopyPlugin } from './urlCopy'

export function createVitePlugins(isBuild = false, env: Record<string, string> = {}) {
  const root = process.cwd()
  // Element Plus 全量樣式模式（VITE_USE_ALL_ELEMENT_PLUS_STYLE=true）：樣式由 virtual:element-plus-style 統一提供，
  // 自動匯入元件/API 時不再逐個引入樣式；其它取值保持原有按需樣式
  const allElementPlusStyle = isAllElementPlusStyle(env)
  const elementPlusResolver = () =>
    allElementPlusStyle ? ElementPlusResolver({ importStyle: false }) : ElementPlusResolver()
  const compressTypes = (env.VITE_COMPRESS || '')
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item === 'gzip' || item === 'brotli')

  // 路徑查詢
  function pathResolve(dir: string) {
    return resolve(root, '.', dir)
  }

  const plugins = [
    Vue(),
    VueJsx(),
    // 構建期預編譯 src/locales 語言包，並設定 vue-i18n 特性開關。
    // 顯式宣告 runtimeOnly、compositionOnly（搖掉 legacy API），取值與外掛預設相同；
    // fullInstall 沿用預設 true，dropMessageCompiler 沿用預設 false（保留執行時編譯，未預編譯的文案仍可正常翻譯）
    VueI18nPlugin({
      runtimeOnly: true,
      compositionOnly: true,
      include: [pathResolve('src/locales/**')]
    }),
    UnoCSS(),
    // 為顯式 import 的 Element Plus 元件注入按需樣式；全量樣式模式下不需要
    !allElementPlusStyle && ElementPlus(),
    createElementPlusStylePlugin(env),
    AutoImport({
      include: [
        /\.[tj]sx?$/, // .ts, .tsx, .js, .jsx
        /\.vue$/,
        /\.vue\?vue/, // .vue
        /\.md$/ // .md
      ],
      imports: [
        'vue',
        'vue-router',
        // 可額外新增需要 autoImport 的元件
        {
          '@/hooks/web/useI18n': ['useI18n'],
          '@/hooks/web/useMessage': ['useMessage'],
          '@/hooks/web/useTable': ['useTable'],
          '@/utils/formRules': ['required'],
          '@/utils/dict': ['DICT_TYPE']
        }
      ],
      dts: !isBuild && 'src/types/auto-imports.d.ts',
      resolvers: [elementPlusResolver()],
      eslintrc: {
        enabled: false, // Default `false`
        filepath: './.eslintrc-auto-import.json', // Default `./.eslintrc-auto-import.json`
        globalsPropValue: true // Default `true`, (true | false | 'readonly' | 'readable' | 'writable' | 'writeable')
      }
    }),
    Components({
      // 生成自定義 `auto-components.d.ts` 全域性宣告
      dts: !isBuild && 'src/types/auto-components.d.ts',
      // 自定義元件的解析器
      resolvers: [elementPlusResolver()],
      globs: ['src/components/**/**.{vue, md}', '!src/components/DiyEditor/components/mobile/**']
    }),
    createSvgIconsPlugin({
      iconDirs: [pathResolve('src/assets/svgs')],
      symbolId: 'icon-[dir]-[name]'
    }),
    // 離線圖示子集：預設線上時只輸出空模組，僅 VITE_USE_ONLINE_ICON=false 時生成
    createOfflineIconsPlugin(env),
    // dev 啟動後複製服務地址：僅 dev 且 VITE_DEV_URL_COPY=local|network 時啟用
    !isBuild && createUrlCopyPlugin(env),
    isBuild &&
      compressTypes.includes('gzip') &&
      viteCompression({
        verbose: true, // 是否在控制檯輸出壓縮結果
        disable: false, // 是否禁用
        threshold: 10240, // 體積大於 threshold 才會被壓縮,單位 b
        algorithm: 'gzip', // 壓縮演算法,可選 [ 'gzip' , 'brotliCompress' ,'deflate' , 'deflateRaw']
        ext: '.gz', // 生成的壓縮包字尾
        deleteOriginFile: false //壓縮後是否刪除原始檔
      }),
    isBuild &&
      compressTypes.includes('brotli') &&
      viteCompression({
        verbose: true,
        disable: false,
        threshold: 10240,
        algorithm: 'brotliCompress',
        ext: '.br',
        deleteOriginFile: false
      }),
    // 打包體積分析：預設關閉，僅 build 且 VITE_USE_BUNDLE_ANALYZER=true 時生成離線報告；按官方建議放在最後
    isBuild &&
      env.VITE_USE_BUNDLE_ANALYZER === 'true' &&
      (visualizer({
        filename: resolve(root, 'output/bundle-analyzer/stats.html'),
        open: false
      }) as PluginOption)
  ]

  return plugins.filter(Boolean)
}
