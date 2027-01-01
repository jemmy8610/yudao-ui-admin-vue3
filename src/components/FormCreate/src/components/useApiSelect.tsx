import request from '@/config/axios'
import { isEmpty } from '@/utils/is'
import { ApiSelectProps } from '@/components/FormCreate/src/type'
import { jsonParse } from '@/utils'
import { getCurrentUserId } from '@/utils/auth'

/**
 * 獲得介面選擇器的選項：請求配置的介面，並解析為 { label, value } 列表
 *
 * 流程列印也使用它，把介面選擇器的值轉換為選項名稱
 *
 * @param props 介面選擇器的配置，例如 url、method、data、parseFunc、labelField、valueField 等
 * @param query 遠端搜尋時輸入的值
 */
export const getApiSelectOptions = async (
  props: Record<string, any>,
  query?: any
): Promise<any[]> => {
  // 介面選擇器
  if (isEmpty(props.url)) {
    return []
  }

  switch (props.method) {
    case 'GET':
      let url: string = props.url
      if (props.remote) {
        if (query != undefined) {
          if (url.includes('?')) {
            url = `${url}&${props.remoteField}=${query}`
          } else {
            url = `${url}?${props.remoteField}=${query}`
          }
        }
      }
      return parseOptions(props, await request.get({ url: url }))
    case 'POST':
      const data: any = jsonParse(props.data)
      if (props.remote) {
        data[props.remoteField] = query
      }
      return parseOptions(props, await request.post({ url: props.url, data: data }))
  }
  return []
}

const parseOptions = (props: Record<string, any>, data: any) => {
  //  情況一：如果有自定義解析函式優先使用自定義解析
  if (!isEmpty(props.parseFunc)) {
    return parseFunc(props)?.(data)
  }
  // 情況二：返回的直接是一個列表
  if (Array.isArray(data)) {
    return parseOptions0(props, data)
  }
  // 情況二：返回的是分頁資料,嘗試讀取 list
  data = data.list
  if (!!data && Array.isArray(data)) {
    return parseOptions0(props, data)
  }
  // 情況三：不是 yudao-vue-pro 標準返回
  console.warn(`介面[${props.url}] 返回結果不是 yudao-vue-pro 標準返回建議採用自定義解析函式處理`)
  return []
}

const parseOptions0 = (props: Record<string, any>, data: any[]) => {
  return data.map((item: any) => {
    const label = parseExpression(item, props.labelField)
    let value = parseExpression(item, props.valueField)

    // 根據 returnType 決定返回值
    // 如果設定了 returnType 為 'name'，則返回 label 作為 value
    if (props.returnType === 'name') {
      value = label
    }

    return {
      label: label,
      value: value
    }
  })
}

const parseFunc = (props: Record<string, any>) => {
  let parse: any = null
  if (!!props.parseFunc) {
    // 解析字串函式
    parse = new Function(`return ${props.parseFunc}`)()
  }
  return parse
}

const parseExpression = (data: any, template: string) => {
  // 檢測是否使用了表示式
  if (template.indexOf('${') === -1) {
    return data[template]
  }
  // 正規表示式匹配範本字串中的 ${...}
  const pattern = /\$\{([^}]*)}/g
  // 使用 replace 函式配合正規表示式和回撥函式來進行替換
  return template.replace(pattern, (_, expr) => {
    // expr 是匹配到的 ${} 內的表示式（這裡是屬性名），從 data 中取得對應的值
    const result = data[expr.trim()] // 去除前後空白，以防使用者輸入帶空格的屬性名
    if (!result) {
      console.warn(
        `介面選擇器選項範本[${template}][${expr.trim()}] 解析值失敗結果為[${result}], 請檢查屬性名稱是否存在於介面返回值中,存在則忽略此條！！！`
      )
    }
    return result
  })
}

export const useApiSelect = (option: ApiSelectProps) => {
  return defineComponent({
    name: option.name,
    props: {
      // 選項標籤
      labelField: {
        type: String,
        default: () => option.labelField ?? 'label'
      },
      // 選項的值
      valueField: {
        type: String,
        default: () => option.valueField ?? 'value'
      },
      // api 介面
      url: {
        type: String,
        default: () => option.url ?? ''
      },
      // 請求型別
      method: {
        type: String,
        default: 'GET'
      },
      // 選項解析函式
      parseFunc: {
        type: String,
        default: ''
      },
      // 請求引數
      data: {
        type: String,
        default: ''
      },
      // 選擇器型別，下拉框 select、多選框 checkbox、單選框 radio
      selectType: {
        type: String,
        default: 'select'
      },
      // 是否多選
      multiple: {
        type: Boolean,
        default: false
      },
      // 是否遠端搜尋
      remote: {
        type: Boolean,
        default: false
      },
      // 遠端搜尋時攜帶的引數
      remoteField: {
        type: String,
        default: 'label'
      },
      // 返回值型別（用於部門選擇器等）：id 返回 ID，name 返回名稱
      returnType: {
        type: String,
        default: 'id'
      },
      // 是否預設選中目前使用者（僅 UserSelect 使用）
      defaultCurrentUser: {
        type: Boolean,
        default: false
      }
    },
    setup(props, { emit }) {
      const attrs = useAttrs()
      const options = ref<any[]>([]) // 下拉資料
      const loading = ref(false) // 是否正在從遠端取得資料
      const queryParam = ref<any>() // 目前輸入的值

      // 檢查是否有有效的預設值
      const hasValidPresetValue = (): boolean => {
        const value = attrs.modelValue
        if (value === undefined || value === null || value === '') {
          return false
        }
        if (Array.isArray(value)) {
          return value.length > 0
        }
        return true
      }

      // 設定預設目前使用者（僅當 defaultCurrentUser 為 true 且無預設值時）
      const setDefaultCurrentUser = () => {
        // 僅當元件名為 UserSelect 且 defaultCurrentUser 為 true 時處理
        if (option.name !== 'UserSelect' || !props.defaultCurrentUser) {
          return
        }
        // 檢查是否已有預設值（預設值優先順序高於預設目前使用者）
        if (hasValidPresetValue()) {
          return
        }

        // 取得目前使用者 ID
        const currentUserId = getCurrentUserId()
        if (currentUserId) {
          // 根據多選/單選模式設定預設值
          const defaultValue = props.multiple ? [currentUserId] : currentUserId
          emit('update:modelValue', defaultValue)
        }
      }

      const getOptions = async () => {
        options.value = []
        options.value = await getApiSelectOptions(props, queryParam.value)
      }

      const remoteMethod = async (query: any) => {
        if (!query) {
          return
        }
        loading.value = true
        try {
          queryParam.value = query
          await getOptions()
        } finally {
          loading.value = false
        }
      }

      onMounted(async () => {
        await getOptions()
        // 設定預設目前使用者（在資料載入完成後）
        setDefaultCurrentUser()
      })

      const buildSelect = () => {
        if (props.multiple) {
          // fix：多寫此步是為了解決 multiple 屬性問題
          return (
            <el-select
              class="w-1/1"
              multiple
              loading={loading.value}
              {...attrs}
              remote={props.remote}
              {...(props.remote && { remoteMethod: remoteMethod })}
            >
              {options.value.map((item, index) => (
                <el-option key={index} label={item.label} value={item.value} />
              ))}
            </el-select>
          )
        }
        return (
          <el-select
            class="w-1/1"
            loading={loading.value}
            {...attrs}
            remote={props.remote}
            {...(props.remote && { remoteMethod: remoteMethod })}
          >
            {options.value.map((item, index) => (
              <el-option key={index} label={item.label} value={item.value} />
            ))}
          </el-select>
        )
      }
      const buildCheckbox = () => {
        if (isEmpty(options.value)) {
          options.value = [
            { label: '選項1', value: '選項1' },
            { label: '選項2', value: '選項2' }
          ]
        }
        return (
          <el-checkbox-group class="w-1/1" {...attrs}>
            {options.value.map((item, index) => (
              <el-checkbox key={index} label={item.label} value={item.value} />
            ))}
          </el-checkbox-group>
        )
      }
      const buildRadio = () => {
        if (isEmpty(options.value)) {
          options.value = [
            { label: '選項1', value: '選項1' },
            { label: '選項2', value: '選項2' }
          ]
        }
        return (
          <el-radio-group class="w-1/1" {...attrs}>
            {options.value.map((item, index) => (
              <el-radio key={index} value={item.value}>
                {item.label}
              </el-radio>
            ))}
          </el-radio-group>
        )
      }
      return () => (
        <>
          {props.selectType === 'select'
            ? buildSelect()
            : props.selectType === 'radio'
              ? buildRadio()
              : props.selectType === 'checkbox'
                ? buildCheckbox()
                : buildSelect()}
        </>
      )
    }
  })
}
