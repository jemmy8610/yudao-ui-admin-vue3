import { generateUUID } from '@/utils'
import { localeProps, makeRequiredRule } from '@/components/FormCreate/src/utils'
import { selectRule } from '@/components/FormCreate/src/config/selectRule'
import { SelectRuleOption } from '@/components/FormCreate/src/type'
import { cloneDeep } from 'lodash-es'

/**
 * 通用選擇器規則 hook
 *
 * @param option 規則配置
 */
export const useSelectRule = (option: SelectRuleOption) => {
  const label = option.label
  const name = option.name
  const rules = cloneDeep(selectRule)
  return {
    icon: option.icon,
    label,
    name,
    event: option.event,
    rule() {
      // 構建基礎規則
      const baseRule: any = {
        type: name,
        field: generateUUID(),
        title: label,
        info: '',
        $required: false
      }
      // 將自定義 props 的預設值新增到 rule 的 props 中
      if (option.props && option.props.length > 0) {
        baseRule.props = {}
        option.props.forEach((prop: any) => {
          if (prop.field && prop.value !== undefined) {
            baseRule.props[prop.field] = prop.value
          }
        })
      }
      return baseRule
    },
    props(_, { t }) {
      if (!option.props) {
        option.props = []
      }
      return localeProps(t, name + '.props', [makeRequiredRule(), ...option.props, ...rules])
    }
  }
}
