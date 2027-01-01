<script lang="ts" setup>
import { isNumber } from '@/utils/is'

// 關閉自動透傳：attrs 只經範本中的 getBindValue() 轉發一次，避免透傳在顯式 align-center 之後再次合併原始值
defineOptions({ name: 'Dialog', inheritAttrs: false })

const { t } = useI18n()
const slots = useSlots()
const emits = defineEmits(['update:modelValue'])

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: 'Dialog' },
  fullscreen: { type: Boolean, default: true },
  defaultFullscreen: { type: Boolean, default: false },
  // 未傳時不設預設值，由 ElDialog 使用 Element Plus 預設寬度 50%
  width: { type: [String, Number] },
  scroll: { type: Boolean, default: false }, // 是否開啟捲軸。如果是的話，按照 maxHeight 設定最大高度
  maxHeight: { type: [String, Number], default: '400px' },
  loading: { type: Boolean, default: false },
  // 點選遮罩是否關閉：預設 false。宣告為 prop 後，未傳與顯式 undefined 都取預設值，
  // close-on-click-modal / closeOnClickModal 由 Vue 統一歸一化，空布林屬性按 true 處理
  closeOnClickModal: { type: Boolean, default: false }
})

const attrs = useAttrs()

// 轉發給 ElDialog 的 attrs + props（class/style/事件/aria/append-to-body 等原樣轉發）。
// 在渲染時呼叫而非 computed：attrs 起初為空時整體展開不會建立依賴，渲染時讀取總能拿到最新 attrs。
// align-center 由下方 alignCenter 單獨傳入，這裡剔除原始值
const getBindValue = () => {
  const delArr: string[] = [
    'fullscreen',
    'defaultFullscreen',
    'title',
    'maxHeight',
    'loading',
    'closeOnClickModal',
    'alignCenter',
    'align-center'
  ]
  const obj = { ...attrs, ...props }
  for (const key in obj) {
    if (delArr.indexOf(key) !== -1) {
      delete obj[key]
    }
  }
  return obj
}

// 預設垂直居中：用 ElDialog 自帶 align-center，不改全域性遮罩樣式，原生 el-dialog 不受影響。
// 呼叫方傳了 align-center（含 false）時原樣透傳；傳了 top 時交回 ElDialog 預設；值為 undefined 視為未傳。
// 按鍵讀取 attrs 會被追蹤，動態增刪這些屬性時同樣更新
const alignCenter = computed(() => {
  const explicit = attrs.alignCenter !== undefined ? attrs.alignCenter : attrs['align-center']
  if (explicit !== undefined) return explicit as boolean
  return attrs.top !== undefined ? undefined : true
})

const isFullscreen = ref(props.defaultFullscreen)

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      isFullscreen.value = props.defaultFullscreen
    }
  }
)

const toggleFull = () => {
  isFullscreen.value = !unref(isFullscreen)
}

const dialogHeight = ref(isNumber(props.maxHeight) ? `${props.maxHeight}px` : props.maxHeight)

watch(
  () => isFullscreen.value,
  async (val: boolean) => {
    await nextTick()
    if (val) {
      const windowHeight = document.documentElement.offsetHeight
      dialogHeight.value = `${windowHeight - 55 - 60 - (slots.footer ? 63 : 0)}px`
    } else {
      dialogHeight.value = isNumber(props.maxHeight) ? `${props.maxHeight}px` : props.maxHeight
    }
  },
  {
    immediate: true
  }
)

// maxHeight 變化時同步高度；全屏時保持全屏高度，退出全屏時由上方 watch 取最新 maxHeight
watch(
  () => props.maxHeight,
  (val) => {
    if (unref(isFullscreen)) return
    dialogHeight.value = isNumber(val) ? `${val}px` : val
  }
)

const dialogStyle = computed(() => {
  return {
    height: unref(dialogHeight)
  }
})

const closing = ref(false)

function closeHandler() {
  emits('update:modelValue', false)
  closing.value = true
}

function closedHandler() {
  closing.value = false
}
</script>

<template>
  <!-- 順序即合併優先順序：v-bind 之前是可被呼叫方 attrs 覆蓋的預設值（與原自動透傳後合併的效果一致），之後是元件自身決定的值 -->
  <ElDialog
    destroy-on-close
    lock-scroll
    draggable
    :show-close="false"
    v-bind="getBindValue()"
    :align-center="alignCenter"
    :close-on-click-modal="closeOnClickModal"
    :fullscreen="isFullscreen"
    :width="width"
    class="com-dialog"
    @close="closeHandler"
    @closed="closedHandler"
  >
    <template #header="{ close }">
      <div class="relative h-54px flex items-center justify-between pl-15px pr-15px">
        <slot name="title">
          {{ title }}
        </slot>
        <div
          class="absolute right-15px top-[50%] h-54px flex translate-y-[-50%] items-center justify-between"
        >
          <!-- 原生 button，可鍵盤聚焦並帶可存取名稱（與佈局工具列一致） -->
          <button
            v-if="fullscreen"
            :aria-label="t(isFullscreen ? 'layout.exitFullscreen' : 'layout.enterFullscreen')"
            :aria-pressed="isFullscreen"
            class="com-dialog__action mr-10px"
            type="button"
            @click="toggleFull"
          >
            <Icon
              class="is-hover cursor-pointer"
              :icon="
                isFullscreen ? 'radix-icons:exit-full-screen' : 'radix-icons:enter-full-screen'
              "
              color="var(--el-color-info)"
              hover-color="var(--el-color-primary)"
            />
          </button>
          <button
            :aria-label="t('common.close')"
            class="com-dialog__action"
            type="button"
            @click.stop="close"
          >
            <Icon
              class="is-hover cursor-pointer"
              icon="ep:close"
              hover-color="var(--el-color-primary)"
              color="var(--el-color-info)"
            />
          </button>
        </div>
      </div>
    </template>

    <div v-loading="loading" :style="loading ? { minHeight: '120px' } : undefined">
      <template v-if="!loading">
        <ElScrollbar v-if="scroll" :style="dialogStyle">
          <slot></slot>
        </ElScrollbar>
        <slot v-else></slot>
      </template>
    </div>
    <template v-if="slots.footer" #footer>
      <div :style="{ 'pointer-events': closing ? 'none' : 'auto' }">
        <slot name="footer"></slot>
      </div>
    </template>
  </ElDialog>
</template>

<style lang="scss">
// :where 不增加優先順序，只重設原生 button 預設樣式，保留 focus outline
:where(.com-dialog__action) {
  display: inline-flex;
  align-items: center;
  padding: 0;
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: transparent;
  border: 0;
}

.com-dialog {
  .#{$elNamespace}-overlay-dialog {
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .#{$elNamespace}-dialog {
    margin: 0 !important;

    &__header {
      height: 54px;
      padding: 0;
      margin-right: 0 !important;
      border-bottom: 1px solid var(--el-border-color);
    }

    &__body {
      padding: 15px !important;
    }

    &__footer {
      border-top: 1px solid var(--el-border-color);
    }

    &__headerbtn {
      top: 0;
    }
  }
}
</style>
