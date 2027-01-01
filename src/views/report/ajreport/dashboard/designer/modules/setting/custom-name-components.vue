<script lang="ts" setup>
import { nameMap } from '@/views/report/ajreport/dashboard/components/core/maps/world-name-map'

defineOptions({ name: 'CustomNameComponents' })

const props = defineProps<{
  formData?: any[]
}>()
const emit = defineEmits<{
  'update:formData': [value?: any[]]
  change: [value?: any[]]
}>()

const country = ref('')
const name = ref('')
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
  country.value = ''
  name.value = ''
}

/** 新增 */
function handleAddClick() {
  country.value = ''
  name.value = ''
  flag.value = true
  dialogVisible.value = true
}

/** 確定 */
function handleSaveClick() {
  if (flag.value) {
    // 新增
    props.formData!.push({ country: country.value, name: name.value })
  } else {
    // 編輯
    props.formData![indexEditor.value].country = country.value
    props.formData![indexEditor.value].name = name.value
  }
  dialogVisible.value = false
  emitFormData()
}

/** 編輯 */
function handleEditorClick(index, row) {
  flag.value = false
  country.value = row.country
  name.value = row.name
  dialogVisible.value = true
  indexEditor.value = index
}

/** 移除別名 */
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
      <ElTableColumn prop="country" label="國家" align="center" />
      <ElTableColumn prop="name" label="別名" align="center" />
      <ElTableColumn label="操作" align="center" min-width="100">
        <template #default="scope">
          <span class="editor" @click="handleEditorClick(scope.$index, scope.row)"> 編輯 </span>
          <ElDivider direction="vertical" />
          <span class="editor" @click="handleRemove(scope.$index)"> 刪除 </span>
        </template>
      </ElTableColumn>
    </ElTable>

    <ElDialog title="新增" v-model="dialogVisible" width="30%" :before-close="handleClose">
      <ElForm @submit.prevent>
        <ElFormItem label="國家">
          <ElSelect v-model="country" class="!w-200px" placeholder="請選擇國家" size="small">
            <ElOption v-for="(item, index) in Object.values(nameMap)" :key="index" :value="item">
              {{ item }}
            </ElOption>
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="別名">
          <ElInput v-model="name" class="!w-200px" placeholder="請輸入別名" size="small" />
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
