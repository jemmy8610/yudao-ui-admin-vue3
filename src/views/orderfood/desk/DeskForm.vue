<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="560px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      :validate-on-rule-change="false"
      label-width="110px"
    >
      <el-form-item label="選擇門店" prop="storeName">
        <el-select
          v-model="formData.storeName"
          placeholder="請選擇門店"
          filterable
          allow-create
          default-first-option
          class="w-full"
          @change="handleStoreChange"
        >
          <el-option v-for="store in storeNameOptions" :key="store" :label="store" :value="store" />
        </el-select>
      </el-form-item>

      <!-- 門店有啟用中的樓層時才顯示；無樓層的店自動隱藏 -->
      <el-form-item v-if="activeFloorOptions.length > 0" label="所屬樓層" prop="floorId">
        <el-select
          v-model="formData.floorId"
          placeholder="請選擇所屬樓層"
          class="w-full"
        >
          <el-option
            v-for="floor in activeFloorOptions"
            :key="floor.id"
            :label="floor.name"
            :value="floor.id!"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="選擇桌面分類" prop="categoryId">
        <el-select
          v-model="formData.categoryId"
          placeholder="請選擇桌面分類"
          clearable
          class="w-full"
        >
          <el-option
            v-for="cat in categoryOptions"
            :key="cat.id"
            :label="`${cat.name}（${cat.peopleCount ?? 1}人）`"
            :value="cat.id!"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="桌位名稱" prop="name">
        <el-input
          v-model="formData.name"
          placeholder="請輸入桌位名稱"
          maxlength="100"
          show-word-limit
        />
      </el-form-item>

      <el-form-item label="桌面圖片" prop="picUrl">
        <UploadImg v-model="formData.picUrl" height="150px" width="150px">
          <template #tip>
            <div class="mt-4px text-12px text-gray-400">支援 JPG/PNG 格式</div>
          </template>
        </UploadImg>
      </el-form-item>

      <el-form-item label="桌號" prop="number">
        <el-input
          v-model="formData.number"
          placeholder="請輸入桌號（全店唯一，例如 A1、2A1）"
          maxlength="50"
          show-word-limit
        />
      </el-form-item>

      <el-form-item label="備註" prop="remark">
        <el-input
          v-model="formData.remark"
          placeholder="請輸入備註"
          maxlength="255"
          show-word-limit
        />
      </el-form-item>

      <el-form-item label="狀態" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio :value="1">啟用</el-radio>
          <el-radio :value="0">停用</el-radio>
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
import * as DeskFloorApi from '@/api/orderfood/deskFloor'
import * as DeskApi from '@/api/orderfood/desk'

defineOptions({ name: 'OrderFoodDeskForm' })

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formType = ref<'create' | 'update'>('create')
const formRef = ref<FormInstance>()

const storeNameOptions = ref<string[]>(['總店'])
const categoryOptions = ref<DeskCategoryApi.DeskCategoryVO[]>([])
const activeFloorOptions = ref<DeskFloorApi.DeskFloorVO[]>([])

const createDefaultFormData = (): DeskApi.DeskVO => ({
  id: undefined,
  storeName: '總店',
  categoryId: undefined,
  floorId: undefined,
  number: '',
  name: '',
  picUrl: '',
  remark: '',
  status: 1
})

const formData = ref<DeskApi.DeskVO>(createDefaultFormData())

const formRules = computed<FormRules>(() => ({
  storeName: [{ required: true, whitespace: true, message: '請選擇門店', trigger: 'change' }],
  floorId:
    activeFloorOptions.value.length > 0 && formType.value === 'create'
      ? [{ required: true, message: '請選擇所屬樓層', trigger: 'change' }]
      : [],
  name: [{ required: true, whitespace: true, message: '請輸入桌位名稱', trigger: 'blur' }],
  number: [{ required: true, whitespace: true, message: '請輸入桌號', trigger: 'blur' }],
  status: [{ required: true, message: '請選擇狀態', trigger: 'change' }]
}))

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

const loadStoreDependencies = async (storeName: string) => {
  if (!storeName?.trim()) {
    categoryOptions.value = []
    activeFloorOptions.value = []
    return
  }
  const [cats, floors] = await Promise.all([
    DeskCategoryApi.getSimpleDeskCategoryList(storeName.trim()).catch(() => []),
    DeskFloorApi.getDeskFloorList({ storeName: storeName.trim(), status: 1 }).catch(() => [])
  ])
  categoryOptions.value = cats || []
  activeFloorOptions.value = floors || []
}

const handleStoreChange = async (storeName: string) => {
  formData.value.categoryId = undefined
  formData.value.floorId = undefined
  await clearFormValidate(['categoryId', 'floorId'])
  await loadStoreDependencies(storeName)
  await clearFormValidate(['categoryId', 'floorId'])
}

const open = async (type: 'create' | 'update', id?: number, defaultStoreName?: string) => {
  dialogTitle.value = type === 'create' ? '新增' : '編輯'
  formType.value = type
  resetForm()

  const initialStore = defaultStoreName?.trim() || '總店'
  if (!id) {
    if (!storeNameOptions.value.includes(initialStore)) {
      storeNameOptions.value = Array.from(new Set(['總店', initialStore, ...storeNameOptions.value]))
    }
    formData.value.storeName = initialStore
  }
  dialogVisible.value = true

  formLoading.value = true
  try {
    if (id) {
      const [data] = await Promise.all([DeskApi.getDesk(id), loadStoreNameOptions()])
      const resolvedStore = data.storeName?.trim() || '總店'
      if (!storeNameOptions.value.includes(resolvedStore)) {
        storeNameOptions.value = [...storeNameOptions.value, resolvedStore]
      }
      await loadStoreDependencies(resolvedStore)
      formData.value = {
        ...createDefaultFormData(),
        ...data,
        storeName: resolvedStore,
        categoryId: data.categoryId ?? undefined,
        floorId: data.floorId ?? undefined,
        number: data.number || '',
        name: data.name || '',
        picUrl: data.picUrl || '',
        remark: data.remark || '',
        status: data.status ?? 1
      }
    } else {
      await loadStoreNameOptions(initialStore)
      await loadStoreDependencies(initialStore)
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
    const payload: DeskApi.DeskVO = {
      ...formData.value,
      storeName: formData.value.storeName?.trim() || '總店',
      number: formData.value.number.trim(),
      name: formData.value.name.trim(),
      remark: formData.value.remark?.trim() || '',
      floorId: activeFloorOptions.value.length > 0 ? formData.value.floorId : undefined
    }
    if (formType.value === 'create') {
      await DeskApi.createDesk(payload)
      message.success(t('common.createSuccess'))
    } else {
      await DeskApi.updateDesk(payload)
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
  categoryOptions.value = []
  activeFloorOptions.value = []
}
</script>
