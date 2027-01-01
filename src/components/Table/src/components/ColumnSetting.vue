<script setup lang="ts">
import {
  ElButton,
  ElCheckbox,
  ElCheckboxGroup,
  ElDrawer,
  ElRadioButton,
  ElRadioGroup,
  ElText
} from 'element-plus'
import type { CheckboxValueType } from 'element-plus'
import { computed, PropType, ref, watch } from 'vue'
import { VueDraggable } from 'vue-draggable-plus'
import { Icon } from '@/components/Icon'
import type { ColumnFixed, ColumnPreference, TableColumn } from '../types'
import { DEFAULT_FILTER_COLUMN, getColumnKey, normalizeColumnFixed } from '../helper'

// 列設定的一項草稿：只儲存設定需要的欄位，不引用、不修改呼叫方的列物件
interface SettingItem {
  key: string
  label: string
  hidden: boolean
  fixed: ColumnFixed
}

const modelValue = defineModel<boolean>()

const props = defineProps({
  // 目前列（Table 傳入已疊加使用者偏好的渲染列）
  columns: {
    type: Array as PropType<TableColumn[]>,
    default: () => []
  },
  // “還原”使用的預設列；未傳或為空時，使用第一份非空 columns 的備份
  defaultColumns: {
    type: Array as PropType<TableColumn[]>,
    default: undefined
  }
})

const emit = defineEmits<{
  confirm: [preferences: ColumnPreference[]]
}>()

// 列轉換為設定項：跳過 selection / expand 等特殊列；key 為空或重複時只取第一項
const toSettingItems = (columns: TableColumn[] = []): SettingItem[] => {
  const used = new Set<string>()
  const items: SettingItem[] = []
  for (const column of columns) {
    if (!column || (column.type && DEFAULT_FILTER_COLUMN.includes(column.type))) continue
    const key = getColumnKey(column)
    if (!key || used.has(key)) continue
    used.add(key)
    items.push({
      key,
      label: column.label || column.field || key,
      hidden: !!column.hidden,
      fixed: normalizeColumnFixed(column.fixed)
    })
  }
  return items
}

// 目前抽屜中的草稿（順序 / 固定）與勾選的顯示列
const draftItems = ref<SettingItem[]>([])
const checkedKeys = ref<(string | number)[]>([])

const loadDraft = (items: SettingItem[]) => {
  draftItems.value = items.map((item) => ({ ...item }))
  checkedKeys.value = items.filter((item) => !item.hidden).map((item) => item.key)
}

// 未傳 defaultColumns 時的預設備份：第一份非空列建立（支援列非同步到達），之後只吸收列的新增和刪除
const backupItems = ref<SettingItem[]>([])

watch(
  () => props.columns,
  (columns) => {
    const items = toSettingItems(columns)
    if (!items.length) return
    // 抽屜開啟時列還為空，列到達後才初始化草稿；已有草稿時不覆蓋
    if (modelValue.value && !draftItems.value.length) {
      loadDraft(items)
    }
    if (!backupItems.value.length) {
      backupItems.value = items
      return
    }
    const currentKeys = new Set(items.map((item) => item.key))
    const next = backupItems.value.filter((item) => currentKeys.has(item.key))
    const known = new Set(next.map((item) => item.key))
    items.forEach((item, index) => {
      if (!known.has(item.key)) {
        next.splice(Math.min(index, next.length), 0, { ...item })
        known.add(item.key)
      }
    })
    backupItems.value = next
  },
  { immediate: true, deep: true }
)

// 每次開啟都從目前列重建草稿；開啟期間外部列變化不覆蓋草稿，關閉或取消即丟棄
watch(
  modelValue,
  (visible) => {
    if (visible) loadDraft(toSettingItems(props.columns))
  },
  { immediate: true }
)

const checkAll = computed(
  () => draftItems.value.length > 0 && checkedKeys.value.length === draftItems.value.length
)
const isIndeterminate = computed(
  () => checkedKeys.value.length > 0 && checkedKeys.value.length < draftItems.value.length
)

const handleCheckAllChange = (value: CheckboxValueType) => {
  checkedKeys.value = value ? draftItems.value.map((item) => item.key) : []
}

const handleFixedChange = (item: SettingItem, value: unknown) => {
  item.fixed = normalizeColumnFixed(value)
}

// 還原只改草稿：按預設列的順序、顯隱和固定重建，點選“確定”後才生效
const restore = () => {
  const currentItems = toSettingItems(props.columns)
  const currentMap = new Map(currentItems.map((item) => [item.key, item]))
  const defaultItems = props.defaultColumns?.length
    ? toSettingItems(props.defaultColumns)
    : backupItems.value
  const used = new Set<string>()
  const items: SettingItem[] = []
  for (const item of defaultItems) {
    const current = currentMap.get(item.key)
    // 預設列中已被刪除的列不再出現
    if (!current || used.has(item.key)) continue
    used.add(item.key)
    items.push({ ...item, label: current.label })
  }
  // 預設列之外新增的列，按目前定義追加在末尾
  for (const item of currentItems) {
    if (!used.has(item.key)) {
      used.add(item.key)
      items.push({ ...item })
    }
  }
  loadDraft(items)
}

// 只發出偏好（按草稿順序），不發出列物件
const confirm = () => {
  const checked = new Set(checkedKeys.value)
  emit(
    'confirm',
    draftItems.value.map((item) => ({
      key: item.key,
      hidden: !checked.has(item.key),
      fixed: item.fixed
    }))
  )
  modelValue.value = false
}

const cancel = () => {
  modelValue.value = false
}
</script>

<template>
  <ElDrawer v-model="modelValue" title="列設定" size="350px">
    <div>
      <div class="flex items-center justify-between">
        <div class="flex items-center justify-between">
          <ElCheckbox
            :model-value="checkAll"
            :indeterminate="isIndeterminate"
            title="全選"
            aria-label="全選"
            @change="handleCheckAllChange"
          />
          <ElText class="ml-8px!">{{ checkedKeys.length }} / {{ draftItems.length }}</ElText>
        </div>
        <ElText>固定 / 排序</ElText>
      </div>
      <div v-if="draftItems.length">
        <VueDraggable
          v-model="draftItems"
          target=".el-checkbox-group"
          handle=".handle"
          :animation="150"
        >
          <ElCheckboxGroup v-model="checkedKeys">
            <div
              v-for="item in draftItems"
              :key="item.key"
              class="flex items-center justify-between mt-12px"
            >
              <ElCheckbox :value="item.key">
                {{ item.label }}
              </ElCheckbox>
              <div class="flex items-center">
                <ElRadioGroup
                  size="small"
                  :model-value="item.fixed"
                  :aria-label="`${item.label} 固定方式`"
                  @update:model-value="(value) => handleFixedChange(item, value)"
                >
                  <ElRadioButton value="left" title="固定在左側" aria-label="固定在左側">
                    <Icon icon="ep:arrow-left" />
                  </ElRadioButton>
                  <ElRadioButton :value="false" title="不固定" aria-label="不固定">
                    <Icon icon="ep:close" />
                  </ElRadioButton>
                  <ElRadioButton value="right" title="固定在右側" aria-label="固定在右側">
                    <Icon icon="ep:arrow-right" />
                  </ElRadioButton>
                </ElRadioGroup>

                <div
                  class="ml-12px cursor-move handle"
                  :title="`拖動排序：${item.label}`"
                  :aria-label="`拖動排序：${item.label}`"
                >
                  <Icon icon="ep:rank" />
                </div>
              </div>
            </div>
          </ElCheckboxGroup>
        </VueDraggable>
      </div>
    </div>
    <template #footer>
      <div>
        <ElButton @click="cancel">取消</ElButton>
        <ElButton @click="restore">還原</ElButton>
        <ElButton type="primary" @click="confirm">確定</ElButton>
      </div>
    </template>
  </ElDrawer>
</template>
