<template>
  <ContentWrap :body-style="{ padding: '0px' }" class="!mb-0">
    <!-- 表單設計器 -->
    <div
      class="h-[calc(100vh-var(--top-tool-height)-var(--tags-view-height)-var(--app-content-padding)-var(--app-content-padding)-2px)]"
    >
      <fc-designer class="my-designer" ref="designer" :config="designerConfig">
        <template #handle>
          <el-button size="small" type="primary" plain @click="showJson">生成JSON</el-button>
          <el-button size="small" type="success" plain @click="showOption">生成Options</el-button>
          <el-button size="small" type="danger" plain @click="showTemplate">生成元件</el-button>
        </template>
      </fc-designer>
    </div>
  </ContentWrap>

  <!-- 彈窗：表單預覽 -->
  <Dialog v-model="dialogVisible" :title="dialogTitle" max-height="600">
    <div v-if="dialogVisible" ref="editor">
      <el-button style="float: right" @click="copy(formData)">
        {{ t('common.copy') }}
      </el-button>
      <el-scrollbar height="580">
        <div>
          <pre><code v-dompurify-html="highlightedCode(formData)" class="hljs"></code></pre>
        </div>
      </el-scrollbar>
    </div>
  </Dialog>
</template>
<script lang="ts" setup>
import { useFormCreateDesigner } from '@/components/FormCreate'
import { useClipboard } from '@vueuse/core'
import { isString } from '@/utils/is'

import hljs from 'highlight.js' // 匯入程式碼高亮檔案
import 'highlight.js/styles/github.css' // 匯入程式碼高亮樣式
import xml from 'highlight.js/lib/languages/java'
import json from 'highlight.js/lib/languages/json'
import formCreate from '@form-create/element-ui'
import { useFcDesigner } from '@/plugins/formCreate/designer'

defineOptions({ name: 'InfraBuild' })

useFcDesigner() // 按需安裝表單設計器，需在渲染設計器之前

const { t } = useI18n() // 國際化
const message = useMessage() // 訊息

// 表單設計器配置
const designerConfig = ref({
  switchType: [], // 是否可以切換元件型別,或者可以相互切換的欄位
  autoActive: true, // 是否自動選中拖入的元件
  useTemplate: false, // 是否生成vue2語法的範本元件
  formOptions: {
    form: {
      labelWidth: '100px' // 設定預設的 label 寬度為 100px
    }
  }, // 定義表單配置預設值
  fieldReadonly: false, // 配置field是否可以編輯
  hiddenDragMenu: false, // 隱藏拖拽操作按鈕
  hiddenDragBtn: false, // 隱藏拖拽按鈕
  hiddenMenu: [], // 隱藏部分選單
  hiddenItem: [], // 隱藏部分元件
  hiddenItemConfig: {}, // 隱藏元件的部分設定項
  disabledItemConfig: {}, // 禁用元件的部分設定項
  showSaveBtn: false, // 是否顯示儲存按鈕
  showConfig: true, // 是否顯示右側的配置介面
  showBaseForm: true, // 是否顯示元件的基礎設定表單
  showControl: true, // 是否顯示元件聯動
  showPropsForm: true, // 是否顯示元件的屬性配置表單
  showEventForm: true, // 是否顯示元件的事件配置表單
  showValidateForm: true, // 是否顯示元件的驗證配置表單
  showFormConfig: true, // 是否顯示錶單配置
  showInputData: true, // 是否顯示錄入按鈕
  showDevice: true, // 是否顯示多端適配選項
  appendConfigData: [] // 定義渲染規則所需的formData
})
const designer = ref() // 表單設計器
const dialogVisible = ref(false) // 彈窗的是否展示
const dialogTitle = ref('') // 彈窗的標題
const formType = ref(-1) // 表單的型別：0 - 生成 JSON；1 - 生成 Options；2 - 生成元件
const formData = ref('') // 表單資料
useFormCreateDesigner(designer) // 表單設計器增強

/** 開啟彈窗 */
const openModel = (title: string) => {
  dialogVisible.value = true
  dialogTitle.value = title
}

/** 生成 JSON */
const showJson = () => {
  openModel('生成 JSON')
  formType.value = 0
  formData.value = designer.value.getRule()
}

/** 生成 Options */
const showOption = () => {
  openModel('生成 Options')
  formType.value = 1
  formData.value = designer.value.getOption()
}

/** 生成元件 */
const showTemplate = () => {
  openModel('生成元件')
  formType.value = 2
  formData.value = makeTemplate()
}

const makeTemplate = () => {
  const rule = designer.value.getRule()
  const opt = designer.value.getOption()
  return `<template>
    <form-create
      v-model:api="fApi"
      :rule="rule"
      :option="option"
      @submit="onSubmit"
    ></form-create>
  </template>
  <script setup lang=ts>
    const faps = ref(null)
    const rule = ref('')
    const option = ref('')
    const init = () => {
      rule.value = formCreate.parseJson('${formCreate.toJson(rule).replaceAll('\\', '\\\\')}')
      option.value = formCreate.parseJson('${JSON.stringify(opt)}')
    }
    const onSubmit = (formData) => {
      //todo 提交表單
    }
    init()
  <\/script>`
}

/** 複製 **/
const copy = async (text: string) => {
  const textToCopy = JSON.stringify(text, null, 2)
  const { copy, copied, isSupported } = useClipboard({ legacy: true, source: textToCopy })
  if (!isSupported) {
    message.error(t('common.copyError'))
  } else {
    await copy()
    if (unref(copied)) {
      message.success(t('common.copySuccess'))
    }
  }
}

/**
 * 程式碼高亮
 */
const highlightedCode = (code: string) => {
  // 處理語言和程式碼
  let language = 'json'
  if (formType.value === 2) {
    language = 'xml'
  }
  // debugger
  if (!isString(code)) {
    code = JSON.stringify(code, null, 2)
  }
  // 高亮
  const result = hljs.highlight(code, { language: language, ignoreIllegals: true })
  return result.value || '&nbsp;'
}

/** 初始化 **/
onMounted(async () => {
  // 註冊程式碼高亮的各種語言
  hljs.registerLanguage('xml', xml)
  hljs.registerLanguage('json', json)
})
</script>

<style>
.my-designer {
  ._fc-l,
  ._fc-m,
  ._fc-r {
    border-top: none;
  }
}
</style>
