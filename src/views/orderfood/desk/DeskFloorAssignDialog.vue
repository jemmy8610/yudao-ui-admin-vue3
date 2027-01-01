<template>
  <Dialog v-model="dialogVisible" title="批次指定樓層" width="480px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      :validate-on-rule-change="false"
      label-width="100px"
    >
      <el-form-item label="指定範圍">
        <el-radio-group v-model="mode">
          <el-radio value="selected" :disabled="selectedDesks.length === 0">
            已勾選的桌號（{{ selectedDesks.length }} 筆）
          </el-radio>
          <el-radio value="unassigned">全部未分樓層桌號</el-radio>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="所屬門店" prop="storeName">
        <el-select
          v-model="formData.storeName"
          :disabled="mode === 'selected'"
          placeholder="請選擇門店"
          class="w-full"
          @change="loadFloors"
        >
          <el-option v-for="store in storeNameOptions" :key="store" :label="store" :value="store" />
        </el-select>
      </el-form-item>

      <el-form-item label="目標樓層" prop="floorId">
        <el-select v-model="formData.floorId" placeholder="請選擇啟用中的樓層" class="w-full">
          <el-option
            v-for="floor in activeFloors"
            :key="floor.id"
            :label="floor.name"
            :value="floor.id!"
          />
        </el-select>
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

defineOptions({ name: 'OrderFoodDeskFloorAssignDialog' })

const message = useMessage()
const emit = defineEmits(['success'])

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const mode = ref<'selected' | 'unassigned'>('selected')
const selectedDesks = ref<DeskApi.DeskVO[]>([])
const storeNameOptions = ref<string[]>(['總店'])
const activeFloors = ref<DeskFloorApi.DeskFloorVO[]>([])

const formData = reactive<{ storeName: string; floorId?: number }>({
  storeName: '總店',
  floorId: undefined
})

const formRules: FormRules = {
  storeName: [{ required: true, whitespace: true, message: '請選擇門店', trigger: 'change' }],
  floorId: [{ required: true, message: '請選擇目標樓層', trigger: 'change' }]
}

const clearFormValidate = async (props?: string | string[]) => {
  await nextTick()
  await nextTick()
  formRef.value?.clearValidate(props)
}

const loadFloors = async () => {
  formData.floorId = undefined
  await clearFormValidate(['floorId'])
  if (!formData.storeName?.trim()) {
    activeFloors.value = []
    return
  }
  activeFloors.value =
    (await DeskFloorApi.getDeskFloorList({
      storeName: formData.storeName.trim(),
      status: 1
    }).catch(() => [])) || []
  await clearFormValidate(['floorId'])
}

const open = async (desks: DeskApi.DeskVO[], defaultStoreName?: string) => {
  selectedDesks.value = desks || []
  const uniqueStores = Array.from(
    new Set(selectedDesks.value.map((d) => d.storeName?.trim()).filter(Boolean))
  ) as string[]
  if (uniqueStores.length > 1) {
    message.warning('批次指定樓層時，請僅勾選同一門店的桌號')
    return
  }

  const resolvedStore = uniqueStores[0] || defaultStoreName?.trim() || '總店'
  mode.value = selectedDesks.value.length > 0 ? 'selected' : 'unassigned'
  formData.storeName = resolvedStore
  formData.floorId = undefined
  activeFloors.value = []
  if (!storeNameOptions.value.includes(resolvedStore)) {
    storeNameOptions.value = Array.from(new Set(['總店', resolvedStore, ...storeNameOptions.value]))
  }
  dialogVisible.value = true

  formLoading.value = true
  try {
    const stores = (await CategoryApi.getStoreNameList().catch(() => [])) || []
    storeNameOptions.value = Array.from(new Set(['總店', resolvedStore, ...stores.filter(Boolean)]))
    await loadFloors()
  } finally {
    formLoading.value = false
    await clearFormValidate()
  }
}
defineExpose({ open })

const submitForm = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid || !formData.floorId) return

  formLoading.value = true
  try {
    const updated = await DeskApi.batchAssignDeskFloor({
      storeName: formData.storeName.trim(),
      floorId: formData.floorId,
      deskIds:
        mode.value === 'selected'
          ? selectedDesks.value.map((d) => d.id!).filter(Boolean)
          : undefined,
      assignAllUnassigned: mode.value === 'unassigned'
    })
    message.success(`已成功指定 ${updated} 筆桌號樓層`)
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}
</script>
