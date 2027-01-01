<!-- 表格列編輯（複雜列）：多行表頭，每列的標題、欄位、寬度、對齊、合併與單元格型別、底部聚合等允許屬性；改完整體寫回表格 -->
<script lang="ts" setup>
import { PRINT_OPTION_CATALOG } from '../option-catalog'
import OptionEditor from './option-editor.vue'
import { COLUMN_KEYS } from '../../runtime/template-safety'

defineOptions({ name: 'PrintColumnsEditor' })

const props = defineProps<{
  columns: any[][]
  fieldOptions: { label: string; value: string }[]
}>()
const emit = defineEmits<{ change: [columns: any[][]] }>()

const catalog = PRINT_OPTION_CATALOG
const COLUMN_OPTION_KEYS = [...COLUMN_KEYS].filter(
  (key) => !['title', 'field', 'width'].includes(key) && catalog[key]
) // 列屬性：允許清單裡除標題、欄位、寬度外、目錄裡有的

const rows = ref<any[][]>([])
const expanded = ref<string[]>([])

/** 外部列變化（切換選中、撤銷）時重建本地副本，編輯不直接改 props */
watch(
  () => props.columns,
  (columns) => {
    rows.value = JSON.parse(JSON.stringify(columns?.length ? columns : [[]]))
  },
  { immediate: true, deep: true }
)

/** 提交整份列；欄位清空即未繫結，去掉 field 鍵（後端不接受空欄位） */
function commit() {
  const columns = JSON.parse(JSON.stringify(rows.value)) as any[][]
  columns.forEach((row) =>
    row.forEach((column) => {
      if (!column.field) {
        delete column.field
      }
    })
  )
  emit('change', columns)
}

/** 修改列屬性：空值恢復預設，去掉該鍵 */
function setColumnOption(column: Record<string, any>, key: string, value: any) {
  if (value === undefined) {
    delete column[key]
  } else {
    column[key] = value
  }
  commit()
}

/** 在表頭行末尾加一列 */
function addColumn(rowIndex: number) {
  rows.value[rowIndex].push({ title: `列 ${rows.value[rowIndex].length + 1}`, width: 80 })
  commit()
}

/** 刪除列 */
function removeColumn(rowIndex: number, columnIndex: number) {
  rows.value[rowIndex].splice(columnIndex, 1)
  commit()
}

/** 左移 / 右移列 */
function move(rowIndex: number, columnIndex: number, delta: number) {
  const row = rows.value[rowIndex]
  const [column] = row.splice(columnIndex, 1)
  row.splice(columnIndex + delta, 0, column)
  commit()
}

/** 在最上方加一行表頭：合併下方全部列，寬度取下方未合併列的寬度和 */
function addRow() {
  const width = rows.value[0]?.reduce(
    (sum, column) => sum + (column.colspan > 1 ? 0 : column.width || 0),
    0
  )
  rows.value.unshift([{ title: '表頭', width: width || 200, colspan: rows.value[0]?.length || 1 }])
  commit()
}

/** 刪除表頭行 */
function removeRow(rowIndex: number) {
  rows.value.splice(rowIndex, 1)
  commit()
}
</script>

<template>
  <div class="aj-print-columns-editor">
    <div v-for="(row, rowIndex) in rows" :key="rowIndex" class="columns-row">
      <div class="columns-row__header">
        <span>表頭第 {{ rowIndex + 1 }} 行（{{ row.length }} 列）</span>
        <span>
          <ElButton link type="primary" size="small" @click="addColumn(rowIndex)">加列</ElButton>
          <ElButton
            v-if="rows.length > 1"
            link
            type="danger"
            size="small"
            @click="removeRow(rowIndex)"
          >
            刪行
          </ElButton>
        </span>
      </div>
      <ElCollapse v-model="expanded">
        <ElCollapseItem
          v-for="(column, columnIndex) in row"
          :key="`${rowIndex}-${columnIndex}`"
          :name="`${rowIndex}-${columnIndex}`"
        >
          <template #title>
            <span class="truncate">
              {{ columnIndex + 1 }}. {{ column.title || '（無標題）' }}
              <span class="columns-row__field">{{ column.field || '' }}</span>
            </span>
          </template>
          <ElForm label-position="top" size="small" @submit.prevent>
            <div class="grid-2">
              <ElFormItem label="標題">
                <ElInput v-model="column.title" @change="commit" />
              </ElFormItem>
              <ElFormItem label="欄位">
                <ElSelect
                  v-model="column.field"
                  filterable
                  allow-create
                  clearable
                  default-first-option
                  class="!w-full"
                  @change="commit"
                >
                  <ElOption
                    v-for="item in fieldOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </ElSelect>
              </ElFormItem>
              <ElFormItem label="寬度（pt）">
                <ElInputNumber
                  v-model="column.width"
                  :min="1"
                  :precision="1"
                  controls-position="right"
                  class="!w-full"
                  @change="commit"
                />
              </ElFormItem>
              <ElFormItem v-for="key in COLUMN_OPTION_KEYS" :key="key" :label="catalog[key].label">
                <OptionEditor
                  :name="key"
                  :meta="catalog[key]"
                  :value="column[key]"
                  @change="(value) => setColumnOption(column, key, value)"
                />
              </ElFormItem>
            </div>
            <div class="flex justify-end gap-8px">
              <ElButton
                size="small"
                :disabled="columnIndex === 0"
                @click="move(rowIndex, columnIndex, -1)"
              >
                左移
              </ElButton>
              <ElButton
                size="small"
                :disabled="columnIndex === row.length - 1"
                @click="move(rowIndex, columnIndex, 1)"
              >
                右移
              </ElButton>
              <ElButton
                size="small"
                type="danger"
                plain
                :disabled="row.length <= 1"
                @click="removeColumn(rowIndex, columnIndex)"
              >
                刪除列
              </ElButton>
            </div>
          </ElForm>
        </ElCollapseItem>
      </ElCollapse>
    </div>
    <ElButton size="small" class="mt-8px" @click="addRow">加一行表頭</ElButton>
  </div>
</template>

<style lang="scss" scoped>
.aj-print-columns-editor {
  .columns-row {
    margin-bottom: 8px;
  }

  .columns-row__header {
    display: flex;
    font-size: 12px;
    color: var(--el-text-color-regular);
    justify-content: space-between;
    align-items: center;
  }

  .columns-row__field {
    color: var(--el-text-color-secondary);
  }

  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 8px;
  }

  :deep(.el-form-item) {
    margin-bottom: 6px;
  }
}
</style>
