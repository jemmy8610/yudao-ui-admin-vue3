import { spawn } from 'child_process'
import type { ChildProcess } from 'child_process'
import type { Plugin, ViteDevServer } from 'vite'

// dev 啟動後複製服務地址（本地實現、不新增依賴）：
// 僅 VITE_DEV_URL_COPY=local|network 時啟用，複製 Vite 實際監聽的首個 local / network 地址（埠被佔用自動換口時為新埠）；
// build、preview 及 CI 環境不觸發。透過系統剪貼簿命令的 stdin 寫入，不經過 shell；任何失敗只提示，不影響 dev 服務。

type CopyMode = 'local' | 'network'

// 剪貼簿命令最長等待時間，超時結束子程序
const COPY_TIMEOUT = 3000

// 本程序最近一次複製的地址：vite.config 變更觸發 server 重啟且地址未變時，不重複寫入剪貼簿
const LAST_COPIED_KEY = Symbol.for('yudao:url-copy:last')

const isCI = () => !!process.env.CI && process.env.CI !== 'false'

// 按平台依次嘗試的剪貼簿命令，前一個不存在時嘗試下一個
const getClipboardCommands = (): [string, string[]][] => {
  if (process.platform === 'darwin') return [['pbcopy', []]]
  if (process.platform === 'win32') return [['clip', []]]
  const commands: [string, string[]][] = [
    ['xclip', ['-selection', 'clipboard']],
    ['xsel', ['--clipboard', '--input']]
  ]
  // wl-copy 僅在 Wayland 會話中可用
  if (process.env.WAYLAND_DISPLAY) commands.unshift(['wl-copy', []])
  return commands
}

// 執行剪貼簿命令並透過 stdin 寫入文字；命令不存在返回 'missing'，成功返回 'ok'，其餘返回失敗原因
const runCommand = (command: string, args: string[], text: string, children: Set<ChildProcess>) =>
  new Promise<string>((resolve) => {
    let settled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const child = spawn(command, args, { stdio: ['pipe', 'ignore', 'ignore'], windowsHide: true })
    const finish = (result: string) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      children.delete(child)
      resolve(result)
    }
    children.add(child)
    timer = setTimeout(() => {
      child.kill()
      finish(`${command} 超時`)
    }, COPY_TIMEOUT)
    child.on('error', (error: NodeJS.ErrnoException) => {
      finish(error.code === 'ENOENT' ? 'missing' : `${command}: ${error.message}`)
    })
    child.on('close', (code) => finish(code === 0 ? 'ok' : `${command} 退出碼 ${code}`))
    // 命令提前退出時寫入會 EPIPE，結果以 close / error 為準
    child.stdin?.on('error', () => {})
    child.stdin?.end(text)
  })

const copyServerUrl = async (
  server: ViteDevServer,
  mode: CopyMode,
  children: Set<ChildProcess>
) => {
  const { logger } = server.config
  const url = server.resolvedUrls?.[mode][0]
  if (!url) {
    logger.warn(
      `[url-copy] 沒有可複製的 ${mode} 地址` +
        (mode === 'network' ? '（server.host 需監聽外部地址）' : '')
    )
    return
  }
  const store = globalThis as unknown as Record<symbol, unknown>
  if (store[LAST_COPIED_KEY] === url) return
  const commands = getClipboardCommands()
  for (const [command, args] of commands) {
    const result = await runCommand(command, args, url, children)
    if (result === 'missing') continue
    if (result === 'ok') {
      store[LAST_COPIED_KEY] = url
      logger.info(`[url-copy] 已複製 ${mode} 地址到剪貼簿：${url}`)
    } else {
      logger.warn(`[url-copy] 複製地址失敗（${result}），dev 服務不受影響`)
    }
    return
  }
  logger.warn(
    `[url-copy] 未找到剪貼簿命令（${commands.map(([command]) => command).join(' / ')}），` +
      'dev 服務不受影響'
  )
}

export const createUrlCopyPlugin = (env: Record<string, string> = {}): Plugin | undefined => {
  const mode = env.VITE_DEV_URL_COPY
  if (mode !== 'local' && mode !== 'network') return undefined
  return {
    name: 'yudao:url-copy',
    apply: 'serve',
    configureServer(server) {
      const httpServer = server.httpServer
      // 中介軟體模式沒有自身的 http 服務，CI 環境不操作剪貼簿
      if (!httpServer || isCI()) return
      const children = new Set<ChildProcess>()
      // Vite 在 listen 時以 prependListener 寫入 resolvedUrls，此監聽執行時已是實際監聽地址
      httpServer.once('listening', () => {
        void copyServerUrl(server, mode, children)
      })
      // 服務關閉（含重啟）時結束仍在執行的剪貼簿命令，不遺留子程序
      httpServer.once('close', () => {
        for (const child of children) child.kill()
        children.clear()
      })
    }
  }
}
