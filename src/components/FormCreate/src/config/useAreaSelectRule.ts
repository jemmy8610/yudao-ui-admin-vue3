import { generateUUID } from '@/utils'
import { localeProps, makeRequiredRule } from '@/components/FormCreate/src/utils'
import { AreaLevelEnum } from '@/utils/constants'

/**
 * 省市區選擇器規則
 */
export const useAreaSelectRule = () => {
  const label = '省市區選擇器'
  const name = 'AreaSelect'

  return {
    icon: 'icon-location',
    label,
    name,
    rule() {
      return {
        type: name,
        field: generateUUID(),
        title: label,
        info: '',
        $required: false
      }
    },
    props(_, { t }) {
      return localeProps(t, name + '.props', [
        makeRequiredRule(),
        {
          type: 'select',
          field: 'level',
          title: '選擇層級',
          value: AreaLevelEnum.DISTRICT,
          options: [
            { label: '省', value: AreaLevelEnum.PROVINCE },
            { label: '省/市', value: AreaLevelEnum.CITY },
            { label: '省/市/區', value: AreaLevelEnum.DISTRICT }
          ],
          info: '限制可選擇的地區層級'
        },
        {
          type: 'input',
          field: 'placeholder',
          title: '佔位符',
          value: '請選擇省市區'
        },
        {
          type: 'switch',
          field: 'clearable',
          title: '是否可清空',
          value: true
        },
        {
          type: 'switch',
          field: 'showAllLevels',
          title: '顯示完整路徑',
          value: true,
          info: '輸入框中是否顯示選中值的完整路徑'
        },
        {
          type: 'input',
          field: 'separator',
          title: '分隔符',
          value: '/',
          info: '選項分隔符'
        },
        {
          type: 'switch',
          field: 'disabled',
          title: '是否禁用',
          value: false
        }
      ])
    }
  }
}
