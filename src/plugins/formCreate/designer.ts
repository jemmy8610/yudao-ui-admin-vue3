import type { App } from 'vue'
import { getCurrentInstance } from 'vue'
import FcDesigner from '@form-create/designer'
import { setupFormCreate } from './index'

const installedApps = new WeakSet<App>() // 已安裝表單設計器的應用

/** 安裝表單設計器（依賴 form-create 渲染器及自定義元件） */
export const setupFcDesigner = (app: App) => {
  setupFormCreate(app)
  if (installedApps.has(app)) {
    return
  }
  installedApps.add(app)
  app.use(FcDesigner)
}

/**
 * 按需安裝表單設計器：在使用 <fc-designer /> 的元件 setup 中同步呼叫，保證渲染設計器前已註冊
 *
 * 注意：不在 main.ts 啟動時安裝，表單設計器僅在需要設計功能的頁面載入
 */
export const useFcDesigner = () => {
  const instance = getCurrentInstance()
  if (instance) {
    setupFcDesigner(instance.appContext.app)
  }
}
