<script lang="ts" setup>
import { cloneDeep } from '@/utils'

const props = defineProps<{
  formData?: any[]
}>()
const emit = defineEmits<{
  'update:formData': [value?: any[]]
  change: [value?: any[]]
}>()

const dialogVisible = ref(false)
const rowFormData = ref<Record<string, any>>({
  name: '',
  key: '',
  max: ''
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
  rowFormData.value = {}
  flag.value = true
  dialogVisible.value = true
}

/** 編輯 */
function handleEditorClick(index, row) {
  flag.value = false
  rowFormData.value = cloneDeep(row)
  indexEditor.value = index
  dialogVisible.value = true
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

/** 移除指標 */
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
      <ElTableColumn prop="name" label="名稱" width="90" />
      <ElTableColumn prop="key" label="key值" width="90" />
      <ElTableColumn prop="max" label="最大值" width="70" />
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
      <ElForm :model="rowFormData" label-width="60px" @submit.prevent>
        <ElFormItem label="名稱:">
          <ElInput v-model.trim="rowFormData['name']" placeholder="請輸入名稱" size="small" />
        </ElFormItem>
        <ElFormItem label="key值:">
          <ElInput v-model.trim="rowFormData['key']" placeholder="請輸入key值" size="small" />
        </ElFormItem>
        <ElFormItem label="最大值:">
          <ElInput v-model.trim="rowFormData['max']" placeholder="請輸入最大值" size="small" />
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
