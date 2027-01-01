import { defineStore } from 'pinia'
import { store } from '../index'
// @ts-ignore
import { DictDataVO } from '@/api/system/dict/types'
import { CACHE_KEY, useCache } from '@/hooks/web/useCache'
const { wsCache } = useCache('sessionStorage')
import { getSimpleDictDataList } from '@/api/system/dict/dict.data'

// 字典載入序號：初次載入與強制重新整理共用，只採用最後一次請求的結果，避免較早的響應覆蓋較新的資料
let dictLoadSeq = 0

/** 將字典資料列表按 dictType 分組 */
const buildDictMap = (dictDataList: DictDataVO[]) => {
  const dictDataMap = new Map<string, any>()
  for (const dictData of dictDataList) {
    // 獲得 dictType 層級
    const enumValueObj = dictDataMap[dictData.dictType]
    if (!enumValueObj) {
      dictDataMap[dictData.dictType] = []
    }
    // 處理 dictValue 層級
    dictDataMap[dictData.dictType].push({
      value: dictData.value,
      label: dictData.label,
      colorType: dictData.colorType,
      cssClass: dictData.cssClass
    })
  }
  return dictDataMap
}

export interface DictValueType {
  value: any
  label: string
  clorType?: string
  cssClass?: string
}
export interface DictTypeType {
  dictType: string
  dictValue: DictValueType[]
}
export interface DictState {
  dictMap: Map<string, any>
  isSetDict: boolean
}

export const useDictStore = defineStore('dict', {
  state: (): DictState => ({
    dictMap: new Map<string, any>(),
    isSetDict: false
  }),
  getters: {
    getDictMap(): Recordable {
      const dictMap = wsCache.get(CACHE_KEY.DICT_CACHE)
      if (dictMap) {
        this.dictMap = dictMap
      }
      return this.dictMap
    },
    getIsSetDict(): boolean {
      return this.isSetDict
    }
  },
  actions: {
    async setDictMap() {
      const dictMap = wsCache.get(CACHE_KEY.DICT_CACHE)
      if (dictMap) {
        this.dictMap = dictMap
        this.isSetDict = true
      } else {
        await this.loadDictMap(false)
      }
    },
    getDictByType(type: string) {
      if (!this.isSetDict) {
        this.setDictMap()
      }
      return this.dictMap[type]
    },
    async resetDict() {
      wsCache.delete(CACHE_KEY.DICT_CACHE)
      // 強制重新整理時，返回空列表同樣覆蓋，清除舊的字典資料
      await this.loadDictMap(true)
    },
    /** 請求字典資料並寫入；請求失敗或已有更新的請求時不寫入，保留原有資料 */
    async loadDictMap(allowEmpty: boolean) {
      const seq = ++dictLoadSeq
      const res: DictDataVO[] | undefined = await getSimpleDictDataList()
      if (seq !== dictLoadSeq) {
        return
      }
      if (!allowEmpty && (!res || res.length === 0)) {
        return
      }
      // 設定資料
      const dictDataMap = buildDictMap(res || [])
      this.dictMap = dictDataMap
      this.isSetDict = true
      wsCache.set(CACHE_KEY.DICT_CACHE, dictDataMap, { exp: 60 }) // 60 秒 過期
    }
  }
})

export const useDictStoreWithOut = () => {
  return useDictStore(store)
}
