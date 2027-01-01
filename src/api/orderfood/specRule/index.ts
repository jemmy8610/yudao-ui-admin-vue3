import request from '@/config/axios'

export interface SpecItemVO {
  value: string
  detail: string[]
}

export interface SpecRuleVO {
  id?: number
  ruleName: string
  ruleValue: SpecItemVO[]
  createTime?: Date | string | number
}

export interface SpecRulePageReqVO extends PageParam {
  ruleName?: string
}

// 查詢商品規格範本分頁列表
export const getSpecRulePage = async (
  params: SpecRulePageReqVO
): Promise<PageResult<SpecRuleVO[]>> => {
  return await request.get({ url: '/orderfood/spec-rule/page', params })
}

// 取得所有商品規格範本精簡列表
export const getSimpleSpecRuleList = async (): Promise<SpecRuleVO[]> => {
  return await request.get({ url: '/orderfood/spec-rule/list-all-simple' })
}

// 查詢商品規格範本詳情
export const getSpecRule = async (id: number): Promise<SpecRuleVO> => {
  return await request.get({ url: '/orderfood/spec-rule/get?id=' + id })
}

// 新增商品規格範本
export const createSpecRule = async (data: SpecRuleVO): Promise<number> => {
  return await request.post({ url: '/orderfood/spec-rule/create', data })
}

// 修改商品規格範本
export const updateSpecRule = async (data: SpecRuleVO): Promise<boolean> => {
  return await request.put({ url: '/orderfood/spec-rule/update', data })
}

// 刪除商品規格範本
export const deleteSpecRule = async (id: number): Promise<boolean> => {
  return await request.delete({ url: '/orderfood/spec-rule/delete?id=' + id })
}
