<script lang="ts" setup>
import { useUpload } from '@/components/UploadFile/src/useUpload'

defineOptions({ name: 'CustomUpload' })

const props = withDefaults(
  defineProps<{
    value?: string
  }>(),
  {
    value: ''
  }
)
const emit = defineEmits<{
  'update:value': [uploadImgUrl: string]
  change: [uploadImgUrl: string]
}>()

const message = useMessage()
const uploadImgUrl = ref(props.value)
const fileInputRef = ref<HTMLInputElement>()

/** 回傳當前地址 */
function emitValue() {
  emit('update:value', uploadImgUrl.value)
  emit('change', uploadImgUrl.value)
}

/** 選擇檔案後：只接受圖片 */
function getImages(event) {
  const file = event.target.files[0]
  if (!file) {
    return
  }
  const type = file.type.split('/')[0]
  if (type === 'image') {
    upload(file)
  } else {
    message.warning('只能上傳圖片格式')
  }
}

/** 上傳走宿主檔案服務，直接使用返回的完整地址 */
async function upload(file) {
  let url: string
  try {
    url = await useUpload().httpRequest(file)
  } catch (error: any) {
    message.error(error?.message || '上傳失敗！')
    return
  }
  uploadImgUrl.value = url
  emitValue()
}

/** 手動輸入或清空地址 */
function changeInput(val) {
  if (val) {
    uploadImgUrl.value = val
  } else {
    fileInputRef.value!.value = ''
    uploadImgUrl.value = ''
  }
  emitValue()
}
</script>

<template>
  <div>
    <ElInput clearable v-model.trim="uploadImgUrl" size="small" @change="changeInput">
      <template #append>
        <i class="iconfont iconfolder-o"></i>
        <input type="file" class="file" ref="fileInputRef" @change="getImages" />
      </template>
    </ElInput>
  </div>
</template>
