<template>
  <Dialog v-model="dialogVisible" title="批次新增" width="520px">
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
          @change="handleStoreChange"
        >
          <el-option v-for="store in storeNameOptions" :key="store" :label="store" :value="store" />
        </el-select>
      </el-form-item>

      <!-- 門店有啟用中樓層時必填；無樓層時隱藏 -->
      <el-form-item v-if="activeFloorOptions.length > 0" label="所屬樓層" prop="floorId">
        <el-select v-model="formData.floorId" placeholder="請選擇所屬樓層" class="w-full">
          <el-option
            v-for="floor in activeFloorOptions"
            :key="floor.id"
            :label="floor.name"
            :value="floor.id!"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="桌號前綴" prop="prefix">
        <el-input
          v-model="formData.prefix"
          placeholder="例如：Y（或 2A 區分樓層）"
          maxlength="30"
        />
      </el-form-item>

      <el-form-item label="桌號範圍" required>
        <div class="flex items-center">
          <el-form-item prop="startNumber" class="!mb-0">
            <el-input-number
              v-model="formData.startNumber"
              :min="1"
              :max="99999"
              :controls="false"
              placeholder="1"
              class="!w-110px"
            />
          </el-form-item>
          <span class="mx-8px rounded bg-[#e5eaf3] px-12px py-4px text-gray-600">-</span>
          <el-form-item prop="endNumber" class="!mb-0">
            <el-input-number
              v-model="formData.endNumber"
              :min="1"
              :max="99999"
              :controls="false"
              placeholder="99"
              class="!w-110px"
            />
          </el-form-item>
        </div>
      </el-form-item>

      <el-form-item label="備註" prop="remark">
        <el-input v-model="formData.remark" placeholder="請輸入備註" maxlength="255" />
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
import * as DeskFloorApi from '@/api/orderfood/deskFloor'
import * as DeskApi from '@/api/orderfood/desk'

defineOptions({ name: 'OrderFoodDeskBatchForm' })

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const storeNameOptions = ref<string[]>(['總店'])
const activeFloorOptions = ref<DeskFloorApi.DeskFloorVO[]>([])

const createDefaultFormData = (): DeskApi.DeskBatchCreateReqVO => ({
  storeName: '總店',
  floorId: undefined,
  prefix: '',
  startNumber: 1,
  endNumber: 10,
  remark: '',
  status: 1
})

const formData = ref<DeskApi.DeskBatchCreateReqVO>(createDefaultFormData())

const formRules = computed<FormRules>(() => ({
  storeName: [{ required: true, whitespace: true, message: '請選擇門店', trigger: 'change' }],
  floorId:
    activeFloorOptions.value.length > 0
      ? [{ required: true, message: '請選擇所屬樓層', trigger: 'change' }]
      : [],
  prefix: [{ required: true, whitespace: true, message: '請輸入桌號前綴', trigger: 'blur' }],
  startNumber: [{ required: true, message: '請輸入起始編號', trigger: 'change' }],
  endNumber: [{ required: true, message: '請輸入結束編號', trigger: 'change' }],
  status: [{ required: true, message: '請選擇狀態', trigger: 'change' }]
}))

const clearFormValidate = async (props?: string | string[]) => {
  await nextTick()
  await nextTick()
  formRef.value?.clearValidate(props)
}

const loadFloors = async (storeName: string) => {
  if (!storeName?.trim()) {
    activeFloorOptions.value = []
    return
  }
  activeFloorOptions.value =
    (await DeskFloorApi.getDeskFloorList({ storeName: storeName.trim(), status: 1 }).catch(
      () => []
    )) || []
}

const handleStoreChange = async (storeName: string) => {
  formData.value.floorId = undefined
  await clearFormValidate(['floorId'])
  await loadFloors(storeName)
  await clearFormValidate(['floorId'])
}

const open = async (defaultStoreName?: string) => {
  const initialStore = defaultStoreName?.trim() || '總店'
  formData.value = {
    ...createDefaultFormData(),
    storeName: initialStore
  }
  activeFloorOptions.value = []
  if (!storeNameOptions.value.includes(initialStore)) {
    storeNameOptions.value = Array.from(new Set(['總店', initialStore, ...storeNameOptions.value]))
  }
  dialogVisible.value = true

  formLoading.value = true
  try {
    const stores = (await CategoryApi.getStoreNameList().catch(() => [])) || []
    storeNameOptions.value = Array.from(new Set(['總店', initialStore, ...stores.filter(Boolean)]))
    await loadFloors(initialStore)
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

  if ((formData.value.startNumber ?? 0) > (formData.value.endNumber ?? 0)) {
    message.warning('起始編號不可大於結束編號')
    return
  }
  if ((formData.value.endNumber ?? 0) - (formData.value.startNumber ?? 0) + 1 > 200) {
    message.warning('單次批次新增不可超過 200 筆')
    return
  }

  formLoading.value = true
  try {
    const count = await DeskApi.batchCreateDesks({
      ...formData.value,
      storeName: formData.value.storeName?.trim() || '總店',
      prefix: formData.value.prefix.trim(),
      remark: formData.value.remark?.trim() || '',
      floorId: activeFloorOptions.value.length > 0 ? formData.value.floorId : undefined
    })
    message.success(`成功批次新增 ${count} 筆桌號`)
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}
</script>
