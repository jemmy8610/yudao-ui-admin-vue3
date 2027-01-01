<script lang="ts" setup>
//  按鈕名、刪除、引數配置的靜態佈局寫在模板的 UnoCSS 類上（編輯沿用 designer.scss 共用的 .editor）；
//  下面 <style> 只留彈窗的 Element Plus 內部節點覆蓋（藍色標題欄、內邊距、標籤顏色）
import { getOneConfigByCode } from '../../../components/core/linkage/linkage-logic'

defineOptions({ name: 'ComponentLinkage' })

const props = withDefaults(
  defineProps<{
    formData?: any[]
    layerWidget?: any[] // 當前設計器中所有元件的名稱
    widgetParamsConfig?: any[] // 當前設計器中所有元件的的資料集配置
    widgetIndex?: number // 當前操作的元件下標
  }>(),
  {
    formData: () => [],
    layerWidget: () => [],
    widgetParamsConfig: () => [],
    widgetIndex: -1
  }
)
const emit = defineEmits<{
  'update:formData': [value?: any[]]
  change: [value?: any[]]
}>()
const message = useMessage()

const isAddFlag = ref(true) // true 新增， false 編輯
const indexEditor = ref(-1) // 編輯第幾個資料
const linkageForm = ref<{ widgetValue: string; paramsConfig: any[] }>({
  widgetValue: '', // 選中的元件的名字
  paramsConfig: []
})
const dialogVisible = ref(false)

const targetIndex = computed(() => {
  if (!linkageForm.value.widgetValue) {
    return -1
  }
  return +linkageForm.value.widgetValue.split('-$-')[2]
}) // 當前選擇聯動的目標元件的下標

/** 第 index 個元件的資料集引數；沒有動態資料集或引數時為空 */
function getWidgetParams(index: number) {
  try {
    return Object.keys(props.widgetParamsConfig[index].dynamicData.contextData)
  } catch {
    return []
  }
}

const currentTargetParams = computed(() => getWidgetParams(targetIndex.value)) // 當前選擇聯動的目標元件的資料集引數

const widgetIdList = computed(() => props.formData.map((item) => +item.widgetValue.split('-$-')[0]))

/** 回傳修改後的陣列 */
function emitFormData() {
  emit('update:formData', props.formData)
  emit('change', props.formData)
}

/** 重置物件 */
function initFormDynamicData() {
  let paramsKey: string[] = []
  const dynamicParamsWidget = ['widgetButtonGroup', 'widget-table']
  // 監聽回撥拋錯會中斷整個表單的更新；刪除元件後下標可能暫時越界，先判空
  const currentWidget = props.layerWidget[props.widgetIndex]
  if (!currentWidget) {
    return
  }
  if (dynamicParamsWidget.includes(currentWidget.code)) {
    // 引數不確定的 透過訊息接收
    paramsKey = currentWidget.paramsKeys || []
  } else if (currentWidget.code === 'widget-button') {
    // 按鈕傳送的是自己收集的引數（即其他元件聯動到按鈕時選的按鈕資料集引數），再逐個對映到目標引數，名稱可以不同
    paramsKey = getWidgetParams(props.widgetIndex)
  } else {
    const widgetConfigTemp = getOneConfigByCode(currentWidget.code)
    if (!widgetConfigTemp) {
      return
    }
    paramsKey = widgetConfigTemp.paramsKey
  }
  linkageForm.value = {
    widgetValue: '', // 選中的元件的名字
    paramsConfig: paramsKey.map((item) => ({ originKey: item, targetKey: '' }))
  }
}

/** 切換或清空被聯動的元件：原來選的目標引數屬於上一個元件，全部清掉重選 */
function handleChange() {
  linkageForm.value.paramsConfig.forEach((item) => {
    item.targetKey = ''
  })
}

/** 彈出框關閉 */
function handleClose() {
  dialogVisible.value = false
  initFormDynamicData()
}

/** 新增按鈕 */
function handleAddClick() {
  initFormDynamicData()
  isAddFlag.value = true
  dialogVisible.value = true
}

/** 修改按鈕 */
function handleEditorClick(index) {
  isAddFlag.value = false
  linkageForm.value = JSON.parse(JSON.stringify(props.formData[index]))
  dialogVisible.value = true
  indexEditor.value = index
}

/** 移除聯動 */
function handleRemove(index) {
  props.formData.splice(index, 1)
  emitFormData()
}

/** 確定 */
function handleSaveClick() {
  // 被聯動的元件必選：清空後為 undefined，儲存會留下無效行（列表、檢視器按它解析目標），這裡攔住，原聯動列表不變
  if (!linkageForm.value.widgetValue) {
    message.warning('請選擇被聯動的元件')
    return
  }
  const obj = JSON.parse(JSON.stringify(linkageForm.value))
  if (isAddFlag.value) {
    // 新增
    props.formData.push(obj)
  } else {
    // 編輯
    props.formData[indexEditor.value] = obj
  }
  dialogVisible.value = false
  emitFormData()
}

watch(
  () => props.widgetIndex,
  (val) => {
    if (val !== -1) {
      initFormDynamicData()
    }
  },
  { immediate: true }
)
</script>

<template>
  <div class="component-linkage">
    <ElButton
      type="primary"
      size="small"
      :disabled="formData.length === layerWidget.length - 1"
      plain
      @click="handleAddClick"
    >
      <Icon icon="ep:plus" />
      新增
    </ElButton>
    <ElTable :data="formData" class="w-full">
      <ElTableColumn label="被聯動元件名" align="left">
        <template #default="scope">
          <div
            class="h-30px w-80px border border-[#23466f] rounded-4px border-solid text-center leading-30px text-[#a9b2bc] [box-shadow:inset_0_0_3px_#23466f]"
            v-text="scope.row.widgetValue.split('-$-')[1]"
          ></div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <span class="editor" @click="handleEditorClick(scope.$index)">
            <Icon icon="ep:edit" /> 編輯
          </span>
          <span class="ml-10px cursor-pointer text-[#409eff]" @click="handleRemove(scope.$index)">
            <Icon icon="ep:delete" /> 刪除
          </span>
        </template>
      </ElTableColumn>
    </ElTable>

    <ElDialog
      :title="isAddFlag ? '新增' : '修改'"
      v-model="dialogVisible"
      width="30%"
      :before-close="handleClose"
    >
      <ElForm :model="linkageForm" label-width="100px" @submit.prevent>
        <ElFormItem label="被聯動的元件">
          <ElSelect
            v-model="linkageForm.widgetValue"
            size="small"
            clearable
            placeholder="請選擇"
            @change="handleChange"
          >
            <ElOption
              v-for="(item, index) in layerWidget"
              :key="item.widgetId"
              :disabled="widgetIndex === index || widgetIdList.includes(index)"
              :label="item.label"
              :value="`${item.widgetId}-$-${item.label}-$-${index}`"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem v-show="linkageForm.widgetValue" class="mt-20px" label="引數配置">
          <div class="w-full">
            <!-- 按鈕沒有資料集引數時沒有可傳送的引數 -->
            <div v-if="!linkageForm.paramsConfig.length" class="text-[#a9b2bc]">
              當前元件沒有可傳遞的引數
            </div>
            <div
              v-for="item in linkageForm.paramsConfig"
              :key="item.originKey"
              class="mb-20px flex flex-nowrap items-center"
            >
              <div class="mr-20px min-w-56px">{{ item.originKey }}</div>
              <div class="flex-1">
                <ElSelect
                  v-model="item.targetKey"
                  class="!w-full"
                  size="small"
                  clearable
                  placeholder="請選擇"
                  no-data-text="被聯動元件沒有資料集引數"
                >
                  <ElOption
                    v-for="paramKey in currentTargetParams"
                    :key="paramKey"
                    :label="paramKey"
                    :value="paramKey"
                  />
                </ElSelect>
              </div>
            </div>
          </div>
        </ElFormItem>
      </ElForm>
      <template #footer>
        <span class="dialog-footer">
          <ElButton size="small" @click="handleClose">取 消</ElButton>
          <ElButton size="small" type="primary" @click="handleSaveClick">確 定</ElButton>
        </span>
      </template>
    </ElDialog>
  </div>
</template>

<style lang="scss">
.aj-dashboard-designer {
  .component-linkage {
    .el-dialog {
      --el-dialog-padding-primary: 0px;

      padding: 0;
      background: #1b1e25;

      /* 與原版一致：藍色標題欄、白色標題和關閉按鈕 */
      .el-dialog__header {
        padding: 16px;
        margin-right: 0;
        background-color: rgb(48 77 167);
      }

      .el-dialog__title {
        color: #fff;
      }

      .el-dialog__headerbtn .el-dialog__close {
        color: #fff;
      }

      .el-dialog__body {
        padding: 20px;
      }

      .el-dialog__footer {
        padding: 0 20px 20px;
      }

      .el-form-item__label {
        color: #c0c4cc;
      }
    }
  }
}
</style>
