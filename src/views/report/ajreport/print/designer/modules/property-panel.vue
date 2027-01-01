<!-- 設計器屬性面板：Element Plus 實現，按選中元素實際支援、且在允許清單裡的屬性逐項生成；未選中元素時編輯紙張與面板 -->
<script lang="ts" setup>
import type { DesignSelection } from '../designer-engine'

import { PRINT_OPTION_CATALOG } from '../option-catalog'
import OptionEditor from './option-editor.vue'
import DraftInput from './draft-input.vue'
import TableColumnsEditor from './table-columns-editor.vue'
import { PRINT_PAPER_PRESETS } from '../../runtime/starter-templates'
import { isSafeImageSrc, isSafePaperNumberFormat } from '../../runtime/template-safety'

defineOptions({ name: 'PrintPropertyPanel' })

const props = defineProps<{
  selection: DesignSelection | null
  panelOptions: Record<string, any>
  fieldOptions: { label: string; value: string }[]
  columnFieldOptions: { label: string; value: string }[]
}>()

const emit = defineEmits<{
  option: [key: string, value: any]
  geometry: [patch: Record<string, number>]
  columns: [columns: any[][]]
  panel: [patch: Record<string, any>]
  delete: []
}>()

const message = useMessage()
const catalog = PRINT_OPTION_CATALOG

const GEOMETRY_KEYS = ['left', 'top', 'width', 'height'] as const
const GEOMETRY_LABELS: Record<string, string> = { left: '左', top: '上', width: '寬', height: '高' }

const GROUP_DEFINITIONS: { title: string; keys: string[] }[] = [
  {
    title: '內容',
    keys: ['title', 'testData', 'textType', 'dataType', 'format', 'hideTitle', 'upperCase']
  },
  {
    title: '文字',
    keys: [
      'fontFamily',
      'fontSize',
      'fontWeight',
      'color',
      'letterSpacing',
      'lineHeight',
      'textAlign',
      'textContentVerticalAlign',
      'textContentWrap',
      'textDecoration',
      'longTextIndent',
      'leftSpaceRemoved'
    ]
  },
  {
    title: '邊框與背景',
    keys: [
      'backgroundColor',
      'borderColor',
      'borderWidth',
      'borderStyle',
      'borderRadius',
      'borderLeft',
      'borderTop',
      'borderRight',
      'borderBottom',
      'contentPaddingLeft',
      'contentPaddingTop',
      'contentPaddingRight',
      'contentPaddingBottom',
      'paddingLeft',
      'paddingRight'
    ]
  },
  {
    title: '條碼與二維碼',
    keys: [
      'barcodeMode',
      'barcodeType',
      'barColor',
      'barWidth',
      'barAutoWidth',
      'barTextMode',
      'qrcodeType',
      'qrCodeLevel'
    ]
  },
  { title: '圖片', keys: ['fit'] },
  {
    title: '表格',
    keys: [
      'tableBorder',
      'tableHeaderBorder',
      'tableHeaderCellBorder',
      'tableHeaderRowHeight',
      'tableHeaderBackground',
      'tableHeaderFontSize',
      'tableHeaderFontWeight',
      'tableHeaderRepeat',
      'tableFooterRepeat',
      'tableBodyRowHeight',
      'tableBodyRowBorder',
      'tableBodyCellBorder',
      'tableFooterBorder',
      'tableFooterCellBorder',
      'maxRows',
      'autoCompletion',
      'gridColumns',
      'gridColumnsGutter',
      'gridColumnsDirection',
      'groupFields',
      'groupSequenceContinue',
      'rowsColumnsMergeClean',
      'align',
      'vAlign',
      'halign'
    ]
  },
  {
    title: '分頁與顯示',
    keys: [
      'pageBreak',
      'showInPage',
      'unShowInPage',
      'fixed',
      'axis',
      'lHeight',
      'transform',
      'zIndex'
    ]
  }
] // 元素屬性分組：未列出的允許屬性歸到“其他”

const SPECIAL_KEYS = new Set(['field', 'src', 'columns', 'left', 'top', 'width', 'height'])

/** 選中元素是否支援該屬性 */
function has(key: string) {
  return !!props.selection?.optionNames.includes(key)
}

/** 選中元素的屬性分組：只列元素支援、且在允許清單裡的屬性；位置、欄位等單獨編輯的屬性不重複列出 */
const groups = computed(() => {
  if (!props.selection) {
    return []
  }
  const available = props.selection.optionNames.filter(
    (key) => !SPECIAL_KEYS.has(key) && catalog[key]
  )
  const used = new Set<string>()
  const result = GROUP_DEFINITIONS.map((group) => {
    const keys = group.keys.filter((key) => available.includes(key))
    keys.forEach((key) => used.add(key))
    return { title: group.title, keys }
  })
  const others = available.filter((key) => !used.has(key))
  if (others.length) {
    result.push({ title: '其他', keys: others })
  }
  return result.filter((group) => group.keys.length)
})

/** 修改元素屬性 */
function emitOption(key: string, value: any) {
  return emit('option', key, value)
}

/** 修改圖片地址：不安全的地址提示並忽略 */
function handleImageSrc(value: string) {
  if (!isSafeImageSrc(value)) {
    message.warning('圖片地址只允許本站路徑、http(s) 或柵格圖片 data URL')
    return
  }
  emitOption('src', value)
}

// ========== 紙張與面板 ==========

const PANEL_OPTION_KEYS = [
  'paperNumberDisabled',
  'paperNumberContinue',
  'orient',
  'fontFamily',
  'leftOffset',
  'topOffset',
  'firstPaperFooter',
  'evenPaperFooter',
  'oddPaperFooter',
  'lastPaperFooter',
  'panelPaperRule',
  'panelPageRule'
].filter((key) => catalog[key])

const paperPresetKey = computed(
  () =>
    PRINT_PAPER_PRESETS.find(
      (item) => item.width === props.panelOptions.width && item.height === props.panelOptions.height
    )?.key
) // 當前寬高對應的常用紙張；不匹配時為空，顯示「自定義」

/** 選擇常用紙張：寫回寬高 */
function handlePaperPreset(key: string) {
  const preset = PRINT_PAPER_PRESETS.find((item) => item.key === key)
  if (preset) {
    emit('panel', { width: preset.width, height: preset.height })
  }
}

/** 修改頁碼格式：只允許文字與頁碼佔位符，清空時回到預設格式 */
function handlePaperNumberFormat(value: string) {
  if (value && !isSafePaperNumberFormat(value)) {
    message.warning('頁碼格式只允許文字與 ${paperNo}、${paperCount} 佔位符')
    return
  }
  emit('panel', { paperNumberFormat: value || undefined })
}

const watermark = computed<Record<string, any>>(() => props.panelOptions.watermarkOptions || {})
/** 修改水印：去掉未設定的項；沒有水印文字時整體移除水印 */
function setWatermark(patch: Record<string, any>) {
  const next = { ...watermark.value, ...patch }
  Object.keys(next).forEach((key) => next[key] === undefined && delete next[key])
  emit('panel', { watermarkOptions: next.content ? next : undefined })
}

const layout = computed<Record<string, any>>(() => props.panelOptions.panelLayoutOptions || {})
/** 修改面板排列：與已有排列項合併 */
function setLayout(patch: Record<string, any>) {
  emit('panel', { panelLayoutOptions: { ...layout.value, ...patch } })
}
</script>

<template>
  <div class="aj-print-property-panel">
    <template v-if="selection">
      <div class="panel-header">
        <span>{{ selection.title }}（{{ selection.type }}）</span>
        <ElButton link type="danger" @click="emit('delete')">
          <Icon icon="ep:delete" class="mr-4px" /> 刪除
        </ElButton>
      </div>
      <ElForm label-position="top" size="small" @submit.prevent>
        <div class="panel-group-title">位置與尺寸（pt）</div>
        <div class="grid-2">
          <ElFormItem v-for="key in GEOMETRY_KEYS" :key="key" :label="GEOMETRY_LABELS[key]">
            <ElInputNumber
              :model-value="selection.options[key]"
              :min="0"
              :precision="1"
              :step="1"
              controls-position="right"
              class="!w-full"
              @change="(value) => emit('geometry', { [key]: value ?? 0 })"
            />
          </ElFormItem>
        </div>
        <ElFormItem v-if="has('field')" label="欄位（a.b 路徑，表格填明細陣列路徑）">
          <ElSelect
            :model-value="selection.options.field || ''"
            filterable
            allow-create
            clearable
            default-first-option
            placeholder="選擇或輸入欄位"
            class="!w-full"
            @change="(value) => emitOption('field', value)"
          >
            <ElOption
              v-for="item in fieldOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem v-if="has('src')" label="圖片地址（本站路徑、http(s) 或柵格圖片 data URL）">
          <DraftInput
            :value="selection.options.src"
            clearable
            @change="(value) => handleImageSrc(value)"
          />
        </ElFormItem>
        <template v-for="group in groups" :key="group.title">
          <div class="panel-group-title">{{ group.title }}</div>
          <ElFormItem v-for="key in group.keys" :key="key" :label="catalog[key].label">
            <OptionEditor
              :name="key"
              :meta="catalog[key]"
              :value="selection.options[key]"
              @change="(value) => emitOption(key, value)"
            />
          </ElFormItem>
        </template>
        <template v-if="selection.type === 'table'">
          <div class="panel-group-title">表格列</div>
          <TableColumnsEditor
            :columns="selection.options.columns || []"
            :field-options="columnFieldOptions"
            @change="(columns) => emit('columns', columns)"
          />
        </template>
      </ElForm>
    </template>

    <template v-else>
      <div class="panel-header"><span>紙張與面板</span></div>
      <ElForm label-position="top" size="small" @submit.prevent>
        <div class="panel-group-title">紙張（mm）</div>
        <ElFormItem label="常用紙張">
          <ElSelect
            :model-value="paperPresetKey"
            placeholder="自定義"
            class="!w-full"
            @change="handlePaperPreset"
          >
            <ElOption
              v-for="item in PRINT_PAPER_PRESETS"
              :key="item.key"
              :label="item.label"
              :value="item.key"
            />
          </ElSelect>
        </ElFormItem>
        <div class="grid-2">
          <ElFormItem label="寬">
            <ElInputNumber
              :model-value="panelOptions.width"
              :min="10"
              :max="2000"
              :precision="1"
              controls-position="right"
              class="!w-full"
              @change="(value) => value && emit('panel', { width: value })"
            />
          </ElFormItem>
          <ElFormItem label="高">
            <ElInputNumber
              :model-value="panelOptions.height"
              :min="10"
              :max="5000"
              :precision="1"
              controls-position="right"
              class="!w-full"
              @change="(value) => value && emit('panel', { height: value })"
            />
          </ElFormItem>
          <ElFormItem label="頁首線（pt）">
            <ElInputNumber
              :model-value="panelOptions.paperHeader"
              :min="0"
              controls-position="right"
              class="!w-full"
              @change="(value) => emit('panel', { paperHeader: value ?? 0 })"
            />
          </ElFormItem>
          <ElFormItem label="頁尾線（pt）">
            <ElInputNumber
              :model-value="panelOptions.paperFooter"
              :min="0"
              controls-position="right"
              class="!w-full"
              @change="(value) => emit('panel', { paperFooter: value ?? 0 })"
            />
          </ElFormItem>
        </div>
        <div class="panel-group-title">頁碼</div>
        <ElFormItem label="頁碼格式（只允許 ${paperNo}、${paperCount} 佔位符）">
          <DraftInput
            :value="panelOptions.paperNumberFormat"
            placeholder="預設：${paperNo}-${paperCount}"
            clearable
            @change="handlePaperNumberFormat"
          />
        </ElFormItem>
        <div class="grid-2">
          <ElFormItem label="頁碼左（pt）">
            <ElInputNumber
              :model-value="panelOptions.paperNumberLeft"
              controls-position="right"
              class="!w-full"
              @change="(value) => emit('panel', { paperNumberLeft: value })"
            />
          </ElFormItem>
          <ElFormItem label="頁碼上（pt）">
            <ElInputNumber
              :model-value="panelOptions.paperNumberTop"
              controls-position="right"
              class="!w-full"
              @change="(value) => emit('panel', { paperNumberTop: value })"
            />
          </ElFormItem>
        </div>
        <ElFormItem v-for="key in PANEL_OPTION_KEYS" :key="key" :label="catalog[key].label">
          <OptionEditor
            :name="key"
            :meta="catalog[key]"
            :value="panelOptions[key]"
            @change="(value) => emit('panel', { [key]: value })"
          />
        </ElFormItem>
        <div class="panel-group-title">水印</div>
        <ElFormItem label="水印文字">
          <DraftInput
            :value="watermark.content"
            clearable
            @change="(value) => setWatermark({ content: value })"
          />
        </ElFormItem>
        <div class="grid-2">
          <ElFormItem label="顏色">
            <ElColorPicker
              :model-value="watermark.fillstyle || ''"
              show-alpha
              @change="(value) => setWatermark({ fillstyle: value || undefined })"
            />
          </ElFormItem>
          <ElFormItem label="字號（px）">
            <ElInputNumber
              :model-value="watermark.fontSize ? parseFloat(watermark.fontSize) : undefined"
              :min="6"
              controls-position="right"
              class="!w-full"
              @change="(value) => setWatermark({ fontSize: value ? `${value}px` : undefined })"
            />
          </ElFormItem>
          <ElFormItem label="旋轉角度">
            <ElInputNumber
              :model-value="watermark.rotate"
              controls-position="right"
              class="!w-full"
              @change="(value) => setWatermark({ rotate: value })"
            />
          </ElFormItem>
          <ElFormItem label="附加時間">
            <ElSwitch
              :model-value="!!watermark.timestamp"
              @change="(value) => setWatermark({ timestamp: !!value })"
            />
          </ElFormItem>
        </div>
        <div class="panel-group-title">面板排列</div>
        <div class="grid-2">
          <ElFormItem label="排列方式">
            <ElSelect
              :model-value="layout.layoutType || 'column'"
              class="!w-full"
              @change="(value) => setLayout({ layoutType: value })"
            >
              <ElOption label="縱向" value="column" />
              <ElOption label="橫向" value="row" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="間隔（mm）">
            <ElInputNumber
              :model-value="layout.layoutRowGap"
              :min="0"
              controls-position="right"
              class="!w-full"
              @change="(value) => setLayout({ layoutRowGap: value, layoutColumnGap: value })"
            />
          </ElFormItem>
        </div>
      </ElForm>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.aj-print-property-panel {
  padding: 0 12px 16px;

  // 標題吸頂：屬性多時滾動仍能看到當前元素與刪除按鈕
  .panel-header {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    padding: 10px 0;
    font-weight: 600;
    background: var(--el-bg-color);
    border-bottom: 1px solid var(--el-border-color-lighter);
    align-items: center;
    justify-content: space-between;
  }

  .panel-group-title {
    margin: 12px 0 6px;
    font-size: 12px;
    font-weight: 600;
    color: var(--el-text-color-secondary);
  }

  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 8px;
  }

  // 表單項間距比預設緊湊：屬性面板寬度有限
  :deep(.el-form-item) {
    margin-bottom: 8px;
  }
}
</style>
