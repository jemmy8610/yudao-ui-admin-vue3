<!--
 * @Descripttion: 大屏設計器-右區動態表單
 * @Author: Devli
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   qianlishi
 * @Last Modified time: 2022-3-14 14:04:24
 !-->
<script lang="ts" setup>
//  下面 <style> 其餘規則保留：不帶 scoped、掛在 .aj-dashboard-designer 下，覆蓋的是整個設計器右側面板裡 Element Plus 表單項、標籤、單選、摺疊面板的深色樣式，
//  其他配置子元件也依賴它們，改成 UnoCSS 只能逐個元素加類且夠不到元件內部節點。
//  U2 補（其他配置控制元件）：ComponentLinkage、CustomColorComponents、MultiIframeManager、ImageSelect 的靜態佈局改成 UnoCSS 類；
//  彈窗、表格的 Element Plus 內部覆蓋仍在各自 <style>，其餘控制元件（CustomUpload、DynamicAddTable、DynamicAddRadar 等）本身沒有樣式塊
import { cloneDeep } from '@/utils'

import ColorPicker from './color-picker.vue'
import JsonCodeEditor from './json-code-editor.vue'
import dynamicComponents from './dynamic-components.vue'
import customColorComponents from './custom-color-components.vue'
import customNameComponents from './custom-name-components.vue'
import DynamicAddTable from './dynamic-add-table.vue'
import customUpload from './custom-upload.vue'
import DynamicAddRadar from './dynamic-add-radar.vue'
import componentLinkage from './component-linkage.vue'
import imageSelect from './image-select.vue'
import multiIframeManager from './multi-iframe-manager.vue'

defineOptions({ name: 'DynamicForm' })

const props = defineProps({
  options: Array as PropType<any[]>,
  // 沒有呼叫方傳入，保留原來的屬性：傳入時整體替換表單值
  value: {
    type: [Object],
    default: () => {}
  },
  layerWidget: {
    type: Array as PropType<any[]>,
    default: () => []
  },
  widgetParamsConfig: {
    type: Array as PropType<any[]>,
    default: () => []
  },
  widgetIndex: {
    type: Number,
    default: -1
  }
})
const emit = defineEmits<{
  onChanged: [formData: Record<string, any>]
}>()
const message = useMessage()

const formData = ref<Record<string, any>>({})
const inputShow = ref<Record<string, boolean>>({}) // 控制表單是否顯示
const dialogVisibleStaticData = ref(false)
const staticDataError = ref('') // 靜態資料的 JSON 校驗錯誤
const methodsVisible = ref(false)

/** 無論哪個輸入框改變 都需要觸發事件 將值回傳 */
function changed(val, key) {
  if (val && val.extend) {
    formData.value[key] = val.value
  } else {
    formData.value[key] = val
  }

  emit('onChanged', formData.value)
  // key為當前使用者操作的表單元件
  for (let i = 0; i < props.options!.length; i++) {
    const item = props.options![i]
    if (item.relactiveDom == key) {
      inputShow.value[item.name] = val == item.relactiveDomValue
      inputShow.value = Object.assign({}, inputShow.value)
    }
  }
}

// 按輸入用途去掉首尾空格的文字項：地址、數值範圍、行數，以及要和選項編碼、資料比較的預設值、條件值。
// 其餘文字（標題、文字內容、提示語、座標名、簡介等展示文字）保留使用者輸入的空格
const TRIMMED_TEXT_NAMES = new Set([
  'linkAdress',
  'videoAdress',
  'textRowsNum',
  'defaultValue',
  'conditionValue'
])

/**
 * 文字輸入提交（change：失焦、回車）時的值。不在輸入過程中 trim（v-model.trim 每次輸入都去掉首尾空格，
 * 末尾敲的空格會被立即吞掉、只能在中間插入）；需要去空格的項在提交時去一次
 */
function normalizeText(val, name: string) {
  return typeof val === 'string' && (TRIMMED_TEXT_NAMES.has(name) || /^(min|max)[XY]/.test(name))
    ? val.trim()
    : val
}

/**
 * 配置預設值裡的數字有不少寫成字串（如 '1920'），Element Plus 的數字輸入框只接受數字：
 * 顯示時轉成數字，儲存的值在使用者改動之前保持原樣
 */
function toInputNumber(val) {
  if (val === '' || val === null || val === undefined) {
    return undefined
  }
  const num = Number(val)
  return Number.isNaN(num) ? undefined : num
}

/** 當前配置項裡的圖片位（image-select）名稱，按配置順序；多於一個（如輪播圖的圖片1 ~ 圖片6）時圖片庫可多選 */
const imageSlotNames = computed(() =>
  (props.options || [])
    .filter((item) => isShowForm(item, '[object Object]') && item.type == 'image-select')
    .map((item) => item.name)
)

/** 圖片庫多選：從當前圖片位起按選中順序依次填入後面的圖片位，超出圖片位個數的不填並提示，填完一次性回傳 */
function fillImageSlots(name: string, urls: string[]) {
  const slots = imageSlotNames.value.slice(imageSlotNames.value.indexOf(name))
  urls.slice(0, slots.length).forEach((url, i) => {
    formData.value[slots[i]] = url
  })
  if (urls.length > slots.length) {
    message.warning(
      `從當前圖片位起只有 ${slots.length} 個圖片位，其餘 ${urls.length - slots.length} 張未填入`
    )
  }
  emit('onChanged', formData.value)
}

/** 提交配置並關閉彈窗 */
function saveData() {
  emit('onChanged', formData.value)
  dialogVisibleStaticData.value = false
  methodsVisible.value = false
}

/** 靜態資料 */
function addStaticData() {
  dialogVisibleStaticData.value = true
}

/** 靜態資料確定：JSON 不合法時提示實際錯誤，不關閉彈窗 */
function saveStaticData() {
  if (staticDataError.value) {
    message.error(`JSON 格式錯誤：${staticDataError.value}`)
    return
  }
  saveData()
}

/** 關閉彈窗 */
function handleClose() {
  dialogVisibleStaticData.value = false
  methodsVisible.value = false
}

/** 元件屬性 資料是否展示動態還是靜態資料 */
function isShowData() {
  let currentData: any = {}
  const data: any[] = []
  for (let i = 0; i < props.options!.length; i++) {
    // 新增預設的inputShow值
    inputShow.value[props.options![i].name] = true
    if (props.options![i].selectValue) {
      currentData = props.options![i]
    } else {
      data.push(props.options![i])
    }
  }
  data.forEach((el) => {
    if (el.relactiveDomValue != currentData.value) {
      inputShow.value[el.name] = false
    }
  })
}

/**
 * 元件拖入、切換時 賦值
 * 每次只按當前配置項重建表單值，不沿用上一個元件的 formData：否則儲存時會把上個元件的欄位（如文字的 fontSize）混進當前元件。
 * 摺疊分組裡的值同樣複製：顏色、名稱等陣列在表單裡原地修改時，不改到配置項、不與其他元件共用
 */
function setDefaultValue() {
  const data: Record<string, any> = {}
  if (props.options && props.options.length > 0) {
    for (let i = 0; i < props.options.length; i++) {
      const obj = props.options[i]
      if (Object.prototype.toString.call(obj) == '[object Object]') {
        data[props.options[i].name] = cloneDeep(props.options[i].value)
      } else if (Object.prototype.toString.call(obj) == '[object Array]') {
        for (let j = 0; j < obj.length; j++) {
          const list = obj[j].list
          list.forEach((el) => {
            data[el.name] = cloneDeep(el.value)
          })
        }
      }
    }
  }
  formData.value = data
}

/** 是否顯示 那種格式 */
function isShowForm(val, type) {
  return Object.prototype.toString.call(val) == type
}

watch(
  () => props.value,
  (newValue) => {
    formData.value = newValue || {}
  }
)
watch(
  () => props.options,
  () => {
    setDefaultValue()
    isShowData()
  }
)

isShowData()
setDefaultValue()
</script>

<template>
  <div class="collapse-input-style">
    <ElForm label-width="100px" label-position="left" @submit.prevent>
      <template v-for="(item, index) in options" :key="index">
        <div v-if="isShowForm(item, '[object Object]')">
          <ElFormItem
            v-if="
              inputShow[item.name] &&
              item.type != 'dycustComponents' &&
              item.type != 'dynamic-add-table'
            "
            :label="item.label"
            :prop="item.name"
            :required="item.required"
          >
            <ElInputNumber
              v-if="item.type == 'el-input-number'"
              size="small"
              class="!w-full"
              :model-value="toInputNumber(formData[item.name])"
              @update:model-value="formData[item.name] = $event"
              :disabled="item.disabled"
              :min="item.options?.min"
              :max="item.options?.max"
              :precision="item.options?.precision"
              controls-position="right"
              @change="changed($event, item.name)"
            />

            <ElInput
              v-if="item.type == 'el-input-text'"
              v-model="formData[item.name]"
              :disabled="item.disabled"
              type="text"
              size="small"
              placeholder="請輸入內容"
              clearable
              @change="changed(normalizeText($event, item.name), item.name)"
            />

            <ElInput
              v-if="item.type == 'el-input-textarea'"
              v-model="formData[item.name]"
              type="textarea"
              size="small"
              :rows="2"
              :disabled="item.disabled"
              placeholder="請輸入內容"
              @change="changed(normalizeText($event, item.name), item.name)"
            />

            <ElSwitch
              v-if="item.type == 'el-switch'"
              v-model="formData[item.name]"
              placeholder="請輸入內容"
              :disabled="item.disabled"
              @change="changed($event, item.name)"
            />
            <ColorPicker
              v-if="item.type == 'vue-color'"
              v-model:value="formData[item.name]"
              @change="(val) => changed(val, item.name)"
            />
            <customUpload
              v-if="item.type == 'custom-upload'"
              v-model:value="formData[item.name]"
              @change="changed($event, item.name)"
            />

            <imageSelect
              v-if="item.type == 'image-select'"
              v-model:value="formData[item.name]"
              :multiple="imageSlotNames.length > 1"
              @change="changed($event, item.name)"
              @select-multiple="(urls) => fillImageSlots(item.name, urls)"
            />
            <ElRadioGroup
              v-if="item.type == 'el-radio-group'"
              v-model="formData[item.name]"
              @change="(val) => changed(val, item.name)"
            >
              <ElRadio
                v-for="itemChild in item.selectOptions"
                :key="itemChild.code"
                :value="itemChild.code"
              >
                {{ itemChild.name }}
              </ElRadio>
            </ElRadioGroup>

            <ElSelect
              v-if="item.type == 'el-select'"
              size="small"
              :disabled="item.disabled"
              v-model="formData[item.name]"
              :multiple="item.multiple"
              clearable
              placeholder="請選擇"
              @change="(val) => changed(val, item.name)"
            >
              <ElOption
                v-for="itemChild in item.selectOptions"
                :key="itemChild.code"
                :label="itemChild.name"
                :value="itemChild.code"
              />
            </ElSelect>

            <ElSlider
              v-if="item.type == 'el-slider'"
              v-model="formData[item.name]"
              @change="(val) => changed(val, item.name)"
              :step="item.options == null ? 1 : item.options.step"
              :min="item.options == null ? 1 : item.options.min"
              :max="item.options == null ? 100 : item.options.max"
              :show-stops="item.options == null ? false : item.options.showStops"
            />

            <ElButton
              v-if="item.type == 'el-button'"
              type="primary"
              size="small"
              plain
              @click="addStaticData"
            >
              編輯
            </ElButton>

            <ElButton
              v-if="item.type == 'methods'"
              type="primary"
              size="small"
              @click="methodsVisible = true"
            >
              新增事件
            </ElButton>

            <!-- 彈窗 -->
            <ElDialog
              v-if="item.type == 'el-button'"
              title="程式碼編輯"
              v-model="dialogVisibleStaticData"
              width="50%"
              :before-close="handleClose"
            >
              <JsonCodeEditor
                v-model="formData[item.name]"
                mode="code"
                height="400px"
                @validate="staticDataError = $event.valid ? '' : $event.message!"
              />
              <template #footer>
                <span class="dialog-footer">
                  <ElButton @click="dialogVisibleStaticData = false">取 消</ElButton>
                  <ElButton type="primary" @click="saveStaticData">確 定</ElButton>
                </span>
              </template>
            </ElDialog>

            <ElDialog
              v-if="item.type == 'methods'"
              title="程式碼編輯"
              v-model="methodsVisible"
              width="50%"
              :before-close="handleClose"
            >
              <ElInput
                v-model="formData[item.name]"
                type="textarea"
                :rows="20"
                spellcheck="false"
              />
              <template #footer>
                <span class="dialog-footer">
                  <ElButton @click="methodsVisible = false">取 消</ElButton>
                  <ElButton type="primary" @click="saveData">確 定</ElButton>
                </span>
              </template>
            </ElDialog>
          </ElFormItem>
          <dynamicComponents
            v-if="item.type == 'dycustComponents' && inputShow[item.name]"
            v-model:form-data="formData[item.name]"
            :chart-type="item.chartType"
            :dict-key="item.dictKey"
            @change="changed($event, item.name)"
          />
          <dynamic-add-table
            v-if="item.type == 'dynamic-add-table' && inputShow[item.name]"
            v-model:form-data="formData[item.name]"
            :chart-type="item.chartType"
            @change="changed($event, item.name)"
          />
          <dynamic-add-radar
            v-if="item.type == 'dynamic-add-radar' && inputShow[item.name]"
            v-model:form-data="formData[item.name]"
            :chart-type="item.chartType"
            @change="changed($event, item.name)"
          />
          <multiIframeManager
            v-if="item.type == 'multiIframeManager'"
            v-model:form-data="formData[item.name]"
            @change="(val) => changed(val, item.name)"
          />
        </div>
        <div v-else-if="isShowForm(item, '[object Array]')">
          <ElCollapse accordion>
            <ElCollapseItem
              v-for="(itemChild, indexChild) in item"
              :key="indexChild"
              :title="itemChild.name"
              :name="indexChild"
            >
              <template v-for="(itemChildList, idx) in itemChild.list" :key="idx">
                <ElFormItem
                  :label="itemChildList.label"
                  :prop="itemChildList.name"
                  :required="itemChildList.required"
                >
                  <ElInputNumber
                    v-if="itemChildList.type == 'el-input-number'"
                    size="small"
                    class="!w-full"
                    :model-value="toInputNumber(formData[itemChildList.name])"
                    @update:model-value="formData[itemChildList.name] = $event"
                    :disabled="item.disabled"
                    :min="itemChildList.options?.min"
                    :max="itemChildList.options?.max"
                    :precision="itemChildList.options?.precision"
                    controls-position="right"
                    :placeholder="itemChildList.placeholder"
                    @change="changed($event, itemChildList.name)"
                  />

                  <ElInput
                    v-if="itemChildList.type == 'el-input-text'"
                    v-model="formData[itemChildList.name]"
                    :disabled="item.disabled"
                    type="text"
                    size="small"
                    placeholder="請輸入內容"
                    clearable
                    @change="changed(normalizeText($event, itemChildList.name), itemChildList.name)"
                  />

                  <ElInput
                    v-if="itemChildList.type == 'el-input-textarea'"
                    v-model="formData[itemChildList.name]"
                    :disabled="item.disabled"
                    size="small"
                    type="textarea"
                    :rows="2"
                    placeholder="請輸入內容"
                    @change="changed(normalizeText($event, itemChildList.name), itemChildList.name)"
                  />

                  <ElSwitch
                    v-if="itemChildList.type == 'el-switch'"
                    v-model="formData[itemChildList.name]"
                    :disabled="item.disabled"
                    placeholder="請輸入內容"
                    @change="changed($event, itemChildList.name)"
                  />

                  <ColorPicker
                    v-if="itemChildList.type == 'vue-color'"
                    v-model:value="formData[itemChildList.name]"
                    @change="(val) => changed(val, itemChildList.name)"
                  />

                  <ElRadioGroup
                    v-if="itemChildList.type == 'el-radio-group'"
                    v-model="formData[itemChildList.name]"
                    @change="(val) => changed(val, itemChildList.name)"
                  >
                    <ElRadio
                      v-for="it in itemChildList.selectOptions"
                      :key="it.code"
                      :value="it.code"
                    >
                      {{ it.name }}
                    </ElRadio>
                  </ElRadioGroup>

                  <ElSelect
                    v-if="itemChildList.type == 'el-select'"
                    size="small"
                    v-model="formData[itemChildList.name]"
                    clearable
                    placeholder="請選擇"
                    @change="(val) => changed(val, itemChildList.name)"
                  >
                    <ElOption
                      v-for="it in itemChildList.selectOptions"
                      :key="it.code"
                      :label="it.name"
                      :value="it.code"
                    />
                  </ElSelect>

                  <ElSlider
                    v-if="itemChildList.type == 'el-slider'"
                    v-model="formData[itemChildList.name]"
                    @change="(val) => changed(val, itemChildList.name)"
                  />
                </ElFormItem>
                <customColorComponents
                  v-if="itemChildList.type == 'customColor'"
                  v-model:form-data="formData[itemChildList.name]"
                  @change="changed($event, itemChildList.name)"
                />
                <customNameComponents
                  v-if="itemChildList.type == 'customName'"
                  v-model:form-data="formData[itemChildList.name]"
                  @change="changed($event, itemChildList.name)"
                />
                <componentLinkage
                  v-if="itemChildList.type == 'componentLinkage'"
                  v-model:form-data="formData[itemChildList.name]"
                  :layer-widget="layerWidget"
                  :widget-params-config="widgetParamsConfig"
                  :widget-index="widgetIndex"
                  @change="changed($event, itemChildList.name)"
                />
              </template>
            </ElCollapseItem>
          </ElCollapse>
        </div>
      </template>
    </ElForm>
  </div>
</template>

<style lang="scss">
.aj-dashboard-designer {
  .el-form-item {
    margin-bottom: 5px;
  }

  .el-form-item__label {
    font-size: 12px;
    color: #fff;
  }

  /* Element Plus 單選預設高 32px，原版約 18px，右側配置面板裡的單選行距按原版收緊 */
  .el-form-item__content .el-radio {
    height: 18px;
  }

  .el-collapse {
    border-top: none;
    border-bottom: none;
  }

  .el-collapse-item__header {
    height: 40px;
    font-size: 12px;
    font-weight: 300;
    line-height: 40px;
    color: #bcc9d4;
    background: transparent;
    border-color: #282e3a;
  }

  .el-collapse-item__wrap {
    background: transparent;
    border: none;
  }

  .el-collapse-item__content {
    padding-bottom: 0;
    background: transparent;
  }
}
</style>
