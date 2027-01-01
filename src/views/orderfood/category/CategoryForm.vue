<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="560px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="96px"
    >
      <el-form-item label="所屬門店" prop="storeName">
        <el-select
          v-model="formData.storeName"
          placeholder="請選擇或輸入所屬門店"
          filterable
          allow-create
          default-first-option
          class="w-full"
        >
          <el-option v-for="store in storeNameOptions" :key="store" :label="store" :value="store" />
        </el-select>
      </el-form-item>
      <el-form-item label="分類名稱" prop="name">
        <el-input v-model="formData.name" placeholder="請輸入分類名稱" maxlength="64" show-word-limit />
      </el-form-item>
      <el-form-item label="分類圖片" prop="picUrl">
        <UploadImg v-model="formData.picUrl" height="120px" width="120px">
          <template #tip>
            <div class="mt-4px text-12px text-gray-400">建議尺寸 200x200px，支援 JPG/PNG 格式</div>
          </template>
        </UploadImg>
      </el-form-item>
      <el-form-item label="分類排序" prop="sort">
        <el-input-number
          v-model="formData.sort"
          :min="0"
          :max="99999"
          controls-position="right"
          class="!w-180px"
        />
      </el-form-item>
      <el-form-item label="開啟狀態" prop="status">
        <el-switch
          v-model="formData.status"
          :active-value="0"
          :inactive-value="1"
          inline-prompt
          active-text="開啟"
          inactive-text="關閉"
        />
      </el-form-item>
      <el-form-item label="分類描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="4"
          placeholder="請輸入分類描述"
          maxlength="255"
          show-word-limit
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" :loading="formLoading" @click="submitForm">確定</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import * as CategoryApi from '@/api/orderfood/category'

defineOptions({ name: 'OrderFoodCategoryForm' })

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formType = ref<'create' | 'update'>('create')
const formRef = ref<FormInstance>()
const storeNameOptions = ref<string[]>(['總店'])

interface CategoryFormModel {
  id?: number
  storeName: string
  name: string
  picUrl: string
  sort: number
  status: number
  description: string
}

const createDefaultFormData = (): CategoryFormModel => ({
  id: undefined,
  storeName: '總店',
  name: '',
  picUrl: '',
  sort: 0,
  status: 0,
  description: ''
})

const formData = ref<CategoryFormModel>(createDefaultFormData())

const formRules = reactive<FormRules>({
  name: [{ required: true, message: '請輸入分類名稱', trigger: 'blur' }],
  status: [{ required: true, message: '請選擇開啟狀態', trigger: 'change' }]
})

/** 載入所屬門店下拉選項 */
const loadStoreNameOptions = async (extraStore?: string) => {
  try {
    const stores = (await CategoryApi.getStoreNameList()) || []
    const merged = new Set<string>(['總店', ...stores.filter(Boolean)])
    if (extraStore?.trim()) {
      merged.add(extraStore.trim())
    }
    storeNameOptions.value = Array.from(merged)
  } catch {
    storeNameOptions.value = extraStore?.trim()
      ? Array.from(new Set(['總店', extraStore.trim()]))
      : ['總店']
  }
}

/** 開啟表單彈窗 */
const open = async (type: 'create' | 'update', id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = type === 'create' ? '新增商品分類' : '編輯商品分類'
  formType.value = type
  resetForm()

  formLoading.value = true
  try {
    if (id) {
      const [data] = await Promise.all([CategoryApi.getCategory(id), loadStoreNameOptions()])
      const resolvedStore = data.storeName?.trim() || '總店'
      if (!storeNameOptions.value.includes(resolvedStore)) {
        storeNameOptions.value = [...storeNameOptions.value, resolvedStore]
      }
      formData.value = {
        ...createDefaultFormData(),
        ...data,
        storeName: resolvedStore,
        picUrl: data.picUrl || '',
        sort: data.sort ?? 0,
        status: data.status ?? 0,
        description: data.description || ''
      }
    } else {
      await loadStoreNameOptions()
    }
  } finally {
    formLoading.value = false
  }
}
defineExpose({ open })

const emit = defineEmits(['success'])

/** 提交表單 */
const submitForm = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  formLoading.value = true
  try {
    const payload: CategoryApi.CategoryVO = {
      ...formData.value,
      storeName: formData.value.storeName?.trim() || '總店',
      name: formData.value.name.trim()
    }
    if (formType.value === 'create') {
      await CategoryApi.createCategory(payload)
      message.success(t('common.createSuccess'))
    } else {
      await CategoryApi.updateCategory(payload)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重設表單 */
const resetForm = () => {
  formData.value = createDefaultFormData()
  formRef.value?.resetFields()
}
</script>
