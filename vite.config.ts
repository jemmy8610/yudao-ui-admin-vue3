import { dirname, relative, resolve } from 'path'
import type { ConfigEnv, UserConfig } from 'vite'
import { loadEnv, normalizePath } from 'vite'
import { createVitePlugins } from './build/vite'
import { exclude, include } from './build/vite/optimize'
// 目前執行node命令時資料夾的地址(工作目錄)
const root = process.cwd()

// 路徑查詢
function pathResolve(dir: string) {
  return resolve(root, '.', dir)
}

function getRelativeScssUsePath(filename: string, targetPath: string) {
  const cleanFilename = filename.split('?')[0]
  const relativePath = normalizePath(relative(dirname(cleanFilename), targetPath))
  return relativePath.startsWith('.') ? relativePath : `./${relativePath}`
}

// https://vitejs.dev/config/
export default ({ command, mode }: ConfigEnv): UserConfig => {
  const isBuild = command === 'build'
  // 統一使用 Vite 解析後的 mode，相容 --mode=x、--host 在前等任意引數順序
  const env = loadEnv(mode, root) as any
  const variablesScssPath = pathResolve('src/styles/variables.scss')
  // CSS 產物目標：VITE_CSS_TARGET 為逗號分隔的目標（如 chrome87,safari14），設定時用於 CSS 轉換與壓縮，
  // 避免 autoprefixer 加的字首按預設現代目標被剔除；未設定保持 Vite 預設。隻影響 CSS，不代表 JS 及依賴相容這些瀏覽器；無效目標構建報錯
  const cssTarget = String(env.VITE_CSS_TARGET || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  return {
    base: env.VITE_BASE_PATH,
    // 服務端渲染
    server: {
      port: env.VITE_PORT, // 埠號
      host: '0.0.0.0',
      open: env.VITE_OPEN === 'true'
      // 本地跨域代理. 目前註解的原因：暫時沒有用途，server 端已經支援跨域
      // proxy: {
      //   ['/admin-api']: {
      //     target: env.VITE_BASE_URL,
      //     ws: false,
      //     changeOrigin: true,
      //     rewrite: (path) => path.replace(new RegExp(`^/admin-api`), ''),
      //   },
      // },
    },
    // 專案使用的vite外掛。 單獨提取到build/vite/plugin中管理
    plugins: createVitePlugins(isBuild, env),
    css: {
      lightningcss: {
        // Preserve legacy star-hack declarations by stripping invalid syntax during minification.
        errorRecovery: true
      },
      preprocessorOptions: {
        scss: {
          additionalData: (source: string, filename: string) => {
            const normalizedFilename = normalizePath(filename)
            // Windows 下更容易觸發重複注入：定義或顯式轉導變數的檔案，不能再次注入同一個
            // `@use ... as *`，否則 Sass 會報 duplicate global variables。
            if (
              normalizedFilename.endsWith('/src/styles/variables.scss') ||
              normalizedFilename.endsWith('/src/styles/global.module.scss')
            ) {
              return source
            }
            return `@use "${getRelativeScssUsePath(filename, variablesScssPath)}" as *;\n${source}`
          },
          api: 'modern-compiler'
        }
      }
    },
    // 使用 Vite 預設的 resolve.extensions；樣式檔案匯入需帶副檔名
    resolve: {
      alias: [
        {
          find: /@\//,
          replacement: `${pathResolve('src')}/`
        }
      ]
    },
    build: {
      chunkSizeWarningLimit: 2000,
      minify: 'oxc',
      outDir: env.VITE_OUT_DIR || 'dist',
      reportCompressedSize: false,
      // 開啟時生成獨立的 .map 檔案
      sourcemap: env.VITE_SOURCEMAP === 'true',
      // CSS 分包開關：未配置時保持現有按 chunk 拆分 CSS，僅 VITE_USE_CSS_SPLIT=false 時合併為單個 CSS 檔案
      cssCodeSplit: env.VITE_USE_CSS_SPLIT !== 'false',
      ...(cssTarget.length ? { cssTarget } : {}),
      // Vite 8 中 rollupOptions 是 rolldownOptions 的棄用別名
      rolldownOptions: {
        output: {
          minify: {
            compress: {
              dropDebugger: env.VITE_DROP_DEBUGGER === 'true',
              dropConsole: env.VITE_DROP_CONSOLE === 'true'
            }
          },
          codeSplitting: {
            // 目標：ECharts、表單渲染/設計器等重庫隨使用它們的頁面載入，避免阻塞不使用它們的頁面；
            // vendor-initial 只減少入口已靜態依賴的第三方包的請求碎片，並不是把非同步重庫合進入口
            groups: [
              // ECharts 及其渲染引擎 zrender 各自獨立成 chunk。priority 高於 vendor-initial，避免被其兜底規則吞掉；
              // includeDependenciesRecursively 只對這兩組關閉，防止 echarts 組把依賴 zrender 一併收入，vendor-initial 仍保持預設行為
              // tslib 獨立成無相依葉節點，避免 Rolldown 將 __extends 併入 Echart 導致 Echart -> echarts -> zrender -> Echart 迴圈初始化錯誤
              {
                name: 'tslib',
                test: /node_modules[\\/]tslib[\\/]/,
                priority: 15,
                includeDependenciesRecursively: false
              },
              {
                name: 'zrender',
                test: /node_modules[\\/]zrender[\\/]/,
                priority: 10,
                includeDependenciesRecursively: false
              },
              {
                name: 'echarts',
                test: /node_modules[\\/]echarts[\\/]/,
                priority: 10,
                includeDependenciesRecursively: false
              },
              { name: 'vendor-initial', test: /node_modules[\\/]/, tags: ['$initial'] } // 僅合併入口靜態依賴鏈上的第三方模組，避免 Element Plus 等被拆成大量小檔案；路由非同步依賴不受影響
            ]
          }
        }
      }
    },
    optimizeDeps: { include, exclude }
  }
}
