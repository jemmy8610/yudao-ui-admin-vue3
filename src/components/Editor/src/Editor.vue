<script lang="ts" setup>
import { PropType } from 'vue'
import { Editor, Toolbar } from '@wangeditor-next/editor-for-vue'
import { i18nChangeLanguage, IDomEditor, IEditorConfig } from '@wangeditor-next/editor'
import { isNumber } from '@/utils/is'
import { ElMessage } from 'element-plus'
import { useLocaleStore } from '@/store/modules/locale'
import { useUpload } from '@/components/UploadFile/src/useUpload'
import merge from 'lodash-es/merge'

defineOptions({ name: 'Editor' })

type InsertFnType = (url: string, alt: string, href: string) => void
type InsertVideoFnType = (src: string, poster: string) => void // 影片插入回撥：影片地址、封面地址

const localeStore = useLocaleStore()

// wangEditor 介面語言跟隨無重新整理語言切換：immediate 保持初始化時設定一次
watch(
  () => localeStore.getCurrentLocale.lang,
  (lang) => i18nChangeLanguage(lang),
  { immediate: true }
)

const props = defineProps({
  editorId: { type: String, default: 'wangEditor-1' },
  height: { type: [Number, String], default: '500px' },
  editorConfig: {
    type: Object as PropType<Partial<IEditorConfig>>,
    default: () => undefined
  },
  readonly: { type: Boolean, default: false },
  modelValue: { type: String, default: '' },
  directory: { type: String, default: 'editor-default' },
  uploadImage: Function as PropType<(file: File) => Promise<string>>,
  uploadVideo: Function as PropType<(file: File) => Promise<string>>
})

const emit = defineEmits(['change', 'update:modelValue'])

// 使用專案的上傳方法，實現逐個檔案上傳
const { httpRequest: imageHttpRequest } = useUpload(`${props.directory}-image`)
const { httpRequest: videoHttpRequest } = useUpload(`${props.directory}-video`)

// 編輯器例項，必須用 shallowRef
const editorRef = shallowRef<IDomEditor>()

const valueHtml = ref('')

watch(
  () => props.modelValue,
  (val: string) => {
    if (!val) {
      val = ''
    }
    if (val === unref(valueHtml)) return
    valueHtml.value = val
  },
  {
    immediate: true
  }
)

// 外部清空兜底：內層 Editor 僅在 modelValue 與其 onChange 記錄的值不同時才 setHtml，而初值經 createEditor 渲染、
// 不觸發 onChange，導致初值後的首次外部清空被內層跳過。post 回撥在本元件及內層 Editor（含其 watch）更新後執行，
// 此時編輯器仍非空才補一次清空；內層已正常清空時 isEmpty() 為 true，不會重複操作
watch(
  () => props.modelValue,
  (val) => {
    if (val) return
    const editor = editorRef.value
    if (!editor || editor.isEmpty()) return
    editor.setHtml('')
  },
  { flush: 'post' }
)

// 監聽
watch(
  () => valueHtml.value,
  (val: string) => {
    emit('update:modelValue', val)
  }
)
watch(
  () => props.readonly,
  async (val) => {
    // 特殊：等待 editorRef 渲染完成
    if (!editorRef.value) {
      await nextTick()
    }
    if (val) {
      editorRef.value?.disable()
    } else {
      editorRef.value?.enable()
    }
  }
)

// 內層 Editor 在其 onMounted 中按當時的 modelValue 同步 createEditor，本元件 onMounted 緊隨其後，記錄建立所用內容
let createdHtml: string | undefined
onMounted(() => {
  createdHtml = valueHtml.value
})

const handleCreated = (editor: IDomEditor) => {
  editorRef.value = editor
  // onCreated 為非同步觸發：期間 modelValue 若已變化，內層 watch 因例項未就緒丟棄了 setHtml，這裡補同步一次；
  // 初值未變化時不呼叫 setHtml，避免寫入撤銷棧、搶佔焦點和多餘的 change
  if (createdHtml !== undefined && valueHtml.value !== createdHtml) {
    editor.setHtml(valueHtml.value)
  }
}

// 編輯器配置
const editorConfig = computed((): IEditorConfig => {
  return merge(
    {
      placeholder: '請輸入內容...',
      readOnly: props.readonly,
      customAlert: (s: string, t: string) => {
        switch (t) {
          case 'success':
            ElMessage.success(s)
            break
          case 'info':
            ElMessage.info(s)
            break
          case 'warning':
            ElMessage.warning(s)
            break
          case 'error':
            ElMessage.error(s)
            break
          default:
            ElMessage.info(s)
            break
        }
      },
      autoFocus: false,
      scroll: true,
      EXTEND_CONF: {
        mentionConfig: {
          showModal: () => {},
          hideModal: () => {}
        }
      },
      MENU_CONF: {
        ['uploadImage']: {
          // 單個檔案的最大體積限制，預設為 2M
          maxFileSize: 10 * 1024 * 1024,
          // 最多可上傳幾個檔案，預設為 100
          maxNumberOfFiles: 100,
          // 選擇檔案時的型別限制，預設為 ['image/*'] 。如不想限制，則設定為 []
          allowedFileTypes: ['image/*'],

          // 使用 customUpload 實現逐個檔案上傳，複用專案的 httpRequest
          async customUpload(file: File, insertFn: InsertFnType) {
            try {
              const url = props.uploadImage
                ? await props.uploadImage(file)
                : await imageHttpRequest({
                    file: file as any,
                    onProgress: () => {},
                    onSuccess: () => {},
                    onError: () => {}
                  } as any).then((res: any) => res.data?.data || res.data)
              // 相容前端直連上傳和後端上傳兩種模式的返回格式（res.data?.data || res.data）
              insertFn(url, 'image', url)
            } catch (error: any) {
              ElMessage.error(error.msg || '圖片上傳失敗')
              console.error('Upload error:', error)
            }
          }
        },
        ['uploadVideo']: {
          // 單個檔案的最大體積限制，預設為 10M
          maxFileSize: 1024 * 1024 * 1024,
          // 最多可上傳幾個檔案，預設為 100
          maxNumberOfFiles: 10,
          // 選擇檔案時的型別限制，預設為 ['video/*'] 。如不想限制，則設定為 []
          allowedFileTypes: ['video/*'],

          // 使用 customUpload 實現逐個檔案上傳，複用專案的 httpRequest
          async customUpload(file: File, insertFn: InsertVideoFnType) {
            try {
              const url = props.uploadVideo
                ? await props.uploadVideo(file)
                : await videoHttpRequest({
                    file: file as any,
                    onProgress: () => {},
                    onSuccess: () => {},
                    onError: () => {}
                  } as any).then((res: any) => res.data?.data || res.data)
              // 相容前端直連上傳和後端上傳兩種模式的返回格式（res.data?.data || res.data）
              // 上傳的影片沒有封面，封面地址傳空
              insertFn(url, '')
            } catch (error: any) {
              ElMessage.error(error.msg || '影片上傳失敗')
              console.error('Upload error:', error)
            }
          }
        }
      },
      uploadImgShowBase64: true
    },
    props.editorConfig || {}
  )
})

const editorStyle = computed(() => {
  return {
    height: isNumber(props.height) ? `${props.height}px` : props.height,
    width: '100%'
  }
})

// 回撥函式
const handleChange = (editor: IDomEditor) => {
  emit('change', editor)
}

// 元件銷燬時，及時銷燬編輯器
onBeforeUnmount(() => {
  const editor = unref(editorRef.value)

  // 銷燬，並移除 editor
  editor?.destroy()
})

const getEditorRef = async (): Promise<IDomEditor> => {
  await nextTick()
  return unref(editorRef.value) as IDomEditor
}

defineExpose({
  getEditorRef
})
</script>

<template>
  <div class="w-full min-w-0 border-1 border-solid border-[var(--el-border-color)] z-10">
    <!-- 工具列 -->
    <Toolbar
      :editor="editorRef"
      :editorId="editorId"
      class="border-0 b-b-1 border-solid border-[var(--el-border-color)]"
    />
    <!-- 編輯器 -->
    <Editor
      v-model="valueHtml"
      :defaultConfig="editorConfig"
      :editorId="editorId"
      :style="editorStyle"
      @on-change="handleChange"
      @on-created="handleCreated"
    />
  </div>
</template>

<style src="@wangeditor-next/editor/dist/css/style.css"></style>
