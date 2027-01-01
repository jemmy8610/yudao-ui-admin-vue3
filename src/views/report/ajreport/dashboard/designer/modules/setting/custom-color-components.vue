<!--
 * @Descripttion: 元件右鍵選單
 * @Author: qianlishi
 * @Date: 2021-6-25 14:48:27
 * @LastEditors: qianlishi
 * @LastEditTime: 2021-12-13 17:38:44
-->
<script lang="ts" setup>
//  色塊的尺寸、圓角寫在模板的 UnoCSS 類上，顏色是執行時的 :style；原 .color-box 規則已刪（.color-box .title 無元素命中，此前已刪）
defineOptions({ name: 'CustomColorComponents' })

const props = defineProps<{
  formData?: any[]
}>()
const emit = defineEmits<{
  'update:formData': [value?: any[]]
  change: [value?: any[]]
}>()

const predefineColors = [
  '#ff4500',
  '#ff8c00',
  '#ffd700',
  '#90ee90',
  '#00ced1',
  '#1e90ff',
  '#c71585'
]
const colorValue = ref('')
const dialogVisible = ref(false)
const flag = ref(true) // true 新增， false 編輯
const indexEditor = ref(-1) // 編輯第幾個資料

/** 回傳修改後的陣列 */
function emitFormData() {
  emit('update:formData', props.formData)
  emit('change', props.formData)
}

/** 彈出框關閉 */
function handleClose() {
  dialogVisible.value = false
  colorValue.value = ''
}

/** 新增 */
function handleAddClick() {
  colorValue.value = ''
  flag.value = true
  dialogVisible.value = true
}

/** 確定 */
function handleSaveClick() {
  if (flag.value) {
    // 新增
    props.formData!.push({ color: colorValue.value })
  } else {
    // 編輯
    props.formData![indexEditor.value].color = colorValue.value
  }
  dialogVisible.value = false
  emitFormData()
}

/** 編輯 */
function handleEditorClick(index, row) {
  flag.value = false
  colorValue.value = row.color
  dialogVisible.value = true
  indexEditor.value = index
}

/** 移除顏色 */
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
      <ElTableColumn prop="color" label="顏色" align="center">
        <template #default="scope">
          <span
            class="inline-block h-20px w-20px rounded-5px"
            :style="{ background: scope.row.color }"
          ></span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="位置" align="center">
        <template #default="scope">
          <span class="editor" @click="handleEditorClick(scope.$index, scope.row)">
            <Icon icon="ep:edit" /> 編輯
          </span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <span class="editor" @click="handleRemove(scope.$index)">
            <Icon icon="ep:delete" /> 刪除
          </span>
        </template>
      </ElTableColumn>
    </ElTable>

    <ElDialog title="新增" v-model="dialogVisible" width="30%" :before-close="handleClose">
      <ElForm @submit.prevent>
        <ElFormItem label="顏色">
          <ElInput v-model="colorValue" class="!w-200px" placeholder="請輸入顏色" size="small">
            <template #append>
              <ElColorPicker v-model="colorValue" :predefine="predefineColors" size="small" />
            </template>
          </ElInput>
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
