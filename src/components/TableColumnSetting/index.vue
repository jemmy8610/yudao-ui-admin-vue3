<template>
  <el-button v-bind="$attrs" @click="drawerVisible = true">
    <Icon class="mr-5px" icon="ep:setting" />
    {{ buttonText }}
  </el-button>
  <el-drawer v-model="drawerVisible" :size="drawerSize" :title="buttonText" append-to-body>
    <el-checkbox-group
      v-model="checkedColumns"
      class="flex flex-col border-t border-[var(--el-border-color-lighter)]"
      @change="save"
    >
      <div
        v-for="column in columns"
        :key="column.prop"
        class="h-48px flex items-center border-b border-[var(--el-border-color-lighter)] px-4px"
      >
        <el-checkbox :value="column.prop" class="!mr-0 !h-full !w-full">
          {{ column.label }}
        </el-checkbox>
      </div>
    </el-checkbox-group>
    <template #footer>
      <div class="flex justify-between">
        <el-button @click="reset">
          <Icon class="mr-5px" icon="ep:refresh-left" />
          恢復預設
        </el-button>
        <el-button type="primary" @click="drawerVisible = false">確定</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { useCache } from '@/hooks/web/useCache'

defineOptions({ name: 'TableColumnSetting', inheritAttrs: false })

interface TableColumn {
  label: string
  prop: string
  visible?: boolean
}

const props = withDefaults(
  defineProps<{
    columns: TableColumn[]
    buttonText?: string
    drawerSize?: string | number
    /** 列展示的本地儲存 Key；不傳時只在目前頁面內生效 */
    storageKey?: string
  }>(),
  {
    buttonText: '列展示',
    drawerSize: 400
  }
)

// 列展示本地儲存 Key 的字首；儲存在讀寫時才建立，瀏覽器禁止訪問儲存時隻影響持久化，不影響元件本身
const STORAGE_KEY_PREFIX = 'tableColumnSetting:'

const checkedColumns = ref<string[]>([])
const drawerVisible = ref(false)

/** 獲得已儲存的列展示，按列 prop 記錄是否展示；儲存不可用或內容無效時返回 undefined */
const getSavedColumns = (): Record<string, boolean> | undefined => {
  if (!props.storageKey) {
    return undefined
  }
  try {
    const saved = useCache().wsCache.get(STORAGE_KEY_PREFIX + props.storageKey)
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : undefined
  } catch {
    return undefined
  }
}

/** 載入列展示：已儲存的列按儲存的設定，新增的列按自身預設 */
const load = () => {
  const savedColumns = getSavedColumns()
  checkedColumns.value = props.columns
    .filter((column) => {
      const saved = savedColumns?.[column.prop]
      return typeof saved === 'boolean' ? saved : column.visible !== false
    })
    .map((column) => column.prop)
}

/** 儲存列展示：只儲存目前列，已不存在的列不再保留 */
const save = () => {
  if (!props.storageKey) {
    return
  }
  const columns = Object.fromEntries(
    props.columns.map((column) => [column.prop, checkedColumns.value.includes(column.prop)])
  )
  try {
    useCache().wsCache.set(STORAGE_KEY_PREFIX + props.storageKey, columns)
  } catch {
    // 儲存不可用時，列展示只在目前頁面內生效
  }
}

/** 重設列展示，並清除已儲存的設定 */
const reset = () => {
  checkedColumns.value = props.columns
    .filter((column) => column.visible !== false)
    .map((column) => column.prop)
  if (!props.storageKey) {
    return
  }
  try {
    useCache().wsCache.delete(STORAGE_KEY_PREFIX + props.storageKey)
  } catch {
    // 儲存不可用時無需清除
  }
}

/** 判斷列是否展示 */
const isVisible = (prop: string) => checkedColumns.value.includes(prop)

// 只在列集合或儲存 Key 變化時重新載入，列名隨模型等變化時保留已調整的列展示；載入只讀取，不寫入儲存
watch([() => props.storageKey, () => props.columns.map((column) => column.prop).join(',')], load, {
  immediate: true
})

defineExpose({ isVisible, reset })
</script>
