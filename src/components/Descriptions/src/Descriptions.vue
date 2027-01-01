<script lang="ts" setup>
import { FunctionalComponent, PropType, VNodeChild } from 'vue'
import dayjs from 'dayjs'
import { get } from 'lodash-es'
import { useDesign } from '@/hooks/web/useDesign'
import { useAppStore } from '@/store/modules/app'
import type { DescriptionsSchema } from './types'

defineOptions({ name: 'Descriptions' })

const appStore = useAppStore()

const mobile = computed(() => appStore.getMobile)

const attrs = useAttrs()

const slots = useSlots()

const props = defineProps({
  title: { type: String, default: '' },
  message: { type: String, default: '' },
  collapse: { type: Boolean, default: true },
  // 預設兩列；傳 1 可恢復單列
  columns: { type: Number, default: 2 },
  schema: {
    type: Array as PropType<DescriptionsSchema[]>,
    default: () => []
  },
  data: {
    type: Object as PropType<any>,
    default: () => ({})
  },
  // 普通欄位值為 null / undefined 時顯示的佔位文字，預設 '-'；傳 '' 可恢復空白顯示
  emptyText: { type: String, default: '-' },
  // 內容區內邊距：按需傳入實現緊湊顯示。0 表示無內邊距，數字按 px，字串原樣；未傳保持預設 p-20px
  contentPadding: {
    type: [Number, String] as PropType<number | string>,
    default: undefined
  }
})

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('descriptions')

const getBindValue = computed(() => {
  const delArr: string[] = [
    'title',
    'message',
    'collapse',
    'schema',
    'data',
    'class',
    'emptyText',
    'contentPadding',
    // 已透過 :column 傳入，不再作為未宣告屬性落到 DOM 上；呼叫方顯式傳 column 仍可覆蓋
    'columns'
  ]
  const obj = { ...attrs, ...props }
  for (const key in obj) {
    if (delArr.indexOf(key) !== -1) {
      delete obj[key]
    }
  }
  return obj
})

// 僅顯式傳入 contentPadding 時設定內聯內邊距，否則沿用 p-20px 類
const hasContentPadding = computed(() => props.contentPadding != null)
const contentStyle = computed(() => {
  if (!unref(hasContentPadding)) return undefined
  const padding = props.contentPadding as number | string
  return { padding: typeof padding === 'number' ? `${padding}px` : padding }
})

// 渲染 schema 中的 slots 渲染函式（返回 VNode / 文字 / null）
const SchemaSlotRender: FunctionalComponent<{
  render: (...args: any[]) => VNodeChild
  params?: any
}> = (renderProps) => renderProps.render(renderProps.params)
SchemaSlotRender.props = ['render', 'params']

const getBindItemValue = (item: DescriptionsSchema) => {
  // slots 是渲染函式，不作為屬性傳給 ElDescriptionsItem
  const delArr: string[] = ['field', 'slots']
  const obj = { ...item }
  for (const key in obj) {
    if (delArr.indexOf(key) !== -1) {
      delete obj[key]
    }
  }
  return { labelClassName: `${prefixCls}-label`, ...obj }
}

// 按 field 讀取資料，支援 a.b / a[0].b 巢狀路徑；存在同名字面量鍵時與原來一樣直接取該鍵
// field 為 '' 時也按普通鍵讀取（與原 data[field] 一致）
const getFieldValue = (field: string) => {
  return get(props.data, field)
}

// 日期格式化：null 返回空串（原有約定）；巢狀路徑缺失時也返回空串，避免 dayjs(undefined) 顯示目前時間
// 普通欄位為 undefined 時保持原有行為
const formatDate = (item: DescriptionsSchema) => {
  const value = getFieldValue(item.field)
  if (value === null) return ''
  const isPathField = !Reflect.has(props.data || {}, item.field) && /[.[]/.test(item.field)
  if (value === undefined && isPathField) return ''
  return dayjs(value).format(item.dateFormat)
}

// 摺疊
const show = ref(true)

const toggleClick = () => {
  if (props.collapse) {
    show.value = !unref(show)
  }
}

// 可摺疊時標題支援鍵盤 Enter / 空格切換（空格阻止頁面滾動）
const onHeaderKeydown = (event: KeyboardEvent) => {
  if (!props.collapse || event.target !== event.currentTarget) return
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    toggleClick()
  }
}
</script>

<template>
  <div
    :class="[
      prefixCls,
      'bg-[var(--el-color-white)] dark:bg-[var(--el-bg-color)] dark:border-[var(--el-border-color)] dark:border-1px'
    ]"
  >
    <div
      v-if="title"
      :class="[
        `${prefixCls}-header`,
        'h-50px flex justify-between items-center b-b-1 border-solid border-[var(--el-border-color)] px-10px cursor-pointer dark:border-[var(--el-border-color)]'
      ]"
      :aria-expanded="collapse ? show : undefined"
      :role="collapse ? 'button' : undefined"
      :tabindex="collapse ? 0 : undefined"
      @click="toggleClick"
      @keydown="onHeaderKeydown"
    >
      <div :class="[`${prefixCls}-header__title`, 'relative font-18px font-bold ml-10px']">
        <div class="flex items-center">
          {{ title }}
          <ElTooltip v-if="message" :content="message" placement="right">
            <Icon class="ml-5px" icon="ep:warning" />
          </ElTooltip>
        </div>
      </div>
      <Icon v-if="collapse" :icon="show ? 'ep:arrow-down' : 'ep:arrow-up'" />
    </div>

    <ElCollapseTransition>
      <div
        v-show="show"
        :class="[`${prefixCls}-content`, { 'p-20px': !hasContentPadding }]"
        :style="contentStyle"
      >
        <ElDescriptions
          :column="props.columns"
          :direction="mobile ? 'vertical' : 'horizontal'"
          border
          v-bind="getBindValue"
        >
          <template v-if="slots['extra']" #extra>
            <slot name="extra"></slot>
          </template>
          <ElDescriptionsItem
            v-for="item in schema"
            :key="item.field"
            min-width="80"
            v-bind="getBindItemValue(item)"
          >
            <template #label>
              <slot
                :name="`${item.field}-label`"
                :row="{
                  label: item.label
                }"
              >
                <!-- 優先順序：範本 #欄位-label 插槽 > schema.slots.label(item) > label 文字 -->
                <SchemaSlotRender
                  v-if="item.slots?.label"
                  :params="item"
                  :render="item.slots.label"
                />
                <template v-else>{{ item.label }}</template>
              </slot>
            </template>

            <template #default>
              <!-- 優先順序：範本 #欄位 插槽 > schema.slots.default(data) > 原有日期/字典/欄位對映/巢狀取值 -->
              <!-- 普通取值為 null / undefined 時顯示 emptyText；0、false、'' 原樣顯示 -->
              <slot v-if="slots[item.field]" :name="item.field" :row="data"></slot>
              <SchemaSlotRender
                v-else-if="item.slots?.default"
                :params="data"
                :render="item.slots.default"
              />
              <slot v-else-if="item.dateFormat">
                {{ formatDate(item) }}
              </slot>
              <slot v-else-if="item.dictType">
                <DictTag :type="item.dictType" :value="getFieldValue(item.field) + ''" />
              </slot>
              <slot v-else :name="item.field" :row="data">
                {{ getFieldValue(item.mappedField || item.field) ?? emptyText }}
              </slot>
            </template>
          </ElDescriptionsItem>
        </ElDescriptions>
      </div>
    </ElCollapseTransition>
  </div>
</template>

<style lang="scss" scoped>
$prefix-cls: #{$namespace}-descriptions;

.#{$prefix-cls}-header {
  &__title {
    &::after {
      position: absolute;
      top: 3px;
      left: -10px;
      width: 4px;
      height: 70%;
      background: var(--el-color-primary);
      content: '';
    }
  }
}

.#{$prefix-cls} {
  :deep(.#{$prefix-cls}-label) {
    width: 150px;
  }
}
</style>
