<script lang="ts" setup>
import { useConfigGlobal } from '@/hooks/web/useConfigGlobal'
import type { ZxcvbnResult } from '@zxcvbn-ts/core'
import { zxcvbn } from '@zxcvbn-ts/core'
import { useDesign } from '@/hooks/web/useDesign'

defineOptions({ name: 'InputPassword' })

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('input-password')

const props = defineProps({
  // 是否顯示密碼強度
  strength: { type: Boolean, default: false },
  modelValue: { type: String, default: '' }
})

watch(
  () => props.modelValue,
  (val: string) => {
    if (val === unref(valueRef)) return
    valueRef.value = val
  }
)

const { configGlobal } = useConfigGlobal()

const emit = defineEmits(['update:modelValue'])

const attrs = useAttrs()

// 傳給 ElInput 的 type：顯式傳入的 type，預設 password。
// 按 ElInput 的優先順序，showPassword 開啟時原生 input 的 type 由顯隱狀態決定（password / text），
// 此值僅在 showPassword 關閉時決定原生 type（同時傳 type="email" 與 showPassword 時為 password，切換顯示後為 text）
const getInputType = () => (attrs.type as string | undefined) ?? 'password'

// 密碼顯隱：採用 ElInput 內建 showPassword（禁用、空值時不顯示，原生狀態與指標，不佔用 suffix 插槽）；
// 顯式傳入的 showPassword / show-password 決定是否開啟（空字串視為 true），未傳入時僅 type 為 password 才開啟
const getShowPassword = () => {
  const value = attrs.showPassword ?? attrs['show-password']
  if (value === undefined) return getInputType() === 'password'
  return value !== false
}

// 輸入框的值
const valueRef = ref(props.modelValue)

// 監聽
watch(
  () => valueRef.value,
  (val: string) => {
    emit('update:modelValue', val)
  }
)

// 取得密碼強度
const getPasswordStrength = computed(() => {
  const value = unref(valueRef)
  const zxcvbnRef = zxcvbn(unref(valueRef)) as ZxcvbnResult
  return value ? zxcvbnRef.score : -1
})
</script>

<template>
  <div :class="[prefixCls, `${prefixCls}--${configGlobal?.size}`]">
    <ElInput
      v-model="valueRef"
      v-bind="$attrs"
      :show-password="getShowPassword()"
      :type="getInputType()"
    />
    <div
      v-if="strength"
      :class="`${prefixCls}__bar`"
      class="relative mb-6px ml-auto mr-auto mt-10px h-6px"
    >
      <div :class="`${prefixCls}__bar--fill`" :data-score="getPasswordStrength"></div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
$prefix-cls: #{$namespace}-input-password;

.#{$prefix-cls} {
  :deep(.#{$elNamespace}-input__clear) {
    margin-left: 5px;
  }

  &__bar {
    background-color: var(--el-text-color-disabled);
    border-radius: var(--el-border-radius-base);

    &::before,
    &::after {
      position: absolute;
      z-index: 10;
      display: block;
      width: 20%;
      height: inherit;
      background-color: transparent;
      border-color: var(--el-color-white);
      border-style: solid;
      border-width: 0 5px;
      content: '';
    }

    &::before {
      left: 20%;
    }

    &::after {
      right: 20%;
    }

    &--fill {
      position: absolute;
      width: 0;
      height: inherit;
      background-color: transparent;
      border-radius: inherit;
      transition:
        width 0.5s ease-in-out,
        background 0.25s;

      &[data-score='0'] {
        width: 20%;
        background-color: var(--el-color-danger);
      }

      &[data-score='1'] {
        width: 40%;
        background-color: var(--el-color-danger);
      }

      &[data-score='2'] {
        width: 60%;
        background-color: var(--el-color-warning);
      }

      &[data-score='3'] {
        width: 80%;
        background-color: var(--el-color-success);
      }

      &[data-score='4'] {
        width: 100%;
        background-color: var(--el-color-success);
      }
    }
  }

  &--mini > &__bar {
    border-radius: var(--el-border-radius-small);
  }
}
</style>
