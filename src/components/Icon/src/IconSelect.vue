<script lang="ts" setup>
import { CSSProperties } from 'vue'
import { cloneDeep } from 'lodash-es'
import { IconJson } from '@/components/Icon/src/data'
import { useConfigGlobal } from '@/hooks/web/useConfigGlobal'
import { useAppStoreWithOut } from '@/store/modules/app'

defineOptions({ name: 'IconSelect' })

type ParameterCSSProperties = (item?: string) => CSSProperties | undefined

const props = defineProps({
  modelValue: {
    require: false,
    type: String
  },
  clearable: {
    require: false,
    type: Boolean
  }
})
const emit = defineEmits<{ (e: 'update:modelValue', v: string) }>()

const visible = ref(false)
// 輸入框手動輸入時，透過 emit 同步繫結值（props 只讀，不能直接修改）
const inputValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val ?? '')
})
const iconList = ref(IconJson)
// 輸入框右側預覽的圖示：未選擇時展示預設圖示
const previewIcon = computed(() => props.modelValue || 'ep:add-location')
const currentActiveType = ref('ep:')
// 深複製圖示資料，前端做搜尋
const copyIconList = cloneDeep(iconList.value)

const pageSize = ref(96)
const currentPage = ref(1)

// 搜尋條件
const filterValue = ref('')

const tabsList = [
  {
    label: 'Element Plus',
    name: 'ep:'
  },
  {
    label: 'Font Awesome 4',
    name: 'fa:'
  },
  {
    label: 'Font Awesome 5 Solid',
    name: 'fa-solid:'
  }
]

// 目前分類下，按搜尋條件過濾後的圖示
const filterIconList = computed<string[]>(() => {
  const keyword = filterValue.value.trim().toLowerCase()
  return (copyIconList[currentActiveType.value] ?? []).filter((v) => v.includes(keyword))
})
const pageList = computed(() => {
  const start = pageSize.value * (currentPage.value - 1)
  return filterIconList.value.slice(start, start + pageSize.value)
})
// 分頁總數使用過濾後的數量，避免搜尋後出現空白頁
const iconCount = computed(() => filterIconList.value.length)

const { configGlobal } = useConfigGlobal()

// 預覽框與圖示單元格尺寸跟隨全域性元件尺寸：
// 優先 ConfigGlobal 注入的 size，未注入時回退 app store 的 currentSize，均沒有時按 default
const iconSize = computed(() => {
  const size = configGlobal?.size ?? useAppStoreWithOut().getCurrentSize
  return size === 'small'
    ? 'var(--el-component-size-small)'
    : size === 'large'
      ? 'var(--el-component-size-large)'
      : 'var(--el-component-size)'
})

const iconWrapStyle = computed((): CSSProperties => {
  return {
    width: iconSize.value,
    height: iconSize.value
  }
})

// border-box：1px 邊框計入寬高，small 下單元格不被撐大
const iconCellStyle = computed((): CSSProperties => {
  return {
    width: iconSize.value,
    height: iconSize.value,
    boxSizing: 'border-box'
  }
})

const iconItemStyle = computed((): ParameterCSSProperties => {
  return (item) => {
    if (inputValue.value === currentActiveType.value + item) {
      return {
        borderColor: 'var(--el-color-primary)',
        color: 'var(--el-color-primary)'
      }
    }
  }
})

// 切換分類只切換展示的圖示，不修改繫結值
function handleClick({ props }) {
  currentPage.value = 1
  currentActiveType.value = props.name
}

function onChangeIcon(item) {
  const icon = currentActiveType.value + item
  // 開啟 clearable 時，再次點選已選中的圖示視為清空
  emit('update:modelValue', props.clearable && icon === props.modelValue ? '' : icon)
  visible.value = false
}

function onCurrentChange(page) {
  currentPage.value = page
}

function clearIcon() {
  emit('update:modelValue', '')
  visible.value = false
}

// 解析繫結值的分類及圖示名，字首不屬於已知分類時返回 undefined
function parseModelValue() {
  const index = props.modelValue ? props.modelValue.indexOf(':') : -1
  if (index < 0) {
    return
  }
  const type = props.modelValue!.substring(0, index + 1)
  if (!tabsList.some((tab) => tab.name === type)) {
    return
  }
  return { type, name: props.modelValue!.substring(index + 1) }
}

// 計算圖示在目前過濾後列表中的頁碼，不存在時為第 1 頁
function getIconPage(name: string) {
  const iconIndex = filterIconList.value.indexOf(name)
  return iconIndex >= 0 ? Math.floor(iconIndex / pageSize.value) + 1 : 1
}

// 定位到繫結圖示所屬分類及所在頁；空值或未知字首時保持目前瀏覽位置
// 頁碼按目前搜尋過濾後的列表計算，選中圖示不在過濾結果中時回到第 1 頁
function locateSelected() {
  const selected = parseModelValue()
  if (!selected) {
    return
  }
  currentActiveType.value = selected.type
  currentPage.value = getIconPage(selected.name)
}

// 繫結值變化（含編輯回顯）時定位
watch(
  () => {
    return props.modelValue
  },
  () => {
    locateSelected()
  },
  { immediate: true }
)
// 每次開啟彈層時重新定位，瀏覽其它分類/頁後未選擇而關閉，再次開啟仍回到選中圖示
watch(visible, (value) => {
  if (value) {
    locateSelected()
  }
})
// 搜尋時回到第 1 頁；清空搜尋時，若選中圖示屬於目前分類，則回到其所在頁
watch(
  () => {
    return filterValue.value
  },
  (value) => {
    const selected = value.trim() ? undefined : parseModelValue()
    currentPage.value = selected?.type === currentActiveType.value ? getIconPage(selected.name) : 1
  }
)
</script>

<template>
  <div class="selector">
    <ElInput
      v-model="inputValue"
      @click="visible = !visible"
      :clearable="props.clearable"
      @clear="clearIcon"
    >
      <template #append>
        <ElPopover
          :persistent="false"
          :popper-options="{
            placement: 'auto'
          }"
          :visible="visible"
          :width="355"
          popper-class="pure-popper"
          trigger="click"
        >
          <template #reference>
            <div
              :style="iconWrapStyle"
              class="flex cursor-pointer items-center justify-center"
              @click="visible = !visible"
            >
              <Icon :icon="previewIcon" />
            </div>
          </template>

          <ElInput v-model="filterValue" class="p-2" clearable placeholder="搜尋圖示" />
          <ElDivider border-style="dashed" />

          <ElTabs v-model="currentActiveType" @tab-click="handleClick">
            <ElTabPane
              v-for="(pane, index) in tabsList"
              :key="index"
              :label="pane.label"
              :name="pane.name"
            >
              <!-- 各 tab 共用同一份分頁資料，只渲染目前 tab，避免重複渲染圖示 -->
              <template v-if="pane.name === currentActiveType">
                <ElDivider border-style="dashed" class="tab-divider" />
                <ElScrollbar height="220px">
                  <ul class="ml-2 flex flex-wrap">
                    <li
                      v-for="(item, key) in pageList"
                      :key="key"
                      :style="[iconCellStyle, iconItemStyle(item)]"
                      :title="item"
                      class="icon-item mr-2 mt-1 flex cursor-pointer items-center justify-center border border-solid"
                      @click="onChangeIcon(item)"
                    >
                      <Icon :icon="currentActiveType + item" />
                    </li>
                  </ul>
                </ElScrollbar>
              </template>
            </ElTabPane>
          </ElTabs>
          <ElDivider border-style="dashed" />

          <ElPagination
            :current-page="currentPage"
            :page-size="pageSize"
            :total="iconCount"
            background
            class="h-10 flex items-center justify-center"
            layout="prev, pager, next"
            size="small"
            @current-change="onCurrentChange"
          />
        </ElPopover>
      </template>
    </ElInput>
  </div>
</template>

<style lang="scss" scoped>
.el-divider--horizontal {
  margin: 1px auto !important;
}

.tab-divider.el-divider--horizontal {
  margin: 0 !important;
}

.icon-item {
  &:hover {
    color: var(--el-color-primary);
    border-color: var(--el-color-primary);
    transform: scaleX(1.05);
    transition: all 0.4s;
  }
}

:deep(.el-tabs__nav-next) {
  font-size: 15px;
  line-height: 32px;
  box-shadow: -5px 0 5px -6px #ccc;
}

:deep(.el-tabs__nav-prev) {
  font-size: 15px;
  line-height: 32px;
  box-shadow: 5px 0 5px -6px #ccc;
}

:deep(.el-input-group__append) {
  padding: 0;
}

:deep(.el-tabs__item) {
  height: 30px;
  font-size: 12px;
  font-weight: normal;
  line-height: 30px;
}

:deep(.el-tabs__header),
:deep(.el-tabs__nav-wrap) {
  position: static;
  margin: 0;
}
</style>
