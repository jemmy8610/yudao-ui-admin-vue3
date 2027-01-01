<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="680px" scroll max-height="68vh">
    <div class="pr-4px">
      <el-form
        ref="formRef"
        v-loading="formLoading"
        :model="formData"
        :rules="formRules"
        label-width="90px"
      >
      <el-form-item label="規格名稱" prop="ruleName">
        <el-input
          v-model="formData.ruleName"
          placeholder="請輸入規格範本名稱，例如：飲品客製規格"
          maxlength="64"
          show-word-limit
        />
      </el-form-item>

      <el-form-item label="規格屬性" prop="ruleValue">
        <div class="w-full space-y-12px">
          <!-- 現有規格組列表 -->
          <div
            v-for="(group, groupIdx) in formData.ruleValue"
            :key="groupIdx"
            class="border border-solid border-[var(--el-border-color)] rounded-6px p-12px bg-[var(--el-fill-color-blank)]"
          >
            <div class="mb-10px flex items-center justify-between">
              <div class="flex items-center gap-6px">
                <span class="font-600 text-14px text-[var(--el-text-color-primary)]">
                  {{ group.value }}
                </span>
                <span class="text-12px text-[var(--el-text-color-secondary)]">
                  ({{ group.detail.length }} 項)
                </span>
              </div>
              <el-button
                link
                type="danger"
                @click="removeSpecGroup(groupIdx)"
                title="刪除此規格組"
              >
                <Icon icon="ep:delete" />
              </el-button>
            </div>

            <div class="flex flex-wrap items-center gap-8px">
              <el-tag
                v-for="(val, valIdx) in group.detail"
                :key="valIdx"
                closable
                effect="plain"
                @close="removeAttrValue(groupIdx, valIdx)"
              >
                {{ val }}
              </el-tag>
              <div class="inline-flex items-center gap-6px">
                <el-input
                  v-model="attrValueInputs[groupIdx]"
                  size="small"
                  placeholder="請輸入屬性值"
                  class="!w-140px"
                  @keyup.enter="addAttrValue(groupIdx)"
                />
                <el-button size="small" type="primary" plain @click="addAttrValue(groupIdx)">
                  新增
                </el-button>
              </div>
            </div>
          </div>

          <!-- 新增規格組內聯表單 -->
          <div
            v-if="showAddGroup"
            class="border border-dashed border-[var(--el-color-primary)] rounded-6px p-12px bg-[var(--el-fill-color-light)]"
          >
            <div class="grid grid-cols-1 gap-10px sm:grid-cols-2">
              <div>
                <div class="mb-4px text-12px text-[var(--el-text-color-secondary)]">規格名</div>
                <el-input
                  v-model="newGroup.value"
                  placeholder="例如：甜度"
                  @keyup.enter="confirmAddGroup"
                />
              </div>
              <div>
                <div class="mb-4px text-12px text-[var(--el-text-color-secondary)]">規格值</div>
                <el-input
                  v-model="newGroup.detailText"
                  placeholder="例如：全糖,微糖（可逗號分隔）"
                  @keyup.enter="confirmAddGroup"
                />
              </div>
            </div>
            <div class="mt-10px flex justify-end gap-8px">
              <el-button size="small" @click="cancelAddGroup">取消</el-button>
              <el-button size="small" type="primary" @click="confirmAddGroup">確定</el-button>
            </div>
          </div>

          <div>
            <el-button v-if="!showAddGroup" type="primary" plain @click="openAddGroup">
              <Icon icon="ep:plus" class="mr-5px" /> 新增規格組
            </el-button>
          </div>
        </div>
      </el-form-item>
      </el-form>
    </div>

    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" :loading="formLoading" @click="submitForm">確定</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import * as SpecRuleApi from '@/api/orderfood/specRule'

defineOptions({ name: 'OrderFoodSpecRuleForm' })

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formType = ref<'create' | 'update'>('create')
const formRef = ref<FormInstance>()

const formData = ref<SpecRuleApi.SpecRuleVO>({
  id: undefined,
  ruleName: '',
  ruleValue: []
})

// 每個規格組對應的屬性值輸入框
const attrValueInputs = ref<string[]>([])

// 新增規格組內聯列狀態
const showAddGroup = ref(false)
const newGroup = reactive({
  value: '',
  detailText: ''
})

const formRules = reactive<FormRules>({
  ruleName: [{ required: true, message: '請輸入規格名稱', trigger: 'blur' }]
})

/** 開啟表單彈窗 */
const open = async (type: 'create' | 'update', id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = type === 'create' ? '新增商品規格' : '編輯商品規格'
  formType.value = type
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      const data = await SpecRuleApi.getSpecRule(id)
      const clonedValues = (data.ruleValue || []).map((item) => ({
        value: item.value,
        detail: [...(item.detail || [])]
      }))
      formData.value = {
        id: data.id,
        ruleName: data.ruleName || '',
        ruleValue: clonedValues
      }
      attrValueInputs.value = clonedValues.map(() => '')
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open })

/** 展開新增規格組 */
const openAddGroup = () => {
  newGroup.value = ''
  newGroup.detailText = ''
  showAddGroup.value = true
}

/** 取消新增規格組 */
const cancelAddGroup = () => {
  showAddGroup.value = false
  newGroup.value = ''
  newGroup.detailText = ''
}

/** 確認新增規格組 */
const confirmAddGroup = () => {
  const groupName = newGroup.value.trim()
  if (!groupName) {
    message.warning('請輸入規格名')
    return
  }
  if (formData.value.ruleValue.some((g) => g.value === groupName)) {
    message.warning(`規格名「${groupName}」已存在`)
    return
  }
  const values = newGroup.detailText
    .split(/[,，]/)
    .map((v) => v.trim())
    .filter(Boolean)
  const uniqueValues = Array.from(new Set(values))
  if (uniqueValues.length === 0) {
    message.warning('請輸入至少一個規格值')
    return
  }
  formData.value.ruleValue.push({
    value: groupName,
    detail: uniqueValues
  })
  attrValueInputs.value.push('')
  cancelAddGroup()
}

/** 刪除整個規格組 */
const removeSpecGroup = (groupIdx: number) => {
  formData.value.ruleValue.splice(groupIdx, 1)
  attrValueInputs.value.splice(groupIdx, 1)
}

/** 新增屬性值到指定規格組 */
const addAttrValue = (groupIdx: number) => {
  const raw = (attrValueInputs.value[groupIdx] || '').trim()
  if (!raw) {
    message.warning('請輸入屬性值')
    return
  }
  const group = formData.value.ruleValue[groupIdx]
  if (!group) return

  const parts = raw
    .split(/[,，]/)
    .map((v) => v.trim())
    .filter(Boolean)
  let added = 0
  for (const val of parts) {
    if (!group.detail.includes(val)) {
      group.detail.push(val)
      added++
    }
  }
  if (added === 0) {
    message.warning('該屬性值已存在')
    return
  }
  attrValueInputs.value[groupIdx] = ''
}

/** 移除指定規格組的屬性值 */
const removeAttrValue = (groupIdx: number, valIdx: number) => {
  const group = formData.value.ruleValue[groupIdx]
  if (!group) return
  group.detail.splice(valIdx, 1)
}

const emit = defineEmits(['success'])

/** 提交表單 */
const submitForm = async () => {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  if (!formData.value.ruleValue.length) {
    message.warning('請至少新增一組規格屬性')
    return
  }
  const emptyGroup = formData.value.ruleValue.find((g) => !g.detail || g.detail.length === 0)
  if (emptyGroup) {
    message.warning(`規格「${emptyGroup.value}」至少需要一個屬性值`)
    return
  }

  formLoading.value = true
  try {
    const payload: SpecRuleApi.SpecRuleVO = {
      id: formData.value.id,
      ruleName: formData.value.ruleName.trim(),
      ruleValue: formData.value.ruleValue.map((g) => ({
        value: g.value.trim(),
        detail: g.detail.map((d) => d.trim()).filter(Boolean)
      }))
    }
    if (formType.value === 'create') {
      await SpecRuleApi.createSpecRule(payload)
      message.success(t('common.createSuccess'))
    } else {
      await SpecRuleApi.updateSpecRule(payload)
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
  formData.value = {
    id: undefined,
    ruleName: '',
    ruleValue: []
  }
  attrValueInputs.value = []
  cancelAddGroup()
  formRef.value?.resetFields()
}
</script>
