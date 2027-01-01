<!-- 資料集資料轉換：轉換流程 + JS/Java 指令碼彈窗 + 字典翻譯彈窗 -->
<script lang="ts" setup>
import type { AjDataSetTransform } from '@/api/report/ajreport/data-set'
import { checkPermi } from '@/utils/permission'
import {
  AJ_DATA_SET_PERMISSION,
  AJ_SCRIPT_TRANSFORM_TYPES,
  AJ_TRANSFORM_STAGE,
  AJ_TRANSFORM_TYPE,
  DICT_TYPE
} from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'
import {
  AJ_GROOVY_TRANSFORM_TEMPLATE,
  AJ_JS_TRANSFORM_TEMPLATE,
  AJ_SCRIPT_TRANSFORM_EDITOR
} from '@/views/report/ajreport/utils'

import ScriptEditor from './script-editor.vue'

defineOptions({ name: 'ReportAjDataSetTransformList' })

/** 轉換行：key 僅用於列表渲染，提交時去掉 */
type TransformRow = AjDataSetTransform & { key: number }

const transforms = defineModel<TransformRow[]>({ required: true }) // 轉換列表，由父元件持有

const message = useMessage()

const hasScript = computed(() => checkPermi([AJ_DATA_SET_PERMISSION.SCRIPT])) // 有指令碼許可權才能新增、修改、刪除 JS/Groovy 轉換

/** 是否 JS、Groovy 指令碼轉換 */
function isScriptTransform(item: AjDataSetTransform) {
  return AJ_SCRIPT_TRANSFORM_TYPES.includes(item.type)
}

/** 沒有指令碼許可權時，已有的指令碼轉換不能改型別、改內容、刪除 */
function canEditTransform(item: TransformRow) {
  return hasScript.value || !isScriptTransform(item)
}

/**
 * 沒有指令碼許可權時，轉換鏈裡有指令碼轉換就不能增刪轉換：dict 的增刪會改變指令碼的輸入或輸出，後端按指令碼鏈變化拒絕。
 * 只有 dict 的鏈不受限
 */
const chainLocked = computed(() => !hasScript.value && transforms.value.some(isScriptTransform))

/** 能否刪除轉換 */
function canRemoveTransform(item: TransformRow) {
  return canEditTransform(item) && !chainLocked.value
}

/** 是否前置轉換 */
function isBeforeStage(item?: AjDataSetTransform) {
  return item?.stage === AJ_TRANSFORM_STAGE.BEFORE
}

/**
 * 沒有指令碼許可權時不提供指令碼型別；已有的指令碼轉換保留自己的型別以便顯示。
 * 前置處理只支援 JS、Groovy 指令碼，不提供 dict
 */
function getTransformTypeOptions(item: TransformRow) {
  return getStringDictOptions(DICT_TYPE.REPORT_AJ_DATA_SET_TRANSFORM_TYPE).filter((option) => {
    if (isBeforeStage(item) && !AJ_SCRIPT_TRANSFORM_TYPES.includes(option.value)) {
      return false
    }
    return (
      hasScript.value ||
      !AJ_SCRIPT_TRANSFORM_TYPES.includes(option.value) ||
      option.value === item.type
    )
  })
}

/** 新增資料轉換 */
function addTransform() {
  // key 取當前最大值 + 1，與父元件回填時生成的 key 不衝突
  const key = transforms.value.reduce((max, item) => Math.max(max, item.key), 0) + 1
  transforms.value.push({ key, type: '', transformScript: '', stage: AJ_TRANSFORM_STAGE.AFTER })
}

/** 切換階段：改成前置時，不是指令碼的型別（dict）清空，需重新選 JS 或 Groovy */
function handleStageChange(item: TransformRow, stage: string) {
  item.stage =
    stage === AJ_TRANSFORM_STAGE.BEFORE ? AJ_TRANSFORM_STAGE.BEFORE : AJ_TRANSFORM_STAGE.AFTER
  if (isBeforeStage(item) && item.type && !isScriptTransform(item)) {
    item.type = ''
    item.transformScript = ''
  }
}

/** 切換型別：換成該型別的初始內容 */
function handleTransformTypeChange(item: TransformRow) {
  switch (item.type) {
    case AJ_TRANSFORM_TYPE.JS:
      item.transformScript = AJ_JS_TRANSFORM_TEMPLATE
      break
    case AJ_TRANSFORM_TYPE.GROOVY:
      item.transformScript = AJ_GROOVY_TRANSFORM_TEMPLATE
      break
    default:
      item.transformScript = ''
  }
}

/** 排序：沒有指令碼許可權時不和指令碼轉換互換位置（會改變指令碼鏈）；兩個 dict 互換不影響指令碼，允許 */
function canMoveTransform(index: number, offset: number) {
  const target = index + offset
  if (target < 0 || target >= transforms.value.length) {
    return false
  }
  if (hasScript.value) {
    return true
  }
  return !isScriptTransform(transforms.value[index]) && !isScriptTransform(transforms.value[target])
}

/** 調整資料轉換的順序 */
function moveTransform(index: number, offset: number) {
  const list = transforms.value
  const [item] = list.splice(index, 1)
  list.splice(index + offset, 0, item)
}

const editingTransform = ref<TransformRow>()

/** 開啟資料轉換的編輯彈窗 */
function openTransformEditor(item: TransformRow) {
  editingTransform.value = item
  if (isScriptTransform(item)) {
    scriptEditorValue.value =
      item.transformScript ||
      (item.type === AJ_TRANSFORM_TYPE.JS ? AJ_JS_TRANSFORM_TEMPLATE : AJ_GROOVY_TRANSFORM_TEMPLATE)
    scriptDialogVisible.value = true
  } else if (item.type === AJ_TRANSFORM_TYPE.DICT) {
    dictRows.value = parseDict(item.transformScript)
    dictDialogVisible.value = true
  }
}

// ==================== JS / Groovy 指令碼 ====================

const scriptDialogVisible = ref(false)
const scriptEditorValue = ref('')
const scriptEditor = computed(
  () =>
    AJ_SCRIPT_TRANSFORM_EDITOR[editingTransform.value?.type ?? ''] ??
    AJ_SCRIPT_TRANSFORM_EDITOR[AJ_TRANSFORM_TYPE.JS]
)
const scriptDialogTitle = computed(
  () =>
    `${isBeforeStage(editingTransform.value) ? '前置處理' : '後置轉換'} - ${scriptEditor.value.title}`
)
const scriptStageTip = computed(() =>
  isBeforeStage(editingTransform.value)
    ? '前置處理：查詢前執行，data 只有 1 行，即本次查詢引數（{引數名: 值}）；返回結果的第 1 行作為新的查詢引數，值只能是字串、數字、布林或它們的陣列，仍按值繫結，不能改寫 loginUserId 等登入使用者變數。'
    : '後置轉換：查詢後執行，data 是查詢結果的資料行；返回的資料行交給下一個轉換或作為資料集結果。'
) // 前置、後置的入參與返回值不同，彈窗內提示

/** 確認轉換指令碼 */
function confirmScript() {
  if (editingTransform.value) {
    editingTransform.value.transformScript = scriptEditorValue.value
  }
  scriptDialogVisible.value = false
}

// ==================== 字典翻譯：{欄位: {鍵: 顯示值}} ====================

interface DictItem {
  name: string
  value: string
}
interface DictField {
  name: string
  children: DictItem[]
}
const dictDialogVisible = ref(false)
const dictRows = ref<DictField[]>([])

/** 建立字典項 */
function newDictItem(): DictItem {
  return { name: '', value: '' }
}

/** 建立字典欄位 */
function newDictField(): DictField {
  return { name: '', children: [newDictItem()] }
}

function isPlainObject(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** 解析字典配置：根和欄位的對映都必須是 JSON 物件，否則按空配置；空對映保留一行可編輯項 */
function parseDict(dictConfig: string | undefined): DictField[] {
  if (!dictConfig) {
    return [newDictField()]
  }
  try {
    const obj = JSON.parse(dictConfig)
    if (!isPlainObject(obj)) {
      message.error('字典配置不是 JSON 物件，已按空配置開啟')
      return [newDictField()]
    }
    const fields = Object.keys(obj).map((name) => {
      const valid = isPlainObject(obj[name])
      if (!valid && obj[name] !== null) {
        message.error(`欄位 ${name} 的對映不是 JSON 物件，已按空對映開啟`)
      }
      const mapping = valid ? obj[name] : {}
      const children = Object.keys(mapping).map((key) => ({
        name: key,
        value: String(mapping[key] ?? '')
      }))
      return { name, children: children.length ? children : [newDictItem()] }
    })
    return fields.length ? fields : [newDictField()]
  } catch {
    message.error('字典配置不是合法的 JSON，已按空配置開啟')
    return [newDictField()]
  }
}

/** 確認字典配置 */
function confirmDict() {
  // 用無原型物件和 Set：toString、constructor、__proto__ 等都是合法的欄位名、鍵，不能和 Object 原型上的屬性混淆
  const result: Record<string, Record<string, string>> = Object.create(null)
  const names = new Set<string>()
  for (const field of dictRows.value) {
    const name = field.name.trim()
    if (!name) {
      continue
    }
    if (names.has(name)) {
      message.error(`欄位名重複：${name}`)
      return
    }
    names.add(name)
    const mapping: Record<string, string> = Object.create(null)
    for (const item of field.children) {
      if (item.name === '' && item.value === '') {
        continue
      }
      mapping[item.name] = item.value
    }
    result[name] = mapping
  }
  if (!names.size) {
    message.error('請至少配置一個欄位')
    return
  }
  if (editingTransform.value) {
    editingTransform.value.transformScript = JSON.stringify(result)
  }
  dictDialogVisible.value = false
}
</script>

<template>
  <div
    class="flex flex-wrap items-center gap-y-12px p-12px border border-solid border-[var(--el-border-color)] rounded-4px"
  >
    <template v-for="(item, index) in transforms" :key="item.key">
      <div
        class="flex flex-col items-center gap-4px px-12px py-8px rounded-4px bg-[var(--el-color-primary-light-9)] border border-solid border-[var(--el-color-primary-light-7)]"
      >
        <span class="text-12px text-[var(--el-text-color-secondary)]">{{ index + 1 }}</span>
        <ElSelect
          :model-value="item.stage || AJ_TRANSFORM_STAGE.AFTER"
          class="!w-130px"
          :disabled="!canEditTransform(item)"
          @update:model-value="(stage: string) => handleStageChange(item, stage)"
        >
          <ElOption
            label="前置處理"
            :value="AJ_TRANSFORM_STAGE.BEFORE"
            :disabled="!hasScript || item.type === AJ_TRANSFORM_TYPE.DICT"
          />
          <ElOption label="後置轉換" :value="AJ_TRANSFORM_STAGE.AFTER" />
        </ElSelect>
        <ElSelect
          v-model="item.type"
          class="!w-130px"
          placeholder="轉換型別"
          :disabled="!canEditTransform(item)"
          @change="handleTransformTypeChange(item)"
        >
          <ElOption
            v-for="option in getTransformTypeOptions(item)"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </ElSelect>
        <div class="flex items-center">
          <ElButton link type="primary" :disabled="!item.type" @click="openTransformEditor(item)">
            {{ canEditTransform(item) ? '編輯' : '檢視' }}
          </ElButton>
          <ElButton link :disabled="!canMoveTransform(index, -1)" @click="moveTransform(index, -1)">
            <Icon icon="ep:arrow-left" />
          </ElButton>
          <ElButton link :disabled="!canMoveTransform(index, 1)" @click="moveTransform(index, 1)">
            <Icon icon="ep:arrow-right" />
          </ElButton>
          <ElButton
            link
            type="danger"
            :disabled="!canRemoveTransform(item)"
            @click="transforms.splice(index, 1)"
          >
            <Icon icon="ep:delete" />
          </ElButton>
        </div>
      </div>
      <Icon icon="ep:right" class="mx-8px text-[var(--el-text-color-secondary)]" />
    </template>
    <ElButton type="success" plain :disabled="chainLocked" @click="addTransform">
      <Icon icon="ep:plus" class="mr-5px" /> 新增轉換
    </ElButton>
  </div>
  <div v-if="!hasScript" class="mt-8px text-12px text-[var(--el-text-color-secondary)]">
    沒有指令碼許可權（report:aj:data-set:script）：JS、Java
    指令碼只能檢視，不能新增、修改（含執行階段）、刪除；含指令碼的轉換鏈也不能增刪、調整與指令碼之間的順序；前置處理只能是指令碼。
  </div>

  <!-- 資料轉換：JS / Java 指令碼 -->
  <ElDialog
    v-model="scriptDialogVisible"
    :title="scriptDialogTitle"
    width="60%"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
  >
    <ElAlert :closable="false" type="info" class="mb-8px" :title="scriptStageTip" />
    <ScriptEditor
      v-model="scriptEditorValue"
      :mode="scriptEditor.mode"
      height="420px"
      :readonly="!hasScript"
    />
    <template #footer>
      <ElButton v-if="hasScript" type="primary" @click="confirmScript">保 存</ElButton>
      <ElButton @click="scriptDialogVisible = false">
        {{ hasScript ? '取 消' : '關 閉' }}
      </ElButton>
    </template>
  </ElDialog>

  <!-- 資料轉換：字典翻譯，{欄位: {鍵: 顯示值}} -->
  <ElDialog
    v-model="dictDialogVisible"
    title="字典翻譯"
    width="60%"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
  >
    <div v-for="(field, fieldIndex) in dictRows" :key="fieldIndex" class="mb-16px">
      <div class="flex items-center mb-8px">
        <label>欄位名：</label>
        <ElInput v-model="field.name" class="!w-260px" placeholder="結果集中的欄位名" />
        <ElButton type="danger" plain class="ml-10px" @click="dictRows.splice(fieldIndex, 1)">
          <Icon icon="ep:delete" />
        </ElButton>
      </div>
      <ElTable :data="field.children" border>
        <ElTableColumn label="鍵" min-width="160">
          <template #default="{ row }">
            <ElInput v-model="row.name" />
          </template>
        </ElTableColumn>
        <ElTableColumn label="顯示值" min-width="160">
          <template #default="{ row }">
            <ElInput v-model="row.value" />
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="110" align="center">
          <template #default="{ $index }">
            <ElButton
              link
              type="success"
              @click="field.children.splice($index + 1, 0, newDictItem())"
            >
              <Icon icon="ep:plus" />
            </ElButton>
            <ElButton
              link
              type="danger"
              :disabled="field.children.length <= 1"
              @click="field.children.splice($index, 1)"
            >
              <Icon icon="ep:delete" />
            </ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
    </div>
    <ElButton type="success" plain @click="dictRows.push(newDictField())">
      <Icon icon="ep:plus" class="mr-5px" /> 新增欄位
    </ElButton>
    <template #footer>
      <ElButton type="primary" @click="confirmDict">保 存</ElButton>
      <ElButton @click="dictDialogVisible = false">取 消</ElButton>
    </template>
  </ElDialog>
</template>
