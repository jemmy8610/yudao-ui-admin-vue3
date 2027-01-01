<script lang="ts" setup>
import { cloneDeep } from '@/utils'
import {
  AJ_TABLE_COLUMN_DISPLAY_TYPE,
  AJ_TABLE_COLUMN_DISPLAY_TYPE_OPTIONS
} from '@/views/report/ajreport/dashboard/components/widgets/texts/table-html'
import { AJ_TABLE_CONDITION_OPERATOR_OPTIONS } from '@/views/report/ajreport/dashboard/components/widgets/texts/table-condition'

const props = defineProps<{
  formData?: any[]
}>()
const emit = defineEmits<{
  'update:formData': [value?: any[]]
  change: [value?: any[]]
}>()

const COLUMN_ALIGN_OPTIONS = [
  { label: '左對齊', value: 'left' },
  { label: '居中', value: 'center' },
  { label: '右對齊', value: 'right' }
] // 列的對齊方式：儲存為列的 align，清空時跟隨全域性的文字位置

const dialogVisible = ref(false)
const rowFormData = ref<Record<string, any>>({
  name: '',
  key: '',
  width: ''
})
const flag = ref(true) // true 新增， false 編輯
const indexEditor = ref(-1) // 編輯第幾個資料

/** 回傳修改後的陣列 */
function emitFormData() {
  emit('update:formData', props.formData)
  emit('change', props.formData)
}

/** 新增 */
function handleAddClick() {
  rowFormData.value = { displayType: AJ_TABLE_COLUMN_DISPLAY_TYPE.TEXT }
  flag.value = true
  dialogVisible.value = true
}

/** 編輯：原有的列沒有顯示方式欄位，按純文字顯示在下拉里 */
function handleEditorClick(index, row) {
  flag.value = false
  rowFormData.value = { displayType: AJ_TABLE_COLUMN_DISPLAY_TYPE.TEXT, ...cloneDeep(row) }
  indexEditor.value = index
  dialogVisible.value = true
}

/** 新增一條條件規則：預設「大於」，顏色留空待選 */
function handleAddRule() {
  if (!Array.isArray(rowFormData.value.conditions)) {
    rowFormData.value.conditions = []
  }
  rowFormData.value.conditions.push({ operator: '>', value: '', color: '', backgroundColor: '' })
}

/** 移除條件規則 */
function handleRuleRemove(index) {
  rowFormData.value.conditions.splice(index, 1)
}

/** 關閉 */
function handleClose() {
  dialogVisible.value = false
}

/** 儲存 */
function handleSaveClick() {
  if (flag.value) {
    // 新增
    props.formData!.push(rowFormData.value)
  } else {
    // 編輯
    props.formData![indexEditor.value] = rowFormData.value
  }
  dialogVisible.value = false
  emitFormData()
}

/** 移除列 */
function handleRemove(index) {
  props.formData!.splice(index, 1)
  emitFormData()
}
</script>

<template>
  <div>
    <ElButton type="primary" size="small" plain @click="handleAddClick">
      <Icon icon="ep:plus" />新增
    </ElButton>
    <ElTable :data="formData" class="w-full">
      <ElTableColumn prop="name" label="名稱" width="60" />
      <ElTableColumn prop="key" label="key值" width="70" />
      <ElTableColumn prop="width" label="寬度" width="50" />
      <ElTableColumn label="操作" width="90">
        <template #default="scope">
          <div class="button-group">
            <ElButton
              @click="handleEditorClick(scope.$index, scope.row)"
              link
              type="primary"
              size="small"
            >
              編輯
            </ElButton>
            <ElButton link type="primary" size="small" @click="handleRemove(scope.$index)">
              刪除
            </ElButton>
          </div>
        </template>
      </ElTableColumn>
    </ElTable>

    <ElDialog title="新增" v-model="dialogVisible" width="30%" :before-close="handleClose">
      <ElForm :model="rowFormData" label-width="80px" @submit.prevent>
        <ElFormItem label="名稱:">
          <ElInput v-model.trim="rowFormData['name']" placeholder="請輸入名稱" size="small" />
        </ElFormItem>
        <ElFormItem label="key值:">
          <ElInput v-model.trim="rowFormData['key']" placeholder="請輸入key值" size="small" />
        </ElFormItem>
        <ElFormItem label="寬度:">
          <ElInput v-model.trim="rowFormData['width']" placeholder="請輸入寬度" size="small" />
        </ElFormItem>
        <!-- 該列表頭和內容的對齊；不選時跟隨「表頭設定」「表體設定」裡的文字位置 -->
        <ElFormItem label="對齊方式:">
          <ElSelect v-model="rowFormData['align']" size="small" placeholder="跟隨全域性" clearable>
            <ElOption
              v-for="option in COLUMN_ALIGN_OPTIONS"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </ElSelect>
        </ElFormItem>
        <!-- HTML 只保留加粗、斜體、換行，其餘標籤、屬性在渲染和匯出時去掉（見 tableHtml.ts）；
             圖片只顯示 http、https 或本站路徑的地址（見 imageUrl.ts），匯出為原值 -->
        <ElFormItem label="顯示方式:">
          <ElSelect v-model="rowFormData['displayType']" size="small">
            <ElOption
              v-for="option in AJ_TABLE_COLUMN_DISPLAY_TYPE_OPTIONS"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </ElSelect>
        </ElFormItem>
        <!-- 條件樣式：按順序匹配，第一條滿足且配了顏色的規則生效；空值只匹配「為空」（見 tableCondition.ts） -->
        <ElFormItem label="條件樣式:">
          <div class="w-full">
            <div
              v-for="(rule, ruleIndex) in rowFormData.conditions"
              :key="ruleIndex"
              class="mb-6px flex flex-wrap items-center gap-6px"
            >
              <ElSelect v-model="rule.operator" size="small" class="!w-100px">
                <ElOption
                  v-for="option in AJ_TABLE_CONDITION_OPERATOR_OPTIONS"
                  :key="option.value"
                  :label="option.label"
                  :value="option.value"
                />
              </ElSelect>
              <ElInput
                v-if="rule.operator !== 'empty'"
                v-model="rule.value"
                placeholder="比較值"
                size="small"
                class="!w-100px"
              />
              <span class="text-12px">文字</span>
              <ElColorPicker v-model="rule.color" size="small" show-alpha />
              <span class="text-12px">背景</span>
              <ElColorPicker v-model="rule.backgroundColor" size="small" show-alpha />
              <ElButton link type="danger" size="small" @click="handleRuleRemove(ruleIndex)">
                刪除
              </ElButton>
            </div>
            <ElButton size="small" plain @click="handleAddRule">
              <Icon icon="ep:plus" />新增規則
            </ElButton>
          </div>
        </ElFormItem>
      </ElForm>
      <template #footer>
        <span class="dialog-footer">
          <ElButton size="small" @click="dialogVisible = false">取 消</ElButton>
          <ElButton size="small" type="primary" @click="handleSaveClick">確 定</ElButton>
        </span>
      </template>
    </ElDialog>
  </div>
</template>
