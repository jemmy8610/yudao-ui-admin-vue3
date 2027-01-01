<!--
 * @Descripttion: 元件右鍵選單
 * @Author: qianlishi
 * @Date: 2021-6-25 14:48:27
 * @LastEditors: qianlishi
 * @LastEditTime: 2023-3-6 17:38:44
-->
<script lang="ts" setup>
import type { LayerAlign } from '../composables/use-layer'

defineOptions({ name: 'ContentMenu' })

const props = defineProps<{
  styleObj?: Record<string, any>
  visible?: boolean
}>()
const emit = defineEmits<{
  'update:visible': [visible: boolean]
  deleteLayer: []
  lockLayer: []
  unlockLayer: []
  copyLayer: []
  moveLayerToTop: []
  moveLayerToBottom: []
  moveLayerUp: []
  moveLayerDown: []
  alignment: [align: LayerAlign]
  groupLayer: []
  ungroupLayer: []
}>()

const message = useMessage()

/** 選單開啟期間，點選頁面任意處關閉 */
function closeMenu() {
  emit('update:visible', false)
}

watch(
  () => props.visible,
  (value) => {
    if (value) {
      document.body.addEventListener('click', closeMenu)
    } else {
      document.body.removeEventListener('click', closeMenu)
    }
  }
)

/** 刪除圖層：確認後再通知設計器 */
async function handleDeleteLayer() {
  try {
    await message.confirm('是否刪除所選圖層?', '提示')
  } catch {
    message.info('已取消刪除')
    return
  }
  emit('deleteLayer')
  message.success('刪除成功!')
}

/** 選單項；name 為 singleSelect 的只在單選時顯示，mulSelect 的只在多選時顯示，grouped 的只在涉及編組時顯示 */
const menuItems: {
  label: string
  icon: string
  name?: 'singleSelect' | 'mulSelect' | 'grouped'
  onClick: () => void
}[] = [
  { label: '刪除圖層', icon: 'iconguanbi', onClick: handleDeleteLayer },
  { label: '鎖定圖層', icon: 'iconfuzhi1', name: 'singleSelect', onClick: () => emit('lockLayer') },
  {
    label: '解除鎖定',
    icon: 'iconfuzhi1',
    name: 'singleSelect',
    onClick: () => emit('unlockLayer')
  },
  { label: '複製圖層', icon: 'iconfuzhi1', onClick: () => emit('copyLayer') },
  { label: '編組', icon: 'iconfuzhi1', name: 'mulSelect', onClick: () => emit('groupLayer') },
  { label: '解除編組', icon: 'iconfuzhi1', name: 'grouped', onClick: () => emit('ungroupLayer') },
  {
    label: '置頂圖層',
    icon: 'iconjinlingyingcaiwangtubiao01',
    name: 'singleSelect',
    onClick: () => emit('moveLayerToTop')
  },
  {
    label: '置底圖層',
    icon: 'iconleft-copy',
    name: 'singleSelect',
    onClick: () => emit('moveLayerToBottom')
  },
  {
    label: '上移一層',
    icon: 'iconjinlingyingcaiwangtubiao01',
    name: 'singleSelect',
    onClick: () => emit('moveLayerUp')
  },
  {
    label: '下移一層',
    icon: 'iconleft-copy',
    name: 'singleSelect',
    onClick: () => emit('moveLayerDown')
  },
  {
    label: '左對齊',
    icon: 'iconzhankai',
    name: 'mulSelect',
    onClick: () => emit('alignment', 'left')
  },
  {
    label: '右對齊',
    icon: 'iconzhankai',
    name: 'mulSelect',
    onClick: () => emit('alignment', 'right')
  },
  {
    label: '左右居中對齊',
    icon: 'iconzhankai',
    name: 'mulSelect',
    onClick: () => emit('alignment', 'horizontal_center')
  },
  {
    label: '上對齊',
    icon: 'iconzhankai',
    name: 'mulSelect',
    onClick: () => emit('alignment', 'top')
  },
  {
    label: '下對齊',
    icon: 'iconzhankai',
    name: 'mulSelect',
    onClick: () => emit('alignment', 'bottom')
  },
  {
    label: '上下居中對齊',
    icon: 'iconzhankai',
    name: 'mulSelect',
    onClick: () => emit('alignment', 'vertical_center')
  }
]

/** 解除安裝 */
onBeforeUnmount(() => {
  document.body.removeEventListener('click', closeMenu)
})
</script>

<template>
  <div
    v-show="visible"
    class="fixed z-99999 w-160px list-none bg-[#27343e] p-0 text-[#bcc9d4] shadow-[0_2px_6px_rgb(0_0_0/10%)]"
    :style="styleObj"
  >
    <!-- name 供 useLayer 按單選、多選、是否有編組顯示或隱藏對應的選單項 -->
    <div
      v-for="item in menuItems"
      :key="item.label"
      class="relative z-10000 cursor-pointer list-none px-12px py-8px text-12px"
      :name="item.name"
      @click="item.onClick"
    >
      <!-- !text-12px：壓過 iconfont.scss 裡 .iconfont 的 16px -->
      <i class="iconfont !text-12px" :class="item.icon"></i> {{ item.label }}
    </div>
  </div>
</template>
