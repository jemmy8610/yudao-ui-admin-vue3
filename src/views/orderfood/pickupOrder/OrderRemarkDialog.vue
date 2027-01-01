<template>
  <Dialog v-model="dialogVisible" title="訂單備註" width="520px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="88px"
    >
      <el-form-item v-if="orderNo" label="訂單號">
        <span class="text-[var(--el-text-color-regular)]">{{ orderNo }}</span>
      </el-form-item>
      <el-form-item label="訂單備註" prop="remark">
        <el-input
          v-model="formData.remark"
          :rows="4"
          maxlength="500"
          placeholder="請輸入訂單備註內容"
          show-word-limit
          type="textarea"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :loading="formLoading" type="primary" @click="submitForm">確 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import * as PickupOrderApi from '@/api/orderfood/pickupOrder'

defineOptions({ name: 'OrderFoodPickupOrderRemarkDialog' })

const message = useMessage()
const emit = defineEmits(['success'])

const dialogVisible = ref(false)
const formLoading = ref(false)
const orderNo = ref('')
const formRef = ref<FormInstance>()

const formData = reactive<PickupOrderApi.PickupOrderRemarkReqVO>({
  id: 0,
  remark: ''
})

const formRules = reactive<FormRules>({
  remark: [{ max: 500, message: '備註長度不可超過 500 字', trigger: 'blur' }]
})

/** 開啟彈窗 */
const open = (order: { id: number; orderNo?: string; remark?: string }) => {
  formData.id = order.id
  formData.remark = order.remark || ''
  orderNo.value = order.orderNo || ''
  dialogVisible.value = true
  nextTick(() => {
    formRef.value?.clearValidate()
  })
}

/** 提交備註 */
const submitForm = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  formLoading.value = true
  try {
    await PickupOrderApi.updateOrderRemark({
      id: formData.id,
      remark: formData.remark.trim()
    })
    message.success('訂單備註更新成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

defineExpose({ open })
</script>
