<template>
  <div class="markdown-editor overflow-hidden b-1px border-solid border-[var(--el-border-color)]">
    <div
      class="flex min-h-42px items-center justify-between px-8px py-4px b-b-1 border-solid border-[var(--el-border-color-lighter)] bg-[var(--el-fill-color-light)]"
    >
      <div class="flex items-center gap-2px">
        <el-tooltip v-for="action in toolbarActions" :key="action.name" :content="action.name">
          <el-button text class="!h-32px !w-32px !p-0" @click="insertSyntax(action)">
            <Icon :icon="action.icon" />
          </el-button>
        </el-tooltip>
      </div>
      <el-radio-group v-model="mode" size="small">
        <el-radio-button value="edit">編輯</el-radio-button>
        <el-radio-button value="preview">預覽</el-radio-button>
      </el-radio-group>
    </div>
    <!-- 編輯模式 -->
    <el-input
      v-show="mode === 'edit'"
      ref="inputRef"
      :model-value="content"
      type="textarea"
      resize="none"
      :placeholder="placeholder"
      :input-style="{ height }"
      @update:model-value="emit('update:modelValue', $event)"
    />
    <!-- 預覽模式 -->
    <el-scrollbar
      v-show="mode === 'preview'"
      :height="height"
      class="box-border p-16px bg-[var(--el-bg-color)]"
    >
      <MarkdownView
        v-if="content"
        :content="content"
        :html="html"
        :linkify="linkify"
        :breaks="breaks"
      />
      <el-empty v-else description="暫無可預覽內容" :image-size="64" />
    </el-scrollbar>
  </div>
</template>

<script setup lang="ts">
import type { InputInstance } from 'element-plus'
import MarkdownView from '@/components/MarkdownView/index.vue'

/** Markdown 編輯器：工具列快捷語法插入 + 編輯/預覽切換 */
defineOptions({ name: 'MarkdownEditor' })

interface ToolbarAction {
  name: string
  icon: string
  prefix: string
  suffix: string
  placeholder: string
}

const props = withDefaults(
  defineProps<{
    modelValue?: string
    placeholder?: string
    height?: string
    // 以下預覽渲染選項同 markdown-it，預設關閉；呼叫方按儲存時的渲染選項開啟，使預覽與儲存結果一致
    html?: boolean // 是否渲染內嵌 HTML（預覽經 DOMPurify 淨化）
    linkify?: boolean // 是否自動識別連結
    breaks?: boolean // 是否將單個換行渲染為 <br>
  }>(),
  {
    placeholder: '請輸入 Markdown 內容',
    height: '420px'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const mode = ref<'edit' | 'preview'>('edit')
const inputRef = ref<InputInstance>()
const content = computed(() => props.modelValue || '')

// 工具列快捷語法配置
const toolbarActions: ToolbarAction[] = [
  { name: '標題', icon: 'lucide:heading-2', prefix: '## ', suffix: '', placeholder: '標題' },
  { name: '粗體', icon: 'lucide:bold', prefix: '**', suffix: '**', placeholder: '粗體文字' },
  { name: '斜體', icon: 'lucide:italic', prefix: '*', suffix: '*', placeholder: '斜體文字' },
  { name: '引用', icon: 'lucide:quote', prefix: '> ', suffix: '', placeholder: '引用內容' },
  {
    name: '連結',
    icon: 'lucide:link',
    prefix: '[',
    suffix: '](https://)',
    placeholder: '連結文字'
  },
  {
    name: '圖片',
    icon: 'lucide:image',
    prefix: '![',
    suffix: '](https://)',
    placeholder: '圖片描述'
  },
  { name: '程式碼', icon: 'lucide:code-2', prefix: '`', suffix: '`', placeholder: '程式碼' },
  { name: '無序列表', icon: 'lucide:list', prefix: '- ', suffix: '', placeholder: '列表項' }
]

// 在游標處插入快捷語法，有選中文字時包裹選中內容，否則填入佔位文字
const insertSyntax = async (action: ToolbarAction) => {
  const textarea = inputRef.value?.textarea
  if (!textarea) return
  const start = textarea.selectionStart
  const end = textarea.selectionEnd
  const selectedText = content.value.slice(start, end) || action.placeholder
  const insertedText = `${action.prefix}${selectedText}${action.suffix}`
  const value = `${content.value.slice(0, start)}${insertedText}${content.value.slice(end)}`
  emit('update:modelValue', value)
  await nextTick()
  textarea.focus()
  textarea.setSelectionRange(
    start + action.prefix.length,
    start + action.prefix.length + selectedText.length
  )
}
</script>

<style scoped lang="scss">
/* 覆蓋 element-plus textarea 內部樣式，unocss 無法作用於深層節點 */
.markdown-editor {
  :deep(.el-textarea__inner) {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    line-height: 1.7;
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }
}
</style>
