<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="520px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      :validate-on-rule-change="false"
      label-width="100px"
    >
      <el-form-item label="選擇門店" prop="storeName">
        <el-select
          v-model="formData.storeName"
          placeholder="請選擇門店"
          filterable
          allow-create
          default-first-option
          class="w-full"
        >
          <el-option v-for="store in storeNameOptions" :key="store" :label="store" :value="store" />
        </el-select>
      </el-form-item>

      <el-form-item label="分類名稱" prop="name">
        <el-input
          v-model="formData.name"
          placeholder="請輸入分類名稱"
          maxlength="100"
          show-word-limit
        />
      </el-form-item>

      <el-form-item label="人數" prop="peopleCount">
        <el-input-number
          v-model="formData.peopleCount"
          :min="1"
          :max="999"
          :step="1"
          placeholder="請輸入人數"
          class="!w-220px"
        />
      </el-form-item>

      <el-form-item label="分類排序" prop="sort">
        <el-input-number
          v-model="formData.sort"
          :min="0"
          :max="99999"
          controls-position="right"
          class="!w-220px"
        />
      </el-form-item>

      <el-form-item label="開啟狀態" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio :value="0">開啟</el-radio>
          <el-radio :value="1">關閉</el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="dialogVisible = false">取 消</el-button>
      <el-button type="primary" :loading="formLoading" @click="submitForm">確 定</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import * as CategoryApi from '@/api/orderfood/category'
import * as DeskCategoryApi from '@/api/orderfood/deskCategory'

defineOptions({ name: 'OrderFoodDeskCategoryForm' })

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formType = ref<'create' | 'update'>('create')
const formRef = ref<FormInstance>()
const storeNameOptions = ref<string[]>(['總店'])

const createDefaultFormData = (): DeskCategoryApi.DeskCategoryVO => ({
  id: undefined,
  storeName: '總店',
  name: '',
  peopleCount: undefined,
  sort: 0,
  status: 0
})

const formData = ref<DeskCategoryApi.DeskCategoryVO>(createDefaultFormData())

const formRules = reactive<FormRules>({
  storeName: [{ required: true, whitespace: true, message: '請選擇門店', trigger: 'change' }],
  name: [{ required: true, whitespace: true, message: '請輸入分類名稱', trigger: 'blur' }],
  peopleCount: [{ required: true, message: '請輸入人數', trigger: 'change' }],
  sort: [{ required: true, message: '請輸入分類排序', trigger: 'change' }],
  status: [{ required: true, message: '請選擇開啟狀態', trigger: 'change' }]
})

const clearFormValidate = async (props?: string | string[]) => {
  await nextTick()
  await nextTick()
  formRef.value?.clearValidate(props)
}

const loadStoreNameOptions = async (extraStore?: string) => {
  try {
    const stores = (await CategoryApi.getStoreNameList()) || []
    const merged = new Set<string>(['總店', ...stores.filter(Boolean)])
    if (extraStore?.trim()) merged.add(extraStore.trim())
    storeNameOptions.value = Array.from(merged)
  } catch {
    storeNameOptions.value = extraStore?.trim()
      ? Array.from(new Set(['總店', extraStore.trim()]))
      : ['總店']
  }
}

const open = async (type: 'create' | 'update', id?: number) => {
  dialogTitle.value = type === 'create' ? '新增' : '編輯'
  formType.value = type
  resetForm()
  dialogVisible.value = true

  formLoading.value = true
  try {
    if (id) {
      const [data] = await Promise.all([
        DeskCategoryApi.getDeskCategory(id),
        loadStoreNameOptions()
      ])
      const resolvedStore = data.storeName?.trim() || '總店'
      if (!storeNameOptions.value.includes(resolvedStore)) {
        storeNameOptions.value = [...storeNameOptions.value, resolvedStore]
      }
      formData.value = {
        ...createDefaultFormData(),
        ...data,
        storeName: resolvedStore,
        name: data.name || '',
        peopleCount: data.peopleCount ?? undefined,
        sort: data.sort ?? 0,
        status: data.status ?? 0
      }
    } else {
      await loadStoreNameOptions()
    }
  } finally {
    formLoading.value = false
    await clearFormValidate()
  }
}
defineExpose({ open })

const emit = defineEmits(['success'])

const submitForm = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  formLoading.value = true
  try {
    const payload: DeskCategoryApi.DeskCategoryVO = {
      ...formData.value,
      storeName: formData.value.storeName?.trim() || '總店',
      name: formData.value.name.trim()
    }
    if (formType.value === 'create') {
      await DeskCategoryApi.createDeskCategory(payload)
      message.success(t('common.createSuccess'))
    } else {
      await DeskCategoryApi.updateDeskCategory(payload)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

const resetForm = () => {
  formData.value = createDefaultFormData()
}
</script>
