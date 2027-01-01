import { existsSync, readdirSync, readFileSync } from 'fs'
import { createRequire } from 'module'
import { dirname, extname, join, resolve } from 'path'
import type { Plugin, ResolvedConfig } from 'vite'

// 離線圖示子集：
// 僅 VITE_USE_ONLINE_ICON=false 時，構建期掃描 src 中以字面量出現的 `prefix:name`（相容 vi- 字首）
// 及 VITE_OFFLINE_ICONS 顯式配置的名稱，從 @iconify/json 中取出這些圖示組成子集，由 virtual:offline-icons
// 輸出給 src/plugins/svgIcon 同步註冊。不使用 Uno presetIcons，避免整集合打包與業務圖示改名。
// dev 下子集在啟動時生成，新增原始碼圖示需重啟 dev 才會包含。

const VIRTUAL_ID = 'virtual:offline-icons'
const RESOLVED_VIRTUAL_ID = '\0' + VIRTUAL_ID

// 圖示名字首，與 Icon.vue 的解析規則一致
const ICON_PREFIX = 'vi-'

// 已由 src/plugins/svgIcon 全量註冊的集合，不再重複打包（兩處需保持一致）
const FULL_COLLECTIONS = ['ep', 'fa', 'fa-solid']

// 掃描的原始碼型別
const SCAN_EXTENSIONS = ['.vue', '.ts', '.tsx', '.js', '.jsx']

// 圖示名稱：prefix:name，二者均為小寫字母、數字以'-'連線（Iconify 命名規則）
const NAME_PART = '[a-z0-9]+(?:-[a-z0-9]+)*'
const ICON_NAME_REG = new RegExp(`(?<![\\w:-])(${NAME_PART}):(${NAME_PART})(?![\\w:-])`, 'g')
const CONFIG_NAME_REG = new RegExp(`^(${NAME_PART}):(${NAME_PART})$`)

// 子集保留的集合級屬性：預設尺寸與偏移
const COLLECTION_PROPS = ['width', 'height', 'left', 'top']

interface IconifyCollection {
  prefix: string
  icons: Record<string, Record<string, unknown>>
  aliases?: Record<string, { parent: string } & Record<string, unknown>>
  [key: string]: unknown
}

interface OfflineIconsResult {
  collections: IconifyCollection[]
  iconCount: number
  extraCount: number
}

// 遞迴列出目錄下需要掃描的檔案
const listFiles = (dir: string, files: string[] = []): string[] => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    // 不跟隨原始碼符號連結，避免目錄環路或掃描專案外內容。
    if (entry.isSymbolicLink()) continue
    const file = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') listFiles(file, files)
    } else if (entry.isFile() && SCAN_EXTENSIONS.includes(extname(entry.name))) {
      files.push(file)
    }
  }
  return files
}

// 去掉一次 vi- 字首；去掉後不是已安裝的集合時保持原樣
const normalizePrefix = (prefix: string, available: Set<string>) => {
  if (prefix.startsWith(ICON_PREFIX)) {
    const stripped = prefix.slice(ICON_PREFIX.length)
    if (!available.has(prefix) && available.has(stripped)) return stripped
  }
  return prefix
}

export const createOfflineIconsPlugin = (env: Record<string, string> = {}): Plugin => {
  const enabled = env.VITE_USE_ONLINE_ICON === 'false'
  const root = process.cwd()
  let config: ResolvedConfig | undefined
  let result: OfflineIconsResult | undefined

  const generate = (): OfflineIconsResult => {
    // 定位 @iconify/json 的 json 目錄
    let jsonDir: string
    try {
      const require = createRequire(resolve(root, 'package.json'))
      jsonDir = join(dirname(require.resolve('@iconify/json/package.json')), 'json')
    } catch {
      throw new Error('[offline-icons] 未找到 @iconify/json，無法生成離線圖示')
    }
    const available = new Set(
      readdirSync(jsonDir)
        .filter((name) => name.endsWith('.json'))
        .map((name) => name.slice(0, -'.json'.length))
    )
    const cache = new Map<string, IconifyCollection>()
    const loadCollection = (prefix: string) => {
      let data = cache.get(prefix)
      if (!data) {
        data = JSON.parse(
          readFileSync(join(jsonDir, `${prefix}.json`), 'utf-8')
        ) as IconifyCollection
        cache.set(prefix, data)
      }
      return data
    }
    const hasIcon = (prefix: string, name: string) => {
      const data = loadCollection(prefix)
      return (
        Object.hasOwn(data.icons, name) || !!(data.aliases && Object.hasOwn(data.aliases, name))
      )
    }

    // prefix -> 圖示名稱集合
    const picked = new Map<string, Set<string>>()
    const pick = (prefix: string, name: string) => {
      if (FULL_COLLECTIONS.includes(prefix)) return
      let names = picked.get(prefix)
      if (!names) picked.set(prefix, (names = new Set()))
      names.add(name)
    }

    // 1. 原始碼字面量：集合與圖示都存在才收錄，其它形如 a:b 的字串忽略
    const srcDir = resolve(root, 'src')
    for (const file of existsSync(srcDir) ? listFiles(srcDir) : []) {
      const content = readFileSync(file, 'utf-8')
      for (const match of content.matchAll(ICON_NAME_REG)) {
        const prefix = normalizePrefix(match[1], available)
        if (available.has(prefix) && hasIcon(prefix, match[2])) pick(prefix, match[2])
      }
    }

    // 2. VITE_OFFLINE_ICONS：逗號分隔的 prefix:name，用於後台選單、執行時拼接等原始碼中沒有字面量的圖示；
    // 嚴格驗證，任一項無效即報錯，避免離線時靜默缺圖
    const invalid: string[] = []
    let extraCount = 0
    for (const raw of (env.VITE_OFFLINE_ICONS || '').split(',')) {
      const value = raw.trim()
      if (!value) continue
      const match = CONFIG_NAME_REG.exec(value)
      const prefix = match ? normalizePrefix(match[1], available) : ''
      if (!match) {
        invalid.push(`${value}（格式應為 prefix:name）`)
      } else if (!available.has(prefix)) {
        invalid.push(`${value}（@iconify/json 中不存在圖示集 ${prefix}）`)
      } else if (!hasIcon(prefix, match[2])) {
        invalid.push(`${value}（圖示集 ${prefix} 中不存在圖示 ${match[2]}）`)
      } else {
        pick(prefix, match[2])
        extraCount++
      }
    }
    if (invalid.length) {
      throw new Error(
        `[offline-icons] VITE_OFFLINE_ICONS 包含無效圖示：\n  ${invalid.join('\n  ')}`
      )
    }

    // 3. 生成子集：圖示本身、別名及其父級鏈（保留別名上的 rotate/hFlip/vFlip 等變換），以及集合級預設尺寸
    const collections: IconifyCollection[] = []
    let iconCount = 0
    for (const [prefix, names] of [...picked].sort(([a], [b]) => a.localeCompare(b))) {
      const data = loadCollection(prefix)
      const subset: IconifyCollection = { prefix, icons: {} }
      for (const key of COLLECTION_PROPS) {
        if (data[key] !== undefined) subset[key] = data[key]
      }
      const addName = (name: string) => {
        if (
          Object.hasOwn(subset.icons, name) ||
          (subset.aliases && Object.hasOwn(subset.aliases, name))
        )
          return
        if (Object.hasOwn(data.icons, name)) {
          subset.icons[name] = data.icons[name]
          return
        }
        const alias =
          data.aliases && Object.hasOwn(data.aliases, name) ? data.aliases[name] : undefined
        if (alias) {
          subset.aliases = subset.aliases || {}
          subset.aliases[name] = alias
          addName(alias.parent)
        }
      }
      for (const name of [...names].sort()) addName(name)
      iconCount += names.size
      collections.push(subset)
    }
    return { collections, iconCount, extraCount }
  }

  return {
    name: 'yudao:offline-icons',
    configResolved(resolvedConfig) {
      config = resolvedConfig
    },
    buildStart() {
      if (!enabled || result) return
      result = generate()
      config?.logger.info(
        `[offline-icons] 離線圖示子集：${result.collections.length} 個圖示集，${result.iconCount} 個圖示` +
          `（VITE_OFFLINE_ICONS 有效項 ${result.extraCount} 個），${FULL_COLLECTIONS.join('/')} 全量註冊`
      )
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_VIRTUAL_ID : undefined
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_ID) return
      if (!enabled) return 'export const offline = false\nexport const collections = []\n'
      if (!result) result = generate()
      return `export const offline = true\nexport const collections = ${JSON.stringify(result.collections)}\n`
    }
  }
}
