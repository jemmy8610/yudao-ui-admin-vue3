import { floatToFixed2 } from '@/utils'

// 格式化金額【分轉元】
// @ts-ignore
export const fenToYuanFormat = (_, __, cellValue: any, ___) => {
  return `￥${floatToFixed2(cellValue)}`
}
