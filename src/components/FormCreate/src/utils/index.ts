export function makeRequiredRule() {
  return {
    type: 'Required',
    field: 'formCreate$required',
    title: '是否必填'
  }
}

export const localeProps = (t, prefix, rules) => {
  return rules.map((rule) => {
    if (rule.field === 'formCreate$required') {
      rule.title = t('props.required') || rule.title
    } else if (rule.field && rule.field !== '_optionType') {
      rule.title = t('components.' + prefix + '.' + rule.field) || rule.title
    }
    return rule
  })
}

/**
 * 解析表單元件的  field, title 等欄位（遞迴，如果元件包含子元件）
 *
 * @param rule  元件的生成規則 https://www.form-create.com/v3/guide/rule
 * @param fields 解析後表單元件欄位
 * @param parentTitle  如果是子表單，子表單的標題，預設為空
 */
export const parseFormFields = (
  rule: Record<string, any>,
  fields: Array<Record<string, any>> = [],
  parentTitle: string = ''
) => {
  const { type, field, $required, title: tempTitle, children } = rule
  if (field && tempTitle) {
    let title = tempTitle
    if (parentTitle) {
      title = `${parentTitle}.${tempTitle}`
    }
    let required = false
    if ($required) {
      required = true
    }
    const item: Record<string, any> = {
      field,
      title,
      type,
      required
    }
    // DONE 子表單 需要處理子表單欄位
    // 子表單（表格表單、子表單）：解析其子欄位，用於配置子欄位許可權
    if (isSubForm(rule)) {
      item.children = parseSubFormFields(rule)
    }
    fields.push(item)
  }
  if (children && Array.isArray(children)) {
    children.forEach((rule) => {
      parseFormFields(rule, fields)
    })
  }
}

/** 表格表單（tableForm）的型別 */
export const TABLE_FORM_TYPE = 'tableForm'
/** 子表單（group）的型別 */
export const GROUP_FORM_TYPE = 'group'

/** 是否為子表單：表格表單、子表單，值都是物件陣列 */
export const isSubForm = (rule?: Record<string, any>) => {
  return rule?.type === TABLE_FORM_TYPE || rule?.type === GROUP_FORM_TYPE
}

/**
 * 解析子表單的子欄位：表格表單在 props.columns[].rule，子表單在 props.rule
 *
 * @param rule 子表單的生成規則
 * @return 子欄位；表格表單的 title 優先使用列名
 */
export const parseSubFormFields = (rule: Record<string, any>) => {
  const fields: Array<{ field: string; title: string; rule: Record<string, any> }> = []
  if (rule.type === TABLE_FORM_TYPE) {
    rule.props?.columns?.forEach((column: Record<string, any>) => {
      collectFieldRules(column.rule).forEach((item) => {
        fields.push({
          field: item.field,
          title: column.label || item.title || item.field,
          rule: item
        })
      })
    })
  } else if (rule.type === GROUP_FORM_TYPE) {
    collectFieldRules(rule.props?.rule).forEach((item) => {
      fields.push({ field: item.field, title: item.title || item.field, rule: item })
    })
  }
  return fields
}

/** 收集元件規則中的欄位：遞迴佈局元件，不進入欄位元件內部 */
export const collectFieldRules = (
  rules?: Array<Record<string, any>>,
  fieldRules: Array<Record<string, any>> = []
) => {
  rules?.forEach((rule) => {
    if (!rule || typeof rule !== 'object') {
      return
    }
    if (rule.field) {
      fieldRules.push(rule)
    } else {
      collectFieldRules(rule.children, fieldRules)
    }
  })
  return fieldRules
}
