<template>
  <el-select v-model="tagIds" placeholder="請選擇使用者標籤" clearable multiple class="!w-240px">
    <el-option v-for="tag in tags" :key="tag.id" :label="tag.name" :value="tag.id" />
  </el-select>
  <el-button
    v-if="showAdd"
    type="primary"
    class="ml-2"
    link
    @click="openForm('create')"
    v-hasPermi="['member:tag:create']"
  >
    新增標籤
  </el-button>

  <!-- 表單彈窗：新增 -->
  <TagForm ref="formRef" @success="getList" />
</template>

<script lang="ts" setup>
import * as TagApi from '@/api/member/tag'
import TagForm from '@/views/member/tag/TagForm.vue'

defineOptions({ name: 'MemberTagSelect' })

const props = defineProps({
  /** 下拉框選中值 **/
  modelValue: {
    type: Array,
    default: undefined
  },
  /** 是否顯示“新增標籤”按鈕 **/
  showAdd: {
    type: Boolean,
    default: false
  }
})
const emit = defineEmits(['update:modelValue'])
defineExpose({
  showAdd: props.showAdd
})

const tagIds = computed({
  get() {
    return props.modelValue
  },
  set(value: any) {
    emit('update:modelValue', value)
  }
})

const tags = ref<TagApi.TagVO[]>([])

const getList = async () => {
  tags.value = await TagApi.getSimpleTagList()
}

/** 新增使用者標籤表單彈框 */
const formRef = ref()
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id)
}

/** 初始化 */
onMounted(() => {
  getList()
})
</script>
