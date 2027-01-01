<!--
  大屏設計器的左側欄：「工具欄」頁籤按分組列出可拖入的元件，「圖層」頁籤列出畫布上的元件並可拖動排序；
  輸入圖層名稱或選擇元件型別時只列出同時匹配的圖層（可點選，不能拖動排序），都清空後恢復完整列表。
  編組的圖層右側標「組N」，點選時由設計器整組選中。
  靜態佈局（容器、元件條目、圖示框）寫在模板的 UnoCSS 類上；兩個 el-tabs 的樣式（元件根與內部節點覆蓋）
  由 components/styles/designer.scss 的 .layout-left、.chart-type .type-left 規則提供，這兩個類名要保留。
  顯示與否（v-if）和摺疊按鈕留在 index.vue。拖入、點選、排序都只往外發事件，由 index.vue 處理。
-->
<script lang="ts" setup>
// 不能叫 Draggable：宿主的元件自動匯入會把 <draggable> 解析成 src/components/Draggable
// 用 vue-draggable-plus 的 ESM 元件：vuedraggable 的 UMD 包載入時會呼叫 Function()，觸發 CSP 的 eval 攔截
import { VueDraggable as AjLayerDraggable } from 'vue-draggable-plus'

defineOptions({ name: 'AjDesignerSidebar' })

const props = defineProps<{
  width: number // 左側欄寬度（px）
  widgetTools: any[] // 工具欄分組：[{ name, list: [{ code, label, icon }] }]，來自 tools/index.ts
  layerWidget: any[] // 圖層列表：[{ key, icon, code, widgetId, groupId, label }]，由 index.vue 按畫布元件生成（v-model:layer-widget）
  widgetIndex: number // 當前選中元件的下標，用來高亮圖層
}>()
defineEmits(['drag-start', 'drag-end', 'update:layerWidget', 'layer-sort', 'layer-click'])

const layerKeyword = ref('') // 圖層篩選：按圖層名稱（不區分大小寫）
const layerType = ref('') // 圖層篩選：按元件型別 code，空為全部

/** 當前圖層裡出現過的元件型別，按首次出現的順序；名稱取工具欄裡的元件名 */
const layerTypeOptions = computed(() => {
  const tools = props.widgetTools.flatMap((group) => group.list)
  const codes = [...new Set(props.layerWidget.map((item) => item.code))]
  return codes.map((code) => ({
    code,
    label: tools.find((tool) => tool.code === code)?.label ?? code
  }))
})

/** 選中型別的圖層都被刪掉後，清空型別篩選 */
watch(layerTypeOptions, (options) => {
  if (layerType.value && !options.some((option) => option.code === layerType.value)) {
    layerType.value = ''
  }
})

const groupTagClass =
  'ml-auto shrink-0 rounded-2px border border-solid border-[#409eff] px-4px leading-16px text-[#409eff] !text-11px' // 編組標記的樣式：圖層條目右側的小標籤

/** 編組序號：按圖層裡首次出現的順序編為 1、2、3……，只用於圖層欄區分同組 */
const groupNumbers = computed(() => {
  const numbers = new Map<string, number>()
  props.layerWidget.forEach((item) => {
    if (item.groupId && !numbers.has(item.groupId)) {
      numbers.set(item.groupId, numbers.size + 1)
    }
  })
  return numbers
})

const filteredLayers = computed(() => {
  const keyword = layerKeyword.value.trim().toLowerCase()
  return props.layerWidget
    .map((item, index) => ({ item, index }))
    .filter(
      ({ item }) =>
        String(item.label ?? '')
          .toLowerCase()
          .includes(keyword) &&
        (!layerType.value || item.code === layerType.value)
    )
}) // 名稱包含關鍵字、且型別匹配的圖層，帶在完整列表裡的下標
</script>

<template>
  <div
    class="box-border inline-block h-full overflow-x-hidden overflow-y-auto border-0 bg-[#263445]"
    :style="{ width: width + 'px' }"
  >
    <ElTabs class="layout-left" type="border-card" :stretch="true">
      <!-- 左側元件欄-->
      <ElTabPane label="工具欄">
        <template #label> <Icon icon="ep:calendar" class="icon" />工具欄 </template>
        <div class="chart-type flex flex-row overflow-hidden">
          <ElTabs class="type-left" tab-position="left">
            <ElTabPane v-for="(item, index) in widgetTools" :key="index" :label="item.name">
              <li
                v-for="(it, idx) in item.list"
                :key="idx"
                draggable="true"
                @dragstart="$emit('drag-start', it.code)"
                @dragend="$emit('drag-end')"
              >
                <div
                  class="relative mb-1px h-48px w-full flex cursor-pointer items-center px-6px text-12px"
                >
                  <span
                    class="mr-10px block h-30px w-53px border border-[#3a4659] border-solid bg-[#282a30] text-center leading-30px text-[#409eff]"
                  >
                    <i class="iconfont" :class="it.icon"></i>
                  </span>
                  <span class="!text-12px">{{ it.label }}</span>
                </div>
              </li>
            </ElTabPane>
          </ElTabs>
        </div>
      </ElTabPane>
      <!-- 左側圖層-->
      <ElTabPane label="圖層">
        <div class="flex flex-col gap-6px px-6px py-6px">
          <ElInput v-model="layerKeyword" size="small" clearable placeholder="按圖層名稱篩選" />
          <ElSelect v-model="layerType" size="small" clearable placeholder="全部元件型別">
            <ElOption
              v-for="option in layerTypeOptions"
              :key="option.code"
              :label="option.label"
              :value="option.code"
            />
          </ElSelect>
        </div>
        <!-- 篩選時：只列出匹配的圖層，下標仍是在完整列表裡的位置，用於點選與高亮 -->
        <template v-if="layerKeyword.trim() || layerType">
          <div
            v-for="{ item, index } in filteredLayers"
            :key="item.key"
            class="relative mb-1px h-48px w-full flex cursor-pointer items-center px-6px text-12px"
            :class="widgetIndex == index ? 'is-active' : ''"
            @click="$emit('layer-click', $event, index)"
          >
            <span
              class="mr-10px block h-30px w-53px border border-[#3a4659] border-solid bg-[#282a30] text-center leading-30px text-[#409eff]"
            >
              <i class="iconfont" :class="item.icon"></i>
            </span>
            <span class="!text-12px">{{ item.label }}</span>
            <span v-if="item.groupId" :class="groupTagClass">
              組{{ groupNumbers.get(item.groupId) }}
            </span>
          </div>
          <div
            v-if="filteredLayers.length === 0"
            class="py-20px text-center text-12px text-[#8a96a3]"
          >
            沒有匹配的圖層
          </div>
        </template>
        <!-- 不能叫 draggable：宿主的元件自動匯入會把 <draggable> 解析成 src/components/Draggable，蓋過這裡區域性註冊的拖拽元件 -->
        <aj-layer-draggable
          v-else
          :model-value="layerWidget"
          :animation="300"
          @update:model-value="$emit('update:layerWidget', $event)"
          @update="$emit('layer-sort', $event)"
        >
          <div
            v-for="(item, index) in layerWidget"
            :key="item.key"
            class="relative mb-1px h-48px w-full flex cursor-pointer items-center px-6px text-12px"
            :class="widgetIndex == index ? 'is-active' : ''"
            @click="$emit('layer-click', $event, index)"
          >
            <span
              class="mr-10px block h-30px w-53px border border-[#3a4659] border-solid bg-[#282a30] text-center leading-30px text-[#409eff]"
            >
              <i class="iconfont" :class="item.icon"></i>
            </span>
            <span class="!text-12px">{{ item.label }}</span>
            <span v-if="item.groupId" :class="groupTagClass">
              組{{ groupNumbers.get(item.groupId) }}
            </span>
          </div>
        </aj-layer-draggable>
      </ElTabPane>
    </ElTabs>
  </div>
</template>
