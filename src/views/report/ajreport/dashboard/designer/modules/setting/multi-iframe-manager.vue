<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

defineOptions({ name: 'MultiIframeManager' })

const props = withDefaults(
  defineProps<{
    formData?: any[]
  }>(),
  {
    formData: () => []
  }
)
const emit = defineEmits<{
  'update:formData': [value?: any[]]
  change: [value?: any[]]
}>()

const message = useMessage()
const isAddFlag = ref(true) // true 新增， false 編輯
const indexEditor = ref(-1) // 編輯第幾個資料
const iframeForm = ref({
  name: '',
  url: ''
})
const formRef = ref<FormInstance>()
const dialogVisible = ref(false)

/** 回傳修改後的陣列 */
function emitFormData() {
  emit('update:formData', props.formData)
  emit('change', props.formData)
}

/** 重置表單 */
function resetForm() {
  iframeForm.value = {
    name: '',
    url: ''
  }
  formRef.value?.clearValidate()
}

/** 彈出框關閉 */
function handleClose() {
  dialogVisible.value = false
  resetForm()
}

/** 新增按鈕 */
function handleAddClick() {
  resetForm()
  isAddFlag.value = true
  dialogVisible.value = true
}

/** 修改按鈕 */
function handleEditorClick(index, row) {
  isAddFlag.value = false
  iframeForm.value = JSON.parse(JSON.stringify(row))
  dialogVisible.value = true
  indexEditor.value = index
}

/** 移除地址 */
async function handleRemove(index) {
  try {
    await message.confirm('確定要刪除該地址嗎?', '提示')
  } catch {
    return
  }
  props.formData.splice(index, 1)
  emitFormData()
  message.success('刪除成功!')
}

/** 確定 */
async function handleSaveClick() {
  // 校驗表單：地址必填只用提示框提示
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    message.error('請輸入iframe地址')
    return
  }

  const obj = JSON.parse(JSON.stringify(iframeForm.value))
  // 如果沒有設定名稱，則使用預設名稱
  if (!obj.name) {
    obj.name = isAddFlag.value ? `地址${props.formData.length + 1}` : `地址${indexEditor.value + 1}`
  }

  if (isAddFlag.value) {
    // 新增
    props.formData.push(obj)
  } else {
    // 編輯
    props.formData[indexEditor.value] = obj
  }
  dialogVisible.value = false
  emitFormData()
  resetForm()
}
</script>

<template>
  <div class="mb-20px">
    <ElButton type="primary" size="small" plain @click="handleAddClick">
      <Icon icon="ep:plus" />
      新增地址
    </ElButton>
    <ElTable :data="formData" class="w-full">
      <ElTableColumn prop="name" label="名稱" width="80">
        <template #default="scope">
          <span>{{ scope.row.name || `地址${scope.$index + 1}` }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn prop="url" label="地址" show-overflow-tooltip>
        <template #default="scope">
          <ElTooltip :content="scope.row.url" placement="top">
            <span class="inline-block max-w-150px truncate">{{ scope.row.url }}</span>
          </ElTooltip>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" width="150" align="center">
        <template #default="scope">
          <span
            class="mx-5px cursor-pointer text-12px text-[#409eff]"
            @click="handleEditorClick(scope.$index, scope.row)"
          >
            <Icon icon="ep:edit" /> 編輯
          </span>
          <span
            class="mx-5px cursor-pointer text-12px text-[#f56c6c]"
            @click="handleRemove(scope.$index)"
          >
            <Icon icon="ep:delete" /> 刪除
          </span>
        </template>
      </ElTableColumn>
    </ElTable>

    <ElDialog
      :title="isAddFlag ? '新增iframe地址' : '修改iframe地址'"
      v-model="dialogVisible"
      width="30%"
      :before-close="handleClose"
    >
      <ElForm ref="formRef" :model="iframeForm" label-width="80px" @submit.prevent>
        <ElFormItem label="名稱">
          <ElInput v-model="iframeForm.name" size="small" placeholder="給iframe地址一個名稱" />
        </ElFormItem>
        <ElFormItem label="地址" prop="url" required :show-message="false">
          <ElInput
            v-model="iframeForm.url"
            size="small"
            placeholder="請輸入iframe地址"
            :validate-event="false"
          />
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
