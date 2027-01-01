<template>
  <Dialog v-model="dialogVisible" title="樓層管理" width="760px">
    <el-alert :closable="false" type="info" show-icon class="mb-14px">
      <template #default>
        <div class="text-13px leading-5">
          門店只要有<strong>啟用中</strong>的樓層，桌號管理便會自動顯示樓層頁籤與欄位；若無啟用中樓層則自動隱藏，無需額外開關。刪除樓層前需先將該樓層底下的桌號移轉。
        </div>
      </template>
    </el-alert>

    <!-- 門店切換 + 新增/編輯表單 -->
    <div class="mb-14px rounded border border-[var(--el-border-color-lighter)] bg-[var(--el-fill-color-blank)] p-12px">
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        :validate-on-rule-change="false"
        :inline="true"
        class="-mb-14px"
      >
        <el-form-item label="門店" prop="storeName">
          <el-select
            v-model="formData.storeName"
            placeholder="請選擇門店"
            filterable
            allow-create
            default-first-option
            class="!w-150px"
            :disabled="Boolean(formData.id)"
            @change="handleStoreSwitch"
          >
            <el-option v-for="store in storeNameOptions" :key="store" :label="store" :value="store" />
          </el-select>
        </el-form-item>

        <el-form-item label="樓層名稱" prop="name">
          <el-input
            v-model="formData.name"
            placeholder="如 1F、2F、B1"
            maxlength="50"
            class="!w-140px"
          />
        </el-form-item>

        <el-form-item label="排序" prop="sortOrder">
          <el-input-number
            v-model="formData.sortOrder"
            :min="0"
            :max="99999"
            controls-position="right"
            class="!w-105px"
          />
        </el-form-item>

        <el-form-item label="狀態" prop="status">
          <el-select v-model="formData.status" class="!w-92px">
            <el-option label="啟用" :value="1" />
            <el-option label="停用" :value="0" />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="submitting" @click="submitFloor">
            {{ formData.id ? '儲存修改' : '新增樓層' }}
          </el-button>
          <el-button v-if="formData.id" @click="cancelEdit">取消編輯</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 樓層列表 -->
    <el-table v-loading="loading" :data="floorList" row-key="id" stripe max-height="360">
      <el-table-column label="門店" prop="storeName" align="center" width="120" />
      <el-table-column label="樓層名稱" prop="name" align="center" min-width="120" />
      <el-table-column label="排序" prop="sortOrder" align="center" width="80" />
      <el-table-column label="桌號數" prop="deskCount" align="center" width="90">
        <template #default="{ row }">
          <el-tag size="small" type="info">{{ row.deskCount ?? 0 }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="狀態" prop="status" align="center" width="95">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
            {{ row.status === 1 ? '啟用' : '停用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="140">
        <template #default="{ row }">
          <el-button link type="primary" @click="startEdit(row)">編輯</el-button>
          <el-button link type="danger" @click="handleDelete(row)">刪除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <template #footer>
      <el-button @click="dialogVisible = false">關 閉</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import * as CategoryApi from '@/api/orderfood/category'
import * as DeskFloorApi from '@/api/orderfood/deskFloor'

defineOptions({ name: 'OrderFoodDeskFloorDialog' })

const message = useMessage()
const emit = defineEmits(['changed'])

const dialogVisible = ref(false)
const loading = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()
const storeNameOptions = ref<string[]>(['總店'])
const floorList = ref<DeskFloorApi.DeskFloorVO[]>([])

const formData = reactive<DeskFloorApi.DeskFloorVO>({
  id: undefined,
  storeName: '總店',
  name: '',
  sortOrder: 0,
  status: 1
})

const formRules: FormRules = {
  storeName: [{ required: true, whitespace: true, message: '請選擇門店', trigger: 'change' }],
  name: [{ required: true, whitespace: true, message: '請輸入樓層名稱', trigger: 'blur' }]
}

const clearFormValidate = async (props?: string | string[]) => {
  await nextTick()
  await nextTick()
  formRef.value?.clearValidate(props)
}

const loadFloors = async () => {
  loading.value = true
  try {
    floorList.value =
      (await DeskFloorApi.getDeskFloorList({
        storeName: formData.storeName?.trim() || '總店'
      })) || []
  } finally {
    loading.value = false
  }
}

const handleStoreSwitch = async () => {
  formData.id = undefined
  formData.name = ''
  formData.sortOrder = 0
  formData.status = 1
  await clearFormValidate()
  await loadFloors()
}

const open = async (defaultStoreName?: string) => {
  const initialStore = defaultStoreName?.trim() || '總店'
  formData.id = undefined
  formData.storeName = initialStore
  formData.name = ''
  formData.sortOrder = 0
  formData.status = 1
  if (!storeNameOptions.value.includes(initialStore)) {
    storeNameOptions.value = Array.from(new Set(['總店', initialStore, ...storeNameOptions.value]))
  }
  dialogVisible.value = true
  try {
    const stores = (await CategoryApi.getStoreNameList().catch(() => [])) || []
    storeNameOptions.value = Array.from(new Set(['總店', initialStore, ...stores.filter(Boolean)]))
    await loadFloors()
  } finally {
    await clearFormValidate()
  }
}
defineExpose({ open })

const startEdit = async (row: DeskFloorApi.DeskFloorVO) => {
  formData.id = row.id
  formData.storeName = row.storeName
  formData.name = row.name
  formData.sortOrder = row.sortOrder ?? 0
  formData.status = row.status ?? 1
  await clearFormValidate()
}

const cancelEdit = async () => {
  formData.id = undefined
  formData.name = ''
  formData.sortOrder = 0
  formData.status = 1
  await clearFormValidate()
}

const submitFloor = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    const payload: DeskFloorApi.DeskFloorVO = {
      id: formData.id,
      storeName: formData.storeName?.trim() || '總店',
      name: formData.name.trim(),
      sortOrder: formData.sortOrder ?? 0,
      status: formData.status ?? 1
    }
    if (formData.id) {
      await DeskFloorApi.updateDeskFloor(payload)
      message.success('樓層已更新')
    } else {
      await DeskFloorApi.createDeskFloor(payload)
      message.success('樓層已新增')
    }
    await cancelEdit()
    await loadFloors()
    emit('changed')
  } finally {
    submitting.value = false
  }
}

const handleDelete = async (row: DeskFloorApi.DeskFloorVO) => {
  if (!row.id) return
  try {
    await message.delConfirm(`確定要刪除樓層「${row.name}」嗎？`)
    await DeskFloorApi.deleteDeskFloor(row.id)
    message.success('樓層已刪除')
    if (formData.id === row.id) await cancelEdit()
    await loadFloors()
    emit('changed')
  } catch {}
}
</script>
