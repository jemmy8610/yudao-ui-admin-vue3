<template>
  <el-form
    ref="formRef"
    :model="formData"
    :rules="formRules"
    label-width="100px"
    v-loading="formLoading"
  >
    <el-form-item label="名字" prop="name">
      <el-input v-model="formData.name" placeholder="請輸入名字" />
    </el-form-item>
    <el-form-item label="班主任" prop="teacher">
      <el-input v-model="formData.teacher" placeholder="請輸入班主任" />
    </el-form-item>
  </el-form>
</template>
<script setup lang="ts">
import { Demo03Grade, Demo03StudentApi } from '@/api/infra/demo/demo03/normal'

const props = defineProps<{
  studentId?: number // 學生編號（主表的關聯欄位）
}>()
const formLoading = ref(false) // 表單的載入中
const formData = ref<Demo03Grade>({
  id: undefined,
  studentId: undefined,
  name: undefined,
  teacher: undefined
})
const formRules = reactive({
  studentId: [{ required: true, message: '學生編號不能為空', trigger: 'blur' }],
  name: [{ required: true, message: '名字不能為空', trigger: 'blur' }],
  teacher: [{ required: true, message: '班主任不能為空', trigger: 'blur' }]
})
const formRef = ref() // 表單 Ref

/** 監聽主表的關聯欄位的變化，載入對應的子表資料 */
watch(
  () => props.studentId,
  async (val) => {
    // 1. 重設表單
    formData.value = {
      id: undefined,
      studentId: undefined,
      name: undefined,
      teacher: undefined
    }
    // 2. val 非空，則載入資料
    if (!val) {
      return
    }
    try {
      formLoading.value = true
      const data = await Demo03StudentApi.getDemo03GradeByStudentId(val)
      if (!data) {
        return
      }
      formData.value = data
    } finally {
      formLoading.value = false
    }
  },
  { immediate: true }
)

/** 表單驗證 */
const validate = () => {
  return formRef.value.validate()
}

/** 表單值 */
const getData = () => {
  return formData.value
}

defineExpose({ validate, getData })
</script>
