/**
 * 樹圖 json：資料為「節點編號、父節點編號、名稱、數值」的行，父節點為空或 0 時為根，建樹規則同表格樹形行（見 tableTree.ts）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowColorGroup,
  flowDataItems,
  flowLabelGroup,
  flowMarginGroup,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from './common'

export const widgetTree = {
  code: 'widget-tree',
  type: 'treemap',
  tabName: '層級圖',
  label: '樹圖',
  icon: 'iconzuzhijigou',
  options: {
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        value: '樹圖'
      },
      { type: 'vue-color', label: '背景顏色', name: 'background', required: false, value: '' },
      [
        {
          name: '樹圖設定',
          list: [
            {
              type: 'el-select',
              label: '佈局',
              name: 'treeLayout',
              required: false,
              selectOptions: [
                { code: 'orthogonal', name: '正交' },
                { code: 'radial', name: '徑向' }
              ],
              value: 'orthogonal'
            },
            {
              type: 'el-select',
              label: '方向(正交)',
              name: 'treeOrient',
              required: false,
              selectOptions: [
                { code: 'LR', name: '從左到右' },
                { code: 'RL', name: '從右到左' },
                { code: 'TB', name: '從上到下' },
                { code: 'BT', name: '從下到上' }
              ],
              value: 'LR'
            },
            {
              // 徑向佈局固定曲線
              type: 'el-select',
              label: '連線(正交)',
              name: 'treeEdgeShape',
              required: false,
              selectOptions: [
                { code: 'curve', name: '曲線' },
                { code: 'polyline', name: '折線' }
              ],
              value: 'curve'
            },
            {
              type: 'el-switch',
              label: '點選展開摺疊',
              name: 'treeExpand',
              required: false,
              value: true
            },
            {
              // 開啟點選展開摺疊時生效：0 只顯示根，-1 全部展開
              type: 'el-input-number',
              label: '預設展開層級',
              name: 'treeInitialDepth',
              required: false,
              value: -1,
              options: { min: -1, precision: 0 }
            },
            {
              type: 'el-switch',
              label: '縮放平移',
              name: 'treeRoam',
              required: false,
              value: false
            },
            {
              // 資料裡有多個根時，掛到這個名稱的虛擬根下
              type: 'el-input-text',
              label: '根節點名稱',
              name: 'treeRootName',
              required: false,
              value: '全部'
            },
            {
              type: 'el-input-number',
              label: '節點大小',
              name: 'treeSymbolSize',
              required: false,
              value: 8
            },
            {
              type: 'vue-color',
              label: '連線顏色',
              name: 'treeLineColor',
              required: false,
              value: '#4a6b8a'
            }
          ]
        },
        flowTitleGroup('樹圖'),
        flowLabelGroup(),
        flowTooltipGroup(),
        flowMarginGroup(),
        flowColorGroup()
      ]
    ],
    // 樣例：兩個根（總部、海外），掛到虛擬根「全部」下
    data: flowDataItems('widget-tree', 'TREE_PROPERTIES', [
      { id: 1, parent: 0, name: '總部', value: 120 },
      { id: 2, parent: 1, name: '研發中心', value: 60 },
      { id: 3, parent: 1, name: '市場部', value: 40 },
      { id: 4, parent: 2, name: '前端組', value: 25 },
      { id: 5, parent: 2, name: '後端組', value: 35 },
      { id: 6, parent: 0, name: '海外', value: 30 },
      { id: 7, parent: 6, name: '新加坡', value: 30 }
    ]),
    position: flowPositionItems(600, 400)
  }
} satisfies WidgetTool
