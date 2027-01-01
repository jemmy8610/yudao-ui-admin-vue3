<script lang="ts" setup>
import { camelize, useAttrs } from 'vue'
import { dropdownProps } from 'element-plus'
import { useLocaleStore } from '@/store/modules/locale'
import { useLocale } from '@/hooks/web/useLocale'
import { useDesign } from '@/hooks/web/useDesign'

// 屬性由下方 getDropdownAttrs / getTriggerAttrs 分配，不自動落到 ElDropdown 根節點
defineOptions({ name: 'LocaleDropdown', inheritAttrs: false })

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('locale-dropdown')

withDefaults(defineProps<{ color?: string }>(), { color: '' })

const { t } = useI18n()

const localeStore = useLocaleStore()

const langMap = computed(() => localeStore.getLocaleMap)

// 目前語言，對應選單項禁用
const currentLang = computed(() => localeStore.getCurrentLocale.lang)

const { changeLocale } = useLocale()

// 不重新整理頁面切換語言，保留目前路由、頁籤快取與未儲存的輸入；
// changeLocale 同步切換 vue-i18n、Element Plus 語言、html lang 並持久化，是否已是目前語言由其判斷
const setLang = (lang: LocaleType) => {
  changeLocale(lang)
}

// 外部屬性分配（將屬性透傳到原生觸發按鈕）：
// - class 與原先一樣同時作用在 ElDropdown 外層和觸發按鈕上；
// - ElDropdown 自身的 props（trigger、placement、disabled、id、tabindex 等，id / tabindex 由 ElDropdown 設到觸發按鈕上）
//   及其 visible-change、command 事件仍交給 ElDropdown；
// - 其餘屬性（title、aria-*、data-*、style、focus / keydown 等原生事件）落到觸發按鈕上；
// - click 宣告為元件事件，不進入 attrs，由元件統一 emit，父級 @click.once 由 Vue 按元件例項只觸發一次
const emit = defineEmits(['click'])
const attrs = useAttrs()
const dropdownAttrKeys = new Set([
  ...Object.keys(dropdownProps),
  'onVisibleChange',
  'onVisibleChangeOnce',
  'onCommand',
  'onCommandOnce'
])
const isDropdownAttr = (key: string) => key === 'class' || dropdownAttrKeys.has(camelize(key))
// 每次渲染時按目前 attrs 計算（attrs 非響應式，不用 computed）
const pickAttrs = (toDropdown: boolean) =>
  Object.fromEntries(Object.entries(attrs).filter(([key]) => isDropdownAttr(key) === toDropdown))
const getDropdownAttrs = () => pickAttrs(true)
const getTriggerAttrs = () => pickAttrs(false)
// 與 ElDropdown 的布林 prop 判定一致：駝峰或短橫線寫法，空串（僅寫屬性名）或真值即為 true
const getBooleanAttr = (name: string) => {
  // vue 未匯出 hyphenate，按其同樣規則本地轉換：splitButton -> split-button
  const value = attrs[name] ?? attrs[name.replace(/\B([A-Z])/g, '-$1').toLowerCase()]
  return value === '' || !!value
}
// disabled 交給 ElDropdown 只禁用彈層；同時設到原生觸發按鈕上，按鈕不可聚焦，滑鼠、鍵盤都不再觸發原生 click。
const isDisabled = () => getBooleanAttr('disabled')
// split-button 模式下觸發按鈕位於 ElDropdown 主按鈕內，主按鈕留白點選、鍵盤 Enter 及內層點選冒泡都經 ElDropdown 的 click 通知；
// 內層按鈕不再重複 emit。普通模式沒有主按鈕，由內層原生點選通知
const onDropdownClick = (event: MouseEvent) => emit('click', event)
const onTriggerClick = (event: MouseEvent) => {
  if (!getBooleanAttr('splitButton')) emit('click', event)
}
</script>

<template>
  <!-- v-bind 放在後面：與原先屬性透傳一致，呼叫方傳入的 trigger 等仍可覆蓋預設值，command 監聽與內部切換同時生效 -->
  <ElDropdown
    :class="prefixCls"
    trigger="click"
    @click="onDropdownClick"
    @command="setLang"
    v-bind="getDropdownAttrs()"
  >
    <!-- 原生 button 作為觸發器，可鍵盤聚焦並帶可存取名稱；外部 class 繼續落在觸發器上，
         呼叫方傳入的 aria-label 等可覆蓋預設值，type 始終為 button -->
    <button
      :aria-label="t('layout.switchLanguage')"
      v-bind="getTriggerAttrs()"
      :class="$attrs.class"
      :disabled="isDisabled()"
      class="locale-dropdown-trigger cursor-pointer !p-0"
      type="button"
      @click="onTriggerClick"
    >
      <Icon :color="color" :size="18" class="cursor-pointer" icon="ion:language-sharp" />
    </button>
    <template #dropdown>
      <ElDropdownMenu>
        <ElDropdownItem
          v-for="item in langMap"
          :key="item.lang"
          :command="item.lang"
          :disabled="item.lang === currentLang"
        >
          {{ item.name }}
        </ElDropdownItem>
      </ElDropdownMenu>
    </template>
  </ElDropdown>
</template>
<style lang="scss" scoped>
// :where 不增加優先順序，只重設原生 button 預設樣式；外部 class 的佈局、顏色優先，保留 focus outline
:where(.locale-dropdown-trigger) {
  padding: 0;
  font: inherit;
  color: inherit;
  background: transparent;
  border: 0;
}
</style>
