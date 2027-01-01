<script lang="tsx">
import { computed, defineComponent, PropType } from 'vue'
import { isHexColor } from '@/utils/color'
import { ElTag } from 'element-plus'
import { DictDataType, getDictOptions } from '@/utils/dict'
import { isArray, isBoolean, isNumber, isString } from '@/utils/is'

export default defineComponent({
  name: 'DictTag',
  props: {
    type: {
      type: String as PropType<string>,
      required: true
    },
    value: {
      type: [String, Number, Boolean, Array],
      required: true
    },
    // 字串分隔符 只有當 props.value 傳入值為字串時有效
    separator: {
      type: String as PropType<string>,
      default: ','
    },
    // 每個 tag 之間的間隔，預設為 5px，參考的 el-row 的 gutter
    gutter: {
      type: String as PropType<string>,
      default: '5px'
    }
  },
  setup(props) {
    const valueArr: any = computed(() => {
      // 1. 是 Number 型別和 Boolean 型別的情況
      if (isNumber(props.value) || isBoolean(props.value)) {
        return [String(props.value)]
      }
      // 2. 是字串（進一步判斷是否有包含分隔符號 -> props.sepSymbol ）
      else if (isString(props.value)) {
        return props.value.split(props.separator)
      }
      // 3. 陣列
      else if (isArray(props.value)) {
        return props.value.map(String)
      }
      return []
    })
    const renderDictTag = () => {
      if (!props.type) {
        return null
      }
      // 解決自定義字典標籤值為零時標籤不渲染的問題
      if (props.value === undefined || props.value === null || props.value === '') {
        return null
      }
      const dictOptions = getDictOptions(props.type)

      return (
        <div
          class="dict-tag"
          style={{
            display: 'inline-flex',
            gap: props.gutter,
            justifyContent: 'center',
            alignItems: 'center'
          }}
        >
          {dictOptions.map((dict: DictDataType) => {
            if (valueArr.value.includes(dict.value)) {
              // primary / default 按預設樣式渲染；只在本地計算，不改寫 getDictOptions 返回的字典快取
              const tagType =
                dict.colorType + '' === 'primary' || dict.colorType + '' === 'default'
                  ? undefined
                  : dict.colorType || undefined
              return (
                // 新增標籤的文字顏色為白色，解決自定義背景顏色時標籤文字看不清的問題
                <ElTag
                  style={dict?.cssClass ? 'color: #fff' : ''}
                  type={tagType}
                  color={dict?.cssClass && isHexColor(dict?.cssClass) ? dict?.cssClass : ''}
                  disableTransitions={true}
                >
                  {dict?.label}
                </ElTag>
              )
            }
          })}
        </div>
      )
    }
    return () => renderDictTag()
  }
})
</script>
