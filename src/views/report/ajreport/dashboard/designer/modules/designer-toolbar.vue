<!--
  大屏設計器的頂部按鈕區：儲存、預覽、撤銷、恢復、操作歷史、吸附對齊開關、快捷鍵幫助、縮放、匯入、匯出。
  按鈕區的靜態佈局寫在根元素的 UnoCSS 類上；按鈕的懸停、禁用狀態、箭頭旋轉和匯出下拉選單由 components/styles/designer.scss 的
  .top-button .btn、.nav 規則提供，這些類名和 DOM 結構要與之對應。
  預覽下拉的適配方式選項來自 AJ_DASHBOARD_FIT_OPTIONS（與大屏設定「適配方式」一致）。
  按鈕只往外發事件，由 index.vue 處理；匯入仍是 el-upload 的 http-request，由 index.vue 傳入 usePersist 的 handleUpload，
  匯入結束後它透過暴露的 clearImportFiles 清空已選檔案。
-->
<script lang="ts" setup>
import type { UploadInstance, UploadRequestOptions } from 'element-plus'
import type { HistoryItem } from '../utils'

import { checkPermi } from '@/utils/permission'
import { AJ_DASHBOARD_EXPORT_TYPE } from '@/utils/constants'
import { AJ_DASHBOARD_FIT_OPTIONS } from '@/views/report/ajreport/utils'

import HistoryPanel from './history-panel.vue'

defineOptions({ name: 'AjDesignerToolbar' })

withDefaults(
  defineProps<{
    currentSizeRangeIndex: number // 當前縮放檔位在 sizeRange 裡的下標；0 是最小檔、8 是最大檔
    defaultSizeIndex: number // 「預設比例」對應的檔位下標（index.vue 的 defaultSize.index）
    scaleNum: number | string // 當前縮放百分比，可能是小數或字串
    importRequest: (options: UploadRequestOptions) => Promise<unknown> // el-upload 的 http-request，匯入 ZIP
    snapEnabled?: boolean // 吸附對齊是否開啟
    historyItems?: HistoryItem[] // 操作歷史列表（utils/revoke.ts 的 list），開啟面板時由設計器重新整理
  }>(),
  {
    snapEnabled: false,
    historyItems: () => []
  }
)
defineEmits([
  'save',
  'preview',
  'undo',
  'redo',
  'toggle-snap',
  'set-size',
  'export',
  'history-open',
  'history-jump',
  'shortcut-help'
])

const uploadRef = ref<UploadInstance>()
const { STATIC, DYNAMIC, WITH_DATA_SET } = AJ_DASHBOARD_EXPORT_TYPE // 匯出方式，即介面引數 showDataSet
const canExportWithDataSet = checkPermi(['report:aj:data-set:query']) // 完整包需要資料集查詢許可權

/** 匯入結束後清空已選檔案（:limit="1"，不清空就選不了下一個） */
function clearImportFiles() {
  uploadRef.value?.clearFiles()
}

defineExpose({ clearImportFiles })
</script>

<template>
  <div class="top-button ml-9px h-40px flex flex-row leading-40px">
    <span class="btn" @click="$emit('save')">
      <ElTooltip class="item" effect="dark" content="儲存" placement="bottom">
        <i class="iconfont iconsave"></i>
      </ElTooltip>
    </span>
    <!-- 預覽：點圖示按已儲存的大屏設定「適配方式」預覽；下拉可臨時換一種適配方式（檢視頁帶 ajDashboardFit，不儲存） -->
    <span class="btn">
      <ul class="nav">
        <li>
          <ElTooltip
            class="item"
            effect="dark"
            content="預覽（按大屏設定的適配方式）"
            placement="bottom"
          >
            <i class="iconfont iconyulan" @click="$emit('preview')"></i>
          </ElTooltip>
          <Icon class="btn-arrow-icon" icon="ep:arrow-down" :size="10" />
          <ul>
            <li>
              <ElTooltip
                class="item"
                effect="dark"
                content="按已儲存的大屏設定「適配方式」"
                placement="right"
              >
                <div @click="$emit('preview')">按設定預覽</div>
              </ElTooltip>
            </li>
            <li v-for="option in AJ_DASHBOARD_FIT_OPTIONS" :key="option.code">
              <ElTooltip
                class="item"
                effect="dark"
                :content="option.tip + '（只本次預覽，不儲存）'"
                placement="right"
              >
                <div @click="$emit('preview', option.code)">{{ option.name }}預覽</div>
              </ElTooltip>
            </li>
          </ul>
        </li>
      </ul>
    </span>

    <span class="btn" @click="$emit('undo')">
      <ElTooltip class="item" effect="dark" content="撤銷" placement="bottom">
        <i class="iconfont iconundo"></i>
      </ElTooltip>
    </span>

    <span class="btn" @click="$emit('redo')">
      <ElTooltip class="item" effect="dark" content="恢復" placement="bottom">
        <i class="iconfont iconhuifubeifen"></i>
      </ElTooltip>
    </span>

    <!-- 操作歷史：點開時由設計器重新整理列表（history-open），點某一步跳過去（history-jump） -->
    <ElPopover trigger="click" placement="bottom-start" :width="300" @show="$emit('history-open')">
      <template #reference>
        <button type="button" class="btn bg-transparent" aria-label="操作歷史">
          <ElTooltip class="item" effect="dark" content="操作歷史" placement="bottom">
            <Icon icon="ep:clock" :size="16" />
          </ElTooltip>
        </button>
      </template>
      <HistoryPanel :items="historyItems" @jump="(index) => $emit('history-jump', index)" />
    </ElPopover>

    <!-- 吸附對齊：預設關閉，開啟後圖示高亮；原生按鈕，可鍵盤操作，aria-pressed 表示開關狀態 -->
    <button
      type="button"
      class="btn bg-transparent"
      :class="{ '!text-[#409eff]': snapEnabled }"
      aria-label="吸附對齊"
      :aria-pressed="snapEnabled"
      @click="$emit('toggle-snap')"
    >
      <ElTooltip
        class="item"
        effect="dark"
        :content="
          snapEnabled
            ? '吸附對齊（已開啟）：拖動單個元件靠近畫布或其他元件的邊緣、中心時自動對齊，點選關閉'
            : '吸附對齊（已關閉）：點選開啟'
        "
        placement="bottom"
      >
        <Icon icon="ep:magnet" :size="16" />
      </ElTooltip>
    </button>

    <button
      type="button"
      class="btn bg-transparent"
      aria-label="快捷鍵"
      @click="$emit('shortcut-help')"
    >
      <ElTooltip class="item" effect="dark" content="快捷鍵（?）" placement="bottom">
        <Icon icon="ep:help" :size="16" />
      </ElTooltip>
    </button>

    <span
      :class="{
        btn: true,
        'btn-disable': currentSizeRangeIndex === 0
      }"
      @click="$emit('set-size', 0)"
    >
      <ElTooltip
        class="item"
        :disabled="currentSizeRangeIndex === 0"
        effect="dark"
        content="縮小"
        placement="bottom"
      >
        <Icon icon="ep:minus" :size="16" />
      </ElTooltip>
    </span>
    <span
      :class="{
        btn: true,
        'scale-num': true,
        'btn-disable': currentSizeRangeIndex === defaultSizeIndex
      }"
      @click="$emit('set-size', 2)"
    >
      <ElTooltip
        class="item"
        :disabled="currentSizeRangeIndex === defaultSizeIndex"
        effect="dark"
        content="預設比例"
        placement="bottom"
      >
        <span> {{ parseInt(String(scaleNum)) }}% </span>
      </ElTooltip>
    </span>
    <span
      :class="{
        btn: true,
        'btn-disable': currentSizeRangeIndex === 8
      }"
      @click="$emit('set-size', 1)"
    >
      <ElTooltip
        class="item"
        :disabled="currentSizeRangeIndex === 8"
        effect="dark"
        content="放大"
        placement="bottom"
      >
        <Icon icon="ep:plus" :size="16" />
      </ElTooltip>
    </span>

    <span class="btn" v-hasPermi="['report:aj:dashboard:import']">
      <ElTooltip class="item" effect="dark" content="匯入" placement="bottom">
        <ElUpload
          ref="uploadRef"
          accept=".zip"
          :http-request="importRequest"
          :show-file-list="false"
          :limit="1"
        >
          <i class="iconfont icondaoru"></i>
        </ElUpload>
      </ElTooltip>
    </span>
    <span class="btn" v-hasPermi="['report:aj:dashboard:export']">
      <ul class="nav">
        <li>
          <i class="iconfont icondaochu"></i
          ><Icon class="btn-arrow-icon" icon="ep:arrow-down" :size="10" />
          <ul>
            <li>
              <ElTooltip class="item" effect="dark" content="適合當前系統" placement="right">
                <div @click="$emit('export', DYNAMIC)">匯出(包含資料集)</div>
              </ElTooltip>
            </li>
            <li>
              <ElTooltip class="item" effect="dark" content="適合跨系統" placement="right">
                <div @click="$emit('export', STATIC)">匯出(不包含資料集)</div>
              </ElTooltip>
            </li>
            <li>
              <ElTooltip
                class="item"
                effect="dark"
                :content="
                  canExportWithDataSet
                    ? '附帶資料集定義（SQL、指令碼），適合換環境匯入'
                    : '需要資料集查詢許可權，當前賬號沒有'
                "
                placement="right"
              >
                <div @click="$emit('export', WITH_DATA_SET)">匯出(完整包)</div>
              </ElTooltip>
            </li>
          </ul>
        </li>
      </ul>
    </span>
  </div>
</template>
