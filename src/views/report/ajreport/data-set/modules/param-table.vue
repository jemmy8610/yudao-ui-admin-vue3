<!-- 資料集查詢引數：參數列格 + JS 校驗規則彈窗 -->
<script lang="ts" setup>
import type { AjDataSetParam } from '@/api/report/ajreport/data-set'
import { verifyDataSetParam } from '@/api/report/ajreport/data-set'
import { checkPermi } from '@/utils/permission'
import { AJ_DATA_SET_PERMISSION } from '@/utils/constants'
import {
  AJ_EDITOR_MODE,
  AJ_PARAM_TYPE_OPTIONS,
  AJ_VALIDATION_RULE_TEMPLATE
} from '@/views/report/ajreport/utils'

import ScriptEditor from './script-editor.vue'

defineOptions({ name: 'ReportAjDataSetParamTable' })

/** 引數行：nameLocked 表示分頁引數名不可改，僅前端使用 */
type ParamRow = AjDataSetParam & { nameLocked?: boolean }

const props = defineProps<{
  setCode?: string // 資料集編碼，校驗規則時提交給指令碼
}>()
const params = defineModel<ParamRow[]>({ required: true }) // 引數列表，由父元件持有

const message = useMessage()

const hasScript = computed(() => checkPermi([AJ_DATA_SET_PERMISSION.SCRIPT])) // 有指令碼許可權才能新增、修改 JS 校驗規則

/**
 * 沒有指令碼許可權時，帶校驗規則的引數不能改名、改型別、刪除：後端按「引數名 + 規則 + 是否 sql 片段」比對指令碼，改了儲存會被拒。
 * 型別整體禁用，不單獨放行普通型別之間的切換，保持簡單
 */
function isRuleLocked(row: ParamRow) {
  return !hasScript.value && !!row.validationScript?.trim()
}

/** 新增引數 */
function addParam() {
  params.value.push({
    name: '',
    description: '',
    type: '',
    sampleValue: '',
    required: true,
    validationScript: '' // 預設空串，沒有指令碼許可權的使用者也能儲存純引數
  })
}

// ==================== JS 校驗規則 ====================

const ruleDialogVisible = ref(false)
const ruleScript = ref('')
const ruleRow = ref<ParamRow>()

/** 開啟引數校驗規則彈窗 */
function openRuleEditor(row: ParamRow) {
  ruleRow.value = row
  // 只讀使用者看到的就是庫裡的內容；可編輯時空規則給出初始模板（同源）
  ruleScript.value = row.validationScript || (hasScript.value ? AJ_VALIDATION_RULE_TEMPLATE : '')
  ruleDialogVisible.value = true
}

/** 確認引數校驗規則 */
function confirmRule() {
  if (ruleRow.value) {
    // 沒改動的初始模板等價於不校驗，存空串，避免每個引數都被當成帶指令碼
    ruleRow.value.validationScript =
      ruleScript.value.trim() === AJ_VALIDATION_RULE_TEMPLATE ? '' : ruleScript.value
  }
  ruleDialogVisible.value = false
}

/** 校驗：用示例值跑一遍 JS 規則（需要指令碼許可權） */
async function verifyRule(row: ParamRow, validationScript: string | undefined) {
  if (!validationScript || !validationScript.trim()) {
    message.warning('請先填寫校驗規則')
    return
  }
  // 同源：整行引數提交，指令碼里可以讀 data.sampleItem、data.paramName 等
  const { id: _id, nameLocked: _nameLocked, ...param } = row
  const result = await verifyDataSetParam({
    ...param,
    setCode: props.setCode,
    validationScript
  })
  // 只有 false、null 算不透過；空串等其他返回值是替換後的引數值，算透過
  if (result === false || result === null || result === undefined) {
    message.warning('當前示例值校驗不透過')
  } else {
    message.success('返回結果：' + result)
  }
}
</script>

<template>
  <ElButton type="primary" plain class="mb-10px" @click="addParam">
    <Icon icon="ep:plus" class="mr-5px" /> 新增引數
  </ElButton>
  <ElTable :data="params" border>
    <ElTableColumn label="序號" type="index" align="center" width="60" />
    <ElTableColumn label="引數名" align="center" min-width="130">
      <template #default="{ row }">
        <ElInput
          v-model="row.name"
          :disabled="row.nameLocked || isRuleLocked(row)"
          maxlength="50"
        />
      </template>
    </ElTableColumn>
    <ElTableColumn label="描述" align="center" min-width="130">
      <template #default="{ row }">
        <ElInput v-model="row.description" maxlength="100" />
      </template>
    </ElTableColumn>
    <ElTableColumn label="資料型別" align="center" min-width="110">
      <template #default="{ row }">
        <ElSelect
          v-model="row.type"
          :disabled="isRuleLocked(row)"
          filterable
          allow-create
          default-first-option
          clearable
        >
          <ElOption
            v-for="item in AJ_PARAM_TYPE_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </template>
    </ElTableColumn>
    <ElTableColumn label="示例值" align="center" min-width="130">
      <template #default="{ row }">
        <ElInput v-model="row.sampleValue" maxlength="1080" />
      </template>
    </ElTableColumn>
    <ElTableColumn label="是否必填" align="center" width="90">
      <template #default="{ row }">
        <ElCheckbox v-model="row.required" />
      </template>
    </ElTableColumn>
    <ElTableColumn label="校驗" align="center" width="190">
      <template #default="{ row }">
        <ElButton
          v-if="hasScript || row.validationScript"
          link
          type="primary"
          @click="openRuleEditor(row)"
        >
          {{ hasScript ? '校驗規則' : '檢視規則' }}
        </ElButton>
        <ElButton
          v-if="hasScript"
          link
          type="warning"
          :disabled="!row.validationScript"
          @click="verifyRule(row, row.validationScript)"
        >
          校驗
        </ElButton>
      </template>
    </ElTableColumn>
    <ElTableColumn label="操作" align="center" width="90">
      <template #default="{ row, $index }">
        <ElButton
          link
          type="danger"
          :disabled="isRuleLocked(row)"
          @click="params.splice($index, 1)"
        >
          刪除
        </ElButton>
      </template>
    </ElTableColumn>
  </ElTable>

  <!-- 引數的 JS 校驗規則 -->
  <ElDialog
    v-model="ruleDialogVisible"
    :title="hasScript ? '自定義高階規則' : '自定義高階規則（只讀）'"
    width="60%"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
  >
    <ScriptEditor
      v-model="ruleScript"
      :mode="AJ_EDITOR_MODE.JAVASCRIPT"
      height="360px"
      :readonly="!hasScript"
    />
    <template #footer>
      <ElButton v-if="hasScript" type="warning" @click="verifyRule(ruleRow!, ruleScript)">
        測試
      </ElButton>
      <ElButton v-if="hasScript" type="primary" @click="confirmRule">保 存</ElButton>
      <ElButton @click="ruleDialogVisible = false">{{ hasScript ? '取 消' : '關 閉' }}</ElButton>
    </template>
  </ElDialog>
</template>
