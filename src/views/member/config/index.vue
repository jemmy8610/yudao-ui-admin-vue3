<template>
  <doc-alert title="會員手冊（功能開啟）" url="https://doc.iocoder.cn/member/build/" />

  <ContentWrap>
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <el-form-item label="hideId" v-show="false">
        <el-input v-model="formData.id" />
      </el-form-item>

      <el-tabs>
        <el-tab-pane label="積分">
          <el-form-item label="積分抵扣" prop="pointTradeDeductEnable">
            <el-switch v-model="formData.pointTradeDeductEnable" style="user-select: none" />
            <el-text class="w-full" size="small" type="info">下單積分是否抵用訂單金額</el-text>
          </el-form-item>
          <el-form-item label="積分抵扣" prop="pointTradeDeductUnitPrice">
            <el-input-number
              v-model="computedPointTradeDeductUnitPrice"
              placeholder="請輸入積分抵扣金額"
              :precision="2"
            />
            <el-text class="w-full" size="small" type="info">
              積分抵用比例(1 積分抵多少金額)，單位：元
            </el-text>
          </el-form-item>
          <el-form-item label="積分抵扣最大值" prop="pointTradeDeductMaxPrice">
            <el-input-number
              v-model="formData.pointTradeDeductMaxPrice"
              placeholder="請輸入積分抵扣最大值"
            />
            <el-text class="w-full" size="small" type="info">
              單次下單積分使用上限，0 不限制
            </el-text>
          </el-form-item>
          <el-form-item label="1 元贈送多少分" prop="pointTradeGivePoint">
            <el-input-number
              v-model="formData.pointTradeGivePoint"
              placeholder="請輸入 1 元贈送多少積分"
            />
            <el-text class="w-full" size="small" type="info">
              下單支付金額按比例贈送積分（實際支付 1 元贈送多少積分）
            </el-text>
          </el-form-item>
        </el-tab-pane>
      </el-tabs>

      <el-form-item>
        <el-button type="primary" @click="onSubmit">儲存</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>
</template>
<script lang="ts" setup>
import * as ConfigApi from '@/api/member/config'

defineOptions({ name: 'MemberConfig' })

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息彈窗

const dialogVisible = ref(false) // 彈窗的是否展示
const formLoading = ref(false) // 表單的載入中：1）修改時的資料載入；2）提交的按鈕禁用
const formData = ref<ConfigApi.ConfigVO>({
  id: undefined,
  pointTradeDeductEnable: true,
  pointTradeDeductUnitPrice: 0,
  pointTradeDeductMaxPrice: 0,
  pointTradeGivePoint: 0
})

// 建立一個計算屬性，用於將 pointTradeDeductUnitPrice 顯示為帶兩位小數的形式
const computedPointTradeDeductUnitPrice = computed({
  get: () => formData.value.pointTradeDeductUnitPrice / 100,
  set: (newValue?: number) => {
    formData.value.pointTradeDeductUnitPrice = Math.round((newValue ?? 0) * 100)
  }
})

const formRules = reactive({})
const formRef = ref() // 表單 Ref

/** 修改積分配置 */
const onSubmit = async () => {
  // 驗證表單
  if (!formRef) return
  const valid = await formRef.value.validate()
  if (!valid) return
  // 提交請求
  formLoading.value = true
  try {
    const data = formData.value
    await ConfigApi.saveConfig(data)
    message.success(t('common.updateSuccess'))
    dialogVisible.value = false
  } finally {
    formLoading.value = false
  }
}

/** 獲得積分配置 */
const getConfig = async () => {
  try {
    const data = await ConfigApi.getConfig()
    if (data === null) {
      return
    }
    formData.value = data
  } finally {
  }
}

onMounted(() => {
  getConfig()
})
</script>
