<template>
  <el-form
    ref="formRef"
    :model="formData"
    :rules="formRules"
    v-loading="formLoading"
    label-width="0px"
    :inline-message="true"
  >
    <el-table :data="formData" class="-mt-10px">
      <el-table-column label="序號" type="index" width="100" />
      <el-table-column label="名字" min-width="150">
        <template #default="{ row, $index }">
          <el-form-item :prop="`${$index}.name`" :rules="formRules.name" class="mb-0px!">
            <el-input v-model="row.name" placeholder="請輸入名字" />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="分數" min-width="150">
        <template #default="{ row, $index }">
          <el-form-item :prop="`${$index}.score`" :rules="formRules.score" class="mb-0px!">
            <el-input v-model="row.score" placeholder="請輸入分數" />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column align="center" fixed="right" label="操作" width="60">
        <template #default="{ $index }">
          <el-button @click="handleDelete($index)" link>—</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-form>
  <el-row justify="center" class="mt-3">
    <el-button @click="handleAdd" round>+ 新增學生課程</el-button>
  </el-row>
</template>
<script setup lang="ts">
import { Demo03StudentApi } from '@/api/infra/demo/demo03/normal'

const props = defineProps<{
  studentId?: number // 學生編號（主表的關聯欄位）
}>()
const formLoading = ref(false) // 表單的載入中
const formData = ref<any[]>([])
const formRules = reactive({
  studentId: [{ required: true, message: '學生編號不能為空', trigger: 'blur' }],
  name: [{ required: true, message: '名字不能為空', trigger: 'blur' }],
  score: [{ required: true, message: '分數不能為空', trigger: 'blur' }]
})
const formRef = ref() // 表單 Ref

/** 監聽主表的關聯欄位的變化，載入對應的子表資料 */
watch(
  () => props.studentId,
  async (val) => {
    // 1. 重設表單
    formData.value = []
    // 2. val 非空，則載入資料
    if (!val) {
      return
    }
    try {
      formLoading.value = true
      formData.value = await Demo03StudentApi.getDemo03CourseListByStudentId(val)
    } finally {
      formLoading.value = false
    }
  },
  { immediate: true }
)

/** 新增按鈕操作 */
const handleAdd = () => {
  const row = {
    id: undefined,
    studentId: undefined,
    name: undefined,
    score: undefined
  }
  row.studentId = props.studentId as any
  formData.value.push(row)
}

/** 刪除按鈕操作 */
const handleDelete = (index) => {
  formData.value.splice(index, 1)
}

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
