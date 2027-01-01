const selectRule = [
  {
    type: 'select',
    field: 'selectType',
    title: '選擇器型別',
    value: 'select',
    options: [
      { label: '下拉框', value: 'select' },
      { label: '單選框', value: 'radio' },
      { label: '多選框', value: 'checkbox' }
    ],
    // 參考 https://www.form-create.com/v3/guide/control 元件聯動，單選框和多選框不需要多選屬性
    control: [
      {
        value: 'select',
        condition: '==',
        method: 'hidden',
        rule: [
          'multiple',
          'clearable',
          'collapseTags',
          'multipleLimit',
          'allowCreate',
          'filterable',
          'noMatchText',
          'remote',
          'remoteMethod',
          'reserveKeyword',
          'defaultFirstOption',
          'automaticDropdown'
        ]
      }
    ]
  },
  {
    type: 'switch',
    field: 'filterable',
    title: '是否可搜尋'
  },
  { type: 'switch', field: 'multiple', title: '是否多選' },
  {
    type: 'switch',
    field: 'disabled',
    title: '是否禁用'
  },
  { type: 'switch', field: 'clearable', title: '是否可以清空選項' },
  {
    type: 'switch',
    field: 'collapseTags',
    title: '多選時是否將選中值按文字的形式展示'
  },
  {
    type: 'inputNumber',
    field: 'multipleLimit',
    title: '多選時使用者最多可以選擇的專案數，為 0 則不限制',
    props: { min: 0 }
  },
  {
    type: 'input',
    field: 'autocomplete',
    title: 'autocomplete 屬性'
  },
  { type: 'input', field: 'placeholder', title: '佔位符' },
  { type: 'switch', field: 'allowCreate', title: '是否允許使用者建立新條目' },
  {
    type: 'input',
    field: 'noMatchText',
    title: '搜尋條件無匹配時顯示的文字'
  },
  { type: 'input', field: 'noDataText', title: '選項為空時顯示的文字' },
  {
    type: 'switch',
    field: 'reserveKeyword',
    title: '多選且可搜尋時，是否在選中一個選項後保留目前的搜尋關鍵詞'
  },
  {
    type: 'switch',
    field: 'defaultFirstOption',
    title: '在輸入框按下回車，選擇第一個匹配項'
  },
  {
    type: 'switch',
    field: 'popperAppendToBody',
    title: '是否將彈出框插入至 body 元素',
    value: true
  },
  {
    type: 'switch',
    field: 'automaticDropdown',
    title: '對於不可搜尋的 Select，是否在輸入框獲得焦點後自動彈出選項選單'
  }
]

const apiSelectRule = [
  {
    type: 'input',
    field: 'url',
    title: 'url 地址',
    props: {
      placeholder: '/system/user/simple-list'
    }
  },
  {
    type: 'select',
    field: 'method',
    title: '請求型別',
    value: 'GET',
    options: [
      { label: 'GET', value: 'GET' },
      { label: 'POST', value: 'POST' }
    ],
    control: [
      {
        value: 'GET',
        condition: '!=',
        method: 'hidden',
        rule: [
          {
            type: 'input',
            field: 'data',
            title: '請求引數 JSON 格式',
            props: {
              autosize: true,
              type: 'textarea',
              placeholder: '{"type": 1}'
            }
          }
        ]
      }
    ]
  },
  {
    type: 'input',
    field: 'labelField',
    title: 'label 屬性',
    info: '可以使用 el 表示式：${屬性}，來實現複雜資料組合。如：${nickname}-${id}',
    props: {
      placeholder: 'nickname'
    }
  },
  {
    type: 'input',
    field: 'valueField',
    title: 'value 屬性',
    info: '可以使用 el 表示式：${屬性}，來實現複雜資料組合。如：${nickname}-${id}',
    props: {
      placeholder: 'id'
    }
  },
  {
    type: 'input',
    field: 'parseFunc',
    title: '選項解析函式',
    info: `data 為介面返回值,需要寫一個匿名函式解析返回值為選擇器 options 列表
    (data: any)=>{ label: string; value: any }[]`,
    props: {
      autosize: true,
      rows: { minRows: 2, maxRows: 6 },
      type: 'textarea',
      placeholder: `
        function (data) {
            console.log(data)
            return data.list.map(item=> ({label: item.nickname,value: item.id}))
        }`
    }
  },
  {
    type: 'switch',
    field: 'remote',
    info: '是否可搜尋',
    title: '其中的選項是否從伺服器遠端載入'
  },
  {
    type: 'input',
    field: 'remoteField',
    title: '請求引數',
    info: '遠端請求時請求攜帶的引數名稱，如：name'
  }
]

export { selectRule, apiSelectRule }
