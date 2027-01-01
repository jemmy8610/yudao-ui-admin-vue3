/*
 * @Descripttion: 大屏設定項
 * @version:
 * @Author: Devli
 * @Date: 2021-3-23 13:01:07
 * @LastEditors: qianlishi
 * @LastEditTime: 2023-3-9 15:00:35
 */
import type { ScreenConfig, WidgetTool } from './types'

import { screenConfig } from './configure/screen'
import { widgetDefinitions } from './widget-definitions'

/** 工具欄的一個分組 */
interface WidgetToolGroup {
  name: string
  type: string
  list: WidgetTool[]
}

/**
 * 按 type 分組，組的順序和組內順序都按定義清單裡第一次出現的先後；
 * 同時把每個元件定義的 widgetId 置為空串（有副作用）
 */
const groupToolsByType = (tools: WidgetTool[]): WidgetToolGroup[] => {
  const groups: WidgetToolGroup[] = []
  for (const tool of tools) {
    tool.widgetId = ''
    const group = groups.find((item) => item.type === tool.type)
    if (group) {
      group.list.push(tool)
    } else {
      groups.push({ name: tool.tabName, type: tool.type, list: [tool] })
    }
  }
  return groups
}

const widgetTools = groupToolsByType(widgetDefinitions) // 工具欄分組

/** 按 code 取配置：'screen' 是大屏根配置，其餘是元件定義；找不到返回 undefined */
const getToolByCode = (code: string): ScreenConfig | WidgetTool | undefined => {
  if (code === 'screen') {
    return screenConfig
  }
  return widgetDefinitions.find((item) => item.code === code)
}

export { widgetTools, getToolByCode }
