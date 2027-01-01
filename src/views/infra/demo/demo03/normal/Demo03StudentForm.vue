<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible">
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
      <el-form-item label="性別" prop="sex">
        <el-radio-group v-model="formData.sex">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_USER_SEX)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="出生日期" prop="birthday">
        <el-date-picker
          v-model="formData.birthday"
          type="date"
          value-format="x"
          placeholder="選擇出生日期"
        />
      </el-form-item>
      <el-form-item label="簡介" prop="description">
        <Editor v-model="formData.description" height="150px" />
      </el-form-item>
    </el-form>
    <!-- 子表的表單 -->
    <el-tabs v-model="subTabsName">
      <el-tab-pane label="學生課程" name="demo03Course">
        <Demo03CourseForm ref="demo03CourseFormRef" :student-id="formData.id" />
      </el-tab-pane>
      <el-tab-pane label="學生班級" name="demo03Grade">
        <Demo03GradeForm ref="demo03GradeFormRef" :student-id="formData.id" />
      </el-tab-pane>
    </el-tabs>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script setup lang="ts">
import { getIntDictOptions, DICT_TYPE } from '@/utils/dict'
import { Demo03StudentApi, Demo03Student } from '@/api/infra/demo/demo03/normal'
import Demo03CourseForm from './components/Demo03CourseForm.vue'
import Demo03GradeForm from './components/Demo03GradeForm.vue'

/** 學生 表單 */
defineOptions({ name: 'Demo03StudentForm' })

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const dialogTitle = ref('') // 彈窗的標題
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formType = ref('') // 表單的型別：create - 新增；update - 修改
const formData = ref<Demo03Student>({
  id: undefined,
  name: undefined,
  sex: undefined,
  birthday: undefined,
  description: undefined
})
const formRules = reactive({
  name: [{ required: true, message: '名字不能為空', trigger: 'blur' }],
  sex: [{ required: true, message: '性別不能為空', trigger: 'blur' }],
  birthday: [{ required: true, message: '出生日期不能為空', trigger: 'blur' }],
  description: [{ required: true, message: '簡介不能為空', trigger: 'blur' }]
})
const formRef = ref() // 表單 Ref

/** 子表的表單 */
const subTabsName = ref('demo03Course')
const demo03CourseFormRef = ref()
const demo03GradeFormRef = ref()

/** 開啟彈窗 */
const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  // 修改時，設定資料
  if (id) {
    formLoading.value = true
    try {
      formData.value = await Demo03StudentApi.getDemo03Student(id)
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用於開啟彈窗

/** 提交表單 */
const emit = defineEmits(['success']) // 定義 success 事件，用於操作成功後的回撥
const submitForm = async () => {
  // 驗證表單
  await formRef.value.validate()
  // 驗證子表單
  try {
    await demo03CourseFormRef.value.validate()
  } catch (e) {
    subTabsName.value = 'demo03Course'
    return
  }
  try {
    await demo03GradeFormRef.value.validate()
  } catch (e) {
    subTabsName.value = 'demo03Grade'
    return
  }
  // 提交請求
  formLoading.value = true
  try {
    const data = formData.value
    // 拼接子表的資料
    data.demo03courses = demo03CourseFormRef.value.getData()
    data.demo03grade = demo03GradeFormRef.value.getData()
    if (formType.value === 'create') {
      await Demo03StudentApi.createDemo03Student(data)
      message.success(t('common.createSuccess'))
    } else {
      await Demo03StudentApi.updateDemo03Student(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 傳送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重設表單 */
const resetForm = () => {
  formData.value = {
    id: undefined,
    name: undefined,
    sex: undefined,
    birthday: undefined,
    description: undefined
  }
  formRef.value?.resetFields()
}
</script>
