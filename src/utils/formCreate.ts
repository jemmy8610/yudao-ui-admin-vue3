/**
 * 針對 https://github.com/xaboy/form-create-designer 封裝的工具類
 */
import { isRef } from 'vue'
import formCreate from '@form-create/element-ui'

/** 編碼表單 Conf */
export const encodeConf = (designerRef: object) => {
  // @ts-ignore
  // 關聯案例：https://gitee.com/yudaocode/yudao-ui-admin-vue3/pulls/834/
  return formCreate.toJson(designerRef.value.getOption())
}

/** 解碼錶單 Conf */
export const decodeConf = (conf: string) => {
  return formCreate.parseJson(conf)
}

/** 編碼表單 Fields */
export const encodeFields = (designerRef: object) => {
  // @ts-ignore
  const rule = designerRef.value.getRule()
  const fields: string[] = []
  rule.forEach((item: any) => {
    fields.push(formCreate.toJson(item))
  })
  return fields
}

/** 解碼錶單 Fields */
export const decodeFields = (fields: string[]) => {
  const rule: object[] = []
  fields.forEach((item) => {
    rule.push(formCreate.parseJson(item))
  })
  return rule
}

/** 設定表單的 Conf 和 Fields，適用 FcDesigner 場景 */
export const setConfAndFields = (designerRef: object, conf: string, fields: string[]) => {
  // @ts-ignore
  designerRef.value.setOption(decodeConf(conf))
  // @ts-ignore
  designerRef.value.setRule(decodeFields(fields))
}

/** 設定表單的 Conf 和 Fields，適用 form-create 場景 */
export const setConfAndFields2 = (
  detailPreview: object,
  conf: string,
  fields: string[],
  value?: object
) => {
  if (isRef(detailPreview)) {
    // @ts-ignore
    detailPreview = detailPreview.value
  }

  // @ts-ignore
  detailPreview.option = decodeConf(conf)
  // @ts-ignore
  detailPreview.rule = decodeFields(fields)

  if (value) {
    // @ts-ignore
    detailPreview.value = value
  }
}
